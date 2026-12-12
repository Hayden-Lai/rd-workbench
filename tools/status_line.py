#!/usr/bin/env python3
"""在 docs/progress.md 末尾维护唯一一行「当前状态」（供接手的人续上）。"""
import json, subprocess, time
from collections import Counter
from pathlib import Path
ps = subprocess.run("ps -eo pid,args | grep -E 'run_(chain|retry|passes|milestone)\\.|run_task|escalate' | grep -v grep", shell=True, capture_output=True, text=True).stdout
procs = []
for l in ps.splitlines():
    l = l.strip()
    if "run_task.py" in l or "escalate.py" in l:
        procs.append("任务 " + l.split()[-1] + ("（诊断）" if "escalate" in l else ""))
    elif "run_milestone.py" in l:
        procs.append("milestone " + l.split()[-1])
    elif "run_retry.sh" in l or "run_passes.sh" in l or "run_chain.sh" in l:
        procs.append(l.split("/")[-1].split()[-1] + "(pid %s)" % l.split()[0])
c = Counter(t["status"] for t in json.loads(Path("docs/tasks.json").read_text(encoding="utf-8")))
line = "**当前状态**（%s，Asia/Shanghai）：done %d / blocked %d；进程：%s；日志 docs/runs/（*-retry.log → *-pass N.log），run_passes.sh 在 retry 结束后逐层补跑直到无新合入。" % (time.strftime("%m-%d %H:%M"), c["done"], c["blocked"], "、".join(procs) or "无")
p = Path("docs/progress.md"); t = p.read_text(encoding="utf-8").splitlines()
t = [x for x in t if not x.startswith("**当前状态**")]
p.write_text("\n".join(t).rstrip("\n") + "\n\n" + line + "\n", encoding="utf-8")
print(line)
