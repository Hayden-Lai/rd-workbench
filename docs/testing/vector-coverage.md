# 测试向量对照表（T-01～T-20）

来源：`docs/requirements.md`。全部向量均已落到自动化测试，命令统一为 `pnpm test`。

| 向量 | 场景 | 测试位置 | 测试名称 |
| --- | --- | --- | --- |
| T-01 | 21 个工作日容量 19.0、缓冲 2.0 | `packages/shared/src/engine/capacity.spec.ts` | `T-01` |
| T-02 | 跨月第 1 月预分 9.6 | `packages/shared/src/engine/cross-month.spec.ts` | `T-02` |
| T-03 | 跨月第 2 月预分 6.4、累计 16 | `packages/shared/src/engine/cross-month.spec.ts` | `T-03` |
| T-04 | 第 2 月验收补足至 20 | `packages/shared/src/engine/cross-month.spec.ts` | `T-04` |
| T-05 | 验收不通过保留预分 | `packages/shared/src/engine/cross-month.spec.ts` | `T-05` |
| T-06 | 取消冲销且总分不为负 | `packages/shared/src/engine/cross-month.spec.ts` | `T-06` |
| T-07 | 第 1 月即验收发 20 | `packages/shared/src/engine/cross-month.spec.ts` | `T-07` |
| T-08 | 总分 64、A 完成率 100%、占比 71.9% | `packages/shared/src/engine/points.spec.ts` | `T-08` |
| T-09 | 高级 KPI raw 118 / capped 108 / kpi 105 | `packages/shared/src/engine/kpi.spec.ts` | `T-09` |
| T-10 | A 完成率 33.3% → 关注 | `packages/shared/src/engine/points.spec.ts` | `T-10` |
| T-11 | A 计划分不足 80% 目标 | `packages/shared/src/engine/plan-validation.spec.ts` | `T-11` |
| T-12 | 总分为负取 0 | `packages/shared/src/engine/points.spec.ts` | `T-12` |
| T-13 | 缓冲不足溢出 2.3 → 3 天 | `packages/shared/src/engine/insert-buffer.spec.ts` | `T-13` |
| T-14 | 批量通过排除本人任务 | `packages/shared/src/engine/acceptance.spec.ts` | `T-14` |
| T-15 | 证据 49 字拒绝提交 | `packages/shared/src/engine/acceptance.spec.ts` | `T-15` |
| T-16 | 周期变更第 4 次拒绝 | `packages/shared/src/engine/cycle-change.spec.ts` | `T-16` |
| T-17 | 锁定后改截止日期拒绝 | `packages/shared/src/engine/cycle-change.spec.ts` | `T-17` |
| T-18 | 未抽中 A 任务自动通过 | `packages/shared/src/engine/acceptance.spec.ts` | `T-18` |
| T-19 | 多角色权限并集、范围取最大 | `packages/shared/src/permissions/resolve.spec.ts` | `T-19` |
| T-20 | 无调分权限组长建议升级 | `apps/api/test/appeals.spec.ts` | `T-20` |

## 补充说明

- 运行单条：`pnpm --filter @rdw/shared test -t "T-02"` 或 `pnpm --filter @rdw/api test -t "T-20"`。
- 集成测试依赖真实 PostgreSQL 18；未配置数据库时测试会明确报告未运行，不会静默通过。
- E2E 流程（月度闭环/跨月/五角色）位于 `tests/e2e/specs/`，需先准备独立测试库与账号密码，详见 README。
