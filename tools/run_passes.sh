#!/usr/bin/env bash
# run_retry.sh 结束后继续补跑：依赖链上的任务每一轮才能解锁一层，所以按 M1→M2→M3 反复跑，直到一整轮没有新合入（最多 4 轮）。不 push、不部署。
cd "$(dirname "$0")/.." || exit 1
while pgrep -f run_retry.sh >/dev/null || pgrep -f run_chain.sh >/dev/null; do sleep 30; done
done_count() { python3 -c "import json;print(sum(1 for t in json.load(open('docs/tasks.json')) if t['status']=='done'))"; }
for P in 1 2 3 4; do
  before=$(done_count)
  for MS in M1 M2 M3; do
    ms=$(echo "$MS" | tr 'A-Z' 'a-z')
    [ -s "tools/specs/$ms.json" ] || continue
    python3 tools/run_milestone.py "$MS" > "docs/runs/$ms-pass$P.log" 2>&1
    tail -1 "docs/runs/$ms-pass$P.log"
    python3 tools/ms_summary.py "$MS" "docs/runs/$ms-pass$P.log" >/dev/null
    git add docs/progress.md docs/tasks.json docs/cost-ledger docs/reviews && git commit -qm "docs(progress): $MS 第 $P 轮补跑小结" || true
  done
  after=$(done_count)
  echo "== PASS $P done: $before -> $after $(date +%m-%d\ %H:%M)"
  [ "$after" -le "$before" ] && break
done
echo "== PASSES DONE $(date +%m-%d\ %H:%M)"
