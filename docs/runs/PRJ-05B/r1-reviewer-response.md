# PRJ-05B 第 1 轮 reviewer 原始回复（2026-12-16 02:24:19 北京时间）

{
  "verdict": "needs_changes",
  "summary": "四项检查中 typecheck/test/build 均失败（D3 未满足），且存在超范围写入 docs/runs/PRJ-05B/r0-frontend-prompt.md 的违规；代码本身存在 API 客户端类型与契约不一致、详情页未实现等问题。",
  "dod": [
    {
      "id": "D1",
      "met": false,
      "evidence": "无法验证规格第 9 节 DoD 是否满足，因为 typecheck/test/build 失败，且 ProjectDetailView.vue 仅为占位实现，未实现规格要求的详情页功能。"
    },
    {
      "id": "D2",
      "met": false,
      "evidence": "测试文件存在但无法运行（vitest 配置加载失败，缺少 @vitejs/plugin-vue-jsx 依赖），无法确认用例是否全部通过。"
    },
    {
      "id": "D3",
      "met": false,
      "evidence": "检查结果明确显示 typecheck、test、build 均失败：typecheck 报 TS2688 缺少 @pureadmin/table/volar 和 unplugin-icons/types/vue 类型定义；test 报 ERR_MODULE_NOT_FOUND 缺少 @vitejs/plugin-vue-jsx；build 报 ERR_MODULE_NOT_FOUND 缺少 gradient-string。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "docs/runs/PRJ-05B/r0-frontend-prompt.md",
      "issue": "超范围写入：该文件不在允许写入范围内，且任务卡明确禁止输出 docs/runs/**。",
      "fix": "删除该文件，只保留允许范围内的 6 个文件。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/api/projects.ts",
      "issue": "API 客户端类型与契约不一致：ProjectSummary 中 pm_id 定义为 number，但契约中 pm_id 可能为 string；ProjectDetail 中 created_at 定义为 string，但契约中应为 ISO 8601 时间戳；listProjects 返回类型为 ProjectSummary[]，但契约中列表接口应返回 { items, page, pageSize, total } 结构。",
      "fix": "对照 docs/api/openapi.yaml 中 /projects 相关路径的响应 schema，修正类型定义；listProjects 应返回完整的列表响应对象而非仅 items 数组。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/views/projects/ProjectDetailView.vue",
      "issue": "详情页仅为占位实现（el-empty 建设中），未实现规格要求的详情页功能（右侧属性面板、成员列表、交付物等）。",
      "fix": "按规格实现完整的项目详情页，包括加载/空/错误/无权限状态、属性面板、成员列表、交付物展示等。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/api/projects.ts",
      "issue": "normalizeProjectDetail 在 row 为空对象时返回 normalizeProjectDetail({})，导致所有字段为默认值（id=0、code='' 等），可能掩盖接口错误。",
      "fix": "当 row 不是有效记录时，应抛出错误或返回明确的错误状态，而不是静默返回空对象。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/projects/ProjectListView.vue",
      "issue": "状态筛选仅在前端过滤（filteredProjects），未将 status 参数传给 listProjects 接口；规格可能要求服务端筛选。",
      "fix": "确认规格：若要求服务端筛选，应在 selectStatus 时调用 load() 并传入 status 参数；若为前端筛选，需在规格中明确。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/projects/ProjectListView.vue",
      "issue": "无权限状态未实现：页面未检查 project.view 权限，未显示无权限提示。",
      "fix": "使用 usePermission 检查 project.view 权限，无权限时显示 403 或跳转。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/api/projects.ts",
      "issue": "toBoolean 使用 Boolean(value) 会将字符串 'false' 转为 true，可能导致布尔字段解析错误。",
      "fix": "改为 value === true || value === 'true' 等严格判断。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/projects/ProjectListView.vue",
      "issue": "el-progress 的 percentage 属性直接使用 row.progress，若 progress 为负数或超过 100 可能导致显示异常。",
      "fix": "对 progress 进行边界处理（clamp 到 0-100）。"
    }
  ]
}