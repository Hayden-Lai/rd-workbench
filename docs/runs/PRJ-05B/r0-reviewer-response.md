# PRJ-05B 第 0 轮 reviewer 原始回复（2026-12-16 02:22:28 北京时间）

{
  "verdict": "needs_changes",
  "summary": "四项检查中 typecheck/test/build 均失败，D3 未满足；且存在超范围写入 docs/runs/PRJ-05B/r0-frontend-prompt.md 的违规。",
  "dod": [
    {
      "id": "D1",
      "met": false,
      "evidence": "无法验证规格第 9 节 DoD，因 typecheck/test/build 失败，且 diff 中未提供 docs/specs/PRJ-05B.md 内容，无法逐条核对。"
    },
    {
      "id": "D2",
      "met": false,
      "evidence": "组件测试文件存在，但 test 命令因缺少 @vitejs/plugin-vue-jsx 依赖而无法运行，无法确认用例全部通过。"
    },
    {
      "id": "D3",
      "met": false,
      "evidence": "检查结果明确显示 typecheck、test、build 均失败。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/router/modules/rdw.spec.ts",
      "issue": "测试文件被修改，但任务卡要求实现步骤中测试文件只读（AGENTS.md 第 3 节）。",
      "fix": "恢复 rdw.spec.ts 原有内容，不得修改已有测试用例；新增路由的测试应另行处理或由总管决定。"
    },
    {
      "level": "P0",
      "file": "docs/runs/PRJ-05B/r0-frontend-prompt.md",
      "issue": "写入范围外文件，违反任务卡允许写入范围。",
      "fix": "删除该文件，仅保留允许范围内的 6 个文件。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/api/projects.ts",
      "issue": "类型定义与 packages/shared 生成的 api-types.gen.ts 不一致，且未引用 shared 类型，违反 apps/web/AGENTS.md 第 1 节「类型引用 packages/shared 生成的 api-types.gen.ts」。",
      "fix": "从 @rdw/shared 导入项目相关类型，删除本地重复定义；若 shared 中无对应类型，需先修改契约并生成。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/views/projects/ProjectListView.vue",
      "issue": "使用 usePermission 的 hasPermission 判断 project.view，但路由 meta.roles 已声明 project.view，页面内重复判断可能导致无权限时显示 403 而非路由守卫拦截，与模板现有页面行为不一致。",
      "fix": "移除页面内 canView 判断，依赖路由守卫处理权限；或与模板现有页面保持一致。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/projects/ProjectListView.vue",
      "issue": "状态筛选仅在前端过滤，未将 status 参数传给 listProjects，与 API 客户端定义的 status 参数不一致，且后端可能已支持服务端筛选。",
      "fix": "将 activeStatus 作为 status 参数传给 listProjects，或明确规格要求前端过滤。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/projects/ProjectListView.vue",
      "issue": "关键词搜索仅在回车时触发，未实现防抖或输入即搜，与模板现有页面交互可能不一致。",
      "fix": "根据规格确认搜索交互，若需输入即搜则添加防抖。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/projects/ProjectListView.vue",
      "issue": "el-progress 的 percentage 直接使用 row.progress，若后端返回 0-1 小数则显示错误；需确认数据格式。",
      "fix": "根据契约确认 progress 字段范围，必要时转换。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/api/projects.ts",
      "issue": "normalizeProjectDetail 在 row 非对象时返回空对象构造的详情，可能掩盖接口错误。",
      "fix": "建议在 getProject 中直接抛出错误或返回明确错误状态。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/projects/ProjectListView.vue",
      "issue": "状态标签使用原生 button 而非 Element Plus 组件，与模板风格可能不一致。",
      "fix": "考虑使用 el-tabs 或 el-radio-group 保持一致性。"
    }
  ]
}