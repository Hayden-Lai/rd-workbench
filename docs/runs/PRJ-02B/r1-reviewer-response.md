# PRJ-02B 第 1 轮 reviewer 原始回复（2026-12-15 16:26:44 北京时间）

{
  "verdict": "needs_changes",
  "summary": "typecheck/build 失败（projects.service.ts 两处 number|undefined 类型错误），D6 未满足；其余检查通过。",
  "dod": [
    {"id": "D1", "met": true, "evidence": "controller 中 POST 有 @RequirePerm('project.create')，DELETE 有 @RequirePerm('project.delete')，PATCH 无装饰器但 service 内通过 getAccess 校验 can_manage；需确认规格第 9 节是否要求 PATCH 方法级权限，当前实现依赖数据范围+can_manage。"},
    {"id": "D2", "met": true, "evidence": "projects-write.spec.ts 覆盖新建事务、编号生成、成员校验、交付物、PM 转交、结束态 422、删除前置 422、审计 action；测试通过。"},
    {"id": "D3", "met": true, "evidence": "apitest.sh test/projects-write.spec.ts 通过。"},
    {"id": "D4", "met": true, "evidence": "apitest.sh test/projects-read.spec.ts 通过。"},
    {"id": "D5", "met": true, "evidence": "openapi_proj_check.sh 通过。"},
    {"id": "D6", "met": false, "evidence": "typecheck 与 build 失败：projects.service.ts(224,35) 和 (264,55) 类型错误。"}
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/api/src/modules/projects/projects.service.ts",
      "issue": "第 224 行将 number|undefined 赋给 number，第 264 行将 number|undefined 传给期望 number 的参数，导致 typecheck/build 失败。",
      "fix": "在 pmChanged 分支内对 dto.pm_id 做非空断言或先收窄类型（如 const newPmId = dto.pm_id; if (newPmId === undefined) throw ...），确保传给 upsertMemberRole 和 audit 的 pm_id 为 number。"
    },
    {
      "level": "P1",
      "file": "apps/api/src/modules/projects/projects.controller.ts",
      "issue": "PATCH 路由缺少 @RequirePerm('project.edit')，依赖 service 内 can_manage 判断；若规格第 9 节要求方法级权限，则不符合。",
      "fix": "确认规格后，若要求方法级权限，在 PATCH 上添加 @RequirePerm('project.edit')；否则在 service 中保留 can_manage 校验并确保与规格一致。"
    }
  ]
}