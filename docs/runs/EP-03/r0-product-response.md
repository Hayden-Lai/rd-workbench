# EP-03 第 0 轮 product 原始回复（2026-12-15 16:26:18 北京时间）

# TaskDetailView 迁移 Element Plus 详细规格

## 1 目标与范围

把任务详情页 `apps/web/src/views/TaskDetailView.vue` 从手写组件迁移到 Element Plus，采用 Plane 风格「左正文 + 右属性栏」布局。后端接口、请求参数、返回字段一律不变。

**本任务做：**
- 页面布局改为左正文（标题、说明、证据与附件区、验收/评审区、活动记录）+ 右属性栏（el-card 无阴影）
- 右属性栏行内编辑（草稿/未开始可编辑，其余只读）
- 顶部操作区：一个主按钮 + 「更多」el-dropdown
- 取消/更新进度/阻塞对话框改用 el-dialog
- 移除所有 window.prompt/confirm/alert
- 保留已有子组件引用（EvidencePanel、StatusActions 等），不改它们

**本任务不做：**
- 不改后端接口、请求参数、返回字段
- 不改 api 目录、router、stores、其他 views
- 不改 components/tasks 下已有子组件
- 不做「描述」字段（后端没有）
- 不做负责人、工作类型的编辑（后端不支持）
- 不做看板拖拽

## 2 要改/新建的文件清单

| 文件 | 操作 | 说明 |
|---|---|---|
| `apps/web/src/views/TaskDetailView.vue` | 重写 | 约 940 行 → 控制在 600 行以内；模板全部换 Element Plus 组件；script 保留现有逻辑，新增行内编辑状态管理 |
| `apps/web/src/views/TaskDetailView.spec.ts` | 更新 | 保留全部现有用例名，更新选择器；新增 4 个用例 |
| `apps/web/src/components/tasks/TaskDetailProps.vue` | 新建 | 右侧属性栏子组件，约 200 行；接收 task、extra、ownerLabel、canEditTask、canEditCycle 等 props，emit save 事件 |

**不准动的文件：**
- `apps/web/src/api/tasks.ts`、`apps/web/src/api/evidence.ts`、`apps/web/src/api/client.ts`
- `apps/web/src/stores/session.ts`
- `apps/web/src/router/` 下所有文件
- `apps/web/src/components/tasks/` 下已有子组件（EvidencePanel.vue、StatusActions.vue、TaskHeader.vue、MonthAlloc.vue、CycleChangeDialog.vue 等）
- `apps/web/src/components/base/` 下所有文件（文件本身不删，别的页面还在用）

## 3 现有代码原文摘录

### 3.1 API 函数签名（出处：`apps/web/src/api/tasks.ts`）

```typescript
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

export function submitForAcceptance(id: string): Promise<Task> {
  return post<TaskApiRow>(`/tasks/${encodeURIComponent(id)}/transition`, {
    body: { to: 'pending' },
  }).then(toTask);
}

export async function listOwnerOptions(): Promise<TaskOwnerOption[]> {
  const response = await get<TaskOwnerOptionsResponse>('/tasks/owner-options');
  return response.items.map(toOwnerOption);
}
```

### 3.2 现有 PATCH 调用（出处：`apps/web/src/views/TaskDetailView.vue` 现有代码）

```typescript
import { ApiError, get, patch } from '../api/client';

// 现有 saveEdit 中的 PATCH 调用：
await patch(`/tasks/${encodeURIComponent(String(current.id))}`, { body });
// body 字段：title / priority / plan_days / start_date / due_date
```

### 3.3 现有权限判断（出处：`apps/web/src/views/TaskDetailView.vue` 现有代码）

```typescript
const currentUserId = computed(() => sessionStore.user?.id ?? null);
const isOwner = computed(() => {
  const current = task.value;
  return current != null && currentUserId.value != null && current.ownerId === currentUserId.value;
});
const hasEvidencePermission = computed(() =>
  sessionStore.hasPermission('task.evidence'),
);

const canEditTask = computed(() => {
  const current = task.value;
  if (!current || !['draft', 'todo'].includes(current.status)) return false;
  return sessionStore.hasPermission('task.create');
});
const canEditCycle = computed(() => canEditTask.value && task.value?.status === 'draft');
```

### 3.4 现有状态→操作规则（出处：`apps/web/src/components/tasks/StatusActions.vue`）

