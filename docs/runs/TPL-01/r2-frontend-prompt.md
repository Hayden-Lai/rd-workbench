# TPL-01 第 2 轮 frontend 提示词（2026-12-15 18:46:16 北京时间）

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

## 任务 TPL-01 TPL-01 引入 pure-admin-thin 外框并挂入现有页面（路由、登录、会话衔接）

模型档位：pro

## 文件范围（硬性规则）
- 可写（只有这些）：
  - apps/web/src/router/modules/rdw.ts
  - apps/web/src/router/modules/rdw.spec.ts
  - apps/web/src/views/LoginView.vue
  - apps/web/src/views/LoginView.spec.ts
  - apps/web/src/store/modules/user.ts
  - apps/web/src/store/modules/user.spec.ts
  - apps/web/src/api/user.ts
  - apps/web/src/api/routes.ts
  - apps/web/src/main.ts
  - apps/web/src/styles/legacy-base.css
- 明确禁止修改（deny，写了会被丢弃并记违规）：
  - apps/api/**
  - packages/**
  - apps/web/src/api/client.ts
  - apps/web/src/api/auth.ts
  - apps/web/src/stores/session.ts
  - apps/web/src/router/index.ts
  - apps/web/src/router/utils.ts
  - apps/web/src/layout/**
  - apps/web/src/views/login-template/**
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
- D1 rdw.ts 含旧路由表全部页面，roles 与旧 permission 一致，菜单与旧 menu.ts 对应　〔验证：rdw.spec〕
- D2 登录走现有 session store，写入模板登录态，不放真实令牌　〔验证：审阅/测试〕
- D3 退出同时清服务端会话与模板登录态；刷新页面可恢复会话　〔验证：测试〕
- D4 web 的 typecheck/test/build 全绿，lint 全绿　〔验证：检查〕
通用：pnpm lint/typecheck/test/build 全绿；无 any/@ts-ignore；无密钥；SQL 参数化；写入范围外零改动。

## 允许写入范围
- apps/web/src/router/modules/rdw.ts
- apps/web/src/router/modules/rdw.spec.ts
- apps/web/src/views/LoginView.vue
- apps/web/src/views/LoginView.spec.ts
- apps/web/src/store/modules/user.ts
- apps/web/src/store/modules/user.spec.ts
- apps/web/src/api/user.ts
- apps/web/src/api/routes.ts
- apps/web/src/main.ts
- apps/web/src/styles/legacy-base.css

## 具体要求
严格按 docs/specs/TPL-01.md 实现（product 角色编写、总管审核）。模板（pure-admin-thin，MIT）文件已由总管原样拷入 apps/web，规格里写了不准动的部分。若规格与上下文中的实际代码不一致，以实际代码为准并在 concerns 里说明。只写允许范围内的文件，已有 LoginView.spec.ts 用例名不得删除，不用 any/@ts-ignore/v-html，不把令牌写进代码。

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
type Result = {
    success: boolean;
    data: Array<any>;
};
export declare const getAsyncRoutes: () => Promise<Result>;
export {};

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
/** 登录 */
export declare const getLogin: (data?: object) => Promise<UserResult>;
/** 刷新`token` */
export declare const refreshTokenApi: (data?: object) => Promise<RefreshTokenResult>;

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
import { type userType } from "../utils";
import { type UserResult, type RefreshTokenResult } from "@/api/user";
export declare const useUserStore: import("pinia").StoreDefinition<"pure-user", userType, {}, {
    /** 存储头像 */
    SET_AVATAR(avatar: string): void;
    /** 存储用户名 */
    SET_USERNAME(username: string): void;
    /** 存储昵称 */
    SET_NICKNAME(nickname: string): void;
    /** 存储角色 */
    SET_ROLES(roles: Array<string>): void;
    /** 存储按钮级别权限 */
    SET_PERMS(permissions: Array<string>): void;
    /** 存储是否勾选了登录页的免登录 */
    SET_ISREMEMBERED(bool: boolean): void;
    /** 设置登录页的免登录存储几天 */
    SET_LOGINDAY(value: number): void;
    /** 登入 */
    loginByUsername(data: any): Promise<UserResult>;
    /** 前端登出（不调用接口） */
    logOut(): void;
    /** 刷新`token` */
    handRefreshToken(data: any): Promise<RefreshTokenResult>;
}>;
export declare function useUserStoreHook(): import("pinia").Store<"pure-user", userType, {}, {
    /** 存储头像 */
    SET_AVATAR(avatar: string): void;
    /** 存储用户名 */
    SET_USERNAME(username: string): void;
    /** 存储昵称 */
    SET_NICKNAME(nickname: string): void;
    /** 存储角色 */
    SET_ROLES(roles: Array<string>): void;
    /** 存储按钮级别权限 */
    SET_PERMS(permissions: Array<string>): void;
    /** 存储是否勾选了登录页的免登录 */
    SET_ISREMEMBERED(bool: boolean): void;
    /** 设置登录页的免登录存储几天 */
    SET_LOGINDAY(value: number): void;
    /** 登入 */
    loginByUsername(data: any): Promise<UserResult>;
    /** 前端登出（不调用接口） */
    logOut(): void;
    /** 刷新`token` */
    handRefreshToken(data: any): Promise<RefreshTokenResult>;
}>;

// apps/web/src/store/types.ts
import type { RouteRecordName } from "vue-router";
export type cacheType = {
    mode: string;
    name?: RouteRecordName;
};
export type positionType = {
    startIndex?: number;
    length?: number;
};
export type appType = {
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
};
export type multiType = {
    path: string;
    name: string;
    meta: any;
    query?: object;
    params?: object;
};
export type setType = {
    title: string;
    fixedHeader: boolean;
    hiddenSideBar: boolean;
};
export type userType = {
    avatar?: string;
    username?: string;
    nickname?: string;
    roles?: Array<string>;
    permissions?: Array<string>;
    isRemembered?: boolean;
    loginDay?: number;
};

// apps/web/src/store/utils.ts
export { store } from "@/store";
export { routerArrays } from "@/layout/types";
export { router, resetRouter, constantMenus } from "@/router";
export { getConfig, responsiveStorageNameSpace } from "@/config";
export { ascending, filterTree, filterNoPermissionTree, formatFlatteningRoutes } from "@/router/utils";
export { isUrl, isEqual, isNumber, debounce, isBoolean, getKeyList, storageLocal, deviceDetection } from "@pureadmin/utils";
export type { setType, appType, userType, multiType, cacheType, positionType } from "./types";

// apps/web/src/stores/index.ts
/**
 * 创建 Pinia 实例。应用入口与测试共用同一工厂，避免全局单例污染。
 */
export declare function createAppPinia(): import("pinia").Pinia;

// apps/web/src/stores/session.ts
import type { RoleCode } from '@rdw/shared';
import { type LoginPayload } from '../api/auth';
export interface SessionUser {
    id: number;
    username: string;
    displayName: string;
    mustChangePassword: boolean;
}
export declare const useSessionStore: import("pinia").StoreDefinition<"session", {
    user: SessionUser | null;
    roles: RoleCode[];
    permissions: string[];
    scopes: Record<string, string>;
    loading: boolean;
}, {
    isLoggedIn: (state: {
        user: {
            id: number;
            username: string;
            displayName: string;
            mustChangePassword: boolean;
        };
        roles: RoleCode[];
        permissions: string[];
        scopes: Record<string, string>;
        loading: boolean;
    } & import("pinia").PiniaCustomStateProperties<{
        user: SessionUser | null;
        roles: RoleCode[];
        permissions: string[];
        scopes: Record<string, string>;
        loading: boolean;
    }>) => boolean;
}, {
    fetchMe(): Promise<void>;
    login(payload: LoginPayload): Promise<void>;
    logout(): Promise<void>;
    hasPermission(code: string): boolean;
}>;

// apps/web/src/stores/theme.ts
export declare const THEME_STORAGE_KEY = "rdw-theme";
export declare const DEFAULT_THEME = "light";
export declare const THEME_OPTIONS: readonly [{
    readonly value: "light";
    readonly label: "浅色";
}, {
    readonly value: "dark";
    readonly label: "深色";
}];
export type ThemeValue = (typeof THEME_OPTIONS)[number]['value'];
export declare const useThemeStore: import("pinia").StoreDefinition<"theme", {
    theme: "dark" | "light";
}, {}, {
    setTheme(theme: string): void;
    initTheme(): void;
}>;

// apps/web/src/utils/auth.ts
export interface DataInfo<T> {
    /** token */
    accessToken
…（签名清单截断）
```

## 参考资料与现有文件（前面是允许范围内已存在的文件，可修改；其余只读）
### apps/web/src/views/LoginView.vue
```
<script setup lang="ts">
import { reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { ElButton, ElCheckbox, ElForm, ElFormItem, ElInput, ElMessage } from 'element-plus';
import type { FormInstance, FormRules } from 'element-plus';
import { ApiError } from '../api/client';
import { useSessionStore } from '../stores/session';
import { useUserStoreHook } from '../store/modules/user';
import { getTopMenu, initRouter } from '../router/utils';
import { setToken } from '../utils/auth';

defineOptions({
  name: 'LoginView',
});

const router = useRouter();
const sessionStore = useSessionStore();

const ruleFormRef = ref<FormInstance>();
const submitting = ref(false);
const errorMessage = ref('');

const loginForm = reactive({
  username: '',
  password: '',
  remember: false,
});

const loginRules: FormRules = {
  username: [{ required: true, message: '请输入账号', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }],
};

function toLoginError(error: unknown): string {
  if (error instanceof ApiError) {
    switch (error.code) {
      case 'AUTH_INVALID_CREDENTIALS':
        return '账号或密码错误';
      case 'AUTH_LOCKED': {
        const minutes =
          typeof error.details?.minutes === 'number'
            ? error.details.minutes
            : undefined;
        return minutes === undefined
          ? '账号已锁定，请稍后再试'
          : `账号已锁定，请 ${minutes} 分钟后再试`;
      }
      case 'AUTH_MUST_CHANGE_PASSWORD':
        return '首次登录需修改密码';
      default:
        return error.message;
    }
  }

  if (error instanceof Error) {
    return error.message;
  }

  return '登录失败，请稍后重试';
}

function writeTemplateSession(): void {
  const user = sessionStore.user;
  if (!user) {
    throw new Error('登录后未获取到用户信息');
  }

  const permissions = [...sessionStore.permissions];

  setToken({
    accessToken: 'session-cookie',
    refreshToken: 'session-cookie',
    expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    avatar: '',
    username: user.username,
    nickname: user.displayName,
    roles: permissions,
    permissions,
  });
}

async function handleSubmit(): Promise<void> {
  errorMessage.value = '';

  if (!ruleFormRef.value) {
    return;
  }

  const valid = await ruleFormRef.value.validate().catch(() => false);
  if (!valid) {
    return;
  }

  const username = loginForm.username.trim();
  if (username === '' || loginForm.password === '') {
    errorMessage.value = '请输入用户名和密码';
    return;
  }

  submitting.value = true;
  try {
    useUserStoreHook().SET_ISREMEMBERED(loginForm.remember);
    await sessionStore.login({
      username,
      password: loginForm.password,
      remember: loginForm.remember,
    });
    writeTemplateSession();
    await initRouter();
    const topMenu = getTopMenu(true);
    await router.push(topMenu?.path ?? '/dashboard');
    ElMessage.success('登录成功');
  } catch (error) {
    errorMessage.value = toLoginError(error);
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <main class="login-view">
    <section class="login-view__brand" aria-label="品牌区">
      <div class="login-view__brand-mark" aria-hidden="true"></div>
      <h1>研发工作台</h1>
      <p>月度工作与积分管理</p>
    </section>

    <section class="login-view__panel" aria-label="登录">
      <div class="login-view__form-wrap">
        <h2>登录</h2>

        <el-form
          ref="ruleFormRef"
          :model="loginForm"
          :rules="loginRules"
          size="large"
          class="login-view__form"
        >
          <el-form-item prop="username">
            <el-input
              v-model="loginForm.username"
              data-testid="username"
              name="username"
              autocomplete="username"
              clearable
              placeholder="账号"
            />
          </el-form-item>

          <el-form-item prop="password">
            <el-input
              v-model="loginForm.password"
              data-testid="password"
              name="password"
              type="password"
              show-password
              autocomplete="current-password"
              clearable
              placeholder="密码"
            />
          </el-form-item>

          <el-checkbox
            v-model="loginForm.remember"
            data-testid="remember"
            class="login-view__remember"
          >
            保持登录
          </el-checkbox>

          <p v-if="errorMessage" class="login-view__error" role="alert">
            {{ errorMessage }}
          </p>

          <el-button
            class="login-view__submit"
            data-testid="submit"
            type="primary"
            :loading="submitting"
            :disabled="submitting"
            @click="handleSubmit"
          >
            {{ submitting ? '登录中…' : '登录' }}
          </el-button>
        </el-form>
      </div>

      <div
        class="login-view__wecom"
        aria-disabled="true"
        style="pointer-events: none"
      >
        <div class="login-view__wecom-icon" aria-hidden="true"></div>
        <p>企业微信扫码登录（未启用）</p>
      </div>
    </section>
  </main>
</template>

<style scoped>
.login-view {
  display: grid;
  min-height: 100vh;
  grid-template-columns: minmax(340px, 0.9fr) minmax(420px, 1.1fr);
  background: var(--bg);
  color: var(--fg);
}

.login-view__brand {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 14px;
  padding: 64px;
  background: var(--surface);
  border-right: 1px solid var(--border);
}

.login-view__brand-mark {
  width: 42px;
  height: 42px;
  border-radius: var(--r-lg);
  background: var(--accent);
}

.login-view__brand h1 {
  margin: 0;
  font-family: var(--font-display);
  font-size: 28px;
  font-weight: 600;
  letter-spacing: -0.02em;
}

.login-view__brand p {
  margin: 0;
  color: var(--muted);
  font-size: 13px;
}

.login-view__panel {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 24px;
  padding: 48px;
}

.login-view__form-wrap {
  width: min(420px, 100%);
}

.login-view__form-wrap h2 {
  margin: 0 0 20px;
  font-size: 20px;
  font-weight: 600;
}

.login-view__form {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.login-view__form :deep(.el-form-item) {
  margin-bottom: 0;
}

.login-view__form :deep(.el-input__wrapper) {
  min-height: 38px;
  padding: 0 10px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface);
  box-shadow: none;
}

.login-view__form :deep(.el-input__wrapper.is-focus) {
  border-color: var(--accent);
  box-shadow: 0 0 0 1px var(--accent) inset;
}

.login-view__form :deep(.el-input__inner) {
  height: 36px;
  color: var(--fg);
  font-size: 13px;
}

.login-view__remember {
  align-self: flex-start;
  margin: 4px 0 0;
  color: var(--fg-2);
  font-size: 12px;
}

.login-view__error {
  margin: 0;
  padding: 10px 12px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface-2);
  color: var(--state-danger);
  font-size: 12px;
  line-height: 1.5;
}

.login-view__submit {
  width: 100%;
  min-height: 38px;
  margin-top: 4px;
}

.login-view__wecom {
  width: min(420px, 100%);
  padding: 14px;
  border: 1px dashed var(--border);
  border-radius: var(--r-lg);
  background: var(--surface-2);
  color: var(--muted);
  text-align: center;
  user-select: none;
}

.login-view__wecom-icon {
  width: 28px;
  height: 28px;
  margin: 0 auto 8px;
  border-radius: var(--r-md);
  background: var(--surface);
  border: 1px solid var(--border);
}

.login-view__wecom p {
  margin: 0;
  font-size: 12px;
}
</style>

```

### apps/web/src/views/LoginView.spec.ts
```
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import type { Router } from 'vue-router';
import ElementPlus from 'element-plus';
import { ApiError } from '../api/client';
import * as authApi from '../api/auth';
import { router } from '../router';
import { useSessionStore } from '../stores/session';
import { store } from '@/store';
import { useUserStoreHook } from '@/store/modules/user';
import { storageLocal } from '@pureadmin/utils';
import { userKey, removeToken } from '@/utils/auth';
import LoginView from './LoginView.vue';

const { mockInitRouter, mockGetTopMenu } = vi.hoisted(() => ({
  mockInitRouter: vi.fn(() => Promise.resolve(undefined)),
  mockGetTopMenu: vi.fn(() => ({ path: '/dashboard' }))
}));

vi.mock('../api/auth', () => ({
  login: vi.fn(),
  logout: vi.fn(),
  getMe: vi.fn(),
}));

vi.mock('@/router/utils', async importOriginal => {
  const actual =
    await importOriginal<typeof import('@/router/utils')>();
  return {
    ...actual,
    initRouter: mockInitRouter,
    getTopMenu: mockGetTopMenu
  };
});

const loginUser = {
  id: 1,
  username: 'alice',
  displayName: '爱丽丝',
  mustChangePassword: false,
};

let pinia: ReturnType<typeof createPinia>;

async function waitForPath(targetRouter: Router, path: string): Promise<void> {
  const deadline = Date.now() + 5000;

  while (Date.now() < deadline) {
    if (targetRouter.currentRoute.value.path === path) {
      return;
    }
    await flushPromises();
    await new Promise(resolve => setTimeout(resolve, 20));
  }

  await targetRouter.isReady();
  expect(targetRouter.currentRoute.value.path).toBe(path);
}

function mountLoginView() {
  return mount(LoginView, {
    global: { plugins: [pinia, router, ElementPlus] }
  });
}

async function submitLogin(
  wrapper: ReturnType<typeof mountLoginView>,
  username: string,
  password: string,
  remember: boolean,
): Promise<void> {
  await wrapper
    .get('div[data-testid="username"] input')
    .setValue(username);
  await wrapper
    .get('div[data-testid="password"] input')
    .setValue(password);
  if (remember) {
    await wrapper
      .get('label[data-testid="remember"] input[type="checkbox"]')
      .setValue(true);
  }
  await wrapper.get('button[data-testid="submit"]').trigger('click');
  await flushPromises();
}

beforeEach(async () => {
  vi.resetAllMocks();
  pinia = store;
  setActivePinia(pinia);

  useSessionStore().$reset();
  useUserStoreHook().$reset();
  removeToken();

  if (router.currentRoute.value.path !== '/login') {
    await router.replace('/login');
  }
  await router.isReady();
});

describe('wecom disabled', () => {
  it('扫码区灰显标注未启用且不可点击', () => {
    const wrapper = mountLoginView();
    const wecom = wrapper.find('.login-view__wecom');

    expect(wecom.exists()).toBe(true);
    expect(wecom.text()).toContain('未启用');
    expect(wecom.attributes('aria-disabled')).toBe('true');
    expect(wecom.attributes('style')).toContain('pointer-events: none');
  });
});

describe('login errors', () => {
  it('AUTH_INVALID_CREDENTIALS 显示账号或密码错误且不泄露账号是否存在', async () => {
    vi.mocked(authApi.login).mockRejectedValue(
      new ApiError({
        code: 'AUTH_INVALID_CREDENTIALS',
        message: '账号或密码错误',
        status: 401,
      }),
    );

    const wrapper = mountLoginView();
    await submitLogin(wrapper, 'alice', 'wrong', false);
    await flushPromises();

    expect(wrapper.text()).toContain('账号或密码错误');
    expect(wrapper.text()).not.toContain('账号不存在');
    expect(vi.mocked(authApi.login)).toHaveBeenCalledWith({
      username: 'alice',
      password: 'wrong',
      remember: false,
    });
  });

  it('AUTH_LOCKED 显示剩余分钟数', async () => {
    vi.mocked(authApi.login).mockRejectedValue(
      new ApiError({
        code: 'AUTH_LOCKED',
        message: '账号已锁定，请稍后再试',
        status: 401,
        details: { minutes: 15 },
      }),
    );

    const wrapper = mountLoginView();
    await submitLogin(wrapper, 'alice', 'wrong', false);
    await flushPromises();

    expect(wrapper.text()).toContain('账号已锁定，请 15 分钟后再试');
    expect(wrapper.text()).not.toContain('账号不存在');
  });
});

describe('remember', () => {
  it('勾选保持登录后提交参数包含 remember: true', async () => {
    vi.mocked(authApi.login).mockResolvedValue({ user: loginUser });
    vi.mocked(authApi.getMe).mockResolvedValue({
      user: loginUser,
      roles: ['engineer'],
      permissions: ['workbench.view'],
      scopes: { task: 'self' },
    });

    const wrapper = mountLoginView();
    await submitLogin(wrapper, 'alice', 'secret', true);
    await waitForPath(router, '/dashboard');

    expect(vi.mocked(authApi.login)).toHaveBeenCalledWith({
      username: 'alice',
      password: 'secret',
      remember: true,
    });
  });

  it('不勾选保持登录时提交参数为 remember: false', async () => {
    vi.mocked(authApi.login).mockResolvedValue({ user: loginUser });
    vi.mocked(authApi.getMe).mockResolvedValue({
      user: loginUser,
      roles: ['engineer'],
      permissions: ['workbench.view'],
      scopes: { task: 'self' },
    });

    const wrapper = mountLoginView();
    await submitLogin(wrapper, 'alice', 'secret', false);
    await waitForPath(router, '/dashboard');

    expect(vi.mocked(authApi.login)).toHaveBeenCalledWith({
      username: 'alice',
      password: 'secret',
      remember: false,
    });
  });
});

describe('no prefilled', () => {
  it('用户名密码初始为空且页面不含快速进入或演示视角入口', () => {
    const wrapper = mountLoginView();

    const usernameInput = wrapper.get(
      'div[data-testid="username"] input',
    ).element as HTMLInputElement;
    const passwordInput = wrapper.get(
      'div[data-testid="password"] input',
    ).element as HTMLInputElement;

    expect(usernameInput.value).toBe('');
    expect(passwordInput.value).toBe('');

    const html = wrapper.html();
    expect(html).not.toContain(['快速', '进入'].join(''));
    expect(html).not.toContain(['演示', '视角'].join(''));
  });
});

describe('login success', () => {
  it('登录成功后写入模板登录态并跳转首页', async () => {
    vi.mocked(authApi.login).mockResolvedValue({ user: loginUser });
    vi.mocked(authApi.getMe).mockResolvedValue({
      user: loginUser,
      roles: ['engineer'],
      permissions: ['workbench.view'],
      scopes: { task: 'self' },
    });

    const wrapper = mountLoginView();
    await submitLogin(wrapper, 'alice', 'secret', false);
    await waitForPath(router, '/dashboard');

    const stored = storageLocal().getItem<{
      roles?: string[];
      permissions?: string[];
      username?: string;
    }>(userKey);

    expect(stored?.roles).toEqual(['workbench.view']);
    expect(stored?.permissions).toEqual(['workbench.view']);
    expect(stored?.username).toBe('alice');
  });
});

```

### apps/web/src/store/modules/user.ts
```
import { defineStore } from "pinia";
import type { LoginPayload } from "@/api/auth";
import {
  type userType,
  store,
  router,
  resetRouter,
  routerArrays,
  storageLocal
} from "../utils";
import { type UserResult, type RefreshTokenResult } from "@/api/user";
import { useMultiTagsStoreHook } from "./multiTags";
import { type DataInfo, setToken, removeToken, userKey } from "@/utils/auth";
import { useSessionStore } from "@/stores/session";

const SESSION_TOKEN = "session-cookie";
const SESSION_EXPIRES_MS = 7 * 24 * 60 * 60 * 1000;

function sessionExpires(): Date {
  return new Date(Date.now() + SESSION_EXPIRES_MS);
}

export const useUserStore = defineStore("pure-user", {
  state: (): userType => ({
    // 头像
    avatar: storageLocal().getItem<DataInfo<number>>(userKey)?.avatar ?? "",
    // 用户名
    username: storageLocal().getItem<DataInfo<number>>(userKey)?.username ?? "",
    // 昵称
    nickname: storageLocal().getItem<DataInfo<number>>(userKey)?.nickname ?? "",
    // 页面级别权限
    roles: storageLocal().getItem<DataInfo<number>>(userKey)?.roles ?? [],
    // 按钮级别权限
    permissions:
      storageLocal().getItem<DataInfo<number>>(userKey)?.permissions ?? [],
    // 是否勾选了登录页的免登录
    isRemembered: false,
    // 登录页的免登录存储几天，默认7天
    loginDay: 7
  }),
  actions: {
    /** 存储头像 */
    SET_AVATAR(avatar: string) {
      this.avatar = avatar;
    },
    /** 存储用户名 */
    SET_USERNAME(username: string) {
      this.username = username;
    },
    /** 存储昵称 */
    SET_NICKNAME(nickname: string) {
      this.nickname = nickname;
    },
    /** 存储角色 */
    SET_ROLES(roles: Array<string>) {
      this.roles = roles;
    },
    /** 存储按钮级别权限 */
    SET_PERMS(permissions: Array<string>) {
      this.permissions = permissions;
    },
    /** 存储是否勾选了登录页的免登录 */
    SET_ISREMEMBERED(bool: boolean) {
      this.isRemembered = bool;
    },
    /** 设置登录页的免登录存储几天 */
    SET_LOGINDAY(value: number) {
      this.loginDay = Number(value);
    },
    /** 登入 */
    async loginByUsername(data: LoginPayload): Promise<UserResult> {
      const sessionStore = useSessionStore();
      await sessionStore.login(data);

      const user = sessionStore.user;
      if (!user) {
        throw new Error("登录后未获取到用户信息");
      }

      const roles = [...sessionStore.permissions];
      const expires = sessionExpires();

      setToken({
        accessToken: SESSION_TOKEN,
        refreshToken: SESSION_TOKEN,
        expires,
        avatar: "",
        username: user.username,
        nickname: user.displayName,
        roles,
        permissions: roles
      });

      return {
        success: true,
        data: {
          avatar: "",
          username: user.username,
          nickname: user.displayName,
          roles,
          permissions: roles,
          accessToken: SESSION_TOKEN,
          refreshToken: SESSION_TOKEN,
          expires
        }
      };
    },
    /** 登出（同时清服务端会话与模板登录态） */
    async logOut(): Promise<void> {
      await useSessionStore().logout();

      this.avatar = "";
      this.username = "";
      this.nickname = "";
      this.roles = [];
      this.permissions = [];
      removeToken();
      useMultiTagsStoreHook().handleTags("equal", [...routerArrays]);
      resetRouter();
      await router.push("/login");
    },
    /** 刷新`token`：真实会话由 HttpOnly Cookie 维持，这里返回占位成功结果 */
    async handRefreshToken(_data?: unknown): Promise<RefreshTokenResult> {
      return {
        success: true,
        data: {
          accessToken: SESSION_TOKEN,
          refreshToken: SESSION_TOKEN,
          expires: sessionExpires()
        }
      };
    }
  }
});

export function useUserStoreHook() {
  return useUserStore(store);
}

```

### apps/web/src/api/user.ts
```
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

```

### apps/web/src/api/routes.ts
```
export type AsyncRoutesResult = {
  success: boolean;
  data: Array<unknown>;
};

/** 静态路由已由模板自动扫描接入，后端动态路由接口不再使用。 */
export const getAsyncRoutes = (): Promise<AsyncRoutesResult> => {
  return Promise.resolve({ success: true, data: [] });
};

```

### apps/web/src/main.ts
```
import App from "./App.vue";
import router from "./router";
import { setupStore } from "@/store";
import { getPlatformConfig } from "./config";
import { MotionPlugin } from "@vueuse/motion";
import { createApp, type Directive } from "vue";
import { useElementPlus } from "@/plugins/elementPlus";
import { injectResponsiveStorage } from "@/utils/responsive";
import { storageLocal } from "@pureadmin/utils";
import { removeToken, userKey } from "@/utils/auth";
import { useSessionStore } from "@/stores/session";

import Table from "@pureadmin/table";

// 引入模板重置与公共样式
import "./style/reset.scss";
import "./style/index.scss";
import "./style/tailwind.css";
import "element-plus/dist/index.css";
// 导入字体图标
import "./assets/iconfont/iconfont.js";
import "./assets/iconfont/iconfont.css";
import "tippy.js/dist/tippy.css";
import "tippy.js/themes/light.css";

// 旧业务页面依赖的令牌与工具类，放在模板样式之后避免旧页面变量失效。
// element-theme.css 不再引入，ElementPlus 保持按需注册。
import "./styles/tokens.css";
import "./styles/themes.css";
import "./styles/legacy-base.css";

const app = createApp(App);

// 自定义指令
import * as directives from "@/directives";
Object.keys(directives).forEach(key => {
  app.directive(key, (directives as { [key: string]: Directive })[key]);
});

// 全局注册@iconify/vue图标库
import {
  IconifyIconOffline,
  IconifyIconOnline,
  FontIcon
} from "./components/ReIcon";
app.component("IconifyIconOffline", IconifyIconOffline);
app.component("IconifyIconOnline", IconifyIconOnline);
app.component("FontIcon", FontIcon);

// 全局注册按钮级别权限组件
import { Auth } from "@/components/ReAuth";
import { Perms } from "@/components/RePerms";
app.component("Auth", Auth);
app.component("Perms", Perms);

// 全局注册vue-tippy
import VueTippy from "vue-tippy";
app.use(VueTippy);

getPlatformConfig(app).then(async config => {
  setupStore(app);
  app.use(router);
  await router.isReady();

  // 刷新页面时，模板守卫先根据 localStorage 放行；这里恢复内存 session。
  if (storageLocal().getItem(userKey)) {
    const sessionStore = useSessionStore();
    if (!sessionStore.user) {
      try {
        await sessionStore.fetchMe();
      } catch {
        removeToken();
        await router.replace("/login");
      }
    }
  }

  injectResponsiveStorage(app, config);
  app.use(MotionPlugin).use(useElementPlus).use(Table);
  app.mount("#app");
});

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

### docs/specs/TPL-01.md
```
# TPL-01 引入 pure-admin-thin 外框并挂入现有页面（路由、登录、会话衔接）详细规格

## 1 目标与范围

把已经拷入 `apps/web` 的 pure-admin-thin 模板外框跑起来，让现有全部业务页面在新外框里能登录、能按权限显示菜单、能打开。本任务只做「外框 + 路由 + 登录 + 会话衔接」，不改任何业务页面（除 LoginView）和业务组件。

**本任务明确不做：**
- 不改 `apps/web/src/api/client.ts`、`apps/web/src/api/auth.ts`、`apps/web/src/stores/session.ts`。
- 不改任何 `views`（除 `LoginView.vue`）与 `components` 下的业务组件。
- 不改后端。
- 不删除 `views/login-template` 目录（完成后由总管删除）。
- 不删除 `layouts/AppShell.vue` 与 `AppShell.spec.ts`（由总管本任务之外删除）。

**范围控制：** 本任务涉及新建 2 个文件、修改 5 个文件、重写 2 个文件，预计改动约 350 行。

---

## 2 要改/新建的文件清单

| 文件 | 操作 | 说明 |
|---|---|---|
| `apps/web/src/router/modules/rdw.ts` | 新建 | 旧路由表全部页面搬成模板路由格式，含菜单分组 |
| `apps/web/src/router/modules/rdw.spec.ts` | 新建 | 路由模块测试 |
| `apps/web/src/views/LoginView.vue` | 重写 | 改成模板登录页外观，保留现有表单行为 |
| `apps/web/src/views/LoginView.spec.ts` | 修改 | 保留全部用例名，只改选择器与挂载方式 |
| `apps/web/src/store/modules/user.ts` | 修改 | 登录/登出/刷新 token 改为接现有 session store |
| `apps/web/src/api/user.ts` | 修改 | 只保留类型，删除 mock 接口调用 |
| `apps/web/src/api/routes.ts` | 修改 | `getAsyncRoutes` 直接返回空数组，不发请求 |
| `apps/web/src/main.ts` | 修改 | 去掉旧文件引用，引入旧页面依赖样式 |
| `apps/web/src/styles/legacy-base.css` | 新建 | 从 `base.css` 剥离出的不冲突部分 |

**明确不准动的文件/目录：**
- `apps/web/src/api/client.ts`
- `apps/web/src/api/auth.ts`
- `apps/web/src/stores/session.ts`
- `apps/web/src/router/index.ts`（模板原样，不动）
- `apps/web/src/router/utils.ts`（模板原样，不动）
- `apps/web/src/store/modules/permission.ts`（模板原样，不动）
- `apps/web/src/utils/auth.ts`（模板原样，不动）
- `apps/web/src/layout/**`（模板原样，不动）
- `apps/web/src/views/login-template/**`（只读参考）
- `apps/web/src/views/**`（除 LoginView.vue）
- `apps/web/src/components/**`
- `apps/web/public/platform-config.json`

---

## 3 现有代码原文摘录

### 3.1 旧路由表（出处：`docs/design/_legacy-router-index.ts.txt`）

旧路由表 AppShell 之下的全部页面（路径、name、组件、title、permission）：

| path | name | component | title | permission |
|---|---|---|---|---|
| `dashboard` | `dashboard` | `../views/DashboardView.vue` | 工作台 | `workbench.view` |
| `my-work` | `my-work` | `../views/MyWorkView.vue` | 我的计划与任务 | `mywork.view` |
| `team-plan` | `team-plan` | `../views/TeamPlanView.vue` | 团队计划 | `team_plan.view` |
| `tasks/new` | `task-new` | `../views/NewTaskView.vue` | 新建任务 | `task.create` |
| `tasks/:id` | `task-detail` | `../views/TaskDetailView.vue` | 任务详情 | `mywork.view` |
| `acceptance` | `acceptance` | `../views/AcceptanceView.vue` | 验收中心 | `acceptance.review` |
| `settlement` | `settlement` | `../views/SettlementView.vue` | 结算中心 | `settlement.view` |
| `my-points` | `my-points` | `../views/MyPointsView.vue` | 我的积分与结算 | `points.view` |
| `notifications` | `notifications` | `../views/NotificationsView.vue` | 消息中心 | `notification.view` |
| `suggestions` | `suggestions` | `../views/SuggestionsView.vue` | 工作建议 | `suggestions.view` |
| `support` | `support` | `../views/support/SupportListView.vue` | 支持中心 | `support.view` |
| `support/new` | `support-new` | `../views/support/SupportNewView.vue` | 新建支持单 | `support.create` |
| `support/:id` | `support-detail` | `../views/support/SupportDetailView.vue` | 支持单详情 | `support.view` |
| `content-demand` | `content-demand` | `../views/ContentDemandView.vue` | 内容需求 | `content.request.view` |
| `profile` | `profile` | `../views/ProfileView.vue` | 个人中心 | 无（requiresAuth: true） |
| `settings/users` | `settings-users` | `../views/settings/UsersView.vue` | 用户管理 | `user.manage` |
| `settings/org-units` | `settings-org-units` | `../views/settings/OrgUnitsView.vue` | 组织管理 | `user.manage` |
| `settings/roles` | `settings-roles` | `../views/settings/RolesView.vue` | 角色与权限 | `role.manage` |
| `settings/work-types` | `settings-work-types` | `../views/settings/WorkTypesView.vue` | 工作类型 | `config.admin` |
| `settings/params` | `settings-params` | `../views/settings/ParamsView.vue` | 规则参数 | `config.admin` |
| `settings/calendar` | `settings-calendar` | `../views/settings/CalendarView.vue` | 工作日历 | `config.admin` |
| `settings/init` | `settings-init` | `../views/settings/InitView.vue` | 初始化 | `config.admin` |
| `settings/ai` | `settings-ai` | `../views/settings/AiSettingsView.vue` | AI 设置 | `settings.ai` |

### 3.2 旧菜单分组（出处：`docs/design/ui-guidelines.md` 第 3 节）

- **工作**：工作台、我的计划与任务、团队计划、新建任务
- **审批与结算**：验收中心、结算中心、我的积分与结算
- **协作**：支持中心、内容需求、工作建议、消息中心
- **设置**：用户管理、角色与权限、组织、工作类型、规则参数、工作日历、初始化、AI 设置

### 3.3 旧菜单项（出处：`apps/web/src/config/menu.ts`）

菜单项与旧路由一一对应，其中 `hidden: true` 的项：`task-detail`（任务详情）、`support/new`（新建支持单）。`profile`（个人中心）无 permission。`settings` 父项 permission 为 `settings.view`，子项各自有 permission。

### 3.4 模板路由格式（出处：`docs/design/_template-ref/home.ts.txt`）

```ts
const { VITE_HIDE_HOME } = import.meta.env;
const Layout = () => import("@/layout/index.vue");

export default {
  path: "/",
  name: "Home",
  component: Layout,
  redirect: "/welcome",
  meta: {
    icon: "ep/home-filled",
    title: "首页",
    rank: 0
  },
  children: [
    {
      path: "/welcome",
      name: "Welcome",
      component: () => import("@/views/welcome/index.vue"),
      meta: {
        title: "首页",
        showLink: VITE_HIDE_HOME === "true" ? false : true
      }
    }
  ]
} satisfies RouteConfigsTable;
```

### 3.5 模板 remaining 路由（出处：`docs/design/_template-ref/remaining.ts.txt`）

模板已有 `/login`、`/access-denied`、`/server-error`、`/redirect` 路由，本任务不重复定义这些路径。

### 3.6 现有 session store（出处：`apps/web/src/stores/session.ts`）

```ts
export const useSessionStore = defineStore('session', {
  state: () => ({
    user: null as SessionUser | null,
    roles: [] as RoleCode[],
    permissions: [] as string[],
    scopes: {} as Record<string, string>,
    loading: false,
  }),
  getters: {
    isLoggedIn: (state) => state.user !== null,
  },
  actions: {
    async fetchMe(): Promise<void> { /* 调 getMeApi，解析后写入 state；失败清空并 throw */ },
    async login(payload: LoginPayload): Promise<void> { /* 调 loginApi + getMeApi，成功后 router.push('/') */ },
    async logout(): Promise<void> { /* 调 logoutApi，清空 state，router.push('/login') */ },
    hasPermission(code: string): boolean { /* permissions.includes(code) || permissions.includes('*') */ },
  },
});
```

**关键点：** `session.login()` 成功后内部会 `router.push('/')`。本任务登录页调用 `session.login()` 后，需要额外把用户信息写入模板登录态（`utils/auth.ts` 的 `setToken`），再跳首页。由于 `session.login()` 内部已经跳 `/`，登录页在 `await session.login()` 之后执行 `setToken` 再手动跳首页即可（`session.login()` 的跳转发生在 `setToken` 之前，但 `setToken` 是同步的，跳转后守卫会读到正确的 localStorage）。

### 3.7 现有 auth API（出处：`apps/web/src/api/auth.ts`）

```ts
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

