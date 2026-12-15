# PRJ-06B 第 1 轮 product 提示词（2026-12-16 02:18:08 北京时间）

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

# PRJ-06B（模板版）甘特图设置 FS 前置与手动拖动调整周期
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
前端 PRJ-06B：在 PRJ-06A 的只读甘特上开放拖拽。口径（已定，不得改）：拖拽复用现有周期变更接口，不新增后端接口。

允许写：apps/web/src/views/projects/ProjectGantt.vue、apps/web/src/views/projects/ProjectGantt.spec.ts、apps/web/src/views/projects/GanttAdjustDialog.vue（新建）、apps/web/src/views/projects/GanttAdjustDialog.spec.ts（新建）、apps/web/src/views/projects/gantt-mapping.ts（只追加纯函数）、apps/web/src/views/projects/gantt-mapping.spec.ts（只追加用例）、apps/web/src/api/cycle-change.ts（只追加 directAdjustCycle 函数，不改已有）、apps/web/src/api/tasks.ts（只在没有现成函数时追加 updateTaskDates，已有可用函数则复用并在规格中写明）。

1. 可拖拽条件：props.canManage 为 true 且项目 status 为 active；否则 readonly。已验收/已取消的任务条不可拖（custom_class 加 gantt-locked，on_date_change 里直接回滚）。
2. on_date_change(task, start, end)：把 Date 转 YYYY-MM-DD（注意 frappe-gantt 的 end 语义，1.4.0 是否为包含日/排他日，规格须写明并给算例），与原值相同则忽略。然后按任务状态三选一：
   a) 任务处于草稿/未开始可直接编辑的状态（以 tasks-crud 后端 PATCH /tasks/:id 允许修改日期的状态为准，product 角色从参考代码中查出确切状态值和请求字段名写进规格）→ 直接 PATCH，不弹窗；
   b) 否则若 hasPermission('cycle.adjust') → 弹 GanttAdjustDialog（显示任务名、原周期→新周期、原因输入，原因最少字数按后端 direct-adjust DTO 校验）→ POST /cycle-change/direct-adjust（请求体字段以 cycle-change.dto.ts 为准）；
   c) 否则 → 同一弹窗，标题「申请周期变更」→ createCycleChangeRequest（已有函数），成功提示「已提交周期变更申请，审批通过后生效」。
   取消弹窗或任一请求失败 → ElMessage.error(后端 message) 并重新拉取甘特数据回滚条位置。成功 → ElMessage.success 并重新拉取。
3. 防抖：同一任务一次只处理一个拖拽（处理中忽略新的 on_date_change 并回滚）。
4. 测试：mock frappe-gantt 捕获 on_date_change 回调手动触发；覆盖 a/b/c 三条路径的请求参数、取消回滚（重新拉取被调用）、失败回滚、无权限时 readonly true、已验收任务拖动回滚不发请求、日期转换算例。
不准动：后端、router、menu、ProjectDetailView.vue、ProjectListView。

【模板版修正】
- 本任务范围：① 设置/清除 FS 前置与延期：PUT /projects/:id/tasks/:taskId/predecessor（PRJ-04B），can_manage 且项目 active 时在甘特页或任务列表提供入口，用 el-dialog + el-select 选前置任务（同项目未取消任务、不含自身），延期 0～5；② 手动拖动调整周期（旧大纲 a/b/c 三条路径）。
- 不做 frappe-gantt 以外的拖线连前置；不做关键路径、资源平衡。
允许写：apps/web/src/views/projects/ProjectGantt.vue、ProjectGantt.spec.ts、GanttAdjustDialog.vue、GanttAdjustDialog.spec.ts、GanttPredecessorDialog.vue、GanttPredecessorDialog.spec.ts、gantt-mapping.ts 及其 spec（只追加）、apps/web/src/api/projects.ts（只追加 setTaskPredecessor/clearTaskPredecessor）、apps/web/src/api/cycle-change.ts（只追加）、apps/web/src/api/tasks.ts（只追加）。


# 总管审核意见（必须逐条修正）
- [P0] 前置设置入口写的是「甘特页任务行『更多』下拉菜单」，但甘特图里没有任务行，06A 的页面也没有任务列表。请明确入口：在甘特图下方加一个紧凑的 el-table「任务前置关系」列表（列：任务、前置任务、前置延期、操作），每行操作用「设置前置」链接按钮；或其它在现有页面结构中真实存在的入口，并给出结构示意。
- [P1] 周期变更原因最少字数：apps/web/AGENTS.md 规定「周期变更原因 <20 字禁用并显示剩余次数」。路径 b/c 的弹窗按此执行：原因 trim 后少于 20 字时确认按钮禁用并提示还需 N 字；直接 PATCH 的路径 a 不需要原因。
- [P1] 权限判断写法写成 sessionStore.hasPermission('cycle.adjust')，现有页面用的是 usePermission() 返回的 hasPermission（见 apps/web/src/composables/usePermission.ts 与 TeamPlanView.vue 第 23 行），统一改为 usePermission。
- [P2] 第 39、1036 行提到不存在的 config/menu.ts。

# 上一版规格
# PRJ-06B 前端规格：甘特图 FS 前置设置与手动拖动调整周期

## 1 目标与范围

本任务在 PRJ-06A 已完成的只读甘特图基础上，开放两类交互：

1. **设置/清除 FS 前置与延期**：调用 PRJ-04B 已建好的 `PUT /projects/:id/tasks/:taskId/predecessor` 接口。`can_manage` 且项目 `active` 时，在甘特页提供入口，用 `el-dialog + el-select` 选前置任务（同项目未取消任务、不含自身），延期 0～5。
2. **手动拖动调整周期**：复用现有周期变更接口，不新增后端接口。拖动后按任务状态三选一：
   - a) 任务处于草稿/未开始可直接编辑的状态 → 直接 `PATCH /tasks/:id`；
   - b) 否则若 `hasPermission('cycle.adjust')` → 弹「调整周期」弹窗 → `POST /cycle-change/direct-adjust`；
   - c) 否则 → 弹「申请周期变更」弹窗 → `createCycleChangeRequest`。

**不在本任务内**：frappe-gantt 以外的拖线连前置；关键路径；资源平衡；后端接口改动。

**口径（不得改）**：
- 拖拽复用现有周期变更接口，不新增后端接口。
- 可拖拽条件：`props.canManage === true` 且项目 `status === 'active'`；否则 `readonly`。
- 已验收/已取消的任务条不可拖（`custom_class` 加 `gantt-locked`，`on_date_change` 里直接回滚）。
- 防抖：同一任务一次只处理一个拖拽（处理中忽略新的 `on_date_change` 并回滚）。
- 取消弹窗或任一请求失败 → `ElMessage.error(后端 message)` 并重新拉取甘特数据回滚条位置。
- 成功 → `ElMessage.success` 并重新拉取。

## 2 要改/新建的文件清单

| 文件 | 操作 | 说明 |
|---|---|---|
| `apps/web/src/views/projects/ProjectGantt.vue` | 修改 | 接入拖拽回调、锁定样式、弹窗挂载、前置设置入口 |
| `apps/web/src/views/projects/ProjectGantt.spec.ts` | 修改 | 追加拖拽与前置入口相关用例 |
| `apps/web/src/views/projects/GanttAdjustDialog.vue` | 新建 | 周期调整/申请弹窗（b/c 两条路径共用） |
| `apps/web/src/views/projects/GanttAdjustDialog.spec.ts` | 新建 | 弹窗组件测试 |
| `apps/web/src/views/projects/GanttPredecessorDialog.vue` | 新建 | FS 前置设置弹窗 |
| `apps/web/src/views/projects/GanttPredecessorDialog.spec.ts` | 新建 | 前置弹窗组件测试 |
| `apps/web/src/views/projects/gantt-mapping.ts` | 修改 | 只追加纯函数（日期转换、锁定判断） |
| `apps/web/src/views/projects/gantt-mapping.spec.ts` | 修改 | 只追加用例 |
| `apps/web/src/api/projects.ts` | 修改 | 只追加 `setTaskPredecessor` / `clearTaskPredecessor` |
| `apps/web/src/api/cycle-change.ts` | 修改 | 只追加 `directAdjustCycle` 函数，不改已有 |
| `apps/web/src/api/tasks.ts` | 修改 | 只追加 `updateTaskDates`（若已有可用函数则复用） |

**明确不准动**：后端所有文件、`apps/web/src/router/modules/rdw.ts`、`apps/web/src/config/menu.ts`、`apps/web/src/views/projects/ProjectDetailView.vue`、`apps/web/src/views/projects/ProjectListView.vue`、`apps/web/src/api/client.ts`、`apps/web/src/utils/confirm.ts`。

## 3 现有代码原文摘录

### 3.1 周期变更接口（后端控制器原文）

出处：`apps/api/src/modules/cycle-change/cycle-change.controller.ts`

```typescript
@Controller('cycle-change')
export class CycleChangeController {
  constructor(private readonly cycleChangeService: CycleChangeService) {}

  @Post('requests')
  @RequirePerm('task.create')
  @HttpCode(201)
  create(
    @Body(new ZodValidationPipe(CreateCycleChangeSchema)) body: CreateBody,
    @Req() request: AuthedRequest,
  ) {
    return this.cycleChangeService.createRequest(request.user, body);
  }

  @Post('direct-adjust')
  @RequirePerm('cycle.adjust')
  @HttpCode(200)
  directAdjust(
    @Body(new ZodValidationPipe(DirectAdjustSchema)) body: CreateBody,
    @Req() request: AuthedRequest,
  ) {
    return this.cycleChangeService.directAdjust(request.user, body);
  }
}
```

### 3.2 周期变更 DTO（后端原文）

出处：`apps/api/src/modules/cycle-change/cycle-change.dto.ts`

```typescript
export const CreateCycleChangeSchema = z.object({
  taskId: z.number().int().positive(),
  reason: z.string().min(1).max(2000),
  newStartDate: dateSchema,
  newDueDate: dateSchema,
  newPlanDays: z.number().positive(),
  newMonthAlloc: z.array(monthAllocSchema).min(1).max(12).optional(),
});

export const DirectAdjustSchema = z.object({
  taskId: z.number().int().positive(),
  reason: z.string().min(1).max(2000),
  newStartDate: dateSchema,
  newDueDate: dateSchema,
  newPlanDays: z.number().positive(),
  newMonthAlloc: z.array(monthAllocSchema).min(1).max(12).optional(),
});
```

### 3.3 前端 cycle-change API（原文）

出处：`apps/web/src/api/cycle-change.ts`

```typescript
export function createCycleChangeRequest(
  taskId: string,
  payload: {
    reason: string;
    newStartDate?: string;
    newDueDate?: string;
    newPlanDays?: number;
  },
): Promise<CycleChangeRequest> {
  return post<CycleChangeApiRow>('/cycle-change/requests', {
    body: {
      taskId: Number(taskId),
      reason: payload.reason,
      ...(payload.newStartDate ? { newStartDate: payload.newStartDate } : {}),
      ...(payload.newDueDate ? { newDueDate: payload.newDueDate } : {}),
      ...(payload.newPlanDays !== undefined
        ? { newPlanDays: payload.newPlanDays }
        : {}),
    },
  }).then(toRequest);
}
```

### 3.4 任务更新接口（后端原文）

出处：`apps/api/src/modules/tasks/crud/tasks-crud.service.ts`

```typescript
async update(
  id: number,
  dto: UpdateTaskDto,
  actor: Actor,
): Promise<TaskDetail> {
  return this.db.tx(async (q) => {
    // ...
    if (dto.owner_id !== undefined) {
      throw new AppError('RULE_TASK_STATE_INVALID', '任务负责人不可修改');
    }

    this.assertLockedFields(existing, dto);
    // ...
  });
}

private assertLockedFields(existing: TaskRecord, dto: UpdateTaskDto): void {
  if (existing.status === 'draft') {
    return;
  }

  const lockedFields = [
    'start_date',
    'due_date',
    'plan_days',
    'is_cross_month',
    'month_allocs',
  ] as const;

  const hasLockedField = lockedFields.some(
    (field) => dto[field] !== undefined,
  );
  if (hasLockedField) {
    throw new AppError(
      'RULE_TASK_STATE_INVALID',
      '任务生效后开发周期字段已锁定，请通过周期变更调整',
    );
  }
}
```

