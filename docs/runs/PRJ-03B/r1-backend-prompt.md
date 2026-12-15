# PRJ-03B 第 1 轮 backend 提示词（2026-12-15 19:00:01 北京时间）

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

## 任务 PRJ-03B PRJ-03B 项目暂停、恢复（工作日平移）与取消接口

模型档位：pro

## 文件范围（硬性规则）
- 可写（只有这些）：
  - apps/api/src/modules/projects/projects.controller.ts
  - apps/api/src/modules/projects/projects.service.ts
  - apps/api/src/modules/projects/projects.repository.ts
  - apps/api/src/modules/projects/projects.dto.ts
  - apps/api/src/modules/projects/projects.module.ts
  - docs/api/paths/projects.yaml
  - apps/api/src/modules/projects/project-workdays.ts
  - apps/api/test/projects-status-b.spec.ts
- 明确禁止修改（deny，写了会被丢弃并记违规）：
  - apps/web/**
  - packages/**
  - apps/api/migrations/**
  - apps/api/test/helpers/**
  - apps/api/test/projects-read.spec.ts
  - apps/api/test/projects-write.spec.ts
  - apps/api/test/projects-status-a.spec.ts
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
- D1 规格第 9 节 DoD 全部满足　〔验证：审阅 + 测试〕
- D2 规格第 7 节用例（按第 10 节修正）全部存在并通过、无跳过　〔验证：bash /workspace/projects/rd-diag/prj/apitest.sh test/projects-status-b.spec.ts〕
- D3 已有项目测试仍全部通过　〔验证：已有测试检查〕
- D4 projects 路由与契约一致（AI 模块 3 个路由缺失是既有问题，不要改）　〔验证：bash /workspace/projects/rd-diag/prj/openapi_proj_check.sh〕
- D5 lint/typecheck/test/build 通过　〔验证：pnpm lint && pnpm typecheck && pnpm test && pnpm build〕
通用：pnpm lint/typecheck/test/build 全绿；无 any/@ts-ignore；无密钥；SQL 参数化；写入范围外零改动。

## 允许写入范围
- apps/api/src/modules/projects/projects.controller.ts
- apps/api/src/modules/projects/projects.service.ts
- apps/api/src/modules/projects/projects.repository.ts
- apps/api/src/modules/projects/projects.dto.ts
- apps/api/src/modules/projects/projects.module.ts
- docs/api/paths/projects.yaml
- apps/api/src/modules/projects/project-workdays.ts
- apps/api/test/projects-status-b.spec.ts

## 具体要求
严格按 docs/specs/PRJ-03B.md 实现（product 角色编写、总管审核；第 10 节「总管审核修正」优先级最高，如有）。规格编写时前序任务代码尚未合入：若规格对已有代码（方法名、类型、文件结构）的描述与上下文中的实际代码不一致，以实际代码为准，在其基础上追加，不改已有接口行为和已有测试。测试 SQL 同一个 $n 不要用在不同类型位置，必要时显式 ::bigint / ::text。只写允许范围内的文件。契约硬性要求：docs/api/paths/projects.yaml 里禁止用 $ref 指向 '#/paths/...'（例如 '#/paths/~1projects~1{id}/get/responses/200/content/application~1json/schema' 或 '#/paths/.../parameters'），openapi-typescript 会生成 paths[...]["schema"] 导致 api-types.gen.ts 类型错误（PRJ-02B/03A 已踩过）；需要复用的结构直接内联写出，路径参数在每个 operation 里内联写 parameters。只允许 $ref 到 '#/components/...'。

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
    return this.projectsService.pause(request.user, id, body?.reason);
  }

  @Post(':id/resume')
  @HttpCode(200)
  async resume(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Body(new ZodValidationPipe(ProjectStatusReasonSchema))
    body: ProjectStatusReasonBody,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.resume(request.user, id, body?.reason);
  }

  @Post(':id/cancel')
  @HttpCode(200)
  async cancel(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Body(new ZodValidationPipe(ProjectStatusReasonSchema))
    body: ProjectStatusReasonBody,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.cancel(request.user, id, body?.reason);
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

  async pause(actor: Actor, projectId: number, reason?: string) {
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

  async resume(actor: Actor, projectId: number, reason?: string) {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
    }

    const normalizedReason = this.normalizeStatusReason(reason);
    let shiftedTaskIds: number[] = [];
    let needsManualAdjust: number[] = [];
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

  async cancel(actor: Actor, projectId: number, reason?: string) {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
    }

    const normalizedReason = this.normalizeStatusReason(reason);
    let cancelledTaskIds: number[] = [];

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

  private normalizeStatusReason(reason?: string): string {
    if (reason === undefined) {
      throw new AppError('RULE_REASON_REQUIRED', '必须填写原因', undefined, 422);
    }

    const trimmed = reason.trim();
    if (trimmed.length < 2 || trimmed.length > 500) {
      throw new AppError('RULE_REASON_REQUIRED', '必须填写原因', undefined, 422);
    }
    return trimmed;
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

export const ProjectStatusReasonSchema = z
  .object({
    reason: z.string().trim().max(500).optional(),
  })
  .optional();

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
            schema:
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
  parameters:
    - name: id
      in: path
      required: true
      description: 项目 ID。
      schema:
        type: integer
        format: int64
        minimum: 1
  get:
    operationId: getProject
    tags:
      - projects
    summary: 获取项目详情
    responses:
      '200':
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
      '404':
        $ref: '#/components/responses/NotFound'
  patch:
    operationId: updateProject
    tags:
      - projects
    summary: 编辑项目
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
  parameters:
    - name: id
      in: path
      required: true
      description: 项目 ID。
      schema:
        type: integer
        format: int64
        minimum: 1
  post:
    operationId: addProjectMember
    tags:
      - projects
    summary: 给项目添加成员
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
  delete:
    operationId: removeProjectMember
    tags:
      - projects
    summary: 移除项目成员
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
  parameters:
    - name: id
      in: path
      required: true
      description: 项目 ID。
      schema:
        type: integer
        format: int64
        minimum: 1
  get:
    operationId: listProjectTasks
    tags:
      - projects
    summary: 项目任务列表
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

/projects/{id}/complete:
  parameters:
    - name: id
      in: path
      required: true
      description: 项目 ID。
      schema:
        type: integer
        format: int64
        minimum: 1
  post:
    operationId: completeProject
    tags:
      - projects
    summary: 完成项目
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
  parameters:
    - name: id
      in: path
      required: true
      description: 项目 ID。
      schema:
        type: integer
        format: int64
        minimum: 1
  post:
    operationId: reopenProject
    tags:
      - projects
    summary: 重开已完成项目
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
  parameters:
    - name: id
      in: path
      required: true
      description: 项目 ID。
      schema:
        type: integer
        format: int64
        minimum: 1
  get:
    operationId: listProjectStatusLogs
    tags:
      - projects
    summary: 项目状态变更日志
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
  parameters:
    - name: id
      in: path
      required: true
      description: 项目 ID。
      schema:
        type: integer
        format: int64
        minimum: 1
  post:
    operationId: pauseProject
    tags:
      - projects
    summary: 暂停项目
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
  parameters:
    - name: id
      in: path
      required: true
      description: 项目 ID。
      schema:
        type: integer
        format: int64
        minimum: 1
  post:
    operationId: resumeProject
    tags:
      - projects
    summary: 恢复暂停项目，并按暂停期间工作日数顺延未完成任务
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
  parameters:
    - name: id
      in: path
      required: true
      description: 项目 ID。
      schema:
        type: integer
        format: int64
        minimum: 1
  post:
    operationId: cancelProject
    tags:
      - projects
    summary: 取消项目，并取消本项目所有未验收任务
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

### docs/specs/PRJ-03B.md
```
# PRJ-03B 项目暂停、恢复（按工作日顺延）与取消接口 开发规格

## 1 目标与范围

本任务在 PRJ-02A/02B/02C 已建好的 `apps/api/src/modules/projects` 模块上**追加** 3 个状态流转接口：

1. `POST /projects/:id/pause`：暂停项目（仅 active 可暂停）。
2. `POST /projects/:id/resume`：恢复项目（仅 paused 可恢复），并按暂停期间的工作日数顺延本项目未完成任务日期。
3. `POST /projects/:id/cancel`：取消项目（active 或 paused 可取消），并取消本项目所有未验收任务。

**不在本任务内**：项目完成（completed）接口、项目重开接口、前端页面、周期变更审批流程。

**口径（不得改）**：
- 权限复用 PRJ-02A 的 `service.getAccess(userId, projectId)`：先 `visible` 否则 404「项目不存在」，再要求 `can_manage` 否则 403 `PERM_FORBIDDEN`。
- 控制器级 `@RequirePerm('project.view')` 保持不变；三个接口均无方法级权限装饰器，service 内用 `can_manage` 判定。
- 审计用 `AuditService.write`；时间用 `Clock`。
- 状态转换写 `project_status_log` + 审计，事务内完成。
- 错误码只用 `errors.ts` 已有的：`VALIDATION_FAILED` 400、`PERM_FORBIDDEN` 403、`NOT_FOUND` 404、`CONFLICT_DUPLICATE` 409、`RULE_TASK_STATE_INVALID` 422、`RULE_REASON_REQUIRED` 422。
- 原因字段统一：`reason` 去首尾空格后 2–500 字，缺失或过短 → `RULE_REASON_REQUIRED`。
- 不得改动 PRJ-02A/02B/02C 已有接口行为与已有测试。

## 2 要改/新建的文件清单

| 文件 | 操作 | 说明 |
|---|---|---|
| `apps/api/src/modules/projects/projects.controller.ts` | 修改 | 追加 `POST /projects/:id/pause`、`POST /projects/:id/resume`、`POST /projects/:id/cancel` 三个路由 |
| `apps/api/src/modules/projects/projects.service.ts` | 修改 | 追加 `pause`、`resume`、`cancel` 三个方法；注入 `AuditService`、`Clock` |
| `apps/api/src/modules/projects/projects.repository.ts` | 修改 | 追加状态更新、状态日志、任务查询/更新、任务变更日志等 SQL 方法 |
| `apps/api/src/modules/projects/projects.dto.ts` | 修改 | 追加 `ProjectStatusReasonSchema` |
| `apps/api/src/modules/projects/project-workdays.ts` | 新建 | 纯函数 `addWorkdays`、`countWorkdays`、`isWorkday` |
| `docs/api/paths/projects.yaml` | 修改 | 追加 pause、resume、cancel 三个路径契约 |
| `apps/api/test/projects-status-b.spec.ts` | 新建 | 集成测试，`describe('projects status b')` |

**明确不准动的文件**：
- `apps/api/migrations/` 下所有文件
- `packages/shared/src/errors.ts`
- `apps/api/src/modules/rbac/permission.service.ts`
- `apps/api/src/modules/tasks/crud/tasks-crud.repository.ts`
- `apps/api/src/common/guards/auth.guard.ts`
- `apps/api/src/common/decorators/require-perm.decorator.ts`
- `apps/api/src/common/pipes/zod-validation.pipe.ts`
- `apps/api/src/db/db.service.ts`、`apps/api/src/db/types.ts`
- `apps/api/test/helpers/` 下所有文件
- `apps/api/test/projects-read.spec.ts`（已有测试，不得修改）
- `apps/api/test/projects-write.spec.ts`（已有测试，不得修改）
- `apps/api/test/projects-members.spec.ts`（已有测试，不得修改）
- `apps/api/src/modules/projects/project-access.ts`（02A 已建，本任务不修改）
- `apps/api/src/modules/projects/projects.module.ts`（02A 已建，本任务不修改）

## 3 现有代码原文摘录

### 3.1 项目表结构（迁移 0021，原文）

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

create table project_status_log (
  id bigint generated always as identity primary key,
  project_id bigint not null references project(id) on delete restrict,
  from_status text not null,
  to_status text not null,
  reason text not null,
  actor_id bigint not null references app_user(id) on delete restrict,
  created_at timestamptz not null default now()
);
```

### 3.2 task 表结构（迁移 0005，原文）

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

### 3.3 task_change_log 表结构（迁移 0005 + 0012，原文）

出处：`apps/api/migrations/0005_plan_task.sql` + `apps/api/migrations/0012_task_change_log_type.sql`

```sql
create table task_change_log (
  id bigint generated always as identity primary key,
  task_id bigint not null references task(id) on delete restrict,
  changed_by bigint not null references app_user(id) on delete restrict,
  before jsonb not null,
  after jsonb not null,
  reason text,
  created_at timestamptz not null default now()
);
```

```sql
-- task_change_log 增加 type，用于区分状态流转、取消预分冲销等变更类型。
alter table task_change_log
  add column type text not null default 'status_change';
```

**说明**：迁移 0012 给 `task_change_log` 加了 `type` 列，默认值 `'status_change'`。本任务写 task_change_log 时，`type` 用 `'system_adjust'`（系统调整）。若仓库实际迁移中该列允许的值有 CHECK 约束，以迁移原文为准；若没有 CHECK 约束，直接用 `'system_adjust'`。

### 3.4 calendar_day 表结构（口径）

出处：任务大纲「工作日判断：calendar_day 表有该日记录时 kind in ('work','adjust_work') 为工作日、'rest' 为休息；没有记录时周一到周五为工作日」

```sql
-- calendar_day 表（口径，以仓库实际迁移为准）
create table calendar_day (
  id bigint generated always as identity primary key,
  day date not null unique,
  kind text not null check (kind in ('work', 'rest', 'adjust_work')),
  -- 其他字段略
);
```

### 3.5 PermissionService.getCurrentUserContext 签名（原文）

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

### 3.6 DbService 签名（原文）

出处：`apps/api/src/db/db.service.ts`

```typescript
@Injectable()
export class DbService implements OnModuleDestroy {
  async query<T extends import('pg').QueryResultRow = import('pg').QueryResultRow>(
    text: string,
    params?: readonly unknown[],
  ): Promise<import('pg').QueryResult<T>>;

  async tx<T>(fn: (q: Queryable) => Promise<T>): Promise<T>;
}
```

### 3.7 Queryable 接口（原文）

出处：`apps/api/src/db/types.ts`

```typescript
export interface Queryable {
  query<T extends QueryResultRow = QueryResultRow>(
    text: string,
    params?: readonly unknown[],
  ): Promise<QueryResult<T>>;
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
| `NOT_FOUND` | 404 | 资源不存在 |
| `CONFLICT_DUPLICATE` | 409 | 数据重复 |
| `RULE_TASK_STATE_INVALID` | 422 | 任务当前状态不允许该操作 |
| `RULE_REASON_REQUIRED` | 422 | 必须填写原因 |

### 3.10 控制器写法参考（原文）

出处：`apps/api/src/modules/work-types/work-types.controller.ts`

```typescript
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
// ...

type AuthedRequest = FastifyRequest & { user: { id: number } };

@Controller('work-types')
@RequirePerm('config.admin')
export class WorkTypesController {
  constructor(private readonly workTypesService: WorkTypesService) {}

  @Get()
  async list(
    @Query(new ZodValidationPipe(WorkTypeListQuerySchema))
    query: WorkTypeListQuery,
  ) {
    return this.workTypesService.list(query);
  }

  @Get(':id')
  async get(
    @Param('id', new ZodValidationPipe(WorkTypeIdParamSchema)) id: number,
  ) {
    return this.workTypesService.getById(id);
  }
}
```

### 3.11 DTO 写法参考（原文）

出处：`apps/api/src/modules/work-types/work-types.dto.ts`

```typescript
import { z } from 'zod';

export const WorkTypeIdParamSchema = z.coerce.number().int().positive();

export const WorkTypeListQuerySchema = z.object({
  category: z.string().max(50).optional(),
  isActive: optionalBooleanQuerySchema,
  page: z.coerce.number().int().min(1).max(100).default(20),
});
export type WorkTypeListQuery = z.infer<typeof WorkTypeListQuerySchema>;
```

### 3.12 模块定义写法参考（原文）

出处：`apps/api/src/modules/work-types/work-types.module.ts`

```typescript
import { Module } from '@nestjs/common';

import { Clock, clock } from '../../common/clock';
import { DbModule } from '../../db/db.module';
import { AuditModule } from '../audit/audit.module';
import { WorkTypesController } from './work-types.controller';
import { WorkTypesRepository } from './work-types.repository';
import { WorkTypesService } from './work-types.service';

@Module({
  imports: [DbModule, AuditModule],
  controllers: [WorkTypesController],
  providers: [
    WorkTypesService,
    WorkTypesRepository,
    { provide: Clock, useValue: clock },
  ],
})
export class WorkTypesModule {}
```

### 3.13 AuditService.write 签名（原文）

出处：`apps/api/src/modules/audit/audit.service.ts`

```typescript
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

async write(entry: AuditEntry, q?: Queryable): Promise<void>;
```

### 3.14 Clock（原文）

出处：`apps/api/src/common/clock/clock.ts`

```typescript
export class Clock {
  private readonly nowFn: () => Date;

  constructor(now?: () => Date) {
    this.nowFn = now ?? (() => new Date());
  }

  now(): Date {
    return this.nowFn();
  }
}

export const clock = new Clock();
```

### 3.15 测试写法参考（原文）

出处：`apps/api/test/support-handler-only.spec.ts`

```typescript
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';

import { createTestApp, type TestApp } from './helpers/test-app';
import { createTestDatabase, type TestDatabase } from './helpers/test-db';

interface IdRow {
  id: number;
}

let db!: TestDatabase;
let app!: TestApp;
let fastify!: FastifyInstance;

function cookie(userId: number, username: string): string {
  const token = fastify.jwt.sign({ sub: userId, username, tv: 0 });
  return `rdw_session=${token}`;
}

async function inject(
  method: 'GET' | 'POST',
  url: string,
  userId: number,
  username: string,
  payload?: unknown,
) {
  return fastify.inject({
    method,
    url,
    headers: {
      cookie: cookie(userId, username),
      ...(method !== 'GET' ? { 'x-requested-with': 'rdw' } : {}),
      ...(payload !== undefined ? { 'content-type': 'application/json' } : {}),
    },
    ...(payload !== undefined ? { payload: JSON.stringify(payload) } : {}),
  });
}

async function seedRole(code: string, scope: string): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO role (code, name, description, data_scope, is_default, is_immutable, is_active)
     VALUES ($1, $1, '', $2, true, false, true)
     RETURNING id`,
    [code, scope],
  );
  return result.rows[0]!.id;
}

async function grant(roleId: number, code: string): Promise<void> {
  await db.pool.query(
    `INSERT INTO role_permission (role_id, permission_id)
     SELECT $1, id FROM permission WHERE code = $2
     ON CONFLICT DO NOTHING`,
    [roleId, code],
  );
}

async function insertUser(username: string, roleId: number): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO app_user
       (username, display_name, password_hash, status, primary_role_id, token_version)
     VALUES ($1, $1, 'hash', 'active', $2, 0)
     RETURNING id`,
    [username, roleId],
  );
  const id = result.rows[0]!.id;
  await db.pool.query(
    `INSERT INTO user_role (user_id, role_id, is_primary) VALUES ($1, $2, true)`,
    [id, roleId],
  );
  return id;
}
```

### 3.16 PRJ-02A 的 service.getAccess 签名（口径）

出处：`apps/api/src/modules/projects/projects.service.ts`（PRJ-02A 已建）

```typescript
async getAccess(
  userId: number,
  projectId: number,
): Promise<{ visible: boolean; can_manage: boolean; show_points: boolean }>;
```

不可见时抛 `NOT_FOUND`「项目不存在」。

### 3.17 PRJ-02A 的详情返回结构（口径）

出处：`docs/specs/PRJ-02A.md` 第 4.2 节

```json
{
  "id": 1,
  "code": "PRJ-001",
  "name": "研发工作台",
  "description": "研发工作台项目",
  "difficulty": "M",
  "priority": "P2",
  "status": "active",
  "pm_id": 10,
  "pm_name": "张三",
  "member_count": 5,
  "task_total": 10,
  "task_accepted": 3,
  "progress": 71,
  "plan_start": "2025-01-01",
  "plan_end": "2025-03-31",
  "can_manage": true,
  "deliverables": [
    { "text": "需求文档", "done": true },
    { "text": "接口文档", "done": false }
  ],
  "paused_at": null,
  "created_at": "2025-01-01T00:00:00.000Z",
  "show_points": true,
  "members": [
    {
      "user_id": 10,
      "display_name": "张三",
      "member_role": "member",
      "is_pm": true,
      "open_task_count": 2
    }
  ]
}
```

### 3.18 cycle-change.repository.ts 中 task_change_log 写入参考（原文）

出处：`apps/api/src/modules/cycle-change/cycle-change.repository.ts`

```typescript
const INSERT_CHANGE_LOG_SQL = `
  INSERT INTO task_change_log
    (task_id, changed_by, type, before, after, reason, created_at)
  VALUES
    ($1, $2, 'cycle_change', $3::jsonb, $4::jsonb, $5, $6)
`;

async insertChangeLog(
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
  await q.query(INSERT_CHANGE_LOG_SQL, [
    input.taskId,
    input.actorId,
    JSON.stringify(input.before),
    JSON.stringify(input.after),
    input.reason,
    input.now,
  ]);
}
```

**注意**：本任务写 task_change_log 时，`type` 用 `'system_adjust'`（系统调整），不是 `'cycle_change'`。

## 4 接口定义

### 4.1 POST /projects/:id/pause

- **路径**：`/api/projects/:id/pause`（控制器写 `@Post(':id/pause')`）
- **方法**：POST
- **权限装饰器**：控制器级 `@RequirePerm('project.view')`；service 内先 `getAccess` 再要求 `can_manage`
- **路径参数**：`id`，正整数，Zod `z.coerce.number().int().positive()`
- **请求体**：

```json
{
  "reason": "客户项目暂停，等待硬件到位"
}
```

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `reason` | string | 是 | 去首尾空格后 2–500 字 |

- **响应 200**：同 `GET /projects/:id` 详情结构（见 3.17），其中 `status` 为 `paused`，`paused_at` 为暂停时间。

- **业务规则（按顺序检查）**：
  1. `getAccess(userId, projectId)`：不可见 → 404 `NOT_FOUND`「项目不存在」；可见但 `can_manage=false` → 403 `PERM_FORBIDDEN`。
  2. `reason` 去首尾空格后长度 <2 或 >500 → 422 `RULE_REASON_REQUIRED`「必须填写原因」。
  3. 项目 `status` 不是 `active` → 422 `RULE_TASK_STATE_INVALID`「只有进行中的项目可以暂停」。
  4. 全部通过 → 事务内：`status='paused'`，`paused_at=clock.now()`，写 `project_status_log`（from_status='active'，to_status='paused'，reason，actor_id=当前用户），写审计 `project.pause`，返回详情。

- **错误**：

| 错误码 | HTTP 状态 | 中文文案 | 触发条件 |
|---|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 | `id` 不是正整数、body 不是对象 |
| `RULE_REASON_REQUIRED` | 422 | 必须填写原因 | reason 缺失、去首尾空格后 <2 字或 >500 字 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 | 当前用户可见但 `can_manage=false` |
| `NOT_FOUND` | 404 | 项目不存在 | 项目不存在、已软删、或当前用户不可见 |
| `RULE_TASK_STATE_INVALID` | 422 | 只有进行中的项目可以暂停 | 项目 status 不是 active |

### 4.2 POST /projects/:id/resume

- **路径**：`/api/projects/:id/resume`（控制器写 `@Post(':id/resume')`）
- **方法**：POST
- **权限装饰器**：控制器级 `@RequirePerm('project.view')`；service 内先 `getAccess` 再要求 `can_manage`
- **路径参数**：`id`，正整数，Zod `z.coerce.number().int().positive()`
- **请求体**：

```json
{
  "reason": "硬件已到位，恢复项目"
}
```

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `reason` | string | 是 | 去首尾空格后 2–500 字 |

- **响应 200**：

```json
{
  "project": {
    "id": 1,
    "code": "PRJ-001",
    "name": "研发工作台",
    "status": "active",
    "paused_at": null,
    "can_manage": true
  },
  "shifted_task_ids": [100, 101],
  "needs_manual_adjust": [102],
  "shift_workdays": 3
}
```

`project` 为完整详情结构（同 `GET /projects/:id`，见 3.17）。

- **业务规则（按顺序检查）**：
  1. `getAccess(userId, projectId)`：不可见 → 404 `NOT_FOUND`「项目不存在」；可见但 `can_manage=false` → 403 `PERM_FORBIDDEN`。
  2. `reason` 去首尾空格后长度 <2 或 >500 → 422 `RULE_REASON_REQUIRED`「必须填写原因」。
  3. 项目 `status` 不是 `paused` → 422 `RULE_TASK_STATE_INVALID`「只有已暂停的项目可以恢复」。
  4. 计算 `shift = countWorkdays(paused_at 的北京日期（含）, now 的北京日期（不含）, isWorkday)`。
  5. 事务内：
     - `status='active'`，`paused_at=null`，写 `project_status_log`（from_status='paused'，to_status='active'，reason，actor_id=当前用户），写审计 `project.resume`。
     - 若 `shift > 0`：查询本项目 `status in ('draft','todo','active','blocked')` 的任务；对每个任务：
       - 若 `is_cross_month=false`，且 `addWorkdays(start_date, shift, isWorkday)` 与 `addWorkdays(due_date, shift, isWorkday)` 两者都与原 `due_date` 在同一个自然月（年份和月份都相同）→ 更新 `start_date`、`due_date`（`plan_days` 不变），写 `task_change_log`（before/after 记 `{startDate, dueDate}`，reason「项目恢复，按暂停 N 个工作日顺延」，changed_by=操作人，type='system_adjust'），加入 `shifted_task_ids`。
       - 不满足条件的任务不改，加入 `needs_manual_adjust`。
  6. 返回 `{project: 详情, shifted_task_ids, needs_manual_adjust, shift_workdays: shift}`。

- **错误**：

| 错误码 | HTTP 状态 | 中文文案 | 触发条件 |
|---|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 | `id` 不是正整数、body 不是对象 |
| `RULE_REASON_REQUIRED` | 422 | 必须填写原因 | reason 缺失、去首尾空格后 <2 字或 >500 字 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 | 当前用户可见但 `can_manage=false` |
| `NOT_FOUND` | 404 | 项目不存在 | 项目不存在、已软删、或当前用户不可见 |
| `RULE_TASK_STATE_INVALID` | 422 | 只有已暂停的项目可以恢复 | 项目 status 不是 paused |

### 4.3 POST /projects/:id/cancel

- **路径**：`/api/projects/:id/cancel`（控制器写 `@Post(':id/cancel')`）
- **方法**：POST
- **权限装饰器**：控制器级 `@RequirePerm('project.view')`；service 内先 `getAccess` 再要求 `can_manage`
- **路径参数**：`id`，正整数，Zod `z.coerce.number().int().positive()`
- **请求体**：

```json
{
  "reason": "项目终止"
}
```

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `reason` | string | 是 | 去首尾空格后 2–500 字 |

- **响应 200**：

```json
{
  "project": {
    "id": 1,
    "code": "PRJ-001",
    "name": "研发工作台",
    "status": "cancelled",
    "can_manage": true
  },
  "cancelled_task_ids": [100, 101, 102]
}
```

`project` 为完整详情结构（同 `GET /projects/:id`，见 3.17）。

- **业务规则（按顺序检查）**：
  1. `getAccess(userId, projectId)`：不可见 → 404 `NOT_FOUND`「项目不存在」；可见但 `can_manage=false` → 403 `PERM_FORBIDDEN`。
  2. `reason` 去首尾空格后长度 <2 或 >500 → 422 `RULE_REASON_REQUIRED`「必须填写原因」。
  3. 项目 `status` 不是 `active` 或 `paused` → 422 `RULE_TASK_STATE_INVALID`「项目已结束」。
  4. 事务内：
     - `status='cancelled'`，写 `project_status_log`（from_status=原状态，to_status='cancelled'，reason，actor_id=当前用户），写审计 `project.cancel`。
     - 查询本项目 `status not in ('accepted','closed','cancelled')` 的任务，全部改为 `'cancelled'`，每个任务写 `task_change_log`（before/after 记 `{status}`，reason「项目取消：」+原因，changed_by=操作人，type='system_adjust'），收集任务 id 到 `cancelled_task_ids`。
     - 已验收任务（accepted/closed）保留不变。
  5. 返回 `{project: 详情, cancelled_task_ids}`。

- **错误**：

| 错误码 | HTTP 状态 | 中文文案 | 触发条件 |
|---|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 | `id` 不是正整数、body 不是对象 |
| `RULE_REASON_REQUIRED` | 422 | 必须填写原因 | reason 缺失、去首尾空格后 <2 字或 >500 字 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 | 当前用户可见但 `can_manage=false` |
| `NOT_FOUND` | 404 | 项目不存在 | 项目不存在、已软删、或当前用户不可见 |
| `RULE_TASK_STATE_INVALID` | 422 | 项目已结束 | 项目 status 不是 active 或 paused |

## 5 权限矩阵

| 角色 | 权限配置 | pause | resume | cancel |
|---|---|---|---|---|
| 销售 | 无 project 权限 | 403，不发请求 | 403，不发请求 | 403，不发请求 |
| 工程师 eA（PM） | project.view | 200（can_manage=true） | 200（can_manage=true） | 200（can_manage=true） |
| 工程师 eB（member） | project.view | 403（can_manage=false） | 403（can_manage=false） | 403（can_manage=false） |
| 工程师 eD（非成员） | project.view | 404（不可见） | 404（不可见） | 404（不可见） |
| 组长 | project.view | 403（can_manage=false，除非是 PM） | 403（can_manage=false，除非是 PM） | 403（can_manage=false，除非是 PM） |
| 经理 | project.view + project.edit | 200（can_manage=true） | 200（can_manage=true） | 200（can_manage=true） |
| BOSS | `*` | 200（can_manage=true） | 200（can_manage=true） | 200（can_manage=true） |
| 本项目 PM（产品经理） | project.view | 200（can_manage=true） | 200（can_manage=true） | 200（can_manage=true） |

**说明**：
- 控制器级 `@RequirePerm('project.view')` 由 AuthGuard 统一拦截，无权限直接 403，不会进入 service。
- 三个接口均无方法级权限装饰器，进入 service 后先 `getAccess` 判 `visible`（否则 404），再判 `can_manage`（否则 403）。
- `can_manage` 复用 02A 的 `getAccess`：全局管理（`project.edit` 或 `'*'`）或 `pm_id = 当前用户`。

## 6 业务规则与边界情况

### 6.1 reason 校验

- `reason` 去首尾空格后长度必须在 2–500 字之间。
- 缺失、空字符串、去空格后 <2 字或 >500 字 → 422 `RULE_REASON_REQUIRED`「必须填写原因」。

**算例**：
- `reason: '  '` → 去空格后长度 0 → 422
- `reason: 'a'` → 去空格后长度 1 → 422
- `reason: 'ab'` → 去空格后长度 2 → 通过
- `reason: 'a'.repeat(501)` → 去空格后长度 501 → 422
- `reason: 'a'.repeat(500)` → 去空格后长度 500 → 通过

### 6.2 工作日判断规则

- `calendar_day` 表有该日记录时：`kind in ('work','adjust_work')` 为工作日，`'rest'` 为休息日。
- 没有记录时：周一到周五为工作日，周六周日为休息日。
- 北京时区（Asia/Shanghai）判断日期。

### 6.3 纯函数定义（project-workdays.ts）

新建文件 `apps/api/src/modules/projects/project-workdays.ts`，导出以下纯函数：

```typescript
export type IsWorkday = (dateStr: string) => boolean;

/**
 * 判断某日期字符串（'YYYY-MM-DD'）是否为工作日。
 * 默认规则：周一到周五为工作日，周六周日为休息日。
 * 调用方可传入自定义 isWorkday 以叠加 calendar_day 调休规则。
 */
