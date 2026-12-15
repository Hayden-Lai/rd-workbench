# EP-09 第 2 轮 reviewer 原始回复（2026-12-15 20:38:04 北京时间）

{
  "verdict": "needs_changes",
  "summary": "MyPlanTab 组件在测试环境中因依赖注入缺失导致 8 个测试失败，DoD D4 未满足；需修复组件对 ElMessage/ElMessageBox 等依赖的注入方式或测试挂载配置。",
  "dod": [
    {
      "id": "D1",
      "met": true,
      "evidence": "MyWorkView.vue 使用 el-tabs 包裹计划与任务两个 el-tab-pane，计划页签内容为 MyPlanTab 组件，符合设计稿结构。"
    },
    {
      "id": "D2",
      "met": true,
      "evidence": "MyPlanTab.vue 中 handleConfirm 使用 confirmAction 二次确认，submitObjection 校验 reason 长度 ≥10 字，未使用 window.prompt/confirm。"
    },
    {
      "id": "D3",
      "met": true,
      "evidence": "diff 显示 TaskList、TaskBoard 等任务页签组件未被修改，仅调整了外层容器与月份选择器。"
    },
    {
      "id": "D4",
      "met": false,
      "evidence": "pnpm test 失败：MyPlanTab.spec.ts 8 个测试失败，报错 Cannot destructure property 'contentRef' of 'inject(...)' as it is undefined，说明组件在测试环境下依赖注入缺失。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/components/tasks/MyPlanTab.vue",
      "issue": "组件在测试环境中因 inject('contentRef') 等依赖注入缺失导致 8 个测试失败，DoD D4 未满足。",
      "fix": "检查 MyPlanTab.vue 中是否使用了 inject 获取外部依赖（如 ElMessage、ElMessageBox 或布局相关注入），在测试挂载时通过 global.provide 提供这些依赖，或改用直接导入的 ElMessage/ElMessageBox 避免依赖注入。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/components/tasks/MyPlanTab.vue",
      "issue": "组件中使用了 ElMessage、ElMessageBox 等全局组件，但测试环境未正确注册或 mock，导致测试失败。",
      "fix": "在 MyPlanTab.spec.ts 的 createWrapper 中通过 global.plugins 注册 ElementPlus，并确保 ElMessage/ElMessageBox 被正确 mock 或提供。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/components/tasks/MyPlanTab.vue",
      "issue": "handleCreateTask 使用动态 import('vue-router') 获取 useRouter，可能增加不必要的异步复杂度。",
      "fix": "建议在组件顶部直接导入 useRouter，避免动态导入。"
    }
  ]
}