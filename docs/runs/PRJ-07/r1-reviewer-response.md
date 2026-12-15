# PRJ-07 第 1 轮 reviewer 原始回复（2026-12-16 04:38:39 北京时间）

{
  "verdict": "needs_changes",
  "summary": "PRJ-07 前端实现基本符合规格，但 TaskDetailView 测试失败（project link 用例），且存在类型/契约不一致与测试脆弱点，需修复后重新验证。",
  "dod": [
    {
      "id": "D1",
      "met": false,
      "evidence": "规格第 9 节 DoD 未提供原文，无法逐条核对；但实现覆盖了新建任务选择所属项目、任务详情显示所属项目两个核心需求。"
    },
    {
      "id": "D2",
      "met": false,
      "evidence": "规格第 7 节用例未提供原文；新增测试存在 1 个失败（task detail project link > 有 projectId 显示链接与名称）。"
    },
    {
      "id": "D3",
      "met": false,
      "evidence": "lint、typecheck、build 通过，但 test 失败（TaskDetailView.spec.ts 1 个用例失败）。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/views/TaskDetailView.spec.ts",
      "issue": "测试用例「有 projectId 显示链接与名称」失败：expected false to be true。原因是 RouterLink stub 模板为 '<a :href=\"to\"><slot /></a>'，但组件实际使用 router-link 的 to 属性，stub 未正确渲染 href，导致 find('a[href=\"/projects/1\"]') 找不到元素。",
      "fix": "将 RouterLink stub 改为 '<a :href=\"to\"><slot /></a>' 无法匹配 router-link 的 to 属性传递方式；应改为 '<a :href=\"to\"><slot /></a>' 并确保 to 被正确绑定，或直接使用 '<a><slot /></a>' 并断言文本内容，或使用 RouterLinkStub 并检查 props('to')。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/api/tasks.ts",
      "issue": "Task 接口新增 projectId?: string | null，但 TaskApiRow 中 project_id 为 number | null，toTask 将其转换为 string。这与后端实际返回类型（number）不一致，且 TaskDetail 继承 Task 后 projectId 类型为 string，但 getProject 接受 string | number，类型上可接受但语义混乱。",
      "fix": "统一 projectId 类型为 number | null，或保持 string 但明确注释转换原因；建议与后端契约对齐，使用 number | null。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/NewTaskView.vue",
      "issue": "showProjectSelect 依赖 projectOptionsLoaded 和 projectOptions.length > 0，当用户无 project.view 权限时 projectOptionsLoaded 为 false，下拉不显示；但规格可能要求无权限时也显示但禁用或隐藏，需确认。",
      "fix": "确认规格对无权限时的行为要求；若需隐藏则当前实现正确，若需显示但禁用则需调整。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/NewTaskView.spec.ts",
      "issue": "测试中使用 setElSelectValue(wrapper, 3, 'PRJ-001 研发工作台') 依赖下拉选项顺序，脆弱且可读性差。",
      "fix": "建议通过 label 或 value 查找选项，或使用更稳定的选择器。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/TaskDetailView.vue",
      "issue": "projectLabel 在 getProject 失败时显示「项目 #id」，但未处理 projectId 为 0 或空字符串的情况（当前用 !projectIdValue 判断，0 会被视为空）。",
      "fix": "使用 projectIdValue === null || projectIdValue === undefined 判断，避免 0 被误判。"
    }
  ]
}