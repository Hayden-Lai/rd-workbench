# EP-03d 第 1 轮 reviewer 原始回复（2026-12-15 22:19:47 北京时间）

{
  "verdict": "needs_changes",
  "summary": "测试失败：TaskDetailView 行内编辑用例仍失败，且 MyWorkView 7 个用例因 ElSelect 递归更新报错失败；当前修改未解决根因，DoD 未满足。",
  "dod": [
    {
      "id": "D1",
      "met": false,
      "evidence": "pnpm test 失败：TaskDetailView.spec.ts 1 failed，MyWorkView.spec.ts 7 failed，且存在 627 个 Unhandled Errors（Maximum recursive updates exceeded in component <ElSelect>/<ElDropdown>）。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/components/tasks/TaskDetailProps.vue",
      "issue": "为 ElSelect/ElDatePicker 添加 :teleported=\"false\" 并未解决递归更新问题，反而使 MyWorkView 的 7 个用例全部失败，并产生大量 Unhandled Errors。根因是 saveEdit 在 change 事件中触发 load/emit saved，导致父组件更新 task 对象，进而触发 ElSelect 的响应式依赖循环。",
      "fix": "不要通过包装 onOwnerChange/onPriorityChange 等函数直接调用 saveEdit 来触发父组件重载。应在 saveEdit 成功后仅更新本地编辑状态，避免在 change 事件中同步触发父组件 load 导致递归更新；或使用 nextTick/防抖，并确保 ElSelect 的 v-model 与 change 事件不会互相触发。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/views/TaskDetailView.spec.ts",
      "issue": "测试用例「草稿任务点击优先级可行内编辑并调用 PATCH」仍失败，说明行内编辑功能未按预期工作。",
      "fix": "修复 TaskDetailProps.vue 中行内编辑的保存逻辑，确保点击优先级后能正确触发 PATCH 且不产生递归更新；测试文件本身无需修改。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/TaskDetailView.vue",
      "issue": "为 ElDropdown 添加 :teleported=\"false\" 可能影响下拉菜单在测试环境中的渲染，且与递归更新问题无直接关系。",
      "fix": "评估是否需要保留该属性；若仅为测试通过而添加，应移除并寻找真正的根因。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/components/tasks/TaskDetailProps.vue",
      "issue": "新增的 onOwnerChange/onPriorityChange 等包装函数仅调用 saveEdit，增加了不必要的间接层。",
      "fix": "可直接在模板中绑定 @change=\"saveEdit\"，若需防抖或额外逻辑再保留包装函数。"
    }
  ]
}