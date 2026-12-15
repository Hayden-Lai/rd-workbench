# EP-04 第 0 轮 reviewer 原始回复（2026-12-15 21:27:33 北京时间）

{
  "verdict": "needs_changes",
  "summary": "EP-04 迁移基本完成，但测试失败（SupportNewView 日期校验断言失败）且存在测试文件改动与 DoD 冲突、日期校验逻辑缺陷，需修复后重新审查。",
  "dod": [
    {
      "id": "D1",
      "met": true,
      "evidence": "SupportListView.vue 使用 el-tabs/el-table/el-select/el-pagination 等 Element Plus 组件，SupportNewView.vue 使用 el-form/el-input/el-date-picker/el-select；SupportListView.spec.ts 验证销售角色默认 mine 页签、内部角色显示 all 页签。"
    },
    {
      "id": "D2",
      "met": true,
      "evidence": "SupportNewView.vue 提交成功后 ElMessage.success 并 router.push(`/support/${ticket.id}`)；SupportNewView.spec.ts 断言 pushMock 被调用为 '/support/7'；diff 中已移除 BaseButton/BaseToast/FormInput/FormTextarea 等手写组件导入。"
    },
    {
      "id": "D3",
      "met": true,
      "evidence": "SupportListView.vue 有 el-skeleton（加载）、el-alert+重试（错误）、el-empty（空）、el-alert 403（无权限）；SupportNewView.vue 有 el-alert 403、el-button loading（提交中）、el-alert submitError（错误）。"
    },
    {
      "id": "D4",
      "met": false,
      "evidence": "检查结果 test 失败：SupportNewView.spec.ts 1 个用例失败（期望时间不能早于今天断言失败），TaskDetailView.spec.ts 2 个用例失败（非本任务范围但影响全绿）。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/views/support/SupportNewView.vue",
      "issue": "日期校验逻辑缺陷：disabledDate 只禁用日期选择器中的过去日期，但用户仍可通过键盘输入或测试直接 setValue 设置过去日期，导致 expectedAtError 不触发，测试断言失败。",
      "fix": "在 expectedAtError 计算属性中增加日期比较逻辑：若 form.expected_at 非空且小于 today，返回 '期望时间不能早于今天'；同时保留 disabledDate 作为 UI 层限制。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/support/SupportNewView.spec.ts",
      "issue": "测试文件在实现步被修改（新增 ElementPlus 插件、ResizeObserver mock、ElMessage spy、controlByLabel 辅助函数等），违反 AGENTS.md「实现步骤中测试文件只读」规则。",
      "fix": "若测试文件必须适配 Element Plus 渲染，需在任务卡中明确允许修改测试文件；否则应保持测试文件只读，通过全局配置或测试 setup 文件提供 ElementPlus 插件与 ResizeObserver mock。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/support/SupportListView.vue",
      "issue": "switchTab 函数签名从 (tab: 'mine' | 'all') 改为 (tab: unknown)，类型安全性降低，且 el-tabs 的 tab-change 事件可能传入非预期值。",
      "fix": "恢复为明确的联合类型签名，或使用类型守卫确保 tab 值合法后再赋值 activeTab。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/components/support/SupportPriorityTag.vue",
      "issue": "COLOR_TO_EL_TYPE 映射中 'primary' 映射到 'primary'，但 Element Plus el-tag 的 type 属性不支持 'primary'（仅支持 primary/success/warning/info/danger），可能导致样式异常。",
      "fix": "确认 Element Plus 版本是否支持 'primary' 类型；若不支持，将 'primary' 映射为 'info' 或使用自定义 class。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/support/SupportListView.vue",
      "issue": "el-pagination 使用 v-model:current-page 与 @current-change 同时绑定，可能导致 page 更新时序问题。",
      "fix": "仅使用 v-model:current-page 或 @current-change 其中一种方式，避免重复触发。"
    }
  ]
}