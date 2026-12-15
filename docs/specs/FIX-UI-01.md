# FIX-UI-01 遗留显示问题：新建支持单页提交前不显示必填错误；设置页去掉 window.confirm

## 1. 新建支持单页一打开就报必填
apps/web/src/views/support/SupportNewView.vue 里 requiredErrors 是 computed，字段为空就返回「该字段为必填项」，模板用 v-if="requiredErrors.xxx" 直接显示。所以页面一打开，所有必填字段下面都是红字。
要求：
- 页面刚打开、用户还没点过提交时，不显示任何「该字段为必填项」。
- 用户点「提交」后，如果有必填为空，才显示对应字段的「该字段为必填项」；之后用户填写该字段，错误随之消失。
- 提交按钮在必填未填完时保持禁用的现有行为可以保留。
- 「期望时间不能早于今天」的提示保持现有行为。
- 测试 apps/web/src/views/support/SupportNewView.spec.ts：已有用例「必填为空时禁用并提示，日期早于今天报错」现在断言初始就包含「该字段为必填项」。把它改成：初始不包含「该字段为必填项」，并且提交按钮禁用；如需验证提示，可在触发提交后断言出现。用例名可以保留或改成更准确的名字。其他用例名不得删除。不要 stub Teleport。

## 2. 设置页的 window.confirm
下面 3 处还在用浏览器原生 window.confirm，改成 apps/web/src/utils/confirm.ts 里的 confirmDanger（返回 Promise<boolean>，取消返回 false）：
- apps/web/src/views/settings/UsersView.vue 第 127 行附近：停用用户
- apps/web/src/views/settings/RolesView.vue 第 202 行附近：删除角色
- apps/web/src/views/settings/WorkTypesView.vue 第 165 行附近：删除工作类型
调用处改成 await，所在函数改成 async（如果还不是）。确认文案保持原样。取消时不执行操作，行为和原来一致。
对应测试如果 mock 了 window.confirm，改成 mock confirmDanger。相关测试文件：apps/web/src/components/settings/users.spec.ts、apps/web/src/views/settings/RolesView.spec.ts、apps/web/src/views/settings/WorkTypesView.spec.ts。

## 不要做
不改其他页面、后端、路由、layout、store；不用 any/@ts-ignore；不新增 window.prompt/window.confirm。

## 验收
lint、typecheck、全量 test、build 通过；apps/web/src 下不再有 window.confirm；浏览器里打开新建支持单页没有红色必填提示。
