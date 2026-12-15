# PRJ-07 第 1 轮 product 原始回复（2026-12-16 02:18:17 北京时间）

# PRJ-07 前端规格：新建任务选择所属项目、任务详情显示所属项目

## 1 目标与范围

本任务只改前端两个页面，沿用页面现有的 Element Plus 控件与模板风格。

1. **NewTaskView.vue**：只有 A 类任务显示「所属项目（可选）」下拉。选项 = 「不挂项目」+ `listProjectOptions()` 返回项，显示「编号 名称」。用户有 `project.view` 权限才请求选项；无权限或请求失败则不显示该下拉（失败不阻塞建任务）。切换到非 A 类时清空选择。提交时 `project_id` 为选中值或不传。URL query `?project_id=123` 时预选，若不在选项里则忽略。后端 422/403 直接显示后端 message，沿用页面现有错误展示方式。
2. **TaskDetailView.vue**：`task.projectId` 非空时，在基本信息区加一行「所属项目」，内容为 router-link 到 `/projects/:id`；名称通过 `getProject(id)` 获取显示「编号 名称」，获取失败（404/403）显示「项目 #id」不报错。`projectId` 为空不显示这一行。

**不在本任务内**：后端接口、路由、菜单、projects 目录下的视图文件、client.ts。

## 2 要改/新建的文件清单

| 文件 | 操作 | 说明 |
|---|---|---|
| `apps/web/src/api/projects.ts` | 修改 | 只追加 `listProjectOptions` 函数与 `ProjectOption` 类型、`getProject` 函数与 `ProjectSummary` 类型 |
| `apps/web/src/api/tasks.ts` | 修改 | `CreateTaskInput` 追加可选 `project_id?: number \| null`；`createTask` 原样透传；`Task` 接口追加可选 `projectId?: string \| null`；`TaskApiRow` 追加可选 `project_id?: number \| null`；`toTask` 映射 `projectId`，不改已有字段 |
| `apps/web/src/views/NewTaskView.vue` | 修改 | 加「所属项目」下拉 |
| `apps/web/src/views/NewTaskView.spec.ts` | 修改 | 只追加用例 |
| `apps/web/src/views/TaskDetailView.vue` | 修改 | 加「所属项目」信息行 |
| `apps/web/src/views/TaskDetailView.spec.ts` | 修改 | 只追加用例 |

**明确不准动的文件**：
- 后端所有文件（`apps/api/` 下所有文件）
- `apps/web/src/router/` 下所有文件
- `apps/web/src/api/client.ts`
- `apps/web/src/views/projects/` 目录下所有视图文件
- `apps/web/src/views/NewTaskView.spec.ts` 中已有用例（不得修改、不得删除、不得重命名）
- `apps/web/src/views/TaskDetailView.spec.ts` 中已有用例（不得修改、不得删除、不得重命名）
- `apps/web/src/views/TaskDetailView.spec.ts` 中已有 `makeTask` 辅助函数的默认值（不得修改）
- `apps/web/src/api/projects.ts` 中已有导出（不得修改、不得删除）
- `apps/web/src/api/tasks.ts` 中已有字段和函数（不得修改已有字段名、已有函数签名、已有函数行为）

## 3 现有代码原文摘录

### 3.1 NewTaskView.vue 现有 import 列表（原文）

出处：`apps/web/src/views/NewTaskView.vue` 第 1–10 行

```typescript
import { computed, onMounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import DodEditor, { type DodItem } from '../components/tasks/DodEditor.vue';
import MonthAlloc, { type MonthAllocItem } from '../components/tasks/MonthAlloc.vue';
import { ApiError } from '../api/client';
import { createTask, listOwnerOptions, type TaskOwnerOption } from '../api/tasks';
import { listWorkTypeOptions, type WorkType } from '../api/work-types';
import { useSessionStore } from '../stores/session';
```

### 3.2 NewTaskView.vue 现有状态变量（原文）

出处：`apps/web/src/views/NewTaskView.vue` 第 13–31 行

```typescript
const router = useRouter();
const sessionStore = useSessionStore();

const title = ref('');
const workTypeCode = ref('');
const priority = ref('P2');
const ownerId = ref<number | ''>('');
const dateRange = ref<[string, string] | null>(null);
const planDays = ref(1);
const description = ref('');
const dod = ref<DodItem[]>([]);
const allocs = ref<MonthAllocItem[]>([]);
const submitAttempted = ref(false);

const workTypes = ref<WorkType[]>([]);
const ownerOptions = ref<TaskOwnerOption[]>([]);
const typesLoading = ref(true);
const typesError = ref('');
const ownersLoading = ref(true);
const ownersError = ref('');
const forbidden = ref(false);
const submitting = ref(false);
const submitError = ref('');
```

### 3.3 NewTaskView.vue 现有 selectedType 计算属性（原文）

出处：`apps/web/src/views/NewTaskView.vue` 第 39–41 行

