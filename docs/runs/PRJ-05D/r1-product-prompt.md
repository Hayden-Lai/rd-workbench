# PRJ-05D 第 1 轮 product 提示词（2026-12-16 02:18:16 北京时间）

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

# PRJ-05D（模板版）前端项目新建/编辑弹窗、成员管理、状态操作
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
前端 PRJ-05D：在列表页与详情页加上写操作。Element Plus 按需引入（ElDialog, ElForm, ElFormItem, ElInput, ElSelect, ElOption, ElDatePicker, ElButton, ElCheckbox, ElMessage, ElMessageBox 等），Plane 风格。

允许写：apps/web/src/views/projects/ProjectFormDialog.vue（新建）、apps/web/src/views/projects/ProjectFormDialog.spec.ts（新建）、apps/web/src/views/projects/ProjectStatusDialog.vue（新建）、apps/web/src/views/projects/ProjectStatusDialog.spec.ts（新建）、apps/web/src/views/projects/ProjectListView.vue（只加「新建项目」按钮与弹窗挂载、成功后刷新列表）、apps/web/src/views/projects/ProjectDetailView.vue（只加头部操作按钮、成员页签的添加/移除、交付物勾选、弹窗挂载、成功后刷新）、apps/web/src/api/projects.ts（只追加函数与类型）。

1. api/projects.ts 追加：createProject、updateProject、deleteProject（PRJ-02B 规格 4.x）、listMemberOptions、addProjectMember、removeProjectMember（PRJ-02C 规格 4.1/4.3/4.4）、completeProject、reopenProject（PRJ-03A）、pauseProject、resumeProject、cancelProject（PRJ-03B），请求/响应字段与各规格完全一致。
2. ProjectFormDialog：props { mode: 'create'|'edit', project?: ProjectDetail }，emit saved(project)。字段：名称（必填 1–100）、描述、难度 S/M/L/XL、优先级 P0–P3、PM（下拉，选项来自 listMemberOptions）、成员（多选，同一选项源，新建时用；编辑时不显示成员多选，成员在成员页签管理）、计划开始/结束（日期，结束不早于开始，前端校验文案「结束日期不能早于开始日期」）、交付物（多行文本，一行一条，新建时提交为字符串数组；编辑时提交按后端规格的结构）。提交中按钮 loading；后端错误用 ElMessage.error 显示后端 message，422/409 不关闭弹窗。
3. 列表页：hasPermission('project.create') 才显示「新建项目」按钮；保存成功后 ElMessage.success「项目已创建」，跳转到 /projects/:id。
4. 详情页头部按钮（仅 detail.can_manage 为 true 时显示）：编辑、按状态显示：active → 暂停、完成、取消；paused → 恢复、取消；completed → 重新打开；cancelled → 无。另有「删除」放在更多菜单（ElDropdown），用 ElMessageBox.confirm 二次确认，成功后跳回 /projects。
5. ProjectStatusDialog：props { action: 'pause'|'resume'|'complete'|'reopen'|'cancel', project }，需要原因的操作（按 PRJ-03A/03B 规格，哪些必填原因、最少几个字照规格写）显示原因输入框；resume 若后端返回 needs_manual_adjust 列表（PRJ-03B 规格），弹窗内显示这些任务的标题列表与提示「以下任务跨月或已到期，请手动调整周期」，不自动关闭，用户点「知道了」关闭。
6. 成员页签（can_manage 时）：「添加成员」按钮 → 选人 + 角色（成员/观察者）→ addProjectMember；每行「移除」→ ElMessageBox.confirm → removeProjectMember；PM 行不显示移除。后端 422 文案（例如成员还有未完成任务）直接 ElMessage.error 显示。
7. 概览页交付物：can_manage 且项目 active/paused 时每条前面是 ElCheckbox，勾选即 updateProject 提交整个 deliverables 数组，失败回滚勾选状态并提示。
8. 测试：每个新组件至少覆盖必填校验、日期校验、提交参数正确、后端错误不关闭弹窗、needs_manual_adjust 展示；列表页/详情页已有测试不得删改，只可追加用例，追加 can_manage=false 时不显示操作按钮、create 权限不足不显示新建按钮。
不准动：后端、router、menu、AppShell、client.ts。
注意：PRJ-03A/03B 的规格在参考资料里，若规格中接口路径或字段有出入，以 PRJ-02B/02C/03A/03B 各规格第 10 节修正为准。

【模板版修正】
- 详情页头部：一个主按钮（当前状态下最主要的操作，例如 active 时「完成」）+「更多」下拉放编辑、暂停/恢复、重新打开、取消、删除；删除用 confirmDanger 二次确认。列表页头部唯一主按钮「新建项目」。
- 旧大纲若写 ElMessageBox.confirm 可保留为确认方式，但优先 confirmDanger/confirmAction；任何情况下禁止 window.prompt/confirm/alert 和 ElMessageBox.prompt。
- 任务拆分由总管在审核后决定（05D1 弹窗与列表、05D2 详情操作与成员），规格中按文件分组写清。
允许写：apps/web/src/views/projects/ProjectFormDialog.vue、ProjectFormDialog.spec.ts、ProjectStatusDialog.vue、ProjectStatusDialog.spec.ts、ProjectListView.vue、ProjectListView.spec.ts（只追加）、ProjectDetailView.vue、ProjectDetailView.spec.ts（只追加）、apps/web/src/api/projects.ts（只追加）。