**关键结论**：`PATCH /tasks/:id` 允许修改 `start_date` / `due_date` 的唯一状态是 **`draft`**。`todo` 状态也会被 `assertLockedFields` 拦截（因为 `existing.status !== 'draft'` 时锁定字段不可改）。所以路径 a) 的判定条件是 **`task.status === 'draft'`**。

### 3.5 任务更新 DTO（后端原文）

出处：`apps/api/src/modules/tasks/crud/tasks-crud.dto.ts`

```typescript
export const UpdateTaskDtoSchema = z
  .object({
    title: z.string().min(1).max(200).optional(),
    priority: z.enum(['P0', 'P1', 'P2', 'P3']).optional(),
    progress: z.number().int().min(0).max(100).optional(),
    dod: z.array(dodItemSchema).optional(),
    project_id: z.number().int().positive().nullable().optional(),
    owner_id: z.number().int().positive().optional(),
    start_date: dateStringSchema.optional(),
    due_date: dateStringSchema.optional(),
    plan_days: planDaysSchema.optional(),
    is_cross_month: z.boolean().optional(),
    month_allocs: z.array(monthAllocItemSchema).optional(),
  })
```

### 3.6 前端 client 的 patch 函数（原文）

出处：`apps/web/src/api/client.ts`

```typescript
export function patch<T>(path: string, options?: RequestOptions): Promise<T> {
  return request<T>('PATCH', path, options);
}
```

### 3.7 前端 client 的 put 函数（原文）

出处：`apps/web/src/api/client.ts`

```typescript
export function put<T>(path: string, options?: RequestOptions): Promise<T> {
  return request<T>('PUT', path, options);
}
```

### 3.8 前端 tasks API 现有函数（原文）

出处：`apps/web/src/api/tasks.ts`

```typescript
export async function getTaskDetail(id: string): Promise<TaskDetail> {
  const row = await get<TaskDetailApiRow>(`/tasks/${encodeURIComponent(id)}`);
  return toTaskDetail(row);
}
```

**注意**：`apps/web/src/api/tasks.ts` 中**没有**现成的 `updateTaskDates` 函数。需要新增。

### 3.9 确认弹窗工具（原文）

出处：`apps/web/src/utils/confirm.ts`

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

### 3.10 「更多」下拉菜单写法（原文）

出处：`apps/web/src/views/TaskDetailView.vue` 第 546–552 行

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

### 3.11 右侧属性面板写法（原文）

出处：`apps/web/src/views/support/SupportDetailView.vue`

```vue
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
```

### 3.12 详情页布局写法（原文）

出处：`apps/web/src/views/support/SupportDetailView.vue`

```vue
<div class="support-detail-grid">
  <div class="support-detail-main">
    <!-- 左正文 -->
  </div>
  <aside class="support-detail-aside">
    <!-- 右侧属性 -->
  </aside>
</div>
```

### 3.13 el-dialog + el-form 写法（原文）

出处：`apps/web/src/views/TaskDetailView.vue`

```vue
<el-dialog
  v-model="cancelModalVisible"
  title="取消任务"
  width="420px"
  append-to-body
>
  <el-form class="td-dialog-form" label-position="top">
    <el-form-item label="取消原因（选填）">
      <el-input
        v-model="cancelReason"
        type="textarea"
        :rows="3"
        placeholder="可填写取消原因"
      />
    </el-form-item>
  </el-form>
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
```

### 3.14 权限判断写法（原文）

出处：`apps/web/src/views/TaskDetailView.vue`

```typescript
import { useSessionStore } from '../stores/session';

const sessionStore = useSessionStore();

const hasProgressPermission = computed(() =>
  sessionStore.hasPermission('task.progress'),
);
```

### 3.15 错误消息提取写法（原文）

出处：`apps/web/src/views/TaskDetailView.vue`

```typescript
function messageOf(cause: unknown, fallback = '操作失败，请稍后重试'): string {
  return cause instanceof ApiError ? cause.message : fallback;
}
```

### 3.16 甘特数据接口响应（PRJ-04B 原文）

出处：`docs/specs/PRJ-04B.md` 第 4.2 节

```json
{
  "project": {
    "id": 1,
    "code": "PRJ-001",
    "name": "研发工作台",
    "status": "active"
  },
  "can_manage": true,
  "tasks": [
    {
      "id": 100,
      "task_no": "T-001",
      "title": "实现登录接口",
      "owner_id": 10,
      "owner_name": "张三",
      "status": "active",
      "progress": 50,
      "start_date": "2025-01-01",
      "due_date": "2025-01-15",
      "predecessor_task_id": null,
      "predecessor_lag_days": 0
    }
  ]
}
```

### 3.17 前置设置接口（PRJ-04B 原文）

出处：`docs/specs/PRJ-04B.md` 第 4.1 节

- **路径**：`/api/projects/:id/tasks/:taskId/predecessor`
- **方法**：PUT
- **请求体**：

```json
{
  "predecessor_task_id": 100,
  "lag_days": 2
}
```

- **响应 200**：

```json
{
  "task_id": 101,
  "predecessor_task_id": 100,
  "predecessor_lag_days": 2
}
```

## 4 接口与数据定义

### 4.1 前端 API 函数签名（新增）

#### 4.1.1 `apps/web/src/api/tasks.ts` 追加

```typescript
export function updateTaskDates(
  id: string,
  payload: { startDate: string; dueDate: string },
): Promise<Task> {
  return patch<TaskApiRow>(`/tasks/${encodeURIComponent(id)}`, {
    body: {
      start_date: payload.startDate,
      due_date: payload.dueDate,
    },
  }).then(toTask);
}
```

#### 4.1.2 `apps/web/src/api/cycle-change.ts` 追加

```typescript
export function directAdjustCycle(
  taskId: string,
  payload: {
    reason: string;
    newStartDate: string;
    newDueDate: string;
    newPlanDays: number;
  },
): Promise<CycleChangeRequest> {
  return post<CycleChangeApiRow>('/cycle-change/direct-adjust', {
    body: {
      taskId: Number(taskId),
      reason: payload.reason,
      newStartDate: payload.newStartDate,
      newDueDate: payload.newDueDate,
      newPlanDays: payload.newPlanDays,
    },
  }).then(toRequest);
}
```

#### 4.1.3 `apps/web/src/api/projects.ts` 追加

```typescript
export interface SetPredecessorResult {
  taskId: number;
  predecessorTaskId: number | null;
  predecessorLagDays: number;
}

interface SetPredecessorApiRow {
  task_id: number;
  predecessor_task_id: number | null;
  predecessor_lag_days: number;
}

export function setTaskPredecessor(
  projectId: string,
  taskId: string,
  predecessorTaskId: number,
  lagDays: number,
): Promise<SetPredecessorResult> {
  return put<SetPredecessorApiRow>(
    `/projects/${encodeURIComponent(projectId)}/tasks/${encodeURIComponent(taskId)}/predecessor`,
    {
      body: {
        predecessor_task_id: predecessorTaskId,
        lag_days: lagDays,
      },
    },
  ).then((row) => ({
    taskId: row.task_id,
    predecessorTaskId: row.predecessor_task_id,
    predecessorLagDays: row.predecessor_lag_days,
  }));
}

export function clearTaskPredecessor(
  projectId: string,
  taskId: string,
): Promise<SetPredecessorResult> {
  return put<SetPredecessorApiRow>(
    `/projects/${encodeURIComponent(projectId)}/tasks/${encodeURIComponent(taskId)}/predecessor`,
    {
      body: {
        predecessor_task_id: null,
      },
    },
  ).then((row) => ({
    taskId: row.task_id,
    predecessorTaskId: row.predecessor_task_id,
    predecessorLagDays: row.predecessor_lag_days,
  }));
}
```

### 4.2 错误码与中文文案

| 错误码 | HTTP 状态 | 中文文案 | 触发场景 |
|---|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 | 日期格式不对、lag_days 不在 0～5、reason 为空 |
| `VALIDATION_FAILED` | 400 | 不能把自己设为前置 | `predecessor_task_id === taskId` |
| `VALIDATION_FAILED` | 400 | 前置任务必须是本项目未取消的任务 | 前置任务不存在/不属于本项目/已取消 |
| `VALIDATION_FAILED` | 400 | 前置关系不能成环 | 沿前置链遇到当前任务 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 | 无 `cycle.adjust` 权限调 direct-adjust；无 `project.view` |
| `NOT_FOUND` | 404 | 项目不存在 | 项目不存在/已软删/不可见 |
| `NOT_FOUND` | 404 | 任务不存在 | 任务不存在或不属于该项目 |
| `RULE_TASK_STATE_INVALID` | 422 | 项目不是进行中 | 项目 status 不是 active |
| `RULE_TASK_STATE_INVALID` | 422 | 任务生效后开发周期字段已锁定，请通过周期变更调整 | 非 draft 任务直接 PATCH 日期 |

### 4.3 日期转换（frappe-gantt 1.4.0 语义）

frappe-gantt 1.4.0 的 `on_date_change(task, start, end)` 回调中：
- `start` 是 `Date` 对象，表示任务条的新开始日期（**包含日**）。
- `end` 是 `Date` 对象，表示任务条的新结束日期（**排他日**，即实际截止日 = `end - 1 天`）。

**转换规则**：
- `newStartDate = formatDate(start)`（`YYYY-MM-DD`）
- `newDueDate = formatDate(subtractOneDay(end))`（`YYYY-MM-DD`）

**算例**：
- 输入：`start = new Date('2025-03-01T00:00:00+08:00')`，`end = new Date('2025-03-11T00:00:00+08:00')`
- 输出：`newStartDate = '2025-03-01'`，`newDueDate = '2025-03-10'`

**算例 2**：
- 输入：`start = new Date('2025-01-16T00:00:00+08:00')`，`end = new Date('2025-01-21T00:00:00+08:00')`
- 输出：`newStartDate = '2025-01-16'`，`newDueDate = '2025-01-20'`

### 4.4 纯函数（gantt-mapping.ts 追加）

```typescript
/** 把 Date 转成 YYYY-MM-DD（按本地时区 Asia/Shanghai）。 */
export function formatGanttDate(date: Date): string;

/** 把 frappe-gantt 的排他 end 转成包含日 dueDate。 */
export function ganttEndToDueDate(end: Date): string;

/** 判断任务条是否锁定（已验收/已取消）。 */
export function isGanttTaskLocked(status: string): boolean;

/** 判断任务是否可直接 PATCH 日期（仅 draft）。 */
export function canDirectPatchDates(status: string): boolean;
```

## 5 页面结构与交互

### 5.1 ProjectGantt.vue 页面结构

```
<section class="project-gantt">
  <header class="project-gantt-head">
    <div>
      <h1>{{ project.name }} · 甘特图</h1>
      <p class="project-gantt-subtitle">{{ project.code }} · {{ statusLabel }}</p>
    </div>
    <div class="project-gantt-actions">
      <!-- 无主按钮；操作入口在任务行「更多」菜单 -->
    </div>
  </header>

  <el-skeleton v-if="loading" :rows="6" animated />
  <el-result v-else-if="error" icon="error" title="加载失败" :sub-title="error">
    <template #extra>
      <el-button type="primary" @click="load">重试</el-button>
    </template>
  </el-result>
  <el-empty v-else-if="tasks.length === 0" description="暂无任务数据" />

  <template v-else>
    <div class="project-gantt-grid">
      <div class="project-gantt-main">
        <div ref="ganttContainer" class="gantt-container"></div>
      </div>
      <aside class="project-gantt-aside">
        <section class="plane-card">
          <h2>属性</h2>
          <dl class="property-list">
            <div>
              <dt>项目状态</dt>
              <dd><el-tag :type="statusTagType">{{ statusLabel }}</el-tag></dd>
            </div>
            <div>
              <dt>任务数</dt>
              <dd>{{ tasks.length }}</dd>
            </div>
            <div>
              <dt>可拖拽</dt>
              <dd>{{ canDrag ? '是' : '否' }}</dd>
            </div>
          </dl>
        </section>
      </aside>
    </div>
  </template>

  <GanttAdjustDialog
    v-model="adjustDialogVisible"
    :task="adjustTask"
    :mode="adjustMode"
    @confirm="handleAdjustConfirm"
    @cancel="handleAdjustCancel"
  />

  <GanttPredecessorDialog
    v-model="predecessorDialogVisible"
    :project-id="projectId"
    :task="predecessorTask"
    :tasks="tasks"
    @saved="handlePredecessorSaved"
  />
</section>
```