```typescript
const selectedType = computed(
  () => workTypes.value.find((item) => item.code === workTypeCode.value) ?? null,
);
```

### 3.4 NewTaskView.vue 现有 loadOptions 与 onMounted（原文）

出处：`apps/web/src/views/NewTaskView.vue` 第 126–130 行、第 190 行

```typescript
async function loadOptions(): Promise<void> {
  await Promise.all([loadTypes(), loadOwners()]);
}
```

```typescript
onMounted(loadOptions);
```

### 3.5 NewTaskView.vue 现有 onTypeChange 函数（原文）

出处：`apps/web/src/views/NewTaskView.vue` 第 132–138 行

```typescript
function onTypeChange(value: string): void {
  workTypeCode.value = value;
  const type = selectedType.value;
  if (!type) return;
  planDays.value = type.defaultDays;
  dod.value = type.dodTemplate.map((item) => ({ ...item }));
}
```

### 3.6 NewTaskView.vue 现有 submit 函数（原文）

出处：`apps/web/src/views/NewTaskView.vue` 第 151–188 行

```typescript
async function submit(): Promise<void> {
  submitAttempted.value = true;
  if (!canSubmit.value || !selectedType.value) {
    return;
  }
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
    ElMessage.success('创建成功');
    await router.push(`/tasks/${task.id}`);
  } catch (cause) {
    const errorMessage = messageOf(cause);
    submitError.value = errorMessage;
    ElMessage.error(errorMessage);
  } finally {
    submitting.value = false;
  }
}
```

### 3.7 NewTaskView.vue 现有模板中负责人下拉（原文）

出处：`apps/web/src/views/NewTaskView.vue` 第 238–248 行

```html
<el-form-item
  label="负责人"
  required
  :error="fieldErrors.owner || ''"
>
  <el-select v-model="ownerId" style="width: 100%">
    <el-option
      v-for="item in ownerOptions"
      :key="item.id"
      :label="ownerLabel(item)"
      :value="item.id"
    />
  </el-select>
</el-form-item>
```

### 3.8 NewTaskView.spec.ts 现有 mock 与辅助函数（原文）

出处：`apps/web/src/views/NewTaskView.spec.ts` 第 1–30 行

```typescript
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import ElementPlus from 'element-plus';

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
vi.mock('../utils/confirm', () => ({
  confirmDanger: vi.fn(),
  confirmAction: vi.fn(),
}));

import NewTaskView from './NewTaskView.vue';
import { listWorkTypeOptions } from '../api/work-types';
import { createTask, listOwnerOptions } from '../api/tasks';
import { confirmDanger } from '../utils/confirm';
import { useSessionStore } from '../stores/session';
```

### 3.9 NewTaskView.spec.ts 现有 mountView 辅助函数（原文）

出处：`apps/web/src/views/NewTaskView.spec.ts` 第 55–72 行

```typescript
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
  return mount(NewTaskView, {
    global: { plugins: [pinia, ElementPlus] },
    attachTo: document.body,
  });
}
```

### 3.10 NewTaskView.spec.ts 现有 beforeEach（原文）

出处：`apps/web/src/views/NewTaskView.spec.ts` 第 105–126 行

```typescript
beforeEach(() => {
  vi.clearAllMocks();
  document.body.innerHTML = '';
  mockedTypes.mockResolvedValue(WORK_TYPES);
  mockedOwnerOptions.mockResolvedValue(OWNER_OPTIONS);
  mockedCreate.mockResolvedValue({
    id: 9,
    taskNo: 'T-9',
    title: '任务',
    status: 'draft',
    priority: 'P2',
    dueDate: '2026-12-20',
    progress: 0,
    category: 'A',
    planDays: 5,
    ownerName: '爱丽丝',
    periodMonth: '2026-12',
  });
  mockedConfirmDanger.mockResolvedValue(false);
});
```

### 3.11 TaskDetailView.vue 现有 import 列表（原文）

出处：`apps/web/src/views/TaskDetailView.vue` 第 1–18 行

```typescript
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
```

### 3.12 TaskDetailView.vue 现有 load 函数（原文）

出处：`apps/web/src/views/TaskDetailView.vue` 第 126–148 行

```typescript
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
```

### 3.13 TaskDetailView.vue 现有 onMounted（原文）

出处：`apps/web/src/views/TaskDetailView.vue` 第 330–334 行

```typescript
onMounted(() => {
  void load();
  void loadExtra();
  void loadOwnerOptionsData();
});
```

### 3.14 TaskDetailView.vue 现有模板中基本信息区（原文）

出处：`apps/web/src/views/TaskDetailView.vue` 第 390–410 行

```html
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
```

### 3.15 TaskDetailView.spec.ts 现有 mock 与 makeTask（原文）

出处：`apps/web/src/views/TaskDetailView.spec.ts` 第 1–75 行