export function login(payload: LoginPayload): Promise<LoginResponse> {
  return post<LoginResponse>('/auth/login', { body: payload });
}

export function logout(): Promise<void> {
  return post<void>('/auth/logout');
}

export function getMe(): Promise<MeResponse> {
  return get<MeResponse>('/auth/me');
}
```

### 3.8 模板 user store（出处：`apps/web/src/store/modules/user.ts`）

```ts
export const useUserStore = defineStore("pure-user", {
  state: (): userType => ({
    avatar: storageLocal().getItem<DataInfo<number>>(userKey)?.avatar ?? "",
    username: storageLocal().getItem<DataInfo<number>>(userKey)?.username ?? "",
    nickname: storageLocal().getItem<DataInfo<number>>(userKey)?.nickname ?? "",
    roles: storageLocal().getItem<DataInfo<number>>(userKey)?.roles ?? [],
    permissions: storageLocal().getItem<DataInfo<number>>(userKey)?.permissions ?? [],
    isRemembered: false,
    loginDay: 7
  }),
  actions: {
    SET_AVATAR(avatar: string) { this.avatar = avatar; },
    SET_USERNAME(username: string) { this.username = username; },
    SET_NICKNAME(nickname: string) { this.nickname = nickname; },
    SET_ROLES(roles: Array<string>) { this.roles = roles; },
    SET_PERMS(permissions: Array<string>) { this.permissions = permissions; },
    SET_ISREMEMBERED(bool: boolean) { this.isRemembered = bool; },
    SET_LOGINDAY(value: number) { this.loginDay = Number(value); },
    async loginByUsername(data) { /* 调 getLogin，成功后 setToken(data.data) */ },
    logOut() { /* 清空 state，removeToken，resetRouter，router.push("/login") */ },
    async handRefreshToken(data) { /* 调 refreshTokenApi，成功后 setToken(data.data) */ }
  }
});
```

### 3.9 模板 auth 工具（出处：`apps/web/src/utils/auth.ts`）

```ts
export interface DataInfo<T> {
  accessToken: string;
  expires: T;
  refreshToken: string;
  avatar?: string;
  username?: string;
  nickname?: string;
  roles?: Array<string>;
  permissions?: Array<string>;
}

export const userKey = "user-info";
export const TokenKey = "authorized-token";
export const multipleTabsKey = "multiple-tabs";

export function setToken(data: DataInfo<Date>) { /* 写 cookie + localStorage + user store */ }
export function removeToken() { /* 清 cookie + localStorage */ }
```

**关键点：** `setToken` 内部会调用 `useUserStoreHook()` 的 SET_* 方法，把 `username`、`nickname`、`roles`、`permissions` 写入模板 user store 和 localStorage。`setToken` 要求 `data.username` 和 `data.roles` 都存在才会走「写入用户信息」分支。

### 3.10 模板 user API（出处：`apps/web/src/api/user.ts`）

```ts
export type UserResult = {
  success: boolean;
  data: {
    avatar: string;
    username: string;
    nickname: string;
    roles: Array<string>;
    permissions: Array<string>;
    accessToken: string;
    refreshToken: string;
    expires: Date;
  };
};

export type RefreshTokenResult = {
  success: boolean;
  data: {
    accessToken: string;
    refreshToken: string;
    expires: Date;
  };
};

export const getLogin = (data?: object) => {
  return http.request<UserResult>("post", "/login", { data });
};

export const refreshTokenApi = (data?: object) => {
  return http.request<RefreshTokenResult>("post", "/refresh-token", { data });
};
```

### 3.11 模板 routes API（出处：`apps/web/src/api/routes.ts`）

```ts
import { http } from "@/utils/http";

type Result = {
  success: boolean;
  data: Array<any>;
};