# 总管审核意见（必须逐条修正）
- [P2] 第 13 行「菜单、AppShell」措辞过时，改为「路由 rdw.ts、布局 layout/**」。
- [P1] 05D2 的 api 列表里漏了 updateProject（编辑项目和交付物勾选都要用），而 05D1 已追加 updateProject；写清 05D2 复用 05D1 已有的 updateProject、listMemberOptions，不重复定义。
- [P1] 拆分说明补：05D1 编辑弹窗入口在 05D2 才挂到详情页，所以 05D1 的 ProjectFormDialog 要能独立测试 edit 模式；05D1 列表页「新建项目」是该页唯一主按钮。

# 上一版规格
# PRJ-05D 前端项目写操作规格（模板版）

## 1 目标与范围

本任务在项目列表页与详情页加上写操作，包含：

1. `apps/web/src/api/projects.ts` 追加写接口函数与类型。
2. 新建 `ProjectFormDialog.vue`：新建/编辑项目弹窗。
3. 新建 `ProjectStatusDialog.vue`：暂停/恢复/完成/重开/取消状态操作弹窗。
4. 列表页 `ProjectListView.vue`：加「新建项目」按钮与弹窗挂载，成功后刷新并跳转。
5. 详情页 `ProjectDetailView.vue`：头部操作按钮（主按钮 + 更多下拉）、成员页签添加/移除、交付物勾选、弹窗挂载、成功后刷新。

**不在本任务内**：后端接口、路由、菜单、AppShell、client.ts、其他页面。

**口径（不得改）**：
- 页面渲染在模板布局 `apps/web/src/layout` 内，页面本身不做外壳。
- 风格与 `SupportDetailView.vue`、`TaskDetailView.vue`、`TeamPlanView.vue` 一致：中性灰底、白卡片 `plane-card` + 1px 细边框、圆角、无阴影、主色靛蓝（`--accent`）；颜色、间距只用 CSS 变量。
- 按钮：每个区域只有一个主按钮（`type="primary"`）；次要操作放 `el-dropdown`「更多」菜单；危险操作红色并二次确认；无权限按钮用 `v-if` 隐藏。
- 确认弹窗统一用 `apps/web/src/utils/confirm.ts` 的 `confirmDanger` / `confirmAction`；需要填内容的用 `el-dialog` + `el-form`。禁止 `window.prompt` / `window.confirm` / `window.alert` / `ElMessageBox.prompt`。
- 所有 HTTP 只经 `apps/web/src/api/*.ts`（`client.ts` 的 `get/post/patch/put/del`）。后端字段 snake_case，前端项目模块 `api/projects.ts` 直接用 snake_case 字段名，数字字段 `Number()` 归一化。
- 销售没有 `project.view`，菜单不显示项目，直接访问 `/projects` 进 403；销售任何页面不出现个人分数。
- 测试：vitest + @vue/test-utils + jsdom，mount 时 `global.plugins` 加 ElementPlus；`el-dialog` 会 teleport 到 body，用 `attachTo: document.body` 并从 `document.body` 查元素；不得 stub Teleport，不得 skip/only/todo；已有用例名不得删除。
- 不要用 `any` / `@ts-ignore` / `v-html`。

**任务拆分**（总管已定）：
- **05D1**：`ProjectFormDialog.vue` + `ProjectFormDialog.spec.ts` + `ProjectListView.vue`（只加新建按钮与弹窗挂载）+ `ProjectListView.spec.ts`（只追加）+ `api/projects.ts`（追加 createProject、updateProject、listMemberOptions 及类型）。
- **05D2**：`ProjectStatusDialog.vue` + `ProjectStatusDialog.spec.ts` + `ProjectDetailView.vue`（头部操作、成员管理、交付物勾选、弹窗挂载）+ `ProjectDetailView.spec.ts`（只追加）+ `api/projects.ts`（追加 deleteProject、addProjectMember、removeProjectMember、completeProject、reopenProject、pauseProject、resumeProject、cancelProject 及类型）。

---

## 2 要改/新建的文件清单

| 文件 | 操作 | 说明 |
|---|---|---|
| `apps/web/src/api/projects.ts` | 修改（只追加） | 追加 11 个函数与类型定义，不改动已有导出 |
| `apps/web/src/views/projects/ProjectFormDialog.vue` | 新建 | 新建/编辑项目弹窗 |
| `apps/web/src/views/projects/ProjectFormDialog.spec.ts` | 新建 | 弹窗组件测试 |
| `apps/web/src/views/projects/ProjectStatusDialog.vue` | 新建 | 状态操作弹窗 |
| `apps/web/src/views/projects/ProjectStatusDialog.spec.ts` | 新建 | 状态弹窗测试 |
| `apps/web/src/views/projects/ProjectListView.vue` | 修改（只加） | 加「新建项目」按钮与弹窗挂载、成功后刷新列表 |
| `apps/web/src/views/projects/ProjectListView.spec.ts` | 修改（只追加） | 追加新建按钮权限与弹窗用例 |
| `apps/web/src/views/projects/ProjectDetailView.vue` | 修改（只加） | 头部操作按钮、成员页签添加/移除、交付物勾选、弹窗挂载、成功后刷新 |
| `apps/web/src/views/projects/ProjectDetailView.spec.ts` | 修改（只追加） | 追加 can_manage=false 不显示操作按钮等用例 |

**明确不准动的文件**：
- `apps/api/` 下所有文件
- `apps/web/src/router/` 下所有文件
- `apps/web/src/layout/` 下所有文件
- `apps/web/src/api/client.ts`
- `apps/web/src/utils/confirm.ts`
- `apps/web/src/stores/` 下所有文件
- `apps/web/src/composables/` 下所有文件
- `packages/shared/` 下所有文件
- 已有测试文件中已有用例（不得删除、不得修改）

---

## 3 现有代码原文摘录

### 3.1 路由条目写法（出处：`apps/web/src/router/modules/rdw.ts`）

项目路由已存在（本任务不改路由），照抄现有详情页路由写法供参考：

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

### 3.2 详情页头部「更多」下拉写法（出处：`apps/web/src/views/TaskDetailView.vue` 第 546–552 行）

```vue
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
```

### 3.3 详情页左正文 + 右侧属性面板布局（出处：`apps/web/src/views/support/SupportDetailView.vue`）

```vue
      <div class="support-detail-grid">
        <div class="support-detail-main">
          <section class="plane-card">
            <h2>基本信息</h2>
            <dl class="support-fields">
              <div>
                <dt>客户</dt>
                <dd>{{ ticket.customer }}</dd>
              </div>
            </dl>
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
            </dl>
          </section>
        </aside>
      </div>
```

对应样式（出处：`apps/web/src/views/support/SupportDetailView.vue`）：

```css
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
```

### 3.4 确认弹窗工具函数（出处：`apps/web/src/utils/confirm.ts`）

```typescript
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

其中 `ConfirmOptions`：

```typescript
interface ConfirmOptions {
  title?: string;
  confirmText?: string;
  cancelText?: string;
}
```

### 3.5 HTTP 客户端函数签名（出处：`apps/web/src/api/client.ts`）

```typescript
export function get<T>(path: string, options?: RequestOptions): Promise<T> {
  return request<T>('GET', path, options);
}

export function post<T>(path: string, options?: RequestOptions): Promise<T> {
  return request<T>('POST', path, options);
}

export function put<T>(path: string, options?: RequestOptions): Promise<T> {
  return request<T>('PUT', path, options);
}

export function patch<T>(path: string, options?: RequestOptions): Promise<T> {
  return request<T>('PATCH', path, options);
}

export function del<T>(path: string, options?: RequestOptions): Promise<T> {
  return request<T>('DELETE', path, options);
}
```

`RequestOptions`：

```typescript
export interface RequestOptions {
  query?: Record<string, string | number | boolean | undefined | null>;
  body?: unknown;
  signal?: AbortSignal;
}
```

`ApiError`：

```typescript
export class ApiError extends Error {
  readonly code: string;
  readonly status: number;
  readonly details: Record<string, unknown> | undefined;
  readonly requestId: string | undefined;
}
```

### 3.6 权限判断写法（出处：`apps/web/src/views/support/SupportDetailView.vue`）

```typescript
import { usePermission } from '../../composables/usePermission';
import { useSessionStore } from '../../stores/session';

const sessionStore = useSessionStore();
const { hasPermission } = usePermission();

const canView = computed(() => hasPermission('support.view'));
```

### 3.7 错误消息提取写法（出处：`apps/web/src/views/support/SupportDetailView.vue`）

```typescript
function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载支持单失败，请稍后重试';
}
```

### 3.8 操作执行与刷新写法（出处：`apps/web/src/views/support/SupportDetailView.vue`）

```typescript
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
```

### 3.9 弹窗表单写法（出处：`apps/web/src/components/support/SupportActions.vue`）

```vue
    <ElDialog
      v-model="dialogVisible"
      :title="dialogTitle"
      width="480px"
      destroy-on-close
    >
      <ElForm label-position="top" @submit.prevent>
        <ElFormItem v-if="dialogType === 'evaluate'" label="档位">
          <ElSelect v-model="selectedTier" placeholder="请选择档位">
            <ElOption
              v-for="tier in TIER_OPTIONS"
              :key="tier"
              :label="tier"
              :value="tier"
            />
          </ElSelect>
        </ElFormItem>

        <ElFormItem
          v-else-if="dialogType === 'reject'"
          label="驳回原因"
          required
        >
          <ElInput
            v-model="rejectReason"
            type="textarea"
            :rows="4"
            placeholder="请输入驳回原因"
          />
        </ElFormItem>
      </ElForm>

      <template #footer>
        <ElButton @click="dialogVisible = false">取消</ElButton>
        <ElButton
          :type="dialogConfirmType"
          :disabled="dialogConfirmDisabled"
          @click="handleDialogConfirm"
        >
          确定
        </ElButton>
      </template>
    </ElDialog>
```

### 3.10 日期选择器写法（出处：`apps/web/src/views/TaskDetailView.vue`）

```vue
            <el-date-picker
              v-model="blockFollowUp"
              type="date"
              value-format="YYYY-MM-DD"
              placeholder="选择日期"
              style="width: 100%"
            />
```

### 3.11 月份选择器写法（出处：`apps/web/src/views/TeamPlanView.vue`）

```vue
        <el-date-picker
          v-model="month"
          type="month"
          value-format="YYYY-MM"
          format="YYYY-MM"
          :clearable="false"
          @change="handleMonthChange"
        />
```

---

## 4 接口与数据定义

### 4.1 后端接口汇总（以 PRJ-02B/02C/03A/03B 规格为准）

| 接口 | 方法 | 路径 | 权限 |
|---|---|---|---|
| 新建项目 | POST | `/projects` | `project.create` |
| 编辑项目 | PATCH | `/projects/:id` | `can_manage` |
| 删除项目 | DELETE | `/projects/:id` | `project.delete` + `can_manage` |
| 成员选项 | GET | `/projects/member-options` | `project.view` |
| 添加成员 | POST | `/projects/:id/members` | `can_manage` |
| 移除成员 | DELETE | `/projects/:id/members/:userId` | `can_manage` |
| 完成项目 | POST | `/projects/:id/complete` | `can_manage` |
| 重开项目 | POST | `/projects/:id/reopen` | `can_manage` |
| 暂停项目 | POST | `/projects/:id/pause` | `can_manage` |
| 恢复项目 | POST | `/projects/:id/resume` | `can_manage` |
| 取消项目 | POST | `/projects/:id/cancel` | `can_manage` |

### 4.2 请求/响应示例

#### POST /projects（新建）

请求：

```json
{
  "name": "研发工作台",
  "description": "研发工作台项目",
  "difficulty": "M",
  "priority": "P2",
  "pm_id": 10,
  "member_ids": [11, 12],
  "deliverables": ["需求文档", "接口文档"]
}
```

响应 201：同 `GET /projects/:id` 详情结构（见 PRJ-02A 4.2）。

错误：

| 错误码 | HTTP 状态 | 中文文案 |
|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 |
| `VALIDATION_FAILED` | 400 | 成员只能是研发角色，销售不能加入项目 |
| `CONFLICT_DUPLICATE` | 409 | 项目编号已存在 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 |

#### PATCH /projects/:id（编辑）

请求：

```json
{
  "name": "研发工作台二期",
  "deliverables": [
    { "text": "需求文档", "done": true },
    { "text": "接口文档", "done": false }
  ],
  "pm_id": 12
}
```

响应 200：同 `GET /projects/:id` 详情结构。

错误：

| 错误码 | HTTP 状态 | 中文文案 |
|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 |
| `VALIDATION_FAILED` | 400 | 成员只能是研发角色，销售不能加入项目 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 |
| `NOT_FOUND` | 404 | 项目不存在 |
| `RULE_TASK_STATE_INVALID` | 422 | 项目已结束，不能修改 |

#### DELETE /projects/:id（删除）

响应 204：无 body。

错误：

| 错误码 | HTTP 状态 | 中文文案 |
|---|---|---|
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 |
| `NOT_FOUND` | 404 | 项目不存在 |
| `RULE_TASK_STATE_INVALID` | 422 | 项目还有未取消的任务，不能删除 |

#### GET /projects/member-options（成员选项）

响应 200：

```json
{
  "items": [
    { "id": 10, "display_name": "张三" },
    { "id": 11, "display_name": "李四" }
  ]
}
```

#### POST /projects/:id/members（添加成员）

请求：

```json
{
  "user_id": 11,
  "member_role": "member"
}
```

响应 201：

```json
{
  "project_id": 1,
  "user_id": 11,
  "display_name": "李四",
  "member_role": "member",
  "joined_at": "2025-01-01T00:00:00.000Z"
}
```

错误：

| 错误码 | HTTP 状态 | 中文文案 |
|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 |
| `VALIDATION_FAILED` | 400 | 成员只能是研发角色，销售不能加入项目 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 |
| `NOT_FOUND` | 404 | 项目不存在 |
| `CONFLICT_DUPLICATE` | 409 | 已经是项目成员 |
| `RULE_TASK_STATE_INVALID` | 422 | 项目已结束，不能修改 |

#### DELETE /projects/:id/members/:userId（移除成员）

响应 204：无 body。

错误：

| 错误码 | HTTP 状态 | 中文文案 |
|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 |
| `NOT_FOUND` | 404 | 项目不存在 |
| `NOT_FOUND` | 404 | 成员不存在 |
| `RULE_TASK_STATE_INVALID` | 422 | 请先转交 PM |
| `RULE_TASK_STATE_INVALID` | 422 | 该成员还有未完成的项目任务 |

#### POST /projects/:id/complete（完成）

请求：

```json
{
  "reason": "所有任务已验收，交付物已确认"
}
```

响应 200：同 `GET /projects/:id` 详情结构，`status` 为 `completed`。

错误：

| 错误码 | HTTP 状态 | 中文文案 |
|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 |
| `NOT_FOUND` | 404 | 项目不存在 |
| `RULE_TASK_STATE_INVALID` | 422 | 只有进行中的项目可以完成 |
| `RULE_TASK_STATE_INVALID` | 422 | 项目没有任务，不能完成，只能取消 |
| `RULE_TASK_STATE_INVALID` | 422 | 还有 N 个任务未验收 |
| `RULE_TASK_STATE_INVALID` | 422 | 交付 DoD 还有 N 项未勾选 |

#### POST /projects/:id/reopen（重开）

请求：

```json
{
  "reason": "有任务被申诉推翻，需要重新处理"
}
```

响应 200：同 `GET /projects/:id` 详情结构，`status` 为 `active`。

错误：

| 错误码 | HTTP 状态 | 中文文案 |
|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 |
| `RULE_REASON_REQUIRED` | 422 | 必须填写原因 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 |
| `NOT_FOUND` | 404 | 项目不存在 |
| `RULE_TASK_STATE_INVALID` | 422 | 只有已完成的项目可以重开 |

#### POST /projects/:id/pause（暂停）

请求：

```json
{
  "reason": "客户项目暂停，等待硬件到位"
}
```

响应 200：同 `GET /projects/:id` 详情结构，`status` 为 `paused`。

错误：

| 错误码 | HTTP 状态 | 中文文案 |
|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 |
| `RULE_REASON_REQUIRED` | 422 | 必须填写原因 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 |
| `NOT_FOUND` | 404 | 项目不存在 |
| `RULE_TASK_STATE_INVALID` | 422 | 只有进行中的项目可以暂停 |

#### POST /projects/:id/resume（恢复）

请求：

```json
{
  "reason": "硬件已到位，恢复项目"
}
```

响应 200：

```json
{
  "project": {
    "id": 1,
    "code": "PRJ-001",
    "name": "研发工作台",
    "status": "active",
    "paused_at": null,
    "can_manage": true
  },
  "shifted_task_ids": [100, 101],
  "needs_manual_adjust": [102],
  "shift_workdays": 3
}
```

错误：

| 错误码 | HTTP 状态 | 中文文案 |
|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 |
| `RULE_REASON_REQUIRED` | 422 | 必须填写原因 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 |
| `NOT_FOUND` | 404 | 项目不存在 |
| `RULE_TASK_STATE_INVALID` | 422 | 只有已暂停的项目可以恢复 |

#### POST /projects/:id/cancel（取消）

请求：

```json
{
  "reason": "项目终止"
}
```

响应 200：

```json
{
  "project": {
    "id": 1,
    "code": "PRJ-001",
    "name": "研发工作台",
    "status": "cancelled",
    "can_manage": true
  },
  "cancelled_task_ids": [100, 101, 102]
}
```

错误：

| 错误码 | HTTP 状态 | 中文文案 |
|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 |
| `RULE_REASON_REQUIRED` | 422 | 必须填写原因 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 |
| `NOT_FOUND` | 404 | 项目不存在 |
| `RULE_TASK_STATE_INVALID` | 422 | 项目已结束 |

### 4.3 前端函数签名（`apps/web/src/api/projects.ts` 追加）

```typescript
// ===== 类型定义 =====

export interface ProjectSummary {
  id: number;
  code: string;
  name: string;
  description: string;
  difficulty: 'S' | 'M' | 'L' | 'XL';
  priority: 'P0' | 'P1' | 'P2' | 'P3';
  status: 'active' | 'paused' | 'completed' | 'cancelled';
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

export interface ProjectDeliverable {
  text: string;
  done: boolean;
}

export interface ProjectMember {
  user_id: number;
  display_name: string;
  member_role: 'member' | 'observer';
  is_pm: boolean;
  open_task_count: number;
}

export interface ProjectDetail extends ProjectSummary {
  deliverables: ProjectDeliverable[];
  paused_at: string | null;
  created_at: string;
  members: ProjectMember[];
}

export interface MemberOption {
  id: number;
  display_name: string;
}

export interface ProjectCreatePayload {
  name: string;
  description?: string;
  difficulty?: 'S' | 'M' | 'L' | 'XL';
  priority?: 'P0' | 'P1' | 'P2' | 'P3';
  pm_id: number;
  member_ids?: number[];
  deliverables?: string[];
}

export interface ProjectUpdatePayload {
  name?: string;
  description?: string;
  difficulty?: 'S' | 'M' | 'L' | 'XL';
  priority?: 'P0' | 'P1' | 'P2' | 'P3';
  deliverables?: ProjectDeliverable[];
  pm_id?: number;
}

export interface AddProjectMemberPayload {
  user_id: number;
  member_role?: 'member' | 'observer';
}

export interface ProjectStatusResult {
  project: ProjectDetail;
  shifted_task_ids?: number[];
  needs_manual_adjust?: number[];
  shift_workdays?: number;
  cancelled_task_ids?: number[];
}

// ===== 函数 =====

export async function createProject(
  payload: ProjectCreatePayload,
): Promise<ProjectDetail>;

export async function updateProject(
  id: number,
  payload: ProjectUpdatePayload,
): Promise<ProjectDetail>;

export async function deleteProject(id: number): Promise<void>;

export async function listMemberOptions(): Promise<MemberOption[]>;

export async function addProjectMember(
  id: number,
  payload: AddProjectMemberPayload,
): Promise<ProjectDetail>;

export async function removeProjectMember(
  id: number,
  userId: number,
): Promise<void>;

export async function completeProject(
  id: number,
  reason?: string,
): Promise<ProjectDetail>;

export async function reopenProject(
  id: number,
  reason: string,
): Promise<ProjectDetail>;

export async function pauseProject(
  id: number,
  reason: string,
): Promise<ProjectDetail>;

export async function resumeProject(
  id: number,
  reason: string,
): Promise<ProjectStatusResult>;

export async function cancelProject(
  id: number,
  reason: string,
): Promise<ProjectStatusResult>;
```

**实现要点**：
- `listMemberOptions` 调用 `get<{ items: MemberOption[] }>('/projects/member-options')`，返回 `result.items`。
- `deleteProject` 调用 `del<void>(`/projects/${id}`)`。
- `removeProjectMember` 调用 `del<void>(`/projects/${id}/members/${userId}`)`。
- 其余函数用 `post` / `patch`，路径分别为 `/projects`、`/projects/${id}`、`/projects/${id}/members`、`/projects/${id}/complete`、`/projects/${id}/reopen`、`/projects/${id}/pause`、`/projects/${id}/resume`、`/projects/${id}/cancel`。
- 数字字段（`id`、`pm_id`、`user_id`、`member_count`、`task_total`、`task_accepted`、`progress`、`open_task_count`）用 `Number()` 归一化。
- 不得修改 `api/projects.ts` 中已有导出。

---

## 5 页面结构与交互

### 5.1 ProjectFormDialog.vue（新建/编辑弹窗）

**Props**：

```typescript
const props = withDefaults(
  defineProps<{
    mode: 'create' | 'edit';
    project?: ProjectDetail | null;
  }>(),
  { project: null },
);
```

**Emits**：

```typescript
type ProjectFormDialogEmits = {
  (e: 'saved', project: ProjectDetail): void;
  (e: 'cancel'): void;
};
```

**表单字段**：

| 字段 | 组件 | 必填 | 校验规则 | 新建时显示 | 编辑时显示 |
|---|---|---|---|---|---|
| 名称 | `ElInput` | 是 | 去首尾空格后 1–100 字 | ✅ | ✅ |
| 描述 | `ElInput` type=textarea | 否 | ≤2000 字 | ✅ | ✅ |
| 难度 | `ElSelect` | 否 | S/M/L/XL，默认 M | ✅ | ✅ |
| 优先级 | `ElSelect` | 否 | P0/P1/P2/P3，默认 P2 | ✅ | ✅ |
| PM | `ElSelect` | 是 | 选项来自 `listMemberOptions` | ✅ | ✅ |
| 成员 | `ElSelect` multiple | 否 | 同一选项源 | ✅ | ❌（编辑时成员在成员页签管理） |
| 计划开始 | `ElDatePicker` type=date | 否 | 结束不早于开始 | ✅ | ✅ |
| 计划结束 | `ElDatePicker` type=date | 否 | 结束不早于开始 | ✅ | ✅ |
| 交付物 | `ElInput` type=textarea | 否 | 一行一条 | ✅ | ✅ |

**交互流程**：

1. 打开弹窗（`mode='create'`）：所有字段为空/默认值；PM 选项从 `listMemberOptions` 加载。
2. 打开弹窗（`mode='edit'`）：从 `props.project` 回填所有字段；交付物 textarea 显示为每行一个 `text`（`done` 状态不显示在 textarea 中，编辑时提交按后端规格结构）。
3. 用户填写表单，点「确定」：
   - 前端校验：名称必填且 1–100 字；结束日期不早于开始日期（文案「结束日期不能早于开始日期」）。
   - 校验通过后 `submitting = true`，按钮 loading。
   - 新建：调用 `createProject`，payload 中 `deliverables` 为字符串数组（按行拆分，去空行）。
   - 编辑：调用 `updateProject`，payload 中 `deliverables` 为 `[{text, done}]` 数组（保留原有 `done` 状态，只更新 `text`；若 textarea 中删除了某行，则从数组中移除对应项）。
   - 成功：`ElMessage.success`（新建「项目已创建」，编辑「项目已更新」），emit `saved(project)`，关闭弹窗。
   - 失败：`ElMessage.error` 显示后端 `message`；422/409 不关闭弹窗。
4. 点「取消」：emit `cancel`，关闭弹窗。

**输入输出示例**：

| 用户操作 | 界面结果 |
|---|---|
| 新建模式打开弹窗，不填名称点确定 | 显示「请输入项目名称」，不提交 |
| 新建模式填名称「测试项目」，选 PM 张三，点确定 | 提交成功，ElMessage「项目已创建」，弹窗关闭，emit saved |
| 新建模式填名称「测试项目」，选 PM 张三，开始日期 2025-03-01，结束日期 2025-02-01，点确定 | 显示「结束日期不能早于开始日期」，不提交 |
| 编辑模式打开弹窗，修改名称为「测试项目二期」，点确定 | 提交成功，ElMessage「项目已更新」，弹窗关闭，emit saved |
| 编辑模式提交时后端返回 422「项目已结束，不能修改」 | ElMessage.error 显示该文案，弹窗不关闭 |
| 编辑模式提交时后端返回 409「项目编号已存在」 | ElMessage.error 显示该文案，弹窗不关闭 |

### 5.2 ProjectStatusDialog.vue（状态操作弹窗）

**Props**：

```typescript
const props = defineProps<{
  action: 'pause' | 'resume' | 'complete' | 'reopen' | 'cancel';
  project: ProjectDetail;
}>();
```

**Emits**：

```typescript
type ProjectStatusDialogEmits = {
  (e: 'done', result?: ProjectStatusResult): void;
  (e: 'cancel'): void;
};
```

**原因必填规则**（按 PRJ-03A/03B 规格）：

| action | 原因必填 | 最少字数 | 默认值 |
|---|---|---|---|
| `pause` | 是 | 2 | — |
| `resume` | 是 | 2 | — |
| `complete` | 否 | 2（若填） | 「项目完成」 |
| `reopen` | 是 | 2 | — |
| `cancel` | 是 | 2 | — |

**交互流程**：

1. 打开弹窗：根据 `action` 显示标题（暂停项目/恢复项目/完成项目/重新打开项目/取消项目）和原因输入框（`complete` 时原因选填，其余必填）。
2. 用户填写原因，点「确定」：
   - 必填原因校验：去首尾空格后 <2 字 → 显示「必须填写原因」，不提交。
   - 调用对应 API 函数。
   - 成功：
     - `resume` 且 `needs_manual_adjust` 非空：弹窗内显示这些任务的标题列表与提示「以下任务跨月或已到期，请手动调整周期」，不自动关闭，用户点「知道了」关闭。
     - 其他：`ElMessage.success`（暂停「项目已暂停」、恢复「项目已恢复」、完成「项目已完成」、重开「项目已重新打开」、取消「项目已取消」），emit `done(result)`，关闭弹窗。
   - 失败：`ElMessage.error` 显示后端 `message`，弹窗不关闭。
3. 点「取消」：emit `cancel`，关闭弹窗。

**输入输出示例**：

| 用户操作 | 界面结果 |
|---|---|
| 暂停弹窗打开，原因填「a」，点确定 | 显示「必须填写原因」，不提交 |
| 暂停弹窗打开，原因填「客户项目暂停」，点确定 | 提交成功，ElMessage「项目已暂停」，弹窗关闭，emit done |
| 恢复弹窗打开，原因填「硬件已到位」，点确定，后端返回 needs_manual_adjust=[102] | 弹窗内显示任务标题列表与提示，不自动关闭，点「知道了」关闭 |
| 完成弹窗打开，不填原因，点确定 | 提交成功（reason 默认「项目完成」），ElMessage「项目已完成」，弹窗关闭 |
| 取消弹窗打开，原因填「项目终止」，点确定 | 提交成功，ElMessage「项目已取消」，弹窗关闭 |

### 5.3 ProjectListView.vue（列表页，只加新建按钮与弹窗挂载）

**改动**：
- 头部区域加「新建项目」按钮，`v-if="hasPermission('project.create')"`，`type="primary"`。
- 挂载 `ProjectFormDialog`，`mode="create"`。
- 保存成功后：`ElMessage.success('项目已创建')`，跳转到 `/projects/:id`（用 `router.push`）。

**输入输出示例**：

| 用户操作 | 界面结果 |
|---|---|
| 有 `project.create` 权限的用户打开列表页 | 看到「新建项目」按钮 |
| 无 `project.create` 权限的用户打开列表页 | 看不到「新建项目」按钮 |
| 点「新建项目」 | 打开 ProjectFormDialog（create 模式） |
| 弹窗保存成功 | ElMessage「项目已创建」，跳转到 `/projects/:id` |

### 5.4 ProjectDetailView.vue（详情页，头部操作、成员管理、交付物勾选）

**头部按钮**（仅 `detail.can_manage === true` 时显示）：

| 项目状态 | 主按钮 | 更多菜单 |
|---|---|---|
| `active` | 完成 | 编辑、暂停、取消、删除 |
| `paused` | 恢复 | 编辑、取消、删除 |
| `completed` | 重新打开 | 编辑、删除 |
| `cancelled` | 无 | 删除 |

- 主按钮：`type="primary"`，点击打开对应 `ProjectStatusDialog`。
- 更多菜单：`el-dropdown` trigger="click"，按钮 `size="small"` `:icon="MoreFilled"` 文案「更多」。
- 编辑：打开 `ProjectFormDialog`（`mode="edit"`）。
- 暂停/恢复/完成/重开/取消：打开 `ProjectStatusDialog`。
- 删除：`confirmDanger('确认删除该项目？删除后项目将不可见，此操作不可撤销。', { title: '删除项目', confirmText: '删除' })`，确认后调用 `deleteProject`，成功后 `ElMessage.success('项目已删除')`，跳转 `/projects`。

**成员页签**（`can_manage` 时）：
- 「添加成员」按钮：打开 `el-dialog`，内含 `ElSelect`（选人，选项来自 `listMemberOptions`，排除已是成员的用户）+ `ElSelect`（角色：成员/观察者，默认成员）。
- 确定后调用 `addProjectMember`，成功后 `ElMessage.success('成员已添加')`，刷新详情。
- 每行「移除」按钮（PM 行不显示）：`confirmDanger('确认移除成员「张三」吗？', { title: '移除成员', confirmText: '移除' })`，确认后调用 `removeProjectMember`，成功后 `ElMessage.success('成员已移除')`，刷新详情。
- 后端 422 文案（例如「该成员还有未完成的项目任务」）直接 `ElMessage.error` 显示。

**概览页交付物**（`can_manage` 且项目 `active`/`paused` 时）：
- 每条交付物前面是 `ElCheckbox`，绑定 `done` 状态。
- 勾选/取消勾选即调用 `updateProject` 提交整个 `deliverables` 数组。
- 失败回滚勾选状态并 `ElMessage.error` 提示。

**输入输出示例**：

| 用户操作 | 界面结果 |
|---|---|
| `can_manage=true` 且项目 active 的用户打开详情页 | 看到主按钮「完成」和「更多」菜单（编辑、暂停、取消、删除） |
| `can_manage=false` 的用户打开详情页 | 看不到任何操作按钮 |
| 点「完成」 | 打开 ProjectStatusDialog（complete 模式） |
| 点「更多」→「暂停」 | 打开 ProjectStatusDialog（pause 模式） |
| 点「更多」→「删除」 | 弹出 confirmDanger 确认框，确认后调用 deleteProject，成功后跳转 /projects |
| 成员页签点「添加成员」 | 打开添加成员弹窗 |
| 添加成员弹窗选人+角色，点确定 | 调用 addProjectMember，成功后 ElMessage「成员已添加」，刷新详情 |
| 成员行点「移除」 | 弹出 confirmDanger 确认框，确认后调用 removeProjectMember，成功后 ElMessage「成员已移除」，刷新详情 |
| 交付物勾选/取消勾选 | 调用 updateProject 提交整个 deliverables 数组，失败回滚勾选状态并提示 |

---

## 6 边界情况和权限矩阵

### 6.1 权限矩阵

| 角色 | project.view | project.create | project.edit | project.delete | 列表页新建按钮 | 详情页操作按钮 | 成员管理 | 交付物勾选 |
|---|---|---|---|---|---|---|---|---|
| 销售 | ❌ | ❌ | ❌ | ❌ | 不显示（403） | 不显示（403） | 不显示 | 不显示 |
| 工程师（PM） | ✅ | ❌ | ❌ | ❌ | 不显示 | 显示（can_manage=true） | 显示 | 显示 |
| 工程师（member） | ✅ | ❌ | ❌ | ❌ | 不显示 | 不显示（can_manage=false） | 不显示 | 不显示 |
| 工程师（observer） | ✅ | ❌ | ❌ | ❌ | 不显示 | 不显示（can_manage=false） | 不显示 | 不显示 |
| 组长 | ✅ | ❌ | ❌ | ❌ | 不显示 | 不显示（can_manage=false，除非是 PM） | 不显示 | 不显示 |
| 经理 | ✅ | ✅ | ✅ | ✅ | 显示 | 显示（can_manage=true） | 显示 | 显示 |
| BOSS | ✅ | ✅ | ✅ | ✅ | 显示 | 显示（can_manage=true） | 显示 | 显示 |
| 本项目 PM（产品经理） | ✅ | 视配置 | 视配置 | 视配置 | 视配置 | 显示（can_manage=true） | 显示 | 显示 |

**说明**：
- 前端隐藏不等于安全，后端独立鉴权。
- `can_manage` 来自详情接口返回，前端不自行计算。
- 销售直接访问 `/projects` 进 403（路由守卫处理），页面不渲染。

### 6.2 边界情况

| 场景 | 处理 |
|---|---|
| 新建弹窗打开时 `listMemberOptions` 请求失败 | PM 下拉为空，显示空状态；用户可关闭弹窗重试 |
| 新建弹窗提交时后端返回 409（编号重复） | ElMessage.error 显示后端 message，弹窗不关闭 |
| 编辑弹窗提交时后端返回 422（项目已结束） | ElMessage.error 显示后端 message，弹窗不关闭 |
| 编辑弹窗打开时项目已 completed/cancelled | 弹窗仍可打开，但提交会失败；详情页头部按钮已按状态隐藏编辑 |
| 状态弹窗提交时后端返回 422（状态不允许） | ElMessage.error 显示后端 message，弹窗不关闭 |
| resume 返回 needs_manual_adjust 非空 | 弹窗内显示任务标题列表与提示，不自动关闭，点「知道了」关闭 |
| 删除项目时后端返回 422（还有未取消任务） | ElMessage.error 显示后端 message |
| 移除成员时后端返回 422（还有未完成任务） | ElMessage.error 显示后端 message |
| 交付物勾选提交失败 | 回滚勾选状态，ElMessage.error 提示 |
| 成员选项为空 | 添加成员弹窗下拉为空，显示空状态 |
| 添加成员时目标用户已是成员 | 后端返回 409，ElMessage.error 显示「已经是项目成员」 |
| 添加成员时项目已结束 | 后端返回 422，ElMessage.error 显示「项目已结束，不能修改」 |

---

## 7 必须新增的测试用例清单

### 7.1 ProjectFormDialog.spec.ts（新建）

`describe('ProjectFormDialog')`

前置：mock `@/api/projects` 的 `listMemberOptions`、`createProject`、`updateProject`；mock `element-plus` 的 `ElMessage`。

| # | describe/it 名称 | 前置数据 | 断言 |
|---|---|---|---|
| 1 | `create 模式必填校验：名称为空不提交` | mode='create'，不填名称点确定 | `createProject` 未被调用；显示「请输入项目名称」 |
| 2 | `create 模式日期校验：结束早于开始不提交` | mode='create'，填名称，开始 2025-03-01，结束 2025-02-01，点确定 | `createProject` 未被调用；显示「结束日期不能早于开始日期」 |
| 3 | `create 模式提交参数正确` | mode='create'，填名称「测试项目」、PM 10、成员 [11,12]、交付物「a\nb」，点确定 | `createProject` 被调用，参数含 `name:'测试项目'`、`pm_id:10`、`member_ids:[11,12]`、`deliverables:['a','b']` |
| 4 | `create 模式后端 422 不关闭弹窗` | mode='create'，mock createProject reject ApiError(422)，点确定 | 弹窗仍可见；ElMessage.error 被调用 |
| 5 | `create 模式后端 409 不关闭弹窗` | mode='create'，mock createProject reject ApiError(409)，点确定 | 弹窗仍可见；ElMessage.error 被调用 |
| 6 | `edit 模式回填字段` | mode='edit'，project 有 name/difficulty/priority/pm_id/deliverables | 表单字段值正确回填 |
| 7 | `edit 模式提交 deliverables 结构正确` | mode='edit'，project.deliverables=[{text:'a',done:true},{text:'b',done:false}]，修改 textarea 为「a\nc」，点确定 | `updateProject` 被调用，`deliverables` 为 `[{text:'a',done:true},{text:'c',done:false}]` |
| 8 | `edit 模式后端 422 不关闭弹窗` | mode='edit'，mock updateProject reject ApiError(422)，点确定 | 弹窗仍可见；ElMessage.error 被调用 |

### 7.2 ProjectStatusDialog.spec.ts（新建）

`describe('ProjectStatusDialog')`

前置：mock `@/api/projects` 的 `pauseProject`、`resumeProject`、`completeProject`、`reopenProject`、`cancelProject`；mock `element-plus` 的 `ElMessage`。

| # | describe/it 名称 | 前置数据 | 断言 |
|---|---|---|---|
| 1 | `pause 原因必填校验：过短不提交` | action='pause'，原因填「a」，点确定 | `pauseProject` 未被调用；显示「必须填写原因」 |
| 2 | `pause 提交参数正确` | action='pause'，原因填「客户项目暂停」，点确定 | `pauseProject` 被调用，参数含 `reason:'客户项目暂停'` |
| 3 | `complete 原因选填默认值` | action='complete'，不填原因，点确定 | `completeProject` 被调用，参数含 `reason:'项目完成'` |
| 4 | `reopen 原因必填校验：过短不提交` | action='reopen'，原因填「a」，点确定 | `reopenProject` 未被调用；显示「必须填写原因」 |
| 5 | `resume needs_manual_adjust 展示` | action='resume'，mock resumeProject resolve `{project, needs_manual_adjust:[102], shifted_task_ids:[]}`，原因填「恢复项目」，点确定 | 弹窗内显示「以下任务跨月或已到期，请手动调整周期」；弹窗不自动关闭 |
| 6 | `resume needs_manual_adjust 点知道了关闭` | 同上，点「知道了」 | 弹窗关闭；emit done 被调用 |
| 7 | `后端 422 不关闭弹窗` | action='pause'，mock pauseProject reject ApiError(422)，原因填「客户项目暂停」，点确定 | 弹窗仍可见；ElMessage.error 被调用 |

### 7.3 ProjectListView.spec.ts（只追加）

`describe('ProjectListView')` 追加：

| # | describe/it 名称 | 前置数据 | 断言 |
|---|---|---|---|
| 1 | `有 project.create 权限显示新建按钮` | mock usePermission hasPermission('project.create')=true | 页面显示「新建项目」按钮 |
| 2 | `无 project.create 权限不显示新建按钮` | mock usePermission hasPermission('project.create')=false | 页面不显示「新建项目」按钮 |
| 3 | `点新建项目打开弹窗` | 有 project.create 权限，点「新建项目」 | ProjectFormDialog 可见（mode='create'） |
| 4 | `弹窗保存成功后跳转详情页` | 有 project.create 权限，mock createProject resolve，弹窗 emit saved | router.push 被调用，路径为 `/projects/:id` |

### 7.4 ProjectDetailView.spec.ts（只追加）

`describe('ProjectDetailView')` 追加：

| # | describe/it 名称 | 前置数据 | 断言 |
|---|---|---|---|
| 1 | `can_manage=false 不显示操作按钮` | mock getProjectDetail resolve can_manage=false | 页面不显示主按钮和「更多」按钮 |
| 2 | `can_manage=true 且 active 显示完成主按钮` | mock getProjectDetail resolve can_manage=true, status='active' | 页面显示主按钮「完成」 |
| 3 | `can_manage=true 且 paused 显示恢复主按钮` | mock getProjectDetail resolve can_manage=true, status='paused' | 页面显示主按钮「恢复」 |
| 4 | `can_manage=true 且 completed 显示重新打开主按钮` | mock getProjectDetail resolve can_manage=true, status='completed' | 页面显示主按钮「重新打开」 |
| 5 | `can_manage=true 且 cancelled 无主按钮` | mock getProjectDetail resolve can_manage=true, status='cancelled' | 页面不显示主按钮 |
| 6 | `can_manage=false 不显示添加成员按钮` | mock getProjectDetail resolve can_manage=false | 成员页签不显示「添加成员」按钮 |
| 7 | `can_manage=false 不显示交付物勾选框` | mock getProjectDetail resolve can_manage=false | 交付物前无 ElCheckbox |
| 8 | `can_manage=true 且 active 显示交付物勾选框` | mock getProjectDetail resolve can_manage=true, status='active' | 交付物前有 ElCheckbox |
| 9 | `PM 行不显示移除按钮` | mock getProjectDetail resolve members 含 is_pm=true 的行 | PM 行无「移除」按钮 |

---

## 8 明确不准动的地方

1. **后端**：`apps/api/` 下所有文件。
2. **路由**：`apps/web/src/router/` 下所有文件。
3. **菜单**：`apps/web/src/config/` 下所有文件。
4. **AppShell/布局**：`apps/web/src/layout/` 下所有文件。
5. **HTTP 客户端**：`apps/web/src/api/client.ts`。
6. **确认工具**：`apps/web/src/utils/confirm.ts`。
7. **状态管理**：`apps/web/src/stores/` 下所有文件。
8. **组合式函数**：`apps/web/src/composables/` 下所有文件。
9. **共享包**：`packages/shared/` 下所有文件。
10. **已有测试用例**：`ProjectListView.spec.ts`、`ProjectDetailView.spec.ts` 中已有用例不得删除、不得修改。
11. **`api/projects.ts` 已有导出**：不得修改、不得删除。

---

## 9 DoD（验收标准）

1. `apps/web/src/api/projects.ts` 追加了 11 个函数（`createProject`、`updateProject`、`deleteProject`、`listMemberOptions`、`addProjectMember`、`removeProjectMember`、`completeProject`、`reopenProject`、`pauseProject`、`resumeProject`、`cancelProject`）及类型定义，已有导出未改动。
2. `ProjectFormDialog.vue` 存在，支持 create/edit 两种模式，字段完整（名称、描述、难度、优先级、PM、成员（仅新建）、计划开始/结束、交付物），必填校验和日期校验正确，提交中按钮 loading，后端错误用 ElMessage.error 显示且 422/409 不关闭弹窗。
3. `ProjectStatusDialog.vue` 存在，支持 pause/resume/complete/reopen/cancel 五种 action，原因必填规则正确（pause/resume/reopen/cancel 必填 2–500 字，complete 选填默认「项目完成」），resume 返回 needs_manual_adjust 时展示任务标题列表与提示且不自动关闭。
4. `ProjectListView.vue` 加了「新建项目」按钮（`v-if="hasPermission('project.create')"`），挂载 ProjectFormDialog，保存成功后 ElMessage「项目已创建」并跳转 `/projects/:id`。
5. `ProjectDetailView.vue` 头部按钮按状态显示（active→完成主按钮+编辑/暂停/取消/删除；paused→恢复主按钮+编辑/取消/删除；completed→重新打开主按钮+编辑/删除；cancelled→仅删除），删除用 confirmDanger 二次确认，成功后跳转 `/projects`。
6. 成员页签（can_manage 时）有「添加成员」按钮和每行「移除」按钮（PM 行不显示），添加/移除成功后刷新详情，后端 422 文案直接 ElMessage.error 显示。
7. 交付物勾选（can_manage 且 active/paused 时）每条前有 ElCheckbox，勾选即 updateProject 提交整个 deliverables 数组，失败回滚勾选状态并提示。
8. 所有 HTTP 请求只经 `apps/web/src/api/projects.ts` 中的函数，页面不直接调用 fetch/axios。
9. 所有确认弹窗用 `confirmDanger` / `confirmAction`，没有使用 `window.prompt` / `window.confirm` / `window.alert` / `ElMessageBox.prompt`。
10. 没有使用 `any` / `@ts-ignore` / `v-html`。
11. 颜色、间距只用 CSS 变量，没有硬编码色值。
12. 测试文件存在且第 7 节列出的用例全部通过；已有用例未删除、未修改；没有 skip/only/todo。
13. 没有修改第 8 节列出的任何不准动的文件。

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

### docs/specs/PRJ-02B.md
~~~
# PRJ-02B 项目新建、编辑、删除接口开发规格

## 1 目标与范围

本任务在 PRJ-02A 已建好的 `apps/api/src/modules/projects` 模块上**追加**三个写接口：

1. `POST /projects`：新建项目（含 PM 与成员写入、交付物初始化、项目编号生成）。
2. `PATCH /projects/:id`：编辑项目（含 PM 转交、交付物 DoD 勾选）。
3. `DELETE /projects/:id`：软删项目。

**不在本任务内**：项目状态流转接口、成员单独增删接口、任务创建/编辑接口。

**口径（不得改）**：
- 权限复用 PRJ-02A 的 `service.getAccess(userId, projectId)`：先 `visible` 否则 404「项目不存在」，再要求 `can_manage` 否则 `PERM_FORBIDDEN` 403。
- 控制器方法级再加 `@RequirePerm('project.create')` / `@RequirePerm('project.delete')`；PATCH 沿用控制器级 `project.view`，service 内用 `can_manage` 判定。
- 审计用 `AuditService.write`，时间用 `Clock`。
- 错误码只用 `errors.ts` 已有的：`VALIDATION_FAILED` 400、`PERM_FORBIDDEN` 403、`NOT_FOUND` 404、`CONFLICT_DUPLICATE` 409、`RULE_TASK_STATE_INVALID` 422。
- 不得改动 PRJ-02A 已有接口行为与已有测试 `projects-read.spec.ts`。

## 2 要改/新建的文件清单

| 文件 | 操作 | 说明 |
|---|---|---|
| `apps/api/src/modules/projects/projects.controller.ts` | 修改 | 追加 POST、PATCH、DELETE 三个路由；POST 方法级 `@RequirePerm('project.create')`，DELETE 方法级 `@RequirePerm('project.delete')` |
| `apps/api/src/modules/projects/projects.service.ts` | 修改 | 追加 `create`、`update`、`remove` 三个方法；注入 `AuditService`、`PermissionService`、`Clock` |
| `apps/api/src/modules/projects/projects.repository.ts` | 修改 | 追加创建、更新、软删、成员写入、编号生成、任务状态检查等 SQL 方法 |
| `apps/api/src/modules/projects/projects.dto.ts` | 修改 | 追加 `ProjectCreateSchema`、`ProjectUpdateSchema` 及类型 |
| `docs/api/paths/projects.yaml` | 修改 | 追加 POST、PATCH、DELETE 三个路径契约 |
| `apps/api/test/projects-write.spec.ts` | 新建 | 集成测试 |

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
- `apps/api/src/modules/projects/project-access.ts`（PRJ-02A 已建，本任务不修改）
- `apps/api/src/modules/projects/projects.module.ts`（若已导入 AuditModule 则不动；若未导入则需追加，见第 3.13 节）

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

### 3.5 DbService 签名（原文）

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

### 3.6 Queryable 接口（原文）

出处：`apps/api/src/db/types.ts`

```typescript
export interface Queryable {
  query<T extends QueryResultRow = QueryResultRow>(
    text: string,
    params?: readonly unknown[],
  ): Promise<QueryResult<T>>;
}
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
  page: z.coerce.number().int().min(1).max(100).default(20),
});
export type WorkTypeListQuery = z.infer<typeof WorkTypeListQuerySchema>;
```

### 3.11 模块定义写法参考（原文）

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

### 3.12 AuditService.write 签名（原文）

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

### 3.13 Clock（原文）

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

### 3.14 测试写法参考（原文）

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

### 3.15 PRJ-02A 的 service.getAccess 签名（口径）

出处：`apps/api/src/modules/projects/projects.service.ts`（PRJ-02A 已建）

```typescript
async getAccess(
  userId: number,
  projectId: number,
): Promise<{ visible: boolean; can_manage: boolean; show_points: boolean }>;
```

不可见时抛 `NOT_FOUND`「项目不存在」。

### 3.16 PRJ-02A 的详情返回结构（口径）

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
    }
  ]
}
```

## 4 接口定义

### 4.1 POST /projects

- **路径**：`/api/projects`（控制器写 `@Post()`）
- **方法**：POST
- **权限装饰器**：控制器级 `@RequirePerm('project.view')` + 方法级 `@RequirePerm('project.create')`
- **请求体**：

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `name` | string | 是 | 1-100 字符，去首尾空格后校验 |
| `code` | string | 否 | 匹配 `/^[A-Za-z0-9_-]{2,32}$/`；不传自动生成 |
| `description` | string | 否 | ≤2000 字符 |
| `difficulty` | string | 否 | `S`/`M`/`L`/`XL`，默认 `M` |
| `priority` | string | 否 | `P0`/`P1`/`P2`/`P3`，默认 `P2` |
| `pm_id` | number | 是 | 正整数 |
| `member_ids` | number[] | 否 | 正整数数组，去重 |
| `deliverables` | string[] | 否 | 每行去首尾空格、去空行 |

- **请求示例**：

```json
{
  "name": "研发工作台",
  "code": "PRJ-001",
  "description": "研发工作台项目",
  "difficulty": "M",
  "priority": "P2",
  "pm_id": 10,
  "member_ids": [11, 12],
  "deliverables": ["需求文档", "接口文档"]
}
```

- **响应 201**：同 `GET /projects/:id` 详情结构（见 3.16）。

- **错误**：

| 错误码 | HTTP 状态 | 中文文案 | 触发条件 |
|---|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 | Zod 校验失败（name 空/超长、code 格式不对、pm_id 非正整数等） |
| `VALIDATION_FAILED` | 400 | 成员只能是研发角色，销售不能加入项目 | pm_id 或 member_ids 中有人不是 active 用户或有效权限不含 `project.view` 或 `'*'` |
| `CONFLICT_DUPLICATE` | 409 | 项目编号已存在 | 传入的 code 已存在（含软删项目） |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 | 当前用户无 `project.create` 权限 |

### 4.2 PATCH /projects/:id

- **路径**：`/api/projects/:id`（控制器写 `@Patch(':id')`）
- **方法**：PATCH
- **权限装饰器**：控制器级 `@RequirePerm('project.view')`；service 内用 `can_manage` 判定
- **路径参数**：`id`，正整数，Zod `z.coerce.number().int().positive()`
- **请求体**（所有字段可选，至少一个）：

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `name` | string | 否 | 1-100 字符，去首尾空格后校验 |
| `description` | string | 否 | ≤2000 字符 |
| `difficulty` | string | 否 | `S`/`M`/`L`/`XL` |
| `priority` | string | 否 | `P0`/`P1`/`P2`/`P3` |
| `deliverables` | array | 否 | `[{text: string, done: boolean}]` |
| `pm_id` | number | 否 | 正整数，变化时触发 PM 转交 |

- **请求示例**：

```json
{
  "name": "研发工作台二期",
  "deliverables": [
    { "text": "需求文档", "done": true },
    { "text": "接口文档", "done": false }
  ],
  "pm_id": 12
}
```

- **响应 200**：同 `GET /projects/:id` 详情结构。

- **错误**：

| 错误码 | HTTP 状态 | 中文文案 | 触发条件 |
|---|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 | Zod 校验失败或 body 为空对象 |
| `VALIDATION_FAILED` | 400 | 成员只能是研发角色，销售不能加入项目 | 新 PM 不是 active 用户或有效权限不含 `project.view` 或 `'*'` |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 | 当前用户 `can_manage === false` |
| `NOT_FOUND` | 404 | 项目不存在 | 项目不存在、已软删、或当前用户不可见 |
| `RULE_TASK_STATE_INVALID` | 422 | 项目已结束，不能修改 | 项目 status 为 `completed` 或 `cancelled` |

### 4.3 DELETE /projects/:id

- **路径**：`/api/projects/:id`（控制器写 `@Delete(':id')`）
- **方法**：DELETE
- **权限装饰器**：控制器级 `@RequirePerm('project.view')` + 方法级 `@RequirePerm('project.delete')`；service 内用 `can_manage` 判定
- **路径参数**：`id`，正整数
- **响应 204**：无 body。

- **错误**：

| 错误码 | HTTP 状态 | 中文文案 | 触发条件 |
|---|---|---|---|
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 | 当前用户无 `project.delete` 权限，或 `can_manage === false` |
| `NOT_FOUND` | 404 | 项目不存在 | 项目不存在、已软删、或当前用户不可见 |
| `RULE_TASK_STATE_INVALID` | 422 | 项目还有未取消的任务，不能删除 | 本项目存在 `status <> 'cancelled'` 的任务 |

## 5 权限矩阵

| 角色 | 权限配置 | POST /projects | PATCH /projects/:id | DELETE /projects/:id |
|---|---|---|---|---|
| 销售 | 无 project 权限 | 403，不发请求 | 403，不发请求 | 403，不发请求 |
| 工程师 eA（PM） | project.view | 403（无 project.create） | 200（can_manage=true） | 403（无 project.delete） |
| 工程师 eB（member） | project.view | 403（无 project.create） | 403（can_manage=false） | 403（无 project.delete） |
| 工程师 eD（非成员） | project.view | 403（无 project.create） | 404（不可见） | 403（无 project.delete） |
| 组长 | project.view | 403（无 project.create） | 403（can_manage=false） | 403（无 project.delete） |
| 经理 | project.view + project.create + project.edit + project.delete | 201 | 200（can_manage=true） | 204（can_manage=true） |
| BOSS | `*` | 201 | 200（can_manage=true） | 204（can_manage=true） |

**说明**：
- POST 和 DELETE 的方法级 `@RequirePerm` 由 AuthGuard 统一拦截，无权限直接 403，不会进入 service。
- PATCH 没有方法级权限装饰器，进入 service 后先 `getAccess` 判 `visible`（否则 404），再判 `can_manage`（否则 403）。
- DELETE 即使有 `project.delete` 权限，service 内仍要判 `can_manage`；非管理者（如只有 project.delete 但没有 project.edit 且不是 PM）返回 403。

## 6 业务规则与边界情况

### 6.1 项目编号生成

- 不传 `code` 时自动生成：`'PRJ-' + 3 位序号`。
- 序号 = 现有 code 形如 `PRJ-数字` 的最大序号 + 1，**含软删项目**。
- 唯一冲突重试 3 次；3 次都冲突则抛 `CONFLICT_DUPLICATE`「项目编号已存在」。

**算例 1**：现有 code 为 `PRJ-001`、`PRJ-002`、`PRJ-003`（其中 `PRJ-002` 已软删）→ 新 code = `PRJ-004`。

**算例 2**：现有 code 为 `PRJ-001`、`PRJ-099` → 新 code = `PRJ-100`。

**算例 3**：现有 code 为 `PRJ-001`、`PRJ-002`，但 `PRJ-003` 已被并发事务占用 → 第一次生成 `PRJ-003` 冲突，重试生成 `PRJ-004`。

### 6.2 成员校验

- `pm_id` 与 `member_ids`（去重后）全部写入 `project_member`，`member_role='member'`。
- 每个人必须是 `status='active'` 的用户，且有效权限含 `project.view` 或 `'*'`（用 `PermissionService.getCurrentUserContext` 逐个查）。
- 不满足 → `VALIDATION_FAILED`「成员只能是研发角色，销售不能加入项目」。
- 整个创建在一个事务里，任何一步失败全部回滚。

**算例**：`pm_id=10`（eA，有 project.view），`member_ids=[11, 12, 11]`（eB 有 project.view，sales 无 project 权限）→ 去重后 `[11, 12]`，sales 校验失败 → 400，项目未创建，`project` 表和 `project_member` 表都没有新记录。

### 6.3 deliverables 处理

- 创建时：每行去首尾空格、去空行，存 `[{text, done:false}]`。
- 编辑时：直接替换为传入的 `[{text, done}]` 数组。

**算例**：`deliverables: ['  a ', '', 'b']` → 存 `[{"text":"a","done":false},{"text":"b","done":false}]`。

### 6.4 PM 转交

- `pm_id` 变化时触发：
  - 新 PM 必须 active 且有 `project.view`（否则 `VALIDATION_FAILED`「成员只能是研发角色，销售不能加入项目」）。
  - 新 PM 不是成员 → 自动插入 `project_member`（`member_role='member'`）。
  - 新 PM 原来是 observer → 改为 `member`。
  - 旧 PM 保留为 `member`（若旧 PM 不在 project_member 表中，则插入一条 `member_role='member'`）。
- 审计：`project.update` 之外另写一条 `project.pm_transfer`，`before` 记录旧 PM id，`after` 记录新 PM id。

**算例**：项目 PM=eA，成员 [eB]。PATCH `pm_id=eC`（eC 非成员）→ eC 成为成员且 `is_pm=true`，eA 仍是成员、`is_pm=false`，之后 eA PATCH → 403。

### 6.5 项目状态限制

- PATCH 时项目 status 为 `completed` 或 `cancelled` → `RULE_TASK_STATE_INVALID`「项目已结束，不能修改」。
- DELETE 时本项目存在 `status <> 'cancelled'` 的任务 → `RULE_TASK_STATE_INVALID`「项目还有未取消的任务，不能删除」。

### 6.6 软删

- DELETE 设置 `deleted_at = clock.now()`，返回 204。
- 软删后 `GET /projects/:id` 返回 404「项目不存在」。

### 6.7 空 body

- PATCH body 为空对象 `{}` → `VALIDATION_FAILED` 400。

### 6.8 SQL 参数类型注意

- 同一个 `$n` 参数不要用在不同类型位置（PG 报 inconsistent types deduced）。
- 需要时显式写 `$1::bigint` / `$1::text`，或拆成两个参数。

## 7 必须新增的测试用例清单

测试文件：`apps/api/test/projects-write.spec.ts`

`describe('projects write')`，照 `support-handler-only.spec.ts` 建库建角色登录；项目、成员、任务直接 SQL 插入。

角色与用户（同 PRJ-02A）：
- `boss`：权限 `'*'`，数据范围 `all`
- `manager`：权限 `project.view`、`project.create`、`project.edit`、`project.delete`，数据范围 `team`
- `group_leader`：权限 `project.view`，数据范围 `group`
- `engineer eA`：权限 `project.view`，数据范围 `self`
- `engineer eB`：权限 `project.view`，数据范围 `self`
- `engineer eC`：权限 `project.view`，数据范围 `self`
- `engineer eD`：权限 `project.view`，数据范围 `self`
- `sales`：无 project 权限

前置数据（beforeAll 中 SQL 插入）：
- 插入 `permission` 行：`project.view`、`project.create`、`project.edit`、`project.delete`（若不存在）
- 插入 `period` 行（task 外键需要）

用例：

| # | describe/it 名称 | 前置数据 | 断言 |
|---|---|---|---|
| 1 | `工程师 POST /projects 返回 403` | eA 登录 | `res.statusCode === 403`，`res.json().code === 'PERM_FORBIDDEN'` |
| 2 | `sales POST /projects 返回 403` | sales 登录 | `res.statusCode === 403`，`res.json().code === 'PERM_FORBIDDEN'` |
| 3 | `manager 创建项目成功，code 自动生成 PRJ-001，成员含 PM 和成员` | manager 登录，POST `{name:'项目A', pm_id:eA, member_ids:[eB]}` | `res.statusCode === 201`，`res.json().code === 'PRJ-001'`，members 含 eA（`is_pm:true`）和 eB（`is_pm:false`） |
| 4 | `再建一个不传 code 的项目自动生成 PRJ-002` | manager 登录，POST `{name:'项目B', pm_id:eA}` | `res.statusCode === 201`，`res.json().code === 'PRJ-002'` |
| 5 | `传重复 code 返回 409` | manager 登录，POST `{name:'项目C', code:'PRJ-001', pm_id:eA}` | `res.statusCode === 409`，`res.json().code === 'CONFLICT_DUPLICATE'` |
| 6 | `member_ids 含 sales 返回 400 且项目未创建` | manager 登录，POST `{name:'项目D', pm_id:eA, member_ids:[sales]}`；记录创建前项目数 | `res.statusCode === 400`，`res.json().code === 'VALIDATION_FAILED'`；SQL 查项目数不变 |
| 7 | `deliverables 去空格去空行` | manager 登录，POST `{name:'项目E', pm_id:eA, deliverables:['  a ', '', 'b']}` | `res.statusCode === 201`，`res.json().deliverables` 为 `[{text:'a',done:false},{text:'b',done:false}]` |
| 8 | `eA(PM) PATCH 改名返回 200` | eA 登录，PATCH 项目A `{name:'项目A改'}` | `res.statusCode === 200`，`res.json().name === '项目A改'` |
| 9 | `eB(成员) PATCH 返回 403` | eB 登录，PATCH 项目A `{name:'x'}` | `res.statusCode === 403`，`res.json().code === 'PERM_FORBIDDEN'` |
| 10 | `eD(非成员) PATCH 返回 404` | eD 登录，PATCH 项目A `{name:'x'}` | `res.statusCode === 404`，`res.json().code === 'NOT_FOUND'` |
| 11 | `PATCH 空 body 返回 400` | eA 登录，PATCH 项目A `{}` | `res.statusCode === 400`，`res.json().code === 'VALIDATION_FAILED'` |
| 12 | `PATCH deliverables 勾选 done=true 生效` | eA 登录，PATCH 项目A `{deliverables:[{text:'a',done:true}]}` | `res.statusCode === 200`，`res.json().deliverables[0].done === true` |
| 13 | `PM 转交给 eC（非成员）后 eC 成为 PM，eA 降为成员且 PATCH 403` | eA 登录，PATCH 项目A `{pm_id:eC}` | `res.statusCode === 200`，members 含 eC（`is_pm:true`）、eA（`is_pm:false`）；之后 eA PATCH → 403 |
| 14 | `项目 completed 后 PATCH 返回 422` | SQL 直接改项目A status 为 completed；eC 登录 PATCH `{name:'x'}` | `res.statusCode === 422`，`res.json().code === 'RULE_TASK_STATE_INVALID'` |
| 15 | `有 active 任务的项目 DELETE 返回 422` | SQL 插入项目B 的 active 任务；manager 登录 DELETE 项目B | `res.statusCode === 422`，`res.json().code === 'RULE_TASK_STATE_INVALID'` |
| 16 | `空项目 manager DELETE 返回 204，之后 GET 返回 404` | manager 登录 DELETE 项目C（无任务） | `res.statusCode === 204`；之后 GET 项目C → 404 |
| 17 | `eA 是 PM 但没有 project.delete 权限 DELETE 返回 403` | eA 登录 DELETE 项目A | `res.statusCode === 403`，`res.json().code === 'PERM_FORBIDDEN'` |

## 8 明确不准动的地方

1. **迁移文件**：`apps/api/migrations/` 下所有文件。
2. **`packages/shared/src/errors.ts`**：不新增、不修改错误码。
3. **`apps/api/src/modules/rbac/permission.service.ts`**：不修改。
4. **`apps/api/src/modules/tasks/crud/tasks-crud.repository.ts`**：不修改。
5. **`apps/api/src/common/guards/auth.guard.ts`**：不修改。
6. **`apps/api/src/common/decorators/require-perm.decorator.ts`**：不修改。
7. **`apps/api/src/common/pipes/zod-validation.pipe.ts`**：不修改。
8. **`apps/api/src/db/db.service.ts`**、**`apps/api/src/db/types.ts`**：不修改。
9. **`apps/api/test/helpers/`** 下所有文件：不修改。
10. **`apps/api/test/projects-read.spec.ts`**：不得修改、不得删除已有用例。
11. **`apps/api/src/modules/projects/project-access.ts`**：不修改。
12. **PRJ-02A 已有接口行为**：`GET /projects`、`GET /projects/:id` 的响应结构、权限判定、错误码不得改变。

## 9 DoD（验收标准）

1. `projects.controller.ts` 追加三个路由：`POST /projects`（方法级 `@RequirePerm('project.create')`）、`PATCH /projects/:id`、`DELETE /projects/:id`（方法级 `@RequirePerm('project.delete')`）。
2. `projects.service.ts` 追加 `create`、`update`、`remove` 三个方法；`update` 和 `remove` 先调 `getAccess` 判 `visible`（否则 404「项目不存在」）再判 `can_manage`（否则 403 `PERM_FORBIDDEN`）。
3. `projects.dto.ts` 追加 `ProjectCreateSchema`、`ProjectUpdateSchema`；`ProjectUpdateSchema` 用 `.refine()` 保证至少一个字段。
4. 创建项目在一个事务内完成：插入 project、插入 project_member（PM + 去重后的 member_ids）、写审计 `project.create`。
5. 项目编号自动生成逻辑正确：`'PRJ-' + 3 位序号`，含软删项目，冲突重试 3 次。
6. 成员校验：pm_id 和 member_ids 中每个人必须是 active 用户且有效权限含 `project.view` 或 `'*'`，否则 400 `VALIDATION_FAILED`「成员只能是研发角色，销售不能加入项目」。
7. deliverables 创建时去空格去空行存 `[{text, done:false}]`；编辑时直接替换。
8. PM 转交：新 PM 校验通过后成为成员且 `is_pm=true`，旧 PM 保留为成员；审计写 `project.update` 和 `project.pm_transfer`。
9. PATCH 项目 status 为 completed/cancelled → 422 `RULE_TASK_STATE_INVALID`「项目已结束，不能修改」。
10. DELETE 项目存在非 cancelled 任务 → 422 `RULE_TASK_STATE_INVALID`「项目还有未取消的任务，不能删除」；否则软删并 204。
11. 审计：`project.create`、`project.update`、`project.pm_transfer`、`project.delete` 四条 action 都写入。
12. `docs/api/paths/projects.yaml` 追加 POST、PATCH、DELETE 三个路径契约。
13. `apps/api/test/projects-write.spec.ts` 存在，第 7 节列出的 17 个用例全部通过。
14. 错误码只用了 `VALIDATION_FAILED`、`PERM_FORBIDDEN`、`NOT_FOUND`、`CONFLICT_DUPLICATE`、`RULE_TASK_STATE_INVALID` 五个，没有发明新错误码。
15. 没有修改第 8 节列出的任何不准动的文件。
16. 已有测试 `projects-read.spec.ts` 全部通过，PRJ-02A 接口行为不变。
## 10 总管审核修正（优先级高于上文）
1. 用例 16：项目 C 在用例 5 中因 409 未创建，改为在用例内新建一个空项目 F（manager POST，无任务），再 DELETE 项目 F → 204，之后 GET → 404。
2. 用例 17：eA 在用例 13 之后已不是项目 A 的 PM，改为对项目 E（用例 7 创建，PM=eA）执行 DELETE → 403（方法级 @RequirePerm('project.delete') 拦截）。
3. （更正）测试库只跑迁移、不跑 seeds，permission 表里没有 project.* 权限码。测试必须照 projects-read.spec.ts 第 128 行的写法，先 `INSERT INTO permission (code) VALUES ($1) ON CONFLICT (code) DO NOTHING` 插入用到的每个权限码（含 '*'、project.view/create/edit/delete），再 grant；否则 role_permission 插不进去，所有写接口都会 403。PATCH 路由不加 project.edit（PM 是工程师时没有 project.edit，靠 service 内 can_manage 判定），审核意见若与此矛盾以规格为准。
4. 各用例对同一项目的依赖顺序要写清，或每个用例自建所需项目，避免顺序耦合。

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

### docs/specs/PRJ-03A.md
~~~
# PRJ-03A 项目完成、重开与状态日志接口 开发规格

## 1 目标与范围

本任务在 PRJ-02A/02B/02C 已建好的 `apps/api/src/modules/projects` 模块上**追加** 3 个接口：

1. `POST /projects/:id/complete`：完成项目（仅 `active` 状态可完成）。
2. `POST /projects/:id/reopen`：重开已完成项目（仅 `completed` 状态可重开）。
3. `GET /projects/:id/status-logs`：查看项目状态变更日志。

**不在本任务内**：项目暂停/恢复/取消接口、前端页面、任务创建/编辑接口。

**口径（不得改）**：
- 权限复用 PRJ-02A 的 `service.getAccess(userId, projectId)`：先 `visible` 否则 404「项目不存在」。
- `complete` 和 `reopen` 要求 `can_manage`，否则 403 `PERM_FORBIDDEN`。
- `status-logs` 只要求 `visible` 即可，不要求 `can_manage`。
- 状态转换统一写一条 `project_status_log(project_id, from_status, to_status, reason, actor_id)` 并审计 `'project.status_change'`，与状态更新在同一事务。
- 审计用 `AuditService.write`；时间用 `Clock`。
- 错误码只用 `errors.ts` 已有的：`VALIDATION_FAILED` 400、`PERM_FORBIDDEN` 403、`NOT_FOUND` 404、`CONFLICT_DUPLICATE` 409、`RULE_TASK_STATE_INVALID` 422、`RULE_REASON_REQUIRED` 422。
- 原因字段统一：`reason` 去首尾空格后 2–500 字，缺失或过短 → `RULE_REASON_REQUIRED`。
- 不得改动 PRJ-02A/02B/02C 已有接口行为与已有测试。

## 2 要改/新建的文件清单

| 文件 | 操作 | 说明 |
|---|---|---|
| `apps/api/src/modules/projects/projects.controller.ts` | 修改 | 追加 3 个路由：`POST /projects/:id/complete`、`POST /projects/:id/reopen`、`GET /projects/:id/status-logs` |
| `apps/api/src/modules/projects/projects.service.ts` | 修改 | 追加 3 个方法：`complete`、`reopen`、`listStatusLogs`；注入 `AuditService`、`Clock`（若 02B 已注入则复用） |
| `apps/api/src/modules/projects/projects.repository.ts` | 修改 | 追加状态转换、状态日志写入、状态日志查询、任务状态统计、交付物检查等 SQL 方法 |
| `apps/api/src/modules/projects/projects.dto.ts` | 修改 | 追加 `ProjectCompleteBodySchema`、`ProjectReopenBodySchema` 及类型 |
| `docs/api/paths/projects.yaml` | 修改 | 追加 3 个路径的 OpenAPI 契约 |
| `apps/api/test/projects-status-a.spec.ts` | 新建 | 集成测试，`describe('projects status a')` |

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
- `apps/api/test/projects-read.spec.ts`（已有测试，不得修改）
- `apps/api/test/projects-write.spec.ts`（已有测试，不得修改）
- `apps/api/test/projects-members.spec.ts`（已有测试，不得修改）
- `apps/api/src/modules/projects/project-access.ts`（02A 已建，本任务不修改）
- `apps/api/src/modules/projects/projects.module.ts`（02A/02B 已建，本任务不修改）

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

create table project_status_log (
  id bigint generated always as identity primary key,
  project_id bigint not null references project(id) on delete restrict,
  from_status text not null,
  to_status text not null,
  reason text not null,
  actor_id bigint not null references app_user(id) on delete restrict,
  created_at timestamptz not null default now()
);

create index project_member_user_idx on project_member (user_id);
create index project_status_log_project_idx on project_status_log (project_id);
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

### 3.5 DbService 签名（原文）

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

### 3.6 Queryable 接口（原文）

出处：`apps/api/src/db/types.ts`

```typescript
export interface Queryable {
  query<T extends QueryResultRow = QueryResultRow>(
    text: string,
    params?: readonly unknown[],
  ): Promise<QueryResult<T>>;
}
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
| `RULE_REASON_REQUIRED` | 422 | 必须填写原因 |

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

### 3.11 模块定义写法参考（原文）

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

### 3.12 AuditService.write 签名（原文）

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

### 3.13 Clock（原文）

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

### 3.14 测试写法参考（原文）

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

### 3.15 PRJ-02A 的 service.getAccess 签名（口径）

出处：`apps/api/src/modules/projects/projects.service.ts`（PRJ-02A 已建）

```typescript
async getAccess(
  userId: number,
  projectId: number,
): Promise<{ visible: boolean; can_manage: boolean; show_points: boolean }>;
```

不可见时抛 `NOT_FOUND`「项目不存在」。

### 3.16 PRJ-02A 的详情返回结构（口径）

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
    }
  ]
}
```

## 4 接口定义

### 4.1 POST /projects/:id/complete

- **路径**：`/api/projects/:id/complete`（控制器写 `@Post(':id/complete')`）
- **方法**：POST
- **权限装饰器**：控制器级 `@RequirePerm('project.view')`；service 内先 `getAccess` 再要求 `can_manage`
- **路径参数**：`id`，正整数，Zod `z.coerce.number().int().positive()`
- **请求体**：

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `reason` | string | 否 | 去首尾空格后 2–500 字；不传默认「项目完成」 |

- **请求示例**：

```json
{
  "reason": "所有任务已验收，交付物已确认"
}
```

- **响应 200**：同 `GET /projects/:id` 详情结构（见 3.16），`status` 为 `completed`。

- **业务规则（按顺序检查）**：
  1. `getAccess(userId, projectId)`：不可见 → 404 `NOT_FOUND`「项目不存在」；可见但 `can_manage=false` → 403 `PERM_FORBIDDEN`。
  2. 项目 `status` 不是 `active` → 422 `RULE_TASK_STATE_INVALID`「只有进行中的项目可以完成」。
  3. 未取消任务数 = 0 → 422 `RULE_TASK_STATE_INVALID`「项目没有任务，不能完成，只能取消」。
  4. 存在未取消且 `status NOT IN ('accepted','closed')` 的任务 → 422 `RULE_TASK_STATE_INVALID`「还有 N 个任务未验收」（N 为未验收任务数）。
  5. `deliverables` 中任一 `done=false` → 422 `RULE_TASK_STATE_INVALID`「交付 DoD 还有 N 项未勾选」（N 为未勾选项数）；`deliverables` 为空数组视为通过。
  6. 全部通过 → 在事务内：更新 `project.status='completed'`、`updated_at=now`；插入 `project_status_log(from_status='active', to_status='completed', reason, actor_id)`；写审计 `project.status_change`。返回详情。

- **错误**：

| 错误码 | HTTP 状态 | 中文文案 | 触发条件 |
|---|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 | `id` 不是正整数，或 `reason` 去首尾空格后长度不在 2–500 字 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 | 当前用户可见但 `can_manage=false` |
| `NOT_FOUND` | 404 | 项目不存在 | 项目不存在、已软删、或当前用户不可见 |
| `RULE_TASK_STATE_INVALID` | 422 | 只有进行中的项目可以完成 | 项目 status 不是 active |
| `RULE_TASK_STATE_INVALID` | 422 | 项目没有任务，不能完成，只能取消 | 未取消任务数为 0 |
| `RULE_TASK_STATE_INVALID` | 422 | 还有 N 个任务未验收 | 存在未取消且 status not in ('accepted','closed') 的任务 |
| `RULE_TASK_STATE_INVALID` | 422 | 交付 DoD 还有 N 项未勾选 | deliverables 中任一 done=false |

### 4.2 POST /projects/:id/reopen

- **路径**：`/api/projects/:id/reopen`（控制器写 `@Post(':id/reopen')`）
- **方法**：POST
- **权限装饰器**：控制器级 `@RequirePerm('project.view')`；service 内先 `getAccess` 再要求 `can_manage`
- **路径参数**：`id`，正整数，Zod `z.coerce.number().int().positive()`
- **请求体**：

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `reason` | string | 是 | 去首尾空格后 2–500 字 |

- **请求示例**：

```json
{
  "reason": "有任务被申诉推翻，需要重新处理"
}
```

- **响应 200**：同 `GET /projects/:id` 详情结构（见 3.16），`status` 为 `active`。

- **业务规则（按顺序检查）**：
  1. `getAccess(userId, projectId)`：不可见 → 404 `NOT_FOUND`「项目不存在」；可见但 `can_manage=false` → 403 `PERM_FORBIDDEN`。
  2. `reason` 缺失或去首尾空格后长度 <2 或 >500 → 422 `RULE_REASON_REQUIRED`「必须填写原因」。
  3. 项目 `status` 不是 `completed` → 422 `RULE_TASK_STATE_INVALID`「只有已完成的项目可以重开」。
  4. 全部通过 → 在事务内：更新 `project.status='active'`、`updated_at=now`；插入 `project_status_log(from_status='completed', to_status='active', reason, actor_id)`；写审计 `project.status_change`。返回详情。

- **错误**：

| 错误码 | HTTP 状态 | 中文文案 | 触发条件 |
|---|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 | `id` 不是正整数 |
| `RULE_REASON_REQUIRED` | 422 | 必须填写原因 | `reason` 缺失或去首尾空格后长度 <2 或 >500 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 | 当前用户可见但 `can_manage=false` |
| `NOT_FOUND` | 404 | 项目不存在 | 项目不存在、已软删、或当前用户不可见 |
| `RULE_TASK_STATE_INVALID` | 422 | 只有已完成的项目可以重开 | 项目 status 不是 completed |

### 4.3 GET /projects/:id/status-logs

- **路径**：`/api/projects/:id/status-logs`（控制器写 `@Get(':id/status-logs')`）
- **方法**：GET
- **权限装饰器**：控制器级 `@RequirePerm('project.view')`；service 内 `getAccess` 要求 `visible` 即可
- **路径参数**：`id`，正整数，Zod `z.coerce.number().int().positive()`
- **响应 200**：

```json
{
  "items": [
    {
      "id": 2,
      "from_status": "completed",
      "to_status": "active",
      "reason": "有任务被申诉推翻，需要重新处理",
      "actor_id": 10,
      "actor_name": "张三",
      "created_at": "2025-01-15T10:00:00.000Z"
    },
    {
      "id": 1,
      "from_status": "active",
      "to_status": "completed",
      "reason": "项目完成",
      "actor_id": 10,
      "actor_name": "张三",
      "created_at": "2025-01-10T09:00:00.000Z"
    }
  ]
}
```

- **排序**：`created_at DESC, id DESC`。
- **业务规则**：
  - `actor_name` 来自 `app_user.display_name`（JOIN）。
  - 空列表返回 `{ "items": [] }`，HTTP 200。
- **错误**：

| 错误码 | HTTP 状态 | 中文文案 | 触发条件 |
|---|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 | `id` 不是正整数 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 | 当前用户无 `project.view` 权限（如销售） |
| `NOT_FOUND` | 404 | 项目不存在 | 项目不存在、已软删、或当前用户不可见 |

## 5 权限矩阵

| 角色 | 权限配置 | complete | reopen | status-logs |
|---|---|---|---|---|
| 销售 | 无 project 权限 | 403，不发请求 | 403，不发请求 | 403，不发请求 |
| 工程师 eA（PM） | project.view | 200（can_manage=true） | 200（can_manage=true） | 200 |
| 工程师 eB（member） | project.view | 403（can_manage=false） | 403（can_manage=false） | 200 |
| 工程师 eD（非成员） | project.view | 404（不可见） | 404（不可见） | 404（不可见） |
| 组长（只读） | project.view | 403（can_manage=false） | 403（can_manage=false） | 200 |
| 经理 | project.view + project.edit | 200（can_manage=true） | 200（can_manage=true） | 200 |
| BOSS | `*` | 200（can_manage=true） | 200（can_manage=true） | 200 |

**说明**：
- 控制器级 `@RequirePerm('project.view')` 由 AuthGuard 统一拦截，无权限直接 403，不会进入 service。
- `can_manage` 复用 02A 的 `getAccess`：全局管理（`project.edit` 或 `'*'`）或 `pm_id = 当前用户`。
- `status-logs` 只要求 `visible`，不要求 `can_manage`。

## 6 业务规则与边界情况

### 6.1 完成项目校验顺序

按以下顺序检查，命中即返回错误：

1. `getAccess` 不可见 → 404「项目不存在」
2. `getAccess` 可见但 `can_manage=false` → 403 `PERM_FORBIDDEN`
3. 项目 `status` 不是 `active` → 422「只有进行中的项目可以完成」
4. 未取消任务数 = 0 → 422「项目没有任务，不能完成，只能取消」
5. 存在未取消且 `status NOT IN ('accepted','closed')` 的任务 → 422「还有 N 个任务未验收」
6. `deliverables` 中任一 `done=false` → 422「交付 DoD 还有 N 项未勾选」
7. 全部通过 → 事务内更新状态 + 写日志 + 审计

**算例 1**：项目 P1（active），有 3 个未取消任务，全部 `accepted`，deliverables 全部 `done=true` → complete 成功，status 变为 `completed`，status-logs 有 1 条 `active → completed`。

**算例 2**：项目 P2（active），有 2 个未取消任务，1 个 `accepted`、1 个 `active` → complete 返回 422「还有 1 个任务未验收」。

**算例 3**：项目 P3（active），有 1 个未取消任务 `accepted`，deliverables 有 2 项，1 项 `done=true`、1 项 `done=false` → complete 返回 422「交付 DoD 还有 1 项未勾选」。

**算例 4**：项目 P4（active），0 个未取消任务 → complete 返回 422「项目没有任务，不能完成，只能取消」。

**算例 5**：项目 P5（completed）→ complete 返回 422「只有进行中的项目可以完成」。

### 6.2 重开项目校验顺序

按以下顺序检查，命中即返回错误：

1. `getAccess` 不可见 → 404「项目不存在」
2. `getAccess` 可见但 `can_manage=false` → 403 `PERM_FORBIDDEN`
3. `reason` 缺失或去首尾空格后长度 <2 或 >500 → 422 `RULE_REASON_REQUIRED`「必须填写原因」
4. 项目 `status` 不是 `completed` → 422「只有已完成的项目可以重开」
5. 全部通过 → 事务内更新状态 + 写日志 + 审计

**算例 1**：项目 P1（completed），reopen `{reason:'有任务被申诉推翻'}` → 成功，status 变为 `active`，status-logs 有 2 条（`active → completed`、`completed → active`）。

**算例 2**：项目 P1（active），reopen `{reason:'测试'}` → 422「只有已完成的项目可以重开」。

**算例 3**：项目 P1（completed），reopen 不带 reason → 422 `RULE_REASON_REQUIRED`「必须填写原因」。

**算例 4**：项目 P1（completed），reopen `{reason:'  '}`（去首尾空格后为空）→ 422 `RULE_REASON_REQUIRED`「必须填写原因」。

### 6.3 reason 字段校验

- `complete`：`reason` 可选，不传默认「项目完成」；传了则去首尾空格后 2–500 字。
- `reopen`：`reason` 必填，去首尾空格后 2–500 字。
- 去首尾空格后长度 <2 或 >500 → `RULE_REASON_REQUIRED`「必须填写原因」。

**算例**：
- `reason: '  有任务被申诉推翻，需要重新处理  '` → 去首尾空格后 `'有任务被申诉推翻，需要重新处理'`，长度 14，通过。
- `reason: '  '` → 去首尾空格后 `''`，长度 0，失败。
- `reason: 'a'` → 长度 1，失败。
- `reason: 'a'.repeat(501)` → 长度 501，失败。

### 6.4 状态日志写入

- 每次状态转换（complete、reopen）在**同一事务**内：
  1. `UPDATE project SET status=$2, updated_at=$3 WHERE id=$1`
  2. `INSERT INTO project_status_log (project_id, from_status, to_status, reason, actor_id, created_at) VALUES ($1, $2, $3, $4, $5, $6)`
  3. `AuditService.write({ actorId, action: 'project.status_change', targetType: 'project', targetId: String(projectId), before: { status: fromStatus }, after: { status: toStatus }, reason }, q)`
- 任何一步失败，整个事务回滚。

### 6.5 任务状态统计

- 未取消任务 = `status <> 'cancelled'` 的任务。
- 未验收任务 = 未取消且 `status NOT IN ('accepted','closed')` 的任务。
- 未验收任务数 N 用于错误文案「还有 N 个任务未验收」。

**算例**：
- 项目有 5 个任务：2 个 `accepted`、1 个 `closed`、1 个 `active`、1 个 `cancelled` → 未取消任务数 = 4，未验收任务数 = 1（active）。

### 6.6 deliverables 检查

- `deliverables` 是 JSONB 数组，元素为 `{text: string, done: boolean}`。
- 任一元素 `done=false` → 422「交付 DoD 还有 N 项未勾选」，N 为 `done=false` 的元素数。
- `deliverables` 为空数组 `[]` → 视为通过。

**算例**：
- `deliverables: [{"text":"a","done":true},{"text":"b","done":false}]` → N=1，失败。
- `deliverables: []` → 通过。
- `deliverables: [{"text":"a","done":true}]` → 通过。

### 6.7 SQL 参数类型注意

- 同一个 `$n` 参数不要用在不同类型的位置（例如既比较 text 又比较 bigint），PostgreSQL 会报「inconsistent types deduced for parameter」。
- 需要时显式写 `$1::bigint` / `$1::text`，或拆成两个参数。

### 6.8 空列表

- `status-logs`：项目无状态日志时 `items` 为空数组 `[]`，HTTP 200。

## 7 必须新增的测试用例清单

测试文件：`apps/api/test/projects-status-a.spec.ts`

`describe('projects status a')`，照 `support-handler-only.spec.ts` 建库建角色登录；项目、成员、任务直接 SQL 插入。

角色与用户（同 02A）：
- `boss`：权限 `'*'`，数据范围 `all`
- `manager`：权限 `project.view`、`project.create`、`project.edit`、`project.delete`，数据范围 `team`
- `group_leader`：权限 `project.view`，数据范围 `group`，组内含 eA、eB
- `engineer eA`：权限 `project.view`，数据范围 `self`
- `engineer eB`：权限 `project.view`，数据范围 `self`
- `engineer eD`：权限 `project.view`，数据范围 `self`，不在组长的组里，不是任何项目成员
- `sales`：无 project 权限

前置数据（beforeAll 中 SQL 插入）：
- 插入 `period` 行（task 外键需要）
- 项目 P1：pm = eA，成员 eB（member），status='active'，deliverables 全部 done=true
- 项目 P2：pm = eA，status='active'，deliverables 全部 done=true，无任务
- 项目 P3：pm = eA，status='active'，deliverables 有 1 项 done=false
- 项目 P4：pm = eA，status='completed'
- 项目 P5：pm = eA，status='active'，deliverables 全部 done=true
- 任务：P1 下插入 1 个 `accepted` 任务；P3 下插入 1 个 `accepted` 任务；P5 下插入 1 个 `active` 任务

用例：

| # | describe/it 名称 | 前置数据 | 断言 |
|---|---|---|---|
| 1 | `无任务项目 complete 返回 422` | eA 登录，P2 无任务 | `res.statusCode === 422`，`res.json().code === 'RULE_TASK_STATE_INVALID'`，文案含「项目没有任务」 |
| 2 | `有 active 任务 complete 返回 422 且文案含 1 个任务未验收` | eA 登录，P5 有 1 个 active 任务 | `res.statusCode === 422`，`res.json().code === 'RULE_TASK_STATE_INVALID'`，文案含「1 个任务未验收」 |
| 3 | `任务全 accepted 但 deliverables 有未勾选返回 422` | eA 登录，P3 有 1 个 accepted 任务，deliverables 有 1 项 done=false | `res.statusCode === 422`，`res.json().code === 'RULE_TASK_STATE_INVALID'`，文案含「交付 DoD 还有 1 项未勾选」 |
| 4 | `全部满足 complete 返回 200 且 status-logs 有 1 条 active 到 completed` | eA 登录，P1 有 1 个 accepted 任务，deliverables 全部 done=true | `res.statusCode === 200`，`res.json().status === 'completed'`；GET status-logs 返回 1 条，`from_status === 'active'`，`to_status === 'completed'` |
| 5 | `eB 普通成员 complete 返回 403` | eB 登录，P1 存在 | `res.statusCode === 403`，`res.json().code === 'PERM_FORBIDDEN'` |
| 6 | `eD 非成员 complete 返回 404` | eD 登录，P1 存在 | `res.statusCode === 404`，`res.json().code === 'NOT_FOUND'` |
| 7 | `completed 项目 reopen 不带 reason 返回 422` | eA 登录，P4 completed | `res.statusCode === 422`，`res.json().code === 'RULE_REASON_REQUIRED'` |
| 8 | `completed 项目 reopen 带 reason 返回 active 且 status-logs 有 2 条` | eA 登录，P4 completed，reopen `{reason:'有任务被申诉推翻'}` | `res.statusCode === 200`，`res.json().status === 'active'`；GET status-logs 返回 2 条 |
| 9 | `active 项目 reopen 返回 422` | eA 登录，P1 active，reopen `{reason:'测试'}` | `res.statusCode === 422`，`res.json().code === 'RULE_TASK_STATE_INVALID'`，文案含「只有已完成的项目可以重开」 |
| 10 | `sales status-logs 返回 403` | sales 登录，P1 存在 | `res.statusCode === 403`，`res.json().code === 'PERM_FORBIDDEN'` |
| 11 | `组长只读可以读 status-logs` | group_leader 登录，P1 存在 | `res.statusCode === 200`，`items` 是数组 |

**测试数据插入注意**：
- 同一个 `$n` 参数不要同时用在不同类型的位置（例如既比较 text 又比较 bigint），PostgreSQL 会报「inconsistent types deduced for parameter」导致整组用例在 beforeAll 失败、全部跳过。需要时显式写 `$1::bigint` / `$1::text`，或拆成两个参数。
- 用例 4 和用例 8 用不同的项目（P1 和 P4），避免用例顺序相互影响。
- 用例 9 用 P1（active），用例 8 用 P4（completed），互不影响。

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
11. **`apps/api/test/projects-write.spec.ts`**：不得删除、不得修改已有用例。
12. **`apps/api/test/projects-members.spec.ts`**：不得删除、不得修改已有用例。
13. **`apps/api/src/modules/projects/project-access.ts`**：02A 已建，本任务不修改。
14. **`apps/api/src/modules/projects/projects.module.ts`**：02A/02B 已建，本任务不修改。
15. **02A/02B/02C 已有接口行为**：`GET /projects`、`GET /projects/:id`、`POST /projects`、`PATCH /projects/:id`、`DELETE /projects/:id`、`GET /projects/member-options`、`GET /projects/options`、`POST /projects/:id/members`、`DELETE /projects/:id/members/:userId`、`GET /projects/:id/tasks` 的响应结构、权限判定、错误码不得改变。

## 9 DoD（验收标准）

1. `projects.controller.ts` 追加 3 个路由：`POST /projects/:id/complete`、`POST /projects/:id/reopen`、`GET /projects/:id/status-logs`。
2. `projects.service.ts` 追加 3 个方法：`complete`、`reopen`、`listStatusLogs`；`complete` 和 `reopen` 先调 `getAccess` 判 `visible`（否则 404「项目不存在」）再判 `can_manage`（否则 403 `PERM_FORBIDDEN`）；`listStatusLogs` 只要求 `visible`。
3. `projects.dto.ts` 追加 `ProjectCompleteBodySchema`（`reason` 可选，去首尾空格后 2–500 字）和 `ProjectReopenBodySchema`（`reason` 必填，去首尾空格后 2–500 字）。
4. `complete` 校验顺序正确：非 active → 422「只有进行中的项目可以完成」；无未取消任务 → 422「项目没有任务，不能完成，只能取消」；有未验收任务 → 422「还有 N 个任务未验收」；deliverables 有未勾选 → 422「交付 DoD 还有 N 项未勾选」；全部通过 → status='completed'，reason 默认「项目完成」。
5. `reopen` 校验顺序正确：reason 缺失或过短 → 422 `RULE_REASON_REQUIRED`「必须填写原因」；非 completed → 422「只有已完成的项目可以重开」；全部通过 → status='active'。
6. 状态转换在同一事务内完成：更新 project.status、插入 project_status_log、写审计 `project.status_change`，任何一步失败全部回滚。
7. `status-logs` 返回 `{items:[{id, from_status, to_status, reason, actor_id, actor_name, created_at}]}`，按 `created_at DESC, id DESC` 排序，`actor_name` 来自 `app_user.display_name`。
8. 错误码只用了 `VALIDATION_FAILED`、`PERM_FORBIDDEN`、`NOT_FOUND`、`RULE_TASK_STATE_INVALID`、`RULE_REASON_REQUIRED` 五个，没有发明新错误码。
9. `docs/api/paths/projects.yaml` 追加 3 个路径的完整契约。
10. `apps/api/test/projects-status-a.spec.ts` 存在，第 7 节列出的 11 个用例全部通过。
11. 没有修改第 8 节列出的任何不准动的文件。
12. 已有测试 `projects-read.spec.ts`、`projects-write.spec.ts`、`projects-members.spec.ts` 全部通过，02A/02B/02C 接口行为不变。
## 10 总管审核修正（优先级高于上文）
1. 用例 8：P4 是直接 SQL 置为 completed 的，没有历史日志；reopen 后断言改为「status-logs 最新一条 from_status='completed'、to_status='active'、reason 为传入值」，不要断言总条数为 2。
2. reason 校验：去首尾空格后为空 → RULE_REASON_REQUIRED（422）；超过 500 字 → VALIDATION_FAILED。complete 的 reason 可选。

~~~

### docs/specs/PRJ-03B.md
~~~
# PRJ-03B 项目暂停、恢复（按工作日顺延）与取消接口 开发规格

## 1 目标与范围

本任务在 PRJ-02A/02B/02C 已建好的 `apps/api/src/modules/projects` 模块上**追加** 3 个状态流转接口：

1. `POST /projects/:id/pause`：暂停项目（仅 active 可暂停）。
2. `POST /projects/:id/resume`：恢复项目（仅 paused 可恢复），并按暂停期间的工作日数顺延本项目未完成任务日期。
3. `POST /projects/:id/cancel`：取消项目（active 或 paused 可取消），并取消本项目所有未验收任务。

**不在本任务内**：项目完成（completed）接口、项目重开接口、前端页面、周期变更审批流程。

**口径（不得改）**：
- 权限复用 PRJ-02A 的 `service.getAccess(userId, projectId)`：先 `visible` 否则 404「项目不存在」，再要求 `can_manage` 否则 403 `PERM_FORBIDDEN`。
- 控制器级 `@RequirePerm('project.view')` 保持不变；三个接口均无方法级权限装饰器，service 内用 `can_manage` 判定。
- 审计用 `AuditService.write`；时间用 `Clock`。
- 状态转换写 `project_status_log` + 审计，事务内完成。
- 错误码只用 `errors.ts` 已有的：`VALIDATION_FAILED` 400、`PERM_FORBIDDEN` 403、`NOT_FOUND` 404、`CONFLICT_DUPLICATE` 409、`RULE_TASK_STATE_INVALID` 422、`RULE_REASON_REQUIRED` 422。
- 原因字段统一：`reason` 去首尾空格后 2–500 字，缺失或过短 → `RULE_REASON_REQUIRED`。
- 不得改动 PRJ-02A/02B/02C 已有接口行为与已有测试。

## 2 要改/新建的文件清单

| 文件 | 操作 | 说明 |
|---|---|---|
| `apps/api/src/modules/projects/projects.controller.ts` | 修改 | 追加 `POST /projects/:id/pause`、`POST /projects/:id/resume`、`POST /projects/:id/cancel` 三个路由 |
| `apps/api/src/modules/projects/projects.service.ts` | 修改 | 追加 `pause`、`resume`、`cancel` 三个方法；注入 `AuditService`、`Clock` |
| `apps/api/src/modules/projects/projects.repository.ts` | 修改 | 追加状态更新、状态日志、任务查询/更新、任务变更日志等 SQL 方法 |
| `apps/api/src/modules/projects/projects.dto.ts` | 修改 | 追加 `ProjectStatusReasonSchema` |
| `apps/api/src/modules/projects/project-workdays.ts` | 新建 | 纯函数 `addWorkdays`、`countWorkdays`、`isWorkday` |
| `docs/api/paths/projects.yaml` | 修改 | 追加 pause、resume、cancel 三个路径契约 |
| `apps/api/test/projects-status-b.spec.ts` | 新建 | 集成测试，`describe('projects status b')` |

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
- `apps/api/test/projects-write.spec.ts`（已有测试，不得修改）
- `apps/api/test/projects-members.spec.ts`（已有测试，不得修改）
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

create table project_status_log (
  id bigint generated always as identity primary key,
  project_id bigint not null references project(id) on delete restrict,
  from_status text not null,
  to_status text not null,
  reason text not null,
  actor_id bigint not null references app_user(id) on delete restrict,
  created_at timestamptz not null default now()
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

### 3.3 task_change_log 表结构（迁移 0005 + 0012，原文）

出处：`apps/api/migrations/0005_plan_task.sql` + `apps/api/migrations/0012_task_change_log_type.sql`

```sql
create table task_change_log (
  id bigint generated always as identity primary key,
  task_id bigint not null references task(id) on delete restrict,
  changed_by bigint not null references app_user(id) on delete restrict,
  before jsonb not null,
  after jsonb not null,
  reason text,
  created_at timestamptz not null default now()
);
```

```sql
-- task_change_log 增加 type，用于区分状态流转、取消预分冲销等变更类型。
alter table task_change_log
  add column type text not null default 'status_change';
```

**说明**：迁移 0012 给 `task_change_log` 加了 `type` 列，默认值 `'status_change'`。本任务写 task_change_log 时，`type` 用 `'system_adjust'`（系统调整）。若仓库实际迁移中该列允许的值有 CHECK 约束，以迁移原文为准；若没有 CHECK 约束，直接用 `'system_adjust'`。

### 3.4 calendar_day 表结构（口径）

出处：任务大纲「工作日判断：calendar_day 表有该日记录时 kind in ('work','adjust_work') 为工作日、'rest' 为休息；没有记录时周一到周五为工作日」

```sql
-- calendar_day 表（口径，以仓库实际迁移为准）
create table calendar_day (
  id bigint generated always as identity primary key,
  day date not null unique,
  kind text not null check (kind in ('work', 'rest', 'adjust_work')),
  -- 其他字段略
);
```

### 3.5 PermissionService.getCurrentUserContext 签名（原文）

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

### 3.6 DbService 签名（原文）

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

### 3.7 Queryable 接口（原文）

出处：`apps/api/src/db/types.ts`

```typescript
export interface Queryable {
  query<T extends QueryResultRow = QueryResultRow>(
    text: string,
    params?: readonly unknown[],
  ): Promise<QueryResult<T>>;
}
```

### 3.8 AppError（原文）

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

### 3.9 错误码与 HTTP 状态（原文，只允许用这些）

出处：`packages/shared/src/errors.ts`

| 错误码 | HTTP 状态 | 中文文案 |
|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 |
| `NOT_FOUND` | 404 | 资源不存在 |
| `CONFLICT_DUPLICATE` | 409 | 数据重复 |
| `RULE_TASK_STATE_INVALID` | 422 | 任务当前状态不允许该操作 |
| `RULE_REASON_REQUIRED` | 422 | 必须填写原因 |

### 3.10 控制器写法参考（原文）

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

### 3.11 DTO 写法参考（原文）

出处：`apps/api/src/modules/work-types/work-types.dto.ts`

```typescript
import { z } from 'zod';

export const WorkTypeIdParamSchema = z.coerce.number().int().positive();

export const WorkTypeListQuerySchema = z.object({
  category: z.string().max(50).optional(),
  isActive: optionalBooleanQuerySchema,
  page: z.coerce.number().int().min(1).max(100).default(20),
});
export type WorkTypeListQuery = z.infer<typeof WorkTypeListQuerySchema>;
```

### 3.12 模块定义写法参考（原文）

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

### 3.13 AuditService.write 签名（原文）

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

### 3.14 Clock（原文）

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

### 3.16 PRJ-02A 的 service.getAccess 签名（口径）

出处：`apps/api/src/modules/projects/projects.service.ts`（PRJ-02A 已建）

```typescript
async getAccess(
  userId: number,
  projectId: number,
): Promise<{ visible: boolean; can_manage: boolean; show_points: boolean }>;
```

不可见时抛 `NOT_FOUND`「项目不存在」。

### 3.17 PRJ-02A 的详情返回结构（口径）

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
    }
  ]
}
```

### 3.18 cycle-change.repository.ts 中 task_change_log 写入参考（原文）

出处：`apps/api/src/modules/cycle-change/cycle-change.repository.ts`

```typescript
const INSERT_CHANGE_LOG_SQL = `
  INSERT INTO task_change_log
    (task_id, changed_by, type, before, after, reason, created_at)
  VALUES
    ($1, $2, 'cycle_change', $3::jsonb, $4::jsonb, $5, $6)
`;

async insertChangeLog(
  q: Queryable,
  input: {
    taskId: number;
    actorId: number;
    before: unknown;
    after: unknown;
    reason: string;
    now: Date;
  },
): Promise<void> {
  await q.query(INSERT_CHANGE_LOG_SQL, [
    input.taskId,
    input.actorId,
    JSON.stringify(input.before),
    JSON.stringify(input.after),
    input.reason,
    input.now,
  ]);
}
```

**注意**：本任务写 task_change_log 时，`type` 用 `'system_adjust'`（系统调整），不是 `'cycle_change'`。

## 4 接口定义

### 4.1 POST /projects/:id/pause

- **路径**：`/api/projects/:id/pause`（控制器写 `@Post(':id/pause')`）
- **方法**：POST
- **权限装饰器**：控制器级 `@RequirePerm('project.view')`；service 内先 `getAccess` 再要求 `can_manage`
- **路径参数**：`id`，正整数，Zod `z.coerce.number().int().positive()`
- **请求体**：

```json
{
  "reason": "客户项目暂停，等待硬件到位"
}
```

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `reason` | string | 是 | 去首尾空格后 2–500 字 |

- **响应 200**：同 `GET /projects/:id` 详情结构（见 3.17），其中 `status` 为 `paused`，`paused_at` 为暂停时间。

- **业务规则（按顺序检查）**：
  1. `getAccess(userId, projectId)`：不可见 → 404 `NOT_FOUND`「项目不存在」；可见但 `can_manage=false` → 403 `PERM_FORBIDDEN`。
  2. `reason` 去首尾空格后长度 <2 或 >500 → 422 `RULE_REASON_REQUIRED`「必须填写原因」。
  3. 项目 `status` 不是 `active` → 422 `RULE_TASK_STATE_INVALID`「只有进行中的项目可以暂停」。
  4. 全部通过 → 事务内：`status='paused'`，`paused_at=clock.now()`，写 `project_status_log`（from_status='active'，to_status='paused'，reason，actor_id=当前用户），写审计 `project.pause`，返回详情。

- **错误**：

| 错误码 | HTTP 状态 | 中文文案 | 触发条件 |
|---|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 | `id` 不是正整数、body 不是对象 |
| `RULE_REASON_REQUIRED` | 422 | 必须填写原因 | reason 缺失、去首尾空格后 <2 字或 >500 字 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 | 当前用户可见但 `can_manage=false` |
| `NOT_FOUND` | 404 | 项目不存在 | 项目不存在、已软删、或当前用户不可见 |
| `RULE_TASK_STATE_INVALID` | 422 | 只有进行中的项目可以暂停 | 项目 status 不是 active |

### 4.2 POST /projects/:id/resume

- **路径**：`/api/projects/:id/resume`（控制器写 `@Post(':id/resume')`）
- **方法**：POST
- **权限装饰器**：控制器级 `@RequirePerm('project.view')`；service 内先 `getAccess` 再要求 `can_manage`
- **路径参数**：`id`，正整数，Zod `z.coerce.number().int().positive()`
- **请求体**：

```json
{
  "reason": "硬件已到位，恢复项目"
}
```

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `reason` | string | 是 | 去首尾空格后 2–500 字 |

- **响应 200**：

```json
{
  "project": {
    "id": 1,
    "code": "PRJ-001",
    "name": "研发工作台",
    "status": "active",
    "paused_at": null,
    "can_manage": true
  },
  "shifted_task_ids": [100, 101],
  "needs_manual_adjust": [102],
  "shift_workdays": 3
}
```

`project` 为完整详情结构（同 `GET /projects/:id`，见 3.17）。

- **业务规则（按顺序检查）**：
  1. `getAccess(userId, projectId)`：不可见 → 404 `NOT_FOUND`「项目不存在」；可见但 `can_manage=false` → 403 `PERM_FORBIDDEN`。
  2. `reason` 去首尾空格后长度 <2 或 >500 → 422 `RULE_REASON_REQUIRED`「必须填写原因」。
  3. 项目 `status` 不是 `paused` → 422 `RULE_TASK_STATE_INVALID`「只有已暂停的项目可以恢复」。
  4. 计算 `shift = countWorkdays(paused_at 的北京日期（含）, now 的北京日期（不含）, isWorkday)`。
  5. 事务内：
     - `status='active'`，`paused_at=null`，写 `project_status_log`（from_status='paused'，to_status='active'，reason，actor_id=当前用户），写审计 `project.resume`。
     - 若 `shift > 0`：查询本项目 `status in ('draft','todo','active','blocked')` 的任务；对每个任务：
       - 若 `is_cross_month=false`，且 `addWorkdays(start_date, shift, isWorkday)` 与 `addWorkdays(due_date, shift, isWorkday)` 两者都与原 `due_date` 在同一个自然月（年份和月份都相同）→ 更新 `start_date`、`due_date`（`plan_days` 不变），写 `task_change_log`（before/after 记 `{startDate, dueDate}`，reason「项目恢复，按暂停 N 个工作日顺延」，changed_by=操作人，type='system_adjust'），加入 `shifted_task_ids`。
       - 不满足条件的任务不改，加入 `needs_manual_adjust`。
  6. 返回 `{project: 详情, shifted_task_ids, needs_manual_adjust, shift_workdays: shift}`。

- **错误**：

| 错误码 | HTTP 状态 | 中文文案 | 触发条件 |
|---|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 | `id` 不是正整数、body 不是对象 |
| `RULE_REASON_REQUIRED` | 422 | 必须填写原因 | reason 缺失、去首尾空格后 <2 字或 >500 字 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 | 当前用户可见但 `can_manage=false` |
| `NOT_FOUND` | 404 | 项目不存在 | 项目不存在、已软删、或当前用户不可见 |
| `RULE_TASK_STATE_INVALID` | 422 | 只有已暂停的项目可以恢复 | 项目 status 不是 paused |

### 4.3 POST /projects/:id/cancel

- **路径**：`/api/projects/:id/cancel`（控制器写 `@Post(':id/cancel')`）
- **方法**：POST
- **权限装饰器**：控制器级 `@RequirePerm('project.view')`；service 内先 `getAccess` 再要求 `can_manage`
- **路径参数**：`id`，正整数，Zod `z.coerce.number().int().positive()`
- **请求体**：

```json
{
  "reason": "项目终止"
}
```

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `reason` | string | 是 | 去首尾空格后 2–500 字 |

- **响应 200**：

```json
{
  "project": {
    "id": 1,
    "code": "PRJ-001",
    "name": "研发工作台",
    "status": "cancelled",
    "can_manage": true
  },
  "cancelled_task_ids": [100, 101, 102]
}
```

`project` 为完整详情结构（同 `GET /projects/:id`，见 3.17）。

- **业务规则（按顺序检查）**：
  1. `getAccess(userId, projectId)`：不可见 → 404 `NOT_FOUND`「项目不存在」；可见但 `can_manage=false` → 403 `PERM_FORBIDDEN`。
  2. `reason` 去首尾空格后长度 <2 或 >500 → 422 `RULE_REASON_REQUIRED`「必须填写原因」。
  3. 项目 `status` 不是 `active` 或 `paused` → 422 `RULE_TASK_STATE_INVALID`「项目已结束」。
  4. 事务内：
     - `status='cancelled'`，写 `project_status_log`（from_status=原状态，to_status='cancelled'，reason，actor_id=当前用户），写审计 `project.cancel`。
     - 查询本项目 `status not in ('accepted','closed','cancelled')` 的任务，全部改为 `'cancelled'`，每个任务写 `task_change_log`（before/after 记 `{status}`，reason「项目取消：」+原因，changed_by=操作人，type='system_adjust'），收集任务 id 到 `cancelled_task_ids`。
     - 已验收任务（accepted/closed）保留不变。
  5. 返回 `{project: 详情, cancelled_task_ids}`。

- **错误**：

| 错误码 | HTTP 状态 | 中文文案 | 触发条件 |
|---|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 | `id` 不是正整数、body 不是对象 |
| `RULE_REASON_REQUIRED` | 422 | 必须填写原因 | reason 缺失、去首尾空格后 <2 字或 >500 字 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 | 当前用户可见但 `can_manage=false` |
| `NOT_FOUND` | 404 | 项目不存在 | 项目不存在、已软删、或当前用户不可见 |
| `RULE_TASK_STATE_INVALID` | 422 | 项目已结束 | 项目 status 不是 active 或 paused |

## 5 权限矩阵

| 角色 | 权限配置 | pause | resume | cancel |
|---|---|---|---|---|
| 销售 | 无 project 权限 | 403，不发请求 | 403，不发请求 | 403，不发请求 |
| 工程师 eA（PM） | project.view | 200（can_manage=true） | 200（can_manage=true） | 200（can_manage=true） |
| 工程师 eB（member） | project.view | 403（can_manage=false） | 403（can_manage=false） | 403（can_manage=false） |
| 工程师 eD（非成员） | project.view | 404（不可见） | 404（不可见） | 404（不可见） |
| 组长 | project.view | 403（can_manage=false，除非是 PM） | 403（can_manage=false，除非是 PM） | 403（can_manage=false，除非是 PM） |
| 经理 | project.view + project.edit | 200（can_manage=true） | 200（can_manage=true） | 200（can_manage=true） |
| BOSS | `*` | 200（can_manage=true） | 200（can_manage=true） | 200（can_manage=true） |
| 本项目 PM（产品经理） | project.view | 200（can_manage=true） | 200（can_manage=true） | 200（can_manage=true） |

**说明**：
- 控制器级 `@RequirePerm('project.view')` 由 AuthGuard 统一拦截，无权限直接 403，不会进入 service。
- 三个接口均无方法级权限装饰器，进入 service 后先 `getAccess` 判 `visible`（否则 404），再判 `can_manage`（否则 403）。
- `can_manage` 复用 02A 的 `getAccess`：全局管理（`project.edit` 或 `'*'`）或 `pm_id = 当前用户`。

## 6 业务规则与边界情况

### 6.1 reason 校验

- `reason` 去首尾空格后长度必须在 2–500 字之间。
- 缺失、空字符串、去空格后 <2 字或 >500 字 → 422 `RULE_REASON_REQUIRED`「必须填写原因」。

**算例**：
- `reason: '  '` → 去空格后长度 0 → 422
- `reason: 'a'` → 去空格后长度 1 → 422
- `reason: 'ab'` → 去空格后长度 2 → 通过
- `reason: 'a'.repeat(501)` → 去空格后长度 501 → 422
- `reason: 'a'.repeat(500)` → 去空格后长度 500 → 通过

### 6.2 工作日判断规则

- `calendar_day` 表有该日记录时：`kind in ('work','adjust_work')` 为工作日，`'rest'` 为休息日。
- 没有记录时：周一到周五为工作日，周六周日为休息日。
- 北京时区（Asia/Shanghai）判断日期。

### 6.3 纯函数定义（project-workdays.ts）

新建文件 `apps/api/src/modules/projects/project-workdays.ts`，导出以下纯函数：

```typescript
export type IsWorkday = (dateStr: string) => boolean;

/**
 * 判断某日期字符串（'YYYY-MM-DD'）是否为工作日。
 * 默认规则：周一到周五为工作日，周六周日为休息日。
 * 调用方可传入自定义 isWorkday 以叠加 calendar_day 调休规则。
 */
