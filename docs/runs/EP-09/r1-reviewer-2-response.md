# EP-09 第 1 轮 reviewer 原始回复（2026-12-15 20:34:32 北京时间）

{
  "verdict": "needs_changes",
  "summary": "MyPlanTab 组件在测试中因依赖注入缺失导致 8 个用例失败，且 MyWorkView 任务页签被大幅改动，违反 D3「原样保留」；需修复注入与回退任务页签改动。",
  "dod": [
    {
      "id": "D1",
      "met": false,
      "evidence": "MyWorkView 外层已改为 el-tabs，计划页签内容在 MyPlanTab；但 MyPlanTab 测试全部失败，无法证明与设计稿一致。"
    },
    {
      "id": "D2",
      "met": false,
      "evidence": "代码中确认计划使用 confirmAction 二次确认，异议对话框校验 ≥10 字，无 prompt/confirm；但相关测试因组件挂载失败未通过。"
    },
    {
      "id": "D3",
      "met": false,
      "evidence": "MyWorkView.vue 中任务页签被大幅重构：新增进度/阻塞对话框、移除 window.prompt、调整样式与结构，TaskList 等组件虽未改但页面逻辑已变，不符合「原样保留」。"
    },
    {
      "id": "D4",
      "met": false,
      "evidence": "lint/typecheck/build 通过，但 test 失败（8 个用例失败），不满足全绿。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/components/tasks/MyPlanTab.vue",
      "issue": "组件 setup 中调用 inject('contentRef') 解构失败，导致测试挂载时抛出 TypeError，8 个用例失败。",
      "fix": "在测试的 global.provide 中提供 contentRef，或组件内对 inject 结果做默认值处理（如 inject('contentRef', null)），确保无依赖时也能正常渲染。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/views/MyWorkView.vue",
      "issue": "任务页签被大幅改动（新增进度/阻塞对话框、移除 window.prompt、调整样式与结构），违反 D3「任务页签原样保留，TaskList 等未改」。",
      "fix": "回退任务页签相关改动，仅保留外层 el-tabs 与计划页签的迁移；任务页签内容保持原有实现。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/components/tasks/MyPlanTab.spec.ts",
      "issue": "测试中未提供组件所需的 provide/inject 依赖，导致挂载失败；且测试断言依赖 Element Plus 内部结构，可能脆弱。",
      "fix": "在 createWrapper 的 global.provide 中提供 contentRef 等依赖；优先使用稳定的选择器或 data-testid 定位元素。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/components/tasks/MyPlanTab.vue",
      "issue": "handleCreateTask 使用动态 import vue-router 并捕获异常，逻辑绕弯且可能不符合路由约定。",
      "fix": "直接使用 useRouter 或通过 props/emit 交由父组件处理跳转，避免动态 import。"
    }
  ]
}