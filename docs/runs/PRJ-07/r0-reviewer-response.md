# PRJ-07 第 0 轮 reviewer 原始回复（2026-12-16 04:34:38 北京时间）

{
  "verdict": "needs_changes",
  "summary": "typecheck 与 test 均失败，且测试文件存在类型错误与 mock 数据不完整，DoD D3 未满足；需修复测试类型与组件测试失败后重新验证。",
  "dod": [
    {
      "id": "D1",
      "met": false,
      "evidence": "规格第 9 节 DoD 未提供具体内容，无法逐条验证；且当前测试失败，不能认定满足。"
    },
    {
      "id": "D2",
      "met": false,
      "evidence": "TaskDetailView.spec.ts 中 '有 projectId 显示链接与名称' 用例失败（expected false to be true），说明规格第 7 节用例未全部通过。"
    },
    {
      "id": "D3",
      "met": false,
      "evidence": "typecheck 失败（NewTaskView.spec.ts:413 TS2352、TaskDetailView.spec.ts:177 TS2345）；test 失败（TaskDetailView.spec.ts 1 个用例失败）。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/views/NewTaskView.spec.ts",
      "issue": "第 413 行将 { query: { project_id: '1' } } 断言为 ReturnType<typeof useRoute>，类型不兼容导致 typecheck 失败。",
      "fix": "不要用 as ReturnType<typeof useRoute> 强转不完整对象；改为 mockedUseRoute.mockReturnValue({ query: { project_id: '1' } } as any) 或构造完整 RouteLocationNormalizedLoadedGeneric 对象，或使用 vi.mocked(useRoute).mockReturnValue({ query: { project_id: '1' } } as unknown as ReturnType<typeof useRoute>)。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/views/TaskDetailView.spec.ts",
      "issue": "第 177 行 mockedGetProject.mockResolvedValue({ id: 1, code: 'PRJ-001', name: '研发工作台' }) 缺少 ProjectDetail 必需字段，导致 typecheck 失败。",
      "fix": "构造完整 ProjectDetail 对象（包含 deliverables、paused_at、created_at、members 及 ProjectSummary 全部字段），或使用 as unknown as ProjectDetail 断言。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/views/TaskDetailView.spec.ts",
      "issue": "测试用例 '有 projectId 显示链接与名称' 失败：expected false to be true，说明链接或文本未按预期渲染。",
      "fix": "检查 TaskDetailView.vue 中 projectId 的渲染条件与 getProject 调用时机；确保 task.projectId 为 '1' 时 section 渲染且 router-link href 为 /projects/1，并确认 mock 的 getTaskDetail 返回对象包含 projectId 字段。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/TaskDetailView.vue",
      "issue": "projectLabel 计算属性在 projectSummary 为 null 时返回 '项目 #id'，但 getProject 失败时 projectSummary 被置为 null，导致显示 '项目 #1' 而非项目名称；测试期望失败时显示 '项目 #1'，但成功时显示名称，逻辑本身可能正确，需确认测试失败根因是否与 projectId 类型或 mock 数据有关。",
      "fix": "确保 TaskDetail 接口包含 projectId 字段且 toTaskDetail 正确映射 project_id；检查测试中 makeTask 是否包含 projectId 字段。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/api/projects.ts",
      "issue": "新增 ProjectOption 接口与 listProjectOptions 函数，但未在签名清单中体现，可能与其他模块重复定义。",
      "fix": "确认是否已有类似类型或函数，避免重复；如无则保留。"
    }
  ]
}