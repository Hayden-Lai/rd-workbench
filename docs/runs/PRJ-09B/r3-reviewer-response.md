# PRJ-09B 第 3 轮 reviewer 原始回复（2026-12-16 05:52:32 北京时间）

{
  "verdict": "needs_changes",
  "summary": "前端附件页签实现基本符合规格，但测试失败（D3 未满足），且存在下载方式绕过统一 HTTP 客户端、上传后错误处理不完整等 P1 问题。",
  "dod": [
    {
      "id": "D1",
      "met": true,
      "evidence": "ProjectAttachments.vue 实现了列表、上传、下载、删除、空态、错误态、加载态；ProjectDetailView.vue 增加附件页签并支持 query 直达。"
    },
    {
      "id": "D2",
      "met": true,
      "evidence": "ProjectAttachments.spec.ts 覆盖渲染、空态、上传按钮显隐、删除按钮显隐、下载、删除确认/取消、上传成功/失败；ProjectDetailView.spec.ts 覆盖附件页签直达与 URL 更新。"
    },
    {
      "id": "D3",
      "met": false,
      "evidence": "检查结果 test 失败，存在多个 API 测试失败（dashboard、acceptance、content-core、content-scope、support-tier、period-ensure、work-types-options 等），前端测试虽通过但整体 test 未通过。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P1",
      "file": "apps/web/src/api/projects.ts",
      "issue": "downloadProjectAttachment 直接使用 fetch 发起请求，绕过统一 HTTP 客户端 client.ts，违反 apps/web/AGENTS.md「所有 HTTP 请求只经过 src/api/client.ts」的规则。",
      "fix": "在 client.ts 中增加下载文件的方法（如 download），或在 client.ts 中暴露带 credentials 的 fetch 封装，由 downloadProjectAttachment 调用该封装，而不是直接使用 fetch。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/projects/ProjectAttachments.vue",
      "issue": "上传成功后调用 refresh()，但 refresh 内部捕获错误后仅设置 error 并弹出 ElMessage，未将 loading 状态复位；且上传成功后若 refresh 失败，用户会看到上传成功提示但列表未更新，错误处理不完整。",
      "fix": "在 refresh 中增加 loading 状态管理，或在上传成功后直接更新本地 attachments 列表，避免依赖可能失败的 refresh；确保所有异步操作有完整的错误处理和状态复位。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/projects/ProjectAttachments.vue",
      "issue": "formatDateTime 使用 new Date(value) 解析时间，未使用 Clock 注入，违反根 AGENTS.md「业务代码不得直接 new Date()/Date.now()，一律通过 Clock」的规则（前端可能无 Clock，但应使用统一时间处理方式）。",
      "fix": "若前端有统一时间处理工具，使用该工具；否则在 concerns 中说明前端时间展示的例外情况，或使用 Intl.DateTimeFormat 直接格式化 ISO 字符串。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/projects/ProjectAttachments.vue",
      "issue": "allowedExtensions 列表硬编码在组件内，若后端允许的文件类型变化，前端需同步修改，建议从后端配置或 shared 常量获取。",
      "fix": "将允许的文件扩展名列表移至 shared 或从后端接口获取，避免前后端不一致。"
    }
  ]
}