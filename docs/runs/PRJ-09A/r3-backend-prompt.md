# PRJ-09A 第 3 轮 backend 提示词（2026-12-16 05:16:48 北京时间）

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

## 任务 PRJ-09A PRJ-09A 项目附件后端接口（R-PRJ-08）

模型档位：pro

## 文件范围（硬性规则）
- 可写（只有这些）：
  - apps/api/src/modules/files/file-validation.ts
  - apps/api/src/modules/files/files.service.ts
  - apps/api/src/modules/projects/projects.controller.ts
  - apps/api/src/modules/projects/projects.service.ts
  - apps/api/src/modules/projects/projects.repository.ts
  - apps/api/src/modules/projects/projects.module.ts
  - apps/api/src/modules/projects/projects.dto.ts
  - docs/api/paths/projects.yaml
  - apps/api/test/projects-attachments.spec.ts
- 明确禁止修改（deny，写了会被丢弃并记违规）：
  - apps/web/**
  - packages/**
  - apps/api/migrations/**
  - apps/api/test/helpers/**
  - apps/api/test/projects-read.spec.ts
  - apps/api/test/projects-members.spec.ts
  - apps/api/src/modules/tasks/**
  - apps/api/src/modules/rbac/**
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
- D1 规格第 9 节 PRJ-09A 后端 DoD 全部满足　〔验证：审阅 + 测试〕
- D2 规格第 7 节 PRJ-09A 用例全部存在并通过、无跳过　〔验证：bash /workspace/projects/rd-diag/prj/apitest.sh test/projects-attachments.spec.ts〕
- D3 已有 files 与项目测试仍全部通过　〔验证：已有测试检查〕
- D4 projects 路由与契约一致（AI 模块 3 个路由缺失是既有问题，不要改）　〔验证：bash /workspace/projects/rd-diag/prj/openapi_proj_check.sh〕
- D5 lint/typecheck/test/build 通过　〔验证：pnpm lint && pnpm typecheck && pnpm test && pnpm build〕
通用：pnpm lint/typecheck/test/build 全绿；无 any/@ts-ignore；无密钥；SQL 参数化；写入范围外零改动。

## 允许写入范围
- apps/api/src/modules/files/file-validation.ts
- apps/api/src/modules/files/files.service.ts
- apps/api/src/modules/projects/projects.controller.ts
- apps/api/src/modules/projects/projects.service.ts
- apps/api/src/modules/projects/projects.repository.ts
- apps/api/src/modules/projects/projects.module.ts
- apps/api/src/modules/projects/projects.dto.ts
- docs/api/paths/projects.yaml
- apps/api/test/projects-attachments.spec.ts

## 具体要求
只实现 docs/specs/PRJ-09.md 中的 PRJ-09A 后端部分（product 角色编写、总管已审核）。规格对已有代码的描述与上下文实际代码不一致时，以实际代码为准，在其基础上追加，不改已有接口行为和已有测试。类型白名单、大小限制（普通 20MB、视频 100MB）、魔数校验必须与 files.service.ts 现有规则完全一致，不得另定数值。测试 SQL 同一个 $n 不要用在不同类型位置，必要时显式 ::bigint / ::text。上传测试用内存构造的 multipart 请求。docs/runs/** 是流水线自己写的记录，不算超范围。只写允许范围内的文件。契约硬性要求：docs/api/paths/projects.yaml 里禁止用 $ref 指向 '#/paths/...'，需要复用的结构直接内联写出，路径参数在每个 operation 里内联写 parameters。只允许 $ref 到 '#/components/...'。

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
### apps/api/src/modules/files/files.service.ts
```
import { Inject, Injectable, Logger } from '@nestjs/common';
import { createHash, randomUUID } from 'node:crypto';
import { promises as fs } from 'node:fs';
import { dirname, isAbsolute, posix, relative, resolve } from 'node:path';

import { Clock } from '../../common/clock/clock';
import { AppError } from '../../common/errors/app-error';
import { DbService } from '../../db/db.service';
import type { Queryable } from '../../db/types';
import { AuditService } from '../audit/audit.service';
import { PermissionService } from '../rbac/permission.service';
import type { AttachmentRecord, UploadedFileInput } from './files.dto';
import { FilesRepository } from './files.repository';
import {
  assertAllowedMime,
  assertMagic,
  assertSizeAllowed,
} from './file-validation';

export interface Actor {
  id: number;
}

// seeds/permissions.ts 实际未提供专门的 task.edit 权限码；
// 当前种子中唯一真实存在的任务类写权限码为 task.create，故按硬规则使用它，不凭空造 task.edit。
const TASK_WRITE_PERMISSION_CODES: readonly string[] = ['task.create'];

@Injectable()
export class FilesService {
  private readonly logger = new Logger(FilesService.name);

  constructor(
    private readonly filesRepository: FilesRepository,
    private readonly permissionService: PermissionService,
    private readonly auditService: AuditService,
    private readonly db: DbService,
    private readonly clock: Clock,
    @Inject('UPLOAD_DIR') private readonly uploadDir: string,
  ) {}

  async upload(
    file: UploadedFileInput,
    ownerType: string,
    ownerId: number,
    actor: Actor,
    requestId?: string,
  ): Promise<AttachmentRecord> {
    if (ownerType !== 'task') {
      throw new AppError('VALIDATION_FAILED', 'owner_type 仅支持 task');
    }

    const ctx = await this.assertTaskAccess(ownerId, actor.id);
    await this.assertCanWriteTask(ownerId, actor.id, ctx.permissions);

    this.assertFileValid(file);

    return this.persistAttachment(
      file,
      ownerType,
      ownerId,
      actor,
      requestId,
      'file.upload',
    );
  }

  /** 项目附件由 ProjectsService 完成项目级授权后调用，本方法只负责校验与落库。 */
  async storeProjectAttachment(
    file: UploadedFileInput,
    projectId: number,
    actor: Actor,
    requestId?: string,
    q?: Queryable,
  ): Promise<AttachmentRecord> {
    this.assertFileValid(file);

    return this.persistAttachment(
      file,
      'project',
      projectId,
      actor,
      requestId,
      'project.attachment_upload',
      q,
    );
  }

  async download(
    id: number,
    actor: Actor,
  ): Promise<{ record: AttachmentRecord; absolutePath: string }> {
    const record = await this.filesRepository.findAttachmentById(this.db, id);
    if (!record || record.owner_type !== 'task') {
      throw new AppError('NOT_FOUND', '附件不存在或无权访问');
    }

    await this.assertTaskAccess(record.owner_id, actor.id);

    const absolutePath = this.resolveStoredPath(record.stored_name);
    await this.assertFileReadable(absolutePath);

    return { record, absolutePath };
  }

  /** 校验附件存储路径可读并返回绝对路径，供项目附件下载使用。 */
  async ensureStoredFileReadable(storedName: string): Promise<string> {
    const absolutePath = this.resolveStoredPath(storedName);
    await this.assertFileReadable(absolutePath);
    return absolutePath;
  }

  /** 删除已落盘附件；文件不存在时视为成功，不破坏数据库删除结果。 */
  async removeStoredFile(storedName: string): Promise<void> {
    const absolutePath = this.resolveStoredPath(storedName);

    try {
      await fs.unlink(absolutePath);
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (code !== 'ENOENT') {
        this.logger.warn(`删除附件文件失败：${String(error)}`);
      }
    }
  }

  private async persistAttachment(
    file: UploadedFileInput,
    ownerType: string,
    ownerId: number,
    actor: Actor,
    requestId: string | undefined,
    auditAction: string,
    q?: Queryable,
  ): Promise<AttachmentRecord> {
    const originalName = this.sanitizeFilename(file.filename);
    const ext = this.extensionFrom(originalName);
    const storedName = this.buildStoredRelativeName(this.clock.now(), ext);
    const absolutePath = this.resolveStoredPath(storedName);
    const sha256 = createHash('sha256').update(file.buffer).digest('hex');

    await fs.mkdir(dirname(absolutePath), { recursive: true });
    await fs.writeFile(absolutePath, file.buffer);

    const runTx = async (queryable: Queryable): Promise<AttachmentRecord> => {
      const attachment = await this.filesRepository.insertAttachment(queryable, {
        ownerType,
        ownerId,
        storedName,
        originalName,
        mime: file.mime,
        size: file.buffer.length,
        sha256,
        uploadedBy: actor.id,
      });

      await this.auditService.write(
        {
          actorId: actor.id,
          action: auditAction,
          targetType: 'attachment',
          targetId: String(attachment.id),
          before: null,
          after: {
            owner_type: ownerType,
            owner_id: ownerId,
            original_name: originalName,
            size: file.buffer.length,
            mime: file.mime,
          },
          result: 'success',
          requestId: requestId ?? null,
        },
        queryable,
      );

      return attachment;
    };

    try {
      return q ? await runTx(q) : await this.db.tx(runTx);
    } catch (error) {
      await fs.unlink(absolutePath).catch((unlinkError: unknown) => {
        this.logger.warn(
          `附件落盘后数据库写入失败，清理文件失败：${String(unlinkError)}`,
        );
      });
      throw error;
    }
  }

  private async assertTaskAccess(
    taskId: number,
    actorId: number,
  ): Promise<{ permissions: string[]; scopes: string[] }> {
    const ctx = await this.permissionService.getCurrentUserContext(actorId);

    for (const scope of ctx.scopes) {
      const visible = await this.filesRepository.isTaskVisible(
        this.db,
        taskId,
        actorId,
        scope,
      );
      if (visible) {
        return { permissions: ctx.permissions, scopes: ctx.scopes };
      }
    }

    throw new AppError('NOT_FOUND', '任务不存在或无权访问');
  }

  private async assertCanWriteTask(
    taskId: number,
    actorId: number,
    permissions: string[],
  ): Promise<void> {
    const ownerId = await this.filesRepository.findTaskOwnerId(this.db, taskId);
    if (ownerId === null) {
      throw new AppError('NOT_FOUND', '任务不存在或无权访问');
    }
    if (ownerId === actorId) {
      return;
    }
    if (
      permissions.some((permission) =>
        TASK_WRITE_PERMISSION_CODES.includes(permission),
      )
    ) {
      return;
    }
    throw new AppError('PERM_FORBIDDEN', '无权限上传附件到该任务');
  }

  private assertFileValid(file: UploadedFileInput): void {
    assertAllowedMime(file.mime);
    assertSizeAllowed(file.mime, file.buffer.length);
    assertMagic(file.mime, file.buffer);
  }

  private sanitizeFilename(filename: string): string {
    const normalized = filename.replace(/\\/g, '/');
    const base = normalized.split('/').pop() ?? '';
    const sanitized = base.replace(/[^A-Za-z0-9\u4e00-\u9fa5._-]/g, '_');
    return sanitized.slice(0, 255) || 'file';
  }

  private extensionFrom(sanitizedFilename: string): string {
    const ext = posix.extname(sanitizedFilename).toLowerCase();
    return ext.startsWith('.') ? ext : '';
  }

  private buildStoredRelativeName(now: Date, ext: string): string {
    const year = String(now.getFullYear());
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const id = randomUUID();
    return `${year}/${month}/${id}${ext}`;
  }

  private resolveStoredPath(storedName: string): string {
    if (!storedName || storedName.includes('\0')) {
      throw new AppError('FILE_TYPE_NOT_ALLOWED', '附件路径非法');
    }

    if (storedName.includes('\\')) {
      throw new AppError('FILE_TYPE_NOT_ALLOWED', '附件路径非法');
    }

    const segments = storedName.split('/');
    if (segments.some((segment) => segment === '' || segment === '.' || segment === '..')) {
      throw new AppError('FILE_TYPE_NOT_ALLOWED', '附件路径非法');
    }

    const normalized = posix.normalize(storedName);
    if (normalized !== storedName) {
      throw new AppError('FILE_TYPE_NOT_ALLOWED', '附件路径非法');
    }

    const absolute = resolve(this.uploadDir, normalized);
    const relativePath = relative(this.uploadDir, absolute);
    if (relativePath === '' || relativePath.startsWith('..') || isAbsolute(relativePath)) {
      throw new AppError('FILE_TYPE_NOT_ALLOWED', '附件路径非法');
    }

    return absolute;
  }

  private async assertFileReadable(absolutePath: string): Promise<void> {
    try {
      await fs.stat(absolutePath);
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (code === 'ENOENT') {
        throw new AppError('NOT_FOUND', '附件文件不存在');
      }
      this.logger.warn(`读取附件文件失败：${String(error)}`);
      throw new AppError('INTERNAL_ERROR', '读取附件文件失败');
    }
  }
}

```

### apps/api/src/modules/projects/projects.controller.ts
```
import '@fastify/multipart';

import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Put,
  Query,
  Req,
  StreamableFile,
} from '@nestjs/common';
import { createReadStream } from 'node:fs';
import type { FastifyRequest } from 'fastify';

