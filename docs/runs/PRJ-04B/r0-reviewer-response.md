# PRJ-04B 第 0 轮 reviewer 原始回复（2026-12-15 19:38:52 北京时间）

{
  "verdict": "needs_changes",
  "summary": "测试文件引用了未定义的 resetDb，导致 typecheck 与 projects-gantt 测试失败；其余实现基本符合规格，但需修复该引用后才能通过 D2/D5。",
  "dod": [
    {
      "id": "D1",
      "met": false,
      "evidence": "规格第 9 节 DoD 无法验证，因为 projects-gantt 测试因 resetDb 未定义而全部跳过，无法证明用例通过。"
    },
    {
      "id": "D2",
      "met": false,
      "evidence": "projects-gantt 测试失败：ReferenceError: resetDb is not defined，11 个用例全部 skipped。"
    },
    {
      "id": "D3",
      "met": true,
      "evidence": "projects-read 与 projects-members 测试均通过。"
    },
    {
      "id": "D4",
      "met": true,
      "evidence": "openapi projects 检查通过。"
    },
    {
      "id": "D5",
      "met": false,
      "evidence": "typecheck 失败：test/projects-gantt.spec.ts(239,11): error TS2304: Cannot find name 'resetDb'。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/api/test/projects-gantt.spec.ts",
      "issue": "第 239 行调用 resetDb(db.pool)，但该文件未从 test/helpers 导入 resetDb，导致 typecheck 报 TS2304 且运行时 ReferenceError，11 个测试全部跳过。",
      "fix": "在文件顶部从 test/helpers/test-db 导入 resetDb（或按 helpers 实际导出路径导入），例如：import { createTestDatabase, resetDb, type TestDatabase } from './helpers/test-db';"
    }
  ]
}