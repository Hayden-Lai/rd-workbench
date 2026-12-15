# EP-18 第 1 轮 frontend 提示词（2026-12-16 01:11:38 北京时间）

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

## 任务 EP-18 EP-18 设置：规则参数与工作日历迁移到 Element Plus

模型档位：pro

## 文件范围（硬性规则）
- 可写（只有这些）：
  - apps/web/src/views/settings/ParamsView.vue
  - apps/web/src/views/settings/ParamsView.spec.ts
  - apps/web/src/views/settings/CalendarView.vue
  - apps/web/src/views/settings/CalendarView.spec.ts
- 明确禁止修改（deny，写了会被丢弃并记违规）：
  - apps/api/**
  - packages/**
  - apps/web/package.json
  - pnpm-lock.yaml
  - apps/web/src/router/**
  - apps/web/src/stores/**
  - apps/web/src/layouts/**
  - apps/web/src/api/**
  - apps/web/src/layout/**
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
- D1 页面迁移到 Element Plus，符合按钮规则，状态显示中文　〔验证：审阅〕
- D2 lint/typecheck/test/build 全绿，已有用例不删　〔验证：检查〕
通用：pnpm lint/typecheck/test/build 全绿；无 any/@ts-ignore；无密钥；SQL 参数化；写入范围外零改动。

## 允许写入范围
- apps/web/src/views/settings/ParamsView.vue
- apps/web/src/views/settings/ParamsView.spec.ts
- apps/web/src/views/settings/CalendarView.vue
- apps/web/src/views/settings/CalendarView.spec.ts

## 具体要求
严格按 docs/specs/EP-18.md 实现（product 角色编写、总管审核）。页面必须使用 Element Plus（main.ts 已全量注册，confirm 工具在 apps/web/src/utils/confirm.ts）。若规格与上下文中的实际代码不一致，以实际代码为准并在 concerns 里说明。只写允许范围内的文件，已有测试用例名不得删除，不用 any/@ts-ignore/v-html/window.prompt/window.confirm。外框是 pure-admin-thin 模板：apps/web/src/layout/**、router/**、store/**、stores/** 一律不准动。测试里不要 stub Teleport（会导致 Element Plus 递归更新或下拉不渲染）。不要在模板标签名上写泛型。不要输出思考过程，只输出文件块。docs/runs/** 是流水线写的，不算越界。Clock 规则只适用后端。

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
    loginByUsername(data: LoginPayload): Promise<UserResult>;
    /** 登出（同时清服务端会话与模板登录态） */
    logOut(): Promise<void>;
    /** 刷新`token`：真实会话由 HttpOnly Cookie 维持，这里返回占位成功结果 */
    handRefreshToken(_data?: unknown): Promise<RefreshTokenResult>;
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
    loginByUsername(data: LoginPayload): Promise<UserResult>;
    /** 登出（同时清服务端会话与模板登录态） */
    logOut(): Promise<void>;
    /** 刷新`token`：真实会话由 HttpOnly Cookie 维持，这里返回占位成功结果 */
    handRefreshToken(_data?: unknown): Promise<RefreshTokenResult>;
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
export 
…（签名清单截断）
```

## 参考资料与现有文件（前面是允许范围内已存在的文件，可修改；其余只读）
### apps/web/src/views/settings/ParamsView.vue
```
<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { usePermission } from '../../composables/usePermission';
import { ApiError } from '../../api/client';
import {
  getParams,
  updateParams,
  type ParamItem,
  type ParamsResponse,
} from '../../api/params';

const { hasPermission } = usePermission();
const canManage = computed(() => hasPermission('config.admin'));

const data = ref<ParamsResponse | null>(null);
const loading = ref(true);
const error = ref('');
const saving = ref(false);
const edits = reactive<Record<string, number | undefined>>({});
const originals = reactive<Record<string, number>>({});
const reason = ref('');
const confirmed = ref(false);

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载参数失败，请稍后重试';
}

function isObjectParam(item: ParamItem): boolean {
  return item.editable === false;
}

function precisionOf(item: ParamItem): number {
  return item.step !== undefined && item.step < 1 ? 2 : 0;
}

function paramError(item: ParamItem): string {
  if (isObjectParam(item)) return '';
  const value = edits[item.key];
  if (value === undefined || value === null || !Number.isFinite(value)) {
    return '请输入数字';
  }
  if (item.min !== undefined && value < item.min) {
    return `不能小于 ${item.min}`;
  }
  if (item.max !== undefined && value > item.max) {
    return `不能大于 ${item.max}`;
  }
  if (item.step !== undefined && item.step > 0) {
    const steps = (value - (item.min ?? 0)) / item.step;
    if (Math.abs(steps - Math.round(steps)) > 1e-9) {
      return `需按 ${item.step} 步进`;
    }
  }
  return '';
}

const allParams = computed<ParamItem[]>(
  () => data.value?.groups.flatMap((group) => group.params) ?? [],
);

const changedKeys = computed(() =>
  allParams.value
    .filter((item) => !isObjectParam(item))
    .filter((item) => {
      const original = originals[item.key];
      const current = edits[item.key];
      return (
        original !== undefined &&
        current !== undefined &&
        Number.isFinite(current) &&
        current !== original
      );
    })
    .map((item) => item.key),
);

const hasInvalid = computed(() =>
  allParams.value.some((item) => paramError(item) !== ''),
);

const canSave = computed(
  () =>
    changedKeys.value.length > 0 &&
    reason.value.trim().length >= 10 &&
    confirmed.value &&
    !hasInvalid.value &&
    !saving.value,
);

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    const response = await getParams();
    data.value = response;
    for (const item of response.groups.flatMap((group) => group.params)) {
      if (!isObjectParam(item)) {
        edits[item.key] = Number(item.value);
        originals[item.key] = Number(item.value);
      }
    }
    if (response.groups.length === 0) {
      data.value = { ...response, groups: [] };
    }
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    loading.value = false;
  }
}

async function save(): Promise<void> {
  if (!canSave.value) return;
  saving.value = true;
  error.value = '';
  try {
    await updateParams({
      changes: changedKeys.value.map((key) => ({
        key,
        value: edits[key] ?? 0,
      })),
      reason: reason.value.trim(),
      confirm: true,
    });
    ElMessage.success('保存成功，将于下月生效');
    reason.value = '';
    confirmed.value = false;
    await load();
  } catch (cause) {
    const msg = messageOf(cause);
    error.value = msg;
    ElMessage.error(msg);
  } finally {
    saving.value = false;
  }
}

onMounted(() => {
  if (canManage.value) {
    load();
  } else {
    loading.value = false;
  }
});
</script>

<template>
  <section class="params-view">
    <header class="params-head">
      <div>
        <h1>规则参数</h1>
        <p v-if="data" class="params-subtitle">
          当前生效月份 {{ data.effectiveMonth }} ·
          修改将于 {{ data.nextEffectiveMonth }} 生效
        </p>
      </div>
    </header>

    <el-result
      v-if="!canManage"
      icon="warning"
      title="无权限配置规则参数（403）"
      sub-title="您没有 config.admin 权限"
    />

    <el-skeleton v-else-if="loading" :rows="8" animated class="params-skeleton" />

    <el-result
      v-else-if="error && !data"
      icon="error"
      title="加载失败"
      :sub-title="error"
    >
      <template #extra>
        <el-button type="primary" size="small" @click="load">重试</el-button>
      </template>
    </el-result>

    <el-empty v-else-if="!data || data.groups.length === 0" description="暂无参数配置" />

    <template v-else>
      <section
        v-for="group in data.groups"
        :key="group.key"
        class="param-group"
      >
        <h2>{{ group.label }}</h2>
        <el-table :data="group.params" :show-header="false" size="small">
          <el-table-column label="参数" min-width="220">
            <template #default="{ row }">
              <div class="param-meta">
                <span class="param-label">{{ row.label }}</span>
                <span v-if="row.description" class="param-desc">
                  {{ row.description }}
                </span>
              </div>
            </template>
          </el-table-column>
          <el-table-column label="范围" min-width="160">
            <template #default="{ row }">
              <span v-if="row.isWindow" class="param-range">
                范围：{{ row.min ?? '—' }}-{{ row.max ?? '—' }}
                {{ row.unit ?? '' }}
              </span>
            </template>
          </el-table-column>
          <el-table-column label="值" width="240">
            <template #default="{ row }">
              <div
                v-if="!isObjectParam(row)"
                class="param-control"
                :data-testid="`param-${row.key}`"
              >
                <el-input-number
                  v-model="edits[row.key]"
                  :min="row.min"
                  :max="row.max"
                  :step="row.step"
                  :precision="precisionOf(row)"
                  size="small"
                  :aria-label="row.label"
                />
                <span v-if="row.unit" class="param-unit">{{ row.unit }}</span>
              </div>
              <el-tag v-else size="small" type="info" class="param-static">
                {{ row.value }}
              </el-tag>
              <div v-if="paramError(row)" class="param-error">
                {{ paramError(row) }}
              </div>
            </template>
          </el-table-column>
        </el-table>
      </section>

      <el-alert
        v-if="error"
        type="error"
        :title="error"
        show-icon
        class="params-error"
      />

      <section v-if="changedKeys.length > 0" class="params-confirm">
        <el-input
          v-model="reason"
          type="textarea"
          :rows="3"
          placeholder="请输入修改原因（至少 10 个字）"
        />
        <div
          v-if="reason.trim().length > 0 && reason.trim().length < 10"
          class="param-error"
        >
          修改原因至少 10 个字
        </div>
        <el-checkbox v-model="confirmed">
          我确认修改规则参数，将于下月生效
        </el-checkbox>
        <div class="params-actions">
          <el-button
            type="primary"
            size="small"
            :disabled="!canSave"
            :loading="saving"
            @click="save"
          >
            保存修改
          </el-button>
        </div>
      </section>
    </template>
  </section>
</template>

<style scoped>
.params-view {
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.params-head h1 {
  font-size: 20px;
  font-weight: 600;
  color: var(--fg);
}

.params-subtitle {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--muted);
}

.params-skeleton {
  padding: var(--space-3);
}

