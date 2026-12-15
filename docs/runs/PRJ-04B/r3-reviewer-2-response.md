# PRJ-04B 第 3 轮 reviewer 原始回复（2026-12-15 20:14:28 北京时间）

{
  "verdict": "needs_changes",
  "summary": "projects-gantt 测试 9 个失败，根因是权限装饰器缺失导致所有请求返回 403；实现代码基本符合规格，但必须修复权限与测试失败。",
  "dod": [
    {
      "id": "D1",
      "met": false,
      "evidence": "规格第 9 节 DoD 未验证，且 projects-gantt 测试失败，无法确认全部满足。"
    },
    {
      "id": "D2",
      "met": false,
      "evidence": "projects-gantt 测试 9 个失败（11 个用例中仅 2 个通过），不满足全部通过。"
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
      "met": true,
      "evidence": "lint、typecheck、test、build 均通过。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/api/src/modules/projects/projects.controller.ts",
      "issue": "新增的 gantt 与 setPredecessor 路由未添加 @RequirePerm 装饰器，导致所有请求返回 403，projects-gantt 测试 9 个失败。",
      "fix": "在 gantt 方法上添加 @RequirePerm('project.view')，在 setPredecessor 方法上添加 @RequirePerm('project.edit')（或按规格第 10 节修正的权限码）。"
    },
    {
      "level": "P1",
      "file": "apps/api/src/modules/projects/projects.service.ts",
      "issue": "setTaskPredecessor 中 project_status 检查使用 'active'，但规格可能要求 'active' 或 'paused' 等状态；需确认规格第 10 节修正。",
      "fix": "对照规格第 10 节修正，确认允许的项目状态集合。"
    },
    {
      "level": "P2",
      "file": "apps/api/src/modules/projects/projects.repository.ts",
      "issue": "FIND_PREDECESSOR_CYCLE_SQL 中递归 CTE 的深度限制为 60，可能不足以覆盖大型项目。",
      "fix": "可考虑移除深度限制或增大限制，但需评估性能影响。"
    }
  ]
}