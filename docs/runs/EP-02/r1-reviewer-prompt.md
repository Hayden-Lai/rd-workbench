# EP-02 第 1 轮 reviewer 提示词（2026-12-15 21:38:20 北京时间）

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

## 任务 EP-02 EP-02 我的计划与任务（MyWorkView/任务列表）迁移到 Element Plus，更新进度与阻塞改对话框
## DoD
- D1 列表、筛选、分页使用 Element Plus　〔验证：审阅/测试〕
- D2 更新进度、阻塞、取消均为 Element Plus 对话框/确认，无 window.prompt/confirm　〔验证：审阅/测试〕
- D3 每行一个主按钮，其余在更多菜单，无权限按钮隐藏　〔验证：审阅/测试〕
- D4 lint/typecheck/test/build 全绿，已有用例不删　〔验证：审阅/测试〕
## 允许写入范围
apps/web/src/views/MyWorkView.vue
apps/web/src/views/MyWorkView.spec.ts
apps/web/src/components/tasks/TaskList.vue
apps/web/src/components/tasks/TaskList.spec.ts
apps/web/src/components/tasks/PlanActions.vue
apps/web/src/components/tasks/PlanActions.spec.ts
apps/web/src/components/tasks/WipHint.vue
apps/web/src/components/tasks/LoadBar.vue
apps/web/src/components/tasks/LoadBar.spec.ts
## 具体要求
严格按 docs/specs/EP-02.md 实现（product 角色编写、总管审核）。参考资料与公共约定见 docs/design/ep-migration.md。页面必须使用 Element Plus（main.ts 已全量注册，confirm 工具在 apps/web/src/utils/confirm.ts）。若规格与上下文中的实际代码不一致，以实际代码为准并在 concerns 里说明。只写允许范围内的文件，已有测试用例名不得删除，不用 any/@ts-ignore/v-html/window.prompt/window.confirm。 【外框已换成 pure-admin-thin 模板（12/15 17:47 用户决定，见 docs/plan.md §19）：规格里说的 AppShell/外框指 apps/web/src/layout/** 与 src/router/**、src/store/**，一律不准动；页面路由为 /dashboard、/my-work 等，顶部面包屑和标签页由模板提供，页面内容区只写自己的标题行与内容；颜色用 CSS 变量，主色 indigo。】 【总管裁决（12/15）：① 外框已换成 pure-admin-thin 模板，apps/web/src/layout/**、router/**、store/**、stores/** 不准动。② Clock 规则只适用后端，前端可直接 new Date()，不要新建 clock.ts。③ docs/runs/** 是流水线写的，不算越界。④ MyWorkView.vue 已由 EP-09/EP-09b 改成 el-tabs「计划 | 任务」，「计划」页签（components/tasks/MyPlanTab.vue）已经完成，**不要改 MyPlanTab.vue，也不要破坏页签结构**；本任务只迁移「任务」页签里的内容（列表/看板切换、快捷筛选、TaskList 等）并去掉其中的浏览器原生 prompt。⑤ 任务列表和详情不单独出设计稿，直接用模板/Element Plus 风格。⑥ 跳转用 router.push。】
## 检查结果
- lint：通过
```

```
- typecheck：失败
```
【关键报错行】
src/components/tasks/TaskList.vue(162,64): error TS2345: Argument of type 'DefaultRow' is not assignable to parameter of type 'Task'.
src/components/tasks/TaskList.vue(174,36): error TS2345: Argument of type 'DefaultRow' is not assignable to parameter of type 'Task'.
src/components/tasks/TaskList.vue(182,44): error TS2345: Argument of type 'DefaultRow' is not assignable to parameter of type 'Task'.
src/components/tasks/TaskList.vue(185,63): error TS2345: Argument of type 'DefaultRow' is not assignable to parameter of type 'Task'.
src/components/tasks/TaskList.vue(195,42): error TS2345: Argument of type 'DefaultRow' is not assignable to parameter of type 'Task'.
src/components/tasks/TaskList.vue(196,55): error TS2345: Argument of type 'DefaultRow' is not assignable to parameter of type 'Task'.
src/components/tasks/TaskList.vue(201,44): error TS2345: Argument of type 'DefaultRow' is not assignable to parameter of type 'Task'.
src/components/tasks/TaskList.vue(202,57): error TS2345: Argument of type 'DefaultRow' is not assignable to parameter of type 'Task'.
src/components/tasks/TaskList.vue(207,43): error TS2345: Argument of type 'DefaultRow' is not assignable to parameter of type 'Task'.
src/components/tasks/TaskList.vue(208,56): error TS2345: Argument of type 'DefaultRow' is not assignable to parameter of type 'Task'.
src/components/tasks/TaskList.vue(213,43): error TS2345: Argument of type 'DefaultRow' is not assignable to parameter of type 'Task'.
 ERR_PNPM_RECURSIVE_RUN_FIRST_FAIL  @rdw/web@0.0.0 typecheck: `vue-tsc --noEmit -p tsconfig.json`
【输出末尾】
src/components/tasks/TaskList.vue(196,55): error TS2345: Argument of type 'DefaultRow' is not assignable to parameter of type 'Task'.
  Type 'DefaultRow' is missing the following properties from type 'Task': id, taskNo, title, status, and 7 more.
src/components/tasks/TaskList.vue(201,44): error TS2345: Argument of type 'DefaultRow' is not assignable to parameter of type 'Task'.
  Type 'DefaultRow' is missing the following properties from type 'Task': id, taskNo, title, status, and 7 more.
src/components/tasks/TaskList.vue(202,57): error TS2345: Argument of type 'DefaultRow' is not assignable to parameter of type 'Task'.
  Type 'DefaultRow' is missing the following properties from type 'Task': id, taskNo, title, status, and 7 more.
src/components/tasks/TaskList.vue(207,43): error TS2345: Argument of type 'DefaultRow' is not assignable to parameter of type 'Task'.
  Type 'DefaultRow' is missing the following properties from type 'Task': id, taskNo, title, status, and 7 more.
src/components/tasks/TaskList.vue(208,56): error TS2345: Argument of type 'DefaultRow' is not assignable to parameter of type 'Task'.
  Type 'DefaultRow' is missing the following properties from type 'Task': id, taskNo, title, status, and 7 more.
src/components/tasks/TaskList.vue(213,43): error TS2345: Argument of type 'DefaultRow' is not assignable to parameter of type 'Task'.
  Type 'DefaultRow' is missing the following properties from type 'Task': id, taskNo, title, status, and 7 more.
/workspace/projects/rd-ep/apps/web:
 ERR_PNPM_RECURSIVE_RUN_FIRST_FAIL  @rdw/web@0.0.0 typecheck: `vue-tsc --noEmit -p tsconfig.json`
Exit status 2
```
- test：失败
```
【关键报错行】
 ❯ src/components/tasks/PlanActions.spec.ts (3 tests | 1 failed) 216ms
   × mywork plan actions > 异议弹窗校验 10 字后提交 141ms
     → expected '确认计划  提出异议 提出计划异议异议原因2 / 200取消 提交异议' to contain '至少 10 个字'
 ❯ src/views/TaskDetailView.spec.ts (10 tests | 2 failed) 9277ms
   × task detail start and evidence > pending 负责人无证据表单且无开始 21ms
     → expected 'T-009待验收测试任务证据与验收暂未提交证据属性状态 待验收负责人负责人…' not to contain '提交证据'
   × task detail inline edit > 草稿任务点击优先级可行内编辑并调用 PATCH 544ms
 ❯ src/components/tasks/TaskList.spec.ts (6 tests | 3 failed) 1546ms
   × TaskList > 渲染任务行、状态标签颜色与操作按钮 664ms
     → expected 'Total 0 1' to contain 'T-1'
   × TaskList > 草稿任务显示开始按钮和取消任务菜单项 190ms
     → expected 'Total 0 1' to contain '开始'
   × TaskList > 点击取消任务 emit cancel 事件 157ms
 ❯ src/views/MyWorkView.spec.ts (7 tests | 7 failed) 13565ms
   × MyWorkView > 加载计划与任务，列表/看板切换，月份切换重新加载 2395ms
   × MyWorkView > BOSS 角色请求全部任务且显示 BOSS 视图提示 1898ms
   × MyWorkView > 工程师角色请求我的任务且不显示 BOSS 视图提示 1549ms
   × MyWorkView > 更新进度对话框提交调用接口一次且参数正确 1818ms
   × MyWorkView > 阻塞原因少于 5 字提交按钮禁用 1671ms
   × MyWorkView > 取消草稿任务确认后才调用接口、取消确认不调用 1821ms
   × MyWorkView > 页面不再调用 window.prompt/confirm 2410ms
 Test Files  4 failed | 56 passed (60)
      Tests  13 failed | 313 passed (326)
     Errors  96 errors
 ERR_PNPM_RECURSIVE_RUN_FIRST_FAIL  @rdw/web@0.0.0 test: `vitest run --passWithNoTests`
[Vue warn]: Unhandled error during execution of app errorHandler
ElementPlusError: [el-radio] [API] label act as value is about to be deprecated in version 3.0.0, please use value instead.
    at debugWarn (file:///workspace/projects/rd-ep/node_modules/.pnpm/element-plus@2.14.9_vue@3.5.47_typescript@5.9.3_/packages/utils/error.ts:19:9)
    at callWithErrorHandling (/workspace/projects/rd-ep/node_modules/.pnpm/@vue+runtime-core@3.5.47/node_modules/@vue/runtime-core/dist/runtime-core.cjs.js:200:19)
    at callWithAsyncErrorHandling (/workspace/projects/rd-ep/node_modules/.pnpm/@vue+runtime-core@3.5.47/node_modules/@vue/runtime-core/dist/runtime-core.cjs.js:207:17)
Unhandled error during execution of watcher callback {
Unhandled error during execution of watcher callback { tabs: [Getter/Setter], tabRefs: [Getter/Setter] } at <ElTabBar>
Unhandled error during execution of mounted hook {
⎯⎯⎯⎯⎯⎯ Failed Tests 13 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  src/views/MyWorkView.spec.ts > MyWorkView > 加载计划与任务，列表/看板切换，月份切换重新加载
Unknown Error: Maximum recursive updates exceeded in component <ElSelect>. This means you have a reactive effect that is mutating its own dependencies and thus recursively triggering itself. Possible sources include component template, render function, updated hook or watcher source function.
 FAIL  src/views/MyWorkView.spec.ts > MyWorkView > BOSS 角色请求全部任务且显示 BOSS 视图提示
 FAIL  src/views/MyWorkView.spec.ts > MyWorkView > 工程师角色请求我的任务且不显示 BOSS 视图提示
 FAIL  src/views/MyWorkView.spec.ts > MyWorkView > 更新进度对话框提交调用接口一次且参数正确
 FAIL  src/views/MyWorkView.spec.ts > MyWorkView > 阻塞原因少于 5 字提交按钮禁用
 FAIL  src/views/MyWorkView.spec.ts > MyWorkView > 取消草稿任务确认后才调用接口、取消确认不调用
 FAIL  src/views/MyWorkView.spec.ts > MyWorkView > 页面不再调用 window.prompt/confirm
 FAIL  src/views/TaskDetailView.spec.ts > task detail start and evidence > pending 负责人无证据表单且无开始
AssertionError: expected 'T-009待验收测试任务证据与验收暂未提交证据属性状态 待验收负责人负责人…' not to contain '提交证据'
Expected: "提交证据"
 FAIL  src/views/TaskDetailView.spec.ts > task detail inline edit > 草稿任务点击优先级可行内编辑并调用 PATCH
 FAIL  src/components/tasks/PlanActions.spec.ts > mywork plan actions > 异议弹窗校验 10 字后提交
AssertionError: expected '确认计划  提出异议 提出计划异议异议原因2 / 200取消 提交异议' to contain '至少 10 个字'
Expected: "至少 10 个字"
 FAIL  src/components/tasks/TaskList.spec.ts > TaskList > 渲染任务行、状态标签颜色与操作按钮
AssertionError: expected 'Total 0 1' to contain 'T-1'
Expected: "T-1"
 FAIL  src/components/tasks/TaskList.spec.ts > TaskList > 草稿任务显示开始按钮和取消任务菜单项
AssertionError: expected 'Total 0 1' to contain '开始'
Expected: "开始"
 FAIL  src/components/tasks/TaskList.spec.ts > TaskList > 点击取消任务 emit cancel 事件
Error: Cannot call trigger on an empty DOMWrap
```
- build：通过
```

```
## diff（docs/api/openapi.yaml、packages/shared/src/api-types.gen.ts 是流水线自动生成物，已从 diff 中排除，不要把它们判为违规）
```diff
diff --git a/apps/web/src/components/tasks/PlanActions.spec.ts b/apps/web/src/components/tasks/PlanActions.spec.ts
index 1ffc652..6fecf6c 100644
--- a/apps/web/src/components/tasks/PlanActions.spec.ts
+++ b/apps/web/src/components/tasks/PlanActions.spec.ts
@@ -1,6 +1,7 @@
 import { beforeEach, describe, expect, it, vi } from 'vitest';
 import { flushPromises, mount } from '@vue/test-utils';
 import { defineComponent, h } from 'vue';
+import ElementPlus from 'element-plus';
 
 vi.mock('../../api/plans', () => ({
   confirmPlan: vi.fn(),
@@ -29,7 +30,10 @@ const TeleportStub = defineComponent({
   },
 });
 
-const global = { stubs: { Teleport: TeleportStub } };
+const global = {
+  plugins: [ElementPlus],
+  stubs: { Teleport: TeleportStub },
+};
 
 beforeEach(() => {
   vi.clearAllMocks();
@@ -44,7 +48,7 @@ describe('mywork plan actions', () => {
     expect(wrapper.text()).toContain('提出异议');
 
     const confirmButton = wrapper
-      .findAll('button')
+      .findAll('.el-button')
       .find((button) => button.text() === '确认计划');
     await confirmButton?.trigger('click');
     await flushPromises();
@@ -56,16 +60,16 @@ describe('mywork plan actions', () => {
   it('异议弹窗校验 10 字后提交', async () => {
     const wrapper = mount(PlanActions, { props: { plan }, global });
     const objectButton = wrapper
-      .findAll('button')
+      .findAll('.el-button')
       .find((button) => button.text() === '提出异议');
     await objectButton?.trigger('click');
 
-    const textarea = wrapper.find('textarea');
+    const textarea = wrapper.find('.el-textarea__inner');
     expect(textarea.exists()).toBe(true);
     await textarea.setValue('太短');
 
     const submit = wrapper
-      .findAll('button')
+      .findAll('.el-button')
       .find((button) => button.text() === '提交异议');
     await submit?.trigger('click');
     expect(wrapper.text()).toContain('至少 10 个字');
diff --git a/apps/web/src/components/tasks/PlanActions.vue b/apps/web/src/components/tasks/PlanActions.vue
index 5bfd1e8..02de1fd 100644
--- a/apps/web/src/components/tasks/PlanActions.vue
+++ b/apps/web/src/components/tasks/PlanActions.vue
@@ -1,9 +1,5 @@
 <script setup lang="ts">
 import { computed, ref } from 'vue';
-import BaseButton from '../base/BaseButton.vue';
-import BaseModal from '../base/BaseModal.vue';
-import BaseTag from '../base/BaseTag.vue';
-import FormTextarea from '../form/FormTextarea.vue';
 import { ApiError } from '../../api/client';
 import { confirmPlan, objectPlan, type Plan } from '../../api/plans';
 
@@ -33,6 +29,10 @@ const statusLabel = computed(() => {
   return '草稿';
 });
 
+const statusTagType = computed(() =>
+  props.plan?.status === 'confirmed' ? 'success' : 'info',
+);
+
 function messageOf(cause: unknown): string {
   return cause instanceof ApiError ? cause.message : '操作失败，请稍后重试';
 }
@@ -78,52 +78,52 @@ async function submitObjection(): Promise<void> {
 <template>
   <div class="plan-actions">
     <template v-if="plan">
-      <BaseTag v-if="!isDraft" color="success">{{ statusLabel }}</BaseTag>
+      <el-tag v-if="!isDraft" :type="statusTagType" size="small">
+        {{ statusLabel }}
+      </el-tag>
       <template v-else>
-        <BaseButton
-          type="button"
-          variant="primary"
-          size="sm"
+        <el-button
+          type="primary"
+          size="small"
           :loading="loading || submitting"
           @click="handleConfirm"
         >
           确认计划
-        </BaseButton>
-        <BaseButton
-          type="button"
-          variant="secondary"
-          size="sm"
+        </el-button>
+        <el-button
+          size="small"
           :disabled="submitting"
           @click="openObjection"
         >
           提出异议
-        </BaseButton>
+        </el-button>
       </template>
     </template>
 
-    <BaseModal v-model:visible="modalVisible" title="提出计划异议" :footer="false">
-      <FormTextarea
-        v-model="reason"
-        label="异议原因"
-        :rows="4"
-        required
-        :error="reasonError"
-      />
-      <div class="plan-actions-modal-footer">
-        <BaseButton type="button" variant="secondary" size="sm" @click="modalVisible = false">
-          取消
-        </BaseButton>
-        <BaseButton
-          type="button"
-          variant="primary"
-          size="sm"
+    <el-dialog v-model="modalVisible" title="提出计划异议" width="480px">
+      <el-form label-position="top">
+        <el-form-item label="异议原因" required :error="reasonError">
+          <el-input
+            v-model="reason"
+            type="textarea"
+            :rows="4"
+            maxlength="200"
+            show-word-limit
+            placeholder="请输入异议原因"
+          />
+        </el-form-item>
+      </el-form>
+      <template #footer>
+        <el-button @click="modalVisible = false">取消</el-button>
+        <el-button
+          type="primary"
           :loading="submitting"
           @click="submitObjection"
         >
           提交异议
-        </BaseButton>
-      </div>
-    </BaseModal>
+        </el-button>
+      </template>
+    </el-dialog>
   </div>
 </template>
 
@@ -133,11 +133,4 @@ async function submitObjection(): Promise<void> {
   align-items: center;
   gap: 8px;
 }
-
-.plan-actions-modal-footer {
-  display: flex;
-  justify-content: flex-end;
-  gap: 8px;
-  margin-top: 12px;
-}
 </style>
diff --git a/apps/web/src/components/tasks/TaskList.spec.ts b/apps/web/src/components/tasks/TaskList.spec.ts
index 03baf76..07e9c88 100644
--- a/apps/web/src/components/tasks/TaskList.spec.ts
+++ b/apps/web/src/components/tasks/TaskList.spec.ts
@@ -1,46 +1,137 @@
-import { describe, expect, it } from 'vitest';
-import { mount } from '@vue/test-utils';
+import { beforeEach, describe, expect, it, vi } from 'vitest';
+import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
+import ElementPlus from 'element-plus';
 import TaskList from './TaskList.vue';
 import type { Task } from '../../api/tasks';
+import { createAppPinia } from '../../stores';
+import { useSessionStore } from '../../stores/session';
 
-const tasks: Task[] = [
-  {
-    id: 1,
-    taskNo: 'T-1',
-    title: '进行中的任务',
-    status: 'active',
-    priority: 'P1',
-    dueDate: '2026-12-20',
-    progress: 30,
-    category: 'A',
-    planDays: 2,
-    ownerName: '张三',
-    periodMonth: '2026-12',
-  },
-  {
-    id: 2,
-    taskNo: 'T-2',
-    title: '阻塞的任务',
-    status: 'blocked',
-    priority: 'P0',
-    dueDate: '2026-12-18',
-    progress: 50,
-    category: 'B',
-    planDays: 1,
-    ownerName: '张三',
-    periodMonth: '2026-12',
-  },
-];
-
-const global = { stubs: { RouterLink: { template: '<a><slot /></a>' } } };
+const TASK_ACTIVE = {
+  id: 1,
+  taskNo: 'T-1',
+  title: '进行中的任务',
+  status: 'active',
+  priority: 'P1',
+  dueDate: '2026-12-20',
+  progress: 30,
+  category: 'A',
+  planDays: 2,
+  ownerName: '张三',
+  periodMonth: '2026-12',
+} satisfies Task;
+
+const TASK_BLOCKED = {
+  id: 2,
+  taskNo: 'T-2',
+  title: '阻塞的任务',
+  status: 'blocked',
+  priority: 'P0',
+  dueDate: '2026-12-18',
+  progress: 50,
+  category: 'B',
+  planDays: 1,
+  ownerName: '张三',
+  periodMonth: '2026-12',
+} satisfies Task;
+
+const TASK_DRAFT = {
+  id: 3,
+  taskNo: 'T-3',
+  title: '草稿任务',
+  status: 'draft',
+  priority: 'P2',
+  dueDate: '2026-12-22',
+  progress: 0,
+  category: 'A',
+  planDays: 1,
+  ownerName: '张三',
+  periodMonth: '2026-12',
+} satisfies Task;
+
+const TASK_PENDING = {
+  id: 4,
+  taskNo: 'T-4',
+  title: '待验收任务',
+  status: 'pending',
+  priority: 'P3',
+  dueDate: '2026-12-21',
+  progress: 80,
+  category: 'A',
+  planDays: 1,
+  ownerName: '张三',
+  periodMonth: '2026-12',
+} satisfies Task;
+
+function createWrapper(
+  taskItems: Task[],
+  extraProps: Partial<{
+    total: number;
+    page: number;
+    pageSize: number;
+    emptyText: string;
+    loading: boolean;
+  }> = {},
+) {
+  const pinia = createAppPinia();
+  const session = useSessionStore(pinia);
+  session.permissions = ['task.progress'];
+
+  return mount(TaskList, {
+    props: { tasks: taskItems, ...extraProps },
+    global: {
+      plugins: [pinia, ElementPlus],
+      stubs: {
+        RouterLink: { template: '<a><slot /></a>' },
+      },
+    },
+    attachTo: document.body,
+  });
+}
+
+async function openRowMenu(wrapper: VueWrapper, taskId: number): Promise<void> {
+  const trigger = wrapper.find(`[data-task-id="${taskId}"] .el-dropdown`);
+  await trigger.trigger('click');
+  await flushPromises();
+}
+
+function findMenuItem(wrapper: VueWrapper, text: string) {
+  const items = wrapper
+    .findAll('.el-dropdown-menu__item')
+    .filter((item) => item.text().includes(text));
+  return items[items.length - 1];
+}
+
+function installResizeObserver(): void {
+  if (!window.ResizeObserver) {
+    window.ResizeObserver = class ResizeObserverMock {
+      observe(): void {}
+      unobserve(): void {}
+      disconnect(): void {}
+    } as unknown as typeof ResizeObserver;
+  }
+}
+
+beforeEach(() => {
+  vi.restoreAllMocks();
+  installResizeObserver();
+  document.body.replaceChildren();
+});
 
 describe('TaskList', () => {
-  it('渲染任务行、状态标签颜色与操作按钮', () => {
-    const wrapper = mount(TaskList, { props: { tasks }, global });
-    expect(wrapper.findAll('tbody tr')).toHaveLength(2);
+  it('渲染任务行、状态标签颜色与操作按钮', async () => {
+    const wrapper = createWrapper([TASK_ACTIVE, TASK_BLOCKED]);
+    expect(wrapper.findAll('.el-table__body tr')).toHaveLength(2);
     expect(wrapper.text()).toContain('T-1');
-    expect(wrapper.find('[data-task-id="1"] .tag').classes()).toContain('tag-success');
-    expect(wrapper.find('[data-task-id="2"] .tag').classes()).toContain('tag-danger');
+    expect(wrapper.find('[data-task-id="1"] .status-dot').classes()).toContain(
+      'status-dot--active',
+    );
+    expect(wrapper.find('[data-task-id="2"] .status-dot').classes()).toContain(
+      'status-dot--blocked',
+    );
+
+    await openRowMenu(wrapper, 1);
+    await openRowMenu(wrapper, 2);
+
     expect(wrapper.text()).toContain('更新进度');
     expect(wrapper.text()).toContain('阻塞');
     expect(wrapper.text()).toContain('解除阻塞');
@@ -48,10 +139,52 @@ describe('TaskList', () => {
   });
 
   it('空态显示提示', () => {
-    const wrapper = mount(TaskList, {
-      props: { tasks: [], emptyText: '暂无任务' },
-      global,
-    });
+    const wrapper = createWrapper([], { emptyText: '暂无任务' });
     expect(wrapper.text()).toContain('暂无任务');
   });
+
+  it('草稿任务显示开始按钮和取消任务菜单项', async () => {
+    const wrapper = createWrapper([TASK_DRAFT]);
+    expect(wrapper.text()).toContain('开始');
+
+    await openRowMenu(wrapper, 3);
+    expect(wrapper.text()).toContain('取消任务');
+  });
+
+  it('待验收任务不显示操作按钮', () => {
+    const wrapper = createWrapper([TASK_PENDING]);
+    expect(wrapper.text()).not.toContain('更新进度');
+    expect(wrapper.text()).not.toContain('阻塞');
+    expect(wrapper.text()).not.toContain('提交验收');
+    expect(wrapper.text()).not.toContain('取消任务');
+    expect(wrapper.text()).not.toContain('开始');
+  });
+
+  it('点击取消任务 emit cancel 事件', async () => {
+    const wrapper = createWrapper([TASK_DRAFT]);
+    await openRowMenu(wrapper, 3);
+
+    const cancelItem = findMenuItem(wrapper, '取消任务');
+    await cancelItem?.trigger('click');
+
+    expect(wrapper.emitted('cancel')?.[0]?.[0]).toEqual(TASK_DRAFT);
+  });
+
+  it('分页变化 emit page-change 事件', async () => {
+    const wrapper = createWrapper([TASK_ACTIVE], {
+      total: 50,
+      page: 1,
+      pageSize: 20,
+    });
+    await flushPromises();
+
+    const nextButton = wrapper.find('.el-pagination .btn-next');
+    await nextButton.trigger('click');
+    await flushPromises();
+
+    expect(wrapper.emitted('pageChange')?.[0]?.[0]).toEqual({
+      page: 2,
+      pageSize: 20,
+    });
+  });
 });
diff --git a/apps/web/src/components/tasks/TaskList.vue b/apps/web/src/components/tasks/TaskList.vue
index 9e37047..18eb592 100644
--- a/apps/web/src/components/tasks/TaskList.vue
+++ b/apps/web/src/components/tasks/TaskList.vue
@@ -1,32 +1,39 @@
 <script setup lang="ts">
-import BaseEmpty from '../base/BaseEmpty.vue';
-import BaseLoading from '../base/BaseLoading.vue';
-import BaseTag from '../base/BaseTag.vue';
+import { computed } from 'vue';
+import { usePermission } from '../../composables/usePermission';
 import type { Task } from '../../api/tasks';
 
-withDefaults(
+const props = withDefaults(
   defineProps<{
     tasks: Task[];
     loading?: boolean;
     emptyText?: string;
+    total?: number;
+    page?: number;
+    pageSize?: number;
   }>(),
-  { loading: false, emptyText: '暂无任务' },
+  {
+    loading: false,
+    emptyText: '暂无任务',
+    total: 0,
+    page: 1,
+    pageSize: 20,
+  },
 );
 
 const emit = defineEmits<{
-  action: [payload: { type: 'progress' | 'block' | 'unblock' | 'submit'; task: Task }];
+  action: [
+    payload: {
+      type: 'start' | 'progress' | 'block' | 'unblock' | 'submit';
+      task: Task;
+    },
+  ];
+  cancel: [task: Task];
+  pageChange: [payload: { page: number; pageSize: number }];
 }>();
 
-const STATUS_COLOR: Record<string, 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'info'> = {
-  draft: 'default',
-  todo: 'info',
-  active: 'success',
-  blocked: 'danger',
-  pending: 'warning',
-  accepted: 'primary',
-  rejected: 'danger',
-  cancelled: 'default',
-};
+const { hasPermission } = usePermission();
+const canEdit = computed(() => hasPermission('task.progress'));
 
 const STATUS_LABEL: Record<string, string> = {
   draft: '草稿',
@@ -39,98 +46,217 @@ const STATUS_LABEL: Record<string, string> = {
   cancelled: '已取消',
 };
 
+const PRIORITY_TYPE: Record<string, 'danger' | 'warning' | 'primary' | 'info'> = {
+  P0: 'danger',
+  P1: 'warning',
+  P2: 'primary',
+  P3: 'info',
+};
+
+const todayText = new Intl.DateTimeFormat('en-CA', {
+  timeZone: 'Asia/Shanghai',
+}).format(new Date());
+
+function isOverdue(task: Task): boolean {
+  return (
+    Boolean(task.dueDate) &&
+    task.dueDate < todayText &&
+    !['accepted', 'cancelled'].includes(task.status)
+  );
+}
+
+function canStart(task: Task): boolean {
+  return canEdit.value && ['draft', 'todo'].includes(task.status);
+}
+
 function canProgress(task: Task): boolean {
-  return task.status === 'active' || task.status === 'blocked';
+  return (
+    canEdit.value && ['active', 'blocked'].includes(task.status)
+  );
 }
 
 function canBlock(task: Task): boolean {
-  return task.status === 'active';
+  return canEdit.value && task.status === 'active';
 }
 
 function canUnblock(task: Task): boolean {
-  return task.status === 'blocked';
+  return canEdit.value && task.status === 'blocked';
 }
 
 function canSubmit(task: Task): boolean {
-  return task.status === 'active';
+  return canEdit.value && task.status === 'active';
+}
+
+function canCancel(task: Task): boolean {
+  return (
+    canEdit.value &&
+    ['draft', 'todo', 'active', 'blocked'].includes(task.status)
+  );
+}
+
+function mainAction(task: Task): 'start' | 'progress' {
+  return canStart(task) ? 'start' : 'progress';
+}
+
+function emitAction(
+  type: 'progress' | 'block' | 'unblock' | 'submit',
+  task: Task,
+): void {
+  emit('action', { type, task });
+}
+
+function handleCurrentChange(currentPage: number): void {
+  emit('pageChange', { page: currentPage, pageSize: props.pageSize });
+}
+
+function handleSizeChange(size: number): void {
+  emit('pageChange', { page: 1, pageSize: size });
 }
 </script>
 
 <template>
   <div class="task-list">
-    <BaseLoading v-if="loading" text="任务加载中..." />
-    <BaseEmpty v-else-if="tasks.length === 0" :description="emptyText" />
-    <div v-else class="task-list-table-wrap">
-      <table class="task-list-table">
-        <thead>
-          <tr>
-            <th>任务编号</th>
-            <th>标题</th>
-            <th>状态</th>
-            <th>优先级</th>
-            <th>截止日期</th>
-            <th>进度</th>
-            <th>操作</th>
-          </tr>
-        </thead>
-        <tbody>
-          <tr v-for="task in tasks" :key="task.id" :data-task-id="task.id">
-            <td class="task-no">{{ task.taskNo }}</td>
-            <td class="task-title">
-              <RouterLink :to="`/tasks/${task.id}`" class="task-link">
-                {{ task.title }}
-              </RouterLink>
-            </td>
-            <td>
-              <BaseTag :color="STATUS_COLOR[task.status] ?? 'default'" size="sm">
-                {{ STATUS_LABEL[task.status] ?? task.status }}
-              </BaseTag>
-            </td>
-            <td>{{ task.priority }}</td>
-            <td>{{ task.dueDate }}</td>
-            <td>{{ task.progress }}%</td>
-            <td class="task-actions">
-              <button
-                v-if="canProgress(task)"
-                type="button"
-                class="mini-btn"
-                @click="emit('action', { type: 'progress', task })"
-              >
-                更新进度
-              </button>
-              <button
-                v-if="canBlock(task)"
-                type="button"
-                class="mini-btn"
-                @click="emit('action', { type: 'block', task })"
-              >
-                阻塞
-              </button>
-              <button
-                v-if="canUnblock(task)"
-                type="button"
-                class="mini-btn"
-                @click="emit('action', { type: 'unblock', task })"
-              >
-                解除阻塞
-              </button>
-              <button
-                v-if="canSubmit(task)"
-                type="button"
-                class="mini-btn mini-btn--primary"
-                @click="emit('action', { type: 'submit', task })"
-              >
-                提交验收
-              </button>
-            </td>
-          </tr>
-        </tbody>
-      </table>
+    <div v-loading="loading" class="task-list-inner">
+      <el-empty
+        v-if="!loading && tasks.length === 0"
+        :description="emptyText"
+      />
+      <template v-else>
+        <div class="task-list-table-wrap">
+          <el-table :data="tasks" row-key="id">
+            <el-table-column label="任务编号" width="110">
+              <template #default="{ row }">
+                <span class="task-no">{{ row.taskNo }}</span>
+              </template>
+            </el-table-column>
+            <el-table-column label="标题" min-width="180">
+              <template #default="{ row }">
+                <RouterLink :to="`/tasks/${row.id}`" class="task-link">
+                  {{ row.title }}
+                </RouterLink>
+              </template>
+            </el-table-column>
+            <el-table-column label="状态" width="110">
+              <template #default="{ row }">
+                <span class="status-cell">
+                  <span
+                    class="status-dot"
+                    :class="`status-dot--${row.status}`"
+                  ></span>
+                  {{ STATUS_LABEL[row.status] ?? row.status }}
+                </span>
+              </template>
+            </el-table-column>
+            <el-table-column label="优先级" width="90">
+              <template #default="{ row }">
+                <el-tag
+                  :type="PRIORITY_TYPE[row.priority] ?? 'info'"
+                  size="small"
+                >
+                  {{ row.priority }}
+                </el-tag>
+              </template>
+            </el-table-column>
+            <el-table-column label="截止日期" width="120">
+              <template #default="{ row }">
+                <span :class="{ 'task-due--overdue': isOverdue(row) }">
+                  {{ row.dueDate }}
+                </span>
+              </template>
+            </el-table-column>
+            <el-table-column label="进度" width="90">
+              <template #default="{ row }">{{ row.progress }}%</template>
+            </el-table-column>
+            <el-table-column label="操作" width="190">
+              <template #default="{ row }">
+                <div class="row-actions" :data-task-id="row.id">
+                  <el-button
+                    v-if="canStart(row)"
+                    type="primary"
+                    size="small"
+                    @click="emit('action', { type: 'start', task: row })"
+                  >
+                    开始
+                  </el-button>
+                  <el-button
+                    v-else-if="canProgress(row)"
+                    type="primary"
+                    size="small"
+                    @click="emit('action', { type: mainAction(row), task: row })"
+                  >
+                    更新进度
+                  </el-button>
+
+                  <el-dropdown trigger="click" :teleported="false">
+                    <el-button size="small" text>更多</el-button>
+                    <template #dropdown>
+                      <el-dropdown-menu>
+                        <el-dropdown-item
+                          v-if="canBlock(row)"
+                          @click="emitAction('block', row)"
+                        >
+                          阻塞
+                        </el-dropdown-item>
+                        <el-dropdown-item
+                          v-if="canUnblock(row)"
+                          @click="emitAction('unblock', row)"
+                        >
+                          解除阻塞
+                        </el-dropdown-item>
+                        <el-dropdown-item
+                          v-if="canSubmit(row)"
+                          @click="emitAction('submit', row)"
+                        >
+                          提交验收
+                        </el-dropdown-item>
+                        <el-dropdown-item
+                          v-if="canCancel(row)"
+                          class="danger-item"
+                          @click="emit('cancel', row)"
+                        >
+                          取消任务
+                        </el-dropdown-item>
+                        <el-dropdown-item>
+                          <RouterLink :to="`/tasks/${row.id}`" class="task-link">
+                            查看详情
+                          </RouterLink>
+                        </el-dropdown-item>
+                      </el-dropdown-menu>
+                    </template>
+                  </el-dropdown>
+                </div>
+              </template>
+            </el-table-column>
+          </el-table>
+        </div>
+
+        <div v-if="tasks.length > 0" class="task-list-pagination">
+          <el-pagination
+            :current-page="page"
+            :page-size="pageSize"
+            :total="total"
+            :page-sizes="[10, 20, 50]"
+            layout="total, sizes, prev, pager, next"
+            @current-change="handleCurrentChange"
+            @size-change="handleSizeChange"
+          />
+        </div>
+      </template>
     </div>
   </div>
 </template>
 
 <style scoped>
+.task-list {
+  width: 100%;
+}
+
+.task-list-inner {
+  display: flex;
+  flex-direction: column;
+  gap: 10px;
+}
+
 .task-list-table-wrap {
   overflow-x: auto;
   border: 1px solid var(--border);
@@ -138,76 +264,70 @@ function canSubmit(task: Task): boolean {
   background: var(--surface);
 }
 
-.task-list-table {
-  width: 100%;
-  border-collapse: collapse;
-  font-size: 11.5px;
+.task-no {
+  font-family: var(--font-mono);
+  font-size: 10px;
+  color: var(--muted);
 }
 
-.task-list-table th {
-  padding: 9px 11px;
-  text-align: left;
-  font-size: 10.5px;
-  font-weight: 600;
-  color: var(--muted);
-  background: var(--surface-2);
-  border-bottom: 1px solid var(--border);
+.task-link {
+  color: var(--fg);
+  font-weight: 550;
+  text-decoration: none;
 }
 
-.task-list-table td {
-  padding: 9px 11px;
-  border-bottom: 1px solid var(--border);
-  color: var(--fg-2);
-  vertical-align: middle;
+.task-link:hover {
+  color: var(--accent);
 }
 
-.task-list-table tr:last-child td {
-  border-bottom: 0;
+.status-cell {
+  display: inline-flex;
+  align-items: center;
+  gap: 6px;
 }
 
-.task-no {
-  font-family: var(--font-mono);
-  font-size: 10px;
-  color: var(--muted);
+.status-dot {
+  width: 7px;
+  height: 7px;
+  border-radius: 50%;
+  background: var(--surface-3);
 }
 
-.task-title {
-  min-width: 180px;
+.status-dot--active {
+  background: var(--state-success);
 }
 
-.task-link {
-  color: var(--fg);
-  font-weight: 550;
+.status-dot--blocked,
+.status-dot--rejected {
+  background: var(--state-danger);
 }
 
-.task-link:hover {
-  color: var(--accent);
+.status-dot--pending {
+  background: var(--state-warn);
 }
 
-.task-actions {
-  display: flex;
-  flex-wrap: wrap;
-  gap: 5px;
+.status-dot--accepted {
+  background: var(--accent);
 }
 
-.mini-btn {
-  height: 24px;
-  padding: 0 8px;
-  border: 1px solid var(--border);
-  border-radius: var(--r-sm);
-  background: var(--surface);
-  color: var(--fg-2);
-  font-size: 10.5px;
+.task-due--overdue {
+  color: var(--state-danger);
+  font-weight: 600;
 }
 
-.mini-btn:hover {
-  border-color: var(--accent-border);
-  color: var(--accent);
+.row-actions {
+  display: flex;
+  align-items: center;
+  gap: 6px;
 }
 
-.mini-btn--primary {
-  border-color: var(--accent-border);
-  background: var(--accent-soft);
-  color: var(--accent);
+.danger-item {
+  color: var(--state-danger);
+}
+
+.task-list-pagination {
+  display: flex;
+  justify-content: flex-end;
+  padding-top: 2px;
 }
 </style>
diff --git a/apps/web/src/views/MyWorkView.spec.ts b/apps/web/src/views/MyWorkView.spec.ts
index 05930e9..33ccb24 100644
--- a/apps/web/src/views/MyWorkView.spec.ts
+++ b/apps/web/src/views/MyWorkView.spec.ts
@@ -1,7 +1,8 @@
 import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
 import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
-import ElementPlus from 'element-plus';
+import ElementPlus, { ElMessage } from 'element-plus';
 import { createMemoryHistory, createRouter } from 'vue-router';
+import type { Task } from '../api/tasks';
 
 vi.mock('../api/plans', () => ({
   getMyPlan: vi.fn(),
@@ -12,6 +13,7 @@ vi.mock('../api/tasks', () => ({
   listTasks: vi.fn(),
   getTask: vi.fn(),
   updateProgress: vi.fn(),
+  transitionTask: vi.fn(),
   blockTask: vi.fn(),
   unblockTask: vi.fn(),
   submitForAcceptance: vi.fn(),
@@ -23,12 +25,22 @@ vi.mock('@/utils/confirm', () => ({
 
 import MyWorkView from './MyWorkView.vue';
 import { getMyPlan } from '../api/plans';
-import { listTasks } from '../api/tasks';
+import {
+  blockTask,
+  listTasks,
+  transitionTask,
+  updateProgress,
+} from '../api/tasks';
+import { confirmDanger } from '@/utils/confirm';
 import { createAppPinia } from '../stores';
 import { useSessionStore } from '../stores/session';
 
 const mockedPlan = vi.mocked(getMyPlan);
 const mockedTasks = vi.mocked(listTasks);
+const mockedUpdateProgress = vi.mocked(updateProgress);
+const mockedTransitionTask = vi.mocked(transitionTask);
+const mockedBlockTask = vi.mocked(blockTask);
+const mockedConfirmDanger = vi.mocked(confirmDanger);
 
 type TestRole = 'boss' | 'manager' | 'group_leader' | 'engineer' | 'sales_ops';
 
@@ -40,33 +52,48 @@ const PLAN = {
   tasks: [],
 };
 
+const TASK_ACTIVE = {
+  id: 1,
+  taskNo: 'T-1',
+  title: '任务一',
+  status: 'active',
+  priority: 'P1',
+  dueDate: '2026-12-20',
+  progress: 10,
+  category: 'A',
+  planDays: 1,
+  ownerName: '张三',
+  periodMonth: '2026-12',
+} satisfies Task;
+
 const TASKS = {
-  items: [
-    {
-      id: 1,
-      taskNo: 'T-1',
-      title: '任务一',
-      status: 'active',
-      priority: 'P1',
-      dueDate: '2026-12-20',
-      progress: 10,
-      category: 'A',
-      planDays: 1,
-      ownerName: '张三',
-      periodMonth: '2026-12',
-    },
-  ],
+  items: [TASK_ACTIVE],
   page: 1,
   pageSize: 20,
   total: 1,
 };
 
+const DRAFT_TASK = {
+  id: 2,
+  taskNo: 'T-2',
+  title: '草稿任务',
+  status: 'draft',
+  priority: 'P2',
+  dueDate: '2026-12-22',
+  progress: 0,
+  category: 'A',
+  planDays: 1,
+  ownerName: '张三',
+  periodMonth: '2026-12',
+} satisfies Task;
+
 const wrappers: VueWrapper[] = [];
 
 function createWrapper(roles: TestRole[] = []) {
   const pinia = createAppPinia();
   const session = useSessionStore(pinia);
   session.roles = roles;
+  session.permissions = roles.includes('sales_ops') ? [] : ['task.progress'];
 
   const router = createRouter({
     history: createMemoryHistory(),
@@ -96,6 +123,19 @@ async function openTaskTab(wrapper: VueWrapper): Promise<void> {
   await flushPromises();
 }
 
+async function openMoreMenu(wrapper: VueWrapper, taskId: number): Promise<void> {
+  const trigger = wrapper.find(`[data-task-id="${taskId}"] .el-dropdown`);
+  await trigger.trigger('click');
+  await flushPromises();
+}
+
+function findMenuItem(wrapper: VueWrapper, text: string) {
+  const items = wrapper
+    .findAll('.el-dropdown-menu__item')
+    .filter((item) => item.text().includes(text));
+  return items[items.length - 1];
+}
+
 function installResizeObserver(): void {
   if (!window.ResizeObserver) {
     window.ResizeObserver = class ResizeObserverMock {
@@ -110,6 +150,9 @@ beforeEach(() => {
   vi.resetAllMocks();
   mockedPlan.mockResolvedValue(PLAN);
   mockedTasks.mockResolvedValue(TASKS);
+  mockedUpdateProgress.mockResolvedValue(TASK_ACTIVE);
+  mockedTransitionTask.mockResolvedValue(DRAFT_TASK);
+  mockedBlockTask.mockResolvedValue(TASK_ACTIVE);
   installResizeObserver();
   document.body.replaceChildren();
 });
@@ -117,6 +160,7 @@ beforeEach(() => {
 afterEach(() => {
   wrappers.forEach((wrapper) => wrapper.unmount());
   wrappers.length = 0;
+  vi.restoreAllMocks();
   document.body.replaceChildren();
 });
 
@@ -137,8 +181,8 @@ describe('MyWorkView', () => {
     );
 
     const boardTab = wrapper
-      .findAll('button')
-      .find((button) => button.text().trim() === '看板');
+      .findAll('.el-radio-button')
+      .find((item) => item.text().trim() === '看板');
     await boardTab?.trigger('click');
     expect(wrapper.find('.task-board').exists()).toBe(true);
     expect(wrapper.find('.task-list').exists()).toBe(false);
@@ -177,4 +221,99 @@ describe('MyWorkView', () => {
     );
     expect(wrapper.text()).not.toContain('BOSS 视图');
   });
+
+  it('更新进度对话框提交调用接口一次且参数正确', async () => {
+    const successSpy = vi.spyOn(ElMessage, 'success');
+    const wrapper = createWrapper(['engineer'] as TestRole[]);
+    await flushPromises();
+    await openTaskTab(wrapper);
+
+    const progressButton = wrapper
+      .findAll('button')
+      .find((button) => button.text().includes('更新进度'));
+    await progressButton?.trigger('click');
+    await flushPromises();
+
+    const input = wrapper.find('.el-input-number input');
+    await input.setValue('50');
+    await input.trigger('input');
+
+    const saveButton = wrapper
+      .findAll('button')
+      .find((button) => button.text().trim() === '保存');
+    await saveButton?.trigger('click');
+    await flushPromises();
+
+    expect(mockedUpdateProgress).toHaveBeenCalledTimes(1);
+    expect(mockedUpdateProgress).toHaveBeenCalledWith('1', 50);
+    expect(successSpy).toHaveBeenCalled();
+  });
+
+  it('阻塞原因少于 5 字提交按钮禁用', async () => {
+    const wrapper = createWrapper(['engineer'] as TestRole[]);
+    await flushPromises();
+    await openTaskTab(wrapper);
+    await openMoreMenu(wrapper, 1);
+
+    const blockItem = findMenuItem(wrapper, '阻塞');
+    await blockItem?.trigger('click');
+    await flushPromises();
+
+    const reasonInput = wrapper.find('.block-reason-form-item textarea');
+    await reasonInput.setValue('太短了');
+
+    const submitButton = wrapper
+      .findAll('button')
+      .find((button) => button.text().trim() === '提交');
+    expect(submitButton?.element.disabled).toBe(true);
+    expect(mockedBlockTask).not.toHaveBeenCalled();
+  });
+
+  it('取消草稿任务确认后才调用接口、取消确认不调用', async () => {
+    mockedTasks.mockResolvedValue({
+      items: [DRAFT_TASK],
+      page: 1,
+      pageSize: 20,
+      total: 1,
+    });
+    const wrapper = createWrapper(['engineer'] as TestRole[]);
+    await flushPromises();
+    await openTaskTab(wrapper);
+
+    mockedConfirmDanger.mockResolvedValueOnce(false);
+    await openMoreMenu(wrapper, 2);
+    let cancelItem = findMenuItem(wrapper, '取消任务');
+    await cancelItem?.trigger('click');
+    await flushPromises();
+    expect(mockedTransitionTask).not.toHaveBeenCalled();
+
+    mockedConfirmDanger.mockResolvedValueOnce(true);
+    await openMoreMenu(wrapper, 2);
+    cancelItem = findMenuItem(wrapper, '取消任务');
+    await cancelItem?.trigger('click');
+    await flushPromises();
+
+    expect(mockedTransitionTask).toHaveBeenCalledTimes(1);
+    expect(mockedTransitionTask).toHaveBeenCalledWith('2', 'cancelled', undefined);
+  });
+
+  it('页面不再调用 window.prompt/confirm', async () => {
+    const promptSpy = vi.spyOn(window, 'prompt').mockImplementation(() => null);
+    const confirmSpy = vi
+      .spyOn(window, 'confirm')
+      .mockImplementation(() => false);
+
+    const wrapper = createWrapper(['engineer'] as TestRole[]);
+    await flushPromises();
+    await openTaskTab(wrapper);
+
+    const progressButton = wrapper
+      .findAll('button')
+      .find((button) => button.text().includes('更新进度'));
+    await progressButton?.trigger('click');
+    await flushPromises();
+
+    expect(promptSpy).not.toHaveBeenCalled();
+    expect(confirmSpy).not.toHaveBeenCalled();
+  });
 });
diff --git a/apps/web/src/views/MyWorkView.vue b/apps/web/src/views/MyWorkView.vue
index 647e664..e997ac4 100644
--- a/apps/web/src/views/MyWorkView.vue
+++ b/apps/web/src/views/MyWorkView.vue
@@ -1,58 +1,26 @@
 <script setup lang="ts">
 import { computed, onMounted, ref, watch } from 'vue';
-import { ElMessageBox } from 'element-plus';
-import BaseError from '../components/base/BaseError.vue';
-import BaseLoading from '../components/base/BaseLoading.vue';
-import BaseEmpty from '../components/base/BaseEmpty.vue';
-import Tabs from '../components/form/Tabs.vue';
-import TaskList from '../components/tasks/TaskList.vue';
+import { ElMessage } from 'element-plus';
 import TaskBoard from '../components/tasks/TaskBoard.vue';
+import TaskList from '../components/tasks/TaskList.vue';
 import MyPlanTab from '../components/tasks/MyPlanTab.vue';
 import { ApiError } from '../api/client';
 import {
   blockTask,
   listTasks,
   submitForAcceptance,
+  transitionTask,
   unblockTask,
   updateProgress,
   type Task,
 } from '../api/tasks';
 import { useSessionStore } from '../stores/session';
+import { confirmDanger } from '@/utils/confirm';
 
 function currentMonth(): string {
   return new Date().toISOString().slice(0, 7);
 }
 
-function isLeapYear(year: number): boolean {
-  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
-}
-
-function isValidDateInput(value: string): boolean {
-  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
-  if (!match) return false;
-
-  const year = Number(match[1]);
-  const month = Number(match[2]);
-  const day = Number(match[3]);
-  if (month < 1 || month > 12 || day < 1) return false;
-
-  const daysInMonth = [
-    31,
-    isLeapYear(year) ? 29 : 28,
-    31,
-    30,
-    31,
-    30,
-    31,
-    31,
-    30,
-    31,
-    30,
-    31,
-  ];
-  return day <= (daysInMonth[month - 1] ?? 0);
-}
-
 const session = useSessionStore();
 const isBoss = computed(() =>
   session.roles.some((role) => String(role) === 'boss'),
@@ -67,13 +35,101 @@ const view = ref<'list' | 'board'>('list');
 const tasks = ref<Task[]>([]);
 const loading = ref(true);
 const error = ref('');
-const actionError = ref('');
+const page = ref(1);
+const pageSize = ref(20);
+const total = ref(0);
+
+const searchKeyword = ref('');
+const statusFilter = ref('');
+const priorityFilter = ref('');
+
+type QuickKey = 'all' | 'active' | 'pending' | 'overdue' | 'draft';
+const quickFilter = ref<QuickKey>('all');
+const todayText = new Intl.DateTimeFormat('en-CA', {
+  timeZone: 'Asia/Shanghai',
+}).format(new Date());
 
-const tabs = [
-  { key: 'list', label: '列表' },
-  { key: 'board', label: '看板' },
+const statusOptions = [
+  { value: 'draft', label: '草稿' },
+  { value: 'todo', label: '待开始' },
+  { value: 'active', label: '进行中' },
+  { value: 'blocked', label: '阻塞' },
+  { value: 'pending', label: '待验收' },
+  { value: 'accepted', label: '已验收' },
+  { value: 'rejected', label: '已驳回' },
+  { value: 'cancelled', label: '已取消' },
 ];
 
+const priorityOptions = ['P0', 'P1', 'P2', 'P3'].map((value) => ({
+  value,
+  label: value,
+}));
+
+function isOverdue(task: Task): boolean {
+  return (
+    Boolean(task.dueDate) &&
+    task.dueDate < todayText &&
+    !['accepted', 'cancelled'].includes(task.status)
+  );
+}
+
+function matchQuick(task: Task, key: QuickKey): boolean {
+  if (key === 'all') return true;
+  if (key === 'overdue') return isOverdue(task);
+  return task.status === key;
+}
+
+const quickTabs = computed(() =>
+  (
+    [
+      ['all', '全部'],
+      ['active', '进行中'],
+      ['pending', '待验收'],
+      ['overdue', '已逾期'],
+      ['draft', '草稿'],
+    ] as Array<[QuickKey, string]>
+  ).map(([key, label]) => ({
+    key,
+    label,
+    count: tasks.value.filter((task) => matchQuick(task, key)).length,
+  })),
+);
+
+function matchFilters(task: Task): boolean {
+  const keyword = searchKeyword.value.trim().toLowerCase();
+  if (keyword && !`${task.taskNo} ${task.title}`.toLowerCase().includes(keyword)) {
+    return false;
+  }
+  if (statusFilter.value && task.status !== statusFilter.value) {
+    return false;
+  }
+  if (priorityFilter.value && task.priority !== priorityFilter.value) {
+    return false;
+  }
+  return true;
+}
+
+const visibleTasks = computed(() =>
+  tasks.value.filter(
+    (task) => matchQuick(task, quickFilter.value) && matchFilters(task),
+  ),
+);
+
+const emptyText = computed(() => {
+  switch (quickFilter.value) {
+    case 'active':
+      return '暂无进行中的任务';
+    case 'pending':
+      return '暂无待验收的任务';
+    case 'overdue':
+      return '暂无已逾期的任务';
+    case 'draft':
+      return '暂无草稿任务';
+    default:
+      return '暂无任务';
+  }
+});
+
 function messageOf(cause: unknown): string {
   return cause instanceof ApiError ? cause.message : '加载失败，请稍后重试';
 }
@@ -84,11 +140,12 @@ async function load(): Promise<void> {
   try {
     const taskData = await listTasks({
       month: month.value,
-      page: 1,
-      pageSize: 20,
+      page: page.value,
+      pageSize: pageSize.value,
       ...(isBoss.value ? {} : { owner: 'me' as const }),
     });
     tasks.value = taskData.items;
+    total.value = taskData.total;
   } catch (cause) {
     error.value = messageOf(cause);
   } finally {
@@ -96,124 +153,184 @@ async function load(): Promise<void> {
   }
 }
 
-async function askText(
-  title: string,
-  label: string,
-  initial?: string,
-): Promise<string | null> {
+async function reloadFirstPage(): Promise<void> {
+  if (page.value === 1) {
+    await load();
+  } else {
+    page.value = 1;
+  }
+}
+
+watch(month, () => {
+  void reloadFirstPage();
+});
+
+watch([page, pageSize], () => {
+  void load();
+});
+
+watch([quickFilter, searchKeyword, statusFilter, priorityFilter], () => {
+  if (page.value !== 1) {
+    page.value = 1;
+  }
+});
+
+function handlePageChange(payload: { page: number; pageSize: number }): void {
+  page.value = payload.page;
+  pageSize.value = payload.pageSize;
+}
+
+const progressDialogVisible = ref(false);
+const progressTarget = ref<Task | null>(null);
+const progressValue = ref(0);
+const progressNote = ref('');
+const progressSubmitting = ref(false);
+
+const blockDialogVisible = ref(false);
+const blockTarget = ref<Task | null>(null);
+const blockReason = ref('');
+const blockFollowUpDate = ref('');
+const blockSubmitting = ref(false);
+
+const cancelDialogVisible = ref(false);
+const cancelTarget = ref<Task | null>(null);
+const cancelReason = ref('');
+const cancelSubmitting = ref(false);
+
+const canSubmitBlock = computed(
+  () =>
+    blockReason.value.trim().length >= 5 &&
+    Boolean(blockFollowUpDate.value) &&
+    !blockSubmitting.value,
+);
+
+function openProgressDialog(task: Task): void {
+  progressTarget.value = task;
+  progressValue.value = task.progress;
+  progressNote.value = '';
+  progressDialogVisible.value = true;
+}
+
+async function submitProgress(): Promise<void> {
+  if (!progressTarget.value || progressSubmitting.value) return;
+  const value = Number(progressValue.value);
+  if (!Number.isInteger(value) || value < 0 || value > 100) {
+    ElMessage.error('进度需为 0-100 的整数');
+    return;
+  }
+  progressSubmitting.value = true;
   try {
-    const result = await ElMessageBox.prompt(label, title, {
-      inputValue: initial ?? '',
-      confirmButtonText: '确定',
-      cancelButtonText: '取消',
-    });
-    return result.value;
-  } catch {
-    return null;
+    await updateProgress(String(progressTarget.value.id), value);
+    progressDialogVisible.value = false;
+    ElMessage.success('进度已更新');
+    await load();
+  } catch (cause) {
+    ElMessage.error(messageOf(cause));
+  } finally {
+    progressSubmitting.value = false;
+  }
+}
+
+function openBlockDialog(task: Task): void {
+  blockTarget.value = task;
+  blockReason.value = '';
+  blockFollowUpDate.value = '';
+  blockDialogVisible.value = true;
+}
+
+async function submitBlock(): Promise<void> {
+  if (!blockTarget.value || blockSubmitting.value) return;
+  const reason = blockReason.value.trim();
+  if (reason.length < 5 || !blockFollowUpDate.value) {
+    return;
+  }
+  blockSubmitting.value = true;
+  try {
+    await blockTask(String(blockTarget.value.id), reason, blockFollowUpDate.value);
+    blockDialogVisible.value = false;
+    ElMessage.success('任务已阻塞');
+    await load();
+  } catch (cause) {
+    ElMessage.error(messageOf(cause));
+  } finally {
+    blockSubmitting.value = false;
+  }
+}
+
+function openCancelDialog(task: Task): void {
+  cancelTarget.value = task;
+  cancelReason.value = '';
+  cancelDialogVisible.value = true;
+}
+
+async function submitCancel(): Promise<void> {
+  if (!cancelTarget.value || cancelSubmitting.value) return;
+  cancelSubmitting.value = true;
+  try {
+    await transitionTask(
+      String(cancelTarget.value.id),
+      'cancelled',
+      cancelReason.value.trim() || undefined,
+    );
+    cancelDialogVisible.value = false;
+    ElMessage.success('任务已取消');
+    await load();
+  } catch (cause) {
+    ElMessage.error(messageOf(cause));
+  } finally {
+    cancelSubmitting.value = false;
+  }
+}
+
+async function requestCancel(task: Task): Promise<void> {
+  try {
+    if (task.status === 'draft' || task.status === 'todo') {
+      const ok = await confirmDanger(
+        '确定取消这个任务吗？取消后任务不再计入本月人天，可以重新创建。',
+        { title: '取消任务', confirmText: '取消任务' },
+      );
+      if (!ok) return;
+      await transitionTask(String(task.id), 'cancelled');
+      ElMessage.success('任务已取消');
+    } else {
+      openCancelDialog(task);
+      return;
+    }
+    await load();
+  } catch (cause) {
+    ElMessage.error(messageOf(cause));
   }
 }
 
 async function handleAction(payload: {
-  type: 'progress' | 'block' | 'unblock' | 'submit';
+  type: 'start' | 'progress' | 'block' | 'unblock' | 'submit';
   task: Task;
 }): Promise<void> {
-  actionError.value = '';
   const { type, task } = payload;
   try {
-    if (type === 'progress') {
-      const input = await askText(
-        '更新进度',
-        '请输入进度（0-100）',
-        String(task.progress),
-      );
-      if (input === null) return;
-      const progressText = input.trim();
-      if (!progressText) {
-        actionError.value = '请输入进度';
-        return;
-      }
-      const progress = Number(progressText);
-      if (!Number.isInteger(progress) || progress < 0 || progress > 100) {
-        actionError.value = '进度需为 0-100 的整数';
-        return;
-      }
-      await updateProgress(String(task.id), progress);
+    if (type === 'start') {
+      await transitionTask(String(task.id), 'active');
+      ElMessage.success('任务已开始');
+    } else if (type === 'progress') {
+      openProgressDialog(task);
+      return;
     } else if (type === 'block') {
-      const reasonInput = await askText('阻塞原因', '请输入阻塞原因');
-      if (reasonInput === null) return;
-      const reason = reasonInput.trim();
-      if (!reason) {
-        actionError.value = '阻塞原因不能为空';
-        return;
-      }
-
-      const followUpInput = await askText(
-        '跟进日期',
-        '请输入跟进日期（YYYY-MM-DD）',
-      );
-      if (followUpInput === null) return;
-      const followUp = followUpInput.trim();
-      if (!isValidDateInput(followUp)) {
-        actionError.value = '跟进日期需为 YYYY-MM-DD 格式';
-        return;
-      }
-      await blockTask(String(task.id), reason, followUp);
+      openBlockDialog(task);
+      return;
     } else if (type === 'unblock') {
       await unblockTask(String(task.id));
+      ElMessage.success('已解除阻塞');
     } else {
       await submitForAcceptance(String(task.id));
+      ElMessage.success('已提交验收');
     }
     await load();
   } catch (cause) {
-    actionError.value = messageOf(cause);
+    ElMessage.error(messageOf(cause));
   }
 }
 
-watch(month, () => {
-  void load();
-});
-
 onMounted(load);
-
-type QuickKey = 'all' | 'active' | 'pending' | 'overdue' | 'draft';
-const quickFilter = ref<QuickKey>('all');
-const todayText = new Intl.DateTimeFormat('en-CA', {
-  timeZone: 'Asia/Shanghai',
-}).format(new Date());
-
-function isOverdue(task: Task): boolean {
-  return (
-    Boolean(task.dueDate) &&
-    task.dueDate < todayText &&
-    !['accepted', 'cancelled'].includes(task.status)
-  );
-}
-
-function matchQuick(task: Task, key: QuickKey): boolean {
-  if (key === 'all') return true;
-  if (key === 'overdue') return isOverdue(task);
-  return task.status === key;
-}
-
-const quickTabs = computed(() =>
-  (
-    [
-      ['all', '全部'],
-      ['active', '进行中'],
-      ['pending', '待验收'],
-      ['overdue', '已逾期'],
-      ['draft', '草稿'],
-    ] as Array<[QuickKey, string]>
-  ).map(([key, label]) => ({
-    key,
-    label,
-    count: tasks.value.filter((task) => matchQuick(task, key)).length,
-  })),
-);
-
-const visibleTasks = computed(() =>
-  tasks.value.filter((task) => matchQuick(task, quickFilter.value)),
-);
 </script>
 
 <template>
@@ -241,56 +358,215 @@ const visibleTasks = computed(() =>
 
       <el-tab-pane label="任务" name="tasks" lazy>
         <div class="task-panel">
-          <BaseLoading v-if="loading" size="lg" text="正在加载任务..." />
-          <BaseError
+          <el-skeleton v-if="loading" :rows="5" animated class="task-skeleton" />
+          <el-alert
             v-else-if="error"
-            retryable
-            :description="error"
-            @retry="load"
-          />
-          <BaseEmpty v-else-if="tasks.length === 0" description="暂无任务" />
+            type="error"
+            :title="error"
+            show-icon
+            :closable="false"
+          >
+            <template #default>
+              <el-button size="small" @click="load">重试</el-button>
+            </template>
+          </el-alert>
+          <el-empty v-else-if="tasks.length === 0" description="暂无任务" />
 
           <template v-else>
             <p v-if="isBoss" class="boss-scope-hint">
               BOSS 视图：显示全部任务
             </p>
-            <Tabs v-model="view" :tabs="tabs" />
-            <div class="quick-tabs" role="tablist" aria-label="任务快捷筛选">
-              <button
-                v-for="tab in quickTabs"
-                :key="tab.key"
-                type="button"
-                role="tab"
-                class="quick-tab"
-                :class="{ 'quick-tab--active': quickFilter === tab.key }"
-                :aria-selected="quickFilter === tab.key"
-                @click="quickFilter = tab.key"
-              >
-                <span
-                  class="quick-tab-dot"
-                  :data-key="tab.key"
-                  aria-hidden="true"
-                ></span>
-                {{ tab.label }}
-                <span class="quick-tab-count">{{ tab.count }}</span>
-              </button>
+
+            <div class="task-toolbar">
+              <el-radio-group v-model="view" size="small">
+                <el-radio-button label="list">列表</el-radio-button>
+                <el-radio-button label="board">看板</el-radio-button>
+              </el-radio-group>
             </div>
 
-            <p v-if="actionError" class="action-error" role="alert">
-              {{ actionError }}
-            </p>
+            <div class="quick-tabs">
+              <el-radio-group v-model="quickFilter" size="small">
+                <el-radio-button
+                  v-for="tab in quickTabs"
+                  :key="tab.key"
+                  :label="tab.key"
+                >
+                  <span class="quick-tab-label">
+                    <span
+                      class="quick-tab-dot"
+                      :data-key="tab.key"
+                      aria-hidden="true"
+                    ></span>
+                    {{ tab.label }}
+                    <span class="quick-tab-count">{{ tab.count }}</span>
+                  </span>
+                </el-radio-button>
+              </el-radio-group>
+            </div>
+
+            <div class="filter-bar">
+              <el-input
+                v-model="searchKeyword"
+                clearable
+                placeholder="搜索任务编号或标题"
+                class="filter-input"
+              />
+              <el-select
+                v-model="statusFilter"
+                clearable
+                placeholder="全部状态"
+                class="filter-select"
+              >
+                <el-option
+                  v-for="option in statusOptions"
+                  :key="option.value"
+                  :label="option.label"
+                  :value="option.value"
+                />
+              </el-select>
+              <el-select
+                v-model="priorityFilter"
+                clearable
+                placeholder="全部优先级"
+                class="filter-select filter-select--priority"
+              >
+                <el-option
+                  v-for="option in priorityOptions"
+                  :key="option.value"
+                  :label="option.label"
+                  :value="option.value"
+                />
+              </el-select>
+            </div>
 
             <TaskList
               v-if="view === 'list'"
               :tasks="visibleTasks"
               :loading="loading"
+              :total="total"
+              :page="page"
+              :page-size="pageSize"
+              :empty-text="emptyText"
               @action="handleAction"
+              @cancel="requestCancel"
+              @page-change="handlePageChange"
             />
             <TaskBoard v-else :tasks="visibleTasks" />
           </template>
         </div>
       </el-tab-pane>
     </el-tabs>
+
+    <el-dialog
+      v-model="progressDialogVisible"
+      :title="`更新进度 - ${progressTarget?.taskNo ?? ''}`"
+      width="420px"
+    >
+      <el-form label-position="top">
+        <el-form-item label="进度">
+          <el-input-number
+            v-model="progressValue"
+            :min="0"
+            :max="100"
+            :step="5"
+            step-strictly
+            class="progress-input"
+          />
+        </el-form-item>
+        <el-form-item label="备注">
+          <el-input
+            v-model="progressNote"
+            type="textarea"
+            :rows="3"
+            maxlength="200"
+            show-word-limit
+            placeholder="选填"
+          />
+        </el-form-item>
+      </el-form>
+      <template #footer>
+        <el-button @click="progressDialogVisible = false">取消</el-button>
+        <el-button
+          type="primary"
+          :loading="progressSubmitting"
+          :disabled="progressSubmitting"
+          @click="submitProgress"
+        >
+          保存
+        </el-button>
+      </template>
+    </el-dialog>
+
+    <el-dialog
+      v-model="blockDialogVisible"
+      :title="`阻塞任务 - ${blockTarget?.taskNo ?? ''}`"
+      width="460px"
+    >
+      <el-form label-position="top">
+        <el-form-item label="阻塞原因" required class="block-reason-form-item">
+          <el-input
+            v-model="blockReason"
+            type="textarea"
+            :rows="3"
+            maxlength="200"
+            show-word-limit
+            placeholder="请输入阻塞原因，至少 5 个字"
+          />
+        </el-form-item>
+        <el-form-item label="跟进日期" required>
+          <el-date-picker
+            v-model="blockFollowUpDate"
+            type="date"
+            value-format="YYYY-MM-DD"
+            format="YYYY-MM-DD"
+            placeholder="请选择跟进日期"
+            :clearable="false"
+            style="width: 100%"
+          />
+        </el-form-item>
+      </el-form>
+      <template #footer>
+        <el-button @click="blockDialogVisible = false">取消</el-button>
+        <el-button
+          type="primary"
+          :loading="blockSubmitting"
+          :disabled="!canSubmitBlock"
+          @click="submitBlock"
+        >
+          提交
+        </el-button>
+      </template>
+    </el-dialog>
+
+    <el-dialog
+      v-model="cancelDialogVisible"
+      :title="`取消任务 - ${cancelTarget?.taskNo ?? ''}`"
+      width="420px"
+    >
+      <el-form label-position="top">
+        <el-form-item label="取消原因">
+          <el-input
+            v-model="cancelReason"
+            type="textarea"
+            :rows="3"
+            maxlength="200"
+            show-word-limit
+            placeholder="选填"
+          />
+        </el-form-item>
+      </el-form>
+      <template #footer>
+        <el-button @click="cancelDialogVisible = false">取消</el-button>
+        <el-button
+          type="danger"
+          :loading="cancelSubmitting"
+          :disabled="cancelSubmitting"
+          @click="submitCancel"
+        >
+          确认取消
+        </el-button>
+      </template>
+    </el-dialog>
   </section>
 </template>
 
@@ -327,41 +603,38 @@ const visibleTasks = computed(() =>
   margin-top: 2px;
 }
 
-.quick-tabs {
+.task-panel {
   display: flex;
-  flex-wrap: wrap;
-  gap: 4px;
-  margin: 6px 0 8px;
-  border-bottom: 1px solid var(--border);
+  flex-direction: column;
+  gap: 10px;
 }
 
-.quick-tab {
-  display: inline-flex;
-  align-items: center;
-  gap: 6px;
-  height: 30px;
-  padding: 0 10px;
-  border: none;
-  border-bottom: 2px solid transparent;
-  background: transparent;
+.task-skeleton {
+  padding: 4px 2px;
+}
+
+.boss-scope-hint {
+  padding: 7px 10px;
+  border: 1px solid var(--border);
+  border-radius: var(--r-md);
+  background: var(--surface);
   color: var(--muted);
-  font-size: 12px;
-  cursor: pointer;
+  font-size: 11px;
 }
 
-.quick-tab--active {
-  border-bottom-color: var(--accent);
-  color: var(--text);
-  font-weight: 600;
+.task-toolbar {
+  display: flex;
+  justify-content: flex-end;
 }
 
-.quick-tab-count {
-  min-width: 18px;
-  padding: 0 5px;
-  border-radius: 999px;
-  background: var(--surface-2);
-  font-size: 11px;
-  text-align: center;
+.quick-tabs {
+  margin: 6px 0 8px;
+}
+
+.quick-tab-label {
+  display: inline-flex;
+  align-items: center;
+  gap: 6px;
 }
 
 .quick-tab-dot {
@@ -390,27 +663,31 @@ const visibleTasks = computed(() =>
   border-color: var(--accent);
 }
 
-.action-error {
-  padding: 7px 10px;
-  border: 1px solid var(--danger-border);
-  border-radius: var(--r-md);
-  background: var(--danger-soft);
-  color: var(--state-danger);
-  font-size: 11px;
-}
-
-.boss-scope-hint {
-  padding: 7px 10px;
-  border: 1px solid var(--border);
-  border-radius: var(--r-md);
-  background: var(--surface);
-  color: var(--muted);
+.quick-tab-count {
+  min-width: 18px;
+  padding: 0 5px;
+  border-radius: 999px;
+  background: var(--surface-2);
   font-size: 11px;
+  text-align: center;
 }
 
-.task-panel {
+.filter-bar {
   display: flex;
-  flex-direction: column;
+  flex-wrap: wrap;
   gap: 10px;
+  margin-bottom: 10px;
+}
+
+.filter-input {
+  width: 260px;
+}
+
+.filter-select {
+  width: 150px;
+}
+
+.filter-select--priority {
+  width: 120px;
 }
 </style>
diff --git a/docs/runs/EP-02/r0-frontend-prompt.md b/docs/runs/EP-02/r0-frontend-prompt.md
new file mode 100644
index 0000000..1d8d462
--- /dev/null
+++ b/docs/runs/EP-02/r0-frontend-prompt.md
@@ -0,0 +1,6022 @@
+# EP-02 第 0 轮 frontend 提示词（2026-12-15 21:29:32 北京时间）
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
+## 任务 EP-02 EP-02 我的计划与任务（MyWorkView/任务列表）迁移到 Element Plus，更新进度与阻塞改对话框
+
+模型档位：pro
+
+## 文件范围（硬性规则）
+- 可写（只有这些）：
+  - apps/web/src/views/MyWorkView.vue
+  - apps/web/src/views/MyWorkView.spec.ts
+  - apps/web/src/components/tasks/TaskList.vue
+  - apps/web/src/components/tasks/TaskList.spec.ts
+  - apps/web/src/components/tasks/PlanActions.vue
+  - apps/web/src/components/tasks/PlanActions.spec.ts
+  - apps/web/src/components/tasks/WipHint.vue
+  - apps/web/src/components/tasks/LoadBar.vue
+  - apps/web/src/components/tasks/LoadBar.spec.ts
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
+- D1 列表、筛选、分页使用 Element Plus　〔验证：审阅/测试〕
+- D2 更新进度、阻塞、取消均为 Element Plus 对话框/确认，无 window.prompt/confirm　〔验证：审阅/测试〕
+- D3 每行一个主按钮，其余在更多菜单，无权限按钮隐藏　〔验证：审阅/测试〕
+- D4 lint/typecheck/test/build 全绿，已有用例不删　〔验证：审阅/测试〕
+通用：pnpm lint/typecheck/test/build 全绿；无 any/@ts-ignore；无密钥；SQL 参数化；写入范围外零改动。
+
+## 允许写入范围
+- apps/web/src/views/MyWorkView.vue
+- apps/web/src/views/MyWorkView.spec.ts
+- apps/web/src/components/tasks/TaskList.vue
+- apps/web/src/components/tasks/TaskList.spec.ts
+- apps/web/src/components/tasks/PlanActions.vue
+- apps/web/src/components/tasks/PlanActions.spec.ts
+- apps/web/src/components/tasks/WipHint.vue
+- apps/web/src/components/tasks/LoadBar.vue
+- apps/web/src/components/tasks/LoadBar.spec.ts
+
+## 具体要求
+严格按 docs/specs/EP-02.md 实现（product 角色编写、总管审核）。参考资料与公共约定见 docs/design/ep-migration.md。页面必须使用 Element Plus（main.ts 已全量注册，confirm 工具在 apps/web/src/utils/confirm.ts）。若规格与上下文中的实际代码不一致，以实际代码为准并在 concerns 里说明。只写允许范围内的文件，已有测试用例名不得删除，不用 any/@ts-ignore/v-html/window.prompt/window.confirm。 【外框已换成 pure-admin-thin 模板（12/15 17:47 用户决定，见 docs/plan.md §19）：规格里说的 AppShell/外框指 apps/web/src/layout/** 与 src/router/**、src/store/**，一律不准动；页面路由为 /dashboard、/my-work 等，顶部面包屑和标签页由模板提供，页面内容区只写自己的标题行与内容；颜色用 CSS 变量，主色 indigo。】 【总管裁决（12/15）：① 外框已换成 pure-admin-thin 模板，apps/web/src/layout/**、router/**、store/**、stores/** 不准动。② Clock 规则只适用后端，前端可直接 new Date()，不要新建 clock.ts。③ docs/runs/** 是流水线写的，不算越界。④ MyWorkView.vue 已由 EP-09/EP-09b 改成 el-tabs「计划 | 任务」，「计划」页签（components/tasks/MyPlanTab.vue）已经完成，**不要改 MyPlanTab.vue，也不要破坏页签结构**；本任务只迁移「任务」页签里的内容（列表/看板切换、快捷筛选、TaskList 等）并去掉其中的浏览器原生 prompt。⑤ 任务列表和详情不单独出设计稿，直接用模板/Element Plus 风格。⑥ 跳转用 router.push。】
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
+    router: import("vue-router").Router;
+    visible: import("vue").Ref<boolean, boolean>;
+    showTags: import("vue").Ref<boolean, boolean> | import("vue").Ref<string, string>;
+    instance: import("vue").ComponentInternalInstance;
+    multiTags: any;
+    showModel: import("vue").Ref<string, string>;
+    tagsViews: import("vue").Reactive<tagsViewsType[]>;
+    buttonTop: import("vue").Ref<number, number>;
+    buttonLeft: import("vue").Ref<number, number>;
+    translateX: import("vue").Ref<number, number>;
+    isFixedTag: import("vue").ComputedRef<(item: any) => boolean>;
+    pureSetting: import("pinia").Store<"pure-setting", import("../../store/types").setType, {
+        getTitle(state: {
+            title: string;
+            fixedHeader: boolean;
+            hiddenSideBar: boolean;
+        } & import("pinia").PiniaCustomStateProperties<import("../../store/types").setType>): string;
+        getFixedHeader(state: {
+            title: string;
+            fixedHeader: boolean;
+            hiddenSideBar: boolean;
+        } & import("pinia").PiniaCustomStateProperties<import("../../store/types").setType>): boolean;
+        getHiddenSideBar(state: {
+            title: string;
+            fixedHeader: boolean;
+            hiddenSideBar: boolean;
+        } & import("pinia").PiniaCustomStateProperties<import("../../store/types").setType>): boolean;
+    }, {
+        CHANGE_SETTING({ key, value }: {
+            key: any;
+            value: any;
+        }): void;
+        changeSetting(data: any): void;
+    }>;
+    activeIndex: import("vue").Ref<number, number>;
+    getTabStyle: import("vue").ComputedRef<CSSProperties>;
+    isScrolling: import("vue").Ref<boolean, boolean>;
+    iconIsActive: import("vue").ComputedRef<(item: any, index: any) => any>;
+    linkIsActive: import("vue").ComputedRef<(item: any) => any>;
+    currentSelect: import("vue").Ref<{}, {}>;
+    scheduleIsActive: import("vue").ComputedRef<(item: any) => any>;
+    getContextMenuStyle: import("vue").ComputedRef<CSSProperties>;
+    closeMenu: () => void;
+    onMounted: (hook: any, target?: import("vue").ComponentInternalInstance | null) => void;
+    onMouseenter: (index: any) => void;
+    onMouseleave: (index: any) => void;
+    onContentFullScreen: () => void;
+};
+
+// apps/web/src/layout/types.ts
+import type { FunctionalComponent } from "vue";
+export declare const routerArrays: Array<RouteConfigs>;
+export type routeMetaType = {
+    title?: string;
+    icon?: string | FunctionalComponent;
+    showLink?: boolean;
+    savedPosition?: boolean;
+    auths?: Array<string>;
+};
+export type RouteConfigs = {
+    path?: string;
+    query?: object;
+    params?: object;
+    meta?: routeMetaType;
+    children?: RouteConfigs[];
+    name?: string;
+};
+export type multiTagsType = {
+    tags: Array<RouteConfigs>;
+};
+export type tagsViewsType = {
+    icon: string | FunctionalComponent;
+    text: string;
+    divided: boolean;
+    disabled: boolean;
+    show: boolean;
+};
+export interface setType {
+    sidebar: {
+        opened: boolean;
+        withoutAnimation: boolean;
+        isClickCollapse: boolean;
+    };
+    device: string;
+    fixedHeader: boolean;
+    classes: {
+        hideSidebar: boolean;
+        openSidebar: boolean;
+        withoutAnimation: boolean;
+        mobile: boolean;
+    };
+    hideTabs: boolean;
+}
+export type menuType = {
+    id?: number;
+    name?: string;
+    path?: string;
+    noShowingChildren?: boolean;
+    children?: menuType[];
+    value: unknown;
+    meta?: {
+        icon?: string;
+        title?: string;
+        rank?: number;
+        showParent?: boolean;
+        extraIcon?: string;
+    };
+    showTooltip?: boolean;
+    parentId?: number;
+    pathList?: number[];
+    redirect?: string;
+};
+export type themeColorsType = {
+    color: string;
+    themeColor: string;
+};
+export interface scrollbarDomType extends HTMLElement {
+    wrap?: {
+        offsetWidth: number;
+    };
+}
+
+// apps/web/src/main.ts
+import "./style/reset.scss";
+import "./style/index.scss";
+import "./style/tailwind.css";
+import "element-plus/dist/index.css";
+import "./assets/iconfont/iconfont.js";
+import "./assets/iconfont/iconfont.css";
+import "tippy.js/dist/tippy.css";
+import "tippy.js/themes/light.css";
+import "./styles/tokens.css";
+import "./styles/themes.css";
+import "./styles/legacy-base.css";
+
+// apps/web/src/plugins/echarts.ts
+import type { App } from "vue";
+import * as echarts from "echarts/core";
+/**
+ * @description 按需引入echarts，具体看 https://echarts.apache.org/handbook/zh/basics/import/#%E5%9C%A8-typescript-%E4%B8%AD%E6%8C%89%E9%9C%80%E5%BC%95%E5%85%A5
+ * @see 温馨提示：必须将 `$echarts` 添加到全局 `globalProperties` ，具体看 https://pure-admin-utils.netlify.app/hooks/useECharts/useECharts#%E4%BD%BF%E7%94%A8%E5%89%8D%E6%8F%90
+ */
+export declare function useEcharts(app: App): void;
+export default echarts;
+
+// apps/web/src/plugins/elementPlus.ts
+import type { App } from "vue";
+/** 按需引入`element-plus` */
+export declare function useElementPlus(app: App): void;
+
+// apps/web/src/router/index.ts
+import { type Router, type RouteRecordRaw, type RouteComponent } from "vue-router";
+/** 导出处理后的静态路由（三级及以上的路由全部拍成二级） */
+export declare const constantRoutes: Arr
…（diff 截断）
```
请输出 json。