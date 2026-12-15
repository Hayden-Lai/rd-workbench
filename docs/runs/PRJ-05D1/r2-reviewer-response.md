# PRJ-05D1 第 2 轮 reviewer 原始回复（2026-12-16 03:24:39 北京时间）

{
  "verdict": "needs_changes",
  "summary": "测试失败（DoD D3 未满足），且测试文件在实现步被修改（违反测试只读规则）；需修复测试失败根因并确认测试文件改动是否属于任务允许范围。",
  "dod": [
    {
      "id": "D1",
      "met": false,
      "evidence": "无法验证规格第 9 节 DoD，因测试失败且测试文件被修改，需先修复测试。"
    },
    {
      "id": "D2",
      "met": false,
      "evidence": "规格第 7 节用例无法确认全部通过，因测试失败。"
    },
    {
      "id": "D3",
      "met": false,
      "evidence": "pnpm test 失败，存在多个测试失败（content-core、dashboard、content-scope、acceptance、support-tier、period-ensure、work-types-options、WorkTypesView 等）。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/views/projects/ProjectFormDialog.spec.ts",
      "issue": "测试文件在实现步被修改，违反根规则「实现步骤中测试文件只读」；且测试失败（必填校验用例失败）。",
      "fix": "恢复测试文件为任务开始前版本，或确认测试文件改动属于任务允许范围；修复测试失败根因（校验触发方式与测试断言）。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/views/projects/ProjectListView.spec.ts",
      "issue": "测试文件在实现步被修改，违反根规则「实现步骤中测试文件只读」。",
      "fix": "恢复测试文件为任务开始前版本，或确认测试文件改动属于任务允许范围。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/projects/ProjectFormDialog.vue",
      "issue": "表单校验使用自定义错误提示（nameError、pmError 等），未使用 Element Plus 表单校验规则，可能导致校验触发方式与测试断言不一致。",
      "fix": "改用 el-form 的 rules 和 validate 方法，或调整测试断言以匹配当前校验触发方式。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/projects/ProjectFormDialog.vue",
      "issue": "编辑模式下成员选择被隐藏（v-if=\"!isEdit\"），但 ProjectUpdatePayload 未包含 member_ids，可能导致编辑时无法修改成员。",
      "fix": "确认规格是否允许编辑成员；若允许，在编辑模式显示成员选择并添加 member_ids 到更新 payload。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/projects/ProjectFormDialog.vue",
      "issue": "使用自定义错误提示而非 Element Plus 表单校验，可能影响可访问性和一致性。",
      "fix": "考虑使用 el-form 的 rules 和 validate 方法。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/projects/ProjectListView.vue",
      "issue": "新建项目成功后跳转详情页，但未刷新列表数据，可能导致列表状态不一致。",
      "fix": "在 handleFormSaved 中调用 load() 刷新列表。"
    }
  ]
}