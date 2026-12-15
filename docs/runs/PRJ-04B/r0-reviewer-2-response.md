# PRJ-04B 第 0 轮 reviewer 原始回复（2026-12-15 19:59:42 北京时间）

{
  "verdict": "needs_changes",
  "summary": "测试文件全部跳过（11 skipped）导致 D2 未满足，且 lint 有 2 个 error（未使用变量）导致 D5 未满足；需修复测试跳过根因与 lint 错误。",
  "dod": [
    {
      "id": "D1",
      "met": false,
      "evidence": "规格第 9 节 DoD 无法验证，因为 projects-gantt.spec.ts 全部 11 个用例被跳过，没有实际执行结果。"
    },
    {
      "id": "D2",
      "met": false,
      "evidence": "apitest.sh 输出：Test Files 1 failed (1)，Tests 11 skipped (11)。所有用例被跳过，未通过。"
    },
    {
      "id": "D3",
      "met": true,
      "evidence": "projects-read 与 projects-members 检查均通过。"
    },
    {
      "id": "D4",
      "met": true,
      "evidence": "openapi projects 检查通过。"
    },
    {
      "id": "D5",
      "met": false,
      "evidence": "lint 失败：projects-gantt.spec.ts 中 'PermissionRow' 未使用、'bossUserId' 赋值未使用，共 2 个 error。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/api/test/projects-gantt.spec.ts",
      "issue": "全部 11 个测试被跳过（Tests 11 skipped），导致 D2 失败。测试文件没有显式 skip/only，跳过通常由 beforeAll 抛错或测试环境未就绪引起，需定位根因。",
      "fix": "运行单个测试文件并查看 beforeAll 报错（如 createTestDatabase/createTestApp/resetDb 失败），修复测试环境或数据准备问题，确保 11 个用例实际执行并通过。"
    },
    {
      "level": "P0",
      "file": "apps/api/test/projects-gantt.spec.ts",
      "issue": "lint error：第 11 行 'PermissionRow' 定义未使用；第 61 行 'bossUserId' 赋值未使用。lint 失败导致 D5 不满足。",
      "fix": "删除未使用的 PermissionRow 接口；删除 bossUserId 变量声明与赋值（或实际使用它）。"
    },
    {
      "level": "P1",
      "file": "apps/api/src/modules/projects/projects.service.ts",
      "issue": "getGantt 中先调用 getAccess 判断 visible，再调用 findDetailBase 重复查询项目，且 findDetailBase 的可见性判断与 getAccess 可能不一致，存在冗余查询与潜在口径不一致。",
      "fix": "确认 getAccess 已覆盖项目可见性后，直接使用 getAccess 结果，避免重复查询；或统一由 findDetailBase 返回可见性，保持单一数据来源。"
    },
    {
      "level": "P2",
      "file": "apps/api/src/modules/projects/projects.service.ts",
      "issue": "setTaskPredecessor 中 findPredecessorChain 的递归 CTE 深度上限 60 是硬编码，未在规格中说明；超深链会误判为无环。",
      "fix": "在规格或注释中说明深度上限依据；若规格未定义，建议与产品确认合理上限或改为无上限递归（需评估性能）。"
    },
    {
      "level": "P2",
      "file": "apps/api/src/modules/projects/projects.repository.ts",
      "issue": "LIST_GANTT_TASKS_SQL 使用 INNER JOIN app_user，若任务 owner 被软删除或 owner_id 为 null 会导致任务缺失；甘特图可能遗漏任务。",
      "fix": "确认 task.owner_id 是否允许 null；若允许，改用 LEFT JOIN 并处理 owner_name 为 null 的情况。"
    }
  ]
}