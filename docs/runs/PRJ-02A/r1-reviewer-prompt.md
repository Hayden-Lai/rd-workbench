# PRJ-02A 第 1 轮 reviewer 提示词（2026-12-15 15:25:03 北京时间）

## system

你是「研发工作台 rd-workbench」的代码审核员（独立于写代码的模型，不要相信它的自述）。
根据：项目规则（AGENTS.md）、方案摘要、任务卡（DoD 与写入范围）、审查清单、脚本给出的四项检查与额外检查结果、以及 diff，逐条审查。

审查顺序：① 规格符合性（DoD 每条是否真的满足、是否超范围、是否符合接口/目录/分层约定）→ ② 正确性与可读性 → ③ 安全（SQL 参数化、密钥、权限、输入校验、日志泄露、依赖）。
分级：P0=错误/安全漏洞/DoD 未满足/检查失败的根因；P1=明显缺陷或违反规则、会导致后续返工；P2=建议、风格、可延后。
判定：
- approved：无 P0、无 P1（P2 可以有），且你认为 DoD 已满足（检查失败时不得 approved）。
- needs_changes：有 P0 或 P1，写代码的模型可以修好。
- blocked：任务卡本身矛盾/缺关键信息/需要人类决策，重写也无法解决。

只输出 json（不要 markdown 围栏），格式：
{"verdict":"approved|needs_changes|blocked","summary":"一两句话","dod":[{"id":"D1","met":true,"evidence":"依据"}],"tests_contradict_dod":false,"findings":[{"level":"P0|P1|P2","file":"路径","issue":"问题","fix":"具体修改建议"}]}

附加字段 tests_contradict_dod：若测试文件里的期望值/函数名与任务卡 DoD 或 requirements 测试向量（T-xx）矛盾（即「测试通过也是错的」），置 true，并在 findings 里写明哪个测试、期望值应是多少；否则 false。


## 审查清单
# 代码审查清单（总管审 DeepSeek 产出时用）

> 借鉴：XPoet/prompt-hub `.agents/skills/prompthub-review/SKILL.md`（只读、按文件行号、可操作问题）、obra/superpowers `task-reviewer-prompt.md`（“不要信实现者的报告”“先规格符合性、后代码质量”“测试输出要干净”）、
> addyosmani/agent-skills `code-review-and-quality`（五轴：正确性/可读性/架构/安全/性能；先看测试；“验证那个验证”）、OWASP Top 10:2025。
> 严重度沿用我们的 P0/P1/P2：**P0 必须修才能合入**（功能错、安全漏洞、数据丢失、契约不符、四项检查不过）；**P1 应修**（健壮性、边界、可维护性明显问题，本轮修，修不了要说明理由）；**P2 建议**（风格/优化，进 backlog，不阻塞，不计返工）。
> 停止条件：DoD 全部有证据 + 无 P0/P1 = 通过。不要因为“还能更好”继续打回（reviewer 总能再找出点东西）。

## 阶段 A：规格符合性（先做，不通过就不必看风格）
- [ ] 逐条对照任务卡 DoD：每条都有对应代码/测试/证据？没有证据的写“未验证”，不当作通过。
- [ ] 只改了 allowedPaths 内的文件？`git diff --stat` 与任务卡一致？有无顺手改动/新依赖？
- [ ] 与 OpenAPI 逐字一致：路径、方法、字段名、类型、必填、错误码、状态码；与 data-model/迁移一致？
- [ ] 与 PRD 的 FR/BR 编号一致？有无擅自决定【待确认】业务口径？
- [ ] 与设计稿 P-xx 一致（页面状态：加载/空/错误/无权限/提交中）？
- [ ] **不要信 DeepSeek 的 self_review / status**，以 diff 和实际检查输出为准。
- [ ] 测试：先看测试再看实现。断言具体吗？覆盖失败/边界/无权限吗？测试文件在实现步是否零改动？有无 `skip/only/xit`、删断言、放宽断言？
- [ ] 检查输出干净（无警告噪声）？四项检查是我亲自跑的，不是引用 DeepSeek 的说法？

## 阶段 B：代码质量与安全（五轴）
### 1 正确性
- [ ] 空值/空列表/边界值/分页上限/时区/金额舍入/并发重复提交/幂等
- [ ] 事务边界：多表写入同事务；失败回滚；审计与业务同事务
- [ ] 错误路径：错误码统一、前端有失败反馈、不吞异常
### 2 架构与可读性
- [ ] routes→services→repositories→db 单向依赖；routes 无业务逻辑；repositories 无业务规则
- [ ] 复用已有模块；无重复实现；无过度抽象（YAGNI）；单文件职责清晰、长度合理
- [ ] 命名准确（名字说明做什么）；注释写“为什么”；无死代码/注释掉的代码/调试输出
### 3 安全（对应 OWASP Top 10:2025）
| OWASP 2025 | 本栈检查点 |
|---|---|
| A01 访问控制失效（含 SSRF） | 每个接口：认证中间件？角色？**数据归属**（列表 SQL 带 owner/部门条件；详情/修改/删除/导出/附件同样查归属，不信任前端传的 userId）？出站 URL 请求是否限制域名/内网地址？ |
| A02 安全配置错误 | CORS 不是 `*`；错误响应无堆栈；默认口令；调试开关；CSP/安全头（前端部署）；.env 不入库 |
| A03 供应链失败 | 新增依赖是否必要、是否真实存在（防 AI 编造包名/抢注）、锁文件变化是否仅限本任务；`pnpm audit`；CI 用固定版本 |
| A04 加密失败 | 口令用 argon2/bcrypt/scrypt 等慢哈希；令牌随机且只存摘要；不自造加密；敏感字段脱敏 |
| A05 注入 | SQL 全参数化（含 ORDER BY/LIMIT 的白名单）；无 `v-html`/`innerHTML` 未净化输入；文件名/路径穿越；命令执行 |
| A06 不安全设计 | 限流（登录、验证码、导出）；业务规则在服务端；批量操作上限；不可逆操作有确认 |
| A07 认证失败 | 会话过期/失效/注销后旧令牌不可用；登录失败不泄露账号是否存在；Cookie 属性 + CSRF + Origin 校验（若用 Cookie） |
| A08 软件或数据完整性 | 反序列化/导入文件校验；CI 不执行不可信 PR 脚本；迁移文件不得被改写 |
| A09 日志与告警失败 | 关键操作有审计；日志不含口令/令牌/连接串/身份证等；有 request id |
| A10 异常处理不当 | 所有 await 有错误处理；失败不能“默认放行”（fail-open）；资源释放；超时 |
- [ ] 无硬编码密钥/连接串/测试口令；密钥扫描通过（gitleaks）
- [ ] AI 生成代码特有：有无“幻觉 API”（导入的函数/包/选项真实存在？对照 Context7 文档或类型检查）；有无看似合理但永远为真的校验；有无只在 happy path 上写对
- [ ] 提示注入面：任何把外部文本（用户输入、抓取的文档、第三方响应）拼进给大模型的提示词，或把大模型输出当命令/SQL/HTML 使用的地方 → 必须当不可信数据处理
### 4 性能
- [ ] N+1 查询；缺索引（对照 data-model 的查询条件）；无分页的列表；前端大列表/重复请求
### 5 数据库
- [ ] 迁移是新增文件、不改旧迁移；可回滚或有说明；大表加索引/改列的锁风险；回填脚本幂等；未执行远程迁移（需用户批准）

## 阶段 C：验证的验证
- [ ] 我跑的命令、退出码、关键输出已记入 progress.md；没跑的写“未执行”和原因
- [ ] 前端：无头 Chrome 实际点过 DoD 里的流程，控制台报错数=0，网络请求状态码正常，截图存档
- [ ] 变更说明/接口文档/数据模型文档已同步；CHANGELOG 草稿已记

## 输出格式（写进 progress.md 的审查意见）
```
任务 T<NN> 审查 第<k>轮　结论：通过｜打回｜阻塞
- [P0] apps/api/src/services/x.service.ts:42 场景：…… 影响：…… 最小修改：……
- [P1] ……
- [P2→backlog] ……
未验证项 / 风险：……
```


## AGENTS.md
# AGENTS.md（根规则）— 研发工作台 rd-workbench

> 草稿 v0.1，待用户确认。规则分三层：本文件管全局协作、范围、授权；`apps/web/AGENTS.md` 管前端；`apps/api/AGENTS.md` 管后端。改某目录前先读该目录规则；冲突时以更具体的目录规则为准，涉及范围与授权时以本文件为准。
> 保持短：只写「写错了会出事」的规则。长内容放 `docs/`。

## 1. 项目与依据
- 系统：研发部「月度工作与积分管理」。**手册 V6.1 是业务权威**，原型只借界面与交互。
- 读取顺序（新会话固定）：`README.md` → `docs/tasks.json` → `docs/progress.md` → `docs/open-questions.md` → `git status`。
- 需求：`docs/requirements.md`（规则编号 R-xxx、测试向量 T-xx）；页面：`docs/pages.md`；方案：`docs/plan.md`；契约：`docs/api/openapi.yaml`；数据模型：`docs/architecture/data-model.md`；术语：`docs/glossary.md`；决策：`docs/decisions/`。
- 标注：`[待确认 Qxx]` 的业务口径**不得自行定案**；发现需求/契约/模型/设计不一致，指出具体差异，不自行选择。

## 2. 技术栈（已拍板，不要改）
- pnpm monorepo：`apps/web`（Vue3+TS+Vite、ECharts、frappe-gantt）、`apps/api`（NestJS + Fastify、**PostgreSQL 18 原生 SQL，用 `pg`，不用任何 ORM/Prisma**、pg-boss）、`packages/shared`。
- Node ≥22.12；TypeScript 5.9；新增依赖必须在任务卡里列出并说明理由，锁文件只在「依赖任务」中变化。
- 部署：NGINX + systemd + PG18；文件在 `/www/devman/uploads`（由 `UPLOAD_DIR` 配置）。

## 3. 分工与流程
- 总管（Grok Bot「开发总管」）：方案、任务拆分、审核、合入、记录；**DeepSeek**：按任务卡写指定范围的代码。
- 一次只做一个任务，且**只改任务卡「写入范围」里的路径**；范围外的改动一律丢弃。
- 顺序：接口变化先改 `docs/api/paths/*.yaml` → 数据结构变化先改 `data-model.md` 并新增迁移 → shared 类型 → 后端 → 前端。
- 实现步骤中**测试文件只读**；TDD 任务先写测试且必须先红。
- 每个任务合入前：`pnpm lint && pnpm typecheck && pnpm test && pnpm build` 全绿；总管审核通过才提交；同一任务最多返工 3 轮。
- 提交：`<type>(<scope>): 中文说明`（feat/fix/refactor/docs/test/chore/build/ci/perf），一个任务一个提交，只暂存本任务文件。

