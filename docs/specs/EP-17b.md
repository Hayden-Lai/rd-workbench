# EP-17b 组织单元与工作类型：修复 el-table 插槽类型错误，测试只统计可见的下拉菜单项

## 背景（总管已核对）
EP-17 第 3 轮版本已提交为 WIP dad9427（含合并）。剩余问题：
1. typecheck 2 处错误：
   - apps/web/src/views/settings/OrgUnitsView.vue(370,48): TS2345 Argument of type 'DefaultRow' is not assignable to parameter of type 'OrgUnitRow'.
   - apps/web/src/views/settings/WorkTypesView.vue(295,51): TS2345 Argument of type 'DefaultRow' is not assignable to parameter of type 'WorkType'.
   el-table-column 的 #default="{ row }" 里 row 是 DefaultRow。参考已通过的 EP-06b（apps/web/src/components/acceptance/AcceptanceQueueTable.vue）：把处理函数的参数改为 unknown，在函数内部做类型收窄。不要在模板标签名上写泛型。
2. 测试失败 1 个：apps/web/src/views/settings/WorkTypesView.spec.ts「默认类型无编辑/删除，自定义类型有」，失败在 expect(menuItems.some((text) => text.includes('编辑'))).toBe(false)。
   根因（总管在临时副本验证）：辅助函数 visibleDropdownItems() 取 document.body 里所有 .el-dropdown-menu__item，没有排除已关闭的菜单。Element Plus 的 el-dropdown 默认 persistent，关闭后的菜单仍留在 DOM 里，只是外层 .el-popper 被隐藏（style.display 为 none，或 aria-hidden="true"）。于是之前用例打开过的自定义类型菜单里的「编辑」「删除」被算了进来。这是测试辅助函数问题，页面本身在浏览器里正常。

## 要做的修改
1. OrgUnitsView.vue、WorkTypesView.vue：消除上述 2 处 TS2345，做法参考 EP-06b，不改变页面行为。
2. WorkTypesView.spec.ts：修改 visibleDropdownItems()，只返回当前可见的下拉菜单项：菜单项最近的 .el-popper 祖先的 style.display 不是 none，且 aria-hidden 不是 "true"。如果 OrgUnitsView.spec.ts 有同样的辅助函数并且存在同样问题，也同样修改。已有用例名不得删除。不要 stub Teleport。

## 不要做
不改其他文件；不用 any/@ts-ignore。

## 验收
lint、typecheck、全量 test、build 通过。
