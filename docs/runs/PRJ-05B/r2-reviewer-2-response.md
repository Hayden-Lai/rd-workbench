# PRJ-05B 第 2 轮 reviewer 原始回复（2026-12-16 02:40:33 北京时间）

{
  "verdict": "needs_changes",
  "summary": "四项检查通过，但 API 客户端类型与契约不一致、详情页为占位实现，且存在超范围写入 docs/runs 的违规，DoD 未完全满足。",
  "dod": [
    {
      "id": "D1",
      "met": false,
      "evidence": "ProjectDetailView.vue 仅为占位实现（建设中），未实现规格第 9 节要求的详情页功能；API 客户端 projects.ts 中 ProjectSummary/ProjectDetail 类型与 OpenAPI 契约不一致（如字段命名、类型）。"
    },
    {
      "id": "D2",
      "met": true,
      "evidence": "ProjectListView.spec.ts 包含 7 个用例，覆盖加载、筛选、错误重试、空状态、权限、关键词搜索，均通过。"
    },
    {
      "id": "D3",
      "met": true,
      "evidence": "检查结果中 lint、typecheck、test、build 均通过。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/views/projects/ProjectDetailView.vue",
      "issue": "详情页仅为占位实现（el-empty 建设中），未实现规格第 9 节要求的项目详情功能（属性面板、成员列表、交付物等）。",
      "fix": "按规格实现 ProjectDetailView.vue，调用 getProject 获取详情并渲染属性面板、成员、交付物等，保持与 SupportDetailView/TaskDetailView 风格一致。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/api/projects.ts",
      "issue": "API 客户端类型与 OpenAPI 契约不一致：契约中项目列表返回分页结构 { items, page, pageSize, total }，而 listProjects 返回 ProjectSummary[]；字段命名（如 pm_id vs pmId）与契约不符。",
      "fix": "对照 docs/api/openapi.yaml 中 /projects 和 /projects/{id} 的响应 schema，修正类型定义与返回值，确保字段名、类型、分页结构与契约一致。"
    },
    {
      "level": "P1",
      "file": "docs/runs/LIVE.md",
      "issue": "超范围写入 docs/runs/LIVE.md 和 docs/runs/PRJ-05B/r0-frontend-2-prompt.md，违反任务卡允许写入范围。",
      "fix": "删除对 docs/runs 目录的修改，仅保留允许范围内的文件变更。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/api/projects.ts",
      "issue": "手写 normalize 函数进行运行时校验，与项目约定使用 zod 校验外部数据不一致，且增加了维护成本。",
      "fix": "考虑使用 zod schema 校验 API 响应，或直接信任契约生成的类型（api-types.gen.ts），减少手写转换逻辑。"
    }
  ]
}