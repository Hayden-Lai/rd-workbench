# EP-17 第 1 轮 reviewer 原始回复（2026-12-16 01:14:36 北京时间）

{
  "verdict": "needs_changes",
  "summary": "页面已迁移到 Element Plus，但 WorkTypesView.spec.ts 中「默认类型无编辑/删除」用例因下拉菜单残留导致断言失败，test 检查未通过，需修复测试或组件渲染逻辑。",
  "dod": [
    {
      "id": "D1",
      "met": true,
      "evidence": "OrgUnitsView.vue 与 WorkTypesView.vue 均改用 el-button/el-table/el-dialog/el-dropdown/el-tag 等 Element Plus 组件，状态文案为中文（启用/停用、团队/小组），符合按钮规则。"
    },
    {
      "id": "D2",
      "met": false,
      "evidence": "lint/typecheck/build 通过，但 test 失败：WorkTypesView.spec.ts > work types page > 默认类型无编辑/删除，自定义类型有，期望 menuItems 不含编辑/删除，实际为 true。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/views/settings/WorkTypesView.spec.ts",
      "issue": "测试失败：点击系统类型行的「更多」后，查询 .el-dropdown-menu__item 时仍包含上一次打开的自定义类型下拉菜单项（编辑/删除），导致断言 expected true to be false。",
      "fix": "在 clickRowMore 中关闭下拉后，需等待 Element Plus 将旧菜单从 DOM 移除（例如 await nextTick 后再查询，或使用更精确的菜单容器选择器，如 .el-dropdown__popper 中当前可见的菜单），确保只读取当前打开的下拉菜单项。"
    }
  ]
}