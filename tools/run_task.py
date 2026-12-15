#!/usr/bin/env python3
"""一次跑完一个任务：打包上下文 → DeepSeek 写 → 范围检查 → 四项检查 → DeepSeek(v4-pro) 审核 → 合入或返工（≤3 轮）。

用法：python3 tools/run_task.py TK-01 [--manual]
  --manual：不调用写代码模型，审核工作树中已有的改动（用于总管自写的任务）。
输出：docs/reviews/TK-xx.md、docs/cost-ledger/ledger.csv、docs/progress.md、docs/tasks.json；stdout 只打印摘要。
"""
import glob, json, os, re, subprocess, sys
from datetime import datetime
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import ds_client, guard  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
os.chdir(ROOT)
MAX_REWORK = 3
# 注意：不能加 pnpm -s（--silent）：它会吞掉 pnpm -r 子任务的 tsc/vue-tsc 报错，导致写手与审核员看不到真实错误
CHECKS = [("lint", "pnpm run lint"), ("typecheck", "pnpm run typecheck"), ("test", "pnpm run test"), ("build", "pnpm run build")]
if os.environ.get("RUN_WEB_ONLY"):  # T-9：只动前端时只跑 web 的检查，避免 api 测试（嵌入式 PG）拖垮机器
    CHECKS = [("lint", "pnpm run lint"), ("typecheck", "pnpm --filter @rdw/web run typecheck"), ("test", "pnpm --filter @rdw/web run test"), ("build", "pnpm --filter @rdw/web run build")]
CTX_CAP = 40000


def sh(cmd, timeout=900):
    try:
        p = subprocess.run(cmd, shell=True, capture_output=True, text=True, timeout=timeout, env={**os.environ, "CI": "1", "FORCE_COLOR": "0"})
        return p.returncode, (p.stdout + p.stderr)
    except subprocess.TimeoutExpired:
        return 124, "超时（%ss）" % timeout


def tail(s, n=60, cap=6000):
    s = re.sub(r"\x1b\[[0-9;]*m", "", s)
    t = "\n".join(s.strip().splitlines()[-n:])
    return t[-cap:]


ERR_RE = re.compile(r"error|✖|✗|×|FAIL|AssertionError|expected|TS\d{4}|Cannot find|is not defined|problem|failed|Unhandled|not found", re.I)


def digest(s, cap=6000, max_key=70, tail_n=15):
    """检查输出摘要：先列含 error/FAIL/expected/TSxxxx 的关键行（保留各自的文件位置），再附末尾几行；不再只取末尾 60 行。"""
    s = re.sub(r"\x1b\[[0-9;]*m", "", s)
    lines = [l.rstrip()[:300] for l in s.strip().splitlines()]
    key, seen = [], set()
    for i, l in enumerate(lines):
        if ERR_RE.search(l) and l.strip() not in seen:
            seen.add(l.strip()); key.append(l)
            if len(key) >= max_key:
                break
    out = ("【关键报错行】\n" + "\n".join(key) + "\n") if key else ""
    out += "【输出末尾】\n" + "\n".join(lines[-tail_n:])
    return out[:cap]


def read(p, cap=CTX_CAP):
    try:
        t = Path(p).read_text(encoding="utf-8")
    except Exception:
        return None
    return t if len(t) <= cap else t[:cap] + "\n…（截断，原文 %d 字符）" % len(t)


def revert(p):
    # 非 --manual 运行前已强制要求工作树干净，所以范围外的未跟踪文件只可能是本次模型写出的，删除是安全的
    """把单个路径恢复到 HEAD；HEAD 中不存在的（含 intent-to-add）直接移出索引并删除。"""
    q = p.replace("'", "")
    sh("if git cat-file -e HEAD:'%s' 2>/dev/null; then git checkout HEAD -- '%s'; else git rm -q --cached --ignore-unmatch -- '%s'; rm -f -- '%s'; fi" % (q, q, q, q))


SCAN_SKIP = ("tools/guard.py", "tools/prompts/")


def changed_paths():
    # git status --porcelain -uall 同时列出「已跟踪且被修改」「新增」「未跟踪」的文件，范围检查覆盖全部改动
    _, out = sh("git status --porcelain -uall")
    paths = []
    for line in out.splitlines():
        p = line[3:].strip().strip('"')
        if " -> " in p:
            p = p.split(" -> ")[1]
        if p and not guard.ignored(p):
            paths.append(p)
    return paths


