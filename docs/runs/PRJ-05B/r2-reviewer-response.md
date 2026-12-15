# PRJ-05B 第 2 轮 reviewer 原始回复（2026-12-16 02:26:32 北京时间）

{
  "verdict": "needs_changes",
  "summary": "四项检查中 typecheck/test/build 均失败（D3 未满足），且存在超范围写入 docs/runs/PRJ-05B/r0-frontend-prompt.md 的违规；代码本身存在 API 客户端类型与契约不一致、详情页未实现等问题。",
  "dod": [
    {
      "id": "D1",
      "met": false,
      "evidence": "无法验证：typecheck/test/build 失败，且详情页 ProjectDetailView.vue 仅为占位，未实现规格要求的详情页功能。"
    },
    {
      "id": "D2",
      "met": false,
      "evidence": "test 命令因缺少 @vitejs/plugin-vue-jsx 依赖而无法运行，组件测试无法执行。"
    },
    {
      "id": "D3",
      "met": false,
      "evidence": "typecheck 报 TS2688 缺少 @pureadmin/table/volar 和 unplugin-icons/types/vue 类型定义；test 报 ERR_MODULE_NOT_FOUND 缺少 @vitejs/plugin-vue-jsx；build 报 ERR_MODULE_NOT_FOUND 缺少 gradient-string。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "docs/runs/PRJ-05B/r0-frontend-prompt.md",
      "issue": "超范围写入：任务卡允许写入范围仅限 apps/web/src/api/projects.ts、apps/web/src/views/projects/ProjectListView.vue、apps/web/src/views/projects/ProjectListView.spec.ts、apps/web/src/views/projects/ProjectDetailView.vue、apps/web/src/router/modules/rdw.ts、apps/web/src/router/modules/rdw.spec.ts，但 diff 中新增了 docs/runs/PRJ-05B/r0-frontend-prompt.md（7299 行）。",
      "fix": "删除 docs/runs/PRJ-05B/r0-frontend-prompt.md，该文件不在允许写入范围内。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/views/projects/ProjectDetailView.vue",
      "issue": "详情页未实现：仅渲染「建设中」占位，未实现规格要求的项目详情页（右侧属性面板、成员列表、交付物等）。",
      "fix": "按 docs/specs/PRJ-05B.md 实现 ProjectDetailView.vue，包括加载/空/错误/无权限/提交中五态、右侧属性面板、成员列表、交付物展示等。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/api/projects.ts",
      "issue": "API 客户端类型与契约不一致：ProjectSummary 中 plan_start/plan_end 类型为 string | null，但契约中日期应为 YYYY-MM-DD 字符串；ProjectDetail 中 created_at 为 string，但契约要求 ISO 8601 时间；且未从 @rdw/shared 导入生成的 api-types.gen.ts 类型，而是手写重复类型。",
      "fix": "从 packages/shared/src/api-types.gen.ts 导入契约生成的类型，或确保手写类型与 OpenAPI 契约完全一致；日期/时间字段按契约格式处理。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/views/projects/ProjectListView.vue",
      "issue": "列表页未实现「新建项目」按钮：规格要求有 project.create 权限时显示新建按钮，但代码中完全没有该按钮。",
      "fix": "添加「新建项目」按钮，根据 hasPermission('project.create') 控制显示，并实现跳转或弹窗逻辑。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/projects/ProjectListView.vue",
      "issue": "状态筛选为纯前端过滤：listProjects 支持 status 参数，但代码中 activeStatus 仅用于前端过滤，未将 status 传给后端，导致分页/筛选语义不一致。",
      "fix": "将 activeStatus 作为 status 参数传给 listProjects，由后端筛选；或明确规格要求前端过滤。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/projects/ProjectListView.vue",
      "issue": "关键词搜索仅触发 load，但 load 中 keyword 参数未在状态变化时自动重新请求，且 clearable 清空时触发搜索但未重置 activeStatus。",
      "fix": "确保关键词变化时重新请求，清空时重置状态并重新加载。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/projects/ProjectListView.spec.ts",
      "issue": "测试用例「点『已暂停』标签只剩 paused 项目」依赖前端过滤，若改为后端筛选则测试需调整；且测试中 mock 的 listProjects 未验证 status 参数传递。",
      "fix": "根据最终实现调整测试：若改为后端筛选，mock 应验证 status 参数；若保持前端过滤，测试应验证过滤逻辑。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/api/projects.ts",
      "issue": "手写 normalize 函数冗长且易错，建议使用 zod 或契约生成的类型进行运行时校验。",
      "fix": "考虑使用 zod schema 或从 api-types.gen.ts 导入类型，减少手写转换代码。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/projects/ProjectListView.vue",
      "issue": "CSS 中使用了 --muted、--fg-2、--surface-2 等变量，需确认这些变量在 tokens.css 中已定义。",
      "fix": "确认 CSS 变量存在，或改用已定义的变量。"
    }
  ]
}