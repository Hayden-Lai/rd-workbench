# 审核报告 PRJ-07 PRJ-07 新建任务选择所属项目、任务详情显示所属项目

- 最终状态：**done**　审核方式：DeepSeek 自审（审核员 deepseek-v4-pro）；代码由 deepseek-v4-pro 编写
- 返工轮次：3（上限 3）　本任务费用（估算）：$0.5397
- 敏感类别：权限/数据范围

## 最后一轮审核员结论
- verdict：**approved**　PRJ-07 实现符合规格，四项检查全部通过，DoD 满足，未发现 P0/P1 问题。
### P0（0）
- 无
### P1（0）
- 无
### P2（2）
- `apps/web/src/views/NewTaskView.vue` loadProjectOptions 中 projectOptionsLoaded 在无 project.view 权限时设为 false，但 projectOptions 未清空，若权限动态变化可能残留旧数据。 → 在无权限分支同时清空 projectOptions.value = []，保持状态一致。
- `apps/web/src/views/TaskDetailView.vue` projectLabel 使用 task.value?.projectId 判断，若 projectId 为 0（理论上不会出现）会被视为无项目。 → 可改为 task.value?.projectId != null 判断，但当前后端 project_id 为 null 或正整数，影响极小，可延后。

## 四项检查与额外检查（最后一轮）
- lint：✅ 通过
- typecheck：✅ 通过
- test：✅ 通过
- build：✅ 通过

## 各轮记录
- 第 0 轮：{"verdict": "needs_changes", "summary": "typecheck 与 test 均失败，且测试文件存在类型错误与 mock 数据不完整，DoD D3 未满足；需修复测试类型与组件测试失败后重新验证。", "checks": {"lint": true, "typecheck": false, "test": false, "build": true}, "violations": [], "scan": ["apps/web/src/views/NewTaskView.spec.ts：innerHTML=", "apps/web/src/views/TaskDetailView.spec.ts：innerHTML=", "docs/runs/PRJ-07/r0-frontend-prompt.md：innerHTML=", "docs/runs/PRJ-07/r0-frontend-prompt.md：v-html", "docs/runs/PRJ-07/r0-frontend-response.md：innerHTML=", "docs/runs/PRJ-07/r0-frontend-response.md：v-html"]}
- 第 1 轮：{"verdict": "needs_changes", "summary": "PRJ-07 前端实现基本符合规格，但 TaskDetailView 测试失败（project link 用例），且存在类型/契约不一致与测试脆弱点，需修复后重新验证。", "checks": {"lint": true, "typecheck": true, "test": false, "build": true}, "violations": [], "scan": ["docs/runs/PRJ-07/r0-frontend-prompt.md：innerHTML=", "docs/runs/PRJ-07/r0-frontend-prompt.md：v-html", "docs/runs/PRJ-07/r0-frontend-response.md：innerHTML=", "docs/runs/PRJ-07/r0-frontend-response.md：v-html", "docs/runs/PRJ-07/r0-reviewer-prompt.md：v-html", "docs/runs/PRJ-07/r0-reviewer-prompt.md：字符串拼接 SQL", "docs/runs/PRJ-07/r1-frontend-prompt.md：innerHTML=", "docs/ru
- 第 2 轮：{"verdict": "needs_changes", "summary": "PRJ-07 前端实现基本符合规格，但 TaskDetailView 测试失败（project link 用例），且存在类型/契约不一致与测试脆弱点，需修复后重新验证。", "checks": {"lint": true, "typecheck": true, "test": false, "build": true}, "violations": [], "scan": ["docs/runs/PRJ-07/r0-frontend-prompt.md：innerHTML=", "docs/runs/PRJ-07/r0-frontend-prompt.md：v-html", "docs/runs/PRJ-07/r0-frontend-response.md：innerHTML=", "docs/runs/PRJ-07/r0-frontend-response.md：v-html", "docs/runs/PRJ-07/r0-reviewer-prompt.md：v-html", "docs/runs/PRJ-07/r0-reviewer-prompt.md：字符串拼接 SQL", "docs/runs/PRJ-07/r1-frontend-prompt.md：innerHTML=", "docs/ru
- 第 3 轮：{"verdict": "approved", "summary": "PRJ-07 实现符合规格，四项检查全部通过，DoD 满足，未发现 P0/P1 问题。", "checks": {"lint": true, "typecheck": true, "test": true, "build": true}, "violations": [], "scan": ["docs/runs/PRJ-07/r0-frontend-prompt.md：innerHTML=", "docs/runs/PRJ-07/r0-frontend-prompt.md：v-html", "docs/runs/PRJ-07/r0-frontend-response.md：innerHTML=", "docs/runs/PRJ-07/r0-frontend-response.md：v-html", "docs/runs/PRJ-07/r0-reviewer-prompt.md：v-html", "docs/runs/PRJ-07/r0-reviewer-prompt.md：字符串拼接 SQL", "docs/runs/PRJ-07/r1-frontend-prompt.md：innerHTML=", "docs/runs/PRJ-07/r1-frontend-prompt.md：v-html", "docs/

## 改动文件
```
apps/web/src/api/projects.ts              |    19 +
 apps/web/src/api/tasks.ts                 |     9 +
 apps/web/src/views/NewTaskView.spec.ts    |    91 +-
 apps/web/src/views/NewTaskView.vue        |    65 +-
 apps/web/src/views/TaskDetailView.spec.ts |    81 +-
 apps/web/src/views/TaskDetailView.vue     |    42 +
 docs/runs/LIVE.md                         |     3 +
 docs/runs/PRJ-07/r0-frontend-prompt.md    |  8377 +++++++++++++++++++
 docs/runs/PRJ-07/r0-frontend-response.md  |  3733 +++++++++
 docs/runs/PRJ-07/r0-reviewer-prompt.md    |  4915 +++++++++++
 docs/runs/PRJ-07/r0-reviewer-response.md  |    56 +
 docs/runs/PRJ-07/r1-frontend-prompt.md    | 12026 +++++++++++++++++++++++++++
 docs/runs/PRJ-07/r1-frontend-response.md  |  3667 +++++++++
 docs/runs/PRJ-07/r1-reviewer-prompt.md    |  4885 +++++++++++
 docs/runs/PRJ-07/r1-reviewer-response.md  |    56 +
 docs/runs/PRJ-07/r2-frontend-prompt.md    | 12063 +++++++++++++++++++++++++++
 docs/runs/PRJ-07/r2-frontend-response.md  |  3416 ++++++++
 docs/runs/PRJ-07/r2-reviewer-prompt.md    |  4874 +++++++++++
 docs/runs/PRJ-07/r2-reviewer-response.md  |    56 +
 docs/runs/PRJ-07/r3-frontend-prompt.md    | 12066 ++++++++++++++++++++++++++++
 docs/runs/PRJ-07/r3-frontend-response.md  |  3621 +++++++++
 21 files changed, 74113 insertions(+), 8 deletions(-)
```
