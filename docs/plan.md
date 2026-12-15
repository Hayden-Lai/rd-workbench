# 开发方案（plan.md）

> 项目：研发工作台 · 月度工作与积分管理（rd-workbench）　版本：v0.1　日期：2026-12-11（北京时间）　状态：**待用户确认**；确认前不写任何业务代码
> 输入：requirements.md、pages.md、open-questions.md（含「已拍板 12/11」）、mvp-scope.md、管理手册 V6.1、原型 HTML；规范来自 `/workspace/projects/_standards/`（standards-draft.md、optimization-research.md、templates/）。
> 任务机器可读版：`docs/tasks.json`（状态只在那里改，本文件不写状态）。

## 0. 一页摘要

- **做什么**：把原型做成真实可部署的系统：Vue3 前端 + NestJS(Fastify) 后端 + PostgreSQL 18（原生 SQL）；五角色登录、月度计划→任务→证据→验收→跨月计分→结算闭环；销售的支持单和内容需求；设置台；pg-boss 定时任务；规则版工作建议；默认关闭的 AI 通道。
- **范围**：24 个页面进 P0（22 个 P0a + 2 个 P0b：P-06 工作建议、P-39 AI 设置，P0b 是第一批砍线）。
- **怎么做**：分 4 个里程碑（M0 周五晚、M1 周六、M2 周日、M3 周一），共 **98 个任务**（总管亲自做 5 个，DeepSeek 写 93 个：flash 63、v4-pro 30；其中 10 个先写测试）。每个任务只让 DeepSeek 做一件小事（≤5 个文件、约 300 行），有写入范围白名单、可执行的验收标准，过审才合入。
- **最大风险**：3 天做 24 页 + 引擎 + 权限 + 部署 + 测试，工作量已逼近上限（见 §14）。方案里每个任务标了里程碑和砍线，落后时按 §14 砍。
- **需要你确认的要点**：见文末 §16（不超过 6 条）。

---

## 1. 目标、范围、不做

沿用 requirements.md §1。补充 12/11 决定：企微不对接（留接口）；AI 通道写好但默认关，开发期不真实调用；销售页面 P-10/12/13/14 进 P0；时间窗口全部可配置；跨月按手册（验收当月补足全额）；部署按 Ubuntu 22.04/24.04 + systemd + NGINX + PG18，内网 HTTP。

**不做（本轮）**：企业微信真实对接、AI 真实调用联调、甘特图/日历视图、项目前置/插入/暂停/跨组/变更预览、报表与经营总览、备份恢复页、百度日历同步、数据导出页、任何形式的「视角切换」。

---

## 2. 技术选型与版本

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

### 2.2 为什么选 `pg` 而不是 postgres.js

1. **pg-boss 内部就用 `pg`**，同一连接池库，部署时少一类驱动、少一类连接泄漏风险；pg-boss 还可直接复用我们的 `pg.Pool`。
2. `pg` 是 Node 生态最成熟的驱动，DeepSeek 对其 API（`pool.query(text, values)`、`client.query('BEGIN')`）记忆最稳，**幻觉概率低**。
3. 我们要的是「全部 SQL 参数化」：`pg` 的 `$1,$2` 位置参数是显式的，审查时一眼能看出有没有拼接；postgres.js 的模板标签虽然也安全，但容易让 DeepSeek 写出「看起来像拼接」的代码，增加审查成本。
4. 代价：`pg` 需要手写类型转换（`date`/`numeric`/`bigint`）；我们在 TK-05 集中配置类型解析器并测试，一次解决。

结论：`pg` + 薄封装 `DbService`（连接池、事务助手、类型解析），repository 层直接写 SQL 字符串常量。

### 2.3 ADR 一览（`docs/decisions/`）

| 编号 | 决定 | 要点 |
|---|---|---|
| ADR-0001 | 用 `pg` 不用 postgres.js | 见 §2.2 |
| ADR-0002 | 权限：请求内计算有效权限+默认拒绝 | 不缓存角色快照到 JWT，改权限下一请求即生效 |
| ADR-0003 | OpenAPI 契约先行，分文件+合并 | `docs/api/paths/*.yaml` → `openapi.yaml`（生成物）→ 前端类型 |
| ADR-0004 | 积分按需推导，不建积分账本表 | 来源数据（任务/分摊/验收）是事实，结算时才快照 |
| ADR-0005 | 版本取「上一代稳定大版本」 | NestJS 11、TS 5.9、Vite 7、Vitest 3、ECharts 5.6；理由是 3 天、DeepSeek 熟悉度、减少未知破坏性变更 |
| ADR-0006 | 响应格式：成功直接返回资源，列表返回分页对象，错误统一结构 | 遵循标准库「不另造 ApiResponse<T>」 |
| ADR-0007 | 数值/时间/ID 约定 | 见 §6.1；跨月预分舍入规则也在此 |
| ADR-0008 | JWT 放 httpOnly Cookie + `token_version` 失效 | 兑现 Q06 |
| ADR-0009 | B/C/D 来源统一落 `task` 表 | 支持单、内容需求、D 互动各自有业务表，但计分用 task 行（`source_type/source_id`） |

---

## 3. 架构

### 3.1 总览

```text
浏览器 (Vue3 SPA)
   │  HTTP  /api/*   (cookie: rdw_session)
NGINX ── 静态托管 apps/web 构建产物
   │  反代 /api → 127.0.0.1:3000
NestJS (Fastify)  单体进程  ←─ systemd 守护
   ├─ HTTP 层：controller（校验、鉴权、组装响应）
   ├─ service ：业务规则、事务、审计、通知（只依赖 repository 与 shared 引擎）
   ├─ repository：参数化 SQL（唯一接触 pg 的地方）
   ├─ jobs   ：pg-boss（同进程 worker），处理函数是普通 service 方法
   └─ storage：本地目录 /www/devman/uploads
PostgreSQL 18  （业务 schema + pgboss schema）
packages/shared：类型、错误码、纯函数引擎（积分/容量/校验/权限解析）——前后端共用、无副作用、100% 可测
```

### 3.2 分层规则（ESLint/护栏强制）

1. `controller → service → repository → db`，**禁止反向或跨层**；controller 不写 SQL，repository 不含业务规则。
2. **所有 SQL 参数化**：`db.query(text, params)` 是唯一入口；repository 之外不得 import `pg`；动态排序/筛选字段走白名单映射，不拼接用户输入。
3. 事务在 service 层开启（`db.tx(async q => …)`），repository 方法接收 `Queryable`（连接池或事务连接）。
4. **业务时间只通过 `Clock` 取得**（ESLint 禁止业务代码里 `new Date()` / `Date.now()`），便于测试和定时任务模拟时间。
5. 审计在同一事务内写入（失败则整个业务回滚），敏感字段脱敏。
6. 纯规则（积分、容量、跨月、验收判定、计划校验、周期变更、建议规则、权限解析）全部放 `packages/shared/src/engine` / `permissions`，**不依赖 Nest、不访问数据库**；API 与前端预览共用同一份。
7. 前端：页面/组件不直接发 HTTP，一律经 `src/api/*.ts` → `src/api/client.ts`。

### 3.3 关键机制

- **权限**：见 §7。**数据范围**由 `buildScopeClause` 生成参数化 SQL 片段，所有列表/详情查询必须经过它。
- **积分**：按需推导（ADR-0004）。`points service` 读 task / task_month_alloc / acceptance 等事实数据，调 shared 引擎得出 A/B/C/D、总分、完成率、两档、实时四层；结算发布时把结果快照进 `settlement_row`。
- **B/C/D 来源**（ADR-0009）：支持单评估定档后生成 B 类 task；内容需求认领后生成 C 类 task；D 在 P0 以普通任务（`D_COMMUNITY`，固定 3 分）承载，P-11 专页是 P1。
- **定时任务**（pg-boss，Asia/Shanghai）：见 §3.4。
- **通知**：`NotificationService.send(event,user,vars)` → 渠道接口 `Channel`；`InAppChannel` 写 notification 表；`WeComChannel` 占位且默认 disabled（Q01）。
- **AI**：`AiService` 只在开关开启且服务商配置完整时调用；Key AES-256-GCM 加密存库，主密钥 `APP_SECRET` 来自环境变量；永远不回显；失败回退规则建议；开发期用本地 mock HTTP 服务器测试，**不真实调用**。
- **文件**：落盘到 `UPLOAD_DIR`（生产 `/www/devman/uploads`），uuid 文件名，按年月分目录，下载走鉴权接口。

### 3.4 定时任务清单

| 队列 | 触发（Asia/Shanghai） | 做什么 | 任务 |
|---|---|---|---|
| plan.autoLock | 每日 18:00 | 锁定日当天仍未锁定的计划，记录「超时自动锁定」 | jobs_core |
| acceptance.autoPass | 每日 18:00 | 验收截止对未抽中任务自动通过 | jobs_core |
| evidence.reminder | 每日 09:00 | 证据截止前 3/1 天提醒 | jobs_core |
| cycle.timeout | 每日 10:00 | 周期变更 2 个工作日未审提醒审批人+BOSS | jobs_core |
| settlement.overdue | 每日 10:00 | 超第 5 个工作日未发布提醒 | jobs_core |
| content.overdue / support.confirm | 每日 10:00 | 评估超时 2/5 个工作日；销售确认超时 | jobs_sales |
| suggestions.daily | 每日 09:00 | 规则引擎（可选 AI）生成建议 | jobs_sugg（P0b） |
| digest.weekly / cd.reminder | 周一 09:00 / 每月 15 日 09:00 | 周摘要、C/D 提醒 | jobs_sugg（P0b） |

时间窗口天数、阈值全部取自规则参数（Q08 已拍板可配置），修改参数下一考核月生效。

---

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

## 6. 数据库设计初稿

### 6.1 约定（ADR-0007）

- 表名**单数 snake_case**（`app_user` 避开保留字 `user`），字段 snake_case；主键 `id bigint generated always as identity`；业务编号另设唯一列（如 `task_no`）。
- 时间 `timestamptz`（以 Asia/Shanghai 展示）；日期 `date`，经类型解析器以 `YYYY-MM-DD` 字符串进出，避免时区漂移。
- 分值/人天 `numeric(8,2)`，解析为 number；**人天按 0.5 颗粒**（CHECK）；**跨月预分每月四舍五入到 0.1，验收补足月使合计恰好等于任务分 P**（手册未规定舍入，本规则为总管补充，见 requirements 与 §16 备注）。
- 枚举用 `text` + CHECK（比 PG enum 好迁移）；JSON 快照用 `jsonb`。
- 所有表有 `created_at`、`updated_at`；需乐观并发的表有 `version int`；软删除仅用于有历史引用的主数据（`is_active`），业务数据不物理删除。
- **迁移规则**：`apps/api/migrations/NNNN_<说明>.sql` **只新增、不修改旧文件**（执行器校验和，改动即失败）；先改 `data-model.md` 再写迁移；破坏性变更走「扩展→迁移数据→收缩」三步；每个迁移文件一个事务；上线迁移需用户批准。

### 6.2 表清单（初稿，随任务细化；列只列关键项）

**身份与权限（TK 迁移 0002）**
- `app_user`：username(unique)、display_name、email、phone、password_hash、status(active/disabled)、primary_role_id、kpi_role_id、org_unit_id、wecom_userid(预留)、token_version、failed_login_count、locked_until、must_change_password、assess_adjust(jsonb, 新人/请假/免考核)。
- `role`：code(unique)、name、description、data_scope、is_default、is_immutable、is_active。 `permission`：code(unique)、menu_key、action_key、manual_code(手册权限码别名)、group_name、sensitive。 `role_permission`(role_id, permission_id)。
- `user_role`(user_id, role_id, is_primary)。 `user_permission_override`(user_id, permission_id, effect grant/revoke, reason, granted_by)。 `user_scope_override`(user_id, scope, reason, confirmed_by)。
- `org_unit`：type(team/group)、name、parent_id、leader_user_id。 `kpi_role`：code、floor/cap(A,B,C,D 各两列)、redeemable_total、band_json、is_active。

**审计（0003）**：`audit_log`(actor_id, action, target_type, target_id, before jsonb, after jsonb, reason, result, request_id, created_at；**触发器禁止 UPDATE/DELETE**)。

**配置（0004）**：`work_type`(code, category, name, fixed_points, default_days, accept_mode full/sample/…, is_system, is_active)；`dod_template`(work_type_code, name, deliverables, criteria, evidence_req, is_default)；`rule_version`(version_no, effective_month, status, created_by, approved_by, snapshot jsonb)；`rule_param`(key, value jsonb, effective_month, rule_version_id；unique(key,effective_month))；`calendar_day`(day date PK, kind work/rest/adjust_work, note)；`notification_template`(event, title_tpl, body_tpl, channel, enabled)；`suggestion_rule`(code, name, priority, scope, condition jsonb, prompt, output_constraint jsonb, enabled, is_preset)；`system_setting`(key, value jsonb)；`init_baseline`(kind, payload jsonb, version)。

**计划、任务、验收（0005）**：`period`(month 'YYYY-MM' unique, status, timeline jsonb)；`monthly_plan`(user_id, period_id, status draft/confirmed/locked, confirmed_at, locked_at, locked_by, auto_locked)；`plan_objection`(plan_id, scope, reason, resolution, resolved_by)；`task`(task_no unique, title, owner_id, project_id null, category A/B/C/D/W4, work_type_code, work_type_snapshot jsonb, fixed_points, priority P0–P3, status, start_date, due_date, plan_days, progress, dod_snapshot jsonb, is_cross_month, is_sampled, source_type/source_id, created_by, period_id)；`task_month_alloc`(task_id, month, plan_days D_m, prepaid_points, settled bool)；`task_change_log`；`task_evidence`(task_id, version, text, links jsonb, submitted_at, is_late)；`attachment`(owner_type, owner_id, stored_name uuid, original_name, mime, size, sha256, uploaded_by)；`acceptance`(task_id, reviewer_id, result pass/fail/auto_pass, reason, mode full/sample, decided_at, is_self_review_exception)；`cycle_change_request`(task_id, applicant_id, approver_id, before jsonb, after jsonb, reason, status, count_no, decided_at)；`notification`(user_id, event, title, body, link, read_at)。

**结算（0006）**：`settlement_batch`(period_id, status draft/published, version, published_by, published_at)；`settlement_row`(batch_id, user_id, a/b/c/d points, total, a_rate, a_share, feedback, kpi_raw/capped/score, rule_version_no, detail jsonb；已发布行不可更新)；`appeal`(type 结算/验收/调分/计算/程序, applicant_id, target jsonb, status, handler_id, result, escalated)。

**销售侧（0007）**：`support_ticket`(ticket_no, customer, model, fw_version, issue, repro, expected_at, contact, submitter_id, priority, tier S1/S2/S2L/project, status, assignee_id, root_cause, action, verification, confirmed_at, task_id)；`support_ticket_event`；`content_demand`(demand_no, title, audience, expected_at, kind, refs, format, submitter_id, status, reviewer_id, claimer_id, task_id)；`content_demand_event`；`content_topic`(团队池选题，P1 页面)。

**AI（0008，P0b）**：`ai_provider`(name, protocol, base_url, api_key_ciphertext, key_last4, timeout_ms, retries, enabled)；`ai_model`(provider_id, model_id, capability, context_window, is_default)；`ai_route`(feature, primary_model_id, fallback_model_id, enabled default false)；`suggestion_run`(user_id, rule_ids, source rule/ai, prompt_version, input_hash, output jsonb, fallback_reason)。

**P1 预留（不在本轮迁移）**：project、project_member、milestone、project_risk、community_log、exception_record。pg-boss 自建 `pgboss` schema。

---

## 7. 权限模型实现

1. **目录**：`permission` 表存全部权限（原型 key 体系：菜单 key + 动作 key + 9 个字段权限，每条带手册权限码别名 `manual_code`，Q19）。
2. **有效权限** = 主角色 ∪ 附加角色权限 + 个人授予 − 个人移除（**个人移除优先**）；硬规则：`role.manage`/`config.admin`/`score.view.*` 不可个人授予；`score.adjust` 个人授予仅限组长/经理/BOSS；BOSS 不可变（`is_immutable`）。解析是 `packages/shared/permissions` 的**纯函数**（TK-13 先测后码，T-19）。
3. **数据范围**：`self/group/team/related/all`，取各角色最大值，可被用户覆盖（覆盖到 team/all 要二次确认+原因+审计）。`buildScopeClause(ctx, cols)` 返回 `{sql, params}`，所有列表/详情 repository 方法必须调用它。`related`（销售）= 自己提交的支持单/内容需求。
4. **守卫**：Nest 全局守卫**默认拒绝**；`@Public()` 仅登录/健康检查；`@RequirePerm('perm.code')` 声明所需权限；测试遍历所有路由断言「要么 @RequirePerm 要么 @Public」。
5. **自审禁止**：`assertNotSelfReview(actor, task)`；批量操作自动排除自己的任务并返回排除数；BOSS 例外自审必须带标记并写审计。验收人映射在引擎里（组长→经理、经理→BOSS…）。
6. **会话**：JWT（HS256）放 httpOnly Cookie `rdw_session`，载荷含 `sub`、`tv`（token_version）；每请求校验用户状态与 `tv`，改密/停用/重置即失效；非 GET 请求需带 `X-Requested-With: rdw` 且 SameSite=Lax（轻量 CSRF 防护）；登录 5 次错锁 15 分钟；有效期 8 小时，「保持登录」7 天。
7. **前端**：`/api/auth/me` 返回 `{user, roles, permissions[], scopes}`；菜单和按钮据此显示；无权限路由进 P-45；**后端独立鉴权，不信任前端**。
8. **测试**：权限解析纯函数表驱动；`authz-matrix`（TK-97）遍历 OpenAPI 全路由 × 五角色，断言 200/403。

---

## 7.x 权限码表（用户 12/12 授权总管自定；种子 TK-33 以此为准）

- 编码格式 `模块.动作`：与需求 R-ROLE-07/08/12 已写定的 `role.manage`、`score.view.*`、`content.request.*` 及已合入的 `packages/shared/src/permissions/resolve.ts` 保持一致，故用点号而不用冒号。
- 角色 code 以 `packages/shared/src/enums.ts` 的 ROLE_CODES 为准：工=engineer、组=group_leader、经=manager、B=boss、销=sales_ops。BOSS 恒拥有全部权限（R-ROLE-02/12）；community.view 对 BOSS 只是不默认显示菜单（Q20），权限仍拥有。
- menu_key/action_key 取原型 key（pages.md §5）；manual_code 存本表 code（手册未单列的按本表）。
- 不可个人授予：role.manage、config.admin、score.view.*；score.adjust 个人授予仅限组长/经理/BOSS（R-ROLE-07）。

