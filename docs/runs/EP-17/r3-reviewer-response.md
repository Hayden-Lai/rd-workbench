# EP-17 第 3 轮 reviewer 原始回复（2026-12-16 01:21:46 北京时间）

{
  "verdict": "needs_changes",
  "summary": "typecheck 与 test 均失败：el-table 插槽 row 类型未收窄导致 TS2345；WorkTypesView 测试因下拉菜单残留导致断言失败。需修复后重跑四项检查。",
  "dod": [
    {
      "id": "D1",
      "met": true,
      "evidence": "两个页面均已替换为 Element Plus 组件（el-table/el-dialog/el-dropdown/el-tag/el-alert/el-skeleton/el-empty/el-input-number 等），状态显示中文（启用/停用、团队/小组），按钮使用 el-button 且危险操作经 confirmDanger 二次确认。"
    },
    {
      "id": "D2",
      "met": false,
      "evidence": "lint 与 build 通过，但 typecheck 失败（OrgUnitsView.vue:370、WorkTypesView.vue:295 的 DefaultRow 类型不匹配），test 失败（WorkTypesView.spec.ts:218 默认类型菜单断言失败）。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/views/settings/OrgUnitsView.vue",
      "issue": "el-table 插槽 #default=\"{ row }\" 的 row 被推断为 Element Plus 的 DefaultRow，直接传给 handleRowCommand(row) 等要求 OrgUnitRow 的函数，导致 TS2345。",
      "fix": "在模板插槽内显式收窄类型，例如 #default=\"{ row }: { row: OrgUnitRow }\"，或定义列渲染函数/使用类型断言（避免 any）。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/views/settings/WorkTypesView.vue",
      "issue": "el-table 插槽 #default=\"{ row }\" 的 row 被推断为 DefaultRow，传给 handleCommand($event, row) 等要求 WorkType 的函数，导致 TS2345。",
      "fix": "在模板插槽内显式收窄类型，例如 #default=\"{ row }: { row: WorkType }\"，或定义列渲染函数/使用类型断言（避免 any）。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/views/settings/WorkTypesView.spec.ts",
      "issue": "测试「默认类型无编辑/删除，自定义类型有」在点击系统行更多按钮后，visibleDropdownItems 仍包含残留的编辑/删除菜单项，导致 expect(...).toBe(false) 失败。",
      "fix": "在断言前确保只读取当前打开的下拉菜单，或先关闭/清理残留菜单；可复用 clickRowMore 中已有的 document.body.click() 清理逻辑，并在每次打开后重新查询当前可见菜单。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/settings/OrgUnitsView.vue",
      "issue": "OrgUnitsView 中 el-table 的 rowClassName 使用 row.depth 判断子行，但 el-table 的 rowClassName 回调参数类型可能为 DefaultRow，需与类型收窄一并处理。",
      "fix": "将 rowClassName 参数显式标注为 { row: OrgUnitRow }，与插槽类型收窄保持一致。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/settings/WorkTypesView.vue",
      "issue": "WorkTypesView 中 el-table 的多个插槽重复使用 { row } 且未收窄类型，建议统一收窄，避免后续维护时再次出现类型错误。",
      "fix": "统一在插槽签名中标注 row 类型为 WorkType。"
    }
  ]
}