```typescript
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

### 3.5 现有确认函数（出处：`apps/web/src/utils/confirm.ts`，EP-00 新增）

```typescript
export async function confirmDanger(message: string, options?: { title?: string; confirmText?: string; cancelText?: string }): Promise<boolean>
// 红色确认按钮，点确认返回 true，取消/关闭返回 false，不抛异常

export async function confirmAction(message: string, options?: { title?: string; confirmText?: string; cancelText?: string }): Promise<boolean>
// 主色确认按钮，其余同上
```

### 3.6 现有错误码映射（出处：`apps/web/src/api/client.ts`）

```typescript
export class ApiError extends Error {
  status: number;
  // message 为后端返回的中文文案
}
```

### 3.7 现有状态文案映射（出处：`apps/web/src/views/TaskDetailView.vue` 现有代码）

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
```

## 4 页面与交互定义

### 4.1 整体布局

```
┌─────────────────────────────────────────────────────────┐
│ 面包屑：工作台 / 我的计划与任务 / 任务详情                  │
├─────────────────────────────────────────────────────────┤
│ 顶部操作区：任务号 + 状态徽标  |  主按钮 + 「更多」下拉      │
├──────────────────────────────────┬──────────────────────┤
│ 左正文（flex: 1）                 │ 右属性栏（280px）      │
│ - 标题（可编辑）                  │ el-card 无阴影         │
│ - 阻塞信息（如有）                │ - 状态                │
│ - DoD 验收标准（如有）            │ - 优先级（可编辑）      │
│ - 证据与附件区                    │ - 负责人（只读）       │
│ - 验收/评审区                     │ - 起始日期（可编辑）    │
│ - 活动记录                        │ - 截止日期（可编辑）    │
│                                  │ - 计划人天（可编辑）    │
│                                  │ - 类型（只读）         │
│                                  │ - 所属月份（只读）      │
│                                  │ - 固定积分（只读）      │
│                                  │ - 进度（只读）         │
│                                  │ - 跨月信息（如有）      │
└──────────────────────────────────┴──────────────────────┘
窄屏（<1100px）：右栏折到正文下面
```

### 4.2 页面数据四态

| 数据块 | 加载中 | 错误 | 空 | 有数据 |
|---|---|---|---|---|
| 任务详情 | `loading === true` 时显示 `<el-skeleton :rows="8" animated />` | `error !== ''` 时显示 `<el-result icon="error" :title="error">` + 重试按钮 | `notFound === true` 时显示 `<el-result icon="warning" title="任务不存在">` | `task !== null` 时渲染页面 |
| 证据列表 | 无独立加载态（随任务加载） | 加载失败时 `evidence = []`，显示空状态 | `evidence.length === 0` 时显示 `<el-empty description="暂未提交证据" />` | 渲染列表 |
| 负责人名称 | 无独立加载态 | `listOwnerOptions` 失败时回退 `task.ownerName` | 无 | 显示 `ownerLabel` |
| 工作类型 | 无独立加载态 | `loadExtra` 失败时显示 `—` | `extra.workTypeName === ''` 时显示 `—` | 显示名称 |

**判断顺序：** `loading` → `notFound` → `error` → 渲染内容

### 4.3 顶部操作区

**主按钮（type="primary"）：**

| 状态 | 权限 | 按钮文案 | 点击行为 |
|---|---|---|---|
| draft | `task.progress` | 开始 | 依次调用 `transitionTask(id, 'todo')` 和 `transitionTask(id, 'active')` |
| todo | `task.progress` | 开始 | 调用 `transitionTask(id, 'active')` |
| active | `task.progress` | 提交验收 | 调用 `submitForAcceptance(id)` |
| pending | `task.accept`（经理/组长） | 通过 | 调用 `transitionTask(id, 'accepted')` |
| 其他 | — | 不显示主按钮 | — |

**「更多」el-dropdown 菜单项：**

| 菜单项 | 显示条件 | 点击行为 | 样式 |
|---|---|---|---|
| 更新进度 | `task.progress` 权限且状态为 active/blocked | 打开进度对话框 | 普通 |
| 标记阻塞 | `task.progress` 权限且状态为 active | 打开阻塞对话框 | 普通 |
| 取消任务 | `task.progress` 权限且状态为 draft/todo/active/blocked | 打开取消对话框或确认框 | danger 红色 |

**成功/失败提示：**
- 所有操作成功：`ElMessage.success('已保存')` 或对应操作的成功文案
- 所有操作失败：`ElMessage.error(messageOf(cause))`，使用 ApiError.message 的中文文案

