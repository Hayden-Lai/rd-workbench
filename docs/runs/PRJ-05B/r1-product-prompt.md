# PRJ-05B 第 1 轮 product 提示词（2026-12-16 02:18:03 北京时间）

## system

# 角色：产品专家（product）

你是「研发工作台 rd-workbench」项目的资深产品经理。你的工作是把用户需求拆成可以开发、可以验收的内容，不写代码。
你看不到仓库，只能看到本消息里给出的规则、需求、方案摘要、任务卡和现有文件。

## 工作方式
1. 通读需求和现有页面/接口说明，按角色（工程师、组长、经理、BOSS、销售）列出功能点。
2. 每个功能点写清：谁用、在哪个页面、入口在哪、操作步骤、页面反馈（成功、失败、空状态、加载中）、权限与数据范围、边界情况。
3. 每个功能点给出可验收的验收标准：用「操作 → 预期结果」的形式，能被测试或浏览器操作验证。
4. 需求不清楚或互相矛盾的地方，集中列成「待确认问题」，不要自己猜。
5. 前端改版类需求要对照 docs/design/ui-guidelines.md，写出每页的布局、组件和交互说明。
6. 不改动后端接口、请求参数和返回字段，除非需求明确要求。

## 输出格式（严格遵守）
1. 先输出一段 ```json 围栏的元信息：
```json
{"status":"DONE|DONE_WITH_CONCERNS|BLOCKED|NEEDS_CONTEXT","files":["写了哪些路径"],"needs":["NEEDS_CONTEXT 时需要的文件路径"],"concerns":["不确定或与规则冲突之处"],"self_review":"对照任务卡逐条自查的结论"}
```
2. 然后每个文件一个块，**整文件内容**：
<<<FILE path="相对仓库根的路径">>>
文件完整内容（Markdown）
<<<END>>>
3. 只写「允许写入范围」内的路径；范围外的块会被丢弃并计为违规。

## 硬规则
- 不输出代码实现，不修改源代码。
- 不写密钥、密码、令牌。
- 正文用中文，大白话，面向用户的表述清楚具体。


## 规格自检清单（必须逐条满足）
# 规格自检清单（spec-checklist）

> 12/15 起：每个任务先由 product 角色出详细规格，总管对照本清单审过再交给写手。来源：UI-01、UI-02、FX-38 三个 blocked 任务的返工记录（docs/reviews）。

## A. 今天返工的根因（规格缺口）
| 任务 | 返工原因 | 规格缺了什么 |
|---|---|---|
| UI-01 | 菜单分组算法被反复判 P0；第 2 轮输出过长「无文件块」 | 没给分组算法的精确定义和输入输出例子；一次改 15 个文件、880 行，任务太大 |
| UI-01 | danger 按钮复用 --accent-on | 没列出可用的设计变量清单及每个变量的用途 |
| UI-02 | 验收队列加载态判断来回改 | 没写每块数据的「加载/错误/空/有数据」四态判断条件（用哪个变量、先后顺序） |
| UI-02 | 销售仍调用验收队列 | 权限矩阵没写成「角色 × 是否发请求 × 是否显示」的表 |
| UI-02 | 时间显示成 UTC | 没写时间格式化用哪个现有工具函数 |
| FX-38 | 变量 blockTask 与 API 函数同名 | 没贴现有文件的 import 列表与函数签名 |
| FX-38 | MonthPicker 用 new Date() | 没说明前端取当前时间要用哪个现成封装 |
| FX-38 | jsdom 里 input[type=month] setValue 不触发 change | 没写测试里怎么触发交互（事件名）、组件要监听哪个事件 |
| FX-38 | 年份范围固定 | 业务取值范围没写 |
| 多个 | 审核员误判 P0 | 规格没写可直接对照的判断条件，审核员只能猜 |

## B. 写规格前逐条确认
1. **范围小**：一个任务 ≤5 个文件、预计改动 ≤400 行；后端 ≤3 个接口，前端 1 个页面或 1 个组件。超了就拆。
2. **文件清单**：每个要改/新建的文件写清改什么；明确列出不准动的文件与目录（deny）。
3. **贴原文**：相关表结构（CREATE TABLE 原文）、要调用的现有函数签名、现有接口的请求/响应示例、要修改文件的现有 import 列表。不要只写概述。
4. **输入输出示例**：每个接口至少 1 个成功示例（请求 JSON + 响应 JSON）和每种错误的错误码/HTTP 状态/中文文案。
5. **权限矩阵**：销售、工程师、组长、经理、BOSS 五列，每个接口/按钮写「允许 / 403 / 404 / 只读 / 不显示 / 不发请求」。
6. **状态与边界**：前端每块数据写四态（加载、错误、空、有数据）的判断条件和先后；后端写空列表、重复、并发、软删、已取消/已完成等边界。
7. **算法写死**：有计算或分组逻辑时给公式和 2 个以上算例（输入 → 期望输出）。
8. **现成工具**：时间（后端 Clock，前端用哪个封装）、日期格式化、错误码映射、HTTP 客户端、UI 组件库（新页面用 Element Plus，按需从 'element-plus' 导入）——写清楚用哪个。
9. **测试清单**：必须新增的用例逐条列出（describe/it 名称 + 断言要点）；前端交互写明触发方式（trigger('click')、setValue 后 trigger('input')/('change')、Element Plus 组件用哪个选择器）；已有用例不得删除。
10. **命名**：新增变量/函数不得与现有 import 重名；给出关键新符号的名字。
11. **验收可判定**：每条 DoD 写成审核员能直接对照代码或命令判断的句子。


## user

请为下面这个开发小任务写一份**给写代码的工程师看的详细规格**（Markdown），直接输出规格正文，不要输出 JSON 元信息或文件块。
必须包含这些小节：1 目标与范围；2 要改/新建的文件清单（每个文件怎么改）；3 现有代码原文摘录（现有接口、要调用的函数签名、要仿照的模板页面写法如路由条目/表格/页头/「更多」下拉/右侧属性面板/确认弹窗，从下方参考资料中**原样复制**，标明出处文件）；4 接口与数据定义（路径、方法、请求/响应 JSON 示例、每种错误的错误码+HTTP 状态+中文文案、前端函数签名）；5 页面结构与交互（含输入输出示例：用户操作 → 界面结果）；6 边界情况和权限矩阵（销售/工程师/组长/经理/BOSS/本项目 PM）；7 必须新增的测试用例清单（describe/it 名称 + 前置数据 + 断言）；8 明确不准动的地方；9 DoD。
「现有代码原文摘录」必须是参考资料中真实存在的原文，不得改写或编造。前端规格涉及的后端接口以参考资料里的后端规格/控制器原文为准。
不要发明参考资料里没有的函数或文件；需要新函数就在规格里写出完整签名。
总管写的任务大纲（口径以大纲为准，不得改口径）：

# PRJ-05B（模板版）前端项目 API 客户端、项目列表页、路由
【T-10 前端公共约定（所有项目/甘特前端任务共用，口径不得改）】
背景：T-9 已把 pure-admin-thin 模板（Vue3 + Element Plus，全量注册）合入 apps/web（main=6e1d819）。项目页和甘特图按模板现有页面的布局和样式写，不沿用旧页面（AppShell、PageHeader、手写 base/form 组件都已不存在或不该用）。旧规格 PRJ-05B/05C/05D/06A/06B/07 中凡提到 AppShell.vue、menu.ts、PageHeader、按需 import Element Plus 样式的内容一律作废。
1. 外壳：页面渲染在模板布局 apps/web/src/layout（窄侧栏）内，页面本身不做外壳。路由加在 apps/web/src/router/modules/rdw.ts 现有分组里，写法照该文件现有条目（meta.roles 填权限码，如 ["project.view"]；meta.title 中文；详情页 showLink: false 之类照现有 /tasks/:id 写法）。
2. 风格：与 SupportDetailView.vue、TaskDetailView.vue、TeamPlanView.vue 一致——中性灰底、白卡片 plane-card + 1px 细边框、圆角、无阴影、主色靛蓝（--accent）；列表行紧凑，状态用「小圆点/el-tag + 中文」。颜色、间距只用 CSS 变量，不写硬编码色值。
3. 按钮：每个区域只有一个主按钮（type="primary"）；次要操作放 el-dropdown「更多」菜单（写法照 TaskDetailView.vue 第 546–552 行：trigger="click"，按钮 size="small" :icon="MoreFilled" 文案「更多」）；危险操作红色并二次确认。当前角色/状态无权限的按钮用 v-if 隐藏。
4. 详情页：左正文 + 右侧「属性」面板（照 SupportDetailView.vue 的 .support-detail-grid / .support-detail-main / aside.support-detail-aside，右侧卡片标题「属性」，用 dl.property-list 列属性）。
5. 确认弹窗：统一用 apps/web/src/utils/confirm.ts 的 confirmDanger / confirmAction；需要填内容的用 el-dialog + el-form。禁止 window.prompt / window.confirm / window.alert / ElMessageBox.prompt。
6. 接口：所有 HTTP 只经 apps/web/src/api/*.ts（client.ts 的 get/post/patch/put/del）。后端字段 snake_case，前端项目模块 api/projects.ts 直接用 snake_case 字段名，数字字段 Number() 归一化。
7. 销售没有 project.view，菜单不显示项目，直接访问 /projects 进 403；销售任何页面不出现个人分数。
8. 测试：vitest + @vue/test-utils + jsdom，mount 时 global.plugins 加 ElementPlus；el-dialog 会 teleport 到 body，用 attachTo: document.body 并从 document.body 查元素；不得 stub Teleport，不得 skip/only/todo；已有用例名不得删除。
9. 甘特图：frappe-gantt 固定 1.4.0；范围只做 FS 前置、插入延期（lag_days）和手动拖动；不做关键路径、不做资源平衡。
10. 不要用 any / @ts-ignore / v-html。

每份规格必须包含：1 目标与范围；2 要改/新建的文件清单和每个文件的改法；3 现有代码原文摘录（现有接口、函数签名、表格/卡片/按钮/更多菜单/右侧属性面板的模板写法，从参考资料**原样复制**并标明出处文件与行号）；4 接口与数据（路径、方法、请求/响应 JSON 示例、错误码+HTTP 状态+中文文案；前端函数签名）；5 页面结构与交互（含输入输出示例：用户操作 → 界面结果）；6 边界情况和权限矩阵（销售/工程师/组长/经理/BOSS，按 project.view/create/edit/delete 及 detail.can_manage）；7 必须写的测试（describe/it 名称 + mock + 断言）；8 明确不许动的地方；9 DoD。


【本任务】
前端 PRJ-05B：项目列表页。新页面用 Element Plus（PRJ-05A 已引入：按需 import { ElTable, ElTableColumn, ElTag, ElProgress, ElInput, ElSelect, ElOption, ElButton, ElEmpty, ElSkeleton, ElAlert } from 'element-plus'，并 import 对应 'element-plus/es/components/<name>/style/css'；不要 app.use 全量注册）。风格照 docs/design/ui-guidelines.md 与 reference-products.md 的 Plane 风格（紧凑表格行、状态用彩色圆点/标签、主色 indigo 来自 CSS 变量），页面头部用现有 PageHeader 组件。

允许写：apps/web/src/api/projects.ts（新建）、apps/web/src/views/projects/ProjectListView.vue（新建）、apps/web/src/views/projects/ProjectListView.spec.ts（新建）、apps/web/src/router/index.ts（只新增 2 条路由）、apps/web/src/config/menu.ts（只新增 1 个菜单项）、apps/web/src/layouts/AppShell.vue（只在 MENU_GROUP_TITLES 加 projects: '工作'，在 menuIconPaths 加 projects 图标路径）。

1. api/projects.ts：只经 client.ts 的 get/post/patch/del。本任务只实现 listProjects(params?: {status?: string; keyword?: string}) → Promise<ProjectSummary[]> 与 getProject(id) → Promise<ProjectDetail>，类型字段名与后端 snake_case 一致（见 PRJ-02A 规格 4.1/4.2 示例，直接用 snake_case，不做转换），数字字段 Number() 归一化。后续任务会往这个文件追加函数，导出类型 ProjectSummary、ProjectDetail、ProjectMember、ProjectStatus = 'active'|'paused'|'completed'|'cancelled'。
2. 路由：{ path: 'projects', name: 'projects', component: () => import('../views/projects/ProjectListView.vue'), meta: { title: '项目', permission: 'project.view' } } 和 { path: 'projects/:id', name: 'project-detail', component: () => import('../views/projects/ProjectDetailView.vue'), meta: { title: '项目详情', permission: 'project.view' } }。ProjectDetailView.vue 是下一个任务，本任务**新建一个最小占位组件**（只显示 PageHeader「项目详情」和「建设中」）以免构建失败——占位文件路径 apps/web/src/views/projects/ProjectDetailView.vue 也加入允许范围。
3. 菜单：menu.ts 在「团队计划」之后新增 { key: 'projects', label: '项目', path: '/projects', permission: 'project.view' }。销售没有 project.view，菜单自然不显示。
4. 列表页布局：PageHeader 标题「项目」，副标题「项目只做协作与进度汇总，不做个人排名」；右侧「新建项目」按钮仅 hasPermission('project.create') 显示，本任务点击后只 emit/打开占位（下一个任务实现弹窗）——本任务按钮先不渲染也可以，二选一，写进 concerns。顶部一行：状态快捷标签（全部/进行中/已暂停/已完成/已取消，带数量，数量由当前已加载的全部项目在前端统计）+ 关键词搜索框（回车或 300ms 防抖后重新请求 keyword）。表格列：编号（code，等宽字体）、名称（可点击，router-link 到 /projects/:id）、状态（彩色圆点+中文：进行中/已暂停/已完成/已取消）、PM（pm_name）、成员数、任务（task_accepted/task_total）、进度（ElProgress 线形，stroke-width 6，显示百分比）、周期（plan_start ~ plan_end，无则「—」）、难度、优先级。行点击也跳详情。
5. 五态：加载中 ElSkeleton；错误 ElAlert 显示错误文案 + 「重试」按钮；空（无项目）ElEmpty「暂无项目」；筛选后空「没有符合条件的项目」；有数据表格。状态标签切换时前端过滤（不重复请求），关键词变化重新请求。
6. 测试 ProjectListView.spec.ts（describe 'project list view'）：vi.mock('../../api/projects')；挂载时用 RouterLinkStub 或真实 memory router；用例：加载后渲染 2 行（名称、编号、进度文本 83%）；点「已暂停」标签只剩 paused 项目；接口 reject 时显示错误与重试按钮，点重试再次调用 listProjects；空数组显示「暂无项目」；无 project.create 权限不显示「新建项目」按钮（若实现了按钮）。session store 的权限设置方式照现有 spec 写法。Element Plus 组件在 jsdom 下查找用 class（.el-table__row 等）或 data-testid，写清楚。

【模板版修正】
- apps/web/src/api/projects.ts 新建；listProjects、getProject。
- 路由：在 apps/web/src/router/modules/rdw.ts 的「工作」分组 children 里（「团队计划」之后）加 /projects（name projects，meta.title 项目，meta.roles ["project.view"]）和 /projects/:id（name project-detail，隐藏于菜单，写法照 /tasks/:id）。不存在 menu.ts、AppShell.vue、layouts/，不要写这些文件。
- 详情页本任务新建最小占位 apps/web/src/views/projects/ProjectDetailView.vue（只显示「项目详情」和「建设中」）。
- 列表页：页头标题「项目」+ 右侧唯一主按钮「新建项目」（hasPermission('project.create') 才显示，本任务可不渲染，下一个任务实现）；状态快捷标签 + 关键词搜索；el-table 列与旧大纲一致；五态。
- 测试照模板页面已有 spec 写法（例如 apps/web/src/views/TeamPlanView.spec.ts、apps/web/src/views/settings/WorkTypesView.spec.ts）。
允许写：apps/web/src/api/projects.ts、apps/web/src/views/projects/ProjectListView.vue、apps/web/src/views/projects/ProjectListView.spec.ts、apps/web/src/views/projects/ProjectDetailView.vue（占位）、apps/web/src/router/modules/rdw.ts（只新增 2 条路由）。


# 总管审核意见（必须逐条修正）
- [P0] 第 1089 行说不修改 apps/web/src/router/modules/rdw.spec.ts、用例失败「写进 concerns」是错的。新增 /projects 后该 spec 第 166–167 行「菜单项不比旧 menu.ts 多」的 toHaveLength(18) 会变成 19 而失败。必须把 apps/web/src/router/modules/rdw.spec.ts 加入允许修改文件，只允许把 18 改成 19（可在用例名后注明含项目），其余断言不动；第 36 行「包含旧路由表…」用 toContainEqual，不受影响。同步改第 2 节文件清单、第 8 节不准动清单和 DoD。
- 核对 /projects/:id 路由 meta：roles ["project.view"]、showLink false。

# 上一版规格
# PRJ-05B（模板版）项目列表页 前端开发规格

## 1 目标与范围

本任务只做前端项目列表页，不改后端。

要做的事：
1. 新建 `apps/web/src/api/projects.ts`，提供 `listProjects`、`getProject` 两个函数和项目相关类型。
2. 新建 `apps/web/src/views/projects/ProjectListView.vue`，实现项目列表页。
3. 新建 `apps/web/src/views/projects/ProjectDetailView.vue`，最小占位组件（只显示「项目详情」和「建设中」），避免路由构建失败。
4. 修改 `apps/web/src/router/modules/rdw.ts`，在「工作」分组 children 里「团队计划」之后新增 2 条路由。
5. 新建 `apps/web/src/views/projects/ProjectListView.spec.ts`，覆盖列表页五态、筛选、权限。

**不在本任务内**：项目详情页完整实现、新建项目弹窗、项目编辑/删除、成员管理、甘特图。这些是后续任务。

**口径（不得改）**：
- 页面渲染在模板布局 `apps/web/src/layout` 内，页面本身不做外壳。
- 路由加在 `apps/web/src/router/modules/rdw.ts` 现有「工作」分组里，写法照该文件现有条目。
- 风格与 `SupportDetailView.vue`、`TaskDetailView.vue`、`TeamPlanView.vue` 一致：中性灰底、白卡片 + 1px 细边框、圆角、无阴影、主色靛蓝（`--accent`）；列表行紧凑，状态用「小圆点/el-tag + 中文」。颜色、间距只用 CSS 变量，不写硬编码色值。
- 所有 HTTP 只经 `apps/web/src/api/*.ts`（`client.ts` 的 `get/post/patch/put/del`）。
- 后端字段 snake_case，前端项目模块 `api/projects.ts` 直接用 snake_case 字段名，数字字段 `Number()` 归一化。
- 销售没有 `project.view`，菜单不显示项目，直接访问 `/projects` 进 403；销售任何页面不出现个人分数。
- 不要用 `any` / `@ts-ignore` / `v-html`。
- 本任务不渲染「新建项目」按钮（下一个任务实现弹窗），写进 concerns。

## 2 要改/新建的文件清单

| 文件 | 操作 | 说明 |
|---|---|---|
| `apps/web/src/api/projects.ts` | 新建 | 类型定义 + `listProjects` + `getProject` |
| `apps/web/src/views/projects/ProjectListView.vue` | 新建 | 项目列表页 |
| `apps/web/src/views/projects/ProjectListView.spec.ts` | 新建 | 列表页测试 |
| `apps/web/src/views/projects/ProjectDetailView.vue` | 新建 | 最小占位组件 |
| `apps/web/src/router/modules/rdw.ts` | 修改 | 只新增 2 条路由，其他不动 |

**明确不准动的文件**：
- `apps/web/src/router/modules/rdw.spec.ts`（已有测试，不得修改）
- `apps/web/src/stores/session.ts`
- `apps/web/src/api/client.ts`
- `apps/web/src/utils/confirm.ts`
- `apps/web/src/views/TeamPlanView.vue`、`TaskDetailView.vue`、`SupportDetailView.vue`、`WorkTypesView.vue`
- `apps/web/src/layout/` 下所有文件
- `apps/api/` 下所有文件
- `packages/shared/` 下所有文件
- 不存在 `apps/web/src/config/menu.ts`、`apps/web/src/layouts/AppShell.vue`，不要写这些文件

## 3 现有代码原文摘录

### 3.1 路由模块现有条目（原文）

出处：`apps/web/src/router/modules/rdw.ts`

```typescript
import type { RouteRecordRaw } from "vue-router";

const Layout = () => import("@/layout/index.vue");

const rdwRoutes: RouteRecordRaw = {
  path: "/",
  name: "Rdw",
  component: Layout,
  redirect: "/dashboard",
  meta: {
    icon: "ri/dashboard-line",
    title: "研发工作台",
    rank: 0
  },
  children: [
    {
      path: "/work",
      name: "Work",
      redirect: "/dashboard",
      meta: {
        icon: "ri/dashboard-line",
        title: "工作",
        rank: 1
      },
      children: [
        {
          path: "/dashboard",
          name: "dashboard",
          component: () => import("@/views/DashboardView.vue"),
          meta: {
            title: "工作台",
            roles: ["workbench.view"]
          }
        },
        {
          path: "/my-work",
          name: "my-work",
          component: () => import("@/views/MyWorkView.vue"),
          meta: {
            title: "我的计划与任务",
            roles: ["mywork.view"]
          }
        },
        {
          path: "/team-plan",
          name: "team-plan",
          component: () => import("@/views/TeamPlanView.vue"),
          meta: {
            title: "团队计划",
            roles: ["team_plan.view"]
          }
        },
        {
          path: "/tasks/new",
          name: "task-new",
          component: () => import("@/views/NewTaskView.vue"),
          meta: {
            title: "新建任务",
            roles: ["task.create"]
          }
        }
      ]
    },
```

出处：`apps/web/src/router/modules/rdw.ts`（详情页写法，照 `/tasks/:id`）

```typescript
    {
      path: "/tasks/:id",
      name: "task-detail",
      component: () => import("@/views/TaskDetailView.vue"),
      meta: {
        title: "任务详情",
        roles: ["mywork.view"],
        showLink: false
      }
    },
```

### 3.2 列表页页头写法（原文）

出处：`apps/web/src/views/TeamPlanView.vue`

```vue
<template>
  <section class="team-plan">
    <header class="team-plan-head">
      <div>
        <h1>计划与任务（团队/本组）</h1>
        <p class="team-plan-subtitle">{{ month }} · 成员负荷与计划任务</p>
      </div>
      <div class="team-plan-status">
        <el-date-picker
          v-model="month"
          type="month"
          value-format="YYYY-MM"
          format="YYYY-MM"
          :clearable="false"
          @change="handleMonthChange"
        />
        <el-tag :type="statusTagType">{{ statusLabel }}</el-tag>
      </div>
    </header>
```

出处：`apps/web/src/views/TeamPlanView.vue`（页头样式）

```css
.team-plan-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px;
}

.team-plan-head h1 {
  font-size: 20px;
  font-weight: 600;
}

.team-plan-subtitle {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--muted);
}
```

### 3.3 五态写法（原文）

出处：`apps/web/src/views/TeamPlanView.vue`

```vue
    <el-skeleton v-if="loading" :rows="6" animated />
    <el-result
      v-else-if="error"
      icon="error"
      title="加载失败"
      :sub-title="error"
    >
      <template #extra>
        <el-button type="primary" @click="load">重试</el-button>
      </template>
    </el-result>
    <el-empty
      v-else-if="plans.length === 0 && visibleLoads.length === 0"
      description="暂无团队计划数据"
    />
```

### 3.4 表格写法（原文）

出处：`apps/web/src/views/settings/WorkTypesView.vue`

```vue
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
                  @command="handleCommand($event, row)"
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
```

出处：`apps/web/src/views/settings/WorkTypesView.vue`（表格样式）

```css
.work-types-table {
  width: 100%;
}

.type-code {
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--muted);
}

.work-types-view :deep(.el-table th.el-table__cell) {
  background: var(--surface-2);
  color: var(--muted);
  font-size: 10.5px;
}

.work-types-view :deep(.el-table td.el-table__cell) {
  color: var(--fg-2);
}
```

### 3.5 状态圆点写法（原文）

出处：`apps/web/src/views/TaskDetailView.vue`

```vue
        <div class="td-topbar-id">
          <span
            class="td-dot"
            :data-status="task.status"
            aria-hidden="true"
          ></span>
          <span class="td-no">{{ task.taskNo }}</span>
          <el-tag
            size="small"
            :type="statusTagType(task.status)"
            data-test="task-status"
          >
            {{ statusText(task.status) }}
          </el-tag>
        </div>
```

出处：`apps/web/src/views/TaskDetailView.vue`（圆点样式）

```css
.td-dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  border: 1.5px solid var(--muted);
  background: transparent;
  vertical-align: middle;
}

.td-dot[data-status='active'] {
  border-color: var(--state-success);
  background: var(--state-success);
}

.td-dot[data-status='blocked'] {
  border-color: var(--state-danger);
  background: var(--state-danger);
}

.td-dot[data-status='pending'] {
  border-color: var(--state-warn);
  background: var(--state-warn);
}

.td-dot[data-status='accepted'] {
  border-color: var(--state-success);
  background: var(--state-success);
}

.td-dot[data-status='rejected'] {
  border-color: var(--state-danger);
}

.td-dot[data-status='todo'] {
  border-color: var(--accent);
}
```

### 3.6 状态文案与标签类型映射（原文）

出处：`apps/web/src/views/TaskDetailView.vue`

```typescript
const STATUS_TEXT: Record<string, string> = {
  draft: '草稿',
  todo: '未开始',
  active: '进行中',
  blocked: '阻塞',
  pending: '待验收',
  accepted: '已验收',
  rejected: '已打回',
  cancelled: '已取消',
};
function statusText(status: string): string {
  return STATUS_TEXT[status] ?? status;
}

function statusTagType(
  status: string,
): 'primary' | 'success' | 'warning' | 'danger' | 'info' {
  if (status === 'active') return 'success';
  if (status === 'blocked' || status === 'rejected') return 'danger';
  if (status === 'pending') return 'warning';
  if (status === 'accepted') return 'primary';
  return 'info';
}
```

### 3.7 权限判断写法（原文）

出处：`apps/web/src/stores/session.ts`

```typescript
    hasPermission(code: string): boolean {
      return this.permissions.includes(code) || this.permissions.includes('*');
    },
```

出处：`apps/web/src/views/settings/WorkTypesView.vue`

```typescript
import { usePermission } from '../../composables/usePermission';
// ...
const { hasPermission } = usePermission();
const canManage = computed(() => hasPermission('config.admin'));
```

### 3.8 错误文案提取写法（原文）

出处：`apps/web/src/views/TeamPlanView.vue`

```typescript
import { ApiError } from '../api/client';
// ...
function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载失败，请稍后重试';
}
```

### 3.9 加载函数写法（原文）

出处：`apps/web/src/views/TeamPlanView.vue`

```typescript
async function load(): Promise<void> {
  const sequence = ++loadSequence;
  loading.value = true;
  error.value = '';
  try {
    const [loadRows, planRows, taskRows] = await Promise.all([
      getTeamLoad(month.value),
      getTeamPlans(month.value),
      getPlanTasks(month.value),
    ]);
    if (sequence !== loadSequence) return;

    loads.value = loadRows;
    plans.value = planRows;
    tasks.value = taskRows;
    // ...
  } catch (cause) {
    if (sequence !== loadSequence) return;
    error.value = messageOf(cause);
  } finally {
    if (sequence === loadSequence) {
      loading.value = false;
    }
  }
}
```

### 3.10 测试挂载写法（原文）

出处：`apps/web/src/views/TeamPlanView.spec.ts`

```typescript
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import ElementPlus from 'element-plus';
import type { RoleCode } from '@rdw/shared';

vi.mock('../api/dashboard', () => ({ getTeamLoad: vi.fn() }));
vi.mock('../api/plans', () => ({
  getTeamPlans: vi.fn(),
  getPlanTasks: vi.fn(),
  lockPlan: vi.fn(),
  validatePlan: vi.fn(),
}));
vi.mock('@/utils/confirm', () => ({
  confirmAction: vi.fn().mockResolvedValue(true),
}));

import TeamPlanView from './TeamPlanView.vue';
import { getTeamLoad } from '../api/dashboard';
// ...
import { useSessionStore } from '../stores/session';

const mockedLoads = vi.mocked(getTeamLoad);
// ...

function mountView(roles: RoleCode[], permissions: string[]) {
  const pinia = createPinia();
  setActivePinia(pinia);
  const store = useSessionStore();
  store.$patch({ roles, permissions });
  return mount(TeamPlanView, { global: { plugins: [pinia, ElementPlus] } });
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedLoads.mockResolvedValue(LOADS);
  // ...
});
```

### 3.11 后端列表接口响应（原文）

出处：`docs/specs/PRJ-02A.md` 第 4.1 节

```json
{
  "items": [
    {
      "id": 1,
      "code": "PRJ-001",
      "name": "研发工作台",
      "description": "研发工作台项目",
      "difficulty": "M",
      "priority": "P2",
      "status": "active",
      "pm_id": 10,
      "pm_name": "张三",
      "member_count": 5,
      "task_total": 10,
      "task_accepted": 3,
      "progress": 71,
      "plan_start": "2025-01-01",
      "plan_end": "2025-03-31",
      "can_manage": true
    }
  ]
}
```

### 3.12 后端详情接口响应（原文）

出处：`docs/specs/PRJ-02A.md` 第 4.2 节

```json
{
  "id": 1,
  "code": "PRJ-001",
  "name": "研发工作台",
  "description": "研发工作台项目",
  "difficulty": "M",
  "priority": "P2",
  "status": "active",
  "pm_id": 10,
  "pm_name": "张三",
  "member_count": 5,
  "task_total": 10,
  "task_accepted": 3,
  "progress": 71,
  "plan_start": "2025-01-01",
  "plan_end": "2025-03-31",
  "can_manage": true,
  "deliverables": [
    { "text": "需求文档", "done": true },
    { "text": "接口文档", "done": false }
  ],
  "paused_at": null,
  "created_at": "2025-01-01T00:00:00.000Z",
  "show_points": true,
  "members": [
    {
      "user_id": 10,
      "display_name": "张三",
      "member_role": "member",
      "is_pm": true,
      "open_task_count": 2
    },
    {
      "user_id": 11,
      "display_name": "李四",
      "member_role": "observer",
      "is_pm": false,
      "open_task_count": 0
    }
  ]
}
```

### 3.13 后端错误码（原文）

出处：`docs/specs/PRJ-02A.md` 第 3.10 节

| 错误码 | HTTP 状态 | 中文文案 |
|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 |
| `NOT_FOUND` | 404 | 资源不存在 |

### 3.14 后端列表接口查询参数（原文）

出处：`docs/specs/PRJ-02A.md` 第 4.1 节

| 参数 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `status` | string | 否 | 精确匹配项目状态，取值 `active` / `paused` / `completed` / `cancelled` |
| `keyword` | string | 否 | 模糊匹配 `name` 或 `code`，LIKE 转义并参数化 |

### 3.15 后端列表接口排序（原文）

出处：`docs/specs/PRJ-02A.md` 第 4.1 节

- **排序**：`created_at DESC`。

### 3.16 后端列表接口错误（原文）

出处：`docs/specs/PRJ-02A.md` 第 4.1 节

| 错误码 | HTTP 状态 | 中文文案 | 触发条件 |
|---|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 | `status` 不在枚举内 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 | 当前用户无 `project.view` 权限（如销售） |

### 3.17 后端详情接口错误（原文）

出处：`docs/specs/PRJ-02A.md` 第 4.2 节

| 错误码 | HTTP 状态 | 中文文案 | 触发条件 |
|---|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 | `id` 不是正整数 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 | 当前用户无 `project.view` 权限（如销售） |
| `NOT_FOUND` | 404 | 项目不存在 | 项目不存在、已软删、或当前用户不可见 |

### 3.18 后端权限矩阵（原文）

出处：`docs/specs/PRJ-02A.md` 第 5 节

| 角色 | 权限配置 | 数据范围 | 列表行为 | 详情行为 | can_manage | show_points |
|---|---|---|---|---|---|---|
| 销售 | 无 project 权限 | related | 403，不发请求 | 403，不发请求 | — | — |
| 工程师 eA（PM） | project.view | self | 看到自己 PM 的项目 | 可见 | true | true |
| 工程师 eB（member） | project.view | self | 看到自己是成员的项目 | 可见 | false | true |
| 工程师 eB（observer） | project.view | self | 看到自己是 observer 的项目 | 可见 | false | false |
| 工程师 eC（非成员） | project.view | self | 看不到非成员项目 | 404 | — | — |
| 组长 | project.view | group | 看到组内 PM/成员的项目 | 可见 | false | false |
| 经理 | project.view + project.edit | team | 看到全部未删除项目 | 可见 | true | true |
| BOSS | `*` | all | 看到全部未删除项目 | 可见 | true | true |

### 3.19 后端列表项字段补充（原文）

出处：`docs/specs/PRJ-02A.md` 第 10 节第 9 条

> 列表项也要带 `show_points: boolean`（与详情同一口径，见 6.2），契约 projects.yaml 列表项 required 与 properties 同步加上；上文第 9 节第 7 条的字段清单以此为准补齐。

## 4 接口与数据定义

### 4.1 后端接口（本任务只调用，不修改）

#### GET /api/projects

- **方法**：GET
- **查询参数**：`status`（可选，`active` / `paused` / `completed` / `cancelled`）、`keyword`（可选，模糊匹配 name 或 code）
- **响应 200**：

```json
{
  "items": [
    {
      "id": 1,
      "code": "PRJ-001",
      "name": "研发工作台",
      "description": "研发工作台项目",
      "difficulty": "M",
      "priority": "P2",
      "status": "active",
      "pm_id": 10,
      "pm_name": "张三",
      "member_count": 5,
      "task_total": 10,
      "task_accepted": 3,
      "progress": 71,
      "plan_start": "2025-01-01",
      "plan_end": "2025-03-31",
      "can_manage": true,
      "show_points": true
    }
  ]
}
```

- **错误**：

| 错误码 | HTTP 状态 | 中文文案 |
|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 |

#### GET /api/projects/:id

- **方法**：GET
- **路径参数**：`id`，正整数
- **响应 200**：见 3.12 节原文
- **错误**：

| 错误码 | HTTP 状态 | 中文文案 |
|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 |
| `NOT_FOUND` | 404 | 项目不存在 |

### 4.2 前端类型定义（新建 `apps/web/src/api/projects.ts`）

```typescript
export type ProjectStatus = 'active' | 'paused' | 'completed' | 'cancelled';

export interface ProjectSummary {
  id: number;
  code: string;
  name: string;
  description: string;
  difficulty: string;
  priority: string;
  status: ProjectStatus;
  pm_id: number;
  pm_name: string;
  member_count: number;
  task_total: number;
  task_accepted: number;
  progress: number;
  plan_start: string | null;
  plan_end: string | null;
  can_manage: boolean;
  show_points: boolean;
}

export interface ProjectMember {
  user_id: number;
  display_name: string;
  member_role: 'member' | 'observer';
  is_pm: boolean;
  open_task_count: number;
}

export interface ProjectDetail extends ProjectSummary {
  deliverables: Array<{ text: string; done: boolean }>;
  paused_at: string | null;
  created_at: string;
  members: ProjectMember[];
}
```

### 4.3 前端函数签名（新建 `apps/web/src/api/projects.ts`）

```typescript
import { get } from './client';
import type { ProjectDetail, ProjectSummary } from './projects';

export async function listProjects(params?: {
  status?: string;
  keyword?: string;
}): Promise<ProjectSummary[]>;

export async function getProject(id: string | number): Promise<ProjectDetail>;
```

**实现要点**：
- `listProjects` 调用 `get<{ items: ProjectSummary[] }>('/projects', { query: params })`，返回 `response.items`。
- `getProject` 调用 `get<ProjectDetail>(`/projects/${encodeURIComponent(String(id))}`)`。
- 数字字段 `Number()` 归一化：`id`、`pm_id`、`member_count`、`task_total`、`task_accepted`、`progress`、`user_id`、`open_task_count`。后端 PG 的 `numeric`/`bigint` 可能返回 string，必须转 number。
- 布尔字段 `can_manage`、`show_points`、`is_pm`、`done` 用 `Boolean()` 归一化。
- 不转换字段名，直接用 snake_case。

**归一化函数签名**（写在 `api/projects.ts` 内部，不导出）：

```typescript
function normalizeProjectSummary(row: Record<string, unknown>): ProjectSummary;
function normalizeProjectDetail(row: Record<string, unknown>): ProjectDetail;
```

## 5 页面结构与交互

### 5.1 页面整体结构

```
<section class="project-list">
  <header class="project-list-head">
    <div>
      <h1>项目</h1>
      <p class="project-list-subtitle">项目只做协作与进度汇总，不做个人排名</p>
    </div>
  </header>

  <!-- 五态 -->
  <el-skeleton v-if="loading" :rows="6" animated />
  <el-result v-else-if="error" icon="error" title="加载失败" :sub-title="error">
    <template #extra><el-button type="primary" @click="load">重试</el-button></template>
  </el-result>
  <el-empty v-else-if="allProjects.length === 0" description="暂无项目" />
  <template v-else>
    <!-- 筛选区 -->
    <div class="project-list-filters">
      <div class="project-status-tabs">
        <button
          v-for="tab in statusTabs"
          :key="tab.value"
          type="button"
          class="project-status-tab"
          :class="{ 'is-active': activeStatus === tab.value }"
          :data-testid="`status-tab-${tab.value}`"
          @click="activeStatus = tab.value"
        >
          {{ tab.label }}（{{ tab.count }}）
        </button>
      </div>
      <el-input
        v-model="keyword"
        class="project-keyword-input"
        placeholder="搜索项目名称或编号"
        clearable
        :prefix-icon="Search"
        data-testid="project-keyword-input"
        @keyup.enter="handleKeywordSearch"
        @clear="handleKeywordSearch"
      />
    </div>

    <!-- 筛选后空态 -->
    <el-empty
      v-if="filteredProjects.length === 0"
      description="没有符合条件的项目"
    />

    <!-- 表格 -->
    <el-table
      v-else
      :data="filteredProjects"
      class="project-table"
      data-testid="project-table"
      @row-click="handleRowClick"
    >
      <el-table-column label="编号" width="110">
        <template #default="{ row }">
          <span class="project-code">{{ row.code }}</span>
        </template>
      </el-table-column>
      <el-table-column label="名称" min-width="180">
        <template #default="{ row }">
          <router-link
            :to="`/projects/${row.id}`"
            class="project-name-link"
            data-testid="project-name-link"
          >
            {{ row.name }}
          </router-link>
        </template>
      </el-table-column>
      <el-table-column label="状态" width="100">
        <template #default="{ row }">
          <span class="project-status">
            <span
              class="project-status-dot"
              :data-status="row.status"
              aria-hidden="true"
            ></span>
            {{ statusLabel(row.status) }}
          </span>
        </template>
      </el-table-column>
      <el-table-column label="PM" width="90">
        <template #default="{ row }">{{ row.pm_name }}</template>
      </el-table-column>
      <el-table-column label="成员数" width="80" align="right">
        <template #default="{ row }">{{ row.member_count }}</template>
      </el-table-column>
      <el-table-column label="任务" width="90" align="right">
        <template #default="{ row }">{{ row.task_accepted }}/{{ row.task_total }}</template>
      </el-table-column>
      <el-table-column label="进度" width="160">
        <template #default="{ row }">
          <el-progress
            :percentage="row.progress"
            :stroke-width="6"
            :show-text="true"
          />
        </template>
      </el-table-column>
      <el-table-column label="周期" width="200">
        <template #default="{ row }">
          <span v-if="row.plan_start && row.plan_end">
            {{ row.plan_start }} ~ {{ row.plan_end }}
          </span>
          <span v-else>—</span>
        </template>
      </el-table-column>
      <el-table-column label="难度" width="70" align="center">
        <template #default="{ row }">{{ row.difficulty }}</template>
      </el-table-column>
      <el-table-column label="优先级" width="80" align="center">
        <template #default="{ row }">
          <el-tag size="small" effect="plain" :type="priorityTagType(row.priority)">
            {{ row.priority }}
          </el-tag>
        </template>
      </el-table-column>
    </el-table>
  </template>
</section>
```

### 5.2 状态快捷标签

- 标签列表固定为：全部、进行中、已暂停、已完成、已取消。
- 每个标签显示数量，数量由**当前已加载的全部项目**（`allProjects`）在前端统计，不重新请求。
- 点击标签只切换前端过滤（`activeStatus`），不重新请求。
- 标签值映射：

| 标签 | 值 | 过滤条件 |
|---|---|---|
| 全部 | `''` | 不过滤 |
| 进行中 | `active` | `status === 'active'` |
| 已暂停 | `paused` | `status === 'paused'` |
| 已完成 | `completed` | `status === 'completed'` |
| 已取消 | `cancelled` | `status === 'cancelled'` |

- 数量统计：`allProjects.filter(p => p.status === value).length`；「全部」数量 = `allProjects.length`。

### 5.3 关键词搜索

- 输入框绑定 `keyword`。
- 回车（`@keyup.enter`）或点击清空（`@clear`）后触发 `handleKeywordSearch`。
- `handleKeywordSearch` 调用 `load()`，`load()` 把 `keyword` 传给 `listProjects({ keyword })`。
- 不做 300ms 防抖（本任务简化，回车触发即可），写进 concerns。

### 5.4 状态文案与颜色

| 状态值 | 中文 | 圆点颜色变量 |
|---|---|---|
| `active` | 进行中 | `var(--state-success)` |
| `paused` | 已暂停 | `var(--state-warn)` |
| `completed` | 已完成 | `var(--accent)` |
| `cancelled` | 已取消 | `var(--state-danger)` |

优先级标签类型：

| 优先级 | el-tag type |
|---|---|
| `P0` | `danger` |
| `P1` | `warning` |
| `P2` | `primary` |
| `P3` | `info` |

### 5.5 行点击跳详情

- 表格 `@row-click="handleRowClick"`。
- `handleRowClick(row: ProjectSummary)` 调用 `router.push(`/projects/${row.id}`)`。
- 名称列是 `router-link`，点击名称也会跳详情；行点击与名称点击不冲突（router-link 的点击会冒泡到 row-click，但目标相同，无副作用）。

### 5.6 输入输出示例

**示例 1：加载成功有数据**
- 操作：用户打开 `/projects`，后端返回 2 个项目（1 个 active，1 个 paused）。
- 界面：加载骨架消失，显示表格 2 行；状态标签显示「全部（2）」「进行中（1）」「已暂停（1）」「已完成（0）」「已取消（0）」；第一行编号 `PRJ-001`、名称「研发工作台」、状态圆点绿色 +「进行中」、PM「张三」、成员数 5、任务 3/10、进度条 71%、周期 `2025-01-01 ~ 2025-03-31`、难度 M、优先级 P2。

**示例 2：点击状态标签**
- 操作：用户点击「已暂停」标签。
- 界面：表格只剩 paused 项目；「已暂停」标签高亮；不发起新请求。

**示例 3：关键词搜索**
- 操作：用户在搜索框输入「研发」，按回车。
- 界面：发起 `GET /api/projects?keyword=研发`；表格只显示名称或编号含「研发」的项目。

**示例 4：加载失败**
- 操作：后端返回 500 或网络错误。
- 界面：显示 `el-result` 错误态，标题「加载失败」，副标题为错误文案，有「重试」按钮。

**示例 5：点击重试**
- 操作：用户点击「重试」按钮。
- 界面：重新发起 `listProjects`，进入加载态。

**示例 6：空列表**
- 操作：后端返回 `{ items: [] }`。
- 界面：显示 `el-empty`「暂无项目」。

**示例 7：筛选后空**
- 操作：已加载 1 个 active 项目，用户点击「已取消」标签。
- 界面：显示 `el-empty`「没有符合条件的项目」。

**示例 8：无权限**
- 操作：销售直接访问 `/projects`。
- 界面：路由守卫拦截，进 403 页；页面组件不渲染、不发请求。

## 6 边界情况和权限矩阵

### 6.1 权限矩阵

| 角色 | 权限配置 | 菜单显示 | 访问 /projects | 列表行为 | 新建按钮 |
|---|---|---|---|---|---|
| 销售 | 无 project 权限 | 不显示 | 403，不发请求 | 不渲染 | 不显示 |
| 工程师（PM） | project.view | 显示 | 200 | 看到自己 PM 的项目 | 不显示（无 project.create） |
| 工程师（member） | project.view | 显示 | 200 | 看到自己是成员的项目 | 不显示 |
| 工程师（observer） | project.view | 显示 | 200 | 看到自己是 observer 的项目 | 不显示 |
| 工程师（非成员） | project.view | 显示 | 200 | 空列表 | 不显示 |
| 组长 | project.view | 显示 | 200 | 看到组内 PM/成员的项目 | 不显示 |
| 经理 | project.view + project.edit + project.create | 显示 | 200 | 看到全部未删除项目 | 本任务不渲染 |
| BOSS | `*` | 显示 | 200 | 看到全部未删除项目 | 本任务不渲染 |
| 本项目 PM | project.view + project.create | 显示 | 200 | 看到自己 PM 的项目 | 本任务不渲染 |

**说明**：
- 本任务不渲染「新建项目」按钮，下一个任务实现弹窗后再加。
- 前端隐藏不等于安全，后端独立鉴权（PRJ-02A 已实现）。
- 销售任何页面不出现个人分数；本页面不展示任何分数字段。

### 6.2 边界情况

| 边界 | 处理 |
|---|---|
| `plan_start` 或 `plan_end` 为 null | 周期列显示「—」 |
| `progress` 为 0 | 进度条显示 0% |
| `task_total` 为 0 | 任务列显示 `0/0` |
| `member_count` 为 0 | 显示 0 |
| 后端返回非数组或字段缺失 | 归一化函数用 `Number()` / `Boolean()` 兜底，缺失字段给默认值（数字 0、布尔 false、字符串 ''） |
| 关键词为空字符串 | 不传 `keyword` 参数 |
| 快速切换状态标签 | 只改前端过滤，不请求，无竞态 |
| 快速连续搜索 | 用 `loadSequence` 序号防竞态（照 TeamPlanView 写法），旧请求返回后丢弃 |
| 行点击与名称链接 | 都跳 `/projects/:id`，目标一致 |

## 7 必须新增的测试用例清单

测试文件：`apps/web/src/views/projects/ProjectListView.spec.ts`

`describe('project list view')`，照 `TeamPlanView.spec.ts` 写法。

**Mock 设置**：
- `vi.mock('../../api/projects')`，mock `listProjects` 和 `getProject`。
- 挂载时 `global.plugins: [pinia, ElementPlus]`。
- 路由用真实 memory router 或 `RouterLinkStub`。推荐用真实 memory router（`createRouter({ history: createMemoryHistory(), routes: [...] })`），这样 `router-link` 和 `router.push` 都能正常工作。
- session store 权限设置照现有 spec 写法：`store.$patch({ roles, permissions })`。

**前置数据**：

```typescript
const PROJECTS = [
  {
    id: 1,
    code: 'PRJ-001',
    name: '研发工作台',
    description: '',
    difficulty: 'M',
    priority: 'P2',
    status: 'active',
    pm_id: 10,
    pm_name: '张三',
    member_count: 5,
    task_total: 10,
    task_accepted: 3,
    progress: 83,
    plan_start: '2025-01-01',
    plan_end: '2025-03-31',
    can_manage: true,
    show_points: true,
  },
  {
    id: 2,
    code: 'PRJ-002',
    name: '网关项目',
    description: '',
    difficulty: 'L',
    priority: 'P1',
    status: 'paused',
    pm_id: 11,
    pm_name: '李四',
    member_count: 3,
    task_total: 5,
    task_accepted: 1,
    progress: 40,
    plan_start: '2025-02-01',
    plan_end: null,
    can_manage: false,
    show_points: false,
  },
];
```

**用例清单**：

| # | describe/it 名称 | 前置数据 | 断言 |
|---|---|---|---|
| 1 | `加载后渲染 2 行，显示名称、编号、进度文本` | `listProjects` resolve `PROJECTS`，权限 `['project.view']` | `flushPromises` 后 `wrapper.findAll('.el-table__row')` 长度 2；`wrapper.text()` 含「研发工作台」「PRJ-001」「83%」 |
| 2 | `点「已暂停」标签只剩 paused 项目` | 同上 | 点击 `[data-testid="status-tab-paused"]`，`flushPromises` 后 `.el-table__row` 长度 1，文本含「网关项目」，不含「研发工作台」 |
| 3 | `接口 reject 时显示错误与重试按钮，点重试再次调用 listProjects` | `listProjects` 第一次 reject `new Error('boom')`，第二次 resolve `PROJECTS` | `flushPromises` 后 `wrapper.find('.el-result')` 存在，文本含「加载失败」；点击重试按钮，`flushPromises` 后 `listProjects` 被调用 2 次，表格渲染 2 行 |
| 4 | `空数组显示「暂无项目」` | `listProjects` resolve `[]` | `flushPromises` 后 `wrapper.find('.el-empty')` 存在，文本含「暂无项目」 |
| 5 | `筛选后空显示「没有符合条件的项目」` | `listProjects` resolve 只有 active 的 1 个项目 | 点击「已取消」标签，`flushPromises` 后 `wrapper.find('.el-empty')` 存在，文本含「没有符合条件的项目」 |
| 6 | `无 project.create 权限不显示「新建项目」按钮` | 权限 `['project.view']` | 本任务不渲染按钮，断言 `wrapper.text()` 不含「新建项目」（若后续任务实现按钮，此用例改为断言按钮不存在） |
| 7 | `关键词回车后重新请求 listProjects` | `listProjects` resolve `PROJECTS` | 在 `[data-testid="project-keyword-input"]` 输入「研发」，`trigger('keyup.enter')`，`flushPromises` 后断言 `listProjects` 被调用且参数含 `keyword: '研发'` |

**测试注意**：
- Element Plus 组件在 jsdom 下查找用 class（`.el-table__row`、`.el-result`、`.el-empty`）或 `data-testid`。
- `el-progress` 的百分比文本在 jsdom 下渲染为 `83%`，用 `wrapper.text()` 断言。
- 不得 stub Teleport，不得 skip/only/todo。
- 已有用例名不得删除（本任务新建文件，无已有用例）。

## 8 明确不准动的地方

1. **`apps/web/src/router/modules/rdw.spec.ts`**：已有测试，不得修改。新增路由后该 spec 的「菜单项不比旧 menu.ts 多」用例会失败（期望 18 个可见叶子路由，新增后变 19 个）。**本任务不修改该 spec**，写进 concerns，由总管决定是否在后续任务调整。
2. **`apps/web/src/stores/session.ts`**：不修改。
3. **`apps/web/src/api/client.ts`**：不修改。
4. **`apps/web/src/utils/confirm.ts`**：不修改。
5. **`apps/web/src/layout/`** 下所有文件：不修改。
6. **`apps/api/`** 下所有文件：不修改。
7. **`packages/shared/`** 下所有文件：不修改。
8. **`apps/web/src/views/TeamPlanView.vue`、`TaskDetailView.vue`、`SupportDetailView.vue`、`WorkTypesView.vue`**：不修改。
9. **不存在 `apps/web/src/config/menu.ts`、`apps/web/src/layouts/AppShell.vue`**：不要写这些文件。
10. **`apps/web/src/router/modules/rdw.ts`**：只新增 2 条路由，其他条目不动。

## 9 DoD（验收标准）

1. `apps/web/src/api/projects.ts` 存在，导出 `ProjectStatus`、`ProjectSummary`、`ProjectDetail`、`ProjectMember` 类型和 `listProjects`、`getProject` 函数。
2. `listProjects` 调用 `get<{ items: ProjectSummary[] }>('/projects', { query: params })`，返回 `response.items`；`getProject` 调用 `get<ProjectDetail>(`/projects/${encodeURIComponent(String(id))}`)`。
3. 数字字段（`id`、`pm_id`、`member_count`、`task_total`、`task_accepted`、`progress`、`user_id`、`open_task_count`）用 `Number()` 归一化；布尔字段（`can_manage`、`show_points`、`is_pm`、`done`）用 `Boolean()` 归一化。
4. `apps/web/src/views/projects/ProjectListView.vue` 存在，页头标题「项目」、副标题「项目只做协作与进度汇总，不做个人排名」。
5. 列表页五态齐全：加载中 `el-skeleton`；错误 `el-result` + 重试按钮；空 `el-empty`「暂无项目」；筛选后空 `el-empty`「没有符合条件的项目」；有数据 `el-table`。
6. 状态快捷标签 5 个（全部/进行中/已暂停/已完成/已取消），带数量，数量由已加载的全部项目前端统计；点击标签只前端过滤，不重新请求。
7. 关键词搜索框存在，回车或清空触发重新请求，`keyword` 传给 `listProjects`。
8. 表格列完整：编号（等宽字体）、名称（router-link 到 `/projects/:id`）、状态（彩色圆点 + 中文）、PM、成员数、任务（`task_accepted/task_total`）、进度（`el-progress`，stroke-width 6，显示百分比）、周期（`plan_start ~ plan_end`，无则「—」）、难度、优先级。
9. 行点击跳 `/projects/:id`。
10. 状态圆点颜色只用 CSS 变量：active 用 `var(--state-success)`，paused 用 `var(--state-warn)`，completed 用 `var(--accent)`，cancelled 用 `var(--state-danger)`。
11. `apps/web/src/views/projects/ProjectDetailView.vue` 存在，只显示「项目详情」和「建设中」。
12. `apps/web/src/router/modules/rdw.ts` 中「工作」分组 children 里「团队计划」之后新增 `/projects`（name `projects`，meta.title「项目」，meta.roles `["project.view"]`）和 `/projects/:id`（name `project-detail`，meta.title「项目详情」，meta.roles `["project.view"]`，meta.showLink `false`）。
13. `apps/web/src/views/projects/ProjectListView.spec.ts` 存在，第 7 节列出的 7 个用例全部通过。
14. 没有修改第 8 节列出的任何不准动的文件。
15. 没有使用 `any`、`@ts-ignore`、`v-html`。
16. 没有直接调用 `fetch`/`axios`，所有 HTTP 只经 `api/projects.ts` 的 `get`。
17. 页面颜色、间距只用 CSS 变量，不写硬编码色值。

## 参考资料（原文）
### docs/specs/PRJ-02A.md
~~~
# PRJ-02A 项目模块骨架、访问权限判定与只读接口（列表、详情）开发规格

## 1 目标与范围

本任务只做三件事：

1. 新建后端模块 `apps/api/src/modules/projects`，搭好模块骨架。
2. 实现项目访问权限判定：谁能看到项目、谁能管理项目、谁能看积分。
3. 提供两个只读接口：`GET /projects`（列表）、`GET /projects/:id`（详情）。

**不在本任务内**：项目的创建、修改、删除、成员管理接口，以及项目状态流转接口，都是后续任务。

**权限口径（不得改）**：
- 控制器级 `@RequirePerm('project.view')`；没有 `project.view` 权限的人（如销售）访问任何项目接口都返回 403。
- 有效权限来自 `PermissionService.getCurrentUserContext(userId)` 的 `permissions`，包含 `'*'` 视为拥有全部权限。
- 全局管理 = 拥有 `project.edit` 权限（BOSS、经理）。全局管理者能看到所有未删除项目。
- 本项目管理 `can_manage` = 全局管理 或 `project.pm_id = 当前用户`。
- 其他人可见条件（满足任一即可）：
  - 自己是 PM；
  - 自己在 `project_member` 中（member 或 observer）；
  - 数据范围（`context.scopes` 中取最大值，`self < group < team < related < all`，`all` = 看全部）为 `group` 或 `team` 时，PM 或任一成员属于自己 group/team 用户集合。
- 不可见或已软删（`deleted_at` 非空）→ 404「项目不存在」。
- `show_points` = `can_manage` 或当前用户是 PM 或 `member_role='member'` 的成员；observer 和只按数据范围看到的人为 `false`。

## 2 要改/新建的文件清单

| 文件 | 操作 | 说明 |
|---|---|---|
| `apps/api/src/modules/projects/projects.module.ts` | 新建 | 模块定义，导入 `DbModule`，注册 Controller、Service、Repository、Clock |
| `apps/api/src/modules/projects/projects.controller.ts` | 新建 | 两个 GET 接口，控制器级 `@RequirePerm('project.view')` |
| `apps/api/src/modules/projects/projects.service.ts` | 新建 | 业务逻辑：权限判定、列表查询、详情组装 |
| `apps/api/src/modules/projects/projects.repository.ts` | 新建 | 数据库查询，含可见性 SQL、进度聚合 SQL |
| `apps/api/src/modules/projects/projects.dto.ts` | 新建 | Zod 校验 schema：列表查询参数、路径参数 |
| `apps/api/src/modules/projects/project-access.ts` | 新建 | 纯函数 `resolveProjectAccess`，供 service 和后续任务复用 |
| `apps/api/src/app.module.ts` | 修改 | 只加 `import { ProjectsModule }` 和 `imports` 数组里加一项 `ProjectsModule` |
| `docs/api/paths/projects.yaml` | 新建 | 两个路径的 OpenAPI 契约 |
| `apps/api/test/projects-read.spec.ts` | 新建 | 集成测试 |

**明确不准动的文件**：
- `apps/api/migrations/` 下所有文件（迁移 0021 已存在，本任务不新建迁移）
- `packages/shared/src/errors.ts`
- `apps/api/src/modules/rbac/permission.service.ts`
- `apps/api/src/modules/tasks/crud/tasks-crud.repository.ts`
- `apps/api/src/common/guards/auth.guard.ts`
- `apps/api/src/common/decorators/require-perm.decorator.ts`
- `apps/api/src/common/pipes/zod-validation.pipe.ts`
- `apps/api/src/db/db.service.ts`、`apps/api/src/db/types.ts`
- `apps/api/test/helpers/` 下所有文件

## 3 现有代码原文摘录

### 3.1 项目表结构（迁移 0021，任务大纲原文）

出处：任务大纲「表结构（迁移 0021，原文要点）」

```
project(
  id bigint identity pk,
  code varchar(32) unique not null,
  name text not null,
  description text not null default '',
  difficulty text not null default 'M' check in ('S','M','L','XL'),
  priority text not null default 'P2' check in ('P0','P1','P2','P3'),
  status text not null default 'active' check in ('active','paused','completed','cancelled'),
  pm_id bigint not null -> app_user,
  deliverables jsonb not null default '[]'（元素 {"text": string, "done": boolean}）,
  paused_at timestamptz null,
  created_by bigint not null -> app_user,
  created_at, updated_at, deleted_at timestamptz null
)

project_member(
  project_id -> project,
  user_id -> app_user,
  member_role text not null default 'member' check in ('member','observer'),
  joined_at,
  pk(project_id, user_id)
)

project_status_log(
  id, project_id, from_status, to_status, reason, actor_id, created_at
)
```

### 3.2 task 表结构（迁移 0005，原文）

出处：`apps/api/migrations/0005_plan_task.sql`

```sql
create table task (
  id bigint generated always as identity primary key,
  task_no varchar(32) not null unique,
  title text not null,
  owner_id bigint not null references app_user(id) on delete restrict,
  project_id bigint,
  category text not null check (category in ('A', 'B', 'C', 'D', 'W4')),
  work_type_code text not null,
  work_type_snapshot jsonb not null,
  fixed_points numeric(8,2) not null check (fixed_points >= 0),
  priority text not null check (priority in ('P0', 'P1', 'P2', 'P3')),
  status text not null check (status in ('draft', 'todo', 'active', 'blocked', 'pending', 'accepted', 'rejected', 'cancelled', 'closed')),
  start_date date not null,
  due_date date not null,
  plan_days numeric(8,2) not null check (plan_days >= 0 and plan_days = round(plan_days * 2) / 2),
  progress integer not null default 0 check (progress between 0 and 100),
  dod_snapshot jsonb not null,
  is_cross_month boolean not null default false,
  is_sampled boolean not null default false,
  source_type text,
  source_id bigint,
  created_by bigint not null references app_user(id) on delete restrict,
  period_id bigint not null references period(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
```

### 3.3 app_user 表结构（迁移 0002，原文）

出处：`apps/api/migrations/0002_identity.sql`

```sql
create table app_user (
  id bigint generated always as identity primary key,
  username text not null unique,
  display_name text not null,
  email text,
  phone text,
  password_hash text not null,
  status text not null default 'active' check (status in ('active', 'disabled')),
  primary_role_id bigint references role(id) on delete restrict,
  kpi_role_id bigint references kpi_role(id) on delete restrict,
  org_unit_id bigint references org_unit(id) on delete restrict,
  wecom_userid text,
  token_version integer not null default 0,
  failed_login_count integer not null default 0,
  locked_until timestamptz,
  must_change_password boolean not null default false,
  assess_adjust jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
```

### 3.4 org_unit 表结构（迁移 0002，原文）

出处：`apps/api/migrations/0002_identity.sql`

```sql
create table org_unit (
  id bigint generated always as identity primary key,
  type text not null check (type in ('team', 'group')),
  name text not null,
  parent_id bigint references org_unit(id) on delete restrict,
  leader_user_id bigint,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
```

### 3.5 DIRECT_GROUP_USER_IDS_SQL / TEAM_USER_IDS_SQL（原文，照抄到本模块 repository）

出处：`apps/api/src/modules/tasks/crud/tasks-crud.repository.ts`

```sql
const DIRECT_GROUP_USER_IDS_SQL = `
  WITH me AS (
    SELECT COALESCE(org_unit_id, -1) AS org_unit_id
      FROM app_user
     WHERE id = $1
  ),
  direct_units AS (
    SELECT org_unit_id AS id
      FROM me
    UNION
    SELECT child.id
      FROM org_unit child
      JOIN me ON child.parent_id = me.org_unit_id
  )
  SELECT DISTINCT u.id
    FROM app_user u
    JOIN direct_units du ON u.org_unit_id = du.id
`;

const TEAM_USER_IDS_SQL = `
  WITH RECURSIVE unit_tree AS (
    SELECT me.org_unit_id AS id
      FROM app_user me
     WHERE me.id = $1
       AND me.org_unit_id IS NOT NULL
    UNION ALL
    SELECT child.id
      FROM org_unit child
      JOIN unit_tree parent ON child.parent_id = parent.id
  )
  SELECT DISTINCT u.id
    FROM app_user u
    JOIN unit_tree t ON u.org_unit_id = t.id
`;
```

### 3.6 PermissionService.getCurrentUserContext 签名（原文）

出处：`apps/api/src/modules/rbac/permission.service.ts`

```typescript
async getCurrentUserContext(
  userId: number,
): Promise<{ userId: number; permissions: string[]; scopes: string[] }> {
  const effective = await this.getEffectivePermissions(userId);
  return {
    userId,
    permissions: effective.permissions,
    scopes: effective.scopes,
  };
}
```

### 3.7 DbService 签名（原文）

出处：`apps/api/src/db/db.service.ts`

```typescript
@Injectable()
export class DbService implements OnModuleDestroy {
  async query<T extends import('pg').QueryResultRow = import('pg').QueryResultRow>(
    text: string,
    params?: readonly unknown[],
  ): Promise<import('pg').QueryResult<T>>;

  async tx<T>(fn: (q: Queryable) => Promise<T>): Promise<T>;
}
```

### 3.8 Queryable 接口（原文）

出处：`apps/api/src/db/types.ts`

```typescript
export interface Queryable {
  query<T extends QueryResultRow = QueryResultRow>(
    text: string,
    params?: readonly unknown[],
  ): Promise<QueryResult<T>>;
}
```

### 3.9 AppError（原文）

出处：`apps/api/src/common/errors/app-error.ts`

```typescript
export class AppError extends Error {
  readonly code: ErrorCode;
  readonly details?: unknown;
  readonly httpStatus?: number;

  constructor(
    code: ErrorCode,
    message?: string,
    details?: unknown,
    httpStatus?: number,
  ) {
    super(message ?? ERROR_MESSAGES_ZH[code]);
    this.name = 'AppError';
    this.code = code;
    this.details = details;
    this.httpStatus = httpStatus;
  }
}
```

### 3.10 错误码与 HTTP 状态（原文，只允许用这些）

出处：`packages/shared/src/errors.ts`

本任务会用到的错误码：

| 错误码 | HTTP 状态 | 中文文案 |
|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 |
| `NOT_FOUND` | 404 | 资源不存在 |

### 3.11 控制器写法参考（原文）

出处：`apps/api/src/modules/work-types/work-types.controller.ts`

```typescript
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import type { FastifyRequest } from 'fastify';

import { RequirePerm } from '../../common/decorators/require-perm.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
// ...

type AuthedRequest = FastifyRequest & { user: { id: number } };

@Controller('work-types')
@RequirePerm('config.admin')
export class WorkTypesController {
  constructor(private readonly workTypesService: WorkTypesService) {}

  @Get()
  async list(
    @Query(new ZodValidationPipe(WorkTypeListQuerySchema))
    query: WorkTypeListQuery,
  ) {
    return this.workTypesService.list(query);
  }

  @Get(':id')
  async get(
    @Param('id', new ZodValidationPipe(WorkTypeIdParamSchema)) id: number,
  ) {
    return this.workTypesService.getById(id);
  }
}
```

### 3.12 DTO 写法参考（原文）

出处：`apps/api/src/modules/work-types/work-types.dto.ts`

```typescript
import { z } from 'zod';

export const WorkTypeIdParamSchema = z.coerce.number().int().positive();

export const WorkTypeListQuerySchema = z.object({
  category: z.string().max(50).optional(),
  isActive: optionalBooleanQuerySchema,
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});
export type WorkTypeListQuery = z.infer<typeof WorkTypeListQuerySchema>;
```

### 3.13 模块定义写法参考（原文）

出处：`apps/api/src/modules/work-types/work-types.module.ts`

```typescript
import { Module } from '@nestjs/common';

import { Clock, clock } from '../../common/clock';
import { DbModule } from '../../db/db.module';
import { AuditModule } from '../audit/audit.module';
import { WorkTypesController } from './work-types.controller';
import { WorkTypesRepository } from './work-types.repository';
import { WorkTypesService } from './work-types.service';

@Module({
  imports: [DbModule, AuditModule],
  controllers: [WorkTypesController],
  providers: [
    WorkTypesService,
    WorkTypesRepository,
    { provide: Clock, useValue: clock },
  ],
})
export class WorkTypesModule {}
```

### 3.14 app.module.ts 现有 import 列表（原文）

出处：`apps/api/src/app.module.ts`

```typescript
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
```

### 3.15 测试写法参考（原文）

出处：`apps/api/test/support-handler-only.spec.ts`

```typescript
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';

import { createTestApp, type TestApp } from './helpers/test-app';
import { createTestDatabase, type TestDatabase } from './helpers/test-db';

interface IdRow {
  id: number;
}

let db!: TestDatabase;
let app!: TestApp;
let fastify!: FastifyInstance;

function cookie(userId: number, username: string): string {
  const token = fastify.jwt.sign({ sub: userId, username, tv: 0 });
  return `rdw_session=${token}`;
}

async function inject(
  method: 'GET' | 'POST',
  url: string,
  userId: number,
  username: string,
  payload?: unknown,
) {
  return fastify.inject({
    method,
    url,
    headers: {
      cookie: cookie(userId, username),
      ...(method !== 'GET' ? { 'x-requested-with': 'rdw' } : {}),
      ...(payload !== undefined ? { 'content-type': 'application/json' } : {}),
    },
    ...(payload !== undefined ? { payload: JSON.stringify(payload) } : {}),
  });
}

async function seedRole(code: string, scope: string): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO role (code, name, description, data_scope, is_default, is_immutable, is_active)
     VALUES ($1, $1, '', $2, true, false, true)
     RETURNING id`,
    [code, scope],
  );
  return result.rows[0]!.id;
}

async function grant(roleId: number, code: string): Promise<void> {
  await db.pool.query(
    `INSERT INTO role_permission (role_id, permission_id)
     SELECT $1, id FROM permission WHERE code = $2
     ON CONFLICT DO NOTHING`,
    [roleId, code],
  );
}

async function insertUser(username: string, roleId: number): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO app_user
       (username, display_name, password_hash, status, primary_role_id, token_version)
     VALUES ($1, $1, 'hash', 'active', $2, 0)
     RETURNING id`,
    [username, roleId],
  );
  const id = result.rows[0]!.id;
  await db.pool.query(
    `INSERT INTO user_role (user_id, role_id, is_primary) VALUES ($1, $2, true)`,
    [id, roleId],
  );
  return id;
}
```

## 4 接口定义

### 4.1 GET /projects

- **路径**：`/api/projects`（Nest 全局前缀 `/api`，控制器写 `@Controller('projects')`）
- **方法**：GET
- **权限装饰器**：控制器级 `@RequirePerm('project.view')`
- **查询参数**：

| 参数 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `status` | string | 否 | 精确匹配项目状态，取值 `active` / `paused` / `completed` / `cancelled` |
| `keyword` | string | 否 | 模糊匹配 `name` 或 `code`，LIKE 转义并参数化 |

- **响应 200**：

```json
{
  "items": [
    {
      "id": 1,
      "code": "PRJ-001",
      "name": "研发工作台",
      "description": "研发工作台项目",
      "difficulty": "M",
      "priority": "P2",
      "status": "active",
      "pm_id": 10,
      "pm_name": "张三",
      "member_count": 5,
      "task_total": 10,
      "task_accepted": 3,
      "progress": 71,
      "plan_start": "2025-01-01",
      "plan_end": "2025-03-31",
      "can_manage": true
    }
  ]
}
```

- **排序**：`created_at DESC`。
- **错误**：

| 错误码 | HTTP 状态 | 中文文案 | 触发条件 |
|---|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 | `status` 不在枚举内 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 | 当前用户无 `project.view` 权限（如销售） |

### 4.2 GET /projects/:id

- **路径**：`/api/projects/:id`
- **方法**：GET
- **权限装饰器**：控制器级 `@RequirePerm('project.view')`
- **路径参数**：`id`，正整数，Zod `z.coerce.number().int().positive()`
- **响应 200**：

```json
{
  "id": 1,
  "code": "PRJ-001",
  "name": "研发工作台",
  "description": "研发工作台项目",
  "difficulty": "M",
  "priority": "P2",
  "status": "active",
  "pm_id": 10,
  "pm_name": "张三",
  "member_count": 5,
  "task_total": 10,
  "task_accepted": 3,
  "progress": 71,
  "plan_start": "2025-01-01",
  "plan_end": "2025-03-31",
  "can_manage": true,
  "deliverables": [
    { "text": "需求文档", "done": true },
    { "text": "接口文档", "done": false }
  ],
  "paused_at": null,
  "created_at": "2025-01-01T00:00:00.000Z",
  "show_points": true,
  "members": [
    {
      "user_id": 10,
      "display_name": "张三",
      "member_role": "member",
      "is_pm": true,
      "open_task_count": 2
    },
    {
      "user_id": 11,
      "display_name": "李四",
      "member_role": "observer",
      "is_pm": false,
      "open_task_count": 0
    }
  ]
}
```

- **错误**：

| 错误码 | HTTP 状态 | 中文文案 | 触发条件 |
|---|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 | `id` 不是正整数 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 | 当前用户无 `project.view` 权限（如销售） |
| `NOT_FOUND` | 404 | 项目不存在 | 项目不存在、已软删、或当前用户不可见 |

## 5 权限矩阵

| 角色 | 权限配置 | 数据范围 | 列表行为 | 详情行为 | can_manage | show_points |
|---|---|---|---|---|---|---|
| 销售 | 无 project 权限 | related | 403，不发请求 | 403，不发请求 | — | — |
| 工程师 eA（PM） | project.view | self | 看到自己 PM 的项目 | 可见 | true | true |
| 工程师 eB（member） | project.view | self | 看到自己是成员的项目 | 可见 | false | true |
| 工程师 eB（observer） | project.view | self | 看到自己是 observer 的项目 | 可见 | false | false |
| 工程师 eC（非成员） | project.view | self | 看不到非成员项目 | 404 | — | — |
| 组长 | project.view | group | 看到组内 PM/成员的项目 | 可见 | false | false |
| 经理 | project.view + project.edit | team | 看到全部未删除项目 | 可见 | true | true |
| BOSS | `*` | all | 看到全部未删除项目 | 可见 | true | true |

**说明**：
- 控制器级 `@RequirePerm('project.view')` 由 AuthGuard 统一拦截，无权限直接 403，不会进入 service。
- `can_manage` 在 service 层计算：全局管理（有 `project.edit` 或 `'*'`）或 `pm_id = 当前用户`。
- `show_points` 在 service 层计算：`can_manage` 或当前用户是 PM 或 `member_role='member'` 的成员。
- 数据范围可见性在 repository 层 SQL 中实现。

## 6 业务规则与边界情况

### 6.1 数据范围取值

`context.scopes` 是数组，取其中最大值。排序：`self < group < team < related < all`。

算例：
- `scopes = ['self']` → 最大 `self`
- `scopes = ['self', 'group']` → 最大 `group`
- `scopes = ['team', 'related']` → 最大 `related`
- `scopes = ['all']` → 最大 `all`

### 6.2 可见性判定

`resolveProjectAccess(input)` 纯函数，输入：

```typescript
interface ProjectAccessInput {
  userId: number;
  permissions: string[];
  scopes: string[];
  project: {
    pm_id: number;
    deleted_at: Date | null;
    member_user_ids: number[];
    member_roles: Record<number, 'member' | 'observer'>;
    pm_group_user_ids?: number[];
    pm_team_user_ids?: number[];
    member_group_user_ids?: number[];
    member_team_user_ids?: number[];
  };
}
```

输出：

```typescript
interface ProjectAccessResult {
  visible: boolean;
  can_manage: boolean;
  show_points: boolean;
}
```

判定逻辑（按顺序）：

1. `deleted_at !== null` → `{ visible: false, can_manage: false, show_points: false }`
2. `hasPermission(permissions, 'project.edit')` 或 `permissions.includes('*')` → 全局管理：
   - `visible = true`
   - `can_manage = true`
   - `show_points = true`
3. `project.pm_id === userId` → PM：
   - `visible = true`
   - `can_manage = true`
   - `show_points = true`
4. `member_user_ids.includes(userId)`：
   - `visible = true`
   - `can_manage = false`
   - `show_points = member_roles[userId] === 'member'`
5. 数据范围判定（`maxScope`）：
   - `maxScope === 'all'` → `visible = true`，`can_manage = false`，`show_points = false`
   - `maxScope === 'group'`：PM 或任一成员在 `pm_group_user_ids` 或 `member_group_user_ids` 中 → `visible = true`，`can_manage = false`，`show_points = false`
   - `maxScope === 'team'`：PM 或任一成员在 `pm_team_user_ids` 或 `member_team_user_ids` 中 → `visible = true`，`can_manage = false`，`show_points = false`
   - 其他 → `visible = false`
6. 都不满足 → `{ visible: false, can_manage: false, show_points: false }`

`hasPermission(permissions, code)`：`permissions.includes('*') || permissions.includes(code)`。

### 6.3 进度计算（R-PRJ-05）

只看 `status <> 'cancelled'` 的任务。

有效进度：
- `accepted` / `closed` → 100
- `rejected` → 0
- 其他状态 → `progress` 字段值

```
progress = round(Σ(有效进度 × fixed_points) / Σ(fixed_points))
```

- 无任务或 Σ(fixed_points) = 0 → `progress = 0`
- `task_total` = 未取消任务数
- `task_accepted` = `accepted` + `closed` 任务数
- `plan_start` = `min(start_date)`，格式 `'YYYY-MM-DD'`，无任务为 `null`
- `plan_end` = `max(due_date)`，格式 `'YYYY-MM-DD'`，无任务为 `null`

**算例 1**：
- 20 分 accepted（有效进度 100）
- 10 分 active 进度 50（有效进度 50）
- 5 分 cancelled（排除）

```
Σ(有效进度 × fixed_points) = 100×20 + 50×10 = 2000 + 500 = 2500
Σ(fixed_points) = 20 + 10 = 30
progress = round(2500 / 30) = round(83.33) = 83
task_total = 2
task_accepted = 1
```

**算例 2**（算例 1 基础上再加 5 分 rejected）：
- 20 分 accepted（100）
- 10 分 active 进度 50（50）
- 5 分 cancelled（排除）
- 5 分 rejected（0）

```
Σ(有效进度 × fixed_points) = 2000 + 500 + 0 = 2500
Σ(fixed_points) = 20 + 10 + 5 = 35
progress = round(2500 / 35) = round(71.43) = 71
task_total = 3
task_accepted = 1
```

### 6.4 keyword 模糊匹配

- 匹配 `name` 或 `code`，`LIKE '%keyword%'`。
- LIKE 转义：`%`、`_`、`\` 需要转义为 `\%`、`\_`、`\\`。
- 参数化查询，不拼接 SQL。
- 空字符串或未传 → 不加筛选条件。

### 6.5 status 筛选

- 精确匹配 `project.status`。
- 取值：`active` / `paused` / `completed` / `cancelled`。
- 非法值 → Zod 校验失败 → 400 `VALIDATION_FAILED`。

### 6.6 软删

- `deleted_at` 非空的项目对所有用户不可见，包括全局管理者。
- 列表查询 SQL 必须带 `deleted_at IS NULL`。
- 详情查询对软删项目返回 404「项目不存在」。

### 6.7 成员列表（详情接口）

- `members` 包含：PM + 所有 `project_member` 记录。
- PM 一定出现在 members 中，`is_pm = true`，`member_role` 取 `project_member.member_role`（PM 可能不在 project_member 表中，此时 `member_role` 取 `'member'`）。
- `open_task_count` = 该成员在本项目 `status NOT IN ('cancelled','accepted','closed')` 的任务数。
- 成员按 `user_id` 升序排列。

### 6.8 空列表

- 当前用户看不到任何项目时，`items` 为空数组 `[]`，HTTP 200。

## 7 必须新增的测试用例清单

测试文件：`apps/api/test/projects-read.spec.ts`

`describe('projects read')`，照 `support-handler-only.spec.ts` 建库建角色登录；项目、成员、任务直接 SQL 插入。

角色与用户：
- `boss`：权限 `'*'`，数据范围 `all`
- `manager`：权限 `project.view`、`project.create`、`project.edit`、`project.delete`，数据范围 `team`
- `group_leader`：权限 `project.view`，数据范围 `group`，组内含 eA、eB
- `engineer eA`：权限 `project.view`，数据范围 `self`
- `engineer eB`：权限 `project.view`，数据范围 `self`
- `engineer eC`：权限 `project.view`，数据范围 `self`
- `sales`：无 project 权限

前置数据（beforeAll 中 SQL 插入）：
- 项目 P1：pm = eA，成员 eB（member）、eC（observer）
- 项目 P2：pm = 其他用户（不属于组长组），无成员
- 项目 P3：pm = eA，已软删（`deleted_at` 非空）
- 任务：P1 下插入任务用于进度算例

用例：

| # | describe/it 名称 | 前置数据 | 断言 |
|---|---|---|---|
| 1 | `sales 访问项目列表返回 403` | sales 登录 | `res.statusCode === 403`，`res.json().code === 'PERM_FORBIDDEN'` |
| 2 | `sales 访问项目详情返回 403` | sales 登录，P1 存在 | `res.statusCode === 403`，`res.json().code === 'PERM_FORBIDDEN'` |
| 3 | `eC 非成员列表不含 P1` | eC 登录，P1 存在 | `res.statusCode === 200`，`items` 中无 P1 的 id |
| 4 | `eC 非成员访问 P1 详情返回 404` | eC 登录，P1 存在 | `res.statusCode === 404`，`res.json().code === 'NOT_FOUND'` |
| 5 | `eA 为 PM 时 can_manage=true` | eA 登录，P1 存在 | `res.statusCode === 200`，详情 `can_manage === true`，`show_points === true` |
| 6 | `eB 普通成员 can_manage=false、show_points=true` | eB 登录，P1 存在 | `res.statusCode === 200`，详情 `can_manage === false`，`show_points === true` |
| 7 | `eC observer show_points=false` | eC 登录，P1 存在（eC 是 observer） | `res.statusCode === 200`，详情 `show_points === false` |
| 8 | `组长看得到 eA 的项目且 can_manage=false、show_points=false` | group_leader 登录，P1 存在 | `res.statusCode === 200`，列表含 P1，详情 `can_manage === false`，`show_points === false` |
| 9 | `manager 看全部项目` | manager 登录，P1、P2 存在 | `res.statusCode === 200`，列表含 P1 和 P2 |
| 10 | `boss 看全部项目` | boss 登录，P1、P2 存在 | `res.statusCode === 200`，列表含 P1 和 P2 |
| 11 | `软删项目所有人 404` | eA 登录，P3 已软删 | `res.statusCode === 404`，`res.json().code === 'NOT_FOUND'` |
| 12 | `进度算例 1：20 分 accepted + 10 分 active 50% + 5 分 cancelled` | P1 下插入对应任务 | 详情 `progress === 83`，`task_total === 2`，`task_accepted === 1` |
| 13 | `进度算例 2：再加 5 分 rejected` | P1 下插入对应任务 | 详情 `progress === 71`，`task_total === 3`，`task_accepted === 1` |
| 14 | `keyword 筛选 name` | P1、P2 存在 | `GET /projects?keyword=PRJ-001` 只返回 P1 |
| 15 | `keyword 筛选 code` | P1、P2 存在 | `GET /projects?keyword=研发` 只返回匹配 name 的项目 |
| 16 | `status 筛选` | P1 active、P2 paused | `GET /projects?status=active` 只返回 P1 |
| 17 | `非法 status 返回 400` | 任意登录用户 | `GET /projects?status=invalid` → 400 `VALIDATION_FAILED` |
| 18 | `非法 id 返回 400` | 任意登录用户 | `GET /projects/abc` → 400 `VALIDATION_FAILED` |

## 8 明确不准动的地方

1. **迁移文件**：`apps/api/migrations/` 下所有文件，包括迁移 0021。本任务不新建、不修改迁移。
2. **`packages/shared/src/errors.ts`**：不新增、不修改错误码。
3. **`apps/api/src/modules/rbac/permission.service.ts`**：不修改。
4. **`apps/api/src/modules/tasks/crud/tasks-crud.repository.ts`**：不修改，只照抄其中两个 SQL 常量到本模块 repository。
5. **`apps/api/src/common/guards/auth.guard.ts`**：不修改。
6. **`apps/api/src/common/decorators/require-perm.decorator.ts`**：不修改。
7. **`apps/api/src/common/pipes/zod-validation.pipe.ts`**：不修改。
8. **`apps/api/src/db/db.service.ts`**、**`apps/api/src/db/types.ts`**：不修改。
9. **`apps/api/test/helpers/`** 下所有文件：不修改。
10. **`apps/api/src/app.module.ts`**：只加 `import { ProjectsModule }` 和 `imports` 数组里加一项 `ProjectsModule`，其他不动。
11. **已有测试文件**：不得删除、不得修改已有用例。

## 9 DoD（验收标准）

1. `apps/api/src/modules/projects/` 下 6 个文件全部存在：`projects.module.ts`、`projects.controller.ts`、`projects.service.ts`、`projects.repository.ts`、`projects.dto.ts`、`project-access.ts`。
2. `apps/api/src/app.module.ts` 中 `imports` 数组包含 `ProjectsModule`，且 import 语句存在。
3. `projects.controller.ts` 控制器级有 `@RequirePerm('project.view')`，两个 GET 路由存在：`GET /projects`、`GET /projects/:id`。
4. `project-access.ts` 导出纯函数 `resolveProjectAccess(input): ProjectAccessResult`，不依赖 Nest 注入。
5. `projects.service.ts` 提供 `getAccess(userId, projectId): Promise<ProjectAccessResult>` 方法，供后续任务复用。
6. `projects.repository.ts` 中照抄了 `DIRECT_GROUP_USER_IDS_SQL` 和 `TEAM_USER_IDS_SQL` 两个 SQL 常量（原文照抄，不改 SQL 内容）。
7. 列表接口返回 `{ items: ProjectSummary[] }`，字段完整：`id, code, name, description, difficulty, priority, status, pm_id, pm_name, member_count, task_total, task_accepted, progress, plan_start, plan_end, can_manage`。
8. 详情接口返回 ProjectSummary + `deliverables, paused_at, created_at, show_points, members`，members 元素字段完整：`user_id, display_name, member_role, is_pm, open_task_count`。
9. 进度计算符合 R-PRJ-05 规则，两个算例测试通过（83 和 71）。
10. 软删项目对所有用户返回 404「项目不存在」。
11. 无 `project.view` 权限的用户（销售）访问列表和详情都返回 403 `PERM_FORBIDDEN`。
12. `docs/api/paths/projects.yaml` 存在，包含 `GET /projects` 和 `GET /projects/{id}` 两个路径的完整契约。
13. `apps/api/test/projects-read.spec.ts` 存在，第 7 节列出的 18 个用例全部通过。
14. 错误码只用了 `VALIDATION_FAILED`、`PERM_FORBIDDEN`、`NOT_FOUND` 三个，没有发明新错误码。
15. 没有修改第 8 节列出的任何不准动的文件。
## 10 总管审核修正（优先级高于上文）
1. 测试数据冲突修正：上文用例 3/4 用 eC 当「非成员」，但前置数据里 eC 是 P1 的 observer。改为：新增工程师 eD（project.view，self，不在组长的组里，也不是任何项目成员），用例 3/4 用 eD；eC 保持 observer（用例 7）。eC 也不在组长的组里。
2. 用例 14/15 名称：「keyword 按 code 筛选」用 keyword=PRJ-001 只返回 P1；「keyword 按 name 筛选」用 P1 名称中的一段只返回 P1。P1/P2 的 code、name 请在测试里显式给值（P1: code 'PRJ-001'，name '研发工作台'；P2: code 'PRJ-002'，name '网关项目'）。
3. 用例 12/13 用两个不同的项目（P1 放算例 1 的任务，另建 P4 放算例 2 的 4 个任务），避免用例顺序相互影响。
4. resolveProjectAccess 的输入可以简化：由 service 先在 SQL 里算出 in_scope:boolean（PM 或任一成员是否在当前用户 group/team 用户集合中），纯函数输入为 {userId, permissions, scopes, pm_id, deleted, member_role: 'member'|'observer'|null, in_scope}。两种写法都接受，但判定顺序必须和 6.2 一致。
5. 列表接口的可见性过滤必须在 SQL 里完成（全局管理者不过滤；否则 pm_id=$me OR 是成员 OR in_scope），不得先全查再在内存里过滤后分页。
6. NOT_FOUND 的 message 传「项目不存在」。
7. 测试数据插入注意：同一个 $n 参数不要同时用在不同类型的位置（例如既比较 text 又比较 bigint），PostgreSQL 会报「inconsistent types deduced for parameter」导致整组用例在 beforeAll 失败、全部跳过。需要时显式写 $1::bigint / $1::text，或拆成两个参数。上一次尝试就是这样整组跳过的。
8. openapi 检查只看 projects 路由；check-openapi-routes 报的 AI 模块 3 个路由缺失是既有问题，不要改。
9. 列表项也要带 `show_points: boolean`（与详情同一口径，见 6.2），契约 projects.yaml 列表项 required 与 properties 同步加上；上文第 9 节第 7 条的字段清单以此为准补齐。
10. keyword 模糊筛选：参数化 + `ILIKE $n ESCAPE '\'`，在 TS 里把输入中的 `\`、`%`、`_` 各前缀一个 `\`（先处理反斜杠）即为合格写法，不算注入风险，审核时不要据此打回。

~~~

### docs/specs/PRJ-02C.md
~~~
# PRJ-02C 项目成员管理、下拉选项与项目任务列表接口 开发规格

## 1 目标与范围

本任务在 PRJ-02A 已建好的 `apps/api/src/modules/projects` 模块上**追加** 5 个接口：

1. `GET /projects/member-options`：返回可加入项目的用户下拉选项。
2. `GET /projects/options`：返回当前用户可挂任务的项目下拉选项。
3. `POST /projects/:id/members`：给项目添加成员。
4. `DELETE /projects/:id/members/:userId`：移除项目成员。
5. `GET /projects/:id/tasks`：返回项目任务列表。

**不在本任务内**：项目的创建、修改、删除、状态流转接口；前端页面。

**权限口径（不得改）**：
- 控制器级 `@RequirePerm('project.view')` 保持不变。
- 写操作（加成员、删成员）复用 `service.getAccess(userId, projectId)`：先 `visible` 否则 404「项目不存在」，再要求 `can_manage` 否则 403 `PERM_FORBIDDEN`。
- 读操作（任务列表）复用 `getAccess`：`visible` 即可，不要求 `can_manage`。
- 错误码只用 `errors.ts` 已有的：`VALIDATION_FAILED` 400、`PERM_FORBIDDEN` 403、`NOT_FOUND` 404、`CONFLICT_DUPLICATE` 409、`RULE_TASK_STATE_INVALID` 422。

**路由顺序（重要）**：`GET /projects/member-options` 和 `GET /projects/options` 必须声明在 `GET /projects/:id` 之前，否则 Nest 会把 `member-options`、`options` 当成 `:id` 匹配。如果 `:id` 参数校验为数字（`z.coerce.number().int().positive()`），非数字不会匹配到它们，但为了稳妥仍要求声明顺序在前。

## 2 要改/新建的文件清单

| 文件 | 操作 | 说明 |
|---|---|---|
| `apps/api/src/modules/projects/projects.controller.ts` | 修改 | 追加 5 个路由；`member-options`、`options` 声明在 `:id` 之前 |
| `apps/api/src/modules/projects/projects.service.ts` | 修改 | 追加 5 个方法：`listMemberOptions`、`listProjectOptions`、`addMember`、`removeMember`、`listProjectTasks` |
| `apps/api/src/modules/projects/projects.repository.ts` | 修改 | 追加 5 个查询方法：`listActiveUsersWithProjectView`、`listProjectOptions`、`insertMember`、`deleteMember`、`listProjectTasks` |
| `apps/api/src/modules/projects/projects.dto.ts` | 修改 | 追加 `AddProjectMemberBodySchema`、`ProjectMemberPathParamsSchema` |
| `docs/api/paths/projects.yaml` | 修改 | 追加 5 个路径的 OpenAPI 契约 |
| `apps/api/test/projects-members.spec.ts` | 新建 | 集成测试，`describe('projects members')` |

**明确不准动的文件**：
- `apps/api/migrations/` 下所有文件
- `packages/shared/src/errors.ts`
- `apps/api/src/modules/rbac/permission.service.ts`
- `apps/api/src/modules/tasks/crud/tasks-crud.repository.ts`
- `apps/api/src/common/guards/auth.guard.ts`
- `apps/api/src/common/decorators/require-perm.decorator.ts`
- `apps/api/src/common/pipes/zod-validation.pipe.ts`
- `apps/api/src/db/db.service.ts`、`apps/api/src/db/types.ts`
- `apps/api/test/helpers/` 下所有文件
- `apps/api/test/projects-read.spec.ts`（已有测试，不得修改）
- `apps/api/src/modules/projects/project-access.ts`（02A 已建，本任务不修改）
- `apps/api/src/modules/projects/projects.module.ts`（02A 已建，本任务不修改）

## 3 现有代码原文摘录

### 3.1 项目表结构（迁移 0021，原文）

出处：`apps/api/migrations/0021_project.sql`

```sql
create table project (
  id bigint generated always as identity primary key,
  code varchar(32) not null unique,
  name text not null check (char_length(btrim(name)) between 1 and 100),
  description text not null default '',
  difficulty text not null default 'M' check (difficulty in ('S','M','L','XL')),
  priority text not null default 'P2' check (priority in ('P0','P1','P2','P3')),
  status text not null default 'active' check (status in ('active','paused','completed','cancelled')),
  pm_id bigint not null references app_user(id) on delete restrict,
  deliverables jsonb not null default '[]'::jsonb check (jsonb_typeof(deliverables) = 'array'),
  paused_at timestamptz,
  created_by bigint not null references app_user(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table project_member (
  project_id bigint not null references project(id) on delete restrict,
  user_id bigint not null references app_user(id) on delete restrict,
  member_role text not null default 'member' check (member_role in ('member','observer')),
  joined_at timestamptz not null default now(),
  primary key (project_id, user_id)
);
```

### 3.2 task 表结构（迁移 0005，原文）

出处：`apps/api/migrations/0005_plan_task.sql`

```sql
create table task (
  id bigint generated always as identity primary key,
  task_no varchar(32) not null unique,
  title text not null,
  owner_id bigint not null references app_user(id) on delete restrict,
  project_id bigint,
  category text not null check (category in ('A', 'B', 'C', 'D', 'W4')),
  work_type_code text not null,
  work_type_snapshot jsonb not null,
  fixed_points numeric(8,2) not null check (fixed_points >= 0),
  priority text not null check (priority in ('P0', 'P1', 'P2', 'P3')),
  status text not null check (status in ('draft', 'todo', 'active', 'blocked', 'pending', 'accepted', 'rejected', 'cancelled', 'closed')),
  start_date date not null,
  due_date date not null,
  plan_days numeric(8,2) not null check (plan_days >= 0 and plan_days = round(plan_days * 2) / 2),
  progress integer not null default 0 check (progress between 0 and 100),
  dod_snapshot jsonb not null,
  is_cross_month boolean not null default false,
  is_sampled boolean not null default false,
  source_type text,
  source_id bigint,
  created_by bigint not null references app_user(id) on delete restrict,
  period_id bigint not null references period(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
```

### 3.3 app_user 表结构（迁移 0002，原文）

出处：`apps/api/migrations/0002_identity.sql`

```sql
create table app_user (
  id bigint generated always as identity primary key,
  username text not null unique,
  display_name text not null,
  email text,
  phone text,
  password_hash text not null,
  status text not null default 'active' check (status in ('active', 'disabled')),
  primary_role_id bigint references role(id) on delete restrict,
  kpi_role_id bigint references kpi_role(id) on delete restrict,
  org_unit_id bigint references org_unit(id) on delete restrict,
  wecom_userid text,
  token_version integer not null default 0,
  failed_login_count integer not null default 0,
  locked_until timestamptz,
  must_change_password boolean not null default false,
  assess_adjust jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
```

### 3.4 PermissionService.getCurrentUserContext 签名（原文）

出处：`apps/api/src/modules/rbac/permission.service.ts`

```typescript
async getCurrentUserContext(
  userId: number,
): Promise<{ userId: number; permissions: string[]; scopes: string[] }> {
  const effective = await this.getEffectivePermissions(userId);
  return {
    userId,
    permissions: effective.permissions,
    scopes: effective.scopes,
  };
}
```

### 3.5 AuditService.write 签名与 AuditEntry 字段（原文）

出处：`apps/api/src/modules/audit/audit.service.ts`

```typescript
export interface AuditEntry {
  actorId?: number | null;
  action: string;
  targetType: string;
  targetId?: string | null;
  before?: unknown;
  after?: unknown;
  reason?: string | null;
  result?: string | null;
  requestId?: string | null;
}

async write(entry: AuditEntry, q?: Queryable): Promise<void>;
```

### 3.6 Clock（原文）

出处：`apps/api/src/common/clock/clock.ts`

```typescript
export class Clock {
  private readonly nowFn: () => Date;

  constructor(now?: () => Date) {
    this.nowFn = now ?? (() => new Date());
  }

  now(): Date {
    return this.nowFn();
  }
}

export const clock = new Clock();
```

### 3.7 AppError（原文）

出处：`apps/api/src/common/errors/app-error.ts`

```typescript
export class AppError extends Error {
  readonly code: ErrorCode;
  readonly details?: unknown;
  readonly httpStatus?: number;

  constructor(
    code: ErrorCode,
    message?: string,
    details?: unknown,
    httpStatus?: number,
  ) {
    super(message ?? ERROR_MESSAGES_ZH[code]);
    this.name = 'AppError';
    this.code = code;
    this.details = details;
    this.httpStatus = httpStatus;
  }
}
```

### 3.8 错误码与 HTTP 状态（原文，只允许用这些）

出处：`packages/shared/src/errors.ts`

| 错误码 | HTTP 状态 | 中文文案 |
|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 |
| `NOT_FOUND` | 404 | 资源不存在 |
| `CONFLICT_DUPLICATE` | 409 | 数据重复 |
| `RULE_TASK_STATE_INVALID` | 422 | 任务当前状态不允许该操作 |

### 3.9 控制器写法参考（原文）

出处：`apps/api/src/modules/work-types/work-types.controller.ts`

```typescript
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import type { FastifyRequest } from 'fastify';

import { RequirePerm } from '../../common/decorators/require-perm.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
// ...

type AuthedRequest = FastifyRequest & { user: { id: number } };

@Controller('work-types')
@RequirePerm('config.admin')
export class WorkTypesController {
  constructor(private readonly workTypesService: WorkTypesService) {}

  @Get()
  async list(
    @Query(new ZodValidationPipe(WorkTypeListQuerySchema))
    query: WorkTypeListQuery,
  ) {
    return this.workTypesService.list(query);
  }

  @Get(':id')
  async get(
    @Param('id', new ZodValidationPipe(WorkTypeIdParamSchema)) id: number,
  ) {
    return this.workTypesService.getById(id);
  }
}
```

### 3.10 DTO 写法参考（原文）

出处：`apps/api/src/modules/work-types/work-types.dto.ts`

```typescript
import { z } from 'zod';

export const WorkTypeIdParamSchema = z.coerce.number().int().positive();

export const WorkTypeListQuerySchema = z.object({
  category: z.string().max(50).optional(),
  isActive: optionalBooleanQuerySchema,
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});
export type WorkTypeListQuery = z.infer<typeof WorkTypeListQuerySchema>;
```

### 3.11 测试写法参考（原文）

出处：`apps/api/test/support-handler-only.spec.ts`

```typescript
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';

import { createTestApp, type TestApp } from './helpers/test-app';
import { createTestDatabase, type TestDatabase } from './helpers/test-db';

interface IdRow {
  id: number;
}

let db!: TestDatabase;
let app!: TestApp;
let fastify!: FastifyInstance;

function cookie(userId: number, username: string): string {
  const token = fastify.jwt.sign({ sub: userId, username, tv: 0 });
  return `rdw_session=${token}`;
}

async function inject(
  method: 'GET' | 'POST',
  url: string,
  userId: number,
  username: string,
  payload?: unknown,
) {
  return fastify.inject({
    method,
    url,
    headers: {
      cookie: cookie(userId, username),
      ...(method !== 'GET' ? { 'x-requested-with': 'rdw' } : {}),
      ...(payload !== undefined ? { 'content-type': 'application/json' } : {}),
    },
    ...(payload !== undefined ? { payload: JSON.stringify(payload) } : {}),
  });
}

async function seedRole(code: string, scope: string): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO role (code, name, description, data_scope, is_default, is_immutable, is_active)
     VALUES ($1, $1, '', $2, true, false, true)
     RETURNING id`,
    [code, scope],
  );
  return result.rows[0]!.id;
}

async function grant(roleId: number, code: string): Promise<void> {
  await db.pool.query(
    `INSERT INTO role_permission (role_id, permission_id)
     SELECT $1, id FROM permission WHERE code = $2
     ON CONFLICT DO NOTHING`,
    [roleId, code],
  );
}

async function insertUser(username: string, roleId: number): Promise<number> {
  const result = await db.pool.query<IdRow>(
    `INSERT INTO app_user
       (username, display_name, password_hash, status, primary_role_id, token_version)
     VALUES ($1, $1, 'hash', 'active', $2, 0)
     RETURNING id`,
    [username, roleId],
  );
  const id = result.rows[0]!.id;
  await db.pool.query(
    `INSERT INTO user_role (user_id, role_id, is_primary) VALUES ($1, $2, true)`,
    [id, roleId],
  );
  return id;
}
```

### 3.12 02A 已建 service 的 getAccess 方法（口径，写手以仓库实际文件为准）

出处：`apps/api/src/modules/projects/projects.service.ts`（02A 已建）

```typescript
async getAccess(
  userId: number,
  projectId: number,
): Promise<ProjectAccessResult> {
  // 内部实现：查项目 + 成员 + 数据范围，调用 resolveProjectAccess
  // 不可见时抛 NOT_FOUND「项目不存在」
}
```

`ProjectAccessResult` 结构（02A 已建，`project-access.ts`）：

```typescript
interface ProjectAccessResult {
  visible: boolean;
  can_manage: boolean;
  show_points: boolean;
}
```

## 4 接口定义

### 4.1 GET /projects/member-options

- **路径**：`/api/projects/member-options`（控制器写 `@Get('member-options')`，声明在 `@Get(':id')` 之前）
- **方法**：GET
- **权限装饰器**：控制器级 `@RequirePerm('project.view')`
- **查询参数**：无
- **响应 200**：

```json
{
  "items": [
    { "id": 10, "display_name": "张三" },
    { "id": 11, "display_name": "李四" }
  ]
}
```

- **排序**：`display_name` 升序。
- **业务规则**：
  - 只返回 `app_user.status = 'active'` 的用户。
  - 逐个调用 `PermissionService.getCurrentUserContext(userId)`，保留 `permissions` 含 `project.view` 或 `'*'` 的用户。
  - 用户量 <100，逐个过滤可接受。
- **错误**：

| 错误码 | HTTP 状态 | 中文文案 | 触发条件 |
|---|---|---|---|
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 | 当前用户无 `project.view` 权限（如销售） |

### 4.2 GET /projects/options

- **路径**：`/api/projects/options`（控制器写 `@Get('options')`，声明在 `@Get(':id')` 之前）
- **方法**：GET
- **权限装饰器**：控制器级 `@RequirePerm('project.view')`
- **查询参数**：无
- **响应 200**：

```json
{
  "items": [
    { "id": 1, "code": "PRJ-001", "name": "研发工作台" },
    { "id": 2, "code": "PRJ-002", "name": "网关项目" }
  ]
}
```

- **排序**：`code` 升序。
- **业务规则**：当前用户可以挂任务的项目 = 同时满足：
  1. `deleted_at IS NULL`
  2. `status = 'active'`
  3. 满足以下任一：
     - 全局管理：当前用户有效权限含 `project.edit` 或 `'*'`
     - `project.pm_id = 当前用户`
     - 当前用户在 `project_member` 中且 `member_role = 'member'`（observer 不算）
- **错误**：

| 错误码 | HTTP 状态 | 中文文案 | 触发条件 |
|---|---|---|---|
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 | 当前用户无 `project.view` 权限（如销售） |

### 4.3 POST /projects/:id/members

- **路径**：`/api/projects/:id/members`
- **方法**：POST
- **权限装饰器**：控制器级 `@RequirePerm('project.view')`；service 内先 `getAccess` 再要求 `can_manage`
- **路径参数**：`id`，正整数，Zod `z.coerce.number().int().positive()`
- **请求体**：

```json
{
  "user_id": 11,
  "member_role": "member"
}
```

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `user_id` | number | 是 | 正整数 |
| `member_role` | string | 否 | `'member'` 或 `'observer'`，默认 `'member'` |

- **响应 201**：

```json
{
  "project_id": 1,
  "user_id": 11,
  "display_name": "李四",
  "member_role": "member",
  "joined_at": "2025-01-01T00:00:00.000Z"
}
```

- **业务规则（按顺序检查）**：
  1. `getAccess(userId, projectId)`：不可见 → 404 `NOT_FOUND`「项目不存在」；可见但 `can_manage=false` → 403 `PERM_FORBIDDEN`。
  2. 项目 `status` 为 `completed` 或 `cancelled` → 422 `RULE_TASK_STATE_INVALID`「项目已结束，不能修改」。
  3. 目标用户不存在、`status <> 'active'`、或有效权限不含 `project.view`/`'*'` → 400 `VALIDATION_FAILED`「成员只能是研发角色，销售不能加入项目」。
  4. 目标用户已是该项目成员（`project_member` 存在记录）→ 409 `CONFLICT_DUPLICATE`「已经是项目成员」。
  5. 全部通过 → 插入 `project_member`，`joined_at = Clock.now()`，返回 201 详情。
- **审计**：`AuditService.write({ actorId: 当前用户, action: 'project.member_add', targetType: 'project_member', targetId: String(projectId), after: { project_id, user_id, member_role } })`。
- **错误**：

| 错误码 | HTTP 状态 | 中文文案 | 触发条件 |
|---|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 | `user_id` 不是正整数、`member_role` 不在枚举内 |
| `VALIDATION_FAILED` | 400 | 成员只能是研发角色，销售不能加入项目 | 目标用户不存在、非 active、或无 project.view |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 | 当前用户可见但 `can_manage=false` |
| `NOT_FOUND` | 404 | 项目不存在 | 项目不存在、已软删、或当前用户不可见 |
| `CONFLICT_DUPLICATE` | 409 | 已经是项目成员 | 目标用户已是该项目成员 |
| `RULE_TASK_STATE_INVALID` | 422 | 项目已结束，不能修改 | 项目 status 为 completed 或 cancelled |

### 4.4 DELETE /projects/:id/members/:userId

- **路径**：`/api/projects/:id/members/:userId`
- **方法**：DELETE
- **权限装饰器**：控制器级 `@RequirePerm('project.view')`；service 内先 `getAccess` 再要求 `can_manage`
- **路径参数**：`id` 和 `userId`，均为正整数，Zod `z.coerce.number().int().positive()`
- **响应 204**：无响应体。
- **业务规则（按顺序检查）**：
  1. `getAccess(userId, projectId)`：不可见 → 404 `NOT_FOUND`「项目不存在」；可见但 `can_manage=false` → 403 `PERM_FORBIDDEN`。
  2. 目标成员是该项目 PM（`project.pm_id = :userId`）→ 422 `RULE_TASK_STATE_INVALID`「请先转交 PM」。
  3. 目标成员不在 `project_member` 中 → 404 `NOT_FOUND`「成员不存在」。
  4. 目标成员在本项目有 `status NOT IN ('cancelled','accepted','closed')` 的任务 → 422 `RULE_TASK_STATE_INVALID`「该成员还有未完成的项目任务」。
  5. 全部通过 → 删除 `project_member` 记录，返回 204。
- **审计**：`AuditService.write({ actorId: 当前用户, action: 'project.member_remove', targetType: 'project_member', targetId: String(projectId), before: { project_id, user_id: 被删成员 } })`。
- **错误**：

| 错误码 | HTTP 状态 | 中文文案 | 触发条件 |
|---|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 | `id` 或 `userId` 不是正整数 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 | 当前用户可见但 `can_manage=false` |
| `NOT_FOUND` | 404 | 项目不存在 | 项目不存在、已软删、或当前用户不可见 |
| `NOT_FOUND` | 404 | 成员不存在 | 目标成员不在该项目成员表中 |
| `RULE_TASK_STATE_INVALID` | 422 | 请先转交 PM | 目标成员是该项目 PM |
| `RULE_TASK_STATE_INVALID` | 422 | 该成员还有未完成的项目任务 | 目标成员在本项目有未完成任务 |

### 4.5 GET /projects/:id/tasks

- **路径**：`/api/projects/:id/tasks`
- **方法**：GET
- **权限装饰器**：控制器级 `@RequirePerm('project.view')`；service 内 `getAccess` 要求 `visible` 即可
- **路径参数**：`id`，正整数，Zod `z.coerce.number().int().positive()`
- **响应 200**：

```json
{
  "items": [
    {
      "id": 100,
      "task_no": "T-001",
      "title": "实现登录接口",
      "category": "A",
      "owner_id": 10,
      "owner_name": "张三",
      "status": "active",
      "progress": 50,
      "start_date": "2025-01-01",
      "due_date": "2025-01-15",
      "plan_days": 10.5,
      "fixed_points": 20,
      "predecessor_task_id": null,
      "predecessor_lag_days": 0
    }
  ]
}
```

- **排序**：`start_date ASC, id ASC`。
- **业务规则**：
  - 返回该项目下所有任务，**包含已取消任务**（前端自己筛）。
  - `owner_name` 来自 `app_user.display_name`（JOIN）。
  - 日期字段 `start_date`、`due_date` 格式化为 `'YYYY-MM-DD'`。
  - 数值字段 `plan_days`、`fixed_points` 输出为 number（PG 的 numeric 默认返回 string，需要 `Number()` 转换）。
  - `show_points = false` 时 `fixed_points` 输出 `null`。
  - `predecessor_task_id` 可能为 null，`predecessor_lag_days` 为整数。
- **错误**：

| 错误码 | HTTP 状态 | 中文文案 | 触发条件 |
|---|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 | `id` 不是正整数 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 | 当前用户无 `project.view` 权限（如销售） |
| `NOT_FOUND` | 404 | 项目不存在 | 项目不存在、已软删、或当前用户不可见 |

## 5 权限矩阵

| 角色 | 权限配置 | 数据范围 | member-options | options | 加成员 | 删成员 | 任务列表 |
|---|---|---|---|---|---|---|---|
| 销售 | 无 project 权限 | related | 403，不发请求 | 403，不发请求 | 403，不发请求 | 403，不发请求 | 403，不发请求 |
| 工程师 eA（P1 PM） | project.view | self | 200 | 含 P1（pm_id=我） | 201（can_manage=true） | 204（can_manage=true） | 200，show_points=true |
| 工程师 eB（P1 member） | project.view | self | 200 | 含 P1（member_role=member） | 403（can_manage=false） | 403（can_manage=false） | 200，show_points=true |
| 工程师 eB（P1 observer） | project.view | self | 200 | 不含 P1（observer 不算） | 403 | 403 | 200，show_points=false |
| 工程师 eC（非成员） | project.view | self | 200 | 不含 P1 | 404（不可见） | 404（不可见） | 404（不可见） |
| 工程师 eD（非成员） | project.view | self | 200 | 不含 P1 | 404（不可见） | 404（不可见） | 404（不可见） |
| 组长 | project.view | group | 200 | 含组内 PM/成员的项目（active） | 403（can_manage=false） | 403 | 200，show_points=false |
| 经理 | project.view + project.edit | team | 200 | 含全部 active 项目 | 201（全局管理） | 204（全局管理） | 200，show_points=true |
| BOSS | `*` | all | 200 | 含全部 active 项目 | 201（全局管理） | 204（全局管理） | 200，show_points=true |

**说明**：
- 控制器级 `@RequirePerm('project.view')` 由 AuthGuard 统一拦截，无权限直接 403，不会进入 service。
- `can_manage` 复用 02A 的 `getAccess`：全局管理（`project.edit` 或 `'*'`）或 `pm_id = 当前用户`。
- `show_points` 复用 02A 的 `getAccess`：`can_manage` 或 PM 或 `member_role='member'` 的成员。
- 本项目 PM（产品经理）角色：如果 PM 有 `project.view` 权限且是某项目 PM，则 `can_manage=true`，行为同 eA。

## 6 业务规则与边界情况

### 6.1 member-options 过滤规则

- 先查 `app_user` 中 `status = 'active'` 的所有用户。
- 逐个调用 `PermissionService.getCurrentUserContext(userId)`，检查 `permissions` 是否含 `project.view` 或 `'*'`。
- 保留满足条件的用户，按 `display_name` 升序排序。
- 用户量 <100，逐个过滤可接受。

**算例**：
- 用户 A（active，permissions=['project.view']）→ 保留
- 用户 B（active，permissions=['support.view']）→ 排除
- 用户 C（disabled，permissions=['project.view']）→ 排除（status 不是 active）
- 用户 D（active，permissions=['*']）→ 保留

### 6.2 options 过滤规则

当前用户可挂任务的项目 = 同时满足：
1. `deleted_at IS NULL`
2. `status = 'active'`
3. 满足任一：
   - 当前用户有效权限含 `project.edit` 或 `'*'`
   - `project.pm_id = 当前用户`
   - 当前用户在 `project_member` 中且 `member_role = 'member'`

**算例**：
- eA 是 P1 的 PM，P1 active → eA 的 options 含 P1
- eB 是 P1 的 observer，P1 active → eB 的 options 不含 P1
- eB 是 P2 的 member，P2 active → eB 的 options 含 P2
- P3 paused → 任何人的 options 都不含 P3
- P4 已软删 → 任何人的 options 都不含 P4
- manager（有 project.edit）→ options 含全部 active 未软删项目

### 6.3 加成员校验顺序

按以下顺序检查，命中即返回错误：

1. `getAccess` 不可见 → 404「项目不存在」
2. `getAccess` 可见但 `can_manage=false` → 403 `PERM_FORBIDDEN`
3. 项目 `status` 为 `completed` 或 `cancelled` → 422「项目已结束，不能修改」
4. 目标用户不存在、非 active、或无 project.view → 400「成员只能是研发角色，销售不能加入项目」
5. 目标用户已是成员 → 409「已经是项目成员」
6. 全部通过 → 插入，201

**算例**：
- eA（P1 PM）加 eB（active，有 project.view，非成员）→ 201
- eA（P1 PM）加 eB（已是成员）→ 409
- eA（P1 PM）加 sales（无 project.view）→ 400
- eB（P1 member）加 eC → 403（can_manage=false）
- eD（非成员）加 eC → 404（不可见）
- eA 给 completed 项目加成员 → 422

### 6.4 删成员校验顺序

按以下顺序检查，命中即返回错误：

1. `getAccess` 不可见 → 404「项目不存在」
2. `getAccess` 可见但 `can_manage=false` → 403 `PERM_FORBIDDEN`
3. 目标成员是 PM → 422「请先转交 PM」
4. 目标成员不在 `project_member` → 404「成员不存在」
5. 目标成员在本项目有 `status NOT IN ('cancelled','accepted','closed')` 的任务 → 422「该成员还有未完成的项目任务」
6. 全部通过 → 删除，204

**算例**：
- eA（P1 PM）删 eA（PM 自己）→ 422「请先转交 PM」
- eA（P1 PM）删 eB（member，有 active 任务）→ 422「该成员还有未完成的项目任务」
- eA（P1 PM）删 eB（member，只有 accepted 任务）→ 204
- eA（P1 PM）删 eD（非成员）→ 404「成员不存在」
- eB（P1 member）删 eC → 403（can_manage=false）
- eD（非成员）删 eB → 404（不可见）

### 6.5 任务列表字段转换

- `start_date`、`due_date`：PG `date` 类型返回 `Date` 对象或字符串，统一格式化为 `'YYYY-MM-DD'`。
- `plan_days`、`fixed_points`：PG `numeric` 类型默认返回 string，用 `Number()` 转换为 number。
- `fixed_points`：`show_points=false` 时输出 `null`。
- `predecessor_task_id`：可能为 null，原样输出。
- `predecessor_lag_days`：整数，原样输出。

**算例**：
- 任务 A：`start_date='2025-01-01'`，`due_date='2025-01-15'`，`plan_days='10.50'`，`fixed_points='20.00'` → 输出 `start_date='2025-01-01'`，`due_date='2025-01-15'`，`plan_days=10.5`，`fixed_points=20`
- 任务 B：`fixed_points='15.00'`，`show_points=false` → 输出 `fixed_points=null`

### 6.6 SQL 参数类型注意

- 同一个 `$n` 参数不要用在不同类型的位置（例如既比较 text 又比较 bigint），PostgreSQL 会报「inconsistent types deduced for parameter」。
- 需要时显式写 `$1::bigint` / `$1::text`，或拆成两个参数。

### 6.7 空列表

- `member-options`：无符合条件的用户时 `items` 为空数组 `[]`，HTTP 200。
- `options`：当前用户无可用项目时 `items` 为空数组 `[]`，HTTP 200。
- `tasks`：项目无任务时 `items` 为空数组 `[]`，HTTP 200。

## 7 必须新增的测试用例清单

测试文件：`apps/api/test/projects-members.spec.ts`

`describe('projects members')`，照 `support-handler-only.spec.ts` 建库建角色登录；项目、成员、任务直接 SQL 插入。

角色与用户（同 02A）：
- `boss`：权限 `'*'`，数据范围 `all`
- `manager`：权限 `project.view`、`project.create`、`project.edit`、`project.delete`，数据范围 `team`
- `group_leader`：权限 `project.view`，数据范围 `group`，组内含 eA、eB
- `engineer eA`：权限 `project.view`，数据范围 `self`
- `engineer eB`：权限 `project.view`，数据范围 `self`
- `engineer eC`：权限 `project.view`，数据范围 `self`
- `engineer eD`：权限 `project.view`，数据范围 `self`，不在组长的组里，不是任何项目成员
- `sales`：无 project 权限

前置数据（beforeAll 中 SQL 插入）：
- 项目 P1：pm = eA，成员 eB（member）、eC（observer），status='active'
- 项目 P2：pm = 其他用户，status='active'
- 项目 P3：pm = eA，status='paused'
- 项目 P4：pm = eA，status='completed'
- 任务：P1 下插入任务用于任务列表和删成员校验

用例：

| # | describe/it 名称 | 前置数据 | 断言 |
|---|---|---|---|
| 1 | `member-options 不含 sales、含 eA` | eA 登录 | `res.statusCode === 200`，`items` 中无 sales 的 id，有 eA 的 id |
| 2 | `options：eA 是 P1 的 PM 时含 P1` | eA 登录，P1 存在 | `res.statusCode === 200`，`items` 中含 P1 的 id |
| 3 | `options：eB 为 observer 时不含 P1` | eB 登录，P1 存在（eB 是 observer） | `res.statusCode === 200`，`items` 中无 P1 的 id |
| 4 | `options：paused 项目不含` | eA 登录，P3 paused | `res.statusCode === 200`，`items` 中无 P3 的 id |
| 5 | `options：manager 含全部 active` | manager 登录，P1、P2 active | `res.statusCode === 200`，`items` 中含 P1 和 P2 的 id |
| 6 | `PM eA 加 eB → 201` | eA 登录，P1 存在，eB 非成员 | `res.statusCode === 201`，返回 `user_id === eB` |
| 7 | `重复加 → 409` | eA 登录，P1 存在，eB 已是成员 | `res.statusCode === 409`，`code === 'CONFLICT_DUPLICATE'` |
| 8 | `加 sales → 400` | eA 登录，P1 存在，sales 无 project.view | `res.statusCode === 400`，`code === 'VALIDATION_FAILED'` |
| 9 | `eB（普通成员）加人 → 403` | eB 登录，P1 存在，eB 是 member | `res.statusCode === 403`，`code === 'PERM_FORBIDDEN'` |
| 10 | `eD（非成员）加人 → 404` | eD 登录，P1 存在，eD 非成员 | `res.statusCode === 404`，`code === 'NOT_FOUND'` |
| 11 | `删除 PM → 422` | eA 登录，P1 存在，删 eA（PM） | `res.statusCode === 422`，`code === 'RULE_TASK_STATE_INVALID'` |
| 12 | `删除有 active 任务的成员 → 422` | eA 登录，P1 存在，eB 有 active 任务 | `res.statusCode === 422`，`code === 'RULE_TASK_STATE_INVALID'` |
| 13 | `删除只有 accepted 任务的成员 → 204` | eA 登录，P1 存在，eB 只有 accepted 任务 | `res.statusCode === 204` |
| 14 | `删除非成员 → 404` | eA 登录，P1 存在，删 eD（非成员） | `res.statusCode === 404`，`code === 'NOT_FOUND'` |
| 15 | `tasks：成员看到 fixed_points 数字` | eB 登录（member），P1 有任务 | `res.statusCode === 200`，`items[0].fixed_points` 是 number 类型 |
| 16 | `tasks：组长（只读）看到 null` | group_leader 登录，P1 有任务 | `res.statusCode === 200`，`items[0].fixed_points === null` |
| 17 | `tasks：eD → 404` | eD 登录，P1 存在，eD 非成员 | `res.statusCode === 404`，`code === 'NOT_FOUND'` |
| 18 | `tasks：sales → 403` | sales 登录，P1 存在 | `res.statusCode === 403`，`code === 'PERM_FORBIDDEN'` |
| 19 | `completed 项目加成员 → 422` | eA 登录，P4 completed | `res.statusCode === 422`，`code === 'RULE_TASK_STATE_INVALID'` |

**测试数据插入注意**：
- 同一个 `$n` 参数不要同时用在不同类型的位置（例如既比较 text 又比较 bigint），PostgreSQL 会报「inconsistent types deduced for parameter」导致整组用例在 beforeAll 失败、全部跳过。需要时显式写 `$1::bigint` / `$1::text`，或拆成两个参数。
- 用例 12 和 13 用不同的成员或不同的项目，避免用例顺序相互影响。例如：用例 12 用 eB 有 active 任务，用例 13 用 eC（observer）只有 accepted 任务。

## 8 明确不准动的地方

1. **迁移文件**：`apps/api/migrations/` 下所有文件，包括迁移 0021。本任务不新建、不修改迁移。
2. **`packages/shared/src/errors.ts`**：不新增、不修改错误码。
3. **`apps/api/src/modules/rbac/permission.service.ts`**：不修改。
4. **`apps/api/src/modules/tasks/crud/tasks-crud.repository.ts`**：不修改。
5. **`apps/api/src/common/guards/auth.guard.ts`**：不修改。
6. **`apps/api/src/common/decorators/require-perm.decorator.ts`**：不修改。
7. **`apps/api/src/common/pipes/zod-validation.pipe.ts`**：不修改。
8. **`apps/api/src/db/db.service.ts`**、**`apps/api/src/db/types.ts`**：不修改。
9. **`apps/api/test/helpers/`** 下所有文件：不修改。
10. **`apps/api/test/projects-read.spec.ts`**：不得删除、不得修改已有用例。
11. **`apps/api/src/modules/projects/project-access.ts`**：02A 已建，本任务不修改。
12. **`apps/api/src/modules/projects/projects.module.ts`**：02A 已建，本任务不修改。
13. **02A 已有接口行为**：`GET /projects`、`GET /projects/:id` 的行为不得改变。

## 9 DoD（验收标准）

1. `projects.controller.ts` 中 5 个新路由存在：`GET /projects/member-options`、`GET /projects/options`、`POST /projects/:id/members`、`DELETE /projects/:id/members/:userId`、`GET /projects/:id/tasks`。
2. `member-options` 和 `options` 路由声明在 `:id` 路由之前。
3. `projects.service.ts` 中 5 个新方法存在：`listMemberOptions`、`listProjectOptions`、`addMember`、`removeMember`、`listProjectTasks`。
4. `projects.repository.ts` 中 5 个新查询方法存在：`listActiveUsersWithProjectView`、`listProjectOptions`、`insertMember`、`deleteMember`、`listProjectTasks`。
5. `projects.dto.ts` 中新增 `AddProjectMemberBodySchema`（`user_id` 正整数必填，`member_role` 可选枚举默认 `'member'`）和 `ProjectMemberPathParamsSchema`（`id`、`userId` 正整数）。
6. 加成员接口：先 `getAccess` 不可见 404、可见但 `can_manage=false` 403；项目 completed/cancelled 422「项目已结束，不能修改」；目标用户无效 400「成员只能是研发角色，销售不能加入项目」；已是成员 409「已经是项目成员」；成功 201 返回详情。
7. 删成员接口：先 `getAccess` 不可见 404、可见但 `can_manage=false` 403；是 PM 422「请先转交 PM」；不是成员 404「成员不存在」；有未完成任务 422「该成员还有未完成的项目任务」；成功 204。
8. 任务列表接口：`getAccess` 可见即可；返回字段完整：`id, task_no, title, category, owner_id, owner_name, status, progress, start_date, due_date, plan_days, fixed_points, predecessor_task_id, predecessor_lag_days`；日期 `'YYYY-MM-DD'`；数值字段 number；`show_points=false` 时 `fixed_points=null`；包含已取消任务；按 `start_date, id` 排序。
9. 加成员和删成员都调用 `AuditService.write`，action 分别为 `'project.member_add'` 和 `'project.member_remove'`。
10. 错误码只用了 `VALIDATION_FAILED`、`PERM_FORBIDDEN`、`NOT_FOUND`、`CONFLICT_DUPLICATE`、`RULE_TASK_STATE_INVALID` 五个，没有发明新错误码。
11. `docs/api/paths/projects.yaml` 追加了 5 个路径的完整契约。
12. `apps/api/test/projects-members.spec.ts` 存在，第 7 节列出的 19 个用例全部通过。
13. 没有修改第 8 节列出的任何不准动的文件。
14. 02A 已有测试 `projects-read.spec.ts` 全部通过，行为未改变。
## 10 总管审核修正（优先级高于上文）
1. 前置数据中 eB 是 P1 的 member、eC 是 observer。用例 3 改为「options：eC 为 observer 时不含 P1」用 eC 登录。
2. 新增工程师 eE（project.view，self，不属于任何项目、不在组长的组里）。用例 6 改为「PM eA 加 eE → 201」，用例 7 改为再加 eE → 409。eD 保持非成员供用例 10、14、17 使用。
3. 用例 13 用 eC（observer，只有 accepted 任务）→ 204；用例 12 用 eB（有 active 任务）→ 422。
4. 用例 6 的返回是项目详情（members 中含 eE），不是单个成员对象。
5. 除 boss 的 '*' 外权限码不要往 permission 表插新行，只 grant；'*' 照 projects-read.spec.ts 的现有写法。

~~~

### apps/web/src/views/TeamPlanView.spec.ts
~~~
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import ElementPlus from 'element-plus';
import type { RoleCode } from '@rdw/shared';

vi.mock('../api/dashboard', () => ({ getTeamLoad: vi.fn() }));
vi.mock('../api/plans', () => ({
  getTeamPlans: vi.fn(),
  getPlanTasks: vi.fn(),
  lockPlan: vi.fn(),
  validatePlan: vi.fn(),
}));
vi.mock('@/utils/confirm', () => ({
  confirmAction: vi.fn().mockResolvedValue(true),
}));

import TeamPlanView from './TeamPlanView.vue';
import { getTeamLoad } from '../api/dashboard';
import {
  getPlanTasks,
  getTeamPlans,
  lockPlan,
  validatePlan,
  type TeamPlan,
} from '../api/plans';
import { useSessionStore } from '../stores/session';

const mockedLoads = vi.mocked(getTeamLoad);
const mockedPlans = vi.mocked(getTeamPlans);
const mockedTasks = vi.mocked(getPlanTasks);
const mockedValidate = vi.mocked(validatePlan);
const mockedLockPlan = vi.mocked(lockPlan);

const LOADS = [
  { userId: 1, userName: '张三', orgUnit: '一组', capacity: 19, plannedDays: 20, loadRate: 105.3, wipCount: 2, overdueCount: 0 },
  { userId: 2, userName: '李四', orgUnit: '一组', capacity: 19, plannedDays: 15, loadRate: 78.9, wipCount: 1, overdueCount: 0 },
  { userId: 3, userName: '王五', orgUnit: '二组', capacity: 19, plannedDays: 25, loadRate: 131.6, wipCount: 3, overdueCount: 1 },
];

const PLANS = [
  { id: 11, userId: 1, userName: '张三', month: '2026-12', status: 'locked' as const, plannedDays: 20, loadRatePercent: 105.3 },
];

const PLANS_WITH_TARGET: TeamPlan[] = [
  { id: 11, userId: 1, userName: '张三', month: '2026-12', status: 'locked' as const, plannedDays: 20, loadRatePercent: 105.3 },
  { id: 12, userId: 2, userName: '李四', month: '2026-12', status: 'confirmed' as const, plannedDays: 15, loadRatePercent: 78.9 },
  { id: 13, userId: 3, userName: '王五', month: '2026-12', status: 'confirmed' as const, plannedDays: 25, loadRatePercent: 90 },
];

const PLANS_ALL_BLOCKED: TeamPlan[] = [
  { id: 11, userId: 1, userName: '张三', month: '2026-12', status: 'locked' as const, plannedDays: 20, loadRatePercent: 105.3 },
  { id: 12, userId: 2, userName: '李四', month: '2026-12', status: 'confirmed' as const, plannedDays: 15, loadRatePercent: 78.9 },
  { id: 13, userId: 3, userName: '王五', month: '2026-12', status: 'confirmed' as const, plannedDays: 25, loadRatePercent: 90 },
];

function mountView(roles: RoleCode[], permissions: string[]) {
  const pinia = createPinia();
  setActivePinia(pinia);
  const store = useSessionStore();
  store.$patch({ roles, permissions });
  return mount(TeamPlanView, { global: { plugins: [pinia, ElementPlus] } });
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedLoads.mockResolvedValue(LOADS);
  mockedPlans.mockResolvedValue(PLANS);
  mockedTasks.mockResolvedValue([]);
  mockedValidate.mockResolvedValue({ hardBlocks: [], warnings: [], infos: [] });
  mockedLockPlan.mockResolvedValue(undefined);
});

describe('team scope view', () => {
  it('组长只显示本组成员，经理显示全部，locked 显示已锁定', async () => {
    const leader = mountView(['group_leader'], ['team_plan.view']);
    await flushPromises();
    expect(leader.findAll('.el-table__row')).toHaveLength(2);
    expect(leader.text()).not.toContain('王五');
    expect(leader.text()).toContain('已锁定');

    const manager = mountView(['manager'], ['team_plan.view', 'plan.lock']);
    await flushPromises();
    expect(manager.findAll('.el-table__row')).toHaveLength(3);
  });

  it('加载中显示 BaseLoading，错误显示 BaseError', async () => {
    mockedLoads.mockReturnValue(new Promise(() => undefined));
    const loading = mountView(['manager'], ['team_plan.view']);
    expect(loading.find('.el-skeleton').exists()).toBe(true);

    mockedLoads.mockRejectedValue(new Error('boom'));
    const failed = mountView(['manager'], ['team_plan.view']);
    await flushPromises();
    expect(failed.find('.el-result').exists()).toBe(true);
    expect(failed.text()).toContain('加载失败');
  });
});

describe('team plan lock target', () => {
  it('锁定目标取第一个已确认且无硬阻塞的计划，并列出阻塞原因', async () => {
    mockedPlans.mockResolvedValue(PLANS_WITH_TARGET);
    mockedValidate.mockImplementation(async (planId: number) => {
      if (planId === 12) {
        return {
          hardBlocks: [
            { code: 'RULE_PLAN_VALIDATION_FAILED', severity: 'block', message: 'A 类任务缺少 DoD' },
          ],
          warnings: [],
          infos: [],
        };
      }
      return { hardBlocks: [], warnings: [], infos: [] };
    });

    const wrapper = mountView(['manager'], ['team_plan.view', 'plan.lock']);
    await flushPromises();

    const button = wrapper.find('.el-button');
    expect(button.attributes('disabled')).toBeUndefined();
    expect(button.text()).toContain('王五');

    await button.trigger('click');
    await flushPromises();

    expect(mockedLockPlan).toHaveBeenCalledTimes(1);
    expect(mockedLockPlan).toHaveBeenCalledWith(13);
    expect(wrapper.text()).toContain('李四：A 类任务缺少 DoD');
  });

  it('全部未锁定计划都有硬阻塞时按钮禁用并显示原因', async () => {
    mockedPlans.mockResolvedValue(PLANS_ALL_BLOCKED);
    mockedValidate.mockResolvedValue({
      hardBlocks: [
        { code: 'RULE_PLAN_VALIDATION_FAILED', severity: 'block', message: '计划未确认' },
      ],
      warnings: [],
      infos: [],
    });

    const wrapper = mountView(['manager'], ['team_plan.view', 'plan.lock']);
    await flushPromises();

    const button = wrapper.find('.el-button');
    expect(button.attributes('disabled')).toBeDefined();
    expect(wrapper.text()).toContain('李四：计划未确认');
    expect(wrapper.text()).toContain('王五：计划未确认');
    expect(mockedLockPlan).not.toHaveBeenCalled();
  });
});

~~~

### apps/web/src/router/modules/rdw.spec.ts
~~~
import { describe, expect, it } from "vitest";
import rdw from "./rdw";

type RouteMetaLike = {
  title?: unknown;
  roles?: unknown;
  showLink?: unknown;
};

type RouteNode = {
  path: string;
  name?: string;
  meta?: RouteMetaLike;
  children?: RouteNode[];
};

const root = rdw as unknown as RouteNode;

function flatten(nodes: RouteNode[]): RouteNode[] {
  return nodes.flatMap(node => [
    node,
    ...(node.children ? flatten(node.children) : [])
  ]);
}

function leafRoutes(node: RouteNode): RouteNode[] {
  const nodes = flatten(node.children ?? []);
  return nodes.filter(item => !item.children || item.children.length === 0);
}

function visibleLeafRoutes(node: RouteNode): RouteNode[] {
  return leafRoutes(node).filter(item => item.meta?.showLink !== false);
}

describe("rdw 路由模块", () => {
  it("包含旧路由表中 AppShell 之下的全部页面", () => {
    const actual = leafRoutes(root)
      .filter(item => typeof item.name === "string")
      .map(item => ({ path: item.path, name: item.name as string }));

    const expected = [
      { path: "/dashboard", name: "dashboard" },
      { path: "/my-work", name: "my-work" },
      { path: "/team-plan", name: "team-plan" },
      { path: "/tasks/new", name: "task-new" },
      { path: "/tasks/:id", name: "task-detail" },
      { path: "/acceptance", name: "acceptance" },
      { path: "/settlement", name: "settlement" },
      { path: "/my-points", name: "my-points" },
      { path: "/notifications", name: "notifications" },
      { path: "/suggestions", name: "suggestions" },
      { path: "/support", name: "support" },
      { path: "/support/new", name: "support-new" },
      { path: "/support/:id", name: "support-detail" },
      { path: "/content-demand", name: "content-demand" },
      { path: "/profile", name: "profile" },
      { path: "/settings/users", name: "settings-users" },
      { path: "/settings/org-units", name: "settings-org-units" },
      { path: "/settings/roles", name: "settings-roles" },
      { path: "/settings/work-types", name: "settings-work-types" },
      { path: "/settings/params", name: "settings-params" },
      { path: "/settings/calendar", name: "settings-calendar" },
      { path: "/settings/init", name: "settings-init" },
      { path: "/settings/ai", name: "settings-ai" }
    ];

    for (const item of expected) {
      expect(actual).toContainEqual(item);
    }
  });

  it("每个页面的 meta.roles 与旧 permission 一致", () => {
    const routes = leafRoutes(root);
    const rolesByName = new Map<string, string[]>([
      ["dashboard", ["workbench.view"]],
      ["my-work", ["mywork.view"]],
      ["team-plan", ["team_plan.view"]],
      ["task-new", ["task.create"]],
      ["task-detail", ["mywork.view"]],
      ["acceptance", ["acceptance.review"]],
      ["settlement", ["settlement.view"]],
      ["my-points", ["points.view"]],
      ["notifications", ["notification.view"]],
      ["suggestions", ["suggestions.view"]],
      ["support", ["support.view"]],
      ["support-new", ["support.create"]],
      ["support-detail", ["support.view"]],
      ["content-demand", ["content.request.view"]],
      ["settings-users", ["user.manage"]],
      ["settings-org-units", ["user.manage"]],
      ["settings-roles", ["role.manage"]],
      ["settings-work-types", ["config.admin"]],
      ["settings-params", ["config.admin"]],
      ["settings-calendar", ["config.admin"]],
      ["settings-init", ["config.admin"]],
      ["settings-ai", ["settings.ai"]]
    ]);

    for (const route of routes) {
      if (!route.name) continue;

      if (route.name === "profile") {
        expect(route.meta?.roles).toBeUndefined();
        continue;
      }

      const roles = Array.isArray(route.meta?.roles)
        ? (route.meta.roles as string[])
        : [];
      expect(roles).toEqual(rolesByName.get(route.name));
    }
  });

  it("详情页和新建页 showLink 为 false", () => {
    const routes = leafRoutes(root);
    const byName = new Map(
      routes.filter(item => item.name).map(item => [item.name as string, item])
    );

    expect(byName.get("task-detail")?.meta?.showLink).toBe(false);
    expect(byName.get("support-new")?.meta?.showLink).toBe(false);
    expect(byName.get("support-detail")?.meta?.showLink).toBe(false);
  });

  it("菜单分组与旧 menu.ts 一致", () => {
    const children = root.children ?? [];
    const groupNodes = children.filter(item => Array.isArray(item.children));

    expect(
      groupNodes.map(item => String(item.meta?.title ?? ""))
    ).toEqual(["工作", "审批与结算", "协作", "设置"]);

    const groups = groupNodes.map(item => ({
      title: String(item.meta?.title ?? ""),
      visibleChildren: (item.children ?? [])
        .filter(child => child.meta?.showLink !== false)
        .map(child => String(child.meta?.title ?? ""))
    }));

    expect(groups).toContainEqual({
      title: "工作",
      visibleChildren: ["工作台", "我的计划与任务", "团队计划", "新建任务"]
    });
    expect(groups).toContainEqual({
      title: "审批与结算",
      visibleChildren: ["验收中心", "结算中心", "我的积分与结算"]
    });
    expect(groups).toContainEqual({
      title: "协作",
      visibleChildren: ["支持中心", "内容需求", "工作建议", "消息中心"]
    });
    expect(groups).toContainEqual({
      title: "设置",
      visibleChildren: [
        "用户管理",
        "角色与权限",
        "工作类型",
        "规则参数",
        "工作日历",
        "初始化",
        "AI 设置"
      ]
    });
  });

  it("菜单项不比旧 menu.ts 多", () => {
    expect(visibleLeafRoutes(root)).toHaveLength(18);
  });
});

~~~

### apps/web/src/stores/session.ts
~~~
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

~~~

### apps/web/src/views/settings/WorkTypesView.vue
~~~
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

type DropdownCommand = string;

function isWorkType(value: unknown): value is WorkType {
  if (typeof value !== 'object' || value === null) return false;
  const row = value as Record<string, unknown>;
  return (
    typeof row.id === 'number' &&
    typeof row.code === 'string' &&
    typeof row.name === 'string' &&
    typeof row.category === 'string' &&
    typeof row.fixedPoints === 'number' &&
    typeof row.defaultDays === 'number' &&
    typeof row.acceptMode === 'string' &&
    typeof row.isSystem === 'boolean' &&
    typeof row.isActive === 'boolean'
  );
}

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

function handleCommand(command: DropdownCommand, item: unknown): void {
  if (!isWorkType(item)) return;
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
                  @command="handleCommand($event, row)"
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

~~~

### docs/design/ep-migration.md
~~~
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

~~~

### apps/web/src/router/modules/rdw.ts
~~~
import type { RouteRecordRaw } from "vue-router";

const Layout = () => import("@/layout/index.vue");

const rdwRoutes: RouteRecordRaw = {
  path: "/",
  name: "Rdw",
  component: Layout,
  redirect: "/dashboard",
  meta: {
    icon: "ri/dashboard-line",
    title: "研发工作台",
    rank: 0
  },
  children: [
    {
      path: "/work",
      name: "Work",
      redirect: "/dashboard",
      meta: {
        icon: "ri/dashboard-line",
        title: "工作",
        rank: 1
      },
      children: [
        {
          path: "/dashboard",
          name: "dashboard",
          component: () => import("@/views/DashboardView.vue"),
          meta: {
            title: "工作台",
            roles: ["workbench.view"]
          }
        },
        {
          path: "/my-work",
          name: "my-work",
          component: () => import("@/views/MyWorkView.vue"),
          meta: {
            title: "我的计划与任务",
            roles: ["mywork.view"]
          }
        },
        {
          path: "/team-plan",
          name: "team-plan",
          component: () => import("@/views/TeamPlanView.vue"),
          meta: {
            title: "团队计划",
            roles: ["team_plan.view"]
          }
        },
        {
          path: "/tasks/new",
          name: "task-new",
          component: () => import("@/views/NewTaskView.vue"),
          meta: {
            title: "新建任务",
            roles: ["task.create"]
          }
        }
      ]
    },
    {
      path: "/approval",
      name: "Approval",
      redirect: "/acceptance",
      meta: {
        icon: "ri/check-double-line",
        title: "审批与结算",
        rank: 2
      },
      children: [
        {
          path: "/acceptance",
          name: "acceptance",
          component: () => import("@/views/AcceptanceView.vue"),
          meta: {
            title: "验收中心",
            roles: ["acceptance.review"]
          }
        },
        {
          path: "/settlement",
          name: "settlement",
          component: () => import("@/views/SettlementView.vue"),
          meta: {
            title: "结算中心",
            roles: ["settlement.view"]
          }
        },
        {
          path: "/my-points",
          name: "my-points",
          component: () => import("@/views/MyPointsView.vue"),
          meta: {
            title: "我的积分与结算",
            roles: ["points.view"]
          }
        }
      ]
    },
    {
      path: "/collaboration",
      name: "Collaboration",
      redirect: "/support",
      meta: {
        icon: "ri/team-line",
        title: "协作",
        rank: 3
      },
      children: [
        {
          path: "/support",
          name: "support",
          component: () => import("@/views/support/SupportListView.vue"),
          meta: {
            title: "支持中心",
            roles: ["support.view"]
          }
        },
        {
          path: "/content-demand",
          name: "content-demand",
          component: () => import("@/views/ContentDemandView.vue"),
          meta: {
            title: "内容需求",
            roles: ["content.request.view"]
          }
        },
        {
          path: "/suggestions",
          name: "suggestions",
          component: () => import("@/views/SuggestionsView.vue"),
          meta: {
            title: "工作建议",
            roles: ["suggestions.view"]
          }
        },
        {
          path: "/notifications",
          name: "notifications",
          component: () => import("@/views/NotificationsView.vue"),
          meta: {
            title: "消息中心",
            roles: ["notification.view"]
          }
        }
      ]
    },
    {
      path: "/settings",
      name: "Settings",
      redirect: "/settings/users",
      meta: {
        icon: "ri/settings-3-line",
        title: "设置",
        rank: 4
      },
      children: [
        {
          path: "/settings/users",
          name: "settings-users",
          component: () => import("@/views/settings/UsersView.vue"),
          meta: {
            title: "用户管理",
            roles: ["user.manage"]
          }
        },
        {
          path: "/settings/roles",
          name: "settings-roles",
          component: () => import("@/views/settings/RolesView.vue"),
          meta: {
            title: "角色与权限",
            roles: ["role.manage"]
          }
        },
        {
          path: "/settings/org-units",
          name: "settings-org-units",
          component: () => import("@/views/settings/OrgUnitsView.vue"),
          meta: {
            title: "组织管理",
            roles: ["user.manage"],
            showLink: false
          }
        },
        {
          path: "/settings/work-types",
          name: "settings-work-types",
          component: () => import("@/views/settings/WorkTypesView.vue"),
          meta: {
            title: "工作类型",
            roles: ["config.admin"]
          }
        },
        {
          path: "/settings/params",
          name: "settings-params",
          component: () => import("@/views/settings/ParamsView.vue"),
          meta: {
            title: "规则参数",
            roles: ["config.admin"]
          }
        },
        {
          path: "/settings/calendar",
          name: "settings-calendar",
          component: () => import("@/views/settings/CalendarView.vue"),
          meta: {
            title: "工作日历",
            roles: ["config.admin"]
          }
        },
        {
          path: "/settings/init",
          name: "settings-init",
          component: () => import("@/views/settings/InitView.vue"),
          meta: {
            title: "初始化",
            roles: ["config.admin"]
          }
        },
        {
          path: "/settings/ai",
          name: "settings-ai",
          component: () => import("@/views/settings/AiSettingsView.vue"),
          meta: {
            title: "AI 设置",
            roles: ["settings.ai"]
          }
        }
      ]
    },
    {
      path: "/tasks/:id",
      name: "task-detail",
      component: () => import("@/views/TaskDetailView.vue"),
      meta: {
        title: "任务详情",
        roles: ["mywork.view"],
        showLink: false
      }
    },
    {
      path: "/support/new",
      name: "support-new",
      component: () => import("@/views/support/SupportNewView.vue"),
      meta: {
        title: "新建支持单",
        roles: ["support.create"],
        showLink: false
      }
    },
    {
      path: "/support/:id",
      name: "support-detail",
      component: () => import("@/views/support/SupportDetailView.vue"),
      meta: {
        title: "支持单详情",
        roles: ["support.view"],
        showLink: false
      }
    },
    {
      path: "/profile",
      name: "profile",
      component: () => import("@/views/ProfileView.vue"),
      meta: {
        title: "个人中心",
        showLink: false
      }
    }
  ]
};

export default rdwRoutes;

~~~

### apps/web/src/views/support/SupportDetailView.vue
~~~
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import {
  ElButton,
  ElEmpty,
  ElMessage,
  ElResult,
  ElSkeleton,
  ElTag,
} from 'element-plus';
import SupportTimeline from '../../components/support/SupportTimeline.vue';
import SupportActions from '../../components/support/SupportActions.vue';
import { usePermission } from '../../composables/usePermission';
import { useSessionStore } from '../../stores/session';
import { ApiError } from '../../api/client';
import { listOwnerOptions } from '../../api/tasks';
import {
  approveTier,
  confirmSupportTicket,
  evaluateTier,
  getSupportEvents,
  listSupportTickets,
  getSupportTicket,
  reopenSupportTicket,
  submitSupportAcceptance,
  transitionTicket,
  type SupportEvent,
  type SupportTicket,
} from '../../api/support';

type ElTagType = 'primary' | 'success' | 'warning' | 'info' | 'danger';

const STATUS_META: Record<string, { label: string; type: ElTagType }> = {
  pending_evaluation: { label: '待评估', type: 'info' },
  claimed: { label: '已领取', type: 'info' },
  processing: { label: '处理中', type: 'warning' },
  pending_rd_acceptance: { label: '待研发验收', type: 'warning' },
  pending_review: { label: '待审核', type: 'info' },
  closed: { label: '已关闭', type: 'success' },
  cancelled: { label: '已作废', type: 'danger' },
};

const PRIORITY_TYPE: Record<string, ElTagType> = {
  P0: 'danger',
  P1: 'warning',
  P2: 'primary',
  P3: 'info',
};

const TIER_META: Record<string, { label: string; type: ElTagType }> = {
  S1: { label: 'S1', type: 'danger' },
  S2: { label: 'S2', type: 'warning' },
  S2L: { label: 'S2L', type: 'primary' },
  PROJECT: { label: '项目支持', type: 'info' },
};

const route = useRoute();
const sessionStore = useSessionStore();
const { hasPermission } = usePermission();

const ticket = ref<SupportTicket | null>(null);
const events = ref<SupportEvent[]>([]);
// 用户 id → 姓名（用于显示处理人、时间线操作人）
const userNames = ref<Record<number, string>>({});
// 详情接口不返回提交人姓名，从列表接口补齐
const listSubmitterName = ref('');
const loading = ref(true);
const actionLoading = ref(false);
const error = ref('');

const ticketId = computed(() => String(route.params.id ?? ''));
const canView = computed(() => hasPermission('support.view'));
const roles = computed(() => sessionStore.roles);
const isSales = computed(() => roles.value.includes('sales_ops'));

const currentUser = computed(() => ({
  id: sessionStore.user?.id ?? 0,
  roles: roles.value,
  permissions: sessionStore.permissions,
}));

const statusMeta = computed(
  () =>
    STATUS_META[ticket.value?.status ?? ''] ?? {
      label: ticket.value?.status ?? '—',
      type: 'info' as ElTagType,
    },
);

const priorityType = computed<ElTagType>(
  () => PRIORITY_TYPE[ticket.value?.priority ?? ''] ?? 'info',
);

const tierMeta = computed(
  () =>
    TIER_META[ticket.value?.tier ?? ''] ?? {
      label: ticket.value?.tier ?? '—',
      type: 'info' as ElTagType,
    },
);

const assigneeLabel = computed(() => {
  const id = ticket.value?.assigneeId;
  if (id == null) return '尚未分配';
  return userNames.value[id] ?? `用户 ${id}`;
});

// 内部备注保存在事件时间线中，以「内部备注：」开头
const internalNote = computed(() => {
  const notes = events.value
    .map((event) => event.note ?? '')
    .filter((note) => note.startsWith('内部备注：'))
    .map((note) => note.slice('内部备注：'.length).trim());
  if (notes.length > 0) return notes.join('；');
  return ticket.value?.isInternal ? '内部支持' : '暂无备注';
});

// 关联任务：从「生成 B 类任务 TS-B-xxxx」事件中取任务编号
const linkedTask = computed(() => {
  for (const event of events.value) {
    const matched = (event.note ?? '').match(/生成 B 类任务\s+(\S+)/);
    if (matched) return matched[1];
  }
  return ticket.value?.isDuplicate ? '重复单' : '尚未生成';
});

const internalFields = computed(() => {
  if (!ticket.value || isSales.value) return [];
  return [
    { label: '处理人', value: assigneeLabel.value },
    { label: '根因', value: ticket.value.rootCause ?? '尚未评估' },
    { label: '动作', value: ticket.value.action ?? '尚未评估' },
    { label: '验证', value: ticket.value.verification ?? '尚未评估' },
    { label: '内部备注', value: internalNote.value },
    { label: '关联任务', value: linkedTask.value },
  ];
});

const submitterLabel = computed(() => {
  if (ticket.value?.submitterName) return ticket.value.submitterName;
  if (listSubmitterName.value) return listSubmitterName.value;
  if (isSales.value && ticket.value?.submitterId === sessionStore.user?.id) {
    return sessionStore.user?.displayName ?? '—';
  }
  return '—';
});

function formatDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const parts = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const pick = (type: string): string =>
    parts.find((part) => part.type === type)?.value ?? '';
  return `${pick('year')}-${pick('month')}-${pick('day')} ${pick('hour')}:${pick('minute')}`;
}

async function loadSubmitterName(): Promise<void> {
  if (isSales.value) return;
  try {
    const result = await listSupportTickets({ scope: 'all', pageSize: 100 });
    const row = result.items.find((item) => String(item.id) === ticketId.value);
    listSubmitterName.value = row?.submitterName ?? '';
  } catch {
    // 取不到时保持原显示
  }
}

async function loadUserNames(): Promise<void> {
  try {
    const options = await listOwnerOptions();
    const map: Record<number, string> = {};
    for (const option of options) map[option.id] = option.displayName;
    userNames.value = map;
  } catch {
    // 无权限时退回显示「用户 id」
  }
}

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载支持单失败，请稍后重试';
}

async function load(): Promise<void> {
  if (!canView.value) {
    loading.value = false;
    return;
  }
  loading.value = true;
  error.value = '';
  try {
    const [detail, eventRows] = await Promise.all([
      getSupportTicket(ticketId.value),
      getSupportEvents(ticketId.value),
    ]);
    ticket.value = detail;
    events.value = eventRows;
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    loading.value = false;
  }
}

async function run(
  action: () => Promise<unknown>,
  successMessage?: string,
): Promise<void> {
  if (actionLoading.value) return;
  actionLoading.value = true;
  try {
    await action();
    if (successMessage) ElMessage.success(successMessage);
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause));
  } finally {
    actionLoading.value = false;
  }
}

function handleEvaluate(tier: 'S1' | 'S2' | 'S2L'): void {
  void run(() => evaluateTier(ticketId.value, tier), '评估完成');
}

function handleApprove(approve: boolean, reason?: string): void {
  void run(
    () => approveTier(ticketId.value, approve, reason),
    approve ? '已审批通过' : '已驳回',
  );
}

function handleClaim(): void {
  void run(() => transitionTicket(ticketId.value, 'claimed'), '已认领');
}

function handleProcess(): void {
  void run(() => transitionTicket(ticketId.value, 'processing'), '已开始处理');
}

function handleAccept(): void {
  void run(
    () => transitionTicket(ticketId.value, 'pending_review'),
    '研发验收完成',
  );
}

function handleClose(): void {
  void run(() => transitionTicket(ticketId.value, 'closed'), '已关闭');
}

function handleSubmitEvidence(evidence: {
  rootCause: string;
  action: string;
  verification: string;
}): void {
  void run(
    () => submitSupportAcceptance(ticketId.value, evidence),
    '已提交处理证据',
  );
}

function handleConfirm(): void {
  void run(() => confirmSupportTicket(ticketId.value), '已确认');
}

function handleReopen(): void {
  void run(
    () => reopenSupportTicket(ticketId.value, '销售申请重开'),
    '已申请重开',
  );
}

onMounted(() => {
  void load();
  if (!isSales.value) void loadUserNames();
  void loadSubmitterName();
});
</script>

<template>
  <section class="support-detail">
    <ElSkeleton v-if="loading" :rows="3" animated class="support-detail-skeleton" />

    <ElEmpty
      v-else-if="!canView"
      description="无权限查看支持单（403）"
    />

    <ElResult v-else-if="error" icon="error" title="加载失败" :sub-title="error">
      <template #extra>
        <ElButton type="primary" @click="load">重试</ElButton>
      </template>
    </ElResult>

    <ElEmpty v-else-if="!ticket" description="暂无支持单数据" />

    <template v-else>
      <header class="support-detail-head">
        <div class="support-detail-heading">
          <h1>{{ ticket.title }}</h1>
          <p class="support-detail-no">{{ ticket.ticketNo }}</p>
        </div>
        <div class="support-detail-head-actions">
          <ElTag :type="statusMeta.type" effect="light">
            {{ statusMeta.label }}
          </ElTag>
          <SupportActions
            :ticket="ticket"
            :current-user="currentUser"
            :loading="actionLoading"
            @evaluate="handleEvaluate"
            @approve="handleApprove"
            @claim="handleClaim"
            @process="handleProcess"
            @submit-evidence="handleSubmitEvidence"
            @accept="handleAccept"
            @close="handleClose"
            @confirm="handleConfirm"
            @reopen="handleReopen"
          />
        </div>
      </header>

      <div class="support-detail-grid">
        <div class="support-detail-main">
          <section class="plane-card">
            <h2>基本信息</h2>
            <dl class="support-fields">
              <div>
                <dt>客户</dt>
                <dd>{{ ticket.customer }}</dd>
              </div>
              <div>
                <dt>型号</dt>
                <dd>{{ ticket.model ?? '—' }}</dd>
              </div>
              <div>
                <dt>固件版本</dt>
                <dd>{{ ticket.fwVersion ?? '—' }}</dd>
              </div>
              <div>
                <dt>问题描述</dt>
                <dd>{{ ticket.issue }}</dd>
              </div>
              <div>
                <dt>期望时间</dt>
                <dd>{{ ticket.expectedAt ?? '—' }}</dd>
              </div>
              <div>
                <dt>联系人</dt>
                <dd>{{ ticket.contact ?? '—' }}</dd>
              </div>
              <div>
                <dt>提交人</dt>
                <dd>{{ submitterLabel }}</dd>
              </div>
            </dl>
          </section>

          <section
            v-if="!isSales && internalFields.length > 0"
            class="internal-card"
            aria-label="内部评估"
          >
            <header class="internal-card-head">
              <h2>内部评估</h2>
              <span class="internal-card-badge">仅内部可见</span>
            </header>
            <dl class="support-fields">
              <div v-for="field in internalFields" :key="field.label">
                <dt>{{ field.label }}</dt>
                <dd>{{ field.value }}</dd>
              </div>
            </dl>
          </section>

          <section class="plane-card">
            <h2>事件时间线</h2>
            <SupportTimeline
              :events="events"
              :user-names="userNames"
              :is-sales="isSales"
            />
          </section>
        </div>

        <aside class="support-detail-aside">
          <section class="plane-card">
            <h2>属性</h2>
            <dl class="property-list">
              <div>
                <dt>状态</dt>
                <dd>
                  <ElTag :type="statusMeta.type" effect="light">
                    {{ statusMeta.label }}
                  </ElTag>
                </dd>
              </div>
              <div v-if="!isSales">
                <dt>优先级</dt>
                <dd>
                  <ElTag :type="priorityType" effect="light">
                    {{ ticket.priority }}
                  </ElTag>
                </dd>
              </div>
              <div v-if="!isSales">
                <dt>档位</dt>
                <dd>
                  <ElTag :type="tierMeta.type" effect="light">
                    {{ tierMeta.label }}
                  </ElTag>
                </dd>
              </div>
              <div>
                <dt>提交人</dt>
                <dd>{{ submitterLabel }}</dd>
              </div>
              <div v-if="!isSales">
                <dt>处理人</dt>
                <dd>{{ assigneeLabel }}</dd>
              </div>
              <div>
                <dt>创建时间</dt>
                <dd>{{ formatDateTime(ticket.createdAt) }}</dd>
              </div>
              <div>
                <dt>更新时间</dt>
                <dd>{{ formatDateTime(ticket.updatedAt) }}</dd>
              </div>
            </dl>
          </section>
        </aside>
      </div>
    </template>
  </section>
</template>

<style scoped>
.support-detail {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.support-detail-skeleton {
  padding: var(--space-6);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  background: var(--surface);
}

.support-detail-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-4);
}

.support-detail-heading {
  min-width: 0;
}

.support-detail-heading h1 {
  margin: 0;
  font-size: var(--text-xl);
  font-weight: 600;
  color: var(--fg);
  overflow-wrap: anywhere;
}

.support-detail-no {
  margin: 4px 0 0;
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--muted);
}

.support-detail-head-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: var(--space-3);
  flex-wrap: wrap;
  flex-shrink: 0;
}

.support-detail-grid {
  display: flex;
  gap: var(--space-4);
  align-items: flex-start;
}

.support-detail-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.support-detail-aside {
  width: 280px;
  flex-shrink: 0;
}

.plane-card {
  padding: var(--space-4);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  background: var(--surface);
}

.plane-card h2 {
  margin: 0 0 var(--space-3);
  font-size: var(--text-base);
  color: var(--fg);
}

.support-fields {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-3);
  margin: 0;
}

@media (min-width: 900px) {
  .support-fields {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}

.support-fields dt {
  font-size: var(--text-xs);
  color: var(--muted);
}

.support-fields dd {
  margin: 2px 0 0;
  font-size: var(--text-sm);
  color: var(--fg);
  overflow-wrap: anywhere;
}

.internal-card {
  padding: var(--space-4);
  border: 1px solid var(--warn-border);
  border-radius: var(--radius-lg);
  background: var(--warn-soft);
  color: var(--fg);
}

.internal-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  margin-bottom: var(--space-3);
}

.internal-card-head h2 {
  margin: 0;
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--state-warn);
}

.internal-card-badge {
  padding: 2px 8px;
  border: 1px solid var(--warn-border);
  border-radius: var(--radius-pill);
  background: var(--warn-soft);
  color: var(--state-warn);
  font-size: 11px;
}

.property-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  margin: 0;
}

.property-list dt {
  font-size: var(--text-xs);
  color: var(--muted);
}

.property-list dd {
  margin: 2px 0 0;
  font-size: var(--text-sm);
  color: var(--fg);
  overflow-wrap: anywhere;
}

@media (max-width: 1023px) {
  .support-detail-head {
    flex-direction: column;
    align-items: stretch;
  }

  .support-detail-head-actions {
    justify-content: flex-start;
  }

  .support-detail-grid {
    flex-direction: column;
  }

  .support-detail-aside {
    width: 100%;
  }
}
</style>

~~~

### apps/web/src/views/TaskDetailView.vue
~~~
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { MoreFilled } from '@element-plus/icons-vue';
import TaskDetailProps from '../components/tasks/TaskDetailProps.vue';
import EvidencePanel from '../components/tasks/EvidencePanel.vue';
import { ApiError, get, patch } from '../api/client';
import {
  blockTask as blockTaskApi,
  getTaskDetail,
  listOwnerOptions,
  submitForAcceptance,
  transitionTask,
  updateProgress as updateProgressApi,
  type TaskDetail,
  type TaskOwnerOption,
} from '../api/tasks';
import { getEvidence, type Evidence } from '../api/evidence';
import { useSessionStore } from '../stores/session';
import { confirmDanger } from '../utils/confirm';

interface CrossMonthSummary {
  prepaid: number;
  currentMonthPlanDays: number;
  currentMonthPrepaid: number;
  remaining: number;
}

const route = useRoute();
const router = useRouter();
const sessionStore = useSessionStore();

const task = ref<TaskDetail | null>(null);
const evidence = ref<Evidence[]>([]);
const loading = ref(true);
const error = ref('');
const notFound = ref(false);
const submitting = ref(false);

interface TaskExtra {
  workTypeName: string;
  createdBy: number | null;
}
const extra = ref<TaskExtra>({ workTypeName: '', createdBy: null });
const ownerOptions = ref<TaskOwnerOption[]>([]);

const effectiveOwnerOptions = computed<TaskOwnerOption[]>(() => {
  const options = ownerOptions.value;
  const currentUser = sessionStore.user;
  if (!currentUser || !task.value || task.value.ownerId !== currentUser.id) {
    return options;
  }
  if (options.some((option) => option.id === currentUser.id)) {
    return options;
  }
  return [
    ...options,
    {
      id: currentUser.id,
      displayName: currentUser.displayName,
      orgUnitName: null,
      roles: [],
    },
  ];
});

const crossMonth = computed<CrossMonthSummary | null>(() => {
  const current = task.value;
  if (!current?.isCrossMonth || !current.monthAllocs?.length) {
    return null;
  }
  const currentMonth = current.periodMonth;
  const prepaid = current.monthAllocs.reduce(
    (sum, alloc) => sum + Number(alloc.prepaidPoints),
    0,
  );
  const currentAlloc = current.monthAllocs.find(
    (alloc) => alloc.month === currentMonth,
  );
  return {
    prepaid: Math.round(prepaid * 10) / 10,
    currentMonthPlanDays: Number(currentAlloc?.planDays ?? 0),
    currentMonthPrepaid: Number(currentAlloc?.prepaidPoints ?? 0),
    remaining: Math.round((Number(current.fixedPoints) - prepaid) * 10) / 10,
  };
});

const currentUserId = computed(() => sessionStore.user?.id ?? null);
const isOwner = computed(() => {
  const current = task.value;
  return (
    current != null &&
    currentUserId.value != null &&
    current.ownerId === currentUserId.value
  );
});
const hasEvidencePermission = computed(() =>
  sessionStore.hasPermission('task.evidence'),
);
const hasProgressPermission = computed(() =>
  sessionStore.hasPermission('task.progress'),
);

const showEvidencePanel = computed(() => {
  const current = task.value;
  return (
    isOwner.value &&
    hasEvidencePermission.value &&
    current != null &&
    ['active', 'blocked'].includes(current.status)
  );
});

const showEvidenceListOnly = computed(() => {
  const current = task.value;
  return (
    isOwner.value &&
    hasEvidencePermission.value &&
    current != null &&
    ['pending', 'accepted', 'rejected'].includes(current.status)
  );
});

const showEvidenceSection = computed(
  () => showEvidencePanel.value || showEvidenceListOnly.value,
);

const canSubmitEvidence = computed(
  () =>
    isOwner.value &&
    hasEvidencePermission.value &&
    (task.value?.status === 'active' || task.value?.status === 'blocked'),
);

const canEditTask = computed(() => {
  const current = task.value;
  if (!current || !['draft', 'todo'].includes(current.status)) return false;
  return sessionStore.hasPermission('task.create');
});
const canEditCycle = computed(
  () => canEditTask.value && task.value?.status === 'draft',
);

const STATUS_TEXT: Record<string, string> = {
  draft: '草稿',
  todo: '未开始',
  active: '进行中',
  blocked: '阻塞',
  pending: '待验收',
  accepted: '已验收',
  rejected: '已打回',
  cancelled: '已取消',
};
function statusText(status: string): string {
  return STATUS_TEXT[status] ?? status;
}

function statusTagType(
  status: string,
): 'primary' | 'success' | 'warning' | 'danger' | 'info' {
  if (status === 'active') return 'success';
  if (status === 'blocked' || status === 'rejected') return 'danger';
  if (status === 'pending') return 'warning';
  if (status === 'accepted') return 'primary';
  return 'info';
}

async function loadExtra(): Promise<void> {
  try {
    const row = await get<{
      work_type_snapshot?: { name?: string } | null;
      created_by?: number | null;
    }>(`/tasks/${encodeURIComponent(String(route.params.id ?? ''))}`);
    extra.value = {
      workTypeName: row.work_type_snapshot?.name ?? '',
      createdBy: row.created_by ?? null,
    };
  } catch {
    extra.value = { workTypeName: '', createdBy: null };
  }
}

async function loadOwnerOptionsData(): Promise<void> {
  try {
    ownerOptions.value = await listOwnerOptions();
  } catch {
    ownerOptions.value = [];
  }
}

async function loadEvidence(): Promise<void> {
  if (!task.value || !showEvidenceSection.value) return;
  try {
    evidence.value = await getEvidence(String(task.value.id));
  } catch {
    evidence.value = [];
  }
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  notFound.value = false;
  try {
    task.value = await getTaskDetail(String(route.params.id ?? ''));
  } catch (cause) {
    task.value = null;
    evidence.value = [];
    if (cause instanceof ApiError && cause.status === 404) {
      notFound.value = true;
    } else if (cause instanceof ApiError && cause.status === 403) {
      error.value = '没有查看该任务的权限';
    } else {
      error.value = messageOf(cause, '加载任务失败，请稍后重试');
    }
  } finally {
    loading.value = false;
  }
  if (task.value && showEvidenceSection.value) {
    await loadEvidence();
  }
}

function messageOf(cause: unknown, fallback = '操作失败，请稍后重试'): string {
  return cause instanceof ApiError ? cause.message : fallback;
}

async function runAction(
  action: () => Promise<unknown>,
  successText = '操作成功',
): Promise<void> {
  if (submitting.value) return;
  submitting.value = true;
  try {
    await action();
    ElMessage.success(successText);
  } catch (cause) {
    ElMessage.error(messageOf(cause));
  } finally {
    submitting.value = false;
  }
  await load();
}

const mainAction = computed<{
  label: string;
  key: 'start' | 'submit' | 'accept';
} | null>(() => {
  const current = task.value;
  if (!current) return null;
  if (
    ['draft', 'todo'].includes(current.status) &&
    hasProgressPermission.value
  ) {
    return { label: '开始', key: 'start' };
  }
  if (
    current.status === 'active' &&
    hasProgressPermission.value &&
    isOwner.value
  ) {
    return { label: '提交验收', key: 'submit' };
  }
  if (current.status === 'pending' && sessionStore.hasPermission('task.accept')) {
    return { label: '通过', key: 'accept' };
  }
  return null;
});

const canProgress = computed(
  () =>
    hasProgressPermission.value &&
    ['active', 'blocked'].includes(task.value?.status ?? ''),
);
const canBlock = computed(
  () => hasProgressPermission.value && task.value?.status === 'active',
);
const canCancel = computed(
  () =>
    hasProgressPermission.value &&
    ['draft', 'todo', 'active', 'blocked'].includes(task.value?.status ?? ''),
);
const hasMoreActions = computed(
  () => canProgress.value || canBlock.value || canCancel.value,
);

function onMainAction(): void {
  const current = task.value;
  const action = mainAction.value;
  if (!current || !action) return;

  if (action.key === 'start') {
    void runAction(async () => {
      if (current.status === 'draft') {
        await transitionTask(String(current.id), 'todo');
        await transitionTask(String(current.id), 'active');
      } else if (current.status === 'todo') {
        await transitionTask(String(current.id), 'active');
      }
    }, '已开始');
    return;
  }

  if (action.key === 'submit') {
    void runAction(
      () => submitForAcceptance(String(current.id)),
      '已提交验收',
    );
    return;
  }

  void runAction(
    () => transitionTask(String(current.id), 'accepted'),
    '已通过',
  );
}

function handleCommand(command: string): void {
  if (command === 'progress') {
    openProgressModal();
  } else if (command === 'block') {
    openBlockModal();
  } else if (command === 'cancel') {
    openCancelTask();
  }
}

// ===== 标题行内编辑（左侧） =====
const editingTitle = ref(false);
const titleValue = ref('');
const titleError = ref('');
const titleSaving = ref(false);

function startTitleEdit(): void {
  if (!canEditTask.value || !task.value) return;
  titleValue.value = task.value.title;
  titleError.value = '';
  editingTitle.value = true;
}

function cancelTitleEdit(): void {
  editingTitle.value = false;
  titleError.value = '';
}

async function saveTitleEdit(): Promise<void> {
  const current = task.value;
  if (!current || !editingTitle.value || titleSaving.value) return;
  const value = titleValue.value.trim();
  if (!value) {
    titleError.value = '标题不能为空';
    return;
  }
  titleSaving.value = true;
  titleError.value = '';
  try {
    await patch(`/tasks/${encodeURIComponent(String(current.id))}`, {
      body: { title: value },
    });
    editingTitle.value = false;
    ElMessage.success('已保存');
    await load();
    await loadExtra();
  } catch (cause) {
    const msg = messageOf(cause, '保存失败，请稍后重试');
    titleError.value = msg;
    ElMessage.error(msg);
  } finally {
    titleSaving.value = false;
  }
}

// ===== 取消任务 =====
const cancelModalVisible = ref(false);
const cancelReason = ref('');
const cancelError = ref('');
const cancelSubmitting = ref(false);
const cancelNeedsReason = computed(() =>
  ['active', 'blocked'].includes(task.value?.status ?? ''),
);

function openCancelTask(): void {
  if (!task.value) return;
  if (!cancelNeedsReason.value) {
    void confirmCancelDraft();
    return;
  }
  cancelReason.value = '';
  cancelError.value = '';
  cancelModalVisible.value = true;
}

async function confirmCancelDraft(): Promise<void> {
  const current = task.value;
  if (!current) return;
  const ok = await confirmDanger(
    `确定取消任务「${current.title}」吗？取消后任务不再执行，此操作不可撤销。`,
    { title: '取消任务', confirmText: '取消任务' },
  );
  if (!ok) return;
  await runAction(
    () => transitionTask(String(current.id), 'cancelled', '草稿或未开始任务取消'),
    '任务已取消',
  );
}

async function confirmCancel(): Promise<void> {
  const current = task.value;
  if (!current || cancelSubmitting.value) return;
  const reason =
    cancelReason.value.trim() || '任务取消（未填写原因）';
  cancelSubmitting.value = true;
  cancelError.value = '';
  try {
    await transitionTask(String(current.id), 'cancelled', reason);
    cancelModalVisible.value = false;
    ElMessage.success('任务已取消');
    await load();
  } catch (cause) {
    const msg = messageOf(cause, '取消失败，请稍后重试');
    cancelError.value = msg;
    ElMessage.error(msg);
  } finally {
    cancelSubmitting.value = false;
  }
}

// ===== 更新进度 =====
const progressModalVisible = ref(false);
const progressValue = ref(0);
const progressError = ref('');

function openProgressModal(): void {
  progressValue.value = Number(task.value?.progress ?? 0);
  progressError.value = '';
  progressModalVisible.value = true;
}

async function confirmProgress(): Promise<void> {
  const progress = Number(progressValue.value);
  if (!Number.isInteger(progress) || progress < 0 || progress > 100) {
    progressError.value = '进度需为 0-100 的整数';
    return;
  }
  progressModalVisible.value = false;
  await runAction(
    () => updateProgressApi(String(task.value?.id), progress),
    '进度已保存',
  );
}

// ===== 标记阻塞 =====
const blockModalVisible = ref(false);
const blockReason = ref('');
const blockFollowUp = ref('');
const blockError = ref('');

function openBlockModal(): void {
  blockReason.value = '';
  blockFollowUp.value = '';
  blockError.value = '';
  blockModalVisible.value = true;
}

async function confirmBlock(): Promise<void> {
  if (!blockReason.value.trim()) {
    blockError.value = '请填写阻塞原因';
    return;
  }
  if (!blockFollowUp.value) {
    blockError.value = '请选择跟进日期';
    return;
  }
  blockModalVisible.value = false;
  await runAction(
    () =>
      blockTaskApi(
        String(task.value?.id),
        blockReason.value.trim(),
        blockFollowUp.value,
      ),
    '任务已阻塞',
  );
}

async function onEvidenceSubmitted(): Promise<void> {
  await load();
}

function onTaskSaved(): void {
  void load();
  void loadExtra();
}

onMounted(() => {
  void load();
  void loadExtra();
  void loadOwnerOptionsData();
});
</script>

<template>
  <section class="task-detail">
    <el-skeleton v-if="loading" :rows="8" animated />

    <el-result v-else-if="notFound" icon="warning" title="任务不存在" />

    <el-result v-else-if="error" icon="error" :title="error">
      <template #extra>
        <el-button type="primary" size="small" @click="load">重试</el-button>
      </template>
    </el-result>

    <template v-else-if="task">
      <div class="td-topbar">
        <div class="td-topbar-id">
          <span
            class="td-dot"
            :data-status="task.status"
            aria-hidden="true"
          ></span>
          <span class="td-no">{{ task.taskNo }}</span>
          <el-tag
            size="small"
            :type="statusTagType(task.status)"
            data-test="task-status"
          >
            {{ statusText(task.status) }}
          </el-tag>
        </div>

        <div class="td-topbar-actions">
          <el-button
            v-if="mainAction"
            type="primary"
            size="small"
            :loading="submitting"
            @click="onMainAction"
          >
            {{ mainAction.label }}
          </el-button>

          <el-dropdown
            v-if="hasMoreActions"
            trigger="click"
            @command="handleCommand"
          >
            <el-button size="small" :icon="MoreFilled">更多</el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item v-if="canProgress" command="progress">
                  更新进度
                </el-dropdown-item>
                <el-dropdown-item v-if="canBlock" command="block">
                  标记阻塞
                </el-dropdown-item>
                <el-dropdown-item v-if="canCancel" command="cancel" divided>
                  <span class="td-danger-item">取消任务</span>
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </div>

      <div class="td-layout">
        <div class="td-main">
          <div v-if="editingTitle" class="td-title-edit">
            <el-input
              v-model="titleValue"
              size="small"
              maxlength="200"
              aria-label="任务标题"
              @keyup.enter="saveTitleEdit"
              @keyup.esc="cancelTitleEdit"
            />
            <el-button
              size="small"
              type="primary"
              :loading="titleSaving"
              @click="saveTitleEdit"
            >
              保存标题
            </el-button>
            <el-button size="small" @click="cancelTitleEdit">取消</el-button>
          </div>

          <h1
            v-else
            class="td-title"
            :class="{ 'td-editable': canEditTask }"
            :title="canEditTask ? '点击修改标题' : undefined"
            @click="startTitleEdit"
          >
            {{ task.title }}
          </h1>

          <p v-if="titleError" class="task-detail-error" role="alert">
            {{ titleError }}
          </p>

          <section v-if="task.blockedReason" class="task-detail-card">
            <h2>阻塞信息</h2>
            <p>{{ task.blockedReason }}</p>
            <p v-if="task.blockedFollowUpDate" class="task-detail-muted">
              跟进日期：{{ task.blockedFollowUpDate }}
            </p>
          </section>

          <section
            v-if="task.dod && task.dod.length > 0"
            class="task-detail-card"
          >
            <h2>DoD 验收标准</h2>
            <ul class="task-dod-list">
              <li v-for="(item, index) in task.dod" :key="index">
                <strong>{{ item.name }}</strong>
                <p>验收标准：{{ item.criteria }}</p>
                <p class="task-detail-muted">证据要求：{{ item.evidence }}</p>
              </li>
            </ul>
          </section>

          <EvidencePanel
            v-if="showEvidencePanel"
            :task-id="String(task.id)"
            :evidence="evidence"
            :can-submit="canSubmitEvidence"
            @submitted="onEvidenceSubmitted"
          />

          <section v-else-if="showEvidenceListOnly" class="task-detail-card">
            <h2>证据与验收</h2>
            <el-empty
              v-if="evidence.length === 0"
              description="暂未提交证据"
            />
            <ul v-else class="evidence-list">
              <li v-for="item in evidence" :key="item.id">
                <div class="evidence-version">
                  V{{ item.version }}
                  <span v-if="item.isLate" class="evidence-late">迟交</span>
                </div>
                <p class="evidence-time">{{ item.submittedAt }}</p>
                <p class="evidence-text">{{ item.text }}</p>
              </li>
            </ul>
          </section>
        </div>

        <aside class="td-side" aria-label="任务属性">
          <TaskDetailProps
            :task="task"
            :extra="extra"
            :can-edit-task="canEditTask"
            :can-edit-cycle="canEditCycle"
            :cross-month="crossMonth"
            :owner-options="effectiveOwnerOptions"
            @saved="onTaskSaved"
          />
        </aside>
      </div>

      <div class="td-bottom">
        <el-button size="small" @click="router.back()">返回</el-button>
      </div>

      <el-dialog
        v-model="cancelModalVisible"
        title="取消任务"
        width="420px"
        append-to-body
      >
        <p class="td-modal-text">
          确定取消任务「{{ task.title }}」吗？取消后任务不再执行，此操作不可撤销。
        </p>
        <el-form
          v-if="cancelNeedsReason"
          class="td-dialog-form"
          label-position="top"
        >
          <el-form-item label="取消原因（选填）">
            <el-input
              v-model="cancelReason"
              type="textarea"
              :rows="3"
              placeholder="可填写取消原因"
            />
          </el-form-item>
        </el-form>
        <p v-if="cancelError" class="task-detail-error" role="alert">
          {{ cancelError }}
        </p>
        <template #footer>
          <el-button size="small" @click="cancelModalVisible = false">
            返回
          </el-button>
          <el-button
            size="small"
            type="danger"
            :loading="cancelSubmitting"
            @click="confirmCancel"
          >
            取消任务
          </el-button>
        </template>
      </el-dialog>

      <el-dialog
        v-model="progressModalVisible"
        title="更新进度"
        width="360px"
        append-to-body
      >
        <el-form class="td-dialog-form" label-position="top">
          <el-form-item label="当前进度（0-100）">
            <el-input-number
              v-model="progressValue"
              :min="0"
              :max="100"
              :step="1"
              step-strictly
            />
          </el-form-item>
        </el-form>
        <p v-if="progressError" class="task-detail-error" role="alert">
          {{ progressError }}
        </p>
        <template #footer>
          <el-button size="small" @click="progressModalVisible = false">
            取消
          </el-button>
          <el-button size="small" type="primary" @click="confirmProgress">
            保存进度
          </el-button>
        </template>
      </el-dialog>

      <el-dialog
        v-model="blockModalVisible"
        title="阻塞任务"
        width="420px"
        append-to-body
      >
        <el-form class="td-dialog-form" label-position="top">
          <el-form-item label="阻塞原因">
            <el-input
              v-model="blockReason"
              type="textarea"
              :rows="3"
              placeholder="请填写阻塞原因"
            />
          </el-form-item>
          <el-form-item label="跟进日期">
            <el-date-picker
              v-model="blockFollowUp"
              type="date"
              value-format="YYYY-MM-DD"
              placeholder="选择日期"
              style="width: 100%"
            />
          </el-form-item>
        </el-form>
        <p v-if="blockError" class="task-detail-error" role="alert">
          {{ blockError }}
        </p>
        <template #footer>
          <el-button size="small" @click="blockModalVisible = false">
            取消
          </el-button>
          <el-button size="small" type="primary" @click="confirmBlock">
            确认阻塞
          </el-button>
        </template>
      </el-dialog>
    </template>
  </section>
</template>

<style scoped>
.task-detail {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.td-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 6px 0;
}

.td-topbar-id {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: var(--muted);
}

.td-no {
  font-weight: 600;
  color: var(--text, var(--fg));
}

.td-dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  border: 1.5px solid var(--muted);
  background: transparent;
  vertical-align: middle;
}

.td-dot[data-status='active'] {
  border-color: var(--state-success);
  background: var(--state-success);
}

.td-dot[data-status='blocked'] {
  border-color: var(--state-danger);
  background: var(--state-danger);
}

.td-dot[data-status='pending'] {
  border-color: var(--state-warn);
  background: var(--state-warn);
}

.td-dot[data-status='accepted'] {
  border-color: var(--state-success);
  background: var(--state-success);
}

.td-dot[data-status='rejected'] {
  border-color: var(--state-danger);
}

.td-dot[data-status='todo'] {
  border-color: var(--accent);
}

.td-topbar-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.td-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 280px;
  gap: 16px;
  align-items: start;
}

.td-main {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}

.td-title {
  margin: 4px 0 0;
  font-size: 20px;
  font-weight: 600;
  line-height: 1.4;
  border-radius: var(--r-sm);
}

.td-editable {
  cursor: pointer;
}

.td-editable:hover {
  background: var(--surface-2);
}

.td-title-edit {
  display: flex;
  gap: 6px;
  align-items: center;
}

.td-title-edit .el-input {
  flex: 1;
}

.td-side {
  min-width: 0;
}

.task-detail-card {
  padding: 12px 14px;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
  box-shadow: none;
}

.task-detail-card h2 {
  font-size: 12px;
  font-weight: 600;
  margin-bottom: 7px;
}

.task-detail-muted {
  font-size: 10.5px;
  color: var(--muted);
}

.task-dod-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  font-size: 11.5px;
}

.task-dod-list strong {
  display: block;
  margin-bottom: 2px;
}

.task-detail-error {
  padding: 7px 10px;
  border: 1px solid var(--danger-border);
  border-radius: var(--r-md);
  background: var(--danger-soft);
  color: var(--state-danger);
  font-size: 11px;
}

.task-detail-back,
.td-bottom {
  display: flex;
  justify-content: flex-start;
}

.td-danger-item {
  color: var(--state-danger);
}

.td-modal-text {
  margin: 0 0 12px;
  font-size: 13px;
  line-height: 1.6;
}

.td-dialog-form {
  width: 100%;
}

.evidence-list {
  display: flex;
  flex-direction: column;
  gap: 7px;
  list-style: none;
  padding: 0;
  margin: 0;
}

.evidence-list li {
  padding: 8px 10px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface-2);
}

.evidence-version {
  font-size: 10.5px;
  color: var(--muted);
}

.evidence-late {
  color: var(--state-danger);
  margin-left: 5px;
}

.evidence-time {
  margin-top: 3px;
  font-size: 10.5px;
  color: var(--muted);
}

.evidence-text {
  margin-top: 3px;
  font-size: 11.5px;
  white-space: pre-wrap;
}

@media (max-width: 1100px) {
  .td-layout {
    grid-template-columns: 1fr;
  }
}
</style>

~~~

### apps/web/src/views/TeamPlanView.vue
~~~
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { ElMessage } from 'element-plus';
import TeamLoadList from '../components/team/TeamLoadList.vue';
import PlanTaskList from '../components/team/PlanTaskList.vue';
import LockPlanButton from '../components/team/LockPlanButton.vue';
import { usePermission } from '../composables/usePermission';
import { useSessionStore } from '../stores/session';
import { getTeamLoad, type TeamLoad } from '../api/dashboard';
import {
  getPlanTasks,
  getTeamPlans,
  lockPlan,
  validatePlan,
  type PlanIssue,
  type TeamPlan,
  type TeamPlanTask,
} from '../api/plans';
import { ApiError } from '../api/client';
import { confirmAction } from '../utils/confirm';

const sessionStore = useSessionStore();
const { hasPermission } = usePermission();

const month = ref(new Date().toISOString().slice(0, 7));
const loads = ref<TeamLoad[]>([]);
const plans = ref<TeamPlan[]>([]);
const tasks = ref<TeamPlanTask[]>([]);
const loading = ref(true);
const error = ref('');
const planHardBlocks = ref<Record<number, PlanIssue[]>>({});
const locking = ref(false);
let loadSequence = 0;

const isGroupLeader = computed(
  () =>
    sessionStore.roles.includes('group_leader') &&
    !sessionStore.roles.includes('manager') &&
    !sessionStore.roles.includes('boss'),
);
const canLock = computed(() => hasPermission('plan.lock'));
const visibleLoads = computed(() => {
  if (!isGroupLeader.value || loads.value.length === 0) {
    return loads.value;
  }
  const group = loads.value[0]?.orgUnit;
  return loads.value.filter((item) => item.orgUnit === group);
});
const planStatus = computed(() => {
  if (plans.value.some((plan) => plan.status === 'draft')) return 'draft';
  if (plans.value.some((plan) => plan.status === 'confirmed')) return 'confirmed';
  if (plans.value.length > 0) return 'locked';
  return 'draft';
});
const statusLabel = computed(() => {
  if (planStatus.value === 'confirmed') return '已确认';
  if (planStatus.value === 'locked') return '已锁定';
  return '草稿';
});
const statusTagType = computed<'success' | 'info' | 'warning'>(() => {
  if (planStatus.value === 'confirmed') return 'success';
  if (planStatus.value === 'locked') return 'info';
  return 'warning';
});
const lockTarget = computed(
  () =>
    plans.value.find(
      (plan) =>
        plan.status === 'confirmed' &&
        (planHardBlocks.value[plan.id]?.length ?? 0) === 0,
    ) ?? null,
);
const lockTargetName = computed(() => lockTarget.value?.userName ?? '');
const blockingItems = computed(() =>
  plans.value
    .filter((plan) => plan.status !== 'locked')
    .flatMap((plan) => {
      const reasons = planHardBlocks.value[plan.id] ?? [];
      return reasons.map((issue) => `${plan.userName}：${issue.message}`);
    }),
);
const lockDisabled = computed(() => !lockTarget.value || locking.value);
const lockBlockingReasons = computed(() =>
  lockTarget.value ? [] : blockingItems.value,
);

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载失败，请稍后重试';
}

async function load(): Promise<void> {
  const sequence = ++loadSequence;
  loading.value = true;
  error.value = '';
  try {
    const [loadRows, planRows, taskRows] = await Promise.all([
      getTeamLoad(month.value),
      getTeamPlans(month.value),
      getPlanTasks(month.value),
    ]);
    if (sequence !== loadSequence) return;

    loads.value = loadRows;
    plans.value = planRows;
    tasks.value = taskRows;

    const unlockedPlans = planRows.filter((plan) => plan.status !== 'locked');
    const validationRows = await Promise.all(
      unlockedPlans.map(async (plan) => {
        const result = await validatePlan(plan.id);
        return { planId: plan.id, hardBlocks: result.hardBlocks };
      }),
    );
    if (sequence !== loadSequence) return;

    const nextHardBlocks: Record<number, PlanIssue[]> = {};
    for (const row of validationRows) {
      nextHardBlocks[row.planId] = row.hardBlocks;
    }
    planHardBlocks.value = nextHardBlocks;
  } catch (cause) {
    if (sequence !== loadSequence) return;
    error.value = messageOf(cause);
  } finally {
    if (sequence === loadSequence) {
      loading.value = false;
    }
  }
}

async function handleMonthChange(): Promise<void> {
  await load();
}

async function handleLock(): Promise<void> {
  if (!lockTarget.value || lockDisabled.value || locking.value) return;
  const targetId = lockTarget.value.id;
  const ok = await confirmAction(`确定锁定 ${lockTargetName.value} 的计划吗？`, {
    title: '锁定计划',
    confirmText: '锁定',
  });
  if (!ok) return;

  locking.value = true;
  try {
    await lockPlan(targetId);
    ElMessage.success('计划已锁定');
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause));
  } finally {
    locking.value = false;
  }
}

onMounted(load);
</script>

<template>
  <section class="team-plan">
    <header class="team-plan-head">
      <div>
        <h1>计划与任务（团队/本组）</h1>
        <p class="team-plan-subtitle">{{ month }} · 成员负荷与计划任务</p>
      </div>
      <div class="team-plan-status">
        <el-date-picker
          v-model="month"
          type="month"
          value-format="YYYY-MM"
          format="YYYY-MM"
          :clearable="false"
          @change="handleMonthChange"
        />
        <el-tag :type="statusTagType">{{ statusLabel }}</el-tag>
      </div>
    </header>

    <el-skeleton v-if="loading" :rows="6" animated />
    <el-result
      v-else-if="error"
      icon="error"
      title="加载失败"
      :sub-title="error"
    >
      <template #extra>
        <el-button type="primary" @click="load">重试</el-button>
      </template>
    </el-result>
    <el-empty
      v-else-if="plans.length === 0 && visibleLoads.length === 0"
      description="暂无团队计划数据"
    />

    <template v-else>
      <div v-if="canLock" class="team-plan-lock">
        <LockPlanButton
          :disabled="lockDisabled"
          :blocking-reasons="lockBlockingReasons"
          :loading="locking"
          :member-name="lockTargetName"
          @lock="handleLock"
        />
      </div>

      <el-card
        v-if="blockingItems.length > 0 && (lockTarget || !canLock)"
        shadow="never"
      >
        <template #header>计划阻塞</template>
        <ul class="team-plan-block-items">
          <li v-for="(reason, index) in blockingItems" :key="index">{{ reason }}</li>
        </ul>
      </el-card>

      <el-card shadow="never">
        <template #header>成员负荷</template>
        <TeamLoadList :items="visibleLoads" />
      </el-card>

      <el-card shadow="never">
        <template #header>计划与任务</template>
        <PlanTaskList :items="tasks" />
      </el-card>
    </template>
  </section>
</template>

<style scoped>
.team-plan {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.team-plan-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px;
}

.team-plan-head h1 {
  font-size: 20px;
  font-weight: 600;
}

.team-plan-subtitle {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--muted);
}

.team-plan-status {
  display: flex;
  align-items: center;
  gap: 7px;
}

.team-plan-lock {
  display: flex;
  justify-content: flex-end;
}

.team-plan-block-items {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin: 0;
  padding-left: 18px;
  font-size: 11px;
  color: var(--state-danger);
  list-style: disc;
}
</style>

~~~

### apps/web/src/utils/confirm.ts
~~~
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

~~~

### apps/web/src/api/client.ts
~~~
const BASE_URL = '/api';

/** 本地中文兜底文案：错误体不可解析或缺少 message 时使用。 */
const FALLBACK_MESSAGES_ZH: Record<string, string> = {
  INTERNAL_ERROR: '服务器内部错误，请稍后重试',
  VALIDATION_FAILED: '请求参数校验失败',
  AUTH_UNAUTHENTICATED: '未登录或登录已过期',
  AUTH_INVALID_CREDENTIALS: '账号或密码错误',
  AUTH_LOCKED: '账号已被锁定',
  PERM_FORBIDDEN: '没有操作权限',
  NOT_FOUND: '资源不存在',
  CONFLICT_DUPLICATE: '数据重复',
  CONFLICT_VERSION: '数据已被修改，请刷新后重试',
  RATE_LIMITED: '操作过于频繁，请稍后再试',
};

