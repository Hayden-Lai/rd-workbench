# EP-03d 任务详情：行内编辑用例的 ElSelect 递归更新

改动范围：apps/web/src/views/TaskDetailView.spec.ts、apps/web/src/components/tasks/TaskDetailProps.vue、apps/web/src/views/TaskDetailView.vue（只在确有必要时改 .vue）。

## 报错（原样）
FAIL  src/views/TaskDetailView.spec.ts > task detail inline edit > 草稿任务点击优先级可行内编辑并调用 PATCH
Unknown Error: Maximum recursive updates exceeded in component <ElSelect>. This means you have a reactive effect that is mutating its own dependencies and thus recursively triggering itself.
另外测试运行有 12 个 Unhandled Rejection：Maximum recursive updates exceeded in component <ElDropdown>。

## 相关代码
测试（约 315–320 行）：
    const select = wrapper.findComponent({ name: 'ElSelect' });
    expect(select.exists()).toBe(true);
    select.vm.$emit('update:modelValue', 'P0');
    select.vm.$emit('change', 'P0');
    await flushPromises();
    expect(vi.mocked(patch)).toHaveBeenCalledWith('/tasks/9', { body: { priority: 'P0' } });
    expect(successSpy).toHaveBeenCalledWith('已保存');
实现：TaskDetailProps.vue 的优先级 el-select 用 v-model="editTextValue" 且 @change="saveEdit"；saveEdit 里 editSaving 防重入，保存后退出编辑态。

## 事实
浏览器里任务详情页和「更多」下拉菜单（ElDropdown）工作正常，没有递归报错，所以递归很可能只发生在 jsdom 测试环境（例如测试用 $emit 直接触发组件事件、或 teleport/popper 在 jsdom 下的更新循环）。

## 要求
1. 先定位根因：分别试「只 emit update:modelValue」「只 emit change」「用真实的下拉选项点击」，看哪种触发递归；检查 ElDropdown 递归是否由某个测试或组件写法引起。
2. 修到：该用例通过，且整个测试运行没有 Unhandled Errors。
3. 不得用 stub 替换 ElSelect/ElDropdown 来掩盖问题；不得删除或放宽断言「patch 被以 { priority: 'P0' } 调用」「提示 已保存」；不得删除用例名；不用 skip/only。
4. 上一个任务 EP-03b 三轮失败的教训：不要引入 stub。

## 验收
apps/web 的 TaskDetailView.spec.ts 全部通过、无 Unhandled Errors；lint、typecheck、build 通过。