| 权限码 | 中文名 | 原型 menu/action | engineer | group_leader | manager | boss | sales_ops | 敏感 | 依据 |
|---|---|---|---|---|---|---|---|---|---|
| `workbench.view` | 工作台 | workbench/view | ✓ | ✓ | ✓ | ✓ | ✓ | 否 | pages P-02 |
| `mywork.view` | 我的计划与任务 | mywork/view | ✓ | ✓ | ✓ | ✓ |  | 否 | R-ROLE-01，P-03 |
| `suggestions.view` | 工作建议 | suggestions/view | ✓ | ✓ | ✓ | ✓ | ✓ | 否 | §18，P-06 |
| `task.create` | 新建任务 | new-task/create |  | ✓ | ✓ | ✓ |  | 否 | §3.1 表，pages 注①（工程师自建需确认，默认不给） |
| `task.evidence` | 提交任务证据 | mywork/evidence | ✓ | ✓ | ✓ | ✓ |  | 否 | R-ROLE-01（本人任务交证据）；12/14 补入 |
| `task.progress` | 更新任务进度 | mywork/progress | ✓ | ✓ | ✓ | ✓ |  | 否 | R-ROLE-01（本人任务报进度/流转）；12/14 补入 |
| `team_plan.view` | 组内/团队计划与任务 | team-plan/view |  | ✓ | ✓ | ✓ |  | 否 | §3.1 表，P-19 |
| `plan.lock` | 编制/锁定月度计划 | team-plan/lock |  |  | ✓ | ✓ |  | 否 | §3.1 表（经理编制/锁定计划），§7 |
| `team.manage` | 团队管理 | team-admin/view |  | ✓ | ✓ | ✓ |  | 否 | §3.1 表，P-20 |
| `cycle.approve` | 审批周期变更 | team-plan/cycle-approve |  | ✓ | ✓ | ✓ |  | 否 | §3.1 表，R-ROLE-23 |
| `cycle.adjust` | 直接调整任务周期 | team-plan/cycle-adjust |  |  | ✓ | ✓ |  | 否 | §3.1 表（经理审批/直接调整、BOSS 直接调整） |
| `acceptance.review` | 验收/抽查 | acceptance/review |  | ✓ | ✓ | ✓ |  | 否 | R-ROLE-20~24，P-21 |
| `settlement.view` | 结算中心 | settlement/view |  |  | ✓ | ✓ |  | 否 | §3.1 表（组长不能发布结算），P-22 |
| `settlement.publish` | 发布结算 | settlement/publish |  |  | ✓ | ✓ |  | 是 | §3.1 表，R-ACC-06 |
| `settlement.unlock` | 解锁结算 | settlement/unlock |  |  |  | ✓ |  | 是 | §3.1 表（BOSS 解锁结算） |
| `anomaly.view` | 异常看板 | anomalies/view |  | ✓ | ✓ | ✓ |  | 否 | §17，P-23 |
| `anomaly.record` | 记录异常 | anomalies/record |  |  | ✓ | ✓ |  | 否 | §3.1 表（经理异常记录） |
| `appeal.view` | 申诉与调分（入口） | appeals/view | ✓ | ✓ | ✓ | ✓ |  | 否 | §17，P-16 |
| `appeal.handle` | 处理申诉 | appeals/appeal-handle |  | ✓ | ✓ | ✓ |  | 否 | §3.1 表，pages §5 |
| `project.view` | 项目 | projects/view | ✓ | ✓ | ✓ | ✓ |  | 否 | §6，P-07 |
| `project.create` | 新建项目 | projects/project-create |  |  | ✓ | ✓ |  | 否 | pages §5（经理项目全套） |
| `project.edit` | 编辑项目 | projects/project-edit |  |  | ✓ | ✓ |  | 否 | pages §5 |
| `project.delete` | 删除项目（软删） | projects/project-delete |  |  | ✓ | ✓ |  | 否 | pages §5 |
| `project.review` | 项目评审 | projects/project-review |  |  | ✓ | ✓ |  | 否 | pages §5 |
| `project.task` | 项目内任务 | projects/project-task |  | ✓ | ✓ | ✓ |  | 否 | pages §5（组长含 project-task） |
| `project.member` | 项目成员 | projects/project-member |  |  | ✓ | ✓ |  | 否 | pages §5 |
| `project.milestone` | 项目里程碑 | projects/project-milestone |  |  | ✓ | ✓ |  | 否 | pages §5 |
| `project.risk` | 项目风险 | projects/project-risk |  | ✓ | ✓ | ✓ |  | 否 | pages §5（组长含 project-risk） |
| `project.archive` | 项目归档 | projects/project-archive |  |  | ✓ | ✓ |  | 否 | pages §5 |
| `content.pool.view` | 内容团队池 | content-pool/view | ✓ | ✓ | ✓ | ✓ |  | 否 | §10，P-09 |
| `community.view` | 我的社区 | community/view | ✓ | ✓ | ✓ | ✓ |  | 否 | §11，Q20（BOSS 默认不显示，可授权） |
| `support.view` | 支持中心/我提交的支持单 | support/view | ✓ | ✓ | ✓ | ✓ | ✓ | 否 | §9，P-12/P-13 |
| `support.create` | 提交支持单 | support/support-create | ✓ | ✓ | ✓ | ✓ | ✓ | 否 | §3.1 表（销售提交支持单），pages §5 |
| `support.delete` | 删除支持单 | support/support-delete |  | ✓ | ✓ | ✓ | ✓ | 否 | pages §5（销售含删除） |
| `support.evaluate` | 支持单评估 | support/support-evaluate |  | ✓ | ✓ | ✓ |  | 否 | pages §5 |
| `support.review` | 支持单审核 | support/support-review |  | ✓ | ✓ | ✓ |  | 否 | pages §5 |
| `support.assign` | 支持单指派 | support/support-assign |  | ✓ | ✓ | ✓ |  | 否 | pages §5 |
| `support.claim` | 支持单认领 | support/support-claim | ✓ | ✓ | ✓ | ✓ |  | 否 | pages §5（工程师含 support-claim） |
| `content.request.view` | 内容需求 | content-demand/view | ✓ | ✓ | ✓ | ✓ | ✓ | 否 | §10，P-10 |
| `content.request.create` | 提交内容需求 | content-demand/content-demand-create |  | ✓ | ✓ | ✓ | ✓ | 否 | §3.1 表（销售提交内容需求） |
| `content.request.delete` | 删除内容需求 | content-demand/content-demand-delete |  | ✓ | ✓ | ✓ | ✓ | 否 | pages §5 |
| `content.request.review` | 内容需求评估 | content-demand/content-demand-evaluate |  |  | ✓ | ✓ |  | 否 | R-ROLE-12（评估=研发经理） |
| `content.request.approve` | 内容需求审核 | content-demand/content-demand-review |  | ✓ | ✓ | ✓ |  | 否 | pages §5 |
| `content.request.assign` | 内容需求指派 | content-demand/content-demand-assign |  | ✓ | ✓ | ✓ |  | 否 | R-ROLE-12（指派=经理/组长） |
| `content.request.claim` | 内容需求认领 | content-demand/content-demand-claim | ✓ | ✓ | ✓ | ✓ |  | 否 | R-ROLE-12（认领=工程师/组长/经理） |
| `overview.view` | 经营总览 | overview/view |  |  |  | ✓ |  | 否 | P-25（BOSS 固定） |
| `report.view` | 报表 | reports/view |  |  | ✓ | ✓ |  | 否 | P-24 |
| `settings.view` | 系统设置 | settings/view |  |  |  | ✓ |  | 否 | P-26~44（仅 BOSS） |
| `config.admin` | 规则/参数/工作类型配置 | settings/config-admin |  |  |  | ✓ |  | 是 | R-ROLE-07（不可个人授予），R-CFG-12 |
| `user.manage` | 用户管理 | settings/user-manage |  |  |  | ✓ |  | 是 | §3.1 表（BOSS 管理用户），R-ROLE-10 |
| `points.view` | 我的积分与结算 | points/view | ✓ | ✓ | ✓ | ✓ |  | 否 | R-ROLE-01，P-15 |
| `notification.view` | 消息中心 | notification-center/view | ✓ | ✓ | ✓ | ✓ | ✓ | 否 | P-17 |
| `profile.view` | 个人中心 | profile/view | ✓ | ✓ | ✓ | ✓ | ✓ | 否 | P-18 |
| `score.self` | 个人分数明细（仅本人） | field/score.self | ✓ | ✓ | ✓ | ✓ |  | 是 | §3.3 |
| `score.team` | 团队分数汇总 | field/score.team |  | ✓ | ✓ | ✓ |  | 是 | §3.3 |
| `score.view.group` | 查看本组个人分数 | field/score.view.group |  | ✓ |  | ✓ |  | 是 | R-ROLE-08（不可个人授予） |
| `score.view.team` | 查看团队个人分数 | field/score.view.team |  |  | ✓ | ✓ |  | 是 | R-ROLE-08（不可个人授予） |
| `score.view.all` | 查看全部个人分数 | field/score.view.all |  |  |  | ✓ |  | 是 | R-ROLE-08（仅 BOSS） |
| `score.adjust` | 调分 | field/score.adjust |  |  | ✓ | ✓ |  | 是 | R-ROLE-09（组长默认无） |
| `export.personal` | 导出个人数据 | field/export.personal | ✓ | ✓ | ✓ | ✓ | ✓ | 是 | §3.3 |
| `export.team` | 导出团队数据 | field/export.team |  |  | ✓ | ✓ |  | 是 | §3.3 |
| `audit.view` | 查看审计日志 | field/audit.view |  |  |  | ✓ |  | 是 | §3.3（仅 BOSS） |
| `role.manage` | 角色与权限管理 | field/role.manage |  |  |  | ✓ |  | 是 | R-ROLE-07，§3.3（仅 BOSS） |
| `backup.restore` | 备份恢复 | field/backup.restore |  |  |  | ✓ |  | 是 | §3.3（仅 BOSS） |
| `settings.ai` | AI 设置 | field/settings.ai |  |  |  | ✓ |  | 是 | §3.3（仅 BOSS） |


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

## 9. 测试策略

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

### 9.3 TDD 与防作弊
引擎、权限、验收、周期变更等 10 个标 TDD 的任务**两步走**：第 1 次调用只写测试（总管确认「红且红得对」，并审测试本身有无放宽/`skip`/`only`/`expect(true)`）；第 2 次调用写实现，**测试文件只读**（护栏脚本对比 diff 必须为空）。

### 9.4 测试数据库
`TEST_DATABASE_URL` 指向一个 PG18 实例（用户机/CI 服务容器）；未设置时用 `embedded-postgres`（需用户批准安装）；两者都没有则集成测试**明确报告「未运行」**，不静默通过。

---

## 10. 环境检查（只检查，未安装任何东西；检查时间 2026-12-11 19:06 北京时间）

### 10.1 本机（开发箱）结果

| 项 | 结果 | 结论 |
|---|---|---|
| 系统 | Debian GNU/Linux 13 (trixie)，普通用户 `box`，**无 sudo**，无 docker | 不能 `apt install`、不能起容器；目标机是 Ubuntu 22.04/24.04，与此不同 |
| Node.js | v24.22.3（`/usr/local/bin/node`） | ✅ ≥20；但 pg-boss 11 要求 ≥22，部署机装 Node 22 LTS |
| pnpm / npm | 10.34.6 / 11.21.1 | ✅ |
| PostgreSQL 服务端 | **未安装**（`/usr/lib/postgresql/17/bin` 里只有 psql/pg_dump 等客户端工具，没有 `postgres`/`initdb`；5432 无监听） | ❌ 本机现在跑不了 PG18 |
| PostgreSQL 客户端 | `psql`/`pg_dump` 17.12 | ⚠️ 只有客户端，且 **17 版 `pg_dump` 不能导出 18 版服务端**；备份脚本需 18 版客户端（目标机装 `postgresql-client-18`） |
| 能否装 PG18 | pgdg 的 trixie 仓库可访问（HTTP 200），但装包需要 root；npm 上有 `embedded-postgres@18.3.0-beta.17`（PG 二进制随包，约 59MB，用户态安装，无需 root）| ⚠️ **推荐 TK-07 把 `embedded-postgres` 加入 devDependencies 用于测试**；是否能在 trixie 上运行**我没试**（避免违反「只检查」），TK-07 第一步就验证；不行则请你提供一个 PG18 连接串 |
| Chrome | Google Chrome 157.0.8103.78；`--headless=new --no-sandbox` 可启动（有无害的 dbus 告警） | ✅ 可做 E2E 与浏览器检查（用 playwright-core 指向它） |
| nginx / systemd | 未装 nginx；本箱 PID 1 是 tini，**没有 systemd**，也无 root | ⚠️ **部署脚本无法在本机完整演练**；`nginx -t`、`systemd-analyze verify` 要在目标 Ubuntu 上验证（风险 R5） |
| `/www` 目录 | 不存在，且无权创建 | 开发用 `UPLOAD_DIR=./.data/uploads`；`/www/devman/uploads` 由部署脚本在目标机（需 root）创建 |
| 资源 | 8 核、16GB 内存、/workspace 剩余约 49GB | ✅ |
| 网络 | npm registry 可访问（已用于核对版本） | ✅；开发箱环境变量 `DEEPSEEK_API_KEY` **存在**（只检查了是否存在，未读取值、未调用） |

### 10.2 目标服务器（待你提供）
需要：Ubuntu 22.04/24.04、能否装 Node 22 LTS（NodeSource）与 PG18（pgdg 仓库）、NGINX、内网 IP/域名、执行部署的人。我只交付 `deploy/` 脚本与文档，**不碰你电脑和生产机**。

### 10.3 需要你拍板的环境动作（二选一）
① 批准在 `apps/api` devDependencies 里安装 `embedded-postgres`（项目内、无 root，仅测试用）；② 你给一个可用的 PG18 测试库连接串（放环境变量 `TEST_DATABASE_URL`）。两者都没有，所有集成测试无法跑，M1 以后全部受阻。

---

## 11. 开发执行方式（总管 ↔ DeepSeek）

沿用 `_standards` 的流水线，按本项目收紧：

1. **一次调用一件事**：每个任务 ≤5 个文件、约 300 行；写入范围白名单（§13 每个任务的「写入范围」），范围外的文件一律丢弃并计一次步内重试；TDD 任务分「测试→实现」两次调用。
2. **模型**：默认 `deepseek-flash`（thinking 关、temperature 0）；标 `v4-pro` 的任务（权限、积分、验收、周期变更、事务/并发、AES/SSRF、pg-boss）直接用 `deepseek-v4-pro`；flash 步内重试 2 次仍失败的任务升级到 v4-pro。**旧名 deepseek-chat / deepseek-reasoner 已停用，不得使用。**
3. **上下文包**：`scripts/ai/pack_context.py` 按任务卡拼：system（AGENTS.md 三层+术语表）→ 本里程碑稳定资料（契约片段、数据模型、目录树）→ 变化内容（任务、现有代码范例、报错）；稳定前缀在前以命中缓存；密钥与 `.env` 永不入包。
4. **输出协议与护栏**：DeepSeek 返回「元信息 JSON + 文件块」；`guard.py` 校验路径白名单、SEARCH 唯一匹配、`finish_reason=length` 拒收、密钥与危险写法扫描（`eval`/`innerHTML`/`v-html`/拼接 SQL）、实现步测试零改动。
5. **审核（总管）**：规格符合性 → 代码质量/安全（OWASP Top 10:2025 对照）→ 实跑。**只按任务 DoD 判**：P0/P1 问题打回，P2 进 backlog 不计返工；同一任务**最多返工 3 轮**，仍不过则停下告诉你卡在哪里。审查口径：「审查打回」才算 1 轮；格式错误、检查失败后的自动修正算步内重试（每步最多 2 次）。
6. **并行**：写入范围不相交且依赖已满足的任务可并行发给 DeepSeek（最多 3 路），审核仍逐个进行。
7. **成本与避峰**：账本记录 token 与缓存命中；预算超 80% 暂停。DeepSeek 高峰价约为平时 2 倍（北京时间工作日约 09:00–12:00、14:00–18:00），**周末的 M1/M2 反而是低价时段**；周一的任务尽量在周日夜里把后端批量跑完。费用估算：约 130～180 次调用，量级在几美元，**未实测**。
8. **金标准演练**：TK-19（`eng_cap`，容量/缓冲纯函数）作为第一个真实任务，走完「打包→调用→护栏→检查→审→提交」全流程，确认脚本可用后再批量推进；本轮规划阶段**没有调用 DeepSeek**。
9. **提交**：一个任务一个提交，格式 `<type>(<scope>): 中文说明`；只暂存本任务文件；回填 `docs/progress.md`（状态、审核意见、返工次数）。

---

## 12. 里程碑


| 里程碑 | 时间 | 任务数 | 主题 |
|---|---|---:|---|
| **M0 工程骨架与契约基线** | 周五晚（12/11 夜） | 11 | 方案确认后立即开始；总管工具链、契约、原型切片，骨架可运行，四项检查全绿 |
| **M1 基础能力与计分引擎** | 周六（12/12） | 28 | 认证、RBAC、审计、初始化种子、全部纯函数引擎及 T-01～T-20 测试、前端外壳与登录 |
| **M2 月度闭环** | 周日（12/13） | 32 | 计划→任务→证据→验收→跨月→积分→结算，通知与 pg-boss，P-02/03/04/05/15/17/18/19/21/22 |
| **M3 销售侧、设置、P0b、部署与验收** | 周一（12/14） | 27 | 支持/内容需求、设置页、初始化、建议规则与 AI 设置(P0b)、部署交付、E2E、权限矩阵测试、文档 |

### M0 工程骨架与契约基线（周五晚（12/11 夜））
- `pnpm lint/typecheck/test/build` 在空工程全绿；CI 配置与护栏脚本就绪
- OpenAPI 基础契约与合并脚本、数据模型约定、术语表
- 原型切片（CSS 令牌、四套主题、每页渲染片段）
- api 骨架（健康检查、统一错误）、DB 层、迁移执行器、测试夹具、web 骨架、shared 骨架
- **退出条件**：你确认 plan.md；你完成 §10.3 的环境动作；金标准演练（TK-TK-19）通过

### M1 基础能力与计分引擎（周六（12/12））
- 登录/登出/改密/锁定可用；RBAC 守卫与数据范围构造器；审计表（防篡改）
- 全部纯函数引擎及 **T-01～T-20 测试向量全绿**（积分、跨月、KPI、实时四层、计划校验、验收规则、周期变更、插单缓冲）
- 初始化种子（五角色矩阵、19 个工作类型、参数、DoD/通知模板、11 条建议规则）+ `create-boss`/`seed:init`/`seed:demo`
- 用户与角色管理 API
- 前端外壳（侧栏/顶栏无视角切换、路由守卫、403 页）、基础组件、四套主题、登录页（企微扫码区灰显）
- **退出条件**：BOSS 可登录并创建用户；引擎与权限测试全绿；四项检查绿

### M2 月度闭环（周日（12/13））
- 计划→任务→证据→验收→积分→结算闭环后端与对应页面（P-02/03/04/05/15/17/18/19/21/22）
- 跨月预分与补足端到端正确（与手册示例一致）
- pg-boss：自动锁定、自动通过、各类提醒；站内通知；文件上传下载（鉴权、白名单）
- 规则参数/工作类型/日历/期间服务 API
- **退出条件**：一个完整月度闭环可在界面里跑通；积分数字与手册示例一致

### M3 销售侧、设置、P0b、部署与验收（周一（12/14））
- 销售侧：支持单（P-12/13/14）与内容需求（P-10）全流程
- 设置页：用户/角色/工作类型/参数/日历/初始化（P-27/29/31/34/36/43）
- P0b：建议规则引擎+页面（P-06）、AI 通道+设置页（P-39，默认关、可测试连接）
- 部署交付（nginx/systemd/脚本/部署文档）、3 条 E2E、全接口权限矩阵与安全扫描、README/进度归档
- **退出条件**：§15 验收清单全部满足；四项检查全绿

> 排期现实：98 个任务，每个任务（调用+护栏+测试+审核）按平均 8～10 分钟估，纯串行约 14～16 小时，加 30% 返工约 20 小时；靠 3 路并行和 DoD 全自动检查才能压进 3 天。**落后时按 §14 砍，不拖到周一晚上才告诉你。**

---

## 13. 任务清单

> 字段：模型 flash/v4-pro；「总管」表示由我亲自写（契约、工具链、切片、归档），不交给 DeepSeek。⚑P0b = 第一批砍线。「依赖」必须全部 done 才能开始。写入范围均为完整相对路径（支持 `*`/`**` 通配），护栏脚本直接按它放行。

### 13.1 总表（一行一个任务）

