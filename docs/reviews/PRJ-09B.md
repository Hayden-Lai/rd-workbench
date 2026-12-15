# 审核报告 PRJ-09B PRJ-09B 项目详情附件页签（R-PRJ-08）

- 最终状态：**blocked**　审核方式：DeepSeek 自审（审核员 deepseek-v4-pro）；代码由 deepseek-v4-pro 编写
- 返工轮次：3（上限 3）　本任务费用（估算）：$0.5158
- 敏感类别：权限/数据范围

## 最后一轮审核员结论
- verdict：**needs_changes**　前端附件页签实现基本符合规格，但测试失败（D3 未满足），且存在下载方式绕过统一 HTTP 客户端、上传后错误处理不完整等 P1 问题。
### P0（0）
- 无
### P1（2）
- `apps/web/src/api/projects.ts` downloadProjectAttachment 直接使用 fetch 发起请求，绕过统一 HTTP 客户端 client.ts，违反 apps/web/AGENTS.md「所有 HTTP 请求只经过 src/api/client.ts」的规则。 → 在 client.ts 中增加下载文件的方法（如 download），或在 client.ts 中暴露带 credentials 的 fetch 封装，由 downloadProjectAttachment 调用该封装，而不是直接使用 fetch。
- `apps/web/src/views/projects/ProjectAttachments.vue` 上传成功后调用 refresh()，但 refresh 内部捕获错误后仅设置 error 并弹出 ElMessage，未将 loading 状态复位；且上传成功后若 refresh 失败，用户会看到上传成功提示但列表未更新，错误处理不完整。 → 在 refresh 中增加 loading 状态管理，或在上传成功后直接更新本地 attachments 列表，避免依赖可能失败的 refresh；确保所有异步操作有完整的错误处理和状态复位。
### P2（2）
- `apps/web/src/views/projects/ProjectAttachments.vue` formatDateTime 使用 new Date(value) 解析时间，未使用 Clock 注入，违反根 AGENTS.md「业务代码不得直接 new Date()/Date.now()，一律通过 Clock」的规则（前端可能无 Clock，但应使用统一时间处理方式）。 → 若前端有统一时间处理工具，使用该工具；否则在 concerns 中说明前端时间展示的例外情况，或使用 Intl.DateTimeFormat 直接格式化 ISO 字符串。
- `apps/web/src/views/projects/ProjectAttachments.vue` allowedExtensions 列表硬编码在组件内，若后端允许的文件类型变化，前端需同步修改，建议从后端配置或 shared 常量获取。 → 将允许的文件扩展名列表移至 shared 或从后端接口获取，避免前后端不一致。

## 四项检查与额外检查（最后一轮）
- lint：✅ 通过
- typecheck：✅ 通过
- test：❌ 失败
- build：✅ 通过

