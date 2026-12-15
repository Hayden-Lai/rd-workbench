# FIX-UI-01 第 0 轮 reviewer 原始回复（2026-12-16 00:12:18 北京时间）

{
  "verdict": "approved",
  "summary": "D1/D2 均按规格实现，四项检查全绿，改动限于允许范围，无安全或正确性问题。",
  "dod": [
    {
      "id": "D1",
      "met": true,
      "evidence": "SupportNewView.vue 新增 submitAttempted 标志，必填错误提示均加 v-if=\"submitAttempted && ...\"；SupportNewView.spec.ts 断言初始不显示、触发 submit 后显示。"
    },
    {
      "id": "D2",
      "met": true,
      "evidence": "UsersView.vue、RolesView.vue、WorkTypesView.vue 三处 window.confirm 均已替换为 confirmDanger，并更新对应测试 mock。"
    },
    {
      "id": "D3",
      "met": true,
      "evidence": "检查结果 lint/typecheck/test/build 均通过。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P2",
      "file": "apps/web/src/views/support/SupportNewView.vue",
      "issue": "submitAttempted 一旦置 true 后不会重置，用户修正字段后错误提示仍保留（符合常见交互，但可考虑输入时清除）。",
      "fix": "可在各输入控件 @input 时重置 submitAttempted 为 false，或保持现状作为交互选择。"
    }
  ]
}