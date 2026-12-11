# ADR-0003 OpenAPI 契约先行，分文件+合并

- 状态：已采纳（待用户在 plan.md 确认时一并确认）｜日期：2026-12-11｜决策人：总管

## 决定
`docs/api/paths/*.yaml` 每模块一份，`scripts/openapi-merge.mjs` 合并为 `docs/api/openapi.yaml`（生成物入库），前端类型由 openapi-typescript 生成，`check-openapi-routes` 校验路由一致。

## 理由
契约先行符合规范与老板“OpenAPI 作为契约”的要求；分文件避免多任务并行时冲突同一大文件。

## 备选与不选原因
代码先行（@nestjs/swagger 注解）：DeepSeek 易让文档与实现漂移。
