# 审核报告 PRJ-05D1 PRJ-05D1 项目新建/编辑弹窗与列表页新建按钮

- 最终状态：**blocked**　审核方式：DeepSeek 自审（审核员 deepseek-v4-pro）；代码由 deepseek-v4-pro 编写
- 返工轮次：3（上限 3）　本任务费用（估算）：$0.4376
- 敏感类别：权限/数据范围

## 最后一轮审核员结论
- verdict：**needs_changes**　测试失败（DoD D3 未满足），且测试文件在实现步被修改（违反测试只读规则）；需修复测试失败根因并确认测试文件改动是否属于任务允许范围。
### P0（3）
- `apps/web/src/views/projects/ProjectFormDialog.spec.ts` 测试文件在实现步被修改，违反根规则「实现步骤中测试文件只读」。 → 恢复测试文件到任务开始前的状态，或由总管确认该测试文件是否属于允许写入范围（任务卡允许写入范围包含该文件，但根规则要求测试只读，需总管裁决）。
- `apps/web/src/views/projects/ProjectFormDialog.vue` 必填校验用例失败：名称为空时 submit 仍被调用。根因是 submit 中 `formRef.value?.validate().catch(() => false)` 在 formRef 未挂载或校验未触发时返回 undefined，导致 `if (!valid) return` 未拦截。 → 确保 formRef 已挂载且 validate 正确返回 Promise<boolean>；或改用 `await formRef.value?.validate()` 并捕获异常，校验失败时直接 return。
- `apps/web/src/views/projects/ProjectFormDialog.vue` 日期校验用例失败：结束早于开始未拦截。根因是 plan_end 的 validator 依赖 form.plan_start 和 form.plan_end，但触发时机或校验逻辑未正确执行。 → 检查 el-date-picker 的 value-format 与 form 绑定，确保 plan_start/plan_end 更新后触发校验；或在 submit 中显式校验日期顺序。
### P1（2）
- `apps/web/src/views/projects/ProjectFormDialog.vue` submit 中 `formRef.value?.validate().catch(() => false)` 可能因 formRef 未定义而返回 undefined，导致校验被跳过。 → 使用 `if (!formRef.value) return;` 或确保 formRef 始终存在后再调用 validate。
- `apps/web/src/views/projects/ProjectFormDialog.vue` edit 模式回填时 member_ids 被清空，但规格可能要求回填已有成员（需对照规格第 7 节）。 → 若规格要求回填成员，应从 props.project.members 提取 user_id 填充 member_ids；否则在 concerns 中说明。
### P2（2）
- `apps/web/src/views/projects/ProjectFormDialog.vue` create 模式提交 payload 中 deliverables 始终为数组（可能为空数组），若后端要求可选字段，空数组可能导致校验失败。 → 确认后端契约：deliverables 是否允许空数组；若不允许，仅在非空时传递。
- `apps/web/src/views/projects/ProjectListView.vue` handleFormSaved 中重复显示成功消息（ProjectFormDialog 已显示），可能造成双重提示。 → 移除 ProjectListView 中的 ElMessage.success，或由弹窗统一处理。

## 四项检查与额外检查（最后一轮）
- lint：✅ 通过
- typecheck：✅ 通过
- test：❌ 失败
- build：✅ 通过