export function isWorkday(dateStr: string): boolean;

/**
 * 从 fromInclusive（'YYYY-MM-DD'，含）到 toExclusive（'YYYY-MM-DD'，不含）
 * 之间的工作日个数。
 */
export function countWorkdays(
  fromInclusive: string,
  toExclusive: string,
  isWorkdayFn: IsWorkday = isWorkday,
): number;

/**
 * 从 dateStr（'YYYY-MM-DD'）开始，顺延 n 个工作日（跳过非工作日），
 * 返回顺延后的日期字符串（'YYYY-MM-DD'）。
 * n >= 0；n = 0 时返回原日期。
 */
export function addWorkdays(
  dateStr: string,
  n: number,
  isWorkdayFn: IsWorkday = isWorkday,
): string;
```

**实现要点**：
- 日期解析用 `new Date(dateStr + 'T00:00:00+08:00')` 或等价方式，避免 UTC 时区偏移导致日期错一天。
- 日期格式化用本地函数 `formatDate(d: Date): string`，返回 `'YYYY-MM-DD'`（用 `getFullYear`、`getMonth`、`getDate` 拼接，不用 `toISOString`）。
- `countWorkdays`：从 `fromInclusive` 开始逐日检查，直到 `toExclusive`（不含），累计工作日数。
- `addWorkdays`：从 `dateStr` 的次日开始逐日检查，累计工作日数达到 n 时返回该日期；n=0 返回原日期。

**算例（默认 isWorkday，无调休）**：

`countWorkdays`：
1. `countWorkdays('2025-01-06', '2025-01-10')`（周一到周五，不含周五）→ 4（1/6、1/7、1/8、1/9）
2. `countWorkdays('2025-01-10', '2025-01-14')`（周五到周二，不含周二）→ 2（1/10 周五、1/13 周一；1/11、1/12 是周末）
3. `countWorkdays('2025-01-06', '2025-01-06')` → 0（起止相同）

`addWorkdays`：
1. `addWorkdays('2025-01-06', 3)`（周一）→ `'2025-01-09'`（周四）
2. `addWorkdays('2025-01-10', 3)`（周五）→ `'2025-01-15'`（周三；跳过 1/11、1/12 周末）
3. `addWorkdays('2025-01-06', 0)` → `'2025-01-06'`

**算例（含 calendar_day 调休）**：

假设 calendar_day 有记录：`2025-01-13`（周一）kind='rest'（调休休息），`2025-01-11`（周六）kind='adjust_work'（调休上班）。

自定义 `isWorkdayFn`：
```typescript
function isWorkdayWithCalendar(dateStr: string): boolean {
  const row = calendarMap.get(dateStr);
  if (row) return row.kind === 'work' || row.kind === 'adjust_work';
  return isWorkday(dateStr);
}
```

1. `countWorkdays('2025-01-10', '2025-01-14', isWorkdayWithCalendar)`（周五到周二，不含周二）→ 2（1/10 周五、1/11 周六调休上班；1/12 周日休息、1/13 周一调休休息）
2. `addWorkdays('2025-01-10', 3, isWorkdayWithCalendar)`（周五）→ `'2025-01-14'`（周二；1/11 调休上班、1/12 周日休息、1/13 调休休息、1/14 周二）

### 6.4 暂停期间工作日数计算（resume）

- `shift = countWorkdays(paused_at 的北京日期（含）, now 的北京日期（不含）, isWorkdayWithCalendar)`
- `paused_at` 是 timestamptz，转北京日期：用 `Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai' })` 或等价方式取 `'YYYY-MM-DD'`。
- `now` 是 `Clock.now()`，同样转北京日期。
- 若 `shift = 0`（当天暂停当天恢复，或暂停期间无工作日），不顺延任何任务，`shifted_task_ids=[]`，`needs_manual_adjust=[]`。

