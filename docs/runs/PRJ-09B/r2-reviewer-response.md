# PRJ-09B 第 2 轮 reviewer 原始回复（2026-12-16 05:48:43 北京时间）

{
  "verdict": "needs_changes",
  "summary": "前端附件页签实现基本符合规格，但测试失败（D3 未满足），且存在下载方式绕过统一 HTTP 客户端、上传后错误处理不完整等 P1 问题。",
  "dod": [
    {
      "id": "D1",
      "met": true,
      "evidence": "ProjectAttachments.vue 实现了列表、上传、下载、删除、空态、错误态、加载态；ProjectDetailView.vue 新增附件页签并支持 ?tab=attachments 直达。"
    },
    {
      "id": "D2",
      "met": true,
      "evidence": "ProjectAttachments.spec.ts 覆盖渲染、空态、上传按钮显隐、删除按钮显隐、下载、删除确认/取消、上传成功/失败；ProjectDetailView.spec.ts 新增附件页签直达与 URL query 更新用例。"
    },
    {
      "id": "D3",
      "met": false,
      "evidence": "pnpm test 失败：apps/api 多个测试失败（dashboard、content-core、acceptance、content-scope、support-tier、period-ensure、work-types-options），但失败根因不在本任务改动范围（前端文件），需确认是否为本任务引入或环境问题。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P1",
      "file": "apps/web/src/api/projects.ts",
      "issue": "downloadProjectAttachment 使用 window.open 直接打开 /api/... 下载链接，绕过统一 HTTP 客户端 client.ts，违反 apps/web/AGENTS.md「所有 HTTP 请求只经过 src/api/client.ts」的规则。",
      "fix": "改为通过 client.ts 的 request 方法发起下载请求（如使用 fetch 获取 blob 后触发下载），或使用已有的下载工具函数（若存在），确保所有 HTTP 请求统一经过 client.ts。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/projects/ProjectAttachments.vue",
      "issue": "上传成功后调用 refresh()，但 refresh() 内部捕获错误后仅显示 ElMessage.error，未将错误状态反映到 UI（如 error ref），导致上传成功后列表刷新失败时用户看到的是旧列表且无重试入口。",
      "fix": "在 refresh() 中设置 error ref 或提供重试按钮，确保刷新失败时用户有明确的错误反馈和重试途径。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/projects/ProjectAttachments.vue",
      "issue": "formatDateTime 使用 new Date(value) 解析时间，未通过 Clock 注入，违反根 AGENTS.md「业务代码不得直接 new Date()」的规则（前端可能不适用，但建议统一）。",
      "fix": "若前端有统一的日期格式化工具，建议复用；否则可保留，但需确认前端规则是否要求 Clock 注入。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/projects/ProjectAttachments.vue",
      "issue": "allowedExtensions 硬编码在组件内，若后端允许的文件类型变化，前端需同步修改，建议从后端配置或 shared 常量获取。",
      "fix": "将允许的文件扩展名列表移至 shared 或从后端接口获取，避免前后端不一致。"
    }
  ]
}