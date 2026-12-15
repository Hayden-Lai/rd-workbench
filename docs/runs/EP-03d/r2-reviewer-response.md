# EP-03d 第 2 轮 reviewer 原始回复（2026-12-15 22:25:28 北京时间）

{
  "verdict": "needs_changes",
  "summary": "测试仍失败：TaskDetailView 行内编辑用例失败，MyWorkView 7 个用例因 ElSelect 递归更新失败；当前 nextTick 包装未解决根因，且引入了 627 个未处理错误。",
  "dod": [
    {
      "id": "D1",
      "met": false,
      "evidence": "pnpm test 失败：TaskDetailView.spec.ts 1 failed，MyWorkView.spec.ts 7 failed，且 Vitest 捕获 627 个 unhandled errors；DoD 要求行内编辑用例通过且无 Unhandled Errors，未满足。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/components/tasks/TaskDetailProps.vue",
      "issue": "ElSelect 的 change 事件在 v-model 更新后同步触发 saveEdit，saveEdit 内部 patch 成功后调用 load() 重新拉取任务并更新 task prop，导致 ElSelect 的 modelValue 依赖被自身 effect 修改，触发 Maximum recursive updates。用 nextTick 延迟 saveEdit 只是把递归推迟到下一 tick，并未消除自依赖循环，测试仍失败且产生大量 unhandled errors。",
      "fix": "在 saveEdit 成功后不要立即通过父组件 load() 覆盖正在编辑的字段值；改为仅更新本地 task 副本中对应字段，或让父组件在保存完成后延迟到编辑结束再刷新。更稳妥：TaskDetailProps 内部维护 editTextValue，saveEdit 成功后 emit('saved', { field, value })，父组件只更新 task 对应字段而不触发整个 load()；或保存成功后先退出编辑态再 load()。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/views/TaskDetailView.vue",
      "issue": "handleCommand 用 nextTick 包装后，测试中 dropdown.vm.$emit('command', 'cancel') 后立即 flushPromises，但 nextTick 回调可能在 flushPromises 之后才执行，导致 confirmDanger 未被调用或时序不稳定；同时该改动与 ElSelect 递归问题无关，属于无效修改。",
      "fix": "恢复 handleCommand 为同步调用 openProgressModal/openBlockModal/openCancelTask；若确需延迟，应在测试中 await nextTick() 而非 flushPromises，但根因不在此，应优先修复 ElSelect 递归。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/components/tasks/TaskDetailProps.vue",
      "issue": "scheduleSave 使用 nextTick 后检查 editingField.value === field，但 saveEdit 内部 patch 成功后父组件 load() 会重新渲染并可能重置 editingField，导致条件判断不可靠；且多个字段的 change 事件可能在同一 tick 内触发，造成重复 PATCH。",
      "fix": "移除 nextTick 包装，改为在 saveEdit 内部对当前编辑字段做幂等保护（如保存中标志 editSaving 已存在），并确保保存成功后先退出编辑态再触发父组件刷新。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/TaskDetailView.spec.ts",
      "issue": "测试文件中仅新增一个空行，未对失败用例做任何有效修复；DoD 要求测试通过，当前测试文件改动无实质作用。",
      "fix": "无需修改测试文件；应修复组件实现使现有测试通过。"
    }
  ]
}