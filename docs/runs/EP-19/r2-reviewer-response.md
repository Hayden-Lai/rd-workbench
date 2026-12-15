# EP-19 第 2 轮 reviewer 原始回复（2026-12-16 01:33:07 北京时间）

{
  "verdict": "needs_changes",
  "summary": "EP-19 迁移本身基本完成，但 typecheck 与 test 失败，且失败根因不在本任务允许修改的文件内，需确认是否由本任务引入或需扩大范围修复。",
  "dod": [
    {
      "id": "D1",
      "met": true,
      "evidence": "InitView.vue 与 AiSettingsView.vue 已替换为 Element Plus 组件（el-button、el-table、el-dialog、el-switch、el-alert、el-empty、el-skeleton、el-steps 等），状态显示中文（已启用/未启用、初始化已完成等），按钮类型符合规则（primary/danger）。"
    },
    {
      "id": "D2",
      "met": false,
      "evidence": "typecheck 失败：OrgUnitsView.vue(370,48) 与 WorkTypesView.vue(295,51) 类型错误；test 失败：WorkTypesView.spec.ts 1 个用例失败。lint 与 build 通过。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/views/settings/OrgUnitsView.vue",
      "issue": "typecheck 失败：Argument of type 'DefaultRow' is not assignable to parameter of type 'OrgUnitRow'。该文件不在本任务允许写入范围内，但检查失败导致 D2 未满足。",
      "fix": "确认该错误是否由本任务引入（本任务未修改该文件，diff 中无此文件）。若为既有问题，需在任务卡中扩大允许范围或由总管单独修复；若为本任务间接影响，需定位根因并修复。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/views/settings/WorkTypesView.vue",
      "issue": "typecheck 失败：Argument of type 'DefaultRow' is not assignable to parameter of type 'WorkType'。该文件不在本任务允许写入范围内，但检查失败导致 D2 未满足。",
      "fix": "同上，确认根因并修复或调整任务范围。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/views/settings/WorkTypesView.spec.ts",
      "issue": "test 失败：work types page > 默认类型无编辑/删除，自定义类型有，期望 menuItems 中不含'编辑'，实际为 true。该测试文件不在本任务允许写入范围内，但检查失败导致 D2 未满足。",
      "fix": "确认该失败是否由本任务引入（本任务未修改该文件，diff 中无此文件）。若为既有问题，需在任务卡中扩大允许范围或由总管单独修复；若为本任务间接影响，需定位根因并修复。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/settings/AiSettingsView.vue",
      "issue": "providerOf 和 modelOf 使用 `row as AiProvider` / `row as AiModel` 类型断言，属于大范围类型断言，违反 AGENTS.md 硬规则第 4 条（不用大范围类型断言）。",
      "fix": "使用 Element Plus 表格的泛型类型或定义明确的 row 类型，避免直接断言 unknown 为具体类型。例如使用 `el-table<AiProvider>` 或在模板中通过类型守卫处理。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/settings/AiSettingsView.vue",
      "issue": "submitForm 中 payload 的 apiKey 处理逻辑从原来的编辑/新增区分改为统一 `...(form.apiKey ? { apiKey: form.apiKey } : {})`，可能导致编辑时未修改 API Key 也提交空字符串或覆盖原值，需确认是否符合业务预期。",
      "fix": "确认编辑时 API Key 为空是否应保留原值（原逻辑编辑时仅在有值时提交 apiKey），若需保留原值，应恢复条件判断或明确处理。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/settings/AiSettingsView.vue",
      "issue": "测试中通过 `wrapper.findComponent({ name: 'ElSelect' }).vm.$emit('update:modelValue', 'anthropic')` 模拟选择，但未验证实际 UI 交互是否正常，且依赖组件内部实现细节。",
      "fix": "建议使用更贴近用户操作的测试方式，如触发下拉选项点击，或至少验证 v-model 绑定正确。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/settings/InitView.vue",
      "issue": "新增 el-steps 组件展示初始化步骤，但 active 固定为 0，未根据实际状态动态变化，可能造成误导。",
      "fix": "根据初始化状态动态设置 active 值，或移除该组件。"
    }
  ]
}