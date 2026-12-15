# PRJ-05D1 第 0 轮 reviewer 原始回复（2026-12-16 03:17:08 北京时间）

{
  "verdict": "needs_changes",
  "summary": "测试失败：ProjectFormDialog 必填校验用例失败，且测试文件在实现步被修改（违反测试只读规则）；需修复校验触发方式与测试断言。",
  "dod": [
    {
      "id": "D1",
      "met": false,
      "evidence": "无法验证规格第 9 节 DoD，因组件测试失败（ProjectFormDialog 2 个用例失败），且测试文件在实现步被修改。"
    },
    {
      "id": "D2",
      "met": false,
      "evidence": "规格第 7 节用例未全部通过：ProjectFormDialog.spec.ts 8 个用例中 2 个失败（create 模式必填校验、日期校验）。"
    },
    {
      "id": "D3",
      "met": false,
      "evidence": "lint/typecheck/build 通过，但 test 失败（apps/web 与 apps/api 均有失败用例）。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/views/projects/ProjectFormDialog.vue",
      "issue": "必填校验错误信息未显示。测试期望 document.body.textContent 包含 '请输入项目名称'，但实际未出现。原因：el-form-item 的 :error 属性在 Element Plus 中用于服务端错误，不会因本地校验自动显示；且 buildFormErrors 返回 false 后未触发 el-form 的校验机制。",
      "fix": "改用 el-form 的 rules 与 formRef.validate() 进行必填校验，或在 buildFormErrors 失败时通过 ElMessage.error 显示错误信息，并确保测试断言与实现一致。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/views/projects/ProjectFormDialog.spec.ts",
      "issue": "测试文件在实现步被修改（新增文件），违反 AGENTS.md 中「实现步骤中测试文件只读」规则。",
      "fix": "若任务卡允许新增测试文件，需在任务卡中明确；否则应保持测试文件只读，由总管或 TDD 任务先行提供测试。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/projects/ProjectFormDialog.vue",
      "issue": "日期校验错误信息同样依赖 :error 属性，测试期望 '结束日期不能早于开始日期' 出现在 body 中，但可能因相同原因失败。",
      "fix": "与必填校验一并修复，确保日期校验错误能正确显示。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/projects/ProjectFormDialog.vue",
      "issue": "submit() 中 buildFormErrors() 返回 false 时直接 return，未触发任何用户可见的错误提示（若 :error 不生效），导致用户无法知道为何无法提交。",
      "fix": "在 buildFormErrors 失败时，通过 ElMessage.error 或 el-form 校验显示错误。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/projects/ProjectFormDialog.vue",
      "issue": "使用 defineExpose 暴露 form 和 submit 供测试直接操作，生产代码中暴露内部状态可能增加耦合。",
      "fix": "可考虑通过 props/events 或测试专用 data-testid 交互，避免暴露内部实现。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/projects/ProjectListView.vue",
      "issue": "handleFormSaved 中重复显示成功消息（ProjectFormDialog 已显示 '项目已创建'），可能造成重复提示。",
      "fix": "移除 ProjectListView 中的 ElMessage.success，或由弹窗统一处理。"
    }
  ]
}