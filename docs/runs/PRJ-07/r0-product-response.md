# PRJ-07 第 0 轮 product 原始回复（2026-12-15 16:05:07 北京时间）

# PRJ-07 前端：新建任务选择所属项目、任务详情显示所属项目 开发规格

## 1 目标与范围

本任务只做前端两个页面的改动：

1. **NewTaskView.vue**：新建任务时，当所选工作类型的类别为 A 时，显示「所属项目（可选）」下拉框。选项来自 `GET /projects/options`（PRJ-02C 已提供），用户可选择「不挂项目」或某个项目。提交时把选中的 `project_id` 传给 `POST /tasks`。
2. **TaskDetailView.vue**：任务详情页，当任务有 `projectId` 时，在属性栏显示「所属项目」一行，内容为链接到 `/projects/:id`，显示「编号 名称」。

**不在本任务内**：后端接口改动、路由改动、菜单改动、projects 目录下的视图文件改动。

**权限口径（不得改）**：
- 新建任务页：只有当前用户有 `project.view` 权限时才请求 `GET /projects/options`；无权限或请求失败则不显示「所属项目」下拉，但不阻塞建任务。
- 任务详情页：`task.projectId` 非空时显示「所属项目」行；获取项目名称失败（404/403）时显示「项目 #id」，不报错。

**错误码**：本任务不新增错误码，前端只展示后端返回的 `message`。

---

## 2 要改/新建的文件清单

| 文件 | 操作 | 说明 |
|---|---|---|
| `apps/web/src/api/projects.ts` | 修改 | 追加 `listProjectOptions` 函数与 `ProjectOption` 类型 |
| `apps/web/src/api/tasks.ts` | 修改 | `CreateTaskInput` 追加可选 `projectId?: number \| null`；`createTask` 原样透传；`TaskDetail`/`Task` 的映射里追加 `projectId: string \| null` 字段 |
| `apps/web/src/views/NewTaskView.vue` | 修改 | 加「所属项目」下拉，A 类显示，非 A 类隐藏并清空选择 |
| `apps/web/src/views/NewTaskView.spec.ts` | 修改 | 只追加用例，不改已有用例 |
| `apps/web/src/views/TaskDetailView.vue` | 修改 | 加「所属项目」信息行 |
| `apps/web/src/views/TaskDetailView.spec.ts` | 修改 | 只追加用例，不改已有用例 |

**明确不准动的文件**：
- 后端所有文件（`apps/api/` 下所有文件）
- `apps/web/src/router/` 下所有文件
- `apps/web/src/config/menu.ts`
- `apps/web/src/views/projects/` 下所有文件
- `apps/web/src/api/client.ts`
- `apps/web/src/stores/session.ts`
- `apps/web/src/components/` 下所有文件

---

## 3 现有代码原文摘录

### 3.1 apps/web/src/api/tasks.ts（原文，本任务要改）

```typescript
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
```

### 3.2 apps/web/src/views/NewTaskView.vue 关键片段（原文）

**script 部分关键变量与函数**：

