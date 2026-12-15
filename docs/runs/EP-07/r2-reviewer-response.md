# EP-07 第 2 轮 reviewer 原始回复（2026-12-15 23:02:32 北京时间）

{
  "verdict": "needs_changes",
  "summary": "测试失败（3 个用例）且存在未处理的递归更新错误，DoD D3 未满足；需修复测试与组件实现。",
  "dod": [
    {
      "id": "D1",
      "met": true,
      "evidence": "SettlementView.vue 使用 el-date-picker、el-table、el-skeleton、el-empty、el-result、el-tag、el-button 等 Element Plus 组件；resolveDefaultMonth 回溯最近 12 个月查找有数据月份。"
    },
    {
      "id": "D2",
      "met": true,
      "evidence": "onMonthChange 设置 userPickedMonth=true 后不再回溯；handlePublish 使用 confirmDanger 二次确认。"
    },
    {
      "id": "D3",
      "met": false,
      "evidence": "pnpm test 失败：3 个用例失败，且存在 Maximum recursive updates exceeded in <ElDropdown> 未处理错误。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/views/SettlementView.spec.ts",
      "issue": "测试「手动选月份后不回溯」失败：expected 2 to be 3。selectMonth 触发 change 后，getPeriodByMonth 调用次数未按预期增加。",
      "fix": "检查 el-date-picker 的 change 事件触发方式与 v-model 更新时序，确保 selectMonth 正确触发 onMonthChange；或调整测试等待/触发方式。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/components/settlement/settlement.spec.ts",
      "issue": "测试「生成草稿→检查异常→发布流程」失败：expected undefined to be defined。dropdownItemByText 未找到「生成草稿」菜单项。",
      "fix": "检查 el-dropdown 在测试环境下的渲染与触发方式，确保 openMoreMenu 后菜单项可被查询到；可能需要调整 trigger 或 teleport 配置。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/components/settlement/settlement.spec.ts",
      "issue": "测试「草稿状态显示发布主按钮和更多菜单」失败，且出现 Maximum recursive updates exceeded in <ElDropdown> 未处理错误。",
      "fix": "修复 ElDropdown 递归更新问题，可能由 trigger='hover' 与测试触发方式冲突导致；调整组件或测试触发方式。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/SettlementView.vue",
      "issue": "resolveDefaultMonth 中 getSettlement 404 时 continue，但 getPeriodByMonth 返回 null 时也 continue，若所有月份均无期间则 month 设为 currentMonth，但 periodMissing 状态未在 initialize 中正确设置，可能导致空状态显示不一致。",
      "fix": "在 resolveDefaultMonth 完成后，确保 load 正确设置 periodMissing 与 batch 状态，避免空状态文案错误。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/SettlementView.vue",
      "issue": "buildRecentMonths 使用 new Date() 计算月份，未使用 Clock（前端规则允许直接 new Date，但建议统一时间处理）。",
      "fix": "可保持现状，或抽取为纯函数便于测试。"
    }
  ]
}