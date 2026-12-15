# EP-02 第 3 轮 reviewer 原始回复（2026-12-15 21:50:38 北京时间）

{
  "verdict": "needs_changes",
  "summary": "测试失败（9 个用例失败、627 个未处理错误），根因是 Element Plus 组件在测试环境触发递归更新/未处理错误，且 TaskDetailView 测试失败表明改动影响了范围外组件；DoD D4 未满足。",
  "dod": [
    {
      "id": "D1",
      "met": true,
      "evidence": "TaskList.vue 使用 el-table、el-pagination、el-tag、el-dropdown；MyWorkView.vue 使用 el-radio-group、el-select、el-input 等 Element Plus 组件。"
    },
    {
      "id": "D2",
      "met": true,
      "evidence": "MyWorkView.vue 使用 el-dialog 实现更新进度、阻塞、取消对话框，使用 confirmDanger 工具；无 window.prompt/confirm。"
    },
    {
      "id": "D3",
      "met": true,
      "evidence": "TaskList.vue 每行一个主按钮（开始/更新进度），其余操作在 el-dropdown 更多菜单中，按钮按 canEdit 权限隐藏。"
    },
    {
      "id": "D4",
      "met": false,
      "evidence": "test 失败：MyWorkView.spec.ts 7 个用例失败、TaskDetailView.spec.ts 2 个用例失败，627 个未处理错误。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/views/MyWorkView.vue",
      "issue": "测试失败：MyWorkView.spec.ts 7 个用例全部失败，报错 'Maximum recursive updates exceeded in component <ElSelect>' 和 627 个未处理错误。根因可能是 el-select 的 v-model 与 @change 触发 handleLocalFilterChange 导致递归更新，或 el-radio-group 的 @change 与 v-model 双向绑定冲突。",
      "fix": "检查 el-select 的 v-model 与 @change 是否同时触发导致递归；将 @change 改为 watch 或使用 @update:model-value；确保 el-radio-group 的 @change 不会在初始化时触发 loadFirstPage 造成循环。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/views/MyWorkView.vue",
      "issue": "TaskDetailView.spec.ts 2 个用例失败（'pending 负责人无证据表单且无开始' 期望不包含 '提交证据'，'草稿任务点击优先级可行内编辑并调用 PATCH'），说明本任务改动影响了范围外组件 TaskDetailView，可能通过共享的 TaskList 或全局样式/组件注册造成。",
      "fix": "检查 TaskList.vue 或 MyWorkView.vue 是否引入了影响 TaskDetailView 的全局副作用（如全局样式、组件注册、store 修改）；确保改动不越界影响其他视图。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/components/tasks/TaskList.vue",
      "issue": "el-dropdown 的 trigger 点击在测试中可能因 teleported=false 导致菜单未正确渲染或事件未触发，测试中 openRowMenu 使用 .el-dropdown 触发 click 可能不稳定。",
      "fix": "在测试中使用更稳定的选择器（如 .el-dropdown__trigger 或按钮），或确保 el-dropdown 在测试环境中正确挂载。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/MyWorkView.vue",
      "issue": "handleLocalFilterChange 在 page !== 1 时调用 loadFirstPage，但 el-select 的 @change 和 el-input 的 @input 可能在初始化时触发，导致不必要的请求或递归。",
      "fix": "使用 watch 监听筛选条件变化，避免在组件初始化时触发；或添加防抖/条件判断。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/components/tasks/TaskList.vue",
      "issue": "asTask 函数使用类型断言 row as Task，虽然 Element Plus 的 row 是 unknown，但可以更安全地处理。",
      "fix": "可保留，但建议在模板中直接使用类型标注或确保 row 类型正确。"
    }
  ]
}