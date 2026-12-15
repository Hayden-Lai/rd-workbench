# EP-01b 第 2 轮 reviewer 原始回复（2026-12-15 20:21:19 北京时间）

{
  "verdict": "needs_changes",
  "summary": "typecheck 失败：DashboardView.vue 中 role 计算属性类型收窄后与 'sales_ops' 比较无重叠，需修复类型判断；其余 DoD 基本满足。",
  "dod": [
    {
      "id": "D1",
      "met": true,
      "evidence": "SalesHomeCard.vue 渲染支持单与内容需求列表及两个快捷按钮；DashboardView.spec.ts 断言销售首页无积分/验收/结算字样，且 todo-card/task-list-card 不存在。"
    },
    {
      "id": "D2",
      "met": true,
      "evidence": "SalesHomeCard.spec.ts 覆盖加载、空、错误三态及重试；DashboardView.spec.ts 也覆盖销售首页空态与错误重试。"
    },
    {
      "id": "D3",
      "met": false,
      "evidence": "typecheck 失败：DashboardView.vue(225,27) TS2367，'boss'|'manager'|'group_leader'|'engineer' 与 'sales_ops' 无重叠。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/views/DashboardView.vue",
      "issue": "typecheck 失败：role 计算属性返回类型被 TS 收窄为 'boss'|'manager'|'group_leader'|'engineer'，导致第 225 行 role === 'sales_ops' 比较无重叠。",
      "fix": "将 role 计算属性显式标注为更宽的类型，例如 `const role = computed<RoleCode>(() => { ... })` 或 `const role = computed<'sales_ops' | 'boss' | 'manager' | 'group_leader' | 'engineer'>(() => { ... })`，确保包含 'sales_ops'。"
    }
  ]
}