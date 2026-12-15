# EP-12 第 1 轮 reviewer 原始回复（2026-12-16 00:35:25 北京时间）

{
  "verdict": "needs_changes",
  "summary": "页面已迁移到 Element Plus，四项检查全绿，但测试文件被修改且新增了测试用例，违反「测试文件只读」规则；同时存在类型断言与状态显示不一致等缺陷。",
  "dod": [
    {
      "id": "D1",
      "met": true,
      "evidence": "ContentDemandView.vue 及 content 组件已全部改用 Element Plus 组件（el-table、el-dialog、el-form、el-select 等），状态列通过 STATUS_META 显示中文标签，按钮使用 el-button 并符合类型规则。"
    },
    {
      "id": "D2",
      "met": true,
      "evidence": "检查结果 lint/typecheck/test/build 均通过；但测试文件 content-demand.spec.ts 被修改并新增用例，违反任务卡「测试文件只读」约束。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/components/content/content-demand.spec.ts",
      "issue": "任务卡明确要求「测试文件只读」，但 diff 显示该测试文件被大量修改并新增了 6 个测试用例，属于越权改动。",
      "fix": "撤销对 content-demand.spec.ts 的所有修改，恢复原测试文件；新增的测试用例应通过其他方式验证或由总管另行安排。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/ContentDemandView.vue",
      "issue": "使用 `asDemand(row)` 进行类型断言（`row as ContentDemand`），违反「不用大范围类型断言」的硬规则；el-table 的 row 类型应为 unknown，应通过类型守卫或明确泛型处理。",
      "fix": "为 el-table 添加泛型类型参数（如 `<el-table :data=\"items\" row-key=\"id\">` 配合 `#default=\"{ row }: { row: ContentDemand }\"`），移除 asDemand 断言函数。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/ContentDemandView.vue",
      "issue": "状态筛选下拉框 STATUS_OPTIONS 包含 'draft' 状态（待评估），但 STATUS_META 中未定义 draft 的中文标签，导致筛选 draft 状态时表格显示原始英文 'draft'，违反「状态显示中文」要求。",
      "fix": "在 STATUS_META 中补充 draft 的中文标签（如「草稿」），或从 STATUS_OPTIONS 中移除 draft 选项（若后端不返回该状态）。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/ContentDemandView.vue",
      "issue": "`primaryAction`、`secondaryActions` 等函数在模板中被多次调用（每个单元格渲染多次），存在重复计算，影响性能。",
      "fix": "使用 computed 或预计算每行的操作列表，避免在模板中重复调用函数。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/components/content/ContentDemandForm.vue",
      "issue": "类型下拉框新增了 CASE_STUDY 和 WHITEPAPER 选项，但原表单只有 4 个选项；若后端不支持这两个类型，会导致提交失败。",
      "fix": "确认后端 ContentDemandKind 是否支持 CASE_STUDY 和 WHITEPAPER；若不支持，移除这两个选项。"
    }
  ]
}