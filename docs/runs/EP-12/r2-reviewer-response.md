# EP-12 第 2 轮 reviewer 原始回复（2026-12-16 00:39:00 北京时间）

{
  "verdict": "needs_changes",
  "summary": "typecheck 失败：el-table-column 作用域插槽参数类型不兼容，需修正类型标注；其余检查通过。",
  "dod": [
    {
      "id": "D1",
      "met": true,
      "evidence": "ContentDemandView.vue 及 content 组件已改用 Element Plus 组件（el-table、el-dialog、el-button 等），状态列通过 STATUS_META 显示中文标签，测试覆盖中文状态显示。"
    },
    {
      "id": "D2",
      "met": false,
      "evidence": "lint/test/build 通过，但 typecheck 失败，报错位于 ContentDemandView.vue 第 412-470 行，作用域插槽参数类型不兼容。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/views/ContentDemandView.vue",
      "issue": "typecheck 失败：el-table-column 的 #default 作用域插槽参数被标注为 { row: ContentDemand }，但 Element Plus 实际传入类型为 { row: DefaultRow; column: TableColumnCtx<DefaultRow>; $index: number }，导致 TS2345 错误。",
      "fix": "移除模板插槽上的显式类型标注（如 `{ row }: { row: ContentDemand }`），改为在插槽内使用类型断言或直接使用 row 并配合 el-table 的泛型；推荐写法：`<template #default=\"{ row }\">` 并在脚本中通过 `(row as ContentDemand)` 访问字段，或使用 `el-table` 的 `#default=\"scope\"` 后 `scope.row as ContentDemand`。"
    }
  ]
}