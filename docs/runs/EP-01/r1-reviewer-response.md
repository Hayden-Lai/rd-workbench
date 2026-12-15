# EP-01 第 1 轮 reviewer 原始回复（2026-12-15 19:30:28 北京时间）

{
  "verdict": "needs_changes",
  "summary": "EP-01 大部分 DoD 已满足，但存在一个 P0 级问题：DashboardView.vue 中 currentMonthText() 直接使用 new Date()，违反根规则 AGENTS.md 第 4.5 条（业务代码不得直接 new Date()/Date.now()，一律通过 Clock）。",
  "dod": [
    {
      "id": "D1",
      "met": true,
      "evidence": "DashboardView.vue 及 dashboard 组件均改用 el-card、el-skeleton、el-empty、el-alert、el-table、el-progress、el-button、el-tag 等 Element Plus 组件，不再引用 Base* 组件。"
    },
    {
      "id": "D2",
      "met": true,
      "evidence": "SalesHomeCard.vue 新增支持单与内容需求最近 5 条列表及两个快捷按钮；DashboardView.vue 对 sales_ops 角色渲染 SalesHomeCard，且不渲染 RealtimeScoreCard、TeamProgressCard、验收/结算入口。测试用例覆盖了无积分/验收/结算字样。"
    },
    {
      "id": "D3",
      "met": true,
      "evidence": "DashboardView.vue 使用 el-skeleton/el-empty/el-alert 实现加载/空/错误三态，错误可重试；SalesHomeCard.vue 和 TodoCard.vue 也实现了加载/空/错误/重试。测试覆盖了重试逻辑。"
    },
    {
      "id": "D4",
      "met": true,
      "evidence": "lint、typecheck、test、build 四项检查均通过；已有测试用例名未删除，新增了销售首页、任务列表、指标卡等测试。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/views/DashboardView.vue",
      "issue": "currentMonthText() 函数中直接使用 new Date() 获取当前月份，违反根规则 AGENTS.md 第 4.5 条：业务代码不得直接 new Date()/Date.now()，一律通过 Clock。",
      "fix": "从 apps/api/src/common/clock 导入 Clock 并使用 Clock.now() 获取当前时间，或使用已有的时间工具函数（如 formatSubmittedAt 所在模块）来获取当前月份。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/components/dashboard/SalesHomeCard.vue",
      "issue": "SUPPORT_STATUS_LABEL 和 CONTENT_STATUS_LABEL 使用 Record<string, string> 类型，但 status 字段在 API 类型中已有明确的联合类型（SupportTicketStatus、ContentDemandStatus），建议使用更精确的类型。",
      "fix": "将 Record<string, string> 改为 Record<SupportTicketStatus, string> 和 Record<ContentDemandStatus, string>，并导入对应类型。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/components/dashboard/RoleMetrics.vue",
      "issue": "METRIC_ICONS 和 HREF_BY_KEY 使用 Record<string, Component> 和 Record<string, string>，key 为字符串，缺少类型约束。",
      "fix": "可考虑定义 DashboardMetricKey 联合类型或使用 satisfies 关键字约束 key 范围。"
    }
  ]
}