```typescript
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import BaseButton from '../components/base/BaseButton.vue';
import BaseEmpty from '../components/base/BaseEmpty.vue';
import BaseError from '../components/base/BaseError.vue';
import BaseLoading from '../components/base/BaseLoading.vue';
import DateRangePicker from '../components/form/DateRangePicker.vue';
import FormInput from '../components/form/FormInput.vue';
import FormSelect from '../components/form/FormSelect.vue';
import FormTextarea from '../components/form/FormTextarea.vue';
import DodEditor, { type DodItem } from '../components/tasks/DodEditor.vue';
import MonthAlloc, { type MonthAllocItem } from '../components/tasks/MonthAlloc.vue';
import { ApiError } from '../api/client';
import { createTask, listOwnerOptions, type TaskOwnerOption } from '../api/tasks';
import { listWorkTypeOptions, type WorkType } from '../api/work-types';
import { useSessionStore } from '../stores/session';

const router = useRouter();
const sessionStore = useSessionStore();

const title = ref('');
const workTypeCode = ref('');
const priority = ref('P2');
const ownerId = ref<number | ''>('');
const startDate = ref('');
const dueDate = ref('');
const planDays = ref(1);
const description = ref('');
const dod = ref<DodItem[]>([]);
const allocs = ref<MonthAllocItem[]>([]);

const workTypes = ref<WorkType[]>([]);
const ownerOptions = ref<TaskOwnerOption[]>([]);
const typesLoading = ref(true);
const typesError = ref('');
const ownersLoading = ref(true);
const ownersError = ref('');
const forbidden = ref(false);
const submitting = ref(false);
const submitError = ref('');

const selectedType = computed(
  () => workTypes.value.find((item) => item.code === workTypeCode.value) ?? null,
);

function onTypeChange(value: string | number): void {
  workTypeCode.value = String(value);
  const type = selectedType.value;
  if (!type) return;
  planDays.value = type.defaultDays;
  dod.value = type.dodTemplate.map((item) => ({ ...item }));
}

async function submit(): Promise<void> {
  if (!canSubmit.value || !selectedType.value) return;
  const ownerIdValue = ownerId.value;
  if (ownerIdValue === '') {
    submitError.value = '请选择负责人';
    return;
  }
  submitting.value = true;
  submitError.value = '';
  try {
    const task = await createTask({
      title: title.value.trim(),
      category: selectedType.value.category,
      workTypeCode: selectedType.value.code,
      priority: priority.value,
      ownerId: ownerIdValue,
      startDate: startDate.value,
      dueDate: dueDate.value,
      planDays: Number(planDays.value),
      dod: dod.value,
      isCrossMonth: isCrossMonth.value,
      ...(isCrossMonth.value ? { monthAllocs: allocs.value } : {}),
    });
    await router.push(`/tasks/${task.id}`);
  } catch (cause) {
    submitError.value = messageOf(cause);
  } finally {
    submitting.value = false;
  }
}
```

**template 部分关键片段**：

```html
<div class="new-task-grid">
  <FormInput v-model="title" label="任务标题" required placeholder="请输入任务标题" />
  <FormSelect
    :model-value="workTypeCode"
    label="工作类型"
    required
    :options="workTypes.map((item) => ({ value: item.code, label: `${item.name}（${item.code}）` }))"
    @update:model-value="onTypeChange"
  />
  <FormSelect v-model="priority" label="优先级" required :options="priorityOptions" />
  <FormSelect
    :model-value="ownerId"
    label="负责人"
    required
    :options="ownerOptions.map((item) => ({ value: item.id, label: ownerLabel(item) }))"
    @update:model-value="onOwnerChange"
  />
  <DateRangePicker
    :start="startDate"
    :end="dueDate"
    required
    @update:start="onStartDateChange"
    @update:end="onEndDateChange"
  />
  <FormInput
    :model-value="String(planDays)"
    type="number"
    label="计划人天"
    required
    @update:model-value="planDays = Number($event)"
  />
</div>
```

### 3.3 apps/web/src/views/TaskDetailView.vue 关键片段（原文）

**script 部分关键 import 与变量**：

```typescript
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import BaseEmpty from '../components/base/BaseEmpty.vue';
import BaseError from '../components/base/BaseError.vue';
import BaseLoading from '../components/base/BaseLoading.vue';
import BaseModal from '../components/base/BaseModal.vue';
import BaseButton from '../components/base/BaseButton.vue';
import { type CrossMonthSummary } from '../components/tasks/TaskHeader.vue';
import StatusActions from '../components/tasks/StatusActions.vue';
import EvidencePanel from '../components/tasks/EvidencePanel.vue';
import { ApiError, get, patch } from '../api/client';
import {
  blockTask as blockTaskApi,
  getTaskDetail,
  listOwnerOptions,
  transitionTask,
  updateProgress as updateProgressApi,
  type TaskDetail,
} from '../api/tasks';
import { getEvidence, type Evidence } from '../api/evidence';
import { useSessionStore } from '../stores/session';

const route = useRoute();
const router = useRouter();
const sessionStore = useSessionStore();

const task = ref<TaskDetail | null>(null);
const evidence = ref<Evidence[]>([]);
const loading = ref(true);
const error = ref('');
const notFound = ref(false);
const actionError = ref('');
const submitting = ref(false);
```