export const getAsyncRoutes = () => {
  return http.request<Result>("get", "/get-async-routes");
};
```

### 3.12 模板路由守卫（出处：`apps/web/src/router/index.ts`）

守卫逻辑（原文摘录关键部分）：

```ts
router.beforeEach((to: ToRouteType, _from, next) => {
  // ...
  const userInfo = storageLocal().getItem<DataInfo<number>>(userKey);
  // ...
  if (Cookies.get(multipleTabsKey) && userInfo) {
    // 已登录
    if (to.meta?.roles && !isOneOfArray(to.meta?.roles, userInfo?.roles)) {
      next({ path: "/error/403" });
    }
    // ...
    if (_from?.name) {
      // 正常导航
      toCorrectRoute();
    } else {
      // 刷新页面
      if (usePermissionStoreHook().wholeMenus.length === 0 && to.path !== "/login") {
        initRouter().then((router: Router) => {
          // ...
        });
      }
      toCorrectRoute();
    }
  } else {
    // 未登录
    if (to.path !== "/login") {
      if (whiteList.indexOf(to.path) !== -1) {
        next();
      } else {
        removeToken();
        next({ path: "/login" });
      }
    } else {
      next();
    }
  }
});
```

**关键点：**
- 模板守卫靠 `Cookies.get(multipleTabsKey)` 和 `storageLocal().getItem(userKey)` 判断已登录。
- 权限判断用 `to.meta?.roles` 与 `userInfo?.roles` 比较（`isOneOfArray` 取交集）。
- 刷新页面时若 `wholeMenus.length === 0` 会调 `initRouter()`（内部调 `getAsyncRoutes`）。
- 无权限跳 `/error/403`（模板的 403 页面路径）。

### 3.13 模板登录页（出处：`docs/design/_template-ref/login-index.vue.txt`）

模板登录页结构：左侧插画 + 右侧登录表单（用户名、密码、登录按钮），顶部右侧明暗切换。表单用 `el-form` + `el-input`，登录按钮 `el-button type="primary"`。登录成功后调 `initRouter()` 再 `router.push(getTopMenu(true).path)`。

### 3.14 现有 LoginView（出处：`apps/web/src/views/LoginView.vue`）

现有登录页行为：
- 表单字段：`username`、`password`、`remember`（保持登录复选框）。
- 提交前校验：用户名或密码为空时显示「请输入用户名和密码」。
- 提交调 `sessionStore.login({ username, password, remember })`。
- 错误映射（`toLoginError`）：
  - `AUTH_INVALID_CREDENTIALS` → 「账号或密码错误」
  - `AUTH_LOCKED` → 「账号已锁定，请 X 分钟后再试」（有 details.minutes 时）
  - `AUTH_MUST_CHANGE_PASSWORD` → 「首次登录需修改密码」
  - 其他 → `error.message` 或「登录失败，请稍后重试」
- 提交中按钮禁用，文案「登录中…」。
- 企业微信扫码区灰显标注「未启用」，`aria-disabled="true"`，`pointer-events: none`。

### 3.15 现有 LoginView.spec.ts（出处：`apps/web/src/views/LoginView.spec.ts`）

现有测试用例名（**必须全部保留**）：
1. `wecom disabled > 扫码区灰显标注未启用且不可点击`
2. `login errors > AUTH_INVALID_CREDENTIALS 显示账号或密码错误且不泄露账号是否存在`
3. `login errors > AUTH_LOCKED 显示剩余分钟数`
4. `remember > 勾选保持登录后提交参数包含 remember: true`
5. `remember > 不勾选保持登录时提交参数为 remember: false`
6. `no prefilled > 用户名密码初始为空且页面不含快速进入或演示视角入口`

现有测试用选择器：`input[data-testid="username"]`、`input[data-testid="password"]`、`input[data-testid="remember"]`、`form`、`.login-view__wecom`。

### 3.16 现有 base.css（出处：`apps/web/src/styles/base.css`）

全局选择器规则：`*`、`html`、`body`、`button`、`input`、`select`、`textarea`、`a`、`svg`、`:focus-visible`、`::selection`、`h1`、`h2`、`h3`、`p`。

**冲突判断：** 模板有自己的 `reset.scss` 和 `index.scss`，`base.css` 中以下规则会与模板冲突，不能全局引入：
- `* { box-sizing: border-box; }`（模板 reset 已有，重复无害但保留会覆盖模板的 box-sizing 策略）
- `html { background: var(--bg); }`（模板有自己的背景变量体系）
- `body { margin: 0; ... }`（模板 reset 已处理，且 `font-family`、`font-size`、`line-height` 会覆盖模板设置）
- `button { cursor: pointer; background: none; border: 0; padding: 0; }`（会破坏 Element Plus 按钮样式）
- `input:-webkit-autofill ...`（会覆盖模板输入框样式）
- `a { color: var(--accent); text-decoration: none; }`（会覆盖模板链接样式）
- `a:hover { text-decoration: underline; }`
- `svg { display: block; }`（会破坏模板内联图标布局）
- `:focus-visible { outline: 2px solid var(--accent); ... }`（会覆盖模板焦点样式）
- `::selection { ... }`
- `h1, h2, h3, p { margin: 0; }`（会破坏模板标题段落间距）
- `h1 { font-size: 24px; ... }`、`h2 { ... }`、`h3 { ... }`（会覆盖模板标题样式）

**不冲突、可保留的规则：** `.skip`、`.hidden`、`.sr`、`.ic`、`.ic-sm`、`.ic-lg`、`.tnum`、`.mono`、`.serif`、`.eyebrow`、`.eyebrow .dot`、`.page-sub`。

### 3.17 模板 main.ts（出处：`apps/web/src/main.ts`）

模板 main.ts 已引入：`./style/reset.scss`、`./style/index.scss`、`./style/tailwind.css`、`element-plus/dist/index.css`、iconfont、ReIcon 组件、Auth/Perms 组件、VueTippy。**没有**引入旧项目的 `styles/tokens.css`、`styles/themes.css`、`styles/base.css`、`styles/element-theme.css`，也没有全量注册 ElementPlus（用 `useElementPlus` 按需注册）。

### 3.18 模板 useNav 退出登录（出处：`apps/web/src/layout/hooks/useNav.ts`）

```ts
function logout() {
  useUserStoreHook().logOut();
}
```

退出按钮在顶栏用户下拉里，点击调 `useUserStoreHook().logOut()`。

---

## 4 页面与交互定义

### 4.1 登录页（`views/LoginView.vue`）

**布局：** 采用模板登录页外观（参考 `views/login-template/index.vue`）：左侧品牌插画区 + 右侧登录表单卡片。保留现有「企业微信扫码登录（未启用）」灰显区块。

**表单字段：**
| 字段 | 类型 | 校验 | 说明 |
|---|---|---|---|
| 用户名 | `el-input` | 必填，blur 触发「请输入账号」 | 保留 `data-testid="username"` |
| 密码 | `el-input` show-password | 必填 | 保留 `data-testid="password"` |
| 保持登录 | `el-checkbox` | 无 | 保留 `data-testid="remember"` |

**按钮清单：**
| 按钮 | 位置 | 文案 | 何时显示 | 点击后行为 | 成功提示 | 失败提示 |
|---|---|---|---|---|---|---|
| 登录 | 表单底部 | 提交中「登录中…」，否则「登录」 | 始终 | 校验通过后调 `sessionStore.login()`，成功后写模板登录态并跳首页 | 「登录成功」 | 表单下方红色错误文案（按 `toLoginError` 映射） |

**四态：**
- **加载中：** `submitting === true`，登录按钮 loading 且禁用，文案「登录中…」。
- **错误：** `errorMessage !== ''`，表单下方显示红色错误文案（`role="alert"`）。
- **空/有数据：** 登录页无列表数据，不适用。

**登录成功流程（关键）：**
1. `await sessionStore.login({ username, password, remember })`。
2. 成功后从 `sessionStore` 读取 `user`、`permissions`。
3. 调 `setToken`（来自 `@/utils/auth`）：
   ```ts
   setToken({
     accessToken: "session-cookie",  // 固定占位字符串，不放真实令牌
     refreshToken: "session-cookie",
     expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),  // 未来 7 天
     username: sessionStore.user.username,
     nickname: sessionStore.user.displayName,
     roles: sessionStore.permissions,  // 有效权限码数组当作 roles 存
     permissions: sessionStore.permissions,
   });
   ```
4. 跳首页：`router.push('/dashboard')`。
5. 显示「登录成功」提示。

**注意：** `session.login()` 内部已经 `router.push('/')`，但此时 `setToken` 还没执行，守卫会因 localStorage 无 userKey 而跳 `/login`。所以登录页必须在 `await session.login()` 之后**同步**执行 `setToken`，再手动 `router.push('/dashboard')`。`session.login()` 内部的跳转发生在 `setToken` 之前，会被守卫拦回 `/login`，但随后登录页手动跳 `/dashboard` 时 localStorage 已就绪，守卫放行。这是可接受的时序（登录页在 `await` 返回后立即同步执行 `setToken`，中间没有异步间隙）。

**「首次登录强制改密」：** 现有 `session.login()` 会正常完成（后端登录接口返回 `mustChangePassword` 字段），登录页不额外处理改密跳转（保持现有行为：`AUTH_MUST_CHANGE_PASSWORD` 错误码显示「首次登录需修改密码」）。如果后端在登录接口直接返回成功但 `mustChangePassword: true`，现有代码没有强制跳改密页的逻辑，本任务不新增。

### 4.2 侧栏菜单

**数据来源：** `rdw.ts` 路由模块的 `meta.roles` + 模板 `permission store` 的 `filterNoPermissionTree`。

**菜单分组（一级菜单 + 子菜单）：**

| 一级菜单 | icon | rank | 子菜单 | 路径 | roles（权限码） |
|---|---|---|---|---|---|
| 工作 | `ri/dashboard-line` | 1 | 工作台 | `/dashboard` | `workbench.view` |
| | | | 我的计划与任务 | `/my-work` | `mywork.view` |
| | | | 团队计划 | `/team-plan` | `team_plan.view` |
| | | | 新建任务 | `/tasks/new` | `task.create` |
| 审批与结算 | `ri/check-double-line` | 2 | 验收中心 | `/acceptance` | `acceptance.review` |
| | | | 结算中心 | `/settlement` | `settlement.view` |
| | | | 我的积分与结算 | `/my-points` | `points.view` |
| 协作 | `ri/team-line` | 3 | 支持中心 | `/support` | `support.view` |
| | | | 内容需求 | `/content-demand` | `content.request.view` |
| | | | 工作建议 | `/suggestions` | `suggestions.view` |
| | | | 消息中心 | `/notifications` | `notification.view` |
| 设置 | `ri/settings-3-line` | 4 | 用户管理 | `/settings/users` | `user.manage` |
| | | | 角色与权限 | `/settings/roles` | `role.manage` |
| | | | 组织管理 | `/settings/org-units` | `user.manage` |
| | | | 工作类型 | `/settings/work-types` | `config.admin` |
| | | | 规则参数 | `/settings/params` | `config.admin` |
| | | | 工作日历 | `/settings/calendar` | `config.admin` |
| | | | 初始化 | `/settings/init` | `config.admin` |
| | | | AI 设置 | `/settings/ai` | `settings.ai` |

**非菜单页（`meta.showLink: false`）：**
- 任务详情 `/tasks/:id`（name: `task-detail`，roles: `mywork.view`）
- 新建支持单 `/support/new`（name: `support-new`，roles: `support.create`）
- 支持单详情 `/support/:id`（name: `support-detail`，roles: `support.view`）
- 个人中心 `/profile`（name: `profile`，无 roles，所有登录用户可访问）

**菜单显示规则：** 模板 `filterNoPermissionTree` 用 `meta.roles` 与 localStorage 中 userKey 的 `roles` 取交集。本任务把「用户有效权限码数组」当作 roles 存入，所以菜单自动按权限显示。一级菜单（父路由）不设 `meta.roles`，只要有一个子菜单有权限就显示该分组（模板 `filterChildrenTree` 会过滤空目录）。

**四态：**
- **加载中：** 菜单由静态路由生成，无异步加载，不适用。
- **错误：** 不适用。
- **空：** 用户无任何权限时，侧栏无菜单项（模板行为）。
- **有数据：** 按权限显示对应分组和菜单项。

### 4.3 刷新页面恢复会话

**场景：** 用户已登录（localStorage 有 userKey），刷新页面。模板守卫放行，但 `session store` 在内存里是空的。

**处理：** 在模板守卫放行后（已登录分支），若 `session store` 还没有用户信息，先调 `sessionStore.fetchMe()` 恢复；失败（401）则 `removeToken()` 并跳 `/login`。

**实现位置：** 不改模板 `router/index.ts`。在 `rdw.ts` 模块里导出一个 `ensureSession` 函数，并在 `main.ts` 的 `router.isReady()` 之后、`app.mount` 之前调用一次；同时在 `store/modules/user.ts` 的 `loginByUsername` 成功后调用。刷新场景由模板守卫的 `initRouter()` 触发（`getAsyncRoutes` 返回空数组后 `handleWholeMenus` 会用静态路由重建菜单），此时 `session store` 仍为空，需要在 `initRouter` 完成后恢复。

**具体方案（不修改模板守卫）：** 在 `main.ts` 中，`router.isReady()` 之后判断：若 `storageLocal().getItem(userKey)` 存在且 `sessionStore.user === null`，则 `await sessionStore.fetchMe()`；失败则 `removeToken()` 并 `router.replace('/login')`。这样刷新页面时，模板守卫先放行（localStorage 有值），随后 main.ts 恢复 session。业务页面挂载时 session store 已就绪。

**边界：** `fetchMe()` 失败（401）时，`api/client.ts` 的现有 401 处理保持不动；main.ts 额外做 `removeToken()` + 跳 `/login`。

### 4.4 退出登录

**入口：** 顶栏用户下拉「退出」按钮（模板 `useNav` 的 `logout`）。

**流程（修改 `store/modules/user.ts` 的 `logOut`）：**
1. 调 `useSessionStore().logout()`（清服务端会话 + 清 session store + 跳 `/login`）。
2. 再执行模板原有清理：清空 user store state、`removeToken()`、`resetRouter()`、`router.push('/login')`。

**注意：** `session.logout()` 内部已经 `router.push('/login')`，模板 `logOut` 最后再 `router.push('/login')` 是幂等的，不冲突。

---

## 5 权限矩阵

| 功能/区块 | 销售（sales_ops） | 工程师（engineer） | 组长（group_leader） | 经理（manager） | BOSS |
|---|---|---|---|---|---|
| 登录页 | 显示 | 显示 | 显示 | 显示 | 显示 |
| 工作台菜单 | 按权限码（无 workbench.view 则隐藏） | 显示 | 显示 | 显示 | 显示 |
| 我的计划与任务 | 隐藏（无 mywork.view） | 显示 | 显示 | 显示 | 显示 |
| 团队计划 | 隐藏（无 team_plan.view） | 隐藏 | 显示 | 显示 | 显示 |
| 新建任务 | 隐藏（无 task.create） | 显示 | 显示 | 显示 | 显示 |
| 验收中心 | 隐藏（无 acceptance.review） | 显示 | 显示 | 显示 | 显示 |
| 结算中心 | 隐藏（无 settlement.view） | 隐藏 | 显示 | 显示 | 显示 |
| 我的积分与结算 | 隐藏（无 points.view） | 显示 | 显示 | 显示 | 显示 |
| 消息中心 | 显示 | 显示 | 显示 | 显示 | 显示 |
| 工作建议 | 显示 | 显示 | 显示 | 显示 | 显示 |
| 支持中心 | 显示 | 显示 | 显示 | 显示 | 显示 |
| 内容需求 | 显示 | 显示 | 显示 | 显示 | 显示 |
| 个人中心 | 显示 | 显示 | 显示 | 显示 | 显示 |
| 设置分组 | 隐藏（无 settings.view 且子项无权限） | 隐藏 | 隐藏 | 按子项权限 | 按子项权限 |
| 用户管理 | 隐藏 | 隐藏 | 隐藏 | 隐藏 | 显示（user.manage） |
| 角色与权限 | 隐藏 | 隐藏 | 隐藏 | 隐藏 | 显示（role.manage） |
| 组织管理 | 隐藏 | 隐藏 | 隐藏 | 隐藏 | 显示（user.manage） |
| 工作类型/规则参数/工作日历/初始化 | 隐藏 | 隐藏 | 隐藏 | 隐藏 | 显示（config.admin） |
| AI 设置 | 隐藏 | 隐藏 | 隐藏 | 隐藏 | 显示（settings.ai） |
| 退出登录按钮 | 显示 | 显示 | 显示 | 显示 | 显示 |

**说明：** 菜单显示完全由 `meta.roles`（权限码）驱动，模板守卫和菜单过滤自动生效。具体每个账号有哪些权限码由后端 `/auth/me` 返回，本任务不硬编码角色→权限映射。

---

## 6 业务规则与边界情况

1. **权限码当 roles 存：** `setToken` 的 `roles` 字段存「用户有效权限码数组」（`sessionStore.permissions`），不是角色码（boss/manager 等）。模板守卫和菜单过滤用 `meta.roles`（也是权限码）与它比较，语义一致。
2. **accessToken 占位：** 写固定字符串 `"session-cookie"`，不放真实令牌。真实会话由 cookie 维持（现有 `api/client.ts` 的机制）。
3. **expires：** 设为未来 7 天（`new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)`）。
4. **refreshToken：** 同样写 `"session-cookie"` 占位。`handRefreshToken` 不再调模板 mock 接口，直接返回一个 resolved Promise（或保留函数签名但内部不做事）。
5. **getAsyncRoutes：** 直接返回 `{ success: true, data: [] }`，不发 HTTP 请求。模板 `initRouter` 拿到空数组后 `handleWholeMenus([])` 会用静态路由（含 rdw.ts）重建菜单。
6. **api/user.ts：** 只保留 `UserResult`、`RefreshTokenResult` 类型定义，删除 `getLogin`、`refreshTokenApi` 的 mock 实现（或保留函数但标注不再使用）。`store/modules/user.ts` 的 `loginByUsername` 不再调 `getLogin`。
7. **loginByUsername 新逻辑：** 改为调 `useSessionStore().login(data)`，成功后从 session store 读用户信息写 `setToken`，返回 `{ success: true, data: {...} }` 形状（保持模板调用方兼容）。
8. **handRefreshToken 新逻辑：** 不调任何接口，直接返回 `Promise.resolve({ success: true, data: { accessToken: "session-cookie", refreshToken: "session-cookie", expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) } })`。
9. **logOut 新逻辑：** 先 `await useSessionStore().logout()`，再执行模板原有清理（清 state、removeToken、resetRouter、push /login）。
10. **刷新恢复失败：** `fetchMe()` 抛错（401）时，`removeToken()` 并 `router.replace('/login')`。`api/client.ts` 的 401 处理保持不动。
11. **旧路由 403 页面：** 旧路由表有 `/403`（ForbiddenView），模板有 `/error/403`。本任务不迁移 ForbiddenView，模板守卫无权限时跳 `/error/403`（模板页面）。
12. **旧 catch-all：** 旧路由 `/:pathMatch(.*)*` redirect 到 `/dashboard`。模板 `router/utils.ts` 的 `addPathMatch` 会加 404 页面。本任务不重复定义 catch-all。
13. **样式冲突：** `base.css` 中全局标签选择器（`*`、`html`、`body`、`button`、`input`、`a`、`svg`、`h1/h2/h3/p`、`:focus-visible`、`::selection`、autofill）会破坏模板布局，**不能全局引入**。把这些规则剥离后，剩余的工具类（`.skip`、`.hidden`、`.sr`、`.ic*`、`.tnum`、`.mono`、`.serif`、`.eyebrow*`、`.page-sub`）另存为 `styles/legacy-base.css`，在 main.ts 引入。旧业务页面如果依赖被剥离的全局规则，后续逐页改造时再处理（本任务不改业务页面）。
14. **tokens.css / themes.css：** 这两个文件定义旧项目的 CSS 变量（`--bg`、`--fg`、`--accent` 等）。模板有自己的变量体系。本任务在 main.ts 引入这两个文件，让旧业务页面里的 `var(--bg)` 等引用不失效。如果 tokens.css 里有与模板变量同名的定义，以引入顺序为准（tokens.css 在模板样式之后引入会覆盖模板变量，需在规格中明确：**tokens.css 和 themes.css 在模板样式之后引入**，这样旧页面的变量引用生效，模板自身的变量在模板样式里已定义，旧页面变量覆盖只影响旧页面用到的变量名）。
15. **element-theme.css 不引入：** 模板用 `useElementPlus` 按需注册 + `element-plus/dist/index.css`，旧项目的 `element-theme.css` 不再引入。
16. **全量 ElementPlus 不注册：** main.ts 保持模板的 `useElementPlus` 按需注册，不额外 `app.use(ElementPlus)`。
17. **旧 stores/index.ts 的 createAppPinia：** 不再被 main.ts 使用。模板的 `setupStore(app)` 创建全局 pinia 实例。`stores/session.ts` 的 `useSessionStore()` 在组件里调用时用全局活动实例，无需改 session.ts。
18. **菜单不得比旧版多露：** rdw.ts 的菜单项与旧 `config/menu.ts` 一一对应。旧 menu.ts 中 `hidden: true` 的项（task-detail、support/new）在 rdw.ts 中 `showLink: false`。旧 menu.ts 没有的项（如 support-detail）也不出现在菜单里（`showLink: false`）。
19. **profile 无权限码：** 旧路由 `profile` 只有 `requiresAuth: true`，无 permission。rdw.ts 中 profile 路由不设 `meta.roles`，所有登录用户可访问，但 `showLink: false`（旧 menu.ts 中 profile 有菜单项，但 ui-guidelines 的分组里没有个人中心；按「菜单项与旧 config/menu.ts 一一对应」原则，profile 在旧 menu.ts 里是顶级菜单项，需要保留。**待确认问题见第 9 节**）。

---

## 7 必须新增或更新的测试用例清单

### 7.1 `apps/web/src/router/modules/rdw.spec.ts`（新建）

```ts
describe('rdw 路由模块', () => {
  it('包含旧路由表中 AppShell 之下的全部页面', () => {
    // 前置：导入 rdw 模块默认导出
    // 断言：扁平化后每个旧页面的 path 和 name 都在 rdw 模块中
  });

  it('每个页面的 meta.roles 与旧 permission 一致', () => {
    // 断言：dashboard 的 roles 含 'workbench.view'，my-work 含 'mywork.view'，以此类推
  });

  it('详情页和新建页 showLink 为 false', () => {
    // 断言：task-detail、support-new、support-detail 的 meta.showLink === false
  });

  it('菜单分组与旧 menu.ts 一致', () => {
    // 断言：一级菜单为 工作/审批与结算/协作/设置 四组，子菜单项与旧 menu.ts 非 hidden 项一一对应
  });

  it('菜单项不比旧 menu.ts 多', () => {
    // 断言：rdw 模块中 showLink !== false 的叶子路由数量 === 旧 menu.ts 中 hidden !== true 的叶子项数量
  });
});
```

### 7.2 `apps/web/src/store/modules/user.spec.ts`（新建）

```ts
describe('pure-user store 登录/登出', () => {
  it('loginByUsername 调用 session store 的 login 并写入模板登录态', async () => {
    // 前置：mock session store 的 login 成功，session store 有 user 和 permissions
    // 触发：await useUserStoreHook().loginByUsername({ username, password })
    // 断言：session.login 被调用；localStorage userKey 的 roles === permissions；accessToken === 'session-cookie'
  });

  it('logOut 先调 session store 的 logout 再清理模板登录态', async () => {
    // 前置：mock session store 的 logout
    // 触发：await useUserStoreHook().logOut()
    // 断言：session.logout 被调用；localStorage userKey 被移除；router 跳 /login
  });

  it('handRefreshToken 不发请求直接返回成功', async () => {
    // 前置：无
    // 触发：await useUserStoreHook().handRefreshToken({})
    // 断言：返回 success: true；不调用任何 http 请求
  });
});
```

### 7.3 `apps/web/src/views/LoginView.spec.ts`（修改）

**保留全部 6 个用例名**，修改点：
- 选择器从 `input[data-testid="username"]` 改为 `input[data-testid="username"]`（保持不变，因为新模板仍保留 data-testid）。
- 挂载方式：模板登录页用了 `el-form`，测试挂载需要注册 Element Plus 组件（或 mock）。建议在测试里 `global.plugins` 加 Element Plus 的 `ElForm`、`ElFormItem`、`ElInput`、`ElButton`、`ElCheckbox`（按需导入）。
- `submitLogin` 的触发方式：从 `wrapper.find('form').trigger('submit')` 改为点击登录按钮 `wrapper.find('button[type="submit"], .el-button').trigger('click')` 或保留 form submit（模板 el-form 也支持 submit 事件，但 el-button 默认 type 不是 submit，需要设置 `native-type="submit"` 或测试里直接点按钮）。
- `wecom disabled` 用例：新模板保留 `.login-view__wecom` 区块（或等价选择器），断言不变。
- `no prefilled` 用例：新模板用户名密码初始为空（模板默认值 `admin/admin123` 要改成空字符串），断言不变。

**新增用例：**
```ts
describe('login success', () => {
  it('登录成功后写入模板登录态并跳转首页', async () => {
    // 前置：mock authApi.login 和 getMe 成功
    // 触发：填写表单并提交
    // 断言：localStorage userKey 存在且 roles === permissions；router 跳 /dashboard
  });
});
```

---

## 8 明确不准动的地方

- `apps/web/src/api/client.ts`：现有 401 处理、请求封装保持不动。
- `apps/web/src/api/auth.ts`：`login`、`logout`、`getMe` 函数签名和实现保持不动。
- `apps/web/src/stores/session.ts`：state、getters、actions 全部保持不动。
- `apps/web/src/router/index.ts`：模板守卫逻辑保持不动。
- `apps/web/src/router/utils.ts`：模板工具函数保持不动。
- `apps/web/src/store/modules/permission.ts`：保持不动。
- `apps/web/src/utils/auth.ts`：`setToken`、`removeToken`、`getToken` 等保持不动。
- `apps/web/src/layout/**`：模板布局组件保持不动。
- `apps/web/src/views/**`（除 LoginView.vue）：业务页面保持不动。
- `apps/web/src/components/**`：业务组件保持不动。
- `apps/web/public/platform-config.json`：保持不动。
- `apps/web/src/views/login-template/**`：只读参考，不修改，完成后由总管删除。

---

## 9 待确认问题

1. **个人中心（profile）是否出现在侧栏菜单？** 旧 `config/menu.ts` 中 profile 是顶级菜单项（无 permission），但 `ui-guidelines.md` 的分组里没有「个人中心」。按「菜单项与旧 config/menu.ts 一一对应」原则应保留，但放哪个分组不明确。**建议：** 个人中心不放进侧栏菜单（`showLink: false`），通过顶栏用户下拉进入（模板顶栏有用户菜单）。如果产品要求侧栏也显示，需要明确分组位置。

2. **组织管理（settings/org-units）在旧 menu.ts 中没有对应菜单项**（旧 menu.ts 的 settings children 里没有 org-units），但旧路由表里有这个页面。按「菜单项与旧 menu.ts 一一对应，不得比原来多露菜单」原则，org-units 应 `showLink: false`（可通过用户管理页跳转）。**建议：** org-units 设 `showLink: false`，roles 为 `user.manage`。

3. **tokens.css / themes.css 的引入顺序和变量冲突**：如果这两个文件定义了与模板同名的 CSS 变量（如 `--bg`、`--fg`），在模板样式之后引入会覆盖模板变量，可能影响模板布局。需要确认这两个文件里具体定义了哪些变量，是否与模板变量重名。**建议：** 先检查 tokens.css 和 themes.css 的变量清单，只引入旧页面实际用到的、且与模板不冲突的变量；冲突的变量用 `:where()` 或限定作用域处理。

4. **登录页「保持登录」复选框**：模板登录页没有这个字段，现有 LoginView 有。按「表单字段/校验/错误提示等现有行为保持」原则，新登录页要保留「保持登录」复选框。模板 `setToken` 的 `isRemembered` 逻辑（`useUserStoreHook().isRemembered`）需要与这个复选框联动：勾选时 `SET_ISREMEMBERED(true)`，不勾选时 `false`。**建议：** 登录页在提交前调 `useUserStoreHook().SET_ISREMEMBERED(remember)`。

5. **登录成功后的跳转目标**：现有 `session.login()` 内部跳 `/`（redirect 到 `/dashboard`）。模板登录页跳 `getTopMenu(true).path`（第一个有权限的菜单）。**建议：** 统一跳 `/dashboard`（旧行为），如果用户无 `workbench.view` 权限，跳第一个有权限的菜单（用 `getTopMenu(true).path`）。

---

## 10 DoD（每条可直接对照代码或命令判定）

1. `apps/web/src/router/modules/rdw.ts` 存在，包含旧路由表 AppShell 之下的全部 23 个页面（路径、name、组件、title、permission 与旧表一致）。
2. rdw.ts 中每个页面的 `meta.roles` 等于旧路由的 `permission` 码（profile 除外，无 roles）。
3. rdw.ts 中 `task-detail`、`support-new`、`support-detail` 的 `meta.showLink === false`。
4. rdw.ts 的一级菜单为「工作 / 审批与结算 / 协作 / 设置」四组，子菜单项与旧 `config/menu.ts` 非 hidden 项一一对应，没有多露菜单。
5. `apps/web/src/views/LoginView.vue` 使用模板登录页外观（el-form + el-input + el-button），保留 `data-testid="username"`、`data-testid="password"`、`data-testid="remember"` 三个选择器。
6. LoginView.vue 保留 `toLoginError` 的全部错误映射（AUTH_INVALID_CREDENTIALS / AUTH_LOCKED / AUTH_MUST_CHANGE_PASSWORD / 默认）。
7. LoginView.vue 登录成功后调 `setToken`，`accessToken === "session-cookie"`，`roles === sessionStore.permissions`，`username === sessionStore.user.username`，`nickname === sessionStore.user.displayName`，`expires` 为未来 7 天。
8. `apps/web/src/store/modules/user.ts` 的 `loginByUsername` 调 `useSessionStore().login()`，不再调 `getLogin`。
9. `apps/web/src/store/modules/user.ts` 的 `logOut` 先 `await useSessionStore().logout()` 再执行模板清理。
10. `apps/web/src/store/modules/user.ts` 的 `handRefreshToken` 不发 HTTP 请求，直接返回成功。
11. `apps/web/src/api/routes.ts` 的 `getAsyncRoutes` 直接返回 `{ success: true, data: [] }`，无 `http.request` 调用。
12. `apps/web/src/api/user.ts` 只保留类型定义，无 `http.request` 调用。
13. `apps/web/src/main.ts` 不引入 `styles/element-theme.css`，不注册全量 ElementPlus，不引用已删除的旧文件。
14. `apps/web/src/main.ts` 引入 `styles/tokens.css`、`styles/themes.css`、`styles/legacy-base.css`（legacy-base.css 不含全局标签选择器规则）。
15. `apps/web/src/styles/legacy-base.css` 存在，只含 `.skip`、`.hidden`、`.sr`、`.ic*`、`.tnum`、`.mono`、`.serif`、`.eyebrow*`、`.page-sub` 等工具类，不含 `*`、`html`、`body`、`button`、`input`、`a`、`svg`、`h1/h2/h3/p`、`:focus-visible`、`::selection` 选择器。
16. `apps/web/src/router/modules/rdw.spec.ts` 存在，断言旧路由全部页面在 rdw 模块中、permission/roles 一致、详情页 showLink=false、菜单分组与旧 menu.ts 一致。
17. `apps/web/src/store/modules/user.spec.ts` 存在，覆盖 loginByUsername / logOut / handRefreshToken 三个用例。
18. `apps/web/src/views/LoginView.spec.ts` 保留全部 6 个原有用例名，测试通过。
19. `pnpm --filter @rdw/web typecheck` 通过。
20. `pnpm --filter @rdw/web test` 通过。
21. `pnpm --filter @rdw/web build` 通过。
22. 用 5 个演示账号登录，侧栏菜单与旧版一致，所有旧页面能在新外框里打开。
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

### docs/design/_legacy-router-index.ts.txt
```
import {
  createRouter,
  createWebHistory,
  type RouteRecordRaw,
  type RouterHistory,
} from 'vue-router';
import AppShell from '../layouts/AppShell.vue';
import { useSessionStore } from '../stores/session';

export const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'login',
    component: () => import('../views/LoginView.vue'),
    meta: { public: true, title: '登录' },
  },
  {
    path: '/403',
    name: 'forbidden',
    component: () => import('../views/ForbiddenView.vue'),
    meta: { public: true, title: '无权限访问' },
  },
  {
    path: '/',
    component: AppShell,
    redirect: '/dashboard',
    children: [
      {
        path: '',
        redirect: '/dashboard',
      },
      {
        path: 'dashboard',
        name: 'dashboard',
        component: () => import('../views/DashboardView.vue'),
        meta: { title: '工作台', permission: 'workbench.view' },
      },
      {
        path: 'my-work',
        name: 'my-work',
        component: () => import('../views/MyWorkView.vue'),
        meta: { title: '我的计划与任务', permission: 'mywork.view' },
      },
      {
        path: 'team-plan',
        name: 'team-plan',
        component: () => import('../views/TeamPlanView.vue'),
        meta: { title: '团队计划', permission: 'team_plan.view' },
      },
      {
        path: 'tasks/new',
        name: 'task-new',
        component: () => import('../views/NewTaskView.vue'),
        meta: { title: '新建任务', permission: 'task.create' },
      },
      {
        path: 'tasks/:id',
        name: 'task-detail',
        component: () => import('../views/TaskDetailView.vue'),
        meta: { title: '任务详情', permission: 'mywork.view' },
      },
      {
        path: 'acceptance',
        name: 'acceptance',
        component: () => import('../views/AcceptanceView.vue'),
        meta: { title: '验收中心', permission: 'acceptance.review' },
      },
      {
        path: 'settlement',
        name: 'settlement',
        component: () => import('../views/SettlementView.vue'),
        meta: { title: '结算中心', permission: 'settlement.view' },
      },
      {
        path: 'my-points',
        name: 'my-points',
        component: () => import('../views/MyPointsView.vue'),
        meta: { title: '我的积分与结算', permission: 'points.view' },
      },
      {
        path: 'notifications',
        name: 'notifications',
        component: () => import('../views/NotificationsView.vue'),
        meta: { title: '消息中心', permission: 'notification.view' },
      },
      {
        path: 'suggestions',
        name: 'suggestions',
        component: () => import('../views/SuggestionsView.vue'),
        meta: { title: '工作建议', permission: 'suggestions.view' },
      },
      {
        path: 'support',
        name: 'support',
        component: () => import('../views/support/SupportListView.vue'),
        meta: { title: '支持中心', permission: 'support.view' },
      },
      {
        path: 'support/new',
        name: 'support-new',
        component: () => import('../views/support/SupportNewView.vue'),
        meta: { title: '新建支持单', permission: 'support.create' },
      },
      {
        path: 'support/:id',
        name: 'support-detail',
        component: () => import('../views/support/SupportDetailView.vue'),
        meta: { title: '支持单详情', permission: 'support.view' },
      },
      {
        path: 'content-demand',
        name: 'content-demand',
        component: () => import('../views/ContentDemandView.vue'),
        meta: { title: '内容需求', permission: 'content.request.view' },
      },
      {
        path: 'profile',
        name: 'profile',
        component: () => import('../views/ProfileView.vue'),
        meta: { title: '个人中心', requiresAuth: true },
      },
      {
        path: 'settings',
        component: () => import('../views/settings/SettingsLayout.vue'),
        meta: { title: '设置', permission: 'settings.view' },
        children: [
          {
            path: '',
            redirect: '/settings/users',
          },
          {
            path: 'users',
            name: 'settings-users',
            component: () => import('../views/settings/UsersView.vue'),
            meta: { title: '用户管理', permission: 'user.manage' },
          },
          {
            path: 'org-units',
            name: 'settings-org-units',
            component: () => import('../views/settings/OrgUnitsView.vue'),
            meta: { title: '组织管理', permission: 'user.manage' },
          },
          {
            path: 'roles',
            name: 'settings-roles',
            component: () => import('../views/settings/RolesView.vue'),
            meta: { title: '角色与权限', permission: 'role.manage' },
          },
          {
            path: 'work-types',
            name: 'settings-work-types',
            component: () => import('../views/settings/WorkTypesView.vue'),
            meta: { title: '工作类型', permission: 'config.admin' },
          },
          {
            path: 'params',
            name: 'settings-params',
            component: () => import('../views/settings/ParamsView.vue'),
            meta: { title: '规则参数', permission: 'config.admin' },
          },
          {
            path: 'calendar',
            name: 'settings-calendar',
            component: () => import('../views/settings/CalendarView.vue'),
            meta: { title: '工作日历', permission: 'config.admin' },
          },
          {
            path: 'init',
            name: 'settings-init',
            component: () => import('../views/settings/InitView.vue'),
            meta: { title: '初始化', permission: 'config.admin' },
          },
          {
            path: 'ai',
            name: 'settings-ai',
            component: () => import('../views/settings/AiSettingsView.vue'),
            meta: { title: 'AI 设置', permission: 'settings.ai' },
          },
        ],
      },
    ],
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/dashboard',
  },
];

export function createAppRouter(history: RouterHistory) {
  const router = createRouter({
    history,
    routes,
  });

  router.beforeEach(async (to) => {
    const sessionStore = useSessionStore();

    if (to.meta.public === true) {
      return true;
    }

    if (!sessionStore.isLoggedIn) {
      try {
        await sessionStore.fetchMe();
      } catch {
        return { path: '/login', query: { redirect: to.fullPath } };
      }

      if (!sessionStore.isLoggedIn) {
        return { path: '/login', query: { redirect: to.fullPath } };
      }
    }

    if (typeof to.meta.permission === 'string' && !sessionStore.hasPermission(to.meta.permission)) {
      return { path: '/403' };
    }

    return true;
  });

  return router;
}

export const router = createAppRouter(createWebHistory());

declare module 'vue-router' {
  interface RouteMeta {
    title?: string;
    public?: boolean;
    permission?: string;
    requiresAuth?: boolean;
  }
}

```

### docs/design/_template-ref/home.ts.txt
```
const { VITE_HIDE_HOME } = import.meta.env;
const Layout = () => import("@/layout/index.vue");

export default {
  path: "/",
  name: "Home",
  component: Layout,
  redirect: "/welcome",
  meta: {
    icon: "ep/home-filled",
    title: "首页",
    rank: 0
  },
  children: [
    {
      path: "/welcome",
      name: "Welcome",
      component: () => import("@/views/welcome/index.vue"),
      meta: {
        title: "首页",
        showLink: VITE_HIDE_HOME === "true" ? false : true
      }
    }
  ]
} satisfies RouteConfigsTable;

```

### docs/design/_template-ref/login-index.vue.txt
```
<script setup lang="ts">
import Motion from "./utils/motion";
import { useRouter } from "vue-router";
import { message } from "@/utils/message";
import { loginRules } from "./utils/rule";
import { ref, reactive, toRaw } from "vue";
import { debounce } from "@pureadmin/utils";
import { useNav } from "@/layout/hooks/useNav";
import { useEventListener } from "@vueuse/core";
import type { FormInstance } from "element-plus";
import { useLayout } from "@/layout/hooks/useLayout";
import { useUserStoreHook } from "@/store/modules/user";
import { initRouter, getTopMenu } from "@/router/utils";
import { bg, avatar, illustration } from "./utils/static";
import { useRenderIcon } from "@/components/ReIcon/src/hooks";
import { useDataThemeChange } from "@/layout/hooks/useDataThemeChange";

import dayIcon from "@/assets/svg/day.svg?component";
import darkIcon from "@/assets/svg/dark.svg?component";
import Lock from "~icons/ri/lock-fill";
import User from "~icons/ri/user-3-fill";

defineOptions({
  name: "Login"
});

const router = useRouter();
const loading = ref(false);
const disabled = ref(false);
const ruleFormRef = ref<FormInstance>();

const { initStorage } = useLayout();
initStorage();

const { dataTheme, overallStyle, dataThemeChange } = useDataThemeChange();
dataThemeChange(overallStyle.value);
const { title } = useNav();

const ruleForm = reactive({
  username: "admin",
  password: "admin123"
});

const onLogin = async (formEl: FormInstance | undefined) => {
  if (!formEl) return;
  await formEl.validate(valid => {
    if (valid) {
      loading.value = true;
      useUserStoreHook()
        .loginByUsername({
          username: ruleForm.username,
          password: ruleForm.password
        })
        .then(res => {
          if (res.success) {
            // 获取后端路由
            return initRouter().then(() => {
              disabled.value = true;
              router
                .push(getTopMenu(true).path)
                .then(() => {
                  message("登录成功", { type: "success" });
                })
                .finally(() => (disabled.value = false));
            });
          } else {
            message("登录失败", { type: "error" });
          }
        })
        .finally(() => (loading.value = false));
    }
  });
};

const immediateDebounce: any = debounce(
  formRef => onLogin(formRef),
  1000,
  true
);

useEventListener(document, "keydown", ({ code }) => {
  if (
    ["Enter", "NumpadEnter"].includes(code) &&
    !disabled.value &&
    !loading.value
  )
    immediateDebounce(ruleFormRef.value);
});
</script>

<template>
  <div class="select-none">
    <img :src="bg" class="wave" />
    <div class="flex-c absolute right-5 top-3">
      <!-- 主题 -->
      <el-switch
        v-model="dataTheme"
        inline-prompt
        :active-icon="dayIcon"
        :inactive-icon="darkIcon"
        @change="dataThemeChange"
      />
    </div>
    <div class="login-container">
      <div class="img">
        <component :is="toRaw(illustration)" />
      </div>
      <div class="login-box">
        <div class="login-form">
          <avatar class="avatar" />
          <Motion>
            <h2 class="outline-hidden">{{ title }}</h2>
          </Motion>

          <el-form
            ref="ruleFormRef"
            :model="ruleForm"
            :rules="loginRules"
            size="large"
          >
            <Motion :delay="100">
              <el-form-item
                :rules="[
                  {
                    required: true,
                    message: '请输入账号',
                    trigger: 'blur'
                  }
                ]"
                prop="username"
              >
                <el-input
                  v-model="ruleForm.username"
                  clearable
                  placeholder="账号"
                  :prefix-icon="useRenderIcon(User)"
                />
              </el-form-item>
            </Motion>

            <Motion :delay="150">
              <el-form-item prop="password">
                <el-input
                  v-model="ruleForm.password"
                  clearable
                  show-password
                  placeholder="密码"
                  :prefix-icon="useRenderIcon(Lock)"
                />
              </el-form-item>
            </Motion>

            <Motion :delay="250">
              <el-button
                class="w-full mt-4!"
                size="default"
                type="primary"
                :loading="loading"
                :disabled="disabled"
                @click="onLogin(ruleFormRef)"
              >
                登录
              </el-button>
            </Motion>
          </el-form>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
@import url("@/style/login.css");
</style>

<style lang="scss" scoped>
:deep(.el-input-group__append, .el-input-group__prepend) {
  padding: 0;
}
</style>

```

### docs/design/_template-ref/remaining.ts.txt
```
const Layout = () => import("@/layout/index.vue");

export default [
  {
    path: "/login",
    name: "Login",
    component: () => import("@/views/login/index.vue"),
    meta: {
      title: "登录",
      showLink: false
    }
  },
  // 全屏403（无权访问）页面
  {
    path: "/access-denied",
    name: "AccessDenied",
    component: () => import("@/views/error/403.vue"),
    meta: {
      title: "403",
      showLink: false
    }
  },
  // 全屏500（服务器出错）页面
  {
    path: "/server-error",
    name: "ServerError",
    component: () => import("@/views/error/500.vue"),
    meta: {
      title: "500",
      showLink: false
    }
  },
  {
    path: "/redirect",
    component: Layout,
    meta: {
      title: "加载中...",
      showLink: false
    },
    children: [
      {
        path: "/redirect/:path(.*)",
        name: "Redirect",
        component: () => import("@/layout/redirect.vue")
      }
    ]
  }
] satisfies Array<RouteConfigsTable>;

```

### apps/web/src/config/menu.ts
```
export interface MenuItem {
  key: string;
  label: string;
  icon?: string;
  path: string;
  permission?: string;
  children?: MenuItem[];
  hidden?: boolean;
}

export const menuItems: MenuItem[] = [
  {
    key: 'dashboard',
    label: '工作台',
    path: '/dashboard',
    permission: 'workbench.view',
  },
  {
    key: 'my-work',
    label: '我的计划与任务',
    path: '/my-work',
    permission: 'mywork.view',
  },
  {
    key: 'team-plan',
    label: '团队计划',
    path: '/team-plan',
    permission: 'team_plan.view',
  },
  {
    key: 'task-create',
    label: '新建任务',
    path: '/tasks/new',
    permission: 'task.create',
  },
  {
    key: 'task-detail',
    label: '任务详情',
    path: '/tasks/:id',
    permission: 'mywork.view',
    hidden: true,
  },
  {
    key: 'acceptance',
    label: '验收中心',
    path: '/acceptance',
    permission: 'acceptance.review',
  },
  {
    key: 'settlement',
    label: '结算中心',
    path: '/settlement',
    permission: 'settlement.view',
  },
  {
    key: 'my-points',
    label: '我的积分与结算',
    path: '/my-points',
    permission: 'points.view',
  },
  {
    key: 'notifications',
    label: '消息中心',
    path: '/notifications',
    permission: 'notification.view',
  },
  {
    key: 'suggestions/view',
    label: '工作建议',
    path: '/suggestions',
    permission: 'suggestions.view',
  },
  {
    key: 'support/view',
    label: '支持中心',
    path: '/support',
    permission: 'support.view',
  },
  {
    key: 'content-demand',
    label: '内容需求',
    path: '/content-demand',
    permission: 'content.request.view',
  },
  {
    key: 'support/new',
    label: '新建支持单',
    path: '/support/new',
    permission: 'support.create',
    hidden: true,
  },
  {
    key: 'profile',
    label: '个人中心',
    path: '/profile',
  },
  {
    key: 'settings',
    label: '设置',
    path: '/settings/users',
    permission: 'settings.view',
    children: [
      {
        key: 'settings-users',
        label: '用户管理',
        path: '/settings/users',
        permission: 'user.manage',
      },
      {
        key: 'settings-roles',
        label: '角色与权限',
        path: '/settings/roles',
        permission: 'role.manage',
      },
      {
        key: 'settings-work-types',
        label: '工作类型',
        path: '/settings/work-types',
        permission: 'config.admin',
      },
      {
        key: 'settings-params',
        label: '规则参数',
        path: '/settings/params',
        permission: 'config.admin',
      },
      {
        key: 'settings-calendar',
        label: '工作日历',
        path: '/settings/calendar',
        permission: 'config.admin',
      },
      {
        key: 'settings-init',
        label: '初始化',
        path: '/settings/init',
        permission: 'config.admin',
      },
      {
        key: 'settings-ai',
        label: 'AI 设置',
        path: '/settings/ai',
        permission: 'settings.ai',
      },
    ],
  },
];

```

### apps/web/src/stores/session.ts
```
import type { RoleCode } from '@rdw/shared';
import { defineStore } from 'pinia';
import {
  getMe as getMeApi,
  login as loginApi,
  logout as logoutApi,
  type LoginPayload,
  type LoginResponse,
  type MeResponse,
} from '../api/auth';

export interface SessionUser {
  id: number;
  username: string;
  displayName: string;
  mustChangePassword: boolean;
}

const ROLE_CODES: readonly string[] = ['boss', 'manager', 'group_leader', 'engineer', 'sales_ops'];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isRoleCode(value: unknown): value is RoleCode {
  return typeof value === 'string' && ROLE_CODES.includes(value);
}

function parseStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.filter((item): item is string => typeof item === 'string');
}

function parseScopes(value: unknown): Record<string, string> {
  if (!isRecord(value)) {
    return {};
  }
  const scopes: Record<string, string> = {};
  for (const [key, item] of Object.entries(value)) {
    if (typeof item === 'string') {
      scopes[key] = item;
    }
  }
  return scopes;
}

function parseSessionUser(value: unknown): SessionUser {
  if (!isRecord(value)) {
    throw new Error('无效的用户响应');
  }

  const id = value.id;
  const username = value.username;
  const displayName = value.displayName;
  const mustChangePassword = value.mustChangePassword;

  if (
    typeof id !== 'number' ||
    typeof username !== 'string' ||
    typeof displayName !== 'string' ||
    typeof mustChangePassword !== 'boolean'
  ) {
    throw new Error('无效的用户字段');
  }

  return { id, username, displayName, mustChangePassword };
}

function parseMeResponse(value: unknown): {
  user: SessionUser;
  roles: RoleCode[];
  permissions: string[];
  scopes: Record<string, string>;
} {
  if (!isRecord(value) || !isRecord(value.user)) {
    throw new Error('无效的 /auth/me 响应');
  }

  return {
    user: parseSessionUser(value.user),
    roles: Array.isArray(value.roles) ? value.roles.filter(isRoleCode) : [],
    permissions: parseStringArray(value.permissions),
    scopes: parseScopes(value.scopes),
  };
}

export const useSessionStore = defineStore('session', {
  state: () => ({
    user: null as SessionUser | null,
    roles: [] as RoleCode[],
    permissions: [] as string[],
    scopes: {} as Record<string, string>,
    loading: false,
  }),
  getters: {
    isLoggedIn: (state) => state.user !== null,
  },
  actions: {
    async fetchMe(): Promise<void> {
      this.loading = true;
      try {
        const data: MeResponse = await getMeApi();
        const parsed = parseMeResponse(data);
        this.user = parsed.user;
        this.roles = parsed.roles;
        this.permissions = parsed.permissions;
        this.scopes = parsed.scopes;
      } catch (error) {
        this.user = null;
        this.roles = [];
        this.permissions = [];
        this.scopes = {};
        throw error;
      } finally {
        this.loading = false;
      }
    },
    async login(payload: LoginPayload): Promise<void> {
      this.loading = true;
      try {
        this.user = null;
        this.roles = [];
        this.permissions = [];
        this.scopes = {};

        const loginResponse: LoginResponse = await loginApi(payload);
        this.user = parseSessionUser(loginResponse.user);

        if (Array.isArray(loginResponse.roles)) {
          this.roles = loginResponse.roles.filter(isRoleCode);
        }

        const meData: MeResponse = await getMeApi();
        const parsed = parseMeResponse(meData);
        this.user = parsed.user;
        this.roles = parsed.roles;
        this.permissions = parsed.permissions;
        this.scopes = parsed.scopes;
      } catch (error) {
        this.user = null;
        this.roles = [];
        this.permissions = [];
        this.scopes = {};
        throw error;
      } finally {
        this.loading = false;
      }

      const { router } = await import('../router');
      await router.push('/');
    },
    async logout(): Promise<void> {
      try {
        await logoutApi();
      } catch {
        // 即使服务端登出失败也清理本地状态，避免残留登录态。
      } finally {
        this.user = null;
        this.roles = [];
        this.permissions = [];
        this.scopes = {};
      }

      try {
        const { router } = await import('../router');
        await router.push('/login');
      } catch {
        // 路由跳转失败不抛出，避免本地清理后被误判为登出失败。
      }
    },
    hasPermission(code: string): boolean {
      return this.permissions.includes(code) || this.permissions.includes('*');
    },
  },
});

```

### apps/web/src/api/auth.ts
```
import { get, post } from './client';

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

export function login(payload: LoginPayload): Promise<LoginResponse> {
  return post<LoginResponse>('/auth/login', { body: payload });
}

export function logout(): Promise<void> {
  return post<void>('/auth/logout');
}

export function getMe(): Promise<MeResponse> {
  return get<MeResponse>('/auth/me');
}

```

### apps/web/src/router/index.ts
```
// import "@/utils/sso";
import Cookies from "js-cookie";
import { getConfig } from "@/config";
import NProgress from "@/utils/progress";
import { buildHierarchyTree } from "@/utils/tree";
import remainingRouter from "./modules/remaining";
import { useMultiTagsStoreHook } from "@/store/modules/multiTags";
import { usePermissionStoreHook } from "@/store/modules/permission";
import {
  isUrl,
  openLink,
  cloneDeep,
  isAllEmpty,
  storageLocal
} from "@pureadmin/utils";
import {
  ascending,
  getTopMenu,
  initRouter,
  isOneOfArray,
  getHistoryMode,
  findRouteByPath,
  handleAliveRoute,
  formatTwoStageRoutes,
  formatFlatteningRoutes
} from "./utils";
import {
  type Router,
  type RouteRecordRaw,
  type RouteComponent,
  createRouter
} from "vue-router";
import {
  type DataInfo,
  userKey,
  removeToken,
  multipleTabsKey
} from "@/utils/auth";

/** 自动导入全部静态路由，无需再手动引入！匹配 src/router/modules 目录（任何嵌套级别）中具有 .ts 扩展名的所有文件，除了 remaining.ts 文件
 * 如何匹配所有文件请看：https://github.com/mrmlnc/fast-glob#basic-syntax
 * 如何排除文件请看：https://cn.vitejs.dev/guide/features.html#negative-patterns
 */
