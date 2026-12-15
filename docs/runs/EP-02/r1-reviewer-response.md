# EP-02 第 1 轮 reviewer 原始回复（2026-12-15 21:38:20 北京时间）

{
  "verdict": "needs_changes",
  "summary": "typecheck 与 test 均失败，TaskList 模板中 el-table 插槽 row 类型推断为 DefaultRow 导致 12 处类型错误；测试失败源于组件未正确渲染（el-table 需要 ResizeObserver/宽度环境）及测试选择器与实现不匹配。",
  "dod": [
    {
      "id": "D1",
      "met": false,
      "evidence": "TaskList 已改用 el-table/el-pagination，MyWorkView 已改用 el-radio-group/el-select/el-input 等 Element Plus 组件，但 typecheck 失败，无法判定 D1 完全满足。"
    },
    {
      "id": "D2",
      "met": false,
      "evidence": "MyWorkView 已用 el-dialog 替换 window.prompt/confirm，PlanActions 已用 el-dialog，但测试失败（PlanActions 异议弹窗校验、MyWorkView 对话框相关用例），无法判定 D2 完全满足。"
    },
    {
      "id": "D3",
      "met": false,
      "evidence": "TaskList 已实现每行一个主按钮（开始/更新进度）+ 更多菜单（el-dropdown），但测试失败（TaskList 渲染用例），无法判定 D3 完全满足。"
    },
    {
      "id": "D4",
      "met": false,
      "evidence": "lint 通过、build 通过，但 typecheck 失败（12 处 TS2345）、test 失败（13 个用例失败），D4 未满足。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/components/tasks/TaskList.vue",
      "issue": "el-table 的 #default=\"{ row }\" 插槽中 row 被推断为 DefaultRow 类型，传给 isOverdue(row)、canStart(row)、canProgress(row)、canBlock(row)、canUnblock(row)、canSubmit(row)、canCancel(row)、mainAction(row)、emitAction(..., row)、emit('cancel', row) 等函数时产生 12 处 TS2345 类型错误，导致 typecheck 失败。",
      "fix": "在 el-table 上显式声明泛型或为插槽 row 添加类型断言。推荐方案：将 el-table 改为 `<el-table :data=\"tasks\" row-key=\"id\">` 并在每个插槽内使用 `(row as Task)`，或使用 Element Plus 提供的 `TableColumnCtx<Task>` 类型；更简洁的做法是在 script 中定义 `function asTask(row: unknown): Task { return row as Task; }` 并在模板中调用。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/components/tasks/TaskList.spec.ts",
      "issue": "TaskList 测试 3 个用例失败：渲染任务行、草稿任务显示开始按钮、点击取消任务。失败原因是 el-table 在 jsdom 环境下未正确渲染（输出 'Total 0 1' 而非任务内容），且 el-dropdown 菜单项未渲染导致 trigger 失败。",
      "fix": "在测试中为 el-table 提供必要的环境：确保 ResizeObserver mock 已安装（已做），但还需设置容器宽度或使用 `attachTo: document.body` 并等待 nextTick；el-dropdown 需要 `teleported=\"false\"`（已设置）但菜单渲染需要触发 click 后等待 DOM 更新，建议在 openRowMenu 中增加 `await nextTick()` 或使用 `wrapper.vm.$nextTick()`。另外检查 el-table 是否因缺少 `height` 或容器宽度而渲染为空。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/views/MyWorkView.spec.ts",
      "issue": "MyWorkView 测试 7 个用例全部失败，报错 'Maximum recursive updates exceeded in component <ElSelect>'，且多个用例因组件未正确渲染而失败。根因可能是 el-select 在测试中因 v-model 绑定与 watch 循环触发，或 el-radio-group 的 label 属性使用方式导致递归更新。",
      "fix": "检查 MyWorkView 中 el-select 的 v-model 绑定与 watch 逻辑：`watch([quickFilter, searchKeyword, statusFilter, priorityFilter], ...)` 中当 page 变化时触发 load，而 load 又可能改变 tasks 导致 quickTabs 重新计算，形成循环。建议在 watch 中增加条件判断避免不必要的 page 重置，或使用 `flush: 'post'`。另外 el-radio-button 的 label 属性在 Element Plus 2.x 中已废弃，应改用 value 属性（测试输出中有相关警告）。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/components/tasks/PlanActions.spec.ts",
      "issue": "PlanActions 测试 1 个用例失败：异议弹窗校验 10 字后提交，期望包含 '至少 10 个字' 但实际未显示。原因是 el-form-item 的 error 属性在 el-input 内部校验时可能未正确传递，或 reasonError 的计算逻辑在 el-dialog 中未触发。",
      "fix": "检查 PlanActions.vue 中 reasonError 的计算逻辑：当前代码中 reasonError 可能只在 submitObjection 时设置，但 el-form-item 的 error 属性需要响应式更新。建议在模板中直接绑定 `:error=\"reasonError\"` 并确保 reasonError 在输入变化时清空，或在 el-form 上使用 rules 进行校验。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/MyWorkView.vue",
      "issue": "el-radio-button 使用 label 属性作为值（如 `<el-radio-button label=\"list\">`），Element Plus 2.x 已废弃 label 作为 value 的用法，测试输出中有警告 'label act as value is about to be deprecated'，应改用 value 属性。",
      "fix": "将所有 el-radio-button 的 label 属性改为 value 属性，例如 `<el-radio-button value=\"list\">列表</el-radio-button>`，同时确保 v-model 绑定的值与 value 匹配。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/MyWorkView.vue",
      "issue": "watch([quickFilter, searchKeyword, statusFilter, priorityFilter], ...) 中当 page 不为 1 时重置 page 为 1，但 page 的 watch 又会触发 load，可能导致多次请求或递归更新。",
      "fix": "合并 watch 逻辑或使用标志位避免重复触发：例如在筛选变化时直接调用 load 并重置 page，而不是依赖 page 的 watch 触发 load。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/components/tasks/TaskList.vue",
      "issue": "el-dropdown 中 '查看详情' 菜单项使用 RouterLink 包裹，但 el-dropdown-item 内部嵌套 RouterLink 可能导致样式或事件问题。",
      "fix": "建议将 RouterLink 替换为 @click 事件中使用 router.push，或使用 el-dropdown-item 的 command 属性配合事件处理。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/MyWorkView.vue",
      "issue": "progressNote 变量已定义但未在提交时使用，updateProgress 接口只传了 progress 值，备注字段未传递给后端。",
      "fix": "如果后端接口支持备注参数，应在 submitProgress 中传递 progressNote；否则移除该字段或明确标注为前端暂存。"
    }
  ]
}