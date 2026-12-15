# EP-05 第 1 轮 reviewer 原始回复（2026-12-15 22:59:28 北京时间）

{
  "verdict": "needs_changes",
  "summary": "EP-05 迁移基本完成，但存在一个 P1 缺陷：SupportActions 中驳回操作在确认后打开对话框，但对话框确认时未传递驳回原因，导致 approveTier 的 reason 参数丢失；另有若干 P2 建议。",
  "dod": [
    {
      "id": "D1",
      "met": true,
      "evidence": "SupportDetailView.vue 使用 support-detail-grid 实现左正文右属性栏；内部评估区块有 v-if=\"!isSales && internalFields.length > 0\"，测试 '销售角色不渲染内部评估卡片' 通过。"
    },
    {
      "id": "D2",
      "met": true,
      "evidence": "SupportActions.vue 通过 availableActions[0] 作为唯一 primary 按钮，其余放入 ElDropdown；危险操作（关闭、驳回、重开）调用 confirmDanger/confirmAction；测试 '任意状态下只有一个 primary 按钮' 和 '关闭操作调用 confirmDanger' 通过。"
    },
    {
      "id": "D3",
      "met": true,
      "evidence": "SupportDetailView.vue 使用 ElSkeleton（加载）、ElEmpty（无权限/空）、ElResult（错误）、ElButton loading（提交中）；SupportTimeline 有空状态测试。"
    },
    {
      "id": "D4",
      "met": true,
      "evidence": "检查结果 lint/typecheck/test/build 全部通过；diff 中未删除已有测试用例名，仅调整了交互方式。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P1",
      "file": "apps/web/src/components/support/SupportActions.vue",
      "issue": "驳回操作在 handleAction 中确认后打开对话框，但 handleDialogConfirm 中 emit('approve', false) 未传递 rejectReason，导致驳回原因丢失，approveTier 的 reason 参数无法传递。",
      "fix": "在 handleDialogConfirm 的 reject 分支中改为 emit('approve', false, rejectReason.value)，并在 SupportDetailView.vue 的 handleApprove 中接收 reason 参数并传递给 approveTier。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/components/support/SupportActions.vue",
      "issue": "ElDialog 的 destroy-on-close 属性在 Element Plus 中已废弃，建议使用 destroy-on-close 的替代方案或移除。",
      "fix": "移除 destroy-on-close 属性，或改用 :destroy-on-close=\"true\" 的兼容写法（若版本支持）。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/support/SupportDetailView.vue",
      "issue": "formatDateTime 函数使用 Intl.DateTimeFormat 手动拼接，可读性一般，且未处理时区偏移的边界情况。",
      "fix": "可考虑使用 dayjs 或保持现状，但建议添加注释说明时区处理逻辑。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/components/support/SupportTimeline.vue",
      "issue": "isInternalNote 函数通过字符串前缀判断内部备注，若后端返回的 note 格式变化会导致误判。",
      "fix": "建议在 SupportEvent 类型中增加 isInternal 字段，由后端明确标记，前端不再依赖字符串前缀。"
    }
  ]
}