# EP-04 第 1 轮 reviewer 原始回复（2026-12-15 21:30:44 北京时间）

{
  "verdict": "needs_changes",
  "summary": "EP-04 迁移基本完成，但测试失败（TaskDetailView.spec.ts 2 个用例失败）且存在 12 个未处理错误，D4 未满足；另有测试文件改动超出「测试文件只读」约定。",
  "dod": [
    {
      "id": "D1",
      "met": true,
      "evidence": "SupportListView.vue 使用 el-tabs/el-table/el-select/el-pagination 等 Element Plus 组件；SupportNewView.vue 使用 el-form/el-input/el-select/el-date-picker；SupportListView.spec.ts 中销售/内部默认页签测试通过。"
    },
    {
      "id": "D2",
      "met": true,
      "evidence": "SupportNewView.vue 提交成功后 ElMessage.success 并 router.push(`/support/${ticket.id}`)；SupportNewView.spec.ts 断言 pushMock 被调用为 '/support/7'；无 Base/Form 组件引用。"
    },
    {
      "id": "D3",
      "met": true,
      "evidence": "SupportListView.vue 有 el-skeleton（加载）、el-empty（空）、el-alert+重试（错误）、el-alert 403（无权限）；SupportNewView.vue 有 el-alert 403、提交 loading、错误提示。"
    },
    {
      "id": "D4",
      "met": false,
      "evidence": "检查结果 test 失败：TaskDetailView.spec.ts 2 个用例失败，12 个未处理错误；lint/typecheck/build 通过。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/views/support/SupportListView.spec.ts",
      "issue": "测试文件被修改，违反根规则「实现步骤中测试文件只读」；且修改了断言（从 BaseTag 类名改为 el-tag 类名），属于改测试迁就代码。",
      "fix": "恢复 SupportListView.spec.ts、SupportNewView.spec.ts、SupportTags.spec.ts 的原始内容；若测试因组件迁移而失败，应通过调整组件实现或与总管确认测试更新策略，而非直接修改测试文件。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/views/support/SupportNewView.vue",
      "issue": "提交按钮使用 @click=\"submit\" 而非原生 type=\"submit\"，导致测试中 wrapper.find('form').trigger('submit') 无法触发提交；同时 el-form 的 @submit.prevent 不会生效。",
      "fix": "将提交按钮改为 native-type=\"submit\"，并移除 @click=\"submit\"，让表单原生提交事件触发 submit 函数。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/support/SupportNewView.vue",
      "issue": "disabledDate 函数中直接使用 new Date() 获取今天，未使用 Clock（虽然总管裁决前端可直接 new Date()，但此处用于日期比较，建议统一使用 today 变量避免时区/重复计算问题）。",
      "fix": "复用已有的 today 变量（const today = new Date().toISOString().slice(0, 10)）或提取为 computed，避免在 disabledDate 中重复创建 Date 对象。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/support/SupportNewView.vue",
      "issue": "el-date-picker 使用 value-format=\"YYYY-MM-DD\"，但 disabledDate 中比较的是 Date 对象，可能导致时区边界问题（如 UTC+8 与 UTC 的日期差异）。",
      "fix": "确认 el-date-picker 的 value-format 与 disabledDate 的日期比较逻辑一致，建议使用 dayjs 或统一为本地日期字符串比较。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/support/SupportListView.vue",
      "issue": "el-tabs 的 @tab-change 事件参数类型为 TabPaneName，switchTab 函数签名改为 string | number 后，activeTab.value 的类型可能不匹配（activeTab 声明为 ref('mine')，但赋值 tab 可能为 number）。",
      "fix": "将 activeTab 声明为 ref<string>('mine')，并在 switchTab 中明确类型守卫，避免类型不匹配。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/support/SupportListView.vue",
      "issue": "el-pagination 使用 v-model:current-page=\"page\"，但 page 是 ref<number>，而 el-pagination 的 current-page 属性期望 number，类型可能不匹配（需确认 page 的初始值）。",
      "fix": "确认 page 的初始值为 1，且类型为 number，避免运行时类型错误。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/support/SupportNewView.vue",
      "issue": "el-form 的 @submit.prevent 在 Element Plus 中可能不会触发（el-form 不是原生 form 元素），导致表单提交逻辑依赖按钮点击而非表单提交事件。",
      "fix": "确认 el-form 是否渲染为原生 form 元素；若否，改用按钮 native-type=\"submit\" 并监听表单的 submit 事件，或直接使用 @click 触发 submit。"
    }
  ]
}