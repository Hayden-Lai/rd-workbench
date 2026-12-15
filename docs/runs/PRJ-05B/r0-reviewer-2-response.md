# PRJ-05B 第 0 轮 reviewer 原始回复（2026-12-16 02:35:38 北京时间）

{
  "verdict": "needs_changes",
  "summary": "lint 因未使用的 asRecord 报错失败，且测试失败（虽多为既有失败，但 D3 要求全绿，当前不满足）；另有 API 客户端类型与契约不一致、详情页为占位实现等规格符合性问题。",
  "dod": [
    {
      "id": "D1",
      "met": false,
      "evidence": "ProjectDetailView.vue 仅为「建设中」占位，未实现规格第 9 节要求的详情页右侧属性面板、成员列表、交付物等；ProjectListView 未实现「新建项目」按钮（规格要求有 project.create 权限时显示）。"
    },
    {
      "id": "D2",
      "met": false,
      "evidence": "ProjectListView.spec.ts 存在 7 个用例，但未覆盖规格第 7 节全部用例（如新建项目按钮显示/隐藏、详情页用例）；且测试断言与实现存在矛盾（见 findings）。"
    },
    {
      "id": "D3",
      "met": false,
      "evidence": "lint 失败：apps/web/src/api/projects.ts:44:10 'asRecord' is defined but never used；test 失败：多个既有测试失败（acceptance、content、dashboard、support-tier、period-ensure、work-types-options、WorkTypesView 等），虽可能为既有问题，但当前检查不通过。"
    }
  ],
  "tests_contradict_dod": true,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/api/projects.ts",
      "issue": "asRecord 函数定义但从未使用，导致 lint 报错（@typescript-eslint/no-unused-vars），D3 不满足。",
      "fix": "删除 asRecord 函数（第 44 行附近），或在实际使用处调用它。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/views/projects/ProjectListView.spec.ts",
      "issue": "测试「无 project.create 权限不显示『新建项目』按钮」断言 wrapper.text() 不包含「新建项目」，但实现中根本没有新建项目按钮，测试通过是假阳性；规格要求有 project.create 权限时显示该按钮，测试与规格矛盾。",
      "fix": "在 ProjectListView.vue 中实现「新建项目」按钮（有 project.create 权限时显示），并补充有权限时显示按钮的测试用例；同时修正该测试的断言逻辑。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/views/projects/ProjectDetailView.vue",
      "issue": "详情页仅为「建设中」占位，未实现规格要求的详情页内容（右侧属性面板、成员列表、交付物、状态等），D1 不满足。",
      "fix": "按规格实现 ProjectDetailView.vue，调用 getProject API 展示项目详情，包含右侧属性面板、成员列表、交付物等，并补充对应测试。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/api/projects.ts",
      "issue": "API 客户端类型与契约不一致：listProjects 返回类型为 ProjectSummary[]，但契约（ADR-0006）要求列表返回 { items, page, pageSize, total }；getProject 返回 ProjectDetail 但契约可能要求分页或不同结构。",
      "fix": "对照 docs/api/openapi.yaml 中 /projects 和 /projects/{id} 的实际响应结构，修正 listProjects 和 getProject 的返回类型与解析逻辑。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/projects/ProjectListView.vue",
      "issue": "状态筛选 tabs 使用本地过滤（filteredProjects），但 listProjects 调用时未传 status 参数，导致服务端筛选未生效；且测试「点『已暂停』标签只剩 paused 项目」依赖本地过滤，与 API 设计可能不符。",
      "fix": "确认规格：若状态筛选应由服务端处理，则在 load() 中传入 status 参数并移除本地过滤；若为本地过滤，则测试应 mock 不同 status 的返回。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/projects/ProjectListView.vue",
      "issue": "未使用 usePermission 或 session store 判断 project.create 权限，导致「新建项目」按钮缺失；且测试中 mountView 传入 permissions 但组件未消费。",
      "fix": "在组件中使用 usePermission() 获取 hasPermission，根据 project.create 权限显示「新建项目」按钮，并补充对应测试。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/api/projects.ts",
      "issue": "normalizeProjectSummary 等函数使用大量手写类型转换，可考虑使用 zod 或共享类型生成，减少重复代码。",
      "fix": "若项目已有 zod 校验模式，可复用；否则保持现状，但建议后续统一。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/projects/ProjectListView.vue",
      "issue": "el-table 的 row-click 与 router-link 同时存在，可能导致重复导航或事件冲突。",
      "fix": "移除 row-click 或 router-link 之一，避免重复导航。"
    }
  ]
}