# FIX-UI-03 第 2 轮 reviewer 原始回复（2026-12-16 02:02:22 北京时间）

{
  "verdict": "approved",
  "summary": "FIX-UI-03 最小修改正确：新增 effectiveOwnerOptions 计算属性在 owner-options 不可用且当前用户为负责人时注入当前用户姓名，测试覆盖该场景，四项检查全绿，无越界改动。",
  "dod": [
    {
      "id": "D1",
      "met": true,
      "evidence": "TaskDetailView.vue 新增 effectiveOwnerOptions computed，当 task.ownerId === currentUser.id 且 options 中无该用户时，追加 { id, displayName, orgUnitName: null, roles: [] }；模板将 :owner-options 改为 effectiveOwnerOptions。TaskDetailView.spec.ts 新增用例 '当前用户是负责人且 owner-options 请求失败时显示当前用户姓名'，断言 wrapper.text() 包含 '测试用户' 且不包含 '用户 1'。"
    },
    {
      "id": "D2",
      "met": true,
      "evidence": "检查结果中 lint、typecheck、test、build 均通过。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P2",
      "file": "apps/web/src/views/TaskDetailView.vue",
      "issue": "effectiveOwnerOptions 中追加的当前用户对象 orgUnitName 固定为 null、roles 固定为空数组，若 TaskDetailProps 依赖这些字段展示组织/角色信息，当前用户作为负责人时这些信息会缺失。",
      "fix": "若 sessionStore.user 或已有接口能提供 orgUnitName/roles，可考虑填充真实值；否则保持现状并在后续任务中补充。"
    }
  ]
}