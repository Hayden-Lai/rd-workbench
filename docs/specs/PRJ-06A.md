# PRJ-06A 前端甘特图页签（只读）开发规格

## 1 目标与范围

本任务只做前端，不改后端接口、请求参数和返回字段。

目标：
1. 在项目详情页 `ProjectDetailView.vue` 的 `ElTabs` 中新增「甘特」页签（tab 值 `gantt`，支持 `?tab=gantt` 直达）。
2. 新建 `ProjectGantt.vue` 组件，用 `frappe-gantt` 1.4.0 只读展示项目任务甘特图。
3. 新建 `gantt-mapping.ts` 纯函数，把后端 `GET /projects/:id/gantt` 返回的 snake_case 数据映射为 frappe-gantt 任务对象。
4. 在 `apps/web/src/api/projects.ts` 追加 `getProjectGantt` 函数与类型。
5. 在 `apps/web/package.json` 的 dependencies 中加 `"frappe-gantt": "1.4.0"`。

**不在本任务内**：甘特图拖拽编辑（PRJ-06B）、后端接口改动、路由/菜单/AppShell 改动、ProjectListView 改动。

**口径（不得改）**：
- 本任务全部只读：`readonly: true` 写死。
- props `canManage`、`status` 先接收但不使用，写进注释说明留给 PRJ-06B。
- 视图切换：日/周/月 → `gantt.change_view_mode('Day' | 'Week' | 'Month')`。
- 点击任务条 → `router.push('/tasks/' + id)`。
- 缺 `start_date` 或 `due_date` 的任务不进甘特，另返回 `unscheduled` 列表，页面在图下方列出「未排期任务 N 个」与标题。
- 前置任务不在当前可排期列表里时不写 `dependencies`（避免 frappe 报错）。
- 逾期判定：`end < 今天` 且未验收；`end == 今天` 不算逾期。今天由参数注入便于测试。
- 空数据（无可排期任务）显示 `ElEmpty`「暂无可排期的任务」，不创建 Gantt。
- 加载失败显示 `ElAlert` 显示后端 message。

## 2 要改/新建的文件清单

| 文件 | 操作 | 说明 |
|---|---|---|
| `apps/web/package.json` | 修改 | dependencies 加 `"frappe-gantt": "1.4.0"`，其他不动 |
| `pnpm-lock.yaml` | 流水线生成 | 不手写 |
| `apps/web/src/api/projects.ts` | 修改 | 只追加 `getProjectGantt` 函数与 `ProjectGanttResponse`、`ProjectGanttTaskRow` 类型 |
| `apps/web/src/views/projects/gantt-mapping.ts` | 新建 | 纯函数 `toGanttTasks(rows, today)`，返回 `{ tasks, unscheduled }` |
| `apps/web/src/views/projects/gantt-mapping.spec.ts` | 新建 | 纯函数单测 |
| `apps/web/src/views/projects/ProjectGantt.vue` | 新建 | 甘特图组件 |
| `apps/web/src/views/projects/ProjectGantt.spec.ts` | 新建 | 组件测试，mock frappe-gantt |
| `apps/web/src/types/frappe-gantt.d.ts` | 新建 | frappe-gantt 最小类型声明 |
| `apps/web/src/views/projects/ProjectDetailView.vue` | 修改 | 只在 ElTabs 增加「甘特」页签，其他不动 |

**明确不准动的文件**：
- 后端所有文件
- `apps/web/src/router/index.ts`
- `apps/web/src/config/menu.ts`
- `apps/web/src/layouts/AppShell.vue`
- `apps/web/src/api/client.ts`
- `apps/web/src/views/projects/ProjectListView.vue`
- `apps/web/src/views/projects/ProjectListView.spec.ts`
- `apps/web/src/stores/session.ts`
- `apps/web/src/composables/usePermission.ts`
- `apps/web/src/components/` 下所有文件
- `packages/shared/` 下所有文件
- `apps/web/src/views/` 下除 `projects/` 目录外的所有文件

## 3 现有代码原文摘录

### 3.1 后端甘特接口响应（PRJ-04B 规格 4.2，原文）

出处：`docs/specs/PRJ-04B.md`

**GET /projects/:id/gantt 响应 200**：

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

**字段说明**（PRJ-04B 原文）：
- `start_date`、`due_date`：格式 `'YYYY-MM-DD'`。
- `progress`：整数 0～100。
- `predecessor_task_id`：可能为 null。
- `predecessor_lag_days`：整数。
- 不含 `cancelled` 任务。
- 排序：`start_date ASC, id ASC`。

### 3.2 client.ts 的 get 函数签名（原文）

出处：`apps/web/src/api/client.ts`

```typescript
export function get<T>(path: string, options?: RequestOptions): Promise<T> {
  return request<T>('GET', path, options);
}
```

`RequestOptions` 接口（原文）：

```typescript
export interface RequestOptions {
  query?: Record<string, string | number | boolean | undefined | null>;
  body?: unknown;
  signal?: AbortSignal;
}
```

### 3.3 apps/web/src/api/projects.ts 现有内容（PRJ-05B 已建，原文）