export function isWorkday(dateStr: string): boolean;

/**
 * 从 fromInclusive（'YYYY-MM-DD'，含）到 toExclusive（'YYYY-MM-DD'，不含）
 * 之间的工作日个数。
 */
export function countWorkdays(
  fromInclusive: string,
  toExclusive: string,
  isWorkdayFn: IsWorkday = isWorkday,
): number;

/**
 * 从 dateStr（'YYYY-MM-DD'）开始，顺延 n 个工作日（跳过非工作日），
 * 返回顺延后的日期字符串（'YYYY-MM-DD'）。
 * n >= 0；n = 0 时返回原日期。
 */
export function addWorkdays(
  dateStr: string,
  n: number,
  isWorkdayFn: IsWorkday = isWorkday,
): string;
```

**实现要点**：
- 日期解析用 `new Date(dateStr + 'T00:00:00+08:00')` 或等价方式，避免 UTC 时区偏移导致日期错一天。
- 日期格式化用本地函数 `formatDate(d: Date): string`，返回 `'YYYY-MM-DD'`（用 `getFullYear`、`getMonth`、`getDate` 拼接，不用 `toISOString`）。
- `countWorkdays`：从 `fromInclusive` 开始逐日检查，直到 `toExclusive`（不含），累计工作日数。
- `addWorkdays`：从 `dateStr` 的次日开始逐日检查，累计工作日数达到 n 时返回该日期；n=0 返回原日期。

**算例（默认 isWorkday，无调休）**：

`countWorkdays`：
1. `countWorkdays('2025-01-06', '2025-01-10')`（周一到周五，不含周五）→ 4（1/6、1/7、1/8、1/9）
2. `countWorkdays('2025-01-10', '2025-01-14')`（周五到周二，不含周二）→ 2（1/10 周五、1/13 周一；1/11、1/12 是周末）
3. `countWorkdays('2025-01-06', '2025-01-06')` → 0（起止相同）

`addWorkdays`：
1. `addWorkdays('2025-01-06', 3)`（周一）→ `'2025-01-09'`（周四）
2. `addWorkdays('2025-01-10', 3)`（周五）→ `'2025-01-15'`（周三；跳过 1/11、1/12 周末）
3. `addWorkdays('2025-01-06', 0)` → `'2025-01-06'`

**算例（含 calendar_day 调休）**：

假设 calendar_day 有记录：`2025-01-13`（周一）kind='rest'（调休休息），`2025-01-11`（周六）kind='adjust_work'（调休上班）。

自定义 `isWorkdayFn`：
```typescript
function isWorkdayWithCalendar(dateStr: string): boolean {
  const row = calendarMap.get(dateStr);
  if (row) return row.kind === 'work' || row.kind === 'adjust_work';
  return isWorkday(dateStr);
}
```

1. `countWorkdays('2025-01-10', '2025-01-14', isWorkdayWithCalendar)`（周五到周二，不含周二）→ 2（1/10 周五、1/11 周六调休上班；1/12 周日休息、1/13 周一调休休息）
2. `addWorkdays('2025-01-10', 3, isWorkdayWithCalendar)`（周五）→ `'2025-01-14'`（周二；1/11 调休上班、1/12 周日休息、1/13 调休休息、1/14 周二）

### 6.4 暂停期间工作日数计算（resume）

- `shift = countWorkdays(paused_at 的北京日期（含）, now 的北京日期（不含）, isWorkdayWithCalendar)`
- `paused_at` 是 timestamptz，转北京日期：用 `Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai' })` 或等价方式取 `'YYYY-MM-DD'`。
- `now` 是 `Clock.now()`，同样转北京日期。
- 若 `shift = 0`（当天暂停当天恢复，或暂停期间无工作日），不顺延任何任务，`shifted_task_ids=[]`，`needs_manual_adjust=[]`。

