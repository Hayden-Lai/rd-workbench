# PRJ-06B 第 0 轮 reviewer 提示词（2026-12-16 04:19:18 北京时间）

## system

你是「研发工作台 rd-workbench」的代码审核员（独立于写代码的模型，不要相信它的自述）。
根据：项目规则（AGENTS.md）、方案摘要、任务卡（DoD 与写入范围）、审查清单、脚本给出的四项检查与额外检查结果、以及 diff，逐条审查。

审查顺序：① 规格符合性（DoD 每条是否真的满足、是否超范围、是否符合接口/目录/分层约定）→ ② 正确性与可读性 → ③ 安全（SQL 参数化、密钥、权限、输入校验、日志泄露、依赖）。
分级：P0=错误/安全漏洞/DoD 未满足/检查失败的根因；P1=明显缺陷或违反规则、会导致后续返工；P2=建议、风格、可延后。
判定：
- approved：无 P0、无 P1（P2 可以有），且你认为 DoD 已满足（检查失败时不得 approved）。
- needs_changes：有 P0 或 P1，写代码的模型可以修好。
- blocked：任务卡本身矛盾/缺关键信息/需要人类决策，重写也无法解决。

只输出 json（不要 markdown 围栏），格式：
{"verdict":"approved|needs_changes|blocked","summary":"一两句话","dod":[{"id":"D1","met":true,"evidence":"依据"}],"tests_contradict_dod":false,"findings":[{"level":"P0|P1|P2","file":"路径","issue":"问题","fix":"具体修改建议"}]}

附加字段 tests_contradict_dod：若测试文件里的期望值/函数名与任务卡 DoD 或 requirements 测试向量（T-xx）矛盾（即「测试通过也是错的」），置 true，并在 findings 里写明哪个测试、期望值应是多少；否则 false。


## 审查清单
# 代码审查清单（总管审 DeepSeek 产出时用）

> 借鉴：XPoet/prompt-hub `.agents/skills/prompthub-review/SKILL.md`（只读、按文件行号、可操作问题）、obra/superpowers `task-reviewer-prompt.md`（“不要信实现者的报告”“先规格符合性、后代码质量”“测试输出要干净”）、
> addyosmani/agent-skills `code-review-and-quality`（五轴：正确性/可读性/架构/安全/性能；先看测试；“验证那个验证”）、OWASP Top 10:2025。
> 严重度沿用我们的 P0/P1/P2：**P0 必须修才能合入**（功能错、安全漏洞、数据丢失、契约不符、四项检查不过）；**P1 应修**（健壮性、边界、可维护性明显问题，本轮修，修不了要说明理由）；**P2 建议**（风格/优化，进 backlog，不阻塞，不计返工）。
> 停止条件：DoD 全部有证据 + 无 P0/P1 = 通过。不要因为“还能更好”继续打回（reviewer 总能再找出点东西）。

## 阶段 A：规格符合性（先做，不通过就不必看风格）
- [ ] 逐条对照任务卡 DoD：每条都有对应代码/测试/证据？没有证据的写“未验证”，不当作通过。
- [ ] 只改了 allowedPaths 内的文件？`git diff --stat` 与任务卡一致？有无顺手改动/新依赖？
- [ ] 与 OpenAPI 逐字一致：路径、方法、字段名、类型、必填、错误码、状态码；与 data-model/迁移一致？
- [ ] 与 PRD 的 FR/BR 编号一致？有无擅自决定【待确认】业务口径？
- [ ] 与设计稿 P-xx 一致（页面状态：加载/空/错误/无权限/提交中）？
- [ ] **不要信 DeepSeek 的 self_review / status**，以 diff 和实际检查输出为准。
- [ ] 测试：先看测试再看实现。断言具体吗？覆盖失败/边界/无权限吗？测试文件在实现步是否零改动？有无 `skip/only/xit`、删断言、放宽断言？
- [ ] 检查输出干净（无警告噪声）？四项检查是我亲自跑的，不是引用 DeepSeek 的说法？

## 阶段 B：代码质量与安全（五轴）
### 1 正确性
- [ ] 空值/空列表/边界值/分页上限/时区/金额舍入/并发重复提交/幂等
- [ ] 事务边界：多表写入同事务；失败回滚；审计与业务同事务
- [ ] 错误路径：错误码统一、前端有失败反馈、不吞异常
### 2 架构与可读性
- [ ] routes→services→repositories→db 单向依赖；routes 无业务逻辑；repositories 无业务规则
- [ ] 复用已有模块；无重复实现；无过度抽象（YAGNI）；单文件职责清晰、长度合理
- [ ] 命名准确（名字说明做什么）；注释写“为什么”；无死代码/注释掉的代码/调试输出
### 3 安全（对应 OWASP Top 10:2025）
| OWASP 2025 | 本栈检查点 |
|---|---|
| A01 访问控制失效（含 SSRF） | 每个接口：认证中间件？角色？**数据归属**（列表 SQL 带 owner/部门条件；详情/修改/删除/导出/附件同样查归属，不信任前端传的 userId）？出站 URL 请求是否限制域名/内网地址？ |
| A02 安全配置错误 | CORS 不是 `*`；错误响应无堆栈；默认口令；调试开关；CSP/安全头（前端部署）；.env 不入库 |
| A03 供应链失败 | 新增依赖是否必要、是否真实存在（防 AI 编造包名/抢注）、锁文件变化是否仅限本任务；`pnpm audit`；CI 用固定版本 |
| A04 加密失败 | 口令用 argon2/bcrypt/scrypt 等慢哈希；令牌随机且只存摘要；不自造加密；敏感字段脱敏 |
| A05 注入 | SQL 全参数化（含 ORDER BY/LIMIT 的白名单）；无 `v-html`/`innerHTML` 未净化输入；文件名/路径穿越；命令执行 |
| A06 不安全设计 | 限流（登录、验证码、导出）；业务规则在服务端；批量操作上限；不可逆操作有确认 |
| A07 认证失败 | 会话过期/失效/注销后旧令牌不可用；登录失败不泄露账号是否存在；Cookie 属性 + CSRF + Origin 校验（若用 Cookie） |
| A08 软件或数据完整性 | 反序列化/导入文件校验；CI 不执行不可信 PR 脚本；迁移文件不得被改写 |
| A09 日志与告警失败 | 关键操作有审计；日志不含口令/令牌/连接串/身份证等；有 request id |
| A10 异常处理不当 | 所有 await 有错误处理；失败不能“默认放行”（fail-open）；资源释放；超时 |
- [ ] 无硬编码密钥/连接串/测试口令；密钥扫描通过（gitleaks）
- [ ] AI 生成代码特有：有无“幻觉 API”（导入的函数/包/选项真实存在？对照 Context7 文档或类型检查）；有无看似合理但永远为真的校验；有无只在 happy path 上写对
- [ ] 提示注入面：任何把外部文本（用户输入、抓取的文档、第三方响应）拼进给大模型的提示词，或把大模型输出当命令/SQL/HTML 使用的地方 → 必须当不可信数据处理
### 4 性能
- [ ] N+1 查询；缺索引（对照 data-model 的查询条件）；无分页的列表；前端大列表/重复请求
### 5 数据库
- [ ] 迁移是新增文件、不改旧迁移；可回滚或有说明；大表加索引/改列的锁风险；回填脚本幂等；未执行远程迁移（需用户批准）

## 阶段 C：验证的验证
- [ ] 我跑的命令、退出码、关键输出已记入 progress.md；没跑的写“未执行”和原因
- [ ] 前端：无头 Chrome 实际点过 DoD 里的流程，控制台报错数=0，网络请求状态码正常，截图存档
- [ ] 变更说明/接口文档/数据模型文档已同步；CHANGELOG 草稿已记

## 输出格式（写进 progress.md 的审查意见）
```
任务 T<NN> 审查 第<k>轮　结论：通过｜打回｜阻塞
- [P0] apps/api/src/services/x.service.ts:42 场景：…… 影响：…… 最小修改：……
- [P1] ……
- [P2→backlog] ……
未验证项 / 风险：……
```

## LIKE / ILIKE 模糊查询口径（PRJ-02A 误判补充）
- 参数化传值 + `ESCAPE '\'`，并把输入中的 `\`、`%`、`_` 各前缀 `\`（先处理反斜杠），就是正确写法，不是 SQL 注入，不要定为 P0/P1。只有把用户输入字符串拼接进 SQL 才算注入。
- 超出规格的建议（规格没要求的字段、分页等）最多定为 P2 建议，不作为打回理由；规格本身前后矛盾时，在 findings 里指出矛盾，交总管裁决。

## 审核意见不得与规格矛盾（PRJ-02B 补充）
- 规格（含第 10 节总管修正）定下的口径是验收基准。审核员的修复建议不得与规格矛盾，例如规格写明「PATCH 只用控制器级 project.view、service 内按 can_manage 判定」，就不能要求加 @RequirePerm('project.edit')。测试 403 时先查测试数据（权限码是否插入 permission 表、grant 是否生效），不要先改权限口径。
- 本仓库 tsconfig 开启严格类型（含数组下标可能为 undefined）：rows[0]、Map.get、可选字段传给 number 参数前必须判空或给默认值。

## 路由与权限装饰器口径（PRJ-02C 误判补充）
- 本项目 Nest 用 Fastify 适配器（find-my-way 路由树）：静态路径段（如 /projects/options）总是优先于参数段（/projects/:id），与声明顺序无关；判「路由被遮蔽」前先看测试是否已覆盖该接口且通过，通过就不是问题。
- 控制器类级 @RequirePerm(...) 对该类所有方法生效，方法上没有重复写不是权限缺失；全局 AuthGuard 已拦截未登录请求。
- 打回前先对照「检查结果」：所有检查通过、DoD 全部 met 时，只有能指出具体错误行为（给出输入与错误输出）的问题才能定 P0/P1。


## AGENTS.md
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


## apps/web/AGENTS.md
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


## 方案摘要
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
## DoD
- D1 规格第 9 节 DoD 全部满足　〔验证：审阅 + 测试〕
- D2 规格第 7 节用例全部存在并通过　〔验证：组件测试检查〕
- D3 lint/typecheck/test/build 通过　〔验证：pnpm lint && pnpm typecheck && pnpm test && pnpm build〕
## 允许写入范围
apps/web/src/views/projects/ProjectGantt.vue
apps/web/src/views/projects/ProjectGantt.spec.ts
apps/web/src/views/projects/GanttAdjustDialog.vue
apps/web/src/views/projects/GanttAdjustDialog.spec.ts
apps/web/src/views/projects/GanttPredecessorDialog.vue
apps/web/src/views/projects/GanttPredecessorDialog.spec.ts
apps/web/src/views/projects/gantt-mapping.ts
apps/web/src/views/projects/gantt-mapping.spec.ts
apps/web/src/api/projects.ts
apps/web/src/api/cycle-change.ts
apps/web/src/api/tasks.ts
apps/web/src/types/frappe-gantt.d.ts
## 具体要求
严格按 docs/specs/PRJ-06B.md 实现（product 角色按 pure-admin-thin 模板布局编写、总管已审核）。规格对已有代码的描述与上下文实际代码不一致时，以实际代码为准，在其基础上追加，不改已有行为与已有测试用例。Element Plus 已全量注册。测试里 vi.mock 的相对路径以测试文件所在目录为基准。script setup 组件经测试 wrapper.vm 调用 defineExpose 暴露的方法时，暴露对象会被自动解包，组件内部代码不受影响，但测试不要依赖暴露的模板 ref。禁止 window.prompt/window.confirm/window.alert。docs/runs/** 是流水线自己写的记录，不算超范围。只写允许范围内的文件。不要输出思考过程，只输出文件块。 注意：frappe-gantt 1.4.0 的样式必须继续用相对路径 import '../../../node_modules/frappe-gantt/dist/frappe-gantt.css'（包的 exports 没有导出 dist 路径），不要改回 'frappe-gantt/dist/frappe-gantt.css'。渲染甘特图前必须先把 loading 置 false 并 await nextTick，保证容器已渲染。apps/api 的既有失败和 apps/web 的 WorkTypesView 既有失败与本任务无关。
## 检查结果
- lint：通过
```

```
- typecheck：失败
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
- test：通过
```

```
- build：通过
```

```
## diff（docs/api/openapi.yaml、packages/shared/src/api-types.gen.ts 是流水线自动生成物，已从 diff 中排除，不要把它们判为违规）
```diff
diff --git a/apps/web/src/api/cycle-change.ts b/apps/web/src/api/cycle-change.ts
index 0cc72cd..b152c24 100644
--- a/apps/web/src/api/cycle-change.ts
+++ b/apps/web/src/api/cycle-change.ts
@@ -76,3 +76,23 @@ export async function getCycleChangeRequests(
   );
   return (response.items ?? []).map(toRequest);
 }
+
+export function directAdjustCycle(
+  taskId: string,
+  payload: {
+    reason: string;
+    newStartDate: string;
+    newDueDate: string;
+    newPlanDays: number;
+  },
+): Promise<CycleChangeRequest> {
+  return post<CycleChangeApiRow>('/cycle-change/direct-adjust', {
+    body: {
+      taskId: Number(taskId),
+      reason: payload.reason,
+      newStartDate: payload.newStartDate,
+      newDueDate: payload.newDueDate,
+      newPlanDays: payload.newPlanDays,
+    },
+  }).then(toRequest);
+}
diff --git a/apps/web/src/api/projects.ts b/apps/web/src/api/projects.ts
index 3c54ea4..4ef0fca 100644
--- a/apps/web/src/api/projects.ts
+++ b/apps/web/src/api/projects.ts
@@ -1,4 +1,4 @@
-import { get, patch, post, del } from './client';
+import { get, patch, post, del, put } from './client';
 
 export type ProjectStatus = 'active' | 'paused' | 'completed' | 'cancelled';
 
@@ -459,3 +459,54 @@ export function getProjectGantt(
     `/projects/${encodeURIComponent(String(projectId))}/gantt`,
   );
 }
+
+export interface SetPredecessorResult {
+  taskId: number;
+  predecessorTaskId: number | null;
+  predecessorLagDays: number;
+}
+
+interface SetPredecessorApiRow {
+  task_id: number;
+  predecessor_task_id: number | null;
+  predecessor_lag_days: number;
+}
+
+export function setTaskPredecessor(
+  projectId: string,
+  taskId: string,
+  predecessorTaskId: number,
+  lagDays: number,
+): Promise<SetPredecessorResult> {
+  return put<SetPredecessorApiRow>(
+    `/projects/${encodeURIComponent(projectId)}/tasks/${encodeURIComponent(taskId)}/predecessor`,
+    {
+      body: {
+        predecessor_task_id: predecessorTaskId,
+        lag_days: lagDays,
+      },
+    },
+  ).then((row) => ({
+    taskId: row.task_id,
+    predecessorTaskId: row.predecessor_task_id,
+    predecessorLagDays: row.predecessor_lag_days,
+  }));
+}
+
+export function clearTaskPredecessor(
+  projectId: string,
+  taskId: string,
+): Promise<SetPredecessorResult> {
+  return put<SetPredecessorApiRow>(
+    `/projects/${encodeURIComponent(projectId)}/tasks/${encodeURIComponent(taskId)}/predecessor`,
+    {
+      body: {
+        predecessor_task_id: null,
+      },
+    },
+  ).then((row) => ({
+    taskId: row.task_id,
+    predecessorTaskId: row.predecessor_task_id,
+    predecessorLagDays: row.predecessor_lag_days,
+  }));
+}
diff --git a/apps/web/src/api/tasks.ts b/apps/web/src/api/tasks.ts
index 769ca39..a2cec1e 100644
--- a/apps/web/src/api/tasks.ts
+++ b/apps/web/src/api/tasks.ts
@@ -1,4 +1,4 @@
-import { get, post } from './client';
+import { get, patch, post } from './client';
 
 export interface Task {
   id: number;
@@ -280,3 +280,15 @@ export function createTask(input: CreateTaskInput): Promise<Task> {
     },
   }).then(toTask);
 }
+
+export function updateTaskDates(
+  id: string,
+  payload: { startDate: string; dueDate: string },
+): Promise<Task> {
+  return patch<TaskApiRow>(`/tasks/${encodeURIComponent(id)}`, {
+    body: {
+      start_date: payload.startDate,
+      due_date: payload.dueDate,
+    },
+  }).then(toTask);
+}
diff --git a/apps/web/src/types/frappe-gantt.d.ts b/apps/web/src/types/frappe-gantt.d.ts
index 2ca08dc..46b73c3 100644
--- a/apps/web/src/types/frappe-gantt.d.ts
+++ b/apps/web/src/types/frappe-gantt.d.ts
@@ -14,7 +14,11 @@ declare module 'frappe-gantt' {
     readonly?: boolean;
     language?: string;
     on_click?: (task: FrappeGanttTask) => void;
-    on_date_change?: (task: FrappeGanttTask, start: string, end: string) => void;
+    on_date_change?: (
+      task: FrappeGanttTask,
+      start: Date,
+      end: Date,
+    ) => void | Promise<void>;
     custom_popup_html?: (task: FrappeGanttTask) => string;
     popup?: (task: FrappeGanttTask) => string;
   }