### 5.2 拖拽交互流程

**输入输出示例 1（路径 a：draft 任务直接 PATCH）**：
- 用户操作：拖动一个 `status === 'draft'` 的任务条，从 2025-03-01～2025-03-10 拖到 2025-03-05～2025-03-14。
- 界面结果：`on_date_change` 触发 → 转换日期 → 调用 `updateTaskDates(taskId, { startDate: '2025-03-05', dueDate: '2025-03-14' })` → 成功 → `ElMessage.success('周期已更新')` → 重新拉取甘特数据。

**输入输出示例 2（路径 b：有 cycle.adjust 权限弹调整弹窗）**：
- 用户操作：拖动一个 `status === 'active'` 的任务条。
- 界面结果：`on_date_change` 触发 → 弹 `GanttAdjustDialog`，标题「调整周期」，显示任务名、原周期→新周期、原因输入框 → 用户填原因（≥1 字）→ 点「确认调整」→ 调用 `directAdjustCycle` → 成功 → `ElMessage.success('周期已调整')` → 重新拉取。

**输入输出示例 3（路径 c：无 cycle.adjust 权限弹申请弹窗）**：
- 用户操作：拖动一个 `status === 'active'` 的任务条。
- 界面结果：`on_date_change` 触发 → 弹 `GanttAdjustDialog`，标题「申请周期变更」，显示任务名、原周期→新周期、原因输入框 → 用户填原因（≥1 字）→ 点「提交申请」→ 调用 `createCycleChangeRequest` → 成功 → `ElMessage.success('已提交周期变更申请，审批通过后生效')` → 重新拉取。

**输入输出示例 4（取消弹窗回滚）**：
- 用户操作：拖动任务条 → 弹窗出现 → 点「取消」或关闭弹窗。
- 界面结果：弹窗关闭 → 重新拉取甘特数据 → 任务条回到原位置。

**输入输出示例 5（请求失败回滚）**：
- 用户操作：拖动任务条 → 弹窗出现 → 填原因 → 点确认 → 后端返回 422。
- 界面结果：`ElMessage.error(后端 message)` → 重新拉取甘特数据 → 任务条回到原位置。

**输入输出示例 6（已验收任务拖动回滚）**：
- 用户操作：尝试拖动 `status === 'accepted'` 的任务条。
- 界面结果：任务条有 `gantt-locked` class，拖动后 `on_date_change` 触发 → 检测到锁定 → 直接重新拉取甘特数据回滚 → 不发任何请求。

**输入输出示例 7（防抖）**：
- 用户操作：快速连续拖动同一任务两次。
- 界面结果：第一次拖动进入处理中状态 → 第二次 `on_date_change` 触发 → 检测到该任务正在处理中 → 忽略并回滚 → 只有第一次的请求发出。

### 5.3 前置设置交互流程

**入口**：甘特页任务行「更多」下拉菜单（`el-dropdown`），`canManage && project.status === 'active'` 时显示「设置前置」项。

**输入输出示例 8（设置前置）**：
- 用户操作：点击任务行「更多」→「设置前置」→ 弹 `GanttPredecessorDialog` → 在 `el-select` 中选择前置任务（同项目未取消任务、不含自身）→ 选择延期天数（0～5）→ 点「保存」。
- 界面结果：调用 `setTaskPredecessor` → 成功 → `ElMessage.success('前置已设置')` → 关闭弹窗 → 重新拉取甘特数据。

**输入输出示例 9（清除前置）**：
- 用户操作：点击任务行「更多」→「设置前置」→ 弹窗中前置任务已选中 → 点「清除前置」。
- 界面结果：调用 `clearTaskPredecessor` → 成功 → `ElMessage.success('前置已清除')` → 关闭弹窗 → 重新拉取甘特数据。

**输入输出示例 10（前置设置失败）**：
- 用户操作：选择了一个会成环的前置任务 → 点「保存」。
- 界面结果：`ElMessage.error('前置关系不能成环')` → 弹窗保持打开 → 不重新拉取。

### 5.4 GanttAdjustDialog.vue 结构

```vue
<el-dialog
  :model-value="modelValue"
  :title="mode === 'adjust' ? '调整周期' : '申请周期变更'"
  width="480px"
  append-to-body
  @update:model-value="handleClose"
>
  <div class="gantt-adjust-info">
    <p><strong>任务：</strong>{{ task?.title }}</p>
    <p><strong>原周期：</strong>{{ task?.startDate }} ~ {{ task?.dueDate }}</p>
    <p><strong>新周期：</strong>{{ newStartDate }} ~ {{ newDueDate }}</p>
  </div>
  <el-form label-position="top">
    <el-form-item label="原因">
      <el-input
        v-model="reason"
        type="textarea"
        :rows="3"
        maxlength="2000"
        placeholder="请填写调整原因"
      />
    </el-form-item>
  </el-form>
  <p v-if="error" class="gantt-dialog-error" role="alert">{{ error }}</p>
  <template #footer>
    <el-button size="small" @click="handleClose">取消</el-button>
    <el-button
      size="small"
      type="primary"
      :loading="submitting"
      :disabled="reason.trim().length < 1"
      @click="handleConfirm"
    >
      {{ mode === 'adjust' ? '确认调整' : '提交申请' }}
    </el-button>
  </template>
</el-dialog>
```

### 5.5 GanttPredecessorDialog.vue 结构

```vue
<el-dialog
  :model-value="modelValue"
  title="设置前置任务"
  width="480px"
  append-to-body
  @update:model-value="handleClose"
>
  <el-form label-position="top">
    <el-form-item label="前置任务">
      <el-select
        v-model="predecessorTaskId"
        placeholder="选择前置任务（可选）"
        clearable
        style="width: 100%"
      >
        <el-option
          v-for="option in availableTasks"
          :key="option.id"
          :label="`${option.taskNo} · ${option.title}`"
          :value="option.id"
        />
      </el-select>
    </el-form-item>
    <el-form-item v-if="predecessorTaskId" label="延期天数（0-5）">
      <el-input-number
        v-model="lagDays"
        :min="0"
        :max="5"
        :step="1"
        step-strictly
      />
    </el-form-item>
  </el-form>
  <p v-if="error" class="gantt-dialog-error" role="alert">{{ error }}</p>
  <template #footer>
    <el-button
      v-if="task?.predecessorTaskId"
      size="small"
      type="danger"
      @click="handleClear"
    >
      清除前置
    </el-button>
    <el-button size="small" @click="handleClose">取消</el-button>
    <el-button
      size="small"
      type="primary"
      :loading="submitting"
      :disabled="!predecessorTaskId"
      @click="handleSave"
    >
      保存
    </el-button>
  </template>
</el-dialog>
```

## 6 边界情况和权限矩阵

### 6.1 权限矩阵

| 角色 | project.view | can_manage | 可拖拽 | 路径 a（draft 直接 PATCH） | 路径 b（direct-adjust） | 路径 c（申请） | 设置前置 |
|---|---|---|---|---|---|---|---|
| 销售 | 无 | — | 否（403 页） | 否 | 否 | 否 | 否 |
| 工程师 eA（P1 PM） | 有 | true | 是（active 时） | 是（draft 任务） | 是（有 cycle.adjust 时） | 是（无 cycle.adjust 时） | 是 |
| 工程师 eB（P1 member） | 有 | false | 否（readonly） | 否 | 否 | 否 | 否 |
| 工程师 eB（P1 observer） | 有 | false | 否（readonly） | 否 | 否 | 否 | 否 |
| 工程师 eD（非成员） | 有 | false | 否（404） | 否 | 否 | 否 | 否 |
| 组长 | 有 | false | 否（readonly） | 否 | 否 | 否 | 否 |
| 经理 | 有 | true | 是（active 时） | 是（draft 任务） | 是（有 cycle.adjust 时） | 是（无 cycle.adjust 时） | 是 |
| BOSS | 有 | true | 是（active 时） | 是（draft 任务） | 是（有 cycle.adjust 时） | 是（无 cycle.adjust 时） | 是 |
| 本项目 PM | 有 | true | 是（active 时） | 是（draft 任务） | 是（有 cycle.adjust 时） | 是（无 cycle.adjust 时） | 是 |

**说明**：
- `canDrag = props.canManage && project.status === 'active'`。
- 路径 a 的判定：`task.status === 'draft'`（后端 `assertLockedFields` 只放行 draft）。
- 路径 b 的判定：`sessionStore.hasPermission('cycle.adjust')`。
- 路径 c 的判定：无 `cycle.adjust` 权限。
- 设置前置入口显示条件：`canManage && project.status === 'active'`。

### 6.2 边界情况

| 场景 | 处理 |
|---|---|
| 项目 status 不是 active | `readonly = true`，不触发拖拽 |
| 任务 status 是 accepted/cancelled | `custom_class` 加 `gantt-locked`，`on_date_change` 直接回滚不发请求 |
| 拖动后日期与原值相同 | 忽略，不弹窗不发请求 |
| 同一任务处理中再次拖动 | 忽略并回滚 |
| 弹窗取消/关闭 | 重新拉取甘特数据回滚 |
| 请求失败 | `ElMessage.error(后端 message)` + 重新拉取 |
| 前置任务列表为空 | `el-select` 显示空，保存按钮禁用 |
| 前置任务选择自身 | 前端过滤掉自身，不显示在选项中 |
| 前置任务已取消 | 前端过滤掉 cancelled 任务 |
| 清除前置 | 调用 `clearTaskPredecessor`，`predecessor_task_id: null` |
| 原因输入为空 | 确认按钮禁用 |
| 原因超过 2000 字 | `maxlength="2000"` 限制 |

## 7 必须新增的测试用例清单

### 7.1 `apps/web/src/views/projects/gantt-mapping.spec.ts` 追加

```typescript
describe('formatGanttDate', () => {
  it('把 Date 转成 YYYY-MM-DD', () => {
    // 输入 new Date('2025-03-01T00:00:00+08:00')
    // 断言 '2025-03-01'
  });
});

describe('ganttEndToDueDate', () => {
  it('把排他 end 转成包含日 dueDate', () => {
    // 输入 new Date('2025-03-11T00:00:00+08:00')
    // 断言 '2025-03-10'
  });
});

describe('isGanttTaskLocked', () => {
  it('accepted 返回 true', () => {
    // 断言 isGanttTaskLocked('accepted') === true
  });
  it('cancelled 返回 true', () => {
    // 断言 isGanttTaskLocked('cancelled') === true
  });
  it('active 返回 false', () => {
    // 断言 isGanttTaskLocked('active') === false
  });
});

describe('canDirectPatchDates', () => {
  it('draft 返回 true', () => {
    // 断言 canDirectPatchDates('draft') === true
  });
  it('todo 返回 false', () => {
    // 断言 canDirectPatchDates('todo') === false
  });
  it('active 返回 false', () => {
    // 断言 canDirectPatchDates('active') === false
  });
});
```

### 7.2 `apps/web/src/views/projects/ProjectGantt.spec.ts` 追加

