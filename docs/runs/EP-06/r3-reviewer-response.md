# EP-06 第 3 轮 reviewer 原始回复（2026-12-16 00:02:14 北京时间）

{
  "verdict": "needs_changes",
  "summary": "AcceptanceQueueTable.vue 存在模板标签未闭合（el-table 泛型写法错误），导致 lint/test/build 全部失败；同时 el-table 作用域插槽 row 类型推断为 DefaultRow，传给强类型函数导致 typecheck 失败。需修复模板语法与类型标注。",
  "dod": [
    {
      "id": "D1",
      "met": true,
      "evidence": "AcceptanceQueueTable.vue 已改用 el-table/el-checkbox/el-tag/el-dropdown，EvidenceDialog.vue 改用 el-drawer，RejectDialog.vue 改用 el-dialog，AcceptanceView.vue 改用 el-select/el-empty/el-pagination/el-skeleton。"
    },
    {
      "id": "D2",
      "met": true,
      "evidence": "AcceptanceView.vue 通过 confirmAction 对单条通过和批量通过进行确认；RejectDialog.vue 强制驳回原因非空且至少 5 字，确认按钮在 invalid 时禁用。"
    },
    {
      "id": "D3",
      "met": true,
      "evidence": "diff 中已移除 BaseModal、BaseButton、BaseEmpty、BaseLoading、BaseError 等导入，未发现 window.confirm/window.prompt。"
    },
    {
      "id": "D4",
      "met": false,
      "evidence": "lint 报 vue/no-parsing-error（x-invalid-end-tag），typecheck 报 4 个 TS2345，test 报 SyntaxError: Invalid end tag，build 报 Invalid end tag，四项检查均失败。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/components/acceptance/AcceptanceQueueTable.vue",
      "issue": "模板中 `<el-table<AcceptanceQueueItem>` 是非法 Vue 模板语法，导致 el-table 标签未正确闭合，lint/test/build 全部失败。",
      "fix": "改为 `<el-table :data=\"items\" size=\"small\" class=\"acceptance-table\">`，不要使用泛型写法；如需类型提示，在 script 中定义 row 类型并在插槽内显式断言。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/components/acceptance/AcceptanceQueueTable.vue",
      "issue": "el-table 作用域插槽的 row 被推断为 DefaultRow，传给 isOverdue(row)、handleCommand(command, row) 等强类型函数导致 TS2345。",
      "fix": "在插槽内使用类型断言，如 `#default=\"{ row }: { row: AcceptanceQueueItem }\"`，或定义 `const asQueueItem = (row: unknown) => row as AcceptanceQueueItem` 后调用。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/components/acceptance/AcceptanceQueueTable.vue",
      "issue": "`todayDate` 使用 `new Date().toISOString().slice(0, 10)` 计算逾期，存在时区偏差（UTC 日期与 Asia/Shanghai 不一致），且组件每次渲染都会重新计算。",
      "fix": "使用本地日期格式化（如 `new Date().toLocaleDateString('sv-SE')` 或手动拼接本地年月日），或由父组件传入当前日期，避免时区问题。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/components/acceptance/AcceptanceQueueTable.vue",
      "issue": "`handleCommand` 中两个独立 if 判断可改为 else-if，避免未来扩展时误触发多个分支。",
      "fix": "改为 `if (command === 'pass') { ... } else if (command === 'reject') { ... }`。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/AcceptanceView.vue",
      "issue": "`canReviewEvidence` 依赖 `items.value.some(...)` 判断证据详情是否可操作，但分页后当前页可能不包含该任务，导致已通过/已驳回状态或翻页后按钮隐藏。",
      "fix": "改为基于 `evidenceTask.value` 的状态判断（如 `evidenceTask.value?.status === 'pending'`），或单独查询任务状态，不依赖当前页 items。"
    }
  ]
}