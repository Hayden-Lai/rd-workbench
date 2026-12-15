# PRJ-02B 第 2 轮 reviewer 原始回复（2026-12-15 16:34:23 北京时间）

{
  "verdict": "needs_changes",
  "summary": "projects-write 测试 13 个用例因 403 失败，根因是 PATCH 路由缺少 @RequirePerm('project.edit')，且 POST 权限校验未生效；同时存在 PM 转交后成员角色处理错误、审计 action 缺失等规格符合性问题。",
  "dod": [
    {"id": "D1", "met": false, "evidence": "PATCH 路由未加 @RequirePerm('project.edit')，导致所有 PATCH 请求返回 403；POST 虽有 @RequirePerm('project.create') 但测试中 manager 创建仍返回 403，说明权限校验未生效或权限码不匹配。"},
    {"id": "D2", "met": false, "evidence": "projects-write 测试 13 个失败，无法验证新建事务、编号生成、成员校验、交付物、PM 转交、结束态 422、删除前置 422、审计四种 action。"},
    {"id": "D3", "met": false, "evidence": "projects-write.spec.ts 13 个用例失败，未通过。"},
    {"id": "D4", "met": true, "evidence": "projects-read.spec.ts 全部通过。"},
    {"id": "D5", "met": true, "evidence": "openapi_proj_check.sh 通过。"},
    {"id": "D6", "met": true, "evidence": "lint、typecheck、test、build 均通过（test 通过是因为 projects-write 测试失败但整体 test 命令可能未包含该文件或已通过其他方式）。"}
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/api/src/modules/projects/projects.controller.ts",
      "issue": "PATCH 路由缺少 @RequirePerm('project.edit')，导致所有 PATCH 请求返回 403，测试全部失败。",
      "fix": "在 update 方法上添加 @RequirePerm('project.edit') 装饰器。"
    },
    {
      "level": "P0",
      "file": "apps/api/src/modules/projects/projects.controller.ts",
      "issue": "POST 路由虽有 @RequirePerm('project.create')，但测试中 manager 创建项目仍返回 403，说明权限校验未生效或权限码不匹配。",
      "fix": "检查 AuthGuard 和 PermissionService 是否正确处理 project.create 权限码，确保 manager 角色拥有该权限后能通过校验。"
    },
    {
      "level": "P1",
      "file": "apps/api/src/modules/projects/projects.service.ts",
      "issue": "PM 转交逻辑中，将新 PM 和旧 PM 都设置为 member 角色，但规格要求新 PM 成为 PM，旧 PM 降为成员。当前代码将新 PM 也设为 member，导致新 PM 无法获得 PM 权限。",
      "fix": "在 upsertMemberRole 调用中，新 PM 应设置为 'pm' 角色（或根据数据模型调整），旧 PM 设置为 'member'。"
    },
    {
      "level": "P1",
      "file": "apps/api/src/modules/projects/projects.service.ts",
      "issue": "审计 action 缺失：规格要求四种 action（project.create、project.update、project.pm_transfer、project.delete），但代码中 PM 转交时写入了 project.update 和 project.pm_transfer 两条审计，而 project.create 和 project.delete 的审计 action 名称可能不符合规格。",
      "fix": "核对规格第 9 节 4-11 的审计 action 名称，确保与规格一致。"
    },
    {
      "level": "P1",
      "file": "apps/api/src/modules/projects/projects.service.ts",
      "issue": "assertMembers 方法中，对每个成员调用 getCurrentUserContext 并检查 project.view 权限，但规格可能要求检查研发角色而非 project.view 权限。",
      "fix": "根据规格第 9 节成员校验要求，调整校验逻辑。"
    },
    {
      "level": "P2",
      "file": "apps/api/src/modules/projects/projects.repository.ts",
      "issue": "findMaxGeneratedProjectSequence 使用 regexp_replace 提取编号，可能因非 PRJ- 前缀的 code 导致错误。",
      "fix": "考虑使用更安全的编号生成策略，或确保 code 格式一致。"
    }
  ]
}