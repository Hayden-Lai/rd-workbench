# PRJ-04B 第 1 轮 reviewer 原始回复（2026-12-15 19:40:52 北京时间）

{
  "verdict": "needs_changes",
  "summary": "实现基本符合规格，但 projects-gantt 测试全部跳过（11 skipped），根因是测试文件引用了 test/helpers 中不存在的 resetDb 导出，导致 D2/D5 检查失败，必须修复。",
  "dod": [
    {
      "id": "D1",
      "met": false,
      "evidence": "规格第 9 节 DoD 依赖 D2 测试通过，当前测试全部跳过，无法验证。"
    },
    {
      "id": "D2",
      "met": false,
      "evidence": "apitest.sh 输出：Tests 11 skipped (11)，测试文件失败。"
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
      "met": false,
      "evidence": "lint/typecheck/test/build 显示通过，但 projects-gantt 专项测试失败（11 skipped），D5 的 test 检查实际未全绿。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/api/test/projects-gantt.spec.ts",
      "issue": "测试文件从 './helpers/test-db' 导入 resetDb，但该 helper 未导出此符号，导致整个 describe 块执行失败，11 个用例全部跳过。",
      "fix": "检查 test/helpers/test-db.ts 实际导出的函数名（可能是 resetDatabase 或其他），改用正确导出；若 helper 确实没有重置函数，在测试文件内自行实现最小重置逻辑（如 TRUNCATE 相关表），不得修改只读的 test/helpers。"
    }
  ]
}