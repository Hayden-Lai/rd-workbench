# EP-02 第 2 轮 reviewer 原始回复（2026-12-15 21:44:24 北京时间）

{
  "verdict": "needs_changes",
  "summary": "测试失败（10 个用例），存在递归更新错误与 TaskDetailView 越界影响，DoD D4 未满足；需修复测试与组件实现。",
  "dod": [
    {
      "id": "D1",
      "met": true,
      "evidence": "TaskList.vue 使用 el-table、el-pagination，MyWorkView.vue 使用 el-select、el-input、el-radio-group 等 Element Plus 组件。"
    },
    {
      "id": "D2",
      "met": true,
      "evidence": "MyWorkView.vue 使用 el-dialog 实现更新进度、阻塞、取消，无 window.prompt/confirm；PlanActions.vue 使用 el-dialog。"
    },
    {
      "id": "D3",
      "met": true,
      "evidence": "TaskList.vue 每行一个主按钮（开始/更新进度），其余操作在 el-dropdown 更多菜单，按钮按 canEdit 权限隐藏。"
    },
    {
      "id": "D4",
      "met": false,
      "evidence": "test 失败：TaskList.spec.ts 1 个失败、TaskDetailView.spec.ts 2 个失败、MyWorkView.spec.ts 7 个失败，共 10 个失败。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/views/MyWorkView.vue",
      "issue": "MyWorkView.spec.ts 7 个用例全部失败，报错 Maximum recursive updates exceeded in component <ElSelect>，且存在 Unhandled error during execution of watcher callback。根因可能是 el-select 的 v-model 与 @change 触发 loadFirstPage 导致递归更新，或 el-tabs 与 el-select 在测试环境下的响应式循环。",
      "fix": "检查 el-select 的 v-model 与 @change 处理逻辑，避免在 change 事件中同步修改依赖的响应式状态；必要时在测试中 mock ResizeObserver 或使用 nextTick 等待更新。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/components/tasks/TaskList.vue",
      "issue": "TaskList.spec.ts 中 '渲染任务行、状态标签颜色与操作按钮' 失败：Cannot call classes on an empty DOMWrapper，说明 .status-dot 元素未渲染或选择器错误。",
      "fix": "检查 el-table 渲染后的 DOM 结构，确认 .status-dot 类名是否正确应用；或调整测试选择器以匹配实际渲染的元素。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/views/TaskDetailView.spec.ts",
      "issue": "TaskDetailView.spec.ts 2 个用例失败，但 TaskDetailView.vue 不在允许写入范围内。失败原因可能是 MyWorkView.vue 或 TaskList.vue 的改动影响了共享组件或全局状态，导致 TaskDetailView 测试失败。",
      "fix": "排查 MyWorkView.vue 或 TaskList.vue 是否引入了全局副作用（如 ElementPlus 插件注册、全局样式、store 修改），确保不影响其他视图的测试。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/MyWorkView.vue",
      "issue": "el-select 的 @change 事件调用 handleLocalFilterChange，该函数在 page !== 1 时调用 loadFirstPage，可能触发递归更新。",
      "fix": "将筛选变化与分页加载解耦，避免在 change 事件中直接修改 page 并触发 load；使用 watch 或防抖处理。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/components/tasks/TaskList.vue",
      "issue": "el-dropdown 的 trigger 点击在测试中可能因 teleported 或 ResizeObserver 缺失导致菜单未渲染，测试中 openRowMenu 可能失败。",
      "fix": "确保测试环境正确 mock ResizeObserver，并检查 el-dropdown 的 teleported 属性设置，必要时在测试中等待菜单渲染。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/MyWorkView.vue",
      "issue": "currentMonth 使用 new Date().toISOString().slice(0,7)，在 Asia/Shanghai 时区下可能得到 UTC 月份，与业务月份不一致。",
      "fix": "使用 Intl.DateTimeFormat 或 dayjs 获取 Asia/Shanghai 时区的当前月份。"
    }
  ]
}