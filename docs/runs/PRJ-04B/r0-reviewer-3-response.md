# PRJ-04B 第 0 轮 reviewer 原始回复（2026-12-15 20:25:54 北京时间）

{
  "verdict": "needs_changes",
  "summary": "projects-gantt 测试因 period 表 CHECK 约束失败（测试数据插入 status='open' 不合法），导致 11 个用例全部跳过，D2 未满足；需修正测试数据或确认 period 合法状态。",
  "dod": [
    {
      "id": "D1",
      "met": false,
      "evidence": "规格第 9 节 DoD 未提供，无法验证；且 D2 失败导致整体未满足。"
    },
    {
      "id": "D2",
      "met": false,
      "evidence": "apitest.sh 运行 projects-gantt.spec.ts 失败：period_status_check 约束违反，11 个用例全部 skipped。"
    },
    {
      "id": "D3",
      "met": true,
      "evidence": "projects-read、projects-members 检查通过。"
    },
    {
      "id": "D4",
      "met": true,
      "evidence": "openapi projects 检查通过。"
    },
    {
      "id": "D5",
      "met": true,
      "evidence": "lint、typecheck、test、build 均通过。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/api/test/projects-gantt.spec.ts",
      "issue": "insertPeriod 插入 status='open'，但 period 表 CHECK 约束 period_status_check 不允许该值，导致 beforeAll 失败，所有用例 skipped。",
      "fix": "查看 period 表 CHECK 约束定义，将测试数据 status 改为合法值（如 'active' 或 'draft' 等），或确认规格要求的 period 状态并同步修正。"
    }
  ]
}