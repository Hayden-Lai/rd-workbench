# EP-18 第 1 轮 reviewer 原始回复（2026-12-16 01:13:02 北京时间）

{
  "verdict": "needs_changes",
  "summary": "typecheck 与 test 均失败：ParamsView 模板中 el-table-column 作用域插槽的 row 类型标注与 Element Plus 的 DefaultRow 不兼容，且测试期望的校验错误未渲染。需修复类型标注与校验错误显示逻辑。",
  "dod": [
    {
      "id": "D1",
      "met": false,
      "evidence": "页面已迁移到 Element Plus，但 typecheck 失败，无法确认状态显示中文等要求完全满足。"
    },
    {
      "id": "D2",
      "met": false,
      "evidence": "typecheck 失败（TS2345），test 失败（3 个用例），不满足全绿。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/views/settings/ParamsView.vue",
      "issue": "el-table-column 作用域插槽中显式标注 `{ row }: { row: ParamItem }`，但 Element Plus 的插槽 props 类型为 `{ row: DefaultRow; column: TableColumnCtx<DefaultRow>; $index: number }`，导致 TS2345 类型不兼容。",
      "fix": "移除模板插槽上的显式类型标注，改用 `(scope) => scope.row as ParamItem` 或在 script 中定义类型安全的辅助函数；不要直接在模板标签上写泛型。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/views/settings/ParamsView.vue",
      "issue": "测试期望超范围时显示“不能大于 10”，但实际渲染文本中没有该错误信息。原因是 el-input-number 的 v-model 更新后，paramError 计算依赖的 edits 值可能未正确触发或错误信息未渲染到 DOM。",
      "fix": "确保 paramError 在 el-input-number 值变化后重新计算并渲染；检查 el-input-number 的 v-model 绑定与 edits 响应式更新，必要时使用 @change 事件同步校验状态。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/settings/ParamsView.spec.ts",
      "issue": "测试中通过 `numberInput.vm.$emit('update:modelValue', value)` 模拟 el-input-number 值变化，但组件内部可能未监听该事件或未正确更新 edits，导致测试失败。",
      "fix": "确认 el-input-number 的 v-model 实现与测试模拟方式一致；若组件使用 v-model，测试应直接设置 input 值或触发 change 事件，而不是仅 emit update:modelValue。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/settings/CalendarView.vue",
      "issue": "使用 `new Date()` 获取当前月份，虽然前端 Clock 规则不适用，但建议统一使用注入的时间源以便测试。",
      "fix": "可考虑使用共享的时间工具或注入 Clock，但非阻塞。"
    }
  ]
}