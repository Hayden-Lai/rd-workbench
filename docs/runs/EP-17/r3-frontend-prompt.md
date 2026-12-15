# EP-17 第 3 轮 frontend 提示词（2026-12-16 01:20:39 北京时间）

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

## 任务 EP-17 EP-17 设置：组织单元与工作类型迁移到 Element Plus

模型档位：pro

## 文件范围（硬性规则）
- 可写（只有这些）：
  - apps/web/src/views/settings/OrgUnitsView.vue
  - apps/web/src/views/settings/OrgUnitsView.spec.ts
  - apps/web/src/views/settings/WorkTypesView.vue
  - apps/web/src/views/settings/WorkTypesView.spec.ts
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
- apps/web/src/views/settings/OrgUnitsView.vue
- apps/web/src/views/settings/OrgUnitsView.spec.ts
- apps/web/src/views/settings/WorkTypesView.vue
- apps/web/src/views/settings/WorkTypesView.spec.ts

## 具体要求
严格按 docs/specs/EP-17.md 实现（product 角色编写、总管审核）。页面必须使用 Element Plus（main.ts 已全量注册，confirm 工具在 apps/web/src/utils/confirm.ts）。若规格与上下文中的实际代码不一致，以实际代码为准并在 concerns 里说明。只写允许范围内的文件，已有测试用例名不得删除，不用 any/@ts-ignore/v-html/window.prompt/window.confirm。外框是 pure-admin-thin 模板：apps/web/src/layout/**、router/**、store/**、stores/** 一律不准动。测试里不要 stub Teleport（会导致 Element Plus 递归更新或下拉不渲染）。不要在模板标签名上写泛型。不要输出思考过程，只输出文件块。docs/runs/** 是流水线写的，不算越界。Clock 规则只适用后端。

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
### apps/web/src/views/settings/OrgUnitsView.vue
```
<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { ApiError } from '../../api/client';
import {
  assignUserToOrgUnit,
  createOrgUnit,
  listOrgUnits,
  updateOrgUnit,
  type CreateOrgUnitInput,
  type OrgUnit,
} from '../../api/org-units';
import { listUsers, type User } from '../../api/users';
import { usePermission } from '../../composables/usePermission';

const { hasPermission } = usePermission();
const canManage = computed(() => hasPermission('user.manage'));

const orgUnits = ref<OrgUnit[]>([]);
const activeUsers = ref<User[]>([]);
const loading = ref(true);
const error = ref('');
const activeUsersError = ref('');
const submitting = ref(false);

const showOrgForm = ref(false);
const formMode = ref<'create' | 'edit'>('create');
const editingUnit = ref<OrgUnit | null>(null);
const form = reactive({
  name: '',
  type: 'team' as 'team' | 'group',
  parentId: '',
});

const showAssign = ref(false);
const assignTarget = ref<OrgUnit | null>(null);
const selectedUserId = ref('');

interface OrgUnitRow extends OrgUnit {
  depth: number;
}

type DropdownCommand = string | number | object;

function messageOf(cause: unknown, fallback: string): string {
  if (cause instanceof ApiError) {
    return cause.message || fallback;
  }
  if (cause instanceof Error) {
    return cause.message;
  }
  return fallback;
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    const response = await listOrgUnits();
    orgUnits.value = response.items;
  } catch (cause) {
    error.value = messageOf(cause, '加载组织单元失败，请稍后重试');
  } finally {
    loading.value = false;
  }
}

async function loadActiveUsers(): Promise<void> {
  activeUsersError.value = '';
  try {
    const first = await listUsers({ page: 1, pageSize: 100, status: 'active' });
    const all = [...first.items];
    const totalPages = Math.ceil(first.total / first.pageSize);
    for (let page = 2; page <= totalPages; page += 1) {
      const response = await listUsers({ page, pageSize: 100, status: 'active' });
      all.push(...response.items);
    }
    activeUsers.value = all;
  } catch (cause) {
    activeUsersError.value = messageOf(cause, '加载用户失败，请稍后重试');
  }
}

const teamOptions = computed(() =>
  orgUnits.value
    .filter((unit) => unit.type === 'team')
    .sort((a, b) => a.name.localeCompare(b.name, 'zh-CN')),
);

const rows = computed<OrgUnitRow[]>(() => {
  const teams = orgUnits.value
    .filter((unit) => unit.type === 'team')
    .sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'));

  const groupsByParent = new Map<number, OrgUnit[]>();
  const orphanGroups: OrgUnit[] = [];

  for (const unit of orgUnits.value) {
    if (unit.type !== 'group') continue;
    if (unit.parentId == null) {
      orphanGroups.push(unit);
      continue;
    }
    const siblings = groupsByParent.get(unit.parentId) ?? [];
    siblings.push(unit);
    groupsByParent.set(unit.parentId, siblings);
  }

  const result: OrgUnitRow[] = [];

  for (const team of teams) {
    result.push({ ...team, depth: 0 });
    const children = (groupsByParent.get(team.id) ?? []).sort((a, b) =>
      a.name.localeCompare(b.name, 'zh-CN'),
    );
    for (const child of children) {
      result.push({ ...child, depth: 1 });
    }
  }

  orphanGroups.sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'));
  for (const group of orphanGroups) {
    result.push({ ...group, depth: 0 });
  }

  return result;
});

const membersByOrg = computed(() => {
  const map = new Map<number, User[]>();
  for (const user of activeUsers.value) {
    if (user.orgUnitId == null) continue;
    const existing = map.get(user.orgUnitId) ?? [];
    existing.push(user);
    map.set(user.orgUnitId, existing);
  }
  return map;
});

function memberCount(unitId: number): number {
  return membersByOrg.value.get(unitId)?.length ?? 0;
}

function memberNames(unitId: number): string {
  return (membersByOrg.value.get(unitId) ?? [])
    .map((member) => member.displayName)
    .join('、');
}

function userLabel(user: User): string {
  return `${user.displayName}（${user.username}）${
    user.orgUnitName ? `，当前：${user.orgUnitName}` : ''
  }`;
}

function openCreateTeam(): void {
  formMode.value = 'create';
  editingUnit.value = null;
  form.name = '';
  form.type = 'team';
  form.parentId = '';
  showOrgForm.value = true;
}

function openCreateGroup(): void {
  formMode.value = 'create';
  editingUnit.value = null;
  form.name = '';
  form.type = 'group';
  form.parentId = '';
  showOrgForm.value = true;
}

function openRename(unit: OrgUnit): void {
  formMode.value = 'edit';
  editingUnit.value = unit;
  form.name = unit.name;
  form.type = unit.type;
  form.parentId = unit.parentId ? String(unit.parentId) : '';
  showOrgForm.value = true;
}

const formValid = computed(() => {
  if (!form.name.trim()) return false;
  if (formMode.value === 'create' && form.type === 'group' && !form.parentId) {
    return false;
  }
  return true;
});

const formTitle = computed(() => {
  if (formMode.value === 'create') {
    return form.type === 'team' ? '新建团队' : '新建小组';
  }
  return '修改组织单元';
});

async function submitForm(): Promise<void> {
  if (!formValid.value || submitting.value) return;
  submitting.value = true;
  try {
    if (formMode.value === 'create') {
      const payload: CreateOrgUnitInput = {
        type: form.type,
        name: form.name.trim(),
      };
      if (form.type === 'group') {
        payload.parent_id = Number(form.parentId);
      }
      await createOrgUnit(payload);
    } else if (editingUnit.value) {
      await updateOrgUnit(editingUnit.value.id, { name: form.name.trim() });
    }
    showOrgForm.value = false;
    ElMessage.success('保存成功');
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause, '保存组织单元失败，请稍后重试'));
  } finally {
    submitting.value = false;
  }
}

function openAssign(unit: OrgUnit): void {
  assignTarget.value = unit;
  const firstUser = activeUsers.value[0];
  selectedUserId.value = firstUser ? String(firstUser.id) : '';
  showAssign.value = true;
}

const assignValid = computed(
  () => Boolean(assignTarget.value && selectedUserId.value),
);

async function submitAssign(): Promise<void> {
  if (!assignValid.value || !assignTarget.value || submitting.value) return;
  submitting.value = true;
  try {
    await assignUserToOrgUnit(
      assignTarget.value.id,
      Number(selectedUserId.value),
    );
    showAssign.value = false;
    ElMessage.success('分配成功');
    await loadActiveUsers();
  } catch (cause) {
    ElMessage.error(messageOf(cause, '分配成员失败，请稍后重试'));
  } finally {
    submitting.value = false;
  }
}

function handleHeaderCommand(command: DropdownCommand): void {
  if (command === 'create-group') {
    openCreateGroup();
  }
}

function handleRowCommand(command: DropdownCommand, row: OrgUnitRow): void {
  if (command === 'assign') {
    openAssign(row);
  } else if (command === 'rename') {
    openRename(row);
  }
}

function rowClassName({ row }: { row: OrgUnitRow }): string {
  return row.depth > 0 ? 'org-row--child' : 'org-row--root';
}

onMounted(() => {
  void load();
  void loadActiveUsers();
});
</script>

<template>
  <section class="org-view">
    <header class="org-head">
      <div>
        <h1>组织管理</h1>
        <p class="org-subtitle">创建团队/小组并分配成员</p>
      </div>
      <div class="org-head-actions">
        <el-button
          v-if="canManage"
          type="primary"
          size="small"
          @click="openCreateTeam"
        >
          新建团队
        </el-button>
        <el-dropdown
          v-if="canManage"
          trigger="click"
          @command="handleHeaderCommand"
        >
          <el-button size="small">更多</el-button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item command="create-group">
                新建小组
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>
    </header>

    <el-alert
      v-if="error"
      type="error"
      :title="error"
      :closable="false"
      show-icon
    />
    <el-alert
      v-if="activeUsersError"
      type="warning"
      :title="activeUsersError"
      :closable="false"
      show-icon
    />

    <el-skeleton v-if="loading" :rows="5" animated />
    <el-empty
      v-else-if="rows.length === 0 && !error"
      description="暂无组织单元"
    />
    <el-table
      v-else-if="!error"
      :data="rows"
      row-key="id"
      :row-class-name="rowClassName"
      class="org-table"
    >
      <el-table-column label="组织单元" min-width="200">
        <template #default="{ row }">
          <span
            :class="row.depth > 0 ? 'org-child-name' : 'org-root-name'"
            :style="{ paddingLeft: `${row.depth * 18}px` }"
          >
            {{ row.name }}
          </span>
        </template>
      </el-table-column>
      <el-table-column label="类型" width="80">
        <template #default="{ row }">
          <el-tag
            size="small"
            effect="plain"
            :type="row.type === 'team' ? 'primary' : 'info'"
          >
            {{ row.type === 'team' ? '团队' : '小组' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="成员" min-width="260">
        <template #default="{ row }">
          <span v-if="memberCount(row.id) > 0">
            {{ memberCount(row.id) }} 人：{{ memberNames(row.id) }}
          </span>
          <span v-else class="org-muted">暂无成员</span>
        </template>
      </el-table-column>
      <el-table-column v-if="canManage" label="操作" width="130">
        <template #default="{ row }">
          <el-dropdown
            trigger="click"
            @command="handleRowCommand($event, row as OrgUnitRow)"
          >
            <el-button text size="small" type="primary">更多</el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="assign">分配成员</el-dropdown-item>
                <el-dropdown-item command="rename">改名</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </template>
      </el-table-column>
    </el-table>

    <el-dialog
      v-model="showOrgForm"
      :title="formTitle"
      width="420px"
      destroy-on-close
    >
      <el-form label-position="top">
        <el-form-item label="名称" required>
          <el-input
            v-model="form.name"
            class="org-name-input"
            placeholder="请输入名称"
          />
        </el-form-item>
        <el-form-item
          v-if="formMode === 'create' && form.type === 'group'"
          label="所属团队"
          required
        >
          <el-select
            v-model="form.parentId"
            class="org-parent-select"
            placeholder="请选择团队"
          >
            <el-option
              v-for="team in teamOptions"
              :key="team.id"
              :label="team.name"
              :value="String(team.id)"
            />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showOrgForm = false">取消</el-button>
        <el-button
          type="primary"
          :disabled="!formValid || submitting"
          :loading="submitting"
          @click="submitForm"
        >
          保存
        </el-button>
      </template>
    </el-dialog>

    <el-dialog
      v-model="showAssign"
      title="分配成员"
      width="480px"
      destroy-on-close
    >
      <p class="assign-hint">
        将启用用户归入「{{ assignTarget?.name ?? '' }}」。
      </p>
      <el-form label-position="top">
        <el-form-item label="选择用户">
          <el-select
            v-model="selectedUserId"
            class="org-user-select"
            placeholder="请选择用户"
            :disabled="activeUsers.length === 0"
          >
            <el-option
              v-for="user in activeUsers"
              :key="user.id"
              :label="userLabel(user)"
              :value="String(user.id)"
            />
          </el-select>
        </el-form-item>
      </el-form>
      <p v-if="activeUsers.length === 0" class="field-hint">
        暂无可分配的启用用户
      </p>
      <template #footer>
        <el-button @click="showAssign = false">取消</el-button>
        <el-button
          type="primary"
          :disabled="!assignValid || submitting"
          :loading="submitting"
          @click="submitAssign"
        >
          确定分配
        </el-button>
      </template>
    </el-dialog>
  </section>
</template>

<style scoped>
.org-view {
  display: flex;
  flex-direction: column;
  gap: 12px;
  --el-color-primary: var(--accent);
}

.org-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px;
}

.org-head h1 {
  font-size: 20px;
  font-weight: 600;
}

.org-subtitle {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--muted);
}

.org-head-actions {
  display: flex;
  align-items: center;
  gap: 6px;
}

.org-table {
  width: 100%;
}

.org-child-name {
  color: var(--muted);
}

.org-root-name {
  font-weight: 600;
}

.org-muted {
  color: var(--muted);
}

.org-parent-select,
.org-user-select {
  width: 100%;
}

.assign-hint {
  margin-top: 0;
  font-size: 11px;
  color: var(--muted);
}

.field-hint {
  margin-top: 0;
  font-size: 10px;
  color: var(--muted);
}

.org-view :deep(.el-table th.el-table__cell) {
  background: var(--surface-2);
  color: var(--muted);
  font-size: 10.5px;
}

.org-view :deep(.el-table td.el-table__cell) {
  color: var(--fg-2);
}
</style>

```

### apps/web/src/views/settings/OrgUnitsView.spec.ts
```
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { nextTick } from 'vue';
import ElementPlus from 'element-plus';

const mocks = vi.hoisted(() => ({
  listOrgUnits: vi.fn(),
  createOrgUnit: vi.fn(),
  updateOrgUnit: vi.fn(),
  assignUserToOrgUnit: vi.fn(),
  listUsers: vi.fn(),
}));

vi.mock('../../api/org-units', () => ({
  listOrgUnits: mocks.listOrgUnits,
  createOrgUnit: mocks.createOrgUnit,
  updateOrgUnit: mocks.updateOrgUnit,
  assignUserToOrgUnit: mocks.assignUserToOrgUnit,
}));

vi.mock('../../api/users', () => ({
  listUsers: mocks.listUsers,
}));

import OrgUnitsView from './OrgUnitsView.vue';
import { useSessionStore } from '../../stores/session';
import { ApiError } from '../../api/client';
import type { OrgUnit } from '../../api/org-units';
import type { User } from '../../api/users';

const mockedListOrgUnits = vi.mocked(mocks.listOrgUnits);
const mockedCreateOrgUnit = vi.mocked(mocks.createOrgUnit);
const mockedUpdateOrgUnit = vi.mocked(mocks.updateOrgUnit);
const mockedAssignUserToOrgUnit = vi.mocked(mocks.assignUserToOrgUnit);
const mockedListUsers = vi.mocked(mocks.listUsers);

const mounted: Array<{ unmount: () => void }> = [];

function org(overrides: Partial<OrgUnit> = {}): OrgUnit {
  return {
    id: 1,
    type: 'team',
    name: '平台组',
    parentId: null,
    leaderUserId: null,
    leaderName: null,
    ...overrides,
  };
}

function user(overrides: Partial<User> = {}): User {
  return {
    id: 10,
    username: 'zhangsan',
    displayName: '张三',
    email: 'zhangsan@example.com',
    phone: null,
    status: 'active',
    primaryRoleId: 1,
    primaryRoleCode: 'engineer',
    kpiRoleId: 2,
    kpiRoleCode: 'engineer',
    orgUnitId: 2,
    orgUnitName: '前端组',
    wecomUserid: null,
    mustChangePassword: false,
    createdAt: '2026-12-14T10:00:00Z',
    ...overrides,
  };
}

function setupStore(permissions: string[]) {
  const pinia = createPinia();
  setActivePinia(pinia);
  const store = useSessionStore();
  store.$patch({
    user: {
      id: 1,
      username: 'alice',
      displayName: '爱丽丝',
      mustChangePassword: false,
    },
    roles: ['boss'],
    permissions,
  });
  return pinia;
}

function mountView(pinia: ReturnType<typeof createPinia>) {
  const wrapper = mount(OrgUnitsView, {
    attachTo: document.body,
    global: {
      plugins: [pinia, ElementPlus],
    },
  });
  mounted.push(wrapper);
  return wrapper;
}

function bodyText(): string {
  return document.body.textContent ?? '';
}

function buttonsByText(text: string): HTMLButtonElement[] {
  return Array.from(document.querySelectorAll<HTMLButtonElement>('button')).filter(
    (button) =>
      (button.textContent ?? '').replace(/\s+/g, '').includes(text.replace(/\s+/g, '')),
  );
}

async function clickButtonText(text: string, index = 0): Promise<void> {
  const button = buttonsByText(text)[index];
  if (!button) throw new Error(`未找到按钮 ${text}`);
  button.click();
  await nextTick();
}

async function clickDropdownItem(text: string): Promise<void> {
  const items = Array.from(
    document.body.querySelectorAll<HTMLElement>('.el-dropdown-menu__item'),
  );
  const item = items.find((element) =>
    (element.textContent ?? '').includes(text),
  );
  if (!item) throw new Error(`未找到下拉菜单项 ${text}`);
  item.click();
  await nextTick();
  await flushPromises();
}

async function setNativeValue(selector: string, value: string): Promise<void> {
  const input = document.body.querySelector<HTMLInputElement>(selector);
  if (!input) throw new Error(`未找到输入框 ${selector}`);
  const valueSetter = Object.getOwnPropertyDescriptor(
    HTMLInputElement.prototype,
    'value',
  )?.set;
  valueSetter?.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
  await nextTick();
  await flushPromises();
}

async function chooseSelectOption(
  triggerSelector: string,
  optionText: string,
): Promise<void> {
  const trigger = document.body.querySelector<HTMLElement>(triggerSelector);
  if (!trigger) throw new Error(`未找到选择触发器 ${triggerSelector}`);
  trigger.click();
  await nextTick();
  await flushPromises();

  const options = Array.from(
    document.body.querySelectorAll<HTMLElement>('.el-select-dropdown__item'),
  );
  const option = options.find((element) =>
    (element.textContent ?? '').includes(optionText),
  );
  if (!option) throw new Error(`未找到下拉选项 ${optionText}`);
  option.click();
  await nextTick();
  await flushPromises();
}

function tableRows(): HTMLElement[] {
  return Array.from(
    document.body.querySelectorAll<HTMLElement>('.el-table__row'),
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedListOrgUnits.mockResolvedValue({
    items: [
      org({ id: 1, type: 'team', name: '平台组' }),
      org({ id: 2, type: 'group', name: '前端组', parentId: 1 }),
    ],
  });
  mockedListUsers.mockResolvedValue({
    items: [user()],
    page: 1,
    pageSize: 100,
    total: 1,
  });
  mockedCreateOrgUnit.mockResolvedValue(
    org({ id: 1, type: 'team', name: '平台组' }),
  );
  mockedUpdateOrgUnit.mockResolvedValue(
    org({ id: 1, type: 'team', name: '平台组' }),
  );
  mockedAssignUserToOrgUnit.mockResolvedValue(undefined);
});

afterEach(() => {
  mounted.splice(0).forEach((wrapper) => wrapper.unmount());
  document.body.replaceChildren();
  vi.clearAllMocks();
});

describe('org units view', () => {
  it('渲染团队与小组树并显示成员', async () => {
    mountView(setupStore(['settings.view', 'user.manage']));
    await flushPromises();

    expect(bodyText()).toContain('平台组');
    expect(bodyText()).toContain('前端组');
    expect(bodyText()).toContain('张三');
    expect(document.querySelector('.org-row--child')).not.toBeNull();
  });

  it('创建团队调用 POST 且体字段正确', async () => {
    mountView(setupStore(['settings.view', 'user.manage']));
    await flushPromises();

    await clickButtonText('新建团队');
    await setNativeValue('.org-name-input input', '算法组');
    await clickButtonText('保存');
    await flushPromises();

    expect(mockedCreateOrgUnit).toHaveBeenCalledWith({
      type: 'team',
      name: '算法组',
    });
  });

  it('创建小组带 parent_id', async () => {
    mountView(setupStore(['settings.view', 'user.manage']));
    await flushPromises();

    await clickButtonText('更多', 0);
    await flushPromises();
    await clickDropdownItem('新建小组');

    await setNativeValue('.org-name-input input', '后端组');
    await chooseSelectOption('.org-parent-select', '平台组');
    await clickButtonText('保存');
    await flushPromises();

    expect(mockedCreateOrgUnit).toHaveBeenCalledWith({
      type: 'group',
      name: '后端组',
      parent_id: 1,
    });
  });

  it('分配成员调用 assign-user', async () => {
    mountView(setupStore(['settings.view', 'user.manage']));
    await flushPromises();

    const teamRow = tableRows().find((row) =>
      (row.textContent ?? '').includes('平台组'),
    );
    const moreButton = teamRow?.querySelector<HTMLButtonElement>('button');
    moreButton?.click();
    await nextTick();
    await flushPromises();

    await clickDropdownItem('分配成员');
    await chooseSelectOption('.org-user-select', '张三');
    await clickButtonText('确定分配');
    await flushPromises();

    expect(mockedAssignUserToOrgUnit).toHaveBeenCalledWith(1, 10);
  });

  it('后端报错时显示 message', async () => {
    mockedCreateOrgUnit.mockRejectedValue(
      new ApiError({
        code: 'CONFLICT_DUPLICATE',
        message: '名称已存在',
        status: 409,
      }),
    );

    mountView(setupStore(['settings.view', 'user.manage']));
    await flushPromises();

    await clickButtonText('新建团队');
    await setNativeValue('.org-name-input input', '重复组');
    await clickButtonText('保存');
    await flushPromises();

    expect(bodyText()).toContain('名称已存在');
  });

  it('无 user.manage 权限时隐藏新建按钮和操作列', async () => {
    mountView(setupStore(['settings.view']));
    await flushPromises();

    expect(bodyText()).not.toContain('新建团队');
    expect(bodyText()).not.toContain('更多');
    expect(document.querySelector('.el-table__row .el-dropdown')).toBeNull();
  });

  it('加载中显示骨架屏', async () => {
    mockedListOrgUnits.mockReturnValue(new Promise(() => {}));

    mountView(setupStore(['settings.view', 'user.manage']));

    expect(document.querySelector('.el-skeleton')).not.toBeNull();
  });

  it('空列表显示空状态', async () => {
    mockedListOrgUnits.mockResolvedValue({ items: [] });

    mountView(setupStore(['settings.view', 'user.manage']));
    await flushPromises();

    expect(bodyText()).toContain('暂无组织单元');
  });

  it('用户列表加载失败显示警告但表格正常', async () => {
    mockedListUsers.mockRejectedValue(new Error('用户服务不可用'));

    mountView(setupStore(['settings.view', 'user.manage']));
    await flushPromises();

    expect(bodyText()).toContain('用户服务不可用');
    expect(bodyText()).toContain('平台组');
  });
});

```

### apps/web/src/views/settings/WorkTypesView.vue
```
<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { usePermission } from '../../composables/usePermission';
import { ApiError } from '../../api/client';
import { confirmDanger } from '../../utils/confirm';
import {
  createWorkType,
  deleteWorkType,
  listWorkTypes,
  updateWorkType,
  type WorkType,
} from '../../api/work-types';

const { hasPermission } = usePermission();
const canManage = computed(() => hasPermission('config.admin'));

interface WorkTypeForm {
  code: string;
  category: string;
  name: string;
  fixedPoints: number | undefined;
  defaultDays: number | undefined;
  acceptMode: string;
}

const items = ref<WorkType[]>([]);
const loading = ref(true);
const error = ref('');
const saving = ref(false);

const formVisible = ref(false);
const editing = ref<WorkType | null>(null);
const form = reactive<WorkTypeForm>({
  code: '',
  category: 'A',
  name: '',
  fixedPoints: undefined,
  defaultDays: undefined,
  acceptMode: 'sample',
});

type DropdownCommand = string | number | object;

const CATEGORY_LABEL: Record<string, string> = {
  A: 'A 类',
  B: 'B 类',
  C: 'C 类',
  D: 'D 类',
  W4: 'W4 类',
};

const categories = computed(() => {
  const grouped = new Map<string, WorkType[]>();
  for (const item of items.value) {
    const list = grouped.get(item.category) ?? [];
    list.push(item);
    grouped.set(item.category, list);
  }
  return [...grouped.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([category, rows]) => ({
      category,
      label: CATEGORY_LABEL[category] ?? category,
      items: rows,
    }));
});

const formInvalid = computed(() => {
  const points = form.fixedPoints;
  const days = form.defaultDays;
  return (
    !form.name.trim() ||
    points === undefined ||
    !Number.isFinite(points) ||
    points < 0 ||
    days === undefined ||
    !Number.isFinite(days) ||
    days < 0.5 ||
    (days * 2) % 1 !== 0 ||
    (editing.value === null &&
      (!form.code.trim() || !form.category.trim()))
  );
});

function messageOf(cause: unknown, fallback: string): string {
  if (cause instanceof ApiError) {
    return cause.message || fallback;
  }
  if (cause instanceof Error) {
    return cause.message;
  }
  return fallback;
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    items.value = await listWorkTypes();
  } catch (cause) {
    error.value = messageOf(cause, '加载工作类型失败，请稍后重试');
  } finally {
    loading.value = false;
  }
}

function openCreate(): void {
  editing.value = null;
  form.code = '';
  form.category = 'A';
  form.name = '';
  form.fixedPoints = undefined;
  form.defaultDays = undefined;
  form.acceptMode = 'sample';
  formVisible.value = true;
}

function openEdit(item: WorkType): void {
  if (item.isSystem) return;
  editing.value = item;
  form.code = item.code;
  form.category = item.category;
  form.name = item.name;
  form.fixedPoints = Number(item.fixedPoints);
  form.defaultDays = Number(item.defaultDays);
  form.acceptMode = item.acceptMode;
  formVisible.value = true;
}

async function submitForm(): Promise<void> {
  if (formInvalid.value || saving.value) return;
  const points = form.fixedPoints ?? 0;
  const days = form.defaultDays ?? 0;
  saving.value = true;
  try {
    if (editing.value) {
      await updateWorkType(editing.value.id, {
        name: form.name.trim(),
        fixedPoints: points,
        defaultDays: days,
        acceptMode: form.acceptMode,
      });
    } else {
      await createWorkType({
        code: form.code.trim().toUpperCase(),
        category: form.category.trim().toUpperCase(),
        name: form.name.trim(),
        fixedPoints: points,
        defaultDays: days,
        acceptMode: form.acceptMode,
      });
    }
    formVisible.value = false;
    ElMessage.success('保存成功');
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause, '保存工作类型失败，请稍后重试'));
  } finally {
    saving.value = false;
  }
}

async function toggleActive(item: WorkType): Promise<void> {
  if (saving.value) return;
  saving.value = true;
  try {
    await updateWorkType(item.id, { isActive: !item.isActive });
    ElMessage.success(item.isActive ? '已停用' : '已启用');
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause, '更新工作类型失败，请稍后重试'));
  } finally {
    saving.value = false;
  }
}

async function remove(item: WorkType): Promise<void> {
  if (item.isSystem) return;
  const confirmed = await confirmDanger(`确认删除工作类型 ${item.name}？`);
  if (!confirmed) return;
  saving.value = true;
  try {
    await deleteWorkType(item.id);
    ElMessage.success('删除成功');
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause, '删除工作类型失败，请稍后重试'));
  } finally {
    saving.value = false;
  }
}

function handleCommand(command: DropdownCommand, item: WorkType): void {
  if (command === 'toggle') {
    void toggleActive(item);
  } else if (command === 'edit') {
    openEdit(item);
  } else if (command === 'remove') {
    void remove(item);
  }
}

onMounted(load);
</script>

<template>
  <section class="work-types-view">
    <header class="work-types-head">
      <div>
        <h1>工作类型与分值</h1>
        <p class="work-types-subtitle">按类别维护工作类型、分值与验收方式</p>
      </div>
      <el-button
        v-if="canManage"
        type="primary"
        size="small"
        @click="openCreate"
      >
        新增工作类型
      </el-button>
    </header>

    <el-alert
      v-if="!canManage"
      type="error"
      title="无权限配置工作类型（403）"
      :closable="false"
      show-icon
    />

    <template v-else>
      <el-alert
        v-if="error"
        type="error"
        :title="error"
        :closable="false"
        show-icon
      />

      <el-skeleton v-if="loading" :rows="6" animated />
      <el-empty
        v-else-if="items.length === 0 && !error"
        description="暂无工作类型"
      />

      <template v-else-if="!error">
        <section
          v-for="group in categories"
          :key="group.category"
          class="work-type-group"
        >
          <h2>{{ group.label }}</h2>
          <el-table :data="group.items" class="work-types-table">
            <el-table-column label="名称" min-width="180">
              <template #default="{ row }">
                {{ row.name }}
              </template>
            </el-table-column>
            <el-table-column label="类型编码" width="110">
              <template #default="{ row }">
                <span class="type-code">{{ row.code }}</span>
              </template>
            </el-table-column>
            <el-table-column label="分值" width="80">
              <template #default="{ row }">
                {{ row.fixedPoints }}
              </template>
            </el-table-column>
            <el-table-column label="默认人天" width="80">
              <template #default="{ row }">
                {{ row.defaultDays }}
              </template>
            </el-table-column>
            <el-table-column label="验收方式" width="80">
              <template #default="{ row }">
                {{ row.acceptMode === 'full' ? '全验' : '抽检' }}
              </template>
            </el-table-column>
            <el-table-column label="状态" width="90">
              <template #default="{ row }">
                <el-tag
                  size="small"
                  effect="plain"
                  :type="row.isActive ? 'success' : 'info'"
                >
                  {{ row.isActive ? '启用' : '停用' }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="120">
              <template #default="{ row }">
                <el-dropdown
                  trigger="click"
                  @command="handleCommand($event, row as WorkType)"
                >
                  <el-button text size="small" type="primary">更多</el-button>
                  <template #dropdown>
                    <el-dropdown-menu>
                      <el-dropdown-item command="toggle">
                        {{ row.isActive ? '停用' : '启用' }}
                      </el-dropdown-item>
                      <template v-if="!row.isSystem">
                        <el-dropdown-item command="edit">编辑</el-dropdown-item>
                        <el-dropdown-item command="remove" divided>
                          删除
                        </el-dropdown-item>
                      </template>
                    </el-dropdown-menu>
                  </template>
                </el-dropdown>
              </template>
            </el-table-column>
          </el-table>
        </section>
      </template>
    </template>

    <el-dialog
      v-model="formVisible"
      :title="editing ? '编辑工作类型' : '新增工作类型'"
      width="480px"
      destroy-on-close
    >
      <el-form label-position="top">
        <el-form-item label="类型编码" required>
          <el-input
            v-model="form.code"
            class="code-input"
            :disabled="editing !== null"
          />
        </el-form-item>
        <el-form-item label="类别" required>
          <el-input
            v-model="form.category"
            class="category-input"
            :disabled="editing !== null"
          />
        </el-form-item>
        <el-form-item label="名称" required>
          <el-input v-model="form.name" class="name-input" />
        </el-form-item>
        <el-form-item label="分值" required>
          <el-input-number
            v-model="form.fixedPoints"
            class="points-input"
            :min="0"
            :step="1"
          />
        </el-form-item>
        <el-form-item label="默认人天" required>
          <el-input-number
            v-model="form.defaultDays"
            class="days-input"
            :min="0.5"
            :step="0.5"
          />
        </el-form-item>
        <el-form-item label="验收方式">
          <el-select v-model="form.acceptMode" class="accept-select">
            <el-option label="抽检" value="sample" />
            <el-option label="全验" value="full" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="formVisible = false">取消</el-button>
        <el-button
          type="primary"
          :disabled="formInvalid || saving"
          :loading="saving"
          @click="submitForm"
        >
          保存
        </el-button>
      </template>
    </el-dialog>
  </section>
</template>

<style scoped>
.work-types-view {
  display: flex;
  flex-direction: column;
  gap: 12px;
  --el-color-primary: var(--accent);
}

.work-types-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px;
}

.work-types-head h1 {
  font-size: 20px;
  font-weight: 600;
}

.work-types-subtitle {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--muted);
}

.work-type-group {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.work-type-group h2 {
  font-size: 12px;
  font-weight: 600;
}

.work-types-table {
  width: 100%;
}

.type-code {
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--muted);
}

.points-input,
.days-input,
.accept-select {
  width: 100%;
}

.work-types-view :deep(.el-table th.el-table__cell) {
  background: var(--surface-2);
  color: var(--muted);
  font-size: 10.5px;
}

.work-types-view :deep(.el-table td.el-table__cell) {
  color: var(--fg-2);
}
</style>

```

### apps/web/src/views/settings/WorkTypesView.spec.ts
```
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { nextTick } from 'vue';
import ElementPlus from 'element-plus';

vi.mock('../../utils/confirm', () => ({
  confirmDanger: vi.fn(),
}));
vi.mock('../../api/work-types', () => ({
  listWorkTypes: vi.fn(),
  createWorkType: vi.fn(),
  updateWorkType: vi.fn(),
  deleteWorkType: vi.fn(),
}));

import WorkTypesView from './WorkTypesView.vue';
import {
  createWorkType,
  deleteWorkType,
  listWorkTypes,
  updateWorkType,
} from '../../api/work-types';
import { confirmDanger } from '../../utils/confirm';
import type { WorkType } from '../../api/work-types';
import { ApiError } from '../../api/client';
import { useSessionStore } from '../../stores/session';

const mockedList = vi.mocked(listWorkTypes);
const mockedCreate = vi.mocked(createWorkType);
const mockedUpdate = vi.mocked(updateWorkType);
const mockedDelete = vi.mocked(deleteWorkType);
const mockedConfirm = vi.mocked(confirmDanger);

const mounted: Array<{ unmount: () => void }> = [];

function workType(overrides: Partial<WorkType>): WorkType {
  return {
    id: 1,
    code: 'A_DEV',
    name: '开发任务',
    category: 'A',
    fixedPoints: 10,
    defaultDays: 1,
    acceptMode: 'full',
    dodTemplate: [],
    isSystem: true,
    isActive: true,
    ...overrides,
  };
}

const ITEMS: WorkType[] = [
  ...Array.from({ length: 7 }, (_, index) =>
    workType({
      id: index + 1,
      code: `A_${index + 1}`,
      name: `A 类型 ${index + 1}`,
      category: 'A',
    }),
  ),
  ...Array.from({ length: 5 }, (_, index) =>
    workType({
      id: 10 + index,
      code: `B_${index + 1}`,
      name: `B 类型 ${index + 1}`,
      category: 'B',
      fixedPoints: 5,
    }),
  ),
  ...Array.from({ length: 4 }, (_, index) =>
    workType({
      id: 20 + index,
      code: `C_${index + 1}`,
      name: `C 类型 ${index + 1}`,
      category: 'C',
      fixedPoints: 8,
    }),
  ),
  workType({ id: 30, code: 'D_1', name: 'D 类型 1', category: 'D' }),
  workType({ id: 31, code: 'W4_1', name: 'W4 类型 1', category: 'W4' }),
  workType({
    id: 100,
    code: 'CUSTOM_1',
    name: '自定义类型',
    category: 'A',
    isSystem: false,
  }),
];

function mountView(permissions: string[] = ['config.admin']) {
  const pinia = createPinia();
  setActivePinia(pinia);
  useSessionStore().$patch({ permissions });
  const wrapper = mount(WorkTypesView, {
    attachTo: document.body,
    global: { plugins: [pinia, ElementPlus] },
  });
  mounted.push(wrapper);
  return wrapper;
}

function bodyText(): string {
  return document.body.textContent ?? '';
}

function tableRows(): HTMLElement[] {
  return Array.from(
    document.body.querySelectorAll<HTMLElement>('.el-table__row'),
  );
}

function rowByText(text: string): HTMLElement | undefined {
  return tableRows().find((row) => (row.textContent ?? '').includes(text));
}

async function clickButtonText(text: string): Promise<void> {
  const button = Array.from(
    document.querySelectorAll<HTMLButtonElement>('button'),
  ).find((element) =>
    (element.textContent ?? '').replace(/\s+/g, '').includes(text.replace(/\s+/g, '')),
  );
  if (!button) throw new Error(`未找到按钮 ${text}`);
  button.click();
  await nextTick();
}

async function clickRowMore(row: HTMLElement): Promise<void> {
  // 关闭之前可能打开的下拉菜单，避免菜单项残留
  document.body.click();
  await nextTick();
  await flushPromises();

  const button = row.querySelector<HTMLButtonElement>('button');
  if (!button) throw new Error('行内未找到更多按钮');
  button.click();
  await nextTick();
  await flushPromises();
}

function visibleDropdownItems(): HTMLElement[] {
  return Array.from(
    document.body.querySelectorAll<HTMLElement>('.el-dropdown-menu__item'),
  ).filter((item) => {
    const popper = item.closest<HTMLElement>('.el-dropdown__popper');
    if (!popper) return false;
    const ariaHidden = popper.getAttribute('aria-hidden');
    const style = popper.getAttribute('style') ?? '';
    return ariaHidden !== 'true' && !style.includes('display: none');
  });
}

async function clickDropdownItem(text: string): Promise<void> {
  const items = visibleDropdownItems();
  const item = items.find((element) =>
    (element.textContent ?? '').includes(text),
  );
  if (!item) throw new Error(`未找到下拉菜单项 ${text}`);
  item.click();
  await nextTick();
  await flushPromises();
}

async function setNativeValue(selector: string, value: string): Promise<void> {
  const input = document.body.querySelector<HTMLInputElement>(selector);
  if (!input) throw new Error(`未找到输入框 ${selector}`);
  const valueSetter = Object.getOwnPropertyDescriptor(
    HTMLInputElement.prototype,
    'value',
  )?.set;
  valueSetter?.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
  await nextTick();
  await flushPromises();
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedConfirm.mockResolvedValue(true);
  mockedList.mockResolvedValue(ITEMS);
  mockedUpdate.mockResolvedValue(ITEMS[0]!);
  mockedDelete.mockResolvedValue(undefined);
  mockedCreate.mockResolvedValue(workType({ id: 101, isSystem: false }));
});

afterEach(() => {
  mounted.splice(0).forEach((wrapper) => wrapper.unmount());
  document.body.replaceChildren();
  vi.clearAllMocks();
});

describe('work types page', () => {
  it('按类别分组渲染 19 项', async () => {
    mountView();
    await flushPromises();

    expect(tableRows()).toHaveLength(ITEMS.length);
    expect(bodyText()).toContain('A 类');
    expect(bodyText()).toContain('B 类');
    expect(bodyText()).toContain('C 类');
    expect(bodyText()).toContain('D 类');
    expect(bodyText()).toContain('W4 类');
  });

  it('默认类型无编辑/删除，自定义类型有', async () => {
    mountView();
    await flushPromises();

    const systemRow = rowByText('A 类型 1');
    await clickRowMore(systemRow!);
    let menuItems = visibleDropdownItems().map(
      (element) => element.textContent ?? '',
    );
    expect(menuItems.some((text) => text.includes('编辑'))).toBe(false);
    expect(menuItems.some((text) => text.includes('删除'))).toBe(false);

    await clickRowMore(systemRow!);

    const customRow = rowByText('自定义类型');
    await clickRowMore(customRow!);
    menuItems = visibleDropdownItems().map(
      (element) => element.textContent ?? '',
    );
    expect(menuItems.some((text) => text.includes('编辑'))).toBe(true);
    expect(menuItems.some((text) => text.includes('删除'))).toBe(true);
  });

  it('停用默认类型调用 updateWorkType，删除自定义类型二次确认', async () => {
    mountView();
    await flushPromises();

    const systemRow = rowByText('A 类型 1');
    await clickRowMore(systemRow!);
    await clickDropdownItem('停用');
    expect(mockedUpdate).toHaveBeenCalledWith(1, { isActive: false });

    const customRow = rowByText('自定义类型');
    await clickRowMore(customRow!);
    await clickDropdownItem('删除');
    expect(mockedConfirm).toHaveBeenCalled();
    expect(mockedDelete).toHaveBeenCalledWith(100);
  });

  it('新增工作类型提交参数正确', async () => {
    mountView();
    await flushPromises();

    await clickButtonText('新增工作类型');
    await setNativeValue('.code-input input', 'custom_2');
    await setNativeValue('.category-input input', 'a');
    await setNativeValue('.name-input input', '新增类型');
    await setNativeValue('.points-input input', '9');
    await setNativeValue('.days-input input', '1.5');
    await clickButtonText('保存');
    await flushPromises();

    expect(mockedCreate).toHaveBeenCalledWith({
      code: 'CUSTOM_2',
      category: 'A',
      name: '新增类型',
      fixedPoints: 9,
      defaultDays: 1.5,
      acceptMode: 'sample',
    });
  });

  it('ApiError 显示错误状态', async () => {
    mockedList.mockRejectedValue(
      new ApiError({
        code: 'PERM_FORBIDDEN',
        message: '无权访问工作类型',
        status: 403,
      }),
    );
    mountView();
    await flushPromises();

    expect(bodyText()).toContain('无权访问工作类型');
  });

  it('无 config.admin 显示无权限', async () => {
    mountView([]);
    await flushPromises();

    expect(bodyText()).toContain('无权限配置工作类型');
  });

  it('加载中显示骨架屏', async () => {
    mockedList.mockReturnValue(new Promise(() => {}));

    mountView();

    expect(document.querySelector('.el-skeleton')).not.toBeNull();
  });

  it('空列表显示空状态', async () => {
    mockedList.mockResolvedValue([]);

    mountView();
    await flushPromises();

    expect(bodyText()).toContain('暂无工作类型');
  });

  it('删除取消时不调用 deleteWorkType', async () => {
    mockedConfirm.mockResolvedValue(false);

    mountView();
    await flushPromises();

    const customRow = rowByText('自定义类型');
    await clickRowMore(customRow!);
    await clickDropdownItem('删除');

    expect(mockedConfirm).toHaveBeenCalled();
    expect(mockedDelete).not.toHaveBeenCalled();
  });

  it('保存成功后显示成功提示', async () => {
    mountView();
    await flushPromises();

    await clickButtonText('新增工作类型');
    await setNativeValue('.code-input input', 'custom_2');
    await setNativeValue('.category-input input', 'a');
    await setNativeValue('.name-input input', '新增类型');
    await setNativeValue('.points-input input', '9');
    await setNativeValue('.days-input input', '1.5');
    await clickButtonText('保存');
    await flushPromises();

    expect(bodyText()).toContain('保存成功');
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

### docs/specs/EP-17.md
```
# EP-17 设置页迁移到 Element Plus：组织单元与工作类型

## 1 目标与范围

把 `apps/web/src/views/settings/OrgUnitsView.vue` 和 `apps/web/src/views/settings/WorkTypesView.vue` 两个页面从手写组件迁移到 Element Plus，并按 Plane 观感重做交互。

**范围**：
- 只改这两个 `.vue` 文件和对应的两个 `.spec.ts` 文件。
- 后端接口、请求参数、返回字段一律不变。
- 所有 HTTP 仍只走 `apps/web/src/api/*.ts`，页面里不得直接 fetch。

**不做**：
- 不改路由、stores、layout、AppShell、apps/api、packages/shared。
- 不改其他设置页。
- 不删 `components/base` 和 `components/form` 里的手写组件文件（别的页面还在用）。

---

## 2 要改/新建的文件清单

| 文件 | 改动 |
|---|---|
| `apps/web/src/views/settings/OrgUnitsView.vue` | 整页重写：手写 table → `el-table`；手写 modal → `el-dialog` + `el-form`；手写按钮 → `el-button`；行内次要操作放「更多」`el-dropdown`；错误提示用 `ElMessage` 或页面内 `el-alert` |
| `apps/web/src/views/settings/OrgUnitsView.spec.ts` | 更新测试：mount 时加 `ElementPlus` 插件；选择器从 `.org-form input` 改为 Element Plus 组件选择器；保留全部用例名与断言意图 |
| `apps/web/src/views/settings/WorkTypesView.vue` | 整页重写：手写 table → `el-table`；手写 modal → `el-dialog` + `el-form`；手写按钮 → `el-button`；行内次要操作放「更多」`el-dropdown`；删除保留 `confirmDanger` |
| `apps/web/src/views/settings/WorkTypesView.spec.ts` | 更新测试：mount 时加 `ElementPlus` 插件；选择器改为 Element Plus 组件选择器；保留全部用例名与断言意图 |

**明确不准动的文件**：
- `apps/web/src/api/org-units.ts`
- `apps/web/src/api/work-types.ts`
- `apps/web/src/api/client.ts`
- `apps/web/src/api/users.ts`
- `apps/web/src/utils/confirm.ts`
- `apps/web/src/composables/usePermission.ts`
- `apps/web/src/stores/session.ts`
- `apps/web/src/router/**`
- `apps/web/src/layout/**`
- `apps/web/src/components/base/**`
- `apps/web/src/components/form/**`
- `apps/web/src/styles/tokens.css`
- `apps/web/src/main.ts`

---

## 3 现有代码原文摘录

### 3.1 API 函数签名（出处：`apps/web/src/api/org-units.ts`）

```ts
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

export async function listOrgUnits(): Promise<OrgUnitListResponse> {
  return get<OrgUnitListResponse>('/org-units');
}

export function createOrgUnit(data: CreateOrgUnitInput): Promise<OrgUnit> {
  return post<OrgUnit>('/org-units', { body: data });
}

export function updateOrgUnit(
  id: number,
  data: UpdateOrgUnitInput,
): Promise<OrgUnit> {
  return patch<OrgUnit>(`/org-units/${id}`, { body: data });
}

export function assignUserToOrgUnit(id: number, userId: number): Promise<void> {
  return post<void>(`/org-units/${id}/assign-user`, {
    body: { user_id: userId },
  });
}
```

### 3.2 API 函数签名（出处：`apps/web/src/api/work-types.ts`）

```ts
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

export async function listWorkTypes(): Promise<WorkType[]> {
  const response = await get<WorkTypeListResponse>('/work-types', {
    query: { page: 1, pageSize: 100 },
  });
  return response.items.map(toWorkType);
}

export interface CreateWorkTypeInput {
  code: string;
  category: string;
  name: string;
  fixedPoints: number;
  defaultDays: number;
  acceptMode: string;
}

export function createWorkType(data: CreateWorkTypeInput): Promise<WorkType> {
  return post<WorkTypeApiRow>('/work-types', {
    body: {
      code: data.code,
      category: data.category,
      name: data.name,
      fixed_points: data.fixedPoints,
      default_days: data.defaultDays,
      accept_mode: data.acceptMode,
    },
  }).then(toWorkType);
}

export interface UpdateWorkTypeInput {
  name?: string;
  fixedPoints?: number;
  defaultDays?: number;
  acceptMode?: string;
  isActive?: boolean;
}

export async function updateWorkType(
  id: number,
  data: UpdateWorkTypeInput,
): Promise<WorkType> {
  if (data.isActive !== undefined) {
    const updated = await patch<WorkTypeApiRow>(`/work-types/${id}/active`, {
      body: { isActive: data.isActive },
    });
    return toWorkType(updated);
  }
  const updated = await patch<WorkTypeApiRow>(`/work-types/${id}`, {
    body: {
      ...(data.name !== undefined ? { name: data.name } : {}),
      ...(data.fixedPoints !== undefined
        ? { fixed_points: data.fixedPoints }
        : {}),
      ...(data.defaultDays !== undefined
        ? { default_days: data.defaultDays }
        : {}),
      ...(data.acceptMode !== undefined
        ? { accept_mode: data.acceptMode }
        : {}),
    },
  });
  return toWorkType(updated);
}

export function deleteWorkType(id: number): Promise<void> {
  return del(`/work-types/${id}`);
}
```

### 3.3 用户列表 API（出处：`apps/web/src/api/users.ts`，仅列出用到的）

```ts
export interface User {
  id: number;
  username: string;
  displayName: string;
  email: string;
  phone: string | null;
  status: string;
  primaryRoleId: number;
  primaryRoleCode: string;
  kpiRoleId: number;
  kpiRoleCode: string;
  orgUnitId: number | null;
  orgUnitName: string | null;
  wecomUserid: string | null;
  mustChangePassword: boolean;
  createdAt: string;
}

export async function listUsers(params: {
  page: number;
  pageSize: number;
  status?: string;
}): Promise<{
  items: User[];
  page: number;
  pageSize: number;
  total: number;
}>;
```

### 3.4 权限判断（出处：`apps/web/src/composables/usePermission.ts`）

```ts
const { hasPermission } = usePermission();
// 组织单元页：canManage = hasPermission('user.manage')
// 工作类型页：canManage = hasPermission('config.admin')
```

### 3.5 确认弹窗（出处：`apps/web/src/utils/confirm.ts`）

```ts
export async function confirmDanger(
  message: string,
  options?: { title?: string; confirmText?: string; cancelText?: string },
): Promise<boolean>;
// 红色确认按钮，点确认返回 true，取消/关闭返回 false，不抛异常

export async function confirmAction(
  message: string,
  options?: { title?: string; confirmText?: string; cancelText?: string },
): Promise<boolean>;
// 主色确认按钮，其余同上
```

### 3.6 现有状态→操作规则（出处：两个 Vue 文件）

**OrgUnitsView.vue**：
- `loading` 为 true 时显示加载中；`rows.length === 0` 时显示空状态；`error` 非空时显示错误。
- `canManage` 为 false 时：不显示「新建团队」「新建小组」按钮，不显示操作列。
- 创建团队：`form.type = 'team'`，不显示「所属团队」下拉。
- 创建小组：`form.type = 'group'`，显示「所属团队」下拉，必选。
- 编辑（改名）：只允许改 `name`，`type` 和 `parentId` 不可改。
- 分配成员：选择启用用户，提交 `assignUserToOrgUnit(unitId, userId)`。
- 表单校验：名称必填；创建小组时所属团队必选。

**WorkTypesView.vue**：
- `loading` 为 true 时显示加载中；`items.length === 0` 时显示空状态；`error` 非空时显示错误。
- `canManage` 为 false 时：显示「无权限配置工作类型（403）」，不显示表格和按钮。
- 系统类型（`isSystem === true`）：不显示「编辑」「删除」，只显示「启用/停用」。
- 自定义类型（`isSystem !== true`）：显示「编辑」「删除」「启用/停用」。
- 删除前调用 `confirmDanger` 二次确认。
- 表单校验：名称必填；分值 ≥ 0；默认人天 ≥ 0.5 且为 0.5 的整数倍；新建时编码和类别必填。

---

## 4 页面与交互定义

### 4.1 OrgUnitsView.vue

#### 4.1.1 页面结构

```
┌─────────────────────────────────────────────────────┐
│ 组织管理                     [新建团队] [更多▾]      │
│ 创建团队/小组并分配成员                              │
├─────────────────────────────────────────────────────┤
│ [el-alert 错误提示（如有）]                          │
│ [el-alert 用户加载错误（如有）]                      │
│                                                     │
│ el-table（组织单元列表）                             │
│   列：组织单元 | 类型 | 成员 | 操作                  │
│   行：团队（depth 0）→ 小组（depth 1，缩进）         │
│   操作列：更多▾（分配成员、改名）                    │
│                                                     │
│ 加载中：el-skeleton                                  │
│ 空状态：el-empty「暂无组织单元」                     │
└─────────────────────────────────────────────────────┘
```

#### 4.1.2 四态判断

| 状态 | 判断条件 | 显示内容 |
|---|---|---|
| 加载中 | `loading === true` | `el-skeleton`（表格骨架屏） |
| 错误 | `loading === false && error !== ''` | `el-alert type="error"` 显示 `error` |
| 空 | `loading === false && error === '' && rows.length === 0` | `el-empty description="暂无组织单元"` |
| 有数据 | `loading === false && error === '' && rows.length > 0` | `el-table` |

**用户列表错误**：`activeUsersError !== ''` 时，在表格上方显示 `el-alert type="warning"`，表格仍正常显示（成员列显示「暂无成员」）。

#### 4.1.3 按钮清单

| 按钮 | 位置 | 文案 | 何时显示 | 点击后行为 | 成功提示 | 失败提示 |
|---|---|---|---|---|---|---|
| 新建团队 | 页头右侧 | 新建团队 | `canManage === true` | 打开「新建团队」弹窗 | — | — |
| 更多（新建小组） | 页头右侧「更多」下拉 | 新建小组 | `canManage === true` | 打开「新建小组」弹窗 | — | — |
| 更多（分配成员） | 每行操作列「更多」下拉 | 分配成员 | `canManage === true` | 打开「分配成员」弹窗 | — | — |
| 更多（改名） | 每行操作列「更多」下拉 | 改名 | `canManage === true` | 打开「修改组织单元」弹窗 | — | — |
| 保存 | 弹窗底部 | 保存 | 弹窗打开时 | 提交表单 | `ElMessage.success('保存成功')` | `ElMessage.error(错误信息)` |
| 取消 | 弹窗底部 | 取消 | 弹窗打开时 | 关闭弹窗 | — | — |
| 确定分配 | 分配弹窗底部 | 确定分配 | 弹窗打开时 | 提交分配 | `ElMessage.success('分配成功')` | `ElMessage.error(错误信息)` |

#### 4.1.4 弹窗定义

**新建/修改组织单元弹窗**（`el-dialog`）：
- 标题：`formTitle`（新建团队 / 新建小组 / 修改组织单元）
- 表单字段：
  - 名称：`el-input`，必填
  - 所属团队（仅创建小组时显示）：`el-select`，选项来自 `teamOptions`，必选
- 底部按钮：取消（`el-button`）、保存（`el-button type="primary"`，`loading="submitting"`，`:disabled="!formValid"`）

**分配成员弹窗**（`el-dialog`）：
- 标题：分配成员
- 提示文字：将启用用户归入「{{ assignTarget?.name }}」。
- 表单字段：
  - 选择用户：`el-select`，选项来自 `activeUsers`，显示 `displayName（username），当前：orgUnitName`
- 空状态：`activeUsers.length === 0` 时显示「暂无可分配的启用用户」
- 底部按钮：取消、确定分配（`type="primary"`，`loading="submitting"`，`:disabled="!assignValid"`）

#### 4.1.5 表格列定义

| 列 | 宽度 | 内容 |
|---|---|---|
| 组织单元 | 自适应 | 团队名（加粗）或小组名（缩进 18px，用 `el-table` 的 `indent` 或自定义渲染） |
| 类型 | 80px | `el-tag`：团队用 `type="primary"`（或自定义 class），小组用 `type="info"` |
| 成员 | 自适应 | 有成员：`N 人：张三、李四`；无成员：`暂无成员` |
| 操作 | 120px | `el-dropdown`「更多」菜单 |

---

### 4.2 WorkTypesView.vue

#### 4.2.1 页面结构

```
┌─────────────────────────────────────────────────────┐
│ 工作类型与分值                [新增工作类型]          │
│ 按类别维护工作类型、分值与验收方式                    │
├─────────────────────────────────────────────────────┤
│ [el-alert 无权限（如无 config.admin）]               │
│ [el-alert 错误提示（如有）]                          │
│                                                     │
│ 按类别分组：                                         │
│ ┌─ A 类 ─────────────────────────────────────────┐  │
│ │ el-table                                       │  │
│ │ 列：名称 | 类型编码 | 分值 | 默认人天 | 验收方式 │  │
│ │     | 状态 | 操作                               │  │
│ │ 操作列：更多▾（启用/停用、编辑、删除）           │  │
│ └────────────────────────────────────────────────┘  │
│ ┌─ B 类 ─────────────────────────────────────────┐  │
│ │ ...                                            │  │
│ └────────────────────────────────────────────────┘  │
│                                                     │
│ 加载中：el-skeleton                                  │
│ 空状态：el-empty「暂无工作类型」                     │
└─────────────────────────────────────────────────────┘
```

#### 4.2.2 四态判断

| 状态 | 判断条件 | 显示内容 |
|---|---|---|
| 无权限 | `canManage === false` | `el-alert type="error"` 显示「无权限配置工作类型（403）」 |
| 加载中 | `canManage === true && loading === true` | `el-skeleton` |
| 错误 | `canManage === true && loading === false && error !== ''` | `el-alert type="error"` 显示 `error`，带「重试」按钮 |
| 空 | `canManage === true && loading === false && error === '' && items.length === 0` | `el-empty description="暂无工作类型"` |
| 有数据 | `canManage === true && loading === false && error === '' && items.length > 0` | 按类别分组的 `el-table` |

#### 4.2.3 按钮清单

| 按钮 | 位置 | 文案 | 何时显示 | 点击后行为 | 成功提示 | 失败提示 |
|---|---|---|---|---|---|---|
| 新增工作类型 | 页头右侧 | 新增工作类型 | `canManage === true` | 打开「新增工作类型」弹窗 | — | — |
| 更多（启用/停用） | 每行操作列「更多」下拉 | 启用 / 停用 | `canManage === true` | 调用 `toggleActive` | `ElMessage.success('已启用' / '已停用')` | `ElMessage.error(错误信息)` |
| 更多（编辑） | 每行操作列「更多」下拉 | 编辑 | `canManage === true && item.isSystem !== true` | 打开「编辑工作类型」弹窗 | — | — |
| 更多（删除） | 每行操作列「更多」下拉 | 删除 | `canManage === true && item.isSystem !== true` | 调用 `confirmDanger` 二次确认后删除 | `ElMessage.success('删除成功')` | `ElMessage.error(错误信息)` |
| 保存 | 弹窗底部 | 保存 | 弹窗打开时 | 提交表单 | `ElMessage.success('保存成功')` | `ElMessage.error(错误信息)` |
| 取消 | 弹窗底部 | 取消 | 弹窗打开时 | 关闭弹窗 | — | — |

#### 4.2.4 弹窗定义

**新增/编辑工作类型弹窗**（`el-dialog`）：
- 标题：`editing ? '编辑工作类型' : '新增工作类型'`
- 表单字段：
  - 类型编码：`el-input`，编辑时 `disabled`
  - 类别：`el-input`，编辑时 `disabled`
  - 名称：`el-input`，必填
  - 分值：`el-input-number`（min=0），必填
  - 默认人天：`el-input-number`（min=0.5，step=0.5），必填
  - 验收方式：`el-select`，选项：抽检（sample）、全验（full）
- 底部按钮：取消、保存（`type="primary"`，`loading="saving"`，`:disabled="formInvalid"`）

#### 4.2.5 表格列定义

| 列 | 宽度 | 内容 |
|---|---|---|
| 名称 | 自适应 | `item.name` |
| 类型编码 | 100px | `item.code`，等宽字体 |
| 分值 | 80px | `item.fixedPoints` |
| 默认人天 | 80px | `item.defaultDays` |
| 验收方式 | 80px | `item.acceptMode === 'full' ? '全验' : '抽检'` |
| 状态 | 80px | `el-tag`：启用用 `type="success"`，停用用 `type="info"`；小圆点 + 文字 |
| 操作 | 100px | `el-dropdown`「更多」菜单 |

---

## 5 权限矩阵

### 5.1 OrgUnitsView.vue

| 区块/按钮 | 销售 | 工程师 | 组长 | 经理 | BOSS |
|---|---|---|---|---|---|
| 页面访问 | 显示 | 显示 | 显示 | 显示 | 显示 |
| 新建团队按钮 | 隐藏 | 隐藏 | 隐藏 | 隐藏 | 显示（有 user.manage） |
| 新建小组（更多菜单） | 隐藏 | 隐藏 | 隐藏 | 隐藏 | 显示（有 user.manage） |
| 操作列（更多菜单） | 隐藏 | 隐藏 | 隐藏 | 隐藏 | 显示（有 user.manage） |
| 表格数据 | 显示 | 显示 | 显示 | 显示 | 显示 |

> 说明：`canManage = hasPermission('user.manage')`。具体哪些角色有 `user.manage` 权限由后端权限配置决定，前端只按 `hasPermission` 结果隐藏/显示。

### 5.2 WorkTypesView.vue

| 区块/按钮 | 销售 | 工程师 | 组长 | 经理 | BOSS |
|---|---|---|---|---|---|
| 页面访问 | 显示 | 显示 | 显示 | 显示 | 显示 |
| 新增工作类型按钮 | 隐藏 | 隐藏 | 隐藏 | 隐藏 | 显示（有 config.admin） |
| 表格数据 | 隐藏（显示无权限提示） | 隐藏（显示无权限提示） | 隐藏（显示无权限提示） | 隐藏（显示无权限提示） | 显示（有 config.admin） |
| 操作列（更多菜单） | 隐藏 | 隐藏 | 隐藏 | 隐藏 | 显示（有 config.admin） |

> 说明：`canManage = hasPermission('config.admin')`。无权限时整个表格区域替换为「无权限配置工作类型（403）」提示。

---

## 6 业务规则与边界情况

### 6.1 OrgUnitsView.vue

1. **层级展示**：团队（type=team）排在前面，按名称中文排序；小组（type=group）跟在所属团队后面，缩进显示；没有父团队的小组（parentId 为 null）排在最后，按名称中文排序。
2. **创建小组**：必须选择所属团队；`parent_id` 传数字。
3. **编辑（改名）**：只允许改名称，不允许改类型和所属团队。
4. **分配成员**：只显示启用（status=active）用户；用户列表分页拉取（每页 100 条，循环拉完）。
5. **成员显示**：成员按 `orgUnitId` 分组；显示格式为「N 人：姓名1、姓名2」。
6. **错误处理**：`listOrgUnits` 失败时显示错误 alert，不显示表格；`listUsers` 失败时显示警告 alert，表格仍显示但成员列显示「暂无成员」。
7. **提交中**：`submitting` 为 true 时，保存/确定分配按钮显示 loading，禁止重复提交。
8. **弹窗关闭**：关闭弹窗不重置 `error`（页面级错误保留）。

### 6.2 WorkTypesView.vue

1. **类别分组**：按 `category` 字段分组，类别按字母排序；类别显示中文标签（A 类、B 类、C 类、D 类、W4 类），未知类别显示原始值。
2. **系统类型**：`isSystem === true` 时，不显示「编辑」「删除」，只显示「启用/停用」。
3. **删除**：必须调用 `confirmDanger` 二次确认；确认后才调用 `deleteWorkType`。
4. **表单校验**：
   - 名称必填
   - 分值 ≥ 0
   - 默认人天 ≥ 0.5 且为 0.5 的整数倍
   - 新建时编码和类别必填
5. **编码处理**：新建时 `code` 和 `category` 会 `trim().toUpperCase()`。
6. **启用/停用**：调用 `updateWorkType(id, { isActive: !item.isActive })`，走 `/active` 端点。
7. **错误处理**：加载失败显示错误 alert 带重试按钮；提交失败用 `ElMessage.error` 显示错误信息。
8. **提交中**：`saving` 为 true 时，保存按钮显示 loading，禁止重复提交。

---

## 7 必须新增或更新的测试用例清单

### 7.1 OrgUnitsView.spec.ts

**测试环境变更**：
- mount 时 `global.plugins` 加 `ElementPlus`（`import ElementPlus from 'element-plus'`）。
- 移除 `TeleportStub`，改用 `attachTo: document.body` 并从 `document.body` 查元素（或保留 TeleportStub，但需确认 el-dialog/el-dropdown 在 jsdom 中正常渲染）。
- `buttonByText` 辅助函数需要适配 Element Plus 按钮（`el-button` 渲染为 `<button>`，文本可能包含空格）。

**保留的用例**（用例名不变，断言意图不变）：

| 用例名 | 前置 | 触发方式 | 断言 |
|---|---|---|---|
| 渲染团队与小组树并显示成员 | mock listOrgUnits 返回 1 团队 + 1 小组；mock listUsers 返回 1 用户 | mount + flushPromises | 页面包含「平台组」「前端组」「张三」；存在子行（缩进行） |
| 创建团队调用 POST 且体字段正确 | mock listOrgUnits 返回数据 | 点击「新建团队」→ 在 el-dialog 的 el-input 输入「算法组」→ 点击「保存」 | `createOrgUnit` 被调用，参数为 `{ type: 'team', name: '算法组' }` |
| 创建小组带 parent_id | mock listOrgUnits 返回数据 | 点击「更多」→「新建小组」→ 输入名称 → 选择所属团队 → 点击「保存」 | `createOrgUnit` 被调用，参数为 `{ type: 'group', name: '后端组', parent_id: 1 }` |
| 分配成员调用 assign-user | mock listOrgUnits 返回数据；mock listUsers 返回 1 用户 | 点击行内「更多」→「分配成员」→ 选择用户 → 点击「确定分配」 | `assignUserToOrgUnit` 被调用，参数为 `(1, 10)` |
| 后端报错时显示 message | mock createOrgUnit reject ApiError | 打开新建弹窗 → 输入 → 保存 | 页面显示「名称已存在」 |

**新增用例**：

| 用例名 | 前置 | 触发方式 | 断言 |
|---|---|---|---|
| 无 user.manage 权限时隐藏新建按钮和操作列 | setupStore 权限不含 user.manage | mount + flushPromises | 页面不包含「新建团队」按钮；不包含「更多」操作列 |
| 加载中显示骨架屏 | mock listOrgUnits 返回 pending Promise | mount（不 flush） | 存在 el-skeleton |
| 空列表显示空状态 | mock listOrgUnits 返回空 items | mount + flushPromises | 页面包含「暂无组织单元」 |
| 用户列表加载失败显示警告但表格正常 | mock listUsers reject | mount + flushPromises | 页面包含警告信息；表格仍显示组织单元 |

### 7.2 WorkTypesView.spec.ts

**测试环境变更**：
- mount 时 `global.plugins` 加 `ElementPlus`。
- 移除 `TeleportStub`，改用 `attachTo: document.body`。
- `buttonByText` 辅助函数适配 Element Plus 按钮。
- 表格行选择器从 `tbody tr` 改为 `.el-table__body-wrapper tbody tr` 或 `.el-table__row`。

**保留的用例**（用例名不变，断言意图不变）：

| 用例名 | 前置 | 触发方式 | 断言 |
|---|---|---|---|
| 按类别分组渲染 19 项 | mock listWorkTypes 返回 ITEMS | mount + flushPromises | 表格行数为 19；页面包含「A 类」「B 类」「C 类」「D 类」「W4 类」 |
| 默认类型无编辑/删除，自定义类型有 | mock listWorkTypes 返回 ITEMS | mount + flushPromises | 系统类型行不包含「编辑」「删除」；自定义类型行包含「编辑」「删除」 |
| 停用默认类型调用 updateWorkType，删除自定义类型二次确认 | mock listWorkTypes 返回 ITEMS；mock confirmDanger 返回 true | 点击系统类型行「更多」→「停用」；点击自定义类型行「更多」→「删除」 | `updateWorkType` 被调用，参数为 `(1, { isActive: false })`；`confirmDanger` 被调用；`deleteWorkType` 被调用，参数为 `(100)` |
| 新增工作类型提交参数正确 | mock listWorkTypes 返回 ITEMS | 点击「新增工作类型」→ 填写表单 → 提交 | `createWorkType` 被调用，参数为 `{ code: 'CUSTOM_2', category: 'A', name: '新增类型', fixedPoints: 9, defaultDays: 1.5, acceptMode: 'sample' }` |
| ApiError 显示错误状态 | mock listWorkTypes reject ApiError | mount + flushPromises | 页面包含「无权访问工作类型」 |
| 无 config.admin 显示无权限 | mountView([]) | mount + flushPromises | 页面包含「无权限配置工作类型」 |

**新增用例**：

| 用例名 | 前置 | 触发方式 | 断言 |
|---|---|---|---|
| 加载中显示骨架屏 | mock listWorkTypes 返回 pending Promise | mount（不 flush） | 存在 el-skeleton |
| 空列表显示空状态 | mock listWorkTypes 返回空数组 | mount + flushPromises | 页面包含「暂无工作类型」 |
| 删除取消时不调用 deleteWorkType | mock confirmDanger 返回 false | 点击「更多」→「删除」 | `deleteWorkType` 未被调用 |
| 保存成功后显示成功提示 | mock createWorkType resolve | 打开弹窗 → 填写 → 保存 | 页面出现成功提示（ElMessage） |

---

## 8 明确不准动的地方

1. **API 层**：`apps/web/src/api/org-units.ts`、`apps/web/src/api/work-types.ts`、`apps/web/src/api/users.ts`、`apps/web/src/api/client.ts` 一律不改。
2. **确认工具**：`apps/web/src/utils/confirm.ts` 不改。
3. **权限 composable**：`apps/web/src/composables/usePermission.ts` 不改。
4. **stores**：`apps/web/src/stores/session.ts` 不改。
5. **路由和布局**：`apps/web/src/router/**`、`apps/web/src/layout/**` 不改。
6. **手写组件**：`apps/web/src/components/base/**`、`apps/web/src/components/form/**` 不删不改（别的页面还在用）。
7. **样式令牌**：`apps/web/src/styles/tokens.css` 不改。
8. **main.ts**：不改（Element Plus 已全量注册）。
9. **其他设置页**：不改。
10. **后端**：`apps/api/**`、`packages/shared/**` 不改。

---

## 9 DoD（每条可直接对照代码或命令判定）

1. **组件迁移**：`OrgUnitsView.vue` 和 `WorkTypesView.vue` 中不再 import 任何 `components/base/**` 或 `components/form/**` 的组件；grep 这两个文件确认无 `BaseButton`、`BaseModal`、`BaseEmpty`、`BaseLoading`、`BaseError`、`BaseTag`、`FormInput` 等 import。
2. **Element Plus 使用**：两个 `.vue` 文件中使用了 `el-table`、`el-dialog`、`el-form`、`el-button`、`el-dropdown`、`el-select`、`el-input`、`el-tag`、`el-empty`、`el-skeleton`、`el-alert` 等 Element Plus 组件；`ElMessage` 从 `'element-plus'` 导入。
3. **按钮规则**：每个区域只有一个 `type="primary"` 主按钮；行内次要操作在 `el-dropdown`「更多」菜单中；删除操作用 `type="danger"` 或 danger 文字并调用 `confirmDanger`。
4. **权限隐藏**：无权限按钮用 `v-if` 隐藏，不显示灰色禁用按钮；`WorkTypesView.vue` 无 `config.admin` 时显示「无权限配置工作类型（403）」。
5. **接口不变**：`git diff` 确认 `apps/web/src/api/**` 无改动；页面中无直接 `fetch` 调用。
6. **测试通过**：`pnpm test`（或对应测试命令）在 `OrgUnitsView.spec.ts` 和 `WorkTypesView.spec.ts` 上全部通过，无 skip/only/todo。
7. **测试用例保留**：两个 spec 文件中原有用例名全部保留，断言意图不变；新增用例覆盖四态和权限隐藏。
8. **无硬编码色值**：两个 `.vue` 文件的 `<style>` 中不出现 `#` 开头的十六进制色值或 `rgb(` 硬编码；颜色只用 CSS 变量（`var(--xxx)`）。
9. **中文显示**：页面上的类型、状态、验收方式等一律显示中文（团队/小组、启用/停用、全验/抽检），不显示英文枚举码。
10. **视觉验收**：总管在浏览器中用 5 个角色（张三 demo_boss、许国栋 hw_manager、林建华 hw_leader1、郑雅琴 hw_eng5、何晓琳 hw_sales）截图确认页面观感符合 Plane 风格（中性灰底、白卡片、细边框、圆角、无阴影、indigo 主色）。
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
### apps/web/src/views/settings/OrgUnitsView.spec.ts
```
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { nextTick } from 'vue';
import ElementPlus from 'element-plus';

const mocks = vi.hoisted(() => ({
  listOrgUnits: vi.fn(),
  createOrgUnit: vi.fn(),
  updateOrgUnit: vi.fn(),
  assignUserToOrgUnit: vi.fn(),
  listUsers: vi.fn(),
}));

vi.mock('../../api/org-units', () => ({
  listOrgUnits: mocks.listOrgUnits,
  createOrgUnit: mocks.createOrgUnit,
  updateOrgUnit: mocks.updateOrgUnit,
  assignUserToOrgUnit: mocks.assignUserToOrgUnit,
}));

vi.mock('../../api/users', () => ({
  listUsers: mocks.listUsers,
}));

import OrgUnitsView from './OrgUnitsView.vue';
import { useSessionStore } from '../../stores/session';
import { ApiError } from '../../api/client';
import type { OrgUnit } from '../../api/org-units';
import type { User } from '../../api/users';

const mockedListOrgUnits = vi.mocked(mocks.listOrgUnits);
const mockedCreateOrgUnit = vi.mocked(mocks.createOrgUnit);
const mockedUpdateOrgUnit = vi.mocked(mocks.updateOrgUnit);
const mockedAssignUserToOrgUnit = vi.mocked(mocks.assignUserToOrgUnit);
const mockedListUsers = vi.mocked(mocks.listUsers);

const mounted: Array<{ unmount: () => void }> = [];

function org(overrides: Partial<OrgUnit> = {}): OrgUnit {
  return {
    id: 1,
    type: 'team',
    name: '平台组',
    parentId: null,
    leaderUserId: null,
    leaderName: null,
    ...overrides,
  };
}

function user(overrides: Partial<User> = {}): User {
  return {
    id: 10,
    username: 'zhangsan',
    displayName: '张三',
    email: 'zhangsan@example.com',
    phone: null,
    status: 'active',
    primaryRoleId: 1,
    primaryRoleCode: 'engineer',
    kpiRoleId: 2,
    kpiRoleCode: 'engineer',
    orgUnitId: 2,
    orgUnitName: '前端组',
    wecomUserid: null,
    mustChangePassword: false,
    createdAt: '2026-12-14T10:00:00Z',
    ...overrides,
  };
}

function setupStore(permissions: string[]) {
  const pinia = createPinia();
  setActivePinia(pinia);
  const store = useSessionStore();
  store.$patch({
    user: {
      id: 1,
      username: 'alice',
      displayName: '爱丽丝',
      mustChangePassword: false,
    },
    roles: ['boss'],
    permissions,
  });
  return pinia;
}

function mountView(pinia: ReturnType<typeof createPinia>) {
  const wrapper = mount(OrgUnitsView, {
    attachTo: document.body,
    global: {
      plugins: [pinia, ElementPlus],
    },
  });
  mounted.push(wrapper);
  return wrapper;
}

function bodyText(): string {
  return document.body.textContent ?? '';
}

function buttonsByText(text: string): HTMLButtonElement[] {
  return Array.from(document.querySelectorAll<HTMLButtonElement>('button')).filter(
    (button) =>
      (button.textContent ?? '').replace(/\s+/g, '').includes(text.replace(/\s+/g, '')),
  );
}

async function clickButtonText(text: string, index = 0): Promise<void> {
  const button = buttonsByText(text)[index];
  if (!button) throw new Error(`未找到按钮 ${text}`);
  button.click();
  await nextTick();
}

async function clickDropdownItem(text: string): Promise<void> {
  const items = Array.from(
    document.body.querySelectorAll<HTMLElement>('.el-dropdown-menu__item'),
  );
  const item = items.find((element) =>
    (element.textContent ?? '').includes(text),
  );
  if (!item) throw new Error(`未找到下拉菜单项 ${text}`);
  item.click();
  await nextTick();
  await flushPromises();
}

async function setNativeValue(selector: string, value: string): Promise<void> {
  const input = document.body.querySelector<HTMLInputElement>(selector);
  if (!input) throw new Error(`未找到输入框 ${selector}`);
  const valueSetter = Object.getOwnPropertyDescriptor(
    HTMLInputElement.prototype,
    'value',
  )?.set;
  valueSetter?.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
  await nextTick();
  await flushPromises();
}

async function chooseSelectOption(
  triggerSelector: string,
  optionText: string,
): Promise<void> {
  const trigger = document.body.querySelector<HTMLElement>(triggerSelector);
  if (!trigger) throw new Error(`未找到选择触发器 ${triggerSelector}`);
  trigger.click();
  await nextTick();
  await flushPromises();

  const options = Array.from(
    document.body.querySelectorAll<HTMLElement>('.el-select-dropdown__item'),
  );
  const option = options.find((element) =>
    (element.textContent ?? '').includes(optionText),
  );
  if (!option) throw new Error(`未找到下拉选项 ${optionText}`);
  option.click();
  await nextTick();
  await flushPromises();
}

function tableRows(): HTMLElement[] {
  return Array.from(
    document.body.querySelectorAll<HTMLElement>('.el-table__row'),
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedListOrgUnits.mockResolvedValue({
    items: [
      org({ id: 1, type: 'team', name: '平台组' }),
      org({ id: 2, type: 'group', name: '前端组', parentId: 1 }),
    ],
  });
  mockedListUsers.mockResolvedValue({
    items: [user()],
    page: 1,
    pageSize: 100,
    total: 1,
  });
  mockedCreateOrgUnit.mockResolvedValue(
    org({ id: 1, type: 'team', name: '平台组' }),
  );
  mockedUpdateOrgUnit.mockResolvedValue(
    org({ id: 1, type: 'team', name: '平台组' }),
  );
  mockedAssignUserToOrgUnit.mockResolvedValue(undefined);
});

afterEach(() => {
  mounted.splice(0).forEach((wrapper) => wrapper.unmount());
  document.body.replaceChildren();
  vi.clearAllMocks();
});

describe('org units view', () => {
  it('渲染团队与小组树并显示成员', async () => {
    mountView(setupStore(['settings.view', 'user.manage']));
    await flushPromises();

    expect(bodyText()).toContain('平台组');
    expect(bodyText()).toContain('前端组');
    expect(bodyText()).toContain('张三');
    expect(document.querySelector('.org-row--child')).not.toBeNull();
  });

  it('创建团队调用 POST 且体字段正确', async () => {
    mountView(setupStore(['settings.view', 'user.manage']));
    await flushPromises();

    await clickButtonText('新建团队');
    await setNativeValue('.org-name-input input', '算法组');
    await clickButtonText('保存');
    await flushPromises();

    expect(mockedCreateOrgUnit).toHaveBeenCalledWith({
      type: 'team',
      name: '算法组',
    });
  });

  it('创建小组带 parent_id', async () => {
    mountView(setupStore(['settings.view', 'user.manage']));
    await flushPromises();

    await clickButtonText('更多', 0);
    await flushPromises();
    await clickDropdownItem('新建小组');

    await setNativeValue('.org-name-input input', '后端组');
    await chooseSelectOption('.org-parent-select', '平台组');
    await clickButtonText('保存');
    await flushPromises();

    expect(mockedCreateOrgUnit).toHaveBeenCalledWith({
      type: 'group',
      name: '后端组',
      parent_id: 1,
    });
  });

  it('分配成员调用 assign-user', async () => {
    mountView(setupStore(['settings.view', 'user.manage']));
    await flushPromises();

    const teamRow = tableRows().find((row) =>
      (row.textContent ?? '').includes('平台组'),
    );
    const moreButton = teamRow?.querySelector<HTMLButtonElement>('button');
    moreButton?.click();
    await nextTick();
    await flushPromises();

    await clickDropdownItem('分配成员');
    await chooseSelectOption('.org-user-select', '张三');
    await clickButtonText('确定分配');
    await flushPromises();

    expect(mockedAssignUserToOrgUnit).toHaveBeenCalledWith(1, 10);
  });

  it('后端报错时显示 message', async () => {
    mockedCreateOrgUnit.mockRejectedValue(
      new ApiError({
        code: 'CONFLICT_DUPLICATE',
        message: '名称已存在',
        status: 409,
      }),
    );

    mountView(setupStore(['settings.view', 'user.manage']));
    await flushPromises();

    await clickButtonText('新建团队');
    await setNativeValue('.org-name-input input', '重复组');
    await clickButtonText('保存');
    await flushPromises();

    expect(bodyText()).toContain('名称已存在');
  });

  it('无 user.manage 权限时隐藏新建按钮和操作列', async () => {
    mountView(setupStore(['settings.view']));
    await flushPromises();

    expect(bodyText()).not.toContain('新建团队');
    expect(bodyText()).not.toContain('更多');
    expect(document.querySelector('.el-table__row .el-dropdown')).toBeNull();
  });

  it('加载中显示骨架屏', async () => {
    mockedListOrgUnits.mockReturnValue(new Promise(() => {}));

    mountView(setupStore(['settings.view', 'user.manage']));

    expect(document.querySelector('.el-skeleton')).not.toBeNull();
  });

  it('空列表显示空状态', async () => {
    mockedListOrgUnits.mockResolvedValue({ items: [] });

    mountView(setupStore(['settings.view', 'user.manage']));
    await flushPromises();

    expect(bodyText()).toContain('暂无组织单元');
  });

  it('用户列表加载失败显示警告但表格正常', async () => {
    mockedListUsers.mockRejectedValue(new Error('用户服务不可用'));

    mountView(setupStore(['settings.view', 'user.manage']));
    await flushPromises();

    expect(bodyText()).toContain('用户服务不可用');
    expect(bodyText()).toContain('平台组');
  });
});

```

### apps/web/src/views/settings/OrgUnitsView.vue
```
<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { ApiError } from '../../api/client';
import {
  assignUserToOrgUnit,
  createOrgUnit,
  listOrgUnits,
  updateOrgUnit,
  type CreateOrgUnitInput,
  type OrgUnit,
} from '../../api/org-units';
import { listUsers, type User } from '../../api/users';
import { usePermission } from '../../composables/usePermission';

const { hasPermission } = usePermission();
const canManage = computed(() => hasPermission('user.manage'));

const orgUnits = ref<OrgUnit[]>([]);
const activeUsers = ref<User[]>([]);
const loading = ref(true);
const error = ref('');
const activeUsersError = ref('');
const submitting = ref(false);

const showOrgForm = ref(false);
const formMode = ref<'create' | 'edit'>('create');
const editingUnit = ref<OrgUnit | null>(null);
const form = reactive({
  name: '',
  type: 'team' as 'team' | 'group',
  parentId: '',
});

const showAssign = ref(false);
const assignTarget = ref<OrgUnit | null>(null);
const selectedUserId = ref('');

interface OrgUnitRow extends OrgUnit {
  depth: number;
}

type DropdownCommand = string | number | object;

function messageOf(cause: unknown, fallback: string): string {
  if (cause instanceof ApiError) {
    return cause.message || fallback;
  }
  if (cause instanceof Error) {
    return cause.message;
  }
  return fallback;
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    const response = await listOrgUnits();
    orgUnits.value = response.items;
  } catch (cause) {
    error.value = messageOf(cause, '加载组织单元失败，请稍后重试');
  } finally {
    loading.value = false;
  }
}

async function loadActiveUsers(): Promise<void> {
  activeUsersError.value = '';
  try {
    const first = await listUsers({ page: 1, pageSize: 100, status: 'active' });
    const all = [...first.items];
    const totalPages = Math.ceil(first.total / first.pageSize);
    for (let page = 2; page <= totalPages; page += 1) {
      const response = await listUsers({ page, pageSize: 100, status: 'active' });
      all.push(...response.items);
    }
    activeUsers.value = all;
  } catch (cause) {
    activeUsersError.value = messageOf(cause, '加载用户失败，请稍后重试');
  }
}

const teamOptions = computed(() =>
  orgUnits.value
    .filter((unit) => unit.type === 'team')
    .sort((a, b) => a.name.localeCompare(b.name, 'zh-CN')),
);

const rows = computed<OrgUnitRow[]>(() => {
  const teams = orgUnits.value
    .filter((unit) => unit.type === 'team')
    .sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'));

  const groupsByParent = new Map<number, OrgUnit[]>();
  const orphanGroups: OrgUnit[] = [];

  for (const unit of orgUnits.value) {
    if (unit.type !== 'group') continue;
    if (unit.parentId == null) {
      orphanGroups.push(unit);
      continue;
    }
    const siblings = groupsByParent.get(unit.parentId) ?? [];
    siblings.push(unit);
    groupsByParent.set(unit.parentId, siblings);
  }

  const result: OrgUnitRow[] = [];

  for (const team of teams) {
    result.push({ ...team, depth: 0 });
    const children = (groupsByParent.get(team.id) ?? []).sort((a, b) =>
      a.name.localeCompare(b.name, 'zh-CN'),
    );
    for (const child of children) {
      result.push({ ...child, depth: 1 });
    }
  }

  orphanGroups.sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'));
  for (const group of orphanGroups) {
    result.push({ ...group, depth: 0 });
  }

  return result;
});

const membersByOrg = computed(() => {
  const map = new Map<number, User[]>();
  for (const user of activeUsers.value) {
    if (user.orgUnitId == null) continue;
    const existing = map.get(user.orgUnitId) ?? [];
    existing.push(user);
    map.set(user.orgUnitId, existing);
  }
  return map;
});

function memberCount(unitId: number): number {
  return membersByOrg.value.get(unitId)?.length ?? 0;
}

function memberNames(unitId: number): string {
  return (membersByOrg.value.get(unitId) ?? [])
    .map((member) => member.displayName)
    .join('、');
}

function userLabel(user: User): string {
  return `${user.displayName}（${user.username}）${
    user.orgUnitName ? `，当前：${user.orgUnitName}` : ''
  }`;
}

function openCreateTeam(): void {
  formMode.value = 'create';
  editingUnit.value = null;
  form.name = '';
  form.type = 'team';
  form.parentId = '';
  showOrgForm.value = true;
}

function openCreateGroup(): void {
  formMode.value = 'create';
  editingUnit.value = null;
  form.name = '';
  form.type = 'group';
  form.parentId = '';
  showOrgForm.value = true;
}

function openRename(unit: OrgUnit): void {
  formMode.value = 'edit';
  editingUnit.value = unit;
  form.name = unit.name;
  form.type = unit.type;
  form.parentId = unit.parentId ? String(unit.parentId) : '';
  showOrgForm.value = true;
}

const formValid = computed(() => {
  if (!form.name.trim()) return false;
  if (formMode.value === 'create' && form.type === 'group' && !form.parentId) {
    return false;
  }
  return true;
});

const formTitle = computed(() => {
  if (formMode.value === 'create') {
    return form.type === 'team' ? '新建团队' : '新建小组';
  }
  return '修改组织单元';
});

async function submitForm(): Promise<void> {
  if (!formValid.value || submitting.value) return;
  submitting.value = true;
  try {
    if (formMode.value === 'create') {
      const payload: CreateOrgUnitInput = {
        type: form.type,
        name: form.name.trim(),
      };
      if (form.type === 'group') {
        payload.parent_id = Number(form.parentId);
      }
      await createOrgUnit(payload);
    } else if (editingUnit.value) {
      await updateOrgUnit(editingUnit.value.id, { name: form.name.trim() });
    }
    showOrgForm.value = false;
    ElMessage.success('保存成功');
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause, '保存组织单元失败，请稍后重试'));
  } finally {
    submitting.value = false;
  }
}

function openAssign(unit: OrgUnit): void {
  assignTarget.value = unit;
  const firstUser = activeUsers.value[0];
  selectedUserId.value = firstUser ? String(firstUser.id) : '';
  showAssign.value = true;
}

const assignValid = computed(
  () => Boolean(assignTarget.value && selectedUserId.value),
);

async function submitAssign(): Promise<void> {
  if (!assignValid.value || !assignTarget.value || submitting.value) return;
  submitting.value = true;
  try {
    await assignUserToOrgUnit(
      assignTarget.value.id,
      Number(selectedUserId.value),
    );
    showAssign.value = false;
    ElMessage.success('分配成功');
    await loadActiveUsers();
  } catch (cause) {
    ElMessage.error(messageOf(cause, '分配成员失败，请稍后重试'));
  } finally {
    submitting.value = false;
  }
}

function handleHeaderCommand(command: DropdownCommand): void {
  if (command === 'create-group') {
    openCreateGroup();
  }
}

function handleRowCommand(command: DropdownCommand, row: OrgUnitRow): void {
  if (command === 'assign') {
    openAssign(row);
  } else if (command === 'rename') {
    openRename(row);
  }
}

function rowClassName({ row }: { row: OrgUnitRow }): string {
  return row.depth > 0 ? 'org-row--child' : 'org-row--root';
}

onMounted(() => {
  void load();
  void loadActiveUsers();
});
</script>

<template>
  <section class="org-view">
    <header class="org-head">
      <div>
        <h1>组织管理</h1>
        <p class="org-subtitle">创建团队/小组并分配成员</p>
      </div>
      <div class="org-head-actions">
        <el-button
          v-if="canManage"
          type="primary"
          size="small"
          @click="openCreateTeam"
        >
          新建团队
        </el-button>
        <el-dropdown
          v-if="canManage"
          trigger="click"
          @command="handleHeaderCommand"
        >
          <el-button size="small">更多</el-button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item command="create-group">
                新建小组
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>
    </header>

    <el-alert
      v-if="error"
      type="error"
      :title="error"
      :closable="false"
      show-icon
    />
    <el-alert
      v-if="activeUsersError"
      type="warning"
      :title="activeUsersError"
      :closable="false"
      show-icon
    />

    <el-skeleton v-if="loading" :rows="5" animated />
    <el-empty
      v-else-if="rows.length === 0 && !error"
      description="暂无组织单元"
    />
    <el-table
      v-else-if="!error"
      :data="rows"
      row-key="id"
      :row-class-name="rowClassName"
      class="org-table"
    >
      <el-table-column label="组织单元" min-width="200">
        <template #default="{ row }">
          <span
            :class="row.depth > 0 ? 'org-child-name' : 'org-root-name'"
            :style="{ paddingLeft: `${row.depth * 18}px` }"
          >
            {{ row.name }}
          </span>
        </template>
      </el-table-column>
      <el-table-column label="类型" width="80">
        <template #default="{ row }">
          <el-tag
            size="small"
            effect="plain"
            :type="row.type === 'team' ? 'primary' : 'info'"
          >
            {{ row.type === 'team' ? '团队' : '小组' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="成员" min-width="260">
        <template #default="{ row }">
          <span v-if="memberCount(row.id) > 0">
            {{ memberCount(row.id) }} 人：{{ memberNames(row.id) }}
          </span>
          <span v-else class="org-muted">暂无成员</span>
        </template>
      </el-table-column>
      <el-table-column v-if="canManage" label="操作" width="130">
        <template #default="{ row }">
          <el-dropdown
            trigger="click"
            @command="handleRowCommand($event, row as OrgUnitRow)"
          >
            <el-button text size="small" type="primary">更多</el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="assign">分配成员</el-dropdown-item>
                <el-dropdown-item command="rename">改名</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </template>
      </el-table-column>
    </el-table>

    <el-dialog
      v-model="showOrgForm"
      :title="formTitle"
      width="420px"
      destroy-on-close
    >
      <el-form label-position="top">
        <el-form-item label="名称" required>
          <el-input
            v-model="form.name"
            class="org-name-input"
            placeholder="请输入名称"
          />
        </el-form-item>
        <el-form-item
          v-if="formMode === 'create' && form.type === 'group'"
          label="所属团队"
          required
        >
          <el-select
            v-model="form.parentId"
            class="org-parent-select"
            placeholder="请选择团队"
          >
            <el-option
              v-for="team in teamOptions"
              :key="team.id"
              :label="team.name"
              :value="String(team.id)"
            />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showOrgForm = false">取消</el-button>
        <el-button
          type="primary"
          :disabled="!formValid || submitting"
          :loading="submitting"
          @click="submitForm"
        >
          保存
        </el-button>
      </template>
    </el-dialog>

    <el-dialog
      v-model="showAssign"
      title="分配成员"
      width="480px"
      destroy-on-close
    >
      <p class="assign-hint">
        将启用用户归入「{{ assignTarget?.name ?? '' }}」。
      </p>
      <el-form label-position="top">
        <el-form-item label="选择用户">
          <el-select
            v-model="selectedUserId"
            class="org-user-select"
            placeholder="请选择用户"
            :disabled="activeUsers.length === 0"
          >
            <el-option
              v-for="user in activeUsers"
              :key="user.id"
              :label="userLabel(user)"
              :value="String(user.id)"
            />
          </el-select>
        </el-form-item>
      </el-form>
      <p v-if="activeUsers.length === 0" class="field-hint">
        暂无可分配的启用用户
      </p>
      <template #footer>
        <el-button @click="showAssign = false">取消</el-button>
        <el-button
          type="primary"
          :disabled="!assignValid || submitting"
          :loading="submitting"
          @click="submitAssign"
        >
          确定分配
        </el-button>
      </template>
    </el-dialog>
  </section>
</template>

<style scoped>
.org-view {
  display: flex;
  flex-direction: column;
  gap: 12px;
  --el-color-primary: var(--accent);
}

.org-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px;
}

.org-head h1 {
  font-size: 20px;
  font-weight: 600;
}

.org-subtitle {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--muted);
}

.org-head-actions {
  display: flex;
  align-items: center;
  gap: 6px;
}

.org-table {
  width: 100%;
}

.org-child-name {
  color: var(--muted);
}

.org-root-name {
  font-weight: 600;
}

.org-muted {
  color: var(--muted);
}

.org-parent-select,
.org-user-select {
  width: 100%;
}

.assign-hint {
  margin-top: 0;
  font-size: 11px;
  color: var(--muted);
}

.field-hint {
  margin-top: 0;
  font-size: 10px;
  color: var(--muted);
}

.org-view :deep(.el-table th.el-table__cell) {
  background: var(--surface-2);
  color: var(--muted);
  font-size: 10.5px;
}

.org-view :deep(.el-table td.el-table__cell) {
  color: var(--fg-2);
}
</style>

```

### apps/web/src/views/settings/WorkTypesView.spec.ts
```
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { nextTick } from 'vue';
import ElementPlus from 'element-plus';

vi.mock('../../utils/confirm', () => ({
  confirmDanger: vi.fn(),
}));
vi.mock('../../api/work-types', () => ({
  listWorkTypes: vi.fn(),
  createWorkType: vi.fn(),
  updateWorkType: vi.fn(),
  deleteWorkType: vi.fn(),
}));

import WorkTypesView from './WorkTypesView.vue';
import {
  createWorkType,
  deleteWorkType,
  listWorkTypes,
  updateWorkType,
} from '../../api/work-types';
import { confirmDanger } from '../../utils/confirm';
import type { WorkType } from '../../api/work-types';
import { ApiError } from '../../api/client';
import { useSessionStore } from '../../stores/session';

const mockedList = vi.mocked(listWorkTypes);
const mockedCreate = vi.mocked(createWorkType);
const mockedUpdate = vi.mocked(updateWorkType);
const mockedDelete = vi.mocked(deleteWorkType);
const mockedConfirm = vi.mocked(confirmDanger);

const mounted: Array<{ unmount: () => void }> = [];

function workType(overrides: Partial<WorkType>): WorkType {
  return {
    id: 1,
    code: 'A_DEV',
    name: '开发任务',
    category: 'A',
    fixedPoints: 10,
    defaultDays: 1,
    acceptMode: 'full',
    dodTemplate: [],
    isSystem: true,
    isActive: true,
    ...overrides,
  };
}

const ITEMS: WorkType[] = [
  ...Array.from({ length: 7 }, (_, index) =>
    workType({
      id: index + 1,
      code: `A_${index + 1}`,
      name: `A 类型 ${index + 1}`,
      category: 'A',
    }),
  ),
  ...Array.from({ length: 5 }, (_, index) =>
    workType({
      id: 10 + index,
      code: `B_${index + 1}`,
      name: `B 类型 ${index + 1}`,
      category: 'B',
      fixedPoints: 5,
    }),
  ),
  ...Array.from({ length: 4 }, (_, index) =>
    workType({
      id: 20 + index,
      code: `C_${index + 1}`,
      name: `C 类型 ${index + 1}`,
      category: 'C',
      fixedPoints: 8,
    }),
  ),
  workType({ id: 30, code: 'D_1', name: 'D 类型 1', category: 'D' }),
  workType({ id: 31, code: 'W4_1', name: 'W4 类型 1', category: 'W4' }),
  workType({
    id: 100,
    code: 'CUSTOM_1',
    name: '自定义类型',
    category: 'A',
    isSystem: false,
  }),
];

function mountView(permissions: string[] = ['config.admin']) {
  const pinia = createPinia();
  setActivePinia(pinia);
  useSessionStore().$patch({ permissions });
  const wrapper = mount(WorkTypesView, {
    attachTo: document.body,
    global: { plugins: [pinia, ElementPlus] },
  });
  mounted.push(wrapper);
  return wrapper;
}

function bodyText(): string {
  return document.body.textContent ?? '';
}

function tableRows(): HTMLElement[] {
  return Array.from(
    document.body.querySelectorAll<HTMLElement>('.el-table__row'),
  );
}

function rowByText(text: string): HTMLElement | undefined {
  return tableRows().find((row) => (row.textContent ?? '').includes(text));
}

async function clickButtonText(text: string): Promise<void> {
  const button = Array.from(
    document.querySelectorAll<HTMLButtonElement>('button'),
  ).find((element) =>
    (element.textContent ?? '').replace(/\s+/g, '').includes(text.replace(/\s+/g, '')),
  );
  if (!button) throw new Error(`未找到按钮 ${text}`);
  button.click();
  await nextTick();
}

async function clickRowMore(row: HTMLElement): Promise<void> {
  // 关闭之前可能打开的下拉菜单，避免菜单项残留
  document.body.click();
  await nextTick();
  await flushPromises();

  const button = row.querySelector<HTMLButtonElement>('button');
  if (!button) throw new Error('行内未找到更多按钮');
  button.click();
  await nextTick();
  await flushPromises();
}

function visibleDropdownItems(): HTMLElement[] {
  return Array.from(
    document.body.querySelectorAll<HTMLElement>('.el-dropdown-menu__item'),
  ).filter((item) => {
    const popper = item.closest<HTMLElement>('.el-dropdown__popper');
    if (!popper) return false;
    const ariaHidden = popper.getAttribute('aria-hidden');
    const style = popper.getAttribute('style') ?? '';
    return ariaHidden !== 'true' && !style.includes('display: none');
  });
}

async function clickDropdownItem(text: string): Promise<void> {
  const items = visibleDropdownItems();
  const item = items.find((element) =>
    (element.textContent ?? '').includes(text),
  );
  if (!item) throw new Error(`未找到下拉菜单项 ${text}`);
  item.click();
  await nextTick();
  await flushPromises();
}

async function setNativeValue(selector: string, value: string): Promise<void> {
  const input = document.body.querySelector<HTMLInputElement>(selector);
  if (!input) throw new Error(`未找到输入框 ${selector}`);
  const valueSetter = Object.getOwnPropertyDescriptor(
    HTMLInputElement.prototype,
    'value',
  )?.set;
  valueSetter?.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
  await nextTick();
  await flushPromises();
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedConfirm.mockResolvedValue(true);
  mockedList.mockResolvedValue(ITEMS);
  mockedUpdate.mockResolvedValue(ITEMS[0]!);
  mockedDelete.mockResolvedValue(undefined);
  mockedCreate.mockResolvedValue(workType({ id: 101, isSystem: false }));
});

afterEach(() => {
  mounted.splice(0).forEach((wrapper) => wrapper.unmount());
  document.body.replaceChildren();
  vi.clearAllMocks();
});

describe('work types page', () => {
  it('按类别分组渲染 19 项', async () => {
    mountView();
    await flushPromises();

    expect(tableRows()).toHaveLength(ITEMS.length);
    expect(bodyText()).toContain('A 类');
    expect(bodyText()).toContain('B 类');
    expect(bodyText()).toContain('C 类');
    expect(bodyText()).toContain('D 类');
    expect(bodyText()).toContain('W4 类');
  });

  it('默认类型无编辑/删除，自定义类型有', async () => {
    mountView();
    await flushPromises();

    const systemRow = rowByText('A 类型 1');
    await clickRowMore(systemRow!);
    let menuItems = visibleDropdownItems().map(
      (element) => element.textContent ?? '',
    );
    expect(menuItems.some((text) => text.includes('编辑'))).toBe(false);
    expect(menuItems.some((text) => text.includes('删除'))).toBe(false);

    await clickRowMore(systemRow!);

    const customRow = rowByText('自定义类型');
    await clickRowMore(customRow!);
    menuItems = visibleDropdownItems().map(
      (element) => element.textContent ?? '',
    );
    expect(menuItems.some((text) => text.includes('编辑'))).toBe(true);
    expect(menuItems.some((text) => text.includes('删除'))).toBe(true);
  });

  it('停用默认类型调用 updateWorkType，删除自定义类型二次确认', async () => {
    mountView();
    await flushPromises();

    const systemRow = rowByText('A 类型 1');
    await clickRowMore(systemRow!);
    await clickDropdownItem('停用');
    expect(mockedUpdate).toHaveBeenCalledWith(1, { isActive: false });

    const customRow = rowByText('自定义类型');
    await clickRowMore(customRow!);
    await clickDropdownItem('删除');
    expect(mockedConfirm).toHaveBeenCalled();
    expect(mockedDelete).toHaveBeenCalledWith(100);
  });

  it('新增工作类型提交参数正确', async () => {
    mountView();
    await flushPromises();

    await clickButtonText('新增工作类型');
    await setNativeValue('.code-input input', 'custom_2');
    await setNativeValue('.category-input input', 'a');
    await setNativeValue('.name-input input', '新增类型');
    await setNativeValue('.points-input input', '9');
    await setNativeValue('.days-input input', '1.5');
    await clickButtonText('保存');
    await flushPromises();

    expect(mockedCreate).toHaveBeenCalledWith({
      code: 'CUSTOM_2',
      category: 'A',
      name: '新增类型',
      fixedPoints: 9,
      defaultDays: 1.5,
      acceptMode: 'sample',
    });
  });

  it('ApiError 显示错误状态', async () => {
    mockedList.mockRejectedValue(
      new ApiError({
        code: 'PERM_FORBIDDEN',
        message: '无权访问工作类型',
        status: 403,
      }),
    );
    mountView();
    await flushPromises();

    expect(bodyText()).toContain('无权访问工作类型');
  });

  it('无 config.admin 显示无权限', async () => {
    mountView([]);
    await flushPromises();

    expect(bodyText()).toContain('无权限配置工作类型');
  });

  it('加载中显示骨架屏', async () => {
    mockedList.mockReturnValue(new Promise(() => {}));

    mountView();

    expect(document.querySelector('.el-skeleton')).not.toBeNull();
  });

  it('空列表显示空状态', async () => {
    mockedList.mockResolvedValue([]);

    mountView();
    await flushPromises();

    expect(bodyText()).toContain('暂无工作类型');
  });

  it('删除取消时不调用 deleteWorkType', async () => {
    mockedConfirm.mockResolvedValue(false);

    mountView();
    await flushPromises();

    const customRow = rowByText('自定义类型');
    await clickRowMore(customRow!);
    await clickDropdownItem('删除');

    expect(mockedConfirm).toHaveBeenCalled();
    expect(mockedDelete).not.toHaveBeenCalled();
  });

  it('保存成功后显示成功提示', async () => {
    mountView();
    await flushPromises();

    await clickButtonText('新增工作类型');
    await setNativeValue('.code-input input', 'custom_2');
    await setNativeValue('.category-input input', 'a');
    await setNativeValue('.name-input input', '新增类型');
    await setNativeValue('.points-input input', '9');
    await setNativeValue('.days-input input', '1.5');
    await clickButtonText('保存');
    await flushPromises();

    expect(bodyText()).toContain('保存成功');
  });
});

```

### apps/web/src/views/settings/WorkTypesView.vue
```
<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { usePermission } from '../../composables/usePermission';
import { ApiError } from '../../api/client';
import { confirmDanger } from '../../utils/confirm';
import {
  createWorkType,
  deleteWorkType,
  listWorkTypes,
  updateWorkType,
  type WorkType,
} from '../../api/work-types';

const { hasPermission } = usePermission();
const canManage = computed(() => hasPermission('config.admin'));

interface WorkTypeForm {
  code: string;
  category: string;
  name: string;
  fixedPoints: number | undefined;
  defaultDays: number | undefined;
  acceptMode: string;
}

const items = ref<WorkType[]>([]);
const loading = ref(true);
const error = ref('');
const saving = ref(false);

const formVisible = ref(false);
const editing = ref<WorkType | null>(null);
const form = reactive<WorkTypeForm>({
  code: '',
  category: 'A',
  name: '',
  fixedPoints: undefined,
  defaultDays: undefined,
  acceptMode: 'sample',
});

type DropdownCommand = string | number | object;

const CATEGORY_LABEL: Record<string, string> = {
  A: 'A 类',
  B: 'B 类',
  C: 'C 类',
  D: 'D 类',
  W4: 'W4 类',
};

const categories = computed(() => {
  const grouped = new Map<string, WorkType[]>();
  for (const item of items.value) {
    const list = grouped.get(item.category) ?? [];
    list.push(item);
    grouped.set(item.category, list);
  }
  return [...grouped.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([category, rows]) => ({
      category,
      label: CATEGORY_LABEL[category] ?? category,
      items: rows,
    }));
});

const formInvalid = computed(() => {
  const points = form.fixedPoints;
  const days = form.defaultDays;
  return (
    !form.name.trim() ||
    points === undefined ||
    !Number.isFinite(points) ||
    points < 0 ||
    days === undefined ||
    !Number.isFinite(days) ||
    days < 0.5 ||
    (days * 2) % 1 !== 0 ||
    (editing.value === null &&
      (!form.code.trim() || !form.category.trim()))
  );
});

function messageOf(cause: unknown, fallback: string): string {
  if (cause instanceof ApiError) {
    return cause.message || fallback;
  }
  if (cause instanceof Error) {
    return cause.message;
  }
  return fallback;
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    items.value = await listWorkTypes();
  } catch (cause) {
    error.value = messageOf(cause, '加载工作类型失败，请稍后重试');
  } finally {
    loading.value = false;
  }
}

function openCreate(): void {
  editing.value = null;
  form.code = '';
  form.category = 'A';
  form.name = '';
  form.fixedPoints = undefined;
  form.defaultDays = undefined;
  form.acceptMode = 'sample';
  formVisible.value = true;
}

function openEdit(item: WorkType): void {
  if (item.isSystem) return;
  editing.value = item;
  form.code = item.code;
  form.category = item.category;
  form.name = item.name;
  form.fixedPoints = Number(item.fixedPoints);
  form.defaultDays = Number(item.defaultDays);
  form.acceptMode = item.acceptMode;
  formVisible.value = true;
}

async function submitForm(): Promise<void> {
  if (formInvalid.value || saving.value) return;
  const points = form.fixedPoints ?? 0;
  const days = form.defaultDays ?? 0;
  saving.value = true;
  try {
    if (editing.value) {
      await updateWorkType(editing.value.id, {
        name: form.name.trim(),
        fixedPoints: points,
        defaultDays: days,
        acceptMode: form.acceptMode,
      });
    } else {
      await createWorkType({
        code: form.code.trim().toUpperCase(),
        category: form.category.trim().toUpperCase(),
        name: form.name.trim(),
        fixedPoints: points,
        defaultDays: days,
        acceptMode: form.acceptMode,
      });
    }
    formVisible.value = false;
    ElMessage.success('保存成功');
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause, '保存工作类型失败，请稍后重试'));
  } finally {
    saving.value = false;
  }
}

async function toggleActive(item: WorkType): Promise<void> {
  if (saving.value) return;
  saving.value = true;
  try {
    await updateWorkType(item.id, { isActive: !item.isActive });
    ElMessage.success(item.isActive ? '已停用' : '已启用');
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause, '更新工作类型失败，请稍后重试'));
  } finally {
    saving.value = false;
  }
}

async function remove(item: WorkType): Promise<void> {
  if (item.isSystem) return;
  const confirmed = await confirmDanger(`确认删除工作类型 ${item.name}？`);
  if (!confirmed) return;
  saving.value = true;
  try {
    await deleteWorkType(item.id);
    ElMessage.success('删除成功');
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause, '删除工作类型失败，请稍后重试'));
  } finally {
    saving.value = false;
  }
}

function handleCommand(command: DropdownCommand, item: WorkType): void {
  if (command === 'toggle') {
    void toggleActive(item);
  } else if (command === 'edit') {
    openEdit(item);
  } else if (command === 'remove') {
    void remove(item);
  }
}

onMounted(load);
</script>

<template>
  <section class="work-types-view">
    <header class="work-types-head">
      <div>
        <h1>工作类型与分值</h1>
        <p class="work-types-subtitle">按类别维护工作类型、分值与验收方式</p>
      </div>
      <el-button
        v-if="canManage"
        type="primary"
        size="small"
        @click="openCreate"
      >
        新增工作类型
      </el-button>
    </header>

    <el-alert
      v-if="!canManage"
      type="error"
      title="无权限配置工作类型（403）"
      :closable="false"
      show-icon
    />

    <template v-else>
      <el-alert
        v-if="error"
        type="error"
        :title="error"
        :closable="false"
        show-icon
      />

      <el-skeleton v-if="loading" :rows="6" animated />
      <el-empty
        v-else-if="items.length === 0 && !error"
        description="暂无工作类型"
      />

      <template v-else-if="!error">
        <section
          v-for="group in categories"
          :key="group.category"
          class="work-type-group"
        >
          <h2>{{ group.label }}</h2>
          <el-table :data="group.items" class="work-types-table">
            <el-table-column label="名称" min-width="180">
              <template #default="{ row }">
                {{ row.name }}
              </template>
            </el-table-column>
            <el-table-column label="类型编码" width="110">
              <template #default="{ row }">
                <span class="type-code">{{ row.code }}</span>
              </template>
            </el-table-column>
            <el-table-column label="分值" width="80">
              <template #default="{ row }">
                {{ row.fixedPoints }}
              </template>
            </el-table-column>
            <el-table-column label="默认人天" width="80">
              <template #default="{ row }">
                {{ row.defaultDays }}
              </template>
            </el-table-column>
            <el-table-column label="验收方式" width="80">
              <template #default="{ row }">
                {{ row.acceptMode === 'full' ? '全验' : '抽检' }}
              </template>
            </el-table-column>
            <el-table-column label="状态" width="90">
              <template #default="{ row }">
                <el-tag
                  size="small"
                  effect="plain"
                  :type="row.isActive ? 'success' : 'info'"
                >
                  {{ row.isActive ? '启用' : '停用' }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="120">
              <template #default="{ row }">
                <el-dropdown
                  trigger="click"
                  @command="handleCommand($event, row as WorkType)"
                >
                  <el-button text size="small" type="primary">更多</el-button>
                  <template #dropdown>
                    <el-dropdown-menu>
                      <el-dropdown-item command="toggle">
                        {{ row.isActive ? '停用' : '启用' }}
                      </el-dropdown-item>
                      <template v-if="!row.isSystem">
                        <el-dropdown-item command="edit">编辑</el-dropdown-item>
                        <el-dropdown-item command="remove" divided>
                          删除
                        </el-dropdown-item>
                      </template>
                    </el-dropdown-menu>
                  </template>
                </el-dropdown>
              </template>
            </el-table-column>
          </el-table>
        </section>
      </template>
    </template>

    <el-dialog
      v-model="formVisible"
      :title="editing ? '编辑工作类型' : '新增工作类型'"
      width="480px"
      destroy-on-close
    >
      <el-form label-position="top">
        <el-form-item label="类型编码" required>
          <el-input
            v-model="form.code"
            class="code-input"
            :disabled="editing !== null"
          />
        </el-form-item>
        <el-form-item label="类别" required>
          <el-input
            v-model="form.category"
            class="category-input"
            :disabled="editing !== null"
          />
        </el-form-item>
        <el-form-item label="名称" required>
          <el-input v-model="form.name" class="name-input" />
        </el-form-item>
        <el-form-item label="分值" required>
          <el-input-number
            v-model="form.fixedPoints"
            class="points-input"
            :min="0"
            :step="1"
          />
        </el-form-item>
        <el-form-item label="默认人天" required>
          <el-input-number
            v-model="form.defaultDays"
            class="days-input"
            :min="0.5"
            :step="0.5"
          />
        </el-form-item>
        <el-form-item label="验收方式">
          <el-select v-model="form.acceptMode" class="accept-select">
            <el-option label="抽检" value="sample" />
            <el-option label="全验" value="full" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="formVisible = false">取消</el-button>
        <el-button
          type="primary"
          :disabled="formInvalid || saving"
          :loading="saving"
          @click="submitForm"
        >
          保存
        </el-button>
      </template>
    </el-dialog>
  </section>
</template>

<style scoped>
.work-types-view {
  display: flex;
  flex-direction: column;
  gap: 12px;
  --el-color-primary: var(--accent);
}

.work-types-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px;
}

.work-types-head h1 {
  font-size: 20px;
  font-weight: 600;
}

.work-types-subtitle {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--muted);
}

.work-type-group {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.work-type-group h2 {
  font-size: 12px;
  font-weight: 600;
}

.work-types-table {
  width: 100%;
}

.type-code {
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--muted);
}

.points-input,
.days-input,
.accept-select {
  width: 100%;
}

.work-types-view :deep(.el-table th.el-table__cell) {
  background: var(--surface-2);
  color: var(--muted);
  font-size: 10.5px;
}

.work-types-view :deep(.el-table td.el-table__cell) {
  color: var(--fg-2);
}
</style>

```

## 上一轮审核意见与检查报错（必须全部解决）
- [P0] apps/web/src/views/settings/WorkTypesView.spec.ts：测试失败：'默认类型无编辑/删除，自定义类型有' 断言 expected false to be true；'停用默认类型调用 updateWorkType，删除自定义类型二次确认' 和 '删除取消时不调用 deleteWorkType' 报 '未找到下拉菜单项 停用/删除'。根因是 clickRowMore 中 document.body.click() 关闭菜单后，Element Plus 下拉菜单的 popper 可能未及时渲染或 visibleDropdownItems 过滤条件不匹配，导致菜单项找不到。 → 修复测试辅助函数：在 clickRowMore 中等待菜单渲染（如 await nextTick 后增加 flushPromises 或使用 vi.waitFor）；或调整 visibleDropdownItems 的过滤逻辑，确保能正确识别当前打开的下拉菜单项。不要修改已有测试用例名称或删除断言。
- [P1] apps/web/src/views/settings/WorkTypesView.vue：el-dropdown 的 command 事件处理中使用了 row as WorkType 类型断言，虽然模板中 row 类型可能为 any，但应避免大范围断言；另外 handleCommand 中 command 类型为 DropdownCommand，与 el-dropdown-item 的 command 值（字符串）匹配，但类型定义过宽。 → 将 DropdownCommand 类型收窄为 string（或使用具体联合类型），移除 row as WorkType 断言，改用模板中 row 的隐式类型或通过函数参数类型约束。
- [检查失败] test：
```
【关键报错行】
 ❯ src/views/settings/WorkTypesView.spec.ts (10 tests | 3 failed) 6973ms
   × work types page > 默认类型无编辑/删除，自定义类型有 1050ms
     → expected false to be true // Object.is equality
   × work types page > 停用默认类型调用 updateWorkType，删除自定义类型二次确认 740ms
   ✓ work types page > ApiError 显示错误状态 15ms
   × work types page > 删除取消时不调用 deleteWorkType 875ms
 Test Files  1 failed | 61 passed (62)
      Tests  3 failed | 382 passed (385)
 ERR_PNPM_RECURSIVE_RUN_FIRST_FAIL  @rdw/web@0.0.0 test: `vitest run --passWithNoTests`
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 3 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  src/views/settings/WorkTypesView.spec.ts > work types page > 默认类型无编辑/删除，自定义类型有
AssertionError: expected false to be true // Object.is equality
- Expected
 FAIL  src/views/settings/WorkTypesView.spec.ts > work types page > 停用默认类型调用 updateWorkType，删除自定义类型二次确认
Error: 未找到下拉菜单项 停用
    158|   if (!item) throw new Error(`未找到下拉菜单项 ${text}`);
 FAIL  src/views/settings/WorkTypesView.spec.ts > work types page > 删除取消时不调用 deleteWorkType
Error: 未找到下拉菜单项 删除
【输出末尾】

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[2/3]⎯

 FAIL  src/views/settings/WorkTypesView.spec.ts > work types page > 删除取消时不调用 deleteWorkType
Error: 未找到下拉菜单项 删除
 ❯ clickDropdownItem src/views/settings/WorkTypesView.spec.ts:158:20
    156|     (element.textContent ?? '').includes(text),
    157|   );
    158|   if (!item) throw new Error(`未找到下拉菜单项 ${text}`);
       |                    ^
    159|   item.click();
    160|   await nextTick();
 ❯ src/views/settings/WorkTypesView.spec.ts:314:11

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[3/3]⎯
```
- [扫描] docs/runs/EP-17/r0-frontend-prompt.md：v-html
- [扫描] docs/runs/EP-17/r0-frontend-response.md：innerHTML=
- [扫描] docs/runs/EP-17/r0-frontend-response.md：v-html
- [扫描] docs/runs/EP-17/r0-reviewer-prompt.md：innerHTML=
- [扫描] docs/runs/EP-17/r0-reviewer-prompt.md：v-html
- [扫描] docs/runs/EP-17/r0-reviewer-prompt.md：字符串拼接 SQL
- [扫描] docs/runs/EP-17/r1-frontend-prompt.md：innerHTML=
- [扫描] docs/runs/EP-17/r1-frontend-prompt.md：v-html
- [扫描] docs/runs/EP-17/r1-frontend-response.md：innerHTML=
- [扫描] docs/runs/EP-17/r1-reviewer-prompt.md：innerHTML=
- [扫描] docs/runs/EP-17/r1-reviewer-prompt.md：v-html
- [扫描] docs/runs/EP-17/r1-reviewer-prompt.md：字符串拼接 SQL
- [扫描] docs/runs/EP-17/r2-frontend-prompt.md：innerHTML=
- [扫描] docs/runs/EP-17/r2-frontend-prompt.md：v-html
- [扫描] docs/runs/EP-17/r2-frontend-response.md：innerHTML=
- [扫描] docs/runs/EP-17/r2-frontend-response.md：v-html

## 再说一遍
只做本任务；只写允许范围内的文件；按输出格式先给 ```json 元信息再给 <<<FILE>>> 块。