#### M0 工程骨架与契约基线
| ID | 标题 | 模型 | 依赖 | 页面 | 规则/向量 |
|---|---|---|---|---|---|
| TK-01 | Monorepo 脚手架与四项检查 | flash | — | — | SC-05 |
| TK-02 | 契约基线：OpenAPI 基础文件+合并脚本、通用组件、数据模型约定 | 总管 | TK-01 | — | plan §8 |
| TK-03 | 原型切片：提取 CSS 令牌/四套主题/每页渲染片段 | 总管 | TK-01 | — | UI 方针 |
| TK-04 | API 骨架：Nest+Fastify、配置、请求 ID、统一错误过滤器、健康检查 | flash | TK-01, TK-02 | — | SC-04 |
| TK-05 | 数据库层：pg Pool、事务助手、类型解析、查询接口 | flash | TK-04 | — | ADR-0001 |
| TK-06 | 迁移执行器（只新增、校验和、拒绝改旧文件）+ 基线迁移 | flash | TK-05 | — | 迁移规范 |
| TK-07 | 测试数据库夹具：临时库创建/清理、测试 App 工厂、数据工厂 | flash | TK-06 | — | 测试策略 |
| TK-08 | Web 骨架：Vue3+TS+Vite、路由、Pinia、api client、vitest | flash | TK-01, TK-02 | — | 前端方案 |
| TK-09 | shared 骨架：错误码、枚举、OpenAPI 类型生成脚本 | flash | TK-02 | — | ADR-0003 |
| TK-10 | 总管工具链：pack_context、DeepSeek 调用封装、护栏、提示词版本 | 总管 | TK-01 | — | 标准库 M3,M7,M8 |
| TK-11 | CI 与契约检查：workflow、OpenAPI 路由一致性检查 | 总管 | TK-04, TK-08, TK-09, TK-02 | — | — |

#### M1 基础能力与计分引擎
| ID | 标题 | 模型 | 依赖 | 页面 | 规则/向量 |
|---|---|---|---|---|---|
| TK-12 | 迁移 0002：身份与权限表 | flash | TK-06 | — | R-ROLE-01～12 |
| TK-13 | 权限解析纯函数（并集/个人覆盖/移除优先/范围取大/硬规则） | pro | TK-09 | — | R-ROLE-04～09；T-19 |
| TK-14 | 认证：登录/登出/当前用户/改密/锁定（JWT httpOnly Cookie） | pro | TK-12, TK-05, TK-02 | P-01,P-18 | Q06 |
| TK-15 | 权限服务与守卫：PermissionService、@RequirePerm、@Public、当前用户 | pro | TK-13, TK-14 | — | R-ROLE-04～06；ADR-0002 |
| TK-16 | 数据范围 SQL 构造器与自审禁止 | pro | TK-15 | — | R-ROLE-06,20～24 |
| TK-17 | 审计日志：追加表、写入服务、防篡改触发器 | flash | TK-12, TK-15 | — | R-SYS-03 |
| TK-18 | Clock 服务与工作日历纯函数 | flash | TK-09 | — | R-CYCLE-01 |
| TK-19 | 引擎：容量/缓冲/负荷/WIP | flash | TK-18 | — | R-CAP-01～02；T-01 |
| TK-20 | 引擎：跨月预分与补足 | pro | TK-18 | — | R-XM-01～06；T-02～T-07 |
| TK-21 | 引擎：积分聚合、A 完成率/占比、两档反馈 | pro | TK-20 | — | R-POINT-01/05；T-08,10,11,12 |
| TK-22 | 引擎：KPI 结算分与等级 | flash | TK-09 | — | R-KPI-01～04；T-09 |
| TK-23 | 引擎：实时分数四层 | pro | TK-21 | — | R-POINT-02 |
| TK-24 | 引擎：计划校验与特殊月调整 | flash | TK-19 | — | R-PLAN-02/04；T-11 |
| TK-25 | 引擎：验收规则（抽检、自审排除、证据字数、自动通过） | pro | TK-13 | — | R-ACC-01～07；T-14,15,18 |
| TK-26 | 引擎：周期变更规则 | flash | TK-18 | — | R-CYCLE-10～15；T-16,17 |
| TK-27 | 引擎：插单缓冲与 P3 延后建议 | flash | TK-19 | — | R-INS-01～03；T-13 |
| TK-28 | 前端样式：令牌、四套主题、基础样式、主题切换 store | flash | TK-03, TK-08 | C-02 | UI 方针 |
| TK-29 | 基础组件 A：Button/Tag/Card/StatCard/Empty/Loading/Error/Modal/Toast | flash | TK-28 | C-03 | — |
| TK-30 | 基础组件 B：DataTable/Pagination/表单控件/Tabs/日期与 0.5 步进数字 | flash | TK-29 | C-03 | — |
| TK-31 | 应用外壳：侧栏、顶栏（无视角切换）、路由守卫、403 页 | flash | TK-29, TK-14 | C-01,C-02,P-45 | 老板：去掉视角切换 |
| TK-32 | 登录页 P-01（企微扫码区灰显「未启用」） | flash | TK-31 | P-01 | Q01,Q06 |
| TK-33 | 种子 A：权限目录与五角色默认矩阵 | flash | TK-12, TK-17 | — | R-ROLE-02,07,13；Q19 |
| TK-34 | 迁移 0004：配置表（工作类型、参数、版本、DoD、日历、通知模板、建议规则、系统设置） | flash | TK-06 | — | R-CFG-01～13 |
| TK-35 | 种子 B：19 个工作类型、参数默认值、KPI 角色 | flash | TK-34 | — | R-CFG-01,10,11；Q08,Q09,Q11 |
| TK-36 | 种子 C：DoD 模板、通知模板、11 条建议规则 | flash | TK-34 | — | R-SYS-01；R-AI-02 |
| TK-37 | 初始化服务与命令：create-boss、seed:init（幂等）、seed:demo（仅开发） | flash | TK-33, TK-35, TK-36, TK-14 | — | R-SYS-01；Q05,Q26 |
| TK-38 | 用户管理 API：列表/创建/编辑/停用/重置密码/角色/KPI 绑定 | pro | TK-15, TK-17, TK-37, TK-02 | P-27 | R-ROLE-10；R-SYS-06 |
| TK-39 | 角色与权限 API：矩阵读取/修改/恢复默认/自定义角色 | pro | TK-15, TK-17, TK-33, TK-02 | P-29 | R-ROLE-02～03,11 |

#### M2 月度闭环
| ID | 标题 | 模型 | 依赖 | 页面 | 规则/向量 |
|---|---|---|---|---|---|
| TK-40 | 迁移 0005：期间、计划、任务、证据、验收、周期变更、通知 | flash | TK-12, TK-34 | — | R-TASK-01～02；R-ACC |
| TK-41 | 规则参数服务与 API（RuleVersion、下月生效、二次确认、审计） | flash | TK-34, TK-35, TK-15, TK-17, TK-02 | P-34 | R-CFG-11～13；Q08 |
| TK-42 | 工作类型服务与 API | flash | TK-34, TK-35, TK-15, TK-17, TK-02 | P-31 | R-CFG-01 |
| TK-43 | 工作日历服务与 API（月视图、单日编辑、CSV 导入、周末默认生成） | flash | TK-34, TK-18, TK-15, TK-17, TK-02 | P-36 | R-CYCLE-01；Q21 |
| TK-44 | 期间服务：由日历+参数计算各阶段时间线与当前阶段 | pro | TK-41, TK-43, TK-19 | — | R-CYCLE-01～03；Q08,Q28 |
| TK-45 | 任务服务 A：创建/编辑/详情（快照、DoD 规则、生效后字段锁定） | pro | TK-40, TK-16, TK-17, TK-42, TK-24, TK-02 | P-05 | R-TASK-01,06；R-CYCLE-10 |
| TK-46 | 任务服务 B：状态机、列表（数据范围）、阻塞与滞更新查询 | pro | TK-45 | P-03,P-04,P-19 | R-TASK-02～05 |
| TK-47 | 月度计划服务：草稿/确认/异议/锁定/超时自动锁定 | pro | TK-46, TK-44, TK-24 | P-03,P-19 | R-PLAN-01～04 |
| TK-48 | 文件服务：上传/下载/鉴权/白名单/uuid 落盘 | pro | TK-40, TK-15, TK-17, TK-02 | — | Q07；老板：/www/devman/uploads |
| TK-49 | 证据提交与版本 | flash | TK-46, TK-48, TK-25 | P-04 | R-ACC-01～02 |
| TK-50 | 验收服务：队列、通过/驳回、批量、抽检、自动通过 | pro | TK-49, TK-25, TK-16, TK-17 | P-21 | R-ACC-03～08；T-14,18 |
| TK-51 | 周期变更服务：申请/审批/驳回/上级直调/D_m 重算 | pro | TK-46, TK-26, TK-20, TK-17 | P-04 | R-CYCLE-10～15；T-16,17 |
| TK-52 | 积分服务：按需推导月度积分与实时四层 | pro | TK-46, TK-50, TK-21, TK-20, TK-23, TK-22 | P-02,P-15 | R-POINT-01～05；R-KPI |
| TK-53 | 迁移 0006：结算与申诉表 | flash | TK-40 | — | R-SYS-04；R-EXC-02～03 |
| TK-54 | 结算服务：生成草稿/异常检查/发布/新版本 | pro | TK-52, TK-53, TK-44, TK-17 | P-22,P-15 | R-SYS-04；§7.4 |
| TK-55 | 申诉与调分（最小后端）：结算申诉、调分、escalated 状态 | flash | TK-54, TK-15 | P-16(P1 页面) | R-EXC-02～03；T-20 |
| TK-56 | 通知服务：站内通知、渠道接口、企微占位、模板渲染 | flash | TK-40, TK-36, TK-15 | P-17 | R-NOTIFY-01～03；Q01 |
| TK-57 | pg-boss 集成：启动、独立 schema、调度注册、幂等执行框架 | pro | TK-56, TK-18, TK-04 | — | R-NOTIFY-04；老板：pg-boss |
| TK-58 | 定时任务：自动锁定、验收自动通过、证据/变更/结算提醒 | pro | TK-57, TK-47, TK-50, TK-51, TK-54 | — | R-NOTIFY-04；R-ACC-06 |
| TK-59 | 工作台与团队视图 API | flash | TK-52, TK-46, TK-47 | P-02,P-19 | §11 |
| TK-60 | 个人中心 API：资料、改密码、通知偏好 | flash | TK-14, TK-56 | P-18 | — |
| TK-61 | P-02 工作台页（四角色指标卡+任务列表+实时四层卡） | flash | TK-31, TK-59, TK-52 | P-02 | — |
| TK-62 | P-03 我的计划与任务页 | flash | TK-31, TK-47, TK-46 | P-03 | — |
| TK-63 | P-05 新建任务页（DoD 模板、跨月分摊、计划校验提示） | flash | TK-31, TK-46, TK-42, TK-47 | P-05 | Q14 |
| TK-64 | P-04 任务详情页：查看、状态流转、进度、阻塞 | flash | TK-31, TK-46 | P-04 | — |
| TK-65 | P-04 任务详情：证据提交/附件上传/周期变更申请对话框 | flash | TK-64, TK-49, TK-51, TK-48 | P-04 | — |
| TK-66 | P-19 计划与任务（团队/本组）页 | flash | TK-31, TK-59, TK-47 | P-19 | — |
| TK-67 | P-21 验收中心页 | flash | TK-31, TK-50 | P-21 | — |
| TK-68 | P-22 结算中心页 | flash | TK-31, TK-54 | P-22 | — |
| TK-69 | P-15 我的积分与结算页 | flash | TK-31, TK-52, TK-54 | P-15 | Q13 |
| TK-70 | P-17 消息中心页 + 顶栏角标 | flash | TK-31, TK-56 | P-17 | — |
| TK-71 | P-18 个人中心页 | flash | TK-31, TK-60 | P-18 | — |

#### M3 销售侧、设置、P0b、部署与验收
| ID | 标题 | 模型 | 依赖 | 页面 | 规则/向量 |
|---|---|---|---|---|---|
| TK-72 | 迁移 0007：支持单与内容需求表 | flash | TK-40 | — | R-B；R-C |
| TK-73 | 支持单服务 A：提单、状态机、销售有限视图、事件时间线 | pro | TK-72, TK-46, TK-16, TK-56, TK-17, TK-02 | P-12,P-13,P-14 | R-B-01,07,08；Q17 |
| TK-74 | 支持单服务 B：档位计分、证据三项、销售确认/重开、去重 | pro | TK-73, TK-50, TK-49 | P-14 | R-B-02～06；Q14 |
| TK-75 | 内容需求服务 A：提交/撤回/评估/入池/权限码 | pro | TK-72, TK-46, TK-16, TK-56, TK-17, TK-02 | P-10 | R-C-03；R-ROLE-12 |
| TK-76 | 内容需求服务 B：指派/认领（并发安全）/执行/发布/销售确认与 C 类计分 | pro | TK-75, TK-50 | P-10 | R-C-01～04 |
| TK-77 | 定时任务（销售侧）：内容评估超时、支持确认超时 | flash | TK-58, TK-76, TK-74 | — | R-C-03；R-B-07 |
| TK-78 | P-12 支持中心页 + P-13 新建支持单页 | flash | TK-31, TK-73 | P-12,P-13 | — |
| TK-79 | P-14 支持单详情页 | flash | TK-78, TK-49 | P-14 | — |
| TK-80 | P-10 内容需求页 | flash | TK-31, TK-75 | P-10 | — |
| TK-81 | P-27 用户管理页（含设置台外框） | flash | TK-31, TK-38 | P-27 | — |
| TK-82 | P-29 角色与权限页 | flash | TK-81, TK-39 | P-29 | — |
| TK-83 | P-31 工作类型与分值页 | flash | TK-81, TK-42 | P-31 | — |
| TK-84 | P-34 规则参数页 | flash | TK-81, TK-41 | P-34 | Q08 |
| TK-85 | P-36 工作日历页 | flash | TK-81, TK-43 | P-36 | — |
| TK-86 | P-43 初始化模板页 + 初始化引导 | flash | TK-81, TK-37 | P-43 | R-SYS-01 |
| TK-87 | 工作台 A/B/C/D 结构图（ECharts） | flash | TK-61 | P-02 | 老板：ECharts |
| TK-88 | 建议规则引擎（11 条）与建议生成服务 ⚑P0b | pro | TK-21, TK-19, TK-36, TK-46 | P-06 | R-AI-01～03 |
| TK-89 | P-06 工作建议页 ⚑P0b | flash | TK-31, TK-88 | P-06 | — |
| TK-90 | 迁移 0008：AI 服务商/模型/路由/运行记录 ⚑P0b | flash | TK-34 | — | — |
| TK-91 | AI 通道 A：服务商配置、Key 加密只写不读、测试连接、SSRF 防护 ⚑P0b | pro | TK-90, TK-17, TK-15, TK-02 | P-39 | R-AI-06；Q02 |
| TK-92 | AI 通道 B：调用封装、功能开关默认关、回退规则、提示词安全 ⚑P0b | pro | TK-91, TK-88 | — | R-AI-04～05 |
| TK-93 | 定时任务：每日 09:00 建议生成、每周一摘要、每月 15 日 C/D 提醒 ⚑P0b | flash | TK-58, TK-88 | — | R-NOTIFY-01～02 |
| TK-94 | P-39 AI 设置中心页（精简版） ⚑P0b | flash | TK-81, TK-91 | P-39 | — |
| TK-95 | 部署交付：nginx 配置、systemd 单元、安装/迁移/备份脚本、部署文档 | flash | TK-04, TK-06, TK-48 | — | Q04；SC-04 |
| TK-96 | E2E 框架与 3 条关键流程（headless Chrome） | pro | TK-67, TK-68, TK-65, TK-32 | — | SC-01～03 |
| TK-97 | 全接口权限矩阵测试与安全扫描 | pro | TK-38, TK-39, TK-46, TK-74, TK-76, TK-54, TK-91, TK-48, TK-58 | — | SC-01；OWASP |
| TK-98 | 交付文档与进度归档 | 总管 | TK-95, TK-96, TK-97 | — | — |

### 13.2 任务详情（写入范围 + 可执行验收标准 DoD）

通用 DoD（**每个任务都要满足，不再逐条重复**）：`pnpm lint && pnpm typecheck && pnpm test && pnpm build` 全绿；改了接口→契约已先改且 `redocly lint` 通过；改了表→迁移文件为新增、已人工看过；无新增 `any`/`@ts-ignore`；无密钥/个人数据入库入日志；写入范围外零改动；SQL 全部参数化。

#### M0 工程骨架与契约基线

**TK-01　Monorepo 脚手架与四项检查**　`deepseek-flash`
- 依赖：—　页面：—　规则/向量：SC-05
- 写入范围：`package.json`、`pnpm-workspace.yaml`、`tsconfig.base.json`、`eslint.config.js`、`.prettierrc`、`.editorconfig`、`.nvmrc`、`.gitignore`、`.env.example`、`apps/*/package.json`、`apps/*/tsconfig*.json`、`packages/shared/package.json`、`packages/shared/tsconfig.json`
  - D1　空工程下 `pnpm install && pnpm lint && pnpm typecheck && pnpm test && pnpm build` 退出码全为 0　〔验证：命令〕
  - D2　`.nvmrc`=22，根 `engines.node` 为 `>=22.12`；包名为 @rdw/web、@rdw/api、@rdw/shared　〔验证：目检〕
  - D3　`.env.example` 只含变量名与占位值，无真实密钥　〔验证：`git grep -nE "(sk-|password=)" .env.example` 无输出〕

**TK-02　契约基线：OpenAPI 基础文件+合并脚本、通用组件、数据模型约定**　`总管`
- 依赖：TK-01　页面：—　规则/向量：plan §8
- 写入范围：`docs/api/openapi.base.yaml`、`docs/api/components/*.yaml`、`docs/api/paths/.gitkeep`、`scripts/openapi-merge.mjs`、`docs/architecture/data-model.md`、`docs/glossary.md`
  - D1　openapi.base.yaml 含通用响应、错误体 `{code,message,details?,requestId}`、分页 `{items,page,pageSize,total}`、cookie 鉴权、全部错误码枚举；`node scripts/openapi-merge.mjs` 把 base + `paths/*.yaml` 合并为 `docs/api/openapi.yaml`（生成物，提交入库）　〔验证：`node scripts/openapi-merge.mjs && pnpm exec redocly lint docs/api/openapi.yaml` 0 error〕
  - D2　错误码枚举与 plan.md §8.3 一致　〔验证：人工目检（总管）〕
  - D3　glossary.md 收录 requirements §2 术语　〔验证：目检〕

**TK-03　原型切片：提取 CSS 令牌/四套主题/每页渲染片段**　`总管`
- 依赖：TK-01　页面：—　规则/向量：UI 方针
- 写入范围：`docs/design/proto/**`、`scripts/proto-slice.py`
  - D1　生成 `tokens.css`、`themes.css`（4 套色调）、`components.css`；每个 P-xx 一份 `pages/P-xx.txt`（对应原型渲染函数源码+类名清单）　〔验证：`ls docs/design/proto/pages | wc -l` ≥ 24〕
  - D2　切片不含任何演示姓名/账号密码　〔验证：`git grep -nE "chenmo|tide\.dev|demo123" docs/design` 无输出〕

**TK-04　API 骨架：Nest+Fastify、配置、请求 ID、统一错误过滤器、健康检查**　`deepseek-flash`
- 依赖：TK-01, TK-02　页面：—　规则/向量：SC-04
- 写入范围：`apps/api/src/main.ts`、`apps/api/src/app.module.ts`、`apps/api/src/common/**`、`apps/api/src/config/**`、`apps/api/src/health/**`、`apps/api/test/health*.spec.ts`、`apps/api/vitest.config.ts`、`apps/api/package.json`
  - D1　`GET /api/health` 返回 200 `{status:"ok",version,db:"up|down"}`　〔验证：pnpm --filter @rdw/api test -t "health"〕
  - D2　未捕获异常返回 500 + `{code:"INTERNAL_ERROR",requestId}`，响应不含堆栈　〔验证：pnpm --filter @rdw/api test -t "error filter"〕
  - D3　校验失败返回 400 + `VALIDATION_FAILED` + details（字段级）　〔验证：pnpm --filter @rdw/api test -t "validation"〕
  - D4　环境变量缺失时启动失败并指出变量名（zod 校验）　〔验证：pnpm --filter @rdw/api test -t "config"〕

