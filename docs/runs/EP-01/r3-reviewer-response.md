# EP-01 第 3 轮 reviewer 原始回复（2026-12-15 19:36:41 北京时间）

{
  "verdict": "needs_changes",
  "summary": "EP-01 大部分 DoD 已满足，但存在一个 P0（销售首页内容需求列表未按“我的”范围过滤，可能泄露他人数据）和一个 P1（新增 clock.ts 违反根规则“业务代码不得直接 new Date()”且与任务卡要求矛盾），需修复后合入。",
  "dod": [
    {
      "id": "D1",
      "met": true,
      "evidence": "DashboardView.vue 及 dashboard 组件均改用 el-card/el-skeleton/el-empty/el-alert/el-table/el-progress/el-button/el-tag 等 Element Plus 组件，diff 中已移除 BaseCard/BaseEmpty/BaseSkeleton/BaseError/PageHeader 引用。"
    },
    {
      "id": "D2",
      "met": true,
      "evidence": "SalesHomeCard.vue 新增支持单与内容需求最近 5 条列表及两个快捷按钮；测试断言销售首页不含积分/验收/结算字样且不调用 getMyPoints/getQueue。"
    },
    {
      "id": "D3",
      "met": true,
      "evidence": "DashboardView 及 SalesHomeCard/TodoCard 均实现 el-skeleton 加载态、el-empty 空态、el-alert 错误态并带重试按钮；测试覆盖支持单/内容需求/验收队列加载失败重试。"
    },
    {
      "id": "D4",
      "met": true,
      "evidence": "检查结果 lint/typecheck/test/build 均通过；diff 中未删除已有测试用例名，仅新增用例。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/components/dashboard/SalesHomeCard.vue",
      "issue": "内容需求列表调用 listContentDemands({ page: 1, pageSize: 5 }) 未传 scope/owner 过滤，会拉取全量内容需求。销售首页应只展示“我的”内容需求（与支持单 scope: 'mine' 一致），否则可能泄露他人数据。",
      "fix": "确认 listContentDemands 是否支持 scope/owner 参数；若支持，传入 scope: 'mine' 或等价参数；若 API 不支持，需在 concerns 中说明并评估是否需后端配合，不能直接展示全量数据。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/components/dashboard/clock.ts",
      "issue": "新增 clock.ts 内部直接 new Date()，违反根 AGENTS.md 硬规则第 5 条“业务代码不得直接 new Date()/Date.now()，一律通过 Clock”，且任务卡明确要求“时间一律注入 Clock（apps/api/src/common/clock），不要自建时钟类”。",
      "fix": "删除自建 clock.ts，改为从共享/现有 Clock 注入；若前端确实无可用 Clock，需在 concerns 中说明并等待总管裁决，不能自行创建违反规则的时钟封装。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/components/dashboard/TaskListCard.vue",
      "issue": "rowClick 使用 window.location.assign 进行整页跳转，与 SPA 路由方式不一致，且测试中未覆盖该行为。",
      "fix": "建议改用 vue-router 的 router.push 或保持现状但补充说明；非阻塞。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/components/dashboard/RoleMetrics.vue",
      "issue": "HREF_BY_KEY 中 pendingConfirm 映射到 /support，但该 key 语义可能对应验收确认，需确认路由是否正确。",
      "fix": "核对 pendingConfirm 的实际业务含义与目标路由，避免跳转错误页面。"
    }
  ]
}