# EP-01 第 1 轮 frontend 提示词（2026-12-15 19:29:37 北京时间）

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

## 任务 EP-01 EP-01 工作台首页按设计稿 P-02 迁移到 Element Plus（含销售首页补内容）

模型档位：pro

## 文件范围（硬性规则）
- 可写（只有这些）：
  - apps/web/src/views/DashboardView.vue
  - apps/web/src/views/DashboardView.spec.ts
  - apps/web/src/components/dashboard/**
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
- D1 首页五角色均使用 Element Plus 组件，不再引用手写 Base* 组件　〔验证：审阅/测试〕
- D2 销售首页有支持单与内容需求最近 5 条及两个快捷按钮，且无分数/验收/结算入口　〔验证：审阅/测试〕
- D3 加载/空/错误三态齐全，错误可重试　〔验证：审阅/测试〕
- D4 lint/typecheck/test/build 全绿，已有用例不删　〔验证：审阅/测试〕
通用：pnpm lint/typecheck/test/build 全绿；无 any/@ts-ignore；无密钥；SQL 参数化；写入范围外零改动。

## 允许写入范围
- apps/web/src/views/DashboardView.vue
- apps/web/src/views/DashboardView.spec.ts
- apps/web/src/components/dashboard/**

## 具体要求
严格按 docs/specs/EP-01.md 实现（product 角色编写、总管审核）。参考资料与公共约定见 docs/design/ep-migration.md。页面必须使用 Element Plus（main.ts 已全量注册，confirm 工具在 apps/web/src/utils/confirm.ts）。若规格与上下文中的实际代码不一致，以实际代码为准并在 concerns 里说明。只写允许范围内的文件，已有测试用例名不得删除，不用 any/@ts-ignore/v-html/window.prompt/window.confirm。 【外框已换成 pure-admin-thin 模板（12/15 17:47 用户决定，见 docs/plan.md §19）：规格里说的 AppShell/外框指 apps/web/src/layout/** 与 src/router/**、src/store/**，一律不准动；页面路由为 /dashboard、/my-work 等，顶部面包屑和标签页由模板提供，页面内容区只写自己的标题行与内容；颜色用 CSS 变量，主色 indigo。】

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
### apps/web/src/views/DashboardView.vue
```
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import {
  CircleCheck,
  DataAnalysis,
  Money,
  Plus,
} from '@element-plus/icons-vue';
import RoleMetrics from '../components/dashboard/RoleMetrics.vue';
import TodoCard from '../components/dashboard/TodoCard.vue';
import TaskListCard from '../components/dashboard/TaskListCard.vue';
import RealtimeScoreCard from '../components/dashboard/RealtimeScoreCard.vue';
import TeamProgressCard from '../components/dashboard/TeamProgressCard.vue';
import SalesHomeCard from '../components/dashboard/SalesHomeCard.vue';
import { getDashboard, type DashboardData } from '../api/dashboard';
import { getMyPoints, type MyPoints } from '../api/points';
import { ApiError } from '../api/client';
import { usePermission } from '../composables/usePermission';
import { useSessionStore } from '../stores/session';

const sessionStore = useSessionStore();
const { hasPermission } = usePermission();

const loading = ref(true);
const error = ref('');
const forbidden = ref(false);
const data = ref<DashboardData | null>(null);
const points = ref<MyPoints | null>(null);

const role = computed(() => {
  if (sessionStore.roles.includes('sales_ops')) return 'sales_ops';
  if (sessionStore.roles.includes('boss')) return 'boss';
  if (sessionStore.roles.includes('manager')) return 'manager';
  if (sessionStore.roles.includes('group_leader')) return 'group_leader';
  return 'engineer';
});

const canViewPoints = computed(() => hasPermission('points.view'));
const showRealtime = computed(() => role.value !== 'sales_ops');
const showTeamProgress = computed(
  () => role.value === 'manager' || role.value === 'boss',
);
const canReviewAcceptance = computed(
  () => role.value !== 'sales_ops' && hasPermission('acceptance.review'),
);
const canViewSettlement = computed(
  () =>
    role.value !== 'sales_ops' &&
    (hasPermission('settlement.view') || hasPermission('settlement.manage')),
);

const displayName = computed(() => sessionStore.user?.displayName ?? '同事');
const currentMonthLabel = currentMonthText();

const roleDescription = computed(() => {
  switch (role.value) {
    case 'manager':
    case 'boss':
      return '处理待验收事项，并查看团队本月进度。';
    case 'sales_ops':
      return '跟进支持单与内容需求。';
    default:
      return '查看本月任务与积分进度。';
  }
});

function currentMonthText(): string {
  const now = new Date();
  const year = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
  }).format(now);
  const month = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    month: 'long',
  }).format(now);
  return `${year} ${month}`;
}

function errorMessage(cause: unknown): string {
  if (cause instanceof ApiError) {
    return cause.message;
  }
  return '加载工作台失败，请稍后重试';
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  forbidden.value = false;
  try {
    const dashboard = await getDashboard();
    data.value = dashboard;

    if (role.value !== 'sales_ops' && canViewPoints.value) {
      try {
        points.value = await getMyPoints();
      } catch (cause) {
        if (cause instanceof ApiError && cause.status === 403) {
          points.value = null;
        } else {
          throw cause;
        }
      }
    } else {
      points.value = null;
    }
  } catch (cause) {
    if (cause instanceof ApiError && cause.status === 403) {
      forbidden.value = true;
    } else {
      error.value = errorMessage(cause);
    }
  } finally {
    loading.value = false;
  }
}

onMounted(load);
</script>

<template>
  <section class="dashboard">
    <header class="page-head">
      <div class="page-head-main">
        <div class="page-title-row">
          <h1>早上好，{{ displayName }}</h1>
          <span class="month-badge">{{ currentMonthLabel }}</span>
        </div>
        <p class="page-desc">{{ roleDescription }}</p>
      </div>
      <el-button type="primary" :icon="Plus" tag="a" href="/tasks/new">
        新建任务
      </el-button>
    </header>

    <el-skeleton v-if="loading" :rows="8" animated />

    <el-empty
      v-else-if="forbidden"
      data-testid="dashboard-forbidden"
      description="没有查看工作台的权限"
    />

    <el-alert
      v-else-if="error"
      type="error"
      :title="error"
      show-icon
      :closable="false"
    >
      <el-button size="small" data-testid="dashboard-retry" @click="load">
        重试
      </el-button>
    </el-alert>

    <template v-else-if="data">
      <RoleMetrics :metrics="data.metrics" :role="role" />

      <div v-if="role === 'sales_ops'" class="dashboard-sales">
        <SalesHomeCard />
      </div>

      <div v-else class="dashboard-grid">
        <div class="dashboard-left">
          <TodoCard
            :tasks="data.tasks"
            :role="role"
            :acceptance-review="canReviewAcceptance"
            :loading="false"
          />
          <TaskListCard :tasks="data.tasks" :role="role" />
        </div>

        <div class="dashboard-right">
          <TeamProgressCard
            v-if="showTeamProgress"
            :points="points"
            :loading="false"
          />
          <RealtimeScoreCard
            v-if="showRealtime"
            :realtime="points?.realtime ?? null"
            :loading="false"
          />

          <el-card class="quick-card" data-testid="quick-actions">
            <template #header>
              <div class="quick-header">
                <span class="quick-title">快捷操作</span>
              </div>
            </template>
            <div class="quick-grid">
              <el-button :icon="Plus" tag="a" href="/tasks/new">
                新建任务
              </el-button>
              <el-button :icon="DataAnalysis" tag="a" href="/suggestions">
                工作建议
              </el-button>
              <el-button
                v-if="canReviewAcceptance"
                :icon="CircleCheck"
                tag="a"
                href="/acceptance"
              >
                进入验收中心
              </el-button>
              <el-button
                v-if="canViewSettlement"
                :icon="Money"
                tag="a"
                href="/settlement"
              >
                结算中心
              </el-button>
            </div>
          </el-card>
        </div>
      </div>
    </template>
  </section>
</template>

<style scoped>
.dashboard {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.page-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
}

.page-head-main {
  min-width: 0;
}

.page-title-row {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.page-title-row h1 {
  margin: 0;
  font-size: var(--text-xl);
  font-weight: 650;
  letter-spacing: -0.02em;
  line-height: 1.3;
  color: var(--fg);
}

.month-badge {
  display: inline-flex;
  align-items: center;
  height: 24px;
  padding: 0 8px;
  border-radius: var(--radius-pill);
  background: var(--accent-soft);
  color: var(--accent-hover);
  font-size: var(--text-xs);
  font-weight: 600;
  line-height: 1;
  flex: none;
}

.page-desc {
  margin: 2px 0 0;
  color: var(--muted);
  font-size: 13px;
}

.dashboard-grid {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(240px, 1fr);
  gap: 12px;
  align-items: start;
}

.dashboard-left,
.dashboard-right {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 12px;
}

.dashboard-sales {
  min-width: 0;
}

.quick-card {
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.quick-header {
  display: flex;
  align-items: center;
  min-height: 22px;
}

.quick-title {
  font-size: 14px;
  font-weight: 650;
  color: var(--fg);
}

.quick-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.quick-grid .el-button {
  margin-left: 0;
}

@media (max-width: 900px) {
  .dashboard-grid {
    grid-template-columns: 1fr;
  }
}
</style>

```

### apps/web/src/views/DashboardView.spec.ts
```
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import ElementPlus from 'element-plus';
import type { Pinia } from 'pinia';
import type { RoleCode } from '@rdw/shared';

vi.mock('../api/dashboard', () => ({
  getDashboard: vi.fn(),
}));
vi.mock('../api/points', () => ({
  getMyPoints: vi.fn(),
}));
vi.mock('../api/support', () => ({
  listSupportTickets: vi.fn(),
}));
vi.mock('../api/content', () => ({
  listContentDemands: vi.fn(),
}));
vi.mock('../components/acceptance/acceptanceApi', () => ({
  getQueue: vi.fn(),
}));
vi.mock('echarts/core', () => ({
  init: vi.fn(() => ({
    setOption: vi.fn(),
    showLoading: vi.fn(),
    hideLoading: vi.fn(),
    resize: vi.fn(),
    dispose: vi.fn(),
  })),
  use: vi.fn(),
  getInstanceByDom: vi.fn(),
}));
vi.mock('echarts/charts', () => ({ BarChart: {} }));
vi.mock('echarts/components', () => ({
  GridComponent: {},
  LegendComponent: {},
  TooltipComponent: {},
}));
vi.mock('echarts/renderers', () => ({ CanvasRenderer: {} }));

import DashboardView from './DashboardView.vue';
import RealtimeScoreCard from '../components/dashboard/RealtimeScoreCard.vue';
import { getDashboard } from '../api/dashboard';
import { getMyPoints } from '../api/points';
import { listSupportTickets } from '../api/support';
import { listContentDemands, type ContentDemand } from '../api/content';
import { getQueue } from '../components/acceptance/acceptanceApi';
import { useSessionStore } from '../stores/session';
import type { SupportTicket } from '../api/support';

const mockedDashboard = vi.mocked(getDashboard);
const mockedPoints = vi.mocked(getMyPoints);
const mockedSupport = vi.mocked(listSupportTickets);
const mockedContent = vi.mocked(listContentDemands);
const mockedQueue = vi.mocked(getQueue);

const DASHBOARD_DATA = {
  metrics: [
    { key: 'monthTasks', label: '本月任务', value: 3 },
    { key: 'completed', label: '本月完成', value: 1 },
    { key: 'points', label: '本月积分', value: 10, unit: '分' },
    { key: 'pendingAcceptance', label: '待验收', value: 1 },
  ],
  tasks: [],
};

const TASK_DATA = {
  metrics: [
    { key: 'monthTasks', label: '本月任务', value: 1 },
    { key: 'completed', label: '本月完成', value: 0 },
    { key: 'points', label: '本月积分', value: 10, unit: '分' },
    { key: 'pendingAcceptance', label: '待验收', value: 0 },
  ],
  tasks: [
    {
      id: 1,
      taskNo: 'T-0001',
      title: '可视化看板迁移',
      status: 'active',
      priority: 'P1',
      dueDate: '2026-12-20',
      ownerName: '张三',
    },
  ],
};

const POINTS_DATA = {
  a: 10,
  b: 7,
  c: 8,
  d: 3,
  total: 28,
  aRate: 100,
  aShare: 50,
  feedback: 'normal',
  planCaps: { a: 20, b: 10, c: 10, d: 5 },
  realtime: {
    settled: 0,
    confirmed: 46,
    pending: 5,
    estimatedMax: 0,
    estimatedTotal: 51,
  },
};

const SALES_DATA = {
  metrics: [
    { key: 'supportTickets', label: '我的支持单', value: 1 },
    { key: 'pendingConfirm', label: '待确认', value: 1 },
    { key: 'contentDemands', label: '我的内容需求', value: 1 },
    { key: 'pendingProcess', label: '待处理', value: 1 },
  ],
  tasks: [],
};

const QUEUE_DATA = {
  items: [
    {
      taskId: '12',
      taskNo: 'T-12',
      title: '待验收任务',
      ownerId: '2',
      ownerName: '李四',
      category: 'A',
      workTypeCode: 'A_L',
      submittedAt: '2026-12-12T10:00:00.000Z',
      evidenceText: '证据说明',
      evidenceVersion: 1,
      attachments: [],
      isSelfReview: false,
      sampled: false,
      dueAt: '2026-12-20',
    },
  ],
  page: 1,
  pageSize: 10,
  total: 1,
};

const SUPPORT_ITEM: SupportTicket = {
  id: '1',
  ticketNo: 'ST-001',
  title: '支持单标题 1',
  customer: '客户 A',
  model: null,
  fwVersion: null,
  issue: '问题描述',
  repro: null,
  expectedAt: null,
  contact: null,
  priority: 'P1',
  tier: 'S2L',
  status: 'processing',
  submitterName: '何晓琳',
  createdAt: '2026-12-12T10:00:00.000Z',
  updatedAt: '2026-12-12T10:00:00.000Z',
};

const SUPPORT_LIST: SupportTicket[] = Array.from({ length: 5 }, (_, index) => ({
  ...SUPPORT_ITEM,
  id: `${index + 1}`,
  ticketNo: `ST-00${index + 1}`,
  title: `支持单标题 ${index + 1}`,
}));

const CONTENT_ITEM: ContentDemand = {
  id: 1,
  demandNo: 'NR-001',
  title: '内容需求标题 1',
  audience: null,
  expectedAt: null,
  kind: 'ARTICLE',
  refs: [],
  format: null,
  submitterId: 1,
  status: 'submitted',
  reviewerId: null,
  claimerId: null,
  taskId: null,
  reviewResult: null,
  reviewReason: null,
  createdAt: '2026-12-12T10:00:00.000Z',
  updatedAt: '2026-12-12T10:00:00.000Z',
};

const CONTENT_LIST: ContentDemand[] = Array.from({ length: 5 }, (_, index) => ({
  ...CONTENT_ITEM,
  id: index + 1,
  demandNo: `NR-00${index + 1}`,
  title: `内容需求标题 ${index + 1}`,
}));

function mountAs(roles: RoleCode[], permissions: string[]) {
  const pinia: Pinia = createPinia();
  setActivePinia(pinia);
  const store = useSessionStore();
  store.$patch({ roles, permissions });
  return mount(DashboardView, {
    global: { plugins: [pinia, ElementPlus] },
  });
}

async function settle(): Promise<void> {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    await flushPromises();
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedDashboard.mockResolvedValue(DASHBOARD_DATA);
  mockedPoints.mockResolvedValue(POINTS_DATA);
  mockedSupport.mockResolvedValue({
    items: [],
    page: 1,
    pageSize: 5,
    total: 0,
  });
  mockedContent.mockResolvedValue({
    items: [],
    page: 1,
    pageSize: 5,
    total: 0,
  });
  mockedQueue.mockResolvedValue({ items: [], page: 1, pageSize: 10, total: 0 });
});

describe('dashboard roles', () => {
  it('工程师/经理/BOSS 渲染实时四层卡，销售不渲染', async () => {
    const roles: RoleCode[] = ['engineer', 'group_leader', 'manager', 'boss'];
    for (const role of roles) {
      const wrapper = mountAs([role], ['workbench.view', 'points.view']);
      await settle();
      expect(wrapper.find('[data-testid="realtime-score"]').exists()).toBe(true);
      wrapper.unmount();
    }

    mockedDashboard.mockResolvedValue(SALES_DATA);
    const sales = mountAs(['sales_ops'], ['workbench.view']);
    await settle();
    expect(sales.find('[data-testid="realtime-score"]').exists()).toBe(false);
    expect(sales.find('[data-testid="sales-home-card"]').exists()).toBe(true);
    expect(sales.text()).toContain('我提交的支持单');
    expect(sales.text()).toContain('内容需求');
    expect(sales.text()).not.toContain('本月积分');
  });

  it('销售首页渲染两个列表与两个快捷按钮', async () => {
    mockedDashboard.mockResolvedValue(SALES_DATA);
    mockedSupport.mockResolvedValue({
      items: SUPPORT_LIST,
      page: 1,
      pageSize: 5,
      total: 5,
    });
    mockedContent.mockResolvedValue({
      items: CONTENT_LIST,
      page: 1,
      pageSize: 5,
      total: 5,
    });

    const wrapper = mountAs(['sales_ops'], ['workbench.view']);
    await settle();

    const text = wrapper.text();
    expect(text).toContain('我提交的支持单');
    expect(text).toContain('内容需求');
    expect(text).toContain('提交支持单');
    expect(text).toContain('新建内容需求');
    expect(text).toContain('支持单标题 1');
    expect(text).toContain('内容需求标题 1');
    expect(mockedSupport).toHaveBeenCalledWith({
      scope: 'mine',
      page: 1,
      pageSize: 5,
    });
    expect(mockedContent).toHaveBeenCalledWith({ page: 1, pageSize: 5 });
  });

  it('销售首页不含积分、验收、结算字样', async () => {
    mockedDashboard.mockResolvedValue(SALES_DATA);

    const wrapper = mountAs(['sales_ops'], ['workbench.view']);
    await settle();

    const text = wrapper.text();
    expect(text).not.toContain('积分');
    expect(text).not.toContain('验收');
    expect(text).not.toContain('结算');
    expect(mockedQueue).not.toHaveBeenCalled();
    expect(mockedPoints).not.toHaveBeenCalled();
  });

  it('销售首页支持单列表为空时显示空状态与新建按钮', async () => {
    mockedDashboard.mockResolvedValue(SALES_DATA);
    mockedSupport.mockResolvedValue({
      items: [],
      page: 1,
      pageSize: 5,
      total: 0,
    });
    mockedContent.mockResolvedValue({
      items: CONTENT_LIST,
      page: 1,
      pageSize: 5,
      total: 5,
    });

    const wrapper = mountAs(['sales_ops'], ['workbench.view']);
    await settle();

    expect(wrapper.text()).toContain('暂无支持单');
    expect(wrapper.text()).toContain('提交支持单');
  });

  it('销售首页内容需求列表为空时显示空状态与新建按钮', async () => {
    mockedDashboard.mockResolvedValue(SALES_DATA);
    mockedSupport.mockResolvedValue({
      items: SUPPORT_LIST,
      page: 1,
      pageSize: 5,
      total: 5,
    });
    mockedContent.mockResolvedValue({
      items: [],
      page: 1,
      pageSize: 5,
      total: 0,
    });

    const wrapper = mountAs(['sales_ops'], ['workbench.view']);
    await settle();

    expect(wrapper.text()).toContain('暂无内容需求');
    expect(wrapper.text()).toContain('新建内容需求');
  });

  it('销售首页支持单列表加载失败显示错误与重试按钮，点击重试再次请求', async () => {
    mockedDashboard.mockResolvedValue(SALES_DATA);
    mockedSupport
      .mockRejectedValueOnce(new Error('network'))
      .mockResolvedValueOnce({
        items: SUPPORT_LIST,
        page: 1,
        pageSize: 5,
        total: 5,
      });
    mockedContent.mockResolvedValue({
      items: CONTENT_LIST,
      page: 1,
      pageSize: 5,
      total: 5,
    });

    const wrapper = mountAs(['sales_ops'], ['workbench.view']);
    await settle();

    expect(wrapper.find('[data-testid="retry-support"]').exists()).toBe(true);

    await wrapper.find('[data-testid="retry-support"]').trigger('click');
    await settle();

    expect(mockedSupport).toHaveBeenCalledTimes(2);
    expect(wrapper.text()).toContain('支持单标题 1');
  });

  it('销售首页内容需求列表加载失败显示错误与重试按钮，点击重试再次请求', async () => {
    mockedDashboard.mockResolvedValue(SALES_DATA);
    mockedSupport.mockResolvedValue({
      items: SUPPORT_LIST,
      page: 1,
      pageSize: 5,
      total: 5,
    });
    mockedContent
      .mockRejectedValueOnce(new Error('network'))
      .mockResolvedValueOnce({
        items: CONTENT_LIST,
        page: 1,
        pageSize: 5,
        total: 5,
      });

    const wrapper = mountAs(['sales_ops'], ['workbench.view']);
    await settle();

    expect(wrapper.find('[data-testid="retry-content"]').exists()).toBe(true);

    await wrapper.find('[data-testid="retry-content"]').trigger('click');
    await settle();

    expect(mockedContent).toHaveBeenCalledTimes(2);
    expect(wrapper.text()).toContain('内容需求标题 1');
  });
});

describe('realtime card', () => {
  it('显示四层、预计上限与过程参考文案', () => {
    const wrapper = mount(RealtimeScoreCard, {
      props: { realtime: POINTS_DATA.realtime },
      global: { plugins: [ElementPlus] },
    });
    const text = wrapper.text();
    expect(text).toContain('已结算');
    expect(text).toContain('已确认');
    expect(text).toContain('待确认');
    expect(text).toContain('最多可再得');
    expect(text).toContain('预计上限');
    expect(text).toContain('过程参考，以结算为准');
  });
});

describe('todo card', () => {
  it('有验收权限的角色渲染我待处理卡片并调用待验收队列', async () => {
    mockedQueue.mockResolvedValue(QUEUE_DATA);

    const wrapper = mountAs(['boss'], ['workbench.view', 'acceptance.review']);
    await settle();

    expect(mockedQueue).toHaveBeenCalledWith({ status: 'pending', pageSize: 10 });
    const todoCard = wrapper.find('[data-testid="todo-card"]');
    expect(todoCard.exists()).toBe(true);
    expect(todoCard.text()).toContain('T-12');
    expect(todoCard.text()).toContain('待验收任务');
    expect(todoCard.text()).toContain('去验收');
  });

  it('BOSS 通配符权限可触发验收队列', async () => {
    mockedQueue.mockResolvedValue(QUEUE_DATA);

    const wrapper = mountAs(['boss'], ['workbench.view', '*']);
    await settle();

    expect(mockedQueue).toHaveBeenCalledWith({ status: 'pending', pageSize: 10 });
    expect(wrapper.find('[data-testid="todo-card"]').exists()).toBe(true);
    expect(wrapper.text()).toContain('待验收任务');
  });

  it('工程师不调用验收队列', async () => {
    const wrapper = mountAs(['engineer'], ['workbench.view', 'points.view']);
    await settle();

    expect(mockedQueue).not.toHaveBeenCalled();
    expect(wrapper.find('[data-testid="todo-card"]').exists()).toBe(true);
  });

  it('待处理为空时显示原因说明和下一步', async () => {
    const wrapper = mountAs(['engineer'], ['workbench.view', 'points.view']);
    await settle();

    const todoCard = wrapper.find('[data-testid="todo-card"]');
    expect(todoCard.text()).toContain('暂无待处理任务');
    expect(todoCard.text()).toContain('去我的计划与任务');
  });

  it('验收队列加载失败显示错误与重试按钮，点击重试再次请求', async () => {
    mockedQueue
      .mockRejectedValueOnce(new Error('network'))
      .mockResolvedValueOnce(QUEUE_DATA);

    const wrapper = mountAs(['boss'], ['workbench.view', 'acceptance.review']);
    await settle();

    expect(wrapper.find('[data-testid="retry-queue"]').exists()).toBe(true);

    await wrapper.find('[data-testid="retry-queue"]').trigger('click');
    await settle();

    expect(mockedQueue).toHaveBeenCalledTimes(2);
    expect(wrapper.text()).toContain('待验收任务');
  });
});

describe('task list card', () => {
  it('本月任务为空时显示空状态与去我的计划与任务按钮', async () => {
    const wrapper = mountAs(['engineer'], ['workbench.view', 'points.view']);
    await settle();

    const taskListCard = wrapper.find('[data-testid="task-list-card"]');
    expect(taskListCard.text()).toContain('暂无本月任务');
    expect(taskListCard.text()).toContain('去我的计划与任务');
  });

  it('本月任务列表显示任务编号、标题、负责人、截止日期、状态', async () => {
    mockedDashboard.mockResolvedValue(TASK_DATA);

    const wrapper = mountAs(['engineer'], ['workbench.view', 'points.view']);
    await settle();

    const taskListCard = wrapper.find('[data-testid="task-list-card"]');
    const text = taskListCard.text();
    expect(text).toContain('T-0001');
    expect(text).toContain('可视化看板迁移');
    expect(text).toContain('张三');
    expect(text).toContain('2026-12-20');
    expect(text).toContain('进行中');
  });
});

describe('role metrics', () => {
  it('指标卡点击跳转对应页面', async () => {
    mockedDashboard.mockResolvedValue(DASHBOARD_DATA);

    const wrapper = mountAs(['manager'], [
      'workbench.view',
      'points.view',
      'acceptance.review',
    ]);
    await settle();

    expect(wrapper.find('a[href="/acceptance"]').exists()).toBe(true);
    expect(wrapper.find('a[href="/my-work"]').exists()).toBe(true);
    expect(wrapper.find('a[href="/points"]').exists()).toBe(true);
  });

  it('销售指标卡过滤积分相关', async () => {
    mockedDashboard.mockResolvedValue(SALES_DATA);

    const wrapper = mountAs(['sales_ops'], ['workbench.view']);
    await settle();

    expect(wrapper.text()).not.toContain('本月积分');
    expect(wrapper.text()).not.toContain('分');
  });
});

```

### apps/web/src/components/dashboard/RealtimeScoreCard.vue
```
<script setup lang="ts">
import { computed } from 'vue';
import type { RealtimeScore } from '../../api/points';

const props = withDefaults(
  defineProps<{
    realtime?: RealtimeScore | null;
    loading?: boolean;
  }>(),
  { realtime: null, loading: false },
);

const layers = computed(() => {
  const value = props.realtime;
  return [
    { key: 'settled', label: '已结算', value: value?.settled ?? 0 },
    { key: 'confirmed', label: '已确认', value: value?.confirmed ?? 0 },
    { key: 'pending', label: '待确认', value: value?.pending ?? 0 },
    { key: 'estimatedMax', label: '最多可再得', value: value?.estimatedMax ?? 0 },
  ];
});

const estimatedTotal = computed(
  () =>
    props.realtime?.estimatedTotal ??
    layers.value.reduce((total, layer) => total + layer.value, 0),
);
</script>

<template>
  <el-card class="realtime-card" data-testid="realtime-score">
    <template #header>
      <div class="card-header">
        <span class="card-title">实时积分</span>
      </div>
    </template>

    <el-skeleton v-if="loading" :rows="4" animated />

    <template v-else>
      <div class="realtime-layers">
        <div v-for="layer in layers" :key="layer.key" class="realtime-layer">
          <span class="realtime-label">{{ layer.label }}</span>
          <strong class="realtime-value">{{ layer.value }}</strong>
        </div>
      </div>
      <div class="realtime-total">
        <span>预计上限</span>
        <strong>{{ estimatedTotal }}</strong>
      </div>
      <p class="realtime-note">过程参考，以结算为准</p>
    </template>
  </el-card>
</template>

<style scoped>
.realtime-card {
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.card-header {
  display: flex;
  align-items: center;
  min-height: 24px;
}

.card-title {
  font-size: 14px;
  font-weight: 650;
  color: var(--fg);
}

.realtime-layers {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.realtime-layer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 32px;
  padding: 7px 9px;
  border-radius: var(--r-md);
  background: var(--surface-2);
}

.realtime-label {
  font-size: 11.5px;
  color: var(--muted);
}

.realtime-value {
  font-family: var(--font-display);
  font-size: 16px;
  font-variant-numeric: tabular-nums;
  color: var(--fg);
}

.realtime-total {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 10px;
  padding-top: 9px;
  border-top: 1px solid var(--border);
  font-size: 11.5px;
  color: var(--muted);
}

.realtime-total strong {
  color: var(--accent);
  font-family: var(--font-display);
  font-size: 18px;
}

.realtime-note {
  margin: 7px 0 0;
  font-size: 10.5px;
  color: var(--faint);
  text-align: right;
}
</style>

```

### apps/web/src/components/dashboard/RoleMetrics.vue
```
<script setup lang="ts">
import { computed, type Component } from 'vue';
import {
  CircleCheck,
  Clock,
  DataAnalysis,
  Document,
  Star,
  Tickets,
  TrendCharts,
} from '@element-plus/icons-vue';
import type { DashboardMetric } from '../../api/dashboard';

const props = defineProps<{
  metrics: DashboardMetric[];
  role: string;
  loading?: boolean;
}>();

const METRIC_ICONS: Record<string, Component> = {
  monthTasks: Tickets,
  completed: CircleCheck,
  points: Star,
  teamPoints: Star,
  companyPoints: Star,
  pendingAcceptance: Clock,
  teamTasks: TrendCharts,
  completionRate: DataAnalysis,
  supportTickets: Tickets,
  pendingConfirm: CircleCheck,
  contentDemands: Document,
  pendingProcess: Clock,
};

const HREF_BY_KEY: Record<string, string> = {
  pendingAcceptance: '/acceptance',
  monthTasks: '/my-work',
  completed: '/my-work',
  points: '/points',
  teamPoints: '/points',
  companyPoints: '/points',
  supportTickets: '/support',
  pendingConfirm: '/support',
  contentDemands: '/content',
  pendingProcess: '/content',
};

const visibleMetrics = computed(() => {
  if (props.role !== 'sales_ops') {
    return props.metrics;
  }
  return props.metrics.filter(
    (item) => !/score|points/i.test(item.key) && !/分/.test(item.label),
  );
});

function iconFor(key: string): Component {
  return METRIC_ICONS[key] ?? DataAnalysis;
}

function hrefFor(key: string): string {
  return HREF_BY_KEY[key] ?? '';
}
</script>

<template>
  <div class="role-metrics" data-testid="role-metrics">
    <el-card
      v-for="metric in visibleMetrics"
      :key="metric.key"
      class="metric-card"
      shadow="never"
    >
      <a
        v-if="hrefFor(metric.key)"
        class="metric-link"
        :href="hrefFor(metric.key)"
      >
        <component :is="iconFor(metric.key)" class="metric-icon" />
        <span class="metric-body">
          <el-skeleton v-if="loading" :rows="1" animated class="metric-skeleton" />
          <template v-else>
            <span class="metric-value">
              {{ metric.value
              }}<small v-if="metric.unit" class="metric-unit">{{
                metric.unit
              }}</small>
            </span>
            <span class="metric-label">{{ metric.label }}</span>
          </template>
        </span>
      </a>
      <div v-else class="metric-link metric-link--static">
        <component :is="iconFor(metric.key)" class="metric-icon" />
        <span class="metric-body">
          <el-skeleton v-if="loading" :rows="1" animated class="metric-skeleton" />
          <template v-else>
            <span class="metric-value">
              {{ metric.value
              }}<small v-if="metric.unit" class="metric-unit">{{
                metric.unit
              }}</small>
            </span>
            <span class="metric-label">{{ metric.label }}</span>
          </template>
        </span>
      </div>
    </el-card>
  </div>
</template>

<style scoped>
.role-metrics {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}

.metric-card {
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.metric-card :deep(.el-card__body) {
  padding: 12px 14px;
}

.metric-link {
  position: relative;
  display: block;
  min-width: 0;
  color: var(--fg);
  text-decoration: none;
  text-align: left;
}

.metric-link--static {
  cursor: default;
}

.metric-icon {
  position: absolute;
  top: 0;
  right: 0;
  width: 16px;
  height: 16px;
  color: var(--muted);
}

.metric-body {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  padding-right: 22px;
}

.metric-value {
  font-family: var(--font-display);
  font-size: 28px;
  line-height: 1.15;
  font-weight: 600;
  letter-spacing: -0.03em;
  font-variant-numeric: tabular-nums;
}

.metric-unit {
  margin-left: 3px;
  font-family: var(--font-sans);
  font-size: 11px;
  font-weight: 400;
  color: var(--muted);
}

.metric-label {
  font-size: 13px;
  color: var(--muted);
}

.metric-skeleton {
  max-width: 120px;
}

.metric-link:hover {
  color: var(--accent);
}

.metric-link:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
  border-radius: var(--r-md);
}

@media (max-width: 1100px) {
  .role-metrics {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>

```

### apps/web/src/components/dashboard/TaskListCard.vue
```
<script setup lang="ts">
import { computed } from 'vue';
import type { TaskSummary } from '../../api/dashboard';

const props = withDefaults(
  defineProps<{
    tasks: TaskSummary[];
    loading?: boolean;
    role?: string;
  }>(),
  { loading: false, role: 'engineer' },
);

const STATUS_LABEL: Record<string, string> = {
  draft: '草稿',
  todo: '待开始',
  active: '进行中',
  blocked: '阻塞',
  pending: '待验收',
  accepted: '已验收',
  rejected: '已驳回',
  cancelled: '已取消',
};

const emptyActionHref = computed(() => '/my-work');
const emptyActionText = computed(() => '去我的计划与任务');

function priorityType(
  priority: string,
): 'danger' | 'warning' | 'primary' | 'info' {
  if (priority === 'P0') return 'danger';
  if (priority === 'P1') return 'warning';
  if (priority === 'P2') return 'primary';
  return 'info';
}

function statusType(
  status: string,
): 'success' | 'danger' | 'warning' | 'primary' | 'info' {
  if (status === 'accepted') return 'success';
  if (status === 'blocked' || status === 'rejected') return 'danger';
  if (status === 'pending') return 'warning';
  if (status === 'active') return 'primary';
  return 'info';
}

function rowClick(row: TaskSummary): void {
  window.location.assign(`/tasks/${row.id}`);
}
</script>

<template>
  <el-card class="task-list-card" data-testid="task-list-card">
    <template #header>
      <div class="card-header">
        <span class="card-title">本月任务</span>
      </div>
    </template>

    <el-skeleton v-if="loading" :rows="3" animated />

    <el-empty v-else-if="tasks.length === 0" description="暂无本月任务">
      <el-button type="primary" tag="a" :href="emptyActionHref">
        {{ emptyActionText }}
      </el-button>
    </el-empty>

    <el-table
      v-else
      :data="tasks"
      size="small"
      class="task-table"
      @row-click="rowClick"
    >
      <el-table-column label="任务" min-width="240">
        <template #default="{ row }">
          <a class="task-primary" :href="`/tasks/${row.id}`">
            <span class="task-no">{{ row.taskNo }}</span>
            <span class="task-title">{{ row.title }}</span>
          </a>
        </template>
      </el-table-column>
      <el-table-column prop="ownerName" label="负责人" min-width="96" />
      <el-table-column label="优先级" width="88">
        <template #default="{ row }">
          <el-tag :type="priorityType(row.priority)" size="small">
            {{ row.priority }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="dueDate" label="截止" width="110" />
      <el-table-column label="状态" width="106">
        <template #default="{ row }">
          <el-tag :type="statusType(row.status)" size="small">
            {{ STATUS_LABEL[row.status] ?? row.status }}
          </el-tag>
        </template>
      </el-table-column>
    </el-table>
  </el-card>
</template>

<style scoped>
.task-list-card {
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.card-header {
  display: flex;
  align-items: center;
  min-height: 24px;
}

.card-title {
  font-size: 14px;
  font-weight: 650;
  color: var(--fg);
}

.task-table :deep(.el-table__row) {
  cursor: pointer;
}

.task-table :deep(.el-table th.el-table__cell) {
  background: var(--surface-warm);
  color: var(--muted);
  font-size: var(--text-xs);
  font-weight: 500;
}

.task-primary {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  color: var(--fg);
  text-decoration: none;
}

.task-primary:hover {
  color: var(--accent);
}

.task-no {
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--muted);
  flex: none;
}

.task-title {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: 550;
}

.task-primary:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}
</style>

```

### apps/web/src/components/dashboard/TodoCard.vue
```
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import {
  getQueue,
  type AcceptanceQueueItem,
} from '../acceptance/acceptanceApi';
import type { TaskSummary } from '../../api/dashboard';
import { formatSubmittedAt } from './format';

const ACTIVE_TASK_STATUSES = new Set(['todo', 'active', 'blocked', 'rejected']);

const props = withDefaults(
  defineProps<{
    tasks: TaskSummary[];
    role: string;
    acceptanceReview: boolean;
    loading?: boolean;
  }>(),
  { acceptanceReview: false, loading: false },
);

const queueLoading = ref(false);
const queueError = ref(false);
const queueItems = ref<AcceptanceQueueItem[]>([]);
const queueTotal = ref(0);

const todoTasks = computed(() => {
  if (props.role === 'sales_ops') {
    return props.tasks;
  }
  return props.tasks.filter((task) => ACTIVE_TASK_STATUSES.has(task.status));
});

const moreHref = computed(() => {
  if (props.acceptanceReview) return '/acceptance';
  if (props.role === 'sales_ops') return '/support';
  return '/my-work';
});

const emptyDescription = computed(() => {
  if (props.acceptanceReview) return '暂无待验收任务';
  if (props.role === 'sales_ops') return '暂无待处理的销售事项';
  return '暂无待处理任务';
});

const emptyActionText = computed(() => {
  if (props.acceptanceReview) return '去验收中心';
  if (props.role === 'sales_ops') return '去支持中心';
  return '去我的计划与任务';
});

const emptyActionHref = computed(() => {
  if (props.acceptanceReview) return '/acceptance';
  if (props.role === 'sales_ops') return '/support';
  return '/my-work';
});

const STATUS_LABEL: Record<string, string> = {
  draft: '草稿',
  todo: '待开始',
  active: '进行中',
  blocked: '阻塞',
  pending: '待验收',
  accepted: '已验收',
  rejected: '已驳回',
  cancelled: '已取消',
};

const STATUS_TONE: Record<string, string> = {
  draft: 'draft',
  todo: 'idle',
  active: 'run',
  blocked: 'block',
  pending: 'accept',
  accepted: 'done',
  rejected: 'block',
  cancelled: 'cancel',
};

function statusTone(status: string): string {
  return STATUS_TONE[status] ?? 'draft';
}

async function loadQueue(): Promise<void> {
  queueLoading.value = true;
  queueError.value = false;
  try {
    const result = await getQueue({ status: 'pending', pageSize: 10 });
    queueItems.value = result.items;
    queueTotal.value = Number.isFinite(result.total)
      ? result.total
      : result.items.length;
  } catch {
    queueError.value = true;
    queueItems.value = [];
    queueTotal.value = 0;
  } finally {
    queueLoading.value = false;
  }
}

onMounted(() => {
  if (props.acceptanceReview) {
    void loadQueue();
  }
});
</script>

<template>
  <el-card class="todo-card" data-testid="todo-card">
    <template #header>
      <div class="todo-header">
        <div class="todo-header-left">
          <span class="todo-title">我待处理</span>
          <span v-if="acceptanceReview" class="todo-total">
            共 {{ queueTotal }} 条
          </span>
        </div>
        <el-button link type="primary" tag="a" :href="moreHref">
          查看全部
        </el-button>
      </div>
    </template>

    <template v-if="acceptanceReview">
      <el-skeleton v-if="loading || queueLoading" :rows="3" animated />

      <el-alert
        v-else-if="queueError"
        type="error"
        title="待验收列表加载失败"
        show-icon
        :closable="false"
      >
        <el-button
          size="small"
          data-testid="retry-queue"
          @click="loadQueue"
        >
          重试
        </el-button>
      </el-alert>

      <el-empty
        v-else-if="queueItems.length === 0"
        :description="emptyDescription"
      >
        <el-button type="primary" tag="a" :href="emptyActionHref">
          {{ emptyActionText }}
        </el-button>
      </el-empty>

      <ul v-else class="todo-list">
        <li v-for="item in queueItems" :key="item.taskId" class="todo-item">
          <div class="todo-item-main">
            <span class="todo-item-title-row">
              <i class="todo-dot todo-dot--accept"></i>
              <span class="todo-item-title">{{ item.title }}</span>
            </span>
            <span class="todo-item-meta">
              {{ item.taskNo }} · {{ item.ownerName }} · 提交
              {{ formatSubmittedAt(item.submittedAt) }}
            </span>
          </div>
          <el-button
            link
            type="primary"
            tag="a"
            :href="`/acceptance?taskId=${encodeURIComponent(item.taskId)}`"
          >
            去验收
          </el-button>
        </li>
      </ul>
    </template>

    <template v-else>
      <el-skeleton v-if="loading" :rows="3" animated />

      <el-empty
        v-else-if="todoTasks.length === 0"
        :description="emptyDescription"
      >
        <el-button type="primary" tag="a" :href="emptyActionHref">
          {{ emptyActionText }}
        </el-button>
      </el-empty>

      <ul v-else class="todo-list">
        <li v-for="task in todoTasks" :key="task.id" class="todo-item">
          <a
            class="todo-item-main todo-item-main--link"
            :href="role === 'sales_ops' ? '/support' : `/tasks/${task.id}`"
          >
            <span class="todo-item-title-row">
              <i
                class="todo-dot"
                :class="`todo-dot--${statusTone(task.status)}`"
              ></i>
              <span class="todo-item-title">{{ task.title }}</span>
            </span>
            <span class="todo-item-meta">
              {{ STATUS_LABEL[task.status] ?? task.status }} ·
              {{ task.ownerName }} · 截止 {{ task.dueDate }}
            </span>
          </a>
        </li>
      </ul>
    </template>
  </el-card>
</template>

<style scoped>
.todo-card {
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.todo-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 24px;
}

.todo-header-left {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.todo-title {
  font-size: 14px;
  font-weight: 650;
  color: var(--fg);
}

.todo-total {
  display: inline-flex;
  align-items: center;
  height: 18px;
  padding: 0 6px;
  border-radius: var(--radius-pill);
  background: var(--surface-warm);
  color: var(--fg-2);
  font-size: var(--text-xs);
  font-weight: 600;
  line-height: 18px;
}

.todo-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  list-style: none;
  margin: 0;
  padding: 0;
}

.todo-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 40px;
  padding: 8px 10px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface);
}

.todo-item-main {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
  color: inherit;
  text-decoration: none;
}

.todo-item-main--link:hover {
  color: var(--accent);
}

.todo-item-title-row {
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
}

.todo-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex: none;
  background: var(--muted);
}

.todo-dot--draft {
  background: var(--muted);
}

.todo-dot--idle {
  background: var(--login-muted);
}

.todo-dot--run {
  background: var(--meta);
}

.todo-dot--block {
  background: var(--danger);
}

.todo-dot--accept {
  background: var(--warn);
}

.todo-dot--done {
  background: var(--success);
}

.todo-dot--cancel {
  background: var(--faint);
}

.todo-item-title {
  font-size: 12.5px;
  font-weight: 550;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.todo-item-meta {
  font-size: 10.5px;
  color: var(--muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.todo-item-main:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
  border-radius: var(--r-sm);
}
</style>

```

### apps/web/src/components/dashboard/dashboard-api.spec.ts
```
import { describe, expect, it, vi } from 'vitest';

vi.mock('../../api/client', () => ({
  get: vi.fn(),
}));

import { get } from '../../api/client';
import { getDashboard } from '../../api/dashboard';
import { getMyPoints } from '../../api/points';

const mockedGet = vi.mocked(get);

describe('dashboard api', () => {
  it('请求后端实际工作台与积分路径', async () => {
    mockedGet.mockImplementation(async (path: string) => {
      if (path === '/dashboard/metrics') {
        return { role: 'engineer', cards: { monthTasks: 1 } };
      }
      if (path === '/dashboard/tasks') {
        return {
          items: [
            {
              id: 1,
              task_no: 'T-1',
              title: '任务',
              status: 'active',
              priority: 'P1',
              due_date: '2026-12-20',
              owner_name: '张三',
            },
          ],
          page: 1,
          pageSize: 8,
          total: 1,
        };
      }
      if (path === '/points/summary') {
        return {
          aPoints: 1,
          bPoints: 2,
          cPoints: 3,
          dPoints: 4,
          totalPoints: 10,
          aCompletionRate: 100,
          aShare: 10,
          feedback: 'normal',
          realtime: {
            settled: 0,
            confirmed: 5,
            pending: 5,
            estimatedMax: 0,
          },
        };
      }
      throw new Error(`unexpected path ${path}`);
    });

    const dashboard = await getDashboard('2026-12');
    expect(dashboard.metrics[0]).toMatchObject({ key: 'monthTasks', value: 1 });
    expect(dashboard.tasks[0]).toMatchObject({ taskNo: 'T-1', ownerName: '张三' });

    const points = await getMyPoints('2026-12');
    expect(points).toMatchObject({ total: 10, a: 1 });
    expect(points.realtime.estimatedTotal).toBe(10);

    const paths = mockedGet.mock.calls.map((call) => call[0]);
    expect(paths).toContain('/dashboard/metrics');
    expect(paths).toContain('/dashboard/tasks');
    expect(paths).toContain('/points/summary');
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

### docs/specs/EP-01.md
```
# EP-01 工作台首页迁移到 Element Plus 详细规格

## 1 目标与范围

把 `apps/web/src/views/DashboardView.vue` 及 `apps/web/src/components/dashboard/*` 从手写 Base 组件迁移到 Element Plus，按已确认设计稿 P-02 的布局与观感重做内容区。**不改 AppShell、路由、stores、api 目录文件、其他 views。**

设计稿四块画板对应角色：
- 画板①：经理（许国栋）视角
- 画板②：销售（何晓琳）视角（补内容）
- 画板③：工程师（郑雅琴）视角首屏
- 画板④：「新建任务」对话框——**本任务不做**，主按钮「新建任务」仍跳转现有 `/tasks/new` 路由

后端接口、请求参数、返回字段一律不变；HTTP 只走 `apps/web/src/api/*.ts`。

## 2 要改/新建的文件清单

| 文件 | 改动 |
|---|---|
| `apps/web/src/views/DashboardView.vue` | 重写：去掉 Base 组件引用，改用 Element Plus；按角色渲染不同内容区；销售角色补两个列表与两个快捷按钮 |
| `apps/web/src/components/dashboard/RoleMetrics.vue` | 重写：指标卡改为可点击的 Element Plus 卡片样式，大数字 + 小标题 + 图标 |
| `apps/web/src/components/dashboard/TodoCard.vue` | 重写：紧凑列表，行内小圆点状态 + 标题 + 右侧日期/标签，整行可点跳详情；加载用 el-skeleton，空用 el-empty，错误用 el-alert + 重试 |
| `apps/web/src/components/dashboard/TaskListCard.vue` | 重写：本月任务列表用 el-table 紧凑样式 |
| `apps/web/src/components/dashboard/RealtimeScoreCard.vue` | 重写：保留实时积分四层展示，改用 Element Plus 卡片样式 |
| `apps/web/src/components/dashboard/SalesHomeCard.vue` | **新建**：销售首页「我提交的支持单」最近 5 条 + 「内容需求」最近 5 条 + 两个快捷按钮 |
| `apps/web/src/views/DashboardView.spec.ts` | 更新：适配新组件与销售首页测试 |
| `apps/web/src/components/dashboard/dashboard-api.spec.ts` | 如需更新（本任务不改 api，预计不动） |

**明确不准动**：`apps/web/src/api/*.ts`、`apps/web/src/stores/*`、`apps/web/src/router/*`、AppShell 相关组件、`components/base/*`、`components/form/*`、其他 views。

## 3 现有代码原文摘录

### 3.1 api/dashboard.ts（出处：apps/web/src/api/dashboard.ts）

```ts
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

export async function getDashboard(month?: string): Promise<DashboardData> {
  const targetMonth = month ?? currentMonth();
  const [metrics, tasks] = await Promise.all([
    get<MetricsResponse>('/dashboard/metrics', { query: { month: targetMonth } }),
    get<TasksResponse>('/dashboard/tasks', {
      query: { month: targetMonth, page: 1, pageSize: 8 },
    }),
  ]);

  return {
    metrics: Object.entries(metrics.cards).map(([key, value]) => ({
      key,
      label: METRIC_LABELS[key] ?? key,
      value,
      ...(UNITS[key] ? { unit: UNITS[key] } : {}),
    })),
    tasks: tasks.items.map((item) => ({
      id: item.id,
      taskNo: item.task_no,
      title: item.title,
      status: item.status,
      priority: item.priority,
      dueDate: item.due_date,
      ownerName: item.owner_name,
    })),
  };
}
```

### 3.2 api/support.ts（出处：apps/web/src/api/support.ts）

```ts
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

export async function listSupportTickets(
  params: SupportTicketListParams = {},
): Promise<SupportTicketListResponse> {
  const response = await get<{
    items: SupportTicketApiRow[];
    page: number;
    pageSize: number;
    total: number;
  }>('/support/tickets', {
    query: {
      page: params.page ?? 1,
      pageSize: params.pageSize ?? 20,
      ...(params.status ? { status: params.status } : {}),
      ...(params.priority ? { priority: params.priority } : {}),
      ...(params.tier ? { tier: params.tier } : {}),
      ...(params.keyword ? { keyword: params.keyword } : {}),
      scope: params.scope ?? 'mine',
    },
  });
  return {
    items: (response.items ?? []).map(toTicket),
    page: response.page,
    pageSize: response.pageSize,
    total: response.total,
  };
}
```

### 3.3 api/content.ts（出处：apps/web/src/api/content.ts）

```ts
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

export async function listContentDemands(
  params: ContentDemandListParams = {},
): Promise<ContentDemandListResponse> {
  const response = await get<ContentDemandListResponse>('/content', {
    query: {
      page: params.page ?? 1,
      pageSize: params.pageSize ?? 20,
      ...(params.status ? { status: params.status } : {}),
    },
  });
  const keyword = params.keyword?.trim().toLowerCase();
  const items = keyword
    ? (response.items ?? []).filter(
        (item) =>
          item.demandNo.toLowerCase().includes(keyword) ||
          item.title.toLowerCase().includes(keyword),
      )
    : (response.items ?? []);
  return {
    items,
    page: response.page,
    pageSize: response.pageSize,
    total: response.total,
  };
}
```

### 3.4 api/points.ts 相关类型（出处：apps/web/src/api/points.ts，从现有 RealtimeScoreCard 引用推断）

```ts
export interface RealtimeScore {
  settled: number;
  confirmed: number;
  pending: number;
  estimatedMax: number;
  estimatedTotal?: number;
}

export interface MyPoints {
  a: number;
  b: number;
  c: number;
  d: number;
  total: number;
  aRate: number;
  aShare: number;
  feedback: string;
  planCaps?: { a: number; b: number; c: number; d: number };
  realtime: RealtimeScore;
}

export async function getMyPoints(month?: string): Promise<MyPoints>
```

### 3.5 现有 DashboardView 状态→操作规则（出处：apps/web/src/views/DashboardView.vue）

```ts
const role = computed(() => {
  if (sessionStore.roles.includes('sales_ops')) return 'sales_ops';
  if (sessionStore.roles.includes('boss')) return 'boss';
  if (sessionStore.roles.includes('manager')) return 'manager';
  if (sessionStore.roles.includes('group_leader')) return 'group_leader';
  return 'engineer';
});
const canViewPoints = computed(() => hasPermission('points.view'));
const showRealtime = computed(() => role.value !== 'sales_ops');
const canReviewAcceptance = computed(
  () => role.value !== 'sales_ops' && hasPermission('acceptance.review'),
);
```

### 3.6 现有 TodoCard 验收队列调用（出处：apps/web/src/components/dashboard/TodoCard.vue）

```ts
import {
  getQueue,
  type AcceptanceQueueItem,
} from '../acceptance/acceptanceApi';

async function loadQueue(): Promise<void> {
  queueLoading.value = true;
  queueError.value = false;
  try {
    const result = await getQueue({ status: 'pending', pageSize: 10 });
    queueItems.value = result.items;
    queueTotal.value = Number.isFinite(result.total) ? result.total : result.items.length;
  } catch {
    queueError.value = true;
    queueItems.value = [];
    queueTotal.value = 0;
  } finally {
    queueLoading.value = false;
  }
}

onMounted(() => {
  if (props.acceptanceReview) {
    void loadQueue();
  }
});
```

### 3.7 现有时间格式化（出处：apps/web/src/components/dashboard/TodoCard.vue）

```ts
function formatSubmittedAt(value: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value.slice(0, 16).replace('T', ' ');
  // 后端返回 UTC 时间，统一按北京时间显示
  const parts = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
  const hour = get('hour') === '24' ? '00' : get('hour');
  return `${get('year')}-${get('month')}-${get('day')} ${hour}:${get('minute')}`;
}
```

**本任务继续使用这个函数**，不新造时间格式化工具。

### 3.8 现有 confirm 工具（出处：apps/web/src/utils/confirm.ts，本任务首页无危险操作，预计不调用）

```ts
export async function confirmDanger(message: string, options?: { title?: string; confirmText?: string; cancelText?: string }): Promise<boolean>
export async function confirmAction(message: string, options?: { title?: string; confirmText?: string; cancelText?: string }): Promise<boolean>
```

## 4 页面与交互定义

### 4.1 整体布局（所有角色）

```
┌────────────────────────────────────────────────────┐
│ PageHeader：标题「工作台」+ 说明 + 右侧主按钮「新建任务」│
├────────────────────────────────────────────────────┤
│ 指标卡一排（RoleMetrics，4 张，可点击）              │
├────────────────────────────────────────────────────┤
│ 左列（2fr）          │ 右列（1fr）                  │
│ ┌─────────────────┐ │ ┌─────────────────────────┐ │
│ │ 我待处理 TodoCard │ │ │ 团队进度（经理/BOSS）    │ │
│ └─────────────────┘ │ │ 或 实时积分（工程师/组长） │ │
│ ┌─────────────────┐ │ ├─────────────────────────┤ │
│ │ 本月任务 TaskList │ │ │ 快捷操作                │ │
│ └─────────────────┘ │ └─────────────────────────┘ │
└────────────────────────────────────────────────────┘
```

销售角色：指标卡一排 + 左列「我提交的支持单」+ 右列「内容需求」+ 快捷操作，**无**实时积分、无团队进度、无验收相关。

### 4.2 指标卡（RoleMetrics.vue）

**布局**：一排 4 张卡片，grid `repeat(4, minmax(0, 1fr))`，gap 12px。每张卡片：白底、1px 边框 `var(--border)`、圆角 `var(--r-lg)`、无阴影、padding 12px 14px。卡片内：右上角图标（16px，颜色 `var(--muted)`），下方大数字（28px，font-weight 600，tabular-nums）+ 小标题（13px，`var(--muted)`）。

**可点击**：整张卡片是 `<button>` 或 `<el-card>` 包 `<a>`，点击跳转对应列表页。跳转规则：
- `pendingAcceptance` → `/acceptance`
- `monthTasks` / `completed` → `/my-work`
- `points` / `teamPoints` / `companyPoints` → `/points`
- `supportTickets` / `pendingConfirm` → `/support`
- `contentDemands` / `pendingProcess` → `/content`
- 其他 key → 不跳转（普通卡片）

**四态**：
- 加载中：`loading` prop 为 true 时，数字位置显示 `el-skeleton` 单行（高 32px）
- 错误：指标卡不单独显示错误；整页错误由 DashboardView 统一处理
- 空：value 为 0 或空字符串时正常显示「0」或「—」
- 有数据：正常显示

**销售过滤**：`role === 'sales_ops'` 时过滤掉 key 含 `score`/`points` 或 label 含「分」的指标（沿用现有逻辑）。

### 4.3 我待处理（TodoCard.vue）

**布局**：白卡片，标题「我待处理」+ 右侧「查看全部」链接。列表行高约 40px，每行：小圆点（8px，颜色按状态）+ 状态文字 + 标题（truncate）+ 右侧日期/标签 + 操作按钮。

**状态圆点颜色映射**（沿用设计稿）：
| 状态 | 颜色 |
|---|---|
| draft 草稿 | `#71717a` |
| todo 待开始 | `#64748b` |
| active 进行中 | `#2563eb` |
| blocked 阻塞 | `#dc2626` |
| pending 待验收 | `#d97706` |
| accepted 已验收 | `#16a34a` |
| cancelled 已取消 | `#a1a1aa` |

**有验收权限的角色**（`acceptanceReview === true`）：调用 `getQueue({ status: 'pending', pageSize: 10 })`，展示验收队列。每行：状态圆点（待验收琥珀色）+ 任务编号 + 标题 + 负责人 + 提交时间 + 右侧「去验收」按钮（跳 `/acceptance?taskId=xxx`）。

**无验收权限的角色**：从 `props.tasks` 过滤 `todo/active/blocked/rejected` 状态展示。每行：状态圆点 + 标题 + 负责人 + 截止日期，整行可点跳 `/tasks/{id}`。

**四态判断顺序**：
1. `loading || queueLoading` → `el-skeleton`（3 行）
2. `queueError`（仅验收角色）→ `el-alert` type="error" + 「重试」按钮，点击重新调用 `loadQueue()`
3. 列表为空 → `el-empty`，description 按角色：「暂无待验收任务」/「暂无待处理任务」/「暂无待处理的销售事项」，下方按钮跳对应页面
4. 有数据 → 列表

### 4.4 本月任务（TaskListCard.vue）

**布局**：白卡片，标题「本月任务」。用 `el-table` 紧凑样式（size="small"），列：任务（taskNo + title）、负责人、类型、优先级、进度、截止、状态。

**字段映射**：
| 设计稿列 | api 字段 |
|---|---|
| 任务 | `taskNo` + `title` |
| 负责人 | `ownerName` |
| 类型 | 无对应字段，**不显示**（设计稿示例数据有，但 api 无此字段） |
| 优先级 | `priority`（P0/P1/P2/P3） |
| 进度 | 无对应字段，**不显示** |
| 截止 | `dueDate` |
| 状态 | `status`（映射中文） |

**四态**：
1. `loading` → `el-skeleton`（3 行）
2. 错误 → 整页错误由 DashboardView 处理，本卡片不单独显示
3. 空 → `el-empty`，description「暂无本月任务」，按钮「去我的计划与任务」跳 `/my-work`
4. 有数据 → `el-table`

**行点击**：整行可点，跳 `/tasks/{id}`。

### 4.5 团队进度（经理/BOSS 专属，新建 TeamProgressCard.vue 或内联在 DashboardView）

**布局**：白卡片，标题「团队进度」。左侧环形进度（A 类完成率），右侧 B/C/D 类横向进度条。

**数据来源**：现有 `getMyPoints()` 返回的 `planCaps` 与 `a/b/c/d` 计算完成率。**注意**：设计稿的团队进度是团队范围数据，但现有 api 只有个人积分。本任务**用现有 `getMyPoints()` 数据展示**，不新增接口。若 `points` 为 null（无权限或 403），不显示此卡片。

**计算规则**：
- A 类完成率 = `a / planCaps.a * 100`（planCaps.a 为 0 时显示 0%）
- B/C/D 同理

**四态**：
1. `loading` → `el-skeleton`
2. 错误 → 不显示（points 为 null 时整卡隐藏）
3. 空（所有 planCaps 为 0 或 undefined）→ `el-empty`「暂无积分数据」
4. 有数据 → 环形 + 进度条

### 4.6 实时积分（工程师/组长专属，RealtimeScoreCard.vue）

**布局**：白卡片，标题「实时积分」。四层：已结算、已确认、待确认、最多可再得，每层一行 label + value。底部「预计上限」+ 说明「过程参考，以结算为准」。

**四态**：
1. `loading` → `el-skeleton`（4 行）
2. 错误 → 不显示（points 为 null 时整卡隐藏）
3. 空 → 显示 0 值
4. 有数据 → 正常显示

### 4.7 快捷操作（所有角色）

**布局**：白卡片，标题「快捷操作」，2×2 grid 按钮。

**按钮清单**：
| 按钮 | 跳转 | 显示角色 |
|---|---|---|
| 新建任务 | `/tasks/new` | 所有 |
| 工作建议 | `/suggestions` | 所有 |
| 进入验收中心 | `/acceptance` | 非销售 + 有 `acceptance.review` 权限 |
| 结算中心 | `/settlement` | 非销售 + 有结算权限 |
| 提交支持单 | `/support/new` | 销售 |
| 新建内容需求 | `/content/new` | 销售 |

### 4.8 销售首页（SalesHomeCard.vue，新建）

**布局**：左列「我提交的支持单」最近 5 条 + 右列「内容需求」最近 5 条 + 快捷操作（提交支持单、新建内容需求）。

**数据加载**：
- 支持单：`listSupportTickets({ scope: 'mine', page: 1, pageSize: 5 })`
- 内容需求：`listContentDemands({ page: 1, pageSize: 5 })`

**支持单列表**：每行显示 `ticketNo` + `title` + `status`（中文映射）+ `createdAt`（格式化），整行可点跳 `/support/{id}`。

**内容需求列表**：每行显示 `demandNo` + `title` + `status`（中文映射）+ `createdAt`（格式化），整行可点跳 `/content/{id}`。

**四态**（每个列表独立）：
1. `loading` → `el-skeleton`（3 行）
2. 错误 → `el-alert` type="error" + 「重试」按钮
3. 空 → `el-empty`「暂无支持单」/「暂无内容需求」+ 对应新建按钮
4. 有数据 → 列表

**销售首页禁止出现**：个人分数、验收、结算、积分相关数据或入口。`showRealtime` 为 false，`canReviewAcceptance` 为 false，指标卡过滤积分相关。

### 4.9 页面头部（DashboardView 内）

**标题**：「早上好，{displayName}」+ 月份徽标（当前年月，如「2026 年 11 月」）+ 说明文字（按角色：经理「处理待验收事项，并查看团队本月进度。」；工程师「查看本月任务与积分进度。」；销售「跟进支持单与内容需求。」）。

**右侧主按钮**：「新建任务」（type="primary"，图标 Plus），点击跳 `/tasks/new`。

**四态**（整页）：
1. `loading` → 整页 `el-skeleton`
2. `forbidden` → `el-empty`「没有查看工作台的权限」
3. `error` → `el-alert` type="error" + 「重试」按钮，点击重新调用 `load()`
4. 有数据 → 正常渲染

## 5 权限矩阵

| 区块/按钮 | 销售 sales_ops | 工程师 engineer | 组长 group_leader | 经理 manager | BOSS boss |
|---|---|---|---|---|---|
| 指标卡（积分相关） | 隐藏 | 显示 | 显示 | 显示 | 显示 |
| 指标卡（支持单/内容需求） | 显示 | 隐藏 | 隐藏 | 隐藏 | 隐藏 |
| 我待处理（验收队列） | 不发请求 | 不发请求 | 发请求（有权限时） | 发请求 | 发请求 |
| 我待处理（任务列表） | 显示（销售事项） | 显示 | 显示 | 显示 | 显示 |
| 本月任务 | 隐藏 | 显示 | 显示 | 显示 | 显示 |
| 团队进度 | 隐藏 | 隐藏 | 隐藏 | 显示 | 显示 |
| 实时积分 | 隐藏 | 显示 | 显示 | 隐藏 | 隐藏 |
| 快捷操作-新建任务 | 显示 | 显示 | 显示 | 显示 | 显示 |
| 快捷操作-工作建议 | 显示 | 显示 | 显示 | 显示 | 显示 |
| 快捷操作-验收中心 | 隐藏 | 隐藏 | 有权限显示 | 有权限显示 | 有权限显示 |
| 快捷操作-结算中心 | 隐藏 | 隐藏 | 有权限显示 | 有权限显示 | 有权限显示 |
| 快捷操作-提交支持单 | 显示 | 隐藏 | 隐藏 | 隐藏 | 隐藏 |
| 快捷操作-新建内容需求 | 显示 | 隐藏 | 隐藏 | 隐藏 | 隐藏 |
| 销售首页-支持单列表 | 显示 | 隐藏 | 隐藏 | 隐藏 | 隐藏 |
| 销售首页-内容需求列表 | 显示 | 隐藏 | 隐藏 | 隐藏 | 隐藏 |

**规则**：无权限入口用 `v-if` 隐藏，不显示灰色也不点了才报错。销售角色任何位置不得出现「积分」「验收」「结算」字样。

## 6 业务规则与边界情况

1. **角色判断优先级**：sales_ops > boss > manager > group_leader > engineer（沿用现有逻辑）。
2. **验收队列请求**：仅 `role !== 'sales_ops' && hasPermission('acceptance.review')` 时发请求；BOSS 通配符 `*` 权限可触发。
3. **积分请求**：仅 `hasPermission('points.view')` 时发请求；403 时静默降级为 null，不显示积分相关卡片。
4. **销售首页数据**：支持单 `scope: 'mine'`，内容需求默认列表（后端按提交人过滤）。
5. **时间格式化**：统一使用现有 `formatSubmittedAt` 函数（北京时间）。
6. **空状态文案**：必须说明原因 + 给下一步按钮，不能只写「暂无数据」。
7. **错误重试**：所有错误态必须有「重试」按钮，点击重新发起对应请求。
8. **加载态**：每个数据块独立 loading，不互相阻塞。
9. **指标卡 value 为 0**：正常显示「0」，不显示「—」。
10. **planCaps 缺失**：完成率显示 0%，不报错。
11. **列表超长标题**：truncate 单行省略，不换行。
12. **窄屏**：≤900px 时左右列堆叠为单列；指标卡 ≤1100px 时 2 列。

## 7 必须新增或更新的测试用例清单

### DashboardView.spec.ts（更新）

```ts
describe('dashboard roles', () => {
  it('工程师/经理/BOSS 渲染实时四层卡，销售不渲染', async () => {
    // 前置：mock getDashboard 返回 DASHBOARD_DATA，getMyPoints 返回 POINTS_DATA
    // 触发：mountAs(['engineer'], ['workbench.view', 'points.view']) 等
    // 断言：engineer/group_leader/manager/boss 有 [data-testid="realtime-score"]；sales 无
  });

  it('销售首页渲染两个列表与两个快捷按钮', async () => {
    // 前置：mock getDashboard 返回 SALES_DATA，mock listSupportTickets 返回 5 条，mock listContentDemands 返回 5 条
    // 触发：mountAs(['sales_ops'], ['workbench.view'])
    // 断言：页面包含「我提交的支持单」「内容需求」「提交支持单」「新建内容需求」
  });

  it('销售首页不含积分、验收、结算字样', async () => {
    // 前置：同上
    // 触发：mountAs(['sales_ops'], ['workbench.view'])
    // 断言：wrapper.text() 不包含「积分」「验收」「结算」
  });

  it('销售首页支持单列表为空时显示空状态与新建按钮', async () => {
    // 前置：mock listSupportTickets 返回空列表
    // 触发：mountAs(['sales_ops'], ['workbench.view'])
    // 断言：包含「暂无支持单」和「提交支持单」按钮
  });

  it('销售首页内容需求列表为空时显示空状态与新建按钮', async () => {
    // 前置：mock listContentDemands 返回空列表
    // 触发：mountAs(['sales_ops'], ['workbench.view'])
    // 断言：包含「暂无内容需求」和「新建内容需求」按钮
  });

  it('销售首页支持单列表加载失败显示错误与重试按钮，点击重试再次请求', async () => {
    // 前置：mock listSupportTickets 第一次 reject，第二次 resolve
    // 触发：mountAs(['sales_ops'], ['workbench.view'])，点击重试按钮
    // 断言：第一次显示错误，点击后 listSupportTickets 被调用两次，第二次显示数据
  });

  it('销售首页内容需求列表加载失败显示错误与重试按钮，点击重试再次请求', async () => {
    // 前置：mock listContentDemands 第一次 reject，第二次 resolve
    // 触发：mountAs(['sales_ops'], ['workbench.view'])，点击重试按钮
    // 断言：第一次显示错误，点击后 listContentDemands 被调用两次，第二次显示数据
  });
});

describe('todo card', () => {
  it('有验收权限的角色渲染我待处理卡片并调用待验收队列', async () => {
    // 前置：mock getQueue 返回 QUEUE_DATA
    // 触发：mountAs(['boss'], ['workbench.view', 'acceptance.review'])
    // 断言：getQueue 被调用，todo-card 显示 T-12、待验收任务、去验收
  });

  it('BOSS 通配符权限可触发验收队列', async () => {
    // 前置：mock getQueue 返回 QUEUE_DATA
    // 触发：mountAs(['boss'], ['workbench.view', '*'])
    // 断言：getQueue 被调用，显示待验收任务
  });

  it('工程师不调用验收队列', async () => {
    // 前置：mock getQueue
    // 触发：mountAs(['engineer'], ['workbench.view', 'points.view'])
    // 断言：getQueue 未被调用，todo-card 存在
  });

  it('待处理为空时显示原因说明和下一步', async () => {
    // 前置：mock getDashboard 返回空 tasks
    // 触发：mountAs(['engineer'], ['workbench.view', 'points.view'])
    // 断言：包含「暂无待处理任务」和「去我的计划与任务」
  });

  it('验收队列加载失败显示错误与重试按钮，点击重试再次请求', async () => {
    // 前置：mock getQueue 第一次 reject，第二次 resolve
    // 触发：mountAs(['boss'], ['workbench.view', 'acceptance.review'])，点击重试
    // 断言：getQueue 被调用两次，第二次显示数据
  });
});

describe('task list card', () => {
  it('本月任务为空时显示空状态与去我的计划与任务按钮', async () => {
    // 前置：mock getDashboard 返回空 tasks
    // 触发：mountAs(['engineer'], ['workbench.view', 'points.view'])
    // 断言：包含「暂无本月任务」和「去我的计划与任务」
  });

  it('本月任务列表显示任务编号、标题、负责人、截止日期、状态', async () => {
    // 前置：mock getDashboard 返回含 1 条任务的 DASHBOARD_DATA
    // 触发：mountAs(['engineer'], ['workbench.view', 'points.view'])
    // 断言：包含 taskNo、title、ownerName、dueDate、状态中文
  });
});

describe('role metrics', () => {
  it('指标卡点击跳转对应页面', async () => {
    // 前置：mock getDashboard 返回含 pendingAcceptance 指标的 DASHBOARD_DATA
    // 触发：mountAs(['manager'], ['workbench.view', 'acceptance.review'])，点击待验收指标卡
    // 断言：跳转 /acceptance（或 href 包含 /acceptance）
  });

  it('销售指标卡过滤积分相关', async () => {
    // 前置：mock getDashboard 返回 SALES_DATA
    // 触发：mountAs(['sales_ops'], ['workbench.view'])
    // 断言：不包含「本月积分」「分」字样
  });
});
```

### dashboard-api.spec.ts（预计不动）

本任务不改 api 目录，现有测试保持通过即可。

## 8 明确不准动的地方

- `apps/web/src/api/*.ts`（所有 api 文件）
- `apps/web/src/stores/*`（session store 等）
- `apps/web/src/router/*`
- AppShell 相关组件（侧栏、顶栏、面包屑）
- `apps/web/src/components/base/*`（BaseButton、BaseCard、BaseEmpty、BaseError、BaseSkeleton、PageHeader 等）
- `apps/web/src/components/form/*`
- 其他 views（MyWorkView、AcceptanceView、SupportView 等）
- `apps/web/src/utils/confirm.ts`
- `apps/web/src/composables/usePermission.ts`
- `apps/web/src/styles/tokens.css`
- 后端接口、请求参数、返回字段

## 9 DoD（每条可直接对照代码或命令判定）

1. `DashboardView.vue` 不再 import 任何 `components/base/*` 或 `components/form/*` 组件。
2. `DashboardView.vue` 使用 Element Plus 组件（el-skeleton、el-empty、el-alert、el-button 等），ElMessage 从 `'element-plus'` 导入。
3. 销售角色（sales_ops）页面包含「我提交的支持单」「内容需求」「提交支持单」「新建内容需求」四个元素。
4. 销售角色页面文本不包含「积分」「验收」「结算」三个词（`wrapper.text()` 断言通过）。
5. 销售角色不调用 `getQueue`、不调用 `getMyPoints`（mock 断言未调用）。
6. 有 `acceptance.review` 权限的非销售角色调用 `getQueue({ status: 'pending', pageSize: 10 })`。
7. 无 `acceptance.review` 权限的角色不调用 `getQueue`。
8. 所有错误态有「重试」按钮，点击后重新发起对应请求（测试断言调用次数增加）。
9. 所有空状态有原因说明 + 下一步按钮（测试断言文案存在）。
10. 所有加载态使用 `el-skeleton`（代码审查确认）。
11. 指标卡可点击跳转对应页面（测试断言 href 或路由跳转）。
12. 时间显示使用现有 `formatSubmittedAt` 函数（北京时间），不新造格式化函数。
13. 颜色只使用 CSS 变量（`var(--xxx)`），无硬编码色值（代码审查确认）。
14. 按钮规则：一个区域只有一个 `type="primary"` 主按钮；无权限按钮 `v-if` 隐藏。
15. 现有测试用例全部保留且通过（`npx vitest run apps/web/src/views/DashboardView.spec.ts` 通过）。
16. 不修改 `apps/web/src/api/*.ts`、`stores/*`、`router/*`、AppShell、其他 views（git diff 确认）。
17. 页面里不得直接 `fetch`，所有 HTTP 走 `apps/web/src/api/*.ts`（代码审查确认）。
18. 新建任务按钮跳转 `/tasks/new` 路由（代码审查确认 href 或 router.push）。
19. 视觉验收：5 个角色（张三 demo_boss、许国栋 hw_manager、林建华 hw_leader1、郑雅琴 hw_eng5、何晓琳 hw_sales）浏览器截图无错位、遮挡、空白、文字溢出。
```

### docs/design/P-02-workbench/index.html
```
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>研发工作台 · P-02 工作台</title>
  <style>
    /* OD-LAYOUT-PRIMITIVES v1 — structure only: display, flex/grid, overflow, wrapping, ratio, geometry.
       Put this @layer first; product CSS outside the layer wins ordinary layout rules.
       Native hidden and closed-dialog states take precedence over component display rules. */
    @layer od-layout {
      [hidden]:not([hidden="until-found" i]) { display: none !important; }
      dialog:not([open]) { display: none !important; }

      :where(.od-stack,.od-row,.od-row-top,.od-cluster,.od-grid,.od-field,.od-stat,.od-cell,.od-tile) > :where(*) { min-width: 0; }

      .od-stack   { display: flex; flex-direction: column; gap: var(--od-gap, 8px); }
      .od-row     { display: flex; align-items: center; gap: var(--od-gap, 8px); }
      .od-row-top { display: flex; align-items: flex-start; gap: var(--od-gap, 8px); }
      .od-cluster { display: flex; flex-wrap: wrap; align-items: center; gap: var(--od-gap, 8px); }
      .od-fill    { flex: 1 1 0; min-width: 0; }
      .od-fixed   { flex: none; }
      .od-grid    { display: grid; gap: var(--od-gap, 12px); grid-template-columns: repeat(var(--od-cols, 3), minmax(0, 1fr)); }

      .od-stat, .od-field, .od-cell { display: grid; gap: var(--od-gap, 2px); }
      :where(.od-stat,.od-field,.od-cell) > :where(*) { display: block; }
      .od-tile { display: grid; grid-template-rows: auto 1fr; }
      :where(.od-tile) > :where(*) { display: block; }

      .od-media { display: block; width: 100%; height: auto; aspect-ratio: var(--od-ratio, auto); }
      .od-media-cover { object-fit: cover; }

      .od-icon { display: inline-block; inline-size: var(--od-icon-size, 1em); block-size: var(--od-icon-size, 1em); flex: none; }

      .od-truncate { display: block; max-width: 100%; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
      .od-clamp-2, .od-clamp-3 { display: -webkit-box; -webkit-box-orient: vertical; overflow: hidden; overflow-wrap: anywhere; }
      .od-clamp-2 { -webkit-line-clamp: 2; }
      .od-clamp-3 { -webkit-line-clamp: 3; }
      .od-lines-2 { min-height: calc(2 * 1.4em); }
      .od-nowrap  { white-space: nowrap; }
      .od-keep    { word-break: keep-all; overflow-wrap: anywhere; }

      .od-screen { display: grid; grid-template-rows: auto minmax(0, 1fr) auto; height: 100%; }
      .od-scroll { overflow-y: auto; overscroll-behavior: contain; min-height: 0; }

      .od-rail { display: flex; gap: var(--od-gap, 8px); overflow-x: auto; scroll-snap-type: x proximity; scrollbar-width: none;
                 padding-inline: var(--od-rail-pad, 16px); scroll-padding-inline: var(--od-rail-pad, 16px); }
      .od-rail::-webkit-scrollbar { display: none; }
      :where(.od-rail) > :where(*) { flex: none; scroll-snap-align: start; }
      :where(.od-rail) > :where(:last-child) { margin-inline-end: var(--od-rail-pad, 16px); }

      .od-spacer { flex: none; visibility: hidden; pointer-events: none; }
      .od-touch  { min-width: 44px; min-height: 44px; }
    }
    :root [hidden]:where(:not([hidden="until-found" i])) { display: none; }
    /* /OD-LAYOUT-PRIMITIVES v1 */

    :root {
      --bg: #f8fafc;
      --canvas: #e7e9ee;
      --card: #ffffff;
      --ink: #18181b;
      --sub: #71717a;
      --line: #e4e4e7;
      --line-strong: #d4d4d8;
      --head: #f1f5f9;
      --accent: #4f46e5;
      --accent-hover: #4338ca;
      --accent-soft: #eef2ff;
      --accent-soft-2: #e0e7ff;
      --danger: #dc2626;
      --danger-hover: #b91c1c;
      --danger-soft: #fef2f2;
      --ok: #16a34a;
      --warn: #d97706;
      --warn-ink: #92400e;
      --info: #2563eb;
      --idle: #64748b;
      --draft: #71717a;
      --radius: 10px;
      --radius-sm: 8px;
      --radius-lg: 12px;
      --sidebar: 216px;
      --topbar: 56px;
      --font: Inter, "PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif;
      --text: 14px;
      --motion: 180ms;
      --ease: cubic-bezier(0.2, 0, 0, 1);
      --shadow-dlg: 0 12px 32px rgba(24, 24, 27, 0.14);
      color-scheme: light;
    }

    *, *::before, *::after { box-sizing: border-box; }
    html, body { margin: 0; padding: 0; }
    body {
      background: var(--canvas);
      color: var(--ink);
      font-family: var(--font);
      font-size: var(--text);
      line-height: 1.5;
      -webkit-font-smoothing: antialiased;
    }
    button, input, select, textarea { font: inherit; color: inherit; }
    button { cursor: pointer; }
    :focus-visible {
      outline: 2px solid var(--accent);
      outline-offset: 2px;
    }
    .sr-only {
      position: absolute;
      width: 1px;
      height: 1px;
      padding: 0;
      margin: -1px;
      overflow: hidden;
      clip: rect(0, 0, 0, 0);
      white-space: nowrap;
      border: 0;
    }
    .sprite { position: absolute; width: 0; height: 0; overflow: hidden; }
    .icon-16 { --od-icon-size: 16px; }
    .icon-14 { --od-icon-size: 14px; }

    .canvas { padding: 20px 0 48px; }
    .sheet { width: min(1440px, 100%); margin: 0 auto 28px; }
    .sheet-label {
      display: flex;
      flex-wrap: wrap;
      gap: 8px 16px;
      align-items: baseline;
      padding: 0 4px 8px;
      color: #3f3f46;
      font-size: 13px;
    }
    .sheet-label strong { font-weight: 600; color: #18181b; }
    .frame {
      width: 100%;
      background: var(--bg);
      border: 1px solid var(--line-strong);
      border-radius: var(--radius-lg);
      overflow: hidden;
    }
    @media (min-width: 1280px) {
      .frame-full { height: 900px; }
      .frame-half { height: 560px; }
      .frame-dialog { height: 680px; }
    }

    .app {
      display: flex;
      height: 100%;
      min-height: 100%;
      background: var(--bg);
      color: var(--ink);
    }
    .sidebar {
      width: var(--sidebar);
      flex: none;
      background: var(--card);
      border-right: 1px solid var(--line);
      display: flex;
      flex-direction: column;
      min-height: 0;
    }
    .brand {
      height: var(--topbar);
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 0 16px;
      border-bottom: 1px solid var(--line);
    }
    .mark {
      width: 22px;
      height: 22px;
      flex: none;
      display: block;
    }
    .brand-name {
      font-size: 14px;
      font-weight: 600;
      letter-spacing: -0.01em;
    }
    .nav {
      padding: 8px;
      overflow: auto;
    }
    .group-title {
      margin: 12px 8px 4px;
      font-size: 12px;
      font-weight: 500;
      color: var(--sub);
    }
    .nav-btn {
      display: flex;
      align-items: center;
      gap: 8px;
      width: 100%;
      min-height: 36px;
      padding: 6px 8px;
      border: 0;
      border-radius: var(--radius-sm);
      background: transparent;
      color: var(--ink);
      text-align: left;
    }
    .nav-btn[aria-current="page"] {
      background: var(--accent-soft);
      color: var(--accent);
      font-weight: 600;
    }
    .maincol { min-width: 0; min-height: 0; }
    .topbar {
      height: var(--topbar);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 0 16px;
      background: var(--card);
      border-bottom: 1px solid var(--line);
    }
    .crumbs {
      display: flex;
      align-items: center;
      gap: 6px;
      color: var(--sub);
      font-size: 13px;
    }
    .crumbs [aria-current="page"] { color: var(--ink); font-weight: 600; }
    .icon-btn {
      position: relative;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 32px;
      height: 32px;
      border: 1px solid transparent;
      border-radius: var(--radius-sm);
      background: transparent;
      color: var(--ink);
    }
    .who { display: flex; align-items: center; gap: 8px; }
    .avatar {
      display: grid;
      place-items: center;
      width: 28px;
      height: 28px;
      border-radius: 50%;
      background: var(--accent-soft);
      color: var(--accent);
      font-size: 12px;
      font-weight: 600;
    }
    .who .od-stat { --od-gap: 0; }
    .who-name { font-size: 13px; font-weight: 600; line-height: 1.3; }
    .who-role { font-size: 12px; color: var(--sub); line-height: 1.3; }
    .badge-dot {
      position: absolute;
      top: 6px;
      right: 6px;
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: var(--danger);
      box-shadow: 0 0 0 2px #fff;
    }
    .content { padding: 16px 24px 20px; }
    .page-head { align-items: flex-start; margin-bottom: 14px; }
    h1, h2, h3 { margin: 0; font-weight: 600; letter-spacing: -0.02em; color: var(--ink); }
    h1 { font-size: 20px; line-height: 1.3; }
    h2 { font-size: 15px; line-height: 1.4; }
    h3 { font-size: 14px; line-height: 1.4; }
    .lede { margin: 2px 0 0; color: var(--sub); font-size: 13px; }
    .month {
      display: inline-flex;
      align-items: center;
      height: 24px;
      padding: 0 8px;
      border-radius: 999px;
      background: var(--accent-soft);
      color: var(--accent-hover);
      font-size: 12px;
      font-weight: 600;
    }
    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      min-height: 32px;
      padding: 0 14px;
      border-radius: var(--radius-sm);
      border: 1px solid transparent;
      font-size: 14px;
      font-weight: 500;
      line-height: 1;
      text-decoration: none;
      transition: background-color var(--motion) var(--ease), border-color var(--motion) var(--ease);
    }
    .btn-primary { background: var(--accent); color: #fff; }
    .btn-ghost {
      background: #fff;
      color: var(--ink);
      border-color: var(--line);
    }
    .btn-text {
      background: transparent;
      color: var(--accent);
      border-color: transparent;
      padding: 0 8px;
      min-height: 28px;
    }
    .btn-danger { background: var(--danger); color: #fff; }
    .metrics { --od-cols: 4; --od-gap: 12px; margin-bottom: 14px; }
    .metrics-3 { --od-cols: 3; }
    .metric {
      position: relative;
      display: flex;
      text-align: left;
      padding: 12px 36px 12px 14px;
      background: var(--card);
      border: 1px solid var(--line);
      border-radius: var(--radius);
      color: var(--ink);
    }
    .metric .od-stat { --od-gap: 2px; }
    .metric-num {
      font-size: 28px;
      font-weight: 600;
      line-height: 1.15;
      letter-spacing: -0.03em;
      font-variant-numeric: tabular-nums;
    }
    .metric-label { font-size: 13px; color: var(--sub); }
    .metric-icon {
      position: absolute;
      top: 12px;
      right: 12px;
      color: var(--sub);
    }
    .metric[aria-pressed="true"] {
      border-color: var(--accent);
      background: #f5f7ff;
    }
    .filter-note {
      margin: -4px 0 12px;
      color: #3f3f46;
      font-size: 13px;
    }
    .split {
      display: grid;
      grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
      gap: 12px;
      align-items: start;
      margin-bottom: 12px;
    }
    .split-even { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
    .panel {
      background: var(--card);
      border: 1px solid var(--line);
      border-radius: var(--radius);
    }
    .panel-hd {
      display: flex;
      align-items: center;
      gap: 8px;
      min-height: 40px;
      padding: 0 12px;
      border-bottom: 1px solid var(--line);
    }
    .count-pill {
      min-width: 20px;
      height: 18px;
      padding: 0 6px;
      border-radius: 999px;
      background: var(--head);
      color: #3f3f46;
      font-size: 12px;
      font-weight: 600;
      line-height: 18px;
      text-align: center;
    }
    .panel-hd .spacer { flex: 1; }
    .hint { margin: 0; color: var(--sub); font-size: 12px; }
    .task-list, .feed { list-style: none; margin: 0; padding: 0; }
    .task-row, .feed-row {
      display: grid;
      align-items: center;
      gap: 8px;
      min-height: 40px;
      padding: 4px 12px;
      border-bottom: 1px solid #f4f4f5;
    }
    .task-row { grid-template-columns: 148px 76px minmax(0, 1fr) 56px 132px auto; }
    .feed-row { grid-template-columns: 72px minmax(0, 1fr) auto auto; }
    .tid, .meta-time { color: var(--sub); font-size: 13px; font-variant-numeric: tabular-nums; }
    .status-pair { display: flex; align-items: center; gap: 6px; font-size: 13px; }
    .dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      flex: none;
      background: var(--draft);
    }
    .dot[data-tone="draft"] { background: #71717a; }
    .dot[data-tone="idle"] { background: #64748b; }
    .dot[data-tone="run"] { background: #2563eb; }
    .dot[data-tone="block"] { background: #dc2626; }
    .dot[data-tone="accept"] { background: #d97706; }
    .dot[data-tone="done"] { background: #16a34a; }
    .dot[data-tone="cancel"] { background: #a1a1aa; }
    .is-late { color: #b91c1c; font-weight: 600; }
    .tag {
      display: inline-flex;
      align-items: center;
      height: 20px;
      padding: 0 6px;
      border-radius: 4px;
      font-size: 12px;
      font-weight: 600;
      line-height: 1;
    }
    .tag-high { background: var(--danger-soft); color: #b91c1c; }
    .tag-mid { background: #fffbeb; color: #92400e; }
    .tag-low { background: #f4f4f5; color: #3f3f46; }
    .tag-type { background: var(--accent-soft); color: var(--accent-hover); }
    .menu-wrap { position: relative; }
    .menu {
      position: absolute;
      top: calc(100% + 4px);
      right: 0;
      z-index: 5;
      min-width: 148px;
      padding: 4px;
      background: #fff;
      border: 1px solid var(--line);
      border-radius: var(--radius-sm);
      box-shadow: 0 8px 20px rgba(24, 24, 27, 0.08);
    }
    .menu button {
      display: block;
      width: 100%;
      min-height: 32px;
      padding: 0 10px;
      border: 0;
      border-radius: 6px;
      background: transparent;
      text-align: left;
    }
    .empty {
      padding: 28px 16px;
      text-align: center;
      color: var(--sub);
    }
    .empty p { margin: 0 0 8px; }
    .side-col { display: flex; flex-direction: column; gap: 12px; }
    .team-body { display: flex; gap: 12px; align-items: center; padding: 12px; }
    .ring-wrap {
      width: 84px;
      height: 84px;
      display: grid;
      place-items: center;
      flex: none;
    }
    .ring-wrap > * { grid-area: 1 / 1; }
    .ring { width: 84px; height: 84px; display: block; }
    .ring-copy { text-align: center; }
    .ring-num { font-size: 16px; font-weight: 600; line-height: 1.2; }
    .ring-cap { font-size: 12px; color: var(--sub); }
    .bars { flex: 1; display: flex; flex-direction: column; gap: 8px; min-width: 0; }
    .bar-line { display: flex; align-items: center; gap: 8px; }
    .bar-k { width: 36px; flex: none; font-size: 13px; color: #3f3f46; }
    .bar {
      display: block;
      flex: 1;
      height: 6px;
      border-radius: 999px;
      background: #e4e4e7;
    }
    .bar-fill {
      display: block;
      height: 100%;
      width: var(--p, 0%);
      border-radius: 999px;
      background: var(--accent);
    }
    .bar-v {
      width: 40px;
      flex: none;
      text-align: right;
      font-size: 13px;
      font-variant-numeric: tabular-nums;
    }
    .quick {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
      padding: 12px;
    }
    .quick .btn { width: 100%; }
    .panel.is-on { border-color: var(--accent); }
    .table-wrap { overflow-x: auto; }
    table { width: 100%; border-collapse: collapse; }
    th, td {
      height: 40px;
      padding: 0 12px;
      text-align: left;
      vertical-align: middle;
      white-space: nowrap;
    }
    th {
      background: var(--head);
      color: var(--sub);
      font-size: 12px;
      font-weight: 500;
    }
    td { border-top: 1px solid #f4f4f5; font-size: 14px; }
    .progress-cell { display: flex; align-items: center; gap: 8px; min-width: 120px; }
    .progress-cell .bar { width: 72px; flex: none; }
    tbody tr { cursor: pointer; }

    .dialog-stage { position: relative; min-height: 640px; height: 100%; background: var(--bg); }
    .ghost {
      display: flex;
      height: 100%;
      filter: grayscale(0.2);
    }
    .ghost-side { width: var(--sidebar); background: #fff; border-right: 1px solid var(--line); }
    .ghost-main { flex: 1; }
    .ghost-top { height: var(--topbar); background: #fff; border-bottom: 1px solid var(--line); }
    .ghost-body { padding: 24px; display: grid; gap: 12px; }
    .ghost-block { height: 72px; border: 1px solid var(--line); border-radius: var(--radius); background: #fff; }
    .mask {
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
      background: rgba(24, 24, 27, 0.45);
    }
    .dialog, dialog.modal {
      width: min(480px, calc(100vw - 32px));
      max-height: min(640px, calc(100vh - 48px));
      overflow: auto;
      background: #fff;
      color: var(--ink);
      border: 1px solid var(--line);
      border-radius: var(--radius-lg);
      box-shadow: var(--shadow-dlg);
    }
    dialog.modal { padding: 0; }
    dialog.modal::backdrop { background: rgba(24, 24, 27, 0.45); }
    .dlg-head, .dlg-foot {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 14px 16px;
    }
    .dlg-head { border-bottom: 1px solid var(--line); }
    .dlg-foot { border-top: 1px solid var(--line); justify-content: flex-end; }
    .dlg-head h2, .dlg-head h3 { font-size: 16px; }
    .dlg-body { padding: 16px; display: flex; flex-direction: column; gap: 12px; }
    .dlg-body p { margin: 0; }
    #info-lines { display: flex; flex-direction: column; gap: 8px; }
    .fake, .input, .select, .textarea {
      display: block;
      width: 100%;
      min-height: 32px;
      padding: 6px 10px;
      border: 1px solid var(--line);
      border-radius: var(--radius-sm);
      background: #fff;
      color: var(--ink);
    }
    .textarea { min-height: 72px; resize: vertical; }
    .field-error { margin: 0; color: #b91c1c; font-size: 12px; }
    .summary {
      padding: 8px 10px;
      border-radius: var(--radius-sm);
      background: var(--danger-soft);
      color: #7f1d1d;
      font-size: 13px;
    }
    .summary a { color: #7f1d1d; }
    .choice-row { display: flex; gap: 8px; }
    .choice {
      display: flex;
      align-items: center;
      gap: 6px;
      min-height: 32px;
      padding: 0 10px;
      border: 1px solid var(--line);
      border-radius: var(--radius-sm);
      background: #fff;
    }
    .choice:has(input:checked) {
      border-color: var(--accent);
      background: var(--accent-soft);
    }
    .check { display: flex; align-items: center; gap: 8px; min-height: 32px; }
    .app.is-collapsed .sidebar { width: 64px; }
    .app.is-collapsed .brand-name,
    .app.is-collapsed .group-title,
    .app.is-collapsed .nav-label { display: none; }
    .app.is-collapsed .nav-btn { justify-content: center; }
    .app.is-collapsed .brand { justify-content: center; padding: 0; }

    .design-note {
      width: min(1440px, 100%);
      margin: 0 auto;
      padding: 0 4px 32px;
      color: #3f3f46;
      font-size: 13px;
    }
    .design-note p { margin: 0 0 4px; }

    @media (hover: hover) {
      .nav-btn:hover { background: #f4f4f5; }
      .nav-btn[aria-current="page"]:hover { background: var(--accent-soft-2); color: var(--accent-hover); }
      .icon-btn:hover, .menu button:hover, .btn-text:hover { background: var(--accent-soft); }
      .btn-primary:hover { background: var(--accent-hover); color: #fff; }
      .btn-ghost:hover { background: #f4f4f5; color: var(--ink); }
      .btn-danger:hover { background: var(--danger-hover); color: #fff; }
      .metric:hover { border-color: #c7d2fe; }
      tbody tr:hover { background: #f8fafc; }
      .task-row:hover, .feed-row:hover { background: #fafafa; }
    }
    @media (max-width: 1023px) {
      .app { flex-direction: column; height: auto; }
      .sidebar { width: 100%; border-right: 0; border-bottom: 1px solid var(--line); }
      .app.is-collapsed .sidebar { width: 100%; }
      .nav { display: flex; gap: 4px; overflow-x: auto; }
      .group-title { display: none; }
      .nav-btn { width: auto; }
      .split, .split-even, .metrics, .metrics-3 { grid-template-columns: 1fr 1fr; }
      .task-row, .feed-row { grid-template-columns: 1fr; justify-items: start; }
      .content { padding: 16px 12px 20px; }
      .quick { grid-template-columns: 1fr; }
    }
    @media (max-width: 640px) {
      .metrics, .metrics-3, .split, .split-even { grid-template-columns: 1fr; }
      .page-head { flex-direction: column; }
      h1 { font-size: 18px; }
    }
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after {
        transition: none !important;
        animation: none !important;
      }
    }
  </style>
</head>
<body>
  <svg class="sprite" aria-hidden="true" focusable="false">
    <symbol id="i-grid" viewBox="0 0 24 24">
      <rect x="4" y="4" width="6.5" height="6.5" rx="1" fill="none" stroke="currentColor" stroke-width="1.75"/>
      <rect x="13.5" y="4" width="6.5" height="6.5" rx="1" fill="none" stroke="currentColor" stroke-width="1.75"/>
      <rect x="4" y="13.5" width="6.5" height="6.5" rx="1" fill="none" stroke="currentColor" stroke-width="1.75"/>
      <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1" fill="none" stroke="currentColor" stroke-width="1.75"/>
    </symbol>
    <symbol id="i-list" viewBox="0 0 24 24">
      <path d="M8 7h12M8 12h12M8 17h12" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/>
      <path d="M4.5 7h.01M4.5 12h.01M4.5 17h.01" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>
    </symbol>
    <symbol id="i-users" viewBox="0 0 24 24">
      <circle cx="9" cy="9" r="3" fill="none" stroke="currentColor" stroke-width="1.75"/>
      <path d="M4 18.5c.6-2.4 2.5-3.8 5-3.8s4.4 1.4 5 3.8" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/>
      <circle cx="16.5" cy="9.5" r="2.2" fill="none" stroke="currentColor" stroke-width="1.75"/>
      <path d="M16 14.8c1.8.2 3.2 1.2 3.8 3.2" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/>
    </symbol>
    <symbol id="i-plus" viewBox="0 0 24 24">
      <path d="M12 5.5v13M5.5 12h13" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/>
    </symbol>
    <symbol id="i-check" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="1.75"/>
      <path d="M8.5 12.2l2.3 2.3 4.7-5" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/>
    </symbol>
    <symbol id="i-card" viewBox="0 0 24 24">
      <rect x="3.5" y="6" width="17" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="1.75"/>
      <path d="M3.5 10h17" fill="none" stroke="currentColor" stroke-width="1.75"/>
    </symbol>
    <symbol id="i-star" viewBox="0 0 24 24">
      <path d="M12 4.8l1.8 3.8 4.2.5-3.1 2.9.8 4.1L12 14.2 8.3 16.1l.8-4.1L6 9.1l4.2-.5L12 4.8z" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"/>
    </symbol>
    <symbol id="i-life" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="1.75"/>
      <circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="1.75"/>
      <path d="M12 4v5M12 15v5M4 12h5M15 12h5" fill="none" stroke="currentColor" stroke-width="1.75"/>
    </symbol>
    <symbol id="i-file" viewBox="0 0 24 24">
      <path d="M7 3.8h7l4 4V20a1.2 1.2 0 0 1-1.2 1.2H7.2A1.2 1.2 0 0 1 6 20V5a1.2 1.2 0 0 1 1-1.2z" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"/>
      <path d="M14 3.8V8h4.2" fill="none" stroke="currentColor" stroke-width="1.75"/>
    </symbol>
    <symbol id="i-bulb" viewBox="0 0 24 24">
      <path d="M9 17h6M9.5 20h5" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/>
      <path d="M8 14.2A5.5 5.5 0 1 1 16 14c-.7.8-1.2 1.5-1.3 2.5H9.3C9.2 15.5 8.7 15 8 14.2z" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"/>
    </symbol>
    <symbol id="i-bell" viewBox="0 0 24 24">
      <path d="M6.5 16.5h11l-1.1-2V10a4.4 4.4 0 0 0-8.8 0v4.5l-1.1 2z" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"/>
      <path d="M10 16.5a2 2 0 0 0 4 0" fill="none" stroke="currentColor" stroke-width="1.75"/>
    </symbol>
    <symbol id="i-gear" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="1.75"/>
      <path d="M12 4.5v2M12 17.5v2M4.5 12h2M17.5 12h2M6.4 6.4l1.4 1.4M16.2 16.2l1.4 1.4M17.6 6.4l-1.4 1.4M7.8 16.2l-1.4 1.4" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/>
    </symbol>
    <symbol id="i-panel" viewBox="0 0 24 24">
      <rect x="3.5" y="5" width="17" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="1.75"/>
      <path d="M9 5v14" fill="none" stroke="currentColor" stroke-width="1.75"/>
    </symbol>
    <symbol id="i-more" viewBox="0 0 24 24">
      <circle cx="6" cy="12" r="1.2" fill="currentColor"/>
      <circle cx="12" cy="12" r="1.2" fill="currentColor"/>
      <circle cx="18" cy="12" r="1.2" fill="currentColor"/>
    </symbol>
    <symbol id="i-alert" viewBox="0 0 24 24">
      <path d="M12 4.5l8 14.5H4L12 4.5z" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"/>
      <path d="M12 10v4" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/>
      <circle cx="12" cy="16.5" r="0.8" fill="currentColor"/>
    </symbol>
    <symbol id="i-send" viewBox="0 0 24 24">
      <path d="M4.5 12L19 5.5 13 19.5l-1.8-6.2L4.5 12z" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"/>
    </symbol>
    <symbol id="i-pie" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="1.75"/>
      <path d="M12 12V4.2M12 12l6.2 3.4" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/>
    </symbol>
    <symbol id="i-inbox" viewBox="0 0 24 24">
      <path d="M4 13l2.2-7h11.6L20 13v5.2a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V13z" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"/>
      <path d="M4 13h4.2l1 2h5.6l1-2H20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"/>
    </symbol>
    <symbol id="i-close" viewBox="0 0 24 24">
      <path d="M7 7l10 10M17 7L7 17" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/>
    </symbol>
  </svg>

  <div class="sr-only" aria-live="polite" id="live"></div>

  <main class="canvas">
    <section class="sheet" aria-label="画板 1 经理视角">
      <div class="sheet-label">
        <strong>画板 1</strong>
        <span>经理 · 许国栋</span>
        <span>1440 × 900</span>
      </div>
      <div class="frame frame-full">
        <div class="app" data-board="manager">
          <aside class="sidebar">
            <div class="brand">
              <svg class="mark" viewBox="0 0 22 22" aria-hidden="true">
                <rect width="22" height="22" rx="6" fill="#4f46e5"/>
                <path d="M6 11.2l3 3 7-7" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
              <span class="brand-name">研发工作台</span>
            </div>
            <nav class="nav" aria-label="经理菜单">
              <p class="group-title">工作</p>
              <button type="button" class="nav-btn" data-action="nav" data-nav="home" aria-current="page">
                <svg class="od-icon icon-16" aria-hidden="true"><use href="#i-grid"/></svg>
                <span class="nav-label">工作台</span>
              </button>
              <button type="button" class="nav-btn" data-action="nav" data-nav="mine">
                <svg class="od-icon icon-16" aria-hidden="true"><use href="#i-list"/></svg>
                <span class="nav-label">我的计划与任务</span>
              </button>
              <button type="button" class="nav-btn" data-action="nav" data-nav="team">
                <svg class="od-icon icon-16" aria-hidden="true"><use href="#i-users"/></svg>
                <span class="nav-label">团队计划</span>
              </button>
              <button type="button" class="nav-btn" data-action="open-create">
                <svg class="od-icon icon-16" aria-hidden="true"><use href="#i-plus"/></svg>
                <span class="nav-label">新建任务</span>
              </button>
              <p class="group-title">审批与结算</p>
              <button type="button" class="nav-btn" data-action="nav" data-nav="accept">
                <svg class="od-icon icon-16" aria-hidden="true"><use href="#i-check"/></svg>
                <span class="nav-label">验收中心</span>
              </button>
              <button type="button" class="nav-btn" data-action="nav" data-nav="settle">
                <svg class="od-icon icon-16" aria-hidden="true"><use href="#i-card"/></svg>
                <span class="nav-label">结算中心</span>
              </button>
              <button type="button" class="nav-btn" data-action="nav" data-nav="points">
                <svg class="od-icon icon-16" aria-hidden="true"><use href="#i-star"/></svg>
                <span class="nav-label">我的积分与结算</span>
              </button>
              <p class="group-title">协作</p>
              <button type="button" class="nav-btn" data-action="nav" data-nav="support">
                <svg class="od-icon icon-16" aria-hidden="true"><use href="#i-life"/></svg>
                <span class="nav-label">支持中心</span>
              </button>
              <button type="button" class="nav-btn" data-action="nav" data-nav="content">
                <svg class="od-icon icon-16" aria-hidden="true"><use href="#i-file"/></svg>
                <span class="nav-label">内容需求</span>
              </button>
              <button type="button" class="nav-btn" data-action="open-suggest">
                <svg class="od-icon icon-16" aria-hidden="true"><use href="#i-bulb"/></svg>
                <span class="nav-label">工作建议</span>
              </button>
              <button type="button" class="nav-btn" data-action="inbox">
                <svg class="od-icon icon-16" aria-hidden="true"><use href="#i-bell"/></svg>
                <span class="nav-label">消息中心</span>
              </button>
              <p class="group-title">设置</p>
              <button type="button" class="nav-btn" data-action="nav" data-nav="settings">
                <svg class="od-icon icon-16" aria-hidden="true"><use href="#i-gear"/></svg>
                <span class="nav-label">偏好设置</span>
              </button>
            </nav>
          </aside>
          <div class="maincol od-screen">
            <header class="topbar">
              <div class="od-row">
                <button type="button" class="icon-btn" data-action="collapse" aria-pressed="false" aria-label="折叠侧栏">
                  <svg class="od-icon icon-16" aria-hidden="true"><use href="#i-panel"/></svg>
                </button>
                <nav class="crumbs" aria-label="面包屑">
                  <span>研发工作台</span>
                  <span aria-hidden="true">/</span>
                  <span aria-current="page">工作台</span>
                </nav>
              </div>
              <div class="od-row">
                <button type="button" class="icon-btn" data-action="inbox" aria-label="消息中心，有未读">
                  <svg class="od-icon icon-16" aria-hidden="true"><use href="#i-bell"/></svg>
                  <span class="badge-dot" data-badge></span>
                </button>
                <div class="who">
                  <span class="avatar" aria-hidden="true">许</span>
                  <span class="od-stat">
                    <span class="who-name">许国栋</span>
                    <span class="who-role">经理</span>
                  </span>
                </div>
              </div>
            </header>
            <div class="content od-scroll">
              <div class="page-head od-row">
                <div class="od-fill">
                  <div class="od-row">
                    <h1>早上好，许国栋</h1>
                    <span class="month">2026 年 11 月</span>
                  </div>
                  <p class="lede">处理待验收事项，并查看团队本月进度。</p>
                </div>
                <button type="button" class="btn btn-primary" data-action="open-create">
                  <svg class="od-icon icon-14" aria-hidden="true"><use href="#i-plus"/></svg>
                  <span>新建任务</span>
                </button>
              </div>

              <div class="od-grid metrics">
                <button type="button" class="metric" data-action="filter" data-key="accept" aria-pressed="false">
                  <svg class="od-icon icon-16 metric-icon" aria-hidden="true"><use href="#i-inbox"/></svg>
                  <span class="od-stat">
                    <span class="metric-num od-nowrap" data-count="accept">6</span>
                    <span class="metric-label">待验收</span>
                  </span>
                </button>
                <button type="button" class="metric" data-action="filter" data-key="risk" aria-pressed="false">
                  <svg class="od-icon icon-16 metric-icon" aria-hidden="true"><use href="#i-alert"/></svg>
                  <span class="od-stat">
                    <span class="metric-num od-nowrap" data-count="risk">2</span>
                    <span class="metric-label">高风险</span>
                  </span>
                </button>
                <button type="button" class="metric" data-action="filter" data-key="settle" aria-pressed="false">
                  <svg class="od-icon icon-16 metric-icon" aria-hidden="true"><use href="#i-send"/></svg>
                  <span class="od-stat">
                    <span class="metric-num od-nowrap" data-count="settle">1</span>
                    <span class="metric-label">待发布结算</span>
                  </span>
                </button>
                <button type="button" class="metric" data-action="filter" data-key="rate" aria-pressed="false">
                  <svg class="od-icon icon-16 metric-icon" aria-hidden="true"><use href="#i-pie"/></svg>
                  <span class="od-stat">
                    <span class="metric-num od-nowrap" data-count="rate">78%</span>
                    <span class="metric-label">验收完成率</span>
                  </span>
                </button>
              </div>
              <p class="filter-note" data-note hidden></p>

              <div class="split">
                <section class="panel" aria-labelledby="pending-title">
                  <div class="panel-hd">
                    <h2 id="pending-title">我待处理</h2>
                    <span class="count-pill" data-count="queue">6</span>
                    <span class="spacer"></span>
                    <div class="menu-wrap">
                      <button type="button" class="btn btn-text" data-action="menu" aria-expanded="false" aria-controls="more-manager">
                        更多
                        <svg class="od-icon icon-14" aria-hidden="true"><use href="#i-more"/></svg>
                      </button>
                      <div class="menu" id="more-manager" role="menu" hidden>
                        <button type="button" role="menuitem" data-action="only-overdue">只看逾期</button>
                        <button type="button" role="menuitem" data-action="export">导出当前列表</button>
                      </div>
                    </div>
                  </div>
                  <ul class="task-list" data-list="pending">
                    <li class="task-row" data-queue="pending" data-id="RW-1108" data-status="待验收" data-risk="high" data-overdue="true" data-owner="郑雅琴" data-title="订单预占超时自动回滚" data-date="11月12日">
                      <span class="status-pair"><i class="dot" data-tone="accept"></i><span data-status-text>待验收</span><span class="tag tag-high">高风险</span></span>
                      <span class="tid">RW-1108</span>
                      <span class="od-truncate" data-title-text>订单预占超时自动回滚</span>
                      <span>郑雅琴</span>
                      <span class="od-nowrap is-late" data-due>11月12日 逾期</span>
                      <button type="button" class="btn btn-text" data-action="accept">去验收</button>
                    </li>
                    <li class="task-row" data-queue="pending" data-id="RW-1115" data-status="待验收" data-risk="high" data-overdue="false" data-owner="林建华" data-title="权限继承越权回归" data-date="11月18日">
                      <span class="status-pair"><i class="dot" data-tone="accept"></i><span data-status-text>待验收</span><span class="tag tag-high">高风险</span></span>
                      <span class="tid">RW-1115</span>
                      <span class="od-truncate" data-title-text>权限继承越权回归</span>
                      <span>林建华</span>
                      <span class="od-nowrap" data-due>11月18日</span>
                      <button type="button" class="btn btn-text" data-action="accept">去验收</button>
                    </li>
                    <li class="task-row" data-queue="pending" data-id="RW-1126" data-status="待验收" data-risk="no" data-overdue="false" data-owner="郑雅琴" data-title="月结报表导出耗时优化" data-date="11月20日">
                      <span class="status-pair"><i class="dot" data-tone="accept"></i><span data-status-text>待验收</span></span>
                      <span class="tid">RW-1126</span>
                      <span class="od-truncate" data-title-text>月结报表导出耗时优化</span>
                      <span>郑雅琴</span>
                      <span class="od-nowrap" data-due>11月20日</span>
                      <button type="button" class="btn btn-text" data-action="accept">去验收</button>
                    </li>
                    <li class="task-row" data-queue="pending" data-id="RW-1133" data-status="待验收" data-risk="no" data-overdue="false" data-owner="林建华" data-title="消息未读数按会话聚合" data-date="11月22日">
                      <span class="status-pair"><i class="dot" data-tone="accept"></i><span data-status-text>待验收</span></span>
                      <span class="tid">RW-1133</span>
                      <span class="od-truncate" data-title-text>消息未读数按会话聚合</span>
                      <span>林建华</span>
                      <span class="od-nowrap" data-due>11月22日</span>
                      <button type="button" class="btn btn-text" data-action="accept">去验收</button>
                    </li>
                    <li class="task-row" data-queue="pending" data-id="RW-1140" data-status="待验收" data-risk="no" data-overdue="false" data-owner="郑雅琴" data-title="支持单附件预览白屏" data-date="11月25日">
                      <span class="status-pair"><i class="dot" data-tone="accept"></i><span data-status-text>待验收</span></span>
                      <span class="tid">RW-1140</span>
                      <span class="od-truncate" data-title-text>支持单附件预览白屏</span>
                      <span>郑雅琴</span>
                      <span class="od-nowrap" data-due>11月25日</span>
                      <button type="button" class="btn btn-text" data-action="accept">去验收</button>
                    </li>
                    <li class="task-row" data-queue="pending" data-id="RW-1148" data-status="待验收" data-risk="no" data-overdue="false" data-owner="林建华" data-title="验收清单必填项补齐" data-date="11月27日">
                      <span class="status-pair"><i class="dot" data-tone="accept"></i><span data-status-text>待验收</span></span>
                      <span class="tid">RW-1148</span>
                      <span class="od-truncate" data-title-text>验收清单必填项补齐</span>
                      <span>林建
…（截断，原文 103767 字符）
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

### apps/web/src/api/dashboard.ts
```
import { get } from './client';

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

const METRIC_LABELS: Record<string, string> = {
  monthTasks: '本月任务',
  completed: '本月完成',
  points: '本月积分',
  pendingAcceptance: '待验收',
  teamTasks: '团队任务',
  completionRate: '完成率',
  teamPoints: '团队积分',
  companyTasks: '全公司任务',
  companyPoints: '全公司积分',
  supportTickets: '我的支持单',
  pendingConfirm: '待确认',
  contentDemands: '我的内容需求',
  pendingProcess: '待处理',
};

const UNITS: Record<string, string> = {
  points: '分',
  teamPoints: '分',
  companyPoints: '分',
  completionRate: '%',
};

interface MetricsResponse {
  role: string;
  cards: Record<string, number | string>;
}

interface TasksResponse {
  items: Array<{
    id: number;
    task_no: string;
    title: string;
    status: string;
    priority: string;
    due_date: string;
    owner_name: string;
  }>;
  page: number;
  pageSize: number;
  total: number;
}

function currentMonth(): string {
  return new Date().toISOString().slice(0, 7);
}

export async function getDashboard(month?: string): Promise<DashboardData> {
  const targetMonth = month ?? currentMonth();
  const [metrics, tasks] = await Promise.all([
    get<MetricsResponse>('/dashboard/metrics', { query: { month: targetMonth } }),
    get<TasksResponse>('/dashboard/tasks', {
      query: { month: targetMonth, page: 1, pageSize: 8 },
    }),
  ]);

  return {
    metrics: Object.entries(metrics.cards).map(([key, value]) => ({
      key,
      label: METRIC_LABELS[key] ?? key,
      value,
      ...(UNITS[key] ? { unit: UNITS[key] } : {}),
    })),
    tasks: tasks.items.map((item) => ({
      id: item.id,
      taskNo: item.task_no,
      title: item.title,
      status: item.status,
      priority: item.priority,
      dueDate: item.due_date,
      ownerName: item.owner_name,
    })),
  };
}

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

interface TeamLoadApiRow {
  user_id: number;
  user_name: string;
  org_unit: string;
  capacity: number;
  planned_days: number;
  load_rate: number;
  wip_count: number;
  overdue_count: number;
}

export async function getTeamLoad(month?: string): Promise<TeamLoad[]> {
  const rows = await get<TeamLoadApiRow[]>('/dashboard/team-load', {
    query: { month: month ?? currentMonth() },
  });
  return rows.map((row) => ({
    userId: row.user_id,
    userName: row.user_name,
    orgUnit: row.org_unit,
    capacity: row.capacity,
    plannedDays: row.planned_days,
    loadRate: row.load_rate,
    wipCount: row.wip_count,
    overdueCount: row.overdue_count,
  }));
}

```

### apps/web/src/api/support.ts
```
import { get, post } from './client';

export type SupportTicketStatus =
  | 'pending_evaluation'
  | 'claimed'
  | 'processing'
  | 'pending_rd_acceptance'
  | 'pending_review'
  | 'closed'
  | 'cancelled';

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

interface SupportTicketApiRow {
  id: number;
  ticketNo: string;
  title?: string;
  customer: string;
  model: string | null;
  fwVersion: string | null;
  issue: string;
  repro: string | null;
  expectedAt: string | null;
  contact: string | null;
  priority: string;
  tier: string;
  status: string;
  tierStatus?: string | null;
  submitterId?: number;
  assigneeId?: number | null;
  rootCause?: string | null;
  action?: string | null;
  verification?: string | null;
  isInternal?: boolean;
  isDuplicate?: boolean;
  confirmedAt?: string | null;
  submitterName?: string;
  createdAt: string;
  updatedAt: string;
}

function toTicket(row: SupportTicketApiRow): SupportTicket {
  return {
    id: String(row.id),
    ticketNo: row.ticketNo,
    title: row.title ?? row.issue,
    customer: row.customer,
    model: row.model,
    fwVersion: row.fwVersion,
    issue: row.issue,
    repro: row.repro,
    expectedAt: row.expectedAt,
    contact: row.contact,
    priority: row.priority as SupportTicketPriority,
    tier: (row.tier === 'PROJECT' ? 'PROJECT' : row.tier) as SupportTicketTier,
    status: row.status as SupportTicketStatus,
    ...(row.tierStatus !== undefined ? { tierStatus: row.tierStatus } : {}),
    ...(row.submitterId !== undefined ? { submitterId: row.submitterId } : {}),
    ...(row.assigneeId !== undefined ? { assigneeId: row.assigneeId } : {}),
    ...(row.rootCause !== undefined ? { rootCause: row.rootCause } : {}),
    ...(row.action !== undefined ? { action: row.action } : {}),
    ...(row.verification !== undefined
      ? { verification: row.verification }
      : {}),
    ...(row.isInternal !== undefined ? { isInternal: row.isInternal } : {}),
    ...(row.isDuplicate !== undefined
      ? { isDuplicate: row.isDuplicate }
      : {}),
    ...(row.confirmedAt !== undefined ? { confirmedAt: row.confirmedAt } : {}),
    submitterName: row.submitterName ?? '',
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export async function listSupportTickets(
  params: SupportTicketListParams = {},
): Promise<SupportTicketListResponse> {
  const response = await get<{
    items: SupportTicketApiRow[];
    page: number;
    pageSize: number;
    total: number;
  }>('/support/tickets', {
    query: {
      page: params.page ?? 1,
      pageSize: params.pageSize ?? 20,
      ...(params.status ? { status: params.status } : {}),
      ...(params.priority ? { priority: params.priority } : {}),
      ...(params.tier ? { tier: params.tier } : {}),
      ...(params.keyword ? { keyword: params.keyword } : {}),
      scope: params.scope ?? 'mine',
    },
  });
  return {
    items: (response.items ?? []).map(toTicket),
    page: response.page,
    pageSize: response.pageSize,
    total: response.total,
  };
}

export async function getSupportTicket(id: string): Promise<SupportTicket> {
  const row = await get<SupportTicketApiRow>(
    `/support/tickets/${encodeURIComponent(id)}`,
  );
  return toTicket(row);
}

export function createSupportTicket(
  input: CreateSupportTicketInput,
): Promise<SupportTicket> {
  return post<SupportTicket>('/support/tickets', { body: input });
}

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

export async function getSupportEvents(id: string): Promise<SupportEvent[]> {
  const rows = await get<
    Array<{
      id: number;
      ticketId: number;
      eventType: string;
      fromStatus: string | null;
      toStatus: string;
      operatorId: number;
      note: string | null;
      createdAt: string;
    }>
  >(`/support/tickets/${encodeURIComponent(id)}/events`);
  return rows;
}

export type SupportTransitionTarget =
  | 'pending_evaluation'
  | 'claimed'
  | 'processing'
  | 'pending_rd_acceptance'
  | 'pending_review'
  | 'closed'
  | 'cancelled';

export function transitionTicket(
  id: string,
  to: SupportTransitionTarget,
  note?: string,
): Promise<unknown> {
  return post(`/support/tickets/${encodeURIComponent(id)}/transition`, {
    body: {
      to,
      ...(note !== undefined ? { note } : {}),
    },
  });
}

export function claimSupportTicket(id: string): Promise<unknown> {
  return transitionTicket(id, 'claimed');
}

export function startSupportTicket(id: string): Promise<unknown> {
  return transitionTicket(id, 'processing');
}

export function submitSupportAcceptance(
  id: string,
  evidence: { rootCause: string; action: string; verification: string },
): Promise<unknown> {
  return post(`/support/${encodeURIComponent(id)}/evidence`, {
    body: {
      root_cause: evidence.rootCause,
      action: evidence.action,
      verification: evidence.verification,
    },
  });
}

export function approveTier(
  id: string,
  approve: boolean,
  reason?: string,
): Promise<unknown> {
  return post(`/support/${encodeURIComponent(id)}/tier/approve`, {
    body: {
      approve,
      ...(reason !== undefined ? { reason } : {}),
    },
  });
}

export function confirmSupportTicket(id: string): Promise<unknown> {
  return post(`/support/${encodeURIComponent(id)}/confirm`, {
    body: { confirmed: true },
  });
}

export function reopenSupportTicket(id: string, reason: string): Promise<unknown> {
  return post(`/support/${encodeURIComponent(id)}/reopen`, {
    body: { reason },
  });
}

export function evaluateTier(
  id: string,
  tier?: 'S1' | 'S2' | 'S2L',
): Promise<unknown> {
  return post(`/support/${encodeURIComponent(id)}/tier/evaluate`, {
    body: { tier },
  });
}

```

### apps/web/src/api/content.ts
```
import { del, get, patch, post } from './client';

export type ContentDemandStatus =
  | 'draft'
  | 'submitted'
  | 'pooled'
  | 'rejected'
  | 'withdrawn'
  | 'claimed'
  | 'executing'
  | 'pending_review'
  | 'published'
  | 'confirmed';

export type ContentDemandKind =
  | 'ARTICLE'
  | 'VIDEO'
  | 'TUTORIAL'
  | 'CASE_STUDY'
  | 'WHITEPAPER'
  | 'OTHER';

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

export async function listContentDemands(
  params: ContentDemandListParams = {},
): Promise<ContentDemandListResponse> {
  const response = await get<ContentDemandListResponse>('/content', {
    query: {
      page: params.page ?? 1,
      pageSize: params.pageSize ?? 20,
      ...(params.status ? { status: params.status } : {}),
    },
  });
  const keyword = params.keyword?.trim().toLowerCase();
  const items = keyword
    ? (response.items ?? []).filter(
        (item) =>
          item.demandNo.toLowerCase().includes(keyword) ||
          item.title.toLowerCase().includes(keyword),
      )
    : (response.items ?? []);
  return {
    items,
    page: response.page,
    pageSize: response.pageSize,
    total: response.total,
  };
}

export function getContentDemand(id: number): Promise<ContentDemand> {
  return get(`/content/${id}`);
}

export function createContentDemand(
  data: ContentDemandInput,
): Promise<ContentDemand> {
  return post('/content', { body: data });
}

export function updateContentDemand(
  id: number,
  data: Partial<ContentDemandInput>,
): Promise<ContentDemand> {
  return patch(`/content/${id}`, { body: data });
}

export function withdrawContentDemand(id: number): Promise<ContentDemand> {
  return post(`/content/${id}/withdraw`);
}

export function reviewContentDemand(
  id: number,
  data: ContentReviewInput,
): Promise<ContentDemand> {
  return post(`/content/${id}/review`, { body: data });
}

export function assignContentDemand(
  id: number,
  assigneeId: number,
): Promise<ContentDemand> {
  return post(`/content/${id}/assign`, { body: { assigneeId } });
}

export function claimContentDemand(id: number): Promise<ContentDemand> {
  return post(`/content/${id}/claim`);
}

export function confirmPublishContentDemand(id: number): Promise<ContentDemand> {
  return post(`/content/${id}/confirm`);
}

export function deleteContentDemand(id: number): Promise<void> {
  return del(`/content/${id}`);
}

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

## 你上一轮写入、当前工作树中的文件（在此基础上修改，输出时仍给整文件）
### apps/web/src/components/dashboard/RealtimeScoreCard.vue
```
<script setup lang="ts">
import { computed } from 'vue';
import type { RealtimeScore } from '../../api/points';

const props = withDefaults(
  defineProps<{
    realtime?: RealtimeScore | null;
    loading?: boolean;
  }>(),
  { realtime: null, loading: false },
);

const layers = computed(() => {
  const value = props.realtime;
  return [
    { key: 'settled', label: '已结算', value: value?.settled ?? 0 },
    { key: 'confirmed', label: '已确认', value: value?.confirmed ?? 0 },
    { key: 'pending', label: '待确认', value: value?.pending ?? 0 },
    { key: 'estimatedMax', label: '最多可再得', value: value?.estimatedMax ?? 0 },
  ];
});

const estimatedTotal = computed(
  () =>
    props.realtime?.estimatedTotal ??
    layers.value.reduce((total, layer) => total + layer.value, 0),
);
</script>

<template>
  <el-card class="realtime-card" data-testid="realtime-score">
    <template #header>
      <div class="card-header">
        <span class="card-title">实时积分</span>
      </div>
    </template>

    <el-skeleton v-if="loading" :rows="4" animated />

    <template v-else>
      <div class="realtime-layers">
        <div v-for="layer in layers" :key="layer.key" class="realtime-layer">
          <span class="realtime-label">{{ layer.label }}</span>
          <strong class="realtime-value">{{ layer.value }}</strong>
        </div>
      </div>
      <div class="realtime-total">
        <span>预计上限</span>
        <strong>{{ estimatedTotal }}</strong>
      </div>
      <p class="realtime-note">过程参考，以结算为准</p>
    </template>
  </el-card>
</template>

<style scoped>
.realtime-card {
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.card-header {
  display: flex;
  align-items: center;
  min-height: 24px;
}

.card-title {
  font-size: 14px;
  font-weight: 650;
  color: var(--fg);
}

.realtime-layers {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.realtime-layer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 32px;
  padding: 7px 9px;
  border-radius: var(--r-md);
  background: var(--surface-2);
}

.realtime-label {
  font-size: 11.5px;
  color: var(--muted);
}

.realtime-value {
  font-family: var(--font-display);
  font-size: 16px;
  font-variant-numeric: tabular-nums;
  color: var(--fg);
}

.realtime-total {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 10px;
  padding-top: 9px;
  border-top: 1px solid var(--border);
  font-size: 11.5px;
  color: var(--muted);
}

.realtime-total strong {
  color: var(--accent);
  font-family: var(--font-display);
  font-size: 18px;
}

.realtime-note {
  margin: 7px 0 0;
  font-size: 10.5px;
  color: var(--faint);
  text-align: right;
}
</style>

```

### apps/web/src/components/dashboard/RoleMetrics.vue
```
<script setup lang="ts">
import { computed, type Component } from 'vue';
import {
  CircleCheck,
  Clock,
  DataAnalysis,
  Document,
  Star,
  Tickets,
  TrendCharts,
} from '@element-plus/icons-vue';
import type { DashboardMetric } from '../../api/dashboard';

const props = defineProps<{
  metrics: DashboardMetric[];
  role: string;
  loading?: boolean;
}>();

const METRIC_ICONS: Record<string, Component> = {
  monthTasks: Tickets,
  completed: CircleCheck,
  points: Star,
  teamPoints: Star,
  companyPoints: Star,
  pendingAcceptance: Clock,
  teamTasks: TrendCharts,
  completionRate: DataAnalysis,
  supportTickets: Tickets,
  pendingConfirm: CircleCheck,
  contentDemands: Document,
  pendingProcess: Clock,
};

const HREF_BY_KEY: Record<string, string> = {
  pendingAcceptance: '/acceptance',
  monthTasks: '/my-work',
  completed: '/my-work',
  points: '/points',
  teamPoints: '/points',
  companyPoints: '/points',
  supportTickets: '/support',
  pendingConfirm: '/support',
  contentDemands: '/content',
  pendingProcess: '/content',
};

const visibleMetrics = computed(() => {
  if (props.role !== 'sales_ops') {
    return props.metrics;
  }
  return props.metrics.filter(
    (item) => !/score|points/i.test(item.key) && !/分/.test(item.label),
  );
});

function iconFor(key: string): Component {
  return METRIC_ICONS[key] ?? DataAnalysis;
}

function hrefFor(key: string): string {
  return HREF_BY_KEY[key] ?? '';
}
</script>

<template>
  <div class="role-metrics" data-testid="role-metrics">
    <el-card
      v-for="metric in visibleMetrics"
      :key="metric.key"
      class="metric-card"
      shadow="never"
    >
      <a
        v-if="hrefFor(metric.key)"
        class="metric-link"
        :href="hrefFor(metric.key)"
      >
        <component :is="iconFor(metric.key)" class="metric-icon" />
        <span class="metric-body">
          <el-skeleton v-if="loading" :rows="1" animated class="metric-skeleton" />
          <template v-else>
            <span class="metric-value">
              {{ metric.value
              }}<small v-if="metric.unit" class="metric-unit">{{
                metric.unit
              }}</small>
            </span>
            <span class="metric-label">{{ metric.label }}</span>
          </template>
        </span>
      </a>
      <div v-else class="metric-link metric-link--static">
        <component :is="iconFor(metric.key)" class="metric-icon" />
        <span class="metric-body">
          <el-skeleton v-if="loading" :rows="1" animated class="metric-skeleton" />
          <template v-else>
            <span class="metric-value">
              {{ metric.value
              }}<small v-if="metric.unit" class="metric-unit">{{
                metric.unit
              }}</small>
            </span>
            <span class="metric-label">{{ metric.label }}</span>
          </template>
        </span>
      </div>
    </el-card>
  </div>
</template>

<style scoped>
.role-metrics {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}

.metric-card {
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.metric-card :deep(.el-card__body) {
  padding: 12px 14px;
}

.metric-link {
  position: relative;
  display: block;
  min-width: 0;
  color: var(--fg);
  text-decoration: none;
  text-align: left;
}

.metric-link--static {
  cursor: default;
}

.metric-icon {
  position: absolute;
  top: 0;
  right: 0;
  width: 16px;
  height: 16px;
  color: var(--muted);
}

.metric-body {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  padding-right: 22px;
}

.metric-value {
  font-family: var(--font-display);
  font-size: 28px;
  line-height: 1.15;
  font-weight: 600;
  letter-spacing: -0.03em;
  font-variant-numeric: tabular-nums;
}

.metric-unit {
  margin-left: 3px;
  font-family: var(--font-sans);
  font-size: 11px;
  font-weight: 400;
  color: var(--muted);
}

.metric-label {
  font-size: 13px;
  color: var(--muted);
}

.metric-skeleton {
  max-width: 120px;
}

.metric-link:hover {
  color: var(--accent);
}

.metric-link:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
  border-radius: var(--r-md);
}

@media (max-width: 1100px) {
  .role-metrics {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>

```

### apps/web/src/components/dashboard/SalesHomeCard.vue
```
<script setup lang="ts">
import { onMounted, ref } from 'vue';
import {
  DocumentAdd,
  Tickets,
} from '@element-plus/icons-vue';
import {
  listSupportTickets,
  type SupportTicket,
} from '../../api/support';
import {
  listContentDemands,
  type ContentDemand,
} from '../../api/content';
import { formatSubmittedAt } from './format';

const supportLoading = ref(false);
const supportError = ref(false);
const supports = ref<SupportTicket[]>([]);

const contentLoading = ref(false);
const contentError = ref(false);
const demands = ref<ContentDemand[]>([]);

const SUPPORT_STATUS_LABEL: Record<string, string> = {
  pending_evaluation: '待评估',
  claimed: '已认领',
  processing: '处理中',
  pending_rd_acceptance: '待研发验收',
  pending_review: '待审核',
  closed: '已关闭',
  cancelled: '已取消',
};

const CONTENT_STATUS_LABEL: Record<string, string> = {
  draft: '草稿',
  submitted: '已提交',
  pooled: '已入池',
  rejected: '已驳回',
  withdrawn: '已撤回',
  claimed: '已认领',
  executing: '执行中',
  pending_review: '待审核',
  published: '已发布',
  confirmed: '已确认',
};

function supportStatusLabel(status: string): string {
  return SUPPORT_STATUS_LABEL[status] ?? status;
}

function contentStatusLabel(status: string): string {
  return CONTENT_STATUS_LABEL[status] ?? status;
}

async function loadSupport(): Promise<void> {
  supportLoading.value = true;
  supportError.value = false;
  try {
    const result = await listSupportTickets({
      scope: 'mine',
      page: 1,
      pageSize: 5,
    });
    supports.value = result.items;
  } catch {
    supportError.value = true;
    supports.value = [];
  } finally {
    supportLoading.value = false;
  }
}

async function loadContent(): Promise<void> {
  contentLoading.value = true;
  contentError.value = false;
  try {
    const result = await listContentDemands({ page: 1, pageSize: 5 });
    demands.value = result.items;
  } catch {
    contentError.value = true;
    demands.value = [];
  } finally {
    contentLoading.value = false;
  }
}

onMounted(() => {
  void loadSupport();
  void loadContent();
});
</script>

<template>
  <section class="sales-home" data-testid="sales-home-card">
    <div class="sales-grid">
      <el-card class="sales-card" data-testid="sales-support-card">
        <template #header>
          <div class="sales-card-header">
            <span class="sales-card-title">我提交的支持单</span>
            <span class="sales-card-sub">最近 5 条</span>
          </div>
        </template>

        <el-skeleton v-if="supportLoading" :rows="3" animated />

        <el-alert
          v-else-if="supportError"
          type="error"
          title="支持单加载失败"
          show-icon
          :closable="false"
        >
          <el-button
            size="small"
            data-testid="retry-support"
            @click="loadSupport"
          >
            重试
          </el-button>
        </el-alert>

        <el-empty v-else-if="supports.length === 0" description="暂无支持单">
          <el-button type="primary" tag="a" href="/support/new">
            提交支持单
          </el-button>
        </el-empty>

        <ul v-else class="sales-list">
          <li v-for="item in supports" :key="item.id" class="sales-item">
            <a class="sales-item-link" :href="`/support/${item.id}`">
              <span class="sales-item-main">
                <span class="sales-item-title">{{ item.title }}</span>
                <span class="sales-item-meta">
                  {{ item.ticketNo }} · 提交
                  {{ formatSubmittedAt(item.createdAt) }}
                </span>
              </span>
              <el-tag size="small" class="sales-item-tag">
                {{ supportStatusLabel(item.status) }}
              </el-tag>
            </a>
          </li>
        </ul>
      </el-card>

      <el-card class="sales-card" data-testid="sales-content-card">
        <template #header>
          <div class="sales-card-header">
            <span class="sales-card-title">内容需求</span>
            <span class="sales-card-sub">最近 5 条</span>
          </div>
        </template>

        <el-skeleton v-if="contentLoading" :rows="3" animated />

        <el-alert
          v-else-if="contentError"
          type="error"
          title="内容需求加载失败"
          show-icon
          :closable="false"
        >
          <el-button
            size="small"
            data-testid="retry-content"
            @click="loadContent"
          >
            重试
          </el-button>
        </el-alert>

        <el-empty
          v-else-if="demands.length === 0"
          description="暂无内容需求"
        >
          <el-button type="primary" tag="a" href="/content/new">
            新建内容需求
          </el-button>
        </el-empty>

        <ul v-else class="sales-list">
          <li v-for="item in demands" :key="item.id" class="sales-item">
            <a class="sales-item-link" :href="`/content/${item.id}`">
              <span class="sales-item-main">
                <span class="sales-item-title">{{ item.title }}</span>
                <span class="sales-item-meta">
                  {{ item.demandNo }} · 提交
                  {{ formatSubmittedAt(item.createdAt) }}
                </span>
              </span>
              <el-tag size="small" class="sales-item-tag">
                {{ contentStatusLabel(item.status) }}
              </el-tag>
            </a>
          </li>
        </ul>
      </el-card>
    </div>

    <el-card class="sales-quick-card">
      <template #header>
        <div class="sales-card-header">
          <span class="sales-card-title">快捷操作</span>
        </div>
      </template>
      <div class="sales-quick-grid">
        <el-button :icon="Tickets" tag="a" href="/support/new">
          提交支持单
        </el-button>
        <el-button type="primary" :icon="DocumentAdd" tag="a" href="/content/new">
          新建内容需求
        </el-button>
      </div>
    </el-card>
  </section>
</template>

<style scoped>
.sales-home {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}

.sales-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 12px;
  align-items: start;
}

.sales-card,
.sales-quick-card {
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.sales-card-header {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 24px;
}

.sales-card-title {
  font-size: 14px;
  font-weight: 650;
  color: var(--fg);
}

.sales-card-sub {
  font-size: 11px;
  color: var(--muted);
  background: var(--surface-warm);
  padding: 2px 6px;
  border-radius: var(--radius-pill);
}

.sales-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  list-style: none;
  margin: 0;
  padding: 0;
}

.sales-item {
  min-width: 0;
}

.sales-item-link {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 40px;
  padding: 8px 10px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  color: var(--fg);
  text-decoration: none;
}

.sales-item-link:hover {
  color: var(--accent);
}

.sales-item-main {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.sales-item-title {
  font-size: 12.5px;
  font-weight: 550;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sales-item-meta {
  font-size: 10.5px;
  color: var(--muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sales-item-tag {
  flex: none;
}

.sales-quick-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.sales-quick-grid .el-button {
  margin-left: 0;
}

.sales-item-link:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
  border-radius: var(--r-sm);
}

@media (max-width: 900px) {
  .sales-grid {
    grid-template-columns: 1fr;
  }
}
</style>

```

### apps/web/src/components/dashboard/TaskListCard.vue
```
<script setup lang="ts">
import { computed } from 'vue';
import type { TaskSummary } from '../../api/dashboard';

const props = withDefaults(
  defineProps<{
    tasks: TaskSummary[];
    loading?: boolean;
    role?: string;
  }>(),
  { loading: false, role: 'engineer' },
);

const STATUS_LABEL: Record<string, string> = {
  draft: '草稿',
  todo: '待开始',
  active: '进行中',
  blocked: '阻塞',
  pending: '待验收',
  accepted: '已验收',
  rejected: '已驳回',
  cancelled: '已取消',
};

const emptyActionHref = computed(() => '/my-work');
const emptyActionText = computed(() => '去我的计划与任务');

function priorityType(
  priority: string,
): 'danger' | 'warning' | 'primary' | 'info' {
  if (priority === 'P0') return 'danger';
  if (priority === 'P1') return 'warning';
  if (priority === 'P2') return 'primary';
  return 'info';
}

function statusType(
  status: string,
): 'success' | 'danger' | 'warning' | 'primary' | 'info' {
  if (status === 'accepted') return 'success';
  if (status === 'blocked' || status === 'rejected') return 'danger';
  if (status === 'pending') return 'warning';
  if (status === 'active') return 'primary';
  return 'info';
}

function rowClick(row: TaskSummary): void {
  window.location.assign(`/tasks/${row.id}`);
}
</script>

<template>
  <el-card class="task-list-card" data-testid="task-list-card">
    <template #header>
      <div class="card-header">
        <span class="card-title">本月任务</span>
      </div>
    </template>

    <el-skeleton v-if="loading" :rows="3" animated />

    <el-empty v-else-if="tasks.length === 0" description="暂无本月任务">
      <el-button type="primary" tag="a" :href="emptyActionHref">
        {{ emptyActionText }}
      </el-button>
    </el-empty>

    <el-table
      v-else
      :data="tasks"
      size="small"
      class="task-table"
      @row-click="rowClick"
    >
      <el-table-column label="任务" min-width="240">
        <template #default="{ row }">
          <a class="task-primary" :href="`/tasks/${row.id}`">
            <span class="task-no">{{ row.taskNo }}</span>
            <span class="task-title">{{ row.title }}</span>
          </a>
        </template>
      </el-table-column>
      <el-table-column prop="ownerName" label="负责人" min-width="96" />
      <el-table-column label="优先级" width="88">
        <template #default="{ row }">
          <el-tag :type="priorityType(row.priority)" size="small">
            {{ row.priority }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="dueDate" label="截止" width="110" />
      <el-table-column label="状态" width="106">
        <template #default="{ row }">
          <el-tag :type="statusType(row.status)" size="small">
            {{ STATUS_LABEL[row.status] ?? row.status }}
          </el-tag>
        </template>
      </el-table-column>
    </el-table>
  </el-card>
</template>

<style scoped>
.task-list-card {
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.card-header {
  display: flex;
  align-items: center;
  min-height: 24px;
}

.card-title {
  font-size: 14px;
  font-weight: 650;
  color: var(--fg);
}

.task-table :deep(.el-table__row) {
  cursor: pointer;
}

.task-table :deep(.el-table th.el-table__cell) {
  background: var(--surface-warm);
  color: var(--muted);
  font-size: var(--text-xs);
  font-weight: 500;
}

.task-primary {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  color: var(--fg);
  text-decoration: none;
}

.task-primary:hover {
  color: var(--accent);
}

.task-no {
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--muted);
  flex: none;
}

.task-title {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: 550;
}

.task-primary:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}
</style>

```

### apps/web/src/components/dashboard/TeamProgressCard.vue
```
<script setup lang="ts">
import { computed } from 'vue';
import type { MyPoints } from '../../api/points';

const props = withDefaults(
  defineProps<{
    points?: MyPoints | null;
    loading?: boolean;
  }>(),
  { points: null, loading: false },
);

function percent(actual?: number, cap?: number): number {
  if (actual === undefined || cap === undefined || cap <= 0) return 0;
  return Math.min(100, Math.round((actual / cap) * 100));
}

const aRate = computed(() => percent(props.points?.a, props.points?.planCaps?.a));
const bRate = computed(() => percent(props.points?.b, props.points?.planCaps?.b));
const cRate = computed(() => percent(props.points?.c, props.points?.planCaps?.c));
const dRate = computed(() => percent(props.points?.d, props.points?.planCaps?.d));

const bars = computed(() => [
  { key: 'b', label: 'B', value: bRate.value },
  { key: 'c', label: 'C', value: cRate.value },
  { key: 'd', label: 'D', value: dRate.value },
]);

const hasAnyCap = computed(() => {
  const caps = props.points?.planCaps;
  if (!caps) return false;
  return [caps.a, caps.b, caps.c, caps.d].some((cap) => cap > 0);
});
</script>

<template>
  <el-card class="team-progress-card" data-testid="team-progress">
    <template #header>
      <div class="card-header">
        <span class="card-title">团队进度</span>
      </div>
    </template>

    <el-skeleton v-if="loading" :rows="4" animated />

    <el-empty v-else-if="!hasAnyCap" description="暂无积分数据" />

    <div v-else class="team-progress">
      <div class="ring-wrap">
        <el-progress type="circle" :percentage="aRate" :width="84" />
        <span class="ring-copy">
          <strong>{{ aRate }}%</strong>
          <small>A 类完成率</small>
        </span>
      </div>
      <div class="bars">
        <div v-for="bar in bars" :key="bar.key" class="bar-line">
          <span class="bar-k">{{ bar.label }}</span>
          <el-progress
            class="bar-progress"
            :percentage="bar.value"
            :show-text="false"
            :stroke-width="6"
          />
          <span class="bar-v">{{ bar.value }}%</span>
        </div>
      </div>
    </div>
  </el-card>
</template>

<style scoped>
.team-progress-card {
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.card-header {
  display: flex;
  align-items: center;
  min-height: 24px;
}

.card-title {
  font-size: 14px;
  font-weight: 650;
  color: var(--fg);
}

.team-progress {
  display: flex;
  align-items: center;
  gap: 12px;
}

.ring-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  flex: none;
}

.ring-copy {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  color: var(--muted);
  font-size: 12px;
}

.ring-copy strong {
  font-size: 16px;
  line-height: 1.2;
  color: var(--fg);
}

.bars {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}

.bar-line {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.bar-k {
  width: 12px;
  flex: none;
  font-size: 13px;
  color: var(--fg-2);
}

.bar-progress {
  flex: 1;
  min-width: 0;
}

.bar-v {
  width: 40px;
  flex: none;
  text-align: right;
  font-size: 13px;
  font-variant-numeric: tabular-nums;
  color: var(--muted);
}
</style>

```

### apps/web/src/components/dashboard/TodoCard.vue
```
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import {
  getQueue,
  type AcceptanceQueueItem,
} from '../acceptance/acceptanceApi';
import type { TaskSummary } from '../../api/dashboard';
import { formatSubmittedAt } from './format';

const ACTIVE_TASK_STATUSES = new Set(['todo', 'active', 'blocked', 'rejected']);

const props = withDefaults(
  defineProps<{
    tasks: TaskSummary[];
    role: string;
    acceptanceReview: boolean;
    loading?: boolean;
  }>(),
  { acceptanceReview: false, loading: false },
);

const queueLoading = ref(false);
const queueError = ref(false);
const queueItems = ref<AcceptanceQueueItem[]>([]);
const queueTotal = ref(0);

const todoTasks = computed(() => {
  if (props.role === 'sales_ops') {
    return props.tasks;
  }
  return props.tasks.filter((task) => ACTIVE_TASK_STATUSES.has(task.status));
});

const moreHref = computed(() => {
  if (props.acceptanceReview) return '/acceptance';
  if (props.role === 'sales_ops') return '/support';
  return '/my-work';
});

const emptyDescription = computed(() => {
  if (props.acceptanceReview) return '暂无待验收任务';
  if (props.role === 'sales_ops') return '暂无待处理的销售事项';
  return '暂无待处理任务';
});

const emptyActionText = computed(() => {
  if (props.acceptanceReview) return '去验收中心';
  if (props.role === 'sales_ops') return '去支持中心';
  return '去我的计划与任务';
});

const emptyActionHref = computed(() => {
  if (props.acceptanceReview) return '/acceptance';
  if (props.role === 'sales_ops') return '/support';
  return '/my-work';
});

const STATUS_LABEL: Record<string, string> = {
  draft: '草稿',
  todo: '待开始',
  active: '进行中',
  blocked: '阻塞',
  pending: '待验收',
  accepted: '已验收',
  rejected: '已驳回',
  cancelled: '已取消',
};

const STATUS_TONE: Record<string, string> = {
  draft: 'draft',
  todo: 'idle',
  active: 'run',
  blocked: 'block',
  pending: 'accept',
  accepted: 'done',
  rejected: 'block',
  cancelled: 'cancel',
};

function statusTone(status: string): string {
  return STATUS_TONE[status] ?? 'draft';
}

async function loadQueue(): Promise<void> {
  queueLoading.value = true;
  queueError.value = false;
  try {
    const result = await getQueue({ status: 'pending', pageSize: 10 });
    queueItems.value = result.items;
    queueTotal.value = Number.isFinite(result.total)
      ? result.total
      : result.items.length;
  } catch {
    queueError.value = true;
    queueItems.value = [];
    queueTotal.value = 0;
  } finally {
    queueLoading.value = false;
  }
}

onMounted(() => {
  if (props.acceptanceReview) {
    void loadQueue();
  }
});
</script>

<template>
  <el-card class="todo-card" data-testid="todo-card">
    <template #header>
      <div class="todo-header">
        <div class="todo-header-left">
          <span class="todo-title">我待处理</span>
          <span v-if="acceptanceReview" class="todo-total">
            共 {{ queueTotal }} 条
          </span>
        </div>
        <el-button link type="primary" tag="a" :href="moreHref">
          查看全部
        </el-button>
      </div>
    </template>

    <template v-if="acceptanceReview">
      <el-skeleton v-if="loading || queueLoading" :rows="3" animated />

      <el-alert
        v-else-if="queueError"
        type="error"
        title="待验收列表加载失败"
        show-icon
        :closable="false"
      >
        <el-button
          size="small"
          data-testid="retry-queue"
          @click="loadQueue"
        >
          重试
        </el-button>
      </el-alert>

      <el-empty
        v-else-if="queueItems.length === 0"
        :description="emptyDescription"
      >
        <el-button type="primary" tag="a" :href="emptyActionHref">
          {{ emptyActionText }}
        </el-button>
      </el-empty>

      <ul v-else class="todo-list">
        <li v-for="item in queueItems" :key="item.taskId" class="todo-item">
          <div class="todo-item-main">
            <span class="todo-item-title-row">
              <i class="todo-dot todo-dot--accept"></i>
              <span class="todo-item-title">{{ item.title }}</span>
            </span>
            <span class="todo-item-meta">
              {{ item.taskNo }} · {{ item.ownerName }} · 提交
              {{ formatSubmittedAt(item.submittedAt) }}
            </span>
          </div>
          <el-button
            link
            type="primary"
            tag="a"
            :href="`/acceptance?taskId=${encodeURIComponent(item.taskId)}`"
          >
            去验收
          </el-button>
        </li>
      </ul>
    </template>

    <template v-else>
      <el-skeleton v-if="loading" :rows="3" animated />

      <el-empty
        v-else-if="todoTasks.length === 0"
        :description="emptyDescription"
      >
        <el-button type="primary" tag="a" :href="emptyActionHref">
          {{ emptyActionText }}
        </el-button>
      </el-empty>

      <ul v-else class="todo-list">
        <li v-for="task in todoTasks" :key="task.id" class="todo-item">
          <a
            class="todo-item-main todo-item-main--link"
            :href="role === 'sales_ops' ? '/support' : `/tasks/${task.id}`"
          >
            <span class="todo-item-title-row">
              <i
                class="todo-dot"
                :class="`todo-dot--${statusTone(task.status)}`"
              ></i>
              <span class="todo-item-title">{{ task.title }}</span>
            </span>
            <span class="todo-item-meta">
              {{ STATUS_LABEL[task.status] ?? task.status }} ·
              {{ task.ownerName }} · 截止 {{ task.dueDate }}
            </span>
          </a>
        </li>
      </ul>
    </template>
  </el-card>
</template>

<style scoped>
.todo-card {
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.todo-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 24px;
}

.todo-header-left {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.todo-title {
  font-size: 14px;
  font-weight: 650;
  color: var(--fg);
}

.todo-total {
  display: inline-flex;
  align-items: center;
  height: 18px;
  padding: 0 6px;
  border-radius: var(--radius-pill);
  background: var(--surface-warm);
  color: var(--fg-2);
  font-size: var(--text-xs);
  font-weight: 600;
  line-height: 18px;
}

.todo-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  list-style: none;
  margin: 0;
  padding: 0;
}

.todo-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 40px;
  padding: 8px 10px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface);
}

.todo-item-main {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
  color: inherit;
  text-decoration: none;
}

.todo-item-main--link:hover {
  color: var(--accent);
}

.todo-item-title-row {
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
}

.todo-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex: none;
  background: var(--muted);
}

.todo-dot--draft {
  background: var(--muted);
}

.todo-dot--idle {
  background: var(--login-muted);
}

.todo-dot--run {
  background: var(--meta);
}

.todo-dot--block {
  background: var(--danger);
}

.todo-dot--accept {
  background: var(--warn);
}

.todo-dot--done {
  background: var(--success);
}

.todo-dot--cancel {
  background: var(--faint);
}

.todo-item-title {
  font-size: 12.5px;
  font-weight: 550;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.todo-item-meta {
  font-size: 10.5px;
  color: var(--muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.todo-item-main:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
  border-radius: var(--r-sm);
}
</style>

```

### apps/web/src/components/dashboard/format.ts
```
export function formatSubmittedAt(value: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value.slice(0, 16).replace('T', ' ');
  }

  // 后端返回 UTC 时间，统一按北京时间显示。
  const parts = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);

  const get = (type: string) =>
    parts.find((part) => part.type === type)?.value ?? '';
  const hour = get('hour') === '24' ? '00' : get('hour');
  return `${get('year')}-${get('month')}-${get('day')} ${hour}:${get('minute')}`;
}

```

### apps/web/src/views/DashboardView.spec.ts
```
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import ElementPlus from 'element-plus';
import type { Pinia } from 'pinia';
import type { RoleCode } from '@rdw/shared';

vi.mock('../api/dashboard', () => ({
  getDashboard: vi.fn(),
}));
vi.mock('../api/points', () => ({
  getMyPoints: vi.fn(),
}));
vi.mock('../api/support', () => ({
  listSupportTickets: vi.fn(),
}));
vi.mock('../api/content', () => ({
  listContentDemands: vi.fn(),
}));
vi.mock('../components/acceptance/acceptanceApi', () => ({
  getQueue: vi.fn(),
}));
vi.mock('echarts/core', () => ({
  init: vi.fn(() => ({
    setOption: vi.fn(),
    showLoading: vi.fn(),
    hideLoading: vi.fn(),
    resize: vi.fn(),
    dispose: vi.fn(),
  })),
  use: vi.fn(),
  getInstanceByDom: vi.fn(),
}));
vi.mock('echarts/charts', () => ({ BarChart: {} }));
vi.mock('echarts/components', () => ({
  GridComponent: {},
  LegendComponent: {},
  TooltipComponent: {},
}));
vi.mock('echarts/renderers', () => ({ CanvasRenderer: {} }));

import DashboardView from './DashboardView.vue';
import RealtimeScoreCard from '../components/dashboard/RealtimeScoreCard.vue';
import { getDashboard } from '../api/dashboard';
import { getMyPoints } from '../api/points';
import { listSupportTickets } from '../api/support';
import { listContentDemands, type ContentDemand } from '../api/content';
import { getQueue } from '../components/acceptance/acceptanceApi';
import { useSessionStore } from '../stores/session';
import type { SupportTicket } from '../api/support';

const mockedDashboard = vi.mocked(getDashboard);
const mockedPoints = vi.mocked(getMyPoints);
const mockedSupport = vi.mocked(listSupportTickets);
const mockedContent = vi.mocked(listContentDemands);
const mockedQueue = vi.mocked(getQueue);

const DASHBOARD_DATA = {
  metrics: [
    { key: 'monthTasks', label: '本月任务', value: 3 },
    { key: 'completed', label: '本月完成', value: 1 },
    { key: 'points', label: '本月积分', value: 10, unit: '分' },
    { key: 'pendingAcceptance', label: '待验收', value: 1 },
  ],
  tasks: [],
};

const TASK_DATA = {
  metrics: [
    { key: 'monthTasks', label: '本月任务', value: 1 },
    { key: 'completed', label: '本月完成', value: 0 },
    { key: 'points', label: '本月积分', value: 10, unit: '分' },
    { key: 'pendingAcceptance', label: '待验收', value: 0 },
  ],
  tasks: [
    {
      id: 1,
      taskNo: 'T-0001',
      title: '可视化看板迁移',
      status: 'active',
      priority: 'P1',
      dueDate: '2026-12-20',
      ownerName: '张三',
    },
  ],
};

const POINTS_DATA = {
  a: 10,
  b: 7,
  c: 8,
  d: 3,
  total: 28,
  aRate: 100,
  aShare: 50,
  feedback: 'normal',
  planCaps: { a: 20, b: 10, c: 10, d: 5 },
  realtime: {
    settled: 0,
    confirmed: 46,
    pending: 5,
    estimatedMax: 0,
    estimatedTotal: 51,
  },
};

const SALES_DATA = {
  metrics: [
    { key: 'supportTickets', label: '我的支持单', value: 1 },
    { key: 'pendingConfirm', label: '待确认', value: 1 },
    { key: 'contentDemands', label: '我的内容需求', value: 1 },
    { key: 'pendingProcess', label: '待处理', value: 1 },
  ],
  tasks: [],
};

const QUEUE_DATA = {
  items: [
    {
      taskId: '12',
      taskNo: 'T-12',
      title: '待验收任务',
      ownerId: '2',
      ownerName: '李四',
      category: 'A',
      workTypeCode: 'A_L',
      submittedAt: '2026-12-12T10:00:00.000Z',
      evidenceText: '证据说明',
      evidenceVersion: 1,
      attachments: [],
      isSelfReview: false,
      sampled: false,
      dueAt: '2026-12-20',
    },
  ],
  page: 1,
  pageSize: 10,
  total: 1,
};

const SUPPORT_ITEM: SupportTicket = {
  id: '1',
  ticketNo: 'ST-001',
  title: '支持单标题 1',
  customer: '客户 A',
  model: null,
  fwVersion: null,
  issue: '问题描述',
  repro: null,
  expectedAt: null,
  contact: null,
  priority: 'P1',
  tier: 'S2L',
  status: 'processing',
  submitterName: '何晓琳',
  createdAt: '2026-12-12T10:00:00.000Z',
  updatedAt: '2026-12-12T10:00:00.000Z',
};

const SUPPORT_LIST: SupportTicket[] = Array.from({ length: 5 }, (_, index) => ({
  ...SUPPORT_ITEM,
  id: `${index + 1}`,
  ticketNo: `ST-00${index + 1}`,
  title: `支持单标题 ${index + 1}`,
}));

const CONTENT_ITEM: ContentDemand = {
  id: 1,
  demandNo: 'NR-001',
  title: '内容需求标题 1',
  audience: null,
  expectedAt: null,
  kind: 'ARTICLE',
  refs: [],
  format: null,
  submitterId: 1,
  status: 'submitted',
  reviewerId: null,
  claimerId: null,
  taskId: null,
  reviewResult: null,
  reviewReason: null,
  createdAt: '2026-12-12T10:00:00.000Z',
  updatedAt: '2026-12-12T10:00:00.000Z',
};

const CONTENT_LIST: ContentDemand[] = Array.from({ length: 5 }, (_, index) => ({
  ...CONTENT_ITEM,
  id: index + 1,
  demandNo: `NR-00${index + 1}`,
  title: `内容需求标题 ${index + 1}`,
}));

function mountAs(roles: RoleCode[], permissions: string[]) {
  const pinia: Pinia = createPinia();
  setActivePinia(pinia);
  const store = useSessionStore();
  store.$patch({ roles, permissions });
  return mount(DashboardView, {
    global: { plugins: [pinia, ElementPlus] },
  });
}

async function settle(): Promise<void> {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    await flushPromises();
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedDashboard.mockResolvedValue(DASHBOARD_DATA);
  mockedPoints.mockResolvedValue(POINTS_DATA);
  mockedSupport.mockResolvedValue({
    items: [],
    page: 1,
    pageSize: 5,
    total: 0,
  });
  mockedContent.mockResolvedValue({
    items: [],
    page: 1,
    pageSize: 5,
    total: 0,
  });
  mockedQueue.mockResolvedValue({ items: [], page: 1, pageSize: 10, total: 0 });
});

describe('dashboard roles', () => {
  it('工程师/经理/BOSS 渲染实时四层卡，销售不渲染', async () => {
    const roles: RoleCode[] = ['engineer', 'group_leader', 'manager', 'boss'];
    for (const role of roles) {
      const wrapper = mountAs([role], ['workbench.view', 'points.view']);
      await settle();
      expect(wrapper.find('[data-testid="realtime-score"]').exists()).toBe(true);
      wrapper.unmount();
    }

    mockedDashboard.mockResolvedValue(SALES_DATA);
    const sales = mountAs(['sales_ops'], ['workbench.view']);
    await settle();
    expect(sales.find('[data-testid="realtime-score"]').exists()).toBe(false);
    expect(sales.find('[data-testid="sales-home-card"]').exists()).toBe(true);
    expect(sales.text()).toContain('我提交的支持单');
    expect(sales.text()).toContain('内容需求');
    expect(sales.text()).not.toContain('本月积分');
  });

  it('销售首页渲染两个列表与两个快捷按钮', async () => {
    mockedDashboard.mockResolvedValue(SALES_DATA);
    mockedSupport.mockResolvedValue({
      items: SUPPORT_LIST,
      page: 1,
      pageSize: 5,
      total: 5,
    });
    mockedContent.mockResolvedValue({
      items: CONTENT_LIST,
      page: 1,
      pageSize: 5,
      total: 5,
    });

    const wrapper = mountAs(['sales_ops'], ['workbench.view']);
    await settle();

    const text = wrapper.text();
    expect(text).toContain('我提交的支持单');
    expect(text).toContain('内容需求');
    expect(text).toContain('提交支持单');
    expect(text).toContain('新建内容需求');
    expect(text).toContain('支持单标题 1');
    expect(text).toContain('内容需求标题 1');
    expect(mockedSupport).toHaveBeenCalledWith({
      scope: 'mine',
      page: 1,
      pageSize: 5,
    });
    expect(mockedContent).toHaveBeenCalledWith({ page: 1, pageSize: 5 });
  });

  it('销售首页不含积分、验收、结算字样', async () => {
    mockedDashboard.mockResolvedValue(SALES_DATA);

    const wrapper = mountAs(['sales_ops'], ['workbench.view']);
    await settle();

    const text = wrapper.text();
    expect(text).not.toContain('积分');
    expect(text).not.toContain('验收');
    expect(text).not.toContain('结算');
    expect(mockedQueue).not.toHaveBeenCalled();
    expect(mockedPoints).not.toHaveBeenCalled();
  });

  it('销售首页支持单列表为空时显示空状态与新建按钮', async () => {
    mockedDashboard.mockResolvedValue(SALES_DATA);
    mockedSupport.mockResolvedValue({
      items: [],
      page: 1,
      pageSize: 5,
      total: 0,
    });
    mockedContent.mockResolvedValue({
      items: CONTENT_LIST,
      page: 1,
      pageSize: 5,
      total: 5,
    });

    const wrapper = mountAs(['sales_ops'], ['workbench.view']);
    await settle();

    expect(wrapper.text()).toContain('暂无支持单');
    expect(wrapper.text()).toContain('提交支持单');
  });

  it('销售首页内容需求列表为空时显示空状态与新建按钮', async () => {
    mockedDashboard.mockResolvedValue(SALES_DATA);
    mockedSupport.mockResolvedValue({
      items: SUPPORT_LIST,
      page: 1,
      pageSize: 5,
      total: 5,
    });
    mockedContent.mockResolvedValue({
      items: [],
      page: 1,
      pageSize: 5,
      total: 0,
    });

    const wrapper = mountAs(['sales_ops'], ['workbench.view']);
    await settle();

    expect(wrapper.text()).toContain('暂无内容需求');
    expect(wrapper.text()).toContain('新建内容需求');
  });

  it('销售首页支持单列表加载失败显示错误与重试按钮，点击重试再次请求', async () => {
    mockedDashboard.mockResolvedValue(SALES_DATA);
    mockedSupport
      .mockRejectedValueOnce(new Error('network'))
      .mockResolvedValueOnce({
        items: SUPPORT_LIST,
        page: 1,
        pageSize: 5,
        total: 5,
      });
    mockedContent.mockResolvedValue({
      items: CONTENT_LIST,
      page: 1,
      pageSize: 5,
      total: 5,
    });

    const wrapper = mountAs(['sales_ops'], ['workbench.view']);
    await settle();

    expect(wrapper.find('[data-testid="retry-support"]').exists()).toBe(true);

    await wrapper.find('[data-testid="retry-support"]').trigger('click');
    await settle();

    expect(mockedSupport).toHaveBeenCalledTimes(2);
    expect(wrapper.text()).toContain('支持单标题 1');
  });

  it('销售首页内容需求列表加载失败显示错误与重试按钮，点击重试再次请求', async () => {
    mockedDashboard.mockResolvedValue(SALES_DATA);
    mockedSupport.mockResolvedValue({
      items: SUPPORT_LIST,
      page: 1,
      pageSize: 5,
      total: 5,
    });
    mockedContent
      .mockRejectedValueOnce(new Error('network'))
      .mockResolvedValueOnce({
        items: CONTENT_LIST,
        page: 1,
        pageSize: 5,
        total: 5,
      });

    const wrapper = mountAs(['sales_ops'], ['workbench.view']);
    await settle();

    expect(wrapper.find('[data-testid="retry-content"]').exists()).toBe(true);

    await wrapper.find('[data-testid="retry-content"]').trigger('click');
    await settle();

    expect(mockedContent).toHaveBeenCalledTimes(2);
    expect(wrapper.text()).toContain('内容需求标题 1');
  });
});

describe('realtime card', () => {
  it('显示四层、预计上限与过程参考文案', () => {
    const wrapper = mount(RealtimeScoreCard, {
      props: { realtime: POINTS_DATA.realtime },
      global: { plugins: [ElementPlus] },
    });
    const text = wrapper.text();
    expect(text).toContain('已结算');
    expect(text).toContain('已确认');
    expect(text).toContain('待确认');
    expect(text).toContain('最多可再得');
    expect(text).toContain('预计上限');
    expect(text).toContain('过程参考，以结算为准');
  });
});

describe('todo card', () => {
  it('有验收权限的角色渲染我待处理卡片并调用待验收队列', async () => {
    mockedQueue.mockResolvedValue(QUEUE_DATA);

    const wrapper = mountAs(['boss'], ['workbench.view', 'acceptance.review']);
    await settle();

    expect(mockedQueue).toHaveBeenCalledWith({ status: 'pending', pageSize: 10 });
    const todoCard = wrapper.find('[data-testid="todo-card"]');
    expect(todoCard.exists()).toBe(true);
    expect(todoCard.text()).toContain('T-12');
    expect(todoCard.text()).toContain('待验收任务');
    expect(todoCard.text()).toContain('去验收');
  });

  it('BOSS 通配符权限可触发验收队列', async () => {
    mockedQueue.mockResolvedValue(QUEUE_DATA);

    const wrapper = mountAs(['boss'], ['workbench.view', '*']);
    await settle();

    expect(mockedQueue).toHaveBeenCalledWith({ status: 'pending', pageSize: 10 });
    expect(wrapper.find('[data-testid="todo-card"]').exists()).toBe(true);
    expect(wrapper.text()).toContain('待验收任务');
  });

  it('工程师不调用验收队列', async () => {
    const wrapper = mountAs(['engineer'], ['workbench.view', 'points.view']);
    await settle();

    expect(mockedQueue).not.toHaveBeenCalled();
    expect(wrapper.find('[data-testid="todo-card"]').exists()).toBe(true);
  });

  it('待处理为空时显示原因说明和下一步', async () => {
    const wrapper = mountAs(['engineer'], ['workbench.view', 'points.view']);
    await settle();

    const todoCard = wrapper.find('[data-testid="todo-card"]');
    expect(todoCard.text()).toContain('暂无待处理任务');
    expect(todoCard.text()).toContain('去我的计划与任务');
  });

  it('验收队列加载失败显示错误与重试按钮，点击重试再次请求', async () => {
    mockedQueue
      .mockRejectedValueOnce(new Error('network'))
      .mockResolvedValueOnce(QUEUE_DATA);

    const wrapper = mountAs(['boss'], ['workbench.view', 'acceptance.review']);
    await settle();

    expect(wrapper.find('[data-testid="retry-queue"]').exists()).toBe(true);

    await wrapper.find('[data-testid="retry-queue"]').trigger('click');
    await settle();

    expect(mockedQueue).toHaveBeenCalledTimes(2);
    expect(wrapper.text()).toContain('待验收任务');
  });
});

describe('task list card', () => {
  it('本月任务为空时显示空状态与去我的计划与任务按钮', async () => {
    const wrapper = mountAs(['engineer'], ['workbench.view', 'points.view']);
    await settle();

    const taskListCard = wrapper.find('[data-testid="task-list-card"]');
    expect(taskListCard.text()).toContain('暂无本月任务');
    expect(taskListCard.text()).toContain('去我的计划与任务');
  });

  it('本月任务列表显示任务编号、标题、负责人、截止日期、状态', async () => {
    mockedDashboard.mockResolvedValue(TASK_DATA);

    const wrapper = mountAs(['engineer'], ['workbench.view', 'points.view']);
    await settle();

    const taskListCard = wrapper.find('[data-testid="task-list-card"]');
    const text = taskListCard.text();
    expect(text).toContain('T-0001');
    expect(text).toContain('可视化看板迁移');
    expect(text).toContain('张三');
    expect(text).toContain('2026-12-20');
    expect(text).toContain('进行中');
  });
});

describe('role metrics', () => {
  it('指标卡点击跳转对应页面', async () => {
    mockedDashboard.mockResolvedValue(DASHBOARD_DATA);

    const wrapper = mountAs(['manager'], [
      'workbench.view',
      'points.view',
      'acceptance.review',
    ]);
    await settle();

    expect(wrapper.find('a[href="/acceptance"]').exists()).toBe(true);
    expect(wrapper.find('a[href="/my-work"]').exists()).toBe(true);
    expect(wrapper.find('a[href="/points"]').exists()).toBe(true);
  });

  it('销售指标卡过滤积分相关', async () => {
    mockedDashboard.mockResolvedValue(SALES_DATA);

    const wrapper = mountAs(['sales_ops'], ['workbench.view']);
    await settle();

    expect(wrapper.text()).not.toContain('本月积分');
    expect(wrapper.text()).not.toContain('分');
  });
});

```

### apps/web/src/views/DashboardView.vue
```
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import {
  CircleCheck,
  DataAnalysis,
  Money,
  Plus,
} from '@element-plus/icons-vue';
import RoleMetrics from '../components/dashboard/RoleMetrics.vue';
import TodoCard from '../components/dashboard/TodoCard.vue';
import TaskListCard from '../components/dashboard/TaskListCard.vue';
import RealtimeScoreCard from '../components/dashboard/RealtimeScoreCard.vue';
import TeamProgressCard from '../components/dashboard/TeamProgressCard.vue';
import SalesHomeCard from '../components/dashboard/SalesHomeCard.vue';
import { getDashboard, type DashboardData } from '../api/dashboard';
import { getMyPoints, type MyPoints } from '../api/points';
import { ApiError } from '../api/client';
import { usePermission } from '../composables/usePermission';
import { useSessionStore } from '../stores/session';

const sessionStore = useSessionStore();
const { hasPermission } = usePermission();

const loading = ref(true);
const error = ref('');
const forbidden = ref(false);
const data = ref<DashboardData | null>(null);
const points = ref<MyPoints | null>(null);

const role = computed(() => {
  if (sessionStore.roles.includes('sales_ops')) return 'sales_ops';
  if (sessionStore.roles.includes('boss')) return 'boss';
  if (sessionStore.roles.includes('manager')) return 'manager';
  if (sessionStore.roles.includes('group_leader')) return 'group_leader';
  return 'engineer';
});

const canViewPoints = computed(() => hasPermission('points.view'));
const showRealtime = computed(() => role.value !== 'sales_ops');
const showTeamProgress = computed(
  () => role.value === 'manager' || role.value === 'boss',
);
const canReviewAcceptance = computed(
  () => role.value !== 'sales_ops' && hasPermission('acceptance.review'),
);
const canViewSettlement = computed(
  () =>
    role.value !== 'sales_ops' &&
    (hasPermission('settlement.view') || hasPermission('settlement.manage')),
);

const displayName = computed(() => sessionStore.user?.displayName ?? '同事');
const currentMonthLabel = currentMonthText();

const roleDescription = computed(() => {
  switch (role.value) {
    case 'manager':
    case 'boss':
      return '处理待验收事项，并查看团队本月进度。';
    case 'sales_ops':
      return '跟进支持单与内容需求。';
    default:
      return '查看本月任务与积分进度。';
  }
});

function currentMonthText(): string {
  const now = new Date();
  const year = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
  }).format(now);
  const month = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    month: 'long',
  }).format(now);
  return `${year} ${month}`;
}

function errorMessage(cause: unknown): string {
  if (cause instanceof ApiError) {
    return cause.message;
  }
  return '加载工作台失败，请稍后重试';
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  forbidden.value = false;
  try {
    const dashboard = await getDashboard();
    data.value = dashboard;

    if (role.value !== 'sales_ops' && canViewPoints.value) {
      try {
        points.value = await getMyPoints();
      } catch (cause) {
        if (cause instanceof ApiError && cause.status === 403) {
          points.value = null;
        } else {
          throw cause;
        }
      }
    } else {
      points.value = null;
    }
  } catch (cause) {
    if (cause instanceof ApiError && cause.status === 403) {
      forbidden.value = true;
    } else {
      error.value = errorMessage(cause);
    }
  } finally {
    loading.value = false;
  }
}

onMounted(load);
</script>

<template>
  <section class="dashboard">
    <header class="page-head">
      <div class="page-head-main">
        <div class="page-title-row">
          <h1>早上好，{{ displayName }}</h1>
          <span class="month-badge">{{ currentMonthLabel }}</span>
        </div>
        <p class="page-desc">{{ roleDescription }}</p>
      </div>
      <el-button type="primary" :icon="Plus" tag="a" href="/tasks/new">
        新建任务
      </el-button>
    </header>

    <el-skeleton v-if="loading" :rows="8" animated />

    <el-empty
      v-else-if="forbidden"
      data-testid="dashboard-forbidden"
      description="没有查看工作台的权限"
    />

    <el-alert
      v-else-if="error"
      type="error"
      :title="error"
      show-icon
      :closable="false"
    >
      <el-button size="small" data-testid="dashboard-retry" @click="load">
        重试
      </el-button>
    </el-alert>

    <template v-else-if="data">
      <RoleMetrics :metrics="data.metrics" :role="role" />

      <div v-if="role === 'sales_ops'" class="dashboard-sales">
        <SalesHomeCard />
      </div>

      <div v-else class="dashboard-grid">
        <div class="dashboard-left">
          <TodoCard
            :tasks="data.tasks"
            :role="role"
            :acceptance-review="canReviewAcceptance"
            :loading="false"
          />
          <TaskListCard :tasks="data.tasks" :role="role" />
        </div>

        <div class="dashboard-right">
          <TeamProgressCard
            v-if="showTeamProgress"
            :points="points"
            :loading="false"
          />
          <RealtimeScoreCard
            v-if="showRealtime"
            :realtime="points?.realtime ?? null"
            :loading="false"
          />

          <el-card class="quick-card" data-testid="quick-actions">
            <template #header>
              <div class="quick-header">
                <span class="quick-title">快捷操作</span>
              </div>
            </template>
            <div class="quick-grid">
              <el-button :icon="Plus" tag="a" href="/tasks/new">
                新建任务
              </el-button>
              <el-button :icon="DataAnalysis" tag="a" href="/suggestions">
                工作建议
              </el-button>
              <el-button
                v-if="canReviewAcceptance"
                :icon="CircleCheck"
                tag="a"
                href="/acceptance"
              >
                进入验收中心
              </el-button>
              <el-button
                v-if="canViewSettlement"
                :icon="Money"
                tag="a"
                href="/settlement"
              >
                结算中心
              </el-button>
            </div>
          </el-card>
        </div>
      </div>
    </template>
  </section>
</template>

<style scoped>
.dashboard {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.page-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
}

.page-head-main {
  min-width: 0;
}

.page-title-row {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.page-title-row h1 {
  margin: 0;
  font-size: var(--text-xl);
  font-weight: 650;
  letter-spacing: -0.02em;
  line-height: 1.3;
  color: var(--fg);
}

.month-badge {
  display: inline-flex;
  align-items: center;
  height: 24px;
  padding: 0 8px;
  border-radius: var(--radius-pill);
  background: var(--accent-soft);
  color: var(--accent-hover);
  font-size: var(--text-xs);
  font-weight: 600;
  line-height: 1;
  flex: none;
}

.page-desc {
  margin: 2px 0 0;
  color: var(--muted);
  font-size: 13px;
}

.dashboard-grid {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(240px, 1fr);
  gap: 12px;
  align-items: start;
}

.dashboard-left,
.dashboard-right {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 12px;
}

.dashboard-sales {
  min-width: 0;
}

.quick-card {
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.quick-header {
  display: flex;
  align-items: center;
  min-height: 22px;
}

.quick-title {
  font-size: 14px;
  font-weight: 650;
  color: var(--fg);
}

.quick-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.quick-grid .el-button {
  margin-left: 0;
}

@media (max-width: 900px) {
  .dashboard-grid {
    grid-template-columns: 1fr;
  }
}
</style>

```

## 上一轮审核意见与检查报错（必须全部解决）
- [P0] apps/web/src/views/DashboardView.vue：lint 报错：第 5 行 'props' is assigned a value but never used，导致 pnpm lint 失败，D4 未满足。 → 删除未使用的 props 变量（或实际使用它），确保 lint 通过。
- [P0] docs/runs/EP-01/r0-frontend-prompt.md：diff 中包含 docs/runs/EP-01/r0-frontend-prompt.md，该文件不在允许写入范围内（允许范围仅 apps/web/src/views/DashboardView.vue、DashboardView.spec.ts、components/dashboard/**），且任务卡明确 docs/runs/** 为流水线自动生成、绝对不要输出。 → 从提交中移除该文件，只保留允许范围内的改动。
- [P1] apps/web/src/components/dashboard/TodoCard.vue：lint warning：Prop "acceptanceReview" should be optional（vue/no-required-prop-with-default），虽为 warning 不阻塞，但属于明显缺陷，建议修复。 → 将 acceptanceReview prop 改为可选（加 ?），与 withDefaults 配合使用。
- [检查失败] lint：
```
【关键报错行】
  5:7  error  'props' is assigned a value but never used  @typescript-eslint/no-unused-vars
✖ 8 problems (1 error, 7 warnings)
  0 errors and 1 warning potentially fixable with the `--fix` option.
 ELIFECYCLE  Command failed with exit code 1.
【输出末尾】

/workspace/projects/rd-ep/apps/web/src/components/dashboard/TodoCard.vue
  16:5  warning  Prop "acceptanceReview" should be optional  vue/no-required-prop-with-default

/workspace/projects/rd-ep/apps/web/src/components/settings/users.spec.ts
   13:33  warning  There is more than one component in this file  vue/one-component-per-file
   20:33  warning  There is more than one component in this file  vue/one-component-per-file
   51:38  warning  There is more than one component in this file  vue/one-component-per-file
  126:39  warning  There is more than one component in this file  vue/one-component-per-file
  127:21  warning  Prop "to" should define at least its type      vue/require-prop-types

✖ 8 problems (1 error, 7 warnings)
  0 errors and 1 warning potentially fixable with the `--fix` option.

 ELIFECYCLE  Command failed with exit code 1.
```
- [扫描] docs/runs/EP-01/r0-frontend-prompt.md：v-html

## 再说一遍
只做本任务；只写允许范围内的文件；按输出格式先给 ```json 元信息再给 <<<FILE>>> 块。