def parse_output(text):
    meta = {}
    m = re.search(r"```json\s*(\{.*?\})\s*```", text, re.S)
    if m:
        try:
            meta = json.loads(m.group(1))
        except json.JSONDecodeError:
            meta = {"status": "BAD_META"}
    files = re.findall(r'<<<\s*FILE\s+path\s*=\s*["\']([^"\']+)["\'][^>]*>>>[ \t]*\r?\n(.*?)\r?\n?<<<\s*END\s*>>>', text, re.S)
    if not files or text.rstrip().count("<<<FILE") > len(files):  # 兜底：最后一块缺 <<<END>>>
        starts = list(re.finditer(r'<<<\s*FILE\s+path\s*=\s*["\']([^"\']+)["\'][^>]*>>>[ \t]*\r?\n', text))
        got = {f[0] for f in files}
        for i, m0 in enumerate(starts):
            if m0.group(1) in got:
                continue
            end = starts[i + 1].start() if i + 1 < len(starts) else len(text)
            body = re.sub(r"\r?\n?<<<\s*END\s*>>>\s*$", "", text[m0.end():end].rstrip())
            files.append((m0.group(1), body))
    out = []
    for path, body in files:  # 写手偶尔把文件内容包在代码围栏里，剥掉
        b = body.strip('\n')
        m2 = re.match(r'^```[\w.+-]*[ \t]*\r?\n(.*?)\r?\n```[ \t]*$', b, re.S)
        out.append((path, m2.group(1) if m2 else body))
    return meta, out


def ctx_block(paths):
    out, total = [], 0
    for pat in paths:
        hits = sorted(glob.glob(pat, recursive=True)) or [pat]
        for p in hits:
            if Path(p).is_file() and not guard.ignored(p) and ".env" not in Path(p).name:
                t = read(p)
                if t is not None and total + len(t) <= 160000:  # 上下文总量上限，避免 token 失控
                    total += len(t)
                    out.append("### %s\n```\n%s\n```" % (p, t))
    return "\n\n".join(out)


_DTS = {}


def dts_digest(prefix="apps/api/src/"):
    """现有 apps/api/src 与 packages/shared/src 的 .d.ts 签名摘要（导出的类/函数/类型，无函数体）。写手靠它写出能通过 typecheck 的 import 与调用。"""
    if prefix not in _DTS:
        code, out = sh("node tools/dts_digest.mjs " + prefix, 300)
        t = out if code == 0 and out.strip() else ""
        _DTS[prefix] = t[:90000] + ("\n…（签名清单截断）" if len(t) > 90000 else "")
    return _DTS[prefix]


GEN_DEFAULT = ["docs/api/openapi.yaml", "packages/shared/src/api-types.gen.ts", "pnpm-lock.yaml", "docs/runs/**"]


def scope_block(spec):
    gen = [g for g in (spec.get("generated") or []) if not g.startswith("docs/cost-ledger") and not g.startswith("docs/reviews") and g not in ("docs/progress.md", "docs/tasks.json")]
    gen = sorted(set(gen) | set(GEN_DEFAULT))
    return ("## 文件范围（硬性规则）\n"
            "- 可写（只有这些）：\n" + "\n".join("  - " + a for a in spec["allowed"]) + "\n" +
            ("- 明确禁止修改（deny，写了会被丢弃并记违规）：\n" + "\n".join("  - " + d for d in spec.get("deny", [])) + "\n" if spec.get("deny") else "") +
            "- 由流水线自动生成，**绝对不要输出**（你写了也会被覆盖，并被审核员记为违规）：\n" + "\n".join("  - " + g for g in gen) + "\n"
            "  （接口契约只写 docs/api/paths/*.yaml；openapi.yaml 与 api-types.gen.ts 是它们的合并/生成产物。）\n"
            "- 其余一切文件（含 packages/shared/**、apps/web/**、其他模块、已有测试、迁移、种子）都是**只读**。不要为了让代码通过而去改它们；\n"
            "  需要的符号在只读代码里不存在时，先查下方签名清单确认；确实没有就在允许范围内自己实现最小版本并写进 concerns，不要改只读文件。\n"
            "- 从 @rdw/shared 只能 import「packages/shared/src/index.ts 实际导出」的名字（见签名清单里该文件的内容），不要 import 子路径。\n"
            "- 时间一律注入 Clock（apps/api/src/common/clock，见签名清单）；不要自建时钟类，不要 new Date()/Date.now()。")


