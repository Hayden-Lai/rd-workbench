# PRJ-04A 第 1 轮 reviewer 原始回复（2026-12-15 19:21:49 北京时间）

{
  "verdict": "needs_changes",
  "summary": "实现基本符合规格，但专项测试「普通成员给自己建 → 201」失败（实际 403），根因是权限判定把普通成员给自己建任务误判为无权限，必须修复。",
  "dod": [
    {"id": "D1", "met": false, "evidence": "规格第 9 节 DoD 依赖 D2 专项测试，D2 失败导致 D1 无法确认全部满足。"},
    {"id": "D2", "met": false, "evidence": "apitest.sh 输出：1 failed | 10 passed；「普通成员给自己建 → 201」期望 201 实际 403。"},
    {"id": "D3", "met": true, "evidence": "projects-read 检查通过，已有项目测试未受影响。"},
    {"id": "D4", "met": true, "evidence": "openapi_proj_check.sh 通过，projects 路由与契约一致。"},
    {"id": "D5", "met": true, "evidence": "lint/typecheck/test/build 四项检查均通过。"}
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/api/src/modules/tasks/crud/tasks-crud.service.ts",
      "issue": "assertProjectLinkValid 中 canManage 判定为 actor.id === input.ownerId || project.pm_id === actor.id || permissions.includes('*') || permissions.includes('project.edit')。普通成员（engineer 角色，data_scope=self）给自己建任务时 actor.id === ownerId 应成立，但实际返回 403。根因是 actorPermissions 调用 permissionService.getCurrentUserContext(actorId) 后取 context.permissions，而测试中 engineer 角色只授予了 task.create，未授予 project.edit；但 canManage 的第一个条件 actor.id === input.ownerId 本应短路为 true。需要确认 actor.id 与 input.ownerId 的类型/值是否一致，或权限上下文返回的 permissions 是否为空导致后续逻辑异常。",
      "fix": "在 assertProjectLinkValid 中，先判断 actor.id === input.ownerId 时直接放行（普通成员给自己建任务无需 project.edit），再判断 PM 或 project.edit 权限。同时确认 actor.id 与 input.ownerId 均为 number 且值一致。"
    }
  ]
}