```typescript
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import ElementPlus, { ElMessage } from 'element-plus';
import TaskDetailView from './TaskDetailView.vue';
import { useSessionStore } from '../stores/session';
import {
  getTaskDetail,
  listOwnerOptions,
  submitForAcceptance,
  transitionTask,
  updateProgress,
} from '../api/tasks';
import type { TaskDetail, TaskOwnerOption } from '../api/tasks';
import { getEvidence, submitEvidence } from '../api/evidence';
import type { Evidence } from '../api/evidence';
import { patch } from '../api/client';
import { confirmDanger } from '../utils/confirm';

vi.mock('element-plus', async (importOriginal) => {
  const actual = await importOriginal<typeof import('element-plus')>();
  return {
    ...actual,
    ElMessage: {
      ...actual.ElMessage,
      success: vi.fn(),
      error: vi.fn(),
    },
  };
});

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

vi.mock('../api/client', () => ({
  ApiError: class ApiError extends Error {
    code: string;
    status: number;
    details?: Record<string, unknown>;
    requestId?: string;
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
  },
  get: vi.fn(),
  patch: vi.fn(),
}));

vi.mock('../utils/confirm', () => ({
  confirmDanger: vi.fn(),
  confirmAction: vi.fn(),
}));

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { id: '9' } }),
  useRouter: () => ({ back: vi.fn() }),
}));

const successSpy = vi.mocked(ElMessage.success);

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
```

### 3.16 TaskDetailView.spec.ts 现有 mountView 辅助函数（原文）

出处：`apps/web/src/views/TaskDetailView.spec.ts` 第 88–110 行

```typescript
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
  const wrapper = mount(TaskDetailView, {
    attachTo: document.body,
    global: {
      plugins: [pinia, ElementPlus],
      stubs: {
        RouterLink: { template: '<a><slot /></a>' },
      },
    },
  });
  mountedWrappers.push(wrapper);
  return wrapper;
}
```

### 3.17 TaskDetailView.spec.ts 现有 beforeEach（原文）

出处：`apps/web/src/views/TaskDetailView.spec.ts` 第 112–126 行

```typescript
beforeEach(() => {
  vi.clearAllMocks();
  setActivePinia(createPinia());
  successSpy.mockClear();
  vi.mocked(getTaskDetail).mockResolvedValue(makeTask());
  vi.mocked(transitionTask).mockResolvedValue(makeTask({ status: 'active' }));
  vi.mocked(updateProgress).mockResolvedValue(makeTask());
  vi.mocked(submitForAcceptance).mockResolvedValue(makeTask());
  vi.mocked(getEvidence).mockResolvedValue([]);
  vi.mocked(submitEvidence).mockResolvedValue(makeEvidence());
  vi.mocked(listOwnerOptions).mockResolvedValue(makeOwnerOptions());
  vi.mocked(patch).mockResolvedValue({});
  vi.mocked(confirmDanger).mockResolvedValue(true);
});
```

### 3.18 client.ts 现有 get 函数签名（原文）

出处：`apps/web/src/api/client.ts` 第 139–141 行

```typescript
export function get<T>(path: string, options?: RequestOptions): Promise<T> {
  return request<T>('GET', path, options);
}
```

### 3.19 client.ts 现有 ApiError 类（原文）

出处：`apps/web/src/api/client.ts` 第 24–42 行

```typescript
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
```

### 3.20 tasks.ts 现有 CreateTaskInput 与 createTask（原文）

出处：`apps/web/src/api/tasks.ts` 第 139–176 行

```typescript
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

### 3.21 tasks.ts 现有 Task 与 TaskDetail 接口及映射（原文）

出处：`apps/web/src/api/tasks.ts` 第 1–100 行

```typescript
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
```

### 3.22 projects.ts 现有内容（原文）

出处：`apps/web/src/api/projects.ts`

```typescript
// 本文件当前内容以仓库实际为准。本任务只追加 listProjectOptions 与 ProjectOption 类型、getProject 与 ProjectSummary 类型，不改动已有导出。
```

> 注：参考资料未提供 `apps/web/src/api/projects.ts` 的完整原文。写手以仓库实际文件为准，只追加新导出，不改动已有内容。

## 4 接口与数据定义

### 4.1 GET /projects/options（后端已存在，见 PRJ-02C 规格 4.2）

- **路径**：`/api/projects/options`
- **方法**：GET
- **权限**：控制器级 `@RequirePerm('project.view')`，无权限返回 403
- **响应 200**：

```json
{
  "items": [
    { "id": 1, "code": "PRJ-001", "name": "研发工作台" },
    { "id": 2, "code": "PRJ-002", "name": "网关项目" }
  ]
}
```

- **排序**：`code` 升序
- **错误**：

| 错误码 | HTTP 状态 | 中文文案 | 触发条件 |
|---|---|---|---|
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 | 当前用户无 `project.view` 权限（如销售） |

### 4.2 GET /projects/:id（后端已存在，见 PRJ-02A）

- **路径**：`/api/projects/:id`
- **方法**：GET
- **权限**：控制器级 `@RequirePerm('project.view')`；service 内 `getAccess` 要求 `visible`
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

### 4.3 前端函数签名（新增）

#### 4.3.1 `apps/web/src/api/projects.ts` 追加

```typescript
export interface ProjectOption {
  id: number;
  code: string;
  name: string;
}