def add_context(spec, needs):
    """NEEDS_CONTEXT：把写手点名的、仓库里存在的文件加入上下文；返回 (已加入, 不存在)。"""
    got, missing = [], []
    ctx = list(spec.get("context", []))
    for n in needs[:30]:
        n = str(n).strip().removeprefix("./")
        if not n or ".." in n or n.startswith("/") or ".env" in Path(n).name or guard.ignored(n):
            continue
        files = [h for h in sorted(glob.glob(n, recursive=True)) if Path(h).is_file()]
        if files:
            for h in files[:20]:
                if h not in ctx:
                    ctx.insert(0, h)
                got.append(h)
        else:
            missing.append(n)
    spec["context"] = ctx
    return got, missing


def prepare_context(spec):
    """把允许范围内已存在的文件放到上下文最前面（写手要在它们基础上改，不能看不到），再加 shared 入口与 app.module。"""
    ctx = list(spec.get("context", []))
    front = []
    for pat in spec["allowed"]:
        for h in sorted(glob.glob(pat, recursive=True)):
            if Path(h).is_file() and not guard.ignored(h) and h not in front and not h.endswith((".gen.ts", "openapi.yaml")):
                front.append(h)
    for h in ("packages/shared/src/index.ts", "apps/api/src/app.module.ts"):
        if Path(h).is_file() and h not in front and h not in ctx:
            front.append(h)
    spec["context"] = front + [c for c in ctx if c not in front]


ROLE_PROMPTS = {"product": "tools/prompts/product-expert.md", "frontend": "tools/prompts/frontend-expert.md", "backend": "tools/prompts/backend-expert.md", "reviewer": "tools/prompts/reviewer.md"}
# 规格里写 "role": "product" / "frontend" / "backend" / "reviewer" 时按角色选 system prompt（每次调用只套一个角色）；没写或未知角色时用默认 system.md


def system_prompt(spec):
    parts = [read(ROLE_PROMPTS.get(spec.get("role"), "tools/prompts/system.md")) or read("tools/prompts/system.md"), "## 项目根规则（AGENTS.md）\n" + (read("AGENTS.md") or "")]
    for a in spec.get("agents", []):
        parts.append("## 目录规则（%s）\n%s" % (a, read(a) or ""))
    parts.append("## 方案摘要（plan-core）\n" + (read("docs/context/plan-core.md") or ""))
    return "\n\n".join(parts)


def task_prompt(spec, feedback, current):
    dod = "\n".join("- %s %s　〔验证：%s〕" % (d["id"], d["text"], d.get("verify", "")) for d in spec["dod"])
    s = ["## 任务 %s %s" % (spec["id"], spec["title"]), "模型档位：%s" % spec["model"], scope_block(spec),
         "## 验收标准（DoD）\n" + dod + "\n通用：pnpm lint/typecheck/test/build 全绿；无 any/@ts-ignore；无密钥；SQL 参数化；写入范围外零改动。",
         "## 允许写入范围\n" + "\n".join("- " + p for p in spec["allowed"]),
         "## 具体要求\n" + spec.get("instructions", "")]
    dg = dts_digest("apps/web/src/" if any(a.startswith("apps/web") for a in spec["allowed"]) else "apps/api/src/")
    if dg:
        s.append("## 现有代码签名清单（.d.ts，只读；类名、方法签名、导出名以此为准，不要凭记忆写）\n```ts\n" + dg + "\n```")
    if spec.get("context"):
        s.append("## 参考资料与现有文件（前面是允许范围内已存在的文件，可修改；其余只读）\n" + ctx_block(spec["context"]))
    if current:
        s.append("## 你上一轮写入、当前工作树中的文件（在此基础上修改，输出时仍给整文件）\n" + current)
    if feedback:
        s.append("## 上一轮审核意见与检查报错（必须全部解决）\n" + feedback)
    s.append("## 再说一遍\n只做本任务；只写允许范围内的文件；按输出格式先给 ```json 元信息再给 <<<FILE>>> 块。")
    return "\n\n".join(s)


def run_checks(spec):
    res = []
    if Path("package.json").exists() and spec.get("checks", True):
        for name, cmd in CHECKS:
            cmd = spec.get("check_overrides", {}).get(name, cmd)  # 拆小任务时可把某项检查限定到本任务相关范围
            code, out = sh(cmd, 1200)
            res.append({"name": name, "ok": code == 0, "out": digest(out)})
    else:
        res += [{"name": n, "ok": None, "out": "工程尚未建立（N/A）"} for n, _ in CHECKS]
    for name, cmd in spec.get("extra_checks", []):
        code, out = sh(cmd, 1200)
        res.append({"name": name, "ok": code == 0, "out": digest(out)})
    return res


