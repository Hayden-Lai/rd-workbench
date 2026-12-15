# PRJ-05B 前端项目列表页（Element Plus）、项目 API 客户端、路由与菜单

## 1 目标与范围

本任务只做前端，不改后端接口、请求参数和返回字段。

目标：
1. 新建项目 API 客户端 `apps/web/src/api/projects.ts`，只实现 `listProjects` 和 `getProject` 两个函数。
2. 新建项目列表页 `apps/web/src/views/projects/ProjectListView.vue`，用 Element Plus 组件，风格照 `docs/design/ui-guidelines.md` 与 `docs/design/reference-products.md` 的 Plane 风格。
3. 新建项目列表页测试 `apps/web/src/views/projects/ProjectListView.spec.ts`。
4. 在路由里新增 `projects` 和 `projects/:id` 两条路由。
5. 在菜单里新增「项目」菜单项。
6. 在 `AppShell.vue` 里给「项目」菜单加分组标题和图标。
7. 新建最小占位组件 `apps/web/src/views/projects/ProjectDetailView.vue`，避免构建失败。

**不在本任务内**：项目详情页的完整实现、新建项目弹窗、项目创建/编辑/删除接口调用。这些是后续任务。

**口径（不得改）**：
- 列表页副标题固定为「项目只做协作与进度汇总，不做个人排名」。
- 状态快捷标签：全部/进行中/已暂停/已完成/已取消，带数量，数量由当前已加载的全部项目在前端统计。
- 状态标签切换时前端过滤，不重复请求；关键词变化重新请求。
- 关键词搜索：回车或 300ms 防抖后重新请求 `keyword`。
- 表格列：编号（code，等宽字体）、名称（可点击，router-link 到 `/projects/:id`）、状态（彩色圆点+中文）、PM（pm_name）、成员数、任务（task_accepted/task_total）、进度（ElProgress 线形，stroke-width 6，显示百分比）、周期（plan_start ~ plan_end，无则「—」）、难度、优先级。
- 行点击也跳详情。
- 五态：加载中 ElSkeleton；错误 ElAlert 显示错误文案 + 「重试」按钮；空（无项目）ElEmpty「暂无项目」；筛选后空「没有符合条件的项目」；有数据表格。
- 「新建项目」按钮：本任务二选一——渲染但点击只 emit/打开占位，或者不渲染。**本规格选择：渲染按钮，但点击后只弹一个占位提示（不做弹窗）**。按钮仅 `hasPermission('project.create')` 时显示。

## 2 要改/新建的文件清单

| 文件 | 操作 | 说明 |
|---|---|---|
| `apps/web/src/api/projects.ts` | 新建 | 项目 API 客户端，只实现 `listProjects` 和 `getProject` |
| `apps/web/src/views/projects/ProjectListView.vue` | 新建 | 项目列表页，Element Plus 组件 |
| `apps/web/src/views/projects/ProjectListView.spec.ts` | 新建 | 列表页测试 |
| `apps/web/src/views/projects/ProjectDetailView.vue` | 新建 | 最小占位组件，只显示 PageHeader「项目详情」和「建设中」 |
| `apps/web/src/router/index.ts` | 修改 | 只新增 2 条路由：`projects` 和 `projects/:id` |
| `apps/web/src/config/menu.ts` | 修改 | 只新增 1 个菜单项：`projects` |
| `apps/web/src/layouts/AppShell.vue` | 修改 | 只在 `MENU_GROUP_TITLES` 加 `projects: '工作'`，在 `menuIconPaths` 加 `projects` 图标路径 |

**明确不准动的文件**：
- `apps/web/src/api/client.ts`
- `apps/web/src/stores/session.ts`
- `apps/web/src/composables/usePermission.ts`
- `apps/web/src/components/` 下所有文件
- `apps/web/src/views/support/` 下所有文件
- `apps/web/src/views/` 下除 `projects/` 目录外的所有文件
- `apps/web/src/router/index.ts` 中除新增 2 条路由外的所有内容
- `apps/web/src/config/menu.ts` 中除新增 1 个菜单项外的所有内容
- `apps/web/src/layouts/AppShell.vue` 中除 `MENU_GROUP_TITLES` 和 `menuIconPaths` 两处新增外的所有内容
- 后端所有文件
- `packages/shared/` 下所有文件

