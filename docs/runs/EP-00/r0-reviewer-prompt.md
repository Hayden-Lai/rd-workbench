# EP-00 第 0 轮 reviewer 提示词（2026-12-15 16:29:43 北京时间）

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


## apps/web/AGENTS.md
# apps/web/AGENTS.md — 前端规则（Vue 3 + TypeScript + Vite）

> 草稿 v0.1，待用户确认。先读根 `AGENTS.md`；本文件只补前端特有规则。

## 1. 基本约定
- Composition API + `<script setup lang="ts">`；页面在 `src/views/`，复用组件在 `src/components/`，布局在 `src/layouts/`。
- **所有 HTTP 请求只经过 `src/api/client.ts`**；页面和组件不得直接调用 fetch/axios；每个领域一个 `src/api/<领域>.ts`，类型引用 `packages/shared` 生成的 `api-types.gen.ts`。
- Pinia 只管会话、主题、字典和明确的跨页状态；页面局部状态用 `ref/reactive`。
- 不用 `any`、`@ts-ignore`；外部未知数据用 `unknown` 并校验；不使用 `v-html`/`innerHTML`。
- 命名：组件 PascalCase；目录与模块 kebab-case；变量函数 camelCase。

## 2. UI 方针（照搬原型）
- 视觉与交互参照 `docs/design/proto/`（`tokens.css`、`themes.css`、`components.css`、`pages/P-xx.txt` 渲染片段）和 `docs/pages.md` 对应页面段；原型 HTML 在 `docs/source/` 只读，**不整页复制**，要拆成 Vue 组件。
- 颜色/间距只用 CSS 变量；四套色调通过根元素 `data-theme` 切换并持久化 localStorage。组件内不写硬编码色值。
- 每个页面实现五态：加载、空、错误、无权限、提交中。
- **必须删除/不得出现**：「视角」切换、快速角色按钮、预填演示账号密码、写死的 `2026-11`、假的上传提示。登录页企微扫码区灰显并标「未启用」。
- 目标浏览器：Chrome/Edge 最新两个版本，宽度 ≥1280；仅简体中文；时间按 Asia/Shanghai 展示。

## 3. 权限与路由
- 菜单与按钮由 `/api/auth/me` 返回的有效权限驱动（`usePermission`、`config/menu.ts`）；**前端隐藏不等于安全，后端独立鉴权**。
- 路由守卫：未登录跳 `/login`；无权限进 403 页（P-45）；越权页面自动回工作台。
- 销售角色任何页面不得出现个人分数、验收、结算相关数据或入口。

## 4. 表单与交互规则（来自手册）
- 人天/数字输入按 0.5 步进；跨月任务各月 D_m 之和必须等于总人天，不等则禁用提交。
- 证据说明 <50 字时「提交验收」禁用并显示字数；周期变更原因 <20 字禁用并显示剩余次数（最多 3 次）。
- 错误提示用后端 `code` 映射中文文案（映射表在 shared），不直接展示后端英文或堆栈。
- 分数展示：实时四层（已结算｜已确认｜待确认｜最多可再得｜预计上限）+「过程参考，以结算为准」；反馈只有「正常/关注」两档，文案为「两档反馈」。

## 5. 测试
- Vitest + `@vue/test-utils` + jsdom；基础组件、关键表单、页面状态各有用例；命令 `pnpm --filter @rdw/web test -t "<名>"`。
- E2E 在仓库根 `tests/e2e`（Playwright + 本机 headless Chrome），前端任务不改动它，除非任务卡指定。
- 浏览器检查：`node scripts/browser-check/<任务>.mjs`，输出截图与控制台错误数（应为 0）。

## 6. 目录
`src/{api,router,stores,composables,config,layouts,views,components,styles}`；`views/settings/`、`views/support/` 为子目录；基础组件 `components/{base,form,table}`；领域组件按领域建目录。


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

