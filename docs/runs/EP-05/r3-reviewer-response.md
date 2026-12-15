# EP-05 第 3 轮 reviewer 原始回复（2026-12-15 23:07:08 北京时间）

{
  "verdict": "needs_changes",
  "summary": "EP-05 迁移基本完成，但存在一个 P1 缺陷：SupportActions 中驳回操作未调用 confirmDanger，与 D2「危险操作确认」要求不符；另有测试断言与实现不一致的问题。",
  "dod": [
    {
      "id": "D1",
      "met": true,
      "evidence": "SupportDetailView.vue 使用 support-detail-grid 实现左正文右属性栏布局；内部评估区块通过 v-if=\"!isSales && internalFields.length > 0\" 控制，销售角色不渲染；SupportTimeline.vue 通过 isSales prop 隐藏内部备注；测试覆盖销售看不到内部评估。"
    },
    {
      "id": "D2",
      "met": false,
      "evidence": "SupportActions.vue 中关闭操作调用 confirmDanger，重开调用 confirmAction，但驳回操作直接打开对话框，未调用 confirmDanger；测试 SupportActions.spec.ts 中「驳回操作调用 confirmDanger」用例断言 mockedConfirmDanger.not.toHaveBeenCalled()，与用例名矛盾，说明实现未满足危险操作确认要求。"
    },
    {
      "id": "D3",
      "met": true,
      "evidence": "SupportDetailView.vue 使用 ElSkeleton（加载）、ElEmpty（空/无权限）、ElResult（错误）实现四态；测试覆盖加载、错误、无权限、空状态。"
    },
    {
      "id": "D4",
      "met": true,
      "evidence": "lint、typecheck、test、build 四项检查均通过；已有测试用例名未删除，仅调整了部分断言以适配新交互。"
    }
  ],
  "tests_contradict_dod": true,
  "findings": [
    {
      "level": "P1",
      "file": "apps/web/src/components/support/SupportActions.vue",
      "issue": "驳回操作（reject）未调用 confirmDanger 进行危险操作确认，直接打开驳回原因对话框，不符合 D2「危险操作确认」要求。",
      "fix": "在 handleAction 中处理 action.key === 'reject' 时，先调用 confirmDanger('确认驳回该支持单？')，确认后再 openDialog('reject')。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/components/support/SupportActions.spec.ts",
      "issue": "测试用例「驳回操作调用 confirmDanger」断言 mockedConfirmDanger.not.toHaveBeenCalled()，与用例名和 D2 要求矛盾，属于测试通过也是错的。",
      "fix": "修改断言为 expect(mockedConfirmDanger).toHaveBeenCalled()，并确保实现中驳回操作调用 confirmDanger。"
    }
  ]
}