const DEFAULT_MESSAGE_ZH = '请求失败，请稍后重试';

/** 统一错误体结构（后端 ADR-0006）。 */
interface ApiErrorBody {
  code?: unknown;
  message?: unknown;
  details?: unknown;
  requestId?: unknown;
}

/** 统一 API 错误，携带后端错误码与请求 ID。 */
export class ApiError extends Error {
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
  }) {
    super(params.message);
    this.name = 'ApiError';
    this.code = params.code;
    this.status = params.status;
    this.details = params.details;
    this.requestId = params.requestId;
  }
}

/** 401 时的默认处理：跳转登录页。 */
function defaultOnUnauthorized(): void {
  window.location.assign('/login');
}

let onUnauthorized: () => void = defaultOnUnauthorized;

/** 替换 401 处理回调（测试用）。 */
export function setOnUnauthorized(handler: () => void): void {
  onUnauthorized = handler;
}

/** 恢复默认 401 处理回调。 */
export function resetOnUnauthorized(): void {
  onUnauthorized = defaultOnUnauthorized;
}

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface RequestOptions {
  query?: Record<string, string | number | boolean | undefined | null>;
  body?: unknown;
  signal?: AbortSignal;
}

function buildUrl(path: string, query?: RequestOptions['query']): string {
  const url = `${BASE_URL}${path}`;
  if (!query) {
    return url;
  }
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null) {
      continue;
    }
    params.append(key, String(value));
  }
  const qs = params.toString();
  return qs ? `${url}?${qs}` : url;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function pickString(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined;
}

