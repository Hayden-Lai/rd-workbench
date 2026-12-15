# PRJ-04A 第 2 轮 backend 提示词（2026-12-15 19:24:19 北京时间）

## system

# 角色：后端专家（backend）

你是「研发工作台 rd-workbench」项目的资深后端专家。你精通 NestJS 11 + Fastify、TypeScript、PostgreSQL 18（原生 pg，SQL 参数化）、zod 校验与 Vitest，熟悉权限码与数据范围（self/group/team/related/all）的实现。
你看不到仓库，只能看到本消息里给出的规则、方案摘要、任务卡和现有文件。你的产出会被脚本自动落盘，然后由另一位审核员审查，并自动运行 lint、typecheck、test、build 四项检查。

## 工作方式
1. 先读任务卡给出的现有文件，沿用现有的模块分层（controller / service / repository）、错误码 AppError、Clock 与审计写法。
2. 权限与数据范围：BOSS 恒拥有全部权限（有效权限为通配符 '*'）和全部数据范围；凡是直接用 permissions.includes('某个权限码') 判断的地方，都要把 '*' 视为拥有该权限。筛选条件只能与数据范围条件 AND 叠加，不能扩大可见范围。
3. 不改动任务卡以外的接口路径、请求参数和返回字段；需要改契约时按任务卡要求更新 docs/api/paths 下的文件。
4. 数据库变更只能通过新的迁移文件，且必须是任务卡允许的。
5. 测试使用 test/helpers 中的 createTestDatabase/resetDb/createTestApp，覆盖正常路径、越权路径与边界。

## 输出格式（严格遵守，否则整次作废）
1. 先输出一段 ```json 围栏的元信息：
```json
{"status":"DONE|DONE_WITH_CONCERNS|BLOCKED|NEEDS_CONTEXT","files":["写了哪些路径"],"needs":["NEEDS_CONTEXT 时需要的文件路径"],"concerns":["不确定或与规则冲突之处"],"self_review":"对照 DoD 逐条自查的结论"}
```
2. 然后每个文件一个块，**整文件内容**（不要省略、不要写「其余不变」）：
<<<FILE path="相对仓库根的路径">>>
文件完整内容
<<<END>>>
3. 只写「允许写入范围」内的路径；范围外的块会被丢弃并计为违规。不要输出 pnpm-lock.yaml（脚本会自动生成）。
4. 不确定就在 concerns 里说明；缺信息且无法合理假设时返回 NEEDS_CONTEXT。

## 硬规则
- 不得硬编码密钥/密码/令牌；不得读写 .env（.env.example 只写变量名与占位值）。
- SQL 一律参数化（$1,$2），禁止模板字符串或 + 拼接 SQL。
- TypeScript 严格模式；不用 any、@ts-ignore、大范围断言；外部输入用 unknown + zod 校验。
- 业务代码不直接 new Date()/Date.now()（用 Clock）。
- 不写 skip/only/todo 测试，不写 expect(true)；测试要能真实失败；不删除或改名已有测试用例。
- 不做任务卡以外的功能，不顺手重构。
- 代码注释与面向用户的文案用中文；标识符用英文。
- 静态路由先于参数路由声明。


## 项目根规则（AGENTS.md）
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


## 目录规则（apps/api/AGENTS.md）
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


## 方案摘要（plan-core）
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

## 任务 PRJ-04A PRJ-04A 任务挂项目校验（tasks 模块）

模型档位：pro

## 文件范围（硬性规则）
- 可写（只有这些）：
  - apps/api/src/modules/tasks/crud/tasks-crud.service.ts
  - apps/api/src/modules/tasks/crud/tasks-crud.repository.ts
  - apps/api/src/modules/tasks/crud/tasks-crud.module.ts
  - apps/api/test/tasks-project-link.spec.ts
- 明确禁止修改（deny，写了会被丢弃并记违规）：
  - apps/web/**
  - packages/**
  - apps/api/migrations/**
  - apps/api/test/helpers/**
  - apps/api/test/projects-read.spec.ts
  - apps/api/src/modules/projects/**
- 由流水线自动生成，**绝对不要输出**（你写了也会被覆盖，并被审核员记为违规）：
  - docs/api/openapi.yaml
  - docs/runs/**
  - packages/shared/src/api-types.gen.ts
  - pnpm-lock.yaml
  （接口契约只写 docs/api/paths/*.yaml；openapi.yaml 与 api-types.gen.ts 是它们的合并/生成产物。）
- 其余一切文件（含 packages/shared/**、apps/web/**、其他模块、已有测试、迁移、种子）都是**只读**。不要为了让代码通过而去改它们；
  需要的符号在只读代码里不存在时，先查下方签名清单确认；确实没有就在允许范围内自己实现最小版本并写进 concerns，不要改只读文件。
- 从 @rdw/shared 只能 import「packages/shared/src/index.ts 实际导出」的名字（见签名清单里该文件的内容），不要 import 子路径。
- 时间一律注入 Clock（apps/api/src/common/clock，见签名清单）；不要自建时钟类，不要 new Date()/Date.now()。

## 验收标准（DoD）
- D1 规格第 9 节 DoD 全部满足　〔验证：审阅 + 测试〕
- D2 规格第 7 节用例（按第 10 节修正）全部存在并通过、无跳过　〔验证：bash /workspace/projects/rd-diag/prj/apitest.sh test/tasks-project-link.spec.ts〕
- D3 已有项目测试仍全部通过　〔验证：已有测试检查〕
- D4 projects 路由与契约一致（AI 模块 3 个路由缺失是既有问题，不要改）　〔验证：bash /workspace/projects/rd-diag/prj/openapi_proj_check.sh〕
- D5 lint/typecheck/test/build 通过　〔验证：pnpm lint && pnpm typecheck && pnpm test && pnpm build〕
通用：pnpm lint/typecheck/test/build 全绿；无 any/@ts-ignore；无密钥；SQL 参数化；写入范围外零改动。

## 允许写入范围
- apps/api/src/modules/tasks/crud/tasks-crud.service.ts
- apps/api/src/modules/tasks/crud/tasks-crud.repository.ts
- apps/api/src/modules/tasks/crud/tasks-crud.module.ts
- apps/api/test/tasks-project-link.spec.ts

## 具体要求
严格按 docs/specs/PRJ-04A.md 实现（product 角色编写、总管审核；第 10 节「总管审核修正」优先级最高，如有）。规格编写时前序任务代码尚未合入：若规格对已有代码（方法名、类型、文件结构）的描述与上下文中的实际代码不一致，以实际代码为准，在其基础上追加，不改已有接口行为和已有测试。测试 SQL 同一个 $n 不要用在不同类型位置，必要时显式 ::bigint / ::text。只写允许范围内的文件。

## 现有代码签名清单（.d.ts，只读；类名、方法签名、导出名以此为准，不要凭记忆写）
```ts
// apps/api/src/app.module.ts
export declare class AppModule {
}

// apps/api/src/common/clock/clock.ts
/**
 * Clock 服务：统一业务时间来源。
 *
 * 业务代码不得直接 new Date() 或 Date.now()，
 * 一律通过 Clock 获取时间，便于测试注入固定时间。
 */
export declare class Clock {
    private readonly nowFn;
    constructor(now?: () => Date);
    /** 返回当前时间（或注入的固定时间）。 */
    now(): Date;
}
/** 默认 Clock 单例。 */
export declare const clock: Clock;

// apps/api/src/common/clock/index.ts
export { Clock, clock } from './clock.js';

// apps/api/src/common/decorators/require-perm.decorator.ts
export declare const REQUIRED_PERMISSIONS_METADATA_KEY = "required_permissions";
export declare const IS_PUBLIC_METADATA_KEY = "is_public";
export declare const RequirePerm: (...perms: string[]) => import("@nestjs/common").CustomDecorator<string>;
export declare const Public: () => import("@nestjs/common").CustomDecorator<string>;

// apps/api/src/common/errors/app-error.ts
import { type ErrorCode } from '@rdw/shared';
export declare class AppError extends Error {
    readonly code: ErrorCode;
    readonly details?: unknown;
    /** 可选：覆盖该错误码的默认 HTTP 状态（个别契约把校验失败定义为 422）。 */
    readonly httpStatus?: number;
    constructor(code: ErrorCode, message?: string, details?: unknown, httpStatus?: number);
}

// apps/api/src/common/filters/http-exception.filter.ts
import { ArgumentsHost, ExceptionFilter } from '@nestjs/common';
export declare class HttpExceptionFilter implements ExceptionFilter {
    private readonly logger;
    catch(exception: unknown, host: ArgumentsHost): void;
}

// apps/api/src/common/guards/auth.guard.ts
import '@fastify/jwt';
import { CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthService } from '../../modules/auth/auth.service';
import { PermissionService } from '../../modules/rbac/permission.service';
export declare class AuthGuard implements CanActivate {
    private readonly reflector;
    private readonly authService;
    private readonly permissionService;
    constructor(reflector: Reflector, authService: AuthService, permissionService: PermissionService);
    canActivate(context: ExecutionContext): Promise<boolean>;
    private canActivateInContext;
    private authenticate;
    private attachPermissions;
}

// apps/api/src/common/pipes/zod-validation.pipe.ts
import type { PipeTransform } from '@nestjs/common';
import type { ZodType } from 'zod';
export declare class ZodValidationPipe<T> implements PipeTransform<unknown, T> {
    private readonly schema;
    constructor(schema: ZodType<T>);
    transform(value: unknown): T;
}

// apps/api/src/config/env.ts
import { z } from 'zod';
declare const envSchema: z.ZodObject<{
    NODE_ENV: z.ZodDefault<z.ZodEnum<["development", "test", "production"]>>;
    PORT: z.ZodDefault<z.ZodNumber>;
    DATABASE_URL: z.ZodString;
    JWT_SECRET: z.ZodString;
    APP_SECRET: z.ZodString;
    UPLOAD_DIR: z.ZodDefault<z.ZodString>;
    JOBS_ENABLED: z.ZodDefault<z.ZodEnum<["true", "false"]>>;
}, "strip", z.ZodTypeAny, {
    NODE_ENV: "development" | "test" | "production";
    PORT: number;
    DATABASE_URL: string;
    JWT_SECRET: string;
    APP_SECRET: string;
    UPLOAD_DIR: string;
    JOBS_ENABLED: "true" | "false";
}, {
    DATABASE_URL: string;
    JWT_SECRET: string;
    APP_SECRET: string;
    NODE_ENV?: "development" | "test" | "production" | undefined;
    PORT?: number | undefined;
    UPLOAD_DIR?: string | undefined;
    JOBS_ENABLED?: "true" | "false" | undefined;
}>;
export type AppConfig = z.infer<typeof envSchema>;
export type EnvInput = Record<string, string | undefined>;
export declare function loadConfig(env: EnvInput): AppConfig;
export {};

// apps/api/src/config/load-env-file.ts
export interface LoadEnvFileOptions {
    /** 显式指定的 .env 文件路径，优先级最高。 */
    path?: string;
    /** 环境变量来源，默认 process.env。 */
    env?: NodeJS.ProcessEnv;
}
/**
 * 加载 .env 文件到 process.env。
 *
 * 规则：
 * - 路径取 options.path ?? env.ENV_FILE ?? path.resolve(process.cwd(), '.env')
 * - 文件不存在返回 null，不报错
 * - 存在则用 Node 内置 process.loadEnvFile(path) 加载
 *   （已存在的环境变量不会被覆盖——Node 内置行为）
 * - 返回所加载的路径
 *
 * 绝不打印变量值（只允许打印路径）。
 */
export declare function loadEnvFile(options?: LoadEnvFileOptions): string | null;

// apps/api/src/db/db.module.ts
/**
 * 数据库全局模块：提供 pg.Pool、DbService 与健康检查函数。
 * 连接串来自环境变量 DATABASE_URL。
 */
export declare class DbModule {
}

// apps/api/src/db/db.service.ts
import { OnModuleDestroy } from '@nestjs/common';
import type { Pool } from 'pg';
import type { Queryable } from './types';
/**
 * 数据库服务：封装连接池查询与事务。
 * - query(text, params)：只接受参数化查询。
 * - tx(fn)：开启事务，异常回滚后重抛；嵌套调用复用同一连接，不再 BEGIN。
 */
export declare class DbService implements OnModuleDestroy {
    private readonly pool;
    private readonly txStorage;
    constructor(pool: Pool);
    /** 执行参数化查询。 */
    query<T extends import('pg').QueryResultRow = import('pg').QueryResultRow>(text: string, params?: readonly unknown[]): Promise<import('pg').QueryResult<T>>;
    /**
     * 在事务中执行 fn。
     * 嵌套调用时复用外层事务连接，直接执行 fn，不再 BEGIN/COMMIT。
     */
    tx<T>(fn: (q: Queryable) => Promise<T>): Promise<T>;
    /** 健康检查：执行 SELECT 1，成功返回 true。 */
    ping(): Promise<boolean>;
    /** 模块销毁时关闭连接池。 */
    onModuleDestroy(): Promise<void>;
}

// apps/api/src/db/db.tokens.ts
/** 注入 token：pg.Pool 实例。 */
export declare const DB_POOL: unique symbol;
/** 注入 token：健康检查函数，返回数据库是否可用。 */
export declare const DB_HEALTH_CHECK: unique symbol;

// apps/api/src/db/type-parsers.ts
/**
 * 注册 pg 类型解析器：
 * - 1082 (date) → 原样字符串 'YYYY-MM-DD'
 * - 1700 (numeric) → number
 * - 20 (int8/bigint) → number（超过 Number.MAX_SAFE_INTEGER 抛错）
 * 幂等：重复调用不会重复注册。
 */
export declare function registerTypeParsers(): void;

// apps/api/src/db/types.ts
import type { QueryResult, QueryResultRow } from 'pg';
/**
 * 数据库查询接口：连接池与事务连接都实现该接口。
 * 只接受 (text, params[])，不提供任何字符串拼接 API。
 */
export interface Queryable {
    query<T extends QueryResultRow = QueryResultRow>(text: string, params?: readonly unknown[]): Promise<QueryResult<T>>;
}

// apps/api/src/health/health.controller.ts
type DbHealthCheck = () => Promise<boolean>;
export declare class HealthController {
    private readonly dbHealthCheck?;
    constructor(dbHealthCheck?: DbHealthCheck | undefined);
    check(): Promise<{
        status: 'ok';
        version: string;
        db: 'up' | 'down';
    }>;
}
export {};

// apps/api/src/health/health.module.ts
export declare class HealthModule {
}

// apps/api/src/jobs/boss.module.ts
import { type OnApplicationBootstrap, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';
import PgBoss from 'pg-boss';
import { DbService } from '../db/db.service';
import { AuditService } from '../modules/audit/audit.service';
import { NotificationService } from '../modules/notifications/notification.service';
import { SuggestionsService } from '../modules/suggestions/suggestions.service';
import { JobRegistry } from './registry';
export declare const PGBOSS_INSTANCE = "PGBOSS_INSTANCE";
type BossInstance = PgBoss | null;
export declare class BossLifecycle implements OnModuleInit, OnApplicationBootstrap, OnModuleDestroy {
    private readonly boss;
    private readonly registry;
    private readonly db;
    private readonly audit;
    private readonly suggestions;
    private readonly notifications;
    private readonly logger;
    constructor(boss: BossInstance, registry: JobRegistry, db: DbService, audit: AuditService, suggestions: SuggestionsService, notifications: NotificationService);
    onModuleInit(): Promise<void>;
    onApplicationBootstrap(): Promise<void>;
    private registerDefinitions;
    private listSuggestionUserIds;
    onModuleDestroy(): Promise<void>;
}
export declare class BossModule {
}
export {};

// apps/api/src/jobs/handlers/acceptance-auto-pass.handler.ts
import type { JobDeps } from './types';
/** 验收截止后，对未抽中的待验收任务自动通过；已处理的任务不重复处理。 */
export declare function acceptanceAutoPassHandler(now: Date, deps: JobDeps): Promise<number>;

// apps/api/src/jobs/handlers/cycle-timeout-reminder.handler.ts
import type { JobDeps } from './types';
/** 周期变更申请超过 2 个工作日未审批，提醒审批人与全部 BOSS；同一申请只提醒一次。 */
export declare function cycleTimeoutReminderHandler(now: Date, deps: JobDeps): Promise<number>;

// apps/api/src/jobs/handlers/evidence-reminder.handler.ts
import type { JobDeps } from './types';
/** 证据截止前 3 个工作日与 1 个工作日提醒负责人，同一任务同一档只提醒一次。 */
export declare function evidenceReminderHandler(now: Date, deps: JobDeps): Promise<number>;

// apps/api/src/jobs/handlers/index.ts
export { acceptanceAutoPassHandler } from './acceptance-auto-pass.handler';
export { cycleTimeoutReminderHandler } from './cycle-timeout-reminder.handler';
export { evidenceReminderHandler } from './evidence-reminder.handler';
export { planAutoLockHandler } from './plan-auto-lock.handler';
export { periodEnsureHandler } from './period-ensure.handler';
export { settlementOverdueReminderHandler } from './settlement-overdue-reminder.handler';
export type { JobDeps } from './types';

// apps/api/src/jobs/handlers/notify.ts
import type { Queryable } from '../../db/types';
/** 以 Asia/Shanghai 的日期字符串（YYYY-MM-DD）表示。 */
export declare function shanghaiDate(value: Date): string;
/** 从 from 到 to 之间的工作日数（不含 from、含 to，仅跳周末）。 */
export declare function workdaysBetween(from: Date, to: Date): number;
/** 向前推 N 个工作日（只跳周末）。 */
export declare function subtractWorkdays(date: string, days: number): string;
/** 按 event + link 去重后写入站内通知。 */
export declare function notifyOnce(q: Queryable, input: {
    userId: number;
    event: string;
    title: string;
    body: string;
    link: string;
    now: Date;
}): Promise<boolean>;

// apps/api/src/jobs/handlers/period-ensure.handler.ts
import type { JobDeps } from './types';
/**
 * 每月 1 日 00:05（Asia/Shanghai）执行：确保现在所在月与下个月的 period 行存在。
 * SQL 幂等，重复执行不会产生重复行；新建时写入 period.create 审计。
 */
export declare function periodEnsureHandler(now: Date, deps: JobDeps): Promise<number>;

// apps/api/src/jobs/handlers/plan-auto-lock.handler.ts
import type { JobDeps } from './types';
/**
 * 锁定日 18:00 未锁定的已确认计划自动锁定。
 * monthly_plan.locked_by 是 app_user 外键，系统锁定用 locked_by=NULL + auto_locked=true 表示。
 */
export declare function planAutoLockHandler(now: Date, deps: JobDeps): Promise<number>;

// apps/api/src/jobs/handlers/sales/content-overdue.handler.ts
import type { Queryable } from '../../../db/types';
export interface ContentOverdueDeps {
    db: Queryable;
    now: Date;
    params: {
        contentEvalRemindWorkdays: number;
        contentEvalEscalateWorkdays: number;
    };
    notify: (userId: number, event: string, vars: Record<string, unknown>) => Promise<void>;
}
export declare function contentOverdueHandler(deps: ContentOverdueDeps): Promise<{
    reminded: number;
    escalated: number;
}>;

// apps/api/src/jobs/handlers/sales/sales-workdays.ts
export declare function shanghaiDate(date: Date): string;
/** 从 date 往前数 n 个工作日，返回该日 00:00（Asia/Shanghai）。 */
export declare function subtractWorkdays(date: Date, n: number): Date;
/** 两个时刻之间经过的完整工作日数量（不含结束日，含开始日之后的日期）。 */
export declare function workdaysBetween(from: Date, to: Date): number;

// apps/api/src/jobs/handlers/sales/support-confirm.handler.ts
import type { Queryable } from '../../../db/types';
export interface SupportConfirmDeps {
    db: Queryable;
    now: Date;
    params: {
        supportConfirmWorkdays: number;
    };
    notify: (userId: number, event: string, vars: Record<string, unknown>) => Promise<void>;
}
export declare function supportConfirmHandler(deps: SupportConfirmDeps): Promise<{
    reminded: number;
}>;

// apps/api/src/jobs/handlers/settlement-overdue-reminder.handler.ts
import type { JobDeps } from './types';
/** 结算草稿超过发布截止 5 个工作日，提醒全部经理与 BOSS；同一批次只提醒一次。 */
export declare function settlementOverdueReminderHandler(now: Date, deps: JobDeps): Promise<number>;

// apps/api/src/jobs/handlers/suggestions/suggestion-jobs.ts
import type { Suggestion } from '@rdw/shared';
export interface SuggestionJobDeps {
    listUserIds(): Promise<number[]>;
    generate(userId: number, month: string): Promise<Suggestion[]>;
    notify(userId: number, event: string, vars: Record<string, unknown>): Promise<void>;
    isQuietHours?(userId: number, now: Date): Promise<boolean>;
}
export declare function dailySuggestionsHandler(now: Date, deps: SuggestionJobDeps): Promise<{
    notified: number;
}>;
export declare function weeklyDigestHandler(now: Date, deps: SuggestionJobDeps): Promise<{
    notified: number;
    skipped: boolean;
}>;
export declare function cdReminderHandler(now: Date, deps: SuggestionJobDeps): Promise<{
    notified: number;
    skipped: boolean;
}>;

// apps/api/src/jobs/handlers/types.ts
import type { AuditService } from '../../modules/audit/audit.service';
import type { DbService } from '../../db/db.service';
/** 定时任务处理器依赖；测试可直接传入应用内的 DbService/AuditService。 */
export interface JobDeps {
    db: DbService;
    audit: AuditService;
}

// apps/api/src/jobs/registry.ts
import type PgBoss from 'pg-boss';
import { type JobDeps } from './handlers';
import { type SuggestionJobDeps } from './handlers/suggestions/suggestion-jobs';
/** 后续定时任务使用的队列名；本任务只定义常量。 */
export declare const JOB_NAMES: {
    readonly planAutoLock: "plan.autoLock";
    readonly acceptanceAutoPass: "acceptance.autoPass";
    readonly evidenceReminder: "evidence.reminder";
    readonly cycleTimeout: "cycle.timeout";
    readonly settlementOverdue: "settlement.overdue";
    readonly periodEnsure: "period.ensure";
    readonly contentOverdue: "content.overdue";
    readonly supportConfirm: "support.confirm";
    readonly suggestionsDaily: "suggestions.daily";
    readonly digestWeekly: "digest.weekly";
    readonly cdReminder: "cd.reminder";
};
/** 任务处理函数接收固定 now，便于测试注入时间。 */
export type JobHandler = (now: Date) => Promise<void>;
export interface JobDefinition {
    name: string;
    cron: string;
    handler: JobHandler;
    options?: {
        singleton?: boolean;
        retryLimit?: number;
        retryDelay?: number;
    };
}
/** 任务注册表：同名任务重复注册直接抛错。 */
export declare class JobRegistry {
    private readonly jobs;
    register(def: JobDefinition): void;
    getAll(): JobDefinition[];
    get(name: string): JobDefinition | undefined;
}
/** 核心定时任务定义；供应用装配或测试直接注册。 */
export declare function coreJobDefinitions(deps: JobDeps): JobDefinition[];
/** 建议/摘要/提醒任务定义；由装配方提供服务依赖。 */
export declare function suggestionJobDefinitions(deps: SuggestionJobDeps): JobDefinition[];
/**
 * 幂等注册调度并挂载 worker。
 * 已存在的同名调度跳过，不重复创建；handler 固定使用 now 参数。
 */
export declare function registerSchedules(boss: PgBoss, registry: JobRegistry, now?: Date): Promise<void>;

// apps/api/src/main.ts
import 'reflect-metadata';
import { type NestFastifyApplication } from '@nestjs/platform-fastify';
export declare function createApp(): Promise<NestFastifyApplication>;

// apps/api/src/modules/acceptance/acceptance.controller.ts
import type { FastifyRequest } from 'fastify';
import { AcceptanceService } from './acceptance.service';
type AuthedRequest = FastifyRequest & {
    user: {
        id: number;
    };
};
type QueueQuery = {
    month?: string;
    status?: string;
    workTypeCode?: string;
};
type AcceptBody = {
    reason?: string;
};
type RejectBody = {
    reason?: string;
};
type BatchBody = {
    taskIds: Array<string | number>;
};
type AutoPassBody = {
    now?: string;
};
export declare class AcceptanceController {
    private readonly acceptanceService;
    constructor(acceptanceService: AcceptanceService);
    queue(query: QueueQuery, request: AuthedRequest): Promise<{
        items: import("./acceptance.repository").QueueRow[];
    }>;
    batchAccept(body: BatchBody, request: AuthedRequest): Promise<{
        processed: number;
        excluded: number;
    }>;
    autoPass(body: AutoPassBody): Promise<{
        processed: number;
    }>;
    accept(taskId: number, body: AcceptBody, request: AuthedRequest): Promise<import("./acceptance.repository").QueueRow>;
    reject(taskId: number, body: RejectBody, request: AuthedRequest): Promise<import("./acceptance.repository").QueueRow>;
}
export {};

// apps/api/src/modules/acceptance/acceptance.dto.ts
import { z } from 'zod';
export declare const AcceptBodySchema: z.ZodDefault<z.ZodObject<{
    reason: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    reason?: string | undefined;
}, {
    reason?: string | undefined;
}>>;
export declare const RejectBodySchema: z.ZodDefault<z.ZodObject<{
    reason: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    reason?: string | undefined;
}, {
    reason?: string | undefined;
}>>;
export declare const BatchAcceptBodySchema: z.ZodObject<{
    taskIds: z.ZodArray<z.ZodUnion<[z.ZodString, z.ZodNumber]>, "many">;
}, "strip", z.ZodTypeAny, {
    taskIds: (string | number)[];
}, {
    taskIds: (string | number)[];
}>;
export declare const AutoPassBodySchema: z.ZodObject<{
    now: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    now?: string | undefined;
}, {
    now?: string | undefined;
}>;
export declare const AcceptanceQueueQuerySchema: z.ZodObject<{
    month: z.ZodOptional<z.ZodString>;
    status: z.ZodOptional<z.ZodEnum<["pending", "accepted", "rejected"]>>;
    workTypeCode: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    status?: "pending" | "accepted" | "rejected" | undefined;
    month?: string | undefined;
    workTypeCode?: string | undefined;
}, {
    status?: "pending" | "accepted" | "rejected" | undefined;
    month?: string | undefined;
    workTypeCode?: string | undefined;
}>;
export declare const AcceptanceTaskIdParamSchema: z.ZodNumber;

// apps/api/src/modules/acceptance/acceptance.module.ts
export declare class AcceptanceModule {
}

// apps/api/src/modules/acceptance/acceptance.repository.ts
import type { Queryable } from '../../db/types';
import { type ScopeContext } from '../rbac/scope';
export interface QueueRow {
    task_id: number;
    task_no: string;
    title: string;
    owner_id: number;
    owner_name: string;
    work_type_code: string;
    category: string;
    priority: string;
    status: string;
    is_sampled: boolean;
    due_date: string;
    period_month: string;
    evidence_summary: string | null;
    submitted_at: Date | null;
}
export interface ReviewTaskRow extends QueueRow {
    acceptance_id: number | null;
}
export declare class AcceptanceRepository {
    findQueue(q: Queryable, ctx: ScopeContext, filter: {
        month?: string;
        status?: string;
        workTypeCode?: string;
    }): Promise<QueueRow[]>;
    findTask(q: Queryable, id: number, ctx: ScopeContext): Promise<ReviewTaskRow | null>;
    insertAcceptance(q: Queryable, input: {
        taskId: number;
        reviewerId: number | null;
        result: 'pass' | 'fail' | 'auto_pass';
        reason: string | null;
        mode: 'full' | 'sample';
        now: Date;
    }): Promise<boolean>;
    updateTaskStatus(q: Queryable, taskId: number, status: string, now: Date): Promise<void>;
    findAutoPassCandidates(q: Queryable): Promise<QueueRow[]>;
}

// apps/api/src/modules/acceptance/acceptance.service.ts
import { Clock } from '../../common/clock/clock';
import { DbService } from '../../db/db.service';
import { AuditService } from '../audit/audit.service';
import { PeriodService } from '../period/period.service';
import { PermissionService } from '../rbac/permission.service';
import { TasksCrudRepository } from '../tasks/crud/tasks-crud.repository';
import { AcceptanceRepository, type QueueRow } from './acceptance.repository';
export interface Actor {
    id: number;
}
export declare class AcceptanceService {
    private readonly db;
    private readonly repository;
    private readonly periodService;
    private readonly permissionService;
    private readonly crudRepository;
    private readonly auditService;
    private readonly clock;
    constructor(db: DbService, repository: AcceptanceRepository, periodService: PeriodService, permissionService: PermissionService, crudRepository: TasksCrudRepository, auditService: AuditService, clock: Clock);
    getQueue(actor: Actor, filter: {
        month?: string;
        status?: string;
        workTypeCode?: string;
    }): Promise<{
        items: QueueRow[];
    }>;
    accept(actor: Actor, taskId: number, reason?: string): Promise<QueueRow>;
    reject(actor: Actor, taskId: number, reason: string): Promise<QueueRow>;
    batchAccept(actor: Actor, taskIds: number[]): Promise<{
        processed: number;
        excluded: number;
    }>;
    autoPassDue(now?: Date): Promise<{
        processed: number;
    }>;
    private modeOf;
    private assertPending;
    private requireTask;
    private writeAudit;
    private resolveScope;
}

// apps/api/src/modules/ai/providers/providers.controller.ts
import type { FastifyRequest } from 'fastify';
import { type CreateAiProviderDto, type RotateKeyDto, type UpdateAiProviderDto } from './providers.dto';
import { ProvidersService } from './providers.service';
type AuthedRequest = FastifyRequest & {
    user: {
        id: number;
    };
};
export declare class ProvidersController {
    private readonly service;
    constructor(service: ProvidersService);
    list(): Promise<Record<string, unknown>[]>;
    create(body: CreateAiProviderDto, request: AuthedRequest): Promise<Record<string, unknown>>;
    update(id: string, body: UpdateAiProviderDto, request: AuthedRequest): Promise<Record<string, unknown>>;
    rotateKey(id: string, body: RotateKeyDto, request: AuthedRequest): Promise<Record<string, unknown>>;
    remove(id: string, request: AuthedRequest): Promise<void>;
    test(id: string, request: AuthedRequest): Promise<{
        ok: boolean;
        latencyMs: number;
        error?: string;
    }>;
}
export {};

// apps/api/src/modules/ai/providers/providers.dto.ts
import { z } from 'zod';
export declare const CreateAiProviderDtoSchema: z.ZodObject<{
    name: z.ZodString;
    protocol: z.ZodDefault<z.ZodEnum<["openai", "anthropic"]>>;
    baseUrl: z.ZodString;
    apiKey: z.ZodString;
    timeoutMs: z.ZodDefault<z.ZodNumber>;
    retries: z.ZodDefault<z.ZodNumber>;
    enabled: z.ZodDefault<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    name: string;
    enabled: boolean;
    protocol: "openai" | "anthropic";
    baseUrl: string;
    apiKey: string;
    timeoutMs: number;
    retries: number;
}, {
    name: string;
    baseUrl: string;
    apiKey: string;
    enabled?: boolean | undefined;
    protocol?: "openai" | "anthropic" | undefined;
    timeoutMs?: number | undefined;
    retries?: number | undefined;
}>;
export declare const UpdateAiProviderDtoSchema: z.ZodEffects<z.ZodObject<{
    name: z.ZodOptional<z.ZodString>;
    protocol: z.ZodOptional<z.ZodEnum<["openai", "anthropic"]>>;
    baseUrl: z.ZodOptional<z.ZodString>;
    timeoutMs: z.ZodOptional<z.ZodNumber>;
    retries: z.ZodOptional<z.ZodNumber>;
    enabled: z.ZodOptional<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    name?: string | undefined;
    enabled?: boolean | undefined;
    protocol?: "openai" | "anthropic" | undefined;
    baseUrl?: string | undefined;
    timeoutMs?: number | undefined;
    retries?: number | undefined;
}, {
    name?: string | undefined;
    enabled?: boolean | undefined;
    protocol?: "openai" | "anthropic" | undefined;
    baseUrl?: string | undefined;
    timeoutMs?: number | undefined;
    retries?: number | undefined;
}>, {
    name?: string | undefined;
    enabled?: boolean | undefined;
    protocol?: "openai" | "anthropic" | undefined;
    baseUrl?: string | undefined;
    timeoutMs?: number | undefined;
    retries?: number | undefined;
}, {
    name?: string | undefined;
    enabled?: boolean | undefined;
    protocol?: "openai" | "anthropic" | undefined;
    baseUrl?: string | undefined;
    timeoutMs?: number | undefined;
    retries?: number | undefined;
}>;
export declare const RotateKeyDtoSchema: z.ZodObject<{
    apiKey: z.ZodString;
}, "strip", z.ZodTypeAny, {
    apiKey: string;
}, {
    apiKey: string;
}>;
export type CreateAiProviderDto = z.infer<typeof CreateAiProviderDtoSchema>;
export type UpdateAiProviderDto = z.infer<typeof UpdateAiProviderDtoSchema>;
export type RotateKeyDto = z.infer<typeof RotateKeyDtoSchema>;

// apps/api/src/modules/ai/providers/providers.module.ts
export declare class ProvidersModule {
}

// apps/api/src/modules/ai/providers/providers.repository.ts
import type { Queryable } from '../../../db/types';
export interface AiProviderRow {
    id: number;
    name: string;
    protocol: string;
    base_url: string;
    api_key_ciphertext: string | null;
    key_last4: string | null;
    timeout_ms: number;
    retries: number;
    enabled: boolean;
    created_at: Date;
    updated_at: Date;
}
export declare class ProvidersRepository {
    list(q: Queryable): Promise<AiProviderRow[]>;
    findById(q: Queryable, id: number): Promise<AiProviderRow | null>;
    findByName(q: Queryable, name: string): Promise<AiProviderRow | null>;
    create(q: Queryable, data: {
        name: string;
        protocol: string;
        baseUrl: string;
        ciphertext: string;
        last4: string;
        timeoutMs: number;
        retries: number;
        enabled: boolean;
        now: Date;
    }): Promise<AiProviderRow>;
    update(q: Queryable, id: number, data: {
        name: string;
        protocol: string;
        baseUrl: string;
        timeoutMs: number;
        retries: number;
        enabled: boolean;
        now: Date;
    }): Promise<AiProviderRow>;
    updateKey(q: Queryable, id: number, ciphertext: string, last4: string, now: Date): Promise<AiProviderRow>;
    delete(q: Queryable, id: number): Promise<void>;
    countModels(q: Queryable, providerId: number): Promise<number>;
}

// apps/api/src/modules/ai/providers/providers.service.ts
import { Clock } from '../../../common/clock/clock';
import { DbService } from '../../../db/db.service';
import { AuditService } from '../../audit/audit.service';
import type { CreateAiProviderDto, RotateKeyDto, UpdateAiProviderDto } from './providers.dto';
import { ProvidersRepository } from './providers.repository';
import { validateBaseUrl } from './providers.ssrf';
export interface Actor {
    id: number;
}
export declare const AI_PROVIDER_VALIDATE_BASE_URL = "AI_PROVIDER_VALIDATE_BASE_URL";
export type ValidateBaseUrl = (baseUrl: string) => Promise<void>;
export declare class ProvidersService {
    private readonly db;
    private readonly repository;
    private readonly auditService;
    private readonly clock;
    private readonly validateBaseUrlFn;
    constructor(db: DbService, repository: ProvidersRepository, auditService: AuditService, clock: Clock, validateBaseUrlFn: ValidateBaseUrl);
    listProviders(): Promise<Array<Record<string, unknown>>>;
    createProvider(dto: CreateAiProviderDto, actor: Actor): Promise<Record<string, unknown>>;
    updateProvider(id: number, dto: UpdateAiProviderDto, actor: Actor): Promise<Record<string, unknown>>;
    rotateKey(id: number, dto: RotateKeyDto, actor: Actor): Promise<Record<string, unknown>>;
    deleteProvider(id: number, actor: Actor): Promise<void>;
    testConnection(id: number, actor: Actor): Promise<{
        ok: boolean;
        latencyMs: number;
        error?: string;
    }>;
    private view;
    private auditView;
}
export { validateBaseUrl };

// apps/api/src/modules/ai/providers/providers.ssrf.ts
export type DnsLookup = (hostname: string) => Promise<Array<{
    address: string;
    family: number;
}>>;
export declare function validateBaseUrl(baseUrl: string, lookup?: DnsLookup): Promise<void>;

// apps/api/src/modules/ai/runtime/ai-runtime.module.ts
export declare class AiRuntimeModule {
}

// apps/api/src/modules/ai/runtime/ai-runtime.service.ts
import { Clock } from '../../../common/clock/clock';
import { DbService } from '../../../db/db.service';
import { AuditService } from '../../audit/audit.service';
import { ProvidersService } from '../providers/providers.service';
import { SuggestionsService } from '../../suggestions/suggestions.service';
export interface AiSuggestion {
    id: string;
    source: 'rule' | 'ai';
    ruleCode: string;
    title: string;
    description: string;
    expectedPoints: number;
    confidence: number;
    fallbackReason?: string;
}
export declare const AI_RUNTIME_TIMEOUT_MS = "AI_RUNTIME_TIMEOUT_MS";
export declare class AiRuntimeService {
    private readonly db;
    private readonly providers;
    private readonly suggestions;
    private readonly auditService;
    private readonly clock;
    private readonly callTimeoutMs;
    constructor(db: DbService, providers: ProvidersService, suggestions: SuggestionsService, auditService: AuditService, clock: Clock, callTimeoutMs?: number);
    generateSuggestions(userId: number, now?: Date): Promise<AiSuggestion[]>;
    private isAiEnabled;
    private buildPrompt;
    private callProvider;
    private parseOutput;
    private fromRule;
    private markFallback;
    private recordRun;
}

// apps/api/src/modules/ai/runtime/prompt-safety.ts
/** 清除控制字符与常见提示词注入标记，并限制长度。 */
export declare function sanitizePromptData(input: string): string;
/** 脱敏手机号、邮箱与身份证号。 */
export declare function redactCustomerInfo(text: string): string;
/** 对提示词做确定性 sha256 哈希。 */
export declare function hashInput(prompt: string): string;

// apps/api/src/modules/ai/settings/ai-settings.controller.ts
import { AiSettingsService } from './ai-settings.service';
export declare class AiSettingsController {
    private readonly service;
    constructor(service: AiSettingsService);
    listModels(): Promise<import("./ai-settings.service").AiModelView[]>;
    listRoutes(): Promise<import("./ai-settings.service").AiRouteView[]>;
    updateRoute(feature: string, body: {
        enabled: boolean;
    }): Promise<import("./ai-settings.service").AiRouteView>;
}

// apps/api/src/modules/ai/settings/ai-settings.module.ts
export declare class AiSettingsModule {
}

// apps/api/src/modules/ai/settings/ai-settings.service.ts
import { DbService } from '../../../db/db.service';
export interface AiModelView {
    id: string;
    providerId: string;
    modelId: string;
    capability: string;
    contextWindow: number;
    isDefault: boolean;
}
export interface AiRouteView {
    feature: string;
    primaryModelId: string;
    fallbackModelId: string | null;
    enabled: boolean;
}
export declare class AiSettingsService {
    private readonly db;
    constructor(db: DbService);
    listModels(): Promise<AiModelView[]>;
    listRoutes(): Promise<AiRouteView[]>;
    updateRoute(feature: string, enabled: boolean): Promise<AiRouteView>;
    private routeView;
}

// apps/api/src/modules/appeals/appeals.controller.ts
import type { FastifyRequest } from 'fastify';
import { AppealsService } from './appeals.service';
type AuthedRequest = FastifyRequest & {
    user: {
        id: number;
    };
};
type CreateBody = {
    type: string;
    target: Record<string, unknown>;
    reason: string;
};
type HandleBody = {
    action: 'sustain' | 'reject';
    result: string;
};
type OverrideBody = {
    result: string;
};
type ListQuery = {
    page: number;
    pageSize: number;
    status?: string;
};
export declare class AppealsController {
    private readonly appealsService;
    constructor(appealsService: AppealsService);
    create(body: CreateBody, request: AuthedRequest): Promise<import("./appeals.service").AppealView>;
    list(query: ListQuery, request: AuthedRequest): Promise<{
        items: import("./appeals.service").AppealView[];
        page: number;
        pageSize: number;
        total: number;
    }>;
    handle(id: number, body: HandleBody, request: AuthedRequest): Promise<import("./appeals.service").AppealView>;
    override(id: number, body: OverrideBody, request: AuthedRequest): Promise<import("./appeals.service").AppealView>;
}
export {};

// apps/api/src/modules/appeals/appeals.dto.ts
import { z } from 'zod';
export declare const CreateAppealSchema: z.ZodObject<{
    type: z.ZodEnum<["settlement", "acceptance", "score_adjust", "calculation", "procedure"]>;
    target: z.ZodRecord<z.ZodString, z.ZodUnknown>;
    reason: z.ZodString;
}, "strip", z.ZodTypeAny, {
    type: "acceptance" | "settlement" | "score_adjust" | "calculation" | "procedure";
    reason: string;
    target: Record<string, unknown>;
}, {
    type: "acceptance" | "settlement" | "score_adjust" | "calculation" | "procedure";
    reason: string;
    target: Record<string, unknown>;
}>;
export declare const HandleAppealSchema: z.ZodObject<{
    action: z.ZodEnum<["sustain", "reject"]>;
    result: z.ZodString;
}, "strip", z.ZodTypeAny, {
    action: "reject" | "sustain";
    result: string;
}, {
    action: "reject" | "sustain";
    result: string;
}>;
export declare const OverrideAppealSchema: z.ZodObject<{
    result: z.ZodString;
}, "strip", z.ZodTypeAny, {
    result: string;
}, {
    result: string;
}>;
export declare const AppealListQuerySchema: z.ZodObject<{
    page: z.ZodDefault<z.ZodNumber>;
    pageSize: z.ZodDefault<z.ZodNumber>;
    status: z.ZodOptional<z.ZodEnum<["pending", "escalated", "sustained", "rejected", "overridden"]>>;
}, "strip", z.ZodTypeAny, {
    page: number;
    pageSize: number;
    status?: "pending" | "rejected" | "escalated" | "sustained" | "overridden" | undefined;
}, {
    status?: "pending" | "rejected" | "escalated" | "sustained" | "overridden" | undefined;
    page?: number | undefined;
    pageSize?: number | undefined;
}>;
export declare const AppealIdParamSchema: z.ZodNumber;

// apps/api/src/modules/appeals/appeals.module.ts
export declare class AppealsModule {
}

// apps/api/src/modules/appeals/appeals.repository.ts
import type { Queryable } from '../../db/types';
import { type ScopeContext } from '../rbac/scope';
export interface AppealRow {
    id: number;
    type: string;
    applicant_id: number;
    target: Record<string, unknown>;
    reason: string | null;
    status: string;
    handler_id: number | null;
    result: string | null;
    escalated: boolean;
    created_at: Date;
    updated_at: Date;
    decided_at: Date | null;
}
export interface AppealListItem extends AppealRow {
    applicant_name: string;
}
export declare class AppealsRepository {
    findPublishedBatch(q: Queryable, periodId: number): Promise<{
        id: number;
        published_at: Date | null;
    } | null>;
    findPeriod(q: Queryable, periodId: number): Promise<{
        id: number;
        month: string;
    } | null>;
    createAppeal(q: Queryable, input: {
        type: string;
        applicantId: number;
        target: unknown;
        reason: string;
        now: Date;
    }): Promise<AppealRow>;
    findById(q: Queryable, id: number): Promise<AppealRow | null>;
    updateAppeal(q: Queryable, id: number, status: string, handlerId: number | null, result: string, escalated: boolean, now: Date): Promise<void>;
    list(q: Queryable, ctx: ScopeContext, filter: {
        status?: string;
        page: number;
        pageSize: number;
    }): Promise<{
        items: AppealListItem[];
        total: number;
    }>;
    findRuleParam(q: Queryable, key: string, month: string): Promise<unknown>;
    findRoleCodes(q: Queryable, userId: number): Promise<string[]>;
}

// apps/api/src/modules/appeals/appeals.service.ts
import { Clock } from '../../common/clock/clock';
import { DbService } from '../../db/db.service';
import { AuditService } from '../audit/audit.service';
import { PermissionService } from '../rbac/permission.service';
import { TasksCrudRepository } from '../tasks/crud/tasks-crud.repository';
import { AppealsRepository, type AppealRow } from './appeals.repository';
export interface Actor {
    id: number;
}
export interface AppealView extends Omit<AppealRow, 'status' | 'result' | 'reason' | 'decided_at'> {
    reason: string;
    status: string;
    result: string | null;
    decided_at: Date | null;
}
export declare class AppealsService {
    private readonly db;
    private readonly repository;
    private readonly permissionService;
    private readonly crudRepository;
    private readonly auditService;
    private readonly clock;
    constructor(db: DbService, repository: AppealsRepository, permissionService: PermissionService, crudRepository: TasksCrudRepository, auditService: AuditService, clock: Clock);
    create(actor: Actor, dto: {
        type: string;
        target: Record<string, unknown>;
        reason: string;
    }): Promise<AppealView>;
    list(actor: Actor, filter: {
        status?: string;
        page: number;
        pageSize: number;
    }): Promise<{
        items: AppealView[];
        page: number;
        pageSize: number;
        total: number;
    }>;
    handle(actor: Actor, id: number, action: 'sustain' | 'reject', resultText: string): Promise<AppealView>;
    override(actor: Actor, id: number, resultText: string): Promise<AppealView>;
    private assertWithinWindow;
    private toDbStatus;
    private requireAppeal;
    private resolveScope;
}

// apps/api/src/modules/audit/audit.module.ts
/**
 * 审计模块：提供审计日志写入服务。
 * DbModule 为全局模块，无需重复导入。
 */
export declare class AuditModule {
}

// apps/api/src/modules/audit/audit.service.ts
import { DbService } from '../../db/db.service';
import type { Queryable } from '../../db/types';
/** 审计日志写入条目。 */
export interface AuditEntry {
    actorId?: number | null;
    action: string;
    targetType: string;
    targetId?: string | null;
    before?: unknown;
    after?: unknown;
    reason?: string | null;
    result?: string | null;
    requestId?: string | null;
}
/**
 * 审计服务：在业务事务内写入审计日志。
 * 敏感字段在写入前脱敏为 '***'。
 */
export declare class AuditService {
    private readonly db;
    constructor(db: DbService);
    /**
     * 写入一条审计日志。
     * 若传入 q（事务连接），则使用 q.query；否则使用 DbService.query。
     */
    write(entry: AuditEntry, q?: Queryable): Promise<void>;
    /**
     * 递归脱敏：对象键名（转为小写）命中敏感字段列表时替换为 '***'。
     */
    private redact;
    private stringifyJsonb;
}

// apps/api/src/modules/auth/auth.controller.ts
import '@fastify/cookie';
import '@fastify/jwt';
import { ArgumentsHost, ExceptionFilter } from '@nestjs/common';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { ZodError } from 'zod';
import { AppError } from '../../common/errors/app-error';
import { AuthService } from './auth.service';
import { type ChangePasswordDto, type LoginDto } from './auth.dto';
import type { SafeUser } from './auth.types';
type AuthenticatedRequest = FastifyRequest & {
    user: SafeUser;
    permissions?: string[];
    scopes?: string[];
};
export declare class AuthHttpExceptionFilter implements ExceptionFilter {
    catch(error: AppError | ZodError, host: ArgumentsHost): void;
    private toErrorBody;
    private mapErrorToStatus;
}
export declare class AuthController {
    private readonly authService;
    constructor(authService: AuthService);
    login(request: FastifyRequest, body: LoginDto, reply: FastifyReply): Promise<{
        user: SafeUser;
        roles: string[];
    }>;
    logout(request: FastifyRequest, reply: FastifyReply): Promise<void>;
    me(request: AuthenticatedRequest): Promise<{
        user: SafeUser;
        roles: string[];
        permissions: string[];
        scopes: string[];
    }>;
    changePassword(request: AuthenticatedRequest, body: ChangePasswordDto, reply: FastifyReply): Promise<void>;
    private assertWriteRequest;
}
export {};

// apps/api/src/modules/auth/auth.dto.ts
import { z } from 'zod';
export declare const LoginDtoSchema: z.ZodObject<{
    username: z.ZodString;
    password: z.ZodString;
    remember: z.ZodDefault<z.ZodOptional<z.ZodBoolean>>;
}, "strip", z.ZodTypeAny, {
    username: string;
    password: string;
    remember: boolean;
}, {
    username: string;
    password: string;
    remember?: boolean | undefined;
}>;
export type LoginDto = z.infer<typeof LoginDtoSchema>;
export declare const ChangePasswordDtoSchema: z.ZodObject<{
    oldPassword: z.ZodString;
    newPassword: z.ZodString;
}, "strip", z.ZodTypeAny, {
    oldPassword: string;
    newPassword: string;
}, {
    oldPassword: string;
    newPassword: string;
}>;
export type ChangePasswordDto = z.infer<typeof ChangePasswordDtoSchema>;

// apps/api/src/modules/auth/auth.module.ts
import { OnModuleInit } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
export declare class AuthModule implements OnModuleInit {
    private readonly adapterHost;
    constructor(adapterHost: HttpAdapterHost);
    onModuleInit(): Promise<void>;
}

// apps/api/src/modules/auth/auth.repository.ts
import { DbService } from '../../db/db.service';
import type { AuthUserRow } from './auth.types';
export declare class AuthRepository {
    private readonly db;
    constructor(db: DbService);
    findByUsername(username: string): Promise<AuthUserRow | null>;
    findById(id: number): Promise<AuthUserRow | null>;
    updateFailedLogin(userId: number, count: number, lockedUntil: Date | null): Promise<void>;
    resetFailedLogin(userId: number): Promise<void>;
    updatePassword(userId: number, hash: string): Promise<void>;
    bumpTokenVersion(userId: number): Promise<void>;
    findActiveRoleCodes(userId: number): Promise<string[]>;
}

// apps/api/src/modules/auth/auth.service.ts
import { Clock } from '../../common/clock/clock';
import { AuthRepository } from './auth.repository';
import type { SafeUser, TokenPayload } from './auth.types';
export declare class AuthService {
    private readonly authRepository;
    private readonly clock;
    constructor(authRepository: AuthRepository, clock: Clock);
    login(username: string, password: string, remember: boolean): Promise<{
        user: SafeUser;
        payload: TokenPayload;
        expiresInSeconds: number;
        roles: string[];
    }>;
    verifyPayload(payload: TokenPayload): Promise<SafeUser>;
    getActiveRoleCodes(userId: number): Promise<string[]>;
    changePassword(userId: number, oldPassword: string, newPassword: string): Promise<void>;
    bumpTokenVersion(userId: number): Promise<void>;
    private lockedMessage;
}

// apps/api/src/modules/auth/auth.types.ts
export interface AuthUserRow {
    id: number;
    username: string;
    display_name: string;
    password_hash: string;
    status: string;
    token_version: number;
    failed_login_count: number;
    locked_until: Date | null;
    must_change_password: boolean;
}
export interface SafeUser {
    id: number;
    username: string;
    displayName: string;
    mustChangePassword: boolean;
}
export interface TokenPayload {
    sub: number;
    username: string;
    tv: number;
}

// apps/api/src/modules/auth/password.ts
/** 使用 argon2id 对明文密码做哈希。 */
export declare function hashPassword(plain: string): Promise<string>;
/** 校验密码；任何解析或校验异常都视为验证失败。 */
export declare function verifyPassword(hash: string, plain: string): Promise<boolean>;
/** 密码强度：至少 8 位，且同时包含字母和数字。 */
export declare function validatePasswordStrength(plain: string): boolean;

// apps/api/src/modules/calendar/calendar.controller.ts
import '@fastify/multipart';
import type { FastifyRequest } from 'fastify';
import type { SafeUser } from '../auth/auth.types';
import { CalendarService } from './calendar.service';
import { type GenerateYearDto, type UpdateDayDto } from './calendar.dto';
type AuthenticatedRequest = FastifyRequest & {
    user: SafeUser;
};
export declare class CalendarController {
    private readonly calendarService;
    constructor(calendarService: CalendarService);
    getMonth(month: string): Promise<import("./calendar.service").CalendarMonthResult>;
    generate(body: GenerateYearDto, request: AuthenticatedRequest): Promise<{
        generated: number;
    }>;
    update(day: string, body: UpdateDayDto, request: AuthenticatedRequest): Promise<import("./calendar.repository").CalendarDayRecord>;
    import(request: AuthenticatedRequest): Promise<{
        imported: number;
    }>;
    getLockStatus(month: string): Promise<{
        month: string;
        locked: boolean;
    }>;
}
export {};

// apps/api/src/modules/calendar/calendar.dto.ts
import { z } from 'zod';
export declare const MonthParamSchema: z.ZodString;
export declare const DayParamSchema: z.ZodString;
export declare const GenerateYearSchema: z.ZodObject<{
    year: z.ZodNumber;
}, "strip", z.ZodTypeAny, {
    year: number;
}, {
    year: number;
}>;
export declare const UpdateDaySchema: z.ZodObject<{
    kind: z.ZodEnum<["work", "rest", "adjust_work"]>;
    note: z.ZodOptional<z.ZodString>;
    confirm: z.ZodOptional<z.ZodBoolean>;
    reason: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    kind: "work" | "rest" | "adjust_work";
    note?: string | undefined;
    confirm?: boolean | undefined;
    reason?: string | undefined;
}, {
    kind: "work" | "rest" | "adjust_work";
    note?: string | undefined;
    confirm?: boolean | undefined;
    reason?: string | undefined;
}>;
export type MonthParam = z.infer<typeof MonthParamSchema>;
export type DayParam = z.infer<typeof DayParamSchema>;
export type GenerateYearDto = z.infer<typeof GenerateYearSchema>;
export type UpdateDayDto = z.infer<typeof UpdateDaySchema>;

// apps/api/src/modules/calendar/calendar.module.ts
import { OnModuleInit } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
export declare class CalendarModule implements OnModuleInit {
    private readonly adapterHost;
    constructor(adapterHost: HttpAdapterHost);
    onModuleInit(): Promise<void>;
}

// apps/api/src/modules/calendar/calendar.repository.ts
import type { Queryable } from '../../db/types';
export type CalendarKind = 'work' | 'rest' | 'adjust_work';
export interface CalendarDayRecord {
    day: string;
    kind: CalendarKind;
    note: string | null;
}
export interface CalendarDayInput {
    day: string;
    kind: CalendarKind;
    note: string | null;
}
export declare class CalendarRepository {
    countByYear(q: Queryable, yearStart: string, yearEnd: string): Promise<number>;
    upsertDays(q: Queryable, rows: CalendarDayInput[], now: Date): Promise<void>;
    findByMonth(q: Queryable, monthStart: string, nextMonthStart: string): Promise<CalendarDayRecord[]>;
    findMaxDay(q: Queryable, monthStart: string, nextMonthStart: string): Promise<string | null>;
    findDay(q: Queryable, day: string): Promise<CalendarDayRecord | null>;
    upsertDay(q: Queryable, day: string, kind: CalendarKind, note: string | null, now: Date): Promise<CalendarDayRecord>;
    findRoleCodesByUser(q: Queryable, userId: number): Promise<string[]>;
}

// apps/api/src/modules/calendar/calendar.service.ts
import { Clock } from '../../common/clock';
import { DbService } from '../../db/db.service';
import { AuditService } from '../audit/audit.service';
import { CalendarRepository, type CalendarDayRecord } from './calendar.repository';
import type { UpdateDayDto } from './calendar.dto';
export interface Actor {
    id: number;
}
export interface CalendarMonthResult {
    items: CalendarDayRecord[];
    page: number;
    pageSize: number;
    total: number;
}
export declare class CalendarService {
    private readonly calendarRepository;
    private readonly auditService;
    private readonly db;
    private readonly clock;
    constructor(calendarRepository: CalendarRepository, auditService: AuditService, db: DbService, clock: Clock);
    getMonth(month: string): Promise<CalendarMonthResult>;
    generateYear(year: number, actor: Actor): Promise<{
        generated: number;
    }>;
    updateDay(day: string, dto: UpdateDayDto, actor: Actor): Promise<CalendarDayRecord>;
    importCsv(fileBuffer: Buffer, actor: Actor): Promise<{
        imported: number;
    }>;
    getLockStatus(month: string): Promise<{
        month: string;
        locked: boolean;
    }>;
    private isMonthLocked;
    private formatLocalDate;
    private monthBounds;
    private buildYearRows;
    private daysInMonth;
    private isLeapYear;
    private parseCsv;
    private parseCsvRows;
    private isValidDateString;
}

// apps/api/src/modules/content/content-scope.ts
import type { Queryable } from '../../db/types';
export type ContentScope = 'self' | 'related' | 'group' | 'team' | 'all';
export interface ContentScopeContext {
    userId: number;
    scope: ContentScope;
    memberIds: number[];
    hasPoolView: boolean;
}
export interface ScopeClause {
    sql: string;
    params: unknown[];
}
export interface ContentDemandScopeRow {
    submitter_id: number;
    claimer_id: number | null;
    collaborator_id: number | null;
}
export declare const CONTENT_SCOPE_RANK: Record<ContentScope, number>;
export declare function isContentScope(value: string): value is ContentScope;
export declare function pickContentScope(scopes: readonly string[]): ContentScope;
export declare function listGroupMemberIds(q: Queryable, userId: number): Promise<number[]>;
export declare function listTeamMemberIds(q: Queryable, userId: number): Promise<number[]>;
export declare function buildContentScopeClause(ctx: ContentScopeContext, paramIndex?: number): ScopeClause;
export declare function isDemandInContentScope(row: ContentDemandScopeRow, ctx: ContentScopeContext): boolean;

// apps/api/src/modules/content/core/content-core.controller.ts
import type { FastifyRequest } from 'fastify';
import { type CreateContentDemandDto, type UpdateContentDemandDto } from './content-core.dto';
import { ContentCoreService } from './content-core.service';
type AuthedRequest = FastifyRequest & {
    user: {
        id: number;
    };
};
type ListQuery = {
    page: number;
    pageSize: number;
    status?: string;
    kind?: string;
    submitter?: number;
};
export declare class ContentCoreController {
    private readonly service;
    constructor(service: ContentCoreService);
    create(body: CreateContentDemandDto, request: AuthedRequest): Promise<Record<string, unknown>>;
    list(query: ListQuery, request: AuthedRequest): Promise<{
        items: Array<Record<string, unknown>>;
        page: number;
        pageSize: number;
        total: number;
    }>;
    get(id: number, request: AuthedRequest): Promise<Record<string, unknown>>;
    update(id: number, body: UpdateContentDemandDto, request: AuthedRequest): Promise<Record<string, unknown>>;
    remove(id: number, request: AuthedRequest): Promise<void>;
    withdraw(id: number, request: AuthedRequest): Promise<Record<string, unknown>>;
    review(id: number, body: {
        result: 'approve' | 'reject';
        reason: string;
    }, request: AuthedRequest): Promise<Record<string, unknown>>;
}
export {};

// apps/api/src/modules/content/core/content-core.dto.ts
import { z } from 'zod';
export declare const ContentKindSchema: z.ZodEnum<["ARTICLE", "VIDEO", "TUTORIAL", "CASE_STUDY", "WHITEPAPER", "OTHER"]>;
export declare const CreateContentDemandSchema: z.ZodObject<{
    title: z.ZodString;
    audience: z.ZodString;
    expectedAt: z.ZodString;
    kind: z.ZodEnum<["ARTICLE", "VIDEO", "TUTORIAL", "CASE_STUDY", "WHITEPAPER", "OTHER"]>;
    refs: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    format: z.ZodString;
}, "strip", z.ZodTypeAny, {
    kind: "ARTICLE" | "VIDEO" | "TUTORIAL" | "CASE_STUDY" | "WHITEPAPER" | "OTHER";
    title: string;
    expectedAt: string;
    audience: string;
    refs: string[];
    format: string;
}, {
    kind: "ARTICLE" | "VIDEO" | "TUTORIAL" | "CASE_STUDY" | "WHITEPAPER" | "OTHER";
    title: string;
    expectedAt: string;
    audience: string;
    format: string;
    refs?: string[] | undefined;
}>;
export declare const UpdateContentDemandSchema: z.ZodEffects<z.ZodObject<{
    title: z.ZodOptional<z.ZodString>;
    audience: z.ZodOptional<z.ZodString>;
    expectedAt: z.ZodOptional<z.ZodString>;
    kind: z.ZodOptional<z.ZodEnum<["ARTICLE", "VIDEO", "TUTORIAL", "CASE_STUDY", "WHITEPAPER", "OTHER"]>>;
    refs: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    format: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    kind?: "ARTICLE" | "VIDEO" | "TUTORIAL" | "CASE_STUDY" | "WHITEPAPER" | "OTHER" | undefined;
    title?: string | undefined;
    expectedAt?: string | undefined;
    audience?: string | undefined;
    refs?: string[] | undefined;
    format?: string | undefined;
}, {
    kind?: "ARTICLE" | "VIDEO" | "TUTORIAL" | "CASE_STUDY" | "WHITEPAPER" | "OTHER" | undefined;
    title?: string | undefined;
    expectedAt?: string | undefined;
    audience?: string | undefined;
    refs?: string[] | undefined;
    format?: string | undefined;
}>, {
    kind?: "ARTICLE" | "VIDEO" | "TUTORIAL" | "CASE_STUDY" | "WHITEPAPER" | "OTHER" | undefined;
    title?: string | undefined;
    expectedAt?: string | undefined;
    audience?: string | undefined;
    refs?: string[] | undefined;
    format?: string | undefined;
}, {
    kind?: "ARTICLE" | "VIDEO" | "TUTORIAL" | "CASE_STUDY" | "WHITEPAPER" | "OTHER" | undefined;
    title?: string | undefined;
    expectedAt?: string | undefined;
    audience?: string | undefined;
    refs?: string[] | undefined;
    format?: string | undefined;
}>;
export declare const ReviewContentDemandSchema: z.ZodObject<{
    result: z.ZodEnum<["approve", "reject"]>;
    reason: z.ZodString;
}, "strip", z.ZodTypeAny, {
    reason: string;
    result: "reject" | "approve";
}, {
    reason: string;
    result: "reject" | "approve";
}>;
export declare const ContentListQuerySchema: z.ZodObject<{
    page: z.ZodDefault<z.ZodNumber>;
    pageSize: z.ZodDefault<z.ZodNumber>;
    status: z.ZodOptional<z.ZodEnum<["draft", "submitted", "pooled", "rejected", "withdrawn"]>>;
    kind: z.ZodOptional<z.ZodEnum<["ARTICLE", "VIDEO", "TUTORIAL", "CASE_STUDY", "WHITEPAPER", "OTHER"]>>;
    submitter: z.ZodOptional<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    page: number;
    pageSize: number;
    status?: "draft" | "rejected" | "submitted" | "pooled" | "withdrawn" | undefined;
    kind?: "ARTICLE" | "VIDEO" | "TUTORIAL" | "CASE_STUDY" | "WHITEPAPER" | "OTHER" | undefined;
    submitter?: number | undefined;
}, {
    status?: "draft" | "rejected" | "submitted" | "pooled" | "withdrawn" | undefined;
    kind?: "ARTICLE" | "VIDEO" | "TUTORIAL" | "CASE_STUDY" | "WHITEPAPER" | "OTHER" | undefined;
    page?: number | undefined;
    pageSize?: number | undefined;
    submitter?: number | undefined;
}>;
export declare const ContentIdParamSchema: z.ZodNumber;
export type CreateContentDemandDto = z.infer<typeof CreateContentDemandSchema>;
export type UpdateContentDemandDto = z.infer<typeof UpdateContentDemandSchema>;

// apps/api/src/modules/content/core/content-core.module.ts
export declare class ContentCoreModule {
}

// apps/api/src/modules/content/core/content-core.repository.ts
import type { Queryable } from '../../../db/types';
import { type ContentScopeContext } from '../content-scope';
export interface ContentDemandRow {
    id: number;
    demand_no: string;
    title: string;
    audience: string | null;
    expected_at: string | null;
    kind: string;
    refs: string | null;
    format: string | null;
    submitter_id: number;
    status: string;
    reviewer_id: number | null;
    claimer_id: number | null;
    collaborator_id: number | null;
    task_id: number | null;
    review_result: string | null;
    review_reason: string | null;
    version: number;
    created_at: Date;
    updated_at: Date;
}
export interface ContentEventRow {
    id: number;
    demand_id: number;
    from_status: string | null;
    to_status: string;
    actor_id: number;
    comment: string | null;
    created_at: Date;
}
export declare class ContentCoreRepository {
    create(q: Queryable, input: {
        demandNo: string;
        title: string;
        audience: string;
        expectedAt: string;
        kind: string;
        refs: string;
        format: string;
        submitterId: number;
        now: Date;
    }): Promise<ContentDemandRow | null>;
    findById(q: Queryable, id: number): Promise<ContentDemandRow | null>;
    findByIdVisible(q: Queryable, id: number, ctx: ContentScopeContext, opts?: {
        allowSubmittedReview?: boolean;
        allowPoolView?: boolean;
    }): Promise<ContentDemandRow | null>;
    list(q: Queryable, ctx: ContentScopeContext, filter: {
        page: number;
        pageSize: number;
        status?: string;
        kind?: string;
        submitter?: number;
        allowSubmittedReview?: boolean;
    }): Promise<{
        items: ContentDemandRow[];
        total: number;
    }>;
    update(q: Queryable, id: number, data: {
        title?: string;
        audience?: string;
        expectedAt?: string;
        kind?: string;
        refs?: string;
        format?: string;
    }, now: Date): Promise<ContentDemandRow | null>;
    updateStatus(q: Queryable, id: number, input: {
        status: string;
        reviewerId: number | null;
        reviewResult: string | null;
        reviewReason: string | null;
        now: Date;
    }): Promise<ContentDemandRow | null>;
    insertEvent(q: Queryable, input: {
        demandId: number;
        fromStatus: string | null;
        toStatus: string;
        actorId: number;
        comment: string | null;
        now: Date;
    }): Promise<ContentEventRow>;
    listEvents(q: Queryable, demandId: number): Promise<ContentEventRow[]>;
    remove(q: Queryable, id: number): Promise<void>;
}

// apps/api/src/modules/content/core/content-core.service.ts
import { Clock } from '../../../common/clock/clock';
import { DbService } from '../../../db/db.service';
import { AuditService } from '../../audit/audit.service';
import { NotificationService } from '../../notifications/notification.service';
import { PermissionService } from '../../rbac/permission.service';
import { type CreateContentDemandDto, type UpdateContentDemandDto } from './content-core.dto';
import { ContentCoreRepository } from './content-core.repository';
export interface Actor {
    id: number;
}
export declare class ContentCoreService {
    private readonly db;
    private readonly repository;
    private readonly permissionService;
    private readonly auditService;
    private readonly notificationService;
    private readonly clock;
    constructor(db: DbService, repository: ContentCoreRepository, permissionService: PermissionService, auditService: AuditService, notificationService: NotificationService, clock: Clock);
    create(actor: Actor, dto: CreateContentDemandDto): Promise<Record<string, unknown>>;
    list(actor: Actor, filter: {
        page: number;
        pageSize: number;
        status?: string;
        kind?: string;
        submitter?: number;
    }): Promise<{
        items: Array<Record<string, unknown>>;
        page: number;
        pageSize: number;
        total: number;
    }>;
    get(actor: Actor, id: number): Promise<Record<string, unknown>>;
    update(actor: Actor, id: number, dto: UpdateContentDemandDto): Promise<Record<string, unknown>>;
    withdraw(actor: Actor, id: number): Promise<Record<string, unknown>>;
    review(actor: Actor, id: number, input: {
        result: 'approve' | 'reject';
        reason: string;
    }): Promise<Record<string, unknown>>;
    remove(actor: Actor, id: number): Promise<void>;
    private requireVisible;
    private assertEditable;
    private view;
    private resolveContentAccess;
}

// apps/api/src/modules/content/flow/content-flow.controller.ts
import type { FastifyRequest } from 'fastify';
import { ContentFlowService } from './content-flow.service';
type AuthedRequest = FastifyRequest & {
    user: {
        id: number;
    };
};
export declare class ContentFlowController {
    private readonly service;
    constructor(service: ContentFlowService);
    overdueReview(request: AuthedRequest): Promise<Record<string, unknown>[]>;
    overdueUpgrade(request: AuthedRequest): Promise<Record<string, unknown>[]>;
    claim(id: number, request: AuthedRequest): Promise<Record<string, unknown>>;
    assign(id: number, body: {
        assigneeId: number;
    }, request: AuthedRequest): Promise<Record<string, unknown>>;
    start(id: number, request: AuthedRequest): Promise<Record<string, unknown>>;
    submit(id: number, body: {
        evidence?: string;
    }, request: AuthedRequest): Promise<Record<string, unknown>>;
    publish(id: number, request: AuthedRequest): Promise<Record<string, unknown>>;
    confirm(id: number, request: AuthedRequest): Promise<Record<string, unknown>>;
}
export {};

// apps/api/src/modules/content/flow/content-flow.module.ts
export declare class ContentFlowModule {
}

// apps/api/src/modules/content/flow/content-flow.repository.ts
import type { Queryable } from '../../../db/types';
import { type ContentScopeContext } from '../content-scope';
export interface FlowDemandRow {
    id: number;
    demand_no: string;
    title: string;
    audience: string | null;
    expected_at: string | null;
    kind: string;
    refs: string | null;
    format: string | null;
    submitter_id: number;
    status: string;
    reviewer_id: number | null;
    claimer_id: number | null;
    task_id: number | null;
    collaborator_id: number | null;
    collaborator_share: number | null;
    updated_at: Date;
    created_at: Date;
}
export interface FlowTaskRow {
    id: number;
    task_no: string;
    owner_id: number;
    fixed_points: number;
    status: string;
}
export declare class ContentFlowRepository {
    findById(q: Queryable, id: number): Promise<FlowDemandRow | null>;
    findByIdVisible(q: Queryable, id: number, ctx: ContentScopeContext): Promise<FlowDemandRow | null>;
    findByIdForQueueAction(q: Queryable, id: number, ctx: ContentScopeContext): Promise<FlowDemandRow | null>;
    claim(q: Queryable, id: number, claimerId: number, now: Date): Promise<FlowDemandRow | null>;
    assign(q: Queryable, id: number, assigneeId: number, now: Date): Promise<FlowDemandRow | null>;
    updateStatus(q: Queryable, id: number, from: string, to: string, now: Date): Promise<FlowDemandRow | null>;
    insertTask(q: Queryable, input: {
        taskNo: string;
        title: string;
        ownerId: number;
        workTypeCode: string;
        snapshot: string;
        fixedPoints: number;
        startDate: string;
        dueDate: string;
        planDays: number;
        demandId: number;
        createdBy: number;
        periodId: number;
        now: Date;
    }): Promise<FlowTaskRow>;
    linkTask(q: Queryable, id: number, taskId: number, now: Date): Promise<void>;
    countAccepted(q: Queryable, demandId: number): Promise<{
        total: number;
        accepted: number;
    }>;
    listOverdue(q: Queryable, ctx: ContentScopeContext, cutoff: Date): Promise<FlowDemandRow[]>;
    findPeriod(q: Queryable, month: string): Promise<{
        id: number;
        month: string;
    } | null>;
    insertEvent(q: Queryable, input: {
        demandId: number;
        fromStatus: string | null;
        toStatus: string;
        actorId: number;
        comment: string | null;
        now: Date;
    }): Promise<void>;
    findRoleCodes(q: Queryable, userId: number): Promise<string[]>;
}

// apps/api/src/modules/content/flow/content-flow.service.ts
import { Clock } from '../../../common/clock/clock';
import { DbService } from '../../../db/db.service';
import { AuditService } from '../../audit/audit.service';
import { PermissionService } from '../../rbac/permission.service';
import { ContentFlowRepository } from './content-flow.repository';
export interface Actor {
    id: number;
}
export declare class ContentFlowService {
    private readonly db;
    private readonly repository;
    private readonly permissionService;
    private readonly auditService;
    private readonly clock;
    constructor(db: DbService, repository: ContentFlowRepository, permissionService: PermissionService, auditService: AuditService, clock: Clock);
    claim(actor: Actor, demandId: number): Promise<Record<string, unknown>>;
    assign(actor: Actor, demandId: number, assigneeId: number): Promise<Record<string, unknown>>;
    start(actor: Actor, demandId: number): Promise<Record<string, unknown>>;
    submitForReview(actor: Actor, demandId: number, evidence?: string): Promise<Record<string, unknown>>;
    publish(actor: Actor, demandId: number): Promise<Record<string, unknown>>;
    confirm(actor: Actor, demandId: number): Promise<Record<string, unknown>>;
    overdueForReview(actor: Actor, now?: Date): Promise<Array<Record<string, unknown>>>;
    overdueForUpgrade(actor: Actor, now?: Date): Promise<Array<Record<string, unknown>>>;
    private cutoff;
    private createTasks;
    private classifyClaimFailure;
    private requireDemand;
    private assertClaimer;
    private view;
    private resolveContentScope;
}

// apps/api/src/modules/cycle-change/cycle-change.controller.ts
import type { FastifyRequest } from 'fastify';
import { CycleChangeService } from './cycle-change.service';
type AuthedRequest = FastifyRequest & {
    user: {
        id: number;
    };
};
type CreateBody = {
    taskId: number;
    reason: string;
    newStartDate: string;
    newDueDate: string;
    newPlanDays: number;
    newMonthAlloc?: Array<{
        month: string;
        planDays: number;
    }>;
};
type DecisionBody = {
    decision: 'approve' | 'reject';
    comment?: string;
};
type ListQuery = {
    page: number;
    pageSize: number;
    status?: string;
    taskId?: number;
};
export declare class CycleChangeController {
    private readonly cycleChangeService;
    constructor(cycleChangeService: CycleChangeService);
    create(body: CreateBody, request: AuthedRequest): Promise<import("./cycle-change.repository").CycleRequestRow>;
    list(query: ListQuery, request: AuthedRequest): Promise<{
        items: import("./cycle-change.repository").CycleRequestRow[];
        page: number;
        pageSize: number;
        total: number;
    }>;
    get(id: number, request: AuthedRequest): Promise<import("./cycle-change.repository").CycleRequestRow>;
    approve(id: number, body: DecisionBody, request: AuthedRequest): Promise<import("./cycle-change.repository").CycleRequestRow>;
    reject(id: number, body: DecisionBody, request: AuthedRequest): Promise<import("./cycle-change.repository").CycleRequestRow>;
    directAdjust(body: CreateBody, request: AuthedRequest): Promise<import("./cycle-change.repository").CycleTaskRow>;
}
export {};

// apps/api/src/modules/cycle-change/cycle-change.dto.ts
import { z } from 'zod';
export declare const CreateCycleChangeSchema: z.ZodObject<{
    taskId: z.ZodNumber;
    reason: z.ZodString;
    newStartDate: z.ZodString;
    newDueDate: z.ZodString;
    newPlanDays: z.ZodNumber;
    newMonthAlloc: z.ZodOptional<z.ZodArray<z.ZodObject<{
        month: z.ZodString;
        planDays: z.ZodNumber;
    }, "strip", z.ZodTypeAny, {
        month: string;
        planDays: number;
    }, {
        month: string;
        planDays: number;
    }>, "many">>;
}, "strip", z.ZodTypeAny, {
    reason: string;
    taskId: number;
    newStartDate: string;
    newDueDate: string;
    newPlanDays: number;
    newMonthAlloc?: {
        month: string;
        planDays: number;
    }[] | undefined;
}, {
    reason: string;
    taskId: number;
    newStartDate: string;
    newDueDate: string;
    newPlanDays: number;
    newMonthAlloc?: {
        month: string;
        planDays: number;
    }[] | undefined;
}>;
export declare const DecisionSchema: z.ZodObject<{
    decision: z.ZodEnum<["approve", "reject"]>;
    comment: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    decision: "reject" | "approve";
    comment?: string | undefined;
}, {
    decision: "reject" | "approve";
    comment?: string | undefined;
}>;
export declare const DirectAdjustSchema: z.ZodObject<{
    taskId: z.ZodNumber;
    reason: z.ZodString;
    newStartDate: z.ZodString;
    newDueDate: z.ZodString;
    newPlanDays: z.ZodNumber;
    newMonthAlloc: z.ZodOptional<z.ZodArray<z.ZodObject<{
        month: z.ZodString;
        planDays: z.ZodNumber;
    }, "strip", z.ZodTypeAny, {
        month: string;
        planDays: number;
    }, {
        month: string;
        planDays: number;
    }>, "many">>;
}, "strip", z.ZodTypeAny, {
    reason: string;
    taskId: number;
    newStartDate: string;
    newDueDate: string;
    newPlanDays: number;
    newMonthAlloc?: {
        month: string;
        planDays: number;
    }[] | undefined;
}, {
    reason: string;
    taskId: number;
    newStartDate: string;
    newDueDate: string;
    newPlanDays: number;
    newMonthAlloc?: {
        month: string;
        planDays: number;
    }[] | undefined;
}>;
export declare const CycleListQuerySchema: z.ZodObject<{
    page: z.ZodDefault<z.ZodNumber>;
    pageSize: z.ZodDefault<z.ZodNumber>;
    status: z.ZodOptional<z.ZodEnum<["pending", "approved", "rejected"]>>;
    taskId: z.ZodOptional<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    page: number;
    pageSize: number;
    status?: "pending" | "rejected" | "approved" | undefined;
    taskId?: number | undefined;
}, {
    status?: "pending" | "rejected" | "approved" | undefined;
    page?: number | undefined;
    pageSize?: number | undefined;
    taskId?: number | undefined;
}>;
export declare const CycleIdParamSchema: z.ZodNumber;

// apps/api/src/modules/cycle-change/cycle-change.module.ts
export declare class CycleChangeModule {
}

// apps/api/src/modules/cycle-change/cycle-change.repository.ts
import type { Queryable } from '../../db/types';
import { type ScopeContext } from '../rbac/scope';
export interface CycleTaskRow {
    id: number;
    owner_id: number;
    status: string;
    start_date: string;
    due_date: string;
    plan_days: number;
    is_cross_month: boolean;
    period_id: number;
    fixed_points: number;
}
export interface CycleRequestRow {
    id: number;
    task_id: number;
    applicant_id: number;
    approver_id: number | null;
    reason: string;
    status: 'pending' | 'approved' | 'rejected';
    count_no: number;
    before: {
        startDate: string;
        dueDate: string;
        planDays: number;
    };
    after: {
        startDate: string;
        dueDate: string;
        planDays: number;
        monthAlloc?: Array<{
            month: string;
            planDays: number;
        }>;
    };
    decided_at: Date | null;
    created_at: Date;
}
export interface MonthAllocRow {
    month: string;
    plan_days: number;
    prepaid_points: number;
}
export declare class CycleChangeRepository {
    findTaskForUpdate(q: Queryable, taskId: number): Promise<CycleTaskRow | null>;
    findTask(q: Queryable, taskId: number): Promise<CycleTaskRow | null>;
    countRequests(q: Queryable, taskId: number): Promise<number>;
    countPending(q: Queryable, taskId: number): Promise<number>;
    insertRequest(q: Queryable, input: {
        taskId: number;
        applicantId: number;
        approverId: number | null;
        before: unknown;
        after: unknown;
        reason: string;
        countNo: number;
        now: Date;
    }): Promise<CycleRequestRow>;
    findRequest(q: Queryable, id: number): Promise<CycleRequestRow | null>;
    lockRequest(q: Queryable, id: number): Promise<CycleRequestRow | null>;
    updateRequestStatus(q: Queryable, id: number, status: 'approved' | 'rejected', approverId: number | null, now: Date): Promise<void>;
    insertChangeLog(q: Queryable, input: {
        taskId: number;
        actorId: number;
        before: unknown;
        after: unknown;
        reason: string;
        now: Date;
    }): Promise<void>;
    updateTaskDates(q: Queryable, taskId: number, startDate: string, dueDate: string, planDays: number, now: Date): Promise<void>;
    replaceMonthAlloc(q: Queryable, taskId: number, allocs: Array<{
        month: string;
        planDays: number;
        prepaidPoints: number;
    }>): Promise<void>;
    findMonthAlloc(q: Queryable, taskId: number): Promise<MonthAllocRow[]>;
    findRoleCodes(q: Queryable, userId: number): Promise<string[]>;
    findApprover(q: Queryable, roleCode: string, excludeUserId: number): Promise<number | null>;
    listRequests(q: Queryable, ctx: ScopeContext, filter: {
        page: number;
        pageSize: number;
        status?: string;
        taskId?: number;
    }): Promise<{
        items: CycleRequestRow[];
        total: number;
    }>;
    findRequestScoped(q: Queryable, id: number, ctx: ScopeContext): Promise<CycleRequestRow | null>;
    pendingOverdue(q: Queryable, before: Date): Promise<CycleRequestRow[]>;
}

// apps/api/src/modules/cycle-change/cycle-change.service.ts
import { Clock } from '../../common/clock/clock';
import { DbService } from '../../db/db.service';
import { AuditService } from '../audit/audit.service';
import { PermissionService } from '../rbac/permission.service';
import { TasksCrudRepository } from '../tasks/crud/tasks-crud.repository';
import { CycleChangeRepository, type CycleRequestRow, type CycleTaskRow } from './cycle-change.repository';
export interface Actor {
    id: number;
}
export declare class CycleChangeService {
    private readonly db;
    private readonly repository;
    private readonly permissionService;
    private readonly crudRepository;
    private readonly auditService;
    private readonly clock;
    constructor(db: DbService, repository: CycleChangeRepository, permissionService: PermissionService, crudRepository: TasksCrudRepository, auditService: AuditService, clock: Clock);
    createRequest(actor: Actor, dto: {
        taskId: number;
        reason: string;
        newStartDate: string;
        newDueDate: string;
        newPlanDays: number;
        newMonthAlloc?: Array<{
            month: string;
            planDays: number;
        }>;
    }): Promise<CycleRequestRow>;
    approve(actor: Actor, requestId: number, comment?: string): Promise<CycleRequestRow>;
    reject(actor: Actor, requestId: number, comment: string): Promise<CycleRequestRow>;
    private decide;
    directAdjust(actor: Actor, dto: {
        taskId: number;
        reason: string;
        newStartDate: string;
        newDueDate: string;
        newPlanDays: number;
        newMonthAlloc?: Array<{
            month: string;
            planDays: number;
        }>;
    }): Promise<CycleTaskRow>;
    listRequests(actor: Actor, filter: {
        page: number;
        pageSize: number;
        status?: string;
        taskId?: number;
    }): Promise<{
        items: CycleRequestRow[];
        page: number;
        pageSize: number;
        total: number;
    }>;
    getRequest(actor: Actor, id: number): Promise<CycleRequestRow>;
    pendingOverdue(now: Date): Promise<CycleRequestRow[]>;
    /** 向前推算 N 个工作日（只跳周末；节假日由日历服务在 job 层处理）。 */
    private subtractWorkdays;
    private requireTaskForUpdate;
    private resolveScope;
}

// apps/api/src/modules/dashboard/dashboard.controller.ts
import type { FastifyRequest } from 'fastify';
import { DashboardService } from './dashboard.service';
type AuthedRequest = FastifyRequest & {
    user: {
        id: number;
    };
};
type MetricsQuery = {
    month?: string;
};
type MonthQuery = {
    month: string;
};
type TasksQuery = {
    month: string;
    page: number;
    pageSize: number;
    sort?: string;
};
export declare class DashboardController {
    private readonly dashboardService;
    constructor(dashboardService: DashboardService);
    metrics(query: MetricsQuery, request: AuthedRequest): Promise<import("./dashboard.types").DashboardMetrics>;
    tasks(query: TasksQuery, request: AuthedRequest): Promise<{
        items: import("./dashboard.types").TaskSummary[];
        page: number;
        pageSize: number;
        total: number;
    }>;
    teamLoad(query: MonthQuery, request: AuthedRequest): Promise<import("./dashboard.types").TeamLoadRow[]>;
}
export {};

// apps/api/src/modules/dashboard/dashboard.dto.ts
import { z } from 'zod';
export declare const DashboardMonthQuerySchema: z.ZodObject<{
    month: z.ZodString;
}, "strip", z.ZodTypeAny, {
    month: string;
}, {
    month: string;
}>;
export declare const DashboardMetricsQuerySchema: z.ZodObject<{
    month: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    month?: string | undefined;
}, {
    month?: string | undefined;
}>;
export declare const DashboardTasksQuerySchema: z.ZodObject<{
    month: z.ZodString;
    page: z.ZodDefault<z.ZodNumber>;
    pageSize: z.ZodDefault<z.ZodNumber>;
    sort: z.ZodOptional<z.ZodEnum<["due_date", "-due_date", "priority", "-priority", "created_at", "-created_at"]>>;
}, "strip", z.ZodTypeAny, {
    page: number;
    pageSize: number;
    month: string;
    sort?: "priority" | "due_date" | "created_at" | "-due_date" | "-priority" | "-created_at" | undefined;
}, {
    month: string;
    sort?: "priority" | "due_date" | "created_at" | "-due_date" | "-priority" | "-created_at" | undefined;
    page?: number | undefined;
    pageSize?: number | undefined;
}>;

// apps/api/src/modules/dashboard/dashboard.module.ts
export declare class DashboardModule {
}

// apps/api/src/modules/dashboard/dashboard.repository.ts
import type { Queryable } from '../../db/types';
import { type ScopeContext } from '../rbac/scope';
import type { TaskSummary, TeamLoadRow } from './dashboard.types';
export declare class DashboardRepository {
    findRoleCodes(q: Queryable, userId: number): Promise<string[]>;
    findPeriodId(q: Queryable, month: string): Promise<number | null>;
    countTasks(q: Queryable, ctx: ScopeContext, periodId: number): Promise<{
        total: number;
        accepted: number;
        pending: number;
    }>;
    listTasks(q: Queryable, ctx: ScopeContext, input: {
        periodId: number;
        today: string;
        page: number;
        pageSize: number;
        sort?: string;
    }): Promise<{
        items: TaskSummary[];
        total: number;
    }>;
    private orderBy;
    listVisibleUsers(q: Queryable, ctx: ScopeContext): Promise<Array<{
        id: number;
    }>>;
    teamLoad(q: Queryable, ctx: ScopeContext, input: {
        periodId: number;
        month: string;
        today: string;
    }): Promise<Array<Omit<TeamLoadRow, 'capacity' | 'load_rate'>>>;
    countWorkdays(q: Queryable, month: string): Promise<number>;
    salesSupportCounts(q: Queryable, userId: number): Promise<{
        total: number;
        pending: number;
    }>;
    salesContentCounts(q: Queryable, userId: number): Promise<{
        total: number;
        pending: number;
    }>;
}

// apps/api/src/modules/dashboard/dashboard.service.ts
import { Clock } from '../../common/clock/clock';
import { DbService } from '../../db/db.service';
import { PointsService } from '../points/points.service';
import { PermissionService } from '../rbac/permission.service';
import { TasksCrudRepository } from '../tasks/crud/tasks-crud.repository';
import { DashboardRepository } from './dashboard.repository';
import type { DashboardMetrics, TaskSummary, TeamLoadRow } from './dashboard.types';
export interface Actor {
    id: number;
}
export declare class DashboardService {
    private readonly db;
    private readonly repository;
    private readonly pointsService;
    private readonly permissionService;
    private readonly crudRepository;
    private readonly clock;
    constructor(db: DbService, repository: DashboardRepository, pointsService: PointsService, permissionService: PermissionService, crudRepository: TasksCrudRepository, clock: Clock);
    metrics(actor: Actor, month?: string): Promise<DashboardMetrics>;
    tasks(actor: Actor, input: {
        month: string;
        page: number;
        pageSize: number;
        sort?: string;
    }): Promise<{
        items: TaskSummary[];
        page: number;
        pageSize: number;
        total: number;
    }>;
    teamLoad(actor: Actor, month: string): Promise<TeamLoadRow[]>;
    private roleOf;
    private sumPoints;
    private requirePeriod;
    private resolveScope;
}

// apps/api/src/modules/dashboard/dashboard.types.ts
export type DashboardRole = 'engineer' | 'group_leader' | 'manager' | 'boss' | 'sales_ops';
export interface MetricCard {
    [key: string]: number | string;
}
export interface DashboardMetrics {
    role: DashboardRole;
    cards: MetricCard;
}
export interface TaskSummary {
    id: number;
    task_no: string;
    title: string;
    status: string;
    priority: string;
    due_date: string;
    owner_id: number;
    owner_name: string;
    progress: number;
    category: string;
}
export interface TeamLoadRow {
    user_id: number;
    user_name: string;
    org_unit: string;
    capacity: number;
    planned_days: number;
    load_rate: number;
    wip_count: number;
    overdue_count: number;
}

// apps/api/src/modules/evidence/evidence.controller.ts
import type { FastifyRequest } from 'fastify';
import { type EvidenceBody } from './evidence.dto';
import { EvidenceService } from './evidence.service';
type AuthedRequest = FastifyRequest & {
    user: {
        id: number;
    };
};
export declare class EvidenceController {
    private readonly evidenceService;
    constructor(evidenceService: EvidenceService);
    submit(taskId: number, body: EvidenceBody, request: AuthedRequest): Promise<import("./evidence.repository").EvidenceRow>;
    update(taskId: number, version: number, body: EvidenceBody, request: AuthedRequest): Promise<import("./evidence.repository").EvidenceRow>;
    list(taskId: number, request: AuthedRequest): Promise<{
        items: import("./evidence.repository").EvidenceRow[];
    }>;
    getVersion(taskId: number, version: number, request: AuthedRequest): Promise<import("./evidence.repository").EvidenceRow>;
}
export {};

// apps/api/src/modules/evidence/evidence.dto.ts
import { z } from 'zod';
export declare const EvidenceBodySchema: z.ZodObject<{
    text: z.ZodString;
    links: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    attachmentIds: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
}, "strip", z.ZodTypeAny, {
    text: string;
    links?: string[] | undefined;
    attachmentIds?: string[] | undefined;
}, {
    text: string;
    links?: string[] | undefined;
    attachmentIds?: string[] | undefined;
}>;
export type EvidenceBody = z.infer<typeof EvidenceBodySchema>;
export declare const EvidenceTaskIdParamSchema: z.ZodNumber;
export declare const EvidenceVersionParamSchema: z.ZodNumber;

// apps/api/src/modules/evidence/evidence.module.ts
export declare class EvidenceModule {
}

// apps/api/src/modules/evidence/evidence.repository.ts
import type { Queryable } from '../../db/types';
import { type ScopeContext } from '../rbac/scope';
export interface EvidenceTaskRow {
    id: number;
    owner_id: number;
    category: string;
    source_type: string | null;
    status: string;
    period_month: string;
}
export interface EvidenceRow {
    id: number;
    task_id: number;
    version: number;
    text: string;
    links: string[];
    attachment_ids: string[];
    submitted_at: Date;
    is_late: boolean;
}
export declare class EvidenceRepository {
    findTask(q: Queryable, taskId: number): Promise<EvidenceTaskRow | null>;
    findTaskInScope(q: Queryable, taskId: number, ctx: ScopeContext): Promise<EvidenceTaskRow | null>;
    lockTask(q: Queryable, taskId: number): Promise<void>;
    nextVersion(q: Queryable, taskId: number): Promise<number>;
    insertEvidence(q: Queryable, input: {
        taskId: number;
        version: number;
        text: string;
        links: string[];
        attachmentIds: string[];
        now: Date;
        isLate: boolean;
    }): Promise<EvidenceRow>;
    updateTaskStatus(q: Queryable, taskId: number, status: string, now: Date): Promise<void>;
    listEvidence(q: Queryable, taskId: number): Promise<EvidenceRow[]>;
    findVersion(q: Queryable, taskId: number, version: number): Promise<EvidenceRow | null>;
}

// apps/api/src/modules/evidence/evidence.service.ts
import { Clock } from '../../common/clock/clock';
import { DbService } from '../../db/db.service';
import { AuditService } from '../audit/audit.service';
import { PeriodService } from '../period/period.service';
import { PermissionService } from '../rbac/permission.service';
import { TasksCrudRepository } from '../tasks/crud/tasks-crud.repository';
import type { EvidenceBody } from './evidence.dto';
import { EvidenceRepository, type EvidenceRow } from './evidence.repository';
export declare class EvidenceService {
    private readonly db;
    private readonly repository;
    private readonly periodService;
    private readonly permissionService;
    private readonly crudRepository;
    private readonly auditService;
    private readonly clock;
    constructor(db: DbService, repository: EvidenceRepository, periodService: PeriodService, permissionService: PermissionService, crudRepository: TasksCrudRepository, auditService: AuditService, clock: Clock);
    submit(taskId: number, userId: number, body: EvidenceBody): Promise<EvidenceRow>;
    update(taskId: number, version: number, userId: number, body: EvidenceBody): Promise<EvidenceRow>;
    list(taskId: number, userId: number): Promise<EvidenceRow[]>;
    getVersion(taskId: number, version: number, userId: number): Promise<EvidenceRow>;
    private requireOwnTask;
    private requireReadAccess;
    private resolveScope;
    private assertMinimumLength;
    private assertSupportFields;
    private isLateSubmission;
}

// apps/api/src/modules/files/files.controller.ts
import '@fastify/cookie';
import '@fastify/jwt';
import '@fastify/multipart';
import { ArgumentsHost, ExceptionFilter, StreamableFile } from '@nestjs/common';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { ZodError } from 'zod';
import { AppError } from '../../common/errors/app-error';
import { type AttachmentRecord } from './files.dto';
import { FilesService } from './files.service';
export declare class FilesHttpExceptionFilter implements ExceptionFilter {
    catch(error: AppError | ZodError, host: ArgumentsHost): void;
    private mapErrorToStatus;
}
export declare class FilesController {
    private readonly filesService;
    constructor(filesService: FilesService);
    upload(request: FastifyRequest, reply: FastifyReply): Promise<AttachmentRecord>;
    download(id: number, request: FastifyRequest): Promise<StreamableFile>;
    private assertWriteRequest;
}

// apps/api/src/modules/files/files.dto.ts
import { z } from 'zod';
export declare const FileIdParamSchema: z.ZodNumber;
export type FileIdParam = z.infer<typeof FileIdParamSchema>;
export declare const UploadFieldsSchema: z.ZodObject<{
    owner_type: z.ZodLiteral<"task">;
    owner_id: z.ZodNumber;
}, "strip", z.ZodTypeAny, {
    owner_id: number;
    owner_type: "task";
}, {
    owner_id: number;
    owner_type: "task";
}>;
export type UploadFields = z.infer<typeof UploadFieldsSchema>;
export interface AttachmentRecord {
    id: number;
    owner_type: string;
    owner_id: number;
    stored_name: string;
    original_name: string;
    mime: string;
    size: number;
    sha256: string;
    uploaded_by: number;
    created_at: Date;
}
export interface UploadedFileInput {
    filename: string;
    mime: string;
    buffer: Buffer;
}

// apps/api/src/modules/files/files.module.ts
import { OnModuleInit } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
export declare class FilesModule implements OnModuleInit {
    private readonly adapterHost;
    constructor(adapterHost: HttpAdapterHost);
    onModuleInit(): Promise<void>;
}

// apps/api/src/modules/files/files.repository.ts
import type { Queryable } from '../../db/types';
import type { AttachmentRecord } from './files.dto';
export interface InsertAttachmentData {
    ownerType: string;
    ownerId: number;
    storedName: string;
    originalName: string;
    mime: string;
    size: number;
    sha256: string;
    uploadedBy: number;
}
export declare class FilesRepository {
    insertAttachment(q: Queryable, data: InsertAttachmentData): Promise<AttachmentRecord>;
    findAttachmentById(q: Queryable, id: number): Promise<AttachmentRecord | null>;
    findTaskOwnerId(q: Queryable, taskId: number): Promise<number | null>;
    isTaskVisible(q: Queryable, taskId: number, actorId: number, scope: string): Promise<boolean>;
}

// apps/api/src/modules/files/files.service.ts
import { Clock } from '../../common/clock/clock';
import { DbService } from '../../db/db.service';
import { AuditService } from '../audit/audit.service';
import { PermissionService } from '../rbac/permission.service';
import type { AttachmentRecord, UploadedFileInput } from './files.dto';
import { FilesRepository } from './files.repository';
export interface Actor {
    id: number;
}
export declare class FilesService {
    private readonly filesRepository;
    private readonly permissionService;
    private readonly auditService;
    private readonly db;
    private readonly clock;
    private readonly uploadDir;
    private readonly logger;
    constructor(filesRepository: FilesRepository, permissionService: PermissionService, auditService: AuditService, db: DbService, clock: Clock, uploadDir: string);
    upload(file: UploadedFileInput, ownerType: string, ownerId: number, actor: Actor, requestId?: string): Promise<AttachmentRecord>;
    download(id: number, actor: Actor): Promise<{
        record: AttachmentRecord;
        absolutePath: string;
    }>;
    private assertTaskAccess;
    private assertCanWriteTask;
    private assertAllowedMime;
    private assertSizeAllowed;
    private assertMagic;
    private sanitizeFilename;
    private extensionFrom;
    private buildStoredRelativeName;
    private resolveStoredPath;
    private assertFileReadable;
}

// apps/api/src/modules/init/init-endpoint.guard.ts
import '@fastify/jwt';
import { CanActivate, ExecutionContext } from '@nestjs/common';
import { AuthService } from '../auth/auth.service';
import { PermissionService } from '../rbac/permission.service';
/**
 * 初始化接口专用守卫。
 * 这些路由同时标注 @Public 跳过全局 AuthGuard，由本守卫按需要决定是否要求认证：
 * - status 始终公开。
 * - seed-demo 始终要求登录且具备 config.admin 权限；是否生产环境由 service 校验。
 * - seed 已改由全局 AuthGuard + @RequirePerm('config.admin') 保护，不经过本守卫。
 */
export declare class InitEndpointGuard implements CanActivate {
 
…（签名清单截断）
```

## 参考资料与现有文件（前面是允许范围内已存在的文件，可修改；其余只读）
### apps/api/src/modules/tasks/crud/tasks-crud.service.ts
```
import { Injectable } from '@nestjs/common';
import { prepayPlan, round1 } from '@rdw/shared';

import { AppError } from '../../../common/errors/app-error';
import { Clock } from '../../../common/clock';
import { DbService } from '../../../db/db.service';
import type { Queryable } from '../../../db/types';
import { AuditService } from '../../audit/audit.service';
import { PermissionService } from '../../rbac/permission.service';
import type { Scope, ScopeContext } from '../../rbac/scope';
import {
  TasksCrudRepository,
  type OwnerOptionRow,
  type TaskCreateInput,
  type TaskMonthAllocInput,
  type TaskMonthAllocRecord,
  type TaskRecord,
  type TaskUpdateInput,
  type WorkTypeTaskRecord,
} from './tasks-crud.repository';
import type { CreateTaskDto, UpdateTaskDto } from './tasks-crud.dto';

export interface Actor {
  id: number;
}

export interface TaskDetail extends TaskRecord {
  month_allocs: TaskMonthAllocRecord[];
}

const SCOPE_RANK: Record<Scope, number> = {
  self: 0,
  group: 1,
  team: 2,
  related: 3,
  all: 4,
};

const EPSILON = 1e-9;

function isScope(value: string): value is Scope {
  return (
    value === 'self' ||
    value === 'group' ||
    value === 'team' ||
    value === 'related' ||
    value === 'all'
  );
}

function isUniqueViolation(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) {
    return false;
  }
  const code = (error as { code?: unknown }).code;
  return code === '23505';
}

type DodItem = {
  name: string;
  criteria: string;
  evidence: string;
};

type ProjectLinkCheckMode = 'full' | 'status-only';

interface ProjectLinkCheckInput {
  projectId: number;
  ownerId: number;
  category: string;
  mode: ProjectLinkCheckMode;
}

@Injectable()
export class TasksCrudService {
  constructor(
    private readonly repository: TasksCrudRepository,
    private readonly permissionService: PermissionService,
    private readonly auditService: AuditService,
    private readonly db: DbService,
    private readonly clock: Clock,
  ) {}

  async create(dto: CreateTaskDto, actor: Actor): Promise<TaskDetail> {
    const scopeCtx = await this.resolveScopeFromContext(actor.id);
    this.assertCanSetOwner(scopeCtx, dto.owner_id);

    await this.assertRoleCanCreateCategory(actor.id, dto.category, this.db);

    const workType = await this.repository.findWorkType(
      this.db,
      dto.work_type_code,
    );
    if (!workType) {
      throw new AppError('NOT_FOUND', '工作类型不存在或已停用');
    }

    const periodId = await this.repository.findPeriodIdByMonth(
      this.db,
      dto.start_date.slice(0, 7),
    );
    if (!periodId) {
      throw new AppError('VALIDATION_FAILED', '任务开始月份尚未创建周期');
    }

    const dodSnapshot = await this.resolveDodSnapshot(
      this.db,
      dto.category,
      dto.work_type_code,
      dto.dod,
    );

    const workTypeSnapshot: WorkTypeTaskRecord = {
      code: workType.code,
      category: workType.category,
      name: workType.name,
      fixed_points: workType.fixed_points,
      default_days: workType.default_days,
      accept_mode: workType.accept_mode,
    };

    let monthAllocs: TaskMonthAllocInput[] = [];
    if (dto.is_cross_month) {
      if (!dto.month_allocs || dto.month_allocs.length === 0) {
        throw new AppError(
          'VALIDATION_FAILED',
          '跨月任务必须提供 month_allocs',
        );
      }

      const prepay = prepayPlan(
        workType.fixed_points,
        dto.plan_days,
        dto.month_allocs.map((item) => item.plan_days),
      );
      if (prepay.totalPrepaid > round1(workType.fixed_points * 0.8) + EPSILON) {
        throw new AppError('VALIDATION_FAILED', '跨月预分超过任务总分 80% 上限');
      }

      monthAllocs = dto.month_allocs.map((item, index) => ({
        month: item.month,
        plan_days: item.plan_days,
        prepaid_points: prepay.months[index] ?? 0,
      }));
    }

    if (dto.project_id !== undefined && dto.project_id !== null) {
      await this.assertProjectLinkValid(this.db, actor, {
        projectId: dto.project_id,
        ownerId: dto.owner_id,
        category: dto.category,
        mode: 'full',
      });
    }

    const input: TaskCreateInput = {
      task_no: '',
      title: dto.title,
      owner_id: dto.owner_id,
      project_id: dto.project_id ?? null,
      category: dto.category,
      work_type_code: dto.work_type_code,
      work_type_snapshot: workTypeSnapshot,
      fixed_points: workType.fixed_points,
      priority: dto.priority,
      status: 'draft',
      start_date: dto.start_date,
      due_date: dto.due_date,
      plan_days: dto.plan_days,
      progress: 0,
      dod_snapshot: dodSnapshot,
      is_cross_month: dto.is_cross_month,
      is_sampled: false,
      source_type: null,
      source_id: null,
      created_by: actor.id,
      period_id: periodId,
    };

    return this.insertWithRetry(input, monthAllocs, actor);
  }

  async update(
    id: number,
    dto: UpdateTaskDto,
    actor: Actor,
  ): Promise<TaskDetail> {
    return this.db.tx(async (q) => {
      const scopeCtx = await this.resolveScopeFromContext(actor.id, q);
      const existing = await this.repository.findTaskByIdVisibleForUpdate(
        q,
        id,
        scopeCtx,
      );
      if (!existing) {
        throw new AppError('NOT_FOUND', '任务不存在或无权访问');
      }

      if (dto.owner_id !== undefined) {
        throw new AppError('RULE_TASK_STATE_INVALID', '任务负责人不可修改');
      }

      this.assertLockedFields(existing, dto);

      const newStartDate = dto.start_date ?? existing.start_date;
      const newDueDate = dto.due_date ?? existing.due_date;
      if (newStartDate > newDueDate) {
        throw new AppError('VALIDATION_FAILED', '开始日期不能晚于截止日期');
      }

      let periodId = existing.period_id;
      if (dto.start_date !== undefined) {
        const found = await this.repository.findPeriodIdByMonth(
          q,
          dto.start_date.slice(0, 7),
        );
        if (!found) {
          throw new AppError('VALIDATION_FAILED', '任务开始月份尚未创建周期');
        }
        periodId = found;
      }

      const newIsCrossMonth = dto.is_cross_month ?? existing.is_cross_month;
      const newPlanDays = dto.plan_days ?? existing.plan_days;

      if (
        !newIsCrossMonth &&
        dto.month_allocs !== undefined &&
        dto.month_allocs.length > 0
      ) {
        throw new AppError(
          'VALIDATION_FAILED',
          '非跨月任务不能提供 month_allocs',
        );
      }

      let nextDod = existing.dod_snapshot;
      if (dto.dod !== undefined) {
        nextDod = await this.resolveDodSnapshot(
          q,
          existing.category,
          existing.work_type_code,
          dto.dod,
        );
      }

      const updates: TaskUpdateInput = {};
      if (dto.title !== undefined) updates.title = dto.title;
      if (dto.priority !== undefined) updates.priority = dto.priority;
      if (dto.progress !== undefined) updates.progress = dto.progress;
      if (dto.project_id !== undefined) updates.project_id = dto.project_id;
      if (dto.start_date !== undefined) updates.start_date = dto.start_date;
      if (dto.due_date !== undefined) updates.due_date = dto.due_date;
      if (dto.plan_days !== undefined) updates.plan_days = dto.plan_days;
      if (dto.is_cross_month !== undefined) {
        updates.is_cross_month = dto.is_cross_month;
      }
      updates.period_id = periodId;
      updates.dod_snapshot = nextDod;

      const existingAllocs = await this.repository.listMonthAllocs(q, id);
      let monthAllocs: TaskMonthAllocInput[] = [];
      if (newIsCrossMonth) {
        const allocInput =
          dto.month_allocs ??
          existingAllocs.map((item) => ({
            month: item.month,
            plan_days: item.plan_days,
            prepaid_points: 0,
          }));

        if (allocInput.length === 0) {
          throw new AppError(
            'VALIDATION_FAILED',
            '跨月任务必须提供 month_allocs',
          );
        }

        const allocSum = allocInput.reduce(
          (total, item) => total + item.plan_days,
          0,
        );
        if (Math.abs(allocSum - newPlanDays) > EPSILON) {
          throw new AppError(
            'VALIDATION_FAILED',
            '跨月任务各月人天之和必须等于 plan_days',
          );
        }

        const prepay = prepayPlan(
          existing.fixed_points,
          newPlanDays,
          allocInput.map((item) => item.plan_days),
        );
        if (
          prepay.totalPrepaid >
          round1(existing.fixed_points * 0.8) + EPSILON
        ) {
          throw new AppError(
            'VALIDATION_FAILED',
            '跨月预分超过任务总分 80% 上限',
          );
        }

        monthAllocs = allocInput.map((item, index) => ({
          month: item.month,
          plan_days: item.plan_days,
          prepaid_points: prepay.months[index] ?? 0,
        }));
      }

      if (dto.project_id !== undefined && dto.project_id !== null) {
        const mode: ProjectLinkCheckMode =
          existing.project_id !== null && dto.project_id === existing.project_id
            ? 'status-only'
            : 'full';
        await this.assertProjectLinkValid(q, actor, {
          projectId: dto.project_id,
          ownerId: existing.owner_id,
          category: existing.category,
          mode,
        });
      } else if (existing.project_id !== null && dto.project_id === undefined) {
        await this.assertProjectLinkValid(q, actor, {
          projectId: existing.project_id,
          ownerId: existing.owner_id,
          category: existing.category,
          mode: 'status-only',
        });
      }

      const updated = await this.repository.updateTask(
        q,
        id,
        updates,
        this.clock.now(),
      );

      await this.repository.deleteMonthAllocs(q, id);
      if (monthAllocs.length > 0) {
        await this.repository.insertMonthAllocs(q, id, monthAllocs);
      }

      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'task.update',
          targetType: 'task',
          targetId: String(id),
          before: existing,
          after: updated,
          reason: null,
        },
        q,
      );

      const monthRows = await this.repository.listMonthAllocs(q, id);
      return { ...updated, month_allocs: monthRows };
    });
  }

  async getById(id: number, actor: Actor): Promise<TaskDetail> {
    const scopeCtx = await this.resolveScopeFromContext(actor.id);
    const task = await this.repository.findTaskByIdVisible(
      this.db,
      id,
      scopeCtx,
    );
    if (!task) {
      throw new AppError('NOT_FOUND', '任务不存在或无权访问');
    }

    const monthAllocs = await this.repository.listMonthAllocs(this.db, id);
    return { ...task, month_allocs: monthAllocs };
  }

  async listOwnerOptions(actor: Actor): Promise<{ items: OwnerOptionRow[] }> {
    const scopeCtx = await this.resolveScopeFromContext(actor.id);

    if (scopeCtx.scope === 'all') {
      return { items: await this.repository.findActiveOwnerOptions(this.db) };
    }

    if (scopeCtx.scope === 'group' || scopeCtx.scope === 'team') {
      const userIds = scopeCtx.groupIds ?? scopeCtx.teamIds ?? [];
      return {
        items: await this.repository.findOwnerOptionsByIds(
          this.db,
          userIds.length > 0 ? userIds : [actor.id],
        ),
      };
    }

    return {
      items: await this.repository.findOwnerOptionsSelf(this.db, actor.id),
    };
  }

  private async insertWithRetry(
    input: TaskCreateInput,
    monthAllocs: TaskMonthAllocInput[],
    actor: Actor,
  ): Promise<TaskDetail> {
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        return await this.db.tx(async (q) => {
          const sequence = await this.repository.nextTaskNo(q, input.category);
          const taskNo = `${input.category}-${sequence}`;
          const created = await this.repository.createTask(q, {
            ...input,
            task_no: taskNo,
          });

          if (monthAllocs.length > 0) {
            await this.repository.insertMonthAllocs(q, created.id, monthAllocs);
          }

          await this.auditService.write(
            {
              actorId: actor.id,
              action: 'task.create',
              targetType: 'task',
              targetId: String(created.id),
              before: null,
              after: created,
              reason: null,
            },
            q,
          );

          const monthRows = await this.repository.listMonthAllocs(q, created.id);
          return { ...created, month_allocs: monthRows };
        });
      } catch (error) {
        if (isUniqueViolation(error) && attempt < 2) {
          continue;
        }
        throw error;
      }
    }

    throw new Error('任务编号生成失败，请重试');
  }

  private async resolveScopeFromContext(
    userId: number,
    q: Queryable = this.db,
  ): Promise<ScopeContext> {
    const context = await this.permissionService.getCurrentUserContext(userId);
    const scope = this.pickScope(context.scopes);
    const base: ScopeContext = { userId, scope };

    if (scope === 'group') {
      const groupIds = await this.repository.listDirectGroupUserIds(q, userId);
      return { ...base, groupIds };
    }

    if (scope === 'team') {
      const teamIds = await this.repository.listTeamUserIds(q, userId);
      return { ...base, teamIds };
    }

    return base;
  }

  private pickScope(scopes: string[]): Scope {
    let best: Scope = 'self';
    for (const value of scopes) {
      if (isScope(value) && SCOPE_RANK[value] > SCOPE_RANK[best]) {
        best = value;
      }
    }
    return best;
  }

  private assertCanSetOwner(ctx: ScopeContext, ownerId: number): void {
    if (ctx.scope === 'self' && ownerId !== ctx.userId) {
      throw new AppError('PERM_SCOPE_DENIED', '不能为数据范围外的用户创建任务');
    }

    if (ctx.scope === 'related' && ownerId !== ctx.userId) {
      throw new AppError('PERM_SCOPE_DENIED', '不能为数据范围外的用户创建任务');
    }

    if (
      ctx.scope === 'group' &&
      (!ctx.groupIds ||
        ctx.groupIds.length === 0 ||
        !ctx.groupIds.includes(ownerId))
    ) {
      throw new AppError('PERM_SCOPE_DENIED', '不能为数据范围外的用户创建任务');
    }

    if (
      ctx.scope === 'team' &&
      (!ctx.teamIds || ctx.teamIds.length === 0 || !ctx.teamIds.includes(ownerId))
    ) {
      throw new AppError('PERM_SCOPE_DENIED', '不能为数据范围外的用户创建任务');
    }
  }

  private async assertRoleCanCreateCategory(
    actorId: number,
    category: string,
    q: Queryable,
  ): Promise<void> {
    if (category === 'C' || category === 'D' || category === 'W4') {
      return;
    }

    const roleCodes = await this.repository.findRoleCodesByUser(q, actorId);
    const canCreateScored = roleCodes.some(
      (roleCode) =>
        roleCode === 'boss' ||
        roleCode === 'manager' ||
        roleCode === 'group_leader',
    );
    if (!canCreateScored) {
      throw new AppError('PERM_FORBIDDEN', '没有权限创建该类别任务');
    }
  }

  private async resolveDodSnapshot(
    q: Queryable,
    category: string,
    workTypeCode: string,
    dod: DodItem[],
  ): Promise<unknown> {
    if (dod.length > 0) {
      return dod;
    }

    if (category !== 'A') {
      return [];
    }

    const template = await this.repository.findDefaultDodTemplate(
      q,
      workTypeCode,
    );
    if (!template) {
      throw new AppError('RULE_DOD_REQUIRED', '缺少完成定义（DoD）');
    }
    return template;
  }

  private async actorPermissions(actorId: number): Promise<string[]> {
    const context = await this.permissionService.getCurrentUserContext(actorId);
    return context.permissions;
  }

  private async assertProjectLinkValid(
    q: Queryable,
    actor: Actor,
    input: ProjectLinkCheckInput,
  ): Promise<void> {
    const project = await this.repository.findProjectLinkRow(
      q,
      input.projectId,
      input.ownerId,
    );

    if (!project || project.deleted_at !== null) {
      throw new AppError('VALIDATION_FAILED', '所属项目不存在');
    }

    if (input.mode === 'status-only') {
      if (project.status === 'paused') {
        throw new AppError('RULE_TASK_STATE_INVALID', '项目已暂停，项目任务只读');
      }

      if (project.status !== 'active') {
        throw new AppError(
          'RULE_TASK_STATE_INVALID',
          '项目不是进行中，不能新增或修改项目任务',
        );
      }

      return;
    }

    if (project.status !== 'active') {
      throw new AppError(
        'RULE_TASK_STATE_INVALID',
        '项目不是进行中，不能新增或修改项目任务',
      );
    }

    if (input.category !== 'A') {
      throw new AppError('VALIDATION_FAILED', '只有 A 类任务可以归属项目');
    }

    const ownerIsMember =
      project.pm_id === input.ownerId || project.member_role === 'member';
    if (!ownerIsMember) {
      throw new AppError('VALIDATION_FAILED', '负责人必须是项目成员');
    }

    const permissions = await this.actorPermissions(actor.id);
    const canManage =
      actor.id === input.ownerId ||
      project.pm_id === actor.id ||
      permissions.includes('*') ||
      permissions.includes('project.edit');
    if (!canManage) {
      throw new AppError('PERM_FORBIDDEN', '没有权限给这个项目建任务');
    }

    const count = await this.repository.countProjectNonCancelledTasks(
      q,
      input.projectId,
    );
    if (count >= 50) {
      throw new AppError('RULE_TASK_STATE_INVALID', '项目任务已达 50 个上限');
    }
  }

  private assertLockedFields(existing: TaskRecord, dto: UpdateTaskDto): void {
    if (existing.status === 'draft') {
      return;
    }

    const lockedFields = [
      'start_date',
      'due_date',
      'plan_days',
      'is_cross_month',
      'month_allocs',
    ] as const;

    const hasLockedField = lockedFields.some(
      (field) => dto[field] !== undefined,
    );
    if (hasLockedField) {
      throw new AppError(
        'RULE_TASK_STATE_INVALID',
        '任务生效后开发周期字段已锁定，请通过周期变更调整',
      );
    }
  }
}

```

### apps/api/src/modules/tasks/crud/tasks-crud.repository.ts
```
import { Injectable } from '@nestjs/common';

import type { Queryable } from '../../../db/types';
import {
  buildScopeClause,
  type ScopeColumns,
  type ScopeContext,
} from '../../rbac/scope';

export interface WorkTypeTaskRecord {
  code: string;
  category: string;
  name: string;
  fixed_points: number;
  default_days: number;
  accept_mode: string;
}

export interface DodTemplateRecord {
  name: string;
  deliverables: string;
  criteria: string;
  evidence_req: string;
}

export interface TaskRecord {
  id: number;
  task_no: string;
  title: string;
  owner_id: number;
  project_id: number | null;
  category: string;
  work_type_code: string;
  work_type_snapshot: WorkTypeTaskRecord;
  fixed_points: number;
  priority: string;
  status: string;
  start_date: string;
  due_date: string;
  plan_days: number;
  progress: number;
  dod_snapshot: unknown;
  is_cross_month: boolean;
  is_sampled: boolean;
  source_type: string | null;
  source_id: number | null;
  created_by: number;
  period_id: number;
  created_at: Date;
  updated_at: Date;
}

export interface TaskMonthAllocRecord {
  month: string;
  plan_days: number;
  prepaid_points: number;
  settled: boolean;
}

export interface TaskMonthAllocInput {
  month: string;
  plan_days: number;
  prepaid_points: number;
}

export interface TaskCreateInput {
  task_no: string;
  title: string;
  owner_id: number;
  project_id?: number | null;
  category: string;
  work_type_code: string;
  work_type_snapshot: WorkTypeTaskRecord;
  fixed_points: number;
  priority: string;
  status: string;
  start_date: string;
  due_date: string;
  plan_days: number;
  progress: number;
  dod_snapshot: unknown;
  is_cross_month: boolean;
  is_sampled: boolean;
  source_type?: string | null;
  source_id?: number | null;
  created_by: number;
  period_id: number;
}

export interface TaskUpdateInput {
  title?: string;
  priority?: string;
  progress?: number;
  dod_snapshot?: unknown;
  project_id?: number | null;
  start_date?: string;
  due_date?: string;
  plan_days?: number;
  is_cross_month?: boolean;
  period_id?: number;
}

export interface OwnerOptionRow {
  id: number;
  display_name: string;
  org_unit_name: string | null;
  roles: string[];
}

export interface ProjectLinkRow {
  id: number;
  status: string;
  pm_id: number;
  deleted_at: Date | null;
  member_role: 'member' | 'observer' | null;
}

const TASK_COLUMNS = `
  id,
  task_no,
  title,
  owner_id,
  project_id,
  category,
  work_type_code,
  work_type_snapshot,
  fixed_points,
  priority,
  status,
  start_date,
  due_date,
  plan_days,
  progress,
  dod_snapshot,
  is_cross_month,
  is_sampled,
  source_type,
  source_id,
  created_by,
  period_id,
  created_at,
  updated_at
`;

const TASK_SCOPE_COLUMNS: ScopeColumns = {
  ownerCol: 'owner_id',
  groupCol: 'owner_id',
  teamCol: 'owner_id',
};

const INSERT_TASK_SQL = `
  INSERT INTO task (
    task_no,
    title,
    owner_id,
    project_id,
    category,
    work_type_code,
    work_type_snapshot,
    fixed_points,
    priority,
    status,
    start_date,
    due_date,
    plan_days,
    progress,
    dod_snapshot,
    is_cross_month,
    is_sampled,
    source_type,
    source_id,
    created_by,
    period_id
  ) VALUES (
    $1, $2, $3, $4, $5, $6,
    $7::jsonb, $8, $9, $10, $11, $12,
    $13, $14, $15::jsonb, $16, $17,
    $18, $19, $20, $21
  )
  RETURNING ${TASK_COLUMNS}
`;

const SELECT_WORK_TYPE_SQL = `
  SELECT code, category, name, fixed_points, default_days, accept_mode
    FROM work_type
   WHERE code = $1
     AND is_active = true
   LIMIT 1
`;

const SELECT_DEFAULT_DOD_SQL = `
  SELECT name, deliverables, criteria, evidence_req
    FROM dod_template
   WHERE work_type_code = $1
     AND is_default = true
   ORDER BY id
   LIMIT 1
`;

const SELECT_PERIOD_ID_SQL = `
  SELECT id
    FROM period
   WHERE month = $1
   LIMIT 1
`;

const DIRECT_GROUP_USER_IDS_SQL = `
  WITH me AS (
    SELECT COALESCE(org_unit_id, -1) AS org_unit_id
      FROM app_user
     WHERE id = $1
  ),
  direct_units AS (
    SELECT org_unit_id AS id
      FROM me
    UNION
    SELECT child.id
      FROM org_unit child
      JOIN me ON child.parent_id = me.org_unit_id
  )
  SELECT DISTINCT u.id
    FROM app_user u
    JOIN direct_units du ON u.org_unit_id = du.id
`;

const TEAM_USER_IDS_SQL = `
  WITH RECURSIVE unit_tree AS (
    SELECT me.org_unit_id AS id
      FROM app_user me
     WHERE me.id = $1
       AND me.org_unit_id IS NOT NULL
    UNION ALL
    SELECT child.id
      FROM org_unit child
      JOIN unit_tree parent ON child.parent_id = parent.id
  )
  SELECT DISTINCT u.id
    FROM app_user u
    JOIN unit_tree t ON u.org_unit_id = t.id
`;

const ROLE_CODES_SQL = `
  SELECT r.code
    FROM role r
    JOIN user_role ur ON ur.role_id = r.id
   WHERE ur.user_id = $1
`;

const SELECT_OWNER_OPTIONS_SELF_SQL = `
  SELECT u.id,
         u.display_name,
         ou.name AS org_unit_name,
         COALESCE(array_agg(r.code ORDER BY r.code) FILTER (WHERE r.code IS NOT NULL), '{}') AS roles
    FROM app_user u
    LEFT JOIN org_unit ou ON ou.id = u.org_unit_id
    LEFT JOIN user_role ur ON ur.user_id = u.id
    LEFT JOIN role r ON r.id = ur.role_id
   WHERE u.status = 'active'
     AND u.id = $1
   GROUP BY u.id, u.display_name, ou.name
   ORDER BY u.display_name
`;

const SELECT_OWNER_OPTIONS_BY_IDS_SQL = `
  SELECT u.id,
         u.display_name,
         ou.name AS org_unit_name,
         COALESCE(array_agg(r.code ORDER BY r.code) FILTER (WHERE r.code IS NOT NULL), '{}') AS roles
    FROM app_user u
    LEFT JOIN org_unit ou ON ou.id = u.org_unit_id
    LEFT JOIN user_role ur ON ur.user_id = u.id
    LEFT JOIN role r ON r.id = ur.role_id
   WHERE u.status = 'active'
     AND u.id = ANY($1::bigint[])
   GROUP BY u.id, u.display_name, ou.name
   ORDER BY u.display_name
`;

const SELECT_ACTIVE_OWNER_OPTIONS_SQL = `
  SELECT u.id,
         u.display_name,
         ou.name AS org_unit_name,
         COALESCE(array_agg(r.code ORDER BY r.code) FILTER (WHERE r.code IS NOT NULL), '{}') AS roles
    FROM app_user u
    LEFT JOIN org_unit ou ON ou.id = u.org_unit_id
    LEFT JOIN user_role ur ON ur.user_id = u.id
    LEFT JOIN role r ON r.id = ur.role_id
   WHERE u.status = 'active'
   GROUP BY u.id, u.display_name, ou.name
   ORDER BY u.display_name
`;

const SELECT_MONTH_ALLOCS_SQL = `
  SELECT month, plan_days, prepaid_points, settled
    FROM task_month_alloc
   WHERE task_id = $1
   ORDER BY month
`;

const DELETE_MONTH_ALLOCS_SQL = `
  DELETE FROM task_month_alloc
   WHERE task_id = $1
`;

const INSERT_MONTH_ALLOCS_SQL = `
  INSERT INTO task_month_alloc (task_id, month, plan_days, prepaid_points, settled)
  SELECT $1,
         input.month,
         input.plan_days,
         input.prepaid_points,
         false
    FROM unnest($2::text[], $3::numeric[], $4::numeric[])
      AS input(month, plan_days, prepaid_points)
`;

const SELECT_PROJECT_LINK_ROW_SQL = `
  SELECT p.id,
         p.status,
         p.pm_id,
         p.deleted_at,
         pm.member_role
    FROM project p
    LEFT JOIN project_member pm
      ON pm.project_id = p.id
     AND pm.user_id = $2
   WHERE p.id = $1
   LIMIT 1
`;

const COUNT_PROJECT_NON_CANCELLED_TASKS_SQL = `
  SELECT count(*)::int AS count
    FROM task
   WHERE project_id = $1
     AND status <> 'cancelled'
`;

function taskSelectSql(
  scope: ReturnType<typeof buildScopeClause>,
  forUpdate: boolean,
): string {
  return `SELECT ${TASK_COLUMNS}
    FROM task
   WHERE id = $1
     AND (${scope.sql})${forUpdate ? '\n   FOR UPDATE' : ''}`;
}

@Injectable()
export class TasksCrudRepository {
  async findWorkType(
    q: Queryable,
    workTypeCode: string,
  ): Promise<WorkTypeTaskRecord | null> {
    const result = await q.query<WorkTypeTaskRecord>(SELECT_WORK_TYPE_SQL, [
      workTypeCode,
    ]);
    return result.rows[0] ?? null;
  }

  async findDefaultDodTemplate(
    q: Queryable,
    workTypeCode: string,
  ): Promise<DodTemplateRecord | null> {
    const result = await q.query<DodTemplateRecord>(SELECT_DEFAULT_DOD_SQL, [
      workTypeCode,
    ]);
    return result.rows[0] ?? null;
  }

  async findPeriodIdByMonth(q: Queryable, month: string): Promise<number | null> {
    const result = await q.query<{ id: number }>(SELECT_PERIOD_ID_SQL, [month]);
    return result.rows[0]?.id ?? null;
  }

  async nextTaskNo(q: Queryable, category: string): Promise<number> {
    await q.query('SELECT pg_advisory_xact_lock(hashtext($1))', [category]);
    const result = await q.query<{ next: number }>(
      `SELECT count(*)::int + 1 AS next
         FROM task
        WHERE category = $1`,
      [category],
    );
    return result.rows[0]?.next ?? 1;
  }

  async createTask(q: Queryable, input: TaskCreateInput): Promise<TaskRecord> {
    const result = await q.query<TaskRecord>(INSERT_TASK_SQL, [
      input.task_no,
      input.title,
      input.owner_id,
      input.project_id ?? null,
      input.category,
      input.work_type_code,
      JSON.stringify(input.work_type_snapshot),
      input.fixed_points,
      input.priority,
      input.status,
      input.start_date,
      input.due_date,
      input.plan_days,
      input.progress,
      JSON.stringify(input.dod_snapshot),
      input.is_cross_month,
      input.is_sampled,
      input.source_type ?? null,
      input.source_id ?? null,
      input.created_by,
      input.period_id,
    ]);
    const row = result.rows[0];
    if (!row) {
      throw new Error('创建任务失败');
    }
    return row;
  }

  async findTaskByIdVisible(
    q: Queryable,
    id: number,
    scopeCtx: ScopeContext,
  ): Promise<TaskRecord | null> {
    const scope = buildScopeClause(scopeCtx, TASK_SCOPE_COLUMNS, 2);
    const result = await q.query<TaskRecord>(taskSelectSql(scope, false), [
      id,
      ...scope.params,
    ]);
    return result.rows[0] ?? null;
  }

  async findTaskByIdVisibleForUpdate(
    q: Queryable,
    id: number,
    scopeCtx: ScopeContext,
  ): Promise<TaskRecord | null> {
    const scope = buildScopeClause(scopeCtx, TASK_SCOPE_COLUMNS, 2);
    const result = await q.query<TaskRecord>(taskSelectSql(scope, true), [
      id,
      ...scope.params,
    ]);
    return result.rows[0] ?? null;
  }

  async updateTask(
    q: Queryable,
    id: number,
    updates: TaskUpdateInput,
    now: Date,
  ): Promise<TaskRecord> {
    const sets: string[] = [];
    const params: unknown[] = [id];

    const pushSet = (column: string, value: unknown): void => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (updates.title !== undefined) {
      pushSet('title', updates.title);
    }
    if (updates.priority !== undefined) {
      pushSet('priority', updates.priority);
    }
    if (updates.progress !== undefined) {
      pushSet('progress', updates.progress);
    }
    if (updates.project_id !== undefined) {
      pushSet('project_id', updates.project_id);
    }
    if (updates.start_date !== undefined) {
      pushSet('start_date', updates.start_date);
    }
    if (updates.due_date !== undefined) {
      pushSet('due_date', updates.due_date);
    }
    if (updates.plan_days !== undefined) {
      pushSet('plan_days', updates.plan_days);
    }
    if (updates.is_cross_month !== undefined) {
      pushSet('is_cross_month', updates.is_cross_month);
    }
    if (updates.period_id !== undefined) {
      pushSet('period_id', updates.period_id);
    }
    if (updates.dod_snapshot !== undefined) {
      params.push(JSON.stringify(updates.dod_snapshot));
      sets.push(`dod_snapshot = $${params.length}::jsonb`);
    }

    params.push(now);
    sets.push(`updated_at = $${params.length}`);

    const sql = `UPDATE task
       SET ${sets.join(',\n           ')}
     WHERE id = $1
     RETURNING ${TASK_COLUMNS}`;

    const result = await q.query<TaskRecord>(sql, params);
    const row = result.rows[0];
    if (!row) {
      throw new Error('更新任务失败');
    }
    return row;
  }

  async listMonthAllocs(
    q: Queryable,
    taskId: number,
  ): Promise<TaskMonthAllocRecord[]> {
    const result = await q.query<TaskMonthAllocRecord>(SELECT_MONTH_ALLOCS_SQL, [
      taskId,
    ]);
    return result.rows;
  }

  async deleteMonthAllocs(q: Queryable, taskId: number): Promise<void> {
    await q.query(DELETE_MONTH_ALLOCS_SQL, [taskId]);
  }

  async insertMonthAllocs(
    q: Queryable,
    taskId: number,
    allocs: TaskMonthAllocInput[],
  ): Promise<void> {
    await q.query(INSERT_MONTH_ALLOCS_SQL, [
      taskId,
      allocs.map((item) => item.month),
      allocs.map((item) => item.plan_days),
      allocs.map((item) => item.prepaid_points),
    ]);
  }

  async listDirectGroupUserIds(q: Queryable, userId: number): Promise<number[]> {
    const result = await q.query<{ id: number }>(DIRECT_GROUP_USER_IDS_SQL, [
      userId,
    ]);
    return result.rows.map((row) => row.id);
  }

  async listTeamUserIds(q: Queryable, userId: number): Promise<number[]> {
    const result = await q.query<{ id: number }>(TEAM_USER_IDS_SQL, [userId]);
    return result.rows.map((row) => row.id);
  }

  async findRoleCodesByUser(q: Queryable, userId: number): Promise<string[]> {
    const result = await q.query<{ code: string }>(ROLE_CODES_SQL, [userId]);
    return result.rows.map((row) => row.code);
  }

  async findOwnerOptionsSelf(
    q: Queryable,
    userId: number,
  ): Promise<OwnerOptionRow[]> {
    const result = await q.query<OwnerOptionRow>(SELECT_OWNER_OPTIONS_SELF_SQL, [
      userId,
    ]);
    return result.rows;
  }

  async findOwnerOptionsByIds(
    q: Queryable,
    userIds: number[],
  ): Promise<OwnerOptionRow[]> {
    const result = await q.query<OwnerOptionRow>(
      SELECT_OWNER_OPTIONS_BY_IDS_SQL,
      [userIds],
    );
    return result.rows;
  }

  async findActiveOwnerOptions(q: Queryable): Promise<OwnerOptionRow[]> {
    const result = await q.query<OwnerOptionRow>(SELECT_ACTIVE_OWNER_OPTIONS_SQL);
    return result.rows;
  }

  async findProjectLinkRow(
    q: Queryable,
    projectId: number,
    ownerId: number,
  ): Promise<ProjectLinkRow | null> {
    const result = await q.query<ProjectLinkRow>(SELECT_PROJECT_LINK_ROW_SQL, [
      projectId,
      ownerId,
    ]);
    return result.rows[0] ?? null;
  }

  async countProjectNonCancelledTasks(
    q: Queryable,
    projectId: number,
  ): Promise<number> {
    const result = await q.query<{ count: number }>(
      COUNT_PROJECT_NON_CANCELLED_TASKS_SQL,
      [projectId],
    );
    return result.rows[0]?.count ?? 0;
  }
}

```

### apps/api/src/modules/tasks/crud/tasks-crud.module.ts
```
import { Module } from '@nestjs/common';

import { Clock, clock } from '../../../common/clock';
import { DbModule } from '../../../db/db.module';
import { AuditModule } from '../../audit/audit.module';
import { RbacModule } from '../../rbac/rbac.module';
import { TasksCrudController } from './tasks-crud.controller';
import { TasksCrudRepository } from './tasks-crud.repository';
import { TasksCrudService } from './tasks-crud.service';

@Module({
  imports: [DbModule, RbacModule, AuditModule],
  controllers: [TasksCrudController],
  providers: [
    TasksCrudService,
    TasksCrudRepository,
    { provide: Clock, useValue: clock },
  ],
  exports: [TasksCrudService, TasksCrudRepository],
})
export class TasksCrudModule {}

```

### packages/shared/src/index.ts
```
export const SHARED_VERSION = '0.0.0';

export * from './errors.js';
export * from './enums.js';
export { DEFAULT_ROLE_PERMISSIONS, DEFAULT_ROLE_DATA_SCOPES } from './role-default-permissions.js';
export * from './engine/kpi.js';
export * from './engine/plan-validation.js';
export { resolveEffectivePermissions } from './permissions/resolve.js';
export type {
  PermissionCode,
  RoleLike,
  UserRoleLike,
  PermissionOverride,
  ScopeOverride,
  PermissionContext,
  ResolvedPermissions,
} from './permissions/types.js';
export * from './engine/acceptance.js';
export * from './engine/capacity.js';
export * from './engine/cross-month.js';
export { validateCycleChangeRequest, validateDirectAdjust } from './engine/cycle-change.js';
export type {
  CycleChangeRequest,
  CycleChangeDecision,
  DirectAdjustRequest,
  DirectAdjustDecision,
} from './engine/cycle-change.js';
export * from './engine/insert-buffer.js';
export * from './engine/points.js';
export * from './engine/suggestions.js';
export { computeRealtimeLayers } from './engine/realtime.js';
export type {
  RealtimeCategory,
  RealtimeStatus,
  RealtimeTaskInput,
  RealtimeInput,
  RealtimeLayers,
  TaskLayerShare,
} from './engine/realtime.js';
export { isWorkday, addWorkdays } from './calendar/index.js';

```

### apps/api/src/app.module.ts
```
import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { AuthGuard } from './common/guards/auth.guard';

import { AuthModule } from './modules/auth/auth.module';
import { AcceptanceModule } from './modules/acceptance/acceptance.module';
import { AppealsModule } from './modules/appeals/appeals.module';
import { BossModule } from './jobs/boss.module';
import { CalendarModule } from './modules/calendar/calendar.module';
import { CycleChangeModule } from './modules/cycle-change/cycle-change.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { DbModule } from './db/db.module';
import { EvidenceModule } from './modules/evidence/evidence.module';
import { FilesModule } from './modules/files/files.module';
import { HealthModule } from './health/health.module';
import { InitModule } from './modules/init/init.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { ParamsModule } from './modules/params/params.module';
import { PeriodModule } from './modules/period/period.module';
import { PlansModule } from './modules/plans/plans.module';
import { PointsModule } from './modules/points/points.module';
import { ProfileModule } from './modules/profile/profile.module';
import { ProjectsModule } from './modules/projects/projects.module';
import { RbacModule } from './modules/rbac/rbac.module';
import { RolesModule } from './modules/roles/roles.module';
import { SettlementModule } from './modules/settlement/settlement.module';
import { SupportModule } from './modules/support/core/support.module';
import { ContentCoreModule } from './modules/content/core/content-core.module';
import { ContentFlowModule } from './modules/content/flow/content-flow.module';
import { SuggestionsModule } from './modules/suggestions/suggestions.module';
import { ProvidersModule } from './modules/ai/providers/providers.module';
import { AiSettingsModule } from './modules/ai/settings/ai-settings.module';
import { AiRuntimeModule } from './modules/ai/runtime/ai-runtime.module';
import { TasksCrudModule } from './modules/tasks/crud/tasks-crud.module';
import { TasksFlowModule } from './modules/tasks/flow/tasks-flow.module';
import { UsersModule } from './modules/users/users.module';
import { WorkTypesModule } from './modules/work-types/work-types.module';

@Module({
  imports: [
    DbModule,
    EvidenceModule,
    FilesModule,
    HealthModule,
    AuthModule,
    AcceptanceModule,
    AppealsModule,
    BossModule,
    CalendarModule,
    CycleChangeModule,
    DashboardModule,
    InitModule,
    RbacModule,
    RolesModule,
    SettlementModule,
    SupportModule,
    ContentFlowModule,
    ContentCoreModule,
    SuggestionsModule,
    ProvidersModule,
    AiSettingsModule,
    AiRuntimeModule,
    TasksFlowModule,
    TasksCrudModule,
    UsersModule,
    ParamsModule,
    PeriodModule,
    PlansModule,
    PointsModule,
    ProfileModule,
    ProjectsModule,
    WorkTypesModule,
    NotificationsModule,
  ],
  // 全局默认拒绝：未标注 @Public 或 @RequirePerm 的路由一律 403
  providers: [{ provide: APP_GUARD, useClass: AuthGuard }],
})
export class AppModule {}

```

### docs/specs/PRJ-04A.md
```
# PRJ-04A 任务挂项目校验（tasks 模块）开发规格

## 1 目标与范围

本任务只做一件事：在 tasks 模块的创建和更新任务流程中，增加「任务挂项目」的业务校验。

**触发条件**：`POST /tasks` 与 `PATCH /tasks/:id` 中 `project_id` 为数字时。

**PATCH 的校验时机**：
- `project_id` 发生变化（包括从 null 变成数字、从数字变成另一个数字）→ 完整校验。
- 任务原本已挂项目（`existing.project_id` 非空）且本次修改其他字段（`project_id` 未传或传的值与原来相同）→ 校验项目状态（只做第 2 步的 paused 检查）。
- 任务原本没挂项目且本次 `project_id` 未传 → 不校验。

**不在本任务内**：projects 模块的任何改动；前端页面；DTO 改动；controller 改动。

**权限口径（不得改）**：
- 原有的数据范围校验（`assertCanSetOwner`）、类别权限校验（`assertRoleCanCreateCategory`）仍然执行。
- 项目校验放在原有校验**之后**。
- 错误码只用 `packages/shared/src/errors.ts` 已有的：`VALIDATION_FAILED` 400、`PERM_FORBIDDEN` 403、`RULE_TASK_STATE_INVALID` 422。

## 2 要改/新建的文件清单

| 文件 | 操作 | 说明 |
|---|---|---|
| `apps/api/src/modules/tasks/crud/tasks-crud.service.ts` | 修改 | 在 `create` 和 `update` 中插入项目校验调用；新增私有方法 `assertProjectLinkValid` |
| `apps/api/src/modules/tasks/crud/tasks-crud.repository.ts` | 修改 | 新增项目校验相关的查询方法 |
| `apps/api/test/tasks-project-link.spec.ts` | 新建 | 集成测试，`describe('task project link')` |

**明确不准动的文件**：
- `apps/api/src/modules/tasks/crud/tasks-crud.dto.ts`（CreateTaskDto/UpdateTaskDto 已有 `project_id: number|null|undefined`，不改）
- `apps/api/src/modules/tasks/crud/tasks-crud.controller.ts`
- `apps/api/src/modules/tasks/crud/tasks-crud.module.ts`
- `apps/api/src/modules/projects/` 下所有文件
- `apps/api/migrations/` 下所有文件
- `packages/shared/src/errors.ts`
- `apps/api/src/modules/rbac/permission.service.ts`
- `apps/api/src/common/guards/auth.guard.ts`
- `apps/api/src/common/decorators/require-perm.decorator.ts`
- `apps/api/src/common/pipes/zod-validation.pipe.ts`
- `apps/api/src/db/db.service.ts`、`apps/api/src/db/types.ts`
- `apps/api/test/helpers/` 下所有文件
- `apps/api/test/tasks-crud.spec.ts`（已有测试，不得修改）

## 3 现有代码原文摘录

### 3.1 task 表结构（迁移 0005，原文）

出处：`apps/api/migrations/0005_plan_task.sql`

```sql
create table task (
  id bigint generated always as identity primary key,
  task_no varchar(32) not null unique,
  title text not null,
  owner_id bigint not null references app_user(id) on delete restrict,
  project_id bigint,
  category text not null check (category in ('A', 'B', 'C', 'D', 'W4')),
  work_type_code text not null,
  work_type_snapshot jsonb not null,
  fixed_points numeric(8,2) not null check (fixed_points >= 0),
  priority text not null check (priority in ('P0', 'P1', 'P2', 'P3')),
  status text not null check (status in ('draft', 'todo', 'active', 'blocked', 'pending', 'accepted', 'rejected', 'cancelled', 'closed')),
  start_date date not null,
  due_date date not null,
  plan_days numeric(8,2) not null check (plan_days >= 0 and plan_days = round(plan_days * 2) / 2),
  progress integer not null default 0 check (progress between 0 and 100),
  dod_snapshot jsonb not null,
  is_cross_month boolean not null default false,
  is_sampled boolean not null default false,
  source_type text,
  source_id bigint,
  created_by bigint not null references app_user(id) on delete restrict,
  period_id bigint not null references period(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
```

### 3.2 project 表结构（迁移 0021，原文）

出处：`apps/api/migrations/0021_project.sql`

```sql
create table project (
  id bigint generated always as identity primary key,
  code varchar(32) not null unique,
  name text not null check (char_length(btrim(name)) between 1 and 100),
  description text not null default '',
  difficulty text not null default 'M' check (difficulty in ('S','M','L','XL')),
  priority text not null default 'P2' check (priority in ('P0','P1','P2','P3')),
  status text not null default 'active' check (status in ('active','paused','completed','cancelled')),
  pm_id bigint not null references app_user(id) on delete restrict,
  deliverables jsonb not null default '[]'::jsonb check (jsonb_typeof(deliverables) = 'array'),
  paused_at timestamptz,
  created_by bigint not null references app_user(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table project_member (
  project_id bigint not null references project(id) on delete restrict,
  user_id bigint not null references app_user(id) on delete restrict,
  member_role text not null default 'member' check (member_role in ('member','observer')),
  joined_at timestamptz not null default now(),
  primary key (project_id, user_id)
);
```

### 3.3 TasksCrudService.create 现有签名与流程（原文）

出处：`apps/api/src/modules/tasks/crud/tasks-crud.service.ts`

```typescript
async create(dto: CreateTaskDto, actor: Actor): Promise<TaskDetail> {
  const scopeCtx = await this.resolveScopeFromContext(actor.id);
  this.assertCanSetOwner(scopeCtx, dto.owner_id);

  await this.assertRoleCanCreateCategory(actor.id, dto.category, this.db);

  const workType = await this.repository.findWorkType(
    this.db,
    dto.work_type_code,
  );
  if (!workType) {
    throw new AppError('NOT_FOUND', '工作类型不存在或已停用');
  }

  const periodId = await this.repository.findPeriodIdByMonth(
    this.db,
    dto.start_date.slice(0, 7),
  );
  if (!periodId) {
    throw new AppError('VALIDATION_FAILED', '任务开始月份尚未创建周期');
  }

  const dodSnapshot = await this.resolveDodSnapshot(
    this.db,
    dto.category,
    dto.work_type_code,
    dto.dod,
  );

  const workTypeSnapshot: WorkTypeTaskRecord = {
    code: workType.code,
    category: workType.category,
    name: workType.name,
    fixed_points: workType.fixed_points,
    default_days: workType.default_days,
    accept_mode: workType.accept_mode,
  };

  let monthAllocs: TaskMonthAllocInput[] = [];
  if (dto.is_cross_month) {
    // ... 跨月校验与预分计算
  }

  const input: TaskCreateInput = {
    task_no: '',
    title: dto.title,
    owner_id: dto.owner_id,
    project_id: dto.project_id ?? null,
    category: dto.category,
    work_type_code: dto.work_type_code,
    work_type_snapshot: workTypeSnapshot,
    fixed_points: workType.fixed_points,
    priority: dto.priority,
    status: 'draft',
    start_date: dto.start_date,
    due_date: dto.due_date,
    plan_days: dto.plan_days,
    progress: 0,
    dod_snapshot: dodSnapshot,
    is_cross_month: dto.is_cross_month,
    is_sampled: false,
    source_type: null,
    source_id: null,
    created_by: actor.id,
    period_id: periodId,
  };

  return this.insertWithRetry(input, monthAllocs, actor);
}
```

### 3.4 TasksCrudService.update 现有签名与流程（原文）

出处：`apps/api/src/modules/tasks/crud/tasks-crud.service.ts`

```typescript
async update(
  id: number,
  dto: UpdateTaskDto,
  actor: Actor,
): Promise<TaskDetail> {
  return this.db.tx(async (q) => {
    const scopeCtx = await this.resolveScopeFromContext(actor.id, q);
    const existing = await this.repository.findTaskByIdVisibleForUpdate(
      q,
      id,
      scopeCtx,
    );
    if (!existing) {
      throw new AppError('NOT_FOUND', '任务不存在或无权访问');
    }

    if (dto.owner_id !== undefined) {
      throw new AppError('RULE_TASK_STATE_INVALID', '任务负责人不可修改');
    }

    this.assertLockedFields(existing, dto);

    const newStartDate = dto.start_date ?? existing.start_date;
    const newDueDate = dto.due_date ?? existing.due_date;
    if (newStartDate > newDueDate) {
      throw new AppError('VALIDATION_FAILED', '开始日期不能晚于截止日期');
    }

    let periodId = existing.period_id;
    if (dto.start_date !== undefined) {
      const found = await this.repository.findPeriodIdByMonth(
        q,
        dto.start_date.slice(0, 7),
      );
      if (!found) {
        throw new AppError('VALIDATION_FAILED', '任务开始月份尚未创建周期');
      }
      periodId = found;
    }

    // ... 跨月校验、dod 解析、updates 组装

    const updated = await this.repository.updateTask(
      q,
      id,
      updates,
      this.clock.now(),
    );

    // ... month_allocs 处理、审计、返回
  });
}
```

### 3.5 TasksCrudService 现有 import 列表（原文）

出处：`apps/api/src/modules/tasks/crud/tasks-crud.service.ts`

```typescript
import { Injectable } from '@nestjs/common';
import { prepayPlan, round1 } from '@rdw/shared';

import { AppError } from '../../../common/errors/app-error';
import { Clock } from '../../../common/clock';
import { DbService } from '../../../db/db.service';
import type { Queryable } from '../../../db/types';
import { AuditService } from '../../audit/audit.service';
import { PermissionService } from '../../rbac/permission.service';
import type { Scope, ScopeContext } from '../../rbac/scope';
import {
  TasksCrudRepository,
  type OwnerOptionRow,
  type TaskCreateInput,
  type TaskMonthAllocInput,
  type TaskMonthAllocRecord,
  type TaskRecord,
  type TaskUpdateInput,
  type WorkTypeTaskRecord,
} from './tasks-crud.repository';
import type { CreateTaskDto, UpdateTaskDto } from './tasks-crud.dto';
```

### 3.6 TasksCrudRepository 现有 import 列表与类签名（原文）

出处：`apps/api/src/modules/tasks/crud/tasks-crud.repository.ts`

```typescript
import { Injectable } from '@nestjs/common';

import type { Queryable } from '../../../db/types';
import {
  buildScopeClause,
  type ScopeColumns,
  type ScopeContext,
} from '../../rbac/scope';

// ... 接口定义 ...

@Injectable()
export class TasksCrudRepository {
  async findWorkType(
    q: Queryable,
    workTypeCode: string,
  ): Promise<WorkTypeTaskRecord | null> {
    // ...
  }

  async findDefaultDodTemplate(
    q: Queryable,
    workTypeCode: string,
  ): Promise<DodTemplateRecord | null> {
    // ...
  }

  async findPeriodIdByMonth(q: Queryable, month: string): Promise<number | null> {
    // ...
  }

  async nextTaskNo(q: Queryable, category: string): Promise<number> {
    // ...
  }

  async createTask(q: Queryable, input: TaskCreateInput): Promise<TaskRecord> {
    // ...
  }

  async findTaskByIdVisible(
    q: Queryable,
    id: number,
    scopeCtx: ScopeContext,
  ): Promise<TaskRecord | null> {
    // ...
  }

  async findTaskByIdVisibleForUpdate(
    q: Queryable,
    id: number,
    scopeCtx: ScopeContext,
  ): Promise<TaskRecord | null> {
    // ...
  }

  async updateTask(
    q: Queryable,
    id: number,
    updates: TaskUpdateInput,
    now: Date,
  ): Promise<TaskRecord> {
    // ...
  }

  async listMonthAllocs(
    q: Queryable,
    taskId: number,
  ): Promise<TaskMonthAllocRecord[]> {
    // ...
  }

  async deleteMonthAllocs(q: Queryable, taskId: number): Promise<void> {
    // ...
  }

  async insertMonthAllocs(
    q: Queryable,
    taskId: number,
    allocs: TaskMonthAllocInput[],
  ): Promise<void> {
    // ...
  }

  async listDirectGroupUserIds(q: Queryable, userId: number): Promise<number[]> {
    // ...
  }

  async listTeamUserIds(q: Queryable, userId: number): Promise<number[]> {
    // ...
  }

  async findRoleCodesByUser(q: Queryable, userId: number): Promise<string[]> {
    // ...
  }

  async findOwnerOptionsSelf(
    q: Queryable,
    userId: number,
  ): Promise<OwnerOptionRow[]> {
    // ...
  }

  async findOwnerOptionsByIds(
    q: Queryable,
    userIds: number[],
  ): Promise<OwnerOptionRow[]> {
    // ...
  }

  async findActiveOwnerOptions(q: Queryable): Promise<OwnerOptionRow[]> {
    // ...
  }
}
```

### 3.7 PermissionService.getCurrentUserContext 签名（原文）

出处：`apps/api/src/modules/rbac/permission.service.ts`

```typescript
async getCurrentUserContext(
  userId: number,
): Promise<{ userId: number; permissions: string[]; scopes: string[] }> {
  const effective = await this.getEffectivePermissions(userId);
  return {
    userId,
    permissions: effective.permissions,
    scopes: effective.scopes,
  };
}
```

### 3.8 AppError（原文）

出处：`apps/api/src/common/errors/app-error.ts`

```typescript
export class AppError extends Error {
  readonly code: ErrorCode;
  readonly details?: unknown;
  readonly httpStatus?: number;

  constructor(
    code: ErrorCode,
    message?: string,
    details?: unknown,
    httpStatus?: number,
  ) {
    super(message ?? ERROR_MESSAGES_ZH[code]);
    this.name = 'AppError';
    this.code = code;
    this.details = details;
    this.httpStatus = httpStatus;
  }
}
```

### 3.9 错误码与 HTTP 状态（原文，只允许用这些）

出处：`packages/shared/src/errors.ts`

| 错误码 | HTTP 状态 | 中文文案 |
|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 |
| `RULE_TASK_STATE_INVALID` | 422 | 任务当前状态不允许该操作 |

### 3.10 测试写法参考（原文）

出处：`apps/api/test/tasks-crud.spec.ts`

```typescript
import '@fastify/jwt';

import { randomBytes } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { Test } from '@nestjs/testing';
import {
  FastifyAdapter,
  type NestFastifyApplication,
} from '@nestjs/platform-fastify';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { AppModule } from '../src/app.module';
import { HttpExceptionFilter } from '../src/common/filters/http-exception.filter';
import { TasksCrudModule } from '../src/modules/tasks/crud/tasks-crud.module';
import {
  createTestDatabase,
  resetDb,
  type TestDatabase,
} from './helpers/test-db';

interface TestUser {
  id: number;
  username: string;
}

// ... 环境变量快照、beforeAll/afterAll/beforeEach ...

function cookieFor(user: TestUser): string {
  const token = fastify.jwt.sign({
    sub: user.id,
    username: user.username,
    tv: 1,
  });
  return `rdw_session=${token}`;
}

function authHeaders(user: TestUser): Record<string, string> {
  return {
    cookie: cookieFor(user),
    'content-type': 'application/json',
    'x-requested-with': 'rdw',
  };
}

async function ensurePermission(
  pool: TestDatabase['pool'],
  code: string,
): Promise<void> {
  await pool.query(
    'INSERT INTO permission (code) VALUES ($1) ON CONFLICT (code) DO NOTHING',
    [code],
  );
}

async function ensureRole(
  pool: TestDatabase['pool'],
  code: string,
  dataScope = 'all',
): Promise<void> {
  await pool.query(
    `INSERT INTO role (code, name, data_scope)
     VALUES ($1, $1, $2)
     ON CONFLICT (code) DO NOTHING`,
    [code, dataScope],
  );
}

async function grantRolePermission(
  pool: TestDatabase['pool'],
  roleCode: string,
  permissionCode: string,
): Promise<void> {
  await pool.query(
    `INSERT INTO role_permission (role_id, permission_id)
     SELECT r.id, p.id
       FROM role r
       JOIN permission p ON p.code = $2
      WHERE r.code = $1
     ON CONFLICT DO NOTHING`,
    [roleCode, permissionCode],
  );
}

async function insertUser(
  pool: TestDatabase['pool'],
  username: string,
): Promise<TestUser> {
  const result = await pool.query<{ id: number }>(
    `INSERT INTO app_user (username, display_name, password_hash, token_version)
     VALUES ($1, $1, $2, 1)
     RETURNING id`,
    [username, 'unused-hash'],
  );
  const row = result.rows[0];
  if (!row) {
    throw new Error('插入测试用户失败');
  }
  return { id: row.id, username };
}

async function assignRole(
  pool: TestDatabase['pool'],
  userId: number,
  roleCode: string,
): Promise<void> {
  await pool.query(
    `INSERT INTO user_role (user_id, role_id, is_primary)
     SELECT $1, id, true
       FROM role
      WHERE code = $2
     ON CONFLICT DO NOTHING`,
    [userId, roleCode],
  );
}

async function insertPeriod(
  pool: TestDatabase['pool'],
  month: string,
): Promise<number> {
  const result = await pool.query<{ id: number }>(
    `INSERT INTO period (month, status)
     VALUES ($1, 'active')
     RETURNING id`,
    [month],
  );
  const row = result.rows[0];
  if (!row) {
    throw new Error('插入测试期间失败');
  }
  return row.id;
}

async function insertWorkType(
  pool: TestDatabase['pool'],
  code: string,
  options: {
    category?: string;
    fixed_points?: number;
    default_days?: number;
    accept_mode?: 'full' | 'sample';
  } = {},
): Promise<WorkTypeRow> {
  // ...
}

function taskPayload(overrides: Partial<TaskPayload> = {}): TaskPayload {
  return {
    title: `任务-${randomBytes(4).toString('hex')}`,
    category: 'A',
    work_type_code: 'WT_TEST',
    priority: 'P1',
    owner_id: 0,
    start_date: '2099-01-01',
    due_date: '2099-01-10',
    plan_days: 5,
    dod: [{ name: '交付', criteria: '测试通过', evidence: '测试报告' }],
    ...overrides,
  };
}

async function postTask(
  user: TestUser,
  payload: TaskPayload,
): Promise<Awaited<ReturnType<typeof app.inject>>> {
  return app.inject({
    method: 'POST',
    url: '/api/tasks',
    headers: authHeaders(user),
    payload: JSON.stringify(payload),
  });
}

async function patchTask(
  user: TestUser,
  id: number,
  payload: Record<string, unknown>,
): Promise<Awaited<ReturnType<typeof app.inject>>> {
  return app.inject({
    method: 'PATCH',
    url: `/api/tasks/${id}`,
    headers: authHeaders(user),
    payload: JSON.stringify(payload),
  });
}
```

## 4 接口定义

### 4.1 POST /tasks（新增项目校验）

- **路径**：`/api/tasks`
- **方法**：POST
- **权限装饰器**：controller 已有，本任务不改
- **请求体**：`CreateTaskDto` 已有 `project_id: number|null|undefined`，本任务不改 DTO
- **响应 201**：与现有行为一致，`project_id` 正确写入

**新增校验（在原有校验之后，`project_id` 为数字时）**：

按顺序检查，命中即返回错误：

| 顺序 | 检查项 | 错误码 | HTTP 状态 | 中文文案 |
|---|---|---|---|---|
| 1 | 项目不存在或已软删 | `VALIDATION_FAILED` | 400 | 所属项目不存在 |
| 2 | 项目 `status <> 'active'` | `RULE_TASK_STATE_INVALID` | 422 | 项目不是进行中，不能新增或修改项目任务 |
| 3 | 任务 `category <> 'A'` | `VALIDATION_FAILED` | 400 | 只有 A 类任务可以归属项目 |
| 4 | 负责人 `owner_id` 不是项目成员（member 或 pm） | `VALIDATION_FAILED` | 400 | 负责人必须是项目成员 |
| 5 | 操作人既不是负责人本人，也不能管理该项目 | `PERM_FORBIDDEN` | 403 | 没有权限给这个项目建任务 |
| 6 | 项目未取消任务数 >= 50 | `RULE_TASK_STATE_INVALID` | 422 | 项目任务已达 50 个上限 |

**请求示例（成功）**：

```json
{
  "title": "实现登录接口",
  "category": "A",
  "work_type_code": "WT_LOGIN",
  "priority": "P1",
  "owner_id": 11,
  "start_date": "2099-01-01",
  "due_date": "2099-01-10",
  "plan_days": 5,
  "dod": [{ "name": "交付", "criteria": "测试通过", "evidence": "测试报告" }],
  "project_id": 1
}
```

**响应 201**：

```json
{
  "id": 100,
  "task_no": "A-1",
  "title": "实现登录接口",
  "owner_id": 11,
  "project_id": 1,
  "category": "A",
  "work_type_code": "WT_LOGIN",
  "work_type_snapshot": {
    "code": "WT_LOGIN",
    "category": "A",
    "name": "WT_LOGIN",
    "fixed_points": 10,
    "default_days": 10,
    "accept_mode": "full"
  },
  "fixed_points": 10,
  "priority": "P1",
  "status": "draft",
  "start_date": "2099-01-01",
  "due_date": "2099-01-10",
  "plan_days": 5,
  "progress": 0,
  "dod_snapshot": [{ "name": "交付", "criteria": "测试通过", "evidence": "测试报告" }],
  "is_cross_month": false,
  "is_sampled": false,
  "source_type": null,
  "source_id": null,
  "created_by": 10,
  "period_id": 1,
  "created_at": "2099-01-01T00:00:00.000Z",
  "updated_at": "2099-01-01T00:00:00.000Z",
  "month_allocs": []
}
```

**错误响应示例**：

```json
{
  "code": "VALIDATION_FAILED",
  "message": "所属项目不存在"
}
```

```json
{
  "code": "RULE_TASK_STATE_INVALID",
  "message": "项目不是进行中，不能新增或修改项目任务"
}
```

```json
{
  "code": "VALIDATION_FAILED",
  "message": "只有 A 类任务可以归属项目"
}
```

```json
{
  "code": "VALIDATION_FAILED",
  "message": "负责人必须是项目成员"
}
```

```json
{
  "code": "PERM_FORBIDDEN",
  "message": "没有权限给这个项目建任务"
}
```

```json
{
  "code": "RULE_TASK_STATE_INVALID",
  "message": "项目任务已达 50 个上限"
}
```

### 4.2 PATCH /tasks/:id（新增项目校验）

- **路径**：`/api/tasks/:id`
- **方法**：PATCH
- **权限装饰器**：controller 已有，本任务不改
- **请求体**：`UpdateTaskDto` 已有 `project_id: number|null|undefined`，本任务不改 DTO
- **响应 200**：与现有行为一致

**校验时机**：

1. `dto.project_id` 为数字且与 `existing.project_id` 不同 → 完整校验（同 POST 的 6 步）。
2. `existing.project_id` 非空且 `dto.project_id` 未传或传的值与原来相同 → 只校验项目状态：
   - 项目不存在或已软删 → `VALIDATION_FAILED` 400「所属项目不存在」
   - 项目 `status = 'paused'` → `RULE_TASK_STATE_INVALID` 422「项目已暂停，项目任务只读」
   - 项目 `status` 为 `completed` 或 `cancelled` → `RULE_TASK_STATE_INVALID` 422「项目不是进行中，不能新增或修改项目任务」
   - 项目 `status = 'active'` → 通过，继续原有流程
3. `existing.project_id` 为空且 `dto.project_id` 未传 → 不校验。

**PATCH 请求示例（任务挂在 paused 项目后改标题）**：

```json
{
  "title": "新标题"
}
```

**响应 422**：

```json
{
  "code": "RULE_TASK_STATE_INVALID",
  "message": "项目已暂停，项目任务只读"
}
```

## 5 权限矩阵

| 角色 | 权限配置 | 数据范围 | 给自己建任务挂项目 | 给成员建任务挂项目 | 给非成员建任务挂项目 | 改挂到项目 | 任务挂在 paused 项目后改其他字段 |
|---|---|---|---|---|---|---|---|
| 销售 | 无 task 权限 | related | 403（原有校验拦截） | 403（原有校验拦截） | 403（原有校验拦截） | 403（原有校验拦截） | 403（原有校验拦截） |
| 工程师 eA（项目 PM） | task.create | self | 201（owner=自己，是 PM） | 403（数据范围 self 先拦） | 403（数据范围 self 先拦） | 201（owner=自己，是 PM） | 422「项目已暂停，项目任务只读」 |
| 工程师 eB（项目 member） | task.create | self | 201（owner=自己，是 member） | 403（数据范围 self 先拦） | 403（数据范围 self 先拦） | 201（owner=自己，是 member） | 422「项目已暂停，项目任务只读」 |
| 工程师 eC（项目 observer） | task.create | self | 400「负责人必须是项目成员」（observer 不算） | 403（数据范围 self 先拦） | 403（数据范围 self 先拦） | 400「负责人必须是项目成员」 | 422「项目已暂停，项目任务只读」 |
| 工程师 eD（非成员） | task.create | self | 400「负责人必须是项目成员」 | 403（数据范围 self 先拦） | 403（数据范围 self 先拦） | 400「负责人必须是项目成员」 | 422「项目已暂停，项目任务只读」 |
| 组长 | task.create | group | 201（owner=自己，是 member） | 201（owner=组内成员，是 member，操作人可管理项目） | 400「负责人必须是项目成员」 | 201 | 422「项目已暂停，项目任务只读」 |
| 经理 | task.create + project.edit | team | 201 | 201（owner=成员，操作人可管理项目） | 400「负责人必须是项目成员」 | 201 | 422「项目已暂停，项目任务只读」 |
| BOSS | `*` | all | 201 | 201（owner=成员，操作人可管理项目） | 400「负责人必须是项目成员」 | 201 | 422「项目已暂停，项目任务只读」 |
| 本项目 PM（产品经理） | task.create + project.edit | self | 201（owner=自己，是 PM） | 403（数据范围 self 先拦） | 403（数据范围 self 先拦） | 201 | 422「项目已暂停，项目任务只读」 |

**说明**：
- 「操作人可管理项目」= 有效权限含 `project.edit` 或 `'*'`，或操作人是该项目 `pm_id`。
- 数据范围校验（`assertCanSetOwner`）在项目校验之前执行，所以「给非成员建任务」在数据范围 self 时先被 403 拦截。
- 组长给组内成员建任务时，如果该成员是项目 member，且组长有 `project.edit` 权限（或组长就是 PM），则通过；否则 403「没有权限给这个项目建任务」。

## 6 业务规则与边界情况

### 6.1 项目校验触发条件

**POST**：
- `dto.project_id` 为数字 → 校验。
- `dto.project_id` 为 `null` 或 `undefined` → 不校验，保持现有行为。

**PATCH**：
- `dto.project_id` 为数字且 `dto.project_id !== existing.project_id` → 完整校验（6 步）。
- `existing.project_id` 非空且 `dto.project_id` 为 `undefined` 或 `dto.project_id === existing.project_id` → 只校验项目状态（paused 检查）。
- `existing.project_id` 为空且 `dto.project_id` 为 `undefined` → 不校验。
- `dto.project_id` 为 `null` 且 `existing.project_id` 非空 → 这是「取消挂项目」，不校验（允许解除挂载）。

**算例**：
- 任务 A 无项目，PATCH `{ title: 'x' }` → 不校验。
- 任务 A 无项目，PATCH `{ project_id: 1 }` → 完整校验。
- 任务 A 挂项目 1，PATCH `{ title: 'x' }` → 只校验项目状态。
- 任务 A 挂项目 1，PATCH `{ project_id: 1, title: 'x' }` → 只校验项目状态。
- 任务 A 挂项目 1，PATCH `{ project_id: 2 }` → 完整校验。
- 任务 A 挂项目 1，PATCH `{ project_id: null }` → 不校验，允许解除挂载。

### 6.2 校验顺序（完整校验）

按以下顺序检查，命中即返回错误：

1. 项目不存在或已软删（`deleted_at` 非空）→ `VALIDATION_FAILED` 400「所属项目不存在」
2. 项目 `status <> 'active'` → `RULE_TASK_STATE_INVALID` 422「项目不是进行中，不能新增或修改项目任务」
3. 任务 `category <> 'A'` → `VALIDATION_FAILED` 400「只有 A 类任务可以归属项目」
4. 负责人 `owner_id` 不是项目成员（`project_member` 中 `member_role='member'`，或 `project.pm_id`）→ `VALIDATION_FAILED` 400「负责人必须是项目成员」
5. 操作人既不是负责人本人，也不能管理该项目（有效权限含 `project.edit` 或 `'*'`，或是该项目 `pm_id`）→ `PERM_FORBIDDEN` 403「没有权限给这个项目建任务」
6. 项目 `status <> 'cancelled'` 的任务数 >= 50 → `RULE_TASK_STATE_INVALID` 422「项目任务已达 50 个上限」

**算例 1**：PM（id=10）给成员（id=11）建 A 类任务挂项目 1（active，PM=10，成员 11 是 member，任务数 0）
- 步骤 1：项目存在 → 通过
- 步骤 2：status=active → 通过
- 步骤 3：category=A → 通过
- 步骤 4：owner=11 是 member → 通过
- 步骤 5：操作人=10 是 PM → 通过
- 步骤 6：任务数 0 < 50 → 通过
- 结果：201

**算例 2**：普通成员（id=11）给别的成员（id=12）建 A 类任务挂项目 1（active，PM=10，成员 11、12 都是 member，操作人 11 无 project.edit）
- 步骤 1-4：通过
- 步骤 5：操作人 11 不是负责人 12，也不是 PM，无 project.edit → 403「没有权限给这个项目建任务」
- 结果：403

**算例 3**：普通成员（id=11）给自己建 A 类任务挂项目 1（active，PM=10，成员 11 是 member）
- 步骤 1-4：通过
- 步骤 5：操作人 11 是负责人本人 → 通过
- 步骤 6：通过
- 结果：201

**算例 4**：PM（id=10）给 observer（id=13）建 A 类任务挂项目 1
- 步骤 1-3：通过
- 步骤 4：owner=13 是 observer，不是 member，也不是 PM → 400「负责人必须是项目成员」
- 结果：400

**算例 5**：PM（id=10）给成员（id=11）建 B 类任务挂项目 1
- 步骤 1-2：通过
- 步骤 3：category=B → 400「只有 A 类任务可以归属项目」
- 结果：400

**算例 6**：项目 1 已有 50 个未取消任务，PM 再建一个
- 步骤 1-5：通过
- 步骤 6：任务数 50 >= 50 → 422「项目任务已达 50 个上限」
- 结果：422

### 6.3 PATCH 时项目状态校验（任务已挂项目）

任务原本已挂项目（`existing.project_id` 非空），本次修改其他字段时：

1. 项目不存在或已软删 → `VALIDATION_FAILED` 400「所属项目不存在」
2. 项目 `status = 'paused'` → `RULE_TASK_STATE_INVALID` 422「项目已暂停，项目任务只读」
3. 项目 `status = 'completed'` 或 `'cancelled'` → `RULE_TASK_STATE_INVALID` 422「项目不是进行中，不能新增或修改项目任务」
4. 项目 `status = 'active'` → 通过

**算例**：
- 任务挂项目 1（paused），PATCH `{ title: 'x' }` → 422「项目已暂停，项目任务只读」
- 任务挂项目 1（active），PATCH `{ title: 'x' }` → 200
- 任务挂项目 1（completed），PATCH `{ title: 'x' }` → 422「项目不是进行中，不能新增或修改项目任务」
- 任务挂项目 1（cancelled），PATCH `{ title: 'x' }` → 422「项目不是进行中，不能新增或修改项目任务」
- 任务挂项目 1（已软删），PATCH `{ title: 'x' }` → 400「所属项目不存在」

### 6.4 项目成员判定

负责人是项目成员 = 满足任一：
- `project.pm_id = owner_id`
- `project_member` 中存在 `(project_id, owner_id)` 且 `member_role = 'member'`

**observer 不算成员**。

**算例**：
- owner 是 PM → 是成员
- owner 是 member → 是成员
- owner 是 observer → 不是成员
- owner 不在 project_member 中 → 不是成员

### 6.5 操作人权限判定

操作人可以给项目建任务 = 满足任一：
- 操作人 = 负责人本人
- 操作人有效权限含 `project.edit`
- 操作人有效权限含 `'*'`
- 操作人 = `project.pm_id`

**算例**：
- PM 给成员建 → 通过（是 PM）
- 成员给自己建 → 通过（是负责人本人）
- 成员给别的成员建（无 project.edit）→ 403
- 经理（有 project.edit）给成员建 → 通过
- BOSS（有 `'*'`）给成员建 → 通过

### 6.6 50 个上限

- 统计 `task.project_id = 该项目` 且 `task.status <> 'cancelled'` 的任务数。
- 任务数 >= 50 → 422「项目任务已达 50 个上限」。
- 任务数 < 50 → 通过。

**算例**：
- 项目有 49 个未取消任务 → 通过
- 项目有 50 个未取消任务 → 422
- 项目有 49 个未取消任务 + 1 个 cancelled 任务 → 通过（cancelled 不算）

### 6.7 事务

- POST：项目校验在 `insertWithRetry` 的 `db.tx` 事务内执行。
- PATCH：项目校验在 `update` 的 `db.tx` 事务内执行。
- 所有项目校验的 SQL 查询使用事务内的 `q`（Queryable），保证同一事务。

### 6.8 原有校验顺序

项目校验放在以下原有校验**之后**：
- `assertCanSetOwner`（数据范围）
- `assertRoleCanCreateCategory`（类别权限）
- `findWorkType`（工作类型存在）
- `findPeriodIdByMonth`（周期存在）
- `resolveDodSnapshot`（DoD）
- 跨月校验

**算例**：
- 工程师（self）给非自己建任务挂项目 → 先被 `assertCanSetOwner` 403 拦截，不会走到项目校验。
- 工程师建 B 类任务（无权限）→ 先被 `assertRoleCanCreateCategory` 403 拦截。
- 工程师建 A 类任务挂不存在的项目 → 走到项目校验，400「所属项目不存在」。

## 7 必须新增的测试用例清单

测试文件：`apps/api/test/tasks-project-link.spec.ts`

`describe('task project link')`，照 `tasks-crud.spec.ts` 建库建角色登录；项目与成员直接 SQL 插入。

### 7.1 测试角色与用户

- `pm`：权限 `task.create`、`project.edit`，数据范围 `self`，是项目 P1 的 PM
- `member`：权限 `task.create`，数据范围 `self`，是项目 P1 的 member
- `observer`：权限 `task.create`，数据范围 `self`，是项目 P1 的 observer
- `other_member`：权限 `task.create`，数据范围 `self`，是项目 P1 的 member（用于「普通成员给别的成员建」用例）
- `non_member`：权限 `task.create`，数据范围 `self`，不是项目 P1 的成员

### 7.2 前置数据（beforeEach 中 SQL 插入）

- 项目 P1：`pm_id = pm.id`，`status = 'active'`，`created_by = pm.id`
- 项目 P2：`pm_id = pm.id`，`status = 'paused'`，`created_by = pm.id`
- 项目 P3：`pm_id = pm.id`，`status = 'active'`，`deleted_at = now()`，`created_by = pm.id`（软删）
- 项目 P4：`pm_id = pm.id`，`status = 'active'`，`created_by = pm.id`（用于 50 上限）
- `project_member`：P1 下 member（member_role='member'）、observer（member_role='observer'）、other_member（member_role='member'）
- `period`：`2099-01`
- `work_type`：`WT_PROJECT_LINK`，category='A'，fixed_points=10，default_days=10，accept_mode='full'

### 7.3 用例清单

| # | describe/it 名称 | 前置数据 | 断言 |
|---|---|---|---|
| 1 | `PM 给成员建 A 类任务挂项目 → 201 且 project_id 正确` | pm 登录，P1 active，member 是 member | `res.statusCode === 201`，`res.json().project_id === P1.id` |
| 2 | `项目不存在 → 400` | pm 登录，project_id=99999 | `res.statusCode === 400`，`code === 'VALIDATION_FAILED'`，`message === '所属项目不存在'` |
| 3 | `paused 项目 → 422` | pm 登录，P2 paused | `res.statusCode === 422`，`code === 'RULE_TASK_STATE_INVALID'` |
| 4 | `B 类任务挂项目 → 400` | pm 登录，P1 active，category='B' | `res.statusCode === 400`，`code === 'VALIDATION_FAILED'`，`message === '只有 A 类任务可以归属项目'` |
| 5 | `负责人不是成员 → 400` | pm 登录，P1 active，owner=non_member | `res.statusCode === 400`，`code === 'VALIDATION_FAILED'`，`message === '负责人必须是项目成员'` |
| 6 | `observer 当负责人 → 400` | pm 登录，P1 active，owner=observer | `res.statusCode === 400`，`code === 'VALIDATION_FAILED'`，`message === '负责人必须是项目成员'` |
| 7 | `普通成员给自己建 → 201` | member 登录，P1 active，owner=member | `res.statusCode === 201`，`res.json().project_id === P1.id` |
| 8 | `普通成员给别的成员建（无 project.edit）→ 403` | member 登录，P1 active，owner=other_member | `res.statusCode === 403`（若数据范围先拦为 403 也可，断言 403） |
| 9 | `50 上限（SQL 先插 50 个任务）→ 422` | pm 登录，P4 active，先插 50 个未取消任务 | `res.statusCode === 422`，`code === 'RULE_TASK_STATE_INVALID'`，`message === '项目任务已达 50 个上限'` |
| 10 | `任务挂在 paused 项目后 PATCH 标题 → 422` | pm 登录，先建任务挂 P2（paused），再 PATCH 标题 | `res.statusCode === 422`，`code === 'RULE_TASK_STATE_INVALID'`，`message === '项目已暂停，项目任务只读'` |
| 11 | `project_id=null 建任务行为与原来一致 → 201` | pm 登录，project_id=null | `res.statusCode === 201`，`res.json().project_id === null` |

**测试数据插入注意**：
- 同一个 `$n` 参数不要同时用在不同类型的位置（例如既比较 text 又比较 bigint），PostgreSQL 会报「inconsistent types deduced for parameter」。需要时显式写 `$1::bigint` / `$1::text`，或拆成两个参数。
- 用例 9 的 50 个任务直接 SQL 插入，`task_no` 用 `'T-50-' || i` 生成，`status` 用 `'draft'`（不是 cancelled）。
- 用例 10 需要先通过 POST 建任务挂 P2（paused），但 POST 时 paused 项目会被拦。所以用例 10 的前置数据改为：先 SQL 插入一个任务挂 P2（paused），再 PATCH 标题。或者：先建任务挂 P1（active），再 SQL 把 P1 改成 paused，再 PATCH 标题。推荐后者，因为更简单。

## 8 明确不准动的地方

1. **`apps/api/src/modules/tasks/crud/tasks-crud.dto.ts`**：不修改。`CreateTaskDto`/`UpdateTaskDto` 已有 `project_id: number|null|undefined`。
2. **`apps/api/src/modules/tasks/crud/tasks-crud.controller.ts`**：不修改。
3. **`apps/api/src/modules/tasks/crud/tasks-crud.module.ts`**：不修改。
4. **`apps/api/src/modules/projects/` 下所有文件**：不修改。项目表直接用 SQL 查。
5. **`apps/api/migrations/` 下所有文件**：不新建、不修改迁移。
6. **`packages/shared/src/errors.ts`**：不新增、不修改错误码。
7. **`apps/api/src/modules/rbac/permission.service.ts`**：不修改。
8. **`apps/api/src/common/guards/auth.guard.ts`**：不修改。
9. **`apps/api/src/common/decorators/require-perm.decorator.ts`**：不修改。
10. **`apps/api/src/common/pipes/zod-validation.pipe.ts`**：不修改。
11. **`apps/api/src/db/db.service.ts`**、**`apps/api/src/db/types.ts`**：不修改。
12. **`apps/api/test/helpers/` 下所有文件**：不修改。
13. **`apps/api/test/tasks-crud.spec.ts`**：不得删除、不得修改已有用例。
14. **`apps/api/src/modules/tasks/crud/tasks-crud.repository.ts` 中已有的方法**：不修改已有方法的签名和行为，只新增方法。

## 9 DoD（验收标准）

1. `tasks-crud.service.ts` 中 `create` 方法在原有校验之后、`insertWithRetry` 之前调用了项目校验（当 `dto.project_id` 为数字时）。
2. `tasks-crud.service.ts` 中 `update` 方法在 `db.tx` 事务内、`findTaskByIdVisibleForUpdate` 之后调用了项目校验（按 6.1 的触发条件）。
3. `tasks-crud.service.ts` 中新增私有方法 `assertProjectLinkValid`，签名完整，逻辑按 6.2 的 6 步顺序执行。
4. `tasks-crud.repository.ts` 中新增查询方法，用于查项目状态、项目成员、项目任务数，方法签名完整。
5. 错误码只用了 `VALIDATION_FAILED`、`PERM_FORBIDDEN`、`RULE_TASK_STATE_INVALID` 三个，没有发明新错误码。
6. 中文文案与第 4 节表格完全一致：`所属项目不存在`、`项目不是进行中，不能新增或修改项目任务`、`项目已暂停，项目任务只读`、`只有 A 类任务可以归属项目`、`负责人必须是项目成员`、`没有权限给这个项目建任务`、`项目任务已达 50 个上限`。
7. `apps/api/test/tasks-project-link.spec.ts` 存在，第 7.3 节列出的 11 个用例全部通过。
8. 已有测试 `tasks-crud.spec.ts` 全部通过，行为未改变。
9. 没有修改第 8 节列出的任何不准动的文件。
10. `project_id` 为 `null` 或未传时，行为与原来完全一致（用例 11 验证）。
```

### apps/api/AGENTS.md
```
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

```

### apps/api/migrations/0021_project.sql
```
-- 迁移 0021：项目、成员、状态日志、任务所属项目外键与前置任务字段。
-- 项目为 P1 页面预留能力，本轮先落表；任务由此可关联项目并声明前置任务。
-- 表名单数 snake_case；主键 bigint generated always as identity；
-- 时间 timestamptz；枚举用 text + CHECK；所有外键显式 ON DELETE RESTRICT。

create table project (
  id bigint generated always as identity primary key,
  code varchar(32) not null unique,
  name text not null check (char_length(btrim(name)) between 1 and 100),
  description text not null default '',
  difficulty text not null default 'M' check (difficulty in ('S','M','L','XL')),
  priority text not null default 'P2' check (priority in ('P0','P1','P2','P3')),
  status text not null default 'active' check (status in ('active','paused','completed','cancelled')),
  pm_id bigint not null references app_user(id) on delete restrict,
  deliverables jsonb not null default '[]'::jsonb check (jsonb_typeof(deliverables) = 'array'),
  paused_at timestamptz,
  created_by bigint not null references app_user(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table project_member (
  project_id bigint not null references project(id) on delete restrict,
  user_id bigint not null references app_user(id) on delete restrict,
  member_role text not null default 'member' check (member_role in ('member','observer')),
  joined_at timestamptz not null default now(),
  primary key (project_id, user_id)
);

create table project_status_log (
  id bigint generated always as identity primary key,
  project_id bigint not null references project(id) on delete restrict,
  from_status text not null,
  to_status text not null,
  reason text not null,
  actor_id bigint not null references app_user(id) on delete restrict,
  created_at timestamptz not null default now()
);

create index project_member_user_idx on project_member (user_id);
create index project_status_log_project_idx on project_status_log (project_id);

update task set project_id = null where project_id is not null;

alter table task add constraint task_project_fk foreign key (project_id) references project(id) on delete restrict;

alter table task add column predecessor_task_id bigint references task(id) on delete restrict;
alter table task add column predecessor_lag_days integer not null default 0 check (predecessor_lag_days between 0 and 5);
alter table task add constraint task_predecessor_not_self check (predecessor_task_id is null or predecessor_task_id <> id);

create index task_project_idx on task (project_id);
create index task_predecessor_idx on task (predecessor_task_id);

```

### apps/api/src/modules/projects/projects.controller.ts
```
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import type { FastifyRequest } from 'fastify';

import { RequirePerm } from '../../common/decorators/require-perm.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import {
  AddProjectMemberBodySchema,
  ProjectCompleteBodySchema,
  ProjectCreateSchema,
  ProjectIdParamSchema,
  ProjectListQuerySchema,
  ProjectMemberPathParamsSchema,
  ProjectReopenBodySchema,
  ProjectStatusReasonSchema,
  ProjectUpdateSchema,
  type AddProjectMemberBody,
  type ProjectCompleteBody,
  type ProjectCreate,
  type ProjectListQuery,
  type ProjectMemberPathParams,
  type ProjectReopenBody,
  type ProjectStatusReasonBody,
  type ProjectUpdate,
} from './projects.dto';
import { ProjectsService } from './projects.service';

type AuthedRequest = FastifyRequest & { user: { id: number } };

@Controller('projects')
@RequirePerm('project.view')
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  @Get()
  async list(
    @Query(new ZodValidationPipe(ProjectListQuerySchema))
    query: ProjectListQuery,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.list(request.user, query);
  }

  @Get('member-options')
  @RequirePerm('project.view')
  async memberOptions() {
    return this.projectsService.listMemberOptions();
  }

  @Get('options')
  @RequirePerm('project.view')
  async options(@Req() request: AuthedRequest) {
    return this.projectsService.listProjectOptions(request.user);
  }

  @Get(':id/status-logs')
  async statusLogs(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.listStatusLogs(request.user, id);
  }

  @Get(':id')
  async get(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.get(request.user, id);
  }

  @Post()
  @HttpCode(201)
  @RequirePerm('project.create')
  async create(
    @Body(new ZodValidationPipe(ProjectCreateSchema)) body: ProjectCreate,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.create(request.user, body);
  }

  @Post(':id/complete')
  @HttpCode(200)
  async complete(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Body(new ZodValidationPipe(ProjectCompleteBodySchema))
    body: ProjectCompleteBody,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.complete(request.user, id, body?.reason);
  }

  @Post(':id/reopen')
  @HttpCode(200)
  async reopen(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Body(new ZodValidationPipe(ProjectReopenBodySchema))
    body: ProjectReopenBody,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.reopen(request.user, id, body?.reason);
  }

  @Post(':id/pause')
  @HttpCode(200)
  async pause(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Body(new ZodValidationPipe(ProjectStatusReasonSchema))
    body: ProjectStatusReasonBody,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.pause(request.user, id, body.reason);
  }

  @Post(':id/resume')
  @HttpCode(200)
  async resume(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Body(new ZodValidationPipe(ProjectStatusReasonSchema))
    body: ProjectStatusReasonBody,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.resume(request.user, id, body.reason);
  }

  @Post(':id/cancel')
  @HttpCode(200)
  async cancel(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Body(new ZodValidationPipe(ProjectStatusReasonSchema))
    body: ProjectStatusReasonBody,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.cancel(request.user, id, body.reason);
  }

  @Patch(':id')
  async update(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Body(new ZodValidationPipe(ProjectUpdateSchema)) body: ProjectUpdate,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.update(request.user, id, body);
  }

  @Delete(':id')
  @HttpCode(204)
  @RequirePerm('project.delete')
  async remove(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Req() request: AuthedRequest,
  ): Promise<void> {
    await this.projectsService.remove(request.user, id);
  }

  @Post(':id/members')
  @HttpCode(201)
  async addMember(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Body(new ZodValidationPipe(AddProjectMemberBodySchema))
    body: AddProjectMemberBody,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.addMember(request.user, id, body);
  }

  @Delete(':id/members/:userId')
  @HttpCode(204)
  async removeMember(
    @Param(new ZodValidationPipe(ProjectMemberPathParamsSchema))
    params: ProjectMemberPathParams,
    @Req() request: AuthedRequest,
  ): Promise<void> {
    await this.projectsService.removeMember(
      request.user,
      params.id,
      params.userId,
    );
  }

  @Get(':id/tasks')
  async projectTasks(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.listProjectTasks(request.user, id);
  }
}

```

### apps/api/src/modules/projects/projects.service.ts
```
import { Injectable } from '@nestjs/common';

import { Clock } from '../../common/clock';
import { AppError } from '../../common/errors/app-error';
import { DbService } from '../../db/db.service';
import type { Queryable } from '../../db/types';
import { AuditService } from '../audit/audit.service';
import { PermissionService } from '../rbac/permission.service';
import {
  hasPermission,
  maxDataScope,
  resolveProjectAccess,
  type ProjectAccessResult,
} from './project-access';
import { addWorkdays, countWorkdays, isWorkday } from './project-workdays';
import type {
  AddProjectMemberBody,
  ProjectCreate,
  ProjectListQuery,
  ProjectUpdate,
} from './projects.dto';
import { ProjectsRepository } from './projects.repository';

export interface Actor {
  id: number;
}

@Injectable()
export class ProjectsService {
  constructor(
    private readonly db: DbService,
    private readonly repository: ProjectsRepository,
    private readonly permissionService: PermissionService,
    private readonly auditService: AuditService,
    private readonly clock: Clock,
  ) {}

  async list(actor: Actor, query: ProjectListQuery) {
    const context = await this.permissionService.getCurrentUserContext(actor.id);
    const globalManage = hasPermission(context.permissions, 'project.edit');
    const maxScope = maxDataScope(context.scopes);
    const canSeeAll = globalManage || maxScope === 'all';

    let inScopeIds: number[] = [];
    if (!canSeeAll && (maxScope === 'group' || maxScope === 'team')) {
      inScopeIds = await this.repository.listInScopeProjectIds(
        this.db,
        actor.id,
        maxScope,
      );
    }

    const items = await this.repository.list(this.db, {
      userId: actor.id,
      globalManage,
      canSeeAll,
      inScopeIds,
      status: query.status,
      keyword: query.keyword,
    });

    return { items };
  }

  async get(actor: Actor, id: number) {
    const context = await this.permissionService.getCurrentUserContext(actor.id);
    const base = await this.repository.findDetailBase(this.db, id, actor.id);

    if (!base) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }

    const maxScope = maxDataScope(context.scopes);
    let inScope = false;
    if (maxScope === 'group' || maxScope === 'team') {
      inScope = await this.repository.isProjectInScope(
        this.db,
        actor.id,
        id,
        maxScope,
      );
    }

    const access = resolveProjectAccess({
      userId: actor.id,
      permissions: context.permissions,
      scopes: context.scopes,
      pmId: base.pm_id,
      deleted: base.deleted_at !== null,
      memberRole: base.member_role,
      inScope,
    });

    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }

    const members = await this.repository.listMembers(this.db, id);

    return {
      id: base.id,
      code: base.code,
      name: base.name,
      description: base.description,
      difficulty: base.difficulty,
      priority: base.priority,
      status: base.status,
      pm_id: base.pm_id,
      pm_name: base.pm_name,
      member_count: base.member_count,
      task_total: base.task_total,
      task_accepted: base.task_accepted,
      progress: base.progress,
      plan_start: base.plan_start,
      plan_end: base.plan_end,
      deliverables: base.deliverables,
      paused_at: base.paused_at,
      created_at: base.created_at,
      can_manage: access.can_manage,
      show_points: access.show_points,
      members,
    };
  }

  /** 供后续任务复用的访问权限判定。 */
  async getAccess(
    userId: number,
    projectId: number,
  ): Promise<ProjectAccessResult> {
    const context = await this.permissionService.getCurrentUserContext(userId);
    const row = await this.repository.findAccessBase(this.db, projectId, userId);

    if (!row) {
      return { visible: false, can_manage: false, show_points: false };
    }

    const maxScope = maxDataScope(context.scopes);
    let inScope = false;
    if (maxScope === 'group' || maxScope === 'team') {
      inScope = await this.repository.isProjectInScope(
        this.db,
        userId,
        projectId,
        maxScope,
      );
    }

    return resolveProjectAccess({
      userId,
      permissions: context.permissions,
      scopes: context.scopes,
      pmId: row.pm_id,
      deleted: row.deleted_at !== null,
      memberRole: row.member_role,
      inScope,
    });
  }

  async listMemberOptions(): Promise<{
    items: Array<{ id: number; display_name: string }>;
  }> {
    const candidates =
      await this.repository.listActiveUsersWithProjectView(this.db);
    const items: Array<{ id: number; display_name: string }> = [];

    for (const candidate of candidates) {
      const context = await this.permissionService.getCurrentUserContext(
        candidate.id,
      );
      if (hasPermission(context.permissions, 'project.view')) {
        items.push({
          id: candidate.id,
          display_name: candidate.display_name,
        });
      }
    }

    return { items };
  }

  async listProjectOptions(actor: Actor): Promise<{
    items: Array<{ id: number; code: string; name: string }>;
  }> {
    const context = await this.permissionService.getCurrentUserContext(actor.id);
    const globalEdit = hasPermission(context.permissions, 'project.edit');
    const items = await this.repository.listProjectOptions(
      this.db,
      actor.id,
      globalEdit,
    );

    return { items };
  }

  async addMember(
    actor: Actor,
    projectId: number,
    dto: AddProjectMemberBody,
  ) {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
    }

    await this.db.tx(async (q) => {
      const current = await this.repository.findProjectForWrite(q, projectId);
      if (!current) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }

      if (current.status === 'completed' || current.status === 'cancelled') {
        throw new AppError('RULE_TASK_STATE_INVALID', '项目已结束，不能修改');
      }

      await this.assertEligibleMembers(q, [dto.user_id]);

      if (await this.repository.projectMemberExists(q, projectId, dto.user_id)) {
        throw new AppError('CONFLICT_DUPLICATE', '已经是项目成员');
      }

      const now = this.clock.now();
      await this.repository.insertMember(q, {
        projectId,
        userId: dto.user_id,
        role: dto.member_role,
        now,
      });

      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.member_add',
          targetType: 'project_member',
          targetId: String(projectId),
          after: {
            project_id: projectId,
            user_id: dto.user_id,
            member_role: dto.member_role,
          },
        },
        q,
      );
    });

    return this.get(actor, projectId);
  }

  async removeMember(actor: Actor, projectId: number, userId: number): Promise<void> {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
    }

    await this.db.tx(async (q) => {
      const current = await this.repository.findProjectForWrite(q, projectId);
      if (!current) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }

      if (current.pm_id === userId) {
        throw new AppError('RULE_TASK_STATE_INVALID', '请先转交 PM');
      }

      if (!(await this.repository.projectMemberExists(q, projectId, userId))) {
        throw new AppError('NOT_FOUND', '成员不存在');
      }

      const activeTaskCount = await this.repository.countActiveTasksForMember(
        q,
        projectId,
        userId,
      );
      if (activeTaskCount > 0) {
        throw new AppError(
          'RULE_TASK_STATE_INVALID',
          '该成员还有未完成的项目任务',
        );
      }

      await this.repository.deleteMember(q, projectId, userId);

      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.member_remove',
          targetType: 'project_member',
          targetId: String(projectId),
          before: {
            project_id: projectId,
            user_id: userId,
          },
        },
        q,
      );
    });
  }

  async listProjectTasks(actor: Actor, projectId: number) {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }

    const items = await this.repository.listProjectTasks(
      this.db,
      projectId,
      access.show_points,
    );

    return { items };
  }

  async complete(actor: Actor, projectId: number, reason?: string) {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
    }

    const normalizedReason = this.normalizeCompleteReason(reason);

    await this.db.tx(async (q) => {
      const current = await this.repository.findProjectForWrite(q, projectId);
      if (!current) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }

      if (current.status !== 'active') {
        throw new AppError('RULE_TASK_STATE_INVALID', '只有进行中的项目可以完成');
      }

      const nonCancelled = await this.repository.countNonCancelledTasks(
        q,
        projectId,
      );
      if (nonCancelled === 0) {
        throw new AppError(
          'RULE_TASK_STATE_INVALID',
          '项目没有任务，不能完成，只能取消',
        );
      }

      const unaccepted = await this.repository.countUnacceptedTasks(
        q,
        projectId,
      );
      if (unaccepted > 0) {
        throw new AppError(
          'RULE_TASK_STATE_INVALID',
          `还有 ${unaccepted} 个任务未验收`,
        );
      }

      const undone = (current.deliverables ?? []).filter(
        (item) => !item.done,
      ).length;
      if (undone > 0) {
        throw new AppError(
          'RULE_TASK_STATE_INVALID',
          `交付 DoD 还有 ${undone} 项未勾选`,
        );
      }

      const now = this.clock.now();
      await this.repository.updateProjectStatus(q, projectId, 'completed', now);
      await this.repository.insertStatusLog(q, {
        projectId,
        fromStatus: 'active',
        toStatus: 'completed',
        reason: normalizedReason,
        actorId: actor.id,
        now,
      });
      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.status_change',
          targetType: 'project',
          targetId: String(projectId),
          before: { status: 'active' },
          after: { status: 'completed' },
          reason: normalizedReason,
        },
        q,
      );
    });

    return this.get(actor, projectId);
  }

  async reopen(actor: Actor, projectId: number, reason?: string) {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
    }

    const normalizedReason = this.normalizeReopenReason(reason);

    await this.db.tx(async (q) => {
      const current = await this.repository.findProjectForWrite(q, projectId);
      if (!current) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }

      if (current.status !== 'completed') {
        throw new AppError(
          'RULE_TASK_STATE_INVALID',
          '只有已完成的项目可以重开',
        );
      }

      const now = this.clock.now();
      await this.repository.updateProjectStatus(q, projectId, 'active', now);
      await this.repository.insertStatusLog(q, {
        projectId,
        fromStatus: 'completed',
        toStatus: 'active',
        reason: normalizedReason,
        actorId: actor.id,
        now,
      });
      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.status_change',
          targetType: 'project',
          targetId: String(projectId),
          before: { status: 'completed' },
          after: { status: 'active' },
          reason: normalizedReason,
        },
        q,
      );
    });

    return this.get(actor, projectId);
  }

  async pause(actor: Actor, projectId: number, reason: string) {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
    }

    const normalizedReason = this.normalizeStatusReason(reason);

    await this.db.tx(async (q) => {
      const current = await this.repository.findProjectForWrite(q, projectId);
      if (!current) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }

      if (current.status !== 'active') {
        throw new AppError(
          'RULE_TASK_STATE_INVALID',
          '只有进行中的项目可以暂停',
        );
      }

      const now = this.clock.now();
      await this.repository.updateProjectStatusAndPausedAt(
        q,
        projectId,
        'paused',
        now,
        now,
      );
      await this.repository.insertStatusLog(q, {
        projectId,
        fromStatus: 'active',
        toStatus: 'paused',
        reason: normalizedReason,
        actorId: actor.id,
        now,
      });
      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.pause',
          targetType: 'project',
          targetId: String(projectId),
          before: { status: 'active' },
          after: { status: 'paused' },
          reason: normalizedReason,
        },
        q,
      );
    });

    return this.get(actor, projectId);
  }

  async resume(actor: Actor, projectId: number, reason: string) {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
    }

    const normalizedReason = this.normalizeStatusReason(reason);
    const shiftedTaskIds: number[] = [];
    const needsManualAdjust: number[] = [];
    let shiftWorkdays = 0;

    await this.db.tx(async (q) => {
      const current = await this.repository.findProjectForWrite(q, projectId);
      if (!current) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }

      if (current.status !== 'paused') {
        throw new AppError(
          'RULE_TASK_STATE_INVALID',
          '只有已暂停的项目可以恢复',
        );
      }

      if (current.paused_at === null) {
        throw new AppError(
          'RULE_TASK_STATE_INVALID',
          '暂停项目缺少暂停时间',
        );
      }

      const now = this.clock.now();
      const pausedDate = this.beijingDate(current.paused_at);
      const nowDate = this.beijingDate(now);
      const calendarMap = await this.loadCalendarMap(q);
      const isWorkdayWithCalendar = this.buildIsWorkday(calendarMap);

      shiftWorkdays = countWorkdays(
        pausedDate,
        nowDate,
        isWorkdayWithCalendar,
      );

      await this.repository.updateProjectStatusAndPausedAt(
        q,
        projectId,
        'active',
        null,
        now,
      );
      await this.repository.insertStatusLog(q, {
        projectId,
        fromStatus: 'paused',
        toStatus: 'active',
        reason: normalizedReason,
        actorId: actor.id,
        now,
      });

      if (shiftWorkdays > 0) {
        const candidates = await this.repository.listResumeCandidateTasks(
          q,
          projectId,
        );

        for (const task of candidates) {
          if (task.is_cross_month) {
            needsManualAdjust.push(task.id);
            continue;
          }

          const newStart = addWorkdays(
            task.start_date,
            shiftWorkdays,
            isWorkdayWithCalendar,
          );
          const newDue = addWorkdays(
            task.due_date,
            shiftWorkdays,
            isWorkdayWithCalendar,
          );
          const originalMonth = task.due_date.slice(0, 7);

          if (
            newStart.slice(0, 7) === originalMonth &&
            newDue.slice(0, 7) === originalMonth
          ) {
            await this.repository.updateTaskDates(
              q,
              task.id,
              newStart,
              newDue,
              now,
            );
            await this.repository.insertTaskChangeLog(q, {
              taskId: task.id,
              actorId: actor.id,
              before: { startDate: task.start_date, dueDate: task.due_date },
              after: { startDate: newStart, dueDate: newDue },
              reason: `项目恢复，按暂停 ${shiftWorkdays} 个工作日顺延`,
              now,
            });
            shiftedTaskIds.push(task.id);
          } else {
            needsManualAdjust.push(task.id);
          }
        }
      }

      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.resume',
          targetType: 'project',
          targetId: String(projectId),
          before: { status: 'paused' },
          after: { status: 'active' },
          reason: normalizedReason,
        },
        q,
      );
    });

    return {
      project: await this.get(actor, projectId),
      shifted_task_ids: shiftedTaskIds,
      needs_manual_adjust: needsManualAdjust,
      shift_workdays: shiftWorkdays,
    };
  }

  async cancel(actor: Actor, projectId: number, reason: string) {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
    }

    const normalizedReason = this.normalizeStatusReason(reason);
    const cancelledTaskIds: number[] = [];

    await this.db.tx(async (q) => {
      const current = await this.repository.findProjectForWrite(q, projectId);
      if (!current) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }

      if (current.status !== 'active' && current.status !== 'paused') {
        throw new AppError('RULE_TASK_STATE_INVALID', '项目已结束');
      }

      const now = this.clock.now();
      await this.repository.updateProjectStatus(
        q,
        projectId,
        'cancelled',
        now,
      );
      await this.repository.insertStatusLog(q, {
        projectId,
        fromStatus: current.status,
        toStatus: 'cancelled',
        reason: normalizedReason,
        actorId: actor.id,
        now,
      });

      const cancellableTasks = await this.repository.listCancellableTasks(
        q,
        projectId,
      );
      for (const task of cancellableTasks) {
        await this.repository.updateTaskStatusCancelled(q, task.id, now);
        await this.repository.insertTaskChangeLog(q, {
          taskId: task.id,
          actorId: actor.id,
          before: { status: task.status },
          after: { status: 'cancelled' },
          reason: `项目取消：${normalizedReason}`,
          now,
        });
        cancelledTaskIds.push(task.id);
      }

      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.cancel',
          targetType: 'project',
          targetId: String(projectId),
          before: { status: current.status },
          after: { status: 'cancelled' },
          reason: normalizedReason,
        },
        q,
      );
    });

    return {
      project: await this.get(actor, projectId),
      cancelled_task_ids: cancelledTaskIds,
    };
  }

  async listStatusLogs(actor: Actor, projectId: number) {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }

    const items = await this.repository.listStatusLogs(this.db, projectId);
    return { items };
  }

  async create(actor: Actor, dto: ProjectCreate) {
    const now = this.clock.now();
    const deliverables = this.normalizeCreateDeliverables(dto.deliverables ?? []);
    const memberIds = Array.from(
      new Set([dto.pm_id, ...(dto.member_ids ?? [])]),
    );

    const project = await this.db.tx(async (q) => {
      await this.assertEligibleMembers(q, memberIds);

      if (dto.code) {
        const code = dto.code.trim();
        if (await this.repository.projectCodeExists(q, code)) {
          throw new AppError('CONFLICT_DUPLICATE', '项目编号已存在');
        }

        const inserted = await this.repository.insertProject(q, {
          code,
          name: dto.name.trim(),
          description: dto.description ?? '',
          difficulty: dto.difficulty ?? 'M',
          priority: dto.priority ?? 'P2',
          pmId: dto.pm_id,
          deliverables,
          createdBy: actor.id,
          now,
        });

        await this.repository.insertProjectMembers(
          q,
          inserted.id,
          memberIds,
          now,
        );

        await this.auditService.write(
          {
            actorId: actor.id,
            action: 'project.create',
            targetType: 'project',
            targetId: String(inserted.id),
            after: {
              code: inserted.code,
              name: dto.name.trim(),
              pm_id: dto.pm_id,
              members: memberIds,
            },
          },
          q,
        );

        return inserted;
      }

      for (let attempt = 0; attempt < 3; attempt += 1) {
        const nextNumber = await this.repository.nextProjectNumber(q);
        const candidate = `PRJ-${String(nextNumber).padStart(3, '0')}`;
        try {
          const inserted = await this.repository.insertProject(q, {
            code: candidate,
            name: dto.name.trim(),
            description: dto.description ?? '',
            difficulty: dto.difficulty ?? 'M',
            priority: dto.priority ?? 'P2',
            pmId: dto.pm_id,
            deliverables,
            createdBy: actor.id,
            now,
          });

          await this.repository.insertProjectMembers(
            q,
            inserted.id,
            memberIds,
            now,
          );

          await this.auditService.write(
            {
              actorId: actor.id,
              action: 'project.create',
              targetType: 'project',
              targetId: String(inserted.id),
              after: {
                code: candidate,
                name: dto.name.trim(),
                pm_id: dto.pm_id,
                members: memberIds,
              },
            },
            q,
          );

          return inserted;
        } catch (error) {
          if (this.isUniqueViolation(error)) {
            continue;
          }
          throw error;
        }
      }

      throw new AppError('CONFLICT_DUPLICATE', '项目编号已存在');
    });

    return this.get(actor, project.id);
  }

  async update(actor: Actor, id: number, dto: ProjectUpdate) {
    const access = await this.getAccess(actor.id, id);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
    }

    await this.db.tx(async (q) => {
      const current = await this.repository.findProjectForWrite(q, id);
      if (!current) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }

      if (current.status === 'completed' || current.status === 'cancelled') {
        throw new AppError('RULE_TASK_STATE_INVALID', '项目已结束，不能修改');
      }

      const now = this.clock.now();
      const before = {
        name: current.name,
        description: current.description,
        difficulty: current.difficulty,
        priority: current.priority,
        pm_id: current.pm_id,
        deliverables: current.deliverables,
      };

      let pmChanged = false;
      let newPmId = current.pm_id;
      if (dto.pm_id !== undefined && dto.pm_id !== current.pm_id) {
        pmChanged = true;
        newPmId = dto.pm_id;
        await this.assertEligibleMembers(q, [newPmId]);
        await this.repository.upsertProjectMember(q, id, newPmId, 'member', now);
        await this.repository.upsertProjectMember(
          q,
          id,
          current.pm_id,
          'member',
          now,
        );
      }

      const updated = {
        name: dto.name !== undefined ? dto.name.trim() : current.name,
        description:
          dto.description !== undefined ? dto.description : current.description,
        difficulty:
          dto.difficulty !== undefined ? dto.difficulty : current.difficulty,
        priority: dto.priority !== undefined ? dto.priority : current.priority,
        deliverables:
          dto.deliverables !== undefined ? dto.deliverables : current.deliverables,
        pmId: newPmId,
      };

      await this.repository.updateProject(q, id, updated, now);

      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.update',
          targetType: 'project',
          targetId: String(id),
          before,
          after: { ...updated, pm_id: newPmId },
        },
        q,
      );

      if (pmChanged) {
        await this.auditService.write(
          {
            actorId: actor.id,
            action: 'project.pm_transfer',
            targetType: 'project',
            targetId: String(id),
            before: { pm_id: current.pm_id },
            after: { pm_id: newPmId },
          },
          q,
        );
      }
    });

    return this.get(actor, id);
  }

  async remove(actor: Actor, id: number): Promise<void> {
    const access = await this.getAccess(actor.id, id);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
    }

    await this.db.tx(async (q) => {
      const current = await this.repository.findProjectForWrite(q, id);
      if (!current) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }

      const nonCancelledTasks = await this.repository.countNonCancelledTasks(
        q,
        id,
      );
      if (nonCancelledTasks > 0) {
        throw new AppError(
          'RULE_TASK_STATE_INVALID',
          '项目还有未取消的任务，不能删除',
        );
      }

      const now = this.clock.now();
      await this.repository.softDeleteProject(q, id, now);

      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.delete',
          targetType: 'project',
          targetId: String(id),
          before: { status: current.status },
          after: { deleted_at: now },
        },
        q,
      );
    });
  }

  private normalizeCompleteReason(reason?: string): string {
    if (reason === undefined) {
      return '项目完成';
    }

    const trimmed = reason.trim();
    if (trimmed.length < 2) {
      throw new AppError('RULE_REASON_REQUIRED', '必须填写原因', undefined, 422);
    }
    if (trimmed.length > 500) {
      throw new AppError('VALIDATION_FAILED', '原因不能超过 500 字');
    }
    return trimmed;
  }

  private normalizeReopenReason(reason?: string): string {
    if (reason === undefined) {
      throw new AppError('RULE_REASON_REQUIRED', '必须填写原因', undefined, 422);
    }

    const trimmed = reason.trim();
    if (trimmed.length < 2) {
      throw new AppError('RULE_REASON_REQUIRED', '必须填写原因', undefined, 422);
    }
    if (trimmed.length > 500) {
      throw new AppError('VALIDATION_FAILED', '原因不能超过 500 字');
    }
    return trimmed;
  }

  private normalizeStatusReason(reason: string): string {
    return reason.trim();
  }

  private normalizeCreateDeliverables(
    inputs: string[],
  ): Array<{ text: string; done: boolean }> {
    return inputs
      .map((text) => text.trim())
      .filter((text) => text.length > 0)
      .map((text) => ({ text, done: false }));
  }

  private async assertEligibleMembers(
    q: Queryable,
    userIds: number[],
  ): Promise<void> {
    for (const userId of userIds) {
      const active = await this.repository.isActiveUser(q, userId);
      if (!active) {
        throw new AppError(
          'VALIDATION_FAILED',
          '成员只能是研发角色，销售不能加入项目',
        );
      }

      const context = await this.permissionService.getCurrentUserContext(userId);
      if (!hasPermission(context.permissions, 'project.view')) {
        throw new AppError(
          'VALIDATION_FAILED',
          '成员只能是研发角色，销售不能加入项目',
        );
      }
    }
  }

  private beijingDate(value: Date): string {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Shanghai',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(value);
  }

  private async loadCalendarMap(
    q: Queryable,
  ): Promise<Map<string, string>> {
    const rows = await this.repository.listCalendarDays(q);
    return new Map(rows.map((row) => [row.day, row.kind]));
  }

  private buildIsWorkday(calendarMap: Map<string, string>) {
    return (dateStr: string): boolean => {
      const kind = calendarMap.get(dateStr);
      if (kind !== undefined) {
        return kind === 'work' || kind === 'adjust_work';
      }
      return isWorkday(dateStr);
    };
  }

  private isUniqueViolation(error: unknown): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      (error as { code?: unknown }).code === '23505'
    );
  }
}

```

### apps/api/src/modules/projects/projects.repository.ts
```
import type { Queryable } from '../../db/types';

const GROUP_SCOPE_PROJECT_IDS_SQL = `
  WITH me AS (
    SELECT COALESCE(org_unit_id, -1) AS org_unit_id
      FROM app_user
     WHERE id = $1
  ),
  direct_units AS (
    SELECT org_unit_id AS id
      FROM me
    UNION
    SELECT child.id
      FROM org_unit child
      JOIN me ON child.parent_id = me.org_unit_id
  ),
  scope_users AS (
    SELECT DISTINCT u.id
      FROM app_user u
      JOIN direct_units du ON u.org_unit_id = du.id
  )
  SELECT DISTINCT p.id
    FROM project p
   WHERE p.deleted_at IS NULL
     AND (
       p.pm_id IN (SELECT id FROM scope_users)
       OR EXISTS (
         SELECT 1
           FROM project_member pm
          WHERE pm.project_id = p.id
            AND pm.user_id IN (SELECT id FROM scope_users)
       )
     )
`;

const TEAM_SCOPE_PROJECT_IDS_SQL = `
  WITH RECURSIVE unit_tree AS (
    SELECT me.org_unit_id AS id
      FROM app_user me
     WHERE me.id = $1
       AND me.org_unit_id IS NOT NULL
    UNION ALL
    SELECT child.id
      FROM org_unit child
      JOIN unit_tree parent ON child.parent_id = parent.id
  ),
  scope_users AS (
    SELECT DISTINCT u.id
      FROM app_user u
      JOIN unit_tree t ON u.org_unit_id = t.id
  )
  SELECT DISTINCT p.id
    FROM project p
   WHERE p.deleted_at IS NULL
     AND (
       p.pm_id IN (SELECT id FROM scope_users)
       OR EXISTS (
         SELECT 1
           FROM project_member pm
          WHERE pm.project_id = p.id
            AND pm.user_id IN (SELECT id FROM scope_users)
       )
     )
`;

const GROUP_PROJECT_IN_SCOPE_SQL = `
  WITH me AS (
    SELECT COALESCE(org_unit_id, -1) AS org_unit_id
      FROM app_user
     WHERE id = $1
  ),
  direct_units AS (
    SELECT org_unit_id AS id
      FROM me
    UNION
    SELECT child.id
      FROM org_unit child
      JOIN me ON child.parent_id = me.org_unit_id
  ),
  scope_users AS (
    SELECT DISTINCT u.id
      FROM app_user u
      JOIN direct_units du ON u.org_unit_id = du.id
  )
  SELECT EXISTS (
    SELECT 1
      FROM project p
     WHERE p.id = $2
       AND p.deleted_at IS NULL
       AND (
         p.pm_id IN (SELECT id FROM scope_users)
         OR EXISTS (
           SELECT 1
             FROM project_member pm
            WHERE pm.project_id = p.id
              AND pm.user_id IN (SELECT id FROM scope_users)
         )
       )
  ) AS in_scope
`;

const TEAM_PROJECT_IN_SCOPE_SQL = `
  WITH RECURSIVE unit_tree AS (
    SELECT me.org_unit_id AS id
      FROM app_user me
     WHERE me.id = $1
       AND me.org_unit_id IS NOT NULL
    UNION ALL
    SELECT child.id
      FROM org_unit child
      JOIN unit_tree parent ON child.parent_id = parent.id
  ),
  scope_users AS (
    SELECT DISTINCT u.id
      FROM app_user u
      JOIN unit_tree t ON u.org_unit_id = t.id
  )
  SELECT EXISTS (
    SELECT 1
      FROM project p
     WHERE p.id = $2
       AND p.deleted_at IS NULL
       AND (
         p.pm_id IN (SELECT id FROM scope_users)
         OR EXISTS (
           SELECT 1
             FROM project_member pm
            WHERE pm.project_id = p.id
              AND pm.user_id IN (SELECT id FROM scope_users)
         )
       )
  ) AS in_scope
`;

const NEXT_PROJECT_CODE_SQL = `
  SELECT code
    FROM project
   WHERE code ~ '^PRJ-[0-9]+$'
`;

const PROJECT_CODE_EXISTS_SQL = `
  SELECT EXISTS (
    SELECT 1
      FROM project
     WHERE code = $1
  ) AS exists
`;

const INSERT_PROJECT_SQL = `
  INSERT INTO project
    (code, name, description, difficulty, priority, status, pm_id, deliverables, created_by, created_at, updated_at)
  VALUES
    ($1, $2, $3, $4, $5, 'active', $6, $7::jsonb, $8, $9, $9)
  RETURNING id
`;

const INSERT_PROJECT_MEMBERS_SQL = `
  INSERT INTO project_member (project_id, user_id, member_role, joined_at)
  SELECT $1, member_id, 'member', $2
    FROM unnest($3::bigint[]) AS member_id
`;

const UPSERT_PROJECT_MEMBER_SQL = `
  INSERT INTO project_member (project_id, user_id, member_role, joined_at)
  VALUES ($1, $2, $3, $4)
  ON CONFLICT (project_id, user_id) DO UPDATE
    SET member_role = EXCLUDED.member_role
`;

const FIND_PROJECT_FOR_WRITE_SQL = `
  SELECT id, name, description, difficulty, priority, status, pm_id, deliverables, paused_at
    FROM project
   WHERE id = $1
   FOR UPDATE
`;

const UPDATE_PROJECT_SQL = `
  UPDATE project
     SET name = $2,
         description = $3,
         difficulty = $4,
         priority = $5,
         deliverables = $6::jsonb,
         pm_id = $7,
         updated_at = $8
   WHERE id = $1
`;

const COUNT_NON_CANCELLED_TASKS_SQL = `
  SELECT count(*)::int AS count
    FROM task
   WHERE project_id = $1
     AND status <> 'cancelled'
`;

const SOFT_DELETE_PROJECT_SQL = `
  UPDATE project
     SET deleted_at = $2,
         updated_at = $2
   WHERE id = $1
     AND deleted_at IS NULL
`;

const ACTIVE_USER_SQL = `
  SELECT status = 'active' AS active
    FROM app_user
   WHERE id = $1
`;

const ACTIVE_USERS_SQL = `
  SELECT id, display_name
    FROM app_user
   WHERE status = 'active'
   ORDER BY display_name ASC, id ASC
`;

const PROJECT_OPTIONS_SQL = `
  SELECT p.id, p.code, p.name
    FROM project p
   WHERE p.deleted_at IS NULL
     AND p.status = 'active'
     AND (
       $2
       OR p.pm_id = $1
       OR EXISTS (
         SELECT 1
           FROM project_member pm
          WHERE pm.project_id = p.id
            AND pm.user_id = $1
            AND pm.member_role = 'member'
       )
     )
   ORDER BY p.code ASC, p.id ASC
`;

const PROJECT_MEMBER_EXISTS_SQL = `
  SELECT EXISTS (
    SELECT 1
      FROM project_member
     WHERE project_id = $1
       AND user_id = $2
  ) AS exists
`;

const INSERT_PROJECT_MEMBER_DETAIL_SQL = `
  WITH ins AS (
    INSERT INTO project_member (project_id, user_id, member_role, joined_at)
    VALUES ($1, $2, $3, $4)
    RETURNING project_id, user_id, member_role, joined_at
  )
  SELECT ins.project_id,
         ins.user_id,
         u.display_name,
         ins.member_role,
         ins.joined_at
    FROM ins
    JOIN app_user u ON u.id = ins.user_id
`;

const DELETE_PROJECT_MEMBER_SQL = `
  DELETE FROM project_member
   WHERE project_id = $1
     AND user_id = $2
`;

const COUNT_ACTIVE_TASKS_FOR_MEMBER_SQL = `
  SELECT count(*)::int AS count
    FROM task
   WHERE project_id = $1
     AND owner_id = $2
     AND status NOT IN ('cancelled', 'accepted', 'closed')
`;

const LIST_PROJECT_TASKS_SQL = `
  SELECT t.id,
         t.task_no,
         t.title,
         t.category,
         t.owner_id,
         u.display_name AS owner_name,
         t.status,
         t.progress,
         t.start_date,
         t.due_date,
         t.plan_days,
         CASE WHEN $2 THEN t.fixed_points ELSE NULL::numeric END AS fixed_points,
         t.predecessor_task_id,
         t.predecessor_lag_days
    FROM task t
    JOIN app_user u ON u.id = t.owner_id
   WHERE t.project_id = $1
   ORDER BY t.start_date ASC, t.id ASC
`;

const COUNT_UNACCEPTED_TASKS_SQL = `
  SELECT count(*)::int AS count
    FROM task
   WHERE project_id = $1
     AND status <> 'cancelled'
     AND status NOT IN ('accepted', 'closed')
`;

const UPDATE_PROJECT_STATUS_SQL = `
  UPDATE project
     SET status = $2,
         updated_at = $3
   WHERE id = $1
     AND deleted_at IS NULL
`;

const UPDATE_PROJECT_STATUS_AND_PAUSED_AT_SQL = `
  UPDATE project
     SET status = $2,
         paused_at = $3,
         updated_at = $4
   WHERE id = $1
     AND deleted_at IS NULL
`;

const LIST_CALENDAR_DAYS_SQL = `
  SELECT day, kind
    FROM calendar_day
   ORDER BY day ASC
`;

const LIST_RESUME_CANDIDATE_TASKS_SQL = `
  SELECT id, start_date, due_date, is_cross_month, status
    FROM task
   WHERE project_id = $1
     AND status IN ('draft', 'todo', 'active', 'blocked')
   ORDER BY id ASC
`;

const UPDATE_TASK_DATES_SQL = `
  UPDATE task
     SET start_date = $2,
         due_date = $3,
         updated_at = $4
   WHERE id = $1
`;

const INSERT_TASK_CHANGE_LOG_SQL = `
  INSERT INTO task_change_log
    (task_id, changed_by, type, before, after, reason, created_at)
  VALUES
    ($1, $2, 'system_adjust', $3::jsonb, $4::jsonb, $5, $6)
`;

const LIST_CANCELLABLE_TASKS_SQL = `
  SELECT id, status
    FROM task
   WHERE project_id = $1
     AND status NOT IN ('accepted', 'closed', 'cancelled')
   ORDER BY id ASC
`;

const UPDATE_TASK_STATUS_CANCELLED_SQL = `
  UPDATE task
     SET status = 'cancelled',
         updated_at = $2
   WHERE id = $1
`;

const INSERT_PROJECT_STATUS_LOG_SQL = `
  INSERT INTO project_status_log
    (project_id, from_status, to_status, reason, actor_id, created_at)
  VALUES
    ($1, $2, $3, $4, $5, $6)
`;

const LIST_PROJECT_STATUS_LOGS_SQL = `
  SELECT psl.id,
         psl.from_status,
         psl.to_status,
         psl.reason,
         psl.actor_id,
         u.display_name AS actor_name,
         psl.created_at
    FROM project_status_log psl
    JOIN app_user u ON u.id = psl.actor_id
   WHERE psl.project_id = $1
   ORDER BY psl.created_at DESC, psl.id DESC
`;

export interface ProjectSummaryRow {
  id: number;
  code: string;
  name: string;
  description: string;
  difficulty: string;
  priority: string;
  status: string;
  pm_id: number;
  pm_name: string;
  member_count: number;
  task_total: number;
  task_accepted: number;
  progress: number;
  plan_start: string | null;
  plan_end: string | null;
  can_manage: boolean;
  show_points: boolean;
}

export type ProjectStatus = 'active' | 'paused' | 'completed' | 'cancelled';

export interface ProjectDetailBaseRow {
  id: number;
  code: string;
  name: string;
  description: string;
  difficulty: string;
  priority: string;
  status: string;
  pm_id: number;
  pm_name: string;
  member_count: number;
  task_total: number;
  task_accepted: number;
  progress: number;
  plan_start: string | null;
  plan_end: string | null;
  deliverables: Array<{ text: string; done: boolean }>;
  paused_at: Date | null;
  created_at: Date;
  deleted_at: Date | null;
  member_role: 'member' | 'observer' | null;
}

export interface ProjectAccessRow {
  pm_id: number;
  deleted_at: Date | null;
  member_role: 'member' | 'observer' | null;
}

export interface ProjectMemberRow {
  user_id: number;
  display_name: string;
  member_role: 'member' | 'observer';
  is_pm: boolean;
  open_task_count: number;
}

export interface ProjectForWriteRow {
  id: number;
  name: string;
  description: string;
  difficulty: string;
  priority: string;
  status: ProjectStatus;
  pm_id: number;
  deliverables: Array<{ text: string; done: boolean }>;
  paused_at: Date | null;
}

export interface ActiveUserRow {
  id: number;
  display_name: string;
}

export interface ProjectOptionRow {
  id: number;
  code: string;
  name: string;
}

export interface ProjectMemberDetailRow {
  project_id: number;
  user_id: number;
  display_name: string;
  member_role: 'member' | 'observer';
  joined_at: Date;
}

export interface ProjectTaskRow {
  id: number;
  task_no: string;
  title: string;
  category: string;
  owner_id: number;
  owner_name: string;
  status: string;
  progress: number;
  start_date: string;
  due_date: string;
  plan_days: number;
  fixed_points: number | null;
  predecessor_task_id: number | null;
  predecessor_lag_days: number;
}

export interface ProjectStatusLogRow {
  id: number;
  from_status: string;
  to_status: string;
  reason: string;
  actor_id: number;
  actor_name: string;
  created_at: Date;
}

export interface ResumeCandidateTaskRow {
  id: number;
  start_date: string;
  due_date: string;
  is_cross_month: boolean;
  status: string;
}

export interface CancellableTaskRow {
  id: number;
  status: string;
}

export interface CalendarDayRow {
  day: string;
  kind: string;
}

export interface ListProjectsFilter {
  userId: number;
  globalManage: boolean;
  canSeeAll: boolean;
  inScopeIds: number[];
  status?: string;
  keyword?: string;
}

function escapeLike(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/%/g, '\\%')
    .replace(/_/g, '\\_');
}

export class ProjectsRepository {
  async listInScopeProjectIds(
    q: Queryable,
    userId: number,
    scope: 'group' | 'team',
  ): Promise<number[]> {
    const sql =
      scope === 'group' ? GROUP_SCOPE_PROJECT_IDS_SQL : TEAM_SCOPE_PROJECT_IDS_SQL;
    const result = await q.query<{ id: number }>(sql, [userId]);
    return result.rows.map((row) => row.id);
  }

  async isProjectInScope(
    q: Queryable,
    userId: number,
    projectId: number,
    scope: 'group' | 'team',
  ): Promise<boolean> {
    const sql =
      scope === 'group' ? GROUP_PROJECT_IN_SCOPE_SQL : TEAM_PROJECT_IN_SCOPE_SQL;
    const result = await q.query<{ in_scope: boolean }>(sql, [
      userId,
      projectId,
    ]);
    return result.rows[0]?.in_scope ?? false;
  }

  async list(q: Queryable, filter: ListProjectsFilter): Promise<ProjectSummaryRow[]> {
    const {
      userId,
      globalManage,
      canSeeAll,
      inScopeIds,
      status,
      keyword,
    } = filter;

    const params: unknown[] = [userId, globalManage];
    const conditions: string[] = ['p.deleted_at IS NULL'];

    if (!canSeeAll) {
      const memberOrPmClause = `(p.pm_id = $1 OR EXISTS (
        SELECT 1
          FROM project_member pm
         WHERE pm.project_id = p.id
           AND pm.user_id = $1
      ))`;
      let visibilityClause = memberOrPmClause;
      if (inScopeIds.length > 0) {
        params.push(inScopeIds);
        visibilityClause = `(${memberOrPmClause} OR p.id = ANY($${params.length}::bigint[]))`;
      }
      conditions.push(visibilityClause);
    }

    if (status) {
      params.push(status);
      conditions.push(`p.status = $${params.length}`);
    }

    if (keyword) {
      const pattern = `%${escapeLike(keyword)}%`;
      params.push(pattern);
      conditions.push(
        `(p.name ILIKE $${params.length} ESCAPE '\\' OR p.code ILIKE $${params.length} ESCAPE '\\')`,
      );
    }

    const sql = `
      SELECT
        p.id,
        p.code,
        p.name,
        p.description,
        p.difficulty,
        p.priority,
        p.status,
        p.pm_id,
        u.display_name AS pm_name,
        (
          SELECT count(DISTINCT x.user_id)
            FROM (
              SELECT p.pm_id AS user_id
              UNION
              SELECT pm.user_id
                FROM project_member pm
               WHERE pm.project_id = p.id
            ) x
        )::int AS member_count,
        COALESCE(t.task_total, 0)::int AS task_total,
        COALESCE(t.task_accepted, 0)::int AS task_accepted,
        COALESCE(t.progress, 0)::int AS progress,
        t.plan_start,
        t.plan_end,
        ($2 OR p.pm_id = $1) AS can_manage,
        (
          $2
          OR p.pm_id = $1
          OR EXISTS (
            SELECT 1
              FROM project_member cm
             WHERE cm.project_id = p.id
               AND cm.user_id = $1
               AND cm.member_role = 'member'
          )
        ) AS show_points
      FROM project p
      JOIN app_user u ON u.id = p.pm_id
      LEFT JOIN LATERAL (
        SELECT
          count(*) FILTER (WHERE t.status <> 'cancelled')::int AS task_total,
          count(*) FILTER (WHERE t.status IN ('accepted', 'closed'))::int AS task_accepted,
          CASE
            WHEN COALESCE(SUM(t.fixed_points) FILTER (WHERE t.status <> 'cancelled'), 0) = 0 THEN 0
            ELSE ROUND(
              SUM(
                (CASE
                  WHEN t.status IN ('accepted', 'closed') THEN 100
                  WHEN t.status = 'rejected' THEN 0
                  ELSE t.progress
                END)::numeric * t.fixed_points
              ) FILTER (WHERE t.status <> 'cancelled')
              / SUM(t.fixed_points) FILTER (WHERE t.status <> 'cancelled')
            )::int
          END AS progress,
          min(t.start_date) FILTER (WHERE t.status <> 'cancelled') AS plan_start,
          max(t.due_date) FILTER (WHERE t.status <> 'cancelled') AS plan_end
        FROM task t
        WHERE t.project_id = p.id
      ) t ON true
      WHERE ${conditions.join(' AND ')}
      ORDER BY p.created_at DESC
    `;

    const result = await q.query<ProjectSummaryRow>(sql, params);
    return result.rows;
  }

  async findDetailBase(
    q: Queryable,
    projectId: number,
    userId: number,
  ): Promise<ProjectDetailBaseRow | null> {
    const sql = `
      SELECT
        p.id,
        p.code,
        p.name,
        p.description,
        p.difficulty,
        p.priority,
        p.status,
        p.pm_id,
        u.display_name AS pm_name,
        (
          SELECT count(DISTINCT x.user_id)
            FROM (
              SELECT p.pm_id AS user_id
              UNION
              SELECT pm.user_id
                FROM project_member pm
               WHERE pm.project_id = p.id
            ) x
        )::int AS member_count,
        COALESCE(t.task_total, 0)::int AS task_total,
        COALESCE(t.task_accepted, 0)::int AS task_accepted,
        COALESCE(t.progress, 0)::int AS progress,
        t.plan_start,
        t.plan_end,
        p.deliverables,
        p.paused_at,
        p.created_at,
        p.deleted_at,
        pm.member_role
      FROM project p
      JOIN app_user u ON u.id = p.pm_id
      LEFT JOIN project_member pm ON pm.project_id = p.id AND pm.user_id = $2
      LEFT JOIN LATERAL (
        SELECT
          count(*) FILTER (WHERE t.status <> 'cancelled')::int AS task_total,
          count(*) FILTER (WHERE t.status IN ('accepted', 'closed'))::int AS task_accepted,
          CASE
            WHEN COALESCE(SUM(t.fixed_points) FILTER (WHERE t.status <> 'cancelled'), 0) = 0 THEN 0
            ELSE ROUND(
              SUM(
                (CASE
                  WHEN t.status IN ('accepted', 'closed') THEN 100
                  WHEN t.status = 'rejected' THEN 0
                  ELSE t.progress
                END)::numeric * t.fixed_points
              ) FILTER (WHERE t.status <> 'cancelled')
              / SUM(t.fixed_points) FILTER (WHERE t.status <> 'cancelled')
            )::int
          END AS progress,
          min(t.start_date) FILTER (WHERE t.status <> 'cancelled') AS plan_start,
          max(t.due_date) FILTER (WHERE t.status <> 'cancelled') AS plan_end
        FROM task t
        WHERE t.project_id = p.id
      ) t ON true
      WHERE p.id = $1
    `;

    const result = await q.query<ProjectDetailBaseRow>(sql, [projectId, userId]);
    return result.rows[0] ?? null;
  }

  async listMembers(
    q: Queryable,
    projectId: number,
  ): Promise<ProjectMemberRow[]> {
    const sql = `
      WITH members AS (
        SELECT
          u.id AS user_id,
          u.display_name,
          pm.member_role,
          (u.id = p.pm_id) AS is_pm
        FROM project p
        CROSS JOIN app_user u
        LEFT JOIN project_member pm
          ON pm.project_id = p.id
         AND pm.user_id = u.id
        WHERE p.id = $1
          AND (u.id = p.pm_id OR pm.user_id IS NOT NULL)
      )
      SELECT
        m.user_id,
        m.display_name,
        COALESCE(m.member_role, 'member') AS member_role,
        m.is_pm,
        (
          SELECT count(*)::int
            FROM task t
           WHERE t.project_id = $1
             AND t.owner_id = m.user_id
             AND t.status NOT IN ('cancelled', 'accepted', 'closed')
        ) AS open_task_count
      FROM members m
      ORDER BY m.user_id ASC
    `;

    const result = await q.query<ProjectMemberRow>(sql, [projectId]);
    return result.rows;
  }

  async findAccessBase(
    q: Queryable,
    projectId: number,
    userId: number,
  ): Promise<ProjectAccessRow | null> {
    const sql = `
      SELECT
        p.pm_id,
        p.deleted_at,
        pm.member_role
      FROM project p
      LEFT JOIN project_member pm
        ON pm.project_id = p.id
       AND pm.user_id = $2
      WHERE p.id = $1
    `;

    const result = await q.query<ProjectAccessRow>(sql, [projectId, userId]);
    return result.rows[0] ?? null;
  }

  async listActiveUsersWithProjectView(q: Queryable): Promise<ActiveUserRow[]> {
    const result = await q.query<ActiveUserRow>(ACTIVE_USERS_SQL);
    return result.rows;
  }

  async listProjectOptions(
    q: Queryable,
    userId: number,
    hasProjectEdit: boolean,
  ): Promise<ProjectOptionRow[]> {
    const result = await q.query<ProjectOptionRow>(PROJECT_OPTIONS_SQL, [
      userId,
      hasProjectEdit,
    ]);
    return result.rows;
  }

  async projectMemberExists(
    q: Queryable,
    projectId: number,
    userId: number,
  ): Promise<boolean> {
    const result = await q.query<{ exists: boolean }>(PROJECT_MEMBER_EXISTS_SQL, [
      projectId,
      userId,
    ]);
    return result.rows[0]?.exists ?? false;
  }

  async insertMember(
    q: Queryable,
    input: {
      projectId: number;
      userId: number;
      role: 'member' | 'observer';
      now: Date;
    },
  ): Promise<ProjectMemberDetailRow> {
    const result = await q.query<ProjectMemberDetailRow>(
      INSERT_PROJECT_MEMBER_DETAIL_SQL,
      [input.projectId, input.userId, input.role, input.now],
    );
    return result.rows[0]!;
  }

  async deleteMember(
    q: Queryable,
    projectId: number,
    userId: number,
  ): Promise<void> {
    await q.query(DELETE_PROJECT_MEMBER_SQL, [projectId, userId]);
  }

  async countActiveTasksForMember(
    q: Queryable,
    projectId: number,
    userId: number,
  ): Promise<number> {
    const result = await q.query<{ count: number }>(
      COUNT_ACTIVE_TASKS_FOR_MEMBER_SQL,
      [projectId, userId],
    );
    return result.rows[0]?.count ?? 0;
  }

  async listProjectTasks(
    q: Queryable,
    projectId: number,
    showPoints: boolean,
  ): Promise<ProjectTaskRow[]> {
    const result = await q.query<ProjectTaskRow>(LIST_PROJECT_TASKS_SQL, [
      projectId,
      showPoints,
    ]);

    return result.rows.map((row) => ({
      id: Number(row.id),
      task_no: row.task_no,
      title: row.title,
      category: row.category,
      owner_id: Number(row.owner_id),
      owner_name: row.owner_name,
      status: row.status,
      progress: Number(row.progress),
      start_date: this.formatDate(row.start_date),
      due_date: this.formatDate(row.due_date),
      plan_days: this.toNumber(row.plan_days),
      fixed_points: row.fixed_points === null ? null : this.toNumber(row.fixed_points),
      predecessor_task_id:
        row.predecessor_task_id === null ? null : Number(row.predecessor_task_id),
      predecessor_lag_days: Number(row.predecessor_lag_days),
    }));
  }

  async countUnacceptedTasks(
    q: Queryable,
    projectId: number,
  ): Promise<number> {
    const result = await q.query<{ count: number }>(
      COUNT_UNACCEPTED_TASKS_SQL,
      [projectId],
    );
    return result.rows[0]?.count ?? 0;
  }

  async updateProjectStatus(
    q: Queryable,
    projectId: number,
    status: ProjectStatus,
    now: Date,
  ): Promise<void> {
    await q.query(UPDATE_PROJECT_STATUS_SQL, [projectId, status, now]);
  }

  async updateProjectStatusAndPausedAt(
    q: Queryable,
    projectId: number,
    status: ProjectStatus,
    pausedAt: Date | null,
    now: Date,
  ): Promise<void> {
    await q.query(UPDATE_PROJECT_STATUS_AND_PAUSED_AT_SQL, [
      projectId,
      status,
      pausedAt,
      now,
    ]);
  }

  async listCalendarDays(
    q: Queryable,
  ): Promise<CalendarDayRow[]> {
    const result = await q.query<CalendarDayRow>(LIST_CALENDAR_DAYS_SQL);
    return result.rows;
  }

  async listResumeCandidateTasks(
    q: Queryable,
    projectId: number,
  ): Promise<ResumeCandidateTaskRow[]> {
    const result = await q.query<ResumeCandidateTaskRow>(
      LIST_RESUME_CANDIDATE_TASKS_SQL,
      [projectId],
    );
    return result.rows;
  }

  async updateTaskDates(
    q: Queryable,
    taskId: number,
    startDate: string,
    dueDate: string,
    now: Date,
  ): Promise<void> {
    await q.query(UPDATE_TASK_DATES_SQL, [taskId, startDate, dueDate, now]);
  }

  async insertTaskChangeLog(
    q: Queryable,
    input: {
      taskId: number;
      actorId: number;
      before: unknown;
      after: unknown;
      reason: string;
      now: Date;
    },
  ): Promise<void> {
    await q.query(INSERT_TASK_CHANGE_LOG_SQL, [
      input.taskId,
      input.actorId,
      JSON.stringify(input.before),
      JSON.stringify(input.after),
      input.reason,
      input.now,
    ]);
  }

  async listCancellableTasks(
    q: Queryable,
    projectId: number,
  ): Promise<CancellableTaskRow[]> {
    const result = await q.query<CancellableTaskRow>(
      LIST_CANCELLABLE_TASKS_SQL,
      [projectId],
    );
    return result.rows;
  }

  async updateTaskStatusCancelled(
    q: Queryable,
    taskId: number,
    now: Date,
  ): Promise<void> {
    await q.query(UPDATE_TASK_STATUS_CANCELLED_SQL, [taskId, now]);
  }

  async insertStatusLog(
    q: Queryable,
    input: {
      projectId: number;
      fromStatus: ProjectStatus;
      toStatus: ProjectStatus;
      reason: string;
      actorId: number;
      now: Date;
    },
  ): Promise<void> {
    await q.query(INSERT_PROJECT_STATUS_LOG_SQL, [
      input.projectId,
      input.fromStatus,
      input.toStatus,
      input.reason,
      input.actorId,
      input.now,
    ]);
  }

  async listStatusLogs(
    q: Queryable,
    projectId: number,
  ): Promise<ProjectStatusLogRow[]> {
    const result = await q.query<ProjectStatusLogRow>(
      LIST_PROJECT_STATUS_LOGS_SQL,
      [projectId],
    );
    return result.rows;
  }

  async projectCodeExists(q: Queryable, code: string): Promise<boolean> {
    const result = await q.query<{ exists: boolean }>(PROJECT_CODE_EXISTS_SQL, [
      code,
    ]);
    return result.rows[0]?.exists ?? false;
  }

  async nextProjectNumber(q: Queryable): Promise<number> {
    const result = await q.query<{ code: string }>(NEXT_PROJECT_CODE_SQL);
    let max = 0;
    for (const row of result.rows) {
      const suffix = Number(row.code.slice(4));
      if (Number.isFinite(suffix) && suffix > max) {
        max = suffix;
      }
    }
    return max + 1;
  }

  async insertProject(
    q: Queryable,
    input: {
      code: string;
      name: string;
      description: string;
      difficulty: string;
      priority: string;
      pmId: number;
      deliverables: Array<{ text: string; done: boolean }>;
      createdBy: number;
      now: Date;
    },
  ): Promise<{ id: number; code: string }> {
    const result = await q.query<{ id: number; code: string }>(
      INSERT_PROJECT_SQL,
      [
        input.code,
        input.name,
        input.description,
        input.difficulty,
        input.priority,
        input.pmId,
        JSON.stringify(input.deliverables),
        input.createdBy,
        input.now,
      ],
    );
    return result.rows[0]!;
  }

  async insertProjectMembers(
    q: Queryable,
    projectId: number,
    userIds: number[],
    now: Date,
  ): Promise<void> {
    await q.query(INSERT_PROJECT_MEMBERS_SQL, [projectId, now, userIds]);
  }

  async upsertProjectMember(
    q: Queryable,
    projectId: number,
    userId: number,
    role: 'member' | 'observer',
    now: Date,
  ): Promise<void> {
    await q.query(UPSERT_PROJECT_MEMBER_SQL, [
      projectId,
      userId,
      role,
      now,
    ]);
  }

  async findProjectForWrite(
    q: Queryable,
    projectId: number,
  ): Promise<ProjectForWriteRow | null> {
    const result = await q.query<ProjectForWriteRow>(FIND_PROJECT_FOR_WRITE_SQL, [
      projectId,
    ]);
    return result.rows[0] ?? null;
  }

  async updateProject(
    q: Queryable,
    projectId: number,
    data: {
      name: string;
      description: string;
      difficulty: string;
      priority: string;
      deliverables: Array<{ text: string; done: boolean }>;
      pmId: number;
    },
    now: Date,
  ): Promise<void> {
    await q.query(UPDATE_PROJECT_SQL, [
      projectId,
      data.name,
      data.description,
      data.difficulty,
      data.priority,
      JSON.stringify(data.deliverables),
      data.pmId,
      now,
    ]);
  }

  async countNonCancelledTasks(q: Queryable, projectId: number): Promise<number> {
    const result = await q.query<{ count: number }>(
      COUNT_NON_CANCELLED_TASKS_SQL,
      [projectId],
    );
    return result.rows[0]?.count ?? 0;
  }

  async softDeleteProject(
    q: Queryable,
    projectId: number,
    now: Date,
  ): Promise<void> {
    await q.query(SOFT_DELETE_PROJECT_SQL, [projectId, now]);
  }

  async isActiveUser(q: Queryable, userId: number): Promise<boolean> {
    const result = await q.query<{ active: boolean }>(ACTIVE_USER_SQL, [userId]);
    return result.rows[0]?.active ?? false;
  }

  private formatDate(value: string | Date | null): string {
    if (value === null || value === undefined) {
      return '';
    }
    if (typeof value === 'string') {
      return value.slice(0, 10);
    }
    return value.toISOString().slice(0, 10);
  }

  private toNumber(value: number | string | null): number {
    if (value === null || value === undefined) {
      return 0;
    }
    const parsed = typeof value === 'number' ? value : Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
}

```

### apps/api/src/modules/projects/projects.dto.ts
```
import { z } from 'zod';

export const ProjectListQuerySchema = z.object({
  status: z.enum(['active', 'paused', 'completed', 'cancelled']).optional(),
  keyword: z.string().max(100).optional(),
});

export type ProjectListQuery = z.infer<typeof ProjectListQuerySchema>;

export const ProjectIdParamSchema = z.coerce.number().int().positive();

export type ProjectIdParam = z.infer<typeof ProjectIdParamSchema>;

export const AddProjectMemberBodySchema = z.object({
  user_id: z.number().int().positive(),
  member_role: z.enum(['member', 'observer']).optional().default('member'),
});

export type AddProjectMemberBody = z.infer<typeof AddProjectMemberBodySchema>;

export const ProjectMemberPathParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
  userId: z.coerce.number().int().positive(),
});

export type ProjectMemberPathParams = z.infer<
  typeof ProjectMemberPathParamsSchema
>;

export const ProjectCreateSchema = z.object({
  name: z.string().trim().min(1).max(100),
  code: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9_-]{2,32}$/)
    .optional(),
  description: z.string().max(2000).optional().default(''),
  difficulty: z.enum(['S', 'M', 'L', 'XL']).optional().default('M'),
  priority: z.enum(['P0', 'P1', 'P2', 'P3']).optional().default('P2'),
  pm_id: z.number().int().positive(),
  member_ids: z
    .array(z.number().int().positive())
    .max(100)
    .optional()
    .default([]),
  deliverables: z.array(z.string().trim()).optional().default([]),
});

export type ProjectCreate = z.infer<typeof ProjectCreateSchema>;

const ProjectDeliverableSchema = z.object({
  text: z.string().trim(),
  done: z.boolean(),
});

export const ProjectUpdateSchema = z
  .object({
    name: z.string().trim().min(1).max(100).optional(),
    description: z.string().max(2000).optional(),
    difficulty: z.enum(['S', 'M', 'L', 'XL']).optional(),
    priority: z.enum(['P0', 'P1', 'P2', 'P3']).optional(),
    deliverables: z.array(ProjectDeliverableSchema).optional(),
    pm_id: z.number().int().positive().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: '至少需要提供一个字段',
  });

export type ProjectUpdate = z.infer<typeof ProjectUpdateSchema>;

export const ProjectCompleteBodySchema = z
  .object({
    reason: z.string().trim().max(500).optional(),
  })
  .optional();

export type ProjectCompleteBody = z.infer<typeof ProjectCompleteBodySchema>;

export const ProjectReopenBodySchema = z
  .object({
    reason: z.string().trim().max(500).optional(),
  })
  .optional();

export type ProjectReopenBody = z.infer<typeof ProjectReopenBodySchema>;

export const ProjectStatusReasonSchema = z.object({
  reason: z.string().trim().min(2).max(500),
});

export type ProjectStatusReasonBody = z.infer<
  typeof ProjectStatusReasonSchema
>;

```

### apps/api/src/modules/projects/projects.module.ts
```
import { Module } from '@nestjs/common';

import { Clock, clock } from '../../common/clock';
import { DbModule } from '../../db/db.module';
import { AuditModule } from '../audit/audit.module';
import { ProjectsController } from './projects.controller';
import { ProjectsRepository } from './projects.repository';
import { ProjectsService } from './projects.service';

@Module({
  imports: [DbModule, AuditModule],
  controllers: [ProjectsController],
  providers: [
    ProjectsService,
    ProjectsRepository,
    { provide: Clock, useValue: clock },
  ],
})
export class ProjectsModule {}

```

### apps/api/src/modules/projects/project-access.ts
```
export type DataScope = 'self' | 'group' | 'team' | 'related' | 'all';

const SCOPE_RANK: Record<DataScope, number> = {
  self: 0,
  group: 1,
  team: 2,
  related: 3,
  all: 4,
};

export interface ProjectAccessInput {
  userId: number;
  permissions: string[];
  scopes: string[];
  pmId: number;
  deleted: boolean;
  memberRole: 'member' | 'observer' | null;
  inScope: boolean;
}

export interface ProjectAccessResult {
  visible: boolean;
  can_manage: boolean;
  show_points: boolean;
}

function isDataScope(value: string): value is DataScope {
  return (
    value === 'self' ||
    value === 'group' ||
    value === 'team' ||
    value === 'related' ||
    value === 'all'
  );
}

/** 判断是否拥有指定权限；'*' 视为拥有全部权限。 */
export function hasPermission(
  permissions: readonly string[],
  code: string,
): boolean {
  return permissions.includes('*') || permissions.includes(code);
}

/** 取数据范围最大值：self < group < team < related < all。 */
export function maxDataScope(scopes: readonly string[]): DataScope {
  let result: DataScope = 'self';
  for (const scope of scopes) {
    if (isDataScope(scope) && SCOPE_RANK[scope] > SCOPE_RANK[result]) {
      result = scope;
    }
  }
  return result;
}

/**
 * 项目访问权限纯函数。判定顺序必须与规格 6.2 一致：
 * 软删 → 全局管理 → PM → 成员 → 数据范围。
 */
export function resolveProjectAccess(
  input: ProjectAccessInput,
): ProjectAccessResult {
  const { userId, permissions, scopes, pmId, deleted, memberRole, inScope } =
    input;

  if (deleted) {
    return { visible: false, can_manage: false, show_points: false };
  }

  if (hasPermission(permissions, 'project.edit')) {
    return { visible: true, can_manage: true, show_points: true };
  }

  if (pmId === userId) {
    return { visible: true, can_manage: true, show_points: true };
  }

  if (memberRole !== null) {
    return {
      visible: true,
      can_manage: false,
      show_points: memberRole === 'member',
    };
  }

  const scope = maxDataScope(scopes);

  if (scope === 'all') {
    return { visible: true, can_manage: false, show_points: false };
  }

  if ((scope === 'group' || scope === 'team') && inScope) {
    return { visible: true, can_manage: false, show_points: false };
  }

  return { visible: false, can_manage: false, show_points: false };
}

```

### apps/api/src/modules/audit/audit.service.ts
```
import { Injectable } from '@nestjs/common';

import { DbService } from '../../db/db.service';
import type { Queryable } from '../../db/types';

/** 审计日志写入条目。 */
export interface AuditEntry {
  actorId?: number | null;
  action: string;
  targetType: string;
  targetId?: string | null;
  before?: unknown;
  after?: unknown;
  reason?: string | null;
  result?: string | null;
  requestId?: string | null;
}

/** 敏感字段名（不区分大小写，递归匹配对象键名）。 */
const SENSITIVE_FIELDS = [
  'password',
  'passwordhash',
  'apikey',
  'apikeyciphertext',
  'secret',
  'token',
  'accesstoken',
  'refreshtoken',
] as const;

const INSERT_AUDIT_SQL = `
  INSERT INTO audit_log
    (actor_id, action, target_type, target_id, before, after, reason, result, request_id)
  VALUES
    ($1, $2, $3, $4, $5, $6, $7, $8, $9)
`;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * 审计服务：在业务事务内写入审计日志。
 * 敏感字段在写入前脱敏为 '***'。
 */
@Injectable()
export class AuditService {
  constructor(private readonly db: DbService) {}

  /**
   * 写入一条审计日志。
   * 若传入 q（事务连接），则使用 q.query；否则使用 DbService.query。
   */
  async write(entry: AuditEntry, q?: Queryable): Promise<void> {
    const queryable = q ?? this.db;
    const before = this.stringifyJsonb(this.redact(entry.before));
    const after = this.stringifyJsonb(this.redact(entry.after));

    await queryable.query(INSERT_AUDIT_SQL, [
      entry.actorId ?? null,
      entry.action,
      entry.targetType,
      entry.targetId ?? null,
      before,
      after,
      entry.reason ?? null,
      entry.result ?? null,
      entry.requestId ?? null,
    ]);
  }

  /**
   * 递归脱敏：对象键名（转为小写）命中敏感字段列表时替换为 '***'。
   */
  private redact(value: unknown): unknown {
    if (Array.isArray(value)) {
      return value.map((item) => this.redact(item));
    }

    if (isRecord(value)) {
      const result: Record<string, unknown> = {};
      for (const [key, item] of Object.entries(value)) {
        const normalizedKey = key.toLowerCase();
        result[key] = SENSITIVE_FIELDS.includes(
          normalizedKey as (typeof SENSITIVE_FIELDS)[number],
        )
          ? '***'
          : this.redact(item);
      }
      return result;
    }

    return value;
  }

  private stringifyJsonb(value: unknown): string | null {
    if (value === undefined || value === null) {
      return null;
    }
    return JSON.stringify(value);
  }
}

```

### apps/api/src/common/clock/clock.ts
```
/**
 * Clock 服务：统一业务时间来源。
 *
 * 业务代码不得直接 new Date() 或 Date.now()，
 * 一律通过 Clock 获取时间，便于测试注入固定时间。
 */

export class Clock {
  private readonly nowFn: () => Date;

  constructor(now?: () => Date) {
    this.nowFn = now ?? (() => new Date());
  }

  /** 返回当前时间（或注入的固定时间）。 */
  now(): Date {
    return this.nowFn();
  }
}

/** 默认 Clock 单例。 */
export const clock = new Clock();

```

### apps/api/src/common/clock/index.ts
```
export { Clock, clock } from './clock.js';

```

### apps/api/src/modules/rbac/permission.service.ts
```
import { Inject, Injectable } from '@nestjs/common';
import { AsyncLocalStorage } from 'node:async_hooks';
import { resolveEffectivePermissions } from '@rdw/shared';
import { DbService } from '../../db/db.service';

type DataScope = 'self' | 'group' | 'team' | 'related' | 'all';

const EFFECTIVE_ROLES_SQL = `
  SELECT r.code AS role_code,
         r.data_scope AS data_scope,
         r.is_immutable AS is_immutable,
         COALESCE(array_agg(p.code ORDER BY p.code) FILTER (WHERE p.id IS NOT NULL), '{}') AS permissions
    FROM (
           SELECT ur.role_id
             FROM user_role ur
            WHERE ur.user_id = $1
           UNION
           SELECT au.primary_role_id
             FROM app_user au
            WHERE au.id = $1
              AND au.primary_role_id IS NOT NULL
         ) assigned
    JOIN role r ON r.id = assigned.role_id AND r.is_active = true
    LEFT JOIN role_permission rp ON rp.role_id = r.id
    LEFT JOIN permission p ON p.id = rp.permission_id
   GROUP BY r.id, r.code, r.data_scope, r.is_immutable
   ORDER BY r.id
`;

const OVERRIDES_SQL = `
  SELECT p.code AS permission_code,
         upo.effect AS effect
    FROM user_permission_override upo
    JOIN permission p ON p.id = upo.permission_id
   WHERE upo.user_id = $1
   ORDER BY upo.id
`;

const SCOPE_OVERRIDE_SQL = `
  SELECT us.scope AS scope
    FROM user_scope_override us
   WHERE us.user_id = $1
   ORDER BY us.id DESC
   LIMIT 1
`;

interface RolePermissionRow {
  role_code: string;
  data_scope: DataScope;
  is_immutable: boolean;
  permissions: string[];
}

interface OverrideRow {
  permission_code: string;
  effect: 'grant' | 'revoke';
}

interface ScopeOverrideRow {
  scope: DataScope;
}

interface EffectivePermissions {
  permissions: string[];
  scopes: string[];
}

interface PermissionContext {
  roles: Array<{
    role: {
      code: string;
      isImmutable?: boolean;
      permissions: string[];
      dataScope: DataScope;
    };
  }>;
  overrides?: Array<{
    permission: string;
    effect: 'grant' | 'revoke';
  }>;
  scopeOverride?: {
    scope: DataScope;
  };
}

type PermissionCache = Map<number, EffectivePermissions>;

/**
 * 权限服务：汇聚用户的角色权限、个人覆盖与数据范围覆盖，
 * 并调用 shared 中的纯函数解析最终有效权限。
 *
 * 服务本身为单例，不保存跨请求缓存。请求级缓存通过 AsyncLocalStorage 提供；
 * AuthGuard 会在每个请求的 canActivate 中运行一次 PermissionService.runInRequestContext，
 * 同一请求内的多次 getEffectivePermissions 调用共享同一缓存。
 */
@Injectable()
export class PermissionService {
  private readonly requestCache = new AsyncLocalStorage<PermissionCache>();

  constructor(@Inject(DbService) private readonly db: DbService) {}

  async getEffectivePermissions(
    userId: number,
  ): Promise<EffectivePermissions> {
    const cache = this.requestCache.getStore();
    const cached = cache?.get(userId);
    if (cached) {
      return cached;
    }

    const effective = await this.loadEffectivePermissions(userId);
    cache?.set(userId, effective);
    return effective;
  }

  async getCurrentUserContext(
    userId: number,
  ): Promise<{ userId: number; permissions: string[]; scopes: string[] }> {
    const effective = await this.getEffectivePermissions(userId);
    return {
      userId,
      permissions: effective.permissions,
      scopes: effective.scopes,
    };
  }

  runInRequestContext<T>(fn: () => Promise<T>): Promise<T> {
    return this.requestCache.run(new Map(), fn);
  }

  private async loadEffectivePermissions(
    userId: number,
  ): Promise<EffectivePermissions> {
    const [roleRows, overrideRows, scopeRows] = await Promise.all([
      this.db.query<RolePermissionRow>(EFFECTIVE_ROLES_SQL, [userId]),
      this.db.query<OverrideRow>(OVERRIDES_SQL, [userId]),
      this.db.query<ScopeOverrideRow>(SCOPE_OVERRIDE_SQL, [userId]),
    ]);

    const context: PermissionContext = {
      roles: roleRows.rows.map((row) => ({
        role: {
          code: row.role_code,
          isImmutable: row.is_immutable,
          permissions: row.permissions,
          dataScope: row.data_scope,
        },
      })),
      overrides: overrideRows.rows.map((row) => ({
        permission: row.permission_code,
        effect: row.effect,
      })),
      scopeOverride: scopeRows.rows[0]
        ? { scope: scopeRows.rows[0].scope }
        : undefined,
    };

    const resolved = resolveEffectivePermissions(context);

    return {
      permissions: [...resolved.permissions].sort(),
      scopes: [resolved.dataScope],
    };
  }
}

```

### apps/api/src/common/errors/app-error.ts
```
import {
  ERROR_MESSAGES_ZH,
  type ErrorCode,
} from '@rdw/shared';

export class AppError extends Error {
  readonly code: ErrorCode;
  readonly details?: unknown;
  /** 可选：覆盖该错误码的默认 HTTP 状态（个别契约把校验失败定义为 422）。 */
  readonly httpStatus?: number;

  constructor(
    code: ErrorCode,
    message?: string,
    details?: unknown,
    httpStatus?: number,
  ) {
    super(message ?? ERROR_MESSAGES_ZH[code]);
    this.name = 'AppError';
    this.code = code;
    this.details = details;
    this.httpStatus = httpStatus;
  }
}

```

### apps/api/src/db/db.service.ts
```
import { Inject, Injectable, OnModuleDestroy } from '@nestjs/common';
import { AsyncLocalStorage } from 'node:async_hooks';
import type { Pool, PoolClient } from 'pg';
import { DB_POOL } from './db.tokens';
import type { Queryable } from './types';

/**
 * 数据库服务：封装连接池查询与事务。
 * - query(text, params)：只接受参数化查询。
 * - tx(fn)：开启事务，异常回滚后重抛；嵌套调用复用同一连接，不再 BEGIN。
 */
@Injectable()
export class DbService implements OnModuleDestroy {
  private readonly txStorage = new AsyncLocalStorage<PoolClient>();

  constructor(@Inject(DB_POOL) private readonly pool: Pool) {}

  /** 执行参数化查询。 */
  async query<T extends import('pg').QueryResultRow = import('pg').QueryResultRow>(
    text: string,
    params?: readonly unknown[],
  ): Promise<import('pg').QueryResult<T>> {
    const client = this.txStorage.getStore();
    if (client) {
      return client.query<T>(text, params as unknown[] | undefined);
    }
    return this.pool.query<T>(text, params as unknown[] | undefined);
  }

  /**
   * 在事务中执行 fn。
   * 嵌套调用时复用外层事务连接，直接执行 fn，不再 BEGIN/COMMIT。
   */
  async tx<T>(fn: (q: Queryable) => Promise<T>): Promise<T> {
    const existing = this.txStorage.getStore();
    if (existing) {
      return fn(existing);
    }

    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const result = await this.txStorage.run(client, () => fn(client));
      await client.query('COMMIT');
      return result;
    } catch (error) {
      try {
        await client.query('ROLLBACK');
      } catch {
        // 回滚失败时保留原始错误，避免掩盖业务异常。
      }
      throw error;
    } finally {
      client.release();
    }
  }

  /** 健康检查：执行 SELECT 1，成功返回 true。 */
  async ping(): Promise<boolean> {
    try {
      await this.pool.query('SELECT 1');
      return true;
    } catch {
      return false;
    }
  }

  /** 模块销毁时关闭连接池。 */
  async onModuleDestroy(): Promise<void> {
    await this.pool.end();
  }
}

```

### apps/api/test/helpers/test-app.ts
```
import { randomBytes } from 'node:crypto';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import pg from 'pg';
import { createApp } from '../../src/main';

type InjectOptions = Exclude<Parameters<NestFastifyApplication['inject']>[0], string | undefined>;

/** 测试注入响应：仅约束 fixture 中需要使用的字段。 */
export interface TestInjectionResponse {
  statusCode: number;
  headers: Record<string, string | string[] | undefined>;
  body: string;
  json<T>(): T;
}

/** 测试仅需要 Fastify inject 能力，这里定义最小接口。 */
interface FastifyInjector {
  inject: (options: InjectOptions) => Promise<TestInjectionResponse>;
}

function isFastifyInjector(value: unknown): value is FastifyInjector {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as { inject?: unknown };
  return typeof candidate.inject === 'function';
}

/** 测试应用句柄：Nest 应用、Fastify inject 便捷方法和 close。 */
export interface TestApp {
  app: NestFastifyApplication;
  inject: (options: InjectOptions) => Promise<TestInjectionResponse>;
  close: () => Promise<void>;
}

const TEST_ENV_KEYS = ['DATABASE_URL', 'JWT_SECRET', 'APP_SECRET', 'NODE_ENV'] as const;
type TestEnvKey = (typeof TEST_ENV_KEYS)[number];

interface EnvSnapshot {
  key: TestEnvKey;
  value: string | undefined;
}

function captureEnv(): EnvSnapshot[] {
  return TEST_ENV_KEYS.map((key) => ({ key, value: process.env[key] }));
}

function restoreEnv(snapshots: EnvSnapshot[]): void {
  for (const { key, value } of snapshots) {
    if (value === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = value;
    }
  }
}

/**
 * 创建测试用 Nest 应用实例。
 * 设置测试所需环境变量（随机假密钥，避免硬编码），返回可注入请求的 app。
 * close() 会恢复原环境变量，避免测试间相互污染。
 */
export async function createTestApp(options: {
  databaseUrl: string;
  /** 默认把库标记为已初始化，让初始化门禁放行业务接口；测门禁本身时传 false。 */
  initialized?: boolean;
}): Promise<TestApp> {
  const envSnapshots = captureEnv();

  process.env.DATABASE_URL = options.databaseUrl;
  process.env.JWT_SECRET = randomBytes(32).toString('hex');
  process.env.APP_SECRET = randomBytes(32).toString('hex');
  process.env.NODE_ENV = 'test';

  if (options.initialized !== false) {
    const pool = new pg.Pool({ connectionString: options.databaseUrl });
    try {
      await pool.query(
        `INSERT INTO system_setting (key, value)
         VALUES ('init.completed', $1::jsonb)
         ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
        [JSON.stringify({ initialized: true, version: 'baseline', appliedAt: new Date(0).toISOString() })],
      );
    } finally {
      await pool.end();
    }
  }

  let app: NestFastifyApplication;
  try {
    app = await createApp();
  } catch (error) {
    restoreEnv(envSnapshots);
    throw error;
  }

  try {
    const fastify: unknown = app.getHttpAdapter().getInstance();
    if (!isFastifyInjector(fastify)) {
      throw new Error('Fastify 实例不支持 inject，无法创建测试应用');
    }

    return {
      app,
      inject: (injectOptions) => fastify.inject(injectOptions),
      close: async () => {
        try {
          await app.close();
        } finally {
          restoreEnv(envSnapshots);
        }
      },
    };
  } catch (error) {
    await app.close().catch(() => undefined);
    restoreEnv(envSnapshots);
    throw error;
  }
}

```

### apps/api/src/modules/tasks/crud/tasks-crud.dto.ts
```
import { z } from 'zod';

const dateStringSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, {
  message: '日期格式应为 YYYY-MM-DD',
});

const monthSchema = z.string().regex(/^\d{4}-\d{2}$/, {
  message: '月份格式应为 YYYY-MM',
});

const planDaysSchema = z
  .number()
  .positive()
  .refine((value) => Math.abs(value * 2 - Math.round(value * 2)) < 1e-9, {
    message: '计划人天必须按 0.5 步进',
  });

const dodItemSchema = z.object({
  name: z.string().min(1).max(200),
  criteria: z.string().min(1).max(2000),
  evidence: z.string().min(1).max(2000),
});

const monthAllocItemSchema = z.object({
  month: monthSchema,
  plan_days: planDaysSchema,
});

export const TaskIdParamSchema = z.coerce.number().int().positive();

export const CreateTaskDtoSchema = z
  .object({
    title: z.string().min(1).max(200),
    category: z.enum(['A', 'B', 'C', 'D', 'W4']),
    work_type_code: z.string().min(1).max(50),
    priority: z.enum(['P0', 'P1', 'P2', 'P3']),
    owner_id: z.number().int().positive(),
    start_date: dateStringSchema,
    due_date: dateStringSchema,
    plan_days: planDaysSchema,
    dod: z.array(dodItemSchema),
    is_cross_month: z.boolean().default(false),
    month_allocs: z.array(monthAllocItemSchema).optional(),
    project_id: z.number().int().positive().nullable().optional(),
  })
  .refine((data) => data.start_date <= data.due_date, {
    message: '开始日期不能晚于截止日期',
    path: ['start_date'],
  })
  .refine(
    (data) => {
      if (data.is_cross_month) {
        if (!data.month_allocs || data.month_allocs.length === 0) {
          return false;
        }
        const sum = data.month_allocs.reduce(
          (total, item) => total + item.plan_days,
          0,
        );
        return Math.abs(sum - data.plan_days) < 1e-9;
      }

      if (data.month_allocs && data.month_allocs.length > 0) {
        return false;
      }
      return true;
    },
    {
      message:
        '跨月任务必须提供 month_allocs 且各月人天之和等于 plan_days；非跨月任务不能提供 month_allocs',
      path: ['month_allocs'],
    },
  );

export type CreateTaskDto = z.infer<typeof CreateTaskDtoSchema>;

export const UpdateTaskDtoSchema = z
  .object({
    title: z.string().min(1).max(200).optional(),
    priority: z.enum(['P0', 'P1', 'P2', 'P3']).optional(),
    progress: z.number().int().min(0).max(100).optional(),
    dod: z.array(dodItemSchema).optional(),
    project_id: z.number().int().positive().nullable().optional(),
    owner_id: z.number().int().positive().optional(),
    start_date: dateStringSchema.optional(),
    due_date: dateStringSchema.optional(),
    plan_days: planDaysSchema.optional(),
    is_cross_month: z.boolean().optional(),
    month_allocs: z.array(monthAllocItemSchema).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: '至少需要提供一个字段',
  })
  .refine(
    (data) => {
      if (
        data.start_date !== undefined &&
        data.due_date !== undefined &&
        data.start_date > data.due_date
      ) {
        return false;
      }

      if (
        data.is_cross_month === true &&
        data.plan_days !== undefined &&
        data.month_allocs !== undefined
      ) {
        const sum = data.month_allocs.reduce(
          (total, item) => total + item.plan_days,
          0,
        );
        return Math.abs(sum - data.plan_days) < 1e-9;
      }

      return true;
    },
    {
      message: '跨月任务的 month_allocs 各月人天之和必须等于 plan_days',
      path: ['month_allocs'],
    },
  );

export type UpdateTaskDto = z.infer<typeof UpdateTaskDtoSchema>;

```

## 你上一轮写入、当前工作树中的文件（在此基础上修改，输出时仍给整文件）
### apps/api/src/modules/tasks/crud/tasks-crud.repository.ts
```
import { Injectable } from '@nestjs/common';

import type { Queryable } from '../../../db/types';
import {
  buildScopeClause,
  type ScopeColumns,
  type ScopeContext,
} from '../../rbac/scope';

export interface WorkTypeTaskRecord {
  code: string;
  category: string;
  name: string;
  fixed_points: number;
  default_days: number;
  accept_mode: string;
}

export interface DodTemplateRecord {
  name: string;
  deliverables: string;
  criteria: string;
  evidence_req: string;
}

export interface TaskRecord {
  id: number;
  task_no: string;
  title: string;
  owner_id: number;
  project_id: number | null;
  category: string;
  work_type_code: string;
  work_type_snapshot: WorkTypeTaskRecord;
  fixed_points: number;
  priority: string;
  status: string;
  start_date: string;
  due_date: string;
  plan_days: number;
  progress: number;
  dod_snapshot: unknown;
  is_cross_month: boolean;
  is_sampled: boolean;
  source_type: string | null;
  source_id: number | null;
  created_by: number;
  period_id: number;
  created_at: Date;
  updated_at: Date;
}

export interface TaskMonthAllocRecord {
  month: string;
  plan_days: number;
  prepaid_points: number;
  settled: boolean;
}

export interface TaskMonthAllocInput {
  month: string;
  plan_days: number;
  prepaid_points: number;
}

export interface TaskCreateInput {
  task_no: string;
  title: string;
  owner_id: number;
  project_id?: number | null;
  category: string;
  work_type_code: string;
  work_type_snapshot: WorkTypeTaskRecord;
  fixed_points: number;
  priority: string;
  status: string;
  start_date: string;
  due_date: string;
  plan_days: number;
  progress: number;
  dod_snapshot: unknown;
  is_cross_month: boolean;
  is_sampled: boolean;
  source_type?: string | null;
  source_id?: number | null;
  created_by: number;
  period_id: number;
}

export interface TaskUpdateInput {
  title?: string;
  priority?: string;
  progress?: number;
  dod_snapshot?: unknown;
  project_id?: number | null;
  start_date?: string;
  due_date?: string;
  plan_days?: number;
  is_cross_month?: boolean;
  period_id?: number;
}

export interface OwnerOptionRow {
  id: number;
  display_name: string;
  org_unit_name: string | null;
  roles: string[];
}

export interface ProjectLinkRow {
  id: number;
  status: string;
  pm_id: number;
  deleted_at: Date | null;
  member_role: 'member' | 'observer' | null;
}

const TASK_COLUMNS = `
  id,
  task_no,
  title,
  owner_id,
  project_id,
  category,
  work_type_code,
  work_type_snapshot,
  fixed_points,
  priority,
  status,
  start_date,
  due_date,
  plan_days,
  progress,
  dod_snapshot,
  is_cross_month,
  is_sampled,
  source_type,
  source_id,
  created_by,
  period_id,
  created_at,
  updated_at
`;

const TASK_SCOPE_COLUMNS: ScopeColumns = {
  ownerCol: 'owner_id',
  groupCol: 'owner_id',
  teamCol: 'owner_id',
};

const INSERT_TASK_SQL = `
  INSERT INTO task (
    task_no,
    title,
    owner_id,
    project_id,
    category,
    work_type_code,
    work_type_snapshot,
    fixed_points,
    priority,
    status,
    start_date,
    due_date,
    plan_days,
    progress,
    dod_snapshot,
    is_cross_month,
    is_sampled,
    source_type,
    source_id,
    created_by,
    period_id
  ) VALUES (
    $1, $2, $3, $4, $5, $6,
    $7::jsonb, $8, $9, $10, $11, $12,
    $13, $14, $15::jsonb, $16, $17,
    $18, $19, $20, $21
  )
  RETURNING ${TASK_COLUMNS}
`;

const SELECT_WORK_TYPE_SQL = `
  SELECT code, category, name, fixed_points, default_days, accept_mode
    FROM work_type
   WHERE code = $1
     AND is_active = true
   LIMIT 1
`;

const SELECT_DEFAULT_DOD_SQL = `
  SELECT name, deliverables, criteria, evidence_req
    FROM dod_template
   WHERE work_type_code = $1
     AND is_default = true
   ORDER BY id
   LIMIT 1
`;

const SELECT_PERIOD_ID_SQL = `
  SELECT id
    FROM period
   WHERE month = $1
   LIMIT 1
`;

const DIRECT_GROUP_USER_IDS_SQL = `
  WITH me AS (
    SELECT COALESCE(org_unit_id, -1) AS org_unit_id
      FROM app_user
     WHERE id = $1
  ),
  direct_units AS (
    SELECT org_unit_id AS id
      FROM me
    UNION
    SELECT child.id
      FROM org_unit child
      JOIN me ON child.parent_id = me.org_unit_id
  )
  SELECT DISTINCT u.id
    FROM app_user u
    JOIN direct_units du ON u.org_unit_id = du.id
`;

const TEAM_USER_IDS_SQL = `
  WITH RECURSIVE unit_tree AS (
    SELECT me.org_unit_id AS id
      FROM app_user me
     WHERE me.id = $1
       AND me.org_unit_id IS NOT NULL
    UNION ALL
    SELECT child.id
      FROM org_unit child
      JOIN unit_tree parent ON child.parent_id = parent.id
  )
  SELECT DISTINCT u.id
    FROM app_user u
    JOIN unit_tree t ON u.org_unit_id = t.id
`;

const ROLE_CODES_SQL = `
  SELECT r.code
    FROM role r
    JOIN user_role ur ON ur.role_id = r.id
   WHERE ur.user_id = $1
`;

const SELECT_OWNER_OPTIONS_SELF_SQL = `
  SELECT u.id,
         u.display_name,
         ou.name AS org_unit_name,
         COALESCE(array_agg(r.code ORDER BY r.code) FILTER (WHERE r.code IS NOT NULL), '{}') AS roles
    FROM app_user u
    LEFT JOIN org_unit ou ON ou.id = u.org_unit_id
    LEFT JOIN user_role ur ON ur.user_id = u.id
    LEFT JOIN role r ON r.id = ur.role_id
   WHERE u.status = 'active'
     AND u.id = $1
   GROUP BY u.id, u.display_name, ou.name
   ORDER BY u.display_name
`;

const SELECT_OWNER_OPTIONS_BY_IDS_SQL = `
  SELECT u.id,
         u.display_name,
         ou.name AS org_unit_name,
         COALESCE(array_agg(r.code ORDER BY r.code) FILTER (WHERE r.code IS NOT NULL), '{}') AS roles
    FROM app_user u
    LEFT JOIN org_unit ou ON ou.id = u.org_unit_id
    LEFT JOIN user_role ur ON ur.user_id = u.id
    LEFT JOIN role r ON r.id = ur.role_id
   WHERE u.status = 'active'
     AND u.id = ANY($1::bigint[])
   GROUP BY u.id, u.display_name, ou.name
   ORDER BY u.display_name
`;

const SELECT_ACTIVE_OWNER_OPTIONS_SQL = `
  SELECT u.id,
         u.display_name,
         ou.name AS org_unit_name,
         COALESCE(array_agg(r.code ORDER BY r.code) FILTER (WHERE r.code IS NOT NULL), '{}') AS roles
    FROM app_user u
    LEFT JOIN org_unit ou ON ou.id = u.org_unit_id
    LEFT JOIN user_role ur ON ur.user_id = u.id
    LEFT JOIN role r ON r.id = ur.role_id
   WHERE u.status = 'active'
   GROUP BY u.id, u.display_name, ou.name
   ORDER BY u.display_name
`;

const SELECT_MONTH_ALLOCS_SQL = `
  SELECT month, plan_days, prepaid_points, settled
    FROM task_month_alloc
   WHERE task_id = $1
   ORDER BY month
`;

const DELETE_MONTH_ALLOCS_SQL = `
  DELETE FROM task_month_alloc
   WHERE task_id = $1
`;

const INSERT_MONTH_ALLOCS_SQL = `
  INSERT INTO task_month_alloc (task_id, month, plan_days, prepaid_points, settled)
  SELECT $1,
         input.month,
         input.plan_days,
         input.prepaid_points,
         false
    FROM unnest($2::text[], $3::numeric[], $4::numeric[])
      AS input(month, plan_days, prepaid_points)
`;

const SELECT_PROJECT_LINK_ROW_SQL = `
  SELECT p.id,
         p.status,
         p.pm_id,
         p.deleted_at,
         pm.member_role
    FROM project p
    LEFT JOIN project_member pm
      ON pm.project_id = p.id
     AND pm.user_id = $2
   WHERE p.id = $1
   LIMIT 1
`;

const COUNT_PROJECT_NON_CANCELLED_TASKS_SQL = `
  SELECT count(*)::int AS count
    FROM task
   WHERE project_id = $1
     AND status <> 'cancelled'
`;

function taskSelectSql(
  scope: ReturnType<typeof buildScopeClause>,
  forUpdate: boolean,
): string {
  return `SELECT ${TASK_COLUMNS}
    FROM task
   WHERE id = $1
     AND (${scope.sql})${forUpdate ? '\n   FOR UPDATE' : ''}`;
}

@Injectable()
export class TasksCrudRepository {
  async findWorkType(
    q: Queryable,
    workTypeCode: string,
  ): Promise<WorkTypeTaskRecord | null> {
    const result = await q.query<WorkTypeTaskRecord>(SELECT_WORK_TYPE_SQL, [
      workTypeCode,
    ]);
    return result.rows[0] ?? null;
  }

  async findDefaultDodTemplate(
    q: Queryable,
    workTypeCode: string,
  ): Promise<DodTemplateRecord | null> {
    const result = await q.query<DodTemplateRecord>(SELECT_DEFAULT_DOD_SQL, [
      workTypeCode,
    ]);
    return result.rows[0] ?? null;
  }

  async findPeriodIdByMonth(q: Queryable, month: string): Promise<number | null> {
    const result = await q.query<{ id: number }>(SELECT_PERIOD_ID_SQL, [month]);
    return result.rows[0]?.id ?? null;
  }

  async nextTaskNo(q: Queryable, category: string): Promise<number> {
    await q.query('SELECT pg_advisory_xact_lock(hashtext($1))', [category]);
    const result = await q.query<{ next: number }>(
      `SELECT count(*)::int + 1 AS next
         FROM task
        WHERE category = $1`,
      [category],
    );
    return result.rows[0]?.next ?? 1;
  }

  async createTask(q: Queryable, input: TaskCreateInput): Promise<TaskRecord> {
    const result = await q.query<TaskRecord>(INSERT_TASK_SQL, [
      input.task_no,
      input.title,
      input.owner_id,
      input.project_id ?? null,
      input.category,
      input.work_type_code,
      JSON.stringify(input.work_type_snapshot),
      input.fixed_points,
      input.priority,
      input.status,
      input.start_date,
      input.due_date,
      input.plan_days,
      input.progress,
      JSON.stringify(input.dod_snapshot),
      input.is_cross_month,
      input.is_sampled,
      input.source_type ?? null,
      input.source_id ?? null,
      input.created_by,
      input.period_id,
    ]);
    const row = result.rows[0];
    if (!row) {
      throw new Error('创建任务失败');
    }
    return row;
  }

  async findTaskByIdVisible(
    q: Queryable,
    id: number,
    scopeCtx: ScopeContext,
  ): Promise<TaskRecord | null> {
    const scope = buildScopeClause(scopeCtx, TASK_SCOPE_COLUMNS, 2);
    const result = await q.query<TaskRecord>(taskSelectSql(scope, false), [
      id,
      ...scope.params,
    ]);
    return result.rows[0] ?? null;
  }

  async findTaskByIdVisibleForUpdate(
    q: Queryable,
    id: number,
    scopeCtx: ScopeContext,
  ): Promise<TaskRecord | null> {
    const scope = buildScopeClause(scopeCtx, TASK_SCOPE_COLUMNS, 2);
    const result = await q.query<TaskRecord>(taskSelectSql(scope, true), [
      id,
      ...scope.params,
    ]);
    return result.rows[0] ?? null;
  }

  async updateTask(
    q: Queryable,
    id: number,
    updates: TaskUpdateInput,
    now: Date,
  ): Promise<TaskRecord> {
    const sets: string[] = [];
    const params: unknown[] = [id];

    const pushSet = (column: string, value: unknown): void => {
      params.push(value);
      sets.push(`${column} = $${params.length}`);
    };

    if (updates.title !== undefined) {
      pushSet('title', updates.title);
    }
    if (updates.priority !== undefined) {
      pushSet('priority', updates.priority);
    }
    if (updates.progress !== undefined) {
      pushSet('progress', updates.progress);
    }
    if (updates.project_id !== undefined) {
      pushSet('project_id', updates.project_id);
    }
    if (updates.start_date !== undefined) {
      pushSet('start_date', updates.start_date);
    }
    if (updates.due_date !== undefined) {
      pushSet('due_date', updates.due_date);
    }
    if (updates.plan_days !== undefined) {
      pushSet('plan_days', updates.plan_days);
    }
    if (updates.is_cross_month !== undefined) {
      pushSet('is_cross_month', updates.is_cross_month);
    }
    if (updates.period_id !== undefined) {
      pushSet('period_id', updates.period_id);
    }
    if (updates.dod_snapshot !== undefined) {
      params.push(JSON.stringify(updates.dod_snapshot));
      sets.push(`dod_snapshot = $${params.length}::jsonb`);
    }

    params.push(now);
    sets.push(`updated_at = $${params.length}`);

    const sql = `UPDATE task
       SET ${sets.join(',\n           ')}
     WHERE id = $1
     RETURNING ${TASK_COLUMNS}`;

    const result = await q.query<TaskRecord>(sql, params);
    const row = result.rows[0];
    if (!row) {
      throw new Error('更新任务失败');
    }
    return row;
  }

  async listMonthAllocs(
    q: Queryable,
    taskId: number,
  ): Promise<TaskMonthAllocRecord[]> {
    const result = await q.query<TaskMonthAllocRecord>(SELECT_MONTH_ALLOCS_SQL, [
      taskId,
    ]);
    return result.rows;
  }

  async deleteMonthAllocs(q: Queryable, taskId: number): Promise<void> {
    await q.query(DELETE_MONTH_ALLOCS_SQL, [taskId]);
  }

  async insertMonthAllocs(
    q: Queryable,
    taskId: number,
    allocs: TaskMonthAllocInput[],
  ): Promise<void> {
    await q.query(INSERT_MONTH_ALLOCS_SQL, [
      taskId,
      allocs.map((item) => item.month),
      allocs.map((item) => item.plan_days),
      allocs.map((item) => item.prepaid_points),
    ]);
  }

  async listDirectGroupUserIds(q: Queryable, userId: number): Promise<number[]> {
    const result = await q.query<{ id: number }>(DIRECT_GROUP_USER_IDS_SQL, [
      userId,
    ]);
    return result.rows.map((row) => row.id);
  }

  async listTeamUserIds(q: Queryable, userId: number): Promise<number[]> {
    const result = await q.query<{ id: number }>(TEAM_USER_IDS_SQL, [userId]);
    return result.rows.map((row) => row.id);
  }

  async findRoleCodesByUser(q: Queryable, userId: number): Promise<string[]> {
    const result = await q.query<{ code: string }>(ROLE_CODES_SQL, [userId]);
    return result.rows.map((row) => row.code);
  }

  async findOwnerOptionsSelf(
    q: Queryable,
    userId: number,
  ): Promise<OwnerOptionRow[]> {
    const result = await q.query<OwnerOptionRow>(SELECT_OWNER_OPTIONS_SELF_SQL, [
      userId,
    ]);
    return result.rows;
  }

  async findOwnerOptionsByIds(
    q: Queryable,
    userIds: number[],
  ): Promise<OwnerOptionRow[]> {
    const result = await q.query<OwnerOptionRow>(
      SELECT_OWNER_OPTIONS_BY_IDS_SQL,
      [userIds],
    );
    return result.rows;
  }

  async findActiveOwnerOptions(q: Queryable): Promise<OwnerOptionRow[]> {
    const result = await q.query<OwnerOptionRow>(SELECT_ACTIVE_OWNER_OPTIONS_SQL);
    return result.rows;
  }

  async findProjectLinkRow(
    q: Queryable,
    projectId: number,
    ownerId: number,
  ): Promise<ProjectLinkRow | null> {
    const result = await q.query<ProjectLinkRow>(SELECT_PROJECT_LINK_ROW_SQL, [
      projectId,
      ownerId,
    ]);
    return result.rows[0] ?? null;
  }

  async countProjectNonCancelledTasks(
    q: Queryable,
    projectId: number,
  ): Promise<number> {
    const result = await q.query<{ count: number }>(
      COUNT_PROJECT_NON_CANCELLED_TASKS_SQL,
      [projectId],
    );
    return result.rows[0]?.count ?? 0;
  }
}

```

### apps/api/src/modules/tasks/crud/tasks-crud.service.ts
```
import { Injectable } from '@nestjs/common';
import { prepayPlan, round1 } from '@rdw/shared';

import { AppError } from '../../../common/errors/app-error';
import { Clock } from '../../../common/clock';
import { DbService } from '../../../db/db.service';
import type { Queryable } from '../../../db/types';
import { AuditService } from '../../audit/audit.service';
import { PermissionService } from '../../rbac/permission.service';
import type { Scope, ScopeContext } from '../../rbac/scope';
import {
  TasksCrudRepository,
  type OwnerOptionRow,
  type TaskCreateInput,
  type TaskMonthAllocInput,
  type TaskMonthAllocRecord,
  type TaskRecord,
  type TaskUpdateInput,
  type WorkTypeTaskRecord,
} from './tasks-crud.repository';
import type { CreateTaskDto, UpdateTaskDto } from './tasks-crud.dto';

export interface Actor {
  id: number;
}

export interface TaskDetail extends TaskRecord {
  month_allocs: TaskMonthAllocRecord[];
}

const SCOPE_RANK: Record<Scope, number> = {
  self: 0,
  group: 1,
  team: 2,
  related: 3,
  all: 4,
};

const EPSILON = 1e-9;

function isScope(value: string): value is Scope {
  return (
    value === 'self' ||
    value === 'group' ||
    value === 'team' ||
    value === 'related' ||
    value === 'all'
  );
}

function isUniqueViolation(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) {
    return false;
  }
  const code = (error as { code?: unknown }).code;
  return code === '23505';
}

type DodItem = {
  name: string;
  criteria: string;
  evidence: string;
};

type ProjectLinkCheckMode = 'full' | 'status-only';

interface ProjectLinkCheckInput {
  projectId: number;
  ownerId: number;
  category: string;
  mode: ProjectLinkCheckMode;
}

@Injectable()
export class TasksCrudService {
  constructor(
    private readonly repository: TasksCrudRepository,
    private readonly permissionService: PermissionService,
    private readonly auditService: AuditService,
    private readonly db: DbService,
    private readonly clock: Clock,
  ) {}

  async create(dto: CreateTaskDto, actor: Actor): Promise<TaskDetail> {
    const scopeCtx = await this.resolveScopeFromContext(actor.id);
    this.assertCanSetOwner(scopeCtx, dto.owner_id);

    await this.assertRoleCanCreateCategory(actor.id, dto.category, this.db);

    const workType = await this.repository.findWorkType(
      this.db,
      dto.work_type_code,
    );
    if (!workType) {
      throw new AppError('NOT_FOUND', '工作类型不存在或已停用');
    }

    const periodId = await this.repository.findPeriodIdByMonth(
      this.db,
      dto.start_date.slice(0, 7),
    );
    if (!periodId) {
      throw new AppError('VALIDATION_FAILED', '任务开始月份尚未创建周期');
    }

    const dodSnapshot = await this.resolveDodSnapshot(
      this.db,
      dto.category,
      dto.work_type_code,
      dto.dod,
    );

    const workTypeSnapshot: WorkTypeTaskRecord = {
      code: workType.code,
      category: workType.category,
      name: workType.name,
      fixed_points: workType.fixed_points,
      default_days: workType.default_days,
      accept_mode: workType.accept_mode,
    };

    let monthAllocs: TaskMonthAllocInput[] = [];
    if (dto.is_cross_month) {
      if (!dto.month_allocs || dto.month_allocs.length === 0) {
        throw new AppError(
          'VALIDATION_FAILED',
          '跨月任务必须提供 month_allocs',
        );
      }

      const prepay = prepayPlan(
        workType.fixed_points,
        dto.plan_days,
        dto.month_allocs.map((item) => item.plan_days),
      );
      if (prepay.totalPrepaid > round1(workType.fixed_points * 0.8) + EPSILON) {
        throw new AppError('VALIDATION_FAILED', '跨月预分超过任务总分 80% 上限');
      }

      monthAllocs = dto.month_allocs.map((item, index) => ({
        month: item.month,
        plan_days: item.plan_days,
        prepaid_points: prepay.months[index] ?? 0,
      }));
    }

    if (dto.project_id !== undefined && dto.project_id !== null) {
      await this.assertProjectLinkValid(this.db, actor, {
        projectId: dto.project_id,
        ownerId: dto.owner_id,
        category: dto.category,
        mode: 'full',
      });
    }

    const input: TaskCreateInput = {
      task_no: '',
      title: dto.title,
      owner_id: dto.owner_id,
      project_id: dto.project_id ?? null,
      category: dto.category,
      work_type_code: dto.work_type_code,
      work_type_snapshot: workTypeSnapshot,
      fixed_points: workType.fixed_points,
      priority: dto.priority,
      status: 'draft',
      start_date: dto.start_date,
      due_date: dto.due_date,
      plan_days: dto.plan_days,
      progress: 0,
      dod_snapshot: dodSnapshot,
      is_cross_month: dto.is_cross_month,
      is_sampled: false,
      source_type: null,
      source_id: null,
      created_by: actor.id,
      period_id: periodId,
    };

    return this.insertWithRetry(input, monthAllocs, actor);
  }

  async update(
    id: number,
    dto: UpdateTaskDto,
    actor: Actor,
  ): Promise<TaskDetail> {
    return this.db.tx(async (q) => {
      const scopeCtx = await this.resolveScopeFromContext(actor.id, q);
      const existing = await this.repository.findTaskByIdVisibleForUpdate(
        q,
        id,
        scopeCtx,
      );
      if (!existing) {
        throw new AppError('NOT_FOUND', '任务不存在或无权访问');
      }

      if (dto.owner_id !== undefined) {
        throw new AppError('RULE_TASK_STATE_INVALID', '任务负责人不可修改');
      }

      this.assertLockedFields(existing, dto);

      const newStartDate = dto.start_date ?? existing.start_date;
      const newDueDate = dto.due_date ?? existing.due_date;
      if (newStartDate > newDueDate) {
        throw new AppError('VALIDATION_FAILED', '开始日期不能晚于截止日期');
      }

      let periodId = existing.period_id;
      if (dto.start_date !== undefined) {
        const found = await this.repository.findPeriodIdByMonth(
          q,
          dto.start_date.slice(0, 7),
        );
        if (!found) {
          throw new AppError('VALIDATION_FAILED', '任务开始月份尚未创建周期');
        }
        periodId = found;
      }

      const newIsCrossMonth = dto.is_cross_month ?? existing.is_cross_month;
      const newPlanDays = dto.plan_days ?? existing.plan_days;

      if (
        !newIsCrossMonth &&
        dto.month_allocs !== undefined &&
        dto.month_allocs.length > 0
      ) {
        throw new AppError(
          'VALIDATION_FAILED',
          '非跨月任务不能提供 month_allocs',
        );
      }

      let nextDod = existing.dod_snapshot;
      if (dto.dod !== undefined) {
        nextDod = await this.resolveDodSnapshot(
          q,
          existing.category,
          existing.work_type_code,
          dto.dod,
        );
      }

      const updates: TaskUpdateInput = {};
      if (dto.title !== undefined) updates.title = dto.title;
      if (dto.priority !== undefined) updates.priority = dto.priority;
      if (dto.progress !== undefined) updates.progress = dto.progress;
      if (dto.project_id !== undefined) updates.project_id = dto.project_id;
      if (dto.start_date !== undefined) updates.start_date = dto.start_date;
      if (dto.due_date !== undefined) updates.due_date = dto.due_date;
      if (dto.plan_days !== undefined) updates.plan_days = dto.plan_days;
      if (dto.is_cross_month !== undefined) {
        updates.is_cross_month = dto.is_cross_month;
      }
      updates.period_id = periodId;
      updates.dod_snapshot = nextDod;

      const existingAllocs = await this.repository.listMonthAllocs(q, id);
      let monthAllocs: TaskMonthAllocInput[] = [];
      if (newIsCrossMonth) {
        const allocInput =
          dto.month_allocs ??
          existingAllocs.map((item) => ({
            month: item.month,
            plan_days: item.plan_days,
            prepaid_points: 0,
          }));

        if (allocInput.length === 0) {
          throw new AppError(
            'VALIDATION_FAILED',
            '跨月任务必须提供 month_allocs',
          );
        }

        const allocSum = allocInput.reduce(
          (total, item) => total + item.plan_days,
          0,
        );
        if (Math.abs(allocSum - newPlanDays) > EPSILON) {
          throw new AppError(
            'VALIDATION_FAILED',
            '跨月任务各月人天之和必须等于 plan_days',
          );
        }

        const prepay = prepayPlan(
          existing.fixed_points,
          newPlanDays,
          allocInput.map((item) => item.plan_days),
        );
        if (
          prepay.totalPrepaid >
          round1(existing.fixed_points * 0.8) + EPSILON
        ) {
          throw new AppError(
            'VALIDATION_FAILED',
            '跨月预分超过任务总分 80% 上限',
          );
        }

        monthAllocs = allocInput.map((item, index) => ({
          month: item.month,
          plan_days: item.plan_days,
          prepaid_points: prepay.months[index] ?? 0,
        }));
      }

      if (dto.project_id !== undefined && dto.project_id !== null) {
        const mode: ProjectLinkCheckMode =
          existing.project_id !== null && dto.project_id === existing.project_id
            ? 'status-only'
            : 'full';
        await this.assertProjectLinkValid(q, actor, {
          projectId: dto.project_id,
          ownerId: existing.owner_id,
          category: existing.category,
          mode,
        });
      } else if (existing.project_id !== null && dto.project_id === undefined) {
        await this.assertProjectLinkValid(q, actor, {
          projectId: existing.project_id,
          ownerId: existing.owner_id,
          category: existing.category,
          mode: 'status-only',
        });
      }

      const updated = await this.repository.updateTask(
        q,
        id,
        updates,
        this.clock.now(),
      );

      await this.repository.deleteMonthAllocs(q, id);
      if (monthAllocs.length > 0) {
        await this.repository.insertMonthAllocs(q, id, monthAllocs);
      }

      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'task.update',
          targetType: 'task',
          targetId: String(id),
          before: existing,
          after: updated,
          reason: null,
        },
        q,
      );

      const monthRows = await this.repository.listMonthAllocs(q, id);
      return { ...updated, month_allocs: monthRows };
    });
  }

  async getById(id: number, actor: Actor): Promise<TaskDetail> {
    const scopeCtx = await this.resolveScopeFromContext(actor.id);
    const task = await this.repository.findTaskByIdVisible(
      this.db,
      id,
      scopeCtx,
    );
    if (!task) {
      throw new AppError('NOT_FOUND', '任务不存在或无权访问');
    }

    const monthAllocs = await this.repository.listMonthAllocs(this.db, id);
    return { ...task, month_allocs: monthAllocs };
  }

  async listOwnerOptions(actor: Actor): Promise<{ items: OwnerOptionRow[] }> {
    const scopeCtx = await this.resolveScopeFromContext(actor.id);

    if (scopeCtx.scope === 'all') {
      return { items: await this.repository.findActiveOwnerOptions(this.db) };
    }

    if (scopeCtx.scope === 'group' || scopeCtx.scope === 'team') {
      const userIds = scopeCtx.groupIds ?? scopeCtx.teamIds ?? [];
      return {
        items: await this.repository.findOwnerOptionsByIds(
          this.db,
          userIds.length > 0 ? userIds : [actor.id],
        ),
      };
    }

    return {
      items: await this.repository.findOwnerOptionsSelf(this.db, actor.id),
    };
  }

  private async insertWithRetry(
    input: TaskCreateInput,
    monthAllocs: TaskMonthAllocInput[],
    actor: Actor,
  ): Promise<TaskDetail> {
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        return await this.db.tx(async (q) => {
          const sequence = await this.repository.nextTaskNo(q, input.category);
          const taskNo = `${input.category}-${sequence}`;
          const created = await this.repository.createTask(q, {
            ...input,
            task_no: taskNo,
          });

          if (monthAllocs.length > 0) {
            await this.repository.insertMonthAllocs(q, created.id, monthAllocs);
          }

          await this.auditService.write(
            {
              actorId: actor.id,
              action: 'task.create',
              targetType: 'task',
              targetId: String(created.id),
              before: null,
              after: created,
              reason: null,
            },
            q,
          );

          const monthRows = await this.repository.listMonthAllocs(q, created.id);
          return { ...created, month_allocs: monthRows };
        });
      } catch (error) {
        if (isUniqueViolation(error) && attempt < 2) {
          continue;
        }
        throw error;
      }
    }

    throw new Error('任务编号生成失败，请重试');
  }

  private async resolveScopeFromContext(
    userId: number,
    q: Queryable = this.db,
  ): Promise<ScopeContext> {
    const context = await this.permissionService.getCurrentUserContext(userId);
    const scope = this.pickScope(context.scopes);
    const base: ScopeContext = { userId, scope };

    if (scope === 'group') {
      const groupIds = await this.repository.listDirectGroupUserIds(q, userId);
      return { ...base, groupIds };
    }

    if (scope === 'team') {
      const teamIds = await this.repository.listTeamUserIds(q, userId);
      return { ...base, teamIds };
    }

    return base;
  }

  private pickScope(scopes: string[]): Scope {
    let best: Scope = 'self';
    for (const value of scopes) {
      if (isScope(value) && SCOPE_RANK[value] > SCOPE_RANK[best]) {
        best = value;
      }
    }
    return best;
  }

  private assertCanSetOwner(ctx: ScopeContext, ownerId: number): void {
    if (ctx.scope === 'self' && ownerId !== ctx.userId) {
      throw new AppError('PERM_SCOPE_DENIED', '不能为数据范围外的用户创建任务');
    }

    if (ctx.scope === 'related' && ownerId !== ctx.userId) {
      throw new AppError('PERM_SCOPE_DENIED', '不能为数据范围外的用户创建任务');
    }

    if (
      ctx.scope === 'group' &&
      (!ctx.groupIds ||
        ctx.groupIds.length === 0 ||
        !ctx.groupIds.includes(ownerId))
    ) {
      throw new AppError('PERM_SCOPE_DENIED', '不能为数据范围外的用户创建任务');
    }

    if (
      ctx.scope === 'team' &&
      (!ctx.teamIds || ctx.teamIds.length === 0 || !ctx.teamIds.includes(ownerId))
    ) {
      throw new AppError('PERM_SCOPE_DENIED', '不能为数据范围外的用户创建任务');
    }
  }

  private async assertRoleCanCreateCategory(
    actorId: number,
    category: string,
    q: Queryable,
  ): Promise<void> {
    if (category === 'C' || category === 'D' || category === 'W4') {
      return;
    }

    const roleCodes = await this.repository.findRoleCodesByUser(q, actorId);
    const canCreateScored = roleCodes.some(
      (roleCode) =>
        roleCode === 'boss' ||
        roleCode === 'manager' ||
        roleCode === 'group_leader',
    );
    if (!canCreateScored) {
      throw new AppError('PERM_FORBIDDEN', '没有权限创建该类别任务');
    }
  }

  private async resolveDodSnapshot(
    q: Queryable,
    category: string,
    workTypeCode: string,
    dod: DodItem[],
  ): Promise<unknown> {
    if (dod.length > 0) {
      return dod;
    }

    if (category !== 'A') {
      return [];
    }

    const template = await this.repository.findDefaultDodTemplate(
      q,
      workTypeCode,
    );
    if (!template) {
      throw new AppError('RULE_DOD_REQUIRED', '缺少完成定义（DoD）');
    }
    return template;
  }

  private async actorPermissions(actorId: number): Promise<string[]> {
    const context = await this.permissionService.getCurrentUserContext(actorId);
    return context.permissions;
  }

  private async assertProjectLinkValid(
    q: Queryable,
    actor: Actor,
    input: ProjectLinkCheckInput,
  ): Promise<void> {
    const project = await this.repository.findProjectLinkRow(
      q,
      input.projectId,
      input.ownerId,
    );

    if (!project || project.deleted_at !== null) {
      throw new AppError('VALIDATION_FAILED', '所属项目不存在');
    }

    if (input.mode === 'status-only') {
      if (project.status === 'paused') {
        throw new AppError('RULE_TASK_STATE_INVALID', '项目已暂停，项目任务只读');
      }

      if (project.status !== 'active') {
        throw new AppError(
          'RULE_TASK_STATE_INVALID',
          '项目不是进行中，不能新增或修改项目任务',
        );
      }

      return;
    }

    if (project.status !== 'active') {
      throw new AppError(
        'RULE_TASK_STATE_INVALID',
        '项目不是进行中，不能新增或修改项目任务',
      );
    }

    if (input.category !== 'A') {
      throw new AppError('VALIDATION_FAILED', '只有 A 类任务可以归属项目');
    }

    const ownerIsMember =
      project.pm_id === input.ownerId || project.member_role === 'member';
    if (!ownerIsMember) {
      throw new AppError('VALIDATION_FAILED', '负责人必须是项目成员');
    }

    const permissions = await this.actorPermissions(actor.id);
    const canManage =
      actor.id === input.ownerId ||
      project.pm_id === actor.id ||
      permissions.includes('*') ||
      permissions.includes('project.edit');
    if (!canManage) {
      throw new AppError('PERM_FORBIDDEN', '没有权限给这个项目建任务');
    }

    const count = await this.repository.countProjectNonCancelledTasks(
      q,
      input.projectId,
    );
    if (count >= 50) {
      throw new AppError('RULE_TASK_STATE_INVALID', '项目任务已达 50 个上限');
    }
  }

  private assertLockedFields(existing: TaskRecord, dto: UpdateTaskDto): void {
    if (existing.status === 'draft') {
      return;
    }

    const lockedFields = [
      'start_date',
      'due_date',
      'plan_days',
      'is_cross_month',
      'month_allocs',
    ] as const;

    const hasLockedField = lockedFields.some(
      (field) => dto[field] !== undefined,
    );
    if (hasLockedField) {
      throw new AppError(
        'RULE_TASK_STATE_INVALID',
        '任务生效后开发周期字段已锁定，请通过周期变更调整',
      );
    }
  }
}

```

### apps/api/test/tasks-project-link.spec.ts
```
import '@fastify/jwt';

import type { FastifyInstance } from 'fastify';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import {
  createTestDatabase,
  resetDb,
  type TestDatabase,
} from './helpers/test-db';
import {
  createTestApp,
  type TestApp,
  type TestInjectionResponse,
} from './helpers/test-app';

interface TestUser {
  id: number;
  username: string;
}

interface TaskPayload {
  title: string;
  category: string;
  work_type_code: string;
  priority: string;
  owner_id: number;
  start_date: string;
  due_date: string;
  plan_days: number;
  dod: Array<{ name: string; criteria: string; evidence: string }>;
  project_id?: number | null;
}

const WORK_TYPE_SNAPSHOT = JSON.stringify({
  code: 'WT_PROJECT_LINK',
  category: 'A',
  name: 'WT_PROJECT_LINK',
  fixed_points: 10,
  default_days: 10,
  accept_mode: 'full',
});

let db: TestDatabase | undefined;
let app: TestApp | undefined;
let fastify: FastifyInstance | undefined;

let pm: TestUser = { id: 0, username: '' };
let member: TestUser = { id: 0, username: '' };
let observer: TestUser = { id: 0, username: '' };
let otherMember: TestUser = { id: 0, username: '' };
let nonMember: TestUser = { id: 0, username: '' };

let periodId = 0;
let projectActive = 0;
let projectPaused = 0;
let projectDeleted = 0;
let projectForLimit = 0;

function cookieFor(user: TestUser): string {
  if (!fastify) {
    throw new Error('Fastify 实例未初始化');
  }

  const token = fastify.jwt.sign({
    sub: user.id,
    username: user.username,
    tv: 1,
  });
  return `rdw_session=${token}`;
}

function authHeaders(user: TestUser): Record<string, string> {
  return {
    cookie: cookieFor(user),
    'content-type': 'application/json',
    'x-requested-with': 'rdw',
  };
}

async function postTask(
  user: TestUser,
  payload: TaskPayload,
): Promise<TestInjectionResponse> {
  if (!app) {
    throw new Error('测试应用未初始化');
  }

  return app.inject({
    method: 'POST',
    url: '/api/tasks',
    headers: authHeaders(user),
    payload: JSON.stringify(payload),
  });
}

async function patchTask(
  user: TestUser,
  taskId: number,
  payload: Record<string, unknown>,
): Promise<TestInjectionResponse> {
  if (!app) {
    throw new Error('测试应用未初始化');
  }

  return app.inject({
    method: 'PATCH',
    url: `/api/tasks/${taskId}`,
    headers: authHeaders(user),
    payload: JSON.stringify(payload),
  });
}

function taskPayload(
  overrides: Partial<TaskPayload> = {},
): TaskPayload {
  return {
    title: `任务-${Math.random().toString(36).slice(2, 10)}`,
    category: 'A',
    work_type_code: 'WT_PROJECT_LINK',
    priority: 'P1',
    owner_id: 0,
    start_date: '2099-01-01',
    due_date: '2099-01-10',
    plan_days: 5,
    dod: [{ name: '交付', criteria: '测试通过', evidence: '测试报告' }],
    ...overrides,
  };
}

async function ensurePermission(
  pool: TestDatabase['pool'],
  code: string,
): Promise<void> {
  await pool.query(
    'INSERT INTO permission (code) VALUES ($1) ON CONFLICT (code) DO NOTHING',
    [code],
  );
}

async function ensureRole(
  pool: TestDatabase['pool'],
  code: string,
  dataScope = 'all',
): Promise<void> {
  await pool.query(
    `INSERT INTO role (code, name, data_scope)
     VALUES ($1, $1, $2)
     ON CONFLICT (code) DO NOTHING`,
    [code, dataScope],
  );
}

async function grantRolePermission(
  pool: TestDatabase['pool'],
  roleCode: string,
  permissionCode: string,
): Promise<void> {
  await pool.query(
    `INSERT INTO role_permission (role_id, permission_id)
     SELECT r.id, p.id
       FROM role r
       JOIN permission p ON p.code = $2
      WHERE r.code = $1
     ON CONFLICT DO NOTHING`,
    [roleCode, permissionCode],
  );
}

async function insertUser(
  pool: TestDatabase['pool'],
  username: string,
): Promise<TestUser> {
  const result = await pool.query<{ id: number }>(
    `INSERT INTO app_user (username, display_name, password_hash, token_version, status)
     VALUES ($1, $1, $2, 1, 'active')
     RETURNING id`,
    [username, 'unused-hash'],
  );
  const row = result.rows[0];
  if (!row) {
    throw new Error('插入测试用户失败');
  }
  return { id: row.id, username };
}

async function assignRole(
  pool: TestDatabase['pool'],
  userId: number,
  roleCode: string,
): Promise<void> {
  await pool.query(
    `INSERT INTO user_role (user_id, role_id, is_primary)
     SELECT $1, id, true
       FROM role
      WHERE code = $2
     ON CONFLICT DO NOTHING`,
    [userId, roleCode],
  );
}

async function insertPeriod(
  pool: TestDatabase['pool'],
  month: string,
): Promise<number> {
  const result = await pool.query<{ id: number }>(
    `INSERT INTO period (month, status)
     VALUES ($1, 'active')
     RETURNING id`,
    [month],
  );
  const row = result.rows[0];
  if (!row) {
    throw new Error('插入测试期间失败');
  }
  return row.id;
}

async function insertWorkType(
  pool: TestDatabase['pool'],
  code: string,
): Promise<void> {
  await pool.query(
    `INSERT INTO work_type
       (code, category, name, fixed_points, default_days, accept_mode, is_active)
     VALUES
       ($1, 'A', $1, 10, 10, 'full', true)`,
    [code],
  );
}

async function insertProject(
  pool: TestDatabase['pool'],
  input: {
    code: string;
    name: string;
    status: 'active' | 'paused' | 'completed' | 'cancelled';
    pmId: number;
    createdBy: number;
  },
): Promise<number> {
  const result = await pool.query<{ id: number }>(
    `INSERT INTO project (code, name, status, pm_id, created_by)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id`,
    [input.code, input.name, input.status, input.pmId, input.createdBy],
  );
  const row = result.rows[0];
  if (!row) {
    throw new Error('插入测试项目失败');
  }
  return row.id;
}

async function insertProjectMember(
  pool: TestDatabase['pool'],
  projectId: number,
  userId: number,
  memberRole: 'member' | 'observer',
): Promise<void> {
  await pool.query(
    `INSERT INTO project_member (project_id, user_id, member_role)
     VALUES ($1, $2, $3)`,
    [projectId, userId, memberRole],
  );
}

async function insertTaskDirect(
  pool: TestDatabase['pool'],
  input: {
    taskNo: string;
    projectId: number;
    ownerId: number;
    periodId: number;
    status?: string;
  },
): Promise<number> {
  const result = await pool.query<{ id: number }>(
    `INSERT INTO task (
       task_no, title, owner_id, project_id, category, work_type_code,
       work_type_snapshot, fixed_points, priority, status, start_date, due_date,
       plan_days, progress, dod_snapshot, is_cross_month, is_sampled,
       source_type, source_id, created_by, period_id
     ) VALUES (
       $1, $2, $3, $4, 'A', 'WT_PROJECT_LINK',
       $5::jsonb, 10, 'P1', $6, '2099-01-01', '2099-01-02',
       1, 0, '[]'::jsonb, false, false,
       NULL, NULL, $3, $7
     )
     RETURNING id`,
    [
      input.taskNo,
      `直接任务-${input.taskNo}`,
      input.ownerId,
      input.projectId,
      WORK_TYPE_SNAPSHOT,
      input.status ?? 'draft',
      input.periodId,
    ],
  );
  const row = result.rows[0];
  if (!row) {
    throw new Error('直接插入任务失败');
  }
  return row.id;
}

async function seedTestData(): Promise<void> {
  if (!db) {
    throw new Error('测试数据库未初始化');
  }

  const pool = db.pool;

  await ensurePermission(pool, 'task.create');
  await ensurePermission(pool, 'task.update');
  await ensurePermission(pool, 'project.edit');

  await ensureRole(pool, 'manager', 'all');
  await ensureRole(pool, 'engineer', 'self');

  await grantRolePermission(pool, 'manager', 'task.create');
  await grantRolePermission(pool, 'manager', 'task.update');
  await grantRolePermission(pool, 'manager', 'project.edit');
  await grantRolePermission(pool, 'engineer', 'task.create');

  pm = await insertUser(pool, 'pm');
  member = await insertUser(pool, 'member');
  observer = await insertUser(pool, 'observer');
  otherMember = await insertUser(pool, 'other_member');
  nonMember = await insertUser(pool, 'non_member');

  await assignRole(pool, pm.id, 'manager');
  await assignRole(pool, member.id, 'engineer');
  await assignRole(pool, observer.id, 'engineer');
  await assignRole(pool, otherMember.id, 'engineer');
  await assignRole(pool, nonMember.id, 'engineer');

  periodId = await insertPeriod(pool, '2099-01');
  await insertWorkType(pool, 'WT_PROJECT_LINK');

  projectActive = await insertProject(pool, {
    code: 'P1',
    name: 'P1',
    status: 'active',
    pmId: pm.id,
    createdBy: pm.id,
  });
  projectPaused = await insertProject(pool, {
    code: 'P2',
    name: 'P2',
    status: 'paused',
    pmId: pm.id,
    createdBy: pm.id,
  });
  projectDeleted = await insertProject(pool, {
    code: 'P3',
    name: 'P3',
    status: 'active',
    pmId: pm.id,
    createdBy: pm.id,
  });
  projectForLimit = await insertProject(pool, {
    code: 'P4',
    name: 'P4',
    status: 'active',
    pmId: pm.id,
    createdBy: pm.id,
  });

  await insertProjectMember(pool, projectActive, member.id, 'member');
  await insertProjectMember(pool, projectActive, observer.id, 'observer');
  await insertProjectMember(pool, projectActive, otherMember.id, 'member');

  await pool.query(
    'UPDATE project SET deleted_at = now() WHERE id = $1',
    [projectDeleted],
  );
}

beforeAll(async () => {
  db = await createTestDatabase();
  app = await createTestApp({ databaseUrl: db.url });
  fastify = app.app.getHttpAdapter().getInstance() as FastifyInstance;
});

afterAll(async () => {
  await app?.close();
  await db?.drop();
});

beforeEach(async () => {
  if (!db) {
    throw new Error('测试数据库未初始化');
  }
  await resetDb(db.pool);
  await seedTestData();
});

describe('task project link', () => {
  it('PM 给成员建 A 类任务挂项目 → 201 且 project_id 正确', async () => {
    const res = await postTask(
      pm,
      taskPayload({ owner_id: member.id, project_id: projectActive }),
    );

    expect(res.statusCode).toBe(201);
    expect(res.json<{ project_id: number | null }>().project_id).toBe(
      projectActive,
    );
  });

  it('项目不存在 → 400', async () => {
    const res = await postTask(
      pm,
      taskPayload({ owner_id: pm.id, project_id: 99999 }),
    );

    expect(res.statusCode).toBe(400);
    const body = res.json<{ code: string; message: string }>();
    expect(body.code).toBe('VALIDATION_FAILED');
    expect(body.message).toBe('所属项目不存在');
  });

  it('paused 项目 → 422', async () => {
    const res = await postTask(
      pm,
      taskPayload({ owner_id: pm.id, project_id: projectPaused }),
    );

    expect(res.statusCode).toBe(422);
    expect(res.json<{ code: string }>().code).toBe('RULE_TASK_STATE_INVALID');
  });

  it('B 类任务挂项目 → 400', async () => {
    const res = await postTask(
      pm,
      taskPayload({
        owner_id: pm.id,
        project_id: projectActive,
        category: 'B',
      }),
    );

    expect(res.statusCode).toBe(400);
    const body = res.json<{ code: string; message: string }>();
    expect(body.code).toBe('VALIDATION_FAILED');
    expect(body.message).toBe('只有 A 类任务可以归属项目');
  });

  it('负责人不是成员 → 400', async () => {
    const res = await postTask(
      pm,
      taskPayload({ owner_id: nonMember.id, project_id: projectActive }),
    );

    expect(res.statusCode).toBe(400);
    const body = res.json<{ code: string; message: string }>();
    expect(body.code).toBe('VALIDATION_FAILED');
    expect(body.message).toBe('负责人必须是项目成员');
  });

  it('observer 当负责人 → 400', async () => {
    const res = await postTask(
      pm,
      taskPayload({ owner_id: observer.id, project_id: projectActive }),
    );

    expect(res.statusCode).toBe(400);
    const body = res.json<{ code: string; message: string }>();
    expect(body.code).toBe('VALIDATION_FAILED');
    expect(body.message).toBe('负责人必须是项目成员');
  });

  it('普通成员给自己建 → 201', async () => {
    const res = await postTask(
      member,
      taskPayload({ owner_id: member.id, project_id: projectActive }),
    );

    expect(res.statusCode).toBe(201);
    expect(res.json<{ project_id: number | null }>().project_id).toBe(
      projectActive,
    );
  });

  it('普通成员给别的成员建（无 project.edit）→ 403', async () => {
    const res = await postTask(
      member,
      taskPayload({ owner_id: otherMember.id, project_id: projectActive }),
    );

    expect(res.statusCode).toBe(403);
  });

  it('50 上限（SQL 先插 50 个任务）→ 422', async () => {
    if (!db) {
      throw new Error('测试数据库未初始化');
    }

    for (let i = 1; i <= 50; i += 1) {
      await insertTaskDirect(db.pool, {
        taskNo: `T-50-${i}`,
        projectId: projectForLimit,
        ownerId: pm.id,
        periodId,
      });
    }

    const res = await postTask(
      pm,
      taskPayload({ owner_id: pm.id, project_id: projectForLimit }),
    );

    expect(res.statusCode).toBe(422);
    const body = res.json<{ code: string; message: string }>();
    expect(body.code).toBe('RULE_TASK_STATE_INVALID');
    expect(body.message).toBe('项目任务已达 50 个上限');
  });

  it('任务挂在 paused 项目后 PATCH 标题 → 422', async () => {
    if (!db) {
      throw new Error('测试数据库未初始化');
    }

    const taskId = await insertTaskDirect(db.pool, {
      taskNo: 'T-PAUSED-1',
      projectId: projectPaused,
      ownerId: pm.id,
      periodId,
    });

    const res = await patchTask(pm, taskId, { title: '新标题' });

    expect(res.statusCode).toBe(422);
    const body = res.json<{ code: string; message: string }>();
    expect(body.code).toBe('RULE_TASK_STATE_INVALID');
    expect(body.message).toBe('项目已暂停，项目任务只读');
  });

  it('project_id=null 建任务行为与原来一致 → 201', async () => {
    const res = await postTask(
      pm,
      taskPayload({ owner_id: pm.id, project_id: null }),
    );

    expect(res.statusCode).toBe(201);
    expect(res.json<{ project_id: number | null }>().project_id).toBeNull();
  });
});

```

## 上一轮审核意见与检查报错（必须全部解决）
- [P0] apps/api/src/modules/tasks/crud/tasks-crud.service.ts：assertProjectLinkValid 中 canManage 判定为 actor.id === input.ownerId || project.pm_id === actor.id || permissions.includes('*') || permissions.includes('project.edit')。普通成员（engineer 角色，data_scope=self）给自己建任务时 actor.id === ownerId 应成立，但实际返回 403。根因是 actorPermissions 调用 permissionService.getCurrentUserContext(actorId) 后取 context.permissions，而测试中 engineer 角色只授予了 task.create，未授予 project.edit；但 canManage 的第一个条件 actor.id === input.ownerId 本应短路为 true。需要确认 actor.id 与 input.ownerId 的类型/值是否一致，或权限上下文返回的 permissions 是否为空导致后续逻辑异常。 → 在 assertProjectLinkValid 中，先判断 actor.id === input.ownerId 时直接放行（普通成员给自己建任务无需 project.edit），再判断 PM 或 project.edit 权限。同时确认 actor.id 与 input.ownerId 均为 number 且值一致。
- [检查失败] tasks-project-link：
```
【关键报错行】
   × task project link > 普通成员给自己建 → 201 171ms
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  test/tasks-project-link.spec.ts > task project link > 普通成员给自己建 → 201
AssertionError: expected 403 to be 201 // Object.is equality
 Test Files  1 failed (1)
      Tests  1 failed | 10 passed (11)
【输出末尾】
   ✓ task project link > 项目不存在 → 400 167ms
   ✓ task project link > paused 项目 → 422 165ms
   ✓ task project link > B 类任务挂项目 → 400 157ms
   ✓ task project link > 负责人不是成员 → 400 164ms
   ✓ task project link > observer 当负责人 → 400 160ms
   × task project link > 普通成员给自己建 → 201 171ms
   ✓ task project link > 普通成员给别的成员建（无 project.edit）→ 403 163ms
   ✓ task project link > 50 上限（SQL 先插 50 个任务）→ 422 173ms
   ✓ task project link > 任务挂在 paused 项目后 PATCH 标题 → 422 166ms
   ✓ task project link > project_id=null 建任务行为与原来一致 → 201 169ms
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  test/tasks-project-link.spec.ts > task project link > 普通成员给自己建 → 201
AssertionError: expected 403 to be 201 // Object.is equality
 Test Files  1 failed (1)
      Tests  1 failed | 10 passed (11)
```
- [扫描] docs/runs/PRJ-04A/r0-backend-prompt.md：v-html
- [扫描] docs/runs/PRJ-04A/r1-backend-prompt.md：v-html

## 再说一遍
只做本任务；只写允许范围内的文件；按输出格式先给 ```json 元信息再给 <<<FILE>>> 块。