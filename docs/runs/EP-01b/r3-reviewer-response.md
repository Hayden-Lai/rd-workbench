# EP-01b 第 3 轮 reviewer 原始回复（2026-12-15 20:24:09 北京时间）

{
  "verdict": "needs_changes",
  "summary": "typecheck 失败：DashboardView.vue 中 role 计算属性被显式标注为 RoleCode 后，模板里 role === 'sales_ops' 的比较因类型收窄报 TS2367；需修复类型标注或比较方式。其余 DoD 基本满足，测试覆盖充分。",
  "dod": [
    {
      "id": "D1",
      "met": true,
      "evidence": "SalesHomeCard.vue 渲染支持单与内容需求列表及两个快捷按钮；DashboardView.spec.ts 新增用例验证销售首页包含列表与按钮、且不含积分/验收/结算字样。"
    },
    {
      "id": "D2",
      "met": true,
      "evidence": "SalesHomeCard.spec.ts 覆盖加载、空、错误三态及重试；DashboardView.spec.ts 也覆盖销售分支的空态与错误重试。"
    },
    {
      "id": "D3",
      "met": false,
      "evidence": "lint/test/build 通过，但 typecheck 失败：DashboardView.vue(226,27) TS2367。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/views/DashboardView.vue",
      "issue": "typecheck 失败：role 计算属性显式标注为 RoleCode 后，模板中 role === 'sales_ops' 的比较因类型收窄报 TS2367（'boss' | 'manager' | 'group_leader' | 'engineer' 与 'sales_ops' 无重叠）。",
      "fix": "移除 role 计算属性的显式 RoleCode 标注，恢复为推断类型；或改用 role.value === 'sales_ops' 并在模板中通过辅助函数/计算属性判断，避免类型收窄冲突。"
    }
  ]
}