**算例**：
- paused_at = 2025-01-06（周一）10:00 北京时间，now = 2025-01-09（周四）10:00 北京时间 → shift = countWorkdays('2025-01-06', '2025-01-09') = 3（1/6、1/7、1/8）
- paused_at = 2025-01-10（周五），now = 2025-01-13（周一）→ shift = countWorkdays('2025-01-10', '2025-01-13') = 1（1/10 周五；1/11、1/12 周末）
- paused_at = 2025-01-10（周五），now = 2025-01-10（周五，同一天）→ shift = 0

### 6.5 任务顺延规则（resume）

- 只处理本项目 `status in ('draft','todo','active','blocked')` 的任务。
- 对每个任务：
  - 若 `is_cross_month = true` → 不改，加入 `needs_manual_adjust`。
  - 若 `is_cross_month = false`：
    - 计算 `newStart = addWorkdays(start_date, shift, isWorkdayWithCalendar)`
    - 计算 `newDue = addWorkdays(due_date, shift, isWorkdayWithCalendar)`
    - 若 `newStart` 和 `newDue` 都与原 `due_date` 在同一个自然月（年份和月份都相同）→ 更新 `start_date=newStart`、`due_date=newDue`（`plan_days` 不变），写 `task_change_log`，加入 `shifted_task_ids`。
    - 否则 → 不改，加入 `needs_manual_adjust`。