**template 属性栏关键片段**：

```html
<aside class="td-side" aria-label="任务属性">
  <h2 class="td-side-title">属性</h2>
  <p v-if="canEditTask" class="td-side-hint">
    {{ canEditCycle ? '草稿任务：点击属性即可修改' : '未开始任务：可修改标题和优先级' }}
  </p>

  <div class="td-prop">
    <span class="td-prop-label">状态</span>
    <span class="td-prop-value"><span class="td-dot" :data-status="task.status" aria-hidden="true"></span>{{ statusText(task.status) }}</span>
  </div>

  <div class="td-prop">
    <span class="td-prop-label">负责人</span>
    <span class="td-prop-value">{{ ownerLabel }}</span>
  </div>

  <!-- 优先级、起始日期、截止日期、计划人天、类别、工作类型、固定积分、进度、跨月等属性行 -->
</aside>
```

### 3.4 apps/web/src/views/NewTaskView.spec.ts 关键片段（原文）

```typescript
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';

const { pushMock } = vi.hoisted(() => ({ pushMock: vi.fn() }));

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: pushMock, back: vi.fn() }),
}));
vi.mock('../api/work-types', () => ({
  listWorkTypeOptions: vi.fn(),
}));
vi.mock('../api/tasks', () => ({
  createTask: vi.fn(),
  listOwnerOptions: vi.fn(),
}));

import NewTaskView from './NewTaskView.vue';
import DateRangePicker from '../components/form/DateRangePicker.vue';
import { listWorkTypeOptions } from '../api/work-types';
import { createTask, listOwnerOptions } from '../api/tasks';
import { useSessionStore } from '../stores/session';

const mockedTypes = vi.mocked(listWorkTypeOptions);
const mockedCreate = vi.mocked(createTask);
const mockedOwnerOptions = vi.mocked(listOwnerOptions);

const WORK_TYPES = [
  {
    id: 1,
    code: 'A_S',
    name: '开发',
    category: 'A',
    fixedPoints: 7,
    defaultDays: 5,
    acceptMode: 'full',
    dodTemplate: [{ deliverable: '代码', criteria: '评审通过', evidenceReq: 'PR' }],
  },
  {
    id: 2,
    code: 'B_S',
    name: '支持',
    category: 'B',
    fixedPoints: 7,
    defaultDays: 2,
    acceptMode: 'sample',
    dodTemplate: [],
  },
];

const OWNER_OPTIONS = [
  { id: 7, displayName: '爱丽丝', orgUnitName: null, roles: ['engineer'] },
  { id: 8, displayName: '鲍勃', orgUnitName: null, roles: ['engineer'] },
];

function mountView() {
  const pinia = createPinia();
  setActivePinia(pinia);
  const session = useSessionStore();
  session.user = {
    id: 7,
    username: 'alice',
    displayName: '爱丽丝',
    mustChangePassword: false,
  };
  session.permissions = ['task.create', 'mywork.view'];
  return mount(NewTaskView, { global: { plugins: [pinia] } });
}
```

### 3.5 apps/web/src/views/TaskDetailView.spec.ts 关键片段（原文）

