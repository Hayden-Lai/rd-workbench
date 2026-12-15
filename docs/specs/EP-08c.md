# EP-08c 我的积分：判断「有数据」时不算 estimatedMax

## 背景
EP-08b 按总管写的规格，把「有数据」定义为：total、a、b、c、d 任一项不为 0，或 realtime 的 settled、confirmed、pending、estimatedMax 任一项不为 0。
实测林建华（hw_leader1）2026-12：totalPoints 0，settled 0，confirmed 0，pending 0，但 estimatedMax 为 10（只是按计划估算的上限，页面上积分全是 0）。因此页面仍默认 2026-12，显示全 0；他 2026-11 的 totalPoints 是 10。
estimatedMax 是估算值，不代表这个月已经有积分数据。把 estimatedMax 算进「有数据」是总管规格的问题，不是 DeepSeek 的实现错误。

## 要做的修改
1. apps/web/src/views/MyPointsView.vue 的 hasPointsData：去掉对 data.realtime.estimatedMax 的判断。其余判断保留：total、a、b、c、d、realtime.settled、realtime.confirmed、realtime.pending 任一项不为 0 即为有数据。
2. 测试 apps/web/src/components/points/points.spec.ts：
   - 新增用例：当月成功返回，total/a/b/c/d/settled/confirmed/pending 全 0 但 estimatedMax 不为 0，上月 total 不为 0 时，默认显示上月。
   - 已有用例名不得删除；不要 stub Teleport。

## 不要做
不改其他文件；不用 any/@ts-ignore。

## 验收
lint、typecheck、全量 test、build 通过；浏览器里林建华的我的积分默认显示 2026-11，郑雅琴默认显示 2026-12。
