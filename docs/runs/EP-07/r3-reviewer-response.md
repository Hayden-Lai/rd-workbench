# EP-07 第 3 轮 reviewer 原始回复（2026-12-15 23:06:12 北京时间）

{
  "verdict": "needs_changes",
  "summary": "测试失败 3 个，根因是 el-dropdown 在测试环境未渲染菜单项（teleport 与触发方式），以及 SettlementView 选月测试的日期选择器事件模拟不匹配；需修复测试或组件交互。",
  "dod": [
    {
      "id": "D1",
      "met": true,
      "evidence": "SettlementView.vue 实现 resolveDefaultMonth 回溯≤12 月，测试覆盖当月无数据回溯上月与全部无数据场景。"
    },
    {
      "id": "D2",
      "met": true,
      "evidence": "onMonthChange 设置 userPickedMonth=true 后不再回溯；handlePublish 使用 confirmDanger 二次确认，测试覆盖取消与确认。"
    },
    {
      "id": "D3",
      "met": false,
      "evidence": "lint/typecheck/build 通过，但 test 失败 3 个用例，不满足全绿。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/components/settlement/settlement.spec.ts",
      "issue": "el-dropdown 菜单项在测试中未渲染，导致 dropdownItemByText 返回 undefined，两个用例失败。",
      "fix": "在测试中改用真实 teleport 或直接挂载 dropdown 内容；或使用 Element Plus 的 trigger 事件模拟，确保菜单项渲染后再断言。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/views/SettlementView.spec.ts",
      "issue": "selectMonth 通过 datePicker.vm.$emit('update:modelValue') 和 $emit('change') 模拟，但组件实际监听 @change 且 v-model 更新可能未触发 load，导致 getSettlement 未被调用。",
      "fix": "改为直接设置 wrapper.vm.month 或通过 input 事件模拟，确保触发 onMonthChange 并等待 flushPromises 后断言。"
    }
  ]
}