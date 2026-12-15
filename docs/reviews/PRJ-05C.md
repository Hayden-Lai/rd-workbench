# 审核报告 PRJ-05C PRJ-05C（模板版）项目详情页（只读）

- 最终状态：**blocked**　审核方式：DeepSeek 自审（审核员 deepseek-v4-pro）；代码由 deepseek-v4-pro 编写
- 返工轮次：3（上限 3）　本任务费用（估算）：$0.3186
- 敏感类别：权限/数据范围

## 最后一轮审核员结论
- verdict：**needs_changes**　PRJ-05C 前端实现基本符合规格，但测试失败（show_points=false 用例断言错误）且存在超范围改动（docs/runs/LIVE.md、docs/runs/PRJ-05C/r0-frontend-prompt.md），DoD D3 未满足。
### P0（2）
- `apps/web/src/views/projects/ProjectDetailView.spec.ts` 测试用例 'show_points=false 时任务页签无积分列' 断言 `expect(tableText).not.toContain('20')` 失败，因为表格文本中包含了任务标题 '实现登录接口' 等无关内容，且 '20' 可能出现在其他字段（如日期 2025-01-01 中的 '20'）。测试期望值与实际渲染内容矛盾，导致测试通过也是错的。 → 修改断言：不要检查整个表格文本是否包含 '20'，应检查积分列是否不存在。例如：`expect(wrapper.find('.project-task-table').find('th').text()).not.toContain('积分')` 或检查列头数组不包含 '积分'。同时确保测试数据中其他字段不包含 '20' 以避免误判。
- `docs/runs/LIVE.md` 任务卡允许写入范围仅限 apps/web/src/views/projects/ProjectDetailView.vue、ProjectDetailView.spec.ts、apps/web/src/api/projects.ts，但 diff 中修改了 docs/runs/LIVE.md 和新增 docs/runs/PRJ-05C/r0-frontend-prompt.md，超出允许范围。 → 删除对 docs/runs/LIVE.md 的修改和新增的 docs/runs/PRJ-05C/r0-frontend-prompt.md 文件，这些是流水线自动生成物，不应由实现者写入。
### P1（2）
- `apps/web/src/views/projects/ProjectDetailView.vue` 页面使用 `new Date(value)` 和 `Intl.DateTimeFormat` 进行时间格式化，但根规则 AGENTS.md 第 4 条硬规则要求业务代码不得直接 `new Date()` / `Date.now()`，应通过 Clock 注入。前端页面中直接使用 `new Date()` 可能违反该规则（尽管该规则主要针对后端业务代码，但前端也应遵循统一时间处理约定）。 → 确认前端是否有统一的 Clock 或时间格式化工具；如有，应使用该工具替代直接 `new Date()`。若无，需在 concerns 中说明并考虑是否需要在允许范围内实现最小时间格式化函数。
- `apps/web/src/api/projects.ts` 新增的 `listProjectTasks` 和 `listProjectStatusLogs` 函数返回类型为 `{ items: ProjectTask[] }` 和 `{ items: ProjectStatusLog[] }`，但项目其他列表 API（如 listProjects）返回的是数组或带分页的对象。需确认后端接口实际返回格式是否与规格一致，避免类型不匹配。 → 对照 docs/specs/PRJ-05C.md 或后端接口契约，确认 `/projects/:id/tasks` 和 `/projects/:id/status-logs` 的响应结构；若为分页结构，应补充 page/pageSize/total 字段并调整类型。
### P2（2）
- `apps/web/src/views/projects/ProjectDetailView.vue` 页面中 `formatDateTime` 和 `formatDateOnly` 函数重复实现了时间格式化逻辑，且使用了 `Intl.DateTimeFormat` 的 `formatToParts` 手动拼接，可读性一般。 → 可考虑提取公共时间格式化工具函数到 composables 或 utils 中复用，减少重复代码。
- `apps/web/src/views/projects/ProjectDetailView.vue` 任务页签中 `router-link` 使用了 `:to="`/tasks/${row.id}`"`，但任务详情路由可能为 `/tasks/:id` 或 `/task/:id`，需确认路由路径是否正确。 → 对照路由配置确认任务详情路径，避免链接 404。