**算例**：
- paused_at = 2025-01-06（周一）10:00 北京时间，now = 2025-01-09（周四）10:00 北京时间 → shift = countWorkdays('2025-01-06', '2025-01-09') = 3（1/6、1/7、1/8）
- paused_at = 2025-01-10（周五），now = 2025-01-13（周一）→ shift = countWorkdays('2025-01-10', '2025-01-13') = 1（1/10 周五；1/11、1/12 周末）
- paused_at = 2025-01-10（周五），now = 2025-01-10（周五，同一天）→ shift = 0

### 6.5 任务顺延规则（resume）

- 只处理本项目 `status in ('draft','todo','active','blocked')` 的任务。
- 对每个任务：
  - 若 `is_cross_month = true` → 不改，加入 `needs_manual_adjust`。
  - 若 `is_cross_month = false`：
    - 计算 `newStart = addWorkdays(start_date, shift, isWorkdayWithCalendar)`
    - 计算 `newDue = addWorkdays(due_date, shift, isWorkdayWithCalendar)`
    - 若 `newStart` 和 `newDue` 都与原 `due_date` 在同一个自然月（年份和月份都相同）→ 更新 `start_date=newStart`、`due_date=newDue`（`plan_days` 不变），写 `task_change_log`，加入 `shifted_task_ids`。
    - 否则 → 不改，加入 `needs_manual_adjust`。
