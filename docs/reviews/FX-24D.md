# 审核报告 FX-24D FX-24D：支持单详情补齐 认领/处理/证据表单/研发验收/关闭/销售确认（真实浏览器演示仍缺）

- 最终状态：**blocked**　审核方式：DeepSeek 自审（审核员 deepseek-v4-pro）；代码由 deepseek-v4-pro 编写
- 返工轮次：3（上限 3）　本任务费用（估算）：$0.3062
- 敏感类别：True

## 最后一轮审核员结论
- verdict：**needs_changes**　详情页按钮补齐基本实现，但存在多个与后端真实状态机/权限规则不一致的缺陷，且测试断言与 DoD 要求存在偏差，需修正后才能合入。
### P0（3）
- `apps/web/src/components/support/SupportActions.vue` canProcess 条件为 status==='claimed' 且 (hasPerm('support.assign') || hasPerm('support.claim'))，未校验当前用户是否为 assignee。后端 transition 到 processing 通常要求 assignee 或 support.assign 权限，support.claim 权限者若未认领该单不应能开始处理。 → 先读后端 support.service.ts 的 transition 权限校验，按真实规则改为：status==='claimed' 且 (assigneeId===currentUser.id || hasPerm('support.assign'))。
- `apps/web/src/components/support/SupportActions.vue` canSubmitEvidence 仅检查 status==='processing' 且 hasPerm('support.claim')，未校验 assigneeId。后端提交证据接口可能要求 assignee 或 support.assign，非处理人不应看到提交按钮。 → 按后端真实权限规则补充 assigneeId===currentUser.id 或 support.assign 权限判断。
- `apps/web/src/components/support/SupportActions.vue` canAccept 和 canClose 仅检查 hasPerm('support.review')，未校验经理/BOSS 角色。DoD 第 4 条明确要求「经理/有权限者」，且 canApprove 已校验角色，此处不一致。 → 补充 (roles.includes('manager') || roles.includes('boss')) 条件，与 canApprove 保持一致。
### P1（3）
- `apps/web/src/views/support/SupportDetailView.spec.ts` 测试断言与 DoD 要求不一致：研发验收/关闭测试仅传入 support.review 权限，未验证经理/BOSS 角色条件；开始处理测试未验证 assignee 条件；提交证据测试未验证 assignee 条件。测试通过但无法证明按钮显示条件符合后端真实规则。 → 补充测试用例覆盖：非 assignee 的 support.claim 权限者在 claimed 状态不显示开始处理；非 assignee 在 processing 状态不显示提交证据；非经理/BOSS 的 support.review 权限者在 pending_rd_acceptance/pending_review 状态不显示研发验收/关闭。
- `apps/web/src/components/support/SupportActions.vue` canReopen 条件改为 Boolean(props.ticket.confirmedAt)，移除了 7 天重开窗口校验。原实现有 withinReopenWindow 逻辑，若后端有重开窗口限制，此改动会导致超窗后仍显示重开按钮。 → 确认后端 reopen 接口是否有时间窗口限制；若有，恢复 withinReopenWindow 校验。
- `apps/web/src/api/support.ts` SupportTierEvaluateResult.status 类型为 'approved' | 'pending' | 'rejected'，但 evaluateTier 的 mock 返回 status: 'pending'，approveTier 的 mock 返回 status: 'approved'。若后端 evaluate 接口实际返回的 status 值不同（如 'evaluated'），类型定义与运行时不一致。 → 对照后端 evaluate/approve 接口的实际响应字段和枚举值，修正类型定义。
### P2（2）
- `apps/web/src/components/support/SupportActions.vue` hasPerm 函数中 permissions.includes('*') 的兜底逻辑可能掩盖权限配置错误，且与后端 @RequirePerm 的精确匹配不一致。 → 确认后端是否支持通配符权限；若否，移除该兜底逻辑。
- `apps/web/src/views/support/SupportDetailView.vue` actionsTicket 通过 tierStatus ref 覆盖 ticket.tierStatus，但 handleEvaluate/handleApprove 同时更新 ticket.value 和 tierStatus.value，存在状态双写，后续维护易出错。 → 统一状态来源，避免同时维护两个 tierStatus 副本。

## 四项检查与额外检查（最后一轮）
- lint：✅ 通过
- typecheck：✅ 通过
- test：✅ 通过
- build：✅ 通过
- support detail actions：✅ 通过
- keep tests：✅ 通过
- support detail sales redaction：✅ 通过

## 各轮记录
- 第 0 轮：{"verdict": "needs_changes", "summary": "按钮补齐与测试覆盖基本到位，但存在多个 P1 缺陷：证据表单回填逻辑错误、销售确认条件与后端契约不符、审批按钮权限码可能错误、测试断言存在矛盾。", "checks": {"lint": true, "typecheck": true, "test": true, "build": true, "support detail actions": true, "keep tests": true, "support detail sales redaction": true}, "violations": [], "scan": []}
- 第 1 轮：{"verdict": "needs_changes", "summary": "按钮补齐与测试覆盖基本到位，但存在一个 P0（销售确认条件与后端/DoD 不一致）和若干 P1（权限判断、状态机边界、测试断言不严谨），需修复后再合入。", "checks": {"lint": true, "typecheck": true, "test": true, "build": true, "support detail actions": true, "keep tests": true, "support detail sales redaction": true}, "violations": [], "scan": []}
- 第 2 轮：{"verdict": "needs_changes", "summary": "详情页按钮补齐基本实现，但存在多个与后端状态机/权限规则不一致的缺陷，且测试断言存在逻辑错误，需修复后才能合入。", "checks": {"lint": true, "typecheck": true, "test": true, "build": true, "support detail actions": true, "keep tests": true, "support detail sales redaction": true}, "violations": [], "scan": []}
- 第 3 轮：{"verdict": "needs_changes", "summary": "详情页按钮补齐基本实现，但存在多个与后端真实状态机/权限规则不一致的缺陷，且测试断言与 DoD 要求存在偏差，需修正后才能合入。", "checks": {"lint": true, "typecheck": true, "test": true, "build": true, "support detail actions": true, "keep tests": true, "support detail sales redaction": true}, "violations": [], "scan": []}

## 改动文件
```
apps/web/src/api/support.ts                        |  80 +++++--
 apps/web/src/components/support/SupportActions.vue | 231 +++++++++++++++++----
 .../src/views/support/SupportDetailView.spec.ts    | 169 +++++++++++++--
 apps/web/src/views/support/SupportDetailView.vue   |  72 +++++--
 4 files changed, 455 insertions(+), 97 deletions(-)
```