**TK-05　数据库层：pg Pool、事务助手、类型解析、查询接口**　`deepseek-flash`
- 依赖：TK-04　页面：—　规则/向量：ADR-0001
- 写入范围：`apps/api/src/db/**`、`apps/api/test/db*.spec.ts`
  - D1　`DbService.tx(fn)` 失败回滚、成功提交；嵌套调用复用同一连接　〔验证：pnpm --filter @rdw/api test -t "tx"〕
  - D2　`date` 解析为 `YYYY-MM-DD` 字符串、`numeric` 解析为 number、`bigint` 解析为 number　〔验证：pnpm --filter @rdw/api test -t "type parsers"〕
  - D3　所有查询只接受 `(sql,params[])`，无字符串拼接 API；ESLint 规则禁止在 repositories 外 import pg　〔验证：`pnpm lint`〕

**TK-06　迁移执行器（只新增、校验和、拒绝改旧文件）+ 基线迁移**　`deepseek-flash`
- 依赖：TK-05　页面：—　规则/向量：迁移规范
- 写入范围：`apps/api/scripts/migrate.ts`、`apps/api/migrations/0001_baseline.sql`、`apps/api/test/migrate*.spec.ts`
  - D1　空库执行后建 `schema_migration(version,checksum,applied_at)`，二次执行为 no-op　〔验证：pnpm --filter @rdw/api test -t "migrate idempotent"〕
  - D2　已执行迁移文件内容被改动 → 执行器报错并拒绝继续　〔验证：pnpm --filter @rdw/api test -t "checksum mismatch"〕
  - D3　迁移按文件名顺序、每个文件一个事务　〔验证：pnpm --filter @rdw/api test -t "migrate order"〕

**TK-07　测试数据库夹具：临时库创建/清理、测试 App 工厂、数据工厂**　`deepseek-flash`　⚑总管需要你批准在 devDependencies 里加 embedded-postgres
- 依赖：TK-06　页面：—　规则/向量：测试策略
- 写入范围：`apps/api/test/helpers/**`、`apps/api/vitest.setup.ts`、`apps/api/vitest.global-setup.ts`
  - D1　设置 `TEST_DATABASE_URL` 时每个测试文件使用独立 schema/库并在结束后清理；未设置时若已安装 `embedded-postgres` 则启动临时 PG18，否则测试以明确提示跳过集成测试（不静默通过）　〔验证：pnpm --filter @rdw/api test -t "fixture"〕
  - D2　`createTestApp()` 返回可 `inject` 的 Fastify 实例，`resetDb()` 在 <1s 内清空业务表　〔验证：pnpm --filter @rdw/api test -t "fixture"〕

**TK-08　Web 骨架：Vue3+TS+Vite、路由、Pinia、api client、vitest**　`deepseek-flash`
- 依赖：TK-01, TK-02　页面：—　规则/向量：前端方案
- 写入范围：`apps/web/index.html`、`apps/web/vite.config.ts`、`apps/web/package.json`、`apps/web/tsconfig*.json`、`apps/web/src/main.ts`、`apps/web/src/App.vue`、`apps/web/src/router/**`、`apps/web/src/stores/index.ts`、`apps/web/src/api/client.ts`、`apps/web/src/api/client.spec.ts`
  - D1　`api/client.ts` 是唯一发起 HTTP 的地方；非 2xx 统一抛 `ApiError{code,message,details,requestId,status}`；401 触发跳转登录　〔验证：pnpm --filter @rdw/web test -t "api client"〕
  - D2　`vite.config` 把 `/api` 代理到后端；`pnpm --filter @rdw/web build` 成功　〔验证：命令〕
  - D3　ESLint 规则禁止在 `views/`、`components/` 里直接 import axios/fetch 以外的 HTTP 调用　〔验证：`pnpm lint`〕

**TK-09　shared 骨架：错误码、枚举、OpenAPI 类型生成脚本**　`deepseek-flash`
- 依赖：TK-02　页面：—　规则/向量：ADR-0003
- 写入范围：`packages/shared/src/**`、`packages/shared/package.json`、`packages/shared/scripts/gen-api-types.ts`
  - D1　`ErrorCode` 联合类型与 openapi 错误码枚举完全一致（脚本比对）　〔验证：pnpm --filter @rdw/shared test -t "error codes"〕
  - D2　`pnpm --filter @rdw/shared gen:api` 从 openapi.yaml 生成 `api-types.gen.ts`，重复运行无 diff　〔验证：命令〕
  - D3　角色代码/状态枚举集中在 `enums.ts`，与 requirements §3.1 一致　〔验证：目检〕

**TK-10　总管工具链：pack_context、DeepSeek 调用封装、护栏、提示词版本**　`总管`
- 依赖：TK-01　页面：—　规则/向量：标准库 M3,M7,M8
- 写入范围：`scripts/ai/**`、`prompts/**`、`.ai-runs/.gitignore`、`docs/decisions/**`
  - D1　`ds_client` 默认 `deepseek-flash`、`thinking` 关、`temperature=0`；密钥只从环境变量 `DEEPSEEK_API_KEY` 读取，日志/账本不含密钥；离线自测只测成本函数和解析器，**不联网**　〔验证：`python3 scripts/ai/ds_client.py --selftest`〕
  - D2　`guard.py`：按任务 allowedPaths 拒绝范围外写入、测试文件在实现步骤只读、扫描密钥与 `eval/innerHTML/v-html/拼接 SQL`　〔验证：`python3 scripts/ai/guard.py --selftest`〕
  - D3　`pack_context.py`：按任务卡清单拼上下文（稳定前缀在前、超预算降级），`.env` 与密钥永不入包　〔验证：`python3 scripts/ai/pack_context.py --selftest`〕
  - D4　prompts/ 下 system 与各步骤模板带 version 头　〔验证：目检〕

**TK-11　CI 与契约检查：workflow、OpenAPI 路由一致性检查**　`总管`
- 依赖：TK-04, TK-08, TK-09, TK-02　页面：—　规则/向量：—
- 写入范围：`.github/workflows/ci.yml`、`scripts/check-openapi-routes.mjs`、`.redocly.yaml`
  - D1　ci.yml 在 PG18 服务容器下跑 lint/typecheck/test/build、redocly lint、gitleaks　〔验证：目检（总管）〕
  - D2　`check-openapi-routes.mjs`：Nest 实际路由与 openapi paths 方法路径互相缺失时退出码 1　〔验证：`node scripts/check-openapi-routes.mjs`〕

#### M1 基础能力与计分引擎

**TK-12　迁移 0002：身份与权限表**　`deepseek-flash`
- 依赖：TK-06　页面：—　规则/向量：R-ROLE-01～12
- 写入范围：`apps/api/migrations/0002_identity.sql`、`apps/api/test/schema-identity*.spec.ts`、`docs/architecture/data-model.md`
  - D1　建表 app_user、role、permission、role_permission、user_role、user_permission_override、user_scope_override、org_unit、kpi_role（含 `wecom_userid`、`token_version`、`failed_login_count`、`locked_until`）　〔验证：pnpm --filter @rdw/api test -t "schema identity"〕
  - D2　唯一约束：用户名、角色代码、(user_id,role_id)；外键 ON DELETE RESTRICT　〔验证：pnpm --filter @rdw/api test -t "schema identity constraints"〕
  - D3　空库迁移可重复执行测试夹具　〔验证：pnpm --filter @rdw/api test -t "migrate"〕

**TK-13　权限解析纯函数（并集/个人覆盖/移除优先/范围取大/硬规则）**　`deepseek-v4-pro`　**TDD（先测后码，2 次调用）**
- 依赖：TK-09　页面：—　规则/向量：R-ROLE-04～09；T-19
- 写入范围：`packages/shared/src/permissions/**`
  - D1　多角色并集；个人授予加入；**个人移除优先**；数据范围取最大（T-19）　〔验证：pnpm --filter @rdw/shared test -t "T-19"〕
  - D2　`role.manage`/`config.admin`/`score.view.*` 不可个人授予；`score.adjust` 个人授予仅限组长/经理/BOSS　〔验证：pnpm --filter @rdw/shared test -t "hard rules"〕
  - D3　BOSS 角色永远拥有全部权限且不可移除　〔验证：pnpm --filter @rdw/shared test -t "boss immutable"〕

**TK-14　认证：登录/登出/当前用户/改密/锁定（JWT httpOnly Cookie）**　`deepseek-v4-pro`
- 依赖：TK-12, TK-05, TK-02　页面：P-01,P-18　规则/向量：Q06
- 写入范围：`apps/api/src/modules/auth/**`、`docs/api/paths/auth.yaml`、`apps/api/test/auth*.spec.ts`
  - D1　密码用 argon2id 哈希；`POST /api/auth/login` 成功写 cookie `rdw_session`（HttpOnly、SameSite=Lax）　〔验证：pnpm --filter @rdw/api test -t "login ok"〕
  - D2　登录失败不泄露账号是否存在（两种失败返回相同状态码与文案）　〔验证：pnpm --filter @rdw/api test -t "login no enumeration"〕
  - D3　连续 5 次错误锁 15 分钟，锁定期内正确密码也被拒　〔验证：pnpm --filter @rdw/api test -t "lockout"〕
  - D4　改密码或停用用户后 `token_version` 递增，旧 cookie 立即失效　〔验证：pnpm --filter @rdw/api test -t "token version"〕
  - D5　密码策略：≥8 位含字母数字，弱密码返回 `AUTH_PASSWORD_WEAK`　〔验证：pnpm --filter @rdw/api test -t "password policy"〕

**TK-15　权限服务与守卫：PermissionService、@RequirePerm、@Public、当前用户**　`deepseek-v4-pro`
- 依赖：TK-13, TK-14　页面：—　规则/向量：R-ROLE-04～06；ADR-0002
- 写入范围：`apps/api/src/modules/rbac/**`、`apps/api/src/common/guards/**`、`apps/api/src/common/decorators/**`、`apps/api/test/rbac*.spec.ts`
  - D1　`@RequirePerm("task.accept")` 缺权限返回 403 `PERM_FORBIDDEN`；未登录 401　〔验证：pnpm --filter @rdw/api test -t "guard"〕
  - D2　有效权限每请求计算一次（请求级缓存），角色/覆盖变更后下一请求生效　〔验证：pnpm --filter @rdw/api test -t "perm refresh"〕
  - D3　`@Public()` 仅用于登录/健康检查，其余路由默认拒绝　〔验证：pnpm --filter @rdw/api test -t "default deny"〕

**TK-16　数据范围 SQL 构造器与自审禁止**　`deepseek-v4-pro`
- 依赖：TK-15　页面：—　规则/向量：R-ROLE-06,20～24
- 写入范围：`apps/api/src/modules/rbac/scope.ts`、`apps/api/src/modules/rbac/scope.spec.ts`、`apps/api/test/scope*.spec.ts`
  - D1　`buildScopeClause(ctx,{ownerCol,groupCol,teamCol})` 输出参数化 SQL 片段：self/group/team/related/all 各一条用例，且不含任何用户输入拼接　〔验证：pnpm --filter @rdw/api test -t "scope clause"〕
  - D2　`assertNotSelfReview` 抛 `PERM_SELF_REVIEW`，BOSS 例外自审需带标记并写审计　〔验证：pnpm --filter @rdw/api test -t "self review"〕
  - D3　增加测试：遍历所有路由，必须带 `@RequirePerm` 或显式 `@Public()`　〔验证：pnpm --filter @rdw/api test -t "routes are guarded"〕

**TK-17　审计日志：追加表、写入服务、防篡改触发器**　`deepseek-flash`
- 依赖：TK-12, TK-15　页面：—　规则/向量：R-SYS-03
- 写入范围：`apps/api/migrations/0003_audit.sql`、`apps/api/src/modules/audit/**`、`apps/api/test/audit*.spec.ts`
  - D1　`audit_log` 的 UPDATE/DELETE 被数据库触发器拒绝　〔验证：pnpm --filter @rdw/api test -t "audit append only"〕
  - D2　`AuditService.write({actor,action,target,before,after,reason,result})` 在业务事务内写入；事务回滚时审计也回滚　〔验证：pnpm --filter @rdw/api test -t "audit in tx"〕
  - D3　敏感字段（密码、Key）写入审计前被脱敏为 `***`　〔验证：pnpm --filter @rdw/api test -t "audit redact"〕

**TK-18　Clock 服务与工作日历纯函数**　`deepseek-flash`　**TDD（先测后码，2 次调用）**
- 依赖：TK-09　页面：—　规则/向量：R-CYCLE-01
- 写入范围：`packages/shared/src/calendar/**`、`apps/api/src/common/clock/**`
  - D1　`Clock.now()` 可注入固定时间；所有业务代码不得直接 `new Date()`（ESLint 规则）　〔验证：`pnpm lint`〕
  - D2　`workdaysInMonth`、`nthWorkday(month,n)`、`addWorkdays(date,n)`、`isWorkday` 纯函数，输入节假日/调休集合；时区固定 Asia/Shanghai　〔验证：pnpm --filter @rdw/shared test -t "calendar"〕
  - D3　2026-12 月示例：无节假日时工作日=23（周末休息）；传入元旦调休集合后结果正确　〔验证：pnpm --filter @rdw/shared test -t "calendar example"〕

**TK-19　引擎：容量/缓冲/负荷/WIP**　`deepseek-flash`　**TDD（先测后码，2 次调用）**
- 依赖：TK-18　页面：—　规则/向量：R-CAP-01～02；T-01
- 写入范围：`packages/shared/src/engine/capacity.ts`、`packages/shared/src/engine/capacity.spec.ts`
  - D1　T-01：21 个工作日→标准容量 19.0、缓冲 2.0　〔验证：pnpm --filter @rdw/shared test -t "T-01"〕
  - D2　`round0.5` 对 .25/.75 边界四舍五入符合手册（0.25→0.5, 0.75→1.0）　〔验证：pnpm --filter @rdw/shared test -t "round0.5"〕
  - D3　负荷率>110% 返回红色预警；连续两周>110% 返回 `mustReduce`；WIP>2 警告、>3 需确认　〔验证：pnpm --filter @rdw/shared test -t "load warning"〕

**TK-20　引擎：跨月预分与补足**　`deepseek-v4-pro`　**TDD（先测后码，2 次调用）**
- 依赖：TK-18　页面：—　规则/向量：R-XM-01～06；T-02～T-07
- 写入范围：`packages/shared/src/engine/cross-month.ts`、`packages/shared/src/engine/cross-month.spec.ts`
  - D1　T-02/T-03：P=20,D=5，D_m=3/2 → 预分 9.6、6.4，累计 16　〔验证：pnpm --filter @rdw/shared test -t "T-02"〕
  - D2　T-04/T-07：验收通过当月补足到 P，合计恰为 P；第 1 月即通过则发 20 且之后不再发　〔验证：pnpm --filter @rdw/shared test -t "T-04"〕
  - D3　T-05：验收不通过尾款 0、预分保留，后续通过补足　〔验证：pnpm --filter @rdw/shared test -t "T-05"〕
  - D4　T-06：取消月冲销已预分，月度总分不为负　〔验证：pnpm --filter @rdw/shared test -t "T-06"〕
  - D5　预分四舍五入到 0.1，**最后一次补足使合计恰好等于 P**（ADR-0007）；各月 D_m 之和≠D 时抛错　〔验证：pnpm --filter @rdw/shared test -t "rounding"〕
  - D6　累计预分永不超过 P×80%；跨月>3 个月返回 `needsReview`　〔验证：pnpm --filter @rdw/shared test -t "cap and review"〕

**TK-21　引擎：积分聚合、A 完成率/占比、两档反馈**　`deepseek-v4-pro`　**TDD（先测后码，2 次调用）**
- 依赖：TK-20　页面：—　规则/向量：R-POINT-01/05；T-08,10,11,12
- 写入范围：`packages/shared/src/engine/points.ts`、`packages/shared/src/engine/points.spec.ts`
  - D1　T-08：A46/B7/C8/D3、A 目标 45 → 总分 64、A 完成率 100%、A 占比 71.9%、反馈=正常　〔验证：pnpm --filter @rdw/shared test -t "T-08"〕
  - D2　T-10：A 实得 20、A 计划 60、目标 45 → 33.3% → 关注　〔验证：pnpm --filter @rdw/shared test -t "T-10"〕
  - D3　T-11：A 计划分<目标 80% 返回 `planTooLow`　〔验证：pnpm --filter @rdw/shared test -t "T-11"〕
  - D4　T-12：总分 `max(0,…)`；B 低支持月保底 5　〔验证：pnpm --filter @rdw/shared test -t "T-12"〕
  - D5　关注条件 6 条逐条触发/不触发各一例；输出无「异常」档　〔验证：pnpm --filter @rdw/shared test -t "feedback"〕
  - D6　预计 A 完成率封顶 100%　〔验证：pnpm --filter @rdw/shared test -t "estimated rate"〕

**TK-22　引擎：KPI 结算分与等级**　`deepseek-flash`　**TDD（先测后码，2 次调用）**
- 依赖：TK-09　页面：—　规则/向量：R-KPI-01～04；T-09
- 写入范围：`packages/shared/src/engine/kpi.ts`、`packages/shared/src/engine/kpi.spec.ts`
  - D1　T-09：高级 A90/B15/C10/D3 → raw 118、capped 108、kpi 105　〔验证：pnpm --filter @rdw/shared test -t "T-09"〕
  - D2　等级区间 A+ 95–105 … D<65 边界值各一例；任一类低于底线→总评「未达标」　〔验证：pnpm --filter @rdw/shared test -t "kpi bands"〕
  - D3　上限<底线或可兑换总分>四类上限之和的配置被拒绝　〔验证：pnpm --filter @rdw/shared test -t "kpi config validation"〕

**TK-23　引擎：实时分数四层**　`deepseek-v4-pro`　**TDD（先测后码，2 次调用）**
- 依赖：TK-21　页面：—　规则/向量：R-POINT-02
- 写入范围：`packages/shared/src/engine/realtime.ts`、`packages/shared/src/engine/realtime.spec.ts`
  - D1　给定任务集合，settled/confirmed/pending/estimated_max 四层互斥，和为预计上限　〔验证：pnpm --filter @rdw/shared test -t "four layers"〕
  - D2　D 仅抽查通过才从 pending 进 confirmed；上月已结算跨月预分不进本月 confirmed　〔验证：pnpm --filter @rdw/shared test -t "D and settled"〕
  - D3　estimated_max 按 A/B/C/D 计划分封顶，不计未计划任务　〔验证：pnpm --filter @rdw/shared test -t "cap by plan"〕

**TK-24　引擎：计划校验与特殊月调整**　`deepseek-flash`　**TDD（先测后码，2 次调用）**
- 依赖：TK-19　页面：—　规则/向量：R-PLAN-02/04；T-11
- 写入范围：`packages/shared/src/engine/plan-validation.ts`、`packages/shared/src/engine/plan-validation.spec.ts`
  - D1　无 DoD 的 A 任务 → 硬阻断；A 任务 0 项阻断；>5 项警告　〔验证：pnpm --filter @rdw/shared test -t "plan blocks"〕
  - D2　特殊月表（请假≤3/>3 天、新人第 1～4 月、攻坚月、免考核）逐行一例　〔验证：pnpm --filter @rdw/shared test -t "special month"〕
  - D3　非计分>15%、负荷>110%、请假>3 天排 P0 主责各触发对应级别　〔验证：pnpm --filter @rdw/shared test -t "plan warnings"〕

