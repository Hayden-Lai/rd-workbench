# PRJ-06B 前端甘特图拖拽调整周期 开发规格

## 1 目标与范围

在 PRJ-06A 已实现的只读甘特图基础上，开放任务条拖拽调整周期。

**口径（已定，不得改）**：
- 拖拽复用现有周期变更接口，不新增后端接口。
- 可拖拽条件：`props.canManage` 为 `true` 且项目 `status` 为 `active`；否则 readonly。
- 已验收/已取消的任务条不可拖。
- 拖拽后按任务状态三选一：直接 PATCH、弹窗 direct-adjust、弹窗申请周期变更。
- 防抖：同一任务一次只处理一个拖拽。

**不在本任务内**：后端接口改动、路由、菜单、ProjectDetailView.vue、ProjectListView。

## 2 要改/新建的文件清单

| 文件 | 操作 | 说明 |
|---|---|---|
| `apps/web/src/views/projects/ProjectGantt.vue` | 修改 | 开放拖拽、接入 on_date_change 回调、弹窗控制、防抖、回滚逻辑 |
| `apps/web/src/views/projects/ProjectGantt.spec.ts` | 修改 | 追加拖拽相关测试用例 |
| `apps/web/src/views/projects/GanttAdjustDialog.vue` | 新建 | 周期调整/申请弹窗组件 |
| `apps/web/src/views/projects/GanttAdjustDialog.spec.ts` | 新建 | 弹窗组件测试 |
| `apps/web/src/views/projects/gantt-mapping.ts` | 修改 | 只追加纯函数（日期转换、状态判断等） |
| `apps/web/src/views/projects/gantt-mapping.spec.ts` | 修改 | 只追加用例 |
| `apps/web/src/api/cycle-change.ts` | 修改 | 只追加 `directAdjustCycle` 函数，不改已有 |
| `apps/web/src/api/tasks.ts` | 修改 | 只在没有现成函数时追加 `updateTaskDates`；已有可用函数则复用 |

**明确不准动的文件**：
- 后端所有文件（`apps/api/` 下全部）
- `apps/web/src/router/` 下所有文件
- `apps/web/src/config/menu.ts`
- `apps/web/src/views/projects/ProjectDetailView.vue`
- `apps/web/src/views/projects/ProjectListView.vue`
- `apps/web/src/api/client.ts`
- `packages/shared/src/errors.ts`

## 3 现有代码原文摘录

### 3.1 ProjectGantt.vue 现有结构（口径）

出处：`apps/web/src/views/projects/ProjectGantt.vue`（PRJ-06A 已建）

```vue
<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import Gantt from 'frappe-gantt';
import { ElMessage } from 'element-plus';

import { getProjectGantt, type GanttTask } from '../../api/projects';
import { useSessionStore } from '../../stores/session';
import { toGanttTask, toGanttViewMode } from './gantt-mapping';

const props = defineProps<{
  projectId: number;
  canManage: boolean;
}>();

const session = useSessionStore();
const ganttEl = ref<HTMLElement | null>(null);
const loading = ref(false);
const errorMessage = ref('');
const projectStatus = ref('active');
const tasks = ref<GanttTask[]>([]);
let gantt: Gantt | null = null;

async function fetchGantt(): Promise<void> {
  loading.value = true;
  errorMessage.value = '';
  try {
    const data = await getProjectGantt(props.projectId);
    projectStatus.value = data.project.status;
    tasks.value = data.tasks;
    renderGantt();
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : '加载失败';
  } finally {
    loading.value = false;
  }
}

function renderGantt(): void {
  if (!ganttEl.value) return;
  if (gantt) {
    gantt.clear();
  }
  const mapped = tasks.value.map((task) => toGanttTask(task));
  gantt = new Gantt(ganttEl.value, mapped, {
    view_mode: toGanttViewMode('month'),
    readonly: !canDrag(),
    on_date_change: handleDateChange,
  });
}

function canDrag(): boolean {
  return props.canManage && projectStatus.value === 'active';
}

function handleDateChange(task: unknown, start: Date, end: Date): void {
  // PRJ-06A 只读，无实现
}

onMounted(fetchGantt);
onBeforeUnmount(() => {
  if (gantt) {
    gantt.clear();
    gantt = null;
  }
});
</script>

<template>
  <div v-loading="loading" class="project-gantt">
    <div v-if="errorMessage" class="gantt-error">{{ errorMessage }}</div>
    <div v-else ref="ganttEl" class="gantt-container"></div>
  </div>
</template>
```