## 3 现有代码原文摘录

### 3.1 后端接口响应示例（PRJ-02A 规格 4.1/4.2，原文）

出处：`docs/specs/PRJ-02A.md`

**GET /projects 响应 200**：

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

### 3.3 work-types.ts 的 API 客户端写法（原文，照这个风格写 projects.ts）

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

### 3.4 路由现有 children 数组（原文，只摘录需要对照的部分）

出处：`apps/web/src/router/index.ts`

```typescript
{
  path: 'team-plan',
  name: 'team-plan',
  component: () => import('../views/TeamPlanView.vue'),
  meta: { title: '团队计划', permission: 'team_plan.view' },
},
{
  path: 'tasks/new',
  name: 'task-new',
  component: () => import('../views/NewTaskView.vue'),
  meta: { title: '新建任务', permission: 'task.create' },
},
```

### 3.5 菜单现有「团队计划」项（原文）

出处：`apps/web/src/config/menu.ts`

```typescript
{
  key: 'team-plan',
  label: '团队计划',
  path: '/team-plan',
  permission: 'team_plan.view',
},
{
  key: 'task-create',
  label: '新建任务',
  path: '/tasks/new',
  permission: 'task.create',
},
```

### 3.6 AppShell.vue 的 MENU_GROUP_TITLES（原文）

出处：`apps/web/src/layouts/AppShell.vue`

```typescript
const MENU_GROUP_TITLES: Record<string, string> = {
  dashboard: '工作',
  'my-work': '工作',
  'team-plan': '工作',
  'task-create': '工作',
  acceptance: '审批与结算',
  settlement: '审批与结算',
  'my-points': '审批与结算',
  notifications: '协作',
  'suggestions/view': '协作',
  'support/view': '协作',
  'content-demand': '协作',
  settings: '设置',
};
```

### 3.7 AppShell.vue 的 menuIconPaths（原文，只摘录开头和结尾）

出处：`apps/web/src/layouts/AppShell.vue`

```typescript
const menuIconPaths: Record<string, string> = {
  dashboard: 'M3 10.75 12 3l9 7.75M5 9.5V21h14V9.5M9 21v-5h6v5',
  'my-work': 'M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM9 8h6M9 12h6M9 16h4',
  'team-plan': 'M17 20h4v-2a3 3 0 0 0-5.4-1.9M17 20h-4m4 0v-2m-4 2v-2M9 20H4v-2a3 3 0 0 1 5.4-1.9M9 20v-2M7 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM17 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  'task-create': 'M12 5v14M5 12h14',
  // ... 中间省略 ...
  'support/new': 'M12 5v14M5 12h14',
};
```

### 3.8 session store 的 hasPermission（原文）

出处：`apps/web/src/stores/session.ts`

```typescript
hasPermission(code: string): boolean {
  return this.permissions.includes(code) || this.permissions.includes('*');
},
```

### 3.9 SupportListView.spec.ts 的测试写法（原文，照这个风格写测试）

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

### 3.10 PageHeader 组件（原文，从现有页面引用方式确认）

出处：`apps/web/src/views/support/SupportListView.vue` 的头部写法（本任务列表页头部照此风格，但用 PageHeader 组件）

```html
<header class="support-head">
  <div>
    <h1>支持中心</h1>
    <p class="support-subtitle">客户支持单提交、处理与验收</p>
  </div>
  <BaseButton
    v-if="canCreate"
    type="button"
    variant="primary"
    size="sm"
    @click="router.push('/support/new')"
  >
    新建支持单
  </BaseButton>
</header>
```

**注意**：任务大纲要求「页面头部用现有 PageHeader 组件」。PageHeader 组件的具体 props 以 `apps/web/src/components/` 下实际文件为准。如果 PageHeader 组件不存在或 props 不明确，按以下方式处理：在 `ProjectListView.vue` 里用 `<PageHeader title="项目" subtitle="项目只做协作与进度汇总，不做个人排名" />`，右侧按钮通过默认插槽传入。**写代码前先打开 `apps/web/src/components/` 确认 PageHeader 的实际文件名和 props**。

