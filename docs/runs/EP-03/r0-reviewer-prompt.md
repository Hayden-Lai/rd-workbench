# EP-03 第 0 轮 reviewer 提示词（2026-12-15 20:43:35 北京时间）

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

## 任务 EP-03 EP-03 任务详情页（TaskDetailView）迁移到 Element Plus，Plane 风格左正文右属性栏
## DoD
- D1 详情页为左正文右属性栏，草稿/未开始属性可行内编辑，其余只读　〔验证：审阅/测试〕
- D2 主按钮一个，其余在更多菜单，危险项红色确认　〔验证：审阅/测试〕
- D3 无 window.prompt/confirm，对话框均为 Element Plus　〔验证：审阅/测试〕
- D4 lint/typecheck/test/build 全绿，已有用例不删　〔验证：审阅/测试〕
## 允许写入范围
apps/web/src/views/TaskDetailView.vue
apps/web/src/views/TaskDetailView.spec.ts
apps/web/src/components/tasks/TaskDetailProps.vue
apps/web/src/components/tasks/TaskDetailProps.spec.ts
## 具体要求
严格按 docs/specs/EP-03.md 实现（product 角色编写、总管审核）。参考资料与公共约定见 docs/design/ep-migration.md。页面必须使用 Element Plus（main.ts 已全量注册，confirm 工具在 apps/web/src/utils/confirm.ts）。若规格与上下文中的实际代码不一致，以实际代码为准并在 concerns 里说明。只写允许范围内的文件，已有测试用例名不得删除，不用 any/@ts-ignore/v-html/window.prompt/window.confirm。 【外框已换成 pure-admin-thin 模板（12/15 17:47 用户决定，见 docs/plan.md §19）：规格里说的 AppShell/外框指 apps/web/src/layout/** 与 src/router/**、src/store/**，一律不准动；页面路由为 /dashboard、/my-work 等，顶部面包屑和标签页由模板提供，页面内容区只写自己的标题行与内容；颜色用 CSS 变量，主色 indigo。】 【总管裁决（12/15）：① Clock 规则只适用后端，前端取日期可直接 new Date()，不要新建 clock.ts。② docs/runs/** 是流水线写的，不算越界。③ 属性栏「负责人」：有 task.create 权限且任务为草稿/未开始时可点选编辑，下拉选项用 api/tasks.ts 已有的 listOwnerOptions，保存走现有 patch(`/tasks/{id}`, { body: { owner_id } })；「工作类型」目前后端更新接口不支持修改，保持只读并在 concerns 说明。④ 弹窗禁止 window.prompt/confirm，更新进度/阻塞用 el-dialog。⑤ 行点击/跳转用 router.push。】
## 检查结果
- lint：通过
```

```
- typecheck：失败
```
【关键报错行】
src/components/tasks/TaskDetailProps.spec.ts(87,53): error TS2345: Argument of type '() => void' is not assignable to parameter of type 'NormalizedProcedure<MessageTypedFn>'.
src/components/tasks/TaskDetailProps.spec.ts(88,51): error TS2345: Argument of type '() => void' is not assignable to parameter of type 'NormalizedProcedure<MessageTypedFn>'.
src/components/tasks/TaskDetailProps.spec.ts(91,1): error TS2304: Cannot find name 'afterEach'.
src/components/tasks/TaskDetailProps.vue(316,11): error TS2322: Type 'string | number' is not assignable to type 'number'.
src/views/TaskDetailView.spec.ts(74,70): error TS2345: Argument of type '() => void' is not assignable to parameter of type 'NormalizedProcedure<MessageTypedFn>'.
src/views/TaskDetailView.spec.ts(75,66): error TS2345: Argument of type '() => void' is not assignable to parameter of type 'NormalizedProcedure<MessageTypedFn>'.
 ERR_PNPM_RECURSIVE_RUN_FIRST_FAIL  @rdw/web@0.0.0 typecheck: `vue-tsc --noEmit -p tsconfig.json`
【输出末尾】

src/components/tasks/TaskDetailProps.spec.ts(87,53): error TS2345: Argument of type '() => void' is not assignable to parameter of type 'NormalizedProcedure<MessageTypedFn>'.
  Type 'void' is not assignable to type 'MessageHandler'.
src/components/tasks/TaskDetailProps.spec.ts(88,51): error TS2345: Argument of type '() => void' is not assignable to parameter of type 'NormalizedProcedure<MessageTypedFn>'.
  Type 'void' is not assignable to type 'MessageHandler'.
src/components/tasks/TaskDetailProps.spec.ts(91,1): error TS2304: Cannot find name 'afterEach'.
src/components/tasks/TaskDetailProps.vue(316,11): error TS2322: Type 'string | number' is not assignable to type 'number'.
  Type 'string' is not assignable to type 'number'.
src/views/TaskDetailView.spec.ts(74,70): error TS2345: Argument of type '() => void' is not assignable to parameter of type 'NormalizedProcedure<MessageTypedFn>'.
  Type 'void' is not assignable to type 'MessageHandler'.
src/views/TaskDetailView.spec.ts(75,66): error TS2345: Argument of type '() => void' is not assignable to parameter of type 'NormalizedProcedure<MessageTypedFn>'.
  Type 'void' is not assignable to type 'MessageHandler'.
/workspace/projects/rd-ep/apps/web:
 ERR_PNPM_RECURSIVE_RUN_FIRST_FAIL  @rdw/web@0.0.0 typecheck: `vue-tsc --noEmit -p tsconfig.json`
Exit status 2
```
- test：失败
```
【关键报错行】
 ❯ src/views/TaskDetailView.spec.ts (10 tests | 2 failed) 7491ms
   × task detail start and evidence > pending 负责人无证据表单且无开始 18ms
     → expected 'T-009待验收测试任务证据与验收暂未提交证据属性状态 待验收负责人负责人…' not to contain '提交证据'
   × task detail inline edit > 草稿任务点击优先级可行内编辑并调用 PATCH 437ms
 Test Files  2 failed | 57 passed (59)
      Tests  2 failed | 299 passed (301)
     Errors  12 errors
 ERR_PNPM_RECURSIVE_RUN_FIRST_FAIL  @rdw/web@0.0.0 test: `vitest run --passWithNoTests`
[Vue warn]: Unhandled error during execution of app errorHandler
⎯⎯⎯⎯⎯⎯ Failed Suites 1 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  src/components/tasks/TaskDetailProps.spec.ts [ src/components/tasks/TaskDetailProps.spec.ts ]
ReferenceError: afterEach is not defined
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 2 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  src/views/TaskDetailView.spec.ts > task detail start and evidence > pending 负责人无证据表单且无开始
AssertionError: expected 'T-009待验收测试任务证据与验收暂未提交证据属性状态 待验收负责人负责人…' not to contain '提交证据'
Expected: "提交证据"
 FAIL  src/views/TaskDetailView.spec.ts > task detail inline edit > 草稿任务点击优先级可行内编辑并调用 PATCH
Unknown Error: Maximum recursive updates exceeded in component <ElSelect>. This means you have a reactive effect that is mutating its own dependencies and thus recursively triggering itself. Possible sources include component template, render function, updated hook or watcher source function.
⎯⎯⎯⎯⎯⎯ Unhandled Errors ⎯⎯⎯⎯⎯⎯
Vitest caught 12 unhandled errors during the test run.
This might cause false positive tests. Resolve unhandled errors to make sure your tests are not affected.
⎯⎯⎯⎯ Unhandled Rejection ⎯⎯⎯⎯⎯
Unknown Error: Maximum recursive updates exceeded in component <ElDropdown>. This means you have a reactive effect that is mutating its own dependencies and thus recursively triggering itself. Possible sources include component template, render function, updated hook or watcher source function.
This error originated in "src/views/TaskDetailView.spec.ts" test file. It doesn't mean the error was thrown inside the file itself, but while it was running.
The latest test that might've caused the error is "draft 负责人点击开始依次流转 todo 和 active". It might mean one of the following:
- The error was thrown, while Vitest was running this test.
- If the error occurred after the test had been completed, this was the last documented test before it was thrown.
The latest test that might've caused the error is "todo 负责人点击开始只调用 active". It might mean one of the following:
The latest test that might've caused the error is "active 负责人可提交证据，提交后重新加载记录". It might mean one of the following:
The latest test that might've caused the error is "active 非负责人不显示证据表单". It might mean one of the following:
The latest test that might've caused the error is "进行中任务不出现编辑图标". It might mean one of the following:
The latest test that might've caused the error is "取消草稿走 confirmDanger". It might mean one of the following:
The latest test that might've caused the error is "页面不再调用 window.prompt/confirm/alert". It might mean one of the following:
【输出末尾】

⎯⎯⎯⎯ Unhandled Rejection ⎯⎯⎯⎯⎯
Unknown Error: Maximum recursive updates exceeded in component <ElDropdown>. This means you have a reactive effect that is mutating its own dependencies and thus recursively triggering itself. Possible sources include component template, render function, updated hook or watcher source function.
This error originated in "src/views/TaskDetailView.spec.ts" test file. It doesn't mean the error was thrown inside the file itself, but while it was running.
The latest test that might've caused the error is "页面不再调用 window.prompt/confirm/alert". It might mean one of the following:
- The error was thrown, while Vitest was running this test.
- If the error occurred after the test had been completed, this was the last documented test before it was thrown.

⎯⎯⎯⎯ Unhandled Rejection ⎯⎯⎯⎯⎯
Unknown Error: Maximum recursive updates exceeded in component <ElDropdown>. This means you have a reactive effect that is mutating its own dependencies and thus recursively triggering itself. Possible sources
```
- build：通过
```

```
## diff（docs/api/openapi.yaml、packages/shared/src/api-types.gen.ts 是流水线自动生成物，已从 diff 中排除，不要把它们判为违规）
```diff
diff --git a/apps/web/src/components/tasks/TaskDetailProps.spec.ts b/apps/web/src/components/tasks/TaskDetailProps.spec.ts
new file mode 100644
index 0000000..3e9e862
--- /dev/null
+++ b/apps/web/src/components/tasks/TaskDetailProps.spec.ts
@@ -0,0 +1,140 @@
+import { beforeEach, describe, expect, it, vi } from 'vitest';
+import { flushPromises, mount } from '@vue/test-utils';
+import ElementPlus, { ElMessage } from 'element-plus';
+import TaskDetailProps from './TaskDetailProps.vue';
+import type { TaskDetail, TaskOwnerOption } from '../../api/tasks';
+import { patch } from '../../api/client';
+
+vi.mock('../../api/client', () => ({
+  ApiError: class ApiError extends Error {
+    code: string;
+    status: number;
+    details?: Record<string, unknown>;
+    requestId?: string;
+    constructor(params: {
+      code: string;
+      message: string;
+      status: number;
+      details?: Record<string, unknown>;
+      requestId?: string;
+    }) {
+      super(params.message);
+      this.name = 'ApiError';
+      this.code = params.code;
+      this.status = params.status;
+      this.details = params.details;
+      this.requestId = params.requestId;
+    }
+  },
+  get: vi.fn(),
+  patch: vi.fn(),
+}));
+
+function makeTask(overrides: Partial<TaskDetail> = {}): TaskDetail {
+  return {
+    id: 9,
+    taskNo: 'T-009',
+    title: '测试任务',
+    status: 'draft',
+    priority: 'P2',
+    dueDate: '2026-12-20',
+    progress: 0,
+    category: 'A',
+    planDays: 2,
+    ownerName: '负责人',
+    periodMonth: '2026-12',
+    ownerId: 1,
+    startDate: '2026-12-01',
+    fixedPoints: 10,
+    isCrossMonth: false,
+    ...overrides,
+  };
+}
+
+function makeOwnerOptions(): TaskOwnerOption[] {
+  return [{ id: 1, displayName: '负责人', orgUnitName: null, roles: [] }];
+}
+
+function mountProps(
+  task: TaskDetail,
+  props: { canEditTask: boolean; canEditCycle: boolean } = {
+    canEditTask: false,
+    canEditCycle: false,
+  },
+) {
+  return mount(TaskDetailProps, {
+    attachTo: document.body,
+    global: {
+      plugins: [ElementPlus],
+      stubs: {
+        Teleport: true,
+      },
+    },
+    props: {
+      task,
+      extra: { workTypeName: '', createdBy: null },
+      canEditTask: props.canEditTask,
+      canEditCycle: props.canEditCycle,
+      crossMonth: null,
+      ownerOptions: makeOwnerOptions(),
+    },
+  });
+}
+
+beforeEach(() => {
+  vi.clearAllMocks();
+  vi.mocked(patch).mockResolvedValue({});
+  vi.spyOn(ElMessage, 'success').mockImplementation(() => {});
+  vi.spyOn(ElMessage, 'error').mockImplementation(() => {});
+});
+
+afterEach(() => {
+  document.body.innerHTML = '';
+});
+
+describe('TaskDetailProps', () => {
+  it('渲染属性值', async () => {
+    const wrapper = mountProps(makeTask({ priority: 'P1', planDays: 3 }), {
+      canEditTask: false,
+      canEditCycle: false,
+    });
+    await flushPromises();
+
+    expect(wrapper.text()).toContain('P1');
+    expect(wrapper.text()).toContain('3 人天');
+  });
+
+  it('草稿任务编辑计划人天调用 PATCH', async () => {
+    const wrapper = mountProps(makeTask({ status: 'draft', planDays: 2 }), {
+      canEditTask: true,
+      canEditCycle: true,
+    });
+    await flushPromises();
+
+    const row = wrapper.find('[data-test="prop-planDays"]');
+    expect(row.exists()).toBe(true);
+    await row.trigger('click');
+    await flushPromises();
+
+    const input = wrapper.findComponent({ name: 'ElInputNumber' });
+    expect(input.exists()).toBe(true);
+    input.vm.$emit('update:modelValue', 3);
+    input.vm.$emit('change', 3);
+    await flushPromises();
+
+    expect(vi.mocked(patch)).toHaveBeenCalledWith('/tasks/9', {
+      body: { plan_days: 3 },
+    });
+  });
+
+  it('进行中任务不渲染编辑图标', async () => {
+    const wrapper = mountProps(makeTask({ status: 'active' }), {
+      canEditTask: false,
+      canEditCycle: false,
+    });
+    await flushPromises();
+
+    expect(wrapper.find('[data-test="edit-icon"]').exists()).toBe(false);
+    expect(wrapper.findComponent({ name: 'ElSelect' }).exists()).toBe(false);
+  });
+});
diff --git a/apps/web/src/components/tasks/TaskDetailProps.vue b/apps/web/src/components/tasks/TaskDetailProps.vue
new file mode 100644
index 0000000..8a8469b
--- /dev/null
+++ b/apps/web/src/components/tasks/TaskDetailProps.vue
@@ -0,0 +1,532 @@
+<script setup lang="ts">
+import { computed, ref } from 'vue';
+import { ElMessage } from 'element-plus';
+import { EditPen } from '@element-plus/icons-vue';
+import { ApiError, patch } from '../../api/client';
+import type { TaskDetail, TaskOwnerOption } from '../../api/tasks';
+
+interface CrossMonthSummary {
+  prepaid: number;
+  currentMonthPlanDays: number;
+  currentMonthPrepaid: number;
+  remaining: number;
+}
+
+const props = defineProps<{
+  task: TaskDetail;
+  extra: { workTypeName: string; createdBy: number | null };
+  canEditTask: boolean;
+  canEditCycle: boolean;
+  crossMonth: CrossMonthSummary | null;
+  ownerOptions: TaskOwnerOption[];
+}>();
+
+const emit = defineEmits<{
+  saved: [];
+}>();
+
+type EditField = 'priority' | 'startDate' | 'dueDate' | 'planDays' | 'owner';
+
+const editingField = ref<EditField | null>(null);
+const editValue = ref<string | number>('');
+const ownerSelectValue = ref<number | null>(null);
+const editError = ref('');
+const editSaving = ref(false);
+
+const STATUS_TEXT: Record<string, string> = {
+  draft: '草稿',
+  todo: '未开始',
+  active: '进行中',
+  blocked: '阻塞',
+  pending: '待验收',
+  accepted: '已验收',
+  rejected: '已打回',
+  cancelled: '已取消',
+};
+
+const CATEGORY_TEXT: Record<string, string> = {
+  A: 'A 类',
+  B: 'B 类',
+  C: 'C 类',
+  D: 'D 类',
+};
+
+const ownerLabel = computed(() => {
+  const option = props.ownerOptions.find(
+    (item) => item.id === props.task.ownerId,
+  );
+  return (
+    option?.displayName ??
+    props.task.ownerName ??
+    `用户 ${props.task.ownerId}`
+  );
+});
+
+function statusText(status: string): string {
+  return STATUS_TEXT[status] ?? status;
+}
+
+function isEditable(field: EditField): boolean {
+  if (field === 'owner') {
+    return props.canEditTask && props.ownerOptions.length > 0;
+  }
+  if (['startDate', 'dueDate', 'planDays'].includes(field)) {
+    return props.canEditCycle;
+  }
+  if (field === 'priority') {
+    return props.canEditTask;
+  }
+  return false;
+}
+
+function startEdit(field: EditField): void {
+  if (!isEditable(field)) return;
+  editingField.value = field;
+  editError.value = '';
+  if (field === 'owner') {
+    ownerSelectValue.value = props.task.ownerId;
+  } else if (field === 'planDays') {
+    editValue.value = Number(props.task.planDays);
+  } else if (field === 'startDate') {
+    editValue.value = props.task.startDate ?? '';
+  } else if (field === 'dueDate') {
+    editValue.value = props.task.dueDate ?? '';
+  } else {
+    editValue.value = props.task.priority;
+  }
+}
+
+function cancelEdit(): void {
+  editingField.value = null;
+  editError.value = '';
+}
+
+function messageOf(cause: unknown): string {
+  return cause instanceof ApiError ? cause.message : '保存失败，请稍后重试';
+}
+
+async function saveEdit(): Promise<void> {
+  const field = editingField.value;
+  if (!field || editSaving.value) return;
+
+  const body: Record<string, unknown> = {};
+  if (field === 'priority') {
+    body.priority = String(editValue.value);
+  } else if (field === 'startDate') {
+    const value = String(editValue.value);
+    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
+      editError.value = '请选择日期';
+      return;
+    }
+    body.start_date = value;
+  } else if (field === 'dueDate') {
+    const value = String(editValue.value);
+    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
+      editError.value = '请选择日期';
+      return;
+    }
+    body.due_date = value;
+  } else if (field === 'planDays') {
+    const days = Number(editValue.value);
+    if (!Number.isFinite(days) || days <= 0) {
+      editError.value = '计划人天需大于 0';
+      return;
+    }
+    body.plan_days = days;
+  } else if (field === 'owner') {
+    if (ownerSelectValue.value == null) {
+      editError.value = '请选择负责人';
+      return;
+    }
+    body.owner_id = ownerSelectValue.value;
+  }
+
+  editSaving.value = true;
+  editError.value = '';
+  try {
+    await patch(`/tasks/${encodeURIComponent(String(props.task.id))}`, {
+      body,
+    });
+    editingField.value = null;
+    ElMessage.success('已保存');
+    emit('saved');
+  } catch (cause) {
+    const msg = messageOf(cause);
+    editError.value = msg;
+    ElMessage.error(msg);
+  } finally {
+    editSaving.value = false;
+  }
+}
+</script>
+
+<template>
+  <el-card class="td-props-card" shadow="never">
+    <template #header>
+      <div class="td-props-header">
+        <span>属性</span>
+        <span v-if="canEditTask || canEditCycle" class="td-props-hint">
+          点击可编辑
+        </span>
+      </div>
+    </template>
+
+    <div class="td-prop">
+      <span class="td-prop-label">状态</span>
+      <span class="td-prop-value">
+        <span class="td-dot" :data-status="task.status" aria-hidden="true"></span>
+        {{ statusText(task.status) }}
+      </span>
+    </div>
+
+    <div
+      class="td-prop"
+      :class="{ 'td-prop-editable': isEditable('owner') }"
+      @click="isEditable('owner') && startEdit('owner')"
+    >
+      <span class="td-prop-label">负责人</span>
+      <div v-if="editingField === 'owner'" class="td-prop-edit" @click.stop>
+        <el-select
+          v-model="ownerSelectValue"
+          size="small"
+          filterable
+          placeholder="选择负责人"
+          @change="saveEdit"
+          @keydown.esc="cancelEdit"
+        >
+          <el-option
+            v-for="option in ownerOptions"
+            :key="option.id"
+            :label="option.displayName"
+            :value="option.id"
+          />
+        </el-select>
+      </div>
+      <div v-else class="td-prop-value">
+        <span>{{ ownerLabel }}</span>
+        <el-icon
+          v-if="isEditable('owner')"
+          class="td-edit-icon"
+          data-test="edit-icon"
+        >
+          <EditPen />
+        </el-icon>
+      </div>
+    </div>
+
+    <div
+      class="td-prop"
+      :class="{ 'td-prop-editable': isEditable('priority') }"
+      @click="isEditable('priority') && startEdit('priority')"
+    >
+      <span class="td-prop-label">优先级</span>
+      <div v-if="editingField === 'priority'" class="td-prop-edit" @click.stop>
+        <el-select
+          v-model="editValue"
+          size="small"
+          @change="saveEdit"
+          @keydown.esc="cancelEdit"
+        >
+          <el-option label="P0" value="P0" />
+          <el-option label="P1" value="P1" />
+          <el-option label="P2" value="P2" />
+          <el-option label="P3" value="P3" />
+        </el-select>
+      </div>
+      <div v-else class="td-prop-value" data-test="prop-priority">
+        <span class="td-priority" :data-priority="task.priority">
+          {{ task.priority }}
+        </span>
+        <el-icon
+          v-if="isEditable('priority')"
+          class="td-edit-icon"
+          data-test="edit-icon"
+        >
+          <EditPen />
+        </el-icon>
+      </div>
+    </div>
+
+    <div
+      class="td-prop"
+      :class="{ 'td-prop-editable': isEditable('startDate') }"
+      @click="isEditable('startDate') && startEdit('startDate')"
+    >
+      <span class="td-prop-label">起始日期</span>
+      <div v-if="editingField === 'startDate'" class="td-prop-edit" @click.stop>
+        <el-date-picker
+          v-model="editValue"
+          type="date"
+          value-format="YYYY-MM-DD"
+          placeholder="选择开始日期"
+          size="small"
+          @change="saveEdit"
+          @keydown.esc="cancelEdit"
+        />
+      </div>
+      <div v-else class="td-prop-value" data-test="prop-startDate">
+        <span>{{ task.startDate || '—' }}</span>
+        <el-icon
+          v-if="isEditable('startDate')"
+          class="td-edit-icon"
+          data-test="edit-icon"
+        >
+          <EditPen />
+        </el-icon>
+      </div>
+    </div>
+
+    <div
+      class="td-prop"
+      :class="{ 'td-prop-editable': isEditable('dueDate') }"
+      @click="isEditable('dueDate') && startEdit('dueDate')"
+    >
+      <span class="td-prop-label">截止日期</span>
+      <div v-if="editingField === 'dueDate'" class="td-prop-edit" @click.stop>
+        <el-date-picker
+          v-model="editValue"
+          type="date"
+          value-format="YYYY-MM-DD"
+          placeholder="选择截止日期"
+          size="small"
+          @change="saveEdit"
+          @keydown.esc="cancelEdit"
+        />
+      </div>
+      <div v-else class="td-prop-value" data-test="prop-dueDate">
+        <span>{{ task.dueDate || '—' }}</span>
+        <el-icon
+          v-if="isEditable('dueDate')"
+          class="td-edit-icon"
+          data-test="edit-icon"
+        >
+          <EditPen />
+        </el-icon>
+      </div>
+    </div>
+
+    <div
+      class="td-prop"
+      :class="{ 'td-prop-editable': isEditable('planDays') }"
+      @click="isEditable('planDays') && startEdit('planDays')"
+    >
+      <span class="td-prop-label">计划人天</span>
+      <div v-if="editingField === 'planDays'" class="td-prop-edit" @click.stop>
+        <el-input-number
+          v-model="editValue"
+          size="small"
+          :min="0.5"
+          :step="0.5"
+          :precision="1"
+          @change="saveEdit"
+          @keydown.esc="cancelEdit"
+        />
+      </div>
+      <div v-else class="td-prop-value" data-test="prop-planDays">
+        <span>{{ Number(task.planDays) }} 人天</span>
+        <el-icon
+          v-if="isEditable('planDays')"
+          class="td-edit-icon"
+          data-test="edit-icon"
+        >
+          <EditPen />
+        </el-icon>
+      </div>
+    </div>
+
+    <div class="td-prop">
+      <span class="td-prop-label">类别</span>
+      <span class="td-prop-value">{{ CATEGORY_TEXT[task.category] ?? task.category }}</span>
+    </div>
+
+    <div class="td-prop">
+      <span class="td-prop-label">工作类型</span>
+      <span class="td-prop-value">{{ extra.workTypeName || '—' }}</span>
+    </div>
+
+    <div class="td-prop">
+      <span class="td-prop-label">固定积分</span>
+      <span class="td-prop-value">{{ task.fixedPoints }}</span>
+    </div>
+
+    <div class="td-prop">
+      <span class="td-prop-label">进度</span>
+      <span class="td-prop-value td-progress">
+        <span class="td-progress-track">
+          <span
+            class="td-progress-bar"
+            :style="{ width: Math.min(100, Math.max(0, task.progress)) + '%' }"
+          ></span>
+        </span>
+        {{ task.progress }}%
+      </span>
+    </div>
+
+    <div v-if="crossMonth" class="td-prop">
+      <span class="td-prop-label">跨月</span>
+      <span class="td-prop-value">预支 {{ crossMonth.prepaid }} 分</span>
+    </div>
+
+    <p v-if="editError" class="td-edit-error" role="alert">{{ editError }}</p>
+    <el-button
+      v-if="editingField"
+      size="small"
+      class="td-cancel-edit"
+      text
+      @click="cancelEdit"
+    >
+      取消修改
+    </el-button>
+  </el-card>
+</template>
+
+<style scoped>
+.td-props-card {
+  border: 1px solid var(--border);
+  border-radius: var(--r-lg);
+  background: var(--surface);
+  box-shadow: none;
+  --el-card-padding: 10px 12px;
+}
+
+.td-props-header {
+  display: flex;
+  align-items: center;
+  justify-content: space-between;
+  font-size: 12px;
+  font-weight: 600;
+}
+
+.td-props-hint {
+  font-size: 11px;
+  font-weight: 400;
+  color: var(--muted);
+}
+
+.td-prop {
+  display: grid;
+  grid-template-columns: 72px minmax(0, 1fr);
+  align-items: center;
+  min-height: 34px;
+  border-bottom: 1px solid var(--border-soft);
+  font-size: 12px;
+}
+
+.td-prop:last-of-type {
+  border-bottom: none;
+}
+
+.td-prop-editable {
+  cursor: pointer;
+}
+
+.td-prop-editable:hover .td-prop-value {
+  background: var(--surface-2);
+}
+
+.td-prop-label {
+  color: var(--muted);
+}
+
+.td-prop-value {
+  display: inline-flex;
+  align-items: center;
+  gap: 6px;
+  min-width: 0;
+  padding: 4px 6px;
+  border-radius: var(--r-sm);
+  color: var(--text, var(--fg));
+  text-align: left;
+}
+
+.td-prop-edit {
+  min-width: 0;
+}
+
+.td-edit-icon {
+  font-size: 13px;
+  color: var(--muted);
+}
+
+.td-priority {
+  font-weight: 600;
+}
+
+.td-priority[data-priority='P0'],
+.td-priority[data-priority='P1'] {
+  color: var(--state-danger);
+}
+
+.td-dot {
+  display: inline-block;
+  width: 8px;
+  height: 8px;
+  border-radius: 50%;
+  border: 1.5px solid var(--muted);
+  background: transparent;
+}
+
+.td-dot[data-status='active'] {
+  border-color: var(--state-success);
+  background: var(--state-success);
+}
+
+.td-dot[data-status='blocked'] {
+  border-color: var(--state-danger);
+  background: var(--state-danger);
+}
+
+.td-dot[data-status='pending'] {
+  border-color: var(--state-warn);
+  background: var(--state-warn);
+}
+
+.td-dot[data-status='accepted'] {
+  border-color: var(--state-success);
+  background: var(--state-success);
+}
+
+.td-dot[data-status='rejected'] {
+  border-color: var(--state-danger);
+}
+
+.td-dot[data-status='todo'] {
+  border-color: var(--accent);
+}
+
+.td-progress {
+  gap: 8px;
+}
+
+.td-progress-track {
+  display: inline-block;
+  width: 80px;
+  height: 4px;
+  border-radius: 999px;
+  background: var(--surface-2);
+  overflow: hidden;
+}
+
+.td-progress-bar {
+  display: block;
+  height: 100%;
+  background: var(--accent);
+}
+
+.td-edit-error {
+  margin: 8px 0 0;
+  padding: 7px 10px;
+  border: 1px solid var(--danger-border);
+  border-radius: var(--r-md);
+  background: var(--danger-soft);
+  color: var(--state-danger);
+  font-size: 11px;
+}
+
+.td-cancel-edit {
+  margin-top: 6px;
+  padding: 0;
+  color: var(--muted);
+  font-size: 11px;
+}
+</style>
diff --git a/apps/web/src/views/TaskDetailView.spec.ts b/apps/web/src/views/TaskDetailView.spec.ts
index 6da9398..b10c75a 100644
--- a/apps/web/src/views/TaskDetailView.spec.ts
+++ b/apps/web/src/views/TaskDetailView.spec.ts
@@ -1,12 +1,21 @@
-import { beforeEach, describe, expect, it, vi } from 'vitest';
+import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
 import { flushPromises, mount } from '@vue/test-utils';
 import { createPinia, setActivePinia } from 'pinia';
+import ElementPlus, { ElMessage } from 'element-plus';
 import TaskDetailView from './TaskDetailView.vue';
 import { useSessionStore } from '../stores/session';
-import { getTaskDetail, transitionTask } from '../api/tasks';
-import type { TaskDetail } from '../api/tasks';
+import {
+  getTaskDetail,
+  listOwnerOptions,
+  submitForAcceptance,
+  transitionTask,
+  updateProgress,
+} from '../api/tasks';
+import type { TaskDetail, TaskOwnerOption } from '../api/tasks';
 import { getEvidence, submitEvidence } from '../api/evidence';
 import type { Evidence } from '../api/evidence';
+import { patch } from '../api/client';
+import { confirmDanger } from '../utils/confirm';
 
 vi.mock('../api/tasks', () => ({
   getTaskDetail: vi.fn(),
@@ -27,11 +36,44 @@ vi.mock('../api/evidence', () => ({
   updateEvidence: vi.fn(),
 }));
 
+vi.mock('../api/client', () => ({
+  ApiError: class ApiError extends Error {
+    code: string;
+    status: number;
+    details?: Record<string, unknown>;
+    requestId?: string;
+    constructor(params: {
+      code: string;
+      message: string;
+      status: number;
+      details?: Record<string, unknown>;
+      requestId?: string;
+    }) {
+      super(params.message);
+      this.name = 'ApiError';
+      this.code = params.code;
+      this.status = params.status;
+      this.details = params.details;
+      this.requestId = params.requestId;
+    }
+  },
+  get: vi.fn(),
+  patch: vi.fn(),
+}));
+
+vi.mock('../utils/confirm', () => ({
+  confirmDanger: vi.fn(),
+  confirmAction: vi.fn(),
+}));
+
 vi.mock('vue-router', () => ({
   useRoute: () => ({ params: { id: '9' } }),
   useRouter: () => ({ back: vi.fn() }),
 }));
 
+const successSpy = vi.spyOn(ElMessage, 'success').mockImplementation(() => {});
+const errorSpy = vi.spyOn(ElMessage, 'error').mockImplementation(() => {});
+
 function makeTask(overrides: Partial<TaskDetail> = {}): TaskDetail {
   return {
     id: 9,
@@ -67,6 +109,10 @@ function makeEvidence(overrides: Partial<Evidence> = {}): Evidence {
   };
 }
 
+function makeOwnerOptions(): TaskOwnerOption[] {
+  return [{ id: 1, displayName: '负责人', orgUnitName: null, roles: [] }];
+}
+
 function mountView(task: TaskDetail, permissions: string[], userId = 1) {
   const pinia = createPinia();
   setActivePinia(pinia);
@@ -83,18 +129,12 @@ function mountView(task: TaskDetail, permissions: string[], userId = 1) {
     scopes: {},
   });
   return mount(TaskDetailView, {
+    attachTo: document.body,
     global: {
-      plugins: [pinia],
+      plugins: [pinia, ElementPlus],
       stubs: {
         RouterLink: { template: '<a><slot /></a>' },
-        TaskHeader: {
-          props: { status: { type: String, default: '' } },
-          template:
-            '<div data-test="task-status">{{ status === "pending" ? "待验收" : status }}</div>',
-        },
-        BaseLoading: true,
-        BaseEmpty: true,
-        BaseError: true,
+        Teleport: true,
       },
     },
   });
@@ -103,10 +143,21 @@ function mountView(task: TaskDetail, permissions: string[], userId = 1) {
 beforeEach(() => {
   vi.clearAllMocks();
   setActivePinia(createPinia());
+  successSpy.mockClear();
+  errorSpy.mockClear();
   vi.mocked(getTaskDetail).mockResolvedValue(makeTask());
   vi.mocked(transitionTask).mockResolvedValue(makeTask({ status: 'active' }));
+  vi.mocked(updateProgress).mockResolvedValue(makeTask());
+  vi.mocked(submitForAcceptance).mockResolvedValue(makeTask());
   vi.mocked(getEvidence).mockResolvedValue([]);
   vi.mocked(submitEvidence).mockResolvedValue(makeEvidence());
+  vi.mocked(listOwnerOptions).mockResolvedValue(makeOwnerOptions());
+  vi.mocked(patch).mockResolvedValue({});
+  vi.mocked(confirmDanger).mockResolvedValue(true);
+});
+
+afterEach(() => {
+  document.body.innerHTML = '';
 });
 
 describe('task detail start and evidence', () => {
@@ -120,7 +171,7 @@ describe('task detail start and evidence', () => {
 
     const startButton = wrapper
       .findAll('button')
-      .find((item) => item.text() === '开始');
+      .find((item) => item.text().includes('开始'));
     expect(startButton).toBeDefined();
     await startButton?.trigger('click');
     await flushPromises();
@@ -137,7 +188,7 @@ describe('task detail start and evidence', () => {
     await flushPromises();
     const startButton = wrapper
       .findAll('button')
-      .find((item) => item.text() === '开始');
+      .find((item) => item.text().includes('开始'));
     await startButton?.trigger('click');
     await flushPromises();
 
@@ -170,14 +221,15 @@ describe('task detail start and evidence', () => {
     const wrapper = mountView(task, ['task.progress', 'task.evidence'], 1);
     await flushPromises();
 
-    expect(wrapper.find('textarea').exists()).toBe(true);
+    const textarea = wrapper.find('textarea');
+    expect(textarea.exists()).toBe(true);
 
-    await wrapper.find('textarea').setValue('证'.repeat(49));
+    await textarea.setValue('证'.repeat(49));
     const submitButton = () =>
-      wrapper.findAll('button').find((item) => item.text() === '提交证据');
+      wrapper.findAll('button').find((item) => item.text().includes('提交证据'));
     expect(submitButton()?.attributes('disabled')).toBeDefined();
 
-    await wrapper.find('textarea').setValue('证'.repeat(50));
+    await textarea.setValue('证'.repeat(50));
     expect(submitButton()?.attributes('disabled')).toBeUndefined();
 
     await submitButton()?.trigger('click');
@@ -216,3 +268,84 @@ describe('task detail start and evidence', () => {
     expect(wrapper.text()).not.toContain('提交证据');
   });
 });
+
+describe('task detail inline edit', () => {
+  it('草稿任务点击优先级可行内编辑并调用 PATCH', async () => {
+    const task = makeTask({ status: 'draft', priority: 'P2' });
+    vi.mocked(getTaskDetail).mockResolvedValue(task);
+    const wrapper = mountView(task, ['task.create'], 1);
+    await flushPromises();
+
+    const priorityRow = wrapper.find('[data-test="prop-priority"]');
+    expect(priorityRow.exists()).toBe(true);
+    await priorityRow.trigger('click');
+    await flushPromises();
+
+    const select = wrapper.findComponent({ name: 'ElSelect' });
+    expect(select.exists()).toBe(true);
+
+    select.vm.$emit('update:modelValue', 'P0');
+    select.vm.$emit('change', 'P0');
+    await flushPromises();
+
+    expect(vi.mocked(patch)).toHaveBeenCalledWith('/tasks/9', {
+      body: { priority: 'P0' },
+    });
+    expect(successSpy).toHaveBeenCalledWith('已保存');
+  });
+
+  it('进行中任务不出现编辑图标', async () => {
+    const wrapper = mountView(makeTask({ status: 'active' }), [], 1);
+    await flushPromises();
+
+    expect(wrapper.find('[data-test="edit-icon"]').exists()).toBe(false);
+    expect(wrapper.findComponent({ name: 'ElSelect' }).exists()).toBe(false);
+    expect(wrapper.findComponent({ name: 'ElDatePicker' }).exists()).toBe(false);
+    expect(wrapper.findComponent({ name: 'ElInputNumber' }).exists()).toBe(false);
+  });
+
+  it('取消草稿走 confirmDanger', async () => {
+    const task = makeTask({ status: 'draft' });
+    vi.mocked(getTaskDetail).mockResolvedValue(task);
+    const wrapper = mountView(task, ['task.progress'], 1);
+    await flushPromises();
+
+    const dropdown = wrapper.findComponent({ name: 'ElDropdown' });
+    expect(dropdown.exists()).toBe(true);
+    dropdown.vm.$emit('command', 'cancel');
+    await flushPromises();
+
+    expect(vi.mocked(confirmDanger)).toHaveBeenCalled();
+    await flushPromises();
+    expect(vi.mocked(transitionTask)).toHaveBeenCalledWith(
+      '9',
+      'cancelled',
+      '草稿或未开始任务取消',
+    );
+  });
+
+  it('页面不再调用 window.prompt/confirm/alert', async () => {
+    const promptSpy = vi.spyOn(window, 'prompt').mockImplementation(() => null);
+    const confirmSpy = vi.spyOn(window, 'confirm').mockImplementation(() => true);
+    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});
+
+    const wrapper = mountView(makeTask({ status: 'draft' }), ['task.progress'], 1);
+    await flushPromises();
+
+    const startButton = wrapper
+      .findAll('button')
+      .find((item) => item.text().includes('开始'));
+    await startButton?.trigger('click');
+    await flushPromises();
+
+    const dropdown = wrapper.findComponent({ name: 'ElDropdown' });
+    if (dropdown.exists()) {
+      dropdown.vm.$emit('command', 'cancel');
+      await flushPromises();
+    }
+
+    expect(promptSpy).not.toHaveBeenCalled();
+    expect(confirmSpy).not.toHaveBeenCalled();
+    expect(alertSpy).not.toHaveBeenCalled();
+  });
+});
diff --git a/apps/web/src/views/TaskDetailView.vue b/apps/web/src/views/TaskDetailView.vue
index dfcfa2f..734d7d6 100644
--- a/apps/web/src/views/TaskDetailView.vue
+++ b/apps/web/src/views/TaskDetailView.vue
@@ -1,25 +1,25 @@
 <script setup lang="ts">
 import { computed, onMounted, ref } from 'vue';
 import { useRoute, useRouter } from 'vue-router';
-import BaseEmpty from '../components/base/BaseEmpty.vue';
-import BaseError from '../components/base/BaseError.vue';
-import BaseLoading from '../components/base/BaseLoading.vue';
-import BaseModal from '../components/base/BaseModal.vue';
-import BaseButton from '../components/base/BaseButton.vue';
-import { type CrossMonthSummary } from '../components/tasks/TaskHeader.vue';
-import StatusActions from '../components/tasks/StatusActions.vue';
+import { ElMessage } from 'element-plus';
+import { MoreFilled } from '@element-plus/icons-vue';
+import TaskDetailProps from '../components/tasks/TaskDetailProps.vue';
 import EvidencePanel from '../components/tasks/EvidencePanel.vue';
 import { ApiError, get, patch } from '../api/client';
 import {
   blockTask as blockTaskApi,
   getTaskDetail,
   listOwnerOptions,
+  submitForAcceptance,
   transitionTask,
   updateProgress as updateProgressApi,
   type TaskDetail,
+  type TaskOwnerOption,
 } from '../api/tasks';
 import { getEvidence, type Evidence } from '../api/evidence';
 import { useSessionStore } from '../stores/session';
+import { confirmDanger } from '../utils/confirm';
+import type { CrossMonthSummary } from '../components/tasks/TaskHeader.vue';
 
 const route = useRoute();
 const router = useRouter();
@@ -30,9 +30,15 @@ const evidence = ref<Evidence[]>([]);
 const loading = ref(true);
 const error = ref('');
 const notFound = ref(false);
-const actionError = ref('');
 const submitting = ref(false);
 
+interface TaskExtra {
+  workTypeName: string;
+  createdBy: number | null;
+}
+const extra = ref<TaskExtra>({ workTypeName: '', createdBy: null });
+const ownerOptions = ref<TaskOwnerOption[]>([]);
+
 const crossMonth = computed<CrossMonthSummary | null>(() => {
   const current = task.value;
   if (!current?.isCrossMonth || !current.monthAllocs?.length) {
@@ -57,13 +63,19 @@ const crossMonth = computed<CrossMonthSummary | null>(() => {
 const currentUserId = computed(() => sessionStore.user?.id ?? null);
 const isOwner = computed(() => {
   const current = task.value;
-  return current != null && currentUserId.value != null && current.ownerId === currentUserId.value;
+  return (
+    current != null &&
+    currentUserId.value != null &&
+    current.ownerId === currentUserId.value
+  );
 });
 const hasEvidencePermission = computed(() =>
   sessionStore.hasPermission('task.evidence'),
 );
+const hasProgressPermission = computed(() =>
+  sessionStore.hasPermission('task.progress'),
+);
 
-/** 证据提交区：只有进行中或阻塞且为负责人时显示表单与列表。 */
 const showEvidencePanel = computed(() => {
   const current = task.value;
   return (
@@ -74,7 +86,6 @@ const showEvidencePanel = computed(() => {
   );
 });
 
-/** 提交后等其他状态：仅显示证据版本列表，不显示提交表单。 */
 const showEvidenceListOnly = computed(() => {
   const current = task.value;
   return (
@@ -96,179 +107,306 @@ const canSubmitEvidence = computed(
     (task.value?.status === 'active' || task.value?.status === 'blocked'),
 );
 
+const canEditTask = computed(() => {
+  const current = task.value;
+  if (!current || !['draft', 'todo'].includes(current.status)) return false;
+  return sessionStore.hasPermission('task.create');
+});
+const canEditCycle = computed(
+  () => canEditTask.value && task.value?.status === 'draft',
+);
 
-// ===== 属性栏与行内编辑（草稿 / 未开始可编辑）=====
-interface TaskExtra {
-  workTypeName: string;
-  createdBy: number | null;
+const STATUS_TEXT: Record<string, string> = {
+  draft: '草稿',
+  todo: '未开始',
+  active: '进行中',
+  blocked: '阻塞',
+  pending: '待验收',
+  accepted: '已验收',
+  rejected: '已打回',
+  cancelled: '已取消',
+};
+function statusText(status: string): string {
+  return STATUS_TEXT[status] ?? status;
+}
+
+function statusTagType(
+  status: string,
+): 'primary' | 'success' | 'warning' | 'danger' | 'info' {
+  if (status === 'active') return 'success';
+  if (status === 'blocked' || status === 'rejected') return 'danger';
+  if (status === 'pending') return 'warning';
+  if (status === 'accepted') return 'primary';
+  return 'info';
 }
-const extra = ref<TaskExtra>({ workTypeName: '', createdBy: null });
-const ownerNames = ref<Record<number, string>>({});
 
 async function loadExtra(): Promise<void> {
   try {
-    const row = await get<{ work_type_snapshot?: { name?: string } | null; created_by?: number | null }>(
-      `/tasks/${encodeURIComponent(String(route.params.id ?? ''))}`,
-    );
+    const row = await get<{
+      work_type_snapshot?: { name?: string } | null;
+      created_by?: number | null;
+    }>(`/tasks/${encodeURIComponent(String(route.params.id ?? ''))}`);
     extra.value = {
       workTypeName: row.work_type_snapshot?.name ?? '',
       createdBy: row.created_by ?? null,
     };
   } catch {
-    // 附加信息取不到时不影响详情展示
+    extra.value = { workTypeName: '', createdBy: null };
   }
 }
 
-async function loadOwnerNames(): Promise<void> {
+async function loadOwnerOptionsData(): Promise<void> {
   try {
-    const options = await listOwnerOptions();
-    const map: Record<number, string> = {};
-    for (const option of options) map[option.id] = option.displayName;
-    ownerNames.value = map;
+    ownerOptions.value = await listOwnerOptions();
   } catch {
-    // 无权限时退回任务自带的负责人姓名
+    ownerOptions.value = [];
   }
 }
 
-const ownerLabel = computed(() => {
-  const current = task.value;
-  if (!current) return '—';
-  return ownerNames.value[current.ownerId] || current.ownerName || `用户 ${current.ownerId}`;
-});
+async function loadEvidence(): Promise<void> {
+  if (!task.value || !showEvidenceSection.value) return;
+  try {
+    evidence.value = await getEvidence(String(task.value.id));
+  } catch {
+    evidence.value = [];
+  }
+}
 
-const STATUS_TEXT: Record<string, string> = {
-  draft: '草稿',
-  todo: '未开始',
-  active: '进行中',
-  blocked: '阻塞',
-  pending: '待验收',
-  accepted: '已验收',
-  rejected: '已打回',
-  cancelled: '已取消',
-};
-function statusText(status: string): string {
-  return STATUS_TEXT[status] ?? status;
+async function load(): Promise<void> {
+  loading.value = true;
+  error.value = '';
+  notFound.value = false;
+  try {
+    task.value = await getTaskDetail(String(route.params.id ?? ''));
+  } catch (cause) {
+    task.value = null;
+    evidence.value = [];
+    if (cause instanceof ApiError && cause.status === 404) {
+      notFound.value = true;
+    } else if (cause instanceof ApiError && cause.status === 403) {
+      error.value = '没有查看该任务的权限';
+    } else {
+      error.value = messageOf(cause, '加载任务失败，请稍后重试');
+    }
+  } finally {
+    loading.value = false;
+  }
+  if (task.value && showEvidenceSection.value) {
+    await loadEvidence();
+  }
 }
 
-const CATEGORY_TEXT: Record<string, string> = { A: 'A 类', B: 'B 类', C: 'C 类', D: 'D 类' };
+function messageOf(cause: unknown, fallback = '操作失败，请稍后重试'): string {
+  return cause instanceof ApiError ? cause.message : fallback;
+}
 
-const canEditTask = computed(() => {
+async function runAction(
+  action: () => Promise<unknown>,
+  successText = '操作成功',
+): Promise<void> {
+  if (submitting.value) return;
+  submitting.value = true;
+  try {
+    await action();
+    ElMessage.success(successText);
+  } catch (cause) {
+    ElMessage.error(messageOf(cause));
+  } finally {
+    submitting.value = false;
+  }
+  await load();
+}
+
+const mainAction = computed<{
+  label: string;
+  key: 'start' | 'submit' | 'accept';
+} | null>(() => {
   const current = task.value;
-  if (!current || !['draft', 'todo'].includes(current.status)) return false;
-  return sessionStore.hasPermission('task.create');
+  if (!current) return null;
+  if (
+    ['draft', 'todo'].includes(current.status) &&
+    hasProgressPermission.value
+  ) {
+    return { label: '开始', key: 'start' };
+  }
+  if (
+    current.status === 'active' &&
+    hasProgressPermission.value &&
+    isOwner.value
+  ) {
+    return { label: '提交验收', key: 'submit' };
+  }
+  if (current.status === 'pending' && sessionStore.hasPermission('task.accept')) {
+    return { label: '通过', key: 'accept' };
+  }
+  return null;
 });
-// 开发周期字段只有草稿可以改，生效后需走周期变更
-const canEditCycle = computed(() => canEditTask.value && task.value?.status === 'draft');
 
-type EditField = 'title' | 'priority' | 'startDate' | 'dueDate' | 'planDays';
-const editingField = ref<EditField | null>(null);
-const editValue = ref<string>('');
-const editError = ref('');
-const editSaving = ref(false);
+const canProgress = computed(
+  () =>
+    hasProgressPermission.value &&
+    ['active', 'blocked'].includes(task.value?.status ?? ''),
+);
+const canBlock = computed(
+  () => hasProgressPermission.value && task.value?.status === 'active',
+);
+const canCancel = computed(
+  () =>
+    hasProgressPermission.value &&
+    ['draft', 'todo', 'active', 'blocked'].includes(task.value?.status ?? ''),
+);
+const hasMoreActions = computed(
+  () => canProgress.value || canBlock.value || canCancel.value,
+);
 
-function startEdit(field: EditField): void {
+function onMainAction(): void {
   const current = task.value;
-  if (!current) return;
-  if (field === 'startDate' || field === 'dueDate' || field === 'planDays') {
-    if (!canEditCycle.value) return;
-  } else if (!canEditTask.value) {
+  const action = mainAction.value;
+  if (!current || !action) return;
+
+  if (action.key === 'start') {
+    void runAction(async () => {
+      if (current.status === 'draft') {
+        await transitionTask(String(current.id), 'todo');
+        await transitionTask(String(current.id), 'active');
+      } else if (current.status === 'todo') {
+        await transitionTask(String(current.id), 'active');
+      }
+    }, '已开始');
     return;
   }
-  editError.value = '';
-  editingField.value = field;
-  const raw = current[field];
-  editValue.value = raw == null ? '' : String(raw);
+
+  if (action.key === 'submit') {
+    void runAction(
+      () => submitForAcceptance(String(current.id)),
+      '已提交验收',
+    );
+    return;
+  }
+
+  void runAction(
+    () => transitionTask(String(current.id), 'accepted'),
+    '已通过',
+  );
 }
 
-function cancelEdit(): void {
-  editingField.value = null;
-  editError.value = '';
+function handleCommand(command: string): void {
+  if (command === 'progress') {
+    openProgressModal();
+  } else if (command === 'block') {
+    openBlockModal();
+  } else if (command === 'cancel') {
+    openCancelTask();
+  }
+}
+
+// ===== 标题行内编辑（左侧） =====
+const editingTitle = ref(false);
+const titleValue = ref('');
+const titleError = ref('');
+const titleSaving = ref(false);
+
+function startTitleEdit(): void {
+  if (!canEditTask.value || !task.value) return;
+  titleValue.value = task.value.title;
+  titleError.value = '';
+  editingTitle.value = true;
+}
+
+function cancelTitleEdit(): void {
+  editingTitle.value = false;
+  titleError.value = '';
 }
 
-async function saveEdit(): Promise<void> {
+async function saveTitleEdit(): Promise<void> {
   const current = task.value;
-  const field = editingField.value;
-  if (!current || !field || editSaving.value) return;
-  const value = String(editValue.value).trim();
-  const body: Record<string, unknown> = {};
-  if (field === 'title') {
-    if (!value) {
-      editError.value = '标题不能为空';
-      return;
-    }
-    body.title = value;
-  } else if (field === 'priority') {
-    body.priority = value;
-  } else if (field === 'planDays') {
-    const days = Number(value);
-    if (!Number.isFinite(days) || days <= 0) {
-      editError.value = '计划人天需大于 0';
-      return;
-    }
-    body.plan_days = days;
-  } else {
-    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
-      editError.value = '请选择日期';
-      return;
-    }
-    body[field === 'startDate' ? 'start_date' : 'due_date'] = value;
+  if (!current || !editingTitle.value || titleSaving.value) return;
+  const value = titleValue.value.trim();
+  if (!value) {
+    titleError.value = '标题不能为空';
+    return;
   }
-  editSaving.value = true;
-  editError.value = '';
+  titleSaving.value = true;
+  titleError.value = '';
   try {
-    await patch(`/tasks/${encodeURIComponent(String(current.id))}`, { body });
-    editingField.value = null;
+    await patch(`/tasks/${encodeURIComponent(String(current.id))}`, {
+      body: { title: value },
+    });
+    editingTitle.value = false;
+    ElMessage.success('已保存');
     await load();
     await loadExtra();
   } catch (cause) {
-    editError.value = messageOf(cause, '保存失败，请稍后重试');
+    const msg = messageOf(cause, '保存失败，请稍后重试');
+    titleError.value = msg;
+    ElMessage.error(msg);
   } finally {
-    editSaving.value = false;
+    titleSaving.value = false;
   }
 }
 
-// ===== 弹窗：取消 / 更新进度 / 阻塞（替代浏览器自带输入框）=====
+// ===== 取消任务 =====
 const cancelModalVisible = ref(false);
 const cancelReason = ref('');
 const cancelError = ref('');
 const cancelSubmitting = ref(false);
-const cancelNeedsReason = computed(
-  () => !['draft', 'todo'].includes(task.value?.status ?? ''),
+const cancelNeedsReason = computed(() =>
+  ['active', 'blocked'].includes(task.value?.status ?? ''),
 );
 
-function openCancelModal(): void {
+function openCancelTask(): void {
+  if (!task.value) return;
+  if (!cancelNeedsReason.value) {
+    void confirmCancelDraft();
+    return;
+  }
   cancelReason.value = '';
   cancelError.value = '';
   cancelModalVisible.value = true;
 }
 
+async function confirmCancelDraft(): Promise<void> {
+  const current = task.value;
+  if (!current) return;
+  const ok = await confirmDanger(
+    `确定取消任务「${current.title}」吗？取消后任务不再执行，此操作不可撤销。`,
+    { title: '取消任务', confirmText: '取消任务' },
+  );
+  if (!ok) return;
+  await runAction(
+    () => transitionTask(String(current.id), 'cancelled', '草稿或未开始任务取消'),
+    '任务已取消',
+  );
+}
+
 async function confirmCancel(): Promise<void> {
   const current = task.value;
   if (!current || cancelSubmitting.value) return;
-  // 后端要求取消必须带原因；草稿 / 未开始不让用户填写，自动写入说明
-  // 取消原因选填；后端要求取消必须带原因，未填时自动写入说明
   const reason =
-    cancelReason.value.trim() ||
-    (cancelNeedsReason.value ? '任务取消（未填写原因）' : '草稿或未开始任务取消');
+    cancelReason.value.trim() || '任务取消（未填写原因）';
   cancelSubmitting.value = true;
   cancelError.value = '';
   try {
     await transitionTask(String(current.id), 'cancelled', reason);
     cancelModalVisible.value = false;
+    ElMessage.success('任务已取消');
     await load();
   } catch (cause) {
-    cancelError.value = messageOf(cause, '取消失败，请稍后重试');
+    const msg = messageOf(cause, '取消失败，请稍后重试');
+    cancelError.value = msg;
+    ElMessage.error(msg);
   } finally {
     cancelSubmitting.value = false;
   }
 }
 
+// ===== 更新进度 =====
 const progressModalVisible = ref(false);
-const progressValue = ref('0');
+const progressValue = ref(0);
 const progressError = ref('');
 
 function openProgressModal(): void {
-  progressValue.value = String(task.value?.progress ?? 0);
+  progressValue.value = Number(task.value?.progress ?? 0);
   progressError.value = '';
   progressModalVisible.value = true;
 }
@@ -280,9 +418,13 @@ async function confirmProgress(): Promise<void> {
     return;
   }
   progressModalVisible.value = false;
-  await runAction(() => updateProgressApi(String(task.value?.id), progress));
+  await runAction(
+    () => updateProgressApi(String(task.value?.id), progress),
+    '进度已保存',
+  );
 }
 
+// ===== 标记阻塞 =====
 const blockModalVisible = ref(false);
 const blockReason = ref('');
 const blockFollowUp = ref('');
@@ -305,160 +447,137 @@ async function confirmBlock(): Promise<void> {
     return;
   }
   blockModalVisible.value = false;
-  await runAction(() =>
-    blockTaskApi(String(task.value?.id), blockReason.value.trim(), blockFollowUp.value),
+  await runAction(
+    () =>
+      blockTaskApi(
+        String(task.value?.id),
+        blockReason.value.trim(),
+        blockFollowUp.value,
+      ),
+    '任务已阻塞',
   );
 }
 
-function messageOf(cause: unknown, fallback = '操作失败，请稍后重试'): string {
-  return cause instanceof ApiError ? cause.message : fallback;
-}
-
-async function loadEvidence(): Promise<void> {
-  if (!task.value || !showEvidenceSection.value) return;
-  try {
-    evidence.value = await getEvidence(String(task.value.id));
-  } catch {
-    evidence.value = [];
-  }
-}
-
-async function load(): Promise<void> {
-  loading.value = true;
-  error.value = '';
-  notFound.value = false;
-  try {
-    task.value = await getTaskDetail(String(route.params.id ?? ''));
-  } catch (cause) {
-    task.value = null;
-    evidence.value = [];
-    if (cause instanceof ApiError && cause.status === 404) {
-      notFound.value = true;
-    } else if (cause instanceof ApiError && cause.status === 403) {
-      error.value = '没有查看该任务的权限';
-    } else {
-      error.value = messageOf(cause, '加载任务失败，请稍后重试');
-    }
-  } finally {
-    loading.value = false;
-  }
-  if (task.value && showEvidenceSection.value) {
-    await loadEvidence();
-  }
-}
-
-async function runAction(action: () => Promise<unknown>): Promise<void> {
-  if (submitting.value) return;
-  submitting.value = true;
-  actionError.value = '';
-  try {
-    await action();
-  } catch (cause) {
-    actionError.value = messageOf(cause);
-  } finally {
-    submitting.value = false;
-  }
+async function onEvidenceSubmitted(): Promise<void> {
   await load();
 }
 
-function onStartTask(): void {
-  const current = task.value;
-  if (!current) return;
-  void runAction(async () => {
-    if (current.status === 'draft') {
-      await transitionTask(String(current.id), 'todo');
-      await transitionTask(String(current.id), 'active');
-    } else if (current.status === 'todo') {
-      await transitionTask(String(current.id), 'active');
-    }
-  });
-}
-
-function onUpdateProgress(): void {
-  openProgressModal();
-}
-
-function onBlockTask(): void {
-  openBlockModal();
-}
-
-function onCancelTask(): void {
-  openCancelModal();
-}
-
-async function onEvidenceSubmitted(): Promise<void> {
-  actionError.value = '';
-  await load();
+function onTaskSaved(): void {
+  void load();
+  void loadExtra();
 }
 
 onMounted(() => {
-  void load().then(() => loadExtra());
-  void loadOwnerNames();
+  void load();
+  void loadExtra();
+  void loadOwnerOptionsData();
 });
 </script>
 
 <template>
   <section class="task-detail">
-    <nav class="task-detail-breadcrumb">
-      <RouterLink to="/dashboard">工作台</RouterLink>
-      <span>/</span>
-      <RouterLink to="/my-work">我的计划与任务</RouterLink>
-      <span>/</span>
-      <span>任务详情</span>
-    </nav>
-
-    <BaseLoading v-if="loading" size="lg" text="任务加载中..." />
-    <BaseEmpty v-else-if="notFound" description="任务不存在" />
-    <BaseError v-else-if="error" retryable :description="error" @retry="load" />
+    <el-skeleton v-if="loading" :rows="8" animated />
+
+    <el-result
+      v-else-if="notFound"
+      icon="warning"
+      title="任务不存在"
+    />
+
+    <el-result v-else-if="error" icon="error" :title="error">
+      <template #extra>
+        <el-button type="primary" size="small" @click="load">重试</el-button>
+      </template>
+    </el-result>
 
     <template v-else-if="task">
       <div class="td-topbar">
         <div class="td-topbar-id">
           <span class="td-dot" :data-status="task.status" aria-hidden="true"></span>
           <span class="td-no">{{ task.taskNo }}</span>
-          <span class="td-status-pill" data-test="task-status" :data-status="task.status">{{ statusText(task.status) }}</span>
+          <el-tag
+            size="small"
+            :type="statusTagType(task.status)"
+            data-test="task-status"
+          >
+            {{ statusText(task.status) }}
+          </el-tag>
         </div>
+
         <div class="td-topbar-actions">
-          <StatusActions
-            :status="task.status"
-            :progress="task.progress"
-            @start="onStartTask"
-            @progress="onUpdateProgress"
-            @block="onBlockTask"
-            @cancel="onCancelTask"
-          />
+          <el-button
+            v-if="mainAction"
+            type="primary"
+            size="small"
+            :loading="submitting"
+            @click="onMainAction"
+          >
+            {{ mainAction.label }}
+          </el-button>
+
+          <el-dropdown
+            v-if="hasMoreActions"
+            trigger="click"
+            @command="handleCommand"
+          >
+            <el-button size="small" :icon="MoreFilled">更多</el-button>
+            <template #dropdown>
+              <el-dropdown-menu>
+                <el-dropdown-item v-if="canProgress" command="progress">
+                  更新进度
+                </el-dropdown-item>
+                <el-dropdown-item v-if="canBlock" command="block">
+                  标记阻塞
+                </el-dropdown-item>
+                <el-dropdown-item v-if="canCancel" command="cancel" divided>
+                  <span class="td-danger-item">取消任务</span>
+                </el-dropdown-item>
+              </el-dropdown-menu>
+            </template>
+          </el-dropdown>
         </div>
       </div>
 
-      <p v-if="actionError" class="task-detail-error" role="alert">{{ actionError }}</p>
-
       <div class="td-layout">
         <div class="td-main">
-          <div v-if="editingField === 'title'" class="td-title-edit">
-            <input
-              v-model="editValue"
-              class="td-input td-title-input"
+          <div v-if="editingTitle" class="td-title-edit">
+            <el-input
+              v-model="titleValue"
+              size="small"
               maxlength="200"
               aria-label="任务标题"
-              @keydown.enter.prevent="saveEdit"
-              @keydown.esc="cancelEdit"
+              @keyup.enter="saveTitleEdit"
+              @keyup.esc="cancelTitleEdit"
             />
-            <BaseButton type="button" size="sm" variant="primary" :loading="editSaving" @click="saveEdit">保存标题</BaseButton>
-            <BaseButton type="button" size="sm" variant="secondary" @click="cancelEdit">取消</BaseButton>
+            <el-button
+              size="small"
+              type="primary"
+              :loading="titleSaving"
+              @click="saveTitleEdit"
+            >
+              保存标题
+            </el-button>
+            <el-button size="small" @click="cancelTitleEdit">取消</el-button>
           </div>
+
           <h1
             v-else
             class="td-title"
             :class="{ 'td-editable': canEditTask }"
             :title="canEditTask ? '点击修改标题' : undefined"
-            @click="startEdit('title')"
-          >{{ task.title }}</h1>
-          <p v-if="editError && editingField === 'title'" class="task-detail-error" role="alert">{{ editError }}</p>
+            @click="startTitleEdit"
+          >
+            {{ task.title }}
+          </h1>
+
+          <p v-if="titleError" class="task-detail-error" role="alert">{{ titleError }}</p>
 
           <section v-if="task.blockedReason" class="task-detail-card">
             <h2>阻塞信息</h2>
             <p>{{ task.blockedReason }}</p>
-            <p v-if="task.blockedFollowUpDate" class="task-detail-muted">跟进日期：{{ task.blockedFollowUpDate }}</p>
+            <p v-if="task.blockedFollowUpDate" class="task-detail-muted">
+              跟进日期：{{ task.blockedFollowUpDate }}
+            </p>
           </section>
 
           <section v-if="task.dod && task.dod.length > 0" class="task-detail-card">
@@ -482,7 +601,7 @@ onMounted(() => {
 
           <section v-else-if="showEvidenceListOnly" class="task-detail-card">
             <h2>证据与验收</h2>
-            <BaseEmpty v-if="evidence.length === 0" description="暂未提交证据" />
+            <el-empty v-if="evidence.length === 0" description="暂未提交证据" />
             <ul v-else class="evidence-list">
               <li v-for="item in evidence" :key="item.id">
                 <div class="evidence-version">
@@ -497,149 +616,117 @@ onMounted(() => {
         </div>
 
         <aside class="td-side" aria-label="任务属性">
-          <h2 class="td-side-title">属性</h2>
-          <p v-if="canEditTask" class="td-side-hint">
-            {{ canEditCycle ? '草稿任务：点击属性即可修改' : '未开始任务：可修改标题和优先级' }}
-          </p>
-
-          <div class="td-prop">
-            <span class="td-prop-label">状态</span>
-            <span class="td-prop-value"><span class="td-dot" :data-status="task.status" aria-hidden="true"></span>{{ statusText(task.status) }}</span>
-          </div>
-
-          <div class="td-prop">
-            <span class="td-prop-label">负责人</span>
-            <span class="td-prop-value">{{ ownerLabel }}</span>
-          </div>
-
-          <div class="td-prop">
-            <span class="td-prop-label">优先级</span>
-            <span v-if="editingField === 'priority'" class="td-prop-edit">
-              <select v-model="editValue" class="td-input" aria-label="优先级" @change="saveEdit">
-                <option value="P0">P0</option>
-                <option value="P1">P1</option>
-                <option value="P2">P2</option>
-                <option value="P3">P3</option>
-              </select>
-            </span>
-            <button v-else type="button" class="td-prop-value td-prop-btn" :class="{ 'td-editable': canEditTask }" :disabled="!canEditTask" @click="startEdit('priority')">
-              <span class="td-priority" :data-priority="task.priority">{{ task.priority }}</span>
-            </button>
-          </div>
-
-          <div class="td-prop">
-            <span class="td-prop-label">起始日期</span>
-            <span v-if="editingField === 'startDate'" class="td-prop-edit">
-              <input v-model="editValue" type="date" class="td-input" aria-label="开始日期" @change="saveEdit" />
-            </span>
-            <button v-else type="button" class="td-prop-value td-prop-btn" :class="{ 'td-editable': canEditCycle }" :disabled="!canEditCycle" @click="startEdit('startDate')">{{ task.startDate || '—' }}</button>
-          </div>
-
-          <div class="td-prop">
-            <span class="td-prop-label">截止日期</span>
-            <span v-if="editingField === 'dueDate'" class="td-prop-edit">
-              <input v-model="editValue" type="date" class="td-input" aria-label="截止日期" @change="saveEdit" />
-            </span>
-            <button v-else type="button" class="td-prop-value td-prop-btn" :class="{ 'td-editable': canEditCycle }" :disabled="!canEditCycle" @click="startEdit('dueDate')">{{ task.dueDate || '—' }}</button>
-          </div>
-
-          <div class="td-prop">
-            <span class="td-prop-label">计划人天</span>
-            <span v-if="editingField === 'planDays'" class="td-prop-edit">
-              <input v-model="editValue" type="number" step="0.5" min="0.5" class="td-input" aria-label="计划人天" @keydown.enter.prevent="saveEdit" @change="saveEdit" />
-            </span>
-            <button v-else type="button" class="td-prop-value td-prop-btn" :class="{ 'td-editable': canEditCycle }" :disabled="!canEditCycle" @click="startEdit('planDays')">{{ Number(task.planDays) }} 人天</button>
-          </div>
-
-          <div class="td-prop">
-            <span class="td-prop-label">类别</span>
-            <span class="td-prop-value">{{ CATEGORY_TEXT[task.category] ?? task.category }}</span>
-          </div>
-
-          <div class="td-prop">
-            <span class="td-prop-label">工作类型</span>
-            <span class="td-prop-value">{{ extra.workTypeName || '—' }}</span>
-          </div>
-
-          <div class="td-prop">
-            <span class="td-prop-label">固定积分</span>
-            <span class="td-prop-value">{{ task.fixedPoints }}</span>
-          </div>
-
-          <div class="td-prop">
-            <span class="td-prop-label">进度</span>
-            <span class="td-prop-value td-progress">
-              <span class="td-progress-track"><span class="td-progress-bar" :style="{ width: Math.min(100, Math.max(0, task.progress)) + '%' }"></span></span>
-              {{ task.progress }}%
-            </span>
-          </div>
-
-          <div v-if="crossMonth" class="td-prop">
-            <span class="td-prop-label">跨月</span>
-            <span class="td-prop-value">预支 {{ crossMonth.prepaid }} 分</span>
-          </div>
-
-          <p v-if="editError && editingField !== 'title'" class="task-detail-error" role="alert">{{ editError }}</p>
-          <button v-if="editingField && editingField !== 'title'" type="button" class="td-cancel-edit" @click="cancelEdit">取消修改</button>
+          <TaskDetailProps
+            :task="task"
+            :extra="extra"
+            :can-edit-task="canEditTask"
+            :can-edit-cycle="canEditCycle"
+            :cross-month="crossMonth"
+            :owner-options="ownerOptions"
+            @saved="onTaskSaved"
+          />
         </aside>
       </div>
 
-      <button type="button" class="task-detail-back" @click="router.back()">返回</button>
-
-    </template>
+      <div class="td-bottom">
+        <el-button size="small" @click="router.back()">返回</el-button>
+      </div>
 
-    <BaseModal v-model:visible="cancelModalVisible" title="取消任务" :footer="false">
-      <div class="td-modal">
+      <el-dialog
+        v-model="cancelModalVisible"
+        title="取消任务"
+        width="420px"
+        append-to-body
+      >
         <p class="td-modal-text">
-          确定取消任务「{{ task?.title }}」吗？取消后任务不再执行，此操作不可撤销。
+          确定取消任务「{{ task.title }}」吗？取消后任务不再执行，此操作不可撤销。
         </p>
         <label v-if="cancelNeedsReason" class="td-modal-field">
           <span>取消原因（选填）</span>
-          <textarea v-model="cancelReason" class="td-input" rows="3" placeholder="可填写取消原因"></textarea>
+          <el-input
+            v-model="cancelReason"
+            type="textarea"
+            :rows="3"
+            placeholder="可填写取消原因"
+          />
         </label>
         <p v-if="cancelError" class="task-detail-error" role="alert">{{ cancelError }}</p>
-        <div class="td-modal-actions">
-          <BaseButton type="button" variant="secondary" size="sm" @click="cancelModalVisible = false">返回</BaseButton>
-          <BaseButton type="button" variant="danger" size="sm" :loading="cancelSubmitting" @click="confirmCancel">取消任务</BaseButton>
-        </div>
-      </div>
-    </BaseModal>
-
-    <BaseModal v-model:visible="progressModalVisible" title="更新进度" :footer="false">
-      <div class="td-modal">
+        <template #footer>
+          <el-button size="small" @click="cancelModalVisible = false">返回</el-button>
+          <el-button
+            size="small"
+            type="danger"
+            :loading="cancelSubmitting"
+            @click="confirmCancel"
+          >
+            取消任务
+          </el-button>
+        </template>
+      </el-dialog>
+
+      <el-dialog
+        v-model="progressModalVisible"
+        title="更新进度"
+        width="360px"
+        append-to-body
+      >
         <label class="td-modal-field">
           <span>当前进度（0-100）</span>
-          <input v-model="progressValue" type="number" min="0" max="100" class="td-input" />
+          <el-input-number
+            v-model="progressValue"
+            :min="0"
+            :max="100"
+            :step="1"
+            step-strictly
+          />
         </label>
         <p v-if="progressError" class="task-detail-error" role="alert">{{ progressError }}</p>
-        <div class="td-modal-actions">
-          <BaseButton type="button" variant="secondary" size="sm" @click="progressModalVisible = false">取消</BaseButton>
-          <BaseButton type="button" variant="primary" size="sm" @click="confirmProgress">保存进度</BaseButton>
-        </div>
-      </div>
-    </BaseModal>
-
-    <BaseModal v-model:visible="blockModalVisible" title="阻塞任务" :footer="false">
-      <div class="td-modal">
+        <template #footer>
+          <el-button size="small" @click="progressModalVisible = false">取消</el-button>
+          <el-button size="small" type="primary" @click="confirmProgress">保存进度</el-button>
+        </template>
+      </el-dialog>
+
+      <el-dialog
+        v-model="blockModalVisible"
+        title="阻塞任务"
+        width="420px"
+        append-to-body
+      >
         <label class="td-modal-field">
           <span>阻塞原因</span>
-          <textarea v-model="blockReason" class="td-input" rows="3" placeholder="请填写阻塞原因"></textarea>
+          <el-input
+            v-model="blockReason"
+            type="textarea"
+            :rows="3"
+            placeholder="请填写阻塞原因"
+          />
         </label>
         <label class="td-modal-field">
           <span>跟进日期</span>
-          <input v-model="blockFollowUp" type="date" class="td-input" />
+          <el-date-picker
+            v-model="blockFollowUp"
+            type="date"
+            value-format="YYYY-MM-DD"
+            placeholder="选择日期"
+          />
         </label>
         <p v-if="blockError" class="task-detail-error" role="alert">{{ blockError }}</p>
-        <div class="td-modal-actions">
-          <BaseButton type="button" variant="secondary" size="sm" @click="blockModalVisible = false">取消</BaseButton>
-          <BaseButton type="button" variant="primary" size="sm" @click="confirmBlock">确认阻塞</BaseButton>
-        </div>
-      </div>
-    </BaseModal>
+        <template #footer>
+          <el-button size="small" @click="blockModalVisible = false">取消</el-button>
+          <el-button size="small" type="primary" @click="confirmBlock">确认阻塞</el-button>
+        </template>
+      </el-dialog>
+    </template>
   </section>
 </template>
 
 <style scoped>
+.task-detail {
+  display: flex;
+  flex-direction: column;
+  gap: 12px;
+}
 
 .td-topbar {
   display: flex;
@@ -648,6 +735,7 @@ onMounted(() => {
   gap: 12px;
   padding: 6px 0;
 }
+
 .td-topbar-id {
   display: flex;
   align-items: center;
@@ -655,44 +743,70 @@ onMounted(() => {
   font-size: 12px;
   color: var(--muted);
 }
+
 .td-no {
   font-weight: 600;
-  color: var(--text);
-}
-.td-status-pill {
-  padding: 1px 8px;
-  border: 1px solid var(--border);
-  border-radius: 999px;
-  font-size: 11px;
+  color: var(--text, var(--fg));
 }
+
 .td-dot {
   display: inline-block;
   width: 8px;
   height: 8px;
-  margin-right: 6px;
   border-radius: 50%;
   border: 1.5px solid var(--muted);
   background: transparent;
   vertical-align: middle;
 }
-.td-dot[data-status="active"] { border-color: #f59e0b; background: #f59e0b; }
-.td-dot[data-status="todo"] { border-color: #6366f1; }
-.td-dot[data-status="blocked"] { border-color: #ef4444; background: #ef4444; }
-.td-dot[data-status="pending"] { border-color: #8b5cf6; background: #8b5cf6; }
-.td-dot[data-status="accepted"] { border-color: #22c55e; background: #22c55e; }
-.td-dot[data-status="rejected"] { border-color: #ef4444; }
+
+.td-dot[data-status='active'] {
+  border-color: var(--state-success);
+  background: var(--state-success);
+}
+
+.td-dot[data-status='blocked'] {
+  border-color: var(--state-danger);
+  background: var(--state-danger);
+}
+
+.td-dot[data-status='pending'] {
+  border-color: var(--state-warn);
+  background: var(--state-warn);
+}
+
+.td-dot[data-status='accepted'] {
+  border-color: var(--state-success);
+  background: var(--state-success);
+}
+
+.td-dot[data-status='rejected'] {
+  border-color: var(--state-danger);
+}
+
+.td-dot[data-status='todo'] {
+  border-color: var(--accent);
+}
+
+.td-topbar-actions {
+  display: flex;
+  align-items: center;
+  gap: 8px;
+}
+
 .td-layout {
   display: grid;
   grid-template-columns: minmax(0, 1fr) 280px;
   gap: 16px;
   align-items: start;
 }
+
 .td-main {
   display: flex;
   flex-direction: column;
   gap: 12px;
   min-width: 0;
 }
+
 .td-title {
   margin: 4px 0 0;
   font-size: 20px;
@@ -700,168 +814,27 @@ onMounted(() => {
   line-height: 1.4;
   border-radius: var(--r-sm);
 }
+
 .td-editable {
   cursor: pointer;
 }
+
 .td-editable:hover {
   background: var(--surface-2);
 }
+
 .td-title-edit {
   display: flex;
   gap: 6px;
   align-items: center;
 }
-.td-title-input {
+
+.td-title-edit .el-input {
   flex: 1;
-  font-size: 16px;
 }
+
 .td-side {
-  padding: 10px 12px;
-  border: 1px solid var(--border);
-  border-radius: var(--r-lg);
-  background: var(--surface);
-}
-.td-side-title {
-  font-size: 12px;
-  font-weight: 600;
-  margin-bottom: 4px;
-}
-.td-side-hint {
-  font-size: 11px;
-  color: var(--muted);
-  margin-bottom: 4px;
-}
-.td-prop {
-  display: grid;
-  grid-template-columns: 72px minmax(0, 1fr);
-  align-items: center;
-  min-height: 32px;
-  border-bottom: 1px solid var(--border-soft);
-  font-size: 12px;
-}
-.td-prop:last-of-type {
-  border-bottom: none;
-}
-.td-prop-label {
-  color: var(--muted);
-}
-.td-prop-value {
-  display: inline-flex;
-  align-items: center;
   min-width: 0;
-  padding: 3px 6px;
-  border-radius: var(--r-sm);
-  color: var(--text);
-  text-align: left;
-}
-.td-prop-btn {
-  border: none;
-  background: transparent;
-  font: inherit;
-  width: 100%;
-}
-.td-prop-btn:disabled {
-  cursor: default;
-}
-.td-priority {
-  font-weight: 600;
-}
-.td-priority[data-priority="P0"],
-.td-priority[data-priority="P1"] {
-  color: var(--state-danger);
-}
-.td-input {
-  width: 100%;
-  min-height: 28px;
-  padding: 3px 8px;
-  border: 1px solid var(--border);
-  border-radius: var(--r-sm);
-  background: var(--surface);
-  color: var(--text);
-  font: inherit;
-  font-size: 12px;
-}
-.td-input:focus {
-  outline: 2px solid var(--accent);
-  outline-offset: 1px;
-}
-.td-progress {
-  gap: 6px;
-}
-.td-progress-track {
-  width: 80px;
-  height: 4px;
-  border-radius: 999px;
-  background: var(--surface-2);
-  overflow: hidden;
-}
-.td-progress-bar {
-  display: block;
-  height: 100%;
-  background: var(--accent);
-}
-.td-cancel-edit {
-  margin-top: 6px;
-  border: none;
-  background: transparent;
-  color: var(--muted);
-  font-size: 11px;
-  cursor: pointer;
-}
-.td-modal {
-  display: flex;
-  flex-direction: column;
-  gap: 10px;
-}
-.td-modal-text {
-  font-size: 13px;
-  line-height: 1.6;
-}
-.td-modal-field {
-  display: flex;
-  flex-direction: column;
-  gap: 4px;
-  font-size: 12px;
-  color: var(--muted);
-}
-.td-modal-actions {
-  display: flex;
-  justify-content: flex-end;
-  gap: 8px;
-}
-@media (max-width: 960px) {
-  .td-layout {
-    grid-template-columns: 1fr;
-  }
-}
-.task-detail {
-  display: flex;
-  flex-direction: column;
-  gap: 11px;
-}
-
-.task-detail-breadcrumb {
-  display: flex;
-  gap: 5px;
-  font-size: 10.5px;
-  color: var(--muted);
-}
-
-.task-detail-breadcrumb a {
-  color: var(--muted);
-}
-
-.task-detail-breadcrumb a:hover {
-  color: var(--accent);
-}
-
-.task-detail-error {
-  padding: 7px 10px;
-  border: 1px solid var(--danger-border);
-  border-radius: var(--r-md);
-  background: var(--danger-soft);
-  color: var(--state-danger);
-  font-size: 11px;
 }
 
 .task-detail-card {
@@ -869,6 +842,7 @@ onMounted(() => {
   border: 1px solid var(--border);
   border-radius: var(--r-lg);
   background: var(--surface);
+  box-shadow: none;
 }
 
 .task-detail-card h2 {
@@ -894,21 +868,47 @@ onMounted(() => {
   margin-bottom: 2px;
 }
 
-.task-detail-back {
-  align-self: flex-start;
-  height: 28px;
-  padding: 0 10px;
-  border: 1px solid var(--border);
-  border-radius: var(--r-sm);
-  background: var(--surface);
-  color: var(--muted);
+.task-detail-error {
+  padding: 7px 10px;
+  border: 1px solid var(--danger-border);
+  border-radius: var(--r-md);
+  background: var(--danger-soft);
+  color: var(--state-danger);
   font-size: 11px;
 }
 
+.task-detail-back,
+.td-bottom {
+  display: flex;
+  justify-content: flex-start;
+}
+
+.td-danger-item {
+  color: var(--state-danger);
+}
+
+.td-modal-text {
+  margin: 0 0 12px;
+  font-size: 13px;
+  line-height: 1.6;
+}
+
+.td-modal-field {
+  display: flex;
+  flex-direction: column;
+  gap: 4px;
+  margin-bottom: 10px;
+  font-size: 12px;
+  color: var(--muted);
+}
+
 .evidence-list {
   display: flex;
   flex-direction: column;
   gap: 7px;
+  list-style: none;
+  padding: 0;
+  margin: 0;
 }
 
 .evidence-list li {
@@ -939,4 +939,10 @@ onMounted(() => {
   font-size: 11.5px;
   white-space: pre-wrap;
 }
+
+@media (max-width: 1100px) {
+  .td-layout {
+    grid-template-columns: 1fr;
+  }
+}
 </style>
diff --git a/docs/runs/EP-03/r0-frontend-prompt.md b/docs/runs/EP-03/r0-frontend-prompt.md
new file mode 100644
index 0000000..f4248f1
--- /dev/null
+++ b/docs/runs/EP-03/r0-frontend-prompt.md
@@ -0,0 +1,5846 @@
+# EP-03 第 0 轮 frontend 提示词（2026-12-15 20:42:34 北京时间）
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
+## 任务 EP-03 EP-03 任务详情页（TaskDetailView）迁移到 Element Plus，Plane 风格左正文右属性栏
+
+模型档位：pro
+
+## 文件范围（硬性规则）
+- 可写（只有这些）：
+  - apps/web/src/views/TaskDetailView.vue
+  - apps/web/src/views/TaskDetailView.spec.ts
+  - apps/web/src/components/tasks/TaskDetailProps.vue
+  - apps/web/src/components/tasks/TaskDetailProps.spec.ts
+- 明确禁止修改（deny，写了会被丢弃并记违规）：
+  - apps/api/**
+  - packages/**
+  - apps/web/package.json
+  - pnpm-lock.yaml
+  - apps/web/src/router/**
+  - apps/web/src/stores/**
+  - apps/web/src/layouts/**
+  - apps/web/src/api/**
+  - apps/web/src/layout/**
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
+- D1 详情页为左正文右属性栏，草稿/未开始属性可行内编辑，其余只读　〔验证：审阅/测试〕
+- D2 主按钮一个，其余在更多菜单，危险项红色确认　〔验证：审阅/测试〕
+- D3 无 window.prompt/confirm，对话框均为 Element Plus　〔验证：审阅/测试〕
+- D4 lint/typecheck/test/build 全绿，已有用例不删　〔验证：审阅/测试〕
+通用：pnpm lint/typecheck/test/build 全绿；无 any/@ts-ignore；无密钥；SQL 参数化；写入范围外零改动。
+
+## 允许写入范围
+- apps/web/src/views/TaskDetailView.vue
+- apps/web/src/views/TaskDetailView.spec.ts
+- apps/web/src/components/tasks/TaskDetailProps.vue
+- apps/web/src/components/tasks/TaskDetailProps.spec.ts
+
+## 具体要求
+严格按 docs/specs/EP-03.md 实现（product 角色编写、总管审核）。参考资料与公共约定见 docs/design/ep-migration.md。页面必须使用 Element Plus（main.ts 已全量注册，confirm 工具在 apps/web/src/utils/confirm.ts）。若规格与上下文中的实际代码不一致，以实际代码为准并在 concerns 里说明。只写允许范围内的文件，已有测试用例名不得删除，不用 any/@ts-ignore/v-html/window.prompt/window.confirm。 【外框已换成 pure-admin-thin 模板（12/15 17:47 用户决定，见 docs/plan.md §19）：规格里说的 AppShell/外框指 apps/web/src/layout/** 与 src/router/**、src/store/**，一律不准动；页面路由为 /dashboard、/my-work 等，顶部面包屑和标签页由模板提供，页面内容区只写自己的标题行与内容；颜色用 CSS 变量，主色 indigo。】 【总管裁决（12/15）：① Clock 规则只适用后端，前端取日期可直接 new Date()，不要新建 clock.ts。② docs/runs/** 是流水线写的，不算越界。③ 属性栏「负责人」：有 task.create 权限且任务为草稿/未开始时可点选编辑，下拉选项用 api/tasks.ts 已有的 listOwnerOptions，保存走现有 patch(`/tasks/{id}`, { body: { owner_id } })；「工作类型」目前后端更新接口不支持修改，保持只读并在 concerns 说明。④ 弹窗禁止 window.prompt/confirm，更新进度/阻塞用 el-dialog。⑤ 行点击/跳转用 router.push。】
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
+        epThemeColor?: 
…（diff 截断）
```
请输出 json。