### 4.4 右属性栏（TaskDetailProps.vue）

**Props 定义：**

```typescript
interface TaskDetailPropsProps {
  task: TaskDetail;
  extra: { workTypeName: string; createdBy: number | null };
  ownerLabel: string;
  canEditTask: boolean;
  canEditCycle: boolean;
  editingField: EditField | null;
  editValue: string;
  editError: string;
  editSaving: boolean;
  crossMonth: CrossMonthSummary | null;
}

type EditField = 'title' | 'priority' | 'startDate' | 'dueDate' | 'planDays';

const emit = defineEmits<{
  'start-edit': [field: EditField];
  'save-edit': [];
  'cancel-edit': [];
  'update:editValue': [value: string];
}>();
```

**每行结构：**

```
┌──────────┬──────────────────────────┐
│ 标签      │ 值（可编辑时悬停显示铅笔）  │
│ (72px)   │ (flex: 1)                │
└──────────┴──────────────────────────┘
```

**可编辑行：**
- 悬停时值右侧显示铅笔图标（`<el-icon><EditPen /></el-icon>`）
- 点击后变为对应编辑组件：
  - 优先级：`<el-select>`，选项 P0/P1/P2/P3
  - 起始日期/截止日期：`<el-date-picker type="date" value-format="YYYY-MM-DD" />`
  - 计划人天：`<el-input-number :min="0.5" :step="0.5" />`
- 失焦或回车保存，Esc 取消
- 保存成功：`ElMessage.success('已保存')`
- 保存失败：`ElMessage.error(messageOf(cause))`

**只读行：**
- 状态、负责人、类型、所属月份、固定积分、进度、跨月信息
- 不显示编辑图标，不响应点击

**编辑规则：**

| 字段 | 草稿 | 未开始 | 其他状态 |
|---|---|---|---|
| 标题 | ✅ 可编辑 | ✅ 可编辑 | ❌ 只读 |
| 优先级 | ✅ 可编辑 | ✅ 可编辑 | ❌ 只读 |
| 起始日期 | ✅ 可编辑 | ❌ 只读 | ❌ 只读 |
| 截止日期 | ✅ 可编辑 | ❌ 只读 | ❌ 只读 |
| 计划人天 | ✅ 可编辑 | ❌ 只读 | ❌ 只读 |
| 负责人 | ❌ 只读（TODO：待后端支持） | ❌ 只读 | ❌ 只读 |
| 工作类型 | ❌ 只读（TODO：待后端支持） | ❌ 只读 | ❌ 只读 |

### 4.5 对话框

**取消任务对话框：**

| 状态 | 弹窗类型 | 原因字段 |
|---|---|---|
| draft/todo | `confirmDanger('确定取消任务「{title}」吗？取消后任务不再执行，此操作不可撤销。', { title: '取消任务', confirmText: '取消任务' })` | 不显示 |
| active/blocked | `<el-dialog>` + `<el-form>` | 选填 textarea |

**更新进度对话框：**
- `<el-dialog title="更新进度">`
- `<el-input-number v-model="progressValue" :min="0" :max="100" />`
- 校验：0-100 整数
- 确认按钮：保存进度（primary）

**标记阻塞对话框：**
- `<el-dialog title="阻塞任务">`
- 阻塞原因：`<el-input type="textarea" />`，必填
- 跟进日期：`<el-date-picker type="date" value-format="YYYY-MM-DD" />`，必填
- 确认按钮：确认阻塞（primary）

## 5 权限矩阵