import { AppError } from '../../common/errors/app-error';
import { RequirePerm } from '../../common/decorators/require-perm.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import {
  AddProjectMemberBodySchema,
  PredecessorPathParamsSchema,
  ProjectAttachmentPathParamsSchema,
  ProjectCompleteBodySchema,
  ProjectCreateSchema,
  ProjectIdParamSchema,
  ProjectListQuerySchema,
  ProjectMemberPathParamsSchema,
  ProjectReopenBodySchema,
  ProjectStatusReasonSchema,
  ProjectUpdateSchema,
  SetPredecessorBodySchema,
  type AddProjectMemberBody,
  type PredecessorPathParams,
  type ProjectAttachmentPathParams,
  type ProjectCompleteBody,
  type ProjectCreate,
  type ProjectListQuery,
  type ProjectMemberPathParams,
  type ProjectReopenBody,
  type ProjectStatusReasonBody,
  type ProjectUpdate,
  type SetPredecessorBody,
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

  @Get(':id/gantt')
  async gantt(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.getGantt(request.user, id);
  }

  @Put(':id/tasks/:taskId/predecessor')
  async setTaskPredecessor(
    @Param(new ZodValidationPipe(PredecessorPathParamsSchema))
    params: PredecessorPathParams,
    @Body(new ZodValidationPipe(SetPredecessorBodySchema))
    body: SetPredecessorBody,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.setTaskPredecessor(
      request.user,
      params.id,
      params.taskId,
      body,
    );
  }

  @Get(':id/status-logs')
  async statusLogs(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.listStatusLogs(request.user, id);
  }

  @Get(':id/attachments')
  @RequirePerm('project.view')
  async listAttachments(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.listProjectAttachments(request.user, id);
  }

  @Post(':id/attachments')
  @HttpCode(201)
  @RequirePerm('project.edit')
  async uploadAttachment(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Req() request: AuthedRequest,
  ) {
    this.assertWriteRequest(request);

    const parts = request.parts();
    let fileBuffer: Buffer | null = null;
    let filename = '';
    let mime = '';

    for await (const part of parts) {
      if (part.type === 'file') {
        filename = part.filename;
        mime = part.mimetype;
        fileBuffer = await part.toBuffer();
      }
    }

    if (!fileBuffer) {
      throw new AppError('VALIDATION_FAILED', '缺少文件');
    }

    return this.projectsService.uploadAttachment(
      request.user,
      id,
      { filename, mime, buffer: fileBuffer },
      String(request.id ?? ''),
    );
  }

  @Get(':id/attachments/:attachmentId/download')
  @RequirePerm('project.view')
  async downloadAttachment(
    @Param(new ZodValidationPipe(ProjectAttachmentPathParamsSchema))
    params: ProjectAttachmentPathParams,
    @Req() request: AuthedRequest,
  ) {
    const result = await this.projectsService.downloadAttachment(
      request.user,
      params.id,
      params.attachmentId,
    );

    return new StreamableFile(createReadStream(result.absolutePath), {
      type: result.record.mime,
      disposition: `attachment; filename*=UTF-8''${encodeURIComponent(result.record.original_name)}`,
    });
  }

  @Delete(':id/attachments/:attachmentId')
  @HttpCode(204)
  @RequirePerm('project.view')
  async removeAttachment(
    @Param(new ZodValidationPipe(ProjectAttachmentPathParamsSchema))
    params: ProjectAttachmentPathParams,
    @Req() request: AuthedRequest,
  ): Promise<void> {
    await this.projectsService.removeAttachment(
      request.user,
      params.id,
      params.attachmentId,
    );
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

  private assertWriteRequest(request: FastifyRequest): void {
    const headerValue = request.headers['x-requested-with'];
    const requestedWith = Array.isArray(headerValue)
      ? headerValue[0]
      : headerValue;

    if (requestedWith !== 'rdw') {
      throw new AppError(
        'VALIDATION_FAILED',
        '缺少 X-Requested-With 请求头',
        { reason: 'MISSING_WRITE_HEADER' },
      );
    }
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
import type { UploadedFileInput } from '../files/files.dto';
import { FilesService } from '../files/files.service';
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
  SetPredecessorBody,
} from './projects.dto';
import {
  ProjectsRepository,
  type ProjectAttachmentRow,
} from './projects.repository';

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
    private readonly filesService: FilesService,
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

  async listProjectAttachments(
    actor: Actor,
    projectId: number,
  ): Promise<{ items: ProjectAttachmentRow[] }> {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }

    const items = await this.repository.listProjectAttachments(
      this.db,
      projectId,
    );

    return { items };
  }

  async uploadAttachment(
    actor: Actor,
    projectId: number,
    file: UploadedFileInput,
    requestId?: string,
  ): Promise<ProjectAttachmentRow> {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
    }

    let storedName: string | null = null;

    try {
      await this.db.tx(async (q) => {
        const current = await this.repository.findProjectForWrite(q, projectId);
        if (!current) {
          throw new AppError('NOT_FOUND', '项目不存在');
        }

        if (current.status === 'completed' || current.status === 'cancelled') {
          throw new AppError(
            'RULE_TASK_STATE_INVALID',
            '项目已结束，不能上传附件',
          );
        }

        const attachment = await this.filesService.storeProjectAttachment(
          file,
          projectId,
          actor,
          requestId,
          q,
        );
        storedName = attachment.stored_name;
      });
    } catch (error) {
      if (storedName) {
        await this.filesService.removeStoredFile(storedName);
      }
      throw error;
    }

    const attachmentId = await this.db.tx(async (q) => {
      const row = await this.repository.findProjectAttachmentById(
        q,
        projectId,
        storedName ? await this.findAttachmentIdByStoredName(q, projectId, storedName) : -1,
      );
      return row?.id ?? null;
    });

    if (attachmentId === null) {
      throw new AppError('INTERNAL_ERROR', '附件上传失败');
    }

    const row = await this.repository.findProjectAttachmentById(
      this.db,
      projectId,
      attachmentId,
    );
    if (!row) {
      throw new AppError('INTERNAL_ERROR', '附件上传失败');
    }

    return row;
  }

  private async findAttachmentIdByStoredName(
    q: Queryable,
    projectId: number,
    storedName: string,
  ): Promise<number | null> {
    const row = await this.repository.findProjectAttachmentByStoredName(
      q,
      projectId,
      storedName,
    );
    return row?.id ?? null;
  }

  async downloadAttachment(
    actor: Actor,
    projectId: number,
    attachmentId: number,
  ): Promise<{ record: ProjectAttachmentRow; absolutePath: string }> {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }

    const record = await this.repository.findProjectAttachmentById(
      this.db,
      projectId,
      attachmentId,
    );
    if (!record) {
      throw new AppError('NOT_FOUND', '附件不存在');
    }

    const absolutePath = await this.filesService.ensureStoredFileReadable(
      record.stored_name,
    );

    return { record, absolutePath };
  }

  async removeAttachment(
    actor: Actor,
    projectId: number,
    attachmentId: number,
  ): Promise<void> {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }

    let storedName: string | null = null;

    await this.db.tx(async (q) => {
      const current = await this.repository.findProjectForWrite(q, projectId);
      if (!current) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }

      if (current.status === 'completed' || current.status === 'cancelled') {
        throw new AppError(
          'RULE_TASK_STATE_INVALID',
          '项目已结束，不能删除附件',
        );
      }

      const record = await this.repository.findProjectAttachmentForUpdate(
        q,
        projectId,
        attachmentId,
      );
      if (!record) {
        throw new AppError('NOT_FOUND', '附件不存在');
      }

      if (!access.can_manage && record.uploaded_by !== actor.id) {
        throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
      }

      const deleted = await this.repository.deleteProjectAttachment(
        q,
        projectId,
        attachmentId,
      );
      if (!deleted) {
        throw new AppError('NOT_FOUND', '附件不存在');
      }

      storedName = record.stored_name;

      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.attachment_delete',
          targetType: 'attachment',
          targetId: String(attachmentId),
          before: {
            owner_type: 'project',
            owner_id: projectId,
            original_name: record.original_name,
            size: record.size,
            mime: record.mime,
          },
          reason: '删除项目附件',
          result: 'success',
        },
        q,
      );
    });

    if (storedName) {
      await this.filesService.removeStoredFile(storedName);
    }
  }

  async setTaskPredecessor(
    actor: Actor,
    projectId: number,
    taskId: number,
    body: SetPredecessorBody,
  ) {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
    }

    return this.db.tx(async (q) => {
      const project = await this.repository.findProjectForWrite(q, projectId);
      if (!project) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }

      if (project.status !== 'active') {
        throw new AppError('RULE_TASK_STATE_INVALID', '项目不是进行中');
      }

      const current = await this.repository.findTaskForPredecessor(
        q,
        projectId,
        taskId,
      );
      if (!current) {
        throw new AppError('NOT_FOUND', '任务不存在');
      }

      let predecessorTaskId: number | null;
      let lagDays: number;

      if (body.predecessor_task_id === null) {
        predecessorTaskId = null;
        lagDays = 0;
      } else {
        if (body.predecessor_task_id === taskId) {
          throw new AppError('VALIDATION_FAILED', '不能把自己设为前置');
        }

        const predecessor = await this.repository.findTaskForPredecessor(
          q,
          projectId,
          body.predecessor_task_id,
        );
        if (!predecessor || predecessor.status === 'cancelled') {
          throw new AppError(
            'VALIDATION_FAILED',
            '前置任务必须是本项目未取消的任务',
          );
        }

        const hasCycle = await this.repository.findPredecessorChain(
          q,
          body.predecessor_task_id,
          taskId,
        );
        if (hasCycle) {
          throw new AppError('VALIDATION_FAILED', '前置关系不能成环');
        }

        predecessorTaskId = body.predecessor_task_id;
        lagDays = body.lag_days;
      }

      const now = this.clock.now();
      await this.repository.updateTaskPredecessor(
        q,
        taskId,
        predecessorTaskId,
        lagDays,
        now,
      );

      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.task_predecessor',
          targetType: 'task',
          targetId: String(taskId),
          before: {
            predecessor_task_id: current.predecessor_task_id,
            predecessor_lag_days: current.predecessor_lag_days,
          },
          after: {
            predecessor_task_id: predecessorTaskId,
            predecessor_lag_days: lagDays,
          },
        },
        q,
      );

      return {
        task_id: taskId,
        predecessor_task_id: predecessorTaskId,
        predecessor_lag_days: lagDays,
      };
    });
  }

  async getGantt(actor: Actor, projectId: number) {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }

    const base = await this.repository.findDetailBase(
      this.db,
      projectId,
      actor.id,
    );
    if (!base) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }

    const tasks = await this.repository.listGanttTasks(this.db, projectId);

    return {
      project: {
        id: base.id,
        code: base.code,
        name: base.name,
        status: base.status,
      },
      can_manage: access.can_manage,
      tasks,
    };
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

const FIND_TASK_FOR_PREDECESSOR_SQL = `
  SELECT id,
         task_no,
         project_id,
         status,
         predecessor_task_id,
         predecessor_lag_days
    FROM task
   WHERE id = $1::bigint
     AND project_id = $2::bigint
   FOR UPDATE
`;

const FIND_PREDECESSOR_CHAIN_SQL = `
  WITH RECURSIVE chain AS (
    SELECT t.id,
           t.predecessor_task_id,
           1 AS depth
      FROM task t
     WHERE t.id = $1::bigint
    UNION ALL
    SELECT t.id,
           t.predecessor_task_id,
           c.depth + 1
      FROM task t
      JOIN chain c ON t.id = c.predecessor_task_id
     WHERE c.predecessor_task_id IS NOT NULL
       AND c.depth < 60
  )
  SELECT EXISTS (
    SELECT 1
      FROM chain
     WHERE chain.predecessor_task_id = $2::bigint
  ) AS cycle
`;

const UPDATE_TASK_PREDECESSOR_SQL = `
  UPDATE task
     SET predecessor_task_id = $2,
         predecessor_lag_days = $3,
         updated_at = $4
   WHERE id = $1
`;

const LIST_GANTT_TASKS_SQL = `
  SELECT t.id,
         t.task_no,
         t.title,
         t.owner_id,
         u.display_name AS owner_name,
         t.status,
         t.progress,
         t.start_date,
         t.due_date,
         t.predecessor_task_id,
         t.predecessor_lag_days
    FROM task t
    JOIN app_user u ON u.id = t.owner_id
   WHERE t.project_id = $1
     AND t.status <> 'cancelled'
   ORDER BY t.start_date ASC, t.id ASC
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

const LIST_PROJECT_ATTACHMENTS_SQL = `
  SELECT a.id,
         a.owner_type,
         a.owner_id,
         a.stored_name,
         a.original_name,
         a.mime,
         a.size,
         a.sha256,
         a.uploaded_by,
         u.display_name AS uploader_name,
         a.created_at
    FROM attachment a
    JOIN app_user u ON u.id = a.uploaded_by
   WHERE a.owner_type = 'project'
     AND a.owner_id = $1::bigint
   ORDER BY a.created_at DESC, a.id DESC
`;

const FIND_PROJECT_ATTACHMENT_BY_ID_SQL = `
  SELECT a.id,
         a.owner_type,
         a.owner_id,
         a.stored_name,
         a.original_name,
         a.mime,
         a.size,
         a.sha256,
         a.uploaded_by,
         u.display_name AS uploader_name,
         a.created_at
    FROM attachment a
    JOIN app_user u ON u.id = a.uploaded_by
   WHERE a.owner_type = 'project'
     AND a.owner_id = $1::bigint
     AND a.id = $2::bigint
`;

const FIND_PROJECT_ATTACHMENT_FOR_UPDATE_SQL = `
  SELECT a.id,
         a.owner_type,
         a.owner_id,
         a.stored_name,
         a.original_name,
         a.mime,
         a.size,
         a.sha256,
         a.uploaded_by,
         u.display_name AS uploader_name,
         a.created_at
    FROM attachment a
    JOIN app_user u ON u.id = a.uploaded_by
   WHERE a.owner_type = 'project'
     AND a.owner_id = $1::bigint
     AND a.id = $2::bigint
   FOR UPDATE OF a
`;

const DELETE_PROJECT_ATTACHMENT_SQL = `
  DELETE FROM attachment
   WHERE owner_type = 'project'
     AND owner_id = $1::bigint
     AND id = $2::bigint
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

export interface PredecessorTaskRow {
  id: number;
  task_no: string;
  project_id: number;
  status: string;
  predecessor_task_id: number | null;
  predecessor_lag_days: number;
}

export interface GanttTaskRow {
  id: number;
  task_no: string;
  title: string;
  owner_id: number;
  owner_name: string;
  status: string;
  progress: number;
  start_date: string;
  due_date: string;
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

export interface ProjectAttachmentRow {
  id: number;
  owner_type: string;
  owner_id: number;
  stored_name: string;
  original_name: string;
  mime: string;
  size: number;
  sha256: string;
  uploaded_by: number;
  uploader_name: string;
  created_at: Date;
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

  async findTaskForPredecessor(
    q: Queryable,
    projectId: number,
    taskId: number,
  ): Promise<PredecessorTaskRow | null> {
    const result = await q.query<PredecessorTaskRow>(
      FIND_TASK_FOR_PREDECESSOR_SQL,
      [taskId, projectId],
    );
    return result.rows[0] ?? null;
  }

  async findPredecessorChain(
    q: Queryable,
    startTaskId: number,
    taskId: number,
  ): Promise<boolean> {
    const result = await q.query<{ cycle: boolean }>(
      FIND_PREDECESSOR_CHAIN_SQL,
      [startTaskId, taskId],
    );
    return result.rows[0]?.cycle ?? false;
  }

  async updateTaskPredecessor(
    q: Queryable,
    taskId: number,
    predecessorTaskId: number | null,
    lagDays: number,
    now: Date,
  ): Promise<void> {
    await q.query(UPDATE_TASK_PREDECESSOR_SQL, [
      taskId,
      predecessorTaskId,
      lagDays,
      now,
    ]);
  }