**TK-25　引擎：验收规则（抽检、自审排除、证据字数、自动通过）**　`deepseek-v4-pro`　**TDD（先测后码，2 次调用）**
- 依赖：TK-13　页面：—　规则/向量：R-ACC-01～07；T-14,15,18
- 写入范围：`packages/shared/src/engine/acceptance.ts`、`packages/shared/src/engine/acceptance.spec.ts`
  - D1　T-14：批量验收自动排除负责人=审核人并返回排除数量　〔验证：pnpm --filter @rdw/shared test -t "T-14"〕
  - D2　T-15：证据 49 字被拒，50 字通过（按字符数，含中文）　〔验证：pnpm --filter @rdw/shared test -t "T-15"〕
  - D3　T-18：抽检决定对同一任务确定性（哈希种子），未抽中到验收截止 → `auto_pass`　〔验证：pnpm --filter @rdw/shared test -t "T-18"〕
  - D4　验收人映射：组长→经理、经理→BOSS、BOSS→经理/指定人、组长不能审经理　〔验证：pnpm --filter @rdw/shared test -t "reviewer mapping"〕
  - D5　全验类型（A_L、B_S2L、C 长文档、P0/P1）与 20% 抽检类型判定表驱动测试　〔验证：pnpm --filter @rdw/shared test -t "full vs sample"〕

**TK-26　引擎：周期变更规则**　`deepseek-flash`　**TDD（先测后码，2 次调用）**
- 依赖：TK-18　页面：—　规则/向量：R-CYCLE-10～15；T-16,17
- 写入范围：`packages/shared/src/engine/cycle-change.ts`、`packages/shared/src/engine/cycle-change.spec.ts`
  - D1　T-16：同一任务第 4 次申请被拒（驳回也计数）　〔验证：pnpm --filter @rdw/shared test -t "T-16"〕
  - D2　T-17：任务已生效后负责人直接改日期被拒（要求走申请）　〔验证：pnpm --filter @rdw/shared test -t "T-17"〕
  - D3　原因<20 字被拒；截止顺延超 5 个工作日被拒；审批人选择（工程师→组长/无组长→经理；组长→经理；经理→BOSS）且审批人≠申请人　〔验证：pnpm --filter @rdw/shared test -t "cycle approver"〕
  - D4　上级直接调整需原因，自己的任务不可直接调整（BOSS 例外）　〔验证：pnpm --filter @rdw/shared test -t "direct adjust"〕

**TK-27　引擎：插单缓冲与 P3 延后建议**　`deepseek-flash`　⚑页面入口为 P1，纯函数仅为满足测试向量
- 依赖：TK-19　页面：—　规则/向量：R-INS-01～03；T-13
- 写入范围：`packages/shared/src/engine/insert-buffer.ts`、`packages/shared/src/engine/insert-buffer.spec.ts`
  - D1　T-13：溢出 O=2.3 → X=min(ceil(2.3),5)=3 个工作日　〔验证：pnpm --filter @rdw/shared test -t "T-13"〕
  - D2　P0/P1/固定承诺任务永不被建议延期；命中操作者自己的任务被排除　〔验证：pnpm --filter @rdw/shared test -t "exclude"〕

**TK-28　前端样式：令牌、四套主题、基础样式、主题切换 store**　`deepseek-flash`
- 依赖：TK-03, TK-08　页面：C-02　规则/向量：UI 方针
- 写入范围：`apps/web/src/styles/**`、`apps/web/src/stores/theme.ts`、`apps/web/src/components/base/ThemeSwitcher.vue`
  - D1　`tokens.css/themes.css` 来自 docs/design/proto，四套主题可通过 `data-theme` 切换并持久化到 localStorage　〔验证：pnpm --filter @rdw/web test -t "theme store"〕
  - D2　无硬编码演示色值散落在组件内（颜色只用 CSS 变量）　〔验证：`git grep -nE "#[0-9a-fA-F]{6}" apps/web/src/components` 无输出（base 样式目录除外）〕

**TK-29　基础组件 A：Button/Tag/Card/StatCard/Empty/Loading/Error/Modal/Toast**　`deepseek-flash`
- 依赖：TK-28　页面：C-03　规则/向量：—
- 写入范围：`apps/web/src/components/base/**`、`apps/web/src/components/base/*.spec.ts`
  - D1　每个组件有 props 类型、插槽、五态（加载/空/错误/无权限/提交中）中至少相关态的展示，并有组件测试　〔验证：pnpm --filter @rdw/web test -t "base components A"〕
  - D2　组件样式沿用原型类名/视觉（对照 docs/design/proto/components.css）　〔验证：人工目检（总管）〕

**TK-30　基础组件 B：DataTable/Pagination/表单控件/Tabs/日期与 0.5 步进数字**　`deepseek-flash`
- 依赖：TK-29　页面：C-03　规则/向量：—
- 写入范围：`apps/web/src/components/form/**`、`apps/web/src/components/table/**`
  - D1　DataTable 支持列定义、排序事件、分页事件、空态；Pagination 对应 `{page,pageSize,total}`　〔验证：pnpm --filter @rdw/web test -t "data table"〕
  - D2　数字输入按 0.5 步进，非法值回退上一个合法值　〔验证：pnpm --filter @rdw/web test -t "half step input"〕
  - D3　表单控件支持 error 文案与禁用态，键盘可达　〔验证：pnpm --filter @rdw/web test -t "form controls"〕

**TK-31　应用外壳：侧栏、顶栏（无视角切换）、路由守卫、403 页**　`deepseek-flash`
- 依赖：TK-29, TK-14　页面：C-01,C-02,P-45　规则/向量：老板：去掉视角切换
- 写入范围：`apps/web/src/layouts/**`、`apps/web/src/router/**`、`apps/web/src/stores/session.ts`、`apps/web/src/composables/usePermission.ts`、`apps/web/src/views/ForbiddenView.vue`、`apps/web/src/config/menu.ts`
  - D1　侧栏菜单由 `/api/auth/me` 返回的权限+`menu.ts` 动态生成，**页面源码中不存在「视角」切换控件或快速角色按钮**　〔验证：`git grep -nE "视角|quick-role" apps/web/src` 无输出〕
  - D2　无权限路由跳 403（P-45）且 3 秒内可返回工作台；未登录访问任何受保护路由跳 /login　〔验证：pnpm --filter @rdw/web test -t "route guard"〕
  - D3　顶栏含通知角标、主题切换、用户菜单（个人中心/退出）　〔验证：pnpm --filter @rdw/web test -t "topbar"〕

**TK-32　登录页 P-01（企微扫码区灰显「未启用」）**　`deepseek-flash`
- 依赖：TK-31　页面：P-01　规则/向量：Q01,Q06
- 写入范围：`apps/web/src/views/LoginView.vue`、`apps/web/src/api/auth.ts`、`apps/web/src/stores/session.ts`
  - D1　无任何预填账号/密码或「快速进入演示视角」按钮　〔验证：`git grep -nE "快速进入|演示视角" apps/web/src` 无输出〕
  - D2　扫码区灰显并标「未启用」，不可点击　〔验证：pnpm --filter @rdw/web test -t "wecom disabled"〕
  - D3　错误提示区分「账号或密码错误」「账号被锁定（x 分钟）」，不暴露账号是否存在　〔验证：pnpm --filter @rdw/web test -t "login errors"〕
  - D4　登录成功跳转工作台，保持登录勾选会延长有效期（请求带 remember 标志）　〔验证：pnpm --filter @rdw/web test -t "remember"〕

**TK-33　种子 A：权限目录与五角色默认矩阵**　`deepseek-flash`
- 依赖：TK-12, TK-17　页面：—　规则/向量：R-ROLE-02,07,13；Q19
- 写入范围：`apps/api/seeds/roles.ts`、`apps/api/seeds/permissions.ts`、`apps/api/seeds/*.spec.ts`
  - D1　权限目录来自 docs/reference/prototype-extract.json（菜单 key+动作 key+9 个字段权限），每条带手册权限码别名　〔验证：pnpm --filter @rdw/api test -t "seed permissions"〕
  - D2　五角色默认菜单与 pages.md「角色菜单矩阵」逐角色一致（断言菜单集合）　〔验证：pnpm --filter @rdw/api test -t "default role matrix"〕
  - D3　BOSS `is_immutable=true`；`role.manage`/`config.admin` 仅 BOSS　〔验证：pnpm --filter @rdw/api test -t "boss only perms"〕

**TK-34　迁移 0004：配置表（工作类型、参数、版本、DoD、日历、通知模板、建议规则、系统设置）**　`deepseek-flash`
- 依赖：TK-06　页面：—　规则/向量：R-CFG-01～13
- 写入范围：`apps/api/migrations/0004_config.sql`、`apps/api/test/schema-config*.spec.ts`
  - D1　建表 work_type、dod_template、rule_version、rule_param、calendar_day、notification_template、suggestion_rule、system_setting、init_baseline　〔验证：pnpm --filter @rdw/api test -t "schema config"〕
  - D2　rule_param 含 `effective_month`，唯一键 (key,effective_month)；work_type 有 `is_system`、`is_active`　〔验证：pnpm --filter @rdw/api test -t "schema config constraints"〕

**TK-35　种子 B：19 个工作类型、参数默认值、KPI 角色**　`deepseek-flash`
- 依赖：TK-34　页面：—　规则/向量：R-CFG-01,10,11；Q08,Q09,Q11
- 写入范围：`apps/api/seeds/work-types.ts`、`apps/api/seeds/params.ts`、`apps/api/seeds/kpi-roles.ts`、`apps/api/seeds/*.spec.ts`
  - D1　19 个工作类型的代码/类别/分值/默认人天/验收方式与 requirements §5.1 表逐行一致（表驱动断言）　〔验证：pnpm --filter @rdw/api test -t "seed work types"〕
  - D2　参数含：A 目标（45/40/40/30）、B 15/5、C 5/4、D 3、抽检 20%、跨月 80%、缓冲 10%、周期变更 3 次/≥20 字/≤5 天、证据/验收/结算/申诉时间窗口（均为可配置）　〔验证：pnpm --filter @rdw/api test -t "seed params"〕
  - D3　3 个默认 KPI 角色与手册数值一致　〔验证：pnpm --filter @rdw/api test -t "seed kpi"〕

**TK-36　种子 C：DoD 模板、通知模板、11 条建议规则**　`deepseek-flash`
- 依赖：TK-34　页面：—　规则/向量：R-SYS-01；R-AI-02
- 写入范围：`apps/api/seeds/dod-templates.ts`、`apps/api/seeds/notification-templates.ts`、`apps/api/seeds/suggestion-rules.ts`、`apps/api/seeds/*.spec.ts`
  - D1　DoD 模板：A 5 类 + C 12 类，每类含交付物/验收标准/证据要求　〔验证：pnpm --filter @rdw/api test -t "seed dod"〕
  - D2　建议规则恰为手册 11 条（优先级 100…60），含结构化条件与动作类型　〔验证：pnpm --filter @rdw/api test -t "seed suggestion rules"〕
  - D3　通知模板覆盖 requirements R-NOTIFY-01 全部事件　〔验证：pnpm --filter @rdw/api test -t "seed notification templates"〕

**TK-37　初始化服务与命令：create-boss、seed:init（幂等）、seed:demo（仅开发）**　`deepseek-flash`
- 依赖：TK-33, TK-35, TK-36, TK-14　页面：—　规则/向量：R-SYS-01；Q05,Q26
- 写入范围：`apps/api/src/modules/init/**`、`apps/api/scripts/*.ts`、`apps/api/test/init*.spec.ts`
  - D1　`seed:init` 重复执行不产生重复行　〔验证：pnpm --filter @rdw/api test -t "init idempotent"〕
  - D2　`create-boss` 创建首个 BOSS，密码首次登录强制修改；已有 BOSS 时拒绝重复创建　〔验证：pnpm --filter @rdw/api test -t "create boss"〕
  - D3　`seed:demo` 在 `NODE_ENV=production` 时拒绝运行；演示数据全为虚拟姓名　〔验证：pnpm --filter @rdw/api test -t "demo guard"〕
  - D4　`GET /api/init/status` 与未初始化时业务接口返回 `RULE_INIT_REQUIRED`（BOSS 设置页除外）　〔验证：pnpm --filter @rdw/api test -t "init gate"〕

**TK-38　用户管理 API：列表/创建/编辑/停用/重置密码/角色/KPI 绑定**　`deepseek-v4-pro`
- 依赖：TK-15, TK-17, TK-37, TK-02　页面：P-27　规则/向量：R-ROLE-10；R-SYS-06
- 写入范围：`apps/api/src/modules/users/**`、`docs/api/paths/users.yaml`、`apps/api/test/users*.spec.ts`
  - D1　创建/编辑/停用/重置密码都写审计；非 BOSS 不能管理用户（403）　〔验证：pnpm --filter @rdw/api test -t "users permission"〕
  - D2　不能停用或移除最后一个 BOSS，也不能停用自己（`RULE_LAST_BOSS`）　〔验证：pnpm --filter @rdw/api test -t "last boss"〕
  - D3　有历史数据的用户不可删除，只能停用　〔验证：pnpm --filter @rdw/api test -t "no delete"〕
  - D4　用户资料含 `wecom_userid`、主角色+附加角色、KPI 角色、组织组；重置密码返回一次性临时密码并强制首次改密　〔验证：pnpm --filter @rdw/api test -t "reset password"〕
  - D5　最小组织接口：列出/创建「团队-组」并把用户归入组（P-30 页面为 P2，此处仅为数据范围提供数据）　〔验证：pnpm --filter @rdw/api test -t "org minimal"〕

**TK-39　角色与权限 API：矩阵读取/修改/恢复默认/自定义角色**　`deepseek-v4-pro`
- 依赖：TK-15, TK-17, TK-33, TK-02　页面：P-29　规则/向量：R-ROLE-02～03,11
- 写入范围：`apps/api/src/modules/roles/**`、`docs/api/paths/roles.yaml`、`apps/api/test/roles*.spec.ts`
  - D1　BOSS 角色不可编辑；其余四个默认角色可改并可「恢复默认」；默认角色不可删除　〔验证：pnpm --filter @rdw/api test -t "role immutable"〕
  - D2　自定义角色：有在岗用户不能删，有历史数据只能停用　〔验证：pnpm --filter @rdw/api test -t "custom role delete"〕
  - D3　修改写审计并使相关用户有效权限在下一请求生效；至少保留一个活跃 BOSS 拥有 role.manage/config.admin　〔验证：pnpm --filter @rdw/api test -t "role change effect"〕

#### M2 月度闭环

**TK-40　迁移 0005：期间、计划、任务、证据、验收、周期变更、通知**　`deepseek-flash`
- 依赖：TK-12, TK-34　页面：—　规则/向量：R-TASK-01～02；R-ACC
- 写入范围：`apps/api/migrations/0005_plan_task.sql`、`apps/api/test/schema-plan*.spec.ts`、`docs/architecture/data-model.md`
  - D1　建表 period、monthly_plan、plan_objection、task、task_month_alloc、task_change_log、task_evidence、attachment、acceptance、cycle_change_request、notification　〔验证：pnpm --filter @rdw/api test -t "schema plan"〕
  - D2　task 保存 `work_type_snapshot`/`dod_snapshot`(jsonb)、`task_no` 唯一、状态 CHECK 约束与 requirements R-TASK-02 一致　〔验证：pnpm --filter @rdw/api test -t "schema task"〕
  - D3　所有外键与常用查询索引（负责人+期间、状态+截止日）已建　〔验证：pnpm --filter @rdw/api test -t "indexes"〕

**TK-41　规则参数服务与 API（RuleVersion、下月生效、二次确认、审计）**　`deepseek-flash`
- 依赖：TK-34, TK-35, TK-15, TK-17, TK-02　页面：P-34　规则/向量：R-CFG-11～13；Q08
- 写入范围：`apps/api/src/modules/params/**`、`docs/api/paths/params.yaml`、`apps/api/test/params*.spec.ts`
  - D1　`getParams(month)` 返回该月生效的参数，修改默认下一考核月生效，不追溯已锁定计划　〔验证：pnpm --filter @rdw/api test -t "param effective month"〕
  - D2　关键参数修改需 `reason` 与二次确认字段，否则 422；写审计（旧值/新值/原因/生效月）　〔验证：pnpm --filter @rdw/api test -t "param change audit"〕
  - D3　时间窗口参数（证据截止、验收窗口、结算日、申诉窗口、超时提醒）均可读写且有范围校验　〔验证：pnpm --filter @rdw/api test -t "window params"〕

**TK-42　工作类型服务与 API**　`deepseek-flash`
- 依赖：TK-34, TK-35, TK-15, TK-17, TK-02　页面：P-31　规则/向量：R-CFG-01
- 写入范围：`apps/api/src/modules/work-types/**`、`docs/api/paths/work-types.yaml`、`apps/api/test/work-types*.spec.ts`
  - D1　默认类型只能停用不能删除；自定义类型未被引用才可删除　〔验证：pnpm --filter @rdw/api test -t "work type delete"〕
  - D2　修改分值只影响未来任务，已有任务使用快照　〔验证：pnpm --filter @rdw/api test -t "work type snapshot"〕
  - D3　列表按类别筛选、返回验收方式与默认人天　〔验证：pnpm --filter @rdw/api test -t "work type list"〕

**TK-43　工作日历服务与 API（月视图、单日编辑、CSV 导入、周末默认生成）**　`deepseek-flash`
- 依赖：TK-34, TK-18, TK-15, TK-17, TK-02　页面：P-36　规则/向量：R-CYCLE-01；Q21
- 写入范围：`apps/api/src/modules/calendar/**`、`docs/api/paths/calendar.yaml`、`apps/api/test/calendar*.spec.ts`
  - D1　初始化生成当年周六日休息的日历；节假日/调休通过 CSV 导入或单日编辑　〔验证：pnpm --filter @rdw/api test -t "calendar generate"〕
  - D2　CSV 导入有校验（日期格式、类型）且整体事务，错误行号返回　〔验证：pnpm --filter @rdw/api test -t "calendar csv"〕
  - D3　变更写审计；已锁定月份的变更需 BOSS 且二次确认　〔验证：pnpm --filter @rdw/api test -t "calendar lock"〕

**TK-44　期间服务：由日历+参数计算各阶段时间线与当前阶段**　`deepseek-v4-pro`
- 依赖：TK-41, TK-43, TK-19　页面：—　规则/向量：R-CYCLE-01～03；Q08,Q28
- 写入范围：`apps/api/src/modules/period/**`、`docs/api/paths/period.yaml`、`apps/api/test/period*.spec.ts`
  - D1　给定月份、日历与参数，计算计划确认/锁定日（第 2 个工作日 18:00）/证据截止/验收截止/结算发布日/申诉窗口，参数可改后重新计算　〔验证：pnpm --filter @rdw/api test -t "timeline"〕
  - D2　`GET /api/periods/current` 返回当前阶段与各截止时间（Asia/Shanghai）　〔验证：pnpm --filter @rdw/api test -t "current period"〕
  - D3　考核月=自然月；跨节假日的月份用日历而非固定天数　〔验证：pnpm --filter @rdw/api test -t "holiday month"〕

**TK-45　任务服务 A：创建/编辑/详情（快照、DoD 规则、生效后字段锁定）**　`deepseek-v4-pro`
- 依赖：TK-40, TK-16, TK-17, TK-42, TK-24, TK-02　页面：P-05　规则/向量：R-TASK-01,06；R-CYCLE-10
- 写入范围：`apps/api/src/modules/tasks/crud/**`、`docs/api/paths/tasks.yaml`、`apps/api/test/tasks-crud*.spec.ts`
  - D1　创建任务按工作类型取默认 DoD 模板快照与 work_type 快照；无 DoD 的 A 任务返回 422 `RULE_DOD_REQUIRED`　〔验证：pnpm --filter @rdw/api test -t "task requires dod"〕
  - D2　任务生效后开始/截止/计划人天锁定，负责人直接修改被拒（走周期变更）　〔验证：pnpm --filter @rdw/api test -t "task locked fields"〕
  - D3　任务编号 `A-1132` 形式（类别前缀+序号），并发创建不重号　〔验证：pnpm --filter @rdw/api test -t "task no unique"〕
  - D4　工程师可自建 C/D/缺陷/改进类任务，状态为待确认(draft)，经理/组长确认后生效　〔验证：pnpm --filter @rdw/api test -t "self created draft"〕

