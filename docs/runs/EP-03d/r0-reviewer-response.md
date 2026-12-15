# EP-03d 第 0 轮 reviewer 原始回复（2026-12-15 22:13:47 北京时间）

{
  "verdict": "needs_changes",
  "summary": "测试仍失败：TaskDetailView 行内编辑用例失败，且 MyWorkView 全部 7 个用例因 ElSelect/ElDropdown 递归更新报错失败，627 个 Unhandled Errors 未解决，DoD 未满足。",
  "dod": [
    {
      "id": "D1",
      "met": false,
      "evidence": "pnpm test 失败：TaskDetailView.spec.ts 1 failed，MyWorkView.spec.ts 7 failed，627 unhandled errors，存在 Maximum recursive updates exceeded in component <ElSelect>/<ElDropdown>。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/components/tasks/TaskDetailProps.vue",
      "issue": "onOwnerChange/onPriorityChange/onStartDateChange/onDueDateChange/onPlanDaysChange 在 change 事件中先修改 v-model 绑定的响应式值，再调用 saveEdit()。ElSelect/ElDatePicker/ElInputNumber 的 change 事件触发时，组件内部可能同时触发 update:modelValue，导致响应式依赖自我更新，产生 Maximum recursive updates exceeded，并波及 MyWorkView 测试。",
      "fix": "不要在 change 处理器中手动写回 v-model 值。v-model 已由组件自身更新，change 处理器只调用 saveEdit()（或仅做类型收窄后调用 saveEdit，不赋值）。例如 onPriorityChange 直接 void saveEdit()，删除 editTextValue.value = value 等赋值。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/views/TaskDetailView.spec.ts",
      "issue": "测试文件被修改，删除了 select.vm.$emit('update:modelValue', 'P0')，只保留 change 事件。但组件实现仍依赖 v-model 更新，测试通过 change 事件无法正确设置 editTextValue，导致 PATCH 断言失败。",
      "fix": "恢复测试中 update:modelValue 的触发，或改为通过真实用户交互（如 select 选项点击）触发。测试文件在实现步应只读，不应删除已有断言/事件触发。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/views/TaskDetailView.vue",
      "issue": "el-dropdown 添加 :teleported=\"false\" 后，测试中 dropdown.vm.$emit('command', 'cancel') 被改为真实点击菜单项，但 MyWorkView 测试仍报 ElDropdown 递归更新错误，说明 teleported 修改未解决根本问题，且可能引入新的渲染问题。",
      "fix": "排查 ElDropdown 递归更新根因，可能与测试中 stubs 或组件状态更新有关。恢复测试原有 command 触发方式，或确保组件在测试环境下不产生递归更新。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/components/tasks/TaskDetailProps.spec.ts",
      "issue": "测试文件被修改，删除了 input.vm.$emit('update:modelValue', 3)，只保留 change 事件。这属于修改测试迁就代码，违反 AGENTS.md 硬规则。",
      "fix": "恢复测试中 update:modelValue 触发，或通过真实交互触发。测试文件在实现步应只读。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/TaskDetailView.spec.ts",
      "issue": "测试中 dropdown.vm.$emit('command', 'cancel') 被改为真实点击菜单项，但 MyWorkView 测试仍失败，说明修改测试未解决问题，反而可能掩盖真实缺陷。",
      "fix": "恢复测试原有 command 触发方式，修复组件实现中的递归更新问题。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/components/tasks/TaskDetailProps.vue",
      "issue": "onOwnerChange 等函数中类型收窄后赋值是多余的，v-model 已处理。",
      "fix": "删除赋值语句，仅保留 saveEdit() 调用。"
    }
  ]
}