### 3.11 Element Plus 按需导入方式（任务大纲原文）

出处：任务大纲

```
按需 import { ElTable, ElTableColumn, ElTag, ElProgress, ElInput, ElSelect, ElOption, ElButton, ElEmpty, ElSkeleton, ElAlert } from 'element-plus'，并 import 对应 'element-plus/es/components/<name>/style/css'；不要 app.use 全量注册
```

## 4 接口定义

### 4.1 listProjects

- **函数签名**：

```typescript
export async function listProjects(params?: {
  status?: string;
  keyword?: string;
}): Promise<ProjectSummary[]>
```

- **HTTP 请求**：`GET /projects`，query 参数 `status`、`keyword`，只传非空值。
- **响应**：后端返回 `{ items: ProjectSummary[] }`，函数返回 `response.items`。
- **字段归一化**：数字字段用 `Number()` 归一化。具体字段见下方类型定义。

**请求示例**：

```typescript
// 无参数
await listProjects();

// 带状态
await listProjects({ status: 'active' });

// 带关键词
await listProjects({ keyword: '研发' });

// 带状态和关键词
await listProjects({ status: 'paused', keyword: '网关' });
```

**响应示例**（后端返回，函数内部处理后返回 items）：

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

**错误**（由 client.ts 统一抛出 `ApiError`，本函数不额外处理）：

| 错误码 | HTTP 状态 | 中文文案 | 触发条件 |
|---|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 | `status` 不在枚举内 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 | 当前用户无 `project.view` 权限（如销售） |

### 4.2 getProject

- **函数签名**：

```typescript
export async function getProject(id: number): Promise<ProjectDetail>
```

- **HTTP 请求**：`GET /projects/:id`。
- **响应**：后端直接返回 `ProjectDetail` 对象，函数返回该对象。
- **字段归一化**：数字字段用 `Number()` 归一化。

**请求示例**：

```typescript
await getProject(1);
```

**响应示例**（后端返回，函数内部处理后返回）：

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

**错误**（由 client.ts 统一抛出 `ApiError`，本函数不额外处理）：

| 错误码 | HTTP 状态 | 中文文案 | 触发条件 |
|---|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 | `id` 不是正整数 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 | 当前用户无 `project.view` 权限（如销售） |
| `NOT_FOUND` | 404 | 项目不存在 | 项目不存在、已软删、或当前用户不可见 |

### 4.3 类型定义

```typescript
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
```

**归一化规则**：
- `id`、`pm_id`、`member_count`、`task_total`、`task_accepted`、`progress`、`user_id`、`open_task_count` 用 `Number()` 归一化。
- `plan_start`、`plan_end`、`paused_at` 为 `null` 时保持 `null`，为字符串时保持字符串。
- `can_manage`、`show_points`、`is_pm`、`done` 用 `Boolean()` 归一化。
- `deliverables`、`members` 为数组时保持数组，为 `undefined` 或 `null` 时用 `[]`。

## 5 权限矩阵

| 角色 | 是否发请求 | 是否显示菜单 | 是否显示「新建项目」按钮 | 说明 |
|---|---|---|---|---|
| 销售 | 不发请求 | 不显示 | 不显示 | 无 `project.view` 权限，路由守卫拦截，菜单自然不显示 |
| 工程师（有 project.view） | 发请求 | 显示 | 看是否有 `project.create` | 列表页正常显示 |
| 工程师（无 project.view） | 不发请求 | 不显示 | 不显示 | 路由守卫拦截 |
| 组长 | 发请求 | 显示 | 看是否有 `project.create` | 列表页正常显示 |
| 经理 | 发请求 | 显示 | 看是否有 `project.create` | 列表页正常显示 |
| BOSS | 发请求 | 显示 | 显示（`*` 包含 project.create） | 列表页正常显示 |
| 本项目 PM | 发请求 | 显示 | 看是否有 `project.create` | 列表页正常显示 |