  async listGanttTasks(
    q: Queryable,
    projectId: number,
  ): Promise<GanttTaskRow[]> {
    const result = await q.query<GanttTaskRow>(LIST_GANTT_TASKS_SQL, [projectId]);

    return result.rows.map((row) => ({
      id: Number(row.id),
      task_no: row.task_no,
      title: row.title,
      owner_id: Number(row.owner_id),
      owner_name: row.owner_name,
      status: row.status,
      progress: Number(row.progress),
      start_date: this.formatDate(row.start_date),
      due_date: this.formatDate(row.due_date),
      predecessor_task_id:
        row.predecessor_task_id === null ? null : Number(row.predecessor_task_id),
      predecessor_lag_days: Number(row.predecessor_lag_days),
    }));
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

  async listProjectAttachments(
    q: Queryable,
    projectId: number,
  ): Promise<ProjectAttachmentRow[]> {
    const result = await q.query<ProjectAttachmentRow>(
      LIST_PROJECT_ATTACHMENTS_SQL,
      [projectId],
    );
    return result.rows;
  }

  async findProjectAttachmentById(
    q: Queryable,
    projectId: number,
    attachmentId: number,
  ): Promise<ProjectAttachmentRow | null> {
    const result = await q.query<ProjectAttachmentRow>(
      FIND_PROJECT_ATTACHMENT_BY_ID_SQL,
      [projectId, attachmentId],
    );
    return result.rows[0] ?? null;
  }

  async findProjectAttachmentForUpdate(
    q: Queryable,
    projectId: number,
    attachmentId: number,
  ): Promise<ProjectAttachmentRow | null> {
    const result = await q.query<ProjectAttachmentRow>(
      FIND_PROJECT_ATTACHMENT_FOR_UPDATE_SQL,
      [projectId, attachmentId],
    );
    return result.rows[0] ?? null;
  }

  async deleteProjectAttachment(
    q: Queryable,
    projectId: number,
    attachmentId: number,
  ): Promise<boolean> {
    const result = await q.query(DELETE_PROJECT_ATTACHMENT_SQL, [
      projectId,
      attachmentId,
    ]);
    return (result.rowCount ?? 0) > 0;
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

### apps/api/src/modules/projects/projects.module.ts
```
import { Module } from '@nestjs/common';

import { Clock, clock } from '../../common/clock';
import { DbModule } from '../../db/db.module';
import { AuditModule } from '../audit/audit.module';
import { FilesModule } from '../files/files.module';
import { ProjectsController } from './projects.controller';
import { ProjectsRepository } from './projects.repository';
import { ProjectsService } from './projects.service';

@Module({
  imports: [DbModule, AuditModule, FilesModule],
  controllers: [ProjectsController],
  providers: [
    ProjectsService,
    ProjectsRepository,
    { provide: Clock, useValue: clock },
  ],
})
export class ProjectsModule {}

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

export const ProjectAttachmentPathParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
  attachmentId: z.coerce.number().int().positive(),
});

export type ProjectAttachmentPathParams = z.infer<
  typeof ProjectAttachmentPathParamsSchema
>;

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

export const SetPredecessorBodySchema = z.object({
  predecessor_task_id: z.union([z.number().int().positive(), z.null()]),
  lag_days: z.number().int().min(0).max(5).optional().default(0),
});

export type SetPredecessorBody = z.infer<typeof SetPredecessorBodySchema>;

export const PredecessorPathParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
  taskId: z.coerce.number().int().positive(),
});

export type PredecessorPathParams = z.infer<
  typeof PredecessorPathParamsSchema
>;

```

### docs/api/paths/projects.yaml
```
/projects:
  get:
    operationId: listProjects
    tags:
      - projects
    summary: 项目列表
    parameters:
      - name: status
        in: query
        required: false
        description: 按项目状态精确筛选。
        schema:
          type: string
          enum: [active, paused, completed, cancelled]
      - name: keyword
        in: query
        required: false
        description: 按项目名称或编码模糊筛选。
        schema:
          type: string
          maxLength: 100
    responses:
      '200':
        description: 成功
        content:
          application/json:
            schema:
              type: object
              required: [items]
              properties:
                items:
                  type: array
                  items:
                    type: object
                    required:
                      - id
                      - code
                      - name
                      - description
                      - difficulty
                      - priority
                      - status
                      - pm_id
                      - pm_name
                      - member_count
                      - task_total
                      - task_accepted
                      - progress
                      - plan_start
                      - plan_end
                      - can_manage
                      - show_points
                    properties:
                      id:
                        type: integer
                        format: int64
                      code:
                        type: string
                      name:
                        type: string
                      description:
                        type: string
                      difficulty:
                        type: string
                        enum: [S, M, L, XL]
                      priority:
                        type: string
                        enum: [P0, P1, P2, P3]
                      status:
                        type: string
                        enum: [active, paused, completed, cancelled]
                      pm_id:
                        type: integer
                        format: int64
                      pm_name:
                        type: string
                      member_count:
                        type: integer
                      task_total:
                        type: integer
                      task_accepted:
                        type: integer
                      progress:
                        type: integer
                      plan_start:
                        type: [string, 'null']
                        format: date
                      plan_end:
                        type: [string, 'null']
                        format: date
                      can_manage:
                        type: boolean
                      show_points:
                        type: boolean
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
  post:
    operationId: createProject
    tags:
      - projects
    summary: 新建项目
    requestBody:
      required: true
      content:
        application/json:
          schema:
            type: object
            additionalProperties: false
            required: [name, pm_id]
            properties:
              name:
                type: string
                minLength: 1
                maxLength: 100
              code:
                type: string
                pattern: '^[A-Za-z0-9_-]{2,32}$'
              description:
                type: string
                maxLength: 2000
                default: ''
              difficulty:
                type: string
                enum: [S, M, L, XL]
                default: M
              priority:
                type: string
                enum: [P0, P1, P2, P3]
                default: P2
              pm_id:
                type: integer
                format: int64
                minimum: 1
              member_ids:
                type: array
                maxItems: 100
                uniqueItems: true
                items:
                  type: integer
                  format: int64
                  minimum: 1
              deliverables:
                type: array
                items:
                  type: string
                  minLength: 1
    responses:
      '201':
        description: 成功
        content:
          application/json:
            schema: &project_detail_schema
              type: object
              required:
                - id
                - code
                - name
                - description
                - difficulty
                - priority
                - status
                - pm_id
                - pm_name
                - member_count
                - task_total
                - task_accepted
                - progress
                - plan_start
                - plan_end
                - can_manage
                - deliverables
                - paused_at
                - created_at
                - show_points
                - members
              properties:
                id:
                  type: integer
                  format: int64
                code:
                  type: string
                name:
                  type: string
                description:
                  type: string
                difficulty:
                  type: string
                  enum: [S, M, L, XL]
                priority:
                  type: string
                  enum: [P0, P1, P2, P3]
                status:
                  type: string
                  enum: [active, paused, completed, cancelled]
                pm_id:
                  type: integer
                  format: int64
                pm_name:
                  type: string
                member_count:
                  type: integer
                task_total:
                  type: integer
                task_accepted:
                  type: integer
                progress:
                  type: integer
                plan_start:
                  type: [string, 'null']
                  format: date
                plan_end:
                  type: [string, 'null']
                  format: date
                can_manage:
                  type: boolean
                deliverables:
                  type: array
                  items:
                    type: object
                    required: [text, done]
                    properties:
                      text:
                        type: string
                      done:
                        type: boolean
                paused_at:
                  type: [string, 'null']
                  format: date-time
                created_at:
                  type: string
                  format: date-time
                show_points:
                  type: boolean
                members:
                  type: array
                  items:
                    type: object
                    required:
                      - user_id
                      - display_name
                      - member_role
                      - is_pm
                      - open_task_count
                    properties:
                      user_id:
                        type: integer
                        format: int64
                      display_name:
                        type: string
                      member_role:
                        type: string
                        enum: [member, observer]
                      is_pm:
                        type: boolean
                      open_task_count:
                        type: integer
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '409':
        description: 项目编号已存在
        content:
          application/json:
            schema:
              type: object
              required: [code, message]
              properties:
                code:
                  type: string
                message:
                  type: string
                details:
                  type: object
                  nullable: true
                requestId:
                  type: string

/projects/member-options:
  get:
    operationId: listProjectMemberOptions
    tags:
      - projects
    summary: 可加入项目的用户下拉选项
    responses:
      '200':
        description: 成功
        content:
          application/json:
            schema:
              type: object
              required: [items]
              properties:
                items:
                  type: array
                  items:
                    type: object
                    required: [id, display_name]
                    properties:
                      id:
                        type: integer
                        format: int64
                      display_name:
                        type: string
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'

/projects/options:
  get:
    operationId: listProjectOptions
    tags:
      - projects
    summary: 当前用户可挂任务的项目下拉选项
    responses:
      '200':
        description: 成功
        content:
          application/json:
            schema:
              type: object
              required: [items]
              properties:
                items:
                  type: array
                  items:
                    type: object
                    required: [id, code, name]
                    properties:
                      id:
                        type: integer
                        format: int64
                      code:
                        type: string
                      name:
                        type: string
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'

/projects/{id}:
  get:
    operationId: getProject
    tags:
      - projects
    summary: 获取项目详情
    parameters:
      - name: id
        in: path
        required: true
        description: 项目 ID。
        schema:
          type: integer
          format: int64
          minimum: 1
    responses:
      '200':
        description: 成功
        content:
          application/json:
            schema: *project_detail_schema
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'
  patch:
    operationId: updateProject
    tags:
      - projects
    summary: 编辑项目
    parameters:
      - name: id
        in: path
        required: true
        description: 项目 ID。
        schema:
          type: integer
          format: int64
          minimum: 1
    requestBody:
      required: true
      content:
        application/json:
          schema:
            type: object
            additionalProperties: false
            minProperties: 1
            properties:
              name:
                type: string
                minLength: 1
                maxLength: 100
              description:
                type: string
                maxLength: 2000
              difficulty:
                type: string
                enum: [S, M, L, XL]
              priority:
                type: string
                enum: [P0, P1, P2, P3]
              pm_id:
                type: integer
                format: int64
                minimum: 1
              deliverables:
                type: array
                items:
                  type: object
                  required: [text, done]
                  properties:
                    text:
                      type: string
                    done:
                      type: boolean
    responses:
      '200':
        description: 成功
        content:
          application/json:
            schema: *project_detail_schema
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'
      '422':
        description: 项目已结束，不能修改
        content:
          application/json:
            schema:
              type: object
              required: [code, message]
              properties:
                code:
                  type: string
                message:
                  type: string
                details:
                  type: object
                  nullable: true
                requestId:
                  type: string
  delete:
    operationId: deleteProject
    tags:
      - projects
    summary: 删除项目
    parameters:
      - name: id
        in: path
        required: true
        description: 项目 ID。
        schema:
          type: integer
          format: int64
          minimum: 1
    responses:
      '204':
        description: 成功
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'
      '422':
        description: 项目还有未取消的任务，不能删除
        content:
          application/json:
            schema:
              type: object
              required: [code, message]
              properties:
                code:
                  type: string
                message:
                  type: string
                details:
                  type: object
                  nullable: true
                requestId:
                  type: string

/projects/{id}/members:
  post:
    operationId: addProjectMember
    tags:
      - projects
    summary: 给项目添加成员
    parameters:
      - name: id
        in: path
        required: true
        description: 项目 ID。
        schema:
          type: integer
          format: int64
          minimum: 1
    requestBody:
      required: true
      content:
        application/json:
          schema:
            type: object
            additionalProperties: false
            required: [user_id]
            properties:
              user_id:
                type: integer
                format: int64
                minimum: 1
              member_role:
                type: string
                enum: [member, observer]
                default: member
    responses:
      '201':
        description: 成功，返回项目详情
        content:
          application/json:
            schema: *project_detail_schema
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'
      '409':
        description: 已经是项目成员
        content:
          application/json:
            schema:
              type: object
              required: [code, message]
              properties:
                code:
                  type: string
                message:
                  type: string
                details:
                  type: object
                  nullable: true
                requestId:
                  type: string
      '422':
        description: 项目已结束，不能修改
        content:
          application/json:
            schema:
              type: object
              required: [code, message]
              properties:
                code:
                  type: string
                message:
                  type: string
                details:
                  type: object
                  nullable: true
                requestId:
                  type: string

/projects/{id}/members/{userId}:
  delete:
    operationId: removeProjectMember
    tags:
      - projects
    summary: 移除项目成员
    parameters:
      - name: id
        in: path
        required: true
        description: 项目 ID。
        schema:
          type: integer
          format: int64
          minimum: 1
      - name: userId
        in: path
        required: true
        description: 成员用户 ID。
        schema:
          type: integer
          format: int64
          minimum: 1
    responses:
      '204':
        description: 成功
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'
      '422':
        description: 业务规则不允许移除
        content:
          application/json:
            schema:
              type: object
              required: [code, message]
              properties:
                code:
                  type: string
                message:
                  type: string
                details:
                  type: object
                  nullable: true
                requestId:
                  type: string

/projects/{id}/tasks:
  get:
    operationId: listProjectTasks
    tags:
      - projects
    summary: 项目任务列表
    parameters:
      - name: id
        in: path
        required: true
        description: 项目 ID。
        schema:
          type: integer
          format: int64
          minimum: 1
    responses:
      '200':
        description: 成功
        content:
          application/json:
            schema:
              type: object
              required: [items]
              properties:
                items:
                  type: array
                  items:
                    type: object
                    required:
                      - id
                      - task_no
                      - title
                      - category
                      - owner_id
                      - owner_name
                      - status
                      - progress
                      - start_date
                      - due_date
                      - plan_days
                      - fixed_points
                      - predecessor_task_id
                      - predecessor_lag_days
                    properties:
                      id:
                        type: integer
                        format: int64
                      task_no:
                        type: string
                      title:
                        type: string
                      category:
                        type: string
                      owner_id:
                        type: integer
                        format: int64
                      owner_name:
                        type: string
                      status:
                        type: string
                      progress:
                        type: integer
                      start_date:
                        type: string
                        format: date
                      due_date:
                        type: string
                        format: date
                      plan_days:
                        type: number
                      fixed_points:
                        type: [number, 'null']
                      predecessor_task_id:
                        type: [integer, 'null']
                        format: int64
                      predecessor_lag_days:
                        type: integer
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'

/projects/{id}/tasks/{taskId}/predecessor:
  put:
    operationId: setProjectTaskPredecessor
    tags:
      - projects
    summary: 设置或清除项目任务前置任务
    parameters:
      - name: id
        in: path
        required: true
        description: 项目 ID。
        schema:
          type: integer
          format: int64
          minimum: 1
      - name: taskId
        in: path
        required: true
        description: 任务 ID。
        schema:
          type: integer
          format: int64
          minimum: 1
    requestBody:
      required: true
      content:
        application/json:
          schema:
            type: object
            additionalProperties: false
            required: [predecessor_task_id]
            properties:
              predecessor_task_id:
                type: [integer, 'null']
                format: int64
                minimum: 1
              lag_days:
                type: integer
                minimum: 0
                maximum: 5
                default: 0
    responses:
      '200':
        description: 成功
        content:
          application/json:
            schema:
              type: object
              required: [task_id, predecessor_task_id, predecessor_lag_days]
              properties:
                task_id:
                  type: integer
                  format: int64
                predecessor_task_id:
                  type: [integer, 'null']
                  format: int64
                predecessor_lag_days:
                  type: integer
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'
      '422':
        description: 业务规则不允许设置前置
        content:
          application/json:
            schema:
              type: object
              required: [code, message]
              properties:
                code:
                  type: string
                message:
                  type: string
                details:
                  type: object
                  nullable: true
                requestId:
                  type: string

/projects/{id}/gantt:
  get:
    operationId: getProjectGantt
    tags:
      - projects
    summary: 获取项目甘特图数据
    parameters:
      - name: id
        in: path
        required: true
        description: 项目 ID。
        schema:
          type: integer
          format: int64
          minimum: 1
    responses:
      '200':
        description: 成功
        content:
          application/json:
            schema:
              type: object
              required: [project, can_manage, tasks]
              properties:
                project:
                  type: object
                  required: [id, code, name, status]
                  properties:
                    id:
                      type: integer
                      format: int64
                    code:
                      type: string
                    name:
                      type: string
                    status:
                      type: string
                      enum: [active, paused, completed, cancelled]
                can_manage:
                  type: boolean
                tasks:
                  type: array
                  items:
                    type: object
                    required:
                      - id
                      - task_no
                      - title
                      - owner_id
                      - owner_name
                      - status
                      - progress
                      - start_date
                      - due_date
                      - predecessor_task_id
                      - predecessor_lag_days
                    properties:
                      id:
                        type: integer
                        format: int64
                      task_no:
                        type: string
                      title:
                        type: string
                      owner_id:
                        type: integer
                        format: int64
                      owner_name:
                        type: string
                      status:
                        type: string
                      progress:
                        type: integer
                      start_date:
                        type: string
                        format: date
                      due_date:
                        type: string
                        format: date
                      predecessor_task_id:
                        type: [integer, 'null']
                        format: int64
                      predecessor_lag_days:
                        type: integer
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'

/projects/{id}/complete:
  post:
    operationId: completeProject
    tags:
      - projects
    summary: 完成项目
    parameters:
      - name: id
        in: path
        required: true
        description: 项目 ID。
        schema:
          type: integer
          format: int64
          minimum: 1
    requestBody:
      required: true
      content:
        application/json:
          schema:
            type: object
            additionalProperties: false
            properties:
              reason:
                type: string
                minLength: 2
                maxLength: 500
    responses:
      '200':
        description: 成功，返回项目详情
        content:
          application/json:
            schema: *project_detail_schema
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'
      '422':
        description: 业务规则不允许完成
        content:
          application/json:
            schema:
              type: object
              required: [code, message]
              properties:
                code:
                  type: string
                message:
                  type: string
                details:
                  type: object
                  nullable: true
                requestId:
                  type: string

/projects/{id}/reopen:
  post:
    operationId: reopenProject
    tags:
      - projects
    summary: 重开已完成项目
    parameters:
      - name: id
        in: path
        required: true
        description: 项目 ID。
        schema:
          type: integer
          format: int64
          minimum: 1
    requestBody:
      required: true
      content:
        application/json:
          schema:
            type: object
            additionalProperties: false
            required: [reason]
            properties:
              reason:
                type: string
                minLength: 2
                maxLength: 500
    responses:
      '200':
        description: 成功，返回项目详情
        content:
          application/json:
            schema: *project_detail_schema
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'
      '422':
        description: 业务规则不允许重开
        content:
          application/json:
            schema:
              type: object
              required: [code, message]
              properties:
                code:
                  type: string
                message:
                  type: string
                details:
                  type: object
                  nullable: true
                requestId:
                  type: string

/projects/{id}/status-logs:
  get:
    operationId: listProjectStatusLogs
    tags:
      - projects
    summary: 项目状态变更日志
    parameters:
      - name: id
        in: path
        required: true
        description: 项目 ID。
        schema:
          type: integer
          format: int64
          minimum: 1
    responses:
      '200':
        description: 成功
        content:
          application/json:
            schema:
              type: object
              required: [items]
              properties:
                items:
                  type: array
                  items:
                    type: object
                    required:
                      - id
                      - from_status
                      - to_status
                      - reason
                      - actor_id
                      - actor_name
                      - created_at
                    properties:
                      id:
                        type: integer
                        format: int64
                      from_status:
                        type: string
                      to_status:
                        type: string
                      reason:
                        type: string
                      actor_id:
                        type: integer
                        format: int64
                      actor_name:
                        type: string
                      created_at:
                        type: string
                        format: date-time
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'

/projects/{id}/pause:
  post:
    operationId: pauseProject
    tags:
      - projects
    summary: 暂停项目
    parameters:
      - name: id
        in: path
        required: true
        description: 项目 ID。
        schema:
          type: integer
          format: int64
          minimum: 1
    requestBody:
      required: true
      content:
        application/json:
          schema:
            type: object
            additionalProperties: false
            required: [reason]
            properties:
              reason:
                type: string
                minLength: 2
                maxLength: 500
    responses:
      '200':
        description: 成功，返回项目详情
        content:
          application/json:
            schema: *project_detail_schema
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'
      '422':
        description: 业务规则不允许暂停
        content:
          application/json:
            schema:
              type: object
              required: [code, message]
              properties:
                code:
                  type: string
                message:
                  type: string
                details:
                  type: object
                  nullable: true
                requestId:
                  type: string

/projects/{id}/resume:
  post:
    operationId: resumeProject
    tags:
      - projects
    summary: 恢复暂停项目，并按暂停期间工作日数顺延未完成任务
    parameters:
      - name: id
        in: path
        required: true
        description: 项目 ID。
        schema:
          type: integer
          format: int64
          minimum: 1
    requestBody:
      required: true
      content:
        application/json:
          schema:
            type: object
            additionalProperties: false
            required: [reason]
            properties:
              reason:
                type: string
                minLength: 2
                maxLength: 500
    responses:
      '200':
        description: 成功
        content:
          application/json:
            schema:
              type: object
              required:
                - project
                - shifted_task_ids
                - needs_manual_adjust
                - shift_workdays
              properties:
                project:
                  *project_detail_schema
                shifted_task_ids:
                  type: array
                  items:
                    type: integer
                    format: int64
                needs_manual_adjust:
                  type: array
                  items:
                    type: integer
                    format: int64
                shift_workdays:
                  type: integer
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'
      '422':
        description: 业务规则不允许恢复
        content:
          application/json:
            schema:
              type: object
              required: [code, message]
              properties:
                code:
                  type: string
                message:
                  type: string
                details:
                  type: object
                  nullable: true
                requestId:
                  type: string

/projects/{id}/cancel:
  post:
    operationId: cancelProject
    tags:
      - projects
    summary: 取消项目，并取消本项目所有未验收任务
    parameters:
      - name: id
        in: path
        required: true
        description: 项目 ID。
        schema:
          type: integer
          format: int64
          minimum: 1
    requestBody:
      required: true
      content:
        application/json:
          schema:
            type: object
            additionalProperties: false
            required: [reason]
            properties:
              reason:
                type: string
                minLength: 2
                maxLength: 500
    responses:
      '200':
        description: 成功
        content:
          application/json:
            schema:
              type: object
              required: [project, cancelled_task_ids]
              properties:
                project:
                  *project_detail_schema
                cancelled_task_ids:
                  type: array
                  items:
                    type: integer
                    format: int64
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'
      '422':
        description: 项目已结束
        content:
          application/json:
            schema:
              type: object
              required: [code, message]
              properties:
                code:
                  type: string
                message:
                  type: string
                details:
                  type: object
                  nullable: true
                requestId:
                  type: string

/projects/{id}/attachments:
  get:
    operationId: listProjectAttachments
    tags:
      - projects
    summary: 项目附件列表
    parameters:
      - name: id
        in: path
        required: true
        description: 项目 ID。
        schema:
          type: integer
          format: int64
          minimum: 1
    responses:
      '200':
        description: 成功
        content:
          application/json:
            schema:
              type: object
              required: [items]
              properties:
                items:
                  type: array
                  items:
                    type: object
                    required:
                      - id
                      - owner_type
                      - owner_id
                      - stored_name
                      - original_name
                      - mime
                      - size
                      - sha256
                      - uploaded_by
                      - uploader_name
                      - created_at
                    properties:
                      id:
                        type: integer
                        format: int64
                      owner_type:
                        type: string
                        enum: [project]
                      owner_id:
                        type: integer
                        format: int64
                      stored_name:
                        type: string
                      original_name:
                        type: string
                      mime:
                        type: string
                      size:
                        type: integer
                        format: int64
                      sha256:
                        type: string
                      uploaded_by:
                        type: integer
                        format: int64
                      uploader_name:
                        type: string
                      created_at:
                        type: string
                        format: date-time
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'
  post:
    operationId: uploadProjectAttachment
    tags:
      - projects
    summary: 上传项目附件
    parameters:
      - name: id
        in: path
        required: true
        description: 项目 ID。
        schema:
          type: integer
          format: int64
          minimum: 1
    requestBody:
      required: true
      content:
        multipart/form-data:
          schema:
            type: object
            required: [file]
            properties:
              file:
                type: string
                format: binary
    responses:
      '201':
        description: 成功
        content:
          application/json:
            schema: &project_attachment_schema
              type: object
              required:
                - id
                - owner_type
                - owner_id
                - stored_name
                - original_name
                - mime
                - size
                - sha256
                - uploaded_by
                - uploader_name
                - created_at
              properties:
                id:
                  type: integer
                  format: int64
                owner_type:
                  type: string
                  enum: [project]
                owner_id:
                  type: integer
                  format: int64
                stored_name:
                  type: string
                original_name:
                  type: string
                mime:
                  type: string
                size:
                  type: integer
                  format: int64
                sha256:
                  type: string
                uploaded_by:
                  type: integer
                  format: int64
                uploader_name:
                  type: string
                created_at:
                  type: string
                  format: date-time
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'
      '422':
        description: 项目已结束，不能上传附件
        content:
          application/json:
            schema:
              type: object
              required: [code, message]
              properties:
                code:
                  type: string
                message:
                  type: string
                details:
                  type: object
                  nullable: true
                requestId:
                  type: string

/projects/{id}/attachments/{attachme
…（截断，原文 42187 字符）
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

### apps/api/migrations/0005_plan_task.sql
```
-- 迁移 0005：期间、计划、任务、证据、验收、周期变更、通知。
-- 迁移只新增、不修改已有文件；本文件内容变更会导致迁移执行器校验失败。
-- 表名单数 snake_case；主键 bigint generated always as identity；
-- 时间 timestamptz；枚举用 text + CHECK；所有外键显式 ON DELETE RESTRICT。

create table period (
  id bigint generated always as identity primary key,
  month varchar(7) not null unique,
  status text not null check (status in ('draft', 'active', 'locked', 'closed')),
  timeline jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table monthly_plan (
  id bigint generated always as identity primary key,
  user_id bigint not null references app_user(id) on delete restrict,
  period_id bigint not null references period(id) on delete restrict,
  status text not null check (status in ('draft', 'confirmed', 'locked')),
  confirmed_at timestamptz,
  locked_at timestamptz,
  locked_by bigint references app_user(id) on delete restrict,
  auto_locked boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, period_id)
);

create table plan_objection (
  id bigint generated always as identity primary key,
  plan_id bigint not null references monthly_plan(id) on delete restrict,
  scope text not null,
  reason text not null,
  resolution text,
  resolved_by bigint references app_user(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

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

create table task_month_alloc (
  id bigint generated always as identity primary key,
  task_id bigint not null references task(id) on delete restrict,
  month varchar(7) not null,
  plan_days numeric(8,2) not null check (plan_days >= 0),
  prepaid_points numeric(8,2) not null default 0 check (prepaid_points >= 0),
  settled boolean not null default false,
  unique (task_id, month)
);

create table task_change_log (
  id bigint generated always as identity primary key,
  task_id bigint not null references task(id) on delete restrict,
  changed_by bigint not null references app_user(id) on delete restrict,
  before jsonb not null,
  after jsonb not null,
  reason text,
  created_at timestamptz not null default now()
);

create table task_evidence (
  id bigint generated always as identity primary key,
  task_id bigint not null references task(id) on delete restrict,
  version integer not null default 1,
  text text not null,
  links jsonb not null default '[]'::jsonb,
  submitted_at timestamptz not null default now(),
  is_late boolean not null default false,
  unique (task_id, version)
);

create table attachment (
  id bigint generated always as identity primary key,
  owner_type text not null,
  owner_id bigint not null,
  stored_name uuid not null,
  original_name text not null,
  mime text not null,
  size bigint not null check (size > 0),
  sha256 text not null,
  uploaded_by bigint not null references app_user(id) on delete restrict,
  created_at timestamptz not null default now()
);

create table acceptance (
  id bigint generated always as identity primary key,
  task_id bigint not null references task(id) on delete restrict,
  reviewer_id bigint not null references app_user(id) on delete restrict,
  result text not null check (result in ('pass', 'fail', 'auto_pass')),
  reason text,
  mode text not null check (mode in ('full', 'sample')),
  is_self_review_exception boolean not null default false,
  decided_at timestamptz not null default now(),
  unique (task_id)
);

create table cycle_change_request (
  id bigint generated always as identity primary key,
  task_id bigint not null references task(id) on delete restrict,
  applicant_id bigint not null references app_user(id) on delete restrict,
  approver_id bigint references app_user(id) on delete restrict,
  before jsonb not null,
  after jsonb not null,
  reason text not null,
  status text not null check (status in ('pending', 'approved', 'rejected')),
  count_no integer not null default 1,
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table notification (
  id bigint generated always as identity primary key,
  user_id bigint not null references app_user(id) on delete restrict,
  event text not null,
  title text not null,
  body text not null,
  link text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index task_owner_period_idx on task (owner_id, period_id);
create index task_status_due_idx on task (status, due_date);
create index task_period_idx on task (period_id);
create index task_owner_idx on task (owner_id);
create index monthly_plan_period_idx on monthly_plan (period_id);
create index monthly_plan_user_idx on monthly_plan (user_id);
create index task_month_alloc_task_idx on task_month_alloc (task_id);
create index task_evidence_task_idx on task_evidence (task_id);
create index acceptance_task_idx on acceptance (task_id);
create index cycle_change_request_task_idx on cycle_change_request (task_id);
create index notification_user_read_idx on notification (user_id, read_at);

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

### apps/api/src/modules/files/files.controller.ts
```
import '@fastify/cookie';
import '@fastify/jwt';
import '@fastify/multipart';

import {
  ArgumentsHost,
  Catch,
  Controller,
  ExceptionFilter,
  Get,
  Inject,
  Param,
  Post,
  Req,
  Res,
  StreamableFile,
  UseFilters,
} from '@nestjs/common';
import { createReadStream } from 'node:fs';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { ZodError } from 'zod';

import { ERROR_HTTP_STATUS } from '@rdw/shared';

import { RequirePerm } from '../../common/decorators/require-perm.decorator';
import { AppError } from '../../common/errors/app-error';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import type { SafeUser } from '../auth/auth.types';
import {
  FileIdParamSchema,
  UploadFieldsSchema,
  type AttachmentRecord,
} from './files.dto';
import { FilesService } from './files.service';

type AuthenticatedRequest = FastifyRequest & { user: SafeUser };

@Catch(AppError, ZodError)
export class FilesHttpExceptionFilter implements ExceptionFilter {
  catch(error: AppError | ZodError, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<FastifyReply>();
    const request = ctx.getRequest<FastifyRequest>();

    if (error instanceof AppError) {
      const status = this.mapErrorToStatus(error);
      response.status(status).send({
        code: error.code,
        message: error.message,
        details: error.details,
        requestId: String(request.id ?? ''),
      });
      return;
    }

    response.status(400).send({
      code: 'VALIDATION_FAILED' as const,
      message: '请求参数有误',
      details: {
        errors: error.issues.map((issue) => ({
          path: issue.path.join('.') || '根对象',
          message: issue.message,
        })),
      },
      requestId: String(request.id ?? ''),
    });
  }

  private mapErrorToStatus(error: AppError): number {
    const details =
      typeof error.details === 'object' && error.details !== null
        ? (error.details as { reason?: unknown })
        : undefined;

    // 写操作缺少 X-Requested-With 头，由业务层显式标记 reason，固定返回 422；其余错误码按契约映射。
    if (details?.reason === 'MISSING_WRITE_HEADER') {
      return 422;
    }

    return ERROR_HTTP_STATUS[error.code] ?? 500;
  }
}

@Controller('files')
@UseFilters(FilesHttpExceptionFilter)
export class FilesController {
  constructor(
    @Inject(FilesService) private readonly filesService: FilesService,
  ) {}

  @Post('upload')
  @RequirePerm()
  async upload(
    @Req() request: FastifyRequest,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<AttachmentRecord> {
    this.assertWriteRequest(request);
    const user = (request as AuthenticatedRequest).user;

    const parts = request.parts();
    let fileBuffer: Buffer | null = null;
    let filename = '';
    let mime = '';
    const fields: Record<string, string> = {};

    for await (const part of parts) {
      if (part.type === 'file') {
        filename = part.filename;
        mime = part.mimetype;
        fileBuffer = await part.toBuffer();
      } else {
        if (typeof part.value === 'string') {
          fields[part.fieldname] = part.value;
        }
      }
    }

    if (!fileBuffer) {
      throw new AppError('VALIDATION_FAILED', '缺少文件');
    }

    const parsed = UploadFieldsSchema.safeParse({
      owner_type: fields.owner_type,
      owner_id: fields.owner_id,
    });
    if (!parsed.success) {
      throw new AppError('VALIDATION_FAILED', '请求参数有误', {
        errors: parsed.error.issues.map((issue) => ({
          path: issue.path.join('.') || '根对象',
          message: issue.message,
        })),
      });
    }

    reply.status(201);
    return this.filesService.upload(
      { filename, mime, buffer: fileBuffer },
      parsed.data.owner_type,
      parsed.data.owner_id,
      { id: user.id },
      String(request.id ?? ''),
    );
  }

  @Get(':id/download')
  @RequirePerm()
  async download(
    @Param('id', new ZodValidationPipe(FileIdParamSchema)) id: number,
    @Req() request: FastifyRequest,
  ): Promise<StreamableFile> {
    const user = (request as AuthenticatedRequest).user;
    const result = await this.filesService.download(id, { id: user.id });

    const stream = createReadStream(result.absolutePath);
    return new StreamableFile(stream, {
      type: result.record.mime,
      disposition: `attachment; filename*=UTF-8''${encodeURIComponent(result.record.original_name)}`,
    });
  }

  private assertWriteRequest(request: FastifyRequest): void {
    const headerValue = request.headers['x-requested-with'];
    const requestedWith = Array.isArray(headerValue)
      ? headerValue[0]
      : headerValue;

    if (requestedWith !== 'rdw') {
      throw new AppError(
        'VALIDATION_FAILED',
        '缺少 X-Requested-With 请求头',
        { reason: 'MISSING_WRITE_HEADER' },
      );
    }
  }
}

```

### apps/api/src/modules/files/files.dto.ts
```
import { z } from 'zod';

export const FileIdParamSchema = z.coerce
  .number()
  .int()
  .positive('附件 ID 必须是正整数');
export type FileIdParam = z.infer<typeof FileIdParamSchema>;

export const UploadFieldsSchema = z.object({
  owner_type: z.literal('task'),
  owner_id: z.coerce.number().int().positive('owner_id 必须是正整数'),
});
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

```

### apps/api/src/modules/files/files.module.ts
```
import { Module, OnModuleInit } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import multipart from '@fastify/multipart';
import type { FastifyInstance } from 'fastify';

import { Clock, clock } from '../../common/clock/clock';
import { loadConfig } from '../../config/env';
import { DbModule } from '../../db/db.module';
import { AuditModule } from '../audit/audit.module';
import { RbacModule } from '../rbac/rbac.module';
import { FilesController } from './files.controller';
import { FilesRepository } from './files.repository';
import { FilesService } from './files.service';

@Module({
  imports: [DbModule, RbacModule, AuditModule],
  controllers: [FilesController],
  providers: [
    FilesRepository,
    FilesService,
    { provide: Clock, useValue: clock },
    {
      provide: 'UPLOAD_DIR',
      useFactory: () => loadConfig(process.env).UPLOAD_DIR,
    },
  ],
  exports: [FilesService],
})
export class FilesModule implements OnModuleInit {
  constructor(private readonly adapterHost: HttpAdapterHost) {}

  async onModuleInit(): Promise<void> {
    const instance = this.adapterHost.httpAdapter.getInstance<FastifyInstance>();
    if (!instance.hasPlugin('@fastify/multipart')) {
      await instance.register(multipart, {
        limits: { fileSize: 200 * 1024 * 1024 },
      });
    }
  }
}

```

### apps/api/src/config/env.ts
```
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z
    .string()
    .regex(/^postgres(ql)?:\/\//, 'DATABASE_URL 必须是 PostgreSQL 连接串'),
  JWT_SECRET: z.string().min(16, 'JWT_SECRET 至少 16 个字符'),
  APP_SECRET: z.string().min(16, 'APP_SECRET 至少 16 个字符'),
  UPLOAD_DIR: z.string().default('/www/devman/uploads'),
  JOBS_ENABLED: z.enum(['true', 'false']).default('true'),
});

export type AppConfig = z.infer<typeof envSchema>;
export type EnvInput = Record<string, string | undefined>;

export function loadConfig(env: EnvInput): AppConfig {
  const result = envSchema.safeParse(env);
  if (!result.success) {
    const names = result.error.issues
      .map((issue) => issue.path.join('.'))
      .join(', ');
    throw new Error(`环境变量校验失败：${names}`);
  }
  return result.data;
}

```

## 你上一轮写入、当前工作树中的文件（在此基础上修改，输出时仍给整文件）
### apps/api/src/modules/files/file-validation.ts
```
import { AppError } from '../../common/errors/app-error';

export const NORMAL_FILE_MAX = 20 * 1024 * 1024;
export const VIDEO_FILE_MAX = 100 * 1024 * 1024;

export const ALLOWED_MIMES: readonly string[] = [
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'application/pdf',
  'text/plain',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'video/mp4',
  'application/zip',
];

function hasPrefix(buffer: Buffer, prefix: number[]): boolean {
  if (!Buffer.isBuffer(buffer) || buffer.length < prefix.length) {
    return false;
  }
  return prefix.every((byte, index) => buffer[index] === byte);
}

export function matchesMagic(mime: string, buffer: Buffer): boolean {
  if (mime === 'text/plain') {
    // text/plain 无固定魔数，跳过魔数校验，空 buffer 也允许。
    return true;
  }
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    return false;
  }

  switch (mime) {
    case 'image/jpeg':
      return hasPrefix(buffer, [0xff, 0xd8, 0xff]);
    case 'image/png':
      return hasPrefix(buffer, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    case 'image/gif':
      return hasPrefix(buffer, [0x47, 0x49, 0x46, 0x38]);
    case 'image/webp':
      return (
        buffer.length >= 12 &&
        buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
        buffer.subarray(8, 12).toString('ascii') === 'WEBP'
      );
    case 'application/pdf':
      return hasPrefix(buffer, [0x25, 0x50, 0x44, 0x46]);
    case 'application/msword':
      return hasPrefix(buffer, [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);
    case 'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
      return hasPrefix(buffer, [0x50, 0x4b, 0x03, 0x04]);
    case 'application/vnd.ms-excel':
      return hasPrefix(buffer, [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);
    case 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':
      return hasPrefix(buffer, [0x50, 0x4b, 0x03, 0x04]);
    case 'application/vnd.ms-powerpoint':
      return hasPrefix(buffer, [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);
    case 'application/vnd.openxmlformats-officedocument.presentationml.presentation':
      return hasPrefix(buffer, [0x50, 0x4b, 0x03, 0x04]);
    case 'video/mp4':
      return (
        hasPrefix(buffer, [0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70]) ||
        hasPrefix(buffer, [0x00, 0x00, 0x00, 0x20, 0x66, 0x74, 0x79, 0x70])
      );
    case 'application/zip':
      return hasPrefix(buffer, [0x50, 0x4b, 0x03, 0x04]);
    default:
      return false;
  }
}

export function assertAllowedMime(mime: string): void {
  if (typeof mime !== 'string' || !ALLOWED_MIMES.includes(mime)) {
    throw new AppError('FILE_TYPE_NOT_ALLOWED', '文件类型不允许');
  }
}

export function assertSizeAllowed(mime: string, size: number): void {
  if (typeof mime !== 'string' || !Number.isFinite(size)) {
    throw new AppError('FILE_TYPE_NOT_ALLOWED', '文件类型不允许');
  }
  const limit = mime.startsWith('video/') ? VIDEO_FILE_MAX : NORMAL_FILE_MAX;
  if (size > limit) {
    throw new AppError('FILE_TOO_LARGE', '文件大小超出限制');
  }
}

export function assertMagic(mime: string, buffer: Buffer): void {
  if (!Buffer.isBuffer(buffer)) {
    throw new AppError('FILE_TYPE_NOT_ALLOWED', '文件内容与类型不匹配');
  }
  if (!matchesMagic(mime, buffer)) {
    throw new AppError('FILE_TYPE_NOT_ALLOWED', '文件内容与类型不匹配');
  }
}

```

### apps/api/src/modules/files/files.service.ts
```
import { Inject, Injectable, Logger } from '@nestjs/common';
import { createHash, randomUUID } from 'node:crypto';
import { promises as fs } from 'node:fs';
import { dirname, isAbsolute, posix, relative, resolve } from 'node:path';

import { Clock } from '../../common/clock/clock';
import { AppError } from '../../common/errors/app-error';
import { DbService } from '../../db/db.service';
import type { Queryable } from '../../db/types';
import { AuditService } from '../audit/audit.service';
import { PermissionService } from '../rbac/permission.service';
import type { AttachmentRecord, UploadedFileInput } from './files.dto';
import { FilesRepository } from './files.repository';
import {
  assertAllowedMime,
  assertMagic,
  assertSizeAllowed,
} from './file-validation';

export interface Actor {
  id: number;
}

// seeds/permissions.ts 实际未提供专门的 task.edit 权限码；
// 当前种子中唯一真实存在的任务类写权限码为 task.create，故按硬规则使用它，不凭空造 task.edit。
const TASK_WRITE_PERMISSION_CODES: readonly string[] = ['task.create'];

@Injectable()
export class FilesService {
  private readonly logger = new Logger(FilesService.name);

  constructor(
    private readonly filesRepository: FilesRepository,
    private readonly permissionService: PermissionService,
    private readonly auditService: AuditService,
    private readonly db: DbService,
    private readonly clock: Clock,
    @Inject('UPLOAD_DIR') private readonly uploadDir: string,
  ) {}

  async upload(
    file: UploadedFileInput,
    ownerType: string,
    ownerId: number,
    actor: Actor,
    requestId?: string,
  ): Promise<AttachmentRecord> {
    if (ownerType !== 'task') {
      throw new AppError('VALIDATION_FAILED', 'owner_type 仅支持 task');
    }

    const ctx = await this.assertTaskAccess(ownerId, actor.id);
    await this.assertCanWriteTask(ownerId, actor.id, ctx.permissions);

    this.assertFileValid(file);

    return this.persistAttachment(
      file,
      ownerType,
      ownerId,
      actor,
      requestId,
      'file.upload',
    );
  }

  /** 项目附件由 ProjectsService 完成项目级授权后调用，本方法只负责校验与落库。 */
  async storeProjectAttachment(
    file: UploadedFileInput,
    projectId: number,
    actor: Actor,
    requestId?: string,
    q?: Queryable,
  ): Promise<AttachmentRecord> {
    this.assertFileValid(file);

    return this.persistAttachment(
      file,
      'project',
      projectId,
      actor,
      requestId,
      'project.attachment_upload',
      q,
    );
  }

  async download(
    id: number,
    actor: Actor,
  ): Promise<{ record: AttachmentRecord; absolutePath: string }> {
    const record = await this.filesRepository.findAttachmentById(this.db, id);
    if (!record || record.owner_type !== 'task') {
      throw new AppError('NOT_FOUND', '附件不存在或无权访问');
    }

    await this.assertTaskAccess(record.owner_id, actor.id);

    const absolutePath = this.resolveStoredPath(record.stored_name);
    await this.assertFileReadable(absolutePath);

    return { record, absolutePath };
  }

  /** 校验附件存储路径可读并返回绝对路径，供项目附件下载使用。 */
  async ensureStoredFileReadable(storedName: string): Promise<string> {
    const absolutePath = this.resolveStoredPath(storedName);
    await this.assertFileReadable(absolutePath);
    return absolutePath;
  }

  /** 删除已落盘附件；文件不存在时视为成功，不破坏数据库删除结果。 */
  async removeStoredFile(storedName: string): Promise<void> {
    const absolutePath = this.resolveStoredPath(storedName);

    try {
      await fs.unlink(absolutePath);
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (code !== 'ENOENT') {
        this.logger.warn(`删除附件文件失败：${String(error)}`);
      }
    }
  }

  private async persistAttachment(
    file: UploadedFileInput,
    ownerType: string,
    ownerId: number,
    actor: Actor,
    requestId: string | undefined,
    auditAction: string,
    q?: Queryable,
  ): Promise<AttachmentRecord> {
    const originalName = this.sanitizeFilename(file.filename);
    const ext = this.extensionFrom(originalName);
    const storedName = this.buildStoredRelativeName(this.clock.now(), ext);
    const absolutePath = this.resolveStoredPath(storedName);
    const sha256 = createHash('sha256').update(file.buffer).digest('hex');

    await fs.mkdir(dirname(absolutePath), { recursive: true });
    await fs.writeFile(absolutePath, file.buffer);

    const runTx = async (queryable: Queryable): Promise<AttachmentRecord> => {
      const attachment = await this.filesRepository.insertAttachment(queryable, {
        ownerType,
        ownerId,
        storedName,
        originalName,
        mime: file.mime,
        size: file.buffer.length,
        sha256,
        uploadedBy: actor.id,
      });

      await this.auditService.write(
        {
          actorId: actor.id,
          action: auditAction,
          targetType: 'attachment',
          targetId: String(attachment.id),
          before: null,
          after: {
            owner_type: ownerType,
            owner_id: ownerId,
            original_name: originalName,
            size: file.buffer.length,
            mime: file.mime,
          },
          result: 'success',
          requestId: requestId ?? null,
        },
        queryable,
      );

      return attachment;
    };

    try {
      return q ? await runTx(q) : await this.db.tx(runTx);
    } catch (error) {
      await fs.unlink(absolutePath).catch((unlinkError: unknown) => {
        this.logger.warn(
          `附件落盘后数据库写入失败，清理文件失败：${String(unlinkError)}`,
        );
      });
      throw error;
    }
  }

  private async assertTaskAccess(
    taskId: number,
    actorId: number,
  ): Promise<{ permissions: string[]; scopes: string[] }> {
    const ctx = await this.permissionService.getCurrentUserContext(actorId);

    for (const scope of ctx.scopes) {
      const visible = await this.filesRepository.isTaskVisible(
        this.db,
        taskId,
        actorId,
        scope,
      );
      if (visible) {
        return { permissions: ctx.permissions, scopes: ctx.scopes };
      }
    }

    throw new AppError('NOT_FOUND', '任务不存在或无权访问');
  }

  private async assertCanWriteTask(
    taskId: number,
    actorId: number,
    permissions: string[],
  ): Promise<void> {
    const ownerId = await this.filesRepository.findTaskOwnerId(this.db, taskId);
    if (ownerId === null) {
      throw new AppError('NOT_FOUND', '任务不存在或无权访问');
    }
    if (ownerId === actorId) {
      return;
    }
    if (
      permissions.some((permission) =>
        TASK_WRITE_PERMISSION_CODES.includes(permission),
      )
    ) {
      return;
    }
    throw new AppError('PERM_FORBIDDEN', '无权限上传附件到该任务');
  }

  private assertFileValid(file: UploadedFileInput): void {
    assertAllowedMime(file.mime);
    assertSizeAllowed(file.mime, file.buffer.length);
    assertMagic(file.mime, file.buffer);
  }

  private sanitizeFilename(filename: string): string {
    const normalized = filename.replace(/\\/g, '/');
    const base = normalized.split('/').pop() ?? '';
    const sanitized = base.replace(/[^A-Za-z0-9\u4e00-\u9fa5._-]/g, '_');
    return sanitized.slice(0, 255) || 'file';
  }

  private extensionFrom(sanitizedFilename: string): string {
    const ext = posix.extname(sanitizedFilename).toLowerCase();
    return ext.startsWith('.') ? ext : '';
  }

  private buildStoredRelativeName(now: Date, ext: string): string {
    const year = String(now.getFullYear());
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const id = randomUUID();
    return `${year}/${month}/${id}${ext}`;
  }

  private resolveStoredPath(storedName: string): string {
    if (!storedName || storedName.includes('\0')) {
      throw new AppError('FILE_TYPE_NOT_ALLOWED', '附件路径非法');
    }

    if (storedName.includes('\\')) {
      throw new AppError('FILE_TYPE_NOT_ALLOWED', '附件路径非法');
    }

    const segments = storedName.split('/');
    if (segments.some((segment) => segment === '' || segment === '.' || segment === '..')) {
      throw new AppError('FILE_TYPE_NOT_ALLOWED', '附件路径非法');
    }

    const normalized = posix.normalize(storedName);
    if (normalized !== storedName) {
      throw new AppError('FILE_TYPE_NOT_ALLOWED', '附件路径非法');
    }

    const absolute = resolve(this.uploadDir, normalized);
    const relativePath = relative(this.uploadDir, absolute);
    if (relativePath === '' || relativePath.startsWith('..') || isAbsolute(relativePath)) {
      throw new AppError('FILE_TYPE_NOT_ALLOWED', '附件路径非法');
    }

    return absolute;
  }

  private async assertFileReadable(absolutePath: string): Promise<void> {
    try {
      await fs.stat(absolutePath);
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (code === 'ENOENT') {
        throw new AppError('NOT_FOUND', '附件文件不存在');
      }
      this.logger.warn(`读取附件文件失败：${String(error)}`);
      throw new AppError('INTERNAL_ERROR', '读取附件文件失败');
    }
  }
}

```

### apps/api/src/modules/projects/projects.controller.ts
```
import '@fastify/multipart';

import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Put,
  Query,
  Req,
  StreamableFile,
} from '@nestjs/common';
import { createReadStream } from 'node:fs';
import type { FastifyRequest } from 'fastify';

import { AppError } from '../../common/errors/app-error';
import { RequirePerm } from '../../common/decorators/require-perm.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import {
  AddProjectMemberBodySchema,
  PredecessorPathParamsSchema,
  ProjectAttachmentPathParamsSchema,
  ProjectCompleteBodySchema,
  ProjectCreateSchema,
  ProjectIdParamSchema,
  ProjectListQuerySchema,
  ProjectMemberPathParamsSchema,
  ProjectReopenBodySchema,
  ProjectStatusReasonSchema,
  ProjectUpdateSchema,
  SetPredecessorBodySchema,
  type AddProjectMemberBody,
  type PredecessorPathParams,
  type ProjectAttachmentPathParams,
  type ProjectCompleteBody,
  type ProjectCreate,
  type ProjectListQuery,
  type ProjectMemberPathParams,
  type ProjectReopenBody,
  type ProjectStatusReasonBody,
  type ProjectUpdate,
  type SetPredecessorBody,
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

  @Get(':id/gantt')
  async gantt(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.getGantt(request.user, id);
  }

  @Put(':id/tasks/:taskId/predecessor')
  async setTaskPredecessor(
    @Param(new ZodValidationPipe(PredecessorPathParamsSchema))
    params: PredecessorPathParams,
    @Body(new ZodValidationPipe(SetPredecessorBodySchema))
    body: SetPredecessorBody,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.setTaskPredecessor(
      request.user,
      params.id,
      params.taskId,
      body,
    );
  }

  @Get(':id/status-logs')
  async statusLogs(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.listStatusLogs(request.user, id);
  }

  @Get(':id/attachments')
  @RequirePerm('project.view')
  async listAttachments(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.listProjectAttachments(request.user, id);
  }

  @Post(':id/attachments')
  @HttpCode(201)
  @RequirePerm('project.edit')
  async uploadAttachment(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Req() request: AuthedRequest,
  ) {
    this.assertWriteRequest(request);

    const parts = request.parts();
    let fileBuffer: Buffer | null = null;
    let filename = '';
    let mime = '';

    for await (const part of parts) {
      if (part.type === 'file') {
        filename = part.filename;
        mime = part.mimetype;
        fileBuffer = await part.toBuffer();
      }
    }

    if (!fileBuffer) {
      throw new AppError('VALIDATION_FAILED', '缺少文件');
    }

    return this.projectsService.uploadAttachment(
      request.user,
      id,
      { filename, mime, buffer: fileBuffer },
      String(request.id ?? ''),
    );
  }

  @Get(':id/attachments/:attachmentId/download')
  @RequirePerm('project.view')
  async downloadAttachment(
    @Param(new ZodValidationPipe(ProjectAttachmentPathParamsSchema))
    params: ProjectAttachmentPathParams,
    @Req() request: AuthedRequest,
  ) {
    const result = await this.projectsService.downloadAttachment(
      request.user,
      params.id,
      params.attachmentId,
    );

    return new StreamableFile(createReadStream(result.absolutePath), {
      type: result.record.mime,
      disposition: `attachment; filename*=UTF-8''${encodeURIComponent(result.record.original_name)}`,
    });
  }

  @Delete(':id/attachments/:attachmentId')
  @HttpCode(204)
  @RequirePerm('project.view')
  async removeAttachment(
    @Param(new ZodValidationPipe(ProjectAttachmentPathParamsSchema))
    params: ProjectAttachmentPathParams,
    @Req() request: AuthedRequest,
  ): Promise<void> {
    await this.projectsService.removeAttachment(
      request.user,
      params.id,
      params.attachmentId,
    );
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

  private assertWriteRequest(request: FastifyRequest): void {
    const headerValue = request.headers['x-requested-with'];
    const requestedWith = Array.isArray(headerValue)
      ? headerValue[0]
      : headerValue;

    if (requestedWith !== 'rdw') {
      throw new AppError(
        'VALIDATION_FAILED',
        '缺少 X-Requested-With 请求头',
        { reason: 'MISSING_WRITE_HEADER' },
      );
    }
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

export const ProjectAttachmentPathParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
  attachmentId: z.coerce.number().int().positive(),
});

export type ProjectAttachmentPathParams = z.infer<
  typeof ProjectAttachmentPathParamsSchema
>;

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

export const SetPredecessorBodySchema = z.object({
  predecessor_task_id: z.union([z.number().int().positive(), z.null()]),
  lag_days: z.number().int().min(0).max(5).optional().default(0),
});

export type SetPredecessorBody = z.infer<typeof SetPredecessorBodySchema>;

export const PredecessorPathParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
  taskId: z.coerce.number().int().positive(),
});

export type PredecessorPathParams = z.infer<
  typeof PredecessorPathParamsSchema
>;

```

### apps/api/src/modules/projects/projects.module.ts
```
import { Module } from '@nestjs/common';

import { Clock, clock } from '../../common/clock';
import { DbModule } from '../../db/db.module';
import { AuditModule } from '../audit/audit.module';
import { FilesModule } from '../files/files.module';
import { ProjectsController } from './projects.controller';
import { ProjectsRepository } from './projects.repository';
import { ProjectsService } from './projects.service';

@Module({
  imports: [DbModule, AuditModule, FilesModule],
  controllers: [ProjectsController],
  providers: [
    ProjectsService,
    ProjectsRepository,
    { provide: Clock, useValue: clock },
  ],
})
export class ProjectsModule {}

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

const FIND_TASK_FOR_PREDECESSOR_SQL = `
  SELECT id,
         task_no,
         project_id,
         status,
         predecessor_task_id,
         predecessor_lag_days
    FROM task
   WHERE id = $1::bigint
     AND project_id = $2::bigint
   FOR UPDATE
`;

const FIND_PREDECESSOR_CHAIN_SQL = `
  WITH RECURSIVE chain AS (
    SELECT t.id,
           t.predecessor_task_id,
           1 AS depth
      FROM task t
     WHERE t.id = $1::bigint
    UNION ALL
    SELECT t.id,
           t.predecessor_task_id,
           c.depth + 1
      FROM task t
      JOIN chain c ON t.id = c.predecessor_task_id
     WHERE c.predecessor_task_id IS NOT NULL
       AND c.depth < 60
  )
  SELECT EXISTS (
    SELECT 1
      FROM chain
     WHERE chain.predecessor_task_id = $2::bigint
  ) AS cycle
`;

const UPDATE_TASK_PREDECESSOR_SQL = `
  UPDATE task
     SET predecessor_task_id = $2,
         predecessor_lag_days = $3,
         updated_at = $4
   WHERE id = $1
`;

const LIST_GANTT_TASKS_SQL = `
  SELECT t.id,
         t.task_no,
         t.title,
         t.owner_id,
         u.display_name AS owner_name,
         t.status,
         t.progress,
         t.start_date,
         t.due_date,
         t.predecessor_task_id,
         t.predecessor_lag_days
    FROM task t
    JOIN app_user u ON u.id = t.owner_id
   WHERE t.project_id = $1
     AND t.status <> 'cancelled'
   ORDER BY t.start_date ASC, t.id ASC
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

const LIST_PROJECT_ATTACHMENTS_SQL = `
  SELECT a.id,
         a.owner_type,
         a.owner_id,
         a.stored_name,
         a.original_name,
         a.mime,
         a.size,
         a.sha256,
         a.uploaded_by,
         u.display_name AS uploader_name,
         a.created_at
    FROM attachment a
    JOIN app_user u ON u.id = a.uploaded_by
   WHERE a.owner_type = 'project'
     AND a.owner_id = $1::bigint
   ORDER BY a.created_at DESC, a.id DESC
`;

const FIND_PROJECT_ATTACHMENT_BY_ID_SQL = `
  SELECT a.id,
         a.owner_type,
         a.owner_id,
         a.stored_name,
         a.original_name,
         a.mime,
         a.size,
         a.sha256,
         a.uploaded_by,
         u.display_name AS uploader_name,
         a.created_at
    FROM attachment a
    JOIN app_user u ON u.id = a.uploaded_by
   WHERE a.owner_type = 'project'
     AND a.owner_id = $1::bigint
     AND a.id = $2::bigint
`;

const FIND_PROJECT_ATTACHMENT_FOR_UPDATE_SQL = `
  SELECT a.id,
         a.owner_type,
         a.owner_id,
         a.stored_name,
         a.original_name,
         a.mime,
         a.size,
         a.sha256,
         a.uploaded_by,
         u.display_name AS uploader_name,
         a.created_at
    FROM attachment a
    JOIN app_user u ON u.id = a.uploaded_by
   WHERE a.owner_type = 'project'
     AND a.owner_id = $1::bigint
     AND a.id = $2::bigint
   FOR UPDATE OF a
`;

const DELETE_PROJECT_ATTACHMENT_SQL = `
  DELETE FROM attachment
   WHERE owner_type = 'project'
     AND owner_id = $1::bigint
     AND id = $2::bigint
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

export interface PredecessorTaskRow {
  id: number;
  task_no: string;
  project_id: number;
  status: string;
  predecessor_task_id: number | null;
  predecessor_lag_days: number;
}

export interface GanttTaskRow {
  id: number;
  task_no: string;
  title: string;
  owner_id: number;
  owner_name: string;
  status: string;
  progress: number;
  start_date: string;
  due_date: string;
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

export interface ProjectAttachmentRow {
  id: number;
  owner_type: string;
  owner_id: number;
  stored_name: string;
  original_name: string;
  mime: string;
  size: number;
  sha256: string;
  uploaded_by: number;
  uploader_name: string;
  created_at: Date;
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

  async findTaskForPredecessor(
    q: Queryable,
    projectId: number,
    taskId: number,
  ): Promise<PredecessorTaskRow | null> {
    const result = await q.query<PredecessorTaskRow>(
      FIND_TASK_FOR_PREDECESSOR_SQL,
      [taskId, projectId],
    );
    return result.rows[0] ?? null;
  }

  async findPredecessorChain(
    q: Queryable,
    startTaskId: number,
    taskId: number,
  ): Promise<boolean> {
    const result = await q.query<{ cycle: boolean }>(
      FIND_PREDECESSOR_CHAIN_SQL,
      [startTaskId, taskId],
    );
    return result.rows[0]?.cycle ?? false;
  }

  async updateTaskPredecessor(
    q: Queryable,
    taskId: number,
    predecessorTaskId: number | null,
    lagDays: number,
    now: Date,
  ): Promise<void> {
    await q.query(UPDATE_TASK_PREDECESSOR_SQL, [
      taskId,
      predecessorTaskId,
      lagDays,
      now,
    ]);
  }

  async listGanttTasks(
    q: Queryable,
    projectId: number,
  ): Promise<GanttTaskRow[]> {
    const result = await q.query<GanttTaskRow>(LIST_GANTT_TASKS_SQL, [projectId]);

    return result.rows.map((row) => ({
      id: Number(row.id),
      task_no: row.task_no,
      title: row.title,
      owner_id: Number(row.owner_id),
      owner_name: row.owner_name,
      status: row.status,
      progress: Number(row.progress),
      start_date: this.formatDate(row.start_date),
      due_date: this.formatDate(row.due_date),
      predecessor_task_id:
        row.predecessor_task_id === null ? null : Number(row.predecessor_task_id),
      predecessor_lag_days: Number(row.predecessor_lag_days),
    }));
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

  async listProjectAttachments(
    q: Queryable,
    projectId: number,
  ): Promise<ProjectAttachmentRow[]> {
    const result = await q.query<ProjectAttachmentRow>(
      LIST_PROJECT_ATTACHMENTS_SQL,
      [projectId],
    );
    return result.rows;
  }

  async findProjectAttachmentById(
    q: Queryable,
    projectId: number,
    attachmentId: number,
  ): Promise<ProjectAttachmentRow | null> {
    const result = await q.query<ProjectAttachmentRow>(
      FIND_PROJECT_ATTACHMENT_BY_ID_SQL,
      [projectId, attachmentId],
    );
    return result.rows[0] ?? null;
  }

  async findProjectAttachmentForUpdate(
    q: Queryable,
    projectId: number,
    attachmentId: number,
  ): Promise<ProjectAttachmentRow | null> {
    const result = await q.query<ProjectAttachmentRow>(
      FIND_PROJECT_ATTACHMENT_FOR_UPDATE_SQL,
      [projectId, attachmentId],
    );
    return result.rows[0] ?? null;
  }

  async deleteProjectAttachment(
    q: Queryable,
    projectId: number,
    attachmentId: number,
  ): Promise<boolean> {
    const result = await q.query(DELETE_PROJECT_ATTACHMENT_SQL, [
      projectId,
      attachmentId,
    ]);
    return (result.rowCount ?? 0) > 0;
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

### apps/api/src/modules/projects/projects.service.ts
```
import { Injectable } from '@nestjs/common';

import { Clock } from '../../common/clock';
import { AppError } from '../../common/errors/app-error';
import { DbService } from '../../db/db.service';
import type { Queryable } from '../../db/types';
import { AuditService } from '../audit/audit.service';
import type { UploadedFileInput } from '../files/files.dto';
import { FilesService } from '../files/files.service';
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
  SetPredecessorBody,
} from './projects.dto';
import {
  ProjectsRepository,
  type ProjectAttachmentRow,
} from './projects.repository';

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
    private readonly filesService: FilesService,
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

  async listProjectAttachments(
    actor: Actor,
    projectId: number,
  ): Promise<{ items: ProjectAttachmentRow[] }> {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }

    const items = await this.repository.listProjectAttachments(
      this.db,
      projectId,
    );

    return { items };
  }

  async uploadAttachment(
    actor: Actor,
    projectId: number,
    file: UploadedFileInput,
    requestId?: string,
  ): Promise<ProjectAttachmentRow> {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
    }

    let storedName: string | null = null;

    try {
      await this.db.tx(async (q) => {
        const current = await this.repository.findProjectForWrite(q, projectId);
        if (!current) {
          throw new AppError('NOT_FOUND', '项目不存在');
        }

        if (current.status === 'completed' || current.status === 'cancelled') {
          throw new AppError(
            'RULE_TASK_STATE_INVALID',
            '项目已结束，不能上传附件',
          );
        }

        const attachment = await this.filesService.storeProjectAttachment(
          file,
          projectId,
          actor,
          requestId,
          q,
        );
        storedName = attachment.stored_name;
      });
    } catch (error) {
      if (storedName) {
        await this.filesService.removeStoredFile(storedName);
      }
      throw error;
    }

    const attachmentId = await this.db.tx(async (q) => {
      const row = await this.repository.findProjectAttachmentById(
        q,
        projectId,
        storedName ? await this.findAttachmentIdByStoredName(q, projectId, storedName) : -1,
      );
      return row?.id ?? null;
    });

    if (attachmentId === null) {
      throw new AppError('INTERNAL_ERROR', '附件上传失败');
    }

    const row = await this.repository.findProjectAttachmentById(
      this.db,
      projectId,
      attachmentId,
    );
    if (!row) {
      throw new AppError('INTERNAL_ERROR', '附件上传失败');
    }

    return row;
  }

  private async findAttachmentIdByStoredName(
    q: Queryable,
    projectId: number,
    storedName: string,
  ): Promise<number | null> {
    const row = await this.repository.findProjectAttachmentByStoredName(
      q,
      projectId,
      storedName,
    );
    return row?.id ?? null;
  }

  async downloadAttachment(
    actor: Actor,
    projectId: number,
    attachmentId: number,
  ): Promise<{ record: ProjectAttachmentRow; absolutePath: string }> {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }

    const record = await this.repository.findProjectAttachmentById(
      this.db,
      projectId,
      attachmentId,
    );
    if (!record) {
      throw new AppError('NOT_FOUND', '附件不存在');
    }

    const absolutePath = await this.filesService.ensureStoredFileReadable(
      record.stored_name,
    );

    return { record, absolutePath };
  }

  async removeAttachment(
    actor: Actor,
    projectId: number,
    attachmentId: number,
  ): Promise<void> {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }

    let storedName: string | null = null;

    await this.db.tx(async (q) => {
      const current = await this.repository.findProjectForWrite(q, projectId);
      if (!current) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }

      if (current.status === 'completed' || current.status === 'cancelled') {
        throw new AppError(
          'RULE_TASK_STATE_INVALID',
          '项目已结束，不能删除附件',
        );
      }

      const record = await this.repository.findProjectAttachmentForUpdate(
        q,
        projectId,
        attachmentId,
      );
      if (!record) {
        throw new AppError('NOT_FOUND', '附件不存在');
      }

      if (!access.can_manage && record.uploaded_by !== actor.id) {
        throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
      }

      const deleted = await this.repository.deleteProjectAttachment(
        q,
        projectId,
        attachmentId,
      );
      if (!deleted) {
        throw new AppError('NOT_FOUND', '附件不存在');
      }

      storedName = record.stored_name;

      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.attachment_delete',
          targetType: 'attachment',
          targetId: String(attachmentId),
          before: {
            owner_type: 'project',
            owner_id: projectId,
            original_name: record.original_name,
            size: record.size,
            mime: record.mime,
          },
          reason: '删除项目附件',
          result: 'success',
        },
        q,
      );
    });

