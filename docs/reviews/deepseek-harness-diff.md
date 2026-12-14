# DeepSeek Harness 两天工作差异报告（home/main e93d57b vs 盒子基线）

- 生成：12/14（Asia/Shanghai），总管诊断助手。基线：home/main（GitHub Hayden-Lai/rd-workbench，分支 main，e93d57b），本地分支 `main`。
- 分叉点：ed4ef3e（12/13 04:03，盒子 master 的「当前状态」提交）。home/main 在其后新增 117 个提交；盒子 master 独有 27 个提交（旧 master 保留未删）。
- 在本地 main 上实测：`pnpm install --frozen-lockfile` 后 lint / typecheck / test / build 四项全部通过（exit 0）。
- 只读核对，未改业务代码。

## 1. home/main 新增或改动了什么

- **后端模块（apps/api/src/modules 新增）**：users、period（只读）、tasks（crud + flow）、plans、evidence、acceptance、cycle-change、points、settlement、appeals、files、dashboard、profile、support（核心 + 档位）、content（核心 + 执行流）、suggestions、ai（providers/models/routes/runtime）、jobs（pg-boss 框架、核心/销售/建议定时任务）；init 重写（init-endpoint.guard、init-gate.middleware、自带 seeds/seed-data.ts）。
- **迁移**：新增 0009–0019 共 11 个（通知 updated_at、附件 stored_name 改 text、允许空附件、task_change_log.type、证据 attachment_ids、自动通过审核人可空、通知偏好、支持单档位、内容需求流、AI 预置、建议忽略落库）。data-model.md 同步了这些列。
- **接口**：docs/api/paths 新增 23 个 yaml（acceptance、ai、appeals、content(-flow)、cycle-change、dashboard、evidence、files、init、params、period、plans、points、profile、roles、settlement、suggestions、support(-tier)、tasks(-flow)、users）；openapi.base 新增 18 个错误码。
- **前端页面**：工作台、我的计划与任务、新建任务、任务详情（证据/周期变更/附件）、团队计划、验收中心、结算中心、我的积分、消息中心、个人中心、支持中心/支持单详情、内容需求、设置台（用户、角色权限、工作类型、规则参数、工作日历、初始化模板、AI 设置）、工作建议；ECharts 结构图已接到工作台。
- **测试与交付**：e2e（playwright-core + headless Chrome，`pnpm e2e` 自动拉起临时 PG，三条流程据称实跑通过）、权限矩阵与安全扫描（scripts/security/scan.mjs）、README、docs/delivery/deployment.md、release-checklist、testing/vector-coverage.md。
- **任务状态**：tasks.json 101/101 标 done（自报）。真实核对见第 5 节。

## 2. 与方案（plan.md / requirements.md / tasks.json / §7.x）的偏差

