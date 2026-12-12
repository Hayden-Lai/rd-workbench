#!/usr/bin/env python3
"""用 deepseek-v4-pro 根据 plan.md 与 tasks.json 生成某里程碑的任务规格（格式同 m0.json）。
用法：python3 tools/gen_specs.py M1   → tools/specs/m1.json；末尾做结构检查，不合格的自动重生成一次。"""
import json, re, sys, threading
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
import ds_client

MS = sys.argv[1]
OUT = Path("tools/specs/%s.json" % MS.lower())
tasks = json.loads(Path("docs/tasks.json").read_text(encoding="utf-8"))
byid = {t["id"]: t for t in tasks}
mine = [t for t in tasks if t["milestone"] == MS]
plan = Path("docs/plan.md").read_text(encoding="utf-8")
REQ = Path("docs/requirements.md").read_text(encoding="utf-8").splitlines()
ctx_small = Path("docs/context/plan-core.md").read_text(encoding="utf-8") + "\n" + Path("docs/context/plan-db.md").read_text(encoding="utf-8")
m0 = json.loads(Path("tools/specs/m0.json").read_text(encoding="utf-8"))
example = json.dumps({k: m0["TK-05"][k] for k in ("instructions", "context", "extra_checks", "agents", "commit", "sensitive")}, ensure_ascii=False)[:5000]
import subprocess
files = subprocess.run("git ls-files apps packages scripts docs/api | head -150", shell=True, capture_output=True, text=True).stdout
RULES = """你是研发工作台项目的「任务规格撰写员」。给定一张任务卡，输出供另一个代码模型使用的任务规格 JSON。
写代码的模型**看不到 plan.md 全文**，所以 instructions 必须自包含：把本任务涉及的公式、阈值、状态机、表结构、列名、错误码、接口路径与请求/响应形状、测试用例名与断言完整写进去（中文、条目化、具体到文件名）。不要写笼统的话。
只输出一个 JSON 对象，键：
- instructions: string（≥600 字，逐文件逐函数说明；列出必须存在的测试 describe 名称；涉及接口时给出 docs/api/paths/<模块>.yaml 的要求）
- context: string[]（需要给写代码模型看的**已存在**文件路径或 glob，只能来自「现有文件」或依赖任务的 allowedPaths，数量控制在 12 个以内）
- extra_allowed: string[]（除任务卡 allowedPaths 以外还必须修改的文件，仅限 apps/、packages/、docs/api/paths/ 下的路径，如 apps/api/package.json、apps/api/src/app.module.ts；尽量少）
- extra_checks: [name, shell 命令][]（命令只能以 pnpm、node、test、grep 开头；与 DoD 的 verify 对应的可机器执行检查，没有就给 []）
- agents: string[]（apps/api/AGENTS.md、apps/web/AGENTS.md 中适用的）
- commit: string（格式 `<type>(<scope>): 中文说明`）
- sensitive: string（涉及 认证/权限/数据范围/积分/结算/上传/密钥 时写类别，否则空串）
- thinking: boolean（含复杂规则/并发/安全的任务为 true）
铁律：公式、阈值、档位、状态机、测试期望值必须与下面给出的「requirements 原文」逐字一致，不得自创档位或改写公式（之前 TK-21 因规格把 A 完成率分母写错、多加了一个档位，返工 3 轮）；原文没写的细节写「按 plan 默认」，不要编造数值。权限码一律用 plan.md §7.x 权限码表里的 code（点号格式），角色 code 用 boss/manager/group_leader/engineer/sales_ops。
约束：新增依赖用上一代稳定主版本；密码哈希沿用已合入的 argon2id 实现（apps/api/src/modules/auth），不要另起一套；SQL 一律参数化；所有错误用 @rdw/shared 的 ErrorCode；数据库迁移只新增不修改，文件名 ^\\d{4}_[a-z0-9_]+\\.sql$。
"""
SYS = RULES + "\n\n# 格式示例（TK-05，节选）\n" + example + "\n\n# 开发方案 plan.md 全文\n"

def build(use_full=True):
    return SYS + (plan if use_full else ctx_small)

lock = threading.Lock()
res, errs = {}, {}