const modules: Record<string, any> = import.meta.glob(
  ["./modules/**/*.ts", "!./modules/**/remaining.ts"],
  {
    eager: true
  }
);

/** 原始静态路由（未做任何处理） */
const routes = [];

Object.keys(modules).forEach(key => {
  routes.push(modules[key].default);
});

/** 导出处理后的静态路由（三级及以上的路由全部拍成二级） */
export const constantRoutes: Array<RouteRecordRaw> = formatTwoStageRoutes(
  formatFlatteningRoutes(buildHierarchyTree(ascending(routes.flat(Infinity))))
);

/** 初始的静态路由，用于退出登录时重置路由 */
const initConstantRoutes: Array<RouteRecordRaw> = cloneDeep(constantRoutes);

/** 用于渲染菜单，保持原始层级 */
export const constantMenus: Array<RouteComponent> = ascending(
  routes.flat(Infinity)
).concat(...remainingRouter);

/** 不参与菜单的路由 */
export const remainingPaths = Object.keys(remainingRouter).map(v => {
  return remainingRouter[v].path;
});

/** 创建路由实例 */
export const router: Router = createRouter({
  history: getHistoryMode(import.meta.env.VITE_ROUTER_HISTORY),
  routes: constantRoutes.concat(...(remainingRouter as any)),
  strict: true,
  scrollBehavior(to, from, savedPosition) {
    return new Promise(resolve => {
      if (savedPosition) {
        return savedPosition;
      } else {
        if (from.meta.saveSrollTop) {
          const top: number =
            document.documentElement.scrollTop || document.body.scrollTop;
          resolve({ left: 0, top });
        }
      }
    });
  }
});

