#!/usr/bin/env python3
"""按依赖顺序批量跑一个里程碑的任务。用法：python3 tools/run_milestone.py M1
- 已 done 的任务跳过（可断点续跑）；blocked / 无规格 / 崩溃的任务记录原因，其下游依赖任务一并跳过，其余继续。
- stdout 每个任务只打印一行摘要。隐含依赖：API 任务需要 TK-04、TK-07；Web 任务需要 TK-08。"""
import json, subprocess, sys, time
from pathlib import Path

MS = sys.argv[1]
TJ = Path("docs/tasks.json")


def load():
    return {t["id"]: t for t in json.loads(TJ.read_text(encoding="utf-8"))}


def sh(c, t=60):
    return subprocess.run(c, shell=True, capture_output=True, text=True, timeout=t)


def deps_of(t):
    d = list(t["dependsOn"])
    paths = " ".join(t["allowedPaths"])
    if "apps/api" in paths and t["id"] not in ("TK-04", "TK-05", "TK-06", "TK-07"):
        d += ["TK-04", "TK-07"]
    if "apps/web" in paths and t["id"] != "TK-08":
        d += ["TK-08"]
    return [x for x in dict.fromkeys(d) if x != t["id"]]


def run_one(tid):
    try:
        r = subprocess.run([sys.executable, "tools/run_task.py", tid], capture_output=True, text=True, timeout=5400)
        last = (r.stdout.strip().splitlines() or [""])[-1]
        return json.loads(last)
    except Exception as e:
        return {"status": "crashed", "rework": "?", "cost_usd": 0, "last": {"summary": "运行异常：%s" % str(e)[:80]}}


tasks = load()
specs = {}
for f in sorted(Path("tools/specs").glob("m*.json")):
    specs.update(json.loads(f.read_text(encoding="utf-8")))
todo = [t for t in tasks.values() if t["milestone"] == MS]
order, seen = [], set()
while len(order) < len(todo):
    prog = False
    for t in todo:
        if t["id"] in seen: continue
        if all(d in seen or d not in {x["id"] for x in todo} for d in deps_of(t)):
            order.append(t); seen.add(t["id"]); prog = True
    if not prog:
        order += [t for t in todo if t["id"] not in seen]; break
fail, total, merged = {}, 0.0, 0
print("== %s 开始 %s，共 %d 个任务" % (MS, time.strftime("%m-%d %H:%M"), len(order)), flush=True)
for t in order:
    tid = t["id"]
    cur = load()[tid]
    if cur["status"] == "done":
        print("%s 已完成，跳过" % tid, flush=True); continue
    bad = [d for d in deps_of(t) if d in fail or (d in tasks and load()[d]["status"] != "done")]
    if bad:
        fail[tid] = "依赖未完成：" + ",".join(bad)
        print("%s SKIP  %s" % (tid, fail[tid]), flush=True); continue
    if tid not in specs:
        fail[tid] = "无规格（m1.json 缺失或不合格）"; print("%s SKIP  %s" % (tid, fail[tid]), flush=True); continue
    dirty = [l for l in sh("git status --porcelain -uall").stdout.splitlines() if not any(x in l for x in ("docs/cost-ledger", "docs/reviews", "docs/progress.md", "docs/tasks.json"))]
    if dirty:  # 上一个任务异常退出留下的残渣，回到上次提交
        sh("git reset -q --hard HEAD && git clean -fdq"); print("  （清理了异常残留 %d 项）" % len(dirty), flush=True)
    d = run_one(tid)
    total += d.get("cost_usd", 0) or 0
    if d["status"] != "done":
        # 失败后自动诊断一次（v4-pro thinking 读报告+补丁+需求，写修复说明进规格），再给 2 次编写
        e = sh("%s tools/escalate.py %s" % (sys.executable, tid), 900)
        if e.returncode == 0:
            print("  %s 已诊断：%s" % (tid, e.stdout.strip()[-150:]), flush=True)
            sh("git add tools/specs docs/reviews docs/cost-ledger && git commit -qm 'chore(specs): %s 失败诊断写入规格'" % tid)
            d = run_one(tid)
            total += d.get("cost_usd", 0) or 0
    if d["status"] == "done":
        merged += 1
        print("%s DONE  rw%s $%.3f %s" % (tid, d["rework"], d["cost_usd"], d.get("commit", "")), flush=True)
    else:
        why = (d.get("last", {}).get("summary") or d.get("last", {}).get("error") or "")[:90].replace("\n", " ")
        fail[tid] = "blocked：" + why
        print("%s BLOCK rw%s $%.3f %s" % (tid, d.get("rework"), d.get("cost_usd", 0), why), flush=True)
print("== %s 结束 %s：合入 %d，失败/跳过 %d，本次费用 $%.3f" % (MS, time.strftime("%m-%d %H:%M"), merged, len(fail), total), flush=True)
