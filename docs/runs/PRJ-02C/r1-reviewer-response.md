# PRJ-02C 第 1 轮 reviewer 原始回复（2026-12-15 17:18:34 北京时间）

{
  "verdict": "needs_changes",
  "summary": "功能与测试基本符合规格，但 lint 与 typecheck 失败（D5 未满足），需修复未使用变量与可能 undefined 的访问。",
  "dod": [
    {
      "id": "D1",
      "met": true,
      "evidence": "规格第 9 节 DoD 对应的成员管理、下拉选项、项目任务列表接口均已实现，测试覆盖正常/越权/边界路径。"
    },
    {
      "id": "D2",
      "met": true,
      "evidence": "apitest.sh test/projects-members.spec.ts 通过，无跳过。"
    },
    {
      "id": "D3",
      "met": true,
      "evidence": "projects-read 与 projects-write 测试均通过。"
    },
    {
      "id": "D4",
      "met": true,
      "evidence": "openapi_proj_check.sh 通过，projects 路由与契约一致。"
    },
    {
      "id": "D5",
      "met": false,
      "evidence": "lint 失败：projects-members.spec.ts 第 15 行 bossId 未使用；typecheck 失败：projects-members.spec.ts 第 425、438 行 Object is possibly 'undefined'。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/api/test/projects-members.spec.ts",
      "issue": "第 15 行声明 bossId 但从未使用，导致 lint 报错，D5 未满足。",
      "fix": "删除未使用的 bossId 声明，或在实际测试中使用该变量。"
    },
    {
      "level": "P0",
      "file": "apps/api/test/projects-members.spec.ts",
      "issue": "第 425、438 行访问 body.items[0] 时 TypeScript 严格模式报 Object is possibly 'undefined'，导致 typecheck 失败。",
      "fix": "在访问前判空，例如 const first = body.items[0]; expect(first).toBeDefined(); 再访问 first.fixed_points，或使用非空断言（需确认测试数据保证非空）。"
    }
  ]
}