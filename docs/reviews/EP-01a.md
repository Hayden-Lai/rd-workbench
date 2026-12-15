# 审核报告 EP-01a EP-01a 工作台首页（经理/组长/工程师/老板）按设计稿 P-02 迁移到 Element Plus（不含销售首页）

- 最终状态：**blocked**　审核方式：DeepSeek 自审（审核员 deepseek-v4-pro）；代码由 deepseek-v4-pro 编写
- 返工轮次：3（上限 3）　本任务费用（估算）：$0.3192
- 敏感类别：无

## 最后一轮审核员结论
- verdict：**needs_changes**　整体迁移到 Element Plus 且四项检查通过，但存在测试与 DoD 矛盾（销售角色行为被改变）、角色判定逻辑与规格不一致、以及若干可访问性/健壮性问题，需修复后再合入。
### P0（1）
- `apps/web/src/views/DashboardView.spec.ts` 测试新增断言销售角色渲染 todo-card 与 task-list-card，且 DashboardView.vue 对 sales_ops 渲染了 TodoCard/TaskListCard，改变了销售角色现有首页行为，违反任务卡『销售角色现有首页行为保持不变』。 → 恢复销售角色原有首页渲染分支（不渲染 TodoCard/TaskListCard 或保持原组件/文案），删除或修改测试中新增的销售角色 todo-card/task-list-card 断言，使其与 DoD 一致。
### P1（3）
- `apps/web/src/views/DashboardView.vue` role computed 的优先级为 boss > manager > group_leader > engineer，导致拥有多个角色的用户（如同时是 manager 和 group_leader）被判定为 manager，可能不符合规格中按角色展示的预期；且测试仅覆盖单角色场景。 → 确认规格中多角色优先级口径；若规格未明确，在 concerns 中说明并保持与后端/权限解析一致，或补充多角色测试用例。
- `apps/web/src/components/dashboard/RoleMetrics.vue` 指标卡使用原生 button 包裹 el-icon 与内容，但未设置 aria-label 或 title，且点击跳转仅依赖 JUMP_MAP，无键盘可访问性说明；同时 displayValue 对空字符串返回 '—'，但 metric.value 类型为 number|string，空字符串场景可能不符合后端契约。 → 为可点击指标卡添加 aria-label 或 title 描述跳转目标；确认空字符串是否为合法值，若非法则移除该分支或改为更明确的空值处理。
- `apps/web/src/components/dashboard/TodoCard.vue` 验收队列错误态使用 el-alert 与重试按钮，但重试按钮未设置 type 或样式，且错误态下未显示空态；同时 goAcceptance 使用 encodeURIComponent 拼接 query，若 taskId 包含特殊字符可能产生歧义。 → 为重试按钮添加明确的 type 或样式；确认 taskId 格式，若为字符串 ID 可保留 encodeURIComponent，但建议使用 router.push({ path, query }) 避免手动拼接。
### P2（3）
- `apps/web/src/components/dashboard/QuickActionsCard.vue` 快捷操作卡中『新建任务』与 DashboardView 头部『新建任务』按钮重复，且 QuickActionsCard 对 sales_ops 显示『提交支持单』『新建内容需求』，但任务卡要求销售首页保持不变，可能造成销售角色看到非预期入口。 → 确认销售角色是否应显示 QuickActionsCard；若不应显示，在 DashboardView 中移除对 sales_ops 的 QuickActionsCard 渲染，或调整 QuickActionsCard 内部 show 条件。
- `apps/web/src/components/dashboard/TeamProgressCard.vue` 团队进度卡使用 el-progress circle 展示 A 类进度，但未显示 A 类实际值/上限，且 B/C/D 进度条未显示百分比文本，可能不符合 P-02 设计稿的完整信息展示。 → 对照 P-02 设计稿确认团队进度卡应展示的字段，补充 A 类实际值/上限或 B/C/D 百分比文本。
- `apps/web/src/views/DashboardView.vue` currentMonth 使用 new Date() 直接取本地时间，未按 Asia/Shanghai 格式化，可能因用户时区不同导致月份显示错误；且 greeting 固定为『早上好』，未根据实际时间动态调整。 → 使用 Intl.DateTimeFormat 或 dayjs 按 Asia/Shanghai 时区格式化当前月份；若需动态问候语，根据小时数生成『早上好/下午好/晚上好』。

## 四项检查与额外检查（最后一轮）
- lint：✅ 通过
- typecheck：✅ 通过
- test：✅ 通过
- build：✅ 通过

