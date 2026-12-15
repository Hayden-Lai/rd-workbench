# PRJ-02B 第 0 轮 reviewer 提示词（2026-12-15 16:20:39 北京时间）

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

## LIKE / ILIKE 模糊查询口径（PRJ-02A 误判补充）
- 参数化传值 + `ESCAPE '\'`，并把输入中的 `\`、`%`、`_` 各前缀 `\`（先处理反斜杠），就是正确写法，不是 SQL 注入，不要定为 P0/P1。只有把用户输入字符串拼接进 SQL 才算注入。
- 超出规格的建议（规格没要求的字段、分页等）最多定为 P2 建议，不作为打回理由；规格本身前后矛盾时，在 findings 里指出矛盾，交总管裁决。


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

## 任务 PRJ-02B PRJ-02B 项目新建、编辑、删除接口
## DoD
- D1 POST/PATCH/DELETE 三个路由与方法级权限按规格第 9 节 1–2　〔验证：审阅〕
- D2 新建事务、编号生成、成员校验、交付物、PM 转交、结束态 422、删除前置 422、审计四种 action 按规格第 9 节 4–11　〔验证：projects write 测试〕
- D3 规格第 7 节用例（按第 10 节修正）全部存在并通过、无跳过　〔验证：bash /workspace/projects/rd-diag/prj/apitest.sh test/projects-write.spec.ts〕
- D4 PRJ-02A 已有测试 projects-read.spec.ts 仍全部通过　〔验证：bash /workspace/projects/rd-diag/prj/apitest.sh test/projects-read.spec.ts〕
- D5 projects 路由与契约一致（AI 模块 3 个路由缺失是既有问题，不归本任务，不要去改）　〔验证：bash /workspace/projects/rd-diag/prj/openapi_proj_check.sh〕
- D6 lint/typecheck/test/build 通过　〔验证：pnpm lint && pnpm typecheck && pnpm test && pnpm build〕
## 允许写入范围
apps/api/src/modules/projects/projects.controller.ts
apps/api/src/modules/projects/projects.service.ts
apps/api/src/modules/projects/projects.repository.ts
apps/api/src/modules/projects/projects.dto.ts
apps/api/src/modules/projects/projects.module.ts
docs/api/paths/projects.yaml
apps/api/test/projects-write.spec.ts
## 具体要求
严格按 docs/specs/PRJ-02B.md 实现（product 角色编写、总管审核；第 10 节「总管审核修正」优先级最高）。规格编写时 PRJ-02A 代码尚未合入：若规格对 PRJ-02A 现有代码（方法名、类型、文件结构）的描述与上下文中的实际代码不一致，以实际代码为准，并在实际代码基础上追加，不改 PRJ-02A 已有行为。测试里 SQL 参数遇到同一个 $n 既当 text 又当 bigint 用时显式 ::bigint / ::text 转换，避免 inconsistent types deduced。只写允许范围内的文件。
## 检查结果
- lint：失败
```
【关键报错行】
  15:5  error  'bossId' is assigned a value but never used  @typescript-eslint/no-unused-vars
✖ 7 problems (1 error, 6 warnings)
 ELIFECYCLE  Command failed with exit code 1.
【输出末尾】
  15:5  error  'bossId' is assigned a value but never used  @typescript-eslint/no-unused-vars

/workspace/projects/rd-workbench/apps/web/src/components/dashboard/TodoCard.vue
  17:5  warning  Prop "acceptanceReview" should be optional  vue/no-required-prop-with-default

/workspace/projects/rd-workbench/apps/web/src/components/settings/users.spec.ts
   13:33  warning  There is more than one component in this file  vue/one-component-per-file
   20:33  warning  There is more than one component in this file  vue/one-component-per-file
   51:38  warning  There is more than one component in this file  vue/one-component-per-file
  126:39  warning  There is more than one component in this file  vue/one-component-per-file
  127:21  warning  Prop "to" should define at least its type      vue/require-prop-types

✖ 7 problems (1 error, 6 warnings)

 ELIFECYCLE  Command failed with exit code 1.
```
- typecheck：失败
```
【关键报错行】
src/api-types.gen.ts(6991,123): error TS2339: Property 'schema' does not exist on type '{ id: number; code: string; name: string; description: string; difficulty: "S" | "M" | "L" | "XL"; priority: "P0" | "P1" | "P2" | "P3"; status: "active" | "cancelled" | "paused" | "completed"; ... 13 more ...; me
src/api-types.gen.ts(7154,123): error TS2339: Property 'schema' does not exist on type '{ id: number; code: string; name: string; description: string; difficulty: "S" | "M" | "L" | "XL"; priority: "P0" | "P1" | "P2" | "P3"; status: "active" | "cancelled" | "paused" | "completed"; ... 13 more ...; me
 ERR_PNPM_RECURSIVE_RUN_FIRST_FAIL  @rdw/shared@0.0.0 build: `tsc -p tsconfig.build.json`
 ELIFECYCLE  Command failed with exit code 2.
【输出末尾】
> rd-workbench@0.0.0 typecheck /workspace/projects/rd-workbench
> pnpm --filter @rdw/shared run build && pnpm -r --if-present run typecheck


> @rdw/shared@0.0.0 build /workspace/projects/rd-workbench/packages/shared
> tsc -p tsconfig.build.json

src/api-types.gen.ts(6991,123): error TS2339: Property 'schema' does not exist on type '{ id: number; code: string; name: string; description: string; difficulty: "S" | "M" | "L" | "XL"; priority: "P0" | "P1" | "P2" | "P3"; status: "active" | "cancelled" | "paused" | "completed"; ... 13 more ...; me
src/api-types.gen.ts(7154,123): error TS2339: Property 'schema' does not exist on type '{ id: number; code: string; name: string; description: string; difficulty: "S" | "M" | "L" | "XL"; priority: "P0" | "P1" | "P2" | "P3"; status: "active" | "cancelled" | "paused" | "completed"; ... 13 more ...; me
/workspace/projects/rd-workbench/packages/shared:
 ERR_PNPM_RECURSIVE_RUN_FIRST_FAIL  @rdw/shared@0.0.0 build: `tsc -p tsconfig.build.json`
Exit status 2
 ELIFECYCLE  Command failed with exit code 2.
```
- test：失败
```
【关键报错行】
src/api-types.gen.ts(6991,123): error TS2339: Property 'schema' does not exist on type '{ id: number; code: string; name: string; description: string; difficulty: "S" | "M" | "L" | "XL"; priority: "P0" | "P1" | "P2" | "P3"; status: "active" | "cancelled" | "paused" | "completed"; ... 13 more ...; me
src/api-types.gen.ts(7154,123): error TS2339: Property 'schema' does not exist on type '{ id: number; code: string; name: string; description: string; difficulty: "S" | "M" | "L" | "XL"; priority: "P0" | "P1" | "P2" | "P3"; status: "active" | "cancelled" | "paused" | "completed"; ... 13 more ...; me
 ERR_PNPM_RECURSIVE_RUN_FIRST_FAIL  @rdw/shared@0.0.0 build: `tsc -p tsconfig.build.json`
 ELIFECYCLE  Test failed. See above for more details.
【输出末尾】
> rd-workbench@0.0.0 test /workspace/projects/rd-workbench
> pnpm --filter @rdw/shared run build && pnpm -r --if-present run test


> @rdw/shared@0.0.0 build /workspace/projects/rd-workbench/packages/shared
> tsc -p tsconfig.build.json

src/api-types.gen.ts(6991,123): error TS2339: Property 'schema' does not exist on type '{ id: number; code: string; name: string; description: string; difficulty: "S" | "M" | "L" | "XL"; priority: "P0" | "P1" | "P2" | "P3"; status: "active" | "cancelled" | "paused" | "completed"; ... 13 more ...; me
src/api-types.gen.ts(7154,123): error TS2339: Property 'schema' does not exist on type '{ id: number; code: string; name: string; description: string; difficulty: "S" | "M" | "L" | "XL"; priority: "P0" | "P1" | "P2" | "P3"; status: "active" | "cancelled" | "paused" | "completed"; ... 13 more ...; me
/workspace/projects/rd-workbench/packages/shared:
 ERR_PNPM_RECURSIVE_RUN_FIRST_FAIL  @rdw/shared@0.0.0 build: `tsc -p tsconfig.build.json`
Exit status 2
 ELIFECYCLE  Test failed. See above for more details.
```
- build：失败
```
【关键报错行】
packages/shared build: src/api-types.gen.ts(6991,123): error TS2339: Property 'schema' does not exist on type '{ id: number; code: string; name: string; description: string; difficulty: "S" | "M" | "L" | "XL"; priority: "P0" | "P1" | "P2" | "P3"; status: "active" | "cancelled" | "paused" | "complete
packages/shared build: src/api-types.gen.ts(7154,123): error TS2339: Property 'schema' does not exist on type '{ id: number; code: string; name: string; description: string; difficulty: "S" | "M" | "L" | "XL"; priority: "P0" | "P1" | "P2" | "P3"; status: "active" | "cancelled" | "paused" | "complete
packages/shared build: Failed
 ERR_PNPM_RECURSIVE_RUN_FIRST_FAIL  @rdw/shared@0.0.0 build: `tsc -p tsconfig.build.json`
 ELIFECYCLE  Command failed with exit code 2.
【输出末尾】
> rd-workbench@0.0.0 build /workspace/projects/rd-workbench
> pnpm -r --if-present run build

Scope: 3 of 4 workspace projects
packages/shared build$ tsc -p tsconfig.build.json
packages/shared build: src/api-types.gen.ts(6991,123): error TS2339: Property 'schema' does not exist on type '{ id: number; code: string; name: string; description: string; difficulty: "S" | "M" | "L" | "XL"; priority: "P0" | "P1" | "P2" | "P3"; status: "active" | "cancelled" | "paused" | "complete
packages/shared build: src/api-types.gen.ts(7154,123): error TS2339: Property 'schema' does not exist on type '{ id: number; code: string; name: string; description: string; difficulty: "S" | "M" | "L" | "XL"; priority: "P0" | "P1" | "P2" | "P3"; status: "active" | "cancelled" | "paused" | "complete
packages/shared build: Failed
/workspace/projects/rd-workbench/packages/shared:
 ERR_PNPM_RECURSIVE_RUN_FIRST_FAIL  @rdw/shared@0.0.0 build: `tsc -p tsconfig.build.json`
Exit status 2
 ELIFECYCLE  Command failed with exit code 2.
```
- projects write：失败
```
【关键报错行】
   × projects write > manager 创建项目成功，code 自动生成 PRJ-001，成员含 PM 和成员 9ms
   × projects write > 再建一个不传 code 的项目自动生成 PRJ-002 3ms
   × projects write > 传重复 code 返回 409 3ms
   × projects write > member_ids 含 sales 返回 400 且项目未创建 3ms
   × projects write > deliverables 去空格去空行 3ms
   × projects write > eA(PM) PATCH 改名返回 200 3ms
   × projects write > eD(非成员) PATCH 返回 404 3ms
   × projects write > PATCH 空 body 返回 400 2ms
   × projects write > PATCH deliverables 勾选 done=true 生效 2ms
   × projects write > PM 转交给 eC（非成员）后 eC 成为 PM，eA 降为成员且 PATCH 403 2ms
   × projects write > 项目 completed 后 PATCH 返回 422 3ms
   × projects write > 有 active 任务的项目 DELETE 返回 422 4ms
   × projects write > 空项目 manager DELETE 返回 204，之后 GET 返回 404 2ms
⎯⎯⎯⎯⎯⎯ Failed Tests 13 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  test/projects-write.spec.ts > projects write > manager 创建项目成功，code 自动生成 PRJ-001，成员含 PM 和成员
AssertionError: expected 403 to be 201 // Object.is equality
 FAIL  test/projects-write.spec.ts > projects write > 再建一个不传 code 的项目自动生成 PRJ-002
 FAIL  test/projects-write.spec.ts > projects write > 传重复 code 返回 409
AssertionError: expected 403 to be 409 // Object.is equality
 FAIL  test/projects-write.spec.ts > projects write > member_ids 含 sales 返回 400 且项目未创建