**TK-46　任务服务 B：状态机、列表（数据范围）、阻塞与滞更新查询**　`deepseek-v4-pro`
- 依赖：TK-45　页面：P-03,P-04,P-19　规则/向量：R-TASK-02～05
- 写入范围：`apps/api/src/modules/tasks/flow/**`、`docs/api/paths/tasks-flow.yaml`、`apps/api/test/tasks-flow*.spec.ts`
  - D1　状态机 draft→todo→active⇄blocked→pending→accepted，rejected→active，cancelled；非法流转返回 `RULE_TASK_STATE_INVALID`　〔验证：pnpm --filter @rdw/api test -t "task state machine"〕
  - D2　列表按数据范围过滤：工程师仅本人，组长本组，经理团队，BOSS 全部；越权详情返回 404　〔验证：pnpm --filter @rdw/api test -t "task scope"〕
  - D3　阻塞必须填原因和跟进日；3 天未更新进度的任务出现在「待提醒」查询里　〔验证：pnpm --filter @rdw/api test -t "blocked and stale"〕
  - D4　进度 0–100；取消任务触发预分冲销标记（供积分服务使用）　〔验证：pnpm --filter @rdw/api test -t "cancel flag"〕

**TK-47　月度计划服务：草稿/确认/异议/锁定/超时自动锁定**　`deepseek-v4-pro`
- 依赖：TK-46, TK-44, TK-24　页面：P-03,P-19　规则/向量：R-PLAN-01～04
- 写入范围：`apps/api/src/modules/plans/**`、`docs/api/paths/plans.yaml`、`apps/api/test/plans*.spec.ts`
  - D1　工程师确认/异议（需理由），经理接受/部分接受/拒绝并说明　〔验证：pnpm --filter @rdw/api test -t "plan objection"〕
  - D2　锁定后任务字段锁定，修改走变更日志；`锁定日 18:00` 未确认自动锁定并记录「超时自动锁定」（job 将在 T-job 接入）　〔验证：pnpm --filter @rdw/api test -t "plan lock"〕
  - D3　计划校验接口返回硬阻断/警告列表（调用 eng_plan）；有硬阻断不能锁定　〔验证：pnpm --filter @rdw/api test -t "plan validate"〕
  - D4　负荷率按个人可用容量计算并随任务变动更新　〔验证：pnpm --filter @rdw/api test -t "plan load"〕

**TK-48　文件服务：上传/下载/鉴权/白名单/uuid 落盘**　`deepseek-v4-pro`
- 依赖：TK-40, TK-15, TK-17, TK-02　页面：—　规则/向量：Q07；老板：/www/devman/uploads
- 写入范围：`apps/api/src/modules/files/**`、`docs/api/paths/files.yaml`、`apps/api/test/files*.spec.ts`
  - D1　存储根目录来自 `UPLOAD_DIR`（默认生产 `/www/devman/uploads`，测试用临时目录），按年月分子目录、uuid 文件名　〔验证：pnpm --filter @rdw/api test -t "storage path"〕
  - D2　类型白名单与大小限制（单文件 ≤20MB，视频 ≤100MB）；超限 `FILE_TOO_LARGE`，类型不符 `FILE_TYPE_NOT_ALLOWED`　〔验证：pnpm --filter @rdw/api test -t "upload limits"〕
  - D3　下载必须鉴权并校验所属任务的数据范围，路径穿越（`../`）被拒　〔验证：pnpm --filter @rdw/api test -t "download authz"〕
  - D4　文件名消毒并写审计；校验魔数而非仅扩展名　〔验证：pnpm --filter @rdw/api test -t "magic number"〕

**TK-49　证据提交与版本**　`deepseek-flash`
- 依赖：TK-46, TK-48, TK-25　页面：P-04　规则/向量：R-ACC-01～02
- 写入范围：`apps/api/src/modules/evidence/**`、`docs/api/paths/evidence.yaml`、`apps/api/test/evidence*.spec.ts`
  - D1　说明≥50 字才可提交「待验收」，不足返回 `RULE_EVIDENCE_TOO_SHORT`，但可存草稿　〔验证：pnpm --filter @rdw/api test -t "evidence min length"〕
  - D2　提交后验收前可修改且每次留版本；验收后锁定　〔验证：pnpm --filter @rdw/api test -t "evidence versions"〕
  - D3　支持单类任务必须含根因/动作/验证三项　〔验证：pnpm --filter @rdw/api test -t "support evidence fields"〕
  - D4　证据截止后提交标记迟交（当期 0 分的判定数据）　〔验证：pnpm --filter @rdw/api test -t "late evidence"〕

**TK-50　验收服务：队列、通过/驳回、批量、抽检、自动通过**　`deepseek-v4-pro`
- 依赖：TK-49, TK-25, TK-16, TK-17　页面：P-21　规则/向量：R-ACC-03～08；T-14,18
- 写入范围：`apps/api/src/modules/acceptance/**`、`docs/api/paths/acceptance.yaml`、`apps/api/test/acceptance*.spec.ts`
  - D1　验收队列按数据范围显示，不显示自己的任务；直接请求验收自己的任务返回 `PERM_SELF_REVIEW`　〔验证：pnpm --filter @rdw/api test -t "accept self review"〕
  - D2　驳回必须填原因，任务回到 active，**不重复处罚**；通过后不可撤回　〔验证：pnpm --filter @rdw/api test -t "accept reject"〕
  - D3　抽检标记在提交时按种子确定；`autoPassDue(now)` 处理未抽中任务并写 `auto_pass`　〔验证：pnpm --filter @rdw/api test -t "auto pass"〕
  - D4　批量通过自动排除自己的任务并返回排除数量（T-14）　〔验证：pnpm --filter @rdw/api test -t "batch exclude"〕
  - D5　全验类型（A_L、P0/P1 等）不会被抽检跳过　〔验证：pnpm --filter @rdw/api test -t "full verify"〕

**TK-51　周期变更服务：申请/审批/驳回/上级直调/D_m 重算**　`deepseek-v4-pro`
- 依赖：TK-46, TK-26, TK-20, TK-17　页面：P-04　规则/向量：R-CYCLE-10～15；T-16,17
- 写入范围：`apps/api/src/modules/cycle-change/**`、`docs/api/paths/cycle-change.yaml`、`apps/api/test/cycle-change*.spec.ts`
  - D1　T-16/T-17 在 API 层同样成立（第 4 次拒绝；负责人直改拒绝）　〔验证：pnpm --filter @rdw/api test -t "cycle limits"〕
  - D2　审批人按规则选择，不能审批自己的申请；超时 2 个工作日提醒审批人+BOSS（job 接入）　〔验证：pnpm --filter @rdw/api test -t "cycle approver"〕
  - D3　批准后重算 D_m 与 task_month_alloc，各月 D_m 之和仍等于 D，并写 task_change_log　〔验证：pnpm --filter @rdw/api test -t "cycle recompute"〕
  - D4　已验收/已取消/已发布结算的任务不能申请　〔验证：pnpm --filter @rdw/api test -t "cycle blocked states"〕

**TK-52　积分服务：按需推导月度积分与实时四层**　`deepseek-v4-pro`
- 依赖：TK-46, TK-50, TK-21, TK-20, TK-23, TK-22　页面：P-02,P-15　规则/向量：R-POINT-01～05；R-KPI
- 写入范围：`apps/api/src/modules/points/**`、`docs/api/paths/points.yaml`、`apps/api/test/points*.spec.ts`
  - D1　用任务/分摊/验收数据推导某用户某月 A/B/C/D、总分、A 完成率、占比、两档反馈（不落账本表）　〔验证：pnpm --filter @rdw/api test -t "points derive"〕
  - D2　端到端用例：A13+13+20 + B7 + C8 + D3（均验收通过）→ 总分 64（与 T-08 一致）　〔验证：pnpm --filter @rdw/api test -t "points e2e T-08"〕
  - D3　跨月任务在第 1 月预分、第 2 月验收后补足，两月合计为 P　〔验证：pnpm --filter @rdw/api test -t "points cross month"〕
  - D4　可见性：工程师只能看自己；组长本组；经理团队；销售请求返回 403　〔验证：pnpm --filter @rdw/api test -t "points visibility"〕
  - D5　返回实时四层与「过程参考，以结算为准」所需字段　〔验证：pnpm --filter @rdw/api test -t "points realtime"〕

**TK-53　迁移 0006：结算与申诉表**　`deepseek-flash`
- 依赖：TK-40　页面：—　规则/向量：R-SYS-04；R-EXC-02～03
- 写入范围：`apps/api/migrations/0006_settlement.sql`、`apps/api/test/schema-settlement*.spec.ts`
  - D1　建表 settlement_batch、settlement_row、appeal；settlement_row 含 version、kpi 快照、规则版本号　〔验证：pnpm --filter @rdw/api test -t "schema settlement"〕
  - D2　同一 (period,user) 的已发布行不可更新（触发器或约束），修改只能新增 version　〔验证：pnpm --filter @rdw/api test -t "settlement immutable"〕

**TK-54　结算服务：生成草稿/异常检查/发布/新版本**　`deepseek-v4-pro`
- 依赖：TK-52, TK-53, TK-44, TK-17　页面：P-22,P-15　规则/向量：R-SYS-04；§7.4
- 写入范围：`apps/api/src/modules/settlement/**`、`docs/api/paths/settlement.yaml`、`apps/api/test/settlement*.spec.ts`
  - D1　草稿按用户快照 A/B/C/D、总分、反馈、KPI 三数（raw/capped/kpi）与规则版本　〔验证：pnpm --filter @rdw/api test -t "settlement draft"〕
  - D2　抽样任务未验收时阻断发布（`RULE_PERIOD_LOCKED` 或明确错误码）　〔验证：pnpm --filter @rdw/api test -t "settlement blocked"〕
  - D3　仅经理/BOSS 可发布，组长 403；发布后月份只读　〔验证：pnpm --filter @rdw/api test -t "settlement publish permission"〕
  - D4　发布后修改走新版本，原版本保留，BOSS 解锁重算留日志　〔验证：pnpm --filter @rdw/api test -t "settlement new version"〕

**TK-55　申诉与调分（最小后端）：结算申诉、调分、escalated 状态**　`deepseek-flash`　⚑页面为 P1
- 依赖：TK-54, TK-15　页面：P-16(P1 页面)　规则/向量：R-EXC-02～03；T-20
- 写入范围：`apps/api/src/modules/appeals/**`、`docs/api/paths/appeals.yaml`、`apps/api/test/appeals*.spec.ts`
  - D1　发布后窗口内可申诉，窗口取参数；窗口外 422　〔验证：pnpm --filter @rdw/api test -t "appeal window"〕
  - D2　T-20：无 `score.adjust` 的组长建议调分 → 状态 escalated，转经理/BOSS，不结案　〔验证：pnpm --filter @rdw/api test -t "T-20"〕
  - D3　申诉人不能处理自己的申诉；首个有权人处理即生效　〔验证：pnpm --filter @rdw/api test -t "appeal self handle"〕

**TK-56　通知服务：站内通知、渠道接口、企微占位、模板渲染**　`deepseek-flash`
- 依赖：TK-40, TK-36, TK-15　页面：P-17　规则/向量：R-NOTIFY-01～03；Q01
- 写入范围：`apps/api/src/modules/notifications/**`、`docs/api/paths/notifications.yaml`、`apps/api/test/notifications*.spec.ts`
  - D1　`NotificationService.send(event,userId,vars)` 渲染模板并写站内通知；列表/已读/全部已读/未读数接口，仅本人可见　〔验证：pnpm --filter @rdw/api test -t "notify inbox"〕
  - D2　渠道接口 `Channel.send`；`WeComChannel` 为占位且默认 disabled，调用时返回 `disabled` 而非抛错　〔验证：pnpm --filter @rdw/api test -t "wecom disabled"〕
  - D3　免打扰：P0/P1、结算发布、申诉截止不受限；同一建议 24 小时内不重复　〔验证：pnpm --filter @rdw/api test -t "notify rules"〕

**TK-57　pg-boss 集成：启动、独立 schema、调度注册、幂等执行框架**　`deepseek-v4-pro`
- 依赖：TK-56, TK-18, TK-04　页面：—　规则/向量：R-NOTIFY-04；老板：pg-boss
- 写入范围：`apps/api/src/jobs/boss.module.ts`、`apps/api/src/jobs/registry.ts`、`apps/api/test/jobs-boss*.spec.ts`
  - D1　pg-boss 在应用启动时连接同一 PG（独立 schema `pgboss`），测试环境可通过配置关闭　〔验证：pnpm --filter @rdw/api test -t "boss start"〕
  - D2　job 处理函数是接收 `now` 的普通方法，可用固定时间直接调用；重复执行幂等　〔验证：pnpm --filter @rdw/api test -t "jobs idempotent"〕
  - D3　cron 时区 Asia/Shanghai，调度表在启动时幂等注册（重复启动不产生重复调度）　〔验证：pnpm --filter @rdw/api test -t "schedule registration"〕

**TK-58　定时任务：自动锁定、验收自动通过、证据/变更/结算提醒**　`deepseek-v4-pro`
- 依赖：TK-57, TK-47, TK-50, TK-51, TK-54　页面：—　规则/向量：R-NOTIFY-04；R-ACC-06
- 写入范围：`apps/api/src/jobs/handlers/**`、`apps/api/test/jobs-core*.spec.ts`
  - D1　锁定日 18:00 未确认的计划自动锁定并记录「超时自动锁定」　〔验证：pnpm --filter @rdw/api test -t "job auto lock"〕
  - D2　验收截止对未抽中任务自动通过（`auto_pass`），已处理过的不重复处理　〔验证：pnpm --filter @rdw/api test -t "job auto pass"〕
  - D3　证据截止前 3/1 天提醒；周期变更 2 个工作日未审提醒审批人+BOSS；结算超第 5 个工作日提醒　〔验证：pnpm --filter @rdw/api test -t "job reminders"〕

**TK-59　工作台与团队视图 API**　`deepseek-flash`
- 依赖：TK-52, TK-46, TK-47　页面：P-02,P-19　规则/向量：§11
- 写入范围：`apps/api/src/modules/dashboard/**`、`docs/api/paths/dashboard.yaml`、`apps/api/test/dashboard*.spec.ts`
  - D1　按角色返回指标卡（工程师/经理/BOSS/销售各自四张）与今日/本周任务列表（逾期→截止→优先级）　〔验证：pnpm --filter @rdw/api test -t "dashboard metrics"〕
  - D2　销售响应不含任何分数、验收、结算字段（断言响应键集合）　〔验证：pnpm --filter @rdw/api test -t "dashboard sales redaction"〕
  - D3　团队负荷视图仅组长/经理/BOSS 可见，范围正确　〔验证：pnpm --filter @rdw/api test -t "team load scope"〕

**TK-60　个人中心 API：资料、改密码、通知偏好**　`deepseek-flash`
- 依赖：TK-14, TK-56　页面：P-18　规则/向量：—
- 写入范围：`apps/api/src/modules/profile/**`、`docs/api/paths/profile.yaml`、`apps/api/test/profile*.spec.ts`
  - D1　改密码需旧密码，成功后其他会话失效　〔验证：pnpm --filter @rdw/api test -t "profile password"〕
  - D2　通知偏好（免打扰时段、渠道）保存与读取；个人分数不出现在群发类字段　〔验证：pnpm --filter @rdw/api test -t "profile prefs"〕

**TK-61　P-02 工作台页（四角色指标卡+任务列表+实时四层卡）**　`deepseek-flash`
- 依赖：TK-31, TK-59, TK-52　页面：P-02　规则/向量：—
- 写入范围：`apps/web/src/views/DashboardView.vue`、`apps/web/src/api/dashboard.ts`、`apps/web/src/api/points.ts`、`apps/web/src/components/dashboard/**`
  - D1　四类角色各自指标卡；销售端无分数入口　〔验证：pnpm --filter @rdw/web test -t "dashboard roles"〕
  - D2　实时四层「已结算　〔验证：已确认｜待确认｜最多可再得｜预计上限」+「过程参考，以结算为准」文案｜pnpm --filter @rdw/web test -t "realtime card"〕
  - D3　五态齐全；与原型视觉对照（总管目检截图）　〔验证：浏览器检查〕

**TK-62　P-03 我的计划与任务页**　`deepseek-flash`
- 依赖：TK-31, TK-47, TK-46　页面：P-03　规则/向量：—
- 写入范围：`apps/web/src/views/MyWorkView.vue`、`apps/web/src/api/tasks.ts`、`apps/web/src/api/plans.ts`、`apps/web/src/components/tasks/**`
  - D1　任务列表/看板切换（甘特与日历视图不做）；确认计划/提出异议　〔验证：pnpm --filter @rdw/web test -t "mywork plan actions"〕
  - D2　负荷条按手册公式，超 110% 显示红色预警　〔验证：pnpm --filter @rdw/web test -t "load bar"〕
  - D3　WIP>2 提示　〔验证：pnpm --filter @rdw/web test -t "wip hint"〕

**TK-63　P-05 新建任务页（DoD 模板、跨月分摊、计划校验提示）**　`deepseek-flash`
- 依赖：TK-31, TK-46, TK-42, TK-47　页面：P-05　规则/向量：Q14
- 写入范围：`apps/web/src/views/NewTaskView.vue`、`apps/web/src/components/tasks/DodEditor.vue`、`apps/web/src/components/tasks/MonthAlloc.vue`
  - D1　选工作类型自动带出分值/人天/DoD 模板，可逐行编辑和恢复模板　〔验证：pnpm --filter @rdw/web test -t "dod editor"〕
  - D2　跨月任务展示各月 D_m 且合计必须=总人天，不等则禁用提交　〔验证：pnpm --filter @rdw/web test -t "month alloc"〕
  - D3　优先级下拉为 P0–P3；硬阻断（无 DoD）禁用提交并提示　〔验证：pnpm --filter @rdw/web test -t "new task validation"〕

**TK-64　P-04 任务详情页：查看、状态流转、进度、阻塞**　`deepseek-flash`
- 依赖：TK-31, TK-46　页面：P-04　规则/向量：—
- 写入范围：`apps/web/src/views/TaskDetailView.vue`、`apps/web/src/components/tasks/TaskHeader.vue`、`apps/web/src/components/tasks/StatusActions.vue`
  - D1　按权限与状态显示可用操作按钮（更新进度、阻塞、提交验收）　〔验证：pnpm --filter @rdw/web test -t "task actions"〕
  - D2　跨月任务展示「已预分/本月预计/验收后」三段　〔验证：pnpm --filter @rdw/web test -t "task cross month"〕

**TK-65　P-04 任务详情：证据提交/附件上传/周期变更申请对话框**　`deepseek-flash`
- 依赖：TK-64, TK-49, TK-51, TK-48　页面：P-04　规则/向量：—
- 写入范围：`apps/web/src/components/tasks/EvidencePanel.vue`、`apps/web/src/components/tasks/CycleChangeDialog.vue`、`apps/web/src/components/tasks/FileUploader.vue`、`apps/web/src/api/evidence.ts`、`apps/web/src/api/cycle-change.ts`
  - D1　证据<50 字时「提交验收」禁用并显示计数　〔验证：pnpm --filter @rdw/web test -t "evidence counter"〕
  - D2　周期变更表单：原因<20 字禁用、显示剩余次数（最多 3 次）　〔验证：pnpm --filter @rdw/web test -t "cycle dialog"〕
  - D3　上传前端先校验类型/大小，错误提示来自后端 code　〔验证：pnpm --filter @rdw/web test -t "uploader"〕

