# EP-02 第 0 轮 product 原始回复（2026-12-15 16:26:37 北京时间）

# EP-02 我的计划与任务（MyWorkView）迁移 Element Plus 详细规格

## 1 目标与范围

把「我的计划与任务」页面（MyWorkView.vue）及其任务列表组件迁移到 Element Plus，去掉浏览器原生 prompt/confirm，改为 el-dialog 对话框。后端接口、请求参数、返回字段一律不变。

**范围内文件（5 个）：**
- `apps/web/src/views/MyWorkView.vue`
- `apps/web/src/components/tasks/TaskList.vue`
- `apps/web/src/components/tasks/PlanActions.vue`
- `apps/web/src/views/MyWorkView.spec.ts`
- `apps/web/src/components/tasks/TaskList.spec.ts`
- `apps/web/src/components/tasks/PlanActions.spec.ts`

**明确不做：**
- 不改 TaskBoard.vue（看板仍用现有组件，本任务只迁移列表视图）
- 不改 WipHint.vue、LoadBar.vue（这两个组件不依赖手写基础组件，样式已符合规范，保留原样）
- 不改 api 目录、router、stores、TaskDetailView、其他 views
- 不做看板拖拽改状态

---

## 2 要改/新建的文件清单

### 2.1 `apps/web/src/views/MyWorkView.vue`（重写 script 与 template）

**改动点：**
1. 删除 import：`BaseError`、`BaseLoading`、`BaseEmpty`、`Tabs`（手写组件）
2. 新增 import：`ElMessage`（from 'element-plus'）、`confirmDanger`（from '../utils/confirm'）
3. 列表/看板切换：手写 `Tabs` 改为 `el-radio-group`（button 样式）
4. 快捷标签：手写 button 改为 `el-radio-group`（button 样式），保留数量徽标
5. 月份选择：原生 `input[type=month]` 改为 `el-date-picker`（type="month"）
6. 加载/错误/空态：`BaseLoading`/`BaseError`/`BaseEmpty` 改为 `el-skeleton`/`el-alert`/`el-empty`
7. 新增「更新进度」对话框、「阻塞」对话框、「取消任务」对话框的状态与提交逻辑
8. `handleAction` 改为打开对应对话框，不再用 window.prompt/confirm
9. 新增分页状态（page、pageSize、total），`load()` 传入分页参数
10. 新增搜索、状态筛选、优先级筛选状态

**新增状态变量：**
```ts
// 分页
const page = ref(1);
const pageSize = ref(20);
const total = ref(0);

// 筛选
const searchKeyword = ref('');
const statusFilter = ref('');
const priorityFilter = ref('');

// 对话框
const progressDialogVisible = ref(false);
const progressTask = ref<Task | null>(null);
const progressValue = ref(0);
const progressNote = ref('');
const progressSubmitting = ref(false);

const blockDialogVisible = ref(false);
const blockTask = ref<Task | null>(null);
const blockReason = ref('');
const blockFollowUpDate = ref('');
const blockSubmitting = ref(false);

const cancelDialogVisible = ref(false);
const cancelTask = ref<Task | null>(null);
const cancelReason = ref('');
const cancelSubmitting = ref(false);
```

**新增函数签名：**
```ts
function openProgressDialog(task: Task): void
function submitProgress(): Promise<void>
function openBlockDialog(task: Task): void
function submitBlock(): Promise<void>
function openCancelDialog(task: Task): void
function submitCancel(): Promise<void>
async function handleCancelConfirm(task: Task): Promise<void>  // 草稿/未开始：confirmDanger；已开始：打开对话框
```

### 2.2 `apps/web/src/components/tasks/TaskList.vue`（重写）

**改动点：**
1. 删除 import：`BaseEmpty`、`BaseLoading`、`BaseTag`
2. 手写 table 改为 `el-table` + `el-table-column`
3. 状态列：小圆点 + 文字（自定义渲染）
4. 优先级列：`el-tag`
5. 截止日期：逾期标红（`class` 绑定）
6. 操作列：主操作按钮 + 「更多」`el-dropdown`
7. 新增 props：`total`、`page`、`pageSize`，新增 emit：`page-change`、`cancel`
8. 新增 emit：`cancel`（取消任务）

**新增 props：**
```ts
total?: number;      // 默认 0
page?: number;       // 默认 1
pageSize?: number;   // 默认 20
```

