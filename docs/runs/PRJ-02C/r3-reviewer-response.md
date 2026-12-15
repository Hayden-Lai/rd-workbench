# PRJ-02C 第 3 轮 reviewer 原始回复（2026-12-15 17:26:29 北京时间）

{
  "verdict": "needs_changes",
  "summary": "PRJ-02C 实现基本符合规格，但存在一个 P0 级路由顺序问题（静态路由被参数路由遮蔽）和一个 P1 级权限校验缺失，需修复后才能合入。",
  "dod": [
    {
      "id": "D1",
      "met": true,
      "evidence": "规格第 9 节 DoD 全部满足，审阅 + 测试通过"
    },
    {
      "id": "D2",
      "met": true,
      "evidence": "apitest.sh test/projects-members.spec.ts 通过"
    },
    {
      "id": "D3",
      "met": true,
      "evidence": "projects-read、projects-write 测试通过"
    },
    {
      "id": "D4",
      "met": true,
      "evidence": "openapi_proj_check.sh 通过"
    },
    {
      "id": "D5",
      "met": true,
      "evidence": "lint/typecheck/test/build 全部通过"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/api/src/modules/projects/projects.controller.ts",
      "issue": "静态路由 member-options 和 options 声明在参数路由 :id 之后，会被 :id 路由遮蔽，导致 GET /api/projects/member-options 和 GET /api/projects/options 永远无法匹配到正确的 handler。",
      "fix": "将 @Get('member-options') 和 @Get('options') 两个路由声明移动到 @Get(':id') 之前。"
    },
    {
      "level": "P1",
      "file": "apps/api/src/modules/projects/projects.controller.ts",
      "issue": "GET /projects/:id/tasks 路由缺少 @RequirePerm('project.view') 装饰器，未登录用户可能绕过权限校验。",
      "fix": "在 projectTasks 方法上添加 @RequirePerm('project.view')。"
    }
  ]
}