出处：`apps/web/src/api/projects.ts`

```typescript
import { get } from './client';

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
  show_points: boolean;
  members: ProjectMember[];
}

export async function listProjects(params?: {
  status?: string;
  keyword?: string;
}): Promise<ProjectSummary[]> {
  const response = await get<{ items: ProjectSummary[] }>('/projects', {
    query: params,
  });
  return response.items;
}

export async function getProject(id: number): Promise<ProjectDetail> {
  return get<ProjectDetail>(`/projects/${id}`);
}
```

### 3.4 ProjectDetailView.vue 现有内容（PRJ-05B 占位，原文）

出处：`apps/web/src/views/projects/ProjectDetailView.vue`

```vue
<template>
  <PageHeader title="项目详情" subtitle="建设中" />
</template>

<script setup lang="ts">
import PageHeader from '../../components/PageHeader.vue';
</script>
```

**注意**：PRJ-05B 的占位组件可能已被后续任务替换。写代码前先打开 `apps/web/src/views/projects/ProjectDetailView.vue` 确认当前实际内容，找到 `ElTabs` 的位置，只在其 `ElTabPane` 列表中追加一个「甘特」页签。如果当前文件没有 `ElTabs`，则按本规格第 6.8 节的最小结构创建。

### 3.5 apps/web/package.json 现有 dependencies（原文）

出处：`apps/web/package.json`

```json
"dependencies": {
  "@rdw/shared": "workspace:*",
  "echarts": "^5.6.0",
  "pinia": "^3.0.4",
  "vue": "^3.5.13",
  "vue-router": "^4.6.5"
}
```

### 3.6 测试写法参考（PRJ-05B 规格 3.9，原文）

出处：`apps/web/src/views/support/SupportListView.spec.ts`

```typescript
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import type { RoleCode } from '@rdw/shared';

const { pushMock } = vi.hoisted(() => ({ pushMock: vi.fn() }));

vi.mock('vue-router', () => ({ useRouter: () => ({ push: pushMock }) }));
vi.mock('../../api/support', () => ({ listSupportTickets: vi.fn() }));

import SupportListView from './SupportListView.vue';
import { listSupportTickets } from '../../api/support';
import type { SupportTicket } from '../../api/support';
import { useSessionStore } from '../../stores/session';

const mockedList = vi.mocked(listSupportTickets);

// ...

function mountView(roles: RoleCode[], permissions: string[]) {
  const pinia = createPinia();
  setActivePinia(pinia);
  const store = useSessionStore();
  store.$patch({ roles, permissions });
  return mount(SupportListView, { global: { plugins: [pinia] } });
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedList.mockResolvedValue({
    items: ITEMS,
    page: 1,
    pageSize: 20,
    total: 1,
  });
});
```

### 3.7 frappe-gantt 1.4.0 导入方式（任务大纲原文）

出处：任务大纲

```
ESM：import Gantt from 'frappe-gantt'；样式 import 'frappe-gantt/dist/frappe-gantt.css'
```

**写手注意**：写代码前先打开 `node_modules/frappe-gantt/package.json` 确认 `exports`/`main` 字段和 `dist` 目录实际文件。若路径不同，按实际路径调整导入语句。类型声明文件 `apps/web/src/types/frappe-gantt.d.ts` 的模块名必须与导入路径一致。

### 3.8 frappe-gantt 1.4.0 构造参数与任务对象字段（任务大纲原文）

出处：任务大纲

构造参数：`view_mode`、`readonly`、`on_click`、`on_date_change`、`custom_popup_html`/`popup`、`language`。

任务对象字段：`id`、`name`、`start`、`end`、`progress`、`dependencies`（逗号分隔字符串）、`custom_class`。

## 4 接口定义

### 4.1 getProjectGantt

- **函数签名**：

```typescript
export async function getProjectGantt(
  id: number,
): Promise<ProjectGanttResponse>
```

- **HTTP 请求**：`GET /projects/:id/gantt`。
- **响应**：后端直接返回 `ProjectGanttResponse` 对象，函数返回该对象。
- **字段归一化**：数字字段用 `Number()` 归一化。

**请求示例**：

```typescript
await getProjectGantt(1);
```

**响应示例**（后端返回，函数内部处理后返回）：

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

**错误**（由 client.ts 统一抛出 `ApiError`，本函数不额外处理）：

| 错误码 | HTTP 状态 | 中文文案 | 触发条件 |
|---|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 | `id` 不是正整数 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 | 当前用户无 `project.view` 权限（如销售） |
| `NOT_FOUND` | 404 | 项目不存在 | 项目不存在、已软删、或当前用户不可见 |

### 4.2 类型定义（追加到 projects.ts）

```typescript
export interface ProjectGanttTaskRow {
  id: number;
  task_no: string;
  title: string;
  owner_id: number;
  owner_name: string;
  status: string;
  progress: number;
  start_date: string | null;
  due_date: string | null;
  predecessor_task_id: number | null;
  predecessor_lag_days: number;
}

export interface ProjectGanttResponse {
  project: {
    id: number;
    code: string;
    name: string;
    status: string;
  };
  can_manage: boolean;
  tasks: ProjectGanttTaskRow[];
}
```

