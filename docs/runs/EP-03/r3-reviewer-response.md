# EP-03 第 3 轮 reviewer 原始回复（2026-12-15 20:56:00 北京时间）

{
  "verdict": "needs_changes",
  "summary": "测试失败：2 个用例失败并伴随 ElSelect/ElDropdown 递归更新错误，根因是测试通过 $emit 触发 change 导致 v-model 与 change 循环保存，以及 pending 状态仍渲染了提交证据按钮。",
  "dod": [
    {
      "id": "D1",
      "met": true,
      "evidence": "TaskDetailProps.vue 实现左正文右属性栏，草稿/未开始可编辑，其余只读；TaskDetailView.spec.ts 有对应用例。"
    },
    {
      "id": "D2",
      "met": true,
      "evidence": "TaskDetailView.vue 使用 mainAction 单主按钮，其余在 el-dropdown 更多菜单，取消任务红色确认。"
    },
    {
      "id": "D3",
      "met": true,
      "evidence": "TaskDetailView.vue 使用 el-dialog，测试 spy window.prompt/confirm/alert 未调用。"
    },
    {
      "id": "D4",
      "met": false,
      "evidence": "test 失败：2 个用例失败，12 个 unhandled errors。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/views/TaskDetailView.vue",
      "issue": "pending 状态仍渲染提交证据按钮，导致测试 'pending 负责人无证据表单且无开始' 失败。",
      "fix": "检查 mainAction 或证据区渲染条件，确保 pending 状态不显示提交证据按钮。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/components/tasks/TaskDetailProps.vue",
      "issue": "ElSelect/ElDropdown 递归更新：测试通过 $emit('update:modelValue') 和 $emit('change') 触发 saveEdit，而 saveEdit 又修改 editingField 导致组件反复更新。",
      "fix": "避免在 change 事件中直接保存并关闭编辑状态；改为显式保存按钮或防抖/去重，确保测试与真实交互一致。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/TaskDetailView.spec.ts",
      "issue": "测试通过 $emit 模拟 change 触发保存，与真实用户交互不一致，且导致递归更新。",
      "fix": "改为触发真实 DOM 事件或直接调用组件暴露的保存方法，避免 $emit 循环。"
    }
  ]
}