# PRJ-06A 第 1 轮 reviewer 原始回复（2026-12-16 03:57:00 北京时间）

{
  "verdict": "needs_changes",
  "summary": "PRJ-06A 前端甘特图实现基本符合规格，但 build 失败（frappe-gantt 依赖未安装/锁文件未更新）且测试失败（部分为既有 API 测试失败，需确认是否与本任务相关），存在 P0/P1 问题需修复。",
  "dod": [
    {
      "id": "D1",
      "met": false,
      "evidence": "规格第 9 节 DoD 未完全满足：build 失败，测试失败，无法确认全部满足。"
    },
    {
      "id": "D2",
      "met": false,
      "evidence": "规格第 7 节用例未全部通过：apps/web 测试有失败（如 CalendarView.spec.ts 的 Vue warn），且 apps/api 测试大量失败，需确认是否与本任务相关。"
    },
    {
      "id": "D3",
      "met": false,
      "evidence": "lint 通过，typecheck 通过，但 test 失败（apps/api 多个测试失败，apps/web 有 Vue warn），build 失败（frappe-gantt 依赖未安装/锁文件未更新）。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/package.json",
      "issue": "新增依赖 frappe-gantt 1.4.0 但 pnpm-lock.yaml 未更新，导致 build 失败（vite 无法解析 frappe-gantt）。",
      "fix": "运行 pnpm install 更新 pnpm-lock.yaml，确保 frappe-gantt 1.4.0 被正确安装并锁定。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/views/projects/ProjectGantt.vue",
      "issue": "destroyGantt 方法中调用 ganttEl.value.replaceChildren() 清空容器，但 frappe-gantt 1.4.0 可能没有提供 destroy 方法，且直接操作 DOM 可能无法完全释放事件监听，导致内存泄漏或重复渲染问题。",
      "fix": "确认 frappe-gantt 1.4.0 是否有 destroy 方法，若有则调用；若无，考虑在组件卸载时移除容器元素或使用其他方式清理。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/projects/ProjectGantt.vue",
      "issue": "custom_popup_html 中使用 escapeHtml 转义 task.name，但 lagText 中的 lag 是数字，未转义，且 lagText 直接拼接 HTML，存在 XSS 风险（虽然 lag 来自后端，但应统一转义）。",
      "fix": "对 lagText 中的 lag 也进行转义，或使用更安全的 DOM 操作方式构建 popup 内容。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/projects/ProjectGantt.vue",
      "issue": "handleViewModeChange 中当 ganttInstance 不存在时调用 renderGantt()，但 renderGantt 内部会先 destroyGantt 再创建新实例，可能导致重复创建或状态不一致。",
      "fix": "确保 viewMode 变化时只调用 change_view_mode 或重新渲染一次，避免重复创建实例。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/projects/ProjectGantt.spec.ts",
      "issue": "测试中 mock 了 frappe-gantt 模块，但未 mock CSS 导入，可能导致测试环境报错或样式加载问题。",
      "fix": "在测试配置中 mock CSS 导入，或使用 vi.mock 处理 CSS 模块。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/projects/ProjectDetailView.vue",
      "issue": "新增甘特图页签后，activeTab 类型扩展为 'gantt'，但 handleTabChange 中未处理 'gantt' 的边界情况（如 tab 值非法时回退到 overview），可能导致状态不一致。",
      "fix": "确保 handleTabChange 对 'gantt' 的处理与现有逻辑一致，非法值回退到 overview。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/projects/ProjectGantt.vue",
      "issue": "todayForGantt 使用 dayjs().format('YYYY-MM-DD') 获取本地日期，但组件内未使用 Clock 注入，可能不符合项目规则（业务时间应通过 Clock 取得）。",
      "fix": "考虑通过 props 注入 today 或使用项目统一的 Clock 机制。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/projects/gantt-mapping.ts",
      "issue": "taskClass 中比较 due_date < today 使用字符串比较，若日期格式不一致可能导致错误判断。",
      "fix": "使用 dayjs 或 Date 对象进行日期比较，确保格式统一。"
    }
  ]
}