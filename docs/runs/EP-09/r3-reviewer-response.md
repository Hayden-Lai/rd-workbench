# EP-09 第 3 轮 reviewer 原始回复（2026-12-15 20:19:04 北京时间）

{
  "verdict": "needs_changes",
  "summary": "typecheck 失败（@rdw/shared 模块解析错误），D4 未满足；且 diff 包含允许范围外的 docs/runs/EP-09/r0-frontend-prompt.md，违反写入范围。",
  "dod": [
    {
      "id": "D1",
      "met": true,
      "evidence": "MyWorkView.vue 使用 el-tabs 包裹计划/任务两个 el-tab-pane，计划页签内容为 MyPlanTab 组件。"
    },
    {
      "id": "D2",
      "met": true,
      "evidence": "MyPlanTab.vue 使用 confirmAction 二次确认；异议对话框使用 el-dialog + el-input textarea，校验 [...objectionReason.value.trim()].length < 10，无 window.prompt/confirm。"
    },
    {
      "id": "D3",
      "met": true,
      "evidence": "diff 中 TaskList.vue、TaskBoard.vue 未修改；MyWorkView.vue 中任务页签保留原有 TaskList/TaskBoard 及快捷筛选逻辑。"
    },
    {
      "id": "D4",
      "met": false,
      "evidence": "typecheck 失败：多个文件报 TS2307 Cannot find module '@rdw/shared'，四项检查未全绿。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/views/MyWorkView.spec.ts",
      "issue": "typecheck 失败：Cannot find module '@rdw/shared'。该错误出现在多个既有文件（content-demand.spec.ts、SupportActions.vue、session.ts 等），并非本任务改动文件，但导致 D4 检查失败。",
      "fix": "检查 pnpm workspace 依赖与 tsconfig paths 配置，确认 @rdw/shared 包是否已构建或导出正确；若为环境/依赖问题，需在合入前修复使 typecheck 通过。"
    },
    {
      "level": "P0",
      "file": "docs/runs/EP-09/r0-frontend-prompt.md",
      "issue": "diff 中包含 docs/runs/EP-09/r0-frontend-prompt.md，该文件不在允许写入范围内，且任务卡明确 docs/runs/** 为流水线自动生成、绝对不要输出。",
      "fix": "从提交中移除该文件，仅保留允许范围内的四个文件。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/MyWorkView.vue",
      "issue": "currentMonth() 使用 new Date().toISOString().slice(0, 7)，违反根规则「业务代码不得直接 new Date()/Date.now()，一律通过 Clock」。",
      "fix": "注入 Clock 或使用共享的月份获取工具，避免直接 new Date()。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/MyWorkView.vue",
      "issue": "todayText 使用 new Intl.DateTimeFormat(...).format(new Date())，同样直接使用 new Date()，违反 Clock 规则。",
      "fix": "通过 Clock 获取当前日期后格式化。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/components/tasks/MyPlanTab.vue",
      "issue": "硬编码文案「版本 v2」及「相对上一版，发票回传签名算法从 2.0 人天收束为 1.0，并标为阻塞。」疑似演示数据，与设计稿/真实数据不符。",
      "fix": "改为从 plan 数据动态渲染版本号和变更说明，或移除硬编码演示文案。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/components/tasks/MyPlanTab.vue",
      "issue": "categories 数组硬编码分类列表，若后端分类变化需同步修改。",
      "fix": "考虑从接口或共享枚举获取分类列表。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/MyWorkView.vue",
      "issue": "isValidDateInput 手动实现日期校验，可考虑使用共享的日期校验工具或 zod schema。",
      "fix": "复用 packages/shared 中的日期校验逻辑（如存在）。"
    }
  ]
}