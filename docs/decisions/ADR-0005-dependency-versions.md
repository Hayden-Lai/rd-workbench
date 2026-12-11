# ADR-0005 依赖版本取上一代稳定大版本

- 状态：已采纳（待用户在 plan.md 确认时一并确认）｜日期：2026-12-11｜决策人：总管

## 决定
NestJS 11.2.x、TypeScript 5.9.x、Vite 7.3.x、Vitest 3.2.x、ESLint 9.39.x、ECharts 5.6.x、pg-boss 11.1.x、zod 3.25.x。

## 理由
3 天内最小化未知破坏性变更；DeepSeek 对上一代 API 更熟；npm 上虽已有 NestJS 12、TS 7、Vite 8，但生态插件/类型兼容性我没验证。用户可要求改用最新版。

## 备选与不选原因
全部用最新大版本：风险高、验证成本高。
