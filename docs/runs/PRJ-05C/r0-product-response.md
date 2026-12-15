# PRJ-05C 第 0 轮 product 原始回复（2026-12-15 15:57:28 北京时间）

# PRJ-05C 前端项目详情页（只读：概览、任务、成员三个页签）开发规格

## 1 目标与范围

本任务只做前端，不改后端接口、请求参数和返回字段。

目标：
1. 把 PRJ-05B 建的占位组件 `apps/web/src/views/projects/ProjectDetailView.vue` 替换为真正的只读详情页。
2. 在 `apps/web/src/api/projects.ts` 追加 `listProjectTasks` 函数与 `ProjectTask` 类型，不改已有导出。
3. 新建详情页测试 `apps/web/src/views/projects/ProjectDetailView.spec.ts`。

**不在本任务内**：项目详情页的操作按钮（PRJ-05D 加）、项目创建/编辑/删除、成员管理操作。

**口径（不得改）**：
- 数据：路由参数 `id` → `getProject(id)`（PRJ-02A 详情接口）和 `listProjectTasks(id)`（PRJ-02C 任务列表接口）。两个请求并行。
- 详情 404 显示 ElEmpty「项目不存在或无权查看」+ 返回项目列表按钮；其他错误显示 ElAlert 错误文案（取后端 message）。
- 头部：PageHeader 标题 = 项目名，副标题 = 编号 code + 状态标签。右侧暂不放操作按钮。
- 页签 ElTabs：概览 / 任务 / 成员。默认概览；页签可用 query `?tab=tasks|members` 直达，切换时 router.replace 更新 query。
- 加载中显示 ElSkeleton。所有文案中文。

## 2 要改/新建的文件清单

| 文件 | 操作 | 说明 |
|---|---|---|
| `apps/web/src/views/projects/ProjectDetailView.vue` | 替换 | 把 PRJ-05B 的占位内容整体替换为真正的只读详情页 |
| `apps/web/src/views/projects/ProjectDetailView.spec.ts` | 新建 | 详情页测试 |
| `apps/web/src/api/projects.ts` | 修改 | 只追加 `listProjectTasks` 函数与 `ProjectTask` 类型，不改已有导出 |

**明确不准动的文件**：
- 后端所有文件
- `apps/web/src/router/index.ts`
- `apps/web/src/config/menu.ts`
- `apps/web/src/layouts/AppShell.vue`
- `apps/web/src/views/projects/ProjectListView.vue` 及其测试
- `apps/web/src/api/client.ts`
- `apps/web/src/stores/session.ts`
- `apps/web/src/composables/usePermission.ts`
- `apps/web/src/components/` 下所有文件
- `apps/web/src/views/` 下除 `projects/` 目录外的所有文件
- `packages/shared/` 下所有文件

## 3 现有代码原文摘录

### 3.1 后端接口响应示例（PRJ-02A 规格 4.2，原文）

出处：`docs/specs/PRJ-02A.md`

**GET /projects/:id 响应 200**：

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

### 3.2 后端任务列表接口响应示例（PRJ-02C 规格 4.5，原文）

出处：`docs/specs/PRJ-02C.md`

**GET /projects/:id/tasks 响应 200**：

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

### 3.3 client.ts 的 get 函数签名（原文）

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

### 3.4 PRJ-05B 已建的 projects.ts（原文，本任务只追加不改已有导出）

出处：`apps/web/src/api/projects.ts`（PRJ-05B 已建）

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

**注意**：以上是 PRJ-05B 规格中定义的写法。写代码前先打开 `apps/web/src/api/projects.ts` 确认实际内容，以仓库实际文件为准。本任务只追加，不改已有导出。

### 3.5 work-types.ts 的 API 客户端写法（原文，照这个风格追加 listProjectTasks）

出处：`apps/web/src/api/work-types.ts`