**说明**：
- 菜单显示由 `menu.ts` 的 `permission: 'project.view'` 控制，`AppShell.vue` 的 `canSee` 函数过滤。
- 路由守卫由 `router/index.ts` 的 `meta.permission: 'project.view'` 控制。
- 「新建项目」按钮由 `hasPermission('project.create')` 控制，`hasPermission` 来自 `usePermission` composable 或 `sessionStore.hasPermission`。
- 前端隐藏不等于安全，后端独立鉴权（PRJ-02A 已实现）。

## 6 业务规则与边界情况

### 6.1 状态快捷标签

- 标签列表固定为：全部、进行中、已暂停、已完成、已取消。
- 对应状态值：全部（无筛选）、进行中（`active`）、已暂停（`paused`）、已完成（`completed`）、已取消（`cancelled`）。
- 数量统计：基于**当前已加载的全部项目**（即 `listProjects()` 返回的完整列表，不含 status 筛选）在前端统计。
- 数量显示在标签文字后面，例如「进行中 3」。
- 切换标签时**前端过滤**，不重新请求接口。
- 默认选中「全部」。

**算例**：
- 已加载项目：`[active, active, paused, completed, cancelled]`
- 「全部」数量 = 5
- 「进行中」数量 = 2
- 「已暂停」数量 = 1
- 「已完成」数量 = 1
- 「已取消」数量 = 1
- 点击「已暂停」后，表格只显示 1 行（paused 项目）。

### 6.2 关键词搜索

- 输入框 placeholder：「搜索项目名称或编号」。
- 触发方式：回车（`@keyup.enter`）或 300ms 防抖（`@input` 后 300ms 无新输入则触发）。
- 触发后重新请求 `listProjects({ keyword })`，`keyword` 为 trim 后的值，空字符串不传。
- 防抖实现：用 `setTimeout` + `clearTimeout`，组件卸载时 `clearTimeout`。
- 关键词变化时，状态标签**保持当前选中状态**，但数量统计基于**新加载的全部项目**重新计算。

**算例**：
- 当前选中「进行中」，输入「研发」后触发请求 `listProjects({ keyword: '研发' })`。
- 返回 3 个项目：`[active, active, paused]`。
- 「全部」数量 = 3，「进行中」数量 = 2，「已暂停」数量 = 1，其他为 0。
- 表格显示 2 行（进行中且匹配「研发」的项目）。

### 6.3 状态筛选与关键词的组合

- 状态筛选在前端做，关键词筛选在后端做。
- 请求参数：`listProjects({ keyword })` 只传 keyword，不传 status。
- 前端过滤：`filteredProjects = allProjects.filter(p => activeStatus === 'all' || p.status === activeStatus)`。
- 关键词变化时重新请求，状态标签保持当前选中。

### 6.4 五态判断条件

按以下顺序判断：

1. **加载中**：`loading === true` → 显示 `ElSkeleton`（`<el-skeleton :rows="6" animated />`）。
2. **错误**：`loading === false && error !== ''` → 显示 `ElAlert`（type="error"，显示 error 文案）+ 「重试」按钮（`ElButton`，点击后重新调用 `load()`）。
3. **空（无项目）**：`loading === false && error === '' && allProjects.length === 0` → 显示 `ElEmpty`，description「暂无项目」。
4. **筛选后空**：`loading === false && error === '' && allProjects.length > 0 && filteredProjects.length === 0` → 显示 `ElEmpty`，description「没有符合条件的项目」。
5. **有数据**：`loading === false && error === '' && filteredProjects.length > 0` → 显示表格。

### 6.5 表格列

| 列 | 字段 | 显示方式 |
|---|---|---|
| 编号 | `code` | 等宽字体（`font-family: var(--font-mono)`），可点击跳详情 |
| 名称 | `name` | `router-link` 到 `/projects/:id`，可点击 |
| 状态 | `status` | 彩色圆点 + 中文：进行中（active，蓝）、已暂停（paused，琥珀）、已完成（completed，绿）、已取消（cancelled，灰） |
| PM | `pm_name` | 纯文本 |
| 成员数 | `member_count` | 纯文本，数字右对齐 |
| 任务 | `task_accepted/task_total` | 纯文本，格式 `3/10` |
| 进度 | `progress` | `ElProgress` 线形，`stroke-width="6"`，显示百分比（`<el-progress :percentage="row.progress" :stroke-width="6" />`） |
| 周期 | `plan_start` ~ `plan_end` | 有值显示 `2025-01-01 ~ 2025-03-31`，无值（null）显示「—」 |
| 难度 | `difficulty` | 纯文本 |
| 优先级 | `priority` | 纯文本 |

