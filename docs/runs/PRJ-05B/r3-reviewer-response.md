# PRJ-05B 第 3 轮 reviewer 原始回复（2026-12-16 02:28:34 北京时间）

{
  "verdict": "needs_changes",
  "summary": "四项检查中 typecheck/test/build 均失败（D3 未满足），且存在超范围写入 docs/runs/PRJ-05B/r0-frontend-prompt.md 的违规；代码本身存在 API 客户端类型与契约不一致、详情页未实现等问题。",
  "dod": [
    {
      "id": "D1",
      "met": false,
      "evidence": "规格第 9 节 DoD 无法验证：ProjectDetailView.vue 仅为占位（建设中），未实现详情页；API 客户端类型与契约不一致（见 findings）。"
    },
    {
      "id": "D2",
      "met": false,
      "evidence": "测试文件存在但无法运行（vitest 配置加载失败，缺少 @vitejs/plugin-vue-jsx），无法验证用例是否通过。"
    },
    {
      "id": "D3",
      "met": false,
      "evidence": "typecheck 失败（TS2688 缺少 @pureadmin/table/volar 和 unplugin-icons/types/vue 类型定义）；test 失败（缺少 @vitejs/plugin-vue-jsx）；build 失败（缺少 gradient-string）。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "docs/runs/PRJ-05B/r0-frontend-prompt.md",
      "issue": "超范围写入：任务卡允许写入范围仅 6 个文件，但新增了 docs/runs/PRJ-05B/r0-frontend-prompt.md（7299 行），违反 AGENTS.md「只改任务卡写入范围里的路径」硬规则。",
      "fix": "删除该文件，不纳入本次提交。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/api/projects.ts",
      "issue": "API 客户端类型与契约不一致：listProjects 返回 Promise<ProjectSummary[]>，但契约（ADR-0006）规定列表返回 { items, page, pageSize, total }；且 ProjectSummary 字段（pm_id、pm_name、member_count、task_total、task_accepted、progress、can_manage、show_points）与契约/后端实际返回字段可能不符。",
      "fix": "对照 docs/api/paths/projects.yaml 或后端实际响应，修正类型定义与返回值结构；列表应返回分页对象而非裸数组。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/views/projects/ProjectDetailView.vue",
      "issue": "详情页未实现：仅显示「建设中」占位，未实现规格要求的详情页（右侧属性面板、成员列表、交付物等）。",
      "fix": "按规格实现 ProjectDetailView.vue，调用 getProject 获取详情并渲染。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/projects/ProjectListView.vue",
      "issue": "状态筛选为纯前端过滤（filteredProjects），但 listProjects 支持 status 参数；当前实现先加载全部再前端过滤，与后端分页/筛选契约不一致，且状态 tab 计数基于全量数据。",
      "fix": "状态切换时调用 listProjects({ status }) 重新请求，或明确规格允许前端过滤；若后端支持分页，应使用后端筛选。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/projects/ProjectListView.vue",
      "issue": "无权限时显示「无权限查看项目（403）」，但路由守卫应已拦截；且 canView 为 false 时仍渲染 el-empty，可能造成双重提示。",
      "fix": "确认路由守卫行为，移除页面内冗余的 403 提示或改为统一处理。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/projects/ProjectListView.spec.ts",
      "issue": "测试用例「无 project.create 权限不显示新建项目按钮」断言 wrapper.text() 不包含「新建项目」，但页面根本没有新建项目按钮（无论权限），该断言永远通过，无法验证权限逻辑。",
      "fix": "若规格要求新建项目按钮，应实现该按钮并按权限显示；否则删除该测试或改为验证其他权限相关行为。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/api/projects.ts",
      "issue": "手写 normalize 函数（toNumber、toBoolean 等）与项目其他 API 客户端风格不一致（其他文件直接返回契约类型），且未使用 zod 校验外部数据。",
      "fix": "参考其他 api/*.ts 的写法，直接使用契约类型；如需运行时校验，使用 zod schema。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/projects/ProjectListView.vue",
      "issue": "CSS 变量 --muted、--fg-2、--surface-2、--state-success 等未在 tokens.css 中确认存在，可能导致样式失效。",
      "fix": "确认这些变量已在 styles/tokens.css 定义，或改用已有变量。"
    }
  ]
}