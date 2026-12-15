# EP-01a 第 2 轮 reviewer 原始回复（2026-12-15 19:47:31 北京时间）

{
  "verdict": "needs_changes",
  "summary": "整体迁移方向正确，Element Plus 组件替换到位，但存在测试与 DoD 矛盾、销售角色行为被改变、以及若干可访问性与交互缺陷，需修复后合入。",
  "dod": [
    {
      "id": "D1",
      "met": true,
      "evidence": "DashboardView.vue 及 dashboard 组件已全部改用 el-card/el-skeleton/el-empty/el-alert/el-table/el-progress/el-button 等 Element Plus 组件，未再引用 Base* 组件；布局按 P-02 设计稿实现指标卡、我待处理、团队进度、实时积分、本月任务。"
    },
    {
      "id": "D2",
      "met": true,
      "evidence": "DashboardView 有 el-skeleton 加载态、el-empty 空态、el-alert 错误态且带重试按钮；TodoCard 验收队列错误态有重试；TaskListCard 空态有 el-empty；TeamProgressCard 空态有 el-empty。"
    },
    {
      "id": "D3",
      "met": true,
      "evidence": "检查结果 lint/typecheck/test/build 均通过；已有测试用例名未删除，新增了验收队列错误重试用例。"
    }
  ],
  "tests_contradict_dod": true,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/views/DashboardView.spec.ts",
      "issue": "测试断言与任务卡要求矛盾：任务卡明确要求「销售角色现有首页行为保持不变」，但测试将销售角色断言为不渲染 team-progress 且文本包含「我的支持单」，而 DashboardView.vue 中销售角色仍走原有 RoleMetrics/TodoCard/TaskListCard 分支，未渲染 team-progress 是事实，但测试同时断言了销售角色文本包含「我的支持单」，这与「销售首页分支留给 EP-01b、本任务不要新建 SalesHomeCard、销售角色现有首页行为保持不变」的要求冲突——现有销售首页行为应完全保留，测试却按新逻辑断言了销售角色不显示实时积分和团队进度，且未验证销售角色原有指标卡是否仍显示。",
      "fix": "恢复销售角色原有测试断言（验证销售角色仍显示原有指标卡与待处理列表），不要新增对销售角色 team-progress/realtime-score 的否定断言；若销售角色现有行为确实不显示这些卡片，则测试应只验证原有行为不变，而非按新逻辑断言。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/components/dashboard/RoleMetrics.vue",
      "issue": "指标卡使用 <button> 包裹整个卡片内容，但 disabled 属性绑定为 !JUMP_MAP[metric.key]，导致无跳转的指标卡按钮被禁用，禁用按钮无法聚焦且语义上不合理；同时 button 内嵌套 div 结构，点击区域与卡片 hover 样式不一致。",
      "fix": "无跳转的指标卡应使用非交互元素（如 div）渲染，有跳转的才用 button 或 el-button；或统一使用 el-card 的 @click 处理跳转，避免 disabled 按钮。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/components/dashboard/TodoCard.vue",
      "issue": "验收队列错误态使用 el-alert 包裹重试按钮，但 el-alert 的 title 插槽内放置 el-button 会导致按钮点击事件可能被 alert 容器拦截或样式异常；且错误态重试按钮未设置 type='button'，在表单场景可能触发提交。",
      "fix": "将重试按钮移出 el-alert 的 title 插槽，改为在 el-alert 下方独立放置 el-button；或使用 el-alert 的 default 插槽放置按钮，并确保按钮 type='button'。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/components/dashboard/TaskListCard.vue",
      "issue": "el-table 的 @row-click 绑定了 goTask 跳转，但表格行没有设置 cursor:pointer 样式，用户无法感知行可点击；且空态按钮 goEmpty 固定跳转 /my-work，销售角色空态文案为「去支持中心」但跳转路径却是 /my-work，与文案矛盾。",
      "fix": "为 el-table 行添加 cursor:pointer 样式；空态按钮跳转路径应根据角色动态计算（销售角色跳 /support，其他角色跳 /my-work）。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/components/dashboard/QuickActionsCard.vue",
      "issue": "快捷操作中「新建任务」按钮对所有角色显示，但工程师/组长可能无新建任务权限；且「工作建议」按钮对所有角色显示，未按权限控制。",
      "fix": "根据权限控制「新建任务」和「工作建议」按钮的显示，或至少确认这些入口对所有角色开放是符合设计的。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/DashboardView.vue",
      "issue": "greeting 固定为「早上好」，未根据当前时间动态变化；currentMonth 使用 new Date() 直接拼接，未按 Asia/Shanghai 时区格式化（总管裁决允许前端直接 new Date()，但建议格式化时区）。",
      "fix": "根据当前小时动态生成问候语（早上好/下午好/晚上好）；currentMonth 使用 Intl.DateTimeFormat 按 Asia/Shanghai 格式化。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/components/dashboard/TeamProgressCard.vue",
      "issue": "团队进度卡片使用 el-progress type='circle' 展示 A 类进度，但未显示 A 类实际值/计划值，仅显示百分比；B/C/D 进度条显示 actual/cap，但 A 类缺少对应数值展示，信息不完整。",
      "fix": "在圆形进度条下方或旁边补充 A 类实际值/计划值文本，与 B/C/D 保持一致。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/components/dashboard/RoleMetrics.vue",
      "issue": "METRIC_ICONS 和 JUMP_MAP 使用 Record<string, Component> 和 Record<string, string>，但 metric.key 来自后端，若后端返回未知 key，图标回退到 Odometer，跳转回退到 undefined，行为合理但缺少对未知 key 的显式处理。",
      "fix": "可保持现状，但建议在 displayValue 或 iconFor 中对未知 key 增加注释说明回退策略。"
    }
  ]
}