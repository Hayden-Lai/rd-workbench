# 审核报告 PRJ-05B PRJ-05B（模板版）项目 API 客户端、项目列表页、路由

- 最终状态：**blocked**　审核方式：DeepSeek 自审（审核员 deepseek-v4-pro）；代码由 deepseek-v4-pro 编写
- 返工轮次：3（上限 3）　本任务费用（估算）：$0.3179
- 敏感类别：权限/数据范围

## 最后一轮审核员结论
- verdict：**needs_changes**　四项检查通过，但 API 客户端类型与契约不一致、详情页为占位实现，且存在超范围写入 docs/runs 的违规，DoD 未完全满足。
### P0（3）
- `apps/web/src/views/projects/ProjectDetailView.vue` 详情页仅为占位实现（el-empty 建设中），未实现规格第 9 节要求的项目详情功能（属性面板、成员列表、交付物等）。 → 按 docs/specs/PRJ-05B.md 第 9 节实现详情页：加载项目详情、展示属性面板、成员列表、交付物等，并处理加载/空/错误/无权限状态。
- `apps/web/src/api/projects.ts` API 客户端类型与 OpenAPI 契约不一致：ProjectSummary 字段（如 pm_id、pm_name、member_count 等）与契约不符；listProjects 返回类型为 ProjectSummary[]，但契约列表返回 { items, page, pageSize, total }。 → 对照 docs/api/openapi.yaml 中 /projects 相关 schema 修正类型定义，listProjects 应返回分页结构或按契约调整。
- `docs/runs/PRJ-05B/r0-frontend-2-prompt.md` 超范围写入 docs/runs/ 目录（任务卡明确禁止修改 docs/runs/**）。 → 删除该文件，确保只修改允许范围内的文件。
### P1（1）
- `apps/web/src/api/projects.ts` normalizeProjectSummary 等函数对未知字段使用宽松转换（如 toNumber 返回 0、asProjectStatus 默认 'active'），可能掩盖后端数据错误。 → 使用 zod 或更严格的校验，对缺失/非法字段抛出错误或记录警告，避免静默降级。
### P2（1）
- `apps/web/src/views/projects/ProjectListView.vue` 状态筛选在前端进行（filteredProjects），但 listProjects 支持 status 参数，可考虑将筛选交给后端以支持分页和性能。 → 若列表数据量大，建议将 status 筛选传给后端 API，前端仅维护选中状态。

## 四项检查与额外检查（最后一轮）
- lint：✅ 通过
- typecheck：✅ 通过
- test：✅ 通过
- build：✅ 通过

## 各轮记录
- 第 0 轮：{"verdict": "needs_changes", "summary": "lint 因未使用的 asRecord 报错失败，且测试失败（虽多为既有失败，但 D3 要求全绿，当前不满足）；另有 API 客户端类型与契约不一致、详情页为占位实现等规格符合性问题。", "checks": {"lint": false, "typecheck": true, "test": false, "build": true}, "violations": [], "scan": ["docs/runs/PRJ-05B/r0-frontend-2-prompt.md：v-html", "docs/runs/PRJ-05B/r0-frontend-2-response.md：v-html"]}
- 第 1 轮：{"error": "无文件块", "meta": {}}
- 第 2 轮：{"verdict": "needs_changes", "summary": "四项检查通过，但 API 客户端类型与契约不一致、详情页为占位实现，且存在超范围写入 docs/runs 的违规，DoD 未完全满足。", "checks": {"lint": true, "typecheck": true, "test": true, "build": true}, "violations": [], "scan": ["docs/runs/PRJ-05B/r0-frontend-2-prompt.md：v-html", "docs/runs/PRJ-05B/r0-frontend-2-response.md：v-html", "docs/runs/PRJ-05B/r0-reviewer-2-prompt.md：v-html", "docs/runs/PRJ-05B/r1-frontend-2-prompt.md：v-html", "docs/runs/PRJ-05B/r1-frontend-2-response.md：v-html", "docs/runs/PRJ-05B/r2-frontend-2-prompt.md：v-html", "docs/runs/PRJ-05B/r2-frontend-2-response.md：v-html"]}
- 第 3 轮：{"verdict": "needs_changes", "summary": "四项检查通过，但 API 客户端类型与契约不一致、详情页为占位实现，且存在超范围写入 docs/runs 的违规，DoD 未完全满足。", "checks": {"lint": true, "typecheck": true, "test": true, "build": true}, "violations": [], "scan": ["docs/runs/PRJ-05B/r0-frontend-2-prompt.md：v-html", "docs/runs/PRJ-05B/r0-frontend-2-response.md：v-html", "docs/runs/PRJ-05B/r0-reviewer-2-prompt.md：v-html", "docs/runs/PRJ-05B/r1-frontend-2-prompt.md：v-html", "docs/runs/PRJ-05B/r1-frontend-2-response.md：v-html", "docs/runs/PRJ-05B/r2-frontend-2-prompt.md：v-html", "docs/runs/PRJ-05B/r2-frontend-2-response.md：v-html", "docs/runs/PRJ-05B

## 改动文件
```
apps/web/src/api/projects.ts                       |  147 +
 apps/web/src/router/modules/rdw.spec.ts            |   15 +-
 apps/web/src/router/modules/rdw.ts                 |   19 +
 apps/web/src/views/projects/ProjectDetailView.vue  |   22 +
 .../web/src/views/projects/ProjectListView.spec.ts |  196 +
 apps/web/src/views/projects/ProjectListView.vue    |  379 +
 docs/runs/LIVE.md                                  |    3 +
 docs/runs/PRJ-05B/r0-frontend-2-prompt.md          | 7233 ++++++++++++++++
 docs/runs/PRJ-05B/r0-frontend-2-response.md        | 2516 ++++++
 docs/runs/PRJ-05B/r0-reviewer-2-prompt.md          | 4963 +++++++++++
 docs/runs/PRJ-05B/r0-reviewer-2-response.md        |   74 +
 docs/runs/PRJ-05B/r1-frontend-2-prompt.md          | 8613 ++++++++++++++++++++
 docs/runs/PRJ-05B/r1-frontend-2-response.md        |  276 +
 docs/runs/PRJ-05B/r2-frontend-2-prompt.md          | 8521 +++++++++++++++++++
 docs/runs/PRJ-05B/r2-frontend-2-response.md        | 1790 ++++
 docs/runs/PRJ-05B/r2-reviewer-2-prompt.md          | 4877 +++++++++++
 docs/runs/PRJ-05B/r2-reviewer-2-response.md        |   50 +
 docs/runs/PRJ-05B/r3-frontend-2-prompt.md          | 8527 +++++++++++++++++++
 docs/runs/PRJ-05B/r3-frontend-2-response.md        | 1370 ++++
 19 files changed, 49589 insertions(+), 2 deletions(-)
```
