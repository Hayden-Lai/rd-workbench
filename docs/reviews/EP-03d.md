# 审核报告 EP-03d EP-03d 任务详情：行内编辑用例 ElSelect 递归更新

- 最终状态：**blocked**　审核方式：DeepSeek 自审（审核员 deepseek-v4-pro）；代码由 deepseek-v4-pro 编写
- 返工轮次：3（上限 3）　本任务费用（估算）：$0.4460
- 敏感类别：无

## 最后一轮审核员结论
- verdict：**needs_changes**　测试失败且存在 598 个 Unhandled Errors，根因是 TaskDetailProps 的 ElSelect/ElDropdown 递归更新；当前修改未解决该问题，DoD 未满足。
### P0（2）
- `apps/web/src/components/tasks/TaskDetailProps.vue` ElSelect 的 change 事件触发 saveEdit，saveEdit 成功后 emit('saved', field, savedValue)，父组件 TaskDetailView 的 onTaskSaved 直接修改 task 对象（如 current.priority = String(value)），而 task 是 TaskDetailProps 的 prop，修改 prop 对象属性会触发子组件重新渲染，ElSelect 的 v-model 绑定 editTextValue 与 task 派生值形成循环，导致 Maximum recursive updates exceeded。 → 不要在父组件 onTaskSaved 中直接修改 task prop 对象；改为保存成功后调用 load()/loadExtra() 重新拉取数据，或使用本地副本避免 prop 突变。同时检查 ElSelect 的 v-model 是否与 task 派生值绑定，避免递归更新。
- `apps/web/src/views/TaskDetailView.vue` onTaskSaved 直接修改 task.value 的属性（priority/startDate/dueDate/planDays/ownerId/ownerName），task 是传给 TaskDetailProps 的 prop，prop 突变违反 Vue 单向数据流，并触发子组件递归更新。 → 移除 onTaskSaved 中对 task.value 的直接赋值，改为 await load() 和 await loadExtra() 重新获取数据；或使用 emit 事件通知父组件刷新。
### P1（2）
- `apps/web/src/components/tasks/TaskDetailProps.vue` 新增的 onOwnerChange/onPriorityChange/onStartDateChange/onDueDateChange/onPlanDaysChange 只是简单包装 saveEdit，没有解决递归更新问题，且增加了不必要的间接层。 → 如果保留这些包装函数，需确保它们不会触发递归更新；否则直接使用 @change="saveEdit" 并修复 saveEdit 的副作用。
- `apps/web/src/views/TaskDetailView.spec.ts` 测试中 select.vm.$emit('update:modelValue', 'P0') 和 select.vm.$emit('change', 'P0') 同时触发，可能导致 saveEdit 被调用两次或触发递归更新；测试期望 patch 调用一次，但实际可能因递归更新失败。 → 确保测试只触发一次 change 事件，或调整组件逻辑避免重复触发；同时修复组件递归更新后，测试应能通过。
### P2（1）
- `apps/web/src/components/tasks/TaskDetailProps.spec.ts` 将 document.body.innerHTML = '' 改为 document.body.replaceChildren() 是合理的清理方式，但需确认所有测试环境支持 replaceChildren（jsdom 支持）。 → 无需修改，仅确认兼容性。

## 四项检查与额外检查（最后一轮）
- lint：✅ 通过
- typecheck：✅ 通过
- test：❌ 失败
- build：✅ 通过

