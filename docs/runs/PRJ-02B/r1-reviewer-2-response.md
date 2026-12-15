# PRJ-02B 第 1 轮 reviewer 原始回复（2026-12-15 16:58:29 北京时间）

{
  "verdict": "needs_changes",
  "summary": "功能与测试基本符合规格，但 lint 存在 3 个 error（未使用变量），D6 未满足，需修复后重新验证。",
  "dod": [
    {
      "id": "D1",
      "met": true,
      "evidence": "controller 中 POST 有 @RequirePerm('project.create')，DELETE 有 @RequirePerm('project.delete')，PATCH 无方法级装饰器但 service 内按 can_manage 判定，符合规格第 9 节 1-2。"
    },
    {
      "id": "D2",
      "met": true,
      "evidence": "projects-write.spec.ts 覆盖新建事务、编号生成、成员校验、交付物、PM 转交、结束态 422、删除前置 422、审计四种 action。"
    },
    {
      "id": "D3",
      "met": true,
      "evidence": "apitest.sh test/projects-write.spec.ts 通过，无跳过。"
    },
    {
      "id": "D4",
      "met": true,
      "evidence": "apitest.sh test/projects-read.spec.ts 通过。"
    },
    {
      "id": "D5",
      "met": true,
      "evidence": "openapi_proj_check.sh 通过。"
    },
    {
      "id": "D6",
      "met": false,
      "evidence": "pnpm lint 失败：projects.service.ts:254 lastError 未使用；projects-write.spec.ts:15 bossId、:17 groupLeaderId 未使用。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/api/src/modules/projects/projects.service.ts",
      "issue": "第 254 行 lastError 变量被赋值但从未使用，导致 lint error，D6 未满足。",
      "fix": "删除 lastError 变量声明及赋值，或改为在重试耗尽后抛出包含 lastError 信息的错误。"
    },
    {
      "level": "P0",
      "file": "apps/api/test/projects-write.spec.ts",
      "issue": "第 15 行 bossId、第 17 行 groupLeaderId 被赋值但从未使用，导致 lint error，D6 未满足。",
      "fix": "删除这两个未使用的变量声明及赋值。"
    }
  ]
}