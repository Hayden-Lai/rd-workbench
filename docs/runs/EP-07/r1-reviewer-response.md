# EP-07 第 1 轮 reviewer 原始回复（2026-12-15 22:57:11 北京时间）

{
  "verdict": "needs_changes",
  "summary": "测试失败：54 个未处理错误，根因是 ElDropdown 递归更新（测试中触发 dropdown 的方式与组件实现冲突），四项检查未全绿，DoD D3 未满足。",
  "dod": [
    {
      "id": "D1",
      "met": true,
      "evidence": "SettlementView.vue 使用 el-date-picker、el-table、el-empty、el-skeleton 等 Element Plus 组件；resolveDefaultMonth 回溯最近 12 个月找有数据月份。"
    },
    {
      "id": "D2",
      "met": true,
      "evidence": "onMonthChange 设置 userPickedMonth=true 后不再回溯；handlePublish 使用 confirmDanger 二次确认。"
    },
    {
      "id": "D3",
      "met": false,
      "evidence": "pnpm test 失败，54 个 unhandled errors，根因 ElDropdown 递归更新；lint/typecheck/build 通过但 test 未通过。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/components/settlement/SettlementActions.vue",
      "issue": "ElDropdown 在测试中触发递归更新（Maximum recursive updates exceeded），导致 54 个未处理错误，test 失败。根因是 dropdown 的 trigger 与测试中 openMoreMenu 的 click 触发方式冲突，或组件内部响应式依赖循环。",
      "fix": "检查 ElDropdown 的 trigger 配置与测试触发方式；可改用 trigger='hover' 或调整测试用 wrapper.findComponent(ElDropdown).vm.$emit 方式；确保 dropdown 打开/关闭不触发自身依赖更新。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/SettlementView.spec.ts",
      "issue": "测试中 selectMonth 直接 emit update:modelValue 和 change，但 ElDatePicker 的 change 事件可能不会在真实交互中触发，且测试依赖组件内部实现细节。",
      "fix": "使用更接近真实交互的测试方式，如设置 input 值并触发 change，或直接调用组件暴露的方法；确保测试不依赖内部 emit 顺序。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/SettlementView.vue",
      "issue": "resolveDefaultMonth 中 getSettlement 404 时 continue，但其他错误直接 throw，可能导致 initialize 提前终止且 error 显示不完整。",
      "fix": "可考虑收集所有错误后统一处理，或至少记录日志；当前逻辑可接受但可优化。"
    }
  ]
}