**新增 emit：**
```ts
pageChange: [payload: { page: number; pageSize: number }];
cancel: [task: Task];
```

**状态→操作矩阵（依据 StatusActions.vue 现有规则）：**

| 任务状态 | 主操作按钮 | 「更多」菜单项 |
|---|---|---|
| draft（草稿） | 开始（primary） | 取消任务（danger） |
| todo（待开始） | 开始（primary） | 取消任务（danger） |
| active（进行中） | 更新进度（primary） | 阻塞、提交验收、取消任务（danger） |
| blocked（阻塞） | 更新进度（primary） | 解除阻塞、取消任务（danger） |
| pending（待验收） | 无 | 无 |
| accepted（已验收） | 无 | 无 |
| rejected（已驳回） | 无 | 无 |
| cancelled（已取消） | 无 | 无 |

**权限规则（依据 StatusActions.vue 的 `hasPermission('task.progress')`）：**
- 无 `task.progress` 权限时，所有操作按钮都不渲染（v-if 隐藏）

### 2.3 `apps/web/src/components/tasks/PlanActions.vue`（重写）

**改动点：**
1. 删除 import：`BaseButton`、`BaseModal`、`BaseTag`、`FormTextarea`
2. 按钮改为 `el-button`
3. 状态标签改为 `el-tag`
4. 异议弹窗改为 `el-dialog` + `el-form` + `el-input`（textarea）
5. 保留 props、emit、校验逻辑（≥10 字）不变

### 2.4 `apps/web/src/views/MyWorkView.spec.ts`（更新）

**改动点：**
1. mount 时 `global.plugins` 加 `ElementPlus`
2. 更新选择器：`.task-list` → `.el-table`，`.task-board` → `.task-board`（保留）
3. 月份切换：`input[type="month"]` → `.el-date-picker` 的 input，触发方式改为 `setValue` 后 `trigger('change')`
4. 新增用例：更新进度对话框、阻塞对话框、取消任务、无 window.prompt/confirm

### 2.5 `apps/web/src/components/tasks/TaskList.spec.ts`（更新）

**改动点：**
1. mount 时 `global.plugins` 加 `ElementPlus`
2. 更新选择器：`tbody tr` → `.el-table__body tr`，`.tag` → `.el-tag`
3. 新增用例：主操作按钮、更多菜单、取消任务 emit、分页 emit

### 2.6 `apps/web/src/components/tasks/PlanActions.spec.ts`（更新）

**改动点：**
1. mount 时 `global.plugins` 加 `ElementPlus`
2. 更新选择器：`button` → `.el-button`，`textarea` → `.el-textarea__inner`
3. 保留全部用例名与断言意图

---

## 3 现有代码原文摘录

### 3.1 API 函数签名（来源：`apps/web/src/api/tasks.ts`）

```ts
export function updateProgress(id: string, progress: number): Promise<Task> {
  return post<TaskApiRow>(`/tasks/${encodeURIComponent(id)}/progress`, {
    body: { progress },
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

export function transitionTask(
  id: string,
  to: string,
  reason?: string,
): Promise<Task> {
  return post<TaskApiRow>(`/tasks/${encodeURIComponent(id)}/transition`, {
    body: reason ? { to, reason } : { to },
  }).then(toTask);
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

### 3.2 Task 类型（来源：`apps/web/src/api/tasks.ts`）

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
```

### 3.3 confirmDanger 签名（来源：`apps/web/src/utils/confirm.ts`，EP-00 新增）

```ts
export async function confirmDanger(message: string, options?: { title?: string; confirmText?: string; cancelText?: string }): Promise<boolean>
// 红色确认按钮，点确认返回 true，取消/关闭返回 false，不抛异常
```

### 3.4 现有状态→操作规则（来源：`apps/web/src/components/tasks/StatusActions.vue`）

```ts
const canStart = computed(
  () => canEdit.value && ['draft', 'todo'].includes(props.status),
);
const canProgress = computed(
  () => canEdit.value && (props.status === 'active' || props.status === 'blocked'),
);
const canBlock = computed(() => canEdit.value && props.status === 'active');
const canCancel = computed(
  () =>
    canEdit.value &&
    ['draft', 'todo', 'active', 'blocked'].includes(props.status),
);
```