    if (storedName) {
      await this.filesService.removeStoredFile(storedName);
    }
  }

  async setTaskPredecessor(
    actor: Actor,
    projectId: number,
    taskId: number,
    body: SetPredecessorBody,
  ) {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
    }

    return this.db.tx(async (q) => {
      const project = await this.repository.findProjectForWrite(q, projectId);
      if (!project) {
        throw new AppError('NOT_FOUND', '项目不存在');
      }

      if (project.status !== 'active') {
        throw new AppError('RULE_TASK_STATE_INVALID', '项目不是进行中');
      }

      const current = await this.repository.findTaskForPredecessor(
        q,
        projectId,
        taskId,
      );
      if (!current) {
        throw new AppError('NOT_FOUND', '任务不存在');
      }

      let predecessorTaskId: number | null;
      let lagDays: number;

      if (body.predecessor_task_id === null) {
        predecessorTaskId = null;
        lagDays = 0;
      } else {
        if (body.predecessor_task_id === taskId) {
          throw new AppError('VALIDATION_FAILED', '不能把自己设为前置');
        }

        const predecessor = await this.repository.findTaskForPredecessor(
          q,
          projectId,
          body.predecessor_task_id,
        );
        if (!predecessor || predecessor.status === 'cancelled') {
          throw new AppError(
            'VALIDATION_FAILED',
            '前置任务必须是本项目未取消的任务',
          );
        }

        const hasCycle = await this.repository.findPredecessorChain(
          q,
          body.predecessor_task_id,
          taskId,
        );
        if (hasCycle) {
          throw new AppError('VALIDATION_FAILED', '前置关系不能成环');
        }

        predecessorTaskId = body.predecessor_task_id;
        lagDays = body.lag_days;
      }

      const now = this.clock.now();
      await this.repository.updateTaskPredecessor(
        q,
        taskId,
        predecessorTaskId,
        lagDays,
        now,
      );

      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'project.task_predecessor',
          targetType: 'task',
          targetId: String(taskId),
          before: {
            predecessor_task_id: current.predecessor_task_id,
            predecessor_lag_days: current.predecessor_lag_days,
          },
          after: {
            predecessor_task_id: predecessorTaskId,
            predecessor_lag_days: lagDays,
          },
        },
        q,
      );

      return {
        task_id: taskId,
        predecessor_task_id: predecessorTaskId,
        predecessor_lag_days: lagDays,
      };
    });
  }

  async getGantt(actor: Actor, projectId: number) {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }

    const base = await this.repository.findDetailBase(
      this.db,
      projectId,
      actor.id,
    );
    if (!base) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }

    const tasks = await this.repository.listGanttTasks(this.db, projectId);

    return {
      project: {
        id: base.id,
        code: base.code,
        name: base.name,
        status: base.status,
      },
      can_manage: access.can_manage,
      tasks,
    };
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

