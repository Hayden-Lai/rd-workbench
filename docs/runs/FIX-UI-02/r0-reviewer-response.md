# FIX-UI-02 第 0 轮 reviewer 原始回复（2026-12-16 01:40:33 北京时间）

{
  "verdict": "needs_changes",
  "summary": "DoD D2 与任务实际范围矛盾（要求 WorkTypesView 测试，但允许写入范围只有 UsersView 与 users.spec.ts），且新增测试断言不够严谨，需修正。",
  "dod": [
    {
      "id": "D1",
      "met": true,
      "evidence": "检查结果 typecheck 通过，diff 中 UsersView.vue 仅新增一行映射，无类型问题。"
    },
    {
      "id": "D2",
      "met": false,
      "evidence": "任务卡 D2 要求 WorkTypesView 测试只统计可见下拉项，但允许写入范围不含 WorkTypesView 相关文件，diff 中也未涉及；该 DoD 无法在本任务范围内满足。"
    }
  ],
  "tests_contradict_dod": true,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/components/settings/users.spec.ts",
      "issue": "新增测试断言 `expect(wrapper.text()).toContain('组长')` 无法区分主角色与 KPI 角色：mock 数据中 kpiRoleCode 为 'manager'，但若主角色映射失效而 KPI 角色映射仍生效，测试仍会通过；且未验证 KPI 角色列是否也正确显示中文。",
      "fix": "将 mock 数据改为 `primaryRoleCode: 'group_leader', kpiRoleCode: 'engineer'`，并分别断言主角色列显示「组长」、KPI 角色列显示「工程师」，同时断言不出现 'group_leader' 和 'engineer'。"
    },
    {
      "level": "P1",
      "file": "任务卡 DoD",
      "issue": "D2 要求 WorkTypesView 测试只统计可见下拉项，但允许写入范围只有 UsersView.vue 与 users.spec.ts，且任务标题与具体要求均为用户管理主角色显示中文，DoD 与任务范围矛盾。",
      "fix": "由总管确认 D2 是否为笔误；若为笔误应修正任务卡，若确需 WorkTypesView 测试则应扩大允许写入范围。"
    }
  ]
}