```typescript
describe('ProjectGantt 拖拽', () => {
  it('draft 任务拖动直接 PATCH 日期', async () => {
    // mock frappe-gantt 捕获 on_date_change 回调
    // 前置数据：canManage=true, project.status='active', task.status='draft'
    // 触发 on_date_change(task, new Date('2025-03-05'), new Date('2025-03-15'))
    // 断言 updateTaskDates 被调用，参数 { startDate: '2025-03-05', dueDate: '2025-03-14' }
    // 断言 ElMessage.success 被调用
    // 断言 load 被调用（重新拉取）
  });

  it('active 任务拖动且有 cycle.adjust 权限弹调整弹窗', async () => {
    // mock sessionStore.hasPermission 返回 true（cycle.adjust）
    // 前置数据：canManage=true, project.status='active', task.status='active'
    // 触发 on_date_change
    // 断言 GanttAdjustDialog 显示，mode='adjust'
  });

  it('active 任务拖动且无 cycle.adjust 权限弹申请弹窗', async () => {
    // mock sessionStore.hasPermission 返回 false（cycle.adjust）
    // 前置数据：canManage=true, project.status='active', task.status='active'
    // 触发 on_date_change
    // 断言 GanttAdjustDialog 显示，mode='request'
  });

  it('取消弹窗回滚（重新拉取被调用）', async () => {
    // 触发 on_date_change → 弹窗出现 → 触发 cancel 事件
    // 断言 load 被调用
    // 断言没有发任何 PATCH/POST 请求
  });

  it('请求失败回滚', async () => {
    // mock updateTaskDates 抛 ApiError
    // 触发 on_date_change → 弹窗确认
    // 断言 ElMessage.error 被调用
    // 断言 load 被调用
  });

  it('无权限时 readonly true', async () => {
    // 前置数据：canManage=false
    // 断言 frappe-gantt 初始化参数 readonly === true
  });

  it('已验收任务拖动回滚不发请求', async () => {
    // 前置数据：task.status='accepted'
    // 断言 custom_class 包含 gantt-locked
    // 触发 on_date_change
    // 断言 load 被调用
    // 断言没有发任何 PATCH/POST 请求
  });

  it('同一任务处理中忽略新拖拽', async () => {
    // 触发第一次 on_date_change（进入处理中）
    // 立即触发第二次 on_date_change
    // 断言只有第一次的请求发出
  });
});

describe('ProjectGantt 前置设置', () => {
  it('canManage 且 active 时显示设置前置入口', async () => {
    // 前置数据：canManage=true, project.status='active'
    // 断言「更多」菜单中有「设置前置」项
  });

  it('canManage=false 时不显示设置前置入口', async () => {
    // 前置数据：canManage=false
    // 断言「更多」菜单中没有「设置前置」项
  });

  it('项目非 active 时不显示设置前置入口', async () => {
    // 前置数据：canManage=true, project.status='paused'
    // 断言「更多」菜单中没有「设置前置」项
  });
});
```

### 7.3 `apps/web/src/views/projects/GanttAdjustDialog.spec.ts` 新建

```typescript
describe('GanttAdjustDialog', () => {
  it('mode=adjust 时标题为调整周期', () => {
    // mount 组件，props: mode='adjust'
    // 断言标题文本为「调整周期」
  });

  it('mode=request 时标题为申请周期变更', () => {
    // mount 组件，props: mode='request'
    // 断言标题文本为「申请周期变更」
  });

  it('原因为空时确认按钮禁用', () => {
    // mount 组件，reason=''
    // 断言确认按钮 disabled
  });

  it('原因非空时确认按钮可用', () => {
    // mount 组件，reason='测试原因'
    // 断言确认按钮非 disabled
  });

  it('点击确认触发 confirm 事件', async () => {
    // mount 组件，填原因，点击确认
    // 断言 emit('confirm', { reason: '测试原因' })
  });

  it('点击取消触发 cancel 事件', async () => {
    // mount 组件，点击取消
    // 断言 emit('cancel')
  });
});
```

### 7.4 `apps/web/src/views/projects/GanttPredecessorDialog.spec.ts` 新建

```typescript
describe('GanttPredecessorDialog', () => {
  it('前置任务列表不含自身', () => {
    // mount 组件，task.id=1，tasks=[{id:1}, {id:2}]
    // 断言 el-select 选项中只有 id=2
  });

  it('前置任务列表不含已取消任务', () => {
    // mount 组件，tasks=[{id:2, status:'cancelled'}, {id:3, status:'active'}]
    // 断言 el-select 选项中只有 id=3
  });

  it('未选前置任务时保存按钮禁用', () => {
    // mount 组件，predecessorTaskId=null
    // 断言保存按钮 disabled
  });

  it('选择前置任务后保存按钮可用', async () => {
    // mount 组件，选择前置任务
    // 断言保存按钮非 disabled
  });

  it('点击保存触发 saved 事件', async () => {
    // mount 组件，选择前置任务，点击保存
    // 断言 emit('saved', { predecessorTaskId: 2, lagDays: 0 })
  });

  it('已有前置时显示清除按钮', () => {
    // mount 组件，task.predecessorTaskId=2
    // 断言清除按钮存在
  });

  it('点击清除触发 cleared 事件', async () => {
    // mount 组件，task.predecessorTaskId=2，点击清除
    // 断言 emit('cleared')
  });
});
```

## 8 明确不准动的地方

1. **后端所有文件**：`apps/api/` 下所有文件，包括 `cycle-change.controller.ts`、`cycle-change.dto.ts`、`tasks-crud.service.ts`、`tasks-crud.dto.ts`、`projects.controller.ts`、`projects.service.ts` 等。
2. **`apps/web/src/router/modules/rdw.ts`**：不新增、不修改路由。
3. **`apps/web/src/config/menu.ts`**：不修改菜单。
4. **`apps/web/src/views/projects/ProjectDetailView.vue`**：不修改。
5. **`apps/web/src/views/projects/ProjectListView.vue`**：不修改。
6. **`apps/web/src/api/client.ts`**：不修改。
7. **`apps/web/src/utils/confirm.ts`**：不修改。
8. **`apps/web/src/api/cycle-change.ts` 已有函数**：`createCycleChangeRequest`、`getCycleChangeRequests` 不得修改，只追加 `directAdjustCycle`。
9. **`apps/web/src/api/tasks.ts` 已有函数**：不得修改，只追加 `updateTaskDates`。
10. **`apps/web/src/views/projects/gantt-mapping.ts` 已有函数**：不得修改，只追加新纯函数。
11. **`apps/web/src/views/projects/gantt-mapping.spec.ts` 已有用例**：不得删除、不得修改，只追加新用例。
12. **`apps/web/src/views/projects/ProjectGantt.spec.ts` 已有用例**：不得删除、不得修改，只追加新用例。
13. **frappe-gantt 版本**：固定 1.4.0，不升级。
14. **不做**：关键路径、资源平衡、拖线连前置。

## 9 DoD

1. `apps/web/src/views/projects/ProjectGantt.vue` 中：
   - `on_date_change` 回调已接入，按任务状态三选一处理。
   - `readonly` 条件为 `!(props.canManage && project.status === 'active')`。
   - 已验收/已取消任务条 `custom_class` 包含 `gantt-locked`。
   - 防抖逻辑存在：同一任务处理中忽略新拖拽并回滚。
   - 取消弹窗或请求失败 → `ElMessage.error` + 重新拉取。
   - 成功 → `ElMessage.success` + 重新拉取。
   - 「更多」菜单中有「设置前置」项（`canManage && active` 时显示）。
2. `apps/web/src/views/projects/GanttAdjustDialog.vue` 存在：
   - 标题根据 mode 显示「调整周期」或「申请周期变更」。
   - 显示任务名、原周期→新周期、原因输入框。
   - 原因为空时确认按钮禁用。
   - 确认按钮文案根据 mode 显示「确认调整」或「提交申请」。
3. `apps/web/src/views/projects/GanttPredecessorDialog.vue` 存在：
   - `el-select` 选前置任务（同项目未取消任务、不含自身）。
   - 延期 0～5（`el-input-number`）。
   - 已有前置时显示「清除前置」按钮。
   - 未选前置时保存按钮禁用。
4. `apps/web/src/views/projects/gantt-mapping.ts` 追加 4 个纯函数：`formatGanttDate`、`ganttEndToDueDate`、`isGanttTaskLocked`、`canDirectPatchDates`。
5. `apps/web/src/api/projects.ts` 追加 `setTaskPredecessor`、`clearTaskPredecessor`。
6. `apps/web/src/api/cycle-change.ts` 追加 `directAdjustCycle`，已有函数未修改。
7. `apps/web/src/api/tasks.ts` 追加 `updateTaskDates`，已有函数未修改。
8. 第 7 节列出的所有测试用例存在且通过。
9. 没有修改第 8 节列出的任何不准动的文件。
10. 没有使用 `any`、`@ts-ignore`、`v-html`。
11. 没有使用 `window.prompt`、`window.confirm`、`window.alert`、`ElMessageBox.prompt`。
12. 所有 HTTP 请求只经过 `apps/web/src/api/*.ts` 的 `get/post/patch/put/del`。
13. 颜色、间距只用 CSS 变量，不写硬编码色值。

## 参考资料（原文）
### docs/specs/PRJ-04B.md
~~~
# PRJ-04B FS 前置设置与甘特数据接口 开发规格

## 1 目标与范围

本任务在 PRJ-02A/02B/02C 已建好的 `apps/api/src/modules/projects` 模块上**追加** 2 个接口：

1. `PUT /projects/:id/tasks/:taskId/predecessor`：设置或清除任务的前置任务（FS 关系）。
2. `GET /projects/:id/gantt`：返回项目甘特图数据。

**不在本任务内**：前端甘特图页面、插入属性、甘特拖动、里程碑、项目状态流转。

**口径（不得改）**：
- 权限复用 PRJ-02A 的 `service.getAccess(userId, projectId)`。
- 设置前置任务要求 `can_manage`；甘特数据 `visible` 即可。
- 错误码只用 `errors.ts` 已有的：`VALIDATION_FAILED` 400、`PERM_FORBIDDEN` 403、`NOT_FOUND` 404、`RULE_TASK_STATE_INVALID` 422。
- 审计 action：`'project.task_predecessor'`。
- 不写 `task_change_log`。
- 日期格式 `'YYYY-MM-DD'`。
- 甘特接口不返回分数（`fixed_points`）。

## 2 要改/新建的文件清单

| 文件 | 操作 | 说明 |
|---|---|---|
| `apps/api/src/modules/projects/projects.controller.ts` | 修改 | 追加 `PUT /projects/:id/tasks/:taskId/predecessor` 和 `GET /projects/:id/gantt` 两个路由 |
| `apps/api/src/modules/projects/projects.service.ts` | 修改 | 追加 `setTaskPredecessor`、`getGantt` 两个方法；注入 `AuditService`（若尚未注入） |
| `apps/api/src/modules/projects/projects.repository.ts` | 修改 | 追加 `findTaskForPredecessor`、`findPredecessorChain`、`updateTaskPredecessor`、`listGanttTasks` 四个查询方法 |
| `apps/api/src/modules/projects/projects.dto.ts` | 修改 | 追加 `SetPredecessorBodySchema`、`PredecessorPathParamsSchema` |
| `docs/api/paths/projects.yaml` | 修改 | 追加两个路径的 OpenAPI 契约 |
| `apps/api/test/projects-gantt.spec.ts` | 新建 | 集成测试，`describe('projects gantt')` |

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

### 3.2 task 表结构（迁移 0005 + 迁移 0021 追加字段，原文）

出处：`apps/api/migrations/0005_plan_task.sql` + `apps/api/migrations/0021_project.sql`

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

-- 迁移 0021 追加：
alter table task add column predecessor_task_id bigint references task(id) on delete restrict;
alter table task add column predecessor_lag_days integer not null default 0 check (predecessor_lag_days between 0 and 5);
alter table task add constraint task_predecessor_not_self check (predecessor_task_id is null or predecessor_task_id <> id);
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

### 3.16 PRJ-02C 的任务列表返回结构（口径）

出处：`docs/specs/PRJ-02C.md` 第 4.5 节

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

## 4 接口定义

### 4.1 PUT /projects/:id/tasks/:taskId/predecessor

- **路径**：`/api/projects/:id/tasks/:taskId/predecessor`（控制器写 `@Put(':id/tasks/:taskId/predecessor')`）
- **方法**：PUT
- **权限装饰器**：控制器级 `@RequirePerm('project.view')`；service 内先 `getAccess` 再要求 `can_manage`
- **路径参数**：

| 参数 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `id` | number | 是 | 项目 ID，正整数 |
| `taskId` | number | 是 | 任务 ID，正整数 |

- **请求体**：

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `predecessor_task_id` | number \| null | 是 | 前置任务 ID；传 `null` 表示清除前置 |
| `lag_days` | number | 否 | 滞后天数，0～5 整数，默认 0 |

