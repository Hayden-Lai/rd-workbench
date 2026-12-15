# PRJ-03B 第 0 轮 reviewer 原始回复（2026-12-15 18:56:13 北京时间）

{
  "verdict": "needs_changes",
  "summary": "实现基本符合规格，但 lint/typecheck/build 三项检查失败（prefer-const 与 month 可能为 undefined），必须修复后才能合入。",
  "dod": [
    {
      "id": "D1",
      "met": true,
      "evidence": "规格第 9 节 DoD 对应的 pause/resume/cancel 接口、工作日平移、跨月任务手动调整、取消未验收任务等逻辑均已实现，并有对应测试覆盖。"
    },
    {
      "id": "D2",
      "met": true,
      "evidence": "apitest.sh test/projects-status-b.spec.ts 通过，测试文件无 skip/only。"
    },
    {
      "id": "D3",
      "met": true,
      "evidence": "projects-read、projects-write、projects-status-a 均通过。"
    },
    {
      "id": "D4",
      "met": true,
      "evidence": "openapi_proj_check.sh 通过，projects 路由与契约一致。"
    },
    {
      "id": "D5",
      "met": false,
      "evidence": "lint 失败（3 个 prefer-const 错误）；typecheck 失败（project-workdays.ts 与测试中 month 可能为 undefined）；build 失败（同 typecheck 错误）。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/api/src/modules/projects/projects.service.ts",
      "issue": "lint 报错：shiftedTaskIds、needsManualAdjust、cancelledTaskIds 声明为 let 但从未重新赋值，应使用 const。",
      "fix": "将第 517、518、651 行的 let 改为 const。"
    },
    {
      "level": "P0",
      "file": "apps/api/src/modules/projects/project-workdays.ts",
      "issue": "typecheck 报错：parseDate 中解构出的 month 可能为 undefined，传给 Date.UTC 导致 TS2769/TS18048。",
      "fix": "在 parseDate 中对 year/month/day 判空或给默认值，例如：const [year, month, day] = dateStr.split('-').map(Number); if (year === undefined || month === undefined || day === undefined) throw new Error('无效日期'); 或使用 Number.isNaN 校验。"
    },
    {
      "level": "P0",
      "file": "apps/api/test/projects-status-b.spec.ts",
      "issue": "typecheck 报错：第 141 行 parseDateUtc 中 month 可能为 undefined，传给 Date.UTC 导致 TS2769/TS18048。",
      "fix": "与 project-workdays.ts 相同，对解构结果判空或给默认值。"
    }
  ]
}