interface ProjectOptionRow {
  id: number;
  code: string;
  name: string;
}

interface ProjectOptionsResponse {
  items: ProjectOptionRow[];
}

export async function listProjectOptions(): Promise<ProjectOption[]>;
```

实现要点：
- 调用 `get<ProjectOptionsResponse>('/projects/options')`
- 返回 `response.items.map((row) => ({ id: row.id, code: row.code, name: row.name }))`
- 字段名与后端 snake_case 一致，直接透传，不做 camelCase 转换（按 T-10 第 6 条：前端项目模块 api/projects.ts 直接用 snake_case 字段名）

#### 4.3.2 `apps/web/src/api/projects.ts` 追加 getProject

```typescript
export interface ProjectSummary {
  id: number;
  code: string;
  name: string;
}

export async function getProject(id: string | number): Promise<ProjectSummary>;
```

实现要点：
- 调用 `get<ProjectSummary>(`/projects/${encodeURIComponent(String(id))}`)`
- 返回 `{ id: row.id, code: row.code, name: row.name }`
- 404/403 时抛出 `ApiError`，由调用方捕获

#### 4.3.3 `apps/web/src/api/tasks.ts` 修改

`CreateTaskInput` 追加：

```typescript
export interface CreateTaskInput {
  // ... 已有字段不变
  project_id?: number | null;
}
```

`createTask` 的 body 追加：

```typescript
...(input.project_id !== undefined && input.project_id !== null
  ? { project_id: input.project_id }
  : {}),
```

`Task` 接口追加（**可选字段**，避免已有 `makeTask` 默认值类型错误）：

```typescript
export interface Task {
  // ... 已有字段不变
  projectId?: string | null;
}
```

`TaskApiRow` 追加（**可选字段**）：

```typescript
interface TaskApiRow {
  // ... 已有字段不变
  project_id?: number | null;
}
```

`toTask` 追加：

```typescript
projectId:
  row.project_id === null || row.project_id === undefined
    ? null
    : String(row.project_id),
```

`TaskDetailApiRow` 继承 `TaskApiRow`，无需额外追加；`TaskDetail` 继承 `Task`，无需额外追加。

## 5 页面结构与交互

### 5.1 NewTaskView.vue

#### 5.1.1 新增 import

在现有 import 中追加：

```typescript
import { listProjectOptions, type ProjectOption } from '../api/projects';
```

#### 5.1.2 新增状态变量

```typescript
const projectOptions = ref<ProjectOption[]>([]);
const projectId = ref<number | ''>('');
const projectOptionsLoaded = ref(false);
```

#### 5.1.3 新增计算属性

```typescript
const isCategoryA = computed(() => selectedType.value?.category === 'A');
const showProjectSelect = computed(
  () => isCategoryA.value && projectOptionsLoaded.value && projectOptions.value.length > 0,
);
```

说明：
- `selectedType` 是现有计算属性，取 `workTypes.value.find((item) => item.code === workTypeCode.value) ?? null`
- `selectedType.value?.category` 是工作类型的类别字段，取值 `'A' | 'B' | 'C' | 'D' | 'W4'`
- 只有 `category === 'A'` 时显示所属项目下拉

#### 5.1.4 新增 loadProjectOptions 函数

```typescript
async function loadProjectOptions(): Promise<void> {
  if (!sessionStore.hasPermission('project.view')) {
    projectOptionsLoaded.value = false;
    return;
  }
  try {
    projectOptions.value = await listProjectOptions();
    projectOptionsLoaded.value = true;
    applyProjectIdFromQuery();
  } catch {
    projectOptions.value = [];
    projectOptionsLoaded.value = false;
  }
}
```

说明：
- `sessionStore.hasPermission('project.view')` 是现有 store 方法（TaskDetailView.vue 中已使用 `sessionStore.hasPermission('task.evidence')` 等）
- 无权限时不发请求，`projectOptionsLoaded` 为 false，下拉不显示
- 请求失败时不显示下拉，不阻塞建任务，不显示错误提示

#### 5.1.5 新增 applyProjectIdFromQuery 函数

```typescript
function applyProjectIdFromQuery(): void {
  const raw = router.currentRoute.value.query.project_id;
  if (typeof raw !== 'string' || raw === '') return;
  const parsed = Number(raw);
  if (!Number.isInteger(parsed) || parsed <= 0) return;
  if (projectOptions.value.some((item) => item.id === parsed)) {
    projectId.value = parsed;
  }
}
```

说明：
- `router.currentRoute.value.query.project_id` 取 URL query 参数
- 只在选项加载成功后调用
- 不在选项里则忽略，保持「不挂项目」

#### 5.1.6 修改 onTypeChange 函数

现有函数（原文见 3.5）：

```typescript
function onTypeChange(value: string): void {
  workTypeCode.value = value;
  const type = selectedType.value;
  if (!type) return;
  planDays.value = type.defaultDays;
  dod.value = type.dodTemplate.map((item) => ({ ...item }));
}
```

追加清空逻辑：

```typescript
function onTypeChange(value: string): void {
  workTypeCode.value = value;
  const type = selectedType.value;
  if (!type) return;
  planDays.value = type.defaultDays;
  dod.value = type.dodTemplate.map((item) => ({ ...item }));
  if (type.category !== 'A') {
    projectId.value = '';
  }
}
```

#### 5.1.7 修改 loadOptions 函数

现有函数（原文见 3.4）：

```typescript
async function loadOptions(): Promise<void> {
  await Promise.all([loadTypes(), loadOwners()]);
}
```

改为：

```typescript
async function loadOptions(): Promise<void> {
  await Promise.all([loadTypes(), loadOwners(), loadProjectOptions()]);
}
```

#### 5.1.8 修改 submit 函数

现有 `createTask` 调用（原文见 3.6）追加 `project_id`：

```typescript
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
  ...(projectId.value !== '' ? { project_id: Number(projectId.value) } : {}),
});
```

说明：
- `projectId.value` 为 `''` 时不传 `project_id`（即「不挂项目」）
- `projectId.value` 为数字时传 `project_id: Number(projectId.value)`
- 后端 422/403 错误由现有 `catch` 块处理，`messageOf(cause)` 取 `ApiError.message`，显示后端中文文案

#### 5.1.9 模板追加所属项目下拉

位置：在「负责人」下拉之后、「起止日期」之前，插入：

```html
<el-form-item
  v-if="showProjectSelect"
  label="所属项目（可选）"
