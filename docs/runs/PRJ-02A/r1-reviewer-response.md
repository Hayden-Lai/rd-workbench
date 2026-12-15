# PRJ-02A 第 1 轮 reviewer 原始回复（2026-12-15 15:25:03 北京时间）

{
  "verdict": "needs_changes",
  "summary": "实现基本符合规格，但测试文件全部跳过（18 skipped）导致 D4 未满足，且 openapi routes 检查失败（AI 模块路由缺失，虽非本任务范围但检查未通过）。",
  "dod": [
    {
      "id": "D1",
      "met": true,
      "evidence": "projects 模块包含 controller/service/repository/dto/module/project-access 共 6 个文件，app.module.ts 已注册 ProjectsModule，控制器级 @RequirePerm('project.view') 存在。"
    },
    {
      "id": "D2",
      "met": true,
      "evidence": "project-access.ts 实现可见性/can_manage/show_points 判定，列表过滤在 SQL WHERE 子句中完成（listProjectSummaries 的 WHERE 条件包含 pm_id、member、scope 判断）。"
    },
    {
      "id": "D3",
      "met": false,
      "evidence": "测试文件中有进度算例 83/71 的断言，但测试全部 skipped，未实际执行通过。"
    },
    {
      "id": "D4",
      "met": false,
      "evidence": "apitest.sh 输出显示 18 skipped (18)，测试未实际运行。"
    },
    {
      "id": "D5",
      "met": false,
      "evidence": "check-openapi-routes.mjs 失败，报告 AI 模块 3 条路由缺失（虽非本任务写入范围，但检查未通过）。"
    },
    {
      "id": "D6",
      "met": true,
      "evidence": "lint/typecheck/test/build 均通过（test 通过是因为 skipped 不计失败）。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/api/test/projects-read.spec.ts",
      "issue": "测试文件全部 18 个用例被跳过（18 skipped），导致 D3/D4 未实际验证。可能原因：测试文件被 describe.skip 包裹、或 apitest.sh 脚本传入了跳过参数、或测试环境未正确初始化。",
      "fix": "检查测试文件是否有 describe.skip/it.skip 或全局跳过配置；确认 apitest.sh 执行方式正确；确保测试实际运行并全部通过。"
    },
    {
      "level": "P1",
      "file": "apps/api/src/modules/projects/projects.service.ts",
      "issue": "list 方法返回 { items } 但缺少 page/pageSize/total 分页字段，与 AGENTS.md 列表响应约定（{items,page,pageSize,total}）不一致。",
      "fix": "确认规格 PRJ-02A 是否要求分页；若要求，补充分页参数与 total 查询；若规格明确不分页，需在契约中说明并确认与全局约定不冲突。"
    },
    {
      "level": "P1",
      "file": "apps/api/src/modules/projects/projects.repository.ts",
      "issue": "keyword 模糊匹配使用 LIKE $6 ESCAPE '\\\\'，但传入的 keyword 未做 % 或 _ 转义，用户输入 % 会匹配所有记录。",
      "fix": "在 service 层对 keyword 进行 LIKE 特殊字符转义（% → \\%，_ → \\_），或使用更安全的匹配方式。"
    },
    {
      "level": "P2",
      "file": "apps/api/src/modules/projects/projects.repository.ts",
      "issue": "listProjectSummaries 和 findProjectDetail 中进度计算 SQL 重复，可提取为公共 CTE 或视图。",
      "fix": "可延后优化，提取公共进度计算逻辑减少重复。"
    },
    {
      "level": "P2",
      "file": "apps/api/src/modules/projects/projects.service.ts",
      "issue": "getAccess 方法未被 controller 使用，可能是为后续任务预留，但当前属于死代码。",
      "fix": "若后续任务需要可保留，否则移除；或添加注释说明用途。"
    }
  ]
}