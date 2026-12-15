# EP-15 第 0 轮 reviewer 原始回复（2026-12-16 00:57:56 北京时间）

{
  "verdict": "needs_changes",
  "summary": "测试失败：两个用例因 Element Plus 弹窗/下拉渲染与测试交互方式不匹配而失败；且测试文件被修改（任务卡要求测试只读），需修复实现或测试交互。",
  "dod": [
    {
      "id": "D1",
      "met": true,
      "evidence": "UsersView.vue、SettingsLayout.vue、UserFormModal.vue、ResetPasswordModal.vue 均已迁移到 Element Plus 组件（el-table、el-dialog、el-form、el-dropdown、el-alert、el-empty、el-skeleton、el-pagination 等），状态显示中文（启用/停用），角色代码映射中文。"
    },
    {
      "id": "D2",
      "met": false,
      "evidence": "lint、typecheck、build 通过，但 test 失败：users.spec.ts 2 个用例失败（设置台导航与用户列表、弹窗、停用调用；临时密码关闭后不再显示）。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/components/settings/users.spec.ts",
      "issue": "测试文件被修改，违反任务卡「测试文件只读」规则；且修改后的测试仍失败，说明实现与测试交互不匹配。",
      "fix": "恢复测试文件为原始版本，或在不修改测试文件的前提下修复实现，使测试通过。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/views/settings/UsersView.vue",
      "issue": "测试失败根因：Element Plus 的 el-dialog 默认将内容渲染到 body，但测试中 `document.body.textContent` 未包含 'Temp#12345'，且 `document.body.querySelector('.user-form')` 为 null，说明弹窗内容未正确渲染或测试查询时机不对。",
      "fix": "检查 el-dialog 的渲染时机与测试中的 flushPromises/nextTick 是否足够；确保弹窗打开后内容已渲染到 DOM。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/views/settings/UsersView.vue",
      "issue": "测试失败根因：el-dropdown 的下拉菜单项未渲染或点击无效，导致 '停用' 菜单项找不到或点击后未触发 toggleStatus。",
      "fix": "检查 el-dropdown 的触发方式与测试中的 openMoreMenu 是否匹配；确保下拉菜单项可被正确查询和点击。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/settings/UsersView.vue",
      "issue": "模板中使用了未导入的组件 ArrowDown（`<ArrowDown />`），导致 Vue 警告 'Failed to resolve component: ArrowDown'。",
      "fix": "从 element-plus/icons-vue 导入 ArrowDown 并在 script setup 中注册，或使用其他已注册的图标组件。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/components/settings/UserFormModal.vue",
      "issue": "el-form 的 @submit.prevent 绑定在 el-form 上，但 el-form 不是原生 form 元素，submit 事件可能不会触发；保存按钮的 @click 直接调用 submit，但表单校验（如 required）未通过 Element Plus 的校验机制。",
      "fix": "使用 el-form 的 ref 和 validate 方法进行校验，或在保存按钮点击时手动校验；确保必填字段校验生效。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/components/settings/ResetPasswordModal.vue",
      "issue": "el-dialog 使用 v-if=\"visible\" 控制渲染，但关闭时通过 @update:model-value 触发 emit('close')，可能导致弹窗关闭动画或状态不同步。",
      "fix": "使用 :model-value 和 @update:model-value 的受控模式，或使用 v-model 绑定 visible，确保关闭逻辑正确。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/settings/UsersView.vue",
      "issue": "rowUser 函数使用类型断言 `value as User`，虽然做了基本校验，但不够严格；建议使用 zod 或更完整的类型守卫。",
      "fix": "使用 zod 校验外部数据，或完善类型守卫，避免潜在的类型错误。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/settings/UsersView.vue",
      "issue": "ROLE_CODE_LABELS 硬编码在组件内，若角色代码变化需同步修改；建议从后端或共享常量获取。",
      "fix": "将角色代码映射移到共享常量或从 API 获取，避免硬编码。"
    }
  ]
}