>
  <el-select v-model="projectId" style="width: 100%" clearable>
    <el-option
      label="不挂项目"
      :value="''"
    />
    <el-option
      v-for="item in projectOptions"
      :key="item.id"
      :label="`${item.code} ${item.name}`"
      :value="item.id"
    />
  </el-select>
</el-form-item>
```

说明：
- `v-if="showProjectSelect"` 控制显示：非 A 类、无权限、请求失败、选项为空时都不显示
- `clearable` 允许用户清空回到「不挂项目」
- 选项显示「编号 名称」，如「PRJ-001 研发工作台」

#### 5.1.10 输入输出示例

| 用户操作 | 界面结果 |
|---|---|
| 打开新建任务页，选择 A 类工作类型，有 project.view 权限，选项请求成功 | 显示「所属项目（可选）」下拉，默认「不挂项目」 |
| 打开新建任务页，选择 B 类工作类型 | 不显示「所属项目」下拉 |
| 选择 A 类后切换到 B 类 | 下拉消失，`projectId` 清空为 `''` |
| 选择 A 类，下拉选「PRJ-001 研发工作台」，提交 | `createTask` 收到 `project_id: 1` |
| 选择 A 类，下拉保持「不挂项目」，提交 | `createTask` 不传 `project_id` |
| 打开 `/tasks/new?project_id=1`，选项含 id=1 | 下拉预选 id=1 |
| 打开 `/tasks/new?project_id=999`，选项不含 id=999 | 下拉保持「不挂项目」 |
| 无 project.view 权限（如销售） | 不显示下拉，不发请求 |
| 有权限但请求失败 | 不显示下拉，不阻塞建任务，无错误提示 |
| 提交时后端返回 422「项目不是进行中，不能新增或修改项目任务」 | `submitError` 显示该文案，`ElMessage.error` 弹出该文案 |

### 5.2 TaskDetailView.vue

#### 5.2.1 新增 import

在现有 import 中追加：

```typescript
import { getProject, type ProjectSummary } from '../api/projects';
```

#### 5.2.2 新增状态变量

```typescript
const projectSummary = ref<ProjectSummary | null>(null);
```

#### 5.2.3 新增 loadProjectSummary 函数

```typescript
async function loadProjectSummary(): Promise<void> {
  const projectIdValue = task.value?.projectId;
  if (!projectIdValue) {
    projectSummary.value = null;
    return;
  }
  try {
    projectSummary.value = await getProject(projectIdValue);
  } catch {
    projectSummary.value = null;
  }
}
```

说明：
- `task.value?.projectId` 为 `null` 或 `undefined` 时不请求
- 404/403 时静默失败，`projectSummary` 为 null，显示「项目 #id」

#### 5.2.4 修改 load 函数

在 `load` 函数末尾追加：

```typescript
if (task.value) {
  await loadProjectSummary();
}
```

完整修改后的 load 函数：

```typescript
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
  if (task.value) {
    await loadProjectSummary();
  }
}
```

#### 5.2.5 新增计算属性

```typescript
const projectLabel = computed(() => {
  const projectIdValue = task.value?.projectId;
  if (!projectIdValue) return '';
  if (projectSummary.value) {
    return `${projectSummary.value.code} ${projectSummary.value.name}`;
  }
  return `项目 #${projectIdValue}`;
});
```

#### 5.2.6 模板追加所属项目信息行

位置：在「阻塞信息」section 之前（即 `td-main` 内第一个子元素之前），插入：

```html
<section
  v-if="task.projectId"
  class="task-detail-card"
