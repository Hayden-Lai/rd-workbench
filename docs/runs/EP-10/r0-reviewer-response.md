# EP-10 第 0 轮 reviewer 原始回复（2026-12-16 00:19:36 北京时间）

{
  "verdict": "needs_changes",
  "summary": "typecheck 与 test 均失败：TeamLoadList 的 class-name 传了函数而非字符串，且测试断言与 Element Plus 实际渲染类名不匹配；需修复后重跑检查。",
  "dod": [
    {
      "id": "D1",
      "met": true,
      "evidence": "TeamPlanView、TeamLoadList、PlanTaskList、LockPlanButton 均已改用 Element Plus 组件，状态通过 statusLabel/statusTagType 显示中文。"
    },
    {
      "id": "D2",
      "met": false,
      "evidence": "typecheck 失败（TeamLoadList.vue:39 class-name 类型错误），test 失败（TeamLoadList.spec.ts、PlanTaskList.spec.ts 断言不匹配）。"
    }
  ],
  "tests_contradict_dod": false,
  "findings": [
    {
      "level": "P0",
      "file": "apps/web/src/components/team/TeamLoadList.vue",
      "issue": "el-table-column 的 class-name 属性类型为 string，但传入了函数 loadRateClassName，导致 vue-tsc 报错 TS2322。",
      "fix": "将 :class-name=\"loadRateClassName\" 改为 :class-name=\"'load-rate-cell'\"，并在模板中通过 :class 或 cell-class-name 回调（若 Element Plus 版本支持）实现行级样式；或直接在 template 内用 :class=\"{ 'text-danger': row.loadRate > 110 }\" 包裹内容。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/components/team/TeamLoadList.spec.ts",
      "issue": "测试断言 dangerCell?.classes() 包含 text-danger，但当前实现未给单元格添加该类，导致测试失败。",
      "fix": "修复组件后，确保负荷率超过 110% 的单元格具有 text-danger 类；或调整测试断言以匹配实际渲染的类名。"
    },
    {
      "level": "P0",
      "file": "apps/web/src/components/team/PlanTaskList.spec.ts",
      "issue": "测试断言 tags[0]?.classes() 包含 el-tag--success，但 Element Plus 的 el-tag 类型为 success 时类名是 el-tag--success，当前 statusTagType 映射 active 为 success，pending 为 warning，理论上应通过；失败原因可能是 el-tag 渲染的类名与断言不一致或组件未正确渲染。",
      "fix": "检查 el-tag 实际渲染的类名，确保 statusTagType 返回的类型与 Element Plus 的 type 属性值一致；若 Element Plus 版本使用不同类名，调整断言或组件。"
    },
    {
      "level": "P1",
      "file": "apps/web/src/views/TeamPlanView.vue",
      "issue": "handleMonthChange 直接调用 load()，未处理月份切换时的并发或错误状态，且 el-date-picker 的 change 事件可能触发多次。",
      "fix": "可考虑在 handleMonthChange 中增加防抖或取消上一次请求，避免快速切换月份导致数据错乱。"
    },
    {
      "level": "P2",
      "file": "apps/web/src/components/team/TeamLoadList.vue",
      "issue": "loadRateClassName 函数定义后未使用（因 class-name 类型错误），属于死代码。",
      "fix": "修复 class-name 用法后删除或正确使用该函数。"
    }
  ]
}