- `shift = 0` 时：所有任务都不改，`shifted_task_ids=[]`，`needs_manual_adjust=[]`（因为 addWorkdays 返回原日期，仍在同月，但 shift=0 时按口径不产生顺延，直接跳过）。

**算例 1（同月顺延）**：
- 任务 T1：start_date='2025-01-06'，due_date='2025-01-20'，is_cross_month=false，status='active'
- shift=3，无调休
- newStart = addWorkdays('2025-01-06', 3) = '2025-01-09'
- newDue = addWorkdays('2025-01-20', 3) = '2025-01-23'
- 原 due_date 是 2025-01，newStart 和 newDue 都是 2025-01 → 同月 → 更新，加入 shifted_task_ids

**算例 2（跨月进入 needs_manual_adjust）**：
- 任务 T2：start_date='2025-01-28'，due_date='2025-01-31'，is_cross_month=false，status='active'
- shift=3，无调休
- newStart = addWorkdays('2025-01-28', 3) = '2025-01-31'
- newDue = addWorkdays('2025-01-31', 3) = '2025-02-05'
- newDue 是 2025-02，与原 due_date 的 2025-01 不同月 → 不改，加入 needs_manual_adjust

**算例 3（is_cross_month=true）**：
- 任务 T3：is_cross_month=true，status='active'
- 不管日期如何 → 不改，加入 needs_manual_adjust

**算例 4（已验收任务不处理）**：
- 任务 T4：status='accepted'
- 不在处理范围内，不加入 shifted_task_ids 也不加入 needs_manual_adjust

### 6.6 取消任务规则（cancel）

- 只处理本项目 `status not in ('accepted','closed','cancelled')` 的任务。
- 全部改为 `'cancelled'`，写 `task_change_log`（before/after 记 `{status}`，reason「项目取消：」+原因）。
- 已验收任务（accepted/closed）保留不变。
- 已取消任务（cancelled）不在处理范围内（本来就不在 `not in` 列表里）。

**算例**：
- 项目有任务：T1 active、T2 pending、T3 accepted、T4 cancelled
- cancel 后：T1 → cancelled，T2 → cancelled，T3 保持 accepted，T4 保持 cancelled
- `cancelled_task_ids = [T1.id, T2.id]`

### 6.7 状态转换限制

- pause：仅 `active` 可暂停；`paused`、`completed`、`cancelled` → 422「只有进行中的项目可以暂停」。
- resume：仅 `paused` 可恢复；`active`、`completed`、`cancelled` → 422「只有已暂停的项目可以恢复」。
- cancel：`active` 或 `paused` 可取消；`completed`、`cancelled` → 422「项目已结束」。

### 6.8 事务与审计

- 三个接口的状态更新、状态日志、任务更新、任务变更日志、审计都在**同一个事务**内完成。
- 审计 action：
  - pause：`project.pause`，targetType='project'，targetId=String(projectId)，before={status:'active'}，after={status:'paused'}，reason=原因。
  - resume：`project.resume`，targetType='project'，targetId=String(projectId)，before={status:'paused'}，after={status:'active'}，reason=原因。
  - cancel：`project.cancel`，targetType='project'，targetId=String(projectId)，before={status:原状态}，after={status:'cancelled'}，reason=原因。
- `AuditService.write(entry, q)` 传入事务连接 `q`，确保审计与业务同事务。

### 6.9 SQL 参数类型注意

- 同一个 `$n` 参数不要用在不同类型的位置（PG 报 inconsistent types deduced）。
- 需要时显式写 `$1::bigint` / `$1::text`，或拆成两个参数。

## 7 必须新增的测试用例清单

测试文件：`apps/api/test/projects-status-b.spec.ts`

`describe('projects status b')`，照 `support-handler-only.spec.ts` 建库建角色登录；项目、成员、任务、calendar_day 直接 SQL 插入。

角色与用户（同 02A）：
- `boss`：权限 `'*'`，数据范围 `all`
- `manager`：权限 `project.view`、`project.create`、`project.edit`、`project.delete`，数据范围 `team`
- `group_leader`：权限 `project.view`，数据范围 `group`
- `engineer eA`：权限 `project.view`，数据范围 `self`
- `engineer eB`：权限 `project.view`，数据范围 `self`
- `engineer eD`：权限 `project.view`，数据范围 `self`，不在组长的组里，不是任何项目成员
- `sales`：无 project 权限