**行点击跳详情**：`<el-table @row-click="handleRowClick">`，`handleRowClick(row)` 里 `router.push(\`/projects/${row.id}\`)`。名称列的 router-link 点击时阻止冒泡（`@click.stop`），避免重复跳转。

### 6.6 状态圆点颜色

用 CSS 变量，不写硬编码色值：

| 状态 | 中文 | CSS 变量 |
|---|---|---|
| `active` | 进行中 | `var(--state-info)`（蓝） |
| `paused` | 已暂停 | `var(--state-warning)`（琥珀） |
| `completed` | 已完成 | `var(--state-success)`（绿） |
| `cancelled` | 已取消 | `var(--muted)`（灰） |

**注意**：如果现有 CSS 变量名不是 `--state-info`、`--state-warning`、`--state-success`、`--muted`，以 `apps/web/src/styles/` 下实际定义的变量名为准。写代码前先确认。

### 6.7 新建项目按钮

- 仅 `hasPermission('project.create')` 时渲染。
- 点击后本任务只弹一个占位提示（例如 `ElMessage.info('新建项目功能即将上线')` 或简单的 alert），**不做弹窗**。
- 如果 `ElMessage` 不在允许导入的组件列表里，用 `window.alert('新建项目功能即将上线')` 或直接不响应点击。**本规格选择：点击后不响应（按钮存在但无操作），在代码注释里写明「下一个任务实现弹窗」**。

### 6.8 边界情况

- `plan_start` 或 `plan_end` 为 `null` 时，周期列显示「—」。
- `progress` 为 0 时，`ElProgress` 显示 0%，不报错。
- `task_total` 为 0 时，任务列显示 `0/0`。
- `member_count` 为 0 时，成员数列显示 `0`。
- 接口返回空数组 `[]` 时，显示「暂无项目」。
- 接口 reject 时，显示错误文案和「重试」按钮。
- 组件卸载时清理防抖 timer。

## 7 必须新增的测试用例清单

测试文件：`apps/web/src/views/projects/ProjectListView.spec.ts`

**Mock 方式**：
- `vi.mock('../../api/projects', () => ({ listProjects: vi.fn(), getProject: vi.fn() }))`
- `vi.mock('vue-router', () => ({ useRouter: () => ({ push: pushMock }), RouterLink: RouterLinkStub }))`
- 用 `createPinia` + `setActivePinia` + `useSessionStore().$patch({ roles, permissions })` 设置权限。
- Element Plus 组件在 jsdom 下查找用 class（`.el-table__row` 等）或 `data-testid`。**本规格选择：在模板里给关键元素加 `data-testid`**，测试里用 `wrapper.find('[data-testid="..."]')` 查找。

**前置数据**：

```typescript
const PROJECTS: ProjectSummary[] = [
  {
    id: 1,
    code: 'PRJ-001',
    name: '研发工作台',
    description: '研发工作台项目',
    difficulty: 'M',
    priority: 'P2',
    status: 'active',
    pm_id: 10,
    pm_name: '张三',
    member_count: 5,
    task_total: 10,
    task_accepted: 3,
    progress: 83,
    plan_start: '2025-01-01',
    plan_end: '2025-03-31',
    can_manage: true,
  },
  {
    id: 2,
    code: 'PRJ-002',
    name: '网关项目',
    description: '网关项目',
    difficulty: 'L',
    priority: 'P1',
    status: 'paused',
    pm_id: 11,
    pm_name: '李四',
    member_count: 3,
    task_total: 5,
    task_accepted: 1,
    progress: 40,
    plan_start: '2025-02-01',
    plan_end: null,
    can_manage: false,
  },
];
```

**用例清单**：