```typescript
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import TaskDetailView from './TaskDetailView.vue';
import { useSessionStore } from '../stores/session';
import { getTaskDetail, transitionTask } from '../api/tasks';
import type { TaskDetail } from '../api/tasks';
import { getEvidence, submitEvidence } from '../api/evidence';
import type { Evidence } from '../api/evidence';

vi.mock('../api/tasks', () => ({
  getTaskDetail: vi.fn(),
  transitionTask: vi.fn(),
  updateProgress: vi.fn(),
  blockTask: vi.fn(),
  listMyTasks: vi.fn(),
  getTask: vi.fn(),
  unblockTask: vi.fn(),
  submitForAcceptance: vi.fn(),
  listOwnerOptions: vi.fn(),
  createTask: vi.fn(),
}));

vi.mock('../api/evidence', () => ({
  getEvidence: vi.fn(),
  submitEvidence: vi.fn(),
  updateEvidence: vi.fn(),
}));

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { id: '9' } }),
  useRouter: () => ({ back: vi.fn() }),
}));

function makeTask(overrides: Partial<TaskDetail> = {}): TaskDetail {
  return {
    id: 9,
    taskNo: 'T-009',
    title: '测试任务',
    status: 'draft',
    priority: 'P2',
    dueDate: '2026-12-20',
    progress: 0,
    category: 'A',
    planDays: 2,
    ownerName: '负责人',
    periodMonth: '2026-12',
    ownerId: 1,
    startDate: '2026-12-01',
    fixedPoints: 10,
    isCrossMonth: false,
    ...overrides,
  };
}

function mountView(task: TaskDetail, permissions: string[], userId = 1) {
  const pinia = createPinia();
  setActivePinia(pinia);
  const session = useSessionStore();
  session.$patch({
    user: {
      id: userId,
      username: 'u1',
      displayName: '测试用户',
      mustChangePassword: false,
    },
    roles: [],
    permissions,
    scopes: {},
  });
  return mount(TaskDetailView, {
    global: {
      plugins: [pinia],
      stubs: {
        RouterLink: { template: '<a><slot /></a>' },
        TaskHeader: {
          props: { status: { type: String, default: '' } },
          template:
            '<div data-test="task-status">{{ status === "pending" ? "待验收" : status }}</div>',
        },
        BaseLoading: true,
        BaseEmpty: true,
        BaseError: true,
      },
    },
  });
}
```

### 3.6 apps/web/src/api/client.ts 关键函数签名（原文）

```typescript
export function get<T>(path: string, options?: RequestOptions): Promise<T> {
  return request<T>('GET', path, options);
}

export function post<T>(path: string, options?: RequestOptions): Promise<T> {
  return request<T>('POST', path, options);
}

export function patch<T>(path: string, options?: RequestOptions): Promise<T> {
  return request<T>('PATCH', path, options);
}

export class ApiError extends Error {
  readonly code: string;
  readonly status: number;
  readonly details: Record<string, unknown> | undefined;
  readonly requestId: string | undefined;
  // ...
}
```

### 3.7 apps/web/src/stores/session.ts 关键方法（原文，本任务要调用）

```typescript
// sessionStore.hasPermission 方法用于判断当前用户是否有某权限
hasPermission(code: string): boolean {
  return this.permissions.includes(code) || this.permissions.includes('*');
}
```

### 3.8 PRJ-02C 规格 4.2 GET /projects/options 响应（原文）

```json
{
  "items": [
    { "id": 1, "code": "PRJ-001", "name": "研发工作台" },
    { "id": 2, "code": "PRJ-002", "name": "网关项目" }
  ]
}
```

### 3.9 PRJ-04A 规格 POST /tasks 请求体（原文，project_id 字段）

```json
{
  "title": "实现登录接口",
  "category": "A",
  "work_type_code": "WT_LOGIN",
  "priority": "P1",
  "owner_id": 11,
  "start_date": "2099-01-01",
  "due_date": "2099-01-10",
  "plan_days": 5,
  "dod": [{ "name": "交付", "criteria": "测试通过", "evidence": "测试报告" }],
  "project_id": 1
}
```

---

## 4 接口定义

本任务不新增后端接口，只调用已有接口。

### 4.1 GET /projects/options（已有，PRJ-02C 提供）

- **路径**：`/api/projects/options`
- **方法**：GET
- **权限**：需要 `project.view` 权限，无权限返回 403
- **响应 200**：

```json
{
  "items": [
    { "id": 1, "code": "PRJ-001", "name": "研发工作台" },
    { "id": 2, "code": "PRJ-002", "name": "网关项目" }
  ]
}
```

- **错误**：

| 错误码 | HTTP 状态 | 中文文案 | 触发条件 |
|---|---|---|---|
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 | 当前用户无 `project.view` 权限 |

### 4.2 GET /projects/:id（已有，PRJ-02A 提供）

- **路径**：`/api/projects/:id`
- **方法**：GET
- **权限**：需要 `project.view` 权限，无权限返回 403；项目不可见返回 404
- **响应 200**（本任务只用 `code` 和 `name` 字段）：