def git_diff():
    # add -N（intent-to-add）后 git diff HEAD 会把新文件的完整内容也显示为新增，审核员能看到新文件
    sh("git add -A -N")
    ex = "':!pnpm-lock.yaml' ':!docs/cost-ledger' ':!docs/reviews' ':!docs/progress.md' ':!docs/tasks.json' ':!docs/api/openapi.yaml' ':!packages/shared/src/api-types.gen.ts'"
    _, stat = sh("git diff HEAD --stat -- . " + ex)
    _, d = sh("git diff HEAD -- . " + ex)
    if len(d) > 150000:
        d = d[:150000] + "\n…（diff 截断）"
    return stat, d


def review(spec, diff, checks, rnd):
    sysmsg = "\n\n".join([read("tools/prompts/reviewer.md"), "## 审查清单\n" + (read("tools/prompts/review-checklist.md") or ""),
                          "## AGENTS.md\n" + (read("AGENTS.md") or "")] + ["## %s\n%s" % (a, read(a) or "") for a in spec.get("agents", [])]
                         + ["## 方案摘要\n" + (read("docs/context/plan-core.md") or "")])
    chk = "\n".join("- %s：%s\n```\n%s\n```" % (c["name"], {True: "通过", False: "失败", None: "N/A"}[c["ok"]], c["out"][:4000] if c["ok"] is False else "") for c in checks)
    dod = "\n".join("- %s %s　〔验证：%s〕" % (d["id"], d["text"], d.get("verify", "")) for d in spec["dod"])
    user = "## 任务 %s %s\n## DoD\n%s\n## 允许写入范围\n%s\n## 具体要求\n%s\n## 检查结果\n%s\n## diff（docs/api/openapi.yaml、packages/shared/src/api-types.gen.ts 是流水线自动生成物，已从 diff 中排除，不要把它们判为违规）\n```diff\n%s\n```\n请输出 json。" % (
        spec["id"], spec["title"], dod, "\n".join(spec["allowed"]), spec.get("instructions", ""), chk, diff)
    content, rec = ds_client.call([{"role": "system", "content": sysmsg}, {"role": "user", "content": user}], "deepseek-v4-pro",
                                  task=spec["id"], round_no=rnd, role="reviewer", json_mode=True, max_tokens=8000)
    try:
        r = json.loads(content)
    except json.JSONDecodeError:
        r = {"verdict": "needs_changes", "summary": "审核输出不是合法 JSON", "findings": [], "review_error": True}
    # 结构校验：verdict 必须是三选一、findings 必须是列表，否则按审核失败处理（绝不合入）
    if not isinstance(r, dict) or r.get("verdict") not in ("approved", "needs_changes", "blocked") or not isinstance(r.get("findings", []), list):
        r = {"verdict": "needs_changes", "summary": "审核输出结构不合法", "findings": [], "review_error": True}
    # approved 但仍含 P0/P1 时不算通过
    if r.get("verdict") == "approved" and any(isinstance(f, dict) and f.get("level") in ("P0", "P1") for f in r.get("findings", [])):
        r["verdict"] = "needs_changes"
    return r, rec


def lock_tests(spec, tid, feedback=""):
    """TDD 第一阶段：只让模型写测试文件（spec["tdd_tests"]），写完即锁定。返回 {路径: 内容} 与费用。"""
    tpat = spec["tdd_tests"]
    sp = dict(spec, allowed=tpat, instructions=spec.get("instructions", "") + "\n\n【当前为 TDD 第一阶段：只输出测试文件（%s），不要输出实现文件；测试期望值必须逐字取自任务卡与 requirements 测试向量，不得自行推算；tsconfig 开启 noUncheckedIndexedAccess，数组/对象下标取值会是 T | undefined，断言请对整个数组用 toEqual 比较，不要写 arr[0] 参与算术或传参。】" % "、".join(tpat))
    vec = "\n".join(l for l in (read("docs/requirements.md", 400000) or "").splitlines() if l.startswith("| T-"))
    fb = ("## 测试向量（requirements 第 20 节，期望值以此为准）\n" + vec + ("\n\n## 审核意见（测试与验收标准矛盾，请据此重写测试）\n" + feedback if feedback else ""))
    msgs = [{"role": "system", "content": system_prompt(sp)}, {"role": "user", "content": task_prompt(sp, fb, "")}]
    text, rec = ds_client.call_full(msgs, "deepseek-v4-pro", task=tid, round_no=0, role="tests", max_tokens=64000, thinking=bool(spec.get("thinking")))
    _, files = parse_output(text)
    locked = {}
    for p, body in files:
        p = p.strip().removeprefix("./")
        if guard.allowed(p, tpat):
            Path(p).parent.mkdir(parents=True, exist_ok=True)
            Path(p).write_text(body.rstrip("\n") + "\n", encoding="utf-8")
            locked[p] = body.rstrip("\n") + "\n"
    return locked, rec["cost_usd"]