## 四项检查与额外检查（最后一轮）
- lint：✅ 通过
- typecheck：✅ 通过
- test：❌ 失败
- build：✅ 通过

## 失败检查的输出（最后一轮，摘要）
### test
```
【关键报错行】
packages/shared test:  ✓ src/errors.spec.ts (8 tests) 245ms
apps/web test:  ❯ src/views/projects/ProjectDetailView.spec.ts (14 tests | 1 failed) 600ms
apps/web test:    × ProjectDetailView > show_points=false 时任务页签无积分列 117ms
apps/web test:      → expected '标题负责人状态计划开始计划结束实现登录接口张三进行中2025-01-012…' not to contain '20'
apps/api test: 2026-12-16 03:05:40.120 CST [3398150] ERROR:  null value in column "type" of relation "org_unit" violates not-null constraint
apps/api test: 2026-12-16 03:05:40.120 CST [3398150] DETAIL:  Failing row contains (1, null, content-delete-team, null, null, 2026-12-16 03:05:40.120001+08, 2026-12-16 03:05:40.120001+08).
apps/api test:  ❯ test/content-core.spec.ts (5 tests | 1 failed) 1898ms
apps/api test:    × content permissions > self 只看自己，all 看全部 47ms
apps/api test:      → expected false to be true // Object.is equality
apps/api test:  ❯ test/acceptance.spec.ts (7 tests | 2 failed) 1948ms
apps/api test:    × acceptance empty body > accept 不带 body、带 {} 都返回 200 且任务变 accepted 28ms
apps/api test:      → expected 422 to be 200 // Object.is equality
apps/api test:    × acceptance empty body > reject 带/不带 reason 的行为符合现有规则，非法 reason 仍 422 24ms
apps/api test:  ❯ test/dashboard.spec.ts (4 tests | 1 failed) 1929ms
apps/api test:    × dashboard tasks > 默认按逾期→截止日→优先级排序，并按数据范围过滤 30ms
apps/api test:      → expected [ '2026-12-10', '2026-12-15', …(1) ] to deeply equal [ '2026-12-15', '2026-12-10', …(1) ]
apps/api test:  ❯ test/content-scope.spec.ts (11 tests | 2 failed) 2072ms
apps/api test:    × content scope > mgr 团队范围看到 T 下属成员提交或协作的需求 20ms
apps/api test:      → expected [ 1, 2, 3, 4, 5 ] to deeply equal [ 1, 2, 3, 5 ]
apps/api test:    × content scope > 团队范围越权详情返回 404 13ms
apps/api test:      → expected 200 to be 404 // Object.is equality
apps/api test:  ❯ test/support-tier.spec.ts (18 tests | 7 failed) 2579ms
apps/api test:    × support tiers > S1 免批生成 B 类任务 3 分 179ms
apps/api test:      → expected 400 to be 200 // Object.is equality
apps/api test:    × support tiers > S2 需经理审批，审批通过生成 B 类任务 7 分 46ms
apps/api test:    × support tiers > S2L 全验不审批生成 B 类任务 13 分 48ms
apps/api test:    × support tiers > 档位分与任务分一致 4ms
apps/api test:      → expected NaN to be greater than 0
apps/api test:    × support no double count > 同一问题重复提单不重复计分 32ms
apps/api test:      → expected null not to be null
apps/api test:    × support no double count > 项目支持转 A 类 20 分后原单只保留确认 56ms
apps/api test:      → expected undefined to be 'cancelled' // Object.is equality
apps/api test:    × low support month flag > B 类支持单计分总和大于等于 5 时不返回保底标记 53ms
apps/api test:      → expected true to be false // Object.is equality
apps/api test:  ❯ test/period-ensure.spec.ts (4 tests | 1 failed) 299ms
apps/api test:    × period ensure > POST /api/periods 两次创建同一月份只产生一行，第二次 created=false 26ms
apps/api test:  ❯ test/work-types-options.spec.ts (4 tests | 1 failed) 3654ms
apps/api test:    × work type options > options 返回 dod_template 表中的默认 DoD，且不再引用 work_type.dod_template 列 614ms
apps/api
```

