# EP-10 第 1 轮 reviewer 原始回复（2026-12-16 00:23:20 北京时间）

{
  "verdict": "needs_changes",
  "summary": "迁移基本完成，但 TeamLoadList 的负荷率红色样式因 Element Plus 表格 cell-class-name 作用域问题导致测试失败，需修复。",
  "dod": [
    {
      "id": "D1",
      "met": true,
      "evidence": "TeamPlanView.vue、PlanTaskList.vue、TeamLoadList.vue、LockPlanButton.vue 均已改用 Element Plus 组件（el-table、el-tag、el-button、el-card、el-date-picker 等），状态通过 statusLabel/statusTagType 显示中文。"
    },
    {
      "id": "D2",
      "met": false,
      "evidence": "lint/typecheck/build 通过，但 test 失败：TeamLoadList.spec.ts 断言 dangerCell.classes() 包含 'text-danger' 失败。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/components/team/TeamLoadList.vue",
      "issue": "负荷率超过 110% 的单元格未正确应用 text-danger 样式，导致测试失败。Element Plus 的 cell-class-name 返回的类名会应用到 td 上，但 scoped 样式中使用 :deep(.text-danger) 无法匹配到 td 自身的类名（:deep 用于穿透子组件，而 td 是 el-table 渲染的 DOM，类名直接挂在 td 上，scoped 属性选择器不匹配）。",
      "fix": "将样式改为非 scoped 的全局样式，或使用 :global(.text-danger)，或改用 cell-class-name 配合全局 CSS。最简单方案：在 <style> 中移除 scoped，或使用 :global(.text-danger) { color: var(--state-danger); font-weight: 600; }。"
    }
  ]
}