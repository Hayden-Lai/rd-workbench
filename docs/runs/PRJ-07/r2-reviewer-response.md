# PRJ-07 第 2 轮 reviewer 原始回复（2026-12-16 04:42:30 北京时间）

{
  "verdict": "needs_changes",
  "summary": "PRJ-07 前端实现基本符合规格，但 TaskDetailView 测试失败（project link 用例），且存在类型/契约不一致与测试脆弱点，需修复后重新验证。",
  "dod": [
    {
      "id": "D1",
      "met": false,
      "evidence": "规格第 9 节 DoD 未完全满足：TaskDetailView 测试失败，且 Task 接口 projectId 类型与后端契约不一致。"
    },
    {
      "id": "D2",
      "met": false,
      "evidence": "规格第 7 节用例未全部通过：TaskDetailView.spec.ts 中 '有 projectId 显示链接与名称' 用例失败。"
    },
    {
      "id": "D3",
      "met": false,
      "evidence": "pnpm test 失败（TaskDetailView.spec.ts 1 个用例失败），其余 lint/typecheck/build 通过。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/views/TaskDetailView.spec.ts",
      "issue": "测试用例 '有 projectId 显示链接与名称' 失败：expected false to be true。原因是 RouterLinkStub 渲染的 href 属性与测试期望的 '/projects/1' 不一致，或 getProject mock 未正确返回。",
      "fix": "检查 RouterLinkStub 的渲染行为，确保 link.exists() 为 true；或改用更稳定的断言方式（如检查 router-link 组件的 to 属性）。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/api/tasks.ts",
      "issue": "Task 接口新增 projectId?: string | null，但后端契约中 project_id 为 number | null，前端将其转换为 string 与后端类型不一致。",
      "fix": "将 Task.projectId 类型改为 number | null，并在 toTask 中直接使用 row.project_id，避免不必要的类型转换。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/api/tasks.ts",
      "issue": "CreateTaskInput 新增 project_id?: number | null，但 createTask 函数中条件展开逻辑复杂，且与后端契约字段命名风格不一致（其他字段为 camelCase）。",
      "fix": "统一字段命名风格，或明确说明 project_id 为后端 snake_case 字段，避免混淆。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/NewTaskView.vue",
      "issue": "loadProjectOptions 中权限判断使用 sessionStore.hasPermission('project.view')，但测试中 session.permissions 包含 'project.view'，实际权限码可能为 'project.view' 或 'project:view'，需确认。",
      "fix": "确认权限码格式，确保与后端一致。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/NewTaskView.spec.ts",
      "issue": "测试中通过 findAllComponents({ name: 'ElSelect' })[3] 获取项目下拉框，依赖组件顺序，脆弱。",
      "fix": "使用更稳定的选择器（如 data-testid 或 ref）定位项目下拉框。"
    }
  ]
}