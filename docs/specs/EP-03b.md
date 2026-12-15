# EP-03b 任务详情：修复 2 个失败用例（小改）

EP-03 第 3 轮版本已作为 WIP 提交。typecheck 通过，test 剩 2 个失败。本任务只处理这两个，其他保持不变。只改 apps/web/src/views/TaskDetailView.vue、TaskDetailView.spec.ts、components/tasks/TaskDetailProps.vue、TaskDetailProps.spec.ts。

## 失败 1（测试断言写法问题）
```
FAIL  src/views/TaskDetailView.spec.ts > task detail start and evidence > pending 负责人无证据表单且无开始
AssertionError: expected '…证据与验收暂未提交证据属性状态 待验收…' not to contain '提交证据'
    299|     expect(wrapper.text()).not.toContain('提交证据');
```
页面上没有「提交证据」按钮，失败是因为空状态文案「暂未提交证据」里包含了「提交证据」四个字。改法：把该断言改成检查按钮，例如 `expect(wrapper.findAll('button').some(b => b.text().trim() === '提交证据')).toBe(false)`，不要再用整段文本的 not.toContain。不要改空状态文案。

## 失败 2（行内编辑）
```
FAIL  src/views/TaskDetailView.spec.ts > task detail inline edit > 草稿任务点击优先级可行内编辑并调用 PATCH
Unknown Error: Maximum recursive updates exceeded in component <ElSelect>.
```
测试里依次 `select.vm.$emit('update:modelValue', 'P0')` 和 `select.vm.$emit('change', 'P0')`。另外还有 12 个未处理错误「Maximum recursive updates exceeded in component <ElDropdown>」。
- 先判断是实现问题还是测试写法问题：真实用户在 el-select 里选值时，v-model 更新和 change 事件都会触发；如果实现里 `@change="saveEdit"` 与 v-model 的组合会造成重复保存或递归，就修实现（例如 saveEdit 只保存一次、保存中或值未变化时直接返回、保存后退出编辑态）；如果只是测试里 $emit 的写法触发了组件内部循环，就改测试的触发方式（例如用 setValue 或只触发一次），但断言「patch 被以 { priority: 'P0' } 调用」和「提示 已保存」必须保留。
- 未处理的 ElDropdown 递归错误也要消除（找到触发它的更多菜单/下拉用法并修正），测试运行结束时不得有 Unhandled Errors。

## 不要做
不改 api 目录、router、stores、layout；不新建 clock.ts；不删已有测试用例名；不用 skip/only。

## 验收
lint/typecheck/test/build 全绿，且测试输出没有 Unhandled Errors。