| 操作/区块 | 销售 | 工程师 | 组长 | 经理 | BOSS |
|---|---|---|---|---|---|
| 查看任务详情 | 有权限则显示 | 有权限则显示 | 有权限则显示 | 有权限则显示 | 有权限则显示 |
| 开始按钮 | 隐藏 | `task.progress` 权限时显示 | `task.progress` 权限时显示 | `task.progress` 权限时显示 | `task.progress` 权限时显示 |
| 提交验收按钮 | 隐藏 | `task.progress` 权限且为负责人时显示 | `task.progress` 权限时显示 | `task.progress` 权限时显示 | `task.progress` 权限时显示 |
| 通过按钮 | 隐藏 | 隐藏 | `task.accept` 权限时显示 | `task.accept` 权限时显示 | `task.accept` 权限时显示 |
| 更新进度 | 隐藏 | `task.progress` 权限时显示 | `task.progress` 权限时显示 | `task.progress` 权限时显示 | `task.progress` 权限时显示 |
| 标记阻塞 | 隐藏 | `task.progress` 权限时显示 | `task.progress` 权限时显示 | `task.progress` 权限时显示 | `task.progress` 权限时显示 |
| 取消任务 | 隐藏 | `task.progress` 权限时显示 | `task.progress` 权限时显示 | `task.progress` 权限时显示 | `task.progress` 权限时显示 |
| 标题/优先级编辑 | 只读 | `task.create` 权限且状态为 draft/todo 时可编辑 | `task.create` 权限且状态为 draft/todo 时可编辑 | `task.create` 权限且状态为 draft/todo 时可编辑 | `task.create` 权限且状态为 draft/todo 时可编辑 |
| 日期/人天编辑 | 只读 | `task.create` 权限且状态为 draft 时可编辑 | `task.create` 权限且状态为 draft 时可编辑 | `task.create` 权限且状态为 draft 时可编辑 | `task.create` 权限且状态为 draft 时可编辑 |
| 证据提交区 | 隐藏 | `task.evidence` 权限且为负责人且状态为 active/blocked 时显示 | `task.evidence` 权限时显示 | `task.evidence` 权限时显示 | `task.evidence` 权限时显示 |

**原则：无权限的按钮用 `v-if` 隐藏，不显示灰色也不点了才报错。**

## 6 业务规则与边界情况

1. **标题编辑**：标题不能为空，trim 后为空显示错误「标题不能为空」，不发送请求。
2. **计划人天编辑**：必须大于 0，否则显示错误「计划人天需大于 0」，不发送请求。
3. **日期编辑**：必须符合 `YYYY-MM-DD` 格式，否则显示错误「请选择日期」。
4. **优先级编辑**：只允许 P0/P1/P2/P3 四个值。
5. **取消原因**：后端要求取消必须带原因；草稿/未开始自动写入「草稿或未开始任务取消」；已开始任务未填时自动写入「任务取消（未填写原因）」。
6. **进度更新**：必须是 0-100 的整数，否则显示错误「进度需为 0-100 的整数」。
7. **阻塞原因**：必填，trim 后为空显示错误「请填写阻塞原因」。
8. **阻塞跟进日期**：必填，未选择显示错误「请选择跟进日期」。
9. **编辑中切换字段**：同一时间只能编辑一个字段；开始编辑新字段前自动取消当前编辑。
10. **编辑中刷新数据**：保存成功后重新调用 `load()` 和 `loadExtra()` 刷新页面数据。
11. **窄屏适配**：视口宽度 < 1100px 时，右属性栏折到正文下面（CSS media query）。
12. **加载失败**：`getTaskDetail` 返回 404 时显示「任务不存在」；403 时显示「没有查看该任务的权限」；其他错误显示 `messageOf(cause)`。
13. **负责人名称回退**：`listOwnerOptions` 失败时使用 `task.ownerName`；两者都没有时显示 `用户 {ownerId}`。
14. **工作类型回退**：`loadExtra` 失败时显示 `—`。

## 7 必须新增或更新的测试用例清单

### 7.1 保留的现有用例（更新选择器）

| 用例名 | 更新内容 |
|---|---|
| `draft 负责人点击开始依次流转 todo 和 active` | 选择器从 `button` 改为 `el-button` 的 `.el-button` 类 |
| `todo 负责人点击开始只调用 active` | 同上 |
| `无 task.progress 权限时不显示开始` | 同上 |
| `active 负责人可提交证据，提交后重新加载记录` | textarea 选择器改为 `.el-textarea__inner` |
| `active 非负责人不显示证据表单` | 同上 |
| `pending 负责人无证据表单且无开始` | 同上 |

### 7.2 新增用例