**归一化规则**：
- `id`、`owner_id`、`progress`、`predecessor_task_id`、`predecessor_lag_days` 用 `Number()` 归一化。
- `predecessor_task_id` 为 `null` 时保持 `null`。
- `start_date`、`due_date` 为 `null` 时保持 `null`，为字符串时保持字符串。
- `can_manage` 用 `Boolean()` 归一化。
- `tasks` 为数组时保持数组，为 `undefined` 或 `null` 时用 `[]`。

## 5 权限矩阵

| 角色 | 是否发请求 | 是否显示甘特页签 | 说明 |
|---|---|---|---|
| 销售 | 不发请求 | 不显示 | 无 `project.view` 权限，路由守卫拦截，进不了项目详情页 |
| 工程师（有 project.view，项目可见） | 发请求 | 显示 | 正常展示甘特图 |
| 工程师（有 project.view，项目不可见） | 不发请求 | 不显示 | 详情页本身 404，进不来 |
| 组长 | 发请求 | 显示 | 正常展示甘特图 |
| 经理 | 发请求 | 显示 | 正常展示甘特图 |
| BOSS | 发请求 | 显示 | 正常展示甘特图 |
| 本项目 PM | 发请求 | 显示 | 正常展示甘特图 |

**说明**：
- 甘特页签在项目详情页内，详情页本身已有 `project.view` 权限控制（PRJ-05B 路由 meta）。
- 后端甘特接口要求 `visible` 即可（PRJ-04B 口径），前端不做额外权限判断。
- `canManage` prop 本任务接收但不使用，留给 PRJ-06B 拖拽编辑用。

## 6 业务规则与边界情况

### 6.1 toGanttTasks 纯函数

**文件**：`apps/web/src/views/projects/gantt-mapping.ts`

**函数签名**：

```typescript
export interface GanttTask {
  id: string;
  name: string;
  start: string;
  end: string;
  progress: number;
  dependencies: string;
  custom_class: string;
}

export interface GanttMappingResult {
  tasks: GanttTask[];
  unscheduled: Array<{ id: number; title: string }>;
}

export function toGanttTasks(
  rows: ProjectGanttTaskRow[],
  today: string,
): GanttMappingResult
```

**映射规则（按顺序）**：

1. **可排期判定**：`start_date` 和 `due_date` 都非 null 且非空字符串 → 可排期；否则进 `unscheduled` 列表。
2. **id**：`String(row.id)`。
3. **name**：`row.title + '（' + row.owner_name + '）'`。
4. **start**：`row.start_date`（原样，`'YYYY-MM-DD'`）。
5. **end**：`row.due_date`（原样，`'YYYY-MM-DD'`）。
6. **progress**：`row.status === 'accepted'` → `100`；否则 → `row.progress`（后端已返回整数 0～100）。
7. **dependencies**：`row.predecessor_task_id` 非 null 且该 id 存在于**当前可排期任务集合**中 → `String(row.predecessor_task_id)`；否则 → `''`（空字符串，不写依赖）。
8. **custom_class**（按顺序判断）：
   - `row.status === 'accepted'` → `'gantt-done'`
   - `row.status === 'blocked'` → `'gantt-blocked'`
   - `row.due_date < today` 且 `row.status !== 'accepted'` → `'gantt-overdue'`
   - 其他 → `'gantt-normal'`
9. **unscheduled**：`{ id: row.id, title: row.title }`，保持输入顺序。

**算例 1（完整映射）**：

输入：
```typescript
const rows = [
  {
    id: 100,
    task_no: 'T-001',
    title: '实现登录接口',
    owner_id: 10,
    owner_name: '张三',
    status: 'active',
    progress: 50,
    start_date: '2025-01-01',
    due_date: '2025-01-15',
    predecessor_task_id: null,
    predecessor_lag_days: 0,
  },
  {
    id: 101,
    task_no: 'T-002',
    title: '实现鉴权接口',
    owner_id: 11,
    owner_name: '李四',
    status: 'todo',
    progress: 0,
    start_date: '2025-01-16',
    due_date: '2025-01-20',
    predecessor_task_id: 100,
    predecessor_lag_days: 2,
  },
];
const today = '2025-01-10';
```

输出：
```typescript
{
  tasks: [
    {
      id: '100',
      name: '实现登录接口（张三）',
      start: '2025-01-01',
      end: '2025-01-15',
      progress: 50,
      dependencies: '',
      custom_class: 'gantt-normal',
    },
    {
      id: '101',
      name: '实现鉴权接口（李四）',
      start: '2025-01-16',
      end: '2025-01-20',
      progress: 0,
      dependencies: '100',
      custom_class: 'gantt-normal',
    },
  ],
  unscheduled: [],
}
```

**算例 2（缺日期 + 前置不在列表 + 逾期 + 已验收）**：