diff --git a/apps/web/src/views/projects/GanttAdjustDialog.spec.ts b/apps/web/src/views/projects/GanttAdjustDialog.spec.ts
new file mode 100644
index 0000000..faa74fe
--- /dev/null
+++ b/apps/web/src/views/projects/GanttAdjustDialog.spec.ts
@@ -0,0 +1,136 @@
+import { afterEach, describe, expect, it } from 'vitest';
+import {
+  DOMWrapper,
+  mount,
+  type VueWrapper,
+} from '@vue/test-utils';
+import { nextTick } from 'vue';
+import ElementPlus from 'element-plus';
+import GanttAdjustDialog from './GanttAdjustDialog.vue';
+
+interface MountOverrides {
+  modelValue?: boolean;
+  task?: {
+    id: number;
+    title: string;
+    startDate: string;
+    dueDate: string;
+  } | null;
+  mode?: 'adjust' | 'request';
+  newStartDate?: string;
+  newDueDate?: string;
+}
+
+const mountedWrappers: VueWrapper[] = [];
+
+function mountDialog(overrides: MountOverrides = {}) {
+  const wrapper = mount(GanttAdjustDialog, {
+    attachTo: document.body,
+    props: {
+      modelValue: true,
+      task: {
+        id: 100,
+        title: '实现登录接口',
+        startDate: '2025-01-01',
+        dueDate: '2025-01-15',
+      },
+      mode: 'adjust',
+      newStartDate: '2025-03-05',
+      newDueDate: '2025-03-14',
+      ...overrides,
+    },
+    global: {
+      plugins: [ElementPlus],
+    },
+  });
+  mountedWrappers.push(wrapper);
+  return wrapper;
+}
+
+function bodyButton(text: string): DOMWrapper<HTMLButtonElement> {
+  const button = Array.from(document.body.querySelectorAll('button')).find(
+    (item) => item.textContent?.includes(text),
+  );
+  if (!button) throw new Error(`未找到按钮：${text}`);
+  return new DOMWrapper(button);
+}
+
+function bodyTextarea(): DOMWrapper<HTMLTextAreaElement> {
+  const textarea = document.body.querySelector('textarea');
+  if (!textarea) throw new Error('未找到原因输入框');
+  return new DOMWrapper(textarea);
+}
+
+afterEach(() => {
+  for (const wrapper of mountedWrappers.splice(0)) {
+    wrapper.unmount();
+  }
+  document.body.replaceChildren();
+});
+
+describe('GanttAdjustDialog', () => {
+  it('mode=adjust 时标题为调整周期', async () => {
+    mountDialog({ mode: 'adjust' });
+    await nextTick();
+
+    expect(document.body.textContent).toContain('调整周期');
+  });
+
+  it('mode=request 时标题为申请周期变更', async () => {
+    mountDialog({ mode: 'request' });
+    await nextTick();
+
+    expect(document.body.textContent).toContain('申请周期变更');
+  });
+
+  it('原因少于 20 字时确认按钮禁用并显示还需 N 字', async () => {
+    mountDialog({ mode: 'request' });
+    await nextTick();
+
+    await bodyTextarea().setValue('测试原因');
+    await nextTick();
+
+    const confirmButton = bodyButton('提交申请');
+
+    expect(confirmButton.element.disabled).toBe(true);
+    expect(document.body.textContent).toContain('还需 16 字');
+  });
+
+  it('原因达到 20 字时确认按钮可用', async () => {
+    mountDialog({ mode: 'adjust' });
+    await nextTick();
+
+    await bodyTextarea().setValue(
+      '这是一段足够长的周期变更原因说明文字内容',
+    );
+    await nextTick();
+
+    const confirmButton = bodyButton('确认调整');
+
+    expect(confirmButton.element.disabled).toBe(false);
+    expect(document.body.textContent).not.toContain('还需');
+  });
+
+  it('点击确认触发 confirm 事件', async () => {
+    const wrapper = mountDialog({ mode: 'adjust' });
+    await nextTick();
+
+    const reason = '这是一段足够长的周期变更原因说明文字内容';
+    await bodyTextarea().setValue(reason);
+    await nextTick();
+
+    await bodyButton('确认调整').trigger('click');
+
+    expect(wrapper.emitted('confirm')?.[0]).toEqual([{ reason }]);
+  });
+
+  it('点击取消触发 cancel 事件', async () => {
+    const wrapper = mountDialog({ mode: 'request' });
+    await nextTick();
+
+    await bodyButton('取消').trigger('click');
+
+    expect(wrapper.emitted('cancel')).toBeTruthy();
+    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([false]);
+  });
+});
diff --git a/apps/web/src/views/projects/GanttAdjustDialog.vue b/apps/web/src/views/projects/GanttAdjustDialog.vue
new file mode 100644
index 0000000..225ac57
--- /dev/null
+++ b/apps/web/src/views/projects/GanttAdjustDialog.vue
@@ -0,0 +1,136 @@
+<script setup lang="ts">
+import { computed, ref, watch } from 'vue';
+
+interface AdjustTask {
+  id: number;
+  title: string;
+  startDate: string;
+  dueDate: string;
+}
+
+type GanttAdjustDialogEmits = {
+  (e: 'update:modelValue', value: boolean): void;
+  (e: 'confirm', payload: { reason: string }): void;
+  (e: 'cancel'): void;
+};
+
+const props = withDefaults(
+  defineProps<{
+    modelValue: boolean;
+    task: AdjustTask | null;
+    mode: 'adjust' | 'request';
+    newStartDate: string;
+    newDueDate: string;
+    submitting?: boolean;
+  }>(),
+  {
+    modelValue: false,
+    task: null,
+    mode: 'request',
+    newStartDate: '',
+    newDueDate: '',
+    submitting: false,
+  },
+);
+
+const emit = defineEmits<GanttAdjustDialogEmits>();
+
+const reason = ref('');
+const error = ref('');
+
+const reasonRemaining = computed(() =>
+  Math.max(0, 20 - reason.value.trim().length),
+);
+
+watch(
+  () => props.modelValue,
+  (visible) => {
+    if (visible) {
+      reason.value = '';
+      error.value = '';
+    }
+  },
+);
+
+function handleClose(): void {
+  error.value = '';
+  emit('update:modelValue', false);
+  emit('cancel');
+}
+
+function handleConfirm(): void {
+  if (props.submitting || reasonRemaining.value > 0) return;
+  emit('confirm', { reason: reason.value.trim() });
+}
+</script>
+
+<template>
+  <el-dialog
+    :model-value="modelValue"
+    :title="mode === 'adjust' ? '调整周期' : '申请周期变更'"
+    width="480px"
+    append-to-body
+    @update:model-value="handleClose"
+  >
+    <div class="gantt-adjust-info">
+      <p><strong>任务：</strong>{{ task?.title }}</p>
+      <p><strong>原周期：</strong>{{ task?.startDate }} ~ {{ task?.dueDate }}</p>
+      <p><strong>新周期：</strong>{{ newStartDate }} ~ {{ newDueDate }}</p>
+    </div>
+    <el-form label-position="top">
+      <el-form-item label="原因">
+        <el-input
+          v-model="reason"
+          type="textarea"
+          :rows="3"
+          maxlength="2000"
+          placeholder="请填写调整原因（至少 20 字）"
+        />
+      </el-form-item>
+    </el-form>
+    <p v-if="reasonRemaining > 0" class="gantt-dialog-hint">
+      还需 {{ reasonRemaining }} 字
+    </p>
+    <p v-if="error" class="gantt-dialog-error" role="alert">{{ error }}</p>
+    <template #footer>
+      <el-button size="small" @click="handleClose">取消</el-button>
+      <el-button
+        size="small"
+        type="primary"
+        :loading="submitting"
+        :disabled="reasonRemaining > 0 || submitting"
+        @click="handleConfirm"
+      >
+        {{ mode === 'adjust' ? '确认调整' : '提交申请' }}
+      </el-button>
+    </template>
+  </el-dialog>
+</template>
+
+<style scoped>
+.gantt-adjust-info {
+  display: flex;
+  flex-direction: column;
+  gap: var(--space-2);
+  margin-bottom: var(--space-4);
+}
+
+.gantt-adjust-info p {
+  margin: 0;
+  font-size: var(--text-sm);
+  color: var(--fg);
+  overflow-wrap: anywhere;
+}
+
+.gantt-dialog-hint {
+  margin: var(--space-2) 0 0;
+  font-size: var(--text-xs);
+  color: var(--muted);
+}
+
+.gantt-dialog-error {
+  margin: var(--space-2) 0 0;
+  font-size: var(--text-sm);
+  color: var(--state-danger);
+}
+</style>
diff --git a/apps/web/src/views/projects/GanttPredecessorDialog.spec.ts b/apps/web/src/views/projects/GanttPredecessorDialog.spec.ts
new file mode 100644
index 0000000..9da5d4a
--- /dev/null
+++ b/apps/web/src/views/projects/GanttPredecessorDialog.spec.ts
@@ -0,0 +1,186 @@
+import { afterEach, describe, expect, it } from 'vitest';
+import {
+  DOMWrapper,
+  mount,
+  type VueWrapper,
+} from '@vue/test-utils';
+import { nextTick } from 'vue';
+import ElementPlus from 'element-plus';
+import GanttPredecessorDialog from './GanttPredecessorDialog.vue';
+import type { ProjectGanttTask } from '../../api/projects';
+
+interface MountOverrides {
+  modelValue?: boolean;
+  task?: ProjectGanttTask | null;
+  tasks?: ProjectGanttTask[];
+}
+
+interface PredecessorDialogExposed {
+  availableTaskIds: number[];
+  setPredecessorTaskId: (id: number | null) => void;
+}
+
+const mountedWrappers: VueWrapper[] = [];
+
+function makeTask(overrides: Partial<ProjectGanttTask> = {}): ProjectGanttTask {
+  return {
+    id: 100,
+    task_no: 'T-001',
+    title: '任务A',
+    owner_id: 10,
+    owner_name: '张三',
+    status: 'active',
+    progress: 0,
+    start_date: '2025-01-01',
+    due_date: '2025-01-15',
+    predecessor_task_id: null,
+    predecessor_lag_days: 0,
+    ...overrides,
+  };
+}
+
+function mountDialog(overrides: MountOverrides = {}) {
+  const currentTask =
+    overrides.task === undefined
+      ? makeTask({
+          id: 1,
+          task_no: 'T-001',
+          predecessor_task_id: null,
+        })
+      : overrides.task;
+  const tasks =
+    overrides.tasks ??
+    [
+      currentTask,
+      makeTask({
+        id: 2,
+        task_no: 'T-002',
+        title: '任务B',
+        status: 'active',
+      }),
+      makeTask({
+        id: 3,
+        task_no: 'T-003',
+        title: '任务C',
+        status: 'cancelled',
+      }),
+    ].filter((item): item is ProjectGanttTask => item !== null);
+
+  const wrapper = mount(GanttPredecessorDialog, {
+    attachTo: document.body,
+    props: {
+      modelValue: true,
+      projectId: '1',
+      task: currentTask,
+      tasks,
+      ...overrides,
+    },
+    global: {
+      plugins: [ElementPlus],
+    },
+  });
+  mountedWrappers.push(wrapper);
+  return wrapper;
+}
+
+function bodyButton(text: string): DOMWrapper<HTMLButtonElement> {
+  const button = Array.from(document.body.querySelectorAll('button')).find(
+    (item) => item.textContent?.includes(text),
+  );
+  if (!button) throw new Error(`未找到按钮：${text}`);
+  return new DOMWrapper(button);
+}
+
+function getExposed(wrapper: VueWrapper): PredecessorDialogExposed {
+  return wrapper.vm as unknown as PredecessorDialogExposed;
+}
+
+afterEach(() => {
+  for (const wrapper of mountedWrappers.splice(0)) {
+    wrapper.unmount();
+  }
+  document.body.replaceChildren();
+});
+
+describe('GanttPredecessorDialog', () => {
+  it('前置任务列表不含自身', () => {
+    const wrapper = mountDialog();
+
+    expect(getExposed(wrapper).availableTaskIds).toEqual([2]);
+  });
+
+  it('前置任务列表不含已取消任务', () => {
+    const wrapper = mountDialog({
+      tasks: [
+        makeTask({ id: 1, status: 'active' }),
+        makeTask({ id: 2, status: 'cancelled' }),
+        makeTask({ id: 3, status: 'active' }),
+      ],
+    });
+
+    expect(getExposed(wrapper).availableTaskIds).toEqual([3]);
+  });
+
+  it('未选前置任务时保存按钮禁用', async () => {
+    mountDialog({
+      task: makeTask({
+        id: 1,
+        predecessor_task_id: null,
+      }),
+    });
+    await nextTick();
+
+    expect(bodyButton('保存').element.disabled).toBe(true);
+  });
+
+  it('选择前置任务后保存按钮可用', async () => {
+    const wrapper = mountDialog();
+    await nextTick();
+
+    getExposed(wrapper).setPredecessorTaskId(2);
+    await nextTick();
+
+    expect(bodyButton('保存').element.disabled).toBe(false);
+  });
+
+  it('点击保存触发 saved 事件', async () => {
+    const wrapper = mountDialog();
+    await nextTick();
+
+    getExposed(wrapper).setPredecessorTaskId(2);
+    await nextTick();
+
+    await bodyButton('保存').trigger('click');
+
+    expect(wrapper.emitted('saved')?.[0]).toEqual([
+      { predecessorTaskId: 2, lagDays: 0 },
+    ]);
+  });
+
+  it('已有前置时显示清除按钮', async () => {
+    mountDialog({
+      task: makeTask({
+        id: 1,
+        predecessor_task_id: 2,
+        predecessor_lag_days: 2,
+      }),
+    });
+    await nextTick();
+
+    expect(bodyButton('清除前置')).toBeTruthy();
+  });
+
+  it('点击清除触发 cleared 事件', async () => {
+    const wrapper = mountDialog({
+      task: makeTask({
+        id: 1,
+        predecessor_task_id: 2,
+      }),
+    });
+    await nextTick();
+
+    await bodyButton('清除前置').trigger('click');
+
+    expect(wrapper.emitted('cleared')).toBeTruthy();
+  });
+});
diff --git a/apps/web/src/views/projects/GanttPredecessorDialog.vue b/apps/web/src/views/projects/GanttPredecessorDialog.vue
new file mode 100644
index 0000000..bf993b8
--- /dev/null
+++ b/apps/web/src/views/projects/GanttPredecessorDialog.vue
@@ -0,0 +1,163 @@
+<script setup lang="ts">
+import { computed, ref, watch } from 'vue';
+import type { ProjectGanttTask } from '../../api/projects';
+
+type GanttPredecessorDialogEmits = {
+  (e: 'update:modelValue', value: boolean): void;
+  (
+    e: 'saved',
+    payload: { predecessorTaskId: number; lagDays: number },
+  ): void;
+  (e: 'cleared'): void;
+};
+
+const props = withDefaults(
+  defineProps<{
+    modelValue: boolean;
+    projectId: string | number;
+    task: ProjectGanttTask | null;
+    tasks: ProjectGanttTask[];
+    submitting?: boolean;
+  }>(),
+  {
+    modelValue: false,
+    task: null,
+    tasks: () => [],
+    submitting: false,
+  },
+);
+
+const emit = defineEmits<GanttPredecessorDialogEmits>();
+
+const predecessorTaskId = ref<number | null>(null);
+const lagDays = ref(0);
+const error = ref('');
+
+const availableTasks = computed(() =>
+  props.tasks.filter(
+    (item) => item.id !== props.task?.id && item.status !== 'cancelled',
+  ),
+);
+
+const availableTaskIds = computed(() =>
+  availableTasks.value.map((item) => item.id),
+);
+
+function initFromTask(): void {
+  error.value = '';
+  const current = props.task;
+  if (!current) {
+    predecessorTaskId.value = null;
+    lagDays.value = 0;
+    return;
+  }
+
+  predecessorTaskId.value = current.predecessor_task_id;
+  lagDays.value = Math.min(
+    5,
+    Math.max(0, current.predecessor_lag_days),
+  );
+}
+
+watch(
+  () => props.modelValue,
+  (visible) => {
+    if (visible) initFromTask();
+  },
+);
+
+function handleClose(): void {
+  error.value = '';
+  emit('update:modelValue', false);
+}
+
+function handleSave(): void {
+  if (props.submitting || predecessorTaskId.value === null) return;
+  emit('saved', {
+    predecessorTaskId: predecessorTaskId.value,
+    lagDays: lagDays.value,
+  });
+}
+
+function handleClear(): void {
+  if (props.submitting) return;
+  emit('cleared');
+}
+
+function setPredecessorTaskId(id: number | null): void {
+  predecessorTaskId.value = id;
+}
+
+defineExpose({
+  availableTaskIds,
+  setPredecessorTaskId,
+});
+</script>
+
+<template>
+  <el-dialog
+    :model-value="modelValue"
+    title="设置前置任务"
+    width="480px"
+    append-to-body
+    @update:model-value="handleClose"
+  >
+    <el-form label-position="top">
+      <el-form-item label="前置任务">
+        <el-select
+          v-model="predecessorTaskId"
+          placeholder="选择前置任务（可选）"
+          clearable
+          :teleported="false"
+          style="width: 100%"
+        >
+          <el-option
+            v-for="option in availableTasks"
+            :key="option.id"
+            :label="`${option.task_no} · ${option.title}`"
+            :value="option.id"
+          />
+        </el-select>
+      </el-form-item>
+      <el-form-item v-if="predecessorTaskId" label="延期天数（0-5）">
+        <el-input-number
+          v-model="lagDays"
+          :min="0"
+          :max="5"
+          :step="1"
+          step-strictly
+        />
+      </el-form-item>
+    </el-form>
+    <p v-if="error" class="gantt-dialog-error" role="alert">{{ error }}</p>
+    <template #footer>
+      <el-button
+        v-if="task?.predecessor_task_id"
+        size="small"
+        type="danger"
+        :disabled="submitting"
+        @click="handleClear"
+      >
+        清除前置
+      </el-button>
+      <el-button size="small" @click="handleClose">取消</el-button>
+      <el-button
+        size="small"
+        type="primary"
+        :loading="submitting"
+        :disabled="!predecessorTaskId || submitting"
+        @click="handleSave"
+      >
+        保存
+      </el-button>
+    </template>
+  </el-dialog>
+</template>
+
+<style scoped>
+.gantt-dialog-error {
+  margin: var(--space-2) 0 0;
+  font-size: var(--text-sm);
+  color: var(--state-danger);
+}
+</style>
diff --git a/apps/web/src/views/projects/ProjectGantt.spec.ts b/apps/web/src/views/projects/ProjectGantt.spec.ts
index 0e1e4f0..02740f3 100644
--- a/apps/web/src/views/projects/ProjectGantt.spec.ts
+++ b/apps/web/src/views/projects/ProjectGantt.spec.ts
@@ -1,34 +1,100 @@
 import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
-import { flushPromises, mount } from '@vue/test-utils';
+import {
+  DOMWrapper,
+  flushPromises,
+  mount,
+} from '@vue/test-utils';
 import { nextTick } from 'vue';
 import ElementPlus from 'element-plus';
 import Gantt from 'frappe-gantt';
 import type { FrappeGanttOptions, FrappeGanttTask } from 'frappe-gantt';
 import ProjectGantt from './ProjectGantt.vue';
-import { getProjectGantt } from '../../api/projects';
+import {
+  clearTaskPredecessor,
+  getProjectGantt,
+  setTaskPredecessor,
+} from '../../api/projects';
 import type { ProjectGanttTask as ApiGanttTask } from '../../api/projects';
 import { ApiError } from '../../api/client';
+import { getTaskDetail, updateTaskDates } from '../../api/tasks';
+import type { Task } from '../../api/tasks';
+import {
+  createCycleChangeRequest,
+  directAdjustCycle,
+} from '../../api/cycle-change';
 
 const routerMocks = vi.hoisted(() => ({
   push: vi.fn(),
 }));
 
+const messageMocks = vi.hoisted(() => ({
+  success: vi.fn(),
+  error: vi.fn(),
+}));
+
+const permissionMocks = vi.hoisted(() => ({
+  hasPermission: vi.fn(),
+}));
+
+const ganttCtorMock = vi.hoisted(() => vi.fn());
+
 vi.mock('vue-router', () => ({
   useRouter: () => ({ push: routerMocks.push }),
 }));
 
 vi.mock('frappe-gantt', () => {
   return {
-    default: vi.fn().mockImplementation(() => ({
-      change_view_mode: vi.fn(),
-    })),
+    default: ganttCtorMock,
   };
 });
 
 vi.mock('../../../node_modules/frappe-gantt/dist/frappe-gantt.css', () => ({}));
 