| # | describe/it 名称 | 前置数据 | 断言 |
|---|---|---|---|
| 1 | `project list view > 加载后渲染 2 行` | `mockedListProjects.mockResolvedValue(PROJECTS)`，挂载，`await flushPromises()` | `wrapper.findAll('.el-table__row').length === 2`；`wrapper.text()` 包含「PRJ-001」「研发工作台」「83%」「张三」「3/10」 |
| 2 | `project list view > 点「已暂停」标签只剩 paused 项目` | 同上，挂载后点击「已暂停」标签 | `wrapper.findAll('.el-table__row').length === 1`；`wrapper.text()` 包含「网关项目」；`wrapper.text()` 不包含「研发工作台」 |
| 3 | `project list view > 接口 reject 时显示错误与重试按钮，点重试再次调用 listProjects` | `mockedListProjects.mockRejectedValueOnce(new Error('boom')).mockResolvedValueOnce(PROJECTS)`，挂载，`await flushPromises()` | 第一次：`wrapper.text()` 包含错误文案；`wrapper.find('[data-testid="retry-button"]')` 存在。点击重试，`await flushPromises()`：`mockedListProjects` 被调用 2 次；`wrapper.findAll('.el-table__row').length === 2` |
| 4 | `project list view > 空数组显示「暂无项目」` | `mockedListProjects.mockResolvedValue([])`，挂载，`await flushPromises()` | `wrapper.text()` 包含「暂无项目」 |
| 5 | `project list view > 无 project.create 权限不显示「新建项目」按钮` | `mockedListProjects.mockResolvedValue(PROJECTS)`，`mountView(['engineer'], ['project.view'])`，`await flushPromises()` | `wrapper.find('[data-testid="create-project-button"]')` 不存在 |
| 6 | `project list view > 有 project.create 权限显示「新建项目」按钮` | `mockedListProjects.mockResolvedValue(PROJECTS)`，`mountView(['manager'], ['project.view', 'project.create'])`，`await flushPromises()` | `wrapper.find('[data-testid="create-project-button"]')` 存在 |
| 7 | `project list view > 关键词搜索触发重新请求` | `mockedListProjects.mockResolvedValue(PROJECTS)`，挂载，`await flushPromises()`，在搜索框输入「研发」并触发回车 | `mockedListProjects` 被调用 2 次，第二次参数包含 `{ keyword: '研发' }` |

**测试触发方式**：
- 点击标签：`await wrapper.find('[data-testid="status-tab-paused"]').trigger('click')`。
- 点击重试：`await wrapper.find('[data-testid="retry-button"]').trigger('click')`。
- 搜索框输入：`await wrapper.find('[data-testid="keyword-input"]').setValue('研发')`，然后 `await wrapper.find('[data-testid="keyword-input"]').trigger('keyup.enter')`。
- 防抖测试（可选）：用 `vi.useFakeTimers()` + `vi.advanceTimersByTime(300)`。

**已有用例不得删除**：本任务只新增测试文件，不修改任何已有测试文件。

## 8 明确不准动的地方

1. **`apps/web/src/api/client.ts`**：不修改。
2. **`apps/web/src/stores/session.ts`**：不修改。
3. **`apps/web/src/composables/usePermission.ts`**：不修改。
4. **`apps/web/src/components/` 下所有文件**：不修改。
5. **`apps/web/src/views/support/` 下所有文件**：不修改。
6. **`apps/web/src/views/` 下除 `projects/` 目录外的所有文件**：不修改。
7. **`apps/web/src/router/index.ts`**：只新增 2 条路由，其他内容不动。
8. **`apps/web/src/config/menu.ts`**：只新增 1 个菜单项，其他内容不动。
9. **`apps/web/src/layouts/AppShell.vue`**：只在 `MENU_GROUP_TITLES` 加 `projects: '工作'`，在 `menuIconPaths` 加 `projects` 图标路径，其他内容不动。
10. **后端所有文件**：不修改。
11. **`packages/shared/` 下所有文件**：不修改。
12. **已有测试文件**：不得删除、不得修改已有用例。

## 9 DoD（验收标准）

