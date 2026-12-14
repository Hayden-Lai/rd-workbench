# 审核报告 FX-24B FX-24 窄版：评估档位下拉 + 后端 evaluate 接收可选 tier

- 最终状态：**blocked**　审核方式：DeepSeek 自审（审核员 deepseek-v4-pro）；代码由 deepseek-v4-pro 编写
- 返工轮次：3（上限 3）　本任务费用（估算）：$0.3832
- 敏感类别：True

## 最后一轮审核员结论
- verdict：**needs_changes**　核心功能与测试基本满足 DoD，但 openapi-merge-check 失败（openapi.yaml 未重新生成），且前端测试改动删除了原有销售脱敏测试用例，存在测试覆盖回退风险。
### P0（1）
- `docs/api/openapi.yaml` openapi-merge-check 失败：openapi.yaml 与合并结果不一致，需重新生成。该文件虽为生成物，但检查失败会阻塞合入。 → 运行 node scripts/openapi-merge.mjs 重新生成 docs/api/openapi.yaml 并提交。
### P1（1）
- `apps/web/src/views/support/SupportDetailView.spec.ts` 原 describe('support detail sales redaction') 测试用例被整体删除，导致销售脱敏相关断言丢失，可能掩盖后续回归问题。 → 恢复被删除的销售脱敏测试用例，或在新测试中保留等价覆盖。
### P2（1）
- `apps/api/src/modules/support/tier/tier.service.ts` evaluate 方法中 tier 参数类型为 'S1' | 'S2' | 'S2L'，但 createScoredTask 的 tier 参数类型为 string，类型收窄不够精确。 → 可将 createScoredTask 的 tier 参数类型改为 'S1' | 'S2' | 'S2L'，提升类型安全。

## 四项检查与额外检查（最后一轮）
- lint：✅ 通过
- typecheck：✅ 通过
- test：✅ 通过
- build：✅ 通过
- support detail actions：✅ 通过
- support tier evaluate param：✅ 通过
- support tiers：✅ 通过
- openapi-merge-check：❌ 失败
- redocly-lint：✅ 通过

## 失败检查的输出（最后一轮，摘要）
### openapi-merge-check
```
【输出末尾】
openapi-merge: openapi.yaml 与合并结果不一致，请重新生成
```

## 各轮记录
- 第 0 轮：{"verdict": "needs_changes", "summary": "核心功能（前端档位下拉、后端可选 tier、测试）已实现且测试通过，但 openapi-merge-check 失败（openapi.yaml 未重新生成），且 diff 中混入了大量超出本轮任务范围的改动（SupportActions.vue 的审批/证据/状态流转重构、SupportDetailView.vue 的 transitionTicket 重构、SupportStatusTag/SupportTimeline 的 pending_approval 状态、api/support.ts 的多个新函数），违反「只修三点、不动无关逻辑」的要求。", "checks": {"lint": true, "typecheck": true, "test": true, "build": true, "support detail actions": true, "support tier evaluate param": true, "support tiers": true, "openapi-merge-check": false, "redocly-lint": true}, "violations": [], "scan": []}
- 第 1 轮：{"verdict": "needs_changes", "summary": "核心功能与测试基本满足 DoD，但 openapi-merge 检查失败（生成物未重新生成），且前端测试删除了原有大量断言，存在测试覆盖回退风险。", "checks": {"lint": true, "typecheck": true, "test": true, "build": true, "support detail actions": true, "support tier evaluate param": true, "support tiers": true, "openapi-merge-check": false, "redocly-lint": true}, "violations": [], "scan": []}
- 第 2 轮：{"verdict": "needs_changes", "summary": "功能实现基本符合 DoD，但 openapi-merge-check 失败（openapi.yaml 未重新生成），且后端 evaluate 在传入 tier 时未校验工单状态（tier_status 非 approved、未转项目），存在越权/状态绕过风险。", "checks": {"lint": true, "typecheck": true, "test": true, "build": true, "support detail actions": true, "support tier evaluate param": true, "support tiers": true, "openapi-merge-check": false, "redocly-lint": true}, "violations": [], "scan": []}
- 第 3 轮：{"verdict": "needs_changes", "summary": "核心功能与测试基本满足 DoD，但 openapi-merge-check 失败（openapi.yaml 未重新生成），且前端测试改动删除了原有销售脱敏测试用例，存在测试覆盖回退风险。", "checks": {"lint": true, "typecheck": true, "test": true, "build": true, "support detail actions": true, "support tier evaluate param": true, "support tiers": true, "openapi-merge-check": false, "redocly-lint": true}, "violations": [], "scan": []}

## 改动文件
```
.../src/modules/support/tier/tier.controller.ts    |   5 +-
 apps/api/src/modules/support/tier/tier.service.ts  |  50 ++++++--
 apps/api/test/support-tier.spec.ts                 | 103 ++++++++++++++++-
 apps/web/src/api/support.ts                        |   9 ++
 apps/web/src/components/support/SupportActions.vue |  66 ++++++++++-
 .../src/views/support/SupportDetailView.spec.ts    | 127 ++++++++++++++-------
 apps/web/src/views/support/SupportDetailView.vue   |   6 +
 docs/api/paths/support-tier.yaml                   |  17 ++-
 8 files changed, 326 insertions(+), 57 deletions(-)
```
