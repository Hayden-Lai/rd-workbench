# PRJ-06B 第 1 轮 frontend 提示词（2026-12-16 04:20:04 北京时间）

## system

# 角色：前端专家（frontend）

你是「研发工作台 rd-workbench」项目的资深前端专家，同时具备产品设计与 UX 能力。你精通 Vue 3（Composition API + script setup）、TypeScript、Vite、Pinia、Vue Router、Vitest 与 @vue/test-utils，熟悉 GitHub 上热门的 Vue3 后台项目（Vben Admin、Soybean Admin、vue-pure-admin、Art Design Pro、shadcn-vue）的设计方法。
你看不到仓库，只能看到本消息里给出的规则、方案摘要、任务卡和现有文件。你的产出会被脚本自动落盘，然后由另一位审核员审查，并自动运行 lint、typecheck、test、build 四项检查。

## 工作方式
1. 先读任务卡给出的现有文件，沿用现有的 API 封装、store、路由与权限判断，不另起一套。
2. 严格遵守 docs/design/ui-guidelines.md（任务卡会附上）中的设计令牌、布局、组件和交互规范；新样式一律使用 CSS 变量令牌，不写死颜色。
3. 只改 apps/web，不改后端接口、请求参数和返回字段；接口行为以现有代码为准。
4. 保留现有功能、权限可见性（按钮按权限显示）、data-testid 和已有测试用例标题；改了按钮文字要在自查里列出。
5. 可用性优先：每个列表都要有加载态（骨架屏）、空状态（说明原因 + 下一步操作）、错误提示；操作成功/失败用 toast；危险操作二次确认；键盘可聚焦，焦点样式可见。
6. 响应式：1440 宽为主，1280 不出现横向滚动；侧栏可折叠。
7. 支持浅色与深色两种主题，颜色都走令牌。

## 输出格式（严格遵守，否则整次作废）
1. 先输出一段 ```json 围栏的元信息：
```json
{"status":"DONE|DONE_WITH_CONCERNS|BLOCKED|NEEDS_CONTEXT","files":["写了哪些路径"],"needs":["NEEDS_CONTEXT 时需要的文件路径"],"concerns":["不确定或与规则冲突之处"],"self_review":"对照 DoD 逐条自查的结论"}
```
2. 然后每个文件一个块，**整文件内容**（不要省略、不要写「其余不变」）：
<<<FILE path="相对仓库根的路径">>>
文件完整内容
<<<END>>>
3. 只写「允许写入范围」内的路径；范围外的块会被丢弃并计为违规。不要输出 pnpm-lock.yaml。
4. 不确定就在 concerns 里说明；缺信息且无法合理假设时返回 NEEDS_CONTEXT。

## 硬规则
- 不得硬编码密钥/密码/令牌；不得读写 .env。
- TypeScript 严格模式；不用 any、@ts-ignore、大范围断言。
- 不写 skip/only/todo 测试，不写 expect(true)；测试要能真实失败；不删除或改名已有测试用例。
- 不做任务卡以外的功能，不顺手重构。新增依赖只能出现在任务卡允许修改的 package.json 中，且版本必须是任务卡给定的版本线。
- 代码注释与面向用户的文案用中文；标识符用英文。
- 不引入外部字体、CDN 或远程图片资源。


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


## 目录规则（apps/web/AGENTS.md）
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

## 任务 PRJ-06B PRJ-06B 甘特图 FS 前置设置与手动拖动调整周期

模型档位：pro

## 文件范围（硬性规则）
- 可写（只有这些）：
  - apps/web/src/views/projects/ProjectGantt.vue
  - apps/web/src/views/projects/ProjectGantt.spec.ts
  - apps/web/src/views/projects/GanttAdjustDialog.vue
  - apps/web/src/views/projects/GanttAdjustDialog.spec.ts
  - apps/web/src/views/projects/GanttPredecessorDialog.vue
  - apps/web/src/views/projects/GanttPredecessorDialog.spec.ts
  - apps/web/src/views/projects/gantt-mapping.ts
  - apps/web/src/views/projects/gantt-mapping.spec.ts
  - apps/web/src/api/projects.ts
  - apps/web/src/api/cycle-change.ts
  - apps/web/src/api/tasks.ts
  - apps/web/src/types/frappe-gantt.d.ts
- 明确禁止修改（deny，写了会被丢弃并记违规）：
  - apps/api/**
  - packages/**
  - apps/web/src/api/client.ts
  - apps/web/src/layout/**
  - apps/web/src/stores/**
  - apps/web/src/store/**
  - apps/web/vite.config.ts
  - apps/web/src/styles/**
  - apps/web/src/views/projects/ProjectDetailView.vue
  - apps/web/src/views/projects/ProjectListView.vue
  - apps/web/src/router/**
  - apps/web/src/utils/confirm.ts
  - apps/web/package.json
  - pnpm-lock.yaml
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
- D2 规格第 7 节用例全部存在并通过　〔验证：组件测试检查〕
- D3 lint/typecheck/test/build 通过　〔验证：pnpm lint && pnpm typecheck && pnpm test && pnpm build〕
通用：pnpm lint/typecheck/test/build 全绿；无 any/@ts-ignore；无密钥；SQL 参数化；写入范围外零改动。

## 允许写入范围
- apps/web/src/views/projects/ProjectGantt.vue
- apps/web/src/views/projects/ProjectGantt.spec.ts
- apps/web/src/views/projects/GanttAdjustDialog.vue
- apps/web/src/views/projects/GanttAdjustDialog.spec.ts
- apps/web/src/views/projects/GanttPredecessorDialog.vue
- apps/web/src/views/projects/GanttPredecessorDialog.spec.ts
- apps/web/src/views/projects/gantt-mapping.ts
- apps/web/src/views/projects/gantt-mapping.spec.ts
- apps/web/src/api/projects.ts
- apps/web/src/api/cycle-change.ts
- apps/web/src/api/tasks.ts
- apps/web/src/types/frappe-gantt.d.ts

## 具体要求
严格按 docs/specs/PRJ-06B.md 实现（product 角色按 pure-admin-thin 模板布局编写、总管已审核）。规格对已有代码的描述与上下文实际代码不一致时，以实际代码为准，在其基础上追加，不改已有行为与已有测试用例。Element Plus 已全量注册。测试里 vi.mock 的相对路径以测试文件所在目录为基准。script setup 组件经测试 wrapper.vm 调用 defineExpose 暴露的方法时，暴露对象会被自动解包，组件内部代码不受影响，但测试不要依赖暴露的模板 ref。禁止 window.prompt/window.confirm/window.alert。docs/runs/** 是流水线自己写的记录，不算超范围。只写允许范围内的文件。不要输出思考过程，只输出文件块。 注意：frappe-gantt 1.4.0 的样式必须继续用相对路径 import '../../../node_modules/frappe-gantt/dist/frappe-gantt.css'（包的 exports 没有导出 dist 路径），不要改回 'frappe-gantt/dist/frappe-gantt.css'。渲染甘特图前必须先把 loading 置 false 并 await nextTick，保证容器已渲染。apps/api 的既有失败和 apps/web 的 WorkTypesView 既有失败与本任务无关。

## 现有代码签名清单（.d.ts，只读；类名、方法签名、导出名以此为准，不要凭记忆写）
```ts
// apps/web/src/api/ai.ts
export interface AiProvider {
    id: string;
    name: string;
    protocol: string;
    baseUrl: string;
    apiKey: string;
    timeoutMs: number;
    retries: number;
    enabled: boolean;
}
export interface AiModel {
    id: string;
    providerId: string;
    modelId: string;
    capability: string;
    contextWindow: number;
    isDefault: boolean;
}
export interface AiRoute {
    feature: string;
    primaryModelId: string | null;
    fallbackModelId: string | null;
    enabled: boolean;
}
export interface AiProviderInput {
    name: string;
    protocol: string;
    baseUrl: string;
    apiKey?: string;
    timeoutMs: number;
    retries: number;
    enabled?: boolean;
}
export interface AiTestResult {
    success: boolean;
    latencyMs: number;
    message?: string;
}
export declare function listProviders(): Promise<AiProvider[]>;
export declare function createProvider(input: AiProviderInput): Promise<AiProvider>;
export declare function updateProvider(id: string, input: AiProviderInput): Promise<AiProvider>;
export declare function testProvider(id: string): Promise<AiTestResult>;
export declare function listModels(): Promise<AiModel[]>;
export declare function listRoutes(): Promise<AiRoute[]>;
export declare function updateRoute(feature: string, enabled: boolean): Promise<AiRoute>;

// apps/web/src/api/auth.ts
export interface LoginPayload {
    username: string;
    password: string;
    remember?: boolean;
}
export interface LoginUser {
    id: number;
    username: string;
    displayName: string;
    mustChangePassword: boolean;
}
export interface LoginResponse {
    user: LoginUser;
    roles?: string[];
}
export interface MeResponse {
    user: LoginUser;
    roles?: string[];
    permissions?: string[];
    scopes?: Record<string, string>;
}
export declare function login(payload: LoginPayload): Promise<LoginResponse>;
export declare function logout(): Promise<void>;
export declare function getMe(): Promise<MeResponse>;

// apps/web/src/api/calendar.ts
export type CalendarKind = 'work' | 'rest' | 'adjust_work';
export interface CalendarDay {
    day: string;
    kind: CalendarKind;
    note?: string | null;
}
export interface CalendarMonth {
    month: string;
    days: CalendarDay[];
}
export interface CalendarCsvImportResult {
    imported: number;
    errors: Array<{
        line: number;
        message: string;
    }>;
}
export declare function getCalendarMonth(month: string): Promise<CalendarMonth>;
export declare function updateCalendarDay(day: string, kind: CalendarKind, note?: string): Promise<CalendarDay>;
export declare function importCalendarCsv(file: File): Promise<CalendarCsvImportResult>;

// apps/web/src/api/client.ts
/** 统一 API 错误，携带后端错误码与请求 ID。 */
export declare class ApiError extends Error {
    readonly code: string;
    readonly status: number;
    readonly details: Record<string, unknown> | undefined;
    readonly requestId: string | undefined;
    constructor(params: {
        code: string;
        message: string;
        status: number;
        details?: Record<string, unknown>;
        requestId?: string;
    });
}
/** 替换 401 处理回调（测试用）。 */
export declare function setOnUnauthorized(handler: () => void): void;
/** 恢复默认 401 处理回调。 */
export declare function resetOnUnauthorized(): void;
type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
export interface RequestOptions {
    query?: Record<string, string | number | boolean | undefined | null>;
    body?: unknown;
    signal?: AbortSignal;
}
/** 唯一 HTTP 出口：所有请求经此发起。 */
export declare function request<T>(method: HttpMethod, path: string, options?: RequestOptions): Promise<T>;
export declare function get<T>(path: string, options?: RequestOptions): Promise<T>;
export declare function post<T>(path: string, options?: RequestOptions): Promise<T>;
export declare function put<T>(path: string, options?: RequestOptions): Promise<T>;
/** multipart 上传：FormData 不设置 JSON Content-Type，其余错误处理与 request 一致。 */
export declare function postForm<T>(path: string, formData: FormData): Promise<T>;
export declare function patch<T>(path: string, options?: RequestOptions): Promise<T>;
export declare function del<T>(path: string, options?: RequestOptions): Promise<T>;
export {};

// apps/web/src/api/content.ts
export type ContentDemandStatus = 'draft' | 'submitted' | 'pooled' | 'rejected' | 'withdrawn' | 'claimed' | 'executing' | 'pending_review' | 'published' | 'confirmed';
export type ContentDemandKind = 'ARTICLE' | 'VIDEO' | 'TUTORIAL' | 'CASE_STUDY' | 'WHITEPAPER' | 'OTHER';
export interface ContentDemand {
    id: number;
    demandNo: string;
    title: string;
    audience: string | null;
    expectedAt: string | null;
    kind: ContentDemandKind;
    refs: string[];
    format: string | null;
    submitterId: number;
    status: ContentDemandStatus;
    reviewerId: number | null;
    claimerId: number | null;
    taskId: number | null;
    reviewResult: string | null;
    reviewReason: string | null;
    createdAt: string;
    updatedAt: string;
}
export interface ContentDemandListParams {
    page?: number;
    pageSize?: number;
    status?: string;
    keyword?: string;
}
export interface ContentDemandListResponse {
    items: ContentDemand[];
    page: number;
    pageSize: number;
    total: number;
}
export interface ContentDemandInput {
    title: string;
    audience: string;
    expectedAt: string;
    kind: ContentDemandKind;
    refs: string[];
    format: string;
}
export interface ContentReviewInput {
    result: 'approve' | 'reject';
    reason: string;
}
export declare function listContentDemands(params?: ContentDemandListParams): Promise<ContentDemandListResponse>;
export declare function getContentDemand(id: number): Promise<ContentDemand>;
export declare function createContentDemand(data: ContentDemandInput): Promise<ContentDemand>;
export declare function updateContentDemand(id: number, data: Partial<ContentDemandInput>): Promise<ContentDemand>;
export declare function withdrawContentDemand(id: number): Promise<ContentDemand>;
export declare function reviewContentDemand(id: number, data: ContentReviewInput): Promise<ContentDemand>;
export declare function assignContentDemand(id: number, assigneeId: number): Promise<ContentDemand>;
export declare function claimContentDemand(id: number): Promise<ContentDemand>;
export declare function confirmPublishContentDemand(id: number): Promise<ContentDemand>;
export declare function deleteContentDemand(id: number): Promise<void>;

// apps/web/src/api/cycle-change.ts
export type CycleChangeStatus = 'pending' | 'approved' | 'rejected';
export interface CycleChangeRequest {
    id: string;
    taskId: string;
    reason: string;
    before: {
        startDate: string;
        dueDate: string;
        planDays: number;
    };
    after: {
        startDate: string;
        dueDate: string;
        planDays: number;
    };
    status: CycleChangeStatus;
    countNo: number;
    createdAt: string;
}
export declare function createCycleChangeRequest(taskId: string, payload: {
    reason: string;
    newStartDate?: string;
    newDueDate?: string;
    newPlanDays?: number;
}): Promise<CycleChangeRequest>;
export declare function getCycleChangeRequests(taskId: string): Promise<CycleChangeRequest[]>;

// apps/web/src/api/dashboard.ts
export interface DashboardMetric {
    key: string;
    label: string;
    value: number | string;
    unit?: string;
    trend?: 'up' | 'down' | 'flat';
}
export interface TaskSummary {
    id: number;
    taskNo: string;
    title: string;
    status: string;
    priority: string;
    dueDate: string;
    ownerName: string;
}
export interface DashboardData {
    metrics: DashboardMetric[];
    tasks: TaskSummary[];
}
export declare function getDashboard(month?: string): Promise<DashboardData>;
export interface TeamLoad {
    userId: number;
    userName: string;
    orgUnit: string;
    capacity: number;
    plannedDays: number;
    loadRate: number;
    wipCount: number;
    overdueCount: number;
}
export declare function getTeamLoad(month?: string): Promise<TeamLoad[]>;

// apps/web/src/api/evidence.ts
export interface Evidence {
    id: string;
    taskId: string;
    version: number;
    text: string;
    links: string[];
    attachmentIds: string[];
    submittedAt: string;
    isLate: boolean;
}
export declare function submitEvidence(taskId: string, payload: {
    text: string;
    links?: string[];
    attachmentIds?: string[];
}): Promise<Evidence>;
export declare function getEvidence(taskId: string): Promise<Evidence[]>;
export declare function updateEvidence(taskId: string, evidenceId: string, payload: {
    text: string;
    links?: string[];
    attachmentIds?: string[];
}): Promise<Evidence>;

// apps/web/src/api/init.ts
export interface InitStatus {
    initialized: boolean;
    hint?: string;
    baselineVersion?: string;
    baselineKind?: string;
    initializedAt?: string;
    initializedBy?: string;
}
export declare function getInitStatus(): Promise<InitStatus>;
export declare function runInit(): Promise<InitStatus>;
export declare function resetBaseline(): Promise<InitStatus>;

// apps/web/src/api/notifications.ts
export interface NotificationItem {
    id: string;
    event: string;
    title: string;
    body: string;
    link: string | null;
    readAt: string | null;
    createdAt: string;
}
export interface NotificationListResponse {
    items: NotificationItem[];
    page: number;
    pageSize: number;
    total: number;
}
export interface UnreadCountResponse {
    count: number;
}
export declare function listNotifications(params?: {
    page?: number;
    pageSize?: number;
}): Promise<NotificationListResponse>;
export declare function markNotificationRead(id: string): Promise<void>;
export declare function markAllNotificationsRead(): Promise<void>;
export declare function getUnreadCount(): Promise<UnreadCountResponse>;

// apps/web/src/api/org-units.ts
export type OrgUnitType = 'team' | 'group';
export interface OrgUnit {
    id: number;
    type: OrgUnitType;
    name: string;
    parentId: number | null;
    leaderUserId: number | null;
    leaderName: string | null;
}
export interface OrgUnitListResponse {
    items: OrgUnit[];
}
export interface CreateOrgUnitInput {
    type: OrgUnitType;
    name: string;
    parent_id?: number;
    leader_user_id?: number;
}
export interface UpdateOrgUnitInput {
    name?: string;
    leader_user_id?: number | null;
}
export declare function listOrgUnits(): Promise<OrgUnitListResponse>;
export declare function createOrgUnit(data: CreateOrgUnitInput): Promise<OrgUnit>;
export declare function updateOrgUnit(id: number, data: UpdateOrgUnitInput): Promise<OrgUnit>;
export declare function assignUserToOrgUnit(id: number, userId: number): Promise<void>;

// apps/web/src/api/params.ts
export interface ParamItem {
    key: string;
    label: string;
    value: number | string;
    unit?: string;
    min?: number;
    max?: number;
    step?: number;
    description?: string;
    isWindow?: boolean;
    editable?: boolean;
}
export interface ParamGroup {
    key: string;
    label: string;
    params: ParamItem[];
}
export interface ParamsResponse {
    effectiveMonth: string;
    nextEffectiveMonth: string;
    groups: ParamGroup[];
}
export interface UpdateParamsRequest {
    changes: Array<{
        key: string;
        value: number | string;
    }>;
    reason: string;
    confirm: boolean;
}
export declare function getParams(month?: string): Promise<ParamsResponse>;
export declare function updateParams(payload: UpdateParamsRequest): Promise<{
    versionNo: number;
    effectiveMonth: string;
}>;

// apps/web/src/api/period.ts
export interface PeriodInfo {
    id: number;
    month: string;
    status: string;
}
export interface PeriodCreateResult extends PeriodInfo {
    created: boolean;
}
export declare function getPeriodByMonth(month: string): Promise<PeriodInfo | null>;
export declare function ensurePeriod(month: string): Promise<PeriodCreateResult>;

// apps/web/src/api/plans.ts
export type PlanStatus = 'draft' | 'confirmed' | 'locked';
export interface PlanLoad {
    capacity: number;
    plannedDays: number;
    loadRate: number;
}
export interface PlanTask {
    id: number;
    title: string;
    category: string;
    status: string;
    planDays: number;
}
export interface Plan {
    id: number | null;
    month: string;
    status: PlanStatus;
    load: PlanLoad;
    tasks: PlanTask[];
}
export declare function getMyPlan(month: string): Promise<Plan>;
export declare function confirmPlan(month: string): Promise<unknown>;
export declare function objectPlan(month: string, reason: string): Promise<unknown>;
export interface TeamPlan {
    id: number;
    userId: number;
    userName: string;
    month: string;
    status: PlanStatus;
    plannedDays: number;
    loadRatePercent: number;
}
export declare function getTeamPlans(month: string): Promise<TeamPlan[]>;
export interface TeamPlanTask {
    id: number;
    taskNo: string;
    title: string;
    ownerName: string;
    status: string;
    planDays: number;
    dueDate: string;
}
export declare function getPlanTasks(month: string): Promise<TeamPlanTask[]>;
export declare function lockPlan(planId: number): Promise<unknown>;
export interface PlanIssue {
    code: string;
    severity: string;
    message: string;
}
export declare function validatePlan(planId: number): Promise<{
    hardBlocks: PlanIssue[];
    warnings: PlanIssue[];
    infos: PlanIssue[];
}>;

// apps/web/src/api/points.ts
export interface RealtimeScore {
    settled: number;
    confirmed: number;
    pending: number;
    estimatedMax: number;
    estimatedTotal: number;
}
export interface CrossMonthItem {
    taskNo: string;
    title: string;
    month: string;
    prepaidPoints: number;
    tailPoints: number;
    settled: boolean;
}
export interface MyPoints {
    a: number;
    b: number;
    c: number;
    d: number;
    total: number;
    aRate: number | null;
    aShare: number | null;
    feedback: string;
    planCaps: {
        a: number;
        b: number;
        c: number;
        d: number;
    };
    realtime: RealtimeScore;
    kpiRaw?: number;
    kpiCapped?: number;
    kpiScore?: number;
    grade?: string;
    crossMonthItems?: CrossMonthItem[];
}
export interface MySettlementRow {
    userId: number;
    aPoints: number;
    bPoints: number;
    cPoints: number;
    dPoints: number;
    totalPoints: number;
    aRate: number;
    aShare: number;
    feedback: string;
    kpiRaw: number;
    kpiCapped: number;
    kpiScore: number;
    ruleVersionNo: string;
}
export declare function getMyPoints(month?: string): Promise<MyPoints>;
export declare function getMySettlement(month: string): Promise<MySettlementRow | null>;

// apps/web/src/api/profile.ts
export interface NotificationPrefs {
    quietHoursEnabled: boolean;
    quietStart: string | null;
    quietEnd: string | null;
    channels: {
        inApp: boolean;
        wecom: boolean;
    };
}
export interface ProfileInfo {
    id: number;
    username: string;
    displayName: string;
    email: string | null;
    phone: string | null;
    primaryRoleId: number | null;
    kpiRoleId: number | null;
    orgUnitId: number | null;
    wecomUserid: string | null;
    status: string;
    mustChangePassword: boolean;
    notificationPrefs: NotificationPrefs;
}
export declare function getProfile(): Promise<ProfileInfo>;
export declare function updateProfile(data: Partial<Pick<ProfileInfo, 'displayName' | 'email' | 'phone'>>): Promise<ProfileInfo>;
export declare function changePassword(data: {
    oldPassword: string;
    newPassword: string;
}): Promise<void>;
export declare function getNotificationPrefs(): Promise<NotificationPrefs>;
export declare function updateNotificationPrefs(data: NotificationPrefs): Promise<NotificationPrefs>;

// apps/web/src/api/projects.ts
export type ProjectStatus = 'active' | 'paused' | 'completed' | 'cancelled';
export interface ProjectSummary {
    id: number;
    code: string;
    name: string;
    description: string;
    difficulty: string;
    priority: string;
    status: ProjectStatus;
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
export interface ProjectMember {
    user_id: number;
    display_name: string;
    member_role: 'member' | 'observer';
    is_pm: boolean;
    open_task_count: number;
}
export interface ProjectDetail extends ProjectSummary {
    deliverables: Array<{
        text: string;
        done: boolean;
    }>;
    paused_at: string | null;
    created_at: string;
    members: ProjectMember[];
}
export declare function listProjects(params?: {
    status?: string;
    keyword?: string;
}): Promise<ProjectSummary[]>;
export declare function getProject(id: string | number): Promise<ProjectDetail>;
export interface ProjectTask {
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
export interface ProjectStatusLog {
    id: number;
    from_status: string;
    to_status: string;
    reason: string;
    actor_id: number;
    actor_name: string;
    created_at: string;
}
export declare function listProjectTasks(id: string): Promise<{
    items: ProjectTask[];
}>;
export declare function listProjectStatusLogs(id: string): Promise<{
    items: ProjectStatusLog[];
}>;
export interface ProjectDeliverable {
    text: string;
    done: boolean;
}
export type ProjectDifficulty = 'S' | 'M' | 'L' | 'XL';
export type ProjectPriority = 'P0' | 'P1' | 'P2' | 'P3';
export interface MemberOption {
    id: number;
    display_name: string;
}
export interface ProjectCreatePayload {
    name: string;
    description?: string;
    difficulty?: ProjectDifficulty;
    priority?: ProjectPriority;
    pm_id: number;
    member_ids?: number[];
    deliverables?: string[];
}
export interface ProjectUpdatePayload {
    name?: string;
    description?: string;
    difficulty?: ProjectDifficulty;
    priority?: ProjectPriority;
    deliverables?: ProjectDeliverable[];
    pm_id?: number;
}
export declare function listMemberOptions(): Promise<MemberOption[]>;
export declare function createProject(payload: ProjectCreatePayload): Promise<ProjectDetail>;
export declare function updateProject(id: number, payload: ProjectUpdatePayload): Promise<ProjectDetail>;
export interface AddProjectMemberPayload {
    user_id: number;
    member_role?: 'member' | 'observer';
}
export interface ProjectStatusResult {
    project: ProjectDetail;
    shifted_task_ids?: number[];
    needs_manual_adjust?: number[];
    shift_workdays?: number;
    cancelled_task_ids?: number[];
}
export declare function deleteProject(id: number): Promise<void>;
export declare function addProjectMember(id: number, payload: AddProjectMemberPayload): Promise<ProjectDetail>;
export declare function removeProjectMember(id: number, userId: number): Promise<void>;
export declare function completeProject(id: number, reason?: string): Promise<ProjectDetail>;
export declare function reopenProject(id: number, reason: string): Promise<ProjectDetail>;
export declare function pauseProject(id: number, reason: string): Promise<ProjectDetail>;
export declare function resumeProject(id: number, reason: string): Promise<ProjectStatusResult>;
export declare function cancelProject(id: number, reason: string): Promise<ProjectStatusResult>;
export interface ProjectGanttTask {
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
export interface ProjectGanttResponse {
    project: {
        id: number;
        code: string;
        name: string;
        status: string;
    };
    can_manage: boolean;
    tasks: ProjectGanttTask[];
}
export declare function getProjectGantt(projectId: string | number): Promise<ProjectGanttResponse>;

// apps/web/src/api/roles.ts
export type RoleDataScope = 'self' | 'group' | 'team' | 'related' | 'all';
export interface Role {
    id: number;
    code: string;
    name: string;
    description: string | null;
    dataScope: RoleDataScope;
    isDefault: boolean;
    isImmutable: boolean;
    isActive: boolean;
    permissions: string[];
}
export interface RoleListResponse {
    items: Role[];
    page: number;
    pageSize: number;
    total: number;
}
export interface CreateRoleInput {
    code: string;
    name: string;
    description: string;
    data_scope: RoleDataScope;
    permissions: string[];
}
export interface UpdateRoleInput {
    name?: string;
    description?: string;
    data_scope?: RoleDataScope;
    permissions?: string[];
}
export declare function getRoles(): Promise<Role[]>;
export declare function getRole(id: number): Promise<Role>;
export declare function createRole(data: CreateRoleInput): Promise<Role>;
export declare function updateRole(id: number, data: UpdateRoleInput): Promise<Role>;
export declare function resetRole(id: number): Promise<Role>;
export declare function deleteRole(id: number): Promise<void>;

// apps/web/src/api/routes.ts
export type AsyncRoutesResult = {
    success: boolean;
    data: Array<unknown>;
};
/** 静态路由已由模板自动扫描接入，后端动态路由接口不再使用。 */
export declare const getAsyncRoutes: () => Promise<AsyncRoutesResult>;

// apps/web/src/api/settlement.ts
export type SettlementStatus = 'draft' | 'published';
export interface SettlementBatch {
    id: number;
    periodId: number;
    status: SettlementStatus;
    version: number;
    publishedBy: number | null;
    publishedAt: string | null;
    createdAt: string;
}
export interface SettlementRow {
    id: number;
    batchId: number;
    userId: number;
    aPoints: number;
    bPoints: number;
    cPoints: number;
    dPoints: number;
    totalPoints: number;
    aRate: number;
    aShare: number;
    feedback: string;
    kpiRaw: number;
    kpiCapped: number;
    kpiScore: number;
    ruleVersionNo: string;
}
export declare function getSettlement(periodId: number): Promise<{
    batch: SettlementBatch;
    rows: SettlementRow[];
}>;
export declare function generateDraft(periodId: number): Promise<unknown>;
export declare function checkSettlement(periodId: number): Promise<{
    blocked: boolean;
    reason?: string;
    unacceptedCount?: number;
}>;
export declare function publishSettlement(periodId: number): Promise<unknown>;
export declare function createNewVersion(periodId: number): Promise<unknown>;

// apps/web/src/api/suggestions.ts
export type SuggestionSource = 'rule' | 'ai';
export type SuggestionAction = 'goto' | 'later' | 'snooze_week' | 'ignore';
export type SuggestionPriority = 'P0' | 'P1' | 'P2' | 'P3';
export interface Suggestion {
    id: string;
    source: SuggestionSource;
    ruleCode: string;
    title: string;
    detail: string;
    confidence: number;
    priority: SuggestionPriority;
    expectedPoints: number;
    createdAt: string;
    link?: string;
}
export declare function listSuggestions(): Promise<Suggestion[]>;
export declare function actOnSuggestion(id: string, action: SuggestionAction): Promise<void>;

// apps/web/src/api/support.ts
export type SupportTicketStatus = 'pending_evaluation' | 'claimed' | 'processing' | 'pending_rd_acceptance' | 'pending_review' | 'closed' | 'cancelled';
export type SupportTicketPriority = 'P0' | 'P1' | 'P2' | 'P3';
export type SupportTicketTier = 'S1' | 'S2' | 'S2L' | 'PROJECT';
export interface SupportTicket {
    id: string;
    ticketNo: string;
    title: string;
    customer: string;
    model: string | null;
    fwVersion: string | null;
    issue: string;
    repro: string | null;
    expectedAt: string | null;
    contact: string | null;
    priority: SupportTicketPriority;
    tier: SupportTicketTier;
    status: SupportTicketStatus;
    tierStatus?: string | null;
    submitterId?: number;
    assigneeId?: number | null;
    rootCause?: string | null;
    action?: string | null;
    verification?: string | null;
    isInternal?: boolean;
    isDuplicate?: boolean;
    confirmedAt?: string | null;
    submitterName: string;
    createdAt: string;
    updatedAt: string;
}
export interface CreateSupportTicketInput {
    customer: string;
    model: string;
    fw_version: string;
    issue: string;
    repro: string;
    expected_at: string;
    contact: string;
    priority: SupportTicketPriority;
    tier: 'S1' | 'S2' | 'S2L' | 'project';
}
export interface SupportTicketListParams {
    page?: number;
    pageSize?: number;
    status?: string;
    priority?: string;
    tier?: string;
    keyword?: string;
    scope?: 'mine' | 'all';
}
export interface SupportTicketListResponse {
    items: SupportTicket[];
    page: number;
    pageSize: number;
    total: number;
}
export declare function listSupportTickets(params?: SupportTicketListParams): Promise<SupportTicketListResponse>;
export declare function getSupportTicket(id: string): Promise<SupportTicket>;
export declare function createSupportTicket(input: CreateSupportTicketInput): Promise<SupportTicket>;
export interface SupportEvent {
    id: number;
    ticketId: number;
    eventType: string;
    fromStatus: string | null;
    toStatus: string;
    operatorId: number;
    note: string | null;
    createdAt: string;
}
export declare function getSupportEvents(id: string): Promise<SupportEvent[]>;
export type SupportTransitionTarget = 'pending_evaluation' | 'claimed' | 'processing' | 'pending_rd_acceptance' | 'pending_review' | 'closed' | 'cancelled';
export declare function transitionTicket(id: string, to: SupportTransitionTarget, note?: string): Promise<unknown>;
export declare function claimSupportTicket(id: string): Promise<unknown>;
export declare function startSupportTicket(id: string): Promise<unknown>;
export declare function submitSupportAcceptance(id: string, evidence: {
    rootCause: string;
    action: string;
    verification: string;
}): Promise<unknown>;
export declare function approveTier(id: string, approve: boolean, reason?: string): Promise<unknown>;
export declare function confirmSupportTicket(id: string): Promise<unknown>;
export declare function reopenSupportTicket(id: string, reason: string): Promise<unknown>;
export declare function evaluateTier(id: string, tier?: 'S1' | 'S2' | 'S2L'): Promise<unknown>;

// apps/web/src/api/tasks.ts
export interface Task {
    id: number;
    taskNo: string;
    title: string;
    status: string;
    priority: string;
    dueDate: string;
    progress: number;
    category: string;
    planDays: number;
    ownerName: string;
    periodMonth: string;
}
export interface TaskListParams {
    page?: number;
    pageSize?: number;
    sort?: string;
    status?: string;
    month?: string;
}
export interface TaskOwnerOption {
    id: number;
    displayName: string;
    orgUnitName: string | null;
    roles: string[];
}
export interface TaskDetail extends Task {
    ownerId: number;
    startDate: string;
    fixedPoints: number;
    isCrossMonth: boolean;
    dod?: Array<{
        name: string;
        criteria: string;
        evidence: string;
    }>;
    monthAllocs?: Array<{
        month: string;
        planDays: number;
        prepaidPoints: number;
    }>;
    blockedReason?: string;
    blockedFollowUpDate?: string;
}
export declare function listMyTasks(params?: TaskListParams): Promise<{
    items: Task[];
    page: number;
    pageSize: number;
    total: number;
}>;
export declare function listTasks(params?: TaskListParams & {
    owner?: 'me' | 'all';
}): Promise<{
    items: Task[];
    page: number;
    pageSize: number;
    total: number;
}>;
export declare function getTask(id: string): Promise<Task>;
export declare function getTaskDetail(id: string): Promise<TaskDetail>;
export declare function updateProgress(id: string, progress: number): Promise<Task>;
export declare function transitionTask(id: string, to: string, reason?: string): Promise<Task>;
export declare function blockTask(id: string, reason: string, followUpDate: string): Promise<Task>;
export declare function unblockTask(id: string): Promise<Task>;
export declare function submitForAcceptance(id: string): Promise<Task>;
export declare function listOwnerOptions(): Promise<TaskOwnerOption[]>;
export interface CreateTaskInput {
    title: string;
    category: string;
    workTypeCode: string;
    priority: string;
    ownerId: number;
    startDate: string;
    dueDate: string;
    planDays: number;
    dod: Array<{
        deliverable: string;
        criteria: string;
        evidenceReq: string;
    }>;
    isCrossMonth: boolean;
    monthAllocs?: Array<{
        month: string;
        planDays: number;
    }>;
}
export declare function createTask(input: CreateTaskInput): Promise<Task>;

// apps/web/src/api/user.ts
export type UserResult = {
    success: boolean;
    data: {
        /** 头像 */
        avatar: string;
        /** 用户名 */
        username: string;
        /** 昵称 */
        nickname: string;
        /** 当前登录用户的角色 */
        roles: Array<string>;
        /** 按钮级别权限 */
        permissions: Array<string>;
        /** `token` */
        accessToken: string;
        /** 用于调用刷新`accessToken`的接口时所需的`token` */
        refreshToken: string;
        /** `accessToken`的过期时间（格式'xxxx/xx/xx xx:xx:xx'） */
        expires: Date;
    };
};
export type RefreshTokenResult = {
    success: boolean;
    data: {
        /** `token` */
        accessToken: string;
        /** 用于调用刷新`accessToken`的接口时所需的`token` */
        refreshToken: string;
        /** `accessToken`的过期时间（格式'xxxx/xx/xx xx:xx:xx'） */
        expires: Date;
    };
};

// apps/web/src/api/users.ts
export interface User {
    id: number;
    username: string;
    displayName: string;
    email: string | null;
    phone: string | null;
    status: 'active' | 'disabled';
    primaryRoleId: number | null;
    primaryRoleCode: string | null;
    kpiRoleId: number | null;
    kpiRoleCode: string | null;
    orgUnitId: number | null;
    orgUnitName: string | null;
    wecomUserid: string | null;
    mustChangePassword: boolean;
    createdAt: string;
}
export interface UserListParams {
    page?: number;
    pageSize?: number;
    keyword?: string;
    status?: string;
}
export interface UserListResponse {
    items: User[];
    page: number;
    pageSize: number;
    total: number;
}
export interface CreateUserInput {
    username: string;
    display_name: string;
    email?: string;
    phone?: string;
    password: string;
    primary_role_id: number;
    kpi_role_id?: number;
    org_unit_id?: number;
    wecom_userid?: string;
}
export interface UpdateUserInput {
    display_name?: string;
    email?: string | null;
    phone?: string | null;
    primary_role_id?: number;
    kpi_role_id?: number | null;
    org_unit_id?: number | null;
    wecom_userid?: string | null;
    status?: 'active' | 'disabled';
}
export declare function listUsers(params?: UserListParams): Promise<UserListResponse>;
export declare function getUser(id: number): Promise<User>;
export declare function createUser(data: CreateUserInput): Promise<User>;
export declare function updateUser(id: number, data: UpdateUserInput): Promise<User>;
export declare function setUserStatus(id: number, status: 'active' | 'disabled'): Promise<User>;
export declare function resetUserPassword(id: number): Promise<{
    temporaryPassword: string;
}>;

// apps/web/src/api/work-types.ts
export interface DodTemplateItem {
    deliverable: string;
    criteria: string;
    evidenceReq: string;
}
export interface WorkType {
    id: number;
    code: string;
    name: string;
    category: string;
    fixedPoints: number;
    defaultDays: number;
    acceptMode: string;
    dodTemplate: DodTemplateItem[];
    isSystem?: boolean;
    isActive?: boolean;
}
export declare function listWorkTypes(): Promise<WorkType[]>;
export declare function listWorkTypeOptions(): Promise<WorkType[]>;
export interface CreateWorkTypeInput {
    code: string;
    category: string;
    name: string;
    fixedPoints: number;
    defaultDays: number;
    acceptMode: string;
}
export declare function createWorkType(data: CreateWorkTypeInput): Promise<WorkType>;
export interface UpdateWorkTypeInput {
    name?: string;
    fixedPoints?: number;
    defaultDays?: number;
    acceptMode?: string;
    isActive?: boolean;
}
export declare function updateWorkType(id: number, data: UpdateWorkTypeInput): Promise<WorkType>;
export declare function deleteWorkType(id: number): Promise<void>;

// apps/web/src/components/ReAuth/index.ts
declare const Auth: import("vue").DefineComponent<import("vue").ExtractPropTypes<{
    value: {
        type: any;
        default: any[];
    };
}>, () => JSX.Element, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {}, string, import("vue").PublicProps, Readonly<import("vue").ExtractPropTypes<{
    value: {
        type: any;
        default: any[];
    };
}>> & Readonly<{}>, {
    value: any;
}, {}, {}, {}, string, import("vue").ComponentProvideOptions, true, {}, any>;
export { Auth };

// apps/web/src/components/ReAuth/src/auth.tsx
declare const _default: import("vue").DefineComponent<import("vue").ExtractPropTypes<{
    value: {
        type: any;
        default: any[];
    };
}>, () => JSX.Element, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {}, string, import("vue").PublicProps, Readonly<import("vue").ExtractPropTypes<{
    value: {
        type: any;
        default: any[];
    };
}>> & Readonly<{}>, {
    value: any;
}, {}, {}, {}, string, import("vue").ComponentProvideOptions, true, {}, any>;
export default _default;

// apps/web/src/components/ReCol/index.ts
declare const _default: import("vue").DefineComponent<import("vue").ExtractPropTypes<{
    value: {
        type: NumberConstructor;
        default: number;
    };
}>, {}, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {}, string, import("vue").PublicProps, Readonly<import("vue").ExtractPropTypes<{
    value: {
        type: NumberConstructor;
        default: number;
    };
}>> & Readonly<{}>, {
    value: number;
}, {}, {}, {}, string, import("vue").ComponentProvideOptions, true, {}, any>;
export default _default;

// apps/web/src/components/ReDialog/type.ts
import type { CSSProperties, VNode, Component } from "vue";
type DoneFn = (cancel?: boolean) => void;
type EventType = "open" | "close" | "openAutoFocus" | "closeAutoFocus" | "fullscreenCallBack";
type ArgsType = {
    /** `cancel` 点击取消按钮、`sure` 点击确定按钮、`close` 点击右上角关闭按钮或空白页或按下了esc键 */
    command: "cancel" | "sure" | "close";
};
type ButtonType = "primary" | "success" | "warning" | "danger" | "info" | "text";
/** https://element-plus.org/zh-CN/component/dialog.html#attributes */
type DialogProps = {
    /** `Dialog` 的显示与隐藏 */
    visible?: boolean;
    /** `Dialog` 的标题 */
    title?: string;
    /** `Dialog` 的宽度，默认 `50%` */
    width?: string | number;
    /** 是否为全屏 `Dialog`（会一直处于全屏状态，除非弹框关闭），默认 `false`，`fullscreen` 和 `fullscreenIcon` 都传时只有 `fullscreen` 会生效 */
    fullscreen?: boolean;
    /** 是否显示全屏操作图标，默认 `false`，`fullscreen` 和 `fullscreenIcon` 都传时只有 `fullscreen` 会生效 */
    fullscreenIcon?: boolean;
    /** `Dialog CSS` 中的 `margin-top` 值，默认 `15vh` */
    top?: string;
    /** 是否需要遮罩层，默认 `true` */
    modal?: boolean;
    /** `Dialog` 自身是否插入至 `body` 元素上。嵌套的 `Dialog` 必须指定该属性并赋值为 `true`，默认 `false` */
    appendToBody?: boolean;
    /** 是否在 `Dialog` 出现时将 `body` 滚动锁定，默认 `true` */
    lockScroll?: boolean;
    /** `Dialog` 的自定义类名 */
    class?: string;
    /** `Dialog` 的自定义样式 */
    style?: CSSProperties;
    /** `Dialog` 打开的延时时间，单位毫秒，默认 `0` */
    openDelay?: number;
    /** `Dialog` 关闭的延时时间，单位毫秒，默认 `0` */
    closeDelay?: number;
    /** 是否可以通过点击 `modal` 关闭 `Dialog`，默认 `true` */
    closeOnClickModal?: boolean;
    /** 是否可以通过按下 `ESC` 关闭 `Dialog`，默认 `true` */
    closeOnPressEscape?: boolean;
    /** 是否显示关闭按钮，默认 `true` */
    showClose?: boolean;
    /** 关闭前的回调，会暂停 `Dialog` 的关闭. 回调函数内执行 `done` 参数方法的时候才是真正关闭对话框的时候 */
    beforeClose?: (done: DoneFn) => void;
    /** 为 `Dialog` 启用可拖拽功能，默认 `false` */
    draggable?: boolean;
    /** 是否让 `Dialog` 的 `header` 和 `footer` 部分居中排列，默认 `false` */
    center?: boolean;
    /** 是否水平垂直对齐对话框，默认 `false` */
    alignCenter?: boolean;
    /** 当关闭 `Dialog` 时，销毁其中的元素，默认 `false` */
    destroyOnClose?: boolean;
};
type Popconfirm = {
    /** 标题 */
    title?: string;
    /** 确定按钮文字 */
    confirmButtonText?: string;
    /** 取消按钮文字 */
    cancelButtonText?: string;
    /** 确定按钮类型，默认 `primary` */
    confirmButtonType?: ButtonType;
    /** 取消按钮类型，默认 `text` */
    cancelButtonType?: ButtonType;
    /** 自定义图标，默认 `QuestionFilled` */
    icon?: string | Component;
    /** `Icon` 颜色，默认 `#f90` */
    iconColor?: string;
    /** 是否隐藏 `Icon`，默认 `false` */
    hideIcon?: boolean;
    /** 关闭时的延迟，默认 `200` */
    hideAfter?: number;
    /** 是否将 `popover` 的下拉列表插入至 `body` 元素，默认 `true` */
    teleported?: boolean;
    /** 当 `popover` 组件长时间不触发且 `persistent` 属性设置为 `false` 时, `popover` 将会被删除，默认 `false` */
    persistent?: boolean;
    /** 弹层宽度，最小宽度 `150px`，默认 `150` */
    width?: string | number;
};
type BtnClickDialog = {
    options?: DialogOptions;
    index?: number;
};
type BtnClickButton = {
    btn?: ButtonProps;
    index?: number;
};
/** https://element-plus.org/zh-CN/component/button.html#button-attributes */
type ButtonProps = {
    /** 按钮文字 */
    label: string;
    /** 按钮尺寸 */
    size?: "large" | "default" | "small";
    /** 按钮类型 */
    type?: "primary" | "success" | "warning" | "danger" | "info";
    /** 是否为朴素按钮，默认 `false` */
    plain?: boolean;
    /** 是否为文字按钮，默认 `false` */
    text?: boolean;
    /** 是否显示文字按钮背景颜色，默认 `false` */
    bg?: boolean;
    /** 是否为链接按钮，默认 `false` */
    link?: boolean;
    /** 是否为圆角按钮，默认 `false` */
    round?: boolean;
    /** 是否为圆形按钮，默认 `false` */
    circle?: boolean;
    /** 确定按钮的 `Popconfirm` 气泡确认框相关配置 */
    popconfirm?: Popconfirm;
    /** 是否为加载中状态，默认 `false` */
    loading?: boolean;
    /** 自定义加载中状态图标组件 */
    loadingIcon?: string | Component;
    /** 按钮是否为禁用状态，默认 `false` */
    disabled?: boolean;
    /** 图标组件 */
    icon?: string | Component;
    /** 是否开启原生 `autofocus` 属性，默认 `false` */
    autofocus?: boolean;
    /** 原生 `type` 属性，默认 `button` */
    nativeType?: "button" | "submit" | "reset";
    /** 自动在两个中文字符之间插入空格 */
    autoInsertSpace?: boolean;
    /** 自定义按钮颜色, 并自动计算 `hover` 和 `active` 触发后的颜色 */
    color?: string;
    /** `dark` 模式, 意味着自动设置 `color` 为 `dark` 模式的颜色，默认 `false` */
    dark?: boolean;
    /** 自定义元素标签 */
    tag?: string | Component;
    /** 点击按钮后触发的回调 */
    btnClick?: ({ dialog, button }: {
        /** 当前 `Dialog` 信息 */
        dialog: BtnClickDialog;
        /** 当前 `button` 信息 */
        button: BtnClickButton;
    }) => void;
};
interface DialogOptions extends DialogProps {
    /** 内容区组件的 `props`，可通过 `defineProps` 接收 */
    props?: any;
    /** 是否隐藏 `Dialog` 按钮操作区的内容 */
    hideFooter?: boolean;
    /** 确定按钮的 `Popconfirm` 气泡确认框相关配置 */
    popconfirm?: Popconfirm;
    /** 点击确定按钮后是否开启 `loading` 加载动画 */
    sureBtnLoading?: boolean;
    /**
     * @description 自定义对话框标题的内容渲染器
     * @see {@link https://element-plus.org/zh-CN/component/dialog.html#%E8%87%AA%E5%AE%9A%E4%B9%89%E5%A4%B4%E9%83%A8}
     */
    headerRenderer?: ({ close, titleId, titleClass }: {
        close: Function;
        titleId: string;
        titleClass: string;
    }) => VNode | Component;
    /** 自定义内容渲染器 */
    contentRenderer?: ({ options, index }: {
        options: DialogOptions;
        index: number;
    }) => VNode | Component;
    /** 自定义按钮操作区的内容渲染器，会覆盖`footerButtons`以及默认的 `取消` 和 `确定` 按钮 */
    footerRenderer?: ({ options, index }: {
        options: DialogOptions;
        index: number;
    }) => VNode | Component;
    /** 自定义底部按钮操作 */
    footerButtons?: Array<ButtonProps>;
    /** `Dialog` 打开后的回调 */
    open?: ({ options, index }: {
        options: DialogOptions;
        index: number;
    }) => void;
    /** `Dialog` 关闭后的回调（只有点击右上角关闭按钮或空白页或按下了esc键关闭页面时才会触发） */
    close?: ({ options, index }: {
        options: DialogOptions;
        index: number;
    }) => void;
    /** `Dialog` 关闭后的回调。 `args` 返回的 `command` 值解析：`cancel` 点击取消按钮、`sure` 点击确定按钮、`close` 点击右上角关闭按钮或空白页或按下了esc键  */
    closeCallBack?: ({ options, index, args }: {
        options: DialogOptions;
        index: number;
        args: any;
    }) => void;
    /** 点击全屏按钮时的回调 */
    fullscreenCallBack?: ({ options, index }: {
        options: DialogOptions;
        index: number;
    }) => void;
    /** 输入焦点聚焦在 `Dialog` 内容时的回调 */
    openAutoFocus?: ({ options, index }: {
        options: DialogOptions;
        index: number;
    }) => void;
    /** 输入焦点从 `Dialog` 内容失焦时的回调 */
    closeAutoFocus?: ({ options, index }: {
        options: DialogOptions;
        index: number;
    }) => void;
    /** 点击底部取消按钮的回调，会暂停 `Dialog` 的关闭. 回调函数内执行 `done` 参数方法的时候才是真正关闭对话框的时候 */
    beforeCancel?: (done: Function, { options, index }: {
        options: DialogOptions;
        index: number;
    }) => void;
    /** 点击底部确定按钮的回调，会暂停 `Dialog` 的关闭. 回调函数内执行 `done` 参数方法的时候才是真正关闭对话框的时候 */
    beforeSure?: (done: Function, { options, index, closeLoading }: {
        options: DialogOptions;
        index: number;
        /** 关闭确定按钮的 `loading` 加载动画 */
        closeLoading: Function;
    }) => void;
}
export type { EventType, ArgsType, DialogProps, ButtonProps, DialogOptions };

// apps/web/src/components/ReIcon/index.ts
/** 本地图标组件 */
declare const IconifyIconOffline: import("vue").DefineComponent<import("vue").ExtractPropTypes<{
    icon: {
        default: any;
    };
}>, {}, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {}, string, import("vue").PublicProps, Readonly<import("vue").ExtractPropTypes<{
    icon: {
        default: any;
    };
}>> & Readonly<{}>, {
    icon: unknown;
}, {}, {
    IconifyIcon: import("vue").DefineComponent<import("@iconify/vue/dist/offline.js").IconProps, {}, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {}, string, import("vue").PublicProps, Readonly<import("@iconify/vue/dist/offline.js").IconProps> & Readonly<{}>, {}, {}, {}, {}, string, import("vue").ComponentProvideOptions, false, {}, any>;
}, {}, string, import("vue").ComponentProvideOptions, true, {}, any>;
/** 在线图标组件 */
declare const IconifyIconOnline: import("vue").DefineComponent<import("vue").ExtractPropTypes<{
    icon: {
        type: StringConstructor;
        default: string;
    };
}>, {}, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {}, string, import("vue").PublicProps, Readonly<import("vue").ExtractPropTypes<{
    icon: {
        type: StringConstructor;
        default: string;
    };
}>> & Readonly<{}>, {
    icon: string;
}, {}, {
    IconifyIcon: import("vue").DefineComponent<import("@iconify/vue/dist/iconify.js").IconProps, {}, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {}, string, import("vue").PublicProps, Readonly<import("@iconify/vue/dist/iconify.js").IconProps> & Readonly<{}>, {}, {}, {}, {}, string, import("vue").ComponentProvideOptions, false, {}, any>;
}, {}, string, import("vue").ComponentProvideOptions, true, {}, any>;
/** `iconfont`组件 */
declare const FontIcon: import("vue").DefineComponent<import("vue").ExtractPropTypes<{
    icon: {
        type: StringConstructor;
        default: string;
    };
}>, {}, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {}, string, import("vue").PublicProps, Readonly<import("vue").ExtractPropTypes<{
    icon: {
        type: StringConstructor;
        default: string;
    };
}>> & Readonly<{}>, {
    icon: string;
}, {}, {}, {}, string, import("vue").ComponentProvideOptions, true, {}, any>;
export { IconifyIconOffline, IconifyIconOnline, FontIcon };

// apps/web/src/components/ReIcon/src/hooks.ts
import type { iconType } from "./types";
import { type Component } from "vue";
/**
 * 支持 `iconfont`、自定义 `svg` 以及 `iconify` 中所有的图标
 * @see 点击查看文档图标篇 {@link https://pure-admin.cn/pages/icon/}
 * @param icon 必传 图标
 * @param attrs 可选 iconType 属性
 * @returns Component
 */
export declare function useRenderIcon(icon: any, attrs?: iconType): Component;

// apps/web/src/components/ReIcon/src/iconfont.ts
declare const _default: import("vue").DefineComponent<import("vue").ExtractPropTypes<{
    icon: {
        type: StringConstructor;
        default: string;
    };
}>, {}, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {}, string, import("vue").PublicProps, Readonly<import("vue").ExtractPropTypes<{
    icon: {
        type: StringConstructor;
        default: string;
    };
}>> & Readonly<{}>, {
    icon: string;
}, {}, {}, {}, string, import("vue").ComponentProvideOptions, true, {}, any>;
export default _default;

// apps/web/src/components/ReIcon/src/iconifyIconOffline.ts
declare const _default: import("vue").DefineComponent<import("vue").ExtractPropTypes<{
    icon: {
        default: any;
    };
}>, {}, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {}, string, import("vue").PublicProps, Readonly<import("vue").ExtractPropTypes<{
    icon: {
        default: any;
    };
}>> & Readonly<{}>, {
    icon: unknown;
}, {}, {
    IconifyIcon: import("vue").DefineComponent<import("@iconify/vue/dist/offline.js").IconProps, {}, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {}, string, import("vue").PublicProps, Readonly<import("@iconify/vue/dist/offline.js").IconProps> & Readonly<{}>, {}, {}, {}, {}, string, import("vue").ComponentProvideOptions, false, {}, any>;
}, {}, string, import("vue").ComponentProvideOptions, true, {}, any>;
export default _default;

// apps/web/src/components/ReIcon/src/iconifyIconOnline.ts
declare const _default: import("vue").DefineComponent<import("vue").ExtractPropTypes<{
    icon: {
        type: StringConstructor;
        default: string;
    };
}>, {}, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {}, string, import("vue").PublicProps, Readonly<import("vue").ExtractPropTypes<{
    icon: {
        type: StringConstructor;
        default: string;
    };
}>> & Readonly<{}>, {
    icon: string;
}, {}, {
    IconifyIcon: import("vue").DefineComponent<import("@iconify/vue/dist/iconify.js").IconProps, {}, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {}, string, import("vue").PublicProps, Readonly<import("@iconify/vue/dist/iconify.js").IconProps> & Readonly<{}>, {}, {}, {}, {}, string, import("vue").ComponentProvideOptions, false, {}, any>;
}, {}, string, import("vue").ComponentProvideOptions, true, {}, any>;
export default _default;

// apps/web/src/components/ReIcon/src/types.ts
export interface iconType {
    inline?: boolean;
    width?: string | number;
    height?: string | number;
    horizontalFlip?: boolean;
    verticalFlip?: boolean;
    flip?: string;
    rotate?: number | string;
    color?: string;
    horizontalAlign?: boolean;
    verticalAlign?: boolean;
    align?: string;
    onLoad?: Function;
    includes?: Function;
    fill?: string;
    style?: object;
}

// apps/web/src/components/RePerms/index.ts
declare const Perms: import("vue").DefineComponent<import("vue").ExtractPropTypes<{
    value: {
        type: any;
        default: any[];
    };
}>, () => JSX.Element, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {}, string, import("vue").PublicProps, Readonly<import("vue").ExtractPropTypes<{
    value: {
        type: any;
        default: any[];
    };
}>> & Readonly<{}>, {
    value: any;
}, {}, {}, {}, string, import("vue").ComponentProvideOptions, true, {}, any>;
export { Perms };

// apps/web/src/components/RePerms/src/perms.tsx
declare const _default: import("vue").DefineComponent<import("vue").ExtractPropTypes<{
    value: {
        type: any;
        default: any[];
    };
}>, () => JSX.Element, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {}, string, import("vue").PublicProps, Readonly<import("vue").ExtractPropTypes<{
    value: {
        type: any;
        default: any[];
    };
}>> & Readonly<{}>, {
    value: any;
}, {}, {}, {}, string, import("vue").ComponentProvideOptions, true, {}, any>;
export default _default;

// apps/web/src/components/RePureTableBar/index.ts
/** 配合 `@pureadmin/table` 实现快速便捷的表格操作 https://github.com/pure-admin/pure-admin-table */
export declare const PureTableBar: import("@pureadmin/utils").SFCWithInstall<import("vue").DefineComponent<import("vue").ExtractPropTypes<{
    title: {
        type: StringConstructor;
        default: string;
    };
    tableRef: {
        type: import("vue").PropType<any>;
    };
    columns: {
        type: import("vue").PropType<TableColumnList>;
        default: () => any[];
    };
    isExpandAll: {
        type: BooleanConstructor;
        default: boolean;
    };
    tableKey: {
        type: import("vue").PropType<string | number>;
        default: string;
    };
}>, () => JSX.Element, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, ("refresh" | "fullscreen")[], "refresh" | "fullscreen", import("vue").PublicProps, Readonly<import("vue").ExtractPropTypes<{
    title: {
        type: StringConstructor;
        default: string;
    };
    tableRef: {
        type: import("vue").PropType<any>;
    };
    columns: {
        type: import("vue").PropType<TableColumnList>;
        default: () => any[];
    };
    isExpandAll: {
        type: BooleanConstructor;
        default: boolean;
    };
    tableKey: {
        type: import("vue").PropType<string | number>;
        default: string;
    };
}>> & Readonly<{
    onRefresh?: (...args: any[]) => any;
    onFullscreen?: (...args: any[]) => any;
}>, {
    title: string;
    columns: TableColumnList;
    tableKey: string | number;
    isExpandAll: boolean;
}, {}, {}, {}, string, import("vue").ComponentProvideOptions, true, {}, any>> & Record<string, any>;

// apps/web/src/components/RePureTableBar/src/bar.tsx
import { type PropType } from "vue";
declare const _default: import("vue").DefineComponent<import("vue").ExtractPropTypes<{
    /** 头部最左边的标题 */
    title: {
        type: StringConstructor;
        default: string;
    };
    /** 对于树形表格，如果想启用展开和折叠功能，传入当前表格的ref即可 */
    tableRef: {
        type: PropType<any>;
    };
    /** 需要展示的列 */
    columns: {
        type: PropType<TableColumnList>;
        default: () => any[];
    };
    isExpandAll: {
        type: BooleanConstructor;
        default: boolean;
    };
    tableKey: {
        type: PropType<string | number>;
        default: string;
    };
}>, () => JSX.Element, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, ("refresh" | "fullscreen")[], "refresh" | "fullscreen", import("vue").PublicProps, Readonly<import("vue").ExtractPropTypes<{
    /** 头部最左边的标题 */
    title: {
        type: StringConstructor;
        default: string;
    };
    /** 对于树形表格，如果想启用展开和折叠功能，传入当前表格的ref即可 */
    tableRef: {
        type: PropType<any>;
    };
    /** 需要展示的列 */
    columns: {
        type: PropType<TableColumnList>;
        default: () => any[];
    };
    isExpandAll: {
        type: BooleanConstructor;
        default: boolean;
    };
    tableKey: {
        type: PropType<string | number>;
        default: string;
    };
}>> & Readonly<{
    onRefresh?: (...args: any[]) => any;
    onFullscreen?: (...args: any[]) => any;
}>, {
    title: string;
    columns: TableColumnList;
    tableKey: string | number;
    isExpandAll: boolean;
}, {}, {}, {}, string, import("vue").ComponentProvideOptions, true, {}, any>;
export default _default;

// apps/web/src/components/ReSegmented/index.ts
/** 分段控制器组件 */
export declare const ReSegmented: import("@pureadmin/utils").SFCWithInstall<import("vue").DefineComponent<import("vue").ExtractPropTypes<{
    options: {
        type: {
            (arrayLength: number): import(".").OptionsType[];
            (...items: import(".").OptionsType[]): import(".").OptionsType[];
            new (arrayLength: number): import(".").OptionsType[];
            new (...items: import(".").OptionsType[]): import(".").OptionsType[];
            isArray(arg: any): arg is any[];
            readonly prototype: any[];
            from<T>(arrayLike: ArrayLike<T>): T[];
            from<T, U>(arrayLike: ArrayLike<T>, mapfn: (v: T, k: number) => U, thisArg?: any): U[];
            from<T>(iterable: Iterable<T> | ArrayLike<T>): T[];
            from<T, U>(iterable: Iterable<T> | ArrayLike<T>, mapfn: (v: T, k: number) => U, thisArg?: any): U[];
            of<T>(...items: T[]): T[];
            readonly [Symbol.species]: ArrayConstructor;
        };
        default: () => any[];
    };
    modelValue: {
        type: any;
        require: boolean;
        default: string;
    };
    block: {
        type: BooleanConstructor;
        default: boolean;
    };
    size: {
        type: import("vue").PropType<"small" | "default" | "large">;
    };
    disabled: {
        type: BooleanConstructor;
        default: boolean;
    };
    resize: {
        type: BooleanConstructor;
        default: boolean;
    };
}>, () => JSX.Element, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, ("change" | "update:modelValue")[], "change" | "update:modelValue", import("vue").PublicProps, Readonly<import("vue").ExtractPropTypes<{
    options: {
        type: {
            (arrayLength: number): import(".").OptionsType[];
            (...items: import(".").OptionsType[]): import(".").OptionsType[];
            new (arrayLength: number): import(".").OptionsType[];
            new (...items: import(".").OptionsType[]): import(".").OptionsType[];
            isArray(arg: any): arg is any[];
            readonly prototype: any[];
            from<T>(arrayLike: ArrayLike<T>): T[];
            from<T, U>(arrayLike: ArrayLike<T>, mapfn: (v: T, k: number) => U, thisArg?: any): U[];
            from<T>(iterable: Iterable<T> | ArrayLike<T>): T[];
            from<T, U>(iterable: Iterable<T> | ArrayLike<T>, mapfn: (v: T, k: number) => U, thisArg?: any): U[];
            of<T>(...items: T[]): T[];
            readonly [Symbol.species]: ArrayConstructor;
        };
        default: () => any[];
    };
    modelValue: {
        type: any;
        require: boolean;
        default: string;
    };
    block: {
        type: BooleanConstructor;
        default: boolean;
    };
    size: {
        type: import("vue").PropType<"small" | "default" | "large">;
    };
    disabled: {
        type: BooleanConstructor;
        default: boolean;
    };
    resize: {
        type: BooleanConstructor;
        default: boolean;
    };
}>> & Readonly<{
    onChange?: (...args: any[]) => any;
    "onUpdate:modelValue"?: (...args: any[]) => any;
}>, {
    options: import(".").OptionsType[];
    disabled: boolean;
    modelValue: any;
    resize: boolean;
    block: boolean;
}, {}, {}, {}, string, import("vue").ComponentProvideOptions, true, {}, any>> & Record<string, any>;
export default ReSegmented;
export type { OptionsType } from "./src/type";

// apps/web/src/components/ReSegmented/src/index.tsx
import "./index.css";
import type { OptionsType } from "./type";
import { type PropType } from "vue";
declare const _default: import("vue").DefineComponent<import("vue").ExtractPropTypes<{
    options: {
        type: {
            (arrayLength: number): OptionsType[];
            (...items: OptionsType[]): OptionsType[];
            new (arrayLength: number): OptionsType[];
            new (...items: OptionsType[]): OptionsType[];
            isArray(arg: any): arg is any[];
            readonly prototype: any[];
            from<T>(arrayLike: ArrayLike<T>): T[];
            from<T, U>(arrayLike: ArrayLike<T>, mapfn: (v: T, k: number) => U, thisArg?: any): U[];
            from<T>(iterable: Iterable<T> | ArrayLike<T>): T[];
            from<T, U>(iterable: Iterable<T> | ArrayLike<T>, mapfn: (v: T, k: number) => U, thisArg?: any): U[];
            of<T>(...items: T[]): T[];
            readonly [Symbol.species]: ArrayConstructor;
        };
        default: () => any[];
    };
    /** 默认选中，按照第一个索引为 `0` 的模式，可选（`modelValue`只有传`number`类型时才为响应式） */
    modelValue: {
        type: any;
        require: boolean;
        default: string;
    };
    /** 将宽度调整为父元素宽度	 */
    block: {
        type: BooleanConstructor;
        default: boolean;
    };
    /** 控件尺寸 */
    size: {
        type: PropType<"small" | "default" | "large">;
    };
    /** 是否全局禁用，默认 `false` */
    disabled: {
        type: BooleanConstructor;
        default: boolean;
    };
    /** 当内容发生变化时，设置 `resize` 可使其自适应容器位置 */
    resize: {
        type: BooleanConstructor;
        default: boolean;
    };
}>, () => JSX.Element, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, ("change" | "update:modelValue")[], "change" | "update:modelValue", import("vue").PublicProps, Readonly<import("vue").ExtractPropTypes<{
    options: {
        type: {
            (arrayLength: number): OptionsType[];
            (...items: OptionsType[]): OptionsType[];
            new (arrayLength: number): OptionsType[];
            new (...items: OptionsType[]): OptionsType[];
            isArray(arg: any): arg is any[];
            readonly prototype: any[];
            from<T>(arrayLike: ArrayLike<T>): T[];
            from<T, U>(arrayLike: ArrayLike<T>, mapfn: (v: T, k: number) => U, thisArg?: any): U[];
            from<T>(iterable: Iterable<T> | ArrayLike<T>): T[];
            from<T, U>(iterable: Iterable<T> | ArrayLike<T>, mapfn: (v: T, k: number) => U, thisArg?: any): U[];
            of<T>(...items: T[]): T[];
            readonly [Symbol.species]: ArrayConstructor;
        };
        default: () => any[];
    };
    /** 默认选中，按照第一个索引为 `0` 的模式，可选（`modelValue`只有传`number`类型时才为响应式） */
    modelValue: {
        type: any;
        require: boolean;
        default: string;
    };
    /** 将宽度调整为父元素宽度	 */
    block: {
        type: BooleanConstructor;
        default: boolean;
    };
    /** 控件尺寸 */
    size: {
        type: PropType<"small" | "default" | "large">;
    };
    /** 是否全局禁用，默认 `false` */
    disabled: {
        type: BooleanConstructor;
        default: boolean;
    };
    /** 当内容发生变化时，设置 `resize` 可使其自适应容器位置 */
    resize: {
        type: BooleanConstructor;
        default: boolean;
    };
}>> & Readonly<{
    onChange?: (...args: any[]) => any;
    "onUpdate:modelValue"?: (...args: any[]) => any;
}>, {
    options: OptionsType[];
    disabled: boolean;
    modelValue: any;
    resize: boolean;
    block: boolean;
}, {}, {}, {}, string, import("vue").ComponentProvideOptions, true, {}, any>;
export default _default;

// apps/web/src/components/ReSegmented/src/type.ts
import type { VNode, Component } from "vue";
import type { iconType } from "@/components/ReIcon/src/types.ts";
export interface OptionsType {
    /** 文字 */
    label?: string | (() => VNode | Component);
    /**
     * @description 图标，采用平台内置的 `useRenderIcon` 函数渲染
     * @see {@link 用法参考 https://pure-admin.cn/pages/icon/#%E9%80%9A%E7%94%A8%E5%9B%BE%E6%A0%87-userendericon-hooks }
     */
    icon?: string | Component;
    /** 图标属性、样式配置 */
    iconAttrs?: iconType;
    /** 值 */
    value?: any;
    /** 是否禁用 */
    disabled?: boolean;
    /** `tooltip` 提示 */
    tip?: string;
}

// apps/web/src/components/ReText/index.ts
/** 支持`Tooltip`提示的文本省略组件 */
export declare const ReText: import("@pureadmin/utils").SFCWithInstall<import("vue").DefineComponent<Record<string, unknown>, Record<string, unknown>, unknown>> & Record<string, any>;
export default ReText;

// apps/web/src/components/acceptance/acceptanceApi.ts
export interface AcceptanceAttachment {
    id: string;
    originalName: string;
    mime: string;
    size: number;
    downloadUrl: string;
}
export interface AcceptanceQueueItem {
    taskId: string;
    taskNo: string;
    title: string;
    ownerId: string;
    ownerName: string;
    category: string;
    workTypeCode: string;
    submittedAt: string | null;
    evidenceText: string;
    evidenceVersion: number;
    attachments: AcceptanceAttachment[];
    isSelfReview: boolean;
    sampled: boolean;
    dueAt: string;
}
export declare function getQueue(params: {
    page?: number;
    pageSize?: number;
    status?: string;
}): Promise<{
    items: AcceptanceQueueItem[];
    page: number;
    pageSize: number;
    total: number;
}>;
export declare function batchPass(taskIds: string[]): Promise<{
    accepted: number;
    excludedSelf: number;
    excludedSelfTaskIds: string[];
}>;
export declare function passTask(taskId: string): Promise<unknown>;
export declare function rejectTask(taskId: string, reason: string): Promise<unknown>;
export declare function getEvidence(taskId: string): Promise<{
    text: string;
    version: number;
    attachments: AcceptanceAttachment[];
}>;
export declare function downloadAttachment(attachmentId: string): void;

// apps/web/src/components/base/index.ts
export { default as BaseButton } from './BaseButton.vue';
export { default as BaseTag } from './BaseTag.vue';
export { default as BaseCard } from './BaseCard.vue';
export { default as BaseStatCard } from './BaseStatCard.vue';
export { default as BaseEmpty } from './BaseEmpty.vue';
export { default as BaseLoading } from './BaseLoading.vue';
export { default as BaseError } from './BaseError.vue';
export { default as BaseModal } from './BaseModal.vue';
export { default as BaseToast } from './BaseToast.vue';
export { default as BaseSkeleton } from './BaseSkeleton.vue';
export { default as PageHeader } from './PageHeader.vue';

// apps/web/src/composables/usePermission.ts
export declare function usePermission(): {
    hasPermission: (code: string) => boolean;
    permissions: import("vue").ComputedRef<string[]>;
};

// apps/web/src/config/index.ts
import type { App } from "vue";
declare const setConfig: (cfg?: unknown) => void;
declare const getConfig: (key?: string) => PlatformConfigs;
/** 获取项目动态全局配置 */
export declare const getPlatformConfig: (app: App) => Promise<undefined>;
/** 本地响应式存储的命名空间 */
declare const responsiveStorageNameSpace: () => string;
export { getConfig, setConfig, responsiveStorageNameSpace };

// apps/web/src/config/menu.ts
export interface MenuItem {
    key: string;
    label: string;
    icon?: string;
    path: string;
    permission?: string;
    children?: MenuItem[];
    hidden?: boolean;
}
export declare const menuItems: MenuItem[];

// apps/web/src/directives/auth/index.ts
import type { Directive } from "vue";
export declare const auth: Directive;

// apps/web/src/directives/copy/index.ts
import type { Directive } from "vue";
export interface CopyEl extends HTMLElement {
    copyValue: string;
}
/** 文本复制指令（默认双击复制） */
export declare const copy: Directive;

// apps/web/src/directives/index.ts
export * from "./auth";
export * from "./copy";
export * from "./longpress";
export * from "./optimize";
export * from "./perms";
export * from "./ripple";

// apps/web/src/directives/longpress/index.ts
import type { Directive } from "vue";
export declare const longpress: Directive;

// apps/web/src/directives/optimize/index.ts
import type { Directive } from "vue";
export interface OptimizeOptions {
    /** 事件名 */
    event: string;
    /** 事件触发的方法 */
    fn: (...params: any) => any;
    /** 是否立即执行 */
    immediate?: boolean;
    /** 防抖或节流的延迟时间（防抖默认：`200`毫秒、节流默认：`1000`毫秒） */
    timeout?: number;
    /** 传递的参数 */
    params?: any;
}
/** 防抖（v-optimize或v-optimize:debounce）、节流（v-optimize:throttle）指令 */
export declare const optimize: Directive;

// apps/web/src/directives/perms/index.ts
import type { Directive } from "vue";
export declare const perms: Directive;

// apps/web/src/directives/ripple/index.ts
import "./index.scss";
import type { Directive, DirectiveBinding } from "vue";
export interface RippleOptions {
    /** 自定义`ripple`颜色，支持`tailwindcss` */
    class?: string;
    /** 是否从中心扩散 */
    center?: boolean;
    circle?: boolean;
}
export interface RippleDirectiveBinding extends Omit<DirectiveBinding, "modifiers" | "value"> {
    value?: boolean | {
        class: string;
    };
    modifiers: {
        center?: boolean;
        circle?: boolean;
    };
}
export declare const Ripple: Directive;

// apps/web/src/layout/components/lay-notice/data.ts
export interface ListItem {
    avatar: string;
    title: string;
    datetime: string;
    type: string;
    description: string;
    status?: "primary" | "success" | "warning" | "info" | "danger";
    extra?: string;
}
export interface TabItem {
    key: string;
    name: string;
    list: ListItem[];
    emptyText: string;
}
export declare const noticesData: TabItem[];

// apps/web/src/layout/components/lay-search/types.ts
interface optionsItem {
    path: string;
    type: "history" | "collect";
    meta: {
        icon?: string;
        title?: string;
    };
}
interface dragItem {
    oldIndex: number;
    newIndex: number;
}
interface Props {
    value: string;
    options: Array<optionsItem>;
}
export type { optionsItem, dragItem, Props };

// apps/web/src/layout/hooks/useBoolean.ts
export declare function useBoolean(initValue?: boolean): {
    bool: import("vue").Ref<boolean, boolean>;
    setBool: (value: boolean) => void;
    setTrue: () => void;
    setFalse: () => void;
    toggle: () => void;
};

// apps/web/src/layout/hooks/useDataThemeChange.ts
import type { themeColorsType } from "../types";
export declare function useDataThemeChange(): {
    body: HTMLElement;
    dataTheme: import("vue").Ref<boolean, boolean>;
    overallStyle: import("vue").Ref<string, string>;
    layoutTheme: import("vue").ComputedRef<{
        layout?: string;
        theme?: string;
        darkMode?: boolean;
        sidebarStatus?: boolean;
        epThemeColor?: string;
        themeColor?: string;
        overallStyle?: string;
    }>;
    themeColors: import("vue").Ref<{
        color: string;
        themeColor: string;
    }[], themeColorsType[] | {
        color: string;
        themeColor: string;
    }[]>;
    onReset: () => void;
    toggleClass: (flag: boolean, clsName: string, target?: HTMLElement) => void;
    dataThemeChange: (overall?: string) => void;
    setEpThemeColor: (color: string) => void;
    setLayoutThemeColor: (theme?: string, isClick?: boolean) => void;
};

// apps/web/src/layout/hooks/useLayout.ts
export declare function useLayout(): {
    layout: import("vue").ComputedRef<string>;
    layoutTheme: import("vue").ComputedRef<{
        layout?: string;
        theme?: string;
        darkMode?: boolean;
        sidebarStatus?: boolean;
        epThemeColor?: string;
        themeColor?: string;
        overallStyle?: string;
    }>;
    initStorage: () => void;
};

// apps/web/src/layout/hooks/useMultiFrame.ts
export declare const useMultiFrame: () => {
    setMap: (path: any, Comp: any) => void;
    getMap: (path?: any) => any;
    delMap: (path: any) => void;
    MAP: Map<any, any>;
};

// apps/web/src/layout/hooks/useNav.ts
import type { routeMetaType } from "../types";
import { type CSSProperties } from "vue";
export declare function useNav(): {
    route: import("vue-router").RouteLocationNormalizedLoadedGeneric;
    title: import("vue").ComputedRef<string>;
    device: import("vue").ComputedRef<string>;
    layout: import("vue").ComputedRef<string>;
    logout: () => void;
    routers: readonly import("vue-router").RouteRecordRaw[];
    $storage: ResponsiveStorage;
    isFullscreen: import("vue").ShallowRef<boolean>;
    Fullscreen: import("vue").FunctionalComponent<import("vue").SVGAttributes, {}, any, {}>;
    ExitFullscreen: import("vue").FunctionalComponent<import("vue").SVGAttributes, {}, any, {}>;
    toggle: () => Promise<void>;
    backTopMenu: () => void;
    onPanel: () => void;
    getDivStyle: import("vue").ComputedRef<CSSProperties>;
    changeTitle: (meta: routeMetaType) => void;
    toggleSideBar: () => void;
    menuSelect: (indexPath: string) => void;
    handleResize: (menuRef: any) => void;
    resolvePath: (route: any) => any;
    getLogo: () => string;
    isCollapse: import("vue").ComputedRef<boolean>;
    pureApp: import("pinia").Store<"pure-app", import("../../store/types").appType, {
        getSidebarStatus(state: {
            sidebar: {
                opened: boolean;
                withoutAnimation: boolean;
                isClickCollapse: boolean;
            };
            layout: string;
            device: string;
            viewportSize: {
                width: number;
                height: number;
            };
        } & import("pinia").PiniaCustomStateProperties<import("../../store/types").appType>): boolean;
        getDevice(state: {
            sidebar: {
                opened: boolean;
                withoutAnimation: boolean;
                isClickCollapse: boolean;
            };
            layout: string;
            device: string;
            viewportSize: {
                width: number;
                height: number;
            };
        } & import("pinia").PiniaCustomStateProperties<import("../../store/types").appType>): string;
        getViewportWidth(state: {
            sidebar: {
                opened: boolean;
                withoutAnimation: boolean;
                isClickCollapse: boolean;
            };
            layout: string;
            device: string;
            viewportSize: {
                width: number;
                height: number;
            };
        } & import("pinia").PiniaCustomStateProperties<import("../../store/types").appType>): number;
        getViewportHeight(state: {
            sidebar: {
                opened: boolean;
                withoutAnimation: boolean;
                isClickCollapse: boolean;
            };
            layout: string;
            device: string;
            viewportSize: {
                width: number;
                height: number;
            };
        } & import("pinia").PiniaCustomStateProperties<import("../../store/types").appType>): number;
    }, {
        TOGGLE_SIDEBAR(opened?: boolean, resize?: string): void;
        toggleSideBar(opened?: boolean, resize?: string): Promise<void>;
        toggleDevice(device: string): void;
        setLayout(layout: any): void;
        setViewportSize(size: any): void;
    }>;
    username: import("vue").ComputedRef<string>;
    userAvatar: import("vue").ComputedRef<string>;
    avatarsStyle: import("vue").ComputedRef<"" | {
        marginRight: string;
    }>;
    tooltipEffect: Effect;
};

// apps/web/src/layout/hooks/useTag.ts
import { type CSSProperties } from "vue";
import type { tagsViewsType } from "../types";
export declare function useTags(): {
    Close: import("vue").FunctionalComponent<import("vue").SVGAttributes, {}, any, {}>;
    route: import("vue-router").RouteLocationNormalizedLoadedGeneric;
    router: import("vue-router").Router;
    visible: import("vue").Ref<boolean, boolean>;
    showTags: import("vue").Ref<boolean, boolean> | import("vue").Ref<string, string>;
    instance: import("vue").ComponentInternalInstance;
    multiTags: any;
    showModel: import("vue").Ref<string, string>;
    tagsViews: import("vue").Reactive<tagsViewsType[]>;
    buttonTop: import("vue").Ref<number, number>;
    buttonLeft: import("vue").Ref<number, number>;
    translateX: import("vue").Ref<number, number>;
    isFixedTag: import("vue").ComputedRef<(item: any) => boolean>;
    pureSetting: import("pinia").Store<"pure-setting", import("../../store/types").setType, {
        getTitle(state: {
            title: string;
            fixedHeader: boolean;
            hiddenSideBar: boolean;
        } & import("pinia").PiniaCustomStateProperties<import("../../store/types").setType>): string;
        getFixedHeader(state: {
            title: string;
            fixedHeader: boolean;
            hiddenSideBar: boolean;
        } & import("pinia").PiniaCustomStateProperties<import("../../store/types").setType>): boolean;
        getHiddenSideBar(state: {
            title: string;
            fixedHeader: boolean;
            hiddenSideBar: boolean;
        } & import("pinia").PiniaCustomStateProperties<import("../../store/types").setType>): boolean;
    }, {
        CHANGE_SETTING({ key, value }: {
            key: any;
            value: any;
        }): void;
        changeSetting(data: any): void;
    }>;
    activeIndex: import("vue").Ref<number, number>;
    getTabStyle: import("vue").ComputedRef<CSSProperties>;
    isScrolling: import("vue").Ref<boolean, boolean>;
    iconIsActive: import("vue").ComputedRef<(item: any, index: any) => any>;
    linkIsActive: import("vue").ComputedRef<(item: any) => any>;
    currentSelect: import("vue").Ref<{}, {}>;
    scheduleIsActive: import("vue").ComputedRef<(item: any) => any>;
    getContextMenuStyle: import("vue").ComputedRef<CSSProperties>;
    closeMenu: () => void;
    onMounted: (hook: any, target?: import("vue").ComponentInternalInstance | null) => void;
    onMouseenter: (index: any) => void;
    onMouseleave: (index: any) => void;
    onContentFullScreen: () => void;
};

// apps/web/src/layout/types.ts
import type { FunctionalComponent } from "vue";
export declare const routerArrays: Array<RouteConfigs>;
export type routeMetaType = {
    title?: string;
    icon?: string | FunctionalComponent;
    showLink?: boolean;
    savedPosition?: boolean;
    auths?: Array<string>;
};
export type RouteConfigs = {
    path?: string;
    query?: object;
    params?: object;
    meta?: routeMetaType;
    children?: RouteConfigs[];
    name?: string;
};
export type multiTagsType = {
    tags: Array<RouteConfigs>;
};
export type tagsViewsType = {
    icon: string | FunctionalComponent;
    text: string;
    divided: boolean;
    disabled: boolean;
    show: boolean;
};
export interface setType {
    sidebar: {
        opened: boolean;
        withoutAnimation: boolean;
        isClickCollapse: boolean;
    };
    device: string;
    fixedHeader: boolean;
    classes: {
        hideSidebar: boolean;
        openSidebar: boolean;
        withoutAnimation: boolean;
        mobile: boolean;
    };
    hideTabs: boolean;
}
export type menuType = {
    id?: number;
    name?: string;
    path?: string;
    noShowingChildren?: boolean;
    children?: menuType[];
    value: unknown;
    meta?: {
        icon?: string;
        title?: string;
        rank?: number;
        showParent?: boolean;
        extraIcon?: string;
    };
    showTooltip?: boolean;
    parentId?: number;
    pathList?: number[];
    redirect?: string;
};
export type themeColorsType = {
    color: string;
    themeColor: string;
};
export interface scrollbarDomType extends HTMLElement {
    wrap?: {
        offsetWidth: number;
    };
}

// apps/web/src/main.ts
import "./style/reset.scss";
import "./style/index.scss";
import "./style/tailwind.css";
import "element-plus/dist/index.css";
import "./assets/iconfont/iconfont.js";
import "./assets/iconfont/iconfont.css";
import "tippy.js/dist/tippy.css";
import "tippy.js/themes/light.css";
import "./styles/tokens.css";
import "./styles/themes.css";
import "./styles/legacy-base.css";

// apps/web/src/plugins/echarts.ts
import type { App } from "vue";
import * as echarts from "echarts/core";
/**
 * @description 按需引入echarts，具体看 https://echarts.apache.org/handbook/zh/basics/import/#%E5%9C%A8-typescript-%E4%B8%AD%E6%8C%89%E9%9C%80%E5%BC%95%E5%85%A5
 * @see 温馨提示：必须将 `$echarts` 添加到全局 `globalProperties` ，具体看 https://pure-admin-utils.netlify.app/hooks/useECharts/useECharts#%E4%BD%BF%E7%94%A8%E5%89%8D%E6%8F%90
 */
export declare function useEcharts(app: App): void;
export default echarts;

// apps/web/src/plugins/elementPlus.ts
import type { App } from "vue";
/** 按需引入`element-plus` */
export declare function useElementPlus(app: App): void;

// apps/web/src/router/index.ts
import { type Router, type RouteRecordRaw, type RouteComponent } from "vue-router";
/** 导出处理后的静态路由（三级及以上的路由全部拍成二级） */
export declare const constantRoutes: Array<RouteRecordRaw>;
/** 用于渲染菜单，保持原始层级 */
export declare const constantMenus: Array<RouteComponent>;
/** 不参与菜单的路由 */
export declare const remainingPaths: any[];
/** 创建路由实例 */
export declare const router: Router;
/** 重置已加载页面记录 */
export declare function resetLoadedPaths(): void;
/** 重置路由 */
export declare function resetRouter(): void;
export default router;

// apps/web/src/router/modules/error.ts
declare const _default: {
    path: string;
    redirect: string;
    meta: {
        icon: string;
        showLink: false;
        title: string;
        rank: number;
    };
    children: {
        path: string;
        name: string;
        component: () => Promise<typeof import("*.vue")>;
        meta: {
            title: string;
        };
    }[];
};
export default _default;

// apps/web/src/router/modules/rdw.ts
import type { RouteRecordRaw } from "vue-router";
declare const rdwRoutes: RouteRecordRaw;
export default rdwRoutes;

// apps/web/src/router/modules/remaining.ts
declare const _default: ({
    path: string;
    name: string;
    component: () => Promise<typeof import("*.vue")>;
    meta: {
        title: string;
        showLink: false;
    };
    children?: undefined;
} | {
    path: string;
    component: () => Promise<typeof import("*.vue")>;
    meta: {
        title: string;
        showLink: false;
    };
    children: {
        path: string;
        name: string;
        component: () => Promise<typeof import("*.vue")>;
    }[];
    name?: undefined;
})[];
export default _default;

// apps/web/src/router/utils.ts
import { type RouterHistory, type RouteRecordRaw, type RouteComponent } from "vue-router";
import { type menuType } from "@/layout/types";
/** 按照路由中meta下的rank等级升序来排序路由 */
declare function ascending(arr: any[]): any[];
/** 过滤meta中showLink为false的菜单 */
declare function filterTree(data: RouteComponent[]): any;
/** 判断两个数组彼此是否存在相同值 */
declare function isOneOfArray(a: Array<string>, b: Array<string>): boolean;
/** 从localStorage里取出当前登录用户的角色roles，过滤无权限的菜单 */
declare function filterNoPermissionTree(data: RouteComponent[]): any;
/** 通过指定 `key` 获取父级路径集合，默认 `key` 为 `path` */
declare function getParentPaths(value: string, routes: RouteRecordRaw[], key?: string): string[];
/** 查找对应 `path` 的路由信息 */
declare function findRouteByPath(path: string, routes: RouteRecordRaw[]): any;
/** 动态路由注册完成后，再添加全屏404（页面不存在）页面，避免刷新动态路由页面时误跳转到404页面 */
declare function addPathMatch(): void;
/** 初始化路由（`new Promise` 写法防止在异步请求中造成无限循环）*/
declare function initRouter(): Promise<unknown>;
/**
 * 将多级嵌套路由处理成一维数组
 * @param routesList 传入路由
 * @returns 返回处理后的一维路由
 */
declare function formatFlatteningRoutes(routesList: RouteRecordRaw[]): any;
/**
 * 一维数组处理成多级嵌套数组（三级及以上的路由全部拍成二级，keep-alive 只支持到二级缓存）
 * https://github.com/pure-admin/vue-pure-admin/issues/67
 * @param routesList 处理后的一维路由菜单数组
 * @returns 返回将一维数组重新处理成规定路由的格式
 */
declare function formatTwoStageRoutes(routesList: RouteRecordRaw[]): RouteRecordRaw[];
/** 处理缓存路由（添加、删除、刷新） */
declare function handleAliveRoute({ name }: ToRouteType, mode?: string): void;
/** 过滤后端传来的动态路由 重新生成规范路由 */
declare function addAsyncRoutes(arrRoutes: Array<RouteRecordRaw>): RouteRecordRaw[];
/** 获取路由历史模式 https://next.router.vuejs.org/zh/guide/essentials/history-mode.html */
declare function getHistoryMode(routerHistory: any): RouterHistory;
/** 获取当前页面按钮级别的权限 */
declare function getAuths(): Array<string>;
/** 是否有按钮级别的权限（根据路由`meta`中的`auths`字段进行判断）*/
declare function hasAuth(value: string | Array<string>): boolean;
/** 获取所有菜单中的第一个菜单（顶级菜单）*/
declare function getTopMenu(tag?: boolean): menuType;
export { hasAuth, getAuths, ascending, filterTree, initRouter, getTopMenu, addPathMatch, isOneOfArray, getHistoryMode, addAsyncRoutes, getParentPaths, findRouteByPath, handleAliveRoute, formatTwoStageRoutes, formatFlatteningRoutes, filterNoPermissionTree };

// apps/web/src/store/index.ts
import type { App } from "vue";
declare const store: import("pinia").Pinia;
export declare function setupStore(app: App<Element>): void;
export { store };

// apps/web/src/store/modules/app.ts
import { type appType } from "../utils";
export declare const useAppStore: import("pinia").StoreDefinition<"pure-app", appType, {
    getSidebarStatus(state: {
        sidebar: {
            opened: boolean;
            withoutAnimation: boolean;
            isClickCollapse: boolean;
        };
        layout: string;
        device: string;
        viewportSize: {
            width: number;
            height: number;
        };
    } & import("pinia").PiniaCustomStateProperties<appType>): boolean;
    getDevice(state: {
        sidebar: {
            opened: boolean;
            withoutAnimation: boolean;
            isClickCollapse: boolean;
        };
        layout: string;
        device: string;
        viewportSize: {
            width: number;
            height: number;
        };
    } & import("pinia").PiniaCustomStateProperties<appType>): string;
    getViewportWidth(state: {
        sidebar: {
            opened: boolean;
            withoutAnimation: boolean;
            isClickCollapse: boolean;
        };
        layout: string;
        device: string;
        viewportSize: {
            width: number;
            height: number;
        };
    } & import("pinia").PiniaCustomStateProperties<appType>): number;
    getViewportHeight(state: {
        sidebar: {
            opened: boolean;
            withoutAnimation: boolean;
            isClickCollapse: boolean;
        };
        layout: string;
        device: string;
        viewportSize: {
            width: number;
            height: number;
        };
    } & import("pinia").PiniaCustomStateProperties<appType>): number;
}, {
    TOGGLE_SIDEBAR(opened?: boolean, resize?: string): void;
    toggleSideBar(opened?: boolean, resize?: string): Promise<void>;
    toggleDevice(device: string): void;
    setLayout(layout: any): void;
    setViewportSize(size: any): void;
}>;
export declare function useAppStoreHook(): import("pinia").Store<"pure-app", appType, {
    getSidebarStatus(state: {
        sidebar: {
            opened: boolean;
            withoutAnimation: boolean;
            isClickCollapse: boolean;
        };
        layout: string;
        device: string;
        viewportSize: {
            width: number;
            height: number;
        };
    } & import("pinia").PiniaCustomStateProperties<appType>): boolean;
    getDevice(state: {
        sidebar: {
            opened: boolean;
            withoutAnimation: boolean;
            isClickCollapse: boolean;
        };
        layout: string;
        device: string;
        viewportSize: {
            width: number;
            height: number;
        };
    } & import("pinia").PiniaCustomStateProperties<appType>): string;
    getViewportWidth(state: {
        sidebar: {
            opened: boolean;
            withoutAnimation: boolean;
            isClickCollapse: boolean;
        };
        layout: string;
        device: string;
        viewportSize: {
            width: number;
            height: number;
        };
    } & import("pinia").PiniaCustomStateProperties<appType>): number;
    getViewportHeight(state: {
        sidebar: {
            opened: boolean;
            withoutAnimation: boolean;
            isClickCollapse: boolean;
        };
        layout: string;
        device: string;
        viewportSize: {
            width: number;
            height: number;
        };
    } & import("pinia").PiniaCustomStateProperties<appType>): number;
}, {
    TOGGLE_SIDEBAR(opened?: boolean, resize?: string): void;
    toggleSideBar(opened?: boolean, resize?: string): Promise<void>;
    toggleDevice(device: string): void;
    setLayout(layout: any): void;
    setViewportSize(size: any): void;
}>;

// apps/web/src/store/modules/epTheme.ts
export declare const useEpThemeStore: import("pinia").StoreDefinition<"pure-epTheme", {
    epThemeColor: string;
    epTheme: string;
}, {
    getEpThemeColor(state: {
        epThemeColor: string;
        epTheme: string;
    } & import("pinia").PiniaCustomStateProperties<{
        epThemeColor: string;
        epTheme: string;
    }>): string;
    /** 用于mix导航模式下hamburger-svg的fill属性 */
    fill(state: {
        epThemeColor: string;
        epTheme: string;
    } & import("pinia").PiniaCustomStateProperties<{
        epThemeColor: string;
        epTheme: string;
    }>): "#409eff" | "#fff";
}, {
    setEpThemeColor(newColor: string): void;
}>;
export declare function useEpThemeStoreHook(): import("pinia").Store<"pure-epTheme", {
    epThemeColor: string;
    epTheme: string;
}, {
    getEpThemeColor(state: {
        epThemeColor: string;
        epTheme: string;
    } & import("pinia").PiniaCustomStateProperties<{
        epThemeColor: string;
        epTheme: string;
    }>): string;
    /** 用于mix导航模式下hamburger-svg的fill属性 */
    fill(state: {
        epThemeColor: string;
        epTheme: string;
    } & import("pinia").PiniaCustomStateProperties<{
        epThemeColor: string;
        epTheme: string;
    }>): "#409eff" | "#fff";
}, {
    setEpThemeColor(newColor: string): void;
}>;

// apps/web/src/store/modules/multiTags.ts
import { type multiType, type positionType } from "../utils";
export declare const useMultiTagsStore: import("pinia").StoreDefinition<"pure-multiTags", {
    multiTags: any;
    multiTagsCache: boolean;
}, {
    getMultiTagsCache(state: {
        multiTags: any;
        multiTagsCache: boolean;
    } & import("pinia").PiniaCustomStateProperties<{
        multiTags: any;
        multiTagsCache: boolean;
    }>): boolean;
}, {
    multiTagsCacheChange(multiTagsCache: boolean): void;
    tagsCache(multiTags: any): void;
    handleTags<T>(mode: string, value?: T | multiType, position?: positionType): T;
}>;
export declare function useMultiTagsStoreHook(): import("pinia").Store<"pure-multiTags", {
    multiTags: any;
    multiTagsCache: boolean;
}, {
    getMultiTagsCache(state: {
        multiTags: any;
        multiTagsCache: boolean;
    } & import("pinia").PiniaCustomStateProperties<{
        multiTags: any;
        multiTagsCache: boolean;
    }>): boolean;
}, {
    multiTagsCacheChange(multiTagsCache: boolean): void;
    tagsCache(multiTags: any): void;
    handleTags<T>(mode: string, value?: T | multiType, position?: positionType): T;
}>;

// apps/web/src/store/modules/permission.ts
import { type cacheType } from "../utils";
export declare const usePermissionStore: import("pinia").StoreDefinition<"pure-permission", {
    constantMenus: import("vue-router").RouteComponent[];
    wholeMenus: any[];
    flatteningRoutes: any[];
    cachePageList: any[];
}, {}, {
    /** 组装整体路由生成的菜单 */
    handleWholeMenus(routes: any[]): void;
    /** 监听缓存页面是否存在于标签页，不存在则删除 */
    clearCache(): void;
    cacheOperate({ mode, name }: cacheType): void;
    /** 清空缓存页面 */
    clearAllCachePage(): void;
}>;
export declare function usePermissionStoreHook(): import("pinia").Store<"pure-permission", {
    constantMenus: import("vue-router").RouteComponent[];
    wholeMenus: any[];
    flatteningRoutes: any[];
    cachePageList: any[];
}, {}, {
    /** 组装整体路由生成的菜单 */
    handleWholeMenus(routes: any[]): void;
    /** 监听缓存页面是否存在于标签页，不存在则删除 */
    clearCache(): void;
    cacheOperate({ mode, name }: cacheType): void;
    /** 清空缓存页面 */
    clearAllCachePage(): void;
}>;

// apps/web/src/store/modules/settings.ts
import { type setType } from "../utils";
export declare const useSettingStore: import("pinia").StoreDefinition<"pure-setting", setType, {
    getTitle(state: {
        title: string;
        fixedHeader: boolean;
        hiddenSideBar: boolean;
    } & import("pinia").PiniaCustomStateProperties<setType>): string;
    getFixedHeader(state: {
        title: string;
        fixedHeader: boolean;
        hiddenSideBar: boolean;
    } & import("pinia").PiniaCustomStateProperties<setType>): boolean;
    getHiddenSideBar(state: {
        title: string;
        fixedHeader: boolean;
        hiddenSideBar: boolean;
    } & import("pinia").PiniaCustomStateProperties<setType>): boolean;
}, {
    CHANGE_SETTING({ key, value }: {
        key: any;
        value: any;
    }): void;
    changeSetting(data: any): void;
}>;
export declare function useSettingStoreHook(): import("pinia").Store<"pure-setting", setType, {
    getTitle(state: {
        title: string;
        fixedHeader: boolean;
        hiddenSideBar: boolean;
    } & import("pinia").PiniaCustomStateProperties<setType>): string;
    getFixedHeader(state: {
        title: string;
        fixedHeader: boolean;
        hiddenSideBar: boolean;
    } & import("pinia").PiniaCustomStateProperties<setType>): boolean;
    getHiddenSideBar(state: {
        title: string;
        fixedHeader: boolean;
        hiddenSideBar: boolean;
    } & import("pinia").PiniaCustomStateProperties<setType>): boolean;
}, {
    CHANGE_SETTING({ key, value }: {
        key: any;
        value: any;
    }): void;
    changeSetting(data: any): void;
}>;

// apps/web/src/store/modules/user.ts
import type { LoginPayload } from "@/api/auth";
import { type userType } from "../utils";
import { type UserResult, type RefreshTokenResult } from "@/api/user";
export declare const useUserStore: import("pinia").StoreDefinition<"pure-user", userType, {}, {
    /** 存储头像 */
    SET_AVATAR(avatar: string): void;
    /**
…（签名清单截断）
```

## 参考资料与现有文件（前面是允许范围内已存在的文件，可修改；其余只读）
### apps/web/src/views/projects/ProjectGantt.vue
```
<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import Gantt from 'frappe-gantt';
import type { FrappeGanttTask } from 'frappe-gantt';
import '../../../node_modules/frappe-gantt/dist/frappe-gantt.css';
import { ApiError } from '../../api/client';
import {
  clearTaskPredecessor,
  getProjectGantt,
  setTaskPredecessor,
  type ProjectGanttTask,
} from '../../api/projects';
import { getTaskDetail, updateTaskDates } from '../../api/tasks';
import {
  createCycleChangeRequest,
  directAdjustCycle,
} from '../../api/cycle-change';
import { usePermission } from '../../composables/usePermission';
import {
  canDirectPatchDates,
  escapeHtml,
  formatGanttDate,
  ganttEndToDueDate,
  isGanttTaskLocked,
  toGanttTasks,
  type GanttTask,
  type UnscheduledTask,
} from './gantt-mapping';
import GanttAdjustDialog from './GanttAdjustDialog.vue';
import GanttPredecessorDialog from './GanttPredecessorDialog.vue';

type ElTagType = 'primary' | 'success' | 'warning' | 'info' | 'danger';

interface AdjustTask {
  id: number;
  title: string;
  startDate: string;
  dueDate: string;
}

const props = defineProps<{
  projectId: string | number;
  canManage: boolean;
  status: string;
  today: string;
}>();

const PROJECT_STATUS_META: Record<string, { label: string; type: ElTagType }> = {
  active: { label: '进行中', type: 'success' },
  paused: { label: '已暂停', type: 'warning' },
  completed: { label: '已完成', type: 'primary' },
  cancelled: { label: '已取消', type: 'danger' },
};

const router = useRouter();
const { hasPermission } = usePermission();

const loading = ref(true);
const error = ref('');
const project = ref<{
  id: number;
  code: string;
  name: string;
  status: string;
} | null>(null);
const rawTasks = ref<ProjectGanttTask[]>([]);
const ganttTasks = ref<GanttTask[]>([]);
const unscheduled = ref<UnscheduledTask[]>([]);
const viewMode = ref<'Day' | 'Week' | 'Month'>('Day');
const ganttEl = ref<HTMLElement | null>(null);
let ganttInstance: Gantt | null = null;

const processingTaskIds = new Set<string>();

const adjustDialogVisible = ref(false);
const adjustMode = ref<'adjust' | 'request'>('request');
const adjustTask = ref<AdjustTask | null>(null);
const adjustNewStartDate = ref('');
const adjustNewDueDate = ref('');
const adjustSubmitting = ref(false);

const predecessorDialogVisible = ref(false);
const predecessorTask = ref<ProjectGanttTask | null>(null);
const predecessorSubmitting = ref(false);

const canDrag = computed(() => props.canManage && props.status === 'active');
const ganttReadonly = computed(() => !canDrag.value);
const canManagePredecessor = computed(
  () => props.canManage && props.status === 'active',
);
const statusLabel = computed(
  () => PROJECT_STATUS_META[props.status]?.label ?? props.status,
);
const statusTagType = computed<ElTagType>(
  () => PROJECT_STATUS_META[props.status]?.type ?? 'info',
);

function todayString(): string {
  return props.today;
}

function messageOf(cause: unknown, fallback = '操作失败，请稍后重试'): string {
  return cause instanceof ApiError ? cause.message : fallback;
}

function destroyGantt(): void {
  // frappe-gantt 1.4.0 未提供公开 destroy 方法；清空容器以释放其子节点及监听器。
  ganttInstance = null;
  if (ganttEl.value) {
    ganttEl.value.replaceChildren();
  }
}

function renderGantt(): void {
  destroyGantt();
  if (ganttTasks.value.length === 0 || !ganttEl.value) return;

  ganttInstance = new Gantt(ganttEl.value, ganttTasks.value, {
    view_mode: viewMode.value,
    readonly: ganttReadonly.value,
    language: 'zh',
    on_click: (task) => {
      void router.push(`/tasks/${task.id}`);
    },
    on_date_change: (task, start, end) =>
      handleDateChange(task, start, end),
    custom_popup_html: (task) => {
      // 所有来自接口的文本先转义，避免 XSS。
      const row = rawTasks.value.find((item) => String(item.id) === task.id);
      const rawLag = row?.predecessor_lag_days ?? 0;
      const lag = Number(rawLag);
      const safeLag =
        Number.isFinite(lag) && lag > 0 ? Math.trunc(lag) : 0;
      const lagText =
        safeLag > 0
          ? `<p>前置延期 ${escapeHtml(String(safeLag))} 天</p>`
          : '';
      return `<div>${escapeHtml(task.name)}</div>${lagText}`;
    },
  });
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  rawTasks.value = [];
  ganttTasks.value = [];
  unscheduled.value = [];
  project.value = null;
  destroyGantt();

  try {
    const response = await getProjectGantt(props.projectId);
    project.value = response.project;
    rawTasks.value = response.tasks;
    const result = toGanttTasks(response.tasks, todayString());
    ganttTasks.value = result.tasks.map((task) => {
      const row = rawTasks.value.find((item) => String(item.id) === task.id);
      if (row && isGanttTaskLocked(row.status)) {
        return {
          ...task,
          custom_class: `${task.custom_class} gantt-locked`.trim(),
        };
      }
      return task;
    });
    unscheduled.value = result.unscheduled;
    loading.value = false;
    await nextTick();
    renderGantt();
  } catch (cause) {
    error.value = messageOf(cause, '加载甘特图失败，请稍后重试');
  } finally {
    loading.value = false;
  }
}

function handleViewModeChange(
  mode: string | number | boolean | undefined,
): void {
  if (mode !== 'Day' && mode !== 'Week' && mode !== 'Month') return;
  viewMode.value = mode;
  if (ganttInstance) {
    ganttInstance.change_view_mode(mode);
  }
}

function resetAdjustDialog(): void {
  const taskId = adjustTask.value ? String(adjustTask.value.id) : null;
  if (taskId) {
    processingTaskIds.delete(taskId);
  }
  adjustDialogVisible.value = false;
  adjustTask.value = null;
  adjustNewStartDate.value = '';
  adjustNewDueDate.value = '';
  adjustMode.value = 'request';
}

async function handleAdjustCancel(): Promise<void> {
  resetAdjustDialog();
  await load();
}

async function handleAdjustConfirm(payload: { reason: string }): Promise<void> {
  const current = adjustTask.value;
  if (!current || adjustSubmitting.value) return;

  adjustSubmitting.value = true;
  const taskId = String(current.id);
  try {
    const detail = await getTaskDetail(taskId);
    const newPlanDays = detail.planDays;

    if (adjustMode.value === 'adjust') {
      await directAdjustCycle(taskId, {
        reason: payload.reason,
        newStartDate: adjustNewStartDate.value,
        newDueDate: adjustNewDueDate.value,
        newPlanDays,
      });
      ElMessage.success('周期已调整');
    } else {
      await createCycleChangeRequest(taskId, {
        reason: payload.reason,
        newStartDate: adjustNewStartDate.value,
        newDueDate: adjustNewDueDate.value,
        newPlanDays,
      });
      ElMessage.success('已提交周期变更申请，审批通过后生效');
    }
  } catch (cause) {
    ElMessage.error(messageOf(cause, '周期调整失败，请稍后重试'));
  } finally {
    adjustSubmitting.value = false;
    resetAdjustDialog();
    await load();
  }
}

async function handleDateChange(
  task: FrappeGanttTask,
  start: Date,
  end: Date,
): Promise<void> {
  const row = rawTasks.value.find((item) => String(item.id) === task.id);
  if (!row) {
    await load();
    return;
  }

  // 同一任务处理中忽略新拖拽并回滚。
  if (processingTaskIds.has(task.id)) {
    await load();
    return;
  }

  if (!canDrag.value || isGanttTaskLocked(row.status)) {
    await load();
    return;
  }

  const newStartDate = formatGanttDate(start);
  const newDueDate = ganttEndToDueDate(end);

  if (newStartDate === row.start_date && newDueDate === row.due_date) {
    return;
  }

  processingTaskIds.add(task.id);

  try {
    if (canDirectPatchDates(row.status)) {
      await updateTaskDates(String(row.id), {
        startDate: newStartDate,
        dueDate: newDueDate,
      });
      ElMessage.success('周期已更新');
      await load();
      return;
    }

    adjustMode.value = hasPermission('cycle.adjust') ? 'adjust' : 'request';
    adjustTask.value = {
      id: row.id,
      title: row.title,
      startDate: row.start_date,
      dueDate: row.due_date,
    };
    adjustNewStartDate.value = newStartDate;
    adjustNewDueDate.value = newDueDate;
    adjustDialogVisible.value = true;
  } catch (cause) {
    ElMessage.error(messageOf(cause, '更新周期失败，请稍后重试'));
    await load();
  } finally {
    if (!adjustDialogVisible.value) {
      processingTaskIds.delete(task.id);
    }
  }
}

function predecessorLabel(row: ProjectGanttTask): string {
  if (row.predecessor_task_id === null) return '—';
  const predecessor = rawTasks.value.find(
    (item) => item.id === row.predecessor_task_id,
  );
  return predecessor
    ? `${predecessor.task_no} ${predecessor.title}`
    : `任务 #${row.predecessor_task_id}`;
}

function openPredecessorDialog(row: ProjectGanttTask): void {
  predecessorTask.value = row;
  predecessorDialogVisible.value = true;
}

async function handlePredecessorSaved(payload: {
  predecessorTaskId: number;
  lagDays: number;
}): Promise<void> {
  const current = predecessorTask.value;
  if (!current || predecessorSubmitting.value) return;

  predecessorSubmitting.value = true;
  try {
    await setTaskPredecessor(
      String(props.projectId),
      String(current.id),
      payload.predecessorTaskId,
      payload.lagDays,
    );
    ElMessage.success('前置已设置');
    predecessorDialogVisible.value = false;
    predecessorTask.value = null;
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause, '设置前置失败，请稍后重试'));
  } finally {
    predecessorSubmitting.value = false;
  }
}

async function handlePredecessorCleared(): Promise<void> {
  const current = predecessorTask.value;
  if (!current || predecessorSubmitting.value) return;

  predecessorSubmitting.value = true;
  try {
    await clearTaskPredecessor(String(props.projectId), String(current.id));
    ElMessage.success('前置已清除');
    predecessorDialogVisible.value = false;
    predecessorTask.value = null;
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause, '清除前置失败，请稍后重试'));
  } finally {
    predecessorSubmitting.value = false;
  }
}

onMounted(() => {
  void load();
});

onBeforeUnmount(() => {
  destroyGantt();
});
</script>

<template>
  <section class="project-gantt">
    <header class="project-gantt-head">
      <div>
        <h1>{{ project?.name ?? '项目甘特图' }}</h1>
        <p class="project-gantt-subtitle">
          {{ project?.code ?? '' }} · {{ statusLabel }}
        </p>
      </div>
    </header>

    <el-skeleton v-if="loading" :rows="6" animated />

    <el-alert
      v-else-if="error"
      type="error"
      :title="error"
      show-icon
      :closable="false"
    >
      <template #default>
        <el-button size="small" type="primary" @click="load">重试</el-button>
      </template>
    </el-alert>

    <template v-else>
      <div v-if="ganttTasks.length === 0" class="project-gantt-empty">
        <el-empty description="暂无可排期的任务" />
      </div>

      <template v-else>
        <div class="project-gantt-grid">
          <div class="project-gantt-main">
            <div class="project-gantt-toolbar">
              <el-radio-group
                v-model="viewMode"
                size="small"
                @change="handleViewModeChange"
              >
                <el-radio-button value="Day">日</el-radio-button>
                <el-radio-button value="Week">周</el-radio-button>
                <el-radio-button value="Month">月</el-radio-button>
              </el-radio-group>
            </div>

            <div ref="ganttEl" class="project-gantt-chart"></div>

            <section class="plane-card project-gantt-predecessors">
              <h2>任务前置关系</h2>
              <el-table
                :data="rawTasks"
                size="small"
                class="project-gantt-table"
              >
                <el-table-column label="任务" min-width="150">
                  <template #default="{ row }">
                    {{ row.task_no }} {{ row.title }}
                  </template>
                </el-table-column>
                <el-table-column label="前置任务" min-width="170">
                  <template #default="{ row }">
                    {{ predecessorLabel(row) }}
                  </template>
                </el-table-column>
                <el-table-column label="前置延期" width="100">
                  <template #default="{ row }">
                    {{ row.predecessor_lag_days }} 天
                  </template>
                </el-table-column>
                <el-table-column label="操作" width="100">
                  <template #default="{ row }">
                    <el-button
                      v-if="canManagePredecessor"
                      link
                      type="primary"
                      size="small"
                      @click="openPredecessorDialog(row)"
                    >
                      设置前置
                    </el-button>
                  </template>
                </el-table-column>
              </el-table>
            </section>
          </div>

          <aside class="project-gantt-aside">
            <section class="plane-card">
              <h2>属性</h2>
              <dl class="property-list">
                <div>
                  <dt>项目状态</dt>
                  <dd>
                    <el-tag :type="statusTagType" effect="light">
                      {{ statusLabel }}
                    </el-tag>
                  </dd>
                </div>
                <div>
                  <dt>任务数</dt>
                  <dd>{{ rawTasks.length }}</dd>
                </div>
                <div>
                  <dt>可拖拽</dt>
                  <dd>{{ canDrag ? '是' : '否' }}</dd>
                </div>
              </dl>
            </section>
          </aside>
        </div>
      </template>

      <div v-if="unscheduled.length > 0" class="project-gantt-unscheduled">
        <p class="project-gantt-unscheduled-title">
          未排期任务 {{ unscheduled.length }} 个
        </p>
        <ul>
          <li v-for="item in unscheduled" :key="item.id">
            {{ item.task_no }} {{ item.title }}
          </li>
        </ul>
      </div>
    </template>

    <GanttAdjustDialog
      v-model="adjustDialogVisible"
      :task="adjustTask"
      :mode="adjustMode"
      :new-start-date="adjustNewStartDate"
      :new-due-date="adjustNewDueDate"
      :submitting="adjustSubmitting"
      @confirm="handleAdjustConfirm"
      @cancel="handleAdjustCancel"
    />

    <GanttPredecessorDialog
      v-model="predecessorDialogVisible"
      :project-id="projectId"
      :task="predecessorTask"
      :tasks="rawTasks"
      :submitting="predecessorSubmitting"
      @saved="handlePredecessorSaved"
      @cleared="handlePredecessorCleared"
    />
  </section>
</template>

<style scoped>
.project-gantt {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.project-gantt-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-4);
}

.project-gantt-head h1 {
  margin: 0;
  font-size: var(--text-xl);
  font-weight: 600;
  color: var(--fg);
  overflow-wrap: anywhere;
}

.project-gantt-subtitle {
  margin: 4px 0 0;
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--muted);
}

.project-gantt-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 200px;
}

.project-gantt-grid {
  display: flex;
  gap: var(--space-4);
  align-items: flex-start;
}

.project-gantt-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.project-gantt-aside {
  width: 280px;
  flex-shrink: 0;
}

.plane-card {
  padding: var(--space-4);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  background: var(--surface);
}

.plane-card h2 {
  margin: 0 0 var(--space-3);
  font-size: var(--text-base);
  color: var(--fg);
}

.property-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  margin: 0;
}

.property-list dt {
  font-size: var(--text-xs);
  color: var(--muted);
}

.property-list dd {
  margin: 2px 0 0;
  font-size: var(--text-sm);
  color: var(--fg);
  overflow-wrap: anywhere;
}

.project-gantt-toolbar {
  display: flex;
  align-items: center;
  justify-content: flex-end;
}

.project-gantt-chart {
  min-height: 200px;
}

.project-gantt-predecessors {
  display: flex;
  flex-direction: column;
}

.project-gantt-unscheduled {
  padding: var(--space-3);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  background: var(--surface);
}

.project-gantt-unscheduled-title {
  margin: 0 0 var(--space-2);
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--fg);
}

.project-gantt-unscheduled ul {
  margin: 0;
  padding-left: 18px;
  font-size: var(--text-xs);
  color: var(--muted);
}

.project-gantt-chart :deep(.gantt-normal .bar) {
  fill: var(--accent);
}

.project-gantt-chart :deep(.gantt-done .bar) {
  fill: var(--state-success);
}

.project-gantt-chart :deep(.gantt-blocked .bar) {
  fill: var(--muted);
}

.project-gantt-chart :deep(.gantt-overdue .bar) {
  fill: var(--state-danger);
}

.project-gantt-chart :deep(.gantt-locked .bar) {
  fill: var(--muted);
  opacity: 0.7;
}

.project-gantt-table :deep(th.el-table__cell) {
  background: var(--surface-2);
  color: var(--muted);
  font-size: var(--text-xs);
}

.project-gantt-table :deep(td.el-table__cell) {
  color: var(--fg);
}

@media (max-width: 1023px) {
  .project-gantt-grid {
    flex-direction: column;
  }

  .project-gantt-aside {
    width: 100%;
  }
}
</style>

```

### apps/web/src/views/projects/ProjectGantt.spec.ts
```
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DOMWrapper,
  flushPromises,
  mount,
} from '@vue/test-utils';
import { nextTick } from 'vue';
import ElementPlus from 'element-plus';
import Gantt from 'frappe-gantt';
import type { FrappeGanttOptions, FrappeGanttTask } from 'frappe-gantt';
import ProjectGantt from './ProjectGantt.vue';
import {
  clearTaskPredecessor,
  getProjectGantt,
  setTaskPredecessor,
} from '../../api/projects';
import type { ProjectGanttTask as ApiGanttTask } from '../../api/projects';
import { ApiError } from '../../api/client';
import { getTaskDetail, updateTaskDates } from '../../api/tasks';
import type { Task } from '../../api/tasks';
import {
  createCycleChangeRequest,
  directAdjustCycle,
} from '../../api/cycle-change';

const routerMocks = vi.hoisted(() => ({
  push: vi.fn(),
}));

const messageMocks = vi.hoisted(() => ({
  success: vi.fn(),
  error: vi.fn(),
}));

const permissionMocks = vi.hoisted(() => ({
  hasPermission: vi.fn(),
}));

const ganttCtorMock = vi.hoisted(() => vi.fn());

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: routerMocks.push }),
}));

vi.mock('frappe-gantt', () => {
  return {
    default: ganttCtorMock,
  };
});

vi.mock('../../../node_modules/frappe-gantt/dist/frappe-gantt.css', () => ({}));

vi.mock('element-plus', async () => {
  const actual = await vi.importActual<typeof import('element-plus')>(
    'element-plus',
  );
  return { ...actual, ElMessage: messageMocks };
});

vi.mock('../../api/projects', async () => {
  const actual = await vi.importActual<typeof import('../../api/projects')>(
    '../../api/projects',
  );
  return {
    ...actual,
    getProjectGantt: vi.fn(),
    setTaskPredecessor: vi.fn(),
    clearTaskPredecessor: vi.fn(),
  };
});

vi.mock('../../api/tasks', async () => {
  const actual = await vi.importActual<typeof import('../../api/tasks')>(
    '../../api/tasks',
  );
  return {
    ...actual,
    getTaskDetail: vi.fn(),
    updateTaskDates: vi.fn(),
  };
});

vi.mock('../../api/cycle-change', async () => {
  const actual = await vi.importActual<typeof import('../../api/cycle-change')>(
    '../../api/cycle-change',
  );
  return {
    ...actual,
    createCycleChangeRequest: vi.fn(),
    directAdjustCycle: vi.fn(),
  };
});

vi.mock('../../composables/usePermission', () => ({
  usePermission: () => ({
    hasPermission: permissionMocks.hasPermission,
  }),
}));

type MockFn = ReturnType<typeof vi.fn>;

interface GanttInstanceMock {
  change_view_mode: MockFn;
}

const mockedGantt = vi.mocked(Gantt);
const mockedGetProjectGantt = vi.mocked(getProjectGantt);
const mockedUpdateTaskDates = vi.mocked(updateTaskDates);
const mockedGetTaskDetail = vi.mocked(getTaskDetail);
const mockedCreateCycleChangeRequest = vi.mocked(createCycleChangeRequest);
const mockedDirectAdjustCycle = vi.mocked(directAdjustCycle);
const mockedSetTaskPredecessor = vi.mocked(setTaskPredecessor);
const mockedClearTaskPredecessor = vi.mocked(clearTaskPredecessor);

function makeTask(): Task {
  return {
    id: 100,
    taskNo: 'T-001',
    title: '任务A',
    status: 'draft',
    priority: 'P1',
    dueDate: '2025-03-14',
    progress: 0,
    category: '开发',
    planDays: 5,
    ownerName: '张三',
    periodMonth: '2025-03',
  };
}

function makeApiGanttTask(
  overrides: Partial<ApiGanttTask> = {},
): ApiGanttTask {
  return {
    id: 100,
    task_no: 'T-001',
    title: '实现登录接口',
    owner_id: 10,
    owner_name: '张三',
    status: 'active',
    progress: 50,
    start_date: '2025-01-01',
    due_date: '2025-01-15',
    predecessor_task_id: null,
    predecessor_lag_days: 0,
    ...overrides,
  };
}

function makeResponse(tasks: ApiGanttTask[]) {
  return {
    project: {
      id: 1,
      code: 'PRJ-001',
      name: '研发工作台',
      status: 'active',
    },
    can_manage: true,
    tasks,
  };
}

function makeFrappeTask(
  overrides: Partial<FrappeGanttTask> = {},
): FrappeGanttTask {
  return {
    id: '100',
    name: '实现登录接口（张三）',
    start: '2025-01-01',
    end: '2025-01-15',
    progress: 50,
    dependencies: '',
    custom_class: 'gantt-normal',
    ...overrides,
  };
}

const mountedWrappers: ReturnType<typeof mount>[] = [];

function mountGantt(
  overrides: {
    canManage?: boolean;
    status?: string;
    today?: string;
  } = {},
) {
  const wrapper = mount(ProjectGantt, {
    attachTo: document.body,
    props: {
      projectId: '1',
      canManage: false,
      status: 'paused',
      today: '2025-01-10',
      ...overrides,
    },
    global: {
      plugins: [ElementPlus],
    },
  });
  mountedWrappers.push(wrapper);
  return wrapper;
}

function latestGanttArgs(): [
  HTMLElement | string,
  FrappeGanttTask[],
  FrappeGanttOptions,
] {
  const calls = mockedGantt.mock.calls;
  const args = calls[calls.length - 1];
  if (!args) throw new Error('Gantt 未被调用');
  return args as [HTMLElement | string, FrappeGanttTask[], FrappeGanttOptions];
}

function latestGanttOptions(): FrappeGanttOptions {
  return latestGanttArgs()[2];
}

function latestOnDateChange() {
  const options = latestGanttOptions();
  if (!options.on_date_change) throw new Error('未注册 on_date_change');
  return options.on_date_change;
}

function bodyButtonByText(text: string): DOMWrapper<HTMLButtonElement> {
  const button = Array.from(document.body.querySelectorAll('button')).find(
    (item) => item.textContent?.includes(text),
  );
  if (!button) throw new Error(`未找到按钮：${text}`);
  return new DOMWrapper(button);
}

beforeEach(() => {
  vi.clearAllMocks();
  ganttCtorMock.mockImplementation(() => ({
    change_view_mode: vi.fn(),
  }));
  mockedGetProjectGantt.mockReset();
  mockedUpdateTaskDates.mockReset();
  mockedGetTaskDetail.mockReset();
  mockedCreateCycleChangeRequest.mockReset();
  mockedDirectAdjustCycle.mockReset();
  mockedSetTaskPredecessor.mockReset();
  mockedClearTaskPredecessor.mockReset();
  permissionMocks.hasPermission.mockReset();
  messageMocks.success.mockReset();
  messageMocks.error.mockReset();
  routerMocks.push.mockReset();
});

afterEach(() => {
  for (const wrapper of mountedWrappers.splice(0)) {
    wrapper.unmount();
  }
  document.body.replaceChildren();
});

describe('ProjectGantt', () => {
  it('加载成功后创建 Gantt，传入 tasks 数量正确、readonly=true', async () => {
    mockedGetProjectGantt.mockResolvedValue(
      makeResponse([
        makeApiGanttTask(),
        makeApiGanttTask({
          id: 101,
          task_no: 'T-002',
          title: '实现鉴权接口',
          owner_id: 11,
          owner_name: '李四',
          status: 'todo',
          progress: 0,
          start_date: '2025-01-16',
          due_date: '2025-01-20',
          predecessor_task_id: 100,
          predecessor_lag_days: 2,
        }),
      ]),
    );

    mountGantt();
    await flushPromises();
    await nextTick();

    expect(mockedGetProjectGantt).toHaveBeenCalledTimes(1);
    expect(mockedGantt).toHaveBeenCalledTimes(1);

    const firstCall = mockedGantt.mock.calls[0];
    if (!firstCall) throw new Error('Gantt 未被调用');

    const tasks = firstCall[1] as FrappeGanttTask[] | undefined;
    const options = firstCall[2] as FrappeGanttOptions | undefined;

    expect(tasks ?? []).toHaveLength(2);
    expect(options?.readonly).toBe(true);
    expect(options?.view_mode).toBe('Day');
  });

  it('空数据显示 ElEmpty 且不创建 Gantt', async () => {
    mockedGetProjectGantt.mockResolvedValue(makeResponse([]));

    const wrapper = mountGantt();
    await flushPromises();

    expect(mockedGantt).not.toHaveBeenCalled();
    expect(wrapper.find('.el-empty').exists()).toBe(true);
    expect(wrapper.text()).toContain('暂无可排期的任务');
  });

  it('切换视图调用 change_view_mode', async () => {
    mockedGetProjectGantt.mockResolvedValue(
      makeResponse([makeApiGanttTask()]),
    );

    const wrapper = mountGantt();
    await flushPromises();
    await nextTick();

    const weekLabel = wrapper
      .findAll('.el-radio-button')
      .find((item) => item.text() === '周');
    if (!weekLabel) throw new Error('未找到周按钮');
    await weekLabel.trigger('click');

    const firstResult = mockedGantt.mock.results[0];
    if (!firstResult) throw new Error('Gantt 未创建实例');
    const instance = firstResult.value as GanttInstanceMock | undefined;
    if (!instance) throw new Error('Gantt 实例为空');

    expect(instance.change_view_mode).toHaveBeenCalledWith('Week');
  });

  it('加载失败显示 ElAlert 错误信息', async () => {
    mockedGetProjectGantt.mockRejectedValue(
      new ApiError({
        code: 'PERM_FORBIDDEN',
        message: '没有操作权限',
        status: 403,
      }),
    );

    const wrapper = mountGantt();
    await flushPromises();

    expect(wrapper.find('.el-alert').exists()).toBe(true);
    expect(wrapper.text()).toContain('没有操作权限');
  });

  it('点击任务条跳转 /tasks/:id', async () => {
    mockedGetProjectGantt.mockResolvedValue(
      makeResponse([makeApiGanttTask()]),
    );

    mountGantt();
    await flushPromises();
    await nextTick();

    const firstCall = mockedGantt.mock.calls[0];
    if (!firstCall) throw new Error('Gantt 未被调用');
    const options = firstCall[2] as FrappeGanttOptions | undefined;
    if (!options?.on_click) throw new Error('未注册 on_click');

    const clickTask: FrappeGanttTask = {
      id: '100',
      name: '实现登录接口（张三）',
      start: '2025-01-01',
      end: '2025-01-15',
      progress: 50,
      dependencies: '',
      custom_class: 'gantt-normal',
    };
    options.on_click(clickTask);

    expect(routerMocks.push).toHaveBeenCalledWith('/tasks/100');
  });

  it('popup 内容对标题转义并显示前置延期天数', async () => {
    mockedGetProjectGantt.mockResolvedValue(
      makeResponse([
        makeApiGanttTask({
          title: '<script>alert(1)</script>',
          predecessor_lag_days: 2,
        }),
      ]),
    );

    mountGantt();
    await flushPromises();
    await nextTick();

    const firstCall = mockedGantt.mock.calls[0];
    if (!firstCall) throw new Error('Gantt 未被调用');
    const options = firstCall[2] as FrappeGanttOptions | undefined;
    if (!options?.custom_popup_html) throw new Error('未注册 custom_popup_html');

    const task: FrappeGanttTask = {
      id: '100',
      name: '<script>alert(1)</script>（张三）',
      start: '2025-01-01',
      end: '2025-01-15',
      progress: 50,
      dependencies: '',
      custom_class: 'gantt-normal',
    };

    const popupHtml = options.custom_popup_html(task);

    expect(popupHtml).toContain('&lt;script&gt;');
    expect(popupHtml).toContain('前置延期 2 天');
    expect(popupHtml).not.toContain('<script>');
  });
});

describe('ProjectGantt 拖拽', () => {
  it('draft 任务拖动直接 PATCH 日期', async () => {
    mockedGetProjectGantt.mockResolvedValue(
      makeResponse([
        makeApiGanttTask({
          status: 'draft',
          start_date: '2025-03-01',
          due_date: '2025-03-10',
        }),
      ]),
    );
    mockedUpdateTaskDates.mockResolvedValue(makeTask());

    mountGantt({ canManage: true, status: 'active' });
    await flushPromises();
    await nextTick();

    const onDateChange = latestOnDateChange();
    await onDateChange(
      makeFrappeTask({
        id: '100',
        start: '2025-03-01',
        end: '2025-03-10',
      }),
      new Date('2025-03-05T00:00:00+08:00'),
      new Date('2025-03-15T00:00:00+08:00'),
    );
    await flushPromises();

    expect(mockedUpdateTaskDates).toHaveBeenCalledWith('100', {
      startDate: '2025-03-05',
      dueDate: '2025-03-14',
    });
    expect(messageMocks.success).toHaveBeenCalledWith('周期已更新');
    expect(mockedGetProjectGantt).toHaveBeenCalledTimes(2);
  });

  it('active 任务拖动且有 cycle.adjust 权限弹调整弹窗', async () => {
    permissionMocks.hasPermission.mockReturnValue(true);
    mockedGetProjectGantt.mockResolvedValue(
      makeResponse([
        makeApiGanttTask({
          status: 'active',
          start_date: '2025-03-01',
          due_date: '2025-03-10',
        }),
      ]),
    );

    mountGantt({ canManage: true, status: 'active' });
    await flushPromises();
    await nextTick();

    const onDateChange = latestOnDateChange();
    await onDateChange(
      makeFrappeTask({
        id: '100',
        start: '2025-03-01',
        end: '2025-03-10',
      }),
      new Date('2025-03-05T00:00:00+08:00'),
      new Date('2025-03-15T00:00:00+08:00'),
    );
    await nextTick();

    expect(document.body.textContent).toContain('调整周期');
    expect(document.body.textContent).not.toContain('申请周期变更');
    expect(mockedDirectAdjustCycle).not.toHaveBeenCalled();
    expect(mockedCreateCycleChangeRequest).not.toHaveBeenCalled();
  });

  it('active 任务拖动且无 cycle.adjust 权限弹申请弹窗', async () => {
    permissionMocks.hasPermission.mockReturnValue(false);
    mockedGetProjectGantt.mockResolvedValue(
      makeResponse([
        makeApiGanttTask({
          status: 'active',
          start_date: '2025-03-01',
          due_date: '2025-03-10',
        }),
      ]),
    );

    mountGantt({ canManage: true, status: 'active' });
    await flushPromises();
    await nextTick();

    const onDateChange = latestOnDateChange();
    await onDateChange(
      makeFrappeTask({
        id: '100',
        start: '2025-03-01',
        end: '2025-03-10',
      }),
      new Date('2025-03-05T00:00:00+08:00'),
      new Date('2025-03-15T00:00:00+08:00'),
    );
    await nextTick();

    expect(document.body.textContent).toContain('申请周期变更');
    expect(document.body.textContent).not.toContain('调整周期');
    expect(mockedDirectAdjustCycle).not.toHaveBeenCalled();
    expect(mockedCreateCycleChangeRequest).not.toHaveBeenCalled();
  });

  it('取消弹窗回滚（重新拉取被调用）', async () => {
    permissionMocks.hasPermission.mockReturnValue(false);
    mockedGetProjectGantt.mockResolvedValue(
      makeResponse([
        makeApiGanttTask({
          status: 'active',
          start_date: '2025-03-01',
          due_date: '2025-03-10',
        }),
      ]),
    );

    mountGantt({ canManage: true, status: 'active' });
    await flushPromises();
    await nextTick();

    const onDateChange = latestOnDateChange();
    await onDateChange(
      makeFrappeTask({
        id: '100',
        start: '2025-03-01',
        end: '2025-03-10',
      }),
      new Date('2025-03-05T00:00:00+08:00'),
      new Date('2025-03-15T00:00:00+08:00'),
    );
    await nextTick();

    const cancelButton = bodyButtonByText('取消');
    await cancelButton.trigger('click');
    await flushPromises();

    expect(mockedGetProjectGantt).toHaveBeenCalledTimes(2);
    expect(mockedUpdateTaskDates).not.toHaveBeenCalled();
    expect(mockedDirectAdjustCycle).not.toHaveBeenCalled();
    expect(mockedCreateCycleChangeRequest).not.toHaveBeenCalled();
  });

  it('请求失败回滚', async () => {
    mockedUpdateTaskDates.mockRejectedValue(
      new ApiError({
        code: 'RULE_TASK_STATE_INVALID',
        message: '任务生效后开发周期字段已锁定，请通过周期变更调整',
        status: 422,
      }),
    );
    mockedGetProjectGantt.mockResolvedValue(
      makeResponse([
        makeApiGanttTask({
          status: 'draft',
          start_date: '2025-03-01',
          due_date: '2025-03-10',
        }),
      ]),
    );

    mountGantt({ canManage: true, status: 'active' });
    await flushPromises();
    await nextTick();

    const onDateChange = latestOnDateChange();
    await onDateChange(
      makeFrappeTask({
        id: '100',
        start: '2025-03-01',
        end: '2025-03-10',
      }),
      new Date('2025-03-05T00:00:00+08:00'),
      new Date('2025-03-15T00:00:00+08:00'),
    );
    await flushPromises();

    expect(messageMocks.error).toHaveBeenCalledWith(
      '任务生效后开发周期字段已锁定，请通过周期变更调整',
    );
    expect(mockedGetProjectGantt).toHaveBeenCalledTimes(2);
  });

  it('无权限时 readonly true', async () => {
    mockedGetProjectGantt.mockResolvedValue(
      makeResponse([makeApiGanttTask()]),
    );

    mountGantt({ canManage: false, status: 'active' });
    await flushPromises();
    await nextTick();

    expect(latestGanttOptions().readonly).toBe(true);
  });

  it('已验收任务拖动回滚不发请求', async () => {
    mockedGetProjectGantt.mockResolvedValue(
      makeResponse([
        makeApiGanttTask({
          status: 'accepted',
          progress: 80,
          start_date: '2025-03-01',
          due_date: '2025-03-10',
        }),
      ]),
    );

    mountGantt({ canManage: true, status: 'active' });
    await flushPromises();
    await nextTick();

    const [, tasks] = latestGanttArgs();
    expect(tasks[0]?.custom_class).toContain('gantt-locked');

    const onDateChange = latestOnDateChange();
    await onDateChange(
      makeFrappeTask({
        id: '100',
        start: '2025-03-01',
        end: '2025-03-10',
        custom_class: 'gantt-done gantt-locked',
      }),
      new Date('2025-03-05T00:00:00+08:00'),
      new Date('2025-03-15T00:00:00+08:00'),
    );
    await flushPromises();

    expect(mockedGetProjectGantt).toHaveBeenCalledTimes(2);
    expect(mockedUpdateTaskDates).not.toHaveBeenCalled();
    expect(mockedDirectAdjustCycle).not.toHaveBeenCalled();
    expect(mockedCreateCycleChangeRequest).not.toHaveBeenCalled();
  });

  it('同一任务处理中忽略新拖拽', async () => {
    mockedGetProjectGantt.mockResolvedValue(
      makeResponse([
        makeApiGanttTask({
          status: 'draft',
          start_date: '2025-03-01',
          due_date: '2025-03-10',
        }),
      ]),
    );

    let resolveUpdate!: (value: Task) => void;
    mockedUpdateTaskDates.mockImplementation(
      () =>
        new Promise<Task>((resolve) => {
          resolveUpdate = resolve;
        }),
    );

    mountGantt({ canManage: true, status: 'active' });
    await flushPromises();
    await nextTick();

    const onDateChange = latestOnDateChange();
    const firstRun = onDateChange(
      makeFrappeTask({
        id: '100',
        start: '2025-03-01',
        end: '2025-03-10',
      }),
      new Date('2025-03-05T00:00:00+08:00'),
      new Date('2025-03-15T00:00:00+08:00'),
    );
    await flushPromises();
    expect(mockedUpdateTaskDates).toHaveBeenCalledTimes(1);

    await onDateChange(
      makeFrappeTask({
        id: '100',
        start: '2025-03-01',
        end: '2025-03-10',
      }),
      new Date('2025-03-06T00:00:00+08:00'),
      new Date('2025-03-16T00:00:00+08:00'),
    );
    await flushPromises();
    expect(mockedUpdateTaskDates).toHaveBeenCalledTimes(1);

    resolveUpdate(makeTask());
    await firstRun;
    await flushPromises();
  });
});

describe('ProjectGantt 前置设置', () => {
  it('canManage 且 active 时显示设置前置按钮', async () => {
    mockedGetProjectGantt.mockResolvedValue(
      makeResponse([
        makeApiGanttTask({
          predecessor_task_id: null,
        }),
      ]),
    );

    mountGantt({ canManage: true, status: 'active' });
    await flushPromises();
    await nextTick();

    const buttons = Array.from(document.body.querySelectorAll('button')).filter(
      (button) => button.textContent?.includes('设置前置'),
    );
    expect(buttons).toHaveLength(1);
  });

  it('canManage=false 时不显示设置前置按钮', async () => {
    mockedGetProjectGantt.mockResolvedValue(
      makeResponse([makeApiGanttTask()]),
    );

    mountGantt({ canManage: false, status: 'active' });
    await flushPromises();
    await nextTick();

    const buttons = Array.from(document.body.querySelectorAll('button')).filter(
      (button) => button.textContent?.includes('设置前置'),
    );
    expect(buttons).toHaveLength(0);
  });

  it('项目非 active 时不显示设置前置按钮', async () => {
    mockedGetProjectGantt.mockResolvedValue(
      makeResponse([makeApiGanttTask()]),
    );

    mountGantt({ canManage: true, status: 'paused' });
    await flushPromises();
    await nextTick();

    const buttons = Array.from(document.body.querySelectorAll('button')).filter(
      (button) => button.textContent?.includes('设置前置'),
    );
    expect(buttons).toHaveLength(0);
  });
});

```

### apps/web/src/views/projects/gantt-mapping.ts
```
import type { ProjectGanttTask } from '../../api/projects';

export interface GanttTask {
  id: string;
  name: string;
  start: string;
  end: string;
  progress: number;
  dependencies: string;
  custom_class: string;
}

export interface UnscheduledTask {
  id: number;
  task_no: string;
  title: string;
}

export interface GanttMappingResult {
  tasks: GanttTask[];
  unscheduled: UnscheduledTask[];
}

function hasDate(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== '';
}

function taskProgress(task: ProjectGanttTask): number {
  if (task.status === 'accepted' || task.status === 'closed') {
    return 100;
  }
  return Number(task.progress) || 0;
}

function taskClass(task: ProjectGanttTask, today: string): string {
  if (task.status === 'accepted' || task.status === 'closed') {
    return 'gantt-done';
  }
  if (task.status === 'blocked') {
    return 'gantt-blocked';
  }
  if (task.due_date < today) {
    return 'gantt-overdue';
  }
  return 'gantt-normal';
}

export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function toGanttTasks(
  rows: ProjectGanttTask[],
  today: string,
): GanttMappingResult {
  const scheduledRows = rows.filter(
    (row) => hasDate(row.start_date) && hasDate(row.due_date),
  );
  const scheduledIds = new Set(scheduledRows.map((row) => row.id));

  const tasks: GanttTask[] = scheduledRows.map((row) => ({
    id: String(row.id),
    name: `${row.title}（${row.owner_name}）`,
    start: row.start_date,
    end: row.due_date,
    progress: taskProgress(row),
    dependencies:
      row.predecessor_task_id !== null &&
      scheduledIds.has(row.predecessor_task_id)
        ? String(row.predecessor_task_id)
        : '',
    custom_class: taskClass(row, today),
  }));

  const unscheduled: UnscheduledTask[] = rows
    .filter((row) => !hasDate(row.start_date) || !hasDate(row.due_date))
    .map((row) => ({
      id: row.id,
      task_no: row.task_no,
      title: row.title,
    }));

  return { tasks, unscheduled };
}

const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

function pickDateTimePart(
  parts: Intl.DateTimeFormatPart[],
  type: string,
): string {
  return parts.find((part) => part.type === type)?.value ?? '';
}

/** 把 Date 转成 YYYY-MM-DD（按 Asia/Shanghai 展示）。 */
export function formatGanttDate(date: Date): string {
  const parts = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);

  return `${pickDateTimePart(parts, 'year')}-${pickDateTimePart(parts, 'month')}-${pickDateTimePart(parts, 'day')}`;
}

/** 把 frappe-gantt 的排他 end 转成包含日 dueDate。 */
export function ganttEndToDueDate(end: Date): string {
  return formatGanttDate(new Date(end.getTime() - MILLISECONDS_PER_DAY));
}

/** 判断任务条是否锁定（已验收/已取消）。 */
export function isGanttTaskLocked(status: string): boolean {
  return status === 'accepted' || status === 'cancelled';
}

/** 判断任务是否可直接 PATCH 日期（仅 draft）。 */
export function canDirectPatchDates(status: string): boolean {
  return status === 'draft';
}

```

### apps/web/src/views/projects/gantt-mapping.spec.ts
```
import { describe, expect, it } from 'vitest';
import {
  canDirectPatchDates,
  escapeHtml,
  formatGanttDate,
  ganttEndToDueDate,
  isGanttTaskLocked,
  toGanttTasks,
} from './gantt-mapping';
import type { ProjectGanttTask } from '../../api/projects';

function makeRow(overrides: Partial<ProjectGanttTask> = {}): ProjectGanttTask {
  return {
    id: 100,
    task_no: 'T-001',
    title: '任务A',
    owner_id: 10,
    owner_name: '张三',
    status: 'active',
    progress: 50,
    start_date: '2025-01-01',
    due_date: '2025-01-15',
    predecessor_task_id: null,
    predecessor_lag_days: 0,
    ...overrides,
  };
}

describe('toGanttTasks', () => {
  it('正常映射：日期完整、前置在列表、进度取字段值', () => {
    const rows: ProjectGanttTask[] = [
      makeRow({
        id: 100,
        title: '实现登录接口',
        owner_name: '张三',
        status: 'active',
        progress: 50,
        start_date: '2025-01-01',
        due_date: '2025-01-15',
      }),
      makeRow({
        id: 101,
        task_no: 'T-002',
        title: '实现鉴权接口',
        owner_name: '李四',
        status: 'todo',
        progress: 0,
        start_date: '2025-01-16',
        due_date: '2025-01-20',
        predecessor_task_id: 100,
        predecessor_lag_days: 2,
      }),
    ];

    const result = toGanttTasks(rows, '2025-01-10');

    expect(result.tasks).toHaveLength(2);
    expect(result.unscheduled).toHaveLength(0);
    expect(result.tasks[0]).toMatchObject({
      id: '100',
      name: '实现登录接口（张三）',
      start: '2025-01-01',
      end: '2025-01-15',
      progress: 50,
      dependencies: '',
      custom_class: 'gantt-normal',
    });
    expect(result.tasks[1]).toMatchObject({
      id: '101',
      name: '实现鉴权接口（李四）',
      dependencies: '100',
    });
  });

  it('缺日期任务进 unscheduled', () => {
    const rows: ProjectGanttTask[] = [
      makeRow({ start_date: '' }),
    ];

    const result = toGanttTasks(rows, '2025-01-10');

    expect(result.tasks).toHaveLength(0);
    expect(result.unscheduled).toHaveLength(1);
    expect(result.unscheduled[0]).toMatchObject({
      id: 100,
      task_no: 'T-001',
      title: '任务A',
    });
  });

  it('前置任务不在可排期列表时不写依赖', () => {
    const rows: ProjectGanttTask[] = [
      makeRow(),
      makeRow({
        id: 101,
        predecessor_task_id: 999,
      }),
    ];

    const result = toGanttTasks(rows, '2025-01-10');
    const task = result.tasks.find((item) => item.id === '101');

    expect(task?.dependencies).toBe('');
  });

  it('已验收任务 progress=100、class=gantt-done', () => {
    const result = toGanttTasks(
      [makeRow({ status: 'accepted', progress: 80 })],
      '2025-01-10',
    );

    expect(result.tasks[0]?.progress).toBe(100);
    expect(result.tasks[0]?.custom_class).toBe('gantt-done');
  });

  it('阻塞任务 class=gantt-blocked', () => {
    const result = toGanttTasks(
      [
        makeRow({
          status: 'blocked',
          due_date: '2025-01-03',
        }),
      ],
      '2025-01-10',
    );

    expect(result.tasks[0]?.custom_class).toBe('gantt-blocked');
  });

  it('逾期任务 class=gantt-overdue', () => {
    const result = toGanttTasks(
      [
        makeRow({
          status: 'active',
          due_date: '2025-01-09',
        }),
      ],
      '2025-01-10',
    );

    expect(result.tasks[0]?.custom_class).toBe('gantt-overdue');
  });

  it('end == today 不算逾期', () => {
    const result = toGanttTasks(
      [
        makeRow({
          status: 'active',
          due_date: '2025-01-10',
        }),
      ],
      '2025-01-10',
    );

    expect(result.tasks[0]?.custom_class).toBe('gantt-normal');
  });

  it('name 格式为「标题（负责人）」', () => {
    const result = toGanttTasks(
      [makeRow({ title: '任务A', owner_name: '张三' })],
      '2025-01-10',
    );

    expect(result.tasks[0]?.name).toBe('任务A（张三）');
  });
});

describe('escapeHtml', () => {
  it('转义 & < > " \'', () => {
    const input = '<script>alert("x&y")</script>';

    expect(escapeHtml(input)).toBe(
      '&lt;script&gt;alert(&quot;x&amp;y&quot;)&lt;/script&gt;',
    );
  });

  it('标题含 <script> 时 popup 输出被转义', () => {
    const result = toGanttTasks(
      [
        makeRow({
          title: '<script>alert(1)</script>',
          owner_name: '张三',
        }),
      ],
      '2025-01-10',
    );
    const task = result.tasks[0];
    if (!task) throw new Error('未映射任务');

    const escaped = escapeHtml(task.name);

    expect(escaped).not.toContain('<script>');
    expect(escaped).toContain('&lt;script&gt;');
  });
});

describe('formatGanttDate', () => {
  it('把 Date 转成 YYYY-MM-DD', () => {
    expect(formatGanttDate(new Date('2025-03-01T00:00:00+08:00'))).toBe(
      '2025-03-01',
    );
  });
});

describe('ganttEndToDueDate', () => {
  it('把排他 end 转成包含日 dueDate', () => {
    expect(ganttEndToDueDate(new Date('2025-03-11T00:00:00+08:00'))).toBe(
      '2025-03-10',
    );
  });
});

describe('isGanttTaskLocked', () => {
  it('accepted 返回 true', () => {
    expect(isGanttTaskLocked('accepted')).toBe(true);
  });

  it('cancelled 返回 true', () => {
    expect(isGanttTaskLocked('cancelled')).toBe(true);
  });

  it('active 返回 false', () => {
    expect(isGanttTaskLocked('active')).toBe(false);
  });
});

describe('canDirectPatchDates', () => {
  it('draft 返回 true', () => {
    expect(canDirectPatchDates('draft')).toBe(true);
  });

  it('todo 返回 false', () => {
    expect(canDirectPatchDates('todo')).toBe(false);
  });

  it('active 返回 false', () => {
    expect(canDirectPatchDates('active')).toBe(false);
  });
});

```

### apps/web/src/api/projects.ts
```
import { get, patch, post, del, put } from './client';

export type ProjectStatus = 'active' | 'paused' | 'completed' | 'cancelled';

export interface ProjectSummary {
  id: number;
  code: string;
  name: string;
  description: string;
  difficulty: string;
  priority: string;
  status: ProjectStatus;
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

export interface ProjectMember {
  user_id: number;
  display_name: string;
  member_role: 'member' | 'observer';
  is_pm: boolean;
  open_task_count: number;
}

export interface ProjectDetail extends ProjectSummary {
  deliverables: Array<{ text: string; done: boolean }>;
  paused_at: string | null;
  created_at: string;
  members: ProjectMember[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function asRecord(value: unknown): Record<string, unknown> {
  return isRecord(value) ? value : {};
}

function asRecordList(value: unknown): Array<Record<string, unknown>> {
  return Array.isArray(value) ? value.filter(isRecord) : [];
}

function toNumber(value: unknown): number {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function toNullableNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function toText(value: unknown): string {
  if (typeof value === 'string') return value;
  if (value === null || value === undefined) return '';
  return String(value);
}

function toNullableText(value: unknown): string | null {
  if (value === null || value === undefined || value === '') return null;
  return String(value);
}

function toBoolean(value: unknown): boolean {
  return Boolean(value);
}

function asProjectStatus(value: unknown): ProjectStatus {
  const status = toText(value);
  if (
    status === 'active' ||
    status === 'paused' ||
    status === 'completed' ||
    status === 'cancelled'
  ) {
    return status;
  }
  return 'active';
}

function asMemberRole(value: unknown): ProjectMember['member_role'] {
  return toText(value) === 'observer' ? 'observer' : 'member';
}

function normalizeProjectSummary(row: Record<string, unknown>): ProjectSummary {
  return {
    id: toNumber(row.id),
    code: toText(row.code),
    name: toText(row.name),
    description: toText(row.description),
    difficulty: toText(row.difficulty),
    priority: toText(row.priority),
    status: asProjectStatus(row.status),
    pm_id: toNumber(row.pm_id),
    pm_name: toText(row.pm_name),
    member_count: toNumber(row.member_count),
    task_total: toNumber(row.task_total),
    task_accepted: toNumber(row.task_accepted),
    progress: toNumber(row.progress),
    plan_start: toNullableText(row.plan_start),
    plan_end: toNullableText(row.plan_end),
    can_manage: toBoolean(row.can_manage),
    show_points: toBoolean(row.show_points),
  };
}

function normalizeProjectDetail(row: Record<string, unknown>): ProjectDetail {
  return {
    ...normalizeProjectSummary(row),
    deliverables: asRecordList(row.deliverables).map((item) => ({
      text: toText(item.text),
      done: toBoolean(item.done),
    })),
    paused_at: toNullableText(row.paused_at),
    created_at: toText(row.created_at),
    members: asRecordList(row.members).map((member) => ({
      user_id: toNumber(member.user_id),
      display_name: toText(member.display_name),
      member_role: asMemberRole(member.member_role),
      is_pm: toBoolean(member.is_pm),
      open_task_count: toNumber(member.open_task_count),
    })),
  };
}

export async function listProjects(params?: {
  status?: string;
  keyword?: string;
}): Promise<ProjectSummary[]> {
  const response = await get<{ items: ProjectSummary[] }>('/projects', {
    query: params,
  });
  return response.items.map((item) =>
    normalizeProjectSummary(asRecord(item)),
  );
}

export async function getProject(id: string | number): Promise<ProjectDetail> {
  const row = await get<ProjectDetail>(
    `/projects/${encodeURIComponent(String(id))}`,
  );
  return normalizeProjectDetail(asRecord(row));
}

export interface ProjectTask {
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

export interface ProjectStatusLog {
  id: number;
  from_status: string;
  to_status: string;
  reason: string;
  actor_id: number;
  actor_name: string;
  created_at: string;
}

function normalizeProjectTask(row: Record<string, unknown>): ProjectTask {
  return {
    id: toNumber(row.id),
    task_no: toText(row.task_no),
    title: toText(row.title),
    category: toText(row.category),
    owner_id: toNumber(row.owner_id),
    owner_name: toText(row.owner_name),
    status: toText(row.status),
    progress: toNumber(row.progress),
    start_date: toText(row.start_date),
    due_date: toText(row.due_date),
    plan_days: toNumber(row.plan_days),
    fixed_points: toNullableNumber(row.fixed_points),
    predecessor_task_id: toNullableNumber(row.predecessor_task_id),
    predecessor_lag_days: toNumber(row.predecessor_lag_days),
  };
}

function normalizeProjectStatusLog(
  row: Record<string, unknown>,
): ProjectStatusLog {
  return {
    id: toNumber(row.id),
    from_status: toText(row.from_status),
    to_status: toText(row.to_status),
    reason: toText(row.reason),
    actor_id: toNumber(row.actor_id),
    actor_name: toText(row.actor_name),
    created_at: toText(row.created_at),
  };
}

export async function listProjectTasks(
  id: string,
): Promise<{ items: ProjectTask[] }> {
  const response = await get<{ items: unknown }>(
    `/projects/${encodeURIComponent(id)}/tasks`,
  );
  return {
    items: asRecordList(response.items).map((item) =>
      normalizeProjectTask(item),
    ),
  };
}

export async function listProjectStatusLogs(
  id: string,
): Promise<{ items: ProjectStatusLog[] }> {
  const response = await get<{ items: unknown }>(
    `/projects/${encodeURIComponent(id)}/status-logs`,
  );
  return {
    items: asRecordList(response.items).map((item) =>
      normalizeProjectStatusLog(item),
    ),
  };
}

export interface ProjectDeliverable {
  text: string;
  done: boolean;
}

export type ProjectDifficulty = 'S' | 'M' | 'L' | 'XL';
export type ProjectPriority = 'P0' | 'P1' | 'P2' | 'P3';

export interface MemberOption {
  id: number;
  display_name: string;
}

export interface ProjectCreatePayload {
  name: string;
  description?: string;
  difficulty?: ProjectDifficulty;
  priority?: ProjectPriority;
  pm_id: number;
  member_ids?: number[];
  deliverables?: string[];
}

export interface ProjectUpdatePayload {
  name?: string;
  description?: string;
  difficulty?: ProjectDifficulty;
  priority?: ProjectPriority;
  deliverables?: ProjectDeliverable[];
  pm_id?: number;
}

function normalizeMemberOption(row: Record<string, unknown>): MemberOption {
  return {
    id: toNumber(row.id),
    display_name: toText(row.display_name),
  };
}

export async function listMemberOptions(): Promise<MemberOption[]> {
  const response = await get<{ items: unknown }>('/projects/member-options');
  return asRecordList(response.items).map((item) =>
    normalizeMemberOption(item),
  );
}

export async function createProject(
  payload: ProjectCreatePayload,
): Promise<ProjectDetail> {
  const row = await post<ProjectDetail>('/projects', { body: payload });
  return normalizeProjectDetail(asRecord(row));
}

export async function updateProject(
  id: number,
  payload: ProjectUpdatePayload,
): Promise<ProjectDetail> {
  const row = await patch<ProjectDetail>(
    `/projects/${encodeURIComponent(String(id))}`,
    { body: payload },
  );
  return normalizeProjectDetail(asRecord(row));
}

export interface AddProjectMemberPayload {
  user_id: number;
  member_role?: 'member' | 'observer';
}

export interface ProjectStatusResult {
  project: ProjectDetail;
  shifted_task_ids?: number[];
  needs_manual_adjust?: number[];
  shift_workdays?: number;
  cancelled_task_ids?: number[];
}

function toNumberList(value: unknown): number[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => toNumber(item));
}

function normalizeProjectStatusResult(
  row: Record<string, unknown>,
): ProjectStatusResult {
  const result: ProjectStatusResult = {
    project: normalizeProjectDetail(asRecord(row.project)),
  };

  if (Array.isArray(row.shifted_task_ids)) {
    result.shifted_task_ids = toNumberList(row.shifted_task_ids);
  }
  if (Array.isArray(row.needs_manual_adjust)) {
    result.needs_manual_adjust = toNumberList(row.needs_manual_adjust);
  }
  if (Array.isArray(row.cancelled_task_ids)) {
    result.cancelled_task_ids = toNumberList(row.cancelled_task_ids);
  }
  if (
    row.shift_workdays !== undefined &&
    row.shift_workdays !== null &&
    row.shift_workdays !== ''
  ) {
    result.shift_workdays = toNumber(row.shift_workdays);
  }

  return result;
}

export async function deleteProject(id: number): Promise<void> {
  await del<void>(`/projects/${encodeURIComponent(String(id))}`);
}

export async function addProjectMember(
  id: number,
  payload: AddProjectMemberPayload,
): Promise<ProjectDetail> {
  const row = await post<ProjectDetail>(
    `/projects/${encodeURIComponent(String(id))}/members`,
    { body: payload },
  );
  return normalizeProjectDetail(asRecord(row));
}

export async function removeProjectMember(
  id: number,
  userId: number,
): Promise<void> {
  await del<void>(
    `/projects/${encodeURIComponent(String(id))}/members/${encodeURIComponent(String(userId))}`,
  );
}

export async function completeProject(
  id: number,
  reason?: string,
): Promise<ProjectDetail> {
  const body = reason === undefined ? { reason: '项目完成' } : { reason };
  const row = await post<ProjectDetail>(
    `/projects/${encodeURIComponent(String(id))}/complete`,
    { body },
  );
  return normalizeProjectDetail(asRecord(row));
}

export async function reopenProject(
  id: number,
  reason: string,
): Promise<ProjectDetail> {
  const row = await post<ProjectDetail>(
    `/projects/${encodeURIComponent(String(id))}/reopen`,
    { body: { reason } },
  );
  return normalizeProjectDetail(asRecord(row));
}

export async function pauseProject(
  id: number,
  reason: string,
): Promise<ProjectDetail> {
  const row = await post<ProjectDetail>(
    `/projects/${encodeURIComponent(String(id))}/pause`,
    { body: { reason } },
  );
  return normalizeProjectDetail(asRecord(row));
}

export async function resumeProject(
  id: number,
  reason: string,
): Promise<ProjectStatusResult> {
  const row = await post<ProjectStatusResult>(
    `/projects/${encodeURIComponent(String(id))}/resume`,
    { body: { reason } },
  );
  return normalizeProjectStatusResult(asRecord(row));
}

export async function cancelProject(
  id: number,
  reason: string,
): Promise<ProjectStatusResult> {
  const row = await post<ProjectStatusResult>(
    `/projects/${encodeURIComponent(String(id))}/cancel`,
    { body: { reason } },
  );
  return normalizeProjectStatusResult(asRecord(row));
}

export interface ProjectGanttTask {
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

export interface ProjectGanttResponse {
  project: {
    id: number;
    code: string;
    name: string;
    status: string;
  };
  can_manage: boolean;
  tasks: ProjectGanttTask[];
}

export function getProjectGantt(
  projectId: string | number,
): Promise<ProjectGanttResponse> {
  return get<ProjectGanttResponse>(
    `/projects/${encodeURIComponent(String(projectId))}/gantt`,
  );
}

export interface SetPredecessorResult {
  taskId: number;
  predecessorTaskId: number | null;
  predecessorLagDays: number;
}

interface SetPredecessorApiRow {
  task_id: number;
  predecessor_task_id: number | null;
  predecessor_lag_days: number;
}

export function setTaskPredecessor(
  projectId: string,
  taskId: string,
  predecessorTaskId: number,
  lagDays: number,
): Promise<SetPredecessorResult> {
  return put<SetPredecessorApiRow>(
    `/projects/${encodeURIComponent(projectId)}/tasks/${encodeURIComponent(taskId)}/predecessor`,
    {
      body: {
        predecessor_task_id: predecessorTaskId,
        lag_days: lagDays,
      },
    },
  ).then((row) => ({
    taskId: row.task_id,
    predecessorTaskId: row.predecessor_task_id,
    predecessorLagDays: row.predecessor_lag_days,
  }));
}

export function clearTaskPredecessor(
  projectId: string,
  taskId: string,
): Promise<SetPredecessorResult> {
  return put<SetPredecessorApiRow>(
    `/projects/${encodeURIComponent(projectId)}/tasks/${encodeURIComponent(taskId)}/predecessor`,
    {
      body: {
        predecessor_task_id: null,
      },
    },
  ).then((row) => ({
    taskId: row.task_id,
    predecessorTaskId: row.predecessor_task_id,
    predecessorLagDays: row.predecessor_lag_days,
  }));
}

```

### apps/web/src/api/cycle-change.ts
```
import { get, post } from './client';

export type CycleChangeStatus = 'pending' | 'approved' | 'rejected';

export interface CycleChangeRequest {
  id: string;
  taskId: string;
  reason: string;
  before: { startDate: string; dueDate: string; planDays: number };
  after: { startDate: string; dueDate: string; planDays: number };
  status: CycleChangeStatus;
  countNo: number;
  createdAt: string;
}

interface CycleChangeApiRow {
  id: number;
  task_id: number;
  reason: string;
  before: { startDate?: string; dueDate?: string; planDays?: number };
  after: { startDate?: string; dueDate?: string; planDays?: number };
  status: CycleChangeStatus;
  count_no: number;
  created_at: string;
}

function toRequest(row: CycleChangeApiRow): CycleChangeRequest {
  return {
    id: String(row.id),
    taskId: String(row.task_id),
    reason: row.reason,
    before: {
      startDate: row.before?.startDate ?? '',
      dueDate: row.before?.dueDate ?? '',
      planDays: Number(row.before?.planDays ?? 0),
    },
    after: {
      startDate: row.after?.startDate ?? '',
      dueDate: row.after?.dueDate ?? '',
      planDays: Number(row.after?.planDays ?? 0),
    },
    status: row.status,
    countNo: row.count_no,
    createdAt: row.created_at,
  };
}

export function createCycleChangeRequest(
  taskId: string,
  payload: {
    reason: string;
    newStartDate?: string;
    newDueDate?: string;
    newPlanDays?: number;
  },
): Promise<CycleChangeRequest> {
  return post<CycleChangeApiRow>('/cycle-change/requests', {
    body: {
      taskId: Number(taskId),
      reason: payload.reason,
      ...(payload.newStartDate ? { newStartDate: payload.newStartDate } : {}),
      ...(payload.newDueDate ? { newDueDate: payload.newDueDate } : {}),
      ...(payload.newPlanDays !== undefined
        ? { newPlanDays: payload.newPlanDays }
        : {}),
    },
  }).then(toRequest);
}

export async function getCycleChangeRequests(
  taskId: string,
): Promise<CycleChangeRequest[]> {
  const response = await get<{ items: CycleChangeApiRow[] }>(
    '/cycle-change/requests',
    { query: { taskId, page: 1, pageSize: 50 } },
  );
  return (response.items ?? []).map(toRequest);
}

export function directAdjustCycle(
  taskId: string,
  payload: {
    reason: string;
    newStartDate: string;
    newDueDate: string;
    newPlanDays: number;
  },
): Promise<CycleChangeRequest> {
  return post<CycleChangeApiRow>('/cycle-change/direct-adjust', {
    body: {
      taskId: Number(taskId),
      reason: payload.reason,
      newStartDate: payload.newStartDate,
      newDueDate: payload.newDueDate,
      newPlanDays: payload.newPlanDays,
    },
  }).then(toRequest);
}

```

### apps/web/src/api/tasks.ts
```
import { get, patch, post } from './client';

export interface Task {
  id: number;
  taskNo: string;
  title: string;
  status: string;
  priority: string;
  dueDate: string;
  progress: number;
  category: string;
  planDays: number;
  ownerName: string;
  periodMonth: string;
}

interface TaskApiRow {
  id: number;
  task_no: string;
  title: string;
  status: string;
  priority: string;
  due_date: string;
  progress: number;
  category: string;
  plan_days: number;
  owner_name: string;
  period_month: string;
}

interface TaskListResponse {
  items: TaskApiRow[];
  page: number;
  pageSize: number;
  total: number;
}

export interface TaskListParams {
  page?: number;
  pageSize?: number;
  sort?: string;
  status?: string;
  month?: string;
}

export interface TaskOwnerOption {
  id: number;
  displayName: string;
  orgUnitName: string | null;
  roles: string[];
}

interface TaskOwnerOptionRow {
  id: number;
  display_name: string;
  org_unit_name: string | null;
  roles: string[];
}

interface TaskOwnerOptionsResponse {
  items: TaskOwnerOptionRow[];
}

export interface TaskDetail extends Task {
  ownerId: number;
  startDate: string;
  fixedPoints: number;
  isCrossMonth: boolean;
  dod?: Array<{ name: string; criteria: string; evidence: string }>;
  monthAllocs?: Array<{
    month: string;
    planDays: number;
    prepaidPoints: number;
  }>;
  blockedReason?: string;
  blockedFollowUpDate?: string;
}

interface TaskDetailApiRow extends TaskApiRow {
  owner_id: number;
  start_date: string;
  fixed_points: number;
  is_cross_month: boolean;
  dod?: Array<{ name: string; criteria: string; evidence: string }>;
  month_allocs?: Array<{
    month: string;
    plan_days: number;
    prepaid_points: number;
  }>;
  blocked_reason?: string;
  blocked_follow_up_date?: string;
}

function toTask(row: TaskApiRow): Task {
  return {
    id: row.id,
    taskNo: row.task_no,
    title: row.title,
    status: row.status,
    priority: row.priority,
    dueDate: row.due_date,
    progress: row.progress,
    category: row.category,
    planDays: row.plan_days,
    ownerName: row.owner_name,
    periodMonth: row.period_month,
  };
}

function toTaskDetail(row: TaskDetailApiRow): TaskDetail {
  return {
    ...toTask(row),
    ownerId: row.owner_id,
    startDate: row.start_date,
    fixedPoints: row.fixed_points,
    isCrossMonth: row.is_cross_month,
    ...(row.dod ? { dod: row.dod } : {}),
    ...(row.month_allocs
      ? {
          monthAllocs: row.month_allocs.map((alloc) => ({
            month: alloc.month,
            planDays: alloc.plan_days,
            prepaidPoints: alloc.prepaid_points,
          })),
        }
      : {}),
    ...(row.blocked_reason ? { blockedReason: row.blocked_reason } : {}),
    ...(row.blocked_follow_up_date
      ? { blockedFollowUpDate: row.blocked_follow_up_date }
      : {}),
  };
}

function toOwnerOption(row: TaskOwnerOptionRow): TaskOwnerOption {
  return {
    id: row.id,
    displayName: row.display_name,
    orgUnitName: row.org_unit_name,
    roles: row.roles,
  };
}

export async function listMyTasks(
  params: TaskListParams = {},
): Promise<{ items: Task[]; page: number; pageSize: number; total: number }> {
  const response = await get<TaskListResponse>('/tasks', {
    query: {
      owner: 'me',
      page: params.page ?? 1,
      pageSize: params.pageSize ?? 20,
      sort: params.sort ?? '-due_date',
      status: params.status,
      month: params.month,
    },
  });
  return {
    items: response.items.map(toTask),
    page: response.page,
    pageSize: response.pageSize,
    total: response.total,
  };
}

export async function listTasks(
  params: TaskListParams & { owner?: 'me' | 'all' } = {},
): Promise<{ items: Task[]; page: number; pageSize: number; total: number }> {
  const query: Record<string, string | number | boolean | undefined | null> = {
    page: params.page ?? 1,
    pageSize: params.pageSize ?? 20,
    sort: params.sort ?? '-due_date',
    status: params.status,
    month: params.month,
  };
  // owner 缺省或为 'all' 时，不带 owner 查询参数，由后端返回当前用户有权限看到的全部任务；
  // 仅当显式传 owner: 'me' 时，限制为我的任务。
  if (params.owner === 'me') {
    query.owner = 'me';
  }
  const response = await get<TaskListResponse>('/tasks', { query });
  return {
    items: response.items.map(toTask),
    page: response.page,
    pageSize: response.pageSize,
    total: response.total,
  };
}

export async function getTask(id: string): Promise<Task> {
  const row = await get<TaskApiRow>(`/tasks/${encodeURIComponent(id)}`);
  return toTask(row);
}

export async function getTaskDetail(id: string): Promise<TaskDetail> {
  const row = await get<TaskDetailApiRow>(`/tasks/${encodeURIComponent(id)}`);
  return toTaskDetail(row);
}

export function updateProgress(id: string, progress: number): Promise<Task> {
  return post<TaskApiRow>(`/tasks/${encodeURIComponent(id)}/progress`, {
    body: { progress },
  }).then(toTask);
}

export function transitionTask(
  id: string,
  to: string,
  reason?: string,
): Promise<Task> {
  return post<TaskApiRow>(`/tasks/${encodeURIComponent(id)}/transition`, {
    body: reason ? { to, reason } : { to },
  }).then(toTask);
}

export function blockTask(
  id: string,
  reason: string,
  followUpDate: string,
): Promise<Task> {
  return post<TaskApiRow>(`/tasks/${encodeURIComponent(id)}/block`, {
    body: { reason, follow_up_date: followUpDate },
  }).then(toTask);
}

export function unblockTask(id: string): Promise<Task> {
  return post<TaskApiRow>(`/tasks/${encodeURIComponent(id)}/transition`, {
    body: { to: 'active' },
  }).then(toTask);
}

export function submitForAcceptance(id: string): Promise<Task> {
  return post<TaskApiRow>(`/tasks/${encodeURIComponent(id)}/transition`, {
    body: { to: 'pending' },
  }).then(toTask);
}

export async function listOwnerOptions(): Promise<TaskOwnerOption[]> {
  const response = await get<TaskOwnerOptionsResponse>('/tasks/owner-options');
  return response.items.map(toOwnerOption);
}

export interface CreateTaskInput {
  title: string;
  category: string;
  workTypeCode: string;
  priority: string;
  ownerId: number;
  startDate: string;
  dueDate: string;
  planDays: number;
  dod: Array<{ deliverable: string; criteria: string; evidenceReq: string }>;
  isCrossMonth: boolean;
  monthAllocs?: Array<{ month: string; planDays: number }>;
}

export function createTask(input: CreateTaskInput): Promise<Task> {
  return post<TaskApiRow>('/tasks', {
    body: {
      title: input.title,
      category: input.category,
      work_type_code: input.workTypeCode,
      priority: input.priority,
      owner_id: input.ownerId,
      start_date: input.startDate,
      due_date: input.dueDate,
      plan_days: input.planDays,
      dod: input.dod.map((item) => ({
        name: item.deliverable,
        criteria: item.criteria,
        evidence: item.evidenceReq,
      })),
      is_cross_month: input.isCrossMonth,
      ...(input.monthAllocs
        ? {
            month_allocs: input.monthAllocs.map((item) => ({
              month: item.month,
              plan_days: item.planDays,
            })),
          }
        : {}),
    },
  }).then(toTask);
}

export function updateTaskDates(
  id: string,
  payload: { startDate: string; dueDate: string },
): Promise<Task> {
  return patch<TaskApiRow>(`/tasks/${encodeURIComponent(id)}`, {
    body: {
      start_date: payload.startDate,
      due_date: payload.dueDate,
    },
  }).then(toTask);
}

```

### apps/web/src/types/frappe-gantt.d.ts
```
declare module 'frappe-gantt' {
  export interface FrappeGanttTask {
    id: string;
    name: string;
    start: string;
    end: string;
    progress: number;
    dependencies?: string;
    custom_class?: string;
  }

  export interface FrappeGanttOptions {
    view_mode?: 'Day' | 'Week' | 'Month';
    readonly?: boolean;
    language?: string;
    on_click?: (task: FrappeGanttTask) => void;
    on_date_change?: (
      task: FrappeGanttTask,
      start: Date,
      end: Date,
    ) => void | Promise<void>;
    custom_popup_html?: (task: FrappeGanttTask) => string;
    popup?: (task: FrappeGanttTask) => string;
  }

  export default class Gantt {
    constructor(
      element: HTMLElement | string,
      tasks: FrappeGanttTask[],
      options?: FrappeGanttOptions,
    );
    change_view_mode(mode: 'Day' | 'Week' | 'Month'): void;
  }
}

declare module '*frappe-gantt/dist/frappe-gantt.css';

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

### docs/specs/PRJ-06B.md
```
# PRJ-06B 前端规格：甘特图 FS 前置设置与手动拖动调整周期

## 1 目标与范围

本任务在 PRJ-06A 已完成的只读甘特图基础上，开放两类交互：

1. **设置/清除 FS 前置与延期**：调用 PRJ-04B 已建好的 `PUT /projects/:id/tasks/:taskId/predecessor` 接口。`can_manage` 且项目 `active` 时，在甘特图下方提供「任务前置关系」列表，每行有「设置前置」链接按钮，用 `el-dialog + el-select` 选前置任务（同项目未取消任务、不含自身），延期 0～5。
2. **手动拖动调整周期**：复用现有周期变更接口，不新增后端接口。拖动后按任务状态三选一：
   - a) 任务处于 `draft` 状态 → 直接 `PATCH /tasks/:id`；
   - b) 否则若 `hasPermission('cycle.adjust')` → 弹「调整周期」弹窗 → `POST /cycle-change/direct-adjust`；
   - c) 否则 → 弹「申请周期变更」弹窗 → `createCycleChangeRequest`。

**不在本任务内**：frappe-gantt 以外的拖线连前置；关键路径；资源平衡；后端接口改动。

**口径（不得改）**：
- 拖拽复用现有周期变更接口，不新增后端接口。
- 可拖拽条件：`props.canManage === true` 且项目 `status === 'active'`；否则 `readonly`。
- 已验收/已取消的任务条不可拖（`custom_class` 加 `gantt-locked`，`on_date_change` 里直接回滚）。
- 防抖：同一任务一次只处理一个拖拽（处理中忽略新的 `on_date_change` 并回滚）。
- 取消弹窗或任一请求失败 → `ElMessage.error(后端 message)` 并重新拉取甘特数据回滚条位置。
- 成功 → `ElMessage.success` 并重新拉取。
- 周期变更原因 trim 后少于 20 字时确认按钮禁用并提示还需 N 字（路径 b/c 的弹窗）；直接 PATCH 的路径 a 不需要原因。

## 2 要改/新建的文件清单

| 文件 | 操作 | 说明 |
|---|---|---|
| `apps/web/src/views/projects/ProjectGantt.vue` | 修改 | 接入拖拽回调、锁定样式、弹窗挂载、甘特图下方「任务前置关系」列表 |
| `apps/web/src/views/projects/ProjectGantt.spec.ts` | 修改 | 追加拖拽与前置列表相关用例 |
| `apps/web/src/views/projects/GanttAdjustDialog.vue` | 新建 | 周期调整/申请弹窗（b/c 两条路径共用） |
| `apps/web/src/views/projects/GanttAdjustDialog.spec.ts` | 新建 | 弹窗组件测试 |
| `apps/web/src/views/projects/GanttPredecessorDialog.vue` | 新建 | FS 前置设置弹窗 |
| `apps/web/src/views/projects/GanttPredecessorDialog.spec.ts` | 新建 | 前置弹窗组件测试 |
| `apps/web/src/views/projects/gantt-mapping.ts` | 修改 | 只追加纯函数（日期转换、锁定判断） |
| `apps/web/src/views/projects/gantt-mapping.spec.ts` | 修改 | 只追加用例 |
| `apps/web/src/api/projects.ts` | 修改 | 只追加 `setTaskPredecessor` / `clearTaskPredecessor` |
| `apps/web/src/api/cycle-change.ts` | 修改 | 只追加 `directAdjustCycle` 函数，不改已有 |
| `apps/web/src/api/tasks.ts` | 修改 | 只追加 `updateTaskDates`（已有函数中无可用者） |

**明确不准动**：后端所有文件、`apps/web/src/router/modules/rdw.ts`、`apps/web/src/views/projects/ProjectDetailView.vue`、`apps/web/src/views/projects/ProjectListView.vue`、`apps/web/src/api/client.ts`、`apps/web/src/utils/confirm.ts`。

## 3 现有代码原文摘录

### 3.1 周期变更接口（后端控制器原文）

出处：`apps/api/src/modules/cycle-change/cycle-change.controller.ts`

```typescript
@Controller('cycle-change')
export class CycleChangeController {
  constructor(private readonly cycleChangeService: CycleChangeService) {}

  @Post('requests')
  @RequirePerm('task.create')
  @HttpCode(201)
  create(
    @Body(new ZodValidationPipe(CreateCycleChangeSchema)) body: CreateBody,
    @Req() request: AuthedRequest,
  ) {
    return this.cycleChangeService.createRequest(request.user, body);
  }

  @Post('direct-adjust')
  @RequirePerm('cycle.adjust')
  @HttpCode(200)
  directAdjust(
    @Body(new ZodValidationPipe(DirectAdjustSchema)) body: CreateBody,
    @Req() request: AuthedRequest,
  ) {
    return this.cycleChangeService.directAdjust(request.user, body);
  }
}
```

### 3.2 周期变更 DTO（后端原文）

出处：`apps/api/src/modules/cycle-change/cycle-change.dto.ts`

```typescript
export const CreateCycleChangeSchema = z.object({
  taskId: z.number().int().positive(),
  reason: z.string().min(1).max(2000),
  newStartDate: dateSchema,
  newDueDate: dateSchema,
  newPlanDays: z.number().positive(),
  newMonthAlloc: z.array(monthAllocSchema).min(1).max(12).optional(),
});

export const DirectAdjustSchema = z.object({
  taskId: z.number().int().positive(),
  reason: z.string().min(1).max(2000),
  newStartDate: dateSchema,
  newDueDate: dateSchema,
  newPlanDays: z.number().positive(),
  newMonthAlloc: z.array(monthAllocSchema).min(1).max(12).optional(),
});
```

### 3.3 前端 cycle-change API（原文）

出处：`apps/web/src/api/cycle-change.ts`

```typescript
export function createCycleChangeRequest(
  taskId: string,
  payload: {
    reason: string;
    newStartDate?: string;
    newDueDate?: string;
    newPlanDays?: number;
  },
): Promise<CycleChangeRequest> {
  return post<CycleChangeApiRow>('/cycle-change/requests', {
    body: {
      taskId: Number(taskId),
      reason: payload.reason,
      ...(payload.newStartDate ? { newStartDate: payload.newStartDate } : {}),
      ...(payload.newDueDate ? { newDueDate: payload.newDueDate } : {}),
      ...(payload.newPlanDays !== undefined
        ? { newPlanDays: payload.newPlanDays }
        : {}),
    },
  }).then(toRequest);
}
```

### 3.4 任务更新接口（后端原文）

出处：`apps/api/src/modules/tasks/crud/tasks-crud.service.ts`

```typescript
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
```

**关键结论**：`PATCH /tasks/:id` 允许修改 `start_date` / `due_date` 的唯一状态是 **`draft`**。路径 a) 的判定条件是 **`task.status === 'draft'`**。

### 3.5 任务更新 DTO（后端原文）

出处：`apps/api/src/modules/tasks/crud/tasks-crud.dto.ts`

```typescript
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
```

### 3.6 前端 client 的 patch 函数（原文）

出处：`apps/web/src/api/client.ts`

```typescript
export function patch<T>(path: string, options?: RequestOptions): Promise<T> {
  return request<T>('PATCH', path, options);
}
```

### 3.7 前端 client 的 put 函数（原文）

出处：`apps/web/src/api/client.ts`

```typescript
export function put<T>(path: string, options?: RequestOptions): Promise<T> {
  return request<T>('PUT', path, options);
}
```

### 3.8 前端 tasks API 现有函数（原文）

出处：`apps/web/src/api/tasks.ts`

```typescript
export async function getTaskDetail(id: string): Promise<TaskDetail> {
  const row = await get<TaskDetailApiRow>(`/tasks/${encodeURIComponent(id)}`);
  return toTaskDetail(row);
}
```

**注意**：`apps/web/src/api/tasks.ts` 中**没有**现成的 `updateTaskDates` 函数。需要新增。

### 3.9 确认弹窗工具（原文）

出处：`apps/web/src/utils/confirm.ts`

```typescript
export async function confirmDanger(
  message: string,
  options?: ConfirmOptions,
): Promise<boolean> {
  return confirm(message, options, true);
}

export async function confirmAction(
  message: string,
  options?: ConfirmOptions,
): Promise<boolean> {
  return confirm(message, options, false);
}
```

### 3.10 「更多」下拉菜单写法（原文）

出处：`apps/web/src/views/TaskDetailView.vue` 第 546–552 行

```vue
<el-dropdown
  v-if="hasMoreActions"
  trigger="click"
  @command="handleCommand"
>
  <el-button size="small" :icon="MoreFilled">更多</el-button>
  <template #dropdown>
    <el-dropdown-menu>
      <el-dropdown-item v-if="canProgress" command="progress">
        更新进度
      </el-dropdown-item>
      <el-dropdown-item v-if="canBlock" command="block">
        标记阻塞
      </el-dropdown-item>
      <el-dropdown-item v-if="canCancel" command="cancel" divided>
        <span class="td-danger-item">取消任务</span>
      </el-dropdown-item>
    </el-dropdown-menu>
  </template>
</el-dropdown>
```

### 3.11 右侧属性面板写法（原文）

出处：`apps/web/src/views/support/SupportDetailView.vue`

```vue
<aside class="support-detail-aside">
  <section class="plane-card">
    <h2>属性</h2>
    <dl class="property-list">
      <div>
        <dt>状态</dt>
        <dd>
          <ElTag :type="statusMeta.type" effect="light">
            {{ statusMeta.label }}
          </ElTag>
        </dd>
      </div>
    </dl>
  </section>
</aside>
```

### 3.12 详情页布局写法（原文）

出处：`apps/web/src/views/support/SupportDetailView.vue`

```vue
<div class="support-detail-grid">
  <div class="support-detail-main">
    <!-- 左正文 -->
  </div>
  <aside class="support-detail-aside">
    <!-- 右侧属性 -->
  </aside>
</div>
```

### 3.13 el-dialog + el-form 写法（原文）

出处：`apps/web/src/views/TaskDetailView.vue`

```vue
<el-dialog
  v-model="cancelModalVisible"
  title="取消任务"
  width="420px"
  append-to-body
>
  <el-form class="td-dialog-form" label-position="top">
    <el-form-item label="取消原因（选填）">
      <el-input
        v-model="cancelReason"
        type="textarea"
        :rows="3"
        placeholder="可填写取消原因"
      />
    </el-form-item>
  </el-form>
  <template #footer>
    <el-button size="small" @click="cancelModalVisible = false">
      返回
    </el-button>
    <el-button
      size="small"
      type="danger"
      :loading="cancelSubmitting"
      @click="confirmCancel"
    >
      取消任务
    </el-button>
  </template>
</el-dialog>
```

### 3.14 权限判断写法（原文）

出处：`apps/web/src/views/TeamPlanView.vue` 第 23 行

```typescript
const { hasPermission } = usePermission();
```

出处：`apps/web/src/views/support/SupportDetailView.vue`

```typescript
import { usePermission } from '../../composables/usePermission';

const { hasPermission } = usePermission();
```

**注意**：本任务统一使用 `usePermission()` 返回的 `hasPermission`，不用 `sessionStore.hasPermission`。

### 3.15 错误消息提取写法（原文）

出处：`apps/web/src/views/TaskDetailView.vue`

```typescript
function messageOf(cause: unknown, fallback = '操作失败，请稍后重试'): string {
  return cause instanceof ApiError ? cause.message : fallback;
}
```

### 3.16 甘特数据接口响应（PRJ-04B 原文）

出处：`docs/specs/PRJ-04B.md` 第 4.2 节

```json
{
  "project": {
    "id": 1,
    "code": "PRJ-001",
    "name": "研发工作台",
    "status": "active"
  },
  "can_manage": true,
  "tasks": [
    {
      "id": 100,
      "task_no": "T-001",
      "title": "实现登录接口",
      "owner_id": 10,
      "owner_name": "张三",
      "status": "active",
      "progress": 50,
      "start_date": "2025-01-01",
      "due_date": "2025-01-15",
      "predecessor_task_id": null,
      "predecessor_lag_days": 0
    }
  ]
}
```

### 3.17 前置设置接口（PRJ-04B 原文）

出处：`docs/specs/PRJ-04B.md` 第 4.1 节

- **路径**：`/api/projects/:id/tasks/:taskId/predecessor`
- **方法**：PUT
- **请求体**：

```json
{
  "predecessor_task_id": 100,
  "lag_days": 2
}
```

- **响应 200**：

```json
{
  "task_id": 101,
  "predecessor_task_id": 100,
  "predecessor_lag_days": 2
}
```

### 3.18 前端周期变更原因字数规则（原文）

出处：`apps/web/AGENTS.md` 第 4 节

```
证据说明 <50 字时「提交验收」禁用并显示字数；周期变更原因 <20 字禁用并显示剩余次数（最多 3 次）。
```

**本任务执行口径**：路径 b/c 的弹窗中，原因 `trim()` 后少于 20 字时确认按钮禁用，并在输入框下方显示「还需 N 字」（N = 20 - 当前 trim 后字数）。路径 a 直接 PATCH 不需要原因。

## 4 接口与数据定义

### 4.1 前端 API 函数签名（新增）

#### 4.1.1 `apps/web/src/api/tasks.ts` 追加

```typescript
export function updateTaskDates(
  id: string,
  payload: { startDate: string; dueDate: string },
): Promise<Task> {
  return patch<TaskApiRow>(`/tasks/${encodeURIComponent(id)}`, {
    body: {
      start_date: payload.startDate,
      due_date: payload.dueDate,
    },
  }).then(toTask);
}
```

#### 4.1.2 `apps/web/src/api/cycle-change.ts` 追加

```typescript
export function directAdjustCycle(
  taskId: string,
  payload: {
    reason: string;
    newStartDate: string;
    newDueDate: string;
    newPlanDays: number;
  },
): Promise<CycleChangeRequest> {
  return post<CycleChangeApiRow>('/cycle-change/direct-adjust', {
    body: {
      taskId: Number(taskId),
      reason: payload.reason,
      newStartDate: payload.newStartDate,
      newDueDate: payload.newDueDate,
      newPlanDays: payload.newPlanDays,
    },
  }).then(toRequest);
}
```

#### 4.1.3 `apps/web/src/api/projects.ts` 追加

```typescript
export interface SetPredecessorResult {
  taskId: number;
  predecessorTaskId: number | null;
  predecessorLagDays: number;
}

interface SetPredecessorApiRow {
  task_id: number;
  predecessor_task_id: number | null;
  predecessor_lag_days: number;
}

export function setTaskPredecessor(
  projectId: string,
  taskId: string,
  predecessorTaskId: number,
  lagDays: number,
): Promise<SetPredecessorResult> {
  return put<SetPredecessorApiRow>(
    `/projects/${encodeURIComponent(projectId)}/tasks/${encodeURIComponent(taskId)}/predecessor`,
    {
      body: {
        predecessor_task_id: predecessorTaskId,
        lag_days: lagDays,
      },
    },
  ).then((row) => ({
    taskId: row.task_id,
    predecessorTaskId: row.predecessor_task_id,
    predecessorLagDays: row.predecessor_lag_days,
  }));
}

export function clearTaskPredecessor(
  projectId: string,
  taskId: string,
): Promise<SetPredecessorResult> {
  return put<SetPredecessorApiRow>(
    `/projects/${encodeURIComponent(projectId)}/tasks/${encodeURIComponent(taskId)}/predecessor`,
    {
      body: {
        predecessor_task_id: null,
      },
    },
  ).then((row) => ({
    taskId: row.task_id,
    predecessorTaskId: row.predecessor_task_id,
    predecessorLagDays: row.predecessor_lag_days,
  }));
}
```

### 4.2 错误码与中文文案

| 错误码 | HTTP 状态 | 中文文案 | 触发场景 |
|---|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 | 日期格式不对、lag_days 不在 0～5、reason 为空 |
| `VALIDATION_FAILED` | 400 | 不能把自己设为前置 | `predecessor_task_id === taskId` |
| `VALIDATION_FAILED` | 400 | 前置任务必须是本项目未取消的任务 | 前置任务不存在/不属于本项目/已取消 |
| `VALIDATION_FAILED` | 400 | 前置关系不能成环 | 沿前置链遇到当前任务 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 | 无 `cycle.adjust` 权限调 direct-adjust；无 `project.view` |
| `NOT_FOUND` | 404 | 项目不存在 | 项目不存在/已软删/不可见 |
| `NOT_FOUND` | 404 | 任务不存在 | 任务不存在或不属于该项目 |
| `RULE_TASK_STATE_INVALID` | 422 | 项目不是进行中 | 项目 status 不是 active |
| `RULE_TASK_STATE_INVALID` | 422 | 任务生效后开发周期字段已锁定，请通过周期变更调整 | 非 draft 任务直接 PATCH 日期 |

### 4.3 日期转换（frappe-gantt 1.4.0 语义）

frappe-gantt 1.4.0 的 `on_date_change(task, start, end)` 回调中：
- `start` 是 `Date` 对象，表示任务条的新开始日期（**包含日**）。
- `end` 是 `Date` 对象，表示任务条的新结束日期（**排他日**，即实际截止日 = `end - 1 天`）。

**转换规则**：
- `newStartDate = formatGanttDate(start)`（`YYYY-MM-DD`）
- `newDueDate = ganttEndToDueDate(end)`（`YYYY-MM-DD`）

**算例 1**：
- 输入：`start = new Date('2025-03-01T00:00:00+08:00')`，`end = new Date('2025-03-11T00:00:00+08:00')`
- 输出：`newStartDate = '2025-03-01'`，`newDueDate = '2025-03-10'`

**算例 2**：
- 输入：`start = new Date('2025-01-16T00:00:00+08:00')`，`end = new Date('2025-01-21T00:00:00+08:00')`
- 输出：`newStartDate = '2025-01-16'`，`newDueDate = '2025-01-20'`

### 4.4 纯函数（gantt-mapping.ts 追加）

```typescript
/** 把 Date 转成 YYYY-MM-DD（按本地时区 Asia/Shanghai）。 */
export function formatGanttDate(date: Date): string;

/** 把 frappe-gantt 的排他 end 转成包含日 dueDate。 */
export function ganttEndToDueDate(end: Date): string;

/** 判断任务条是否锁定（已验收/已取消）。 */
export function isGanttTaskLocked(status: string): boolean;

/** 判断任务是否可直接 PATCH 日期（仅 draft）。 */
export function canDirectPatchDates(status: string): boolean;
```

## 5 页面结构与交互

### 5.1 ProjectGantt.vue 页面结构

```
<section class="project-gantt">
  <header class="project-gantt-head">
    <div>
      <h1>{{ project.name }} · 甘特图</h1>
      <p class="project-gantt-subtitle">{{ project.code }} · {{ statusLabel }}</p>
    </div>
  </header>

  <el-skeleton v-if="loading" :rows="6" animated />
  <el-result v-else-if="error" icon="error" title="加载失败" :sub-title="error">
    <template #extra>
      <el-button type="primary" @click="load">重试</el-button>
    </template>
  </el-result>
  <el-empty v-else-if="tasks.length === 0" description="暂无任务数据" />

  <template v-else>
    <div class="project-gantt-grid">
      <div class="project-gantt-main">
        <div ref="ganttContainer" class="gantt-container"></div>

        <!-- 任务前置关系列表（甘特图下方） -->
        <section class="plane-card project-gantt-predecessors">
          <h2>任务前置关系</h2>
          <el-table :data="tasks" size="small">
            <el-table-column prop="taskNo" label="任务" min-width="120" />
            <el-table-column label="前置任务" min-width="160">
              <template #default="{ row }">
                {{ predecessorLabel(row) }}
              </template>
            </el-table-column>
            <el-table-column label="前置延期" min-width="90">
              <template #default="{ row }">
                {{ row.predecessorLagDays ?? 0 }} 天
              </template>
            </el-table-column>
            <el-table-column label="操作" width="110">
              <template #default="{ row }">
                <el-button
                  v-if="canManagePredecessor"
                  link
                  type="primary"
                  size="small"
                  @click="openPredecessorDialog(row)"
                >
                  设置前置
                </el-button>
              </template>
            </el-table-column>
          </el-table>
        </section>
      </div>

      <aside class="project-gantt-aside">
        <section class="plane-card">
          <h2>属性</h2>
          <dl class="property-list">
            <div>
              <dt>项目状态</dt>
              <dd><el-tag :type="statusTagType">{{ statusLabel }}</el-tag></dd>
            </div>
            <div>
              <dt>任务数</dt>
              <dd>{{ tasks.length }}</dd>
            </div>
            <div>
              <dt>可拖拽</dt>
              <dd>{{ canDrag ? '是' : '否' }}</dd>
            </div>
          </dl>
        </section>
      </aside>
    </div>
  </template>

  <GanttAdjustDialog
    v-model="adjustDialogVisible"
    :task="adjustTask"
    :mode="adjustMode"
    :new-start-date="adjustNewStartDate"
    :new-due-date="adjustNewDueDate"
    @confirm="handleAdjustConfirm"
    @cancel="handleAdjustCancel"
  />

  <GanttPredecessorDialog
    v-model="predecessorDialogVisible"
    :project-id="projectId"
    :task="predecessorTask"
    :tasks="tasks"
    @saved="handlePredecessorSaved"
  />
</section>
```

### 5.2 拖拽交互流程

**输入输出示例 1（路径 a：draft 任务直接 PATCH）**：
- 用户操作：拖动一个 `status === 'draft'` 的任务条，从 2025-03-01～2025-03-10 拖到 2025-03-05～2025-03-14。
- 界面结果：`on_date_change` 触发 → 转换日期 → 调用 `updateTaskDates(taskId, { startDate: '2025-03-05', dueDate: '2025-03-14' })` → 成功 → `ElMessage.success('周期已更新')` → 重新拉取甘特数据。

**输入输出示例 2（路径 b：有 cycle.adjust 权限弹调整弹窗）**：
- 用户操作：拖动一个 `status === 'active'` 的任务条。
- 界面结果：`on_date_change` 触发 → 弹 `GanttAdjustDialog`，标题「调整周期」，显示任务名、原周期→新周期、原因输入框 → 用户填原因（trim 后 ≥20 字）→ 点「确认调整」→ 调用 `directAdjustCycle` → 成功 → `ElMessage.success('周期已调整')` → 重新拉取。

**输入输出示例 3（路径 c：无 cycle.adjust 权限弹申请弹窗）**：
- 用户操作：拖动一个 `status === 'active'` 的任务条。
- 界面结果：`on_date_change` 触发 → 弹 `GanttAdjustDialog`，标题「申请周期变更」，显示任务名、原周期→新周期、原因输入框 → 用户填原因（trim 后 ≥20 字）→ 点「提交申请」→ 调用 `createCycleChangeRequest` → 成功 → `ElMessage.success('已提交周期变更申请，审批通过后生效')` → 重新拉取。

**输入输出示例 4（取消弹窗回滚）**：
- 用户操作：拖动任务条 → 弹窗出现 → 点「取消」或关闭弹窗。
- 界面结果：弹窗关闭 → 重新拉取甘特数据 → 任务条回到原位置。

**输入输出示例 5（请求失败回滚）**：
- 用户操作：拖动任务条 → 弹窗出现 → 填原因 → 点确认 → 后端返回 422。
- 界面结果：`ElMessage.error(后端 message)` → 重新拉取甘特数据 → 任务条回到原位置。

**输入输出示例 6（已验收任务拖动回滚）**：
- 用户操作：尝试拖动 `status === 'accepted'` 的任务条。
- 界面结果：任务条有 `gantt-locked` class，拖动后 `on_date_change` 触发 → 检测到锁定 → 直接重新拉取甘特数据回滚 → 不发任何请求。

**输入输出示例 7（防抖）**：
- 用户操作：快速连续拖动同一任务两次。
- 界面结果：第一次拖动进入处理中状态 → 第二次 `on_date_change` 触发 → 检测到该任务正在处理中 → 忽略并回滚 → 只有第一次的请求发出。

### 5.3 前置设置交互流程

**入口**：甘特图下方「任务前置关系」列表，每行「设置前置」链接按钮。`canManage && project.status === 'active'` 时显示。

**输入输出示例 8（设置前置）**：
- 用户操作：点击任务行「设置前置」→ 弹 `GanttPredecessorDialog` → 在 `el-select` 中选择前置任务（同项目未取消任务、不含自身）→ 选择延期天数（0～5）→ 点「保存」。
- 界面结果：调用 `setTaskPredecessor` → 成功 → `ElMessage.success('前置已设置')` → 关闭弹窗 → 重新拉取甘特数据。

**输入输出示例 9（清除前置）**：
- 用户操作：点击任务行「设置前置」→ 弹窗中前置任务已选中 → 点「清除前置」。
- 界面结果：调用 `clearTaskPredecessor` → 成功 → `ElMessage.success('前置已清除')` → 关闭弹窗 → 重新拉取甘特数据。

**输入输出示例 10（前置设置失败）**：
- 用户操作：选择了一个会成环的前置任务 → 点「保存」。
- 界面结果：`ElMessage.error('前置关系不能成环')` → 弹窗保持打开 → 不重新拉取。

### 5.4 GanttAdjustDialog.vue 结构

```vue
<el-dialog
  :model-value="modelValue"
  :title="mode === 'adjust' ? '调整周期' : '申请周期变更'"
  width="480px"
  append-to-body
  @update:model-value="handleClose"
>
  <div class="gantt-adjust-info">
    <p><strong>任务：</strong>{{ task?.title }}</p>
    <p><strong>原周期：</strong>{{ task?.startDate }} ~ {{ task?.dueDate }}</p>
    <p><strong>新周期：</strong>{{ newStartDate }} ~ {{ newDueDate }}</p>
  </div>
  <el-form label-position="top">
    <el-form-item label="原因">
      <el-input
        v-model="reason"
        type="textarea"
        :rows="3"
        maxlength="2000"
        placeholder="请填写调整原因（至少 20 字）"
      />
    </el-form-item>
  </el-form>
  <p v-if="reasonRemaining > 0" class="gantt-dialog-hint">
    还需 {{ reasonRemaining }} 字
  </p>
  <p v-if="error" class="gantt-dialog-error" role="alert">{{ error }}</p>
  <template #footer>
    <el-button size="small" @click="handleClose">取消</el-button>
    <el-button
      size="small"
      type="primary"
      :loading="submitting"
      :disabled="reasonRemaining > 0"
      @click="handleConfirm"
    >
      {{ mode === 'adjust' ? '确认调整' : '提交申请' }}
    </el-button>
  </template>
</el-dialog>
```

**原因字数逻辑**：
- `reasonRemaining = Math.max(0, 20 - reason.trim().length)`
- `reasonRemaining > 0` 时确认按钮禁用，显示「还需 N 字」。
- `reasonRemaining === 0` 时确认按钮可用。

### 5.5 GanttPredecessorDialog.vue 结构

```vue
<el-dialog
  :model-value="modelValue"
  title="设置前置任务"
  width="480px"
  append-to-body
  @update:model-value="handleClose"
>
  <el-form label-position="top">
    <el-form-item label="前置任务">
      <el-select
        v-model="predecessorTaskId"
        placeholder="选择前置任务（可选）"
        clearable
        style="width: 100%"
      >
        <el-option
          v-for="option in availableTasks"
          :key="option.id"
          :label="`${option.taskNo} · ${option.title}`"
          :value="option.id"
        />
      </el-select>
    </el-form-item>
    <el-form-item v-if="predecessorTaskId" label="延期天数（0-5）">
      <el-input-number
        v-model="lagDays"
        :min="0"
        :max="5"
        :step="1"
        step-strictly
      />
    </el-form-item>
  </el-form>
  <p v-if="error" class="gantt-dialog-error" role="alert">{{ error }}</p>
  <template #footer>
    <el-button
      v-if="task?.predecessorTaskId"
      size="small"
      type="danger"
      @click="handleClear"
    >
      清除前置
    </el-button>
    <el-button size="small" @click="handleClose">取消</el-button>
    <el-button
      size="small"
      type="primary"
      :loading="submitting"
      :disabled="!predecessorTaskId"
      @click="handleSave"
    >
      保存
    </el-button>
  </template>
</el-dialog>
```

## 6 边界情况和权限矩阵

### 6.1 权限矩阵

| 角色 | project.view | can_manage | 可拖拽 | 路径 a（draft 直接 PATCH） | 路径 b（direct-adjust） | 路径 c（申请） | 设置前置 |
|---|---|---|---|---|---|---|---|
| 销售 | 无 | — | 否（403 页） | 否 | 否 | 否 | 否 |
| 工程师 eA（P1 PM） | 有 | true | 是（active 时） | 是（draft 任务） | 是（有 cycle.adjust 时） | 是（无 cycle.adjust 时） | 是 |
| 工程师 eB（P1 member） | 有 | false | 否（readonly） | 否 | 否 | 否 | 否 |
| 工程师 eB（P1 observer） | 有 | false | 否（readonly） | 否 | 否 | 否 | 否 |
| 工程师 eD（非成员） | 有 | false | 否（404） | 否 | 否 | 否 | 否 |
| 组长 | 有 | false | 否（readonly） | 否 | 否 | 否 | 否 |
| 经理 | 有 | true | 是（active 时） | 是（draft 任务） | 是（有 cycle.adjust 时） | 是（无 cycle.adjust 时） | 是 |
| BOSS | 有 | true | 是（active 时） | 是（draft 任务） | 是（有 cycle.adjust 时） | 是（无 cycle.adjust 时） | 是 |
| 本项目 PM | 有 | true | 是（active 时） | 是（draft 任务） | 是（有 cycle.adjust 时） | 是（无 cycle.adjust 时） | 是 |

**说明**：
- `canDrag = props.canManage && project.status === 'active'`。
- 路径 a 的判定：`task.status === 'draft'`（后端 `assertLockedFields` 只放行 draft）。
- 路径 b 的判定：`hasPermission('cycle.adjust')`（来自 `usePermission()`）。
- 路径 c 的判定：无 `cycle.adjust` 权限。
- 设置前置入口显示条件：`canManage && project.status === 'active'`。

### 6.2 边界情况

| 场景 | 处理 |
|---|---|
| 项目 status 不是 active | `readonly = true`，不触发拖拽 |
| 任务 status 是 accepted/cancelled | `custom_class` 加 `gantt-locked`，`on_date_change` 直接回滚不发请求 |
| 拖动后日期与原值相同 | 忽略，不弹窗不发请求 |
| 同一任务处理中再次拖动 | 忽略并回滚 |
| 弹窗取消/关闭 | 重新拉取甘特数据回滚 |
| 请求失败 | `ElMessage.error(后端 message)` + 重新拉取 |
| 前置任务列表为空 | `el-select` 显示空，保存按钮禁用 |
| 前置任务选择自身 | 前端过滤掉自身，不显示在选项中 |
| 前置任务已取消 | 前端过滤掉 cancelled 任务 |
| 清除前置 | 调用 `clearTaskPredecessor`，`predecessor_task_id: null` |
| 原因 trim 后少于 20 字 | 确认按钮禁用，显示「还需 N 字」 |
| 原因超过 2000 字 | `maxlength="2000"` 限制 |

## 7 必须新增的测试用例清单

### 7.1 `apps/web/src/views/projects/gantt-mapping.spec.ts` 追加

```typescript
describe('formatGanttDate', () => {
  it('把 Date 转成 YYYY-MM-DD', () => {
    // 输入 new Date('2025-03-01T00:00:00+08:00')
    // 断言 '2025-03-01'
  });
});

describe('ganttEndToDueDate', () => {
  it('把排他 end 转成包含日 dueDate', () => {
    // 输入 new Date('2025-03-11T00:00:00+08:00')
    // 断言 '2025-03-10'
  });
});

describe('isGanttTaskLocked', () => {
  it('accepted 返回 true', () => {
    // 断言 isGanttTaskLocked('accepted') === true
  });
  it('cancelled 返回 true', () => {
    // 断言 isGanttTaskLocked('cancelled') === true
  });
  it('active 返回 false', () => {
    // 断言 isGanttTaskLocked('active') === false
  });
});

describe('canDirectPatchDates', () => {
  it('draft 返回 true', () => {
    // 断言 canDirectPatchDates('draft') === true
  });
  it('todo 返回 false', () => {
    // 断言 canDirectPatchDates('todo') === false
  });
  it('active 返回 false', () => {
    // 断言 canDirectPatchDates('active') === false
  });
});
```

### 7.2 `apps/web/src/views/projects/ProjectGantt.spec.ts` 追加

```typescript
describe('ProjectGantt 拖拽', () => {
  it('draft 任务拖动直接 PATCH 日期', async () => {
    // mock frappe-gantt 捕获 on_date_change 回调
    // 前置数据：canManage=true, project.status='active', task.status='draft'
    // 触发 on_date_change(task, new Date('2025-03-05'), new Date('2025-03-15'))
    // 断言 updateTaskDates 被调用，参数 { startDate: '2025-03-05', dueDate: '2025-03-14' }
    // 断言 ElMessage.success 被调用
    // 断言 load 被调用（重新拉取）
  });

  it('active 任务拖动且有 cycle.adjust 权限弹调整弹窗', async () => {
    // mock usePermission 的 hasPermission 返回 true（cycle.adjust）
    // 前置数据：canManage=true, project.status='active', task.status='active'
    // 触发 on_date_change
    // 断言 GanttAdjustDialog 显示，mode='adjust'
  });

  it('active 任务拖动且无 cycle.adjust 权限弹申请弹窗', async () => {
    // mock usePermission 的 hasPermission 返回 false（cycle.adjust）
    // 前置数据：canManage=true, project.status='active', task.status='active'
    // 触发 on_date_change
    // 断言 GanttAdjustDialog 显示，mode='request'
  });

  it('取消弹窗回滚（重新拉取被调用）', async () => {
    // 触发 on_date_change → 弹窗出现 → 触发 cancel 事件
    // 断言 load 被调用
    // 断言没有发任何 PATCH/POST 请求
  });

  it('请求失败回滚', async () => {
    // mock updateTaskDates 抛 ApiError
    // 触发 on_date_change → 弹窗确认
    // 断言 ElMessage.error 被调用
    // 断言 load 被调用
  });

  it('无权限时 readonly true', async () => {
    // 前置数据：canManage=false
    // 断言 frappe-gantt 初始化参数 readonly === true
  });

  it('已验收任务拖动回滚不发请求', async () => {
    // 前置数据：task.status='accepted'
    // 断言 custom_class 包含 gantt-locked
    // 触发 on_date_change
    // 断言 load 被调用
    // 断言没有发任何 PATCH/POST 请求
  });

  it('同一任务处理中忽略新拖拽', async () => {
    // 触发第一次 on_date_change（进入处理中）
    // 立即触发第二次 on_date_change
    // 断言只有第一次的请求发出
  });
});

describe('ProjectGantt 前置设置', () => {
  it('canManage 且 active 时显示设置前置按钮', async () => {
    // 前置数据：canManage=true, project.status='active'
    // 断言「任务前置关系」表格中每行有「设置前置」按钮
  });

  it('canManage=false 时不显示设置前置按钮', async () => {
    // 前置数据：canManage=false
    // 断言「任务前置关系」表格中无「设置前置」按钮
  });

  it('项目非 active 时不显示设置前置按钮', async () => {
    // 前置数据：canManage=true, project.status='paused'
    // 断言「任务前置关系」表格中无「设置前置」按钮
  });
});
```

### 7.3 `apps/web/src/views/projects/GanttAdjustDialog.spec.ts` 新建

```typescript
describe('GanttAdjustDialog', () => {
  it('mode=adjust 时标题为调整周期', () => {
    // mount 组件，props: mode='adjust'
    // 断言标题文本为「调整周期」
  });

  it('mode=request 时标题为申请周期变更', () => {
    // mount 组件，props: mode='request'
    // 断言标题文本为「申请周期变更」
  });

  it('原因少于 20 字时确认按钮禁用并显示还需 N 字', () => {
    // mount 组件，reason='测试原因'
    // 断言确认按钮 disabled
    // 断言显示「还需 16 字」
  });

  it('原因达到 20 字时确认按钮可用', () => {
    // mount 组件，reason='这是一段足够长的周期变更原因说明文字'
    // 断言确认按钮非 disabled
  });

  it('点击确认触发 confirm 事件', async () => {
    // mount 组件，填 20 字以上原因，点击确认
    // 断言 emit('confirm', { reason: '...' })
  });

  it('点击取消触发 cancel 事件', async () => {
    // mount 组件，点击取消
    // 断言 emit('cancel')
  });
});
```

### 7.4 `apps/web/src/views/projects/GanttPredecessorDialog.spec.ts` 新建

```typescript
describe('GanttPredecessorDialog', () => {
  it('前置任务列表不含自身', () => {
    // mount 组件，task.id=1，tasks=[{id:1}, {id:2}]
    // 断言 el-select 选项中只有 id=2
  });

  it('前置任务列表不含已取消任务', () => {
    // mount 组件，tasks=[{id:2, status:'cancelled'}, {id:3, status:'active'}]
    // 断言 el-select 选项中只有 id=3
  });

  it('未选前置任务时保存按钮禁用', () => {
    // mount 组件，predecessorTaskId=null
    // 断言保存按钮 disabled
  });

  it('选择前置任务后保存按钮可用', async () => {
    // mount 组件，选择前置任务
    // 断言保存按钮非 disabled
  });

  it('点击保存触发 saved 事件', async () => {
    // mount 组件，选择前置任务，点击保存
    // 断言 emit('saved', { predecessorTaskId: 2, lagDays: 0 })
  });

  it('已有前置时显示清除按钮', () => {
    // mount 组件，task.predecessorTaskId=2
    // 断言清除按钮存在
  });

  it('点击清除触发 cleared 事件', async () => {
    // mount 组件，task.predecessorTaskId=2，点击清除
    // 断言 emit('cleared')
  });
});
```

## 8 明确不准动的地方

1. **后端所有文件**：`apps/api/` 下所有文件，包括 `cycle-change.controller.ts`、`cycle-change.dto.ts`、`tasks-crud.service.ts`、`tasks-crud.dto.ts`、`projects.controller.ts`、`projects.service.ts` 等。
2. **`apps/web/src/router/modules/rdw.ts`**：不新增、不修改路由。
3. **`apps/web/src/views/projects/ProjectDetailView.vue`**：不修改。
4. **`apps/web/src/views/projects/ProjectListView.vue`**：不修改。
5. **`apps/web/src/api/client.ts`**：不修改。
6. **`apps/web/src/utils/confirm.ts`**：不修改。
7. **`apps/web/src/api/cycle-change.ts` 已有函数**：`createCycleChangeRequest`、`getCycleChangeRequests` 不得修改，只追加 `directAdjustCycle`。
8. **`apps/web/src/api/tasks.ts` 已有函数**：不得修改，只追加 `updateTaskDates`。
9. **`apps/web/src/views/projects/gantt-mapping.ts` 已有函数**：不得修改，只追加新纯函数。
10. **`apps/web/src/views/projects/gantt-mapping.spec.ts` 已有用例**：不得删除、不得修改，只追加新用例。
11. **`apps/web/src/views/projects/ProjectGantt.spec.ts` 已有用例**：不得删除、不得修改，只追加新用例。
12. **frappe-gantt 版本**：固定 1.4.0，不升级。
13. **不做**：关键路径、资源平衡、拖线连前置。

## 9 DoD

1. `apps/web/src/views/projects/ProjectGantt.vue` 中：
   - `on_date_change` 回调已接入，按任务状态三选一处理。
   - `readonly` 条件为 `!(props.canManage && project.status === 'active')`。
   - 已验收/已取消任务条 `custom_class` 包含 `gantt-locked`。
   - 防抖逻辑存在：同一任务处理中忽略新拖拽并回滚。
   - 取消弹窗或请求失败 → `ElMessage.error` + 重新拉取。
   - 成功 → `ElMessage.success` + 重新拉取。
   - 甘特图下方有「任务前置关系」`el-table`，列：任务、前置任务、前置延期、操作。
   - 「设置前置」按钮在 `canManage && active` 时显示。
2. `apps/web/src/views/projects/GanttAdjustDialog.vue` 存在：
   - 标题根据 mode 显示「调整周期」或「申请周期变更」。
   - 显示任务名、原周期→新周期、原因输入框。
   - 原因 trim 后少于 20 字时确认按钮禁用并显示「还需 N 字」。
   - 确认按钮文案根据 mode 显示「确认调整」或「提交申请」。
3. `apps/web/src/views/projects/GanttPredecessorDialog.vue` 存在：
   - `el-select` 选前置任务（同项目未取消任务、不含自身）。
   - 延期 0～5（`el-input-number`）。
   - 已有前置时显示「清除前置」按钮。
   - 未选前置时保存按钮禁用。
4. `apps/web/src/views/projects/gantt-mapping.ts` 追加 4 个纯函数：`formatGanttDate`、`ganttEndToDueDate`、`isGanttTaskLocked`、`canDirectPatchDates`。
5. `apps/web/src/api/projects.ts` 追加 `setTaskPredecessor`、`clearTaskPredecessor`。
6. `apps/web/src/api/cycle-change.ts` 追加 `directAdjustCycle`，已有函数未修改。
7. `apps/web/src/api/tasks.ts` 追加 `updateTaskDates`，已有函数未修改。
8. 第 7 节列出的所有测试用例存在且通过。
9. 没有修改第 8 节列出的任何不准动的文件。
10. 没有使用 `any`、`@ts-ignore`、`v-html`。
11. 没有使用 `window.prompt`、`window.confirm`、`window.alert`、`ElMessageBox.prompt`。
12. 所有 HTTP 请求只经过 `apps/web/src/api/*.ts` 的 `get/post/patch/put/del`。
13. 颜色、间距只用 CSS 变量，不写硬编码色值。
14. 权限判断使用 `usePermission()` 返回的 `hasPermission`，不使用 `sessionStore.hasPermission`。
```

### apps/web/AGENTS.md
```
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

```

### docs/design/ep-migration.md
```
# T-9 前端迁移到 Element Plus（12/15 16:21 起）

【T-9 公共约定（所有 EP 任务共用，口径不得改）】
背景：用户 12/15 16:21 抱怨现有页面不好看、按钮不人性化；14:28 已拍板用 Element Plus（不用 Naive UI，不保留手写组件）。本任务把指定页面迁移到 Element Plus，并按 Plane 的观感与交互重做（只模仿观感，不抄 Plane 源码）。后端接口、请求参数、返回字段一律不变；所有 HTTP 仍只走 apps/web/src/api/*.ts，页面里不得直接 fetch。
1. 组件：Element Plus 已在 main.ts 全量注册（EP-00 完成，含中文 locale），页面里直接写 <el-button> <el-table> <el-dialog> <el-form> <el-select> <el-date-picker> <el-tabs> <el-tag> <el-dropdown> <el-empty> <el-skeleton> <el-pagination> 等；提示用 ElMessage（从 'element-plus' 导入）；图标从 '@element-plus/icons-vue' 按需导入。不要再 import components/base 与 components/form 里的手写 BaseButton/BaseModal/FormInput/FormSelect/DataTable/Pagination/Tabs 等（本页迁移后不再引用它们；文件本身不删，别的页面还在用）。
2. 风格（Plane 观感）：中性灰底（--bg）、白卡片 + 1px 细边框（--border）、圆角 8–12px、无阴影；主色 indigo（--accent，已映射到 Element Plus 主色变量）；列表行紧凑（行高约 40px）、状态用「小圆点 + 文字」；详情页左正文右属性栏；属性可点选行内编辑。颜色只用 CSS 变量，不写硬编码色值。
3. 按钮规则：一个区域只有一个主按钮（type="primary"）；次要操作放 <el-dropdown> 的「更多」菜单；危险操作（取消、删除、驳回、作废）用红色（type="danger" 或 danger 文字）并且必须二次确认；当前角色/状态无权限的按钮用 v-if 隐藏，不显示灰色也不点了才报错。
4. 弹窗：全部用 Element Plus 对话框（<el-dialog>）或 ElMessageBox；禁止 window.prompt / window.confirm / window.alert。确认类弹窗统一调用 apps/web/src/utils/confirm.ts（EP-00 新增）里的两个函数，签名原文如下：
   export async function confirmDanger(message: string, options?: { title?: string; confirmText?: string; cancelText?: string }): Promise<boolean>   // 红色确认按钮，点确认返回 true，取消/关闭返回 false，不抛异常
   export async function confirmAction(message: string, options?: { title?: string; confirmText?: string; cancelText?: string }): Promise<boolean>   // 主色确认按钮，其余同上
   单测里这两个函数用 vi.mock('@/utils/confirm') 或 vi.mock 相对路径替换；需要填写内容的弹窗（原因、进度、阻塞说明）用 <el-dialog> + <el-form> 自己写在页面或本页组件里。
5. 取消规则：草稿、未开始的任务取消只需确认，不填原因；已开始（进行中等）的任务取消，原因可选填。
6. 不做：看板拖拽改状态；不改路由、不改 stores、不改 AppShell、不改 apps/api、不改 packages/shared；不改其他页面。
7. 测试：保留已有 spec 的全部用例名与断言意图；Element Plus 组件在 jsdom 里需要 mount 时 global.plugins 加 ElementPlus（import ElementPlus from 'element-plus'）；el-dialog/el-message-box 会 teleport 到 body，测试用 attachTo: document.body 并从 document.body 查元素，或 global.stubs 给 teleport 打桩；不得用 skip/only/todo。
8. 视觉验收由总管在浏览器里 5 个角色截图完成（张三 demo_boss、许国栋 hw_manager、林建华 hw_leader1、郑雅琴 hw_eng5、何晓琳 hw_sales）。

## 批次
- 批次 0：EP-00 接入（main.ts、主题映射、confirm 工具）
- 批次 1：EP-01 首页（含销售首页补内容）、EP-02 我的计划与任务、EP-03 任务详情
- 批次 2：我的计划/团队计划、支持中心三页、验收中心
- 批次 3：结算与积分（默认最近有数据月份）、内容需求、证据
- 批次 4：设置页 8 个、通知、个人资料、新建任务
- 后端单独任务：任务描述字段、负责人与工作类型可编辑（backend 角色，不碰 projects 模块）

```

### apps/web/src/api/client.ts
```
const BASE_URL = '/api';

/** 本地中文兜底文案：错误体不可解析或缺少 message 时使用。 */
const FALLBACK_MESSAGES_ZH: Record<string, string> = {
  INTERNAL_ERROR: '服务器内部错误，请稍后重试',
  VALIDATION_FAILED: '请求参数校验失败',
  AUTH_UNAUTHENTICATED: '未登录或登录已过期',
  AUTH_INVALID_CREDENTIALS: '账号或密码错误',
  AUTH_LOCKED: '账号已被锁定',
  PERM_FORBIDDEN: '没有操作权限',
  NOT_FOUND: '资源不存在',
  CONFLICT_DUPLICATE: '数据重复',
  CONFLICT_VERSION: '数据已被修改，请刷新后重试',
  RATE_LIMITED: '操作过于频繁，请稍后再试',
};

const DEFAULT_MESSAGE_ZH = '请求失败，请稍后重试';

/** 统一错误体结构（后端 ADR-0006）。 */
interface ApiErrorBody {
  code?: unknown;
  message?: unknown;
  details?: unknown;
  requestId?: unknown;
}

/** 统一 API 错误，携带后端错误码与请求 ID。 */
export class ApiError extends Error {
  readonly code: string;
  readonly status: number;
  readonly details: Record<string, unknown> | undefined;
  readonly requestId: string | undefined;

  constructor(params: {
    code: string;
    message: string;
    status: number;
    details?: Record<string, unknown>;
    requestId?: string;
  }) {
    super(params.message);
    this.name = 'ApiError';
    this.code = params.code;
    this.status = params.status;
    this.details = params.details;
    this.requestId = params.requestId;
  }
}

/** 401 时的默认处理：跳转登录页。 */
function defaultOnUnauthorized(): void {
  window.location.assign('/login');
}

let onUnauthorized: () => void = defaultOnUnauthorized;

/** 替换 401 处理回调（测试用）。 */
export function setOnUnauthorized(handler: () => void): void {
  onUnauthorized = handler;
}

/** 恢复默认 401 处理回调。 */
export function resetOnUnauthorized(): void {
  onUnauthorized = defaultOnUnauthorized;
}

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface RequestOptions {
  query?: Record<string, string | number | boolean | undefined | null>;
  body?: unknown;
  signal?: AbortSignal;
}

function buildUrl(path: string, query?: RequestOptions['query']): string {
  const url = `${BASE_URL}${path}`;
  if (!query) {
    return url;
  }
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null) {
      continue;
    }
    params.append(key, String(value));
  }
  const qs = params.toString();
  return qs ? `${url}?${qs}` : url;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function pickString(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined;
}

/** 从本地中文文案表取兜底文案。 */
function fallbackMessage(code: string): string {
  return FALLBACK_MESSAGES_ZH[code] ?? DEFAULT_MESSAGE_ZH;
}

async function parseErrorBody(response: Response): Promise<ApiError> {
  let body: ApiErrorBody | undefined;
  try {
    const parsed: unknown = await response.json();
    if (isRecord(parsed)) {
      body = parsed;
    }
  } catch {
    body = undefined;
  }

  const code = pickString(body?.code) ?? 'INTERNAL_ERROR';
  const message = pickString(body?.message) ?? fallbackMessage(code);
  const requestId = pickString(body?.requestId);
  const details = isRecord(body?.details) ? body.details : undefined;

  return new ApiError({
    code,
    message,
    status: response.status,
    details,
    requestId,
  });
}

/** 唯一 HTTP 出口：所有请求经此发起。 */
export async function request<T>(
  method: HttpMethod,
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const headers: Record<string, string> = {};
  const init: RequestInit = {
    method,
    credentials: 'include',
    headers,
  };

  if (method !== 'GET') {
    headers['X-Requested-With'] = 'rdw';
    if (options.body !== undefined) {
      headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(options.body);
    }
  }

  if (options.signal) {
    init.signal = options.signal;
  }

  const response = await fetch(buildUrl(path, options.query), init);

  if (response.status === 401) {
    // 先触发登录跳转回调，再抛出错误，避免跳转后继续执行后续逻辑。
    onUnauthorized();
    throw await parseErrorBody(response);
  }

  if (!response.ok) {
    throw await parseErrorBody(response);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const data: unknown = await response.json();
  return data as T;
}

export function get<T>(path: string, options?: RequestOptions): Promise<T> {
  return request<T>('GET', path, options);
}

export function post<T>(path: string, options?: RequestOptions): Promise<T> {
  return request<T>('POST', path, options);
}

export function put<T>(path: string, options?: RequestOptions): Promise<T> {
  return request<T>('PUT', path, options);
}

/** multipart 上传：FormData 不设置 JSON Content-Type，其余错误处理与 request 一致。 */
export async function postForm<T>(
  path: string,
  formData: FormData,
): Promise<T> {
  const response = await fetch(buildUrl(path), {
    method: 'POST',
    credentials: 'include',
    headers: { 'X-Requested-With': 'rdw' },
    body: formData,
  });

  if (response.status === 401) {
    onUnauthorized();
    throw await parseErrorBody(response);
  }
  if (!response.ok) {
    throw await parseErrorBody(response);
  }
  if (response.status === 204) {
    return undefined as T;
  }
  const data: unknown = await response.json();
  return data as T;
}

export function patch<T>(path: string, options?: RequestOptions): Promise<T> {
  return request<T>('PATCH', path, options);
}

export function del<T>(path: string, options?: RequestOptions): Promise<T> {
  return request<T>('DELETE', path, options);
}

```

### apps/web/src/composables/usePermission.ts
```
import { computed } from 'vue';
import { useSessionStore } from '../stores/session';

export function usePermission() {
  const sessionStore = useSessionStore();
  const permissions = computed(() => sessionStore.permissions);

  function hasPermission(code: string): boolean {
    return sessionStore.hasPermission(code);
  }

  return { hasPermission, permissions };
}

```

### apps/web/src/utils/confirm.ts
```
import { ElMessageBox } from 'element-plus';

interface ConfirmOptions {
  title?: string;
  confirmText?: string;
  cancelText?: string;
}

async function confirm(
  message: string,
  options: ConfirmOptions | undefined,
  danger: boolean,
): Promise<boolean> {
  const title = options?.title ?? '请确认';
  const confirmButtonText = options?.confirmText ?? '确认';
  const cancelButtonText = options?.cancelText ?? '取消';
  const baseOptions = {
    type: 'warning' as const,
    confirmButtonText,
    cancelButtonText,
    autofocus: false,
    closeOnClickModal: false,
  };

  try {
    if (danger) {
      await ElMessageBox.confirm(message, title, {
        ...baseOptions,
        confirmButtonClass: 'el-button--danger',
      });
    } else {
      await ElMessageBox.confirm(message, title, baseOptions);
    }
    return true;
  } catch (error: unknown) {
    if (error === 'cancel' || error === 'close') {
      return false;
    }
    throw error;
  }
}

export async function confirmDanger(
  message: string,
  options?: ConfirmOptions,
): Promise<boolean> {
  return confirm(message, options, true);
}

export async function confirmAction(
  message: string,
  options?: ConfirmOptions,
): Promise<boolean> {
  return confirm(message, options, false);
}

```

### apps/web/src/views/projects/ProjectDetailView.vue
```
<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import dayjs from 'dayjs';
import { MoreFilled } from '@element-plus/icons-vue';
import { ApiError } from '../../api/client';
import {
  addProjectMember,
  deleteProject,
  getProject,
  listMemberOptions,
  listProjectStatusLogs,
  listProjectTasks,
  removeProjectMember,
  updateProject,
  type MemberOption,
  type ProjectDetail,
  type ProjectStatusLog,
  type ProjectTask,
} from '../../api/projects';
import { confirmDanger } from '../../utils/confirm';
import ProjectFormDialog from './ProjectFormDialog.vue';
import ProjectStatusDialog from './ProjectStatusDialog.vue';
import ProjectGantt from './ProjectGantt.vue';

type ElTagType = 'primary' | 'success' | 'warning' | 'info' | 'danger';
type ProjectStatusAction = 'pause' | 'resume' | 'complete' | 'reopen' | 'cancel';

const PROJECT_STATUS_META: Record<string, { label: string; type: ElTagType }> = {
  active: { label: '进行中', type: 'success' },
  paused: { label: '已暂停', type: 'warning' },
  completed: { label: '已完成', type: 'primary' },
  cancelled: { label: '已取消', type: 'danger' },
};

const TASK_STATUS_TEXT: Record<string, string> = {
  draft: '草稿',
  todo: '未开始',
  active: '进行中',
  blocked: '阻塞',
  pending: '待验收',
  accepted: '已验收',
  rejected: '已打回',
  cancelled: '已取消',
  closed: '已关闭',
};

const route = useRoute();
const router = useRouter();

const loading = ref(true);
const error = ref('');
const notFound = ref(false);
const project = ref<ProjectDetail | null>(null);
const tasks = ref<ProjectTask[]>([]);
const statusLogs = ref<ProjectStatusLog[]>([]);
const activeTab = ref<'overview' | 'tasks' | 'members' | 'gantt'>('overview');

const showEditDialog = ref(false);
const statusDialogVisible = ref(false);
const statusDialogAction = ref<ProjectStatusAction>('pause');
const deliverableSaving = ref(false);

const memberOptions = ref<MemberOption[]>([]);
const memberOptionsLoading = ref(false);
const memberOptionsError = ref('');
const addMemberVisible = ref(false);
const addMemberSubmitting = ref(false);
const addMemberForm = reactive<{
  user_id: number | null;
  member_role: 'member' | 'observer';
}>({
  user_id: null,
  member_role: 'member',
});

const projectId = computed(() => String(route.params.id ?? ''));
const todayForGantt = dayjs().format('YYYY-MM-DD');

const canManage = computed(() => project.value?.can_manage ?? false);

const canEditDeliverables = computed(
  () =>
    canManage.value &&
    (project.value?.status === 'active' || project.value?.status === 'paused'),
);

const mainStatusAction = computed<ProjectStatusAction | null>(() => {
  if (!canManage.value || !project.value) return null;
  if (project.value.status === 'active') return 'complete';
  if (project.value.status === 'paused') return 'resume';
  if (project.value.status === 'completed') return 'reopen';
  return null;
});

const mainActionLabel = computed(() => {
  switch (mainStatusAction.value) {
    case 'complete':
      return '完成';
    case 'resume':
      return '恢复';
    case 'reopen':
      return '重新打开';
    default:
      return '';
  }
});

const moreActions = computed<
  Array<{ command: string; label: string; danger?: boolean }>
>(() => {
  if (!canManage.value || !project.value) return [];
  const status = project.value.status;
  const actions: Array<{ command: string; label: string; danger?: boolean }> =
    [];

  if (status === 'active' || status === 'paused' || status === 'completed') {
    actions.push({ command: 'edit', label: '编辑' });
  }
  if (status === 'active') {
    actions.push({ command: 'pause', label: '暂停' });
  }
  if (status === 'active' || status === 'paused') {
    actions.push({ command: 'cancel', label: '取消', danger: true });
  }
  actions.push({ command: 'delete', label: '删除', danger: true });

  return actions;
});

const availableMemberOptions = computed(() => {
  const existingIds = (project.value?.members ?? []).map(
    (member) => member.user_id,
  );
  return memberOptions.value.filter(
    (option) => !existingIds.includes(option.id),
  );
});

function taskStatusText(status: string): string {
  return TASK_STATUS_TEXT[status] ?? status;
}

function taskStatusTagType(status: string): ElTagType {
  if (status === 'active') return 'success';
  if (status === 'blocked' || status === 'rejected') return 'danger';
  if (status === 'pending') return 'warning';
  if (status === 'accepted' || status === 'closed') return 'primary';
  return 'info';
}

function projectStatusText(status: string): string {
  return PROJECT_STATUS_META[status]?.label ?? status;
}

const projectStatusMeta = computed(() => {
  const status = project.value?.status ?? 'active';
  return (
    PROJECT_STATUS_META[status] ?? {
      label: status,
      type: 'info' as ElTagType,
    }
  );
});

const planPeriodText = computed(() => {
  const current = project.value;
  if (!current || !current.plan_start || !current.plan_end) return '—';
  return `${current.plan_start} ~ ${current.plan_end}`;
});

function initTabFromQuery(): void {
  const tab = route.query.tab;
  if (tab === 'tasks' || tab === 'members' || tab === 'gantt') {
    activeTab.value = tab;
  } else {
    activeTab.value = 'overview';
  }
}

function handleTabChange(name: string | number): void {
  const value = String(name);
  if (
    value !== 'overview' &&
    value !== 'tasks' &&
    value !== 'members' &&
    value !== 'gantt'
  ) {
    return;
  }
  activeTab.value = value;
  const query = { ...route.query };
  if (value === 'overview') {
    delete query.tab;
  } else {
    query.tab = value;
  }
  void router.replace({ query });
}

function formatDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const parts = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const pick = (type: string): string =>
    parts.find((part) => part.type === type)?.value ?? '';
  return `${pick('year')}-${pick('month')}-${pick('day')} ${pick('hour')}:${pick('minute')}`;
}

function formatDateOnly(value: string | null): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const parts = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const pick = (type: string): string =>
    parts.find((part) => part.type === type)?.value ?? '';
  return `${pick('year')}-${pick('month')}-${pick('day')}`;
}

const pausedText = computed(() => {
  if (!project.value) return '项目已暂停';
  const date = formatDateOnly(project.value.paused_at);
  return date ? `项目已暂停（暂停于 ${date}）` : '项目已暂停';
});

function messageOf(cause: unknown, fallback = '操作失败，请稍后重试'): string {
  return cause instanceof ApiError ? cause.message : fallback;
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  notFound.value = false;

  const [detailResult, taskResult, statusLogResult] = await Promise.allSettled([
    getProject(projectId.value),
    listProjectTasks(projectId.value),
    listProjectStatusLogs(projectId.value),
  ]);

  if (detailResult.status === 'rejected') {
    project.value = null;
    tasks.value = [];
    statusLogs.value = [];
    const cause = detailResult.reason;
    if (cause instanceof ApiError && cause.status === 404) {
      notFound.value = true;
    } else {
      error.value = messageOf(cause, '加载项目失败，请稍后重试');
    }
  } else {
    project.value = detailResult.value;
    if (taskResult.status === 'fulfilled') {
      tasks.value = taskResult.value.items;
    } else {
      tasks.value = [];
      error.value = messageOf(taskResult.reason, '加载项目任务失败，请稍后重试');
    }
  }

  if (statusLogResult.status === 'fulfilled') {
    statusLogs.value = statusLogResult.value.items;
  } else {
    statusLogs.value = [];
  }

  loading.value = false;
}

function goProjectList(): void {
  void router.push('/projects');
}

function openStatusDialog(action: ProjectStatusAction): void {
  statusDialogAction.value = action;
  statusDialogVisible.value = true;
}

function openMainAction(): void {
  if (mainStatusAction.value) {
    openStatusDialog(mainStatusAction.value);
  }
}

function handleMoreCommand(command: string): void {
  if (command === 'edit') {
    showEditDialog.value = true;
  } else if (command === 'pause') {
    openStatusDialog('pause');
  } else if (command === 'cancel') {
    openStatusDialog('cancel');
  } else if (command === 'delete') {
    void handleDeleteProject();
  }
}

async function handleStatusDone(): Promise<void> {
  await load();
}

async function handleProjectSaved(): Promise<void> {
  showEditDialog.value = false;
  await load();
}

async function handleDeleteProject(): Promise<void> {
  const current = project.value;
  if (!current) return;

  const ok = await confirmDanger(
    '确认删除该项目？删除后项目将不可见，此操作不可撤销。',
    { title: '删除项目', confirmText: '删除' },
  );
  if (!ok) return;

  try {
    await deleteProject(current.id);
    ElMessage.success('项目已删除');
    await router.push('/projects');
  } catch (cause) {
    ElMessage.error(messageOf(cause, '删除项目失败，请稍后重试'));
  }
}

async function onDeliverableChange(
  index: number,
  checked: boolean,
): Promise<void> {
  const current = project.value;
  if (!current || deliverableSaving.value) return;

  const previous = current.deliverables[index]?.done ?? false;
  current.deliverables[index] = {
    ...current.deliverables[index],
    done: checked,
  };

  deliverableSaving.value = true;
  try {
    const updated = await updateProject(current.id, {
      deliverables: current.deliverables.map((item) => ({
        text: item.text,
        done: item.done,
      })),
    });
    project.value = updated;
    ElMessage.success('交付物状态已更新');
  } catch (cause) {
    if (project.value) {
      project.value.deliverables[index] = {
        ...project.value.deliverables[index],
        done: previous,
      };
    }
    ElMessage.error(messageOf(cause, '更新交付物失败，请稍后重试'));
  } finally {
    deliverableSaving.value = false;
  }
}

async function loadMemberOptionsData(): Promise<void> {
  if (memberOptionsLoading.value) return;
  memberOptionsLoading.value = true;
  memberOptionsError.value = '';
  try {
    memberOptions.value = await listMemberOptions();
  } catch (cause) {
    memberOptionsError.value = messageOf(cause, '加载成员选项失败');
  } finally {
    memberOptionsLoading.value = false;
  }
}

function openAddMemberDialog(): void {
  addMemberForm.user_id = null;
  addMemberForm.member_role = 'member';
  addMemberVisible.value = true;
  void loadMemberOptionsData();
}

async function confirmAddMember(): Promise<void> {
  const current = project.value;
  if (!current || addMemberSubmitting.value) return;

  if (addMemberForm.user_id === null) {
    ElMessage.error('请选择成员');
    return;
  }

  addMemberSubmitting.value = true;
  try {
    await addProjectMember(current.id, {
      user_id: addMemberForm.user_id,
      member_role: addMemberForm.member_role,
    });
    ElMessage.success('成员已添加');
    addMemberVisible.value = false;
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause, '添加成员失败，请稍后重试'));
  } finally {
    addMemberSubmitting.value = false;
  }
}

interface RemoveMemberTarget {
  user_id: number;
  display_name: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function toRemoveMemberTarget(value: unknown): RemoveMemberTarget | null {
  if (!isRecord(value)) return null;
  if (
    typeof value.user_id !== 'number' ||
    typeof value.display_name !== 'string'
  ) {
    return null;
  }
  return { user_id: value.user_id, display_name: value.display_name };
}

async function handleRemoveMember(row: unknown): Promise<void> {
  const member = toRemoveMemberTarget(row);
  const current = project.value;
  if (!member || !current) return;

  const ok = await confirmDanger(
    `确认移除成员「${member.display_name}」吗？`,
    { title: '移除成员', confirmText: '移除' },
  );
  if (!ok) return;

  try {
    await removeProjectMember(current.id, member.user_id);
    ElMessage.success('成员已移除');
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause, '移除成员失败，请稍后重试'));
  }
}

initTabFromQuery();
onMounted(() => {
  void load();
});
</script>

<template>
  <section class="project-detail">
    <el-skeleton
      v-if="loading"
      :rows="8"
      animated
      class="project-detail-skeleton"
    />

    <div v-else-if="notFound" class="project-detail-state">
      <el-empty description="项目不存在或无权查看" />
      <el-button type="primary" @click="goProjectList">
        返回项目列表
      </el-button>
    </div>

    <div v-else-if="error" class="project-detail-state">
      <el-alert
        type="error"
        title="加载失败"
        :description="error"
        show-icon
        :closable="false"
      />
      <el-button type="primary" @click="load">重试</el-button>
    </div>

    <template v-else-if="project">
      <header class="project-detail-head">
        <div class="project-detail-heading">
          <h1>{{ project.name }}</h1>
          <p class="project-detail-no">{{ project.code }}</p>
        </div>
        <div class="project-detail-head-actions">
          <el-tag :type="projectStatusMeta.type" effect="light">
            {{ projectStatusMeta.label }}
          </el-tag>

          <el-button
            v-if="mainStatusAction"
            type="primary"
            data-testid="project-main-action"
            @click="openMainAction"
          >
            {{ mainActionLabel }}
          </el-button>

          <el-dropdown
            v-if="moreActions.length > 0"
            trigger="click"
            @command="handleMoreCommand"
          >
            <el-button
              size="small"
              :icon="MoreFilled"
              data-testid="project-more-actions"
            >
              更多
            </el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item
                  v-for="item in moreActions"
                  :key="item.command"
                  :command="item.command"
                  :divided="item.danger"
                >
                  <span :class="{ 'project-danger-item': item.danger }">
                    {{ item.label }}
                  </span>
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </header>

      <div class="project-detail-grid">
        <div class="project-detail-main">
          <el-tabs v-model="activeTab" @tab-change="handleTabChange">
            <el-tab-pane label="概览" name="overview">
              <div v-if="activeTab === 'overview'" class="project-tab-panel">
                <section class="plane-card">
                  <h2>项目概览</h2>
                  <dl class="project-overview-fields">
                    <div>
                      <dt>PM</dt>
                      <dd>{{ project.pm_name }}</dd>
                    </div>
                    <div>
                      <dt>计划周期</dt>
                      <dd>{{ planPeriodText }}</dd>
                    </div>
                    <div>
                      <dt>难度</dt>
                      <dd>{{ project.difficulty }}</dd>
                    </div>
                    <div>
                      <dt>优先级</dt>
                      <dd>{{ project.priority }}</dd>
                    </div>
                    <div>
                      <dt>成员数</dt>
                      <dd>{{ project.member_count }}</dd>
                    </div>
                    <div>
                      <dt>任务完成</dt>
                      <dd>
                        {{ project.task_accepted }} / {{ project.task_total }}
                      </dd>
                    </div>
                    <div class="project-overview-progress">
                      <dt>进度</dt>
                      <dd>
                        <el-progress
                          :percentage="project.progress"
                          :stroke-width="8"
                          :show-text="true"
                        />
                      </dd>
                    </div>
                  </dl>
                </section>

                <section class="plane-card">
                  <h2>描述</h2>
                  <p v-if="project.description" class="project-description">
                    {{ project.description }}
                  </p>
                  <p v-else class="project-muted">暂无描述</p>
                </section>

                <section class="plane-card">
                  <h2>交付物 DoD 清单</h2>
                  <ul
                    v-if="project.deliverables.length > 0"
                    class="project-deliverable-list"
                  >
                    <li
                      v-for="(item, index) in project.deliverables"
                      :key="index"
                      class="project-deliverable-item"
                      :class="{ 'is-done': item.done }"
                    >
                      <el-checkbox
                        v-if="canEditDeliverables"
                        :model-value="item.done"
                        :disabled="deliverableSaving"
                        @change="
                          (checked) => onDeliverableChange(index, Boolean(checked))
                        "
                      >
                        <span class="project-deliverable-text">
                          {{ item.text }}
                        </span>
                      </el-checkbox>
                      <template v-else>
                        <span
                          class="project-deliverable-mark"
                          aria-hidden="true"
                        >
                          {{ item.done ? '✓' : '○' }}
                        </span>
                        <span class="project-deliverable-text">
                          {{ item.text }}
                        </span>
                      </template>
                    </li>
                  </ul>
                  <p v-else class="project-muted">未设置交付物</p>
                </section>

                <el-alert
                  v-if="project.status === 'paused'"
                  type="warning"
                  :title="pausedText"
                  show-icon
                  :closable="false"
                  class="project-paused-alert"
                />

                <section class="plane-card">
                  <h2>状态变更</h2>
                  <el-timeline
                    v-if="statusLogs.length > 0"
                    class="project-status-timeline"
                  >
                    <el-timeline-item
                      v-for="log in statusLogs"
                      :key="log.id"
                      :timestamp="formatDateTime(log.created_at)"
                      class="project-status-log"
                    >
                      <p class="project-status-log-title">
                        {{ projectStatusText(log.from_status) }} →
                        {{ projectStatusText(log.to_status) }}
                      </p>
                      <p class="project-status-log-reason">{{ log.reason }}</p>
                      <p class="status-log-actor">
                        操作人：{{ log.actor_name }}
                      </p>
                    </el-timeline-item>
                  </el-timeline>
                  <p v-else class="project-muted">暂无状态变更记录</p>
                </section>
              </div>
            </el-tab-pane>

            <el-tab-pane label="任务" name="tasks">
              <div v-if="activeTab === 'tasks'" class="project-tab-panel">
                <section class="plane-card">
                  <template v-if="tasks.length > 0">
                    <el-table
                      :data="tasks"
                      class="project-task-table"
                      data-testid="project-task-table"
                    >
                      <el-table-column label="标题" min-width="200">
                        <template #default="{ row }">
                          <router-link
                            :to="`/tasks/${row.id}`"
                            class="project-task-link"
                          >
                            {{ row.title }}
                          </router-link>
                        </template>
                      </el-table-column>
                      <el-table-column
                        prop="owner_name"
                        label="负责人"
                        width="100"
                      />
                      <el-table-column label="状态" width="90">
                        <template #default="{ row }">
                          <el-tag :type="taskStatusTagType(row.status)">
                            {{ taskStatusText(row.status) }}
                          </el-tag>
                        </template>
                      </el-table-column>
                      <el-table-column
                        prop="start_date"
                        label="计划开始"
                        width="110"
                      />
                      <el-table-column
                        prop="due_date"
                        label="计划结束"
                        width="110"
                      />
                      <el-table-column
                        v-if="project.show_points"
                        label="积分"
                        width="80"
                        align="right"
                      >
                        <template #default="{ row }">
                          {{ row.fixed_points === null ? '—' : row.fixed_points }}
                        </template>
                      </el-table-column>
                    </el-table>
                  </template>
                  <el-empty
                    v-else
                    description="项目下还没有任务"
                    class="project-task-empty"
                  />
                </section>
              </div>
            </el-tab-pane>

            <el-tab-pane label="成员" name="members">
              <div v-if="activeTab === 'members'" class="project-tab-panel">
                <section class="plane-card">
                  <div class="project-member-card-head">
                    <h2>成员</h2>
                    <el-button
                      v-if="project.can_manage"
                      type="primary"
                      size="small"
                      data-testid="project-add-member"
                      @click="openAddMemberDialog"
                    >
                      添加成员
                    </el-button>
                  </div>

                  <template v-if="project.members.length > 0">
                    <el-table
                      :data="project.members"
                      class="project-member-table"
                      data-testid="project-member-table"
                    >
                      <el-table-column
                        prop="display_name"
                        label="姓名"
                        width="120"
                      />
                      <el-table-column label="角色" min-width="140">
                        <template #default="{ row }">
                          <el-tag v-if="row.is_pm" type="primary">
                            项目经理
                          </el-tag>
                          <span v-else>
                            {{ row.member_role === 'observer' ? '观察者' : '成员' }}
                          </span>
                        </template>
                      </el-table-column>
                      <el-table-column
                        prop="open_task_count"
                        label="进行中任务数"
                        width="120"
                        align="right"
                      />
                      <el-table-column
                        v-if="project.can_manage"
                        label="操作"
                        width="90"
                      >
                        <template #default="{ row }">
                          <el-button
                            v-if="!row.is_pm"
                            link
                            type="danger"
                            size="small"
                            data-testid="project-remove-member"
                            @click="handleRemoveMember(row)"
                          >
                            移除
                          </el-button>
                        </template>
                      </el-table-column>
                    </el-table>
                  </template>
                  <el-empty
                    v-else
                    description="暂无成员"
                    class="project-member-empty"
                  />
                </section>
              </div>
            </el-tab-pane>

            <el-tab-pane label="甘特" name="gantt">
              <div v-if="activeTab === 'gantt'" class="project-tab-panel">
                <ProjectGantt
                  :project-id="projectId"
                  :can-manage="project?.can_manage ?? false"
                  :status="project?.status ?? ''"
                  :today="todayForGantt"
                />
              </div>
            </el-tab-pane>
          </el-tabs>
        </div>

        <aside class="project-detail-aside">
          <section class="plane-card">
            <h2>属性</h2>
            <dl class="property-list">
              <div>
                <dt>PM</dt>
                <dd>{{ project.pm_name }}</dd>
              </div>
              <div>
                <dt>状态</dt>
                <dd>
                  <el-tag :type="projectStatusMeta.type" effect="light">
                    {{ projectStatusMeta.label }}
                  </el-tag>
                </dd>
              </div>
              <div>
                <dt>计划周期</dt>
                <dd>{{ planPeriodText }}</dd>
              </div>
              <div>
                <dt>难度</dt>
                <dd>{{ project.difficulty }}</dd>
              </div>
              <div>
                <dt>优先级</dt>
                <dd>{{ project.priority }}</dd>
              </div>
              <div>
                <dt>成员数</dt>
                <dd>{{ project.member_count }}</dd>
              </div>
              <div>
                <dt>任务完成</dt>
                <dd>
                  {{ project.task_accepted }} / {{ project.task_total }}
                </dd>
              </div>
              <div>
                <dt>进度</dt>
                <dd>
                  <el-progress
                    :percentage="project.progress"
                    :stroke-width="8"
                    :show-text="true"
                  />
                </dd>
              </div>
            </dl>
          </section>
        </aside>
      </div>

      <ProjectFormDialog
        v-if="showEditDialog"
        v-model="showEditDialog"
        mode="edit"
        :project="project"
        @saved="handleProjectSaved"
        @cancel="showEditDialog = false"
      />

      <ProjectStatusDialog
        v-if="statusDialogVisible"
        v-model="statusDialogVisible"
        :action="statusDialogAction"
        :project="project"
        @done="handleStatusDone"
        @cancel="statusDialogVisible = false"
      />

      <el-dialog
        v-model="addMemberVisible"
        title="添加成员"
        width="420px"
        destroy-on-close
        append-to-body
        class="project-add-member-dialog"
      >
        <el-form label-position="top" @submit.prevent>
          <el-form-item label="成员" required>
            <el-select
              v-model="addMemberForm.user_id"
              filterable
              placeholder="请选择成员"
              :loading="memberOptionsLoading"
              class="project-form-full"
            >
              <el-option
                v-for="option in availableMemberOptions"
                :key="option.id"
                :label="option.display_name"
                :value="option.id"
              />
              <template #empty>
                <span v-if="memberOptionsError">{{ memberOptionsError }}</span>
                <span v-else>暂无成员可选</span>
              </template>
            </el-select>
          </el-form-item>

          <el-form-item label="角色" required>
            <el-select
              v-model="addMemberForm.member_role"
              class="project-form-full"
            >
              <el-option label="成员" value="member" />
              <el-option label="观察者" value="observer" />
            </el-select>
          </el-form-item>
        </el-form>

        <template #footer>
          <el-button @click="addMemberVisible = false">取消</el-button>
          <el-button
            type="primary"
            :loading="addMemberSubmitting"
            @click="confirmAddMember"
          >
            确定
          </el-button>
        </template>
      </el-dialog>
    </template>
  </section>
</template>

<style scoped>
.project-detail {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.project-detail-skeleton {
  padding: var(--space-6);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  background: var(--surface);
}

.project-detail-state {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-3);
}

.project-detail-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-4);
}

.project-detail-heading {
  min-width: 0;
}

.project-detail-heading h1 {
  margin: 0;
  font-size: var(--text-xl);
  font-weight: 600;
  color: var(--fg);
  overflow-wrap: anywhere;
}

.project-detail-no {
  margin: 4px 0 0;
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--muted);
}

.project-detail-head-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: var(--space-3);
  flex-wrap: wrap;
  flex-shrink: 0;
}

.project-detail-grid {
  display: flex;
  gap: var(--space-4);
  align-items: flex-start;
}

.project-detail-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.project-detail-aside {
  width: 280px;
  flex-shrink: 0;
}

.project-tab-panel {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.plane-card {
  padding: var(--space-4);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  background: var(--surface);
}

.plane-card h2 {
  margin: 0 0 var(--space-3);
  font-size: var(--text-base);
  color: var(--fg);
}

.project-overview-fields {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-3);
  margin: 0;
}

@media (min-width: 900px) {
  .project-overview-fields {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}

.project-overview-fields dt {
  font-size: var(--text-xs);
  color: var(--muted);
}

.project-overview-fields dd {
  margin: 2px 0 0;
  font-size: var(--text-sm);
  color: var(--fg);
  overflow-wrap: anywhere;
}

.project-overview-progress {
  grid-column: span 2;
}

.project-description {
  margin: 0;
  font-size: var(--text-sm);
  line-height: 1.7;
  color: var(--fg);
  white-space: pre-wrap;
}

.project-muted {
  margin: 0;
  font-size: var(--text-sm);
  color: var(--muted);
}

.project-deliverable-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: 0;
  margin: 0;
  list-style: none;
}

.project-deliverable-item {
  display: flex;
  align-items: flex-start;
  gap: var(--space-2);
  font-size: var(--text-sm);
  color: var(--fg);
}

.project-deliverable-item :deep(.el-checkbox) {
  display: flex;
  align-items: flex-start;
  gap: var(--space-2);
}

.project-deliverable-item :deep(.el-checkbox__label) {
  white-space: normal;
  line-height: 1.5;
}

.project-deliverable-mark {
  flex-shrink: 0;
  width: 18px;
  text-align: center;
  color: var(--muted);
}

.project-deliverable-text {
  overflow-wrap: anywhere;
}

.project-deliverable-item.is-done .project-deliverable-mark {
  color: var(--state-success);
}

.project-deliverable-item.is-done .project-deliverable-text {
  text-decoration: line-through;
  color: var(--muted);
}

.project-paused-alert {
  margin-top: 0;
}

.project-status-timeline {
  padding-left: var(--space-2);
}

.project-status-log-title {
  margin: 0;
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--fg);
}

.project-status-log-reason {
  margin: 4px 0 0;
  font-size: var(--text-sm);
  color: var(--fg);
}

.status-log-actor {
  margin: 2px 0 0;
  font-size: var(--text-xs);
  color: var(--muted);
}

.project-task-link {
  color: var(--accent);
  font-weight: 500;
  text-decoration: none;
}

.project-task-link:hover {
  text-decoration: underline;
}

.project-danger-item {
  color: var(--state-danger);
}

.project-member-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  margin-bottom: var(--space-3);
}

.project-member-card-head h2 {
  margin: 0;
}

.property-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  margin: 0;
}

.property-list dt {
  font-size: var(--text-xs);
  color: var(--muted);
}

.property-list dd {
  margin: 2px 0 0;
  font-size: var(--text-sm);
  color: var(--fg);
  overflow-wrap: anywhere;
}

.project-form-full {
  width: 100%;
}

.project-detail :deep(.el-table th.el-table__cell) {
  background: var(--surface-2);
  color: var(--muted);
  font-size: 10.5px;
}

.project-detail :deep(.el-table td.el-table__cell) {
  color: var(--fg);
}

@media (max-width: 1023px) {
  .project-detail-head {
    flex-direction: column;
    align-items: stretch;
  }

  .project-detail-head-actions {
    justify-content: flex-start;
  }

  .project-detail-grid {
    flex-direction: column;
  }

  .project-detail-aside {
    width: 100%;
  }
}
</style>


```

### apps/web/src/views/projects/ProjectStatusDialog.vue
```
<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { ElMessage } from 'element-plus';
import { ApiError } from '../../api/client';
import {
  cancelProject,
  completeProject,
  pauseProject,
  reopenProject,
  resumeProject,
  type ProjectDetail,
  type ProjectStatusResult,
} from '../../api/projects';

type StatusAction = 'pause' | 'resume' | 'complete' | 'reopen' | 'cancel';

type ProjectStatusDialogEmits = {
  (e: 'update:modelValue', value: boolean): void;
  (e: 'done', result?: ProjectStatusResult): void;
  (e: 'cancel'): void;
};

const props = withDefaults(
  defineProps<{
    action: StatusAction;
    project: ProjectDetail;
    modelValue?: boolean;
  }>(),
  {
    modelValue: true,
  },
);

const emit = defineEmits<ProjectStatusDialogEmits>();

const TITLES: Record<StatusAction, string> = {
  pause: '暂停项目',
  resume: '恢复项目',
  complete: '完成项目',
  reopen: '重新打开项目',
  cancel: '取消项目',
};

const SUCCESS_MESSAGES: Record<StatusAction, string> = {
  pause: '项目已暂停',
  resume: '项目已恢复',
  complete: '项目已完成',
  reopen: '项目已重新打开',
  cancel: '项目已取消',
};

const visible = computed({
  get: () => props.modelValue,
  set: (value: boolean) => emit('update:modelValue', value),
});

const actionTitle = computed(() => TITLES[props.action]);
const reasonRequired = computed(() => props.action !== 'complete');
const reasonLabel = computed(() =>
  props.action === 'complete' ? '完成原因（选填）' : '原因',
);
const reasonPlaceholder = computed(() =>
  props.action === 'complete' ? '默认：项目完成' : '请输入原因',
);

const reason = ref('');
const reasonError = ref('');
const submitting = ref(false);
const manualAdjustVisible = ref(false);
const manualAdjustIds = ref<number[]>([]);
const manualAdjustResult = ref<ProjectStatusResult | null>(null);

function messageOf(cause: unknown, fallback = '操作失败，请稍后重试'): string {
  return cause instanceof ApiError ? cause.message : fallback;
}

function resetDialog(): void {
  reason.value = '';
  reasonError.value = '';
  submitting.value = false;
  manualAdjustVisible.value = false;
  manualAdjustIds.value = [];
  manualAdjustResult.value = null;
}

watch(
  () => props.modelValue,
  (value) => {
    if (value) resetDialog();
  },
  { immediate: true },
);

watch(
  () => props.action,
  () => {
    if (props.modelValue) resetDialog();
  },
);

function validateReason(): boolean {
  const value = reason.value.trim();
  if (reasonRequired.value && value.length < 2) {
    reasonError.value = '必须填写原因';
    return false;
  }
  if (value.length > 500) {
    reasonError.value = '原因不能超过 500 字';
    return false;
  }
  reasonError.value = '';
  return true;
}

async function submit(): Promise<void> {
  if (submitting.value) return;
  if (!validateReason()) return;

  const trimmedReason = reason.value.trim() || '项目完成';
  submitting.value = true;
  reasonError.value = '';

  try {
    if (props.action === 'pause') {
      await pauseProject(props.project.id, trimmedReason);
      emit('done');
      visible.value = false;
      ElMessage.success(SUCCESS_MESSAGES.pause);
      return;
    }

    if (props.action === 'complete') {
      await completeProject(props.project.id, trimmedReason);
      emit('done');
      visible.value = false;
      ElMessage.success(SUCCESS_MESSAGES.complete);
      return;
    }

    if (props.action === 'reopen') {
      await reopenProject(props.project.id, trimmedReason);
      emit('done');
      visible.value = false;
      ElMessage.success(SUCCESS_MESSAGES.reopen);
      return;
    }

    if (props.action === 'resume') {
      const result = await resumeProject(props.project.id, trimmedReason);
      if (result.needs_manual_adjust && result.needs_manual_adjust.length > 0) {
        manualAdjustIds.value = result.needs_manual_adjust;
        manualAdjustResult.value = result;
        manualAdjustVisible.value = true;
        return;
      }
      emit('done', result);
      visible.value = false;
      ElMessage.success(SUCCESS_MESSAGES.resume);
      return;
    }

    const result = await cancelProject(props.project.id, trimmedReason);
    emit('done', result);
    visible.value = false;
    ElMessage.success(SUCCESS_MESSAGES.cancel);
  } catch (cause) {
    ElMessage.error(messageOf(cause));
  } finally {
    submitting.value = false;
  }
}

function closeManualAdjust(): void {
  const result = manualAdjustResult.value;
  manualAdjustVisible.value = false;
  manualAdjustIds.value = [];
  manualAdjustResult.value = null;
  if (!result) return;
  emit('done', result);
  visible.value = false;
}

function onCancel(): void {
  visible.value = false;
  emit('cancel');
}
</script>

<template>
  <el-dialog
    v-model="visible"
    :title="actionTitle"
    width="480px"
    destroy-on-close
    :close-on-click-modal="false"
    class="project-status-dialog"
    data-testid="project-status-dialog"
    @closed="resetDialog"
  >
    <template v-if="!manualAdjustVisible">
      <el-form label-position="top" @submit.prevent>
        <el-form-item :label="reasonLabel" :required="reasonRequired">
          <el-input
            v-model="reason"
            type="textarea"
            :rows="4"
            maxlength="500"
            show-word-limit
            :placeholder="reasonPlaceholder"
          />
        </el-form-item>
      </el-form>
      <p v-if="reasonError" class="project-status-error" role="alert">
        {{ reasonError }}
      </p>
    </template>

    <div v-else class="project-status-manual">
      <p class="project-status-manual-title">
        以下任务跨月或已到期，请手动调整周期
      </p>
      <ul class="project-status-manual-list">
        <li v-for="id in manualAdjustIds" :key="id">任务 #{{ id }}</li>
      </ul>
    </div>

    <template #footer>
      <template v-if="!manualAdjustVisible">
        <el-button @click="onCancel">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submit">
          确定
        </el-button>
      </template>
      <template v-else>
        <el-button type="primary" @click="closeManualAdjust">
          知道了
        </el-button>
      </template>
    </template>
  </el-dialog>
</template>

<style scoped>
.project-status-error {
  margin: var(--space-2) 0 0;
  color: var(--state-danger);
  font-size: var(--text-sm);
}

.project-status-manual {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.project-status-manual-title {
  margin: 0;
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--fg);
}

.project-status-manual-list {
  margin: 0;
  padding-left: 1.2em;
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  font-size: var(--text-sm);
  color: var(--fg);
}
</style>

```

## 你上一轮写入、当前工作树中的文件（在此基础上修改，输出时仍给整文件）
### apps/web/src/api/cycle-change.ts
```
import { get, post } from './client';

export type CycleChangeStatus = 'pending' | 'approved' | 'rejected';

export interface CycleChangeRequest {
  id: string;
  taskId: string;
  reason: string;
  before: { startDate: string; dueDate: string; planDays: number };
  after: { startDate: string; dueDate: string; planDays: number };
  status: CycleChangeStatus;
  countNo: number;
  createdAt: string;
}

interface CycleChangeApiRow {
  id: number;
  task_id: number;
  reason: string;
  before: { startDate?: string; dueDate?: string; planDays?: number };
  after: { startDate?: string; dueDate?: string; planDays?: number };
  status: CycleChangeStatus;
  count_no: number;
  created_at: string;
}

function toRequest(row: CycleChangeApiRow): CycleChangeRequest {
  return {
    id: String(row.id),
    taskId: String(row.task_id),
    reason: row.reason,
    before: {
      startDate: row.before?.startDate ?? '',
      dueDate: row.before?.dueDate ?? '',
      planDays: Number(row.before?.planDays ?? 0),
    },
    after: {
      startDate: row.after?.startDate ?? '',
      dueDate: row.after?.dueDate ?? '',
      planDays: Number(row.after?.planDays ?? 0),
    },
    status: row.status,
    countNo: row.count_no,
    createdAt: row.created_at,
  };
}

export function createCycleChangeRequest(
  taskId: string,
  payload: {
    reason: string;
    newStartDate?: string;
    newDueDate?: string;
    newPlanDays?: number;
  },
): Promise<CycleChangeRequest> {
  return post<CycleChangeApiRow>('/cycle-change/requests', {
    body: {
      taskId: Number(taskId),
      reason: payload.reason,
      ...(payload.newStartDate ? { newStartDate: payload.newStartDate } : {}),
      ...(payload.newDueDate ? { newDueDate: payload.newDueDate } : {}),
      ...(payload.newPlanDays !== undefined
        ? { newPlanDays: payload.newPlanDays }
        : {}),
    },
  }).then(toRequest);
}

export async function getCycleChangeRequests(
  taskId: string,
): Promise<CycleChangeRequest[]> {
  const response = await get<{ items: CycleChangeApiRow[] }>(
    '/cycle-change/requests',
    { query: { taskId, page: 1, pageSize: 50 } },
  );
  return (response.items ?? []).map(toRequest);
}

export function directAdjustCycle(
  taskId: string,
  payload: {
    reason: string;
    newStartDate: string;
    newDueDate: string;
    newPlanDays: number;
  },
): Promise<CycleChangeRequest> {
  return post<CycleChangeApiRow>('/cycle-change/direct-adjust', {
    body: {
      taskId: Number(taskId),
      reason: payload.reason,
      newStartDate: payload.newStartDate,
      newDueDate: payload.newDueDate,
      newPlanDays: payload.newPlanDays,
    },
  }).then(toRequest);
}

```

### apps/web/src/api/projects.ts
```
import { get, patch, post, del, put } from './client';

export type ProjectStatus = 'active' | 'paused' | 'completed' | 'cancelled';

export interface ProjectSummary {
  id: number;
  code: string;
  name: string;
  description: string;
  difficulty: string;
  priority: string;
  status: ProjectStatus;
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

export interface ProjectMember {
  user_id: number;
  display_name: string;
  member_role: 'member' | 'observer';
  is_pm: boolean;
  open_task_count: number;
}

export interface ProjectDetail extends ProjectSummary {
  deliverables: Array<{ text: string; done: boolean }>;
  paused_at: string | null;
  created_at: string;
  members: ProjectMember[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function asRecord(value: unknown): Record<string, unknown> {
  return isRecord(value) ? value : {};
}

function asRecordList(value: unknown): Array<Record<string, unknown>> {
  return Array.isArray(value) ? value.filter(isRecord) : [];
}

function toNumber(value: unknown): number {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function toNullableNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function toText(value: unknown): string {
  if (typeof value === 'string') return value;
  if (value === null || value === undefined) return '';
  return String(value);
}

function toNullableText(value: unknown): string | null {
  if (value === null || value === undefined || value === '') return null;
  return String(value);
}

function toBoolean(value: unknown): boolean {
  return Boolean(value);
}

function asProjectStatus(value: unknown): ProjectStatus {
  const status = toText(value);
  if (
    status === 'active' ||
    status === 'paused' ||
    status === 'completed' ||
    status === 'cancelled'
  ) {
    return status;
  }
  return 'active';
}

function asMemberRole(value: unknown): ProjectMember['member_role'] {
  return toText(value) === 'observer' ? 'observer' : 'member';
}

function normalizeProjectSummary(row: Record<string, unknown>): ProjectSummary {
  return {
    id: toNumber(row.id),
    code: toText(row.code),
    name: toText(row.name),
    description: toText(row.description),
    difficulty: toText(row.difficulty),
    priority: toText(row.priority),
    status: asProjectStatus(row.status),
    pm_id: toNumber(row.pm_id),
    pm_name: toText(row.pm_name),
    member_count: toNumber(row.member_count),
    task_total: toNumber(row.task_total),
    task_accepted: toNumber(row.task_accepted),
    progress: toNumber(row.progress),
    plan_start: toNullableText(row.plan_start),
    plan_end: toNullableText(row.plan_end),
    can_manage: toBoolean(row.can_manage),
    show_points: toBoolean(row.show_points),
  };
}

function normalizeProjectDetail(row: Record<string, unknown>): ProjectDetail {
  return {
    ...normalizeProjectSummary(row),
    deliverables: asRecordList(row.deliverables).map((item) => ({
      text: toText(item.text),
      done: toBoolean(item.done),
    })),
    paused_at: toNullableText(row.paused_at),
    created_at: toText(row.created_at),
    members: asRecordList(row.members).map((member) => ({
      user_id: toNumber(member.user_id),
      display_name: toText(member.display_name),
      member_role: asMemberRole(member.member_role),
      is_pm: toBoolean(member.is_pm),
      open_task_count: toNumber(member.open_task_count),
    })),
  };
}

export async function listProjects(params?: {
  status?: string;
  keyword?: string;
}): Promise<ProjectSummary[]> {
  const response = await get<{ items: ProjectSummary[] }>('/projects', {
    query: params,
  });
  return response.items.map((item) =>
    normalizeProjectSummary(asRecord(item)),
  );
}

export async function getProject(id: string | number): Promise<ProjectDetail> {
  const row = await get<ProjectDetail>(
    `/projects/${encodeURIComponent(String(id))}`,
  );
  return normalizeProjectDetail(asRecord(row));
}

export interface ProjectTask {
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

export interface ProjectStatusLog {
  id: number;
  from_status: string;
  to_status: string;
  reason: string;
  actor_id: number;
  actor_name: string;
  created_at: string;
}

function normalizeProjectTask(row: Record<string, unknown>): ProjectTask {
  return {
    id: toNumber(row.id),
    task_no: toText(row.task_no),
    title: toText(row.title),
    category: toText(row.category),
    owner_id: toNumber(row.owner_id),
    owner_name: toText(row.owner_name),
    status: toText(row.status),
    progress: toNumber(row.progress),
    start_date: toText(row.start_date),
    due_date: toText(row.due_date),
    plan_days: toNumber(row.plan_days),
    fixed_points: toNullableNumber(row.fixed_points),
    predecessor_task_id: toNullableNumber(row.predecessor_task_id),
    predecessor_lag_days: toNumber(row.predecessor_lag_days),
  };
}

function normalizeProjectStatusLog(
  row: Record<string, unknown>,
): ProjectStatusLog {
  return {
    id: toNumber(row.id),
    from_status: toText(row.from_status),
    to_status: toText(row.to_status),
    reason: toText(row.reason),
    actor_id: toNumber(row.actor_id),
    actor_name: toText(row.actor_name),
    created_at: toText(row.created_at),
  };
}

export async function listProjectTasks(
  id: string,
): Promise<{ items: ProjectTask[] }> {
  const response = await get<{ items: unknown }>(
    `/projects/${encodeURIComponent(id)}/tasks`,
  );
  return {
    items: asRecordList(response.items).map((item) =>
      normalizeProjectTask(item),
    ),
  };
}

export async function listProjectStatusLogs(
  id: string,
): Promise<{ items: ProjectStatusLog[] }> {
  const response = await get<{ items: unknown }>(
    `/projects/${encodeURIComponent(id)}/status-logs`,
  );
  return {
    items: asRecordList(response.items).map((item) =>
      normalizeProjectStatusLog(item),
    ),
  };
}

export interface ProjectDeliverable {
  text: string;
  done: boolean;
}

export type ProjectDifficulty = 'S' | 'M' | 'L' | 'XL';
export type ProjectPriority = 'P0' | 'P1' | 'P2' | 'P3';

export interface MemberOption {
  id: number;
  display_name: string;
}

export interface ProjectCreatePayload {
  name: string;
  description?: string;
  difficulty?: ProjectDifficulty;
  priority?: ProjectPriority;
  pm_id: number;
  member_ids?: number[];
  deliverables?: string[];
}

export interface ProjectUpdatePayload {
  name?: string;
  description?: string;
  difficulty?: ProjectDifficulty;
  priority?: ProjectPriority;
  deliverables?: ProjectDeliverable[];
  pm_id?: number;
}

function normalizeMemberOption(row: Record<string, unknown>): MemberOption {
  return {
    id: toNumber(row.id),
    display_name: toText(row.display_name),
  };
}

export async function listMemberOptions(): Promise<MemberOption[]> {
  const response = await get<{ items: unknown }>('/projects/member-options');
  return asRecordList(response.items).map((item) =>
    normalizeMemberOption(item),
  );
}

export async function createProject(
  payload: ProjectCreatePayload,
): Promise<ProjectDetail> {
  const row = await post<ProjectDetail>('/projects', { body: payload });
  return normalizeProjectDetail(asRecord(row));
}

export async function updateProject(
  id: number,
  payload: ProjectUpdatePayload,
): Promise<ProjectDetail> {
  const row = await patch<ProjectDetail>(
    `/projects/${encodeURIComponent(String(id))}`,
    { body: payload },
  );
  return normalizeProjectDetail(asRecord(row));
}

export interface AddProjectMemberPayload {
  user_id: number;
  member_role?: 'member' | 'observer';
}

export interface ProjectStatusResult {
  project: ProjectDetail;
  shifted_task_ids?: number[];
  needs_manual_adjust?: number[];
  shift_workdays?: number;
  cancelled_task_ids?: number[];
}

function toNumberList(value: unknown): number[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => toNumber(item));
}

function normalizeProjectStatusResult(
  row: Record<string, unknown>,
): ProjectStatusResult {
  const result: ProjectStatusResult = {
    project: normalizeProjectDetail(asRecord(row.project)),
  };

  if (Array.isArray(row.shifted_task_ids)) {
    result.shifted_task_ids = toNumberList(row.shifted_task_ids);
  }
  if (Array.isArray(row.needs_manual_adjust)) {
    result.needs_manual_adjust = toNumberList(row.needs_manual_adjust);
  }
  if (Array.isArray(row.cancelled_task_ids)) {
    result.cancelled_task_ids = toNumberList(row.cancelled_task_ids);
  }
  if (
    row.shift_workdays !== undefined &&
    row.shift_workdays !== null &&
    row.shift_workdays !== ''
  ) {
    result.shift_workdays = toNumber(row.shift_workdays);
  }

  return result;
}

export async function deleteProject(id: number): Promise<void> {
  await del<void>(`/projects/${encodeURIComponent(String(id))}`);
}

export async function addProjectMember(
  id: number,
  payload: AddProjectMemberPayload,
): Promise<ProjectDetail> {
  const row = await post<ProjectDetail>(
    `/projects/${encodeURIComponent(String(id))}/members`,
    { body: payload },
  );
  return normalizeProjectDetail(asRecord(row));
}

export async function removeProjectMember(
  id: number,
  userId: number,
): Promise<void> {
  await del<void>(
    `/projects/${encodeURIComponent(String(id))}/members/${encodeURIComponent(String(userId))}`,
  );
}

export async function completeProject(
  id: number,
  reason?: string,
): Promise<ProjectDetail> {
  const body = reason === undefined ? { reason: '项目完成' } : { reason };
  const row = await post<ProjectDetail>(
    `/projects/${encodeURIComponent(String(id))}/complete`,
    { body },
  );
  return normalizeProjectDetail(asRecord(row));
}

export async function reopenProject(
  id: number,
  reason: string,
): Promise<ProjectDetail> {
  const row = await post<ProjectDetail>(
    `/projects/${encodeURIComponent(String(id))}/reopen`,
    { body: { reason } },
  );
  return normalizeProjectDetail(asRecord(row));
}

export async function pauseProject(
  id: number,
  reason: string,
): Promise<ProjectDetail> {
  const row = await post<ProjectDetail>(
    `/projects/${encodeURIComponent(String(id))}/pause`,
    { body: { reason } },
  );
  return normalizeProjectDetail(asRecord(row));
}

export async function resumeProject(
  id: number,
  reason: string,
): Promise<ProjectStatusResult> {
  const row = await post<ProjectStatusResult>(
    `/projects/${encodeURIComponent(String(id))}/resume`,
    { body: { reason } },
  );
  return normalizeProjectStatusResult(asRecord(row));
}

export async function cancelProject(
  id: number,
  reason: string,
): Promise<ProjectStatusResult> {
  const row = await post<ProjectStatusResult>(
    `/projects/${encodeURIComponent(String(id))}/cancel`,
    { body: { reason } },
  );
  return normalizeProjectStatusResult(asRecord(row));
}

export interface ProjectGanttTask {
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

export interface ProjectGanttResponse {
  project: {
    id: number;
    code: string;
    name: string;
    status: string;
  };
  can_manage: boolean;
  tasks: ProjectGanttTask[];
}

export function getProjectGantt(
  projectId: string | number,
): Promise<ProjectGanttResponse> {
  return get<ProjectGanttResponse>(
    `/projects/${encodeURIComponent(String(projectId))}/gantt`,
  );
}

export interface SetPredecessorResult {
  taskId: number;
  predecessorTaskId: number | null;
  predecessorLagDays: number;
}

interface SetPredecessorApiRow {
  task_id: number;
  predecessor_task_id: number | null;
  predecessor_lag_days: number;
}

export function setTaskPredecessor(
  projectId: string,
  taskId: string,
  predecessorTaskId: number,
  lagDays: number,
): Promise<SetPredecessorResult> {
  return put<SetPredecessorApiRow>(
    `/projects/${encodeURIComponent(projectId)}/tasks/${encodeURIComponent(taskId)}/predecessor`,
    {
      body: {
        predecessor_task_id: predecessorTaskId,
        lag_days: lagDays,
      },
    },
  ).then((row) => ({
    taskId: row.task_id,
    predecessorTaskId: row.predecessor_task_id,
    predecessorLagDays: row.predecessor_lag_days,
  }));
}

export function clearTaskPredecessor(
  projectId: string,
  taskId: string,
): Promise<SetPredecessorResult> {
  return put<SetPredecessorApiRow>(
    `/projects/${encodeURIComponent(projectId)}/tasks/${encodeURIComponent(taskId)}/predecessor`,
    {
      body: {
        predecessor_task_id: null,
      },
    },
  ).then((row) => ({
    taskId: row.task_id,
    predecessorTaskId: row.predecessor_task_id,
    predecessorLagDays: row.predecessor_lag_days,
  }));
}

```

### apps/web/src/api/tasks.ts
```
import { get, patch, post } from './client';

export interface Task {
  id: number;
  taskNo: string;
  title: string;
  status: string;
  priority: string;
  dueDate: string;
  progress: number;
  category: string;
  planDays: number;
  ownerName: string;
  periodMonth: string;
}

interface TaskApiRow {
  id: number;
  task_no: string;
  title: string;
  status: string;
  priority: string;
  due_date: string;
  progress: number;
  category: string;
  plan_days: number;
  owner_name: string;
  period_month: string;
}

interface TaskListResponse {
  items: TaskApiRow[];
  page: number;
  pageSize: number;
  total: number;
}

export interface TaskListParams {
  page?: number;
  pageSize?: number;
  sort?: string;
  status?: string;
  month?: string;
}

export interface TaskOwnerOption {
  id: number;
  displayName: string;
  orgUnitName: string | null;
  roles: string[];
}

interface TaskOwnerOptionRow {
  id: number;
  display_name: string;
  org_unit_name: string | null;
  roles: string[];
}

interface TaskOwnerOptionsResponse {
  items: TaskOwnerOptionRow[];
}

export interface TaskDetail extends Task {
  ownerId: number;
  startDate: string;
  fixedPoints: number;
  isCrossMonth: boolean;
  dod?: Array<{ name: string; criteria: string; evidence: string }>;
  monthAllocs?: Array<{
    month: string;
    planDays: number;
    prepaidPoints: number;
  }>;
  blockedReason?: string;
  blockedFollowUpDate?: string;
}

interface TaskDetailApiRow extends TaskApiRow {
  owner_id: number;
  start_date: string;
  fixed_points: number;
  is_cross_month: boolean;
  dod?: Array<{ name: string; criteria: string; evidence: string }>;
  month_allocs?: Array<{
    month: string;
    plan_days: number;
    prepaid_points: number;
  }>;
  blocked_reason?: string;
  blocked_follow_up_date?: string;
}

function toTask(row: TaskApiRow): Task {
  return {
    id: row.id,
    taskNo: row.task_no,
    title: row.title,
    status: row.status,
    priority: row.priority,
    dueDate: row.due_date,
    progress: row.progress,
    category: row.category,
    planDays: row.plan_days,
    ownerName: row.owner_name,
    periodMonth: row.period_month,
  };
}

function toTaskDetail(row: TaskDetailApiRow): TaskDetail {
  return {
    ...toTask(row),
    ownerId: row.owner_id,
    startDate: row.start_date,
    fixedPoints: row.fixed_points,
    isCrossMonth: row.is_cross_month,
    ...(row.dod ? { dod: row.dod } : {}),
    ...(row.month_allocs
      ? {
          monthAllocs: row.month_allocs.map((alloc) => ({
            month: alloc.month,
            planDays: alloc.plan_days,
            prepaidPoints: alloc.prepaid_points,
          })),
        }
      : {}),
    ...(row.blocked_reason ? { blockedReason: row.blocked_reason } : {}),
    ...(row.blocked_follow_up_date
      ? { blockedFollowUpDate: row.blocked_follow_up_date }
      : {}),
  };
}

function toOwnerOption(row: TaskOwnerOptionRow): TaskOwnerOption {
  return {
    id: row.id,
    displayName: row.display_name,
    orgUnitName: row.org_unit_name,
    roles: row.roles,
  };
}

export async function listMyTasks(
  params: TaskListParams = {},
): Promise<{ items: Task[]; page: number; pageSize: number; total: number }> {
  const response = await get<TaskListResponse>('/tasks', {
    query: {
      owner: 'me',
      page: params.page ?? 1,
      pageSize: params.pageSize ?? 20,
      sort: params.sort ?? '-due_date',
      status: params.status,
      month: params.month,
    },
  });
  return {
    items: response.items.map(toTask),
    page: response.page,
    pageSize: response.pageSize,
    total: response.total,
  };
}

export async function listTasks(
  params: TaskListParams & { owner?: 'me' | 'all' } = {},
): Promise<{ items: Task[]; page: number; pageSize: number; total: number }> {
  const query: Record<string, string | number | boolean | undefined | null> = {
    page: params.page ?? 1,
    pageSize: params.pageSize ?? 20,
    sort: params.sort ?? '-due_date',
    status: params.status,
    month: params.month,
  };
  // owner 缺省或为 'all' 时，不带 owner 查询参数，由后端返回当前用户有权限看到的全部任务；
  // 仅当显式传 owner: 'me' 时，限制为我的任务。
  if (params.owner === 'me') {
    query.owner = 'me';
  }
  const response = await get<TaskListResponse>('/tasks', { query });
  return {
    items: response.items.map(toTask),
    page: response.page,
    pageSize: response.pageSize,
    total: response.total,
  };
}

export async function getTask(id: string): Promise<Task> {
  const row = await get<TaskApiRow>(`/tasks/${encodeURIComponent(id)}`);
  return toTask(row);
}

export async function getTaskDetail(id: string): Promise<TaskDetail> {
  const row = await get<TaskDetailApiRow>(`/tasks/${encodeURIComponent(id)}`);
  return toTaskDetail(row);
}

export function updateProgress(id: string, progress: number): Promise<Task> {
  return post<TaskApiRow>(`/tasks/${encodeURIComponent(id)}/progress`, {
    body: { progress },
  }).then(toTask);
}

export function transitionTask(
  id: string,
  to: string,
  reason?: string,
): Promise<Task> {
  return post<TaskApiRow>(`/tasks/${encodeURIComponent(id)}/transition`, {
    body: reason ? { to, reason } : { to },
  }).then(toTask);
}

export function blockTask(
  id: string,
  reason: string,
  followUpDate: string,
): Promise<Task> {
  return post<TaskApiRow>(`/tasks/${encodeURIComponent(id)}/block`, {
    body: { reason, follow_up_date: followUpDate },
  }).then(toTask);
}

export function unblockTask(id: string): Promise<Task> {
  return post<TaskApiRow>(`/tasks/${encodeURIComponent(id)}/transition`, {
    body: { to: 'active' },
  }).then(toTask);
}

export function submitForAcceptance(id: string): Promise<Task> {
  return post<TaskApiRow>(`/tasks/${encodeURIComponent(id)}/transition`, {
    body: { to: 'pending' },
  }).then(toTask);
}

export async function listOwnerOptions(): Promise<TaskOwnerOption[]> {
  const response = await get<TaskOwnerOptionsResponse>('/tasks/owner-options');
  return response.items.map(toOwnerOption);
}

export interface CreateTaskInput {
  title: string;
  category: string;
  workTypeCode: string;
  priority: string;
  ownerId: number;
  startDate: string;
  dueDate: string;
  planDays: number;
  dod: Array<{ deliverable: string; criteria: string; evidenceReq: string }>;
  isCrossMonth: boolean;
  monthAllocs?: Array<{ month: string; planDays: number }>;
}

export function createTask(input: CreateTaskInput): Promise<Task> {
  return post<TaskApiRow>('/tasks', {
    body: {
      title: input.title,
      category: input.category,
      work_type_code: input.workTypeCode,
      priority: input.priority,
      owner_id: input.ownerId,
      start_date: input.startDate,
      due_date: input.dueDate,
      plan_days: input.planDays,
      dod: input.dod.map((item) => ({
        name: item.deliverable,
        criteria: item.criteria,
        evidence: item.evidenceReq,
      })),
      is_cross_month: input.isCrossMonth,
      ...(input.monthAllocs
        ? {
            month_allocs: input.monthAllocs.map((item) => ({
              month: item.month,
              plan_days: item.planDays,
            })),
          }
        : {}),
    },
  }).then(toTask);
}

export function updateTaskDates(
  id: string,
  payload: { startDate: string; dueDate: string },
): Promise<Task> {
  return patch<TaskApiRow>(`/tasks/${encodeURIComponent(id)}`, {
    body: {
      start_date: payload.startDate,
      due_date: payload.dueDate,
    },
  }).then(toTask);
}

```

### apps/web/src/types/frappe-gantt.d.ts
```
declare module 'frappe-gantt' {
  export interface FrappeGanttTask {
    id: string;
    name: string;
    start: string;
    end: string;
    progress: number;
    dependencies?: string;
    custom_class?: string;
  }

  export interface FrappeGanttOptions {
    view_mode?: 'Day' | 'Week' | 'Month';
    readonly?: boolean;
    language?: string;
    on_click?: (task: FrappeGanttTask) => void;
    on_date_change?: (
      task: FrappeGanttTask,
      start: Date,
      end: Date,
    ) => void | Promise<void>;
    custom_popup_html?: (task: FrappeGanttTask) => string;
    popup?: (task: FrappeGanttTask) => string;
  }

  export default class Gantt {
    constructor(
      element: HTMLElement | string,
      tasks: FrappeGanttTask[],
      options?: FrappeGanttOptions,
    );
    change_view_mode(mode: 'Day' | 'Week' | 'Month'): void;
  }
}

declare module '*frappe-gantt/dist/frappe-gantt.css';

```

### apps/web/src/views/projects/GanttAdjustDialog.spec.ts
```
import { afterEach, describe, expect, it } from 'vitest';
import {
  DOMWrapper,
  mount,
  type VueWrapper,
} from '@vue/test-utils';
import { nextTick } from 'vue';
import ElementPlus from 'element-plus';
import GanttAdjustDialog from './GanttAdjustDialog.vue';

interface MountOverrides {
  modelValue?: boolean;
  task?: {
    id: number;
    title: string;
    startDate: string;
    dueDate: string;
  } | null;
  mode?: 'adjust' | 'request';
  newStartDate?: string;
  newDueDate?: string;
}

const mountedWrappers: VueWrapper[] = [];

function mountDialog(overrides: MountOverrides = {}) {
  const wrapper = mount(GanttAdjustDialog, {
    attachTo: document.body,
    props: {
      modelValue: true,
      task: {
        id: 100,
        title: '实现登录接口',
        startDate: '2025-01-01',
        dueDate: '2025-01-15',
      },
      mode: 'adjust',
      newStartDate: '2025-03-05',
      newDueDate: '2025-03-14',
      ...overrides,
    },
    global: {
      plugins: [ElementPlus],
    },
  });
  mountedWrappers.push(wrapper);
  return wrapper;
}

function bodyButton(text: string): DOMWrapper<HTMLButtonElement> {
  const button = Array.from(document.body.querySelectorAll('button')).find(
    (item) => item.textContent?.includes(text),
  );
  if (!button) throw new Error(`未找到按钮：${text}`);
  return new DOMWrapper(button);
}

function bodyTextarea(): DOMWrapper<HTMLTextAreaElement> {
  const textarea = document.body.querySelector('textarea');
  if (!textarea) throw new Error('未找到原因输入框');
  return new DOMWrapper(textarea);
}

afterEach(() => {
  for (const wrapper of mountedWrappers.splice(0)) {
    wrapper.unmount();
  }
  document.body.replaceChildren();
});

describe('GanttAdjustDialog', () => {
  it('mode=adjust 时标题为调整周期', async () => {
    mountDialog({ mode: 'adjust' });
    await nextTick();

    expect(document.body.textContent).toContain('调整周期');
  });

  it('mode=request 时标题为申请周期变更', async () => {
    mountDialog({ mode: 'request' });
    await nextTick();

    expect(document.body.textContent).toContain('申请周期变更');
  });

  it('原因少于 20 字时确认按钮禁用并显示还需 N 字', async () => {
    mountDialog({ mode: 'request' });
    await nextTick();

    await bodyTextarea().setValue('测试原因');
    await nextTick();

    const confirmButton = bodyButton('提交申请');

    expect(confirmButton.element.disabled).toBe(true);
    expect(document.body.textContent).toContain('还需 16 字');
  });

  it('原因达到 20 字时确认按钮可用', async () => {
    mountDialog({ mode: 'adjust' });
    await nextTick();

    await bodyTextarea().setValue(
      '这是一段足够长的周期变更原因说明文字内容',
    );
    await nextTick();

    const confirmButton = bodyButton('确认调整');

    expect(confirmButton.element.disabled).toBe(false);
    expect(document.body.textContent).not.toContain('还需');
  });

  it('点击确认触发 confirm 事件', async () => {
    const wrapper = mountDialog({ mode: 'adjust' });
    await nextTick();

    const reason = '这是一段足够长的周期变更原因说明文字内容';
    await bodyTextarea().setValue(reason);
    await nextTick();

    await bodyButton('确认调整').trigger('click');

    expect(wrapper.emitted('confirm')?.[0]).toEqual([{ reason }]);
  });

  it('点击取消触发 cancel 事件', async () => {
    const wrapper = mountDialog({ mode: 'request' });
    await nextTick();

    await bodyButton('取消').trigger('click');

    expect(wrapper.emitted('cancel')).toBeTruthy();
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([false]);
  });
});

```

### apps/web/src/views/projects/GanttAdjustDialog.vue
```
<script setup lang="ts">
import { computed, ref, watch } from 'vue';

interface AdjustTask {
  id: number;
  title: string;
  startDate: string;
  dueDate: string;
}

type GanttAdjustDialogEmits = {
  (e: 'update:modelValue', value: boolean): void;
  (e: 'confirm', payload: { reason: string }): void;
  (e: 'cancel'): void;
};

const props = withDefaults(
  defineProps<{
    modelValue: boolean;
    task: AdjustTask | null;
    mode: 'adjust' | 'request';
    newStartDate: string;
    newDueDate: string;
    submitting?: boolean;
  }>(),
  {
    modelValue: false,
    task: null,
    mode: 'request',
    newStartDate: '',
    newDueDate: '',
    submitting: false,
  },
);

const emit = defineEmits<GanttAdjustDialogEmits>();

const reason = ref('');
const error = ref('');

const reasonRemaining = computed(() =>
  Math.max(0, 20 - reason.value.trim().length),
);

watch(
  () => props.modelValue,
  (visible) => {
    if (visible) {
      reason.value = '';
      error.value = '';
    }
  },
);

function handleClose(): void {
  error.value = '';
  emit('update:modelValue', false);
  emit('cancel');
}

function handleConfirm(): void {
  if (props.submitting || reasonRemaining.value > 0) return;
  emit('confirm', { reason: reason.value.trim() });
}
</script>

<template>
  <el-dialog
    :model-value="modelValue"
    :title="mode === 'adjust' ? '调整周期' : '申请周期变更'"
    width="480px"
    append-to-body
    @update:model-value="handleClose"
  >
    <div class="gantt-adjust-info">
      <p><strong>任务：</strong>{{ task?.title }}</p>
      <p><strong>原周期：</strong>{{ task?.startDate }} ~ {{ task?.dueDate }}</p>
      <p><strong>新周期：</strong>{{ newStartDate }} ~ {{ newDueDate }}</p>
    </div>
    <el-form label-position="top">
      <el-form-item label="原因">
        <el-input
          v-model="reason"
          type="textarea"
          :rows="3"
          maxlength="2000"
          placeholder="请填写调整原因（至少 20 字）"
        />
      </el-form-item>
    </el-form>
    <p v-if="reasonRemaining > 0" class="gantt-dialog-hint">
      还需 {{ reasonRemaining }} 字
    </p>
    <p v-if="error" class="gantt-dialog-error" role="alert">{{ error }}</p>
    <template #footer>
      <el-button size="small" @click="handleClose">取消</el-button>
      <el-button
        size="small"
        type="primary"
        :loading="submitting"
        :disabled="reasonRemaining > 0 || submitting"
        @click="handleConfirm"
      >
        {{ mode === 'adjust' ? '确认调整' : '提交申请' }}
      </el-button>
    </template>
  </el-dialog>
</template>

<style scoped>
.gantt-adjust-info {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  margin-bottom: var(--space-4);
}

.gantt-adjust-info p {
  margin: 0;
  font-size: var(--text-sm);
  color: var(--fg);
  overflow-wrap: anywhere;
}

.gantt-dialog-hint {
  margin: var(--space-2) 0 0;
  font-size: var(--text-xs);
  color: var(--muted);
}

.gantt-dialog-error {
  margin: var(--space-2) 0 0;
  font-size: var(--text-sm);
  color: var(--state-danger);
}
</style>

```

### apps/web/src/views/projects/GanttPredecessorDialog.spec.ts
```
import { afterEach, describe, expect, it } from 'vitest';
import {
  DOMWrapper,
  mount,
  type VueWrapper,
} from '@vue/test-utils';
import { nextTick } from 'vue';
import ElementPlus from 'element-plus';
import GanttPredecessorDialog from './GanttPredecessorDialog.vue';
import type { ProjectGanttTask } from '../../api/projects';

interface MountOverrides {
  modelValue?: boolean;
  task?: ProjectGanttTask | null;
  tasks?: ProjectGanttTask[];
}

interface PredecessorDialogExposed {
  availableTaskIds: number[];
  setPredecessorTaskId: (id: number | null) => void;
}

const mountedWrappers: VueWrapper[] = [];

function makeTask(overrides: Partial<ProjectGanttTask> = {}): ProjectGanttTask {
  return {
    id: 100,
    task_no: 'T-001',
    title: '任务A',
    owner_id: 10,
    owner_name: '张三',
    status: 'active',
    progress: 0,
    start_date: '2025-01-01',
    due_date: '2025-01-15',
    predecessor_task_id: null,
    predecessor_lag_days: 0,
    ...overrides,
  };
}

function mountDialog(overrides: MountOverrides = {}) {
  const currentTask =
    overrides.task === undefined
      ? makeTask({
          id: 1,
          task_no: 'T-001',
          predecessor_task_id: null,
        })
      : overrides.task;
  const tasks =
    overrides.tasks ??
    [
      currentTask,
      makeTask({
        id: 2,
        task_no: 'T-002',
        title: '任务B',
        status: 'active',
      }),
      makeTask({
        id: 3,
        task_no: 'T-003',
        title: '任务C',
        status: 'cancelled',
      }),
    ].filter((item): item is ProjectGanttTask => item !== null);

  const wrapper = mount(GanttPredecessorDialog, {
    attachTo: document.body,
    props: {
      modelValue: true,
      projectId: '1',
      task: currentTask,
      tasks,
      ...overrides,
    },
    global: {
      plugins: [ElementPlus],
    },
  });
  mountedWrappers.push(wrapper);
  return wrapper;
}

function bodyButton(text: string): DOMWrapper<HTMLButtonElement> {
  const button = Array.from(document.body.querySelectorAll('button')).find(
    (item) => item.textContent?.includes(text),
  );
  if (!button) throw new Error(`未找到按钮：${text}`);
  return new DOMWrapper(button);
}

function getExposed(wrapper: VueWrapper): PredecessorDialogExposed {
  return wrapper.vm as unknown as PredecessorDialogExposed;
}

afterEach(() => {
  for (const wrapper of mountedWrappers.splice(0)) {
    wrapper.unmount();
  }
  document.body.replaceChildren();
});

describe('GanttPredecessorDialog', () => {
  it('前置任务列表不含自身', () => {
    const wrapper = mountDialog();

    expect(getExposed(wrapper).availableTaskIds).toEqual([2]);
  });

  it('前置任务列表不含已取消任务', () => {
    const wrapper = mountDialog({
      tasks: [
        makeTask({ id: 1, status: 'active' }),
        makeTask({ id: 2, status: 'cancelled' }),
        makeTask({ id: 3, status: 'active' }),
      ],
    });

    expect(getExposed(wrapper).availableTaskIds).toEqual([3]);
  });

  it('未选前置任务时保存按钮禁用', async () => {
    mountDialog({
      task: makeTask({
        id: 1,
        predecessor_task_id: null,
      }),
    });
    await nextTick();

    expect(bodyButton('保存').element.disabled).toBe(true);
  });

  it('选择前置任务后保存按钮可用', async () => {
    const wrapper = mountDialog();
    await nextTick();

    getExposed(wrapper).setPredecessorTaskId(2);
    await nextTick();

    expect(bodyButton('保存').element.disabled).toBe(false);
  });

  it('点击保存触发 saved 事件', async () => {
    const wrapper = mountDialog();
    await nextTick();

    getExposed(wrapper).setPredecessorTaskId(2);
    await nextTick();

    await bodyButton('保存').trigger('click');

    expect(wrapper.emitted('saved')?.[0]).toEqual([
      { predecessorTaskId: 2, lagDays: 0 },
    ]);
  });

  it('已有前置时显示清除按钮', async () => {
    mountDialog({
      task: makeTask({
        id: 1,
        predecessor_task_id: 2,
        predecessor_lag_days: 2,
      }),
    });
    await nextTick();

    expect(bodyButton('清除前置')).toBeTruthy();
  });

  it('点击清除触发 cleared 事件', async () => {
    const wrapper = mountDialog({
      task: makeTask({
        id: 1,
        predecessor_task_id: 2,
      }),
    });
    await nextTick();

    await bodyButton('清除前置').trigger('click');

    expect(wrapper.emitted('cleared')).toBeTruthy();
  });
});

```

### apps/web/src/views/projects/GanttPredecessorDialog.vue
```
<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import type { ProjectGanttTask } from '../../api/projects';

type GanttPredecessorDialogEmits = {
  (e: 'update:modelValue', value: boolean): void;
  (
    e: 'saved',
    payload: { predecessorTaskId: number; lagDays: number },
  ): void;
  (e: 'cleared'): void;
};

const props = withDefaults(
  defineProps<{
    modelValue: boolean;
    projectId: string | number;
    task: ProjectGanttTask | null;
    tasks: ProjectGanttTask[];
    submitting?: boolean;
  }>(),
  {
    modelValue: false,
    task: null,
    tasks: () => [],
    submitting: false,
  },
);

const emit = defineEmits<GanttPredecessorDialogEmits>();

const predecessorTaskId = ref<number | null>(null);
const lagDays = ref(0);
const error = ref('');

const availableTasks = computed(() =>
  props.tasks.filter(
    (item) => item.id !== props.task?.id && item.status !== 'cancelled',
  ),
);

const availableTaskIds = computed(() =>
  availableTasks.value.map((item) => item.id),
);

function initFromTask(): void {
  error.value = '';
  const current = props.task;
  if (!current) {
    predecessorTaskId.value = null;
    lagDays.value = 0;
    return;
  }

  predecessorTaskId.value = current.predecessor_task_id;
  lagDays.value = Math.min(
    5,
    Math.max(0, current.predecessor_lag_days),
  );
}

watch(
  () => props.modelValue,
  (visible) => {
    if (visible) initFromTask();
  },
);

function handleClose(): void {
  error.value = '';
  emit('update:modelValue', false);
}

function handleSave(): void {
  if (props.submitting || predecessorTaskId.value === null) return;
  emit('saved', {
    predecessorTaskId: predecessorTaskId.value,
    lagDays: lagDays.value,
  });
}

function handleClear(): void {
  if (props.submitting) return;
  emit('cleared');
}

function setPredecessorTaskId(id: number | null): void {
  predecessorTaskId.value = id;
}

defineExpose({
  availableTaskIds,
  setPredecessorTaskId,
});
</script>

<template>
  <el-dialog
    :model-value="modelValue"
    title="设置前置任务"
    width="480px"
    append-to-body
    @update:model-value="handleClose"
  >
    <el-form label-position="top">
      <el-form-item label="前置任务">
        <el-select
          v-model="predecessorTaskId"
          placeholder="选择前置任务（可选）"
          clearable
          :teleported="false"
          style="width: 100%"
        >
          <el-option
            v-for="option in availableTasks"
            :key="option.id"
            :label="`${option.task_no} · ${option.title}`"
            :value="option.id"
          />
        </el-select>
      </el-form-item>
      <el-form-item v-if="predecessorTaskId" label="延期天数（0-5）">
        <el-input-number
          v-model="lagDays"
          :min="0"
          :max="5"
          :step="1"
          step-strictly
        />
      </el-form-item>
    </el-form>
    <p v-if="error" class="gantt-dialog-error" role="alert">{{ error }}</p>
    <template #footer>
      <el-button
        v-if="task?.predecessor_task_id"
        size="small"
        type="danger"
        :disabled="submitting"
        @click="handleClear"
      >
        清除前置
      </el-button>
      <el-button size="small" @click="handleClose">取消</el-button>
      <el-button
        size="small"
        type="primary"
        :loading="submitting"
        :disabled="!predecessorTaskId || submitting"
        @click="handleSave"
      >
        保存
      </el-button>
    </template>
  </el-dialog>
</template>

<style scoped>
.gantt-dialog-error {
  margin: var(--space-2) 0 0;
  font-size: var(--text-sm);
  color: var(--state-danger);
}
</style>

```

### apps/web/src/views/projects/ProjectGantt.spec.ts
```
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DOMWrapper,
  flushPromises,
  mount,
} from '@vue/test-utils';
import { nextTick } from 'vue';
import ElementPlus from 'element-plus';
import Gantt from 'frappe-gantt';
import type { FrappeGanttOptions, FrappeGanttTask } from 'frappe-gantt';
import ProjectGantt from './ProjectGantt.vue';
import {
  clearTaskPredecessor,
  getProjectGantt,
  setTaskPredecessor,
} from '../../api/projects';
import type { ProjectGanttTask as ApiGanttTask } from '../../api/projects';
import { ApiError } from '../../api/client';
import { getTaskDetail, updateTaskDates } from '../../api/tasks';
import type { Task } from '../../api/tasks';
import {
  createCycleChangeRequest,
  directAdjustCycle,
} from '../../api/cycle-change';

const routerMocks = vi.hoisted(() => ({
  push: vi.fn(),
}));

const messageMocks = vi.hoisted(() => ({
  success: vi.fn(),
  error: vi.fn(),
}));

const permissionMocks = vi.hoisted(() => ({
  hasPermission: vi.fn(),
}));

const ganttCtorMock = vi.hoisted(() => vi.fn());

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: routerMocks.push }),
}));

vi.mock('frappe-gantt', () => {
  return {
    default: ganttCtorMock,
  };
});

vi.mock('../../../node_modules/frappe-gantt/dist/frappe-gantt.css', () => ({}));

vi.mock('element-plus', async () => {
  const actual = await vi.importActual<typeof import('element-plus')>(
    'element-plus',
  );
  return { ...actual, ElMessage: messageMocks };
});

vi.mock('../../api/projects', async () => {
  const actual = await vi.importActual<typeof import('../../api/projects')>(
    '../../api/projects',
  );
  return {
    ...actual,
    getProjectGantt: vi.fn(),
    setTaskPredecessor: vi.fn(),
    clearTaskPredecessor: vi.fn(),
  };
});

vi.mock('../../api/tasks', async () => {
  const actual = await vi.importActual<typeof import('../../api/tasks')>(
    '../../api/tasks',
  );
  return {
    ...actual,
    getTaskDetail: vi.fn(),
    updateTaskDates: vi.fn(),
  };
});

vi.mock('../../api/cycle-change', async () => {
  const actual = await vi.importActual<typeof import('../../api/cycle-change')>(
    '../../api/cycle-change',
  );
  return {
    ...actual,
    createCycleChangeRequest: vi.fn(),
    directAdjustCycle: vi.fn(),
  };
});

vi.mock('../../composables/usePermission', () => ({
  usePermission: () => ({
    hasPermission: permissionMocks.hasPermission,
  }),
}));

type MockFn = ReturnType<typeof vi.fn>;

interface GanttInstanceMock {
  change_view_mode: MockFn;
}

const mockedGantt = vi.mocked(Gantt);
const mockedGetProjectGantt = vi.mocked(getProjectGantt);
const mockedUpdateTaskDates = vi.mocked(updateTaskDates);
const mockedGetTaskDetail = vi.mocked(getTaskDetail);
const mockedCreateCycleChangeRequest = vi.mocked(createCycleChangeRequest);
const mockedDirectAdjustCycle = vi.mocked(directAdjustCycle);
const mockedSetTaskPredecessor = vi.mocked(setTaskPredecessor);
const mockedClearTaskPredecessor = vi.mocked(clearTaskPredecessor);

function makeTask(): Task {
  return {
    id: 100,
    taskNo: 'T-001',
    title: '任务A',
    status: 'draft',
    priority: 'P1',
    dueDate: '2025-03-14',
    progress: 0,
    category: '开发',
    planDays: 5,
    ownerName: '张三',
    periodMonth: '2025-03',
  };
}

function makeApiGanttTask(
  overrides: Partial<ApiGanttTask> = {},
): ApiGanttTask {
  return {
    id: 100,
    task_no: 'T-001',
    title: '实现登录接口',
    owner_id: 10,
    owner_name: '张三',
    status: 'active',
    progress: 50,
    start_date: '2025-01-01',
    due_date: '2025-01-15',
    predecessor_task_id: null,
    predecessor_lag_days: 0,
    ...overrides,
  };
}

function makeResponse(tasks: ApiGanttTask[]) {
  return {
    project: {
      id: 1,
      code: 'PRJ-001',
      name: '研发工作台',
      status: 'active',
    },
    can_manage: true,
    tasks,
  };
}

function makeFrappeTask(
  overrides: Partial<FrappeGanttTask> = {},
): FrappeGanttTask {
  return {
    id: '100',
    name: '实现登录接口（张三）',
    start: '2025-01-01',
    end: '2025-01-15',
    progress: 50,
    dependencies: '',
    custom_class: 'gantt-normal',
    ...overrides,
  };
}

const mountedWrappers: ReturnType<typeof mount>[] = [];

function mountGantt(
  overrides: {
    canManage?: boolean;
    status?: string;
    today?: string;
  } = {},
) {
  const wrapper = mount(ProjectGantt, {
    attachTo: document.body,
    props: {
      projectId: '1',
      canManage: false,
      status: 'paused',
      today: '2025-01-10',
      ...overrides,
    },
    global: {
      plugins: [ElementPlus],
    },
  });
  mountedWrappers.push(wrapper);
  return wrapper;
}

function latestGanttArgs(): [
  HTMLElement | string,
  FrappeGanttTask[],
  FrappeGanttOptions,
] {
  const calls = mockedGantt.mock.calls;
  const args = calls[calls.length - 1];
  if (!args) throw new Error('Gantt 未被调用');
  return args as [HTMLElement | string, FrappeGanttTask[], FrappeGanttOptions];
}

function latestGanttOptions(): FrappeGanttOptions {
  return latestGanttArgs()[2];
}

function latestOnDateChange() {
  const options = latestGanttOptions();
  if (!options.on_date_change) throw new Error('未注册 on_date_change');
  return options.on_date_change;
}

function bodyButtonByText(text: string): DOMWrapper<HTMLButtonElement> {
  const button = Array.from(document.body.querySelectorAll('button')).find(
    (item) => item.textContent?.includes(text),
  );
  if (!button) throw new Error(`未找到按钮：${text}`);
  return new DOMWrapper(button);
}

beforeEach(() => {
  vi.clearAllMocks();
  ganttCtorMock.mockImplementation(() => ({
    change_view_mode: vi.fn(),
  }));
  mockedGetProjectGantt.mockReset();
  mockedUpdateTaskDates.mockReset();
  mockedGetTaskDetail.mockReset();
  mockedCreateCycleChangeRequest.mockReset();
  mockedDirectAdjustCycle.mockReset();
  mockedSetTaskPredecessor.mockReset();
  mockedClearTaskPredecessor.mockReset();
  permissionMocks.hasPermission.mockReset();
  messageMocks.success.mockReset();
  messageMocks.error.mockReset();
  routerMocks.push.mockReset();
});

afterEach(() => {
  for (const wrapper of mountedWrappers.splice(0)) {
    wrapper.unmount();
  }
  document.body.replaceChildren();
});

describe('ProjectGantt', () => {
  it('加载成功后创建 Gantt，传入 tasks 数量正确、readonly=true', async () => {
    mockedGetProjectGantt.mockResolvedValue(
      makeResponse([
        makeApiGanttTask(),
        makeApiGanttTask({
          id: 101,
          task_no: 'T-002',
          title: '实现鉴权接口',
          owner_id: 11,
          owner_name: '李四',
          status: 'todo',
          progress: 0,
          start_date: '2025-01-16',
          due_date: '2025-01-20',
          predecessor_task_id: 100,
          predecessor_lag_days: 2,
        }),
      ]),
    );

    mountGantt();
    await flushPromises();
    await nextTick();

    expect(mockedGetProjectGantt).toHaveBeenCalledTimes(1);
    expect(mockedGantt).toHaveBeenCalledTimes(1);

    const firstCall = mockedGantt.mock.calls[0];
    if (!firstCall) throw new Error('Gantt 未被调用');

    const tasks = firstCall[1] as FrappeGanttTask[] | undefined;
    const options = firstCall[2] as FrappeGanttOptions | undefined;

    expect(tasks ?? []).toHaveLength(2);
    expect(options?.readonly).toBe(true);
    expect(options?.view_mode).toBe('Day');
  });

  it('空数据显示 ElEmpty 且不创建 Gantt', async () => {
    mockedGetProjectGantt.mockResolvedValue(makeResponse([]));

    const wrapper = mountGantt();
    await flushPromises();

    expect(mockedGantt).not.toHaveBeenCalled();
    expect(wrapper.find('.el-empty').exists()).toBe(true);
    expect(wrapper.text()).toContain('暂无可排期的任务');
  });

  it('切换视图调用 change_view_mode', async () => {
    mockedGetProjectGantt.mockResolvedValue(
      makeResponse([makeApiGanttTask()]),
    );

    const wrapper = mountGantt();
    await flushPromises();
    await nextTick();

    const weekLabel = wrapper
      .findAll('.el-radio-button')
      .find((item) => item.text() === '周');
    if (!weekLabel) throw new Error('未找到周按钮');
    await weekLabel.trigger('click');

    const firstResult = mockedGantt.mock.results[0];
    if (!firstResult) throw new Error('Gantt 未创建实例');
    const instance = firstResult.value as GanttInstanceMock | undefined;
    if (!instance) throw new Error('Gantt 实例为空');

    expect(instance.change_view_mode).toHaveBeenCalledWith('Week');
  });

  it('加载失败显示 ElAlert 错误信息', async () => {
    mockedGetProjectGantt.mockRejectedValue(
      new ApiError({
        code: 'PERM_FORBIDDEN',
        message: '没有操作权限',
        status: 403,
      }),
    );

    const wrapper = mountGantt();
    await flushPromises();

    expect(wrapper.find('.el-alert').exists()).toBe(true);
    expect(wrapper.text()).toContain('没有操作权限');
  });

  it('点击任务条跳转 /tasks/:id', async () => {
    mockedGetProjectGantt.mockResolvedValue(
      makeResponse([makeApiGanttTask()]),
    );

    mountGantt();
    await flushPromises();
    await nextTick();

    const firstCall = mockedGantt.mock.calls[0];
    if (!firstCall) throw new Error('Gantt 未被调用');
    const options = firstCall[2] as FrappeGanttOptions | undefined;
    if (!options?.on_click) throw new Error('未注册 on_click');

    const clickTask: FrappeGanttTask = {
      id: '100',
      name: '实现登录接口（张三）',
      start: '2025-01-01',
      end: '2025-01-15',
      progress: 50,
      dependencies: '',
      custom_class: 'gantt-normal',
    };
    options.on_click(clickTask);

    expect(routerMocks.push).toHaveBeenCalledWith('/tasks/100');
  });

  it('popup 内容对标题转义并显示前置延期天数', async () => {
    mockedGetProjectGantt.mockResolvedValue(
      makeResponse([
        makeApiGanttTask({
          title: '<script>alert(1)</script>',
          predecessor_lag_days: 2,
        }),
      ]),
    );

    mountGantt();
    await flushPromises();
    await nextTick();

    const firstCall = mockedGantt.mock.calls[0];
    if (!firstCall) throw new Error('Gantt 未被调用');
    const options = firstCall[2] as FrappeGanttOptions | undefined;
    if (!options?.custom_popup_html) throw new Error('未注册 custom_popup_html');

    const task: FrappeGanttTask = {
      id: '100',
      name: '<script>alert(1)</script>（张三）',
      start: '2025-01-01',
      end: '2025-01-15',
      progress: 50,
      dependencies: '',
      custom_class: 'gantt-normal',
    };

    const popupHtml = options.custom_popup_html(task);

    expect(popupHtml).toContain('&lt;script&gt;');
    expect(popupHtml).toContain('前置延期 2 天');
    expect(popupHtml).not.toContain('<script>');
  });
});

describe('ProjectGantt 拖拽', () => {
  it('draft 任务拖动直接 PATCH 日期', async () => {
    mockedGetProjectGantt.mockResolvedValue(
      makeResponse([
        makeApiGanttTask({
          status: 'draft',
          start_date: '2025-03-01',
          due_date: '2025-03-10',
        }),
      ]),
    );
    mockedUpdateTaskDates.mockResolvedValue(makeTask());

    mountGantt({ canManage: true, status: 'active' });
    await flushPromises();
    await nextTick();

    const onDateChange = latestOnDateChange();
    await onDateChange(
      makeFrappeTask({
        id: '100',
        start: '2025-03-01',
        end: '2025-03-10',
      }),
      new Date('2025-03-05T00:00:00+08:00'),
      new Date('2025-03-15T00:00:00+08:00'),
    );
    await flushPromises();

    expect(mockedUpdateTaskDates).toHaveBeenCalledWith('100', {
      startDate: '2025-03-05',
      dueDate: '2025-03-14',
    });
    expect(messageMocks.success).toHaveBeenCalledWith('周期已更新');
    expect(mockedGetProjectGantt).toHaveBeenCalledTimes(2);
  });

  it('active 任务拖动且有 cycle.adjust 权限弹调整弹窗', async () => {
    permissionMocks.hasPermission.mockReturnValue(true);
    mockedGetProjectGantt.mockResolvedValue(
      makeResponse([
        makeApiGanttTask({
          status: 'active',
          start_date: '2025-03-01',
          due_date: '2025-03-10',
        }),
      ]),
    );

    mountGantt({ canManage: true, status: 'active' });
    await flushPromises();
    await nextTick();

    const onDateChange = latestOnDateChange();
    await onDateChange(
      makeFrappeTask({
        id: '100',
        start: '2025-03-01',
        end: '2025-03-10',
      }),
      new Date('2025-03-05T00:00:00+08:00'),
      new Date('2025-03-15T00:00:00+08:00'),
    );
    await nextTick();

    expect(document.body.textContent).toContain('调整周期');
    expect(document.body.textContent).not.toContain('申请周期变更');
    expect(mockedDirectAdjustCycle).not.toHaveBeenCalled();
    expect(mockedCreateCycleChangeRequest).not.toHaveBeenCalled();
  });

  it('active 任务拖动且无 cycle.adjust 权限弹申请弹窗', async () => {
    permissionMocks.hasPermission.mockReturnValue(false);
    mockedGetProjectGantt.mockResolvedValue(
      makeResponse([
        makeApiGanttTask({
          status: 'active',
          start_date: '2025-03-01',
          due_date: '2025-03-10',
        }),
      ]),
    );

    mountGantt({ canManage: true, status: 'active' });
    await flushPromises();
    await nextTick();

    const onDateChange = latestOnDateChange();
    await onDateChange(
      makeFrappeTask({
        id: '100',
        start: '2025-03-01',
        end: '2025-03-10',
      }),
      new Date('2025-03-05T00:00:00+08:00'),
      new Date('2025-03-15T00:00:00+08:00'),
    );
    await nextTick();

    expect(document.body.textContent).toContain('申请周期变更');
    expect(document.body.textContent).not.toContain('调整周期');
    expect(mockedDirectAdjustCycle).not.toHaveBeenCalled();
    expect(mockedCreateCycleChangeRequest).not.toHaveBeenCalled();
  });

  it('取消弹窗回滚（重新拉取被调用）', async () => {
    permissionMocks.hasPermission.mockReturnValue(false);
    mockedGetProjectGantt.mockResolvedValue(
      makeResponse([
        makeApiGanttTask({
          status: 'active',
          start_date: '2025-03-01',
          due_date: '2025-03-10',
        }),
      ]),
    );

    mountGantt({ canManage: true, status: 'active' });
    await flushPromises();
    await nextTick();

    const onDateChange = latestOnDateChange();
    await onDateChange(
      makeFrappeTask({
        id: '100',
        start: '2025-03-01',
        end: '2025-03-10',
      }),
      new Date('2025-03-05T00:00:00+08:00'),
      new Date('2025-03-15T00:00:00+08:00'),
    );
    await nextTick();

    const cancelButton = bodyButtonByText('取消');
    await cancelButton.trigger('click');
    await flushPromises();

    expect(mockedGetProjectGantt).toHaveBeenCalledTimes(2);
    expect(mockedUpdateTaskDates).not.toHaveBeenCalled();
    expect(mockedDirectAdjustCycle).not.toHaveBeenCalled();
    expect(mockedCreateCycleChangeRequest).not.toHaveBeenCalled();
  });

  it('请求失败回滚', async () => {
    mockedUpdateTaskDates.mockRejectedValue(
      new ApiError({
        code: 'RULE_TASK_STATE_INVALID',
        message: '任务生效后开发周期字段已锁定，请通过周期变更调整',
        status: 422,
      }),
    );
    mockedGetProjectGantt.mockResolvedValue(
      makeResponse([
        makeApiGanttTask({
          status: 'draft',
          start_date: '2025-03-01',
          due_date: '2025-03-10',
        }),
      ]),
    );

    mountGantt({ canManage: true, status: 'active' });
    await flushPromises();
    await nextTick();

    const onDateChange = latestOnDateChange();
    await onDateChange(
      makeFrappeTask({
        id: '100',
        start: '2025-03-01',
        end: '2025-03-10',
      }),
      new Date('2025-03-05T00:00:00+08:00'),
      new Date('2025-03-15T00:00:00+08:00'),
    );
    await flushPromises();

    expect(messageMocks.error).toHaveBeenCalledWith(
      '任务生效后开发周期字段已锁定，请通过周期变更调整',
    );
    expect(mockedGetProjectGantt).toHaveBeenCalledTimes(2);
  });

  it('无权限时 readonly true', async () => {
    mockedGetProjectGantt.mockResolvedValue(
      makeResponse([makeApiGanttTask()]),
    );

    mountGantt({ canManage: false, status: 'active' });
    await flushPromises();
    await nextTick();

    expect(latestGanttOptions().readonly).toBe(true);
  });

  it('已验收任务拖动回滚不发请求', async () => {
    mockedGetProjectGantt.mockResolvedValue(
      makeResponse([
        makeApiGanttTask({
          status: 'accepted',
          progress: 80,
          start_date: '2025-03-01',
          due_date: '2025-03-10',
        }),
      ]),
    );

    mountGantt({ canManage: true, status: 'active' });
    await flushPromises();
    await nextTick();

    const [, tasks] = latestGanttArgs();
    expect(tasks[0]?.custom_class).toContain('gantt-locked');

    const onDateChange = latestOnDateChange();
    await onDateChange(
      makeFrappeTask({
        id: '100',
        start: '2025-03-01',
        end: '2025-03-10',
        custom_class: 'gantt-done gantt-locked',
      }),
      new Date('2025-03-05T00:00:00+08:00'),
      new Date('2025-03-15T00:00:00+08:00'),
    );
    await flushPromises();

    expect(mockedGetProjectGantt).toHaveBeenCalledTimes(2);
    expect(mockedUpdateTaskDates).not.toHaveBeenCalled();
    expect(mockedDirectAdjustCycle).not.toHaveBeenCalled();
    expect(mockedCreateCycleChangeRequest).not.toHaveBeenCalled();
  });

  it('同一任务处理中忽略新拖拽', async () => {
    mockedGetProjectGantt.mockResolvedValue(
      makeResponse([
        makeApiGanttTask({
          status: 'draft',
          start_date: '2025-03-01',
          due_date: '2025-03-10',
        }),
      ]),
    );

    let resolveUpdate!: (value: Task) => void;
    mockedUpdateTaskDates.mockImplementation(
      () =>
        new Promise<Task>((resolve) => {
          resolveUpdate = resolve;
        }),
    );

    mountGantt({ canManage: true, status: 'active' });
    await flushPromises();
    await nextTick();

    const onDateChange = latestOnDateChange();
    const firstRun = onDateChange(
      makeFrappeTask({
        id: '100',
        start: '2025-03-01',
        end: '2025-03-10',
      }),
      new Date('2025-03-05T00:00:00+08:00'),
      new Date('2025-03-15T00:00:00+08:00'),
    );
    await flushPromises();
    expect(mockedUpdateTaskDates).toHaveBeenCalledTimes(1);

    await onDateChange(
      makeFrappeTask({
        id: '100',
        start: '2025-03-01',
        end: '2025-03-10',
      }),
      new Date('2025-03-06T00:00:00+08:00'),
      new Date('2025-03-16T00:00:00+08:00'),
    );
    await flushPromises();
    expect(mockedUpdateTaskDates).toHaveBeenCalledTimes(1);

    resolveUpdate(makeTask());
    await firstRun;
    await flushPromises();
  });
});

describe('ProjectGantt 前置设置', () => {
  it('canManage 且 active 时显示设置前置按钮', async () => {
    mockedGetProjectGantt.mockResolvedValue(
      makeResponse([
        makeApiGanttTask({
          predecessor_task_id: null,
        }),
      ]),
    );

    mountGantt({ canManage: true, status: 'active' });
    await flushPromises();
    await nextTick();

    const buttons = Array.from(document.body.querySelectorAll('button')).filter(
      (button) => button.textContent?.includes('设置前置'),
    );
    expect(buttons).toHaveLength(1);
  });

  it('canManage=false 时不显示设置前置按钮', async () => {
    mockedGetProjectGantt.mockResolvedValue(
      makeResponse([makeApiGanttTask()]),
    );

    mountGantt({ canManage: false, status: 'active' });
    await flushPromises();
    await nextTick();

    const buttons = Array.from(document.body.querySelectorAll('button')).filter(
      (button) => button.textContent?.includes('设置前置'),
    );
    expect(buttons).toHaveLength(0);
  });

  it('项目非 active 时不显示设置前置按钮', async () => {
    mockedGetProjectGantt.mockResolvedValue(
      makeResponse([makeApiGanttTask()]),
    );

    mountGantt({ canManage: true, status: 'paused' });
    await flushPromises();
    await nextTick();

    const buttons = Array.from(document.body.querySelectorAll('button')).filter(
      (button) => button.textContent?.includes('设置前置'),
    );
    expect(buttons).toHaveLength(0);
  });
});

```

### apps/web/src/views/projects/ProjectGantt.vue
```
<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import Gantt from 'frappe-gantt';
import type { FrappeGanttTask } from 'frappe-gantt';
import '../../../node_modules/frappe-gantt/dist/frappe-gantt.css';
import { ApiError } from '../../api/client';
import {
  clearTaskPredecessor,
  getProjectGantt,
  setTaskPredecessor,
  type ProjectGanttTask,
} from '../../api/projects';
import { getTaskDetail, updateTaskDates } from '../../api/tasks';
import {
  createCycleChangeRequest,
  directAdjustCycle,
} from '../../api/cycle-change';
import { usePermission } from '../../composables/usePermission';
import {
  canDirectPatchDates,
  escapeHtml,
  formatGanttDate,
  ganttEndToDueDate,
  isGanttTaskLocked,
  toGanttTasks,
  type GanttTask,
  type UnscheduledTask,
} from './gantt-mapping';
import GanttAdjustDialog from './GanttAdjustDialog.vue';
import GanttPredecessorDialog from './GanttPredecessorDialog.vue';

type ElTagType = 'primary' | 'success' | 'warning' | 'info' | 'danger';

interface AdjustTask {
  id: number;
  title: string;
  startDate: string;
  dueDate: string;
}

const props = defineProps<{
  projectId: string | number;
  canManage: boolean;
  status: string;
  today: string;
}>();

const PROJECT_STATUS_META: Record<string, { label: string; type: ElTagType }> = {
  active: { label: '进行中', type: 'success' },
  paused: { label: '已暂停', type: 'warning' },
  completed: { label: '已完成', type: 'primary' },
  cancelled: { label: '已取消', type: 'danger' },
};

const router = useRouter();
const { hasPermission } = usePermission();

const loading = ref(true);
const error = ref('');
const project = ref<{
  id: number;
  code: string;
  name: string;
  status: string;
} | null>(null);
const rawTasks = ref<ProjectGanttTask[]>([]);
const ganttTasks = ref<GanttTask[]>([]);
const unscheduled = ref<UnscheduledTask[]>([]);
const viewMode = ref<'Day' | 'Week' | 'Month'>('Day');
const ganttEl = ref<HTMLElement | null>(null);
let ganttInstance: Gantt | null = null;

const processingTaskIds = new Set<string>();

const adjustDialogVisible = ref(false);
const adjustMode = ref<'adjust' | 'request'>('request');
const adjustTask = ref<AdjustTask | null>(null);
const adjustNewStartDate = ref('');
const adjustNewDueDate = ref('');
const adjustSubmitting = ref(false);

const predecessorDialogVisible = ref(false);
const predecessorTask = ref<ProjectGanttTask | null>(null);
const predecessorSubmitting = ref(false);

const canDrag = computed(() => props.canManage && props.status === 'active');
const ganttReadonly = computed(() => !canDrag.value);
const canManagePredecessor = computed(
  () => props.canManage && props.status === 'active',
);
const statusLabel = computed(
  () => PROJECT_STATUS_META[props.status]?.label ?? props.status,
);
const statusTagType = computed<ElTagType>(
  () => PROJECT_STATUS_META[props.status]?.type ?? 'info',
);

function todayString(): string {
  return props.today;
}

function messageOf(cause: unknown, fallback = '操作失败，请稍后重试'): string {
  return cause instanceof ApiError ? cause.message : fallback;
}

function destroyGantt(): void {
  // frappe-gantt 1.4.0 未提供公开 destroy 方法；清空容器以释放其子节点及监听器。
  ganttInstance = null;
  if (ganttEl.value) {
    ganttEl.value.replaceChildren();
  }
}

function renderGantt(): void {
  destroyGantt();
  if (ganttTasks.value.length === 0 || !ganttEl.value) return;

  ganttInstance = new Gantt(ganttEl.value, ganttTasks.value, {
    view_mode: viewMode.value,
    readonly: ganttReadonly.value,
    language: 'zh',
    on_click: (task) => {
      void router.push(`/tasks/${task.id}`);
    },
    on_date_change: (task, start, end) =>
      handleDateChange(task, start, end),
    custom_popup_html: (task) => {
      // 所有来自接口的文本先转义，避免 XSS。
      const row = rawTasks.value.find((item) => String(item.id) === task.id);
      const rawLag = row?.predecessor_lag_days ?? 0;
      const lag = Number(rawLag);
      const safeLag =
        Number.isFinite(lag) && lag > 0 ? Math.trunc(lag) : 0;
      const lagText =
        safeLag > 0
          ? `<p>前置延期 ${escapeHtml(String(safeLag))} 天</p>`
          : '';
      return `<div>${escapeHtml(task.name)}</div>${lagText}`;
    },
  });
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  rawTasks.value = [];
  ganttTasks.value = [];
  unscheduled.value = [];
  project.value = null;
  destroyGantt();

  try {
    const response = await getProjectGantt(props.projectId);
    project.value = response.project;
    rawTasks.value = response.tasks;
    const result = toGanttTasks(response.tasks, todayString());
    ganttTasks.value = result.tasks.map((task) => {
      const row = rawTasks.value.find((item) => String(item.id) === task.id);
      if (row && isGanttTaskLocked(row.status)) {
        return {
          ...task,
          custom_class: `${task.custom_class} gantt-locked`.trim(),
        };
      }
      return task;
    });
    unscheduled.value = result.unscheduled;
    loading.value = false;
    await nextTick();
    renderGantt();
  } catch (cause) {
    error.value = messageOf(cause, '加载甘特图失败，请稍后重试');
  } finally {
    loading.value = false;
  }
}

function handleViewModeChange(
  mode: string | number | boolean | undefined,
): void {
  if (mode !== 'Day' && mode !== 'Week' && mode !== 'Month') return;
  viewMode.value = mode;
  if (ganttInstance) {
    ganttInstance.change_view_mode(mode);
  }
}

function resetAdjustDialog(): void {
  const taskId = adjustTask.value ? String(adjustTask.value.id) : null;
  if (taskId) {
    processingTaskIds.delete(taskId);
  }
  adjustDialogVisible.value = false;
  adjustTask.value = null;
  adjustNewStartDate.value = '';
  adjustNewDueDate.value = '';
  adjustMode.value = 'request';
}

async function handleAdjustCancel(): Promise<void> {
  resetAdjustDialog();
  await load();
}

async function handleAdjustConfirm(payload: { reason: string }): Promise<void> {
  const current = adjustTask.value;
  if (!current || adjustSubmitting.value) return;

  adjustSubmitting.value = true;
  const taskId = String(current.id);
  try {
    const detail = await getTaskDetail(taskId);
    const newPlanDays = detail.planDays;

    if (adjustMode.value === 'adjust') {
      await directAdjustCycle(taskId, {
        reason: payload.reason,
        newStartDate: adjustNewStartDate.value,
        newDueDate: adjustNewDueDate.value,
        newPlanDays,
      });
      ElMessage.success('周期已调整');
    } else {
      await createCycleChangeRequest(taskId, {
        reason: payload.reason,
        newStartDate: adjustNewStartDate.value,
        newDueDate: adjustNewDueDate.value,
        newPlanDays,
      });
      ElMessage.success('已提交周期变更申请，审批通过后生效');
    }
  } catch (cause) {
    ElMessage.error(messageOf(cause, '周期调整失败，请稍后重试'));
  } finally {
    adjustSubmitting.value = false;
    resetAdjustDialog();
    await load();
  }
}

async function handleDateChange(
  task: FrappeGanttTask,
  start: Date,
  end: Date,
): Promise<void> {
  const row = rawTasks.value.find((item) => String(item.id) === task.id);
  if (!row) {
    await load();
    return;
  }

  // 同一任务处理中忽略新拖拽并回滚。
  if (processingTaskIds.has(task.id)) {
    await load();
    return;
  }

  if (!canDrag.value || isGanttTaskLocked(row.status)) {
    await load();
    return;
  }

  const newStartDate = formatGanttDate(start);
  const newDueDate = ganttEndToDueDate(end);

  if (newStartDate === row.start_date && newDueDate === row.due_date) {
    return;
  }

  processingTaskIds.add(task.id);

  try {
    if (canDirectPatchDates(row.status)) {
      await updateTaskDates(String(row.id), {
        startDate: newStartDate,
        dueDate: newDueDate,
      });
      ElMessage.success('周期已更新');
      await load();
      return;
    }

    adjustMode.value = hasPermission('cycle.adjust') ? 'adjust' : 'request';
    adjustTask.value = {
      id: row.id,
      title: row.title,
      startDate: row.start_date,
      dueDate: row.due_date,
    };
    adjustNewStartDate.value = newStartDate;
    adjustNewDueDate.value = newDueDate;
    adjustDialogVisible.value = true;
  } catch (cause) {
    ElMessage.error(messageOf(cause, '更新周期失败，请稍后重试'));
    await load();
  } finally {
    if (!adjustDialogVisible.value) {
      processingTaskIds.delete(task.id);
    }
  }
}

function predecessorLabel(row: ProjectGanttTask): string {
  if (row.predecessor_task_id === null) return '—';
  const predecessor = rawTasks.value.find(
    (item) => item.id === row.predecessor_task_id,
  );
  return predecessor
    ? `${predecessor.task_no} ${predecessor.title}`
    : `任务 #${row.predecessor_task_id}`;
}

function openPredecessorDialog(row: ProjectGanttTask): void {
  predecessorTask.value = row;
  predecessorDialogVisible.value = true;
}

async function handlePredecessorSaved(payload: {
  predecessorTaskId: number;
  lagDays: number;
}): Promise<void> {
  const current = predecessorTask.value;
  if (!current || predecessorSubmitting.value) return;

  predecessorSubmitting.value = true;
  try {
    await setTaskPredecessor(
      String(props.projectId),
      String(current.id),
      payload.predecessorTaskId,
      payload.lagDays,
    );
    ElMessage.success('前置已设置');
    predecessorDialogVisible.value = false;
    predecessorTask.value = null;
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause, '设置前置失败，请稍后重试'));
  } finally {
    predecessorSubmitting.value = false;
  }
}

async function handlePredecessorCleared(): Promise<void> {
  const current = predecessorTask.value;
  if (!current || predecessorSubmitting.value) return;

  predecessorSubmitting.value = true;
  try {
    await clearTaskPredecessor(String(props.projectId), String(current.id));
    ElMessage.success('前置已清除');
    predecessorDialogVisible.value = false;
    predecessorTask.value = null;
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause, '清除前置失败，请稍后重试'));
  } finally {
    predecessorSubmitting.value = false;
  }
}

onMounted(() => {
  void load();
});

onBeforeUnmount(() => {
  destroyGantt();
});
</script>

<template>
  <section class="project-gantt">
    <header class="project-gantt-head">
      <div>
        <h1>{{ project?.name ?? '项目甘特图' }}</h1>
        <p class="project-gantt-subtitle">
          {{ project?.code ?? '' }} · {{ statusLabel }}
        </p>
      </div>
    </header>

    <el-skeleton v-if="loading" :rows="6" animated />

    <el-alert
      v-else-if="error"
      type="error"
      :title="error"
      show-icon
      :closable="false"
    >
      <template #default>
        <el-button size="small" type="primary" @click="load">重试</el-button>
      </template>
    </el-alert>

    <template v-else>
      <div v-if="ganttTasks.length === 0" class="project-gantt-empty">
        <el-empty description="暂无可排期的任务" />
      </div>

      <template v-else>
        <div class="project-gantt-grid">
          <div class="project-gantt-main">
            <div class="project-gantt-toolbar">
              <el-radio-group
                v-model="viewMode"
                size="small"
                @change="handleViewModeChange"
              >
                <el-radio-button value="Day">日</el-radio-button>
                <el-radio-button value="Week">周</el-radio-button>
                <el-radio-button value="Month">月</el-radio-button>
              </el-radio-group>
            </div>

            <div ref="ganttEl" class="project-gantt-chart"></div>

            <section class="plane-card project-gantt-predecessors">
              <h2>任务前置关系</h2>
              <el-table
                :data="rawTasks"
                size="small"
                class="project-gantt-table"
              >
                <el-table-column label="任务" min-width="150">
                  <template #default="{ row }">
                    {{ row.task_no }} {{ row.title }}
                  </template>
                </el-table-column>
                <el-table-column label="前置任务" min-width="170">
                  <template #default="{ row }">
                    {{ predecessorLabel(row) }}
                  </template>
                </el-table-column>
                <el-table-column label="前置延期" width="100">
                  <template #default="{ row }">
                    {{ row.predecessor_lag_days }} 天
                  </template>
                </el-table-column>
                <el-table-column label="操作" width="100">
                  <template #default="{ row }">
                    <el-button
                      v-if="canManagePredecessor"
                      link
                      type="primary"
                      size="small"
                      @click="openPredecessorDialog(row)"
                    >
                      设置前置
                    </el-button>
                  </template>
                </el-table-column>
              </el-table>
            </section>
          </div>

          <aside class="project-gantt-aside">
            <section class="plane-card">
              <h2>属性</h2>
              <dl class="property-list">
                <div>
                  <dt>项目状态</dt>
                  <dd>
                    <el-tag :type="statusTagType" effect="light">
                      {{ statusLabel }}
                    </el-tag>
                  </dd>
                </div>
                <div>
                  <dt>任务数</dt>
                  <dd>{{ rawTasks.length }}</dd>
                </div>
                <div>
                  <dt>可拖拽</dt>
                  <dd>{{ canDrag ? '是' : '否' }}</dd>
                </div>
              </dl>
            </section>
          </aside>
        </div>
      </template>

      <div v-if="unscheduled.length > 0" class="project-gantt-unscheduled">
        <p class="project-gantt-unscheduled-title">
          未排期任务 {{ unscheduled.length }} 个
        </p>
        <ul>
          <li v-for="item in unscheduled" :key="item.id">
            {{ item.task_no }} {{ item.title }}
          </li>
        </ul>
      </div>
    </template>

    <GanttAdjustDialog
      v-model="adjustDialogVisible"
      :task="adjustTask"
      :mode="adjustMode"
      :new-start-date="adjustNewStartDate"
      :new-due-date="adjustNewDueDate"
      :submitting="adjustSubmitting"
      @confirm="handleAdjustConfirm"
      @cancel="handleAdjustCancel"
    />

    <GanttPredecessorDialog
      v-model="predecessorDialogVisible"
      :project-id="projectId"
      :task="predecessorTask"
      :tasks="rawTasks"
      :submitting="predecessorSubmitting"
      @saved="handlePredecessorSaved"
      @cleared="handlePredecessorCleared"
    />
  </section>
</template>

<style scoped>
.project-gantt {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.project-gantt-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-4);
}

.project-gantt-head h1 {
  margin: 0;
  font-size: var(--text-xl);
  font-weight: 600;
  color: var(--fg);
  overflow-wrap: anywhere;
}

.project-gantt-subtitle {
  margin: 4px 0 0;
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--muted);
}

.project-gantt-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 200px;
}

.project-gantt-grid {
  display: flex;
  gap: var(--space-4);
  align-items: flex-start;
}

.project-gantt-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.project-gantt-aside {
  width: 280px;
  flex-shrink: 0;
}

.plane-card {
  padding: var(--space-4);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  background: var(--surface);
}

.plane-card h2 {
  margin: 0 0 var(--space-3);
  font-size: var(--text-base);
  color: var(--fg);
}

.property-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  margin: 0;
}

.property-list dt {
  font-size: var(--text-xs);
  color: var(--muted);
}

.property-list dd {
  margin: 2px 0 0;
  font-size: var(--text-sm);
  color: var(--fg);
  overflow-wrap: anywhere;
}

.project-gantt-toolbar {
  display: flex;
  align-items: center;
  justify-content: flex-end;
}

.project-gantt-chart {
  min-height: 200px;
}

.project-gantt-predecessors {
  display: flex;
  flex-direction: column;
}

.project-gantt-unscheduled {
  padding: var(--space-3);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  background: var(--surface);
}

.project-gantt-unscheduled-title {
  margin: 0 0 var(--space-2);
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--fg);
}

.project-gantt-unscheduled ul {
  margin: 0;
  padding-left: 18px;
  font-size: var(--text-xs);
  color: var(--muted);
}

.project-gantt-chart :deep(.gantt-normal .bar) {
  fill: var(--accent);
}

.project-gantt-chart :deep(.gantt-done .bar) {
  fill: var(--state-success);
}

.project-gantt-chart :deep(.gantt-blocked .bar) {
  fill: var(--muted);
}

.project-gantt-chart :deep(.gantt-overdue .bar) {
  fill: var(--state-danger);
}

.project-gantt-chart :deep(.gantt-locked .bar) {
  fill: var(--muted);
  opacity: 0.7;
}

.project-gantt-table :deep(th.el-table__cell) {
  background: var(--surface-2);
  color: var(--muted);
  font-size: var(--text-xs);
}

.project-gantt-table :deep(td.el-table__cell) {
  color: var(--fg);
}

@media (max-width: 1023px) {
  .project-gantt-grid {
    flex-direction: column;
  }

  .project-gantt-aside {
    width: 100%;
  }
}
</style>

```

### apps/web/src/views/projects/gantt-mapping.spec.ts
```
import { describe, expect, it } from 'vitest';
import {
  canDirectPatchDates,
  escapeHtml,
  formatGanttDate,
  ganttEndToDueDate,
  isGanttTaskLocked,
  toGanttTasks,
} from './gantt-mapping';
import type { ProjectGanttTask } from '../../api/projects';

function makeRow(overrides: Partial<ProjectGanttTask> = {}): ProjectGanttTask {
  return {
    id: 100,
    task_no: 'T-001',
    title: '任务A',
    owner_id: 10,
    owner_name: '张三',
    status: 'active',
    progress: 50,
    start_date: '2025-01-01',
    due_date: '2025-01-15',
    predecessor_task_id: null,
    predecessor_lag_days: 0,
    ...overrides,
  };
}

describe('toGanttTasks', () => {
  it('正常映射：日期完整、前置在列表、进度取字段值', () => {
    const rows: ProjectGanttTask[] = [
      makeRow({
        id: 100,
        title: '实现登录接口',
        owner_name: '张三',
        status: 'active',
        progress: 50,
        start_date: '2025-01-01',
        due_date: '2025-01-15',
      }),
      makeRow({
        id: 101,
        task_no: 'T-002',
        title: '实现鉴权接口',
        owner_name: '李四',
        status: 'todo',
        progress: 0,
        start_date: '2025-01-16',
        due_date: '2025-01-20',
        predecessor_task_id: 100,
        predecessor_lag_days: 2,
      }),
    ];

    const result = toGanttTasks(rows, '2025-01-10');

    expect(result.tasks).toHaveLength(2);
    expect(result.unscheduled).toHaveLength(0);
    expect(result.tasks[0]).toMatchObject({
      id: '100',
      name: '实现登录接口（张三）',
      start: '2025-01-01',
      end: '2025-01-15',
      progress: 50,
      dependencies: '',
      custom_class: 'gantt-normal',
    });
    expect(result.tasks[1]).toMatchObject({
      id: '101',
      name: '实现鉴权接口（李四）',
      dependencies: '100',
    });
  });

  it('缺日期任务进 unscheduled', () => {
    const rows: ProjectGanttTask[] = [
      makeRow({ start_date: '' }),
    ];

    const result = toGanttTasks(rows, '2025-01-10');

    expect(result.tasks).toHaveLength(0);
    expect(result.unscheduled).toHaveLength(1);
    expect(result.unscheduled[0]).toMatchObject({
      id: 100,
      task_no: 'T-001',
      title: '任务A',
    });
  });

  it('前置任务不在可排期列表时不写依赖', () => {
    const rows: ProjectGanttTask[] = [
      makeRow(),
      makeRow({
        id: 101,
        predecessor_task_id: 999,
      }),
    ];

    const result = toGanttTasks(rows, '2025-01-10');
    const task = result.tasks.find((item) => item.id === '101');

    expect(task?.dependencies).toBe('');
  });

  it('已验收任务 progress=100、class=gantt-done', () => {
    const result = toGanttTasks(
      [makeRow({ status: 'accepted', progress: 80 })],
      '2025-01-10',
    );

    expect(result.tasks[0]?.progress).toBe(100);
    expect(result.tasks[0]?.custom_class).toBe('gantt-done');
  });

  it('阻塞任务 class=gantt-blocked', () => {
    const result = toGanttTasks(
      [
        makeRow({
          status: 'blocked',
          due_date: '2025-01-03',
        }),
      ],
      '2025-01-10',
    );

    expect(result.tasks[0]?.custom_class).toBe('gantt-blocked');
  });

  it('逾期任务 class=gantt-overdue', () => {
    const result = toGanttTasks(
      [
        makeRow({
          status: 'active',
          due_date: '2025-01-09',
        }),
      ],
      '2025-01-10',
    );

    expect(result.tasks[0]?.custom_class).toBe('gantt-overdue');
  });

  it('end == today 不算逾期', () => {
    const result = toGanttTasks(
      [
        makeRow({
          status: 'active',
          due_date: '2025-01-10',
        }),
      ],
      '2025-01-10',
    );

    expect(result.tasks[0]?.custom_class).toBe('gantt-normal');
  });

  it('name 格式为「标题（负责人）」', () => {
    const result = toGanttTasks(
      [makeRow({ title: '任务A', owner_name: '张三' })],
      '2025-01-10',
    );

    expect(result.tasks[0]?.name).toBe('任务A（张三）');
  });
});

describe('escapeHtml', () => {
  it('转义 & < > " \'', () => {
    const input = '<script>alert("x&y")</script>';

    expect(escapeHtml(input)).toBe(
      '&lt;script&gt;alert(&quot;x&amp;y&quot;)&lt;/script&gt;',
    );
  });

  it('标题含 <script> 时 popup 输出被转义', () => {
    const result = toGanttTasks(
      [
        makeRow({
          title: '<script>alert(1)</script>',
          owner_name: '张三',
        }),
      ],
      '2025-01-10',
    );
    const task = result.tasks[0];
    if (!task) throw new Error('未映射任务');

    const escaped = escapeHtml(task.name);

    expect(escaped).not.toContain('<script>');
    expect(escaped).toContain('&lt;script&gt;');
  });
});

describe('formatGanttDate', () => {
  it('把 Date 转成 YYYY-MM-DD', () => {
    expect(formatGanttDate(new Date('2025-03-01T00:00:00+08:00'))).toBe(
      '2025-03-01',
    );
  });
});

describe('ganttEndToDueDate', () => {
  it('把排他 end 转成包含日 dueDate', () => {
    expect(ganttEndToDueDate(new Date('2025-03-11T00:00:00+08:00'))).toBe(
      '2025-03-10',
    );
  });
});

describe('isGanttTaskLocked', () => {
  it('accepted 返回 true', () => {
    expect(isGanttTaskLocked('accepted')).toBe(true);
  });

  it('cancelled 返回 true', () => {
    expect(isGanttTaskLocked('cancelled')).toBe(true);
  });

  it('active 返回 false', () => {
    expect(isGanttTaskLocked('active')).toBe(false);
  });
});

describe('canDirectPatchDates', () => {
  it('draft 返回 true', () => {
    expect(canDirectPatchDates('draft')).toBe(true);
  });

  it('todo 返回 false', () => {
    expect(canDirectPatchDates('todo')).toBe(false);
  });

  it('active 返回 false', () => {
    expect(canDirectPatchDates('active')).toBe(false);
  });
});

```

### apps/web/src/views/projects/gantt-mapping.ts
```
import type { ProjectGanttTask } from '../../api/projects';

export interface GanttTask {
  id: string;
  name: string;
  start: string;
  end: string;
  progress: number;
  dependencies: string;
  custom_class: string;
}

export interface UnscheduledTask {
  id: number;
  task_no: string;
  title: string;
}

export interface GanttMappingResult {
  tasks: GanttTask[];
  unscheduled: UnscheduledTask[];
}

function hasDate(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== '';
}

function taskProgress(task: ProjectGanttTask): number {
  if (task.status === 'accepted' || task.status === 'closed') {
    return 100;
  }
  return Number(task.progress) || 0;
}

function taskClass(task: ProjectGanttTask, today: string): string {
  if (task.status === 'accepted' || task.status === 'closed') {
    return 'gantt-done';
  }
  if (task.status === 'blocked') {
    return 'gantt-blocked';
  }
  if (task.due_date < today) {
    return 'gantt-overdue';
  }
  return 'gantt-normal';
}

export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function toGanttTasks(
  rows: ProjectGanttTask[],
  today: string,
): GanttMappingResult {
  const scheduledRows = rows.filter(
    (row) => hasDate(row.start_date) && hasDate(row.due_date),
  );
  const scheduledIds = new Set(scheduledRows.map((row) => row.id));

  const tasks: GanttTask[] = scheduledRows.map((row) => ({
    id: String(row.id),
    name: `${row.title}（${row.owner_name}）`,
    start: row.start_date,
    end: row.due_date,
    progress: taskProgress(row),
    dependencies:
      row.predecessor_task_id !== null &&
      scheduledIds.has(row.predecessor_task_id)
        ? String(row.predecessor_task_id)
        : '',
    custom_class: taskClass(row, today),
  }));

  const unscheduled: UnscheduledTask[] = rows
    .filter((row) => !hasDate(row.start_date) || !hasDate(row.due_date))
    .map((row) => ({
      id: row.id,
      task_no: row.task_no,
      title: row.title,
    }));

  return { tasks, unscheduled };
}

const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

function pickDateTimePart(
  parts: Intl.DateTimeFormatPart[],
  type: string,
): string {
  return parts.find((part) => part.type === type)?.value ?? '';
}

/** 把 Date 转成 YYYY-MM-DD（按 Asia/Shanghai 展示）。 */
export function formatGanttDate(date: Date): string {
  const parts = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);

  return `${pickDateTimePart(parts, 'year')}-${pickDateTimePart(parts, 'month')}-${pickDateTimePart(parts, 'day')}`;
}

/** 把 frappe-gantt 的排他 end 转成包含日 dueDate。 */
export function ganttEndToDueDate(end: Date): string {
  return formatGanttDate(new Date(end.getTime() - MILLISECONDS_PER_DAY));
}

/** 判断任务条是否锁定（已验收/已取消）。 */
export function isGanttTaskLocked(status: string): boolean {
  return status === 'accepted' || status === 'cancelled';
}

/** 判断任务是否可直接 PATCH 日期（仅 draft）。 */
export function canDirectPatchDates(status: string): boolean {
  return status === 'draft';
}

```

## 上一轮审核意见与检查报错（必须全部解决）
- [P0] apps/web/src/views/projects/ProjectGantt.vue：第 434 行 predecessorLabel(row) 与第 449 行 openPredecessorDialog(row) 的 row 来自 el-table 默认插槽，类型为 DefaultRow，不能直接传给参数类型 ProjectGanttTask，导致 vue-tsc 报 TS2345。 → 在模板中为 el-table 的 #default 插槽显式标注类型，例如 <template #default="{ row }: { row: ProjectGanttTask }">，或把这两个函数参数改为接受 unknown 并在函数内做类型收窄；推荐前者，保持类型安全。
- [检查失败] typecheck：
```
【关键报错行】
apps/web typecheck: src/views/projects/ProjectGantt.vue(434,41): error TS2345: Argument of type 'DefaultRow' is not assignable to parameter of type 'ProjectGanttTask'.
apps/web typecheck: src/views/projects/ProjectGantt.vue(449,53): error TS2345: Argument of type 'DefaultRow' is not assignable to parameter of type 'ProjectGanttTask'.
apps/web typecheck: Failed
 ERR_PNPM_RECURSIVE_RUN_FIRST_FAIL  @rdw/web@0.0.0 typecheck: `vue-tsc --noEmit -p tsconfig.json`
 ELIFECYCLE  Command failed with exit code 2.
【输出末尾】
Scope: 3 of 4 workspace projects
packages/shared typecheck$ tsc -p tsconfig.json --noEmit
packages/shared typecheck: Done
apps/api typecheck$ tsc -p tsconfig.json --noEmit
apps/web typecheck$ vue-tsc --noEmit -p tsconfig.json
apps/api typecheck: Done
apps/web typecheck: src/views/projects/ProjectGantt.vue(434,41): error TS2345: Argument of type 'DefaultRow' is not assignable to parameter of type 'ProjectGanttTask'.
apps/web typecheck:   Type 'DefaultRow' is missing the following properties from type 'ProjectGanttTask': id, task_no, title, owner_id, and 7 more.
apps/web typecheck: src/views/projects/ProjectGantt.vue(449,53): error TS2345: Argument of type 'DefaultRow' is not assignable to parameter of type 'ProjectGanttTask'.
apps/web typecheck:   Type 'DefaultRow' is missing the following properties from type 'ProjectGanttTask': id, task_no, title, owner_id, and 7 more.
apps/web typecheck: Failed
/workspace/projects/rd-workbench/apps/web:
 ERR_PNPM_RECURSIVE_RUN_FIRST_FAIL  @rdw/web@0.0.0 typecheck: `vue-tsc --noEmit -p tsconfig.json`
Exit status 2
 ELIFECYCLE  Command failed with exit code 2.
```
- [扫描] docs/runs/PRJ-06B/r0-frontend-prompt.md：v-html
- [扫描] docs/runs/PRJ-06B/r0-frontend-response.md：v-html

## 再说一遍
只做本任务；只写允许范围内的文件；按输出格式先给 ```json 元信息再给 <<<FILE>>> 块。