输入：
```typescript
const rows = [
  {
    id: 100,
    task_no: 'T-001',
    title: '任务A',
    owner_id: 10,
    owner_name: '张三',
    status: 'accepted',
    progress: 80,
    start_date: '2025-01-01',
    due_date: '2025-01-05',
    predecessor_task_id: null,
    predecessor_lag_days: 0,
  },
  {
    id: 101,
    task_no: 'T-002',
    title: '任务B',
    owner_id: 11,
    owner_name: '李四',
    status: 'active',
    progress: 30,
    start_date: '2025-01-06',
    due_date: '2025-01-10',
    predecessor_task_id: 999,  // 不在可排期列表里
    predecessor_lag_days: 0,
  },
  {
    id: 102,
    task_no: 'T-003',
    title: '任务C',
    owner_id: 12,
    owner_name: '王五',
    status: 'active',
    progress: 10,
    start_date: null,  // 缺开始日期
    due_date: '2025-01-20',
    predecessor_task_id: null,
    predecessor_lag_days: 0,
  },
  {
    id: 103,
    task_no: 'T-004',
    title: '任务D',
    owner_id: 13,
    owner_name: '赵六',
    status: 'blocked',
    progress: 20,
    start_date: '2025-01-01',
    due_date: '2025-01-03',
    predecessor_task_id: null,
    predecessor_lag_days: 0,
  },
];
const today = '2025-01-10';
```

输出：
```typescript
{
  tasks: [
    {
      id: '100',
      name: '任务A（张三）',
      start: '2025-01-01',
      end: '2025-01-05',
      progress: 100,  // accepted → 100
      dependencies: '',
      custom_class: 'gantt-done',  // accepted
    },
    {
      id: '101',
      name: '任务B（李四）',
      start: '2025-01-06',
      end: '2025-01-10',
      progress: 30,
      dependencies: '',  // 前置 999 不在可排期列表，不写
      custom_class: 'gantt-normal',  // end == today，不算逾期
    },
    {
      id: '103',
      name: '任务D（赵六）',
      start: '2025-01-01',
      end: '2025-01-03',
      progress: 20,
      dependencies: '',
      custom_class: 'gantt-blocked',  // blocked 优先于 overdue
    },
  ],
  unscheduled: [
    { id: 102, title: '任务C' },
  ],
}
```

**算例 3（逾期判定边界）**：

输入：`today = '2025-01-10'`，任务 `due_date = '2025-01-10'`，`status = 'active'`。

输出：`custom_class = 'gantt-normal'`（`end == today` 不算逾期）。

输入：`today = '2025-01-10'`，任务 `due_date = '2025-01-09'`，`status = 'active'`。

输出：`custom_class = 'gantt-overdue'`。

**算例 4（空输入）**：

输入：`rows = []`，`today = '2025-01-10'`。

输出：`{ tasks: [], unscheduled: [] }`。

### 6.2 ProjectGantt.vue 组件

**Props**：

```typescript
const props = defineProps<{
  projectId: number;
  canManage: boolean;  // 本任务不使用，留给 PRJ-06B
  status: string;      // 本任务不使用，留给 PRJ-06B
}>();
```

**状态变量**：

```typescript
const loading = ref(true);
const errorMessage = ref('');
const ganttTasks = ref<GanttTask[]>([]);
const unscheduled = ref<Array<{ id: number; title: string }>>([]);
const viewMode = ref<'Day' | 'Week' | 'Month'>('Day');
let ganttInstance: Gantt | null = null;
const ganttContainer = ref<HTMLElement | null>(null);
```

**生命周期**：

1. `onMounted`：调用 `loadGantt()`。
2. `onBeforeUnmount`：清理 Gantt 实例和容器 DOM。

**loadGantt 流程**：

1. `loading = true`，`errorMessage = ''`。
2. 调用 `getProjectGantt(props.projectId)`。
3. 成功：
   - 调用 `toGanttTasks(response.tasks, todayStr())` 得到 `{ tasks, unscheduled }`。
   - `ganttTasks.value = tasks`，`unscheduled.value = unscheduled`。
   - 如果 `tasks.length > 0`：`nextTick` 后创建 Gantt 实例。
   - 如果 `tasks.length === 0`：不创建 Gantt。
4. 失败：`errorMessage = err.message`（`ApiError` 的 message 已是后端中文文案或本地兜底文案）。
5. `loading = false`。

**todayStr 函数**：

```typescript
function todayStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
```

**创建 Gantt 实例**：

```typescript
function createGantt(): void {
  if (!ganttContainer.value || ganttTasks.value.length === 0) {
    return;
  }
  ganttInstance = new Gantt(ganttContainer.value, ganttTasks.value, {
    view_mode: viewMode.value,
    readonly: true,
    language: 'zh',
    on_click: (task: GanttTask) => {
      router.push(`/tasks/${task.id}`);
    },
  });
}
```

**视图切换**：

```typescript
function handleViewChange(mode: 'Day' | 'Week' | 'Month'): void {
  viewMode.value = mode;
  if (ganttInstance) {
    ganttInstance.change_view_mode(mode);
  }
}
```

**清理**：