```json
{
  "id": 1,
  "code": "PRJ-001",
  "name": "研发工作台",
  "status": "active",
  "pm_id": 10,
  "pm_name": "张三"
}
```

- **错误**：

| 错误码 | HTTP 状态 | 中文文案 | 触发条件 |
|---|---|---|---|
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 | 当前用户无 `project.view` 权限 |
| `NOT_FOUND` | 404 | 项目不存在 | 项目不存在、已软删、或当前用户不可见 |

### 4.3 POST /tasks（已有，PRJ-04A 已加 project_id 校验）

- **路径**：`/api/tasks`
- **方法**：POST
- **请求体**（本任务只关注 `project_id` 字段）：

```json
{
  "title": "实现登录接口",
  "category": "A",
  "work_type_code": "WT_LOGIN",
  "priority": "P1",
  "owner_id": 11,
  "start_date": "2099-01-01",
  "due_date": "2099-01-10",
  "plan_days": 5,
  "dod": [{ "name": "交付", "criteria": "测试通过", "evidence": "测试报告" }],
  "project_id": 1
}
```

- **错误**（本任务前端直接展示后端 `message`，不映射）：

| 错误码 | HTTP 状态 | 中文文案（后端返回） |
|---|---|---|
| `VALIDATION_FAILED` | 400 | 所属项目不存在 / 只有 A 类任务可以归属项目 / 负责人必须是项目成员 |
| `PERM_FORBIDDEN` | 403 | 没有权限给这个项目建任务 |
| `RULE_TASK_STATE_INVALID` | 422 | 项目不是进行中，不能新增或修改项目任务 / 项目任务已达 50 个上限 |

---

## 5 权限矩阵

| 角色 | 权限配置 | NewTaskView 是否请求 /projects/options | NewTaskView 是否显示「所属项目」下拉 | TaskDetailView 是否显示「所属项目」行 |
|---|---|---|---|---|
| 销售 | 无 project.view | 不发请求 | 不显示 | 显示（如果 task.projectId 非空，getProject 失败显示「项目 #id」） |
| 工程师（有 project.view） | project.view | 发请求 | 显示（A 类时） | 显示（如果 task.projectId 非空） |
| 工程师（无 project.view） | 无 project.view | 不发请求 | 不显示 | 显示（如果 task.projectId 非空，getProject 失败显示「项目 #id」） |
| 组长 | project.view | 发请求 | 显示（A 类时） | 显示（如果 task.projectId 非空） |
| 经理 | project.view + project.edit | 发请求 | 显示（A 类时） | 显示（如果 task.projectId 非空） |
| BOSS | `*` | 发请求 | 显示（A 类时） | 显示（如果 task.projectId 非空） |
| 本项目 PM | project.view + project.edit | 发请求 | 显示（A 类时） | 显示（如果 task.projectId 非空） |

**说明**：
- NewTaskView 判断权限用 `sessionStore.hasPermission('project.view')`。
- 请求失败（403 或其他错误）时不显示下拉，但不阻塞建任务。
- TaskDetailView 不判断权限，只要 `task.projectId` 非空就显示「所属项目」行；获取项目名称失败时降级显示「项目 #id」。

---

## 6 业务规则与边界情况

### 6.1 NewTaskView「所属项目」下拉显示条件

**显示条件（全部满足）**：
1. `sessionStore.hasPermission('project.view')` 为 true
2. `selectedType.value?.category === 'A'`（类别字段以 NewTaskView 现有代码为准，即 `selectedType.value.category`）
3. 项目选项请求成功（`projectOptionsError.value === ''`）

**不显示条件（任一满足）**：
1. 无 `project.view` 权限
2. 所选工作类型类别不是 A
3. 项目选项请求失败

**切换类别时**：
- 从 A 类切换到非 A 类：清空 `projectId.value = ''`（即「不挂项目」）
- 从非 A 类切换到 A 类：保持「不挂项目」状态

### 6.2 项目选项请求

