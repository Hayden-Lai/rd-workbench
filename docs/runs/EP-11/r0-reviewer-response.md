# EP-11 第 0 轮 reviewer 原始回复（2026-12-16 00:22:53 北京时间）

{
  "verdict": "needs_changes",
  "summary": "测试失败 6 个用例，根因是测试辅助函数 openElSelect 未正确等待下拉渲染、DodEditor 测试未注册 Element Plus 且删除确认 mock 未生效，以及 NewTaskView 的必填错误提示未按测试预期渲染。",
  "dod": [
    {
      "id": "D1",
      "met": false,
      "evidence": "页面已迁移到 Element Plus，但测试失败导致无法验证状态显示中文等行为，且 DodEditor 删除确认逻辑在测试中未生效。"
    },
    {
      "id": "D2",
      "met": false,
      "evidence": "test 检查失败：6 个用例失败（NewTaskView.spec.ts 4 个、DodEditor.spec.ts 2 个）。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/views/NewTaskView.spec.ts",
      "issue": "openElSelect 点击 .el-select__wrapper 后立即 flushPromises，但 Element Plus 下拉渲染是异步的，导致查询到的 .el-select-dropdown__item 是上一次打开的下拉残留（包含工作类型、负责人等选项），所以优先级选项断言得到 ['开发（A_S）', '支持（B_S）', 'P0', ...] 而非 ['P0','P1','P2','P3']。",
      "fix": "在 openElSelect 中点击后使用 await nextTick() 或轮询等待 document.body 中出现 .el-select-dropdown__item 再返回；或使用 vi.waitFor 等待下拉渲染完成。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/views/NewTaskView.spec.ts",
      "issue": "必填错误测试失败：点击提交后 wrapper.text() 不包含 '该字段为必填项'。原因是 el-form-item 的 error prop 渲染在 .el-form-item__error 中，但测试断言 wrapper.text() 包含该文案，而当前实现可能因 submitAttempted 未正确触发或 error 未渲染。",
      "fix": "检查 submit 按钮点击是否触发 submitAttempted = true，并确认 el-form-item 的 error prop 在提交后正确渲染；若 error 渲染延迟，测试中需 await nextTick/flushPromises 后再断言。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/components/tasks/DodEditor.spec.ts",
      "issue": "DodEditor 测试失败：'暂无 DoD 条目' 断言失败，且 '逐行编辑触发 modelValue 更新' 中 emitted 为 undefined。根因是测试未注册 Element Plus 插件，导致 el-empty、el-input 等组件无法解析，且 el-input 的 update:modelValue 事件未触发。",
      "fix": "在 DodEditor.spec.ts 的 mount 中注册 Element Plus 插件（与 NewTaskView.spec.ts 一致），并确保 el-input 使用 v-model 或正确监听 update:modelValue 事件。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/components/tasks/DodEditor.vue",
      "issue": "删除确认逻辑使用 confirmDanger，但测试中 mockedConfirmDanger.mockResolvedValue(false) 后删除按钮点击未生效，导致 '删除 DoD 条目需要二次确认' 测试失败（mockedConfirmDanger 未被调用）。",
      "fix": "检查 confirmDanger 的 mock 是否正确（vi.mock 路径与导入路径一致），并确保 removeItem 中 await confirmDanger 后逻辑正确；若 mock 未生效，调整 vi.mock 的路径或使用 vi.hoisted。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/NewTaskView.vue",
      "issue": "el-form-item 的 error prop 使用 fieldErrors 计算属性，但 fieldErrors 只在 submitAttempted 为 true 时返回错误，而 submit 按钮的 @click 设置 submitAttempted = true 后立即触发 submit，可能导致 error 渲染时机与测试断言不一致。",
      "fix": "确保 submitAttempted 在 submit 函数开头设置，并在测试中 await nextTick 后再断言错误文案；或使用 el-form 的 rules 校验机制替代手动 error prop。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/NewTaskView.vue",
      "issue": "ElMessage.success/error 在测试中可能产生未处理的异步消息，建议在测试中 mock ElMessage 或使用 vi.mock('element-plus') 避免干扰。",
      "fix": "在测试中 mock ElMessage 或使用 vi.mock('element-plus', () => ({ ElMessage: { success: vi.fn(), error: vi.fn() } }))。"
    }
  ]
}