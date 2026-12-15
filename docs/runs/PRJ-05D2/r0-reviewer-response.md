# PRJ-05D2 第 0 轮 reviewer 原始回复（2026-12-16 03:40:46 北京时间）

{
  "verdict": "needs_changes",
  "summary": "四项检查中 lint、typecheck、test 均失败，存在未使用导入、类型不匹配及组件测试失败，需修复后才能合入。",
  "dod": [
    {
      "id": "D1",
      "met": false,
      "evidence": "规格第 9 节 DoD 未完全满足：lint/typecheck/test 失败，且 ProjectStatusDialog 测试存在失败用例。"
    },
    {
      "id": "D2",
      "met": false,
      "evidence": "规格第 7 节用例未全部通过：ProjectStatusDialog.spec.ts 中 'resume needs_manual_adjust 点知道了关闭' 失败。"
    },
    {
      "id": "D3",
      "met": false,
      "evidence": "pnpm lint 失败（5 个未使用变量错误），pnpm typecheck 失败（ProjectDetailView.vue:768 类型错误），pnpm test 失败（多个测试失败）。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/views/projects/ProjectDetailView.vue",
      "issue": "typecheck 失败：第 768 行将 el-table 的 DefaultRow 类型直接传给 handleRemoveMember(row)，而该函数要求 ProjectMember 类型。",
      "fix": "在模板中显式声明 row 类型或使用类型断言：`@click=\"handleRemoveMember(row as ProjectMember)\"`，或在 script 中定义 `function handleRemoveMember(row: ProjectMember)` 并确保模板传入正确类型。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/views/projects/ProjectDetailView.vue",
      "issue": "lint 失败：导入了 cancelProject、completeProject、pauseProject、reopenProject、resumeProject 但未在组件中使用（这些操作通过 ProjectStatusDialog 子组件调用）。",
      "fix": "从 import 中移除这些未使用的函数，仅保留实际使用的 API。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/views/projects/ProjectStatusDialog.spec.ts",
      "issue": "测试失败：'resume needs_manual_adjust 点知道了关闭' 期望点击「知道了」后 dialogElement() 为 null，但实际仍存在。可能因为 el-dialog 关闭动画或 teleport 未及时移除。",
      "fix": "在断言前增加 await nextTick() 或使用 flushPromises 等待 DOM 更新；或检查 closeManualAdjust 是否正确触发 visible.value = false 且 el-dialog 的 destroy-on-close 生效。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/projects/ProjectDetailView.vue",
      "issue": "交付物勾选更新使用 updateProject 整体提交 deliverables，若项目有多个交付物且并发操作可能覆盖其他字段；且未做乐观锁或版本控制。",
      "fix": "确认后端 updateProject 是否支持部分更新且无并发问题；若需并发安全，应使用版本号或仅提交变更的交付物。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/projects/ProjectDetailView.vue",
      "issue": "删除项目使用 confirmDanger 但未处理 404 或权限错误，且删除后直接跳转列表，若删除失败用户停留在当前页但无明确反馈。",
      "fix": "在 catch 中根据 ApiError 的 code 显示具体错误信息，并保持当前页面状态。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/projects/ProjectDetailView.vue",
      "issue": "成员添加弹窗中 memberOptionsError 显示在 el-select 的 empty 插槽中，但若加载失败且已有选项时不会显示错误。",
      "fix": "可考虑在弹窗顶部或表单下方显示错误提示，确保用户能看到加载失败原因。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/projects/ProjectStatusDialog.vue",
      "issue": "原因校验仅在前端做长度检查，后端应有对应校验；前端 maxlength=500 与后端可能不一致。",
      "fix": "确认后端对 reason 字段的长度限制与前端一致，避免前端通过但后端 422。"
    }
  ]
}