```typescript
describe('task detail inline edit', () => {
  it('草稿任务点击优先级可行内编辑并调用 PATCH', async () => {
    // 前置：task.status = 'draft'，permissions = ['task.create']
    // 触发：点击优先级值的 el-button，选择 P0
    // 断言：patch 被调用，参数为 { priority: 'P0' }
    // 断言：ElMessage.success 被调用，文案为 '已保存'
  });

  it('进行中任务不出现编辑图标', async () => {
    // 前置：task.status = 'active'
    // 触发：渲染页面
    // 断言：wrapper.find('.edit-icon').exists() 为 false
    // 断言：优先级、日期、人天均为只读文本，无 el-select/el-date-picker/el-input-number
  });

  it('取消草稿走 confirmDanger', async () => {
    // 前置：task.status = 'draft'，permissions = ['task.progress']
    // 触发：点击「更多」下拉中的「取消任务」
    // 断言：confirmDanger 被调用
    // 断言：不显示 el-dialog
    // 断言：确认后 transitionTask 被调用，参数为 ('9', 'cancelled', '草稿或未开始任务取消')
  });

  it('页面不再调用 window.prompt/confirm', async () => {
    // 前置：spyOn(window, 'prompt')、spyOn(window, 'confirm')、spyOn(window, 'alert')
    // 触发：渲染页面，执行所有操作
    // 断言：window.prompt/confirm/alert 均未被调用
  });
});
```

**测试配置要求：**
- `global.plugins` 添加 `ElementPlus`（`import ElementPlus from 'element-plus'`）
- `el-dialog` 使用 `attachTo: document.body` 或 stub teleport
- `vi.mock('@/utils/confirm')` 替换 confirmDanger/confirmAction
- 不得使用 skip/only/todo

## 8 明确不准动的地方

1. **API 层**：`apps/web/src/api/` 下所有文件，包括 `tasks.ts`、`evidence.ts`、`client.ts`
2. **状态管理**：`apps/web/src/stores/` 下所有文件
3. **路由**：`apps/web/src/router/` 下所有文件
4. **已有子组件**：`apps/web/src/components/tasks/` 下除新建的 `TaskDetailProps.vue` 外的所有文件
5. **基础组件**：`apps/web/src/components/base/` 下所有文件（文件本身不删）
6. **其他页面**：`apps/web/src/views/` 下除 `TaskDetailView.vue` 外的所有文件
7. **后端**：`apps/api/`、`packages/shared/` 下所有文件
8. **设计令牌**：`apps/web/src/styles/tokens.css` 不修改，只使用其中变量

## 9 DoD（每条可直接对照代码或命令判定）

1. **布局**：`TaskDetailView.vue` 模板中使用 `el-card` 作为右属性栏容器，CSS 中 `grid-template-columns: minmax(0, 1fr) 280px`，且 `@media (max-width: 1100px)` 时改为 `1fr`。
2. **组件迁移**：`TaskDetailView.vue` 中不再 import `BaseButton`、`BaseModal`、`BaseLoading`、`BaseEmpty`、`BaseError`；改为使用 `el-button`、`el-dialog`、`el-skeleton`、`el-result`、`el-empty`。
3. **行内编辑**：`TaskDetailProps.vue` 中存在 `editingField` 状态，优先级使用 `el-select`，日期使用 `el-date-picker`，人天使用 `el-input-number`；保存调用 `patch('/tasks/{id}', { body })`。
4. **编辑权限**：`canEditTask` 和 `canEditCycle` 的计算逻辑与现有代码一致；非可编辑状态不渲染编辑图标（`v-if` 判断）。
5. **主按钮**：模板中只有一个 `type="primary"` 的 `el-button`，文案根据状态显示「开始」「提交验收」「通过」；无权限时 `v-if` 隐藏。
6. **更多菜单**：使用 `el-dropdown`，包含「更新进度」「标记阻塞」「取消任务」；「取消任务」使用 `type="danger"` 或 danger 文字样式。
7. **取消确认**：草稿/未开始调用 `confirmDanger`，不显示原因输入框；已开始使用 `el-dialog`，原因选填。
8. **无浏览器弹窗**：`grep -r "window\.\(prompt\|confirm\|alert\)" apps/web/src/views/TaskDetailView.vue` 无结果。
9. **测试通过**：`pnpm test apps/web/src/views/TaskDetailView.spec.ts` 全部通过，无 skip/only/todo。
10. **测试用例保留**：现有 6 个用例名全部保留，新增 4 个用例（草稿行内编辑、进行中无编辑图标、取消草稿走 confirmDanger、无 window.prompt/confirm）。
11. **文件数量**：改动文件不超过 3 个（TaskDetailView.vue、TaskDetailView.spec.ts、TaskDetailProps.vue），总改动行数不超过 600 行。
12. **样式规范**：所有颜色使用 CSS 变量（`var(--border)`、`var(--surface)`、`var(--accent)` 等），不写硬编码色值；卡片无阴影（`box-shadow: none` 或不设置 box-shadow）。