def main():
    tid = sys.argv[1]
    manual = "--manual" in sys.argv
    specs = {}
    for f in sorted(glob.glob("tools/specs/m*.json")):
        specs.update(json.loads(Path(f).read_text(encoding="utf-8")))
    spec = specs[tid]
    spec["id"] = tid
    guard.EXTRA_DENY = [guard.glob_to_re(x) for x in spec.get("deny", [])]
    dirty = [p for p in changed_paths() if not p.startswith(("docs/cost-ledger/", "docs/reviews/")) and p not in ("docs/progress.md", "docs/tasks.json")]
    if not manual and dirty:
        print("工作树不干净，先提交或清理：", dirty[:10]); sys.exit(2)
    model = "deepseek-v4-pro"  # 12/11 决定：所有写代码任务统一用 v4-pro
    cost, rounds, history, feedback, written = 0.0, 0, [], "", set()
    base_round = 0
    if manual:  # 总管自写任务：每次重跑算一轮返工，超过上限即 blocked
        prev = next((x for x in json.loads(Path("docs/tasks.json").read_text(encoding="utf-8")) if x["id"] == tid), {})
        if prev.get("status") == "needs_changes":
            base_round = int(prev.get("reworkCount", 0)) + 1
    prepare_context(spec)
    final, checks, rv, stat = "blocked", [], {}, ""
    locked = {}
    if spec.get("tdd_tests") and not manual:
        try:
            locked, c0 = lock_tests(spec, tid); cost += c0; written |= set(locked)
        except Exception as e:
            history.append({"round": 0, "error": "测试先行阶段失败：" + str(e)[:200]}); locked = {}
        if not locked:
            history.append({"round": 0, "error": "测试先行阶段未产出测试文件"})
        else:
            feedback = "测试文件已先行写好并锁定（只读，见上方现有文件）。只输出实现文件，使这些测试全部通过；不要输出任何测试文件。"
    # 第 0 轮为首次编写，第 1..MAX_REWORK 轮为返工，即「最多返工 3 轮」= 最多 4 次编写；用完仍未通过则保持 final="blocked"
    maxr = int(spec.get("max_rework", MAX_REWORK))
    for rnd in range(0, maxr + 1):
        rounds = rnd
        violations = []
        if not manual or rnd > 0:
            current = ctx_block(sorted(written)) if written else ""
            msgs = [{"role": "system", "content": system_prompt(spec)}, {"role": "user", "content": task_prompt(spec, feedback, current)}]
            note = ""
            try:
                for attempt in range(3):  # NEEDS_CONTEXT：补上写手点名的文件后同轮重试，不算返工
                    if attempt:
                        msgs = [{"role": "system", "content": system_prompt(spec)}, {"role": "user", "content": task_prompt(spec, feedback, current) + note}]
                    text, rec = ds_client.call_full(msgs, model, task=tid, round_no=rnd, role=spec.get("role") or "writer", max_tokens=spec.get("max_tokens", 64000), thinking=bool(spec.get("thinking")))
                    cost += rec["cost_usd"]
                    meta, files = parse_output(text)
                    if files or str(meta.get("status")) != "NEEDS_CONTEXT":
                        break
                    got, missing = add_context(spec, [str(x) for x in (meta.get("needs") or [])])
                    note = ("\n\n## 补充（流水线）\n你上一次返回了 NEEDS_CONTEXT。已把你点名且存在的文件加入上方上下文：%s。%s现在必须直接输出文件块，不要再返回 NEEDS_CONTEXT；信息仍不足时按签名清单与合理假设实现，并在 concerns 里说明。"
                            % ("、".join(got) or "（无）", ("以下路径在仓库中不存在，属于待新建文件，请在允许范围内自行创建：%s。" % "、".join(missing)) if missing else ""))
                    history.append({"round": rnd, "note": "NEEDS_CONTEXT 已补文件并重试", "got": got[:10], "missing": missing[:10]})
            except Exception as e:
                history.append({"round": rnd, "error": str(e)}); final = "blocked"; break
            if not files:
                feedback = "上一轮没有任何 <<<FILE>>> 块或格式错误（必须直接输出 <<<FILE path=\"...\">>> 整文件 <<<END>>>）。元信息：%s" % json.dumps(meta, ensure_ascii=False)[:500]
                history.append({"round": rnd, "error": "无文件块", "meta": meta}); live_line(tid, spec.get("role") or "writer", rnd, "打回", "写手输出没有文件块"); continue
            for p, body in files:
                p = p.strip().removeprefix("./")
                if not guard.allowed(p, spec["allowed"]):
                    violations.append(p); continue
                if p in locked:  # TDD：测试已锁定，写手改测试 → 丢弃并自动打回
                    violations.append(p + "（TDD 测试已锁定，禁止修改；实现必须让现有测试通过）"); continue
                Path(p).parent.mkdir(parents=True, exist_ok=True)
                Path(p).write_text(body.rstrip("\n") + "\n", encoding="utf-8")
                written.add(p)
        if any(p.endswith("package.json") for p in changed_paths()) or spec.get("install"):
            code, out = sh("pnpm install --no-frozen-lockfile", 1500)
            if code != 0:
                history.append({"round": rnd, "error": "pnpm install 失败"})
        for cmd in spec.get("post_cmds", []):
            sh(cmd, 1200)
        extra_ok = set(spec.get("generated", [])) | {"pnpm-lock.yaml", "docs/runs/**"}
        for p in changed_paths():
            if not (guard.allowed(p, spec["allowed"]) or any(guard.glob_to_re(g).match(p) for g in extra_ok)):
                violations.append(p)
                revert(p)
        scan = []
        for p in changed_paths():
            if Path(p).is_file() and p != "pnpm-lock.yaml" and not p.startswith(SCAN_SKIP):
                for h in guard.scan_text(p, Path(p).read_text(encoding="utf-8", errors="ignore")):
                    scan.append("%s：%s" % (p, h))
        checks = run_checks(spec)
        stat, diff = git_diff()
        try:
            rv, rrec = review(spec, diff, checks, rnd)
            cost += rrec["cost_usd"]
        except Exception as e:
            # 审核失败绝不能合入：verdict 非 approved，下方 done 条件不可能成立
            rv = {"verdict": "needs_changes", "summary": "审核调用失败：%s" % e, "findings": [], "review_error": True}
        checks_ok = all(c["ok"] is not False for c in checks)
        live_line(tid, "reviewer", rnd, "通过" if (rv.get("verdict") == "approved" and not rv.get("review_error") and all(c["ok"] is not False for c in checks) and not violations) else "打回",
                  rv.get("summary") or "", checks, violations)
        history.append({"round": rnd, "verdict": rv.get("verdict"), "summary": rv.get("summary"), "findings": rv.get("findings", []),
                        "checks": {c["name"]: c["ok"] for c in checks}, "violations": violations, "scan": scan})
        if rv.get("verdict") == "approved" and not rv.get("review_error") and checks_ok and not violations:
            final = "done"
            if manual:
                rounds = base_round
            break
        locked_bad = [c for c in checks if c["ok"] is False and c["name"] in ("typecheck", "lint") and any(lp in c["out"] for lp in locked)]
        if (rv.get("tests_contradict_dod") or locked_bad) and locked and not manual and rnd < MAX_REWORK:
            # 测试与验收标准矛盾：按 T-xx 测试向量重写并重新锁定，计一轮返工
            try:
                for p in list(locked):
                    revert(p)
                bad = "\n".join("- %s：%s → %s" % (f.get("file", ""), f.get("issue", ""), f.get("fix", "")) for f in rv.get("findings", []) if f.get("level") in ("P0", "P1"))
                bad += "".join("\n- [%s 失败，涉及锁定的测试文件]\n%s" % (c["name"], c["out"][:3000]) for c in locked_bad)
                locked, c1 = lock_tests(spec, tid, bad); cost += c1; written |= set(locked)
                feedback = "测试已按 T-xx 测试向量重写并重新锁定（只读）。请让实现通过这些测试。\n" + "\n".join(["- [%s] %s：%s → %s" % (f.get("level"), f.get("file", ""), f.get("issue", ""), f.get("fix", "")) for f in rv.get("findings", []) if f.get("level") in ("P0", "P1") and f.get("file") not in locked] + [])
                history[-1]["tests_rewritten"] = True
                continue
            except Exception as e:
                history[-1]["tests_rewrite_error"] = str(e)[:200]
        if rv.get("verdict") == "blocked" and not manual:
            final = "blocked"; break
        fb = ["- [%s] %s：%s → %s" % (f.get("level"), f.get("file", ""), f.get("issue", ""), f.get("fix", "")) for f in rv.get("findings", []) if f.get("level") in ("P0", "P1")]
        fb += ["- [检查失败] %s：\n```\n%s\n```" % (c["name"], c["out"][:5000]) for c in checks if c["ok"] is False]
        fb += ["- [范围违规] 写了不允许的文件 %s，已丢弃" % v for v in violations]
        fb += ["- [扫描] %s" % s for s in scan]
        if not fb and rv.get("verdict") != "approved":
            fb = ["- 审核未通过：%s" % rv.get("summary")]
        feedback = "\n".join(fb)
        if manual:
            rounds = base_round
            final = "needs_changes" if base_round < MAX_REWORK else "blocked"; break
    # ---- 收尾 ----
    files_changed = [p for p in changed_paths()]
    if final != "done" and not manual:
        _, patch = sh("git add -A -N && git diff -- . ':!pnpm-lock.yaml' ':!docs/cost-ledger'")
        Path("docs/reviews").mkdir(parents=True, exist_ok=True)
        if len(patch) > 400000:
            patch = patch[:400000] + "\n…（补丁截断）"
        Path("docs/reviews/%s.blocked.patch" % tid).write_text(patch, encoding="utf-8")
        for p in files_changed:
            if p.startswith(("docs/cost-ledger/", "docs/reviews/", "docs/runs/")) or p in ("docs/progress.md", "docs/tasks.json"):
                continue
            revert(p)
        if any(p.endswith("package.json") for p in files_changed):  # package.json/锁文件已还原，node_modules 也要回到与锁文件一致，避免失败任务装的依赖污染后续任务
            sh("pnpm install --frozen-lockfile --prefer-offline", 1500)
    write_report(spec, final, rounds, history, checks, stat, files_changed, cost, manual)
    if final == "done":
        sh("git add -A")
        code, out = sh("git commit -q -m %s" % json.dumps(spec["commit"], ensure_ascii=False))
        _, sha = sh("git rev-parse --short HEAD")
        print(json.dumps({"task": tid, "status": "done", "rework": rounds, "cost_usd": round(cost, 4), "commit": sha.strip(),
                          "checks": {c["name"]: c["ok"] for c in checks}, "p2": len([f for f in rv.get("findings", []) if f.get("level") == "P2"])}, ensure_ascii=False))
    else:
        sh("git add docs/reviews docs/cost-ledger docs/progress.md docs/tasks.json docs/runs && git commit -q -m %s -- docs/reviews docs/cost-ledger docs/progress.md docs/tasks.json docs/runs" % json.dumps("docs(review): 记录 %s 未通过（%s）" % (tid, final), ensure_ascii=False))
        lh = {k: (str(v)[:300] if k in ("summary", "error") else v) for k, v in (history[-1] if history else {}).items() if k in ("round", "verdict", "summary", "error")}
        print(json.dumps({"task": tid, "status": final, "rework": rounds, "cost_usd": round(cost, 4), "last": lh}, ensure_ascii=False))
    if not manual and os.environ.get("RDW_NO_PUSH") != "1":
        push_github()