- 在 `onMounted` 时，如果 `sessionStore.hasPermission('project.view')` 为 true，则调用 `listProjectOptions()`。
- 请求失败（包括 403）时：设置 `projectOptionsError.value = messageOf(cause)`，但不显示错误提示，只是不显示下拉。
- 请求成功但 `items` 为空数组：显示下拉，但只有「不挂项目」一个选项。

### 6.3 下拉选项格式

- 第一个选项固定为「不挂项目」，value 为 `''`（空字符串）。
- 后续选项为 `listProjectOptions()` 返回的项目，显示「编号 名称」，value 为项目 id 的字符串形式。

**算例**：
- 选项数据：`[{ id: 1, code: 'PRJ-001', name: '研发工作台' }, { id: 2, code: 'PRJ-002', name: '网关项目' }]`
- 下拉显示：
  - 「不挂项目」（value = `''`）
  - 「PRJ-001 研发工作台」（value = `'1'`）
  - 「PRJ-002 网关项目」（value = `'2'`）

### 6.4 URL query ?project_id=123 预选

- 在 `onMounted` 时读取 `route.query.project_id`。
- 如果 `project_id` 存在且是数字字符串，且项目选项加载成功后该 id 在选项中，则预选该项目。
- 如果 `project_id` 不在选项中，则忽略，保持「不挂项目」。
- 如果 `project_id` 不是数字字符串，则忽略。

**算例**：
- URL `?project_id=1`，选项含 id=1 → 预选「PRJ-001 研发工作台」
- URL `?project_id=999`，选项不含 id=999 → 忽略，显示「不挂项目」
- URL `?project_id=abc` → 忽略，显示「不挂项目」
- URL 无 `project_id` → 显示「不挂项目」

### 6.5 提交时 project_id 传值

- 如果 `projectId.value === ''`（不挂项目），则 `createTask` 的 body 中**不传** `project_id` 字段。
- 如果 `projectId.value` 是数字字符串，则传 `project_id: Number(projectId.value)`。

**算例**：
- 用户选择「不挂项目」→ body 无 `project_id` 字段
- 用户选择项目 id=1 → body 含 `project_id: 1`

### 6.6 提交错误展示

- 后端返回 422/403（例如项目已暂停）时，直接显示后端 `message`，沿用页面现有 `submitError` 展示方式（`messageOf(cause)` 已处理）。

### 6.7 TaskDetailView「所属项目」行显示条件

- `task.projectId` 非空（`task.projectId !== null && task.projectId !== undefined && task.projectId !== ''`）时显示。
- `task.projectId` 为空时不显示这一行。

### 6.8 TaskDetailView 项目名称获取

- 当 `task.projectId` 非空时，调用 `getProject(String(task.projectId))` 获取项目信息。
- 获取成功：显示「编号 名称」，内容为 `router-link` 到 `/projects/:id`。
- 获取失败（404/403/其他错误）：显示「项目 #id」，不报错，不显示链接。

**算例**：
- `task.projectId = '1'`，`getProject('1')` 返回 `{ code: 'PRJ-001', name: '研发工作台' }` → 显示链接「PRJ-001 研发工作台」，href 为 `/projects/1`
- `task.projectId = '1'`，`getProject('1')` 抛 404 → 显示「项目 #1」，无链接
- `task.projectId = '1'`，`getProject('1')` 抛 403 → 显示「项目 #1」，无链接
- `task.projectId = null` → 不显示这一行

### 6.9 四态判断（TaskDetailView 项目名称）

| 状态 | 判断条件 | 显示内容 |
|---|---|---|
| 加载中 | `projectLoading.value === true` | 显示「加载中...」或空 |
| 有数据 | `projectInfo.value !== null` | 显示 router-link「编号 名称」 |
| 错误 | `projectInfo.value === null && projectLoading.value === false` | 显示「项目 #id」 |
| 空（projectId 为空） | `task.projectId` 为空 | 不显示这一行 |

---

## 7 必须新增的测试用例清单

### 7.1 NewTaskView.spec.ts 追加用例

**需要新增的 mock**：
- `vi.mock('../api/projects', () => ({ listProjectOptions: vi.fn() }))`
- 导入 `listProjectOptions` 并 `vi.mocked`