.param-group {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.param-group h2 {
  font-size: 12px;
  font-weight: 600;
  color: var(--fg);
}

.param-meta {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.param-label {
  font-size: 11.5px;
  color: var(--fg);
}

.param-desc {
  font-size: 10px;
  color: var(--muted);
}

.param-range {
  font-size: 10px;
  color: var(--muted);
}

.param-control {
  display: flex;
  align-items: center;
  gap: 6px;
}

.param-unit {
  font-size: 10px;
  color: var(--muted);
  white-space: nowrap;
}

.param-static {
  max-width: 100%;
  overflow: hidden;
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--muted);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.param-error,
.params-error {
  font-size: 10px;
  color: var(--state-danger);
}

.params-error {
  margin-top: 8px;
}

.params-confirm {
  display: flex;
  flex-direction: column;
  gap: 7px;
  padding: 11px;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.params-actions {
  display: flex;
  justify-content: flex-end;
}
</style>

```

### apps/web/src/views/settings/ParamsView.spec.ts
```
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import ElementPlus from 'element-plus';

vi.mock('../../api/params', () => ({
  getParams: vi.fn(),
  updateParams: vi.fn(),
}));

import ParamsView from './ParamsView.vue';
import { getParams, updateParams } from '../../api/params';
import type { ParamsResponse } from '../../api/params';
import { useSessionStore } from '../../stores/session';

const mockedGet = vi.mocked(getParams);
const mockedUpdate = vi.mocked(updateParams);

function buildParams(): ParamsResponse {
  return {
    effectiveMonth: '2026-12',
    nextEffectiveMonth: '2027-01',
    groups: [
      {
        key: 'target',
        label: '目标',
        params: [
          {
            key: 'a_target',
            label: 'A 类目标分',
            value: '{"engineer":45}',
            editable: false,
          },
        ],
      },
      {
        key: 'window',
        label: '窗口',
        params: [
          {
            key: 'evidence_deadline_days',
            label: '证据截止',
            value: 3,
            unit: '工作日',
            min: 1,
            max: 10,
            step: 1,
            isWindow: true,
            editable: true,
          },
          {
            key: 'acceptance_window_days',
            label: '验收窗口',
            value: 5,
            unit: '工作日',
            min: 1,
            max: 10,
            step: 1,
            isWindow: true,
            editable: true,
          },
          {
            key: 'settlement_publish_day',
            label: '结算日',
            value: 5,
            unit: '工作日',
            min: 1,
            max: 10,
            step: 1,
            isWindow: true,
            editable: true,
          },
          {
            key: 'appeal_window_days',
            label: '申诉窗口',
            value: 3,
            unit: '工作日',
            min: 1,
            max: 10,
            step: 1,
            isWindow: true,
            editable: true,
          },
        ],
      },
      {
        key: 'sample',
        label: '抽检',
        params: [
          {
            key: 'sample_rate',
            label: '抽检比例',
            value: 0.2,
            min: 0,
            max: 1,
            step: 0.05,
            editable: true,
          },
        ],
      },
      {
        key: 'cross_month',
        label: '跨月',
        params: [
          {
            key: 'cross_month_cap',
            label: '跨月预分上限',
            value: 0.8,
            min: 0,
            max: 1,
            step: 0.05,
            editable: true,
          },
        ],
      },
      {
        key: 'buffer',
        label: '缓冲',
        params: [
          {
            key: 'buffer_rate',
            label: '缓冲比例',
            value: 0.1,
            min: 0,
            max: 1,
            step: 0.05,
            editable: true,
          },
        ],
      },
      {
        key: 'cycle_change',
        label: '周期变更',
        params: [
          {
            key: 'cycle_change_max_count',
            label: '周期变更最多次数',
            value: 3,
            min: 1,
            max: 10,
            step: 1,
            editable: true,
          },
        ],
      },
    ],
  };
}

function mountView(permissions: string[] = ['config.admin']) {
  const pinia = createPinia();
  setActivePinia(pinia);
  useSessionStore().$patch({ permissions });
  return mount(ParamsView, {
    global: { plugins: [pinia, ElementPlus] },
  });
}

function saveButton(wrapper: ReturnType<typeof mount>) {
  return wrapper
    .findAll('button')
    .find((button) => button.text().includes('保存修改'));
}

async function setParamValue(wrapper: ReturnType<typeof mount>, key: string, value: string) {
  const input = wrapper.find(`[data-testid="param-${key}"] input`);
  await input.setValue(value);
  await input.trigger('input');
  await input.trigger('change');
  await flushPromises();
}

async function checkCheckbox(wrapper: ReturnType<typeof mount>) {
  const checkbox = wrapper.find('.el-checkbox');
  await checkbox.trigger('click');
  await flushPromises();
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedGet.mockResolvedValue(buildParams());
  mockedUpdate.mockResolvedValue({ versionNo: 2, effectiveMonth: '2027-01' });
});

afterEach(() => {
  document.body.innerHTML = '';
});

describe('params page', () => {
  it('渲染六个分组与下月生效提示，修改需原因和二次确认', async () => {
    const wrapper = mountView();
    await flushPromises();

    for (const label of ['目标', '窗口', '抽检', '跨月', '缓冲', '周期变更']) {
      expect(wrapper.text()).toContain(label);
    }
    expect(wrapper.text()).toContain('修改将于 2027-01 生效');
    expect(saveButton(wrapper)).toBeUndefined();

    await setParamValue(wrapper, 'sample_rate', '0.3');
    expect(wrapper.text()).toContain('修改原因');
    expect(wrapper.text()).toContain('我确认修改规则参数，将于下月生效');
    expect(saveButton(wrapper)?.attributes('disabled')).toBeDefined();

    const reason = wrapper.find('textarea');
    await reason.setValue('调整抽检比例以覆盖更多样本');
    await checkCheckbox(wrapper);
    expect(saveButton(wrapper)?.attributes('disabled')).toBeUndefined();

    await saveButton(wrapper)?.trigger('click');
    await flushPromises();
    expect(mockedUpdate).toHaveBeenCalledWith({
      changes: [{ key: 'sample_rate', value: 0.3 }],
      reason: '调整抽检比例以覆盖更多样本',
      confirm: true,
    });
  });

  it('窗口参数可编辑，超范围报错且保存禁用', async () => {
    const wrapper = mountView();
    await flushPromises();

    for (const label of ['证据截止', '验收窗口', '结算日', '申诉窗口']) {
      const input = wrapper.find(`[data-testid="param-${label === '证据截止' ? 'evidence_deadline_days' : label === '验收窗口' ? 'acceptance_window_days' : label === '结算日' ? 'settlement_publish_day' : 'appeal_window_days'}"] input`);
      expect(input.exists()).toBe(true);
      expect(wrapper.text()).toContain('范围：1-10 工作日');
    }

    await setParamValue(wrapper, 'evidence_deadline_days', '99');
    await setParamValue(wrapper, 'sample_rate', '0.3');
    const reason = wrapper.find('textarea');
    await reason.setValue('调整证据截止窗口为合法范围');
    await checkCheckbox(wrapper);
    expect(wrapper.text()).toContain('不能大于 10');
    expect(saveButton(wrapper)?.attributes('disabled')).toBeDefined();

    await setParamValue(wrapper, 'evidence_deadline_days', '7');
    expect(wrapper.text()).not.toContain('不能大于 10');
    expect(saveButton(wrapper)?.attributes('disabled')).toBeUndefined();
  });

  it('无 config.admin 权限显示 403', async () => {
    const wrapper = mountView([]);
    await flushPromises();
    expect(wrapper.text()).toContain('无权限配置规则参数');
  });
});

describe('window params form', () => {
  it('窗口参数显示范围提示且全部可编辑', async () => {
    const wrapper = mountView();
    await flushPromises();
    const windowLabels = ['证据截止', '验收窗口', '结算日', '申诉窗口'];
    const keys = ['evidence_deadline_days', 'acceptance_window_days', 'settlement_publish_day', 'appeal_window_days'];
    for (let i = 0; i < windowLabels.length; i += 1) {
      const input = wrapper.find(`[data-testid="param-${keys[i]}"] input`);
      expect(input.exists()).toBe(true);
    }
    expect(wrapper.findAll('.param-range')).toHaveLength(windowLabels.length);
  });
});

describe('params page el-input-number', () => {
  it('el-input-number 修改值后触发变更检测', async () => {
    const wrapper = mountView();
    await flushPromises();
    await setParamValue(wrapper, 'sample_rate', '0.3');
    expect(wrapper.text()).toContain('修改原因');
  });

  it('el-input-number 超范围时显示校验错误', async () => {
    const wrapper = mountView();
    await flushPromises();
    await setParamValue(wrapper, 'evidence_deadline_days', '99');
    expect(wrapper.text()).toContain('不能大于 10');
  });
});

```

### apps/web/src/views/settings/CalendarView.vue
```
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { ApiError } from '../../api/client';
import {
  getCalendarMonth,
  importCalendarCsv,
  updateCalendarDay,
  type CalendarCsvImportResult,
  type CalendarDay,
  type CalendarKind,
} from '../../api/calendar';

const KIND_LABEL: Record<CalendarKind, string> = {
  work: '工作日',
  rest: '休息日',
  adjust_work: '调休',
};

const now = new Date();
const month = ref(now.toISOString().slice(0, 7));
const days = ref<CalendarDay[]>([]);
const loading = ref(true);
const error = ref('');
const saving = ref(false);
const importResult = ref<CalendarCsvImportResult | null>(null);
const importError = ref('');
const editVisible = ref(false);
const editingDay = ref<string | null>(null);
const editKind = ref<CalendarKind>('work');
const editNote = ref('');
const fileInput = ref<HTMLInputElement | null>(null);

const monthOptions = computed(() => {
  const [year, monthPart] = month.value.split('-').map(Number);
  const baseYear = Number.isFinite(year) ? (year as number) : now.getUTCFullYear();
  const baseMonth = Number.isFinite(monthPart) ? (monthPart as number) : 1;
  const options: string[] = [];
  for (let offset = -12; offset <= 12; offset += 1) {
    const date = new Date(Date.UTC(baseYear, baseMonth - 1 + offset, 1));
    options.push(date.toISOString().slice(0, 7));
  }
  return options;
});

function monthCells(): Array<{ day: string; kind: CalendarKind; note: string | null }> {
  const [year, monthPart] = month.value.split('-').map(Number);
  const total = new Date(Date.UTC(year ?? 2026, monthPart ?? 1, 0)).getUTCDate();
  const firstWeekday = new Date(
    Date.UTC(year ?? 2026, (monthPart ?? 1) - 1, 1),
  ).getUTCDay();
  const offset = (firstWeekday + 6) % 7;
  const byDay = new Map(days.value.map((day) => [day.day, day]));
  const cells: Array<{ day: string; kind: CalendarKind; note: string | null }> = [];
  for (let index = 0; index < offset; index += 1) {
    cells.push({ day: '', kind: 'work', note: null });
  }
  for (let dayNumber = 1; dayNumber <= total; dayNumber += 1) {
    const day = `${month.value}-${String(dayNumber).padStart(2, '0')}`;
    const stored = byDay.get(day);
    const weekday = new Date(
      Date.UTC(year ?? 2026, (monthPart ?? 1) - 1, dayNumber),
    ).getUTCDay();
    cells.push({
      day,
      kind: stored?.kind ?? (weekday === 0 || weekday === 6 ? 'rest' : 'work'),
      note: stored?.note ?? null,
    });
  }
  return cells;
}

const cells = computed(() => monthCells());

const hasData = computed(() => days.value.length > 0);

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载工作日历失败，请稍后重试';
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    const response = await getCalendarMonth(month.value);
    days.value = response.days;
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    loading.value = false;
  }
}

function openEdit(day: string): void {
  if (!day) return;
  editingDay.value = day;
  const stored = days.value.find((item) => item.day === day);
  editKind.value = stored?.kind ?? 'work';
  editNote.value = stored?.note ?? '';
  editVisible.value = true;
}

async function saveDay(): Promise<void> {
  if (!editingDay.value || saving.value) return;
  saving.value = true;
  error.value = '';
  try {
    await updateCalendarDay(
      editingDay.value,
      editKind.value,
      editNote.value.trim() || undefined,
    );
    editVisible.value = false;
    ElMessage.success('保存成功');
    await load();
  } catch (cause) {
    const msg = messageOf(cause);
    error.value = msg;
    ElMessage.error(msg);
  } finally {
    saving.value = false;
  }
}

async function handleFile(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  saving.value = true;
  importError.value = '';
  try {
    importResult.value = await importCalendarCsv(file);
    ElMessage.success(`导入 ${importResult.value.imported} 条`);
    await load();
  } catch (cause) {
    importError.value = messageOf(cause);
    ElMessage.error(importError.value);
  } finally {
    saving.value = false;
    input.value = '';
  }
}

function triggerFileSelect(): void {
  fileInput.value?.click();
}

onMounted(load);
</script>

<template>
  <section class="calendar-view">
    <header class="calendar-head">
      <div>
        <h1>工作日历</h1>
        <p class="calendar-subtitle">维护每日工作日、休息日与调休</p>
      </div>
      <div class="calendar-toolbar">
        <el-date-picker
          v-model="month"
          type="month"
          value-format="YYYY-MM"
          :clearable="false"
          size="small"
          @change="load"
        />
        <input
          ref="fileInput"
          type="file"
          accept=".csv"
          style="display: none"
          @change="handleFile"
        >
        <el-button size="small" :loading="saving" @click="triggerFileSelect">
          导入 CSV
        </el-button>
      </div>
    </header>

    <div v-if="importResult" class="import-result">
      <el-alert
        v-if="importResult.errors.length > 0"
        type="warning"
        :closable="false"
        show-icon
      >
        <template #title>
          <ul class="import-errors">
            <li v-for="item in importResult.errors" :key="item.line">
              第 {{ item.line }} 行：{{ item.message }}
            </li>
          </ul>
        </template>
      </el-alert>
      <p v-else class="import-summary">导入 {{ importResult.imported }} 条</p>
    </div>

    <el-alert
      v-if="importError"
      type="error"
      :title="importError"
      show-icon
      class="calendar-error"
    />

    <el-skeleton v-if="loading" :rows="8" animated class="calendar-skeleton" />

    <el-result
      v-else-if="error"
      icon="error"
      title="加载失败"
      :sub-title="error"
    >
      <template #extra>
        <el-button type="primary" size="small" @click="load">重试</el-button>
      </template>
    </el-result>

    <el-empty v-else-if="!hasData" description="暂无日历数据" />

    <template v-else>
      <div class="calendar-weekdays">
        <span v-for="weekday in ['一', '二', '三', '四', '五', '六', '日']" :key="weekday">
          周{{ weekday }}
        </span>
      </div>
      <div class="calendar-grid">
        <div
          v-for="(cell, index) in cells"
          :key="cell.day || `blank-${index}`"
          class="calendar-cell"
          :class="{
            'calendar-cell--blank': !cell.day,
            'calendar-cell--rest': cell.kind === 'rest',
            'calendar-cell--adjust': cell.kind === 'adjust_work',
          }"
          :data-day="cell.day || undefined"
          role="button"
          :tabindex="cell.day ? 0 : -1"
          @click="openEdit(cell.day)"
          @keydown.enter="openEdit(cell.day)"
        >
          <template v-if="cell.day">
            <span class="calendar-day-number">
              {{ Number(cell.day.slice(8, 10)) }}
            </span>
            <el-tag
              :type="cell.kind === 'work' ? 'success' : cell.kind === 'rest' ? 'info' : 'warning'"
              size="small"
              disable-transitions
            >
              {{ KIND_LABEL[cell.kind] }}
            </el-tag>
            <span v-if="cell.note" class="calendar-note">{{ cell.note }}</span>
          </template>
        </div>
      </div>
    </template>

    <el-dialog
      v-model="editVisible"
      title="编辑日期"
      width="360px"
      append-to-body
    >
      <div class="day-form">
        <p class="day-form-date">{{ editingDay }}</p>
        <el-radio-group v-model="editKind">
          <el-radio value="work">工作日</el-radio>
          <el-radio value="rest">休息日</el-radio>
          <el-radio value="adjust_work">调休</el-radio>
        </el-radio-group>
        <el-input
          v-model="editNote"
          type="textarea"
          :rows="2"
          placeholder="备注（可选）"
        />
        <div class="day-form-actions">
          <el-button size="small" @click="editVisible = false">取消</el-button>
          <el-button
            type="primary"
            size="small"
            :loading="saving"
            @click="saveDay"
          >
            保存
          </el-button>
        </div>
      </div>
    </el-dialog>
  </section>