其中 `canEdit = hasPermission('task.progress')`。

### 3.5 现有 TaskList 状态映射（来源：`apps/web/src/components/tasks/TaskList.vue`）

```ts
const STATUS_LABEL: Record<string, string> = {
  draft: '草稿',
  todo: '待开始',
  active: '进行中',
  blocked: '阻塞',
  pending: '待验收',
  accepted: '已验收',
  rejected: '已驳回',
  cancelled: '已取消',
};
```

### 3.6 现有 MyWorkView 的 handleAction（来源：`apps/web/src/views/MyWorkView.vue`）

```ts
async function handleAction(payload: {
  type: 'progress' | 'block' | 'unblock' | 'submit';
  task: Task;
}): Promise<void> {
  actionError.value = '';
  const { type, task } = payload;
  try {
    if (type === 'progress') {
      const input = window.prompt('请输入进度（0-100）', String(task.progress));
      if (input === null) return;
      const progress = Number(input);
      if (!Number.isInteger(progress) || progress < 0 || progress > 100) {
        actionError.value = '进度需为 0-100 的整数';
        return;
      }
      await updateProgress(String(task.id), progress);
    } else if (type === 'block') {
      const reason = window.prompt('请输入阻塞原因');
      if (!reason) return;
      const followUp = window.prompt('请输入跟进日期（YYYY-MM-DD）');
      if (!followUp) return;
      await blockTask(String(task.id), reason, followUp);
    } else if (type === 'unblock') {
      await unblockTask(String(task.id));
    } else {
      await submitForAcceptance(String(task.id));
    }
    await load();
  } catch (cause) {
    actionError.value = messageOf(cause);
  }
}
```

### 3.7 现有 PlanActions 校验逻辑（来源：`apps/web/src/components/tasks/PlanActions.vue`）