```typescript
import { del, get, patch, post } from './client';

export interface DodTemplateItem {
  deliverable: string;
  criteria: string;
  evidenceReq: string;
}

export interface WorkType {
  id: number;
  code: string;
  name: string;
  category: string;
  fixedPoints: number;
  defaultDays: number;
  acceptMode: string;
  dodTemplate: DodTemplateItem[];
  isSystem?: boolean;
  isActive?: boolean;
}

interface WorkTypeApiRow {
  id: number;
  code: string;
  name: string;
  category: string;
  fixed_points: number;
  default_days: number;
  accept_mode: string;
  is_system?: boolean;
  is_active?: boolean;
  dod_template?: Array<{
    deliverable?: string;
    criteria?: string;
    evidence_req?: string;
    evidenceReq?: string;
  }>;
}

interface WorkTypeListResponse {
  items: WorkTypeApiRow[];
  page: number;
  pageSize: number;
  total: number;
}

interface WorkTypeOptionsResponse {
  items: WorkTypeApiRow[];
}

function toWorkType(row: WorkTypeApiRow): WorkType {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    category: row.category,
    fixedPoints: row.fixed_points,
    defaultDays: row.default_days,
    acceptMode: row.accept_mode,
    dodTemplate: (row.dod_template ?? []).map((item) => ({
      deliverable: item.deliverable ?? '',
      criteria: item.criteria ?? '',
      evidenceReq: item.evidence_req ?? item.evidenceReq ?? '',
    })),
    isSystem: row.is_system ?? false,
    isActive: row.is_active ?? true,
  };
}

export async function listWorkTypes(): Promise<WorkType[]> {
  const response = await get<WorkTypeListResponse>('/work-types', {
    query: { page: 1, pageSize: 100 },
  });
  return response.items.map(toWorkType);
}
```

### 3.6 TaskDetailView.vue 的任务状态中文映射（原文，本任务照抄）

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
```

**注意**：任务状态中文映射在 `TaskDetailView.vue` 组件内部定义，不是共享导出。本任务在 `ProjectDetailView.vue` 内照抄一份，不改 `TaskDetailView.vue`。任务状态枚举值：`draft`、`todo`、`active`、`blocked`、`pending`、`accepted`、`rejected`、`cancelled`、`closed`。`closed` 不在 `TaskDetailView.vue` 的映射里，本任务补上：`closed: '已关闭'`。

### 3.7 SupportListView.spec.ts 的测试写法（原文，照这个风格写测试）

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

const ITEMS: SupportTicket[] = [
  {
    id: '1',
    ticketNo: 'ST-20261214-0001',
    title: '设备无法启动',
    customer: '客户甲',
    model: 'M1',
    fwVersion: '1.0.0',
    issue: '设备无法启动',
    repro: '上电',
    expectedAt: '2026-12-20',
    contact: '张三',
    priority: 'P1',
    tier: 'S2',
    status: 'pending_evaluation',
    submitterName: '销售一',
    createdAt: '2026-12-14T10:00:00Z',
    updatedAt: '2026-12-14T10:00:00Z',
  },
];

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

describe('support list roles', () => {
  it('销售仅显示我提交的页签，请求 scope=mine 且无分数列', async () => {
    const wrapper = mountView(['sales_ops'], ['support.view']);
    await flushPromises();

    expect(wrapper.text()).toContain('我提交的支持单');
    expect(wrapper.text()).not.toContain('内部支持');
    expect(mockedList).toHaveBeenCalledWith(
      expect.objectContaining({ scope: 'mine' }),
    );
    expect(wrapper.text()).not.toContain('分数');
    expect(wrapper.text()).not.toContain('积分');
    expect(wrapper.text()).not.toContain('结算');
  });
});
```

### 3.8 TaskDetailView.spec.ts 的 mock 写法（原文，照这个风格 mock api 模块）