</template>

<style scoped>
.calendar-view {
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.calendar-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.calendar-head h1 {
  font-size: 20px;
  font-weight: 600;
  color: var(--fg);
}

.calendar-subtitle {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--muted);
}

.calendar-toolbar {
  display: flex;
  align-items: center;
  gap: 8px;
}

.import-result {
  font-size: 11px;
}

.import-errors {
  margin: 0;
  padding-left: 16px;
  color: var(--state-warn);
  font-size: 10.5px;
  list-style: disc;
}

.import-summary {
  color: var(--fg-2);
}

.calendar-error {
  margin-top: 4px;
}

.calendar-skeleton {
  padding: var(--space-3);
}

.calendar-weekdays,
.calendar-grid {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 4px;
}

.calendar-weekdays {
  font-size: 10.5px;
  color: var(--muted);
  text-align: center;
}

.calendar-cell {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 3px;
  min-height: 70px;
  padding: 6px;
  border: 1px solid var(--border);
  border-radius: var(--r-sm);
  background: var(--surface);
  color: var(--fg-2);
  text-align: left;
  cursor: pointer;
  transition: border-color var(--motion-fast) var(--ease);
}

.calendar-cell:hover:not(.calendar-cell--blank) {
  border-color: var(--accent-border);
}

.calendar-cell:focus-visible {
  outline: var(--focus);
  outline-offset: 2px;
}

.calendar-cell--blank {
  border-color: transparent;
  background: transparent;
  cursor: default;
}

.calendar-cell--rest {
  background: var(--surface-2);
}

.calendar-cell--adjust {
  border-color: var(--warn-border);
}

.calendar-day-number {
  font-family: var(--font-mono);
  font-size: 11px;
  color: var(--fg);
}