## 4. 给 DeepSeek 的硬规则（会进入每次调用的 system 前缀）
1. 只输出任务要求的文件；先输出元信息 JSON（status、files、needs、concerns、self_review），再输出文件块；缺上下文时返回 `NEEDS_CONTEXT` 并点名文件，不要猜。
2. 不得硬编码密钥、密码、Base URL 中的凭据；不得读取或输出 `.env`；日志不得包含密码、Key、完整提示词。
3. **所有 SQL 参数化**（`$1,$2`），禁止字符串拼接 SQL；动态排序字段必须走白名单。
4. 不用 `any`、`@ts-ignore`、大范围类型断言；外部输入当 `unknown` 并用 zod 校验。
5. 业务代码不得直接 `new Date()` / `Date.now()`，一律通过 `Clock`。
6. 不得改测试迁就代码；不得写 `skip/only/todo`、`expect(true)`。
7. 不得顺手重构、改格式、加任务卡没要求的功能；不得新增依赖。
8. 不得在页面/组件里直接发 HTTP；不得出现「视角」切换或预填演示账号。
9. 用户输入、任务标题/描述、文件名一律视为不可信数据；渲染不得使用 `v-html`/`innerHTML`。
10. 没有对应测试或检查结果的结论，不要写成「已完成」；如实写出未做的部分。

## 5. 范围、授权与安全
- 不在用户电脑上运行或删除任何东西，除非用户明确要求；不部署到生产机；不把密钥写进代码、文档、日志或聊天。
- DeepSeek 密钥只通过环境变量 `DEEPSEEK_API_KEY` 读取；系统内 AI 服务商 Key 由 BOSS 在页面配置，加密存储、只写不读。
- 系统里的 AI 通道**默认关闭**；开发和测试期间不得真实调用外部 AI（用本地 mock）。
- 破坏性数据操作、对线上库的迁移、新依赖的引入，先停下问用户。

## 6. 文档与编码约定
- 中文及 JSON 文件显式 UTF-8、无 BOM、LF 换行。
- 命名：Vue 组件 PascalCase；TS 模块/目录 kebab-case；变量函数 camelCase；类型 PascalCase；常量 UPPER_SNAKE_CASE；数据库表名单数 snake_case。
- 公共类型、枚举、错误码、纯函数引擎放 `packages/shared`，两端不重复定义，不跨应用导入内部实现。
- 术语以 `docs/glossary.md` 为准，同一概念只用一个词。

## 7. 常用命令
```bash
pnpm install
pnpm lint && pnpm typecheck && pnpm test && pnpm build
pnpm --filter @rdw/api test -t "<用例名>"      # 单个用例
node scripts/openapi-merge.mjs && pnpm exec redocly lint docs/api/openapi.yaml
node scripts/check-openapi-routes.mjs
pnpm e2e                                         # headless Chrome
```


## apps/api/AGENTS.md
# apps/api/AGENTS.md — 后端规则（NestJS + Fastify + PostgreSQL 18 原生 SQL）

> 草稿 v0.1，待用户确认。先读根 `AGENTS.md`；本文件只补后端特有规则。

## 1. 分层（强制）
`controller → service → repository → db`
- **controller**：参数校验（zod）、鉴权装饰器、调用 service、组装响应；不写 SQL，不写业务规则。
- **service**：业务规则、编排、**事务（`db.tx`）**、审计、通知；只依赖 repository 与 `packages/shared` 引擎；不依赖 HTTP 上下文。
- **repository**：**唯一**接触 `pg` 的地方；每个方法接收 `Queryable`（连接池或事务连接）；SQL 写成命名常量；不含业务规则。
- 纯规则（积分、容量、跨月、验收判定、计划校验、周期变更、建议规则、权限解析）在 `packages/shared`，**不得在 service 里重写一份**。

## 2. SQL 规则
1. 全部参数化：`db.query(sql, [params])`；**禁止模板字符串/拼接把变量放进 SQL**。
2. 动态排序/筛选字段通过白名单映射；`IN` 用 `= ANY($1)`；分页用 `LIMIT/OFFSET` 参数。
3. 所有列表/详情查询必须经过 `buildScopeClause`（数据范围），不得绕过。
4. 并发敏感操作（认领、验收、发布、锁定）用 `SELECT … FOR UPDATE` 或带状态条件的 `UPDATE … WHERE status = $n`，并检查影响行数。
5. 迁移：`apps/api/migrations/NNNN_说明.sql` **只新增，不修改已有文件**；每个文件一个事务；先改 `docs/architecture/data-model.md`；破坏性变更用「扩展→迁移数据→收缩」。表名单数 snake_case，主键 `bigint generated always as identity`，时间 `timestamptz`，枚举用 `text + CHECK`。
6. 类型解析器在 `db/` 统一配置：`date`→`'YYYY-MM-DD'` 字符串，`numeric`/`bigint`→`number`。

## 3. 接口规则
- 前缀 `/api`，无 `/v1`。接口以 `docs/api/openapi.yaml` 为准，**先改 `docs/api/paths/<模块>.yaml` 再写代码**。
- 成功：单资源直接返回对象，创建 `201`，无内容 `204`；列表 `{items,page,pageSize,total}`（`page` 从 1，`pageSize` 默认 20 最大 100，`sort` 白名单，`-` 为降序）。
- 错误统一 `{code,message,details?,requestId}`；`message` 中文可展示；新增错误码先改契约；不泄露堆栈、SQL、账号是否存在。
- 全局守卫默认拒绝：每个路由必须有 `@RequirePerm('…')` 或显式 `@Public()`；权限、数据范围、自审限制在后端独立判断，**不信任前端**。
- 写操作要求 `X-Requested-With: rdw`；Cookie `rdw_session`（HttpOnly，SameSite=Lax）。

## 4. 业务红线（来自手册，写错即事故）
- 自审禁止：任何验收/抽查/审批不得由本人处理（BOSS 例外必须标记并写审计）；批量操作自动排除自己的任务。
- 个人移除权限优先；`role.manage`/`config.admin`/`score.view.*` 不可个人授予；BOSS 角色不可变；至少保留一个活跃 BOSS。
- 已发布结算只读，修改只能生成新版本；审计日志只追加（数据库触发器强制）。
- 周期变更：原因 ≥20 字、每任务最多 3 次（驳回也计数）、直属上级审批、审批人≠申请人。
- 证据说明 ≥50 字才能提交验收；验收通过后不可撤回。
- 积分按需推导，不建账本表；跨月预分/补足按 `packages/shared/engine/cross-month`。
- AI 通道默认关闭；Key 用 AES-256-GCM 加密，接口只返回 `****last4`；Base URL 仅 HTTPS 且拒绝内网地址；开发/测试不得真实调用。

## 5. 安全与日志
- 密码 argon2id；登录失败不泄露账号存在性；5 次错误锁 15 分钟。
- 上传：类型白名单+魔数校验+大小限制；uuid 文件名；下载鉴权并校验数据范围；防路径穿越。
- 日志用结构化日志并带 `requestId`；**不记录**密码、Key、Cookie、完整提示词、客户联系方式。
- 业务时间只用 `Clock`；定时任务（pg-boss）处理函数是接收 `now` 的普通方法，必须幂等。

## 6. 测试
- 单元：`packages/shared`（引擎/权限解析），每个测试向量 `it("T-xx …")`。
- 集成：Vitest + 真实 PostgreSQL 18（`TEST_DATABASE_URL`）；每个测试文件独立库/schema；未配置数据库时集成测试必须**明确报告未运行**，不得静默通过。
- 每个 DoD 条目对应至少一个测试名；权限类接口必须覆盖「未登录 401 / 无权限 403 / 越范围 404」。
- 命令：`pnpm --filter @rdw/api test`、`pnpm --filter @rdw/api test -t "<名>"`。

## 7. 目录
`src/modules/<领域>/{*.controller,*.service,*.repository,*.dto,*.module}.ts`、`src/common/`、`src/db/`、`src/jobs/`、`src/config/`；`migrations/`、`seeds/`、`scripts/`、`test/`。


## 方案摘要
# 方案摘要（plan-core，由 docs/plan.md 节选，供 DeepSeek 上下文使用）

已确认 12/11：测试库用 embedded-postgres（PG18，仅 devDependencies）；依赖用上一代稳定版（NestJS 11、TS 5.9、Vite 7、Vitest 3、ECharts 5.6）；跨月预分每月四舍五入到 0.1、验收当月补足。
包名：@rdw/web、@rdw/api、@rdw/shared。Node ≥22.12（本机 24）。pnpm 10。

### 2.1 版本表（2026-12-11 逐个用 `npm view` 核对过存在；锁文件以安装结果为准，TK-01 安装后回写本表）