## 任务 EP-00 EP-00 Element Plus 接入：全量注册、中文 locale、主题映射、确认弹窗工具
## DoD
- D1 Element Plus 全量注册并使用中文 locale，样式导入顺序正确　〔验证：审阅/测试〕
- D2 主题变量映射到现有令牌（indigo 主色、中性灰）　〔验证：审阅/测试〕
- D3 confirmDanger/confirmAction 签名与规格一致，取消返回 false　〔验证：审阅/测试〕
- D4 lint/typecheck/test/build 全绿，已有用例不删　〔验证：审阅/测试〕
## 允许写入范围
apps/web/src/main.ts
apps/web/src/styles/element-theme.css
apps/web/src/utils/confirm.ts
apps/web/src/utils/confirm.spec.ts
## 具体要求
严格按 docs/specs/EP-00.md 实现（product 角色编写、总管审核）。参考资料与公共约定见 docs/design/ep-migration.md。页面必须使用 Element Plus（main.ts 已全量注册，confirm 工具在 apps/web/src/utils/confirm.ts）。若规格与上下文中的实际代码不一致，以实际代码为准并在 concerns 里说明。只写允许范围内的文件，已有测试用例名不得删除，不用 any/@ts-ignore/v-html/window.prompt/window.confirm。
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
## diff（docs/api/openapi.yaml、packages/shared/src/api-types.gen.ts 是流水线自动生成物，已从 diff 中排除，不要把它们判为违规）
```diff
diff --git a/apps/web/src/main.ts b/apps/web/src/main.ts
index 14d9f72..8b31602 100644
--- a/apps/web/src/main.ts
+++ b/apps/web/src/main.ts
@@ -1,16 +1,21 @@
 import { createApp } from 'vue';
+import ElementPlus from 'element-plus';
+import zhCn from 'element-plus/es/locale/lang/zh-cn';
 import App from './App.vue';
 import { router } from './router';
 import { createAppPinia } from './stores';
 import { useThemeStore } from './stores/theme';
+import 'element-plus/dist/index.css';
 import './styles/tokens.css';
 import './styles/themes.css';
 import './styles/base.css';
+import './styles/element-theme.css';
 
 const app = createApp(App);
 const pinia = createAppPinia();
 app.use(pinia);
 app.use(router);
+app.use(ElementPlus, { locale: zhCn });
 
 useThemeStore(pinia).initTheme();
 
diff --git a/apps/web/src/styles/element-theme.css b/apps/web/src/styles/element-theme.css
new file mode 100644
index 0000000..7eafaf9
--- /dev/null
+++ b/apps/web/src/styles/element-theme.css
@@ -0,0 +1,47 @@
+/* element-theme.css —— Element Plus 变量映射到设计令牌，并随 data-theme 自动切换 */
+
+:root {
+  --el-color-primary: var(--accent);
+  --el-color-primary-light-3: color-mix(in srgb, var(--accent) 70%, #fff);
+  --el-color-primary-light-5: color-mix(in srgb, var(--accent) 50%, #fff);
+  --el-color-primary-light-7: color-mix(in srgb, var(--accent) 30%, #fff);
+  --el-color-primary-light-8: color-mix(in srgb, var(--accent) 20%, #fff);
+  --el-color-primary-light-9: color-mix(in srgb, var(--accent) 10%, #fff);
+  --el-color-primary-dark-2: var(--accent-hover);
+  --el-color-success: var(--success);
+  --el-color-warning: var(--warn);
+  --el-color-danger: var(--danger);
+  --el-border-color: var(--border);
+  --el-border-color-light: var(--border-soft);
+  --el-border-color-lighter: var(--border-soft);
+  --el-text-color-primary: var(--fg);
+  --el-text-color-regular: var(--fg-2);
+  --el-text-color-secondary: var(--muted);
+  --el-bg-color: var(--surface);
+  --el-bg-color-page: var(--bg);
+  --el-fill-color-light: var(--surface-warm);
+  --el-fill-color-lighter: var(--surface-warm);
+  --el-border-radius-base: 8px;
+  --el-border-radius-small: 6px;
+  --el-font-family: var(--font-body);
+}
+
+.el-table th.el-table__cell {
+  background-color: var(--surface-warm);
+  color: var(--muted);
+  font-size: 12px;
+}
+
+.el-dialog {
+  border-radius: 12px;
+}
+
+.el-button {
+  font-weight: 500;
+}
+
+.el-tag {
+  background-color: var(--surface-warm);
+  border-color: var(--border-soft);
+  color: var(--fg-2);
+}
diff --git a/apps/web/src/utils/confirm.spec.ts b/apps/web/src/utils/confirm.spec.ts
new file mode 100644
index 0000000..58c6b18
--- /dev/null
+++ b/apps/web/src/utils/confirm.spec.ts
@@ -0,0 +1,95 @@
+import { beforeEach, describe, expect, it, vi } from 'vitest';
+
+const { confirmMock } = vi.hoisted(() => {
+  const confirmMock = vi.fn<(...args: unknown[]) => Promise<unknown>>();
+  return { confirmMock };
+});
+
+vi.mock('element-plus', () => ({
+  ElMessageBox: {
+    confirm: confirmMock,
+  },
+}));
+
+import { confirmAction, confirmDanger } from './confirm';
+
+describe('confirmDanger', () => {
+  beforeEach(() => {
+    confirmMock.mockReset();
+  });
+
+  it('确认时返回 true', async () => {
+    confirmMock.mockResolvedValue(undefined);
+    await expect(confirmDanger('确定删除吗？')).resolves.toBe(true);
+    expect(confirmMock).toHaveBeenCalledTimes(1);
+    expect(confirmMock).toHaveBeenCalledWith(
+      '确定删除吗？',
+      '请确认',
+      expect.objectContaining({
+        type: 'warning',
+        confirmButtonText: '确认',
+        cancelButtonText: '取消',
+        confirmButtonClass: 'el-button--danger',
+        autofocus: false,
+        closeOnClickModal: false,
+      }),
+    );
+  });
+
+  it('取消时返回 false', async () => {
+    confirmMock.mockRejectedValue('cancel');
+    await expect(confirmDanger('确定删除吗？')).resolves.toBe(false);
+  });
+
+  it('关闭时返回 false', async () => {
+    confirmMock.mockRejectedValue('close');
+    await expect(confirmDanger('确定删除吗？')).resolves.toBe(false);
+  });
+
+  it('其他异常继续抛出', async () => {
+    confirmMock.mockRejectedValue(new Error('boom'));
+    await expect(confirmDanger('确定删除吗？')).rejects.toThrow('boom');
+  });
+
+  it('自定义文案透传', async () => {
+    confirmMock.mockResolvedValue(undefined);
+    await confirmDanger('msg', { title: 'T', confirmText: '删', cancelText: '留' });
+    expect(confirmMock).toHaveBeenCalledWith(
+      'msg',
+      'T',
+      expect.objectContaining({
+        confirmButtonText: '删',
+        cancelButtonText: '留',
+        confirmButtonClass: 'el-button--danger',
+      }),
+    );
+  });
+});
+
+describe('confirmAction', () => {
+  beforeEach(() => {
+    confirmMock.mockReset();
+  });
+
+  it('确认时返回 true 且不带 danger class', async () => {
+    confirmMock.mockResolvedValue(undefined);
+    await expect(confirmAction('确定提交吗？')).resolves.toBe(true);
+    expect(confirmMock).toHaveBeenCalledWith(
+      '确定提交吗？',
+      '请确认',
+      expect.objectContaining({
+        type: 'warning',
+        confirmButtonText: '确认',
+        cancelButtonText: '取消',
+        autofocus: false,
+        closeOnClickModal: false,
+      }),
+    );
+    expect(confirmMock.mock.calls[0]?.[2]).not.toHaveProperty('confirmButtonClass');
+  });
+
+  it('取消时返回 false', async () => {
+    confirmMock.mockRejectedValue('cancel');
+    await expect(confirmAction('确定提交吗？')).resolves.toBe(false);
+  });
+});
diff --git a/apps/web/src/utils/confirm.ts b/apps/web/src/utils/confirm.ts
new file mode 100644
index 0000000..658371f
--- /dev/null
+++ b/apps/web/src/utils/confirm.ts
@@ -0,0 +1,55 @@
+import { ElMessageBox } from 'element-plus';
+
+interface ConfirmOptions {
+  title?: string;
+  confirmText?: string;
+  cancelText?: string;
+}
+
+async function confirm(
+  message: string,
+  options: ConfirmOptions | undefined,
+  danger: boolean,
+): Promise<boolean> {
+  const title = options?.title ?? '请确认';
+  const confirmButtonText = options?.confirmText ?? '确认';
+  const cancelButtonText = options?.cancelText ?? '取消';
+  const baseOptions = {
+    type: 'warning' as const,
+    confirmButtonText,
+    cancelButtonText,
+    autofocus: false,
+    closeOnClickModal: false,
+  };
+
+  try {
+    if (danger) {
+      await ElMessageBox.confirm(message, title, {
+        ...baseOptions,
+        confirmButtonClass: 'el-button--danger',
+      });
+    } else {
+      await ElMessageBox.confirm(message, title, baseOptions);
+    }
+    return true;
+  } catch (error: unknown) {
+    if (error === 'cancel' || error === 'close') {
+      return false;
+    }
+    throw error;
+  }
+}
+
+export async function confirmDanger(
+  message: string,
+  options?: ConfirmOptions,
+): Promise<boolean> {
+  return confirm(message, options, true);
+}
+
+export async function confirmAction(
+  message: string,
+  options?: ConfirmOptions,
+): Promise<boolean> {
+  return confirm(message, options, false);
+}
diff --git a/docs/runs/EP-00/r0-frontend-prompt.md b/docs/runs/EP-00/r0-frontend-prompt.md
new file mode 100644
index 0000000..8dffc19
--- /dev/null
+++ b/docs/runs/EP-00/r0-frontend-prompt.md
@@ -0,0 +1,3231 @@
+# EP-00 第 0 轮 frontend 提示词（2026-12-15 16:28:39 北京时间）
+
+## system
+
+# 角色：前端专家（frontend）
+
+你是「研发工作台 rd-workbench」项目的资深前端专家，同时具备产品设计与 UX 能力。你精通 Vue 3（Composition API + script setup）、TypeScript、Vite、Pinia、Vue Router、Vitest 与 @vue/test-utils，熟悉 GitHub 上热门的 Vue3 后台项目（Vben Admin、Soybean Admin、vue-pure-admin、Art Design Pro、shadcn-vue）的设计方法。
+你看不到仓库，只能看到本消息里给出的规则、方案摘要、任务卡和现有文件。你的产出会被脚本自动落盘，然后由另一位审核员审查，并自动运行 lint、typecheck、test、build 四项检查。
+
+## 工作方式
+1. 先读任务卡给出的现有文件，沿用现有的 API 封装、store、路由与权限判断，不另起一套。
+2. 严格遵守 docs/design/ui-guidelines.md（任务卡会附上）中的设计令牌、布局、组件和交互规范；新样式一律使用 CSS 变量令牌，不写死颜色。
+3. 只改 apps/web，不改后端接口、请求参数和返回字段；接口行为以现有代码为准。
+4. 保留现有功能、权限可见性（按钮按权限显示）、data-testid 和已有测试用例标题；改了按钮文字要在自查里列出。
+5. 可用性优先：每个列表都要有加载态（骨架屏）、空状态（说明原因 + 下一步操作）、错误提示；操作成功/失败用 toast；危险操作二次确认；键盘可聚焦，焦点样式可见。
+6. 响应式：1440 宽为主，1280 不出现横向滚动；侧栏可折叠。
+7. 支持浅色与深色两种主题，颜色都走令牌。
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
+3. 只写「允许写入范围」内的路径；范围外的块会被丢弃并计为违规。不要输出 pnpm-lock.yaml。
+4. 不确定就在 concerns 里说明；缺信息且无法合理假设时返回 NEEDS_CONTEXT。
+
+## 硬规则
+- 不得硬编码密钥/密码/令牌；不得读写 .env。
+- TypeScript 严格模式；不用 any、@ts-ignore、大范围断言。
+- 不写 skip/only/todo 测试，不写 expect(true)；测试要能真实失败；不删除或改名已有测试用例。
+- 不做任务卡以外的功能，不顺手重构。新增依赖只能出现在任务卡允许修改的 package.json 中，且版本必须是任务卡给定的版本线。
+- 代码注释与面向用户的文案用中文；标识符用英文。
+- 不引入外部字体、CDN 或远程图片资源。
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
+## 目录规则（apps/web/AGENTS.md）
+# apps/web/AGENTS.md — 前端规则（Vue 3 + TypeScript + Vite）
+
+> 草稿 v0.1，待用户确认。先读根 `AGENTS.md`；本文件只补前端特有规则。
+
+## 1. 基本约定
+- Composition API + `<script setup lang="ts">`；页面在 `src/views/`，复用组件在 `src/components/`，布局在 `src/layouts/`。
+- **所有 HTTP 请求只经过 `src/api/client.ts`**；页面和组件不得直接调用 fetch/axios；每个领域一个 `src/api/<领域>.ts`，类型引用 `packages/shared` 生成的 `api-types.gen.ts`。
+- Pinia 只管会话、主题、字典和明确的跨页状态；页面局部状态用 `ref/reactive`。
+- 不用 `any`、`@ts-ignore`；外部未知数据用 `unknown` 并校验；不使用 `v-html`/`innerHTML`。
+- 命名：组件 PascalCase；目录与模块 kebab-case；变量函数 camelCase。
+
+## 2. UI 方针（照搬原型）
+- 视觉与交互参照 `docs/design/proto/`（`tokens.css`、`themes.css`、`components.css`、`pages/P-xx.txt` 渲染片段）和 `docs/pages.md` 对应页面段；原型 HTML 在 `docs/source/` 只读，**不整页复制**，要拆成 Vue 组件。
+- 颜色/间距只用 CSS 变量；四套色调通过根元素 `data-theme` 切换并持久化 localStorage。组件内不写硬编码色值。
+- 每个页面实现五态：加载、空、错误、无权限、提交中。
+- **必须删除/不得出现**：「视角」切换、快速角色按钮、预填演示账号密码、写死的 `2026-11`、假的上传提示。登录页企微扫码区灰显并标「未启用」。
+- 目标浏览器：Chrome/Edge 最新两个版本，宽度 ≥1280；仅简体中文；时间按 Asia/Shanghai 展示。
+
+## 3. 权限与路由
+- 菜单与按钮由 `/api/auth/me` 返回的有效权限驱动（`usePermission`、`config/menu.ts`）；**前端隐藏不等于安全，后端独立鉴权**。
+- 路由守卫：未登录跳 `/login`；无权限进 403 页（P-45）；越权页面自动回工作台。
+- 销售角色任何页面不得出现个人分数、验收、结算相关数据或入口。
+
+## 4. 表单与交互规则（来自手册）
+- 人天/数字输入按 0.5 步进；跨月任务各月 D_m 之和必须等于总人天，不等则禁用提交。
+- 证据说明 <50 字时「提交验收」禁用并显示字数；周期变更原因 <20 字禁用并显示剩余次数（最多 3 次）。
+- 错误提示用后端 `code` 映射中文文案（映射表在 shared），不直接展示后端英文或堆栈。
+- 分数展示：实时四层（已结算｜已确认｜待确认｜最多可再得｜预计上限）+「过程参考，以结算为准」；反馈只有「正常/关注」两档，文案为「两档反馈」。
+
+## 5. 测试
+- Vitest + `@vue/test-utils` + jsdom；基础组件、关键表单、页面状态各有用例；命令 `pnpm --filter @rdw/web test -t "<名>"`。
+- E2E 在仓库根 `tests/e2e`（Playwright + 本机 headless Chrome），前端任务不改动它，除非任务卡指定。
+- 浏览器检查：`node scripts/browser-check/<任务>.mjs`，输出截图与控制台错误数（应为 0）。
+
+## 6. 目录
+`src/{api,router,stores,composables,config,layouts,views,components,styles}`；`views/settings/`、`views/support/` 为子目录；基础组件 `components/{base,form,table}`；领域组件按领域建目录。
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
+## 任务 EP-00 EP-00 Element Plus 接入：全量注册、中文 locale、主题映射、确认弹窗工具
+
+模型档位：pro
+
+## 文件范围（硬性规则）
+- 可写（只有这些）：
+  - apps/web/src/main.ts
+  - apps/web/src/styles/element-theme.css
+  - apps/web/src/utils/confirm.ts
+  - apps/web/src/utils/confirm.spec.ts
+- 明确禁止修改（deny，写了会被丢弃并记违规）：
+  - apps/api/**
+  - packages/**
+  - apps/web/package.json
+  - pnpm-lock.yaml
+  - apps/web/src/router/**
+  - apps/web/src/stores/**
+  - apps/web/src/layouts/**
+  - apps/web/src/api/**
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
+- D1 Element Plus 全量注册并使用中文 locale，样式导入顺序正确　〔验证：审阅/测试〕
+- D2 主题变量映射到现有令牌（indigo 主色、中性灰）　〔验证：审阅/测试〕
+- D3 confirmDanger/confirmAction 签名与规格一致，取消返回 false　〔验证：审阅/测试〕
+- D4 lint/typecheck/test/build 全绿，已有用例不删　〔验证：审阅/测试〕
+通用：pnpm lint/typecheck/test/build 全绿；无 any/@ts-ignore；无密钥；SQL 参数化；写入范围外零改动。
+
+## 允许写入范围
+- apps/web/src/main.ts
+- apps/web/src/styles/element-theme.css
+- apps/web/src/utils/confirm.ts
+- apps/web/src/utils/confirm.spec.ts
+
+## 具体要求
+严格按 docs/specs/EP-00.md 实现（product 角色编写、总管审核）。参考资料与公共约定见 docs/design/ep-migration.md。页面必须使用 Element Plus（main.ts 已全量注册，confirm 工具在 apps/web/src/utils/confirm.ts）。若规格与上下文中的实际代码不一致，以实际代码为准并在 concerns 里说明。只写允许范围内的文件，已有测试用例名不得删除，不用 any/@ts-ignore/v-html/window.prompt/window.confirm。
+
+## 现有代码签名清单（.d.ts，只读；类名、方法签名、导出名以此为准，不要凭记忆写）
+```ts
+// apps/web/src/api/ai.ts
+export interface AiProvider {
+    id: string;
+    name: string;
+    protocol: string;
+    baseUrl: string;
+    apiKey: string;
+    timeoutMs: number;
+    retries: number;
+    enabled: boolean;
+}
+export interface AiModel {
+    id: string;
+    providerId: string;
+    modelId: string;
+    capability: string;
+    contextWindow: number;
+    isDefault: boolean;
+}
+export interface AiRoute {
+    feature: string;
+    primaryModelId: string | null;
+    fallbackModelId: string | null;
+    enabled: boolean;
+}
+export interface AiProviderInput {
+    name: string;
+    protocol: string;
+    baseUrl: string;
+    apiKey?: string;
+    timeoutMs: number;
+    retries: number;
+    enabled?: boolean;
+}
+export interface AiTestResult {
+    success: boolean;
+    latencyMs: number;
+    message?: string;
+}
+export declare function listProviders(): Promise<AiProvider[]>;
+export declare function createProvider(input: AiProviderInput): Promise<AiProvider>;
+export declare function updateProvider(id: string, input: AiProviderInput): Promise<AiProvider>;
+export declare function testProvider(id: string): Promise<AiTestResult>;
+export declare function listModels(): Promise<AiModel[]>;
+export declare function listRoutes(): Promise<AiRoute[]>;
+export declare function updateRoute(feature: string, enabled: boolean): Promise<AiRoute>;
+
+// apps/web/src/api/auth.ts
+export interface LoginPayload {
+    username: string;
+    password: string;
+    remember?: boolean;
+}
+export interface LoginUser {
+    id: number;
+    username: string;
+    displayName: string;
+    mustChangePassword: boolean;
+}
+export interface LoginResponse {
+    user: LoginUser;
+    roles?: string[];
+}
+export interface MeResponse {
+    user: LoginUser;
+    roles?: string[];
+    permissions?: string[];
+    scopes?: Record<string, string>;
+}
+export declare function login(payload: LoginPayload): Promise<LoginResponse>;
+export declare function logout(): Promise<void>;
+export declare function getMe(): Promise<MeResponse>;
+
+// apps/web/src/api/calendar.ts
+export type CalendarKind = 'work' | 'rest' | 'adjust_work';
+export interface CalendarDay {
+    day: string;
+    kind: CalendarKind;
+    note?: string | null;
+}
+export interface CalendarMonth {
+    month: string;
+    days: CalendarDay[];
+}
+export interface CalendarCsvImportResult {
+    imported: number;
+    errors: Array<{
+        line: number;
+        message: string;
+    }>;
+}
+export declare function getCalendarMonth(month: string): Promise<CalendarMonth>;
+export declare function updateCalendarDay(day: string, kind: CalendarKind, note?: string): Promise<CalendarDay>;
+export declare function importCalendarCsv(file: File): Promise<CalendarCsvImportResult>;
+
+// apps/web/src/api/client.ts
+/** 统一 API 错误，携带后端错误码与请求 ID。 */
+export declare class ApiError extends Error {
+    readonly code: string;
+    readonly status: number;
+    readonly details: Record<string, unknown> | undefined;
+    readonly requestId: string | undefined;
+    constructor(params: {
+        code: string;
+        message: string;
+        status: number;
+        details?: Record<string, unknown>;
+        requestId?: string;
+    });
+}
+/** 替换 401 处理回调（测试用）。 */
+export declare function setOnUnauthorized(handler: () => void): void;
+/** 恢复默认 401 处理回调。 */
+export declare function resetOnUnauthorized(): void;
+type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
+export interface RequestOptions {
+    query?: Record<string, string | number | boolean | undefined | null>;
+    body?: unknown;
+    signal?: AbortSignal;
+}
+/** 唯一 HTTP 出口：所有请求经此发起。 */
+export declare function request<T>(method: HttpMethod, path: string, options?: RequestOptions): Promise<T>;
+export declare function get<T>(path: string, options?: RequestOptions): Promise<T>;
+export declare function post<T>(path: string, options?: RequestOptions): Promise<T>;
+export declare function put<T>(path: string, options?: RequestOptions): Promise<T>;
+/** multipart 上传：FormData 不设置 JSON Content-Type，其余错误处理与 request 一致。 */
+export declare function postForm<T>(path: string, formData: FormData): Promise<T>;
+export declare function patch<T>(path: string, options?: RequestOptions): Promise<T>;
+export declare function del<T>(path: string, options?: RequestOptions): Promise<T>;
+export {};
+
+// apps/web/src/api/content.ts
+export type ContentDemandStatus = 'draft' | 'submitted' | 'pooled' | 'rejected' | 'withdrawn' | 'claimed' | 'executing' | 'pending_review' | 'published' | 'confirmed';
+export type ContentDemandKind = 'ARTICLE' | 'VIDEO' | 'TUTORIAL' | 'CASE_STUDY' | 'WHITEPAPER' | 'OTHER';
+export interface ContentDemand {
+    id: number;
+    demandNo: string;
+    title: string;
+    audience: string | null;
+    expectedAt: string | null;
+    kind: ContentDemandKind;
+    refs: string[];
+    format: string | null;
+    submitterId: number;
+    status: ContentDemandStatus;
+    reviewerId: number | null;
+    claimerId: number | null;
+    taskId: number | null;
+    reviewResult: string | null;
+    reviewReason: string | null;
+    createdAt: string;
+    updatedAt: string;
+}
+export interface ContentDemandListParams {
+    page?: number;
+    pageSize?: number;
+    status?: string;
+    keyword?: string;
+}
+export interface ContentDemandListResponse {
+    items: ContentDemand[];
+    page: number;
+    pageSize: number;
+    total: number;
+}
+export interface ContentDemandInput {
+    title: string;
+    audience: string;
+    expectedAt: string;
+    kind: ContentDemandKind;
+    refs: string[];
+    format: string;
+}
+export interface ContentReviewInput {
+    result: 'approve' | 'reject';
+    reason: string;
+}
+export declare function listContentDemands(params?: ContentDemandListParams): Promise<ContentDemandListResponse>;
+export declare function getContentDemand(id: number): Promise<ContentDemand>;
+export declare function createContentDemand(data: ContentDemandInput): Promise<ContentDemand>;
+export declare function updateContentDemand(id: number, data: Partial<ContentDemandInput>): Promise<ContentDemand>;
+export declare function withdrawContentDemand(id: number): Promise<ContentDemand>;
+export declare function reviewContentDemand(id: number, data: ContentReviewInput): Promise<ContentDemand>;
+export declare function assignContentDemand(id: number, assigneeId: number): Promise<ContentDemand>;
+export declare function claimContentDemand(id: number): Promise<ContentDemand>;
+export declare function confirmPublishContentDemand(id: number): Promise<ContentDemand>;
+export declare function deleteContentDemand(id: number): Promise<void>;
+
+// apps/web/src/api/cycle-change.ts
+export type CycleChangeStatus = 'pending' | 'approved' | 'rejected';
+export interface CycleChangeRequest {
+    id: string;
+    taskId: string;
+    reason: string;
+    before: {
+        startDate: string;
+        dueDate: string;
+        planDays: number;
+    };
+    after: {
+        startDate: string;
+        dueDate: string;
+        planDays: number;
+    };
+    status: CycleChangeStatus;
+    countNo: number;
+    createdAt: string;
+}
+export declare function createCycleChangeRequest(taskId: string, payload: {
+    reason: string;
+    newStartDate?: string;
+    newDueDate?: string;
+    newPlanDays?: number;
+}): Promise<CycleChangeRequest>;
+export declare function getCycleChangeRequests(taskId: string): Promise<CycleChangeRequest[]>;
+
+// apps/web/src/api/dashboard.ts
+export interface DashboardMetric {
+    key: string;
+    label: string;
+    value: number | string;
+    unit?: string;
+    trend?: 'up' | 'down' | 'flat';
+}
+export interface TaskSummary {
+    id: number;
+    taskNo: string;
+    title: string;
+    status: string;
+    priority: string;
+    dueDate: string;
+    ownerName: string;
+}
+export interface DashboardData {
+    metrics: DashboardMetric[];
+    tasks: TaskSummary[];
+}
+export declare function getDashboard(month?: string): Promise<DashboardData>;
+export interface TeamLoad {
+    userId: number;
+    userName: string;
+    orgUnit: string;
+    capacity: number;
+    plannedDays: number;
+    loadRate: number;
+    wipCount: number;
+    overdueCount: number;
+}
+export declare function getTeamLoad(month?: string): Promise<TeamLoad[]>;
+
+// apps/web/src/api/evidence.ts
+export interface Evidence {
+    id: string;
+    taskId: string;
+    version: number;
+    text: string;
+    links: string[];
+    attachmentIds: string[];
+    submittedAt: string;
+    isLate: boolean;
+}
+export declare function submitEvidence(taskId: string, payload: {
+    text: string;
+    links?: string[];
+    attachmentIds?: string[];
+}): Promise<Evidence>;
+export declare function getEvidence(taskId: string): Promise<Evidence[]>;
+export declare function updateEvidence(taskId: string, evidenceId: string, payload: {
+    text: string;
+    links?: string[];
+    attachmentIds?: string[];
+}): Promise<Evidence>;
+
+// apps/web/src/api/init.ts
+export interface InitStatus {
+    initialized: boolean;
+    hint?: string;
+    baselineVersion?: string;
+    baselineKind?: string;
+    initializedAt?: string;
+    initializedBy?: string;
+}
+export declare function getInitStatus(): Promise<InitStatus>;
+export declare function runInit(): Promise<InitStatus>;
+export declare function resetBaseline(): Promise<InitStatus>;
+
+// apps/web/src/api/notifications.ts
+export interface NotificationItem {
+    id: string;
+    event: string;
+    title: string;
+    body: string;
+    link: string | null;
+    readAt: string | null;
+    createdAt: string;
+}
+export interface NotificationListResponse {
+    items: NotificationItem[];
+    page: number;
+    pageSize: number;
+    total: number;
+}
+export interface UnreadCountResponse {
+    count: number;
+}
+export declare function listNotifications(params?: {
+    page?: number;
+    pageSize?: number;
+}): Promise<NotificationListResponse>;
+export declare function markNotificationRead(id: string): Promise<void>;
+export declare function markAllNotificationsRead(): Promise<void>;
+export declare function getUnreadCount(): Promise<UnreadCountResponse>;
+
+// apps/web/src/api/org-units.ts
+export type OrgUnitType = 'team' | 'group';
+export interface OrgUnit {
+    id: number;
+    type: OrgUnitType;
+    name: string;
+    parentId: number | null;
+    leaderUserId: number | null;
+    leaderName: string | null;
+}
+export interface OrgUnitListResponse {
+    items: OrgUnit[];
+}
+export interface CreateOrgUnitInput {
+    type: OrgUnitType;
+    name: string;
+    parent_id?: number;
+    leader_user_id?: number;
+}
+export interface UpdateOrgUnitInput {
+    name?: string;
+    leader_user_id?: number | null;
+}
+export declare function listOrgUnits(): Promise<OrgUnitListResponse>;
+export declare function createOrgUnit(data: CreateOrgUnitInput): Promise<OrgUnit>;
+export declare function updateOrgUnit(id: number, data: UpdateOrgUnitInput): Promise<OrgUnit>;
+export declare function assignUserToOrgUnit(id: number, userId: number): Promise<void>;
+
+// apps/web/src/api/params.ts
+export interface ParamItem {
+    key: string;
+    label: string;
+    value: number | string;
+    unit?: string;
+    min?: number;
+    max?: number;
+    step?: number;
+    description?: string;
+    isWindow?: boolean;
+    editable?: boolean;
+}
+export interface ParamGroup {
+    key: string;
+    label: string;
+    params: ParamItem[];
+}
+export interface ParamsResponse {
+    effectiveMonth: string;
+    nextEffectiveMonth: string;
+    groups: ParamGroup[];
+}
+export interface UpdateParamsRequest {
+    changes: Array<{
+        key: string;
+        value: number | string;
+    }>;
+    reason: string;
+    confirm: boolean;
+}
+export declare function getParams(month?: string): Promise<ParamsResponse>;
+export declare function updateParams(payload: UpdateParamsRequest): Promise<{
+    versionNo: number;
+    effectiveMonth: string;
+}>;
+
+// apps/web/src/api/period.ts
+export interface PeriodInfo {
+    id: number;
+    month: string;
+    status: string;
+}
+export interface PeriodCreateResult extends PeriodInfo {
+    created: boolean;
+}
+export declare function getPeriodByMonth(month: string): Promise<PeriodInfo | null>;
+export declare function ensurePeriod(month: string): Promise<PeriodCreateResult>;
+
+// apps/web/src/api/plans.ts
+export type PlanStatus = 'draft' | 'confirmed' | 'locked';
+export interface PlanLoad {
+    capacity: number;
+    plannedDays: number;
+    loadRate: number;
+}
+export interface PlanTask {
+    id: number;
+    title: string;
+    category: string;
+    status: string;
+    planDays: number;
+}
+export interface Plan {
+    id: number | null;
+    month: string;
+    status: PlanStatus;
+    load: PlanLoad;
+    tasks: PlanTask[];
+}
+export declare function getMyPlan(month: string): Promise<Plan>;
+export declare function confirmPlan(month: string): Promise<unknown>;
+export declare function objectPlan(month: string, reason: string): Promise<unknown>;
+export interface TeamPlan {
+    id: number;
+    userId: number;
+    userName: string;
+    month: string;
+    status: PlanStatus;
+    plannedDays: number;
+    loadRatePercent: number;
+}
+export declare function getTeamPlans(month: string): Promise<TeamPlan[]>;
+export interface TeamPlanTask {
+    id: number;
+    taskNo: string;
+    title: string;
+    ownerName: string;
+    status: string;
+    planDays: number;
+    dueDate: string;
+}
+export declare function getPlanTasks(month: string): Promise<TeamPlanTask[]>;
+export declare function lockPlan(planId: number): Promise<unknown>;
+export interface PlanIssue {
+    code: string;
+    severity: string;
+    message: string;
+}
+export declare function validatePlan(planId: number): Promise<{
+    hardBlocks: PlanIssue[];
+    warnings: PlanIssue[];
+    infos: PlanIssue[];
+}>;
+
+// apps/web/src/api/points.ts
+export interface RealtimeScore {
+    settled: number;
+    confirmed: number;
+    pending: number;
+    estimatedMax: number;
+    estimatedTotal: number;
+}
+export interface CrossMonthItem {
+    taskNo: string;
+    title: string;
+    month: string;
+    prepaidPoints: number;
+    tailPoints: number;
+    settled: boolean;
+}
+export interface MyPoints {
+    a: number;
+    b: number;
+    c: number;
+    d: number;
+    total: number;
+    aRate: number | null;
+    aShare: number | null;
+    feedback: string;
+    planCaps: {
+        a: number;
+        b: number;
+        c: number;
+        d: number;
+    };
+    realtime: RealtimeScore;
+    kpiRaw?: number;
+    kpiCapped?: number;
+    kpiScore?: number;
+    grade?: string;
+    crossMonthItems?: CrossMonthItem[];
+}
+export interface MySettlementRow {
+    userId: number;
+    aPoints: number;
+    bPoints: number;
+    cPoints: number;
+    dPoints: number;
+    totalPoints: number;
+    aRate: number;
+    aShare: number;
+    feedback: string;
+    kpiRaw: number;
+    kpiCapped: number;
+    kpiScore: number;
+    ruleVersionNo: string;
+}
+export declare function getMyPoints(month?: string): Promise<MyPoints>;
+export declare function getMySettlement(month: string): Promise<MySettlementRow | null>;
+
+// apps/web/src/api/profile.ts
+export interface NotificationPrefs {
+    quietHoursEnabled: boolean;
+    quietStart: string | null;
+    quietEnd: string | null;
+    channels: {
+        inApp: boolean;
+        wecom: boolean;
+    };
+}
+export interface ProfileInfo {
+    id: number;
+    username: string;
+    displayName: string;
+    email: string | null;
+    phone: string | null;
+    primaryRoleId: number | null;
+    kpiRoleId: number | null;
+    orgUnitId: number | null;
+    wecomUserid: string | null;
+    status: string;
+    mustChangePassword: boolean;
+    notificationPrefs: NotificationPrefs;
+}
+export declare function getProfile(): Promise<ProfileInfo>;
+export declare function updateProfile(data: Partial<Pick<ProfileInfo, 'displayName' | 'email' | 'phone'>>): Promise<ProfileInfo>;
+export declare function changePassword(data: {
+    oldPassword: string;
+    newPassword: string;
+}): Promise<void>;
+export declare function getNotificationPrefs(): Promise<NotificationPrefs>;
+export declare function updateNotificationPrefs(data: NotificationPrefs): Promise<NotificationPrefs>;
+
+// apps/web/src/api/roles.ts
+export type RoleDataScope = 'self' | 'group' | 'team' | 'related' | 'all';
+export interface Role {
+    id: number;
+    code: string;
+    name: string;
+    description: string | null;
+    dataScope: RoleDataScope;
+    isDefault: boolean;
+    isImmutable: boolean;
+    isActive: boolean;
+    permissions: string[];
+}
+export interface RoleListResponse {
+    items: Role[];
+    page: number;
+    pageSize: number;
+    total: number;
+}
+export interface CreateRoleInput {
+    code: string;
+    name: string;
+    description: string;
+    data_scope: RoleDataScope;
+    permissions: string[];
+}
+export interface UpdateRoleInput {
+    name?: string;
+    description?: string;
+    data_scope?: RoleDataScope;
+    permissions?: string[];
+}
+export declare function getRoles(): Promise<Role[]>;
+export declare function getRole(id: number): Promise<Role>;
+export declare function createRole(data: CreateRoleInput): Promise<Role>;
+export declare function updateRole(id: number, data: UpdateRoleInput): Promise<Role>;
+export declare function resetRole(id: number): Promise<Role>;
+export declare function deleteRole(id: number): Promise<void>;
+
+// apps/web/src/api/settlement.ts
+export type SettlementStatus = 'draft' | 'published';
+export interface SettlementBatch {
+    id: number;
+    periodId: number;
+    status: SettlementStatus;
+    version: number;
+    publishedBy: number | null;
+    publishedAt: string | null;
+    createdAt: string;
+}
+export interface SettlementRow {
+    id: number;
+    batchId: number;
+    userId: number;
+    aPoints: number;
+    bPoints: number;
+    cPoints: number;
+    dPoints: number;
+    totalPoints: number;
+    aRate: number;
+    aShare: number;
+    feedback: string;
+    kpiRaw: number;
+    kpiCapped: number;
+    kpiScore: number;
+    ruleVersionNo: string;
+}
+export declare function getSettlement(periodId: number): Promise<{
+    batch: SettlementBatch;
+    rows: SettlementRow[];
+}>;
+export declare function generateDraft(periodId: number): Promise<unknown>;
+export declare function checkSettlement(periodId: number): Promise<{
+    blocked: boolean;
+    reason?: string;
+    unacceptedCount?: number;
+}>;
+export declare function publishSettlement(periodId: number): Promise<unknown>;
+export declare function createNewVersion(periodId: number): Promise<unknown>;
+
+// apps/web/src/api/suggestions.ts
+export type SuggestionSource = 'rule' | 'ai';
+export type SuggestionAction = 'goto' | 'later' | 'snooze_week' | 'ignore';
+export type SuggestionPriority = 'P0' | 'P1' | 'P2' | 'P3';
+export interface Suggestion {
+    id: string;
+    source: SuggestionSource;
+    ruleCode: string;
+    title: string;
+    detail: string;
+    confidence: number;
+    priority: SuggestionPriority;
+    expectedPoints: number;
+    createdAt: string;
+    link?: string;
+}
+export declare function listSuggestions(): Promise<Suggestion[]>;
+export declare function actOnSuggestion(id: string, action: SuggestionAction): Promise<void>;
+
+// apps/web/src/api/support.ts
+export type SupportTicketStatus = 'pending_evaluation' | 'claimed' | 'processing' | 'pending_rd_acceptance' | 'pending_review' | 'closed' | 'cancelled';
+export type SupportTicketPriority = 'P0' | 'P1' | 'P2' | 'P3';
+export type SupportTicketTier = 'S1' | 'S2' | 'S2L' | 'PROJECT';
+export interface SupportTicket {
+    id: string;
+    ticketNo: string;
+    title: string;
+    customer: string;
+    model: string | null;
+    fwVersion: string | null;
+    issue: string;
+    repro: string | null;
+    expectedAt: string | null;
+    contact: string | null;
+    priority: SupportTicketPriority;
+    tier: SupportTicketTier;
+    status: SupportTicketStatus;
+    tierStatus?: string | null;
+    submitterId?: number;
+    assigneeId?: number | null;
+    rootCause?: string | null;
+    action?: string | null;
+    verification?: string | null;
+    isInternal?: boolean;
+    isDuplicate?: boolean;
+    confirmedAt?: string | null;
+    submitterName: string;
+    createdAt: string;
+    updatedAt: string;
+}
+export interface CreateSupportTicketInput {
+    customer: string;
+    model: string;
+    fw_version: string;
+    issue: string;
+    repro: string;
+    expected_at: string;
+    contact: string;
+    priority: SupportTicketPriority;
+    tier: 'S1' | 'S2' | 'S2L' | 'project';
+}
+export interface SupportTicketListParams {
+    page?: number;
+    pageSize?: number;
+    status?: string;
+    priority?: string;
+    tier?: string;
+    keyword?: string;
+    scope?: 'mine' | 'all';
+}
+export interface SupportTicketListResponse {
+    items: SupportTicket[];
+    page: number;
+    pageSize: number;
+    total: number;
+}
+export declare function listSupportTickets(params?: SupportTicketListParams): Promise<SupportTicketListResponse>;
+export declare function getSupportTicket(id: string): Promise<SupportTicket>;
+export declare function createSupportTicket(input: CreateSupportTicketInput): Promise<SupportTicket>;
+export interface SupportEvent {
+    id: number;
+    ticketId: number;
+    eventType: string;
+    fromStatus: string | null;
+    toStatus: string;
+    operatorId: number;
+    note: string | null;
+    createdAt: string;
+}
+export declare function getSupportEvents(id: string): Promise<SupportEvent[]>;
+export type SupportTransitionTarget = 'pending_evaluation' | 'claimed' | 'processing' | 'pending_rd_acceptance' | 'pending_review' | 'closed' | 'cancelled';
+export declare function transitionTicket(id: string, to: SupportTransitionTarget, note?: string): Promise<unknown>;
+export declare function claimSupportTicket(id: string): Promise<unknown>;
+export declare function startSupportTicket(id: string): Promise<unknown>;
+export declare function submitSupportAcceptance(id: string, evidence: {
+    rootCause: string;
+    action: string;
+    verification: string;
+}): Promise<unknown>;
+export declare function approveTier(id: string, approve: boolean, reason?: string): Promise<unknown>;
+export declare function confirmSupportTicket(id: string): Promise<unknown>;
+export declare function reopenSupportTicket(id: string, reason: string): Promise<unknown>;
+export declare function evaluateTier(id: string, tier?: 'S1' | 'S2' | 'S2L'): Promise<unknown>;
+
+// apps/web/src/api/tasks.ts
+export interface Task {
+    id: number;
+    taskNo: string;
+    title: string;
+    status: string;
+    priority: string;
+    dueDate: string;
+    progress: number;
+    category: string;
+    planDays: number;
+    ownerName: string;
+    periodMonth: string;
+}
+export interface TaskListParams {
+    page?: number;
+    pageSize?: number;
+    sort?: string;
+    status?: string;
+    month?: string;
+}
+export interface TaskOwnerOption {
+    id: number;
+    displayName: string;
+    orgUnitName: string | null;
+    roles: string[];
+}
+export interface TaskDetail extends Task {
+    ownerId: number;
+    startDate: string;
+    fixedPoints: number;
+    isCrossMonth: boolean;
+    dod?: Array<{
+        name: string;
+        criteria: string;
+        evidence: string;
+    }>;
+    monthAllocs?: Array<{
+        month: string;
+        planDays: number;
+        prepaidPoints: number;
+    }>;
+    blockedReason?: string;
+    blockedFollowUpDate?: string;
+}
+export declare function listMyTasks(params?: TaskListParams): Promise<{
+    items: Task[];
+    page: number;
+    pageSize: number;
+    total: number;
+}>;
+export declare function listTasks(params?: TaskListParams & {
+    owner?: 'me' | 'all';
+}): Promise<{
+    items: Task[];
+    page: number;
+    pageSize: number;
+    total: number;
+}>;
+export declare function getTask(id: string): Promise<Task>;
+export declare function getTaskDetail(id: string): Promise<TaskDetail>;
+export declare function updateProgress(id: string, progress: number): Promise<Task>;
+export declare function transitionTask(id: string, to: string, reason?: string): Promise<Task>;
+export declare function blockTask(id: string, reason: string, followUpDate: string): Promise<Task>;
+export declare function unblockTask(id: string): Promise<Task>;
+export declare function submitForAcceptance(id: string): Promise<Task>;
+export declare function listOwnerOptions(): Promise<TaskOwnerOption[]>;
+export interface CreateTaskInput {
+    title: string;
+    category: string;
+    workTypeCode: string;
+    priority: string;
+    ownerId: number;
+    startDate: string;
+    dueDate: string;
+    planDays: number;
+    dod: Array<{
+        deliverable: string;
+        criteria: string;
+        evidenceReq: string;
+    }>;
+    isCrossMonth: boolean;
+    monthAllocs?: Array<{
+        month: string;
+        planDays: number;
+    }>;
+}
+export declare function createTask(input: CreateTaskInput): Promise<Task>;
+
+// apps/web/src/api/users.ts
+export interface User {
+    id: number;
+    username: string;
+    displayName: string;
+    email: string | null;
+    phone: string | null;
+    status: 'active' | 'disabled';
+    primaryRoleId: number | null;
+    primaryRoleCode: string | null;
+    kpiRoleId: number | null;
+    kpiRoleCode: string | null;
+    orgUnitId: number | null;
+    orgUnitName: string | null;
+    wecomUserid: string | null;
+    mustChangePassword: boolean;
+    createdAt: string;
+}
+export interface UserListParams {
+    page?: number;
+    pageSize?: number;
+    keyword?: string;
+    status?: string;
+}
+export interface UserListResponse {
+    items: User[];
+    page: number;
+    pageSize: number;
+    total: number;
+}
+export interface CreateUserInput {
+    username: string;
+    display_name: string;
+    email?: string;
+    phone?: string;
+    password: string;
+    primary_role_id: number;
+    kpi_role_id?: number;
+    org_unit_id?: number;
+    wecom_userid?: string;
+}
+export interface UpdateUserInput {
+    display_name?: string;
+    email?: string | null;
+    phone?: string | null;
+    primary_role_id?: number;
+    kpi_role_id?: number | null;
+    org_unit_id?: number | null;
+    wecom_userid?: string | null;
+    status?: 'active' | 'disabled';
+}
+export declare function listUsers(params?: UserListParams): Promise<UserListResponse>;
+export declare function getUser(id: number): Promise<User>;
+export declare function createUser(data: CreateUserInput): Promise<User>;
+export declare function updateUser(id: number, data: UpdateUserInput): Promise<User>;
+export declare function setUserStatus(id: number, status: 'active' | 'disabled'): Promise<User>;
+export declare function resetUserPassword(id: number): Promise<{
+    temporaryPassword: string;
+}>;
+
+// apps/web/src/api/work-types.ts
+export interface DodTemplateItem {
+    deliverable: string;
+    criteria: string;
+    evidenceReq: string;
+}
+export interface WorkType {
+    id: number;
+    code: string;
+    name: string;
+    category: string;
+    fixedPoints: number;
+    defaultDays: number;
+    acceptMode: string;
+    dodTemplate: DodTemplateItem[];
+    isSystem?: boolean;
+    isActive?: boolean;
+}
+export declare function listWorkTypes(): Promise<WorkType[]>;
+export declare function listWorkTypeOptions(): Promise<WorkType[]>;
+export interface CreateWorkTypeInput {
+    code: string;
+    category: string;
+    name: string;
+    fixedPoints: number;
+    defaultDays: number;
+    acceptMode: string;
+}
+export declare function createWorkType(data: CreateWorkTypeInput): Promise<WorkType>;
+export interface UpdateWorkTypeInput {
+    name?: string;
+    fixedPoints?: number;
+    defaultDays?: number;
+    acceptMode?: string;
+    isActive?: boolean;
+}
+export declare function updateWorkType(id: number, data: UpdateWorkTypeInput): Promise<WorkType>;
+export declare function deleteWorkType(id: number): Promise<void>;
+
+// apps/web/src/components/acceptance/acceptanceApi.ts
+export interface AcceptanceAttachment {
+    id: string;
+    originalName: string;
+    mime: string;
+    size: number;
+    downloadUrl: string;
+}
+export interface AcceptanceQueueItem {
+    taskId: string;
+    taskNo: string;
+    title: string;
+    ownerId: string;
+    ownerName: string;
+    category: string;
+    workTypeCode: string;
+    submittedAt: string | null;
+    evidenceText: string;
+    evidenceVersion: number;
+    attachments: AcceptanceAttachment[];
+    isSelfReview: boolean;
+    sampled: boolean;
+    dueAt: string;
+}
+export declare function getQueue(params: {
+    page?: number;
+    pageSize?: number;
+    status?: string;
+}): Promise<{
+    items: AcceptanceQueueItem[];
+    page: number;
+    pageSize: number;
+    total: number;
+}>;
+export declare function batchPass(taskIds: string[]): Promise<{
+    accepted: number;
+    excludedSelf: number;
+    excludedSelfTaskIds: string[];
+}>;
+export declare function passTask(taskId: string): Promise<unknown>;
+export declare function rejectTask(taskId: string, reason: string): Promise<unknown>;
+export declare function getEvidence(taskId: string): Promise<{
+    text: string;
+    version: number;
+    attachments: AcceptanceAttachment[];
+}>;
+export declare function downloadAttachment(attachmentId: string): void;
+
+// apps/web/src/components/base/index.ts
+export { default as BaseButton } from './BaseButton.vue';
+export { default as BaseTag } from './BaseTag.vue';
+export { default as BaseCard } from './BaseCard.vue';
+export { default as BaseStatCard } from './BaseStatCard.vue';
+export { default as BaseEmpty } from './BaseEmpty.vue';
+export { default as BaseLoading } from './BaseLoading.vue';
+export { default as BaseError } from './BaseError.vue';
+export { default as BaseModal } from './BaseModal.vue';
+export { default as BaseToast } from './BaseToast.vue';
+export { default as BaseSkeleton } from './BaseSkeleton.vue';
+export { default as PageHeader } from './PageHeader.vue';
+
+// apps/web/src/composables/usePermission.ts
+export declare function usePermission(): {
+    hasPermission: (code: string) => boolean;
+    permissions: import("vue").ComputedRef<string[]>;
+};
+
+// apps/web/src/config/menu.ts
+export interface MenuItem {
+    key: string;
+    label: string;
+    icon?: string;
+    path: string;
+    permission?: string;
+    children?: MenuItem[];
+    hidden?: boolean;
+}
+export declare const menuItems: MenuItem[];
+
+// apps/web/src/main.ts
+import './styles/tokens.css';
+import './styles/themes.css';
+import './styles/base.css';
+
+// apps/web/src/router/index.ts
+import { type RouteRecordRaw, type RouterHistory } from 'vue-router';
+export declare const routes: RouteRecordRaw[];
+export declare function createAppRouter(history: RouterHistory): import("vue-router").Router;
+export declare const router: import("vue-router").Router;
+declare module 'vue-router' {
+    interface RouteMeta {
+        title?: string;
+        public?: boolean;
+        permission?: string;
+        requiresAuth?: boolean;
+    }
+}
+
+// apps/web/src/stores/index.ts
+/**
+ * 创建 Pinia 实例。应用入口与测试共用同一工厂，避免全局单例污染。
+ */
+export declare function createAppPinia(): import("pinia").Pinia;
+
+// apps/web/src/stores/session.ts
+import type { RoleCode } from '@rdw/shared';
+import { type LoginPayload } from '../api/auth';
+export interface SessionUser {
+    id: number;
+    username: string;
+    displayName: string;
+    mustChangePassword: boolean;
+}
+export declare const useSessionStore: import("pinia").StoreDefinition<"session", {
+    user: SessionUser | null;
+    roles: RoleCode[];
+    permissions: string[];
+    scopes: Record<string, string>;
+    loading: boolean;
+}, {
+    isLoggedIn: (state: {
+        user: {
+            id: number;
+            username: string;
+            displayName: string;
+            mustChangePassword: boolean;
+        } | null;
+        roles: any;
+        permissions: string[];
+        scopes: Record<string, string>;
+        loading: boolean;
+    } & import("pinia").PiniaCustomStateProperties<{
+        user: SessionUser | null;
+        roles: RoleCode[];
+        permissions: string[];
+        scopes: Record<string, string>;
+        loading: boolean;
+    }>) => boolean;
+}, {
+    fetchMe(): Promise<void>;
+    login(payload: LoginPayload): Promise<void>;
+    logout(): Promise<void>;
+    hasPermission(code: string): boolean;
+}>;
+
+// apps/web/src/stores/theme.ts
+export declare const THEME_STORAGE_KEY = "rdw-theme";
+export declare const DEFAULT_THEME = "light";
+export declare const THEME_OPTIONS: readonly [{
+    readonly value: "light";
+    readonly label: "浅色";
+}, {
+    readonly value: "dark";
+    readonly label: "深色";
+}];
+export type ThemeValue = (typeof THEME_OPTIONS)[number]['value'];
+export declare const useThemeStore: import("pinia").StoreDefinition<"theme", {
+    theme: "light" | "dark";
+}, {}, {
+    setTheme(theme: string): void;
+    initTheme(): void;
+}>;
+
+// packages/shared/src/calendar/index.ts
+/**
+ * 工作日历纯函数模块。
+ *
+ * 时区固定 Asia/Shanghai，但日期字符串（YYYY-MM-DD）无时区信息，
+ * 统一按 UTC 计算，避免本地时区影响。
+ * 所有函数均为纯函数，不依赖外部状态。
+ */
+/** 判断某日期是否为工作日。 */
+export declare function isWorkday(date: string, holidays: string[], workdays: string[]): boolean;
+/** 计算某月的工作日数量。 */
+export declare function workdaysInMonth(month: string, holidays: string[], workdays: string[]): number;
+/** 返回某月第 n 个工作日的日期字符串，不存在则抛出错误。 */
+export declare function nthWorkday(month: string, n: number, holidays: string[], workdays: string[]): string;
+/** 从 date 开始（不含当天），向后数 n 个工作日，返回结果日期字符串。 */
+export declare function addWorkdays(date: string, n: number, holidays: string[], workdays: string[]): string;
+
+// packages/shared/src/engine/acceptance.ts
+/**
+ * 验收规则纯函数引擎。
+ * 不依赖 Nest、不访问数据库，输入输出均为普通对象。
+ */
+/** 任务类别。 */
+export type TaskCategory = 'A' | 'B' | 'C' | 'D' | 'W4';
+/** 任务优先级。 */
+export type TaskPriority = 'P0' | 'P1' | 'P2' | 'P3';
+/** 工作类型代码。 */
+export type WorkTypeCode = string;
+/** 验收模式。 */
+export type AcceptanceMode = 'full' | 'sample';
+/** 验收结果。 */
+export type AcceptanceResult = 'pass' | 'fail' | 'auto_pass';
+/** 验收任务输入模型。 */
+export interface AcceptanceTask {
+    id: string;
+    ownerId: string;
+    reviewerId: string;
+    category: TaskCategory;
+    priority: TaskPriority;
+    workTypeCode: WorkTypeCode;
+    evidenceText: string;
+    isSampled: boolean;
+}
+/** 批量验收结果。 */
+export interface BatchAcceptanceResult {
+    acceptedIds: string[];
+    excludedIds: string[];
+    excludedCount: number;
+}
+/** 验收人映射输入。 */
+export interface ReviewerMappingInput {
+    reviewerRole: 'engineer' | 'group_leader' | 'manager' | 'boss';
+    taskOwnerRole: 'engineer' | 'group_leader' | 'manager' | 'boss';
+    /** BOSS 审经理时可指定的验收人 id。 */
+    designatedUserId?: string;
+}
+/** 验收人映射结果。 */
+export interface ReviewerMappingResult {
+    reviewerRole: 'group_leader' | 'manager' | 'boss' | 'designated';
+    designatedUserId?: string;
+}
+/**
+ * 批量验收：自动排除负责人等于审核人的任务。
+ * 返回可验收任务 id、被排除任务 id 与排除数量。
+ */
+export declare function batchAccept(tasks: AcceptanceTask[], reviewerId: string): BatchAcceptanceResult;
+/**
+ * 校验证据说明长度（按字符数，含中文）。
+ * 达到最小长度返回 true，否则返回 false。
+ */
+export declare function validateEvidenceLength(text: string, minLength?: number): boolean;
+/**
+ * 确定性抽检决定。
+ * 使用 SHA-256 前 8 位十六进制转数字取模，同一 taskId 与 seed 结果稳定。
+ */
+export declare function decideSampling(taskId: string, seed: string, sampleRate?: number): boolean;
+/**
+ * 未抽中任务到验收截止时间返回 auto_pass，否则返回 fail。
+ */
+export declare function autoPassDue(task: AcceptanceTask, now: Date, dueDate: Date): AcceptanceResult;
+/**
+ * 验收人映射规则：
+ * - 组长审工程师 → 经理
+ * - 经理审组长 → BOSS
+ * - BOSS 审经理 → 经理或指定人（传入 designatedUserId 时返回指定人）
+ * - 组长审经理 → 抛出异常
+ */
+export declare function mapReviewer(input: ReviewerMappingInput): ReviewerMappingResult;
+/**
+ * 验收模式判定：
+ * - A_L、B_S2L、C 长文档、P0/P1 优先级为 full
+ * - 其余为 sample
+ *
+ * C 长文档判定：类别为 C 且工作类型代码包含 'LONG'（如 C_LONG）。
+ */
+export declare function determineAcceptanceMode(task: AcceptanceTask): AcceptanceMode;
+
+// packages/shared/src/engine/capacity.ts
+/**
+ * 容量、缓冲、负荷与 WIP 预警纯函数模块。
+ *
+ * 所有函数均为纯函数，不依赖 Nest、不访问数据库、
+ * 不读取环境变量、不使用 Date。
+ */
+/** 将数值四舍五入到 0.5 颗粒。 */
+export declare function roundToHalf(value: number): number;
+/** 计算标准容量、缓冲与总容量。 */
+export declare function computeCapacity(workdays: number, bufferRatio?: number): {
+    standardCapacity: number;
+    buffer: number;
+    totalCapacity: number;
+};
+/** 计算负荷率，保留两位小数；标准容量为 0 时返回 0。 */
+export declare function computeLoadRate(plannedDays: number, standardCapacity: number): number;
+/** 根据负荷率与连续超 110% 周数返回预警级别。 */
+export declare function getLoadWarning(loadRate: number, consecutiveWeeksOver110: number): {
+    level: 'none' | 'warning' | 'danger';
+    mustReduce: boolean;
+};
+/** 根据 WIP 数量返回预警级别与提示文案。 */
+export declare function getWipWarning(wip: number): {
+    level: 'none' | 'warning' | 'confirm';
+    message: string;
+};
+
+// packages/shared/src/engine/cross-month.ts
+/**
+ * 跨月预分与补足纯函数引擎。
+ *
+ * 舍入规则依据 ADR-0007：预分每月四舍五入到 0.1，
+ * 验收通过月补足剩余分值，使合计恰好等于任务总分 P。
+ * 本模块不依赖 Nest、数据库或 Clock。
+ */
+/** 四舍五入到 0.1，加入极小值避免浮点边界误差。 */
+export declare function round1(x: number): number;
+/**
+ * 计算各月预分。
+ * Dm 非空且每项大于 0；各月人天之和必须等于总人天 D（容差 1e-9）。
+ */
+export declare function prepayPlan(P: number, D: number, Dm: number[]): {
+    months: number[];
+    totalPrepaid: number;
+};
+/**
+ * 计算验收结算月发放。
+ * - acceptedMonthIndex === -1：验收不通过，保留已预分，不补尾款。
+ * - acceptedMonthIndex === 0：第 1 月即通过，第 1 月发 P，后续不再发。
+ * - acceptedMonthIndex === k（1 ≤ k < Dm.length）：前 k 月保留预分，
+ *   第 k 月补足到 P，k 之后为 0，合计恒为 P。
+ */
+export declare function settleMonth(P: number, D: number, Dm: number[], acceptedMonthIndex: number, prepaidMonths: number[]): {
+    months: number[];
+    total: number;
+};
+/**
+ * 取消任务时冲销已预分。
+ * 返回的取消月为负的冲销合计，月度总分是否小于 0 由调用方取 max(0, …) 兜底。
+ */
+export declare function cancelMonth(P: number, D: number, Dm: number[], cancelledMonthIndex: number, prepaidMonths: number[]): {
+    months: number[];
+    reversed: number;
+    total: number;
+};
+/**
+ * 跨月预分校验：返回预分上限、累计预分，以及是否需要经理复盘。
+ */
+export declare function validateCrossMonth(P: number, D: number, Dm: number[]): {
+    needsReview: boolean;
+    maxPrepaid: number;
+    totalPrepaid: number;
+};
+
+// packages/shared/src/engine/cycle-change.ts
+/**
+ * 周期变更规则纯函数模块。
+ *
+ * 不依赖 Nest、不访问数据库，仅依赖 packages/shared/src/calendar 的工作日纯函数。
+ * 错误码中 RULE_CYCLE_EXTENSION_TOO_LONG、RULE_CYCLE_APPROVER_INVALID、
+ * RULE_CYCLE_SELF_ADJUST 当前未进入 errors.ts 的 ERROR_CODES，
+ * 按任务卡要求直接使用字符串字面量。
+ */
+/** 本模块使用的角色代码。 */
+export type RoleCode = 'engineer' | 'lead' | 'manager' | 'boss';
+export interface CycleChangeRequest {
+    taskId: string;
+    applicantRole: RoleCode;
+    applicantUserId: string;
+    ownerUserId: string;
+    reason: string;
+    newDueDate: string;
+    currentDueDate: string;
+    previousRequestCount: number;
+    taskStatus: 'active' | 'pending' | 'accepted' | 'cancelled' | 'blocked';
+    isEffective: boolean;
+    hasLead: boolean;
+}
+export interface CycleChangeDecision {
+    allowed: boolean;
+    errorCode?: string;
+    approverRole?: RoleCode;
+    approverUserId?: string;
+}
+export interface DirectAdjustRequest {
+    taskId: string;
+    actorRole: RoleCode;
+    actorUserId: string;
+    ownerUserId: string;
+    reason: string;
+    newDueDate: string;
+    currentDueDate: string;
+}
+export interface DirectAdjustDecision {
+    allowed: boolean;
+    errorCode?: string;
+}
+/**
+ * 校验周期变更申请。
+ *
+ * 规则顺序：
+ * R-CYCLE-10 次数上限
+ * R-CYCLE-11 已生效任务锁定
+ * R-CYCLE-12 原因长度
+ * R-CYCLE-13 顺延工作日上限
+ * R-CYCLE-15 任务状态
+ * R-CYCLE-14 审批人选择
+ */
+export declare function validateCycleChangeRequest(req: CycleChangeRequest): CycleChangeDecision;
+/**
+ * 校验上级直接调整周期。
+ *
+ * 规则顺序：
+ * 1. 必须有足够长的原因
+ * 2. 自己的任务不可直接调整，BOSS 例外
+ */
+export declare function validateDirectAdjust(req: DirectAdjustRequest): DirectAdjustDecision;
+
+// packages/shared/src/engine/insert-buffer.ts
+/**
+ * 插单缓冲与 P3 延后建议纯函数模块。
+ *
+ * 所有函数均为纯函数，不依赖 Nest、不访问数据库、
+ * 不读取环境变量、不使用 Date。
+ */
+/** 参与插单缓冲计算的任务信息。 */
+export interface TaskForInsertBuffer {
+    id: string;
+    priority: 'P0' | 'P1' | 'P2' | 'P3';
+    isFixedCommitment: boolean;
+    ownerId: string;
+    /** 截止日期，格式 YYYY-MM-DD；无截止日期时省略。 */
+    dueDate?: string;
+}
+/** 插单缓冲计算输入。 */
+export interface InsertBufferInput {
+    /** 溢出人天，正数。 */
+    overflowDays: number;
+    /** 缓冲上限工作日数，默认 5。 */
+    maxBufferDays?: number;
+    tasks: TaskForInsertBuffer[];
+}
+/** P3 延后建议。 */
+export interface P3DelaySuggestion {
+    taskId: string;
+    reason: string;
+}
+/**
+ * 计算建议延后的工作日数 X。
+ * 公式：X = min(ceil(overflowDays), maxBufferDays)。
+ * 若 overflowDays <= 0 返回 0。
+ */
+export declare function computeInsertBuffer(input: InsertBufferInput): number;
+/**
+ * 返回建议延后的 P3 任务列表。
+ * 规则：
+ * - 仅考虑 priority === 'P3' 的任务；
+ * - 排除 isFixedCommitment === true 的任务；
+ * - 排除 ownerId === operatorId 的任务；
+ * - 按 dueDate 升序排序（无 dueDate 的排最后），取前 X 个。
+ */
+export declare function suggestP3Delay(input: InsertBufferInput, operatorId: string): P3DelaySuggestion[];
+
+// packages/shared/src/engine/kpi.ts
+/**
+ * KPI 结算分与等级纯函数模块。
+ *
+ * 不依赖 Nest、不访问数据库，仅依赖 packages/shared 内已有类型。
+ * 数值计算使用 number，保留两位小数。
+ */
+/** A/B/C/D 四类实得分。 */
+export interface KpiInput {
+    a: number;
+    b: number;
+    c: number;
+    d: number;
+}
+/** KPI 等级区间。 */
+export interface KpiBand {
+    grade: string;
+    min: number;
+    max: number;
+}
+/** KPI 角色配置。 */
+export interface KpiRoleConfig {
+    code: string;
+    floor: KpiInput;
+    cap: KpiInput;
+    redeemableTotal: number;
+    bands: KpiBand[];
+}
+/** KPI 计算结果。 */
+export interface KpiResult {
+    raw: number;
+    capped: number;
+    kpi: number;
+    grade: string;
+    passed: boolean;
+    reason?: string;
+}
+/** 校验配置，返回错误列表（空数组表示合法）。 */
+export declare function validateKpiConfig(config: KpiRoleConfig): string[];
+/**
+ * 计算 KPI 结算分与等级。
+ *
+ * 规则：
+ * 1. 配置非法时抛出 Error（错误信息中文，包含具体字段名）。
+ * 2. raw = a + b + c + d。
+ * 3. capped = min(a, a.cap) + min(b, b.cap) + min(c, c.cap) + min(d, d.cap)。
+ * 4. kpi = min(capped, redeemableTotal)。
+ * 5. 等级判定：遍历 bands，找到 min <= kpi <= max 的区间，取 grade；
+ *    若 kpi 不在任何区间，grade 为 '未达标'。
+ * 6. passed：四类中任一类实得分低于该类 floor 时，passed = false，
+ *    reason 为 '未达标'；否则 passed = true。
+ */
+export declare function computeKpi(input: KpiInput, config: KpiRoleConfig): KpiResult;
+
+// packages/shared/src/engine/plan-validation.ts
+/**
+ * 计划校验与特殊月调整纯函数模块。
+ *
+ * 所有函数均为纯函数，不依赖 Nest、不访问数据库、
+ * 不读取环境变量、不使用 Date。
+ */
+export type PlanSeverity = 'block' | 'warning' | 'info';
+export interface PlanIssue {
+    code: string;
+    severity: PlanSeverity;
+    message: string;
+    details?: Record<string, unknown>;
+}
+export interface PlanTaskInput {
+    category: 'A' | 'B' | 'C' | 'D' | 'W4';
+    hasDod: boolean;
+    priority?: 'P0' | 'P1' | 'P2' | 'P3';
+    isPrimary?: boolean;
+    planDays?: number;
+}
+export interface SpecialMonthInput {
+    leaveDays?: number;
+    isNewHireMonth?: number;
+    isAssaultMonth?: boolean;
+    isExempt?: boolean;
+}
+export interface PlanValidationInput {
+    tasks: PlanTaskInput[];
+    specialMonth?: SpecialMonthInput;
+    capacity?: {
+        standard: number;
+        buffer: number;
+    };
+    nonScoringRatio?: number;
+    loadRatio?: number;
+}
+/** 校验月度计划，返回阻断、警告与提示信息列表。 */
+export declare function validatePlan(input: PlanValidationInput): PlanIssue[];
+/** 校验特殊月标记，返回提示信息列表。 */
+export declare function validateSpecialMonth(input: SpecialMonthInput): PlanIssue[];
+
+// packages/shared/src/engine/points.ts
+/**
+ * 积分聚合（TK-21），规则依据 docs/requirements.md：
+ * - R-A-02：A 完成率 = A 实得 ÷ max(A 计划分, A 目标)；A 占比 = A 实得 ÷ 个人总分；
+ *   A 计划分 < A 目标 80% 提示「计划不足」。
+ * - R-B-04：B 最低 5；低支持月（经理确认）B 按 5 计。
+ * - R-POINT-01：两档反馈。关注 = A 完成率<60% 或 A 占比<50% 或 B<5 或 C 个人<4
+ *   或 D=0 或同类问题当月≥2 次；否则正常。「异常」档本期不生成。
+ * - R-XM-04：月度总分最低 0。
+ */
+export type FeedbackLevel = 'normal' | 'attention';
+export type AttentionReason = 'A_RATE_LOW' | 'A_SHARE_LOW' | 'B_BELOW_MIN' | 'C_PERSONAL_BELOW_MIN' | 'D_ZERO' | 'REPEAT_ISSUE';
+export interface PointsInput {
+    A: number;
+    B: number;
+    C: number;
+    D: number;
+    APlan: number;
+    ATarget: number;
+    /** C 个人分；缺省时取 C */
+    CPersonal?: number;
+    /** 经理已确认的低支持月 */
+    lowSupportMonth?: boolean;
+    /** 同类问题当月出现次数 */
+    repeatIssueCount?: number;
+}
+export interface PointsResult {
+    total: number;
+    /** 实际计入的 B（低支持月按 5） */
+    effectiveB: number;
+    /** 百分比，1 位小数 */
+    aRate: number;
+    aShare: number;
+    feedback: FeedbackLevel;
+    reasons: AttentionReason[];
+    planTooLow: boolean;
+    /** 预计 A 完成率 = A 计划分 ÷ A 目标，封顶 100% */
+    estimatedARate: number;
+}
+export declare const POINT_THRESHOLDS: {
+    readonly aRateMin: 60;
+    readonly aShareMin: 50;
+    readonly bMin: 5;
+    readonly cPersonalMin: 4;
+    readonly planRatioMin: 0.8;
+    readonly repeatIssueMax: 2;
+};
+export declare function aggregatePoints(input: PointsInput): PointsResult;
+
+// packages/shared/src/engine/realtime.ts
+/**
+ * 实时分数四层纯函数引擎（TK-23）。
+ *
+ * 不依赖 Nest、不访问数据库、不读取环境变量、不使用 Clock。
+ * 每个任务按唯一一条分支计算 TaskLayerShare，再汇总四层与类别封顶。
+ */
+export type RealtimeCategory = 'A' | 'B' | 'C' | 'D';
+export type RealtimeStatus = 'draft' | 'todo' | 'active' | 'blocked' | 'pending' | 'accepted' | 'rejected' | 'cancelled' | 'closed';
+export interface RealtimeTaskInput {
+    id: string;
+    category: RealtimeCategory;
+    status: RealtimeStatus;
+    /** 任务总分 P（固定分）。 */
+    planPoints: number;
+    /** 是否在本月计划内；未计划任务不进 estimatedMax。 */
+    isPlanned: boolean;
+    acceptanceResult: 'pass' | 'fail' | 'auto_pass' | null;
+    /** 跨月任务信息：以前月份已预分合计、本月预分。 */
+    crossMonth?: {
+        prepaidBefore: number;
+        prepaidThisMonth: number;
+    };
+}
+export interface RealtimeInput {
+    /** 当前月份，格式 YYYY-MM。 */
+    currentMonth: string;
+    /** 以前月份已发布结算的分数，由上游从结算表查好传入。 */
+    settledPrevious: number;
+    /** A/B/C/D 计划分，用于 estimatedMax 封顶。 */
+    planCap?: Partial<Record<RealtimeCategory, number>>;
+    tasks: readonly RealtimeTaskInput[];
+}
+export interface TaskLayerShare {
+    id: string;
+    confirmed: number;
+    pending: number;
+    estimatedMax: number;
+}
+export interface RealtimeLayers {
+    settled: number;
+    confirmed: number;
+    pending: number;
+    estimatedMax: number;
+    total: number;
+    perTask: TaskLayerShare[];
+}
+export declare function computeRealtimeLayers(input: RealtimeInput): RealtimeLayers;
+
+// packages/shared/src/engine/suggestions.ts
+export type SuggestionScope = 'personal' | 'manager';
+export type SuggestionFrequency = 'daily' | 'weekly' | 'monthly';
+export interface RuleCondition {
+    field: string;
+    operator: 'lt' | 'lte' | 'gt' | 'gte' | 'eq' | 'neq';
+    threshold: number;
+}
+export interface SuggestionRule {
+    code: string;
+    name: string;
+    scope: SuggestionScope;
+    priority: number;
+    frequency: SuggestionFrequency;
+    maxPerUser: number;
+    enabled: boolean;
+    condition: RuleCondition;
+    prompt: string;
+    outputConstraint: {
+        allowedActions: string[];
+        mustReferenceRule: boolean;
+        mustHaveTarget: boolean;
+        maxItems: number;
+    };
+}
+export interface SuggestionInput {
+    userId: string;
+    month: string;
+    isManager?: boolean;
+    points: {
+        a: number;
+        b: number;
+        c: number;
+        d: number;
+        total: number;
+        aRate: number;
+        aShare: number;
+        feedback: string;
+    };
+    capacity: {
+        workdays: number;
+        standardCapacity: number;
+        buffer: number;
+        loadRate: number;
+        wip: number;
+    };
+    tasks: Array<{
+        id: string;
+        title: string;
+        category: 'A' | 'B' | 'C' | 'D';
+        status: string;
+        dueDate: string;
+        priority: 'P0' | 'P1' | 'P2' | 'P3';
+        ownerId: string;
+    }>;
+    overdueCount?: number;
+    blockedCount?: number;
+    planTooLow?: boolean;
+}
+export interface Suggestion {
+    id: string;
+    ruleCode: string;
+    ruleName: string;
+    priority: number;
+    source: 'rule';
+    title: string;
+    description: string;
+    targetType: 'task' | 'plan' | 'capacity' | 'points';
+    targetId?: string;
+    expectedPoints: number;
+    gap: number;
+    action: string;
+    createdAt: string;
+}
+export declare const PRESET_SUGGESTION_RULES: SuggestionRule[];
+export declare function generateSuggestions(input: SuggestionInput, rules: SuggestionRule[], now?: Date): Suggestion[];
+
+// packages/shared/src/enums.ts
+/**
+ * 公共枚举定义（依据 requirements §3.1）。
+ * 全部使用 as const 数组 + 派生类型，便于运行时遍历与类型收窄。
+ */
+/** 角色代码。 */
+export declare const ROLE_CODES: readonly ["boss", "manager", "group_leader", "engineer", "sales_ops"];
+export type RoleCode = (typeof ROLE_CODES)[number];
+/** 数据范围。 */
+export declare const DATA_SCOPES: readonly ["self", "group", "team", "related", "all"];
+export type DataScope = (typeof DATA_SCOPES)[number];
+/** 任务状态。 */
+export declare const TASK_STATUSES: readonly ["draft", "todo", "active", "blocked", "pending", "accepted", "rejected", "cancelled", "closed"];
+export type TaskStatus = (typeof TASK_STATUSES)[number];
+/** 工作类别。 */
+export declare const WORK_CATEGORIES: readonly ["A", "B", "C", "D", "W4"];
+export type WorkCategory = (typeof WORK_CATEGORIES)[number];
+/** 优先级。 */
+export declare const PRIORITIES: readonly ["P0", "P1", "P2", "P3"];
+export type Priority = (typeof PRIORITIES)[number];
+
+// packages/shared/src/errors.ts
+/**
+ * 统一错误码定义。
+ *
+ * 单一来源为 docs/api/openapi.yaml 的 components.schemas.ErrorCode.enum；
+ * 本文件的 ERROR_CODES 必须与其完全一致（含顺序），由 errors.spec.ts 校验。
+ */
+export declare const ERROR_CODES: readonly ["VALIDATION_FAILED", "AUTH_UNAUTHENTICATED", "AUTH_INVALID_CREDENTIALS", "AUTH_LOCKED", "AUTH_PASSWORD_WEAK", "AUTH_MUST_CHANGE_PASSWORD", "PERM_FORBIDDEN", "PERM_SCOPE_DENIED", "PERM_SELF_REVIEW", "NOT_FOUND", "CONFLICT_DUPLICATE", "CONFLICT_CLAIMED", "CONFLICT_VERSION", "CONFLICT_ROLE_IN_USE", "CONFLICT_ROLE_HAS_HISTORY", "FILE_TOO_LARGE", "FILE_TYPE_NOT_ALLOWED", "RULE_DOD_REQUIRED", "RULE_EVIDENCE_TOO_SHORT", "RULE_EVIDENCE_INCOMPLETE", "RULE_EVIDENCE_LOCKED", "RULE_REASON_REQUIRED", "RULE_CYCLE_REASON_TOO_SHORT", "RULE_CYCLE_LIMIT_REACHED", "RULE_CYCLE_LOCKED", "RULE_CYCLE_EXTENSION_TOO_LONG", "RULE_CYCLE_APPROVER_INVALID", "RULE_CYCLE_SELF_ADJUST", "RULE_TASK_STATE_INVALID", "RULE_SUPPORT_EVIDENCE_REQUIRED", "RULE_SUPPORT_CONFIRM_WINDOW_CLOSED", "RULE_SUPPORT_REOPEN_WINDOW_CLOSED", "RULE_SUPPORT_DUPLICATE", "RULE_SUPPORT_ALREADY_CONVERTED", "RULE_SUGGESTION_CANNOT_IGNORE", "RULE_PERIOD_LOCKED", "RULE_SETTLEMENT_PUBLISHED", "RULE_APPEAL_WINDOW_CLOSED", "RULE_LAST_BOSS", "RULE_ROLE_IMMUTABLE", "RULE_PLAN_NOT_CONFIRMED", "RULE_PLAN_VALIDATION_FAILED", "RULE_PLAN_ALREADY_LOCKED", "RULE_PLAN_OBJECTION_REASON_REQUIRED", "RULE_INIT_REQUIRED", "RATE_LIMITED", "AI_DISABLED", "AI_PROVIDER_ERROR", "INTERNAL_ERROR"];
+export type ErrorCode = (typeof ERROR_CODES)[number];
+/** 每个错误码的默认中文文案，可直接展示给用户。 */
+export declare const ERROR_MESSAGES_ZH: Record<ErrorCode, string>;
+/** 每个错误码对应的 HTTP 状态码（依据 plan-core §8.3）。 */
+export declare const ERROR_HTTP_STATUS: Record<ErrorCode, number>;
+
+// packages/shared/src/index.ts
+export declare const SHARED_VERSION = "0.0.0";
+export * from './errors.js';
+export * from './enums.js';
+export { DEFAULT_ROLE_PERMISSIONS, DEFAULT_ROLE_DATA_SCOPES } from './role-default-permissions.js';
+export * from './engine/kpi.js';
+export * from './engine/plan-validation.js';
+export { resolveEffectivePermissions } from './permissions/resolve.js';
+export type { PermissionCode, RoleLike, UserRoleLike, PermissionOverride, ScopeOverride, PermissionContext, ResolvedPermissions, } from './permissions/types.js';
+export * from './engine/acceptance.js';
+export * from './engine/capacity.js';
+export * from './engine/cross-month.js';
+export { validateCycleChangeRequest, validateDirectAdjust } from './engine/cycle-change.js';
+export type { CycleChangeRequest, CycleChangeDecision, DirectAdjustRequest, DirectAdjustDecision, } from './engine/cycle-change.js';
+export * from './engine/insert-buffer.js';
+export * from './engine/points.js';
+export * from './engine/suggestions.js';
+export { computeRealtimeLayers } from './engine/realtime.js';
+export type { RealtimeCategory, RealtimeStatus, RealtimeTaskInput, RealtimeInput, RealtimeLayers, TaskLayerShare, } from './engine/realtime.js';
+export { isWorkday, addWorkdays } from './calendar/index.js';
+
+// packages/shared/src/permissions/resolve.ts
+import type { PermissionContext, ResolvedPermissions } from './types.js';
+/**
+ * 解析用户的有效权限与数据范围。
+ *
+ * 规则：
+ * 1. 权限集合为所有角色权限的并集。
+ * 2. 个人授予（grant）加入集合。
+ * 3. 个人移除（revoke）从集合中删除，且优先级最高。
+ * 4. 数据范围取所有角色范围的最大值；scopeOverride 优先。
+ * 5. 硬规则见 isPersonalGrantAllowed 与不可变 BOSS 分支。
+ */
+export declare function resolveEffectivePermissions(ctx: PermissionContext): ResolvedPermissions;
+
+// packages/shared/src/permissions/types.ts
+/**
+ * 权限解析纯函数相关类型。
+ * 该模块不依赖 Nest、不访问数据库，供 API 与前端预览共用。
+ */
+/** 权限码。 */
+export type PermissionCode = string;
+/** 数据范围，按从小到大的顺序：self < group < team < related < all。 */
+export type DataScope = 'self' | 'group' | 'team' | 'related' | 'all';
+/** 角色（最小输入模型，仅包含权限解析所需字段）。 */
+export interface RoleLike {
+    code: string;
+    isImmutable?: boolean;
+    permissions: PermissionCode[];
+    dataScope: DataScope;
+}
+/** 用户拥有的角色。 */
+export interface UserRoleLike {
+    role: RoleLike;
+    isPrimary?: boolean;
+}
+/** 个人权限覆盖项。 */
+export interface PermissionOverride {
+    permission: PermissionCode;
+    effect: 'grant' | 'revoke';
+}
+/** 数据范围覆盖项。 */
+export interface ScopeOverride {
+    scope: DataScope;
+}
+/** 权限解析上下文。 */
+export interface PermissionContext {
+    roles: UserRoleLike[];
+    overrides?: PermissionOverride[];
+    scopeOverride?: ScopeOverride;
+}
+/** 解析结果：权限码集合 + 最终数据范围。 */
+export interface ResolvedPermissions {
+    permissions: Set<PermissionCode>;
+    dataScope: DataScope;
+}
+
+// packages/shared/src/role-default-permissions.ts
+import type { DataScope, RoleCode } from './enums.js';
+/**
+ * 默认角色权限矩阵。
+ *
+ * 与 apps/api/seeds/permissions.ts 中的 defaultRoles 矩阵保持一致，
+ * 供角色「恢复默认权限」使用。此处只放权限 code，不放角色名称等种子数据。
+ */
+export declare const DEFAULT_ROLE_PERMISSIONS: Record<RoleCode, readonly string[]>;
+/** 数据范围默认值，按角色 code 维护，供文档或后续逻辑使用。 */
+export declare const DEFAULT_ROLE_DATA_SCOPES: Record<RoleCode, DataScope>;
+
+// 以下 packages/shared 文件存在，但 **没有** 从 @rdw/shared 入口导出（无法 import，除非任务允许修改 packages/shared/src/index.ts）：
+// packages/shared/src/permissions/index.ts
+
+```
+
+## 参考资料与现有文件（前面是允许范围内已存在的文件，可修改；其余只读）
+### apps/web/src/main.ts
+```
+import { createApp } from 'vue';
+import App from './App.vue';
+import { router } from './router';
+import { createAppPinia } from './stores';
+import { useThemeStore } from './stores/theme';
+import './styles/tokens.css';
+import './styles/themes.css';
+import './styles/base.css';
+
+const app = createApp(App);
+const pinia = createAppPinia();
+app.use(pinia);
+app.use(router);
+
+useThemeStore(pinia).initTheme();
+
+app.mount('#app');
+
+```
+
+### packages/shared/src/index.ts
+```
+export const SHARED_VERSION = '0.0.0';
+
+export * from './errors.js';
+export * from './enums.js';
+export { DEFAULT_ROLE_PERMISSIONS, DEFAULT_ROLE_DATA_SCOPES } from './role-default-permissions.js';
+export * from './engine/kpi.js';
+export * from './engine/plan-validation.js';
+export { resolveEffectivePermissions } from './permissions/resolve.js';
+export type {
+  PermissionCode,
+  RoleLike,
+  UserRoleLike,
+  PermissionOverride,
+  ScopeOverride,
+  PermissionContext,
+  ResolvedPermissions,
+} from './permissions/types.js';
+export * from './engine/acceptance.js';
+export * from './engine/capacity.js';
+export * from './engine/cross-month.js';
+export { validateCycleChangeRequest, validateDirectAdjust } from './engine/cycle-change.js';
+export type {
+  CycleChangeRequest,
+  CycleChangeDecision,
+  DirectAdjustRequest,
+  DirectAdjustDecision,
+} from './engine/cycle-change.js';
+export * from './engine/insert-buffer.js';
+export * from './engine/points.js';
+export * from './engine/suggestions.js';
+export { computeRealtimeLayers } from './engine/realtime.js';
+export type {
+  RealtimeCategory,
+  RealtimeStatus,
+  RealtimeTaskInput,
+  RealtimeInput,
+  RealtimeLayers,
+  TaskLayerShare,
+} from './engine/realtime.js';
+export { isWorkday, addWorkdays } from './calendar/index.js';
+
+```
+
+### apps/api/src/app.module.ts
+```
+import { Module } from '@nestjs/common';
+import { APP_GUARD } from '@nestjs/core';
+import { AuthGuard } from './common/guards/auth.guard';
+
+import { AuthModule } from './modules/auth/auth.module';
+import { AcceptanceModule } from './modules/acceptance/acceptance.module';
+import { AppealsModule } from './modules/appeals/appeals.module';
+import { BossModule } from './jobs/boss.module';
+import { CalendarModule } from './modules/calendar/calendar.module';
+import { CycleChangeModule } from './modules/cycle-change/cycle-change.module';
+import { DashboardModule } from './modules/dashboard/dashboard.module';
+import { DbModule } from './db/db.module';
+import { EvidenceModule } from './modules/evidence/evidence.module';
+import { FilesModule } from './modules/files/files.module';
+import { HealthModule } from './health/health.module';
+import { InitModule } from './modules/init/init.module';
+import { NotificationsModule } from './modules/notifications/notifications.module';
+import { ParamsModule } from './modules/params/params.module';
+import { PeriodModule } from './modules/period/period.module';
+import { PlansModule } from './modules/plans/plans.module';
+import { PointsModule } from './modules/points/points.module';
+import { ProfileModule } from './modules/profile/profile.module';
+import { ProjectsModule } from './modules/projects/projects.module';
+import { RbacModule } from './modules/rbac/rbac.module';
+import { RolesModule } from './modules/roles/roles.module';
+import { SettlementModule } from './modules/settlement/settlement.module';
+import { SupportModule } from './modules/support/core/support.module';
+import { ContentCoreModule } from './modules/content/core/content-core.module';
+import { ContentFlowModule } from './modules/content/flow/content-flow.module';
+import { SuggestionsModule } from './modules/suggestions/suggestions.module';
+import { ProvidersModule } from './modules/ai/providers/providers.module';
+import { AiSettingsModule } from './modules/ai/settings/ai-settings.module';
+import { AiRuntimeModule } from './modules/ai/runtime/ai-runtime.module';
+import { TasksCrudModule } from './modules/tasks/crud/tasks-crud.module';
+import { TasksFlowModule } from './modules/tasks/flow/tasks-flow.module';
+import { UsersModule } from './modules/users/users.module';
+import { WorkTypesModule } from './modules/work-types/work-types.module';
+
+@Module({
+  imports: [
+    DbModule,
+    EvidenceModule,
+    FilesModule,
+    HealthModule,
+    AuthModule,
+    AcceptanceModule,
+    AppealsModule,
+    BossModule,
+    CalendarModule,
+    CycleChangeModule,
+    DashboardModule,
+    InitModule,
+    RbacModule,
+    RolesModule,
+    SettlementModule,
+    SupportModule,
+    ContentFlowModule,
+    ContentCoreModule,
+    SuggestionsModule,
+    ProvidersModule,
+    AiSettingsModule,
+    AiRuntimeModule,
+    TasksFlowModule,
+    TasksCrudModule,
+    UsersModule,
+    ParamsModule,
+    PeriodModule,
+    PlansModule,
+    PointsModule,
+    ProfileModule,
+    ProjectsModule,
+    WorkTypesModule,
+    NotificationsModule,
+  ],
+  // 全局默认拒绝：未标注 @Public 或 @RequirePerm 的路由一律 403
+  providers: [{ provide: APP_GUARD, useClass: AuthGuard }],
+})
+export class AppModule {}
+
+```
+
+### docs/specs/EP-00.md
+```
+# EP-00 Element Plus 接入规格
+
+## 1 目标与范围
+
+把 Element Plus 接入到 apps/web 前端工程，做四件事：
+
+1. **全量注册**：在 main.ts 里注册 Element Plus 组件库，并启用中文 locale。
+2. **主题映射**：新建 element-theme.css，把 Element Plus 的 CSS 变量映射到我们自己的设计令牌（tokens.css / themes.css），保证明暗两套主题都生效，且我们的覆盖优先级高于 Element Plus 默认样式。
+3. **确认弹窗工具**：新建 utils/confirm.ts，提供 confirmDanger 和 confirmAction 两个函数，统一全站确认弹窗的调用方式。
+4. **单测**：为 confirm.ts 写单测，保证确认/取消/关闭/异常四种路径都覆盖。
+
+**范围边界**：只动 main.ts 和新建 3 个文件（element-theme.css、confirm.ts、confirm.spec.ts）。不改任何页面、组件、api、stores、路由、后端。
+
+**依赖**：element-plus 和 @element-plus/icons-vue 已在 apps/web/package.json 的 dependencies 里，pnpm-lock 已更新，本任务不碰依赖文件。
+
+---
+
+## 2 要改/新建的文件清单
+
+| 文件 | 操作 | 改动内容 |
+|---|---|---|
+| apps/web/src/main.ts | 修改 | 新增 3 行 import + 1 行 app.use(ElementPlus, { locale: zhCn })；调整样式 import 顺序 |
+| apps/web/src/styles/element-theme.css | 新建 | Element Plus CSS 变量 → 设计令牌映射 + 组件微调样式 |
+| apps/web/src/utils/confirm.ts | 新建 | confirmDanger / confirmAction 两个函数 |
+| apps/web/src/utils/confirm.spec.ts | 新建 | 4 个测试用例 |
+
+**明确不动的文件**：apps/web/package.json、pnpm-lock.yaml、apps/web/src/styles/tokens.css、apps/web/src/styles/themes.css、apps/web/src/styles/base.css、任何 views/ 和 components/ 下的文件、任何 api/ 下的文件、packages/ 下所有文件。
+
+---
+
+## 3 现有代码原文摘录
+
+### 3.1 apps/web/src/main.ts（当前完整内容）
+
+```typescript
+import { createApp } from 'vue';
+import App from './App.vue';
+import { router } from './router';
+import { createAppPinia } from './stores';
+import { useThemeStore } from './stores/theme';
+import './styles/tokens.css';
+import './styles/themes.css';
+import './styles/base.css';
+
+const app = createApp(App);
+const pinia = createAppPinia();
+app.use(pinia);
+app.use(router);
+
+useThemeStore(pinia).initTheme();
+
+app.mount('#app');
+```
+
+### 3.2 apps/web/src/styles/tokens.css 中要引用的变量（原文摘录）
+
+```css
+:root {
+  --bg: #f8fafc;
+  --surface: #ffffff;
+  --surface-warm: #f1f5f9;
+  --fg: #18181b;
+  --fg-2: #3f3f46;
+  --muted: #71717a;
+  --border: #e4e4e7;
+  --border-soft: #f4f4f5;
+  --accent: #4f46e5;
+  --accent-hover: #4338ca;
+  --success: #16a34a;
+  --warn: #d97706;
+  --danger: #dc2626;
+  --font-body: Inter, "PingFang SC", "Microsoft YaHei", system-ui, sans-serif;
+}
+```
+
+### 3.3 apps/web/src/styles/themes.css 中暗色主题覆盖（原文摘录）
+
+```css
+html[data-theme="dark"],
+html[data-theme="night"] {
+  --bg: #09090b;
+  --surface: #18181b;
+  --surface-warm: #1f1f23;
+  --fg: #fafafa;
+  --fg-2: #d4d4d8;
+  --muted: #a1a1aa;
+  --border: #27272a;
+  --border-soft: #1f1f23;
+  --accent: #818cf8;
+  --accent-hover: #a5b4fc;
+  --success: #22c55e;
+  --warn: #f59e0b;
+  --danger: #ef4444;
+}
+```
+
+### 3.4 公共约定第 4 条：confirm.ts 函数签名（原文）
+
+```typescript
+export async function confirmDanger(message: string, options?: { title?: string; confirmText?: string; cancelText?: string }): Promise<boolean>
+// 红色确认按钮，点确认返回 true，取消/关闭返回 false，不抛异常
+
+export async function confirmAction(message: string, options?: { title?: string; confirmText?: string; cancelText?: string }): Promise<boolean>
+// 主色确认按钮，其余同上
+```
+
+### 3.5 现有测试命令
+
+```bash
+pnpm --filter @rdw/web test
+```
+
+main.ts 没有单测，不需要为 main.ts 写测试。
+
+---
+
+## 4 页面与交互定义
+
+本任务不涉及页面交互，只涉及基础设施。下面按文件说明行为。
+
+### 4.1 main.ts 改动后的完整内容（目标状态）
+
+```typescript
+import { createApp } from 'vue';
+import ElementPlus from 'element-plus';
+import zhCn from 'element-plus/es/locale/lang/zh-cn';
+import App from './App.vue';
+import { router } from './router';
+import { createAppPinia } from './stores';
+import { useThemeStore } from './stores/theme';
+import 'element-plus/dist/index.css';
+import './styles/tokens.css';
+import './styles/themes.css';
+import './styles/base.css';
+import './styles/element-theme.css';
+
+const app = createApp(App);
+const pinia = createAppPinia();
+app.use(pinia);
+app.use(router);
+app.use(ElementPlus, { locale: zhCn });
+
+useThemeStore(pinia).initTheme();
+
+app.mount('#app');
+```
+
+**关键点**：
+
+- `app.use(ElementPlus, { locale: zhCn })` 必须在 `app.use(router)` 之后、`app.mount('#app')` 之前。
+- 样式 import 顺序必须是：element-plus css → tokens.css → themes.css → base.css → element-theme.css。element-theme.css 放最后，保证我们的覆盖生效。
+- 不要动 `useThemeStore(pinia).initTheme()` 这一行，它必须在 mount 之前执行。
+
+### 4.2 element-theme.css 内容定义
+
+#### 4.2.1 变量映射（写在 :root 下）
+
+| Element Plus 变量 | 映射值 |
+|---|---|
+| --el-color-primary | var(--accent) |
+| --el-color-primary-light-3 | color-mix(in srgb, var(--accent) 70%, #fff) |
+| --el-color-primary-light-5 | color-mix(in srgb, var(--accent) 50%, #fff) |
+| --el-color-primary-light-7 | color-mix(in srgb, var(--accent) 30%, #fff) |
+| --el-color-primary-light-8 | color-mix(in srgb, var(--accent) 20%, #fff) |
+| --el-color-primary-light-9 | color-mix(in srgb, var(--accent) 10%, #fff) |
+| --el-color-primary-dark-2 | var(--accent-hover) |
+| --el-color-success | var(--success) |
+| --el-color-warning | var(--warn) |
+| --el-color-danger | var(--danger) |
+| --el-border-color | var(--border) |
+| --el-border-color-light | var(--border-soft) |
+| --el-border-color-lighter | var(--border-soft) |
+| --el-text-color-primary | var(--fg) |
+| --el-text-color-regular | var(--fg-2) |
+| --el-text-color-secondary | var(--muted) |
+| --el-bg-color | var(--surface) |
+| --el-bg-color-page | var(--bg) |
+| --el-fill-color-light | var(--surface-warm) |
+| --el-fill-color-lighter | var(--surface-warm) |
+| --el-border-radius-base | 8px |
+| --el-border-radius-small | 6px |
+| --el-font-family | var(--font-body) |
+
+**--el-component-size 保持默认，不写。**
+
+#### 4.2.2 组件微调样式
+
+```css
+/* el-table 表头 */
+.el-table th.el-table__cell {
+  background-color: var(--surface-warm);
+  color: var(--muted);
+  font-size: 12px;
+}
+
+/* el-dialog 圆角 */
+.el-dialog {
+  border-radius: 12px;
+}
+
+/* el-button 字重 */
+.el-button {
+  font-weight: 500;
+}
+
+/* el-tag 默认浅底 */
+.el-tag {
+  background-color: var(--surface-warm);
+  border-color: var(--border-soft);
+  color: var(--fg-2);
+}
+```
+
+#### 4.2.3 暗色主题兼容
+
+所有映射都通过 var(--xxx) 引用令牌，而 tokens.css / themes.css 已经在 `html[data-theme="dark"]` 和 `html[data-theme="night"]` 下覆盖了这些令牌的值。因此 element-theme.css **不需要**单独写暗色覆盖块，自动跟随主题切换。
+
+**注意**：color-mix 里的 `#fff` 是固定的白色，在暗色主题下 light-3/5/7/8/9 会偏亮。这是任务大纲明确指定的写法，按大纲执行，不自行调整。
+
+### 4.3 confirm.ts 行为定义
+
+#### 4.3.1 函数签名
+
+```typescript
+import { ElMessageBox } from 'element-plus';
+
+export async function confirmDanger(
+  message: string,
+  options?: { title?: string; confirmText?: string; cancelText?: string }
+): Promise<boolean>
+
+export async function confirmAction(
+  message: string,
+  options?: { title?: string; confirmText?: string; cancelText?: string }
+): Promise<boolean>
+```
+
+#### 4.3.2 内部实现规则
+
+两个函数共用一个内部实现，区别只在 `confirmButtonClass`：
+
+- **confirmDanger**：`confirmButtonClass: 'el-button--danger'`
+- **confirmAction**：不传 `confirmButtonClass`
+
+调用 ElMessageBox.confirm 的参数：
+
+```typescript
+ElMessageBox.confirm(message, options?.title ?? '请确认', {
+  type: 'warning',
+  confirmButtonText: options?.confirmText ?? '确认',
+  cancelButtonText: options?.cancelText ?? '取消',
+  confirmButtonClass: danger ? 'el-button--danger' : undefined,
+  autofocus: false,
+  closeOnClickModal: false,
+})
+```
+
+**返回值规则**：
+
+| 场景 | 返回值 |
+|---|---|
+| 用户点确认 | resolve → 返回 `true` |
+| 用户点取消 | reject('cancel') → 捕获后返回 `false` |
+| 用户点 X 关闭 / 点遮罩关闭 | reject('close') → 捕获后返回 `false` |
+| 其他异常（如网络错误、代码 bug） | 继续抛出，不吞掉 |
+
+**实现要点**：用 try/catch 包裹，catch 里判断 error 是否为字符串 'cancel' 或 'close'（或 error === 'cancel' / error === 'close'），是则返回 false，否则 `throw error` 重新抛出。
+
+**默认文案**：确认按钮「确认」，取消按钮「取消」，标题「请确认」。
+
+---
+
+## 5 权限矩阵
+
+本任务不涉及角色权限，所有改动都是全局基础设施，对五个角色（销售/工程师/组长/经理/BOSS）行为完全一致。无权限相关逻辑。
+
+---
+
+## 6 业务规则与边界情况
+
+| 边界情况 | 处理方式 |
+|---|---|
+| options 为 undefined | 使用默认值：title='请确认'，confirmText='确认'，cancelText='取消' |
+| options 只传了部分字段 | 未传的字段用默认值，已传的用传入值 |
+| message 为空字符串 | 照常传给 ElMessageBox，不额外处理 |
+| 用户按 ESC 关闭弹窗 | ElMessageBox 默认行为，reject('close')，返回 false |
+| 用户点遮罩关闭 | closeOnClickModal: false 已禁止，不会发生 |
+| 暗色主题下 color-mix 的 #fff 固定白色 | 按大纲执行，不调整 |
+| 旧 data-theme 值（如 night） | themes.css 已兼容，element-theme.css 通过 var() 自动跟随 |
+| ElMessageBox.confirm 抛出的非 cancel/close 异常 | 重新抛出，不吞掉 |
+
+---
+
+## 7 必须新增或更新的测试用例清单
+
+文件：apps/web/src/utils/confirm.spec.ts
+
+**Mock 方式**：`vi.mock('element-plus', ...)` 替换 ElMessageBox.confirm。
+
+### 用例 1
+
+```
+describe('confirmDanger')
+  it('确认时返回 true')
+    前置：mock ElMessageBox.confirm resolve
+    触发：await confirmDanger('确定删除吗？')
+    断言：返回值为 true；ElMessageBox.confirm 被调用且 confirmButtonClass 含 'el-button--danger'
+```
+
+### 用例 2
+
+```
+describe('confirmDanger')
+  it('取消时返回 false')
+    前置：mock ElMessageBox.confirm reject('cancel')
+    触发：await confirmDanger('确定删除吗？')
+    断言：返回值为 false，不抛异常
+```
+
+### 用例 3
+
+```
+describe('confirmDanger')
+  it('关闭时返回 false')
+    前置：mock ElMessageBox.confirm reject('close')
+    触发：await confirmDanger('确定删除吗？')
+    断言：返回值为 false，不抛异常
+```
+
+### 用例 4
+
+```
+describe('confirmDanger')
+  it('其他异常继续抛出')
+    前置：mock ElMessageBox.confirm reject(new Error('boom'))
+    触发：await expect(confirmDanger('确定删除吗？')).rejects.toThrow('boom')
+    断言：异常被抛出
+```
+
+### 用例 5
+
+```
+describe('confirmAction')
+  it('确认时返回 true 且不带 danger class')
+    前置：mock ElMessageBox.confirm resolve
+    触发：await confirmAction('确定提交吗？')
+    断言：返回值为 true；confirmButtonClass 不含 'el-button--danger'（undefined 或不含该字符串）
+```
+
+### 用例 6
+
+```
+describe('confirmAction')
+  it('取消时返回 false')
+    前置：mock ElMessageBox.confirm reject('cancel')
+    触发：await confirmAction('确定提交吗？')
+    断言：返回值为 false
+```
+
+### 用例 7（可选但建议）
+
+```
+describe('confirmDanger')
+  it('自定义文案透传')
+    前置：mock ElMessageBox.confirm resolve
+    触发：await confirmDanger('msg', { title: 'T', confirmText: '删', cancelText: '留' })
+    断言：ElMessageBox.confirm 被调用时 title='T'，confirmButtonText='删'，cancelButtonText='留'
+```
+
+**已有测试**：不得删除或修改任何已有 spec 文件的用例。main.ts 没有单测，不需要新增。
+
+---
+
+## 8 明确不准动的地方
+
+1. **apps/web/package.json** —— 不碰。
+2. **pnpm-lock.yaml** —— 不碰。
+3. **apps/web/src/styles/tokens.css** —— 不碰。
+4. **apps/web/src/styles/themes.css** —— 不碰。
+5. **apps/web/src/styles/base.css** —— 不碰。
+6. **任何 views/ 下的文件** —— 不碰。
+7. **任何 components/ 下的文件** —— 不碰。
+8. **任何 api/ 下的文件** —— 不碰。
+9. **packages/ 下所有文件** —— 不碰。
+10. **apps/web/src/router/、stores/、App.vue** —— 不碰。
+11. **已有 spec 文件** —— 不删不改。
+
+---
+
+## 9 DoD（每条可直接对照代码或命令判定）
+
+1. `apps/web/src/main.ts` 中存在 `import ElementPlus from 'element-plus'`。
+2. `apps/web/src/main.ts` 中存在 `import zhCn from 'element-plus/es/locale/lang/zh-cn'`。
+3. `apps/web/src/main.ts` 中存在 `import 'element-plus/dist/index.css'`。
+4. `apps/web/src/main.ts` 中存在 `app.use(ElementPlus, { locale: zhCn })`，且位于 `app.use(router)` 之后、`app.mount('#app')` 之前。
+5. `apps/web/src/main.ts` 中样式 import 顺序为：element-plus css → tokens.css → themes.css → base.css → element-theme.css（element-theme.css 在最后）。
+6. `apps/web/src/styles/element-theme.css` 存在，且包含大纲第 2 条列出的全部变量映射（--el-color-primary、--el-color-primary-light-3/5/7/8/9、--el-color-primary-dark-2、--el-color-success/warning/danger、--el-border-color、--el-border-color-light/lighter、--el-text-color-primary/regular/secondary、--el-bg-color、--el-bg-color-page、--el-fill-color-light/lighter、--el-border-radius-base、--el-border-radius-small、--el-font-family）。
+7. `apps/web/src/styles/element-theme.css` 中 light-3/5/7/8/9 使用 `color-mix(in srgb, var(--accent) N%, #fff)`，N 分别为 70/50/30/20/10。
+8. `apps/web/src/styles/element-theme.css` 中 el-table 表头样式存在：background-color: var(--surface-warm)、color: var(--muted)、font-size: 12px。
+9. `apps/web/src/styles/element-theme.css` 中 .el-dialog 有 border-radius: 12px。
+10. `apps/web/src/styles/element-theme.css` 中 .el-button 有 font-weight: 500。
+11. `apps/web/src/styles/element-theme.css` 中 .el-tag 有浅底样式（background-color: var(--surface-warm)）。
+12. `apps/web/src/utils/confirm.ts` 存在，导出 `confirmDanger` 和 `confirmAction`，签名与公共约定第 4 条完全一致。
+13. `confirmDanger` 调用 ElMessageBox.confirm 时传入 `confirmButtonClass: 'el-button--danger'`；`confirmAction` 不传 confirmButtonClass。
+14. 两个函数都传 `autofocus: false` 和 `closeOnClickModal: false`。
+15. 取消（reject 'cancel'）和关闭（reject 'close'）都返回 false 不抛异常；其他异常继续抛出。
+16. 默认 title 为「请确认」，默认 confirmButtonText 为「确认」，默认 cancelButtonText 为「取消」。
+17. `apps/web/src/utils/confirm.spec.ts` 存在，用 `vi.mock('element-plus', ...)` 替换 ElMessageBox.confirm。
+18. 测试覆盖：确认返回 true、取消返回 false、关闭返回 false、其他 Error 继续抛出、danger 时 confirmButtonClass 含 el-button--danger、action 时不含。
+19. 运行 `pnpm --filter @rdw/web test` 全绿，无 skip/only/todo。
+20. 运行 `pnpm --filter @rdw/web typecheck` 通过。
+```
+
+### apps/web/AGENTS.md
+```
+# apps/web/AGENTS.md — 前端规则（Vue 3 + TypeScript + Vite）
+
+> 草稿 v0.1，待用户确认。先读根 `AGENTS.md`；本文件只补前端特有规则。
+
+## 1. 基本约定
+- Composition API + `<script setup lang="ts">`；页面在 `src/views/`，复用组件在 `src/components/`，布局在 `src/layouts/`。
+- **所有 HTTP 请求只经过 `src/api/client.ts`**；页面和组件不得直接调用 fetch/axios；每个领域一个 `src/api/<领域>.ts`，类型引用 `packages/shared` 生成的 `api-types.gen.ts`。
+- Pinia 只管会话、主题、字典和明确的跨页状态；页面局部状态用 `ref/reactive`。
+- 不用 `any`、`@ts-ignore`；外部未知数据用 `unknown` 并校验；不使用 `v-html`/`innerHTML`。
+- 命名：组件 PascalCase；目录与模块 kebab-case；变量函数 camelCase。
+
+## 2. UI 方针（照搬原型）
+- 视觉与交互参照 `docs/design/proto/`（`tokens.css`、`themes.css`、`components.css`、`pages/P-xx.txt` 渲染片段）和 `docs/pages.md` 对应页面段；原型 HTML 在 `docs/source/` 只读，**不整页复制**，要拆成 Vue 组件。
+- 颜色/间距只用 CSS 变量；四套色调通过根元素 `data-theme` 切换并持久化 localStorage。组件内不写硬编码色值。
+- 每个页面实现五态：加载、空、错误、无权限、提交中。
+- **必须删除/不得出现**：「视角」切换、快速角色按钮、预填演示账号密码、写死的 `2026-11`、假的上传提示。登录页企微扫码区灰显并标「未启用」。
+- 目标浏览器：Chrome/Edge 最新两个版本，宽度 ≥1280；仅简体中文；时间按 Asia/Shanghai 展示。
+
+## 3. 权限与路由
+- 菜单与按钮由 `/api/auth/me` 返回的有效权限驱动（`usePermission`、`config/menu.ts`）；**前端隐藏不等于安全，后端独立鉴权**。
+- 路由守卫：未登录跳 `/login`；无权限进 403 页（P-45）；越权页面自动回工作台。
+- 销售角色任何页面不得出现个人分数、验收、结算相关数据或入口。
+
+## 4. 表单与交互规则（来自手册）
+- 人天/数字输入按 0.5 步进；跨月任务各月 D_m 之和必须等于总人天，不等则禁用提交。
+- 证据说明 <50 字时「提交验收」禁用并显示字数；周期变更原因 <20 字禁用并显示剩余次数（最多 3 次）。
+- 错误提示用后端 `code` 映射中文文案（映射表在 shared），不直接展示后端英文或堆栈。
+- 分数展示：实时四层（已结算｜已确认｜待确认｜最多可再得｜预计上限）+「过程参考，以结算为准」；反馈只有「正常/关注」两档，文案为「两档反馈」。
+
+## 5. 测试
+- Vitest + `@vue/test-utils` + jsdom；基础组件、关键表单、页面状态各有用例；命令 `pnpm --filter @rdw/web test -t "<名>"`。
+- E2E 在仓库根 `tests/e2e`（Playwright + 本机 headless Chrome），前端任务不改动它，除非任务卡指定。
+- 浏览器检查：`node scripts/browser-check/<任务>.mjs`，输出截图与控制台错误数（应为 0）。
+
+## 6. 目录
+`src/{api,router,stores,composables,config,layouts,views,components,styles}`；`views/settings/`、`views/support/` 为子目录；基础组件 `components/{base,form,table}`；领域组件按领域建目录。
+
+```
+
+### docs/design/ep-migration.md
+```
+# T-9 前端迁移到 Element Plus（12/15 16:21 起）
+
+【T-9 公共约定（所有 EP 任务共用，口径不得改）】
+背景：用户 12/15 16:21 抱怨现有页面不好看、按钮不人性化；14:28 已拍板用 Element Plus（不用 Naive UI，不保留手写组件）。本任务把指定页面迁移到 Element Plus，并按 Plane 的观感与交互重做（只模仿观感，不抄 Plane 源码）。后端接口、请求参数、返回字段一律不变；所有 HTTP 仍只走 apps/web/src/api/*.ts，页面里不得直接 fetch。
+1. 组件：Element Plus 已在 main.ts 全量注册（EP-00 完成，含中文 locale），页面里直接写 <el-button> <el-table> <el-dialog> <el-form> <el-select> <el-date-picker> <el-tabs> <el-tag> <el-dropdown> <el-empty> <el-skeleton> <el-pagination> 等；提示用 ElMessage（从 'element-plus' 导入）；图标从 '@element-plus/icons-vue' 按需导入。不要再 import components/base 与 components/form 里的手写 BaseButton/BaseModal/FormInput/FormSelect/DataTable/Pagination/Tabs 等（本页迁移后不再引用它们；文件本身不删，别的页面还在用）。
+2. 风格（Plane 观感）：中性灰底（--bg）、白卡片 + 1px 细边框（--border）、圆角 8–12px、无阴影；主色 indigo（--accent，已映射到 Element Plus 主色变量）；列表行紧凑（行高约 40px）、状态用「小圆点 + 文字」；详情页左正文右属性栏；属性可点选行内编辑。颜色只用 CSS 变量，不写硬编码色值。
+3. 按钮规则：一个区域只有一个主按钮（type="primary"）；次要操作放 <el-dropdown> 的「更多」菜单；危险操作（取消、删除、驳回、作废）用红色（type="danger" 或 danger 文字）并且必须二次确认；当前角色/状态无权限的按钮用 v-if 隐藏，不显示灰色也不点了才报错。
+4. 弹窗：全部用 Element Plus 对话框（<el-dialog>）或 ElMessageBox；禁止 window.prompt / window.confirm / window.alert。确认类弹窗统一调用 apps/web/src/utils/confirm.ts（EP-00 新增）里的两个函数，签名原文如下：
+   export async function confirmDanger(message: string, options?: { title?: string; confirmText?: string; cancelText?: string }): Promise<boolean>   // 红色确认按钮，点确认返回 true，取消/关闭返回 false，不抛异常
+   export async function confirmAction(message: string, options?: { title?: string; confirmText?: string; cancelText?: string }): Promise<boolean>   // 主色确认按钮，其余同上
+   单测里这两个函数用 vi.mock('@/utils/confirm') 或 vi.mock 相对路径替换；需要填写内容的弹窗（原因、进度、阻塞说明）用 <el-dialog> + <el-form> 自己写在页面或本页组件里。
+5. 取消规则：草稿、未开始的任务取消只需确认，不填原因；已开始（进行中等）的任务取消，原因可选填。
+6. 不做：看板拖拽改状态；不改路由、不改 stores、不改 AppShell、不改 apps/api、不改 packages/shared；不改其他页面。
+7. 测试：保留已有 spec 的全部用例名与断言意图；Element Plus 组件在 jsdom 里需要 mount 时 global.plugins 加 ElementPlus（import ElementPlus from 'element-plus'）；el-dialog/el-message-box 会 teleport 到 body，测试用 attachTo: document.body 并从 document.body 查元素，或 global.stubs 给 teleport 打桩；不得用 skip/only/todo。
+8. 视觉验收由总管在浏览器里 5 个角色截图完成（张三 demo_boss、许国栋 hw_manager、林建华 hw_leader1、郑雅琴 hw_eng5、何晓琳 hw_sales）。
+
+## 批次
+- 批次 0：EP-00 接入（main.ts、主题映射、confirm 工具）
+- 批次 1：EP-01 首页（含销售首页补内容）、EP-02 我的计划与任务、EP-03 任务详情
+- 批次 2：我的计划/团队计划、支持中心三页、验收中心
+- 批次 3：结算与积分（默认最近有数据月份）、内容需求、证据
+- 批次 4：设置页 8 个、通知、个人资料、新建任务
+- 后端单独任务：任务描述字段、负责人与工作类型可编辑（backend 角色，不碰 projects 模块）
+
+```
+
+### apps/web/src/styles/tokens.css
+```
+/* tokens.css —— 设计令牌（UI-01：现代 SaaS 中性灰 + 单一主色） */
+
+:root {
+  color-scheme: light;
+
+  /* 基础表面与文字 */
+  --bg: #f8fafc;
+  --surface: #ffffff;
+  --surface-warm: #f1f5f9;
+  --fg: #18181b;
+  --fg-2: #3f3f46;
+  --muted: #71717a;
+  --meta: #2563eb;
+
+  /* 边框与主色 */
+  --border: #e4e4e7;
+  --border-soft: #f4f4f5;
+  --accent: #4f46e5;
+  --accent-on: #ffffff;
+  --danger-on: #ffffff;
+  --accent-hover: #4338ca;
+  --accent-active: #3730a3;
+
+  /* 状态色 */
+  --success: #16a34a;
+  --warn: #d97706;
+  --danger: #dc2626;
+
+  /* 字体 */
+  --font-display: Inter, "PingFang SC", "Microsoft YaHei", system-ui, sans-serif;
+  --font-body: Inter, "PingFang SC", "Microsoft YaHei", system-ui, sans-serif;
+  --font-mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace;
+
+  /* 字号与行高 */
+  --text-xs: 12px;
+  --text-sm: 14px;
+  --text-base: 16px;
+  --text-lg: 18px;
+  --text-xl: 20px;
+  --text-2xl: 24px;
+  --text-3xl: 28px;
+  --text-4xl: 36px;
+  --leading-body: 1.6;
+  --leading-tight: 1.25;
+  --tracking-display: -0.01em;
+
+  /* 间距 */
+  --space-1: 4px;
+  --space-2: 8px;
+  --space-3: 12px;
+  --space-4: 16px;
+  --space-5: 20px;
+  --space-6: 24px;
+  --space-8: 32px;
+  --space-12: 48px;
+  --section-y-desktop: 24px;
+  --section-y-tablet: 24px;
+  --section-y-phone: 20px;
+
+  /* 圆角 */
+  --radius-sm: 8px;
+  --radius-md: 8px;
+  --radius-lg: 12px;
+  --radius-pill: 9999px;
+
+  /* 阴影与焦点 */
+  --elev-flat: 0 0 0 0 transparent;
+  --elev-ring: 0 0 0 1px var(--border);
+  --elev-raised: 0 12px 32px rgba(15, 23, 42, 0.14);
+  --focus-ring: 0 0 0 3px rgba(37, 99, 235, 0.25);
+
+  /* 动效 */
+  --motion-fast: 140ms;
+  --motion-base: 200ms;
+  --ease-standard: cubic-bezier(0.2, 0, 0, 1);
+
+  /* 容器 */
+  --container-max: 1440px;
+  --container-gutter-desktop: 24px;
+  --container-gutter-tablet: 24px;
+  --container-gutter-phone: 20px;
+
+  /* 图表分类色 */
+  --chart-a: #2563eb;
+  --chart-b: #0891b2;
+  --chart-c: #f59e0b;
+  --chart-d: #ef4444;
+
+  /* 登录页主视觉与扫码纸面 */
+  --login-bg: #eef2f7;
+  --login-bg-2: #f8fafc;
+  --login-ink: #18181b;
+  --login-muted: #64748b;
+  --qr-paper: #ffffff;
+  --qr-ink: #18181b;
+
+  /* 旧的色彩切换器已合并为明暗两套，保留变量避免残留样式丢失 */
+  --sw-light: #4f46e5;
+  --sw-light-bg: #eef2ff;
+  --sw-dark: #0f172a;
+  --sw-dark-bg: #0b1120;
+}
+
+:root {
+  --surface-2: #f4f4f5;
+  --surface-3: #e4e4e7;
+  --faint: #a1a1aa;
+  --border-strong: #d4d4d8;
+
+  --accent-soft: #eef2ff;
+  --accent-border: #c7d2fe;
+  --accent-border-strong: #a5b4fc;
+  --accent-on-dark: #ffffff;
+
+  --sidebar: var(--surface);
+  --sidebar-raised: var(--accent-soft);
+  --sidebar-fg: var(--fg);
+  --sidebar-muted: var(--muted);
+
+  --state-success: #15803d;
+  --state-warn: #b45309;
+  --state-danger: #b91c1c;
+
+  --success-soft: #f0fdf4;
+  --success-border: #bbf7d0;
+  --warn-soft: #fffbeb;
+  --warn-border: #fde68a;
+  --danger-soft: #fef2f2;
+  --danger-border: #fecaca;
+
+  --cat-a: var(--chart-a);
+  --cat-b: var(--chart-b);
+  --cat-c: var(--chart-c);
+  --cat-d: var(--chart-d);
+
+  --font-sans: Inter, "PingFang SC", "Microsoft YaHei", system-ui, sans-serif;
+  --font-serif: Inter, "PingFang SC", "Microsoft YaHei", system-ui, sans-serif;
+
+  --r-sm: var(--radius-sm);
+  --r-md: var(--radius-md);
+  --r-lg: var(--radius-lg);
+  --r-xl: 16px;
+
+  --focus: var(--focus-ring);
+  --focus-dark: var(--focus-ring);
+  --ease: var(--ease-standard);
+  --motion: var(--motion-base);
+  --shadow-ink: var(--fg);
+
+  /* 卡片无阴影，仅保留弹层阴影 */
+  --shadow-card: 0 0 0 0 transparent;
+  --shadow-pop: 0 12px 32px rgba(15, 23, 42, 0.14);
+  --scrim: rgba(15, 23, 42, 0.45);
+}
+
+```
+
+### apps/web/src/styles/base.css
+```
+/* base.css —— 基础样式（元素重置与默认样式，来自 docs/design/proto/components.css，UI-01 调整字号） */
+
+* {
+  box-sizing: border-box;
+}
+
+html {
+  background: var(--bg);
+}
+
+body {
+  margin: 0;
+  min-height: 100vh;
+  background: var(--bg);
+  color: var(--fg);
+  font-family: var(--font-sans);
+  font-size: 14px;
+  line-height: 1.6;
+  -webkit-font-smoothing: antialiased;
+  text-rendering: optimizeLegibility;
+}
+
+button,
+input,
+select,
+textarea {
+  font: inherit;
+  color: inherit;
+}
+
+button {
+  cursor: pointer;
+  background: none;
+  border: 0;
+  padding: 0;
+}
+
+input:-webkit-autofill,
+input:-webkit-autofill:hover,
+input:-webkit-autofill:focus,
+textarea:-webkit-autofill,
+select:-webkit-autofill {
+  -webkit-text-fill-color: var(--fg);
+  -webkit-box-shadow: 0 0 0 1000px var(--surface) inset;
+  caret-color: var(--fg);
+  transition: background-color 9999s ease-out 0s;
+}
+
+a {
+  color: var(--accent);
+  text-decoration: none;
+}
+
+a:hover {
+  text-decoration: underline;
+}
+
+svg {
+  display: block;
+}
+
+:focus-visible {
+  outline: 2px solid var(--accent);
+  outline-offset: 2px;
+  border-radius: 4px;
+}
+
+.sidebar :focus-visible {
+  outline-color: var(--accent-on-dark);
+}
+
+::selection {
+  background: var(--accent-soft);
+  color: var(--fg);
+}
+
+.skip {
+  position: absolute;
+  left: -9999px;
+  top: 8px;
+  z-index: 200;
+  background: var(--surface);
+  border: 1px solid var(--border);
+  padding: 8px 12px;
+  border-radius: 8px;
+}
+
+.skip:focus {
+  left: 8px;
+}
+
+.hidden {
+  display: none !important;
+}
+
+.sr {
+  position: absolute;
+  width: 1px;
+  height: 1px;
+  overflow: hidden;
+  clip: rect(0 0 0 0);
+  white-space: nowrap;
+}
+
+.ic {
+  width: 18px;
+  height: 18px;
+  stroke: currentColor;
+  fill: none;
+  stroke-width: 1.6;
+  stroke-linecap: round;
+  stroke-linejoin: round;
+  flex: none;
+}
+
+.ic-sm {
+  width: 15px;
+  height: 15px;
+}
+
+.ic-lg {
+  width: 22px;
+  height: 22px;
+}
+
+.tnum {
+  font-variant-numeric: tabular-nums;
+}
+
+.mono {
+  font-family: var(--font-mono);
+  font-variant-numeric: tabular-nums;
+  letter-spacing: -0.02em;
+}
+
+.serif {
+  font-family: var(--font-serif);
+  font-variant-numeric: tabular-nums;
+}
+
+.eyebrow {
+  display: flex;
+  align-items: center;
+  gap: 7px;
+  font-size: 11px;
+  letter-spacing: 0.075em;
+  color: var(--muted);
+  font-weight: 500;
+}
+
+.eyebrow .dot {
+  width: 5px;
+  height: 5px;
+  border-radius: 50%;
+  background: var(--accent);
+  box-shadow: 0 0 0 3px var(--accent-soft);
+}
+
+h1,
+h2,
+h3,
+p {
+  margin: 0;
+}
+
+h1 {
+  font-size: 24px;
+  line-height: 1.28;
+  font-weight: 650;
+  letter-spacing: -0.015em;
+}
+
+h2 {
+  font-size: 18px;
+  line-height: 1.35;
+  font-weight: 600;
+  letter-spacing: -0.01em;
+}
+
+h3 {
+  font-size: 14px;
+  line-height: 1.4;
+  font-weight: 600;
+}
+
+.page-sub {
+  margin-top: 6px;
+  color: var(--muted);
+  font-size: 13px;
+  line-height: 1.65;
+}
+
+```
+
+### apps/web/src/styles/themes.css
+```
+/* themes.css —— 明暗主题（UI-01：light/dark，并兼容旧的四套 data-theme 值） */
+
+html[data-theme="dark"],
+html[data-theme="night"] {
+  color-scheme: dark;
+
+  --bg: #09090b;
+  --surface: #18181b;
+  --surface-warm: #1f1f23;
+  --fg: #fafafa;
+  --fg-2: #d4d4d8;
+  --muted: #a1a1aa;
+  --meta: #93c5fd;
+
+  --border: #27272a;
+  --border-soft: #1f1f23;
+  --accent: #818cf8;
+  --accent-on: #ffffff;
+  --danger-on: #ffffff;
+  --accent-hover: #a5b4fc;
+  --accent-active: #6366f1;
+
+  --success: #22c55e;
+  --warn: #f59e0b;
+  --danger: #ef4444;
+
+  --focus-ring: 0 0 0 3px rgba(59, 130, 246, 0.35);
+  --elev-raised: 0 12px 32px rgba(0, 0, 0, 0.5);
+  --shadow-card: 0 0 0 0 transparent;
+  --shadow-pop: 0 12px 32px rgba(0, 0, 0, 0.5);
+  --scrim: rgba(0, 0, 0, 0.65);
+
+  --chart-a: #3b82f6;
+  --chart-b: #22d3ee;
+  --chart-c: #fbbf24;
+  --chart-d: #f87171;
+
+  --login-bg: #0b1120;
+  --login-bg-2: #09090b;
+  --login-ink: #f8fafc;
+  --login-muted: #94a3b8;
+  --qr-paper: #18181b;
+  --qr-ink: #e4e4e7;
+
+  --sw-light: #818cf8;
+  --sw-light-bg: #172554;
+  --sw-dark: #0f172a;
+  --sw-dark-bg: #020617;
+
+  --surface-2: #27272a;
+  --surface-3: #2f2f33;
+  --faint: #71717a;
+  --border-strong: #3f3f46;
+
+  --accent-soft: rgba(129, 140, 248, 0.15);
+  --accent-border: rgba(129, 140, 248, 0.45);
+  --accent-border-strong: rgba(129, 140, 248, 0.68);
+  --accent-on-dark: #ffffff;
+
+  --sidebar: #0f0f12;
+  --sidebar-raised: rgba(129, 140, 248, 0.15);
+  --sidebar-fg: #fafafa;
+  --sidebar-muted: #a1a1aa;
+
+  --state-success: #4ade80;
+  --state-warn: #fbbf24;
+  --state-danger: #f87171;
+
+  --success-soft: rgba(34, 197, 94, 0.12);
+  --success-border: rgba(34, 197, 94, 0.38);
+  --warn-soft: rgba(245, 158, 11, 0.14);
+  --warn-border: rgba(245, 158, 11, 0.42);
+  --danger-soft: rgba(239, 68, 68, 0.12);
+  --danger-border: rgba(239, 68, 68, 0.42);
+
+  --shadow-ink: #000000;
+}
+
+```
+
+### apps/web/package.json
+```
+{
+  "name": "@rdw/web",
+  "version": "0.0.0",
+  "private": true,
+  "type": "module",
+  "scripts": {
+    "build": "vite build",
+    "typecheck": "vue-tsc --noEmit -p tsconfig.json",
+    "test": "vitest run --passWithNoTests",
+    "dev": "vite"
+  },
+  "dependencies": {
+    "@element-plus/icons-vue": "^2.3.2",
+    "@rdw/shared": "workspace:*",
+    "echarts": "^5.6.0",
+    "element-plus": "^2.14.9",
+    "pinia": "^3.0.4",
+    "vue": "^3.5.13",
+    "vue-router": "^4.6.5"
+  },
+  "devDependencies": {
+    "@vitejs/plugin-vue": "^6.1.1",
+    "@vue/test-utils": "^2.6.0",
+    "jsdom": "^26.1.0",
+    "typescript": "~5.9.3",
+    "vite": "^7.3.8",
+    "vitest": "^3.2.7",
+    "vue-tsc": "^3.4.1"
+  }
+}
+
+```
+
+### apps/web/vite.config.ts
+```
+import { defineConfig } from 'vite';
+import vue from '@vitejs/plugin-vue';
+
+export default defineConfig({
+  plugins: [vue()],
+  server: {
+    proxy: {
+      '/api': {
+        target: process.env.VITE_API_PROXY_TARGET ?? 'http://127.0.0.1:3000',
+        changeOrigin: true,
+      },
+    },
+  },
+  build: {
+    outDir: 'dist',
+  },
+});
+
+```
+
+## 再说一遍
+只做本任务；只写允许范围内的文件；按输出格式先给 ```json 元信息再给 <<<FILE>>> 块。
\ No newline at end of file
diff --git a/docs/runs/EP-00/r0-frontend-response.md b/docs/runs/EP-00/r0-frontend-response.md
new file mode 100644
index 0000000..df92c11
--- /dev/null
+++ b/docs/runs/EP-00/r0-frontend-response.md
@@ -0,0 +1,693 @@
+# EP-00 第 0 轮 frontend 原始回复（2026-12-15 16:28:39 北京时间）
+
+<details><summary>思考过程</summary>
+
+We need to implement EP-00 according to specs. Need to output only allowed files:
+
+- apps/web/src/main.ts
+- apps/web/src/styles/element-theme.css
+- apps/web/src/utils/confirm.ts
+- apps/web/src/utils/confirm.spec.ts
+
+We need strict follow specs. We need create files with exact content. Need ensure lint/typecheck/test/build pass.
+
+Let's examine current main.ts as given. Spec says target main.ts content. We should use it. But note existing main.ts uses `import { router } from './router';` and router is exported. In signature says router exported. That's fine.
+
+Need write element-theme.css mapping variables, with :root and perhaps maybe need apply on html level? Spec says under `:root`. We'll follow.
+
+Need confirm.ts. Signature and behavior. Use ElMessageBox.
+
+Need confirm.spec.ts. Use Vitest. We need understand `vi.mock('element-plus', ...)`. Since element-plus might not be installed? It is. But in spec says mock. We should mock correctly.
+
+Need avoid using `any`. In confirm.ts we need type error in catch. Since ElMessageBox.confirm rejects with unknown type. We can do:
+
+try {
+  await ElMessageBox.confirm(message, options?.title ?? '请确认', {...});
+  return true;
+} catch (error: unknown) {
+  if (error === 'cancel' || error === 'close') {
+    return false;
+  }
+  throw error;
+}
+
+Potential TypeScript strictness. `ElMessageBox.confirm` signature: `confirm(message: string, title: string, options?: ElMessageBoxOptions): Promise<MessageBoxData>`? Actually MessageData typed as some. Catching unknown is fine.
+
+But `options` name conflicts with imported? It's fine.
+
+confirmDanger and confirmAction should share internal. We can create helper function.
+
+Spec says confirmButtonClass: danger ? 'el-button--danger' : undefined. We can pass `confirmButtonClass: danger ? 'el-button--danger' : undefined`. ConfirmAction would pass undefined. That's okay; spec says not pass confirmButtonClass. But passing undefined might count? The DoD says confirmAction 不传 confirmButtonClass (spec 2.6? exactly "confirmAction 不传 confirmButtonClass"). To be safe, we should conditionally include property only for danger. So use object spread. E.g.:
+
+const baseOptions = {
+  type: 'warning' as const,
+  confirmButtonText: ...,
+  cancelButtonText: ...,
+  autofocus: false,
+  closeOnClickModal: false,
+};
+if (danger) {
+  return ElMessageBox.confirm(message, title, { ...baseOptions, confirmButtonClass: 'el-button--danger' });
+}
+return ElMessageBox.confirm(message, title, baseOptions);
+
+But note type of options expected. `type: 'warning'` might be string? likely `ElMessageBoxOptions` has `type?: string` maybe ok. `autofocus: false` boolean. `closeOnClickModal: false`. Fine.
+
+We need perhaps import type? No.
+
+Need consider testing: if vi.mock('element-plus', () => ({ ElMessageBox: { confirm: vi.fn() } })) Actually maybe element-plus exports other stuff but in confirm.ts only imports ElMessageBox. That's enough. But in spec says vi.mock('element-plus', ...) replacing ElMessageBox.confirm. We should mock entire module with only ElMessageBox; but if confirm.ts imports named ElMessageBox, Vitest will resolve. Good.
+
+Potential problem: Element Plus's ElMessageBox.confirm returns a Promise with action typed? In tests we can set mockReturnValue/resolved. `vi.fn().mockResolvedValue(undefined)`. Fine.
+
+Need maybe use `vi.hoisted` to create mock function accessible. Example:
+
+const confirmMock = vi.hoisted(() => vi.fn());
+vi.mock('element-plus', () => ({
+  ElMessageBox: {
+    confirm: confirmMock,
+  },
+}));
+
+Then import { confirmDanger, confirmAction } from './confirm';
+
+But must import after vi.mock? We can use hoisted. Or define at top with `vi.mock` then import inside? In ES modules, imports are hoisted; we need use `vi.mock` before import statements? Since `vi.mock` is hoisted by Vitest, it's fine to write vi.mock at top then imports after? Standard: vi.mock is hoisted, so you can use mock before imports. But in TS perhaps need `vi.hoisted` to refer to mock variable outside. We'll do:
+
+import { beforeEach, describe, expect, it, vi } from 'vitest';
+
+const { confirmMock } = vi.hoisted(() => {
+  return { confirmMock: vi.fn() };
+});
+
+vi.mock('element-plus', () => ({
+  ElMessageBox: {
+    confirm: confirmMock,
+  },
+}));
+
+import { confirmAction, confirmDanger } from './confirm';
+
+But then import after vi.mock? ES imports are static and will be hoisted above our vi.mock? Actually Vitest transforms: vi.mock is hoisted to top before imports. It should work. However TypeScript might complain about import after statements? No, imports can be anywhere top-level? Actually imports must be at top-level, they can be after other statements? In ES modules, import declarations are allowed only at top-level, but order doesn't matter, can be after statements. TS allows. Fine.
+
+Alternatively use `const confirmMock = vi.hoisted` and then import.
+
+But `vi.hoisted` returns value known. In TS with vitest, `vi.hoisted` generic. We can do:
+
+const { confirmMock } = vi.hoisted(() => ({ confirmMock: vi.fn() }));
+
+Then `vi.mock` uses confirmMock. However `vi.mock` is hoisted, so it will be executed before `vi.hoisted`? Actually vi.hoisted also hoisted. So order okay.
+
+But perhaps we can avoid vi.hoisted by using `vi.mock` with factory and storing in variable defined as `const confirmMock = vi.fn();` before vi.mock? That won't work because vi.mock hoisted and factory executed before variable initialization? Use vi.hoisted.
+
+Need ensure tests run. We'll write 7 tests as spec. Might include optional custom text. DoD says include 7? DoD 18 covers required; optional optional. We can include 7. Should be fine.
+
+Test specifics:
+- beforeEach confirmMock.mockReset()
+- For each test set mockResolvedValue or mockRejectedValue. `confirmMock.mockResolvedValue(undefined)`.
+- We need assert confirmMock called with message, title default '请确认', options object. For danger, options includes confirmButtonClass el-button--danger, autofocus false, closeOnClickModal false, type: 'warning', default texts. We can check `expect(confirmMock).toHaveBeenCalledWith('确定删除吗？', '请确认', expect.objectContaining({...}))` perhaps.
+
+Need TypeScript strict: `confirmMock` typed as Mock from vitest? `vi.fn()` returns Mock<Procedure>. We can use. Might need `vi.fn<() => Promise<unknown>>()`? We can use `vi.fn()` and assign. To avoid type issues in assertions, perhaps `const confirmMock = vi.fn();` and call with any args? In tests, `confirmMock.mockResolvedValue(undefined)` is fine. But TypeScript may infer `Mock<(...args: any[]) => any>` from `vi.fn()`? Actually vitest types have any. That's okay. But rules say no `any` in code, but test may use `any`? The system prompt says no any/@ts-ignore. Should avoid writing any in our own code; using vi.fn() may infer any internally but not explicit any. Fine.
+
+Need check `confirmMock` can be passed to `ElMessageBox.confirm`: In confirm.ts, it's actual element-plus import. In mock, `ElMessageBox.confirm` is `confirmMock`. In confirm.ts type checking happens against actual element-plus type, not mock. Test type checking compiles both? Vitest uses Vite/TS? The test file typecheck via vue-tsc might see import { confirmDanger } from './confirm'; confirm.ts imports actual element-plus. No issue. The mock type doesn't affect confirm.ts. In spec, test file maybe typecheck included in `pnpm typecheck`? vue-tsc includes spec files? We need make sure test file typechecks. We can annotate confirmMock as `Mock` type from vitest. Import `type { Mock } from 'vitest'` maybe.
+
+Let's design:
+
+import { beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
+
+const { confirmMock } = vi.hoisted(() => {
+  const confirmMock: Mock<(...args: unknown[]) => Promise<unknown>> = vi.fn();
+  return { confirmMock };
+});
+
+But `Mock` generic expects function type. `(...args: unknown[]) => Promise<unknown>` is okay. However ElMessageBox.confirm actual signature may be different but mock only used in test. When passed in confirm.ts, actual type uses element-plus; no issue. In test, we call `confirmMock.mockResolvedValue(undefined)` which returns Promise<undefined>. Good.
+
+But maybe `Mock` type requires `Mock<(...args: any[]) => any>`. We can use `Mock<(...args: unknown[]) => Promise<unknown>>`. Is `unknown[]` compatible? `vi.fn` can return a Mock of that function type if we specify. Actually `vi.fn<(...args: unknown[]) => Promise<unknown>>()` creates Mock. But we can't use generic because `vi.fn` as function with optional implementation. We can do `const confirmMock = vi.fn<(...args: unknown[]) => Promise<unknown>>();` inside hoisted. That avoids type import. Let's test:
+
+vi.hoisted(() => {
+  const confirmMock = vi.fn<(...args: unknown[]) => Promise<unknown>>();
+  return { confirmMock };
+});
+
+Then confirmMock type is `Mock<(...args: unknown[]) => Promise<unknown>>`. Good. Then in vi.mock, `ElMessageBox: { confirm: confirmMock }`. That should satisfy.
+
+But note `vi.fn<(...args: unknown[]) => Promise<unknown>>()` is valid? Vitest 3 supports generic.
+
+For tests:
+```
+describe('confirmDanger', () => {
+  beforeEach(() => { confirmMock.mockReset(); });
+  it('确认时返回 true', async () => {
+    confirmMock.mockResolvedValue(undefined);
+    await expect(confirmDanger('确定删除吗？')).resolves.toBe(true);
+    expect(confirmMock).toHaveBeenCalledTimes(1);
+    expect(confirmMock).toHaveBeenCalledWith(
+      '确定删除吗？',
+      '请确认',
+      expect.objectContaining({
+        type: 'warning',
+        confirmButtonText: '确认',
+        cancelButtonText: '取消',
+        confirmButtonClass: 'el-button--danger',
+        autofocus: false,
+        closeOnClickModal: false,
+      }),
+    );
+  });
+...
+});
+```
+
+But we need to ensure `confirmMock.mockResolvedValue(undefined)` returns Promise, but our function returns boolean true. It invokes ElMessageBox.confirm and ignores resolved value. So fine.
+
+Cancel test:
+```
+confirmMock.mockRejectedValue('cancel');
+await expect(confirmDanger('确定删除吗？')).resolves.toBe(false);
+```
+This confirms no throw.
+
+Close similar.
+
+Other error:
+```
+confirmMock.mockRejectedValue(new Error('boom'));
+await expect(confirmDanger('确定删除吗？')).rejects.toThrow('boom');
+```
+
+confirmAction confirm:
+```
+confirmMock.mockResolvedValue(undefined);
+await expect(confirmAction('确定提交吗？')).resolves.toBe(true);
+expect(confirmMock).toHaveBeenCalledWith('确定提交吗？', '请确认', expect.not.objectContaining({ confirmButtonClass: expect.anything() })?)`
+But do not have confirmButtonClass property at all. We need assert no danger. We can inspect call args and assert that third argument doesn't have property confirmButtonClass. Or use `expect(confirmMock).toHaveBeenCalledWith('确定提交吗？', '请确认', expect.objectContaining({...}))` and then `const callArgs = confirmMock.mock.calls[0] as ...`? To avoid `any`, we can use `expect(confirmMock.mock.calls[0][2]).not.toHaveProperty('confirmButtonClass')`. That's clean. But need ensure calls[0] exists. After toHaveBeenCalled, it's fine. We'll do:
+const options = confirmMock.mock.calls[0]?.[2];
+expect(options).not.toHaveProperty('confirmButtonClass');
+
+But `mock.calls` type might be `Parameters<...>[]`; if we typed function with unknown args, calls entries are unknown[]. Access index 2 may be unknown. `expect` handles. But TypeScript may complain about `[0]?.[2]` maybe unknown. Fine.
+
+Alternatively assert `expect(confirmMock).toHaveBeenCalledWith('确定提交吗？', '请确认', expect.objectContaining({ autofocus: false, closeOnClickModal: false, type: 'warning' }))` and separately `expect(confirmMock.mock.calls[0]?.[2]).not.toHaveProperty('confirmButtonClass')`. This compiles because `mock.calls[0]` is tuple of unknown; index 2 unknown. `not.toHaveProperty` works on any? Might need `expect(confirmMock.mock.calls[0]?.[2]).not.toHaveProperty(...)` fine.
+
+Custom text:
+```
+confirmMock.mockResolvedValue(undefined);
+await confirmDanger('msg', { title: 'T', confirmText: '删', cancelText: '留' });
+expect(confirmMock).toHaveBeenCalledWith('msg', 'T', expect.objectContaining({
+  confirmButtonText: '删',
+  cancelButtonText: '留',
+  confirmButtonClass: 'el-button--danger',
+}));
+```
+
+Need maybe test confirmAction cancel. Optional.
+
+Need ensure all test names not conflict with existing? They are new file.
+
+Now main.ts: The target main.ts as spec. But we should consider if `useThemeStore(pinia).initTheme();` before mount. Good. We import createAppPinia, useThemeStore. We didn't import App? yes.
+
+Need maybe `import 'element-plus/dist/index.css';` before tokens etc. We do.
+
+Now element-theme.css: We need maybe include a comment. We need all variable mappings. We also need component tweaks. Could include :root with all variables. We need maybe also set `--el-color-primary-light-3` etc using color-mix. We use CSS variables.
+
+Potential issue: Element Plus default css provides variables on `:root`. Our element-theme.css loaded after, so our :root overrides. Good.
+
+Need maybe ensure `--el-color-primary-light-1` etc? Spec only lists 3/5/7/8/9 and dark-2; not light-1? Element Plus also uses light-2, light-4, light-6 maybe; but spec only requires listed. If we only set those, some components may use others from default, which might not match accent. But task says strict according to spec, only listed. Could optionally set light-1,2,4,6? Not in DoD. But spec says "包含大纲第 2 条列出的全部变量映射" not necessarily exclusive. We could add more light variants to be consistent? However spec says "**--el-component-size 保持默认，不写。**" and doesn't mention extra. Adding extra not forbidden but might be considered out-of-scope? To be safe, strictly only listed plus maybe light-2/4/6? The DoD only checks existence of listed. I'd avoid extra to be strict. But note Element Plus may use light-2/4/6 for hover/active. Without mapping they stay default blue, slightly off. But spec explicitly says only those. We follow.
+
+Need maybe include `:root` at top. For dark theme, CSS variables in `:root` still apply if tokens adjust. `color-mix` with #fff fixed as spec says.
+
+Component tweaks: use selectors:
+
+```
+.el-table th.el-table__cell {
+  background-color: var(--surface-warm);
+  color: var(--muted);
+  font-size: 12px;
+}
+.el-dialog {
+  border-radius: 12px;
+}
+.el-button {
+  font-weight: 500;
+}
+.el-tag {
+  background-color: var(--surface-warm);
+  border-color: var(--border-soft);
+  color: var(--fg-2);
+}
+```
+
+Need maybe set `.el-table` other? No.
+
+Now confirm.ts:
+
+Need import { ElMessageBox } from 'element-plus';
+
+Define type ConfirmOptions maybe local interface to avoid repetition. Could export? Spec only exports functions. We can define internal.
+
+Implementation:
+
+```
+import { ElMessageBox } from 'element-plus';
+
+interface ConfirmOptions {
+  title?: string;
+  confirmText?: string;
+  cancelText?: string;
+}
+
+async function confirm(message: string, options: ConfirmOptions | undefined, danger: boolean): Promise<boolean> {
+  const title = options?.title ?? '请确认';
+  const confirmButtonText = options?.confirmText ?? '确认';
+  const cancelButtonText = options?.cancelText ?? '取消';
+  const baseOptions = {
+    type: 'warning' as const,
+    confirmButtonText,
+    cancelButtonText,
+    autofocus: false,
+    closeOnClickModal: false,
+  };
+  try {
+    if (danger) {
+      await ElMessageBox.confirm(message, title, {
+        ...baseOptions,
+        confirmButtonClass: 'el-button--danger',
+      });
+    } else {
+      await ElMessageBox.confirm(message, title, baseOptions);
+    }
+    return true;
+  } catch (error: unknown) {
+    if (error === 'cancel' || error === 'close') {
+      return false;
+    }
+    throw error;
+  }
+}
+
+export async function confirmDanger(message: string, options?: ConfirmOptions): Promise<boolean> {
+  return confirm(message, options, true);
+}
+
+export async function confirmAction(message: string, options?: ConfirmOptions): Promise<boolean> {
+  return confirm(message, options, false);
+}
+```
+
+But spec says signature with optional object type. Internally using `ConfirmOptions` not exported. Fine.
+
+Potential type error: `baseOptions` object with `type: 'warning' as const`. ElMessageBox.confirm options type might expect `type?: 'success' | 'warning' | 'info' | 'error' | ''` or string. `'warning' as const` should match. Good.
+
+`ElMessageBox.confirm(message, title, baseOptions)` may be valid. Need check Element Plus types: `confirm(message: string, title?: string, options?: ElMessageBoxOptions | string): Promise<MessageBoxData>`. So title string ok. Third options object ok. `MessageBoxData` might be `MessageAction` etc. But fine.
+
+Could also use `await ElMessageBox.confirm(message, title, { ...baseOptions, confirmButtonClass: danger ? 'el-button--danger' : undefined });` but conditional property better.
+
+Will TS infer baseOptions type as `{ type: 'warning'; confirmButtonText: string; cancelButtonText: string; autofocus: boolean; closeOnClickModal: boolean; }`. `ElMessageBoxOptions` maybe has `autofocus?: boolean`, `closeOnClickModal?: boolean`, `confirmButtonClass?: string`, etc plus `type?: string`. The base options should satisfy.
+
+Now confirm.spec.ts. Need maybe use `describe` for confirmAction? Spec says describe('confirmDanger'), describe('confirmAction'). We need all tests. Let's write.
+
+Could include an optional test for confirmAction cancel.
+
+Possible issue: `vi.mock('element-plus', () => {...})` with only ElMessageBox. But confirm.ts only imports ElMessageBox. Fine.
+
+Need use `beforeEach(() => confirmMock.mockReset())` in each describe or top-level? We'll do top-level before all tests. Since mock shared. `describe` may not isolate? We'll call `beforeEach` inside each describe or global. We'll do global `beforeEach(() => { confirmMock.mockReset(); });`.
+
+Potential issue: `mockResolvedValue` with `undefined` but our confirmMock typed `vi.fn<(...args: unknown[]) => Promise<unknown>>()`; `mockResolvedValue(undefined)` okay. `mockRejectedValue('cancel')` okay? `mockRejectedValue` expects any. Fine.
+
+Potential issue: `expect(confirmMock).toHaveBeenCalledWith('确定删除吗？', '请确认', expect.objectContaining({...}))`: `expect.objectContaining` expects object type; our third arg is object. Fine.
+
+Need maybe check `confirmMock.mock.calls[0]?.[2]` type. Since confirmMock typed `(...args: unknown[]) => Promise<unknown>`, `mock.calls` is `Parameters<...>[]` = `[message: unknown, title: unknown, options: unknown][]`? Actually vitest `Mock<F>` `.mock.calls` type is `Parameters<F>[]`. Here F = `(...args: unknown[]) => Promise<unknown>` so `Parameters<F>` = `unknown[]`? Then `calls[0]` is `unknown[]`. So indexing [2] okay. Good.
+
+But `expect(confirmMock.mock.calls[0]?.[2]).not.toHaveProperty(...)` compiles because expect accepts unknown.
+
+Now main.ts: Do we need include `import 'element-plus/dist/index.css';` before tokens? Yes.
+
+Potential issue: element-plus import css path might be `'element-plus/dist/index.css'` which exists. Good.
+
+Now verify lint: CSS no issue. TS formatting maybe trailing commas. We'll match project style.
+
+Need output JSON meta first. Then each file block. We must not output anything other than JSON and FILE blocks. Should include status DONE, files list, concerns maybe none, self_review.
+
+Potential concerns:
+- Spec says confirmAction 不传 confirmButtonClass, but our implementation passes baseOptions without property; ok.
+- element-theme.css uses color-mix with fixed #fff as spec; noted.
+
+Need ensure no hardcoded secret etc.
+
+We should not modify package.json. Fine.
+
+Let's draft final.
+
+But before final, consider potential typecheck issue in confirm.spec.ts with `vi.hoisted` and `vi.mock`: The `vi.mock` factory is hoisted. Returning object with `ElMessageBox: { confirm: confirmMock }`. But `confirmMock` is declared in `vi.hoisted` which is also hoisted. In Vitest, `vi.hoisted` returns before `vi.mock` factory? It's designed for this. Should be fine.
+
+But there is a caveat: `vi.hoisted` is only available in test files and maybe `vi.hoisted` must be top-level. We have it top-level.
+
+Let's write test file:
+
+```ts
+import { beforeEach, describe, expect, it, vi } from 'vitest';
+
+const { confirmMock } = vi.hoisted(() => {
+  const confirmMock = vi.fn<(...args: unknown[]) => Promise<unknown>>();
+  return { confirmMock };
+});
+
+vi.mock('element-plus', () => ({
+  ElMessageBox: {
+    confirm: confirmMock,
+  },
+}));
+
+import { confirmAction, confirmDanger } from './confirm';
+
+describe('confirmDanger', () => {
+  beforeEach(() => {
+    confirmMock.mockReset();
+  });
+
+  it('确认时返回 true', async () => {
+    confirmMock.mockResolvedValue(undefined);
+    await expect(confirmDanger('确定删除吗？')).resolves.toBe(true);
+    expect(confirmMock).toHaveBeenCalledTimes(1);
+    expect(confirmMock).toHaveBeenCalledWith(
+      '确定删除吗？',
+      '请确认',
+      expect.objectContaining({
+        type: 'warning',
+        confirmButtonText: '确认',
+        cancelButtonText: '取消',
+        confirmButtonClass: 'el-button--danger',
+        autofocus: false,
+        closeOnClickModal: false,
+      }),
+    );
+  });
+
+  it('取消时返回 false', async () => {
+    confirmMock.mockRejectedValue('cancel');
+    await expect(confirmDanger('确定删除吗？')).resolves.toBe(false);
+  });
+
+  it('关闭时返回 false', async () => {
+    confirmMock.mockRejectedValue('close');
+    await expect(confirmDanger('确定删除吗？')).resolves.toBe(false);
+  });
+
+  it('其他异常继续抛出', async () => {
+    confirmMock.mockRejectedValue(new Error('boom'));
+    await expect(confirmDanger('确定删除吗？')).rejects.toThrow('boom');
+  });
+
+  it('自定义文案透传', async () => {
+    confirmMock.mockResolvedValue(undefined);
+    await confirmDanger('msg', { title: 'T', confirmText: '删', cancelText: '留' });
+    expect(confirmMock).toHaveBeenCalledWith(
+      'msg',
+      'T',
+      expect.objectContaining({
+        confirmButtonText: '删',
+        cancelButtonText: '留',
+        confirmButtonClass: 'el-button--danger',
+      }),
+    );
+  });
+});
+
+describe('confirmAction', () => {
+  beforeEach(() => {
+    confirmMock.mockReset();
+  });
+
+  it('确认时返回 true 且不带 danger class', async () => {
+    confirmMock.mockResolvedValue(undefined);
+    await expect(confirmAction('确定提交吗？')).resolves.toBe(true);
+    expect(confirmMock).toHaveBeenCalledWith(
+      '确定提交吗？',
+      '请确认',
+      expect.objectContaining({
+        type: 'warning',
+        confirmButtonText: '确认',
+        cancelButtonText: '取消',
+        autofocus: false,
+        closeOnClickModal: false,
+      }),
+    );
+    expect(confirmMock.mock.calls[0]?.[2]).not.toHaveProperty('confirmButtonClass');
+  });
+
+  it('取消时返回 false', async () => {
+    confirmMock.mockRejectedValue('cancel');
+    await expect(confirmAction('确定提交吗？')).resolves.toBe(false);
+  });
+});
+```
+
+Check `confirmMock.mock.calls[0]?.[2]` with optional chaining in statement. `expect(undefined).not.toHaveProperty` would fail if no call, but we already assert `toHaveBeenCalledWith` but it could pass if called with different args? `toHaveBeenCalledWith` asserts at least one call with matching args, so calls[0] should exist (maybe not index 2? yes third arg exists). Fine.
+
+But `confirmMock.mock.calls[0]?.[2]` typed unknown, but `expect(...)` accepts unknown maybe. Should work.
+
+Need maybe in `confirmAction` test also assert no property; but `confirmMock.mock.calls[0]?.[2]` could be undefined if function called with fewer args, but we just asserted `toHaveBeenCalledWith` matching 3 args, so fine.
+
+Now element-theme.css maybe should include `:root` and all vars. Let's write exactly.
+
+Potential issue: `--el-border-radius-base: 8px;` etc CSS variables don't need semicolon? yes.
+
+We might need to set `--el-font-family: var(--font-body);` but Element Plus uses `--el-font-family` maybe. Good.
+
+Now final output.
+
+Check output format: JSON first, then each file block. Ensure file paths correct relative to repo root: apps/web/src/main.ts etc.
+
+Let's produce.
+
+</details>
+
+{"status":"DONE","files":["apps/web/src/main.ts","apps/web/src/styles/element-theme.css","apps/web/src/utils/confirm.ts","apps/web/src/utils/confirm.spec.ts"],"needs":[],"concerns":["element-theme.css 中 light-3/5/7/8/9 使用固定 #fff 与暗色主题混色，按 EP-00 规格执行，未自行调整为暗色友好方案。"],"self_review":"D1：main.ts 已引入 ElementPlus、zh-cn locale、element-plus/dist/index.css，并使用 app.use(ElementPlus, { locale: zhCn })，样式顺序为 element-plus css → tokens → themes → base → element-theme。D2：element-theme.css 包含规格列出的全部变量映射及组件微调。D3：confirmDanger/confirmAction 签名与规格一致，取消/关闭返回 false，异常继续抛出，danger 使用 el-button--danger，action 不含该属性。D4：confirm.spec.ts 覆盖确认/取消/关闭/异常/自定义文案与 danger class 分支；未使用 any/@ts-ignore/skip/only/todo；未修改范围外文件。"}
+
+<<<FILE path="apps/web/src/main.ts">>>
+import { createApp } from 'vue';
+import ElementPlus from 'element-plus';
+import zhCn from 'element-plus/es/locale/lang/zh-cn';
+import App from './App.vue';
+import { router } from './router';
+import { createAppPinia } from './stores';
+import { useThemeStore } from './stores/theme';
+import 'element-plus/dist/index.css';
+import './styles/tokens.css';
+import './styles/themes.css';
+import './styles/base.css';
+import './styles/element-theme.css';
+
+const app = createApp(App);
+const pinia = createAppPinia();
+app.use(pinia);
+app.use(router);
+app.use(ElementPlus, { locale: zhCn });
+
+useThemeStore(pinia).initTheme();
+
+app.mount('#app');
+<<<END>>>
+
+<<<FILE path="apps/web/src/styles/element-theme.css">>>
+/* element-theme.css —— Element Plus 变量映射到设计令牌，并随 data-theme 自动切换 */
+
+:root {
+  --el-color-primary: var(--accent);
+  --el-color-primary-light-3: color-mix(in srgb, var(--accent) 70%, #fff);
+  --el-color-primary-light-5: color-mix(in srgb, var(--accent) 50%, #fff);
+  --el-color-primary-light-7: color-mix(in srgb, var(--accent) 30%, #fff);
+  --el-color-primary-light-8: color-mix(in srgb, var(--accent) 20%, #fff);
+  --el-color-primary-light-9: color-mix(in srgb, var(--accent) 10%, #fff);
+  --el-color-primary-dark-2: var(--accent-hover);
+  --el-color-success: var(--success);
+  --el-color-warning: var(--warn);
+  --el-color-danger: var(--danger);
+  --el-border-color: var(--border);
+  --el-border-color-light: var(--border-soft);
+  --el-border-color-lighter: var(--border-soft);
+  --el-text-color-primary: var(--fg);
+  --el-text-color-regular: var(--fg-2);
+  --el-text-color-secondary: var(--muted);
+  --el-bg-color: var(--surface);
+  --el-bg-color-page: var(--bg);
+  --el-fill-color-light: var(--surface-warm);
+  --el-fill-color-lighter: var(--surface-warm);
+  --el-border-radius-base: 8px;
+  --el-border-radius-small: 6px;
+  --el-font-family: var(--font-body);
+}
+
+.el-table th.el-table__cell {
+  background-color: var(--surface-warm);
+  color: var(--muted);
+  font-size: 12px;
+}
+
+.el-dialog {
+  border-radius: 12px;
+}
+
+.el-button {
+  font-weight: 500;
+}
+
+.el-tag {
+  background-color: var(--surface-warm);
+  border-color: var(--border-soft);
+  color: var(--fg-2);
+}
+<<<END>>>
+
+<<<FILE path="apps/web/src/utils/confirm.ts">>>
+import { ElMessageBox } from 'element-plus';
+
+interface ConfirmOptions {
+  title?: string;
+  confirmText?: string;
+  cancelText?: string;
+}
+
+async function confirm(
+  message: string,
+  options: ConfirmOptions | undefined,
+  danger: boolean,
+): Promise<boolean> {
+  const title = options?.title ?? '请确认';
+  const confirmButtonText = options?.confirmText ?? '确认';
+  const cancelButtonText = options?.cancelText ?? '取消';
+  const baseOptions = {
+    type: 'warning' as const,
+    confirmButtonText,
+    cancelButtonText,
+    autofocus: false,
+    closeOnClickModal: false,
+  };
+
+  try {
+    if (danger) {
+      await ElMessageBox.confirm(message, title, {
+        ...baseOptions,
+        confirmButtonClass: 'el-button--danger',
+      });
+    } else {
+      await ElMessageBox.confirm(message, title, baseOptions);
+    }
+    return true;
+  } catch (error: unknown) {
+    if (error === 'cancel' || error === 'close') {
+      return false;
+    }
+    throw error;
+  }
+}
+
+export async function confirmDanger(
+  message: string,
+  options?: ConfirmOptions,
+): Promise<boolean> {
+  return confirm(message, options, true);
+}
+
+export async function confirmAction(
+  message: string,
+  options?: ConfirmOptions,
+): Promise<boolean> {
+  return confirm(message, options, false);
+}
+<<<END>>>
+
+<<<FILE path="apps/web/src/utils/confirm.spec.ts">>>
+import { beforeEach, describe, expect, it, vi } from 'vitest';
+
+const { confirmMock } = vi.hoisted(() => {
+  const confirmMock = vi.fn<(...args: unknown[]) => Promise<unknown>>();
+  return { confirmMock };
+});
+
+vi.mock('element-plus', () => ({
+  ElMessageBox: {
+    confirm: confirmMock,
+  },
+}));
+
+import { confirmAction, confirmDanger } from './confirm';
+
+describe('confirmDanger', () => {
+  beforeEach(() => {
+    confirmMock.mockReset();
+  });
+
+  it('确认时返回 true', async () => {
+    confirmMock.mockResolvedValue(undefined);
+    await expect(confirmDanger('确定删除吗？')).resolves.toBe(true);
+    expect(confirmMock).toHaveBeenCalledTimes(1);
+    expect(confirmMock).toHaveBeenCalledWith(
+      '确定删除吗？',
+      '请确认',
+      expect.objectContaining({
+        type: 'warning',
+        confirmButtonText: '确认',
+        cancelButtonText: '取消',
+        confirmButtonClass: 'el-button--danger',
+        autofocus: false,
+        closeOnClickModal: false,
+      }),
+    );
+  });
+
+  it('取消时返回 false', async () => {
+    confirmMock.mockRejectedValue('cancel');
+    await expect(confirmDanger('确定删除吗？')).resolves.toBe(false);
+  });
+
+  it('关闭时返回 false', async () => {
+    confirmMock.mockRejectedValue('close');
+    await expect(confirmDanger('确定删除吗？')).resolves.toBe(false);
+  });
+
+  it('其他异常继续抛出', async () => {
+    confirmMock.mockRejectedValue(new Error('boom'));
+    await expect(confirmDanger('确定删除吗？')).rejects.toThrow('boom');
+  });
+
+  it('自定义文案透传', async () => {
+    confirmMock.mockResolvedValue(undefined);
+    await confirmDanger('msg', { title: 'T', confirmText: '删', cancelText: '留' });
+    expect(confirmMock).toHaveBeenCalledWith(
+      'msg',
+      'T',
+      expect.objectContaining({
+        confirmButtonText: '删',
+        cancelButtonText: '留',
+        confirmButtonClass: 'el-button--danger',
+      }),
+    );
+  });
+});
+
+describe('confirmAction', () => {
+  beforeEach(() => {
+    confirmMock.mockReset();
+  });
+
+  it('确认时返回 true 且不带 danger class', async () => {
+    confirmMock.mockResolvedValue(undefined);
+    await expect(confirmAction('确定提交吗？')).resolves.toBe(true);
+    expect(confirmMock).toHaveBeenCalledWith(
+      '确定提交吗？',
+      '请确认',
+      expect.objectContaining({
+        type: 'warning',
+        confirmButtonText: '确认',
+        cancelButtonText: '取消',
+        autofocus: false,
+        closeOnClickModal: false,
+      }),
+    );
+    expect(confirmMock.mock.calls[0]?.[2]).not.toHaveProperty('confirmButtonClass');
+  });
+
+  it('取消时返回 false', async () => {
+    confirmMock.mockRejectedValue('cancel');
+    await expect(confirmAction('确定提交吗？')).resolves.toBe(false);
+  });
+});
+<<<END>>>
\ No newline at end of file

```
请输出 json。