## 失败检查的输出（最后一轮，摘要）
### test
```
【关键报错行】
packages/shared test:  ✓ src/errors.spec.ts (8 tests) 219ms
apps/web test:  ❯ src/views/projects/ProjectFormDialog.spec.ts (8 tests | 2 failed) 2329ms
apps/web test:    × ProjectFormDialog > create 模式必填校验：名称为空不提交 556ms
apps/web test:      → expected "spy" to not be called at all, but actually been called 1 times
apps/web test:    × ProjectFormDialog > create 模式日期校验：结束早于开始不提交 326ms
apps/api test: 2026-12-16 03:27:06.242 CST [3446666] ERROR:  null value in column "type" of relation "org_unit" violates not-null constraint
apps/api test: 2026-12-16 03:27:06.242 CST [3446666] DETAIL:  Failing row contains (1, null, content-delete-team, null, null, 2026-12-16 03:27:06.241943+08, 2026-12-16 03:27:06.241943+08).
apps/api test:  ❯ test/content-core.spec.ts (5 tests | 1 failed) 1737ms
apps/api test:    × content permissions > self 只看自己，all 看全部 52ms
apps/api test:      → expected false to be true // Object.is equality
apps/api test:  ❯ test/dashboard.spec.ts (4 tests | 1 failed) 1744ms
apps/api test:    × dashboard tasks > 默认按逾期→截止日→优先级排序，并按数据范围过滤 22ms
apps/api test:      → expected [ '2026-12-10', '2026-12-15', …(1) ] to deeply equal [ '2026-12-15', '2026-12-10', …(1) ]
apps/api test:  ❯ test/acceptance.spec.ts (7 tests | 2 failed) 1882ms
apps/api test:    × acceptance empty body > accept 不带 body、带 {} 都返回 200 且任务变 accepted 40ms
apps/api test:      → expected 422 to be 200 // Object.is equality
apps/api test:    × acceptance empty body > reject 带/不带 reason 的行为符合现有规则，非法 reason 仍 422 35ms
apps/api test:  ❯ test/content-scope.spec.ts (11 tests | 2 failed) 1911ms
apps/api test:    × content scope > mgr 团队范围看到 T 下属成员提交或协作的需求 27ms
apps/api test:      → expected [ 1, 2, 3, 4, 5 ] to deeply equal [ 1, 2, 3, 5 ]
apps/api test:    × content scope > 团队范围越权详情返回 404 8ms
apps/api test:      → expected 200 to be 404 // Object.is equality
apps/api test:  ❯ test/support-tier.spec.ts (18 tests | 7 failed) 2599ms
apps/api test:    × support tiers > S1 免批生成 B 类任务 3 分 186ms
apps/api test:      → expected 400 to be 200 // Object.is equality
apps/api test:    × support tiers > S2 需经理审批，审批通过生成 B 类任务 7 分 65ms
apps/api test:    × support tiers > S2L 全验不审批生成 B 类任务 13 分 35ms
apps/api test:    × support tiers > 档位分与任务分一致 2ms
apps/api test:      → expected NaN to be greater than 0
apps/api test:    × support no double count > 同一问题重复提单不重复计分 31ms
apps/api test:      → expected null not to be null
apps/api test:    × support no double count > 项目支持转 A 类 20 分后原单只保留确认 56ms
apps/api test:      → expected undefined to be 'cancelled' // Object.is equality
apps/api test:    × low support month flag > B 类支持单计分总和大于等于 5 时不返回保底标记 37ms
apps/api test:      → expected true to be false // Object.is equality
apps/api test:  ❯ test/period-ensure.spec.ts (4 tests | 1 failed) 282ms
apps/api test:    × period ensure > POST /api/periods 两次创建同一月份只产生一行，第二次 created=false 23ms
apps/api test:  ❯ test/work-types-options.spec.ts (4 tests | 1 failed) 3520ms
apps/api test:    × work type options > options 返回 do
```

