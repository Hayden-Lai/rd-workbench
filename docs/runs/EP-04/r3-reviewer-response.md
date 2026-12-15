# EP-04 第 3 轮 reviewer 原始回复（2026-12-15 21:38:22 北京时间）

{
  "verdict": "needs_changes",
  "summary": "EP-04 迁移基本完成，但测试失败（TaskDetailView.spec.ts 2 个用例失败 + 12 个未处理错误），不满足 D4「test 全绿」，需修复。",
  "dod": [
    {
      "id": "D1",
      "met": true,
      "evidence": "SupportListView.vue 使用 el-tabs/el-table/el-select/el-input/el-pagination，SupportNewView.vue 使用 el-form/el-input/el-select/el-date-picker；测试覆盖销售/内部默认页签。"
    },
    {
      "id": "D2",
      "met": true,
      "evidence": "SupportNewView.vue 提交成功后 ElMessage.success + router.push(`/support/${ticket.id}`)；无 Base/Form 组件引用。"
    },
    {
      "id": "D3",
      "met": true,
      "evidence": "SupportListView.spec.ts 覆盖加载（el-skeleton）、空（el-empty）、错误（el-alert + 重试）、无权限（el-alert）四态。"
    },
    {
      "id": "D4",
      "met": false,
      "evidence": "test 失败：TaskDetailView.spec.ts 2 个用例失败，12 个未处理错误（Maximum recursive updates exceeded in ElSelect/ElDropdown）。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/views/support/SupportListView.vue",
      "issue": "el-tabs 的 v-model 绑定 activeTab，但 switchTab 函数不再更新 activeTab（原实现有 activeTab.value = tab），导致点击页签后 activeTab 不变化，列表数据可能不刷新或页签高亮错误。",
      "fix": "在 switchTab 中恢复 activeTab.value = name（或改用 @tab-change 直接赋值），确保页签切换后 activeTab 与请求参数一致。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/views/support/SupportListView.vue",
      "issue": "el-tabs 使用 @tab-change 触发 switchTab，但 switchTab 参数类型为 string | number，且函数内未更新 activeTab，导致 v-model 与内部状态不同步，可能引发递归更新或数据不刷新。",
      "fix": "将 switchTab 改为同步更新 activeTab.value = name，再执行 load()；或使用 @tab-click 并确保 activeTab 更新。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/support/SupportNewView.vue",
      "issue": "el-date-picker 的 disabledDate 使用 todayStart（本地时间），但 value-format 为 YYYY-MM-DD，时区处理可能不一致；且 today 计算使用本地时间，与后端期望的 Asia/Shanghai 可能偏差。",
      "fix": "统一使用 Asia/Shanghai 时区计算 today 和 todayStart，或使用 dayjs 处理日期，避免时区漂移。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/support/SupportNewView.vue",
      "issue": "el-form 使用 @submit.prevent 但提交按钮 native-type 为 button，表单提交事件不会触发；测试中改为点击按钮触发 submit，但实际用户按回车可能无法提交。",
      "fix": "将提交按钮 native-type 改为 submit，或移除 @submit.prevent 并确保按钮点击触发 submit。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/components/support/SupportStatusTag.vue",
      "issue": "legacyClass 计算属性生成 tag-* 类名，但模板中同时使用 el-tag 的 type 和自定义类，可能产生样式冲突或冗余。",
      "fix": "确认 legacyClass 是否必要，若仅为兼容旧样式可保留，否则移除。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/support/SupportListView.vue",
      "issue": "el-pagination 使用 v-model:current-page 绑定 page，但 handlePageChange 可能未正确同步 page 值，导致分页后数据不刷新。",
      "fix": "检查 handlePageChange 实现，确保 page 更新后调用 load()。"
    }
  ]
}