```typescript
onBeforeUnmount(() => {
  if (ganttContainer.value) {
    ganttContainer.value.innerHTML = '';
  }
  ganttInstance = null;
});
```

**模板结构**：

```html
<template>
  <div class="project-gantt">
    <!-- 加载中 -->
    <ElSkeleton v-if="loading" :rows="6" animated />

    <!-- 错误 -->
    <ElAlert
      v-else-if="errorMessage !== ''"
      type="error"
      :title="errorMessage"
      show-icon
      :closable="false"
    />

    <!-- 空数据 -->
    <ElEmpty
      v-else-if="ganttTasks.length === 0"
      description="暂无可排期的任务"
    />

    <!-- 有数据 -->
    <template v-else>
      <div class="project-gantt__toolbar">
        <ElRadioGroup
          :model-value="viewMode"
          @update:model-value="handleViewChange"
        >
          <ElRadioButton value="Day">日</ElRadioButton>
          <ElRadioButton value="Week">周</ElRadioButton>
          <ElRadioButton value="Month">月</ElRadioButton>
        </ElRadioGroup>
      </div>
      <div ref="ganttContainer" class="project-gantt__container"></div>
      <div v-if="unscheduled.length > 0" class="project-gantt__unscheduled">
        <p>未排期任务 {{ unscheduled.length }} 个</p>
        <ul>
          <li v-for="item in unscheduled" :key="item.id">{{ item.title }}</li>
        </ul>
      </div>
    </template>
  </div>
</template>
```

**四态判断条件（按顺序）**：

1. **加载中**：`loading === true` → `ElSkeleton`。
2. **错误**：`loading === false && errorMessage !== ''` → `ElAlert`。
3. **空**：`loading === false && errorMessage === '' && ganttTasks.length === 0` → `ElEmpty`「暂无可排期的任务」。
4. **有数据**：`loading === false && errorMessage === '' && ganttTasks.length > 0` → 工具栏 + 甘特容器 + 未排期列表（如有）。

### 6.3 frappe-gantt 类型声明

**文件**：`apps/web/src/types/frappe-gantt.d.ts`

```typescript
declare module 'frappe-gantt' {
  export interface GanttTask {
    id: string;
    name: string;
    start: string;
    end: string;
    progress: number;
    dependencies: string;
    custom_class?: string;
  }

  export interface GanttOptions {
    view_mode?: 'Day' | 'Week' | 'Month';
    readonly?: boolean;
    language?: string;
    on_click?: (task: GanttTask) => void;
    on_date_change?: (task: GanttTask, start: string, end: string) => void;
    custom_popup_html?: (task: GanttTask) => string;
    popup?: (task: GanttTask) => string;
  }

  export default class Gantt {
    constructor(
      element: HTMLElement,
      tasks: GanttTask[],
      options?: GanttOptions,
    );
    change_view_mode(mode: 'Day' | 'Week' | 'Month'): void;
  }
}
```

**注意**：`GanttTask` 接口与 `gantt-mapping.ts` 中导出的 `GanttTask` 接口字段一致。`gantt-mapping.ts` 中 import 类型时用 `import type Gantt from 'frappe-gantt'` 或直接定义自己的接口。**本规格选择：`gantt-mapping.ts` 自己定义并导出 `GanttTask` 接口，不依赖 frappe-gantt 的类型声明**，避免类型声明文件加载顺序问题。`ProjectGantt.vue` 中 import `GanttTask` 类型从 `./gantt-mapping`，import `Gantt` 类从 `'frappe-gantt'`。

### 6.4 样式

**文件**：`ProjectGantt.vue` 的 `<style scoped>` 中。

```css
.project-gantt__container :deep(.gantt-done) {
  fill: var(--success);
}

.project-gantt__container :deep(.gantt-blocked) {
  fill: var(--muted);
}

.project-gantt__container :deep(.gantt-overdue) {
  fill: var(--danger, #dc2626);
}

.project-gantt__container :deep(.gantt-normal) {
  fill: var(--accent);
}
```

**注意**：
- 颜色只用 CSS 变量，不写硬编码色值。
- 如果 `--danger` 变量不存在，以 `apps/web/src/styles/` 下实际定义的变量名为准。写代码前先确认。
- frappe-gantt 的 `custom_class` 会加到任务条的 SVG `<rect>` 或 `<g>` 元素上，用 `:deep()` 穿透 scoped 样式。
- 甘特容器高度紧凑：`.project-gantt__container { min-height: 320px; }`。

### 6.5 ProjectDetailView.vue 修改

**只做一件事**：在 `ElTabs` 的 `ElTabPane` 列表中追加：

```html
<ElTabPane label="甘特" name="gantt">
  <ProjectGantt
    :project-id="projectId"
    :can-manage="canManage"
    :status="projectStatus"
  />
</ElTabPane>
```

**要求**：
- tab 值 `gantt`。
- 支持 `?tab=gantt` 直达：`ElTabs` 的 `model-value` 绑定从 `route.query.tab` 初始化，已有逻辑不动，只确保 `gantt` 是合法 tab 值。
- 其他内容不动。

