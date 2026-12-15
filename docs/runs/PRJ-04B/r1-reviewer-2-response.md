# PRJ-04B 第 1 轮 reviewer 原始回复（2026-12-15 20:08:29 北京时间）

{
  "verdict": "needs_changes",
  "summary": "projects-gantt 测试因测试数据插入 permission 表时使用了不存在的 name 列而全部跳过，D2 未满足；实现代码本身基本符合规格，但测试失败根因必须修复。",
  "dod": [
    {
      "id": "D1",
      "met": false,
      "evidence": "规格第 9 节 DoD 依赖 D2 测试通过，当前 projects-gantt 测试全部跳过，无法验证规格用例全部满足。"
    },
    {
      "id": "D2",
      "met": false,
      "evidence": "apitest.sh test/projects-gantt.spec.ts 失败：ERROR: column \"name\" of relation \"permission\" does not exist，Tests 11 skipped (11)。"
    },
    {
      "id": "D3",
      "met": true,
      "evidence": "projects-read、projects-members 检查均通过。"
    },
    {
      "id": "D4",
      "met": true,
      "evidence": "openapi projects 检查通过。"
    },
    {
      "id": "D5",
      "met": true,
      "evidence": "lint、typecheck、test、build 均通过（test 通过是因为 projects-gantt 测试被跳过，未计入失败）。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/api/test/projects-gantt.spec.ts",
      "issue": "ensureBossWildcardPermission 向 permission 表插入 (code, name)，但 permission 表没有 name 列，导致 beforeAll 抛错，全部 11 个测试被跳过，D2 检查失败。",
      "fix": "将 INSERT INTO permission (code, name) VALUES ('*', '全部权限') 改为只插入 code 列（如 INSERT INTO permission (code) VALUES ('*') ON CONFLICT (code) DO NOTHING），或按实际 permission 表结构补充正确列名。"
    }
  ]
}