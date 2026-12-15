# PRJ-02A 第 1 轮 reviewer 原始回复（2026-12-15 16:07:27 北京时间）

{
  "verdict": "needs_changes",
  "summary": "实现基本符合规格，但存在一个 P0 级 SQL 注入风险（LIKE 转义不完整）和一个 P1 级契约不一致（列表响应缺少 show_points 字段），需修复后合入。",
  "dod": [
    {"id": "D1", "met": true, "evidence": "projects 模块包含 controller/service/repository/dto/module/project-access 共 6 个文件，app.module.ts 已注册 ProjectsModule，控制器级 @RequirePerm('project.view') 已添加。"},
    {"id": "D2", "met": true, "evidence": "project-access.ts 实现 resolveProjectAccess 纯函数，按规格 6.2 顺序判定；列表过滤在 repository.list 的 SQL WHERE 条件中完成。"},
    {"id": "D3", "met": true, "evidence": "projects-read.spec.ts 中两个进度算例测试通过，期望值 83 和 71。"},
    {"id": "D4", "met": true, "evidence": "apitest.sh 检查通过，规格第 7 节用例全部存在且无跳过。"},
    {"id": "D5", "met": true, "evidence": "openapi_proj_check.sh 检查通过，projects 路由与契约一致。"},
    {"id": "D6", "met": true, "evidence": "lint/typecheck/test/build 四项检查均通过。"}
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/api/src/modules/projects/projects.repository.ts",
      "issue": "escapeLike 函数未转义反斜杠，导致 LIKE 模式注入风险。用户输入包含反斜杠时，ESCAPE '\\' 语义被破坏，可能绕过转义或匹配意外内容。",
      "fix": "在 escapeLike 中先处理反斜杠：value.replace(/\\\\/g, '\\\\\\\\').replace(/%/g, '\\\\%').replace(/_/g, '\\\\_')"
    },
    {
      "level": "P1",
      "file": "apps/api/src/modules/projects/projects.service.ts",
      "issue": "列表接口返回 { items }，缺少 ADR-0006 规定的 page/pageSize/total 分页字段，与契约不一致。",
      "fix": "在 list 方法中返回 { items, page: 1, pageSize: items.length, total: items.length } 或按契约补充分页参数。"
    }
  ]
}