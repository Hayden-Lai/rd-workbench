# PRJ-02A 第 0 轮 reviewer 原始回复（2026-12-15 16:04:39 北京时间）

{
  "verdict": "needs_changes",
  "summary": "核心功能与测试通过，但 lint 存在 4 个 error（未使用变量），违反 D6，必须修复后才能合入。",
  "dod": [
    {
      "id": "D1",
      "met": true,
      "evidence": "projects 模块包含 controller/service/repository/dto/module/project-access 共 6 个文件，app.module.ts 已注册 ProjectsModule，controller 类级 @RequirePerm('project.view') 存在。"
    },
    {
      "id": "D2",
      "met": true,
      "evidence": "resolveProjectAccess 按规格 6.2 顺序判定（软删→全局管理→PM→成员→数据范围），列表过滤在 repository.list 的 SQL WHERE 中完成（memberOrPmClause + inScopeIds + status + keyword）。"
    },
    {
      "id": "D3",
      "met": true,
      "evidence": "测试中两个进度算例断言 progress 分别为 83 和 71，projects read 测试通过。"
    },
    {
      "id": "D4",
      "met": true,
      "evidence": "apitest.sh 检查通过，测试文件无 skip/only/todo，规格第 7 节用例均已覆盖。"
    },
    {
      "id": "D5",
      "met": true,
      "evidence": "openapi_proj_check.sh 通过，projects 路由与契约一致。"
    },
    {
      "id": "D6",
      "met": false,
      "evidence": "lint 失败：4 个 error（DIRECT_GROUP_USER_IDS_SQL、TEAM_USER_IDS_SQL、_deletedAt、_memberRole 未使用），违反 D6。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/api/src/modules/projects/projects.repository.ts",
      "issue": "DIRECT_GROUP_USER_IDS_SQL 和 TEAM_USER_IDS_SQL 两个常量被赋值但从未使用，导致 lint error，D6 不通过。",
      "fix": "删除这两个未使用的 SQL 常量（第 4-7 行、第 24-27 行），或如果后续任务需要则移除并说明。"
    },
    {
      "level": "P0",
      "file": "apps/api/src/modules/projects/projects.service.ts",
      "issue": "解构赋值 _deletedAt 和 _memberRole 被标记为未使用，导致 lint error，D6 不通过。",
      "fix": "改用 omit 方式或直接删除这两个解构变量，例如：const { deleted_at, member_role, ...summary } = base; 并在返回时排除这两个字段。"
    },
    {
      "level": "P2",
      "file": "apps/api/src/modules/projects/projects.repository.ts",
      "issue": "GROUP_SCOPE_PROJECT_IDS_SQL 与 TEAM_SCOPE_PROJECT_IDS_SQL 存在大量重复 SQL，可读性一般。",
      "fix": "可考虑提取公共 CTE 或使用参数化模板，但非阻塞，可延后。"
    },
    {
      "level": "P2",
      "file": "apps/api/src/modules/projects/projects.service.ts",
      "issue": "getAccess 方法在当前任务中未被使用，属于为后续任务预留的代码。",
      "fix": "如果后续任务确实需要，保留；否则可移除避免死代码。"
    }
  ]
}