/** 记录已经加载的页面路径 */
const loadedPaths = new Set<string>();

/** 重置已加载页面记录 */
export function resetLoadedPaths() {
  loadedPaths.clear();
}

/** 重置路由 */
export function resetRouter() {
  router.clearRoutes();
  for (const route of initConstantRoutes.concat(...(remainingRouter as any))) {
    router.addRoute(route);
  }
  router.options.routes = formatTwoStageRoutes(
    formatFlatteningRoutes(buildHierarchyTree(ascending(routes.flat(Infinity))))
  );
  usePermissionStoreHook().clearAllCachePage();
  resetLoadedPaths();
}

/** 路由白名单 */
const whiteList = ["/login"];

const { VITE_HIDE_HOME } = import.meta.env;

router.beforeEach((to: ToRouteType, _from, next) => {
  to.meta.loaded = loadedPaths.has(to.path);

  if (!to.meta.loaded) {
    NProgress.start();
  }

  if (to.meta?.keepAlive) {
    handleAliveRoute(to, "add");
    // 页面整体刷新和点击标签页刷新
    if (_from.name === undefined || _from.name === "Redirect") {
      handleAliveRoute(to);
    }
  }
  const userInfo = storageLocal().getItem<DataInfo<number>>(userKey);
  const externalLink = isUrl(to?.name as string);
  if (!externalLink) {
    to.matched.some(item => {
      if (!item.meta.title) return "";
      const Title = getConfig().Title;
      if (Title) document.title = `${item.meta.title} | ${Title}`;
      else document.title = item.meta.title as string;
    });
  }
  /** 如果已经登录并存在登录信息后不能跳转到路由白名单，而是继续保持在当前页面 */
  function toCorrectRoute() {
    whiteList.includes(to.fullPath) ? next(_from.fullPath) : next();
  }
  if (Cookies.get(multipleTabsKey) && userInfo) {
    // 无权限跳转403页面
    if (to.meta?.roles && !isOneOfArray(to.meta?.roles, userInfo?.roles)) {
      next({ path: "/error/403" });
    }
    // 开启隐藏首页后在浏览器地址栏手动输入首页welcome路由则跳转到404页面
    if (VITE_HIDE_HOME === "true" && to.fullPath === "/welcome") {
      next({ path: "/error/404" });
    }
    if (_from?.name) {
      // name为超链接
      if (externalLink) {
        openLink(to?.name as string);
        NProgress.done();
      } else {
        toCorrectRoute();
      }
    } else {
      // 刷新
      if (
        usePermissionStoreHook().wholeMenus.length === 0 &&
        to.path !== "/login"
      ) {
        initRouter().then((router: Router) => {
          if (!useMultiTagsStoreHook().getMultiTagsCache) {
            const { path } = to;
            const route = findRouteByPath(
              path,
              router.options.routes[0].children
            );
            getTopMenu(true);
            // query、params模式路由传参数的标签页不在此处处理
            if (route && route.meta?.title) {
              if (isAllEmpty(route.parentId) && route.meta?.backstage) {
                // 此处为动态顶级路由（目录）
                const { path, name, meta } = route.children[0];
                useMultiTagsStoreHook().handleTags("push", {
                  path,
                  name,
                  meta
                });
              } else {
                const { path, name, meta } = route;
                useMultiTagsStoreHook().handleTags("push", {
                  path,
                  name,
                  meta
                });
              }
            }
          }
          // 确保动态路由完全加入路由列表并且不影响静态路由（注意：动态路由刷新时router.beforeEach可能会触发两次，第一次触发动态路由还未完全添加，第二次动态路由才完全添加到路由列表，如果需要在router.beforeEach做一些判断可以在to.name存在的条件下去判断，这样就只会触发一次）
          if (isAllEmpty(to.name)) router.push(to.fullPath);
        });
      }
      toCorrectRoute();
    }
  } else {
    if (to.path !== "/login") {
      if (whiteList.indexOf(to.path) !== -1) {
        next();
      } else {
        removeToken();
        next({ path: "/login" });
      }
    } else {
      next();
    }
  }
});

router.afterEach(to => {
  loadedPaths.add(to.path);
  NProgress.done();
});

export default router;

```

### apps/web/src/router/utils.ts
```
import {
  type RouterHistory,
  type RouteRecordRaw,
  type RouteComponent,
  createWebHistory,
  createWebHashHistory
} from "vue-router";
import { router } from "./index";
import { isProxy, toRaw } from "vue";
import { useTimeoutFn } from "@vueuse/core";
import {
  isString,
  cloneDeep,
  isAllEmpty,
  intersection,
  storageLocal,
  isIncludeAllChildren
} from "@pureadmin/utils";
import { getConfig } from "@/config";
import { buildHierarchyTree } from "@/utils/tree";
import { userKey, type DataInfo } from "@/utils/auth";
import { type menuType, routerArrays } from "@/layout/types";
import { useMultiTagsStoreHook } from "@/store/modules/multiTags";
import { usePermissionStoreHook } from "@/store/modules/permission";
const IFrame = () => import("@/layout/frame.vue");
// https://cn.vitejs.dev/guide/features.html#glob-import
const modulesRoutes = import.meta.glob("/src/views/**/*.{vue,tsx}");

// 动态路由
import { getAsyncRoutes } from "@/api/routes";

function handRank(routeInfo: any) {
  const { name, path, parentId, meta } = routeInfo;
  return isAllEmpty(parentId)
    ? isAllEmpty(meta?.rank) ||
      (meta?.rank === 0 && name !== "Home" && path !== "/")
      ? true
      : false
    : false;
}

/** 按照路由中meta下的rank等级升序来排序路由 */
function ascending(arr: any[]) {
  arr.forEach((v, index) => {
    // 当rank不存在时，根据顺序自动创建，首页路由永远在第一位
    if (handRank(v)) v.meta.rank = index + 2;
  });
  return arr.sort(
    (a: { meta: { rank: number } }, b: { meta: { rank: number } }) => {
      return a?.meta.rank - b?.meta.rank;
    }
  );
}

/** 过滤meta中showLink为false的菜单 */
function filterTree(data: RouteComponent[]) {
  const newTree = cloneDeep(data).filter(
    (v: { meta: { showLink: boolean } }) => v.meta?.showLink !== false
  );
  newTree.forEach(
    (v: { children }) => v.children && (v.children = filterTree(v.children))
  );
  return newTree;
}

/** 过滤children长度为0的的目录，当目录下没有菜单时，会过滤此目录，目录没有赋予roles权限，当目录下只要有一个菜单有显示权限，那么此目录就会显示 */
function filterChildrenTree(data: RouteComponent[]) {
  const newTree = cloneDeep(data).filter((v: any) => v?.children?.length !== 0);
  newTree.forEach(
    (v: { children }) => v.children && (v.children = filterTree(v.children))
  );
  return newTree;
}

/** 判断两个数组彼此是否存在相同值 */
function isOneOfArray(a: Array<string>, b: Array<string>) {
  return Array.isArray(a) && Array.isArray(b)
    ? intersection(a, b).length > 0
      ? true
      : false
    : true;
}

/** 从localStorage里取出当前登录用户的角色roles，过滤无权限的菜单 */
function filterNoPermissionTree(data: RouteComponent[]) {
  const currentRoles =
    storageLocal().getItem<DataInfo<number>>(userKey)?.roles ?? [];
  const newTree = cloneDeep(data).filter((v: any) =>
    isOneOfArray(v.meta?.roles, currentRoles)
  );
  newTree.forEach(
    (v: any) => v.children && (v.children = filterNoPermissionTree(v.children))
  );
  return filterChildrenTree(newTree);
}

/** 通过指定 `key` 获取父级路径集合，默认 `key` 为 `path` */
function getParentPaths(value: string, routes: RouteRecordRaw[], key = "path") {
  // 深度遍历查找
  function dfs(routes: RouteRecordRaw[], value: string, parents: string[]) {
    for (let i = 0; i < routes.length; i++) {
      const item = routes[i];
      // 返回父级path
      if (item[key] === value) return parents;
      // children不存在或为空则不递归
      if (!item.children || !item.children.length) continue;
      // 往下查找时将当前path入栈
      parents.push(item.path);

      if (dfs(item.children, value, parents).length) return parents;
      // 深度遍历查找未找到时当前path 出栈
      parents.pop();
    }
    // 未找到时返回空数组
    return [];
  }

  return dfs(routes, value, []);
}

/** 查找对应 `path` 的路由信息 */
function findRouteByPath(path: string, routes: RouteRecordRaw[]) {
  let res = routes.find((item: { path: string }) => item.path == path);
  if (res) {
    return isProxy(res) ? toRaw(res) : res;
  } else {
    for (let i = 0; i < routes.length; i++) {
      if (
        routes[i].children instanceof Array &&
        routes[i].children.length > 0
      ) {
        res = findRouteByPath(path, routes[i].children);
        if (res) {
          return isProxy(res) ? toRaw(res) : res;
        }
      }
    }
    return null;
  }
}

/** 动态路由注册完成后，再添加全屏404（页面不存在）页面，避免刷新动态路由页面时误跳转到404页面 */
function addPathMatch() {
  if (!router.hasRoute("pathMatch")) {
    router.addRoute({
      path: "/:pathMatch(.*)*",
      name: "PageNotFound",
      component: () => import("@/views/error/404.vue"),
      meta: {
        title: "404",
        showLink: false
      }
    });
  }
}

/** 处理动态路由（后端返回的路由） */
function handleAsyncRoutes(routeList) {
  if (routeList.length === 0) {
    usePermissionStoreHook().handleWholeMenus(routeList);
  } else {
    formatFlatteningRoutes(addAsyncRoutes(routeList)).map(
      (v: RouteRecordRaw) => {
        // 防止重复添加路由
        if (
          router.options.routes[0].children.findIndex(
            value => value.path === v.path
          ) !== -1
        ) {
          return;
        } else {
          // 切记将路由push到routes后还需要使用addRoute，这样路由才能正常跳转
          router.options.routes[0].children.push(v);
          // 最终路由进行升序
          ascending(router.options.routes[0].children);
          if (!router.hasRoute(v?.name)) router.addRoute(v);
          const flattenRouters: any = router
            .getRoutes()
            .find(n => n.path === "/");
          // 保持router.options.routes[0].children与path为"/"的children一致，防止数据不一致导致异常
          flattenRouters.children = router.options.routes[0].children;
          router.addRoute(flattenRouters);
        }
      }
    );
    usePermissionStoreHook().handleWholeMenus(routeList);
  }
  if (!useMultiTagsStoreHook().getMultiTagsCache) {
    useMultiTagsStoreHook().handleTags("equal", [
      ...routerArrays,
      ...usePermissionStoreHook().flatteningRoutes.filter(
        v => v?.meta?.fixedTag
      )
    ]);
  }
  addPathMatch();
}

/** 初始化路由（`new Promise` 写法防止在异步请求中造成无限循环）*/
function initRouter() {
  if (getConfig()?.CachingAsyncRoutes) {
    // 开启动态路由缓存本地localStorage
    const key = "async-routes";
    const asyncRouteList = storageLocal().getItem(key) as any;
    if (asyncRouteList && asyncRouteList?.length > 0) {
      return new Promise(resolve => {
        handleAsyncRoutes(asyncRouteList);
        resolve(router);
      });
    } else {
      return new Promise(resolve => {
        getAsyncRoutes().then(({ data }) => {
          handleAsyncRoutes(cloneDeep(data));
          storageLocal().setItem(key, data);
          resolve(router);
        });
      });
    }
  } else {
    return new Promise(resolve => {
      getAsyncRoutes().then(({ data }) => {
        handleAsyncRoutes(cloneDeep(data));
        resolve(router);
      });
    });
  }
}

/**
 * 将多级嵌套路由处理成一维数组
 * @param routesList 传入路由
 * @returns 返回处理后的一维路由
 */
function formatFlatteningRoutes(routesList: RouteRecordRaw[]) {
  if (routesList.length === 0) return routesList;
  let hierarchyList = buildHierarchyTree(routesList);
  for (let i = 0; i < hierarchyList.length; i++) {
    if (hierarchyList[i].children) {
      hierarchyList = hierarchyList
        .slice(0, i + 1)
        .concat(hierarchyList[i].children, hierarchyList.slice(i + 1));
    }
  }
  return hierarchyList;
}

/**
 * 一维数组处理成多级嵌套数组（三级及以上的路由全部拍成二级，keep-alive 只支持到二级缓存）
 * https://github.com/pure-admin/vue-pure-admin/issues/67
 * @param routesList 处理后的一维路由菜单数组
 * @returns 返回将一维数组重新处理成规定路由的格式
 */
function formatTwoStageRoutes(routesList: RouteRecordRaw[]) {
  if (routesList.length === 0) return routesList;
  const newRoutesList: RouteRecordRaw[] = [];
  routesList.forEach((v: RouteRecordRaw) => {
    if (v.path === "/") {
      newRoutesList.push({
        component: v.component,
        name: v.name,
        path: v.path,
        redirect: v.redirect,
        meta: v.meta,
        children: []
      });
    } else {
      newRoutesList[0]?.children.push({ ...v });
    }
  });
  return newRoutesList;
}

/** 处理缓存路由（添加、删除、刷新） */
function handleAliveRoute({ name }: ToRouteType, mode?: string) {
  switch (mode) {
    case "add":
      usePermissionStoreHook().cacheOperate({
        mode: "add",
        name
      });
      break;
    case "delete":
      usePermissionStoreHook().cacheOperate({
        mode: "delete",
        name
      });
      break;
    case "refresh":
      usePermissionStoreHook().cacheOperate({
        mode: "refresh",
        name
      });
      break;
    default:
      usePermissionStoreHook().cacheOperate({
        mode: "delete",
        name
      });
      useTimeoutFn(() => {
        usePermissionStoreHook().cacheOperate({
          mode: "add",
          name
        });
      }, 100);
  }
}

/** 过滤后端传来的动态路由 重新生成规范路由 */
function addAsyncRoutes(arrRoutes: Array<RouteRecordRaw>) {
  if (!arrRoutes || !arrRoutes.length) return;
  const modulesRoutesKeys = Object.keys(modulesRoutes);
  arrRoutes.forEach((v: RouteRecordRaw) => {
    // 将backstage属性加入meta，标识此路由为后端返回路由
    v.meta.backstage = true;
    // 父级的redirect属性取值：如果子级存在且父级的redirect属性不存在，默认取第一个子级的path；如果子级存在且父级的redirect属性存在，取存在的redirect属性，会覆盖默认值
    if (v?.children && v.children.length && !v.redirect)
      v.redirect = v.children[0].path;
    // 父级的name属性取值：如果子级存在且父级的name属性不存在，默认取第一个子级的name；如果子级存在且父级的name属性存在，取存在的name属性，会覆盖默认值（注意：测试中发现父级的name不能和子级name重复，如果重复会造成重定向无效（跳转404），所以这里给父级的name起名的时候后面会自动加上`Parent`，避免重复）
    if (v?.children && v.children.length && !v.name)
      v.name = (v.children[0].name as string) + "Parent";
    if (v.meta?.frameSrc) {
      v.component = IFrame;
    } else {
      // 对后端传component组件路径和不传做兼容（如果后端传component组件路径，那么path可以随便写，如果不传，component组件路径会跟path保持一致）
      const index = v?.component
        ? modulesRoutesKeys.findIndex(ev => ev.includes(v.component as any))
        : modulesRoutesKeys.findIndex(ev => ev.includes(v.path));
      v.component = modulesRoutes[modulesRoutesKeys[index]];
    }
    if (v?.children && v.children.length) {
      addAsyncRoutes(v.children);
    }
  });
  return arrRoutes;
}

/** 获取路由历史模式 https://next.router.vuejs.org/zh/guide/essentials/history-mode.html */
function getHistoryMode(routerHistory): RouterHistory {
  // len为1 代表只有历史模式 为2 代表历史模式中存在base参数 https://next.router.vuejs.org/zh/api/#%E5%8F%82%E6%95%B0-1
  const historyMode = routerHistory.split(",");
  const leftMode = historyMode[0];
  const rightMode = historyMode[1];
  // no param
  if (historyMode.length === 1) {
    if (leftMode === "hash") {
      return createWebHashHistory("");
    } else if (leftMode === "h5") {
      return createWebHistory("");
    }
  } //has param
  else if (historyMode.length === 2) {
    if (leftMode === "hash") {
      return createWebHashHistory(rightMode);
    } else if (leftMode === "h5") {
      return createWebHistory(rightMode);
    }
  }
}

/** 获取当前页面按钮级别的权限 */
function getAuths(): Array<string> {
  return router.currentRoute.value.meta.auths as Array<string>;
}

/** 是否有按钮级别的权限（根据路由`meta`中的`auths`字段进行判断）*/
function hasAuth(value: string | Array<string>): boolean {
  if (!value) return false;
  /** 从当前路由的`meta`字段里获取按钮级别的所有自定义`code`值 */
  const metaAuths = getAuths();
  if (!metaAuths) return false;
  const isAuths = isString(value)
    ? metaAuths.includes(value)
    : isIncludeAllChildren(value, metaAuths);
  return isAuths ? true : false;
}

function handleTopMenu(route) {
  if (route?.children && route.children.length > 1) {
    if (route.redirect) {
      return route.children.filter(cur => cur.path === route.redirect)[0];
    } else {
      return route.children[0];
    }
  } else {
    return route;
  }
}

/** 获取所有菜单中的第一个菜单（顶级菜单）*/
function getTopMenu(tag = false): menuType {
  const topMenu = handleTopMenu(
    usePermissionStoreHook().wholeMenus[0]?.children[0]
  );
  tag && useMultiTagsStoreHook().handleTags("push", topMenu);
  return topMenu;
}

export {
  hasAuth,
  getAuths,
  ascending,
  filterTree,
  initRouter,
  getTopMenu,
  addPathMatch,
  isOneOfArray,
  getHistoryMode,
  addAsyncRoutes,
  getParentPaths,
  findRouteByPath,
  handleAliveRoute,
  formatTwoStageRoutes,
  formatFlatteningRoutes,
  filterNoPermissionTree
};

```

### apps/web/src/store/modules/permission.ts
```
import { defineStore } from "pinia";
import {
  type cacheType,
  store,
  ascending,
  getKeyList,
  filterTree,
  constantMenus,
  filterNoPermissionTree,
  formatFlatteningRoutes
} from "../utils";
import { useMultiTagsStoreHook } from "./multiTags";

export const usePermissionStore = defineStore("pure-permission", {
  state: () => ({
    // 静态路由生成的菜单
    constantMenus,
    // 整体路由生成的菜单（静态、动态）
    wholeMenus: [],
    // 整体路由（一维数组格式）
    flatteningRoutes: [],
    // 缓存页面keepAlive
    cachePageList: []
  }),
  actions: {
    /** 组装整体路由生成的菜单 */
    handleWholeMenus(routes: any[]) {
      this.wholeMenus = filterNoPermissionTree(
        filterTree(ascending(this.constantMenus.concat(routes)))
      );
      this.flatteningRoutes = formatFlatteningRoutes(
        this.constantMenus.concat(routes) as any
      );
    },
    /** 监听缓存页面是否存在于标签页，不存在则删除 */
    clearCache() {
      let cacheLength = this.cachePageList.length;
      const nameList = getKeyList(useMultiTagsStoreHook().multiTags, "name");
      while (cacheLength > 0) {
        nameList.findIndex(v => v === this.cachePageList[cacheLength - 1]) ===
          -1 &&
          this.cachePageList.splice(
            this.cachePageList.indexOf(this.cachePageList[cacheLength - 1]),
            1
          );
        cacheLength--;
      }
    },
    cacheOperate({ mode, name }: cacheType) {
      const delIndex = this.cachePageList.findIndex(v => v === name);
      switch (mode) {
        case "refresh":
          this.cachePageList = this.cachePageList.filter(v => v !== name);
          this.clearCache();
          break;
        case "add":
          this.cachePageList.push(name);
          break;
        case "delete":
          delIndex !== -1 && this.cachePageList.splice(delIndex, 1);
          this.clearCache();
          break;
      }
    },
    /** 清空缓存页面 */
    clearAllCachePage() {
      this.wholeMenus = [];
      this.cachePageList = [];
    }
  }
});

export function usePermissionStoreHook() {
  return usePermissionStore(store);
}

```

### apps/web/src/utils/auth.ts
```
import Cookies from "js-cookie";
import { useUserStoreHook } from "@/store/modules/user";
import { storageLocal, isString, isIncludeAllChildren } from "@pureadmin/utils";

export interface DataInfo<T> {
  /** token */
  accessToken: string;
  /** `accessToken`的过期时间（时间戳） */
  expires: T;
  /** 用于调用刷新accessToken的接口时所需的token */
  refreshToken: string;
  /** 头像 */
  avatar?: string;
  /** 用户名 */
  username?: string;
  /** 昵称 */
  nickname?: string;
  /** 当前登录用户的角色 */
  roles?: Array<string>;
  /** 当前登录用户的按钮级别权限 */
  permissions?: Array<string>;
}

export const userKey = "user-info";
export const TokenKey = "authorized-token";
/**
 * 通过`multiple-tabs`是否在`cookie`中，判断用户是否已经登录系统，
 * 从而支持多标签页打开已经登录的系统后无需再登录。
 * 浏览器完全关闭后`multiple-tabs`将自动从`cookie`中销毁，
 * 再次打开浏览器需要重新登录系统
 * */
export const multipleTabsKey = "multiple-tabs";

/** 获取`token` */
export function getToken(): DataInfo<number> {
  // 此处与`TokenKey`相同，此写法解决初始化时`Cookies`中不存在`TokenKey`报错
  return Cookies.get(TokenKey)
    ? JSON.parse(Cookies.get(TokenKey))
    : storageLocal().getItem(userKey);
}

/**
 * @description 设置`token`以及一些必要信息并采用无感刷新`token`方案
 * 无感刷新：后端返回`accessToken`（访问接口使用的`token`）、`refreshToken`（用于调用刷新`accessToken`的接口时所需的`token`，`refreshToken`的过期时间（比如30天）应大于`accessToken`的过期时间（比如2小时））、`expires`（`accessToken`的过期时间）
 * 将`accessToken`、`expires`、`refreshToken`这三条信息放在key值为authorized-token的cookie里（过期自动销毁）
 * 将`avatar`、`username`、`nickname`、`roles`、`permissions`、`refreshToken`、`expires`这七条信息放在key值为`user-info`的localStorage里（利用`multipleTabsKey`当浏览器完全关闭后自动销毁）
 */
