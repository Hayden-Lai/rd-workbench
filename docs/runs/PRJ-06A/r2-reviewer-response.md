# PRJ-06A 第 2 轮 reviewer 原始回复（2026-12-16 04:00:43 北京时间）

{
  "verdict": "needs_changes",
  "summary": "PRJ-06A 前端甘特图实现基本符合规格，但 build 失败（frappe-gantt 依赖未安装/锁文件未更新）且测试失败（部分为既有 API 测试失败，需确认是否与本任务相关），存在 P0/P1 问题需修复。",
  "dod": [
    {
      "id": "D1",
      "met": false,
      "evidence": "规格第 9 节 DoD 无法验证，因为 build 失败且测试未通过；需先修复依赖与测试问题。"
    },
    {
      "id": "D2",
      "met": false,
      "evidence": "规格第 7 节用例无法全部验证，因为测试失败；需确认失败用例是否与本任务相关并修复。"
    },
    {
      "id": "D3",
      "met": false,
      "evidence": "lint 通过，typecheck 通过，但 test 失败（多个 API 测试失败）且 build 失败（frappe-gantt 依赖未安装/锁文件未更新）。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/package.json",
      "issue": "新增依赖 frappe-gantt 1.4.0 但 pnpm-lock.yaml 未更新，导致 build 失败（ERR_PNPM_RECURSIVE_RUN_FIRST_FAIL）。",
      "fix": "运行 pnpm install 更新 pnpm-lock.yaml，确保 frappe-gantt 1.4.0 被正确安装并锁定。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/views/projects/ProjectGantt.vue",
      "issue": "测试失败：多个 API 测试失败（dashboard、content-core、acceptance、content-scope、support-tier、period-ensure、work-types-options），需确认是否与本任务相关。",
      "fix": "检查这些失败是否由本任务引入；若为既有失败，需在任务卡中说明或修复；若为本任务引入，需修复相关代码。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/projects/ProjectGantt.vue",
      "issue": "组件中使用了 dayjs().format('YYYY-MM-DD') 获取今天日期，但根规则要求业务代码不得直接 new Date()/Date.now()，应通过 Clock 注入。",
      "fix": "将 today 作为 prop 从父组件传入（已在 ProjectDetailView.vue 中实现），但 ProjectGantt.vue 内部不应直接使用 dayjs()；确保所有日期获取都通过 props 或 Clock。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/projects/ProjectGantt.vue",
      "issue": "destroyGantt 方法中注释称 frappe-gantt 1.4.0 未提供公开 destroy 方法，但清空容器可能无法完全释放事件监听器，存在内存泄漏风险。",
      "fix": "确认 frappe-gantt 1.4.0 是否有 destroy 方法；若有则调用，否则需手动移除事件监听器或使用其他清理方式。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/projects/ProjectGantt.vue",
      "issue": "组件中使用了 el-radio-button 的 value 属性，但 Element Plus 2.14.9 中应使用 label 属性（value 已废弃）。",
      "fix": "将 el-radio-button 的 value 属性改为 label 属性，避免未来版本兼容性问题。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/projects/ProjectGantt.vue",
      "issue": "组件中使用了 el-alert 的 title 属性直接显示错误信息，但错误信息可能包含 HTML 特殊字符，存在 XSS 风险。",
      "fix": "使用 el-alert 的默认插槽或对错误信息进行转义后再显示。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/projects/ProjectGantt.vue",
      "issue": "组件中使用了 el-empty 的 description 属性，但未提供自定义插槽，可能无法满足规格中的空状态要求。",
      "fix": "根据规格要求，使用 el-empty 的默认插槽或自定义空状态内容。"
    }
  ]
}