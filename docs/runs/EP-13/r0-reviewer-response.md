# EP-13 第 0 轮 reviewer 原始回复（2026-12-16 00:31:38 北京时间）

{
  "verdict": "approved",
  "summary": "EP-13 迁移到 Element Plus 完成，四项检查全绿，DoD 满足，无 P0/P1 问题。",
  "dod": [
    {
      "id": "D1",
      "met": true,
      "evidence": "SuggestionsView、NotificationsView、SuggestionCard、SuggestionList、NotificationItem 均已替换为 Element Plus 组件（el-card、el-button、el-tag、el-empty、el-skeleton、el-alert、el-pagination），状态文案均为中文（暂无工作建议、暂无消息、重试、全部已读等），按钮使用 el-button 且符合规则。"
    },
    {
      "id": "D2",
      "met": true,
      "evidence": "检查结果 lint/typecheck/test/build 全部通过；已有测试用例名未删除，仅调整了挂载方式（添加 ElementPlus 插件）和选择器（.trim()、.notification-item），未删除或改名任何用例。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P2",
      "file": "apps/web/src/components/notify/NotificationItem.vue",
      "issue": "el-card 使用 role=\"button\" 和 tabindex=\"0\" 模拟按钮，但 el-card 内部没有原生 button 语义，键盘事件处理已补充（Enter/Space），可访问性基本满足，但建议使用 el-button 包裹或使用原生 button 样式以保持语义一致性。",
      "fix": "可考虑将 el-card 内容包裹在原生 button 内，或使用 el-button 的 text 模式包裹内容，以保持原生按钮语义。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/NotificationsView.vue",
      "issue": "el-pagination 使用 layout=\"prev, pager, next\"，未显示总数和每页条数选择，与原有 Pagination 组件相比信息量减少。",
      "fix": "可考虑添加 total 显示（layout=\"prev, pager, next, total\"）或保持现状（若规格未要求）。"
    }
  ]
}