```ts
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

---

## 4 页面与交互定义

### 4.1 MyWorkView 页面结构

```
┌─────────────────────────────────────────────┐
│ 我的计划与任务          月份 [el-date-picker] │
│ 计划状态、负荷与个人任务                      │
├─────────────────────────────────────────────┤
│ [计划面板]                                   │
│  2026-12 月度计划  [确认计划] [提出异议]      │
│  负荷率 ████████░░ 52.6%                     │
│  WipHint（进行中任务提示）                    │
│  标准容量 19 人天 | 已分配 10 人天            │
├─────────────────────────────────────────────┤
│ [任务面板]                                   │
│ BOSS 视图提示（仅 BOSS）                     │
│ [列表 | 看板]（el-radio-group button）       │
│ [全部 5] [进行中 2] [待验收 1] [已逾期 1] [草稿 1] │
│ （el-radio-group button，带数量徽标）        │
│ 搜索 [el-input] 状态 [el-select] 优先级 [el-select] │
│ ┌───────────────────────────────────────┐   │
│ │ TaskList（el-table）                  │   │
│ └───────────────────────────────────────┘   │
│ [el-pagination]                              │
└─────────────────────────────────────────────┘
```

### 4.2 各区块四态

#### 4.2.1 计划面板

| 状态 | 判断条件 | 显示 |
|---|---|---|
| 加载中 | `loading === true` | `el-skeleton`（3 行） |
| 错误 | `error !== ''` | `el-alert`（type="error"，显示 error，带「重试」按钮） |
| 空 | `!loading && !error && !plan` | `el-empty`（description="暂无月度计划"） |
| 有数据 | `!loading && !error && plan` | 计划面板 |

#### 4.2.2 任务列表

| 状态 | 判断条件 | 显示 |
|---|---|---|
| 加载中 | `loading === true` | `el-skeleton`（5 行） |
| 错误 | `error !== ''` | `el-alert`（type="error"，带「重试」按钮） |
| 空 | `!loading && !error && visibleTasks.length === 0` | `el-empty`（description 按快捷标签不同：「暂无任务」「暂无进行中的任务」「暂无待验收的任务」「暂无已逾期的任务」「暂无草稿任务」） |
| 有数据 | `!loading && !error && visibleTasks.length > 0` | `el-table` |

### 4.3 按钮清单

#### 4.3.1 页面级按钮

| 按钮 | 位置 | 文案 | 何时显示 | 点击后行为 | 成功提示 | 失败提示 |
|---|---|---|---|---|---|---|
| 重试 | 错误提示内 | 重试 | `error !== ''` | 调用 `load()` | 无 | 无 |
| 列表/看板切换 | 任务面板顶部 | 列表 / 看板 | 始终 | 切换 `view` | 无 | 无 |
| 快捷标签 | 任务面板顶部 | 全部/进行中/待验收/已逾期/草稿 | 始终 | 切换 `quickFilter`，重置 `page=1` | 无 | 无 |

#### 4.3.2 行内按钮（TaskList 内）

| 按钮 | 位置 | 文案 | 何时显示 | 点击后行为 | 成功提示 | 失败提示 |
|---|---|---|---|---|---|---|
| 主操作-开始 | 行内操作列 | 开始 | `status ∈ {draft, todo}` 且有 `task.progress` 权限 | emit `action`（type: 'start'） | ElMessage.success('任务已开始') | ElMessage.error(错误信息) |
| 主操作-更新进度 | 行内操作列 | 更新进度 | `status ∈ {active, blocked}` 且有权限 | emit `action`（type: 'progress'）→ 打开进度对话框 | ElMessage.success('进度已更新') | ElMessage.error(错误信息) |
| 更多-阻塞 | 更多菜单 | 阻塞 | `status === 'active'` 且有权限 | emit `action`（type: 'block'）→ 打开阻塞对话框 | ElMessage.success('任务已阻塞') | ElMessage.error(错误信息) |
| 更多-解除阻塞 | 更多菜单 | 解除阻塞 | `status === 'blocked'` 且有权限 | emit `action`（type: 'unblock'） | ElMessage.success('已解除阻塞') | ElMessage.error(错误信息) |
| 更多-提交验收 | 更多菜单 | 提交验收 | `status === 'active'` 且有权限 | emit `action`（type: 'submit'） | ElMessage.success('已提交验收') | ElMessage.error(错误信息) |
| 更多-取消任务 | 更多菜单 | 取消任务（danger） | `status ∈ {draft, todo, active, blocked}` 且有权限 | emit `cancel`（task） | ElMessage.success('任务已取消') | ElMessage.error(错误信息) |
| 更多-查看详情 | 更多菜单 | 查看详情 | 始终 | RouterLink 跳转 `/tasks/:id` | 无 | 无 |

### 4.4 对话框定义

#### 4.4.1 更新进度对话框

- **触发**：点击行内「更新进度」按钮
- **标题**：更新进度 - {taskNo}
- **字段**：
  - 进度：`el-slider`（0–100，步长 5，显示当前值）或 `el-input-number`（min=0, max=100, step=5）
  - 备注：`el-input`（type="textarea"，选填，maxlength=200，show-word-limit）
- **按钮**：取消（secondary）、保存（primary，loading 时禁用）
- **提交**：调用 `updateProgress(String(task.id), progressValue)`，成功后关闭对话框、ElMessage.success、刷新列表
- **失败**：ElMessage.error(错误信息)，对话框不关闭

#### 4.4.2 阻塞对话框

- **触发**：点击行内「阻塞」按钮
- **标题**：阻塞任务 - {taskNo}
- **字段**：
  - 阻塞原因：`el-input`（type="textarea"，必填，≥5 字，show-word-limit）
  - 跟进日期：`el-date-picker`（type="date"，必填，格式 YYYY-MM-DD）
- **按钮**：取消（secondary）、提交（primary，原因 <5 字或未选日期时禁用）
- **提交**：调用 `blockTask(String(task.id), blockReason.trim(), blockFollowUpDate)`，成功后关闭对话框、ElMessage.success、刷新列表
- **失败**：ElMessage.error(错误信息)，对话框不关闭

#### 4.4.3 取消任务对话框

- **触发**：
  - 草稿/待开始：点击「取消任务」→ 先调 `confirmDanger('确定取消这个任务吗？取消后任务不再计入本月人天，可以重新创建。', { title: '取消任务', confirmText: '取消任务' })`，确认后直接调接口
  - 进行中/阻塞：点击「取消任务」→ 打开对话框
- **标题**：取消任务 - {taskNo}
- **字段**：
  - 取消原因：`el-input`（type="textarea"，选填，maxlength=200，show-word-limit）
- **按钮**：取消（secondary）、确认取消（danger，loading 时禁用）
- **提交**：调用 `transitionTask(String(task.id), 'cancelled', cancelReason.trim() || undefined)`，成功后关闭对话框、ElMessage.success、刷新列表
- **失败**：ElMessage.error(错误信息)，对话框不关闭

### 4.5 筛选条

| 控件 | 类型 | 绑定 | 行为 |
|---|---|---|---|
| 搜索 | `el-input`（placeholder="搜索任务编号或标题"） | `searchKeyword` | 输入后本地过滤（taskNo 或 title 包含关键字） |
| 状态 | `el-select`（clearable，placeholder="全部状态"） | `statusFilter` | 选项：草稿/待开始/进行中/阻塞/待验收/已验收/已驳回/已取消 |
| 优先级 | `el-select`（clearable，placeholder="全部优先级"） | `priorityFilter` | 选项：P0/P1/P2/P3 |

**过滤逻辑**：`visibleTasks` 先按快捷标签过滤，再按搜索关键字、状态、优先级过滤。

### 4.6 分页

- `el-pagination`：`v-model:current-page="page"`、`v-model:page-size="pageSize"`、`:total="total"`、`:page-sizes="[10, 20, 50]"`、layout="total, sizes, prev, pager, next"
- 页码或每页条数变化时重新调用 `load()`

---

## 5 权限矩阵

| 操作/区块 | 销售 | 工程师 | 组长 | 经理 | BOSS |
|---|---|---|---|---|---|
| 查看页面 | 显示 | 显示 | 显示 | 显示 | 显示 |
| 月份选择 | 显示 | 显示 | 显示 | 显示 | 显示 |
| 快捷标签 | 显示 | 显示 | 显示 | 显示 | 显示 |
| 搜索/筛选 | 显示 | 显示 | 显示 | 显示 | 显示 |
| 列表/看板切换 | 显示 | 显示 | 显示 | 显示 | 显示 |
| 开始按钮 | 隐藏 | 显示（有 task.progress 权限） | 显示 | 显示 | 显示 |
| 更新进度按钮 | 隐藏 | 显示（有 task.progress 权限） | 显示 | 显示 | 显示 |
| 阻塞按钮 | 隐藏 | 显示（有 task.progress 权限） | 显示 | 显示 | 显示 |
| 解除阻塞按钮 | 隐藏 | 显示（有 task.progress 权限） | 显示 | 显示 | 显示 |
| 提交验收按钮 | 隐藏 | 显示（有 task.progress 权限） | 显示 | 显示 | 显示 |
| 取消任务按钮 | 隐藏 | 显示（有 task.progress 权限） | 显示 | 显示 | 显示 |
| 查看详情 | 显示 | 显示 | 显示 | 显示 | 显示 |
| BOSS 视图提示 | 隐藏 | 隐藏 | 隐藏 | 隐藏 | 显示 |
| 数据范围 | 本人任务 | 本人任务 | 本人任务 | 本人任务 | 全部任务 |

**说明：**
- 权限判断依据 `usePermission().hasPermission('task.progress')`，无权限时所有操作按钮 v-if 隐藏
- BOSS 角色请求任务时不带 `owner: 'me'` 参数（现有逻辑保留）
- 销售角色在现有系统中无 `task.progress` 权限，因此所有操作按钮隐藏

---

## 6 业务规则与边界情况

### 6.1 更新进度

- 进度值范围 0–100，步长 5，必须是整数
- 备注选填，≤200 字
- 提交时 `progressValue` 必须是 0–100 的整数，否则禁用提交按钮

### 6.2 阻塞

- 阻塞原因必填，≥5 字（trim 后计算），否则禁用提交按钮
- 跟进日期必填，格式 YYYY-MM-DD
- 提交时 `blockReason.trim().length >= 5` 且 `blockFollowUpDate !== ''`

### 6.3 取消任务

- 草稿/待开始：只弹确认框（confirmDanger），不填原因
- 进行中/阻塞：弹对话框，原因选填
- 已验收/已驳回/已取消：不显示取消按钮
- 取消后任务状态变为 `cancelled`

### 6.4 逾期判断

- 逾期条件：`dueDate` 非空且 `dueDate < 今天` 且状态不在 `['accepted', 'cancelled']`
- 今天用 `new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai' }).format(new Date())`（现有逻辑保留）