**TK-66　P-19 计划与任务（团队/本组）页**　`deepseek-flash`
- 依赖：TK-31, TK-59, TK-47　页面：P-19　规则/向量：—
- 写入范围：`apps/web/src/views/TeamPlanView.vue`、`apps/web/src/components/team/**`
  - D1　组长仅见本组、经理见团队；成员负荷与计划状态列表　〔验证：pnpm --filter @rdw/web test -t "team scope view"〕
  - D2　经理可锁定计划（有硬阻断时按钮禁用并说明）　〔验证：pnpm --filter @rdw/web test -t "lock plan"〕

**TK-67　P-21 验收中心页**　`deepseek-flash`
- 依赖：TK-31, TK-50　页面：P-21　规则/向量：—
- 写入范围：`apps/web/src/views/AcceptanceView.vue`、`apps/web/src/components/acceptance/**`
  - D1　队列不含自己的任务；批量通过后提示「已排除 n 项自己的任务」　〔验证：pnpm --filter @rdw/web test -t "batch exclude notice"〕
  - D2　驳回必须填原因；证据与附件可预览/下载　〔验证：pnpm --filter @rdw/web test -t "reject reason"〕

**TK-68　P-22 结算中心页**　`deepseek-flash`
- 依赖：TK-31, TK-54　页面：P-22　规则/向量：—
- 写入范围：`apps/web/src/views/SettlementView.vue`、`apps/web/src/components/settlement/**`
  - D1　生成草稿→检查异常→发布流程；组长看不到发布按钮　〔验证：pnpm --filter @rdw/web test -t "settlement actions"〕
  - D2　发布后行只读，修改入口生成新版本　〔验证：pnpm --filter @rdw/web test -t "settlement readonly"〕

**TK-69　P-15 我的积分与结算页**　`deepseek-flash`
- 依赖：TK-31, TK-52, TK-54　页面：P-15　规则/向量：Q13
- 写入范围：`apps/web/src/views/MyPointsView.vue`、`apps/web/src/components/points/**`
  - D1　展示 A/B/C/D 分解、A 完成率、A 占比、两档反馈（文案为「两档」）、KPI 评价　〔验证：pnpm --filter @rdw/web test -t "points breakdown"〕
  - D2　跨月任务在明细中显示预分与尾款　〔验证：pnpm --filter @rdw/web test -t "points xm lines"〕

**TK-70　P-17 消息中心页 + 顶栏角标**　`deepseek-flash`
- 依赖：TK-31, TK-56　页面：P-17　规则/向量：—
- 写入范围：`apps/web/src/views/NotificationsView.vue`、`apps/web/src/api/notifications.ts`、`apps/web/src/components/notify/**`
  - D1　列表、已读、全部已读、未读角标轮询（30 秒）　〔验证：pnpm --filter @rdw/web test -t "notifications"〕

**TK-71　P-18 个人中心页**　`deepseek-flash`
- 依赖：TK-31, TK-60　页面：P-18　规则/向量：—
- 写入范围：`apps/web/src/views/ProfileView.vue`、`apps/web/src/api/profile.ts`
  - D1　改密码表单（旧密码、强度提示）；通知偏好保存　〔验证：pnpm --filter @rdw/web test -t "profile"〕

#### M3 销售侧、设置、P0b、部署与验收

**TK-72　迁移 0007：支持单与内容需求表**　`deepseek-flash`
- 依赖：TK-40　页面：—　规则/向量：R-B；R-C
- 写入范围：`apps/api/migrations/0007_support_content.sql`、`apps/api/test/schema-support*.spec.ts`
  - D1　建表 support_ticket、support_ticket_event、content_demand、content_demand_event、content_topic　〔验证：pnpm --filter @rdw/api test -t "schema support"〕
  - D2　档位 S1/S2/S2L/项目支持、优先级 P0–P3、状态 CHECK 与 requirements/pages 一致　〔验证：pnpm --filter @rdw/api test -t "schema support constraints"〕

**TK-73　支持单服务 A：提单、状态机、销售有限视图、事件时间线**　`deepseek-v4-pro`
- 依赖：TK-72, TK-46, TK-16, TK-56, TK-17, TK-02　页面：P-12,P-13,P-14　规则/向量：R-B-01,07,08；Q17
- 写入范围：`apps/api/src/modules/support/core/**`、`docs/api/paths/support.yaml`、`apps/api/test/support-core*.spec.ts`
  - D1　销售提单必填：客户、型号、版本、问题、复现、期望时间、联系人；销售只看自己提的单且仅有限状态字段　〔验证：pnpm --filter @rdw/api test -t "support sales view"〕
  - D2　状态机：待评估→已领取→处理中→待研发验收→待审核→已关闭/已作废；非法流转被拒　〔验证：pnpm --filter @rdw/api test -t "support state machine"〕
  - D3　每次状态变更写 support_ticket_event 与审计　〔验证：pnpm --filter @rdw/api test -t "support events"〕

**TK-74　支持单服务 B：档位计分、证据三项、销售确认/重开、去重**　`deepseek-v4-pro`
- 依赖：TK-73, TK-50, TK-49　页面：P-14　规则/向量：R-B-02～06；Q14
- 写入范围：`apps/api/src/modules/support/tier/**`、`docs/api/paths/support-tier.yaml`、`apps/api/test/support-tier*.spec.ts`
  - D1　档位：S1 免批、S2 经理审批、S2L 全验不审批；档位分 3/7/13 生成 B 类任务进入积分　〔验证：pnpm --filter @rdw/api test -t "support tiers"〕
  - D2　证据含根因/动作/验证三项否则不能提交；销售 3 个工作日内确认、7 天内可重开　〔验证：pnpm --filter @rdw/api test -t "support evidence and confirm"〕
  - D3　同一问题不重复计分；项目支持转 A（20 分）后原单只保留确认　〔验证：pnpm --filter @rdw/api test -t "support no double count"〕
  - D4　低支持月 B 保底 5 的判定数据可被积分服务读取　〔验证：pnpm --filter @rdw/api test -t "low support month flag"〕

**TK-75　内容需求服务 A：提交/撤回/评估/入池/权限码**　`deepseek-v4-pro`
- 依赖：TK-72, TK-46, TK-16, TK-56, TK-17, TK-02　页面：P-10　规则/向量：R-C-03；R-ROLE-12
- 写入范围：`apps/api/src/modules/content/core/**`、`docs/api/paths/content.yaml`、`apps/api/test/content-core*.spec.ts`
  - D1　销售提交需求（目标/受众、期望时间、类型、参考链接、期望形式），评估前可修改/撤回　〔验证：pnpm --filter @rdw/api test -t "content submit"〕
  - D2　提交人不能评估自己的需求；评估/指派/认领按权限码 `content.request.review/assign/claim`；数据范围 self 时只看自己提交的　〔验证：pnpm --filter @rdw/api test -t "content permissions"〕
  - D3　评估通过入池，评估结果与理由可追溯　〔验证：pnpm --filter @rdw/api test -t "content review"〕

**TK-76　内容需求服务 B：指派/认领（并发安全）/执行/发布/销售确认与 C 类计分**　`deepseek-v4-pro`
- 依赖：TK-75, TK-50　页面：P-10　规则/向量：R-C-01～04
- 写入范围：`apps/api/src/modules/content/flow/**`、`docs/api/paths/content-flow.yaml`、`apps/api/test/content-flow*.spec.ts`
  - D1　认领先到先得：两个并发认领仅一人成功（条件更新或 `FOR UPDATE`）　〔验证：pnpm --filter @rdw/api test -t "content claim race"〕
  - D2　完成后生成 C 类任务并走验收；合作分成仅支持 100% 与 60/40 两种　〔验证：pnpm --filter @rdw/api test -t "content scoring"〕
  - D3　评估超时 2/5 个工作日的待提醒/待升级查询可用（job 在 jobs_sales 接入）　〔验证：pnpm --filter @rdw/api test -t "content overdue query"〕

**TK-77　定时任务（销售侧）：内容评估超时、支持确认超时**　`deepseek-flash`
- 依赖：TK-58, TK-76, TK-74　页面：—　规则/向量：R-C-03；R-B-07
- 写入范围：`apps/api/src/jobs/handlers/sales/**`、`apps/api/test/jobs-sales*.spec.ts`
  - D1　内容需求评估超 2 个工作日提醒评估人、超 5 个工作日升级 BOSS（天数取参数）　〔验证：pnpm --filter @rdw/api test -t "job content overdue"〕
  - D2　支持单销售确认超时提醒；重复运行不重复通知　〔验证：pnpm --filter @rdw/api test -t "job support confirm"〕

**TK-78　P-12 支持中心页 + P-13 新建支持单页**　`deepseek-flash`
- 依赖：TK-31, TK-73　页面：P-12,P-13　规则/向量：—
- 写入范围：`apps/web/src/views/support/SupportListView.vue`、`apps/web/src/views/support/SupportNewView.vue`、`apps/web/src/api/support.ts`、`apps/web/src/components/support/**`
  - D1　销售视角仅见本人提单，列表无分数；研发视角含「内部支持」页签（不计分）　〔验证：pnpm --filter @rdw/web test -t "support list roles"〕
  - D2　新建表单必填校验与错误提示；提交后跳详情　〔验证：pnpm --filter @rdw/web test -t "support new form"〕

**TK-79　P-14 支持单详情页**　`deepseek-flash`
- 依赖：TK-78, TK-49　页面：P-14　规则/向量：—
- 写入范围：`apps/web/src/views/support/SupportDetailView.vue`、`apps/web/src/components/support/SupportTimeline.vue`、`apps/web/src/components/support/SupportActions.vue`
  - D1　按角色与状态显示操作（领取/处理/提交验收/销售确认/重开）　〔验证：pnpm --filter @rdw/web test -t "support detail actions"〕
  - D2　销售只看有限状态，不显示内部评估与分数　〔验证：pnpm --filter @rdw/web test -t "support detail sales redaction"〕

**TK-80　P-10 内容需求页**　`deepseek-flash`
- 依赖：TK-31, TK-75　页面：P-10　规则/向量：—
- 写入范围：`apps/web/src/views/ContentDemandView.vue`、`apps/web/src/api/content.ts`、`apps/web/src/components/content/**`
  - D1　销售：提交/撤回/确认发布；研发：评估/指派/认领按权限显示按钮　〔验证：pnpm --filter @rdw/web test -t "content demand actions"〕
  - D2　提交人看不到「评估自己」按钮　〔验证：pnpm --filter @rdw/web test -t "content self review hidden"〕

**TK-81　P-27 用户管理页（含设置台外框）**　`deepseek-flash`
- 依赖：TK-31, TK-38　页面：P-27　规则/向量：—
- 写入范围：`apps/web/src/views/settings/SettingsLayout.vue`、`apps/web/src/views/settings/UsersView.vue`、`apps/web/src/api/users.ts`、`apps/web/src/components/settings/**`
  - D1　设置台分组导航，仅 BOSS 可见；用户列表/创建/编辑/停用/重置密码/绑定 KPI/角色　〔验证：pnpm --filter @rdw/web test -t "users page"〕
  - D2　停用最后一个 BOSS 的按钮禁用并提示　〔验证：pnpm --filter @rdw/web test -t "last boss hint"〕
  - D3　重置密码结果仅显示一次　〔验证：pnpm --filter @rdw/web test -t "reset password once"〕

**TK-82　P-29 角色与权限页**　`deepseek-flash`
- 依赖：TK-81, TK-39　页面：P-29　规则/向量：—
- 写入范围：`apps/web/src/views/settings/RolesView.vue`、`apps/web/src/api/roles.ts`
  - D1　权限矩阵编辑、恢复默认、新建自定义角色；BOSS 行只读　〔验证：pnpm --filter @rdw/web test -t "roles matrix"〕
  - D2　勾选功能权限自动补齐对应菜单（原型行为）　〔验证：pnpm --filter @rdw/web test -t "auto menu"〕

**TK-83　P-31 工作类型与分值页**　`deepseek-flash`
- 依赖：TK-81, TK-42　页面：P-31　规则/向量：—
- 写入范围：`apps/web/src/views/settings/WorkTypesView.vue`、`apps/web/src/api/work-types.ts`
  - D1　按类别分组展示 19 项；默认类型只可停用；自定义类型可增删改　〔验证：pnpm --filter @rdw/web test -t "work types page"〕

**TK-84　P-34 规则参数页**　`deepseek-flash`
- 依赖：TK-81, TK-41　页面：P-34　规则/向量：Q08
- 写入范围：`apps/web/src/views/settings/ParamsView.vue`、`apps/web/src/api/params.ts`
  - D1　参数分组（目标/窗口/抽检/跨月/缓冲/周期变更）；修改需填原因与二次确认，显示「下月生效」　〔验证：pnpm --filter @rdw/web test -t "params page"〕
  - D2　时间窗口参数均可编辑并有范围提示　〔验证：pnpm --filter @rdw/web test -t "window params form"〕

**TK-85　P-36 工作日历页**　`deepseek-flash`
- 依赖：TK-81, TK-43　页面：P-36　规则/向量：—
- 写入范围：`apps/web/src/views/settings/CalendarView.vue`、`apps/web/src/api/calendar.ts`
  - D1　月视图、点选日期切换工作日/休息日/调休、CSV 导入并显示错误行　〔验证：pnpm --filter @rdw/web test -t "calendar page"〕

**TK-86　P-43 初始化模板页 + 初始化引导**　`deepseek-flash`
- 依赖：TK-81, TK-37　页面：P-43　规则/向量：R-SYS-01
- 写入范围：`apps/web/src/views/settings/InitView.vue`、`apps/web/src/api/init.ts`
  - D1　未初始化时只允许 BOSS 进设置页并显示向导；初始化后显示基线与「恢复默认（生成新版本）」　〔验证：pnpm --filter @rdw/web test -t "init wizard"〕
  - D2　重复点击初始化提示幂等结果而非报错　〔验证：pnpm --filter @rdw/web test -t "init idempotent ui"〕

**TK-87　工作台 A/B/C/D 结构图（ECharts）**　`deepseek-flash`　⚑可砍为数字卡
- 依赖：TK-61　页面：P-02　规则/向量：老板：ECharts
- 写入范围：`apps/web/src/components/charts/StructureChart.vue`、`apps/web/src/components/charts/EChart.vue`
  - D1　`EChart.vue` 按需引入 echarts 模块并在卸载时 dispose；`StructureChart` 接收 A/B/C/D 实得与计划分　〔验证：pnpm --filter @rdw/web test -t "structure chart"〕
  - D2　无数据显示空态而非空白画布　〔验证：pnpm --filter @rdw/web test -t "chart empty"〕

**TK-88　建议规则引擎（11 条）与建议生成服务**　`deepseek-v4-pro`　⚑P0b
- 依赖：TK-21, TK-19, TK-36, TK-46　页面：P-06　规则/向量：R-AI-01～03
- 写入范围：`packages/shared/src/engine/suggestions.ts`、`packages/shared/src/engine/suggestions.spec.ts`、`apps/api/src/modules/suggestions/**`、`docs/api/paths/suggestions.yaml`、`apps/api/test/suggestions*.spec.ts`
  - D1　11 条规则各有「触发/不触发」用例；输出含缺多少、做什么、预计补分、依据规则编号　〔验证：pnpm --filter @rdw/shared test -t "suggestion rules"〕
  - D2　每人最多 3 条，按优先级排序；P0/P1 建议不可忽略；稍后提醒/本周不再提示　〔验证：pnpm --filter @rdw/api test -t "suggestion limits"〕
  - D3　同一建议 24 小时不重复；只读取本人数据　〔验证：pnpm --filter @rdw/api test -t "suggestion privacy"〕

**TK-89　P-06 工作建议页**　`deepseek-flash`　⚑P0b
- 依赖：TK-31, TK-88　页面：P-06　规则/向量：—
- 写入范围：`apps/web/src/views/SuggestionsView.vue`、`apps/web/src/api/suggestions.ts`、`apps/web/src/components/suggestions/**`
  - D1　显示来源标签（规则/AI）、依据规则、置信度；操作：去处理/稍后/本周不再提示；P0/P1 无「忽略」　〔验证：pnpm --filter @rdw/web test -t "suggestions page"〕

**TK-90　迁移 0008：AI 服务商/模型/路由/运行记录**　`deepseek-flash`　⚑P0b
- 依赖：TK-34　页面：—　规则/向量：—
- 写入范围：`apps/api/migrations/0008_ai.sql`、`apps/api/test/schema-ai*.spec.ts`
  - D1　建表 ai_provider（含 `api_key_ciphertext`、`key_last4`）、ai_model、ai_route、suggestion_run　〔验证：pnpm --filter @rdw/api test -t "schema ai"〕
  - D2　没有任何列以明文存 Key　〔验证：pnpm --filter @rdw/api test -t "no plaintext key column"〕

**TK-91　AI 通道 A：服务商配置、Key 加密只写不读、测试连接、SSRF 防护**　`deepseek-v4-pro`　⚑P0b
- 依赖：TK-90, TK-17, TK-15, TK-02　页面：P-39　规则/向量：R-AI-06；Q02
- 写入范围：`apps/api/src/modules/ai/providers/**`、`docs/api/paths/ai.yaml`、`apps/api/test/ai-providers*.spec.ts`
  - D1　Key 用 AES-256-GCM 加密（主密钥来自环境变量 `APP_SECRET`），接口永远只返回 `****last4`，读不出明文　〔验证：pnpm --filter @rdw/api test -t "ai key write only"〕
  - D2　Base URL 仅 HTTPS、拒绝回环/内网/链路本地地址（含 DNS 解析后 IP 校验）　〔验证：pnpm --filter @rdw/api test -t "ai ssrf guard"〕
  - D3　`POST /api/ai/providers/:id/test` 仅 BOSS 可调用，结果写审计，日志与审计不含 Key 与提示词全文　〔验证：pnpm --filter @rdw/api test -t "ai test connection"〕
  - D4　默认预置 DeepSeek 服务商条目（deepseek-flash、deepseek-v4-pro），未配置 Key 不可启用　〔验证：pnpm --filter @rdw/api test -t "ai preset"〕

**TK-92　AI 通道 B：调用封装、功能开关默认关、回退规则、提示词安全**　`deepseek-v4-pro`　⚑P0b
- 依赖：TK-91, TK-88　页面：—　规则/向量：R-AI-04～05
- 写入范围：`apps/api/src/modules/ai/runtime/**`、`apps/api/test/ai-runtime*.spec.ts`
  - D1　功能开关默认关闭；关闭时建议只走规则，不发任何外部请求　〔验证：pnpm --filter @rdw/api test -t "ai default off"〕
  - D2　开启后调用失败/超时/输出不合法/低置信度回退规则建议并标注「AI 不可用，规则建议兜底」，用本地 mock HTTP 服务器测试，**不真实调用**　〔验证：pnpm --filter @rdw/api test -t "ai fallback"〕
  - D3　任务标题/描述作为数据放入提示词并做注入隔离，客户信息脱敏；每次运行记录规则/提示词版本/输入哈希/回退原因　〔验证：pnpm --filter @rdw/api test -t "ai prompt safety"〕

**TK-93　定时任务：每日 09:00 建议生成、每周一摘要、每月 15 日 C/D 提醒**　`deepseek-flash`　⚑P0b
- 依赖：TK-58, TK-88　页面：—　规则/向量：R-NOTIFY-01～02
- 写入范围：`apps/api/src/jobs/handlers/suggestions/**`、`apps/api/test/jobs-sugg*.spec.ts`
  - D1　每日 09:00 为每个用户生成建议（规则引擎），每人最多 3 条，不发送空摘要　〔验证：pnpm --filter @rdw/api test -t "job daily suggestions"〕
  - D2　周一摘要、15 日 C/D 提醒按模板发站内通知；免打扰时段内不推送（P0/P1 除外）　〔验证：pnpm --filter @rdw/api test -t "job digest"〕

