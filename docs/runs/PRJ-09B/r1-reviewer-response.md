# PRJ-09B 第 1 轮 reviewer 原始回复（2026-12-16 05:44:22 北京时间）

{
  "verdict": "needs_changes",
  "summary": "前端附件页签实现基本符合规格，但测试失败（D3 未满足），且存在下载方式绕过统一 HTTP 客户端、上传后错误处理不完整等 P1 问题。",
  "dod": [
    {
      "id": "D1",
      "met": true,
      "evidence": "ProjectAttachments.vue 实现了列表、上传、下载、删除、五态（加载/空/错误/提交中），can_upload 控制按钮显隐；ProjectDetailView.vue 新增 attachments 页签并支持 ?tab=attachments 直达。"
    },
    {
      "id": "D2",
      "met": true,
      "evidence": "ProjectAttachments.spec.ts 新增 12 个用例覆盖渲染、空态、按钮显隐、下载、删除确认/取消、上传成功/失败；ProjectDetailView.spec.ts 新增 2 个用例覆盖页签直达与 URL query 更新。"
    },
    {
      "id": "D3",
      "met": false,
      "evidence": "检查结果中 test 失败：apps/api 多个测试文件失败（dashboard、content-core、acceptance、content-scope、support-tier、period-ensure、work-types-options），虽非本任务改动引起，但 DoD 要求 pnpm test 全绿，当前不满足。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P1",
      "file": "apps/web/src/api/projects.ts",
      "issue": "downloadProjectAttachment 使用 window.open 直接打开 /api 路径，绕过统一 HTTP 客户端 client.ts，违反 apps/web/AGENTS.md「所有 HTTP 请求只经过 src/api/client.ts」的规则，且无法携带 Cookie 会话（若认证依赖 httpOnly Cookie，window.open 会携带，但无法处理 401 跳转与错误提示）。",
      "fix": "改用 client.ts 的 request 方法以 blob 方式下载，或至少通过 client.ts 发起请求获取文件流后触发浏览器下载；若需保持 window.open，需在任务卡中明确豁免并说明理由。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/projects/ProjectAttachments.vue",
      "issue": "handleFileChange 中上传成功后调用 load()，但 load() 内部 catch 吞掉错误仅设置 error.value，上传成功提示已显示但列表刷新失败时用户无感知；且 load() 会重置 loading 状态导致表格闪烁。",
      "fix": "上传成功后单独刷新列表（不重置 loading），或捕获 load 失败时给出错误提示；建议将 load 拆分为 loadInitial 与 refresh 两个函数。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/projects/ProjectAttachments.vue",
      "issue": "formatDateTime 使用 new Date(value) 解析时间，业务代码直接使用 Date 对象，违反根 AGENTS.md「业务代码不得直接 new Date()/Date.now()，一律通过 Clock」的规则（前端虽无 Clock 注入，但应使用统一的时间格式化工具）。",
      "fix": "使用项目已有的时间格式化工具或 composable，避免在组件内直接 new Date。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/projects/ProjectAttachments.vue",
      "issue": "toProjectAttachment 对 row 的字段类型校验过于严格（要求 id、size、uploaded_by 必须是 number），若后端返回字符串数字（如 pg 返回 bigint 为字符串）会导致解析失败，附件无法操作。",
      "fix": "复用 projects.ts 中已有的 toNumber/toText 等宽松转换函数，或放宽类型校验以兼容字符串数字。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/projects/ProjectAttachments.spec.ts",
      "issue": "测试中 vi.mock('element-plus') 仅 mock 了 ElMessage，但组件还使用了 el-button、el-table 等组件，若 Element Plus 未全量注册会导致测试失败；当前测试通过说明环境已全量注册，但 mock 方式不够健壮。",
      "fix": "保持现状即可，或改为只 mock ElMessage 而不 mock 整个 element-plus 模块。"
    }
  ]
}