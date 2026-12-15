# PRJ-02B 第 3 轮 reviewer 原始回复（2026-12-15 16:39:02 北京时间）

{
  "verdict": "needs_changes",
  "summary": "typecheck/build 失败（projects.service.ts:224 类型错误），D6 未满足；其余检查通过。需修复该类型错误后重新验证。",
  "dod": [
    {"id": "D1", "met": true, "evidence": "controller 中 POST/PATCH/DELETE 路由已添加，POST 有 @RequirePerm('project.create')，DELETE 有 @RequirePerm('project.delete')，PATCH 依赖 service 内 can_manage 校验；openapi_proj_check 通过"},
    {"id": "D2", "met": true, "evidence": "projects-write 测试通过，覆盖新建事务、编号生成、成员校验、交付物、PM 转交、结束态 422、删除前置 422、审计 action"},
    {"id": "D3", "met": true, "evidence": "projects write 测试通过，无跳过"},
    {"id": "D4", "met": true, "evidence": "projects read 测试通过"},
    {"id": "D5", "met": true, "evidence": "openapi projects 检查通过"},
    {"id": "D6", "met": false, "evidence": "typecheck 与 build 失败：projects.service.ts(224,35) Type 'number | undefined' is not assignable to type 'number'"}
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/api/src/modules/projects/projects.service.ts",
      "issue": "第 224 行 dto.pm_id! 在 pmChanged 为 true 时理论上已定义，但 TypeScript 无法收窄，导致 typecheck/build 失败。",
      "fix": "在 pmChanged 分支内使用局部变量保存 dto.pm_id（如 const newPmId = dto.pm_id; 并在 pmChanged 判断后使用 newPmId），或改用非空断言前先显式检查并赋值给 number 类型变量。"
    }
  ]
}