#!/usr/bin/env bash
# 连跑结束后补跑一遍：重跑总管再诊断过的失败任务，并让之前被依赖卡住的下游任务有机会跑。
cd "$(dirname "$0")/.." || exit 1
while pgrep -f run_chain.sh >/dev/null; do sleep 30; done
for MS in M1 M2 M3; do
  ms=$(echo "$MS" | tr 'A-Z' 'a-z')
  [ -s "tools/specs/$ms.json" ] || continue
  python3 tools/run_milestone.py "$MS" > "docs/runs/$ms-retry.log" 2>&1
  tail -1 "docs/runs/$ms-retry.log"
  python3 tools/ms_summary.py "$MS" "docs/runs/$ms-retry.log" >/dev/null
  git add docs/progress.md docs/tasks.json docs/cost-ledger docs/reviews && git commit -qm "docs(progress): $MS 补跑小结" || true
done
echo "== RETRY DONE $(date +%m-%d\ %H:%M)"
