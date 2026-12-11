# ADR-0006 响应格式

- 状态：已采纳（待用户在 plan.md 确认时一并确认）｜日期：2026-12-11｜决策人：总管

## 决定
成功直接返回资源 JSON；列表 `{items,page,pageSize,total}`；错误 `{code,message,details?,requestId}`；错误码在 OpenAPI 枚举。

## 理由
遵循标准库“不另造 ApiResponse<T> 包装”；HTTP 状态码本身表达成败，前端 client 统一处理。

## 备选与不选原因
统一 `{code,data,msg}` 包装：与状态码重复，类型更繁琐。
