# EP-07 第 0 轮 reviewer 原始回复（2026-12-15 22:53:00 北京时间）

{
  "verdict": "needs_changes",
  "summary": "测试失败：SettlementView 默认月份回溯逻辑在全部无数据时未正确显示当月，且存在 ElDropdown 递归更新导致的未处理错误，需修复。",
  "dod": [
    {
      "id": "D1",
      "met": false,
      "evidence": "测试 '全部无数据显示当月空状态' 失败，期望显示 CURRENT_MONTH 但实际未显示；回溯逻辑存在缺陷。"
    },
    {
      "id": "D2",
      "met": true,
      "evidence": "手动选月后 userPickedMonth 置 true，不再回溯；发布操作使用 confirmDanger 二次确认，测试覆盖。"
    },
    {
      "id": "D3",
      "met": false,
      "evidence": "test 失败，未达到全绿要求。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/views/SettlementView.vue",
      "issue": "resolveDefaultMonth 在全部月份无数据时，month.value 被设置为 currentMonth，但测试期望显示 CURRENT_MONTH 且出现 '该月期间尚未创建'。实际测试失败显示文本不包含 '2026-12'，说明 month 未正确更新或渲染时机问题。",
      "fix": "检查 resolveDefaultMonth 中 month.value 赋值逻辑，确保在无数据时正确设置 currentMonth 并触发渲染；同时确认 el-date-picker 的 v-model 绑定与 value-format 兼容。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/components/settlement/SettlementActions.vue",
      "issue": "ElDropdown 在测试中触发 'Maximum recursive updates exceeded'，导致 54 个未处理错误，可能影响测试稳定性。",
      "fix": "检查 ElDropdown 的使用方式，避免在测试环境中递归更新；可考虑使用 el-popover 或调整 trigger 方式，或确保 dropdown 内容不依赖响应式数据导致循环。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/SettlementView.spec.ts",
      "issue": "测试 '全部无数据显示当月空状态' 断言 wrapper.text() 包含 CURRENT_MONTH，但实际渲染可能因 el-date-picker 的显示格式或空状态文本不同而失败。",
      "fix": "调整断言或确保组件在无数据时正确显示月份文本，例如在空状态描述中包含月份。"
    }
  ]
}