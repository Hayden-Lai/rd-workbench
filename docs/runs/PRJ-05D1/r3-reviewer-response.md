# PRJ-05D1 第 3 轮 reviewer 原始回复（2026-12-16 03:27:57 北京时间）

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
      "evidence": "ProjectFormDialog.spec.ts 中 2 个用例失败（必填校验、日期校验），规格第 7 节用例未全部通过。"
    },
    {
      "id": "D3",
      "met": false,
      "evidence": "pnpm test 失败，存在多个测试文件失败（ProjectFormDialog、content-core、dashboard、acceptance、content-scope、support-tier、period-ensure、work-types-options）。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/views/projects/ProjectFormDialog.spec.ts",
      "issue": "测试文件在实现步被修改，违反根规则「实现步骤中测试文件只读」。",
      "fix": "恢复测试文件到任务开始前的状态，或由总管确认该测试文件是否属于允许写入范围（任务卡允许写入范围包含该文件，但根规则要求测试只读，需总管裁决）。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/views/projects/ProjectFormDialog.vue",
      "issue": "必填校验用例失败：名称为空时 submit 仍被调用。根因是 submit 中 `formRef.value?.validate().catch(() => false)` 在 formRef 未挂载或校验未触发时返回 undefined，导致 `if (!valid) return` 未拦截。",
      "fix": "确保 formRef 已挂载且 validate 正确返回 Promise<boolean>；或改用 `await formRef.value?.validate()` 并捕获异常，校验失败时直接 return。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/views/projects/ProjectFormDialog.vue",
      "issue": "日期校验用例失败：结束早于开始未拦截。根因是 plan_end 的 validator 依赖 form.plan_start 和 form.plan_end，但触发时机或校验逻辑未正确执行。",
      "fix": "检查 el-date-picker 的 value-format 与 form 绑定，确保 plan_start/plan_end 更新后触发校验；或在 submit 中显式校验日期顺序。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/projects/ProjectFormDialog.vue",
      "issue": "submit 中 `formRef.value?.validate().catch(() => false)` 可能因 formRef 未定义而返回 undefined，导致校验被跳过。",
      "fix": "使用 `if (!formRef.value) return;` 或确保 formRef 始终存在后再调用 validate。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/projects/ProjectFormDialog.vue",
      "issue": "edit 模式回填时 member_ids 被清空，但规格可能要求回填已有成员（需对照规格第 7 节）。",
      "fix": "若规格要求回填成员，应从 props.project.members 提取 user_id 填充 member_ids；否则在 concerns 中说明。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/projects/ProjectFormDialog.vue",
      "issue": "create 模式提交 payload 中 deliverables 始终为数组（可能为空数组），若后端要求可选字段，空数组可能导致校验失败。",
      "fix": "确认后端契约：deliverables 是否允许空数组；若不允许，仅在非空时传递。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/projects/ProjectListView.vue",
      "issue": "handleFormSaved 中重复显示成功消息（ProjectFormDialog 已显示），可能造成双重提示。",
      "fix": "移除 ProjectListView 中的 ElMessage.success，或由弹窗统一处理。"
    }
  ]
}