### 6.5 分页

- 默认 page=1，pageSize=20
- 切换快捷标签、搜索、筛选时重置 page=1
- 分页变化时重新调用 `load()`

### 6.6 并发与重复提交

- 对话框提交中（submitting=true）时，提交按钮禁用，防止重复提交
- 提交成功后关闭对话框并刷新列表

### 6.7 空状态文案

| 快捷标签 | 空状态文案 |
|---|---|
| 全部 | 暂无任务 |
| 进行中 | 暂无进行中的任务 |
| 待验收 | 暂无待验收的任务 |
| 已逾期 | 暂无已逾期的任务 |
| 草稿 | 暂无草稿任务 |

---

## 7 必须新增或更新的测试用例清单

### 7.1 `MyWorkView.spec.ts`（更新 + 新增）

**更新现有用例：**

1. `加载计划与任务，列表/看板切换，月份切换重新加载`
   - 前置：mock getMyPlan、listTasks 返回正常数据
   - 触发：mount 后 flushPromises；点击「看板」radio；月份选择器 setValue 后 trigger('change')
   - 断言：getMyPlan 调用 1 次；listTasks 调用 1 次；`.el-table` 存在；listTasks 参数含 `owner: 'me'`；切换看板后 `.task-board` 存在、`.el-table` 不存在；月份切换后 getMyPlan 和 listTasks 以新月份调用

