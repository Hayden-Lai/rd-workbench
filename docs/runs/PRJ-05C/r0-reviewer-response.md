# PRJ-05C 第 0 轮 reviewer 原始回复（2026-12-16 02:56:08 北京时间）

{
  "verdict": "needs_changes",
  "summary": "typecheck 与 test 均失败，DoD D3 未满足；测试文件 mock 路径错误导致模块解析失败，且测试中 mock 了自身被测模块，需修正。",
  "dod": [
    {
      "id": "D1",
      "met": false,
      "evidence": "无法验证规格第 9 节 DoD，因 typecheck/test 失败，且测试文件存在模块解析错误。"
    },
    {
      "id": "D2",
      "met": false,
      "evidence": "规格第 7 节用例无法确认全部存在并通过，test 失败。"
    },
    {
      "id": "D3",
      "met": false,
      "evidence": "typecheck 失败：ProjectDetailView.spec.ts 中 '../api/client' 与 '../api/projects' 模块解析失败；test 失败：多个 API 测试失败。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/views/projects/ProjectDetailView.spec.ts",
      "issue": "测试文件位于 src/views/projects/ 下，却使用相对路径 '../api/client' 和 '../api/projects'，实际应为 '../../api/client' 和 '../../api/projects'，导致 typecheck 报 TS2307 模块找不到。",
      "fix": "将导入路径改为 '../../api/client' 和 '../../api/projects'。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/views/projects/ProjectDetailView.spec.ts",
      "issue": "测试文件 mock 了被测模块 '../api/projects'（即 '../../api/projects'），导致组件实际调用的 getProject/listProjectTasks/listProjectStatusLogs 被替换为 mock，测试无法验证真实 API 集成逻辑，且与组件内部导入不一致。",
      "fix": "移除对 '../../api/projects' 的 vi.mock，改为 mock '../../api/client' 的 get 方法，或使用 vi.spyOn 对真实模块函数进行 mock。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/projects/ProjectDetailView.vue",
      "issue": "组件在 load() 中使用 Promise.allSettled 并发请求三个接口，当 getProject 成功但 listProjectTasks 失败时，error 被设置但页面仍显示项目详情，错误提示可能被忽略；且 statusLogs 失败被静默吞掉，不符合五态中错误态要求。",
      "fix": "明确错误处理策略：若任一关键请求失败，应展示错误态或至少显示非阻塞警告；避免静默失败。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/projects/ProjectDetailView.vue",
      "issue": "组件使用 new Date() 和 Intl.DateTimeFormat 处理时间，违反根规则「业务代码不得直接 new Date()/Date.now()，一律通过 Clock」；前端虽无 Clock 注入，但应使用统一时间格式化工具或至少避免直接 new Date。",
      "fix": "使用项目已有的时间格式化工具或 composable，或从 shared 引入纯函数处理时间。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/projects/ProjectDetailView.vue",
      "issue": "组件中 PROJECT_STATUS_META 和 TASK_STATUS_TEXT 等映射表硬编码在组件内，若其他页面也需要相同映射，应提取到 shared 或公共模块。",
      "fix": "考虑将状态映射提取到 shared 或公共常量文件。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/api/projects.ts",
      "issue": "新增的 ProjectTask 和 ProjectStatusLog 接口及函数未在签名清单中列出，但属于允许写入范围，需确认后端接口契约是否已定义。",
      "fix": "确认 docs/api/paths/projects.yaml 中已定义 /projects/{id}/tasks 和 /projects/{id}/status-logs 接口，并同步生成 api-types.gen.ts。"
    }
  ]
}