## 失败检查的输出（最后一轮，摘要）
### test
```
【关键报错行】
 ❯ src/views/TaskDetailView.spec.ts (10 tests | 1 failed) 14329ms
   × task detail inline edit > 草稿任务点击优先级可行内编辑并调用 PATCH 1085ms
 ❯ src/views/MyWorkView.spec.ts (7 tests | 7 failed) 35189ms
   × MyWorkView > 加载计划与任务，列表/看板切换，月份切换重新加载 9486ms
   × MyWorkView > BOSS 角色请求全部任务且显示 BOSS 视图提示 6638ms
   × MyWorkView > 工程师角色请求我的任务且不显示 BOSS 视图提示 3399ms
   × MyWorkView > 更新进度对话框提交调用接口一次且参数正确 3849ms
   × MyWorkView > 阻塞原因少于 5 字提交按钮禁用 4146ms
   × MyWorkView > 取消草稿任务确认后才调用接口、取消确认不调用 3508ms
   × MyWorkView > 页面不再调用 window.prompt/confirm 4162ms
 Test Files  2 failed | 58 passed (60)
      Tests  8 failed | 318 passed (326)
     Errors  598 errors
 ERR_PNPM_RECURSIVE_RUN_FIRST_FAIL  @rdw/web@0.0.0 test: `vitest run --passWithNoTests`
[Vue warn]: Unhandled error during execution of app errorHandler
Unhandled error during execution of watcher callback { tabs: [Getter/Setter], tabRefs: [Getter/Setter] } at <ElTabBar>
Unhandled error during execution of mounted hook {
Unhandled error during execution of watcher callback {
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 8 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  src/views/MyWorkView.spec.ts > MyWorkView > 加载计划与任务，列表/看板切换，月份切换重新加载
Unknown Error: Maximum recursive updates exceeded in component <ElSelect>. This means you have a reactive effect that is mutating its own dependencies and thus recursively triggering itself. Possible sources include component template, render function, updated hook or watcher source function.
 FAIL  src/views/MyWorkView.spec.ts > MyWorkView > BOSS 角色请求全部任务且显示 BOSS 视图提示
Error: Test timed out in 5000ms.
 FAIL  src/views/MyWorkView.spec.ts > MyWorkView > 工程师角色请求我的任务且不显示 BOSS 视图提示
 FAIL  src/views/MyWorkView.spec.ts > MyWorkView > 更新进度对话框提交调用接口一次且参数正确
 FAIL  src/views/MyWorkView.spec.ts > MyWorkView > 阻塞原因少于 5 字提交按钮禁用
 FAIL  src/views/MyWorkView.spec.ts > MyWorkView > 取消草稿任务确认后才调用接口、取消确认不调用
 FAIL  src/views/MyWorkView.spec.ts > MyWorkView > 页面不再调用 window.prompt/confirm
 FAIL  src/views/TaskDetailView.spec.ts > task detail inline edit > 草稿任务点击优先级可行内编辑并调用 PATCH
⎯⎯⎯⎯⎯⎯ Unhandled Errors ⎯⎯⎯⎯⎯⎯
Vitest caught 598 unhandled errors during the test run.
This might cause false positive tests. Resolve unhandled errors to make sure your tests are not affected.
⎯⎯⎯⎯ Unhandled Rejection ⎯⎯⎯⎯⎯
Unknown Error: Maximum recursive updates exceeded in component <ElDropdown>. This means you have a reactive effect that is mutating its own dependencies and thus recursively triggering itself. Possible sources include component template, render function, updated hook or watcher source function.
This error originated in "src/views/TaskDetailView.spec.ts" test file. It doesn't mean the error was thrown inside the file itself, but while it was running.
The latest test that might've caused the error is "draft 负责人点击开始依次流转 todo 和 active". It might mean one of the following:
- The error was thrown, while Vitest was running this test.
- If the error occurred after the test had been completed, this was the last documented test before it was thrown.
The latest test that might've
```