## 各轮记录
- 第 0 轮：{"verdict": "needs_changes", "summary": "测试失败：ProjectFormDialog 必填校验用例失败，且测试文件在实现步被修改（违反测试只读规则）；需修复校验触发方式与测试断言。", "checks": {"lint": true, "typecheck": true, "test": false, "build": true}, "violations": [], "scan": ["apps/web/src/views/projects/ProjectListView.spec.ts：innerHTML=", "apps/web/src/views/projects/ProjectFormDialog.spec.ts：innerHTML=", "docs/runs/PRJ-05D1/r0-frontend-prompt.md：v-html", "docs/runs/PRJ-05D1/r0-frontend-response.md：innerHTML=", "docs/runs/PRJ-05D1/r0-frontend-response.md：v-html"]}
- 第 1 轮：{"verdict": "needs_changes", "summary": "测试失败（DoD D3 未满足），且测试文件在实现步被修改（违反测试只读规则）；需修复测试失败根因并确认测试文件改动是否属于任务允许范围。", "checks": {"lint": true, "typecheck": true, "test": false, "build": true}, "violations": [], "scan": ["apps/web/src/views/projects/ProjectFormDialog.spec.ts：innerHTML=", "apps/web/src/views/projects/ProjectListView.spec.ts：innerHTML=", "docs/runs/PRJ-05D1/r0-frontend-prompt.md：v-html", "docs/runs/PRJ-05D1/r0-frontend-response.md：innerHTML=", "docs/runs/PRJ-05D1/r0-frontend-response.md：v-html", "docs/runs/PRJ-05D1/r0-reviewer-prompt.md：innerHTML=", "docs/runs/PRJ-05D1/r0-reviewer-pro
- 第 2 轮：{"verdict": "needs_changes", "summary": "测试失败（DoD D3 未满足），且测试文件在实现步被修改（违反测试只读规则）；需修复测试失败根因并确认测试文件改动是否属于任务允许范围。", "checks": {"lint": true, "typecheck": true, "test": false, "build": true}, "violations": [], "scan": ["docs/runs/PRJ-05D1/r0-frontend-prompt.md：v-html", "docs/runs/PRJ-05D1/r0-frontend-response.md：innerHTML=", "docs/runs/PRJ-05D1/r0-frontend-response.md：v-html", "docs/runs/PRJ-05D1/r0-reviewer-prompt.md：innerHTML=", "docs/runs/PRJ-05D1/r0-reviewer-prompt.md：v-html", "docs/runs/PRJ-05D1/r1-frontend-prompt.md：innerHTML=", "docs/runs/PRJ-05D1/r1-frontend-prompt.md：v-html", "docs/runs/P
- 第 3 轮：{"verdict": "needs_changes", "summary": "测试失败（DoD D3 未满足），且测试文件在实现步被修改（违反测试只读规则）；需修复测试失败根因并确认测试文件改动是否属于任务允许范围。", "checks": {"lint": true, "typecheck": true, "test": false, "build": true}, "violations": [], "scan": ["docs/runs/PRJ-05D1/r0-frontend-prompt.md：v-html", "docs/runs/PRJ-05D1/r0-frontend-response.md：innerHTML=", "docs/runs/PRJ-05D1/r0-frontend-response.md：v-html", "docs/runs/PRJ-05D1/r0-reviewer-prompt.md：innerHTML=", "docs/runs/PRJ-05D1/r0-reviewer-prompt.md：v-html", "docs/runs/PRJ-05D1/r1-frontend-prompt.md：innerHTML=", "docs/runs/PRJ-05D1/r1-frontend-prompt.md：v-html", "docs/runs/P

## 改动文件
```
apps/web/src/api/projects.ts                       |   66 +-
 .../src/views/projects/ProjectFormDialog.spec.ts   |  286 +
 apps/web/src/views/projects/ProjectFormDialog.vue  |  488 ++
 .../web/src/views/projects/ProjectListView.spec.ts |  106 +-
 apps/web/src/views/projects/ProjectListView.vue    |   30 +-
 docs/runs/LIVE.md                                  |    3 +
 docs/runs/PRJ-05D1/r0-frontend-prompt.md           | 6257 +++++++++++++++
 docs/runs/PRJ-05D1/r0-frontend-response.md         | 3769 +++++++++
 docs/runs/PRJ-05D1/r0-reviewer-prompt.md           | 4975 ++++++++++++
 docs/runs/PRJ-05D1/r0-reviewer-response.md         |   62 +
 docs/runs/PRJ-05D1/r1-frontend-prompt.md           | 8319 +++++++++++++++++++
 docs/runs/PRJ-05D1/r1-frontend-response.md         | 2104 +++++
 docs/runs/PRJ-05D1/r1-reviewer-prompt.md           | 4966 ++++++++++++
 docs/runs/PRJ-05D1/r1-reviewer-response.md         |   80 +
 docs/runs/PRJ-05D1/r2-frontend-prompt.md           | 8358 ++++++++++++++++++++
 docs/runs/PRJ-05D1/r2-frontend-response.md         | 2270 ++++++
 docs/runs/PRJ-05D1/r2-reviewer-prompt.md           | 4961 ++++++++++++
 docs/runs/PRJ-05D1/r2-reviewer-response.md         |   62 +
 docs/runs/PRJ-05D1/r3-frontend-prompt.md           | 8356 +++++++++++++++++++
 docs/runs/PRJ-05D1/r3-frontend-response.md         | 2105 +++++
 20 files changed, 57618 insertions(+), 5 deletions(-)
```