- `shift = 0` 时：所有任务都不改，`shifted_task_ids=[]`，`needs_manual_adjust=[]`（因为 addWorkdays 返回原日期，仍在同月，但 shift=0 时按口径不产生顺延，直接跳过）。

**算例 1（同月顺延）**：
- 任务 T1：start_date='2025-01-06'，due_date='2025-01-20'，is_cross_month=false，status='active'
- shift=3，无调休
- newStart = addWorkdays('2025-01-06', 3) = '2025-01-09'
- newDue = addWorkdays('2025-01-20', 3) = '2025-01-23'
- 原 due_date 是 2025-01，newStart 和 newDue 都是 2025-01 → 同月 → 更新，加入 shifted_task_ids

**算例 2（跨月进入 needs_manual_adjust）**：
- 任务 T2：start_date='2025-01-28'，due_date='2025-01-31'，is_cross_month=false，status='active'
- shift=3，无调休
- newStart = addWorkdays('2025-01-28', 3) = '2025-01-31'
- newDue = addWorkdays('2025-01-31', 3) = '2025-02-05'
- newDue 是 2025-02，与原 due_date 的 2025-01 不同月 → 不改，加入 needs_manual_adjust

**算例 3（is_cross_month=true）**：
- 任务 T3：is_cross_month=true，status='active'
- 不管日期如何 → 不改，加入 needs_manual_adjust

