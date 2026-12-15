# FIX-UI-02 第 1 轮 reviewer 原始回复（2026-12-16 01:42:50 北京时间）

{
  "verdict": "needs_changes",
  "summary": "任务卡 DoD 与写入范围自相矛盾：D2 要求修改 WorkTypesView 测试，但允许写入范围只有 UsersView.vue 和 users.spec.ts，且当前全量 test 因 WorkTypesView.spec.ts 失败。实现本身（新增 group_leader 映射与测试）符合 FIX-UI-02 规格，但检查失败导致 D2 未满足。",
  "dod": [
    {
      "id": "D1",
      "met": true,
      "evidence": "检查结果 typecheck 通过，0 错误。"
    },
    {
      "id": "D2",
      "met": false,
      "evidence": "检查结果 test 失败：WorkTypesView.spec.ts 中「默认类型无编辑/删除，自定义类型有」断言失败（expected false to be true），全量 test 未通过。且任务卡允许写入范围不含 WorkTypesView.spec.ts，无法修复该失败。"
    }
  ],
  "tests_contradict_dod": true,
  "findings": [
    {
      "level": "P0",
      "file": "docs/tasks.json（任务卡 FIX-UI-02）",
      "issue": "DoD D2 要求「WorkTypesView 测试只统计可见下拉项，全量 test 通过」，但允许写入范围只有 apps/web/src/views/settings/UsersView.vue 和 apps/web/src/components/settings/users.spec.ts，不包含 WorkTypesView.spec.ts。当前全量 test 因 WorkTypesView.spec.ts 失败，D2 无法满足。",
      "fix": "由总管裁决：要么将 WorkTypesView.spec.ts 加入允许写入范围并明确修复要求，要么修正 D2 为与 UsersView 相关的测试要求（例如「users.spec.ts 新增 group_leader 用例，全量 test 通过」）。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/components/settings/users.spec.ts",
      "issue": "新增测试用例「主角色代码 group_leader 显示为组长」中，kpiRoleCode 使用 'manager'，但断言只检查了主角色列，未验证 KPI 角色列也正确显示中文。规格要求「如果 KPI 角色列或其他地方也用了同一个映射，确认一起生效」，当前测试未覆盖 KPI 角色列对 group_leader 的映射。",
      "fix": "在新增测试中同时断言 KPI 角色列显示中文（例如 kpiRoleCode: 'group_leader' 时显示「组长」且不显示 group_leader），或补充一个覆盖 KPI 角色列 group_leader 映射的用例。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/components/settings/users.spec.ts",
      "issue": "afterEach 中 document.body.innerHTML = '' 改为 document.body.replaceChildren() 属于顺手改动，与任务无关。",
      "fix": "如无必要，恢复为原写法，避免无关 diff。"
    }
  ]
}