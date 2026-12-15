# EP-18 第 0 轮 reviewer 原始回复（2026-12-16 01:09:33 北京时间）

{
  "verdict": "needs_changes",
  "summary": "四项检查中 lint、typecheck、test 均失败，DoD D2 未满足；测试文件被修改且新增用例与实现不匹配，存在类型错误与未使用变量。",
  "dod": [
    {
      "id": "D1",
      "met": true,
      "evidence": "ParamsView.vue 与 CalendarView.vue 已迁移至 Element Plus 组件（el-table、el-input-number、el-dialog、el-date-picker、el-button 等），状态显示中文（加载失败、暂无数据、无权限等）。"
    },
    {
      "id": "D2",
      "met": false,
      "evidence": "lint 失败（CalendarView.vue 第 34 行 monthOptions 未使用）；typecheck 失败（ParamsView.vue 第 211/220/229/230 行 DefaultRow 类型不匹配）；test 失败（6 个用例失败）。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/views/settings/ParamsView.vue",
      "issue": "typecheck 失败：el-table-column 的 #default 插槽参数 row 被推断为 DefaultRow 类型，但代码将其作为 ParamItem 使用，导致 TS2345 错误。",
      "fix": "在 el-table-column 的 #default 插槽中显式声明 row 类型为 ParamItem，例如 `#default=\"{ row }: { row: ParamItem }\"`，或使用类型断言 `(row as ParamItem)`。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/views/settings/CalendarView.vue",
      "issue": "lint 失败：monthOptions 计算属性被赋值但从未使用，导致 @typescript-eslint/no-unused-vars 错误。",
      "fix": "删除未使用的 monthOptions 计算属性，或在模板中使用它（当前已改用 el-date-picker，应直接删除）。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/views/settings/ParamsView.spec.ts",
      "issue": "测试失败：新增的 el-input-number 用例中，setParamValue 通过 input.setValue 设置值，但 el-input-number 内部 input 的 setValue 可能不触发 v-model 更新，导致修改原因、校验错误等断言失败。",
      "fix": "改用 el-input-number 组件的原生事件或直接操作组件实例的 modelValue，例如 `wrapper.findComponent({ name: 'ElInputNumber' }).vm.$emit('update:modelValue', 0.3)`，或使用 `wrapper.find('[data-testid=\"param-sample_rate\"] input').setValue('0.3')` 后触发 `input` 和 `change` 事件（需确认 el-input-number 的事件机制）。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/views/settings/CalendarView.spec.ts",
      "issue": "测试失败：shows loading and error states with retry 用例中，期望文本包含 '工作日历加载中'，但实际渲染为 el-skeleton，无该文本；切换月份用例中，el-date-picker 的 change 事件未正确触发或参数传递错误。",
      "fix": "更新测试断言以匹配 el-skeleton 的加载状态（例如检查 .el-skeleton 存在），或为 el-skeleton 添加 aria-label/文本；切换月份用例需正确模拟 el-date-picker 的 change 事件，确保 getCalendarMonth 被调用且参数为 '2026-11'。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/settings/ParamsView.spec.ts",
      "issue": "测试文件被修改：新增了多个测试用例并修改了现有用例的交互方式（如 setParamValue、checkCheckbox），但部分修改导致原有用例失败（如 '渲染六个分组与下月生效提示' 期望包含 '修改原因' 但实际未渲染）。",
      "fix": "确保修改后的测试与实现一致：检查 el-input-number 的 v-model 绑定是否正确，以及修改原因输入框是否在 changedKeys.length > 0 时正确显示。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/settings/CalendarView.spec.ts",
      "issue": "测试文件被修改：将 Teleport stub 替换为 ElementPlus 插件并 attachTo document.body，但部分用例仍使用 wrapper.text() 断言，而 Element Plus 组件可能将内容渲染到 body 导致断言失败。",
      "fix": "统一使用 document.body.textContent 进行断言，或确保所有断言都针对正确的 DOM 范围。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/settings/ParamsView.vue",
      "issue": "el-table 的 :show-header=\"false\" 与 el-table-column 的 label 属性同时存在，label 可能被忽略，但无功能影响。",
      "fix": "若不需要表头，可移除 label 属性或保留但确认无视觉问题。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/settings/CalendarView.vue",
      "issue": "el-date-picker 的 change 事件直接调用 load，但 load 函数未接收参数，可能导致月份切换后加载的仍是旧月份数据。",
      "fix": "确认 el-date-picker 的 v-model 更新后，load 函数能读取最新的 month 值；若 load 依赖 month，则无需额外参数，但需确保 change 事件触发时 month 已更新。"
    }
  ]
}