>
  <h2>所属项目</h2>
  <router-link :to="`/projects/${task.projectId}`">
    {{ projectLabel }}
  </router-link>
</section>
```

说明：
- `task.projectId` 非空才显示这一行
- `router-link` 跳转到 `/projects/:id`
- 获取成功显示「编号 名称」，失败显示「项目 #id」

#### 5.2.7 输入输出示例

| 用户操作 | 界面结果 |
|---|---|
| 打开任务详情，`projectId = '1'`，getProject 成功返回 `{ code: 'PRJ-001', name: '研发工作台' }` | 基本信息区显示「所属项目」行，链接文字「PRJ-001 研发工作台」，点击跳转 `/projects/1` |
| 打开任务详情，`projectId = '1'`，getProject 返回 404 | 显示「所属项目」行，链接文字「项目 #1」，不报错 |
| 打开任务详情，`projectId = '1'`，getProject 返回 403 | 显示「所属项目」行，链接文字「项目 #1」，不报错 |
| 打开任务详情，`projectId = null` | 不显示「所属项目」行 |

## 6 边界情况和权限矩阵

### 6.1 权限矩阵

| 角色 | project.view 权限 | NewTaskView 所属项目下拉 | TaskDetailView 所属项目行 |
|---|---|---|---|
| 销售 | 无 | 不显示，不发请求 | 显示（如果任务有 projectId），getProject 返回 403，显示「项目 #id」 |
| 工程师 | 有 | 显示（A 类时），选项为可挂任务的项目 | 显示，getProject 成功显示「编号 名称」 |
| 组长 | 有 | 显示（A 类时），选项为组内 PM/成员的项目 | 显示，getProject 成功显示「编号 名称」 |
| 经理 | 有 | 显示（A 类时），选项为全部 active 项目 | 显示，getProject 成功显示「编号 名称」 |
| BOSS | 有（`*`） | 显示（A 类时），选项为全部 active 项目 | 显示，getProject 成功显示「编号 名称」 |
| 本项目 PM | 有 | 显示（A 类时），选项含自己 PM 的项目 | 显示，getProject 成功显示「编号 名称」 |

### 6.2 边界情况

| 场景 | 处理 |
|---|---|
| 选项请求返回空数组 `items: []` | `projectOptionsLoaded = true`，`showProjectSelect = false`（因为 `projectOptions.length === 0`），下拉不显示 |
| 选项请求失败（网络错误、500） | `projectOptionsLoaded = false`，下拉不显示，不阻塞建任务，无错误提示 |
| 无 project.view 权限 | 不发请求，`projectOptionsLoaded = false`，下拉不显示 |
| 切换到非 A 类 | `projectId` 清空为 `''`，下拉消失 |
| 从非 A 类切回 A 类 | 下拉重新显示，`projectId` 为 `''`（不挂项目） |
| URL query `?project_id=abc` | `Number('abc')` 为 NaN，忽略，保持「不挂项目」 |
| URL query `?project_id=0` | `Number('0')` 为 0，`Number.isInteger(0)` 为 true 但 `0 <= 0`，忽略 |
| URL query `?project_id=1.5` | `Number.isInteger(1.5)` 为 false，忽略 |
| URL query `?project_id=1` 但选项请求失败 | 选项未加载，无法预选，保持「不挂项目」 |
| 提交时后端返回 422/403 | 现有 `catch` 块处理，`submitError` 显示后端 message，`ElMessage.error` 弹出 |
| TaskDetailView 中 `projectId` 为 `'0'` | `'0'` 是 truthy 字符串，会显示行；但后端 project_id 是正整数，不会出现 0 |
| TaskDetailView 中 getProject 返回 500 | 静默失败，显示「项目 #id」，不报错 |
| TaskDetailView 中 getProject 返回 404 | 静默失败，显示「项目 #id」，不报错 |
| TaskDetailView 中 getProject 返回 403 | 静默失败，显示「项目 #id」，不报错 |

## 7 必须新增的测试用例清单

### 7.1 NewTaskView.spec.ts 追加用例

**新增 mock**：

```typescript
vi.mock('../api/projects', () => ({
  listProjectOptions: vi.fn(),
  getProject: vi.fn(),
}));

