# EP-16 第 2 轮 reviewer 原始回复（2026-12-16 01:02:20 北京时间）

{
  "verdict": "needs_changes",
  "summary": "typecheck 与 test 均失败，根因是 el-checkbox 的 change 事件参数类型处理错误（CheckboxValueType 被当作 boolean 使用），导致运行时异常与类型错误；需修正事件处理与测试断言。",
  "dod": [
    {
      "id": "D1",
      "met": true,
      "evidence": "页面已迁移至 Element Plus（el-table、el-button、el-dialog、el-checkbox、el-dropdown、el-empty、el-skeleton、el-alert、el-tag），状态显示中文（启用/停用），按钮规则符合（主按钮 primary、危险操作 confirmDanger）。"
    },
    {
      "id": "D2",
      "met": false,
      "evidence": "typecheck 失败（TS2551、TS2345），test 失败（2 个用例失败，运行时 TypeError: Cannot create property 'value' on boolean 'true'）。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/views/settings/RolesView.vue",
      "issue": "el-checkbox 的 change 事件参数类型是 CheckboxValueType（string | number | boolean），代码将其直接传给 handlePermissionChange(code, $event)，而 handlePermissionChange 声明为 boolean，导致 typecheck 报错 TS2345；运行时当值为 true 时触发 TypeError: Cannot create property 'value' on boolean 'true'，使测试失败。",
      "fix": "将 handlePermissionChange 的参数类型改为 CheckboxValueType 或 unknown，并在函数内显式转换为 boolean（如 const isChecked = value === true || value === 'true'），或改用 el-checkbox 的 v-model 绑定 row.checked 并监听 change 事件。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/views/settings/RolesView.vue",
      "issue": "第 166 行与第 183 行附近存在对 boolean 类型访问 .value 的错误（TS2551），与上述事件参数类型错误同源，导致 typecheck 失败。",
      "fix": "修正事件处理函数签名与内部逻辑，确保不再对 boolean 类型访问 .value。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/settings/RolesView.spec.ts",
      "issue": "测试中 checkbox 的 setValue(true) 触发 el-checkbox 的 change 事件，但组件内事件处理错误导致运行时异常，两个用例失败；测试断言依赖组件正确响应事件。",
      "fix": "修复组件事件处理后，测试应自然通过；若需调整测试，应保持已有用例名不变，仅修正与 Element Plus 交互相关的断言或触发方式。"
    }
  ]
}