### apps/api/test/projects-attachments.spec.ts
```
import { describe, expect, it } from 'vitest';

import { AppError } from '../src/common/errors/app-error';
import {
  assertAllowedMime,
  assertMagic,
  assertSizeAllowed,
  NORMAL_FILE_MAX,
  VIDEO_FILE_MAX,
} from '../src/modules/files/file-validation';

describe('项目附件文件校验', () => {
  it('T-PRJ09A-001 允许白名单 MIME', () => {
    expect(() => assertAllowedMime('image/png')).not.toThrow();
    expect(() => assertAllowedMime('video/mp4')).not.toThrow();
    expect(() => assertAllowedMime('text/plain')).not.toThrow();
  });

  it('T-PRJ09A-002 拒绝非白名单 MIME', () => {
    expect(() => assertAllowedMime('text/html')).toThrow(AppError);
  });

  it('T-PRJ09A-003 普通文件 20MB 边界', () => {
    expect(() =>
      assertSizeAllowed('application/pdf', NORMAL_FILE_MAX),
    ).not.toThrow();
    expect(() =>
      assertSizeAllowed('application/pdf', NORMAL_FILE_MAX + 1),
    ).toThrow(AppError);
  });

  it('T-PRJ09A-004 视频文件 100MB 边界', () => {
    expect(() =>
      assertSizeAllowed('video/mp4', VIDEO_FILE_MAX),
    ).not.toThrow();
    expect(() =>
      assertSizeAllowed('video/mp4', VIDEO_FILE_MAX + 1),
    ).toThrow(AppError);
  });

  it('T-PRJ09A-005 PNG 魔数匹配', () => {
    const png = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    ]);
    expect(() => assertMagic('image/png', png)).not.toThrow();
  });

  it('T-PRJ09A-006 MIME 与内容不一致拒绝', () => {
    const fake = Buffer.from([0x00, 0x01, 0x02]);
    expect(() => assertMagic('image/png', fake)).toThrow(AppError);
  });

  it('T-PRJ09A-007 text/plain 跳过魔数校验', () => {
    expect(() => assertMagic('text/plain', Buffer.alloc(0))).not.toThrow();
  });
});

```