## 各轮记录
- 第 0 轮：{"error": "无文件块", "meta": {}}
- 第 1 轮：{"verdict": "needs_changes", "summary": "typecheck 与 build 因 RoleMetrics.vue 导入了 @element-plus/icons-vue 不存在的 Inbox 图标而失败，需替换为真实存在的图标；其余 DoD 基本满足。", "checks": {"lint": true, "typecheck": false, "test": true, "build": false}, "violations": [], "scan": ["docs/runs/EP-01a/r0-frontend-prompt.md：v-html", "docs/runs/EP-01a/r0-frontend-response.md：v-html", "docs/runs/EP-01a/r1-frontend-prompt.md：v-html", "docs/runs/EP-01a/r1-frontend-response.md：v-html"]}
- 第 2 轮：{"verdict": "needs_changes", "summary": "整体迁移方向正确，Element Plus 组件替换到位，但存在测试与 DoD 矛盾、销售角色行为被改变、以及若干可访问性与交互缺陷，需修复后合入。", "checks": {"lint": true, "typecheck": true, "test": true, "build": true}, "violations": [], "scan": ["docs/runs/EP-01a/r0-frontend-prompt.md：v-html", "docs/runs/EP-01a/r0-frontend-response.md：v-html", "docs/runs/EP-01a/r1-frontend-prompt.md：v-html", "docs/runs/EP-01a/r1-frontend-response.md：v-html", "docs/runs/EP-01a/r1-reviewer-prompt.md：v-html", "docs/runs/EP-01a/r2-frontend-prompt.md：v-html", "docs/runs/EP-01a/r2-frontend-response.md：v-html"]}
- 第 3 轮：{"verdict": "needs_changes", "summary": "整体迁移到 Element Plus 且四项检查通过，但存在测试与 DoD 矛盾（销售角色行为被改变）、角色判定逻辑与规格不一致、以及若干可访问性/健壮性问题，需修复后再合入。", "checks": {"lint": true, "typecheck": true, "test": true, "build": true}, "violations": [], "scan": ["docs/runs/EP-01a/r0-frontend-prompt.md：v-html", "docs/runs/EP-01a/r0-frontend-response.md：v-html", "docs/runs/EP-01a/r1-frontend-prompt.md：v-html", "docs/runs/EP-01a/r1-frontend-response.md：v-html", "docs/runs/EP-01a/r1-reviewer-prompt.md：v-html", "docs/runs/EP-01a/r2-frontend-prompt.md：v-html", "docs/runs/EP-01a/r2-frontend-response.md：v-html", "docs/runs/EP-01a/

## 改动文件
```
.../src/components/dashboard/QuickActionsCard.vue  |   93 +
 .../src/components/dashboard/RealtimeScoreCard.vue |   27 +-
 apps/web/src/components/dashboard/RoleMetrics.vue  |  179 +-
 apps/web/src/components/dashboard/TaskListCard.vue |  156 +-
 .../src/components/dashboard/TeamProgressCard.vue  |  134 +
 apps/web/src/components/dashboard/TodoCard.vue     |  277 +-
 apps/web/src/views/DashboardView.spec.ts           |  110 +-
 apps/web/src/views/DashboardView.vue               |  239 +-
 docs/runs/EP-01a/r0-frontend-prompt.md             | 7049 +++++++++++++++
 docs/runs/EP-01a/r0-frontend-response.md           |  249 +
 docs/runs/EP-01a/r1-frontend-prompt.md             | 7052 +++++++++++++++
 docs/runs/EP-01a/r1-frontend-response.md           | 2633 ++++++
 docs/runs/EP-01a/r1-reviewer-prompt.md             | 4952 +++++++++++
 docs/runs/EP-01a/r1-reviewer-response.md           |    3 +
 docs/runs/EP-01a/r2-frontend-prompt.md             | 8971 ++++++++++++++++++++
 docs/runs/EP-01a/r2-frontend-response.md           |  247 +
 docs/runs/EP-01a/r2-reviewer-prompt.md             | 4920 +++++++++++
 docs/runs/EP-01a/r2-reviewer-response.md           |   74 +
 docs/runs/EP-01a/r3-frontend-prompt.md             | 8938 +++++++++++++++++++
 docs/runs/EP-01a/r3-frontend-response.md           | 1289 +++
 docs/runs/LIVE.md                                  |    3 +
 21 files changed, 47280 insertions(+), 315 deletions(-)
```
