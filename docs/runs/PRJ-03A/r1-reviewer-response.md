# PRJ-03A 第 1 轮 reviewer 原始回复（2026-12-15 18:37:05 北京时间）

{
  "verdict": "needs_changes",
  "summary": "四项检查中 typecheck/test/build 因 api-types.gen.ts 类型错误失败，projects-status-a 有 1 个用例失败（reopen 不带 reason 期望 422 实际 400），D5 与 D2 未满足。",
  "dod": [
    {"id": "D1", "met": false, "evidence": "无法验证规格第 9 节 DoD，因四项检查未通过且测试失败。"},
    {"id": "D2", "met": false, "evidence": "projects-status-a 测试 1 个用例失败：completed 项目 reopen 不带 reason 期望 422 实际 400。"},
    {"id": "D3", "met": true, "evidence": "projects-read、projects-write、projects-members 检查均通过。"},
    {"id": "D4", "met": true, "evidence": "openapi projects 检查通过。"},
    {"id": "D5", "met": false, "evidence": "typecheck/test/build 均失败，根因是 api-types.gen.ts 类型错误。"}
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "docs/api/paths/projects.yaml",
      "issue": "reopen 接口的 requestBody 未标记 required: true，导致生成的 api-types.gen.ts 中 reopenProject 的 body 类型为可选，而测试期望不带 reason 时返回 422。当前实现中 controller 的 @Body 使用 ZodValidationPipe，当 body 缺失时 zod 校验失败返回 400，与测试期望的 422 不符。",
      "fix": "在 /projects/{id}/reopen 的 requestBody 中添加 required: true，并确保 ProjectReopenBodySchema 中 reason 为必填（z.string().trim().min(2).max(500)），使缺失 body 时返回 422 而非 400。同时检查 complete 接口的 requestBody 是否也需要 required: true（当前已标记 required: true，但 reason 为 optional，需确认规格）。"
    },
    {
      "level": "P0",
      "file": "packages/shared/src/api-types.gen.ts",
      "issue": "typecheck/test/build 失败，错误为 api-types.gen.ts 第 7687、7731 行 Property 'schema' does not exist。该文件是自动生成物，但当前生成结果与代码不匹配，导致所有依赖 shared 的构建失败。",
      "fix": "重新运行 openapi-merge 和 openapi-typescript 生成 api-types.gen.ts，确保生成的类型与当前 OpenAPI 契约一致。检查 projects.yaml 中新增的 complete/reopen/status-logs 路径定义是否正确，特别是 requestBody 的 required 和 schema 引用。"
    },
    {
      "level": "P1",
      "file": "apps/api/src/modules/projects/projects.service.ts",
      "issue": "normalizeCompleteReason 中 reason 为 undefined 时返回默认值 '项目完成'，但规格可能要求 complete 的 reason 也为必填。当前测试未覆盖 complete 不带 reason 的场景，需确认规格第 10 节修正。",
      "fix": "对照 docs/specs/PRJ-03A.md 第 10 节确认 complete 的 reason 是否必填。若必填，则 normalizeCompleteReason 应改为与 normalizeReopenReason 一致，缺失时抛出 RULE_REASON_REQUIRED 422。"
    },
    {
      "level": "P1",
      "file": "apps/api/src/modules/projects/projects.controller.ts",
      "issue": "新增的 complete/reopen/status-logs 路由未显式添加 @RequirePerm 装饰器，依赖类级 @RequirePerm('project.view')。但 complete/reopen 是写操作，可能需要更严格的权限（如 project.edit）。需确认规格第 10 节修正的权限口径。",
      "fix": "对照规格确认 complete/reopen 的权限要求。若需要 project.edit，则在方法上添加 @RequirePerm('project.edit')；若规格明确只用 project.view + service 内 can_manage 判定，则保持现状。"
    },
    {
      "level": "P2",
      "file": "apps/api/src/modules/projects/projects.repository.ts",
      "issue": "UPDATE_PROJECT_STATUS_SQL 未检查影响行数，若项目在事务中被并发修改或删除，可能静默失败。",
      "fix": "在 updateProjectStatus 中检查 result.rowCount，若为 0 则抛出 CONFLICT_VERSION 或 NOT_FOUND。"
    },
    {
      "level": "P2",
      "file": "apps/api/src/modules/projects/projects.service.ts",
      "issue": "complete 和 reopen 方法中，事务内先 findProjectForWrite 再 updateProjectStatus，但未使用 SELECT ... FOR UPDATE 锁定行，存在并发竞态。",
      "fix": "在 findProjectForWrite 中使用 SELECT ... FOR UPDATE 锁定项目行，确保并发安全。"
    }
  ]
}