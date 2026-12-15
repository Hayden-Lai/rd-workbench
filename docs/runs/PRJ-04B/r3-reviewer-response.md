# PRJ-04B 第 3 轮 reviewer 原始回复（2026-12-15 19:50:55 北京时间）

{
  "verdict": "needs_changes",
  "summary": "实现基本符合规格，但 projects-gantt 测试全部跳过（11 skipped），根因是测试文件引用了 test/helpers 中不存在的 resetDb 导出，导致 D2/D5 检查失败，必须修复。",
  "dod": [
    {"id": "D1", "met": false, "evidence": "规格第 9 节 DoD 无法验证，因为专项测试全部跳过，无法证明用例通过。"},
    {"id": "D2", "met": false, "evidence": "projects-gantt 测试 11 skipped，未通过。"},
    {"id": "D3", "met": true, "evidence": "projects-read 与 projects-members 测试通过。"},
    {"id": "D4", "met": true, "evidence": "openapi projects 检查通过。"},
    {"id": "D5", "met": false, "evidence": "lint/typecheck/build 通过，但 test 因 projects-gantt 跳过而失败。"}
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/api/test/projects-gantt.spec.ts",
      "issue": "测试文件引用了 test/helpers 中不存在的 resetDb 导出，导致所有测试被跳过（11 skipped），D2/D5 检查失败。",
      "fix": "移除对 resetDb 的引用，改用 createTestDatabase 返回的 db.pool 进行数据清理（如 truncateGanttData 已实现），或从 test/helpers 中正确导入实际存在的清理函数。"
    }
  ]
}