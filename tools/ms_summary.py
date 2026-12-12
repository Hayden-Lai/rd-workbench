#!/usr/bin/env python3
"""里程碑小结：追加到 docs/progress.md。用法：python3 tools/ms_summary.py M2 docs/runs/m2-chain.log"""
import csv, glob, json, sys, time
from pathlib import Path
MS, LOG = sys.argv[1], sys.argv[2]
tasks = [t for t in json.loads(Path("docs/tasks.json").read_text(encoding="utf-8")) if t["milestone"] == MS]
specs = {}
for f in sorted(glob.glob("tools/specs/m*.json")):
    specs.update(json.loads(Path(f).read_text(encoding="utf-8")))
log = Path(LOG).read_text(encoding="utf-8", errors="ignore").splitlines() if Path(LOG).exists() else []
why = {}
for l in log:
    p = l.split(None, 2)
    if len(p) >= 2 and p[0].startswith("TK-") and p[1] in ("BLOCK", "SKIP"):
        why[p[0]] = (p[1] + " " + (p[2] if len(p) > 2 else ""))[:120]
done = [t["id"] for t in tasks if t["status"] == "done"]
notdone = [t["id"] for t in tasks if t["status"] != "done"]
SENS = ("认证", "权限", "数据范围", "积分", "计分", "结算", "上传", "密钥")
review = [t["id"] for t in tasks if t["status"] == "done" and any(k in (specs.get(t["id"], {}).get("sensitive") or "") for k in SENS) and t.get("review") != "manager"]
total = 0.0
with open("docs/cost-ledger/ledger.csv", encoding="utf-8") as f:
    for r in csv.DictReader(f):
        try: total += float(r["cost_usd"])
        except Exception: pass
L = ["", "## %s 批量运行小结（%s 北京时间）" % (MS, time.strftime("%m-%d %H:%M")), "",
     "- 完成 %d / %d：%s" % (len(done), len(tasks), "、".join(done) or "—"),
     "- 未完成 %d：" % len(notdone)]
L += ["  - %s：%s" % (i, why.get(i, "未运行/状态 %s" % next(t["status"] for t in tasks if t["id"] == i))) for i in notdone]
L += ["- 待总管亲审（敏感类，DeepSeek 自审已合入）：%s" % ("、".join(review) or "无"),
      "- DeepSeek 累计费用：$%.3f" % total, ""]
pg = Path("docs/progress.md"); pg.write_text(pg.read_text(encoding="utf-8").rstrip("\n") + "\n" + "\n".join(L), encoding="utf-8")
print("\n".join(L))
