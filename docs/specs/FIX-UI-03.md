# FIX-UI-03 任务详情负责人在无 owner-options 权限时显示「用户 15」

## 背景（总管已核对）
任务详情右侧属性栏的负责人由 apps/web/src/components/tasks/TaskDetailProps.vue 的 ownerLabel 计算：先在 ownerOptions 里按 id 找姓名，再退回 task.ownerName，最后显示「用户 <id>」。
实测：GET /api/tasks/owner-options 对工程师郑雅琴（hw_eng5）和销售返回 403；任务详情接口 GET /api/tasks/15 不返回 owner_name。所以郑雅琴打开自己的任务 /tasks/15 时，负责人显示「用户 15」。经理、老板能拿到 owner-options，显示「郑雅琴」。组长的 owner-options 只有 4 人，不含 15，看别人的任务时也可能显示「用户 <id>」。

## 要做的修改
1. apps/web/src/views/TaskDetailView.vue：当任务负责人就是当前登录用户（task.ownerId === sessionStore.user.id）时，把 ownerOptions 补充一项 { id: 当前用户 id, displayName: sessionStore.user.displayName, ... }（如果列表里还没有这个 id）。其余逻辑不变。不要为了拿姓名去调用没有权限的接口。
2. 如果更合适，也可以在传给 TaskDetailProps 的数据里处理；不要改后端和 api 文件。
3. 测试 TaskDetailView.spec.ts 或相关 spec：新增用例，当前用户是负责人且 owner-options 请求失败（返回 403）时，负责人显示当前用户姓名，不显示「用户 <id>」。已有用例名不得删除。不要 stub Teleport。

## 已知限制
如果负责人不是当前用户，且当前用户无权读取 owner-options，仍然只能显示「用户 <id>」。这需要后端在任务详情里返回负责人姓名，本次不做，记录即可。

## 验收
lint、typecheck、全量 test、build 通过；浏览器里郑雅琴打开 /tasks/15，负责人显示「郑雅琴」。