### docs/api/paths/projects.yaml
```
/projects:
  get:
    operationId: listProjects
    tags:
      - projects
    summary: 项目列表
    parameters:
      - name: status
        in: query
        required: false
        description: 按项目状态精确筛选。
        schema:
          type: string
          enum: [active, paused, completed, cancelled]
      - name: keyword
        in: query
        required: false
        description: 按项目名称或编码模糊筛选。
        schema:
          type: string
          maxLength: 100
    responses:
      '200':
        description: 成功
        content:
          application/json:
            schema:
              type: object
              required: [items]
              properties:
                items:
                  type: array
                  items:
                    type: object
                    required:
                      - id
                      - code
                      - name
                      - description
                      - difficulty
                      - priority
                      - status
                      - pm_id
                      - pm_name
                      - member_count
                      - task_total
                      - task_accepted
                      - progress
                      - plan_start
                      - plan_end
                      - can_manage
                      - show_points
                    properties:
                      id:
                        type: integer
                        format: int64
                      code:
                        type: string
                      name:
                        type: string
                      description:
                        type: string
                      difficulty:
                        type: string
                        enum: [S, M, L, XL]
                      priority:
                        type: string
                        enum: [P0, P1, P2, P3]
                      status:
                        type: string
                        enum: [active, paused, completed, cancelled]
                      pm_id:
                        type: integer
                        format: int64
                      pm_name:
                        type: string
                      member_count:
                        type: integer
                      task_total:
                        type: integer
                      task_accepted:
                        type: integer
                      progress:
                        type: integer
                      plan_start:
                        type: [string, 'null']
                        format: date
                      plan_end:
                        type: [string, 'null']
                        format: date
                      can_manage:
                        type: boolean
                      show_points:
                        type: boolean
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
  post:
    operationId: createProject
    tags:
      - projects
    summary: 新建项目
    requestBody:
      required: true
      content:
        application/json:
          schema:
            type: object
            additionalProperties: false
            required: [name, pm_id]
            properties:
              name:
                type: string
                minLength: 1
                maxLength: 100
              code:
                type: string
                pattern: '^[A-Za-z0-9_-]{2,32}$'
              description:
                type: string
                maxLength: 2000
                default: ''
              difficulty:
                type: string
                enum: [S, M, L, XL]
                default: M
              priority:
                type: string
                enum: [P0, P1, P2, P3]
                default: P2
              pm_id:
                type: integer
                format: int64
                minimum: 1
              member_ids:
                type: array
                maxItems: 100
                uniqueItems: true
                items:
                  type: integer
                  format: int64
                  minimum: 1
              deliverables:
                type: array
                items:
                  type: string
                  minLength: 1
    responses:
      '201':
        description: 成功
        content:
          application/json:
            schema: &project_detail_schema
              type: object
              required:
                - id
                - code
                - name
                - description
                - difficulty
                - priority
                - status
                - pm_id
                - pm_name
                - member_count
                - task_total
                - task_accepted
                - progress
                - plan_start
                - plan_end
                - can_manage
                - deliverables
                - paused_at
                - created_at
                - show_points
                - members
              properties:
                id:
                  type: integer
                  format: int64
                code:
                  type: string
                name:
                  type: string
                description:
                  type: string
                difficulty:
                  type: string
                  enum: [S, M, L, XL]
                priority:
                  type: string
                  enum: [P0, P1, P2, P3]
                status:
                  type: string
                  enum: [active, paused, completed, cancelled]
                pm_id:
                  type: integer
                  format: int64
                pm_name:
                  type: string
                member_count:
                  type: integer
                task_total:
                  type: integer
                task_accepted:
                  type: integer
                progress:
                  type: integer
                plan_start:
                  type: [string, 'null']
                  format: date
                plan_end:
                  type: [string, 'null']
                  format: date
                can_manage:
                  type: boolean
                deliverables:
                  type: array
                  items:
                    type: object
                    required: [text, done]
                    properties:
                      text:
                        type: string
                      done:
                        type: boolean
                paused_at:
                  type: [string, 'null']
                  format: date-time
                created_at:
                  type: string
                  format: date-time
                show_points:
                  type: boolean
                members:
                  type: array
                  items:
                    type: object
                    required:
                      - user_id
                      - display_name
                      - member_role
                      - is_pm
                      - open_task_count
                    properties:
                      user_id:
                        type: integer
                        format: int64
                      display_name:
                        type: string
                      member_role:
                        type: string
                        enum: [member, observer]
                      is_pm:
                        type: boolean
                      open_task_count:
                        type: integer
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '409':
        description: 项目编号已存在
        content:
          application/json:
            schema:
              type: object
              required: [code, message]
              properties:
                code:
                  type: string
                message:
                  type: string
                details:
                  type: object
                  nullable: true
                requestId:
                  type: string

/projects/member-options:
  get:
    operationId: listProjectMemberOptions
    tags:
      - projects
    summary: 可加入项目的用户下拉选项
    responses:
      '200':
        description: 成功
        content:
          application/json:
            schema:
              type: object
              required: [items]
              properties:
                items:
                  type: array
                  items:
                    type: object
                    required: [id, display_name]
                    properties:
                      id:
                        type: integer
                        format: int64
                      display_name:
                        type: string
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'

/projects/options:
  get:
    operationId: listProjectOptions
    tags:
      - projects
    summary: 当前用户可挂任务的项目下拉选项
    responses:
      '200':
        description: 成功
        content:
          application/json:
            schema:
              type: object
              required: [items]
              properties:
                items:
                  type: array
                  items:
                    type: object
                    required: [id, code, name]
                    properties:
                      id:
                        type: integer
                        format: int64
                      code:
                        type: string
                      name:
                        type: string
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'

/projects/{id}:
  get:
    operationId: getProject
    tags:
      - projects
    summary: 获取项目详情
    parameters:
      - name: id
        in: path
        required: true
        description: 项目 ID。
        schema:
          type: integer
          format: int64
          minimum: 1
    responses:
      '200':
        description: 成功
        content:
          application/json:
            schema: *project_detail_schema
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'
  patch:
    operationId: updateProject
    tags:
      - projects
    summary: 编辑项目
    parameters:
      - name: id
        in: path
        required: true
        description: 项目 ID。
        schema:
          type: integer
          format: int64
          minimum: 1
    requestBody:
      required: true
      content:
        application/json:
          schema:
            type: object
            additionalProperties: false
            minProperties: 1
            properties:
              name:
                type: string
                minLength: 1
                maxLength: 100
              description:
                type: string
                maxLength: 2000
              difficulty:
                type: string
                enum: [S, M, L, XL]
              priority:
                type: string
                enum: [P0, P1, P2, P3]
              pm_id:
                type: integer
                format: int64
                minimum: 1
              deliverables:
                type: array
                items:
                  type: object
                  required: [text, done]
                  properties:
                    text:
                      type: string
                    done:
                      type: boolean
    responses:
      '200':
        description: 成功
        content:
          application/json:
            schema: *project_detail_schema
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'
      '422':
        description: 项目已结束，不能修改
        content:
          application/json:
            schema:
              type: object
              required: [code, message]
              properties:
                code:
                  type: string
                message:
                  type: string
                details:
                  type: object
                  nullable: true
                requestId:
                  type: string
  delete:
    operationId: deleteProject
    tags:
      - projects
    summary: 删除项目
    parameters:
      - name: id
        in: path
        required: true
        description: 项目 ID。
        schema:
          type: integer
          format: int64
          minimum: 1
    responses:
      '204':
        description: 成功
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'
      '422':
        description: 项目还有未取消的任务，不能删除
        content:
          application/json:
            schema:
              type: object
              required: [code, message]
              properties:
                code:
                  type: string
                message:
                  type: string
                details:
                  type: object
                  nullable: true
                requestId:
                  type: string

/projects/{id}/members:
  post:
    operationId: addProjectMember
    tags:
      - projects
    summary: 给项目添加成员
    parameters:
      - name: id
        in: path
        required: true
        description: 项目 ID。
        schema:
          type: integer
          format: int64
          minimum: 1
    requestBody:
      required: true
      content:
        application/json:
          schema:
            type: object
            additionalProperties: false
            required: [user_id]
            properties:
              user_id:
                type: integer
                format: int64
                minimum: 1
              member_role:
                type: string
                enum: [member, observer]
                default: member
    responses:
      '201':
        description: 成功，返回项目详情
        content:
          application/json:
            schema: *project_detail_schema
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'
      '409':
        description: 已经是项目成员
        content:
          application/json:
            schema:
              type: object
              required: [code, message]
              properties:
                code:
                  type: string
                message:
                  type: string
                details:
                  type: object
                  nullable: true
                requestId:
                  type: string
      '422':
        description: 项目已结束，不能修改
        content:
          application/json:
            schema:
              type: object
              required: [code, message]
              properties:
                code:
                  type: string
                message:
                  type: string
                details:
                  type: object
                  nullable: true
                requestId:
                  type: string

/projects/{id}/members/{userId}:
  delete:
    operationId: removeProjectMember
    tags:
      - projects
    summary: 移除项目成员
    parameters:
      - name: id
        in: path
        required: true
        description: 项目 ID。
        schema:
          type: integer
          format: int64
          minimum: 1
      - name: userId
        in: path
        required: true
        description: 成员用户 ID。
        schema:
          type: integer
          format: int64
          minimum: 1
    responses:
      '204':
        description: 成功
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'
      '422':
        description: 业务规则不允许移除
        content:
          application/json:
            schema:
              type: object
              required: [code, message]
              properties:
                code:
                  type: string
                message:
                  type: string
                details:
                  type: object
                  nullable: true
                requestId:
                  type: string

/projects/{id}/tasks:
  get:
    operationId: listProjectTasks
    tags:
      - projects
    summary: 项目任务列表
    parameters:
      - name: id
        in: path
        required: true
        description: 项目 ID。
        schema:
          type: integer
          format: int64
          minimum: 1
    responses:
      '200':
        description: 成功
        content:
          application/json:
            schema:
              type: object
              required: [items]
              properties:
                items:
                  type: array
                  items:
                    type: object
                    required:
                      - id
                      - task_no
                      - title
                      - category
                      - owner_id
                      - owner_name
                      - status
                      - progress
                      - start_date
                      - due_date
                      - plan_days
                      - fixed_points
                      - predecessor_task_id
                      - predecessor_lag_days
                    properties:
                      id:
                        type: integer
                        format: int64
                      task_no:
                        type: string
                      title:
                        type: string
                      category:
                        type: string
                      owner_id:
                        type: integer
                        format: int64
                      owner_name:
                        type: string
                      status:
                        type: string
                      progress:
                        type: integer
                      start_date:
                        type: string
                        format: date
                      due_date:
                        type: string
                        format: date
                      plan_days:
                        type: number
                      fixed_points:
                        type: [number, 'null']
                      predecessor_task_id:
                        type: [integer, 'null']
                        format: int64
                      predecessor_lag_days:
                        type: integer
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'

/projects/{id}/tasks/{taskId}/predecessor:
  put:
    operationId: setProjectTaskPredecessor
    tags:
      - projects
    summary: 设置或清除项目任务前置任务
    parameters:
      - name: id
        in: path
        required: true
        description: 项目 ID。
        schema:
          type: integer
          format: int64
          minimum: 1
      - name: taskId
        in: path
        required: true
        description: 任务 ID。
        schema:
          type: integer
          format: int64
          minimum: 1
    requestBody:
      required: true
      content:
        application/json:
          schema:
            type: object
            additionalProperties: false
            required: [predecessor_task_id]
            properties:
              predecessor_task_id:
                type: [integer, 'null']
                format: int64
                minimum: 1
              lag_days:
                type: integer
                minimum: 0
                maximum: 5
                default: 0
    responses:
      '200':
        description: 成功
        content:
          application/json:
            schema:
              type: object
              required: [task_id, predecessor_task_id, predecessor_lag_days]
              properties:
                task_id:
                  type: integer
                  format: int64
                predecessor_task_id:
                  type: [integer, 'null']
                  format: int64
                predecessor_lag_days:
                  type: integer
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'
      '422':
        description: 业务规则不允许设置前置
        content:
          application/json:
            schema:
              type: object
              required: [code, message]
              properties:
                code:
                  type: string
                message:
                  type: string
                details:
                  type: object
                  nullable: true
                requestId:
                  type: string

/projects/{id}/gantt:
  get:
    operationId: getProjectGantt
    tags:
      - projects
    summary: 获取项目甘特图数据
    parameters:
      - name: id
        in: path
        required: true
        description: 项目 ID。
        schema:
          type: integer
          format: int64
          minimum: 1
    responses:
      '200':
        description: 成功
        content:
          application/json:
            schema:
              type: object
              required: [project, can_manage, tasks]
              properties:
                project:
                  type: object
                  required: [id, code, name, status]
                  properties:
                    id:
                      type: integer
                      format: int64
                    code:
                      type: string
                    name:
                      type: string
                    status:
                      type: string
                      enum: [active, paused, completed, cancelled]
                can_manage:
                  type: boolean
                tasks:
                  type: array
                  items:
                    type: object
                    required:
                      - id
                      - task_no
                      - title
                      - owner_id
                      - owner_name
                      - status
                      - progress
                      - start_date
                      - due_date
                      - predecessor_task_id
                      - predecessor_lag_days
                    properties:
                      id:
                        type: integer
                        format: int64
                      task_no:
                        type: string
                      title:
                        type: string
                      owner_id:
                        type: integer
                        format: int64
                      owner_name:
                        type: string
                      status:
                        type: string
                      progress:
                        type: integer
                      start_date:
                        type: string
                        format: date
                      due_date:
                        type: string
                        format: date
                      predecessor_task_id:
                        type: [integer, 'null']
                        format: int64
                      predecessor_lag_days:
                        type: integer
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'

/projects/{id}/complete:
  post:
    operationId: completeProject
    tags:
      - projects
    summary: 完成项目
    parameters:
      - name: id
        in: path
        required: true
        description: 项目 ID。
        schema:
          type: integer
          format: int64
          minimum: 1
    requestBody:
      required: true
      content:
        application/json:
          schema:
            type: object
            additionalProperties: false
            properties:
              reason:
                type: string
                minLength: 2
                maxLength: 500
    responses:
      '200':
        description: 成功，返回项目详情
        content:
          application/json:
            schema: *project_detail_schema
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'
      '422':
        description: 业务规则不允许完成
        content:
          application/json:
            schema:
              type: object
              required: [code, message]
              properties:
                code:
                  type: string
                message:
                  type: string
                details:
                  type: object
                  nullable: true
                requestId:
                  type: string

/projects/{id}/reopen:
  post:
    operationId: reopenProject
    tags:
      - projects
    summary: 重开已完成项目
    parameters:
      - name: id
        in: path
        required: true
        description: 项目 ID。
        schema:
          type: integer
          format: int64
          minimum: 1
    requestBody:
      required: true
      content:
        application/json:
          schema:
            type: object
            additionalProperties: false
            required: [reason]
            properties:
              reason:
                type: string
                minLength: 2
                maxLength: 500
    responses:
      '200':
        description: 成功，返回项目详情
        content:
          application/json:
            schema: *project_detail_schema
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'
      '422':
        description: 业务规则不允许重开
        content:
          application/json:
            schema:
              type: object
              required: [code, message]
              properties:
                code:
                  type: string
                message:
                  type: string
                details:
                  type: object
                  nullable: true
                requestId:
                  type: string

/projects/{id}/status-logs:
  get:
    operationId: listProjectStatusLogs
    tags:
      - projects
    summary: 项目状态变更日志
    parameters:
      - name: id
        in: path
        required: true
        description: 项目 ID。
        schema:
          type: integer
          format: int64
          minimum: 1
    responses:
      '200':
        description: 成功
        content:
          application/json:
            schema:
              type: object
              required: [items]
              properties:
                items:
                  type: array
                  items:
                    type: object
                    required:
                      - id
                      - from_status
                      - to_status
                      - reason
                      - actor_id
                      - actor_name
                      - created_at
                    properties:
                      id:
                        type: integer
                        format: int64
                      from_status:
                        type: string
                      to_status:
                        type: string
                      reason:
                        type: string
                      actor_id:
                        type: integer
                        format: int64
                      actor_name:
                        type: string
                      created_at:
                        type: string
                        format: date-time
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'

/projects/{id}/pause:
  post:
    operationId: pauseProject
    tags:
      - projects
    summary: 暂停项目
    parameters:
      - name: id
        in: path
        required: true
        description: 项目 ID。
        schema:
          type: integer
          format: int64
          minimum: 1
    requestBody:
      required: true
      content:
        application/json:
          schema:
            type: object
            additionalProperties: false
            required: [reason]
            properties:
              reason:
                type: string
                minLength: 2
                maxLength: 500
    responses:
      '200':
        description: 成功，返回项目详情
        content:
          application/json:
            schema: *project_detail_schema
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'
      '422':
        description: 业务规则不允许暂停
        content:
          application/json:
            schema:
              type: object
              required: [code, message]
              properties:
                code:
                  type: string
                message:
                  type: string
                details:
                  type: object
                  nullable: true
                requestId:
                  type: string

/projects/{id}/resume:
  post:
    operationId: resumeProject
    tags:
      - projects
    summary: 恢复暂停项目，并按暂停期间工作日数顺延未完成任务
    parameters:
      - name: id
        in: path
        required: true
        description: 项目 ID。
        schema:
          type: integer
          format: int64
          minimum: 1
    requestBody:
      required: true
      content:
        application/json:
          schema:
            type: object
            additionalProperties: false
            required: [reason]
            properties:
              reason:
                type: string
                minLength: 2
                maxLength: 500
    responses:
      '200':
        description: 成功
        content:
          application/json:
            schema:
              type: object
              required:
                - project
                - shifted_task_ids
                - needs_manual_adjust
                - shift_workdays
              properties:
                project:
                  *project_detail_schema
                shifted_task_ids:
                  type: array
                  items:
                    type: integer
                    format: int64
                needs_manual_adjust:
                  type: array
                  items:
                    type: integer
                    format: int64
                shift_workdays:
                  type: integer
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'
      '422':
        description: 业务规则不允许恢复
        content:
          application/json:
            schema:
              type: object
              required: [code, message]
              properties:
                code:
                  type: string
                message:
                  type: string
                details:
                  type: object
                  nullable: true
                requestId:
                  type: string

/projects/{id}/cancel:
  post:
    operationId: cancelProject
    tags:
      - projects
    summary: 取消项目，并取消本项目所有未验收任务
    parameters:
      - name: id
        in: path
        required: true
        description: 项目 ID。
        schema:
          type: integer
          format: int64
          minimum: 1
    requestBody:
      required: true
      content:
        application/json:
          schema:
            type: object
            additionalProperties: false
            required: [reason]
            properties:
              reason:
                type: string
                minLength: 2
                maxLength: 500
    responses:
      '200':
        description: 成功
        content:
          application/json:
            schema:
              type: object
              required: [project, cancelled_task_ids]
              properties:
                project:
                  *project_detail_schema
                cancelled_task_ids:
                  type: array
                  items:
                    type: integer
                    format: int64
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'
      '422':
        description: 项目已结束
        content:
          application/json:
            schema:
              type: object
              required: [code, message]
              properties:
                code:
                  type: string
                message:
                  type: string
                details:
                  type: object
                  nullable: true
                requestId:
                  type: string

/projects/{id}/attachments:
  get:
    operationId: listProjectAttachments
    tags:
      - projects
    summary: 项目附件列表
    parameters:
      - name: id
        in: path
        required: true
        description: 项目 ID。
        schema:
          type: integer
          format: int64
          minimum: 1
    responses:
      '200':
        description: 成功
        content:
          application/json:
            schema:
              type: object
              required: [items]
              properties:
                items:
                  type: array
                  items:
                    type: object
                    required:
                      - id
                      - owner_type
                      - owner_id
                      - stored_name
                      - original_name
                      - mime
                      - size
                      - sha256
                      - uploaded_by
                      - uploader_name
                      - created_at
                    properties:
                      id:
                        type: integer
                        format: int64
                      owner_type:
                        type: string
                        enum: [project]
                      owner_id:
                        type: integer
                        format: int64
                      stored_name:
                        type: string
                      original_name:
                        type: string
                      mime:
                        type: string
                      size:
                        type: integer
                        format: int64
                      sha256:
                        type: string
                      uploaded_by:
                        type: integer
                        format: int64
                      uploader_name:
                        type: string
                      created_at:
                        type: string
                        format: date-time
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'
  post:
    operationId: uploadProjectAttachment
    tags:
      - projects
    summary: 上传项目附件
    parameters:
      - name: id
        in: path
        required: true
        description: 项目 ID。
        schema:
          type: integer
          format: int64
          minimum: 1
    requestBody:
      required: true
      content:
        multipart/form-data:
          schema:
            type: object
            required: [file]
            properties:
              file:
                type: string
                format: binary
    responses:
      '201':
        description: 成功
        content:
          application/json:
            schema: &project_attachment_schema
              type: object
              required:
                - id
                - owner_type
                - owner_id
                - stored_name
                - original_name
                - mime
                - size
                - sha256
                - uploaded_by
                - uploader_name
                - created_at
              properties:
                id:
                  type: integer
                  format: int64
                owner_type:
                  type: string
                  enum: [project]
                owner_id:
                  type: integer
                  format: int64
                stored_name:
                  type: string
                original_name:
                  type: string
                mime:
                  type: string
                size:
                  type: integer
                  format: int64
                sha256:
                  type: string
                uploaded_by:
                  type: integer
                  format: int64
                uploader_name:
                  type: string
                created_at:
                  type: string
                  format: date-time
      '400':
        $ref: '#/components/responses/BadRequest'
      '401':
        $ref: '#/components/responses/Unauthorized'
      '403':
        $ref: '#/components/responses/Forbidden'
      '404':
        $ref: '#/components/responses/NotFound'
      '422':
        description: 项目已结束，不能上传附件
        content:
          application/json:
            schema:
              type: object
              required: [code, message]
              properties:
                code:
                  type: string
                message:
                  type: string
                details:
                  type: object
                  nullable: true
                requestId:
                  type: string

/projects/{id}/attachments/{attachme
…（截断，原文 42187 字符）
```

