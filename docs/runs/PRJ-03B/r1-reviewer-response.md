# PRJ-03B 第 1 轮 reviewer 原始回复（2026-12-15 19:01:32 北京时间）

{
  "verdict": "needs_changes",
  "summary": "实现基本符合规格，但存在一个 P0 级契约不一致：pause/resume/cancel 的 reason 在契约中为必填，而 DTO 与 service 将其定义为可选，导致无 reason 时返回 422 而非契约要求的 400。",
  "dod": [
    {
      "id": "D1",
      "met": true,
      "evidence": "规格第 9 节 DoD 通过审阅与测试验证，测试覆盖 pause/resume/cancel 的正常、越权、边界路径。"
    },
    {
      "id": "D2",
      "met": true,
      "evidence": "projects-status-b.spec.ts 全部通过，无跳过。"
    },
    {
      "id": "D3",
      "met": true,
      "evidence": "projects-read、projects-write、projects-status-a 均通过。"
    },
    {
      "id": "D4",
      "met": true,
      "evidence": "openapi projects 检查通过，路由与契约一致。"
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
      "file": "apps/api/src/modules/projects/projects.dto.ts",
      "issue": "ProjectStatusReasonSchema 将 reason 定义为可选，但契约中 pause/resume/cancel 的 requestBody 均将 reason 设为 required。无 reason 时 service 返回 422，而契约要求 400。",
      "fix": "将 ProjectStatusReasonSchema 改为 z.object({ reason: z.string().trim().min(2).max(500) })，并移除 service 中 normalizeStatusReason 对 undefined 的 422 处理，改为依赖 DTO 校验返回 400。"
    },
    {
      "level": "P1",
      "file": "apps/api/src/modules/projects/projects.service.ts",
      "issue": "normalizeStatusReason 对 reason 长度校验（<2 或 >500）返回 422，但契约中 reason 的 minLength/maxLength 已由 DTO 校验，service 层重复校验且错误码不一致。",
      "fix": "移除 service 中的长度校验，仅保留 trim 处理；长度校验交由 DTO 完成。"
    },
    {
      "level": "P2",
      "file": "apps/api/src/modules/projects/project-workdays.ts",
      "issue": "parseDate 中 match 数组元素可能为 undefined，虽已判空但写法冗余；可简化。",
      "fix": "使用非空断言或更简洁的解构方式，保持类型安全。"
    }
  ]
}