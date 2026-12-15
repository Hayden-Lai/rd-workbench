# EP-06 第 2 轮 reviewer 原始回复（2026-12-15 23:58:54 北京时间）

{
  "verdict": "needs_changes",
  "summary": "typecheck 失败：AcceptanceQueueTable.vue 中 el-table 插槽的 row 被推断为 DefaultRow，传给需要 AcceptanceQueueItem 的函数导致 4 处 TS2345。需修复类型后才能合入。",
  "dod": [
    {
      "id": "D1",
      "met": true,
      "evidence": "AcceptanceQueueTable.vue 使用 el-table/el-checkbox/el-dropdown/el-tag/el-empty/el-skeleton；EvidenceDialog.vue 使用 el-drawer/el-empty/el-button；RejectDialog.vue 使用 el-dialog/el-form/el-input；AcceptanceView.vue 使用 el-select/el-pagination/el-empty/el-skeleton/ElMessage。"
    },
    {
      "id": "D2",
      "met": true,
      "evidence": "AcceptanceView.vue 通过 confirmAction 对单条通过和批量通过进行确认；RejectDialog.vue 校验驳回原因非空且至少 5 字，invalid 时禁用确认按钮。测试覆盖确认/取消与驳回原因长度。"
    },
    {
      "id": "D3",
      "met": true,
      "evidence": "diff 中已删除 BaseModal 相关 import 与使用；未发现 window.confirm/window.prompt；确认改用 utils/confirm.ts 的 confirmAction。"
    },
    {
      "id": "D4",
      "met": false,
      "evidence": "lint/test/build 通过，但 typecheck 失败：AcceptanceQueueTable.vue 92/101/112/143 行 TS2345，DefaultRow 不能赋给 AcceptanceQueueItem。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/components/acceptance/AcceptanceQueueTable.vue",
      "issue": "el-table 的 #default=\"{ row }\" 中 row 被推断为 DefaultRow，传给 isOverdue(row)、handleCommand($event, row)、toggleOne(row.taskId, ...) 等需要 AcceptanceQueueItem 的函数，导致 typecheck 4 处 TS2345。",
      "fix": "为 el-table 增加泛型或对插槽 row 做类型收窄。推荐：<el-table :data=\"items\" ...> 改为 <el-table<AcceptanceQueueItem> :data=\"items\" ...>（Element Plus 支持泛型），或在每个插槽内用 const item = row as AcceptanceQueueItem 后使用 item；不要用 @ts-ignore。"
    }
  ]
}