AssertionError: expected 403 to be 400 // Object.is equality
    289|     expect(res.json<{ code: string }>().code).toBe('VALIDATION_FAILED'…
 FAIL  test/projects-write.spec.ts > projects write > deliverables 去空格去空行
 FAIL  test/projects-write.spec.ts > projects write > eA(PM) PATCH 改名返回 200
AssertionError: expected 403 to be 200 // Object.is equality
 FAIL  test/projects-write.spec.ts > projects write > eD(非成员) PATCH 返回 404
AssertionError: expected 403 to be 404 // Object.is equality
 FAIL  test/projects-write.spec.ts > projects write > PATCH 空 body 返回 400
    360|     expect(res.json<{ code: string }>().code).toBe('VALIDATION_FAILED'…
 FAIL  test/projects-write.spec.ts > projects write > PATCH deliverables 勾选 done=true 生效
 FAIL  test/projects-write.spec.ts > projects write > PM 转交给 eC（非成员）后 eC 成为 PM，eA 降为成员且 PATCH 403
 FAIL  test/projects-write.spec.ts > projects write > 项目 completed 后 PATCH 返回 422
AssertionError: expected 403 to be 422 // Object.is equality
 FAIL  test/projects-write.spec.ts > projects write > 有 active 任务的项目 DELETE 返回 422
 FAIL  test/projects-write.spec.ts > projects write > 空项目 manager DELETE 返回 204，之后 GET 返回 404
 Test Files  1 failed (1)
      Tests  13 failed | 4 passed (17)
【输出末尾】
 FAIL  test/projects-write.spec.ts > projects write > PATCH 空 body 返回 400
AssertionError: expected 403 to be 400 // Object.is equality
    360|     expect(res.json<{ code: string }>().code).toBe('VALIDATION_FAILED'…
 FAIL  test/projects-write.spec.ts > projects write > PATCH deliverables 勾选 done=true 生效
AssertionError: expected 403 to be 200 // Object.is equality
 FAIL  test/projects-write.spec.ts > projects write > PM 转交给 eC（非成员）后 eC 成为 PM，eA 降为成员且 PATCH 403
AssertionError: expected 403 to be 200 // Object.is equality
 FAIL  test/projects-write.spec.ts > projects write > 项目 completed 后 PATCH 返回 422
AssertionError: expected 403 to be 422 // Object.is equality
 FAIL  test/projects-write.spec.ts > projects write > 有 active 任务的项目 DELETE 返回 422
AssertionError: expected 403 to be 422 // Object.is equality
 FAIL  test/projects-write.spec.ts > projects write > 空项目 manager DELETE 返回 204，之后 GET 返回 404
AssertionError: expected 403 to be 201 // Object.is equality
 Test Files  1 failed (1)
      Tests  13 failed | 4 passed (17)
```
- projects read：通过
```

```
- openapi projects：通过
```

```
## diff（docs/api/openapi.yaml、packages/shared/src/api-types.gen.ts 是流水线自动生成物，已从 diff 中排除，不要把它们判为违规）
```diff
diff --git a/apps/api/src/modules/projects/projects.controller.ts b/apps/api/src/modules/projects/projects.controller.ts
index 7a2a501..c92e301 100644
--- a/apps/api/src/modules/projects/projects.controller.ts
+++ b/apps/api/src/modules/projects/projects.controller.ts
@@ -1,12 +1,27 @@
-import { Controller, Get, Param, Query, Req } from '@nestjs/common';
+import {
+  Body,
+  Controller,
+  Delete,
+  Get,
+  HttpCode,
+  Param,
+  Patch,
+  Post,
+  Query,
+  Req,
+} from '@nestjs/common';
 import type { FastifyRequest } from 'fastify';
 
 import { RequirePerm } from '../../common/decorators/require-perm.decorator';
 import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
 import {
+  ProjectCreateSchema,
   ProjectIdParamSchema,
   ProjectListQuerySchema,
+  ProjectUpdateSchema,
+  type ProjectCreateDto,
   type ProjectListQuery,
+  type ProjectUpdateDto,
 } from './projects.dto';
 import { ProjectsService } from './projects.service';
 
@@ -26,6 +41,16 @@ export class ProjectsController {
     return this.projectsService.list(request.user, query);
   }
 
+  @Post()
+  @RequirePerm('project.create')
+  async create(
+    @Body(new ZodValidationPipe(ProjectCreateSchema))
+    body: ProjectCreateDto,
+    @Req() request: AuthedRequest,
+  ) {
+    return this.projectsService.create(request.user, body);
+  }
+
   @Get(':id')
   async get(
     @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
@@ -33,4 +58,24 @@ export class ProjectsController {
   ) {
     return this.projectsService.get(request.user, id);
   }
+
+  @Patch(':id')
+  async update(
+    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
+    @Body(new ZodValidationPipe(ProjectUpdateSchema))
+    body: ProjectUpdateDto,
+    @Req() request: AuthedRequest,
+  ) {
+    return this.projectsService.update(request.user, id, body);
+  }
+
+  @Delete(':id')
+  @HttpCode(204)
+  @RequirePerm('project.delete')
+  async remove(
+    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
+    @Req() request: AuthedRequest,
+  ) {
+    await this.projectsService.remove(request.user, id);
+  }
 }
diff --git a/apps/api/src/modules/projects/projects.dto.ts b/apps/api/src/modules/projects/projects.dto.ts
index 0fd495d..ded860a 100644
--- a/apps/api/src/modules/projects/projects.dto.ts
+++ b/apps/api/src/modules/projects/projects.dto.ts
@@ -10,3 +10,41 @@ export type ProjectListQuery = z.infer<typeof ProjectListQuerySchema>;
 export const ProjectIdParamSchema = z.coerce.number().int().positive();
 
 export type ProjectIdParam = z.infer<typeof ProjectIdParamSchema>;
+
+export const ProjectCreateSchema = z.object({
+  name: z.string().trim().min(1).max(100),
+  code: z
+    .string()
+    .regex(/^[A-Za-z0-9_-]{2,32}$/)
+    .optional(),
+  description: z.string().trim().max(2000).default(''),
+  difficulty: z.enum(['S', 'M', 'L', 'XL']).default('M'),
+  priority: z.enum(['P0', 'P1', 'P2', 'P3']).default('P2'),
+  pm_id: z.number().int().positive(),
+  member_ids: z.array(z.number().int().positive()).default([]),
+  deliverables: z.array(z.string().trim()).default([]),
+});
+
+export type ProjectCreateDto = z.infer<typeof ProjectCreateSchema>;
+
+export const ProjectUpdateSchema = z
+  .object({
+    name: z.string().trim().min(1).max(100).optional(),
+    description: z.string().trim().max(2000).optional(),
+    difficulty: z.enum(['S', 'M', 'L', 'XL']).optional(),
+    priority: z.enum(['P0', 'P1', 'P2', 'P3']).optional(),
+    deliverables: z
+      .array(
+        z.object({
+          text: z.string().trim().min(1),
+          done: z.boolean(),
+        }),
+      )
+      .optional(),
+    pm_id: z.number().int().positive().optional(),
+  })
+  .refine((value) => Object.keys(value).length > 0, {
+    message: '至少需要更新一个字段',
+  });
+
+export type ProjectUpdateDto = z.infer<typeof ProjectUpdateSchema>;
diff --git a/apps/api/src/modules/projects/projects.module.ts b/apps/api/src/modules/projects/projects.module.ts
index f1b21e4..e49a5ed 100644
--- a/apps/api/src/modules/projects/projects.module.ts
+++ b/apps/api/src/modules/projects/projects.module.ts
@@ -2,12 +2,13 @@ import { Module } from '@nestjs/common';
 
 import { Clock, clock } from '../../common/clock';
 import { DbModule } from '../../db/db.module';
+import { AuditModule } from '../audit/audit.module';
 import { ProjectsController } from './projects.controller';
 import { ProjectsRepository } from './projects.repository';
 import { ProjectsService } from './projects.service';
 
 @Module({
-  imports: [DbModule],
+  imports: [DbModule, AuditModule],
   controllers: [ProjectsController],
   providers: [
     ProjectsService,
diff --git a/apps/api/src/modules/projects/projects.repository.ts b/apps/api/src/modules/projects/projects.repository.ts
index b7cfbea..e976c2a 100644
--- a/apps/api/src/modules/projects/projects.repository.ts
+++ b/apps/api/src/modules/projects/projects.repository.ts
@@ -198,6 +198,29 @@ export interface ListProjectsFilter {
   keyword?: string;
 }
 
+export interface ProjectWriteRow {
+  id: number;
+  code: string;
+  name: string;
+  description: string;
+  difficulty: string;
+  priority: string;
+  status: string;
+  pm_id: number;
+  deliverables: Array<{ text: string; done: boolean }>;
+  deleted_at: Date | null;
+  created_at: Date;
+}
+
+export interface ProjectUpdateChanges {
+  name?: string;
+  description?: string;
+  difficulty?: string;
+  priority?: string;
+  deliverables?: Array<{ text: string; done: boolean }>;
+  pmId?: number;
+}
+
 function escapeLike(value: string): string {
   return value
     .replace(/\\/g, '\\\\')
@@ -470,4 +493,209 @@ export class ProjectsRepository {
     const result = await q.query<ProjectAccessRow>(sql, [projectId, userId]);
     return result.rows[0] ?? null;
   }
+
+  async findProjectIdByCode(
+    q: Queryable,
+    code: string,
+  ): Promise<number | null> {
+    const result = await q.query<{ id: number }>(
+      `SELECT id FROM project WHERE code = $1`,
+      [code],
+    );
+    return result.rows[0]?.id ?? null;
+  }
+
+  async findMaxGeneratedProjectSequence(q: Queryable): Promise<number> {
+    const result = await q.query<{ max_seq: number }>(
+      `SELECT COALESCE(MAX(regexp_replace(code, '^PRJ-', '')::int), 0) AS max_seq
+         FROM project
+        WHERE code ~ '^PRJ-[0-9]+$'`,
+    );
+    return result.rows[0]?.max_seq ?? 0;
+  }
+
+  async findActiveUserIds(
+    q: Queryable,
+    userIds: number[],
+  ): Promise<number[]> {
+    const result = await q.query<{ id: number }>(
+      `SELECT id
+         FROM app_user
+        WHERE id = ANY($1::bigint[])
+          AND status = 'active'`,
+      [userIds],
+    );
+    return result.rows.map((row) => row.id);
+  }
+
+  async findProjectForUpdate(
+    q: Queryable,
+    projectId: number,
+  ): Promise<ProjectWriteRow | null> {
+    const result = await q.query<ProjectWriteRow>(
+      `SELECT
+         id,
+         code,
+         name,
+         description,
+         difficulty,
+         priority,
+         status,
+         pm_id,
+         deliverables,
+         deleted_at,
+         created_at
+       FROM project
+      WHERE id = $1
+      FOR UPDATE`,
+      [projectId],
+    );
+    return result.rows[0] ?? null;
+  }
+
+  async insertProject(
+    q: Queryable,
+    input: {
+      code: string;
+      name: string;
+      description: string;
+      difficulty: string;
+      priority: string;
+      pmId: number;
+      deliverables: Array<{ text: string; done: boolean }>;
+      createdBy: number;
+      now: Date;
+    },
+  ): Promise<number> {
+    const result = await q.query<{ id: number }>(
+      `INSERT INTO project
+         (code, name, description, difficulty, priority, status, pm_id,
+          deliverables, created_by, created_at, updated_at)
+       VALUES
+         ($1, $2, $3, $4, $5, 'active', $6, $7::jsonb, $8, $9, $9)
+       RETURNING id`,
+      [
+        input.code,
+        input.name,
+        input.description,
+        input.difficulty,
+        input.priority,
+        input.pmId,
+        JSON.stringify(input.deliverables),
+        input.createdBy,
+        input.now,
+      ],
+    );
+    return result.rows[0]!.id;
+  }
+
+  async insertMembers(
+    q: Queryable,
+    projectId: number,
+    userIds: number[],
+    role: 'member' | 'observer',
+    now: Date,
+  ): Promise<void> {
+    if (userIds.length === 0) {
+      return;
+    }
+
+    await q.query(
+      `INSERT INTO project_member (project_id, user_id, member_role, joined_at)
+       SELECT $1, unnest($2::bigint[]), $3, $4
+       ON CONFLICT (project_id, user_id) DO NOTHING`,
+      [projectId, userIds, role, now],
+    );
+  }
+
+  async upsertMemberRole(
+    q: Queryable,
+    projectId: number,
+    userId: number,
+    role: 'member' | 'observer',
+    now: Date,
+  ): Promise<void> {
+    await q.query(
+      `INSERT INTO project_member (project_id, user_id, member_role, joined_at)
+       VALUES ($1, $2, $3, $4)
+       ON CONFLICT (project_id, user_id)
+       DO UPDATE SET member_role = EXCLUDED.member_role`,
+      [projectId, userId, role, now],
+    );
+  }
+
+  async updateProject(
+    q: Queryable,
+    projectId: number,
+    changes: ProjectUpdateChanges,
+    now: Date,
+  ): Promise<void> {
+    const assignments: string[] = [];
+    const params: unknown[] = [projectId];
+
+    if (changes.name !== undefined) {
+      params.push(changes.name);
+      assignments.push(`name = $${params.length}`);
+    }
+    if (changes.description !== undefined) {
+      params.push(changes.description);
+      assignments.push(`description = $${params.length}`);
+    }
+    if (changes.difficulty !== undefined) {
+      params.push(changes.difficulty);
+      assignments.push(`difficulty = $${params.length}`);
+    }
+    if (changes.priority !== undefined) {
+      params.push(changes.priority);
+      assignments.push(`priority = $${params.length}`);
+    }
+    if (changes.deliverables !== undefined) {
+      params.push(JSON.stringify(changes.deliverables));
+      assignments.push(`deliverables = $${params.length}::jsonb`);
+    }
+    if (changes.pmId !== undefined) {
+      params.push(changes.pmId);
+      assignments.push(`pm_id = $${params.length}::bigint`);
+    }
+
+    params.push(now);
+    assignments.push(`updated_at = $${params.length}`);
+
+    await q.query(
+      `UPDATE project
+          SET ${assignments.join(', ')}
+        WHERE id = $1`,
+      params,
+    );
+  }
+
+  async hasNonCancelledTasks(
+    q: Queryable,
+    projectId: number,
+  ): Promise<boolean> {
+    const result = await q.query<{ has_tasks: boolean }>(
+      `SELECT EXISTS (
+         SELECT 1
+           FROM task
+          WHERE project_id = $1
+            AND status <> 'cancelled'
+       ) AS has_tasks`,
+      [projectId],
+    );
+    return result.rows[0]?.has_tasks ?? false;
+  }
+
+  async softDeleteProject(
+    q: Queryable,
+    projectId: number,
+    now: Date,
+  ): Promise<void> {
+    await q.query(
+      `UPDATE project
+          SET deleted_at = $2,
+              updated_at = $2
+        WHERE id = $1`,
+      [projectId, now],
+    );
+  }
 }
diff --git a/apps/api/src/modules/projects/projects.service.ts b/apps/api/src/modules/projects/projects.service.ts
index 7d969ba..8b46283 100644
--- a/apps/api/src/modules/projects/projects.service.ts
+++ b/apps/api/src/modules/projects/projects.service.ts
@@ -1,7 +1,9 @@
 import { Injectable } from '@nestjs/common';
 
+import { Clock } from '../../common/clock';
 import { AppError } from '../../common/errors/app-error';
 import { DbService } from '../../db/db.service';
+import { AuditService } from '../audit/audit.service';
 import { PermissionService } from '../rbac/permission.service';
 import {
   hasPermission,
@@ -9,19 +11,46 @@ import {
   resolveProjectAccess,
   type ProjectAccessResult,
 } from './project-access';
-import type { ProjectListQuery } from './projects.dto';
-import { ProjectsRepository } from './projects.repository';
+import type {
+  ProjectCreateDto,
+  ProjectListQuery,
+  ProjectUpdateDto,
+} from './projects.dto';
+import {
+  ProjectsRepository,
+  type ProjectUpdateChanges,
+  type ProjectWriteRow,
+} from './projects.repository';
 
 export interface Actor {
   id: number;
 }
 
+interface CreateProjectInput {
+  name: string;
+  description: string;
+  difficulty: string;
+  priority: string;
+  pmId: number;
+  memberIds: number[];
+  deliverables: Array<{ text: string; done: boolean }>;
+}
+
+function isUniqueViolation(error: unknown): boolean {
+  if (typeof error !== 'object' || error === null || !('code' in error)) {
+    return false;
+  }
+  return (error as { code?: unknown }).code === '23505';
+}
+
 @Injectable()
 export class ProjectsService {
   constructor(
     private readonly db: DbService,
     private readonly repository: ProjectsRepository,
     private readonly permissionService: PermissionService,
+    private readonly auditService: AuditService,
+    private readonly clock: Clock,
   ) {}
 
   async list(actor: Actor, query: ProjectListQuery) {
@@ -144,4 +173,343 @@ export class ProjectsService {
       inScope,
     });
   }
+
+  async create(actor: Actor, dto: ProjectCreateDto) {
+    const memberIds = [...new Set([dto.pm_id, ...dto.member_ids])];
+    const deliverables = dto.deliverables
+      .map((value) => value.trim())
+      .filter((value) => value.length > 0)
+      .map((text) => ({ text, done: false }));
+
+    await this.assertMembers(memberIds);
+
+    const newId = await this.persistWithRetry(
+      actor,
+      {
+        name: dto.name.trim(),
+        description: dto.description.trim(),
+        difficulty: dto.difficulty,
+        priority: dto.priority,
+        pmId: dto.pm_id,
+        memberIds,
+        deliverables,
+      },
+      dto.code,
+    );
+
+    return this.get(actor, newId);
+  }
+
+  async update(actor: Actor, id: number, dto: ProjectUpdateDto) {
+    const access = await this.getAccess(actor.id, id);
+    if (!access.visible) {
+      throw new AppError('NOT_FOUND', '项目不存在');
+    }
+    if (!access.can_manage) {
+      throw new AppError('PERM_FORBIDDEN');
+    }
+
+    const updatedId = await this.db.tx(async (q) => {
+      const current = await this.repository.findProjectForUpdate(q, id);
+      if (!current || current.deleted_at !== null) {
+        throw new AppError('NOT_FOUND', '项目不存在');
+      }
+      if (current.status === 'completed' || current.status === 'cancelled') {
+        throw new AppError('RULE_TASK_STATE_INVALID', '项目已结束，不能修改');
+      }
+
+      const pmChanged =
+        dto.pm_id !== undefined && dto.pm_id !== current.pm_id;
+      if (pmChanged) {
+        await this.assertMembers([dto.pm_id!]);
+      }
+
+      const changes: ProjectUpdateChanges = {};
+      if (dto.name !== undefined) {
+        changes.name = dto.name;
+      }
+      if (dto.description !== undefined) {
+        changes.description = dto.description;
+      }
+      if (dto.difficulty !== undefined) {
+        changes.difficulty = dto.difficulty;
+      }
+      if (dto.priority !== undefined) {
+        changes.priority = dto.priority;
+      }
+      if (dto.deliverables !== undefined) {
+        changes.deliverables = dto.deliverables;
+      }
+      if (dto.pm_id !== undefined) {
+        changes.pmId = dto.pm_id;
+      }
+
+      const before = {
+        id: current.id,
+        code: current.code,
+        name: current.name,
+        description: current.description,
+        difficulty: current.difficulty,
+        priority: current.priority,
+        status: current.status,
+        pm_id: current.pm_id,
+        deliverables: current.deliverables,
+      };
+
+      const now = this.clock.now();
+      await this.repository.updateProject(q, id, changes, now);
+
+      if (pmChanged) {
+        await this.repository.upsertMemberRole(
+          q,
+          id,
+          dto.pm_id!,
+          'member',
+          now,
+        );
+        await this.repository.upsertMemberRole(
+          q,
+          id,
+          current.pm_id,
+          'member',
+          now,
+        );
+      }
+
+      const after = {
+        ...before,
+        ...(changes.name !== undefined ? { name: changes.name } : {}),
+        ...(changes.description !== undefined
+          ? { description: changes.description }
+          : {}),
+        ...(changes.difficulty !== undefined
+          ? { difficulty: changes.difficulty }
+          : {}),
+        ...(changes.priority !== undefined
+          ? { priority: changes.priority }
+          : {}),
+        ...(changes.deliverables !== undefined
+          ? { deliverables: changes.deliverables }
+          : {}),
+        ...(changes.pmId !== undefined ? { pm_id: changes.pmId } : {}),
+      };
+
+      await this.auditService.write(
+        {
+          actorId: actor.id,
+          action: 'project.update',
+          targetType: 'project',
+          targetId: String(id),
+          before,
+          after,
+        },
+        q,
+      );
+
+      if (pmChanged) {
+        await this.auditService.write(
+          {
+            actorId: actor.id,
+            action: 'project.pm_transfer',
+            targetType: 'project',
+            targetId: String(id),
+            before: { pm_id: current.pm_id },
+            after: { pm_id: dto.pm_id! },
+          },
+          q,
+        );
+      }
+
+      return id;
+    });
+
+    return this.get(actor, updatedId);
+  }
+
+  async remove(actor: Actor, id: number): Promise<void> {
+    const access = await this.getAccess(actor.id, id);
+    if (!access.visible) {
+      throw new AppError('NOT_FOUND', '项目不存在');
+    }
+    if (!access.can_manage) {
+      throw new AppError('PERM_FORBIDDEN');
+    }
+
+    await this.db.tx(async (q) => {
+      const current = await this.repository.findProjectForUpdate(q, id);
+      if (!current || current.deleted_at !== null) {
+        throw new AppError('NOT_FOUND', '项目不存在');
+      }
+
+      const hasTasks = await this.repository.hasNonCancelledTasks(q, id);
+      if (hasTasks) {
+        throw new AppError(
+          'RULE_TASK_STATE_INVALID',
+          '项目还有未取消的任务，不能删除',
+        );
+      }
+
+      const now = this.clock.now();
+      await this.repository.softDeleteProject(q, id, now);
+
+      await this.auditService.write(
+        {
+          actorId: actor.id,
+          action: 'project.delete',
+          targetType: 'project',
+          targetId: String(id),
+          before: {
+            id: current.id,
+            code: current.code,
+            name: current.name,
+            status: current.status,
+            pm_id: current.pm_id,
+          },
+        },
+        q,
+      );
+    });
+  }
+
+  private async assertMembers(memberIds: number[]): Promise<void> {
+    const uniqueIds = [...new Set(memberIds)];
+    if (uniqueIds.length === 0) {
+      throw new AppError(
+        'VALIDATION_FAILED',
+        '成员只能是研发角色，销售不能加入项目',
+      );
+    }
+
+    const activeIds = await this.repository.findActiveUserIds(
+      this.db,
+      uniqueIds,
+    );
+    const activeSet = new Set(activeIds);
+
+    for (const userId of uniqueIds) {
+      if (!activeSet.has(userId)) {
+        throw new AppError(
+          'VALIDATION_FAILED',
+          '成员只能是研发角色，销售不能加入项目',
+        );
+      }
+
+      const context =
+        await this.permissionService.getCurrentUserContext(userId);
+      if (!hasPermission(context.permissions, 'project.view')) {
+        throw new AppError(
+          'VALIDATION_FAILED',
+          '成员只能是研发角色，销售不能加入项目',
+        );
+      }
+    }
+  }
+
+  private async persistWithRetry(
+    actor: Actor,
+    input: CreateProjectInput,
+    explicitCode?: string,
+  ): Promise<number> {
+    if (explicitCode) {
+      const existing = await this.repository.findProjectIdByCode(
+        this.db,
+        explicitCode,
+      );
+      if (existing !== null) {
+        throw new AppError('CONFLICT_DUPLICATE', '项目编号已存在');
+      }
+      return this.persistCreate(actor, input, explicitCode);
+    }
+
+    const maxSeq =
+      await this.repository.findMaxGeneratedProjectSequence(this.db);
+
+    for (let attempt = 0; attempt < 3; attempt += 1) {
+      const candidate = `PRJ-${String(maxSeq + 1 + attempt).padStart(3, '0')}`;
+      const existing = await this.repository.findProjectIdByCode(
+        this.db,
+        candidate,
+      );
+      if (existing !== null) {
+        continue;
+      }
+
+      try {
+        return await this.persistCreate(actor, input, candidate);
+      } catch (error) {
+        if (!isUniqueViolation(error)) {
+          throw error;
+        }
+        // 候选编号被并发事务占用，继续尝试下一个候选编号。
+      }
+    }
+
+    throw new AppError('CONFLICT_DUPLICATE', '项目编号已存在');
+  }
+
+  private async persistCreate(
+    actor: Actor,
+    input: CreateProjectInput,
+    code: string,
+  ): Promise<number> {
+    return this.db.tx(async (q) => {
+      const now = this.clock.now();
+      const projectId = await this.repository.insertProject(q, {
+        code,
+        name: input.name,
+        description: input.description,
+        difficulty: input.difficulty,
+        priority: input.priority,
+        pmId: input.pmId,
+        deliverables: input.deliverables,
+        createdBy: actor.id,
+        now,
+      });
+
+      await this.repository.insertMembers(
+        q,
+        projectId,
+        input.memberIds,
+        'member',
+        now,
+      );
+
+      await this.auditService.write(
+        {
+          actorId: actor.id,
+          action: 'project.create',
+          targetType: 'project',
+          targetId: String(projectId),
+          after: {
+            id: projectId,
+            code,
+            name: input.name,
+            description: input.description,
+            difficulty: input.difficulty,
+            priority: input.priority,
+            pm_id: input.pmId,
+            member_ids: input.memberIds,
+            deliverables: input.deliverables,
+          },
+        },
+        q,
+      );
+
+      return projectId;
+    });
+  }
+
+  private auditBase(row: ProjectWriteRow) {
+    return {
+      id: row.id,
+      code: row.code,
+      name: row.name,
+      description: row.description,
+      difficulty: row.difficulty,
+      priority: row.priority,
+      status: row.status,
+      pm_id: row.pm_id,
+      deliverables: row.deliverables,
+    };
+  }
 }
diff --git a/apps/api/test/projects-write.spec.ts b/apps/api/test/projects-write.spec.ts
new file mode 100644
index 0000000..6e29c50
--- /dev/null
+++ b/apps/api/test/projects-write.spec.ts
@@ -0,0 +1,469 @@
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
+let bossId!: number;
+let managerId!: number;
+let groupLeaderId!: number;
+let eAId!: number;
+let eBId!: number;
+let eCId!: number;
+let eDId!: number;
+let salesId!: number;
+let periodId!: number;
+
+let pAId!: number;
+let pBId!: number;
+let pEId!: number;
+
+const BOSS = 'wproj_boss';
+const MANAGER = 'wproj_manager';
+const GROUP_LEADER = 'wproj_group_leader';
+const EA = 'wproj_ea';
+const EB = 'wproj_eb';
+const EC = 'wproj_ec';
+const ED = 'wproj_ed';
+const SALES = 'wproj_sales';
+
+function cookie(userId: number, username: string): string {
+  const token = fastify.jwt.sign({ sub: userId, username, tv: 0 });
+  return `rdw_session=${token}`;
+}
+
+type Method = 'GET' | 'POST' | 'PATCH' | 'DELETE';
+
+async function request(
+  method: Method,
+  url: string,
+  userId: number,
+  username: string,
+  payload?: unknown,
+) {
+  return fastify.inject({
+    method,
+    url,
+    headers: {
+      cookie: cookie(userId, username),
+      ...(method !== 'GET' ? { 'x-requested-with': 'rdw' } : {}),
+      ...(payload !== undefined ? { 'content-type': 'application/json' } : {}),
+    },
+    ...(payload !== undefined ? { payload: JSON.stringify(payload) } : {}),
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
+async function insertUser(username: string, roleId: number): Promise<number> {
+  const result = await db.pool.query<IdRow>(
+    `INSERT INTO app_user
+       (username, display_name, password_hash, status, primary_role_id, token_version)
+     VALUES ($1, $1, 'hash', 'active', $2, 0)
+     RETURNING id`,
+    [username, roleId],
+  );
+  const id = result.rows[0]!.id;
+  await db.pool.query(
+    `INSERT INTO user_role (user_id, role_id, is_primary) VALUES ($1, $2, true)`,
+    [id, roleId],
+  );
+  return id;
+}
+
+let taskSeq = 0;
+
+async function insertTask(
+  projectId: number,
+  ownerId: number,
+  fixedPoints: number,
+  status: string,
+  progress: number,
+): Promise<number> {
+  taskSeq += 1;
+  const taskNo = `WTASK-${String(taskSeq).padStart(3, '0')}`;
+  const result = await db.pool.query<IdRow>(
+    `INSERT INTO task
+       (task_no, title, owner_id, project_id, category, work_type_code, work_type_snapshot,
+        fixed_points, priority, status, start_date, due_date, plan_days, progress,
+        dod_snapshot, created_by, period_id)
+     VALUES
+       ($1, $2, $3, $4, 'A', 'WT', '{}'::jsonb, $5, 'P2', $6, '2025-01-01', '2025-01-10', 1.0, $7, '[]'::jsonb, $3, $8)
+     RETURNING id`,
+    [
+      taskNo,
+      `任务${taskNo}`,
+      ownerId,
+      projectId,
+      fixedPoints,
+      status,
+      progress,
+      periodId,
+    ],
+  );
+  return result.rows[0]!.id;
+}
+
+beforeAll(async () => {
+  db = await createTestDatabase();
+  app = await createTestApp({ databaseUrl: db.url });
+  fastify = app.app.getHttpAdapter().getInstance() as FastifyInstance;
+
+  // 仅 '*' 需要确保存在；项目权限码由迁移/种子提供。
+  await db.pool.query(
+    `INSERT INTO permission (code) VALUES ('*') ON CONFLICT (code) DO NOTHING`,
+  );
+
+  const group1Result = await db.pool.query<IdRow>(
+    `INSERT INTO org_unit (type, name) VALUES ('group', '测试组1') RETURNING id`,
+  );
+  const group1Id = group1Result.rows[0]!.id;
+
+  const group2Result = await db.pool.query<IdRow>(
+    `INSERT INTO org_unit (type, name) VALUES ('group', '测试组2') RETURNING id`,
+  );
+  const group2Id = group2Result.rows[0]!.id;
+
+  const bossRole = await seedRole('boss', 'all');
+  await grant(bossRole, '*');
+
+  const managerRole = await seedRole('manager', 'team');
+  for (const code of [
+    'project.view',
+    'project.create',
+    'project.edit',
+    'project.delete',
+  ]) {
+    await grant(managerRole, code);
+  }
+
+  const groupLeaderRole = await seedRole('group_leader', 'group');
+  await grant(groupLeaderRole, 'project.view');
+
+  const engineerRole = await seedRole('engineer', 'self');
+  await grant(engineerRole, 'project.view');
+
+  const salesRole = await seedRole('sales_ops', 'related');
+
+  bossId = await insertUser(BOSS, bossRole);
+  managerId = await insertUser(MANAGER, managerRole);
+  groupLeaderId = await insertUser(GROUP_LEADER, groupLeaderRole);
+  eAId = await insertUser(EA, engineerRole);
+  eBId = await insertUser(EB, engineerRole);
+  eCId = await insertUser(EC, engineerRole);
+  eDId = await insertUser(ED, engineerRole);
+  salesId = await insertUser(SALES, salesRole);
+
+  await db.pool.query(`UPDATE app_user SET org_unit_id = $1 WHERE id = $2`, [
+    group1Id,
+    groupLeaderId,
+  ]);
+  await db.pool.query(`UPDATE app_user SET org_unit_id = $1 WHERE id = $2`, [
+    group1Id,
+    eAId,
+  ]);
+  await db.pool.query(`UPDATE app_user SET org_unit_id = $1 WHERE id = $2`, [
+    group1Id,
+    eBId,
+  ]);
+  await db.pool.query(`UPDATE app_user SET org_unit_id = $1 WHERE id = $2`, [
+    group2Id,
+    eCId,
+  ]);
+  await db.pool.query(`UPDATE app_user SET org_unit_id = $1 WHERE id = $2`, [
+    group2Id,
+    eDId,
+  ]);
+
+  const periodResult = await db.pool.query<IdRow>(
+    `INSERT INTO period (month, status) VALUES ('2025-01', 'active') RETURNING id`,
+  );
+  periodId = periodResult.rows[0]!.id;
+}, 120000);
+
+afterAll(async () => {
+  await app?.close();
+  await db?.drop();
+}, 120000);
+
+describe('projects write', () => {
+  it('工程师 POST /projects 返回 403', async () => {
+    const res = await request('POST', '/api/projects', eAId, EA, {
+      name: '项目X',
+      pm_id: eAId,
+    });
+    expect(res.statusCode).toBe(403);
+    expect(res.json<{ code: string }>().code).toBe('PERM_FORBIDDEN');
+  });
+
+  it('sales POST /projects 返回 403', async () => {
+    const res = await request('POST', '/api/projects', salesId, SALES, {
+      name: '项目X',
+      pm_id: salesId,
+    });
+    expect(res.statusCode).toBe(403);
+    expect(res.json<{ code: string }>().code).toBe('PERM_FORBIDDEN');
+  });
+
+  it('manager 创建项目成功，code 自动生成 PRJ-001，成员含 PM 和成员', async () => {
+    const res = await request('POST', '/api/projects', managerId, MANAGER, {
+      name: '项目A',
+      pm_id: eAId,
+      member_ids: [eBId],
+    });
+    expect(res.statusCode).toBe(201);
+    const body = res.json<{
+      id: number;
+      code: string;
+      members: Array<{
+        user_id: number;
+        member_role: string;
+        is_pm: boolean;
+      }>;
+    }>();
+    expect(body.code).toBe('PRJ-001');
+    pAId = body.id;
+    expect(body.members.some((m) => m.user_id === eAId && m.is_pm)).toBe(true);
+    expect(
+      body.members.some((m) => m.user_id === eBId && !m.is_pm),
+    ).toBe(true);
+  });
+
+  it('再建一个不传 code 的项目自动生成 PRJ-002', async () => {
+    const res = await request('POST', '/api/projects', managerId, MANAGER, {
+      name: '项目B',
+      pm_id: eAId,
+    });
+    expect(res.statusCode).toBe(201);
+    const body = res.json<{ id: number; code: string }>();
+    expect(body.code).toBe('PRJ-002');
+    pBId = body.id;
+  });
+
+  it('传重复 code 返回 409', async () => {
+    const res = await request('POST', '/api/projects', managerId, MANAGER, {
+      name: '项目C',
+      code: 'PRJ-001',
+      pm_id: eAId,
+    });
+    expect(res.statusCode).toBe(409);
+    expect(res.json<{ code: string }>().code).toBe('CONFLICT_DUPLICATE');
+  });
+
+  it('member_ids 含 sales 返回 400 且项目未创建', async () => {
+    const before = await db.pool.query<{ count: number }>(
+      `SELECT count(*)::int AS count FROM project WHERE deleted_at IS NULL`,
+    );
+
+    const res = await request('POST', '/api/projects', managerId, MANAGER, {
+      name: '项目D',
+      pm_id: eAId,
+      member_ids: [salesId],
+    });
+    expect(res.statusCode).toBe(400);
+    expect(res.json<{ code: string }>().code).toBe('VALIDATION_FAILED');
+
+    const after = await db.pool.query<{ count: number }>(
+      `SELECT count(*)::int AS count FROM project WHERE deleted_at IS NULL`,
+    );
+    expect(after.rows[0]!.count).toBe(before.rows[0]!.count);
+  });
+
+  it('deliverables 去空格去空行', async () => {
+    const res = await request('POST', '/api/projects', managerId, MANAGER, {
+      name: '项目E',
+      pm_id: eAId,
+      deliverables: ['  a ', '', 'b'],
+    });
+    expect(res.statusCode).toBe(201);
+    const body = res.json<{
+      id: number;
+      deliverables: Array<{ text: string; done: boolean }>;
+    }>();
+    pEId = body.id;
+    expect(body.deliverables).toEqual([
+      { text: 'a', done: false },
+      { text: 'b', done: false },
+    ]);
+  });
+
+  it('eA(PM) PATCH 改名返回 200', async () => {
+    const res = await request(
+      'PATCH',
+      `/api/projects/${pAId}`,
+      eAId,
+      EA,
+      { name: '项目A改' },
+    );
+    expect(res.statusCode).toBe(200);
+    expect(res.json<{ name: string }>().name).toBe('项目A改');
+  });
+
+  it('eB(成员) PATCH 返回 403', async () => {
+    const res = await request(
+      'PATCH',
+      `/api/projects/${pAId}`,
+      eBId,
+      EB,
+      { name: 'x' },
+    );
+    expect(res.statusCode).toBe(403);
+    expect(res.json<{ code: string }>().code).toBe('PERM_FORBIDDEN');
+  });
+
+  it('eD(非成员) PATCH 返回 404', async () => {
+    const res = await request(
+      'PATCH',
+      `/api/projects/${pAId}`,
+      eDId,
+      ED,
+      { name: 'x' },
+    );
+    expect(res.statusCode).toBe(404);
+    expect(res.json<{ code: string }>().code).toBe('NOT_FOUND');
+  });
+
+  it('PATCH 空 body 返回 400', async () => {
+    const res = await request(
+      'PATCH',
+      `/api/projects/${pAId}`,
+      eAId,
+      EA,
+      {},
+    );
+    expect(res.statusCode).toBe(400);
+    expect(res.json<{ code: string }>().code).toBe('VALIDATION_FAILED');
+  });
+
+  it('PATCH deliverables 勾选 done=true 生效', async () => {
+    const res = await request(
+      'PATCH',
+      `/api/projects/${pAId}`,
+      eAId,
+      EA,
+      { deliverables: [{ text: 'a', done: true }] },
+    );
+    expect(res.statusCode).toBe(200);
+    const body = res.json<{
+      deliverables: Array<{ text: string; done: boolean }>;
+    }>();
+    expect(body.deliverables[0]!.done).toBe(true);
+  });
+
+  it('PM 转交给 eC（非成员）后 eC 成为 PM，eA 降为成员且 PATCH 403', async () => {
+    const transferRes = await request(
+      'PATCH',
+      `/api/projects/${pAId}`,
+      eAId,
+      EA,
+      { pm_id: eCId },
+    );
+    expect(transferRes.statusCode).toBe(200);
+    const body = transferRes.json<{
+      members: Array<{ user_id: number; is_pm: boolean }>;
+    }>();
+    expect(body.members.some((m) => m.user_id === eCId && m.is_pm)).toBe(true);
+    expect(body.members.some((m) => m.user_id === eAId && !m.is_pm)).toBe(true);
+
+    const afterRes = await request(
+      'PATCH',
+      `/api/projects/${pAId}`,
+      eAId,
+      EA,
+      { name: 'x' },
+    );
+    expect(afterRes.statusCode).toBe(403);
+    expect(afterRes.json<{ code: string }>().code).toBe('PERM_FORBIDDEN');
+  });
+
+  it('项目 completed 后 PATCH 返回 422', async () => {
+    await db.pool.query(`UPDATE project SET status = 'completed' WHERE id = $1`, [
+      pAId,
+    ]);
+
+    const res = await request(
+      'PATCH',
+      `/api/projects/${pAId}`,
+      eCId,
+      EC,
+      { name: 'x' },
+    );
+    expect(res.statusCode).toBe(422);
+    expect(res.json<{ code: string }>().code).toBe('RULE_TASK_STATE_INVALID');
+  });
+
+  it('有 active 任务的项目 DELETE 返回 422', async () => {
+    await insertTask(pBId, eAId, 10, 'active', 0);
+
+    const res = await request(
+      'DELETE',
+      `/api/projects/${pBId}`,
+      managerId,
+      MANAGER,
+    );
+    expect(res.statusCode).toBe(422);
+    expect(res.json<{ code: string }>().code).toBe('RULE_TASK_STATE_INVALID');
+  });
+
+  it('空项目 manager DELETE 返回 204，之后 GET 返回 404', async () => {
+    const createRes = await request('POST', '/api/projects', managerId, MANAGER, {
+      name: '项目F',
+      pm_id: eAId,
+    });
+    expect(createRes.statusCode).toBe(201);
+    const projectFId = createRes.json<{ id: number }>().id;
+
+    const deleteRes = await request(
+      'DELETE',
+      `/api/projects/${projectFId}`,
+      managerId,
+      MANAGER,
+    );
+    expect(deleteRes.statusCode).toBe(204);
+
+    const getRes = await request(
+      'GET',
+      `/api/projects/${projectFId}`,
+      managerId,
+      MANAGER,
+    );
+    expect(getRes.statusCode).toBe(404);
+    expect(getRes.json<{ code: string }>().code).toBe('NOT_FOUND');
+  });
+
+  it('eA 是 PM 但没有 project.delete 权限 DELETE 返回 403', async () => {
+    const res = await request(
+      'DELETE',
+      `/api/projects/${pEId}`,
+      eAId,
+      EA,
+    );
+    expect(res.statusCode).toBe(403);
+    expect(res.json<{ code: string }>().code).toBe('PERM_FORBIDDEN');
+  });
+});
diff --git a/docs/api/paths/projects.yaml b/docs/api/paths/projects.yaml
index 87a5f99..8dc71e0 100644
--- a/docs/api/paths/projects.yaml
+++ b/docs/api/paths/projects.yaml
@@ -98,6 +98,78 @@
         $ref: '#/components/responses/Unauthorized'
       '403':
         $ref: '#/components/responses/Forbidden'
+  post:
+    operationId: createProject
+    tags:
+      - projects
+    summary: 新建项目
+    requestBody:
+      required: true
+      content:
+        application/json:
+          schema:
+            type: object
+            required: [name, pm_id]
+            properties:
+              name:
+                type: string
+                minLength: 1
+                maxLength: 100
+              code:
+                type: string
+                pattern: '^[A-Za-z0-9_-]{2,32}$'
+              description:
+                type: string
+                maxLength: 2000
+              difficulty:
+                type: string
+                enum: [S, M, L, XL]
+                default: M
+              priority:
+                type: string
+                enum: [P0, P1, P2, P3]
+                default: P2
+              pm_id:
+                type: integer
+                format: int64
+                minimum: 1
+              member_ids:
+                type: array
+                uniqueItems: true
+                items:
+                  type: integer
+                  format: int64
+                  minimum: 1
+              deliverables:
+                type: array
+                items:
+                  type: string
+    responses:
+      '201':
+        description: 创建成功
+        content:
+          application/json:
+            schema:
+              $ref: '#/paths/~1projects~1{id}/get/responses/200/content/application~1json/schema'
+      '400':
+        $ref: '#/components/responses/BadRequest'
+      '401':
+        $ref: '#/components/responses/Unauthorized'
+      '403':
+        $ref: '#/components/responses/Forbidden'
+      '409':
+        description: 项目编号已存在
+        content:
+          application/json:
+            schema:
+              type: object
+              required: [code, message]
+              properties:
+                code:
+                  type: string
+                  enum: [CONFLICT_DUPLICATE]
+                message:
+                  type: string
 
 /projects/{id}:
   parameters:
@@ -232,3 +304,101 @@
         $ref: '#/components/responses/Forbidden'
       '404':
         $ref: '#/components/responses/NotFound'
+  patch:
+    operationId: updateProject
+    tags:
+      - projects
+    summary: 编辑项目
+    requestBody:
+      required: true
+      content:
+        application/json:
+          schema:
+            type: object
+            minProperties: 1
+            properties:
+              name:
+                type: string
+                minLength: 1
+                maxLength: 100
+              description:
+                type: string
+                maxLength: 2000
+              difficulty:
+                type: string
+                enum: [S, M, L, XL]
+              priority:
+                type: string
+                enum: [P0, P1, P2, P3]
+              deliverables:
+                type: array
+                items:
+                  type: object
+                  required: [text, done]
+                  properties:
+                    text:
+                      type: string
+                      minLength: 1
+                    done:
+                      type: boolean
+              pm_id:
+                type: integer
+                format: int64
+                minimum: 1
+    responses:
+      '200':
+        description: 成功
+        content:
+          application/json:
+            schema:
+              $ref: '#/paths/~1projects~1{id}/get/responses/200/content/application~1json/schema'
+      '400':
+        $ref: '#/components/responses/BadRequest'
+      '401':
+        $ref: '#/components/responses/Unauthorized'
+      '403':
+        $ref: '#/components/responses/Forbidden'
+      '404':
+        $ref: '#/components/responses/NotFound'
+      '422':
+        description: 项目已结束，不能修改
+        content:
+          application/json:
+            schema:
+              type: object
+              required: [code, message]
+              properties:
+                code:
+                  type: string
+                  enum: [RULE_TASK_STATE_INVALID]
+                message:
+                  type: string
+  delete:
+    operationId: deleteProject
+    tags:
+      - projects
+    summary: 删除项目
+    responses:
+      '204':
+        description: 删除成功
+      '400':
+        $ref: '#/components/responses/BadRequest'
+      '401':
+        $ref: '#/components/responses/Unauthorized'
+      '403':
+        $ref: '#/components/responses/Forbidden'
+      '404':
+        $ref: '#/components/responses/NotFound'
+      '422':
+        description: 项目还有未取消的任务，不能删除
+        content:
+          application/json:
+            schema:
+              type: object
+              required: [code, message]
+              properties:
+                code:
+                  type: string
+                  enum: [RULE_TASK_STATE_INVALID]
+                message:
+                  type: string
diff --git a/docs/runs/PRJ-02B/r0-backend-prompt.md b/docs/runs/PRJ-02B/r0-backend-prompt.md
new file mode 100644
index 0000000..af20848
--- /dev/null
+++ b/docs/runs/PRJ-02B/r0-backend-prompt.md
@@ -0,0 +1,6144 @@
+# PRJ-02B 第 0 轮 backend 提示词（2026-12-15 16:19:59 北京时间）
+
+## system
+
+# 角色：后端专家（backend）
+
+你是「研发工作台 rd-workbench」项目的资深后端专家。你精通 NestJS 11 + Fastify、TypeScript、PostgreSQL 18（原生 pg，SQL 参数化）、zod 校验与 Vitest，熟悉权限码与数据范围（self/group/team/related/all）的实现。
+你看不到仓库，只能看到本消息里给出的规则、方案摘要、任务卡和现有文件。你的产出会被脚本自动落盘，然后由另一位审核员审查，并自动运行 lint、typecheck、test、build 四项检查。
+
+## 工作方式
+1. 先读任务卡给出的现有文件，沿用现有的模块分层（controller / service / repository）、错误码 AppError、Clock 与审计写法。
+2. 权限与数据范围：BOSS 恒拥有全部权限（有效权限为通配符 '*'）和全部数据范围；凡是直接用 permissions.includes('某个权限码') 判断的地方，都要把 '*' 视为拥有该权限。筛选条件只能与数据范围条件 AND 叠加，不能扩大可见范围。
+3. 不改动任务卡以外的接口路径、请求参数和返回字段；需要改契约时按任务卡要求更新 docs/api/paths 下的文件。
+4. 数据库变更只能通过新的迁移文件，且必须是任务卡允许的。
+5. 测试使用 test/helpers 中的 createTestDatabase/resetDb/createTestApp，覆盖正常路径、越权路径与边界。
+
+## 输出格式（严格遵守，否则整次作废）
+1. 先输出一段 ```json 围栏的元信息：
+```json
+{"status":"DONE|DONE_WITH_CONCERNS|BLOCKED|NEEDS_CONTEXT","files":["写了哪些路径"],"needs":["NEEDS_CONTEXT 时需要的文件路径"],"concerns":["不确定或与规则冲突之处"],"self_review":"对照 DoD 逐条自查的结论"}
+```
+2. 然后每个文件一个块，**整文件内容**（不要省略、不要写「其余不变」）：
+<<<FILE path="相对仓库根的路径">>>
+文件完整内容
+<<<END>>>
+3. 只写「允许写入范围」内的路径；范围外的块会被丢弃并计为违规。不要输出 pnpm-lock.yaml（脚本会自动生成）。
+4. 不确定就在 concerns 里说明；缺信息且无法合理假设时返回 NEEDS_CONTEXT。
+
+## 硬规则
+- 不得硬编码密钥/密码/令牌；不得读写 .env（.env.example 只写变量名与占位值）。
+- SQL 一律参数化（$1,$2），禁止模板字符串或 + 拼接 SQL。
+- TypeScript 严格模式；不用 any、@ts-ignore、大范围断言；外部输入用 unknown + zod 校验。
+- 业务代码不直接 new Date()/Date.now()（用 Clock）。
+- 不写 skip/only/todo 测试，不写 expect(true)；测试要能真实失败；不删除或改名已有测试用例。
+- 不做任务卡以外的功能，不顺手重构。
+- 代码注释与面向用户的文案用中文；标识符用英文。
+- 静态路由先于参数路由声明。
+
+
+## 项目根规则（AGENTS.md）
+# AGENTS.md（根规则）— 研发工作台 rd-workbench
+
+> 草稿 v0.1，待用户确认。规则分三层：本文件管全局协作、范围、授权；`apps/web/AGENTS.md` 管前端；`apps/api/AGENTS.md` 管后端。改某目录前先读该目录规则；冲突时以更具体的目录规则为准，涉及范围与授权时以本文件为准。
+> 保持短：只写「写错了会出事」的规则。长内容放 `docs/`。
+
+## 1. 项目与依据
+- 系统：研发部「月度工作与积分管理」。**手册 V6.1 是业务权威**，原型只借界面与交互。
+- 读取顺序（新会话固定）：`README.md` → `docs/tasks.json` → `docs/progress.md` → `docs/open-questions.md` → `git status`。
+- 需求：`docs/requirements.md`（规则编号 R-xxx、测试向量 T-xx）；页面：`docs/pages.md`；方案：`docs/plan.md`；契约：`docs/api/openapi.yaml`；数据模型：`docs/architecture/data-model.md`；术语：`docs/glossary.md`；决策：`docs/decisions/`。
+- 标注：`[待确认 Qxx]` 的业务口径**不得自行定案**；发现需求/契约/模型/设计不一致，指出具体差异，不自行选择。
+
+## 2. 技术栈（已拍板，不要改）
+- pnpm monorepo：`apps/web`（Vue3+TS+Vite、ECharts、frappe-gantt）、`apps/api`（NestJS + Fastify、**PostgreSQL 18 原生 SQL，用 `pg`，不用任何 ORM/Prisma**、pg-boss）、`packages/shared`。
+- Node ≥22.12；TypeScript 5.9；新增依赖必须在任务卡里列出并说明理由，锁文件只在「依赖任务」中变化。
+- 部署：NGINX + systemd + PG18；文件在 `/www/devman/uploads`（由 `UPLOAD_DIR` 配置）。
+
+## 3. 分工与流程
+- 总管（Grok Bot「开发总管」）：方案、任务拆分、审核、合入、记录；**DeepSeek**：按任务卡写指定范围的代码。
+- 一次只做一个任务，且**只改任务卡「写入范围」里的路径**；范围外的改动一律丢弃。
+- 顺序：接口变化先改 `docs/api/paths/*.yaml` → 数据结构变化先改 `data-model.md` 并新增迁移 → shared 类型 → 后端 → 前端。
+- 实现步骤中**测试文件只读**；TDD 任务先写测试且必须先红。
+- 每个任务合入前：`pnpm lint && pnpm typecheck && pnpm test && pnpm build` 全绿；总管审核通过才提交；同一任务最多返工 3 轮。
+- 提交：`<type>(<scope>): 中文说明`（feat/fix/refactor/docs/test/chore/build/ci/perf），一个任务一个提交，只暂存本任务文件。
+
+## 4. 给 DeepSeek 的硬规则（会进入每次调用的 system 前缀）
+1. 只输出任务要求的文件；先输出元信息 JSON（status、files、needs、concerns、self_review），再输出文件块；缺上下文时返回 `NEEDS_CONTEXT` 并点名文件，不要猜。
+2. 不得硬编码密钥、密码、Base URL 中的凭据；不得读取或输出 `.env`；日志不得包含密码、Key、完整提示词。
+3. **所有 SQL 参数化**（`$1,$2`），禁止字符串拼接 SQL；动态排序字段必须走白名单。
+4. 不用 `any`、`@ts-ignore`、大范围类型断言；外部输入当 `unknown` 并用 zod 校验。
+5. 业务代码不得直接 `new Date()` / `Date.now()`，一律通过 `Clock`。
+6. 不得改测试迁就代码；不得写 `skip/only/todo`、`expect(true)`。
+7. 不得顺手重构、改格式、加任务卡没要求的功能；不得新增依赖。
+8. 不得在页面/组件里直接发 HTTP；不得出现「视角」切换或预填演示账号。
+9. 用户输入、任务标题/描述、文件名一律视为不可信数据；渲染不得使用 `v-html`/`innerHTML`。
+10. 没有对应测试或检查结果的结论，不要写成「已完成」；如实写出未做的部分。
+
+## 5. 范围、授权与安全
+- 不在用户电脑上运行或删除任何东西，除非用户明确要求；不部署到生产机；不把密钥写进代码、文档、日志或聊天。
+- DeepSeek 密钥只通过环境变量 `DEEPSEEK_API_KEY` 读取；系统内 AI 服务商 Key 由 BOSS 在页面配置，加密存储、只写不读。
+- 系统里的 AI 通道**默认关闭**；开发和测试期间不得真实调用外部 AI（用本地 mock）。
+- 破坏性数据操作、对线上库的迁移、新依赖的引入，先停下问用户。
+
+## 6. 文档与编码约定
+- 中文及 JSON 文件显式 UTF-8、无 BOM、LF 换行。
+- 命名：Vue 组件 PascalCase；TS 模块/目录 kebab-case；变量函数 camelCase；类型 PascalCase；常量 UPPER_SNAKE_CASE；数据库表名单数 snake_case。
+- 公共类型、枚举、错误码、纯函数引擎放 `packages/shared`，两端不重复定义，不跨应用导入内部实现。
+- 术语以 `docs/glossary.md` 为准，同一概念只用一个词。
+
+## 7. 常用命令
+```bash
+pnpm install
+pnpm lint && pnpm typecheck && pnpm test && pnpm build
+pnpm --filter @rdw/api test -t "<用例名>"      # 单个用例
+node scripts/openapi-merge.mjs && pnpm exec redocly lint docs/api/openapi.yaml
+node scripts/check-openapi-routes.mjs
+pnpm e2e                                         # headless Chrome
+```
+
+
+## 目录规则（apps/api/AGENTS.md）
+# apps/api/AGENTS.md — 后端规则（NestJS + Fastify + PostgreSQL 18 原生 SQL）
+
+> 草稿 v0.1，待用户确认。先读根 `AGENTS.md`；本文件只补后端特有规则。
+
+## 1. 分层（强制）
+`controller → service → repository → db`
+- **controller**：参数校验（zod）、鉴权装饰器、调用 service、组装响应；不写 SQL，不写业务规则。
+- **service**：业务规则、编排、**事务（`db.tx`）**、审计、通知；只依赖 repository 与 `packages/shared` 引擎；不依赖 HTTP 上下文。
+- **repository**：**唯一**接触 `pg` 的地方；每个方法接收 `Queryable`（连接池或事务连接）；SQL 写成命名常量；不含业务规则。
+- 纯规则（积分、容量、跨月、验收判定、计划校验、周期变更、建议规则、权限解析）在 `packages/shared`，**不得在 service 里重写一份**。
+
+## 2. SQL 规则
+1. 全部参数化：`db.query(sql, [params])`；**禁止模板字符串/拼接把变量放进 SQL**。
+2. 动态排序/筛选字段通过白名单映射；`IN` 用 `= ANY($1)`；分页用 `LIMIT/OFFSET` 参数。
+3. 所有列表/详情查询必须经过 `buildScopeClause`（数据范围），不得绕过。
+4. 并发敏感操作（认领、验收、发布、锁定）用 `SELECT … FOR UPDATE` 或带状态条件的 `UPDATE … WHERE status = $n`，并检查影响行数。
+5. 迁移：`apps/api/migrations/NNNN_说明.sql` **只新增，不修改已有文件**；每个文件一个事务；先改 `docs/architecture/data-model.md`；破坏性变更用「扩展→迁移数据→收缩」。表名单数 snake_case，主键 `bigint generated always as identity`，时间 `timestamptz`，枚举用 `text + CHECK`。
+6. 类型解析器在 `db/` 统一配置：`date`→`'YYYY-MM-DD'` 字符串，`numeric`/`bigint`→`number`。
+
+## 3. 接口规则
+- 前缀 `/api`，无 `/v1`。接口以 `docs/api/openapi.yaml` 为准，**先改 `docs/api/paths/<模块>.yaml` 再写代码**。
+- 成功：单资源直接返回对象，创建 `201`，无内容 `204`；列表 `{items,page,pageSize,total}`（`page` 从 1，`pageSize` 默认 20 最大 100，`sort` 白名单，`-` 为降序）。
+- 错误统一 `{code,message,details?,requestId}`；`message` 中文可展示；新增错误码先改契约；不泄露堆栈、SQL、账号是否存在。
+- 全局守卫默认拒绝：每个路由必须有 `@RequirePerm('…')` 或显式 `@Public()`；权限、数据范围、自审限制在后端独立判断，**不信任前端**。
+- 写操作要求 `X-Requested-With: rdw`；Cookie `rdw_session`（HttpOnly，SameSite=Lax）。
+
+## 4. 业务红线（来自手册，写错即事故）
+- 自审禁止：任何验收/抽查/审批不得由本人处理（BOSS 例外必须标记并写审计）；批量操作自动排除自己的任务。
+- 个人移除权限优先；`role.manage`/`config.admin`/`score.view.*` 不可个人授予；BOSS 角色不可变；至少保留一个活跃 BOSS。
+- 已发布结算只读，修改只能生成新版本；审计日志只追加（数据库触发器强制）。
+- 周期变更：原因 ≥20 字、每任务最多 3 次（驳回也计数）、直属上级审批、审批人≠申请人。
+- 证据说明 ≥50 字才能提交验收；验收通过后不可撤回。
+- 积分按需推导，不建账本表；跨月预分/补足按 `packages/shared/engine/cross-month`。
+- AI 通道默认关闭；Key 用 AES-256-GCM 加密，接口只返回 `****last4`；Base URL 仅 HTTPS 且拒绝内网地址；开发/测试不得真实调用。
+
+## 5. 安全与日志
+- 密码 argon2id；登录失败不泄露账号存在性；5 次错误锁 15 分钟。
+- 上传：类型白名单+魔数校验+大小限制；uuid 文件名；下载鉴权并校验数据范围；防路径穿越。
+- 日志用结构化日志并带 `requestId`；**不记录**密码、Key、Cookie、完整提示词、客户联系方式。
+- 业务时间只用 `Clock`；定时任务（pg-boss）处理函数是接收 `now` 的普通方法，必须幂等。
+
+## 6. 测试
+- 单元：`packages/shared`（引擎/权限解析），每个测试向量 `it("T-xx …")`。
+- 集成：Vitest + 真实 PostgreSQL 18（`TEST_DATABASE_URL`）；每个测试文件独立库/schema；未配置数据库时集成测试必须**明确报告未运行**，不得静默通过。
+- 每个 DoD 条目对应至少一个测试名；权限类接口必须覆盖「未登录 401 / 无权限 403 / 越范围 404」。
+- 命令：`pnpm --filter @rdw/api test`、`pnpm --filter @rdw/api test -t "<名>"`。
+
+## 7. 目录
+`src/modules/<领域>/{*.controller,*.service,*.repository,*.dto,*.module}.ts`、`src/common/`、`src/db/`、`src/jobs/`、`src/config/`；`migrations/`、`seeds/`、`scripts/`、`test/`。
+
+
+## 方案摘要（plan-core）
+# 方案摘要（plan-core，由 docs/plan.md 节选，供 DeepSeek 上下文使用）
+
+已确认 12/11：测试库用 embedded-postgres（PG18，仅 devDependencies）；依赖用上一代稳定版（NestJS 11、TS 5.9、Vite 7、Vitest 3、ECharts 5.6）；跨月预分每月四舍五入到 0.1、验收当月补足。
+包名：@rdw/web、@rdw/api、@rdw/shared。Node ≥22.12（本机 24）。pnpm 10。
+
+### 2.1 版本表（2026-12-11 逐个用 `npm view` 核对过存在；锁文件以安装结果为准，TK-01 安装后回写本表）
+
+| 层 | 选型 | 版本线 | 说明 |
+|---|---|---|---|
+| 运行时 | Node.js | **22 LTS（≥22.12）** | 用户要求 Node 20+；但 pg-boss 11 要求 Node ≥22，故统一 22。本机是 24.22.3，兼容 |
+| 包管理 | pnpm workspace | 10.x（本机 10.34.6） | 结构 `apps/web`、`apps/api`、`packages/shared` |
+| 语言 | TypeScript | 5.9.x | npm 上已有 7.x，**有意不用**（见 ADR-0005） |
+| 前端 | Vue 3 + Vite + vue-router + Pinia | Vue 3.5.x、Vite 7.3.x、vue-router 4.6.x、Pinia 3.0.x | `<script setup lang="ts">`；插件 `@vitejs/plugin-vue` 6.x（与 Vite 7 配套，TK-01 核对 peer） |
+| 图表 | ECharts | 5.6.x（按需引入） | 老板指定；6.x 已发布，选 5.6 是因 DeepSeek 对 5.x API 更熟，两者 API 基本兼容 |
+| 甘特 | frappe-gantt | 1.2.x | 老板指定；P1 才用；1.x 与旧 0.x API 不同，用到时总管先读官方文档存 `docs/refs/` |
+| 后端 | NestJS + Fastify | `@nestjs/*` 11.2.x（`platform-fastify`）、Fastify 5.x | 老板/用户指定；Nest 12 已发布，同样有意不用（ADR-0005） |
+| 数据库 | PostgreSQL | **18**（用户拍板，原生 SQL，不用 ORM） | 迁移用纯 `.sql` 文件 |
+| DB 驱动 | **`pg`（node-postgres）8.x** | 8.23.x | **二选一的结论见 §2.2** |
+| 定时任务 | pg-boss | 11.1.x | 老板指定；以 PG 为队列，不引入 Redis |
+| 校验 | zod | 3.25.x | 请求体/配置校验；类型与 `packages/shared` 共享 |
+| 认证 | `@fastify/jwt` + `@fastify/cookie` + `argon2` | 10.x / 11.x / 0.45.x | JWT 放 httpOnly Cookie（Q06） |
+| 上传 | `@fastify/multipart` | 10.x | 落盘 `/www/devman/uploads` |
+| 测试 | Vitest | 3.2.x | 单元/集成/前端组件；前端 `@vue/test-utils` + jsdom |
+| E2E | `playwright-core` + 本机 Chrome（headless） | 1.66.x | 不下载浏览器，直接用 `/usr/bin/google-chrome` |
+| 契约 | OpenAPI 3.1 + Redocly CLI | `@redocly/cli` 2.x、`openapi-typescript` 7.x | 契约先行（ADR-0003） |
+| 质量 | ESLint 9 + typescript-eslint 8 + eslint-plugin-vue + Prettier 3 | 9.39.x / 8.x / 10.x / 3.x | 四项检查：lint、typecheck、test、build |
+| 临时 PG18（仅测试） | `embedded-postgres`（devDependency） | 18.x-beta 系列 | 本机没有 PG 服务端，**需你批准**才能安装，见 §10.3 |
+
+### 3.2 分层规则（ESLint/护栏强制）
+
+1. `controller → service → repository → db`，**禁止反向或跨层**；controller 不写 SQL，repository 不含业务规则。
+2. **所有 SQL 参数化**：`db.query(text, params)` 是唯一入口；repository 之外不得 import `pg`；动态排序/筛选字段走白名单映射，不拼接用户输入。
+3. 事务在 service 层开启（`db.tx(async q => …)`），repository 方法接收 `Queryable`（连接池或事务连接）。
+4. **业务时间只通过 `Clock` 取得**（ESLint 禁止业务代码里 `new Date()` / `Date.now()`），便于测试和定时任务模拟时间。
+5. 审计在同一事务内写入（失败则整个业务回滚），敏感字段脱敏。
+6. 纯规则（积分、容量、跨月、验收判定、计划校验、周期变更、建议规则、权限解析）全部放 `packages/shared/src/engine` / `permissions`，**不依赖 Nest、不访问数据库**；API 与前端预览共用同一份。
+7. 前端：页面/组件不直接发 HTTP，一律经 `src/api/*.ts` → `src/api/client.ts`。
+
+## 4. 目录结构
+
+```text
+rd-workbench/
+├─ AGENTS.md                      # 根规则（范围、授权、协作、给 DeepSeek 的硬规则）
+├─ README.md  package.json  pnpm-workspace.yaml  tsconfig.base.json  eslint.config.js  .prettierrc  .nvmrc  .env.example
+├─ apps/
+│  ├─ api/
+│  │  ├─ AGENTS.md                # 后端规则
+│  │  ├─ migrations/              # 0001_baseline.sql … 只新增，不改旧文件
+│  │  ├─ seeds/                   # 初始化种子（角色/权限/工作类型/参数/DoD/通知/建议规则）
+│  │  ├─ scripts/                 # migrate.ts / create-boss.ts / seed-init.ts / seed-demo.ts(仅开发)
+│  │  ├─ src/
+│  │  │  ├─ main.ts  app.module.ts
+│  │  │  ├─ config/               # zod 校验环境变量
+│  │  │  ├─ common/               # errors、filters、guards、decorators、clock、request-id
+│  │  │  ├─ db/                   # DbService、tx、类型解析
+│  │  │  ├─ modules/<领域>/       # <name>.controller.ts / .service.ts / .repository.ts / .dto.ts / .module.ts
+│  │  │  │    auth rbac users roles audit init params work-types calendar period
+│  │  │  │    tasks plans files evidence acceptance cycle-change points settlement appeals
+│  │  │  │    notifications dashboard profile support content suggestions ai
+│  │  │  └─ jobs/                 # pg-boss：boss.module、registry、handlers/*
+│  │  └─ test/                    # 集成测试（真实 PG）、helpers、authz 矩阵
+│  └─ web/
+│     ├─ AGENTS.md                # 前端规则
+│     ├─ index.html  vite.config.ts
+│     └─ src/
+│        ├─ main.ts  App.vue
+│        ├─ api/                  # client.ts（唯一 HTTP 出口）+ 每领域一个文件
+│        ├─ router/  stores/  composables/  config/(menu.ts)
+│        ├─ layouts/              # AppShell（侧栏/顶栏）
+│        ├─ views/                # 一页一个文件；settings/、support/ 子目录
+│        ├─ components/           # base/ form/ table/ + 领域组件目录
+│        └─ styles/               # tokens.css themes.css base.css（来自原型）
+├─ packages/shared/
+│  └─ src/
+│     ├─ engine/                  # capacity、cross-month、points、kpi、realtime、plan-validation、acceptance、cycle-change、insert-buffer、suggestions
+│     ├─ permissions/             # resolveEffectivePermissions 等
+│     ├─ calendar/                # 工作日纯函数
+│     ├─ errors.ts  enums.ts  schemas/（zod）  api-types.gen.ts（由 openapi 生成）
+├─ docs/
+│  ├─ requirements.md pages.md open-questions.md mvp-scope.md plan.md progress.md tasks.json
+│  ├─ api/{openapi.base.yaml, paths/*.yaml, components/*.yaml, openapi.yaml(生成)}
+│  ├─ architecture/data-model.md   decisions/ADR-*.md   design/{proto/,pages/}   delivery/   testing/   refs/   source/   reference/
+├─ deploy/{nginx/, systemd/, scripts/}   # 部署交付
+├─ scripts/{ai/, security/, browser-check/, check-openapi-routes.mjs, openapi-merge.mjs, proto-slice.py}
+├─ prompts/                        # 给 DeepSeek 的提示词模板（带版本号）
+└─ tests/e2e/                      # Playwright 规格（headless Chrome）
+```
+
+---
+
+## 5. 前端与 UI 方针
+
+1. **照搬原型的视觉与交互**：原型 HTML 在 `docs/source/rd-workbench-prototype.html`（只读参考）。TK-03（总管）把它切成：`tokens.css`、`themes.css`（四套色调）、`components.css`，以及每页一份「渲染片段+类名清单」`docs/design/proto/pages/P-xx.txt`。DeepSeek 做某页时，只拿到该页片段 + 页面要点（pages.md 对应段）+ 接口契约，不读整个 1.6MB 文件。
+2. **拆成 Vue 组件**：base（Button/Tag/Card/Modal/Toast…）→ form/table → 领域组件 → 页面。颜色只用 CSS 变量；四套主题用 `data-theme` 切换，localStorage 持久化。
+3. **要删掉的原型元素**（pages.md §7）：「视角」切换、快速角色按钮、预填演示账号密码、写死的 2026-11、假的上传提示。登录页企微扫码区灰显并标「未启用」。
+4. **五态**：每个页面实现加载/空/错误/无权限/提交中。
+5. **前端统一经 `api/client.ts`**：非 2xx 抛 `ApiError`；401 跳登录；错误提示用后端 `code` 映射中文文案（表在 shared）。
+6. **不做**：移动端适配、国际化（仅简体中文，≥1280 宽度，Chrome/Edge 最新版）。
+7. **权限显示**：菜单与按钮由 `/api/auth/me` 返回的有效权限驱动（`usePermission`），**但后端始终独立鉴权**（前端隐藏≠安全）。
+
+---
+
+### 6.1 约定（ADR-0007）
+
+- 表名**单数 snake_case**（`app_user` 避开保留字 `user`），字段 snake_case；主键 `id bigint generated always as identity`；业务编号另设唯一列（如 `task_no`）。
+- 时间 `timestamptz`（以 Asia/Shanghai 展示）；日期 `date`，经类型解析器以 `YYYY-MM-DD` 字符串进出，避免时区漂移。
+- 分值/人天 `numeric(8,2)`，解析为 number；**人天按 0.5 颗粒**（CHECK）；**跨月预分每月四舍五入到 0.1，验收补足月使合计恰好等于任务分 P**（手册未规定舍入，本规则为总管补充，见 requirements 与 §16 备注）。
+- 枚举用 `text` + CHECK（比 PG enum 好迁移）；JSON 快照用 `jsonb`。
+- 所有表有 `created_at`、`updated_at`；需乐观并发的表有 `version int`；软删除仅用于有历史引用的主数据（`is_active`），业务数据不物理删除。
+- **迁移规则**：`apps/api/migrations/NNNN_<说明>.sql` **只新增、不修改旧文件**（执行器校验和，改动即失败）；先改 `data-model.md` 再写迁移；破坏性变更走「扩展→迁移数据→收缩」三步；每个迁移文件一个事务；上线迁移需用户批准。
+
+## 8. 接口约定
+
+### 8.1 契约（OpenAPI，ADR-0003）
+- 契约先行：先改 `docs/api/paths/<模块>.yaml` 与 `components`，再写代码。`scripts/openapi-merge.mjs` 把 `openapi.base.yaml` + `paths/*.yaml` 合并成 `docs/api/openapi.yaml`（生成物，入库）；`redocly lint` 必须 0 error。
+- `packages/shared` 用 `openapi-typescript` 生成 `api-types.gen.ts`；前端 `api/*.ts` 与后端 DTO 类型引用它；`scripts/check-openapi-routes.mjs` 校验 Nest 实际路由与契约 paths 互相无缺失。
+- 前缀 `/api`，不加 `/v1`。
+
+### 8.2 响应格式（ADR-0006）
+- **成功**：单个资源直接返回 JSON 对象；无内容返回 `204`；创建返回 `201` + 资源。**列表**返回 `{ "items": [...], "page": 1, "pageSize": 20, "total": 135 }`。
+- **错误**（统一）：`{ "code": "RULE_EVIDENCE_TOO_SHORT", "message": "证据说明不足 50 字", "details": { "min": 50, "actual": 34 }, "requestId": "…" }`，`message` 为中文、可直接展示；`details` 可选。
+- 时间 ISO 8601（UTC，带 `Z`）；日期 `YYYY-MM-DD`；月份 `YYYY-MM`；金额类无；分值为 number（最多 2 位小数）。
+
+### 8.3 状态码与错误码
+| HTTP | 错误码前缀 | 例 |
+|---|---|---|
+| 400 | `VALIDATION_FAILED` | 字段校验失败（details 为字段级列表） |
+| 401 | `AUTH_*` | `AUTH_UNAUTHENTICATED`、`AUTH_INVALID_CREDENTIALS`、`AUTH_LOCKED`、`AUTH_PASSWORD_WEAK`、`AUTH_MUST_CHANGE_PASSWORD` |
+| 403 | `PERM_*` | `PERM_FORBIDDEN`、`PERM_SCOPE_DENIED`、`PERM_SELF_REVIEW` |
+| 404 | `NOT_FOUND` | 资源不存在或无权看到（不泄露存在性） |
+| 409 | `CONFLICT_*` | `CONFLICT_DUPLICATE`、`CONFLICT_CLAIMED`（已被认领）、`CONFLICT_VERSION` |
+| 413/415 | `FILE_*` | `FILE_TOO_LARGE`、`FILE_TYPE_NOT_ALLOWED` |
+| 422 | `RULE_*` | `RULE_DOD_REQUIRED`、`RULE_EVIDENCE_TOO_SHORT`、`RULE_CYCLE_REASON_TOO_SHORT`、`RULE_CYCLE_LIMIT_REACHED`、`RULE_CYCLE_LOCKED`、`RULE_TASK_STATE_INVALID`、`RULE_PERIOD_LOCKED`、`RULE_SETTLEMENT_PUBLISHED`、`RULE_LAST_BOSS`、`RULE_ROLE_IMMUTABLE`、`RULE_PLAN_NOT_CONFIRMED`、`RULE_INIT_REQUIRED`、`RULE_APPEAL_WINDOW_CLOSED` |
+| 429 | `RATE_LIMITED` | 登录等限流 |
+| 502/503 | `AI_*` | `AI_DISABLED`、`AI_PROVIDER_ERROR` |
+| 500 | `INTERNAL_ERROR` | 不返回堆栈，只给 requestId |
+
+错误码枚举单一来源：`openapi.base.yaml` → 生成到 `packages/shared`；新增错误码必须先改契约。
+
+### 8.4 分页、排序、筛选
+`GET /api/tasks?page=1&pageSize=20&sort=-due_date&status=active&owner=me&month=2026-12`：`page` 从 1 起；`pageSize` 默认 20、最大 100；`sort` 字段走各接口白名单，`-` 前缀降序；筛选为显式查询参数。
+
+### 8.5 鉴权与幂等
+Cookie 会话（§7.6）；写操作要求 `X-Requested-With: rdw`；状态变更类接口（验收、发布、认领）在事务内 `SELECT … FOR UPDATE` 或条件更新，重复提交返回当前状态或 `CONFLICT_*`；请求 ID 由服务端生成并回传 `X-Request-Id`。
+
+---
+
+### 9.1 分层
+| 层 | 工具 | 内容 | 门槛 |
+|---|---|---|---|
+| 纯函数单元 | Vitest（`packages/shared`） | 引擎/权限解析/工作日历；**requirements §20 的 20 条测试向量逐条对应一个 `it("T-xx …")`** | 向量表（plan §15）每条都有任务认领 |
+| API 集成 | Vitest + 真实 PostgreSQL 18 | 每个测试文件独立库/schema；覆盖迁移、repository、service、权限与数据范围、错误码 | 每个任务的 DoD 都有对应测试名 |
+| 权限矩阵 | Vitest | 全路由 × 五角色 | TK-97 |
+| 前端组件 | Vitest + @vue/test-utils + jsdom | 基础组件、关键表单与页面状态 | DoD 指定的用例 |
+| E2E | `playwright-core` + headless Chrome | 3 条：月度闭环、跨月、多角色权限（TK-96） | `pnpm e2e` 全绿 |
+
+### 9.2 四项检查（每个任务合入前、每个里程碑末、CI 都跑）
+`pnpm lint`、`pnpm typecheck`（含 vue-tsc）、`pnpm test`、`pnpm build`；外加 `redocly lint`、`check-openapi-routes`、密钥扫描（gitleaks）、`pnpm audit --prod`。
+
+
+## user
+
+## 任务 PRJ-02B PRJ-02B 项目新建、编辑、删除接口
+
+模型档位：pro
+
+## 文件范围（硬性规则）
+- 可写（只有这些）：
+  - apps/api/src/modules/projects/projects.controller.ts
+  - apps/api/src/modules/projects/projects.service.ts
+  - apps/api/src/modules/projects/projects.repository.ts
+  - apps/api/src/modules/projects/projects.dto.ts
+  - apps/api/src/modules/projects/projects.module.ts
+  - docs/api/paths/projects.yaml
+  - apps/api/test/projects-write.spec.ts
+- 明确禁止修改（deny，写了会被丢弃并记违规）：
+  - apps/web/**
+  - packages/**
+  - apps/api/migrations/**
+  - apps/api/src/modules/tasks/**
+  - apps/api/src/modules/rbac/**
+  - apps/api/test/helpers/**
+  - apps/api/test/projects-read.spec.ts
+  - apps/api/src/modules/projects/project-access.ts
+- 由流水线自动生成，**绝对不要输出**（你写了也会被覆盖，并被审核员记为违规）：
+  - docs/api/openapi.yaml
+  - docs/runs/**
+  - packages/shared/src/api-types.gen.ts
+  - pnpm-lock.yaml
+  （接口契约只写 docs/api/paths/*.yaml；openapi.yaml 与 api-types.gen.ts 是它们的合并/生成产物。）
+- 其余一切文件（含 packages/shared/**、apps/web/**、其他模块、已有测试、迁移、种子）都是**只读**。不要为了让代码通过而去改它们；
+  需要的符号在只读代码里不存在时，先查下方签名清单确认；确实没有就在允许范围内自己实现最小版本并写进 concerns，不要改只读文件。
+- 从 @rdw/shared 只能 import「packages/shared/src/index.ts 实际导出」的名字（见签名清单里该文件的内容），不要 import 子路径。
+- 时间一律注入 Clock（apps/api/src/common/clock，见签名清单）；不要自建时钟类，不要 new Date()/Date.now()。
+
+## 验收标准（DoD）
+- D1 POST/PATCH/DELETE 三个路由与方法级权限按规格第 9 节 1–2　〔验证：审阅〕
+- D2 新建事务、编号生成、成员校验、交付物、PM 转交、结束态 422、删除前置 422、审计四种 action 按规格第 9 节 4–11　〔验证：projects write 测试〕
+- D3 规格第 7 节用例（按第 10 节修正）全部存在并通过、无跳过　〔验证：bash /workspace/projects/rd-diag/prj/apitest.sh test/projects-write.spec.ts〕
+- D4 PRJ-02A 已有测试 projects-read.spec.ts 仍全部通过　〔验证：bash /workspace/projects/rd-diag/prj/apitest.sh test/projects-read.spec.ts〕
+- D5 projects 路由与契约一致（AI 模块 3 个路由缺失是既有问题，不归本任务，不要去改）　〔验证：bash /workspace/projects/rd-diag/prj/openapi_proj_check.sh〕
+- D6 lint/typecheck/test/build 通过　〔验证：pnpm lint && pnpm typecheck && pnpm test && pnpm build〕
+通用：pnpm lint/typecheck/test/build 全绿；无 any/@ts-ignore；无密钥；SQL 参数化；写入范围外零改动。
+
+## 允许写入范围
+- apps/api/src/modules/projects/projects.controller.ts
+- apps/api/src/modules/projects/projects.service.ts
+- apps/api/src/modules/projects/projects.repository.ts
+- apps/api/src/modules/projects/projects.dto.ts
+- apps/api/src/modules/projects/projects.module.ts
+- docs/api/paths/projects.yaml
+- apps/api/test/projects-write.spec.ts
+
+## 具体要求
+严格按 docs/specs/PRJ-02B.md 实现（product 角色编写、总管审核；第 10 节「总管审核修正」优先级最高）。规格编写时 PRJ-02A 代码尚未合入：若规格对 PRJ-02A 现有代码（方法名、类型、文件结构）的描述与上下文中的实际代码不一致，以实际代码为准，并在实际代码基础上追加，不改 PRJ-02A 已有行为。测试里 SQL 参数遇到同一个 $n 既当 text 又当 bigint 用时显式 ::bigint / ::text 转换，避免 inconsistent types deduced。只写允许范围内的文件。
+
+## 现有代码签名清单（.d.ts，只读；类名、方法签名、导出名以此为准，不要凭记忆写）
+```ts
+// apps/api/src/app.module.ts
+export declare class AppModule {
+}
+
+// apps/api/src/common/clock/clock.ts
+/**
+ * Clock 服务：统一业务时间来源。
+ *
+ * 业务代码不得直接 new Date() 或 Date.now()，
+ * 一律通过 Clock 获取时间，便于测试注入固定时间。
+ */
+export declare class Clock {
+    private readonly nowFn;
+    constructor(now?: () => Date);
+    /** 返回当前时间（或注入的固定时间）。 */
+    now(): Date;
+}
+/** 默认 Clock 单例。 */
+export declare const clock: Clock;
+
+// apps/api/src/common/clock/index.ts
+export { Clock, clock } from './clock.js';
+
+// apps/api/src/common/decorators/require-perm.decorator.ts
+export declare const REQUIRED_PERMISSIONS_METADATA_KEY = "required_permissions";
+export declare const IS_PUBLIC_METADATA_KEY = "is_public";
+export declare const RequirePerm: (...perms: string[]) => import("@nestjs/common").CustomDecorator<string>;
+export declare const Public: () => import("@nestjs/common").CustomDecorator<string>;
+
+// apps/api/src/common/errors/app-error.ts
+import { type ErrorCode } from '@rdw/shared';
+export declare class AppError extends Error {
+    readonly code: ErrorCode;
+    readonly details?: unknown;
+    /** 可选：覆盖该错误码的默认 HTTP 状态（个别契约把校验失败定义为 422）。 */
+    readonly httpStatus?: number;
+    constructor(code: ErrorCode, message?: string, details?: unknown, httpStatus?: number);
+}
+
+// apps/api/src/common/filters/http-exception.filter.ts
+import { ArgumentsHost, ExceptionFilter } from '@nestjs/common';
+export declare class HttpExceptionFilter implements ExceptionFilter {
+    private readonly logger;
+    catch(exception: unknown, host: ArgumentsHost): void;
+}
+
+// apps/api/src/common/guards/auth.guard.ts
+import '@fastify/jwt';
+import { CanActivate, ExecutionContext } from '@nestjs/common';
+import { Reflector } from '@nestjs/core';
+import { AuthService } from '../../modules/auth/auth.service';
+import { PermissionService } from '../../modules/rbac/permission.service';
+export declare class AuthGuard implements CanActivate {
+    private readonly reflector;
+    private readonly authService;
+    private readonly permissionService;
+    constructor(reflector: Reflector, authService: AuthService, permissionService: PermissionService);
+    canActivate(context: ExecutionContext): Promise<boolean>;
+    private canActivateInContext;
+    private authenticate;
+    private attachPermissions;
+}
+
+// apps/api/src/common/pipes/zod-validation.pipe.ts
+import type { PipeTransform } from '@nestjs/common';
+import type { ZodType } from 'zod';
+export declare class ZodValidationPipe<T> implements PipeTransform<unknown, T> {
+    private readonly schema;
+    constructor(schema: ZodType<T>);
+    transform(value: unknown): T;
+}
+
+// apps/api/src/config/env.ts
+import { z } from 'zod';
+declare const envSchema: z.ZodObject<{
+    NODE_ENV: z.ZodDefault<z.ZodEnum<["development", "test", "production"]>>;
+    PORT: z.ZodDefault<z.ZodNumber>;
+    DATABASE_URL: z.ZodString;
+    JWT_SECRET: z.ZodString;
+    APP_SECRET: z.ZodString;
+    UPLOAD_DIR: z.ZodDefault<z.ZodString>;
+    JOBS_ENABLED: z.ZodDefault<z.ZodEnum<["true", "false"]>>;
+}, "strip", z.ZodTypeAny, {
+    NODE_ENV: "development" | "test" | "production";
+    PORT: number;
+    DATABASE_URL: string;
+    JWT_SECRET: string;
+    APP_SECRET: string;
+    UPLOAD_DIR: string;
+    JOBS_ENABLED: "true" | "false";
+}, {
+    DATABASE_URL: string;
+    JWT_SECRET: string;
+    APP_SECRET: string;
+    NODE_ENV?: "development" | "test" | "production" | undefined;
+    PORT?: number | undefined;
+    UPLOAD_DIR?: string | undefined;
+    JOBS_ENABLED?: "true" | "false" | undefined;
+}>;
+export type AppConfig = z.infer<typeof envSchema>;
+export type EnvInput = Record<string, string | undefined>;
+export declare function loadConfig(env: EnvInput): AppConfig;
+export {};
+
+// apps/api/src/config/load-env-file.ts
+export interface LoadEnvFileOptions {
+    /** 显式指定的 .env 文件路径，优先级最高。 */
+    path?: string;
+    /** 环境变量来源，默认 process.env。 */
+    env?: NodeJS.ProcessEnv;
+}
+/**
+ * 加载 .env 文件到 process.env。
+ *
+ * 规则：
+ * - 路径取 options.path ?? env.ENV_FILE ?? path.resolve(process.cwd(), '.env')
+ * - 文件不存在返回 null，不报错
+ * - 存在则用 Node 内置 process.loadEnvFile(path) 加载
+ *   （已存在的环境变量不会被覆盖——Node 内置行为）
+ * - 返回所加载的路径
+ *
+ * 绝不打印变量值（只允许打印路径）。
+ */
+export declare function loadEnvFile(options?: LoadEnvFileOptions): string | null;
+
+// apps/api/src/db/db.module.ts
+/**
+ * 数据库全局模块：提供 pg.Pool、DbService 与健康检查函数。
+ * 连接串来自环境变量 DATABASE_URL。
+ */
+export declare class DbModule {
+}
+
+// apps/api/src/db/db.service.ts
+import { OnModuleDestroy } from '@nestjs/common';
+import type { Pool } from 'pg';
+import type { Queryable } from './types';
+/**
+ * 数据库服务：封装连接池查询与事务。
+ * - query(text, params)：只接受参数化查询。
+ * - tx(fn)：开启事务，异常回滚后重抛；嵌套调用复用同一连接，不再 BEGIN。
+ */
+export declare class DbService implements OnModuleDestroy {
+    private readonly pool;
+    private readonly txStorage;
+    constructor(pool: Pool);
+    /** 执行参数化查询。 */
+    query<T extends import('pg').QueryResultRow = import('pg').QueryResultRow>(text: string, params?: readonly unknown[]): Promise<import('pg').QueryResult<T>>;
+    /**
+     * 在事务中执行 fn。
+     * 嵌套调用时复用外层事务连接，直接执行 fn，不再 BEGIN/COMMIT。
+     */
+    tx<T>(fn: (q: Queryable) => Promise<T>): Promise<T>;
+    /** 健康检查：执行 SELECT 1，成功返回 true。 */
+    ping(): Promise<boolean>;
+    /** 模块销毁时关闭连接池。 */
+    onModuleDestroy(): Promise<void>;
+}
+
+// apps/api/src/db/db.tokens.ts
+/** 注入 token：pg.Pool 实例。 */
+export declare const DB_POOL: unique symbol;
+/** 注入 token：健康检查函数，返回数据库是否可用。 */
+export declare const DB_HEALTH_CHECK: unique symbol;
+
+// apps/api/src/db/type-parsers.ts
+/**
+ * 注册 pg 类型解析器：
+ * - 1082 (date) → 原样字符串 'YYYY-MM-DD'
+ * - 1700 (numeric) → number
+ * - 20 (int8/bigint) → number（超过 Number.MAX_SAFE_INTEGER 抛错）
+ * 幂等：重复调用不会重复注册。
+ */
+export declare function registerTypeParsers(): void;
+
+// apps/api/src/db/types.ts
+import type { QueryResult, QueryResultRow } from 'pg';
+/**
+ * 数据库查询接口：连接池与事务连接都实现该接口。
+ * 只接受 (text, params[])，不提供任何字符串拼接 API。
+ */
+export interface Queryable {
+    query<T extends QueryResultRow = QueryResultRow>(text: string, params?: readonly unknown[]): Promise<QueryResult<T>>;
+}
+
+// apps/api/src/health/health.controller.ts
+type DbHealthCheck = () => Promise<boolean>;
+export declare class HealthController {
+    private readonly dbHealthCheck?;
+    constructor(dbHealthCheck?: DbHealthCheck | undefined);
+    check(): Promise<{
+        status: 'ok';
+        version: string;
+        db: 'up' | 'down';
+    }>;
+}
+export {};
+
+// apps/api/src/health/health.module.ts
+export declare class HealthModule {
+}
+
+// apps/api/src/jobs/boss.module.ts
+import { type OnApplicationBootstrap, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';
+import PgBoss from 'pg-boss';
+import { DbService } from '../db/db.service';
+import { AuditService } from '../modules/audit/audit.service';
+import { NotificationService } from '../modules/notifications/notification.service';
+import { SuggestionsService } from '../modules/suggestions/suggestions.service';
+import { JobRegistry } from './registry';
+export declare const PGBOSS_INSTANCE = "PGBOSS_INSTANCE";
+type BossInstance = PgBoss | null;
+export declare class BossLifecycle implements OnModuleInit, OnApplicationBootstrap, OnModuleDestroy {
+    private readonly boss;
+    private readonly registry;
+    private readonly db;
+    private readonly audit;
+    private readonly suggestions;
+    private readonly notifications;
+    private readonly logger;
+    constructor(boss: BossInstance, registry: JobRegistry, db: DbService, audit: AuditService, suggestions: SuggestionsService, notifications: NotificationService);
+    onModuleInit(): Promise<void>;
+    onApplicationBootstrap(): Promise<void>;
+    private registerDefinitions;
+    private listSuggestionUserIds;
+    onModuleDestroy(): Promise<void>;
+}
+export declare class BossModule {
+}
+export {};
+
+// apps/api/src/jobs/handlers/acceptance-auto-pass.handler.ts
+import type { JobDeps } from './types';
+/** 验收截止后，对未抽中的待验收任务自动通过；已处理的任务不重复处理。 */
+export declare function acceptanceAutoPassHandler(now: Date, deps: JobDeps): Promise<number>;
+
+// apps/api/src/jobs/handlers/cycle-timeout-reminder.handler.ts
+import type { JobDeps } from './types';
+/** 周期变更申请超过 2 个工作日未审批，提醒审批人与全部 BOSS；同一申请只提醒一次。 */
+export declare function cycleTimeoutReminderHandler(now: Date, deps: JobDeps): Promise<number>;
+
+// apps/api/src/jobs/handlers/evidence-reminder.handler.ts
+import type { JobDeps } from './types';
+/** 证据截止前 3 个工作日与 1 个工作日提醒负责人，同一任务同一档只提醒一次。 */
+export declare function evidenceReminderHandler(now: Date, deps: JobDeps): Promise<number>;
+
+// apps/api/src/jobs/handlers/index.ts
+export { acceptanceAutoPassHandler } from './acceptance-auto-pass.handler';
+export { cycleTimeoutReminderHandler } from './cycle-timeout-reminder.handler';
+export { evidenceReminderHandler } from './evidence-reminder.handler';
+export { planAutoLockHandler } from './plan-auto-lock.handler';
+export { periodEnsureHandler } from './period-ensure.handler';
+export { settlementOverdueReminderHandler } from './settlement-overdue-reminder.handler';
+export type { JobDeps } from './types';
+
+// apps/api/src/jobs/handlers/notify.ts
+import type { Queryable } from '../../db/types';
+/** 以 Asia/Shanghai 的日期字符串（YYYY-MM-DD）表示。 */
+export declare function shanghaiDate(value: Date): string;
+/** 从 from 到 to 之间的工作日数（不含 from、含 to，仅跳周末）。 */
+export declare function workdaysBetween(from: Date, to: Date): number;
+/** 向前推 N 个工作日（只跳周末）。 */
+export declare function subtractWorkdays(date: string, days: number): string;
+/** 按 event + link 去重后写入站内通知。 */
+export declare function notifyOnce(q: Queryable, input: {
+    userId: number;
+    event: string;
+    title: string;
+    body: string;
+    link: string;
+    now: Date;
+}): Promise<boolean>;
+
+// apps/api/src/jobs/handlers/period-ensure.handler.ts
+import type { JobDeps } from './types';
+/**
+ * 每月 1 日 00:05（Asia/Shanghai）执行：确保现在所在月与下个月的 period 行存在。
+ * SQL 幂等，重复执行不会产生重复行；新建时写入 period.create 审计。
+ */
+export declare function periodEnsureHandler(now: Date, deps: JobDeps): Promise<number>;
+
+// apps/api/src/jobs/handlers/plan-auto-lock.handler.ts
+import type { JobDeps } from './types';
+/**
+ * 锁定日 18:00 未锁定的已确认计划自动锁定。
+ * monthly_plan.locked_by 是 app_user 外键，系统锁定用 locked_by=NULL + auto_locked=true 表示。
+ */
+export declare function planAutoLockHandler(now: Date, deps: JobDeps): Promise<number>;
+
+// apps/api/src/jobs/handlers/sales/content-overdue.handler.ts
+import type { Queryable } from '../../../db/types';
+export interface ContentOverdueDeps {
+    db: Queryable;
+    now: Date;
+    params: {
+        contentEvalRemindWorkdays: number;
+        contentEvalEscalateWorkdays: number;
+    };
+    notify: (userId: number, event: string, vars: Record<string, unknown>) => Promise<void>;
+}
+export declare function contentOverdueHandler(deps: ContentOverdueDeps): Promise<{
+    reminded: number;
+    escalated: number;
+}>;
+
+// apps/api/src/jobs/handlers/sales/sales-workdays.ts
+export declare function shanghaiDate(date: Date): string;
+/** 从 date 往前数 n 个工作日，返回该日 00:00（Asia/Shanghai）。 */
+export declare function subtractWorkdays(date: Date, n: number): Date;
+/** 两个时刻之间经过的完整工作日数量（不含结束日，含开始日之后的日期）。 */
+export declare function workdaysBetween(from: Date, to: Date): number;
+
+// apps/api/src/jobs/handlers/sales/support-confirm.handler.ts
+import type { Queryable } from '../../../db/types';
+export interface SupportConfirmDeps {
+    db: Queryable;
+    now: Date;
+    params: {
+        supportConfirmWorkdays: number;
+    };
+    notify: (userId: number, event: string, vars: Record<string, unknown>) => Promise<void>;
+}
+export declare function supportConfirmHandler(deps: SupportConfirmDeps): Promise<{
+    reminded: number;
+}>;
+
+// apps/api/src/jobs/handlers/settlement-overdue-reminder.handler.ts
+import type { JobDeps } from './types';
+/** 结算草稿超过发布截止 5 个工作日，提醒全部经理与 BOSS；同一批次只提醒一次。 */
+export declare function settlementOverdueReminderHandler(now: Date, deps: JobDeps): Promise<number>;
+
+// apps/api/src/jobs/handlers/suggestions/suggestion-jobs.ts
+import type { Suggestion } from '@rdw/shared';
+export interface SuggestionJobDeps {
+    listUserIds(): Promise<number[]>;
+    generate(userId: number, month: string): Promise<Suggestion[]>;
+    notify(userId: number, event: string, vars: Record<string, unknown>): Promise<void>;
+    isQuietHours?(userId: number, now: Date): Promise<boolean>;
+}
+export declare function dailySuggestionsHandler(now: Date, deps: SuggestionJobDeps): Promise<{
+    notified: number;
+}>;
+export declare function weeklyDigestHandler(now: Date, deps: SuggestionJobDeps): Promise<{
+    notified: number;
+    skipped: boolean;
+}>;
+export declare function cdReminderHandler(now: Date, deps: SuggestionJobDeps): Promise<{
+    notified: number;
+    skipped: boolean;
+}>;
+
+// apps/api/src/jobs/handlers/types.ts
+import type { AuditService } from '../../modules/audit/audit.service';
+import type { DbService } from '../../db/db.service';
+/** 定时任务处理器依赖；测试可直接传入应用内的 DbService/AuditService。 */
+export interface JobDeps {
+    db: DbService;
+    audit: AuditService;
+}
+
+// apps/api/src/jobs/registry.ts
+import type PgBoss from 'pg-boss';
+import { type JobDeps } from './handlers';
+import { type SuggestionJobDeps } from './handlers/suggestions/suggestion-jobs';
+/** 后续定时任务使用的队列名；本任务只定义常量。 */
+export declare const JOB_NAMES: {
+    readonly planAutoLock: "plan.autoLock";
+    readonly acceptanceAutoPass: "acceptance.autoPass";
+    readonly evidenceReminder: "evidence.reminder";
+    readonly cycleTimeout: "cycle.timeout";
+    readonly settlementOverdue: "settlement.overdue";
+    readonly periodEnsure: "period.ensure";
+    readonly contentOverdue: "content.overdue";
+    readonly supportConfirm: "support.confirm";
+    readonly suggestionsDaily: "suggestions.daily";
+    readonly digestWeekly: "digest.weekly";
+    readonly cdReminder: "cd.reminder";
+};
+/** 任务处理函数接收固定 now，便于测试注入时间。 */
+export type JobHandler = (now: Date) => Promise<void>;
+export interface JobDefinition {
+    name: string;
+    cron: string;
+    handler: JobHandler;
+    options?: {
+        singleton?: boolean;
+        retryLimit?: number;
+        retryDelay?: number;
+    };
+}
+/** 任务注册表：同名任务重复注册直接抛错。 */
+export declare class JobRegistry {
+    private readonly jobs;
+    register(def: JobDefinition): void;
+    getAll(): JobDefinition[];
+    get(name: string): JobDefinition | undefined;
+}
+/** 核心定时任务定义；供应用装配或测试直接注册。 */
+export declare function coreJobDefinitions(deps: JobDeps): JobDefinition[];
+/** 建议/摘要/提醒任务定义；由装配方提供服务依赖。 */
+export declare function suggestionJobDefinitions(deps: SuggestionJobDeps): JobDefinition[];
+/**
+ * 幂等注册调度并挂载 worker。
+ * 已存在的同名调度跳过，不重复创建；handler 固定使用 now 参数。
+ */
+export declare function registerSchedules(boss: PgBoss, registry: JobRegistry, now?: Date): Promise<void>;
+
+// apps/api/src/main.ts
+import 'reflect-metadata';
+import { type NestFastifyApplication } from '@nestjs/platform-fastify';
+export declare function createApp(): Promise<NestFastifyApplication>;
+
+// apps/api/src/modules/acceptance/acceptance.controller.ts
+import type { FastifyRequest } from 'fastify';
+import { AcceptanceService } from './acceptance.service';
+type AuthedRequest = FastifyRequest & {
+    user: {
+        id: number;
+    };
+};
+type QueueQuery = {
+    month?: string;
+    status?: string;
+    workTypeCode?: string;
+};
+type AcceptBody = {
+    reason?: string;
+};
+type RejectBody = {
+    reason?: string;
+};
+type BatchBody = {
+    taskIds: Array<string | number>;
+};
+type AutoPassBody = {
+    now?: string;
+};
+export declare class AcceptanceController {
+    private readonly acceptanceService;
+    constructor(acceptanceService: AcceptanceService);
+    queue(query: QueueQuery, request: AuthedRequest): Promise<{
+        items: import("./acceptance.repository").QueueRow[];
+    }>;
+    batchAccept(body: BatchBody, request: AuthedRequest): Promise<{
+        processed: number;
+        excluded: number;
+    }>;
+    autoPass(body: AutoPassBody): Promise<{
+        processed: number;
+    }>;
+    accept(taskId: number, body: AcceptBody, request: AuthedRequest): Promise<import("./acceptance.repository").QueueRow>;
+    reject(taskId: number, body: RejectBody, request: AuthedRequest): Promise<import("./acceptance.repository").QueueRow>;
+}
+export {};
+
+// apps/api/src/modules/acceptance/acceptance.dto.ts
+import { z } from 'zod';
+export declare const AcceptBodySchema: z.ZodDefault<z.ZodObject<{
+    reason: z.ZodOptional<z.ZodString>;
+}, "strip", z.ZodTypeAny, {
+    reason?: string | undefined;
+}, {
+    reason?: string | undefined;
+}>>;
+export declare const RejectBodySchema: z.ZodDefault<z.ZodObject<{
+    reason: z.ZodOptional<z.ZodString>;
+}, "strip", z.ZodTypeAny, {
+    reason?: string | undefined;
+}, {
+    reason?: string | undefined;
+}>>;
+export declare const BatchAcceptBodySchema: z.ZodObject<{
+    taskIds: z.ZodArray<z.ZodUnion<[z.ZodString, z.ZodNumber]>, "many">;
+}, "strip", z.ZodTypeAny, {
+    taskIds: (string | number)[];
+}, {
+    taskIds: (string | number)[];
+}>;
+export declare const AutoPassBodySchema: z.ZodObject<{
+    now: z.ZodOptional<z.ZodString>;
+}, "strip", z.ZodTypeAny, {
+    now?: string | undefined;
+}, {
+    now?: string | undefined;
+}>;
+export declare const AcceptanceQueueQuerySchema: z.ZodObject<{
+    month: z.ZodOptional<z.ZodString>;
+    status: z.ZodOptional<z.ZodEnum<["pending", "accepted", "rejected"]>>;
+    workTypeCode: z.ZodOptional<z.ZodString>;
+}, "strip", z.ZodTypeAny, {
+    status?: "pending" | "accepted" | "rejected" | undefined;
+    month?: string | undefined;
+    workTypeCode?: string | undefined;
+}, {
+    status?: "pending" | "accepted" | "rejected" | undefined;
+    month?: string | undefined;
+    workTypeCode?: string | undefined;
+}>;
+export declare const AcceptanceTaskIdParamSchema: z.ZodNumber;
+
+// apps/api/src/modules/acceptance/acceptance.module.ts
+export declare class AcceptanceModule {
+}
+
+// apps/api/src/modules/acceptance/acceptance.repository.ts
+import type { Queryable } from '../../db/types';
+import { type ScopeContext } from '../rbac/scope';
+export interface QueueRow {
+    task_id: number;
+    task_no: string;
+    title: string;
+    owner_id: number;
+    owner_name: string;
+    work_type_code: string;
+    category: string;
+    priority: string;
+    status: string;
+    is_sampled: boolean;
+    due_date: string;
+    period_month: string;
+    evidence_summary: string | null;
+    submitted_at: Date | null;
+}
+export interface ReviewTaskRow extends QueueRow {
+    acceptance_id: number | null;
+}
+export declare class AcceptanceRepository {
+    findQueue(q: Queryable, ctx: ScopeContext, filter: {
+        month?: string;
+        status?: string;
+        workTypeCode?: string;
+    }): Promise<QueueRow[]>;
+    findTask(q: Queryable, id: number, ctx: ScopeContext): Promise<ReviewTaskRow | null>;
+    insertAcceptance(q: Queryable, input: {
+        taskId: number;
+        reviewerId: number | null;
+        result: 'pass' | 'fail' | 'auto_pass';
+        reason: string | null;
+        mode: 'full' | 'sample';
+        now: Date;
+    }): Promise<boolean>;
+    updateTaskStatus(q: Queryable, taskId: number, status: string, now: Date): Promise<void>;
+    findAutoPassCandidates(q: Queryable): Promise<QueueRow[]>;
+}
+
+// apps/api/src/modules/acceptance/acceptance.service.ts
+import { Clock } from '../../common/clock/clock';
+import { DbService } from '../../db/db.service';
+import { AuditService } from '../audit/audit.service';
+import { PeriodService } from '../period/period.service';
+import { PermissionService } from '../rbac/permission.service';
+import { TasksCrudRepository } from '../tasks/crud/tasks-crud.repository';
+import { AcceptanceRepository, type QueueRow } from './acceptance.repository';
+export interface Actor {
+    id: number;
+}
+export declare class AcceptanceService {
+    private readonly db;
+    private readonly repository;
+    private readonly periodService;
+    private readonly permissionService;
+    private readonly crudRepository;
+    private readonly auditService;
+    private readonly clock;
+    constructor(db: DbService, repository: AcceptanceRepository, periodService: PeriodService, permissionService: PermissionService, crudRepository: TasksCrudRepository, auditService: AuditService, clock: Clock);
+    getQueue(actor: Actor, filter: {
+        month?: string;
+        status?: string;
+        workTypeCode?: string;
+    }): Promise<{
+        items: QueueRow[];
+    }>;
+    accept(actor: Actor, taskId: number, reason?: string): Promise<QueueRow>;
+    reject(actor: Actor, taskId: number, reason: string): Promise<QueueRow>;
+    batchAccept(actor: Actor, taskIds: number[]): Promise<{
+        processed: number;
+        excluded: number;
+    }>;
+    autoPassDue(now?: Date): Promise<{
+        processed: number;
+    }>;
+    private modeOf;
+    private assertPending;
+    private requireTask;
+    private writeAudit;
+    private resolveScope;
+}
+
+// apps/api/src/modules/ai/providers/providers.controller.ts
+import type { FastifyRequest } from 'fastify';
+import { type CreateAiProviderDto, type RotateKeyDto, type UpdateAiProviderDto } from './providers.dto';
+import { ProvidersService } from './providers.service';
+type AuthedRequest = FastifyRequest & {
+    user: {
+        id: number;
+    };
+};
+export declare class ProvidersController {
+    private readonly service;
+    constructor(service: ProvidersService);
+    list(): Promise<Record<string, unknown>[]>;
+    create(body: CreateAiProviderDto, request: AuthedRequest): Promise<Record<string, unknown>>;
+    update(id: string, body: UpdateAiProviderDto, request: AuthedRequest): Promise<Record<string, unknown>>;
+    rotateKey(id: string, body: RotateKeyDto, request: AuthedRequest): Promise<Record<string, unknown>>;
+    remove(id: string, request: AuthedRequest): Promise<void>;
+    test(id: string, request: AuthedRequest): Promise<{
+        ok: boolean;
+        latencyMs: number;
+        error?: string;
+    }>;
+}
+export {};
+
+// apps/api/src/modules/ai/providers/providers.dto.ts
+import { z } from 'zod';
+export declare const CreateAiProviderDtoSchema: z.ZodObject<{
+    name: z.ZodString;
+    protocol: z.ZodDefault<z.ZodEnum<["openai", "anthropic"]>>;
+    baseUrl: z.ZodString;
+    apiKey: z.ZodString;
+    timeoutMs: z.ZodDefault<z.ZodNumber>;
+    retries: z.ZodDefault<z.ZodNumber>;
+    enabled: z.ZodDefault<z.ZodBoolean>;
+}, "strip", z.ZodTypeAny, {
+    name: string;
+    enabled: boolean;
+    protocol: "openai" | "anthropic";
+    baseUrl: string;
+    apiKey: string;
+    timeoutMs: number;
+    retries: number;
+}, {
+    name: string;
+    baseUrl: string;
+    apiKey: string;
+    enabled?: boolean | undefined;
+    protocol?: "openai" | "anthropic" | undefined;
+    timeoutMs?: number | undefined;
+    retries?: number | undefined;
+}>;
+export declare const UpdateAiProviderDtoSchema: z.ZodEffects<z.ZodObject<{
+    name: z.ZodOptional<z.ZodString>;
+    protocol: z.ZodOptional<z.ZodEnum<["openai", "anthropic"]>>;
+    baseUrl: z.ZodOptional<z.ZodString>;
+    timeoutMs: z.ZodOptional<z.ZodNumber>;
+    retries: z.ZodOptional<z.ZodNumber>;
+    enabled: z.ZodOptional<z.ZodBoolean>;
+}, "strip", z.ZodTypeAny, {
+    name?: string | undefined;
+    enabled?: boolean | undefined;
+    protocol?: "openai" | "anthropic" | undefined;
+    baseUrl?: string | undefined;
+    timeoutMs?: number | undefined;
+    retries?: number | undefined;
+}, {
+    name?: string | undefined;
+    enabled?: boolean | undefined;
+    protocol?: "openai" | "anthropic" | undefined;
+    baseUrl?: string | undefined;
+    timeoutMs?: number | undefined;
+    retries?: number | undefined;
+}>, {
+    name?: string | undefined;
+    enabled?: boolean | undefined;
+    protocol?: "openai" | "anthropic" | undefined;
+    baseUrl?: string | undefined;
+    timeoutMs?: number | undefined;
+    retries?: number | undefined;
+}, {
+    name?: string | undefined;
+    enabled?: boolean | undefined;
+    protocol?: "openai" | "anthropic" | undefined;
+    baseUrl?: string | undefined;
+    timeoutMs?: number | undefined;
+    retries?: number | undefined;
+}>;
+export declare const RotateKeyDtoSchema: z.ZodObject<{
+    apiKey: z.ZodString;
+}, "strip", z.ZodTypeAny, {
+    apiKey: string;
+}, {
+    apiKey: string;
+}>;
+export type CreateAiProviderDto = z.infer<typeof CreateAiProviderDtoSchema>;
+export type UpdateAiProviderDto = z.infer<typeof UpdateAiProviderDtoSchema>;
+export type RotateKeyDto = z.infer<typeof RotateKeyDtoSchema>;
+
+// apps/api/src/modules/ai/providers/providers.module.ts
+export declare class ProvidersModule {
+}
+
+// apps/api/src/modules/ai/providers/providers.repository.ts
+import type { Queryable } from '../../../db/types';
+export interface AiProviderRow {
+    id: number;
+    name: string;
+    protocol: string;
+    base_url: string;
+    api_key_ciphertext: string | null;
+    key_last4: string | null;
+    timeout_ms: number;
+    retries: number;
+    enabled: boolean;
+    created_at: Date;
+    updated_at: Date;
+}
+export declare class ProvidersRepository {
+    list(q: Queryable): Promise<AiProviderRow[]>;
+    findById(q: Queryable, id: number): Promise<AiProviderRow | null>;
+    findByName(q: Queryable, name: string): Promise<AiProviderRow | null>;
+    create(q: Queryable, data: {
+        name: string;
+        protocol: string;
+        baseUrl: string;
+        ciphertext: string;
+        last4: string;
+        timeoutMs: number;
+        retries: number;
+        enabled: boolean;
+        now: Date;
+    }): Promise<AiProviderRow>;
+    update(q: Queryable, id: number, data: {
+        name: string;
+        protocol: string;
+        baseUrl: string;
+        timeoutMs: number;
+        retries: number;
+        enabled: boolean;
+        now: Date;
+    }): Promise<AiProviderRow>;
+    updateKey(q: Queryable, id: number, ciphertext: string, last4: string, now: Date): Promise<AiProviderRow>;
+    delete(q: Queryable, id: number): Promise<void>;
+    countModels(q: Queryable, providerId: number): Promise<number>;
+}
+
+// apps/api/src/modules/ai/providers/providers.service.ts
+import { Clock } from '../../../common/clock/clock';
+import { DbService } from '../../../db/db.service';
+import { AuditService } from '../../audit/audit.service';
+import type { CreateAiProviderDto, RotateKeyDto, UpdateAiProviderDto } from './providers.dto';
+import { ProvidersRepository } from './providers.repository';
+import { validateBaseUrl } from './providers.ssrf';
+export interface Actor {
+    id: number;
+}
+export declare const AI_PROVIDER_VALIDATE_BASE_URL = "AI_PROVIDER_VALIDATE_BASE_URL";
+export type ValidateBaseUrl = (baseUrl: string) => Promise<void>;
+export declare class ProvidersService {
+    private readonly db;
+    private readonly repository;
+    private readonly auditService;
+    private readonly clock;
+    private readonly validateBaseUrlFn;
+    constructor(db: DbService, repository: ProvidersRepository, auditService: AuditService, clock: Clock, validateBaseUrlFn: ValidateBaseUrl);
+    listProviders(): Promise<Array<Record<string, unknown>>>;
+    createProvider(dto: CreateAiProviderDto, actor: Actor): Promise<Record<string, unknown>>;
+    updateProvider(id: number, dto: UpdateAiProviderDto, actor: Actor): Promise<Record<string, unknown>>;
+    rotateKey(id: number, dto: RotateKeyDto, actor: Actor): Promise<Record<string, unknown>>;
+    deleteProvider(id: number, actor: Actor): Promise<void>;
+    testConnection(id: number, actor: Actor): Promise<{
+        ok: boolean;
+        latencyMs: number;
+        error?: string;
+    }>;
+    private view;
+    private auditView;
+}
+export { validateBaseUrl };
+
+// apps/api/src/modules/ai/providers/providers.ssrf.ts
+export type DnsLookup = (hostname: string) => Promise<Array<{
+    address: string;
+    family: number;
+}>>;
+export declare function validateBaseUrl(baseUrl: string, lookup?: DnsLookup): Promise<void>;
+
+// apps/api/src/modules/ai/runtime/ai-runtime.module.ts
+export declare class AiRuntimeModule {
+}
+
+// apps/api/src/modules/ai/runtime/ai-runtime.service.ts
+import { Clock } from '../../../common/clock/clock';
+import { DbService } from '../../../db/db.service';
+import { AuditService } from '../../audit/audit.service';
+import { ProvidersService } from '../providers/providers.service';
+import { SuggestionsService } from '../../suggestions/suggestions.service';
+export interface AiSuggestion {
+    id: string;
+    source: 'rule' | 'ai';
+    ruleCode: string;
+    title: string;
+    description: string;
+    expectedPoints: number;
+    confidence: number;
+    fallbackReason?: string;
+}
+export declare const AI_RUNTIME_TIMEOUT_MS = "AI_RUNTIME_TIMEOUT_MS";
+export declare class AiRuntimeService {
+    private readonly db;
+    private readonly providers;
+    private readonly suggestions;
+    private readonly auditService;
+    private readonly clock;
+    private readonly callTimeoutMs;
+    constructor(db: DbService, providers: ProvidersService, suggestions: SuggestionsService, auditService: AuditService, clock: Clock, callTimeoutMs?: number);
+    generateSuggestions(userId: number, now?: Date): Promise<AiSuggestion[]>;
+    private isAiEnabled;
+    private buildPrompt;
+    private callProvider;
+    private parseOutput;
+    private fromRule;
+    private markFallback;
+    private recordRun;
+}
+
+// apps/api/src/modules/ai/runtime/prompt-safety.ts
+/** 清除控制字符与常见提示词注入标记，并限制长度。 */
+export declare function sanitizePromptData(input: string): string;
+/** 脱敏手机号、邮箱与身份证号。 */
+export declare function redactCustomerInfo(text: string): string;
+/** 对提示词做确定性 sha256 哈希。 */
+export declare function hashInput(prompt: string): string;
+
+// apps/api/src/modules/ai/settings/ai-settings.controller.ts
+import { AiSettingsService } from './ai-settings.service';
+export declare class AiSettingsController {
+    private readonly service;
+    constructor(service: AiSettingsService);
+    listModels(): Promise<import("./ai-settings.service").AiModelView[]>;
+    listRoutes(): Promise<import("./ai-settings.service").AiRouteView[]>;
+    updateRoute(feature: string, body: {
+        enabled: boolean;
+    }): Promise<import("./ai-settings.service").AiRouteView>;
+}
+
+// apps/api/src/modules/ai/settings/ai-settings.module.ts
+export declare class AiSettingsModule {
+}
+
+// apps/api/src/modules/ai/settings/ai-settings.service.ts
+import { DbService } from '../../../db/db.service';
+export interface AiModelView {
+    id: string;
+    providerId: string;
+    modelId: string;
+    capability: string;
+    contextWindow: number;
+    isDefault: boolean;
+}
+export interface AiRouteView {
+    feature: string;
+    primaryModelId: string;
+    fallbackModelId: string | null;
+    enabled: boolean;
+}
+export declare class AiSettingsService {
+    private readonly db;
+    constructor(db: DbService);
+    listModels(): Promise<AiModelView[]>;
+    listRoutes(): Promise<AiRouteView[]>;
+    updateRoute(feature: string, enabled: boolean): Promise<AiRouteView>;
+    private routeView;
+}
+
+// apps/api/src/modules/appeals/appeals.controller.ts
+import type { FastifyRequest } from 'fastify';
+import { AppealsService } from './appeals.service';
+type AuthedRequest = FastifyRequest & {
+    user: {
+        id: number;
+    };
+};
+type CreateBody = {
+    type: string;
+    target: Record<string, unknown>;
+    reason: string;
+};
+type HandleBody = {
+    action: 'sustain' | 'reject';
+    result: string;
+};
+type OverrideBody = {
+    result: string;
+};
+type ListQuery = {
+    page: number;
+    pageSize: number;
+    status?: string;
+};
+export declare class AppealsController {
+    private readonly appealsService;
+    constructor(appealsService: AppealsService);
+    create(body: CreateBody, request: AuthedRequest): Promise<import("./appeals.service").AppealView>;
+    list(query: ListQuery, request: AuthedRequest): Promise<{
+        items: import("./appeals.service").AppealView[];
+        page: number;
+        pageSize: number;
+        total: number;
+    }>;
+    handle(id: number, body: HandleBody, request: AuthedRequest): Promise<import("./appeals.service").AppealView>;
+    override(id: number, body: OverrideBody, request: AuthedRequest): Promise<import("./appeals.service").AppealView>;
+}
+export {};
+
+// apps/api/src/modules/appeals/appeals.dto.ts
+import { z } from 'zod';
+export declare const CreateAppealSchema: z.ZodObject<{
+    type: z.ZodEnum<["settlement", "acceptance", "score_adjust", "calculation", "procedure"]>;
+    target: z.ZodRecord<z.ZodString, z.ZodUnknown>;
+    reason: z.ZodString;
+}, "strip", z.ZodTypeAny, {
+    type: "acceptance" | "settlement" | "score_adjust" | "calculation" | "procedure";
+    reason: string;
+    target: Record<string, unknown>;
+}, {
+    type: "acceptance" | "settlement" | "score_adjust" | "calculation" | "procedure";
+    reason: string;
+    target: Record<string, unknown>;
+}>;
+export declare const HandleAppealSchema: z.ZodObject<{
+    action: z.ZodEnum<["sustain", "reject"]>;
+    result: z.ZodString;
+}, "strip", z.ZodTypeAny, {
+    action: "reject" | "sustain";
+    result: string;
+}, {
+    action: "reject" | "sustain";
+    result: string;
+}>;
+export declare const OverrideAppealSchema: z.ZodObject<{
+    result: z.ZodString;
+}, "strip", z.ZodTypeAny, {
+    result: string;
+}, {
+    result: string;
+}>;
+export declare const AppealListQuerySchema: z.ZodObject<{
+    page: z.ZodDefault<z.ZodNumber>;
+    pageSize: z.ZodDefault<z.ZodNumber>;
+    status: z.ZodOptional<z.ZodEnum<["pending", "escalated", "sustained", "rejected", "overridden"]>>;
+}, "strip", z.ZodTypeAny, {
+    page: number;
+    pageSize: number;
+    status?: "pending" | "rejected" | "escalated" | "sustained" | "overridden" | undefined;
+}, {
+    status?: "pending" | "rejected" | "escalated" | "sustained" | "overridden" | undefined;
+    page?: number | undefined;
+    pageSize?: number | undefined;
+}>;
+export declare const AppealIdParamSchema: z.ZodNumber;
+
+// apps/api/src/modules/appeals/appeals.module.ts
+export declare class AppealsModule {
+}
+
+// apps/api/src/modules/appeals/appeals.repository.ts
+import type { Queryable } from '../../db/types';
+import { type ScopeContext } from '../rbac/scope';
+export interface AppealRow {
+    id: number;
+    type: string;
+    applicant_id: number;
+    target: Record<string, unknown>;
+    reason: string | null;
+    status: string;
+    handler_id: number | null;
+    result: string | null;
+    escalated: boolean;
+    created_at: Date;
+    updated_at: Date;
+    decided_at: Date | null;
+}
+export interface AppealListItem extends AppealRow {
+    applicant_name: string;
+}
+export declare class AppealsRepository {
+    findPublishedBatch(q: Queryable, periodId: number): Promise<{
+        id: number;
+        published_at: Date | null;
+    } | null>;
+    findPeriod(q: Queryable, periodId: number): Promise<{
+        id: number;
+        month: string;
+    } | null>;
+    createAppeal(q: Queryable, input: {
+        type: string;
+        applicantId: number;
+        target: unknown;
+        reason: string;
+        now: Date;
+    }): Promise<AppealRow>;
+    findById(q: Queryable, id: number): Promise<AppealRow | null>;
+    updateAppeal(q: Queryable, id: number, status: string, handlerId: number | null, result: string, escalated: boolean, now: Date): Promise<void>;
+    list(q: Queryable, ctx: ScopeContext, filter: {
+        status?: string;
+        page: number;
+        pageSize: number;
+    }): Promise<{
+        items: AppealListItem[];
+        total: number;
+    }>;
+    findRuleParam(q: Queryable, key: string, month: string): Promise<unknown>;
+    findRoleCodes(q: Queryable, userId: number): Promise<string[]>;
+}
+
+// apps/api/src/modules/appeals/appeals.service.ts
+import { Clock } from '../../common/clock/clock';
+import { DbService } from '../../db/db.service';
+import { AuditService } from '../audit/audit.service';
+import { PermissionService } from '../rbac/permission.service';
+import { TasksCrudRepository } from '../tasks/crud/tasks-crud.repository';
+import { AppealsRepository, type AppealRow } from './appeals.repository';
+export interface Actor {
+    id: number;
+}
+export interface AppealView extends Omit<AppealRow, 'status' | 'result' | 'reason' | 'decided_at'> {
+    reason: string;
+    status: string;
+    result: string | null;
+    decided_at: Date | null;
+}
+export declare class AppealsService {
+    private readonly db;
+    private readonly repository;
+    private readonly permissionService;
+    private readonly crudRepository;
+    private readonly auditService;
+    private readonly clock;
+    constructor(db: DbService, repository: AppealsRepository, permissionService: PermissionService, crudRepository: TasksCrudRepository, auditService: AuditService, clock: Clock);
+    create(actor: Actor, dto: {
+        type: string;
+        target: Record<string, unknown>;
+        reason: string;
+    }): Promise<AppealView>;
+    list(actor: Actor, filter: {
+        status?: string;
+        page: number;
+        pageSize: number;
+    }): Promise<{
+        items: AppealView[];
+        page: number;
+        pageSize: number;
+        total: number;
+    }>;
+    handle(actor: Actor, id: number, action: 'sustain' | 'reject', resultText: string): Promise<AppealView>;
+    override(actor: Actor, id: number, resultText: string): Promise<AppealView>;
+    private assertWithinWindow;
+    private toDbStatus;
+    private requireAppeal;
+    private resolveScope;
+}
+
+// apps/api/src/modules/audit/audit.module.ts
+/**
+ * 审计模块：提供审计日志写入服务。
+ * DbModule 为全局模块，无需重复导入。
+ */
+export declare class AuditModule {
+}
+
+// apps/api/src/modules/audit/audit.service.ts
+import { DbService } from '../../db/db.service';
+import type { Queryable } from '../../db/types';
+/** 审计日志写入条目。 */
+export interface AuditEntry {
+    actorId?: number | null;
+    action: string;
+    targetType: string;
+    targetId?: string | null;
+    before?: unknown;
+    after?: unknown;
+    reason?: string | null;
+    result?: string | null;
+    requestId?: string | null;
+}
+/**
+ * 审计服务：在业务事务内写入审计日志。
+ * 敏感字段在写入前脱敏为 '***'。
+ */
+export declare class AuditService {
+    private readonly db;
+    constructor(db: DbService);
+    /**
+     * 写入一条审计日志。
+     * 若传入 q（事务连接），则使用 q.query；否则使用 DbService.query。
+     */
+    write(entry: AuditEntry, q?: Queryable): Promise<void>;
+    /**
+     * 递归脱敏：对象键名（转为小写）命中敏感字段列表时替换为 '***'。
+     */
+    private redact;
+    private stringifyJsonb;
+}
+
+// apps/api/src/modules/auth/auth.controller.ts
+import '@fastify/cookie';
+import '@fastify/jwt';
+import { ArgumentsHost, ExceptionFilter } from '@nestjs/common';
+import type { FastifyReply, FastifyRequest } from 'fastify';
+import { ZodError } from 'zod';
+import { AppError } from '../../common/errors/app-error';
+import { AuthService } from './auth.service';
+import { type ChangePasswordDto, type LoginDto } from './auth.dto';
+import type { SafeUser } from './auth.types';
+type AuthenticatedRequest = FastifyRequest & {
+    user: SafeUser;
+    permissions?: string[];
+    scopes?: string[];
+};
+export declare class AuthHttpExceptionFilter implements ExceptionFilter {
+    catch(error: AppError | ZodError, host: ArgumentsHost): void;
+    private toErrorBody;
+    private mapErrorToStatus;
+}
+export declare class AuthController {
+    private readonly authService;
+    constructor(authService: AuthService);
+    login(request: FastifyRequest, body: LoginDto, reply: FastifyReply): Promise<{
+        user: SafeUser;
+        roles: string[];
+    }>;
+    logout(request: FastifyRequest, reply: FastifyReply): Promise<void>;
+    me(request: AuthenticatedRequest): Promise<{
+        user: SafeUser;
+        roles: string[];
+        permissions: string[];
+        scopes: string[];
+    }>;
+    changePassword(request: AuthenticatedRequest, body: ChangePasswordDto, reply: FastifyReply): Promise<void>;
+    private assertWriteRequest;
+}
+export {};
+
+// apps/api/src/modules/auth/auth.dto.ts
+import { z } from 'zod';
+export declare const LoginDtoSchema: z.ZodObject<{
+    username: z.ZodString;
+    password: z.ZodString;
+    remember: z.ZodDefault<z.ZodOptional<z.ZodBoolean>>;
+}, "strip", z.ZodTypeAny, {
+    username: string;
+    password: string;
+    remember: boolean;
+}, {
+    username: string;
+    password: string;
+    remember?: boolean | undefined;
+}>;
+export type LoginDto = z.infer<typeof LoginDtoSchema>;
+export declare const ChangePasswordDtoSchema: z.ZodObject<{
+    oldPassword: z.ZodString;
+    newPassword: z.ZodString;
+}, "strip", z.ZodTypeAny, {
+    oldPassword: string;
+    newPassword: string;
+}, {
+    oldPassword: string;
+    newPassword: string;
+}>;
+export type ChangePasswordDto = z.infer<typeof ChangePasswordDtoSchema>;
+
+// apps/api/src/modules/auth/auth.module.ts
+import { OnModuleInit } from '@nestjs/common';
+import { HttpAdapterHost } from '@nestjs/core';
+export declare class AuthModule implements OnModuleInit {
+    private readonly adapterHost;
+    constructor(adapterHost: HttpAdapterHost);
+    onModuleInit(): Promise<void>;
+}
+
+// apps/api/src/modules/auth/auth.repository.ts
+import { DbService } from '../../db/db.service';
+import type { AuthUserRow } from './auth.types';
+export declare class AuthRepository {
+    private readonly db;
+    constructor(db: DbService);
+    findByUsername(username: string): Promise<AuthUserRow | null>;
+    findById(id: number): Promise<AuthUserRow | null>;
+    updateFailedLogin(userId: number, count: number, lockedUntil: Date | null): Promise<void>;
+    resetFailedLogin(userId: number): Promise<void>;
+    updatePassword(userId: number, hash: string): Promise<void>;
+    bumpTokenVersion(userId: number): Promise<void>;
+    findActiveRoleCodes(userId: number): Promise<string[]>;
+}
+
+// apps/api/src/modules/auth/auth.service.ts
+import { Clock } from '../../common/clock/clock';
+import { AuthRepository } from './auth.repository';
+import type { SafeUser, TokenPayload } from './auth.types';
+export declare class AuthService {
+    private readonly authRepository;
+    private readonly clock;
+    constructor(authRepository: AuthRepository, clock: Clock);
+    login(username: string, password: string, remember: boolean): Promise<{
+        user: SafeUser;
+        payload: TokenPayload;
+        expiresInSeconds: number;
+        roles: string[];
+    }>;
+    verifyPayload(payload: TokenPayload): Promise<SafeUser>;
+    getActiveRoleCodes(userId: number): Promise<string[]>;
+    changePassword(userId: number, oldPassword: string, newPassword: string): Promise<void>;
+    bumpTokenVersion(userId: number): Promise<void>;
+    private lockedMessage;
+}
+
+// apps/api/src/modules/auth/auth.types.ts
+export interface AuthUserRow {
+    id: number;
+    username: string;
+    display_name: string;
+    password_hash: string;
+    status: string;
+    token_version: number;
+    failed_login_count: number;
+    locked_until: Date | null;
+    must_change_password: boolean;
+}
+export interface SafeUser {
+    id: number;
+    username: string;
+    displayName: string;
+    mustChangePassword: boolean;
+}
+export interface TokenPayload {
+    sub: number;
+    username: string;
+    tv: number;
+}
+
+// apps/api/src/modules/auth/password.ts
+/** 使用 argon2id 对明文密码做哈希。 */
+export declare function hashPassword(plain: string): Promise<string>;
+/** 校验密码；任何解析或校验异常都视为验证失败。 */
+export declare function verifyPassword(hash: string, plain: string): Promise<boolean>;
+/** 密码强度：至少 8 位，且同时包含字母和数字。 */
+export declare function validatePasswordStrength(plain: string): boolean;
+
+// apps/api/src/modules/calendar/calendar.controller.ts
+import '@fastify/multipart';
+import type { FastifyRequest } from 'fastify';
+import type { SafeUser } from '../auth/auth.types';
+import { CalendarService } from './calendar.service';
+import { type GenerateYearDto, type UpdateDayDto } from './calendar.dto';
+type AuthenticatedRequest = FastifyRequest & {
+    user: SafeUser;
+};
+export declare class CalendarController {
+    private readonly calendarService;
+    constructor(calendarService: CalendarService);
+    getMonth(month: string): Promise<import("./calendar.service").CalendarMonthResult>;
+    generate(body: GenerateYearDto, request: AuthenticatedRequest): Promise<{
+        generated: number;
+    }>;
+    update(day: string, body: UpdateDayDto, request: AuthenticatedRequest): Promise<import("./calendar.repository").CalendarDayRecord>;
+    import(request: AuthenticatedRequest): Promise<{
+        imported: number;
+    }>;
+    getLockStatus(month: string): Promise<{
+        month: string;
+        locked: boolean;
+    }>;
+}
+export {};
+
+// apps/api/src/modules/calendar/calendar.dto.ts
+import { z } from 'zod';
+export declare const MonthParamSchema: z.ZodString;
+export declare const DayParamSchema: z.ZodString;
+export declare const GenerateYearSchema: z.ZodObject<{
+    year: z.ZodNumber;
+}, "strip", z.ZodTypeAny, {
+    year: number;
+}, {
+    year: number;
+}>;
+export declare const UpdateDaySchema: z.ZodObject<{
+    kind: z.ZodEnum<["work", "rest", "adjust_work"]>;
+    note: z.ZodOptional<z.ZodString>;
+    confirm: z.ZodOptional<z.ZodBoolean>;
+    reason: z.ZodOptional<z.ZodString>;
+}, "strip", z.ZodTypeAny, {
+    kind: "work" | "rest" | "adjust_work";
+    note?: string | undefined;
+    confirm?: boolean | undefined;
+    reason?: string | undefined;
+}, {
+    kind: "work" | "rest" | "adjust_work";
+    note?: string | undefined;
+    confirm?: boolean | undefined;
+    reason?: string | undefined;
+}>;
+export type MonthParam = z.infer<typeof MonthParamSchema>;
+export type DayParam = z.infer<typeof DayParamSchema>;
+export type GenerateYearDto = z.infer<typeof GenerateYearSchema>;
+export type UpdateDayDto = z.infer<typeof UpdateDaySchema>;
+
+// apps/api/src/modules/calendar/calendar.module.ts
+import { OnModuleInit } from '@nestjs/common';
+import { HttpAdapterHost } from '@nestjs/core';
+export declare class CalendarModule implements OnModuleInit {
+    private readonly adapterHost;
+    constructor(adapterHost: HttpAdapterHost);
+    onModuleInit(): Promise<void>;
+}
+
+// apps/api/src/modules/calendar/calendar.repository.ts
+import type { Queryable } from '../../db/types';
+export type CalendarKind = 'work' | 'rest' | 'adjust_work';
+export interface CalendarDayRecord {
+    day: string;
+    kind: CalendarKind;
+    note: string | null;
+}
+export interface CalendarDayInput {
+    day: string;
+    kind: CalendarKind;
+    note: string | null;
+}
+export declare class CalendarRepository {
+    countByYear(q: Queryable, yearStart: string, yearEnd: string): Promise<number>;
+    upsertDays(q: Queryable, rows: CalendarDayInput[], now: Date): Promise<void>;
+    findByMonth(q: Queryable, monthStart: string, nextMonthStart: string): Promise<CalendarDayRecord[]>;
+    findMaxDay(q: Queryable, monthStart: string, nextMonthStart: string): Promise<string | null>;
+    findDay(q: Queryable, day: string): Promise<CalendarDayRecord | null>;
+    upsertDay(q: Queryable, day: string, kind: CalendarKind, note: string | null, now: Date): Promise<CalendarDayRecord>;
+    findRoleCodesByUser(q: Queryable, userId: number): Promise<string[]>;
+}
+
+// apps/api/src/modules/calendar/calendar.service.ts
+import { Clock } from '../../common/clock';
+import { DbService } from '../../db/db.service';
+import { AuditService } from '../audit/audit.service';
+import { CalendarRepository, type CalendarDayRecord } from './calendar.repository';
+import type { UpdateDayDto } from './calendar.dto';
+export interface Actor {
+    id: number;
+}
+export interface CalendarMonthResult {
+    items: CalendarDayRecord[];
+    page: number;
+    pageSize: number;
+    total: number;
+}
+export declare class CalendarService {
+    private readonly calendarRepository;
+    private readonly auditService;
+    private readonly db;
+    private readonly clock;
+    constructor(calendarRepository: CalendarRepository, auditService: AuditService, db: DbService, clock: Clock);
+    getMonth(month: string): Promise<CalendarMonthResult>;
+    generateYear(year: number, actor: Actor): Promise<{
+        generated: number;
+    }>;
+    updateDay(day: string, dto: UpdateDayDto, actor: Actor): Promise<CalendarDayRecord>;
+    importCsv(fileBuffer: Buffer, actor: Actor): Promise<{
+        imported: number;
+    }>;
+    getLockStatus(month: string): Promise<{
+        month: string;
+        locked: boolean;
+    }>;
+    private isMonthLocked;
+    private formatLocalDate;
+    private monthBounds;
+    private buildYearRows;
+    private daysInMonth;
+    private isLeapYear;
+    private parseCsv;
+    private parseCsvRows;
+    private isValidDateString;
+}
+
+// apps/api/src/modules/content/content-scope.ts
+import type { Queryable } from '../../db/types';
+export type ContentScope = 'self' | 'related' | 'group' | 'team' | 'all';
+export interface ContentScopeContext {
+    userId: number;
+    scope: ContentScope;
+    memberIds: number[];
+    hasPoolView: boolean;
+}
+export interface ScopeClause {
+    sql: string;
+    params: unknown[];
+}
+export interface ContentDemandScopeRow {
+    submitter_id: number;
+    claimer_id: number | null;
+    collaborator_id: number | null;
+}
+export declare const CONTENT_SCOPE_RANK: Record<ContentScope, number>;
+export declare function isContentScope(value: string): value is ContentScope;
+export declare function pickContentScope(scopes: readonly string[]): ContentScope;
+export declare function listGroupMemberIds(q: Queryable, userId: number): Promise<number[]>;
+export declare function listTeamMemberIds(q: Queryable, userId: number): Promise<number[]>;
+export declare function buildContentScopeClause(ctx: ContentScopeContext, paramIndex?: number): ScopeClause;
+export declare function isDemandInContentScope(row: ContentDemandScopeRow, ctx: ContentScopeContext): boolean;
+
+// apps/api/src/modules/content/core/content-core.controller.ts
+import type { FastifyRequest } from 'fastify';
+import { type CreateContentDemandDto, type UpdateContentDemandDto } from './content-core.dto';
+import { ContentCoreService } from './content-core.service';
+type AuthedRequest = FastifyRequest & {
+    user: {
+        id: number;
+    };
+};
+type ListQuery = {
+    page: number;
+    pageSize: number;
+    status?: string;
+    kind?: string;
+    submitter?: number;
+};
+export declare class ContentCoreController {
+    private readonly service;
+    constructor(service: ContentCoreService);
+    create(body: CreateContentDemandDto, request: AuthedRequest): Promise<Record<string, unknown>>;
+    list(query: ListQuery, request: AuthedRequest): Promise<{
+        items: Array<Record<string, unknown>>;
+        page: number;
+        pageSize: number;
+        total: number;
+    }>;
+    get(id: number, request: AuthedRequest): Promise<Record<string, unknown>>;
+    update(id: number, body: UpdateContentDemandDto, request: AuthedRequest): Promise<Record<string, unknown>>;
+    remove(id: number, request: AuthedRequest): Promise<void>;
+    withdraw(id: number, request: AuthedRequest): Promise<Record<string, unknown>>;
+    review(id: number, body: {
+        result: 'approve' | 'reject';
+        reason: string;
+    }, request: AuthedRequest): Promise<Record<string, unknown>>;
+}
+export {};
+
+// apps/api/src/modules/content/core/content-core.dto.ts
+import { z } from 'zod';
+export declare const ContentKindSchema: z.ZodEnum<["ARTICLE", "VIDEO", "TUTORIAL", "CASE_STUDY", "WHITEPAPER", "OTHER"]>;
+export declare const CreateContentDemandSchema: z.ZodObject<{
+    title: z.ZodString;
+    audience: z.ZodString;
+    expectedAt: z.ZodString;
+    kind: z.ZodEnum<["ARTICLE", "VIDEO", "TUTORIAL", "CASE_STUDY", "WHITEPAPER", "OTHER"]>;
+    refs: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
+    format: z.ZodString;
+}, "strip", z.ZodTypeAny, {
+    kind: "ARTICLE" | "VIDEO" | "TUTORIAL" | "CASE_STUDY" | "WHITEPAPER" | "OTHER";
+    title: string;
+    expectedAt: string;
+    audience: string;
+    refs: string[];
+    format: string;
+}, {
+    kind: "ARTICLE" | "VIDEO" | "TUTORIAL" | "CASE_STUDY" | "WHITEPAPER" | "OTHER";
+    title: string;
+    expectedAt: string;
+    audience: string;
+    format: string;
+    refs?: string[] | undefined;
+}>;
+export declare const UpdateContentDemandSchema: z.ZodEffects<z.ZodObject<{
+    title: z.ZodOptional<z.ZodString>;
+    audience: z.ZodOptional<z.ZodString>;
+    expectedAt: z.ZodOptional<z.ZodString>;
+    kind: z.ZodOptional<z.ZodEnum<["ARTICLE", "VIDEO", "TUTORIAL", "CASE_STUDY", "WHITEPAPER", "OTHER"]>>;
+    refs: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
+    format: z.ZodOptional<z.ZodString>;
+}, "strip", z.ZodTypeAny, {
+    kind?: "ARTICLE" | "VIDEO" | "TUTORIAL" | "CASE_STUDY" | "WHITEPAPER" | "OTHER" | undefined;
+    title?: string | undefined;
+    expectedAt?: string | undefined;
+    audience?: string | undefined;
+    refs?: string[] | undefined;
+    format?: string | undefined;
+}, {
+    kind?: "ARTICLE" | "VIDEO" | "TUTORIAL" | "CASE_STUDY" | "WHITEPAPER" | "OTHER" | undefined;
+    title?: string | undefined;
+    expectedAt?: string | undefined;
+    audience?: string | undefined;
+    refs?: string[] | undefined;
+    format?: string | undefined;
+}>, {
+    kind?: "ARTICLE" | "VIDEO" | "TUTORIAL" | "CASE_STUDY" | "WHITEPAPER" | "OTHER" | undefined;
+    title?: string | undefined;
+    expectedAt?: string | undefined;
+    audience?: string | undefined;
+    refs?: string[] | undefined;
+    format?: string | undefined;
+}, {
+    kind?: "ARTICLE" | "VIDEO" | "TUTORIAL" | "CASE_STUDY" | "WHITEPAPER" | "OTHER" | undefined;
+    title?: string | undefined;
+    expectedAt?: string | undefined;
+    audience?: string | undefined;
+    refs?: string[] | undefined;
+    format?: string | undefined;
+}>;
+export declare const ReviewContentDemandSchema: z.ZodObject<{
+    result: z.ZodEnum<["approve", "reject"]>;
+    reason: z.ZodString;
+}, "strip", z.ZodTypeAny, {
+    reason: string;
+    result: "reject" | "approve";
+}, {
+    reason: string;
+    result: "reject" | "approve";
+}>;
+export declare const ContentListQuerySchema: z.ZodObject<{
+    page: z.ZodDefault<z.ZodNumber>;
+    pageSize: z.ZodDefault<z.ZodNumber>;
+    status: z.ZodOptional<z.ZodEnum<["draft", "submitted", "pooled", "rejected", "withdrawn"]>>;
+    kind: z.ZodOptional<z.ZodEnum<["ARTICLE", "VIDEO", "TUTORIAL", "CASE_STUDY", "WHITEPAPER", "OTHER"]>>;
+    submitter: z.ZodOptional<z.ZodNumber>;
+}, "strip", z.ZodTypeAny, {
+    page: number;
+    pageSize: number;
+    status?: "draft" | "rejected" | "submitted" | "pooled" | "withdrawn" | undefined;
+    kind?: "ARTICLE" | "VIDEO" | "TUTORIAL" | "CASE_STUDY" | "WHITEPAPER" | "OTHER" | undefined;
+    submitter?: number | undefined;
+}, {
+    status?: "draft" | "rejected" | "submitted" | "pooled" | "withdrawn" | undefined;
+    kind?: "ARTICLE" | "VIDEO" | "TUTORIAL" | "CASE_STUDY" | "WHITEPAPER" | "OTHER" | undefined;
+    page?: number | undefined;
+    pageSize?: number | undefined;
+    submitter?: number | undefined;
+}>;
+export declare const ContentIdParamSchema: z.ZodNumber;
+export type CreateContentDemandDto = z.infer<typeof CreateContentDemandSchema>;
+export type UpdateContentDemandDto = z.infer<typeof UpdateContentDemandSchema>;
+
+// apps/api/src/modules/content/core/content-core.module.ts
+export declare class ContentCoreModule {
+}
+
+// apps/api/src/modules/content/core/content-core.repository.ts
+import type { Queryable } from '../../../db/types';
+import { type ContentScopeContext } from '../content-scope';
+export interface ContentDemandRow {
+    id: number;
+    demand_no: string;
+    title: string;
+    audience: string | null;
+    expected_at: string | null;
+    kind: string;
+    refs: string | null;
+    format: string | null;
+    submitter_id: number;
+    status: string;
+    reviewer_id: number | null;
+    claimer_id: number | null;
+    collaborator_id: number | null;
+    task_id: number | null;
+    review_result: string | null;
+    review_reason: string | null;
+    version: number;
+    created_at: Date;
+    updated_at: Date;
+}
+export interface ContentEventRow {
+    id: number;
+    demand_id: number;
+    from_status: string | null;
+    to_status: string;
+    actor_id: number;
+    comment: string | null;
+    created_at: Date;
+}
+export declare class ContentCoreRepository {
+    create(q: Queryable, input: {
+        demandNo: string;
+        title: string;
+        audience: string;
+        expectedAt: string;
+        kind: string;
+        refs: string;
+        format: string;
+        submitterId: number;
+        now: Date;
+    }): Promise<ContentDemandRow | null>;
+    findById(q: Queryable, id: number): Promise<ContentDemandRow | null>;
+    findByIdVisible(q: Queryable, id: number, ctx: ContentScopeContext, opts?: {
+        allowSubmittedReview?: boolean;
+        allowPoolView?: boolean;
+    }): Promise<ContentDemandRow | null>;
+    list(q: Queryable, ctx: ContentScopeContext, filter: {
+        page: number;
+        pageSize: number;
+        status?: string;
+        kind?: string;
+        submitter?: number;
+        allowSubmittedReview?: boolean;
+    }): Promise<{
+        items: ContentDemandRow[];
+        total: number;
+    }>;
+    update(q: Queryable, id: number, data: {
+        title?: string;
+        audience?: string;
+        expectedAt?: string;
+        kind?: string;
+        refs?: string;
+        format?: string;
+    }, now: Date): Promise<ContentDemandRow | null>;
+    updateStatus(q: Queryable, id: number, input: {
+        status: string;
+        reviewerId: number | null;
+        reviewResult: string | null;
+        reviewReason: string | null;
+        now: Date;
+    }): Promise<ContentDemandRow | null>;
+    insertEvent(q: Queryable, input: {
+        demandId: number;
+        fromStatus: string | null;
+        toStatus: string;
+        actorId: number;
+        comment: string | null;
+        now: Date;
+    }): Promise<ContentEventRow>;
+    listEvents(q: Queryable, demandId: number): Promise<ContentEventRow[]>;
+    remove(q: Queryable, id: number): Promise<void>;
+}
+
+// apps/api/src/modules/content/core/content-core.service.ts
+import { Clock } from '../../../common/clock/clock';
+import { DbService } from '../../../db/db.service';
+import { AuditService } from '../../audit/audit.service';
+import { NotificationService } from '../../notifications/notification.service';
+import { PermissionService } from '../../rbac/permission.service';
+import { type CreateContentDemandDto, type UpdateContentDemandDto } from './content-core.dto';
+import { ContentCoreRepository } from './content-core.repository';
+export interface Actor {
+    id: number;
+}
+export declare class ContentCoreService {
+    private readonly db;
+    private readonly repository;
+    private readonly permissionService;
+    private readonly auditService;
+    private readonly notificationService;
+    private readonly clock;
+    constructor(db: DbService, repository: ContentCoreRepository, permissionService: PermissionService, auditService: AuditService, notificationService: NotificationService, clock: Clock);
+    create(actor: Actor, dto: CreateContentDemandDto): Promise<Record<string, unknown>>;
+    list(actor: Actor, filter: {
+        page: number;
+        pageSize: number;
+        status?: string;
+        kind?: string;
+        submitter?: number;
+    }): Promise<{
+        items: Array<Record<string, unknown>>;
+        page: number;
+        pageSize: number;
+        total: number;
+    }>;
+    get(actor: Actor, id: number): Promise<Record<string, unknown>>;
+    update(actor: Actor, id: number, dto: UpdateContentDemandDto): Promise<Record<string, unknown>>;
+    withdraw(actor: Actor, id: number): Promise<Record<string, unknown>>;
+    review(actor: Actor, id: number, input: {
+        result: 'approve' | 'reject';
+        reason: string;
+    }): Promise<Record<string, unknown>>;
+    remove(actor: Actor, id: number): Promise<void>;
+    private requireVisible;
+    private assertEditable;
+    private view;
+    private resolveContentAccess;
+}
+
+// apps/api/src/modules/content/flow/content-flow.controller.ts
+import type { FastifyRequest } from 'fastify';
+import { ContentFlowService } from './content-flow.service';
+type AuthedRequest = FastifyRequest & {
+    user: {
+        id: number;
+    };
+};
+export declare class ContentFlowController {
+    private readonly service;
+    constructor(service: ContentFlowService);
+    overdueReview(request: AuthedRequest): Promise<Record<string, unknown>[]>;
+    overdueUpgrade(request: AuthedRequest): Promise<Record<string, unknown>[]>;
+    claim(id: number, request: AuthedRequest): Promise<Record<string, unknown>>;
+    assign(id: number, body: {
+        assigneeId: number;
+    }, request: AuthedRequest): Promise<Record<string, unknown>>;
+    start(id: number, request: AuthedRequest): Promise<Record<string, unknown>>;
+    submit(id: number, body: {
+        evidence?: string;
+    }, request: AuthedRequest): Promise<Record<string, unknown>>;
+    publish(id: number, request: AuthedRequest): Promise<Record<string, unknown>>;
+    confirm(id: number, request: AuthedRequest): Promise<Record<string, unknown>>;
+}
+export {};
+
+// apps/api/src/modules/content/flow/content-flow.module.ts
+export declare class ContentFlowModule {
+}
+
+// apps/api/src/modules/content/flow/content-flow.repository.ts
+import type { Queryable } from '../../../db/types';
+import { type ContentScopeContext } from '../content-scope';
+export interface FlowDemandRow {
+    id: number;
+    demand_no: string;
+    title: string;
+    audience: string | null;
+    expected_at: string | null;
+    kind: string;
+    refs: string | null;
+    format: string | null;
+    submitter_id: number;
+    status: string;
+    reviewer_id: number | null;
+    claimer_id: number | null;
+    task_id: number | null;
+    collaborator_id: number | null;
+    collaborator_share: number | null;
+    updated_at: Date;
+    created_at: Date;
+}
+export interface FlowTaskRow {
+    id: number;
+    task_no: string;
+    owner_id: number;
+    fixed_points: number;
+    status: string;
+}
+export declare class ContentFlowRepository {
+    findById(q: Queryable, id: number): Promise<FlowDemandRow | null>;
+    findByIdVisible(q: Queryable, id: number, ctx: ContentScopeContext): Promise<FlowDemandRow | null>;
+    findByIdForQueueAction(q: Queryable, id: number, ctx: ContentScopeContext): Promise<FlowDemandRow | null>;
+    claim(q: Queryable, id: number, claimerId: number, now: Date): Promise<FlowDemandRow | null>;
+    assign(q: Queryable, id: number, assigneeId: number, now: Date): Promise<FlowDemandRow | null>;
+    updateStatus(q: Queryable, id: number, from: string, to: string, now: Date): Promise<FlowDemandRow | null>;
+    insertTask(q: Queryable, input: {
+        taskNo: string;
+        title: string;
+        ownerId: number;
+        workTypeCode: string;
+        snapshot: string;
+        fixedPoints: number;
+        startDate: string;
+        dueDate: string;
+        planDays: number;
+        demandId: number;
+        createdBy: number;
+        periodId: number;
+        now: Date;
+    }): Promise<FlowTaskRow>;
+    linkTask(q: Queryable, id: number, taskId: number, now: Date): Promise<void>;
+    countAccepted(q: Queryable, demandId: number): Promise<{
+        total: number;
+        accepted: number;
+    }>;
+    listOverdue(q: Queryable, ctx: ContentScopeContext, cutoff: Date): Promise<FlowDemandRow[]>;
+    findPeriod(q: Queryable, month: string): Promise<{
+        id: number;
+        month: string;
+    } | null>;
+    insertEvent(q: Queryable, input: {
+        demandId: number;
+        fromStatus: string | null;
+        toStatus: string;
+        actorId: number;
+        comment: string | null;
+        now: Date;
+    }): Promise<void>;
+    findRoleCodes(q: Queryable, userId: number): Promise<string[]>;
+}
+
+// apps/api/src/modules/content/flow/content-flow.service.ts
+import { Clock } from '../../../common/clock/clock';
+import { DbService } from '../../../db/db.service';
+import { AuditService } from '../../audit/audit.service';
+import { PermissionService } from '../../rbac/permission.service';
+import { ContentFlowRepository } from './content-flow.repository';
+export interface Actor {
+    id: number;
+}
+export declare class ContentFlowService {
+    private readonly db;
+    private readonly repository;
+    private readonly permissionService;
+    private readonly auditService;
+    private readonly clock;
+    constructor(db: DbService, repository: ContentFlowRepository, permissionService: PermissionService, auditService: AuditService, clock: Clock);
+    claim(actor: Actor, demandId: number): Promise<Record<string, unknown>>;
+    assign(actor: Actor, demandId: number, assigneeId: number): Promise<Record<string, unknown>>;
+    start(actor: Actor, demandId: number): Promise<Record<string, unknown>>;
+    submitForReview(actor: Actor, demandId: number, evidence?: string): Promise<Record<string, unknown>>;
+    publish(actor: Actor, demandId: number): Promise<Record<string, unknown>>;
+    confirm(actor: Actor, demandId: number): Promise<Record<string, unknown>>;
+    overdueForReview(actor: Actor, now?: Date): Promise<Array<Record<string, unknown>>>;
+    overdueForUpgrade(actor: Actor, now?: Date): Promise<Array<Record<string, unknown>>>;
+    private cutoff;
+    private createTasks;
+    private classifyClaimFailure;
+    private requireDemand;
+    private assertClaimer;
+    private view;
+    private resolveContentScope;
+}
+
+// apps/api/src/modules/cycle-change/cycle-change.controller.ts
+import type { FastifyRequest } from 'fastify';
+import { CycleChangeService } from './cycle-change.service';
+type AuthedRequest = FastifyRequest & {
+    user: {
+        id: number;
+    };
+};
+type CreateBody = {
+    taskId: number;
+    reason: string;
+    newStartDate: string;
+    newDueDate: string;
+    newPlanDays: number;
+    newMonthAlloc?: Array<{
+        month: string;
+        planDays: number;
+    }>;
+};
+type DecisionBody = {
+    decision: 'approve' | 'reject';
+    comment?: string;
+};
+type ListQuery = {
+    page: number;
+    pageSize: number;
+    status?: string;
+    taskId?: number;
+};
+export declare class CycleChangeController {
+    private readonly cycleChangeService;
+    constructor(cycleChangeService: CycleChangeService);
+    create(body: CreateBody, request: AuthedRequest): Promise<import("./cycle-change.repository").CycleRequestRow>;
+    list(query: ListQuery, request: AuthedRequest): Promise<{
+        items: import("./cycle-change.repository").CycleRequestRow[];
+        page: number;
+        pageSize: number;
+        total: number;
+    }>;
+    get(id: number, request: AuthedRequest): Promise<import("./cycle-change.repository").CycleRequestRow>;
+    approve(id: number, body: DecisionBody, request: AuthedRequest): Promise<import("./cycle-change.repository").CycleRequestRow>;
+    reject(id: number, body: DecisionBody, request: AuthedRequest): Promise<import("./cycle-change.repository").CycleRequestRow>;
+    directAdjust(body: CreateBody, request: AuthedRequest): Promise<import("./cycle-change.repository").CycleTaskRow>;
+}
+export {};
+
+// apps/api/src/modules/cycle-change/cycle-change.dto.ts
+import { z } from 'zod';
+export declare const CreateCycleChangeSchema: z.ZodObject<{
+    taskId: z.ZodNumber;
+    reason: z.ZodString;
+    newStartDate: z.ZodString;
+    newDueDate: z.ZodString;
+    newPlanDays: z.ZodNumber;
+    newMonthAlloc: z.ZodOptional<z.ZodArray<z.ZodObject<{
+        month: z.ZodString;
+        planDays: z.ZodNumber;
+    }, "strip", z.ZodTypeAny, {
+        month: string;
+        planDays: number;
+    }, {
+        month: string;
+        planDays: number;
+    }>, "many">>;
+}, "strip", z.ZodTypeAny, {
+    reason: string;
+    taskId: number;
+    newStartDate: string;
+    newDueDate: string;
+    newPlanDays: number;
+    newMonthAlloc?: {
+        month: string;
+        planDays: number;
+    }[] | undefined;
+}, {
+    reason: string;
+    taskId: number;
+    newStartDate: string;
+    newDueDate: string;
+    newPlanDays: number;
+    newMonthAlloc?: {
+        month: string;
+        planDays: number;
+    }[] | undefined;
+}>;
+export declare const DecisionSchema: z.ZodObject<{
+    decision: z.ZodEnum<["approve", "reject"]>;
+    comment: z.ZodOptional<z.ZodString>;
+}, "strip", z.ZodTypeAny, {
+    decision: "reject" | "approve";
+    comment?: string | undefined;
+}, {
+    decision: "reject" | "approve";
+    comment?: string | undefined;
+}>;
+export declare const DirectAdjustSchema: z.ZodObject<{
+    taskId: z.ZodNumber;
+    reason: z.ZodString;
+    newStartDate: z.ZodString;
+    newDueDate: z.ZodString;
+    newPlanDays: z.ZodNumber;
+    newMonthAlloc: z.ZodOptional<z.ZodArray<z.ZodObject<{
+        month: z.ZodString;
+        planDays: z.ZodNumber;
+    }, "strip", z.ZodTypeAny, {
+        month: string;
+        planDays: number;
+    }, {
+        month: string;
+        planDays: number;
+    }>, "many">>;
+}, "strip", z.ZodTypeAny, {
+    reason: string;
+    taskId: number;
+    newStartDate: string;
+    newDueDate: string;
+    newPlanDays: number;
+    newMonthAlloc?: {
+        month: string;
+        planDays: number;
+    }[] | undefined;
+}, {
+    reason: string;
+    taskId: number;
+    newStartDate: string;
+    newDueDate: string;
+    newPlanDays: number;
+    newMonthAlloc?: {
+        month: string;
+        planDays: number;
+    }[] | undefined;
+}>;
+export declare const CycleListQuerySchema: z.ZodObject<{
+    page: z.ZodDefault<z.ZodNumber>;
+    pageSize: z.ZodDefault<z.ZodNumber>;
+    status: z.ZodOptional<z.ZodEnum<["pending", "approved", "rejected"]>>;
+    taskId: z.ZodOptional<z.ZodNumber>;
+}, "strip", z.ZodTypeAny, {
+    page: number;
+    pageSize: number;
+    status?: "pending" | "rejected" | "approved" | undefined;
+    taskId?: number | undefined;
+}, {
+    status?: "pending" | "rejected" | "approved" | undefined;
+    page?: number | undefined;
+    pageSize?: number | undefined;
+    taskId?: number | undefined;
+}>;
+export declare const CycleIdParamSchema: z.ZodNumber;
+
+// apps/api/src/modules/cycle-change/cycle-change.module.ts
+export declare class CycleChangeModule {
+}
+
+// apps/api/src/modules/cycle-change/cycle-change.repository.ts
+import type { Queryable } from '../../db/types';
+import { type ScopeContext } from '../rbac/scope';
+export interface CycleTaskRow {
+    id: number;
+    owner_id: number;
+    status: string;
+    start_date: string;
+    due_date: string;
+    plan_days: number;
+    is_cross_month: boolean;
+    period_id: number;
+    fixed_points: number;
+}
+export interface CycleRequestRow {
+    id: number;
+    task_id: number;
+    applicant_id: number;
+    approver_id: number | null;
+    reason: string;
+    status: 'pending' | 'approved' | 'rejected';
+    count_no: number;
+    before: {
+        startDate: string;
+        dueDate: string;
+        planDays: number;
+    };
+    after: {
+        startDate: string;
+        dueDate: string;
+        planDays: number;
+        monthAlloc?: Array<{
+            month: string;
+            planDays: number;
+        }>;
+    };
+    decided_at: Date | null;
+    created_at: Date;
+}
+export interface MonthAllocRow {
+    month: string;
+    plan_days: number;
+    prepaid_points: number;
+}
+export declare class CycleChangeRepository {
+    findTaskForUpdate(q: Queryable, taskId: number): Promise<CycleTaskRow | null>;
+    findTask(q: Queryable, taskId: number): Promise<CycleTaskRow | null>;
+    countRequests(q: Queryable, taskId: number): Promise<number>;
+    countPending(q: Queryable, taskId: number): Promise<number>;
+    insertRequest(q: Queryable, input: {
+        taskId: number;
+        applicantId: number;
+        approverId: number | null;
+        before: unknown;
+        after: unknown;
+        reason: string;
+        countNo: number;
+        now: Date;
+    }): Promise<CycleRequestRow>;
+    findRequest(q: Queryable, id: number): Promise<CycleRequestRow | null>;
+    lockRequest(q: Queryable, id: number): Promise<CycleRequestRow | null>;
+    updateRequestStatus(q: Queryable, id: number, status: 'approved' | 'rejected', approverId: number | null, now: Date): Promise<void>;
+    insertChangeLog(q: Queryable, input: {
+        taskId: number;
+        actorId: number;
+        before: unknown;
+        after: unknown;
+        reason: string;
+        now: Date;
+    }): Promise<void>;
+    updateTaskDates(q: Queryable, taskId: number, startDate: string, dueDate: string, planDays: number, now: Date): Promise<void>;
+    replaceMonthAlloc(q: Queryable, taskId: number, allocs: Array<{
+        month: string;
+        planDays: number;
+        prepaidPoints: number;
+    }>): Promise<void>;
+    findMonthAlloc(q: Queryable, taskId: number): Promise<MonthAllocRow[]>;
+    findRoleCodes(q: Queryable, userId: number): Promise<string[]>;
+    findApprover(q: Queryable, roleCode: string, excludeUserId: number): Promise<number | null>;
+    listRequests(q: Queryable, ctx: ScopeContext, filter: {
+        page: number;
+        pageSize: number;
+        status?: string;
+        taskId?: number;
+    }): Promise<{
+        items: CycleRequestRow[];
+        total: number;
+    }>;
+    findRequestScoped(q: Queryable, id: number, ctx: ScopeContext): Promise<CycleRequestRow | null>;
+    pendingOverdue(q: Queryable, before: Date): Promise<CycleRequestRow[]>;
+}
+
+// apps/api/src/modules/cycle-change/cycle-change.service.ts
+import { Clock } from '../../common/clock/clock';
+import { DbService } from '../../db/db.service';
+import { AuditService } from '../audit/audit.service';
+import { PermissionService } from '../rbac/permission.service';
+import { TasksCrudRepository } from '../tasks/crud/tasks-crud.repository';
+import { CycleChangeRepository, type CycleRequestRow, type CycleTaskRow } from './cycle-change.repository';
+export interface Actor {
+    id: number;
+}
+export declare class CycleChangeService {
+    private readonly db;
+    private readonly repository;
+    private readonly permissionService;
+    private readonly crudRepository;
+    private readonly auditService;
+    private readonly clock;
+    constructor(db: DbService, repository: CycleChangeRepository, permissionService: PermissionService, crudRepository: TasksCrudRepository, auditService: AuditService, clock: Clock);
+    createRequest(actor: Actor, dto: {
+        taskId: number;
+        reason: string;
+        newStartDate: string;
+        newDueDate: string;
+        newPlanDays: number;
+        newMonthAlloc?: Array<{
+            month: string;
+            planDays: number;
+        }>;
+    }): Promise<CycleRequestRow>;
+    approve(actor: Actor, requestId: number, comment?: string): Promise<CycleRequestRow>;
+    reject(actor: Actor, requestId: number, comment: string): Promise<CycleRequestRow>;
+    private decide;
+    directAdjust(actor: Actor, dto: {
+        taskId: number;
+        reason: string;
+        newStartDate: string;
+        newDueDate: string;
+        newPlanDays: number;
+        newMonthAlloc?: Array<{
+            month: string;
+            planDays: number;
+        }>;
+    }): Promise<CycleTaskRow>;
+    listRequests(actor: Actor, filter: {
+        page: number;
+        pageSize: number;
+        status?: string;
+        taskId?: number;
+    }): Promise<{
+        items: CycleRequestRow[];
+        page: number;
+        pageSize: number;
+        total: number;
+    }>;
+    getRequest(actor: Actor, id: number): Promise<CycleRequestRow>;
+    pendingOverdue(now: Date): Promise<CycleRequestRow[]>;
+    /** 向前推算 N 个工作日（只跳周末；节假日由日历服务在 job 层处理）。 */
+    private subtractWorkdays;
+    private requireTaskForUpdate;
+    private resolveScope;
+}
+
+// apps/api/src/modules/dashboard/dashboard.controller.ts
+import type { FastifyRequest } from 'fastify';
+import { DashboardService } from './dashboard.service';
+type AuthedRequest = FastifyRequest & {
+    user: {
+        id: number;
+    };
+};
+type MetricsQuery = {
+    month?: string;
+};
+type MonthQuery = {
+    month: string;
+};
+type TasksQuery = {
+    month: string;
+    page: number;
+    pageSize: number;
+    sort?: string;
+};
+export declare class DashboardController {
+    private readonly dashboardService;
+    constructor(dashboardService: DashboardService);
+    metrics(query: MetricsQuery, request: AuthedRequest): Promise<import("./dashboard.types").DashboardMetrics>;
+    tasks(query: TasksQuery, request: AuthedRequest): Promise<{
+        items: import("./dashboard.types").TaskSummary[];
+        page: number;
+        pageSize: number;
+        total: number;
+    }>;
+    teamLoad(query: MonthQuery, request: AuthedRequest): Promise<import("./dashboard.types").TeamLoadRow[]>;
+}
+export {};
+
+// apps/api/src/modules/dashboard/dashboard.dto.ts
+import { z } from 'zod';
+export declare const DashboardMonthQuerySchema: z.ZodObject<{
+    month: z.ZodString;
+}, "strip", z.ZodTypeAny, {
+    month: string;
+}, {
+    month: string;
+}>;
+export declare const DashboardMetricsQuerySchema: z.ZodObject<{
+    month: z.ZodOptional<z.ZodString>;
+}, "strip", z.ZodTypeAny, {
+    month?: string | undefined;
+}, {
+    month?: string | undefined;
+}>;
+export declare const DashboardTasksQuerySchema: z.ZodObject<{
+    month: z.ZodString;
+    page: z.ZodDefault<z.ZodNumber>;
+    pageSize: z.ZodDefault<z.ZodNumber>;
+    sort: z.ZodOptional<z.ZodEnum<["due_date", "-due_date", "priority", "-priority", "created_at", "-created_at"]>>;
+}, "strip", z.ZodTypeAny, {
+    page: number;
+    pageSize: number;
+    month: string;
+    sort?: "priority" | "due_date" | "created_at" | "-due_date" | "-priority" | "-created_at" | undefined;
+}, {
+    month: string;
+    sort?: "priority" | "due_date" | "created_at" | "-due_date" | "-priority" | "-created_at" | undefined;
+    page?: number | undefined;
+    pageSize?: number | undefined;
+}>;
+
+// apps/api/src/modules/dashboard/dashboard.module.ts
+export declare class DashboardModule {
+}
+
+// apps/api/src/modules/dashboard/dashboard.repository.ts
+import type { Queryable } from '../../db/types';
+import { type ScopeContext } from '../rbac/scope';
+import type { TaskSummary, TeamLoadRow } from './dashboard.types';
+export declare class DashboardRepository {
+    findRoleCodes(q: Queryable, userId: number): Promise<string[]>;
+    findPeriodId(q: Queryable, month: string): Promise<number | null>;
+    countTasks(q: Queryable, ctx: ScopeContext, periodId: number): Promise<{
+        total: number;
+        accepted: number;
+        pending: number;
+    }>;
+    listTasks(q: Queryable, ctx: ScopeContext, input: {
+        periodId: number;
+        today: string;
+        page: number;
+        pageSize: number;
+        sort?: string;
+    }): Promise<{
+        items: TaskSummary[];
+        total: number;
+    }>;
+    private orderBy;
+    listVisibleUsers(q: Queryable, ctx: ScopeContext): Promise<Array<{
+        id: number;
+    }>>;
+    teamLoad(q: Queryable, ctx: ScopeContext, input: {
+        periodId: number;
+        month: string;
+        today: string;
+    }): Promise<Array<Omit<TeamLoadRow, 'capacity' | 'load_rate'>>>;
+    countWorkdays(q: Queryable, month: string): Promise<number>;
+    salesSupportCounts(q: Queryable, userId: number): Promise<{
+        total: number;
+        pending: number;
+    }>;
+    salesContentCounts(q: Queryable, userId: number): Promise<{
+        total: number;
+        pending: number;
+    }>;
+}
+
+// apps/api/src/modules/dashboard/dashboard.service.ts
+import { Clock } from '../../common/clock/clock';
+import { DbService } from '../../db/db.service';
+import { PointsService } from '../points/points.service';
+import { PermissionService } from '../rbac/permission.service';
+import { TasksCrudRepository } from '../tasks/crud/tasks-crud.repository';
+import { DashboardRepository } from './dashboard.repository';
+import type { DashboardMetrics, TaskSummary, TeamLoadRow } from './dashboard.types';
+export interface Actor {
+    id: number;
+}
+export declare class DashboardService {
+    private readonly db;
+    private readonly repository;
+    private readonly pointsService;
+    private readonly permissionService;
+    private readonly crudRepository;
+    private readonly clock;
+    constructor(db: DbService, repository: DashboardRepository, pointsService: PointsService, permissionService: PermissionService, crudRepository: TasksCrudRepository, clock: Clock);
+    metrics(actor: Actor, month?: string): Promise<DashboardMetrics>;
+    tasks(actor: Actor, input: {
+        month: string;
+        page: number;
+        pageSize: number;
+        sort?: string;
+    }): Promise<{
+        items: TaskSummary[];
+        page: number;
+        pageSize: number;
+        total: number;
+    }>;
+    teamLoad(actor: Actor, month: string): Promise<TeamLoadRow[]>;
+    private roleOf;
+    private sumPoints;
+    private requirePeriod;
+    private resolveScope;
+}
+
+// apps/api/src/modules/dashboard/dashboard.types.ts
+export type DashboardRole = 'engineer' | 'group_leader' | 'manager' | 'boss' | 'sales_ops';
+export interface MetricCard {
+    [key: string]: number | string;
+}
+export interface DashboardMetrics {
+    role: DashboardRole;
+    cards: MetricCard;
+}
+export interface TaskSummary {
+    id: number;
+    task_no: string;
+    title: string;
+    status: string;
+    priority: string;
+    due_date: string;
+    owner_id: number;
+    owner_name: string;
+    progress: number;
+    category: string;
+}
+export interface TeamLoadRow {
+    user_id: number;
+    user_name: string;
+    org_unit: string;
+    capacity: number;
+    planned_days: number;
+    load_rate: number;
+    wip_count: number;
+    overdue_count: number;
+}
+
+// apps/api/src/modules/evidence/evidence.controller.ts
+import type { FastifyRequest } from 'fastify';
+import { type EvidenceBody } from './evidence.dto';
+import { EvidenceService } from './evidence.service';
+type AuthedRequest = FastifyRequest & {
+    user: {
+        id: number;
+    };
+};
+export declare class EvidenceController {
+    private readonly evidenceService;
+    constructor(evidenceService: EvidenceService);
+    submit(taskId: number, body: EvidenceBody, request: AuthedRequest): Promise<import("./evidence.repository").EvidenceRow>;
+    update(taskId: number, version: number, body: EvidenceBody, request: AuthedRequest): Promise<import("./evidence.repository").EvidenceRow>;
+    list(taskId: number, request: AuthedRequest): Promise<{
+        items: import("./evidence.repository").EvidenceRow[];
+    }>;
+    getVersion(taskId: number, version: number, request: AuthedRequest): Promise<import("./evidence.repository").EvidenceRow>;
+}
+export {};
+
+// apps/api/src/modules/evidence/evidence.dto.ts
+import { z } from 'zod';
+export declare const EvidenceBodySchema: z.ZodObject<{
+    text: z.ZodString;
+    links: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
+    attachmentIds: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
+}, "strip", z.ZodTypeAny, {
+    text: string;
+    links?: string[] | undefined;
+    attachmentIds?: string[] | undefined;
+}, {
+    text: string;
+    links?: string[] | undefined;
+    attachmentIds?: string[] | undefined;
+}>;
+export type EvidenceBody = z.infer<typeof EvidenceBodySchema>;
+export declare const EvidenceTaskIdParamSchema: z.ZodNumber;
+export declare const EvidenceVersionParamSchema: z.ZodNumber;
+
+// apps/api/src/modules/evidence/evidence.module.ts
+export declare class EvidenceModule {
+}
+
+// apps/api/src/modules/evidence/evidence.repository.ts
+import type { Queryable } from '../../db/types';
+import { type ScopeContext } from '../rbac/scope';
+export interface EvidenceTaskRow {
+    id: number;
+    owner_id: number;
+    category: string;
+    source_type: string | null;
+    status: string;
+    period_month: string;
+}
+export interface EvidenceRow {
+    id: number;
+    task_id: number;
+    version: number;
+    text: string;
+    links: string[];
+    attachment_ids: string[];
+    submitted_at: Date;
+    is_late: boolean;
+}
+export declare class EvidenceRepository {
+    findTask(q: Queryable, taskId: number): Promise<EvidenceTaskRow | null>;
+    findTaskInScope(q: Queryable, taskId: number, ctx: ScopeContext): Promise<EvidenceTaskRow | null>;
+    lockTask(q: Queryable, taskId: number): Promise<void>;
+    nextVersion(q: Queryable, taskId: number): Promise<number>;
+    insertEvidence(q: Queryable, input: {
+        taskId: number;
+        version: number;
+        text: string;
+        links: string[];
+        attachmentIds: string[];
+        now: Date;
+        isLate: boolean;
+    }): Promise<EvidenceRow>;
+    updateTaskStatus(q: Queryable, taskId: number, status: string, now: Date): Promise<void>;
+    listEvidence(q: Queryable, taskId: number): Promise<EvidenceRow[]>;
+    findVersion(q: Queryable, taskId: number, version: number): Promise<EvidenceRow | null>;
+}
+
+// apps/api/src/modules/evidence/evidence.service.ts
+import { Clock } from '../../common/clock/clock';
+import { DbService } from '../../db/db.service';
+import { AuditService } from '../audit/audit.service';
+import { PeriodService } from '../period/period.service';
+import { PermissionService } from '../rbac/permission.service';
+import { TasksCrudRepository } from '../tasks/crud/tasks-crud.repository';
+import type { EvidenceBody } from './evidence.dto';
+import { EvidenceRepository, type EvidenceRow } from './evidence.repository';
+export declare class EvidenceService {
+    private readonly db;
+    private readonly repository;
+    private readonly periodService;
+    private readonly permissionService;
+    private readonly crudRepository;
+    private readonly auditService;
+    private readonly clock;
+    constructor(db: DbService, repository: EvidenceRepository, periodService: PeriodService, permissionService: PermissionService, crudRepository: TasksCrudRepository, auditService: AuditService, clock: Clock);
+    submit(taskId: number, userId: number, body: EvidenceBody): Promise<EvidenceRow>;
+    update(taskId: number, version: number, userId: number, body: EvidenceBody): Promise<EvidenceRow>;
+    list(taskId: number, userId: number): Promise<EvidenceRow[]>;
+    getVersion(taskId: number, version: number, userId: number): Promise<EvidenceRow>;
+    private requireOwnTask;
+    private requireReadAccess;
+    private resolveScope;
+    private assertMinimumLength;
+    private assertSupportFields;
+    private isLateSubmission;
+}
+
+// apps/api/src/modules/files/files.controller.ts
+import '@fastify/cookie';
+import '@fastify/jwt';
+import '@fastify/multipart';
+import { ArgumentsHost, ExceptionFilter, StreamableFile } from '@nestjs/common';
+import type { FastifyReply, FastifyRequest } from 'fastify';
+import { ZodError } from 'zod';
+import { AppError } from '../../common/errors/app-error';
+import { type AttachmentRecord } from './files.dto';
+import { FilesService } from './files.service';
+export declare class FilesHttpExceptionFilter implements ExceptionFilter {
+    catch(error: AppError | ZodError, host: ArgumentsHost): void;
+    private mapErrorToStatus;
+}
+export declare class FilesController {
+    private readonly filesService;
+    constructor(filesService: FilesService);
+    upload(request: FastifyRequest, reply: FastifyReply): Promise<AttachmentRec
…（diff 截断）
```
请输出 json。