- **请求示例（设置前置）**：

```json
{
  "predecessor_task_id": 100,
  "lag_days": 2
}
```

- **请求示例（清除前置）**：

```json
{
  "predecessor_task_id": null
}
```

- **响应 200**：

```json
{
  "task_id": 101,
  "predecessor_task_id": 100,
  "predecessor_lag_days": 2
}
```

- **业务规则（按顺序检查）**：
  1. `getAccess(userId, projectId)`：不可见 → 404 `NOT_FOUND`「项目不存在」；可见但 `can_manage=false` → 403 `PERM_FORBIDDEN`。
  2. 项目 `status` 不是 `active` → 422 `RULE_TASK_STATE_INVALID`「项目不是进行中」。
  3. 任务不存在或 `task.project_id <> :id` → 404 `NOT_FOUND`「任务不存在」。
  4. `predecessor_task_id === null` → 清除前置：`predecessor_task_id = null`，`predecessor_lag_days = 0`，返回 200。
  5. `predecessor_task_id === taskId` → 400 `VALIDATION_FAILED`「不能把自己设为前置」。
  6. 前置任务不存在、`predecessor.project_id <> :id`、或 `predecessor.status = 'cancelled'` → 400 `VALIDATION_FAILED`「前置任务必须是本项目未取消的任务」。
  7. 成环检查：沿 `predecessor_task_id` 链从前置任务往上走，遇到当前任务即成环，链长上限 60 → 400 `VALIDATION_FAILED`「前置关系不能成环」。
  8. `lag_days` 不在 0～5 整数 → 400 `VALIDATION_FAILED`（Zod 校验）。
  9. 全部通过 → 更新 `task.predecessor_task_id` 和 `task.predecessor_lag_days`，写审计，返回 200。

- **错误**：

| 错误码 | HTTP 状态 | 中文文案 | 触发条件 |
|---|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 | `predecessor_task_id` 不是正整数或 null、`lag_days` 不在 0～5 整数 |
| `VALIDATION_FAILED` | 400 | 不能把自己设为前置 | `predecessor_task_id === taskId` |
| `VALIDATION_FAILED` | 400 | 前置任务必须是本项目未取消的任务 | 前置任务不存在、不属于本项目、或已取消 |
| `VALIDATION_FAILED` | 400 | 前置关系不能成环 | 沿前置链遇到当前任务 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 | 当前用户可见但 `can_manage=false` |
| `NOT_FOUND` | 404 | 项目不存在 | 项目不存在、已软删、或当前用户不可见 |
| `NOT_FOUND` | 404 | 任务不存在 | 任务不存在或不属于该项目 |
| `RULE_TASK_STATE_INVALID` | 422 | 项目不是进行中 | 项目 status 不是 active |

### 4.2 GET /projects/:id/gantt

- **路径**：`/api/projects/:id/gantt`（控制器写 `@Get(':id/gantt')`）
- **方法**：GET
- **权限装饰器**：控制器级 `@RequirePerm('project.view')`；service 内 `getAccess` 要求 `visible` 即可
- **路径参数**：`id`，正整数，Zod `z.coerce.number().int().positive()`
- **响应 200**：

```json
{
  "project": {
    "id": 1,
    "code": "PRJ-001",
    "name": "研发工作台",
    "status": "active"
  },
  "can_manage": true,
  "tasks": [
    {
      "id": 100,
      "task_no": "T-001",
      "title": "实现登录接口",
      "owner_id": 10,
      "owner_name": "张三",
      "status": "active",
      "progress": 50,
      "start_date": "2025-01-01",
      "due_date": "2025-01-15",
      "predecessor_task_id": null,
      "predecessor_lag_days": 0
    },
    {
      "id": 101,
      "task_no": "T-002",
      "title": "实现鉴权接口",
      "owner_id": 11,
      "owner_name": "李四",
      "status": "todo",
      "progress": 0,
      "start_date": "2025-01-16",
      "due_date": "2025-01-20",
      "predecessor_task_id": 100,
      "predecessor_lag_days": 2
    }
  ]
}
```

- **排序**：`start_date ASC, id ASC`。
- **业务规则**：
  - 返回该项目下所有 `status <> 'cancelled'` 的任务。
  - `owner_name` 来自 `app_user.display_name`（JOIN）。
  - 日期字段 `start_date`、`due_date` 格式化为 `'YYYY-MM-DD'`。
  - **不返回** `fixed_points`、`plan_days`、`category` 等分数相关字段。
  - `predecessor_task_id` 可能为 null，`predecessor_lag_days` 为整数。
  - `can_manage` 来自 `getAccess` 返回值。
- **错误**：

| 错误码 | HTTP 状态 | 中文文案 | 触发条件 |
|---|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 | `id` 不是正整数 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 | 当前用户无 `project.view` 权限（如销售） |
| `NOT_FOUND` | 404 | 项目不存在 | 项目不存在、已软删、或当前用户不可见 |

## 5 权限矩阵

| 角色 | 权限配置 | 数据范围 | 设置前置任务 | 甘特数据 |
|---|---|---|---|---|
| 销售 | 无 project 权限 | related | 403，不发请求 | 403，不发请求 |
| 工程师 eA（P1 PM） | project.view | self | 200（can_manage=true） | 200，can_manage=true |
| 工程师 eB（P1 member） | project.view | self | 403（can_manage=false） | 200，can_manage=false |
| 工程师 eB（P1 observer） | project.view | self | 403（can_manage=false） | 200，can_manage=false |
| 工程师 eD（非成员） | project.view | self | 404（不可见） | 404（不可见） |
| 组长 | project.view | group | 403（can_manage=false） | 200，can_manage=false |
| 经理 | project.view + project.edit | team | 200（全局管理） | 200，can_manage=true |
| BOSS | `*` | all | 200（全局管理） | 200，can_manage=true |
| 本项目 PM（产品经理） | project.view | self | 200（can_manage=true） | 200，can_manage=true |

**说明**：
- 控制器级 `@RequirePerm('project.view')` 由 AuthGuard 统一拦截，无权限直接 403，不会进入 service。
- `can_manage` 复用 02A 的 `getAccess`：全局管理（`project.edit` 或 `'*'`）或 `pm_id = 当前用户`。
- 甘特数据 `visible` 即可，不要求 `can_manage`。

## 6 业务规则与边界情况

### 6.1 成环检查算法

**输入**：当前任务 ID `taskId`，要设置的前置任务 ID `predecessorId`。

**算法**：
1. 从 `predecessorId` 开始，沿 `predecessor_task_id` 链往上走。
2. 每一步检查当前节点是否等于 `taskId`：
   - 等于 → 成环，返回 400「前置关系不能成环」。
3. 链长上限 60：走了 60 步还没到 `taskId` 也没到链尾（`predecessor_task_id IS NULL`）→ 视为不成环（防御性截断，避免死循环）。
4. 遇到 `predecessor_task_id IS NULL` → 不成环，通过。

**实现方式**：在 repository 中用递归 CTE 或循环查询。推荐用递归 CTE：

```sql
WITH RECURSIVE chain AS (
  SELECT predecessor_task_id
    FROM task
   WHERE id = $1
  UNION ALL
  SELECT t.predecessor_task_id
    FROM task t
    JOIN chain c ON t.id = c.predecessor_task_id
   WHERE c.predecessor_task_id IS NOT NULL
)
SELECT count(*)::int AS depth
  FROM chain
 WHERE predecessor_task_id = $2
```

若 `depth > 0` → 成环。链长上限 60 由递归 CTE 的深度限制或应用层循环次数保证。

**算例 1（不成环）**：
- 任务 A（id=1，无前置）
- 任务 B（id=2，无前置）
- 设置 B 的前置为 A → 从 A 往上走：A 无前置，链结束，不成环 → 通过。

**算例 2（成环）**：
- 任务 A（id=1，predecessor_task_id=2）
- 任务 B（id=2，predecessor_task_id=null）
- 设置 B 的前置为 A → 从 A 往上走：A → B（当前任务）→ 成环 → 400。

**算例 3（长链不成环）**：
- 任务 1 → 2 → 3 → ... → 60（每个的前置是下一个）
- 设置任务 61 的前置为任务 1 → 从 1 往上走 60 步到 60，60 无前置，不成环 → 通过。

### 6.2 清除前置

- `predecessor_task_id = null` 时：
  - `task.predecessor_task_id = null`
  - `task.predecessor_lag_days = 0`
  - 不检查前置任务是否存在、是否取消、是否成环。
  - 项目仍需 `active`，任务仍需属于该项目。

**算例**：
- 任务 B 当前前置为 A（lag=2），PUT `{predecessor_task_id: null}` → 200，返回 `{task_id: B, predecessor_task_id: null, predecessor_lag_days: 0}`。

### 6.3 lag_days 校验

- `lag_days` 为可选字段，默认 0。
- 必须是 0～5 的整数（Zod `z.number().int().min(0).max(5)`）。
- 传 `null` 时清除前置，`lag_days` 忽略（置 0）。

**算例**：
- `lag_days: 6` → 400 `VALIDATION_FAILED`
- `lag_days: 2.5` → 400 `VALIDATION_FAILED`
- `lag_days: -1` → 400 `VALIDATION_FAILED`
- 不传 `lag_days` → 默认 0

### 6.4 项目状态限制

- 项目 `status` 不是 `active`（即 `paused`、`completed`、`cancelled`）→ 422 `RULE_TASK_STATE_INVALID`「项目不是进行中」。
- 甘特接口不限制项目状态，任何可见项目都能看。

### 6.5 任务归属校验

- 任务必须存在且 `task.project_id = :id`，否则 404「任务不存在」。
- 前置任务必须存在且 `predecessor.project_id = :id` 且 `predecessor.status <> 'cancelled'`，否则 400「前置任务必须是本项目未取消的任务」。

### 6.6 审计

- 设置或清除前置成功后写审计：
  - `action: 'project.task_predecessor'`
  - `targetType: 'task'`
  - `targetId: String(taskId)`
  - `before: { predecessor_task_id: 旧值, predecessor_lag_days: 旧值 }`
  - `after: { predecessor_task_id: 新值, predecessor_lag_days: 新值 }`
- 不写 `task_change_log`。

### 6.7 甘特数据字段转换

- `start_date`、`due_date`：PG `date` 类型，统一格式化为 `'YYYY-MM-DD'`。
- `progress`：整数，原样输出。
- `predecessor_task_id`：可能为 null，原样输出。
- `predecessor_lag_days`：整数，原样输出。
- **不返回** `fixed_points`、`plan_days`、`category`。

### 6.8 SQL 参数类型注意

- 同一个 `$n` 参数不要用在不同类型的位置（例如既比较 text 又比较 bigint），PostgreSQL 会报「inconsistent types deduced for parameter」。
- 需要时显式写 `$1::bigint` / `$1::text`，或拆成两个参数。

### 6.9 空列表

- 甘特接口：项目无未取消任务时 `tasks` 为空数组 `[]`，HTTP 200。

## 7 必须新增的测试用例清单

测试文件：`apps/api/test/projects-gantt.spec.ts`

`describe('projects gantt')`，照 `support-handler-only.spec.ts` 建库建角色登录；项目、成员、任务直接 SQL 插入。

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
- 项目 P1：pm = eA，成员 eB（member），status='active'
- 项目 P2：pm = 其他用户，status='active'（用于跨项目前置测试）
- 任务 A：P1 下，status='active'，start_date='2025-01-01'，due_date='2025-01-10'
- 任务 B：P1 下，status='todo'，start_date='2025-01-11'，due_date='2025-01-20'
- 任务 C：P1 下，status='cancelled'（用于甘特不含 cancelled 测试）
- 任务 D：P2 下，status='active'（用于跨项目前置测试）

**测试数据插入注意**：
- 同一个 `$n` 参数不要同时用在不同类型的位置，PostgreSQL 会报「inconsistent types deduced for parameter」。
- 每个用例尽量自建所需任务，避免用例顺序相互影响。
- 除 boss 的 `'*'` 外权限码不要往 permission 表插新行，只 grant。

用例：

