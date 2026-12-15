# 审核报告 PRJ-05B PRJ-05B（模板版）项目 API 客户端、项目列表页、路由

- 最终状态：**blocked**　审核方式：DeepSeek 自审（审核员 deepseek-v4-pro）；代码由 deepseek-v4-pro 编写
- 返工轮次：3（上限 3）　本任务费用（估算）：$0.3640
- 敏感类别：权限/数据范围

## 最后一轮审核员结论
- verdict：**needs_changes**　四项检查中 typecheck/test/build 均失败（D3 未满足），且存在超范围写入 docs/runs/PRJ-05B/r0-frontend-prompt.md 的违规；代码本身存在 API 客户端类型与契约不一致、详情页未实现等问题。
### P0（3）
- `docs/runs/PRJ-05B/r0-frontend-prompt.md` 超范围写入：任务卡允许写入范围仅 6 个文件，但新增了 docs/runs/PRJ-05B/r0-frontend-prompt.md（7299 行），违反 AGENTS.md「只改任务卡写入范围里的路径」硬规则。 → 删除该文件，不纳入本次提交。
- `apps/web/src/api/projects.ts` API 客户端类型与契约不一致：listProjects 返回 Promise<ProjectSummary[]>，但契约（ADR-0006）规定列表返回 { items, page, pageSize, total }；且 ProjectSummary 字段（pm_id、pm_name、member_count、task_total、task_accepted、progress、can_manage、show_points）与契约/后端实际返回字段可能不符。 → 对照 docs/api/paths/projects.yaml 或后端实际响应，修正类型定义与返回值结构；列表应返回分页对象而非裸数组。
- `apps/web/src/views/projects/ProjectDetailView.vue` 详情页未实现：仅显示「建设中」占位，未实现规格要求的详情页（右侧属性面板、成员列表、交付物等）。 → 按规格实现 ProjectDetailView.vue，调用 getProject 获取详情并渲染。
### P1（3）
- `apps/web/src/views/projects/ProjectListView.vue` 状态筛选为纯前端过滤（filteredProjects），但 listProjects 支持 status 参数；当前实现先加载全部再前端过滤，与后端分页/筛选契约不一致，且状态 tab 计数基于全量数据。 → 状态切换时调用 listProjects({ status }) 重新请求，或明确规格允许前端过滤；若后端支持分页，应使用后端筛选。
- `apps/web/src/views/projects/ProjectListView.vue` 无权限时显示「无权限查看项目（403）」，但路由守卫应已拦截；且 canView 为 false 时仍渲染 el-empty，可能造成双重提示。 → 确认路由守卫行为，移除页面内冗余的 403 提示或改为统一处理。
- `apps/web/src/views/projects/ProjectListView.spec.ts` 测试用例「无 project.create 权限不显示新建项目按钮」断言 wrapper.text() 不包含「新建项目」，但页面根本没有新建项目按钮（无论权限），该断言永远通过，无法验证权限逻辑。 → 若规格要求新建项目按钮，应实现该按钮并按权限显示；否则删除该测试或改为验证其他权限相关行为。
### P2（2）
- `apps/web/src/api/projects.ts` 手写 normalize 函数（toNumber、toBoolean 等）与项目其他 API 客户端风格不一致（其他文件直接返回契约类型），且未使用 zod 校验外部数据。 → 参考其他 api/*.ts 的写法，直接使用契约类型；如需运行时校验，使用 zod schema。
- `apps/web/src/views/projects/ProjectListView.vue` CSS 变量 --muted、--fg-2、--surface-2、--state-success 等未在 tokens.css 中确认存在，可能导致样式失效。 → 确认这些变量已在 styles/tokens.css 定义，或改用已有变量。

## 四项检查与额外检查（最后一轮）
- lint：✅ 通过
- typecheck：❌ 失败
- test：❌ 失败
- build：❌ 失败

## 失败检查的输出（最后一轮，摘要）
### typecheck
```
【关键报错行】
apps/web typecheck: error TS2688: Cannot find type definition file for '@pureadmin/table/volar'.
apps/web typecheck: error TS2688: Cannot find type definition file for 'unplugin-icons/types/vue'.
apps/web typecheck: Failed
 ERR_PNPM_RECURSIVE_RUN_FIRST_FAIL  @rdw/web@0.0.0 typecheck: `vue-tsc --noEmit -p tsconfig.json`
 ELIFECYCLE  Command failed with exit code 2.
【输出末尾】
packages/shared typecheck$ tsc -p tsconfig.json --noEmit
packages/shared typecheck: Done
apps/api typecheck$ tsc -p tsconfig.json --noEmit
apps/web typecheck$ vue-tsc --noEmit -p tsconfig.json
apps/web typecheck: error TS2688: Cannot find type definition file for '@pureadmin/table/volar'.
apps/web typecheck:   The file is in the program because:
apps/web typecheck:     Entry point of type library '@pureadmin/table/volar' specified in compilerOptions
apps/web typecheck: error TS2688: Cannot find type definition file for 'unplugin-icons/types/vue'.
apps/web typecheck:   The file is in the program because:
apps/web typecheck:     Entry point of type library 'unplugin-icons/types/vue' specified in compilerOptions
apps/web typecheck: Failed
/workspace/projects/rd-workbench/apps/web:
 ERR_PNPM_RECURSIVE_RUN_FIRST_FAIL  @rdw/web@0.0.0 typecheck: `vue-tsc --noEmit -p tsconfig.json`
Exit status 2
 ELIFECYCLE  Command failed with exit code 2.
```
### test
```
【关键报错行】
packages/shared test:  ✓ src/errors.spec.ts (8 tests) 228ms
apps/web test: failed to load config from /workspace/projects/rd-workbench/apps/web/vitest.config.ts
apps/web test: ⎯⎯⎯⎯⎯⎯⎯ Startup Error ⎯⎯⎯⎯⎯⎯⎯⎯
apps/web test: Error [ERR_MODULE_NOT_FOUND]: Cannot find package '@vitejs/plugin-vue-jsx' imported from /workspace/projects/rd-workbench/apps/web/node_modules/.vite-temp/vitest.config.ts.timestamp-1797359299241-448d04d12cbbf.mjs
apps/web test: Failed
 ERR_PNPM_RECURSIVE_RUN_FIRST_FAIL  @rdw/web@0.0.0 test: `vitest run --passWithNoTests`
 ELIFECYCLE  Test failed. See above for more details.
【输出末尾】
apps/web test:     at moduleResolve (node:internal/modules/esm/resolve:873:18)
apps/web test:     at defaultResolve (node:internal/modules/esm/resolve:1006:11)
apps/web test:     at #cachedDefaultResolve (node:internal/modules/esm/loader:705:20)
apps/web test:     at #resolveAndMaybeBlockOnLoaderThread (node:internal/modules/esm/loader:725:38)
apps/web test:     at ModuleLoader.resolveSync (node:internal/modules/esm/loader:763:56)
apps/web test:     at #resolve (node:internal/modules/esm/loader:687:17)
apps/web test:     at ModuleLoader.getOrCreateModuleJob (node:internal/modules/esm/loader:607:35)
apps/web test:     at ModuleJob.syncLink (node:internal/modules/esm/module_job:276:33) {
apps/web test:   code: 'ERR_MODULE_NOT_FOUND'
apps/web test: }
apps/web test: Failed
/workspace/projects/rd-workbench/apps/web:
 ERR_PNPM_RECURSIVE_RUN_FIRST_FAIL  @rdw/web@0.0.0 test: `vitest run --passWithNoTests`
Exit status 1
 ELIFECYCLE  Test failed. See above for more details.
```
### build
```
【关键报错行】
apps/web build: failed to load config from /workspace/projects/rd-workbench/apps/web/vite.config.ts
apps/web build: error during build:
apps/web build: Error [ERR_MODULE_NOT_FOUND]: Cannot find package 'gradient-string' imported from /workspace/projects/rd-workbench/apps/web/node_modules/.vite-temp/vite.config.ts.timestamp-1797359301586-311b013f7734e.mjs
apps/web build: Failed
 ERR_PNPM_RECURSIVE_RUN_FIRST_FAIL  @rdw/web@0.0.0 build: `vite build`
 ELIFECYCLE  Command failed with exit code 1.
【输出末尾】
apps/web build:     at Object.getPackageJSONURL (node:internal/modules/package_json_reader:331:9)
apps/web build:     at packageResolve (node:internal/modules/esm/resolve:784:25)
apps/web build:     at moduleResolve (node:internal/modules/esm/resolve:873:18)
apps/web build:     at defaultResolve (node:internal/modules/esm/resolve:1006:11)
apps/web build:     at #cachedDefaultResolve (node:internal/modules/esm/loader:705:20)
apps/web build:     at #resolveAndMaybeBlockOnLoaderThread (node:internal/modules/esm/loader:725:38)
apps/web build:     at ModuleLoader.resolveSync (node:internal/modules/esm/loader:763:56)
apps/web build:     at #resolve (node:internal/modules/esm/loader:687:17)
apps/web build:     at ModuleLoader.getOrCreateModuleJob (node:internal/modules/esm/loader:607:35)
apps/web build:     at ModuleJob.syncLink (node:internal/modules/esm/module_job:276:33)
apps/web build: Failed
/workspace/projects/rd-workbench/apps/web:
 ERR_PNPM_RECURSIVE_RUN_FIRST_FAIL  @rdw/web@0.0.0 build: `vite build`
Exit status 1
 ELIFECYCLE  Command failed with exit code 1.
```

## 各轮记录
- 第 0 轮：{"verdict": "needs_changes", "summary": "四项检查中 typecheck/test/build 均失败，D3 未满足；且存在超范围写入 docs/runs/PRJ-05B/r0-frontend-prompt.md 的违规。", "checks": {"lint": true, "typecheck": false, "test": false, "build": false}, "violations": [], "scan": ["docs/runs/PRJ-05B/r0-frontend-prompt.md：v-html", "docs/runs/PRJ-05B/r0-frontend-response.md：v-html"]}
- 第 1 轮：{"verdict": "needs_changes", "summary": "四项检查中 typecheck/test/build 均失败（D3 未满足），且存在超范围写入 docs/runs/PRJ-05B/r0-frontend-prompt.md 的违规；代码本身存在 API 客户端类型与契约不一致、详情页未实现等问题。", "checks": {"lint": true, "typecheck": false, "test": false, "build": false}, "violations": [], "scan": ["docs/runs/PRJ-05B/r0-frontend-prompt.md：v-html", "docs/runs/PRJ-05B/r0-frontend-response.md：v-html", "docs/runs/PRJ-05B/r0-reviewer-prompt.md：v-html", "docs/runs/PRJ-05B/r1-frontend-prompt.md：v-html", "docs/runs/PRJ-05B/r1-frontend-response.md：v-html"]}
- 第 2 轮：{"verdict": "needs_changes", "summary": "四项检查中 typecheck/test/build 均失败（D3 未满足），且存在超范围写入 docs/runs/PRJ-05B/r0-frontend-prompt.md 的违规；代码本身存在 API 客户端类型与契约不一致、详情页未实现等问题。", "checks": {"lint": true, "typecheck": false, "test": false, "build": false}, "violations": [], "scan": ["docs/runs/PRJ-05B/r0-frontend-prompt.md：v-html", "docs/runs/PRJ-05B/r0-frontend-response.md：v-html", "docs/runs/PRJ-05B/r0-reviewer-prompt.md：v-html", "docs/runs/PRJ-05B/r1-frontend-prompt.md：v-html", "docs/runs/PRJ-05B/r1-frontend-response.md：v-html", "docs/runs/PRJ-05B/r1-reviewer-prompt.md：v-html", "docs/runs/PRJ-05B/r2-f
- 第 3 轮：{"verdict": "needs_changes", "summary": "四项检查中 typecheck/test/build 均失败（D3 未满足），且存在超范围写入 docs/runs/PRJ-05B/r0-frontend-prompt.md 的违规；代码本身存在 API 客户端类型与契约不一致、详情页未实现等问题。", "checks": {"lint": true, "typecheck": false, "test": false, "build": false}, "violations": [], "scan": ["docs/runs/PRJ-05B/r0-frontend-prompt.md：v-html", "docs/runs/PRJ-05B/r0-frontend-response.md：v-html", "docs/runs/PRJ-05B/r0-reviewer-prompt.md：v-html", "docs/runs/PRJ-05B/r1-frontend-prompt.md：v-html", "docs/runs/PRJ-05B/r1-frontend-response.md：v-html", "docs/runs/PRJ-05B/r1-reviewer-prompt.md：v-html", "docs/runs/PRJ-05B/r2-f

## 改动文件
```
apps/web/src/api/projects.ts                       |  159 +
 apps/web/src/router/modules/rdw.spec.ts            |    6 +-
 apps/web/src/router/modules/rdw.ts                 |   19 +
 apps/web/src/views/projects/ProjectDetailView.vue  |   24 +
 .../web/src/views/projects/ProjectListView.spec.ts |  179 +
 apps/web/src/views/projects/ProjectListView.vue    |  398 +
 docs/runs/LIVE.md                                  |    3 +
 docs/runs/PRJ-05B/r0-frontend-prompt.md            | 7299 ++++++++++++++++
 docs/runs/PRJ-05B/r0-frontend-response.md          | 2343 ++++++
 docs/runs/PRJ-05B/r0-reviewer-prompt.md            | 5033 ++++++++++++
 docs/runs/PRJ-05B/r0-reviewer-response.md          |   80 +
 docs/runs/PRJ-05B/r1-frontend-prompt.md            | 8666 +++++++++++++++++++
 docs/runs/PRJ-05B/r1-frontend-response.md          | 1344 +++
 docs/runs/PRJ-05B/r1-reviewer-prompt.md            | 5024 ++++++++++++
 docs/runs/PRJ-05B/r1-reviewer-response.md          |   74 +
 docs/runs/PRJ-05B/r2-frontend-prompt.md            | 8655 +++++++++++++++++++
 docs/runs/PRJ-05B/r2-frontend-response.md          | 1484 ++++
 docs/runs/PRJ-05B/r2-reviewer-prompt.md            | 5030 ++++++++++++
 docs/runs/PRJ-05B/r2-reviewer-response.md          |   80 +
 docs/runs/PRJ-05B/r3-frontend-prompt.md            | 8674 ++++++++++++++++++++
 docs/runs/PRJ-05B/r3-frontend-response.md          | 1418 ++++
 21 files changed, 55990 insertions(+), 2 deletions(-)
```