1. `apps/web/src/api/projects.ts` 存在，导出 `listProjects`、`getProject`、`ProjectSummary`、`ProjectDetail`、`ProjectMember`、`ProjectStatus` 类型。
2. `listProjects` 只经 `client.ts` 的 `get` 发起请求，路径 `/projects`，query 参数只传非空值。
3. `getProject` 只经 `client.ts` 的 `get` 发起请求，路径 `/projects/:id`。
4. 类型字段名与后端 snake_case 一致（`pm_id`、`pm_name`、`member_count`、`task_total`、`task_accepted`、`plan_start`、`plan_end`、`can_manage`、`show_points`、`user_id`、`display_name`、`member_role`、`is_pm`、`open_task_count`、`paused_at`、`created_at`），不做 camelCase 转换。
5. 数字字段用 `Number()` 归一化。
6. `apps/web/src/views/projects/ProjectListView.vue` 存在，用 Element Plus 按需导入（`ElTable`、`ElTableColumn`、`ElTag`、`ElProgress`、`ElInput`、`ElSelect`、`ElOption`、`ElButton`、`ElEmpty`、`ElSkeleton`、`ElAlert`），并 import 对应 `element-plus/es/components/<name>/style/css`。
7. 列表页头部用 PageHeader 组件，标题「项目」，副标题「项目只做协作与进度汇总，不做个人排名」。
8. 状态快捷标签：全部/进行中/已暂停/已完成/已取消，带数量，数量由当前已加载的全部项目在前端统计。
9. 状态标签切换时前端过滤，不重复请求；关键词变化重新请求。
10. 关键词搜索：回车或 300ms 防抖后重新请求 `keyword`。
11. 表格列完整：编号（等宽字体）、名称（router-link 到 `/projects/:id`）、状态（彩色圆点+中文）、PM、成员数、任务（`task_accepted/task_total`）、进度（ElProgress 线形，stroke-width 6，显示百分比）、周期（`plan_start ~ plan_end`，无则「—」）、难度、优先级。
12. 行点击跳详情。
13. 五态齐全：加载中 ElSkeleton；错误 ElAlert + 重试按钮；空 ElEmpty「暂无项目」；筛选后空 ElEmpty「没有符合条件的项目」；有数据表格。
14. 「新建项目」按钮仅 `hasPermission('project.create')` 时显示。
15. `apps/web/src/views/projects/ProjectDetailView.vue` 存在，只显示 PageHeader「项目详情」和「建设中」。
16. `apps/web/src/router/index.ts` 新增 2 条路由：`projects`（`meta: { title: '项目', permission: 'project.view' }`）和 `projects/:id`（`meta: { title: '项目详情', permission: 'project.view' }`）。
17. `apps/web/src/config/menu.ts` 在「团队计划」之后新增 `{ key: 'projects', label: '项目', path: '/projects', permission: 'project.view' }`。
18. `apps/web/src/layouts/AppShell.vue` 的 `MENU_GROUP_TITLES` 加 `projects: '工作'`，`menuIconPaths` 加 `projects` 图标路径。
19. `apps/web/src/views/projects/ProjectListView.spec.ts` 存在，第 7 节列出的 7 个用例全部通过。
20. 没有修改第 8 节列出的任何不准动的文件。
21. 测试命令 `pnpm --filter @rdw/web test -t "project list view"` 全部通过。
22. 构建命令 `pnpm --filter @rdw/web build` 无报错。
## 10 总管审核修正（优先级高于上文）
1. 状态圆点颜色用现有变量：active → var(--accent)，paused → var(--warn)，completed → var(--success)，cancelled → var(--muted)。等宽字体若 tokens.css 没有 --font-mono，就用 ui-monospace, SFMono-Regular, Menlo, monospace 字体栈（这是字体不是颜色，允许）。
2. 允许范围额外包含占位文件 apps/web/src/views/projects/ProjectDetailView.vue（只放 PageHeader「项目详情」+「建设中」文字），下一个任务会整体替换。
3. ElTable 在 jsdom 下若 .el-table__row 不渲染（宽度为 0 导致），测试改为给每行名称单元格加 data-testid="project-row-name" 并按它计数；写手自行选择能稳定通过的方式，写进 concerns。
4. 「新建项目」按钮点击暂不响应，代码注释写明「PRJ-05D 实现弹窗」。
