# EP-03d 第 3 轮 reviewer 原始回复（2026-12-15 22:32:24 北京时间）

{
  "verdict": "needs_changes",
  "summary": "测试失败且存在 598 个 Unhandled Errors，根因是 TaskDetailProps 的 ElSelect/ElDropdown 递归更新；当前修改未解决该问题，DoD 未满足。",
  "dod": [
    {
      "id": "D1",
      "met": false,
      "evidence": "pnpm test 失败：TaskDetailView.spec.ts 1 failed、MyWorkView.spec.ts 7 failed，并报 598 unhandled errors，包含 Maximum recursive updates exceeded in component <ElSelect>/<ElDropdown>。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/components/tasks/TaskDetailProps.vue",
      "issue": "ElSelect 的 change 事件触发 saveEdit，saveEdit 成功后 emit('saved', field, savedValue)，父组件 TaskDetailView 的 onTaskSaved 直接修改 task 对象（如 current.priority = String(value)），而 task 是 TaskDetailProps 的 prop，修改 prop 对象属性会触发子组件重新渲染，ElSelect 的 v-model 绑定 editTextValue 与 task 派生值形成循环，导致 Maximum recursive updates exceeded。",
      "fix": "不要在父组件 onTaskSaved 中直接修改 task prop 对象；改为保存成功后调用 load()/loadExtra() 重新拉取数据，或使用本地副本避免 prop 突变。同时检查 ElSelect 的 v-model 是否与 task 派生值绑定，避免递归更新。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/views/TaskDetailView.vue",
      "issue": "onTaskSaved 直接修改 task.value 的属性（priority/startDate/dueDate/planDays/ownerId/ownerName），task 是传给 TaskDetailProps 的 prop，prop 突变违反 Vue 单向数据流，并触发子组件递归更新。",
      "fix": "移除 onTaskSaved 中对 task.value 的直接赋值，改为 await load() 和 await loadExtra() 重新获取数据；或使用 emit 事件通知父组件刷新。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/components/tasks/TaskDetailProps.vue",
      "issue": "新增的 onOwnerChange/onPriorityChange/onStartDateChange/onDueDateChange/onPlanDaysChange 只是简单包装 saveEdit，没有解决递归更新问题，且增加了不必要的间接层。",
      "fix": "如果保留这些包装函数，需确保它们不会触发递归更新；否则直接使用 @change=\"saveEdit\" 并修复 saveEdit 的副作用。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/TaskDetailView.spec.ts",
      "issue": "测试中 select.vm.$emit('update:modelValue', 'P0') 和 select.vm.$emit('change', 'P0') 同时触发，可能导致 saveEdit 被调用两次或触发递归更新；测试期望 patch 调用一次，但实际可能因递归更新失败。",
      "fix": "确保测试只触发一次 change 事件，或调整组件逻辑避免重复触发；同时修复组件递归更新后，测试应能通过。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/components/tasks/TaskDetailProps.spec.ts",
      "issue": "将 document.body.innerHTML = '' 改为 document.body.replaceChildren() 是合理的清理方式，但需确认所有测试环境支持 replaceChildren（jsdom 支持）。",
      "fix": "无需修改，仅确认兼容性。"
    }
  ]
}