| 层 | 选型 | 版本线 | 说明 |
|---|---|---|---|
| 运行时 | Node.js | **22 LTS（≥22.12）** | 用户要求 Node 20+；但 pg-boss 11 要求 Node ≥22，故统一 22。本机是 24.22.3，兼容 |
| 包管理 | pnpm workspace | 10.x（本机 10.34.6） | 结构 `apps/web`、`apps/api`、`packages/shared` |
| 语言 | TypeScript | 5.9.x | npm 上已有 7.x，**有意不用**（见 ADR-0005） |
| 前端 | Vue 3 + Vite + vue-router + Pinia | Vue 3.5.x、Vite 7.3.x、vue-router 4.6.x、Pinia 3.0.x | `<script setup lang="ts">`；插件 `@vitejs/plugin-vue` 6.x（与 Vite 7 配套，TK-01 核对 peer） |
| 图表 | ECharts | 5.6.x（按需引入） | 老板指定；6.x 已发布，选 5.6 是因 DeepSeek 对 5.x API 更熟，两者 API 基本兼容 |
| 甘特 | frappe-gantt | 1.2.x | 老板指定；P1 才用；1.x 与旧 0.x API 不同，用到时总管先读官方文档存 `docs/refs/` |
| 后端 | NestJS + Fastify | `@nestjs/*` 11.2.x（`platform-fastify`）、Fastify 5.x | 老板/用户指定；Nest 12 已发布，同样有意不用（ADR-0005） |
| 数据库 | PostgreSQL | **18**（用户拍板，原生 SQL，不用 ORM） | 迁移用纯 `.sql` 文件 |
| DB 驱动 | **`pg`（node-postgres）8.x** | 8.23.x | **二选一的结论见 §2.2** |
| 定时任务 | pg-boss | 11.1.x | 老板指定；以 PG 为队列，不引入 Redis |
| 校验 | zod | 3.25.x | 请求体/配置校验；类型与 `packages/shared` 共享 |
| 认证 | `@fastify/jwt` + `@fastify/cookie` + `argon2` | 10.x / 11.x / 0.45.x | JWT 放 httpOnly Cookie（Q06） |
| 上传 | `@fastify/multipart` | 10.x | 落盘 `/www/devman/uploads` |
| 测试 | Vitest | 3.2.x | 单元/集成/前端组件；前端 `@vue/test-utils` + jsdom |
| E2E | `playwright-core` + 本机 Chrome（headless） | 1.66.x | 不下载浏览器，直接用 `/usr/bin/google-chrome` |
| 契约 | OpenAPI 3.1 + Redocly CLI | `@redocly/cli` 2.x、`openapi-typescript` 7.x | 契约先行（ADR-0003） |
| 质量 | ESLint 9 + typescript-eslint 8 + eslint-plugin-vue + Prettier 3 | 9.39.x / 8.x / 10.x / 3.x | 四项检查：lint、typecheck、test、build |
| 临时 PG18（仅测试） | `embedded-postgres`（devDependency） | 18.x-beta 系列 | 本机没有 PG 服务端，**需你批准**才能安装，见 §10.3 |

### 3.2 分层规则（ESLint/护栏强制）

1. `controller → service → repository → db`，**禁止反向或跨层**；controller 不写 SQL，repository 不含业务规则。
2. **所有 SQL 参数化**：`db.query(text, params)` 是唯一入口；repository 之外不得 import `pg`；动态排序/筛选字段走白名单映射，不拼接用户输入。
3. 事务在 service 层开启（`db.tx(async q => …)`），repository 方法接收 `Queryable`（连接池或事务连接）。
4. **业务时间只通过 `Clock` 取得**（ESLint 禁止业务代码里 `new Date()` / `Date.now()`），便于测试和定时任务模拟时间。
5. 审计在同一事务内写入（失败则整个业务回滚），敏感字段脱敏。
6. 纯规则（积分、容量、跨月、验收判定、计划校验、周期变更、建议规则、权限解析）全部放 `packages/shared/src/engine` / `permissions`，**不依赖 Nest、不访问数据库**；API 与前端预览共用同一份。
7. 前端：页面/组件不直接发 HTTP，一律经 `src/api/*.ts` → `src/api/client.ts`。

## 4. 目录结构

```text
rd-workbench/
├─ AGENTS.md                      # 根规则（范围、授权、协作、给 DeepSeek 的硬规则）
├─ README.md  package.json  pnpm-workspace.yaml  tsconfig.base.json  eslint.config.js  .prettierrc  .nvmrc  .env.example
├─ apps/
│  ├─ api/
│  │  ├─ AGENTS.md                # 后端规则
│  │  ├─ migrations/              # 0001_baseline.sql … 只新增，不改旧文件
│  │  ├─ seeds/                   # 初始化种子（角色/权限/工作类型/参数/DoD/通知/建议规则）
│  │  ├─ scripts/                 # migrate.ts / create-boss.ts / seed-init.ts / seed-demo.ts(仅开发)
│  │  ├─ src/
│  │  │  ├─ main.ts  app.module.ts
│  │  │  ├─ config/               # zod 校验环境变量
│  │  │  ├─ common/               # errors、filters、guards、decorators、clock、request-id
│  │  │  ├─ db/                   # DbService、tx、类型解析
│  │  │  ├─ modules/<领域>/       # <name>.controller.ts / .service.ts / .repository.ts / .dto.ts / .module.ts
│  │  │  │    auth rbac users roles audit init params work-types calendar period
│  │  │  │    tasks plans files evidence acceptance cycle-change points settlement appeals
│  │  │  │    notifications dashboard profile support content suggestions ai
│  │  │  └─ jobs/                 # pg-boss：boss.module、registry、handlers/*
│  │  └─ test/                    # 集成测试（真实 PG）、helpers、authz 矩阵
│  └─ web/
│     ├─ AGENTS.md                # 前端规则
│     ├─ index.html  vite.config.ts
│     └─ src/
│        ├─ main.ts  App.vue
│        ├─ api/                  # client.ts（唯一 HTTP 出口）+ 每领域一个文件
│        ├─ router/  stores/  composables/  config/(menu.ts)
│        ├─ layouts/              # AppShell（侧栏/顶栏）
│        ├─ views/                # 一页一个文件；settings/、support/ 子目录
│        ├─ components/           # base/ form/ table/ + 领域组件目录
│        └─ styles/               # tokens.css themes.css base.css（来自原型）
├─ packages/shared/
│  └─ src/
│     ├─ engine/                  # capacity、cross-month、points、kpi、realtime、plan-validation、acceptance、cycle-change、insert-buffer、suggestions
│     ├─ permissions/             # resolveEffectivePermissions 等
│     ├─ calendar/                # 工作日纯函数
│     ├─ errors.ts  enums.ts  schemas/（zod）  api-types.gen.ts（由 openapi 生成）
├─ docs/
│  ├─ requirements.md pages.md open-questions.md mvp-scope.md plan.md progress.md tasks.json
│  ├─ api/{openapi.base.yaml, paths/*.yaml, components/*.yaml, openapi.yaml(生成)}
│  ├─ architecture/data-model.md   decisions/ADR-*.md   design/{proto/,pages/}   delivery/   testing/   refs/   source/   reference/
├─ deploy/{nginx/, systemd/, scripts/}   # 部署交付
├─ scripts/{ai/, security/, browser-check/, check-openapi-routes.mjs, openapi-merge.mjs, proto-slice.py}
├─ prompts/                        # 给 DeepSeek 的提示词模板（带版本号）
└─ tests/e2e/                      # Playwright 规格（headless Chrome）
```

---

## 5. 前端与 UI 方针

1. **照搬原型的视觉与交互**：原型 HTML 在 `docs/source/rd-workbench-prototype.html`（只读参考）。TK-03（总管）把它切成：`tokens.css`、`themes.css`（四套色调）、`components.css`，以及每页一份「渲染片段+类名清单」`docs/design/proto/pages/P-xx.txt`。DeepSeek 做某页时，只拿到该页片段 + 页面要点（pages.md 对应段）+ 接口契约，不读整个 1.6MB 文件。
2. **拆成 Vue 组件**：base（Button/Tag/Card/Modal/Toast…）→ form/table → 领域组件 → 页面。颜色只用 CSS 变量；四套主题用 `data-theme` 切换，localStorage 持久化。
3. **要删掉的原型元素**（pages.md §7）：「视角」切换、快速角色按钮、预填演示账号密码、写死的 2026-11、假的上传提示。登录页企微扫码区灰显并标「未启用」。
4. **五态**：每个页面实现加载/空/错误/无权限/提交中。
5. **前端统一经 `api/client.ts`**：非 2xx 抛 `ApiError`；401 跳登录；错误提示用后端 `code` 映射中文文案（表在 shared）。
6. **不做**：移动端适配、国际化（仅简体中文，≥1280 宽度，Chrome/Edge 最新版）。
7. **权限显示**：菜单与按钮由 `/api/auth/me` 返回的有效权限驱动（`usePermission`），**但后端始终独立鉴权**（前端隐藏≠安全）。

---

### 6.1 约定（ADR-0007）

- 表名**单数 snake_case**（`app_user` 避开保留字 `user`），字段 snake_case；主键 `id bigint generated always as identity`；业务编号另设唯一列（如 `task_no`）。
- 时间 `timestamptz`（以 Asia/Shanghai 展示）；日期 `date`，经类型解析器以 `YYYY-MM-DD` 字符串进出，避免时区漂移。
- 分值/人天 `numeric(8,2)`，解析为 number；**人天按 0.5 颗粒**（CHECK）；**跨月预分每月四舍五入到 0.1，验收补足月使合计恰好等于任务分 P**（手册未规定舍入，本规则为总管补充，见 requirements 与 §16 备注）。
- 枚举用 `text` + CHECK（比 PG enum 好迁移）；JSON 快照用 `jsonb`。
- 所有表有 `created_at`、`updated_at`；需乐观并发的表有 `version int`；软删除仅用于有历史引用的主数据（`is_active`），业务数据不物理删除。
- **迁移规则**：`apps/api/migrations/NNNN_<说明>.sql` **只新增、不修改旧文件**（执行器校验和，改动即失败）；先改 `data-model.md` 再写迁移；破坏性变更走「扩展→迁移数据→收缩」三步；每个迁移文件一个事务；上线迁移需用户批准。

## 8. 接口约定

### 8.1 契约（OpenAPI，ADR-0003）
- 契约先行：先改 `docs/api/paths/<模块>.yaml` 与 `components`，再写代码。`scripts/openapi-merge.mjs` 把 `openapi.base.yaml` + `paths/*.yaml` 合并成 `docs/api/openapi.yaml`（生成物，入库）；`redocly lint` 必须 0 error。
- `packages/shared` 用 `openapi-typescript` 生成 `api-types.gen.ts`；前端 `api/*.ts` 与后端 DTO 类型引用它；`scripts/check-openapi-routes.mjs` 校验 Nest 实际路由与契约 paths 互相无缺失。
- 前缀 `/api`，不加 `/v1`。

### 8.2 响应格式（ADR-0006）
- **成功**：单个资源直接返回 JSON 对象；无内容返回 `204`；创建返回 `201` + 资源。**列表**返回 `{ "items": [...], "page": 1, "pageSize": 20, "total": 135 }`。
- **错误**（统一）：`{ "code": "RULE_EVIDENCE_TOO_SHORT", "message": "证据说明不足 50 字", "details": { "min": 50, "actual": 34 }, "requestId": "…" }`，`message` 为中文、可直接展示；`details` 可选。
- 时间 ISO 8601（UTC，带 `Z`）；日期 `YYYY-MM-DD`；月份 `YYYY-MM`；金额类无；分值为 number（最多 2 位小数）。

