# PRJ-03A 第 0 轮 reviewer 原始回复（2026-12-15 18:32:37 北京时间）

{
  "verdict": "needs_changes",
  "summary": "四项检查全部失败：lint 有未使用变量、typecheck/test/build 因 api-types.gen.ts 类型错误失败、projects-status-a 测试有 1 个用例失败（reopen 不带 reason 期望 422 实际 400）。",
  "dod": [
    {
      "id": "D1",
      "met": false,
      "evidence": "无法验证规格第 9 节 DoD 是否全部满足，因为测试未全部通过。"
    },
    {
      "id": "D2",
      "met": false,
      "evidence": "projects-status-a 测试 11 个用例中 1 个失败：completed 项目 reopen 不带 reason 期望 422 实际 400。"
    },
    {
      "id": "D3",
      "met": true,
      "evidence": "projects-read、projects-write、projects-members 测试均通过。"
    },
    {
      "id": "D4",
      "met": true,
      "evidence": "openapi projects 检查通过。"
    },
    {
      "id": "D5",
      "met": false,
      "evidence": "lint 失败（2 个 error：bossId、managerId 未使用）；typecheck/test/build 均因 api-types.gen.ts 类型错误失败。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/api/test/projects-status-a.spec.ts",
      "issue": "测试用例「completed 项目 reopen 不带 reason 返回 422」失败：实际返回 400，期望 422。原因是 DTO 中 ProjectReopenBodySchema 的 reason 是 optional，未传 reason 时 zod 校验通过，service 中 normalizeReopenReason 抛出 AppError('RULE_REASON_REQUIRED')，但该错误码默认映射为 400 而非 422。",
      "fix": "在 normalizeReopenReason 抛出 AppError 时显式传入 httpStatus 422，或在 AppError 构造中指定 httpStatus: 422。同时检查 RULE_REASON_REQUIRED 错误码在契约中的默认状态码，若契约要求 422，则需在 service 中显式指定。"
    },
    {
      "level": "P0",
      "file": "apps/api/test/projects-status-a.spec.ts",
      "issue": "lint 报错：bossId 和 managerId 被赋值但从未使用（第 15、16 行）。",
      "fix": "删除未使用的变量声明，或在实际测试中使用它们。"
    },
    {
      "level": "P0",
      "file": "packages/shared/src/api-types.gen.ts",
      "issue": "typecheck/test/build 失败：api-types.gen.ts 第 7687、7731 行报错 Property 'schema' does not exist。该文件是流水线自动生成物，但当前生成结果与代码不匹配，导致所有依赖 shared 的检查失败。",
      "fix": "重新运行 openapi 合并与类型生成脚本（node scripts/openapi-merge.mjs 及 openapi-typescript 生成），确保 api-types.gen.ts 与 docs/api/paths/projects.yaml 一致。注意：该文件不在允许写入范围内，需由流水线重新生成。"
    },
    {
      "level": "P1",
      "file": "apps/api/src/modules/projects/projects.service.ts",
      "issue": "complete 方法中 reason 为 optional，但契约中 complete 的 requestBody 未将 reason 设为 required，而 reopen 的契约中 reason 是 required。DTO 中两个 schema 都将 reason 设为 optional，导致契约与 DTO 不一致。",
      "fix": "根据契约调整 DTO：ProjectReopenBodySchema 的 reason 应为 required（z.string().trim().min(2).max(500)），ProjectCompleteBodySchema 的 reason 可保持 optional。同时确保 service 中 normalizeReopenReason 对缺失 reason 的处理与契约一致（返回 422）。"
    },
    {
      "level": "P1",
      "file": "apps/api/src/modules/projects/projects.service.ts",
      "issue": "complete 和 reopen 方法中，权限检查使用 getAccess 返回的 can_manage，但控制器类级 @RequirePerm('project.view') 已对所有方法生效。对于 complete/reopen 这类写操作，是否需要更严格的权限（如 project.edit）需与规格确认。当前实现仅依赖 can_manage，可能允许仅有 project.view 权限的用户执行状态变更。",
      "fix": "对照规格第 10 节确认 complete/reopen 的权限要求。若规格要求 project.edit 或更高权限，需在控制器方法上添加 @RequirePerm('project.edit') 或在 service 中检查相应权限。"
    },
    {
      "level": "P2",
      "file": "apps/api/src/modules/projects/projects.repository.ts",
      "issue": "UPDATE_PROJECT_STATUS_SQL 未检查影响行数，若项目在事务中被并发删除或状态已变更，可能静默失败。",
      "fix": "在 updateProjectStatus 中检查 result.rowCount，若为 0 则抛出 CONFLICT_VERSION 或 RULE_TASK_STATE_INVALID。"
    },
    {
      "level": "P2",
      "file": "apps/api/src/modules/projects/projects.service.ts",
      "issue": "complete 方法中 countNonCancelledTasks 和 countUnacceptedTasks 分别查询，可合并为一次查询以减少数据库往返。",
      "fix": "可考虑合并查询，但非必须，可延后优化。"
    }
  ]
}