| # | describe/it 名称 | 前置数据 | 断言 |
|---|---|---|---|
| 1 | `设置 B 前置 A lag 2 → 200 且 gantt 中 B.predecessor_task_id=A、lag=2` | eA 登录，P1 存在，任务 A、B 存在 | PUT `/api/projects/P1/tasks/B/predecessor` body `{predecessor_task_id: A, lag_days: 2}` → 200，返回 `{task_id: B, predecessor_task_id: A, predecessor_lag_days: 2}`；GET `/api/projects/P1/gantt` → 200，tasks 中 B 的 `predecessor_task_id === A`、`predecessor_lag_days === 2` |
| 2 | `清除前置 → null` | eA 登录，P1 存在，任务 B 已有前置 A | PUT `/api/projects/P1/tasks/B/predecessor` body `{predecessor_task_id: null}` → 200，返回 `{task_id: B, predecessor_task_id: null, predecessor_lag_days: 0}` |
| 3 | `跨项目前置 → 400` | eA 登录，P1、P2 存在，任务 B（P1）、任务 D（P2）存在 | PUT `/api/projects/P1/tasks/B/predecessor` body `{predecessor_task_id: D}` → 400，`code === 'VALIDATION_FAILED'` |
| 4 | `自身 → 400` | eA 登录，P1 存在，任务 B 存在 | PUT `/api/projects/P1/tasks/B/predecessor` body `{predecessor_task_id: B}` → 400，`code === 'VALIDATION_FAILED'` |
| 5 | `A→B 后再设 B→A 成环 → 400` | eA 登录，P1 存在，任务 A、B 存在；先设 B 前置 A 成功 | PUT `/api/projects/P1/tasks/A/predecessor` body `{predecessor_task_id: B}` → 400，`code === 'VALIDATION_FAILED'` |
| 6 | `lag 6 → 400` | eA 登录，P1 存在，任务 A、B 存在 | PUT `/api/projects/P1/tasks/B/predecessor` body `{predecessor_task_id: A, lag_days: 6}` → 400，`code === 'VALIDATION_FAILED'` |
| 7 | `普通成员设置 → 403` | eB 登录（P1 member），P1 存在，任务 A、B 存在 | PUT `/api/projects/P1/tasks/B/predecessor` body `{predecessor_task_id: A}` → 403，`code === 'PERM_FORBIDDEN'` |
| 8 | `非成员 → 404` | eD 登录（非成员），P1 存在，任务 A、B 存在 | PUT `/api/projects/P1/tasks/B/predecessor` body `{predecessor_task_id: A}` → 404，`code === 'NOT_FOUND'` |
| 9 | `gantt 不含 cancelled 任务` | eA 登录，P1 存在，任务 A、B、C（cancelled）存在 | GET `/api/projects/P1/gantt` → 200，tasks 中无 C 的 id |
| 10 | `组长只读可看 gantt` | group_leader 登录，P1 存在，任务 A、B 存在 | GET `/api/projects/P1/gantt` → 200，`can_manage === false`，tasks 非空 |
| 11 | `sales → 403` | sales 登录，P1 存在 | GET `/api/projects/P1/gantt` → 403，`code === 'PERM_FORBIDDEN'` |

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
14. **`apps/api/src/modules/projects/projects.module.ts`**：若已导入 AuditModule 则不动；若未导入则需追加（见第 3.13 节）。
15. **02A/02B/02C 已有接口行为**：`GET /projects`、`GET /projects/:id`、`POST /projects`、`PATCH /projects/:id`、`DELETE /projects/:id`、`GET /projects/member-options`、`GET /projects/options`、`POST /projects/:id/members`、`DELETE /projects/:id/members/:userId`、`GET /projects/:id/tasks` 的行为不得改变。

## 9 DoD（验收标准）

1. `projects.controller.ts` 中 2 个新路由存在：`PUT /projects/:id/tasks/:taskId/predecessor`、`GET /projects/:id/gantt`。
2. `projects.service.ts` 中 2 个新方法存在：`setTaskPredecessor`、`getGantt`。
3. `projects.repository.ts` 中 4 个新查询方法存在：`findTaskForPredecessor`、`findPredecessorChain`、`updateTaskPredecessor`、`listGanttTasks`。
4. `projects.dto.ts` 中新增 `SetPredecessorBodySchema`（`predecessor_task_id` 正整数或 null 必填，`lag_days` 可选 0～5 整数默认 0）和 `PredecessorPathParamsSchema`（`id`、`taskId` 正整数）。
5. 设置前置接口：先 `getAccess` 不可见 404、可见但 `can_manage=false` 403；项目非 active 422「项目不是进行中」；任务不属于项目 404「任务不存在」；`predecessor_task_id=null` 清除（lag 置 0）；前置任务不属于同一项目或已取消 400「前置任务必须是本项目未取消的任务」；等于自身 400「不能把自己设为前置」；成环 400「前置关系不能成环」；lag 不在 0～5 400；成功 200 返回 `{task_id, predecessor_task_id, predecessor_lag_days}`。
6. 甘特接口：`getAccess` 可见即可；返回 `{project: {id, code, name, status}, can_manage, tasks: [{id, task_no, title, owner_id, owner_name, status, progress, start_date, due_date, predecessor_task_id, predecessor_lag_days}]}`；不含 cancelled 任务；按 `start_date, id` 排序；日期 `'YYYY-MM-DD'`；不返回分数。
7. 设置前置成功后调用 `AuditService.write`，action 为 `'project.task_predecessor'`；不写 `task_change_log`。
8. 错误码只用了 `VALIDATION_FAILED`、`PERM_FORBIDDEN`、`NOT_FOUND`、`RULE_TASK_STATE_INVALID` 四个，没有发明新错误码。
9. `docs/api/paths/projects.yaml` 追加了 2 个路径的完整契约。
10. `apps/api/test/projects-gantt.spec.ts` 存在，第 7 节列出的 11 个用例全部通过。
11. 没有修改第 8 节列出的任何不准动的文件。
12. 已有测试 `projects-read.spec.ts`、`projects-write.spec.ts`、`projects-members.spec.ts` 全部通过，行为未改变。

## 10 测试数据注意事项（规格补充，返工根因）

1. 上一轮 11 个用例全部 skipped 的真实原因：测试在 beforeAll 里 `INSERT INTO org_unit (name) ...` 没有给 type 列，触发「null value in column "type" of relation "org_unit" violates not-null constraint」，整个 describe 失败。**不是 resetDb 的问题**，`resetDb` 在 test/helpers/test-db.ts 里确实存在，保持原有导入写法即可。
2. org_unit 表的 type 列 NOT NULL。插入组织时必须写成：`INSERT INTO org_unit (type, name) VALUES ('group', '研发一组') RETURNING id`（写法与 apps/api/test/projects-read.spec.ts 第 134 行一致）。
3. 其它表插入测试数据前，先对照已有 projects-read.spec.ts / projects-members.spec.ts 的插入语句，把所有 NOT NULL 列都填上。
4. 测试库只跑迁移、没有种子数据，permission 表里默认没有 project.view 等权限行。grant 之前必须先插入权限行，否则 role_permission 插不进任何行、所有请求 403。写法：`INSERT INTO permission (code) VALUES ($1) ON CONFLICT (code) DO NOTHING`，然后再 `INSERT INTO role_permission (role_id, permission_id) SELECT $1, id FROM permission WHERE code = $2 ON CONFLICT DO NOTHING`（与 projects-read.spec.ts 第 128 行一致）。permission 表没有 name 列，只插 code。
5. period 表 status 列 NOT NULL；插入 period 时把 NOT NULL 列都填上，照已有测试的插入语句写。

~~~

### apps/web/src/api/cycle-change.ts
~~~
import { get, post } from './client';

export type CycleChangeStatus = 'pending' | 'approved' | 'rejected';

export interface CycleChangeRequest {
  id: string;
  taskId: string;
  reason: string;
  before: { startDate: string; dueDate: string; planDays: number };
  after: { startDate: string; dueDate: string; planDays: number };
  status: CycleChangeStatus;
  countNo: number;
  createdAt: string;
}

interface CycleChangeApiRow {
  id: number;
  task_id: number;
  reason: string;
  before: { startDate?: string; dueDate?: string; planDays?: number };
  after: { startDate?: string; dueDate?: string; planDays?: number };
  status: CycleChangeStatus;
  count_no: number;
  created_at: string;
}

function toRequest(row: CycleChangeApiRow): CycleChangeRequest {
  return {
    id: String(row.id),
    taskId: String(row.task_id),
    reason: row.reason,
    before: {
      startDate: row.before?.startDate ?? '',
      dueDate: row.before?.dueDate ?? '',
      planDays: Number(row.before?.planDays ?? 0),
    },
    after: {
      startDate: row.after?.startDate ?? '',
      dueDate: row.after?.dueDate ?? '',
      planDays: Number(row.after?.planDays ?? 0),
    },
    status: row.status,
    countNo: row.count_no,
    createdAt: row.created_at,
  };
}

export function createCycleChangeRequest(
  taskId: string,
  payload: {
    reason: string;
    newStartDate?: string;
    newDueDate?: string;
    newPlanDays?: number;
  },
): Promise<CycleChangeRequest> {
  return post<CycleChangeApiRow>('/cycle-change/requests', {
    body: {
      taskId: Number(taskId),
      reason: payload.reason,
      ...(payload.newStartDate ? { newStartDate: payload.newStartDate } : {}),
      ...(payload.newDueDate ? { newDueDate: payload.newDueDate } : {}),
      ...(payload.newPlanDays !== undefined
        ? { newPlanDays: payload.newPlanDays }
        : {}),
    },
  }).then(toRequest);
}

export async function getCycleChangeRequests(
  taskId: string,
): Promise<CycleChangeRequest[]> {
  const response = await get<{ items: CycleChangeApiRow[] }>(
    '/cycle-change/requests',
    { query: { taskId, page: 1, pageSize: 50 } },
  );
  return (response.items ?? []).map(toRequest);
}

~~~

### apps/web/src/api/tasks.ts
~~~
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

~~~

### apps/api/src/modules/cycle-change/cycle-change.controller.ts
~~~
import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import type { FastifyRequest } from 'fastify';

import { RequirePerm } from '../../common/decorators/require-perm.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import {
  CreateCycleChangeSchema,
  CycleIdParamSchema,
  CycleListQuerySchema,
  DecisionSchema,
  DirectAdjustSchema,
} from './cycle-change.dto';
import { CycleChangeService } from './cycle-change.service';

type AuthedRequest = FastifyRequest & { user: { id: number } };
type CreateBody = {
  taskId: number;
  reason: string;
  newStartDate: string;
  newDueDate: string;
  newPlanDays: number;
  newMonthAlloc?: Array<{ month: string; planDays: number }>;
};
type DecisionBody = { decision: 'approve' | 'reject'; comment?: string };
type ListQuery = { page: number; pageSize: number; status?: string; taskId?: number };

@Controller('cycle-change')
export class CycleChangeController {
  constructor(private readonly cycleChangeService: CycleChangeService) {}

  @Post('requests')
  @RequirePerm('task.create')
  @HttpCode(201)
  create(
    @Body(new ZodValidationPipe(CreateCycleChangeSchema)) body: CreateBody,
    @Req() request: AuthedRequest,
  ) {
    return this.cycleChangeService.createRequest(request.user, body);
  }

  @Get('requests')
  @RequirePerm('mywork.view')
  list(
    @Query(new ZodValidationPipe(CycleListQuerySchema)) query: ListQuery,
    @Req() request: AuthedRequest,
  ) {
    return this.cycleChangeService.listRequests(request.user, query);
  }

  @Get('requests/:id')
  @RequirePerm('mywork.view')
  get(
    @Param('id', new ZodValidationPipe(CycleIdParamSchema)) id: number,
    @Req() request: AuthedRequest,
  ) {
    return this.cycleChangeService.getRequest(request.user, id);
  }

  @Post('requests/:id/approve')
  @RequirePerm('cycle.approve')
  @HttpCode(200)
  approve(
    @Param('id', new ZodValidationPipe(CycleIdParamSchema)) id: number,
    @Body(new ZodValidationPipe(DecisionSchema)) body: DecisionBody,
    @Req() request: AuthedRequest,
  ) {
    return this.cycleChangeService.approve(request.user, id, body.comment);
  }