**需要新增的 PROJECT_OPTIONS 常量**：

```typescript
const PROJECT_OPTIONS = [
  { id: 1, code: 'PRJ-001', name: '研发工作台' },
  { id: 2, code: 'PRJ-002', name: '网关项目' },
];
```

**需要修改 mountView**：session.permissions 需要包含 `project.view`（已有用例的 mountView 中 permissions 是 `['task.create', 'mywork.view']`，追加用例时需要在 mountView 中加 `project.view`，或者新增一个带 project.view 的 mountView 变体。**注意：已有用例不得修改**，所以新增一个 `mountViewWithProjectView` 函数）。

| # | describe/it 名称 | 前置数据 | 断言 |
|---|---|---|---|
| 1 | `A 类显示所属项目下拉，非 A 类不显示` | mountViewWithProjectView，mockedProjectOptions 返回 PROJECT_OPTIONS | 初始选择 A_S 后，`wrapper.findAll('select')` 中能找到「所属项目」下拉；切换到 B_S 后，该下拉消失 |
| 2 | `提交带 project_id` | mountViewWithProjectView，选择 A_S，选择项目 id=1 | 提交后 `mockedCreate` 被调用，参数含 `projectId: 1` |
| 3 | `?project_id 预选` | mountViewWithProjectView，mock route.query.project_id = '1' | 所属项目下拉的 value 为 `'1'` |
| 4 | `选项请求失败不显示下拉且仍可提交` | mountViewWithProjectView，mockedProjectOptions 抛错 | 所属项目下拉不显示；填写完表单后仍可提交，`mockedCreate` 被调用且参数不含 `projectId` |

**测试交互方式**：
- 选择工作类型：`await wrapper.findAll('select')[0]?.setValue('A_S')` 后 `await flushPromises()`
- 选择所属项目：找到「所属项目」对应的 select，`setValue('1')` 后 `trigger('change')`
- 提交：`await wrapper.find('form').trigger('submit')` 后 `await flushPromises()`

### 7.2 TaskDetailView.spec.ts 追加用例

**需要新增的 mock**：
- `vi.mock('../api/projects', () => ({ getProject: vi.fn() }))`
- 导入 `getProject` 并 `vi.mocked`

| # | describe/it 名称 | 前置数据 | 断言 |
|---|---|---|---|
| 5 | `有 projectId 显示链接与名称` | makeTask({ projectId: '1' })，mockedGetProject 返回 `{ id: 1, code: 'PRJ-001', name: '研发工作台' }` | `wrapper.text()` 包含「所属项目」和「PRJ-001 研发工作台」；`wrapper.find('a[href="/projects/1"]').exists()` 为 true |
| 6 | `getProject 失败显示「项目 #id」` | makeTask({ projectId: '1' })，mockedGetProject 抛 404 | `wrapper.text()` 包含「项目 #1」；`wrapper.find('a[href="/projects/1"]').exists()` 为 false |
| 7 | `无 projectId 不显示` | makeTask()（projectId 为 null） | `wrapper.text()` 不包含「所属项目」 |

**测试交互方式**：
- 挂载后 `await flushPromises()` 等待异步加载完成
- 断言用 `wrapper.text()` 和 `wrapper.find()` 检查

---

## 8 明确不准动的地方

1. **后端所有文件**：`apps/api/` 下所有文件，包括 `tasks-crud.service.ts`、`tasks-crud.repository.ts`、`projects.controller.ts`、`projects.service.ts` 等。
2. **`apps/web/src/router/`**：不修改路由配置。
3. **`apps/web/src/config/menu.ts`**：不修改菜单。
4. **`apps/web/src/views/projects/`**：不修改项目相关视图文件。
5. **`apps/web/src/api/client.ts`**：不修改 HTTP 客户端。
6. **`apps/web/src/stores/session.ts`**：不修改 session store。
7. **`apps/web/src/components/`**：不修改任何组件。
8. **已有测试用例**：`NewTaskView.spec.ts` 和 `TaskDetailView.spec.ts` 中已有用例不得修改、不得删除。
9. **`apps/web/src/api/tasks.ts` 中已有函数**：`listMyTasks`、`listTasks`、`getTask`、`getTaskDetail`、`updateProgress`、`transitionTask`、`blockTask`、`unblockTask`、`submitForAcceptance`、`listOwnerOptions` 的签名和行为不得改变，只追加字段和透传。