**如果当前 ProjectDetailView.vue 没有 ElTabs**（仍是 PRJ-05B 占位），则按以下最小结构创建：

```vue
<template>
  <div class="project-detail">
    <PageHeader title="项目详情" />
    <ElTabs :model-value="activeTab" @update:model-value="handleTabChange">
      <ElTabPane label="甘特" name="gantt">
        <ProjectGantt
          :project-id="projectId"
          :can-manage="canManage"
          :status="projectStatus"
        />
      </ElTabPane>
    </ElTabs>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElTabPane, ElTabs } from 'element-plus';
import PageHeader from '../../components/PageHeader.vue';
import ProjectGantt from './ProjectGantt.vue';

const route = useRoute();
const router = useRouter();

const projectId = computed(() => Number(route.params.id));
const canManage = ref(false);  // 本任务占位，后续任务填充
const projectStatus = ref('active');  // 本任务占位，后续任务填充

const activeTab = computed(() => {
  const tab = route.query.tab;
  return tab === 'gantt' ? 'gantt' : 'gantt';
});

function handleTabChange(tab: string | number): void {
  router.replace({ query: { ...route.query, tab: String(tab) } });
}
</script>
```

**写手注意**：以上最小结构只是兜底。如果当前文件已有更完整的实现（如已有详情数据加载、已有其他页签），只追加甘特页签，不要重写整个文件。

### 6.6 边界情况汇总

| 边界 | 处理 |
|---|---|
| `tasks` 为空数组 | 显示 `ElEmpty`「暂无可排期的任务」，不创建 Gantt |
| 所有任务都缺日期 | 同上，`unscheduled` 列出全部任务 |
| 部分任务缺日期 | 可排期的进甘特，缺日期的进 `unscheduled` 列表 |
| 前置任务不在可排期列表 | 不写 `dependencies`，避免 frappe 报错 |
| `predecessor_task_id` 为 null | 不写 `dependencies` |
| `due_date == today` | 不算逾期，`custom_class` 为 `gantt-normal` |
| `status === 'blocked'` 且已逾期 | `gantt-blocked` 优先于 `gantt-overdue` |
| `status === 'accepted'` 且已逾期 | `gantt-done` 优先于 `gantt-overdue` |
| 接口 reject | 显示 `ElAlert` 错误文案 |
| 组件卸载 | 清理 Gantt 容器 DOM，置空实例引用 |
| 视图切换 | 调用 `gantt.change_view_mode()`，不重新请求接口 |

## 7 必须新增的测试用例清单

### 7.1 gantt-mapping.spec.ts

**文件**：`apps/web/src/views/projects/gantt-mapping.spec.ts`

**Mock 方式**：纯函数测试，不需要 mock。

**用例清单**：

| # | describe/it 名称 | 前置数据 | 断言 |
|---|---|---|---|
| 1 | `toGanttTasks > 完整映射：id/name/start/end/progress/dependencies/custom_class` | 两个任务，B 前置 A，today='2025-01-10' | `tasks.length === 2`；`tasks[0].id === '100'`；`tasks[0].name === '实现登录接口（张三）'`；`tasks[0].start === '2025-01-01'`；`tasks[0].end === '2025-01-15'`；`tasks[0].progress === 50`；`tasks[0].dependencies === ''`；`tasks[0].custom_class === 'gantt-normal'`；`tasks[1].dependencies === '100'`；`unscheduled.length === 0` |
| 2 | `toGanttTasks > 缺日期任务进 unscheduled` | 一个任务 `start_date=null`，一个任务正常 | `tasks.length === 1`；`unscheduled.length === 1`；`unscheduled[0].id === 102`；`unscheduled[0].title === '任务C'` |
| 3 | `toGanttTasks > 前置任务不在可排期列表时不写依赖` | 任务 B 前置 999（不存在），任务 A 正常 | `tasks` 中 B 的 `dependencies === ''` |
| 4 | `toGanttTasks > accepted 状态 progress=100 且 class=gantt-done` | 一个 accepted 任务，progress=80 | `tasks[0].progress === 100`；`tasks[0].custom_class === 'gantt-done'` |
| 5 | `toGanttTasks > blocked 状态 class=gantt-blocked` | 一个 blocked 任务 | `tasks[0].custom_class === 'gantt-blocked'` |
| 6 | `toGanttTasks > 逾期任务 class=gantt-overdue` | 一个 active 任务，due_date < today | `tasks[0].custom_class === 'gantt-overdue'` |
| 7 | `toGanttTasks > end 等于 today 不算逾期` | 一个 active 任务，due_date === today | `tasks[0].custom_class === 'gantt-normal'` |
| 8 | `toGanttTasks > 空输入返回空 tasks 和空 unscheduled` | `rows=[]` | `tasks.length === 0`；`unscheduled.length === 0` |

### 7.2 ProjectGantt.spec.ts

**文件**：`apps/web/src/views/projects/ProjectGantt.spec.ts`

**Mock 方式**：