**算例 4（已验收任务不处理）**：
- 任务 T4：status='accepted'
- 不在处理范围内，不加入 shifted_task_ids 也不加入 needs_manual_adjust

### 6.6 取消任务规则（cancel）

- 只处理本项目 `status not in ('accepted','closed','cancelled')` 的任务。
- 全部改为 `'cancelled'`，写 `task_change_log`（before/after 记 `{status}`，reason「项目取消：」+原因）。
- 已验收任务（accepted/closed）保留不变。
- 已取消任务（cancelled）不在处理范围内（本来就不在 `not in` 列表里）。

**算例**：
- 项目有任务：T1 active、T2 pending、T3 accepted、T4 cancelled
- cancel 后：T1 → cancelled，T2 → cancelled，T3 保持 accepted，T4 保持 cancelled
- `cancelled_task_ids = [T1.id, T2.id]`

### 6.7 状态转换限制

- pause：仅 `active` 可暂停；`paused`、`completed`、`cancelled` → 422「只有进行中的项目可以暂停」。
- resume：仅 `paused` 可恢复；`active`、`completed`、`cancelled` → 422「只有已暂停的项目可以恢复」。
- cancel：`active` 或 `paused` 可取消；`completed`、`cancelled` → 422「项目已结束」。

### 6.8 事务与审计

