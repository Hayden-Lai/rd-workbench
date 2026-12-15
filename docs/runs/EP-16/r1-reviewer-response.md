# EP-16 第 1 轮 reviewer 原始回复（2026-12-16 00:59:50 北京时间）

{
  "verdict": "needs_changes",
  "summary": "typecheck 与 test 均失败，根因是 el-checkbox 的 change 事件参数类型处理错误（把 boolean 当对象取 .value），且测试中新增用例与实现存在交互问题；DoD D2 未满足。",
  "dod": [
    {
      "id": "D1",
      "met": true,
      "evidence": "页面已迁移到 Element Plus（el-table、el-button、el-dialog、el-checkbox、el-dropdown、el-empty、el-skeleton、el-alert、el-tag、ElMessage），状态显示中文（启用/停用），按钮使用 el-button 并符合禁用/加载规则。"
    },
    {
      "id": "D2",
      "met": false,
      "evidence": "typecheck 失败（RolesView.vue:166,183 对 boolean 取 .value），test 失败（2 个用例失败，含 unhandled error：Cannot create property 'value' on boolean 'true'）。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/views/settings/RolesView.vue",
      "issue": "el-checkbox 的 change 事件参数是 boolean（新值），不是事件对象。handlePermissionChange(code, value: unknown) 中 value === true 判断本身没问题，但模板里 @change=\"handlePermissionChange(row.code, $event)\" 在 Element Plus 2.14 中 $event 为 boolean，类型检查报错 TS2551（对 boolean 取 .value），且运行时测试报 Cannot create property 'value' on boolean 'true'。",
      "fix": "将 handlePermissionChange 签名改为 (code: string, checked: boolean)，模板改为 @change=\"handlePermissionChange(row.code, $event)\"（$event 已是 boolean），函数内直接 toggle(code, checked)。不要对 boolean 取 .value。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/settings/RolesView.spec.ts",
      "issue": "测试中新增用例「删除自定义角色调用 confirmDanger 和 deleteRole」「恢复默认角色调用 resetRole」「新建自定义角色调用 createRole」依赖 Element Plus 下拉菜单/对话框的 DOM 结构，但当前实现中 el-dropdown 的触发按钮是 text 按钮，测试用 adminRow!.find('.el-dropdown').find('button').trigger('click') 可能找不到正确按钮；且 dropdownItem 从 document.body 查询，若下拉未渲染到 body 或未展开会失败。当前 test 失败的直接原因是 handlePermissionChange 的 boolean 处理错误，但修复后这些新增用例仍需验证。",
      "fix": "修复 handlePermissionChange 后重新运行测试；若下拉/对话框用例仍失败，调整测试选择器（如使用 data-testid 或更精确的 class），但不得删除已有用例名。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/settings/RolesView.vue",
      "issue": "el-checkbox 同时使用 :model-value 和 :value，Element Plus 中 checkbox 的 value 属性用于 checkbox-group 场景，单独使用时建议只用 model-value；当前写法虽能渲染，但语义不清晰。",
      "fix": "移除 :value=\"row.code\"，仅保留 :model-value=\"row.checked\"，change 事件直接传 boolean。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/views/settings/RolesView.vue",
      "issue": "el-form 上使用 @submit.prevent=\"submitCreate\"，但 el-form 默认渲染为 form 元素，内部 el-button 未设置 native-type=\"submit\"，点击「创建」按钮走的是 @click=\"submitCreate\"，submit 事件实际不会触发；存在重复触发风险（若用户按回车可能触发 submit，同时按钮 click 也触发）。",
      "fix": "移除 el-form 上的 @submit.prevent，仅保留按钮 @click=\"submitCreate\"；或给创建按钮设置 native-type=\"submit\" 并移除 @click。二选一，避免重复提交。"
    }
  ]
}