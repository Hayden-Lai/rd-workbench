#!/usr/bin/env python3
"""任务 blocked 后的总管诊断（自动版）：用 deepseek-v4-pro（thinking）读失败报告、补丁、规格和相关需求条目，
找出根因并写成精确修复说明，追加到规格 instructions，标记 escalated=True、max_rework=1（再给 2 次编写）。
用法：python3 tools/escalate.py TK-xx    退出码：0 已写入；3 已诊断过；1 失败。"""
import json, re, subprocess, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import ds_client

tid = sys.argv[1]
f = next((p for p in sorted(Path("tools/specs").glob("m*.json")) if tid in json.loads(p.read_text(encoding="utf-8"))), None)
if not f:
    print("无规格"); sys.exit(1)
d = json.loads(f.read_text(encoding="utf-8")); s = d[tid]
nesc = int(s.get("escalations", 1 if s.get("escalated") else 0))
if nesc >= 3:  # 每个任务最多诊断 3 次，防止无限烧钱
    print("已诊断过 %d 次" % nesc); sys.exit(3)
def rd(p, cap):
    try:
        t = Path(p).read_text(encoding="utf-8")
    except Exception:
        return ""
    return t[:cap]
report = rd("docs/reviews/%s.md" % tid, 16000)
try:
    _dts = subprocess.run(["node", "tools/dts_digest.mjs", "apps/api/src/"], capture_output=True, text=True, timeout=300).stdout[:45000]
except Exception:
    _dts = ""
patch = rd("docs/reviews/%s.blocked.patch" % tid, 45000)
spec_txt = s.get("instructions", "") + "\n" + "\n".join(x["text"] for x in s.get("dod", []))
ids = sorted(set(re.findall(r"R-[A-Z]+-\d+|T-\d+", spec_txt + report)))
req = Path("docs/requirements.md").read_text(encoding="utf-8").splitlines()
req_lines = [l for l in req if any(i in l for i in ids)][:80]
sysmsg = ("你是研发工作台项目的技术总管。一个任务被代码模型连续写了 4 次都没通过审核/检查。你的工作是诊断，不是写代码。"
          "以 requirements 原文为最高依据；如果规格本身与 requirements 矛盾或自相矛盾（例如测试期望与公式不符、允许写入的文件不够），必须指出并给出改正后的规格条目。"
          "只输出一个 JSON 对象：{\"root_cause\": string（具体到文件/函数/事件绑定/测试用例）, \"spec_wrong\": boolean, "
          "\"fix_notes\": string（给代码模型的精确修复说明：问题是什么、为什么错、要改成什么样、验收怎么测，条目化，可直接覆盖规格中冲突的部分）, "
          "\"extra_allowed\": string[]（必须额外允许写入的文件，仅 apps/ packages/ docs/api/paths/ 下，没有就 []）}")
user = "\n\n".join(["## 任务规格\n" + json.dumps({k: s.get(k) for k in ("title", "allowed", "instructions", "dod", "extra_checks")}, ensure_ascii=False)[:20000],
                    "## 相关需求条目（requirements.md 原文）\n" + "\n".join(req_lines),
                    "## 现有代码签名清单（.d.ts，真实导出；判断「某符号是否存在/签名是否匹配」以此为准，不要猜）\n" + _dts,
                    "## 最后的审核报告（含失败检查的真实输出）\n" + report, "## 最后一版代码补丁（被打回）\n" + patch])
text, rec = ds_client.call_full([{"role": "system", "content": sysmsg}, {"role": "user", "content": user}], "deepseek-v4-pro",
                                task=tid, round_no=9, role="diagnose", max_tokens=16000, thinking=True)
m = re.search(r"\{.*\}", text, re.S)
try:
    j = json.loads(m.group(0))
except Exception:
    print("诊断输出无法解析"); sys.exit(1)
d = json.loads(f.read_text(encoding="utf-8")); s = d[tid]  # 调用期间规格文件可能被人工诊断改过：写回前重读，只合并本任务的改动
s["instructions"] += "\n\n## 总管诊断（第 %d 次；前几次失败的根因与修复说明，与上文冲突时以最新一次为准）\n根因：%s\n%s" % (nesc + 1, j.get("root_cause", ""), j.get("fix_notes", ""))
ex = [p for p in j.get("extra_allowed", []) if p.startswith(("apps/", "packages/", "docs/api/paths/")) and ".." not in p]
s["allowed"] = sorted(set(s["allowed"]) | set(ex))
s["escalated"] = True; s["escalations"] = nesc + 1; s["max_rework"] = 2; s["thinking"] = True
f.write_text(json.dumps(d, ensure_ascii=False, indent=1), encoding="utf-8")
Path("docs/reviews/%s.diagnosis.md" % tid).write_text("# %s 诊断\n\n- 规格有误：%s\n- 根因：%s\n\n%s\n" % (tid, j.get("spec_wrong"), j.get("root_cause"), j.get("fix_notes")), encoding="utf-8")
print(json.dumps({"task": tid, "spec_wrong": j.get("spec_wrong"), "cost": rec["cost_usd"]}, ensure_ascii=False))