def live_line(tid, role, rnd, result, reason, checks=None, violations=None):
    """docs/runs/LIVE.md：每轮一行（北京时间、任务、角色、轮次、结果、一句话原因）。"""
    from datetime import timedelta, timezone as _tz
    bad = [c["name"] for c in (checks or []) if c.get("ok") is False]
    why = re.sub(r"\s+", " ", str(reason))[:120]
    if bad:
        why = "检查未过：%s；%s" % ("、".join(bad), why)
    if violations:
        why = "范围违规 %d 个；%s" % (len(violations), why)
    f = Path("docs/runs/LIVE.md")
    f.parent.mkdir(parents=True, exist_ok=True)
    if not f.exists():
        f.write_text("# DeepSeek 编写过程实时记录\n\n| 时间（北京） | 任务 | 角色 | 轮次 | 结果 | 原因 |\n|---|---|---|---|---|---|\n", encoding="utf-8")
    now = datetime.now(_tz.utc).astimezone(_tz(timedelta(hours=8))).strftime("%m-%d %H:%M")
    with open(f, "a", encoding="utf-8") as fh:
        fh.write("| %s | %s | %s | %s | %s | %s |\n" % (now, tid, role, rnd, result, ds_client.redact(why).replace("|", "/")))


def push_github():
    if os.environ.get('RUN_NO_PUSH'):
        return  # T-9：在独立 worktree 里跑，推送由总管 rebase 后手动做
    # 推送只用 fast-forward；令牌从环境变量拼请求头，不进命令行文本、不进日志
    sh('B=$(printf "x-access-token:%s" "$GITHUB_TOKEN" | base64 -w0); git -c http.extraHeader="Authorization: Basic $B" push -q github main 2>&1 | sed -E "s/[A-Za-z0-9+\\/=]{40,}/[REDACTED]/g" | tail -3', 300)


