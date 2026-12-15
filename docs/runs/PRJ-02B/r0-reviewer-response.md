# PRJ-02B 第 0 轮 reviewer 原始回复（2026-12-15 16:20:39 北京时间）

{
  "verdict": "needs_changes",
  "summary": "projects-write 测试 13 个用例全部因 403 失败，根因是 PATCH 路由缺少 @RequirePerm('project.edit') 且 POST 权限校验未生效；同时 lint 报未使用变量 bossId，typecheck/test/build 因 api-types.gen.ts 生成物错误失败。",
  "dod": [
    {
      "id": "D1",
      "met": false,
      "evidence": "PATCH 路由未加 @RequirePerm('project.edit')，导致 PM 等有权限用户返回 403；POST 虽有 @RequirePerm('project.create') 但测试中 manager 仍 403，需排查权限解析。"
    },
    {
      "id": "D2",
      "met": false,
      "evidence": "projects-write 测试 13 个失败，无法验证新建事务、编号生成、成员校验、交付物、PM 转交、结束态 422、删除前置 422、审计四种 action。"
    },
    {
      "id": "D3",
      "met": false,
      "evidence": "projects-write.spec.ts 13 个用例失败，未通过。"
    },
    {
      "id": "D4",
      "met": true,
      "evidence": "projects-read.spec.ts 检查通过。"
    },
    {
      "id": "D5",
      "met": true,
      "evidence": "openapi projects 检查通过。"
    },
    {
      "id": "D6",
      "met": false,
      "evidence": "lint 失败（未使用变量 bossId），typecheck/test/build 均因 api-types.gen.ts 生成物错误失败。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/api/src/modules/projects/projects.controller.ts",
      "issue": "PATCH 路由缺少 @RequirePerm('project.edit')，导致有 project.edit 权限的 PM 返回 403，13 个测试失败。",
      "fix": "在 update 方法上添加 @RequirePerm('project.edit')。"
    },
    {
      "level": "P0",
      "file": "apps/api/src/modules/projects/projects.controller.ts",
      "issue": "POST 路由虽有 @RequirePerm('project.create')，但测试中 manager 仍返回 403，需排查权限解析或装饰器元数据是否生效。",
      "fix": "检查 RequirePerm 装饰器与 AuthGuard 的权限解析逻辑，确保 manager 角色授予的 project.create 权限被正确识别。"
    },
    {
      "level": "P0",
      "file": "apps/api/test/projects-write.spec.ts",
      "issue": "测试中声明了 bossId 变量但未使用，导致 lint 失败。",
      "fix": "删除未使用的 bossId 变量声明。"
    },
    {
      "level": "P0",
      "file": "packages/shared/src/api-types.gen.ts",
      "issue": "api-types.gen.ts 生成物存在类型错误（Property 'schema' does not exist），导致 typecheck/test/build 失败。",
      "fix": "重新运行 openapi 生成脚本，确保生成物与当前契约一致；若生成物由流水线自动生成，需检查生成脚本或契约定义。"
    },
    {
      "level": "P1",
      "file": "apps/api/src/modules/projects/projects.service.ts",
      "issue": "assertMembers 中错误消息统一为 '成员只能是研发角色，销售不能加入项目'，但实际校验包括用户不存在、非活跃、无 project.view 权限等多种情况，消息不准确。",
      "fix": "根据具体失败原因返回不同的错误消息，或使用更通用的消息如 '成员校验失败'。"
    },
    {
      "level": "P1",
      "file": "apps/api/src/modules/projects/projects.service.ts",
      "issue": "persistWithRetry 中编号生成逻辑在并发下可能产生重复编号，且重试次数固定为 3，可能不够。",
      "fix": "考虑使用数据库序列或唯一约束冲突重试机制，确保编号唯一性。"
    },
    {
      "level": "P2",
      "file": "apps/api/src/modules/projects/projects.service.ts",
      "issue": "auditBase 方法定义了但未使用，属于死代码。",
      "fix": "删除未使用的 auditBase 方法。"
    }
  ]
}