  @Post('requests/:id/reject')
  @RequirePerm('cycle.approve')
  @HttpCode(200)
  reject(
    @Param('id', new ZodValidationPipe(CycleIdParamSchema)) id: number,
    @Body(new ZodValidationPipe(DecisionSchema)) body: DecisionBody,
    @Req() request: AuthedRequest,
  ) {
    return this.cycleChangeService.reject(request.user, id, body.comment ?? '');
  }

  @Post('direct-adjust')
  @RequirePerm('cycle.adjust')
  @HttpCode(200)
  directAdjust(
    @Body(new ZodValidationPipe(DirectAdjustSchema)) body: CreateBody,
    @Req() request: AuthedRequest,
  ) {
    return this.cycleChangeService.directAdjust(request.user, body);
  }
}

~~~

### apps/api/src/modules/cycle-change/cycle-change.dto.ts
~~~
import { z } from 'zod';

const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, '日期格式应为 YYYY-MM-DD');
const monthSchema = z.string().regex(/^\d{4}-\d{2}$/, '月份格式应为 YYYY-MM');

const monthAllocSchema = z.object({
  month: monthSchema,
  planDays: z.number().positive(),
});

export const CreateCycleChangeSchema = z.object({
  taskId: z.number().int().positive(),
  reason: z.string().min(1).max(2000),
  newStartDate: dateSchema,
  newDueDate: dateSchema,
  newPlanDays: z.number().positive(),
  newMonthAlloc: z.array(monthAllocSchema).min(1).max(12).optional(),
});

export const DecisionSchema = z.object({
  decision: z.enum(['approve', 'reject']),
  comment: z.string().max(2000).optional(),
});

export const DirectAdjustSchema = z.object({
  taskId: z.number().int().positive(),
  reason: z.string().min(1).max(2000),
  newStartDate: dateSchema,
  newDueDate: dateSchema,
  newPlanDays: z.number().positive(),
  newMonthAlloc: z.array(monthAllocSchema).min(1).max(12).optional(),
});

export const CycleListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  status: z.enum(['pending', 'approved', 'rejected']).optional(),
  taskId: z.coerce.number().int().positive().optional(),
});

export const CycleIdParamSchema = z.coerce.number().int().positive();

~~~

### apps/api/src/modules/tasks/crud/tasks-crud.service.ts
~~~
import { Injectable } from '@nestjs/common';
import { prepayPlan, round1 } from '@rdw/shared';

import { AppError } from '../../../common/errors/app-error';
import { Clock } from '../../../common/clock';
import { DbService } from '../../../db/db.service';
import type { Queryable } from '../../../db/types';
import { AuditService } from '../../audit/audit.service';
import { PermissionService } from '../../rbac/permission.service';
import type { Scope, ScopeContext } from '../../rbac/scope';
import {
  TasksCrudRepository,
  type OwnerOptionRow,
  type TaskCreateInput,
  type TaskMonthAllocInput,
  type TaskMonthAllocRecord,
  type TaskRecord,
  type TaskUpdateInput,
  type WorkTypeTaskRecord,
} from './tasks-crud.repository';
import type { CreateTaskDto, UpdateTaskDto } from './tasks-crud.dto';

export interface Actor {
  id: number;
}

export interface TaskDetail extends TaskRecord {
  month_allocs: TaskMonthAllocRecord[];
}

const SCOPE_RANK: Record<Scope, number> = {
  self: 0,
  group: 1,
  team: 2,
  related: 3,
  all: 4,
};

const EPSILON = 1e-9;

function isScope(value: string): value is Scope {
  return (
    value === 'self' ||
    value === 'group' ||
    value === 'team' ||
    value === 'related' ||
    value === 'all'
  );
}

function isUniqueViolation(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) {
    return false;
  }
  const code = (error as { code?: unknown }).code;
  return code === '23505';
}

type DodItem = {
  name: string;
  criteria: string;
  evidence: string;
};

type ProjectLinkCheckMode = 'full' | 'status-only';

interface ProjectLinkCheckInput {
  projectId: number;
  ownerId: number;
  category: string;
  mode: ProjectLinkCheckMode;
}

@Injectable()
export class TasksCrudService {
  constructor(
    private readonly repository: TasksCrudRepository,
    private readonly permissionService: PermissionService,
    private readonly auditService: AuditService,
    private readonly db: DbService,
    private readonly clock: Clock,
  ) {}

  async create(dto: CreateTaskDto, actor: Actor): Promise<TaskDetail> {
    const scopeCtx = await this.resolveScopeFromContext(actor.id);
    this.assertCanSetOwner(scopeCtx, dto.owner_id);

    await this.assertRoleCanCreateCategory(actor.id, dto.category, this.db);

    const workType = await this.repository.findWorkType(
      this.db,
      dto.work_type_code,
    );
    if (!workType) {
      throw new AppError('NOT_FOUND', '工作类型不存在或已停用');
    }

    const periodId = await this.repository.findPeriodIdByMonth(
      this.db,
      dto.start_date.slice(0, 7),
    );
    if (!periodId) {
      throw new AppError('VALIDATION_FAILED', '任务开始月份尚未创建周期');
    }

    const dodSnapshot = await this.resolveDodSnapshot(
      this.db,
      dto.category,
      dto.work_type_code,
      dto.dod,
    );

    const workTypeSnapshot: WorkTypeTaskRecord = {
      code: workType.code,
      category: workType.category,
      name: workType.name,
      fixed_points: workType.fixed_points,
      default_days: workType.default_days,
      accept_mode: workType.accept_mode,
    };

    let monthAllocs: TaskMonthAllocInput[] = [];
    if (dto.is_cross_month) {
      if (!dto.month_allocs || dto.month_allocs.length === 0) {
        throw new AppError(
          'VALIDATION_FAILED',
          '跨月任务必须提供 month_allocs',
        );
      }

      const prepay = prepayPlan(
        workType.fixed_points,
        dto.plan_days,
        dto.month_allocs.map((item) => item.plan_days),
      );
      if (prepay.totalPrepaid > round1(workType.fixed_points * 0.8) + EPSILON) {
        throw new AppError('VALIDATION_FAILED', '跨月预分超过任务总分 80% 上限');
      }

      monthAllocs = dto.month_allocs.map((item, index) => ({
        month: item.month,
        plan_days: item.plan_days,
        prepaid_points: prepay.months[index] ?? 0,
      }));
    }

    if (dto.project_id !== undefined && dto.project_id !== null) {
      await this.assertProjectLinkValid(this.db, actor, {
        projectId: dto.project_id,
        ownerId: dto.owner_id,
        category: dto.category,
        mode: 'full',
      });
    }

    const input: TaskCreateInput = {
      task_no: '',
      title: dto.title,
      owner_id: dto.owner_id,
      project_id: dto.project_id ?? null,
      category: dto.category,
      work_type_code: dto.work_type_code,
      work_type_snapshot: workTypeSnapshot,
      fixed_points: workType.fixed_points,
      priority: dto.priority,
      status: 'draft',
      start_date: dto.start_date,
      due_date: dto.due_date,
      plan_days: dto.plan_days,
      progress: 0,
      dod_snapshot: dodSnapshot,
      is_cross_month: dto.is_cross_month,
      is_sampled: false,
      source_type: null,
      source_id: null,
      created_by: actor.id,
      period_id: periodId,
    };

    return this.insertWithRetry(input, monthAllocs, actor);
  }

  async update(
    id: number,
    dto: UpdateTaskDto,
    actor: Actor,
  ): Promise<TaskDetail> {
    return this.db.tx(async (q) => {
      const scopeCtx = await this.resolveScopeFromContext(actor.id, q);
      const existing = await this.repository.findTaskByIdVisibleForUpdate(
        q,
        id,
        scopeCtx,
      );
      if (!existing) {
        throw new AppError('NOT_FOUND', '任务不存在或无权访问');
      }

      if (dto.owner_id !== undefined) {
        throw new AppError('RULE_TASK_STATE_INVALID', '任务负责人不可修改');
      }

      this.assertLockedFields(existing, dto);

      const newStartDate = dto.start_date ?? existing.start_date;
      const newDueDate = dto.due_date ?? existing.due_date;
      if (newStartDate > newDueDate) {
        throw new AppError('VALIDATION_FAILED', '开始日期不能晚于截止日期');
      }

      let periodId = existing.period_id;
      if (dto.start_date !== undefined) {
        const found = await this.repository.findPeriodIdByMonth(
          q,
          dto.start_date.slice(0, 7),
        );
        if (!found) {
          throw new AppError('VALIDATION_FAILED', '任务开始月份尚未创建周期');
        }
        periodId = found;
      }

      const newIsCrossMonth = dto.is_cross_month ?? existing.is_cross_month;
      const newPlanDays = dto.plan_days ?? existing.plan_days;

      if (
        !newIsCrossMonth &&
        dto.month_allocs !== undefined &&
        dto.month_allocs.length > 0
      ) {
        throw new AppError(
          'VALIDATION_FAILED',
          '非跨月任务不能提供 month_allocs',
        );
      }

      let nextDod = existing.dod_snapshot;
      if (dto.dod !== undefined) {
        nextDod = await this.resolveDodSnapshot(
          q,
          existing.category,
          existing.work_type_code,
          dto.dod,
        );
      }

      const updates: TaskUpdateInput = {};
      if (dto.title !== undefined) updates.title = dto.title;
      if (dto.priority !== undefined) updates.priority = dto.priority;
      if (dto.progress !== undefined) updates.progress = dto.progress;
      if (dto.project_id !== undefined) updates.project_id = dto.project_id;
      if (dto.start_date !== undefined) updates.start_date = dto.start_date;
      if (dto.due_date !== undefined) updates.due_date = dto.due_date;
      if (dto.plan_days !== undefined) updates.plan_days = dto.plan_days;
      if (dto.is_cross_month !== undefined) {
        updates.is_cross_month = dto.is_cross_month;
      }
      updates.period_id = periodId;
      updates.dod_snapshot = nextDod;

      const existingAllocs = await this.repository.listMonthAllocs(q, id);
      let monthAllocs: TaskMonthAllocInput[] = [];
      if (newIsCrossMonth) {
        const allocInput =
          dto.month_allocs ??
          existingAllocs.map((item) => ({
            month: item.month,
            plan_days: item.plan_days,
            prepaid_points: 0,
          }));

        if (allocInput.length === 0) {
          throw new AppError(
            'VALIDATION_FAILED',
            '跨月任务必须提供 month_allocs',
          );
        }

        const allocSum = allocInput.reduce(
          (total, item) => total + item.plan_days,
          0,
        );
        if (Math.abs(allocSum - newPlanDays) > EPSILON) {
          throw new AppError(
            'VALIDATION_FAILED',
            '跨月任务各月人天之和必须等于 plan_days',
          );
        }

        const prepay = prepayPlan(
          existing.fixed_points,
          newPlanDays,
          allocInput.map((item) => item.plan_days),
        );
        if (
          prepay.totalPrepaid >
          round1(existing.fixed_points * 0.8) + EPSILON
        ) {
          throw new AppError(
            'VALIDATION_FAILED',
            '跨月预分超过任务总分 80% 上限',
          );
        }

        monthAllocs = allocInput.map((item, index) => ({
          month: item.month,
          plan_days: item.plan_days,
          prepaid_points: prepay.months[index] ?? 0,
        }));
      }

      if (dto.project_id !== undefined && dto.project_id !== null) {
        const mode: ProjectLinkCheckMode =
          existing.project_id !== null && dto.project_id === existing.project_id
            ? 'status-only'
            : 'full';
        await this.assertProjectLinkValid(q, actor, {
          projectId: dto.project_id,
          ownerId: existing.owner_id,
          category: existing.category,
          mode,
        });
      } else if (existing.project_id !== null && dto.project_id === undefined) {
        await this.assertProjectLinkValid(q, actor, {
          projectId: existing.project_id,
          ownerId: existing.owner_id,
          category: existing.category,
          mode: 'status-only',
        });
      }

      const updated = await this.repository.updateTask(
        q,
        id,
        updates,
        this.clock.now(),
      );

      await this.repository.deleteMonthAllocs(q, id);
      if (monthAllocs.length > 0) {
        await this.repository.insertMonthAllocs(q, id, monthAllocs);
      }

      await this.auditService.write(
        {
          actorId: actor.id,
          action: 'task.update',
          targetType: 'task',
          targetId: String(id),
          before: existing,
          after: updated,
          reason: null,
        },
        q,
      );

      const monthRows = await this.repository.listMonthAllocs(q, id);
      return { ...updated, month_allocs: monthRows };
    });
  }