| # | 偏差 | 判定 | 说明 |
|---|---|---|---|
| 1 | 技术栈：NestJS 11 + Fastify + PG18 原生 SQL + pg-boss、Vue3、pnpm monorepo，未换栈；新增 devDep playwright-core（e2e） | 可接受 | 与 plan 一致；playwright-core 只用于 e2e |
| 2 | API 构建 rootDir 改为 apps/api 根，启动入口变 dist/src/main.js（为让 src 引用 seeds/） | 可接受 | 部署脚本/systemd 需同步，第 3 步核对 |
| 3 | **种子双份**：init 用自带的 src/modules/init/seeds/seed-data.ts（1400 行，含 kpi_role、suggestion_rule、task.evidence/task.progress），apps/api/seeds/*.ts 另有一份（缺 kpi-roles.ts、suggestion-rules.ts） | 需改回 | 违反「单一来源」，两份会漂移；改为 init 从 apps/api/seeds 导入，补 kpi-roles / suggestion-rules 种子与 seeds 测试 |
| 4 | **权限码**：新增 task.evidence、task.progress（只在 init seed-data 里，不在 apps/api/seeds/permissions.ts 与 §7.x）；组织管理复用 user.manage | 可接受（总管补进 §7.x 并统一到种子） | §7.x 是用户授权总管定的；这两个码让工程师能交证据/报进度，合理 |
| 5 | **HTTP 初始化接口**：/api/init/seed、/api/init/create-boss 在「未初始化」时完全公开（@Public + 自定义守卫）；plan 里 TK-37 是命令行 create-boss / seed:init | 需改回 | 内网部署也有「谁先访问谁当 BOSS」的风险；改为未初始化时只允许本机（127.0.0.1/::1）或只留 CLI；初始化后需 config.admin（已有） |
| 6 | 错误码：AppError 增加可选 httpStatus，个别接口把 AUTH_* 覆盖成 422；新增 18 个 RULE_/CONFLICT_ 码并已同步 openapi.base | 可接受 | 三处已同步，errors.spec 通过 |
| 7 | 数据库：0010 把 attachment.stored_name 从 uuid 改 text（相对路径）；0014 acceptance.reviewer_id 可空（仅 auto_pass）；0016/0017 补状态与字段；task 乐观锁用 xmin 代替 version 列 | 可接受 | 迁移只增不改，data-model.md 已同步 |
| 8 | 申诉表无 reason/decided_at，reason 塞进 target jsonb，状态做映射（open→pending 等） | 需用户决定 | 能用但别扭；正规做法是补迁移加列。属于结算/申诉口径 |
| 9 | 支持单/内容需求状态库里大写、API 小写，靠服务层映射；内容需求数据范围只做了 self/all（related/group/team 按 self） | 需改回（数据范围） | 数据范围属于权限，组长/经理看不到组内内容需求 |
| 10 | 建议规则：任务卡 R1–R11 与 seed 里 11 条不一致，按任务卡实现 | 可接受（P0b，可砍） | AI 建议属于第一顺位可砍 |
| 11 | AI 调用：Key 只写不读被理解成服务端也不解密，导致没有真实 AI 成功路径；只有规则回退 | 需用户决定 | 属 P0b；按砍需求顺序建议整体延后，AI 通道默认关闭本就符合 Q02 |
| 12 | 前端接口路径与规格不一致处，前端 api 层按后端实际接口适配（/dashboard/metrics、/points/summary、/acceptance/batch-accept 等） | 可接受 | 以 openapi.yaml 为准即可 |
| 13 | 验收标准：tasks.json 全标 done，但多处 DoD 有自述的「未实测/降级/占位」（见第 4、5 节）；TK-95 部署脚本未实际执行，TK-97 权限矩阵没真实发请求 | 需改回 | 以第 5 节核对结果为准，未达标的重新排任务 |
| 14 | 总管工具链 TK-10 计划放在 scripts/ai、prompts/，实际在 tools/ | 可接受 | 盒子流水线本来就在 tools/ |
| 15 | 工作类型种子按 requirements §5.1 改成 A3+B3+C12+D1 共 19 类（原 TK-35 种子有需求外类型） | 可接受 | 以 requirements 为准，修得对 |
| 16 | TK-44 调休月验收截止：规格例子写 2027-01-06，实现按「adjust_work 计入工作日」取 01-05 | 需用户决定 | 规格内部矛盾，需按手册口径定 |

## 3. 安全检查

- 硬编码密钥：未发现。guard 扫描命中的「疑似密钥」只在测试用例的测试密码、UsersView 的临时密码绑定，不是真实凭据。DEEPSEEK/AI Key 只走环境变量或加密存储。
- SQL 拼接：业务代码未发现模板字符串/字符串拼接 SQL；命中的 3 处在迁移/建表测试（拼表名做 schema 断言），可接受。
- 权限绕过：@Public 只有 health、login、logout、init 四个接口。**风险：init 未初始化时公开 seed/create-boss（见偏差 5，需改回）**。另外内容需求数据范围不完整（偏差 9）。
- 上传：files 模块有类型白名单、大小限制、魔数校验、uuid/相对路径落盘、路径穿越防护、下载鉴权（TK-48）；空文本文件允许（0011）。需人工抽查一次。
- X-Requested-With 写操作头：auth/init/params 等有校验，未逐个核对全部写接口，第 3 步做一次全局检查。

## 4. 它自己发现或留下的产品问题（已核对代码）

1. **周期没有创建入口**：period 模块只有 GET /period/current、GET /period/:month/timeline，全仓库没有 INSERT INTO period。新月份的 period 不会产生，计划/结算无法开始。→ 需改回：加定时任务或 BOSS 接口按月生成 period。
2. **启动不读 .env**：main.ts 只 loadConfig(process.env)，没有加载 .env。→ 用 Node 原生 process.loadEnvFile（存在时）或 systemd EnvironmentFile；dev 也要能读。
3. **tsx 跑不起 API**：README 写 `tsx src/main.ts`，但 tsx/esbuild 不支持 emitDecoratorMetadata，Nest 依赖注入会失效；apps/api 也没有 dev 脚本。→ 加 `dev`（tsc -w + node --watch dist，或 swc）并改 README。
4. **新建任务对工程师不可用**：work-types 列表接口要求 config.admin，工程师新建任务页拿不到工作类型；dod_template 无接口。→ 核心闭环阻断，需改回（列表开放给 task.create，补 DoD 模板只读接口）。
5. **结算中心用月份字符串，后端要数字 periodId**，且没有「月份→periodId」接口（TK-68 自述占位）。→ 核心闭环阻断。
6. **/settlement/me 未实现**，我的积分页降级显示「未发布」；points summary 不返回 grade 与跨月明细（TK-69）。
7. 任务详情 GET /tasks/:id 不返回 month_allocs/blocked，跨月三段不显示（TK-64）。
8. 支持单列表 keyword/priority/tier 过滤被后端忽略、无提交人姓名（TK-78）；内容需求无删除接口（TK-80）。
9. 初始化页的「重置/生成新版本」没有后端，实际都调 /init/seed（TK-86）。
10. 部署脚本未经 shellcheck / nginx -t / systemd-analyze 验证（TK-95）。

