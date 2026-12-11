# ADR-0008 JWT 放 httpOnly Cookie，用 token_version 失效

- 状态：已采纳（待用户在 plan.md 确认时一并确认）｜日期：2026-12-11｜决策人：总管

## 决定
`rdw_session` Cookie（HttpOnly、SameSite=Lax，生产内网 HTTP 暂不加 Secure，上 HTTPS 后开启）；每请求校验用户状态与 tv；非 GET 带 X-Requested-With 头。

## 理由
兑现 Q06；避免 XSS 读取 token；改密/停用/重置立即失效。

## 备选与不选原因
localStorage 存 token：XSS 风险；服务端 session 表：与已拍板 JWT 不一致。
