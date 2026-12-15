# PRJ-05D1 第 1 轮 reviewer 原始回复（2026-12-16 03:20:23 北京时间）

{
  "verdict": "needs_changes",
  "summary": "测试失败（DoD D3 未满足），且测试文件在实现步被修改（违反测试只读规则）；需修复测试失败根因并确认测试文件改动是否属于任务允许范围。",
  "dod": [
    {
      "id": "D1",
      "met": false,
      "evidence": "无法验证规格第 9 节 DoD 全部满足，因测试失败且测试文件被修改，需先修复测试。"
    },
    {
      "id": "D2",
      "met": false,
      "evidence": "规格第 7 节用例无法确认全部存在并通过，因测试失败。"
    },
    {
      "id": "D3",
      "met": false,
      "evidence": "pnpm test 失败，存在多个 API 测试失败（content-core、acceptance、dashboard、content-scope、support-tier、period-ensure、work-types-options）以及 web 测试失败（WorkTypesView.spec.ts）。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/views/projects/ProjectFormDialog.spec.ts",
      "issue": "测试文件在实现步被修改，违反 AGENTS.md 中「实现步骤中测试文件只读」的规则。",
      "fix": "确认该测试文件是否属于任务允许写入范围；若不允许，需回退测试文件改动，仅保留实现代码。"
    },
    {
      "level": "P0",
      "file": "apps/api/test/content-core.spec.ts",
      "issue": "测试失败：content permissions > self 只看自己，all 看全部，expected false to be true。",
      "fix": "检查 content-core 权限逻辑，确保 self 和 all 数据范围过滤正确。"
    },
    {
      "level": "P0",
      "file": "apps/api/test/acceptance.spec.ts",
      "issue": "测试失败：accept 不带 body、带 {} 都返回 200 且任务变 accepted，expected 422 to be 200；reject 带/不带 reason 的行为不符合现有规则。",
      "fix": "检查 acceptance 接口对空 body 的处理，确保空 body 返回 200 并正确更新任务状态。"
    },
    {
      "level": "P0",
      "file": "apps/api/test/dashboard.spec.ts",
      "issue": "测试失败：默认按逾期→截止日→优先级排序，expected 排序结果与实际不符。",
      "fix": "检查 dashboard 任务排序逻辑，确保按逾期、截止日、优先级正确排序。"
    },
    {
      "level": "P0",
      "file": "apps/api/test/content-scope.spec.ts",
      "issue": "测试失败：mgr 团队范围看到 T 下属成员提交或协作的需求，expected [1,2,3,4,5] to deeply equal [1,2,3,5]；团队范围越权详情返回 404，expected 200 to be 404。",
      "fix": "检查 content-scope 数据范围过滤逻辑，确保 mgr 团队范围正确过滤成员需求，越权详情返回 404。"
    },
    {
      "level": "P0",
      "file": "apps/api/test/support-tier.spec.ts",
      "issue": "测试失败：多个 support tier 相关用例失败（S1 免批生成 B 类任务 3 分、S2 需经理审批、S2L 全验不审批、档位分与任务分一致、重复提单不重复计分、项目支持转 A 类、B 类支持单计分总和大于等于 5 时不返回保底标记）。",
      "fix": "检查 support tier 相关业务逻辑，确保档位分、审批流程、重复计分、保底标记等规则正确。"
    },
    {
      "level": "P0",
      "file": "apps/api/test/period-ensure.spec.ts",
      "issue": "测试失败：POST /api/periods 两次创建同一月份只产生一行，第二次 created=false。",
      "fix": "检查 period ensure 接口的幂等性处理，确保重复创建同一月份返回 created=false。"
    },
    {
      "level": "P0",
      "file": "apps/api/test/work-types-options.spec.ts",
      "issue": "测试失败：options 返回 dod_template 表中的默认 DoD，且不再引用 work_type.dod_template 列，expected 结果与实际不符。",
      "fix": "检查 work type options 接口，确保返回 dod_template 表中的默认 DoD。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/views/settings/WorkTypesView.spec.ts",
      "issue": "测试失败：默认类型无编辑/删除，自定义类型有。",
      "fix": "检查 WorkTypesView 页面逻辑，确保默认类型和自定义类型的编辑/删除按钮显示正确。"
    }
  ]
}