## 各轮记录
- 第 0 轮：{"verdict": "needs_changes", "summary": "测试仍失败：TaskDetailView 行内编辑用例失败，且 MyWorkView 全部 7 个用例因 ElSelect/ElDropdown 递归更新报错失败，627 个 Unhandled Errors 未解决，DoD 未满足。", "checks": {"lint": true, "typecheck": true, "test": false, "build": true}, "violations": [], "scan": ["apps/web/src/components/tasks/TaskDetailProps.spec.ts：innerHTML=", "apps/web/src/views/TaskDetailView.spec.ts：innerHTML=", "docs/runs/EP-03d/r0-frontend-prompt.md：innerHTML=", "docs/runs/EP-03d/r0-frontend-prompt.md：v-html", "docs/runs/EP-03d/r0-frontend-response.md：innerHTML="]}
- 第 1 轮：{"verdict": "needs_changes", "summary": "测试失败：TaskDetailView 行内编辑用例仍失败，且 MyWorkView 7 个用例因 ElSelect 递归更新报错失败；当前修改未解决根因，DoD 未满足。", "checks": {"lint": true, "typecheck": true, "test": false, "build": true}, "violations": [], "scan": ["apps/web/src/views/TaskDetailView.spec.ts：innerHTML=", "docs/runs/EP-03d/r0-frontend-prompt.md：innerHTML=", "docs/runs/EP-03d/r0-frontend-prompt.md：v-html", "docs/runs/EP-03d/r0-frontend-response.md：innerHTML=", "docs/runs/EP-03d/r0-reviewer-prompt.md：innerHTML=", "docs/runs/EP-03d/r0-reviewer-prompt.md：v-html", "docs/runs/EP-03d/r1-frontend-prompt.md：innerHTML=", 
- 第 2 轮：{"verdict": "needs_changes", "summary": "测试仍失败：TaskDetailView 行内编辑用例失败，MyWorkView 7 个用例因 ElSelect 递归更新失败；当前 nextTick 包装未解决根因，且引入了 627 个未处理错误。", "checks": {"lint": true, "typecheck": true, "test": false, "build": true}, "violations": [], "scan": ["apps/web/src/views/TaskDetailView.spec.ts：innerHTML=", "docs/runs/EP-03d/r0-frontend-prompt.md：innerHTML=", "docs/runs/EP-03d/r0-frontend-prompt.md：v-html", "docs/runs/EP-03d/r0-frontend-response.md：innerHTML=", "docs/runs/EP-03d/r0-reviewer-prompt.md：innerHTML=", "docs/runs/EP-03d/r0-reviewer-prompt.md：v-html", "docs/runs/EP-03d/r1-frontend-prompt.md
- 第 3 轮：{"verdict": "needs_changes", "summary": "测试失败且存在 598 个 Unhandled Errors，根因是 TaskDetailProps 的 ElSelect/ElDropdown 递归更新；当前修改未解决该问题，DoD 未满足。", "checks": {"lint": true, "typecheck": true, "test": false, "build": true}, "violations": [], "scan": ["docs/runs/EP-03d/r0-frontend-prompt.md：innerHTML=", "docs/runs/EP-03d/r0-frontend-prompt.md：v-html", "docs/runs/EP-03d/r0-frontend-response.md：innerHTML=", "docs/runs/EP-03d/r0-reviewer-prompt.md：innerHTML=", "docs/runs/EP-03d/r0-reviewer-prompt.md：v-html", "docs/runs/EP-03d/r1-frontend-prompt.md：innerHTML=", "docs/runs/EP-03d/r1-frontend-prompt.md：v-htm

## 改动文件
```
.../src/components/tasks/TaskDetailProps.spec.ts   |    2 +-
 apps/web/src/components/tasks/TaskDetailProps.vue  |   46 +-
 apps/web/src/views/TaskDetailView.spec.ts          |    3 +-
 apps/web/src/views/TaskDetailView.vue              |   31 +-
 docs/runs/EP-03d/r0-frontend-prompt.md             | 5417 ++++++++++++++
 docs/runs/EP-03d/r0-frontend-response.md           | 2561 +++++++
 docs/runs/EP-03d/r0-reviewer-prompt.md             | 4888 +++++++++++++
 docs/runs/EP-03d/r0-reviewer-response.md           |   52 +
 docs/runs/EP-03d/r1-frontend-prompt.md             | 7683 ++++++++++++++++++++
 docs/runs/EP-03d/r1-frontend-response.md           | 2706 +++++++
 docs/runs/EP-03d/r1-reviewer-prompt.md             | 4965 +++++++++++++
 docs/runs/EP-03d/r1-reviewer-response.md           |   40 +
 docs/runs/EP-03d/r2-frontend-prompt.md             | 7630 +++++++++++++++++++
 docs/runs/EP-03d/r2-frontend-response.md           | 2279 ++++++
 docs/runs/EP-03d/r2-reviewer-prompt.md             | 4935 +++++++++++++
 docs/runs/EP-03d/r2-reviewer-response.md           |   40 +
 docs/runs/EP-03d/r3-frontend-prompt.md             | 7645 +++++++++++++++++++
 docs/runs/EP-03d/r3-frontend-response.md           | 3024 ++++++++
 docs/runs/LIVE.md                                  |    3 +
 19 files changed, 53934 insertions(+), 16 deletions(-)
```
