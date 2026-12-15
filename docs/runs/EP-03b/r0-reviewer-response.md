# EP-03b 第 0 轮 reviewer 原始回复（2026-12-15 21:04:26 北京时间）

{
  "verdict": "needs_changes",
  "summary": "测试仍失败且存在 12 个 Unhandled Errors，D1/D2 未满足；根因是 ElSelect 的 change 事件在测试中触发递归更新，且测试对 ElDropdown 的交互方式仍不稳定。",
  "dod": [
    {
      "id": "D1",
      "met": false,
      "evidence": "pnpm test 仍失败：TaskDetailView.spec.ts 1 failed，草稿任务点击优先级可行内编辑并调用 PATCH 用例报 Maximum recursive updates exceeded in component <ElSelect>。"
    },
    {
      "id": "D2",
      "met": false,
      "evidence": "测试输出显示 Vitest caught 12 unhandled errors，均为 Maximum recursive updates exceeded in component <ElDropdown>/<ElSelect>。"
    },
    {
      "id": "D3",
      "met": false,
      "evidence": "lint/typecheck/build 通过，但 test 失败，四项检查未全绿。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/components/tasks/TaskDetailProps.vue",
      "issue": "savePriorityEdit 在 ElSelect 的 change 事件中同步修改 editTextValue 并调用 saveEdit，而 ElSelect 的 change 事件在测试中由 select.vm.$emit('change', 'P0') 触发时，v-model 的 update:modelValue 与 change 事件形成递归更新，导致 Maximum recursive updates exceeded。",
      "fix": "不要在 change 事件中同步修改 editTextValue。ElSelect 的 change 事件参数已经是新值，直接调用 saveEdit 即可；或改为监听 update:modelValue 事件，在事件处理中只调用 saveEdit，不手动赋值 editTextValue。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/views/TaskDetailView.spec.ts",
      "issue": "测试中通过 select.vm.$emit('change', 'P0') 触发 change 事件，但未触发 update:modelValue，导致组件内部 editTextValue 未更新，saveEdit 读取到旧值，且与 v-model 的响应式更新冲突，产生递归更新。",
      "fix": "测试应模拟真实用户交互：先触发 update:modelValue 更新 editTextValue，再触发 change 事件；或直接调用组件暴露的 savePriorityEdit 方法。同时确保组件逻辑不依赖 change 事件中手动赋值。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/TaskDetailView.spec.ts",
      "issue": "测试中通过 wrapper.get('[data-test=\"more-actions\"]').trigger('click') 打开 ElDropdown 后，直接触发 action-cancel 的 click，但 ElDropdown 的菜单项在 jsdom 中可能未正确渲染或事件未绑定，导致 Unhandled Errors 和测试不稳定。",
      "fix": "使用 Element Plus 的测试工具或 stub ElDropdown，直接调用 handleCommand 方法，或通过 findComponent({ name: 'ElDropdown' }).vm.$emit('command', 'cancel') 触发命令，避免依赖 DOM 交互。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/TaskDetailView.vue",
      "issue": "为测试添加 data-test 属性属于测试专用代码，虽然不违反规则，但增加了生产代码的测试耦合。",
      "fix": "可考虑使用更稳定的选择器（如组件实例）替代 data-test 属性，或保留但确保不影响生产。"
    }
  ]
}