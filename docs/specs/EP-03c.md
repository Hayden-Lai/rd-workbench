# EP-03c 任务详情：只修 1 个测试断言（只改 TaskDetailView.spec.ts）

只改 apps/web/src/views/TaskDetailView.spec.ts。

## 报错（原样）
FAIL  src/views/TaskDetailView.spec.ts > task detail start and evidence > pending 负责人无证据表单且无开始
AssertionError: expected 'T-009待验收测试任务证据与验收暂未提交证据属性状态 待验收负责人负责人…' not to contain '提交证据'
 ❯ src/views/TaskDetailView.spec.ts:299:32
    297|     expect(wrapper.find('textarea').exists()).toBe(false);
    298|     expect(wrapper.text()).not.toContain('开始');
    299|     expect(wrapper.text()).not.toContain('提交证据');

## 原因与改法
页面没有「提交证据」按钮；失败是因为空状态文案「暂未提交证据」包含「提交证据」四个字。把第 299 行改成检查按钮：
    expect(wrapper.findAll('button').some((b) => b.text().trim() === '提交证据')).toBe(false);
其余断言、用例名、其他用例一律不动。不要改任何 .vue 文件，不要改空状态文案。

## 验收
该文件里这个用例通过；其他用例的结果与改动前相同（TaskDetailView.spec.ts 里另一个失败用例「草稿任务点击优先级可行内编辑并调用 PATCH」不在本任务范围，允许仍然失败）；lint 干净。