## 各轮记录
- 第 0 轮：{"verdict": "needs_changes", "summary": "typecheck 与 test 均失败，DoD D3 未满足；测试文件 mock 路径错误导致模块解析失败，且测试中 mock 了自身被测模块，需修正。", "checks": {"lint": true, "typecheck": false, "test": false, "build": true}, "violations": [], "scan": ["apps/web/src/views/projects/ProjectDetailView.spec.ts：innerHTML=", "docs/runs/PRJ-05C/r0-frontend-prompt.md：innerHTML=", "docs/runs/PRJ-05C/r0-frontend-prompt.md：v-html", "docs/runs/PRJ-05C/r0-frontend-response.md：innerHTML=", "docs/runs/PRJ-05C/r0-frontend-response.md：v-html"]}
- 第 1 轮：{"error": "无文件块", "meta": {}}
- 第 2 轮：{"verdict": "needs_changes", "summary": "typecheck 与 test 均失败，DoD D3 未满足；测试文件 mock 路径错误导致模块解析失败，且测试中 mock 了自身被测模块，需修正。", "checks": {"lint": true, "typecheck": false, "test": false, "build": true}, "violations": [], "scan": ["apps/web/src/views/projects/ProjectDetailView.spec.ts：innerHTML=", "docs/runs/PRJ-05C/r0-frontend-prompt.md：innerHTML=", "docs/runs/PRJ-05C/r0-frontend-prompt.md：v-html", "docs/runs/PRJ-05C/r0-frontend-response.md：innerHTML=", "docs/runs/PRJ-05C/r0-frontend-response.md：v-html", "docs/runs/PRJ-05C/r0-reviewer-prompt.md：innerHTML=", "docs/runs/PRJ-05C/r0-reviewer-prompt.md：v
- 第 3 轮：{"verdict": "needs_changes", "summary": "PRJ-05C 前端实现基本符合规格，但测试失败（show_points=false 用例断言错误）且存在超范围改动（docs/runs/LIVE.md、docs/runs/PRJ-05C/r0-frontend-prompt.md），DoD D3 未满足。", "checks": {"lint": true, "typecheck": true, "test": false, "build": true}, "violations": [], "scan": ["apps/web/src/views/projects/ProjectDetailView.spec.ts：innerHTML=", "docs/runs/PRJ-05C/r0-frontend-prompt.md：innerHTML=", "docs/runs/PRJ-05C/r0-frontend-prompt.md：v-html", "docs/runs/PRJ-05C/r0-frontend-response.md：innerHTML=", "docs/runs/PRJ-05C/r0-frontend-response.md：v-html", "docs/runs/PRJ-05C/r0-reviewer-prompt.md：inne

## 改动文件
```
apps/web/src/api/projects.ts                       |   91 +
 .../src/views/projects/ProjectDetailView.spec.ts   |  332 +
 apps/web/src/views/projects/ProjectDetailView.vue  |  763 +-
 docs/runs/LIVE.md                                  |    3 +
 docs/runs/PRJ-05C/r0-frontend-prompt.md            | 7050 +++++++++++++++
 docs/runs/PRJ-05C/r0-frontend-response.md          | 2347 +++++
 docs/runs/PRJ-05C/r0-reviewer-prompt.md            | 4977 +++++++++++
 docs/runs/PRJ-05C/r0-reviewer-response.md          |   62 +
 docs/runs/PRJ-05C/r1-frontend-prompt.md            | 9358 +++++++++++++++++++
 docs/runs/PRJ-05C/r1-frontend-response.md          |  397 +
 docs/runs/PRJ-05C/r2-frontend-prompt.md            | 9266 +++++++++++++++++++
 docs/runs/PRJ-05C/r2-frontend-response.md          | 1668 ++++
 docs/runs/PRJ-05C/r2-reviewer-prompt.md            | 4968 +++++++++++
 docs/runs/PRJ-05C/r2-reviewer-response.md          |   80 +
 docs/runs/PRJ-05C/r3-frontend-prompt.md            | 9369 ++++++++++++++++++++
 docs/runs/PRJ-05C/r3-frontend-response.md          | 1808 ++++
 16 files changed, 52532 insertions(+), 7 deletions(-)
```