出处：`apps/web/src/views/TaskDetailView.spec.ts`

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
```

### 3.9 PageHeader 组件（原文，从 PRJ-05B 规格确认）

出处：PRJ-05B 规格 3.10

```html
<PageHeader title="项目" subtitle="项目只做协作与进度汇总，不做个人排名" />
```

**注意**：PageHeader 组件的具体 props 以 `apps/web/src/components/` 下实际文件为准。写代码前先打开 `apps/web/src/components/` 确认 PageHeader 的实际文件名和 props。如果 PageHeader 不存在，按 PRJ-05B 规格 3.10 的处理方式：在组件里用 `<PageHeader title="..." subtitle="..." />`，右侧按钮通过默认插槽传入。

### 3.10 Element Plus 按需导入方式（任务大纲原文）

出处：任务大纲

```
按需 import { ElTable, ElTableColumn, ElTag, ElProgress, ElInput, ElSelect, ElOption, ElButton, ElEmpty, ElSkeleton, ElAlert } from 'element-plus'，并 import 对应 'element-plus/es/components/<name>/style/css'；不要 app.use 全量注册
```

本任务需要的 Element Plus 组件：`ElTabs`、`ElTabPane`、`ElTable`、`ElTableColumn`、`ElTag`、`ElProgress`、`ElEmpty`、`ElSkeleton`、`ElAlert`、`ElButton`。按需 import 组件和对应 `element-plus/es/components/<name>/style/css`。

### 3.11 PRJ-05B 列表页的状态颜色映射（原文，本任务照抄）

出处：PRJ-05B 规格 10（总管审核修正）

| 状态 | 中文 | CSS 变量 |
|---|---|---|
| `active` | 进行中 | `var(--accent)` |
| `paused` | 已暂停 | `var(--warn)` |
| `completed` | 已完成 | `var(--success)` |
| `cancelled` | 已取消 | `var(--muted)` |

**注意**：如果 PRJ-05B 列表页把状态映射写在组件内部，本任务在详情页内照抄一份，不得改列表页。写代码前先打开 `apps/web/src/views/projects/ProjectListView.vue` 确认实际的状态映射写法，照抄到详情页。

## 4 接口定义

### 4.1 listProjectTasks（新增）

- **函数签名**：

```typescript
export async function listProjectTasks(id: number): Promise<ProjectTask[]>
```

- **HTTP 请求**：`GET /projects/:id/tasks`。
- **响应**：后端返回 `{ items: ProjectTaskApiRow[] }`，函数返回 `response.items.map(toProjectTask)`。
- **字段归一化**：数字字段用 `Number()` 归一化。具体字段见下方类型定义。

**请求示例**：

```typescript
await listProjectTasks(1);
```

**响应示例**（后端返回，函数内部处理后返回 items）：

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

**错误**（由 client.ts 统一抛出 `ApiError`，本函数不额外处理）：

| 错误码 | HTTP 状态 | 中文文案 | 触发条件 |
|---|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 | `id` 不是正整数 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 | 当前用户无 `project.view` 权限（如销售） |
| `NOT_FOUND` | 404 | 项目不存在 | 项目不存在、已软删、或当前用户不可见 |

### 4.2 类型定义（新增）

```typescript
export type ProjectTaskStatus =
  | 'draft'
  | 'todo'
  | 'active'
  | 'blocked'
  | 'pending'
  | 'accepted'
  | 'rejected'
  | 'cancelled'
  | 'closed';

