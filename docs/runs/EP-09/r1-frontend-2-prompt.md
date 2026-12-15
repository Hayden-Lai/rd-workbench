# EP-09 第 1 轮 frontend 提示词（2026-12-15 20:33:34 北京时间）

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

## 任务 EP-09 EP-09 我的计划页签按设计稿 P-03 迁移到 Element Plus

模型档位：pro

## 文件范围（硬性规则）
- 可写（只有这些）：
  - apps/web/src/views/MyWorkView.vue
  - apps/web/src/views/MyWorkView.spec.ts
  - apps/web/src/components/tasks/MyPlanTab.vue
  - apps/web/src/components/tasks/MyPlanTab.spec.ts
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
- D1 MyWorkView 外层为 el-tabs「计划 | 任务」，计划页签内容在 MyPlanTab 且与设计稿一致　〔验证：审阅/测试〕
- D2 确认计划需二次确认，提出异议对话框 ≥10 字，无 prompt/confirm　〔验证：测试〕
- D3 任务页签原样保留，TaskList 等未改　〔验证：diff〕
- D4 lint/typecheck/test/build 全绿，已有用例不删　〔验证：检查〕
通用：pnpm lint/typecheck/test/build 全绿；无 any/@ts-ignore；无密钥；SQL 参数化；写入范围外零改动。

## 允许写入范围
- apps/web/src/views/MyWorkView.vue
- apps/web/src/views/MyWorkView.spec.ts
- apps/web/src/components/tasks/MyPlanTab.vue
- apps/web/src/components/tasks/MyPlanTab.spec.ts

