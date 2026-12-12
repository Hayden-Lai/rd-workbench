#!/usr/bin/env bash
# 连跑 M1→M2→M3：缺规格先生成；每个里程碑结束在 progress.md 追加小结并提交。不 push、不部署。
cd "$(dirname "$0")/.." || exit 1
for MS in M1 M2 M3; do
  ms=$(echo "$MS" | tr 'A-Z' 'a-z')
  if [ ! -s "tools/specs/$ms.json" ]; then
    echo "== 生成 $MS 规格 $(date +%m-%d\ %H:%M)"
    python3 tools/gen_specs.py "$MS" 2>&1 | tail -3
    git add "tools/specs/$ms.json" docs/cost-ledger && git commit -qm "chore(specs): 生成 $MS 任务规格（以 requirements 原文为准）"
  fi
  python3 tools/run_milestone.py "$MS" > "docs/runs/$ms-chain.log" 2>&1
  tail -1 "docs/runs/$ms-chain.log"
  python3 tools/ms_summary.py "$MS" "docs/runs/$ms-chain.log"
  git add docs/progress.md docs/tasks.json docs/cost-ledger docs/reviews && git commit -qm "docs(progress): $MS 批量运行小结" || true
done
echo "== CHAIN DONE $(date +%m-%d\ %H:%M)"
