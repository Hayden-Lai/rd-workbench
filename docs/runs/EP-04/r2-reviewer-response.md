# EP-04 第 2 轮 reviewer 原始回复（2026-12-15 21:34:53 北京时间）

{
  "verdict": "needs_changes",
  "summary": "EP-04 迁移基本完成，但测试失败（TaskDetailView.spec.ts 2 个用例失败，且伴随 ElDropdown/ElSelect 递归更新错误），不满足 D4，需修复。",
  "dod": [
    {
      "id": "D1",
      "met": true,
      "evidence": "SupportListView.vue 使用 el-tabs/el-table/el-select/el-input/el-pagination，SupportNewView.vue 使用 el-form/el-input/el-select/el-date-picker；测试覆盖销售/内部默认页签。"
    },
    {
      "id": "D2",
      "met": true,
      "evidence": "SupportNewView.vue 提交成功后 ElMessage.success 并 router.push(`/support/${ticket.id}`)；diff 中已无 Base/Form 组件导入。"
    },
    {
      "id": "D3",
      "met": true,
      "evidence": "SupportListView.spec.ts 覆盖加载（el-skeleton）、空（el-empty）、错误（el-alert+重试）、无权限（el-alert）；SupportNewView.spec.ts 覆盖无权限与提交中。"
    },
    {
      "id": "D4",
      "met": false,
      "evidence": "检查结果 test 失败：TaskDetailView.spec.ts 2 个用例失败，且 12 个 unhandled errors（ElDropdown/ElSelect 递归更新）。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/views/support/SupportListView.vue",
      "issue": "el-tabs 的 v-model 绑定 activeTab，同时 @tab-change 调用 switchTab；switchTab 内部又修改 activeTab，可能触发 Element Plus 内部递归更新，导致测试中 ElDropdown/ElSelect 递归更新错误。",
      "fix": "移除 switchTab 中对 activeTab 的赋值，仅保留 v-model 绑定；在 @tab-change 中只重置 page 并调用 load。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/views/support/SupportNewView.vue",
      "issue": "el-date-picker 的 disabledDate 使用 todayStart（new Date()），但测试中 setExpectedAt 直接修改 vm.form.expected_at，未触发 disabledDate 校验，导致测试断言可能不稳定；同时 el-form 的 @submit.prevent 绑定在 el-form 上，但 el-form 不是原生 form，submit 事件可能不会触发。",
      "fix": "将 el-form 改为原生 form 包裹，或使用 el-button 的 click 事件调用 submit；确保 disabledDate 逻辑与测试一致。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/support/SupportListView.vue",
      "issue": "el-tabs 的 tab-change 事件参数类型为 TabsPaneContext，但 switchTab 参数类型为 string | number，类型不匹配可能导致运行时错误。",
      "fix": "将 switchTab 参数类型改为 TabsPaneContext 或使用 name 属性。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/support/SupportNewView.vue",
      "issue": "el-form 的 label-position=\"top\" 与 el-form-item 的 required 属性同时使用，但 required 仅显示星号，不触发校验；实际校验依赖 computed hasErrors，可能导致用户看到星号但提交按钮未禁用。",
      "fix": "使用 el-form 的 rules 属性进行校验，或移除 required 属性，仅依赖自定义校验。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/components/support/SupportStatusTag.vue",
      "issue": "legacyClass 计算属性添加了 tag-* 类名，但测试已改为检查 el-tag--*，legacyClass 可能冗余。",
      "fix": "确认是否需要保留 legacyClass，若不需要可移除。"
    }
  ]
}