export function setToken(data: DataInfo<Date>) {
  let expires = 0;
  const { accessToken, refreshToken } = data;
  const { isRemembered, loginDay } = useUserStoreHook();
  expires = new Date(data.expires).getTime(); // 如果后端直接设置时间戳，将此处代码改为expires = data.expires，然后把上面的DataInfo<Date>改成DataInfo<number>即可
  const cookieString = JSON.stringify({ accessToken, expires, refreshToken });

  expires > 0
    ? Cookies.set(TokenKey, cookieString, {
        expires: (expires - Date.now()) / 86400000
      })
    : Cookies.set(TokenKey, cookieString);

  Cookies.set(
    multipleTabsKey,
    "true",
    isRemembered
      ? {
          expires: loginDay
        }
      : {}
  );

  function setUserKey({ avatar, username, nickname, roles, permissions }) {
    useUserStoreHook().SET_AVATAR(avatar);
    useUserStoreHook().SET_USERNAME(username);
    useUserStoreHook().SET_NICKNAME(nickname);
    useUserStoreHook().SET_ROLES(roles);
    useUserStoreHook().SET_PERMS(permissions);
    storageLocal().setItem(userKey, {
      refreshToken,
      expires,
      avatar,
      username,
      nickname,
      roles,
      permissions
    });
  }

  if (data.username && data.roles) {
    const { username, roles } = data;
    setUserKey({
      avatar: data?.avatar ?? "",
      username,
      nickname: data?.nickname ?? "",
      roles,
      permissions: data?.permissions ?? []
    });
  } else {
    const avatar =
      storageLocal().getItem<DataInfo<number>>(userKey)?.avatar ?? "";
    const username =
      storageLocal().getItem<DataInfo<number>>(userKey)?.username ?? "";
    const nickname =
      storageLocal().getItem<DataInfo<number>>(userKey)?.nickname ?? "";
    const roles =
      storageLocal().getItem<DataInfo<number>>(userKey)?.roles ?? [];
    const permissions =
      storageLocal().getItem<DataInfo<number>>(userKey)?.permissions ?? [];
    setUserKey({
      avatar,
      username,
      nickname,
      roles,
      permissions
    });
  }
}

/** 删除`token`以及key值为`user-info`的localStorage信息 */
export function removeToken() {
  Cookies.remove(TokenKey);
  Cookies.remove(multipleTabsKey);
  storageLocal().removeItem(userKey);
}

/** 格式化token（jwt格式） */
export const formatToken = (token: string): string => {
  return "Bearer " + token;
};

/** 是否有按钮级别的权限（根据登录接口返回的`permissions`字段进行判断）*/
export const hasPerms = (value: string | Array<string>): boolean => {
  if (!value) return false;
  const allPerms = "*:*:*";
  const { permissions } = useUserStoreHook();
  if (!permissions) return false;
  if (permissions.length === 1 && permissions[0] === allPerms) return true;
  const isAuths = isString(value)
    ? permissions.includes(value)
    : isIncludeAllChildren(value, permissions);
  return isAuths ? true : false;
};

```

### apps/web/src/styles/base.css
```
/* base.css —— 基础样式（元素重置与默认样式，来自 docs/design/proto/components.css，UI-01 调整字号） */

* {
  box-sizing: border-box;
}

html {
  background: var(--bg);
}

body {
  margin: 0;
  min-height: 100vh;
  background: var(--bg);
  color: var(--fg);
  font-family: var(--font-sans);
  font-size: 14px;
  line-height: 1.6;
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
}

button,
input,
select,
textarea {
  font: inherit;
  color: inherit;
}

button {
  cursor: pointer;
  background: none;
  border: 0;
  padding: 0;
}

input:-webkit-autofill,
input:-webkit-autofill:hover,
input:-webkit-autofill:focus,
textarea:-webkit-autofill,
select:-webkit-autofill {
  -webkit-text-fill-color: var(--fg);
  -webkit-box-shadow: 0 0 0 1000px var(--surface) inset;
  caret-color: var(--fg);
  transition: background-color 9999s ease-out 0s;
}

a {
  color: var(--accent);
  text-decoration: none;
}

a:hover {
  text-decoration: underline;
}

svg {
  display: block;
}

:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
  border-radius: 4px;
}

.sidebar :focus-visible {
  outline-color: var(--accent-on-dark);
}

::selection {
  background: var(--accent-soft);
  color: var(--fg);
}

.skip {
  position: absolute;
  left: -9999px;
  top: 8px;
  z-index: 200;
  background: var(--surface);
  border: 1px solid var(--border);
  padding: 8px 12px;
  border-radius: 8px;
}

.skip:focus {
  left: 8px;
}

.hidden {
  display: none !important;
}

.sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}

.ic {
  width: 18px;
  height: 18px;
  stroke: currentColor;
  fill: none;
  stroke-width: 1.6;
  stroke-linecap: round;
  stroke-linejoin: round;
  flex: none;
}

.ic-sm {
  width: 15px;
  height: 15px;
}

.ic-lg {
  width: 22px;
  height: 22px;
}

.tnum {
  font-variant-numeric: tabular-nums;
}

.mono {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.02em;
}

.serif {
  font-family: var(--font-serif);
  font-variant-numeric: tabular-nums;
}

.eyebrow {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 11px;
  letter-spacing: 0.075em;
  color: var(--muted);
  font-weight: 500;
}

.eyebrow .dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--accent);
  box-shadow: 0 0 0 3px var(--accent-soft);
}

h1,
h2,
h3,
p {
  margin: 0;
}

h1 {
  font-size: 24px;
  line-height: 1.28;
  font-weight: 650;
  letter-spacing: -0.015em;
}

h2 {
  font-size: 18px;
  line-height: 1.35;
  font-weight: 600;
  letter-spacing: -0.01em;
}

h3 {
  font-size: 14px;
  line-height: 1.4;
  font-weight: 600;
}

.page-sub {
  margin-top: 6px;
  color: var(--muted);
  font-size: 13px;
  line-height: 1.65;
}

```

### apps/web/src/styles/tokens.css
```
/* tokens.css —— 设计令牌（UI-01：现代 SaaS 中性灰 + 单一主色） */

:root {
  color-scheme: light;

  /* 基础表面与文字 */
  --bg: #f8fafc;
  --surface: #ffffff;
  --surface-warm: #f1f5f9;
  --fg: #18181b;
  --fg-2: #3f3f46;
  --muted: #71717a;
  --meta: #2563eb;

  /* 边框与主色 */
  --border: #e4e4e7;
  --border-soft: #f4f4f5;
  --accent: #4f46e5;
  --accent-on: #ffffff;
  --danger-on: #ffffff;
  --accent-hover: #4338ca;
  --accent-active: #3730a3;

  /* 状态色 */
  --success: #16a34a;
  --warn: #d97706;
  --danger: #dc2626;

  /* 字体 */
  --font-display: Inter, "PingFang SC", "Microsoft YaHei", system-ui, sans-serif;
  --font-body: Inter, "PingFang SC", "Microsoft YaHei", system-ui, sans-serif;
  --font-mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace;

  /* 字号与行高 */
  --text-xs: 12px;
  --text-sm: 14px;
  --text-base: 16px;
  --text-lg: 18px;
  --text-xl: 20px;
  --text-2xl: 24px;
  --text-3xl: 28px;
  --text-4xl: 36px;
  --leading-body: 1.6;
  --leading-tight: 1.25;
  --tracking-display: -0.01em;

  /* 间距 */
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-5: 20px;
  --space-6: 24px;
  --space-8: 32px;
  --space-12: 48px;
  --section-y-desktop: 24px;
  --section-y-tablet: 24px;
  --section-y-phone: 20px;

  /* 圆角 */
  --radius-sm: 8px;
  --radius-md: 8px;
  --radius-lg: 12px;
  --radius-pill: 9999px;

  /* 阴影与焦点 */
  --elev-flat: 0 0 0 0 transparent;
  --elev-ring: 0 0 0 1px var(--border);
  --elev-raised: 0 12px 32px rgba(15, 23, 42, 0.14);
  --focus-ring: 0 0 0 3px rgba(37, 99, 235, 0.25);

  /* 动效 */
  --motion-fast: 140ms;
  --motion-base: 200ms;
  --ease-standard: cubic-bezier(0.2, 0, 0, 1);

  /* 容器 */
  --container-max: 1440px;
  --container-gutter-desktop: 24px;
  --container-gutter-tablet: 24px;
  --container-gutter-phone: 20px;

  /* 图表分类色 */
  --chart-a: #2563eb;
  --chart-b: #0891b2;
  --chart-c: #f59e0b;
  --chart-d: #ef4444;

  /* 登录页主视觉与扫码纸面 */
  --login-bg: #eef2f7;
  --login-bg-2: #f8fafc;
  --login-ink: #18181b;
  --login-muted: #64748b;
  --qr-paper: #ffffff;
  --qr-ink: #18181b;

  /* 旧的色彩切换器已合并为明暗两套，保留变量避免残留样式丢失 */
  --sw-light: #4f46e5;
  --sw-light-bg: #eef2ff;
  --sw-dark: #0f172a;
  --sw-dark-bg: #0b1120;
}