前置数据（beforeAll 中 SQL 插入）：
- 插入 `period` 行（task 外键需要）
- 项目 P1：pm = eA，成员 eB（member），status='active'
- 项目 P2：pm = eA，status='paused'，paused_at 用 SQL 设为固定日期（见用例说明）
- 项目 P3：pm = eA，status='cancelled'
- 任务：P1 下插入任务用于 cancel 测试；P2 下插入任务用于 resume 测试

**Clock 的测试替换方式**：照 `test-app.ts` / 现有用例。若测试需要固定 now，在 `createTestApp` 时传入可控 Clock（如 `createTestApp({ databaseUrl: db.url, clock: new Clock(() => new Date('2025-01-09T02:00:00Z')) })`，具体以 `test-app.ts` 实际签名为准）。若 `test-app.ts` 不支持传 Clock，则用 SQL 直接设定 `paused_at` 为相对固定日期，使 `shift` 可预期。

**resume 测试的 paused_at 设定**：用 SQL 直接设定 `paused_at` 为固定日期。例如固定 now 为 2025-01-09（周四）北京时间，paused_at 设为 2025-01-06（周一）北京时间，则 shift=3（1/6、1/7、1/8）。SQL 写法：
```sql
UPDATE project SET paused_at = '2025-01-06T00:00:00+08:00' WHERE id = $1;
```
若 Clock 可控，则用 Clock 固定 now；若不可控，则用 SQL 设定 paused_at 为「当前北京时间往前推 3 个工作日」的日期，并在测试中动态计算期望值。

用例：

| # | describe/it 名称 | 前置数据 | 断言 |
|---|---|---|---|
| 1 | `addWorkdays 跨周末顺延` | 无 | `addWorkdays('2025-01-10', 3)` === `'2025-01-15'` |
| 2 | `addWorkdays n=0 返回原日期` | 无 | `addWorkdays('2025-01-06', 0)` === `'2025-01-06'` |
| 3 | `addWorkdays 含 calendar 调休` | calendarMap 有 2025-01-11 adjust_work、2025-01-13 rest | `addWorkdays('2025-01-10', 3, isWorkdayWithCalendar)` === `'2025-01-14'` |
| 4 | `countWorkdays 跨周末` | 无 | `countWorkdays('2025-01-10', '2025-01-14')` === 2 |
| 5 | `countWorkdays 起止相同为 0` | 无 | `countWorkdays('2025-01-06', '2025-01-06')` === 0 |
| 6 | `countWorkdays 含 calendar 调休` | calendarMap 有 2025-01-11 adjust_work、2025-01-13 rest | `countWorkdays('2025-01-10', '2025-01-14', isWorkdayWithCalendar)` === 2 |
| 7 | `pause 无 reason 返回 422` | eA 登录，P1 active | `res.statusCode === 422`，`res.json().code === 'RULE_REASON_REQUIRED'` |
| 8 | `pause 成功 status 变为 paused` | eA 登录，P1 active，POST `{reason:'客户项目暂停'}` | `res.statusCode === 200`，`res.json().status === 'paused'`，`res.json().paused_at` 非空；SQL 查 project_status_log 多 1 条 |
| 9 | `非 active 项目 pause 返回 422` | eA 登录，P2 paused，POST `{reason:'x'}` | `res.statusCode === 422`，`res.json().code === 'RULE_TASK_STATE_INVALID'` |
| 10 | `eB 普通成员 pause 返回 403` | eB 登录，P1 active，POST `{reason:'x'}` | `res.statusCode === 403`，`res.json().code === 'PERM_FORBIDDEN'` |
| 11 | `resume 同月任务 due_date 顺延 3 个工作日` | eA 登录，P2 paused（paused_at 设为 3 个工作日前），P2 下有任务 T1（start_date 和 due_date 都在同月且顺延后仍同月），POST `{reason:'恢复项目'}` | `res.statusCode === 200`，`res.json().shift_workdays === 3`，`res.json().shifted_task_ids` 含 T1.id；SQL 查 T1 的 due_date 为原 due_date 顺延 3 个工作日；task_change_log 多 1 条 |
| 12 | `resume 跨月任务进入 needs_manual_adjust 且日期不变` | eA 登录，P2 paused，P2 下有任务 T2（due_date 在月末，顺延后跨月），POST `{reason:'恢复项目'}` | `res.statusCode === 200`，`res.json().needs_manual_adjust` 含 T2.id；SQL 查 T2 的 start_date、due_date 不变 |
| 13 | `cancel active 任务变 cancelled、accepted 任务不变` | eA 登录，P1 active，P1 下有任务 T3（active）、T4（accepted），POST `{reason:'项目终止'}` | `res.statusCode === 200`，`res.json().cancelled_task_ids` 含 T3.id 不含 T4.id；SQL 查 T3.status === 'cancelled'，T4.status === 'accepted' |
| 14 | `已 cancelled 项目再 cancel 返回 422` | eA 登录，P3 cancelled，POST `{reason:'x'}` | `res.statusCode === 422`，`res.json().code === 'RULE_TASK_STATE_INVALID'` |

**测试数据插入注意**：
- 同一个 `$n` 参数不要同时用在不同类型的位置（例如既比较 text 又比较 bigint），PostgreSQL 会报「inconsistent types deduced for parameter」导致整组用例在 beforeAll 失败、全部跳过。需要时显式写 `$1::bigint` / `$1::text`，或拆成两个参数。
- 用例 11 和 12 用不同的任务（T1、T2），避免用例顺序相互影响。
- 用例 13 用 P1（active），用例 14 用 P3（cancelled），避免用例顺序相互影响。
- 纯函数用例（1–6）不依赖数据库，直接 import `project-workdays.ts` 测试。

## 8 明确不准动的地方

1. **迁移文件**：`apps/api/migrations/` 下所有文件，包括迁移 0021、0005、0012。本任务不新建、不修改迁移。
2. **`packages/shared/src/errors.ts`**：不新增、不修改错误码。
3. **`apps/api/src/modules/rbac/permission.service.ts`**：不修改。
4. **`apps/api/src/modules/tasks/crud/tasks-crud.repository.ts`**：不修改。
5. **`apps/api/src/common/guards/auth.guard.ts`**：不修改。
6. **`apps/api/src/common/decorators/require-perm.decorator.ts`**：不修改。
7. **`apps/api/src/common/pipes/zod-validation.pipe.ts`**：不修改。
8. **`apps/api/src/db/db.service.ts`**、**`apps/api/src/db/types.ts`**：不修改。
9. **`apps/api/test/helpers/`** 下所有文件：不修改。
10. **`apps/api/test/projects-read.spec.ts`**：不得删除、不得修改已有用例。
11. **`apps/api/test/projects-write.spec.ts`**：不得删除、不得修改已有用例。
12. **`apps/api/test/projects-members.spec.ts`**：不得删除、不得修改已有用例。
13. **`apps/api/src/modules/projects/project-access.ts`**：02A 已建，本任务不修改。
14. **`apps/api/src/modules/projects/projects.module.ts`**：02A 已建，本任务不修改。
15. **02A/02B/02C 已有接口行为**：`GET /projects`、`GET /projects/:id`、`POST /projects`、`PATCH /projects/:id`、`DELETE /projects/:id`、`GET /projects/member-options`、`GET /projects/options`、`POST /projects/:id/members`、`DELETE /projects/:id/members/:userId`、`GET /projects/:id/tasks` 的响应结构、权限判定、错误码不得改变。

## 9 DoD（验收标准）

1. `projects.controller.ts` 追加三个路由：`POST /projects/:id/pause`、`POST /projects/:id/resume`、`POST /projects/:id/cancel`，均无方法级权限装饰器。
2. `projects.service.ts` 追加 `pause`、`resume`、`cancel` 三个方法；每个方法先调 `getAccess` 判 `visible`（否则 404「项目不存在」）再判 `can_manage`（否则 403 `PERM_FORBIDDEN`）。
3. `projects.dto.ts` 追加 `ProjectStatusReasonSchema`：`reason` 为 string，去首尾空格后 2–500 字。
4. `project-workdays.ts` 存在，导出纯函数 `isWorkday`、`countWorkdays`、`addWorkdays`，不依赖 Nest 注入。
5. pause 接口：仅 active 可暂停，否则 422「只有进行中的项目可以暂停」；成功 `status='paused'`，`paused_at=clock.now()`，写 `project_status_log` 和审计 `project.pause`，事务内完成。
6. resume 接口：仅 paused 可恢复，否则 422「只有已暂停的项目可以恢复」；成功 `status='active'`，`paused_at=null`，写 `project_status_log` 和审计 `project.resume`，事务内完成。
7. resume 的日期顺延：`shift = countWorkdays(paused_at 北京日期（含）, now 北京日期（不含）, isWorkdayWithCalendar)`；`shift>0` 时对 `status in ('draft','todo','active','blocked')` 且 `is_cross_month=false` 且顺延后仍在原 due_date 同月的任务更新 `start_date`、`due_date`（`plan_days` 不变），写 `task_change_log`（type='system_adjust'，reason「项目恢复，按暂停 N 个工作日顺延」）；不满足条件的任务进 `needs_manual_adjust`。
8. cancel 接口：active 或 paused 可取消，否则 422「项目已结束」；成功 `status='cancelled'`，本项目 `status not in ('accepted','closed','cancelled')` 的任务全部改为 `'cancelled'`（写 `task_change_log`，reason「项目取消：」+原因），已验收任务保留；写 `project_status_log` 和审计 `project.cancel`，事务内完成。
9. 错误码只用了 `VALIDATION_FAILED`、`PERM_FORBIDDEN`、`NOT_FOUND`、`CONFLICT_DUPLICATE`、`RULE_TASK_STATE_INVALID`、`RULE_REASON_REQUIRED` 六个，没有发明新错误码。
10. `docs/api/paths/projects.yaml` 追加 pause、resume、cancel 三个路径的完整契约。
11. `apps/api/test/projects-status-b.spec.ts` 存在，第 7 节列出的 14 个用例全部通过。
12. 没有修改第 8 节列出的任何不准动的文件。
13. 已有测试 `projects-read.spec.ts`、`projects-write.spec.ts`、`projects-members.spec.ts` 全部通过，02A/02B/02C 接口行为不变。
## 10 总管审核修正（优先级高于上文）
1. 用例 3 的期望值算错：2025-01-10 周五起顺延 3 个工作日，01-11 周六为 adjust_work（算工作日，第 1 个），01-12 周日休，01-13 为 rest（不算），01-14 周二（第 2 个），01-15 周三（第 3 个）→ 期望 '2025-01-15'。
2. 用例 11/12 优先用可控 Clock（看 test-app.ts 是否支持覆盖 Clock provider）；不支持时用 SQL 把 paused_at 设为「测试运行时的北京日期往前推 3 个工作日」，期望值在测试里用同一个纯函数 countWorkdays/addWorkdays 计算，任务日期也要相对今天构造（T1 选一个顺延后仍在当月的日期区间；若今天离月末太近导致无法构造，就选下个月月初的日期作为 T1 的起止）。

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

