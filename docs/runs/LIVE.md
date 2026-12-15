# DeepSeek 编写过程实时记录

| 时间（北京） | 任务 | 角色 | 轮次 | 结果 | 原因 |
|---|---|---|---|---|---|
| 12-15 15:14 | PRJ-02A | backend | 0 | 打回 | 写手输出没有文件块 |
| 12-15 15:25 | PRJ-02A | reviewer | 1 | 打回 | 检查未过：projects read、openapi routes；实现基本符合规格，但测试文件全部跳过（18 skipped）导致 D4 未满足，且 openapi routes 检查失败（AI 模块路由缺失，虽非本任务范围但检查未通过）。 |
| 12-15 15:40 | PRJ-02A | reviewer | 0 | 打回 | 检查未过：openapi projects；实现基本符合规格，但 D5 契约检查失败（projects 路由在 openapi.yaml 中缺失），且列表接口未按 ADR-0006 返回分页字段，存在 P0/P1 问题。 |
| 12-15 15:44 | PRJ-02A | reviewer | 1 | 打回 | 检查未过：openapi projects；实现基本符合规格，但 D5 契约检查失败（projects 路由在 openapi.yaml 中缺失），且列表接口未按 ADR-0006 返回分页字段，存在 P0/P1 问题。 |
| 12-15 15:50 | PRJ-02A | reviewer | 2 | 打回 | 实现基本符合规格，但存在一个 P0 级 SQL 注入风险（LIKE 转义不完整）和一个 P1 级契约不一致（列表响应缺少 show_points 字段），需修复后合入。 |
| 12-15 15:53 | PRJ-02A | reviewer | 3 | 打回 | 实现基本符合规格，但存在一个 P0 级 SQL 注入风险（LIKE 转义不完整）和一个 P1 级契约不一致（列表响应缺少 show_points 字段），需修复后合入。 |
| 12-15 16:04 | PRJ-02A | reviewer | 0 | 打回 | 检查未过：lint；核心功能与测试通过，但 lint 存在 4 个 error（未使用变量），违反 D6，必须修复后才能合入。 |
| 12-15 16:07 | PRJ-02A | reviewer | 1 | 打回 | 实现基本符合规格，但存在一个 P0 级 SQL 注入风险（LIKE 转义不完整）和一个 P1 级契约不一致（列表响应缺少 show_points 字段），需修复后合入。 |
| 12-15 16:20 | PRJ-02B | reviewer | 0 | 打回 | 检查未过：lint、typecheck、test、build、projects write；projects-write 测试 13 个用例全部因 403 失败，根因是 PATCH 路由缺少 @RequirePerm('project.edit') 且 POST 权限校验未生效；同时 lint 报未使用变量 bossId，type |
| 12-15 16:26 | PRJ-02B | reviewer | 1 | 打回 | 检查未过：typecheck、build；typecheck/build 失败（projects.service.ts 两处 number/undefined 类型错误），D6 未满足；其余检查通过。 |
| 12-15 16:34 | PRJ-02B | reviewer | 2 | 打回 | 检查未过：projects write；projects-write 测试 13 个用例因 403 失败，根因是 PATCH 路由缺少 @RequirePerm('project.edit')，且 POST 权限校验未生效；同时存在 PM 转交后成员角色处理错误、审计 actio |
| 12-15 16:39 | PRJ-02B | reviewer | 3 | 打回 | 检查未过：typecheck、build；typecheck/build 失败（projects.service.ts:224 类型错误），D6 未满足；其余检查通过。需修复该类型错误后重新验证。 |
| 12-15 16:50 | PRJ-02B | backend | 0 | 打回 | 写手输出没有文件块 |
| 12-15 16:58 | PRJ-02B | reviewer | 1 | 打回 | 检查未过：lint；功能与测试基本符合规格，但 lint 存在 3 个 error（未使用变量），D6 未满足，需修复后重新验证。 |
| 12-15 17:01 | PRJ-02B | reviewer | 2 | 通过 | PRJ-02B 三个写接口实现符合规格第 9 节与第 10 节修正，四项检查及 projects write/read、openapi 检查全部通过，无 P0/P1 问题。 |
| 12-15 16:29 | EP-00 | reviewer | 0 | 通过 | EP-00 实现符合规格：Element Plus 全量注册、中文 locale、样式导入顺序正确，主题变量映射完整，confirm 工具签名与行为符合要求，测试覆盖充分，四项检查全绿。 |
| 12-15 17:08 | PRJ-02C | backend | 0 | 打回 | 写手输出没有文件块 |
| 12-15 17:18 | PRJ-02C | reviewer | 1 | 打回 | 检查未过：lint、typecheck；功能与测试基本符合规格，但 lint 与 typecheck 失败（D5 未满足），需修复未使用变量与可能 undefined 的访问。 |
| 12-15 17:21 | PRJ-02C | reviewer | 2 | 打回 | PRJ-02C 实现基本符合规格，但存在一个 P0 级路由顺序问题（静态路由被参数路由遮蔽）和一个 P1 级权限校验缺失，需修复后才能合入。 |
| 12-15 17:26 | PRJ-02C | reviewer | 3 | 打回 | PRJ-02C 实现基本符合规格，但存在一个 P0 级路由顺序问题（静态路由被参数路由遮蔽）和一个 P1 级权限校验缺失，需修复后才能合入。 |
| 12-15 18:32 | PRJ-03A | reviewer | 0 | 打回 | 检查未过：lint、typecheck、test、build、projects-status-a；四项检查全部失败：lint 有未使用变量、typecheck/test/build 因 api-types.gen.ts 类型错误失败、projects-status-a 测试有 1 个用例失败（reopen 不带 reason 期望 42 |
| 12-15 18:37 | PRJ-03A | reviewer | 1 | 打回 | 检查未过：typecheck、test、build、projects-status-a；四项检查中 typecheck/test/build 因 api-types.gen.ts 类型错误失败，projects-status-a 有 1 个用例失败（reopen 不带 reason 期望 422 实际 400），D5 与 D2 |
| 12-15 18:43 | PRJ-03A | reviewer | 2 | 打回 | 检查未过：typecheck；typecheck 失败（D5 未满足），测试文件 5 处数组下标可能 undefined 未判空；其余检查通过，功能与契约基本符合规格。 |
| 12-15 18:47 | PRJ-03A | reviewer | 3 | 通过 | PRJ-03A 实现符合规格，四项检查与专项测试全部通过，DoD 均满足，无 P0/P1 问题。 |
| 12-15 18:56 | PRJ-03B | reviewer | 0 | 打回 | 检查未过：lint、typecheck、build；实现基本符合规格，但 lint/typecheck/build 三项检查失败（prefer-const 与 month 可能为 undefined），必须修复后才能合入。 |
| 12-15 19:01 | PRJ-03B | reviewer | 1 | 打回 | 实现基本符合规格，但存在一个 P0 级契约不一致：pause/resume/cancel 的 reason 在契约中为必填，而 DTO 与 service 将其定义为可选，导致无 reason 时返回 422 而非契约要求的 400。 |
| 12-15 19:07 | PRJ-03B | reviewer | 2 | 通过 | PRJ-03B 实现符合规格，四项检查与专项测试全部通过，DoD 均满足，无 P0/P1 问题。 |
| 12-15 19:15 | PRJ-04A | backend | 0 | 打回 | 写手输出没有文件块 |
| 12-15 19:21 | PRJ-04A | reviewer | 1 | 打回 | 检查未过：tasks-project-link；实现基本符合规格，但专项测试「普通成员给自己建 → 201」失败（实际 403），根因是权限判定把普通成员给自己建任务误判为无权限，必须修复。 |
| 12-15 19:25 | PRJ-04A | reviewer | 2 | 通过 | PRJ-04A 实现符合规格，四项检查与专项测试全部通过，DoD 均满足，无 P0/P1 问题。 |
| 12-15 19:38 | PRJ-04B | reviewer | 0 | 打回 | 检查未过：typecheck、projects-gantt；测试文件引用了未定义的 resetDb，导致 typecheck 与 projects-gantt 测试失败；其余实现基本符合规格，但需修复该引用后才能通过 D2/D5。 |
| 12-15 19:40 | PRJ-04B | reviewer | 1 | 打回 | 检查未过：projects-gantt；实现基本符合规格，但 projects-gantt 测试全部跳过（11 skipped），根因是测试文件引用了 test/helpers 中不存在的 resetDb 导出，导致 D2/D5 检查失败，必须修复。 |
| 12-15 19:44 | PRJ-04B | reviewer | 2 | 打回 | 检查未过：projects-gantt；实现基本符合规格，但 projects-gantt 测试全部跳过（11 skipped），根因是测试文件引用了 test/helpers 中不存在的 resetDb 导出，导致 D2/D5 检查失败，必须修复。 |
| 12-15 19:50 | PRJ-04B | reviewer | 3 | 打回 | 检查未过：projects-gantt；实现基本符合规格，但 projects-gantt 测试全部跳过（11 skipped），根因是测试文件引用了 test/helpers 中不存在的 resetDb 导出，导致 D2/D5 检查失败，必须修复。 |
| 12-15 19:59 | PRJ-04B | reviewer | 0 | 打回 | 检查未过：lint、projects-gantt；测试文件全部跳过（11 skipped）导致 D2 未满足，且 lint 有 2 个 error（未使用变量）导致 D5 未满足；需修复测试跳过根因与 lint 错误。 |
| 12-15 20:08 | PRJ-04B | reviewer | 1 | 打回 | 检查未过：projects-gantt；projects-gantt 测试因测试数据插入 permission 表时使用了不存在的 name 列而全部跳过，D2 未满足；实现代码本身基本符合规格，但测试失败根因必须修复。 |
| 12-15 20:12 | PRJ-04B | reviewer | 2 | 打回 | 检查未过：projects-gantt；projects-gantt 测试因 period 表 status 非空约束失败（11 个用例全部跳过），D2 未满足；实现代码本身基本符合规格，但测试数据插入必须修复。 |
| 12-15 20:14 | PRJ-04B | reviewer | 3 | 打回 | 检查未过：projects-gantt；projects-gantt 测试 9 个失败，根因是权限装饰器缺失导致所有请求返回 403；实现代码基本符合规格，但必须修复权限与测试失败。 |
| 12-15 20:25 | PRJ-04B | reviewer | 0 | 打回 | 检查未过：projects-gantt；projects-gantt 测试因 period 表 CHECK 约束失败（测试数据插入 status='open' 不合法），导致 11 个用例全部跳过，D2 未满足；需修正测试数据或确认 period 合法状态。 |
| 12-15 20:29 | PRJ-04B | reviewer | 1 | 通过 | PRJ-04B 实现符合规格与 DoD，四项检查及专项检查全部通过，未发现 P0/P1 问题。 |
| 12-15 20:32 | PRJ-08 | 总管 | 1 | 通过 | 演示数据 r1 修 task.deleted_at，全新环境跑通、可重复、5 角色冒烟通过 |
| 12-15 18:36 | TPL-01 | frontend | 0 | 打回 | 写手输出没有文件块 |
| 12-15 18:40 | TPL-01 | reviewer | 1 | 打回 | 检查未过：lint、typecheck、test、build；TPL-01 实现存在多项 P0/P1 问题：四项检查全部失败（lint/typecheck/test/build），且 D2/D3 的会话衔接逻辑存在缺陷（登录态写入重复、刷新恢复依赖 localStorage 而非服务端会话、退出未清理 |
| 12-15 18:47 | TPL-01 | reviewer | 2 | 打回 | 检查未过：lint、typecheck、test、build；TPL-01 四项检查全部失败（lint/typecheck/test/build），且 D2/D3 会话衔接存在缺陷：登录态写入重复、刷新恢复依赖 localStorage 而非服务端会话、退出未清理模板登录态。 |
| 12-15 18:57 | TPL-02 | reviewer | 0 | 打回 | 检查未过：test；LoginView.spec.ts 的 6 个用例因选择器与实际 DOM 不匹配而失败，且测试期望与 DoD D2/D3 的会话语义不一致；user.spec.ts 的断言修改符合规格。 |
| 12-15 18:59 | TPL-02 | reviewer | 1 | 打回 | 检查未过：test；LoginView.spec.ts 中两个错误用例通过 vi.mocked(...).mockReturnValue 覆盖已 mock 的模块导出，导致 TypeError，测试失败；且测试期望与 DoD D2/D3 的会话语义不一致。 |
| 12-15 19:00 | TPL-02 | reviewer | 2 | 打回 | 测试文件修改后四项检查通过，但 LoginView.spec.ts 中新增的刷新恢复用例断言的是 mock 的固定值，未真正验证会话恢复；且错误用例仍通过 mockLoginByUsername 断言，与 D2/D3 会话语义不一致。 |
| 12-15 19:01 | TPL-02 | reviewer | 3 | 打回 | 检查未过：test；测试文件修改后 lint/typecheck/build 通过，但 test 仍失败：LoginView.spec.ts 中 5 个用例因 mock 结构错误（mockSessionLogin 未被调用）而失败，且新增的刷新恢复用例断言 m |
| 12-15 19:17 | TPL-02a | reviewer | 0 | 通过 | 仅按规格完成两处机械修正：defineComponent 改从 vue 导入、4 处选择器改为 input[data-testid]，未改 mock 结构、未增删用例，四项检查全绿。 |
| 12-15 19:20 | TPL-02b | reviewer | 0 | 通过 | 仅将 user.spec.ts 第 100 行断言由 toBeUndefined() 改为 toBeNull()，与规格 docs/specs/TPL-02b.md 完全一致，四项检查全部通过。 |
| 12-15 19:28 | EP-01 | reviewer | 0 | 打回 | 检查未过：lint；lint 检查失败（1 error），D4 未满足；且 diff 中包含允许范围外的 docs/runs/EP-01/r0-frontend-prompt.md 文件，违反写入范围。 |
| 12-15 19:30 | EP-01 | reviewer | 1 | 打回 | EP-01 大部分 DoD 已满足，但存在一个 P0 级问题：DashboardView.vue 中 currentMonthText() 直接使用 new Date()，违反根规则 AGENTS.md 第 4.5 条（业务代码不得直接 n |
| 12-15 19:32 | EP-01 | reviewer | 2 | 打回 | EP-01 大部分 DoD 已满足，但存在一个 P0 级问题：新增的 docs/runs/EP-01/r0-frontend-prompt.md 文件不在允许写入范围内，且包含 7050 行提示词内容，违反任务卡硬性规则。 |
| 12-15 19:36 | EP-01 | reviewer | 3 | 打回 | EP-01 大部分 DoD 已满足，但存在一个 P0（销售首页内容需求列表未按“我的”范围过滤，可能泄露他人数据）和一个 P1（新增 clock.ts 违反根规则“业务代码不得直接 new Date()”且与任务卡要求矛盾），需修复后合入。 |
| 12-15 19:41 | EP-01a | frontend | 0 | 打回 | 写手输出没有文件块 |
| 12-15 19:45 | EP-01a | reviewer | 1 | 打回 | 检查未过：typecheck、build；typecheck 与 build 因 RoleMetrics.vue 导入了 @element-plus/icons-vue 不存在的 Inbox 图标而失败，需替换为真实存在的图标；其余 DoD 基本满足。 |
| 12-15 19:47 | EP-01a | reviewer | 2 | 打回 | 整体迁移方向正确，Element Plus 组件替换到位，但存在测试与 DoD 矛盾、销售角色行为被改变、以及若干可访问性与交互缺陷，需修复后合入。 |
| 12-15 19:50 | EP-01a | reviewer | 3 | 打回 | 整体迁移到 Element Plus 且四项检查通过，但存在测试与 DoD 矛盾（销售角色行为被改变）、角色判定逻辑与规格不一致、以及若干可访问性/健壮性问题，需修复后再合入。 |
| 12-15 20:01 | EP-01a2 | reviewer | 0 | 打回 | 大部分修改符合 EP-01a2 要求，但存在一个测试期望与实现不一致的问题：TeamProgressCard 的 bar-value 改为百分比后，测试仍期望显示 actual/cap，导致测试通过但行为与规格不符。 |
| 12-15 20:03 | EP-01a2 | reviewer | 1 | 打回 | 大部分修改符合 EP-01a2 要求，但存在一个 P0 级问题：新增了 docs/runs/EP-01a2/r0-frontend-prompt.md 文件，超出允许写入范围，违反任务卡硬性规则。 |
| 12-15 20:08 | EP-01a2 | reviewer | 2 | 通过 | 7 条修改均有代码或测试对应，四项检查全绿，未发现 P0/P1 问题。 |
| 12-15 20:16 | EP-01b | reviewer | 0 | 打回 | 检查未过：typecheck；typecheck 失败：DashboardView.vue 中 role 计算属性类型收窄后与 'sales_ops' 比较报 TS2367；需修复类型比较。其余 DoD 基本满足，测试覆盖较全。 |
| 12-15 20:19 | EP-01b | reviewer | 1 | 打回 | 检查未过：typecheck；typecheck 失败：DashboardView.vue 中 role 计算属性被显式标注为 RoleCode 后，模板里 role === 'sales_ops' 的比较因类型收窄报 TS2367。需修复类型标注或比较方式。 |
| 12-15 20:21 | EP-01b | reviewer | 2 | 打回 | 检查未过：typecheck；typecheck 失败：DashboardView.vue 中 role 计算属性类型收窄后与 'sales_ops' 比较无重叠，需修复类型判断；其余 DoD 基本满足。 |
| 12-15 20:24 | EP-01b | reviewer | 3 | 打回 | 检查未过：typecheck；typecheck 失败：DashboardView.vue 中 role 计算属性被显式标注为 RoleCode 后，模板里 role === 'sales_ops' 的比较因类型收窄报 TS2367；需修复类型标注或比较方式。其余 Do |
| 12-15 20:31 | EP-01b2 | reviewer | 0 | 通过 | 销售首页补内容实现符合 DoD，四项检查全绿，测试覆盖三态与权限隔离，无越界改动。 |
| 12-15 20:43 | EP-03 | reviewer | 0 | 打回 | 检查未过：typecheck、test；typecheck 与 test 均失败，存在测试文件未导入 afterEach、ElMessage mock 类型不匹配、组件类型错误以及递归更新导致的测试失败，DoD D4 未满足。 |
| 12-15 20:48 | EP-03 | reviewer | 1 | 打回 | 范围违规 1 个；检查未过：test；测试失败：2 个用例失败且伴随 12 个未处理错误（ElSelect/ElDropdown 递归更新），根因是测试通过 $emit 同时触发 update:modelValue 与 change 导致重复保存/递归更新，以及 pending |
| 12-15 20:51 | EP-03 | frontend | 2 | 打回 | 写手输出没有文件块 |
| 12-15 20:56 | EP-03 | reviewer | 3 | 打回 | 范围违规 1 个；检查未过：test；测试失败：2 个用例失败并伴随 ElSelect/ElDropdown 递归更新错误，根因是测试通过 $emit 触发 change 导致 v-model 与 change 循环保存，以及 pending 状态仍渲染了提交证据按钮。 |
| 12-15 21:04 | EP-03b | reviewer | 0 | 打回 | 检查未过：test；测试仍失败且存在 12 个 Unhandled Errors，D1/D2 未满足；根因是 ElSelect 的 change 事件在测试中触发递归更新，且测试对 ElDropdown 的交互方式仍不稳定。 |
| 12-15 21:08 | EP-03b | reviewer | 1 | 打回 | 检查未过：test；测试仍失败且存在 12 个 Unhandled Errors，D1/D2 未满足；修改测试断言放宽了原有检查，且未解决 ElSelect/ElDropdown 递归更新根因。 |
| 12-15 21:14 | EP-03b | reviewer | 2 | 打回 | 检查未过：test；测试仍失败：ElSelect stub 未提供 ElOption 上下文导致 ElementPlusError，且 ElDropdown stub 未渲染默认插槽导致 findComponent 找不到；当前改动未满足 D1/D2。 |
| 12-15 21:18 | EP-03b | reviewer | 3 | 打回 | 检查未过：test；测试仍失败且存在 Unhandled Error，DoD 未满足；根因是 ElDropdown stub 未提供 provide 的 contentRef，且测试断言被修改以迁就实现。 |
| 12-15 20:04 | EP-09 | reviewer | 0 | 打回 | 检查未过：lint、typecheck、test；四项检查中 lint/typecheck/test 均失败，且存在超范围写入 docs/runs/EP-09/r0-frontend-prompt.md，DoD 未满足。 |
| 12-15 20:09 | EP-09 | reviewer | 1 | 打回 | 检查未过：typecheck、test；typecheck 与 test 均失败，且 MyPlanTab 测试断言与实现文案不一致，DoD 未满足。 |
| 12-15 20:14 | EP-09 | reviewer | 2 | 打回 | 检查未过：typecheck；typecheck 失败（@rdw/shared 模块解析错误），且 diff 包含允许范围外的 docs/runs/EP-09/r0-frontend-prompt.md 文件，违反写入范围。 |
| 12-15 20:19 | EP-09 | reviewer | 3 | 打回 | 检查未过：typecheck；typecheck 失败（@rdw/shared 模块解析错误），D4 未满足；且 diff 包含允许范围外的 docs/runs/EP-09/r0-frontend-prompt.md，违反写入范围。 |
| 12-15 20:30 | EP-09 | reviewer | 0 | 打回 | 检查未过：lint、test；四项检查中 lint 与 test 失败，且 MyWorkView.vue 存在未使用变量 wip 导致 lint 报错；MyPlanTab 测试失败源于组件文案与测试期望不一致及 el-radio-button 使用 label 属性触发 |
| 12-15 20:34 | EP-09 | reviewer | 1 | 打回 | 检查未过：test；MyPlanTab 组件在测试中因依赖注入缺失导致 8 个用例失败，且 MyWorkView 任务页签被大幅改动，违反 D3「原样保留」；需修复注入与回退任务页签改动。 |
| 12-15 20:38 | EP-09 | reviewer | 2 | 打回 | 检查未过：test；MyPlanTab 组件在测试环境中因依赖注入缺失导致 8 个测试失败，DoD D4 未满足；需修复组件对 ElMessage/ElMessageBox 等依赖的注入方式或测试挂载配置。 |
| 12-15 20:41 | EP-09 | reviewer | 3 | 打回 | 检查未过：test；测试失败：分类筛选用例断言与实现行为不一致，需修复测试或实现使筛选后表格不包含被过滤任务。 |
| 12-15 20:48 | EP-09b | reviewer | 0 | 通过 | EP-09b 三项功能修正均已实现并有对应测试覆盖，四项检查全绿，未发现 P0/P1 问题。 |
| 12-15 20:48 | EP-09b | reviewer | 0 | 通过 | EP-09b 三项功能修正均已实现并有对应测试覆盖，四项检查全绿，未发现 P0/P1 问题。 || 12-15 21:29 | EP-02 | frontend | 0 | 打回 | 写手输出没有文件块 |
| 12-15 21:38 | EP-02 | reviewer | 1 | 打回 | 检查未过：typecheck、test；typecheck 与 test 均失败，TaskList 模板中 el-table 插槽 row 类型推断为 DefaultRow 导致 12 处类型错误；测试失败源于组件未正确渲染（el-table 需要 ResizeObserver/ |
| 12-15 21:44 | EP-02 | reviewer | 2 | 打回 | 检查未过：test；测试失败（10 个用例），存在递归更新错误与 TaskDetailView 越界影响，DoD D4 未满足；需修复测试与组件实现。 |
| 12-15 21:50 | EP-02 | reviewer | 3 | 打回 | 检查未过：test；测试失败（9 个用例失败、627 个未处理错误），根因是 Element Plus 组件在测试环境触发递归更新/未处理错误，且 TaskDetailView 测试失败表明改动影响了范围外组件；DoD D4 未满足。 |
| 12-15 20:48 | EP-09b | reviewer | 0 | 通过 | EP-09b 三项功能修正均已实现并有对应测试覆盖，四项检查全绿，未发现 P0/P1 问题。 || 12-15 21:27 | EP-04 | reviewer | 0 | 打回 | 检查未过：test；EP-04 迁移基本完成，但测试失败（SupportNewView 日期校验断言失败）且存在测试文件改动与 DoD 冲突、日期校验逻辑缺陷，需修复后重新审查。 |
| 12-15 21:30 | EP-04 | reviewer | 1 | 打回 | 检查未过：test；EP-04 迁移基本完成，但测试失败（TaskDetailView.spec.ts 2 个用例失败）且存在 12 个未处理错误，D4 未满足；另有测试文件改动超出「测试文件只读」约定。 |
| 12-15 21:34 | EP-04 | reviewer | 2 | 打回 | 检查未过：test；EP-04 迁移基本完成，但测试失败（TaskDetailView.spec.ts 2 个用例失败，且伴随 ElDropdown/ElSelect 递归更新错误），不满足 D4，需修复。 |
| 12-15 21:38 | EP-04 | reviewer | 3 | 打回 | 检查未过：test；EP-04 迁移基本完成，但测试失败（TaskDetailView.spec.ts 2 个用例失败 + 12 个未处理错误），不满足 D4「test 全绿」，需修复。 |
| 12-15 21:38 | EP-04 | reviewer | 3 | 打回 | 检查未过：test；EP-04 迁移基本完成，但测试失败（TaskDetailView.spec.ts 2 个用例失败 + 12 个未处理错误），不满足 D4「test 全绿」，需修复。 || 12-15 21:56 | EP-03c | reviewer | 0 | 打回 | 检查未过：test；修改了正确的断言行，但测试仍失败：目标用例通过，另一个用例「草稿任务点击优先级可行内编辑并调用 PATCH」因 ElSelect 递归更新错误失败，且产生 12 个未处理错误，四项检查中 test 未通过。 |
| 12-15 22:01 | EP-03c | reviewer | 1 | 打回 | 检查未过：test；任务要求只改一行断言，但实现额外添加了 ElSelect/ElDropdown stub 并修改了另一处断言，导致测试仍失败且超出最小修改范围。 |
| 12-15 22:04 | EP-03c | reviewer | 2 | 打回 | 检查未过：test；D1 的 pending 断言已按要求修改，但额外在 inline edit 用例中插入了一行 flushPromises，超出「只改那一行断言」的范围，且该用例仍失败并伴随递归更新错误。 |
| 12-15 22:06 | EP-03c | reviewer | 3 | 打回 | 检查未过：test；D1 的 pending 断言已按要求修改，但额外在优先级用例中插入了一行 flushPromises，超出「只改那一行断言」的最小修改范围，且该用例仍失败并伴随递归更新错误。 |
| 12-15 22:13 | EP-03d | reviewer | 0 | 打回 | 检查未过：test；测试仍失败：TaskDetailView 行内编辑用例失败，且 MyWorkView 全部 7 个用例因 ElSelect/ElDropdown 递归更新报错失败，627 个 Unhandled Errors 未解决，DoD 未满足。 |
| 12-15 22:19 | EP-03d | reviewer | 1 | 打回 | 检查未过：test；测试失败：TaskDetailView 行内编辑用例仍失败，且 MyWorkView 7 个用例因 ElSelect 递归更新报错失败；当前修改未解决根因，DoD 未满足。 |
| 12-15 22:25 | EP-03d | reviewer | 2 | 打回 | 检查未过：test；测试仍失败：TaskDetailView 行内编辑用例失败，MyWorkView 7 个用例因 ElSelect 递归更新失败；当前 nextTick 包装未解决根因，且引入了 627 个未处理错误。 |
| 12-15 22:32 | EP-03d | reviewer | 3 | 打回 | 检查未过：test；测试失败且存在 598 个 Unhandled Errors，根因是 TaskDetailProps 的 ElSelect/ElDropdown 递归更新；当前修改未解决该问题，DoD 未满足。 |
| 12-15 22:40 | TEST-ENV-01 | reviewer | 0 | 通过 | 4 个测试文件中的 Teleport: true 打桩已全部删除，取消草稿断言已改为两个参数，四项检查全部通过，改动严格限定在允许写入范围内。 |
| 12-15 22:53 | EP-05 | reviewer | 0 | 打回 | 检查未过：lint、test；四项检查中 lint 与 test 失败：SupportDetailView.vue 存在未使用函数 handleTransition 导致 lint 报错；SupportDetailView.spec.ts 中评估档位测试因 ElSele |
| 12-15 22:59 | EP-05 | reviewer | 1 | 打回 | EP-05 迁移基本完成，但存在一个 P1 缺陷：SupportActions 中驳回操作在确认后打开对话框，但对话框确认时未传递驳回原因，导致 approveTier 的 reason 参数丢失；另有若干 P2 建议。 |
| 12-15 23:03 | EP-05 | reviewer | 2 | 打回 | EP-05 迁移基本完成，但存在一个 P1 缺陷：SupportActions 中驳回操作在 confirmDanger 确认后仍会打开驳回原因对话框，导致用户需二次确认，与 D2「危险操作确认」的交互预期不符；其余 DoD 均有测试证据。 |
| 12-15 23:07 | EP-05 | reviewer | 3 | 打回 | EP-05 迁移基本完成，但存在一个 P1 缺陷：SupportActions 中驳回操作未调用 confirmDanger，与 D2「危险操作确认」要求不符；另有测试断言与实现不一致的问题。 |
| 12-15 22:53 | EP-07 | reviewer | 0 | 打回 | 检查未过：test；测试失败：SettlementView 默认月份回溯逻辑在全部无数据时未正确显示当月，且存在 ElDropdown 递归更新导致的未处理错误，需修复。 |
| 12-15 22:57 | EP-07 | reviewer | 1 | 打回 | 检查未过：test；测试失败：54 个未处理错误，根因是 ElDropdown 递归更新（测试中触发 dropdown 的方式与组件实现冲突），四项检查未全绿，DoD D3 未满足。 |
| 12-15 23:02 | EP-07 | reviewer | 2 | 打回 | 检查未过：test；测试失败（3 个用例）且存在未处理的递归更新错误，DoD D3 未满足；需修复测试与组件实现。 |
| 12-15 23:06 | EP-07 | reviewer | 3 | 打回 | 检查未过：test；测试失败 3 个，根因是 el-dropdown 在测试环境未渲染菜单项（teleport 与触发方式），以及 SettlementView 选月测试的日期选择器事件模拟不匹配；需修复测试或组件交互。 |
| 12-15 23:22 | TEST-ENV-03 | reviewer | 0 | 打回 | 检查未过：test；两个测试文件的 openMoreMenu 已按要求添加 vi.waitFor 等待下拉项渲染，但全量 test 仍失败（3 个用例），D3 未满足，需修复等待逻辑或选择器。 |
| 12-15 23:24 | TEST-ENV-03 | reviewer | 1 | 通过 | 两个测试文件的 openMoreMenu 均按要求在点击后等待下拉项渲染，未改实现文件，四项检查全绿，DoD 全部满足。 |
| 12-15 23:32 | EP-08 | reviewer | 0 | 打回 | 检查未过：typecheck、test；typecheck 与 test 均失败：测试文件把 MockApiError 当类型使用导致 TS2749；组件迁移到 Element Plus 后测试未适配（el-table 渲染为空、月份回退逻辑与测试期望不一致）。 |
| 12-15 23:37 | EP-08 | reviewer | 1 | 通过 | EP-08 迁移到 Element Plus 并实现默认最近有数据月份，DoD 全部满足，四项检查通过，无 P0/P1 问题。 |
| 12-15 23:42 | EP-08b | reviewer | 0 | 通过 | 实现符合 EP-08b 规格：按积分内容判断有无数据，成功但全 0 时继续回溯，全部无数据保持当月；四项检查全绿，已有用例未删。 |
| 12-15 23:45 | EP-08c | reviewer | 0 | 通过 | hasPointsData 已移除 estimatedMax 判断，新增测试覆盖仅 estimatedMax 非零时回溯上月，四项检查全绿，改动在允许范围内。 |
| 12-15 23:52 | EP-06 | reviewer | 0 | 打回 | 范围违规 1 个；检查未过：lint、typecheck、test；四项检查中 lint、typecheck、test 均失败，DoD D4 未满足；需修复未使用变量、el-table 行类型断言、以及 RejectDialog 错误提示未渲染的问题。 |
| 12-15 23:55 | EP-06 | reviewer | 1 | 打回 | EP-06 迁移基本完成，但存在测试与实现不一致、分页与搜索交互缺陷、以及测试文件改动超出必要范围等问题，需修复后合入。 |
| 12-15 23:58 | EP-06 | reviewer | 2 | 打回 | 检查未过：typecheck；typecheck 失败：AcceptanceQueueTable.vue 中 el-table 插槽的 row 被推断为 DefaultRow，传给需要 AcceptanceQueueItem 的函数导致 4 处 TS2345。需修复类型 |
| 12-16 00:02 | EP-06 | reviewer | 3 | 打回 | 检查未过：lint、typecheck、test、build；AcceptanceQueueTable.vue 存在模板标签未闭合（el-table 泛型写法错误），导致 lint/test/build 全部失败；同时 el-table 作用域插槽 row 类型推断为 DefaultRow，传给强类型 |
| 12-16 00:06 | EP-06b | reviewer | 0 | 通过 | 修改仅针对 AcceptanceQueueTable.vue，将 isOverdue 与 handleCommand 入参改为 unknown 并在内部收窄，消除 4 处 TS2345；四项检查全绿，行为不变。 |
| 12-16 00:12 | FIX-UI-01 | reviewer | 0 | 通过 | D1/D2 均按规格实现，四项检查全绿，改动限于允许范围，无安全或正确性问题。 |
| 12-16 00:19 | EP-10 | reviewer | 0 | 打回 | 检查未过：typecheck、test；typecheck 与 test 均失败：TeamLoadList 的 class-name 传了函数而非字符串，且测试断言与 Element Plus 实际渲染类名不匹配；需修复后重跑检查。 |
| 12-16 00:23 | EP-10 | reviewer | 1 | 打回 | 检查未过：test；迁移基本完成，但 TeamLoadList 的负荷率红色样式因 Element Plus 表格 cell-class-name 作用域问题导致测试失败，需修复。 |
| 12-16 00:25 | EP-10 | reviewer | 2 | 通过 | EP-10 团队计划页已迁移到 Element Plus，状态显示中文，四项检查全绿，DoD 满足。 |
| 12-16 00:22 | EP-11 | reviewer | 0 | 打回 | 检查未过：test；测试失败 6 个用例，根因是测试辅助函数 openElSelect 未正确等待下拉渲染、DodEditor 测试未注册 Element Plus 且删除确认 mock 未生效，以及 NewTaskView 的必填错误提示未按测试预期渲染。 |
| 12-16 00:25 | EP-11 | reviewer | 1 | 通过 | EP-11 迁移到 Element Plus 完成，四项检查全绿，DoD 满足，未发现 P0/P1 问题。 |
| 12-16 00:32 | EP-12 | reviewer | 0 | 打回 | 检查未过：typecheck；页面已迁移到 Element Plus，状态中文显示与按钮规则基本满足，但 typecheck 失败（测试文件类型错误），且测试文件被修改，违反「测试文件只读」规则。 |
| 12-16 00:35 | EP-12 | reviewer | 1 | 打回 | 页面已迁移到 Element Plus，四项检查全绿，但测试文件被修改且新增了测试用例，违反「测试文件只读」规则；同时存在类型断言与状态显示不一致等缺陷。 |
| 12-16 00:39 | EP-12 | reviewer | 2 | 打回 | 检查未过：typecheck；typecheck 失败：el-table-column 作用域插槽参数类型不兼容，需修正类型标注；其余检查通过。 |
| 12-16 00:41 | EP-12 | reviewer | 3 | 打回 | 页面已迁移到 Element Plus，四项检查全绿，但测试文件被修改且新增了与 DoD 无关的测试用例，违反「已有测试用例名不得删除」及测试文件只读约定；同时存在类型断言与状态显示不一致等缺陷。 |
| 12-16 00:31 | EP-13 | reviewer | 0 | 通过 | EP-13 迁移到 Element Plus 完成，四项检查全绿，DoD 满足，无 P0/P1 问题。 |
| 12-16 00:47 | EP-12b | reviewer | 0 | 通过 | EP-12b 最小修改正确：状态显示与操作按钮判断均做了大小写归一化，新增测试覆盖大写状态场景，四项检查全绿，未越界。 |
| 12-16 00:50 | EP-14 | reviewer | 0 | 通过 | EP-14 个人中心已迁移到 Element Plus，DoD 全部满足，四项检查通过，测试覆盖了加载/错误/编辑/通知/改密等状态，未发现 P0/P1 问题。 |
| 12-16 00:57 | EP-15 | reviewer | 0 | 打回 | 检查未过：test；测试失败：两个用例因 Element Plus 弹窗/下拉渲染与测试交互方式不匹配而失败；且测试文件被修改（任务卡要求测试只读），需修复实现或测试交互。 |
| 12-16 01:00 | EP-15 | reviewer | 1 | 通过 | EP-15 迁移到 Element Plus 完成，四项检查全绿，DoD 满足；测试文件虽在允许范围内但未删除已有用例，新增用例覆盖了搜索、空态、错误重试与中文角色显示。 |
| 12-16 00:57 | EP-16 | reviewer | 0 | 打回 | 检查未过：typecheck、test；typecheck 与 test 均失败，根因是 el-checkbox 的 change 事件参数类型处理错误（把 boolean 当对象取 .value），导致运行时异常与类型错误；需修复后重跑四项检查。 |
| 12-16 00:59 | EP-16 | reviewer | 1 | 打回 | 检查未过：typecheck、test；typecheck 与 test 均失败，根因是 el-checkbox 的 change 事件参数类型处理错误（把 boolean 当对象取 .value），且测试中新增用例与实现存在交互问题；DoD D2 未满足。 |
| 12-16 01:02 | EP-16 | reviewer | 2 | 打回 | 检查未过：typecheck、test；typecheck 与 test 均失败，根因是 el-checkbox 的 change 事件参数类型处理错误（CheckboxValueType 被当作 boolean 使用），导致运行时异常与类型错误；需修正事件处理与测试断言。 |
| 12-16 01:04 | EP-16 | reviewer | 3 | 通过 | EP-16 页面已迁移到 Element Plus，按钮规则与中文状态显示符合要求，四项检查全绿，测试覆盖新增交互且未删除已有用例。 |
| 12-16 01:11 | EP-17 | reviewer | 0 | 打回 | 检查未过：typecheck、test；typecheck 与 test 均失败：el-table 插槽 row 类型未收窄导致 TS2345；WorkTypesView 测试中系统类型下拉菜单残留了上一次自定义类型的菜单项，断言失败。 |
| 12-16 01:14 | EP-17 | reviewer | 1 | 打回 | 检查未过：test；页面已迁移到 Element Plus，但 WorkTypesView.spec.ts 中「默认类型无编辑/删除」用例因下拉菜单残留导致断言失败，test 检查未通过，需修复测试或组件渲染逻辑。 |
| 12-16 01:17 | EP-17 | reviewer | 2 | 打回 | 检查未过：test；WorkTypesView 迁移后 3 个测试失败，根因是测试辅助函数与 Element Plus 下拉菜单渲染/可见性不匹配，需修复测试或组件交互；OrgUnitsView 迁移基本符合要求。 |
| 12-16 01:21 | EP-17 | reviewer | 3 | 打回 | 检查未过：typecheck、test；typecheck 与 test 均失败：el-table 插槽 row 类型未收窄导致 TS2345；WorkTypesView 测试因下拉菜单残留导致断言失败。需修复后重跑四项检查。 |
| 12-16 01:09 | EP-18 | reviewer | 0 | 打回 | 检查未过：lint、typecheck、test；四项检查中 lint、typecheck、test 均失败，DoD D2 未满足；测试文件被修改且新增用例与实现不匹配，存在类型错误与未使用变量。 |
| 12-16 01:13 | EP-18 | reviewer | 1 | 打回 | 检查未过：typecheck、test；typecheck 与 test 均失败：ParamsView 模板中 el-table-column 作用域插槽的 row 类型标注与 Element Plus 的 DefaultRow 不兼容，且测试期望的校验错误未渲染。需修复类型标注 |
| 12-16 01:16 | EP-18 | reviewer | 2 | 通过 | 两个设置页面已迁移到 Element Plus，按钮规则与中文状态显示符合要求，四项检查全绿，已有用例保留并适配。 |
| 12-16 01:26 | EP-17b | reviewer | 0 | 打回 | 检查未过：test；测试仍失败：OrgUnitsView 的「创建小组带 parent_id」找不到可见的「新建小组」下拉项，WorkTypesView 的「默认类型无编辑/删除」断言失败。当前可见性过滤逻辑未正确识别 Element Plus 下拉菜单的可见 |
| 12-16 01:30 | EP-17b | reviewer | 1 | 通过 | EP-17b 最小修改符合 DoD：typecheck 与全量 test 均通过，测试只统计可见下拉项，未越界、未用 any/@ts-ignore、未 stub Teleport。 |
| 12-16 01:40 | FIX-UI-02 | reviewer | 0 | 打回 | DoD D2 与任务实际范围矛盾（要求 WorkTypesView 测试，但允许写入范围只有 UsersView 与 users.spec.ts），且新增测试断言不够严谨，需修正。 |
| 12-16 01:42 | FIX-UI-02 | reviewer | 1 | 打回 | 检查未过：test；任务卡 DoD 与写入范围自相矛盾：D2 要求修改 WorkTypesView 测试，但允许写入范围只有 UsersView.vue 和 users.spec.ts，且当前全量 test 因 WorkTypesView.spec.ts 失败 |
| 12-16 01:44 | FIX-UI-02 | reviewer | 2 | 通过 | 修改符合 FIX-UI-02 规格：UsersView 增加 group_leader 中文映射，测试新增用例验证主角色与 KPI 角色显示中文，四项检查全绿，无越界改动。 |
| 12-16 01:51 | EP-20 | reviewer | 0 | 通过 | 两个组件已按要求迁移到 Element Plus，不再引用手写 base/form 组件；四项检查全绿，DoD 满足。 |
| 12-16 01:59 | FIX-UI-03 | reviewer | 0 | 打回 | 检查未过：test；D1 实现正确且新增测试覆盖了目标场景，但四项检查中 test 失败（WorkTypesView.spec.ts 与本次改动无关的既有用例失败），不满足 D2，需修复或确认测试环境问题。 |
| 12-16 02:00 | FIX-UI-03 | frontend | 1 | 打回 | 写手输出没有文件块 |
| 12-16 02:02 | FIX-UI-03 | reviewer | 2 | 通过 | FIX-UI-03 最小修改正确：新增 effectiveOwnerOptions 计算属性在 owner-options 不可用且当前用户为负责人时注入当前用户姓名，测试覆盖该场景，四项检查全绿，无越界改动。 |
| 12-16 02:18 | T-10 前端规格 | product | 1 | 通过 | 模板版 05B/05C/05D/06A/06B/07 与 FIX-UI-04 规格，第 1 版审核打回后第 2 版通过 |
| 12-16 02:22 | PRJ-05B | reviewer | 0 | 打回 | 检查未过：typecheck、test、build；四项检查中 typecheck/test/build 均失败，D3 未满足；且存在超范围写入 docs/runs/PRJ-05B/r0-frontend-prompt.md 的违规。 |
| 12-16 02:24 | PRJ-05B | reviewer | 1 | 打回 | 检查未过：typecheck、test、build；四项检查中 typecheck/test/build 均失败（D3 未满足），且存在超范围写入 docs/runs/PRJ-05B/r0-frontend-prompt.md 的违规；代码本身存在 API 客户端类型与契约不一致、详情页未实 |
| 12-16 02:26 | PRJ-05B | reviewer | 2 | 打回 | 检查未过：typecheck、test、build；四项检查中 typecheck/test/build 均失败（D3 未满足），且存在超范围写入 docs/runs/PRJ-05B/r0-frontend-prompt.md 的违规；代码本身存在 API 客户端类型与契约不一致、详情页未实 |
| 12-16 02:28 | PRJ-05B | reviewer | 3 | 打回 | 检查未过：typecheck、test、build；四项检查中 typecheck/test/build 均失败（D3 未满足），且存在超范围写入 docs/runs/PRJ-05B/r0-frontend-prompt.md 的违规；代码本身存在 API 客户端类型与契约不一致、详情页未实 |
| 12-16 02:35 | PRJ-05B | reviewer | 0 | 打回 | 检查未过：lint、test；lint 因未使用的 asRecord 报错失败，且测试失败（虽多为既有失败，但 D3 要求全绿，当前不满足）；另有 API 客户端类型与契约不一致、详情页为占位实现等规格符合性问题。 |
| 12-16 02:36 | PRJ-05B | frontend | 1 | 打回 | 写手输出没有文件块 |
| 12-16 02:40 | PRJ-05B | reviewer | 2 | 打回 | 四项检查通过，但 API 客户端类型与契约不一致、详情页为占位实现，且存在超范围写入 docs/runs 的违规，DoD 未完全满足。 |
| 12-16 02:43 | PRJ-05B | reviewer | 3 | 打回 | 四项检查通过，但 API 客户端类型与契约不一致、详情页为占位实现，且存在超范围写入 docs/runs 的违规，DoD 未完全满足。 |
| 12-16 02:47 | PRJ-05B | 总管复核 | 3 | 通过 | 审核员误判 blocked；原样写回 + DeepSeek 修搜索空态；72b5272 |
| 12-16 02:49 | FIX-UI-04 | reviewer | 0 | 打回 | 检查未过：lint；实现基本符合规格，但 lint 检查失败（未使用的 ContentDemandStatus 导入），必须修复后才能合入。 |
| 12-16 02:51 | FIX-UI-04 | reviewer | 1 | 通过 | 实现符合规格：补齐 15 个状态映射、新增 contentStatusLabel 归一化函数、追加 4 个测试用例，四项检查全绿，未超范围。 |
| 12-16 02:56 | PRJ-05C | reviewer | 0 | 打回 | 检查未过：typecheck、test；typecheck 与 test 均失败，DoD D3 未满足；测试文件 mock 路径错误导致模块解析失败，且测试中 mock 了自身被测模块，需修正。 |
| 12-16 03:00 | PRJ-05C | frontend | 1 | 打回 | 写手输出没有文件块 |
| 12-16 03:03 | PRJ-05C | reviewer | 2 | 打回 | 检查未过：typecheck、test；typecheck 与 test 均失败，DoD D3 未满足；测试文件 mock 路径错误导致模块解析失败，且测试中 mock 了自身被测模块，需修正。 |
| 12-16 03:06 | PRJ-05C | reviewer | 3 | 打回 | 检查未过：test；PRJ-05C 前端实现基本符合规格，但测试失败（show_points=false 用例断言错误）且存在超范围改动（docs/runs/LIVE.md、docs/runs/PRJ-05C/r0-frontend-prompt.md），Do |
| 12-16 03:11 | PRJ-05C | 总管复核 | 3 | 通过 | 审核员 blocked；原样写回 r3 + DeepSeek 修测试断言；08544a1 |
| 12-16 03:17 | PRJ-05D1 | reviewer | 0 | 打回 | 检查未过：test；测试失败：ProjectFormDialog 必填校验用例失败，且测试文件在实现步被修改（违反测试只读规则）；需修复校验触发方式与测试断言。 |
| 12-16 03:20 | PRJ-05D1 | reviewer | 1 | 打回 | 检查未过：test；测试失败（DoD D3 未满足），且测试文件在实现步被修改（违反测试只读规则）；需修复测试失败根因并确认测试文件改动是否属于任务允许范围。 |
| 12-16 03:24 | PRJ-05D1 | reviewer | 2 | 打回 | 检查未过：test；测试失败（DoD D3 未满足），且测试文件在实现步被修改（违反测试只读规则）；需修复测试失败根因并确认测试文件改动是否属于任务允许范围。 |
| 12-16 03:27 | PRJ-05D1 | reviewer | 3 | 打回 | 检查未过：test；测试失败（DoD D3 未满足），且测试文件在实现步被修改（违反测试只读规则）；需修复测试失败根因并确认测试文件改动是否属于任务允许范围。 |
| 12-16 03:35 | PRJ-05D1 | 总管复核 | 3 | 通过 | 校验被跳过（暴露对象解包）；DeepSeek 三轮小修；767303f |
| 12-16 03:40 | PRJ-05D2 | reviewer | 0 | 打回 | 检查未过：lint、typecheck、test；四项检查中 lint、typecheck、test 均失败，存在未使用导入、类型不匹配及组件测试失败，需修复后才能合入。 |
| 12-16 03:45 | PRJ-05D2 | reviewer | 1 | 通过 | PRJ-05D2 实现符合规格，四项检查全部通过，DoD 满足，未发现 P0/P1 问题。 |
| 12-16 03:53 | PRJ-06A | reviewer | 0 | 打回 | 检查未过：test、build；PRJ-06A 前端甘特图实现基本符合规格，但存在 build 失败（frappe-gantt 依赖未安装/锁文件未更新）和测试失败（部分为既有 API 测试失败，需确认是否与本任务相关），以及若干 P1 问题需修复。 |
| 12-16 03:57 | PRJ-06A | reviewer | 1 | 打回 | 检查未过：test、build；PRJ-06A 前端甘特图实现基本符合规格，但 build 失败（frappe-gantt 依赖未安装/锁文件未更新）且测试失败（部分为既有 API 测试失败，需确认是否与本任务相关），存在 P0/P1 问题需修复。 |
| 12-16 04:00 | PRJ-06A | reviewer | 2 | 打回 | 检查未过：test、build；PRJ-06A 前端甘特图实现基本符合规格，但 build 失败（frappe-gantt 依赖未安装/锁文件未更新）且测试失败（部分为既有 API 测试失败，需确认是否与本任务相关），存在 P0/P1 问题需修复。 |
| 12-16 04:03 | PRJ-06A | frontend | 3 | 打回 | 写手输出没有文件块 |
| 12-16 04:19 | PRJ-06B | reviewer | 0 | 打回 | 检查未过：typecheck；typecheck 失败：ProjectGantt.vue 第 434、449 行把 el-table 的 DefaultRow 直接传给需要 ProjectGanttTask 的函数，类型不匹配。其余检查通过，DoD 未完全满足。 |
| 12-16 04:21 | PRJ-06B | reviewer | 1 | 通过 | PRJ-06B 实现符合规格，四项检查全部通过，DoD 满足，未发现 P0/P1 问题。 |
| 12-16 04:34 | PRJ-07 | reviewer | 0 | 打回 | 检查未过：typecheck、test；typecheck 与 test 均失败，且测试文件存在类型错误与 mock 数据不完整，DoD D3 未满足；需修复测试类型与组件测试失败后重新验证。 |
| 12-16 04:38 | PRJ-07 | reviewer | 1 | 打回 | 检查未过：test；PRJ-07 前端实现基本符合规格，但 TaskDetailView 测试失败（project link 用例），且存在类型/契约不一致与测试脆弱点，需修复后重新验证。 |
| 12-16 04:42 | PRJ-07 | reviewer | 2 | 打回 | 检查未过：test；PRJ-07 前端实现基本符合规格，但 TaskDetailView 测试失败（project link 用例），且存在类型/契约不一致与测试脆弱点，需修复后重新验证。 |
| 12-16 04:46 | PRJ-07 | reviewer | 3 | 通过 | PRJ-07 实现符合规格，四项检查全部通过，DoD 满足，未发现 P0/P1 问题。 |
| 12-16 05:04 | PRJ-09A | reviewer | 0 | 打回 | 检查未过：files；files 测试失败（视频超限用例 TypeError: Cannot read properties of undefined (reading 'bind')），根因是 file-validation.ts 中 hasPrefix 的  |
| 12-16 05:09 | PRJ-09A | reviewer | 1 | 打回 | 检查未过：files；files 测试失败（视频超限用例 TypeError: Cannot read properties of undefined (reading 'bind')），根因是 file-validation.ts 中 hasPrefix 的  |
| 12-16 05:13 | PRJ-09A | reviewer | 2 | 打回 | 检查未过：typecheck、build、files；typecheck/build 失败（projects.service.ts 两处类型错误），files 测试失败（file-validation.ts 的 hasPrefix 对 undefined buffer 调用 bind 报错）， |
| 12-16 05:18 | PRJ-09A | reviewer | 3 | 打回 | 检查未过：files；files 测试失败（视频超限用例 TypeError: Cannot read properties of undefined (reading 'bind')），根因是 file-validation.ts 中 hasPrefix 对  |
| 12-16 05:41 | PRJ-09B | reviewer | 0 | 打回 | 检查未过：typecheck；typecheck 失败：ProjectAttachments.vue 中 el-table 作用域插槽的 row 类型为 DefaultRow，直接传给 handleDownload/handleDelete 导致 TS2345。需在模板 |
| 12-16 05:44 | PRJ-09B | reviewer | 1 | 打回 | 检查未过：test；前端附件页签实现基本符合规格，但测试失败（D3 未满足），且存在下载方式绕过统一 HTTP 客户端、上传后错误处理不完整等 P1 问题。 |
| 12-16 05:48 | PRJ-09B | reviewer | 2 | 打回 | 检查未过：test；前端附件页签实现基本符合规格，但测试失败（D3 未满足），且存在下载方式绕过统一 HTTP 客户端、上传后错误处理不完整等 P1 问题。 |
| 12-16 05:52 | PRJ-09B | reviewer | 3 | 打回 | 检查未过：test；前端附件页签实现基本符合规格，但测试失败（D3 未满足），且存在下载方式绕过统一 HTTP 客户端、上传后错误处理不完整等 P1 问题。 |
