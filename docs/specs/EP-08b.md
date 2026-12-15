# EP-08b 我的积分：默认月份的「有数据」判断改为按积分内容判断

## 背景（总管已核对后端真实返回）
EP-08 已把我的积分页迁移到 Element Plus，并实现了默认月份回溯（apps/web/src/views/MyPointsView.vue 的 findLatestMonthWithData）。但 EP-08 规格把「有数据」定义为「getMyPoints(m) 成功返回、不抛 404」。
实际后端 GET /api/points/summary?month=YYYY-MM 只要该月周期存在就返回 200，即使这个人当月没有任何积分。只有周期不存在的月份（如 2026-10）才返回 404。

演示库实测：
- 林建华（hw_leader1）：2026-12 返回 200，totalPoints 0，realtime 全 0；2026-11 返回 200，totalPoints 10。页面现在默认 2026-12，应该默认 2026-11。
- 郑雅琴（hw_eng5）：2026-12 返回 200，totalPoints 13。默认 2026-12 正确。
- 许国栋（hw_manager）、张三（demo_boss）：2026-12 和 2026-11 都是 200 且全 0。没有有数据的月份，保持当月。

所以这是规格问题，不是 DeepSeek 的实现错误。

## 要做的修改
1. apps/web/src/views/MyPointsView.vue 的 findLatestMonthWithData：
   - 从当月开始向前最多回溯 12 个月（含当月）。
   - 某月 getMyPoints(m) 成功返回，并且该月「有数据」时，选中该月并停止。
   - 「有数据」定义：total !== 0，或 a/b/c/d 任一项 !== 0，或 realtime 的 settled、confirmed、pending、estimatedMax 任一项 !== 0。
   - 成功返回但没有数据：继续回溯上一个月。
   - 抛 ApiError 且 status === 404：继续回溯上一个月。
   - 其他错误：照旧停止并抛出。
   - 12 个月都没有数据：保持当月，照旧显示当月内容（空数据）。
   - 选中的月份已经取回的数据可以复用，避免重复请求（保持现有行为即可）。
   - 手动选月后不回溯的行为不变。
2. 测试：
   - 新增用例：当月返回成功但全 0、上月返回成功且 total 不为 0 时，默认显示上月。
   - 新增用例：所有月份都成功但全 0 时，默认显示当月。
   - 已有用例如果 mock 数据全 0，可以补上非 0 的积分，使它们仍表示「有数据」；已有用例名不得删除。
   - 不要 stub Teleport。

## 不要做
不改后端、api 文件、路由、layout、store；不用 any/@ts-ignore；不用 window.prompt/window.confirm。

## 验收
lint、typecheck、全量 test、build 通过；浏览器里林建华的我的积分默认显示 2026-11，郑雅琴默认显示 2026-12。
