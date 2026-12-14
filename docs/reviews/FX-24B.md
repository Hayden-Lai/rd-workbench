# 审核报告 FX-24B FX-24 窄版：评估档位下拉 + 后端 evaluate 接收可选 tier

- 最终状态：**needs_changes**　审核方式：DeepSeek 自审（审核员 deepseek-v4-pro）；代码由总管编写（--manual）
- 返工轮次：0（上限 3）　本任务费用（估算）：$0.0085
- 敏感类别：True

## 最后一轮审核员结论
- verdict：**needs_changes**　FX-24B 的核心要求（前端档位下拉传 tier、后端 evaluate 接收可选 tier）未实现：前端 evaluateTier 仍无 tier 参数且无下拉，后端 evaluate 未加 @Body 校验也未按 tier 更新工单；测试虽通过但断言的是旧行为，属于测试与 DoD 矛盾。
### P0（6）
- `apps/web/src/api/support.ts` evaluateTier(id) 未接收 tier 参数，也未把 {tier} 作为请求体发送，与任务卡要求 2 直接矛盾。 → 改为 evaluateTier(id: string, tier: SupportTicketTier): Promise<unknown>，并 post(`/support/${encodeURIComponent(id)}/tier/evaluate`, { body: { tier } })。
- `apps/web/src/components/support/SupportActions.vue` 待评估状态未渲染档位下拉（S1/S2/S2L，默认选中工单当前 tier），点击「评估档位」也未把选中档位传给 evaluateTier。 → 在 canEvaluate 分支内增加 select，选项 S1/S2/S2L，默认值为 props.ticket.tier；点击时 emit('evaluate', selectedTier)，并在 SupportDetailView 中把 tier 传给 evaluateTier。
- `apps/api/src/modules/support/tier/tier.controller.ts` evaluate 未增加 @Body(new ZodValidationPipe(TierEvaluateSchema))，无法接收并校验可选 tier。 → evaluate 方法增加 @Body(new ZodValidationPipe(TierEvaluateSchema)) body: TierEvaluateDto，并把 body.tier 传给 service。
- `apps/api/src/modules/support/tier/tier.service.ts` TierService.evaluate 未接收 tier 参数，未在事务内先参数化 UPDATE support_ticket SET tier=$2 WHERE id=$1，再按新档位走原有评估逻辑。 → evaluate(actor, ticketId, tier?)：若传 tier 且工单 tier_status 不是 approved、未转项目，在同一事务内先 UPDATE tier，再按 TIER_POINTS[tier] 等原有逻辑评估；未传 tier 沿用建单 tier。
- `apps/api/test/support-tier.spec.ts` 未新增 describe('support tier evaluate param') 及四个用例（传 S1 变档免批生成 3 分 B 类任务、不传沿用、非法 tier 400、无权限 403）。 → 按任务卡要求 3 新增四个用例，使用 createTestDatabase/resetDb、createTestApp 及该文件已有建数据方式。
- `apps/web/src/views/support/SupportDetailView.spec.ts` 测试断言 evaluateTier('1')，与 DoD 要求的「选择 S2L 后点击评估，断言 evaluateTier 被调用参数为 (id,'S2L')（或请求体 {tier:'S2L'}）」矛盾，属于测试通过也是错的。 → 在 'support detail actions' 中增加选择 S2L 的交互，断言 evaluateTier 被调用为 ('1','S2L') 或请求体 {tier:'S2L'}。
### P1（2）
- `docs/api/paths/support-tier.yaml` 未补 requestBody（可选 tier），契约与实现不一致。 → 在 POST /support/{id}/tier/evaluate 的 OpenAPI 路径中增加 requestBody，schema 引用 TierEvaluateSchema（tier 可选，S1/S2/S2L）。
- `apps/web/src/components/support/SupportActions.vue` canReopen 改为 Boolean(props.ticket.confirmedAt)，去掉了 7 天窗口判断，与上一轮审核意见中「canReopen 时区」的修正方向不符，可能改变业务行为。 → 若任务卡允许顺手修正，应保留 7 天窗口逻辑并用 Clock/服务端时间判断；否则不要改动 canReopen 的窗口语义。
### P2（1）
- `apps/web/src/components/support/SupportTimeline.vue` formatTime 改为正则截取 UTC 字符串前段，未做 Asia/Shanghai 时区转换，显示时间可能偏差 8 小时。 → 若需修正时区，应使用 Intl.DateTimeFormat 并指定 timeZone: 'Asia/Shanghai'，或由后端返回已转换的展示时间。

## 四项检查与额外检查（最后一轮）
- lint：✅ 通过
- typecheck：✅ 通过
- test：✅ 通过
- build：✅ 通过
- support detail actions：✅ 通过
- support tier evaluate param：✅ 通过
- support tiers：✅ 通过
- openapi-merge-check：✅ 通过
- redocly-lint：✅ 通过

## 各轮记录
- 第 0 轮：{"verdict": "needs_changes", "summary": "FX-24B 的核心要求（前端档位下拉传 tier、后端 evaluate 接收可选 tier）未实现：前端 evaluateTier 仍无 tier 参数且无下拉，后端 evaluate 未加 @Body 校验也未按 tier 更新工单；测试虽通过但断言的是旧行为，属于测试与 DoD 矛盾。", "checks": {"lint": true, "typecheck": true, "test": true, "build": true, "support detail actions": true, "support tier evaluate param": true, "support tiers": true, "openapi-merge-check": true, "redocly-lint": true}, "violations": [], "scan": []}

## 改动文件
```
apps/web/src/api/support.ts                        |  58 ++++-
 apps/web/src/components/support/SupportActions.vue | 247 ++++++++++++++++++---
 .../src/components/support/SupportStatusTag.vue    |   1 +
 .../web/src/components/support/SupportTimeline.vue |  19 +-
 .../src/views/support/SupportDetailView.spec.ts    | 150 ++++++++++---
 apps/web/src/views/support/SupportDetailView.vue   |  50 +++--
 6 files changed, 417 insertions(+), 108 deletions(-)
```
