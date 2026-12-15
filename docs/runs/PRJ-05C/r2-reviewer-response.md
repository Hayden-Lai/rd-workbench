# PRJ-05C 第 2 轮 reviewer 原始回复（2026-12-16 03:03:28 北京时间）

{
  "verdict": "needs_changes",
  "summary": "typecheck 与 test 均失败，DoD D3 未满足；测试文件 mock 路径错误导致模块解析失败，且测试中 mock 了自身被测模块，需修正。",
  "dod": [
    {
      "id": "D1",
      "met": false,
      "evidence": "规格第 9 节 DoD 未提供，无法验证；且四项检查未全绿，不能判定满足。"
    },
    {
      "id": "D2",
      "met": false,
      "evidence": "测试文件存在但 typecheck 失败，无法运行通过；且测试 mock 了被测模块自身，用例有效性存疑。"
    },
    {
      "id": "D3",
      "met": false,
      "evidence": "typecheck 失败：ProjectDetailView.spec.ts 中 '../api/client' 与 '../api/projects' 模块解析失败；test 失败：多个 API 测试失败（content、acceptance、dashboard、support-tier 等）。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/views/projects/ProjectDetailView.spec.ts",
      "issue": "测试文件位于 src/views/projects/ 下，却使用相对路径 '../api/client' 和 '../api/projects'，实际应为 '../../api/client' 和 '../../api/projects'，导致 typecheck 报 TS2307 模块找不到。",
      "fix": "将导入路径改为 '../../api/client' 和 '../../api/projects'。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/views/projects/ProjectDetailView.spec.ts",
      "issue": "测试中 vi.mock('../api/projects') mock 了被测模块自身（ProjectDetailView 依赖的 API 模块），导致测试无法真实验证组件与 API 的集成行为，且 mock 路径错误。",
      "fix": "移除对 '../api/projects' 的 mock，改为 mock 底层 client 的 get 方法，或使用 vi.mock('../../api/client') 并让 projects.ts 真实执行。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/views/projects/ProjectDetailView.spec.ts",
      "issue": "测试中 mock 了 '../api/client' 的 ApiError 类，但组件实际从 '../../api/client' 导入 ApiError，mock 路径不一致，导致组件中 instanceof ApiError 判断可能失效。",
      "fix": "统一 mock 路径为 '../../api/client'，确保组件与测试使用同一模块实例。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/projects/ProjectDetailView.vue",
      "issue": "组件中直接使用 new Date(value) 和 Intl.DateTimeFormat 进行时间格式化，违反根规则「业务代码不得直接 new Date()/Date.now()，一律通过 Clock」；前端虽无 Clock 注入，但应使用统一的时间格式化工具或至少避免在组件内重复实现。",
      "fix": "抽取时间格式化到共享工具或 composable，或使用项目已有的时间格式化函数；若前端无 Clock，需在 concerns 中说明并保持与现有页面一致。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/projects/ProjectDetailView.vue",
      "issue": "load() 中 Promise.allSettled 同时请求三个接口，但任务列表和状态日志的失败处理不一致：任务失败会覆盖 error 导致整个页面显示错误，而状态日志失败仅静默忽略；且 detail 成功但 tasks 失败时，页面显示错误但 project 已赋值，可能造成部分渲染。",
      "fix": "明确各接口失败的 UI 策略：detail 失败显示错误页；tasks/statusLogs 失败可在对应区域显示局部错误或空态，不应覆盖主错误状态。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/projects/ProjectDetailView.vue",
      "issue": "handleTabChange 中 router.replace 使用 query: { ...route.query, tab: value === 'overview' ? undefined : value }，当 tab 为 overview 时 query 中 tab 为 undefined，可能导致 URL 中出现 tab=undefined 或路由行为异常。",
      "fix": "使用条件展开或删除 tab 键，例如 const query = { ...route.query }; if (value === 'overview') delete query.tab; else query.tab = value; router.replace({ query });"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/projects/ProjectDetailView.vue",
      "issue": "组件中定义了 PROJECT_STATUS_META 和 TASK_STATUS_TEXT 等映射，但未从 shared 或统一常量导入，可能与其他页面重复定义，违反「公共类型、枚举、错误码放 packages/shared」的约定。",
      "fix": "若 shared 已有状态映射，应导入使用；否则在 concerns 中说明并考虑后续抽取。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/projects/ProjectDetailView.vue",
      "issue": "formatDateTime 和 formatDateOnly 使用 Intl.DateTimeFormat 每次调用创建新实例，性能略低；且 formatDateOnly 对 null 返回空字符串，但 pausedText 中已处理 null，可简化。",
      "fix": "可缓存 Intl.DateTimeFormat 实例或使用项目统一时间工具。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/api/projects.ts",
      "issue": "新增的 ProjectTask 和 ProjectStatusLog 接口及 normalize 函数未在签名清单中列出，可能超出任务范围或与后端契约不一致；需确认这些接口是否已在 OpenAPI 中定义。",
      "fix": "核对 docs/api/openapi.yaml 中 /projects/{id}/tasks 和 /projects/{id}/status-logs 的响应结构，确保字段名与类型一致；若契约未定义，需先改契约。"
    }
  ]
}