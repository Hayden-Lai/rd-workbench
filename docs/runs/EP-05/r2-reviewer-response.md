# EP-05 第 2 轮 reviewer 原始回复（2026-12-15 23:03:19 北京时间）

{
  "verdict": "needs_changes",
  "summary": "EP-05 迁移基本完成，但存在一个 P1 缺陷：SupportActions 中驳回操作在 confirmDanger 确认后仍会打开驳回原因对话框，导致用户需二次确认，与 D2「危险操作确认」的交互预期不符；其余 DoD 均有测试证据。",
  "dod": [
    {
      "id": "D1",
      "met": true,
      "evidence": "SupportDetailView.vue 使用 support-detail-grid 实现左正文右属性栏；内部评估区块有 v-if=\"!isSales && internalFields.length > 0\"；SupportDetailView.spec.ts 新增用例「销售角色不渲染内部评估卡片」验证销售看不到内部评估。"
    },
    {
      "id": "D2",
      "met": false,
      "evidence": "SupportActions.vue 中主按钮唯一（primaryAction 取 availableActions[0]），危险操作（关闭、重开、驳回）调用 confirmDanger/confirmAction，无 window.prompt/confirm；但驳回操作在 confirmDanger 确认后仍打开驳回原因对话框，形成双重确认，交互不符合预期。"
    },
    {
      "id": "D3",
      "met": true,
      "evidence": "SupportDetailView.vue 使用 ElSkeleton（加载）、ElEmpty（空/无权限）、ElResult（错误）、ElButton loading（提交中）实现四态；SupportTimeline.spec.ts 验证空状态。"
    },
    {
      "id": "D4",
      "met": true,
      "evidence": "检查结果 lint/typecheck/test/build 全部通过；diff 中测试文件仅新增用例，未删除已有用例名。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P1",
      "file": "apps/web/src/components/support/SupportActions.vue",
      "issue": "驳回操作在 handleAction 中先调用 confirmDanger 确认，确认通过后又调用 openDialog('reject') 打开驳回原因对话框，用户需要两次确认才能完成驳回。这与 D2「危险操作确认」的交互预期不符，且测试用例「驳回操作调用 confirmDanger」中 confirmDanger 被调用后仍需要填写原因并点击确定，说明测试也接受了这种双重确认，但实际用户体验不佳。",
      "fix": "移除驳回操作中的 confirmDanger 调用，直接打开驳回原因对话框；在对话框的确定按钮点击时再执行驳回操作。或者保留 confirmDanger 但不再打开对话框，直接在确认后 emit('approve', false)。建议采用前者：驳回原因对话框本身就是确认步骤，无需额外 confirmDanger。"
    }
  ]
}