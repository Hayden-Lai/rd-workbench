# 进度记录（progress.md）

> 任务状态的机器可读版在 `docs/tasks.json`；本文件记录人读信息：状态变化、审核意见、返工次数、里程碑汇报。新会话恢复顺序：README → tasks.json → 本文件 → open-questions.md → `git status`。

## 当前状态（2026-12-11 19:30 北京时间）
- 需求整理、页面清单、待确认问题、MVP 范围、开发方案（plan.md）已完成并提交；**等待用户确认 plan.md**，确认前不写业务代码。
- 下一步：用户确认 plan.md §16 的 6 条 → 开始 M0（TK-01～TK-11）。
- 未解决：测试用 PG18 的来源（plan §10.3）；目标服务器信息（plan §10.2）。

## 任务记录
| 任务 | 状态 | 审核方式 | 返工 | 审核意见摘要 | 费用 | P2 待办 |
|---|---|---|---|---|---|---|
| TK-11 | blocked | DeepSeek 自审 | 3 | CI 与契约检查脚本基本符合要求，但 check:contract 当前失败（redocly 12 个警告 + 路由缺失 GET /health），且 ci.yml 未按 DoD 要求使用 PG18 服务容器。 | $0.0220 | gitleaks job 中 GITHUB_TOKEN 注释过长，可简化。 |
| TK-07 | blocked | DeepSeek 自审 | 3 |  | $0.0011 | — |
| TK-06 | blocked | DeepSeek 自审 | 3 | 迁移执行器核心逻辑正确，但 typecheck 失败（根因：pg 类型导入与 PoolClient 类型使用不兼容），且测试文件在无数据库时使用 skipIf 静默跳过，违反集成测试必须明确报告未运行的要求。 | $0.0334 | — |
| TK-04 | blocked | DeepSeek 自审 | 3 | DoD 功能基本实现，但 lint 失败（http-exception.filter.ts 语法错误）导致四项检查不通过，必须修复后才能合入。 | $0.0431 | mapHttpStatus 将 404 映射为 NOT_FOUND，但任务要求 404 映射 NOT_FOUND 是合理；APP_VERSION 硬编码为 '0.1.0'，任务要求取 package.json version 或 '0.1.0 |
| TK-09 | done | DeepSeek 自审 | 0 | TK-09 实现符合 DoD，错误码与 OpenAPI 枚举一致，类型生成脚本可重复运行，枚举定义与 requirements §3.1 一致，四项检查全部通过。 | $0.0067 | — |
| TK-02 | done | DeepSeek 自审 | 2 | TK-02 契约基线任务全部 DoD 满足，四项检查与 openapi-merge/redocly 检查均通过，未发现 P0/P1 问题。 | $0.0299 | common.yaml 内容为空对象 {}，仅作占位，无实际组件。；deepMerge 函数中数组与标量直接覆盖，未对数组做合并策略说明；当前无数组组件，不影响功能。 |
| TK-08 | done | DeepSeek 自审 | 3 | TK-08 骨架任务全部 DoD 满足，四项检查通过，代码符合分层与安全约定，无 P0/P1 问题。 | $0.0393 | FALLBACK_MESSAGES_ZH 为本地硬编码中文文案，而任务要求使用 @rdw/shared 的 ERROR_；request<T> 对成功响应直接 `return data as T`，未对未知数据做运行时校验。当前骨架阶段可接受 |
| TK-05 | done | DeepSeek 自审 | 0 | TK-05 数据库层实现符合 DoD，四项检查通过，代码质量良好，无 P0/P1 问题。 | $0.0119 | query 方法中 params 类型为 readonly unknown[]，但传给 pg 时强制转换为 unknow；DbModule 中直接使用 process.env.DATABASE_URL，未通过配置模块（loadConfig）获 |
| TK-03 | done | DeepSeek 自审 | 0 | TK-03 原型切片脚本与产物符合 DoD，四项检查通过，脱敏与页面数量验证通过，未发现 P0/P1 问题。 | $0.0393 | 脚本未在 diff 中展示，无法确认其内部实现细节（如 CSS 花括号嵌套解析、@login 定位逻辑、截断逻辑）是否完；README 中未明确列出所有 P-xx 与 C-xx 的映射关系，仅说明文件含义。 |
| TK-01 | done | DeepSeek 自审 | 0 | TK-01 脚手架搭建符合任务卡要求，四项检查全部通过，DoD 全部满足，无 P0/P1 问题。 | $0.0062 | env.d.ts 中声明了 *.vue 模块，但 tsconfig.json 已配置 types: ["vite/cli；globals.node 应用于所有 js/ts 文件，包括 apps/web 下的文件，但 apps/web 的 ts |
| TK-10 | done | 总管亲审（用户已审，12/11 20:11） | 3 | 密钥只读环境变量、错误信息脱敏、范围护栏；DeepSeek 自审曾 3 轮未过（多为误报），以人工审核为准 | $0.1040 | — |

## 里程碑汇报
（M0～M3 各一段：做完什么、下一步、风险）

## 决策与变更记录
- 12/11 20:11 TK-10 由用户（Thanh Anh）亲审通过，审核方式记为「总管亲审」，tools/ 已入库。
- 12/11 20:11 TK-11 验收口径由「PG18 服务容器」改为「embedded-postgres（无需服务容器）」，与 12/11 已确认的决定一致，不属于方案变更。
- 12/11 20:11 所有写代码任务统一改用 deepseek-v4-pro（难任务开启 thinking），原因：flash 返工率过高，费用差异可忽略；审核员仍为 v4-pro 自审。
- 12/11 20:11 流水线新增 tools/gen_specs.py（生成 m1.json）与 tools/run_milestone.py（按依赖批量跑里程碑，blocked 任务及其下游跳过并记录）。API 任务隐含依赖 TK-04/TK-07，Web 任务隐含依赖 TK-08。