def gen(t, use_full=True, hint=""):
    deps = "\n".join("- %s %s allowedPaths=%s" % (d, byid[d]["title"], byid[d]["allowedPaths"]) for d in t["dependsOn"] if d in byid)
    ids = sorted(set(re.findall(r"R-[A-Z0-9]+-\d+|T-\d+|Q\d+", json.dumps(t, ensure_ascii=False))))
    rl = [l for l in REQ if any(re.search(re.escape(i) + r"(?!\d)", l) for i in ids)]
    hint = hint + "\n\nrequirements 原文（本任务涉及的条目，最高依据）：\n" + "\n".join(rl)[:16000]
    user = "任务卡：\n%s\n\n依赖任务：\n%s\n\n现有文件（M0 完成后）：\n%s\n%s" % (json.dumps({k: t[k] for k in ("id", "key", "title", "pages", "requirements", "allowedPaths", "dod", "tdd", "cut")}, ensure_ascii=False), deps, files, hint)
    text, rec = ds_client.call([{"role": "system", "content": build(use_full)}, {"role": "user", "content": user}], "deepseek-v4-pro",
                               task=t["id"], role="specgen", json_mode=True, max_tokens=12000)
    return json.loads(text)

SAFE_EXTRA = re.compile(r"^(apps/|packages/|docs/api/paths/)[^\0]*$")
CHK_OK = ("pnpm", "node", "test", "grep")

def finalize(t, g):
    allowed = list(t["allowedPaths"]) + [a for a in g.get("extra_allowed", []) if isinstance(a, str) and SAFE_EXTRA.match(a) and ".." not in a and ".env" not in a]
    touches_api_doc = any(a.startswith("docs/api/paths/") for a in allowed)
    ctx = list(dict.fromkeys(list(g.get("context", [])) + [a for d in t["dependsOn"] for a in byid.get(d, {}).get("allowedPaths", []) if not a.endswith(".sql")]))
    extra = [e for e in g.get("extra_checks", []) if isinstance(e, list) and len(e) == 2 and str(e[1]).split(" ")[0] in CHK_OK]
    post, gen_paths = [], ["docs/cost-ledger/**", "docs/reviews/**", "docs/progress.md", "docs/tasks.json"]
    if touches_api_doc:
        post = ["node scripts/openapi-merge.mjs", "pnpm --filter @rdw/shared run gen:api"]
        gen_paths += ["docs/api/openapi.yaml", "packages/shared/src/api-types.gen.ts"]
        extra += [["openapi-merge-check", "node scripts/openapi-merge.mjs --check"], ["redocly-lint", "pnpm exec redocly lint docs/api/openapi.yaml"],
                  ["contract-routes", "test ! -f scripts/check-openapi-routes.mjs || node scripts/check-openapi-routes.mjs"]]
        g["instructions"] += "\n\n（流水线说明：不要手写 docs/api/openapi.yaml 与 packages/shared/src/api-types.gen.ts，它们由流水线在你写完后自动生成。）"
    return dict(title=t["title"], model="pro", allowed=allowed, instructions=g.get("instructions", ""), context=ctx, extra_checks=extra,
                agents=[a for a in g.get("agents", []) if a in ("apps/api/AGENTS.md", "apps/web/AGENTS.md")], commit=g.get("commit", ""), sensitive=g.get("sensitive", ""),
                post_cmds=post, generated=gen_paths, dod=t["dod"], install=False, checks=True, thinking=bool(g.get("thinking")))

def check(sp):
    bad = []
    if not sp["allowed"]: bad.append("allowed 为空")
    if not sp["dod"] or not all(d.get("id") and d.get("text") for d in sp["dod"]): bad.append("dod 缺失")
    if len(sp["instructions"]) < 400: bad.append("instructions 过短")
    if not re.match(r"^\w+\([\w-]+\): .+", sp["commit"]): bad.append("commit 格式不对")
    return bad

def work(t, retry=False):
    try:
        g = gen(t, hint="\n上次输出不合格，请补全 instructions（≥600 字）与 commit 格式。" if retry else "")
        sp = finalize(t, g); b = check(sp)
        with lock: res[t["id"]] = sp; errs[t["id"]] = b
    except Exception as e:
        with lock: errs[t["id"]] = ["生成失败：%s" % str(e)[:120]]

work(mine[0])
if errs.get(mine[0]["id"]) and "生成失败" in errs[mine[0]["id"]][0]:
    use_full_failed = True
    print("全文方案生成失败，改用节选：", errs[mine[0]["id"]]); plan = ctx_small; work(mine[0])
with ThreadPoolExecutor(4) as ex:
    list(ex.map(work, mine[1:]))
for tid in [k for k, v in errs.items() if v]:
    work(byid[tid], retry=True)
bad = {k: v for k, v in errs.items() if v}
OUT.write_text(json.dumps({k: res[k] for k in sorted(res) if not errs.get(k)}, ensure_ascii=False, indent=1), encoding="utf-8")
print("%s 规格：成功 %d / %d；不合格：%s" % (MS, len(res) - len(bad), len(mine), json.dumps(bad, ensure_ascii=False)))
