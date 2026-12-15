# EP-03b 第 2 轮 reviewer 原始回复（2026-12-15 21:14:20 北京时间）

{
  "verdict": "needs_changes",
  "summary": "测试仍失败：ElSelect stub 未提供 ElOption 上下文导致 ElementPlusError，且 ElDropdown stub 未渲染默认插槽导致 findComponent 找不到；当前改动未满足 D1/D2。",
  "dod": [
    {
      "id": "D1",
      "met": false,
      "evidence": "pnpm test 仍报 3 个失败用例：草稿任务点击优先级可行内编辑并调用 PATCH、取消草稿走 confirmDanger、页面不再调用 window.prompt/confirm/alert。"
    },
    {
      "id": "D2",
      "met": false,
      "evidence": "测试输出包含 [Vue warn]: Unhandled error during execution of setup function / component update，以及 ElementPlusError: [ElOption] usage。"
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
      "file": "apps/web/src/views/TaskDetailView.spec.ts",
      "issue": "ElSelect 被 stub 成普通 div，但 TaskDetailProps 内部渲染的 ElOption 仍会执行真实组件逻辑，因缺少 ElSelect provide 上下文抛出 ElementPlusError: [ElOption] usage，导致第一个失败用例无法通过并产生 Unhandled error。",
      "fix": "不要用裸 div stub ElSelect。应保留真实 ElSelect 组件（ElementPlus 已全局注册），或为 ElSelect 提供 provide/inject 上下文；最小修复是移除 ElSelect stub，让测试使用真实 ElSelect，并直接对真实 select 触发 update:modelValue/change。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/views/TaskDetailView.spec.ts",
      "issue": "ElDropdown stub 的 template 只渲染 <slot />，未渲染默认插槽内容，导致 findComponent({ name: 'ElDropdown' }) 找不到组件，第三个失败用例在 expect(dropdown.exists()).toBe(true) 处失败。",
      "fix": "将 ElDropdown stub 改为渲染默认插槽，例如 template: '<div><slot /><slot name=\"dropdown\" /></div>'，并保留 name 与 emits；或直接使用真实 ElDropdown 组件。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/TaskDetailView.spec.ts",
      "issue": "第二个失败用例「取消草稿走 confirmDanger」依赖 ElDropdown 的 command 事件触发 handleCommand('cancel')，但当前 ElDropdown stub 未渲染默认插槽，无法找到组件并 emit，导致 confirmDanger 未被调用。",
      "fix": "修复 ElDropdown stub 后，该用例应能通过；若仍失败，检查 canCancel 权限与 hasMoreActions 条件，确保草稿任务在 task.progress 权限下渲染取消项。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/TaskDetailView.vue",
      "issue": "为「更多」按钮和取消项新增 data-test 属性，但测试并未使用这些属性，属于超出最小修改范围的调试性改动。",
      "fix": "若后续测试确实需要 data-test 定位，可保留；否则移除以保持最小 diff。"
    }
  ]
}