## 上一轮审核意见与检查报错（必须全部解决）
- [P0] apps/api/src/modules/projects/projects.service.ts：第 393 行将 number | null 传给需要 number 的参数，typecheck/build 失败。 → 对 findAttachmentIdByStoredName 的返回值判空后再传入，或调整该辅助函数返回类型与调用处逻辑。
- [P0] apps/api/src/modules/projects/projects.service.ts：第 419 行调用不存在的 repository 方法 findProjectAttachmentByStoredName，typecheck/build 失败。 → 在 ProjectsRepository 中新增该方法，或改用已有的 findProjectAttachmentById 并调整查询逻辑。
- [P0] apps/api/src/modules/files/file-validation.ts：hasPrefix 在 buffer 为 undefined 时调用 buffer.length 触发 TypeError，导致 files 测试视频超限用例失败。 → 在 hasPrefix 开头增加 Buffer.isBuffer(buffer) 判断，与 matchesMagic 中的防御一致。
- [P1] apps/api/src/modules/projects/projects.service.ts：uploadAttachment 在事务提交后再次开启事务查询附件 ID，逻辑绕且可能产生竞态；应直接返回事务内插入的 attachment。 → 让 storeProjectAttachment 返回完整记录，在事务内直接返回，删除后续按 stored_name 反查的代码。
- [检查失败] typecheck：
```
【关键报错行】
apps/api typecheck: src/modules/projects/projects.service.ts(393,9): error TS2345: Argument of type 'number | null' is not assignable to parameter of type 'number'.
apps/api typecheck: src/modules/projects/projects.service.ts(419,39): error TS2551: Property 'findProjectAttachmentByStoredName' does not exist on type 'ProjectsRepository'. Did you mean 'findProjectAttachmentById'?
apps/api typecheck: Failed
 ERR_PNPM_RECURSIVE_RUN_FIRST_FAIL  @rdw/api@0.0.0 typecheck: `tsc -p tsconfig.json --noEmit`
 ELIFECYCLE  Command failed with exit code 2.
【输出末尾】
> tsc -p tsconfig.build.json

Scope: 3 of 4 workspace projects
packages/shared typecheck$ tsc -p tsconfig.json --noEmit
packages/shared typecheck: Done
apps/api typecheck$ tsc -p tsconfig.json --noEmit
apps/web typecheck$ vue-tsc --noEmit -p tsconfig.json
apps/api typecheck: src/modules/projects/projects.service.ts(393,9): error TS2345: Argument of type 'number | null' is not assignable to parameter of type 'number'.
apps/api typecheck:   Type 'null' is not assignable to type 'number'.
apps/api typecheck: src/modules/projects/projects.service.ts(419,39): error TS2551: Property 'findProjectAttachmentByStoredName' does not exist on type 'ProjectsRepository'. Did you mean 'findProjectAttachmentById'?
apps/api typecheck: Failed
/workspace/projects/rd-workbench/apps/api:
 ERR_PNPM_RECURSIVE_RUN_FIRST_FAIL  @rdw/api@0.0.0 typecheck: `tsc -p tsconfig.json --noEmit`
Exit status 2
 ELIFECYCLE  Command failed with exit code 2.
```
- [检查失败] build：
```
【关键报错行】
apps/api build: src/modules/projects/projects.service.ts(393,9): error TS2345: Argument of type 'number | null' is not assignable to parameter of type 'number'.
apps/api build: src/modules/projects/projects.service.ts(419,39): error TS2551: Property 'findProjectAttachmentByStoredName' does not exist on type 'ProjectsRepository'. Did you mean 'findProjectAttachmentById'?
apps/api build: Failed
 ERR_PNPM_RECURSIVE_RUN_FIRST_FAIL  @rdw/api@0.0.0 build: `tsc -p tsconfig.build.json`
 ELIFECYCLE  Command failed with exit code 2.
【输出末尾】
apps/web build: ╭─────────────────────────────────────────────╮
apps/web build: │ 您好! 欢迎使用 pure-admin 开源项目          │
apps/web build: │ 我们为您精心准备了下面两个贴心的保姆级文档  │
apps/web build: │ https://pure-admin.cn                       │
apps/web build: │ https://pure-admin-utils.netlify.app        │
apps/web build: ╰─────────────────────────────────────────────╯
apps/web build: transforming...
apps/api build: src/modules/projects/projects.service.ts(393,9): error TS2345: Argument of type 'number | null' is not assignable to parameter of type 'number'.
apps/api build:   Type 'null' is not assignable to type 'number'.
apps/api build: src/modules/projects/projects.service.ts(419,39): error TS2551: Property 'findProjectAttachmentByStoredName' does not exist on type 'ProjectsRepository'. Did you mean 'findProjectAttachmentById'?
apps/api build: Failed
/workspace/projects/rd-workbench/apps/api:
 ERR_PNPM_RECURSIVE_RUN_FIRST_FAIL  @rdw/api@0.0.0 build: `tsc -p tsconfig.build.json`
Exit status 2
 ELIFECYCLE  Command failed with exit code 2.
```
- [检查失败] files：
```
【关键报错行】
   × upload limits > 视频超过 100MB 抛 FILE_TOO_LARGE 4ms
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  test/files.spec.ts > upload limits > 视频超过 100MB 抛 FILE_TOO_LARGE
TypeError: Cannot read properties of undefined (reading 'bind')
 Test Files  1 failed (1)
      Tests  1 failed | 14 passed (15)
【输出末尾】
   ✓ magic number > 伪造扩展名（jpg 但内容为文本）抛 FILE_TYPE_NOT_ALLOWED 3ms
   ✓ magic number > 正确 PNG 魔数通过 5ms
   ✓ magic number > text/plain 跳过魔数校验，空文件也通过 4ms
   ✓ download authz > 未登录下载返回 401 1ms
   ✓ download authz > 无数据范围用户下载他人任务附件返回 404 3ms
   ✓ download authz > owner 下载成功且不需要 X-Requested-With 5ms
   ✓ download authz > 路径穿越 stored_name 被拒 3ms
   ✓ download authz > 可见但无写权用户上传返回 403 3ms
   ✓ download authz > 授予任务编辑权限的非 owner 上传返回 201 4ms
   ✓ download authz > 上传缺少 X-Requested-With 返回 422 2ms
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  test/files.spec.ts > upload limits > 视频超过 100MB 抛 FILE_TOO_LARGE
TypeError: Cannot read properties of undefined (reading 'bind')
 Test Files  1 failed (1)
      Tests  1 failed | 14 passed (15)
```
- [扫描] docs/runs/PRJ-09A/r0-backend-prompt.md：v-html
- [扫描] docs/runs/PRJ-09A/r0-reviewer-prompt.md：v-html
- [扫描] docs/runs/PRJ-09A/r1-backend-prompt.md：v-html
- [扫描] docs/runs/PRJ-09A/r1-backend-response.md：v-html
- [扫描] docs/runs/PRJ-09A/r1-reviewer-prompt.md：v-html
- [扫描] docs/runs/PRJ-09A/r2-backend-prompt.md：v-html
- [扫描] docs/runs/PRJ-09A/r2-backend-response.md：v-html

## 再说一遍
只做本任务；只写允许范围内的文件；按输出格式先给 ```json 元信息再给 <<<FILE>>> 块。