- 三个接口的状态更新、状态日志、任务更新、任务变更日志、审计都在**同一个事务**内完成。
- 审计 action：
  - pause：`project.pause`，targetType='project'，targetId=String(projectId)，before={status:'active'}，after={status:'paused'}，reason=原因。
  - resume：`project.resume`，targetType='project'，targetId=String(projectId)，before={status:'paused'}，after={status:'active'}，reason=原因。
  - cancel：`project.cancel`，targetType='project'，targetId=String(projectId)，before={status:原状态}，after={status:'cancelled'}，reason=原因。
- `AuditService.write(entry, q)` 传入事务连接 `q`，确保审计与业务同事务。

### 6.9 SQL 参数类型注意

- 同一个 `$n` 参数不要用在不同类型的位置（PG 报 inconsistent types deduced）。
- 需要时显式写 `$1::bigint` / `$1::text`，或拆成两个参数。

## 7 必须新增的测试用例清单

测试文件：`apps/api/test/projects-status-b.spec.ts`

`describe('projects status b')`，照 `support-handler-only.spec.ts` 建库建角色登录；项目、成员、任务、calendar_day 直接 SQL 插入。

角色与用户（同 02A）：
- `boss`：权限 `'*'`，数据范围 `all`
- `manager`：权限 `project.view`、`project.create`、`project.edit`、`project.delete`，数据范围 `team`
- `group_leader`：权限 `project.view`，数据范围 `group`
- `engineer eA`：权限 `project.view`，数据范围 `self`
- `engineer eB`：权限 `project.view`，数据范围 `self`
- `engineer eD`：权限 `project.view`，数据范围 `self`，不在组长的组里，不是任何项目成员
- `sales`：无 project 权限

前置数据（beforeAll 中 SQL 插入）：
- 插入 `period` 行（task 外键需要）
- 项目 P1：pm = eA，成员 eB（member），status='active'
- 项目 P2：pm = eA，status='paused'，paused_at 用 SQL 设为固定日期（见用例说明）
- 项目 P3：pm = eA，status='cancelled'
- 任务：P1 下插入任务用于 cancel 测试；P2 下插入任务用于 resume 测试

**Clock 的测试替换方式**：照 `test-app.ts` / 现有用例。若测试需要固定 now，在 `createTestApp` 时传入可控 Clock（如 `createTestApp({ databaseUrl: db.url, clock: new Clock(() => new Date('2025-01-09T02:00:00Z')) })`，具体以 `test-app.ts` 实际签名为准）。若 `test-app.ts` 不支持传 Clock，则用 SQL 直接设定 `paused_at` 为相对固定日期，使 `shift` 可预期。

**resume 测试的 paused_at 设定**：用 SQL 直接设定 `paused_at` 为固定日期。例如固定 now 为 2025-01-09（周四）北京时间，paused_at 设为 2025-01-06（周一）北京时间，则 shift=3（1/6、1/7、1/8）。SQL 写法：
```sql
UPDATE project SET paused_at = '2025-01-06T00:00:00+08:00' WHERE id = $1;
```
若 Clock 可控，则用 Clock 固定 now；若不可控，则用 SQL 设定 paused_at 为「当前北京时间往前推 3 个工作日」的日期，并在测试中动态计算期望值。

用例：

| # | describe/it 名称 | 前置数据 | 断言 |
|---|---|---|---|
| 1 | `addWorkdays 跨周末顺延` | 无 | `addWorkdays('2025-01-10', 3)` === `'2025-01-15'` |
| 2 | `addWorkdays n=0 返回原日期` | 无 | `addWorkdays('2025-01-06', 0)` === `'2025-01-06'` |
| 3 | `addWorkdays 含 calendar 调休` | calendarMap 有 2025-01-11 adjust_work、2025-01-13 rest | `addWorkdays('2025-01-10', 3, isWorkdayWithCalendar)` === `'2025-01-14'` |
| 4 | `countWorkdays 跨周末` | 无 | `countWorkdays('2025-01-10', '2025-01-14')` === 2 |
| 5 | `countWorkdays 起止相同为 0` | 无 | `countWorkdays('2025-01-06', '2025-01-06')` === 0 |
| 6 | `countWorkdays 含 calendar 调休` | calendarMap 有 2025-01-11 adjust_work、2025-01-13 rest | `countWorkdays('2025-01-10', '2025-01-14', isWorkdayWithCalendar)` === 2 |
| 7 | `pause 无 reason 返回 422` | eA 登录，P1 active | `res.statusCode === 422`，`res.json().code === 'RULE_REASON_REQUIRED'` |
| 8 | `pause 成功 status 变为 paused` | eA 登录，P1 active，POST `{reason:'客户项目暂停'}` | `res.statusCode === 200`，`res.json().status === 'paused'`，`res.json().paused_at` 非空；SQL 查 project_status_log 多 1 条 |
| 9 | `非 active 项目 pause 返回 422` | eA 登录，P2 paused，POST `{reason:'x'}` | `res.statusCode === 422`，`res.json().code === 'RULE_TASK_STATE_INVALID'` |
| 10 | `eB 普通成员 pause 返回 403` | eB 登录，P1 active，POST `{reason:'x'}` | `res.statusCode === 403`，`res.json().code === 'PERM_FORBIDDEN'` |
| 11 | `resume 同月任务 due_date 顺延 3 个工作日` | eA 登录，P2 paused（paused_at 设为 3 个工作日前），P2 下有任务 T1（start_date 和 due_date 都在同月且顺延后仍同月），POST `{reason:'恢复项目'}` | `res.statusCode === 200`，`res.json().shift_workdays === 3`，`res.json().shifted_task_ids` 含 T1.id；SQL 查 T1 的 due_date 为原 due_date 顺延 3 个工作日；task_change_log 多 1 条 |
| 12 | `resume 跨月任务进入 needs_manual_adjust 且日期不变` | eA 登录，P2 paused，P2 下有任务 T2（due_date 在月末，顺延后跨月），POST `{reason:'恢复项目'}` | `res.statusCode === 200`，`res.json().needs_manual_adjust` 含 T2.id；SQL 查 T2 的 start_date、due_date 不变 |
| 13 | `cancel active 任务变 cancelled、accepted 任务不变` | eA 登录，P1 active，P1 下有任务 T3（active）、T4（accepted），POST `{reason:'项目终止'}` | `res.statusCode === 200`，`res.json().cancelled_task_ids` 含 T3.id 不含 T4.id；SQL 查 T3.status === 'cancelled'，T4.status === 'accepted' |
| 14 | `已 cancelled 项目再 cancel 返回 422` | eA 登录，P3 cancelled，POST `{reason:'x'}` | `res.statusCode === 422`，`res.json().code === 'RULE_TASK_STATE_INVALID'` |