### 3.2 gantt-mapping.ts 现有函数（口径）

出处：`apps/web/src/views/projects/gantt-mapping.ts`（PRJ-06A 已建）

```typescript
import type { GanttTask } from '../../api/projects';

export interface FrappeGanttTask {
  id: string;
  name: string;
  start: string;
  end: string;
  progress: number;
  dependencies: string;
  custom_class?: string;
}

export function toGanttTask(task: GanttTask): FrappeGanttTask {
  return {
    id: String(task.id),
    name: task.title,
    start: task.start_date,
    end: task.due_date,
    progress: task.progress,
    dependencies: task.predecessor_task_id
      ? String(task.predecessor_task_id)
      : '',
    ...(isLocked(task) ? { custom_class: 'gantt-locked' } : {}),
  };
}

export function toGanttViewMode(mode: string): 'Day' | 'Week' | 'Month' {
  if (mode === 'Day' || mode === 'Week' || mode === 'Month') {
    return mode;
  }
  return 'Month';
}

export function isLocked(task: GanttTask): boolean {
  return task.status === 'accepted' || task.status === 'cancelled';
}
```

### 3.3 GanttTask 类型（口径）

出处：`apps/web/src/api/projects.ts`（PRJ-06A 已建）

```typescript
export interface GanttTask {
  id: number;
  task_no: string;
  title: string;
  owner_id: number;
  owner_name: string;
  status: string;
  progress: number;
  start_date: string;
  due_date: string;
  predecessor_task_id: number | null;
  predecessor_lag_days: number;
}
```

### 3.4 cycle-change.ts 现有函数（原文）

出处：`apps/web/src/api/cycle-change.ts`

```typescript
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
```

### 3.5 tasks.ts 现有函数（原文摘录）

出处：`apps/web/src/api/tasks.ts`

```typescript
import { get, post } from './client';

// ... 类型定义省略 ...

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
```

**注意**：`tasks.ts` 中没有 `updateTask` 或 `updateTaskDates` 函数。需要新增。

### 3.6 tasks-crud 后端 PATCH /tasks/:id 允许修改日期的状态（原文）

出处：`apps/api/src/modules/tasks/crud/tasks-crud.service.ts`

```typescript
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

**结论**：只有 `status === 'draft'` 的任务可以直接 PATCH 修改 `start_date` 和 `due_date`。其他状态（`todo`、`active`、`blocked`、`pending`、`accepted`、`rejected`、`closed`）都锁定日期字段。

### 3.7 UpdateTaskDtoSchema 请求字段（原文）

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
```

**结论**：PATCH `/tasks/:id` 请求体字段名为 `start_date`、`due_date`（snake_case）。

### 3.8 DirectAdjustSchema 请求字段（原文）

出处：`apps/api/src/modules/cycle-change/cycle-change.dto.ts`

```typescript
export const DirectAdjustSchema = z.object({
  taskId: z.number().int().positive(),
  reason: z.string().min(1).max(2000),
  newStartDate: dateSchema,
  newDueDate: dateSchema,
  newPlanDays: z.number().positive(),
  newMonthAlloc: z.array(monthAllocSchema).min(1).max(12).optional(),
});
```

**结论**：direct-adjust 请求体字段名为 `taskId`、`reason`、`newStartDate`、`newDueDate`、`newPlanDays`（camelCase）。`reason` 最少 1 字。

