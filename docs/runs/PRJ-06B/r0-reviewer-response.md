# PRJ-06B 第 0 轮 reviewer 原始回复（2026-12-16 04:19:18 北京时间）

{
  "verdict": "needs_changes",
  "summary": "typecheck 失败：ProjectGantt.vue 第 434、449 行把 el-table 的 DefaultRow 直接传给需要 ProjectGanttTask 的函数，类型不匹配。其余检查通过，DoD 未完全满足。",
  "dod": [
    {
      "id": "D1",
      "met": false,
      "evidence": "typecheck 失败，D3 不满足，D1 依赖四项检查全绿，故未满足。"
    },
    {
      "id": "D2",
      "met": true,
      "evidence": "新增 GanttAdjustDialog.spec.ts、GanttPredecessorDialog.spec.ts、gantt-mapping.spec.ts 及 ProjectGantt.spec.ts 拖拽/前置用例，pnpm test 通过。"
    },
    {
      "id": "D3",
      "met": false,
      "evidence": "lint、test、build 通过，但 typecheck 失败：ProjectGantt.vue(434,41) 与 (449,53) DefaultRow 不能赋给 ProjectGanttTask。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/views/projects/ProjectGantt.vue",
      "issue": "第 434 行 predecessorLabel(row) 与第 449 行 openPredecessorDialog(row) 的 row 来自 el-table 默认插槽，类型为 DefaultRow，不能直接传给参数类型 ProjectGanttTask，导致 vue-tsc 报 TS2345。",
      "fix": "在模板中为 el-table 的 #default 插槽显式标注类型，例如 <template #default=\"{ row }: { row: ProjectGanttTask }\">，或把这两个函数参数改为接受 unknown 并在函数内做类型收窄；推荐前者，保持类型安全。"
    }
  ]
}