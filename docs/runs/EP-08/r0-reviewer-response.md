# EP-08 第 0 轮 reviewer 原始回复（2026-12-15 23:32:51 北京时间）

{
  "verdict": "needs_changes",
  "summary": "typecheck 与 test 均失败：测试文件把 MockApiError 当类型使用导致 TS2749；组件迁移到 Element Plus 后测试未适配（el-table 渲染为空、月份回退逻辑与测试期望不一致）。",
  "dod": [
    {
      "id": "D1",
      "met": false,
      "evidence": "MyPointsView 已迁移 Element Plus 并实现默认最近有数据月份逻辑，但相关测试失败，且 typecheck 失败，不能视为满足。"
    },
    {
      "id": "D2",
      "met": true,
      "evidence": "FeedbackBadge 仅渲染正常/关注两档，MyPointsView 保留“过程参考，以结算为准”说明。"
    },
    {
      "id": "D3",
      "met": false,
      "evidence": "lint/build 通过，但 typecheck 与 test 失败，不满足全绿。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/components/points/points.spec.ts",
      "issue": "typecheck 失败：TS2749 'MockApiError' refers to a value, but is being used as a type here。makeNotFoundError 返回类型标注为 MockApiError，但 MockApiError 是 vi.hoisted 返回的类值，不能直接作为类型。",
      "fix": "将 makeNotFoundError 返回类型改为 InstanceType<typeof MockApiError>，或直接去掉返回类型标注让 TS 推断。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/components/points/points.spec.ts",
      "issue": "points breakdown 与 points xm lines 测试失败：迁移到 el-table 后，wrapper.text() 为空，未渲染出 'A 类'、'预分' 等文本。",
      "fix": "Element Plus 表格在 jsdom 下可能需要额外配置或使用更具体的断言；检查 el-table 是否因未注册/未挂载而渲染为空，必要时在测试中 stub el-table 或改用 findComponent 断言 props/data。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/components/points/points.spec.ts",
      "issue": "默认月份测试失败：期望调用 ['2026-12','2026-11','2026-10']，实际多出一次 '2026-10'；全部无数据测试期望 12 个月，实际多出一个月。findLatestMonthWithData 在找到数据后仍多调用一次，或循环边界错误。",
      "fix": "检查 findLatestMonthWithData 循环逻辑：找到数据后应立即返回，不应再调用；全部无数据时应恰好回退 12 个月（含当前月），修正循环次数或调用顺序。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/components/points/points.spec.ts",
      "issue": "用户手动选月份后不再自动切换测试失败：期望调用序列为 ['2026-12','2026-11','2026-10','2026-09']，实际多出一次 '2026-10'。",
      "fix": "与默认月份测试同源，修复 findLatestMonthWithData 的重复调用问题。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/MyPointsView.vue",
      "issue": "handleMonthChange 中清空月份时调用 restoreDefault，但 restoreDefault 内部 finally 会设置 searchingDefault=false，而 load 的 loading 状态与 searchingDefault 混用，可能导致骨架屏/加载态闪烁或状态不一致。",
      "fix": "明确区分默认搜索与普通加载的状态，避免 searchingDefault 与 loading 互相干扰；或在 restoreDefault 中不依赖 load 的 loading 状态。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/MyPointsView.vue",
      "issue": "findLatestMonthWithData 使用 new Date().toISOString().slice(0,7) 获取当前月份，时区为 UTC，可能与中国时区（Asia/Shanghai）不一致。",
      "fix": "前端可直接 new Date()，但建议使用本地时区格式化月份，避免月初/月末跨时区偏差。"
    }
  ]
}