export interface ProjectTask {
  id: number;
  task_no: string;
  title: string;
  category: string;
  owner_id: number;
  owner_name: string;
  status: ProjectTaskStatus;
  progress: number;
  start_date: string;
  due_date: string;
  plan_days: number;
  fixed_points: number | null;
  predecessor_task_id: number | null;
  predecessor_lag_days: number;
}
```

**归一化规则**：
- `id`、`owner_id`、`progress`、`plan_days`、`predecessor_task_id`、`predecessor_lag_days` 用 `Number()` 归一化。
- `fixed_points`：为 `null` 时保持 `null`，否则用 `Number()` 归一化。
- `task_no`、`title`、`category`、`owner_name`、`status`、`start_date`、`due_date` 为字符串时保持字符串，为 `undefined` 或 `null` 时用 `''`。

**注意**：`ProjectTask` 类型字段名与后端 snake_case 一致，不做 camelCase 转换。这与 PRJ-05B 的 `ProjectSummary`、`ProjectDetail` 类型风格一致。

## 5 权限矩阵

| 角色 | 是否发请求 | 是否显示页面 | 说明 |
|---|---|---|---|
| 销售 | 不发请求 | 不显示 | 无 `project.view` 权限，路由守卫拦截 |
| 工程师（有 project.view，是项目 PM/member/observer） | 发请求 | 显示 | 详情页正常显示 |
| 工程师（有 project.view，非项目成员） | 发请求 | 显示 404 空状态 | 后端返回 404，前端显示「项目不存在或无权查看」 |
| 组长（有 project.view，数据范围 group 内） | 发请求 | 显示 | 详情页正常显示 |
| 组长（有 project.view，数据范围 group 外） | 发请求 | 显示 404 空状态 | 后端返回 404 |
| 经理 | 发请求 | 显示 | 详情页正常显示 |
| BOSS | 发请求 | 显示 | 详情页正常显示 |
| 本项目 PM | 发请求 | 显示 | 详情页正常显示 |

**说明**：
- 路由守卫由 `router/index.ts` 的 `meta.permission: 'project.view'` 控制（PRJ-05B 已建）。
- 前端隐藏不等于安全，后端独立鉴权（PRJ-02A 已实现）。
- 本任务详情页不显示任何操作按钮，所以没有按钮级权限判断。

## 6 业务规则与边界情况

### 6.1 数据加载

- 路由参数 `id` 从 `route.params.id` 取，用 `Number()` 转成数字。
- 两个请求并行：`Promise.all([getProject(id), listProjectTasks(id)])`。
- 详情 404 时：显示 ElEmpty「项目不存在或无权查看」+ 返回项目列表按钮（点击 `router.push('/projects')`）。
- 详情其他错误（403、500 等）：显示 ElAlert 错误文案（取后端 `ApiError.message`）。
- 任务列表请求失败：任务页签显示 ElAlert 错误文案，不阻塞概览和成员页签。

**四态判断条件（按顺序）**：

1. **加载中**：`loading === true` → 显示 `ElSkeleton`（`<el-skeleton :rows="6" animated />`）。
2. **404**：`loading === false && notFound === true` → 显示 `ElEmpty`，description「项目不存在或无权查看」，下方放一个 `ElButton`「返回项目列表」。
3. **其他错误**：`loading === false && notFound === false && error !== ''` → 显示 `ElAlert`（type="error"，显示 error 文案）。
4. **有数据**：`loading === false && notFound === false && error === '' && project !== null` → 显示头部 + 页签。

### 6.2 头部

- PageHeader 标题 = `project.name`。
- 副标题 = `project.code` + 状态标签。
- 状态标签用 `ElTag`，颜色映射照 PRJ-05B 列表页：

| 状态 | 中文 | CSS 变量 |
|---|---|---|
| `active` | 进行中 | `var(--accent)` |
| `paused` | 已暂停 | `var(--warn)` |
| `completed` | 已完成 | `var(--success)` |
| `cancelled` | 已取消 | `var(--muted)` |

- 右侧不放操作按钮（PRJ-05D 加）。

### 6.3 页签

- `ElTabs` 三个页签：概览 / 任务 / 成员。
- 默认选中「概览」。
- 页签可用 query `?tab=tasks|members` 直达：`onMounted` 时读 `route.query.tab`，值为 `'tasks'` 或 `'members'` 时设置 `activeTab` 为对应值。
- 切换页签时 `router.replace({ query: { ...route.query, tab: activeTab } })` 更新 query。
- 切回「概览」时 query 里 `tab` 参数移除（`router.replace({ query: { ...route.query, tab: undefined } })`）。

**算例**：
- 访问 `/projects/1` → 默认概览页签，query 无 tab。
- 访问 `/projects/1?tab=tasks` → 任务页签。
- 访问 `/projects/1?tab=members` → 成员页签。
- 访问 `/projects/1?tab=invalid` → 默认概览页签（无效值忽略）。
- 在任务页签点击「概览」→ 切换到概览，query 移除 tab。

### 6.4 概览页签

- 信息栏：PM（`pm_name`）、计划开始—结束（`plan_start ~ plan_end`，无则「—」）、难度（`difficulty`）、优先级（`priority`）、成员数（`member_count`）、任务完成（`task_accepted/task_total`）。
- `ElProgress` 显示 `progress`%，线形，`stroke-width="6"`。
- 描述：`description` 为空字符串时显示「暂无描述」。
- 交付物 DoD 清单只读：
  - 每条前面是勾或空圈：`done === true` 显示勾（✓），`done === false` 显示空圈（○）。
  - `done === true` 的条目划线变灰（CSS `text-decoration: line-through; color: var(--muted)`）。
  - 空数组显示「未设置交付物」。
- `status === 'paused'` 时显示一条 `ElAlert`「项目已暂停（暂停于 paused_at 日期）」。
  - `paused_at` 格式化为 `YYYY-MM-DD`（取前 10 个字符）。
  - `paused_at` 为 null 时只显示「项目已暂停」。

### 6.5 任务页签

- `ElTable` 列：
  - 标题：`router-link` 到 `/tasks/:id`，显示 `title`。
  - 负责人：`owner_name`。
  - 状态：任务状态中文名映射（照抄 TaskDetailView.vue 的 STATUS_TEXT，补 `closed: '已关闭'`）。
  - 计划开始：`start_date`。
  - 计划结束：`due_date`。
  - 积分列：仅 `project.show_points === true` 时显示，显示 `fixed_points`（null 显示「—」）。
- 空列表：`ElEmpty`「项目下还没有任务」。
- 任务列表加载失败：显示 `ElAlert` 错误文案。

**任务状态中文映射**：

```typescript
const TASK_STATUS_TEXT: Record<string, string> = {
  draft: '草稿',
  todo: '未开始',
  active: '进行中',
  blocked: '阻塞',
  pending: '待验收',
  accepted: '已验收',
  rejected: '已打回',
  cancelled: '已取消',
  closed: '已关闭',
};
function taskStatusText(status: string): string {
  return TASK_STATUS_TEXT[status] ?? status;
}
```

### 6.6 成员页签

- `ElTable` 列：
  - 姓名：`display_name`。
  - 角色：`is_pm === true` → `ElTag`「项目经理」；否则 `member_role === 'member'` → 「成员」，`member_role === 'observer'` → 「观察者」。
  - 进行中任务数：`open_task_count`。
- 空列表：`ElEmpty`「暂无成员」。

### 6.7 边界情况

- `plan_start` 或 `plan_end` 为 `null` 时，周期显示「—」。
- `progress` 为 0 时，`ElProgress` 显示 0%，不报错。
- `task_total` 为 0 时，任务完成显示 `0/0`。
- `member_count` 为 0 时，成员数显示 `0`。
- `deliverables` 为空数组时，显示「未设置交付物」。
- `description` 为空字符串时，显示「暂无描述」。
- `paused_at` 为 null 且 status 为 paused 时，只显示「项目已暂停」。
- `fixed_points` 为 null 时，积分列显示「—」。
- 任务列表为空数组时，显示「项目下还没有任务」。
- 成员列表为空数组时，显示「暂无成员」。
- 详情接口 reject 且不是 404 时，显示 ElAlert 错误文案。
- 任务列表接口 reject 时，任务页签显示 ElAlert 错误文案，概览和成员页签不受影响。

## 7 必须新增的测试用例清单

测试文件：`apps/web/src/views/projects/ProjectDetailView.spec.ts`

**Mock 方式**：
- `vi.mock('../../api/projects', () => ({ getProject: vi.fn(), listProjectTasks: vi.fn(), listProjects: vi.fn() }))`
- `vi.mock('vue-router', () => ({ useRoute: () => ({ params: { id: '1' }, query: {} }), useRouter: () => ({ push: pushMock, replace: replaceMock }), RouterLink: RouterLinkStub }))`
- 用 `createPinia` + `setActivePinia` + `useSessionStore().$patch({ roles, permissions })` 设置权限。
- Element Plus 组件在 jsdom 下查找用 `data-testid` 或 class。**本规格选择：在模板里给关键元素加 `data-testid`**，测试里用 `wrapper.find('[data-testid="..."]')` 查找。

**前置数据**：

```typescript
const PROJECT_DETAIL: ProjectDetail = {
  id: 1,
  code: 'PRJ-001',
  name: '研发工作台',
  description: '研发工作台项目',
  difficulty: 'M',
  priority: 'P2',
  status: 'active',
  pm_id: 10,
  pm_name: '张三',
  member_count: 2,
  task_total: 2,
  task_accepted: 1,
  progress: 50,
  plan_start: '2025-01-01',
  plan_end: '2025-03-31',
  can_manage: true,
  deliverables: [
    { text: '需求文档', done: true },
    { text: '接口文档', done: false },
  ],
  paused_at: null,
  created_at: '2025-01-01T00:00:00.000Z',
  show_points: true,
  members: [
    {
      user_id: 10,
      display_name: '张三',
      member_role: 'member',
      is_pm: true,
      open_task_count: 1,
    },
    {
      user_id: 11,
      display_name: '李四',
      member_role: 'observer',
      is_pm: false,
      open_task_count: 0,
    },
  ],
};