## 你上一轮写入、当前工作树中的文件（在此基础上修改，输出时仍给整文件）
### apps/api/src/modules/projects/project-workdays.ts
```
export type IsWorkday = (dateStr: string) => boolean;

function parseDate(dateStr: string): Date {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

function formatDate(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** 判断某日期字符串（'YYYY-MM-DD'）是否为工作日。默认周六周日为休息日。 */
export function isWorkday(dateStr: string): boolean {
  const day = parseDate(dateStr).getUTCDay();
  return day !== 0 && day !== 6;
}

/**
 * 从 fromInclusive（'YYYY-MM-DD'，含）到 toExclusive（'YYYY-MM-DD'，不含）
 * 之间的工作日个数。
 */
export function countWorkdays(
  fromInclusive: string,
  toExclusive: string,
  isWorkdayFn: IsWorkday = isWorkday,
): number {
  let count = 0;
  let cursor = parseDate(fromInclusive);
  const end = parseDate(toExclusive);

  while (cursor < end) {
    if (isWorkdayFn(formatDate(cursor))) {
      count += 1;
    }
    cursor = new Date(cursor.getTime() + 24 * 60 * 60 * 1000);
  }

  return count;
}

/**
 * 从 dateStr（'YYYY-MM-DD'）开始，顺延 n 个工作日（跳过非工作日），
 * 返回顺延后的日期字符串（'YYYY-MM-DD'）。n=0 时返回原日期。
 */
export function addWorkdays(
  dateStr: string,
  n: number,
  isWorkdayFn: IsWorkday = isWorkday,
): string {
  if (n === 0) {
    return dateStr;
  }

  let cursor = parseDate(dateStr);
  let added = 0;

  while (added < n) {
    cursor = new Date(cursor.getTime() + 24 * 60 * 60 * 1000);
    if (isWorkdayFn(formatDate(cursor))) {
      added += 1;
    }
  }

  return formatDate(cursor);
}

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
    return this.projectsService.pause(request.user, id, body?.reason);
  }

  @Post(':id/resume')
  @HttpCode(200)
  async resume(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Body(new ZodValidationPipe(ProjectStatusReasonSchema))
    body: ProjectStatusReasonBody,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.resume(request.user, id, body?.reason);
  }

  @Post(':id/cancel')
  @HttpCode(200)
  async cancel(
    @Param('id', new ZodValidationPipe(ProjectIdParamSchema)) id: number,
    @Body(new ZodValidationPipe(ProjectStatusReasonSchema))
    body: ProjectStatusReasonBody,
    @Req() request: AuthedRequest,
  ) {
    return this.projectsService.cancel(request.user, id, body?.reason);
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

export const ProjectStatusReasonSchema = z
  .object({
    reason: z.string().trim().max(500).optional(),
  })
  .optional();

export type ProjectStatusReasonBody = z.infer<
  typeof ProjectStatusReasonSchema
>;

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

  async pause(actor: Actor, projectId: number, reason?: string) {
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

  async resume(actor: Actor, projectId: number, reason?: string) {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
    }

    const normalizedReason = this.normalizeStatusReason(reason);
    let shiftedTaskIds: number[] = [];
    let needsManualAdjust: number[] = [];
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

  async cancel(actor: Actor, projectId: number, reason?: string) {
    const access = await this.getAccess(actor.id, projectId);
    if (!access.visible) {
      throw new AppError('NOT_FOUND', '项目不存在');
    }
    if (!access.can_manage) {
      throw new AppError('PERM_FORBIDDEN', '没有执行该操作的权限');
    }

    const normalizedReason = this.normalizeStatusReason(reason);
    let cancelledTaskIds: number[] = [];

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

  private normalizeStatusReason(reason?: string): string {
    if (reason === undefined) {
      throw new AppError('RULE_REASON_REQUIRED', '必须填写原因', undefined, 422);
    }

    const trimmed = reason.trim();
    if (trimmed.length < 2 || trimmed.length > 500) {
      throw new AppError('RULE_REASON_REQUIRED', '必须填写原因', undefined, 422);
    }
    return trimmed;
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

### apps/api/test/projects-status-b.spec.ts
```
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';

import { createTestApp, type TestApp } from './helpers/test-app';
import { createTestDatabase, type TestDatabase } from './helpers/test-db';
import {
  addWorkdays,
  countWorkdays,
  isWorkday,
} from '../src/modules/projects/project-workdays';

interface IdRow {
  id: number;
}

let db!: TestDatabase;
let app!: TestApp;
let fastify!: FastifyInstance;

let eAId!: number;
let eBId!: number;

let pActivePauseId!: number;
let pActiveCancelId!: number;
let pPausedShiftId!: number;
let pPausedManualId!: number;
let pPaused422Id!: number;
let pCancelledId!: number;

let tShiftId!: number;
let tManualId!: number;
let tActiveId!: number;
let tAcceptedId!: number;
let periodId!: number;

const EA = 'proj_status_ea';
const EB = 'proj_status_eb';

function cookie(userId: number, username: string): string {
  const token = fastify.jwt.sign({ sub: userId, username, tv: 0 });
  return `rdw_session=${token}`;
}

async function injectPost(
  userId: number,
  username: string,
  url: string,
  payload: unknown,
) {
  return fastify.inject({
    method: 'POST',
    url,
    headers: {
      cookie: cookie(userId, username),
      'x-requested-with': 'rdw',
      'content-type': 'application/json',
    },
    payload: JSON.stringify(payload),
  });
}

async function seedRole(code: string, scope: string): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO role (code, name, description, data_scope, is_default, is_immutable, is_active)
     VALUES ($1, $1, '', $2, true, false, true)
     RETURNING id`,
    [code, scope],
  );
  return result.rows[0]!.id;
}

async function grant(roleId: number, code: string): Promise<void> {
  await db.pool.query(
    `INSERT INTO role_permission (role_id, permission_id)
     SELECT $1, id FROM permission WHERE code = $2
     ON CONFLICT DO NOTHING`,
    [roleId, code],
  );
}

async function insertUser(username: string, roleId: number): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO app_user
       (username, display_name, password_hash, status, primary_role_id, token_version)
     VALUES ($1, $1, 'hash', 'active', $2, 0)
     RETURNING id`,
    [username, roleId],
  );
  const id = result.rows[0]!.id;
  await db.pool.query(
    `INSERT INTO user_role (user_id, role_id, is_primary) VALUES ($1, $2, true)`,
    [id, roleId],
  );
  return id;
}

let taskSeq = 0;

async function insertTask(opts: {
  projectId: number;
  ownerId: number;
  status: string;
  startDate: string;
  dueDate: string;
  isCrossMonth?: boolean;
}): Promise<number> {
  taskSeq += 1;
  const taskNo = `PRJ-TSK-${String(taskSeq).padStart(3, '0')}`;
  const result = await db.pool.query<IdRow>(
    `INSERT INTO task
       (task_no, title, owner_id, project_id, category, work_type_code, work_type_snapshot,
        fixed_points, priority, status, start_date, due_date, plan_days, progress,
        dod_snapshot, is_cross_month, created_by, period_id)
     VALUES
       ($1, $2, $3, $4, 'A', 'WT', '{}'::jsonb, 10, 'P2', $5, $6, $7, 1.0, 0, '[]'::jsonb, $8, $3, $9)
     RETURNING id`,
    [
      taskNo,
      `任务${taskNo}`,
      opts.ownerId,
      opts.projectId,
      opts.status,
      opts.startDate,
      opts.dueDate,
      opts.isCrossMonth ?? false,
      periodId,
    ],
  );
  return result.rows[0]!.id;
}