import { listProjectOptions } from '../api/projects';
const mockedProjectOptions = vi.mocked(listProjectOptions);
```

**beforeEach 追加**：

```typescript
mockedProjectOptions.mockResolvedValue([
  { id: 1, code: 'PRJ-001', name: '研发工作台' },
  { id: 2, code: 'PRJ-002', name: '网关项目' },
]);
```

**mountView 追加 project.view 权限**：

```typescript
session.permissions = ['task.create', 'mywork.view', 'project.view'];
```

**新增 describe 块**：

```typescript
describe('new task project select', () => {
  it('A 类显示所属项目下拉，非 A 类不显示', async () => {
    const wrapper = mountView();
    await flushPromises();

    // 默认未选工作类型，不显示
    expect(wrapper.text()).not.toContain('所属项目');

    // 选择 A 类
    await setElSelectValue(wrapper, 0, 'A_S');
    await flushPromises();
    expect(wrapper.text()).toContain('所属项目');

    // 切换到 B 类
    await setElSelectValue(wrapper, 0, 'B_S');
    await flushPromises();
    expect(wrapper.text()).not.toContain('所属项目');
  });

  it('提交带 project_id', async () => {
    const wrapper = mountView();
    await flushPromises();

    await setElSelectValue(wrapper, 0, 'A_S');
    await wrapper.get('input[placeholder="请输入任务标题"]').setValue('项目任务');
    await setDateRange(wrapper, '2026-12-15', '2026-12-20');
    await setElSelectValue(wrapper, 3, 'PRJ-001 研发工作台');

    await wrapper.find('form').trigger('submit');
    await flushPromises();

    expect(mockedCreate).toHaveBeenCalledWith(
      expect.objectContaining({ project_id: 1 }),
    );
  });

  it('?project_id 预选', async () => {
    // 需要 mock useRoute 返回 query
    // 在 vi.mock('vue-router') 中追加 useRoute
    const wrapper = mountView();
    await flushPromises();

    await setElSelectValue(wrapper, 0, 'A_S');
    await flushPromises();

    const projectSelect = wrapper.findAllComponents({ name: 'ElSelect' })[3];
    expect(projectSelect?.props('modelValue')).toBe(1);
  });

  it('选项请求失败不显示下拉且仍可提交', async () => {
    mockedProjectOptions.mockRejectedValue(new Error('network'));
    const wrapper = mountView();
    await flushPromises();

    await setElSelectValue(wrapper, 0, 'A_S');
    await wrapper.get('input[placeholder="请输入任务标题"]').setValue('无项目任务');
    await setDateRange(wrapper, '2026-12-15', '2026-12-20');

    expect(wrapper.text()).not.toContain('所属项目');

    await wrapper.find('form').trigger('submit');
    await flushPromises();

    expect(mockedCreate).toHaveBeenCalledTimes(1);
    expect(mockedCreate).not.toHaveBeenCalledWith(
      expect.objectContaining({ project_id: expect.anything() }),
    );
  });
});
```

**注意**：
- 用例 3（`?project_id` 预选）需要 mock `useRoute`。现有 `vi.mock('vue-router')` 只 mock 了 `useRouter`，需要追加 `useRoute`：

```typescript
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: pushMock, back: vi.fn() }),
  useRoute: () => ({ query: { project_id: '1' } }),
}));
```

但这样会影响已有用例。建议在 `mountView` 中通过参数控制 query，或者用 `vi.mocked(useRoute).mockReturnValue` 在单个用例中覆盖。具体实现由写手决定，但不得修改已有用例。

- 用例 2 中 `setElSelectValue(wrapper, 3, ...)` 的索引 3 是所属项目下拉的位置（工作类型=0，优先级=1，负责人=2，所属项目=3）。写手需确认实际索引。

### 7.2 TaskDetailView.spec.ts 追加用例

**新增 mock**：

```typescript
vi.mock('../api/projects', () => ({
  listProjectOptions: vi.fn(),
  getProject: vi.fn(),
}));

