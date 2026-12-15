# PRJ-02A 第 1 轮 reviewer 原始回复（2026-12-15 15:44:27 北京时间）

{
  "verdict": "needs_changes",
  "summary": "实现基本符合规格，但 D5 契约检查失败（projects 路由在 openapi.yaml 中缺失），且列表接口未按 ADR-0006 返回分页字段，存在 P0/P1 问题。",
  "dod": [
    {
      "id": "D1",
      "met": true,
      "evidence": "projects 模块包含 controller/service/repository/dto/module/access 6 个文件，app.module.ts 已注册 ProjectsModule，控制器级 @RequirePerm('project.view') 存在。"
    },
    {
      "id": "D2",
      "met": true,
      "evidence": "project-access.ts 实现可见性/can_manage/show_points 判定，列表过滤在 SQL 中完成（PROJECT_LIST_SQL 的 WHERE 子句）。"
    },
    {
      "id": "D3",
      "met": true,
      "evidence": "projects-read.spec.ts 中进度算例 1 期望 83、算例 2 期望 71，测试通过。"
    },
    {
      "id": "D4",
      "met": true,
      "evidence": "apitest.sh 运行 projects-read.spec.ts 通过，无跳过。"
    },
    {
      "id": "D5",
      "met": false,
      "evidence": "openapi_proj_check.sh 失败：projects 路由在 openapi.yaml 中缺失。"
    },
    {
      "id": "D6",
      "met": true,
      "evidence": "lint/typecheck/test/build 均通过。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "docs/api/paths/projects.yaml",
      "issue": "projects.yaml 已创建但未合并到 openapi.yaml，导致 D5 契约检查失败。",
      "fix": "运行 node scripts/openapi-merge.mjs 重新生成 docs/api/openapi.yaml，确保 projects 路由出现在合并结果中。"
    },
    {
      "level": "P1",
      "file": "apps/api/src/modules/projects/projects.service.ts",
      "issue": "list 方法返回对象缺少 page/pageSize/total 字段，违反 ADR-0006 列表响应格式。",
      "fix": "在 list 返回对象中补充 page、pageSize、total 字段（当前仅返回 items）。"
    }
  ]
}