:root {
  --surface-2: #f4f4f5;
  --surface-3: #e4e4e7;
  --faint: #a1a1aa;
  --border-strong: #d4d4d8;

  --accent-soft: #eef2ff;
  --accent-border: #c7d2fe;
  --accent-border-strong: #a5b4fc;
  --accent-on-dark: #ffffff;

  --sidebar: var(--surface);
  --sidebar-raised: var(--accent-soft);
  --sidebar-fg: var(--fg);
  --sidebar-muted: var(--muted);

  --state-success: #15803d;
  --state-warn: #b45309;
  --state-danger: #b91c1c;

  --success-soft: #f0fdf4;
  --success-border: #bbf7d0;
  --warn-soft: #fffbeb;
  --warn-border: #fde68a;
  --danger-soft: #fef2f2;
  --danger-border: #fecaca;

  --cat-a: var(--chart-a);
  --cat-b: var(--chart-b);
  --cat-c: var(--chart-c);
  --cat-d: var(--chart-d);

  --font-sans: Inter, "PingFang SC", "Microsoft YaHei", system-ui, sans-serif;
  --font-serif: Inter, "PingFang SC", "Microsoft YaHei", system-ui, sans-serif;

  --r-sm: var(--radius-sm);
  --r-md: var(--radius-md);
  --r-lg: var(--radius-lg);
  --r-xl: 16px;

  --focus: var(--focus-ring);
  --focus-dark: var(--focus-ring);
  --ease: var(--ease-standard);
  --motion: var(--motion-base);
  --shadow-ink: var(--fg);

  /* 卡片无阴影，仅保留弹层阴影 */
  --shadow-card: 0 0 0 0 transparent;
  --shadow-pop: 0 12px 32px rgba(15, 23, 42, 0.14);
  --scrim: rgba(15, 23, 42, 0.45);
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

### apps/web/src/layout/hooks/useNav.ts
```
import { storeToRefs } from "pinia";
import { getConfig } from "@/config";
import { emitter } from "@/utils/mitt";
import Avatar from "@/assets/user.jpg";
import { getTopMenu } from "@/router/utils";
import { useFullscreen } from "@vueuse/core";
import type { routeMetaType } from "../types";
import { useRouter, useRoute } from "vue-router";
import { router, remainingPaths } from "@/router";
import { computed, type CSSProperties } from "vue";
import { useAppStoreHook } from "@/store/modules/app";
import { useUserStoreHook } from "@/store/modules/user";
import { useGlobal, isAllEmpty } from "@pureadmin/utils";
import { usePermissionStoreHook } from "@/store/modules/permission";
import ExitFullscreen from "~icons/ri/fullscreen-exit-fill";
import Fullscreen from "~icons/ri/fullscreen-fill";

const errorInfo =
  "The current routing configuration is incorrect, please check the configuration";

export function useNav() {
  const route = useRoute();
  const pureApp = useAppStoreHook();
  const routers = useRouter().options.routes;
  const { isFullscreen, toggle } = useFullscreen();
  const { wholeMenus } = storeToRefs(usePermissionStoreHook());
  /** 平台`layout`中所有`el-tooltip`的`effect`配置，默认`light` */
  const tooltipEffect = getConfig()?.TooltipEffect ?? "light";

  const getDivStyle = computed((): CSSProperties => {
    return {
      width: "100%",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      overflow: "hidden"
    };
  });

  /** 头像（如果头像为空则使用 src/assets/user.jpg ） */
  const userAvatar = computed(() => {
    return isAllEmpty(useUserStoreHook()?.avatar)
      ? Avatar
      : useUserStoreHook()?.avatar;
  });

  /** 昵称（如果昵称为空则显示用户名） */
  const username = computed(() => {
    return isAllEmpty(useUserStoreHook()?.nickname)
      ? useUserStoreHook()?.username
      : useUserStoreHook()?.nickname;
  });

  const avatarsStyle = computed(() => {
    return username.value ? { marginRight: "10px" } : "";
  });

  const isCollapse = computed(() => {
    return !pureApp.getSidebarStatus;
  });

  const device = computed(() => {
    return pureApp.getDevice;
  });

  const { $storage, $config } = useGlobal<GlobalPropertiesApi>();
  const layout = computed(() => {
    return $storage?.layout?.layout;
  });

  const title = computed(() => {
    return $config.Title;
  });

  /** 动态title */
  function changeTitle(meta: routeMetaType) {
    const Title = getConfig().Title;
    if (Title) document.title = `${meta.title} | ${Title}`;
    else document.title = meta.title;
  }

  /** 退出登录 */
  function logout() {
    useUserStoreHook().logOut();
  }

  function backTopMenu() {
    router.push(getTopMenu()?.path);
  }

  function onPanel() {
    emitter.emit("openPanel");
  }

  function toggleSideBar() {
    pureApp.toggleSideBar();
  }

  function handleResize(menuRef) {
    menuRef?.handleResize();
  }

  function resolvePath(route) {
    if (!route.children) return console.error(errorInfo);
    const httpReg = /^http(s?):\/\//;
    const routeChildPath = route.children[0]?.path;
    if (httpReg.test(routeChildPath)) {
      return route.path + "/" + routeChildPath;
    } else {
      return routeChildPath;
    }
  }

  function menuSelect(indexPath: string) {
    if (wholeMenus.value.length === 0 || isRemaining(indexPath)) return;
    emitter.emit("changLayoutRoute", indexPath);
  }

  /** 判断路径是否参与菜单 */
  function isRemaining(path: string) {
    return remainingPaths.includes(path);
  }

  /** 获取`logo` */
  function getLogo() {
    return new URL("/logo.svg", import.meta.url).href;
  }

  return {
    route,
    title,
    device,
    layout,
    logout,
    routers,
    $storage,
    isFullscreen,
    Fullscreen,
    ExitFullscreen,
    toggle,
    backTopMenu,
    onPanel,
    getDivStyle,
    changeTitle,
    toggleSideBar,
    menuSelect,
    handleResize,
    resolvePath,
    getLogo,
    isCollapse,
    pureApp,
    username,
    userAvatar,
    avatarsStyle,
    tooltipEffect
  };
}

```

### apps/web/src/views/login-template/index.vue
```
<script setup lang="ts">
import Motion from "./utils/motion";
import { useRouter } from "vue-router";
import { message } from "@/utils/message";
import { loginRules } from "./utils/rule";
import { ref, reactive, toRaw } from "vue";
import { debounce } from "@pureadmin/utils";
import { useNav } from "@/layout/hooks/useNav";
import { useEventListener } from "@vueuse/core";
import type { FormInstance } from "element-plus";
import { useLayout } from "@/layout/hooks/useLayout";
import { useUserStoreHook } from "@/store/modules/user";
import { initRouter, getTopMenu } from "@/router/utils";
import { bg, avatar, illustration } from "./utils/static";
import { useRenderIcon } from "@/components/ReIcon/src/hooks";
import { useDataThemeChange } from "@/layout/hooks/useDataThemeChange";

import dayIcon from "@/assets/svg/day.svg?component";
import darkIcon from "@/assets/svg/dark.svg?component";
import Lock from "~icons/ri/lock-fill";
import User from "~icons/ri/user-3-fill";

defineOptions({
  name: "Login"
});

const router = useRouter();
const loading = ref(false);
const disabled = ref(false);
const ruleFormRef = ref<FormInstance>();

const { initStorage } = useLayout();
initStorage();

const { dataTheme, overallStyle, dataThemeChange } = useDataThemeChange();
dataThemeChange(overallStyle.value);
const { title } = useNav();

const ruleForm = reactive({
  username: "admin",
  password: "admin123"
});

const onLogin = async (formEl: FormInstance | undefined) => {
  if (!formEl) return;
  await formEl.validate(valid => {
    if (valid) {
      loading.value = true;
      useUserStoreHook()
        .loginByUsername({
          username: ruleForm.username,
          password: ruleForm.password
        })
        .then(res => {
          if (res.success) {
            // 获取后端路由
            return initRouter().then(() => {
              disabled.value = true;
              router
                .push(getTopMenu(true).path)
                .then(() => {
                  message("登录成功", { type: "success" });
                })
                .finally(() => (disabled.value = false));
            });
          } else {
            message("登录失败", { type: "error" });
          }
        })
        .finally(() => (loading.value = false));
    }
  });
};

const immediateDebounce: any = debounce(
  formRef => onLogin(formRef),
  1000,
  true
);

useEventListener(document, "keydown", ({ code }) => {
  if (
    ["Enter", "NumpadEnter"].includes(code) &&
    !disabled.value &&
    !loading.value
  )
    immediateDebounce(ruleFormRef.value);
});
</script>

<template>
  <div class="select-none">
    <img :src="bg" class="wave" />
    <div class="flex-c absolute right-5 top-3">
      <!-- 主题 -->
      <el-switch
        v-model="dataTheme"
        inline-prompt
        :active-icon="dayIcon"
        :inactive-icon="darkIcon"
        @change="dataThemeChange"
      />
    </div>
    <div class="login-container">
      <div class="img">
        <component :is="toRaw(illustration)" />
      </div>
      <div class="login-box">
        <div class="login-form">
          <avatar class="avatar" />
          <Motion>
            <h2 class="outline-hidden">{{ title }}</h2>
          </Motion>

          <el-form
            ref="ruleFormRef"
            :model="ruleForm"
            :rules="loginRules"
            size="large"
          >
            <Motion :delay="100">
              <el-form-item
                :rules="[
                  {
                    required: true,
                    message: '请输入账号',
                    trigger: 'blur'
                  }
                ]"
                prop="username"
              >
                <el-input
                  v-model="ruleForm.username"
                  clearable
                  placeholder="账号"
                  :prefix-icon="useRenderIcon(User)"
                />
              </el-form-item>
            </Motion>

            <Motion :delay="150">
              <el-form-item prop="password">
                <el-input
                  v-model="ruleForm.password"
                  clearable
                  show-password
                  placeholder="密码"
                  :prefix-icon="useRenderIcon(Lock)"
                />
              </el-form-item>
            </Motion>

            <Motion :delay="250">
              <el-button
                class="w-full mt-4!"
                size="default"
                type="primary"
                :loading="loading"
                :disabled="disabled"
                @click="onLogin(ruleFormRef)"
              >
                登录
              </el-button>
            </Motion>
          </el-form>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
@import url("@/style/login.css");
</style>

<style lang="scss" scoped>
:deep(.el-input-group__append, .el-input-group__prepend) {
  padding: 0;
}
</style>

```

### apps/web/src/views/login-template/utils/rule.ts
```
import { reactive } from "vue";
import type { FormRules } from "element-plus";

/** 密码正则（密码格式应为8-18位数字、字母、符号的任意两种组合） */
export const REGEXP_PWD =
  /^(?![0-9]+$)(?![a-z]+$)(?![A-Z]+$)(?!([^(0-9a-zA-Z)]|[()])+$)(?!^.*[\u4E00-\u9FA5].*$)([^(0-9a-zA-Z)]|[()]|[a-z]|[A-Z]|[0-9]){8,18}$/;

/** 登录校验 */
const loginRules = reactive<FormRules>({
  password: [
    {
      validator: (rule, value, callback) => {
        if (value === "") {
          callback(new Error("请输入密码"));
        } else if (!REGEXP_PWD.test(value)) {
          callback(
            new Error("密码格式应为8-18位数字、字母、符号的任意两种组合")
          );
        } else {
          callback();
        }
      },
      trigger: "blur"
    }
  ]
});

export { loginRules };

```

### apps/web/src/views/login-template/utils/static.ts
```
import bg from "@/assets/login/bg.png";
import avatar from "@/assets/login/avatar.svg?component";
import illustration from "@/assets/login/illustration.svg?component";

export { bg, avatar, illustration };

```

## 你上一轮写入、当前工作树中的文件（在此基础上修改，输出时仍给整文件）
### apps/web/src/api/routes.ts
```
export type AsyncRoutesResult = {
  success: boolean;
  data: Array<unknown>;
};

/** 静态路由已由模板自动扫描接入，后端动态路由接口不再使用。 */
export const getAsyncRoutes = (): Promise<AsyncRoutesResult> => {
  return Promise.resolve({ success: true, data: [] });
};

```

### apps/web/src/api/user.ts
```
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

```

### apps/web/src/main.ts
```
import App from "./App.vue";
import router from "./router";
import { setupStore } from "@/store";
import { getPlatformConfig } from "./config";
import { MotionPlugin } from "@vueuse/motion";
import { createApp, type Directive } from "vue";
import { useElementPlus } from "@/plugins/elementPlus";
import { injectResponsiveStorage } from "@/utils/responsive";
import { storageLocal } from "@pureadmin/utils";
import { removeToken, userKey } from "@/utils/auth";
import { useSessionStore } from "@/stores/session";

import Table from "@pureadmin/table";

// 引入模板重置与公共样式
import "./style/reset.scss";
import "./style/index.scss";
import "./style/tailwind.css";
import "element-plus/dist/index.css";
// 导入字体图标
import "./assets/iconfont/iconfont.js";
import "./assets/iconfont/iconfont.css";
import "tippy.js/dist/tippy.css";
import "tippy.js/themes/light.css";

// 旧业务页面依赖的令牌与工具类，放在模板样式之后避免旧页面变量失效。
// element-theme.css 不再引入，ElementPlus 保持按需注册。
import "./styles/tokens.css";
import "./styles/themes.css";
import "./styles/legacy-base.css";

const app = createApp(App);

// 自定义指令
import * as directives from "@/directives";
Object.keys(directives).forEach(key => {
  app.directive(key, (directives as { [key: string]: Directive })[key]);
});

// 全局注册@iconify/vue图标库
import {
  IconifyIconOffline,
  IconifyIconOnline,
  FontIcon
} from "./components/ReIcon";
app.component("IconifyIconOffline", IconifyIconOffline);
app.component("IconifyIconOnline", IconifyIconOnline);
app.component("FontIcon", FontIcon);

// 全局注册按钮级别权限组件
import { Auth } from "@/components/ReAuth";
import { Perms } from "@/components/RePerms";
app.component("Auth", Auth);
app.component("Perms", Perms);

// 全局注册vue-tippy
import VueTippy from "vue-tippy";
app.use(VueTippy);

getPlatformConfig(app).then(async config => {
  setupStore(app);
  app.use(router);
  await router.isReady();

  // 刷新页面时，模板守卫先根据 localStorage 放行；这里恢复内存 session。
  if (storageLocal().getItem(userKey)) {
    const sessionStore = useSessionStore();
    if (!sessionStore.user) {
      try {
        await sessionStore.fetchMe();
      } catch {
        removeToken();
        await router.replace("/login");
      }
    }
  }

  injectResponsiveStorage(app, config);
  app.use(MotionPlugin).use(useElementPlus).use(Table);
  app.mount("#app");
});

```

### apps/web/src/router/modules/rdw.spec.ts
```
import { describe, expect, it } from "vitest";
import rdw from "./rdw";

type RouteMetaLike = {
  title?: unknown;
  roles?: unknown;
  showLink?: unknown;
};

type RouteNode = {
  path: string;
  name?: string;
  meta?: RouteMetaLike;
  children?: RouteNode[];
};

const root = rdw as unknown as RouteNode;

function flatten(nodes: RouteNode[]): RouteNode[] {
  return nodes.flatMap(node => [
    node,
    ...(node.children ? flatten(node.children) : [])
  ]);
}

function leafRoutes(node: RouteNode): RouteNode[] {
  const nodes = flatten(node.children ?? []);
  return nodes.filter(item => !item.children || item.children.length === 0);
}

function visibleLeafRoutes(node: RouteNode): RouteNode[] {
  return leafRoutes(node).filter(item => item.meta?.showLink !== false);
}

describe("rdw 路由模块", () => {
  it("包含旧路由表中 AppShell 之下的全部页面", () => {
    const actual = leafRoutes(root)
      .filter(item => typeof item.name === "string")
      .map(item => ({ path: item.path, name: item.name as string }));

    const expected = [
      { path: "/dashboard", name: "dashboard" },
      { path: "/my-work", name: "my-work" },
      { path: "/team-plan", name: "team-plan" },
      { path: "/tasks/new", name: "task-new" },
      { path: "/tasks/:id", name: "task-detail" },
      { path: "/acceptance", name: "acceptance" },
      { path: "/settlement", name: "settlement" },
      { path: "/my-points", name: "my-points" },
      { path: "/notifications", name: "notifications" },
      { path: "/suggestions", name: "suggestions" },
      { path: "/support", name: "support" },
      { path: "/support/new", name: "support-new" },
      { path: "/support/:id", name: "support-detail" },
      { path: "/content-demand", name: "content-demand" },
      { path: "/profile", name: "profile" },
      { path: "/settings/users", name: "settings-users" },
      { path: "/settings/org-units", name: "settings-org-units" },
      { path: "/settings/roles", name: "settings-roles" },
      { path: "/settings/work-types", name: "settings-work-types" },
      { path: "/settings/params", name: "settings-params" },
      { path: "/settings/calendar", name: "settings-calendar" },
      { path: "/settings/init", name: "settings-init" },
      { path: "/settings/ai", name: "settings-ai" }
    ];

    for (const item of expected) {
      expect(actual).toContainEqual(item);
    }
  });

  it("每个页面的 meta.roles 与旧 permission 一致", () => {
    const routes = leafRoutes(root);
    const rolesByName = new Map<string, string[]>([
      ["dashboard", ["workbench.view"]],
      ["my-work", ["mywork.view"]],
      ["team-plan", ["team_plan.view"]],
      ["task-new", ["task.create"]],
      ["task-detail", ["mywork.view"]],
      ["acceptance", ["acceptance.review"]],
      ["settlement", ["settlement.view"]],
      ["my-points", ["points.view"]],
      ["notifications", ["notification.view"]],
      ["suggestions", ["suggestions.view"]],
      ["support", ["support.view"]],
      ["support-new", ["support.create"]],
      ["support-detail", ["support.view"]],
      ["content-demand", ["content.request.view"]],
      ["settings-users", ["user.manage"]],
      ["settings-org-units", ["user.manage"]],
      ["settings-roles", ["role.manage"]],
      ["settings-work-types", ["config.admin"]],
      ["settings-params", ["config.admin"]],
      ["settings-calendar", ["config.admin"]],
      ["settings-init", ["config.admin"]],
      ["settings-ai", ["settings.ai"]]
    ]);

    for (const route of routes) {
      if (!route.name) continue;

      if (route.name === "profile") {
        expect(route.meta?.roles).toBeUndefined();
        continue;
      }

      const roles = Array.isArray(route.meta?.roles)
        ? (route.meta.roles as string[])
        : [];
      expect(roles).toEqual(rolesByName.get(route.name));
    }
  });

  it("详情页和新建页 showLink 为 false", () => {
    const routes = leafRoutes(root);
    const byName = new Map(
      routes.filter(item => item.name).map(item => [item.name as string, item])
    );

    expect(byName.get("task-detail")?.meta?.showLink).toBe(false);
    expect(byName.get("support-new")?.meta?.showLink).toBe(false);
    expect(byName.get("support-detail")?.meta?.showLink).toBe(false);
  });

  it("菜单分组与旧 menu.ts 一致", () => {
    const children = root.children ?? [];
    const groupNodes = children.filter(item => Array.isArray(item.children));

    expect(
      groupNodes.map(item => String(item.meta?.title ?? ""))
    ).toEqual(["工作", "审批与结算", "协作", "设置"]);

    const groups = groupNodes.map(item => ({
      title: String(item.meta?.title ?? ""),
      visibleChildren: (item.children ?? [])
        .filter(child => child.meta?.showLink !== false)
        .map(child => String(child.meta?.title ?? ""))
    }));

    expect(groups).toContainEqual({
      title: "工作",
      visibleChildren: ["工作台", "我的计划与任务", "团队计划", "新建任务"]
    });
    expect(groups).toContainEqual({
      title: "审批与结算",
      visibleChildren: ["验收中心", "结算中心", "我的积分与结算"]
    });
    expect(groups).toContainEqual({
      title: "协作",
      visibleChildren: ["支持中心", "内容需求", "工作建议", "消息中心"]
    });
    expect(groups).toContainEqual({
      title: "设置",
      visibleChildren: [
        "用户管理",
        "角色与权限",
        "工作类型",
        "规则参数",
        "工作日历",
        "初始化",
        "AI 设置"
      ]
    });
  });

  it("菜单项不比旧 menu.ts 多", () => {
    expect(visibleLeafRoutes(root)).toHaveLength(18);
  });
});

```

### apps/web/src/router/modules/rdw.ts
```
import type { RouteRecordRaw } from "vue-router";

const Layout = () => import("@/layout/index.vue");

const rdwRoutes: RouteRecordRaw = {
  path: "/",
  name: "Rdw",
  component: Layout,
  redirect: "/dashboard",
  meta: {
    icon: "ri/dashboard-line",
    title: "研发工作台",
    rank: 0
  },
  children: [
    {
      path: "/work",
      name: "Work",
      redirect: "/dashboard",
      meta: {
        icon: "ri/dashboard-line",
        title: "工作",
        rank: 1
      },
      children: [
        {
          path: "/dashboard",
          name: "dashboard",
          component: () => import("@/views/DashboardView.vue"),
          meta: {
            title: "工作台",
            roles: ["workbench.view"]
          }
        },
        {
          path: "/my-work",
          name: "my-work",
          component: () => import("@/views/MyWorkView.vue"),
          meta: {
            title: "我的计划与任务",
            roles: ["mywork.view"]
          }
        },
        {
          path: "/team-plan",
          name: "team-plan",
          component: () => import("@/views/TeamPlanView.vue"),
          meta: {
            title: "团队计划",
            roles: ["team_plan.view"]
          }
        },
        {
          path: "/tasks/new",
          name: "task-new",
          component: () => import("@/views/NewTaskView.vue"),
          meta: {
            title: "新建任务",
            roles: ["task.create"]
          }
        }
      ]
    },
    {
      path: "/approval",
      name: "Approval",
      redirect: "/acceptance",
      meta: {
        icon: "ri/check-double-line",
        title: "审批与结算",
        rank: 2
      },
      children: [
        {
          path: "/acceptance",
          name: "acceptance",
          component: () => import("@/views/AcceptanceView.vue"),
          meta: {
            title: "验收中心",
            roles: ["acceptance.review"]
          }
        },
        {
          path: "/settlement",
          name: "settlement",
          component: () => import("@/views/SettlementView.vue"),
          meta: {
            title: "结算中心",
            roles: ["settlement.view"]
          }
        },
        {
          path: "/my-points",
          name: "my-points",
          component: () => import("@/views/MyPointsView.vue"),
          meta: {
            title: "我的积分与结算",
            roles: ["points.view"]
          }
        }
      ]
    },
    {
      path: "/collaboration",
      name: "Collaboration",
      redirect: "/support",
      meta: {
        icon: "ri/team-line",
        title: "协作",
        rank: 3
      },
      children: [
        {
          path: "/support",
          name: "support",
          component: () => import("@/views/support/SupportListView.vue"),
          meta: {
            title: "支持中心",
            roles: ["support.view"]
          }
        },
        {
          path: "/content-demand",
          name: "content-demand",
          component: () => import("@/views/ContentDemandView.vue"),
          meta: {
            title: "内容需求",
            roles: ["content.request.view"]
          }
        },
        {
          path: "/suggestions",
          name: "suggestions",
          component: () => import("@/views/SuggestionsView.vue"),
          meta: {
            title: "工作建议",
            roles: ["suggestions.view"]
          }
        },
        {
          path: "/notifications",
          name: "notifications",
          component: () => import("@/views/NotificationsView.vue"),
          meta: {
            title: "消息中心",
            roles: ["notification.view"]
          }
        }
      ]
    },
    {
      path: "/settings",
      name: "Settings",
      redirect: "/settings/users",
      meta: {
        icon: "ri/settings-3-line",
        title: "设置",
        rank: 4
      },
      children: [
        {
          path: "/settings/users",
          name: "settings-users",
          component: () => import("@/views/settings/UsersView.vue"),
          meta: {
            title: "用户管理",
            roles: ["user.manage"]
          }
        },
        {
          path: "/settings/roles",
          name: "settings-roles",
          component: () => import("@/views/settings/RolesView.vue"),
          meta: {
            title: "角色与权限",
            roles: ["role.manage"]
          }
        },
        {
          path: "/settings/org-units",
          name: "settings-org-units",
          component: () => import("@/views/settings/OrgUnitsView.vue"),
          meta: {
            title: "组织管理",
            roles: ["user.manage"],
            showLink: false
          }
        },
        {
          path: "/settings/work-types",
          name: "settings-work-types",
          component: () => import("@/views/settings/WorkTypesView.vue"),
          meta: {
            title: "工作类型",
            roles: ["config.admin"]
          }
        },
        {
          path: "/settings/params",
          name: "settings-params",
          component: () => import("@/views/settings/ParamsView.vue"),
          meta: {
            title: "规则参数",
            roles: ["config.admin"]
          }
        },
        {
          path: "/settings/calendar",
          name: "settings-calendar",
          component: () => import("@/views/settings/CalendarView.vue"),
          meta: {
            title: "工作日历",
            roles: ["config.admin"]
          }
        },
        {
          path: "/settings/init",
          name: "settings-init",
          component: () => import("@/views/settings/InitView.vue"),
          meta: {
            title: "初始化",
            roles: ["config.admin"]
          }
        },
        {
          path: "/settings/ai",
          name: "settings-ai",
          component: () => import("@/views/settings/AiSettingsView.vue"),
          meta: {
            title: "AI 设置",
            roles: ["settings.ai"]
          }
        }
      ]
    },
    {
      path: "/tasks/:id",
      name: "task-detail",
      component: () => import("@/views/TaskDetailView.vue"),
      meta: {
        title: "任务详情",
        roles: ["mywork.view"],
        showLink: false
      }
    },
    {
      path: "/support/new",
      name: "support-new",
      component: () => import("@/views/support/SupportNewView.vue"),
      meta: {
        title: "新建支持单",
        roles: ["support.create"],
        showLink: false
      }
    },
    {
      path: "/support/:id",
      name: "support-detail",
      component: () => import("@/views/support/SupportDetailView.vue"),
      meta: {
        title: "支持单详情",
        roles: ["support.view"],
        showLink: false
      }
    },
    {
      path: "/profile",
      name: "profile",
      component: () => import("@/views/ProfileView.vue"),
      meta: {
        title: "个人中心",
        showLink: false
      }
    }
  ]
};

export default rdwRoutes;

```

### apps/web/src/store/modules/user.spec.ts
```
import { beforeEach, describe, expect, it, vi } from "vitest";
import { setActivePinia } from "pinia";
import { store } from "@/store";
import { router } from "@/router";
import { useUserStore } from "./user";
import { useSessionStore } from "@/stores/session";
import { storageLocal } from "@pureadmin/utils";
import { removeToken, userKey } from "@/utils/auth";

const { sessionLogin, sessionLogout } = vi.hoisted(() => ({
  sessionLogin: vi.fn(),
  sessionLogout: vi.fn()
}));

vi.mock("@/stores/session", () => ({
  useSessionStore: () => ({
    user: {
      id: 1,
      username: "alice",
      displayName: "爱丽丝",
      mustChangePassword: false
    },
    roles: [],
    permissions: ["workbench.view"],
    scopes: {},
    loading: false,
    isLoggedIn: true,
    fetchMe: vi.fn(),
    login: sessionLogin,
    logout: sessionLogout,
    hasPermission: vi.fn()
  })
}));

describe("pure-user store 登录/登出", () => {
  beforeEach(() => {
    setActivePinia(store);
    removeToken();
    useUserStore(store).$reset();
    sessionLogin.mockReset();
    sessionLogout.mockReset();
    sessionLogin.mockResolvedValue(undefined);
    sessionLogout.mockResolvedValue(undefined);
  });

  it("loginByUsername 调用 session store 的 login 并写入模板登录态", async () => {
    const result = await useUserStore(store).loginByUsername({
      username: "alice",
      password: "secret",
      remember: true
    });

    expect(sessionLogin).toHaveBeenCalledWith({
      username: "alice",
      password: "secret",
      remember: true
    });
    expect(result.success).toBe(true);
    expect(result.data.accessToken).toBe("session-cookie");
    expect(result.data.roles).toEqual(["workbench.view"]);

    const stored = storageLocal().getItem<{
      roles?: string[];
      permissions?: string[];
      username?: string;
    }>(userKey);
    expect(stored?.roles).toEqual(["workbench.view"]);
    expect(stored?.permissions).toEqual(["workbench.view"]);
    expect(stored?.username).toBe("alice");
  });

  it("logOut 先调 session store 的 logout 再清理模板登录态", async () => {
    await useUserStore(store).logOut();

    expect(sessionLogout).toHaveBeenCalledTimes(1);
    expect(storageLocal().getItem(userKey)).toBeUndefined();
    expect(router.currentRoute.value.path).toBe("/login");
  });

  it("handRefreshToken 不发请求直接返回成功", async () => {
    const result = await useUserStore(store).handRefreshToken({});

    expect(result.success).toBe(true);
    expect(result.data.accessToken).toBe("session-cookie");
    expect(result.data.refreshToken).toBe("session-cookie");
  });
});

```

### apps/web/src/store/modules/user.ts
```
import { defineStore } from "pinia";
import type { LoginPayload } from "@/api/auth";
import {
  type userType,
  store,
  router,
  resetRouter,
  routerArrays,
  storageLocal
} from "../utils";
import { type UserResult, type RefreshTokenResult } from "@/api/user";
import { useMultiTagsStoreHook } from "./multiTags";
import { type DataInfo, setToken, removeToken, userKey } from "@/utils/auth";
import { useSessionStore } from "@/stores/session";

const SESSION_TOKEN = "session-cookie";
const SESSION_EXPIRES_MS = 7 * 24 * 60 * 60 * 1000;

function sessionExpires(): Date {
  return new Date(Date.now() + SESSION_EXPIRES_MS);
}

export const useUserStore = defineStore("pure-user", {
  state: (): userType => ({
    // 头像
    avatar: storageLocal().getItem<DataInfo<number>>(userKey)?.avatar ?? "",
    // 用户名
    username: storageLocal().getItem<DataInfo<number>>(userKey)?.username ?? "",
    // 昵称
    nickname: storageLocal().getItem<DataInfo<number>>(userKey)?.nickname ?? "",
    // 页面级别权限
    roles: storageLocal().getItem<DataInfo<number>>(userKey)?.roles ?? [],
    // 按钮级别权限
    permissions:
      storageLocal().getItem<DataInfo<number>>(userKey)?.permissions ?? [],
    // 是否勾选了登录页的免登录
    isRemembered: false,
    // 登录页的免登录存储几天，默认7天
    loginDay: 7
  }),
  actions: {
    /** 存储头像 */
    SET_AVATAR(avatar: string) {
      this.avatar = avatar;
    },
    /** 存储用户名 */
    SET_USERNAME(username: string) {
      this.username = username;
    },
    /** 存储昵称 */
    SET_NICKNAME(nickname: string) {
      this.nickname = nickname;
    },
    /** 存储角色 */
    SET_ROLES(roles: Array<string>) {
      this.roles = roles;
    },
    /** 存储按钮级别权限 */
    SET_PERMS(permissions: Array<string>) {
      this.permissions = permissions;
    },
    /** 存储是否勾选了登录页的免登录 */
    SET_ISREMEMBERED(bool: boolean) {
      this.isRemembered = bool;
    },
    /** 设置登录页的免登录存储几天 */
    SET_LOGINDAY(value: number) {
      this.loginDay = Number(value);
    },
    /** 登入 */
    async loginByUsername(data: LoginPayload): Promise<UserResult> {
      const sessionStore = useSessionStore();
      await sessionStore.login(data);

      const user = sessionStore.user;
      if (!user) {
        throw new Error("登录后未获取到用户信息");
      }

      const roles = [...sessionStore.permissions];
      const expires = sessionExpires();

      setToken({
        accessToken: SESSION_TOKEN,
        refreshToken: SESSION_TOKEN,
        expires,
        avatar: "",
        username: user.username,
        nickname: user.displayName,
        roles,
        permissions: roles
      });

      return {
        success: true,
        data: {
          avatar: "",
          username: user.username,
          nickname: user.displayName,
          roles,
          permissions: roles,
          accessToken: SESSION_TOKEN,
          refreshToken: SESSION_TOKEN,
          expires
        }
      };
    },
    /** 登出（同时清服务端会话与模板登录态） */
    async logOut(): Promise<void> {
      await useSessionStore().logout();

      this.avatar = "";
      this.username = "";
      this.nickname = "";
      this.roles = [];
      this.permissions = [];
      removeToken();
      useMultiTagsStoreHook().handleTags("equal", [...routerArrays]);
      resetRouter();
      await router.push("/login");
    },
    /** 刷新`token`：真实会话由 HttpOnly Cookie 维持，这里返回占位成功结果 */
    async handRefreshToken(_data?: unknown): Promise<RefreshTokenResult> {
      return {
        success: true,
        data: {
          accessToken: SESSION_TOKEN,
          refreshToken: SESSION_TOKEN,
          expires: sessionExpires()
        }
      };
    }
  }
});

export function useUserStoreHook() {
  return useUserStore(store);
}

```

### apps/web/src/styles/legacy-base.css
```
/* legacy-base.css —— 从旧 base.css 剥离出的不冲突工具类。
   全局标签选择器不在此引入，避免覆盖 pure-admin-thin 的 reset 与 Element Plus 样式。 */

.skip {
  position: absolute;
  left: -9999px;
  top: 8px;
  z-index: 200;
  background: var(--surface);
  border: 1px solid var(--border);
  padding: 8px 12px;
  border-radius: 8px;
}

.skip:focus {
  left: 8px;
}

.hidden {
  display: none !important;
}

.sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}

.ic {
  width: 18px;
  height: 18px;
  stroke: currentColor;
  fill: none;
  stroke-width: 1.6;
  stroke-linecap: round;
  stroke-linejoin: round;
  flex: none;
}

.ic-sm {
  width: 15px;
  height: 15px;
}

.ic-lg {
  width: 22px;
  height: 22px;
}

.tnum {
  font-variant-numeric: tabular-nums;
}

.mono {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.02em;
}

.serif {
  font-family: var(--font-serif);
  font-variant-numeric: tabular-nums;
}

.eyebrow {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 11px;
  letter-spacing: 0.075em;
  color: var(--muted);
  font-weight: 500;
}

.eyebrow .dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--accent);
  box-shadow: 0 0 0 3px var(--accent-soft);
}

.page-sub {
  margin-top: 6px;
  color: var(--muted);
  font-size: 13px;
  line-height: 1.65;
}

```

### apps/web/src/views/LoginView.spec.ts
```
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import type { Router } from 'vue-router';
import ElementPlus from 'element-plus';
import { ApiError } from '../api/client';
import * as authApi from '../api/auth';
import { router } from '../router';
import { useSessionStore } from '../stores/session';
import { store } from '@/store';
import { useUserStoreHook } from '@/store/modules/user';
import { storageLocal } from '@pureadmin/utils';
import { userKey, removeToken } from '@/utils/auth';
import LoginView from './LoginView.vue';

const { mockInitRouter, mockGetTopMenu } = vi.hoisted(() => ({
  mockInitRouter: vi.fn(() => Promise.resolve(undefined)),
  mockGetTopMenu: vi.fn(() => ({ path: '/dashboard' }))
}));

vi.mock('../api/auth', () => ({
  login: vi.fn(),
  logout: vi.fn(),
  getMe: vi.fn(),
}));

vi.mock('@/router/utils', async importOriginal => {
  const actual =
    await importOriginal<typeof import('@/router/utils')>();
  return {
    ...actual,
    initRouter: mockInitRouter,
    getTopMenu: mockGetTopMenu
  };
});

const loginUser = {
  id: 1,
  username: 'alice',
  displayName: '爱丽丝',
  mustChangePassword: false,
};

let pinia: ReturnType<typeof createPinia>;

async function waitForPath(targetRouter: Router, path: string): Promise<void> {
  const deadline = Date.now() + 5000;

  while (Date.now() < deadline) {
    if (targetRouter.currentRoute.value.path === path) {
      return;
    }
    await flushPromises();
    await new Promise(resolve => setTimeout(resolve, 20));
  }

  await targetRouter.isReady();
  expect(targetRouter.currentRoute.value.path).toBe(path);
}

function mountLoginView() {
  return mount(LoginView, {
    global: { plugins: [pinia, router, ElementPlus] }
  });
}

async function submitLogin(
  wrapper: ReturnType<typeof mountLoginView>,
  username: string,
  password: string,
  remember: boolean,
): Promise<void> {
  await wrapper
    .get('div[data-testid="username"] input')
    .setValue(username);
  await wrapper
    .get('div[data-testid="password"] input')
    .setValue(password);
  if (remember) {
    await wrapper
      .get('label[data-testid="remember"] input[type="checkbox"]')
      .setValue(true);
  }
  await wrapper.get('button[data-testid="submit"]').trigger('click');
  await flushPromises();
}

beforeEach(async () => {
  vi.resetAllMocks();
  pinia = store;
  setActivePinia(pinia);

  useSessionStore().$reset();
  useUserStoreHook().$reset();
  removeToken();

  if (router.currentRoute.value.path !== '/login') {
    await router.replace('/login');
  }
  await router.isReady();
});

describe('wecom disabled', () => {
  it('扫码区灰显标注未启用且不可点击', () => {
    const wrapper = mountLoginView();
    const wecom = wrapper.find('.login-view__wecom');

    expect(wecom.exists()).toBe(true);
    expect(wecom.text()).toContain('未启用');
    expect(wecom.attributes('aria-disabled')).toBe('true');
    expect(wecom.attributes('style')).toContain('pointer-events: none');
  });
});

describe('login errors', () => {
  it('AUTH_INVALID_CREDENTIALS 显示账号或密码错误且不泄露账号是否存在', async () => {
    vi.mocked(authApi.login).mockRejectedValue(
      new ApiError({
        code: 'AUTH_INVALID_CREDENTIALS',
        message: '账号或密码错误',
        status: 401,
      }),
    );

    const wrapper = mountLoginView();
    await submitLogin(wrapper, 'alice', 'wrong', false);
    await flushPromises();

    expect(wrapper.text()).toContain('账号或密码错误');
    expect(wrapper.text()).not.toContain('账号不存在');
    expect(vi.mocked(authApi.login)).toHaveBeenCalledWith({
      username: 'alice',
      password: 'wrong',
      remember: false,
    });
  });

  it('AUTH_LOCKED 显示剩余分钟数', async () => {
    vi.mocked(authApi.login).mockRejectedValue(
      new ApiError({
        code: 'AUTH_LOCKED',
        message: '账号已锁定，请稍后再试',
        status: 401,
        details: { minutes: 15 },
      }),
    );

    const wrapper = mountLoginView();
    await submitLogin(wrapper, 'alice', 'wrong', false);
    await flushPromises();

    expect(wrapper.text()).toContain('账号已锁定，请 15 分钟后再试');
    expect(wrapper.text()).not.toContain('账号不存在');
  });
});

describe('remember', () => {
  it('勾选保持登录后提交参数包含 remember: true', async () => {
    vi.mocked(authApi.login).mockResolvedValue({ user: loginUser });
    vi.mocked(authApi.getMe).mockResolvedValue({
      user: loginUser,
      roles: ['engineer'],
      permissions: ['workbench.view'],
      scopes: { task: 'self' },
    });

    const wrapper = mountLoginView();
    await submitLogin(wrapper, 'alice', 'secret', true);
    await waitForPath(router, '/dashboard');

    expect(vi.mocked(authApi.login)).toHaveBeenCalledWith({
      username: 'alice',
      password: 'secret',
      remember: true,
    });
  });

  it('不勾选保持登录时提交参数为 remember: false', async () => {
    vi.mocked(authApi.login).mockResolvedValue({ user: loginUser });
    vi.mocked(authApi.getMe).mockResolvedValue({
      user: loginUser,
      roles: ['engineer'],
      permissions: ['workbench.view'],
      scopes: { task: 'self' },
    });

    const wrapper = mountLoginView();
    await submitLogin(wrapper, 'alice', 'secret', false);
    await waitForPath(router, '/dashboard');

    expect(vi.mocked(authApi.login)).toHaveBeenCalledWith({
      username: 'alice',
      password: 'secret',
      remember: false,
    });
  });
});

describe('no prefilled', () => {
  it('用户名密码初始为空且页面不含快速进入或演示视角入口', () => {
    const wrapper = mountLoginView();

    const usernameInput = wrapper.get(
      'div[data-testid="username"] input',
    ).element as HTMLInputElement;
    const passwordInput = wrapper.get(
      'div[data-testid="password"] input',
    ).element as HTMLInputElement;

    expect(usernameInput.value).toBe('');
    expect(passwordInput.value).toBe('');

    const html = wrapper.html();
    expect(html).not.toContain(['快速', '进入'].join(''));
    expect(html).not.toContain(['演示', '视角'].join(''));
  });
});

describe('login success', () => {
  it('登录成功后写入模板登录态并跳转首页', async () => {
    vi.mocked(authApi.login).mockResolvedValue({ user: loginUser });
    vi.mocked(authApi.getMe).mockResolvedValue({
      user: loginUser,
      roles: ['engineer'],
      permissions: ['workbench.view'],
      scopes: { task: 'self' },
    });

    const wrapper = mountLoginView();
    await submitLogin(wrapper, 'alice', 'secret', false);
    await waitForPath(router, '/dashboard');

    const stored = storageLocal().getItem<{
      roles?: string[];
      permissions?: string[];
      username?: string;
    }>(userKey);

    expect(stored?.roles).toEqual(['workbench.view']);
    expect(stored?.permissions).toEqual(['workbench.view']);
    expect(stored?.username).toBe('alice');
  });
});

```

### apps/web/src/views/LoginView.vue
```
<script setup lang="ts">
import { reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { ElButton, ElCheckbox, ElForm, ElFormItem, ElInput, ElMessage } from 'element-plus';
import type { FormInstance, FormRules } from 'element-plus';
import { ApiError } from '../api/client';
import { useSessionStore } from '../stores/session';
import { useUserStoreHook } from '../store/modules/user';
import { getTopMenu, initRouter } from '../router/utils';
import { setToken } from '../utils/auth';

defineOptions({
  name: 'LoginView',
});

const router = useRouter();
const sessionStore = useSessionStore();

const ruleFormRef = ref<FormInstance>();
const submitting = ref(false);
const errorMessage = ref('');

const loginForm = reactive({
  username: '',
  password: '',
  remember: false,
});

const loginRules: FormRules = {
  username: [{ required: true, message: '请输入账号', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }],
};

function toLoginError(error: unknown): string {
  if (error instanceof ApiError) {
    switch (error.code) {
      case 'AUTH_INVALID_CREDENTIALS':
        return '账号或密码错误';
      case 'AUTH_LOCKED': {
        const minutes =
          typeof error.details?.minutes === 'number'
            ? error.details.minutes
            : undefined;
        return minutes === undefined
          ? '账号已锁定，请稍后再试'
          : `账号已锁定，请 ${minutes} 分钟后再试`;
      }
      case 'AUTH_MUST_CHANGE_PASSWORD':
        return '首次登录需修改密码';
      default:
        return error.message;
    }
  }

  if (error instanceof Error) {
    return error.message;
  }

  return '登录失败，请稍后重试';
}

function writeTemplateSession(): void {
  const user = sessionStore.user;
  if (!user) {
    throw new Error('登录后未获取到用户信息');
  }

  const permissions = [...sessionStore.permissions];

  setToken({
    accessToken: 'session-cookie',
    refreshToken: 'session-cookie',
    expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    avatar: '',
    username: user.username,
    nickname: user.displayName,
    roles: permissions,
    permissions,
  });
}

async function handleSubmit(): Promise<void> {
  errorMessage.value = '';

  if (!ruleFormRef.value) {
    return;
  }

  const valid = await ruleFormRef.value.validate().catch(() => false);
  if (!valid) {
    return;
  }

  const username = loginForm.username.trim();
  if (username === '' || loginForm.password === '') {
    errorMessage.value = '请输入用户名和密码';
    return;
  }

  submitting.value = true;
  try {
    useUserStoreHook().SET_ISREMEMBERED(loginForm.remember);
    await sessionStore.login({
      username,
      password: loginForm.password,
      remember: loginForm.remember,
    });
    writeTemplateSession();
    await initRouter();
    const topMenu = getTopMenu(true);
    await router.push(topMenu?.path ?? '/dashboard');
    ElMessage.success('登录成功');
  } catch (error) {
    errorMessage.value = toLoginError(error);
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <main class="login-view">
    <section class="login-view__brand" aria-label="品牌区">
      <div class="login-view__brand-mark" aria-hidden="true"></div>
      <h1>研发工作台</h1>
      <p>月度工作与积分管理</p>
    </section>

    <section class="login-view__panel" aria-label="登录">
      <div class="login-view__form-wrap">
        <h2>登录</h2>

        <el-form
          ref="ruleFormRef"
          :model="loginForm"
          :rules="loginRules"
          size="large"
          class="login-view__form"
        >
          <el-form-item prop="username">
            <el-input
              v-model="loginForm.username"
              data-testid="username"
              name="username"
              autocomplete="username"
              clearable
              placeholder="账号"
            />
          </el-form-item>

          <el-form-item prop="password">
            <el-input
              v-model="loginForm.password"
              data-testid="password"
              name="password"
              type="password"
              show-password
              autocomplete="current-password"
              clearable
              placeholder="密码"
            />
          </el-form-item>

          <el-checkbox
            v-model="loginForm.remember"
            data-testid="remember"
            class="login-view__remember"
          >
            保持登录
          </el-checkbox>

          <p v-if="errorMessage" class="login-view__error" role="alert">
            {{ errorMessage }}
          </p>

          <el-button
            class="login-view__submit"
            data-testid="submit"
            type="primary"
            :loading="submitting"
            :disabled="submitting"
            @click="handleSubmit"
          >
            {{ submitting ? '登录中…' : '登录' }}
          </el-button>
        </el-form>
      </div>

      <div
        class="login-view__wecom"
        aria-disabled="true"
        style="pointer-events: none"
      >
        <div class="login-view__wecom-icon" aria-hidden="true"></div>
        <p>企业微信扫码登录（未启用）</p>
      </div>
    </section>
  </main>
</template>

<style scoped>
.login-view {
  display: grid;
  min-height: 100vh;
  grid-template-columns: minmax(340px, 0.9fr) minmax(420px, 1.1fr);
  background: var(--bg);
  color: var(--fg);
}

.login-view__brand {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 14px;
  padding: 64px;
  background: var(--surface);
  border-right: 1px solid var(--border);
}

.login-view__brand-mark {
  width: 42px;
  height: 42px;
  border-radius: var(--r-lg);
  background: var(--accent);
}

.login-view__brand h1 {
  margin: 0;
  font-family: var(--font-display);
  font-size: 28px;
  font-weight: 600;
  letter-spacing: -0.02em;
}

.login-view__brand p {
  margin: 0;
  color: var(--muted);
  font-size: 13px;
}

.login-view__panel {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 24px;
  padding: 48px;
}

.login-view__form-wrap {
  width: min(420px, 100%);
}

.login-view__form-wrap h2 {
  margin: 0 0 20px;
  font-size: 20px;
  font-weight: 600;
}

.login-view__form {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.login-view__form :deep(.el-form-item) {
  margin-bottom: 0;
}

.login-view__form :deep(.el-input__wrapper) {
  min-height: 38px;
  padding: 0 10px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface);
  box-shadow: none;
}

.login-view__form :deep(.el-input__wrapper.is-focus) {
  border-color: var(--accent);
  box-shadow: 0 0 0 1px var(--accent) inset;
}

.login-view__form :deep(.el-input__inner) {
  height: 36px;
  color: var(--fg);
  font-size: 13px;
}

.login-view__remember {
  align-self: flex-start;
  margin: 4px 0 0;
  color: var(--fg-2);
  font-size: 12px;
}

.login-view__error {
  margin: 0;
  padding: 10px 12px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface-2);
  color: var(--state-danger);
  font-size: 12px;
  line-height: 1.5;
}

.login-view__submit {
  width: 100%;
  min-height: 38px;
  margin-top: 4px;
}

.login-view__wecom {
  width: min(420px, 100%);
  padding: 14px;
  border: 1px dashed var(--border);
  border-radius: var(--r-lg);
  background: var(--surface-2);
  color: var(--muted);
  text-align: center;
  user-select: none;
}

.login-view__wecom-icon {
  width: 28px;
  height: 28px;
  margin: 0 auto 8px;
  border-radius: var(--r-md);
  background: var(--surface);
  border: 1px solid var(--border);
}

.login-view__wecom p {
  margin: 0;
  font-size: 12px;
}
</style>

```

## 上一轮审核意见与检查报错（必须全部解决）
- [P0] apps/web/src/main.ts：刷新页面恢复会话逻辑依赖 localStorage 中的 userKey，而非服务端会话。若 localStorage 被清除或过期，会话无法恢复，不符合 D3 要求。 → 改为在应用启动时调用 sessionStore.fetchMe() 恢复会话，若失败则跳转登录页。
- [P0] apps/web/src/views/LoginView.vue：登录成功后直接调用 setToken 写入模板登录态，与 user.ts 的 loginByUsername 重复写入，且未通过 user store 统一管理登录态。 → 移除 LoginView.vue 中的 writeTemplateSession 和 setToken 调用，改为调用 useUserStoreHook().loginByUsername() 完成登录和登录态写入。
- [P0] apps/web/src/store/modules/user.ts：logOut 方法中调用 sessionStore.logout() 后未清理模板登录态（removeToken 已调用，但未重置 user store 状态），且未处理 sessionStore.logout() 失败的情况。 → 在 logOut 中调用 removeToken 后，重置 user store 状态（avatar、username、nickname、roles、permissions），并确保 sessionStore.logout() 失败时也能清理本地登录态。
- [P0] apps/web/src/api/routes.ts：getAsyncRoutes 返回空数组，导致模板无法获取动态路由，可能影响路由注册和菜单渲染。 → 根据实际需求实现 getAsyncRoutes，或移除该函数并调整模板路由加载逻辑。
- [P0] apps/web/src/views/LoginView.spec.ts：测试中 mock 了 @/router/utils 的 initRouter 和 getTopMenu，但未 mock @/store/modules/user 的 useUserStoreHook，导致测试可能失败。 → 在测试中 mock useUserStoreHook 或使用真实的 user store。
- [P1] apps/web/src/main.ts：导入 storageLocal、removeToken、userKey 等模板工具，但未处理模板登录态与 session store 的同步，可能导致登录态不一致。 → 统一登录态管理，避免在 main.ts 中直接操作 localStorage。
- [P1] apps/web/src/views/LoginView.vue：使用 Element Plus 组件替换原生表单，但未处理表单验证失败时的错误提示，且未保留原有 data-testid 属性。 → 确保表单验证失败时显示错误提示，并保留 data-testid 属性以兼容现有测试。
- [P1] apps/web/src/store/modules/user.ts：loginByUsername 中调用 sessionStore.login() 后，未处理 sessionStore.user 为 null 的情况，且未验证 sessionStore.login() 是否成功。 → 在 sessionStore.login() 后检查 sessionStore.user 是否存在，若不存在则抛出错误。
- [P1] apps/web/src/api/user.ts：删除了 getLogin 和 refreshTokenApi 函数，但模板中可能仍引用这些函数，导致编译错误。 → 检查模板中是否引用这些函数，若引用则保留或替换为新的实现。
- [P1] apps/web/src/router/modules/rdw.ts：路由 meta 中使用 roles 字段，但模板可能使用 auths 字段进行权限过滤，导致权限控制失效。 → 确认模板权限过滤逻辑，统一使用 roles 或 auths 字段。
- [检查失败] lint：
```
【关键报错行】
  53:15  error  Component name "Auth" should always be multi-word   vue/multi-word-component-names
  54:15  error  Component name "Perms" should always be multi-word  vue/multi-word-component-names
   44:31  error  Unexpected any. Specify a different type                               @typescript-eslint/no-explicit-any
   79:56  error  Unexpected any. Specify a different type                               @typescript-eslint/no-explicit-any
  107:72  error  Unexpected any. Specify a different type                               @typescript-eslint/no-explicit-any
  148:5   error  Expected an assignment or function call and instead saw an expression  @typescript-eslint/no-unused-expressions
  24:9   error  Component name "Login" should always be multi-word  vue/multi-word-component-names
  75:26  error  Unexpected any. Specify a different type            @typescript-eslint/no-explicit-any
  5:9  error  Component name "Motion" should always be multi-word  vue/multi-word-component-names
✖ 16 problems (9 errors, 7 warnings)
  0 errors and 1 warning potentially fixable with the `--fix` option.
 ELIFECYCLE  Command failed with exit code 1.
【输出末尾】
   79:56  error  Unexpected any. Specify a different type                               @typescript-eslint/no-explicit-any
  107:72  error  Unexpected any. Specify a different type                               @typescript-eslint/no-explicit-any
  148:5   error  Expected an assignment or function call and instead saw an expression  @typescript-eslint/no-unused-expressions

/workspace/projects/rd-ep/apps/web/src/views/login-template/index.vue
  24:9   error  Component name "Login" should always be multi-word  vue/multi-word-component-names
  75:26  error  Unexpected any. Specify a different type            @typescript-eslint/no-explicit-any

/workspace/projects/rd-ep/apps/web/src/views/login-template/utils/motion.ts
  5:9  error  Component name "Motion" should always be multi-word  vue/multi-word-component-names

✖ 16 problems (9 errors, 7 warnings)
  0 errors and 1 warning potentially fixable with the `--fix` option.

 ELIFECYCLE  Command failed with exit code 1.
```
- [检查失败] typecheck：
```
【关键报错行】
build/utils.ts(9,3): error TS2305: Module '"/workspace/projects/rd-ep/apps/web/package"' has no exported member 'engines'.
src/utils/print.ts(12,3): error TS2578: Unused '@ts-expect-error' directive.
src/utils/print.ts(22,3): error TS2578: Unused '@ts-expect-error' directive.
src/utils/print.ts(25,7): error TS2578: Unused '@ts-expect-error' directive.
src/utils/print.ts(30,5): error TS2578: Unused '@ts-expect-error' directive.
src/utils/print.ts(33,5): error TS2578: Unused '@ts-expect-error' directive.
src/utils/print.ts(36,3): error TS2578: Unused '@ts-expect-error' directive.
src/utils/print.ts(38,5): error TS2578: Unused '@ts-expect-error' directive.
src/utils/print.ts(41,3): error TS2578: Unused '@ts-expect-error' directive.
src/views/ForbiddenView.spec.ts(6,10): error TS2614: Module '"../router"' has no exported member 'createAppRouter'. Did you mean to use 'import createAppRouter from "../router"' instead?
 ERR_PNPM_RECURSIVE_RUN_FIRST_FAIL  @rdw/web@0.0.0 typecheck: `vue-tsc --noEmit -p tsconfig.json`
【输出末尾】
> vue-tsc --noEmit -p tsconfig.json

build/utils.ts(9,3): error TS2305: Module '"/workspace/projects/rd-ep/apps/web/package"' has no exported member 'engines'.
src/utils/print.ts(12,3): error TS2578: Unused '@ts-expect-error' directive.
src/utils/print.ts(22,3): error TS2578: Unused '@ts-expect-error' directive.
src/utils/print.ts(25,7): error TS2578: Unused '@ts-expect-error' directive.
src/utils/print.ts(30,5): error TS2578: Unused '@ts-expect-error' directive.
src/utils/print.ts(33,5): error TS2578: Unused '@ts-expect-error' directive.
src/utils/print.ts(36,3): error TS2578: Unused '@ts-expect-error' directive.
src/utils/print.ts(38,5): error TS2578: Unused '@ts-expect-error' directive.
src/utils/print.ts(41,3): error TS2578: Unused '@ts-expect-error' directive.
src/views/ForbiddenView.spec.ts(6,10): error TS2614: Module '"../router"' has no exported member 'createAppRouter'. Did you mean to use 'import createAppRouter from "../router"' instead?
/workspace/projects/rd-ep/apps/web:
 ERR_PNPM_RECURSIVE_RUN_FIRST_FAIL  @rdw/web@0.0.0 typecheck: `vue-tsc --noEmit -p tsconfig.json`
Exit status 2
```
- [检查失败] test：
```
【关键报错行】
 Test Files  3 failed | 54 passed (57)
 ERR_PNPM_RECURSIVE_RUN_FIRST_FAIL  @rdw/web@0.0.0 test: `vitest run --passWithNoTests`
⎯⎯⎯⎯⎯⎯ Failed Suites 3 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  src/views/ForbiddenView.spec.ts [ src/views/ForbiddenView.spec.ts ]
 FAIL  src/store/modules/user.spec.ts [ src/store/modules/user.spec.ts ]
Error: Failed to resolve import "@/views/login/index.vue" from "src/router/modules/remaining.ts". Does the file exist?
 ❯ TransformPluginContext.error ../../node_modules/.pnpm/vite@7.3.8_@types+node@20.19.43_jiti@2.7.0_lightningcss@1.33.0_sass@1.109.0_tsx@4.23.15_yaml@2.9.1/node_modules/vite/dist/node/chunks/config.js:29247:14
 FAIL  src/views/LoginView.spec.ts [ src/views/LoginView.spec.ts ]
【输出末尾】
  4  |      path: "/login",
  5  |      name: "Login",
  6  |      component: () => import("@/views/login/index.vue"),
     |                              ^
  7  |      meta: {
  8  |        title: "登录",
 ❯ TransformPluginContext._formatLog ../../node_modules/.pnpm/vite@7.3.8_@types+node@20.19.43_jiti@2.7.0_lightningcss@1.33.0_sass@1.109.0_tsx@4.23.15_yaml@2.9.1/node_modules/vite/dist/node/chunks/config.js:29250:43
 ❯ TransformPluginContext.error ../../node_modules/.pnpm/vite@7.3.8_@types+node@20.19.43_jiti@2.7.0_lightningcss@1.33.0_sass@1.109.0_tsx@4.23.15_yaml@2.9.1/node_modules/vite/dist/node/chunks/config.js:29247:14
 ❯ normalizeUrl ../../node_modules/.pnpm/vite@7.3.8_@types+node@20.19.43_jiti@2.7.0_lightningcss@1.33.0_sass@1.109.0_tsx@4.23.15_yaml@2.9.1/node_modules/vite/dist/node/chunks/config.js:27370:18
 ❯ ../../node_modules/.pnpm/vite@7.3.8_@types+node@20.19.43_jiti@2.7.0_lightningcss@1.33.0_sass@1.109.0_tsx@4.23.15_yaml@2.9.1/node_modules/vite/dist/node/chunks/config.js:27428:32
 ❯ TransformPluginContext.transform ../../node_modules/.pnpm/vite@7.3.8_@types+node@20.19.43_jiti@2.7.0_lightningcss@1.33.0_sass@1.109.0_tsx@4.23.15_yaml@2.9.1/node_modules/vite/dist/node/chunks/config.js:27396:4
 ❯ EnvironmentPluginContainer.transform ../../node_modules/.pnpm/vite@7.3.8_@types+node@20.19.43_jiti@2.7.0_lightningcss@1.33.0_sass@1.109.0_tsx@4.23.15_yaml@2.9.1/node_modules/vite/dist/node/chunks/config.js:29048:14
 ❯ loadAndTransform ../../node_modules/.pnpm/vite@7.3.8_@types+node@20.19.43_jiti@2.7.0_lightningcss@1.33.0_sass@1.109.0_tsx@4.23.15_yaml@2.9.1/node_modules/vite/dist/node/chunks/config.js:22914:26

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[2/3]⎯
```
- [检查失败] build：
```
【关键报错行】
 ERR_PNPM_RECURSIVE_RUN_FIRST_FAIL  @rdw/web@0.0.0 build: `vite build`
✘ [ERROR] No matching export in "package.json" for import "engines"
failed to load config from /workspace/projects/rd-ep/apps/web/vite.config.ts
error during build:
Error: Build failed with 1 error:
build/utils.ts:9:2: ERROR: No matching export in "package.json" for import "engines"
    at failureErrorWithLog (/workspace/projects/rd-ep/node_modules/.pnpm/esbuild@0.28.2/node_modules/esbuild/lib/main.js:1752:15)
【输出末尾】

failed to load config from /workspace/projects/rd-ep/apps/web/vite.config.ts
error during build:
Error: Build failed with 1 error:
build/utils.ts:9:2: ERROR: No matching export in "package.json" for import "engines"
    at failureErrorWithLog (/workspace/projects/rd-ep/node_modules/.pnpm/esbuild@0.28.2/node_modules/esbuild/lib/main.js:1752:15)
    at /workspace/projects/rd-ep/node_modules/.pnpm/esbuild@0.28.2/node_modules/esbuild/lib/main.js:1211:25
    at runOnEndCallbacks (/workspace/projects/rd-ep/node_modules/.pnpm/esbuild@0.28.2/node_modules/esbuild/lib/main.js:1592:45)
    at buildResponseToResult (/workspace/projects/rd-ep/node_modules/.pnpm/esbuild@0.28.2/node_modules/esbuild/lib/main.js:1209:7)
    at /workspace/projects/rd-ep/node_modules/.pnpm/esbuild@0.28.2/node_modules/esbuild/lib/main.js:1236:16
    at responseCallbacks.<computed> (/workspace/projects/rd-ep/node_modules/.pnpm/esbuild@0.28.2/node_modules/esbuild/lib/main.js:886:9)
    at handleIncomingPacket (/workspace/projects/rd-ep/node_modules/.pnpm/esbuild@0.28.2/node_modules/esbuild/lib/main.js:941:12)
    at Socket.readFromStdout (/workspace/projects/rd-ep/node_modules/.pnpm/esbuild@0.28.2/node_modules/esbuild/lib/main.js:864:7)
    at Socket.emit (node:events:514:28)
    at addChunk (node:internal/streams/readable:569:12)
```
- [扫描] docs/runs/TPL-01/r0-frontend-prompt.md：v-html
- [扫描] docs/runs/TPL-01/r1-frontend-prompt.md：v-html
- [扫描] docs/runs/TPL-01/r1-frontend-response.md：v-html

## 再说一遍
只做本任务；只写允许范围内的文件；按输出格式先给 ```json 元信息再给 <<<FILE>>> 块。