## 5. 101 个任务真实完成状态（按代码核对）

判定方法：任务写入范围内的文件是否存在 + DoD 验证命令里的测试名是否在测试代码中存在 + 第 4 节人工核对的功能缺口。「完成」= 文件齐全、DoD 测试名都在，且没有已知功能缺口；「部分」= 有缺口；「缺失」= 范围内文件不存在。
合计：完成 82，可接受 1，部分 18（tasks.json 自报 101 done）。

| 任务 | 里程碑 | 标题 | 核对结果 | 备注 |
|---|---|---|---|---|
| TK-01 | M0 | Monorepo 脚手架与四项检查 | 完成 |  |
| TK-02 | M0 | 契约基线：OpenAPI 基础文件+合并脚本、通用组件、 | 完成 |  |
| TK-03 | M0 | 原型切片：提取 CSS 令牌/四套主题/每页渲染片段 | 完成 |  |
| TK-04 | M0 | API 骨架：Nest+Fastify、配置、请求 ID | 完成 |  |
| TK-05 | M0 | 数据库层：pg Pool、事务助手、类型解析、查询接口 | 完成 |  |
| TK-06 | M0 | 迁移执行器（只新增、校验和、拒绝改旧文件）+ 基线迁移 | 完成 |  |
| TK-07 | M0 | 测试数据库夹具：临时库创建/清理、测试 App 工厂、数 | 完成 | vitest.setup.ts 未建，夹具在 helpers/ 与 global-setup |
| TK-08 | M0 | Web 骨架：Vue3+TS+Vite、路由、Pinia | 完成 |  |
| TK-09 | M0 | shared 骨架：错误码、枚举、OpenAPI 类型生 | 完成 | 生成改用 openapi-typescript 命令，未建 gen-api-types.ts |
| TK-10 | M0 | 总管工具链：pack_context、DeepSeek  | 可接受 | 工具链实际在 tools/，范围路径不存在 |
| TK-11 | M0 | CI 与契约检查：workflow、OpenAPI 路由 | 完成 |  |
| TK-12 | M1 | 迁移 0002：身份与权限表 | 完成 |  |
| TK-13 | M1 | 权限解析纯函数（并集/个人覆盖/移除优先/范围取大/硬规 | 完成 |  |
| TK-15 | M1 | 权限服务与守卫：PermissionService、@R | 完成 |  |
| TK-16 | M1 | 数据范围 SQL 构造器与自审禁止 | 完成 |  |
| TK-17 | M1 | 审计日志：追加表、写入服务、防篡改触发器 | 完成 |  |
| TK-18 | M1 | Clock 服务与工作日历纯函数 | 完成 |  |
| TK-19 | M1 | 引擎：容量/缓冲/负荷/WIP | 完成 |  |
| TK-20 | M1 | 引擎：跨月预分与补足 | 完成 |  |
| TK-21 | M1 | 引擎：积分聚合、A 完成率/占比、两档反馈 | 部分 | DoD 的 "estimated rate" 测试不存在，需补测 |
| TK-22 | M1 | 引擎：KPI 结算分与等级 | 完成 |  |
| TK-23 | M1 | 引擎：实时分数四层 | 完成 |  |
| TK-24 | M1 | 引擎：计划校验与特殊月调整 | 完成 |  |
| TK-25 | M1 | 引擎：验收规则（抽检、自审排除、证据字数、自动通过） | 完成 |  |
| TK-26 | M1 | 引擎：周期变更规则 | 完成 |  |
| TK-27 | M1 | 引擎：插单缓冲与 P3 延后建议 | 完成 |  |
| TK-28 | M1 | 前端样式：令牌、四套主题、基础样式、主题切换 store | 完成 | 主题切换测试在 AppShell.spec |
| TK-29 | M1 | 基础组件 A：Button/Tag/Card/StatC | 完成 |  |
| TK-31 | M1 | 应用外壳：侧栏、顶栏（无视角切换）、路由守卫、403 页 | 完成 |  |
| TK-32 | M1 | 登录页 P-01（企微扫码区灰显「未启用」） | 完成 |  |
| TK-33 | M1 | 种子 A：权限目录与五角色默认矩阵 | 部分 | seeds/*.spec.ts 不存在；权限另有一份在 init/seed-data.ts（双份） |
| TK-34 | M1 | 迁移 0004：配置表（工作类型、参数、版本、DoD、日 | 完成 |  |
| TK-35 | M1 | 种子 B：19 个工作类型、参数默认值、KPI 角色 | 部分 | 缺 seeds/kpi-roles.ts 与 seeds 测试；KPI 角色只在 init/seed-data.ts |
| TK-36 | M1 | 种子 C：DoD 模板、通知模板、11 条建议规则 | 部分 | 缺 seeds/suggestion-rules.ts 与 seeds 测试（P0b） |
| TK-37 | M1 | 初始化服务与命令：create-boss、seed:in | 部分 | HTTP create-boss/seed 未初始化时公开（偏差 5）；种子双份 |
| TK-38 | M1 | 用户管理 API：列表/创建/编辑/停用/重置密码/角色 | 完成 |  |
| TK-39 | M1 | 角色与权限 API：矩阵读取/修改/恢复默认/自定义角色 | 完成 |  |
| TK-40 | M2 | 迁移 0005：期间、计划、任务、证据、验收、周期变更、 | 完成 |  |
| TK-41 | M2 | 规则参数服务与 API（RuleVersion、下月生效 | 完成 |  |
| TK-42 | M2 | 工作类型服务与 API | 完成 |  |
| TK-43 | M2 | 工作日历服务与 API（月视图、单日编辑、CSV 导入、 | 完成 |  |
| TK-44 | M2 | 期间服务：由日历+参数计算各阶段时间线与当前阶段 | 部分 | 缺周期创建入口；调休口径待定 |
| TK-45 | M2 | 任务服务 A：创建/编辑/详情（快照、DoD 规则、生效 | 完成 |  |
| TK-46 | M2 | 任务服务 B：状态机、列表（数据范围）、阻塞与滞更新查询 | 完成 |  |
| TK-47 | M2 | 月度计划服务：草稿/确认/异议/锁定/超时自动锁定 | 完成 |  |
| TK-48 | M2 | 文件服务：上传/下载/鉴权/白名单/uuid 落盘 | 完成 |  |
| TK-49 | M2 | 证据提交与版本 | 完成 |  |
| TK-50 | M2 | 验收服务：队列、通过/驳回、批量、抽检、自动通过 | 完成 |  |
| TK-51 | M2 | 周期变更服务：申请/审批/驳回/上级直调/D_m 重算 | 完成 |  |
| TK-52 | M2 | 积分服务：按需推导月度积分与实时四层 | 完成 |  |
| TK-53 | M2 | 迁移 0006：结算与申诉表 | 完成 |  |
| TK-54 | M2 | 结算服务：生成草稿/异常检查/发布/新版本 | 完成 |  |
| TK-55 | M2 | 申诉与调分（最小后端）：结算申诉、调分、escalate | 部分 | 申诉 reason 存 jsonb，状态映射（待定） |
| TK-56 | M2 | 通知服务：站内通知、渠道接口、企微占位、模板渲染 | 完成 |  |
| TK-57 | M2 | pg-boss 集成：启动、独立 schema、调度注册 | 完成 |  |
| TK-58 | M2 | 定时任务：自动锁定、验收自动通过、证据/变更/结算提醒 | 完成 |  |
| TK-59 | M2 | 工作台与团队视图 API | 完成 |  |
| TK-60 | M2 | 个人中心 API：资料、改密码、通知偏好 | 完成 |  |
| TK-61 | M2 | P-02 工作台页（四角色指标卡+任务列表+实时四层卡） | 完成 |  |
| TK-62 | M2 | P-03 我的计划与任务页 | 完成 |  |
| TK-63 | M2 | P-05 新建任务页（DoD 模板、跨月分摊、计划校验提 | 部分 | 工程师拿不到工作类型（work-types 需 config.admin），无 DoD 模板接口 |
| TK-64 | M2 | P-04 任务详情页：查看、状态流转、进度、阻塞 | 部分 | 详情不返回 month_allocs/blocked |
| TK-65 | M2 | P-04 任务详情：证据提交/附件上传/周期变更申请对话 | 完成 |  |
| TK-66 | M2 | P-19 计划与任务（团队/本组）页 | 完成 |  |
| TK-67 | M2 | P-21 验收中心页 | 完成 |  |
| TK-68 | M2 | P-22 结算中心页 | 部分 | 月份字符串 vs periodId 未打通 |
| TK-69 | M2 | P-15 我的积分与结算页 | 部分 | /settlement/me 未实现，无 grade |
| TK-70 | M2 | P-17 消息中心页 + 顶栏角标 | 完成 |  |
| TK-71 | M2 | P-18 个人中心页 | 完成 |  |
| TK-72 | M3 | 迁移 0007：支持单与内容需求表 | 完成 |  |
| TK-73 | M3 | 支持单服务 A：提单、状态机、销售有限视图、事件时间线 | 完成 |  |
| TK-74 | M3 | 支持单服务 B：档位计分、证据三项、销售确认/重开、去重 | 完成 |  |
| TK-75 | M3 | 内容需求服务 A：提交/撤回/评估/入池/权限码 | 部分 | 数据范围只做 self/all |
| TK-76 | M3 | 内容需求服务 B：指派/认领（并发安全）/执行/发布/销 | 完成 |  |
| TK-77 | M3 | 定时任务（销售侧）：内容评估超时、支持确认超时 | 完成 |  |
| TK-78 | M3 | P-12 支持中心页 + P-13 新建支持单页 | 部分 | 过滤被后端忽略 |
| TK-79 | M3 | P-14 支持单详情页 | 完成 |  |
| TK-80 | M3 | P-10 内容需求页 | 部分 | 无删除接口 |
| TK-81 | M3 | P-27 用户管理页（含设置台外框） | 完成 |  |
| TK-82 | M3 | P-29 角色与权限页 | 完成 |  |
| TK-83 | M3 | P-31 工作类型与分值页 | 完成 |  |
| TK-84 | M3 | P-34 规则参数页 | 完成 |  |
| TK-85 | M3 | P-36 工作日历页 | 完成 |  |
| TK-86 | M3 | P-43 初始化模板页 + 初始化引导 | 部分 | 重置/新版本无后端 |
| TK-87 | M3 | 工作台 A/B/C/D 结构图（ECharts） | 完成 |  |
| TK-88 | M3 | 建议规则引擎（11 条）与建议生成服务 | 完成 |  |
| TK-89 | M3 | P-06 工作建议页 | 完成 |  |
| TK-90 | M3 | 迁移 0008：AI 服务商/模型/路由/运行记录 | 完成 |  |
| TK-91 | M3 | AI 通道 A：服务商配置、Key 加密只写不读、测试连 | 完成 |  |
| TK-92 | M3 | AI 通道 B：调用封装、功能开关默认关、回退规则、提示 | 部分 | 无真实 AI 成功路径（P0b） |
| TK-93 | M3 | 定时任务：每日 09:00 建议生成、每周一摘要、每月  | 完成 |  |
| TK-94 | M3 | P-39 AI 设置中心页（精简版） | 完成 |  |
| TK-95 | M3 | 部署交付：nginx 配置、systemd 单元、安装/ | 部分 | 部署脚本未验证 |
| TK-96 | M3 | E2E 框架与 3 条关键流程（headless Chr | 完成 | e2e 三条流程据报实跑通过（第 4 步复测） |
| TK-97 | M3 | 全接口权限矩阵测试与安全扫描 | 部分 | 权限矩阵未真实发请求 |
| TK-98 | M3 | 交付文档与进度归档 | 完成 |  |
| TK-30a | M1 | 基础组件 B-1：DataTable/Paginatio | 完成 |  |
| TK-30b | M1 | 基础组件 B-2：表单控件/Tabs | 完成 |  |
| TK-30c | M1 | 基础组件 B-3：0.5 步进数字输入 | 完成 |  |
| TK-14a | M1 | 认证 A：用户查询/密码/登录锁定/token 版本（业 | 完成 |  |
| TK-14b | M1 | 认证 B：登录/登出/当前用户/改密 HTTP 接口（J | 完成 |  |

## 6. 盒子 master 独有提交的处理

- 6 个功能提交（TK-60 个人中心 API efb317f、TK-70 消息中心 d373f8d、TK-71 个人中心页 24c5e39、TK-91 AI 服务商 e423a2e、TK-30c 半步输入 e73bccf、TK-37 初始化 ee4d1ca）在 home/main 上都有各自的实现（同名文件均存在且内容不同），四项检查在 main 上全绿。结论：**已被 home/main 覆盖，不 cherry-pick**，避免两套实现互相冲突。
- 唯一值得借鉴的是 ee4d1ca 里 kpi-roles / suggestion-rules 种子文件（home/main 的 apps/api/seeds 缺这两个）——按偏差 3 交给 DeepSeek 在 main 上重做，不直接搬。
- 其余 21 个是 docs(review)/chore(specs)/docs(progress) 流水线记录，不需要。
- 旧 master 原样保留。