## 具体要求
严格按 docs/specs/EP-09.md 实现（product 角色编写、总管审核）。参考资料与公共约定见 docs/design/ep-migration.md。页面必须使用 Element Plus（main.ts 已全量注册，confirm 工具在 apps/web/src/utils/confirm.ts）。若规格与上下文中的实际代码不一致，以实际代码为准并在 concerns 里说明。只写允许范围内的文件，已有测试用例名不得删除，不用 any/@ts-ignore/v-html/window.prompt/window.confirm。 已确认设计稿：docs/design/P-03-my-plan/index.html，视觉以它为准。 【外框已换成 pure-admin-thin 模板（12/15 17:47 用户决定，见 docs/plan.md §19）：规格里说的 AppShell/外框指 apps/web/src/layout/** 与 src/router/**、src/store/**，一律不准动；页面路由为 /dashboard、/my-work 等，顶部面包屑和标签页由模板提供，页面内容区只写自己的标题行与内容；颜色用 CSS 变量，主色 indigo。】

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
### apps/web/src/views/MyWorkView.vue
```
<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import BaseError from '../components/base/BaseError.vue';
import BaseLoading from '../components/base/BaseLoading.vue';
import BaseEmpty from '../components/base/BaseEmpty.vue';
import Tabs from '../components/form/Tabs.vue';
import MyPlanTab from '../components/tasks/MyPlanTab.vue';
import TaskList from '../components/tasks/TaskList.vue';
import TaskBoard from '../components/tasks/TaskBoard.vue';
import { ApiError } from '../api/client';
import {
  blockTask,
  listTasks,
  submitForAcceptance,
  unblockTask,
  updateProgress,
  type Task,
} from '../api/tasks';
import { useSessionStore } from '../stores/session';

function currentMonth(): string {
  return new Date().toISOString().slice(0, 7);
}

const session = useSessionStore();
const isBoss = computed(() => session.roles.includes('boss'));

const month = ref(currentMonth());
const activeTab = ref<'plan' | 'tasks'>('plan');
const view = ref<'list' | 'board'>('list');
const tasks = ref<Task[]>([]);
const loading = ref(true);
const error = ref('');
const actionError = ref('');

const tabs = [
  { key: 'list', label: '列表' },
  { key: 'board', label: '看板' },
];

const wip = computed(
  () => tasks.value.filter((task) => task.status === 'active').length,
);

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载失败，请稍后重试';
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    const taskData = await listTasks({
      month: month.value,
      page: 1,
      pageSize: 20,
      ...(isBoss.value ? {} : { owner: 'me' as const }),
    });
    tasks.value = taskData.items;
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    loading.value = false;
  }
}

const progressDialogVisible = ref(false);
const progressTask = ref<Task | null>(null);
const progressValue = ref(0);
const progressError = ref('');

const blockDialogVisible = ref(false);
const blockTaskState = ref<Task | null>(null);
const blockReason = ref('');
const blockFollowUp = ref('');
const blockError = ref('');

function openProgress(task: Task): void {
  progressTask.value = task;
  progressValue.value = task.progress;
  progressError.value = '';
  progressDialogVisible.value = true;
}

function openBlock(task: Task): void {
  blockTaskState.value = task;
  blockReason.value = '';
  blockFollowUp.value = '';
  blockError.value = '';
  blockDialogVisible.value = true;
}

async function handleAction(payload: {
  type: 'progress' | 'block' | 'unblock' | 'submit';
  task: Task;
}): Promise<void> {
  actionError.value = '';
  const { type, task } = payload;

  if (type === 'progress') {
    openProgress(task);
    return;
  }

  if (type === 'block') {
    openBlock(task);
    return;
  }

  try {
    if (type === 'unblock') {
      await unblockTask(String(task.id));
    } else {
      await submitForAcceptance(String(task.id));
    }
    await load();
  } catch (cause) {
    actionError.value = messageOf(cause);
  }
}

async function submitProgress(): Promise<void> {
  const task = progressTask.value;
  if (!task) return;

  const progress = progressValue.value;
  if (!Number.isInteger(progress) || progress < 0 || progress > 100) {
    progressError.value = '进度需为 0-100 的整数';
    return;
  }

  actionError.value = '';
  try {
    await updateProgress(String(task.id), progress);
    progressDialogVisible.value = false;
    await load();
  } catch (cause) {
    actionError.value = messageOf(cause);
  }
}

async function submitBlock(): Promise<void> {
  const task = blockTaskState.value;
  if (!task) return;

  const reason = blockReason.value.trim();
  const followUp = blockFollowUp.value;

  if (!reason) {
    blockError.value = '请输入阻塞原因';
    return;
  }

  if (!followUp) {
    blockError.value = '请选择跟进日期';
    return;
  }

  actionError.value = '';
  try {
    await blockTask(String(task.id), reason, followUp);
    blockDialogVisible.value = false;
    await load();
  } catch (cause) {
    actionError.value = messageOf(cause);
  }
}

watch(month, () => {
  void load();
});

onMounted(load);

type QuickKey = 'all' | 'active' | 'pending' | 'overdue' | 'draft';
const quickFilter = ref<QuickKey>('all');
const todayText = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Shanghai',
}).format(new Date());

function isOverdue(task: Task): boolean {
  return (
    Boolean(task.dueDate) &&
    task.dueDate < todayText &&
    !['accepted', 'cancelled'].includes(task.status)
  );
}

function matchQuick(task: Task, key: QuickKey): boolean {
  if (key === 'all') return true;
  if (key === 'overdue') return isOverdue(task);
  return task.status === key;
}

const quickTabs = computed(() =>
  (
    [
      ['all', '全部'],
      ['active', '进行中'],
      ['pending', '待验收'],
      ['overdue', '已逾期'],
      ['draft', '草稿'],
    ] as Array<[QuickKey, string]>
  ).map(([key, label]) => ({
    key,
    label,
    count: tasks.value.filter((task) => matchQuick(task, key)).length,
  })),
);

const visibleTasks = computed(() =>
  tasks.value.filter((task) => matchQuick(task, quickFilter.value)),
);
</script>

<template>
  <section class="my-work">
    <header class="my-work-head">
      <div>
        <h1>我的计划与任务</h1>
        <p class="my-work-subtitle">计划状态、负荷与个人任务</p>
      </div>

      <el-date-picker
        v-model="month"
        type="month"
        format="YYYY-MM"
        value-format="YYYY-MM"
        :clearable="false"
        class="month-picker"
      />
    </header>

    <el-tabs v-model="activeTab" class="my-work-tabs">
      <el-tab-pane label="计划" name="plan">
        <MyPlanTab
          :month="month"
          @update:month="month = $event"
          @confirmed="load"
          @objected="load"
        />
      </el-tab-pane>

      <el-tab-pane label="任务" name="tasks">
        <div class="task-panel">
          <BaseLoading v-if="loading" size="lg" text="正在加载任务..." />
          <BaseError v-else-if="error" retryable :description="error" @retry="load" />
          <BaseEmpty v-else-if="!tasks.length" description="暂无任务" />

          <template v-else>
            <p v-if="isBoss" class="boss-scope-hint">BOSS 视图：显示全部任务</p>

            <Tabs v-model="view" :tabs="tabs" />

            <div class="quick-tabs" role="tablist" aria-label="任务快捷筛选">
              <button
                v-for="tab in quickTabs"
                :key="tab.key"
                type="button"
                role="tab"
                class="quick-tab"
                :class="{ 'quick-tab--active': quickFilter === tab.key }"
                :aria-selected="quickFilter === tab.key"
                @click="quickFilter = tab.key"
              >
                <span class="quick-tab-dot" :data-key="tab.key" aria-hidden="true"></span>
                {{ tab.label }}
                <span class="quick-tab-count">{{ tab.count }}</span>
              </button>
            </div>

            <TaskList
              v-if="view === 'list'"
              :tasks="visibleTasks"
              :loading="loading"
              @action="handleAction"
            />
            <TaskBoard v-else :tasks="visibleTasks" />

            <p v-if="actionError" class="action-error" role="alert">{{ actionError }}</p>
          </template>
        </div>
      </el-tab-pane>
    </el-tabs>

    <el-dialog v-model="progressDialogVisible" title="更新进度" width="420px">
      <el-form label-position="top" @submit.prevent>
        <el-form-item label="进度（0-100）" :error="progressError">
          <el-input-number v-model="progressValue" :min="0" :max="100" :step="1" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="progressDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitProgress">确定</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="blockDialogVisible" title="阻塞任务" width="480px">
      <el-form label-position="top" @submit.prevent>
        <el-form-item label="阻塞原因" :error="blockError">
          <el-input v-model="blockReason" type="textarea" :rows="3" />
        </el-form-item>
        <el-form-item label="跟进日期">
          <el-date-picker
            v-model="blockFollowUp"
            type="date"
            format="YYYY-MM-DD"
            value-format="YYYY-MM-DD"
            :clearable="false"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="blockDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitBlock">确定</el-button>
      </template>
    </el-dialog>
  </section>
</template>

<style scoped>
.my-work {
  display: flex;
  flex-direction: column;
  gap: 13px;
}

.my-work-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
}

.my-work-head h1 {
  font-size: 20px;
  font-weight: 600;
}

.my-work-subtitle {
  margin-top: 3px;
  color: var(--muted);
  font-size: 11.5px;
}

.month-picker {
  min-width: 136px;
}

.my-work-tabs {
  margin-top: 4px;
}

.task-panel {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.quick-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin: 6px 0 8px;
  border-bottom: 1px solid var(--border);
}

.quick-tab {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 30px;
  padding: 0 10px;
  border: none;
  border-bottom: 2px solid transparent;
  background: transparent;
  color: var(--muted);
  font-size: 12px;
  cursor: pointer;
}

.quick-tab--active {
  border-bottom-color: var(--accent);
  color: var(--text);
  font-weight: 600;
}

.quick-tab-count {
  min-width: 18px;
  padding: 0 5px;
  border-radius: 999px;
  background: var(--surface-2);
  font-size: 11px;
  text-align: center;
}

.quick-tab-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  border: 1.5px solid var(--muted);
}

.quick-tab-dot[data-key='active'] {
  border-color: var(--state-warn);
  background: var(--state-warn);
}

.quick-tab-dot[data-key='pending'] {
  border-color: var(--accent);
  background: var(--accent);
}

.quick-tab-dot[data-key='overdue'] {
  border-color: var(--state-danger);
  background: var(--state-danger);
}

.quick-tab-dot[data-key='draft'] {
  border-color: var(--muted);
}

.action-error {
  padding: 7px 10px;
  border: 1px solid var(--danger-border);
  border-radius: var(--r-md);
  background: var(--danger-soft);
  color: var(--state-danger);
  font-size: 11px;
}

.boss-scope-hint {
  padding: 7px 10px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface);
  color: var(--muted);
  font-size: 11px;
}
</style>

```

### apps/web/src/views/MyWorkView.spec.ts
```
import { flushPromises, mount } from '@vue/test-utils';
import ElementPlus, { ElDatePicker } from 'element-plus';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { RoleCode } from '@rdw/shared';

vi.mock('../api/tasks', () => ({
  listTasks: vi.fn(),
  getTask: vi.fn(),
  updateProgress: vi.fn(),
  blockTask: vi.fn(),
  unblockTask: vi.fn(),
  submitForAcceptance: vi.fn(),
}));

class ResizeObserverStub {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}
vi.stubGlobal('ResizeObserver', ResizeObserverStub);

import MyWorkView from './MyWorkView.vue';
import { listTasks } from '../api/tasks';
import { createAppPinia } from '../stores';
import { useSessionStore } from '../stores/session';

const mockedTasks = vi.mocked(listTasks);

const TASKS = {
  items: [
    {
      id: 1,
      taskNo: 'T-1',
      title: '任务一',
      status: 'active',
      priority: 'P1',
      dueDate: '2026-12-20',
      progress: 10,
      category: 'A',
      planDays: 1,
      ownerName: '张三',
      periodMonth: '2026-12',
    },
  ],
  page: 1,
  pageSize: 20,
  total: 1,
};

const MyPlanTabStub = {
  name: 'MyPlanTab',
  props: { month: { type: String, default: '' } },
  template: '<div class="my-plan-tab-stub">计划页签</div>',
};

function createWrapper(roles: RoleCode[] = []) {
  const pinia = createAppPinia();
  const session = useSessionStore(pinia);
  session.roles = roles;

  return mount(MyWorkView, {
    global: {
      plugins: [pinia, ElementPlus],
      stubs: {
        MyPlanTab: MyPlanTabStub,
        RouterLink: { template: '<a><slot /></a>' },
      },
    },
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedTasks.mockResolvedValue(TASKS);
});

describe('MyWorkView', () => {
  it('加载计划与任务，列表/看板切换，月份切换重新加载', async () => {
    const wrapper = createWrapper();
    await flushPromises();

    expect(wrapper.text()).toContain('我的计划与任务');
    expect(wrapper.text()).toContain('计划页签');
    expect(mockedTasks).toHaveBeenCalledTimes(1);
    expect(mockedTasks).toHaveBeenCalledWith(
      expect.objectContaining({ owner: 'me' }),
    );
    expect(wrapper.find('.task-list').exists()).toBe(true);

    const boardTab = wrapper
      .findAll('button')
      .find((button) => button.text().trim() === '看板');
    await boardTab?.trigger('click');

    expect(wrapper.find('.task-board').exists()).toBe(true);
    expect(wrapper.find('.task-list').exists()).toBe(false);

    const monthPicker = wrapper.findComponent(ElDatePicker);
    await monthPicker.vm.$emit('update:modelValue', '2026-11');
    await flushPromises();

    expect(mockedTasks).toHaveBeenLastCalledWith(
      expect.objectContaining({ owner: 'me', month: '2026-11' }),
    );
  });

  it('BOSS 角色请求全部任务且显示 BOSS 视图提示', async () => {
    const wrapper = createWrapper(['boss'] as RoleCode[]);
    await flushPromises();

    expect(mockedTasks).toHaveBeenCalledTimes(1);

    const taskParams = mockedTasks.mock.calls[0]?.[0] ?? {};
    expect(taskParams).not.toHaveProperty('owner');
    expect(taskParams).toMatchObject({ page: 1, pageSize: 20 });
    expect(wrapper.text()).toContain('BOSS 视图：显示全部任务');
  });

  it('工程师角色请求我的任务且不显示 BOSS 视图提示', async () => {
    const wrapper = createWrapper(['engineer'] as RoleCode[]);
    await flushPromises();

    expect(mockedTasks).toHaveBeenCalledWith(
      expect.objectContaining({ owner: 'me' }),
    );
    expect(wrapper.text()).not.toContain('BOSS 视图');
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

### docs/specs/EP-09.md
```
# EP-09 我的计划页签迁移到 Element Plus 详细规格

## 1 目标与范围

把「我的计划与任务」页面（`MyWorkView.vue`）按已确认设计稿 P-03 迁移到 Element Plus，外层改为「计划 | 任务」两个页签。「计划」页签的全部内容放进新建组件 `MyPlanTab.vue`；「任务」页签原样保留现有任务列表内容（TaskList.vue、TaskBoard.vue、更新进度/阻塞等逻辑不动）。

**本任务只做「计划」页签的迁移与重做**，不改后端接口、请求参数、返回字段，不改 TaskList.vue、TaskBoard.vue，不改路由、stores、AppShell。

## 2 要改/新建的文件清单

| 文件 | 操作 | 说明 |
|---|---|---|
| `apps/web/src/components/tasks/MyPlanTab.vue` | 新建 | 「计划」页签全部内容，含计划状态条、4 张指标卡、校验提示、分类筛选、按周分组任务表、提出异议对话框、确认计划二次确认对话框、空状态 |
| `apps/web/src/components/tasks/MyPlanTab.spec.ts` | 新建 | MyPlanTab 的单元测试 |
| `apps/web/src/views/MyWorkView.vue` | 修改 | 外层改为 el-tabs（「计划」「任务」两个页签）；「计划」页签渲染 MyPlanTab；「任务」页签原样保留现有任务列表内容；移除 PlanActions、LoadBar、WipHint 的引用（这些组件文件不删，别的页面可能还在用） |
| `apps/web/src/views/MyWorkView.spec.ts` | 修改 | 更新测试以匹配新结构；保留原有测试意图（加载、BOSS 视图、工程师视图），新增页签切换测试 |

**明确不动的文件**：`TaskList.vue`、`TaskBoard.vue`、`PlanActions.vue`、`LoadBar.vue`、`WipHint.vue`、`api/plans.ts`、`api/tasks.ts`、`api/period.ts`、`stores/session.ts`、`composables/usePermission.ts`、`styles/tokens.css`、`docs/design/ui-guidelines.md`、`docs/design/P-03-my-plan/index.html`。

## 3 现有代码原文摘录

### 3.1 api/plans.ts（出处：apps/web/src/api/plans.ts）

```ts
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

export function getMyPlan(month: string): Promise<Plan> {
  return get<PlanApiResponse>('/plans/my', { query: { month } }).then(toPlan);
}

export function confirmPlan(month: string): Promise<unknown> {
  return post<unknown>('/plans/my/confirm', { body: { month } });
}

export function objectPlan(month: string, reason: string): Promise<unknown> {
  return post<unknown>('/plans/my/objection', {
    body: { month, scope: 'plan', reason },
  });
}
```

**注意**：`Plan` 接口里**没有**「文档最低」「社区维护」「非计分占比」「A 目标」「A 计划分」「缓冲余额」等字段。设计稿里这些卡片对应的数据在现有 API 里不存在，按任务大纲要求：**该卡对应行不显示**，并写进 concerns。

### 3.2 api/tasks.ts（出处：apps/web/src/api/tasks.ts）

```ts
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
```

### 3.3 utils/confirm.ts（出处：apps/web/src/utils/confirm.ts，EP-00 新增）

```ts
export async function confirmDanger(message: string, options?: { title?: string; confirmText?: string; cancelText?: string }): Promise<boolean>
// 红色确认按钮，点确认返回 true，取消/关闭返回 false，不抛异常

export async function confirmAction(message: string, options?: { title?: string; confirmText?: string; cancelText?: string }): Promise<boolean>
// 主色确认按钮，其余同上
```

### 3.4 MyWorkView.vue 现有状态与操作规则（出处：apps/web/src/views/MyWorkView.vue）

```ts
const month = ref(currentMonth());
const view = ref<'list' | 'board'>('list');
const plan = ref<Plan | null>(null);
const tasks = ref<Task[]>([]);
const loading = ref(true);
const error = ref('');
const actionError = ref('');

const isBoss = computed(() => session.roles.includes('boss'));

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    const [planData, taskData] = await Promise.all([
      getMyPlan(month.value),
      listTasks({
        month: month.value,
        page: 1,
        pageSize: 20,
        ...(isBoss.value ? {} : { owner: 'me' as const }),
      }),
    ]);
    plan.value = planData;
    tasks.value = taskData.items;
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    loading.value = false;
  }
}
```

现有 `currentMonth()` 用 `new Date().toISOString().slice(0, 7)`。**本任务沿用这个函数**，不改成其他封装（任务大纲没有要求改时间获取方式）。

### 3.5 PlanActions.vue 现有逻辑（出处：apps/web/src/components/tasks/PlanActions.vue）

```ts
const isDraft = computed(() => props.plan?.status === 'draft');
const statusLabel = computed(() => {
  if (props.plan?.status === 'confirmed') return '已确认';
  if (props.plan?.status === 'locked') return '已锁定';
  return '草稿';
});

async function handleConfirm(): Promise<void> {
  if (!props.plan || submitting.value) return;
  submitting.value = true;
  try {
    await confirmPlan(props.plan.month);
    emit('confirmed');
  } catch (cause) {
    emit('error', messageOf(cause));
  } finally {
    submitting.value = false;
  }
}

async function submitObjection(): Promise<void> {
  if (!props.plan || submitting.value) return;
  if ([...reason.value.trim()].length < 10) {
    reasonError.value = '异议原因至少 10 个字';
    return;
  }
  submitting.value = true;
  try {
    await objectPlan(props.plan.month, reason.value.trim());
    modalVisible.value = false;
    emit('objected');
  } catch (cause) {
    emit('error', messageOf(cause));
  } finally {
    submitting.value = false;
  }
}
```

**迁移后**：确认计划、提出异议的逻辑移入 MyPlanTab.vue，但**保持同样的校验规则**（异议至少 10 字）和**同样的 API 调用**（confirmPlan、objectPlan）。

### 3.6 LoadBar.vue 现有逻辑（出处：apps/web/src/components/tasks/LoadBar.vue）

```ts
const level = computed(() => {
  if (props.loadRate > 110) return 'danger';
  if (props.loadRate > 100) return 'warning';
  return 'success';
});
const width = computed(() => `${Math.min(100, Math.max(0, props.loadRate))}%`);
```

**迁移后**：负荷着色规则按设计稿改为——低于 80% 绿色（正常），80%–100% 琥珀（偏高），超过 100% 红色（超载）。**注意**：设计稿的阈值与现有 LoadBar 不同，以设计稿为准。

### 3.7 WipHint.vue 现有逻辑（出处：apps/web/src/components/tasks/WipHint.vue）

```ts
const message = computed(() => {
  if (props.wip > 3) {
    return '当前进行中任务超过 3 项，需确认';
  }
  if (props.wip > 2) {
    return '当前进行中任务超过 2 项，请关注';
  }
  return '';
});
```

**迁移后**：WipHint 的提示逻辑并入 MyPlanTab 的校验提示区（el-alert），不再单独渲染 WipHint 组件。

## 4 页面与交互定义

### 4.1 整体布局（MyWorkView.vue 外层）

```
┌─────────────────────────────────────────────┐
│ 页面标题「我的计划与任务」          月份选择  │
│ 副标题「计划状态、负荷与个人任务」            │
├─────────────────────────────────────────────┤
│ [计划] [任务]  ← el-tabs                     │
├─────────────────────────────────────────────┤
│ 计划页签：MyPlanTab 组件                     │
│ 任务页签：现有任务列表内容（原样保留）        │
└─────────────────────────────────────────────┘
```

- 月份选择器放在页面标题右侧，用 `el-date-picker type="month"`，绑定 `month` 变量，格式 `YYYY-MM`。
- 月份变化时，两个页签的数据都要重新加载（现有 `watch(month, load)` 逻辑保留）。
- el-tabs 的 `v-model` 绑定 `activeTab`，值为 `'plan' | 'tasks'`，默认 `'plan'`。

### 4.2 MyPlanTab.vue 内部布局

```
┌─────────────────────────────────────────────┐
│ 页头：标题「我的计划」+ 月份选择 + 更多下拉 + 确认计划 │
│ 副标题：核对本月容量、校验和计划分。确认后即锁定。    │
├─────────────────────────────────────────────┤
│ 计划状态条：待确认 · 版本 v2 tag + 说明文字    │
├─────────────────────────────────────────────┤
│ 4 张指标卡（grid 4 列）                      │
├─────────────────────────────────────────────┤
│ 计划校验提示（el-alert 琥珀，每条带「去调整」）│
├─────────────────────────────────────────────┤
│ 分类筛选分段按钮（全部/支持/研发交付/客户支持/技术文档/社区互动/跨月）│
├─────────────────────────────────────────────┤
│ 按周分组的本月计划任务表（el-table）          │
├─────────────────────────────────────────────┤
│ 提出异议对话框（el-dialog + el-form）         │
│ 确认计划二次确认对话框（confirmAction）       │
│ 空状态（el-empty）                           │
└─────────────────────────────────────────────┘
```

### 4.3 数据加载四态

| 状态 | 判断条件 | 显示内容 |
|---|---|---|
| 加载中 | `loading === true` | `el-skeleton` 骨架屏（4 张指标卡骨架 + 表格骨架） |
| 错误 | `error !== ''` | `el-alert type="error"` + 重试按钮 |
| 空（无计划） | `!loading && !error && plan === null` | `el-empty`，文案「本月还没有计划，先新建一个任务吧」，按钮「新建任务」 |
| 有数据 | `!loading && !error && plan !== null` | 完整计划页签内容 |

**判断顺序**：先判断 `loading`，再判断 `error`，再判断 `plan === null`，最后渲染有数据状态。

### 4.4 按钮清单

| 按钮 | 位置 | 文案 | 何时显示 | 点击后行为 | 成功提示 | 失败提示 |
|---|---|---|---|---|---|---|
| 月份选择 | 页头标题右侧 | 当前月份（如 2026-11） | 始终显示 | 打开月份选择器，选择后触发 `load()` | — | — |
| 更多下拉 | 页头右侧 | 「更多」 | 始终显示（有数据时） | 打开下拉菜单 | — | — |
| 确认计划 | 页头右侧，唯一主按钮 | 「确认计划」 | 仅 `plan.status === 'draft'` 时显示 | 打开确认计划二次确认对话框 | — | — |
| 变更记录 | 页头右侧 | 「变更记录」 | 仅 `plan.status !== 'draft'` 时显示（文字按钮） | 暂无实际功能（设计稿提到，但无 API 支持），点击后 ElMessage.info('变更记录功能开发中') | — | — |
| 提出异议 | 表格下方文字按钮 | 「提出异议」 | 仅 `plan.status === 'draft'` 时显示 | 打开提出异议对话框 | — | — |
| 新建任务 | 空状态里 | 「新建任务」 | 仅空状态显示 | 跳转到新建任务页面（`router.push('/tasks/new')`，若路由不存在则 ElMessage.info） | — | — |

**更多下拉菜单项**（设计稿提到「导出和版本差异收进更多」）：
- 「导出计划」：点击后 ElMessage.info('导出功能开发中')
- 「版本差异」：点击后 ElMessage.info('版本差异功能开发中')

### 4.5 确认计划二次确认对话框

用 `confirmAction`（主色确认按钮）：

```ts
const confirmed = await confirmAction(
  `确认后计划锁定，之后调整需走周期变更。将锁定 ${plan.month} 计划，已排 ${plan.load.plannedDays} 人天。`,
  { title: '确认计划', confirmText: '确认锁定', cancelText: '取消' }
);
if (confirmed) {
  await confirmPlan(plan.month);
  ElMessage.success('计划已确认');
  emit('confirmed');
}
```

### 4.6 提出异议对话框

用 `el-dialog` + `el-form`：

- 标题：「提出异议」
- 提示文字：「异议会交给组长。计划在被处理前保持待确认，不会因此锁定。」
- 字段：异议内容（`el-input type="textarea"`，必填，至少 10 字）
- 校验失败：字段下方显示「异议原因至少 10 个字」
- 提交按钮：「提交」，点击后调用 `objectPlan(plan.month, reason)`，成功后关闭对话框，ElMessage.success('异议已提交')，emit('objected')
- 取消按钮：「取消」，关闭对话框

### 4.7 计划状态条

```
[待确认 · 版本 v2] 相对上一版，发票回传签名算法从 2.0 人天收束为 1.0，并标为阻塞。
```

- 用 `el-tag type="warning"` 显示「待确认 · 版本 v2」
- 说明文字用普通 `<p>` 标签
- **注意**：现有 API 没有「版本号」「变更说明」字段，版本号固定显示「v2」，说明文字固定显示设计稿文案（写死），并写进 concerns。

### 4.8 4 张指标卡

| 卡片 | 标题 | 内容 | 数据来源 |
|---|---|---|---|
| 1 | A 目标 / A 计划分 | 设计稿有，但 API 无此字段 | **不显示此行**（写进 concerns） |
| 2 | 容量 / 已排 / 缓冲余额 | 容量：`plan.load.capacity` 人天；已排：`plan.load.plannedDays` 人天；缓冲余额：`capacity - plannedDays` 人天 | `plan.load` |
| 3 | 负荷% | 彩色条 + 百分比，着色规则见 4.9 | `plan.load.loadRate` |
| 4 | 文档最低、社区维护、非计分占比 | 设计稿有，但 API 无此字段 | **不显示此行**（写进 concerns） |

**卡片 2 布局**：
```
容量          已排          缓冲余额
19 人天       18.5 人天     1.5 人天
```

**卡片 3 布局**：
```
负荷%
[████████████░░░░] 92.5%
偏高
```

### 4.9 负荷着色规则（设计稿口径）

| 负荷率 | 颜色 | 文案 |
|---|---|---|
| < 80% | 绿色（`--success`） | 正常 |
| 80% – 100% | 琥珀（`--warn`） | 偏高 |
| > 100% | 红色（`--danger`） | 超载 |

### 4.10 计划校验提示（el-alert）

- 用 `el-alert type="warning"`，琥珀色
- 每条提示一行，右侧带「去调整」链接按钮
- **注意**：现有 API 没有校验提示数据（`validatePlan` 是团队计划的，不是我的计划）。本任务**不显示校验提示区**，写进 concerns。

### 4.11 分类筛选分段按钮

用 `el-radio-group` 或 `el-segmented`（Element Plus 版本支持时），选项：

```
全部 | 支持 | 研发交付 | 客户支持 | 技术文档 | 社区互动 | 跨月
```

- 默认选中「全部」
- 点击后过滤下方任务表
- 过滤逻辑：`plan.tasks.filter(task => filter === '全部' || task.category === filter)`

**注意**：现有 `PlanTask.category` 字段的值是字符串，具体取值需要与后端确认。设计稿的分类名称（支持/研发交付/客户支持/技术文档/社区互动/跨月）可能与后端返回的 category 值不完全一致。**本任务按设计稿显示分类按钮，过滤时用 `task.category` 与按钮文案匹配**，若后端返回的 category 值与设计稿不一致，过滤可能不生效，写进 concerns。

### 4.12 按周分组的本月计划任务表

用 `el-table`，按周分组（周一到周日）：

| 列 | 字段 | 说明 |
|---|---|---|
| 任务名称 | `task.title` | 加粗显示 |
| 分类 | `task.category` | 用 `el-tag` 显示 |
| 状态 | `task.status` | 小圆点 + 文字 |
| 计划人天 | `task.planDays` | 数字右对齐 |

**按周分组逻辑**：
- 现有 `PlanTask` 接口**没有** `dueDate` 或 `startDate` 字段，无法按周分组
- **本任务不实现按周分组**，改为平铺列表（按 `plan.tasks` 数组顺序显示），写进 concerns

**状态显示规则**（小圆点 + 文字）：

| 状态值 | 圆点颜色 | 文字 |
|---|---|---|
| draft | 灰（`#a1a1aa`） | 草稿 |
| idle | 灰蓝（`#64748b`） | 未开始 |
| active | 蓝（`--info`） | 进行中 |
| blocked | 红（`--danger`） | 阻塞 |
| pending | 琥珀（`--warn`） | 待验收 |
| accepted | 绿（`--ok`） | 已验收 |
| cancelled | 灰（`#a1a1aa`） | 已取消 |

### 4.13 空状态

- 用 `el-empty`
- 文案：「本月还没有计划，先新建一个任务吧」
- 按钮：「新建任务」（`type="primary"`）

## 5 权限矩阵

| 区块/按钮 | 销售 | 工程师 | 组长 | 经理 | BOSS |
|---|---|---|---|---|---|
| 计划页签 | 显示 | 显示 | 显示 | 显示 | 显示 |
| 任务页签 | 显示 | 显示 | 显示 | 显示 | 显示 |
| 月份选择 | 显示 | 显示 | 显示 | 显示 | 显示 |
| 确认计划按钮 | 隐藏 | 显示（仅 draft） | 显示（仅 draft） | 显示（仅 draft） | 显示（仅 draft） |
| 提出异议按钮 | 隐藏 | 显示（仅 draft） | 显示（仅 draft） | 显示（仅 draft） | 显示（仅 draft） |
| 更多下拉 | 显示 | 显示 | 显示 | 显示 | 显示 |
| 变更记录按钮 | 隐藏 | 显示（非 draft） | 显示（非 draft） | 显示（非 draft） | 显示（非 draft） |
| 新建任务按钮（空状态） | 显示 | 显示 | 显示 | 显示 | 显示 |
| 分类筛选 | 显示 | 显示 | 显示 | 显示 | 显示 |
| 任务表 | 显示 | 显示 | 显示 | 显示 | 显示 |

**说明**：
- 销售角色：设计稿没有明确销售是否能看到「我的计划」页签。按现有 MyWorkView 逻辑，销售也能访问该页面。**本任务保持现状**（销售能看到计划页签），但确认计划、提出异议按钮对销售隐藏（销售没有自己的月度计划）。
- BOSS 角色：现有逻辑 BOSS 请求全部任务（不带 owner 参数）。**本任务保持现状**，BOSS 在「任务」页签看到全部任务，在「计划」页签看到自己的计划（getMyPlan 始终是「我的」计划）。

## 6 业务规则与边界情况

1. **月份切换**：月份变化时，计划页签和任务页签的数据都要重新加载。现有 `watch(month, load)` 逻辑保留。
2. **计划状态**：`draft` 显示「确认计划」和「提出异议」；`confirmed` 和 `locked` 显示「变更记录」文字按钮，不显示确认/异议按钮。
3. **确认计划**：必须二次确认（confirmAction），确认后调用 `confirmPlan(month)`，成功后刷新数据。
4. **提出异议**：异议内容必填，至少 10 字（沿用现有 PlanActions 的校验规则）。
5. **负荷着色**：< 80% 绿，80%–100% 琥珀，> 100% 红。
6. **空计划**：`plan === null` 时显示空状态，不显示指标卡、状态条、任务表。
7. **加载失败**：显示错误提示 + 重试按钮，点击重试重新调用 `load()`。
8. **并发**：确认计划或提交异议时，按钮显示 loading 状态，防止重复提交。
9. **已取消任务**：任务表中已取消的任务，任务名称加删除线、灰色显示（设计稿 `.is-cancelled` 样式）。
10. **BOSS 视图**：BOSS 在「任务」页签显示全部任务（不带 owner 参数），在「计划」页签显示自己的计划。

## 7 必须新增或更新的测试用例清单

### 7.1 MyPlanTab.spec.ts（新建）

```ts
describe('MyPlanTab', () => {
  it('加载中显示骨架屏', async () => {
    // 前置：getMyPlan 返回 pending Promise
    // 触发：mount 组件
    // 断言：wrapper.find('.el-skeleton').exists() 为 true
  });

  it('加载失败显示错误提示和重试按钮', async () => {
    // 前置：getMyPlan mockRejectedValue(new ApiError('加载失败'))
    // 触发：mount 组件，await flushPromises
    // 断言：wrapper.text() 包含 '加载失败'；点击重试按钮后 getMyPlan 再次被调用
  });

  it('无计划时显示空状态', async () => {
    // 前置：getMyPlan mockResolvedValue(null)
    // 触发：mount 组件，await flushPromises
    // 断言：wrapper.text() 包含 '本月还没有计划'；wrapper.find('.el-empty').exists() 为 true
  });

  it('draft 状态显示确认计划和提出异议按钮', async () => {
    // 前置：getMyPlan mockResolvedValue({ status: 'draft', ... })
    // 触发：mount 组件，await flushPromises
    // 断言：wrapper.text() 包含 '确认计划' 和 '提出异议'
  });

  it('confirmed 状态不显示确认计划按钮，显示变更记录', async () => {
    // 前置：getMyPlan mockResolvedValue({ status: 'confirmed', ... })
    // 触发：mount 组件，await flushPromises
    // 断言：wrapper.text() 不包含 '确认计划'；包含 '变更记录'
  });

  it('点击确认计划打开二次确认，确认后调用 confirmPlan', async () => {
    // 前置：getMyPlan mockResolvedValue({ status: 'draft', month: '2026-12', ... })；confirmAction mockResolvedValue(true)；confirmPlan mockResolvedValue(undefined)
    // 触发：点击「确认计划」按钮，await flushPromises
    // 断言：confirmAction 被调用；confirmPlan 被调用，参数为 '2026-12'；emit('confirmed') 被触发
  });

  it('点击确认计划后取消二次确认，不调用 confirmPlan', async () => {
    // 前置：confirmAction mockResolvedValue(false)
    // 触发：点击「确认计划」按钮，await flushPromises
    // 断言：confirmPlan 未被调用
  });

  it('提出异议校验至少 10 字', async () => {
    // 前置：getMyPlan mockResolvedValue({ status: 'draft', ... })
    // 触发：点击「提出异议」按钮，在 textarea 输入 '太短'，点击「提交」
    // 断言：wrapper.text() 包含 '至少 10 个字'；objectPlan 未被调用
  });

  it('提出异议提交成功调用 objectPlan 并 emit', async () => {
    // 前置：objectPlan mockResolvedValue(undefined)
    // 触发：点击「提出异议」，输入 '任务分配与目标不一致，需要重新评估'，点击「提交」，await flushPromises
    // 断言：objectPlan 被调用，参数为 ('2026-12', '任务分配与目标不一致，需要重新评估')；emit('objected') 被触发
  });

  it('分类筛选过滤任务表', async () => {
    // 前置：getMyPlan mockResolvedValue({ tasks: [{ category: '支持', ... }, { category: '研发交付', ... }] })
    // 触发：点击「支持」分段按钮
    // 断言：任务表只显示 category 为 '支持' 的任务
  });

  it('负荷率着色：低于 80% 绿色，80-100% 琥珀，超过 100% 红色', async () => {
    // 前置：分别 mock loadRate 为 50、90、120
    // 触发：mount 组件，await flushPromises
    // 断言：检查负荷条 class 或颜色
  });
});
```

### 7.2 MyWorkView.spec.ts（更新）

保留现有测试意图，更新选择器和断言：

```ts
describe('MyWorkView', () => {
  it('加载计划与任务，页签切换，月份切换重新加载', async () => {
    // 保留原有断言意图
    // 更新：页签切换用 el-tabs 的 tab 点击
    // 断言：默认显示「计划」页签；点击「任务」页签后显示任务列表
  });

  it('BOSS 角色请求全部任务且显示 BOSS 视图提示', async () => {
    // 保留原有断言意图
    // 更新：BOSS 视图提示在「任务」页签里
  });

  it('工程师角色请求我的任务且不显示 BOSS 视图提示', async () => {
    // 保留原有断言意图
  });
});
```

**测试注意事项**：
- Element Plus 组件在 jsdom 里需要 `global.plugins` 加 `ElementPlus`（`import ElementPlus from 'element-plus'`）
- `el-dialog` 会 teleport 到 body，测试用 `attachTo: document.body` 并从 `document.body` 查元素，或 `global.stubs` 给 teleport 打桩
- `confirmAction` 和 `confirmDanger` 用 `vi.mock('@/utils/confirm')` 替换
- 不得用 skip/only/todo

## 8 明确不准动的地方

1. **不改后端接口、请求参数、返回字段**。`getMyPlan`、`confirmPlan`、`objectPlan`、`listTasks` 的签名和调用方式不变。
2. **不改 TaskList.vue、TaskBoard.vue**。任务页签的内容原样保留。
3. **不删 PlanActions.vue、LoadBar.vue、WipHint.vue**。这些组件文件保留，别的页面可能还在用。
4. **不改路由、stores、AppShell、apps/api、packages/shared**。
5. **不改 styles/tokens.css**。颜色只用 CSS 变量，不写硬编码色值。
6. **不引入新的组件库**。只用 Element Plus（已在 main.ts 全量注册）。
7. **不直接 fetch**。所有 HTTP 只走 `apps/web/src/api/*.ts`。
8. **不用 window.prompt / window.confirm / window.alert**。确认类弹窗用 `confirmAction` / `confirmDanger`，需要填写内容的弹窗用 `el-dialog` + `el-form`。
9. **不编造 API 没有的数据字段**。设计稿里有但 API 没有的字段（A 目标、A 计划分、文档最低、社区维护、非计分占比、版本号、变更说明、校验提示），对应区块不显示，写进 concerns。

## 9 DoD（每条可直接对照代码或命令判定）

1. `MyWorkView.vue` 外层使用 `el-tabs`，包含「计划」和「任务」两个 `el-tab-pane`，默认选中「计划」。
2. 「计划」页签渲染 `MyPlanTab` 组件；「任务」页签保留现有任务列表内容（TaskList、TaskBoard、快捷筛选、BOSS 提示等）。
3. `MyPlanTab.vue` 存在，包含：页头（标题 + 月份选择 + 更多下拉 + 确认计划/变更记录按钮）、计划状态条、指标卡（容量/已排/缓冲余额、负荷%）、分类筛选、任务表、提出异议对话框、空状态。
4. `MyPlanTab.vue` 中不再 import `BaseButton`、`BaseModal`、`BaseTag`、`FormTextarea`、`Tabs` 等手写组件；改用 `el-button`、`el-dialog`、`el-tag`、`el-form`、`el-input`、`el-table`、`el-empty`、`el-skeleton`、`el-alert`、`el-dropdown`、`el-date-picker` 等 Element Plus 组件。
5. `MyWorkView.vue` 中不再 import `PlanActions`、`LoadBar`、`WipHint`。
6. 确认计划使用 `confirmAction`（从 `@/utils/confirm` 导入），不用 `window.confirm`。
7. 提出异议使用 `el-dialog` + `el-form`，校验「至少 10 字」，调用 `objectPlan(month, reason)`。
8. 负荷着色规则：`loadRate < 80` 绿色，`80 <= loadRate <= 100` 琥珀，`loadRate > 100` 红色。
9. 空状态：`plan === null` 时显示 `el-empty`，文案「本月还没有计划，先新建一个任务吧」，按钮「新建任务」。
10. 加载中：`loading === true` 时显示 `el-skeleton`。
11. 错误：`error !== ''` 时显示 `el-alert type="error"` + 重试按钮。
12. 权限：销售角色不显示「确认计划」「提出异议」按钮；非 draft 状态不显示「确认计划」「提出异议」，显示「变更记录」。
13. 测试：`MyPlanTab.spec.ts` 存在，覆盖加载/错误/空/有数据四态、确认计划、提出异议、分类筛选、负荷着色；`MyWorkView.spec.ts` 更新后保留原有测试意图（加载、BOSS 视图、工程师视图），新增页签切换测试。
14. 所有测试通过：`pnpm test` 无失败。
15. 无 TypeScript 错误：`pnpm typecheck` 通过。
16. 无 lint 错误：`pnpm lint` 通过。
17. 不修改 `api/plans.ts`、`api/tasks.ts`、`TaskList.vue`、`TaskBoard.vue`、`PlanActions.vue`、`LoadBar.vue`、`WipHint.vue`、`styles/tokens.css`、路由、stores、AppShell。
18. 颜色只用 CSS 变量（`var(--xxx)`），不写硬编码色值（如 `#4f46e5`、`rgb(79, 70, 229)`）。
19. 不直接 fetch，所有 HTTP 走 `api/*.ts`。
20. 不用 `window.prompt` / `window.confirm` / `window.alert`。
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

### docs/design/P-03-my-plan/index.html
```
<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>我的计划 · 研发工作台</title>
<style>
  :root {
    --bg: #f8fafc;
    --surface: #ffffff;
    --text: #18181b;
    --text-2: #71717a;
    --text-3: #3f3f46;
    --line: #e4e4e7;
    --line-soft: #f4f4f5;
    --head: #f1f5f9;
    --accent: #4f46e5;
    --accent-hover: #4338ca;
    --accent-soft: #eef2ff;
    --accent-on: #ffffff;
    --danger: #dc2626;
    --danger-hover: #b91c1c;
    --danger-soft: #fef2f2;
    --ok: #16a34a;
    --ok-soft: #f0fdf4;
    --warn: #d97706;
    --warn-soft: #fffbeb;
    --warn-line: #fde68a;
    --warn-text: #92400e;
    --info: #2563eb;
    --draft: #71717a;
    --idle: #64748b;
    --radius: 8px;
    --radius-lg: 12px;
    --sidebar: 216px;
    --topbar: 56px;
    --font: Inter, "PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif;
    --fast: 160ms;
    --ease: cubic-bezier(0.2, 0, 0, 1);
    --shadow-pop: 0 8px 24px rgba(24, 24, 27, 0.08);
    --shadow-dlg: 0 16px 40px rgba(24, 24, 27, 0.16);
  }

  *, *::before, *::after { box-sizing: border-box; }
  [hidden] { display: none !important; }
  html { color-scheme: light; }
  html, body { margin: 0; padding: 0; }
  body {
    background: #e4e4e7;
    color: var(--text);
    font-family: var(--font);
    font-size: 14px;
    line-height: 1.5;
    -webkit-font-smoothing: antialiased;
  }
  button, input, select, textarea { font-family: inherit; font-size: 14px; color: inherit; }
  button { cursor: pointer; }
  :focus { outline: none; }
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
  .skip {
    position: absolute;
    left: 12px;
    top: -40px;
    z-index: 80;
    background: #fff;
    color: var(--text);
    padding: 8px 12px;
    border-radius: var(--radius);
  }
  .skip:focus { top: 8px; }

  .ico { width: 16px; height: 16px; flex: 0 0 16px; display: block; }
  .ico use { pointer-events: none; }

  .board-kicker {
    max-width: 1440px;
    margin: 28px auto 8px;
    padding: 0 16px;
    color: #3f3f46;
    font-size: 13px;
    line-height: 1.5;
  }
  .board-kicker strong { font-weight: 600; color: #18181b; }

  .app {
    display: flex;
    min-height: 100vh;
    background: var(--bg);
    color: var(--text);
  }
  .sidebar {
    width: var(--sidebar);
    flex: 0 0 var(--sidebar);
    background: var(--surface);
    border-right: 1px solid var(--line);
    position: sticky;
    top: 0;
    height: 100vh;
    overflow: auto;
    padding: 0 8px 24px;
  }
  .brand {
    height: var(--topbar);
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 0 8px;
  }
  .brand-mark {
    width: 28px;
    height: 28px;
    border-radius: 8px;
    background: var(--accent);
    color: var(--accent-on);
    display: grid;
    place-items: center;
    font-size: 13px;
    font-weight: 600;
    flex: 0 0 28px;
  }
  .brand-text { display: flex; flex-direction: column; min-width: 0; }
  .brand-name { font-size: 14px; font-weight: 600; line-height: 1.3; color: var(--text); }
  .brand-sub { font-size: 12px; line-height: 1.3; color: var(--text-2); }
  .nav-group {
    margin: 16px 8px 4px;
    font-size: 12px;
    line-height: 1.4;
    color: var(--text-2);
  }
  .nav-item {
    width: 100%;
    min-height: 36px;
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 6px 8px;
    margin: 2px 0;
    border: 0;
    border-radius: var(--radius);
    background: transparent;
    color: var(--text-3);
    text-align: left;
    line-height: 1.4;
  }
  .nav-item:hover { background: var(--head); color: var(--text); }
  .nav-item.is-active { background: var(--accent-soft); color: var(--accent); font-weight: 600; }
  .nav-label { min-width: 0; }

  .main-col { flex: 1; min-width: 0; display: flex; flex-direction: column; }
  .topbar {
    height: var(--topbar);
    flex: 0 0 var(--topbar);
    background: var(--surface);
    border-bottom: 1px solid var(--line);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 0 16px 0 8px;
    position: sticky;
    top: 0;
    z-index: 20;
  }
  .topbar-left, .topbar-right { display: flex; align-items: center; gap: 8px; min-width: 0; }
  .crumb { display: flex; align-items: center; gap: 6px; min-width: 0; color: var(--text-2); font-size: 14px; }
  .crumb-current { color: var(--text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .icon-btn {
    width: 32px;
    height: 32px;
    display: grid;
    place-items: center;
    border: 0;
    border-radius: var(--radius);
    background: transparent;
    color: var(--text-3);
    position: relative;
  }
  .icon-btn:hover { background: var(--head); color: var(--text); }
  .dot-badge {
    position: absolute;
    top: 6px;
    right: 6px;
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--danger);
    box-shadow: 0 0 0 2px #fff;
  }
  .user-chip { display: flex; align-items: center; gap: 8px; padding-left: 8px; }
  .avatar {
    width: 28px;
    height: 28px;
    border-radius: 50%;
    background: var(--accent);
    color: #fff;
    display: grid;
    place-items: center;
    font-size: 12px;
    font-weight: 600;
    flex: 0 0 28px;
  }
  .user-lines { display: flex; flex-direction: column; line-height: 1.25; }
  .user-name { font-size: 14px; font-weight: 600; }
  .user-role { font-size: 12px; color: var(--text-2); }

  .popover {
    position: absolute;
    top: calc(100% + 6px);
    right: 16px;
    width: min(320px, calc(100vw - 32px));
    background: #fff;
    border: 1px solid var(--line);
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-pop);
    z-index: 30;
    padding: 8px;
  }
  .popover h2 { margin: 4px 8px 8px; font-size: 14px; font-weight: 600; }
  .msg {
    width: 100%;
    display: flex;
    flex-direction: column;
    gap: 2px;
    text-align: left;
    border: 0;
    background: transparent;
    border-radius: var(--radius);
    padding: 8px;
  }
  .msg:hover { background: var(--head); }
  .msg.is-read .msg-title { color: var(--text-2); font-weight: 400; }
  .msg-title { font-size: 14px; font-weight: 600; color: var(--text); }
  .msg-meta { font-size: 12px; color: var(--text-2); }

  .content { padding: 24px; }
  .page-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 16px;
  }
  .page-title-row { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
  h1 {
    margin: 0;
    font-size: 20px;
    line-height: 1.3;
    font-weight: 600;
    letter-spacing: -0.02em;
  }
  .lede {
    margin: 6px 0 0;
    max-width: 68ch;
    color: var(--text-2);
    font-size: 14px;
    line-height: 1.6;
  }
  .head-actions { display: flex; align-items: center; gap: 8px; flex: 0 0 auto; position: relative; }

  .btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    min-height: 32px;
    padding: 6px 14px;
    border-radius: var(--radius);
    border: 1px solid transparent;
    background: transparent;
    line-height: 1.3;
    white-space: nowrap;
    transition: background-color var(--fast) var(--ease), border-color var(--fast) var(--ease), color var(--fast) var(--ease);
  }
  .btn-primary { background: var(--accent); color: var(--accent-on); border-color: var(--accent); }
  .btn-primary:hover { background: var(--accent-hover); border-color: var(--accent-hover); }
  .btn-default { background: #fff; color: var(--text); border-color: var(--line); }
  .btn-default:hover { border-color: var(--accent); color: var(--accent); }
  .btn-text { color: var(--accent); padding-inline: 8px; }
  .btn-text:hover { background: var(--accent-soft); }
  .btn-danger { background: var(--danger); color: #fff; border-color: var(--danger); }
  .btn-danger:hover { background: var(--danger-hover); border-color: var(--danger-hover); }
  .btn-danger-text { color: var(--danger); padding-inline: 8px; }
  .btn-danger-text:hover { background: var(--danger-soft); }

  .month-btn { min-width: 128px; justify-content: space-between; }
  .menu {
    position: absolute;
    top: calc(100% + 4px);
    right: 0;
    min-width: 180px;
    background: #fff;
    border: 1px solid var(--line);
    border-radius: var(--radius);
    box-shadow: var(--shadow-pop);
    padding: 4px;
    z-index: 40;
  }
  .menu.is-fixed { position: fixed; top: auto; right: auto; }
  .menu button {
    display: flex;
    width: 100%;
    text-align: left;
    background: none;
    border: 0;
    border-radius: 6px;
    padding: 8px 10px;
    min-height: 32px;
    color: var(--text);
  }
  .menu button:hover { background: var(--head); }
  .menu button.danger { color: var(--danger); }
  .menu button.danger:hover { background: var(--danger-soft); color: var(--danger); }
  .menu button[aria-selected="true"] { background: var(--accent-soft); color: var(--accent); font-weight: 600; }

  .tabs {
    display: flex;
    gap: 4px;
    margin-top: 16px;
    border-bottom: 1px solid var(--line);
  }
  .tab {
    appearance: none;
    background: none;
    border: 0;
    border-bottom: 2px solid transparent;
    margin-bottom: -1px;
    padding: 8px 12px;
    min-height: 36px;
    color: var(--text-2);
    border-radius: 0;
  }
  .tab:hover { color: var(--text); }
  .tab[aria-selected="true"] { color: var(--accent); border-bottom-color: var(--accent); font-weight: 600; }

  .status-line {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    margin-top: 16px;
    padding: 12px 14px;
    background: #fff;
    border: 1px solid var(--line);
    border-radius: var(--radius-lg);
  }
  .status-line p { margin: 0; color: var(--text-3); }
  .pill {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    flex: 0 0 auto;
    min-height: 24px;
    padding: 2px 8px;
    border-radius: 999px;
    background: var(--warn-soft);
    color: var(--warn-text);
    border: 1px solid var(--warn-line);
    font-size: 12px;
    font-weight: 600;
    line-height: 1.4;
  }
  .pill.is-lock { background: var(--ok-soft); color: #166534; border-color: #bbf7d0; }
  .pill-dot { width: 6px; height: 6px; border-radius: 50%; background: currentColor; }

  .metrics {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 12px;
    margin-top: 12px;
  }
  .metric {
    background: #fff;
    border: 1px solid var(--line);
    border-radius: var(--radius-lg);
    padding: 14px 16px;
    min-width: 0;
  }
  .metric-label { display: block; font-size: 12px; color: var(--text-2); margin-bottom: 8px; }
  .pair { display: flex; gap: 16px; }
  .stat { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
  .stat-k { font-size: 12px; color: var(--text-2); }
  .stat-v {
    font-size: clamp(20px, 2vw, 26px);
    line-height: 1.2;
    font-weight: 600;
    letter-spacing: -0.02em;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
  .unit { font-size: 12px; font-weight: 500; color: var(--text-2); letter-spacing: 0; margin-left: 2px; }
  .metric-note { display: block; margin-top: 8px; font-size: 12px; color: var(--text-2); }
  .bar {
    margin-top: 10px;
    height: 8px;
    border-radius: 999px;
    background: var(--head);
    overflow: hidden;
  }
  .bar-fill { display: block; height: 100%; border-radius: inherit; width: 0; }
  .bar-fill.is-ok { background: var(--ok); }
  .bar-fill.is-warn { background: var(--warn); }
  .bar-fill.is-over { background: var(--danger); }
  .load-row { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; }
  .load-flag { font-size: 12px; font-weight: 600; }
  .load-flag.is-ok { color: #166534; }
  .load-flag.is-warn { color: var(--warn-text); }
  .load-flag.is-over { color: var(--danger); }
  .mini-rows { display: flex; flex-direction: column; gap: 6px; }
  .mini-row { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; }
  .mini-row b { font-weight: 600; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .flag-bad { color: var(--warn-text); font-weight: 600; font-size: 12px; }
  .flag-ok { color: #166534; font-weight: 600; font-size: 12px; }

  .alert {
    margin-top: 12px;
    background: var(--warn-soft);
    border: 1px solid var(--warn-line);
    border-radius: var(--radius);
    padding: 10px 14px;
    color: var(--warn-text);
  }
  .alert-title {
    display: flex;
    align-items: center;
    gap: 6px;
    font-weight: 600;
    margin-bottom: 4px;
  }
  .alert-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 4px 0;
  }
  .alert-item span { min-width: 0; }
  .linkish {
    background: none;
    border: 0;
    padding: 0;
    color: var(--accent);
    font-weight: 600;
    white-space: nowrap;
    text-decoration: underline;
    text-underline-offset: 2px;
  }
  .linkish:hover { color: var(--accent-hover); }

  .toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-top: 16px;
    flex-wrap: wrap;
  }
  .seg {
    display: inline-flex;
    flex-wrap: wrap;
    border: 1px solid var(--line);
    border-radius: var(--radius);
    background: #fff;
    overflow: hidden;
  }
  .seg button {
    appearance: none;
    background: #fff;
    border: 0;
    border-right: 1px solid var(--line);
    min-height: 32px;
    padding: 4px 10px;
    color: var(--text-3);
  }
  .seg button:last-child { border-right: 0; }
  .seg button:hover { color: var(--text); background: var(--head); }
  .seg button[aria-pressed="true"] { background: var(--accent-soft); color: var(--accent); font-weight: 600; }

  .table-card {
    margin-top: 8px;
    background: #fff;
    border: 1px solid var(--line);
    border-radius: var(--radius-lg);
    overflow: hidden;
  }
  .table-wrap { overflow-x: auto; }
  table { width: 100%; border-collapse: collapse; min-width: 880px; }
  th, td { text-align: left; padding: 8px 12px; vertical-align: middle; }
  th {
    background: var(--head);
    color: #3f3f46;
    font-size: 12px;
    font-weight: 600;
    line-height: 1.4;
    white-space: nowrap;
  }
  td { border-top: 1px solid var(--line-soft); min-height: 40px; }
  tbody tr:hover td { background: #f8fafc; }
  tr.week th {
    background: #f8fafc;
    color: var(--text-3);
    font-size: 12px;
    border-top: 1px solid var(--line);
    text-align: left;
  }
  tr.week:hover th { background: #f8fafc; }
  .num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .task-name { display: block; font-weight: 600; line-height: 1.4; }
  .task-sub { display: block; margin-top: 2px; color: var(--text-2); font-size: 12px; line-height: 1.4; }
  tr.is-cancelled .task-name { text-decoration: line-through; color: var(--text-2); font-weight: 500; }
  .tag {
    display: inline-flex;
    align-items: center;
    min-height: 22px;
    padding: 0 6px;
    border-radius: 4px;
    background: #f4f4f5;
    color: var(--text-3);
    font-size: 12px;
    line-height: 1.4;
    white-space: nowrap;
  }
  .tag-p0 { background: #fef2f2; color: #991b1b; }
  .tag-p1 { background: #fff7ed; color: #9a3412; }
  .tag-p2 { background: #f4f4f5; color: #3f3f46; }
  .tag-type { background: var(--accent-soft); color: #3730a3; }
  .status { display: inline-flex; align-items: center; gap: 6px; white-space: nowrap; }
  .status i {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    flex: 0 0 8px;
    display: block;
  }
  .s-draft { background: #a1a1aa; }
  .s-idle { background: #64748b; }
  .s-run { background: var(--info); }
  .s-block { background: var(--danger); }
  .s-review { background: var(--warn); }
  .s-done { background: var(--ok); }
  .s-cancel { background: #a1a1aa; }
  .ops { position: relative; text-align: right; width: 72px; }
  .table-foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 8px 12px;
    border-top: 1px solid var(--line);
    color: var(--text-2);
    font-size: 13px;
  }
  .inline-empty { padding: 28px 16px; text-align: center; color: var(--text-2); }

  .empty {
    min-height: 420px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    gap: 8px;
    padding: 32px 16px;
  }
  .empty-icon {
    width: 64px;
    height: 64px;
    border-radius: 50%;
    background: var(--head);
    color: var(--text-2);
    display: grid;
    place-items: center;
    margin-bottom: 4px;
  }
  .empty-icon .ico { width: 28px; height: 28px; }
  .empty p { margin: 0; color: var(--text-2); max-width: 36ch; }
  .empty .btn { margin-top: 8px; }

  .skel { margin-top: 16px; display: flex; flex-direction: column; gap: 12px; }
  .skel-bar, .skel-card {
    background: linear-gradient(90deg, #eee 0%, #f8f8f8 50%, #eee 100%);
    background-size: 200% 100%;
    animation: sk 1.1s linear infinite;
    border-radius: var(--radius);
  }
  .skel-bar { height: 16px; }
  .skel-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; }
  .skel-card { height: 92px; border-radius: var(--radius-lg); }
  @keyframes sk { to { background-position: -200% 0; } }

  .toast {
    margin-bottom: 12px;
    padding: 10px 12px;
    background: #fff;
    border: 1px solid var(--line);
    border-left: 3px solid var(--accent);
    border-radius: var(--radius);
    box-shadow: var(--shadow-pop);
  }

  .placeholder {
    margin-top: 24px;
    background: #fff;
    border: 1px solid var(--line);
    border-radius: var(--radius-lg);
    padding: 28px;
    max-width: 640px;
  }
  .placeholder h2 { margin: 0 0 8px; font-size: 18px; }
  .placeholder p { margin: 0 0 16px; color: var(--text-2); }

  dialog {
    padding: 0;
    border: none;
    border-radius: var(--radius-lg);
    background: #fff;
    color: var(--text);
    width: min(480px, calc(100vw - 32px));
    box-shadow: var(--shadow-dlg);
  }
  dialog:not([open]) { display: none !important; }
  dialog::backdrop { background: rgba(24, 24, 27, 0.45); }
  .dlg-wide { width: min(560px, calc(100vw - 32px)); }
  .dlg-hd, .dlg-ft {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 14px 16px;
  }
  .dlg-hd { border-bottom: 1px solid var(--line); }
  .dlg-hd h2 { margin: 0; font-size: 16px; line-height: 1.4; font-weight: 600; }
  .dlg-bd { padding: 16px; display: flex; flex-direction: column; gap: 8px; }
  .dlg-bd p { margin: 0; }
  .dlg-ft { border-top: 1px solid var(--line); justify-content: flex-end; }
  .field { display: flex; flex-direction: column; gap: 6px; }
  .field-row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  label .req { color: var(--danger); }
  textarea, input[type="text"], input[type="number"], input[type="date"], select {
    width: 100%;
    min-height: 32px;
    padding: 8px 10px;
    border: 1px solid var(--line);
    border-radius: var(--radius);
    background: #fff;
    line-height: 1.4;
  }
  textarea { min-height: 120px; resize: vertical; line-height: 1.5; }
  textarea:hover, input:hover, select:hover { border-color: #c4c4cc; }
  textarea:focus, input:focus, select:focus { border-color: var(--accent); outline: 2px solid transparent; box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.15); }
  .field-error { margin: 0; color: var(--danger); font-size: 13px; }
  .hint { margin: 0; color: var(--text-2); font-size: 13px; }
  pre.export {
    margin: 0;
    padding: 12px;
    background: var(--head);
    border-radius: var(--radius);
    font-family: ui-monospace, "SF Mono", Menlo, Consolas, monospace;
    font-size: 12px;
    line-height: 1.5;
    white-space: pre-wrap;
    max-height: 320px;
    overflow: auto;
  }
  .log { margin: 0; padding-left: 18px; }
  .log li { margin: 6px 0; }
  .log small { display: block; color: var(--text-2); }

  .shot {
    max-width: 1440px;
    margin: 0 auto;
    background: var(--bg);
    border: 1px solid #d4d4d8;
    position: relative;
    overflow: hidden;
    height: 780px;
  }
  .shot.is-empty { height: auto; min-height: 760px; }
  .shot .app { min-height: 780px; height: 100%; }
  .shot.is-empty .app { min-height: 760px; height: auto; }
  .shot .sidebar { position: relative; height: auto; align-self: stretch; }
  .shot-mask {
    position: absolute;
    inset: 0;
    background: rgba(24, 24, 27, 0.45);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 24px;
    z-index: 5;
  }
  .fake-dlg {
    width: min(480px, 100%);
    background: #fff;
    color: var(--text);
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-dlg);
  }

  .design-notes {
    max-width: 1440px;
    margin: 8px auto 40px;
    padding: 8px 16px 0;
    color: #52525b;
    font-size: 13px;
    line-height: 1.6;
  }
  .design-notes ol { margin: 4px 0 0; padding-left: 18px; }
  .design-notes li { margin: 2px 0; }

  .app.is-collapsed { --sidebar: 64px; }
  .app.is-collapsed .brand-text,
  .app.is-collapsed .nav-group,
  .app.is-collapsed .nav-label { display: none; }
  .app.is-collapsed .brand, .app.is-collapsed .nav-item { justify-content: center; }
  .scrim { display: none; }

  @media (max-width: 1200px) {
    .metrics, .skel-grid { grid-template-columns: 1fr 1fr; }
  }
  @media (max-width: 1023px) {
    .sidebar {
      position: fixed;
      z-index: 40;
      transform: translateX(-105%);
      transition: transform var(--fast) var(--ease);
      height: 100vh;
    }
    .app.nav-open .sidebar { transform: none; }
    .app.nav-open .scrim { display: block; position: fixed; inset: 0; background: rgba(24, 24, 27, 0.45); z-index: 35; border: 0; }
    .content { padding: 16px; }
    .shot { height: auto; }
    .shot .sidebar { display: none; }
  }
  @media (max-width: 720px) {
    .metrics, .skel-grid, .field-row { grid-template-columns: 1fr; }
    .page-head { flex-direction: column; }
    .content { padding: 12px; }
    .user-lines { display: none; }
  }
  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after {
      animation: none !important;
      transition: none !important;
    }
  }
</style>
</head>
<body>
<a class="skip" href="#content">跳到计划内容</a>
<svg xmlns="http://www.w3.org/2000/svg" style="position:absolute;width:0;height:0" aria-hidden="true">
  <symbol id="i-grid" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></symbol>
  <symbol id="i-cal" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></symbol>
  <symbol id="i-users" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="3"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></symbol>
  <symbol id="i-plus" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></symbol>
  <symbol id="i-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.5 2.5L16 9.5"/></symbol>
  <symbol id="i-receipt" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12v18l-2-1.2L14 21l-2-1.2L10 21l-2-1.2L6 21V3z"/><path d="M9 8h6M9 12h6"/></symbol>
  <symbol id="i-award" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="9" r="5"/><path d="M8.5 13.5L7 21l5-2 5 2-1.5-7.5"/></symbol>
  <symbol id="i-life" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/><path d="M12 3v6M12 15v6M3 12h6M15 12h6"/></symbol>
  <symbol id="i-file" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M8 13h8M8 17h5"/></symbol>
  <symbol id="i-msg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M5 6h14v10H8l-3 3V6z"/></symbol>
  <symbol id="i-bell" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15z"/><path d="M10 19a2 2 0 0 0 4 0"/></symbol>
  <symbol id="i-panel" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/></symbol>
  <symbol id="i-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></symbol>
  <symbol id="i-more" viewBox="0 0 24 24" fill="currentColor"><circle cx="6" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="18" cy="12" r="1.4"/></symbol>
  <symbol id="i-alert" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17h.01"/></symbol>
  <symbol id="i-x" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></symbol>
</svg>

<p class="board-kicker"><strong>画板 1 · 主界面</strong>　郑雅琴 · 工程师 · 2026 年 11 月计划待确认。这一屏可以操作。</p>
<div class="app" id="app">
  <aside class="sidebar" aria-label="主导航">
    <div class="brand">
      <span class="brand-mark" aria-hidden="true">研</span>
      <span class="brand-text">
        <span class="brand-name">研发工作台</span>
        <span class="brand-sub">月度工作与积分</span>
      </span>
    </div>
    <div class="nav-group">工作</div>
    <button class="nav-item" type="button" data-nav="工作台" title="工作台"><svg class="ico" aria-hidden="true"><use href="#i-grid"></use></svg><span class="nav-label">工作台</span></button>
    <button class="nav-item is-active" type="button" data-nav="我的计划与任务" title="我的计划与任务"><svg class="ico" aria-hidden="true"><use href="#i-cal"></use></svg><span class="nav-label">我的计划与任务</span></button>
    <button class="nav-item" type="button" data-nav="团队计划" title="团队计划"><svg class="ico" aria-hidden="true"><use href="#i-users"></use></svg><span class="nav-label">团队计划</span></button>
    <button class="nav-item" type="button" data-action="create" title="新建任务"><svg class="ico" aria-hidden="true"><use href="#i-plus"></use></svg><span class="nav-label">新建任务</span></button>
    <div class="nav-group">审批与结算</div>
    <button class="nav-item" type="button" data-nav="验收中心" title="验收中心"><svg class="ico" aria-hidden="true"><use href="#i-check"></use></svg><span class="nav-label">验收中心</span></button>
    <button class="nav-item" type="button" data-nav="结算中心" title="结算中心"><svg class="ico" aria-hidden="true"><use href="#i-receipt"></use></svg><span class="nav-label">结算中心</span></button>
    <button class="nav-item" type="button" data-nav="我的积分与结算" title="我的积分与结算"><svg class="ico" aria-hidden="true"><use href="#i-award"></use></svg><span class="nav-label">我的积分与结算</span></button>
    <div class="nav-group">协作</div>
    <button class="nav-item" type="button" data-nav="支持中心" title="支持中心"><svg class="ico" aria-hidden="true"><use href="#i-life"></use></svg><span class="nav-label">支持中心</span></button>
    <button class="nav-item" type="button" data-nav="内容需求" title="内容需求"><svg class="ico" aria-hidden="true"><use href="#i-file"></use></svg><span class="nav-label">内容需求</span></button>
    <button class="nav-item" type="button" data-nav="工作建议" title="工作建议"><svg class="ico" aria-hidden="true"><use href="#i-msg"></use></svg><span class="nav-label">工作建议</span></button>
    <div class="nav-group">设置</div>
    <button class="nav-item" type="button" data-nav="消息中心" title="消息中心"><svg class="ico" aria-hidden="true"><use href="#i-bell"></use></svg><span class="nav-label">消息中心</span></button>
  </aside>
  <button class="scrim" type="button" data-action="close-nav" aria-label="关闭导航"></button>
  <div class="main-col">
    <header class="topbar">
      <div class="topbar-left">
        <button class="icon-btn" type="button" id="fold-btn" aria-expanded="true" aria-controls="app" title="折叠侧栏">
          <svg class="ico" aria-hidden="true"><use href="#i-panel"></use></svg>
          <span class="sr-only">折叠侧栏</span>
        </button>
        <nav class="crumb" aria-label="面包屑">
          <span>工作台</span>
          <span aria-hidden="true">/</span>
          <span>我的计划与任务</span>
          <span aria-hidden="true">/</span>
          <span class="crumb-current" id="crumb-current">我的计划</span>
        </nav>
      </div>
      <div class="topbar-right">
        <button class="icon-btn" type="button" id="bell-btn" aria-expanded="false" aria-controls="bell-panel">
          <svg class="ico" aria-hidden="true"><use href="#i-bell"></use></svg>
          <span class="dot-badge" id="bell-dot"></span>
          <span class="sr-only" id="bell-label">消息，有未读</span>
        </button>
        <div class="user-chip">
          <span class="avatar" aria-hidden="true">郑</span>
          <span class="user-lines">
            <span class="user-name">郑雅琴</span>
            <span class="user-role">工程师</span>
          </span>
        </div>
      </div>
    </header>
    <div class="popover" id="bell-panel" hidden>
      <h2>消息</h2>
      <div id="bell-list"></div>
    </div>
    <main class="content" id="content" tabindex="-1"></main>
  </div>
</div>

<p class="board-kicker"><strong>画板 2 · 确认计划</strong>　对话框保持打开，不需要点击。</p>
<section class="shot" inert aria-hidden="true">
  <div class="app">
    <aside class="sidebar">
      <div class="brand"><span class="brand-mark">研</span><span class="brand-text"><span class="brand-name">研发工作台</span><span class="brand-sub">月度工作与积分</span></span></div>
      <div class="nav-group">工作</div>
      <div class="nav-item"><svg class="ico"><use href="#i-grid"></use></svg><span class="nav-label">工作台</span></div>
      <div class="nav-item is-active"><svg class="ico"><use href="#i-cal"></use></svg><span class="nav-label">我的计划与任务</span></div>
      <div class="nav-item"><svg class="ico"><use href="#i-users"></use></svg><span class="nav-label">团队计划</span></div>
      <div class="nav-item"><svg class="ico"><use href="#i-plus"></use></svg><span class="nav-label">新建任务</span></div>
      <div class="nav-group">审批与结算</div>
      <div class="nav-item"><svg class="ico"><use href="#i-check"></use></svg><span class="nav-label">验收中心</span></div>
      <div class="nav-item"><svg class="ico"><use href="#i-receipt"></use></svg><span class="nav-label">结算中心</span></div>
      <div class="nav-item"><svg class="ico"><use href="#i-award"></use></svg><span class="nav-label">我的积分与结算</span></div>
      <div class="nav-group">协作</div>
      <div class="nav-item"><svg class="ico"><use href="#i-life"></use></svg><span class="nav-label">支持中心</span></div>
      <div class="nav-item"><svg class="ico"><use href="#i-file"></use></svg><span class="nav-label">内容需求</span></div>
      <div class="nav-item"><svg class="ico"><use href="#i-msg"></use></svg><span class="nav-label">工作建议</span></div>
      <div class="nav-group">设置</div>
      <div class="nav-item"><svg class="ico"><use href="#i-bell"></use></svg><span class="nav-label">消息中心</span></div>
    </aside>
    <div class="main-col">
      <header class="topbar">
        <div class="topbar-left">
          <span class="icon-btn" aria-hidden="true"><svg class="ico"><use href="#i-panel"></use></svg></span>
          <nav class="crumb"><span>工作台</span><span>/</span><span>我的计划与任务</span><span>/</span><span class="crumb-current">我的计划</span></nav>
        </div>
        <div class="topbar-right">
          <span class="icon-btn" aria-hidden="true"><svg class="ico"><use href="#i-bell"></use></svg><span class="dot-badge"></span></span>
          <span class="user-chip"><span class="avatar">郑</span><span class="user-lines"><span class="user-name">郑雅琴</span><span class="user-role">工程师</span></span></span>
        </div>
      </header>
      <div class="content">
        <div class="page-head">
          <div>
            <div class="page-title-row"><h1>我的计划</h1><span class="btn btn-default month-btn">2026-11 <svg class="ico"><use href="#i-chevron"></use></svg></span></div>
            <p class="lede">核对本月容量、校验和计划分。确认后即锁定。</p>
          </div>
          <div class="head-actions"><span class="btn btn-default">更多</span><span class="btn btn-primary">确认计划</span></div>
        </div>
        <div class="status-line"><span class="pill"><i class="pill-dot"></i>待确认 · 版本 v2</span><p>相对上一版，发票回传签名算法从 2.0 人天收束为 1.0，并标为阻塞。</p></div>
      </div>
    </div>
  </div>
  <div class="shot-mask">
    <div class="fake-dlg" role="document">
      <div class="dlg-hd"><h2>确认计划</h2><span class="icon-btn" aria-hidden="true"><svg class="ico"><use href="#i-x"></use></svg></span></div>
      <div class="dlg-bd">
        <p>确认后计划锁定，之后调整需走周期变更。</p>
        <p>将锁定郑雅琴 2026 年 11 月计划 v2，已排 18.5 人天。当前还有 2 条校验提示（负荷偏高、技术文档少 1 项），锁定后不能在本页直接改。</p>
      </div>
      <div class="dlg-ft"><span class="btn btn-default">取消</span><span class="btn btn-primary">确认锁定</span></div>
    </div>
  </div>
</section>

<p class="board-kicker"><strong>画板 3 · 提出异议</strong>　异议内容为必填，对话框保持打开。</p>
<section class="shot" inert aria-hidden="true">
  <div class="app">
    <aside class="sidebar">
      <div class="brand"><span class="brand-mark">研</span><span class="brand-text"><span class="brand-name">研发工作台</span><span class="brand-sub">月度工作与积分</span></span></div>
      <div class="nav-group">工作</div>
      <div class="nav-item is-active"><svg class="ico"><use href="#i-cal"></use></svg><span class="nav-label">我的计划与任务</span></div>
      <div class="nav-item"><svg class="ico"><use href="#i-plus"></use></svg><span class="nav-label">新建任务</span></div>
      <div class="nav-group">审批与结算</div>
      <div class="nav-item"><svg class="ico"><use href="#i-check"></use></svg><span class="nav-label">验收中心</span></div>
      <div class="nav-item"><svg class="ico"><use href="#i-receipt"></use></svg><span class="nav-label">结算中心</span></div>
      <div class="nav-group">协作</div>
      <div class="nav-item"><svg class="ico"><use href="#i-life"></use></svg><span class="nav-label">支持中心</span></div>
      <div class="nav-group">设置</div>
      <div class="nav-item"><svg class="ico"><use href="#i-bell"></use></svg><span class="nav-label">消息中心</span></div>
    </aside>
    <div class="main-col">
      <header class="topbar">
        <div class="topbar-left"><nav class="crumb"><span>工作台</span><span>/</span><span>我的计划与任务</span><span>/</span><span class="crumb-current">我的计划</span></nav></div>
        <div class="topbar-right"><span class="user-chip"><span class="avatar">郑</span><span class="user-lines"><span class="user-name">郑雅琴</span><span class="user-role">工程师</span></span></span></div>
      </header>
      <div class="content">
        <div class="page-head">
          <div><h1>我的计划</h1><p class="lede">异议提交给组长林建华，处理前计划仍是待确认。</p></div>
        </div>
      </div>
    </div>
  </div>
  <div class="shot-mask">
    <div class="fake-dlg" role="document">
      <div class="dlg-hd"><h2>提出异议</h2><span class="icon-btn" aria-hidden="true"><svg class="ico"><use href="#i-x"></use></svg></span></div>
      <div class="dlg-bd">
        <p class="hint">异议会交给组长林建华。计划在被处理前保持待确认，不会因此锁定。</p>
        <div class="field">
          <label>异议内容 <span class="req">*</span></label>
          <textarea readonly>第 2 周「订单中心幂等键补齐」和产线值班叠在一起，建议把值班挪到第 4 周，并补 1 项技术文档。</textarea>
        </div>
      </div>
      <div class="dlg-ft"><span class="btn btn-default">取消</span><span class="btn btn-primary">提交</span></div>
    </div>
  </div>
</section>

<p class="board-kicker"><strong>画板 4 · 空状态</strong>　2026-12 还没有计划。主按钮只出现在空状态里。</p>
<section class="shot is-empty" inert aria-hidden="true">
  <div class="app">
    <aside class="sidebar">
      <div class="brand"><span class="brand-mark">研</span><span class="brand-text"><span class="brand-name">研发工作台</span><span class="brand-sub">月度工作与积分</span></span></div>
      <div class="nav-group">工作</div>
      <div class="nav-item"><svg class="ico"><use href="#i-grid"></use></svg><span class="nav-label">工作台</span></div>
      <div class="nav-item is-active"><svg class="ico"><use href="#i-cal"></use></svg><span class="nav-label">我的计划与任务</span></div>
      <div class="nav-item"><svg class="ico"><use href="#i-users"></use></svg><span class="nav-label">团队计划</span></div>
      <div class="nav-item"><svg class="ico"><use href="#i-plus"></use></svg><span class="nav-label">新建任务</span></div>
      <div class="nav-group">审批与结算</div>
      <div class="nav-item"><svg class="ico"><use href="#i-check"></use></svg><span class="nav-label">验收中心</span></div>
      <div class="nav-item"><svg class="ico"><use href="#i-receipt"></use></svg><span class="nav-label">结算中心</span></div>
      <div class="nav-item"><svg class="ico"><use href="#i-award"></use></svg><span class="nav-label">我的积分与结算</span></div>
      <div class="nav-group">协作</div>
      <div class="nav-item"><svg class="ico"><use href="#i-life"></use></svg><span class="nav-label">支持中心</span></div>
      <div class="nav-item"><svg class="ico"><use href="#i-file"></use></svg><span class="nav-label">内容需求</span></div>
      <div class="nav-item"><svg class="ico"><use href="#i-msg"></use></svg><span class="nav-label">工作建议</span></div>
      <div class="nav-group">设置</div>
      <div class="nav-item"><svg class="ico"><use href="#i-bell"></use></svg><span class="nav-label">消息中心</span></div>
    </aside>
    <div class="main-col">
      <header class="topbar">
        <div class="topbar-left">
          <span class="icon-btn" aria-hidden="true"><svg class="ico"><use href="#i-panel"></use></svg></span>
          <nav class="crumb"><span>工作台</span><span>/</span><span>我的计划与任务</span><span>/</span><span class="crumb-current">我的计划</span></nav>
        </div>
        <div class="topbar-right">
          <span class="user-chip"><span class="avatar">郑</span><span class="user-lines"><span class="user-name">郑雅琴</span><span class="user-role">工程师</span></span></span>
        </div>
      </header>
      <div class="content">
        <div class="page-head">
          <div>
            <div class="page-title-row"><h1>我的计划</h1><span class="btn btn-default month-btn">2026-12 <svg class="ico"><use href="#i-chevron"></use></svg></span></div>
            <p class="lede">这个月还没有可确认的计划。</p>
          </div>
        </div>
        <div class="tabs"><span class="tab" style="color:var(--accent);border-bottom:2px solid var(--accent);font-weight:600">计划</span><span class="tab">任务</span></div>
        <div class="empty">
          <div class="empty-icon"><svg class="ico"><use href="#i-cal"></use></svg></div>
          <p>本月还没有计划，先新建一个任务吧</p>
          <span class="btn btn-primary">新建任务</span>
        </div>
      </div>
    </div>
  </div>
</section>

<footer class="design-notes">
  <div>设计说明（不属于产品界面）</div>
  <ol>
    <li>待确认时，页头只有一个主按钮「确认计划」；导出和版本差异收进「更多」，「提异议」是表格下的文字按钮。</li>
    <li>确认锁定后，主按钮撤下，改为文字按钮「变更记录」。锁定后不能在本页改日期或取消任务。</li>
    <li>取消计划项用红色字，并再经一次对话框确认。不使用浏览器自带的提示框。</li>
    <li>工程师视角不放驳回、代确认。没有权限的操作直接不出现，不用灰色禁用按钮占位。</li>
    <li>负荷按已排 ÷ 容量着色：低于 8
…（截断，原文 84371 字符）
```

### apps/web/src/components/tasks/PlanActions.vue
```
<script setup lang="ts">
import { computed, ref } from 'vue';
import BaseButton from '../base/BaseButton.vue';
import BaseModal from '../base/BaseModal.vue';
import BaseTag from '../base/BaseTag.vue';
import FormTextarea from '../form/FormTextarea.vue';
import { ApiError } from '../../api/client';
import { confirmPlan, objectPlan, type Plan } from '../../api/plans';

const props = withDefaults(
  defineProps<{
    plan: Plan | null;
    loading?: boolean;
  }>(),
  { loading: false },
);

const emit = defineEmits<{
  confirmed: [];
  objected: [];
  error: [message: string];
}>();

const submitting = ref(false);
const modalVisible = ref(false);
const reason = ref('');
const reasonError = ref('');

const isDraft = computed(() => props.plan?.status === 'draft');
const statusLabel = computed(() => {
  if (props.plan?.status === 'confirmed') return '已确认';
  if (props.plan?.status === 'locked') return '已锁定';
  return '草稿';
});

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '操作失败，请稍后重试';
}

async function handleConfirm(): Promise<void> {
  if (!props.plan || submitting.value) return;
  submitting.value = true;
  try {
    await confirmPlan(props.plan.month);
    emit('confirmed');
  } catch (cause) {
    emit('error', messageOf(cause));
  } finally {
    submitting.value = false;
  }
}

function openObjection(): void {
  reason.value = '';
  reasonError.value = '';
  modalVisible.value = true;
}

async function submitObjection(): Promise<void> {
  if (!props.plan || submitting.value) return;
  if ([...reason.value.trim()].length < 10) {
    reasonError.value = '异议原因至少 10 个字';
    return;
  }
  submitting.value = true;
  try {
    await objectPlan(props.plan.month, reason.value.trim());
    modalVisible.value = false;
    emit('objected');
  } catch (cause) {
    emit('error', messageOf(cause));
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <div class="plan-actions">
    <template v-if="plan">
      <BaseTag v-if="!isDraft" color="success">{{ statusLabel }}</BaseTag>
      <template v-else>
        <BaseButton
          type="button"
          variant="primary"
          size="sm"
          :loading="loading || submitting"
          @click="handleConfirm"
        >
          确认计划
        </BaseButton>
        <BaseButton
          type="button"
          variant="secondary"
          size="sm"
          :disabled="submitting"
          @click="openObjection"
        >
          提出异议
        </BaseButton>
      </template>
    </template>

    <BaseModal v-model:visible="modalVisible" title="提出计划异议" :footer="false">
      <FormTextarea
        v-model="reason"
        label="异议原因"
        :rows="4"
        required
        :error="reasonError"
      />
      <div class="plan-actions-modal-footer">
        <BaseButton type="button" variant="secondary" size="sm" @click="modalVisible = false">
          取消
        </BaseButton>
        <BaseButton
          type="button"
          variant="primary"
          size="sm"
          :loading="submitting"
          @click="submitObjection"
        >
          提交异议
        </BaseButton>
      </div>
    </BaseModal>
  </div>
</template>

<style scoped>
.plan-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.plan-actions-modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 12px;
}
</style>

```

### apps/web/src/components/tasks/LoadBar.vue
```
<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{
  loadRate: number;
}>();

const level = computed(() => {
  if (props.loadRate > 110) return 'danger';
  if (props.loadRate > 100) return 'warning';
  return 'success';
});
const width = computed(() => `${Math.min(100, Math.max(0, props.loadRate))}%`);
</script>

<template>
  <div class="load-bar" :class="`load-bar--${level}`">
    <div class="load-bar-head">
      <span class="load-bar-label">负荷率</span>
      <span class="load-bar-value">{{ loadRate.toFixed(1) }}%</span>
    </div>
    <div class="load-bar-track">
      <div class="load-bar-fill" :style="{ width }"></div>
    </div>
    <p v-if="loadRate > 110" class="load-bar-warning" role="alert">
      负荷率超过 110%
    </p>
  </div>
</template>

<style scoped>
.load-bar {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.load-bar-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 11px;
  color: var(--muted);
}

.load-bar-value {
  font-variant-numeric: tabular-nums;
  color: var(--fg);
}

.load-bar-track {
  height: 6px;
  border-radius: var(--radius-pill);
  background: var(--surface-3);
  overflow: hidden;
}

.load-bar-fill {
  height: 100%;
  border-radius: var(--radius-pill);
  background: var(--state-success);
  transition: width var(--motion) var(--ease);
}

.load-bar--warning .load-bar-fill {
  background: var(--state-warn);
}

.load-bar--danger .load-bar-fill {
  background: var(--state-danger);
}

.load-bar-warning {
  font-size: 10.5px;
  color: var(--state-danger);
}
</style>

```

### apps/web/src/components/tasks/WipHint.vue
```
<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{
  wip: number;
}>();

const message = computed(() => {
  if (props.wip > 3) {
    return '当前进行中任务超过 3 项，需确认';
  }
  if (props.wip > 2) {
    return '当前进行中任务超过 2 项，请关注';
  }
  return '';
});
</script>

<template>
  <p v-if="message" class="wip-hint" :class="{ 'wip-hint--strong': wip > 3 }" role="alert">
    {{ message }}
  </p>
</template>

<style scoped>
.wip-hint {
  padding: 7px 10px;
  border: 1px solid var(--warn-border);
  border-radius: var(--r-md);
  background: var(--warn-soft);
  color: var(--state-warn);
  font-size: 11px;
}

.wip-hint--strong {
  border-color: var(--danger-border);
  background: var(--danger-soft);
  color: var(--state-danger);
}
</style>

```

### apps/web/src/api/plans.ts
```
import { get, post } from './client';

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

interface PlanApiTask {
  id: number;
  title: string;
  category: string;
  status: string;
  plan_days: number;
}

interface PlanApiResponse {
  id: number | null;
  month: string;
  status: PlanStatus;
  load: {
    standardCapacity: number;
    plannedDays: number;
    loadRatePercent: number;
  };
  tasks: PlanApiTask[];
}

function toPlan(response: PlanApiResponse): Plan {
  return {
    id: response.id,
    month: response.month,
    status: response.status,
    load: {
      capacity: response.load.standardCapacity,
      plannedDays: response.load.plannedDays,
      loadRate: response.load.loadRatePercent,
    },
    tasks: response.tasks.map((task) => ({
      id: task.id,
      title: task.title,
      category: task.category,
      status: task.status,
      planDays: task.plan_days,
    })),
  };
}

export function getMyPlan(month: string): Promise<Plan> {
  return get<PlanApiResponse>('/plans/my', { query: { month } }).then(toPlan);
}

export function confirmPlan(month: string): Promise<unknown> {
  return post<unknown>('/plans/my/confirm', { body: { month } });
}

export function objectPlan(month: string, reason: string): Promise<unknown> {
  return post<unknown>('/plans/my/objection', {
    body: { month, scope: 'plan', reason },
  });
}

export interface TeamPlan {
  id: number;
  userId: number;
  userName: string;
  month: string;
  status: PlanStatus;
  plannedDays: number;
  loadRatePercent: number;
}

interface TeamPlanApiRow {
  id: number;
  user_id: number;
  user_name: string;
  month: string;
  status: PlanStatus;
  planned_days: number;
  load_rate_percent: number;
}

export async function getTeamPlans(month: string): Promise<TeamPlan[]> {
  const response = await get<{ items: TeamPlanApiRow[] }>('/plans/team', {
    query: { month },
  });
  return (response.items ?? []).map((row) => ({
    id: row.id,
    userId: row.user_id,
    userName: row.user_name,
    month: row.month,
    status: row.status,
    plannedDays: Number(row.planned_days ?? 0),
    loadRatePercent: Number(row.load_rate_percent ?? 0),
  }));
}

export interface TeamPlanTask {
  id: number;
  taskNo: string;
  title: string;
  ownerName: string;
  status: string;
  planDays: number;
  dueDate: string;
}

interface TeamTaskApiRow {
  id: number;
  task_no: string;
  title: string;
  owner_name: string;
  status: string;
  plan_days: number;
  due_date: string;
}

export async function getPlanTasks(month: string): Promise<TeamPlanTask[]> {
  const response = await get<{ items: TeamTaskApiRow[] }>('/tasks', {
    query: { month, page: 1, pageSize: 100, sort: 'due_date' },
  });
  return (response.items ?? []).map((row) => ({
    id: row.id,
    taskNo: row.task_no,
    title: row.title,
    ownerName: row.owner_name,
    status: row.status,
    planDays: Number(row.plan_days),
    dueDate: row.due_date,
  }));
}

export function lockPlan(planId: number): Promise<unknown> {
  return post<unknown>(`/plans/team/${planId}/lock`);
}

export interface PlanIssue {
  code: string;
  severity: string;
  message: string;
}

export async function validatePlan(planId: number): Promise<{
  hardBlocks: PlanIssue[];
  warnings: PlanIssue[];
  infos: PlanIssue[];
}> {
  return get(`/plans/team/${planId}/validate`);
}

```

### apps/web/src/api/tasks.ts
```
import { get, post } from './client';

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

## 你上一轮写入、当前工作树中的文件（在此基础上修改，输出时仍给整文件）
### apps/web/src/components/tasks/MyPlanTab.spec.ts
```
import { flushPromises, mount } from '@vue/test-utils';
import ElementPlus from 'element-plus';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { RoleCode } from '@rdw/shared';
import { ApiError } from '../../api/client';
import type { Plan } from '../../api/plans';

vi.mock('../../api/plans', () => ({
  getMyPlan: vi.fn(),
  confirmPlan: vi.fn(),
  objectPlan: vi.fn(),
}));

vi.mock('@/utils/confirm', () => ({
  confirmAction: vi.fn(),
  confirmDanger: vi.fn(),
}));

class ResizeObserverStub {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}
vi.stubGlobal('ResizeObserver', ResizeObserverStub);

import MyPlanTab from './MyPlanTab.vue';
import { confirmPlan, getMyPlan, objectPlan } from '../../api/plans';
import { confirmAction } from '@/utils/confirm';
import { createAppPinia } from '../../stores';
import { useSessionStore } from '../../stores/session';

const mockedPlan = vi.mocked(getMyPlan);
const mockedConfirmPlan = vi.mocked(confirmPlan);
const mockedObjectPlan = vi.mocked(objectPlan);
const mockedConfirmAction = vi.mocked(confirmAction);

function makePlan(overrides: Partial<Plan> = {}): Plan {
  return {
    id: 1,
    month: '2026-12',
    status: 'draft',
    load: { capacity: 19, plannedDays: 18.5, loadRate: 92.5 },
    tasks: [],
    ...overrides,
  } as Plan;
}

function createWrapper(roles: RoleCode[] = ['engineer']) {
  const pinia = createAppPinia();
  const session = useSessionStore(pinia);
  session.roles = roles;

  return mount(MyPlanTab, {
    props: { month: '2026-12' },
    global: {
      plugins: [pinia, ElementPlus],
      stubs: { teleport: true, transition: false },
    },
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedPlan.mockResolvedValue(makePlan());
  mockedConfirmPlan.mockResolvedValue(undefined);
  mockedObjectPlan.mockResolvedValue(undefined);
  mockedConfirmAction.mockResolvedValue(true);
});

describe('MyPlanTab', () => {
  it('加载中显示骨架屏', async () => {
    mockedPlan.mockReturnValue(new Promise(() => {}));

    const wrapper = createWrapper();

    expect(wrapper.find('.el-skeleton').exists()).toBe(true);
  });

  it('加载失败显示错误提示和重试按钮', async () => {
    mockedPlan.mockRejectedValue(
      new ApiError({ code: 'LOAD_FAILED', message: '加载失败', status: 500 }),
    );

    const wrapper = createWrapper();
    await flushPromises();

    expect(wrapper.text()).toContain('加载失败');

    const retryButton = wrapper
      .findAll('button')
      .find((button) => button.text().trim() === '重试');
    expect(retryButton).toBeTruthy();

    await retryButton!.trigger('click');
    await flushPromises();

    expect(mockedPlan).toHaveBeenCalledTimes(2);
  });

  it('无计划时显示空状态', async () => {
    mockedPlan.mockResolvedValue(null as unknown as Plan);

    const wrapper = createWrapper();
    await flushPromises();

    expect(wrapper.text()).toContain('本月还没有计划');
    expect(wrapper.find('.el-empty').exists()).toBe(true);
  });

  it('draft 状态显示确认计划和提出异议按钮', async () => {
    mockedPlan.mockResolvedValue(makePlan({ status: 'draft' }));

    const wrapper = createWrapper();
    await flushPromises();

    expect(wrapper.text()).toContain('确认计划');
    expect(wrapper.text()).toContain('提出异议');
  });

  it('confirmed 状态不显示确认计划按钮，显示变更记录', async () => {
    mockedPlan.mockResolvedValue(makePlan({ status: 'confirmed' }));

    const wrapper = createWrapper();
    await flushPromises();

    expect(wrapper.text()).not.toContain('确认计划');
    expect(wrapper.text()).toContain('变更记录');
  });

  it('点击确认计划打开二次确认，确认后调用 confirmPlan', async () => {
    mockedConfirmAction.mockResolvedValue(true);

    const wrapper = createWrapper();
    await flushPromises();

    const confirmButton = wrapper
      .findAll('button')
      .find((button) => button.text().trim() === '确认计划');
    await confirmButton!.trigger('click');
    await flushPromises();

    expect(mockedConfirmAction).toHaveBeenCalledWith(
      expect.stringContaining('确认后计划锁定'),
      expect.objectContaining({ title: '确认计划', confirmText: '确认锁定' }),
    );
    expect(mockedConfirmPlan).toHaveBeenCalledWith('2026-12');
    expect(wrapper.emitted('confirmed')).toBeTruthy();
  });

  it('点击确认计划后取消二次确认，不调用 confirmPlan', async () => {
    mockedConfirmAction.mockResolvedValue(false);

    const wrapper = createWrapper();
    await flushPromises();

    const confirmButton = wrapper
      .findAll('button')
      .find((button) => button.text().trim() === '确认计划');
    await confirmButton!.trigger('click');
    await flushPromises();

    expect(mockedConfirmPlan).not.toHaveBeenCalled();
  });

  it('提出异议校验至少 10 字', async () => {
    const wrapper = createWrapper();
    await flushPromises();

    const objectionButton = wrapper
      .findAll('button')
      .find((button) => button.text().trim() === '提出异议');
    await objectionButton!.trigger('click');
    await flushPromises();

    const textarea = wrapper.find('textarea');
    await textarea.setValue('太短');

    const submitButton = wrapper
      .findAll('button')
      .find((button) => button.text().trim() === '提交');
    await submitButton!.trigger('click');
    await flushPromises();

    expect(wrapper.text()).toContain('至少 10 个字');
    expect(mockedObjectPlan).not.toHaveBeenCalled();
  });

  it('提出异议提交成功调用 objectPlan 并 emit', async () => {
    const wrapper = createWrapper();
    await flushPromises();

    const objectionButton = wrapper
      .findAll('button')
      .find((button) => button.text().trim() === '提出异议');
    await objectionButton!.trigger('click');
    await flushPromises();

    const textarea = wrapper.find('textarea');
    await textarea.setValue('任务分配与目标不一致，需要重新评估');

    const submitButton = wrapper
      .findAll('button')
      .find((button) => button.text().trim() === '提交');
    await submitButton!.trigger('click');
    await flushPromises();

    expect(mockedObjectPlan).toHaveBeenCalledWith(
      '2026-12',
      '任务分配与目标不一致，需要重新评估',
    );
    expect(wrapper.emitted('objected')).toBeTruthy();
  });

  it('分类筛选过滤任务表', async () => {
    mockedPlan.mockResolvedValue(
      makePlan({
        tasks: [
          { id: 1, title: '支持任务', category: '支持', status: 'active', planDays: 1 },
          { id: 2, title: '研发任务', category: '研发交付', status: 'active', planDays: 2 },
        ],
      }),
    );

    const wrapper = createWrapper();
    await flushPromises();

    const supportFilter = wrapper
      .findAll('.el-radio-button')
      .find((item) => item.text().trim() === '支持');
    await supportFilter!.trigger('click');

    const tableText = wrapper.find('.el-table').text();
    expect(tableText).toContain('支持任务');
    expect(tableText).not.toContain('研发任务');
  });

  it('负荷率着色：低于 80% 绿色，80-100% 琥珀，超过 100% 红色', async () => {
    mockedPlan.mockResolvedValue(
      makePlan({ load: { capacity: 19, plannedDays: 9.5, loadRate: 50 } }),
    );
    const lowWrapper = createWrapper();
    await flushPromises();
    expect(lowWrapper.find('[data-testid="load-fill"]').classes()).toContain('is-ok');

    mockedPlan.mockResolvedValue(
      makePlan({ load: { capacity: 19, plannedDays: 18.5, loadRate: 92.5 } }),
    );
    const midWrapper = createWrapper();
    await flushPromises();
    expect(midWrapper.find('[data-testid="load-fill"]').classes()).toContain('is-warn');

    mockedPlan.mockResolvedValue(
      makePlan({ load: { capacity: 19, plannedDays: 25, loadRate: 131.6 } }),
    );
    const overWrapper = createWrapper();
    await flushPromises();
    expect(overWrapper.find('[data-testid="load-fill"]').classes()).toContain('is-over');
  });
});

```

### apps/web/src/components/tasks/MyPlanTab.vue
```
<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { ArrowDown } from '@element-plus/icons-vue';
import { ElMessage } from 'element-plus';
import { ApiError } from '../../api/client';
import {
  confirmPlan,
  getMyPlan,
  objectPlan,
  type Plan,
} from '../../api/plans';
import { useSessionStore } from '../../stores/session';
import { confirmAction } from '@/utils/confirm';

const props = defineProps<{
  month: string;
}>();

const emit = defineEmits<{
  'update:month': [value: string];
  confirmed: [];
  objected: [];
  error: [message: string];
}>();

const session = useSessionStore();
const canManagePlan = computed(() => !session.roles.includes('sales_ops'));

const plan = ref<Plan | null>(null);
const loading = ref(true);
const error = ref('');
const actionError = ref('');
const submitting = ref(false);

const objectionVisible = ref(false);
const reason = ref('');
const reasonError = ref('');

const categoryFilter = ref('全部');
const categoryFilters = [
  '全部',
  '支持',
  '研发交付',
  '客户支持',
  '技术文档',
  '社区互动',
  '跨月',
];

const isDraft = computed(() => plan.value?.status === 'draft');
const statusLabel = computed(() => {
  if (plan.value?.status === 'confirmed') return '已确认';
  if (plan.value?.status === 'locked') return '已锁定';
  return '草稿';
});
const versionTag = computed(() =>
  isDraft.value ? '待确认 · 版本 v2' : `${statusLabel.value} · 版本 v2`,
);

const bufferDays = computed(() => {
  if (!plan.value) return 0;
  return plan.value.load.capacity - plan.value.load.plannedDays;
});

const loadTone = computed(() => {
  const rate = plan.value?.load.loadRate ?? 0;
  if (rate < 80) return { label: '正常', barClass: 'is-ok', textClass: 'is-ok' };
  if (rate <= 100) {
    return { label: '偏高', barClass: 'is-warn', textClass: 'is-warn' };
  }
  return { label: '超载', barClass: 'is-over', textClass: 'is-over' };
});

const filteredTasks = computed(() => {
  if (!plan.value) return [];
  if (categoryFilter.value === '全部') return plan.value.tasks;
  return plan.value.tasks.filter(
    (task) => task.category === categoryFilter.value,
  );
});

const monthModel = computed({
  get: () => props.month,
  set: (value: string) => emit('update:month', value),
});

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载失败，请稍后重试';
}

async function loadPlan(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    plan.value = await getMyPlan(props.month);
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    loading.value = false;
  }
}

async function handleConfirm(): Promise<void> {
  const currentPlan = plan.value;
  if (!currentPlan || submitting.value) return;

  const confirmed = await confirmAction(
    `确认后计划锁定，之后调整需走周期变更。将锁定 ${currentPlan.month} 计划，已排 ${currentPlan.load.plannedDays} 人天。`,
    { title: '确认计划', confirmText: '确认锁定', cancelText: '取消' },
  );
  if (!confirmed) return;

  actionError.value = '';
  submitting.value = true;
  try {
    await confirmPlan(currentPlan.month);
    ElMessage.success('计划已确认');
    emit('confirmed');
    await loadPlan();
  } catch (cause) {
    const message = messageOf(cause);
    actionError.value = message;
    emit('error', message);
  } finally {
    submitting.value = false;
  }
}

function openObjection(): void {
  reason.value = '';
  reasonError.value = '';
  objectionVisible.value = true;
}

async function submitObjection(): Promise<void> {
  const currentPlan = plan.value;
  if (!currentPlan || submitting.value) return;

  if ([...reason.value.trim()].length < 10) {
    reasonError.value = '异议原因至少 10 个字';
    return;
  }

  actionError.value = '';
  reasonError.value = '';
  submitting.value = true;
  try {
    await objectPlan(currentPlan.month, reason.value.trim());
    objectionVisible.value = false;
    ElMessage.success('异议已提交');
    emit('objected');
    await loadPlan();
  } catch (cause) {
    const message = messageOf(cause);
    actionError.value = message;
    emit('error', message);
  } finally {
    submitting.value = false;
  }
}

function handleChangeRecord(): void {
  ElMessage.info('变更记录功能开发中');
}

function handleExport(): void {
  ElMessage.info('导出功能开发中');
}

function handleVersionDiff(): void {
  ElMessage.info('版本差异功能开发中');
}

async function handleCreateTask(): Promise<void> {
  try {
    const { useRouter } = await import('vue-router');
    await useRouter().push('/tasks/new');
  } catch {
    ElMessage.info('新建任务功能开发中');
  }
}

function statusClass(status: string): string {
  switch (status) {
    case 'active':
      return 'status-dot--active';
    case 'blocked':
      return 'status-dot--blocked';
    case 'pending':
      return 'status-dot--pending';
    case 'accepted':
      return 'status-dot--accepted';
    default:
      return 'status-dot--muted';
  }
}

function statusText(status: string): string {
  switch (status) {
    case 'draft':
      return '草稿';
    case 'idle':
      return '未开始';
    case 'active':
      return '进行中';
    case 'blocked':
      return '阻塞';
    case 'pending':
      return '待验收';
    case 'accepted':
      return '已验收';
    case 'cancelled':
      return '已取消';
    default:
      return status;
  }
}

watch(
  () => props.month,
  () => {
    void loadPlan();
  },
);

onMounted(loadPlan);
</script>

<template>
  <section class="my-plan">
    <el-skeleton v-if="loading" :rows="8" animated />

    <el-alert v-else-if="error" type="error" show-icon :closable="false">
      <template #title>
        <span>{{ error }}</span>
      </template>
      <el-button size="small" @click="loadPlan">重试</el-button>
    </el-alert>

    <el-empty v-else-if="!plan" description="本月还没有计划，先新建一个任务吧">
      <el-button type="primary" @click="handleCreateTask">新建任务</el-button>
    </el-empty>

    <template v-else>
      <header class="my-plan-head">
        <div>
          <h2>我的计划</h2>
          <p class="my-plan-subtitle">核对本月容量、校验和计划分。确认后即锁定。</p>
        </div>

        <div class="head-actions">
          <el-date-picker
            v-model="monthModel"
            type="month"
            format="YYYY-MM"
            value-format="YYYY-MM"
            :clearable="false"
          />

          <el-dropdown v-if="plan" trigger="click">
            <el-button>
              更多
              <el-icon><ArrowDown /></el-icon>
            </el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item @click="handleExport">导出计划</el-dropdown-item>
                <el-dropdown-item @click="handleVersionDiff">版本差异</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>

          <el-button
            v-if="isDraft && canManagePlan"
            type="primary"
            :loading="submitting"
            @click="handleConfirm"
          >
            确认计划
          </el-button>
          <el-button
            v-else-if="plan && !isDraft && canManagePlan"
            text
            @click="handleChangeRecord"
          >
            变更记录
          </el-button>
        </div>
      </header>

      <p v-if="actionError" class="action-error" role="alert">{{ actionError }}</p>

      <div class="status-line">
        <el-tag :type="isDraft ? 'warning' : 'success'" size="small">
          {{ versionTag }}
        </el-tag>
        <p>相对上一版，发票回传签名算法从 2.0 人天收束为 1.0，并标为阻塞。</p>
      </div>

      <div class="metrics">
        <section class="metric">
          <span class="metric-label">容量 / 已排 / 缓冲余额</span>
          <div class="pair">
            <div class="stat">
              <span class="stat-k">容量</span>
              <span class="stat-v">
                {{ plan.load.capacity }}<span class="unit">人天</span>
              </span>
            </div>
            <div class="stat">
              <span class="stat-k">已排</span>
              <span class="stat-v">
                {{ plan.load.plannedDays }}<span class="unit">人天</span>
              </span>
            </div>
            <div class="stat">
              <span class="stat-k">缓冲余额</span>
              <span class="stat-v">
                {{ bufferDays }}<span class="unit">人天</span>
              </span>
            </div>
          </div>
        </section>

        <section class="metric">
          <span class="metric-label">负荷%</span>
          <div class="load-row">
            <strong class="load-value">{{ plan.load.loadRate.toFixed(1) }}%</strong>
            <span
              :class="['load-flag', loadTone.textClass]"
              data-testid="load-flag"
            >
              {{ loadTone.label }}
            </span>
          </div>
          <div class="bar">
            <span
              :class="['bar-fill', loadTone.barClass]"
              data-testid="load-fill"
              :style="{ width: `${Math.min(100, Math.max(0, plan.load.loadRate))}%` }"
            ></span>
          </div>
        </section>
      </div>

      <div class="toolbar">
        <el-radio-group v-model="categoryFilter" size="small">
          <el-radio-button
            v-for="category in categoryFilters"
            :key="category"
            :label="category"
          >
            {{ category }}
          </el-radio-button>
        </el-radio-group>

        <el-button v-if="isDraft && canManagePlan" text @click="openObjection">
          提出异议
        </el-button>
      </div>

      <div class="table-card">
        <el-table :data="filteredTasks" row-key="id" class="plan-table">
          <el-table-column label="任务名称" min-width="220">
            <template #default="{ row }">
              <span
                class="task-name"
                :class="{ 'is-cancelled': row.status === 'cancelled' }"
              >
                {{ row.title }}
              </span>
            </template>
          </el-table-column>

          <el-table-column label="分类" width="120">
            <template #default="{ row }">
              <el-tag size="small">{{ row.category }}</el-tag>
            </template>
          </el-table-column>

          <el-table-column label="状态" width="120">
            <template #default="{ row }">
              <span class="status">
                <span class="status-dot" :class="statusClass(row.status)"></span>
                {{ statusText(row.status) }}
              </span>
            </template>
          </el-table-column>

          <el-table-column label="计划人天" width="110" align="right">
            <template #default="{ row }">
              <span class="num">{{ row.planDays }}</span>
            </template>
          </el-table-column>
        </el-table>
      </div>

      <el-dialog v-model="objectionVisible" title="提出异议" width="480px">
        <p class="hint">异议会交给组长。计划在被处理前保持待确认，不会因此锁定。</p>
        <el-form label-position="top" @submit.prevent>
          <el-form-item label="异议内容" required :error="reasonError">
            <el-input
              v-model="reason"
              type="textarea"
              :rows="4"
              maxlength="500"
              show-word-limit
            />
          </el-form-item>
        </el-form>
        <template #footer>
          <el-button @click="objectionVisible = false">取消</el-button>
          <el-button type="primary" :loading="submitting" @click="submitObjection">
            提交
          </el-button>
        </template>
      </el-dialog>
    </template>
  </section>
</template>

<style scoped>
.my-plan {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.my-plan-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
}

.my-plan-head h2 {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
}

.my-plan-subtitle {
  margin: 4px 0 0;
  color: var(--muted);
  font-size: 12px;
}

.head-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.action-error {
  padding: 7px 10px;
  border: 1px solid var(--danger-border);
  border-radius: var(--r-md);
  background: var(--danger-soft);
  color: var(--state-danger);
  font-size: 11px;
}

.status-line {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.status-line p {
  margin: 0;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.6;
}

.metrics {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.metric {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  padding: 14px 16px;
  min-width: 0;
}

.metric-label {
  display: block;
  margin-bottom: 8px;
  color: var(--muted);
  font-size: 12px;
}

.pair {
  display: flex;
  gap: 16px;
  flex-wrap: wrap;
}

.stat {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.stat-k {
  color: var(--muted);
  font-size: 12px;
}

.stat-v {
  font-size: 22px;
  line-height: 1.2;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.unit {
  margin-left: 2px;
  color: var(--muted);
  font-size: 12px;
  font-weight: 500;
}

.load-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
}

.load-value {
  font-size: 22px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.load-flag {
  font-size: 12px;
  font-weight: 600;
}

.load-flag.is-ok {
  color: var(--state-success);
}

.load-flag.is-warn {
  color: var(--state-warn);
}

.load-flag.is-over {
  color: var(--state-danger);
}

.bar {
  margin-top: 10px;
  height: 8px;
  border-radius: 999px;
  background: var(--surface-2);
  overflow: hidden;
}

.bar-fill {
  display: block;
  height: 100%;
  border-radius: inherit;
  width: 0;
}

.bar-fill.is-ok {
  background: var(--state-success);
}

.bar-fill.is-warn {
  background: var(--state-warn);
}

.bar-fill.is-over {
  background: var(--state-danger);
}

.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.table-card {
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  overflow: hidden;
  background: var(--surface);
}

.plan-table {
  width: 100%;
}

.task-name {
  font-weight: 600;
}

.task-name.is-cancelled {
  color: var(--muted);
  font-weight: 500;
  text-decoration: line-through;
}

.status {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  white-space: nowrap;
}

.status-dot {
  width: 8px;
  height: 8px;
  flex: 0 0 8px;
  border-radius: 50%;
  display: inline-block;
  background: var(--muted);
}

.status-dot--active {
  background: var(--accent);
}

.status-dot--blocked {
  background: var(--state-danger);
}

.status-dot--pending {
  background: var(--state-warn);
}

.status-dot--accepted {
  background: var(--state-success);
}

.status-dot--muted {
  background: var(--muted);
}

.num {
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.hint {
  margin: 0;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.6;
}
</style>

```

### apps/web/src/views/MyWorkView.spec.ts
```
import { flushPromises, mount } from '@vue/test-utils';
import ElementPlus, { ElDatePicker } from 'element-plus';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { RoleCode } from '@rdw/shared';

vi.mock('../api/tasks', () => ({
  listTasks: vi.fn(),
  getTask: vi.fn(),
  updateProgress: vi.fn(),
  blockTask: vi.fn(),
  unblockTask: vi.fn(),
  submitForAcceptance: vi.fn(),
}));

class ResizeObserverStub {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}
vi.stubGlobal('ResizeObserver', ResizeObserverStub);

import MyWorkView from './MyWorkView.vue';
import { listTasks } from '../api/tasks';
import { createAppPinia } from '../stores';
import { useSessionStore } from '../stores/session';

const mockedTasks = vi.mocked(listTasks);

const TASKS = {
  items: [
    {
      id: 1,
      taskNo: 'T-1',
      title: '任务一',
      status: 'active',
      priority: 'P1',
      dueDate: '2026-12-20',
      progress: 10,
      category: 'A',
      planDays: 1,
      ownerName: '张三',
      periodMonth: '2026-12',
    },
  ],
  page: 1,
  pageSize: 20,
  total: 1,
};

const MyPlanTabStub = {
  name: 'MyPlanTab',
  props: { month: { type: String, default: '' } },
  template: '<div class="my-plan-tab-stub">计划页签</div>',
};

function createWrapper(roles: RoleCode[] = []) {
  const pinia = createAppPinia();
  const session = useSessionStore(pinia);
  session.roles = roles;

  return mount(MyWorkView, {
    global: {
      plugins: [pinia, ElementPlus],
      stubs: {
        MyPlanTab: MyPlanTabStub,
        RouterLink: { template: '<a><slot /></a>' },
      },
    },
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedTasks.mockResolvedValue(TASKS);
});

describe('MyWorkView', () => {
  it('加载计划与任务，列表/看板切换，月份切换重新加载', async () => {
    const wrapper = createWrapper();
    await flushPromises();

    expect(wrapper.text()).toContain('我的计划与任务');
    expect(wrapper.text()).toContain('计划页签');
    expect(mockedTasks).toHaveBeenCalledTimes(1);
    expect(mockedTasks).toHaveBeenCalledWith(
      expect.objectContaining({ owner: 'me' }),
    );
    expect(wrapper.find('.task-list').exists()).toBe(true);

    const boardTab = wrapper
      .findAll('button')
      .find((button) => button.text().trim() === '看板');
    await boardTab?.trigger('click');

    expect(wrapper.find('.task-board').exists()).toBe(true);
    expect(wrapper.find('.task-list').exists()).toBe(false);

    const monthPicker = wrapper.findComponent(ElDatePicker);
    await monthPicker.vm.$emit('update:modelValue', '2026-11');
    await flushPromises();

    expect(mockedTasks).toHaveBeenLastCalledWith(
      expect.objectContaining({ owner: 'me', month: '2026-11' }),
    );
  });

  it('BOSS 角色请求全部任务且显示 BOSS 视图提示', async () => {
    const wrapper = createWrapper(['boss'] as RoleCode[]);
    await flushPromises();

    expect(mockedTasks).toHaveBeenCalledTimes(1);

    const taskParams = mockedTasks.mock.calls[0]?.[0] ?? {};
    expect(taskParams).not.toHaveProperty('owner');
    expect(taskParams).toMatchObject({ page: 1, pageSize: 20 });
    expect(wrapper.text()).toContain('BOSS 视图：显示全部任务');
  });

  it('工程师角色请求我的任务且不显示 BOSS 视图提示', async () => {
    const wrapper = createWrapper(['engineer'] as RoleCode[]);
    await flushPromises();

    expect(mockedTasks).toHaveBeenCalledWith(
      expect.objectContaining({ owner: 'me' }),
    );
    expect(wrapper.text()).not.toContain('BOSS 视图');
  });
});

```

### apps/web/src/views/MyWorkView.vue
```
<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import BaseError from '../components/base/BaseError.vue';
import BaseLoading from '../components/base/BaseLoading.vue';
import BaseEmpty from '../components/base/BaseEmpty.vue';
import Tabs from '../components/form/Tabs.vue';
import MyPlanTab from '../components/tasks/MyPlanTab.vue';
import TaskList from '../components/tasks/TaskList.vue';
import TaskBoard from '../components/tasks/TaskBoard.vue';
import { ApiError } from '../api/client';
import {
  blockTask,
  listTasks,
  submitForAcceptance,
  unblockTask,
  updateProgress,
  type Task,
} from '../api/tasks';
import { useSessionStore } from '../stores/session';

function currentMonth(): string {
  return new Date().toISOString().slice(0, 7);
}

const session = useSessionStore();
const isBoss = computed(() => session.roles.includes('boss'));

const month = ref(currentMonth());
const activeTab = ref<'plan' | 'tasks'>('plan');
const view = ref<'list' | 'board'>('list');
const tasks = ref<Task[]>([]);
const loading = ref(true);
const error = ref('');
const actionError = ref('');

const tabs = [
  { key: 'list', label: '列表' },
  { key: 'board', label: '看板' },
];

const wip = computed(
  () => tasks.value.filter((task) => task.status === 'active').length,
);

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载失败，请稍后重试';
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    const taskData = await listTasks({
      month: month.value,
      page: 1,
      pageSize: 20,
      ...(isBoss.value ? {} : { owner: 'me' as const }),
    });
    tasks.value = taskData.items;
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    loading.value = false;
  }
}

const progressDialogVisible = ref(false);
const progressTask = ref<Task | null>(null);
const progressValue = ref(0);
const progressError = ref('');

const blockDialogVisible = ref(false);
const blockTaskState = ref<Task | null>(null);
const blockReason = ref('');
const blockFollowUp = ref('');
const blockError = ref('');

function openProgress(task: Task): void {
  progressTask.value = task;
  progressValue.value = task.progress;
  progressError.value = '';
  progressDialogVisible.value = true;
}

function openBlock(task: Task): void {
  blockTaskState.value = task;
  blockReason.value = '';
  blockFollowUp.value = '';
  blockError.value = '';
  blockDialogVisible.value = true;
}

async function handleAction(payload: {
  type: 'progress' | 'block' | 'unblock' | 'submit';
  task: Task;
}): Promise<void> {
  actionError.value = '';
  const { type, task } = payload;

  if (type === 'progress') {
    openProgress(task);
    return;
  }

  if (type === 'block') {
    openBlock(task);
    return;
  }

  try {
    if (type === 'unblock') {
      await unblockTask(String(task.id));
    } else {
      await submitForAcceptance(String(task.id));
    }
    await load();
  } catch (cause) {
    actionError.value = messageOf(cause);
  }
}

async function submitProgress(): Promise<void> {
  const task = progressTask.value;
  if (!task) return;

  const progress = progressValue.value;
  if (!Number.isInteger(progress) || progress < 0 || progress > 100) {
    progressError.value = '进度需为 0-100 的整数';
    return;
  }

  actionError.value = '';
  try {
    await updateProgress(String(task.id), progress);
    progressDialogVisible.value = false;
    await load();
  } catch (cause) {
    actionError.value = messageOf(cause);
  }
}

async function submitBlock(): Promise<void> {
  const task = blockTaskState.value;
  if (!task) return;

  const reason = blockReason.value.trim();
  const followUp = blockFollowUp.value;

  if (!reason) {
    blockError.value = '请输入阻塞原因';
    return;
  }

  if (!followUp) {
    blockError.value = '请选择跟进日期';
    return;
  }

  actionError.value = '';
  try {
    await blockTask(String(task.id), reason, followUp);
    blockDialogVisible.value = false;
    await load();
  } catch (cause) {
    actionError.value = messageOf(cause);
  }
}

watch(month, () => {
  void load();
});

onMounted(load);

type QuickKey = 'all' | 'active' | 'pending' | 'overdue' | 'draft';
const quickFilter = ref<QuickKey>('all');
const todayText = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Shanghai',
}).format(new Date());

function isOverdue(task: Task): boolean {
  return (
    Boolean(task.dueDate) &&
    task.dueDate < todayText &&
    !['accepted', 'cancelled'].includes(task.status)
  );
}

function matchQuick(task: Task, key: QuickKey): boolean {
  if (key === 'all') return true;
  if (key === 'overdue') return isOverdue(task);
  return task.status === key;
}

const quickTabs = computed(() =>
  (
    [
      ['all', '全部'],
      ['active', '进行中'],
      ['pending', '待验收'],
      ['overdue', '已逾期'],
      ['draft', '草稿'],
    ] as Array<[QuickKey, string]>
  ).map(([key, label]) => ({
    key,
    label,
    count: tasks.value.filter((task) => matchQuick(task, key)).length,
  })),
);

const visibleTasks = computed(() =>
  tasks.value.filter((task) => matchQuick(task, quickFilter.value)),
);
</script>

<template>
  <section class="my-work">
    <header class="my-work-head">
      <div>
        <h1>我的计划与任务</h1>
        <p class="my-work-subtitle">计划状态、负荷与个人任务</p>
      </div>

      <el-date-picker
        v-model="month"
        type="month"
        format="YYYY-MM"
        value-format="YYYY-MM"
        :clearable="false"
        class="month-picker"
      />
    </header>

    <el-tabs v-model="activeTab" class="my-work-tabs">
      <el-tab-pane label="计划" name="plan">
        <MyPlanTab
          :month="month"
          @update:month="month = $event"
          @confirmed="load"
          @objected="load"
        />
      </el-tab-pane>

      <el-tab-pane label="任务" name="tasks">
        <div class="task-panel">
          <BaseLoading v-if="loading" size="lg" text="正在加载任务..." />
          <BaseError v-else-if="error" retryable :description="error" @retry="load" />
          <BaseEmpty v-else-if="!tasks.length" description="暂无任务" />

          <template v-else>
            <p v-if="isBoss" class="boss-scope-hint">BOSS 视图：显示全部任务</p>

            <Tabs v-model="view" :tabs="tabs" />

            <div class="quick-tabs" role="tablist" aria-label="任务快捷筛选">
              <button
                v-for="tab in quickTabs"
                :key="tab.key"
                type="button"
                role="tab"
                class="quick-tab"
                :class="{ 'quick-tab--active': quickFilter === tab.key }"
                :aria-selected="quickFilter === tab.key"
                @click="quickFilter = tab.key"
              >
                <span class="quick-tab-dot" :data-key="tab.key" aria-hidden="true"></span>
                {{ tab.label }}
                <span class="quick-tab-count">{{ tab.count }}</span>
              </button>
            </div>

            <TaskList
              v-if="view === 'list'"
              :tasks="visibleTasks"
              :loading="loading"
              @action="handleAction"
            />
            <TaskBoard v-else :tasks="visibleTasks" />

            <p v-if="actionError" class="action-error" role="alert">{{ actionError }}</p>
          </template>
        </div>
      </el-tab-pane>
    </el-tabs>

    <el-dialog v-model="progressDialogVisible" title="更新进度" width="420px">
      <el-form label-position="top" @submit.prevent>
        <el-form-item label="进度（0-100）" :error="progressError">
          <el-input-number v-model="progressValue" :min="0" :max="100" :step="1" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="progressDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitProgress">确定</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="blockDialogVisible" title="阻塞任务" width="480px">
      <el-form label-position="top" @submit.prevent>
        <el-form-item label="阻塞原因" :error="blockError">
          <el-input v-model="blockReason" type="textarea" :rows="3" />
        </el-form-item>
        <el-form-item label="跟进日期">
          <el-date-picker
            v-model="blockFollowUp"
            type="date"
            format="YYYY-MM-DD"
            value-format="YYYY-MM-DD"
            :clearable="false"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="blockDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitBlock">确定</el-button>
      </template>
    </el-dialog>
  </section>
</template>

<style scoped>
.my-work {
  display: flex;
  flex-direction: column;
  gap: 13px;
}

.my-work-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
}

.my-work-head h1 {
  font-size: 20px;
  font-weight: 600;
}

.my-work-subtitle {
  margin-top: 3px;
  color: var(--muted);
  font-size: 11.5px;
}

.month-picker {
  min-width: 136px;
}

.my-work-tabs {
  margin-top: 4px;
}

.task-panel {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.quick-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin: 6px 0 8px;
  border-bottom: 1px solid var(--border);
}

.quick-tab {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 30px;
  padding: 0 10px;
  border: none;
  border-bottom: 2px solid transparent;
  background: transparent;
  color: var(--muted);
  font-size: 12px;
  cursor: pointer;
}

.quick-tab--active {
  border-bottom-color: var(--accent);
  color: var(--text);
  font-weight: 600;
}

.quick-tab-count {
  min-width: 18px;
  padding: 0 5px;
  border-radius: 999px;
  background: var(--surface-2);
  font-size: 11px;
  text-align: center;
}

.quick-tab-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  border: 1.5px solid var(--muted);
}

.quick-tab-dot[data-key='active'] {
  border-color: var(--state-warn);
  background: var(--state-warn);
}

.quick-tab-dot[data-key='pending'] {
  border-color: var(--accent);
  background: var(--accent);
}

.quick-tab-dot[data-key='overdue'] {
  border-color: var(--state-danger);
  background: var(--state-danger);
}

.quick-tab-dot[data-key='draft'] {
  border-color: var(--muted);
}

.action-error {
  padding: 7px 10px;
  border: 1px solid var(--danger-border);
  border-radius: var(--r-md);
  background: var(--danger-soft);
  color: var(--state-danger);
  font-size: 11px;
}

.boss-scope-hint {
  padding: 7px 10px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface);
  color: var(--muted);
  font-size: 11px;
}
</style>

```

## 上一轮审核意见与检查报错（必须全部解决）
- [P0] apps/web/src/views/MyWorkView.vue：第 41 行存在未使用的变量 wip，导致 lint 失败，违反 D4。 → 删除未使用的 wip 变量声明。
- [P0] apps/web/src/components/tasks/MyPlanTab.vue：提出异议校验失败时提示文案为「异议原因至少 10 个字」，而测试期望包含「至少 10 个字」，导致测试失败。 → 将提示文案改为包含「至少 10 个字」的表述，例如「异议原因至少 10 个字」可改为「异议原因至少 10 个字」或调整测试期望，但测试文件只读，应修改组件文案。
- [P0] apps/web/src/components/tasks/MyPlanTab.vue：分类筛选测试失败：点击「支持」筛选后表格文本为空，可能因 el-radio-button 使用 label 属性作为值导致 v-model 未正确更新，或测试中查找 .el-radio-button 的方式与实际渲染不符。 → 将 el-radio-button 的 label 属性改为 value 属性（Element Plus 2.14 已弃用 label 作为值），并确保 v-model 绑定正确；同时检查测试中筛选按钮的查找方式是否与实际 DOM 匹配。
- [P1] apps/web/src/components/tasks/MyPlanTab.vue：el-radio-button 使用 label 属性作为值，触发 Element Plus 弃用警告，且可能导致 v-model 行为异常。 → 将 el-radio-button 的 label 属性改为 value 属性，并保持 v-model 绑定 categoryFilter。
- [P1] apps/web/src/components/tasks/MyPlanTab.vue：测试运行中出现 72 个未处理错误，包括 ElDropdown 递归更新超限，可能影响测试稳定性。 → 检查 ElDropdown 的使用方式，避免在模板中直接绑定可能触发自身更新的响应式数据；必要时在测试中 stub ElDropdown 或调整组件实现。
- [检查失败] lint：
```
【关键报错行】
  41:7  error  'wip' is assigned a value but never used  @typescript-eslint/no-unused-vars
✖ 8 problems (1 error, 7 warnings)
  0 errors and 1 warning potentially fixable with the `--fix` option.
 ELIFECYCLE  Command failed with exit code 1.
【输出末尾】

/workspace/projects/rd-ep-b/apps/web/src/components/settings/users.spec.ts
   13:33  warning  There is more than one component in this file  vue/one-component-per-file
   20:33  warning  There is more than one component in this file  vue/one-component-per-file
   51:38  warning  There is more than one component in this file  vue/one-component-per-file
  126:39  warning  There is more than one component in this file  vue/one-component-per-file
  127:21  warning  Prop "to" should define at least its type      vue/require-prop-types

/workspace/projects/rd-ep-b/apps/web/src/views/MyWorkView.vue
  41:7  error  'wip' is assigned a value but never used  @typescript-eslint/no-unused-vars

✖ 8 problems (1 error, 7 warnings)
  0 errors and 1 warning potentially fixable with the `--fix` option.

 ELIFECYCLE  Command failed with exit code 1.
```
- [检查失败] test：
```
【关键报错行】
 ❯ src/components/tasks/MyPlanTab.spec.ts (11 tests | 2 failed) 7110ms
   × MyPlanTab > 提出异议校验至少 10 字 585ms
     → expected '我的计划核对本月容量、校验和计划分。确认后即锁定。2026 Decembe…' to contain '至少 10 个字'
   × MyPlanTab > 分类筛选过滤任务表 559ms
     → expected '' to contain '支持任务'
 Test Files  1 failed | 57 passed (58)
      Tests  2 failed | 287 passed (289)
     Errors  72 errors
 ERR_PNPM_RECURSIVE_RUN_FIRST_FAIL  @rdw/web@0.0.0 test: `vitest run --passWithNoTests`
ElementPlusError: [el-radio] [API] label act as value is about to be deprecated in version 3.0.0, please use value instead.
    at debugWarn (file:///workspace/projects/rd-ep-b/node_modules/.pnpm/element-plus@2.14.9_vue@3.5.47_typescript@5.9.3_/packages/utils/error.ts:19:9)
    at callWithErrorHandling (/workspace/projects/rd-ep-b/node_modules/.pnpm/@vue+runtime-core@3.5.47/node_modules/@vue/runtime-core/dist/runtime-core.cjs.js:200:19)
    at callWithAsyncErrorHandling (/workspace/projects/rd-ep-b/node_modules/.pnpm/@vue+runtime-core@3.5.47/node_modules/@vue/runtime-core/dist/runtime-core.cjs.js:207:17)
[Vue warn]: Unhandled error during execution of app errorHandler
[Vue warn]: Unhandled error during execution of mounted hook
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 2 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  src/components/tasks/MyPlanTab.spec.ts > MyPlanTab > 提出异议校验至少 10 字
AssertionError: expected '我的计划核对本月容量、校验和计划分。确认后即锁定。2026 Decembe…' to contain '至少 10 个字'
Expected: "至少 10 个字"
 FAIL  src/components/tasks/MyPlanTab.spec.ts > MyPlanTab > 分类筛选过滤任务表
AssertionError: expected '' to contain '支持任务'
- Expected
⎯⎯⎯⎯⎯⎯ Unhandled Errors ⎯⎯⎯⎯⎯⎯
Vitest caught 72 unhandled errors during the test run.
This might cause false positive tests. Resolve unhandled errors to make sure your tests are not affected.
⎯⎯⎯⎯ Unhandled Rejection ⎯⎯⎯⎯⎯
Unknown Error: Maximum recursive updates exceeded in component <ElDropdown>. This means you have a reactive effect that is mutating its own dependencies and thus recursively triggering itself. Possible sources include component template, render function, updated hook or watcher source function.
This error originated in "src/components/tasks/MyPlanTab.spec.ts" test file. It doesn't mean the error was thrown inside the file itself, but while it was running.
The latest test that might've caused the error is "draft 状态显示确认计划和提出异议按钮". It might mean one of the following:
- The error was thrown, while Vitest was running this test.
- If the error occurred after the test had been completed, this was the last documented test before it was thrown.
The latest test that might've caused the error is "confirmed 状态不显示确认计划按钮，显示变更记录". It might mean one of the following:
The latest test that might've caused the error is "点击确认计划打开二次确认，确认后调用 confirmPlan". It might mean one of the following:
The latest test that might've caused the error is "点击确认计划后取消二次确认，不调用 confirmPlan". It might mean one of the following:
The latest test that might've caused the error is "提出异议校验至少 10 字". It might mean one of the following:
The latest test that might've caused the error is "提出异议提交成功调用 objectPlan 并 emit". It might mean one of the following:
The latest test that might've caused the error is "分类筛选过滤任务表". It might mean one of the following:
The latest test that might've caused the error is "负荷率着色：低于 80% 绿色，80-100% 琥珀，超过 100% 红色". It might mean one of the following:
【输出末尾】

⎯⎯⎯⎯ Unhandled Rejection ⎯⎯⎯⎯⎯
Unknown Error: Maximum recursive updates exceeded in component <ElDropdown>. This means you have a reactive effect that is mutating its own dependencies and thus recursively triggering itself. Possible sources include component template, render function, updated hook or watcher source function.
This error originated in "src/components/tasks/MyPlanTab.spec.ts" test file. It doesn't mean the error was thrown inside the file itself, but while it was running.
The latest test that might've caused the error is "负荷率着色：低于 80% 绿色，80-100% 琥珀，超过 100% 红色". It might mean one of the following:
- The error was thrown, while Vitest was running this test.
- If the error occurred after the test had been completed, this was the last documented test before it was thrown.

⎯⎯⎯⎯ Unhandled Rejection ⎯⎯⎯⎯⎯
Unknown Error: Maximum recursive updates exceeded in component <ElDropdown>. This means you have a reactive effect that is mutating its own dependencies and thus recursively triggering itself. Possible sources include component template, render function, updated hook or watcher source function.
This error originated in "src/components/tasks/MyPlanTab.spec.ts" test file. It doesn't mean the error was thrown inside the file itself, but while it was running.
The latest test that might've caused the error is "负荷率着色：低于 80% 绿色，80-100% 琥珀，超过 100% 红色". It might mean one of the following:
- The error was thrown, while Vitest was running this test.
- If the error occurred after the test had been completed, this was the last documented test before it was thrown.
⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯
```
- [扫描] docs/runs/EP-09/r0-frontend-2-prompt.md：v-html
- [扫描] docs/runs/EP-09/r0-frontend-2-response.md：v-html
- [扫描] docs/runs/EP-09/r0-frontend-2-response.md：字符串拼接 SQL

## 再说一遍
只做本任务；只写允许范围内的文件；按输出格式先给 ```json 元信息再给 <<<FILE>>> 块。