.calendar-note {
  overflow: hidden;
  max-width: 100%;
  font-size: 9.5px;
  color: var(--muted);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.day-form {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.day-form-date {
  font-family: var(--font-mono);
  font-size: 11.5px;
  color: var(--muted);
}

.day-form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 6px;
}
</style>

```

### apps/web/src/views/settings/CalendarView.spec.ts
```
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import ElementPlus from 'element-plus';

vi.mock('../../api/calendar', () => ({
  getCalendarMonth: vi.fn(),
  updateCalendarDay: vi.fn(),
  importCalendarCsv: vi.fn(),
}));

import CalendarView from './CalendarView.vue';
import {
  getCalendarMonth,
  importCalendarCsv,
  updateCalendarDay,
} from '../../api/calendar';
import type { CalendarDay } from '../../api/calendar';

const mockedGet = vi.mocked(getCalendarMonth);
const mockedUpdate = vi.mocked(updateCalendarDay);
const mockedImport = vi.mocked(importCalendarCsv);

function decemberDays(): CalendarDay[] {
  return Array.from({ length: 31 }, (_, index) => {
    const dayNumber = index + 1;
    const day = `2026-12-${String(dayNumber).padStart(2, '0')}`;
    if (dayNumber === 6) return { day, kind: 'rest', note: null };
    if (dayNumber === 7) return { day, kind: 'adjust_work', note: '调休上班' };
    return { day, kind: 'work', note: null };
  });
}

function mountView() {
  return mount(CalendarView, {
    global: { plugins: [ElementPlus] },
    attachTo: document.body,
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedGet.mockResolvedValue({ month: '2026-12', days: decemberDays() });
  mockedUpdate.mockResolvedValue({
    day: '2026-12-01',
    kind: 'rest',
    note: null,
  });
  mockedImport.mockResolvedValue({
    imported: 2,
    errors: [{ line: 3, message: '日期格式错误' }],
  });
});

afterEach(() => {
  document.body.innerHTML = '';
});

describe('calendar page', () => {
  it('renders month view with days', async () => {
    const wrapper = mountView();
    await flushPromises();

    expect(wrapper.findAll('[data-day]')).toHaveLength(31);
    const first = wrapper.find('[data-day="2026-12-01"]');
    expect(first.text()).toContain('工作日');
    expect(wrapper.find('[data-day="2026-12-06"]').text()).toContain('休息日');
    expect(wrapper.find('[data-day="2026-12-07"]').text()).toContain('调休');
  });

  it('click day opens edit dialog and saves', async () => {
    const wrapper = mountView();
    await flushPromises();

    await wrapper.find('[data-day="2026-12-01"]').trigger('click');
    await flushPromises();
    expect(document.body.textContent).toContain('2026-12-01');

    const restRadio = document.body.querySelector(
      'input[type="radio"][value="rest"]',
    ) as HTMLInputElement;
    restRadio.checked = true;
    restRadio.dispatchEvent(new Event('change'));
    await flushPromises();

    const saveButton = Array.from(
      document.body.querySelectorAll('button'),
    ).find((button) => button.textContent?.includes('保存'));
    await saveButton?.dispatchEvent(new Event('click'));
    await flushPromises();

    expect(mockedUpdate).toHaveBeenCalledWith(
      '2026-12-01',
      'rest',
      undefined,
    );
    expect(mockedGet).toHaveBeenCalledTimes(2);
  });

  it('csv import shows errors', async () => {
    const wrapper = mountView();
    await flushPromises();

    const input = wrapper.find('input[type="file"]');
    const file = new File(['day,kind\n'], 'calendar.csv', { type: 'text/csv' });
    Object.defineProperty(input.element, 'files', {
      value: [file],
      configurable: true,
    });
    await input.trigger('change');
    await flushPromises();

    expect(mockedImport).toHaveBeenCalled();
    expect(document.body.textContent).toContain('导入 2 条');
    expect(document.body.textContent).toContain('第 3 行：日期格式错误');
  });

  it('shows loading and error states with retry', async () => {
    mockedGet.mockReturnValue(new Promise(() => undefined));
    const loading = mountView();
    expect(loading.text()).toContain('工作日历加载中');

    mockedGet.mockRejectedValue(new Error('boom'));
    const failed = mountView();
    await flushPromises();
    expect(failed.text()).toContain('加载工作日历失败');

    mockedGet.mockResolvedValue({ month: '2026-12', days: decemberDays() });
    const retryButton = Array.from(
      document.body.querySelectorAll('button'),
    ).find((button) => button.textContent?.includes('重试'));
    await retryButton?.dispatchEvent(new Event('click'));
    await flushPromises();
    expect(mockedGet).toHaveBeenCalled();
  });
});

describe('calendar page el-date-picker', () => {
  it('切换月份后重新加载数据', async () => {
    const wrapper = mountView();
    await flushPromises();

    const dateInput = wrapper.find('.el-date-editor input');
    await dateInput.setValue('2026-11');
    await dateInput.trigger('change');
    await flushPromises();

    expect(mockedGet).toHaveBeenCalledWith('2026-11');
  });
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

### docs/specs/EP-18.md
```
# 设置页迁移到 Element Plus：规则参数与工作日历

## 1 目标与范围

把 `ParamsView.vue`（规则参数）和 `CalendarView.vue`（工作日历）两个设置页从手写组件迁移到 Element Plus，按 Plane 观感重做交互。后端接口、请求参数、返回字段一律不变。

**范围内文件（4 个）：**
- `apps/web/src/views/settings/ParamsView.vue`
- `apps/web/src/views/settings/ParamsView.spec.ts`
- `apps/web/src/views/settings/CalendarView.vue`
- `apps/web/src/views/settings/CalendarView.spec.ts`

**明确不准动：**
- `apps/web/src/api/**`（params.ts、calendar.ts、client.ts 等全部不动）
- `apps/web/src/router/**`
- `apps/web/src/stores/**`
- `apps/web/src/layout/**`
- 其他设置页
- `components/base/**`、`components/form/**` 里的手写组件文件本身（不删，只是本页不再引用）

---

## 2 要改/新建的文件清单

### 2.1 `apps/web/src/views/settings/ParamsView.vue`（重写）

**改动内容：**
1. 删除所有 `components/base/**`、`components/form/**` 的 import，改用 Element Plus 组件。
2. 参数列表从手写 `div` 网格改为 `el-table`，每行一个参数。
3. 可编辑参数用 `el-input-number` 替代原生 `input[type=number]`。
4. 不可编辑参数（`editable === false`）显示为只读文本。
5. 修改原因用 `el-input type="textarea"` 替代 `FormTextarea`。
6. 二次确认勾选用 `el-checkbox` 替代原生 checkbox。
7. 保存按钮用 `el-button type="primary"`。
8. 加载态用 `el-skeleton`，错误态用 `el-result` + 重试按钮，空态用 `el-empty`。
9. 成功提示用 `ElMessage.success`（从 `'element-plus'` 导入），替代 `BaseToast`。
10. 无权限提示用 `el-result` 展示 403。
11. 样式全部改用 CSS 变量（`--bg`、`--surface`、`--border`、`--accent` 等），不写硬编码色值。

**保留不变的逻辑：**
- `canManage` 权限判断（`hasPermission('config.admin')`）
- `load()`、`save()` 的 API 调用与参数组装
- `paramError()` 校验逻辑
- `changedKeys`、`hasInvalid`、`canSave` 计算逻辑
- 修改原因至少 10 字、必须勾选确认才能保存

### 2.2 `apps/web/src/views/settings/ParamsView.spec.ts`（更新）

**改动内容：**
1. mount 时 `global.plugins` 加 `ElementPlus`。
2. 选择器从原生 `input[aria-label]` 改为 Element Plus 组件选择器。
3. 保留全部现有用例名与断言意图。
4. 新增 el-input-number 相关交互测试。

### 2.3 `apps/web/src/views/settings/CalendarView.vue`（重写）

**改动内容：**
1. 删除所有 `components/base/**`、`components/form/**` 的 import，改用 Element Plus 组件。
2. 月份选择用 `el-date-picker type="month"` 替代原生 `select`。
3. 日历网格保留 7 列布局，但单元格改用 `el-button` 或 `div` + 点击事件，状态标签用 `el-tag`。
4. 编辑弹窗用 `el-dialog` 替代 `BaseModal`。
5. 日期类型选择用 `el-radio-group` + `el-radio` 替代原生 radio。
6. 备注用 `el-input type="textarea"` 替代 `FormTextarea`。
7. 导入 CSV 用 `el-upload` 或保留隐藏 `input[type=file]` + `el-button` 触发。
8. 保存/取消按钮用 `el-button`。
9. 加载态用 `el-skeleton`，错误态用 `el-result` + 重试按钮，空态用 `el-empty`。
10. 成功提示用 `ElMessage.success`，替代 `BaseToast`。
11. 样式全部改用 CSS 变量。

**保留不变的逻辑：**
- `monthOptions` 计算（前后 12 个月）
- `monthCells()` 日历格子生成逻辑
- `load()`、`saveDay()`、`handleFile()` 的 API 调用
- `KIND_LABEL`、`KIND_COLOR` 映射

### 2.4 `apps/web/src/views/settings/CalendarView.spec.ts`（更新）

**改动内容：**
1. mount 时 `global.plugins` 加 `ElementPlus`。
2. 移除 `TeleportStub`，改用 `attachTo: document.body` 并从 `document.body` 查元素（按 T-9 第 10 条，不要 stub Teleport）。
3. 选择器从原生元素改为 Element Plus 组件选择器。
4. 保留全部现有用例名与断言意图。
5. 新增 el-date-picker 月份切换测试。

---

## 3 现有代码原文摘录

### 3.1 API 函数签名（来源：`apps/web/src/api/params.ts`）

```typescript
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
  changes: Array<{ key: string; value: number | string }>;
  reason: string;
  confirm: boolean;
}

export async function getParams(month?: string): Promise<ParamsResponse>

export function updateParams(
  payload: UpdateParamsRequest,
): Promise<{ versionNo: number; effectiveMonth: string }>
```

### 3.2 API 函数签名（来源：`apps/web/src/api/calendar.ts`）

```typescript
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
  errors: Array<{ line: number; message: string }>;
}

export async function getCalendarMonth(month: string): Promise<CalendarMonth>

export function updateCalendarDay(
  day: string,
  kind: CalendarKind,
  note?: string,
): Promise<CalendarDay>

export async function importCalendarCsv(
  file: File,
): Promise<CalendarCsvImportResult>
```

### 3.3 确认弹窗工具（来源：`apps/web/src/utils/confirm.ts`）

```typescript
export async function confirmDanger(
  message: string,
  options?: { title?: string; confirmText?: string; cancelText?: string },
): Promise<boolean>   // 红色确认按钮，点确认返回 true，取消/关闭返回 false，不抛异常

export async function confirmAction(
  message: string,
  options?: { title?: string; confirmText?: string; cancelText?: string },
): Promise<boolean>   // 主色确认按钮，其余同上
```

### 3.4 权限判断（来源：`apps/web/src/views/settings/ParamsView.vue` 现有代码）

```typescript
import { usePermission } from '../../composables/usePermission';
const { hasPermission } = usePermission();
const canManage = computed(() => hasPermission('config.admin'));
```

### 3.5 现有状态→操作规则（来源：`apps/web/src/views/settings/ParamsView.vue` 现有代码）

```typescript
const canSave = computed(
  () =>
    changedKeys.value.length > 0 &&
    reason.value.trim().length >= 10 &&
    confirmed.value &&
    !hasInvalid.value &&
    !saving.value,
);
```

### 3.6 现有日历格子生成逻辑（来源：`apps/web/src/views/settings/CalendarView.vue` 现有代码）

```typescript
function monthCells(): Array<{ day: string; kind: CalendarKind; note: string | null }> {
  const [year, monthPart] = month.value.split('-').map(Number);
  const total = new Date(Date.UTC(year ?? 2026, monthPart ?? 1, 0)).getUTCDate();
  const firstWeekday = new Date(
    Date.UTC(year ?? 2026, (monthPart ?? 1) - 1, 1),
  ).getUTCDay();
  const offset = (firstWeekday + 6) % 7;
  const byDay = new Map(days.value.map((day) => [day.day, day]));
  const cells: Array<{ day: string; kind: CalendarKind; note: string | null }> = [];
  for (let index = 0; index < offset; index += 1) {
    cells.push({ day: '', kind: 'work', note: null });
  }
  for (let dayNumber = 1; dayNumber <= total; dayNumber += 1) {
    const day = `${month.value}-${String(dayNumber).padStart(2, '0')}`;
    const stored = byDay.get(day);
    const weekday = new Date(
      Date.UTC(year ?? 2026, (monthPart ?? 1) - 1, dayNumber),
    ).getUTCDay();
    cells.push({
      day,
      kind: stored?.kind ?? (weekday === 0 || weekday === 6 ? 'rest' : 'work'),
      note: stored?.note ?? null,
    });
  }
  return cells;
}
```

### 3.7 现有月份选项生成逻辑（来源：`apps/web/src/views/settings/CalendarView.vue` 现有代码）

```typescript
const monthOptions = computed(() => {
  const [year, monthPart] = month.value.split('-').map(Number);
  const baseYear = Number.isFinite(year)
    ? (year as number)
    : now.getUTCFullYear();
  const baseMonth = Number.isFinite(monthPart) ? (monthPart as number) : 1;
  const options: string[] = [];
  for (let offset = -12; offset <= 12; offset += 1) {
    const date = new Date(Date.UTC(baseYear, baseMonth - 1 + offset, 1));
    options.push(date.toISOString().slice(0, 7));
  }
  return options;
});
```

---

## 4 页面与交互定义

### 4.1 ParamsView.vue（规则参数）

#### 4.1.1 页面布局

```
┌─────────────────────────────────────────────┐
│ 规则参数                                     │
│ 当前生效月份 2026-12 · 修改将于 2027-01 生效  │
├─────────────────────────────────────────────┤
│ ┌─────────────────────────────────────────┐ │
│ │ 目标                                     │ │
│ │ ┌──────────────┬──────────────────────┐ │ │
│ │ │ A 类目标分    │ {"engineer":45}      │ │ │
│ │ │ 按角色配置    │                      │ │ │
│ │ └──────────────┴──────────────────────┘ │ │
│ └─────────────────────────────────────────┘ │
│ ┌─────────────────────────────────────────┐ │
│ │ 窗口                                     │ │
│ │ ┌──────────────┬──────────────────────┐ │ │
│ │ │ 证据截止      │ [3] 工作日            │ │ │
│ │ │ 锁定日后第 N  │ 范围：1-10 工作日     │ │ │
│ │ │ 个工作日      │                      │ │ │
│ │ └──────────────┴──────────────────────┘ │ │
│ │ ...（验收窗口、结算日、申诉窗口）          │ │
│ └─────────────────────────────────────────┘ │
│ ...（抽检、跨月、缓冲、周期变更）             │
├─────────────────────────────────────────────┤
│ [有修改时显示]                               │
│ 修改原因：[textarea]                         │
│ 原因至少 10 个字                             │
│ [✓] 我确认修改规则参数，将于下月生效          │
│                              [保存修改]      │
└─────────────────────────────────────────────┘
```

#### 4.1.2 数据四态

| 状态 | 判断条件 | 展示 |
|---|---|---|
| 加载中 | `loading === true` | `el-skeleton` 多行占位 |
| 错误（无数据） | `error !== '' && data === null` | `el-result` icon="error" + 重试按钮 |
| 空 | `data !== null && data.groups.length === 0` | `el-empty` description="暂无参数配置" |
| 有数据 | `data !== null && data.groups.length > 0` | 分组表格 |

**判断顺序：** 先判断 `!canManage`（403），再判断 `loading`，再判断 `error && !data`，再判断空，最后渲染数据。

#### 4.1.3 表格列定义

| 列 | 宽度 | 内容 |
|---|---|---|
| 参数 | 自适应 | `item.label` + `item.description`（小字灰色） |
| 范围 | 自适应 | `item.isWindow` 时显示「范围：min-max unit」 |
| 值 | 200px | 可编辑：`el-input-number`；不可编辑：只读文本 |

**el-input-number 配置：**
- `v-model` 绑定 `edits[item.key]`（需要是 number 类型，用 `Number()` 转换）
- `:min="item.min"`、`:max="item.max"`、`:step="item.step"`
- `:precision` 根据 step 判断：step < 1 时 precision=2，否则 precision=0
- `size="small"`
- `:aria-label="item.label"`（保留，测试用）

**不可编辑参数（`editable === false`）：**
- 显示 `item.value` 原文，用 `el-tag size="small"` 或纯文本
- 不显示输入框

#### 4.1.4 按钮清单

| 按钮 | 位置 | 文案 | 何时显示 | 点击后行为 | 成功提示 | 失败提示 |
|---|---|---|---|---|---|---|
| 保存修改 | 页面底部确认区 | 保存修改 | `changedKeys.length > 0` | 调用 `save()` | `ElMessage.success('保存成功，将于下月生效')` | `ElMessage.error(messageOf(cause))` |
| 重试 | 错误态 | 重试 | `error !== '' && data === null` | 调用 `load()` | — | — |

**保存按钮禁用条件：** `!canSave`（即：无修改、原因不足 10 字、未勾选确认、有校验错误、保存中）

#### 4.1.5 修改原因与确认区

- 仅当 `changedKeys.length > 0` 时显示
- 原因输入：`el-input type="textarea" :rows="3"`，placeholder="请输入修改原因（至少 10 个字）"
- 字数提示：`reason.trim().length > 0 && reason.trim().length < 10` 时显示红色提示「修改原因至少 10 个字」
- 确认勾选：`el-checkbox v-model="confirmed"`，文案「我确认修改规则参数，将于下月生效」

---

### 4.2 CalendarView.vue（工作日历）

#### 4.2.1 页面布局

```
┌─────────────────────────────────────────────┐
│ 工作日历                                     │
│ 维护每日工作日、休息日与调休                   │
│                          [月份选择器] [导入CSV]│
├─────────────────────────────────────────────┤
│ 周一  周二  周三  周四  周五  周六  周日       │
│ ┌───┐ ┌───┐ ┌───┐ ┌───┐ ┌───┐ ┌───┐ ┌───┐ │
│ │ 1 │ │ 2 │ │ 3 │ │ 4 │ │ 5 │ │ 6 │ │ 7 │ │
│ │工作│ │工作│ │工作│ │工作│ │工作│ │休息│ │调休│ │
│ └───┘ └───┘ └───┘ └───┘ └───┘ └───┘ └───┘ │
│ ...                                         │
└─────────────────────────────────────────────┘
```

#### 4.2.2 数据四态

| 状态 | 判断条件 | 展示 |
|---|---|---|
| 加载中 | `loading === true` | `el-skeleton` 多行占位 |
| 错误 | `error !== ''` | `el-result` icon="error" + 重试按钮 |
| 空 | `!hasData`（`days.length === 0`） | `el-empty` description="暂无日历数据" |
| 有数据 | `hasData` | 日历网格 |

**判断顺序：** 先判断 `loading`，再判断 `error`，再判断空，最后渲染日历。

#### 4.2.3 月份选择器

- 用 `el-date-picker type="month"` 
- `v-model` 绑定 `month`（格式 `YYYY-MM`）
- `:clearable="false"`
- `:disabled-date` 限制前后 12 个月（可选，如果 el-date-picker 的默认范围不够）
- 切换月份时触发 `load()`

**注意：** `el-date-picker type="month"` 的 v-model 值是 `Date` 对象，需要转换。建议用一个中间变量：

```typescript
const monthDate = ref<Date>(new Date());
// watch monthDate，变化时更新 month 字符串并 load()
```

或者用 `value-format="YYYY-MM"` 直接绑定字符串。

#### 4.2.4 日历格子

- 7 列 grid，每格显示：日期数字 + 类型标签（`el-tag`）+ 备注（如有）
- 类型标签颜色：
  - `work`：`el-tag type="success"` 或默认
  - `rest`：`el-tag type="info"`
  - `adjust_work`：`el-tag type="warning"`
- 点击格子打开编辑弹窗
- 空格子（`!cell.day`）不可点击

#### 4.2.5 编辑弹窗（el-dialog）

| 元素 | 组件 | 说明 |
|---|---|---|
| 标题 | `el-dialog title="编辑日期"` | |
| 日期显示 | 纯文本 | `editingDay` |
| 类型选择 | `el-radio-group v-model="editKind"` | 三个 `el-radio`：工作日/休息日/调休 |
| 备注 | `el-input type="textarea" :rows="2"` | 可选 |
| 取消按钮 | `el-button` | 关闭弹窗 |
| 保存按钮 | `el-button type="primary" :loading="saving"` | 调用 `saveDay()` |

#### 4.2.6 导入 CSV

- 用 `el-upload` 组件，配置：
  - `:auto-upload="false"`
  - `:show-file-list="false"`
  - `accept=".csv"`
  - `:on-change="handleFile"`
- 或者保留隐藏 `input[type=file]` + `el-button` 触发
- 导入结果显示：`ElMessage.success('导入 N 条')` + 错误列表（如有）
- 导入错误列表用 `el-alert type="warning"` 或列表展示

#### 4.2.7 按钮清单

| 按钮 | 位置 | 文案 | 何时显示 | 点击后行为 | 成功提示 | 失败提示 |
|---|---|---|---|---|---|---|
| 导入 CSV | 页面头部右侧 | 导入 CSV | 始终显示 | 触发文件选择 | `ElMessage.success('导入 N 条')` | `ElMessage.error(messageOf(cause))` |
| 重试 | 错误态 | 重试 | `error !== ''` | 调用 `load()` | — | — |
| 保存（弹窗内） | 编辑弹窗底部 | 保存 | 弹窗打开时 | 调用 `saveDay()` | `ElMessage.success('保存成功')` | `ElMessage.error(messageOf(cause))` |
| 取消（弹窗内） | 编辑弹窗底部 | 取消 | 弹窗打开时 | 关闭弹窗 | — | — |

---

## 5 权限矩阵

### 5.1 ParamsView.vue

| 区块/按钮 | 销售 | 工程师 | 组长 | 经理 | BOSS |
|---|---|---|---|---|---|
| 整个页面 | 不显示（403） | 不显示（403） | 不显示（403） | 不显示（403） | 显示 |
| 参数表格 | — | — | — | — | 显示 |
| 参数编辑 | — | — | — | — | 可编辑 |
| 修改原因 | — | — | — | — | 可输入 |
| 确认勾选 | — | — | — | — | 可勾选 |
| 保存修改 | — | — | — | — | 显示（满足条件时可点击） |

**说明：** `canManage = hasPermission('config.admin')`。无权限时整个页面显示 403，不发起 `getParams` 请求。

### 5.2 CalendarView.vue

| 区块/按钮 | 销售 | 工程师 | 组长 | 经理 | BOSS |
|---|---|---|---|---|---|
| 整个页面 | 显示 | 显示 | 显示 | 显示 | 显示 |
| 月份切换 | 可用 | 可用 | 可用 | 可用 | 可用 |
| 日历查看 | 显示 | 显示 | 显示 | 显示 | 显示 |
| 点击日期编辑 | 可用 | 可用 | 可用 | 可用 | 可用 |
| 导入 CSV | 显示 | 显示 | 显示 | 显示 | 显示 |

**说明：** CalendarView 现有代码没有权限判断，所有角色均可访问和操作。迁移后保持此行为不变。

---

## 6 业务规则与边界情况

### 6.1 ParamsView.vue

1. **修改原因长度**：`reason.trim().length >= 10` 才能保存；不足 10 字时保存按钮禁用并显示提示。
2. **二次确认**：必须勾选「我确认修改规则参数，将于下月生效」才能保存。
3. **数值校验**：
   - 非数字：显示「请输入数字」
   - 小于 min：显示「不能小于 {min}」
   - 大于 max：显示「不能大于 {max}」
   - 步进不符：显示「需按 {step} 步进」
4. **不可编辑参数**：`editable === false` 的参数（如 `a_target`）不显示输入框，不参与修改。
5. **保存成功后**：清空原因和确认勾选，重新加载数据。
6. **保存失败**：显示错误信息，保留用户已输入的内容。
7. **空分组**：`groups.length === 0` 时显示空态。
8. **el-input-number 精度**：step < 1 时 precision=2（如 0.05 → 2 位小数），step >= 1 时 precision=0。

### 6.2 CalendarView.vue

1. **月份范围**：前后 12 个月（共 25 个月可选）。
2. **空格子**：月初/月末的空白格子不可点击。
3. **默认类型**：没有后端数据的日期，周末（周六/周日）默认「休息日」，工作日默认「工作日」。
4. **备注可选**：备注为空时保存不传 `note` 字段（`undefined`）。
5. **保存中防重复**：`saving === true` 时保存按钮禁用。
6. **导入 CSV**：导入成功后重新加载当前月份数据；导入失败显示错误信息。
7. **导入结果错误列表**：`importResult.errors` 非空时展示每行错误。
8. **el-date-picker 月份格式**：用 `value-format="YYYY-MM"` 确保绑定字符串格式与 API 一致。

---

## 7 必须新增或更新的测试用例清单

### 7.1 ParamsView.spec.ts

**保留现有用例（更新选择器）：**

| 现有用例名 | 更新内容 |
|---|---|
| `params page > 渲染六个分组与下月生效提示，修改需原因和二次确认` | 选择器改为 Element Plus 组件 |
| `params page > 窗口参数可编辑，超范围报错且保存禁用` | 选择器改为 Element Plus 组件 |
| `params page > 无 config.admin 权限显示 403` | 断言改为 `el-result` 的 403 文案 |
| `window params form > 窗口参数显示范围提示且全部可编辑` | 选择器改为 Element Plus 组件 |

**新增用例：**

```typescript
describe('params page el-input-number', () => {
  it('el-input-number 修改值后触发变更检测', async () => {
    // 前置：mock getParams 返回 buildParams()
    // 触发：找到抽检比例的 el-input-number，用 setValue 或直接修改内部 input
    // 断言：changedKeys 包含 sample_rate，确认区显示
  });

  it('el-input-number 超范围时显示校验错误', async () => {
    // 前置：mock getParams 返回 buildParams()
    // 触发：设置证据截止为 99
    // 断言：显示「不能大于 10」，保存按钮禁用
  });
});
```

**Element Plus 组件测试注意事项：**
- mount 时 `global.plugins: [pinia, ElementPlus]`
- `el-input-number` 的值修改：找到内部 `input` 元素，`setValue` 后 `trigger('input')` 和 `trigger('change')`
- `el-checkbox` 勾选：`wrapper.find('.el-checkbox').trigger('click')` 或找到内部 input 后 `setValue(true)`
- `el-input textarea`：`wrapper.find('textarea').setValue('...')`

### 7.2 CalendarView.spec.ts

**保留现有用例（更新选择器）：**

| 现有用例名 | 更新内容 |
|---|---|
| `calendar page > renders month view with days` | 选择器改为 Element Plus 组件 |
| `calendar page > click day opens edit dialog and saves` | 弹窗从 `document.body` 查元素 |
| `calendar page > csv import shows errors` | 选择器改为 Element Plus 组件 |
| `calendar page > shows loading and error states with retry` | 选择器改为 Element Plus 组件 |

**新增用例：**

```typescript
describe('calendar page el-date-picker', () => {
  it('切换月份后重新加载数据', async () => {
    // 前置：mock getCalendarMonth 返回 2026-12 数据
    // 触发：打开 el-date-picker，选择 2026-11
    // 断言：getCalendarMonth 被调用，参数为 '2026-11'
  });
});

describe('calendar page el-dialog', () => {
  it('编辑弹窗中切换类型并保存', async () => {
    // 前置：mock getCalendarMonth 返回数据
    // 触发：点击日期格子，在弹窗中选「休息日」，点保存
    // 断言：updateCalendarDay 被调用，参数正确
  });
});
```

**Element Plus 组件测试注意事项：**
- mount 时 `global.plugins: [ElementPlus]`，`attachTo: document.body`
- **不要** stub Teleport（T-9 第 10 条）
- `el-dialog` 内容从 `document.body` 查询
- `el-date-picker` 月份选择：点击输入框打开面板，从 `document.body` 查面板中的月份选项
- `el-radio` 选择：`wrapper.find('input[type="radio"][value="rest"]').setValue(true)` 或找到对应 label 点击

---

## 8 明确不准动的地方

1. **`apps/web/src/api/**`**：params.ts、calendar.ts、client.ts 等全部不动，不新增 API 函数，不修改请求参数和返回字段。
2. **`apps/web/src/router/**`**：路由配置不动。
3. **`apps/web/src/stores/**`**：stores 不动。
4. **`apps/web/src/layout/**`**：布局不动。
5. **`components/base/**`、`components/form/**`**：手写组件文件本身不删、不改（其他页面还在用），只是本页不再引用。
6. **其他设置页**：不动。
7. **`apps/web/src/utils/confirm.ts`**：不动，直接使用。
8. **`apps/web/src/styles/tokens.css`**：不动，直接使用 CSS 变量。
9. **后端接口**：请求参数、返回字段、HTTP 方法、URL 全部不变。
10. **现有测试用例名**：不得改名、不得删除、不得 skip/only/todo。

---

## 9 DoD（每条可直接对照代码或命令判定）

1. **组件迁移**：`ParamsView.vue` 和 `CalendarView.vue` 中不再 import `components/base/**` 或 `components/form/**` 的任何组件；grep 确认无 `BaseButton`、`BaseModal`、`BaseToast`、`BaseLoading`、`BaseError`、`BaseEmpty`、`BaseTag`、`FormTextarea` 等引用。

2. **Element Plus 使用**：两个页面中使用了 `el-button`、`el-table`（ParamsView）、`el-input-number`（ParamsView）、`el-dialog`（CalendarView）、`el-date-picker`（CalendarView）、`el-tag`（CalendarView）、`el-radio-group`（CalendarView）、`el-skeleton`、`el-result`、`el-empty` 等组件；`ElMessage` 从 `'element-plus'` 导入。

3. **API 不变**：`git diff apps/web/src/api/` 为空；页面中无直接 `fetch` 调用。

4. **权限不变**：ParamsView 仍用 `hasPermission('config.admin')` 判断，无权限时显示 403 且不调用 `getParams`；CalendarView 无权限判断，所有角色可访问。

5. **按钮规则**：每个区域只有一个 `type="primary"` 按钮；无权限按钮用 `v-if` 隐藏；无灰色禁用按钮（除保存中/条件不满足的禁用）。

6. **弹窗规则**：无 `window.prompt` / `window.confirm` / `window.alert`；编辑弹窗用 `el-dialog`。

7. **测试通过**：`cd apps/web && npx vitest run src/views/settings/ParamsView.spec.ts src/views/settings/CalendarView.spec.ts` 全部通过，无 skip/only/todo。

8. **测试用例保留**：现有 spec 中所有 `it('...')` 名称在更新后的 spec 中仍存在，断言意图不变。

9. **样式规范**：两个页面的 `<style scoped>` 中只使用 CSS 变量（`var(--xxx)`），无硬编码色值（如 `#fff`、`rgb()` 等）。

10. **类型安全**：`npx vue-tsc --noEmit` 无新增类型错误。

11. **视觉验收**：总管在浏览器中以 5 个角色（张三 demo_boss、许国栋 hw_manager、林建华 hw_leader1、郑雅琴 hw_eng5、何晓琳 hw_sales）截图确认页面正常渲染，无样式错乱。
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

## 你上一轮写入、当前工作树中的文件（在此基础上修改，输出时仍给整文件）
### apps/web/src/views/settings/CalendarView.spec.ts
```
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import ElementPlus from 'element-plus';

vi.mock('../../api/calendar', () => ({
  getCalendarMonth: vi.fn(),
  updateCalendarDay: vi.fn(),
  importCalendarCsv: vi.fn(),
}));

import CalendarView from './CalendarView.vue';
import {
  getCalendarMonth,
  importCalendarCsv,
  updateCalendarDay,
} from '../../api/calendar';
import type { CalendarDay } from '../../api/calendar';

const mockedGet = vi.mocked(getCalendarMonth);
const mockedUpdate = vi.mocked(updateCalendarDay);
const mockedImport = vi.mocked(importCalendarCsv);

function decemberDays(): CalendarDay[] {
  return Array.from({ length: 31 }, (_, index) => {
    const dayNumber = index + 1;
    const day = `2026-12-${String(dayNumber).padStart(2, '0')}`;
    if (dayNumber === 6) return { day, kind: 'rest', note: null };
    if (dayNumber === 7) return { day, kind: 'adjust_work', note: '调休上班' };
    return { day, kind: 'work', note: null };
  });
}

function mountView() {
  return mount(CalendarView, {
    global: { plugins: [ElementPlus] },
    attachTo: document.body,
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedGet.mockResolvedValue({ month: '2026-12', days: decemberDays() });
  mockedUpdate.mockResolvedValue({
    day: '2026-12-01',
    kind: 'rest',
    note: null,
  });
  mockedImport.mockResolvedValue({
    imported: 2,
    errors: [{ line: 3, message: '日期格式错误' }],
  });
});

afterEach(() => {
  document.body.innerHTML = '';
});

describe('calendar page', () => {
  it('renders month view with days', async () => {
    const wrapper = mountView();
    await flushPromises();

    expect(wrapper.findAll('[data-day]')).toHaveLength(31);
    const first = wrapper.find('[data-day="2026-12-01"]');
    expect(first.text()).toContain('工作日');
    expect(wrapper.find('[data-day="2026-12-06"]').text()).toContain('休息日');
    expect(wrapper.find('[data-day="2026-12-07"]').text()).toContain('调休');
  });

  it('click day opens edit dialog and saves', async () => {
    const wrapper = mountView();
    await flushPromises();

    await wrapper.find('[data-day="2026-12-01"]').trigger('click');
    await flushPromises();
    expect(document.body.textContent).toContain('2026-12-01');

    const restRadio = document.body.querySelector(
      'input[type="radio"][value="rest"]',
    ) as HTMLInputElement;
    restRadio.checked = true;
    restRadio.dispatchEvent(new Event('change'));
    await flushPromises();

    const saveButton = Array.from(
      document.body.querySelectorAll('button'),
    ).find((button) => button.textContent?.includes('保存'));
    await saveButton?.dispatchEvent(new Event('click'));
    await flushPromises();

    expect(mockedUpdate).toHaveBeenCalledWith(
      '2026-12-01',
      'rest',
      undefined,
    );
    expect(mockedGet).toHaveBeenCalledTimes(2);
  });

  it('csv import shows errors', async () => {
    const wrapper = mountView();
    await flushPromises();

    const input = wrapper.find('input[type="file"]');
    const file = new File(['day,kind\n'], 'calendar.csv', { type: 'text/csv' });
    Object.defineProperty(input.element, 'files', {
      value: [file],
      configurable: true,
    });
    await input.trigger('change');
    await flushPromises();

    expect(mockedImport).toHaveBeenCalled();
    expect(document.body.textContent).toContain('导入 2 条');
    expect(document.body.textContent).toContain('第 3 行：日期格式错误');
  });

  it('shows loading and error states with retry', async () => {
    mockedGet.mockReturnValue(new Promise(() => undefined));
    const loading = mountView();
    expect(loading.text()).toContain('工作日历加载中');

    mockedGet.mockRejectedValue(new Error('boom'));
    const failed = mountView();
    await flushPromises();
    expect(failed.text()).toContain('加载工作日历失败');

    mockedGet.mockResolvedValue({ month: '2026-12', days: decemberDays() });
    const retryButton = Array.from(
      document.body.querySelectorAll('button'),
    ).find((button) => button.textContent?.includes('重试'));
    await retryButton?.dispatchEvent(new Event('click'));
    await flushPromises();
    expect(mockedGet).toHaveBeenCalled();
  });
});

describe('calendar page el-date-picker', () => {
  it('切换月份后重新加载数据', async () => {
    const wrapper = mountView();
    await flushPromises();

    const dateInput = wrapper.find('.el-date-editor input');
    await dateInput.setValue('2026-11');
    await dateInput.trigger('change');
    await flushPromises();

    expect(mockedGet).toHaveBeenCalledWith('2026-11');
  });
});

```

### apps/web/src/views/settings/CalendarView.vue
```
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { ApiError } from '../../api/client';
import {
  getCalendarMonth,
  importCalendarCsv,
  updateCalendarDay,
  type CalendarCsvImportResult,
  type CalendarDay,
  type CalendarKind,
} from '../../api/calendar';

const KIND_LABEL: Record<CalendarKind, string> = {
  work: '工作日',
  rest: '休息日',
  adjust_work: '调休',
};

const now = new Date();
const month = ref(now.toISOString().slice(0, 7));
const days = ref<CalendarDay[]>([]);
const loading = ref(true);
const error = ref('');
const saving = ref(false);
const importResult = ref<CalendarCsvImportResult | null>(null);
const importError = ref('');
const editVisible = ref(false);
const editingDay = ref<string | null>(null);
const editKind = ref<CalendarKind>('work');
const editNote = ref('');
const fileInput = ref<HTMLInputElement | null>(null);

const monthOptions = computed(() => {
  const [year, monthPart] = month.value.split('-').map(Number);
  const baseYear = Number.isFinite(year) ? (year as number) : now.getUTCFullYear();
  const baseMonth = Number.isFinite(monthPart) ? (monthPart as number) : 1;
  const options: string[] = [];
  for (let offset = -12; offset <= 12; offset += 1) {
    const date = new Date(Date.UTC(baseYear, baseMonth - 1 + offset, 1));
    options.push(date.toISOString().slice(0, 7));
  }
  return options;
});

function monthCells(): Array<{ day: string; kind: CalendarKind; note: string | null }> {
  const [year, monthPart] = month.value.split('-').map(Number);
  const total = new Date(Date.UTC(year ?? 2026, monthPart ?? 1, 0)).getUTCDate();
  const firstWeekday = new Date(
    Date.UTC(year ?? 2026, (monthPart ?? 1) - 1, 1),
  ).getUTCDay();
  const offset = (firstWeekday + 6) % 7;
  const byDay = new Map(days.value.map((day) => [day.day, day]));
  const cells: Array<{ day: string; kind: CalendarKind; note: string | null }> = [];
  for (let index = 0; index < offset; index += 1) {
    cells.push({ day: '', kind: 'work', note: null });
  }
  for (let dayNumber = 1; dayNumber <= total; dayNumber += 1) {
    const day = `${month.value}-${String(dayNumber).padStart(2, '0')}`;
    const stored = byDay.get(day);
    const weekday = new Date(
      Date.UTC(year ?? 2026, (monthPart ?? 1) - 1, dayNumber),
    ).getUTCDay();
    cells.push({
      day,
      kind: stored?.kind ?? (weekday === 0 || weekday === 6 ? 'rest' : 'work'),
      note: stored?.note ?? null,
    });
  }
  return cells;
}

const cells = computed(() => monthCells());

const hasData = computed(() => days.value.length > 0);

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载工作日历失败，请稍后重试';
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    const response = await getCalendarMonth(month.value);
    days.value = response.days;
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    loading.value = false;
  }
}

function openEdit(day: string): void {
  if (!day) return;
  editingDay.value = day;
  const stored = days.value.find((item) => item.day === day);
  editKind.value = stored?.kind ?? 'work';
  editNote.value = stored?.note ?? '';
  editVisible.value = true;
}

async function saveDay(): Promise<void> {
  if (!editingDay.value || saving.value) return;
  saving.value = true;
  error.value = '';
  try {
    await updateCalendarDay(
      editingDay.value,
      editKind.value,
      editNote.value.trim() || undefined,
    );
    editVisible.value = false;
    ElMessage.success('保存成功');
    await load();
  } catch (cause) {
    const msg = messageOf(cause);
    error.value = msg;
    ElMessage.error(msg);
  } finally {
    saving.value = false;
  }
}

async function handleFile(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  saving.value = true;
  importError.value = '';
  try {
    importResult.value = await importCalendarCsv(file);
    ElMessage.success(`导入 ${importResult.value.imported} 条`);
    await load();
  } catch (cause) {
    importError.value = messageOf(cause);
    ElMessage.error(importError.value);
  } finally {
    saving.value = false;
    input.value = '';
  }
}

function triggerFileSelect(): void {
  fileInput.value?.click();
}

onMounted(load);
</script>

<template>
  <section class="calendar-view">
    <header class="calendar-head">
      <div>
        <h1>工作日历</h1>
        <p class="calendar-subtitle">维护每日工作日、休息日与调休</p>
      </div>
      <div class="calendar-toolbar">
        <el-date-picker
          v-model="month"
          type="month"
          value-format="YYYY-MM"
          :clearable="false"
          size="small"
          @change="load"
        />
        <input
          ref="fileInput"
          type="file"
          accept=".csv"
          style="display: none"
          @change="handleFile"
        >
        <el-button size="small" :loading="saving" @click="triggerFileSelect">
          导入 CSV
        </el-button>
      </div>
    </header>

    <div v-if="importResult" class="import-result">
      <el-alert
        v-if="importResult.errors.length > 0"
        type="warning"
        :closable="false"
        show-icon
      >
        <template #title>
          <ul class="import-errors">
            <li v-for="item in importResult.errors" :key="item.line">
              第 {{ item.line }} 行：{{ item.message }}
            </li>
          </ul>
        </template>
      </el-alert>
      <p v-else class="import-summary">导入 {{ importResult.imported }} 条</p>
    </div>

    <el-alert
      v-if="importError"
      type="error"
      :title="importError"
      show-icon
      class="calendar-error"
    />

    <el-skeleton v-if="loading" :rows="8" animated class="calendar-skeleton" />

    <el-result
      v-else-if="error"
      icon="error"
      title="加载失败"
      :sub-title="error"
    >
      <template #extra>
        <el-button type="primary" size="small" @click="load">重试</el-button>
      </template>
    </el-result>

    <el-empty v-else-if="!hasData" description="暂无日历数据" />

    <template v-else>
      <div class="calendar-weekdays">
        <span v-for="weekday in ['一', '二', '三', '四', '五', '六', '日']" :key="weekday">
          周{{ weekday }}
        </span>
      </div>
      <div class="calendar-grid">
        <div
          v-for="(cell, index) in cells"
          :key="cell.day || `blank-${index}`"
          class="calendar-cell"
          :class="{
            'calendar-cell--blank': !cell.day,
            'calendar-cell--rest': cell.kind === 'rest',
            'calendar-cell--adjust': cell.kind === 'adjust_work',
          }"
          :data-day="cell.day || undefined"
          role="button"
          :tabindex="cell.day ? 0 : -1"
          @click="openEdit(cell.day)"
          @keydown.enter="openEdit(cell.day)"
        >
          <template v-if="cell.day">
            <span class="calendar-day-number">
              {{ Number(cell.day.slice(8, 10)) }}
            </span>
            <el-tag
              :type="cell.kind === 'work' ? 'success' : cell.kind === 'rest' ? 'info' : 'warning'"
              size="small"
              disable-transitions
            >
              {{ KIND_LABEL[cell.kind] }}
            </el-tag>
            <span v-if="cell.note" class="calendar-note">{{ cell.note }}</span>
          </template>
        </div>
      </div>
    </template>

    <el-dialog
      v-model="editVisible"
      title="编辑日期"
      width="360px"
      append-to-body
    >
      <div class="day-form">
        <p class="day-form-date">{{ editingDay }}</p>
        <el-radio-group v-model="editKind">
          <el-radio value="work">工作日</el-radio>
          <el-radio value="rest">休息日</el-radio>
          <el-radio value="adjust_work">调休</el-radio>
        </el-radio-group>
        <el-input
          v-model="editNote"
          type="textarea"
          :rows="2"
          placeholder="备注（可选）"
        />
        <div class="day-form-actions">
          <el-button size="small" @click="editVisible = false">取消</el-button>
          <el-button
            type="primary"
            size="small"
            :loading="saving"
            @click="saveDay"
          >
            保存
          </el-button>
        </div>
      </div>
    </el-dialog>
  </section>
</template>

<style scoped>
.calendar-view {
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.calendar-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.calendar-head h1 {
  font-size: 20px;
  font-weight: 600;
  color: var(--fg);
}

.calendar-subtitle {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--muted);
}

.calendar-toolbar {
  display: flex;
  align-items: center;
  gap: 8px;
}

.import-result {
  font-size: 11px;
}

.import-errors {
  margin: 0;
  padding-left: 16px;
  color: var(--state-warn);
  font-size: 10.5px;
  list-style: disc;
}

.import-summary {
  color: var(--fg-2);
}

.calendar-error {
  margin-top: 4px;
}

.calendar-skeleton {
  padding: var(--space-3);
}

.calendar-weekdays,
.calendar-grid {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 4px;
}

.calendar-weekdays {
  font-size: 10.5px;
  color: var(--muted);
  text-align: center;
}

.calendar-cell {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 3px;
  min-height: 70px;
  padding: 6px;
  border: 1px solid var(--border);
  border-radius: var(--r-sm);
  background: var(--surface);
  color: var(--fg-2);
  text-align: left;
  cursor: pointer;
  transition: border-color var(--motion-fast) var(--ease);
}

.calendar-cell:hover:not(.calendar-cell--blank) {
  border-color: var(--accent-border);
}

.calendar-cell:focus-visible {
  outline: var(--focus);
  outline-offset: 2px;
}

.calendar-cell--blank {
  border-color: transparent;
  background: transparent;
  cursor: default;
}

.calendar-cell--rest {
  background: var(--surface-2);
}

.calendar-cell--adjust {
  border-color: var(--warn-border);
}

.calendar-day-number {
  font-family: var(--font-mono);
  font-size: 11px;
  color: var(--fg);
}

.calendar-note {
  overflow: hidden;
  max-width: 100%;
  font-size: 9.5px;
  color: var(--muted);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.day-form {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.day-form-date {
  font-family: var(--font-mono);
  font-size: 11.5px;
  color: var(--muted);
}

.day-form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 6px;
}
</style>

```

### apps/web/src/views/settings/ParamsView.spec.ts
```
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import ElementPlus from 'element-plus';

vi.mock('../../api/params', () => ({
  getParams: vi.fn(),
  updateParams: vi.fn(),
}));

import ParamsView from './ParamsView.vue';
import { getParams, updateParams } from '../../api/params';
import type { ParamsResponse } from '../../api/params';
import { useSessionStore } from '../../stores/session';

const mockedGet = vi.mocked(getParams);
const mockedUpdate = vi.mocked(updateParams);

function buildParams(): ParamsResponse {
  return {
    effectiveMonth: '2026-12',
    nextEffectiveMonth: '2027-01',
    groups: [
      {
        key: 'target',
        label: '目标',
        params: [
          {
            key: 'a_target',
            label: 'A 类目标分',
            value: '{"engineer":45}',
            editable: false,
          },
        ],
      },
      {
        key: 'window',
        label: '窗口',
        params: [
          {
            key: 'evidence_deadline_days',
            label: '证据截止',
            value: 3,
            unit: '工作日',
            min: 1,
            max: 10,
            step: 1,
            isWindow: true,
            editable: true,
          },
          {
            key: 'acceptance_window_days',
            label: '验收窗口',
            value: 5,
            unit: '工作日',
            min: 1,
            max: 10,
            step: 1,
            isWindow: true,
            editable: true,
          },
          {
            key: 'settlement_publish_day',
            label: '结算日',
            value: 5,
            unit: '工作日',
            min: 1,
            max: 10,
            step: 1,
            isWindow: true,
            editable: true,
          },
          {
            key: 'appeal_window_days',
            label: '申诉窗口',
            value: 3,
            unit: '工作日',
            min: 1,
            max: 10,
            step: 1,
            isWindow: true,
            editable: true,
          },
        ],
      },
      {
        key: 'sample',
        label: '抽检',
        params: [
          {
            key: 'sample_rate',
            label: '抽检比例',
            value: 0.2,
            min: 0,
            max: 1,
            step: 0.05,
            editable: true,
          },
        ],
      },
      {
        key: 'cross_month',
        label: '跨月',
        params: [
          {
            key: 'cross_month_cap',
            label: '跨月预分上限',
            value: 0.8,
            min: 0,
            max: 1,
            step: 0.05,
            editable: true,
          },
        ],
      },
      {
        key: 'buffer',
        label: '缓冲',
        params: [
          {
            key: 'buffer_rate',
            label: '缓冲比例',
            value: 0.1,
            min: 0,
            max: 1,
            step: 0.05,
            editable: true,
          },
        ],
      },
      {
        key: 'cycle_change',
        label: '周期变更',
        params: [
          {
            key: 'cycle_change_max_count',
            label: '周期变更最多次数',
            value: 3,
            min: 1,
            max: 10,
            step: 1,
            editable: true,
          },
        ],
      },
    ],
  };
}

function mountView(permissions: string[] = ['config.admin']) {
  const pinia = createPinia();
  setActivePinia(pinia);
  useSessionStore().$patch({ permissions });
  return mount(ParamsView, {
    global: { plugins: [pinia, ElementPlus] },
  });
}

function saveButton(wrapper: ReturnType<typeof mount>) {
  return wrapper
    .findAll('button')
    .find((button) => button.text().includes('保存修改'));
}

async function setParamValue(wrapper: ReturnType<typeof mount>, key: string, value: string) {
  const input = wrapper.find(`[data-testid="param-${key}"] input`);
  await input.setValue(value);
  await input.trigger('input');
  await input.trigger('change');
  await flushPromises();
}

async function checkCheckbox(wrapper: ReturnType<typeof mount>) {
  const checkbox = wrapper.find('.el-checkbox');
  await checkbox.trigger('click');
  await flushPromises();
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedGet.mockResolvedValue(buildParams());
  mockedUpdate.mockResolvedValue({ versionNo: 2, effectiveMonth: '2027-01' });
});

afterEach(() => {
  document.body.innerHTML = '';
});

describe('params page', () => {
  it('渲染六个分组与下月生效提示，修改需原因和二次确认', async () => {
    const wrapper = mountView();
    await flushPromises();

    for (const label of ['目标', '窗口', '抽检', '跨月', '缓冲', '周期变更']) {
      expect(wrapper.text()).toContain(label);
    }
    expect(wrapper.text()).toContain('修改将于 2027-01 生效');
    expect(saveButton(wrapper)).toBeUndefined();

    await setParamValue(wrapper, 'sample_rate', '0.3');
    expect(wrapper.text()).toContain('修改原因');
    expect(wrapper.text()).toContain('我确认修改规则参数，将于下月生效');
    expect(saveButton(wrapper)?.attributes('disabled')).toBeDefined();

    const reason = wrapper.find('textarea');
    await reason.setValue('调整抽检比例以覆盖更多样本');
    await checkCheckbox(wrapper);
    expect(saveButton(wrapper)?.attributes('disabled')).toBeUndefined();

    await saveButton(wrapper)?.trigger('click');
    await flushPromises();
    expect(mockedUpdate).toHaveBeenCalledWith({
      changes: [{ key: 'sample_rate', value: 0.3 }],
      reason: '调整抽检比例以覆盖更多样本',
      confirm: true,
    });
  });

  it('窗口参数可编辑，超范围报错且保存禁用', async () => {
    const wrapper = mountView();
    await flushPromises();

    for (const label of ['证据截止', '验收窗口', '结算日', '申诉窗口']) {
      const input = wrapper.find(`[data-testid="param-${label === '证据截止' ? 'evidence_deadline_days' : label === '验收窗口' ? 'acceptance_window_days' : label === '结算日' ? 'settlement_publish_day' : 'appeal_window_days'}"] input`);
      expect(input.exists()).toBe(true);
      expect(wrapper.text()).toContain('范围：1-10 工作日');
    }

    await setParamValue(wrapper, 'evidence_deadline_days', '99');
    await setParamValue(wrapper, 'sample_rate', '0.3');
    const reason = wrapper.find('textarea');
    await reason.setValue('调整证据截止窗口为合法范围');
    await checkCheckbox(wrapper);
    expect(wrapper.text()).toContain('不能大于 10');
    expect(saveButton(wrapper)?.attributes('disabled')).toBeDefined();

    await setParamValue(wrapper, 'evidence_deadline_days', '7');
    expect(wrapper.text()).not.toContain('不能大于 10');
    expect(saveButton(wrapper)?.attributes('disabled')).toBeUndefined();
  });

  it('无 config.admin 权限显示 403', async () => {
    const wrapper = mountView([]);
    await flushPromises();
    expect(wrapper.text()).toContain('无权限配置规则参数');
  });
});

describe('window params form', () => {
  it('窗口参数显示范围提示且全部可编辑', async () => {
    const wrapper = mountView();
    await flushPromises();
    const windowLabels = ['证据截止', '验收窗口', '结算日', '申诉窗口'];
    const keys = ['evidence_deadline_days', 'acceptance_window_days', 'settlement_publish_day', 'appeal_window_days'];
    for (let i = 0; i < windowLabels.length; i += 1) {
      const input = wrapper.find(`[data-testid="param-${keys[i]}"] input`);
      expect(input.exists()).toBe(true);
    }
    expect(wrapper.findAll('.param-range')).toHaveLength(windowLabels.length);
  });
});

describe('params page el-input-number', () => {
  it('el-input-number 修改值后触发变更检测', async () => {
    const wrapper = mountView();
    await flushPromises();
    await setParamValue(wrapper, 'sample_rate', '0.3');
    expect(wrapper.text()).toContain('修改原因');
  });

  it('el-input-number 超范围时显示校验错误', async () => {
    const wrapper = mountView();
    await flushPromises();
    await setParamValue(wrapper, 'evidence_deadline_days', '99');
    expect(wrapper.text()).toContain('不能大于 10');
  });
});

```

### apps/web/src/views/settings/ParamsView.vue
```
<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { usePermission } from '../../composables/usePermission';
import { ApiError } from '../../api/client';
import {
  getParams,
  updateParams,
  type ParamItem,
  type ParamsResponse,
} from '../../api/params';

const { hasPermission } = usePermission();
const canManage = computed(() => hasPermission('config.admin'));

const data = ref<ParamsResponse | null>(null);
const loading = ref(true);
const error = ref('');
const saving = ref(false);
const edits = reactive<Record<string, number | undefined>>({});
const originals = reactive<Record<string, number>>({});
const reason = ref('');
const confirmed = ref(false);

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载参数失败，请稍后重试';
}

function isObjectParam(item: ParamItem): boolean {
  return item.editable === false;
}

function precisionOf(item: ParamItem): number {
  return item.step !== undefined && item.step < 1 ? 2 : 0;
}

function paramError(item: ParamItem): string {
  if (isObjectParam(item)) return '';
  const value = edits[item.key];
  if (value === undefined || value === null || !Number.isFinite(value)) {
    return '请输入数字';
  }
  if (item.min !== undefined && value < item.min) {
    return `不能小于 ${item.min}`;
  }
  if (item.max !== undefined && value > item.max) {
    return `不能大于 ${item.max}`;
  }
  if (item.step !== undefined && item.step > 0) {
    const steps = (value - (item.min ?? 0)) / item.step;
    if (Math.abs(steps - Math.round(steps)) > 1e-9) {
      return `需按 ${item.step} 步进`;
    }
  }
  return '';
}

const allParams = computed<ParamItem[]>(
  () => data.value?.groups.flatMap((group) => group.params) ?? [],
);

const changedKeys = computed(() =>
  allParams.value
    .filter((item) => !isObjectParam(item))
    .filter((item) => {
      const original = originals[item.key];
      const current = edits[item.key];
      return (
        original !== undefined &&
        current !== undefined &&
        Number.isFinite(current) &&
        current !== original
      );
    })
    .map((item) => item.key),
);

const hasInvalid = computed(() =>
  allParams.value.some((item) => paramError(item) !== ''),
);

const canSave = computed(
  () =>
    changedKeys.value.length > 0 &&
    reason.value.trim().length >= 10 &&
    confirmed.value &&
    !hasInvalid.value &&
    !saving.value,
);

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    const response = await getParams();
    data.value = response;
    for (const item of response.groups.flatMap((group) => group.params)) {
      if (!isObjectParam(item)) {
        edits[item.key] = Number(item.value);
        originals[item.key] = Number(item.value);
      }
    }
    if (response.groups.length === 0) {
      data.value = { ...response, groups: [] };
    }
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    loading.value = false;
  }
}

async function save(): Promise<void> {
  if (!canSave.value) return;
  saving.value = true;
  error.value = '';
  try {
    await updateParams({
      changes: changedKeys.value.map((key) => ({
        key,
        value: edits[key] ?? 0,
      })),
      reason: reason.value.trim(),
      confirm: true,
    });
    ElMessage.success('保存成功，将于下月生效');
    reason.value = '';
    confirmed.value = false;
    await load();
  } catch (cause) {
    const msg = messageOf(cause);
    error.value = msg;
    ElMessage.error(msg);
  } finally {
    saving.value = false;
  }
}

onMounted(() => {
  if (canManage.value) {
    load();
  } else {
    loading.value = false;
  }
});
</script>

<template>
  <section class="params-view">
    <header class="params-head">
      <div>
        <h1>规则参数</h1>
        <p v-if="data" class="params-subtitle">
          当前生效月份 {{ data.effectiveMonth }} ·
          修改将于 {{ data.nextEffectiveMonth }} 生效
        </p>
      </div>
    </header>

    <el-result
      v-if="!canManage"
      icon="warning"
      title="无权限配置规则参数（403）"
      sub-title="您没有 config.admin 权限"
    />

    <el-skeleton v-else-if="loading" :rows="8" animated class="params-skeleton" />

    <el-result
      v-else-if="error && !data"
      icon="error"
      title="加载失败"
      :sub-title="error"
    >
      <template #extra>
        <el-button type="primary" size="small" @click="load">重试</el-button>
      </template>
    </el-result>

    <el-empty v-else-if="!data || data.groups.length === 0" description="暂无参数配置" />

    <template v-else>
      <section
        v-for="group in data.groups"
        :key="group.key"
        class="param-group"
      >
        <h2>{{ group.label }}</h2>
        <el-table :data="group.params" :show-header="false" size="small">
          <el-table-column label="参数" min-width="220">
            <template #default="{ row }">
              <div class="param-meta">
                <span class="param-label">{{ row.label }}</span>
                <span v-if="row.description" class="param-desc">
                  {{ row.description }}
                </span>
              </div>
            </template>
          </el-table-column>
          <el-table-column label="范围" min-width="160">
            <template #default="{ row }">
              <span v-if="row.isWindow" class="param-range">
                范围：{{ row.min ?? '—' }}-{{ row.max ?? '—' }}
                {{ row.unit ?? '' }}
              </span>
            </template>
          </el-table-column>
          <el-table-column label="值" width="240">
            <template #default="{ row }">
              <div
                v-if="!isObjectParam(row)"
                class="param-control"
                :data-testid="`param-${row.key}`"
              >
                <el-input-number
                  v-model="edits[row.key]"
                  :min="row.min"
                  :max="row.max"
                  :step="row.step"
                  :precision="precisionOf(row)"
                  size="small"
                  :aria-label="row.label"
                />
                <span v-if="row.unit" class="param-unit">{{ row.unit }}</span>
              </div>
              <el-tag v-else size="small" type="info" class="param-static">
                {{ row.value }}
              </el-tag>
              <div v-if="paramError(row)" class="param-error">
                {{ paramError(row) }}
              </div>
            </template>
          </el-table-column>
        </el-table>
      </section>

      <el-alert
        v-if="error"
        type="error"
        :title="error"
        show-icon
        class="params-error"
      />

      <section v-if="changedKeys.length > 0" class="params-confirm">
        <el-input
          v-model="reason"
          type="textarea"
          :rows="3"
          placeholder="请输入修改原因（至少 10 个字）"
        />
        <div
          v-if="reason.trim().length > 0 && reason.trim().length < 10"
          class="param-error"
        >
          修改原因至少 10 个字
        </div>
        <el-checkbox v-model="confirmed">
          我确认修改规则参数，将于下月生效
        </el-checkbox>
        <div class="params-actions">
          <el-button
            type="primary"
            size="small"
            :disabled="!canSave"
            :loading="saving"
            @click="save"
          >
            保存修改
          </el-button>
        </div>
      </section>
    </template>
  </section>
</template>

<style scoped>
.params-view {
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.params-head h1 {
  font-size: 20px;
  font-weight: 600;
  color: var(--fg);
}

.params-subtitle {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--muted);
}

.params-skeleton {
  padding: var(--space-3);
}

.param-group {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.param-group h2 {
  font-size: 12px;
  font-weight: 600;
  color: var(--fg);
}

.param-meta {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.param-label {
  font-size: 11.5px;
  color: var(--fg);
}

.param-desc {
  font-size: 10px;
  color: var(--muted);
}

.param-range {
  font-size: 10px;
  color: var(--muted);
}

.param-control {
  display: flex;
  align-items: center;
  gap: 6px;
}

.param-unit {
  font-size: 10px;
  color: var(--muted);
  white-space: nowrap;
}

.param-static {
  max-width: 100%;
  overflow: hidden;
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--muted);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.param-error,
.params-error {
  font-size: 10px;
  color: var(--state-danger);
}

.params-error {
  margin-top: 8px;
}

.params-confirm {
  display: flex;
  flex-direction: column;
  gap: 7px;
  padding: 11px;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.params-actions {
  display: flex;
  justify-content: flex-end;
}
</style>

```

## 上一轮审核意见与检查报错（必须全部解决）
- [P0] apps/web/src/views/settings/ParamsView.vue：typecheck 失败：el-table-column 的 #default 插槽参数 row 被推断为 DefaultRow 类型，但代码将其作为 ParamItem 使用，导致 TS2345 错误。 → 在 el-table-column 的 #default 插槽中显式声明 row 类型为 ParamItem，例如 `#default="{ row }: { row: ParamItem }"`，或使用类型断言 `(row as ParamItem)`。
- [P0] apps/web/src/views/settings/CalendarView.vue：lint 失败：monthOptions 计算属性被赋值但从未使用，导致 @typescript-eslint/no-unused-vars 错误。 → 删除未使用的 monthOptions 计算属性，或在模板中使用它（当前已改用 el-date-picker，应直接删除）。
- [P0] apps/web/src/views/settings/ParamsView.spec.ts：测试失败：新增的 el-input-number 用例中，setParamValue 通过 input.setValue 设置值，但 el-input-number 内部 input 的 setValue 可能不触发 v-model 更新，导致修改原因、校验错误等断言失败。 → 改用 el-input-number 组件的原生事件或直接操作组件实例的 modelValue，例如 `wrapper.findComponent({ name: 'ElInputNumber' }).vm.$emit('update:modelValue', 0.3)`，或使用 `wrapper.find('[data-testid="param-sample_rate"] input').setValue('0.3')` 后触发 `input` 和 `change` 事件（需确认 el-input-number 的事件机制）。
- [P0] apps/web/src/views/settings/CalendarView.spec.ts：测试失败：shows loading and error states with retry 用例中，期望文本包含 '工作日历加载中'，但实际渲染为 el-skeleton，无该文本；切换月份用例中，el-date-picker 的 change 事件未正确触发或参数传递错误。 → 更新测试断言以匹配 el-skeleton 的加载状态（例如检查 .el-skeleton 存在），或为 el-skeleton 添加 aria-label/文本；切换月份用例需正确模拟 el-date-picker 的 change 事件，确保 getCalendarMonth 被调用且参数为 '2026-11'。
- [P1] apps/web/src/views/settings/ParamsView.spec.ts：测试文件被修改：新增了多个测试用例并修改了现有用例的交互方式（如 setParamValue、checkCheckbox），但部分修改导致原有用例失败（如 '渲染六个分组与下月生效提示' 期望包含 '修改原因' 但实际未渲染）。 → 确保修改后的测试与实现一致：检查 el-input-number 的 v-model 绑定是否正确，以及修改原因输入框是否在 changedKeys.length > 0 时正确显示。
- [P1] apps/web/src/views/settings/CalendarView.spec.ts：测试文件被修改：将 Teleport stub 替换为 ElementPlus 插件并 attachTo document.body，但部分用例仍使用 wrapper.text() 断言，而 Element Plus 组件可能将内容渲染到 body 导致断言失败。 → 统一使用 document.body.textContent 进行断言，或确保所有断言都针对正确的 DOM 范围。
- [检查失败] lint：
```
【关键报错行】
  34:7  error  'monthOptions' is assigned a value but never used  @typescript-eslint/no-unused-vars
✖ 14 problems (1 error, 13 warnings)
  0 errors and 1 warning potentially fixable with the `--fix` option.
 ELIFECYCLE  Command failed with exit code 1.
【输出末尾】
  38:44  warning  There is more than one component in this file  vue/one-component-per-file

/workspace/projects/rd-ep-b/apps/web/src/views/settings/CalendarView.vue
  34:7  error  'monthOptions' is assigned a value but never used  @typescript-eslint/no-unused-vars

/workspace/projects/rd-ep-b/apps/web/src/views/support/SupportDetailView.spec.ts
  33:40  warning  There is more than one component in this file  vue/one-component-per-file
  44:44  warning  There is more than one component in this file  vue/one-component-per-file
  51:44  warning  There is more than one component in this file  vue/one-component-per-file
  59:38  warning  There is more than one component in this file  vue/one-component-per-file

✖ 14 problems (1 error, 13 warnings)
  0 errors and 1 warning potentially fixable with the `--fix` option.

 ELIFECYCLE  Command failed with exit code 1.
```
- [检查失败] typecheck：
```
【关键报错行】
src/views/settings/ParamsView.vue(211,38): error TS2345: Argument of type 'DefaultRow' is not assignable to parameter of type 'ParamItem'.
src/views/settings/ParamsView.vue(220,43): error TS2345: Argument of type 'DefaultRow' is not assignable to parameter of type 'ParamItem'.
src/views/settings/ParamsView.vue(229,37): error TS2345: Argument of type 'DefaultRow' is not assignable to parameter of type 'ParamItem'.
src/views/settings/ParamsView.vue(230,31): error TS2345: Argument of type 'DefaultRow' is not assignable to parameter of type 'ParamItem'.
 ERR_PNPM_RECURSIVE_RUN_FIRST_FAIL  @rdw/web@0.0.0 typecheck: `vue-tsc --noEmit -p tsconfig.json`
【输出末尾】
> @rdw/web@0.0.0 typecheck /workspace/projects/rd-ep-b/apps/web
> vue-tsc --noEmit -p tsconfig.json

src/views/settings/ParamsView.vue(211,38): error TS2345: Argument of type 'DefaultRow' is not assignable to parameter of type 'ParamItem'.
  Type 'DefaultRow' is missing the following properties from type 'ParamItem': key, label, value
src/views/settings/ParamsView.vue(220,43): error TS2345: Argument of type 'DefaultRow' is not assignable to parameter of type 'ParamItem'.
  Type 'DefaultRow' is missing the following properties from type 'ParamItem': key, label, value
src/views/settings/ParamsView.vue(229,37): error TS2345: Argument of type 'DefaultRow' is not assignable to parameter of type 'ParamItem'.
  Type 'DefaultRow' is missing the following properties from type 'ParamItem': key, label, value
src/views/settings/ParamsView.vue(230,31): error TS2345: Argument of type 'DefaultRow' is not assignable to parameter of type 'ParamItem'.
  Type 'DefaultRow' is missing the following properties from type 'ParamItem': key, label, value
/workspace/projects/rd-ep-b/apps/web:
 ERR_PNPM_RECURSIVE_RUN_FIRST_FAIL  @rdw/web@0.0.0 typecheck: `vue-tsc --noEmit -p tsconfig.json`
Exit status 2
```
- [检查失败] test：
```
【关键报错行】
 ❯ src/views/settings/CalendarView.spec.ts (5 tests | 2 failed) 739ms
   ✓ calendar page > csv import shows errors 132ms
   × calendar page > shows loading and error states with retry 51ms
     → expected '工作日历维护每日工作日、休息日与调休 导入 CSV' to contain '工作日历加载中'
   × calendar page el-date-picker > 切换月份后重新加载数据 144ms
     → expected "spy" to be called with arguments: [ '2026-11' ]
 ❯ src/views/settings/ParamsView.spec.ts (6 tests | 4 failed) 939ms
   × params page > 渲染六个分组与下月生效提示，修改需原因和二次确认 409ms
     → expected '规则参数 当前生效月份 2026-12 · 修改将于 2027-01 生效…' to contain '修改原因'
   × params page > 窗口参数可编辑，超范围报错且保存禁用 185ms
     → expected '规则参数 当前生效月份 2026-12 · 修改将于 2027-01 生效…' to contain '不能大于 10'
   × params page el-input-number > el-input-number 修改值后触发变更检测 141ms
   × params page el-input-number > el-input-number 超范围时显示校验错误 86ms
 Test Files  2 failed | 60 passed (62)
      Tests  6 failed | 374 passed (380)
 ERR_PNPM_RECURSIVE_RUN_FIRST_FAIL  @rdw/web@0.0.0 test: `vitest run --passWithNoTests`
[Vue warn]: Invalid event arguments: event validation failed for event "click".
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 6 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  src/views/settings/CalendarView.spec.ts > calendar page > shows loading and error states with retry
AssertionError: expected '工作日历维护每日工作日、休息日与调休 导入 CSV' to contain '工作日历加载中'
Expected: "工作日历加载中"
    122|     mockedGet.mockRejectedValue(new Error('boom'));
 FAIL  src/views/settings/CalendarView.spec.ts > calendar page el-date-picker > 切换月份后重新加载数据
AssertionError: expected "spy" to be called with arguments: [ '2026-11' ]
 FAIL  src/views/settings/ParamsView.spec.ts > params page > 渲染六个分组与下月生效提示，修改需原因和二次确认
AssertionError: expected '规则参数 当前生效月份 2026-12 · 修改将于 2027-01 生效…' to contain '修改原因'
Expected: "修改原因"
 FAIL  src/views/settings/ParamsView.spec.ts > params page > 窗口参数可编辑，超范围报错且保存禁用
AssertionError: expected '规则参数 当前生效月份 2026-12 · 修改将于 2027-01 生效…' to contain '不能大于 10'
Expected: "不能大于 10"
 FAIL  src/views/settings/ParamsView.spec.ts > params page el-input-number > el-input-number 修改值后触发变更检测
 FAIL  src/views/settings/ParamsView.spec.ts > params page el-input-number > el-input-number 超范围时显示校验错误
【输出末尾】
 FAIL  src/views/settings/ParamsView.spec.ts > params page el-input-number > el-input-number 超范围时显示校验错误
AssertionError: expected '规则参数 当前生效月份 2026-12 · 修改将于 2027-01 生效…' to contain '不能大于 10'

Expected: "不能大于 10"
Received: "规则参数 当前生效月份 2026-12 · 修改将于 2027-01 生效 目标A 类目标分{"engineer":45}窗口证据截止 范围：1-10 工作日工作日验收窗口 范围：1-10 工作日工作日结算日 范围：1-10 工作日工作日申诉窗口 范围：1-10 工作日工作日抽检抽检比例跨月跨月预分上限缓冲缓冲比例周期变更周期变更最多次数 我确认修改规则参数，将于下月生效  保存修改"

 ❯ src/views/settings/ParamsView.spec.ts:275:28
    273|     await flushPromises();
    274|     await setParamValue(wrapper, 'evidence_deadline_days', '99');
    275|     expect(wrapper.text()).toContain('不能大于 10');
       |                            ^
    276|   });
    277| });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[6/6]⎯
```
- [扫描] apps/web/src/views/settings/CalendarView.spec.ts：innerHTML=
- [扫描] apps/web/src/views/settings/ParamsView.spec.ts：innerHTML=
- [扫描] docs/runs/EP-18/r0-frontend-prompt.md：v-html
- [扫描] docs/runs/EP-18/r0-frontend-response.md：innerHTML=

## 再说一遍
只做本任务；只写允许范围内的文件；按输出格式先给 ```json 元信息再给 <<<FILE>>> 块。