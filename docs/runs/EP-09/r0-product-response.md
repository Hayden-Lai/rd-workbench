# EP-09 第 0 轮 product 原始回复（2026-12-15 17:18:09 北京时间）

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