def write_report(spec, final, rounds, history, checks, stat, files, cost, manual):
    tid = spec["id"]
    L = ["# 审核报告 %s %s" % (tid, spec["title"]), "",
         "- 最终状态：**%s**　审核方式：DeepSeek 自审（审核员 deepseek-v4-pro）%s" % (final, "；代码由总管编写（--manual）" if manual else "；代码由 %s 编写" % ("deepseek-v4-pro" if spec["model"] == "pro" else "deepseek-flash")),
         "- 返工轮次：%d（上限 3）　本任务费用（估算）：$%.4f" % (rounds, cost),
         "- 敏感类别：%s" % (spec.get("sensitive") or "无"), "", "## 最后一轮审核员结论"]
    last = next((h for h in reversed(history) if "verdict" in h), {})
    L.append("- verdict：**%s**　%s" % (last.get("verdict"), last.get("summary", "")))
    for lv in ("P0", "P1", "P2"):
        fs = [f for f in last.get("findings", []) if f.get("level") == lv]
        L.append("### %s（%d）" % (lv, len(fs)))
        L += ["- `%s` %s → %s" % (f.get("file", ""), f.get("issue", ""), f.get("fix", "")) for f in fs] or ["- 无"]
    L += ["", "## 四项检查与额外检查（最后一轮）"]
    L += ["- %s：%s" % (c["name"], {True: "✅ 通过", False: "❌ 失败", None: "N/A"}[c["ok"]]) for c in checks]
    bad = [c for c in checks if c["ok"] is False]
    if bad:
        L += ["", "## 失败检查的输出（最后一轮，摘要）"] + ["### %s\n```\n%s\n```" % (c["name"], c["out"][:3000]) for c in bad]
    L += ["", "## 各轮记录"]
    for h in history:
        L.append("- 第 %s 轮：%s" % (h.get("round"), json.dumps({k: v for k, v in h.items() if k not in ("findings", "round")}, ensure_ascii=False)[:600]))
    L += ["", "## 改动文件", "```", stat.strip() or "\n".join(files), "```"]
    Path("docs/reviews").mkdir(parents=True, exist_ok=True)
    Path("docs/reviews/%s.md" % tid).write_text("\n".join(L) + "\n", encoding="utf-8")
    p2 = [f for f in last.get("findings", []) if f.get("level") == "P2"]
    # progress
    pg = Path("docs/progress.md"); t = pg.read_text(encoding="utf-8")
    row = "| %s | %s | %s | %d | %s | $%.4f | %s |" % (tid, final, "DeepSeek 自审" + ("（总管编写）" if manual else ""), rounds,
                                                    (last.get("summary") or "").replace("|", "/")[:120], cost, "；".join(f.get("issue", "")[:60] for f in p2)[:200].replace("|", "/") or "—")
    hdr = "| 任务 | 状态 | 审核方式 | 返工 | 审核意见摘要 | 费用 | P2 待办 |\n|---|---|---|---|---|---|---|"
    if hdr not in t:
        t = t.replace("（任务开始后按 `TK-xx｜状态｜返工次数｜审核意见摘要｜验证证据｜提交 SHA` 追加）", hdr)
    if hdr not in t:
        t = t.rstrip("\n") + "\n\n## 任务记录\n\n" + hdr + "\n"
    t = "\n".join(l for l in t.splitlines() if not l.startswith("| %s |" % tid)) + "\n"
    t = t.replace(hdr, hdr + "\n" + row, 1)  # 只插在唯一表头之后；同任务旧行已在上面删除
    pg.write_text(t, encoding="utf-8")
    tj = Path("docs/tasks.json"); tasks = json.loads(tj.read_text(encoding="utf-8"))
    for x in tasks:
        if x["id"] == tid:
            x.update(status=final, reworkCount=rounds, review="deepseek-self", costUSD=round(cost, 4))
    tj.write_text(json.dumps(tasks, ensure_ascii=False, indent=1), encoding="utf-8")


if __name__ == "__main__":
    main()
