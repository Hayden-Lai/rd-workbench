# EP-17 第 0 轮 reviewer 原始回复（2026-12-16 01:11:59 北京时间）

{
  "verdict": "needs_changes",
  "summary": "typecheck 与 test 均失败：el-table 插槽 row 类型未收窄导致 TS2345；WorkTypesView 测试中系统类型下拉菜单残留了上一次自定义类型的菜单项，断言失败。",
  "dod": [
    {
      "id": "D1",
      "met": true,
      "evidence": "两个页面均已替换为 Element Plus 组件（el-table/el-dialog/el-dropdown/el-tag 等），状态用中文标签显示，按钮符合 Element Plus 规则。"
    },
    {
      "id": "D2",
      "met": false,
      "evidence": "typecheck 失败（OrgUnitsView.vue:370、WorkTypesView.vue:295），test 失败（WorkTypesView.spec.ts:200），不满足全绿。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/views/settings/OrgUnitsView.vue",
      "issue": "el-table 的 #default=\"{ row }\" 中 row 被推断为 DefaultRow，传给 handleRowCommand(row) 时 TS2345 报错，typecheck 失败。",
      "fix": "在模板插槽内将 row 收窄为 OrgUnitRow，例如 handleRowCommand($event, row as OrgUnitRow)，或在 script 中定义接受 DefaultRow 并内部校验/转换的函数。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/views/settings/WorkTypesView.vue",
      "issue": "el-table 的 #default=\"{ row }\" 中 row 被推断为 DefaultRow，传给 handleCommand($event, row) 时 TS2345 报错，typecheck 失败。",
      "fix": "在模板插槽内将 row 收窄为 WorkType，例如 handleCommand($event, row as WorkType)，或调整 handleCommand 参数类型并做运行时校验。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/views/settings/WorkTypesView.spec.ts",
      "issue": "测试「默认类型无编辑/删除，自定义类型有」在点击系统行「更多」后，下拉菜单中仍包含上一次自定义类型菜单的「编辑/删除」项，导致 expect(...).toBe(false) 失败。",
      "fix": "每次断言前先关闭/清理已打开的下拉菜单（例如点击其他区域或等待菜单销毁），或只查询当前可见的 dropdown menu 实例；确保系统行菜单只包含「停用」。"
    }
  ]
}