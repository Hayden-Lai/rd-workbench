# EP-01b 第 1 轮 reviewer 原始回复（2026-12-15 20:19:45 北京时间）

{
  "verdict": "needs_changes",
  "summary": "typecheck 失败：DashboardView.vue 中 role 计算属性被显式标注为 RoleCode 后，模板里 role === 'sales_ops' 的比较因类型收窄报 TS2367。需修复类型标注或比较方式。",
  "dod": [
    {
      "id": "D1",
      "met": true,
      "evidence": "SalesHomeCard.vue 渲染支持单与内容需求列表及两个快捷按钮；DashboardView.spec.ts 新增用例验证销售首页无积分/验收/结算字样。"
    },
    {
      "id": "D2",
      "met": true,
      "evidence": "SalesHomeCard.vue 对两个列表分别实现 loading/empty/error 三态，错误态提供重试按钮；SalesHomeCard.spec.ts 与 DashboardView.spec.ts 均有对应测试。"
    },
    {
      "id": "D3",
      "met": false,
      "evidence": "typecheck 失败：DashboardView.vue(226,27) TS2367。lint/test/build 通过。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/views/DashboardView.vue",
      "issue": "role 计算属性被显式标注为 RoleCode 后，模板中 role === 'sales_ops' 的比较因 TS 类型收窄报 TS2367，导致 typecheck 失败。",
      "fix": "移除 role 计算属性的显式 RoleCode 标注，恢复为推断类型；或改用 (role as string) === 'sales_ops' 比较。推荐移除显式标注，保持原有推断行为。"
    }
  ]
}