## 失败检查的输出（最后一轮，摘要）
### test
```
【关键报错行】
packages/shared test:  ✓ src/errors.spec.ts (8 tests) 285ms
apps/api test: 2026-12-16 05:51:40.461 CST [3811008] ERROR:  null value in column "type" of relation "org_unit" violates not-null constraint
apps/api test: 2026-12-16 05:51:40.461 CST [3811008] DETAIL:  Failing row contains (1, null, content-delete-team, null, null, 2026-12-16 05:51:40.461303+08, 2026-12-16 05:51:40.461303+08).
apps/api test:  ❯ test/dashboard.spec.ts (4 tests | 1 failed) 1885ms
apps/api test:    × dashboard tasks > 默认按逾期→截止日→优先级排序，并按数据范围过滤 17ms
apps/api test:      → expected [ '2026-12-10', '2026-12-15', …(1) ] to deeply equal [ '2026-12-15', '2026-12-10', …(1) ]
apps/api test:  ❯ test/acceptance.spec.ts (7 tests | 2 failed) 1916ms
apps/api test:    × acceptance empty body > accept 不带 body、带 {} 都返回 200 且任务变 accepted 40ms
apps/api test:      → expected 422 to be 200 // Object.is equality
apps/api test:    × acceptance empty body > reject 带/不带 reason 的行为符合现有规则，非法 reason 仍 422 35ms
apps/api test:  ❯ test/content-core.spec.ts (5 tests | 1 failed) 1914ms
apps/api test:    × content permissions > self 只看自己，all 看全部 53ms
apps/api test:      → expected false to be true // Object.is equality
apps/api test:  ❯ test/content-scope.spec.ts (11 tests | 2 failed) 2000ms
apps/api test:    × content scope > mgr 团队范围看到 T 下属成员提交或协作的需求 38ms
apps/api test:      → expected [ 1, 2, 3, 4, 5 ] to deeply equal [ 1, 2, 3, 5 ]
apps/api test:    × content scope > 团队范围越权详情返回 404 7ms
apps/api test:      → expected 200 to be 404 // Object.is equality
apps/api test:  ❯ test/support-tier.spec.ts (18 tests | 7 failed) 2586ms
apps/api test:    × support tiers > S1 免批生成 B 类任务 3 分 134ms
apps/api test:      → expected 400 to be 200 // Object.is equality
apps/api test:    × support tiers > S2 需经理审批，审批通过生成 B 类任务 7 分 44ms
apps/api test:    × support tiers > S2L 全验不审批生成 B 类任务 13 分 71ms
apps/api test:    × support tiers > 档位分与任务分一致 6ms
apps/api test:      → expected NaN to be greater than 0
apps/api test:    × support no double count > 同一问题重复提单不重复计分 61ms
apps/api test:      → expected null not to be null
apps/api test:    × support no double count > 项目支持转 A 类 20 分后原单只保留确认 68ms
apps/api test:      → expected undefined to be 'cancelled' // Object.is equality
apps/api test:    × low support month flag > B 类支持单计分总和大于等于 5 时不返回保底标记 64ms
apps/api test:      → expected true to be false // Object.is equality
apps/web test:    ✓ new task field errors > 页面打开时不显示必填错误，点击提交后显示  328ms
apps/api test:  ❯ test/period-ensure.spec.ts (4 tests | 1 failed) 327ms
apps/api test:    × period ensure > POST /api/periods 两次创建同一月份只产生一行，第二次 created=false 20ms
apps/api test:  ❯ test/work-types-options.spec.ts (4 tests | 1 failed) 3939ms
apps/api test:    × work type options > options 返回 dod_template 表中的默认 DoD，且不再引用 work_type.dod_template 列 702ms
apps/api test:      → expected [ { deliverable: '需求说明', …(2) } ] to deeply equal [ { deliverable: '需求说明', …(2) }, …(1) ]
apps/api test: 2026-12-16 05:51:50.745 CST [3814488] ERROR:  duplicate ke
```

