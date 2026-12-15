# EP-05 第 0 轮 reviewer 原始回复（2026-12-15 22:53:28 北京时间）

{
  "verdict": "needs_changes",
  "summary": "四项检查中 lint 与 test 失败：SupportDetailView.vue 存在未使用函数 handleTransition 导致 lint 报错；SupportDetailView.spec.ts 中评估档位测试因 ElSelect 递归更新报错失败，且多个测试出现未处理的递归更新错误。需修复后才能合入。",
  "dod": [
    {
      "id": "D1",
      "met": true,
      "evidence": "SupportDetailView.vue 使用 support-detail-grid 布局，左 main 右 aside；内部评估区块 v-if=\"!isSales && internalFields.length > 0\"，测试 '销售角色不渲染内部评估卡片' 通过。"
    },
    {
      "id": "D2",
      "met": true,
      "evidence": "SupportActions.vue 通过 primaryAction 只渲染一个 ElButton type=primary；危险操作 close/reject/reopen 均调用 confirmDanger/confirmAction；无 window.prompt/confirm。测试 '任意状态下只有一个 primary 按钮'、'关闭操作调用 confirmDanger'、'驳回操作调用 confirmDanger' 存在。"
    },
    {
      "id": "D3",
      "met": true,
      "evidence": "SupportDetailView.vue 使用 ElSkeleton（加载）、ElEmpty（无权限/空）、ElResult（错误）覆盖四态；测试覆盖加载/空/错误/无权限相关断言。"
    },
    {
      "id": "D4",
      "met": false,
      "evidence": "lint 失败：SupportDetailView.vue:242 handleTransition 未使用；test 失败：SupportDetailView.spec.ts 评估档位测试 Maximum recursive updates exceeded，且多个测试出现未处理递归更新错误。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/views/support/SupportDetailView.vue",
      "issue": "handleTransition 函数已定义但从未使用，导致 lint 报错（@typescript-eslint/no-unused-vars），四项检查失败。",
      "fix": "删除未使用的 handleTransition 函数，或将其用于 handleClaim/handleProcess/handleAccept/handleClose 等状态变更逻辑中（当前这些函数已直接调用 transitionTicket，建议直接删除 handleTransition）。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/views/support/SupportDetailView.spec.ts",
      "issue": "测试 '选择档位 S2L 后点击评估档位，按选中档位调用 evaluateTier' 失败：Maximum recursive updates exceeded in component <ElSelect>。测试通过 select.vm.$emit('update:modelValue', 'S2L') 直接触发 ElSelect 内部更新，导致递归更新错误。",
      "fix": "不要直接 emit ElSelect 的 update:modelValue。应通过用户交互方式选择档位，例如触发 ElSelect 的点击打开下拉，再点击对应 ElOption，或使用 wrapper.findComponent(ElSelect).vm 暴露的方法设置值。若必须直接设置，可先 stub ElSelect 或使用 setValue 模拟。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/components/support/SupportActions.spec.ts",
      "issue": "多个测试出现未处理的递归更新错误（Maximum recursive updates exceeded in component <ElDropdown>），可能影响测试稳定性。",
      "fix": "检查 ElDropdown 的测试交互方式，避免直接触发内部更新；确保测试结束后组件正确卸载，或使用 flushPromises 等待异步更新完成。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/components/support/SupportActions.vue",
      "issue": "驳回操作先调用 confirmDanger 确认，再打开驳回原因对话框，流程略显冗余。",
      "fix": "可考虑将确认与原因填写合并到一个对话框，减少用户操作步骤。"
    }
  ]
}