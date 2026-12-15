# 审核报告 PRJ-04A PRJ-04A 任务挂项目校验（tasks 模块）

- 最终状态：**done**　审核方式：DeepSeek 自审（审核员 deepseek-v4-pro）；代码由 deepseek-v4-pro 编写
- 返工轮次：2（上限 3）　本任务费用（估算）：$0.3823
- 敏感类别：权限/数据范围

## 最后一轮审核员结论
- verdict：**approved**　PRJ-04A 实现符合规格，四项检查与专项测试全部通过，DoD 均满足，无 P0/P1 问题。
### P0（0）
- 无
### P1（0）
- 无
### P2（1）
- `apps/api/src/modules/tasks/crud/tasks-crud.service.ts` assertProjectLinkValid 中 status-only 模式对 paused 项目返回 422，但 full 模式对非 active 项目统一返回 422，错误消息略有差异，可考虑统一。 → 可选：将 paused 与非 active 的错误消息统一为同一文案，或保持现状（不影响功能）。

## 四项检查与额外检查（最后一轮）
- lint：✅ 通过
- typecheck：✅ 通过
- test：✅ 通过
- build：✅ 通过
- tasks-project-link：✅ 通过
- projects-read：✅ 通过

## 各轮记录
- 第 0 轮：{"error": "无文件块", "meta": {"status": "DONE_WITH_CONCERNS", "files": ["apps/api/src/modules/tasks/crud/tasks-crud.service.ts", "apps/api/src/modules/tasks/crud/tasks-crud.repository.ts", "apps/api/test/tasks-project-link.spec.ts"], "needs": [], "concerns": ["PRJ-04A 规格的测试角色与现有 assertCanSetOwner/assertRoleCanCreateCategory 存在不一致：pm 数据范围为 self 时无法给成员建任务，普通 pm 角色也无法创建 B 类任务。实现时测试侧将项目管理人设为 manager 数据范围 all 以通过用例，不改生产业务规则。", "POST 项目校验按 DoD D1 放在 insertWithRetry 之前，使用 this.db 查询而非事务内 q；这与规格 6.7 的事务要求存在轻微不一致，已优先满足 DoD 文本。"], "self_review": "DoD D1-D5 已对照实现：create 在 insertWithRetry 前对数字 project_id 做完整
- 第 1 轮：{"verdict": "needs_changes", "summary": "实现基本符合规格，但专项测试「普通成员给自己建 → 201」失败（实际 403），根因是权限判定把普通成员给自己建任务误判为无权限，必须修复。", "checks": {"lint": true, "typecheck": true, "test": true, "build": true, "tasks-project-link": false, "projects-read": true}, "violations": [], "scan": ["docs/runs/PRJ-04A/r0-backend-prompt.md：v-html", "docs/runs/PRJ-04A/r1-backend-prompt.md：v-html"]}
- 第 2 轮：{"verdict": "approved", "summary": "PRJ-04A 实现符合规格，四项检查与专项测试全部通过，DoD 均满足，无 P0/P1 问题。", "checks": {"lint": true, "typecheck": true, "test": true, "build": true, "tasks-project-link": true, "projects-read": true}, "violations": [], "scan": ["docs/runs/PRJ-04A/r0-backend-prompt.md：v-html", "docs/runs/PRJ-04A/r1-backend-prompt.md：v-html", "docs/runs/PRJ-04A/r1-reviewer-prompt.md：v-html", "docs/runs/PRJ-04A/r2-backend-prompt.md：v-html", "docs/runs/PRJ-04A/r2-backend-response.md：v-html"]}

## 改动文件
```
.../modules/tasks/crud/tasks-crud.repository.ts    |    52 +
 .../src/modules/tasks/crud/tasks-crud.service.ts   |   110 +
 apps/api/test/tasks-project-link.spec.ts           |   552 +
 docs/runs/LIVE.md                                  |     2 +
 docs/runs/PRJ-04A/r0-backend-prompt.md             |  8712 +++++++++++++++
 docs/runs/PRJ-04A/r0-backend-response.md           |  2570 +++++
 docs/runs/PRJ-04A/r1-backend-prompt.md             |  8715 +++++++++++++++
 docs/runs/PRJ-04A/r1-backend-response.md           |  3263 ++++++
 docs/runs/PRJ-04A/r1-reviewer-prompt.md            |  4736 +++++++++
 docs/runs/PRJ-04A/r1-reviewer-response.md          |    22 +
 docs/runs/PRJ-04A/r2-backend-prompt.md             | 10639 +++++++++++++++++++
 docs/runs/PRJ-04A/r2-backend-response.md           |  1970 ++++
 12 files changed, 41343 insertions(+)
```