**测试数据插入注意**：
- 同一个 `$n` 参数不要同时用在不同类型的位置（例如既比较 text 又比较 bigint），PostgreSQL 会报「inconsistent types deduced for parameter」导致整组用例在 beforeAll 失败、全部跳过。需要时显式写 `$1::bigint` / `$1::text`，或拆成两个参数。
- 用例 11 和 12 用不同的任务（T1、T2），避免用例顺序相互影响。
- 用例 13 用 P1（active），用例 14 用 P3（cancelled），避免用例顺序相互影响。
- 纯函数用例（1–6）不依赖数据库，直接 import `project-workdays.ts` 测试。

## 8 明确不准动的地方

1. **迁移文件**：`apps/api/migrations/` 下所有文件，包括迁移 0021、0005、0012。本任务不新建、不修改迁移。
2. **`packages/shared/src/errors.ts`**：不新增、不修改错误码。
3. **`apps/api/src/modules/rbac/permission.service.ts`**：不修改。
4. **`apps/api/src/modules/tasks/crud/tasks-crud.repository.ts`**：不修改。
5. **`apps/api/src/common/guards/auth.guard.ts`**：不修改。
6. **`apps/api/src/common/decorators/require-perm.decorator.ts`**：不修改。
7. **`apps/api/src/common/pipes/zod-validation.pipe.ts`**：不修改。
8. **`apps/api/src/db/db.service.ts`**、**`apps/api/src/db/types.ts`**：不修改。
9. **`apps/api/test/helpers/`** 下所有文件：不修改。
10. **`apps/api/test/projects-read.spec.ts`**：不得删除、不得修改已有用例。
11. **`apps/api/test/projects-write.spec.ts`**：不得删除、不得修改已有用例。
12. **`apps/api/test/projects-members.spec.ts`**：不得删除、不得修改已有用例。
13. **`apps/api/src/modules/projects/project-access.ts`**：02A 已建，本任务不修改。
14. **`apps/api/src/modules/projects/projects.module.ts`**：02A 已建，本任务不修改。
15. **02A/02B/02C 已有接口行为**：`GET /projects`、`GET /projects/:id`、`POST /projects`、`PATCH /projects/:id`、`DELETE /projects/:id`、`GET /projects/member-options`、`GET /projects/options`、`POST /projects/:id/members`、`DELETE /projects/:id/members/:userId`、`GET /projects/:id/tasks` 的响应结构、权限判定、错误码不得改变。

## 9 DoD（验收标准）

1. `projects.controller.ts` 追加三个路由：`POST /projects/:id/pause`、`POST /projects/:id/resume`、`POST /projects/:id/cancel`，均无方法级权限装饰器。
2. `projects.service.ts` 追加 `pause`、`resume`、`cancel` 三个方法；每个方法先调 `getAccess` 判 `visible`（否则 404「项目不存在」）再判 `can_manage`（否则 403 `PERM_FORBIDDEN`）。
3. `projects.dto.ts` 追加 `ProjectStatusReasonSchema`：`reason` 为 string，去首尾空格后 2–500 字。
4. `project-workdays.ts` 存在，导出纯函数 `isWorkday`、`countWorkdays`、`addWorkdays`，不依赖 Nest 注入。
5. pause 接口：仅 active 可暂停，否则 422「只有进行中的项目可以暂停」；成功 `status='paused'`，`paused_at=clock.now()`，写 `project_status_log` 和审计 `project.pause`，事务内完成。
6. resume 接口：仅 paused 可恢复，否则 422「只有已暂停的项目可以恢复」；成功 `status='active'`，`paused_at=null`，写 `project_status_log` 和审计 `project.resume`，事务内完成。
7. resume 的日期顺延：`shift = countWorkdays(paused_at 北京日期（含）, now 北京日期（不含）, isWorkdayWithCalendar)`；`shift>0` 时对 `status in ('draft','todo','active','blocked')` 且 `is_cross_month=false` 且顺延后仍在原 due_date 同月的任务更新 `start_date`、`due_date`（`plan_days` 不变），写 `task_change_log`（type='system_adjust'，reason「项目恢复，按暂停 N 个工作日顺延」）；不满足条件的任务进 `needs_manual_adjust`。
8. cancel 接口：active 或 paused 可取消，否则 422「项目已结束」；成功 `status='cancelled'`，本项目 `status not in ('accepted','closed','cancelled')` 的任务全部改为 `'cancelled'`（写 `task_change_log`，reason「项目取消：」+原因），已验收任务保留；写 `project_status_log` 和审计 `project.cancel`，事务内完成。
9. 错误码只用了 `VALIDATION_FAILED`、`PERM_FORBIDDEN`、`NOT_FOUND`、`CONFLICT_DUPLICATE`、`RULE_TASK_STATE_INVALID`、`RULE_REASON_REQUIRED` 六个，没有发明新错误码。
10. `docs/api/paths/projects.yaml` 追加 pause、resume、cancel 三个路径的完整契约。
11. `apps/api/test/projects-status-b.spec.ts` 存在，第 7 节列出的 14 个用例全部通过。
12. 没有修改第 8 节列出的任何不准动的文件。
13. 已有测试 `projects-read.spec.ts`、`projects-write.spec.ts`、`projects-members.spec.ts` 全部通过，02A/02B/02C 接口行为不变。
## 10 总管审核修正（优先级高于上文）
1. 用例 3 的期望值算错：2025-01-10 周五起顺延 3 个工作日，01-11 周六为 adjust_work（算工作日，第 1 个），01-12 周日休，01-13 为 rest（不算），01-14 周二（第 2 个），01-15 周三（第 3 个）→ 期望 '2025-01-15'。
2. 用例 11/12 优先用可控 Clock（看 test-app.ts 是否支持覆盖 Clock provider）；不支持时用 SQL 把 paused_at 设为「测试运行时的北京日期往前推 3 个工作日」，期望值在测试里用同一个纯函数 countWorkdays/addWorkdays 计算，任务日期也要相对今天构造（T1 选一个顺延后仍在当月的日期区间；若今天离月末太近导致无法构造，就选下个月月初的日期作为 T1 的起止）。

~~~

### apps/web/src/components/support/SupportActions.vue
~~~
<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import {
  ElButton,
  ElDialog,
  ElDropdown,
  ElDropdownItem,
  ElDropdownMenu,
  ElForm,
  ElFormItem,
  ElInput,
  ElOption,
  ElSelect,
} from 'element-plus';
import type { RoleCode } from '@rdw/shared';
import type { SupportTicket } from '../../api/support';
import { confirmAction, confirmDanger } from '@/utils/confirm';

export interface SupportEvidencePayload {
  rootCause: string;
  action: string;
  verification: string;
}

const TIER_OPTIONS = ['S1', 'S2', 'S2L'] as const;
type SelectableTier = (typeof TIER_OPTIONS)[number];

type DialogType = 'evidence' | 'reject' | 'evaluate' | null;
type ActionKey =
  | 'approve'
  | 'reject'
  | 'evaluate'
  | 'claim'
  | 'process'
  | 'submitEvidence'
  | 'accept'
  | 'close'
  | 'confirm'
  | 'reopen';

interface SupportActionItem {
  key: ActionKey;
  label: string;
  danger?: boolean;
}

const props = withDefaults(
  defineProps<{
    ticket: SupportTicket;
    currentUser: {
      id: number;
      roles: RoleCode[];
      permissions: string[];
    };
    loading?: boolean;
  }>(),
  { loading: false },
);

type SupportActionEmits = {
  (e: 'evaluate', tier: SelectableTier): void;
  (e: 'approve', approve: boolean, reason?: string): void;
  (e: 'claim'): void;
  (e: 'process'): void;
  (e: 'submitEvidence', evidence: SupportEvidencePayload): void;
  (e: 'accept'): void;
  (e: 'close'): void;
  (e: 'confirm'): void;
  (e: 'reopen'): void;
};

const emit = defineEmits<SupportActionEmits>();

const roles = computed(() => props.currentUser.roles);
const isSales = computed(() => roles.value.includes('sales_ops'));
const isManagerOrBoss = computed(
  () => roles.value.includes('manager') || roles.value.includes('boss'),
);
const hasPerm = (code: string): boolean =>
  props.currentUser.permissions.includes(code) ||
  props.currentUser.permissions.includes('*');

function isSelectableTier(value: string): value is SelectableTier {
  return value === 'S1' || value === 'S2' || value === 'S2L';
}

const selectedTier = ref<SelectableTier>('S2');
watch(
  () => props.ticket.tier,
  (tier) => {
    selectedTier.value = isSelectableTier(tier) ? tier : 'S2';
  },
  { immediate: true },
);

const evidence = reactive<SupportEvidencePayload>({
  rootCause: '',
  action: '',
  verification: '',
});

let evidenceTicketId: string | undefined;
watch(
  () => props.ticket.id,
  (id) => {
    if (evidenceTicketId !== id) {
      evidenceTicketId = id;
      evidence.rootCause = '';
      evidence.action = '';
      evidence.verification = '';
    }
  },
  { immediate: true },
);

const dialogVisible = ref(false);
const dialogType = ref<DialogType>(null);
const rejectReason = ref('');

const canEvaluate = computed(
  () =>
    !isSales.value &&
    props.ticket.status === 'pending_evaluation' &&
    hasPerm('support.evaluate'),
);

const canApprove = computed(
  () =>
    props.ticket.tier === 'S2' &&
    props.ticket.tierStatus === 'pending' &&
    isManagerOrBoss.value &&
    hasPerm('support.review'),
);

const canClaim = computed(
  () =>
    props.ticket.status === 'pending_evaluation' &&
    props.ticket.assigneeId == null &&
    hasPerm('support.claim'),
);

const canProcess = computed(
  () =>
    props.ticket.status === 'claimed' &&
    props.ticket.assigneeId === props.currentUser.id &&
    (hasPerm('support.claim') || hasPerm('support.assign')),
);

const evidenceComplete = computed(
  () =>
    Boolean(evidence.rootCause.trim()) &&
    Boolean(evidence.action.trim()) &&
    Boolean(evidence.verification.trim()),
);

const canSubmitEvidence = computed(
  () =>
    props.ticket.status === 'processing' &&
    props.ticket.assigneeId === props.currentUser.id &&
    hasPerm('support.claim'),
);

const canAccept = computed(
  () =>
    props.ticket.status === 'pending_rd_acceptance' &&
    isManagerOrBoss.value &&
    hasPerm('support.review'),
);

const canClose = computed(
  () =>
    props.ticket.status === 'pending_review' &&
    isManagerOrBoss.value &&
    hasPerm('support.review'),
);

const isOwnSubmitter = computed(
  () =>
    props.ticket.submitterId === undefined ||
    props.ticket.submitterId === props.currentUser.id,
);

const canConfirm = computed(
  () =>
    isSales.value &&
    props.ticket.status === 'closed' &&
    props.ticket.confirmedAt == null &&
    props.ticket.submitterId === props.currentUser.id,
);

const withinReopenWindow = computed(() => {
  if (!props.ticket.confirmedAt) return true;
  const confirmed = new Date(props.ticket.confirmedAt).getTime();
  if (Number.isNaN(confirmed)) return true;
  return Date.now() - confirmed <= 7 * 24 * 60 * 60 * 1000;
});

const canReopen = computed(
  () =>
    isSales.value &&
    isOwnSubmitter.value &&
    props.ticket.status === 'closed' &&
    withinReopenWindow.value,
);

const availableActions = computed<SupportActionItem[]>(() => {
  const actions: SupportActionItem[] = [];
  if (canApprove.value) {
    actions.push({ key: 'approve', label: '审批通过' });
    actions.push({ key: 'reject', label: '驳回', danger: true });
  }
  if (canEvaluate.value) {
    actions.push({ key: 'evaluate', label: '评估档位' });
  }
  if (canClaim.value) {
    actions.push({ key: 'claim', label: '认领' });
  }
  if (canProcess.value) {
    actions.push({ key: 'process', label: '开始处理' });
  }
  if (canSubmitEvidence.value) {
    actions.push({ key: 'submitEvidence', label: '提交处理证据' });
  }
  if (canAccept.value) {
    actions.push({ key: 'accept', label: '研发验收' });
  }
  if (canClose.value) {
    actions.push({ key: 'close', label: '关闭', danger: true });
  }
  if (canConfirm.value) {
    actions.push({ key: 'confirm', label: '销售确认' });
  }
  if (canReopen.value) {
    actions.push({ key: 'reopen', label: '重开', danger: true });
  }
  return actions;
});

const primaryAction = computed(() => availableActions.value[0] ?? null);
const secondaryActions = computed(() => availableActions.value.slice(1));

const dialogTitle = computed(() => {
  if (dialogType.value === 'evidence') return '提交处理证据';
  if (dialogType.value === 'reject') return '驳回';
  if (dialogType.value === 'evaluate') return '评估档位';
  return '';
});

const dialogConfirmType = computed<'primary' | 'danger'>(() =>
  dialogType.value === 'reject' ? 'danger' : 'primary',
);

const dialogConfirmDisabled = computed(() => {
  if (dialogType.value === 'reject') return !rejectReason.value.trim();
  if (dialogType.value === 'evidence') return !evidenceComplete.value;
  return false;
});

function openDialog(type: Exclude<DialogType, null>): void {
  dialogType.value = type;
  if (type === 'reject') rejectReason.value = '';
  dialogVisible.value = true;
}

function handleDialogConfirm(): void {
  if (!dialogType.value || dialogConfirmDisabled.value) return;

  if (dialogType.value === 'evaluate') {
    emit('evaluate', selectedTier.value);
  } else if (dialogType.value === 'reject') {
    emit('approve', false, rejectReason.value);
  } else if (dialogType.value === 'evidence') {
    emit('submitEvidence', {
      rootCause: evidence.rootCause,
      action: evidence.action,
      verification: evidence.verification,
    });
  }

  dialogVisible.value = false;
}

async function handleAction(action: SupportActionItem): Promise<void> {
  if (props.loading) return;

  if (action.key === 'evaluate') {
    openDialog('evaluate');
    return;
  }

  if (action.key === 'submitEvidence') {
    openDialog('evidence');
    return;
  }

  if (action.key === 'reject') {
    openDialog('reject');
    return;
  }

  if (action.key === 'close') {
    const confirmed = await confirmDanger('确认关闭该支持单？');
    if (!confirmed) return;
    emit('close');
    return;
  }

  if (action.key === 'reopen') {
    const confirmed = await confirmAction('确认申请重开该支持单？');
    if (!confirmed) return;
    emit('reopen');
    return;
  }

  if (action.key === 'approve') {
    emit('approve', true);
    return;
  }

  if (action.key === 'claim') {
    emit('claim');
    return;
  }

  if (action.key === 'process') {
    emit('process');
    return;
  }

  if (action.key === 'accept') {
    emit('accept');
    return;
  }

  if (action.key === 'confirm') {
    emit('confirm');
  }
}

function handlePrimaryClick(): void {
  if (primaryAction.value) {
    void handleAction(primaryAction.value);
  }
}

function handleSecondaryCommand(key: string): void {
  const action = secondaryActions.value.find((item) => item.key === key);
  if (action) {
    void handleAction(action);
  }
}
</script>

<template>
  <div class="support-actions">
    <ElButton
      v-if="primaryAction"
      type="primary"
      class="support-actions-main"
      :class="{ 'support-actions-main--danger': primaryAction.danger }"
      :loading="loading"
      :disabled="loading"
      @click="handlePrimaryClick"
    >
      {{ primaryAction.label }}
    </ElButton>

    <ElDropdown
      v-if="secondaryActions.length > 0"
      trigger="click"
      :teleported="false"
      @command="handleSecondaryCommand"
    >
      <ElButton class="support-actions-more" :disabled="loading">
        更多
      </ElButton>
      <template #dropdown>
        <ElDropdownMenu>
          <ElDropdownItem
            v-for="action in secondaryActions"
            :key="action.key"
            :command="action.key"
            :class="{ 'support-actions-item--danger': action.danger }"
          >
            {{ action.label }}
          </ElDropdownItem>
        </ElDropdownMenu>
      </template>
    </ElDropdown>

    <ElDialog
      v-model="dialogVisible"
      :title="dialogTitle"
      width="480px"
      destroy-on-close
    >
      <ElForm label-position="top" @submit.prevent>
        <ElFormItem v-if="dialogType === 'evaluate'" label="档位">
          <ElSelect v-model="selectedTier" placeholder="请选择档位">
            <ElOption
              v-for="tier in TIER_OPTIONS"
              :key="tier"
              :label="tier"
              :value="tier"
            />
          </ElSelect>
        </ElFormItem>

        <ElFormItem
          v-else-if="dialogType === 'reject'"
          label="驳回原因"
          required
        >
          <ElInput
            v-model="rejectReason"
            type="textarea"
            :rows="4"
            placeholder="请输入驳回原因"
          />
        </ElFormItem>

        <template v-else-if="dialogType === 'evidence'">
          <ElFormItem label="根因" required>
            <ElInput
              v-model="evidence.rootCause"
              type="textarea"
              :rows="3"
              placeholder="请填写根因"
            />
          </ElFormItem>
          <ElFormItem label="处理动作" required>
            <ElInput
              v-model="evidence.action"
              type="textarea"
              :rows="3"
              placeholder="请填写处理动作"
            />
          </ElFormItem>
          <ElFormItem label="验证结果" required>
            <ElInput
              v-model="evidence.verification"
              type="textarea"
              :rows="3"
              placeholder="请填写验证结果"
            />
          </ElFormItem>
          <p v-if="!evidenceComplete" class="support-actions-hint">
            需先填写根因、处理动作、验证结果三项证据
          </p>
        </template>
      </ElForm>

      <template #footer>
        <ElButton @click="dialogVisible = false">取消</ElButton>
        <ElButton
          :type="dialogConfirmType"
          :disabled="dialogConfirmDisabled"
          @click="handleDialogConfirm"
        >
          确定
        </ElButton>
      </template>
    </ElDialog>
  </div>
</template>

<style scoped>
.support-actions {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  flex-wrap: wrap;
}

.support-actions-main--danger {
  --el-button-bg-color: var(--danger);
  --el-button-border-color: var(--danger);
  --el-button-text-color: var(--danger-on);
  --el-button-hover-bg-color: var(--state-danger);
  --el-button-hover-border-color: var(--state-danger);
  --el-button-hover-text-color: var(--danger-on);
  --el-button-active-bg-color: var(--state-danger);
  --el-button-active-border-color: var(--state-danger);
}

.support-actions-more {
  color: var(--fg-2);
}

.support-actions-item--danger {
  color: var(--danger);
}

.support-actions-hint {
  margin: var(--space-2) 0 0;
  font-size: var(--text-xs);
  color: var(--state-warning);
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