/** 从本地中文文案表取兜底文案。 */
function fallbackMessage(code: string): string {
  return FALLBACK_MESSAGES_ZH[code] ?? DEFAULT_MESSAGE_ZH;
}

async function parseErrorBody(response: Response): Promise<ApiError> {
  let body: ApiErrorBody | undefined;
  try {
    const parsed: unknown = await response.json();
    if (isRecord(parsed)) {
      body = parsed;
    }
  } catch {
    body = undefined;
  }

  const code = pickString(body?.code) ?? 'INTERNAL_ERROR';
  const message = pickString(body?.message) ?? fallbackMessage(code);
  const requestId = pickString(body?.requestId);
  const details = isRecord(body?.details) ? body.details : undefined;

  return new ApiError({
    code,
    message,
    status: response.status,
    details,
    requestId,
  });
}

/** 唯一 HTTP 出口：所有请求经此发起。 */
export async function request<T>(
  method: HttpMethod,
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const headers: Record<string, string> = {};
  const init: RequestInit = {
    method,
    credentials: 'include',
    headers,
  };

  if (method !== 'GET') {
    headers['X-Requested-With'] = 'rdw';
    if (options.body !== undefined) {
      headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(options.body);
    }
  }

  if (options.signal) {
    init.signal = options.signal;
  }

  const response = await fetch(buildUrl(path, options.query), init);

  if (response.status === 401) {
    // 先触发登录跳转回调，再抛出错误，避免跳转后继续执行后续逻辑。
    onUnauthorized();
    throw await parseErrorBody(response);
  }

  if (!response.ok) {
    throw await parseErrorBody(response);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const data: unknown = await response.json();
  return data as T;
}

export function get<T>(path: string, options?: RequestOptions): Promise<T> {
  return request<T>('GET', path, options);
}

export function post<T>(path: string, options?: RequestOptions): Promise<T> {
  return request<T>('POST', path, options);
}

export function put<T>(path: string, options?: RequestOptions): Promise<T> {
  return request<T>('PUT', path, options);
}

/** multipart 上传：FormData 不设置 JSON Content-Type，其余错误处理与 request 一致。 */
export async function postForm<T>(
  path: string,
  formData: FormData,
): Promise<T> {
  const response = await fetch(buildUrl(path), {
    method: 'POST',
    credentials: 'include',
    headers: { 'X-Requested-With': 'rdw' },
    body: formData,
  });

  if (response.status === 401) {
    onUnauthorized();
    throw await parseErrorBody(response);
  }
  if (!response.ok) {
    throw await parseErrorBody(response);
  }
  if (response.status === 204) {
    return undefined as T;
  }
  const data: unknown = await response.json();
  return data as T;
}

export function patch<T>(path: string, options?: RequestOptions): Promise<T> {
  return request<T>('PATCH', path, options);
}

export function del<T>(path: string, options?: RequestOptions): Promise<T> {
  return request<T>('DELETE', path, options);
}

~~~

### apps/web/AGENTS.md
~~~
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

~~~