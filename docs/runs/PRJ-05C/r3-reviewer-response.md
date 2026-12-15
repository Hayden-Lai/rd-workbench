# PRJ-05C 第 3 轮 reviewer 原始回复（2026-12-16 03:06:33 北京时间）

{
  "verdict": "needs_changes",
  "summary": "PRJ-05C 前端实现基本符合规格，但测试失败（show_points=false 用例断言错误）且存在超范围改动（docs/runs/LIVE.md、docs/runs/PRJ-05C/r0-frontend-prompt.md），DoD D3 未满足。",
  "dod": [
    {
      "id": "D1",
      "met": false,
      "evidence": "规格第 9 节 DoD 无法完全验证，因测试失败且存在超范围文件改动；页面实现本身覆盖了概览、任务、成员、状态日志、五态等主要要求。"
    },
    {
      "id": "D2",
      "met": false,
      "evidence": "规格第 7 节用例存在但未全部通过：ProjectDetailView.spec.ts 中 'show_points=false 时任务页签无积分列' 失败。"
    },
    {
      "id": "D3",
      "met": false,
      "evidence": "lint、typecheck、build 通过，但 test 失败（apps/web 1 个用例失败，apps/api 多个用例失败）。"
    }
  ],
  "tests_contradict_dod": true,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/views/projects/ProjectDetailView.spec.ts",
      "issue": "测试用例 'show_points=false 时任务页签无积分列' 断言 `expect(tableText).not.toContain('20')` 失败，因为表格文本中包含了任务标题 '实现登录接口' 等无关内容，且 '20' 可能出现在其他字段（如日期 2025-01-01 中的 '20'）。测试期望值与实际渲染内容矛盾，导致测试通过也是错的。",
      "fix": "修改断言：不要检查整个表格文本是否包含 '20'，应检查积分列是否不存在。例如：`expect(wrapper.find('.project-task-table').find('th').text()).not.toContain('积分')` 或检查列头数组不包含 '积分'。同时确保测试数据中其他字段不包含 '20' 以避免误判。"
    },
    {
      "level": "P0",
      "file": "docs/runs/LIVE.md",
      "issue": "任务卡允许写入范围仅限 apps/web/src/views/projects/ProjectDetailView.vue、ProjectDetailView.spec.ts、apps/web/src/api/projects.ts，但 diff 中修改了 docs/runs/LIVE.md 和新增 docs/runs/PRJ-05C/r0-frontend-prompt.md，超出允许范围。",
      "fix": "删除对 docs/runs/LIVE.md 的修改和新增的 docs/runs/PRJ-05C/r0-frontend-prompt.md 文件，这些是流水线自动生成物，不应由实现者写入。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/projects/ProjectDetailView.vue",
      "issue": "页面使用 `new Date(value)` 和 `Intl.DateTimeFormat` 进行时间格式化，但根规则 AGENTS.md 第 4 条硬规则要求业务代码不得直接 `new Date()` / `Date.now()`，应通过 Clock 注入。前端页面中直接使用 `new Date()` 可能违反该规则（尽管该规则主要针对后端业务代码，但前端也应遵循统一时间处理约定）。",
      "fix": "确认前端是否有统一的 Clock 或时间格式化工具；如有，应使用该工具替代直接 `new Date()`。若无，需在 concerns 中说明并考虑是否需要在允许范围内实现最小时间格式化函数。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/api/projects.ts",
      "issue": "新增的 `listProjectTasks` 和 `listProjectStatusLogs` 函数返回类型为 `{ items: ProjectTask[] }` 和 `{ items: ProjectStatusLog[] }`，但项目其他列表 API（如 listProjects）返回的是数组或带分页的对象。需确认后端接口实际返回格式是否与规格一致，避免类型不匹配。",
      "fix": "对照 docs/specs/PRJ-05C.md 或后端接口契约，确认 `/projects/:id/tasks` 和 `/projects/:id/status-logs` 的响应结构；若为分页结构，应补充 page/pageSize/total 字段并调整类型。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/projects/ProjectDetailView.vue",
      "issue": "页面中 `formatDateTime` 和 `formatDateOnly` 函数重复实现了时间格式化逻辑，且使用了 `Intl.DateTimeFormat` 的 `formatToParts` 手动拼接，可读性一般。",
      "fix": "可考虑提取公共时间格式化工具函数到 composables 或 utils 中复用，减少重复代码。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/projects/ProjectDetailView.vue",
      "issue": "任务页签中 `router-link` 使用了 `:to=\"`/tasks/${row.id}`\"`，但任务详情路由可能为 `/tasks/:id` 或 `/task/:id`，需确认路由路径是否正确。",
      "fix": "对照路由配置确认任务详情路径，避免链接 404。"
    }
  ]
}