```typescript
const { pushMock, ganttConstructorMock, changeViewModeMock } = vi.hoisted(() => ({
  pushMock: vi.fn(),
  ganttConstructorMock: vi.fn(),
  changeViewModeMock: vi.fn(),
}));

vi.mock('vue-router', () => ({ useRouter: () => ({ push: pushMock }) }));
vi.mock('frappe-gantt', () => ({
  default: ganttConstructorMock,
}));
vi.mock('../../api/projects', () => ({
  getProjectGantt: vi.fn(),
}));

import ProjectGantt from './ProjectGantt.vue';
import { getProjectGantt } from '../../api/projects';

const mockedGetProjectGantt = vi.mocked(getProjectGantt);
```

**注意**：`ganttConstructorMock` 需要返回一个带 `change_view_mode` 方法的实例：

```typescript
ganttConstructorMock.mockImplementation(() => ({
  change_view_mode: changeViewModeMock,
}));
```

**前置数据**：

```typescript
const GANTT_RESPONSE = {
  project: { id: 1, code: 'PRJ-001', name: '研发工作台', status: 'active' },
  can_manage: true,
  tasks: [
    {
      id: 100,
      task_no: 'T-001',
      title: '实现登录接口',
      owner_id: 10,
      owner_name: '张三',
      status: 'active',
      progress: 50,
      start_date: '2025-01-01',
      due_date: '2025-01-15',
      predecessor_task_id: null,
      predecessor_lag_days: 0,
    },
    {
      id: 101,
      task_no: 'T-002',
      title: '实现鉴权接口',
      owner_id: 11,
      owner_name: '李四',
      status: 'todo',
      progress: 0,
      start_date: '2025-01-16',
      due_date: '2025-01-20',
      predecessor_task_id: 100,
      predecessor_lag_days: 2,
    },
  ],
};
```

**用例清单**：

| # | describe/it 名称 | 前置数据 | 断言 |
|---|---|---|---|
| 1 | `ProjectGantt > 加载后创建 Gantt 且传入正确 tasks 数量和 readonly` | `mockedGetProjectGantt.mockResolvedValue(GANTT_RESPONSE)`，挂载，`await flushPromises()` | `ganttConstructorMock` 被调用 1 次；第二个参数（tasks）长度 === 2；第三个参数（options）包含 `readonly: true` |
| 2 | `ProjectGantt > 切换视图调用 change_view_mode` | 同上，挂载后点击「周」按钮 | `changeViewModeMock` 被调用，参数为 `'Week'` |
| 3 | `ProjectGantt > 空数据显示 ElEmpty 且不创建 Gantt` | `mockedGetProjectGantt.mockResolvedValue({ ...GANTT_RESPONSE, tasks: [] })`，挂载，`await flushPromises()` | `wrapper.text()` 包含「暂无可排期的任务」；`ganttConstructorMock` 未被调用 |
| 4 | `ProjectGantt > 接口失败显示 ElAlert 错误文案` | `mockedGetProjectGantt.mockRejectedValue(new Error('项目不存在'))`，挂载，`await flushPromises()` | `wrapper.text()` 包含「项目不存在」；`ganttConstructorMock` 未被调用 |
| 5 | `ProjectGantt > 点击任务条跳转 /tasks/:id` | 同上，挂载后模拟 `on_click` 回调 | 从 `ganttConstructorMock` 的调用参数中取出 `on_click`，调用 `on_click({ id: '100' })`；`pushMock` 被调用，参数为 `'/tasks/100'` |
| 6 | `ProjectGantt > 未排期任务显示在列表` | `mockedGetProjectGantt.mockResolvedValue({ ...GANTT_RESPONSE, tasks: [GANTT_RESPONSE.tasks[0], { ...GANTT_RESPONSE.tasks[1], start_date: null }] })`，挂载，`await flushPromises()` | `wrapper.text()` 包含「未排期任务 1 个」；`wrapper.text()` 包含「实现鉴权接口」 |

**测试触发方式**：
- 点击视图切换按钮：`await wrapper.find('[data-testid="view-mode-week"]').trigger('click')`。**写手注意**：`ElRadioButton` 在 jsdom 下渲染为 label，给每个 `ElRadioButton` 加 `data-testid` 属性（如 `view-mode-day`、`view-mode-week`、`view-mode-month`）。
- 模拟 `on_click`：从 `ganttConstructorMock.mock.calls[0][2].on_click` 取出回调直接调用。

## 8 明确不准动的地方

1. **后端所有文件**：不修改。
2. **`apps/web/src/router/index.ts`**：不修改。
3. **`apps/web/src/config/menu.ts`**：不修改。
4. **`apps/web/src/layouts/AppShell.vue`**：不修改。
5. **`apps/web/src/api/client.ts`**：不修改。
6. **`apps/web/src/views/projects/ProjectListView.vue`**：不修改。
7. **`apps/web/src/views/projects/ProjectListView.spec.ts`**：不修改。
8. **`apps/web/src/stores/session.ts`**：不修改。
9. **`apps/web/src/composables/usePermission.ts`**：不修改。
10. **`apps/web/src/components/` 下所有文件**：不修改。
11. **`packages/shared/` 下所有文件**：不修改。
12. **`apps/web/src/views/` 下除 `projects/` 目录外的所有文件**：不修改。
13. **`apps/web/src/api/projects.ts`**：只追加 `getProjectGantt` 与类型，已有 `listProjects`、`getProject`、已有类型不得修改。
14. **`apps/web/package.json`**：只加 `"frappe-gantt": "1.4.0"` 一个依赖，其他不动。
15. **已有测试文件**：不得删除、不得修改已有用例。