---

## 9 DoD（验收标准）

1. `apps/web/src/api/projects.ts` 中存在 `listProjectOptions` 函数和 `ProjectOption` 类型，`listProjectOptions` 调用 `get<ProjectOptionsResponse>('/projects/options')` 并返回 `items.map(toProjectOption)`。
2. `apps/web/src/api/tasks.ts` 中 `CreateTaskInput` 接口包含 `projectId?: number | null` 字段；`createTask` 函数在 body 中当 `input.projectId` 为数字时透传 `project_id: input.projectId`，为 `null` 或 `undefined` 时不传。
3. `apps/web/src/api/tasks.ts` 中 `Task` 接口包含 `projectId: string | null` 字段；`TaskApiRow` 接口包含 `project_id: string | null` 字段；`toTask` 函数映射 `projectId: row.project_id ?? null`。
4. `apps/web/src/views/NewTaskView.vue` 中：
   - 新增 `projectId` ref（初始值 `''`）、`projectOptions` ref、`projectOptionsLoading` ref、`projectOptionsError` ref。
   - 新增 `loadProjectOptions` 函数，在 `onMounted` 时如果 `sessionStore.hasPermission('project.view')` 为 true 则调用。
   - 新增 `showProjectSelect` computed，条件为 `sessionStore.hasPermission('project.view') && selectedType.value?.category === 'A' && projectOptionsError.value === ''`。
   - 新增 `projectSelectOptions` computed，第一项为 `{ value: '', label: '不挂项目' }`，后续为 `projectOptions.value.map(item => ({ value: String(item.id), label: `${item.code} ${item.name}` }))`。
   - 新增 `onProjectChange` 函数，将 value 转为字符串存入 `projectId.value`。
   - `onTypeChange` 中当 `selectedType.value?.category !== 'A'` 时清空 `projectId.value = ''`。
   - `submit` 中当 `projectId.value !== ''` 时传 `projectId: Number(projectId.value)`。
   - 模板中在 `new-task-grid` 内、负责人下拉之后添加 `FormSelect`，`v-if="showProjectSelect"`，label 为「所属项目（可选）」。
   - `onMounted` 时读取 `route.query.project_id`，如果存在且是数字字符串，在项目选项加载成功后预选。
5. `apps/web/src/views/TaskDetailView.vue` 中：
   - 新增 `projectInfo` ref（初始值 `null`）、`projectLoading` ref（初始值 `false`）。
   - 新增 `loadProjectInfo` 函数，当 `task.value?.projectId` 非空时调用 `getProject(String(task.value.projectId))`，成功设置 `projectInfo.value`，失败设置 `projectInfo.value = null`。
   - 新增 `projectLabel` computed，当 `projectInfo.value` 非空时返回 `` `${projectInfo.value.code} ${projectInfo.value.name}` ``，否则返回 `` `项目 #${task.value?.projectId}` ``。
   - 模板中在属性栏「负责人」之后、「优先级」之前添加「所属项目」行，`v-if="task.projectId"`，内容为 `RouterLink` 到 `/projects/${task.projectId}`（当 `projectInfo` 非空时）或纯文本「项目 #id」（当 `projectInfo` 为空时）。
   - `load()` 函数在 `task.value` 加载成功后调用 `loadProjectInfo()`。
6. `apps/web/src/views/NewTaskView.spec.ts` 中追加 4 个用例（第 7.1 节列出的 #1-#4），已有用例全部通过。
7. `apps/web/src/views/TaskDetailView.spec.ts` 中追加 3 个用例（第 7.2 节列出的 #5-#7），已有用例全部通过。
8. 没有修改第 8 节列出的任何不准动的文件。
9. 运行 `pnpm --filter @rdw/web test -t "new task"` 和 `pnpm --filter @rdw/web test -t "task detail"` 全部通过。