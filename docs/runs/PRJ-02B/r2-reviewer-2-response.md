# PRJ-02B 第 2 轮 reviewer 原始回复（2026-12-15 17:01:10 北京时间）

{
  "verdict": "approved",
  "summary": "PRJ-02B 三个写接口实现符合规格第 9 节与第 10 节修正，四项检查及 projects write/read、openapi 检查全部通过，无 P0/P1 问题。",
  "dod": [
    {
      "id": "D1",
      "met": true,
      "evidence": "controller 中 POST 带 @RequirePerm('project.create')、DELETE 带 @RequirePerm('project.delete')，PATCH 按规格第 10 节修正仅用控制器级 project.view，service 内按 can_manage 判定；测试覆盖工程师/sales POST 403、成员 PATCH 403、非成员 PATCH 404、无 delete 权限 DELETE 403。"
    },
    {
      "id": "D2",
      "met": true,
      "evidence": "service.create 在 db.tx 内完成编号生成（PRJ-xxx 自动编号 + 显式 code 查重）、成员校验（assertEligibleMembers 校验 active 与 project.view）、交付物规范化、审计 project.create；update 在事务内 FOR UPDATE、结束态 422、PM 转交 upsert 成员并写 project.update/project.pm_transfer 审计；remove 校验未取消任务后软删除并写 project.delete 审计。"
    },
    {
      "id": "D3",
      "met": true,
      "evidence": "projects-write.spec.ts 覆盖规格第 7 节用例（403、自动编号、重复 code 409、sales 成员 400、交付物去空格、PATCH 权限/空 body/deliverables/PM 转交/结束态 422、DELETE 422/204/403），apitest.sh 检查通过。"
    },
    {
      "id": "D4",
      "met": true,
      "evidence": "projects-read.spec.ts 检查通过，PRJ-02A 行为未被改动。"
    },
    {
      "id": "D5",
      "met": true,
      "evidence": "openapi_proj_check.sh 通过，projects.yaml 新增 post/patch/delete 与 Nest 路由一致。"
    },
    {
      "id": "D6",
      "met": true,
      "evidence": "lint、typecheck、test、build 四项检查全部通过。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P2",
      "file": "apps/api/src/modules/projects/projects.service.ts",
      "issue": "自动编号生成采用 SELECT 全部 PRJ-* 后取最大值的方案，并发下依赖唯一约束重试；当前实现可工作，但高并发时可能多次重试。",
      "fix": "可考虑后续用序列或 advisory lock 优化，当前不阻塞合入。"
    },
    {
      "level": "P2",
      "file": "apps/api/src/modules/projects/projects.service.ts",
      "issue": "assertEligibleMembers 对每个成员逐条查询并调用 getCurrentUserContext，成员较多时存在 N+1 查询。",
      "fix": "可批量查询用户状态与权限，进 backlog 优化。"
    }
  ]
}