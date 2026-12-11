# ADR-0001 数据库驱动选用 pg（node-postgres）

- 状态：已采纳（待用户在 plan.md 确认时一并确认）｜日期：2026-12-11｜决策人：总管

## 决定
采用 `pg` 8.x + 薄封装 DbService，repository 内直接写参数化 SQL。

## 理由
pg-boss 内部即用 pg；DeepSeek 对 pg 的用法最熟；位置参数 `$1` 便于审查是否拼接；代价是自己配置类型解析器（date/numeric/bigint），在 TK-05 集中解决。

## 备选与不选原因
postgres.js：模板标签虽安全但易被写成“像拼接”的代码，审查成本高；Prisma 等 ORM：用户已拍板不用。