  async getById(id: number, actor: Actor): Promise<TaskDetail> {
    const scopeCtx = await this.resolveScopeFromContext(actor.id);
    const task = await this.repository.findTaskByIdVisible(
      this.db,
      id,
      scopeCtx,
    );
    if (!task) {
      throw new AppError('NOT_FOUND', '任务不存在或无权访问');
    }

    const monthAllocs = await this.repository.listMonthAllocs(this.db, id);
    return { ...task, month_allocs: monthAllocs };
  }

  async listOwnerOptions(actor: Actor): Promise<{ items: OwnerOptionRow[] }> {
    const scopeCtx = await this.resolveScopeFromContext(actor.id);

    if (scopeCtx.scope === 'all') {
      return { items: await this.repository.findActiveOwnerOptions(this.db) };
    }

    if (scopeCtx.scope === 'group' || scopeCtx.scope === 'team') {
      const userIds = scopeCtx.groupIds ?? scopeCtx.teamIds ?? [];
      return {
        items: await this.repository.findOwnerOptionsByIds(
          this.db,
          userIds.length > 0 ? userIds : [actor.id],
        ),
      };
    }

    return {
      items: await this.repository.findOwnerOptionsSelf(this.db, actor.id),
    };
  }

  private async insertWithRetry(
    input: TaskCreateInput,
    monthAllocs: TaskMonthAllocInput[],
    actor: Actor,
  ): Promise<TaskDetail> {
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        return await this.db.tx(async (q) => {
          const sequence = await this.repository.nextTaskNo(q, input.category);
          const taskNo = `${input.category}-${sequence}`;
          const created = await this.repository.createTask(q, {
            ...input,
            task_no: taskNo,
          });

          if (monthAllocs.length > 0) {
            await this.repository.insertMonthAllocs(q, created.id, monthAllocs);
          }

          await this.auditService.write(
            {
              actorId: actor.id,
              action: 'task.create',
              targetType: 'task',
              targetId: String(created.id),
              before: null,
              after: created,
              reason: null,
            },
            q,
          );

          const monthRows = await this.repository.listMonthAllocs(q, created.id);
          return { ...created, month_allocs: monthRows };
        });
      } catch (error) {
        if (isUniqueViolation(error) && attempt < 2) {
          continue;
        }
        throw error;
      }
    }

    throw new Error('任务编号生成失败，请重试');
  }

  private async resolveScopeFromContext(
    userId: number,
    q: Queryable = this.db,
  ): Promise<ScopeContext> {
    const context = await this.permissionService.getCurrentUserContext(userId);
    const scope = this.pickScope(context.scopes);
    const base: ScopeContext = { userId, scope };

    if (scope === 'group') {
      const groupIds = await this.repository.listDirectGroupUserIds(q, userId);
      return { ...base, groupIds };
    }

    if (scope === 'team') {
      const teamIds = await this.repository.listTeamUserIds(q, userId);
      return { ...base, teamIds };
    }

    return base;
  }

  private pickScope(scopes: string[]): Scope {
    let best: Scope = 'self';
    for (const value of scopes) {
      if (isScope(value) && SCOPE_RANK[value] > SCOPE_RANK[best]) {
        best = value;
      }
    }
    return best;
  }

  private assertCanSetOwner(ctx: ScopeContext, ownerId: number): void {
    if (ctx.scope === 'self' && ownerId !== ctx.userId) {
      throw new AppError('PERM_SCOPE_DENIED', '不能为数据范围外的用户创建任务');
    }

    if (ctx.scope === 'related' && ownerId !== ctx.userId) {
      throw new AppError('PERM_SCOPE_DENIED', '不能为数据范围外的用户创建任务');
    }

    if (
      ctx.scope === 'group' &&
      (!ctx.groupIds ||
        ctx.groupIds.length === 0 ||
        !ctx.groupIds.includes(ownerId))
    ) {
      throw new AppError('PERM_SCOPE_DENIED', '不能为数据范围外的用户创建任务');
    }

    if (
      ctx.scope === 'team' &&
      (!ctx.teamIds || ctx.teamIds.length === 0 || !ctx.teamIds.includes(ownerId))
    ) {
      throw new AppError('PERM_SCOPE_DENIED', '不能为数据范围外的用户创建任务');
    }
  }

  private async assertRoleCanCreateCategory(
    actorId: number,
    category: string,
    q: Queryable,
  ): Promise<void> {
    if (category === 'C' || category === 'D' || category === 'W4') {
      return;
    }

    const roleCodes = await this.repository.findRoleCodesByUser(q, actorId);
    const canCreateScored = roleCodes.some(
      (roleCode) =>
        roleCode === 'boss' ||
        roleCode === 'manager' ||
        roleCode === 'group_leader',
    );
    if (!canCreateScored) {
      throw new AppError('PERM_FORBIDDEN', '没有权限创建该类别任务');
    }
  }

  private async resolveDodSnapshot(
    q: Queryable,
    category: string,
    workTypeCode: string,
    dod: DodItem[],
  ): Promise<unknown> {
    if (dod.length > 0) {
      return dod;
    }

    if (category !== 'A') {
      return [];
    }

    const template = await this.repository.findDefaultDodTemplate(
      q,
      workTypeCode,
    );
    if (!template) {
      throw new AppError('RULE_DOD_REQUIRED', '缺少完成定义（DoD）');
    }
    return template;
  }

  private async actorPermissions(actorId: number): Promise<string[]> {
    const context = await this.permissionService.getCurrentUserContext(actorId);
    return context.permissions;
  }

  private async assertProjectLinkValid(
    q: Queryable,
    actor: Actor,
    input: ProjectLinkCheckInput,
  ): Promise<void> {
    const project = await this.repository.findProjectLinkRow(
      q,
      input.projectId,
      input.ownerId,
    );

    if (!project || project.deleted_at !== null) {
      throw new AppError('VALIDATION_FAILED', '所属项目不存在');
    }

    if (input.mode === 'status-only') {
      if (project.status === 'paused') {
        throw new AppError('RULE_TASK_STATE_INVALID', '项目已暂停，项目任务只读');
      }

      if (project.status !== 'active') {
        throw new AppError(
          'RULE_TASK_STATE_INVALID',
          '项目不是进行中，不能新增或修改项目任务',
        );
      }

      return;
    }

    if (project.status !== 'active') {
      throw new AppError(
        'RULE_TASK_STATE_INVALID',
        '项目不是进行中，不能新增或修改项目任务',
      );
    }

    if (input.category !== 'A') {
      throw new AppError('VALIDATION_FAILED', '只有 A 类任务可以归属项目');
    }

    const ownerIsMember =
      project.pm_id === input.ownerId || project.member_role === 'member';
    if (!ownerIsMember) {
      throw new AppError('VALIDATION_FAILED', '负责人必须是项目成员');
    }

    if (actor.id !== input.ownerId) {
      const permissions = await this.actorPermissions(actor.id);
      const canManage =
        project.pm_id === actor.id ||
        permissions.includes('*') ||
        permissions.includes('project.edit');
      if (!canManage) {
        throw new AppError('PERM_FORBIDDEN', '没有权限给这个项目建任务');
      }
    }

    const count = await this.repository.countProjectNonCancelledTasks(
      q,
      input.projectId,
    );
    if (count >= 50) {
      throw new AppError('RULE_TASK_STATE_INVALID', '项目任务已达 50 个上限');
    }
  }

  private assertLockedFields(existing: TaskRecord, dto: UpdateTaskDto): void {
    if (existing.status === 'draft') {
      return;
    }

    const lockedFields = [
      'start_date',
      'due_date',
      'plan_days',
      'is_cross_month',
      'month_allocs',
    ] as const;

    const hasLockedField = lockedFields.some(
      (field) => dto[field] !== undefined,
    );
    if (hasLockedField) {
      throw new AppError(
        'RULE_TASK_STATE_INVALID',
        '任务生效后开发周期字段已锁定，请通过周期变更调整',
      );
    }
  }
}

~~~

### apps/api/src/modules/tasks/crud/tasks-crud.dto.ts
~~~
import { z } from 'zod';

const dateStringSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, {
  message: '日期格式应为 YYYY-MM-DD',
});

const monthSchema = z.string().regex(/^\d{4}-\d{2}$/, {
  message: '月份格式应为 YYYY-MM',
});

const planDaysSchema = z
  .number()
  .positive()
  .refine((value) => Math.abs(value * 2 - Math.round(value * 2)) < 1e-9, {
    message: '计划人天必须按 0.5 步进',
  });

const dodItemSchema = z.object({
  name: z.string().min(1).max(200),
  criteria: z.string().min(1).max(2000),
  evidence: z.string().min(1).max(2000),
});

const monthAllocItemSchema = z.object({
  month: monthSchema,
  plan_days: planDaysSchema,
});

export const TaskIdParamSchema = z.coerce.number().int().positive();

export const CreateTaskDtoSchema = z
  .object({
    title: z.string().min(1).max(200),
    category: z.enum(['A', 'B', 'C', 'D', 'W4']),
    work_type_code: z.string().min(1).max(50),
    priority: z.enum(['P0', 'P1', 'P2', 'P3']),
    owner_id: z.number().int().positive(),
    start_date: dateStringSchema,
    due_date: dateStringSchema,
    plan_days: planDaysSchema,
    dod: z.array(dodItemSchema),
    is_cross_month: z.boolean().default(false),
    month_allocs: z.array(monthAllocItemSchema).optional(),
    project_id: z.number().int().positive().nullable().optional(),
  })
  .refine((data) => data.start_date <= data.due_date, {
    message: '开始日期不能晚于截止日期',
    path: ['start_date'],
  })
  .refine(
    (data) => {
      if (data.is_cross_month) {
        if (!data.month_allocs || data.month_allocs.length === 0) {
          return false;
        }
        const sum = data.month_allocs.reduce(
          (total, item) => total + item.plan_days,
          0,
        );
        return Math.abs(sum - data.plan_days) < 1e-9;
      }

      if (data.month_allocs && data.month_allocs.length > 0) {
        return false;
      }
      return true;
    },
    {
      message:
        '跨月任务必须提供 month_allocs 且各月人天之和等于 plan_days；非跨月任务不能提供 month_allocs',
      path: ['month_allocs'],
    },
  );

export type CreateTaskDto = z.infer<typeof CreateTaskDtoSchema>;

export const UpdateTaskDtoSchema = z
  .object({
    title: z.string().min(1).max(200).optional(),
    priority: z.enum(['P0', 'P1', 'P2', 'P3']).optional(),
    progress: z.number().int().min(0).max(100).optional(),
    dod: z.array(dodItemSchema).optional(),
    project_id: z.number().int().positive().nullable().optional(),
    owner_id: z.number().int().positive().optional(),
    start_date: dateStringSchema.optional(),
    due_date: dateStringSchema.optional(),
    plan_days: planDaysSchema.optional(),
    is_cross_month: z.boolean().optional(),
    month_allocs: z.array(monthAllocItemSchema).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: '至少需要提供一个字段',
  })
  .refine(
    (data) => {
      if (
        data.start_date !== undefined &&
        data.due_date !== undefined &&
        data.start_date > data.due_date
      ) {
        return false;
      }

      if (
        data.is_cross_month === true &&
        data.plan_days !== undefined &&
        data.month_allocs !== undefined
      ) {
        const sum = data.month_allocs.reduce(
          (total, item) => total + item.plan_days,
          0,
        );
        return Math.abs(sum - data.plan_days) < 1e-9;
      }

      return true;
    },
    {
      message: '跨月任务的 month_allocs 各月人天之和必须等于 plan_days',
      path: ['month_allocs'],
    },
  );

export type UpdateTaskDto = z.infer<typeof UpdateTaskDtoSchema>;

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