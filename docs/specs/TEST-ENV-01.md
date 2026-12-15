# TEST-ENV-01 测试环境：去掉导致 Element Plus 递归更新的 Teleport 打桩，并修正 1 个断言

## 背景与根因（总管已在临时副本上验证）
任务详情（EP-03/EP-03d）、任务列表（EP-02）、支持中心（EP-04）的测试反复失败，报错：
```
Unknown Error: Maximum recursive updates exceeded in component <ElSelect>.
Unknown Error: Maximum recursive updates exceeded in component <ElDropdown>.
```
当前失败：MyWorkView.spec.ts 7 个用例、TaskDetailView.spec.ts 1 个用例（「草稿任务点击优先级可行内编辑并调用 PATCH」），并伴随大量 Unhandled Errors。浏览器里这些页面和「更多」下拉菜单都正常。

根因：这些 spec 的 mount 配置里有 `stubs: { Teleport: true }`。Element Plus 的 el-select / el-dropdown / el-dialog 依赖真正的 Teleport，把它打桩后在 jsdom 里触发递归更新。总管在临时副本里只删掉这一行后：
- TaskDetailView.spec.ts：10 个用例全部通过；
- MyWorkView.spec.ts：7 个失败变成只剩 1 个（见下）；
- 全量：326 个用例只剩 1 个失败，没有 Unhandled Errors。

## 要做的修改（只改测试文件）
1. 删除下面 4 个文件 mount 配置 stubs 里的 `Teleport: true,` 这一项（若 stubs 因此变空对象，可保留空对象或删掉 stubs，保持语法正确）：
   - apps/web/src/views/TaskDetailView.spec.ts
   - apps/web/src/views/MyWorkView.spec.ts
   - apps/web/src/components/tasks/TaskDetailProps.spec.ts
   - apps/web/src/components/tasks/MyPlanTab.spec.ts
   其他打桩（如 RouterLink）保留。
2. apps/web/src/views/MyWorkView.spec.ts 第 305 行附近：
```
expect(mockedTransitionTask).toHaveBeenCalledWith('2', 'cancelled', undefined);
```
   失败信息：expected spy to be called with arguments [ '2', 'cancelled', undefined ]，实际调用是 [ "2", "cancelled" ]。
   实现里取消草稿调用的是 `transitionTask(String(task.id), 'cancelled')`，只有两个参数（见 apps/web/src/views/MyWorkView.vue 与 api/tasks.ts 的 `transitionTask(id, to, reason?)`）。把断言改成 `toHaveBeenCalledWith('2', 'cancelled')`。不要改实现。

## 不要做
不改任何 .vue 或其他实现文件；不删用例名；不用 skip/only；不新增其他打桩。

## 验收
apps/web 全量 vitest 通过且无 Unhandled Errors；lint、typecheck、build 通过。
