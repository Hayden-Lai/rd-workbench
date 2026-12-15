# EP-03 第 0 轮 reviewer 原始回复（2026-12-15 20:43:35 北京时间）

{
  "verdict": "needs_changes",
  "summary": "typecheck 与 test 均失败，存在测试文件未导入 afterEach、ElMessage mock 类型不匹配、组件类型错误以及递归更新导致的测试失败，DoD D4 未满足。",
  "dod": [
    {
      "id": "D1",
      "met": true,
      "evidence": "TaskDetailProps.vue 实现左正文右属性栏，草稿/未开始可编辑，其余只读；TaskDetailView.vue 使用 td-layout 网格布局。"
    },
    {
      "id": "D2",
      "met": true,
      "evidence": "TaskDetailView.vue 使用 mainAction 单一主按钮，其余操作放入 el-dropdown 更多菜单，取消任务使用 confirmDanger 红色确认。"
    },
    {
      "id": "D3",
      "met": true,
      "evidence": "代码中未使用 window.prompt/confirm/alert，对话框均使用 el-dialog，测试也验证了未调用。"
    },
    {
      "id": "D4",
      "met": false,
      "evidence": "typecheck 失败（TaskDetailProps.spec.ts 缺少 afterEach 导入、ElMessage mock 类型错误、TaskDetailProps.vue 316 行类型错误）；test 失败（TaskDetailProps.spec.ts 因 afterEach 未定义导致套件失败，TaskDetailView.spec.ts 2 个用例失败）。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/components/tasks/TaskDetailProps.spec.ts",
      "issue": "第 91 行使用 afterEach 但未从 vitest 导入，导致测试套件 ReferenceError: afterEach is not defined，整个测试文件失败。",
      "fix": "在 import 语句中加入 afterEach：import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';"
    },
    {
      "level": "P0",
      "file": "apps/web/src/components/tasks/TaskDetailProps.spec.ts",
      "issue": "第 87、88 行 vi.spyOn(ElMessage, 'success').mockImplementation(() => {}) 类型不匹配，ElMessage 的 success 方法类型为 MessageTypedFn，mockImplementation 参数类型错误导致 typecheck 失败。",
      "fix": "使用 vi.spyOn(ElMessage, 'success').mockImplementation((() => {}) as any) 或改用 vi.mock('element-plus', ...) 整体 mock ElMessage，避免类型错误。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/views/TaskDetailView.spec.ts",
      "issue": "第 74、75 行同样存在 ElMessage mock 类型错误，导致 typecheck 失败。",
      "fix": "与 TaskDetailProps.spec.ts 相同，修正 mockImplementation 类型或整体 mock ElMessage。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/components/tasks/TaskDetailProps.vue",
      "issue": "第 316 行 editValue 类型为 string | number，但 el-input-number 的 v-model 期望 number 类型，导致 typecheck 失败。",
      "fix": "将 editValue 拆分为 string 和 number 两个 ref，或对 el-input-number 使用单独 number 类型的 ref，避免类型冲突。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/views/TaskDetailView.spec.ts",
      "issue": "测试 'pending 负责人无证据表单且无开始' 失败：期望文本不包含 '提交证据'，但实际包含。原因是 showEvidencePanel 或 showEvidenceListOnly 逻辑在 pending 状态下仍渲染了提交证据按钮。",
      "fix": "检查 showEvidencePanel 与 showEvidenceListOnly 的条件，确保 pending 状态不显示提交证据表单/按钮。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/views/TaskDetailView.spec.ts",
      "issue": "测试 '草稿任务点击优先级可行内编辑并调用 PATCH' 失败：Maximum recursive updates exceeded in component <ElSelect>，说明 ElSelect 的 v-model 或事件处理导致递归更新。",
      "fix": "检查 TaskDetailProps.vue 中 ElSelect 的 v-model 绑定与 @change 处理，避免在 change 事件中触发自身更新；测试中直接 emit 事件可能触发递归，需调整组件逻辑或测试方式。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/TaskDetailView.spec.ts",
      "issue": "多个测试出现 Unhandled Rejection: Maximum recursive updates exceeded in component <ElDropdown>，可能由 ElDropdown 的 command 事件处理或测试中直接 emit 导致，影响测试稳定性。",
      "fix": "检查 ElDropdown 的使用，确保 command 事件处理不会触发响应式循环；测试中避免直接 emit 导致递归，或使用真实用户交互模拟。"
    }
  ]
}