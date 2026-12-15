# EP-19 第 0 轮 reviewer 原始回复（2026-12-16 01:28:10 北京时间）

{
  "verdict": "needs_changes",
  "summary": "AiSettingsView 存在 v-for 与 v-if 混用、el-table 插槽行类型未标注导致的类型错误，以及测试失败；InitView 基本符合要求但需确认按钮规则。",
  "dod": [
    {
      "id": "D1",
      "met": false,
      "evidence": "AiSettingsView 已迁移到 Element Plus，但存在 lint 错误（v-for/v-if 混用）和 typecheck 错误（DefaultRow 类型不匹配），且测试失败，不能视为完成。"
    },
    {
      "id": "D2",
      "met": false,
      "evidence": "lint、typecheck、test 均失败，build 通过。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/views/settings/AiSettingsView.vue",
      "issue": "第 280、288 行 v-for 与 v-if 混用，触发 vue/no-use-v-if-with-v-for 错误，导致 lint 失败。",
      "fix": "将 provider.apiKey === '****' 和 testResults[provider.id] 的过滤逻辑移到 computed 属性中，模板只遍历过滤后的数组。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/views/settings/AiSettingsView.vue",
      "issue": "el-table 插槽中 row 类型为 DefaultRow，未标注为 AiProvider，导致 typecheck 错误（257、261、269、280、288 行）。",
      "fix": "在 el-table-column 的 #default 插槽中显式声明 row 类型，例如 `#default=\"{ row }: { row: AiProvider }\"`，或使用类型断言。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/views/settings/AiSettingsView.spec.ts",
      "issue": "测试失败：编辑时显示掩码、预置 DeepSeek 模型展示、测试连接成功/失败、总开关切换等 5 个用例失败，且存在未处理的渲染错误（Cannot read properties of undefined (reading 'apiKey')）。",
      "fix": "修复 AiSettingsView 的类型错误和渲染逻辑，确保测试通过；检查测试中 Element Plus 组件的交互方式是否正确。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/settings/InitView.vue",
      "issue": "恢复默认按钮使用 type=\"danger\"，但任务要求符合按钮规则，需确认危险操作按钮是否应使用 confirmDanger 二次确认（已使用）以及按钮类型是否符合规范。",
      "fix": "确认按钮规则，若危险操作应使用 danger 类型则保留，否则调整。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/settings/AiSettingsView.vue",
      "issue": "el-table 中 apiKey 列直接显示掩码 '****'，但未对真实 key 做脱敏处理，若后端返回真实 key 可能泄露。",
      "fix": "确认后端返回的 apiKey 是否已脱敏，若未脱敏需在前端显示时统一处理为掩码。"
    }
  ]
}