## 各轮记录
- 第 0 轮：{"verdict": "needs_changes", "summary": "typecheck 失败：ProjectAttachments.vue 中 el-table 作用域插槽的 row 类型为 DefaultRow，直接传给 handleDownload/handleDelete 导致 TS2345。需在模板内做类型收窄或调整函数签名。", "checks": {"lint": true, "typecheck": false, "test": true, "build": true}, "violations": [], "scan": ["apps/web/src/views/projects/ProjectDetailView.spec.ts：innerHTML=", "apps/web/src/views/projects/ProjectAttachments.spec.ts：innerHTML=", "docs/runs/PRJ-09B/r0-frontend-prompt.md：innerHTML=", "docs/runs/PRJ-09B/r0-frontend-prompt.md：v-html", "docs/runs/PRJ-09B/r0-frontend-response.md：innerHTML="]}
- 第 1 轮：{"verdict": "needs_changes", "summary": "前端附件页签实现基本符合规格，但测试失败（D3 未满足），且存在下载方式绕过统一 HTTP 客户端、上传后错误处理不完整等 P1 问题。", "checks": {"lint": true, "typecheck": true, "test": false, "build": true}, "violations": [], "scan": ["docs/runs/PRJ-09B/r0-frontend-prompt.md：innerHTML=", "docs/runs/PRJ-09B/r0-frontend-prompt.md：v-html", "docs/runs/PRJ-09B/r0-frontend-response.md：innerHTML=", "docs/runs/PRJ-09B/r0-reviewer-prompt.md：innerHTML=", "docs/runs/PRJ-09B/r0-reviewer-prompt.md：v-html", "docs/runs/PRJ-09B/r1-frontend-prompt.md：innerHTML=", "docs/runs/PRJ-09B/r1-frontend-prompt.md：v-html", "docs/runs/PRJ-09B
- 第 2 轮：{"verdict": "needs_changes", "summary": "前端附件页签实现基本符合规格，但测试失败（D3 未满足），且存在下载方式绕过统一 HTTP 客户端、上传后错误处理不完整等 P1 问题。", "checks": {"lint": true, "typecheck": true, "test": false, "build": true}, "violations": [], "scan": ["docs/runs/PRJ-09B/r0-frontend-prompt.md：innerHTML=", "docs/runs/PRJ-09B/r0-frontend-prompt.md：v-html", "docs/runs/PRJ-09B/r0-frontend-response.md：innerHTML=", "docs/runs/PRJ-09B/r0-reviewer-prompt.md：innerHTML=", "docs/runs/PRJ-09B/r0-reviewer-prompt.md：v-html", "docs/runs/PRJ-09B/r1-frontend-prompt.md：innerHTML=", "docs/runs/PRJ-09B/r1-frontend-prompt.md：v-html", "docs/runs/PRJ-09B
- 第 3 轮：{"verdict": "needs_changes", "summary": "前端附件页签实现基本符合规格，但测试失败（D3 未满足），且存在下载方式绕过统一 HTTP 客户端、上传后错误处理不完整等 P1 问题。", "checks": {"lint": true, "typecheck": true, "test": false, "build": true}, "violations": [], "scan": ["docs/runs/PRJ-09B/r0-frontend-prompt.md：innerHTML=", "docs/runs/PRJ-09B/r0-frontend-prompt.md：v-html", "docs/runs/PRJ-09B/r0-frontend-response.md：innerHTML=", "docs/runs/PRJ-09B/r0-reviewer-prompt.md：innerHTML=", "docs/runs/PRJ-09B/r0-reviewer-prompt.md：v-html", "docs/runs/PRJ-09B/r1-frontend-prompt.md：innerHTML=", "docs/runs/PRJ-09B/r1-frontend-prompt.md：v-html", "docs/runs/PRJ-09B

## 改动文件
```
apps/web/src/api/projects.ts                       |   129 +-
 .../src/views/projects/ProjectAttachments.spec.ts  |   298 +
 apps/web/src/views/projects/ProjectAttachments.vue |   359 +
 .../src/views/projects/ProjectDetailView.spec.ts   |    58 +-
 apps/web/src/views/projects/ProjectDetailView.vue  |    22 +-
 docs/runs/LIVE.md                                  |     3 +
 docs/runs/PRJ-09B/r0-frontend-prompt.md            |  7260 +++++++++++++
 docs/runs/PRJ-09B/r0-frontend-response.md          |  4426 ++++++++
 docs/runs/PRJ-09B/r0-reviewer-prompt.md            |  4891 +++++++++
 docs/runs/PRJ-09B/r0-reviewer-response.md          |    32 +
 docs/runs/PRJ-09B/r1-frontend-prompt.md            | 10418 ++++++++++++++++++
 docs/runs/PRJ-09B/r1-frontend-response.md          |  3400 ++++++
 docs/runs/PRJ-09B/r1-reviewer-prompt.md            |  4885 +++++++++
 docs/runs/PRJ-09B/r1-reviewer-response.md          |    56 +
 docs/runs/PRJ-09B/r2-frontend-prompt.md            | 10497 ++++++++++++++++++
 docs/runs/PRJ-09B/r2-frontend-response.md          |  3791 +++++++
 docs/runs/PRJ-09B/r2-reviewer-prompt.md            |  4897 +++++++++
 docs/runs/PRJ-09B/r2-reviewer-response.md          |    50 +
 docs/runs/PRJ-09B/r3-frontend-prompt.md            | 10522 +++++++++++++++++++
 docs/runs/PRJ-09B/r3-frontend-response.md          |  3492 ++++++
 20 files changed, 69480 insertions(+), 6 deletions(-)
```