## 9 DoD（验收标准）

1. `apps/web/package.json` 的 dependencies 中包含 `"frappe-gantt": "1.4.0"`，且没有其他改动。
2. `apps/web/src/api/projects.ts` 中追加了 `getProjectGantt` 函数、`ProjectGanttResponse` 接口、`ProjectGanttTaskRow` 接口；已有导出不变。
3. `getProjectGantt` 只经 `client.ts` 的 `get` 发起请求，路径 `/projects/${id}/gantt`。
4. `apps/web/src/views/projects/gantt-mapping.ts` 存在，导出 `toGanttTasks(rows, today)` 纯函数和 `GanttTask`、`GanttMappingResult` 类型。
5. `toGanttTasks` 映射规则正确：缺日期进 unscheduled；前置不在可排期列表不写依赖；accepted progress=100；custom_class 按 accepted → blocked → overdue → normal 顺序判断；`end == today` 不算逾期。
6. `apps/web/src/views/projects/ProjectGantt.vue` 存在，props 为 `projectId`、`canManage`、`status`；`canManage` 和 `status` 接收但不使用，代码注释说明留给 PRJ-06B。
7. `ProjectGantt.vue` 四态齐全：加载中 ElSkeleton；错误 ElAlert 显示后端 message；空 ElEmpty「暂无可排期的任务」且不创建 Gantt；有数据创建 Gantt 并显示工具栏和未排期列表。
8. Gantt 构造参数：`view_mode` 为当前视图模式，`readonly: true` 写死，`language: 'zh'`，`on_click` 跳转 `/tasks/:id`。
9. 视图切换：ElRadioGroup 日/周/月，调用 `gantt.change_view_mode('Day' | 'Week' | 'Month')`。
10. `onBeforeUnmount` 清理 Gantt 容器 DOM 并置空实例引用。
11. 四个 custom_class 样式用 scoped `:deep` 设置，颜色用 CSS 变量（normal 用 `var(--accent)`，done 用 `var(--success)`，blocked 用 `var(--muted)`，overdue 用 `var(--danger)` 或实际存在的红色变量）。
12. `apps/web/src/types/frappe-gantt.d.ts` 存在，声明了 `Gantt` 默认导出类、`GanttTask` 接口、`GanttOptions` 接口，模块名为 `'frappe-gantt'`。
13. `apps/web/src/views/projects/ProjectDetailView.vue` 的 ElTabs 中新增了「甘特」页签（tab 值 `gantt`），挂载 `<ProjectGantt :project-id :can-manage :status>`，支持 `?tab=gantt` 直达；其他内容不动。
14. `apps/web/src/views/projects/gantt-mapping.spec.ts` 存在，第 7.1 节列出的 8 个用例全部通过。
15. `apps/web/src/views/projects/ProjectGantt.spec.ts` 存在，第 7.2 节列出的 6 个用例全部通过。
16. 没有修改第 8 节列出的任何不准动的文件。
17. 测试命令 `pnpm --filter @rdw/web test -t "toGanttTasks"` 和 `pnpm --filter @rdw/web test -t "ProjectGantt"` 全部通过。
18. 构建命令 `pnpm --filter @rdw/web build` 无报错。
19. 类型检查命令 `pnpm --filter @rdw/web typecheck` 无报错。
## 10 总管审核修正（优先级高于上文）
1. 样式导入：frappe-gantt 1.4.0 的 package.json exports 只暴露 "."、"./timeline"、"./timeline.css"，**没有暴露 dist/frappe-gantt.css 子路径**，`import 'frappe-gantt/dist/frappe-gantt.css'` 在 Vite 下会报 Missing specifier。改为在 ProjectGantt.vue 里另起一个**非 scoped** 的 `<style>` 块写 `@import 'frappe-gantt';`（Vite 的 CSS 解析走 exports 的 "style" 条件，指向 dist/frappe-gantt.css）。JS 侧 `import Gantt from 'frappe-gantt'`（exports "." 的 import 条件 → dist/frappe-gantt.es.js）。若构建仍失败，在 concerns 里写明报错原文，不要改 vite.config.ts。
2. end 语义已核实（1.4.0 src/index.js：日期不带时间的 end 会被加 24 小时，"the last day is a full day"）：end 是**包含日**，所以映射 `end = due_date` 原样，不要 +1 天（与上文 6.1 一致）。
3. `language: 'zh'` 保留（1.4.0 用 Intl 按 language 格式化）。
4. 测试里 `vi.mock('frappe-gantt')` 时同时不要导入真实 CSS；vitest 默认不处理 CSS，`@import` 在 style 块里不影响测试。