### 8.3 状态码与错误码
| HTTP | 错误码前缀 | 例 |
|---|---|---|
| 400 | `VALIDATION_FAILED` | 字段校验失败（details 为字段级列表） |
| 401 | `AUTH_*` | `AUTH_UNAUTHENTICATED`、`AUTH_INVALID_CREDENTIALS`、`AUTH_LOCKED`、`AUTH_PASSWORD_WEAK`、`AUTH_MUST_CHANGE_PASSWORD` |
| 403 | `PERM_*` | `PERM_FORBIDDEN`、`PERM_SCOPE_DENIED`、`PERM_SELF_REVIEW` |
| 404 | `NOT_FOUND` | 资源不存在或无权看到（不泄露存在性） |
| 409 | `CONFLICT_*` | `CONFLICT_DUPLICATE`、`CONFLICT_CLAIMED`（已被认领）、`CONFLICT_VERSION` |
| 413/415 | `FILE_*` | `FILE_TOO_LARGE`、`FILE_TYPE_NOT_ALLOWED` |
| 422 | `RULE_*` | `RULE_DOD_REQUIRED`、`RULE_EVIDENCE_TOO_SHORT`、`RULE_CYCLE_REASON_TOO_SHORT`、`RULE_CYCLE_LIMIT_REACHED`、`RULE_CYCLE_LOCKED`、`RULE_TASK_STATE_INVALID`、`RULE_PERIOD_LOCKED`、`RULE_SETTLEMENT_PUBLISHED`、`RULE_LAST_BOSS`、`RULE_ROLE_IMMUTABLE`、`RULE_PLAN_NOT_CONFIRMED`、`RULE_INIT_REQUIRED`、`RULE_APPEAL_WINDOW_CLOSED` |
| 429 | `RATE_LIMITED` | 登录等限流 |
| 502/503 | `AI_*` | `AI_DISABLED`、`AI_PROVIDER_ERROR` |
| 500 | `INTERNAL_ERROR` | 不返回堆栈，只给 requestId |

错误码枚举单一来源：`openapi.base.yaml` → 生成到 `packages/shared`；新增错误码必须先改契约。

### 8.4 分页、排序、筛选
`GET /api/tasks?page=1&pageSize=20&sort=-due_date&status=active&owner=me&month=2026-12`：`page` 从 1 起；`pageSize` 默认 20、最大 100；`sort` 字段走各接口白名单，`-` 前缀降序；筛选为显式查询参数。

### 8.5 鉴权与幂等
Cookie 会话（§7.6）；写操作要求 `X-Requested-With: rdw`；状态变更类接口（验收、发布、认领）在事务内 `SELECT … FOR UPDATE` 或条件更新，重复提交返回当前状态或 `CONFLICT_*`；请求 ID 由服务端生成并回传 `X-Request-Id`。

---

### 9.1 分层
| 层 | 工具 | 内容 | 门槛 |
|---|---|---|---|
| 纯函数单元 | Vitest（`packages/shared`） | 引擎/权限解析/工作日历；**requirements §20 的 20 条测试向量逐条对应一个 `it("T-xx …")`** | 向量表（plan §15）每条都有任务认领 |
| API 集成 | Vitest + 真实 PostgreSQL 18 | 每个测试文件独立库/schema；覆盖迁移、repository、service、权限与数据范围、错误码 | 每个任务的 DoD 都有对应测试名 |
| 权限矩阵 | Vitest | 全路由 × 五角色 | TK-97 |
| 前端组件 | Vitest + @vue/test-utils + jsdom | 基础组件、关键表单与页面状态 | DoD 指定的用例 |
| E2E | `playwright-core` + headless Chrome | 3 条：月度闭环、跨月、多角色权限（TK-96） | `pnpm e2e` 全绿 |

### 9.2 四项检查（每个任务合入前、每个里程碑末、CI 都跑）
`pnpm lint`、`pnpm typecheck`（含 vue-tsc）、`pnpm test`、`pnpm build`；外加 `redocly lint`、`check-openapi-routes`、密钥扫描（gitleaks）、`pnpm audit --prod`。


## user