2. `BOSS 角色请求全部任务且显示 BOSS 视图提示`
   - 前置：roles=['boss']
   - 触发：mount 后 flushPromises
   - 断言：listTasks 参数不含 owner；页面含「BOSS 视图：显示全部任务」

3. `工程师角色请求我的任务且不显示 BOSS 视图提示`
   - 前置：roles=['engineer']
   - 触发：mount 后 flushPromises
   - 断言：listTasks 参数含 `owner: 'me'`；页面不含「BOSS 视图」

**新增用例：**

4. `更新进度对话框提交调用接口一次且参数正确`
   - 前置：mock updateProgress resolve；任务 status='active'
   - 触发：点击「更新进度」按钮 → 对话框出现 → 设置进度为 50 → 点击「保存」
   - 断言：updateProgress 调用 1 次，参数为 ('1', 50)；ElMessage.success 调用；对话框关闭

5. `阻塞原因少于 5 字提交按钮禁用`
   - 前置：任务 status='active'
   - 触发：点击「阻塞」→ 对话框出现 → 输入 3 字原因 → 选日期
   - 断言：提交按钮 disabled；blockTask 未调用

6. `取消草稿任务确认后才调用接口、取消确认不调用`
   - 前置：mock confirmDanger resolve true/false；任务 status='draft'
   - 触发：点击「取消任务」→ confirmDanger 调用
   - 断言：confirmDanger 调用 1 次；确认后 transitionTask 调用 1 次参数 ('1', 'cancelled', undefined)；取消后 transitionTask 未调用

7. `页面不再调用 window.prompt/confirm`
   - 前置：spy window.prompt、window.confirm
   - 触发：mount 后执行所有操作（更新进度、阻塞、取消）
   - 断言：window.prompt 调用 0 次；window.confirm 调用 0 次

### 7.2 `TaskList.spec.ts`（更新 + 新增）

**更新现有用例：**

1. `渲染任务行、状态标签颜色与操作按钮`
   - 前置：tasks 含 active 和 blocked 任务
   - 触发：mount
   - 断言：`.el-table__body tr` 数量 2；文本含 T-1；状态标签存在；文本含「更新进度」「阻塞」「解除阻塞」「提交验收」

2. `空态显示提示`
   - 前置：tasks=[]
   - 触发：mount
   - 断言：文本含「暂无任务」

**新增用例：**

3. `草稿任务显示开始按钮和取消任务菜单项`
   - 前置：tasks 含 draft 任务
   - 触发：mount
   - 断言：文本含「开始」；打开更多菜单后文本含「取消任务」

4. `待验收任务不显示操作按钮`
   - 前置：tasks 含 pending 任务
   - 触发：mount
   - 断言：文本不含「更新进度」「阻塞」「提交验收」「取消任务」「开始」

5. `点击取消任务 emit cancel 事件`
   - 前置：tasks 含 draft 任务
   - 触发：打开更多菜单 → 点击「取消任务」
   - 断言：emitted('cancel') 含 task 对象