-vi.mock('../../api/projects', () => ({
-  getProjectGantt: vi.fn(),
+vi.mock('element-plus', async () => {
+  const actual = await vi.importActual<typeof import('element-plus')>(
+    'element-plus',
+  );
+  return { ...actual, ElMessage: messageMocks };
+});
+
+vi.mock('../../api/projects', async () => {
+  const actual = await vi.importActual<typeof import('../../api/projects')>(
+    '../../api/projects',
+  );
+  return {
+    ...actual,
+    getProjectGantt: vi.fn(),
+    setTaskPredecessor: vi.fn(),
+    clearTaskPredecessor: vi.fn(),
+  };
+});
+
+vi.mock('../../api/tasks', async () => {
+  const actual = await vi.importActual<typeof import('../../api/tasks')>(
+    '../../api/tasks',
+  );
+  return {
+    ...actual,
+    getTaskDetail: vi.fn(),
+    updateTaskDates: vi.fn(),
+  };
+});
+
+vi.mock('../../api/cycle-change', async () => {
+  const actual = await vi.importActual<typeof import('../../api/cycle-change')>(
+    '../../api/cycle-change',
+  );
+  return {
+    ...actual,
+    createCycleChangeRequest: vi.fn(),
+    directAdjustCycle: vi.fn(),
+  };
+});
+
+vi.mock('../../composables/usePermission', () => ({
+  usePermission: () => ({
+    hasPermission: permissionMocks.hasPermission,
+  }),
 }));
 
 type MockFn = ReturnType<typeof vi.fn>;
@@ -39,6 +105,28 @@ interface GanttInstanceMock {
 
 const mockedGantt = vi.mocked(Gantt);
 const mockedGetProjectGantt = vi.mocked(getProjectGantt);
+const mockedUpdateTaskDates = vi.mocked(updateTaskDates);
+const mockedGetTaskDetail = vi.mocked(getTaskDetail);
+const mockedCreateCycleChangeRequest = vi.mocked(createCycleChangeRequest);
+const mockedDirectAdjustCycle = vi.mocked(directAdjustCycle);
+const mockedSetTaskPredecessor = vi.mocked(setTaskPredecessor);
+const mockedClearTaskPredecessor = vi.mocked(clearTaskPredecessor);
+
+function makeTask(): Task {
+  return {
+    id: 100,
+    taskNo: 'T-001',
+    title: '任务A',
+    status: 'draft',
+    priority: 'P1',
+    dueDate: '2025-03-14',
+    progress: 0,
+    category: '开发',
+    planDays: 5,
+    ownerName: '张三',
+    periodMonth: '2025-03',
+  };
+}
 
 function makeApiGanttTask(
   overrides: Partial<ApiGanttTask> = {},
@@ -72,16 +160,38 @@ function makeResponse(tasks: ApiGanttTask[]) {
   };
 }
 
+function makeFrappeTask(
+  overrides: Partial<FrappeGanttTask> = {},
+): FrappeGanttTask {
+  return {
+    id: '100',
+    name: '实现登录接口（张三）',
+    start: '2025-01-01',
+    end: '2025-01-15',
+    progress: 50,
+    dependencies: '',
+    custom_class: 'gantt-normal',
+    ...overrides,
+  };
+}
+
 const mountedWrappers: ReturnType<typeof mount>[] = [];
 
-function mountGantt() {
+function mountGantt(
+  overrides: {
+    canManage?: boolean;
+    status?: string;
+    today?: string;
+  } = {},
+) {
   const wrapper = mount(ProjectGantt, {
     attachTo: document.body,
     props: {
       projectId: '1',
-      canManage: true,
-      status: 'active',
+      canManage: false,
+      status: 'paused',
       today: '2025-01-10',
+      ...overrides,
     },
     global: {
       plugins: [ElementPlus],
@@ -91,9 +201,51 @@ function mountGantt() {
   return wrapper;
 }
 
+function latestGanttArgs(): [
+  HTMLElement | string,
+  FrappeGanttTask[],
+  FrappeGanttOptions,
+] {
+  const calls = mockedGantt.mock.calls;
+  const args = calls[calls.length - 1];
+  if (!args) throw new Error('Gantt 未被调用');
+  return args as [HTMLElement | string, FrappeGanttTask[], FrappeGanttOptions];
+}
+
+function latestGanttOptions(): FrappeGanttOptions {
+  return latestGanttArgs()[2];
+}
+
+function latestOnDateChange() {
+  const options = latestGanttOptions();
+  if (!options.on_date_change) throw new Error('未注册 on_date_change');
+  return options.on_date_change;
+}
+
+function bodyButtonByText(text: string): DOMWrapper<HTMLButtonElement> {
+  const button = Array.from(document.body.querySelectorAll('button')).find(
+    (item) => item.textContent?.includes(text),
+  );
+  if (!button) throw new Error(`未找到按钮：${text}`);
+  return new DOMWrapper(button);
+}
+
 beforeEach(() => {
   vi.clearAllMocks();
+  ganttCtorMock.mockImplementation(() => ({
+    change_view_mode: vi.fn(),
+  }));
   mockedGetProjectGantt.mockReset();
+  mockedUpdateTaskDates.mockReset();
+  mockedGetTaskDetail.mockReset();
+  mockedCreateCycleChangeRequest.mockReset();
+  mockedDirectAdjustCycle.mockReset();
+  mockedSetTaskPredecessor.mockReset();
+  mockedClearTaskPredecessor.mockReset();
+  permissionMocks.hasPermission.mockReset();
+  messageMocks.success.mockReset();
+  messageMocks.error.mockReset();
+  routerMocks.push.mockReset();
 });
 
 afterEach(() => {
@@ -256,3 +408,341 @@ describe('ProjectGantt', () => {
     expect(popupHtml).not.toContain('<script>');
   });
 });
+
+describe('ProjectGantt 拖拽', () => {
+  it('draft 任务拖动直接 PATCH 日期', async () => {
+    mockedGetProjectGantt.mockResolvedValue(
+      makeResponse([
+        makeApiGanttTask({
+          status: 'draft',
+          start_date: '2025-03-01',
+          due_date: '2025-03-10',
+        }),
+      ]),
+    );
+    mockedUpdateTaskDates.mockResolvedValue(makeTask());
+
+    mountGantt({ canManage: true, status: 'active' });
+    await flushPromises();
+    await nextTick();
+
+    const onDateChange = latestOnDateChange();
+    await onDateChange(
+      makeFrappeTask({
+        id: '100',
+        start: '2025-03-01',
+        end: '2025-03-10',
+      }),
+      new Date('2025-03-05T00:00:00+08:00'),
+      new Date('2025-03-15T00:00:00+08:00'),
+    );
+    await flushPromises();
+
+    expect(mockedUpdateTaskDates).toHaveBeenCalledWith('100', {
+      startDate: '2025-03-05',
+      dueDate: '2025-03-14',
+    });
+    expect(messageMocks.success).toHaveBeenCalledWith('周期已更新');
+    expect(mockedGetProjectGantt).toHaveBeenCalledTimes(2);
+  });
+
+  it('active 任务拖动且有 cycle.adjust 权限弹调整弹窗', async () => {
+    permissionMocks.hasPermission.mockReturnValue(true);
+    mockedGetProjectGantt.mockResolvedValue(
+      makeResponse([
+        makeApiGanttTask({
+          status: 'active',
+          start_date: '2025-03-01',
+          due_date: '2025-03-10',
+        }),
+      ]),
+    );
+
+    mountGantt({ canManage: true, status: 'active' });
+    await flushPromises();
+    await nextTick();
+
+    const onDateChange = latestOnDateChange();
+    await onDateChange(
+      makeFrappeTask({
+        id: '100',
+        start: '2025-03-01',
+        end: '2025-03-10',
+      }),
+      new Date('2025-03-05T00:00:00+08:00'),
+      new Date('2025-03-15T00:00:00+08:00'),
+    );
+    await nextTick();
+
+    expect(document.body.textContent).toContain('调整周期');
+    expect(document.body.textContent).not.toContain('申请周期变更');
+    expect(mockedDirectAdjustCycle).not.toHaveBeenCalled();
+    expect(mockedCreateCycleChangeRequest).not.toHaveBeenCalled();
+  });
+
+  it('active 任务拖动且无 cycle.adjust 权限弹申请弹窗', async () => {
+    permissionMocks.hasPermission.mockReturnValue(false);
+    mockedGetProjectGantt.mockResolvedValue(
+      makeResponse([
+        makeApiGanttTask({
+          status: 'active',
+          start_date: '2025-03-01',
+          due_date: '2025-03-10',
+        }),
+      ]),
+    );
+
+    mountGantt({ canManage: true, status: 'active' });
+    await flushPromises();
+    await nextTick();
+
+    const onDateChange = latestOnDateChange();
+    await onDateChange(
+      makeFrappeTask({
+        id: '100',
+        start: '2025-03-01',
+        end: '2025-03-10',
+      }),
+      new Date('2025-03-05T00:00:00+08:00'),
+      new Date('2025-03-15T00:00:00+08:00'),
+    );
+    await nextTick();
+
+    expect(document.body.textContent).toContain('申请周期变更');
+    expect(document.body.textContent).not.toContain('调整周期');
+    expect(mockedDirectAdjustCycle).not.toHaveBeenCalled();
+    expect(mockedCreateCycleChangeRequest).not.toHaveBeenCalled();
+  });
+
+  it('取消弹窗回滚（重新拉取被调用）', async () => {
+    permissionMocks.hasPermission.mockReturnValue(false);
+    mockedGetProjectGantt.mockResolvedValue(
+      makeResponse([
+        makeApiGanttTask({
+          status: 'active',
+          start_date: '2025-03-01',
+          due_date: '2025-03-10',
+        }),
+      ]),
+    );
+
+    mountGantt({ canManage: true, status: 'active' });
+    await flushPromises();
+    await nextTick();
+
+    const onDateChange = latestOnDateChange();
+    await onDateChange(
+      makeFrappeTask({
+        id: '100',
+        start: '2025-03-01',
+        end: '2025-03-10',
+      }),
+      new Date('2025-03-05T00:00:00+08:00'),
+      new Date('2025-03-15T00:00:00+08:00'),
+    );
+    await nextTick();
+
+    const cancelButton = bodyButtonByText('取消');
+    await cancelButton.trigger('click');
+    await flushPromises();
+
+    expect(mockedGetProjectGantt).toHaveBeenCalledTimes(2);
+    expect(mockedUpdateTaskDates).not.toHaveBeenCalled();
+    expect(mockedDirectAdjustCycle).not.toHaveBeenCalled();
+    expect(mockedCreateCycleChangeRequest).not.toHaveBeenCalled();
+  });
+
+  it('请求失败回滚', async () => {
+    mockedUpdateTaskDates.mockRejectedValue(
+      new ApiError({
+        code: 'RULE_TASK_STATE_INVALID',
+        message: '任务生效后开发周期字段已锁定，请通过周期变更调整',
+        status: 422,
+      }),
+    );
+    mockedGetProjectGantt.mockResolvedValue(
+      makeResponse([
+        makeApiGanttTask({
+          status: 'draft',
+          start_date: '2025-03-01',
+          due_date: '2025-03-10',
+        }),
+      ]),
+    );
+
+    mountGantt({ canManage: true, status: 'active' });
+    await flushPromises();
+    await nextTick();
+
+    const onDateChange = latestOnDateChange();
+    await onDateChange(
+      makeFrappeTask({
+        id: '100',
+        start: '2025-03-01',
+        end: '2025-03-10',
+      }),
+      new Date('2025-03-05T00:00:00+08:00'),
+      new Date('2025-03-15T00:00:00+08:00'),
+    );
+    await flushPromises();
+
+    expect(messageMocks.error).toHaveBeenCalledWith(
+      '任务生效后开发周期字段已锁定，请通过周期变更调整',
+    );
+    expect(mockedGetProjectGantt).toHaveBeenCalledTimes(2);
+  });
+
+  it('无权限时 readonly true', async () => {
+    mockedGetProjectGantt.mockResolvedValue(
+      makeResponse([makeApiGanttTask()]),
+    );
+
+    mountGantt({ canManage: false, status: 'active' });
+    await flushPromises();
+    await nextTick();
+
+    expect(latestGanttOptions().readonly).toBe(true);
+  });
+
+  it('已验收任务拖动回滚不发请求', async () => {
+    mockedGetProjectGantt.mockResolvedValue(
+      makeResponse([
+        makeApiGanttTask({
+          status: 'accepted',
+          progress: 80,
+          start_date: '2025-03-01',
+          due_date: '2025-03-10',
+        }),
+      ]),
+    );
+
+    mountGantt({ canManage: true, status: 'active' });
+    await flushPromises();
+    await nextTick();
+
+    const [, tasks] = latestGanttArgs();
+    expect(tasks[0]?.custom_class).toContain('gantt-locked');
+
+    const onDateChange = latestOnDateChange();
+    await onDateChange(
+      makeFrappeTask({
+        id: '100',
+        start: '2025-03-01',
+        end: '2025-03-10',
+        custom_class: 'gantt-done gantt-locked',
+      }),
+      new Date('2025-03-05T00:00:00+08:00'),
+      new Date('2025-03-15T00:00:00+08:00'),
+    );
+    await flushPromises();
+
+    expect(mockedGetProjectGantt).toHaveBeenCalledTimes(2);
+    expect(mockedUpdateTaskDates).not.toHaveBeenCalled();
+    expect(mockedDirectAdjustCycle).not.toHaveBeenCalled();
+    expect(mockedCreateCycleChangeRequest).not.toHaveBeenCalled();
+  });
+
+  it('同一任务处理中忽略新拖拽', async () => {
+    mockedGetProjectGantt.mockResolvedValue(
+      makeResponse([
+        makeApiGanttTask({
+          status: 'draft',
+          start_date: '2025-03-01',
+          due_date: '2025-03-10',
+        }),
+      ]),
+    );
+
+    let resolveUpdate!: (value: Task) => void;
+    mockedUpdateTaskDates.mockImplementation(
+      () =>
+        new Promise<Task>((resolve) => {
+          resolveUpdate = resolve;
+        }),
+    );
+
+    mountGantt({ canManage: true, status: 'active' });
+    await flushPromises();
+    await nextTick();
+
+    const onDateChange = latestOnDateChange();
+    const firstRun = onDateChange(
+      makeFrappeTask({
+        id: '100',
+        start: '2025-03-01',
+        end: '2025-03-10',
+      }),
+      new Date('2025-03-05T00:00:00+08:00'),
+      new Date('2025-03-15T00:00:00+08:00'),
+    );
+    await flushPromises();
+    expect(mockedUpdateTaskDates).toHaveBeenCalledTimes(1);
+
+    await onDateChange(
+      makeFrappeTask({
+        id: '100',
+        start: '2025-03-01',
+        end: '2025-03-10',
+      }),
+      new Date('2025-03-06T00:00:00+08:00'),
+      new Date('2025-03-16T00:00:00+08:00'),
+    );
+    await flushPromises();
+    expect(mockedUpdateTaskDates).toHaveBeenCalledTimes(1);
+
+    resolveUpdate(makeTask());
+    await firstRun;
+    await flushPromises();
+  });
+});
+
+describe('ProjectGantt 前置设置', () => {
+  it('canManage 且 active 时显示设置前置按钮', async () => {
+    mockedGetProjectGantt.mockResolvedValue(
+      makeResponse([
+        makeApiGanttTask({
+          predecessor_task_id: null,
+        }),
+      ]),
+    );
+
+    mountGantt({ canManage: true, status: 'active' });
+    await flushPromises();
+    await nextTick();
+
+    const buttons = Array.from(document.body.querySelectorAll('button')).filter(
+      (button) => button.textContent?.includes('设置前置'),
+    );
+    expect(buttons).toHaveLength(1);
+  });
+
+  it('canManage=false 时不显示设置前置按钮', async () => {
+    mockedGetProjectGantt.mockResolvedValue(
+      makeResponse([makeApiGanttTask()]),
+    );
+
+    mountGantt({ canManage: false, status: 'active' });
+    await flushPromises();
+    await nextTick();
+
+    const buttons = Array.from(document.body.querySelectorAll('button')).filter(
+      (button) => button.textContent?.includes('设置前置'),
+    );
+    expect(buttons).toHaveLength(0);
+  });
+
+  it('项目非 active 时不显示设置前置按钮', async () => {
+    mockedGetProjectGantt.mockResolvedValue(
+      makeResponse([makeApiGanttTask()]),
+    );
+
+    mountGantt({ canManage: true, status: 'paused' });
+    await flushPromises();
+    await nextTick();
+
+    const buttons = Array.from(document.body.querySelectorAll('button')).filter(
+      (button) => button.textContent?.includes('设置前置'),
+    );
+    expect(buttons).toHaveLength(0);
+  });
+});
diff --git a/apps/web/src/views/projects/ProjectGantt.vue b/apps/web/src/views/projects/ProjectGantt.vue
index 7a09a1f..b4125b7 100644
--- a/apps/web/src/views/projects/ProjectGantt.vue
+++ b/apps/web/src/views/projects/ProjectGantt.vue
@@ -1,35 +1,101 @@
 <script setup lang="ts">
-import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
+import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
 import { useRouter } from 'vue-router';
+import { ElMessage } from 'element-plus';
 import Gantt from 'frappe-gantt';
+import type { FrappeGanttTask } from 'frappe-gantt';
 import '../../../node_modules/frappe-gantt/dist/frappe-gantt.css';
 import { ApiError } from '../../api/client';
-import { getProjectGantt, type ProjectGanttTask } from '../../api/projects';
 import {
+  clearTaskPredecessor,
+  getProjectGantt,
+  setTaskPredecessor,
+  type ProjectGanttTask,
+} from '../../api/projects';
+import { getTaskDetail, updateTaskDates } from '../../api/tasks';
+import {
+  createCycleChangeRequest,
+  directAdjustCycle,
+} from '../../api/cycle-change';
+import { usePermission } from '../../composables/usePermission';
+import {
+  canDirectPatchDates,
   escapeHtml,
+  formatGanttDate,
+  ganttEndToDueDate,
+  isGanttTaskLocked,
   toGanttTasks,
   type GanttTask,
   type UnscheduledTask,
 } from './gantt-mapping';
+import GanttAdjustDialog from './GanttAdjustDialog.vue';
+import GanttPredecessorDialog from './GanttPredecessorDialog.vue';
+
+type ElTagType = 'primary' | 'success' | 'warning' | 'info' | 'danger';
+
+interface AdjustTask {
+  id: number;
+  title: string;
+  startDate: string;
+  dueDate: string;
+}
 
 const props = defineProps<{
   projectId: string | number;
-  canManage: boolean; // 本任务只读，先接收不使用（PRJ-06B 拖拽用）
-  status: string; // 本任务只读，先接收不使用（PRJ-06B 拖拽用）
-  today: string; // 由父组件注入本地日期 YYYY-MM-DD，避免组件内直接 new Date()
+  canManage: boolean;
+  status: string;
+  today: string;
 }>();
 
+const PROJECT_STATUS_META: Record<string, { label: string; type: ElTagType }> = {
+  active: { label: '进行中', type: 'success' },
+  paused: { label: '已暂停', type: 'warning' },
+  completed: { label: '已完成', type: 'primary' },
+  cancelled: { label: '已取消', type: 'danger' },
+};
+
 const router = useRouter();
+const { hasPermission } = usePermission();
 
 const loading = ref(true);
 const error = ref('');
+const project = ref<{
+  id: number;
+  code: string;
+  name: string;
+  status: string;
+} | null>(null);
+const rawTasks = ref<ProjectGanttTask[]>([]);
 const ganttTasks = ref<GanttTask[]>([]);
 const unscheduled = ref<UnscheduledTask[]>([]);
 const viewMode = ref<'Day' | 'Week' | 'Month'>('Day');
 const ganttEl = ref<HTMLElement | null>(null);
 let ganttInstance: Gantt | null = null;
-// 保存后端原始任务列表，用于 popup 中查 predecessor_lag_days。
-const rawTasks = ref<ProjectGanttTask[]>([]);
+
+const processingTaskIds = new Set<string>();
+
+const adjustDialogVisible = ref(false);
+const adjustMode = ref<'adjust' | 'request'>('request');
+const adjustTask = ref<AdjustTask | null>(null);
+const adjustNewStartDate = ref('');
+const adjustNewDueDate = ref('');
+const adjustSubmitting = ref(false);
+
+const predecessorDialogVisible = ref(false);
+const predecessorTask = ref<ProjectGanttTask | null>(null);
+const predecessorSubmitting = ref(false);
+
+const canDrag = computed(() => props.canManage && props.status === 'active');
+const ganttReadonly = computed(() => !canDrag.value);
+const canManagePredecessor = computed(
+  () => props.canManage && props.status === 'active',
+);
+const statusLabel = computed(
+  () => PROJECT_STATUS_META[props.status]?.label ?? props.status,
+);
+const statusTagType = computed<ElTagType>(
+  () => PROJECT_STATUS_META[props.status]?.type ?? 'info',
+);
 
 function todayString(): string {
   return props.today;
@@ -53,11 +119,13 @@ function renderGantt(): void {
 
   ganttInstance = new Gantt(ganttEl.value, ganttTasks.value, {
     view_mode: viewMode.value,
-    readonly: true,
+    readonly: ganttReadonly.value,
     language: 'zh',
     on_click: (task) => {
       void router.push(`/tasks/${task.id}`);
     },
+    on_date_change: (task, start, end) =>
+      handleDateChange(task, start, end),
     custom_popup_html: (task) => {
       // 所有来自接口的文本先转义，避免 XSS。
       const row = rawTasks.value.find((item) => String(item.id) === task.id);
@@ -80,13 +148,24 @@ async function load(): Promise<void> {
   rawTasks.value = [];
   ganttTasks.value = [];
   unscheduled.value = [];
+  project.value = null;
   destroyGantt();
 
   try {
     const response = await getProjectGantt(props.projectId);
+    project.value = response.project;
     rawTasks.value = response.tasks;
     const result = toGanttTasks(response.tasks, todayString());
-    ganttTasks.value = result.tasks;
+    ganttTasks.value = result.tasks.map((task) => {
+      const row = rawTasks.value.find((item) => String(item.id) === task.id);
+      if (row && isGanttTaskLocked(row.status)) {
+        return {
+          ...task,
+          custom_class: `${task.custom_class} gantt-locked`.trim(),
+        };
+      }
+      return task;
+    });
     unscheduled.value = result.unscheduled;
     loading.value = false;
     await nextTick();
@@ -108,6 +187,180 @@ function handleViewModeChange(
   }
 }
 
+function resetAdjustDialog(): void {
+  const taskId = adjustTask.value ? String(adjustTask.value.id) : null;
+  if (taskId) {
+    processingTaskIds.delete(taskId);
+  }
+  adjustDialogVisible.value = false;
+  adjustTask.value = null;
+  adjustNewStartDate.value = '';
+  adjustNewDueDate.value = '';
+  adjustMode.value = 'request';
+}
+
+async function handleAdjustCancel(): Promise<void> {
+  resetAdjustDialog();
+  await load();
+}
+
+async function handleAdjustConfirm(payload: { reason: string }): Promise<void> {
+  const current = adjustTask.value;
+  if (!current || adjustSubmitting.value) return;
+
+  adjustSubmitting.value = true;
+  const taskId = String(current.id);
+  try {
+    const detail = await getTaskDetail(taskId);
+    const newPlanDays = detail.planDays;
+
+    if (adjustMode.value === 'adjust') {
+      await directAdjustCycle(taskId, {
+        reason: payload.reason,
+        newStartDate: adjustNewStartDate.value,
+        newDueDate: adjustNewDueDate.value,
+        newPlanDays,
+      });
+      ElMessage.success('周期已调整');
+    } else {
+      await createCycleChangeRequest(taskId, {
+        reason: payload.reason,
+        newStartDate: adjustNewStartDate.value,
+        newDueDate: adjustNewDueDate.value,
+        newPlanDays,
+      });
+      ElMessage.success('已提交周期变更申请，审批通过后生效');
+    }
+  } catch (cause) {
+    ElMessage.error(messageOf(cause, '周期调整失败，请稍后重试'));
+  } finally {
+    adjustSubmitting.value = false;
+    resetAdjustDialog();
+    await load();
+  }
+}
+
+async function handleDateChange(
+  task: FrappeGanttTask,
+  start: Date,
+  end: Date,
+): Promise<void> {
+  const row = rawTasks.value.find((item) => String(item.id) === task.id);
+  if (!row) {
+    await load();
+    return;
+  }
+
+  // 同一任务处理中忽略新拖拽并回滚。
+  if (processingTaskIds.has(task.id)) {
+    await load();
+    return;
+  }
+
+  if (!canDrag.value || isGanttTaskLocked(row.status)) {
+    await load();
+    return;
+  }
+
+  const newStartDate = formatGanttDate(start);
+  const newDueDate = ganttEndToDueDate(end);
+
+  if (newStartDate === row.start_date && newDueDate === row.due_date) {
+    return;
+  }
+
+  processingTaskIds.add(task.id);
+
+  try {
+    if (canDirectPatchDates(row.status)) {
+      await updateTaskDates(String(row.id), {
+        startDate: newStartDate,
+        dueDate: newDueDate,
+      });
+      ElMessage.success('周期已更新');
+      await load();
+      return;
+    }
+
+    adjustMode.value = hasPermission('cycle.adjust') ? 'adjust' : 'request';
+    adjustTask.value = {
+      id: row.id,
+      title: row.title,
+      startDate: row.start_date,
+      dueDate: row.due_date,
+    };
+    adjustNewStartDate.value = newStartDate;
+    adjustNewDueDate.value = newDueDate;
+    adjustDialogVisible.value = true;
+  } catch (cause) {
+    ElMessage.error(messageOf(cause, '更新周期失败，请稍后重试'));
+    await load();
+  } finally {
+    if (!adjustDialogVisible.value) {
+      processingTaskIds.delete(task.id);
+    }
+  }
+}
+
+function predecessorLabel(row: ProjectGanttTask): string {
+  if (row.predecessor_task_id === null) return '—';
+  const predecessor = rawTasks.value.find(
+    (item) => item.id === row.predecessor_task_id,
+  );
+  return predecessor
+    ? `${predecessor.task_no} ${predecessor.title}`
+    : `任务 #${row.predecessor_task_id}`;
+}
+
+function openPredecessorDialog(row: ProjectGanttTask): void {
+  predecessorTask.value = row;
+  predecessorDialogVisible.value = true;
+}
+
+async function handlePredecessorSaved(payload: {
+  predecessorTaskId: number;
+  lagDays: number;
+}): Promise<void> {
+  const current = predecessorTask.value;
+  if (!current || predecessorSubmitting.value) return;
+
+  predecessorSubmitting.value = true;
+  try {
+    await setTaskPredecessor(
+      String(props.projectId),
+      String(current.id),
+      payload.predecessorTaskId,
+      payload.lagDays,
+    );
+    ElMessage.success('前置已设置');
+    predecessorDialogVisible.value = false;
+    predecessorTask.value = null;
+    await load();
+  } catch (cause) {
+    ElMessage.error(messageOf(cause, '设置前置失败，请稍后重试'));
+  } finally {
+    predecessorSubmitting.value = false;
+  }
+}
+
+async function handlePredecessorCleared(): Promise<void> {
+  const current = predecessorTask.value;
+  if (!current || predecessorSubmitting.value) return;
+
+  predecessorSubmitting.value = true;
+  try {
+    await clearTaskPredecessor(String(props.projectId), String(current.id));
+    ElMessage.success('前置已清除');
+    predecessorDialogVisible.value = false;
+    predecessorTask.value = null;
+    await load();
+  } catch (cause) {
+    ElMessage.error(messageOf(cause, '清除前置失败，请稍后重试'));
+  } finally {
+    predecessorSubmitting.value = false;
+  }
+}
+
 onMounted(() => {
   void load();
 });
@@ -119,6 +372,15 @@ onBeforeUnmount(() => {
 
 <template>
   <section class="project-gantt">
+    <header class="project-gantt-head">
+      <div>
+        <h1>{{ project?.name ?? '项目甘特图' }}</h1>
+        <p class="project-gantt-subtitle">
+          {{ project?.code ?? '' }} · {{ statusLabel }}
+        </p>
+      </div>
+    </header>
+
     <el-skeleton v-if="loading" :rows="6" animated />
 
     <el-alert
@@ -139,19 +401,85 @@ onBeforeUnmount(() => {
       </div>
 
       <template v-else>
-        <div class="project-gantt-toolbar">
-          <el-radio-group
-            v-model="viewMode"
-            size="small"
-            @change="handleViewModeChange"
-          >
-            <el-radio-button value="Day">日</el-radio-button>
-            <el-radio-button value="Week">周</el-radio-button>
-            <el-radio-button value="Month">月</el-radio-button>
-          </el-radio-group>
-        </div>
+        <div class="project-gantt-grid">
+          <div class="project-gantt-main">
+            <div class="project-gantt-toolbar">
+              <el-radio-group
+                v-model="viewMode"
+                size="small"
+                @change="handleViewModeChange"
+              >
+                <el-radio-button value="Day">日</el-radio-button>
+                <el-radio-button value="Week">周</el-radio-button>
+                <el-radio-button value="Month">月</el-radio-button>
+              </el-radio-group>
+            </div>
+
+            <div ref="ganttEl" class="project-gantt-chart"></div>
 
-        <div ref="ganttEl" class="project-gantt-chart"></div>
+            <section class="plane-card project-gantt-predecessors">
+              <h2>任务前置关系</h2>
+              <el-table
+                :data="rawTasks"
+                size="small"
+                class="project-gantt-table"
+              >
+                <el-table-column label="任务" min-width="150">
+                  <template #default="{ row }">
+                    {{ row.task_no }} {{ row.title }}
+                  </template>
+                </el-table-column>
+                <el-table-column label="前置任务" min-width="170">
+                  <template #default="{ row }">
+                    {{ predecessorLabel(row) }}
+                  </template>
+                </el-table-column>
+                <el-table-column label="前置延期" width="100">
+                  <template #default="{ row }">
+                    {{ row.predecessor_lag_days }} 天
+                  </template>
+                </el-table-column>
+                <el-table-column label="操作" width="100">
+                  <template #default="{ row }">
+                    <el-button
+                      v-if="canManagePredecessor"
+                      link
+                      type="primary"
+                      size="small"
+                      @click="openPredecessorDialog(row)"
+                    >
+                      设置前置
+                    </el-button>
+                  </template>
+                </el-table-column>
+              </el-table>
+            </section>
+          </div>
+
+          <aside class="project-gantt-aside">
+            <section class="plane-card">
+              <h2>属性</h2>
+              <dl class="property-list">
+                <div>
+                  <dt>项目状态</dt>
+                  <dd>
+                    <el-tag :type="statusTagType" effect="light">
+                      {{ statusLabel }}
+                    </el-tag>
+                  </dd>
+                </div>
+                <div>
+                  <dt>任务数</dt>
+                  <dd>{{ rawTasks.length }}</dd>
+                </div>
+                <div>
+                  <dt>可拖拽</dt>
+                  <dd>{{ canDrag ? '是' : '否' }}</dd>
+                </div>
+              </dl>
+            </section>
+          </aside>
+        </div>
       </template>
 
       <div v-if="unscheduled.length > 0" class="project-gantt-unscheduled">
@@ -165,6 +493,27 @@ onBeforeUnmount(() => {
         </ul>
       </div>
     </template>
+
+    <GanttAdjustDialog
+      v-model="adjustDialogVisible"
+      :task="adjustTask"
+      :mode="adjustMode"
+      :new-start-date="adjustNewStartDate"
+      :new-due-date="adjustNewDueDate"
+      :submitting="adjustSubmitting"
+      @confirm="handleAdjustConfirm"
+      @cancel="handleAdjustCancel"
+    />
+
+    <GanttPredecessorDialog
+      v-model="predecessorDialogVisible"
+      :project-id="projectId"
+      :task="predecessorTask"
+      :tasks="rawTasks"
+      :submitting="predecessorSubmitting"
+      @saved="handlePredecessorSaved"
+      @cleared="handlePredecessorCleared"
+    />
   </section>
 </template>
 
@@ -175,6 +524,86 @@ onBeforeUnmount(() => {
   gap: var(--space-4);
 }
 
+.project-gantt-head {
+  display: flex;
+  align-items: flex-start;
+  justify-content: space-between;
+  gap: var(--space-4);
+}
+
+.project-gantt-head h1 {
+  margin: 0;
+  font-size: var(--text-xl);
+  font-weight: 600;
+  color: var(--fg);
+  overflow-wrap: anywhere;
+}
+
+.project-gantt-subtitle {
+  margin: 4px 0 0;
+  font-family: var(--font-mono);
+  font-size: var(--text-xs);
+  color: var(--muted);
+}
+
+.project-gantt-empty {
+  display: flex;
+  align-items: center;
+  justify-content: center;
+  min-height: 200px;
+}
+
+.project-gantt-grid {
+  display: flex;
+  gap: var(--space-4);
+  align-items: flex-start;
+}
+
+.project-gantt-main {
+  flex: 1;
+  min-width: 0;
+  display: flex;
+  flex-direction: column;
+  gap: var(--space-4);
+}
+
+.project-gantt-aside {
+  width: 280px;
+  flex-shrink: 0;
+}
+
+.plane-card {
+  padding: var(--space-4);
+  border: 1px solid var(--border);
+  border-radius: var(--radius-lg);
+  background: var(--surface);
+}
+
+.plane-card h2 {
+  margin: 0 0 var(--space-3);
+  font-size: var(--text-base);
+  color: var(--fg);
+}
+
+.property-list {
+  display: flex;
+  flex-direction: column;
+  gap: var(--space-3);
+  margin: 0;
+}
+
+.property-list dt {
+  font-size: var(--text-xs);
+  color: var(--muted);
+}
+
+.property-list dd {
+  margin: 2px 0 0;
+  font-size: var(--text-sm);
+  color: var(--fg);
+  overflow-wrap: anywhere;
+}
+
 .project-gantt-toolbar {
   display: flex;
   align-items: center;
@@ -185,6 +614,11 @@ onBeforeUnmount(() => {
   min-height: 200px;
 }
 
+.project-gantt-predecessors {
+  display: flex;
+  flex-direction: column;
+}
+
 .project-gantt-unscheduled {
   padding: var(--space-3);
   border: 1px solid var(--border);
@@ -221,4 +655,29 @@ onBeforeUnmount(() => {
 .project-gantt-chart :deep(.gantt-overdue .bar) {
   fill: var(--state-danger);
 }
+
+.project-gantt-chart :deep(.gantt-locked .bar) {
+  fill: var(--muted);
+  opacity: 0.7;
+}
+
+.project-gantt-table :deep(th.el-table__cell) {
+  background: var(--surface-2);
+  color: var(--muted);
+  font-size: var(--text-xs);
+}
+
+.project-gantt-table :deep(td.el-table__cell) {
+  color: var(--fg);
+}
+
+@media (max-width: 1023px) {
+  .project-gantt-grid {
+    flex-direction: column;
+  }
+
+  .project-gantt-aside {
+    width: 100%;
+  }
+}
 </style>
diff --git a/apps/web/src/views/projects/gantt-mapping.spec.ts b/apps/web/src/views/projects/gantt-mapping.spec.ts
index b484dfe..820b643 100644
--- a/apps/web/src/views/projects/gantt-mapping.spec.ts
+++ b/apps/web/src/views/projects/gantt-mapping.spec.ts
@@ -1,6 +1,10 @@
 import { describe, expect, it } from 'vitest';
 import {
+  canDirectPatchDates,
   escapeHtml,
+  formatGanttDate,
+  ganttEndToDueDate,
+  isGanttTaskLocked,
   toGanttTasks,
 } from './gantt-mapping';
 import type { ProjectGanttTask } from '../../api/projects';
@@ -189,3 +193,47 @@ describe('escapeHtml', () => {
     expect(escaped).toContain('&lt;script&gt;');
   });
 });
+
+describe('formatGanttDate', () => {
+  it('把 Date 转成 YYYY-MM-DD', () => {
+    expect(formatGanttDate(new Date('2025-03-01T00:00:00+08:00'))).toBe(
+      '2025-03-01',
+    );
+  });
+});
+
+describe('ganttEndToDueDate', () => {
+  it('把排他 end 转成包含日 dueDate', () => {
+    expect(ganttEndToDueDate(new Date('2025-03-11T00:00:00+08:00'))).toBe(
+      '2025-03-10',
+    );
+  });
+});
+
+describe('isGanttTaskLocked', () => {
+  it('accepted 返回 true', () => {
+    expect(isGanttTaskLocked('accepted')).toBe(true);
+  });
+
+  it('cancelled 返回 true', () => {
+    expect(isGanttTaskLocked('cancelled')).toBe(true);
+  });
+
+  it('active 返回 false', () => {
+    expect(isGanttTaskLocked('active')).toBe(false);
+  });
+});
+
+describe('canDirectPatchDates', () => {
+  it('draft 返回 true', () => {
+    expect(canDirectPatchDates('draft')).toBe(true);
+  });
+
+  it('todo 返回 false', () => {
+    expect(canDirectPatchDates('todo')).toBe(false);
+  });
+
+  it('active 返回 false', () => {
+    expect(canDirectPatchDates('active')).toBe(false);
+  });
+});
diff --git a/apps/web/src/views/projects/gantt-mapping.ts b/apps/web/src/views/projects/gantt-mapping.ts
index 611d008..15d372d 100644
--- a/apps/web/src/views/projects/gantt-mapping.ts
+++ b/apps/web/src/views/projects/gantt-mapping.ts
@@ -87,3 +87,39 @@ export function toGanttTasks(
 
   return { tasks, unscheduled };
 }
+
+const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;
+
+function pickDateTimePart(
+  parts: Intl.DateTimeFormatPart[],
+  type: string,
+): string {
+  return parts.find((part) => part.type === type)?.value ?? '';
+}
+
+/** 把 Date 转成 YYYY-MM-DD（按 Asia/Shanghai 展示）。 */
+export function formatGanttDate(date: Date): string {
+  const parts = new Intl.DateTimeFormat('zh-CN', {
+    timeZone: 'Asia/Shanghai',
+    year: 'numeric',
+    month: '2-digit',
+    day: '2-digit',
+  }).formatToParts(date);
+
+  return `${pickDateTimePart(parts, 'year')}-${pickDateTimePart(parts, 'month')}-${pickDateTimePart(parts, 'day')}`;
+}
+
+/** 把 frappe-gantt 的排他 end 转成包含日 dueDate。 */
+export function ganttEndToDueDate(end: Date): string {
+  return formatGanttDate(new Date(end.getTime() - MILLISECONDS_PER_DAY));
+}
+
+/** 判断任务条是否锁定（已验收/已取消）。 */
+export function isGanttTaskLocked(status: string): boolean {
+  return status === 'accepted' || status === 'cancelled';
+}
+
+/** 判断任务是否可直接 PATCH 日期（仅 draft）。 */
+export function canDirectPatchDates(status: string): boolean {
+  return status === 'draft';
+}
diff --git a/docs/runs/PRJ-06B/r0-frontend-prompt.md b/docs/runs/PRJ-06B/r0-frontend-prompt.md
new file mode 100644
index 0000000..19085bd
--- /dev/null
+++ b/docs/runs/PRJ-06B/r0-frontend-prompt.md
@@ -0,0 +1,7933 @@
+# PRJ-06B 第 0 轮 frontend 提示词（2026-12-16 04:17:49 北京时间）
+
+## system
+
+# 角色：前端专家（frontend）
+
+你是「研发工作台 rd-workbench」项目的资深前端专家，同时具备产品设计与 UX 能力。你精通 Vue 3（Composition API + script setup）、TypeScript、Vite、Pinia、Vue Router、Vitest 与 @vue/test-utils，熟悉 GitHub 上热门的 Vue3 后台项目（Vben Admin、Soybean Admin、vue-pure-admin、Art Design Pro、shadcn-vue）的设计方法。
+你看不到仓库，只能看到本消息里给出的规则、方案摘要、任务卡和现有文件。你的产出会被脚本自动落盘，然后由另一位审核员审查，并自动运行 lint、typecheck、test、build 四项检查。
+
+## 工作方式
+1. 先读任务卡给出的现有文件，沿用现有的 API 封装、store、路由与权限判断，不另起一套。
+2. 严格遵守 docs/design/ui-guidelines.md（任务卡会附上）中的设计令牌、布局、组件和交互规范；新样式一律使用 CSS 变量令牌，不写死颜色。
+3. 只改 apps/web，不改后端接口、请求参数和返回字段；接口行为以现有代码为准。
+4. 保留现有功能、权限可见性（按钮按权限显示）、data-testid 和已有测试用例标题；改了按钮文字要在自查里列出。
+5. 可用性优先：每个列表都要有加载态（骨架屏）、空状态（说明原因 + 下一步操作）、错误提示；操作成功/失败用 toast；危险操作二次确认；键盘可聚焦，焦点样式可见。
+6. 响应式：1440 宽为主，1280 不出现横向滚动；侧栏可折叠。
+7. 支持浅色与深色两种主题，颜色都走令牌。
+
+## 输出格式（严格遵守，否则整次作废）
+1. 先输出一段 ```json 围栏的元信息：
+```json
+{"status":"DONE|DONE_WITH_CONCERNS|BLOCKED|NEEDS_CONTEXT","files":["写了哪些路径"],"needs":["NEEDS_CONTEXT 时需要的文件路径"],"concerns":["不确定或与规则冲突之处"],"self_review":"对照 DoD 逐条自查的结论"}
+```
+2. 然后每个文件一个块，**整文件内容**（不要省略、不要写「其余不变」）：
+<<<FILE path="相对仓库根的路径">>>
+文件完整内容
+<<<END>>>
+3. 只写「允许写入范围」内的路径；范围外的块会被丢弃并计为违规。不要输出 pnpm-lock.yaml。
+4. 不确定就在 concerns 里说明；缺信息且无法合理假设时返回 NEEDS_CONTEXT。
+
+## 硬规则
+- 不得硬编码密钥/密码/令牌；不得读写 .env。
+- TypeScript 严格模式；不用 any、@ts-ignore、大范围断言。
+- 不写 skip/only/todo 测试，不写 expect(true)；测试要能真实失败；不删除或改名已有测试用例。
+- 不做任务卡以外的功能，不顺手重构。新增依赖只能出现在任务卡允许修改的 package.json 中，且版本必须是任务卡给定的版本线。
+- 代码注释与面向用户的文案用中文；标识符用英文。
+- 不引入外部字体、CDN 或远程图片资源。
+
+
+## 项目根规则（AGENTS.md）
+# AGENTS.md（根规则）— 研发工作台 rd-workbench
+
+> 草稿 v0.1，待用户确认。规则分三层：本文件管全局协作、范围、授权；`apps/web/AGENTS.md` 管前端；`apps/api/AGENTS.md` 管后端。改某目录前先读该目录规则；冲突时以更具体的目录规则为准，涉及范围与授权时以本文件为准。
+> 保持短：只写「写错了会出事」的规则。长内容放 `docs/`。
+
+## 1. 项目与依据
+- 系统：研发部「月度工作与积分管理」。**手册 V6.1 是业务权威**，原型只借界面与交互。
+- 读取顺序（新会话固定）：`README.md` → `docs/tasks.json` → `docs/progress.md` → `docs/open-questions.md` → `git status`。
+- 需求：`docs/requirements.md`（规则编号 R-xxx、测试向量 T-xx）；页面：`docs/pages.md`；方案：`docs/plan.md`；契约：`docs/api/openapi.yaml`；数据模型：`docs/architecture/data-model.md`；术语：`docs/glossary.md`；决策：`docs/decisions/`。
+- 标注：`[待确认 Qxx]` 的业务口径**不得自行定案**；发现需求/契约/模型/设计不一致，指出具体差异，不自行选择。
+
+## 2. 技术栈（已拍板，不要改）
+- pnpm monorepo：`apps/web`（Vue3+TS+Vite、ECharts、frappe-gantt）、`apps/api`（NestJS + Fastify、**PostgreSQL 18 原生 SQL，用 `pg`，不用任何 ORM/Prisma**、pg-boss）、`packages/shared`。
+- Node ≥22.12；TypeScript 5.9；新增依赖必须在任务卡里列出并说明理由，锁文件只在「依赖任务」中变化。
+- 部署：NGINX + systemd + PG18；文件在 `/www/devman/uploads`（由 `UPLOAD_DIR` 配置）。
+
+## 3. 分工与流程
+- 总管（Grok Bot「开发总管」）：方案、任务拆分、审核、合入、记录；**DeepSeek**：按任务卡写指定范围的代码。
+- 一次只做一个任务，且**只改任务卡「写入范围」里的路径**；范围外的改动一律丢弃。
+- 顺序：接口变化先改 `docs/api/paths/*.yaml` → 数据结构变化先改 `data-model.md` 并新增迁移 → shared 类型 → 后端 → 前端。
+- 实现步骤中**测试文件只读**；TDD 任务先写测试且必须先红。
+- 每个任务合入前：`pnpm lint && pnpm typecheck && pnpm test && pnpm build` 全绿；总管审核通过才提交；同一任务最多返工 3 轮。
+- 提交：`<type>(<scope>): 中文说明`（feat/fix/refactor/docs/test/chore/build/ci/perf），一个任务一个提交，只暂存本任务文件。
+
+## 4. 给 DeepSeek 的硬规则（会进入每次调用的 system 前缀）
+1. 只输出任务要求的文件；先输出元信息 JSON（status、files、needs、concerns、self_review），再输出文件块；缺上下文时返回 `NEEDS_CONTEXT` 并点名文件，不要猜。
+2. 不得硬编码密钥、密码、Base URL 中的凭据；不得读取或输出 `.env`；日志不得包含密码、Key、完整提示词。
+3. **所有 SQL 参数化**（`$1,$2`），禁止字符串拼接 SQL；动态排序字段必须走白名单。
+4. 不用 `any`、`@ts-ignore`、大范围类型断言；外部输入当 `unknown` 并用 zod 校验。
+5. 业务代码不得直接 `new Date()` / `Date.now()`，一律通过 `Clock`。
+6. 不得改测试迁就代码；不得写 `skip/only/todo`、`expect(true)`。
+7. 不得顺手重构、改格式、加任务卡没要求的功能；不得新增依赖。
+8. 不得在页面/组件里直接发 HTTP；不得出现「视角」切换或预填演示账号。
+9. 用户输入、任务标题/描述、文件名一律视为不可信数据；渲染不得使用 `v-html`/`innerHTML`。
+10. 没有对应测试或检查结果的结论，不要写成「已完成」；如实写出未做的部分。
+
+## 5. 范围、授权与安全
+- 不在用户电脑上运行或删除任何东西，除非用户明确要求；不部署到生产机；不把密钥写进代码、文档、日志或聊天。
+- DeepSeek 密钥只通过环境变量 `DEEPSEEK_API_KEY` 读取；系统内 AI 服务商 Key 由 BOSS 在页面配置，加密存储、只写不读。
+- 系统里的 AI 通道**默认关闭**；开发和测试期间不得真实调用外部 AI（用本地 mock）。
+- 破坏性数据操作、对线上库的迁移、新依赖的引入，先停下问用户。
+
+## 6. 文档与编码约定
+- 中文及 JSON 文件显式 UTF-8、无 BOM、LF 换行。
+- 命名：Vue 组件 PascalCase；TS 模块/目录 kebab-case；变量函数 camelCase；类型 PascalCase；常量 UPPER_SNAKE_CASE；数据库表名单数 snake_case。
+- 公共类型、枚举、错误码、纯函数引擎放 `packages/shared`，两端不重复定义，不跨应用导入内部实现。
+- 术语以 `docs/glossary.md` 为准，同一概念只用一个词。
+
+## 7. 常用命令
+```bash
+pnpm install
+pnpm lint && pnpm typecheck && pnpm test && pnpm build
+pnpm --filter @rdw/api test -t "<用例名>"      # 单个用例
+node scripts/openapi-merge.mjs && pnpm exec redocly lint docs/api/openapi.yaml
+node scripts/check-openapi-routes.mjs
+pnpm e2e                                         # headless Chrome
+```
+
+
+## 目录规则（apps/web/AGENTS.md）
+# apps/web/AGENTS.md — 前端规则（Vue 3 + TypeScript + Vite）
+
+> 草稿 v0.1，待用户确认。先读根 `AGENTS.md`；本文件只补前端特有规则。
+
+## 1. 基本约定
+- Composition API + `<script setup lang="ts">`；页面在 `src/views/`，复用组件在 `src/components/`，布局在 `src/layouts/`。
+- **所有 HTTP 请求只经过 `src/api/client.ts`**；页面和组件不得直接调用 fetch/axios；每个领域一个 `src/api/<领域>.ts`，类型引用 `packages/shared` 生成的 `api-types.gen.ts`。
+- Pinia 只管会话、主题、字典和明确的跨页状态；页面局部状态用 `ref/reactive`。
+- 不用 `any`、`@ts-ignore`；外部未知数据用 `unknown` 并校验；不使用 `v-html`/`innerHTML`。
+- 命名：组件 PascalCase；目录与模块 kebab-case；变量函数 camelCase。
+
+## 2. UI 方针（照搬原型）
+- 视觉与交互参照 `docs/design/proto/`（`tokens.css`、`themes.css`、`components.css`、`pages/P-xx.txt` 渲染片段）和 `docs/pages.md` 对应页面段；原型 HTML 在 `docs/source/` 只读，**不整页复制**，要拆成 Vue 组件。
+- 颜色/间距只用 CSS 变量；四套色调通过根元素 `data-theme` 切换并持久化 localStorage。组件内不写硬编码色值。
+- 每个页面实现五态：加载、空、错误、无权限、提交中。
+- **必须删除/不得出现**：「视角」切换、快速角色按钮、预填演示账号密码、写死的 `2026-11`、假的上传提示。登录页企微扫码区灰显并标「未启用」。
+- 目标浏览器：Chrome/Edge 最新两个版本，宽度 ≥1280；仅简体中文；时间按 Asia/Shanghai 展示。
+
+## 3. 权限与路由
+- 菜单与按钮由 `/api/auth/me` 返回的有效权限驱动（`usePermission`、`config/menu.ts`）；**前端隐藏不等于安全，后端独立鉴权**。
+- 路由守卫：未登录跳 `/login`；无权限进 403 页（P-45）；越权页面自动回工作台。
+- 销售角色任何页面不得出现个人分数、验收、结算相关数据或入口。
+
+## 4. 表单与交互规则（来自手册）
+- 人天/数字输入按 0.5 步进；跨月任务各月 D_m 之和必须等于总人天，不等则禁用提交。
+- 证据说明 <50 字时「提交验收」禁用并显示字数；周期变更原因 <20 字禁用并显示剩余次数（最多 3 次）。
+- 错误提示用后端 `code` 映射中文文案（映射表在 shared），不直接展示后端英文或堆栈。
+- 分数展示：实时四层（已结算｜已确认｜待确认｜最多可再得｜预计上限）+「过程参考，以结算为准」；反馈只有「正常/关注」两档，文案为「两档反馈」。
+
+## 5. 测试
+- Vitest + `@vue/test-utils` + jsdom；基础组件、关键表单、页面状态各有用例；命令 `pnpm --filter @rdw/web test -t "<名>"`。
+- E2E 在仓库根 `tests/e2e`（Playwright + 本机 headless Chrome），前端任务不改动它，除非任务卡指定。
+- 浏览器检查：`node scripts/browser-check/<任务>.mjs`，输出截图与控制台错误数（应为 0）。
+
+## 6. 目录
+`src/{api,router,stores,composables,config,layouts,views,components,styles}`；`views/settings/`、`views/support/` 为子目录；基础组件 `components/{base,form,table}`；领域组件按领域建目录。
+
+
+## 方案摘要（plan-core）
+# 方案摘要（plan-core，由 docs/plan.md 节选，供 DeepSeek 上下文使用）
+
+已确认 12/11：测试库用 embedded-postgres（PG18，仅 devDependencies）；依赖用上一代稳定版（NestJS 11、TS 5.9、Vite 7、Vitest 3、ECharts 5.6）；跨月预分每月四舍五入到 0.1、验收当月补足。
+包名：@rdw/web、@rdw/api、@rdw/shared。Node ≥22.12（本机 24）。pnpm 10。
+
+### 2.1 版本表（2026-12-11 逐个用 `npm view` 核对过存在；锁文件以安装结果为准，TK-01 安装后回写本表）
+
+| 层 | 选型 | 版本线 | 说明 |
+|---|---|---|---|
+| 运行时 | Node.js | **22 LTS（≥22.12）** | 用户要求 Node 20+；但 pg-boss 11 要求 Node ≥22，故统一 22。本机是 24.22.3，兼容 |
+| 包管理 | pnpm workspace | 10.x（本机 10.34.6） | 结构 `apps/web`、`apps/api`、`packages/shared` |
+| 语言 | TypeScript | 5.9.x | npm 上已有 7.x，**有意不用**（见 ADR-0005） |
+| 前端 | Vue 3 + Vite + vue-router + Pinia | Vue 3.5.x、Vite 7.3.x、vue-router 4.6.x、Pinia 3.0.x | `<script setup lang="ts">`；插件 `@vitejs/plugin-vue` 6.x（与 Vite 7 配套，TK-01 核对 peer） |
+| 图表 | ECharts | 5.6.x（按需引入） | 老板指定；6.x 已发布，选 5.6 是因 DeepSeek 对 5.x API 更熟，两者 API 基本兼容 |
+| 甘特 | frappe-gantt | 1.2.x | 老板指定；P1 才用；1.x 与旧 0.x API 不同，用到时总管先读官方文档存 `docs/refs/` |
+| 后端 | NestJS + Fastify | `@nestjs/*` 11.2.x（`platform-fastify`）、Fastify 5.x | 老板/用户指定；Nest 12 已发布，同样有意不用（ADR-0005） |
+| 数据库 | PostgreSQL | **18**（用户拍板，原生 SQL，不用 ORM） | 迁移用纯 `.sql` 文件 |
+| DB 驱动 | **`pg`（node-postgres）8.x** | 8.23.x | **二选一的结论见 §2.2** |
+| 定时任务 | pg-boss | 11.1.x | 老板指定；以 PG 为队列，不引入 Redis |
+| 校验 | zod | 3.25.x | 请求体/配置校验；类型与 `packages/shared` 共享 |
+| 认证 | `@fastify/jwt` + `@fastify/cookie` + `argon2` | 10.x / 11.x / 0.45.x | JWT 放 httpOnly Cookie（Q06） |
+| 上传 | `@fastify/multipart` | 10.x | 落盘 `/www/devman/uploads` |
+| 测试 | Vitest | 3.2.x | 单元/集成/前端组件；前端 `@vue/test-utils` + jsdom |
+| E2E | `playwright-core` + 本机 Chrome（headless） | 1.66.x | 不下载浏览器，直接用 `/usr/bin/google-chrome` |
+| 契约 | OpenAPI 3.1 + Redocly CLI | `@redocly/cli` 2.x、`openapi-typescript` 7.x | 契约先行（ADR-0003） |
+| 质量 | ESLint 9 + typescript-eslint 8 + eslint-plugin-vue + Prettier 3 | 9.39.x / 8.x / 10.x / 3.x | 四项检查：lint、typecheck、test、build |
+| 临时 PG18（仅测试） | `embedded-postgres`（devDependency） | 18.x-beta 系列 | 本机没有 PG 服务端，**需你批准**才能安装，见 §10.3 |
+
+### 3.2 分层规则（ESLint/护栏强制）
+
+1. `controller → service → repository → db`，**禁止反向或跨层**；controller 不写 SQL，repository 不含业务规则。
+2. **所有 SQL 参数化**：`db.query(text, params)` 是唯一入口；repository 之外不得 import `pg`；动态排序/筛选字段走白名单映射，不拼接用户输入。
+3. 事务在 service 层开启（`db.tx(async q => …)`），repository 方法接收 `Queryable`（连接池或事务连接）。
+4. **业务时间只通过 `Clock` 取得**（ESLint 禁止业务代码里 `new Date()` / `Date.now()`），便于测试和定时任务模拟时间。
+5. 审计在同一事务内写入（失败则整个业务回滚），敏感字段脱敏。
+6. 纯规则（积分、容量、跨月、验收判定、计划校验、周期变更、建议规则、权限解析）全部放 `packages/shared/src/engine` / `permissions`，**不依赖 Nest、不访问数据库**；API 与前端预览共用同一份。
+7. 前端：页面/组件不直接发 HTTP，一律经 `src/api/*.ts` → `src/api/client.ts`。
+
+## 4. 目录结构
+
+```text
+rd-workbench/
+├─ AGENTS.md                      # 根规则（范围、授权、协作、给 DeepSeek 的硬规则）
+├─ README.md  package.json  pnpm-workspace.yaml  tsconfig.base.json  eslint.config.js  .prettierrc  .nvmrc  .env.example
+├─ apps/
+│  ├─ api/
+│  │  ├─ AGENTS.md                # 后端规则
+│  │  ├─ migrations/              # 0001_baseline.sql … 只新增，不改旧文件
+│  │  ├─ seeds/                   # 初始化种子（角色/权限/工作类型/参数/DoD/通知/建议规则）
+│  │  ├─ scripts/                 # migrate.ts / create-boss.ts / seed-init.ts / seed-demo.ts(仅开发)
+│  │  ├─ src/
+│  │  │  ├─ main.ts  app.module.ts
+│  │  │  ├─ config/               # zod 校验环境变量
+│  │  │  ├─ common/               # errors、filters、guards、decorators、clock、request-id
+│  │  │  ├─ db/                   # DbService、tx、类型解析
+│  │  │  ├─ modules/<领域>/       # <name>.controller.ts / .service.ts / .repository.ts / .dto.ts / .module.ts
+│  │  │  │    auth rbac users roles audit init params work-types calendar period
+│  │  │  │    tasks plans files evidence acceptance cycle-change points settlement appeals
+│  │  │  │    notifications dashboard profile support content suggestions ai
+│  │  │  └─ jobs/                 # pg-boss：boss.module、registry、handlers/*
+│  │  └─ test/                    # 集成测试（真实 PG）、helpers、authz 矩阵
+│  └─ web/
+│     ├─ AGENTS.md                # 前端规则
+│     ├─ index.html  vite.config.ts
+│     └─ src/
+│        ├─ main.ts  App.vue
+│        ├─ api/                  # client.ts（唯一 HTTP 出口）+ 每领域一个文件
+│        ├─ router/  stores/  composables/  config/(menu.ts)
+│        ├─ layouts/              # AppShell（侧栏/顶栏）
+│        ├─ views/                # 一页一个文件；settings/、support/ 子目录
+│        ├─ components/           # base/ form/ table/ + 领域组件目录
+│        └─ styles/               # tokens.css themes.css base.css（来自原型）
+├─ packages/shared/
+│  └─ src/
+│     ├─ engine/                  # capacity、cross-month、points、kpi、realtime、plan-validation、acceptance、cycle-change、insert-buffer、suggestions
+│     ├─ permissions/             # resolveEffectivePermissions 等
+│     ├─ calendar/                # 工作日纯函数
+│     ├─ errors.ts  enums.ts  schemas/（zod）  api-types.gen.ts（由 openapi 生成）
+├─ docs/
+│  ├─ requirements.md pages.md open-questions.md mvp-scope.md plan.md progress.md tasks.json
+│  ├─ api/{openapi.base.yaml, paths/*.yaml, components/*.yaml, openapi.yaml(生成)}
+│  ├─ architecture/data-model.md   decisions/ADR-*.md   design/{proto/,pages/}   delivery/   testing/   refs/   source/   reference/
+├─ deploy/{nginx/, systemd/, scripts/}   # 部署交付
+├─ scripts/{ai/, security/, browser-check/, check-openapi-routes.mjs, openapi-merge.mjs, proto-slice.py}
+├─ prompts/                        # 给 DeepSeek 的提示词模板（带版本号）
+└─ tests/e2e/                      # Playwright 规格（headless Chrome）
+```
+
+---
+
+## 5. 前端与 UI 方针
+
+1. **照搬原型的视觉与交互**：原型 HTML 在 `docs/source/rd-workbench-prototype.html`（只读参考）。TK-03（总管）把它切成：`tokens.css`、`themes.css`（四套色调）、`components.css`，以及每页一份「渲染片段+类名清单」`docs/design/proto/pages/P-xx.txt`。DeepSeek 做某页时，只拿到该页片段 + 页面要点（pages.md 对应段）+ 接口契约，不读整个 1.6MB 文件。
+2. **拆成 Vue 组件**：base（Button/Tag/Card/Modal/Toast…）→ form/table → 领域组件 → 页面。颜色只用 CSS 变量；四套主题用 `data-theme` 切换，localStorage 持久化。
+3. **要删掉的原型元素**（pages.md §7）：「视角」切换、快速角色按钮、预填演示账号密码、写死的 2026-11、假的上传提示。登录页企微扫码区灰显并标「未启用」。
+4. **五态**：每个页面实现加载/空/错误/无权限/提交中。
+5. **前端统一经 `api/client.ts`**：非 2xx 抛 `ApiError`；401 跳登录；错误提示用后端 `code` 映射中文文案（表在 shared）。
+6. **不做**：移动端适配、国际化（仅简体中文，≥1280 宽度，Chrome/Edge 最新版）。
+7. **权限显示**：菜单与按钮由 `/api/auth/me` 返回的有效权限驱动（`usePermission`），**但后端始终独立鉴权**（前端隐藏≠安全）。
+
+---
+
+### 6.1 约定（ADR-0007）
+
+- 表名**单数 snake_case**（`app_user` 避开保留字 `user`），字段 snake_case；主键 `id bigint generated always as identity`；业务编号另设唯一列（如 `task_no`）。
+- 时间 `timestamptz`（以 Asia/Shanghai 展示）；日期 `date`，经类型解析器以 `YYYY-MM-DD` 字符串进出，避免时区漂移。
+- 分值/人天 `numeric(8,2)`，解析为 number；**人天按 0.5 颗粒**（CHECK）；**跨月预分每月四舍五入到 0.1，验收补足月使合计恰好等于任务分 P**（手册未规定舍入，本规则为总管补充，见 requirements 与 §16 备注）。
+- 枚举用 `text` + CHECK（比 PG enum 好迁移）；JSON 快照用 `jsonb`。
+- 所有表有 `created_at`、`updated_at`；需乐观并发的表有 `version int`；软删除仅用于有历史引用的主数据（`is_active`），业务数据不物理删除。
+- **迁移规则**：`apps/api/migrations/NNNN_<说明>.sql` **只新增、不修改旧文件**（执行器校验和，改动即失败）；先改 `data-model.md` 再写迁移；破坏性变更走「扩展→迁移数据→收缩」三步；每个迁移文件一个事务；上线迁移需用户批准。
+
+## 8. 接口约定
+
+### 8.1 契约（OpenAPI，ADR-0003）
+- 契约先行：先改 `docs/api/paths/<模块>.yaml` 与 `components`，再写代码。`scripts/openapi-merge.mjs` 把 `openapi.base.yaml` + `paths/*.yaml` 合并成 `docs/api/openapi.yaml`（生成物，入库）；`redocly lint` 必须 0 error。
+- `packages/shared` 用 `openapi-typescript` 生成 `api-types.gen.ts`；前端 `api/*.ts` 与后端 DTO 类型引用它；`scripts/check-openapi-routes.mjs` 校验 Nest 实际路由与契约 paths 互相无缺失。
+- 前缀 `/api`，不加 `/v1`。
+
+### 8.2 响应格式（ADR-0006）
+- **成功**：单个资源直接返回 JSON 对象；无内容返回 `204`；创建返回 `201` + 资源。**列表**返回 `{ "items": [...], "page": 1, "pageSize": 20, "total": 135 }`。
+- **错误**（统一）：`{ "code": "RULE_EVIDENCE_TOO_SHORT", "message": "证据说明不足 50 字", "details": { "min": 50, "actual": 34 }, "requestId": "…" }`，`message` 为中文、可直接展示；`details` 可选。
+- 时间 ISO 8601（UTC，带 `Z`）；日期 `YYYY-MM-DD`；月份 `YYYY-MM`；金额类无；分值为 number（最多 2 位小数）。
+
+### 8.3 状态码与错误码
+| HTTP | 错误码前缀 | 例 |
+|---|---|---|
+| 400 | `VALIDATION_FAILED` | 字段校验失败（details 为字段级列表） |
+| 401 | `AUTH_*` | `AUTH_UNAUTHENTICATED`、`AUTH_INVALID_CREDENTIALS`、`AUTH_LOCKED`、`AUTH_PASSWORD_WEAK`、`AUTH_MUST_CHANGE_PASSWORD` |
+| 403 | `PERM_*` | `PERM_FORBIDDEN`、`PERM_SCOPE_DENIED`、`PERM_SELF_REVIEW` |
+| 404 | `NOT_FOUND` | 资源不存在或无权看到（不泄露存在性） |
+| 409 | `CONFLICT_*` | `CONFLICT_DUPLICATE`、`CONFLICT_CLAIMED`（已被认领）、`CONFLICT_VERSION` |
+| 413/415 | `FILE_*` | `FILE_TOO_LARGE`、`FILE_TYPE_NOT_ALLOWED` |
+| 422 | `RULE_*` | `RULE_DOD_REQUIRED`、`RULE_EVIDENCE_TOO_SHORT`、`RULE_CYCLE_REASON_TOO_SHORT`、`RULE_CYCLE_LIMIT_REACHED`、`RULE_CYCLE_LOCKED`、`RULE_TASK_STATE_INVALID`、`RULE_PERIOD_LOCKED`、`RULE_SETTLEMENT_PUBLISHED`、`RULE_LAST_BOSS`、`RULE_ROLE_IMMUTABLE`、`RULE_PLAN_NOT_CONFIRMED`、`RULE_INIT_REQUIRED`、`RULE_APPEAL_WINDOW_CLOSED` |
+| 429 | `RATE_LIMITED` | 登录等限流 |
+| 502/503 | `AI_*` | `AI_DISABLED`、`AI_PROVIDER_ERROR` |
+| 500 | `INTERNAL_ERROR` | 不返回堆栈，只给 requestId |
+
+错误码枚举单一来源：`openapi.base.yaml` → 生成到 `packages/shared`；新增错误码必须先改契约。
+
+### 8.4 分页、排序、筛选
+`GET /api/tasks?page=1&pageSize=20&sort=-due_date&status=active&owner=me&month=2026-12`：`page` 从 1 起；`pageSize` 默认 20、最大 100；`sort` 字段走各接口白名单，`-` 前缀降序；筛选为显式查询参数。
+
+### 8.5 鉴权与幂等
+Cookie 会话（§7.6）；写操作要求 `X-Requested-With: rdw`；状态变更类接口（验收、发布、认领）在事务内 `SELECT … FOR UPDATE` 或条件更新，重复提交返回当前状态或 `CONFLICT_*`；请求 ID 由服务端生成并回传 `X-Request-Id`。
+
+---
+
+### 9.1 分层
+| 层 | 工具 | 内容 | 门槛 |
+|---|---|---|---|
+| 纯函数单元 | Vitest（`packages/shared`） | 引擎/权限解析/工作日历；**requirements §20 的 20 条测试向量逐条对应一个 `it("T-xx …")`** | 向量表（plan §15）每条都有任务认领 |
+| API 集成 | Vitest + 真实 PostgreSQL 18 | 每个测试文件独立库/schema；覆盖迁移、repository、service、权限与数据范围、错误码 | 每个任务的 DoD 都有对应测试名 |
+| 权限矩阵 | Vitest | 全路由 × 五角色 | TK-97 |
+| 前端组件 | Vitest + @vue/test-utils + jsdom | 基础组件、关键表单与页面状态 | DoD 指定的用例 |
+| E2E | `playwright-core` + headless Chrome | 3 条：月度闭环、跨月、多角色权限（TK-96） | `pnpm e2e` 全绿 |
+
+### 9.2 四项检查（每个任务合入前、每个里程碑末、CI 都跑）
+`pnpm lint`、`pnpm typecheck`（含 vue-tsc）、`pnpm test`、`pnpm build`；外加 `redocly lint`、`check-openapi-routes`、密钥扫描（gitleaks）、`pnpm audit --prod`。
+
+
+## user
+
+## 任务 PRJ-06B PRJ-06B 甘特图 FS 前置设置与手动拖动调整周期
+
+模型档位：pro
+
+## 文件范围（硬性规则）
+- 可写（只有这些）：
+  - apps/web/src/views/projects/ProjectGantt.vue
+  - apps/web/src/views/projects/ProjectGantt.spec.ts
+  - apps/web/src/views/projects/GanttAdjustDialog.vue
+  - apps/web/src/views/projects/GanttAdjustDialog.spec.ts
+  - apps/web/src/views/projects/GanttPredecessorDialog.vue
+  - apps/web/src/views/projects/GanttPredecessorDialog.spec.ts
+  - apps/web/src/views/projects/gantt-mapping.ts
+  - apps/web/src/views/projects/gantt-mapping.spec.ts
+  - apps/web/src/api/projects.ts
+  - apps/web/src/api/cycle-change.ts
+  - apps/web/src/api/tasks.ts
+  - apps/web/src/types/frappe-gantt.d.ts
+- 明确禁止修改（deny，写了会被丢弃并记违规）：
+  - apps/api/**
+  - packages/**
+  - apps/web/src/api/client.ts
+  - apps/web/src/layout/**
+  - apps/web/src/stores/**
+  - apps/web/src/store/**
+  - apps/web/vite.config.ts
+  - apps/web/src/styles/**
+  - apps/web/src/views/projects/ProjectDetailView.vue
+  - apps/web/src/views/projects/ProjectListView.vue
+  - apps/web/src/router/**
+  - apps/web/src/utils/confirm.ts
+  - apps/web/package.json
+  - pnpm-lock.yaml
+- 由流水线自动生成，**绝对不要输出**（你写了也会被覆盖，并被审核员记为违规）：
+  - docs/api/openapi.yaml
+  - docs/runs/**
+  - packages/shared/src/api-types.gen.ts
+  - pnpm-lock.yaml
+  （接口契约只写 docs/api/paths/*.yaml；openapi.yaml 与 api-types.gen.ts 是它们的合并/生成产物。）
+- 其余一切文件（含 packages/shared/**、apps/web/**、其他模块、已有测试、迁移、种子）都是**只读**。不要为了让代码通过而去改它们；
+  需要的符号在只读代码里不存在时，先查下方签名清单确认；确实没有就在允许范围内自己实现最小版本并写进 concerns，不要改只读文件。
+- 从 @rdw/shared 只能 import「packages/shared/src/index.ts 实际导出」的名字（见签名清单里该文件的内容），不要 import 子路径。
+- 时间一律注入 Clock（apps/api/src/common/clock，见签名清单）；不要自建时钟类，不要 new Date()/Date.now()。
+
+## 验收标准（DoD）
+- D1 规格第 9 节 DoD 全部满足　〔验证：审阅 + 测试〕
+- D2 规格第 7 节用例全部存在并通过　〔验证：组件测试检查〕
+- D3 lint/typecheck/test/build 通过　〔验证：pnpm lint && pnpm typecheck && pnpm test && pnpm build〕
+通用：pnpm lint/typecheck/test/build 全绿；无 any/@ts-ignore；无密钥；SQL 参数化；写入范围外零改动。
+
+## 允许写入范围
+- apps/web/src/views/projects/ProjectGantt.vue
+- apps/web/src/views/projects/ProjectGantt.spec.ts
+- apps/web/src/views/projects/GanttAdjustDialog.vue
+- apps/web/src/views/projects/GanttAdjustDialog.spec.ts
+- apps/web/src/views/projects/GanttPredecessorDialog.vue
+- apps/web/src/views/projects/GanttPredecessorDialog.spec.ts
+- apps/web/src/views/projects/gantt-mapping.ts
+- apps/web/src/views/projects/gantt-mapping.spec.ts
+- apps/web/src/api/projects.ts
+- apps/web/src/api/cycle-change.ts
+- apps/web/src/api/tasks.ts
+- apps/web/src/types/frappe-gantt.d.ts
+
+## 具体要求
+严格按 docs/specs/PRJ-06B.md 实现（product 角色按 pure-admin-thin 模板布局编写、总管已审核）。规格对已有代码的描述与上下文实际代码不一致时，以实际代码为准，在其基础上追加，不改已有行为与已有测试用例。Element Plus 已全量注册。测试里 vi.mock 的相对路径以测试文件所在目录为基准。script setup 组件经测试 wrapper.vm 调用 defineExpose 暴露的方法时，暴露对象会被自动解包，组件内部代码不受影响，但测试不要依赖暴露的模板 ref。禁止 window.prompt/window.confirm/window.alert。docs/runs/** 是流水线自己写的记录，不算超范围。只写允许范围内的文件。不要输出思考过程，只输出文件块。 注意：frappe-gantt 1.4.0 的样式必须继续用相对路径 import '../../../node_modules/frappe-gantt/dist/frappe-gantt.css'（包的 exports 没有导出 dist 路径），不要改回 'frappe-gantt/dist/frappe-gantt.css'。渲染甘特图前必须先把 loading 置 false 并 await nextTick，保证容器已渲染。apps/api 的既有失败和 apps/web 的 WorkTypesView 既有失败与本任务无关。
+
+## 现有代码签名清单（.d.ts，只读；类名、方法签名、导出名以此为准，不要凭记忆写）
+```ts
+// apps/web/src/api/ai.ts
+export interface AiProvider {
+    id: string;
+    name: string;
+    protocol: string;
+    baseUrl: string;
+    apiKey: string;
+    timeoutMs: number;
+    retries: number;
+    enabled: boolean;
+}
+export interface AiModel {
+    id: string;
+    providerId: string;
+    modelId: string;
+    capability: string;
+    contextWindow: number;
+    isDefault: boolean;
+}
+export interface AiRoute {
+    feature: string;
+    primaryModelId: string | null;
+    fallbackModelId: string | null;
+    enabled: boolean;
+}
+export interface AiProviderInput {
+    name: string;
+    protocol: string;
+    baseUrl: string;
+    apiKey?: string;
+    timeoutMs: number;
+    retries: number;
+    enabled?: boolean;
+}
+export interface AiTestResult {
+    success: boolean;
+    latencyMs: number;
+    message?: string;
+}
+export declare function listProviders(): Promise<AiProvider[]>;
+export declare function createProvider(input: AiProviderInput): Promise<AiProvider>;
+export declare function updateProvider(id: string, input: AiProviderInput): Promise<AiProvider>;
+export declare function testProvider(id: string): Promise<AiTestResult>;
+export declare function listModels(): Promise<AiModel[]>;
+export declare function listRoutes(): Promise<AiRoute[]>;
+export declare function updateRoute(feature: string, enabled: boolean): Promise<AiRoute>;
+
+// apps/web/src/api/auth.ts
+export interface LoginPayload {
+    username: string;
+    password: string;
+    remember?: boolean;
+}
+export interface LoginUser {
+    id: number;
+    username: string;
+    displayName: string;
+    mustChangePassword: boolean;
+}
+export interface LoginResponse {
+    user: LoginUser;
+    roles?: string[];
+}
+export interface MeResponse {
+    user: LoginUser;
+    roles?: string[];
+    permissions?: string[];
+    scopes?: Record<string, string>;
+}
+export declare function login(payload: LoginPayload): Promise<LoginResponse>;
+export declare function logout(): Promise<void>;
+export declare function getMe(): Promise<MeResponse>;
+
+// apps/web/src/api/calendar.ts
+export type CalendarKind = 'work' | 'rest' | 'adjust_work';
+export interface CalendarDay {
+    day: string;
+    kind: CalendarKind;
+    note?: string | null;
+}
+export interface CalendarMonth {
+    month: string;
+    days: CalendarDay[];
+}
+export interface CalendarCsvImportResult {
+    imported: number;
+    errors: Array<{
+        line: number;
+        message: string;
+    }>;
+}
+export declare function getCalendarMonth(month: string): Promise<CalendarMonth>;
+export declare function updateCalendarDay(day: string, kind: CalendarKind, note?: string): Promise<CalendarDay>;
+export declare function importCalendarCsv(file: File): Promise<CalendarCsvImportResult>;
+
+// apps/web/src/api/client.ts
+/** 统一 API 错误，携带后端错误码与请求 ID。 */
+export declare class ApiError extends Error {
+    readonly code: string;
+    readonly status: number;
+    readonly details: Record<string, unknown> | undefined;
+    readonly requestId: string | undefined;
+    constructor(params: {
+        code: string;
+        message: string;
+        status: number;
+        details?: Record<string, unknown>;
+        requestId?: string;
+    });
+}
+/** 替换 401 处理回调（测试用）。 */
+export declare function setOnUnauthorized(handler: () => void): void;
+/** 恢复默认 401 处理回调。 */
+export declare function resetOnUnauthorized(): void;
+type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
+export interface RequestOptions {
+    query?: Record<string, string | number | boolean | undefined | null>;
+    body?: unknown;
+    signal?: AbortSignal;
+}
+/** 唯一 HTTP 出口：所有请求经此发起。 */
+export declare function request<T>(method: HttpMethod, path: string, options?: RequestOptions): Promise<T>;
+export declare function get<T>(path: string, options?: RequestOptions): Promise<T>;
+export declare function post<T>(path: string, options?: RequestOptions): Promise<T>;
+export declare function put<T>(path: string, options?: RequestOptions): Promise<T>;
+/** multipart 上传：FormData 不设置 JSON Content-Type，其余错误处理与 request 一致。 */
+export declare function postForm<T>(path: string, formData: FormData): Promise<T>;
+export declare function patch<T>(path: string, options?: RequestOptions): Promise<T>;
+export declare function del<T>(path: string, options?: RequestOptions): Promise<T>;
+export {};
+
+// apps/web/src/api/content.ts
+export type ContentDemandStatus = 'draft' | 'submitted' | 'pooled' | 'rejected' | 'withdrawn' | 'claimed' | 'executing' | 'pending_review' | 'published' | 'confirmed';
+export type ContentDemandKind = 'ARTICLE' | 'VIDEO' | 'TUTORIAL' | 'CASE_STUDY' | 'WHITEPAPER' | 'OTHER';
+export interface ContentDemand {
+    id: number;
+    demandNo: string;
+    title: string;
+    audience: string | null;
+    expectedAt: string | null;
+    kind: ContentDemandKind;
+    refs: string[];
+    format: string | null;
+    submitterId: number;
+    status: ContentDemandStatus;
+    reviewerId: number | null;
+    claimerId: number | null;
+    taskId: number | null;
+    reviewResult: string | null;
+    reviewReason: string | null;
+    createdAt: string;
+    updatedAt: string;
+}
+export interface ContentDemandListParams {
+    page?: number;
+    pageSize?: number;
+    status?: string;
+    keyword?: string;
+}
+export interface ContentDemandListResponse {
+    items: ContentDemand[];
+    page: number;
+    pageSize: number;
+    total: number;
+}
+export interface ContentDemandInput {
+    title: string;
+    audience: string;
+    expectedAt: string;
+    kind: ContentDemandKind;
+    refs: string[];
+    format: string;
+}
+export interface ContentReviewInput {
+    result: 'approve' | 'reject';
+    reason: string;
+}
+export declare function listContentDemands(params?: ContentDemandListParams): Promise<ContentDemandListResponse>;
+export declare function getContentDemand(id: number): Promise<ContentDemand>;
+export declare function createContentDemand(data: ContentDemandInput): Promise<ContentDemand>;
+export declare function updateContentDemand(id: number, data: Partial<ContentDemandInput>): Promise<ContentDemand>;
+export declare function withdrawContentDemand(id: number): Promise<ContentDemand>;
+export declare function reviewContentDemand(id: number, data: ContentReviewInput): Promise<ContentDemand>;
+export declare function assignContentDemand(id: number, assigneeId: number): Promise<ContentDemand>;
+export declare function claimContentDemand(id: number): Promise<ContentDemand>;
+export declare function confirmPublishContentDemand(id: number): Promise<ContentDemand>;
+export declare function deleteContentDemand(id: number): Promise<void>;
+
+// apps/web/src/api/cycle-change.ts
+export type CycleChangeStatus = 'pending' | 'approved' | 'rejected';
+export interface CycleChangeRequest {
+    id: string;
+    taskId: string;
+    reason: string;
+    before: {
+        startDate: string;
+        dueDate: string;
+        planDays: number;
+    };
+    after: {
+        startDate: string;
+        dueDate: string;
+        planDays: number;
+    };
+    status: CycleChangeStatus;
+    countNo: number;
+    createdAt: string;
+}
+export declare function createCycleChangeRequest(taskId: string, payload: {
+    reason: string;
+    newStartDate?: string;
+    newDueDate?: string;
+    newPlanDays?: number;
+}): Promise<CycleChangeRequest>;
+export declare function getCycleChangeRequests(taskId: string): Promise<CycleChangeRequest[]>;
+
+// apps/web/src/api/dashboard.ts
+export interface DashboardMetric {
+    key: string;
+    label: string;
+    value: number | string;
+    unit?: string;
+    trend?: 'up' | 'down' | 'flat';
+}
+export interface TaskSummary {
+    id: number;
+    taskNo: string;
+    title: string;
+    status: string;
+    priority: string;
+    dueDate: string;
+    ownerName: string;
+}
+export interface DashboardData {
+    metrics: DashboardMetric[];
+    tasks: TaskSummary[];
+}
+export declare function getDashboard(month?: string): Promise<DashboardData>;
+export interface TeamLoad {
+    userId: number;
+    userName: string;
+    orgUnit: string;
+    capacity: number;
+    plannedDays: number;
+    loadRate: number;
+    wipCount: number;
+    overdueCount: number;
+}
+export declare function getTeamLoad(month?: string): Promise<TeamLoad[]>;
+
+// apps/web/src/api/evidence.ts
+export interface Evidence {
+    id: string;
+    taskId: string;
+    version: number;
+    text: string;
+    links: string[];
+    attachmentIds: string[];
+    submittedAt: string;
+    isLate: boolean;
+}
+export declare function submitEvidence(taskId: string, payload: {
+    text: string;
+    links?: string[];
+    attachmentIds?: string[];
+}): Promise<Evidence>;
+export declare function getEvidence(taskId: string): Promise<Evidence[]>;
+export declare function updateEvidence(taskId: string, evidenceId: string, payload: {
+    text: string;
+    links?: string[];
+    attachmentIds?: string[];
+}): Promise<Evidence>;
+
+// apps/web/src/api/init.ts
+export interface InitStatus {
+    initialized: boolean;
+    hint?: string;
+    baselineVersion?: string;
+    baselineKind?: string;
+    initializedAt?: string;
+    initializedBy?: string;
+}
+export declare function getInitStatus(): Promise<InitStatus>;
+export declare function runInit(): Promise<InitStatus>;
+export declare function resetBaseline(): Promise<InitStatus>;
+
+// apps/web/src/api/notifications.ts
+export interface NotificationItem {
+    id: string;
+    event: string;
+    title: string;
+    body: string;
+    link: string | null;
+    readAt: string | null;
+    createdAt: string;
+}
+export interface NotificationListResponse {
+    items: NotificationItem[];
+    page: number;
+    pageSize: number;
+    total: number;
+}
+export interface UnreadCountResponse {
+    count: number;
+}
+export declare function listNotifications(params?: {
+    page?: number;
+    pageSize?: number;
+}): Promise<NotificationListResponse>;
+export declare function markNotificationRead(id: string): Promise<void>;
+export declare function markAllNotificationsRead(): Promise<void>;
+export declare function getUnreadCount(): Promise<UnreadCountResponse>;
+
+// apps/web/src/api/org-units.ts
+export type OrgUnitType = 'team' | 'group';
+export interface OrgUnit {
+    id: number;
+    type: OrgUnitType;
+    name: string;
+    parentId: number | null;
+    leaderUserId: number | null;
+    leaderName: string | null;
+}
+export interface OrgUnitListResponse {
+    items: OrgUnit[];
+}
+export interface CreateOrgUnitInput {
+    type: OrgUnitType;
+    name: string;
+    parent_id?: number;
+    leader_user_id?: number;
+}
+export interface UpdateOrgUnitInput {
+    name?: string;
+    leader_user_id?: number | null;
+}
+export declare function listOrgUnits(): Promise<OrgUnitListResponse>;
+export declare function createOrgUnit(data: CreateOrgUnitInput): Promise<OrgUnit>;
+export declare function updateOrgUnit(id: number, data: UpdateOrgUnitInput): Promise<OrgUnit>;
+export declare function assignUserToOrgUnit(id: number, userId: number): Promise<void>;
+
+// apps/web/src/api/params.ts
+export interface ParamItem {
+    key: string;
+    label: string;
+    value: number | string;
+    unit?: string;
+    min?: number;
+    max?: number;
+    step?: number;
+    description?: string;
+    isWindow?: boolean;
+    editable?: boolean;
+}
+export interface ParamGroup {
+    key: string;
+    label: string;
+    params: ParamItem[];
+}
+export interface ParamsResponse {
+    effectiveMonth: string;
+    nextEffectiveMonth: string;
+    groups: ParamGroup[];
+}
+export interface UpdateParamsRequest {
+    changes: Array<{
+        key: string;
+        value: number | string;
+    }>;
+    reason: string;
+    confirm: boolean;
+}
+export declare function getParams(month?: string): Promise<ParamsResponse>;
+export declare function updateParams(payload: UpdateParamsRequest): Promise<{
+    versionNo: number;
+    effectiveMonth: string;
+}>;
+
+// apps/web/src/api/period.ts
+export interface PeriodInfo {
+    id: number;
+    month: string;
+    status: string;
+}
+export interface PeriodCreateResult extends PeriodInfo {
+    created: boolean;
+}
+export declare function getPeriodByMonth(month: string): Promise<PeriodInfo | null>;
+export declare function ensurePeriod(month: string): Promise<PeriodCreateResult>;
+
+// apps/web/src/api/plans.ts
+export type PlanStatus = 'draft' | 'confirmed' | 'locked';
+export interface PlanLoad {
+    capacity: number;
+    plannedDays: number;
+    loadRate: number;
+}
+export interface PlanTask {
+    id: number;
+    title: string;
+    category: string;
+    status: string;
+    planDays: number;
+}
+export interface Plan {
+    id: number | null;
+    month: string;
+    status: PlanStatus;
+    load: PlanLoad;
+    tasks: PlanTask[];
+}
+export declare function getMyPlan(month: string): Promise<Plan>;
+export declare function confirmPlan(month: string): Promise<unknown>;
+export declare function objectPlan(month: string, reason: string): Promise<unknown>;
+export interface TeamPlan {
+    id: number;
+    userId: number;
+    userName: string;
+    month: string;
+    status: PlanStatus;
+    plannedDays: number;
+    loadRatePercent: number;
+}
+export declare function getTeamPlans(month: string): Promise<TeamPlan[]>;
+export interface TeamPlanTask {
+    id: number;
+    taskNo: string;
+    title: string;
+    ownerName: string;
+    status: string;
+    planDays: number;
+    dueDate: string;
+}
+export declare function getPlanTasks(month: string): Promise<TeamPlanTask[]>;
+export declare function lockPlan(planId: number): Promise<unknown>;
+export interface PlanIssue {
+    code: string;
+    severity: string;
+    message: string;
+}
+export declare function validatePlan(planId: number): Promise<{
+    hardBlocks: PlanIssue[];
+    warnings: PlanIssue[];
+    infos: PlanIssue[];
+}>;
+
+// apps/web/src/api/points.ts
+export interface RealtimeScore {
+    settled: number;
+    confirmed: number;
+    pending: number;
+    estimatedMax: number;
+    estimatedTotal: number;
+}
+export interface CrossMonthItem {
+    taskNo: string;
+    title: string;
+    month: string;
+    prepaidPoints: number;
+    tailPoints: number;
+    settled: boolean;
+}
+export interface MyPoints {
+    a: number;
+    b: number;
+    c: number;
+    d: number;
+    total: number;
+    aRate: number | null;
+    aShare: number | null;
+    feedback: string;
+    planCaps: {
+        a: number;
+        b: number;
+        c: number;
+        d: number;
+    };
+    realtime: RealtimeScore;
+    kpiRaw?: number;
+    kpiCapped?: number;
+    kpiScore?: number;
+    grade?: string;
+    crossMonthItems?: CrossMonthItem[];
+}
+export interface MySettlementRow {
+    userId: number;
+    aPoints: number;
+    bPoints: number;
+    cPoints: number;
+    dPoints: number;
+    totalPoints: number;
+    aRate: number;
+    aShare: number;
+    feedback: string;
+    kpiRaw: number;
+    kpiCapped: number;
+    kpiScore: number;
+    ruleVersionNo: string;
+}
+export declare function getMyPoints(month?: string): Promise<MyPoints>;
+export declare function getMySettlement(month: string): Promise<MySettlementRow | null>;
+
+// apps/web/src/api/profile.ts
+export interface NotificationPrefs {
+    quietHoursEnabled: boolean;
+    quietStart: string | null;
+    quietEnd: string | null;
+    channels: {
+        inApp: boolean;
+        wecom: boolean;
+    };
+}
+export interface ProfileInfo {
+    id: number;
+    username: string;
+    displayName: string;
+    email: string | null;
+    phone: string | null;
+    primaryRoleId: number | null;
+    kpiRoleId: number | null;
+    orgUnitId: number | null;
+    wecomUserid: string | null;
+    status: string;
+    mustChangePassword: boolean;
+    notificationPrefs: NotificationPrefs;
+}
+export declare function getProfile(): Promise<ProfileInfo>;
+export declare function updateProfile(data: Partial<Pick<ProfileInfo, 'displayName' | 'email' | 'phone'>>): Promise<ProfileInfo>;
+export declare function changePassword(data: {
+    oldPassword: string;
+    newPassword: string;
+}): Promise<void>;
+export declare function getNotificationPrefs(): Promise<NotificationPrefs>;
+export declare function updateNotificationPrefs(data: NotificationPrefs): Promise<NotificationPrefs>;
+
+// apps/web/src/api/projects.ts
+export type ProjectStatus = 'active' | 'paused' | 'completed' | 'cancelled';
+export interface ProjectSummary {
+    id: number;
+    code: string;
+    name: string;
+    description: string;
+    difficulty: string;
+    priority: string;
+    status: ProjectStatus;
+    pm_id: number;
+    pm_name: string;
+    member_count: number;
+    task_total: number;
+    task_accepted: number;
+    progress: number;
+    plan_start: string | null;
+    plan_end: string | null;
+    can_manage: boolean;
+    show_points: boolean;
+}
+export interface ProjectMember {
+    user_id: number;
+    display_name: string;
+    member_role: 'member' | 'observer';
+    is_pm: boolean;
+    open_task_count: number;
+}
+export interface ProjectDetail extends ProjectSummary {
+    deliverables: Array<{
+        text: string;
+        done: boolean;
+    }>;
+    paused_at: string | null;
+    created_at: string;
+    members: ProjectMember[];
+}
+export declare function listProjects(params?: {
+    status?: string;
+    keyword?: string;
+}): Promise<ProjectSummary[]>;
+export declare function getProject(id: string | number): Promise<ProjectDetail>;
+export interface ProjectTask {
+    id: number;
+    task_no: string;
+    title: string;
+    category: string;
+    owner_id: number;
+    owner_name: string;
+    status: string;
+    progress: number;
+    start_date: string;
+    due_date: string;
+    plan_days: number;
+    fixed_points: number | null;
+    predecessor_task_id: number | null;
+    predecessor_lag_days: number;
+}
+export interface ProjectStatusLog {
+    id: number;
+    from_status: string;
+    to_status: string;
+    reason: string;
+    actor_id: number;
+    actor_name: string;
+    created_at: string;
+}
+export declare function listProjectTasks(id: string): Promise<{
+    items: ProjectTask[];
+}>;
+export declare function listProjectStatusLogs(id: string): Promise<{
+    items: ProjectStatusLog[];
+}>;
+export interface ProjectDeliverable {
+    text: string;
+    done: boolean;
+}
+export type ProjectDifficulty = 'S' | 'M' | 'L' | 'XL';
+export type ProjectPriority = 'P0' | 'P1' | 'P2' | 'P3';
+export interface MemberOption {
+    id: number;
+    display_name: string;
+}
+export interface ProjectCreatePayload {
+    name: string;
+    description?: string;
+    difficulty?: ProjectDifficulty;
+    priority?: ProjectPriority;
+    pm_id: number;
+    member_ids?: number[];
+    deliverables?: string[];
+}
+export interface ProjectUpdatePayload {
+    name?: string;
+    description?: string;
+    difficulty?: ProjectDifficulty;
+    priority?: ProjectPriority;
+    deliverables?: ProjectDeliverable[];
+    pm_id?: number;
+}
+export declare function listMemberOptions(): Promise<MemberOption[]>;
+export declare function createProject(payload: ProjectCreatePayload): Promise<ProjectDetail>;
+export declare function updateProject(id: number, payload: ProjectUpdatePayload): Promise<ProjectDetail>;
+export interface AddProjectMemberPayload {
+    user_id: number;
+    member_role?: 'member' | 'observer';
+}
+export interface ProjectStatusResult {
+    project: ProjectDetail;
+    shifted_task_ids?: number[];
+    needs_manual_adjust?: number[];
+    shift_workdays?: number;
+    cancelled_task_ids?: number[];
+}
+export declare function deleteProject(id: number): Promise<void>;
+export declare function addProjectMember(id: number, payload: AddProjectMemberPayload): Promise<ProjectDetail>;
+export declare function removeProjectMember(id: number, userId: number): Promise<void>;
+export declare function completeProject(id: number, reason?: string): Promise<ProjectDetail>;
+export declare function reopenProject(id: number, reason: string): Promise<ProjectDetail>;
+export declare function pauseProject(id: number, reason: string): Promise<ProjectDetail>;
+export declare function resumeProject(id: number, reason: string): Promise<ProjectStatusResult>;
+export declare function cancelProject(id: number, reason: string): Promise<ProjectStatusResult>;
+export interface ProjectGanttTask {
+    id: number;
+    task_no: string;
+    title: string;
+    owner_id: number;
+    owner_name: string;
+    status: string;
+    progress: number;
+    start_date: string;
+    due_date: string;
+    predecessor_task_id: number | null;
+    predecessor_lag_days: number;
+}
+export interface ProjectGanttResponse {
+    project: {
+        id: number;
+        code: string;
+        name: string;
+        status: string;
+    };
+    can_manage: boolean;
+    tasks: ProjectGanttTask[];
+}
+export declare function getProjectGantt(projectId: string | number): Promise<ProjectGanttResponse>;
+
+// apps/web/src/api/roles.ts
+export type RoleDataScope = 'self' | 'group' | 'team' | 'related' | 'all';
+export interface Role {
+    id: number;
+    code: string;
+    name: string;
+    description: string | null;
+    dataScope: RoleDataScope;
+    isDefault: boolean;
+    isImmutable: boolean;
+    isActive: boolean;
+    permissions: string[];
+}
+export interface RoleListResponse {
+    items: Role[];
+    page: number;
+    pageSize: number;
+    total: number;
+}
+export interface CreateRoleInput {
+    code: string;
+    name: string;
+    description: string;
+    data_scope: RoleDataScope;
+    permissions: string[];
+}
+export interface UpdateRoleInput {
+    name?: string;
+    description?: string;
+    data_scope?: RoleDataScope;
+    permissions?: string[];
+}
+export declare function getRoles(): Promise<Role[]>;
+export declare function getRole(id: number): Promise<Role>;
+export declare function createRole(data: CreateRoleInput): Promise<Role>;
+export declare function updateRole(id: number, data: UpdateRoleInput): Promise<Role>;
+export declare function resetRole(id: number): Promise<Role>;
+export declare function deleteRole(id: number): Promise<void>;
+
+// apps/web/src/api/routes.ts
+export type AsyncRoutesResult = {
+    success: boolean;
+    data: Array<unknown>;
+};
+/** 静态路由已由模板自动扫描接入，后端动态路由接口不再使用。 */
+export declare const getAsyncRoutes: () => Promise<AsyncRoutesResult>;
+
+// apps/web/src/api/settlement.ts
+export type SettlementStatus = 'draft' | 'published';
+export interface SettlementBatch {
+    id: number;
+    periodId: number;
+    status: SettlementStatus;
+    version: number;
+    publishedBy: number | null;
+    publishedAt: string | null;
+    createdAt: string;
+}
+export interface SettlementRow {
+    id: number;
+    batchId: number;
+    userId: number;
+    aPoints: number;
+    bPoints: number;
+    cPoints: number;
+    dPoints: number;
+    totalPoints: number;
+    aRate: number;
+    aShare: number;
+    feedback: string;
+    kpiRaw: number;
+    kpiCapped: number;
+    kpiScore: number;
+    ruleVersionNo: string;
+}
+export declare function getSettlement(periodId: number): Promise<{
+    batch: SettlementBatch;
+    rows: SettlementRow[];
+}>;
+export declare function generateDraft(periodId: number): Promise<unknown>;
+export declare function checkSettlement(periodId: number): Promise<{
+    blocked: boolean;
+    reason?: string;
+    unacceptedCount?: number;
+}>;
+export declare function publishSettlement(periodId: number): Promise<unknown>;
+export declare function createNewVersion(periodId: number): Promise<unknown>;
+
+// apps/web/src/api/suggestions.ts
+export type SuggestionSource = 'rule' | 'ai';
+export type SuggestionAction = 'goto' | 'later' | 'snooze_week' | 'ignore';
+export type SuggestionPriority = 'P0' | 'P1' | 'P2' | 'P3';
+export interface Suggestion {
+    id: string;
+    source: SuggestionSource;
+    ruleCode: string;
+    title: string;
+    detail: string;
+    confidence: number;
+    priority: SuggestionPriority;
+    expectedPoints: number;
+    createdAt: string;
+    link?: string;
+}
+export declare function listSuggestions(): Promise<Suggestion[]>;
+export declare function actOnSuggestion(id: string, action: SuggestionAction): Promise<void>;
+
+// apps/web/src/api/support.ts
+export type SupportTicketStatus = 'pending_evaluation' | 'claimed' | 'processing' | 'pending_rd_acceptance' | 'pending_review' | 'closed' | 'cancelled';
+export type SupportTicketPriority = 'P0' | 'P1' | 'P2' | 'P3';
+export type SupportTicketTier = 'S1' | 'S2' | 'S2L' | 'PROJECT';
+export interface SupportTicket {
+    id: string;
+    ticketNo: string;
+    title: string;
+    customer: string;
+    model: string | null;
+    fwVersion: string | null;
+    issue: string;
+    repro: string | null;
+    expectedAt: string | null;
+    contact: string | null;
+    priority: SupportTicketPriority;
+    tier: SupportTicketTier;
+    status: SupportTicketStatus;
+    tierStatus?: string | null;
+    submitterId?: number;
+    assigneeId?: number | null;
+    rootCause?: string | null;
+    action?: string | null;
+    verification?: string | null;
+    isInternal?: boolean;
+    isDuplicate?: boolean;
+    confirmedAt?: string | null;
+    submitterName: string;
+    createdAt: string;
+    updatedAt: string;
+}
+export interface CreateSupportTicketInput {
+    customer: string;
+    model: string;
+    fw_version: string;
+    issue: string;
+    repro: string;
+    expected_at: string;
+    contact: string;
+    priority: SupportTicketPriority;
+    tier: 'S1' | 'S2' | 'S2L' | 'project';
+}
+export interface SupportTicketListParams {
+    page?: number;
+    pageSize?: number;
+    status?: string;
+    priority?: string;
+    tier?: string;
+    keyword?: string;
+    scope?: 'mine' | 'all';
+}
+export interface SupportTicketListResponse {
+    items: SupportTicket[];
+    page: number;
+    pageSize: number;
+    total: number;
+}
+export declare function listSupportTickets(params?: SupportTicketListParams): Promise<SupportTicketListResponse>;
+export declare function getSupportTicket(id: string): Promise<SupportTicket>;
+export declare function createSupportTicket(input: CreateSupportTicketInput): Promise<SupportTicket>;
+export interface SupportEvent {
+    id: number;
+    ticketId: number;
+    eventType: string;
+    fromStatus: string | null;
+    toStatus: string;
+    operatorId: number;
+    note: string | null;
+    createdAt: string;
+}
+export declare function getSupportEvents(id: string): Promise<SupportEvent[]>;
+export type SupportTransitionTarget = 'pending_evaluation' | 'claimed' | 'processing' | 'pending_rd_acceptance' | 'pending_review' | 'closed' | 'cancelled';
+export declare function transitionTicket(id: string, to: SupportTransitionTarget, note?: string): Promise<unknown>;
+export declare function claimSupportTicket(id: string): Promise<unknown>;
+export declare function startSupportTicket(id: string): Promise<unknown>;
+export declare function submitSupportAcceptance(id: string, evidence: {
+    rootCause: string;
+    action: string;
+    verification: string;
+}): Promise<unknown>;
+export declare function approveTier(id: string, approve: boolean, reason?: string): Promise<unknown>;
+export declare function confirmSupportTicket(id: string): Promise<unknown>;
+export declare function reopenSupportTicket(id: string, reason: string): Promise<unknown>;
+export declare function evaluateTier(id: string, tier?: 'S1' | 'S2' | 'S2L'): Promise<unknown>;
+
+// apps/web/src/api/tasks.ts
+export interface Task {
+    id: number;
+    taskNo: string;
+    title: string;
+    status: string;
+    priority: string;
+    dueDate: string;
+    progress: number;
+    category: string;
+    planDays: number;
+    ownerName: string;
+    periodMonth: string;
+}
+export interface TaskListParams {
+    page?: number;
+    pageSize?: number;
+    sort?: string;
+    status?: string;
+    month?: string;
+}
+export interface TaskOwnerOption {
+    id: number;
+    displayName: string;
+    orgUnitName: string | null;
+    roles: string[];
+}
+export interface TaskDetail extends Task {
+    ownerId: number;
+    startDate: string;
+    fixedPoints: number;
+    isCrossMonth: boolean;
+    dod?: Array<{
+        name: string;
+        criteria: string;
+        evidence: string;
+    }>;
+    monthAllocs?: Array<{
+        month: string;
+        planDays: number;
+        prepaidPoints: number;
+    }>;
+    blockedReason?: string;
+    blockedFollowUpDate?: string;
+}
+export declare function listMyTasks(params?: TaskListParams): Promise<{
+    items: Task[];
+    page: number;
+    pageSize: number;
+    total: number;
+}>;
+export declare function listTasks(params?: TaskListParams & {
+    owner?: 'me' | 'all';
+}): Promise<{
+    items: Task[];
+    page: number;
+    pageSize: number;
+    total: number;
+}>;
+export declare function getTask(id: string): Promise<Task>;
+export declare function getTaskDetail(id: string): Promise<TaskDetail>;
+export declare function updateProgress(id: string, progress: number): Promise<Task>;
+export declare function transitionTask(id: string, to: string, reason?: string): Promise<Task>;
+export declare function blockTask(id: string, reason: string, followUpDate: string): Promise<Task>;
+export declare function unblockTask(id: string): Promise<Task>;
+export declare function submitForAcceptance(id: string): Promise<Task>;
+export declare function listOwnerOptions(): Promise<TaskOwnerOption[]>;
+export interface CreateTaskInput {
+    title: string;
+    category: string;
+    workTypeCode: string;
+    priority: string;
+    ownerId: number;
+    startDate: string;
+    dueDate: string;
+    planDays: number;
+    dod: Array<{
+        deliverable: string;
+        criteria: string;
+        evidenceReq: string;
+    }>;
+    isCrossMonth: boolean;
+    monthAllocs?: Array<{
+        month: string;
+        planDays: number;
+    }>;
+}
+export declare function createTask(input: CreateTaskInput): Promise<Task>;
+
+// apps/web/src/api/user.ts
+export type UserResult = {
+    success: boolean;
+    data: {
+        /** 头像 */
+        avatar: string;
+        /** 用户名 */
+        username: string;
+        /** 昵称 */
+        nickname: string;
+        /** 当前登录用户的角色 */
+        roles: Array<string>;
+        /** 按钮级别权限 */
+        permissions: Array<string>;
+        /** `token` */
+        accessToken: string;
+        /** 用于调用刷新`accessToken`的接口时所需的`token` */
+        refreshToken: string;
+        /** `accessToken`的过期时间（格式'xxxx/xx/xx xx:xx:xx'） */
+        expires: Date;
+    };
+};
+export type RefreshTokenResult = {
+    success: boolean;
+    data: {
+        /** `token` */
+        accessToken: string;
+        /** 用于调用刷新`accessToken`的接口时所需的`token` */
+        refreshToken: string;
+        /** `accessToken`的过期时间（格式'xxxx/xx/xx xx:xx:xx'） */
+        expires: Date;
+    };
+};
+
+// apps/web/src/api/users.ts
+export interface User {
+    id: number;
+    username: string;
+    displayName: string;
+    email: string | null;
+    phone: string | null;
+    status: 'active' | 'disabled';
+    primaryRoleId: number | null;
+    primaryRoleCode: string | null;
+    kpiRoleId: number | null;
+    kpiRoleCode: string | null;
+    orgUnitId: number | null;
+    orgUnitName: string | null;
+    wecomUserid: string | null;
+    mustChangePassword: boolean;
+    createdAt: string;
+}
+export interface UserListParams {
+    page?: number;
+    pageSize?: number;
+    keyword?: string;
+    status?: string;
+}
+export interface UserListResponse {
+    items: User[];
+    page: number;
+    pageSize: number;
+    total: number;
+}
+export interface CreateUserInput {
+    username: string;
+    display_name: string;
+    email?: string;
+    phone?: string;
+    password: string;
+    primary_role_id: number;
+    kpi_role_id?: number;
+    org_unit_id?: number;
+    wecom_userid?: string;
+}
+export interface UpdateUserInput {
+    display_name?: string;
+    email?: string | null;
+    phone?: string | null;
+    primary_role_id?: number;
+    kpi_role_id?: number | null;
+    org_unit_id?: number | null;
+    wecom_userid?: string | null;
+    status?: 'active' | 'disabled';
+}
+export declare function listUsers(params?: UserListParams): Promise<UserListResponse>;
+export declare function getUser(id: number): Promise<User>;
+export declare function createUser(data: CreateUserInput): Promise<User>;
+export declare function updateUser(id: number, data: UpdateUserInput): Promise<User>;
+export declare function setUserStatus(id: number, status: 'active' | 'disabled'): Promise<User>;
+export declare function resetUserPassword(id: number): Promise<{
+    temporaryPassword: string;
+}>;
+
+// apps/web/src/api/work-types.ts
+export interface DodTemplateItem {
+    deliverable: string;
+    criteria: string;
+    evidenceReq: string;
+}
+export interface WorkType {
+    id: number;
+    code: string;
+    name: string;
+    category: string;
+    fixedPoints: number;
+    defaultDays: number;
+    acceptMode: string;
+    dodTemplate: DodTemplateItem[];
+    isSystem?: boolean;
+    isActive?: boolean;
+}
+export declare function listWorkTypes(): Promise<WorkType[]>;
+export declare function listWorkTypeOptions(): Promise<WorkType[]>;
+export interface CreateWorkTypeInput {
+    code: string;
+    category: string;
+    name: string;
+    fixedPoints: number;
+    defaultDays: number;
+    acceptMode: string;
+}
+export declare function createWorkType(data: CreateWorkTypeInput): Promise<WorkType>;
+export interface UpdateWorkTypeInput {
+    name?: string;
+    fixedPoints?: number;
+    defaultDays?: number;
+    acceptMode?: string;
+    isActive?: boolean;
+}
+export declare function updateWorkType(id: number, data: UpdateWorkTypeInput): Promise<WorkType>;
+export declare function deleteWorkType(id: number): Promise<void>;
+
+// apps/web/src/components/ReAuth/index.ts
+declare const Auth: import("vue").DefineComponent<import("vue").ExtractPropTypes<{
+    value: {
+        type: any;
+        default: any[];
+    };
+}>, () => JSX.Element, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {}, string, import("vue").PublicProps, Readonly<import("vue").ExtractPropTypes<{
+    value: {
+        type: any;
+        default: any[];
+    };
+}>> & Readonly<{}>, {
+    value: any;
+}, {}, {}, {}, string, import("vue").ComponentProvideOptions, true, {}, any>;
+export { Auth };
+
+// apps/web/src/components/ReAuth/src/auth.tsx
+declare const _default: import("vue").DefineComponent<import("vue").ExtractPropTypes<{
+    value: {
+        type: any;
+        default: any[];
+    };
+}>, () => JSX.Element, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {}, string, import("vue").PublicProps, Readonly<import("vue").ExtractPropTypes<{
+    value: {
+        type: any;
+        default: any[];
+    };
+}>> & Readonly<{}>, {
+    value: any;
+}, {}, {}, {}, string, import("vue").ComponentProvideOptions, true, {}, any>;
+export default _default;
+
+// apps/web/src/components/ReCol/index.ts
+declare const _default: import("vue").DefineComponent<import("vue").ExtractPropTypes<{
+    value: {
+        type: NumberConstructor;
+        default: number;
+    };
+}>, {}, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {}, string, import("vue").PublicProps, Readonly<import("vue").ExtractPropTypes<{
+    value: {
+        type: NumberConstructor;
+        default: number;
+    };
+}>> & Readonly<{}>, {
+    value: number;
+}, {}, {}, {}, string, import("vue").ComponentProvideOptions, true, {}, any>;
+export default _default;
+
+// apps/web/src/components/ReDialog/type.ts
+import type { CSSProperties, VNode, Component } from "vue";
+type DoneFn = (cancel?: boolean) => void;
+type EventType = "open" | "close" | "openAutoFocus" | "closeAutoFocus" | "fullscreenCallBack";
+type ArgsType = {
+    /** `cancel` 点击取消按钮、`sure` 点击确定按钮、`close` 点击右上角关闭按钮或空白页或按下了esc键 */
+    command: "cancel" | "sure" | "close";
+};
+type ButtonType = "primary" | "success" | "warning" | "danger" | "info" | "text";
+/** https://element-plus.org/zh-CN/component/dialog.html#attributes */
+type DialogProps = {
+    /** `Dialog` 的显示与隐藏 */
+    visible?: boolean;
+    /** `Dialog` 的标题 */
+    title?: string;
+    /** `Dialog` 的宽度，默认 `50%` */
+    width?: string | number;
+    /** 是否为全屏 `Dialog`（会一直处于全屏状态，除非弹框关闭），默认 `false`，`fullscreen` 和 `fullscreenIcon` 都传时只有 `fullscreen` 会生效 */
+    fullscreen?: boolean;
+    /** 是否显示全屏操作图标，默认 `false`，`fullscreen` 和 `fullscreenIcon` 都传时只有 `fullscreen` 会生效 */
+    fullscreenIcon?: boolean;
+    /** `Dialog CSS` 中的 `margin-top` 值，默认 `15vh` */
+    top?: string;
+    /** 是否需要遮罩层，默认 `true` */
+    modal?: boolean;
+    /** `Dialog` 自身是否插入至 `body` 元素上。嵌套的 `Dialog` 必须指定该属性并赋值为 `true`，默认 `false` */
+    appendToBody?: boolean;
+    /** 是否在 `Dialog` 出现时将 `body` 滚动锁定，默认 `true` */
+    lockScroll?: boolean;
+    /** `Dialog` 的自定义类名 */
+    class?: string;
+    /** `Dialog` 的自定义样式 */
+    style?: CSSProperties;
+    /** `Dialog` 打开的延时时间，单位毫秒，默认 `0` */
+    openDelay?: number;
+    /** `Dialog` 关闭的延时时间，单位毫秒，默认 `0` */
+    closeDelay?: number;
+    /** 是否可以通过点击 `modal` 关闭 `Dialog`，默认 `true` */
+    closeOnClickModal?: boolean;
+    /** 是否可以通过按下 `ESC` 关闭 `Dialog`，默认 `true` */
+    closeOnPressEscape?: boolean;
+    /** 是否显示关闭按钮，默认 `true` */
+    showClose?: boolean;
+    /** 关闭前的回调，会暂停 `Dialog` 的关闭. 回调函数内执行 `done` 参数方法的时候才是真正关闭对话框的时候 */
+    beforeClose?: (done: DoneFn) => void;
+    /** 为 `Dialog` 启用可拖拽功能，默认 `false` */
+    draggable?: boolean;
+    /** 是否让 `Dialog` 的 `header` 和 `footer` 部分居中排列，默认 `false` */
+    center?: boolean;
+    /** 是否水平垂直对齐对话框，默认 `false` */
+    alignCenter?: boolean;
+    /** 当关闭 `Dialog` 时，销毁其中的元素，默认 `false` */
+    destroyOnClose?: boolean;
+};
+type Popconfirm = {
+    /** 标题 */
+    title?: string;
+    /** 确定按钮文字 */
+    confirmButtonText?: string;
+    /** 取消按钮文字 */
+    cancelButtonText?: string;
+    /** 确定按钮类型，默认 `primary` */
+    confirmButtonType?: ButtonType;
+    /** 取消按钮类型，默认 `text` */
+    cancelButtonType?: ButtonType;
+    /** 自定义图标，默认 `QuestionFilled` */
+    icon?: string | Component;
+    /** `Icon` 颜色，默认 `#f90` */
+    iconColor?: string;
+    /** 是否隐藏 `Icon`，默认 `false` */
+    hideIcon?: boolean;
+    /** 关闭时的延迟，默认 `200` */
+    hideAfter?: number;
+    /** 是否将 `popover` 的下拉列表插入至 `body` 元素，默认 `true` */
+    teleported?: boolean;
+    /** 当 `popover` 组件长时间不触发且 `persistent` 属性设置为 `false` 时, `popover` 将会被删除，默认 `false` */
+    persistent?: boolean;
+    /** 弹层宽度，最小宽度 `150px`，默认 `150` */
+    width?: string | number;
+};
+type BtnClickDialog = {
+    options?: DialogOptions;
+    index?: number;
+};
+type BtnClickButton = {
+    btn?: ButtonProps;
+    index?: number;
+};
+/** https://element-plus.org/zh-CN/component/button.html#button-attributes */
+type ButtonProps = {
+    /** 按钮文字 */
+    label: string;
+    /** 按钮尺寸 */
+    size?: "large" | "default" | "small";
+    /** 按钮类型 */
+    type?: "primary" | "success" | "warning" | "danger" | "info";
+    /** 是否为朴素按钮，默认 `false` */
+    plain?: boolean;
+    /** 是否为文字按钮，默认 `false` */
+    text?: boolean;
+    /** 是否显示文字按钮背景颜色，默认 `false` */
+    bg?: boolean;
+    /** 是否为链接按钮，默认 `false` */
+    link?: boolean;
+    /** 是否为圆角按钮，默认 `false` */
+    round?: boolean;
+    /** 是否为圆形按钮，默认 `false` */
+    circle?: boolean;
+    /** 确定按钮的 `Popconfirm` 气泡确认框相关配置 */
+    popconfirm?: Popconfirm;
+    /** 是否为加载中状态，默认 `false` */
+    loading?: boolean;
+    /** 自定义加载中状态图标组件 */
+    loadingIcon?: string | Component;
+    /** 按钮是否为禁用状态，默认 `false` */
+    disabled?: boolean;
+    /** 图标组件 */
+    icon?: string | Component;
+    /** 是否开启原生 `autofocus` 属性，默认 `false` */
+    autofocus?: boolean;
+    /** 原生 `type` 属性，默认 `button` */
+    nativeType?: "button" | "submit" | "reset";
+    /** 自动在两个中文字符之间插入空格 */
+    autoInsertSpace?: boolean;
+    /** 自定义按钮颜色, 并自动计算 `hover` 和 `active` 触发后的颜色 */
+    color?: string;
+    /** `dark` 模式, 意味着自动设置 `color` 为 `dark` 模式的颜色，默认 `false` */
+    dark?: boolean;
+    /** 自定义元素标签 */
+    tag?: string | Component;
+    /** 点击按钮后触发的回调 */
+    btnClick?: ({ dialog, button }: {
+        /** 当前 `Dialog` 信息 */
+        dialog: BtnClickDialog;
+        /** 当前 `button` 信息 */
+        button: BtnClickButton;
+    }) => void;
+};
+interface DialogOptions extends DialogProps {
+    /** 内容区组件的 `props`，可通过 `defineProps` 接收 */
+    props?: any;
+    /** 是否隐藏 `Dialog` 按钮操作区的内容 */
+    hideFooter?: boolean;
+    /** 确定按钮的 `Popconfirm` 气泡确认框相关配置 */
+    popconfirm?: Popconfirm;
+    /** 点击确定按钮后是否开启 `loading` 加载动画 */
+    sureBtnLoading?: boolean;
+    /**
+     * @description 自定义对话框标题的内容渲染器
+     * @see {@link https://element-plus.org/zh-CN/component/dialog.html#%E8%87%AA%E5%AE%9A%E4%B9%89%E5%A4%B4%E9%83%A8}
+     */
+    headerRenderer?: ({ close, titleId, titleClass }: {
+        close: Function;
+        titleId: string;
+        titleClass: string;
+    }) => VNode | Component;
+    /** 自定义内容渲染器 */
+    contentRenderer?: ({ options, index }: {
+        options: DialogOptions;
+        index: number;
+    }) => VNode | Component;
+    /** 自定义按钮操作区的内容渲染器，会覆盖`footerButtons`以及默认的 `取消` 和 `确定` 按钮 */
+    footerRenderer?: ({ options, index }: {
+        options: DialogOptions;
+        index: number;
+    }) => VNode | Component;
+    /** 自定义底部按钮操作 */
+    footerButtons?: Array<ButtonProps>;
+    /** `Dialog` 打开后的回调 */
+    open?: ({ options, index }: {
+        options: DialogOptions;
+        index: number;
+    }) => void;
+    /** `Dialog` 关闭后的回调（只有点击右上角关闭按钮或空白页或按下了esc键关闭页面时才会触发） */
+    close?: ({ options, index }: {
+        options: DialogOptions;
+        index: number;
+    }) => void;
+    /** `Dialog` 关闭后的回调。 `args` 返回的 `command` 值解析：`cancel` 点击取消按钮、`sure` 点击确定按钮、`close` 点击右上角关闭按钮或空白页或按下了esc键  */
+    closeCallBack?: ({ options, index, args }: {
+        options: DialogOptions;
+        index: number;
+        args: any;
+    }) => void;
+    /** 点击全屏按钮时的回调 */
+    fullscreenCallBack?: ({ options, index }: {
+        options: DialogOptions;
+        index: number;
+    }) => void;
+    /** 输入焦点聚焦在 `Dialog` 内容时的回调 */
+    openAutoFocus?: ({ options, index }: {
+        options: DialogOptions;
+        index: number;
+    }) => void;
+    /** 输入焦点从 `Dialog` 内容失焦时的回调 */
+    closeAutoFocus?: ({ options, index }: {
+        options: DialogOptions;
+        index: number;
+    }) => void;
+    /** 点击底部取消按钮的回调，会暂停 `Dialog` 的关闭. 回调函数内执行 `done` 参数方法的时候才是真正关闭对话框的时候 */
+    beforeCancel?: (done: Function, { options, index }: {
+        options: DialogOptions;
+        index: number;
+    }) => void;
+    /** 点击底部确定按钮的回调，会暂停 `Dialog` 的关闭. 回调函数内执行 `done` 参数方法的时候才是真正关闭对话框的时候 */
+    beforeSure?: (done: Function, { options, index, closeLoading }: {
+        options: DialogOptions;
+        index: number;
+        /** 关闭确定按钮的 `loading` 加载动画 */
+        closeLoading: Function;
+    }) => void;
+}
+export type { EventType, ArgsType, DialogProps, ButtonProps, DialogOptions };
+
+// apps/web/src/components/ReIcon/index.ts
+/** 本地图标组件 */
+declare const IconifyIconOffline: import("vue").DefineComponent<import("vue").ExtractPropTypes<{
+    icon: {
+        default: any;
+    };
+}>, {}, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {}, string, import("vue").PublicProps, Readonly<import("vue").ExtractPropTypes<{
+    icon: {
+        default: any;
+    };
+}>> & Readonly<{}>, {
+    icon: unknown;
+}, {}, {
+    IconifyIcon: import("vue").DefineComponent<import("@iconify/vue/dist/offline.js").IconProps, {}, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {}, string, import("vue").PublicProps, Readonly<import("@iconify/vue/dist/offline.js").IconProps> & Readonly<{}>, {}, {}, {}, {}, string, import("vue").ComponentProvideOptions, false, {}, any>;
+}, {}, string, import("vue").ComponentProvideOptions, true, {}, any>;
+/** 在线图标组件 */
+declare const IconifyIconOnline: import("vue").DefineComponent<import("vue").ExtractPropTypes<{
+    icon: {
+        type: StringConstructor;
+        default: string;
+    };
+}>, {}, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {}, string, import("vue").PublicProps, Readonly<import("vue").ExtractPropTypes<{
+    icon: {
+        type: StringConstructor;
+        default: string;
+    };
+}>> & Readonly<{}>, {
+    icon: string;
+}, {}, {
+    IconifyIcon: import("vue").DefineComponent<import("@iconify/vue/dist/iconify.js").IconProps, {}, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {}, string, import("vue").PublicProps, Readonly<import("@iconify/vue/dist/iconify.js").IconProps> & Readonly<{}>, {}, {}, {}, {}, string, import("vue").ComponentProvideOptions, false, {}, any>;
+}, {}, string, import("vue").ComponentProvideOptions, true, {}, any>;
+/** `iconfont`组件 */
+declare const FontIcon: import("vue").DefineComponent<import("vue").ExtractPropTypes<{
+    icon: {
+        type: StringConstructor;
+        default: string;
+    };
+}>, {}, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {}, string, import("vue").PublicProps, Readonly<import("vue").ExtractPropTypes<{
+    icon: {
+        type: StringConstructor;
+        default: string;
+    };
+}>> & Readonly<{}>, {
+    icon: string;
+}, {}, {}, {}, string, import("vue").ComponentProvideOptions, true, {}, any>;
+export { IconifyIconOffline, IconifyIconOnline, FontIcon };
+
+// apps/web/src/components/ReIcon/src/hooks.ts
+import type { iconType } from "./types";
+import { type Component } from "vue";
+/**
+ * 支持 `iconfont`、自定义 `svg` 以及 `iconify` 中所有的图标
+ * @see 点击查看文档图标篇 {@link https://pure-admin.cn/pages/icon/}
+ * @param icon 必传 图标
+ * @param attrs 可选 iconType 属性
+ * @returns Component
+ */
+export declare function useRenderIcon(icon: any, attrs?: iconType): Component;
+
+// apps/web/src/components/ReIcon/src/iconfont.ts
+declare const _default: import("vue").DefineComponent<import("vue").ExtractPropTypes<{
+    icon: {
+        type: StringConstructor;
+        default: string;
+    };
+}>, {}, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {}, string, import("vue").PublicProps, Readonly<import("vue").ExtractPropTypes<{
+    icon: {
+        type: StringConstructor;
+        default: string;
+    };
+}>> & Readonly<{}>, {
+    icon: string;
+}, {}, {}, {}, string, import("vue").ComponentProvideOptions, true, {}, any>;
+export default _default;
+
+// apps/web/src/components/ReIcon/src/iconifyIconOffline.ts
+declare const _default: import("vue").DefineComponent<import("vue").ExtractPropTypes<{
+    icon: {
+        default: any;
+    };
+}>, {}, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {}, string, import("vue").PublicProps, Readonly<import("vue").ExtractPropTypes<{
+    icon: {
+        default: any;
+    };
+}>> & Readonly<{}>, {
+    icon: unknown;
+}, {}, {
+    IconifyIcon: import("vue").DefineComponent<import("@iconify/vue/dist/offline.js").IconProps, {}, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {}, string, import("vue").PublicProps, Readonly<import("@iconify/vue/dist/offline.js").IconProps> & Readonly<{}>, {}, {}, {}, {}, string, import("vue").ComponentProvideOptions, false, {}, any>;
+}, {}, string, import("vue").ComponentProvideOptions, true, {}, any>;
+export default _default;
+
+// apps/web/src/components/ReIcon/src/iconifyIconOnline.ts
+declare const _default: import("vue").DefineComponent<import("vue").ExtractPropTypes<{
+    icon: {
+        type: StringConstructor;
+        default: string;
+    };
+}>, {}, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {}, string, import("vue").PublicProps, Readonly<import("vue").ExtractPropTypes<{
+    icon: {
+        type: StringConstructor;
+        default: string;
+    };
+}>> & Readonly<{}>, {
+    icon: string;
+}, {}, {
+    IconifyIcon: import("vue").DefineComponent<import("@iconify/vue/dist/iconify.js").IconProps, {}, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {}, string, import("vue").PublicProps, Readonly<import("@iconify/vue/dist/iconify.js").IconProps> & Readonly<{}>, {}, {}, {}, {}, string, import("vue").ComponentProvideOptions, false, {}, any>;
+}, {}, string, import("vue").ComponentProvideOptions, true, {}, any>;
+export default _default;
+
+// apps/web/src/components/ReIcon/src/types.ts
+export interface iconType {
+    inline?: boolean;
+    width?: string | number;
+    height?: string | number;
+    horizontalFlip?: boolean;
+    verticalFlip?: boolean;
+    flip?: string;
+    rotate?: number | string;
+    color?: string;
+    horizontalAlign?: boolean;
+    verticalAlign?: boolean;
+    align?: string;
+    onLoad?: Function;
+    includes?: Function;
+    fill?: string;
+    style?: object;
+}
+
+// apps/web/src/components/RePerms/index.ts
+declare const Perms: import("vue").DefineComponent<import("vue").ExtractPropTypes<{
+    value: {
+        type: any;
+        default: any[];
+    };
+}>, () => JSX.Element, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {}, string, import("vue").PublicProps, Readonly<import("vue").ExtractPropTypes<{
+    value: {
+        type: any;
+        default: any[];
+    };
+}>> & Readonly<{}>, {
+    value: any;
+}, {}, {}, {}, string, import("vue").ComponentProvideOptions, true, {}, any>;
+export { Perms };
+
+// apps/web/src/components/RePerms/src/perms.tsx
+declare const _default: import("vue").DefineComponent<import("vue").ExtractPropTypes<{
+    value: {
+        type: any;
+        default: any[];
+    };
+}>, () => JSX.Element, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, {}, string, import("vue").PublicProps, Readonly<import("vue").ExtractPropTypes<{
+    value: {
+        type: any;
+        default: any[];
+    };
+}>> & Readonly<{}>, {
+    value: any;
+}, {}, {}, {}, string, import("vue").ComponentProvideOptions, true, {}, any>;
+export default _default;
+
+// apps/web/src/components/RePureTableBar/index.ts
+/** 配合 `@pureadmin/table` 实现快速便捷的表格操作 https://github.com/pure-admin/pure-admin-table */
+export declare const PureTableBar: import("@pureadmin/utils").SFCWithInstall<import("vue").DefineComponent<import("vue").ExtractPropTypes<{
+    title: {
+        type: StringConstructor;
+        default: string;
+    };
+    tableRef: {
+        type: import("vue").PropType<any>;
+    };
+    columns: {
+        type: import("vue").PropType<TableColumnList>;
+        default: () => any[];
+    };
+    isExpandAll: {
+        type: BooleanConstructor;
+        default: boolean;
+    };
+    tableKey: {
+        type: import("vue").PropType<string | number>;
+        default: string;
+    };
+}>, () => JSX.Element, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, ("refresh" | "fullscreen")[], "refresh" | "fullscreen", import("vue").PublicProps, Readonly<import("vue").ExtractPropTypes<{
+    title: {
+        type: StringConstructor;
+        default: string;
+    };
+    tableRef: {
+        type: import("vue").PropType<any>;
+    };
+    columns: {
+        type: import("vue").PropType<TableColumnList>;
+        default: () => any[];
+    };
+    isExpandAll: {
+        type: BooleanConstructor;
+        default: boolean;
+    };
+    tableKey: {
+        type: import("vue").PropType<string | number>;
+        default: string;
+    };
+}>> & Readonly<{
+    onRefresh?: (...args: any[]) => any;
+    onFullscreen?: (...args: any[]) => any;
+}>, {
+    title: string;
+    columns: TableColumnList;
+    tableKey: string | number;
+    isExpandAll: boolean;
+}, {}, {}, {}, string, import("vue").ComponentProvideOptions, true, {}, any>> & Record<string, any>;
+
+// apps/web/src/components/RePureTableBar/src/bar.tsx
+import { type PropType } from "vue";
+declare const _default: import("vue").DefineComponent<import("vue").ExtractPropTypes<{
+    /** 头部最左边的标题 */
+    title: {
+        type: StringConstructor;
+        default: string;
+    };
+    /** 对于树形表格，如果想启用展开和折叠功能，传入当前表格的ref即可 */
+    tableRef: {
+        type: PropType<any>;
+    };
+    /** 需要展示的列 */
+    columns: {
+        type: PropType<TableColumnList>;
+        default: () => any[];
+    };
+    isExpandAll: {
+        type: BooleanConstructor;
+        default: boolean;
+    };
+    tableKey: {
+        type: PropType<string | number>;
+        default: string;
+    };
+}>, () => JSX.Element, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, ("refresh" | "fullscreen")[], "refresh" | "fullscreen", import("vue").PublicProps, Readonly<import("vue").ExtractPropTypes<{
+    /** 头部最左边的标题 */
+    title: {
+        type: StringConstructor;
+        default: string;
+    };
+    /** 对于树形表格，如果想启用展开和折叠功能，传入当前表格的ref即可 */
+    tableRef: {
+        type: PropType<any>;
+    };
+    /** 需要展示的列 */
+    columns: {
+        type: PropType<TableColumnList>;
+        default: () => any[];
+    };
+    isExpandAll: {
+        type: BooleanConstructor;
+        default: boolean;
+    };
+    tableKey: {
+        type: PropType<string | number>;
+        default: string;
+    };
+}>> & Readonly<{
+    onRefresh?: (...args: any[]) => any;
+    onFullscreen?: (...args: any[]) => any;
+}>, {
+    title: string;
+    columns: TableColumnList;
+    tableKey: string | number;
+    isExpandAll: boolean;
+}, {}, {}, {}, string, import("vue").ComponentProvideOptions, true, {}, any>;
+export default _default;
+
+// apps/web/src/components/ReSegmented/index.ts
+/** 分段控制器组件 */
+export declare const ReSegmented: import("@pureadmin/utils").SFCWithInstall<import("vue").DefineComponent<import("vue").ExtractPropTypes<{
+    options: {
+        type: {
+            (arrayLength: number): import(".").OptionsType[];
+            (...items: import(".").OptionsType[]): import(".").OptionsType[];
+            new (arrayLength: number): import(".").OptionsType[];
+            new (...items: import(".").OptionsType[]): import(".").OptionsType[];
+            isArray(arg: any): arg is any[];
+            readonly prototype: any[];
+            from<T>(arrayLike: ArrayLike<T>): T[];
+            from<T, U>(arrayLike: ArrayLike<T>, mapfn: (v: T, k: number) => U, thisArg?: any): U[];
+            from<T>(iterable: Iterable<T> | ArrayLike<T>): T[];
+            from<T, U>(iterable: Iterable<T> | ArrayLike<T>, mapfn: (v: T, k: number) => U, thisArg?: any): U[];
+            of<T>(...items: T[]): T[];
+            readonly [Symbol.species]: ArrayConstructor;
+        };
+        default: () => any[];
+    };
+    modelValue: {
+        type: any;
+        require: boolean;
+        default: string;
+    };
+    block: {
+        type: BooleanConstructor;
+        default: boolean;
+    };
+    size: {
+        type: import("vue").PropType<"small" | "default" | "large">;
+    };
+    disabled: {
+        type: BooleanConstructor;
+        default: boolean;
+    };
+    resize: {
+        type: BooleanConstructor;
+        default: boolean;
+    };
+}>, () => JSX.Element, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, ("change" | "update:modelValue")[], "change" | "update:modelValue", import("vue").PublicProps, Readonly<import("vue").ExtractPropTypes<{
+    options: {
+        type: {
+            (arrayLength: number): import(".").OptionsType[];
+            (...items: import(".").OptionsType[]): import(".").OptionsType[];
+            new (arrayLength: number): import(".").OptionsType[];
+            new (...items: import(".").OptionsType[]): import(".").OptionsType[];
+            isArray(arg: any): arg is any[];
+            readonly prototype: any[];
+            from<T>(arrayLike: ArrayLike<T>): T[];
+            from<T, U>(arrayLike: ArrayLike<T>, mapfn: (v: T, k: number) => U, thisArg?: any): U[];
+            from<T>(iterable: Iterable<T> | ArrayLike<T>): T[];
+            from<T, U>(iterable: Iterable<T> | ArrayLike<T>, mapfn: (v: T, k: number) => U, thisArg?: any): U[];
+            of<T>(...items: T[]): T[];
+            readonly [Symbol.species]: ArrayConstructor;
+        };
+        default: () => any[];
+    };
+    modelValue: {
+        type: any;
+        require: boolean;
+        default: string;
+    };
+    block: {
+        type: BooleanConstructor;
+        default: boolean;
+    };
+    size: {
+        type: import("vue").PropType<"small" | "default" | "large">;
+    };
+    disabled: {
+        type: BooleanConstructor;
+        default: boolean;
+    };
+    resize: {
+        type: BooleanConstructor;
+        default: boolean;
+    };
+}>> & Readonly<{
+    onChange?: (...args: any[]) => any;
+    "onUpdate:modelValue"?: (...args: any[]) => any;
+}>, {
+    options: import(".").OptionsType[];
+    disabled: boolean;
+    modelValue: any;
+    resize: boolean;
+    block: boolean;
+}, {}, {}, {}, string, import("vue").ComponentProvideOptions, true, {}, any>> & Record<string, any>;
+export default ReSegmented;
+export type { OptionsType } from "./src/type";
+
+// apps/web/src/components/ReSegmented/src/index.tsx
+import "./index.css";
+import type { OptionsType } from "./type";
+import { type PropType } from "vue";
+declare const _default: import("vue").DefineComponent<import("vue").ExtractPropTypes<{
+    options: {
+        type: {
+            (arrayLength: number): OptionsType[];
+            (...items: OptionsType[]): OptionsType[];
+            new (arrayLength: number): OptionsType[];
+            new (...items: OptionsType[]): OptionsType[];
+            isArray(arg: any): arg is any[];
+            readonly prototype: any[];
+            from<T>(arrayLike: ArrayLike<T>): T[];
+            from<T, U>(arrayLike: ArrayLike<T>, mapfn: (v: T, k: number) => U, thisArg?: any): U[];
+            from<T>(iterable: Iterable<T> | ArrayLike<T>): T[];
+            from<T, U>(iterable: Iterable<T> | ArrayLike<T>, mapfn: (v: T, k: number) => U, thisArg?: any): U[];
+            of<T>(...items: T[]): T[];
+            readonly [Symbol.species]: ArrayConstructor;
+        };
+        default: () => any[];
+    };
+    /** 默认选中，按照第一个索引为 `0` 的模式，可选（`modelValue`只有传`number`类型时才为响应式） */
+    modelValue: {
+        type: any;
+        require: boolean;
+        default: string;
+    };
+    /** 将宽度调整为父元素宽度	 */
+    block: {
+        type: BooleanConstructor;
+        default: boolean;
+    };
+    /** 控件尺寸 */
+    size: {
+        type: PropType<"small" | "default" | "large">;
+    };
+    /** 是否全局禁用，默认 `false` */
+    disabled: {
+        type: BooleanConstructor;
+        default: boolean;
+    };
+    /** 当内容发生变化时，设置 `resize` 可使其自适应容器位置 */
+    resize: {
+        type: BooleanConstructor;
+        default: boolean;
+    };
+}>, () => JSX.Element, {}, {}, {}, import("vue").ComponentOptionsMixin, import("vue").ComponentOptionsMixin, ("change" | "update:modelValue")[], "change" | "update:modelValue", import("vue").PublicProps, Readonly<import("vue").ExtractPropTypes<{
+    options: {
+        type: {
+            (arrayLength: number): OptionsType[];
+            (...items: OptionsType[]): OptionsType[];
+            new (arrayLength: number): OptionsType[];
+            new (...items: OptionsType[]): OptionsType[];
+            isArray(arg: any): arg is any[];
+            readonly prototype: any[];
+            from<T>(arrayLike: ArrayLike<T>): T[];
+            from<T, U>(arrayLike: ArrayLike<T>, mapfn: (v: T, k: number) => U, thisArg?: any): U[];
+            from<T>(iterable: Iterable<T> | ArrayLike<T>): T[];
+            from<T, U>(iterable: Iterable<T> | ArrayLike<T>, mapfn: (v: T, k: number) => U, thisArg?: any): U[];
+            of<T>(...items: T[]): T[];
+            readonly [Symbol.species]: ArrayConstructor;
+        };
+        default: () => any[];
+    };
+    /** 默认选中，按照第一个索引为 `0` 的模式，可选（`modelValue`只有传`number`类型时才为响应式） */
+    modelValue: {
+        type: any;
+        require: boolean;
+        default: string;
+    };
+    /** 将宽度调整为父元素宽度	 */
+    block: {
+        type: BooleanConstructor;
+        default: boolean;
+    };
+    /** 控件尺寸 */
+    size: {
+        type: PropType<"small" | "default" | "large">;
+    };
+    /** 是否全局禁用，默认 `false` */
+    disabled: {
+        type: BooleanConstructor;
+        default: boolean;
+    };
+    /** 当内容发生变化时，设置 `resize` 可使其自适应容器位置 */
+    resize: {
+        type: BooleanConstructor;
+        default: boolean;
+    };
+}>> & Readonly<{
+    onChange?: (...args: any[]) => any;
+    "onUpdate:modelValue"?: (...args: any[]) => any;
+}>, {
+    options: OptionsType[];
+    disabled: boolean;
+    modelValue: any;
+    resize: boolean;
+    block: boolean;
+}, {}, {}, {}, string, import("vue").ComponentProvideOptions, true, {}, any>;
+export default _default;
+
+// apps/web/src/components/ReSegmented/src/type.ts
+import type { VNode, Component } from "vue";
+import type { iconType } from "@/components/ReIcon/src/types.ts";
+export interface OptionsType {
+    /** 文字 */
+    label?: string | (() => VNode | Component);
+    /**
+     * @description 图标，采用平台内置的 `useRenderIcon` 函数渲染
+     * @see {@link 用法参考 https://pure-admin.cn/pages/icon/#%E9%80%9A%E7%94%A8%E5%9B%BE%E6%A0%87-userendericon-hooks }
+     */
+    icon?: string | Component;
+    /** 图标属性、样式配置 */
+    iconAttrs?: iconType;
+    /** 值 */
+    value?: any;
+    /** 是否禁用 */
+    disabled?: boolean;
+    /** `tooltip` 提示 */
+    tip?: string;
+}
+
+// apps/web/src/components/ReText/index.ts
+/** 支持`Tooltip`提示的文本省略组件 */
+export declare const ReText: import("@pureadmin/utils").SFCWithInstall<import("vue").DefineComponent<Record<string, unknown>, Record<string, unknown>, unknown>> & Record<string, any>;
+export default ReText;
+
+// apps/web/src/components/acceptance/acceptanceApi.ts
+export interface AcceptanceAttachment {
+    id: string;
+    originalName: string;
+    mime: string;
+    size: number;
+    downloadUrl: string;
+}
+export interface AcceptanceQueueItem {
+    taskId: string;
+    taskNo: string;
+    title: string;
+    ownerId: string;
+    ownerName: string;
+    category: string;
+    workTypeCode: string;
+    submittedAt: string | null;
+    evidenceText: string;
+    evidenceVersion: number;
+    attachments: AcceptanceAttachment[];
+    isSelfReview: boolean;
+    sampled: boolean;
+    dueAt: string;
+}
+export declare function getQueue(params: {
+    page?: number;
+    pageSize?: number;
+    status?: string;
+}): Promise<{
+    items: AcceptanceQueueItem[];
+    page: number;
+    pageSize: number;
+    total: number;
+}>;
+export declare function batchPass(taskIds: string[]): Promise<{
+    accepted: number;
+    excludedSelf: number;
+    excludedSelfTaskIds: string[];
+}>;
+export declare function passTask(taskId: string): Promise<unknown>;
+export declare function rejectTask(taskId: string, reason: string): Promise<unknown>;
+export declare function getEvidence(taskId: string): Promise<{
+    text: string;
+    version: number;
+    attachments: AcceptanceAttachment[];
+}>;
+export declare function downloadAttachment(attachmentId: string): void;
+
+// apps/web/src/components/base/index.ts
+export { default as BaseButton } from './BaseButton.vue';
+export { default as BaseTag } from './BaseTag.vue';
+export { default as BaseCard } from './BaseCard.vue';
+export { default as BaseStatCard } from './BaseStatCard.vue';
+export { default as BaseEmpty } from './BaseEmpty.vue';
+export { default as BaseLoading } from './BaseLoading.vue';
+export { default as BaseError } from './BaseError.vue';
+export { default as BaseModal } from './BaseModal.vue';
+export { default as BaseToast } from './BaseToast.vue';
+export { default as BaseSkeleton } from './BaseSkeleton.vue';
+export { default as PageHeader } from './PageHeader.vue';
+
+// apps/web/src/composables/usePermission.ts
+export declare function usePermission(): {
+    hasPermission: (code: string) => boolean;
+    permissions: import("vue").ComputedRef<string[]>;
+};
+
+// apps/web/src/config/index.ts
+import type { App } from "vue";
+declare const setConfig: (cfg?: unknown) => void;
+declare const getConfig: (key?: string) => PlatformConfigs;
+/** 获取项目动态全局配置 */
+export declare const getPlatformConfig: (app: App) => Promise<undefined>;
+/** 本地响应式存储的命名空间 */
+declare const responsiveStorageNameSpace: () => string;
+export { getConfig, setConfig, responsiveStorageNameSpace };
+
+// apps/web/src/config/menu.ts
+export interface MenuItem {
+    key: string;
+    label: string;
+    icon?: string;
+    path: string;
+    permission?: string;
+    children?: MenuItem[];
+    hidden?: boolean;
+}
+export declare const menuItems: MenuItem[];
+
+// apps/web/src/directives/auth/index.ts
+import type { Directive } from "vue";
+export declare const auth: Directive;
+
+// apps/web/src/directives/copy/index.ts
+import type { Directive } from "vue";
+export interface CopyEl extends HTMLElement {
+    copyValue: string;
+}
+/** 文本复制指令（默认双击复制） */
+export declare const copy: Directive;
+
+// apps/web/src/directives/index.ts
+export * from "./auth";
+export * from "./copy";
+export * from "./longpress";
+export * from "./optimize";
+export * from "./perms";
+export * from "./ripple";
+
+// apps/web/src/directives/longpress/index.ts
+import type { Directive } from "vue";
+export declare const longpress: Directive;
+
+// apps/web/src/directives/optimize/index.ts
+import type { Directive } from "vue";
+export interface OptimizeOptions {
+    /** 事件名 */
+    event: string;
+    /** 事件触发的方法 */
+    fn: (...params: any) => any;
+    /** 是否立即执行 */
+    immediate?: boolean;
+    /** 防抖或节流的延迟时间（防抖默认：`200`毫秒、节流默认：`1000`毫秒） */
+    timeout?: number;
+    /** 传递的参数 */
+    params?: any;
+}
+/** 防抖（v-optimize或v-optimize:debounce）、节流（v-optimize:throttle）指令 */
+export declare const optimize: Directive;
+
+// apps/web/src/directives/perms/index.ts
+import type { Directive } from "vue";
+export declare const perms: Directive;
+
+// apps/web/src/directives/ripple/index.ts
+import "./index.scss";
+import type { Directive, DirectiveBinding } from "vue";
+export interface RippleOptions {
+    /** 自定义`ripple`颜色，支持`tailwindcss` */
+    class?: string;
+    /** 是否从中心扩散 */
+    center?: boolean;
+    circle?: boolean;
+}
+export interface RippleDirectiveBinding extends Omit<DirectiveBinding, "modifiers" | "value"> {
+    value?: boolean | {
+        class: string;
+    };
+    modifiers: {
+        center?: boolean;
+        circle?: boolean;
+    };
+}
+export declare const Ripple: Directive;
+
+// apps/web/src/layout/components/lay-notice/data.ts
+export interface ListItem {
+    avatar: string;
+    title: string;
+    datetime: string;
+    type: string;
+    description: string;
+    status?: "primary" | "success" | "warning" | "info" | "danger";
+    extra?: string;
+}
+export interface TabItem {
+    key: string;
+    name: string;
+    list: ListItem[];
+    emptyText: string;
+}
+export declare const noticesData: TabItem[];
+
+// apps/web/src/layout/components/lay-search/types.ts
+interface optionsItem {
+    path: string;
+    type: "history" | "collect";
+    meta: {
+        icon?: string;
+        title?: string;
+    };
+}
+interface dragItem {
+    oldIndex: number;
+    newIndex: number;
+}
+interface Props {
+    value: string;
+    options: Array<optionsItem>;
+}
+export type { optionsItem, dragItem, Props };
+
+// apps/web/src/layout/hooks/useBoolean.ts
+export declare function useBoolean(initValue?: boolean): {
+    bool: import("vue").Ref<boolean, boolean>;
+    setBool: (value: boolean) => void;
+    setTrue: () => void;
+    setFalse: () => void;
+    toggle: () => void;
+};
+
+// apps/web/src/layout/hooks/useDataThemeChange.ts
+import type { themeColorsType } from "../types";
+export declare function useDataThemeChange(): {
+    body: HTMLElement;
+    dataTheme: import("vue").Ref<boolean, boolean>;
+    overallStyle: import("vue").Ref<string, string>;
+    layoutTheme: import("vue").ComputedRef<{
+        layout?: string;
+        theme?: string;
+        darkMode?: boolean;
+        sidebarStatus?: boolean;
+        epThemeColor?: string;
+        themeColor?: string;
+        overallStyle?: string;
+    }>;
+    themeColors: import("vue").Ref<{
+        color: string;
+        themeColor: string;
+    }[], themeColorsType[] | {
+        color: string;
+        themeColor: string;
+    }[]>;
+    onReset: () => void;
+    toggleClass: (flag: boolean, clsName: string, target?: HTMLElement) => void;
+    dataThemeChange: (overall?: string) => void;
+    setEpThemeColor: (color: string) => void;
+    setLayoutThemeColor: (theme?: string, isClick?: boolean) => void;
+};
+
+// apps/web/src/layout/hooks/useLayout.ts
+export declare function useLayout(): {
+    layout: import("vue").ComputedRef<string>;
+    layoutTheme: import("vue").ComputedRef<{
+        layout?: string;
+        theme?: string;
+        darkMode?: boolean;
+        sidebarStatus?: boolean;
+        epThemeColor?: string;
+        themeColor?: string;
+        overallStyle?: string;
+    }>;
+    initStorage: () => void;
+};
+
+// apps/web/src/layout/hooks/useMultiFrame.ts
+export declare const useMultiFrame: () => {
+    setMap: (path: any, Comp: any) => void;
+    getMap: (path?: any) => any;
+    delMap: (path: any) => void;
+    MAP: Map<any, any>;
+};
+
+// apps/web/src/layout/hooks/useNav.ts
+import type { routeMetaType } from "../types";
+import { type CSSProperties } from "vue";
+export declare function useNav(): {
+    route: import("vue-router").RouteLocationNormalizedLoadedGeneric;
+    title: import("vue").ComputedRef<string>;
+    device: import("vue").ComputedRef<string>;
+    layout: import("vue").ComputedRef<string>;
+    logout: () => void;
+    routers: readonly import("vue-router").RouteRecordRaw[];
+    $storage: ResponsiveStorage;
+    isFullscreen: import("vue").ShallowRef<boolean>;
+    Fullscreen: import("vue").FunctionalComponent<import("vue").SVGAttributes, {}, any, {}>;
+    ExitFullscreen: import("vue").FunctionalComponent<import("vue").SVGAttributes, {}, any, {}>;
+    toggle: () => Promise<void>;
+    backTopMenu: () => void;
+    onPanel: () => void;
+    getDivStyle: import("vue").ComputedRef<CSSProperties>;
+    changeTitle: (meta: routeMetaType) => void;
+    toggleSideBar: () => void;
+    menuSelect: (indexPath: string) => void;
+    handleResize: (menuRef: any) => void;
+    resolvePath: (route: any) => any;
+    getLogo: () => string;
+    isCollapse: import("vue").ComputedRef<boolean>;
+    pureApp: import("pinia").Store<"pure-app", import("../../store/types").appType, {
+        getSidebarStatus(state: {
+            sidebar: {
+                opened: boolean;
+                withoutAnimation: boolean;
+                isClickCollapse: boolean;
+            };
+            layout: string;
+            device: string;
+            viewportSize: {
+                width: number;
+                height: number;
+            };
+        } & import("pinia").PiniaCustomStateProperties<import("../../store/types").appType>): boolean;
+        getDevice(state: {
+            sidebar: {
+                opened: boolean;
+                withoutAnimation: boolean;
+                isClickCollapse: boolean;
+            };
+            layout: string;
+            device: string;
+            viewportSize: {
+                width: number;
+                height: number;
+            };
+        } & import("pinia").PiniaCustomStateProperties<import("../../store/types").appType>): string;
+        getViewportWidth(state: {
+            sidebar: {
+                opened: boolean;
+                withoutAnimation: boolean;
+                isClickCollapse: boolean;
+            };
+            layout: string;
+            device: string;
+            viewportSize: {
+                width: number;
+                height: number;
+            };
+        } & import("pinia").PiniaCustomStateProperties<import("../../store/types").appType>): number;
+        getViewportHeight(state: {
+            sidebar: {
+                opened: boolean;
+                withoutAnimation: boolean;
+                isClickCollapse: boolean;
+            };
+            layout: string;
+            device: string;
+            viewportSize: {
+                width: number;
+                height: number;
+            };
+        } & import("pinia").PiniaCustomStateProperties<import("../../store/types").appType>): number;
+    }, {
+        TOGGLE_SIDEBAR(opened?: boolean, resize?: string): void;
+        toggleSideBar(opened?: boolean, resize?: string): Promise<void>;
+        toggleDevice(device: string): void;
+        setLayout(layout: any): void;
+        setViewportSize(size: any): void;
+    }>;
+    username: import("vue").ComputedRef<string>;
+    userAvatar: import("vue").ComputedRef<string>;
+    avatarsStyle: import("vue").ComputedRef<"" | {
+        marginRight: string;
+    }>;
+    tooltipEffect: Effect;
+};
+
+// apps/web/src/layout/hooks/useTag.ts
+import { type CSSProperties } from "vue";
+import type { tagsViewsType } from "../types";
+export declare function useTags(): {
+    Close: import("vue").FunctionalComponent<import("vue").SVGAttributes, {}, any, {}>;
+    route: import("vue-router").RouteLocationNormalizedLoadedGeneric;
+    router: i
…（diff 截断）
```
请输出 json。