**TK-94　P-39 AI 设置中心页（精简版）**　`deepseek-flash`　⚑P0b
- 依赖：TK-81, TK-91　页面：P-39　规则/向量：—
- 写入范围：`apps/web/src/views/settings/AiSettingsView.vue`、`apps/web/src/api/ai.ts`
  - D1　服务商表单：名称/协议/Base URL/Key（输入后只显示掩码）/超时/重试；默认预置 DeepSeek 条目（deepseek-flash、deepseek-v4-pro，1M 上下文），未配置 Key 不可启用　〔验证：pnpm --filter @rdw/web test -t "ai settings form"〕
  - D2　「测试连接」按钮展示成功/失败与耗时；总开关默认关　〔验证：pnpm --filter @rdw/web test -t "ai test button"〕

**TK-95　部署交付：nginx 配置、systemd 单元、安装/迁移/备份脚本、部署文档**　`deepseek-flash`
- 依赖：TK-04, TK-06, TK-48　页面：—　规则/向量：Q04；SC-04
- 写入范围：`deploy/**`、`docs/delivery/*-deployment.md`、`.env.example`
  - D1　`deploy/nginx/rd-workbench.conf`：静态托管 web 构建产物、`/api` 反代、`client_max_body_size` 与上传一致、内网 HTTP　〔验证：`nginx -t` 在目标机验证（本机无 nginx，见环境章节）〕
  - D2　`deploy/systemd/rd-workbench-api.service`：专用用户、`EnvironmentFile`、`Restart=on-failure`、不以 root 运行　〔验证：目检+`systemd-analyze verify`（目标机）〕
  - D3　`deploy/scripts/install.sh`：创建 `/www/devman/uploads`、权限 750、迁移、`create-boss`；可重复执行　〔验证：`shellcheck deploy/scripts/*.sh`〕
  - D4　部署文档含：目标主机准备（Node 22、PG18、NGINX）、环境变量清单（只列名）、健康检查、回滚（代码/数据分开）、备份命令（pg_dump 需 18 版客户端）　〔验证：总管对照 migration-and-release-checklist 审核〕

**TK-96　E2E 框架与 3 条关键流程（headless Chrome）**　`deepseek-v4-pro`
- 依赖：TK-67, TK-68, TK-65, TK-32　页面：—　规则/向量：SC-01～03
- 写入范围：`tests/e2e/**`、`package.json`、`scripts/browser-check/**`
  - D1　使用 `playwright-core` + 本机 `/usr/bin/google-chrome` headless（`--no-sandbox`）；`pnpm e2e` 自动起测试库/后端/前端　〔验证：命令〕
  - D2　E2E-1 月度闭环：经理建计划→工程师确认→提交证据→验收→生成并发布结算→工程师看到积分　〔验证：`pnpm e2e -g "monthly loop"`〕
  - D3　E2E-2 跨月：第 1 月预分 80%×D_m/D、第 2 月验收补足，两月合计=P　〔验证：`pnpm e2e -g "cross month"`〕
  - D4　E2E-3 多角色权限：五角色登录，菜单各不相同、无「视角」切换、越权 URL 回 403/工作台、销售看不到任何分数　〔验证：`pnpm e2e -g "roles"`〕

**TK-97　全接口权限矩阵测试与安全扫描**　`deepseek-v4-pro`
- 依赖：TK-38, TK-39, TK-46, TK-74, TK-76, TK-54, TK-91, TK-48, TK-58　页面：—　规则/向量：SC-01；OWASP
- 写入范围：`apps/api/test/authz-matrix*.spec.ts`、`scripts/security/**`
  - D1　遍历 OpenAPI 全部路由 × 五角色，断言期望的 200/403（矩阵由 pages.md 权限点表生成）　〔验证：pnpm --filter @rdw/api test -t "authz matrix"〕
  - D2　静态扫描：repositories 之外无 SQL、无字符串拼接 SQL、无硬编码密钥、`pnpm audit --prod` 无高危　〔验证：`node scripts/security/scan.mjs`〕
  - D3　关键操作都写审计（清单驱动测试：登录失败/用户变更/角色变更/参数变更/结算发布/AI 配置）　〔验证：pnpm --filter @rdw/api test -t "audit coverage"〕

**TK-98　交付文档与进度归档**　`总管`
- 依赖：TK-95, TK-96, TK-97　页面：—　规则/向量：—
- 写入范围：`README.md`、`docs/progress.md`、`docs/delivery/**`、`docs/testing/**`
  - D1　README：本地开发、测试、部署三段可照做　〔验证：总管亲自按文档在干净目录走一遍〕
  - D2　progress.md 记录每个任务状态、审核意见、返工次数；docs/testing 含测试向量对照表（T-01～T-20 → 测试名）　〔验证：目检〕

---

## 14. 风险与砍线

### 14.1 风险
| # | 风险 | 概率/影响 | 应对 |
|---|---|---|---|
| R1 | 工作量超出 3 天（24 页 + 引擎 + 部署 + 测试） | 高/高 | §14.2 砍线；M1 末、M2 末各做一次检查点，落后立即告诉你 |
| R2 | 本机没有 PG18，集成测试跑不了 | 高/高 | §10.3；TK-07 首步验证 embedded-postgres；不行则需你提供连接串 |
| R3 | DeepSeek 单次产出质量不稳、返工多 | 中/高 | 任务拆小、DoD 全自动、flash 失败升 v4-pro、同任务最多 3 轮后停下汇报 |
| R4 | 手册里未规定的计算细节（跨月舍入等）被误解 | 中/中 | ADR-0007 写明规则；相关向量测试；你可否决 |
| R5 | 部署脚本无法在本机演练（无 root、无 nginx、无 systemd） | 高/中 | 脚本保持简单+`shellcheck`；文档写明演练步骤；请你在目标机试跑并反馈；上线前不宣称「已验证可部署」 |
| R6 | 目标服务器环境未知（Q04 只定了方向） | 中/中 | §10.2 请你补信息 |
| R7 | 前端 24 页按原型还原的视觉成本被低估 | 中/中 | 切片+基础组件先行；视觉验收只对照截图，不追像素 |
| R8 | 权限/数据范围出现越权漏洞 | 低/高 | 默认拒绝、路由守卫测试、全矩阵测试、安全扫描（TK-97） |
| R9 | AI 默认关但通道代码有 SSRF/密钥泄露隐患 | 低/高 | 专门 DoD：HTTPS-only、内网拒绝、Key 只写不读、日志不含 Key；本轮不真实调用 |
| R10 | DeepSeek 对新版框架 API 记忆过时 | 中/中 | 选上一代稳定版（ADR-0005）；关键库用法由总管先写 5～10 行范例放进上下文包 |
| R11 | 周一 DeepSeek 高峰计价且你可能在上班 | 中/低 | 后端批量尽量周日夜里跑；周一以前端与收尾为主 |

### 14.2 砍线（按顺序砍，不动闭环）
1. **第一批（P0b，7 个任务）**：TK-88、TK-89、TK-90、TK-91、TK-92、TK-93、TK-94——后端引擎代码保留，页面与 AI 通道不做；
2. **第二批**：TK-87（ECharts 图改数字卡）；TK-77（销售侧超时提醒只留文档）；
3. **第三批（设置页降级为只读/少量可编辑）**：TK-83、TK-85、TK-84；
4. **第四批**：个人中心只留改密码（TK-71）；附件只做图片/PDF；jobs_core 只保留「自动锁定」和「自动通过」两个；
5. **最后手段**：把 P-12/13/14/10（销售侧）降为只读列表演示 + 后端流程，页面交互后补。

**绝不能砍**：TK-15/TK-16（权限+数据范围）、积分引擎全部测试、审计写入、部署脚本与文档、「无视角切换」。

---

## 15. 验收清单（P0 完成的判据，与 mvp-scope §9 一致）

1. 五个角色账号登录，菜单/按钮/数据范围正确，越权访问被拒，**无「视角」切换**，销售看不到任何分数。
2. 月度闭环（含跨月任务）在界面跑通；积分与手册示例一致（T-08 等）。
3. `lint`、`typecheck`、`test`、`build` 全绿；**测试向量 T-01～T-20 全部自动化通过**（下表）；E2E 3 条通过。
4. 部署文档与脚本齐全，上传落在 `/www/devman/uploads`；在目标 Ubuntu 机上的演练结果由你反馈（本机无法演练，见 R5）。
5. `docs/progress.md` 记录每个任务的审核意见与返工次数，所有代码均经审核后合入。

### 测试向量 → 任务对照（analyze 自检）
| 向量 | 内容 | 认领任务 |
|---|---|---|
| T-01 | 21 工作日容量 19.0/缓冲 2.0 | TK-19 |
| T-02 | 跨月 9.6 | TK-20 |
| T-03 | 跨月 6.4 累计 16 | TK-20 |
| T-04 | 验收补足 4 | TK-20 |
| T-05 | 验收不通过 | TK-20 |
| T-06 | 取消冲销 | TK-20 |
| T-07 | 首月即通过 | TK-20 |
| T-08 | A46/B7/C8/D3=64 | TK-21, TK-52 |
| T-09 | KPI 105 | TK-22 |
| T-10 | A 完成率 33.3% | TK-21 |
| T-11 | 计划不足提示 | TK-21, TK-24 |
| T-12 | 总分 max(0) | TK-21 |
| T-13 | 缓冲溢出 X=3 | TK-27 |
| T-14 | 批量验收排除自己 | TK-25, TK-50 |
| T-15 | 证据 49 字 | TK-25 |
| T-16 | 周期变更第 4 次 | TK-26, TK-51 |
| T-17 | 负责人直改日期 | TK-26, TK-51 |
| T-18 | 未抽中自动通过 | TK-25, TK-50 |
| T-19 | 多角色并集 | TK-13 |
| T-20 | 无 score.adjust 升级 | TK-55 |

**自检结论**：P0 的 24 个页面全部有任务认领；T-01～T-20 全部有任务认领；依赖顺序无倒挂；无「待确认」未决问题被排进任务（12/11 已全部拍板）。

---

## 16. 需要你确认的要点（≤6 条）

**已确认 12/11（用户回复）**

| # | 要点 | 结论（已确认 12/11） |
|---|---|---|
| 1 | 方案与砍线顺序 | 同意 §14.2 砍线顺序 |
| 2 | 测试数据库 | 用 `embedded-postgres`（PG18）做测试库，**只放在 devDependencies** |
| 3 | 依赖版本 | 用上一代稳定版：NestJS 11、TS 5.9、Vite 7、Vitest 3、ECharts 5.6（ADR-0005） |
| 4 | 跨月预分舍入 | 每月四舍五入到 0.1，验收当月补足，使合计等于任务分（ADR-0007） |
| 5 | 目标服务器信息 | 未回复，M3 部署前再补 |
| 6 | 开工 | 已开工；本次只做 M0（TK-01～TK-11） |

**流程变更（已确认 12/11）**：审核改为 DeepSeek 自审——写代码模型交付后，另开一次 `deepseek-v4-pro` 调用当审核员（输出 JSON：verdict=approved/needs_changes/blocked，findings 分 P0/P1/P2），脚本自动跑写入范围检查与四项检查；approved 且四项全绿才合入，否则回灌意见返工，最多 3 轮。每个任务生成 `docs/reviews/TK-xx.md`；总管不逐行读代码，用户读汇总后决定抽查。调用封装与流水线放在 `tools/`（原计划 `scripts/ai/`），费用账本在 `docs/cost-ledger/`。

**需求变更（12/15 12:15）前端改版**：UI 不再强制对齐原型，改为现代 SaaS 后台风格（参考 Vben Admin、Soybean Admin、vue-pure-admin、Art Design Pro、shadcn-vue），规范见 docs/design/ui-guidelines.md。范围只限 apps/web，后端接口与字段不变；不引入新组件库，改造现有 components/base 与布局外壳。顺序：第一批 外壳 + 主题 + 工作台；之后按演示路线逐页打磨（任务列表与详情、新建任务、验收中心、支持中心、结算中心、内容需求、积分）。前端任务规格写 "role": "frontend"，由 DeepSeek 以「前端专家」角色编写，提示词附 ui-guidelines.md。验收：四项检查、冒烟、浏览器完整演示通过；5 角色首页和关键页面截图审核无错位、遮挡、空白。

**流程补充（12/15 12:20）**：按 12/11 流程第 7 步，DeepSeek 提示词分为产品、前端、后端、审查四种角色。新增 tools/prompts/product-expert.md、frontend-expert.md、backend-expert.md；run_task.py 读取规格的 "role"（product / frontend / backend / reviewer）选择 system prompt，每次调用只套一个角色，未写时用原 system.md；审查调用仍固定使用 reviewer.md。

## 17. M5 项目模块与甘特图（12/15 14:42 用户新增）

> 依据：requirements §6.3 R-PRJ-01～08、R-TASK-01（所属项目）、R-CYCLE-14；手册 §3.6；pages P-07/P-08。新页面用 Element Plus（用户 12/15 14:28 拍板，按需引入，主色 indigo，风格见 docs/design/ui-guidelines.md、reference-products.md），旧页面不迁移。甘特图用 frappe-gantt。
> 非目标：关键路径、资源自动平衡、里程碑提醒（R-PRJ-07）、项目审核状态（R-PRJ-10）、插入任务（R-PRJ-09 插入属性）、跨组指派草稿、计划锁定后的变更预览抽屉。FS 前置只做「存储 + 校验 + 甘特连线」，前置变动后后继自动顺延（R-CYCLE-14 级联）本期不做，记为风险。

| 任务 | 内容 | 角色 | 验收标准 |
|---|---|---|---|
| PRJ-01 | 迁移 0021：project、project_member、project_status_log；task.project_id 外键；task.predecessor_task_id / predecessor_lag_days（FS，0–5 工作日） | backend | 迁移在空库可执行；约束测试（难度/状态/滞后范围/不能自前置/外键）通过；data-model.md 同步 |
| PRJ-02 | 项目增删改查与成员 API（/projects），权限：project.view 才能看；全局管理=project.edit；本项目 PM 自动有本项目管理权；建项目需 project.create；删除需 project.delete 且无未取消任务；成员必须有 project.view（销售不能加入）；有未取消任务的成员不能移除；PM 转交；列表/详情带进度（R-PRJ-05） | backend | 5 个角色 HTTP 测试：销售 403、工程师只看到自己参与的项目且不能改、经理/BOSS 全部可管、PM（工程师）可管本项目；进度按 Σ(有效进度×分)/Σ分 |
| PRJ-03 | 项目状态规则（R-PRJ-06）：完成（全部未取消任务已验收 + 交付 DoD 全勾）、暂停/恢复/取消/重开（必填原因，写 project_status_log 和审计）；暂停期间项目任务不能新建；取消时未验收任务置为已取消；恢复时未完成任务按暂停工作日顺延（系统级联，不走审批，写 task_change_log） | backend | 每条规则一个用例；非管理者 403 |
| PRJ-04 | 任务挂项目：新建/编辑任务带 project_id 时校验项目存在、未删除、进行中、负责人是项目成员、操作人可管理项目或就是负责人本人、仅 A 类、单项目未取消任务 ≤50；FS 前置接口（同项目、最多 1 个、0–5 工作日、不成环）；甘特数据接口 | backend | 用例覆盖每条校验；越权 403 |
| PRJ-05 | 前端：引入 Element Plus（按需），项目列表页 /projects、项目详情页 /projects/:id（概览、任务、成员、交付 DoD），新建/编辑项目弹窗、成员管理、状态操作弹窗；菜单加「项目」 | frontend | 四项检查；Playwright 截图逐张审核；销售看不到菜单 |
| PRJ-06 | 前端：甘特图（frappe-gantt），按项目显示任务条、FS 连线；拖拽改日期必须走现有周期规则：草稿任务 PATCH，其他任务有 cycle.adjust 走直接调整（填原因），否则提交周期变更申请；失败回滚条形 | frontend | 截图；拖拽后请求正确、失败回滚 |
| PRJ-07 | 前端：新建任务页可选所属项目（只列可挂的项目），任务详情显示所属项目链接 | frontend | 测试 + 截图 |
| PRJ-08 | 演示数据：4 个前缀（RK3588 BSP升级、工控主板定制、Wiki文档重构、边缘网关驱动适配）建成项目并关联现有任务；更新 rd-diag/demo_seed.mjs | 总管 | 演示库 4 个项目进度正确 |
| PRJ-09 | 项目附件（R-PRJ-08，复用 attachment 表 owner_type='project'）| backend+frontend | 时间不够放最后 |

涉及权限与数据范围：PRJ-02、PRJ-03、PRJ-04，合入后用 5 个角色真实 HTTP 调用复核并列入抽查清单。

## 18. T-9 前端迁移到 Element Plus 与 Plane 风格（12/15 16:21 用户要求）
- 变更原因：用户 16:21 反馈页面不好看、按钮不人性化。14:28 已拍板用 Element Plus，原计划排在项目与甘特之后，现改为与 T-10 并行推进（本任务不碰 projects 模块与项目/甘特页面）。
- 做法：全部现有页面逐批迁到 Element Plus，观感参照 Plane（窄侧栏、左正文右属性栏、行内编辑、中性灰、indigo 主色，只抄观感不抄源码），口径见 docs/design/ep-migration.md、ui-guidelines.md、reference-products.md。
- 批次：0 接入（EP-00）→ 1 首页/任务列表/任务详情（EP-01～03）→ 2 我的计划/团队计划、支持中心、验收 → 3 结算与积分、内容需求、证据 → 4 设置页、通知、个人资料、新建任务。
- 按钮规则：一个区域一个主按钮；次要操作放「更多」菜单；危险操作红色 + 确认；无权限按钮隐藏；禁用 window.prompt/confirm。草稿、未开始任务可编辑；取消草稿/未开始只需确认，已开始取消原因可选填。看板拖拽改状态不做。
- 顺带修遗留：列表「更新进度/阻塞」改对话框（EP-02）；结算和积分默认最近有数据的月份（批次 3）；销售首页补内容（EP-01）；负责人、工作类型可编辑与任务描述字段需要后端改动，另拆后端任务（backend 角色）。
- 验收：每批用 5 个角色在本机服务截图，存 /workspace/projects/rd-ui/shots-ep/<批次>/；四项检查全绿；不同步到用户电脑。

## 19. 前端改用成熟开源模板 pure-admin-thin 当底子（12/15 17:47 用户决定）
- 用户决定（17:47）：先直接抄一套成熟的开源前端当底子，不再一页一页从头设计、从头写；任务列表和详情不再单独出设计稿，直接用模板样式。此前已确认的设计稿 P-02 工作台、P-03 我的计划仍作为风格参照（靛蓝主色、中性灰）。
- 选型：pure-admin-thin（github.com/pure-admin/pure-admin-thin，vue-pure-admin 的精简版，Vue3 + Vite + Element Plus + TS + Pinia + Tailwind，约 3000 星，2025-10-30 最后更新，提交 f0ff132）。许可证 MIT（GitHub API 与仓库 LICENSE 均核实，Copyright (c) 2020-present, pure-admin）。LICENSE 原文保留在 apps/web/LICENSE-pure-admin-thin，署名与来源写在 docs/third-party/pure-admin-thin.md。Vben Admin（同为 MIT，Element Plus 版在 v5 monorepo 的 web-ele）结构是大型 monorepo，接入成本更高，未选。
- 引入方式：机械拷贝模板的 layout、store、style、plugins、directives、components/Re*、utils、router 工具、登录页参考、构建配置到 apps/web（不算手写业务代码）；模板代码目录在 eslint 中忽略，tsconfig 对 apps/web 放宽 strict（模板代码不满足本项目的严格选项）。接线（路由、登录、会话、权限）由 DeepSeek frontend 角色按规格 docs/specs/TPL-01.md 写，总管审核。
- 之后：现有页面按优先级（工作台、我的计划、任务列表与详情、支持中心、结算与积分，其余后放）逐页改成模板风格，业务改造仍交 DeepSeek。EP-01～EP-09 规格作废或改写（它们假设旧外框）。