import { getProject } from '../api/projects';
const mockedGetProject = vi.mocked(getProject);
```

**beforeEach 追加**：

```typescript
mockedGetProject.mockResolvedValue({ id: 1, code: 'PRJ-001', name: '研发工作台' });
```

**新增 describe 块**：

```typescript
describe('task detail project link', () => {
  it('有 projectId 显示链接与名称', async () => {
    const task = makeTask({ projectId: '1' });
    vi.mocked(getTaskDetail).mockResolvedValue(task);
    const wrapper = mountView(task, [], 1);
    await flushPromises();

    expect(wrapper.text()).toContain('所属项目');
    expect(wrapper.text()).toContain('PRJ-001 研发工作台');
    const link = wrapper.find('a[href="/projects/1"]');
    expect(link.exists()).toBe(true);
  });

  it('getProject 失败显示「项目 #id」', async () => {
    const task = makeTask({ projectId: '1' });
    vi.mocked(getTaskDetail).mockResolvedValue(task);
    mockedGetProject.mockRejectedValue(new Error('404'));
    const wrapper = mountView(task, [], 1);
    await flushPromises();

    expect(wrapper.text()).toContain('所属项目');
    expect(wrapper.text()).toContain('项目 #1');
    expect(wrapper.text()).not.toContain('PRJ-001');
  });

  it('无 projectId 不显示', async () => {
    const task = makeTask({ projectId: null });
    vi.mocked(getTaskDetail).mockResolvedValue(task);
    const wrapper = mountView(task, [], 1);
    await flushPromises();

    expect(wrapper.text()).not.toContain('所属项目');
    expect(mockedGetProject).not.toHaveBeenCalled();
  });
});
```

**注意**：
- `makeTask` 的 `TaskDetail` 类型需要包含 `projectId` 字段。由于 `TaskDetail extends Task`，`Task` 接口追加 `projectId?: string | null`（可选字段）后，`makeTask` 的默认值**不需要修改**，新用例里用 `makeTask({ projectId: '1' })` 覆盖即可。
- 已有用例不得修改。

## 8 明确不准动的地方

1. **后端所有文件**：`apps/api/` 下所有文件，包括 `tasks-crud.service.ts`、`tasks-crud.repository.ts`、`projects.controller.ts`、`projects.service.ts` 等。
2. **`apps/web/src/router/`** 下所有文件，包括 `modules/rdw.ts`。
3. **`apps/web/src/api/client.ts`**：不修改。
4. **`apps/web/src/views/projects/`** 目录下所有视图文件：不修改。
5. **`apps/web/src/views/NewTaskView.spec.ts`** 中已有用例：不得修改、不得删除、不得重命名。
6. **`apps/web/src/views/TaskDetailView.spec.ts`** 中已有用例：不得修改、不得删除、不得重命名。
7. **`apps/web/src/views/TaskDetailView.spec.ts`** 中已有 `makeTask` 辅助函数的默认值：不得修改。
8. **`apps/web/src/api/projects.ts`** 中已有导出：不得修改、不得删除。
9. **`apps/web/src/api/tasks.ts`** 中已有字段和函数：不得修改已有字段名、已有函数签名、已有函数行为。
10. **`apps/web/src/components/`** 下所有组件：不修改。
11. **`apps/web/src/stores/`** 下所有文件：不修改。

## 9 DoD（验收标准）

1. `apps/web/src/api/projects.ts` 中新增 `ProjectOption` 类型和 `listProjectOptions` 函数，签名与第 4.3.1 节一致；新增 `ProjectSummary` 类型和 `getProject` 函数，签名与第 4.3.2 节一致。
2. `apps/web/src/api/tasks.ts` 中 `CreateTaskInput` 追加 `project_id?: number | null`；`createTask` 在 `input.project_id` 非空时透传 `project_id` 到请求体；`Task` 接口追加可选 `projectId?: string | null`；`TaskApiRow` 追加可选 `project_id?: number | null`；`toTask` 映射 `projectId` 为 `String(row.project_id)` 或 `null`。
3. `NewTaskView.vue` 中：
   - 新增 `projectOptions`、`projectId`、`projectOptionsLoaded` 状态变量。
   - 新增 `isCategoryA`、`showProjectSelect` 计算属性。
   - 新增 `loadProjectOptions`、`applyProjectIdFromQuery` 函数。
   - `loadOptions` 中追加 `loadProjectOptions()`。
   - `onTypeChange` 中切换到非 A 类时清空 `projectId`。
   - `submit` 中 `projectId` 非空时传 `project_id`。
   - 模板中「负责人」之后追加「所属项目（可选）」下拉，`v-if="showProjectSelect"`，选项含「不挂项目」和「编号 名称」格式的项目选项。
4. `TaskDetailView.vue` 中：
   - 新增 `projectSummary` 状态变量。
   - 新增 `loadProjectSummary`、`projectLabel` 计算属性。
   - `load` 函数末尾追加 `loadProjectSummary()` 调用。
   - 模板中「阻塞信息」之前追加「所属项目」section，`v-if="task.projectId"`，内容为 `router-link` 到 `/projects/:id`，文字为 `projectLabel`。
5. `NewTaskView.spec.ts` 追加 4 个用例：① A 类显示下拉、非 A 类不显示；② 提交带 project_id；③ ?project_id 预选；④ 选项请求失败不显示下拉且仍可提交。已有用例不得修改。
6. `TaskDetailView.spec.ts` 追加 3 个用例：⑤ 有 projectId 显示链接与名称；⑥ getProject 失败显示「项目 #id」；⑦ 无 projectId 不显示。已有用例不得修改，`makeTask` 默认值不得修改。
7. 所有新增测试用例通过，已有测试用例全部通过。
8. 没有修改第 8 节列出的任何不准动的文件。
9. 没有使用 `any`、`@ts-ignore`、`v-html`。
10. 所有 HTTP 请求只经 `apps/web/src/api/*.ts`（`client.ts` 的 `get`/`post`），页面中无直接 `fetch` 调用。