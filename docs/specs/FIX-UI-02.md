# FIX-UI-02 用户管理「主角色」列显示英文角色码

## 背景
apps/web/src/views/settings/UsersView.vue 里的 ROLE_CODE_LABELS 写的是：
  boss: 'BOSS', manager: '经理', leader: '组长', engineer: '工程师', sales_ops: '销售'
后端 GET /api/roles 实际返回的角色码是：boss、engineer、group_leader（研发组长）、manager（研发经理）、sales_ops（销售）。
所以用户管理列表「主角色」列里，组长显示成英文 group_leader。

## 要做的修改
1. UsersView.vue 的 ROLE_CODE_LABELS：加入 group_leader: '组长'（可以保留 leader 以兼容）。其他角色保持现有中文。
2. 如果「KPI 角色」列或其他地方也用了同一个映射，确认一起生效。
3. 测试 components/settings/users.spec.ts：新增用例，primaryRoleCode 为 group_leader 时显示「组长」，不显示 group_leader。已有用例名不得删除。不要 stub Teleport。

## 不要做
不改其他文件；不用 any/@ts-ignore。

## 验收
lint、typecheck、全量 test、build 通过；浏览器里用户管理的主角色列全部显示中文。
