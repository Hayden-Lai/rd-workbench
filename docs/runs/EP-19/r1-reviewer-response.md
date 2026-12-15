# EP-19 第 1 轮 reviewer 原始回复（2026-12-16 01:30:57 北京时间）

{
  "verdict": "needs_changes",
  "summary": "AiSettingsView.vue 中 el-table-column 作用域插槽的 row 类型标注导致 vue-tsc 类型检查失败；测试失败来自 WorkTypesView.spec.ts（不在本任务写入范围），需确认是否为本任务改动引起。",
  "dod": [
    {
      "id": "D1",
      "met": true,
      "evidence": "InitView.vue 与 AiSettingsView.vue 已迁移到 Element Plus 组件（el-button、el-table、el-dialog、el-switch、el-alert、el-empty、el-skeleton、el-steps 等），状态显示中文（已启用/未启用、初始化已完成等），按钮使用 el-button 符合规则。"
    },
    {
      "id": "D2",
      "met": false,
      "evidence": "typecheck 失败：AiSettingsView.vue 多处 el-table-column 作用域插槽 row 类型不兼容；test 失败：WorkTypesView.spec.ts 1 个用例失败（不在本任务写入范围）。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/views/settings/AiSettingsView.vue",
      "issue": "el-table-column 作用域插槽中显式标注 `{ row }: { row: AiProvider }` 与 Element Plus 的 DefaultRow 类型不兼容，导致 vue-tsc 报 TS2345，typecheck 失败。",
      "fix": "移除模板中作用域插槽的显式类型标注，改为 `#default=\"{ row }\"`，在插槽内部通过类型断言或辅助函数将 row 转为 AiProvider/AiModel；或使用 `(row as AiProvider)` 后再访问属性。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/settings/AiSettingsView.vue",
      "issue": "测试失败来自 WorkTypesView.spec.ts（不在本任务写入范围），但检查结果显示 test 失败，需确认是否为本任务改动间接影响（如全局 ElementPlus 注册或测试环境变化）。",
      "fix": "排查 WorkTypesView.spec.ts 失败原因；若与本任务无关，需在 progress.md 中说明并确认基线状态；若相关，修复后确保 test 全绿。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/settings/AiSettingsView.vue",
      "issue": "`providersWithoutKey` 和 `providersWithResults` 计算属性仅用于渲染提示，可考虑合并或简化，避免重复遍历。",
      "fix": "可选优化，不影响功能。"
    }
  ]
}