## 任务 PRJ-02A PRJ-02A 项目模块骨架、访问权限判定与只读接口（列表、详情）
## DoD
- D1 6 个模块文件 + app.module 注册；控制器级 @RequirePerm('project.view')　〔验证：审阅〕
- D2 可见性与 can_manage/show_points 按规格 6.2 与第 10 节；列表过滤在 SQL 中完成　〔验证：projects read 测试〕
- D3 进度两个算例 83/71 通过　〔验证：projects read 测试〕
- D4 规格第 7 节用例（按第 10 节修正）全部存在并通过、无跳过　〔验证：bash /workspace/projects/rd-diag/prj/apitest.sh test/projects-read.spec.ts〕
- D5 契约与路由一致　〔验证：node scripts/check-openapi-routes.mjs〕
- D6 lint/typecheck/test/build 通过　〔验证：pnpm lint && pnpm typecheck && pnpm test && pnpm build〕
## 允许写入范围
apps/api/src/modules/projects/**
apps/api/src/app.module.ts
docs/api/paths/projects.yaml
apps/api/test/projects-read.spec.ts
## 具体要求
严格按 docs/specs/PRJ-02A.md 实现（该规格由 product 角色编写、总管审核；第 10 节「总管审核修正」优先级最高）。只写允许范围内的文件。
## 检查结果
- lint：通过
```

```
- typecheck：通过
```

```
- test：通过
```

```
- build：通过
```

```
- projects read：失败
```
【关键报错行】
FAIL  test/projects-read.spec.ts [ test/projects-read.spec.ts ]
 Test Files  1 failed (1)
【输出末尾】
FAIL  test/projects-read.spec.ts [ test/projects-read.spec.ts ]
 Test Files  1 failed (1)
      Tests  18 skipped (18)
```
- openapi routes：失败
```
【输出末尾】
openapi-merge: 一致
以下 Nest 路由在 openapi.yaml 中缺失：
  - GET /ai/models（Nest: /workspace/projects/rd-workbench/apps/api/src/modules/ai/settings/ai-settings.controller.ts）
  - GET /ai/routes（Nest: /workspace/projects/rd-workbench/apps/api/src/modules/ai/settings/ai-settings.controller.ts）
  - PATCH /ai/routes/{feature}（Nest: /workspace/projects/rd-workbench/apps/api/src/modules/ai/settings/ai-settings.controller.ts）
```
## diff（docs/api/openapi.yaml、packages/shared/src/api-types.gen.ts 是流水线自动生成物，已从 diff 中排除，不要把它们判为违规）
```diff
diff --git a/apps/api/src/app.module.ts b/apps/api/src/app.module.ts
index 8d96501..21972ed 100644
--- a/apps/api/src/app.module.ts
+++ b/apps/api/src/app.module.ts
@@ -20,6 +20,7 @@ import { PeriodModule } from './modules/period/period.module';
 import { PlansModule } from './modules/plans/plans.module';
 import { PointsModule } from './modules/points/points.module';
 import { ProfileModule } from './modules/profile/profile.module';
+import { ProjectsModule } from './modules/projects/projects.module';
 import { RbacModule } from './modules/rbac/rbac.module';
 import { RolesModule } from './modules/roles/roles.module';
 import { SettlementModule } from './modules/settlement/settlement.module';
@@ -67,6 +68,7 @@ import { WorkTypesModule } from './modules/work-types/work-types.module';
     PlansModule,
     PointsModule,
     ProfileModule,
+    ProjectsModule,
     WorkTypesModule,
     NotificationsModule,
   ],
diff --git a/apps/api/src/modules/projects/project-access.ts b/apps/api/src/modules/projects/project-access.ts
new file mode 100644
index 0000000..43a6756
--- /dev/null
+++ b/apps/api/src/modules/projects/project-access.ts
@@ -0,0 +1,85 @@
+export type ProjectScope = 'self' | 'group' | 'team' | 'related' | 'all';
+export type ProjectMemberRole = 'member' | 'observer';
+
+const SCOPE_RANK: Record<ProjectScope, number> = {
+  self: 0,
+  group: 1,
+  team: 2,
+  related: 3,
+  all: 4,
+};
+
+export interface ProjectAccessInput {
+  userId: number;
+  permissions: string[];
+  scopes: string[];
+  pm_id: number;
+  deleted: boolean;
+  member_role: ProjectMemberRole | null;
+  in_scope: boolean;
+}
+
+export interface ProjectAccessResult {
+  visible: boolean;
+  can_manage: boolean;
+  show_points: boolean;
+}
+
+export function hasPermission(
+  permissions: readonly string[],
+  code: string,
+): boolean {
+  return permissions.includes('*') || permissions.includes(code);
+}
+
+export function maxScopeOf(scopes: readonly string[]): ProjectScope {
+  let result: ProjectScope = 'self';
+  let bestRank = SCOPE_RANK[result];
+
+  for (const scope of scopes) {
+    if (scope === 'self' || scope === 'group' || scope === 'team' || scope === 'related' || scope === 'all') {
+      const rank = SCOPE_RANK[scope];
+      if (rank > bestRank) {
+        bestRank = rank;
+        result = scope;
+      }
+    }
+  }
+
+  return result;
+}
+
+export function resolveProjectAccess(
+  input: ProjectAccessInput,
+): ProjectAccessResult {
+  if (input.deleted) {
+    return { visible: false, can_manage: false, show_points: false };
+  }
+
+  if (hasPermission(input.permissions, 'project.edit')) {
+    return { visible: true, can_manage: true, show_points: true };
+  }
+
+  if (input.pm_id === input.userId) {
+    return { visible: true, can_manage: true, show_points: true };
+  }
+
+  if (input.member_role !== null) {
+    return {
+      visible: true,
+      can_manage: false,
+      show_points: input.member_role === 'member',
+    };
+  }
+
+  const scope = maxScopeOf(input.scopes);
+  if (scope === 'all') {
+    return { visible: true, can_manage: false, show_points: false };
+  }
+
+  if ((scope === 'group' || scope === 'team') && input.in_scope) {
+    return { visible: true, can_manage: false, show_points: false };
+  }
+
+  return { visible: false, can_manage: false, show_points: false };
+}
diff --git a/apps/api/src/modules/projects/projects.controller.ts b/apps/api/src/modules/projects/projects.controller.ts
new file mode 100644
index 0000000..277dbde
--- /dev/null
+++ b/apps/api/src/modules/projects/projects.controller.ts
@@ -0,0 +1,36 @@
+import { Controller, Get, Param, Query, Req } from '@nestjs/common';
+import type { FastifyRequest } from 'fastify';
+
+import { RequirePerm } from '../../common/decorators/require-perm.decorator';
+import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
+import {
+  ProjectIdParamSchema,
+  ProjectListQuerySchema,
+  type ProjectListQuery,
+} from './projects.dto';
+import { ProjectsService } from './projects.service';
+
+type AuthedRequest = FastifyRequest & { user: { id: number } };
+
+@Controller('projects')
+@RequirePerm('project.view')
+export class ProjectsController {
+  constructor(private readonly projectsService: ProjectsService) {}
+
+  @Get()
+  async list(
+    @Query(new ZodValidationPipe(ProjectListQuerySchema))
+    query: ProjectListQuery,
+    @Req() request: AuthedRequest,
+  ) {
+    return this.projectsService.list(request.user.id, query);
+  }
+
+  @Get(':id')
+  async get(
+    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
+    @Req() request: AuthedRequest,
+  ) {
+    return this.projectsService.get(request.user.id, id);
+  }
+}
diff --git a/apps/api/src/modules/projects/projects.dto.ts b/apps/api/src/modules/projects/projects.dto.ts
new file mode 100644
index 0000000..7d240b7
--- /dev/null
+++ b/apps/api/src/modules/projects/projects.dto.ts
@@ -0,0 +1,11 @@
+import { z } from 'zod';
+
+export const ProjectIdParamSchema = z.coerce.number().int().positive();
+
+export const ProjectListQuerySchema = z.object({
+  status: z.enum(['active', 'paused', 'completed', 'cancelled']).optional(),
+  keyword: z.string().max(100).optional(),
+});
+
+export type ProjectIdParam = z.infer<typeof ProjectIdParamSchema>;
+export type ProjectListQuery = z.infer<typeof ProjectListQuerySchema>;
diff --git a/apps/api/src/modules/projects/projects.module.ts b/apps/api/src/modules/projects/projects.module.ts
new file mode 100644
index 0000000..f1b21e4
--- /dev/null
+++ b/apps/api/src/modules/projects/projects.module.ts
@@ -0,0 +1,18 @@
+import { Module } from '@nestjs/common';
+
+import { Clock, clock } from '../../common/clock';
+import { DbModule } from '../../db/db.module';
+import { ProjectsController } from './projects.controller';
+import { ProjectsRepository } from './projects.repository';
+import { ProjectsService } from './projects.service';
+
+@Module({
+  imports: [DbModule],
+  controllers: [ProjectsController],
+  providers: [
+    ProjectsService,
+    ProjectsRepository,
+    { provide: Clock, useValue: clock },
+  ],
+})
+export class ProjectsModule {}
diff --git a/apps/api/src/modules/projects/projects.repository.ts b/apps/api/src/modules/projects/projects.repository.ts
new file mode 100644
index 0000000..abee352
--- /dev/null
+++ b/apps/api/src/modules/projects/projects.repository.ts
@@ -0,0 +1,381 @@
+import type { Queryable } from '../../db/types';
+import type { ProjectMemberRole, ProjectScope } from './project-access';
+
+const DIRECT_GROUP_USER_IDS_SQL = `
+  WITH me AS (
+    SELECT COALESCE(org_unit_id, -1) AS org_unit_id
+      FROM app_user
+     WHERE id = $1
+  ),
+  direct_units AS (
+    SELECT org_unit_id AS id
+      FROM me
+    UNION
+    SELECT child.id
+      FROM org_unit child
+      JOIN me ON child.parent_id = me.org_unit_id
+  )
+  SELECT DISTINCT u.id
+    FROM app_user u
+    JOIN direct_units du ON u.org_unit_id = du.id
+`;
+
+const TEAM_USER_IDS_SQL = `
+  WITH RECURSIVE unit_tree AS (
+    SELECT me.org_unit_id AS id
+      FROM app_user me
+     WHERE me.id = $1
+       AND me.org_unit_id IS NOT NULL
+    UNION ALL
+    SELECT child.id
+      FROM org_unit child
+      JOIN unit_tree parent ON child.parent_id = parent.id
+  )
+  SELECT DISTINCT u.id
+    FROM app_user u
+    JOIN unit_tree t ON u.org_unit_id = t.id
+`;
+
+export interface ProjectAccessRow {
+  id: number;
+  pm_id: number;
+  deleted_at: Date | null;
+  member_role: ProjectMemberRole | null;
+  in_scope: boolean;
+}
+
+export interface ProjectSummaryRow {
+  id: number;
+  code: string;
+  name: string;
+  description: string;
+  difficulty: string;
+  priority: string;
+  status: string;
+  pm_id: number;
+  pm_name: string;
+  member_count: number;
+  task_total: number;
+  task_accepted: number;
+  progress: number;
+  plan_start: string | null;
+  plan_end: string | null;
+  deleted_at: Date | null;
+  member_role: ProjectMemberRole | null;
+  in_scope: boolean;
+}
+
+export interface ProjectDetailRow extends ProjectSummaryRow {
+  deliverables: Array<{ text: string; done: boolean }>;
+  paused_at: Date | null;
+  created_at: Date;
+}
+
+export interface ProjectMemberRow {
+  user_id: number;
+  display_name: string;
+  member_role: ProjectMemberRole;
+  is_pm: boolean;
+  open_task_count: number;
+}
+
+export interface ProjectListRepoInput {
+  userId: number;
+  isGlobal: boolean;
+  maxScope: ProjectScope;
+  scopeUserIds: number[];
+  status?: string;
+  keyword?: string | null;
+}
+
+export class ProjectsRepository {
+  async listGroupUserIds(q: Queryable, userId: number): Promise<number[]> {
+    const result = await q.query<{ id: number }>(DIRECT_GROUP_USER_IDS_SQL, [
+      userId,
+    ]);
+    return result.rows.map((row) => row.id);
+  }
+
+  async listTeamUserIds(q: Queryable, userId: number): Promise<number[]> {
+    const result = await q.query<{ id: number }>(TEAM_USER_IDS_SQL, [userId]);
+    return result.rows.map((row) => row.id);
+  }
+
+  async findAccessRow(
+    q: Queryable,
+    projectId: number,
+    userId: number,
+    scopeUserIds: number[],
+  ): Promise<ProjectAccessRow | null> {
+    const result = await q.query<ProjectAccessRow>(
+      `
+      SELECT
+        p.id,
+        p.pm_id,
+        p.deleted_at,
+        me.member_role,
+        (
+          p.pm_id = $2
+          OR me.user_id IS NOT NULL
+          OR p.pm_id = ANY($3::bigint[])
+          OR EXISTS (
+            SELECT 1
+              FROM project_member pm_scope
+             WHERE pm_scope.project_id = p.id
+               AND pm_scope.user_id = ANY($3::bigint[])
+          )
+        )::boolean AS in_scope
+        FROM project p
+        LEFT JOIN project_member me
+          ON me.project_id = p.id
+         AND me.user_id = $2
+       WHERE p.id = $1
+      `,
+      [projectId, userId, scopeUserIds],
+    );
+
+    return result.rows[0] ?? null;
+  }
+
+  async listProjectSummaries(
+    q: Queryable,
+    input: ProjectListRepoInput,
+  ): Promise<ProjectSummaryRow[]> {
+    const result = await q.query<ProjectSummaryRow>(
+      `
+      SELECT
+        p.id,
+        p.code,
+        p.name,
+        p.description,
+        p.difficulty,
+        p.priority,
+        p.status,
+        p.pm_id,
+        pm_user.display_name AS pm_name,
+        (SELECT COUNT(*)::int FROM project_member pmc WHERE pmc.project_id = p.id) AS member_count,
+        COALESCE(ts.task_total, 0)::int AS task_total,
+        COALESCE(ts.task_accepted, 0)::int AS task_accepted,
+        COALESCE(ts.progress, 0)::int AS progress,
+        ts.plan_start,
+        ts.plan_end,
+        p.deleted_at,
+        me.member_role,
+        (
+          p.pm_id = $1
+          OR me.user_id IS NOT NULL
+          OR p.pm_id = ANY($4::bigint[])
+          OR EXISTS (
+            SELECT 1
+              FROM project_member pm_scope
+             WHERE pm_scope.project_id = p.id
+               AND pm_scope.user_id = ANY($4::bigint[])
+          )
+        )::boolean AS in_scope
+        FROM project p
+        JOIN app_user pm_user ON pm_user.id = p.pm_id
+        LEFT JOIN project_member me
+          ON me.project_id = p.id
+         AND me.user_id = $1
+        LEFT JOIN LATERAL (
+          SELECT
+            (COUNT(*) FILTER (WHERE t.status <> 'cancelled'))::int AS task_total,
+            (COUNT(*) FILTER (WHERE t.status IN ('accepted', 'closed')))::int AS task_accepted,
+            CASE
+              WHEN COALESCE(SUM(t.fixed_points) FILTER (WHERE t.status <> 'cancelled'), 0) = 0 THEN 0
+              ELSE (
+                ROUND(
+                  COALESCE(SUM(
+                    CASE
+                      WHEN t.status IN ('accepted', 'closed') THEN 100
+                      WHEN t.status = 'rejected' THEN 0
+                      ELSE t.progress
+                    END * t.fixed_points
+                  ) FILTER (WHERE t.status <> 'cancelled'), 0)
+                  / SUM(t.fixed_points) FILTER (WHERE t.status <> 'cancelled'),
+                  0
+                )::int
+              )
+            END AS progress,
+            MIN(t.start_date) FILTER (WHERE t.status <> 'cancelled') AS plan_start,
+            MAX(t.due_date) FILTER (WHERE t.status <> 'cancelled') AS plan_end
+            FROM task t
+           WHERE t.project_id = p.id
+        ) ts ON TRUE
+       WHERE p.deleted_at IS NULL
+         AND (
+           $2::boolean
+           OR p.pm_id = $1
+           OR me.user_id IS NOT NULL
+           OR $3::text = 'all'
+           OR (
+             $3::text IN ('group', 'team')
+             AND (
+               p.pm_id = ANY($4::bigint[])
+               OR EXISTS (
+                 SELECT 1
+                   FROM project_member pm_scope
+                  WHERE pm_scope.project_id = p.id
+                    AND pm_scope.user_id = ANY($4::bigint[])
+               )
+             )
+           )
+         )
+         AND ($5::text IS NULL OR p.status = $5)
+         AND (
+           $6::text IS NULL
+           OR p.name LIKE $6 ESCAPE '\\'
+           OR p.code LIKE $6 ESCAPE '\\'
+         )
+       ORDER BY p.created_at DESC, p.id DESC
+      `,
+      [
+        input.userId,
+        input.isGlobal,
+        input.maxScope,
+        input.scopeUserIds,
+        input.status ?? null,
+        input.keyword ?? null,
+      ],
+    );
+
+    return result.rows;
+  }
+
+  async findProjectDetail(
+    q: Queryable,
+    projectId: number,
+    input: {
+      userId: number;
+      isGlobal: boolean;
+      maxScope: ProjectScope;
+      scopeUserIds: number[];
+    },
+  ): Promise<ProjectDetailRow | null> {
+    const result = await q.query<ProjectDetailRow>(
+      `
+      SELECT
+        p.id,
+        p.code,
+        p.name,
+        p.description,
+        p.difficulty,
+        p.priority,
+        p.status,
+        p.pm_id,
+        pm_user.display_name AS pm_name,
+        (SELECT COUNT(*)::int FROM project_member pmc WHERE pmc.project_id = p.id) AS member_count,
+        COALESCE(ts.task_total, 0)::int AS task_total,
+        COALESCE(ts.task_accepted, 0)::int AS task_accepted,
+        COALESCE(ts.progress, 0)::int AS progress,
+        ts.plan_start,
+        ts.plan_end,
+        p.deleted_at,
+        p.deliverables,
+        p.paused_at,
+        p.created_at,
+        me.member_role,
+        (
+          p.pm_id = $1
+          OR me.user_id IS NOT NULL
+          OR p.pm_id = ANY($4::bigint[])
+          OR EXISTS (
+            SELECT 1
+              FROM project_member pm_scope
+             WHERE pm_scope.project_id = p.id
+               AND pm_scope.user_id = ANY($4::bigint[])
+          )
+        )::boolean AS in_scope
+        FROM project p
+        JOIN app_user pm_user ON pm_user.id = p.pm_id
+        LEFT JOIN project_member me
+          ON me.project_id = p.id
+         AND me.user_id = $1
+        LEFT JOIN LATERAL (
+          SELECT
+            (COUNT(*) FILTER (WHERE t.status <> 'cancelled'))::int AS task_total,
+            (COUNT(*) FILTER (WHERE t.status IN ('accepted', 'closed')))::int AS task_accepted,
+            CASE
+              WHEN COALESCE(SUM(t.fixed_points) FILTER (WHERE t.status <> 'cancelled'), 0) = 0 THEN 0
+              ELSE (
+                ROUND(
+                  COALESCE(SUM(
+                    CASE
+                      WHEN t.status IN ('accepted', 'closed') THEN 100
+                      WHEN t.status = 'rejected' THEN 0
+                      ELSE t.progress
+                    END * t.fixed_points
+                  ) FILTER (WHERE t.status <> 'cancelled'), 0)
+                  / SUM(t.fixed_points) FILTER (WHERE t.status <> 'cancelled'),
+                  0
+                )::int
+              )
+            END AS progress,
+            MIN(t.start_date) FILTER (WHERE t.status <> 'cancelled') AS plan_start,
+            MAX(t.due_date) FILTER (WHERE t.status <> 'cancelled') AS plan_end
+            FROM task t
+           WHERE t.project_id = p.id
+        ) ts ON TRUE
+       WHERE p.deleted_at IS NULL
+         AND p.id = $5
+         AND (
+           $2::boolean
+           OR p.pm_id = $1
+           OR me.user_id IS NOT NULL
+           OR $3::text = 'all'
+           OR (
+             $3::text IN ('group', 'team')
+             AND (
+               p.pm_id = ANY($4::bigint[])
+               OR EXISTS (
+                 SELECT 1
+                   FROM project_member pm_scope
+                  WHERE pm_scope.project_id = p.id
+                    AND pm_scope.user_id = ANY($4::bigint[])
+               )
+             )
+           )
+         )
+      `,
+      [input.userId, input.isGlobal, input.maxScope, input.scopeUserIds, projectId],
+    );
+
+    return result.rows[0] ?? null;
+  }
+
+  async listMembers(q: Queryable, projectId: number): Promise<ProjectMemberRow[]> {
+    const result = await q.query<ProjectMemberRow>(
+      `
+      SELECT
+        u.id AS user_id,
+        u.display_name,
+        COALESCE(pm.member_role, 'member') AS member_role,
+        (u.id = (SELECT p.pm_id FROM project p WHERE p.id = $1)) AS is_pm,
+        (
+          SELECT COUNT(*)::int
+            FROM task t
+           WHERE t.project_id = $1
+             AND t.owner_id = u.id
+             AND t.status NOT IN ('cancelled', 'accepted', 'closed')
+        ) AS open_task_count
+        FROM (
+          SELECT p.pm_id AS user_id
+            FROM project p
+           WHERE p.id = $1
+          UNION
+          SELECT pm_all.user_id
+            FROM project_member pm_all
+           WHERE pm_all.project_id = $1
+        ) members
+        JOIN app_user u ON u.id = members.user_id
+        LEFT JOIN project_member pm
+          ON pm.project_id = $1
+         AND pm.user_id = u.id
+       ORDER BY u.id ASC
+      `,
+      [projectId],
+    );
+
+    return result.rows;
+  }
+}
diff --git a/apps/api/src/modules/projects/projects.service.ts b/apps/api/src/modules/projects/projects.service.ts
new file mode 100644
index 0000000..ad0a259
--- /dev/null
+++ b/apps/api/src/modules/projects/projects.service.ts
@@ -0,0 +1,196 @@
+import { Injectable } from '@nestjs/common';
+
+import { AppError } from '../../common/errors/app-error';
+import { DbService } from '../../db/db.service';
+import { PermissionService } from '../rbac/permission.service';
+import {
+  hasPermission,
+  maxScopeOf,
+  resolveProjectAccess,
+  type ProjectAccessResult,
+  type ProjectScope,
+} from './project-access';
+import type { ProjectListQuery } from './projects.dto';
+import {
+  type ProjectDetailRow,
+  type ProjectMemberRow,
+  type ProjectSummaryRow,
+  ProjectsRepository,
+} from './projects.repository';
+
+export interface ProjectSummary {
+  id: number;
+  code: string;
+  name: string;
+  description: string;
+  difficulty: string;
+  priority: string;
+  status: string;
+  pm_id: number;
+  pm_name: string;
+  member_count: number;
+  task_total: number;
+  task_accepted: number;
+  progress: number;
+  plan_start: string | null;
+  plan_end: string | null;
+  can_manage: boolean;
+}
+
+export interface ProjectDetail extends ProjectSummary {
+  deliverables: Array<{ text: string; done: boolean }>;
+  paused_at: Date | null;
+  created_at: Date;
+  show_points: boolean;
+  members: ProjectMemberRow[];
+}
+
+interface CurrentUserContext {
+  userId: number;
+  permissions: string[];
+  scopes: string[];
+}
+
+@Injectable()
+export class ProjectsService {
+  constructor(
+    private readonly db: DbService,
+    private readonly repository: ProjectsRepository,
+    private readonly permissionService: PermissionService,
+  ) {}
+
+  async list(
+    userId: number,
+    query: ProjectListQuery,
+  ): Promise<{ items: ProjectSummary[] }> {
+    const context = await this.permissionService.getCurrentUserContext(userId);
+    const maxScope = maxScopeOf(context.scopes);
+    const scopeUserIds = await this.resolveScopeUserIds(maxScope, userId);
+    const keyword = query.keyword?.trim() || null;
+
+    const rows = await this.repository.listProjectSummaries(this.db, {
+      userId,
+      isGlobal: hasPermission(context.permissions, 'project.edit'),
+      maxScope,
+      scopeUserIds,
+      status: query.status,
+      keyword,
+    });
+
+    return {
+      items: rows.map((row) => this.toSummary(row, context)),
+    };
+  }
+
+  async get(userId: number, projectId: number): Promise<ProjectDetail> {
+    const context = await this.permissionService.getCurrentUserContext(userId);
+    const maxScope = maxScopeOf(context.scopes);
+    const scopeUserIds = await this.resolveScopeUserIds(maxScope, userId);
+
+    return this.db.tx(async (q) => {
+      const row = await this.repository.findProjectDetail(q, projectId, {
+        userId,
+        isGlobal: hasPermission(context.permissions, 'project.edit'),
+        maxScope,
+        scopeUserIds,
+      });
+
+      if (!row) {
+        throw new AppError('NOT_FOUND', '项目不存在');
+      }
+
+      const access = this.accessOf(row, context);
+      if (!access.visible) {
+        throw new AppError('NOT_FOUND', '项目不存在');
+      }
+
+      const members = await this.repository.listMembers(q, projectId);
+
+      return {
+        ...this.toSummary(row, context),
+        deliverables: row.deliverables,
+        paused_at: row.paused_at,
+        created_at: row.created_at,
+        show_points: access.show_points,
+        members,
+      };
+    });
+  }
+
+  async getAccess(
+    userId: number,
+    projectId: number,
+  ): Promise<ProjectAccessResult> {
+    const context = await this.permissionService.getCurrentUserContext(userId);
+    const maxScope = maxScopeOf(context.scopes);
+    const scopeUserIds = await this.resolveScopeUserIds(maxScope, userId);
+    const row = await this.repository.findAccessRow(
+      this.db,
+      projectId,
+      userId,
+      scopeUserIds,
+    );
+
+    if (!row) {
+      return { visible: false, can_manage: false, show_points: false };
+    }
+
+    return this.accessOf(row, context);
+  }
+
+  private async resolveScopeUserIds(
+    scope: ProjectScope,
+    userId: number,
+  ): Promise<number[]> {
+    if (scope === 'group') {
+      return this.repository.listGroupUserIds(this.db, userId);
+    }
+
+    if (scope === 'team') {
+      return this.repository.listTeamUserIds(this.db, userId);
+    }
+
+    return [];
+  }
+
+  private accessOf(
+    row: Pick<ProjectSummaryRow, 'pm_id' | 'deleted_at' | 'member_role' | 'in_scope'>,
+    context: CurrentUserContext,
+  ): ProjectAccessResult {
+    return resolveProjectAccess({
+      userId: context.userId,
+      permissions: context.permissions,
+      scopes: context.scopes,
+      pm_id: row.pm_id,
+      deleted: row.deleted_at !== null,
+      member_role: row.member_role,
+      in_scope: row.in_scope,
+    });
+  }
+
+  private toSummary(
+    row: ProjectSummaryRow | ProjectDetailRow,
+    context: CurrentUserContext,
+  ): ProjectSummary {
+    const access = this.accessOf(row, context);
+
+    return {
+      id: row.id,
+      code: row.code,
+      name: row.name,
+      description: row.description,
+      difficulty: row.difficulty,
+      priority: row.priority,
+      status: row.status,
+      pm_id: row.pm_id,
+      pm_name: row.pm_name,
+      member_count: row.member_count,
+      task_total: row.task_total,
+      task_accepted: row.task_accepted,
+      progress: row.progress,
+      plan_start: row.plan_start,
+      plan_end: row.plan_end,
+      can_manage: access.can_manage,
+    };
+  }
+}
diff --git a/apps/api/test/projects-read.spec.ts b/apps/api/test/projects-read.spec.ts
new file mode 100644
index 0000000..61a80aa
--- /dev/null
+++ b/apps/api/test/projects-read.spec.ts
@@ -0,0 +1,401 @@
+import { afterAll, beforeAll, describe, expect, it } from 'vitest';
+import type { FastifyInstance } from 'fastify';
+
+import { createTestApp, type TestApp } from './helpers/test-app';
+import { createTestDatabase, type TestDatabase } from './helpers/test-db';
+
+interface IdRow {
+  id: number;
+}
+
+let db!: TestDatabase;
+let app!: TestApp;
+let fastify!: FastifyInstance;
+
+let salesId!: number;
+let bossId!: number;
+let managerId!: number;
+let leaderId!: number;
+let eAId!: number;
+let eBId!: number;
+let eCId!: number;
+let eDId!: number;
+let pmOtherId!: number;
+
+let p1Id!: number;
+let p2Id!: number;
+let p3Id!: number;
+let p4Id!: number;
+
+let periodId!: number;
+
+function cookie(userId: number, username: string): string {
+  const token = fastify.jwt.sign({ sub: userId, username, tv: 0 });
+  return `rdw_session=${token}`;
+}
+
+function listUrl(query: Record<string, string> = {}): string {
+  const search = new URLSearchParams(query).toString();
+  return `/api/projects${search ? `?${search}` : ''}`;
+}
+
+async function injectGet(
+  url: string,
+  userId: number,
+  username: string,
+) {
+  return fastify.inject({
+    method: 'GET',
+    url,
+    headers: {
+      cookie: cookie(userId, username),
+    },
+  });
+}
+
+async function seedRole(code: string, scope: string): Promise<number> {
+  const result = await db.pool.query<IdRow>(
+    `INSERT INTO role (code, name, description, data_scope, is_default, is_immutable, is_active)
+     VALUES ($1, $1, '', $2, true, false, true)
+     RETURNING id`,
+    [code, scope],
+  );
+  return result.rows[0]!.id;
+}
+
+async function grant(roleId: number, code: string): Promise<void> {
+  await db.pool.query(
+    `INSERT INTO role_permission (role_id, permission_id)
+     SELECT $1, id FROM permission WHERE code = $2
+     ON CONFLICT DO NOTHING`,
+    [roleId, code],
+  );
+}
+
+async function insertUser(
+  username: string,
+  displayName: string,
+  roleId: number,
+  orgUnitId: number | null = null,
+): Promise<number> {
+  const result = await db.pool.query<IdRow>(
+    `INSERT INTO app_user
+       (username, display_name, password_hash, status, primary_role_id, org_unit_id, token_version)
+     VALUES ($1, $2, 'hash', 'active', $3, $4, 0)
+     RETURNING id`,
+    [username, displayName, roleId, orgUnitId],
+  );
+  const id = result.rows[0]!.id;
+  await db.pool.query(
+    `INSERT INTO user_role (user_id, role_id, is_primary) VALUES ($1, $2, true)`,
+    [id, roleId],
+  );
+  return id;
+}
+
+async function insertProject(
+  code: string,
+  name: string,
+  pmId: number,
+  status: string,
+  deletedAt: Date | null = null,
+): Promise<number> {
+  const result = await db.pool.query<IdRow>(
+    `INSERT INTO project
+       (code, name, description, difficulty, priority, status, pm_id, deliverables, created_by, deleted_at)
+     VALUES ($1, $2, '', 'M', 'P2', $3, $4, '[]'::jsonb, $3, $5)
+     RETURNING id`,
+    [code, name, pmId, status, deletedAt],
+  );
+  return result.rows[0]!.id;
+}
+
+async function addProjectMember(
+  projectId: number,
+  userId: number,
+  memberRole: 'member' | 'observer',
+): Promise<void> {
+  await db.pool.query(
+    `INSERT INTO project_member (project_id, user_id, member_role)
+     VALUES ($1, $2, $3)`,
+    [projectId, userId, memberRole],
+  );
+}
+
+async function insertTask(
+  taskNo: string,
+  projectId: number,
+  ownerId: number,
+  fixedPoints: number,
+  status: string,
+  progress: number,
+): Promise<void> {
+  await db.pool.query(
+    `INSERT INTO task
+       (task_no, title, owner_id, project_id, category, work_type_code, work_type_snapshot,
+        fixed_points, priority, status, start_date, due_date, plan_days, progress,
+        dod_snapshot, is_cross_month, is_sampled, source_type, source_id, created_by, period_id)
+     VALUES
+       ($1, $1, $2, $3, 'A', 'DEV', '{}'::jsonb,
+        $4, 'P2', $5, '2026-12-01', '2026-12-31', 1, $6,
+        '{}'::jsonb, false, false, NULL, NULL, $2, $7)`,
+    [taskNo, ownerId, projectId, fixedPoints, status, progress, periodId],
+  );
+}
+
+beforeAll(async () => {
+  db = await createTestDatabase();
+  app = await createTestApp({ databaseUrl: db.url });
+  fastify = app.app.getHttpAdapter().getInstance() as FastifyInstance;
+
+  for (const code of [
+    '*',
+    'project.view',
+    'project.create',
+    'project.edit',
+    'project.delete',
+  ]) {
+    await db.pool.query(
+      `INSERT INTO permission (code) VALUES ($1) ON CONFLICT (code) DO NOTHING`,
+      [code],
+    );
+  }
+
+  const bossRole = await seedRole('boss_prj', 'all');
+  const managerRole = await seedRole('manager_prj', 'team');
+  const groupLeaderRole = await seedRole('group_leader_prj', 'group');
+  const engineerRole = await seedRole('engineer_prj', 'self');
+  const salesRole = await seedRole('sales_ops_prj', 'related');
+
+  await grant(bossRole, '*');
+  for (const permission of [
+    'project.view',
+    'project.create',
+    'project.edit',
+    'project.delete',
+  ]) {
+    await grant(managerRole, permission);
+  }
+  await grant(groupLeaderRole, 'project.view');
+  await grant(engineerRole, 'project.view');
+
+  const groupUnit = await db.pool.query<IdRow>(
+    `INSERT INTO org_unit (type, name, parent_id)
+     VALUES ('group', '测试一组', NULL)
+     RETURNING id`,
+  );
+  const groupUnitId = groupUnit.rows[0]!.id;
+
+  salesId = await insertUser('sales_prj', '销售', salesRole);
+  bossId = await insertUser('boss_prj', 'BOSS', bossRole);
+  managerId = await insertUser('manager_prj', '经理', managerRole);
+  leaderId = await insertUser('group_leader_prj', '组长', groupLeaderRole, groupUnitId);
+  eAId = await insertUser('engineer_prj_a', '工程师A', engineerRole, groupUnitId);
+  eBId = await insertUser('engineer_prj_b', '工程师B', engineerRole, groupUnitId);
+  eCId = await insertUser('engineer_prj_c', '工程师C', engineerRole);
+  eDId = await insertUser('engineer_prj_d', '工程师D', engineerRole);
+  pmOtherId = await insertUser('engineer_prj_pm_other', '其他项目PM', engineerRole);
+
+  const periodResult = await db.pool.query<IdRow>(
+    `INSERT INTO period (month, status) VALUES ('2026-12', 'active') RETURNING id`,
+  );
+  periodId = periodResult.rows[0]!.id;
+
+  p1Id = await insertProject('PRJ-001', '研发工作台', eAId, 'active');
+  p2Id = await insertProject('PRJ-002', '网关项目', pmOtherId, 'paused');
+  p3Id = await insertProject('PRJ-003', '已删除项目', eAId, 'active', new Date('2026-12-01T00:00:00.000Z'));
+  p4Id = await insertProject('PRJ-004', '算例项目', eAId, 'paused');
+
+  await db.pool.query(
+    `UPDATE project
+        SET deliverables = '[{"text":"需求文档","done":true},{"text":"接口文档","done":false}]'::jsonb
+      WHERE id = $1`,
+    [p1Id],
+  );
+
+  await addProjectMember(p1Id, eBId, 'member');
+  await addProjectMember(p1Id, eCId, 'observer');
+
+  await insertTask('PRJ-T-001', p1Id, eAId, 20, 'accepted', 100);
+  await insertTask('PRJ-T-002', p1Id, eAId, 10, 'active', 50);
+  await insertTask('PRJ-T-003', p1Id, eAId, 5, 'cancelled', 0);
+
+  await insertTask('PRJ-T-004', p4Id, eAId, 20, 'accepted', 100);
+  await insertTask('PRJ-T-005', p4Id, eAId, 10, 'active', 50);
+  await insertTask('PRJ-T-006', p4Id, eAId, 5, 'cancelled', 0);
+  await insertTask('PRJ-T-007', p4Id, eAId, 5, 'rejected', 0);
+}, 120000);
+
+afterAll(async () => {
+  await app?.close();
+  await db?.drop();
+}, 120000);
+
+describe('projects read', () => {
+  it('sales 访问项目列表返回 403', async () => {
+    const res = await injectGet('/api/projects', salesId, 'sales_prj');
+    expect(res.statusCode).toBe(403);
+    expect(res.json<{ code: string }>().code).toBe('PERM_FORBIDDEN');
+  });
+
+  it('sales 访问项目详情返回 403', async () => {
+    const res = await injectGet(`/api/projects/${p1Id}`, salesId, 'sales_prj');
+    expect(res.statusCode).toBe(403);
+    expect(res.json<{ code: string }>().code).toBe('PERM_FORBIDDEN');
+  });
+
+  it('eD 非成员列表不含 P1', async () => {
+    const res = await injectGet('/api/projects', eDId, 'engineer_prj_d');
+    expect(res.statusCode).toBe(200);
+    const body = res.json<{ items: Array<{ id: number }> }>();
+    expect(body.items.some((item) => item.id === p1Id)).toBe(false);
+  });
+
+  it('eD 非成员访问 P1 详情返回 404', async () => {
+    const res = await injectGet(`/api/projects/${p1Id}`, eDId, 'engineer_prj_d');
+    expect(res.statusCode).toBe(404);
+    expect(res.json<{ code: string }>().code).toBe('NOT_FOUND');
+  });
+
+  it('eA 为 PM 时 can_manage=true', async () => {
+    const res = await injectGet(`/api/projects/${p1Id}`, eAId, 'engineer_prj_a');
+    expect(res.statusCode).toBe(200);
+    const body = res.json<{ can_manage: boolean; show_points: boolean }>();
+    expect(body.can_manage).toBe(true);
+    expect(body.show_points).toBe(true);
+  });
+
+  it('eB 普通成员 can_manage=false、show_points=true', async () => {
+    const res = await injectGet(`/api/projects/${p1Id}`, eBId, 'engineer_prj_b');
+    expect(res.statusCode).toBe(200);
+    const body = res.json<{ can_manage: boolean; show_points: boolean }>();
+    expect(body.can_manage).toBe(false);
+    expect(body.show_points).toBe(true);
+  });
+
+  it('eC observer show_points=false', async () => {
+    const res = await injectGet(`/api/projects/${p1Id}`, eCId, 'engineer_prj_c');
+    expect(res.statusCode).toBe(200);
+    const body = res.json<{ can_manage: boolean; show_points: boolean }>();
+    expect(body.can_manage).toBe(false);
+    expect(body.show_points).toBe(false);
+  });
+
+  it('组长看得到 eA 的项目且 can_manage=false、show_points=false', async () => {
+    const listRes = await injectGet('/api/projects', leaderId, 'group_leader_prj');
+    expect(listRes.statusCode).toBe(200);
+    const listBody = listRes.json<{ items: Array<{ id: number }> }>();
+    expect(listBody.items.some((item) => item.id === p1Id)).toBe(true);
+
+    const detailRes = await injectGet(
+      `/api/projects/${p1Id}`,
+      leaderId,
+      'group_leader_prj',
+    );
+    expect(detailRes.statusCode).toBe(200);
+    const body = detailRes.json<{ can_manage: boolean; show_points: boolean }>();
+    expect(body.can_manage).toBe(false);
+    expect(body.show_points).toBe(false);
+  });
+
+  it('manager 看全部项目', async () => {
+    const res = await injectGet('/api/projects', managerId, 'manager_prj');
+    expect(res.statusCode).toBe(200);
+    const body = res.json<{ items: Array<{ id: number }> }>();
+    expect(body.items.some((item) => item.id === p1Id)).toBe(true);
+    expect(body.items.some((item) => item.id === p2Id)).toBe(true);
+  });
+
+  it('boss 看全部项目', async () => {
+    const res = await injectGet('/api/projects', bossId, 'boss_prj');
+    expect(res.statusCode).toBe(200);
+    const body = res.json<{ items: Array<{ id: number }> }>();
+    expect(body.items.some((item) => item.id === p1Id)).toBe(true);
+    expect(body.items.some((item) => item.id === p2Id)).toBe(true);
+  });
+
+  it('软删项目所有人 404', async () => {
+    const res = await injectGet(`/api/projects/${p3Id}`, eAId, 'engineer_prj_a');
+    expect(res.statusCode).toBe(404);
+    expect(res.json<{ code: string }>().code).toBe('NOT_FOUND');
+  });
+
+  it('进度算例 1：20 分 accepted + 10 分 active 50% + 5 分 cancelled', async () => {
+    const res = await injectGet(`/api/projects/${p1Id}`, eAId, 'engineer_prj_a');
+    expect(res.statusCode).toBe(200);
+    const body = res.json<{
+      progress: number;
+      task_total: number;
+      task_accepted: number;
+    }>();
+    expect(body.progress).toBe(83);
+    expect(body.task_total).toBe(2);
+    expect(body.task_accepted).toBe(1);
+  });
+
+  it('进度算例 2：再加 5 分 rejected', async () => {
+    const res = await injectGet(`/api/projects/${p4Id}`, eAId, 'engineer_prj_a');
+    expect(res.statusCode).toBe(200);
+    const body = res.json<{
+      progress: number;
+      task_total: number;
+      task_accepted: number;
+    }>();
+    expect(body.progress).toBe(71);
+    expect(body.task_total).toBe(3);
+    expect(body.task_accepted).toBe(1);
+  });
+
+  it('keyword 按 code 筛选', async () => {
+    const res = await injectGet(
+      listUrl({ keyword: 'PRJ-001' }),
+      managerId,
+      'manager_prj',
+    );
+    expect(res.statusCode).toBe(200);
+    const body = res.json<{ items: Array<{ id: number }> }>();
+    expect(body.items.map((item) => item.id)).toEqual([p1Id]);
+  });
+
+  it('keyword 按 name 筛选', async () => {
+    const res = await injectGet(
+      listUrl({ keyword: '研发' }),
+      managerId,
+      'manager_prj',
+    );
+    expect(res.statusCode).toBe(200);
+    const body = res.json<{ items: Array<{ id: number }> }>();
+    expect(body.items.map((item) => item.id)).toEqual([p1Id]);
+  });
+
+  it('status 筛选', async () => {
+    const res = await injectGet(
+      listUrl({ status: 'active' }),
+      managerId,
+      'manager_prj',
+    );
+    expect(res.statusCode).toBe(200);
+    const body = res.json<{ items: Array<{ id: number }> }>();
+    expect(body.items.map((item) => item.id)).toEqual([p1Id]);
+  });
+
+  it('非法 status 返回 400', async () => {
+    const res = await injectGet(
+      listUrl({ status: 'invalid' }),
+      managerId,
+      'manager_prj',
+    );
+    expect(res.statusCode).toBe(400);
+    expect(res.json<{ code: string }>().code).toBe('VALIDATION_FAILED');
+  });
+
+  it('非法 id 返回 400', async () => {
+    const res = await injectGet(
+      '/api/projects/abc',
+      managerId,
+      'manager_prj',
+    );
+    expect(res.statusCode).toBe(400);
+    expect(res.json<{ code: string }>().code).toBe('VALIDATION_FAILED');
+  });
+});
diff --git a/docs/api/paths/projects.yaml b/docs/api/paths/projects.yaml
new file mode 100644
index 0000000..f0c1856
--- /dev/null
+++ b/docs/api/paths/projects.yaml
@@ -0,0 +1,182 @@
+/projects:
+  get:
+    operationId: listProjects
+    tags:
+      - projects
+    summary: 项目列表
+    parameters:
+      - name: status
+        in: query
+        required: false
+        description: 按项目状态精确筛选。
+        schema:
+          type: string
+          enum: [active, paused, completed, cancelled]
+      - name: keyword
+        in: query
+        required: false
+        description: 按项目名称或编号模糊匹配。
+        schema:
+          type: string
+          maxLength: 100
+    responses:
+      '200':
+        description: 成功
+        content:
+          application/json:
+            schema:
+              type: object
+              required: [items]
+              properties:
+                items:
+                  type: array
+                  items:
+                    &project_summary
+                    type: object
+                    required:
+                      - id
+                      - code
+                      - name
+                      - description
+                      - difficulty
+                      - priority
+                      - status
+                      - pm_id
+                      - pm_name
+                      - member_count
+                      - task_total
+                      - task_accepted
+                      - progress
+                      - plan_start
+                      - plan_end
+                      - can_manage
+                    properties:
+                      id:
+                        type: integer
+                        format: int64
+                      code:
+                        type: string
+                      name:
+                        type: string
+                      description:
+                        type: string
+                      difficulty:
+                        type: string
+                        enum: [S, M, L, XL]
+                      priority:
+                        type: string
+                        enum: [P0, P1, P2, P3]
+                      status:
+                        type: string
+                        enum: [active, paused, completed, cancelled]
+                      pm_id:
+                        type: integer
+                        format: int64
+                      pm_name:
+                        type: string
+                      member_count:
+                        type: integer
+                        minimum: 0
+                      task_total:
+                        type: integer
+                        minimum: 0
+                      task_accepted:
+                        type: integer
+                        minimum: 0
+                      progress:
+                        type: integer
+                        minimum: 0
+                        maximum: 100
+                      plan_start:
+                        type: [string, 'null']
+                      plan_end:
+                        type: [string, 'null']
+                      can_manage:
+                        type: boolean
+      '400':
+        $ref: '#/components/responses/BadRequest'
+      '401':
+        $ref: '#/components/responses/Unauthorized'
+      '403':
+        $ref: '#/components/responses/Forbidden'
+
+/projects/{id}:
+  parameters:
+    - name: id
+      in: path
+      required: true
+      description: 项目 ID。
+      schema:
+        type: integer
+        format: int64
+        minimum: 1
+  get:
+    operationId: getProject
+    tags:
+      - projects
+    summary: 项目详情
+    responses:
+      '200':
+        description: 成功
+        content:
+          application/json:
+            schema:
+              allOf:
+                - *project_summary
+                - type: object
+                  required:
+                    - deliverables
+                    - paused_at
+                    - created_at
+                    - show_points
+                    - members
+                  properties:
+                    deliverables:
+                      type: array
+                      items:
+                        type: object
+                        required: [text, done]
+                        properties:
+                          text:
+                            type: string
+                          done:
+                            type: boolean
+                    paused_at:
+                      type: [string, 'null']
+                    created_at:
+                      type: string
+                      format: date-time
+                    show_points:
+                      type: boolean
+                    members:
+                      type: array
+                      items:
+                        type: object
+                        required:
+                          - user_id
+                          - display_name
+                          - member_role
+                          - is_pm
+                          - open_task_count
+                        properties:
+                          user_id:
+                            type: integer
+                            format: int64
+                          display_name:
+                            type: string
+                          member_role:
+                            type: string
+                            enum: [member, observer]
+                          is_pm:
+                            type: boolean
+                          open_task_count:
+                            type: integer
+                            minimum: 0
+      '400':
+        $ref: '#/components/responses/BadRequest'
+      '401':
+        $ref: '#/components/responses/Unauthorized'
+      '403':
+        $ref: '#/components/responses/Forbidden'
+      '404':
+        $ref: '#/components/responses/NotFound'

```
请输出 json。