# EP-03b 第 1 轮 reviewer 原始回复（2026-12-15 21:08:02 北京时间）

{
  "verdict": "needs_changes",
  "summary": "测试仍失败且存在 12 个 Unhandled Errors，D1/D2 未满足；修改测试断言放宽了原有检查，且未解决 ElSelect/ElDropdown 递归更新根因。",
  "dod": [
    {
      "id": "D1",
      "met": false,
      "evidence": "pnpm test 输出：1 failed（草稿任务点击优先级可行内编辑并调用 PATCH），303 passed；失败用例未通过。"
    },
    {
      "id": "D2",
      "met": false,
      "evidence": "Vitest 报告 12 unhandled errors（Maximum recursive updates exceeded in ElSelect/ElDropdown），测试输出不干净。"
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
      "issue": "失败用例「草稿任务点击优先级可行内编辑并调用 PATCH」仍失败，根因是 ElSelect 触发 Maximum recursive updates exceeded；当前 diff 未修复该问题。",
      "fix": "定位 TaskDetailProps.vue 中优先级编辑的响应式循环（如 v-model 与 change 事件互相触发、watch 修改自身依赖），改为单向数据流或使用 nextTick 隔离更新；确保测试中 select.vm.$emit 后不再递归更新。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/views/TaskDetailView.spec.ts",
      "issue": "12 个 Unhandled Errors 来自 ElDropdown/ElSelect 递归更新，D2 未满足；这些错误可能掩盖真实测试结果。",
      "fix": "修复组件递归更新根因后重新运行测试，确认无 Unhandled Errors；若为测试环境特有，需在测试中正确 stub 或等待组件稳定，但不得用 skip/only 或放宽断言。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/TaskDetailView.spec.ts",
      "issue": "将 `expect(wrapper.text()).not.toContain('开始')` 改为 `wrapper.findAll('button').some(...)`，放宽了断言范围，可能让原本应失败的场景通过（如按钮文字变化但文本仍存在）。",
      "fix": "保留原有文本断言，或改为更精确的 data-test 选择器断言，不要通过改变断言方式来规避失败。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/TaskDetailView.spec.ts",
      "issue": "将 `if (dropdown.exists())` 条件触发改为强制 `expect(dropdown.exists()).toBe(true)` 后直接 emit，若组件不存在会直接失败，且未解决递归更新问题。",
      "fix": "先修复 ElDropdown 递归更新根因，再恢复合理的条件触发或使用更稳定的交互方式（如点击按钮打开下拉后点击菜单项）。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/TaskDetailView.vue",
      "issue": "新增 data-test 属性（more-actions、action-cancel）但未在测试中使用，属于未完成的重构痕迹。",
      "fix": "若测试需要这些属性则补充对应断言；否则移除，保持最小修改。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/components/tasks/TaskDetailProps.vue",
      "issue": "仅删除文件末尾空行，无实质修改，未解决优先级编辑递归更新问题。",
      "fix": "在 TaskDetailProps.vue 中定位并修复 ElSelect 递归更新根因。"
    }
  ]
}