# EP-06b 验收中心：修复 el-table 插槽 row 的类型错误

## 背景
EP-06 验收中心第 2 轮版本已提交为 WIP 694ce39。浏览器里页面渲染正常（截图 /workspace/projects/rd-ui/shots-ep/b4-accept-wip/）。acceptance 测试 11 个通过，lint 0 错误，build 通过。
只剩 typecheck 4 处错误，都在 apps/web/src/components/acceptance/AcceptanceQueueTable.vue：
```
src/components/acceptance/AcceptanceQueueTable.vue(92,50): error TS2345: Argument of type 'DefaultRow' is not assignable to parameter of type 'AcceptanceQueueItem'.
src/components/acceptance/AcceptanceQueueTable.vue(101,54): error TS2345: ...
src/components/acceptance/AcceptanceQueueTable.vue(112,54): error TS2345: ...
src/components/acceptance/AcceptanceQueueTable.vue(143,45): error TS2345: ...
```
原因：el-table-column 的 #default="{ row }" 里 row 被推断为 DefaultRow。
第 3 轮 DeepSeek 试图在模板里写 <el-table<AcceptanceQueueItem>，这不是合法的 Vue 模板语法，导致模板解析失败，并且第 3 轮回复里混入了思考过程文字。不要再用这种写法。

## 要做的修改（只改这一个文件）
apps/web/src/components/acceptance/AcceptanceQueueTable.vue：消除这 4 处 TS2345。推荐做法（任选其一，保持简单）：
- 在 script 里写一个转换函数，例如 function asItem(row: unknown): AcceptanceQueueItem，内部做类型收窄后返回，模板里把 row 换成 asItem(row)；
- 或者把表格数据通过一个 computed<AcceptanceQueueItem[]> 提供，并让插槽参数在脚本函数里转换。
不要在模板标签名上写泛型。不要用 @ts-ignore。尽量不用大范围断言。
不改页面行为和显示，不改其他文件，不改测试。

## 验收
apps/web typecheck 0 错误；lint、全量 test、build 通过。