function formatDateUtc(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseDateUtc(dateStr: string): Date {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

function subtractWorkdays(dateStr: string, n: number): string {
  let cursor = parseDateUtc(dateStr);
  while (n > 0) {
    cursor = new Date(cursor.getTime() - 24 * 60 * 60 * 1000);
    if (isWorkday(formatDateUtc(cursor))) {
      n -= 1;
    }
  }
  return formatDateUtc(cursor);
}

function todayBeijing(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());

  const map = new Map(parts.map((part) => [part.type, part.value]));
  return `${map.get('year')}-${map.get('month')}-${map.get('day')}`;
}

beforeAll(async () => {
  db = await createTestDatabase();
  app = await createTestApp({ databaseUrl: db.url });
  fastify = app.app.getHttpAdapter().getInstance() as FastifyInstance;

  for (const code of ['*', 'project.view']) {
    await db.pool.query(
      `INSERT INTO permission (code) VALUES ($1) ON CONFLICT (code) DO NOTHING`,
      [code],
    );
  }

  const engineerRole = await seedRole('engineer', 'self');
  await grant(engineerRole, 'project.view');

  eAId = await insertUser(EA, engineerRole);
  eBId = await insertUser(EB, engineerRole);

  const periodResult = await db.pool.query<IdRow>(
    `INSERT INTO period (month, status) VALUES ('2025-01', 'active') RETURNING id`,
  );
  periodId = periodResult.rows[0]!.id;

  const pausedDate = subtractWorkdays(todayBeijing(), 3);
  const pausedAt = `${pausedDate}T12:00:00+08:00`;

  const p1 = await db.pool.query<IdRow>(
    `INSERT INTO project
       (code, name, description, difficulty, priority, status, pm_id, created_by, deliverables)
     VALUES
       ('PRJ-PAUSE', '暂停成功项目', '', 'M', 'P2', 'active', $1, $1, '[]'::jsonb)
     RETURNING id`,
    [eAId],
  );
  pActivePauseId = p1.rows[0]!.id;

  const p2 = await db.pool.query<IdRow>(
    `INSERT INTO project
       (code, name, description, difficulty, priority, status, pm_id, created_by, deliverables)
     VALUES
       ('PRJ-CANCEL', '取消活动项目', '', 'M', 'P2', 'active', $1, $1, '[]'::jsonb)
     RETURNING id`,
    [eAId],
  );
  pActiveCancelId = p2.rows[0]!.id;

  const p3 = await db.pool.query<IdRow>(
    `INSERT INTO project
       (code, name, description, difficulty, priority, status, pm_id, created_by, deliverables, paused_at)
     VALUES
       ('PRJ-SHIFT', '恢复顺延项目', '', 'M', 'P2', 'paused', $1, $1, '[]'::jsonb, $2)
     RETURNING id`,
    [eAId, pausedAt],
  );
  pPausedShiftId = p3.rows[0]!.id;

  const p4 = await db.pool.query<IdRow>(
    `INSERT INTO project
       (code, name, description, difficulty, priority, status, pm_id, created_by, deliverables, paused_at)
     VALUES
       ('PRJ-MANUAL', '恢复手动项目', '', 'M', 'P2', 'paused', $1, $1, '[]'::jsonb, $2)
     RETURNING id`,
    [eAId, pausedAt],
  );
  pPausedManualId = p4.rows[0]!.id;

  const p5 = await db.pool.query<IdRow>(
    `INSERT INTO project
       (code, name, description, difficulty, priority, status, pm_id, created_by, deliverables, paused_at)
     VALUES
       ('PRJ-P422', '暂停非法项目', '', 'M', 'P2', 'paused', $1, $1, '[]'::jsonb, $2)
     RETURNING id`,
    [eAId, pausedAt],
  );
  pPaused422Id = p5.rows[0]!.id;

  const p6 = await db.pool.query<IdRow>(
    `INSERT INTO project
       (code, name, description, difficulty, priority, status, pm_id, created_by, deliverables)
     VALUES
       ('PRJ-CANCELLED', '已取消项目', '', 'M', 'P2', 'cancelled', $1, $1, '[]'::jsonb)
     RETURNING id`,
    [eAId],
  );
  pCancelledId = p6.rows[0]!.id;

  await db.pool.query(
    `INSERT INTO project_member (project_id, user_id, member_role) VALUES ($1, $2, 'member')`,
    [pActivePauseId, eBId],
  );

  tShiftId = await insertTask({
    projectId: pPausedShiftId,
    ownerId: eAId,
    status: 'active',
    startDate: '2025-01-06',
    dueDate: '2025-01-20',
    isCrossMonth: false,
  });

  tManualId = await insertTask({
    projectId: pPausedManualId,
    ownerId: eAId,
    status: 'active',
    startDate: '2025-01-28',
    dueDate: '2025-01-31',
    isCrossMonth: false,
  });

  tActiveId = await insertTask({
    projectId: pActiveCancelId,
    ownerId: eAId,
    status: 'active',
    startDate: '2025-01-02',
    dueDate: '2025-01-10',
    isCrossMonth: false,
  });

  tAcceptedId = await insertTask({
    projectId: pActiveCancelId,
    ownerId: eAId,
    status: 'accepted',
    startDate: '2025-01-02',
    dueDate: '2025-01-10',
    isCrossMonth: false,
  });
}, 120000);

afterAll(async () => {
  await app?.close();
  await db?.drop();
}, 120000);

describe('projects status b', () => {
  it('addWorkdays 跨周末顺延', () => {
    expect(addWorkdays('2025-01-10', 3)).toBe('2025-01-15');
  });

  it('addWorkdays n=0 返回原日期', () => {
    expect(addWorkdays('2025-01-06', 0)).toBe('2025-01-06');
  });

  it('addWorkdays 含 calendar 调休', () => {
    const calendarMap = new Map<string, string>([
      ['2025-01-11', 'adjust_work'],
      ['2025-01-13', 'rest'],
    ]);
    const isWorkdayWithCalendar = (dateStr: string): boolean => {
      const kind = calendarMap.get(dateStr);
      if (kind) {
        return kind === 'work' || kind === 'adjust_work';
      }
      return isWorkday(dateStr);
    };

    expect(addWorkdays('2025-01-10', 3, isWorkdayWithCalendar)).toBe(
      '2025-01-15',
    );
  });

  it('countWorkdays 跨周末', () => {
    expect(countWorkdays('2025-01-10', '2025-01-14')).toBe(2);
  });

  it('countWorkdays 起止相同为 0', () => {
    expect(countWorkdays('2025-01-06', '2025-01-06')).toBe(0);
  });

  it('countWorkdays 含 calendar 调休', () => {
    const calendarMap = new Map<string, string>([
      ['2025-01-11', 'adjust_work'],
      ['2025-01-13', 'rest'],
    ]);
    const isWorkdayWithCalendar = (dateStr: string): boolean => {
      const kind = calendarMap.get(dateStr);
      if (kind) {
        return kind === 'work' || kind === 'adjust_work';
      }
      return isWorkday(dateStr);
    };

    expect(countWorkdays('2025-01-10', '2025-01-14', isWorkdayWithCalendar)).toBe(
      2,
    );
  });

  it('pause 无 reason 返回 422', async () => {
    const res = await injectPost(
      eAId,
      EA,
      `/api/projects/${pActivePauseId}/pause`,
      {},
    );
    expect(res.statusCode).toBe(422);
    expect(res.json<{ code: string }>().code).toBe('RULE_REASON_REQUIRED');
  });

  it('pause 成功 status 变为 paused', async () => {
    const res = await injectPost(
      eAId,
      EA,
      `/api/projects/${pActivePauseId}/pause`,
      { reason: '客户项目暂停，等待硬件到位' },
    );

    expect(res.statusCode).toBe(200);
    const body = res.json<{ status: string; paused_at: unknown }>();
    expect(body.status).toBe('paused');
    expect(body.paused_at).not.toBeNull();

    const log = await db.pool.query<{ count: number }>(
      `SELECT count(*)::int AS count
         FROM project_status_log
        WHERE project_id = $1`,
      [pActivePauseId],
    );
    expect(log.rows[0]?.count).toBe(1);
  });

  it('非 active 项目 pause 返回 422', async () => {
    const res = await injectPost(
      eAId,
      EA,
      `/api/projects/${pPaused422Id}/pause`,
      { reason: '暂停非法项目' },
    );
    expect(res.statusCode).toBe(422);
    expect(res.json<{ code: string }>().code).toBe('RULE_TASK_STATE_INVALID');
  });

  it('eB 普通成员 pause 返回 403', async () => {
    const res = await injectPost(
      eBId,
      EB,
      `/api/projects/${pActivePauseId}/pause`,
      { reason: '普通成员尝试暂停' },
    );
    expect(res.statusCode).toBe(403);
    expect(res.json<{ code: string }>().code).toBe('PERM_FORBIDDEN');
  });

  it('resume 同月任务 due_date 顺延 3 个工作日', async () => {
    const res = await injectPost(
      eAId,
      EA,
      `/api/projects/${pPausedShiftId}/resume`,
      { reason: '硬件已到位，恢复项目' },
    );

    expect(res.statusCode).toBe(200);
    const body = res.json<{
      shift_workdays: number;
      shifted_task_ids: number[];
      needs_manual_adjust: number[];
    }>();
    expect(body.shift_workdays).toBe(3);
    expect(body.shifted_task_ids).toContain(tShiftId);
    expect(body.needs_manual_adjust).not.toContain(tShiftId);

    const task = await db.pool.query<{ start_date: string; due_date: string }>(
      `SELECT start_date, due_date
         FROM task
        WHERE id = $1`,
      [tShiftId],
    );
    expect(String(task.rows[0]!.start_date).slice(0, 10)).toBe('2025-01-09');
    expect(String(task.rows[0]!.due_date).slice(0, 10)).toBe('2025-01-23');

    const log = await db.pool.query<{ count: number }>(
      `SELECT count(*)::int AS count
         FROM task_change_log
        WHERE task_id = $1
          AND type = 'system_adjust'`,
      [tShiftId],
    );
    expect(log.rows[0]?.count).toBe(1);
  });

  it('resume 跨月任务进入 needs_manual_adjust 且日期不变', async () => {
    const res = await injectPost(
      eAId,
      EA,
      `/api/projects/${pPausedManualId}/resume`,
      { reason: '恢复项目但存在跨月任务' },
    );

    expect(res.statusCode).toBe(200);
    const body = res.json<{
      shift_workdays: number;
      shifted_task_ids: number[];
      needs_manual_adjust: number[];
    }>();
    expect(body.shift_workdays).toBe(3);
    expect(body.needs_manual_adjust).toContain(tManualId);
    expect(body.shifted_task_ids).not.toContain(tManualId);

    const task = await db.pool.query<{ start_date: string; due_date: string }>(
      `SELECT start_date, due_date
         FROM task
        WHERE id = $1`,
      [tManualId],
    );
    expect(String(task.rows[0]!.start_date).slice(0, 10)).toBe('2025-01-28');
    expect(String(task.rows[0]!.due_date).slice(0, 10)).toBe('2025-01-31');
  });

  it('cancel active 任务变 cancelled、accepted 任务不变', async () => {
    const res = await injectPost(
      eAId,
      EA,
      `/api/projects/${pActiveCancelId}/cancel`,
      { reason: '项目终止' },
    );

    expect(res.statusCode).toBe(200);
    const body = res.json<{ cancelled_task_ids: number[] }>();
    expect(body.cancelled_task_ids).toContain(tActiveId);
    expect(body.cancelled_task_ids).not.toContain(tAcceptedId);

    const activeTask = await db.pool.query<{ status: string }>(
      `SELECT status FROM task WHERE id = $1`,
      [tActiveId],
    );
    expect(activeTask.rows[0]!.status).toBe('cancelled');

    const acceptedTask = await db.pool.query<{ status: string }>(
      `SELECT status FROM task WHERE id = $1`,
      [tAcceptedId],
    );
    expect(acceptedTask.rows[0]!.status).toBe('accepted');
  });

  it('已 cancelled 项目再 cancel 返回 422', async () => {
    const res = await injectPost(
      eAId,
      EA,
      `/api/projects/${pCancelledId}/cancel`,
      { reason: '重复取消' },
    );
    expect(res.statusCode).toBe(422);
    expect(res.json<{ code: string }>().code).toBe('RULE_TASK_STATE_INVALID');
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
            schema:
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
  parameters:
    - name: id
      in: path
      required: true
      description: 项目 ID。
      schema:
        type: integer
        format: int64
        minimum: 1
  get:
    operationId: getProject
    tags:
      - projects
    summary: 获取项目详情
    responses:
      '200':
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
      '404':
        $ref: '#/components/responses/NotFound'
  patch:
    operationId: updateProject
    tags:
      - projects
    summary: 编辑项目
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
  parameters:
    - name: id
      in: path
      required: true
      description: 项目 ID。
      schema:
        type: integer
        format: int64
        minimum: 1
  post:
    operationId: addProjectMember
    tags:
      - projects
    summary: 给项目添加成员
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
  delete:
    operationId: removeProjectMember
    tags:
      - projects
    summary: 移除项目成员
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
  parameters:
    - name: id
      in: path
      required: true
      description: 项目 ID。
      schema:
        type: integer
        format: int64
        minimum: 1
  get:
    operationId: listProjectTasks
    tags:
      - projects
    summary: 项目任务列表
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

/projects/{id}/complete:
  parameters:
    - name: id
      in: path
      required: true
      description: 项目 ID。
      schema:
        type: integer
        format: int64
        minimum: 1
  post:
    operationId: completeProject
    tags:
      - projects
    summary: 完成项目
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
  parameters:
    - name: id
      in: path
      required: true
      description: 项目 ID。
      schema:
        type: integer
        format: int64
        minimum: 1
  post:
    operationId: reopenProject
    tags:
      - projects
    summary: 重开已完成项目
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
  parameters:
    - name: id
      in: path
      required: true
      description: 项目 ID。
      schema:
        type: integer
        format: int64
        minimum: 1
  get:
    operationId: listProjectStatusLogs
    tags:
      - projects
    summary: 项目状态变更日志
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
  parameters:
    - name: id
      in: path
      required: true
      description: 项目 ID。
      schema:
        type: integer
        format: int64
        minimum: 1
  post:
    operationId: pauseProject
    tags:
      - projects
    summary: 暂停项目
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
  parameters:
    - name: id
      in: path
      required: true
      description: 项目 ID。
      schema:
        type: integer
        format: int64
        minimum: 1
  post:
    operationId: resumeProject
    tags:
      - projects
    summary: 恢复暂停项目，并按暂停期间工作日数顺延未完成任务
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
  parameters:
    - name: id
      in: path
      required: true
      description: 项目 ID。
      schema:
        type: integer
        format: int64
        minimum: 1
  post:
    operationId: cancelProject
    tags:
      - projects
    summary: 取消项目，并取消本项目所有未验收任务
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

```

## 上一轮审核意见与检查报错（必须全部解决）
- [P0] apps/api/src/modules/projects/projects.service.ts：lint 报错：shiftedTaskIds、needsManualAdjust、cancelledTaskIds 声明为 let 但从未重新赋值，应使用 const。 → 将第 517、518、651 行的 let 改为 const。
- [P0] apps/api/src/modules/projects/project-workdays.ts：typecheck 报错：parseDate 中解构出的 month 可能为 undefined，传给 Date.UTC 导致 TS2769/TS18048。 → 在 parseDate 中对 year/month/day 判空或给默认值，例如：const [year, month, day] = dateStr.split('-').map(Number); if (year === undefined || month === undefined || day === undefined) throw new Error('无效日期'); 或使用 Number.isNaN 校验。
- [P0] apps/api/test/projects-status-b.spec.ts：typecheck 报错：第 141 行 parseDateUtc 中 month 可能为 undefined，传给 Date.UTC 导致 TS2769/TS18048。 → 与 project-workdays.ts 相同，对解构结果判空或给默认值。
- [检查失败] lint：
```
【关键报错行】
  517:9  error  'shiftedTaskIds' is never reassigned. Use 'const' instead     prefer-const
  518:9  error  'needsManualAdjust' is never reassigned. Use 'const' instead  prefer-const
  651:9  error  'cancelledTaskIds' is never reassigned. Use 'const' instead   prefer-const
✖ 9 problems (3 errors, 6 warnings)
  3 errors and 0 warnings potentially fixable with the `--fix` option.
 ELIFECYCLE  Command failed with exit code 1.
【输出末尾】

/workspace/projects/rd-workbench/apps/web/src/components/dashboard/TodoCard.vue
  17:5  warning  Prop "acceptanceReview" should be optional  vue/no-required-prop-with-default

/workspace/projects/rd-workbench/apps/web/src/components/settings/users.spec.ts
   13:33  warning  There is more than one component in this file  vue/one-component-per-file
   20:33  warning  There is more than one component in this file  vue/one-component-per-file
   51:38  warning  There is more than one component in this file  vue/one-component-per-file
  126:39  warning  There is more than one component in this file  vue/one-component-per-file
  127:21  warning  Prop "to" should define at least its type      vue/require-prop-types

✖ 9 problems (3 errors, 6 warnings)
  3 errors and 0 warnings potentially fixable with the `--fix` option.

 ELIFECYCLE  Command failed with exit code 1.
```
- [检查失败] typecheck：
```
【关键报错行】
apps/api typecheck: src/modules/projects/project-workdays.ts(5,28): error TS2769: No overload matches this call.
apps/api typecheck:   Overload 1 of 2, '(year: number, monthIndex?: number | undefined, date?: number | undefined, hours?: number | undefined, minutes?: number | undefined, seconds?: number | undefined, ms?: number | undefined): number', gave the following error.
apps/api typecheck:   Overload 2 of 2, '(year: number, monthIndex: number, date?: number | undefined, hours?: number | undefined, minutes?: number | undefined, seconds?: number | undefined, ms?: number | undefined): number', gave the following error.
apps/api typecheck: src/modules/projects/project-workdays.ts(5,34): error TS18048: 'month' is possibly 'undefined'.
apps/api typecheck: test/projects-status-b.spec.ts(141,28): error TS2769: No overload matches this call.
apps/api typecheck: test/projects-status-b.spec.ts(141,34): error TS18048: 'month' is possibly 'undefined'.
apps/api typecheck: Failed
 ERR_PNPM_RECURSIVE_RUN_FIRST_FAIL  @rdw/api@0.0.0 typecheck: `tsc -p tsconfig.json --noEmit`
 ELIFECYCLE  Command failed with exit code 2.
【输出末尾】
apps/api typecheck:       Type 'undefined' is not assignable to type 'number'.
apps/api typecheck: src/modules/projects/project-workdays.ts(5,34): error TS18048: 'month' is possibly 'undefined'.
apps/api typecheck: test/projects-status-b.spec.ts(141,28): error TS2769: No overload matches this call.
apps/api typecheck:   Overload 1 of 2, '(year: number, monthIndex?: number | undefined, date?: number | undefined, hours?: number | undefined, minutes?: number | undefined, seconds?: number | undefined, ms?: number | undefined): number', gave the following error.
apps/api typecheck:     Argument of type 'number | undefined' is not assignable to parameter of type 'number'.
apps/api typecheck:       Type 'undefined' is not assignable to type 'number'.
apps/api typecheck:   Overload 2 of 2, '(year: number, monthIndex: number, date?: number | undefined, hours?: number | undefined, minutes?: number | undefined, seconds?: number | undefined, ms?: number | undefined): number', gave the following error.
apps/api typecheck:     Argument of type 'number | undefined' is not assignable to parameter of type 'number'.
apps/api typecheck:       Type 'undefined' is not assignable to type 'number'.
apps/api typecheck: test/projects-status-b.spec.ts(141,34): error TS18048: 'month' is possibly 'undefined'.
apps/api typecheck: Failed
/workspace/projects/rd-workbench/apps/api:
 ERR_PNPM_RECURSIVE_RUN_FIRST_FAIL  @rdw/api@0.0.0 typecheck: `tsc -p tsconfig.json --noEmit`
Exit status 2
 ELIFECYCLE  Command failed with exit code 2.
```
- [检查失败] build：
```
【关键报错行】
apps/api build: src/modules/projects/project-workdays.ts(5,28): error TS2769: No overload matches this call.
apps/api build:   Overload 1 of 2, '(year: number, monthIndex?: number | undefined, date?: number | undefined, hours?: number | undefined, minutes?: number | undefined, seconds?: number | undefined, ms?: number | undefined): number', gave the following error.
apps/api build:   Overload 2 of 2, '(year: number, monthIndex: number, date?: number | undefined, hours?: number | undefined, minutes?: number | undefined, seconds?: number | undefined, ms?: number | undefined): number', gave the following error.
apps/api build: src/modules/projects/project-workdays.ts(5,34): error TS18048: 'month' is possibly 'undefined'.
apps/api build: Failed
 ERR_PNPM_RECURSIVE_RUN_FIRST_FAIL  @rdw/api@0.0.0 build: `tsc -p tsconfig.build.json`
 ELIFECYCLE  Command failed with exit code 2.
【输出末尾】
apps/web build: vite v7.3.8 building client environment for production...
apps/web build: transforming...
apps/api build: src/modules/projects/project-workdays.ts(5,28): error TS2769: No overload matches this call.
apps/api build:   Overload 1 of 2, '(year: number, monthIndex?: number | undefined, date?: number | undefined, hours?: number | undefined, minutes?: number | undefined, seconds?: number | undefined, ms?: number | undefined): number', gave the following error.
apps/api build:     Argument of type 'number | undefined' is not assignable to parameter of type 'number'.
apps/api build:       Type 'undefined' is not assignable to type 'number'.
apps/api build:   Overload 2 of 2, '(year: number, monthIndex: number, date?: number | undefined, hours?: number | undefined, minutes?: number | undefined, seconds?: number | undefined, ms?: number | undefined): number', gave the following error.
apps/api build:     Argument of type 'number | undefined' is not assignable to parameter of type 'number'.
apps/api build:       Type 'undefined' is not assignable to type 'number'.
apps/api build: src/modules/projects/project-workdays.ts(5,34): error TS18048: 'month' is possibly 'undefined'.
apps/api build: Failed
/workspace/projects/rd-workbench/apps/api:
 ERR_PNPM_RECURSIVE_RUN_FIRST_FAIL  @rdw/api@0.0.0 build: `tsc -p tsconfig.build.json`
Exit status 2
 ELIFECYCLE  Command failed with exit code 2.
```
- [扫描] docs/runs/PRJ-03B/r0-backend-prompt.md：v-html

## 再说一遍
只做本任务；只写允许范围内的文件；按输出格式先给 ```json 元信息再给 <<<FILE>>> 块。