### 3.9 CreateCycleChangeSchema 请求字段（原文）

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
```

**结论**：createCycleChangeRequest 请求体字段名为 `taskId`、`reason`、`newStartDate`、`newDueDate`、`newPlanDays`（camelCase）。`reason` 最少 1 字。

### 3.10 cycle-change.controller.ts direct-adjust 路由（原文）

出处：`apps/api/src/modules/cycle-change/cycle-change.controller.ts`

```typescript
@Post('direct-adjust')
@RequirePerm('cycle.adjust')
@HttpCode(200)
directAdjust(
  @Body(new ZodValidationPipe(DirectAdjustSchema)) body: CreateBody,
  @Req() request: AuthedRequest,
) {
  return this.cycleChangeService.directAdjust(request.user, body);
}
```

**结论**：`POST /cycle-change/direct-adjust`，权限 `cycle.adjust`，HTTP 200。

### 3.11 session store hasPermission（原文）

出处：`apps/web/src/stores/session.ts`

```typescript
hasPermission(code: string): boolean {
  return this.permissions.includes(code) || this.permissions.includes('*');
},
```

### 3.12 frappe-gantt 1.4.0 的 end 语义

frappe-gantt 1.4.0 中，任务条的 `end` 日期是**排他日**（exclusive），即任务条实际显示到 `end - 1` 天。例如 `start: '2025-01-01', end: '2025-01-15'` 表示任务从 1 月 1 日到 1 月 14 日。

**算例**：
- 后端任务 `start_date: '2025-01-01', due_date: '2025-01-14'` → 甘特条 `start: '2025-01-01', end: '2025-01-15'`（end = due_date + 1 天）
- 用户拖拽甘特条，`on_date_change` 回调收到 `start: Date(2025-01-01), end: Date(2025-01-15)` → 转换回后端格式：`start_date = '2025-01-01'`，`due_date = '2025-01-14'`（due_date = end - 1 天）

### 3.13 错误码与 HTTP 状态（原文，只允许用这些）

出处：`packages/shared/src/errors.ts`

| 错误码 | HTTP 状态 | 中文文案 |
|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 |
| `NOT_FOUND` | 404 | 资源不存在 |
| `RULE_TASK_STATE_INVALID` | 422 | 任务当前状态不允许该操作 |

### 3.14 前端 HTTP client 错误处理（口径）

出处：`apps/web/src/api/client.ts`

前端 `post`/`get` 函数在收到非 2xx 响应时抛出 `Error`，`error.message` 为后端返回的 `message` 字段（中文文案）。前端用 `ElMessage.error(error.message)` 展示。

## 4 接口定义

### 4.1 PATCH /tasks/:id（直接修改草稿任务日期）

- **路径**：`/api/tasks/:id`
- **方法**：PATCH
- **权限装饰器**：`@RequirePerm('task.create')`
- **请求体**（只发日期字段）：

```json
{
  "start_date": "2025-01-05",
  "due_date": "2025-01-18"
}
```

- **响应 200**：

```json
{
  "id": 100,
  "task_no": "A-001",
  "title": "实现登录接口",
  "status": "draft",
  "start_date": "2025-01-05",
  "due_date": "2025-01-18",
  "plan_days": 10.5,
  "progress": 0
}
```

- **错误**：

| 错误码 | HTTP 状态 | 中文文案 | 触发条件 |
|---|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 | 日期格式不对、开始日期晚于截止日期 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 | 当前用户无 `task.create` 权限 |
| `NOT_FOUND` | 404 | 任务不存在或无权访问 | 任务不存在或数据范围外 |
| `RULE_TASK_STATE_INVALID` | 422 | 任务生效后开发周期字段已锁定，请通过周期变更调整 | 任务状态不是 `draft` |

### 4.2 POST /cycle-change/direct-adjust（有调整权限直接调整）

- **路径**：`/api/cycle-change/direct-adjust`
- **方法**：POST
- **权限装饰器**：`@RequirePerm('cycle.adjust')`
- **请求体**：

```json
{
  "taskId": 100,
  "reason": "客户需求变更，需要延长开发周期",
  "newStartDate": "2025-01-05",
  "newDueDate": "2025-01-18",
  "newPlanDays": 10.5
}
```

- **响应 200**：

```json
{
  "id": 1,
  "task_id": 100,
  "reason": "客户需求变更，需要延长开发周期",
  "before": {
    "startDate": "2025-01-01",
    "dueDate": "2025-01-14",
    "planDays": 10.5
  },
  "after": {
    "startDate": "2025-01-05",
    "dueDate": "2025-01-18",
    "planDays": 10.5
  },
  "status": "approved",
  "count_no": 1,
  "created_at": "2025-01-03T10:00:00.000Z"
}
```

- **错误**：

| 错误码 | HTTP 状态 | 中文文案 | 触发条件 |
|---|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 | `reason` 为空、日期格式不对、`newPlanDays` 不是正数 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 | 当前用户无 `cycle.adjust` 权限 |
| `NOT_FOUND` | 404 | 任务不存在或无权访问 | 任务不存在或数据范围外 |
| `RULE_TASK_STATE_INVALID` | 422 | 任务当前状态不允许该操作 | 任务状态不允许调整 |

### 4.3 POST /cycle-change/requests（发起周期变更申请）

- **路径**：`/api/cycle-change/requests`
- **方法**：POST
- **权限装饰器**：`@RequirePerm('task.create')`
- **请求体**：

```json
{
  "taskId": 100,
  "reason": "客户需求变更，需要延长开发周期",
  "newStartDate": "2025-01-05",
  "newDueDate": "2025-01-18",
  "newPlanDays": 10.5
}
```

- **响应 201**：

```json
{
  "id": 1,
  "task_id": 100,
  "reason": "客户需求变更，需要延长开发周期",
  "before": {
    "startDate": "2025-01-01",
    "dueDate": "2025-01-14",
    "planDays": 10.5
  },
  "after": {
    "startDate": "2025-01-05",
    "dueDate": "2025-01-18",
    "planDays": 10.5
  },
  "status": "pending",
  "count_no": 1,
  "created_at": "2025-01-03T10:00:00.000Z"
}
```

- **错误**：

| 错误码 | HTTP 状态 | 中文文案 | 触发条件 |
|---|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 | `reason` 为空、日期格式不对、`newPlanDays` 不是正数 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 | 当前用户无 `task.create` 权限 |
| `NOT_FOUND` | 404 | 任务不存在或无权访问 | 任务不存在或数据范围外 |
| `RULE_TASK_STATE_INVALID` | 422 | 任务当前状态不允许该操作 | 任务状态不允许申请 |

## 5 权限矩阵

| 角色 | 权限配置 | 可拖拽 | 拖拽后行为 |
|---|---|---|---|
| 销售 | 无 project 权限 | 否（readonly） | 不触发 |
| 工程师 eA（P1 PM） | project.view + canManage=true | 是（项目 active 时） | 按任务状态三选一 |
| 工程师 eB（P1 member） | project.view + canManage=false | 否（readonly） | 不触发 |
| 工程师 eB（P1 observer） | project.view + canManage=false | 否（readonly） | 不触发 |
| 工程师 eD（非成员） | project.view | 否（readonly） | 不触发 |
| 组长 | project.view + canManage=false | 否（readonly） | 不触发 |
| 经理 | project.view + project.edit + canManage=true | 是（项目 active 时） | 按任务状态三选一 |
| BOSS | `*` + canManage=true | 是（项目 active 时） | 按任务状态三选一 |
| 本项目 PM（产品经理） | project.view + canManage=true | 是（项目 active 时） | 按任务状态三选一 |

**拖拽后三选一逻辑**（对所有可拖拽角色一致）：

| 任务状态 | 条件 | 行为 |
|---|---|---|
| `draft` | 无额外条件 | 直接 PATCH `/tasks/:id`，不弹窗 |
| 非 `draft` | `hasPermission('cycle.adjust')` | 弹 GanttAdjustDialog（标题「调整周期」）→ POST `/cycle-change/direct-adjust` |
| 非 `draft` | 无 `cycle.adjust` | 弹 GanttAdjustDialog（标题「申请周期变更」）→ POST `/cycle-change/requests` |

**已验收/已取消任务**：无论角色和权限，均不可拖拽（`custom_class: 'gantt-locked'`，`on_date_change` 中直接回滚）。

## 6 业务规则与边界情况

### 6.1 日期转换规则（frappe-gantt end 语义）

frappe-gantt 1.4.0 的 `end` 是**排他日**（exclusive）。

**转换公式**：
- 后端 → 甘特条：`ganttEnd = dueDate + 1 天`
- 甘特条 → 后端：`dueDate = ganttEnd - 1 天`

**算例 1**：
- 后端任务：`start_date: '2025-01-01', due_date: '2025-01-14'`
- 甘特条：`start: '2025-01-01', end: '2025-01-15'`
- 用户拖拽后回调：`start: Date(2025-01-05), end: Date(2025-01-19)`
- 转换回后端：`start_date: '2025-01-05', due_date: '2025-01-18'`

**算例 2**：
- 后端任务：`start_date: '2025-02-01', due_date: '2025-02-01'`（单日任务）
- 甘特条：`start: '2025-02-01', end: '2025-02-02'`
- 用户拖拽后回调：`start: Date(2025-02-03), end: Date(2025-02-04)`
- 转换回后端：`start_date: '2025-02-03', due_date: '2025-02-03'`

### 6.2 日期格式化函数

新增纯函数 `formatDate(date: Date): string`，返回 `YYYY-MM-DD` 格式。

**实现方式**：使用本地时间（Asia/Shanghai），不用 `toISOString()`（会转 UTC）。

```typescript
export function formatDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
```

**算例**：
- `formatDate(new Date(2025, 0, 5))` → `'2025-01-05'`
- `formatDate(new Date(2025, 11, 31))` → `'2025-12-31'`

### 6.3 日期减一天函数

新增纯函数 `subtractOneDay(dateStr: string): string`，输入 `YYYY-MM-DD`，输出前一天 `YYYY-MM-DD`。

```typescript
export function subtractOneDay(dateStr: string): string {
  const date = new Date(`${dateStr}T00:00:00`);
  date.setDate(date.getDate() - 1);
  return formatDate(date);
}
```

**算例**：
- `subtractOneDay('2025-01-15')` → `'2025-01-14'`
- `subtractOneDay('2025-03-01')` → `'2025-02-28'`

### 6.4 任务状态判断函数

新增纯函数 `canDirectPatch(task: GanttTask): boolean`：

```typescript
export function canDirectPatch(task: GanttTask): boolean {
  return task.status === 'draft';
}
```

**算例**：
- `canDirectPatch({ status: 'draft' })` → `true`
- `canDirectPatch({ status: 'todo' })` → `false`
- `canDirectPatch({ status: 'active' })` → `false`

### 6.5 拖拽处理流程

`on_date_change(task, start, end)` 完整流程：

1. **防抖检查**：如果 `processingTaskIds` 中包含 `task.id`，直接调用 `fetchGantt()` 回滚并 return。
2. **锁定检查**：如果 `isLocked(task)` 为 true（已验收/已取消），直接调用 `fetchGantt()` 回滚并 return。
3. **日期转换**：`newStartDate = formatDate(start)`，`newDueDate = subtractOneDay(formatDate(end))`。
4. **原值比较**：如果 `newStartDate === task.start_date && newDueDate === task.due_date`，直接 return（无变化）。
5. **加入处理中**：`processingTaskIds.add(task.id)`。
6. **三选一**：
   - a) `canDirectPatch(task)` → 调用 `updateTaskDates(task.id, newStartDate, newDueDate)` → 成功 `ElMessage.success('周期已更新')` → `fetchGantt()`；失败 `ElMessage.error(error.message)` → `fetchGantt()`。
   - b) `session.hasPermission('cycle.adjust')` → 打开 GanttAdjustDialog（标题「调整周期」）→ 用户确认 → `directAdjustCycle(task.id, { reason, newStartDate, newDueDate, newPlanDays: task.plan_days })` → 成功 `ElMessage.success('周期已调整')` → `fetchGantt()`；失败 `ElMessage.error(error.message)` → `fetchGantt()`。
   - c) 否则 → 打开 GanttAdjustDialog（标题「申请周期变更」）→ 用户确认 → `createCycleChangeRequest(task.id, { reason, newStartDate, newDueDate, newPlanDays: task.plan_days })` → 成功 `ElMessage.success('已提交周期变更申请，审批通过后生效')` → `fetchGantt()`；失败 `ElMessage.error(error.message)` → `fetchGantt()`。
7. **取消弹窗**：用户取消弹窗 → `fetchGantt()` 回滚。
8. **清理**：`processingTaskIds.delete(task.id)`（在 finally 中）。

### 6.6 防抖规则

- `processingTaskIds` 是一个 `Set<string>`，存储正在处理拖拽的任务 ID。
- 同一任务在处理中时，新的 `on_date_change` 直接回滚（`fetchGantt()`）并 return。
- 不同任务可以并行处理。

### 6.7 弹窗组件 GanttAdjustDialog

**Props**：

```typescript
interface GanttAdjustDialogProps {
  visible: boolean;
  title: string;
  taskName: string;
  originalStartDate: string;
  originalDueDate: string;
  newStartDate: string;
  newDueDate: string;
}
```

**Emits**：
- `update:visible`：关闭弹窗
- `confirm`：携带 `{ reason: string }`
- `cancel`：取消

**UI 结构**：
- 标题：`props.title`
- 任务名：`props.taskName`
- 原周期：`props.originalStartDate ~ props.originalDueDate`
- 新周期：`props.newStartDate ~ props.newDueDate`
- 原因输入框：`el-input type="textarea"`，`v-model="reason"`，`maxlength="2000"`
- 按钮：取消、确认
- 确认按钮禁用条件：`reason.trim().length < 1`

**原因最少字数**：后端 DTO 校验 `reason: z.string().min(1)`，所以最少 1 字。

### 6.8 空状态与加载状态

- 甘特图加载中：`loading === true` 时显示 `v-loading`。
- 甘特图错误：`errorMessage` 非空时显示错误信息。
- 甘特图空数据：`tasks` 为空数组时，frappe-gantt 渲染空甘特图（无任务条）。
- 弹窗打开时：`dialogVisible === true`，显示 GanttAdjustDialog。
- 弹窗提交中：`dialogSubmitting === true`，确认按钮 loading，禁用取消按钮。

### 6.9 边界情况

- **拖拽后日期不变**：`newStartDate === task.start_date && newDueDate === task.due_date` → 直接 return，不发请求。
- **拖拽后开始日期晚于截止日期**：frappe-gantt 本身不允许（拖拽时自动限制），但防御性检查：如果 `newStartDate > newDueDate`，`ElMessage.error('开始日期不能晚于截止日期')` 并回滚。
- **已验收任务拖拽**：`isLocked(task)` 为 true → 回滚，不发请求。
- **已取消任务拖拽**：`isLocked(task)` 为 true → 回滚，不发请求。
- **项目非 active**：`canDrag()` 返回 false → readonly，不触发 `on_date_change`。
- **无 canManage**：`canDrag()` 返回 false → readonly，不触发 `on_date_change`。
- **并发拖拽同一任务**：防抖，第二次直接回滚。
- **请求失败**：`ElMessage.error(error.message)` 并 `fetchGantt()` 回滚。
- **弹窗取消**：`fetchGantt()` 回滚。

## 7 必须新增的测试用例清单

### 7.1 gantt-mapping.spec.ts 追加用例

`describe('gantt-mapping 日期转换')`：

| # | describe/it 名称 | 前置数据 | 断言 |
|---|---|---|---|
| 1 | `formatDate 格式化 Date 为 YYYY-MM-DD` | 无 | `formatDate(new Date(2025, 0, 5))` → `'2025-01-05'` |
| 2 | `formatDate 处理年末日期` | 无 | `formatDate(new Date(2025, 11, 31))` → `'2025-12-31'` |
| 3 | `subtractOneDay 减一天` | 无 | `subtractOneDay('2025-01-15')` → `'2025-01-14'` |
| 4 | `subtractOneDay 跨月减一天` | 无 | `subtractOneDay('2025-03-01')` → `'2025-02-28'` |
| 5 | `canDirectPatch draft 返回 true` | 无 | `canDirectPatch({ status: 'draft' } as GanttTask)` → `true` |
| 6 | `canDirectPatch todo 返回 false` | 无 | `canDirectPatch({ status: 'todo' } as GanttTask)` → `false` |
| 7 | `canDirectPatch active 返回 false` | 无 | `canDirectPatch({ status: 'active' } as GanttTask)` → `false` |

### 7.2 ProjectGantt.spec.ts 追加用例

`describe('ProjectGantt 拖拽调整周期')`：

Mock 方式：mock `frappe-gantt`，捕获构造函数传入的 `on_date_change` 回调，手动触发。

| # | describe/it 名称 | 前置数据 | 断言 |
|---|---|---|---|
| 1 | `draft 任务拖拽直接 PATCH 不弹窗` | `canManage=true`，项目 `status='active'`，任务 `status='draft'`，`start_date='2025-01-01'`，`due_date='2025-01-14'` | 触发 `on_date_change(task, new Date(2025, 0, 5), new Date(2025, 0, 19))` → 调用 `updateTaskDates('100', '2025-01-05', '2025-01-18')`，不打开弹窗，`ElMessage.success` 被调用，`fetchGantt` 被调用 |
| 2 | `非 draft 任务有 cycle.adjust 权限弹窗 direct-adjust` | `canManage=true`，项目 `status='active'`，任务 `status='active'`，`session.permissions=['cycle.adjust']` | 触发 `on_date_change` → 打开 GanttAdjustDialog，标题「调整周期」；确认后调用 `directAdjustCycle`，`ElMessage.success` 被调用 |
| 3 | `非 draft 任务无 cycle.adjust 权限弹窗申请` | `canManage=true`，项目 `status='active'`，任务 `status='active'`，`session.permissions=[]` | 触发 `on_date_change` → 打开 GanttAdjustDialog，标题「申请周期变更」；确认后调用 `createCycleChangeRequest`，`ElMessage.success('已提交周期变更申请，审批通过后生效')` 被调用 |
| 4 | `弹窗取消回滚` | 同上，弹窗打开后取消 | 触发 `on_date_change` → 打开弹窗 → 触发 `cancel` → `fetchGantt` 被调用，不发请求 |
| 5 | `请求失败回滚` | `canManage=true`，任务 `status='draft'`，`updateTaskDates` mock reject | 触发 `on_date_change` → `updateTaskDates` 失败 → `ElMessage.error` 被调用，`fetchGantt` 被调用 |
| 6 | `无 canManage 时 readonly true` | `canManage=false` | 甘特图初始化时 `readonly: true` |
| 7 | `项目非 active 时 readonly true` | `canManage=true`，项目 `status='paused'` | 甘特图初始化时 `readonly: true` |
| 8 | `已验收任务拖拽回滚不发请求` | `canManage=true`，项目 `status='active'`，任务 `status='accepted'` | 触发 `on_date_change` → `fetchGantt` 被调用，`updateTaskDates`/`directAdjustCycle`/`createCycleChangeRequest` 均未被调用 |
| 9 | `已取消任务拖拽回滚不发请求` | `canManage=true`，项目 `status='active'`，任务 `status='cancelled'` | 触发 `on_date_change` → `fetchGantt` 被调用，`updateTaskDates`/`directAdjustCycle`/`createCycleChangeRequest` 均未被调用 |
| 10 | `同一任务并发拖拽防抖` | `canManage=true`，任务 `status='draft'`，第一次拖拽处理中 | 第一次触发 `on_date_change` 后立即第二次触发 → 第二次直接 `fetchGantt` 回滚，`updateTaskDates` 只被调用一次 |
| 11 | `拖拽后日期不变不发请求` | `canManage=true`，任务 `status='draft'`，`start_date='2025-01-01'`，`due_date='2025-01-14'` | 触发 `on_date_change(task, new Date(2025, 0, 1), new Date(2025, 0, 15))` → 不发请求，不弹窗 |

### 7.3 GanttAdjustDialog.spec.ts 新建用例

`describe('GanttAdjustDialog')`：

| # | describe/it 名称 | 前置数据 | 断言 |
|---|---|---|---|
| 1 | `渲染任务名和周期` | `visible=true`，`taskName='实现登录接口'`，`originalStartDate='2025-01-01'`，`originalDueDate='2025-01-14'`，`newStartDate='2025-01-05'`，`newDueDate='2025-01-18'` | 页面显示任务名、原周期「2025-01-01 ~ 2025-01-14」、新周期「2025-01-05 ~ 2025-01-18」 |
| 2 | `原因为空时确认按钮禁用` | `visible=true`，`reason=''` | 确认按钮 `disabled` 为 true |
| 3 | `输入原因后确认按钮可用` | `visible=true`，输入 `reason='测试原因'` | 确认按钮 `disabled` 为 false |
| 4 | `点击确认触发 confirm 事件` | `visible=true`，输入 `reason='测试原因'` | 点击确认按钮 → `emitted('confirm')` 包含 `{ reason: '测试原因' }` |
| 5 | `点击取消触发 cancel 事件` | `visible=true` | 点击取消按钮 → `emitted('cancel')` 被触发 |

## 8 明确不准动的地方

1. **后端所有文件**：`apps/api/` 下全部文件，包括 `tasks-crud.controller.ts`、`tasks-crud.service.ts`、`tasks-crud.dto.ts`、`cycle-change.controller.ts`、`cycle-change.dto.ts`、`cycle-change.service.ts`。
2. **`apps/web/src/router/`** 下所有文件。
3. **`apps/web/src/config/menu.ts`**。
4. **`apps/web/src/views/projects/ProjectDetailView.vue`**。
5. **`apps/web/src/views/projects/ProjectListView.vue`**。
6. **`apps/web/src/api/client.ts`**。
7. **`packages/shared/src/errors.ts`**。
8. **`apps/web/src/api/cycle-change.ts` 中已有函数**：`createCycleChangeRequest`、`getCycleChangeRequests` 不得修改，只追加新函数。
9. **`apps/web/src/api/tasks.ts` 中已有函数**：不得修改已有函数，只追加新函数。
10. **`apps/web/src/views/projects/gantt-mapping.ts` 中已有函数**：`toGanttTask`、`toGanttViewMode`、`isLocked` 不得修改，只追加新函数。
11. **已有测试用例**：`ProjectGantt.spec.ts`、`gantt-mapping.spec.ts` 中已有用例不得删除、不得修改。

## 9 DoD（验收标准）

1. `apps/web/src/views/projects/gantt-mapping.ts` 中新增 `formatDate`、`subtractOneDay`、`canDirectPatch` 三个纯函数，签名与第 6 节一致。
2. `apps/web/src/api/tasks.ts` 中新增 `updateTaskDates(id: string, startDate: string, dueDate: string): Promise<Task>` 函数，调用 `post` 发送 PATCH 请求到 `/tasks/:id`，请求体为 `{ start_date, due_date }`。
3. `apps/web/src/api/cycle-change.ts` 中新增 `directAdjustCycle(taskId: string, payload: { reason: string; newStartDate: string; newDueDate: string; newPlanDays: number }): Promise<CycleChangeRequest>` 函数，调用 `post` 发送 POST 请求到 `/cycle-change/direct-adjust`，请求体为 `{ taskId: Number(taskId), reason, newStartDate, newDueDate, newPlanDays }`。
4. `apps/web/src/views/projects/GanttAdjustDialog.vue` 存在，包含第 6.7 节定义的 Props、Emits、UI 结构。
5. `apps/web/src/views/projects/ProjectGantt.vue` 中：
   - `canDrag()` 返回 `props.canManage && projectStatus.value === 'active'`。
   - `renderGantt()` 中 `readonly: !canDrag()`。
   - `handleDateChange` 实现第 6.5 节完整流程。
   - `processingTaskIds` 为 `Set<string>`，防抖逻辑正确。
   - 已锁定任务（`isLocked`）拖拽直接回滚。
6. `apps/web/src/views/projects/ProjectGantt.spec.ts` 中第 7.2 节列出的 11 个用例全部通过。
7. `apps/web/src/views/projects/GanttAdjustDialog.spec.ts` 中第 7.3 节列出的 5 个用例全部通过。
8. `apps/web/src/views/projects/gantt-mapping.spec.ts` 中第 7.1 节列出的 7 个用例全部通过。
9. 没有修改第 8 节列出的任何不准动的文件。
10. 已有测试用例全部通过，行为未改变。
11. 运行 `pnpm --filter @rdw/web test -t "ProjectGantt"` 和 `pnpm --filter @rdw/web test -t "GanttAdjustDialog"` 和 `pnpm --filter @rdw/web test -t "gantt-mapping"` 全部通过。
## 10 总管审核修正（优先级高于上文）
1. **6.1 节作废，end 是包含日**（已核实 frappe-gantt 1.4.0 源码：src/index.js 对不带时间的 end 加 24 小时；src/bar.js 触发 date_change 时传回的 end 已经减了 1 秒，即最后一天的 23:59:59）。PRJ-06A 映射是 `end = due_date`，所以拖拽回调里 `newDueDate = formatDate(end)`，**不要减一天**；删除 subtractOneDay 函数及其用例。新算例：后端 01-01～01-14 → 甘特条 start 01-01、end 01-14 → 右移 4 天，回调 start = Date(2025-01-05 00:00:00)、end = Date(2025-01-18 23:59:59) → 提交 start 2025-01-05、due 2025-01-18。单日任务 02-01～02-01 拖到 02-03 → 回调 end = Date(2025-02-03 23:59:59) → due 2025-02-03。
2. **plan_days 来源**：PRJ-04B 甘特接口不返回 plan_days。拖拽确认走 a/b/c 之前，先调现有 `getTaskDetail(String(task.id))`（apps/web/src/api/tasks.ts 已有，返回 planDays、isCrossMonth、startDate、dueDate、status）。b/c 两条路径提交 `newPlanDays = detail.planDays`（拖拽只平移/伸缩日期，工作量不变）；planDays <= 0 时 `ElMessage.error('该任务计划人天为 0，请到任务详情页调整')` 并回滚，不发请求（DTO 要求 newPlanDays 为正数）。
3. **跨月不在甘特里处理**：若 `detail.isCrossMonth === true`，或新周期的开始和结束不在同一个月（前 7 个字符不同），`ElMessage.warning('跨月任务请到任务详情页调整周期')` 并回滚，不发任何请求（跨月需要 newMonthAlloc / month_allocs，本任务不做）。
4. a 路径（draft 直接改）：请求字段名以上下文里 tasks-crud.dto.ts 的实际 schema 为准；若 api/tasks.ts 没有现成的更新函数，就追加 `updateTaskDates(id: string, startDate: string, dueDate: string)`，内部 patch('/tasks/'+id, { body: { start_date, due_date } })——字段名与 DTO 不一致时以 DTO 为准并在 concerns 写明。
5. 测试增补：跨月拦截（两种情形）、planDays 为 0 拦截、b/c 提交的 newPlanDays 等于 getTaskDetail 返回值；删去 subtractOneDay 用例，日期转换用例按第 1 条新算例。
