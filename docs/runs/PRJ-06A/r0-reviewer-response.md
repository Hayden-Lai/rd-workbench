# PRJ-06A 第 0 轮 reviewer 原始回复（2026-12-16 03:53:08 北京时间）

{
  "verdict": "needs_changes",
  "summary": "PRJ-06A 前端甘特图实现基本符合规格，但存在 build 失败（frappe-gantt 依赖未安装/锁文件未更新）和测试失败（部分为既有 API 测试失败，需确认是否与本任务相关），以及若干 P1 问题需修复。",
  "dod": [
    {
      "id": "D1",
      "met": false,
      "evidence": "规格第 9 节 DoD 要求四项检查全绿，但 build 失败（frappe-gantt 依赖解析失败），test 也有失败用例，故 D1 未满足。"
    },
    {
      "id": "D2",
      "met": true,
      "evidence": "ProjectGantt.spec.ts 和 gantt-mapping.spec.ts 覆盖了规格第 7 节要求的用例（加载成功、空数据、切换视图、加载失败、点击跳转、映射逻辑、XSS 转义等），测试文件存在且断言具体。"
    },
    {
      "id": "D3",
      "met": false,
      "evidence": "lint 通过，typecheck 通过，但 test 失败（apps/api 多个既有测试失败，需确认是否与本任务相关；apps/web 有 Vue warn），build 失败（frappe-gantt 依赖解析失败）。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/package.json",
      "issue": "build 失败：frappe-gantt 依赖未安装或锁文件未更新。diff 中 package.json 添加了 frappe-gantt 1.4.0，但 pnpm-lock.yaml 未包含该依赖（diff 中未显示锁文件变化），导致 vite build 时无法解析 frappe-gantt。",
      "fix": "运行 pnpm install 更新 pnpm-lock.yaml，确保 frappe-gantt 1.4.0 及其依赖被正确锁定。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/views/projects/ProjectGantt.vue",
      "issue": "todayString() 使用 new Date() 获取当前日期，违反 AGENTS.md 硬规则第 5 条（业务代码不得直接 new Date()/Date.now()，一律通过 Clock）。虽然这是前端组件，但规则明确要求业务时间通过 Clock 取得。",
      "fix": "将 todayString() 改为通过注入的 Clock 或 props 传入 today，避免直接 new Date()。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/projects/ProjectGantt.vue",
      "issue": "destroyGantt() 中 ganttInstance = null 后没有调用实例的销毁方法（frappe-gantt 可能没有 destroy 方法，但至少应清理 DOM 事件监听）。当前实现仅清空 DOM，可能导致内存泄漏。",
      "fix": "检查 frappe-gantt 1.4.0 是否有 destroy 或 clear 方法，若有则调用；否则在 onBeforeUnmount 中手动移除事件监听。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/projects/ProjectGantt.vue",
      "issue": "custom_popup_html 中使用了 escapeHtml 转义 task.name，但 lagText 中的 lag 是数字，安全。然而，task.name 在 gantt-mapping.ts 中已拼接了 owner_name，若 owner_name 包含 HTML 特殊字符，escapeHtml 会转义，但拼接后的字符串在 popup 中通过 innerHTML 渲染，存在 XSS 风险（虽然已转义，但需确认 escapeHtml 覆盖所有危险字符）。",
      "fix": "确认 escapeHtml 转义了 &、<、>、\"、'，当前实现已覆盖，但建议在 popup 中避免使用 innerHTML，改用 textContent 或 frappe-gantt 的 popup 回调返回纯文本。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/projects/ProjectGantt.vue",
      "issue": "handleViewModeChange 中 ganttInstance?.change_view_mode(mode) 在 ganttInstance 为 null 时静默失败，但 viewMode 已更新，可能导致 UI 状态与实例不一致。",
      "fix": "在 ganttInstance 为 null 时重新渲染甘特图或给出错误提示。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/projects/ProjectGantt.vue",
      "issue": "props 中 canManage 和 status 被接收但未使用，注释说明为 PRJ-06B 预留。这符合任务卡要求（只读），但建议在模板中根据 status 禁用某些交互（如拖拽），避免用户误操作。",
      "fix": "可延后到 PRJ-06B 处理。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/projects/gantt-mapping.ts",
      "issue": "taskClass 中 task.due_date < today 使用字符串比较，依赖日期格式为 YYYY-MM-DD。若后端返回其他格式（如 ISO 8601），比较会出错。建议使用 Date 对象或 dayjs 比较。",
      "fix": "使用 dayjs 或 Date.parse 进行日期比较，确保格式兼容。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/projects/ProjectGantt.spec.ts",
      "issue": "测试中 vi.mock('frappe-gantt') 的 mock 实现仅返回 change_view_mode，但组件中使用了 Gantt 构造函数的其他选项（如 on_click、custom_popup_html），测试未覆盖这些回调的调用。",
      "fix": "可延后，但建议在测试中验证 on_click 和 custom_popup_html 的行为。"
    }
  ]
}