const PROJECT_TASKS: ProjectTask[] = [
  {
    id: 100,
    task_no: 'T-001',
    title: '实现登录接口',
    category: 'A',
    owner_id: 10,
    owner_name: '张三',
    status: 'active',
    progress: 50,
    start_date: '2025-01-01',
    due_date: '2025-01-15',
    plan_days: 10.5,
    fixed_points: 20,
    predecessor_task_id: null,
    predecessor_lag_days: 0,
  },
];
```

**用例清单**：

| # | describe/it 名称 | 前置数据 | 断言 |
|---|---|---|---|
| 1 | `project detail view > 正常渲染概览信息与进度` | `mockedGetProject.mockResolvedValue(PROJECT_DETAIL)`，`mockedListProjectTasks.mockResolvedValue(PROJECT_TASKS)`，挂载，`await flushPromises()` | `wrapper.text()` 包含「研发工作台」「PRJ-001」「张三」「50%」「1/2」「M」「P2」；`wrapper.find('[data-testid="progress-bar"]')` 存在 |
| 2 | `project detail view > show_points=false 时任务页签无积分列` | `mockedGetProject.mockResolvedValue({ ...PROJECT_DETAIL, show_points: false })`，`mockedListProjectTasks.mockResolvedValue(PROJECT_TASKS)`，挂载，`await flushPromises()`，点击「任务」页签 | `wrapper.find('[data-testid="task-points-column"]')` 不存在 |
| 3 | `project detail view > show_points=true 时任务页签有积分列` | `mockedGetProject.mockResolvedValue(PROJECT_DETAIL)`，`mockedListProjectTasks.mockResolvedValue(PROJECT_TASKS)`，挂载，`await flushPromises()`，点击「任务」页签 | `wrapper.find('[data-testid="task-points-column"]')` 存在 |
| 4 | `project detail view > 404 显示「项目不存在或无权查看」` | `mockedGetProject.mockRejectedValue(new ApiError({ code: 'NOT_FOUND', message: '项目不存在', status: 404 }))`，挂载，`await flushPromises()` | `wrapper.text()` 包含「项目不存在或无权查看」；`wrapper.find('[data-testid="back-to-list-button"]')` 存在 |
| 5 | `project detail view > ?tab=members 直达成员页签` | `vi.mock('vue-router', () => ({ useRoute: () => ({ params: { id: '1' }, query: { tab: 'members' } }), ... }))`，`mockedGetProject.mockResolvedValue(PROJECT_DETAIL)`，`mockedListProjectTasks.mockResolvedValue(PROJECT_TASKS)`，挂载，`await flushPromises()` | `wrapper.text()` 包含「张三」「李四」「项目经理」「观察者」 |
| 6 | `project detail view > observer 显示「观察者」、PM 显示「项目经理」` | `mockedGetProject.mockResolvedValue(PROJECT_DETAIL)`，`mockedListProjectTasks.mockResolvedValue(PROJECT_TASKS)`，挂载，`await flushPromises()`，点击「成员」页签 | `wrapper.text()` 包含「项目经理」「观察者」 |
| 7 | `project detail view > 交付物空数组显示「未设置交付物」` | `mockedGetProject.mockResolvedValue({ ...PROJECT_DETAIL, deliverables: [] })`，`mockedListProjectTasks.mockResolvedValue(PROJECT_TASKS)`，挂载，`await flushPromises()` | `wrapper.text()` 包含「未设置交付物」 |

**测试触发方式**：
- 点击页签：`await wrapper.find('[data-testid="tab-tasks"]').trigger('click')`，然后 `await flushPromises()`。
- 点击成员页签：`await wrapper.find('[data-testid="tab-members"]').trigger('click')`，然后 `await flushPromises()`。
- 点击返回按钮：`await wrapper.find('[data-testid="back-to-list-button"]').trigger('click')`，断言 `pushMock` 被调用，参数为 `/projects`。

**已有用例不得删除**：本任务只新增测试文件，不修改任何已有测试文件。

## 8 明确不准动的地方

1. **后端所有文件**：不修改。
2. **`apps/web/src/router/index.ts`**：不修改。
3. **`apps/web/src/config/menu.ts`**：不修改。
4. **`apps/web/src/layouts/AppShell.vue`**：不修改。
5. **`apps/web/src/views/projects/ProjectListView.vue`**：不修改。
6. **`apps/web/src/views/projects/ProjectListView.spec.ts`**：不修改。
7. **`apps/web/src/api/client.ts`**：不修改。
8. **`apps/web/src/stores/session.ts`**：不修改。
9. **`apps/web/src/composables/usePermission.ts`**：不修改。
10. **`apps/web/src/components/` 下所有文件**：不修改。
11. **`apps/web/src/views/` 下除 `projects/` 目录外的所有文件**：不修改。
12. **`packages/shared/` 下所有文件**：不修改。
13. **`apps/web/src/api/projects.ts` 中已有导出**：`listProjects`、`getProject`、`ProjectSummary`、`ProjectDetail`、`ProjectMember`、`ProjectStatus` 不得修改。
14. **已有测试文件**：不得删除、不得修改已有用例。

## 9 DoD（验收标准）

1. `apps/web/src/api/projects.ts` 追加了 `listProjectTasks` 函数和 `ProjectTask`、`ProjectTaskStatus` 类型，已有导出（`listProjects`、`getProject`、`ProjectSummary`、`ProjectDetail`、`ProjectMember`、`ProjectStatus`）未修改。
2. `listProjectTasks` 只经 `client.ts` 的 `get` 发起请求，路径 `/projects/:id/tasks`，返回 `response.items.map(toProjectTask)`。
3. `ProjectTask` 类型字段名与后端 snake_case 一致（`task_no`、`owner_id`、`owner_name`、`start_date`、`due_date`、`plan_days`、`fixed_points`、`predecessor_task_id`、`predecessor_lag_days`），不做 camelCase 转换。
4. 数字字段用 `Number()` 归一化，`fixed_points` 为 null 时保持 null。
5. `apps/web/src/views/projects/ProjectDetailView.vue` 存在，用 Element Plus 按需导入（`ElTabs`、`ElTabPane`、`ElTable`、`ElTableColumn`、`ElTag`、`ElProgress`、`ElEmpty`、`ElSkeleton`、`ElAlert`、`ElButton`），并 import 对应 `element-plus/es/components/<name>/style/css`。
6. 详情页头部用 PageHeader 组件，标题 = 项目名，副标题 = 编号 code + 状态标签（颜色映射照 PRJ-05B 列表页）。
7. 三个页签存在：概览 / 任务 / 成员，默认概览，query `?tab=tasks|members` 直达，切换时 router.replace 更新 query。
8. 概览页签：信息栏（PM、计划开始—结束、难度、优先级、成员数、任务完成）+ ElProgress 显示 progress%；描述空显示「暂无描述」；交付物 DoD 清单只读（done 的划线变灰，空数组显示「未设置交付物」）；paused 时显示 ElAlert「项目已暂停（暂停于 paused_at 日期）」。
9. 任务页签：ElTable 列（标题 router-link 到 `/tasks/:id`、负责人、状态中文名、计划开始、计划结束、积分列仅 show_points=true 时显示）；空列表 ElEmpty「项目下还没有任务」。
10. 成员页签：ElTable 列（姓名、角色 is_pm → 标签「项目经理」/ member_role member → 成员 / observer → 观察者、进行中任务数 open_task_count）。
11. 加载中显示 ElSkeleton；404 显示 ElEmpty「项目不存在或无权查看」+ 返回项目列表按钮；其他错误显示 ElAlert 错误文案（取后端 message）。
12. 任务状态中文映射照抄 TaskDetailView.vue 的 STATUS_TEXT，补 `closed: '已关闭'`。
13. `apps/web/src/views/projects/ProjectDetailView.spec.ts` 存在，第 7 节列出的 7 个用例全部通过。
14. 没有修改第 8 节列出的任何不准动的文件。
15. 测试命令 `pnpm --filter @rdw/web test -t "project detail view"` 全部通过。
16. 构建命令 `pnpm --filter @rdw/web build` 无报错。