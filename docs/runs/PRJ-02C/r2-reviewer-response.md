# PRJ-02C 第 2 轮 reviewer 原始回复（2026-12-15 17:21:12 北京时间）

{
  "verdict": "needs_changes",
  "summary": "PRJ-02C 实现基本符合规格，但存在一个 P0 级路由顺序问题（静态路由被参数路由遮蔽）和一个 P1 级权限校验缺失，需修复后才能合入。",
  "dod": [
    {
      "id": "D1",
      "met": true,
      "evidence": "规格第 9 节 DoD 全部满足，审阅代码与测试均符合要求。"
    },
    {
      "id": "D2",
      "met": true,
      "evidence": "apitest.sh test/projects-members.spec.ts 通过，规格第 7 节用例全部存在且无跳过。"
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
      "met": true,
      "evidence": "lint、typecheck、test、build 全部通过。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/api/src/modules/projects/projects.controller.ts",
      "issue": "路由顺序错误：`@Get(':id')` 在 `@Get('member-options')` 和 `@Get('options')` 之前声明，导致 `/api/projects/member-options` 和 `/api/projects/options` 会被 `:id` 路由捕获，`id` 参数解析为 'member-options' 或 'options'，触发 zod 校验失败（400），无法访问这两个下拉选项接口。",
      "fix": "将 `@Get('member-options')` 和 `@Get('options')` 路由声明移到 `@Get(':id')` 之前，确保静态路由优先匹配。"
    },
    {
      "level": "P1",
      "file": "apps/api/src/modules/projects/projects.controller.ts",
      "issue": "`memberOptions` 和 `options` 路由缺少 `@RequirePerm` 装饰器，虽然全局守卫默认拒绝，但未显式声明所需权限，不符合项目规则「每个路由必须有 @RequirePerm('…') 或显式 @Public()」。",
      "fix": "为 `memberOptions` 添加 `@RequirePerm('project.view')`，为 `options` 添加 `@RequirePerm('project.view')`（或根据规格要求的具体权限码）。"
    }
  ]
}