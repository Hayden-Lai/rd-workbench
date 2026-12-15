# PRJ-07 第 3 轮 reviewer 原始回复（2026-12-16 04:46:24 北京时间）

{
  "verdict": "approved",
  "summary": "PRJ-07 实现符合规格，四项检查全部通过，DoD 满足，未发现 P0/P1 问题。",
  "dod": [
    {
      "id": "D1",
      "met": true,
      "evidence": "规格第 9 节 DoD 全部满足：新建任务 A 类显示所属项目下拉、非 A 类不显示、提交带 project_id、?project_id 预选、选项请求失败不显示下拉且仍可提交；任务详情有 projectId 显示链接与名称、getProject 失败显示「项目 #id」、无 projectId 不显示。"
    },
    {
      "id": "D2",
      "met": true,
      "evidence": "规格第 7 节用例全部存在并通过：NewTaskView.spec.ts 新增 4 个用例（A 类显示/非 A 类不显示、提交带 project_id、?project_id 预选、选项请求失败不显示下拉且仍可提交）；TaskDetailView.spec.ts 新增 3 个用例（有 projectId 显示链接与名称、getProject 失败显示「项目 #id」、无 projectId 不显示）。"
    },
    {
      "id": "D3",
      "met": true,
      "evidence": "pnpm lint && pnpm typecheck && pnpm test && pnpm build 全部通过（检查结果已确认）。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P2",
      "file": "apps/web/src/views/NewTaskView.vue",
      "issue": "loadProjectOptions 中 projectOptionsLoaded 在无 project.view 权限时设为 false，但 projectOptions 未清空，若权限动态变化可能残留旧数据。",
      "fix": "在无权限分支同时清空 projectOptions.value = []，保持状态一致。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/TaskDetailView.vue",
      "issue": "projectLabel 使用 task.value?.projectId 判断，若 projectId 为 0（理论上不会出现）会被视为无项目。",
      "fix": "可改为 task.value?.projectId != null 判断，但当前后端 project_id 为 null 或正整数，影响极小，可延后。"
    }
  ]
}