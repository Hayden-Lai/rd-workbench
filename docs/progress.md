# 进度记录（progress.md）

> 任务状态的机器可读版在 `docs/tasks.json`；本文件记录人读信息：状态变化、审核意见、返工次数、里程碑汇报。新会话恢复顺序：README → tasks.json → 本文件 → open-questions.md → `git status`。

## 当前状态（2026-12-11 19:30 北京时间）
- 需求整理、页面清单、待确认问题、MVP 范围、开发方案（plan.md）已完成并提交；**等待用户确认 plan.md**，确认前不写业务代码。
- 下一步：用户确认 plan.md §16 的 6 条 → 开始 M0（TK-01～TK-11）。
- 未解决：测试用 PG18 的来源（plan §10.3）；目标服务器信息（plan §10.2）。

## 任务记录
| 任务 | 状态 | 审核方式 | 返工 | 审核意见摘要 | 费用 | P2 待办 |
|---|---|---|---|---|---|---|
| TK-11 | blocked | DeepSeek 自审 | 3 | CI 工作流与路由检查脚本主体实现正确，但 check:contract 脚本引用了不存在的 openapi-merge.mjs，导致检查失败；另有若干健壮性与规范问题需修复。 | $0.0284 | 脚本使用 console.warn 输出警告，但未在最终结果中体现警告数量，且警告信息可能被 CI 日志淹没。；gitleaks-action 使用 GITHUB_TOKEN 环境变量，虽非密钥硬编码，但需确认该 token 权限最 |
| TK-08 | done | DeepSeek 自审 | 3 | TK-08 骨架任务全部 DoD 满足，四项检查通过，代码符合分层与安全约定，无 P0/P1 问题。 | $0.0393 | FALLBACK_MESSAGES_ZH 为本地硬编码中文文案，而任务要求使用 @rdw/shared 的 ERROR_；request<T> 对成功响应直接 `return data as T`，未对未知数据做运行时校验。当前骨架阶段可接受 |
| TK-07 | blocked | DeepSeek 自审 | 3 |  | $0.0016 | — |
| TK-06 | blocked | DeepSeek 自审 | 3 | 迁移执行器核心逻辑与测试基本满足 DoD，但 typecheck 失败（根因：测试文件引用了不存在的 src/db/type-parsers 模块），且 D3 的『每个文件一个事务』语义与实现不符（外层大事务+savepoint，失败文件回 | $0.0306 | advisory lock 使用 pg_advisory_xact_lock 且与外层大事务绑定，若改为逐文件独立事务，；测试中 createTempDatabase 使用 admin 连接创建数据库，但未处理连接池/客户端在异常路径下的资源 |
| TK-05 | done | DeepSeek 自审 | 0 | TK-05 数据库层实现符合 DoD，四项检查通过，代码质量良好，无 P0/P1 问题。 | $0.0119 | query 方法中 params 类型为 readonly unknown[]，但传给 pg 时强制转换为 unknow；DbModule 中直接使用 process.env.DATABASE_URL，未通过配置模块（loadConfig）获 |
| TK-04 | blocked | DeepSeek 自审 | 3 | 核心功能与测试基本满足 DoD，但 typecheck 与 build 失败（根因是错误码常量未按方案从 @rdw/shared 引入，且本地定义与任务要求不符），且 openapi 合并脚本缺失导致契约检查无法执行，需修复后才能合入。 | $0.0366 | APP_VERSION 硬编码为 '0.1.0'，任务卡允许使用 package.json version 或 '0.1；DATABASE_URL 使用 z.string().url() 校验，但 PostgreSQL 连接串可能包含特殊字符 |
| TK-09 | blocked | DeepSeek 自审 | 3 | D1/D3 基本满足，但 D2 的 gen:api 脚本路径错误导致检查失败，且测试因缺少 yaml 依赖而失败，需修复。 | $0.0297 | 生成的 api-types.gen.ts 中 paths 和 operations 为空对象，可能因 openapi.y |
| TK-03 | done | DeepSeek 自审 | 0 | TK-03 原型切片脚本与产物符合 DoD，四项检查通过，脱敏与页面数量验证通过，未发现 P0/P1 问题。 | $0.0393 | 脚本未在 diff 中展示，无法确认其内部实现细节（如 CSS 花括号嵌套解析、@login 定位逻辑、截断逻辑）是否完；README 中未明确列出所有 P-xx 与 C-xx 的映射关系，仅说明文件含义。 |
| TK-02 | blocked | DeepSeek 自审 | 3 | 契约基线内容基本符合要求，但 openapi.yaml 生成物与脚本输出不一致（检查失败），且 data-model.md 表清单与 plan-db 参考资料存在多处偏差，需修正后重新生成。 | $0.0475 | common.yaml 仅含空 schemas: {}，作为占位文件意义不大，且可能引起混淆。；关闭 no-unused-components 规则的理由不充分，且该规则在 recommended 中默认开启，关闭可 |
| TK-01 | done | DeepSeek 自审 | 0 | TK-01 脚手架搭建符合任务卡要求，四项检查全部通过，DoD 全部满足，无 P0/P1 问题。 | $0.0062 | env.d.ts 中声明了 *.vue 模块，但 tsconfig.json 已配置 types: ["vite/cli；globals.node 应用于所有 js/ts 文件，包括 apps/web 下的文件，但 apps/web 的 ts |
| TK-10 | blocked | DeepSeek 自审（总管编写） | 3 | 工具链主体可用，selftest 通过，但存在一个会导致运行时报错的 P0（ds_client 使用未导入的 re 模块）以及若干 P1 流程缺陷，需修复后再合入。 | $0.0242 | PRICES 注释称来源为 _standards 调研，但该目录未在仓库中，价格估算依据不可追溯。；SECRET 正则中 `(api[_-]?key/secret/password)\s*[:=]\s*['\"][^'\ |

## 里程碑汇报
（M0～M3 各一段：做完什么、下一步、风险）
