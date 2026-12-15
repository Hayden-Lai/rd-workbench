# FIX-UI-04 第 0 轮 reviewer 原始回复（2026-12-16 02:49:50 北京时间）

{
  "verdict": "needs_changes",
  "summary": "实现基本符合规格，但 lint 检查失败（未使用的 ContentDemandStatus 导入），必须修复后才能合入。",
  "dod": [
    {
      "id": "D1",
      "met": true,
      "evidence": "CONTENT_STATUS_LABEL 已补齐 15 个小写键；模板改用 contentStatusLabel(demand.status)；函数对 null/undefined 安全并返回「未知状态」；未改动禁止文件。"
    },
    {
      "id": "D2",
      "met": true,
      "evidence": "spec 第 7 节要求的 4 个用例已追加，名称与规格一致，已有 6 个用例未改动。"
    },
    {
      "id": "D3",
      "met": false,
      "evidence": "lint 失败：SalesHomeCard.vue 第 12 行 ContentDemandStatus 导入未使用（@typescript-eslint/no-unused-vars）。typecheck/test/build 通过。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/components/dashboard/SalesHomeCard.vue",
      "issue": "lint 检查失败：第 12 行导入的 ContentDemandStatus 类型已不再使用（CONTENT_STATUS_LABEL 改为 Record<string, string>），触发 @typescript-eslint/no-unused-vars 错误，导致 D3 未满足。",
      "fix": "删除第 12 行的 `type ContentDemandStatus` 导入，保留 `type ContentDemand`。"
    }
  ]
}