6. `分页变化 emit page-change 事件`
   - 前置：tasks 非空，total=50
   - 触发：点击下一页
   - 断言：emitted('pageChange') 含 { page: 2, pageSize: 20 }

### 7.3 `PlanActions.spec.ts`（更新）

**更新现有用例（保留用例名与断言意图）：**

1. `draft 显示确认与异议按钮，确认调用接口并 emit`
   - 触发：点击 `.el-button` 中文本为「确认计划」的按钮
   - 断言：confirmPlan 调用 ('2026-12')；emitted('confirmed') 1 次

2. `异议弹窗校验 10 字后提交`
   - 触发：点击「提出异议」→ `.el-textarea__inner` setValue('太短') → 点击「提交异议」→ 断言错误提示 → setValue('任务分配与目标不一致，需要重新评估') → 点击「提交异议」
   - 断言：objectPlan 调用 ('2026-12', '任务分配与目标不一致，需要重新评估')；emitted('objected') 1 次

3. `confirmed 状态只显示标签不显示操作按钮`
   - 触发：mount with status='confirmed'
   - 断言：文本含「已确认」；文本不含「确认计划」

---

## 8 明确不准动的地方

- `apps/web/src/api/` 目录（所有 API 文件）
- `apps/web/src/router/` 目录
- `apps/web/src/stores/` 目录
- `apps/web/src/views/TaskDetailView.vue`
- 其他 views 目录下的文件
- `apps/web/src/components/tasks/TaskBoard.vue`（看板组件保留原样）
- `apps/web/src/components/tasks/WipHint.vue`（保留原样）
- `apps/web/src/components/tasks/LoadBar.vue`（保留原样）
- `apps/web/src/components/base/` 目录（手写基础组件文件不删，其他页面还在用）
- `apps/web/src/components/form/` 目录（同上）
- `apps/web/src/utils/confirm.ts`（EP-00 已新增，本任务只调用不修改）
- 后端接口、请求参数、返回字段

---

## 9 DoD（每条可直接对照代码或命令判定）

1. **无 window.prompt/confirm/alert**：`grep -rn "window\.\(prompt\|confirm\|alert\)" apps/web/src/views/MyWorkView.vue apps/web/src/components/tasks/TaskList.vue apps/web/src/components/tasks/PlanActions.vue` 输出为空
2. **无手写基础组件引用**：`grep -rn "components/base/\|components/form/" apps/web/src/views/MyWorkView.vue apps/web/src/components/tasks/TaskList.vue apps/web/src/components/tasks/PlanActions.vue` 输出为空
3. **使用 Element Plus 组件**：MyWorkView.vue、TaskList.vue、PlanActions.vue 中 import 了 `element-plus` 的组件或 ElMessage
4. **更新进度对话框**：MyWorkView.vue 中存在 `el-dialog` 包含 `el-slider` 或 `el-input-number`（0–100，步长 5）和备注 `el-input`（textarea，maxlength=200）
5. **阻塞对话框**：MyWorkView.vue 中存在 `el-dialog` 包含阻塞原因 `el-input`（textarea，必填，≥5 字）和跟进日期 `el-date-picker`
6. **取消任务**：草稿/待开始用 `confirmDanger`，进行中/阻塞用对话框（原因选填）
7. **状态→操作矩阵**：TaskList.vue 中主操作按钮和更多菜单项按第 2.2 节矩阵实现，无权限或状态不允许的项 v-if 隐藏
8. **测试通过**：`cd apps/web && npx vitest run src/views/MyWorkView.spec.ts src/components/tasks/TaskList.spec.ts src/components/tasks/PlanActions.spec.ts` 全部通过，无 skip/only/todo
9. **测试覆盖**：第 7 节列出的所有新增用例存在且通过
10. **无 API 改动**：`git diff --name-only` 中不含 `apps/web/src/api/` 下任何文件
11. **无 router/stores 改动**：`git diff --name-only` 中不含 `apps/web/src/router/`、`apps/web/src/stores/` 下任何文件
12. **TaskBoard/WipHint/LoadBar 未改动**：`git diff --name-only` 中不含这三个文件
13. **视觉验收**：总管在浏览器中用 5 个角色（张三 demo_boss、许国栋 hw_manager、林建华 hw_leader1、郑雅琴 hw_eng5、何晓琳 hw_sales）截图，页面无错位、遮挡、空白、文字溢出