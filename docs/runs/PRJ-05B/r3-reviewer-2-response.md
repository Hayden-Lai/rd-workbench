# PRJ-05B 第 3 轮 reviewer 原始回复（2026-12-16 02:43:13 北京时间）

{
  "verdict": "needs_changes",
  "summary": "四项检查通过，但 API 客户端类型与契约不一致、详情页为占位实现，且存在超范围写入 docs/runs 的违规，DoD 未完全满足。",
  "dod": [
    {
      "id": "D1",
      "met": false,
      "evidence": "详情页 ProjectDetailView.vue 仅为占位实现（建设中），未实现规格第 9 节要求的详情页功能；API 客户端 projects.ts 的类型定义与 OpenAPI 契约不一致（如 ProjectSummary 字段、列表返回结构）。"
    },
    {
      "id": "D2",
      "met": true,
      "evidence": "ProjectListView.spec.ts 包含 7 个用例，覆盖加载、筛选、错误重试、空状态、权限、关键词搜索，测试通过。"
    },
    {
      "id": "D3",
      "met": true,
      "evidence": "检查结果：lint、typecheck、test、build 均通过。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/views/projects/ProjectDetailView.vue",
      "issue": "详情页仅为占位实现（el-empty 建设中），未实现规格第 9 节要求的项目详情功能（属性面板、成员列表、交付物等）。",
      "fix": "按 docs/specs/PRJ-05B.md 第 9 节实现详情页：加载项目详情、展示属性面板、成员列表、交付物等，并处理加载/空/错误/无权限状态。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/api/projects.ts",
      "issue": "API 客户端类型与 OpenAPI 契约不一致：ProjectSummary 字段（如 pm_id、pm_name、member_count 等）与契约不符；listProjects 返回类型为 ProjectSummary[]，但契约列表返回 { items, page, pageSize, total }。",
      "fix": "对照 docs/api/openapi.yaml 中 /projects 相关 schema 修正类型定义，listProjects 应返回分页结构或按契约调整。"
    },
    {
      "level": "P0",
      "file": "docs/runs/PRJ-05B/r0-frontend-2-prompt.md",
      "issue": "超范围写入 docs/runs/ 目录（任务卡明确禁止修改 docs/runs/**）。",
      "fix": "删除该文件，确保只修改允许范围内的文件。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/api/projects.ts",
      "issue": "normalizeProjectSummary 等函数对未知字段使用宽松转换（如 toNumber 返回 0、asProjectStatus 默认 'active'），可能掩盖后端数据错误。",
      "fix": "使用 zod 或更严格的校验，对缺失/非法字段抛出错误或记录警告，避免静默降级。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/projects/ProjectListView.vue",
      "issue": "状态筛选在前端进行（filteredProjects），但 listProjects 支持 status 参数，可考虑将筛选交给后端以支持分页和性能。",
      "fix": "若列表数据量大，建议将 status 筛选传给后端 API，前端仅维护选中状态。"
    }
  ]
}