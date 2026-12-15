# EP-09 第 0 轮 reviewer 原始回复（2026-12-15 20:30:13 北京时间）

{
  "verdict": "needs_changes",
  "summary": "四项检查中 lint 与 test 失败，且 MyWorkView.vue 存在未使用变量 wip 导致 lint 报错；MyPlanTab 测试失败源于组件文案与测试期望不一致及 el-radio-button 使用 label 属性触发弃用警告。",
  "dod": [
    {
      "id": "D1",
      "met": true,
      "evidence": "MyWorkView.vue 使用 el-tabs 包裹计划与任务两个页签，计划页签内容由 MyPlanTab 组件承载，符合设计稿结构。"
    },
    {
      "id": "D2",
      "met": true,
      "evidence": "MyPlanTab.vue 中确认计划调用 confirmAction 进行二次确认，提出异议使用 el-dialog 且校验 reason 长度 ≥10，未使用 prompt/confirm。"
    },
    {
      "id": "D3",
      "met": true,
      "evidence": "diff 显示 TaskList、TaskBoard 等任务页签相关组件未被修改，仅调整了外层容器与月份选择器。"
    },
    {
      "id": "D4",
      "met": false,
      "evidence": "lint 失败：MyWorkView.vue 第 41 行 wip 变量未使用；test 失败：MyPlanTab.spec.ts 两个用例失败，且存在 72 个未处理错误。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/views/MyWorkView.vue",
      "issue": "第 41 行存在未使用的变量 wip，导致 lint 失败，违反 D4。",
      "fix": "删除未使用的 wip 变量声明。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/components/tasks/MyPlanTab.vue",
      "issue": "提出异议校验失败时提示文案为「异议原因至少 10 个字」，而测试期望包含「至少 10 个字」，导致测试失败。",
      "fix": "将提示文案改为包含「至少 10 个字」的表述，例如「异议原因至少 10 个字」可改为「异议原因至少 10 个字」或调整测试期望，但测试文件只读，应修改组件文案。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/components/tasks/MyPlanTab.vue",
      "issue": "分类筛选测试失败：点击「支持」筛选后表格文本为空，可能因 el-radio-button 使用 label 属性作为值导致 v-model 未正确更新，或测试中查找 .el-radio-button 的方式与实际渲染不符。",
      "fix": "将 el-radio-button 的 label 属性改为 value 属性（Element Plus 2.14 已弃用 label 作为值），并确保 v-model 绑定正确；同时检查测试中筛选按钮的查找方式是否与实际 DOM 匹配。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/components/tasks/MyPlanTab.vue",
      "issue": "el-radio-button 使用 label 属性作为值，触发 Element Plus 弃用警告，且可能导致 v-model 行为异常。",
      "fix": "将 el-radio-button 的 label 属性改为 value 属性，并保持 v-model 绑定 categoryFilter。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/components/tasks/MyPlanTab.vue",
      "issue": "测试运行中出现 72 个未处理错误，包括 ElDropdown 递归更新超限，可能影响测试稳定性。",
      "fix": "检查 ElDropdown 的使用方式，避免在模板中直接绑定可能触发自身更新的响应式数据；必要时在测试中 stub ElDropdown 或调整组件实现。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/components/tasks/MyPlanTab.vue",
      "issue": "handleCreateTask 使用动态 import vue-router 并捕获异常，逻辑较绕，且与现有路由使用方式不一致。",
      "fix": "建议直接使用 useRouter 或通过 props 传入路由实例，避免动态 import 和异常捕获。"
    }
  ]
}