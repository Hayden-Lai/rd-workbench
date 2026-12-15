# PRJ-05D 前端项目新建/编辑弹窗、成员管理、状态操作 开发规格

## 1 目标与范围

本任务只做前端，不改后端接口、请求参数和返回字段。

目标：
1. 在 `apps/web/src/api/projects.ts` 追加写操作 API 函数与类型。
2. 新建 `ProjectFormDialog.vue`：新建/编辑项目弹窗。
3. 新建 `ProjectStatusDialog.vue`：项目状态操作弹窗（暂停/恢复/完成/重开/取消）。
4. 修改 `ProjectListView.vue`：加「新建项目」按钮与弹窗挂载，成功后刷新列表并跳转。
5. 修改 `ProjectDetailView.vue`：加头部操作按钮、成员页签添加/移除、交付物勾选、弹窗挂载，成功后刷新。
6. 新增两个弹窗组件的测试文件。

**不在本任务内**：后端接口、路由、菜单、AppShell、client.ts。

**口径（不得改）**：
- 所有请求经 `apps/web/src/api/client.ts` 的 `get/post/patch/del` 发起。
- 错误提示用后端返回的 `message` 字段，通过 `ElMessage.error` 显示；422/409 不关闭弹窗。
- 权限判断用 `sessionStore.hasPermission(code)`。
- 详情页操作按钮仅 `detail.can_manage === true` 时显示。
- 成员页签操作仅 `detail.can_manage === true` 时显示。
- 交付物勾选仅 `detail.can_manage === true` 且项目 `status` 为 `active` 或 `paused` 时显示。

## 2 要改/新建的文件清单

| 文件 | 操作 | 说明 |
|---|---|---|
| `apps/web/src/api/projects.ts` | 修改 | 追加 `createProject`、`updateProject`、`deleteProject`、`listMemberOptions`、`addProjectMember`、`removeProjectMember`、`completeProject`、`reopenProject`、`pauseProject`、`resumeProject`、`cancelProject` 函数与相关类型 |
| `apps/web/src/views/projects/ProjectFormDialog.vue` | 新建 | 新建/编辑项目弹窗 |
| `apps/web/src/views/projects/ProjectFormDialog.spec.ts` | 新建 | 弹窗测试 |
| `apps/web/src/views/projects/ProjectStatusDialog.vue` | 新建 | 状态操作弹窗 |
| `apps/web/src/views/projects/ProjectStatusDialog.spec.ts` | 新建 | 状态操作弹窗测试 |
| `apps/web/src/views/projects/ProjectListView.vue` | 修改 | 只加「新建项目」按钮点击打开弹窗、弹窗挂载、成功后刷新列表并跳转 |
| `apps/web/src/views/projects/ProjectDetailView.vue` | 修改 | 只加头部操作按钮、成员页签添加/移除、交付物勾选、弹窗挂载、成功后刷新 |

**明确不准动的文件**：
- 后端所有文件
- `apps/web/src/api/client.ts`
- `apps/web/src/stores/session.ts`
- `apps/web/src/composables/usePermission.ts`
- `apps/web/src/components/` 下所有文件
- `apps/web/src/router/index.ts`
- `apps/web/src/config/menu.ts`
- `apps/web/src/layouts/AppShell.vue`
- `apps/web/src/views/projects/ProjectListView.spec.ts`（已有测试，不得修改已有用例，只可追加）
- `apps/web/src/views/projects/ProjectDetailView.spec.ts`（若存在，不得修改已有用例，只可追加）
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

### 3.2 client.ts 的 get/post/patch/del 函数签名（原文）

出处：`apps/web/src/api/client.ts`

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

export function del<T>(path: string, options?: RequestOptions): Promise<T> {
  return request<T>('DELETE', path, options);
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

### 3.3 现有 projects.ts 的 import 列表与类型（原文）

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

### 3.4 session store 的 hasPermission（原文）

出处：`apps/web/src/stores/session.ts`

```typescript
hasPermission(code: string): boolean {
  return this.permissions.includes(code) || this.permissions.includes('*');
},
```

### 3.5 SupportListView.spec.ts 的测试写法（原文，照这个风格写测试）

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

### 3.6 ProjectListView.vue 现有结构（PRJ-05B 已建，原文要点）

出处：`apps/web/src/views/projects/ProjectListView.vue`

```vue
<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { ElAlert, ElButton, ElEmpty, ElInput, ElProgress, ElSkeleton, ElTable, ElTableColumn } from 'element-plus';
import { listProjects, type ProjectSummary } from '../../api/projects';
import { useSessionStore } from '../../stores/session';

const router = useRouter();
const sessionStore = useSessionStore();

const loading = ref(false);
const error = ref('');
const allProjects = ref<ProjectSummary[]>([]);
const activeStatus = ref('all');
const keyword = ref('');
let debounceTimer: ReturnType<typeof setTimeout> | undefined;

const filteredProjects = computed(() => {
  if (activeStatus.value === 'all') {
    return allProjects.value;
  }
  return allProjects.value.filter((p) => p.status === activeStatus.value);
});

async function load() {
  loading.value = true;
  error.value = '';
  try {
    allProjects.value = await listProjects({
      keyword: keyword.value.trim() || undefined,
    });
  } catch (err) {
    error.value = err instanceof Error ? err.message : '加载失败';
  } finally {
    loading.value = false;
  }
}

function handleRowClick(row: ProjectSummary) {
  router.push(`/projects/${row.id}`);
}

onMounted(load);
onBeforeUnmount(() => {
  if (debounceTimer) {
    clearTimeout(debounceTimer);
  }
});
</script>
```

### 3.7 ProjectDetailView.vue 现有结构（PRJ-05B 已建占位，原文要点）

出处：`apps/web/src/views/projects/ProjectDetailView.vue`

```vue
<script setup lang="ts">
import PageHeader from '../../components/PageHeader.vue';
</script>

<template>
  <PageHeader title="项目详情" subtitle="建设中" />
</template>
```

**注意**：PRJ-05B 的占位组件可能只有 PageHeader。本任务需要大幅扩展此文件。写代码前先打开 `apps/web/src/views/projects/ProjectDetailView.vue` 确认实际内容。

### 3.8 PRJ-02B 规格 4.x 接口定义（原文，本任务 API 函数照此实现）

出处：`docs/specs/PRJ-02B.md`

**POST /projects 请求体**：

```json
{
  "name": "研发工作台",
  "code": "PRJ-001",
  "description": "研发工作台项目",
  "difficulty": "M",
  "priority": "P2",
  "pm_id": 10,
  "member_ids": [11, 12],
  "deliverables": ["需求文档", "接口文档"]
}
```

**POST /projects 响应 201**：同 `GET /projects/:id` 详情结构。

**PATCH /projects/:id 请求体**：

```json
{
  "name": "研发工作台二期",
  "deliverables": [
    { "text": "需求文档", "done": true },
    { "text": "接口文档", "done": false }
  ],
  "pm_id": 12
}
```

**PATCH /projects/:id 响应 200**：同 `GET /projects/:id` 详情结构。

**DELETE /projects/:id 响应 204**：无 body。

### 3.9 PRJ-02C 规格 4.1/4.3/4.4 接口定义（原文，本任务 API 函数照此实现）

出处：`docs/specs/PRJ-02C.md`

**GET /projects/member-options 响应 200**：

```json
{
  "items": [
    { "id": 10, "display_name": "张三" },
    { "id": 11, "display_name": "李四" }
  ]
}
```

**POST /projects/:id/members 请求体**：

```json
{
  "user_id": 11,
  "member_role": "member"
}
```

**POST /projects/:id/members 响应 201**：

```json
{
  "project_id": 1,
  "user_id": 11,
  "display_name": "李四",
  "member_role": "member",
  "joined_at": "2025-01-01T00:00:00.000Z"
}
```

**DELETE /projects/:id/members/:userId 响应 204**：无 body。

### 3.10 PRJ-03A 规格 4.1/4.2 接口定义（原文，本任务 API 函数照此实现）

出处：`docs/specs/PRJ-03A.md`

**POST /projects/:id/complete 请求体**：

```json
{
  "reason": "所有任务已验收，交付物已确认"
}
```

**POST /projects/:id/complete 响应 200**：同 `GET /projects/:id` 详情结构，`status` 为 `completed`。

**POST /projects/:id/reopen 请求体**：

```json
{
  "reason": "有任务被申诉推翻，需要重新处理"
}
```

**POST /projects/:id/reopen 响应 200**：同 `GET /projects/:id` 详情结构，`status` 为 `active`。

### 3.11 PRJ-03B 规格 4.1/4.2/4.3 接口定义（原文，本任务 API 函数照此实现）

出处：`docs/specs/PRJ-03B.md`

**POST /projects/:id/pause 请求体**：

```json
{
  "reason": "客户项目暂停，等待硬件到位"
}
```

**POST /projects/:id/pause 响应 200**：同 `GET /projects/:id` 详情结构，`status` 为 `paused`，`paused_at` 为暂停时间。

**POST /projects/:id/resume 请求体**：

```json
{
  "reason": "硬件已到位，恢复项目"
}
```

**POST /projects/:id/resume 响应 200**：

```json
{
  "project": {
    "id": 1,
    "code": "PRJ-001",
    "name": "研发工作台",
    "status": "active",
    "paused_at": null,
    "can_manage": true
  },
  "shifted_task_ids": [100, 101],
  "needs_manual_adjust": [102],
  "shift_workdays": 3
}
```

**POST /projects/:id/cancel 请求体**：

```json
{
  "reason": "项目终止"
}
```

**POST /projects/:id/cancel 响应 200**：

```json
{
  "project": {
    "id": 1,
    "code": "PRJ-001",
    "name": "研发工作台",
    "status": "cancelled",
    "can_manage": true
  },
  "cancelled_task_ids": [100, 101, 102]
}
```

### 3.12 错误码与 HTTP 状态（原文，只允许用这些）

出处：`packages/shared/src/errors.ts`

| 错误码 | HTTP 状态 | 中文文案 |
|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 |
| `NOT_FOUND` | 404 | 资源不存在 |
| `CONFLICT_DUPLICATE` | 409 | 数据重复 |
| `RULE_TASK_STATE_INVALID` | 422 | 任务当前状态不允许该操作 |
| `RULE_REASON_REQUIRED` | 422 | 必须填写原因 |

### 3.13 Element Plus 按需导入方式（任务大纲原文）

出处：任务大纲

```
按需 import { ElDialog, ElForm, ElFormItem, ElInput, ElSelect, ElOption, ElDatePicker, ElButton, ElCheckbox, ElMessage, ElMessageBox } from 'element-plus'，并 import 对应 'element-plus/es/components/<name>/style/css'；不要 app.use 全量注册
```

## 4 接口定义（API 函数）

### 4.1 createProject

- **函数签名**：

```typescript
export interface CreateProjectPayload {
  name: string;
  code?: string;
  description?: string;
  difficulty?: string;
  priority?: string;
  pm_id: number;
  member_ids?: number[];
  deliverables?: string[];
}

export async function createProject(payload: CreateProjectPayload): Promise<ProjectDetail>
```

- **HTTP 请求**：`POST /projects`，body 为 payload。
- **响应**：后端返回 `ProjectDetail` 对象，函数返回该对象。

### 4.2 updateProject

- **函数签名**：

```typescript
export interface UpdateProjectPayload {
  name?: string;
  description?: string;
  difficulty?: string;
  priority?: string;
  deliverables?: Array<{ text: string; done: boolean }>;
  pm_id?: number;
}

export async function updateProject(id: number, payload: UpdateProjectPayload): Promise<ProjectDetail>
```

- **HTTP 请求**：`PATCH /projects/:id`，body 为 payload。
- **响应**：后端返回 `ProjectDetail` 对象，函数返回该对象。

### 4.3 deleteProject

- **函数签名**：

```typescript
export async function deleteProject(id: number): Promise<void>
```

- **HTTP 请求**：`DELETE /projects/:id`。
- **响应**：204 无 body。

### 4.4 listMemberOptions

- **函数签名**：

```typescript
export interface MemberOption {
  id: number;
  display_name: string;
}

export async function listMemberOptions(): Promise<MemberOption[]>
```

- **HTTP 请求**：`GET /projects/member-options`。
- **响应**：后端返回 `{ items: MemberOption[] }`，函数返回 `response.items`。

### 4.5 addProjectMember

- **函数签名**：

```typescript
export interface AddProjectMemberPayload {
  user_id: number;
  member_role?: 'member' | 'observer';
}

export async function addProjectMember(projectId: number, payload: AddProjectMemberPayload): Promise<ProjectDetail>
```

- **HTTP 请求**：`POST /projects/:id/members`，body 为 payload。
- **响应**：后端返回项目详情（PRJ-02C 第 10 节修正：用例 6 的返回是项目详情，members 中含新成员），函数返回该对象。

### 4.6 removeProjectMember

- **函数签名**：

```typescript
export async function removeProjectMember(projectId: number, userId: number): Promise<void>
```

- **HTTP 请求**：`DELETE /projects/:id/members/:userId`。
- **响应**：204 无 body。

### 4.7 completeProject

- **函数签名**：

```typescript
export async function completeProject(projectId: number, reason?: string): Promise<ProjectDetail>
```

- **HTTP 请求**：`POST /projects/:id/complete`，body 为 `{ reason }`（reason 可选，不传时 body 为 `{}`）。
- **响应**：后端返回 `ProjectDetail` 对象，函数返回该对象。

### 4.8 reopenProject

- **函数签名**：

```typescript
export async function reopenProject(projectId: number, reason: string): Promise<ProjectDetail>
```

- **HTTP 请求**：`POST /projects/:id/reopen`，body 为 `{ reason }`。
- **响应**：后端返回 `ProjectDetail` 对象，函数返回该对象。

### 4.9 pauseProject

- **函数签名**：

```typescript
export async function pauseProject(projectId: number, reason: string): Promise<ProjectDetail>
```

- **HTTP 请求**：`POST /projects/:id/pause`，body 为 `{ reason }`。
- **响应**：后端返回 `ProjectDetail` 对象，函数返回该对象。

### 4.10 resumeProject

- **函数签名**：

```typescript
export interface ResumeProjectResponse {
  project: ProjectDetail;
  shifted_task_ids: number[];
  needs_manual_adjust: number[];
  shift_workdays: number;
}

export async function resumeProject(projectId: number, reason: string): Promise<ResumeProjectResponse>
```

- **HTTP 请求**：`POST /projects/:id/resume`，body 为 `{ reason }`。
- **响应**：后端返回 `ResumeProjectResponse` 对象，函数返回该对象。

### 4.11 cancelProject

- **函数签名**：

```typescript
export interface CancelProjectResponse {
  project: ProjectDetail;
  cancelled_task_ids: number[];
}

export async function cancelProject(projectId: number, reason: string): Promise<CancelProjectResponse>
```

- **HTTP 请求**：`POST /projects/:id/cancel`，body 为 `{ reason }`。
- **响应**：后端返回 `CancelProjectResponse` 对象，函数返回该对象。

### 4.12 错误处理

所有函数不额外处理错误，由 `client.ts` 统一抛出 `ApiError`。前端组件捕获 `ApiError` 后用 `err.message` 显示中文文案。

## 5 权限矩阵

| 角色 | 新建按钮 | 编辑按钮 | 状态操作按钮 | 删除按钮 | 成员添加/移除 | 交付物勾选 |
|---|---|---|---|---|---|---|
| 销售 | 不显示 | 不显示 | 不显示 | 不显示 | 不显示 | 不显示 |
| 工程师（PM，can_manage=true） | 看 project.create | 显示 | 显示 | 显示 | 显示 | 显示（active/paused） |
| 工程师（member，can_manage=false） | 看 project.create | 不显示 | 不显示 | 不显示 | 不显示 | 不显示 |
| 工程师（observer，can_manage=false） | 看 project.create | 不显示 | 不显示 | 不显示 | 不显示 | 不显示 |
| 工程师（非成员） | 看 project.create | 不显示（404） | 不显示（404） | 不显示（404） | 不显示（404） | 不显示 |
| 组长 | 看 project.create | 不显示（can_manage=false） | 不显示 | 不显示 | 不显示 | 不显示 |
| 经理 | 显示（有 project.create） | 显示（can_manage=true） | 显示 | 显示 | 显示 | 显示 |
| BOSS | 显示（`*`） | 显示（can_manage=true） | 显示 | 显示 | 显示 | 显示 |
| 本项目 PM | 看 project.create | 显示（can_manage=true） | 显示 | 显示 | 显示 | 显示 |

**说明**：
- 「新建项目」按钮由 `hasPermission('project.create')` 控制。
- 详情页所有操作按钮由 `detail.can_manage === true` 控制。
- 交付物勾选额外要求项目 `status` 为 `active` 或 `paused`。
- 前端隐藏不等于安全，后端独立鉴权。

## 6 业务规则与边界情况

### 6.1 ProjectFormDialog 字段规则

| 字段 | 类型 | 必填 | 规则 |
|---|---|---|---|
| 名称 | string | 是 | 1–100 字符，去首尾空格后校验 |
| 描述 | string | 否 | ≤2000 字符 |
| 难度 | string | 否 | `S`/`M`/`L`/`XL`，默认 `M` |
| 优先级 | string | 否 | `P0`/`P1`/`P2`/`P3`，默认 `P2` |
| PM | number | 是 | 下拉，选项来自 `listMemberOptions()` |
| 成员 | number[] | 否 | 多选，同一选项源，仅新建时显示 |
| 计划开始 | string | 否 | 日期，格式 `YYYY-MM-DD` |
| 计划结束 | string | 否 | 日期，格式 `YYYY-MM-DD`，不早于计划开始 |
| 交付物 | string[] | 否 | 多行文本，一行一条，仅新建时提交为字符串数组 |

**编辑模式**：
- 不显示成员多选（成员在成员页签管理）。
- 交付物提交按后端规格的结构：`[{text: string, done: boolean}]`。编辑弹窗中交付物显示为多行文本（每行一个 text），提交时保留原有 `done` 状态：对每个文本行，若原 `deliverables` 中存在相同 `text` 的项则保留其 `done`，否则 `done: false`。

**算例 1（新建交付物）**：
- 输入：`需求文档\n接口文档\n`（多行文本）
- 提交：`deliverables: ['需求文档', '接口文档']`

**算例 2（编辑交付物保留 done）**：
- 原 `deliverables: [{text:'需求文档', done:true}, {text:'接口文档', done:false}]`
- 编辑弹窗显示：`需求文档\n接口文档`
- 用户改为：`需求文档\n接口文档\n测试报告`
- 提交：`deliverables: [{text:'需求文档', done:true}, {text:'接口文档', done:false}, {text:'测试报告', done:false}]`

### 6.2 ProjectFormDialog 日期校验

- 计划结束不早于计划开始。
- 前端校验文案：「结束日期不能早于开始日期」。
- 校验时机：提交时检查，不通过则 `ElMessage.error('结束日期不能早于开始日期')`，不发起请求。

**算例**：
- 开始 `2025-01-01`，结束 `2025-03-31` → 通过
- 开始 `2025-03-31`，结束 `2025-01-01` → 失败，提示「结束日期不能早于开始日期」
- 开始 `2025-01-01`，结束 `2025-01-01` → 通过（同一天允许）

### 6.3 ProjectFormDialog 提交行为

- 提交中按钮 `loading`。
- 后端错误用 `ElMessage.error` 显示后端 `message`。
- 422/409 不关闭弹窗。
- 成功：`emit('saved', project)`，父组件关闭弹窗。

### 6.4 ProjectStatusDialog 字段规则

| action | 原因必填 | 最少字数 | 最多字数 |
|---|---|---|---|
| `pause` | 是 | 2 | 500 |
| `resume` | 是 | 2 | 500 |
| `complete` | 否 | 2（若填） | 500 |
| `reopen` | 是 | 2 | 500 |
| `cancel` | 是 | 2 | 500 |

- 原因去首尾空格后校验。
- 必填但缺失或过短 → 前端提示「必须填写原因」，不发起请求。
- `complete` 不填原因时提交 `{}`。

### 6.5 ProjectStatusDialog 的 needs_manual_adjust 展示

- `resume` 若后端返回 `needs_manual_adjust` 非空数组，弹窗内显示这些任务的标题列表与提示「以下任务跨月或已到期，请手动调整周期」。
- 不自动关闭，用户点「知道了」关闭。
- 任务标题来源：`needs_manual_adjust` 是任务 id 数组，需要从项目任务列表中查找对应标题。若详情页已加载任务列表，直接使用；否则显示任务 id。

**实现方式**：`ProjectStatusDialog` 接收 `project` prop（`ProjectDetail`），但 `ProjectDetail` 不含任务列表。因此 `needs_manual_adjust` 展示时，若无法获取任务标题，显示任务 id 列表。**本规格选择：显示任务 id 列表**，格式为「任务 #102、#103」。

### 6.6 详情页头部按钮

| 项目状态 | 显示按钮 |
|---|---|
| `active` | 编辑、暂停、完成、取消、删除（更多菜单） |
| `paused` | 编辑、恢复、取消、删除（更多菜单） |
| `completed` | 编辑、重新打开、删除（更多菜单） |
| `cancelled` | 无（仅删除在更多菜单） |

- 所有按钮仅 `detail.can_manage === true` 时显示。
- 「删除」放在更多菜单（`ElDropdown`），用 `ElMessageBox.confirm` 二次确认，成功后跳回 `/projects`。

### 6.7 成员页签

- 仅 `detail.can_manage === true` 时显示「添加成员」按钮和每行「移除」按钮。
- 「添加成员」→ 选人 + 角色（成员/观察者）→ `addProjectMember`。
- 每行「移除」→ `ElMessageBox.confirm` → `removeProjectMember`。
- PM 行（`is_pm === true`）不显示移除按钮。
- 后端 422 文案（例如「该成员还有未完成的项目任务」）直接 `ElMessage.error` 显示。

### 6.8 交付物勾选

- 仅 `detail.can_manage === true` 且项目 `status` 为 `active` 或 `paused` 时，每条交付物前面是 `ElCheckbox`。
- 勾选即 `updateProject(id, { deliverables: 整个数组 })`。
- 失败回滚勾选状态并提示。

**算例**：
- 原 `deliverables: [{text:'a', done:false}, {text:'b', done:true}]`
- 用户勾选 `a` → 提交 `{deliverables: [{text:'a', done:true}, {text:'b', done:true}]}`
- 成功 → 更新本地 `detail.deliverables`
- 失败 → 回滚 `a` 的 `done` 为 `false`，`ElMessage.error` 显示后端 message

### 6.9 列表页新建项目按钮

- 仅 `hasPermission('project.create')` 时显示。
- 点击打开 `ProjectFormDialog`（mode='create'）。
- 保存成功后 `ElMessage.success('项目已创建')`，跳转到 `/projects/:id`。

### 6.10 四态判断条件

**ProjectFormDialog**：
- 加载中：`memberOptionsLoading === true` → PM 下拉显示 loading。
- 错误：`memberOptionsError !== ''` → PM 下拉显示错误提示。
- 空：`memberOptions.length === 0` → PM 下拉显示「暂无可用成员」。
- 有数据：正常显示选项。

**ProjectStatusDialog**：
- 提交中：`submitting === true` → 按钮 loading。
- 错误：后端错误 → `ElMessage.error`，不关闭弹窗。
- 成功：`emit('saved')`，父组件关闭弹窗。

**详情页**：
- 加载中：`loading === true` → 显示 `ElSkeleton`。
- 错误：`error !== ''` → 显示 `ElAlert` + 重试按钮。
- 空：`detail === null` → 显示「项目不存在」。
- 有数据：正常显示。

## 7 必须新增的测试用例清单

### 7.1 ProjectFormDialog.spec.ts

测试文件：`apps/web/src/views/projects/ProjectFormDialog.spec.ts`

**Mock 方式**：
- `vi.mock('../../api/projects', () => ({ listMemberOptions: vi.fn(), createProject: vi.fn(), updateProject: vi.fn() }))`
- `vi.mock('element-plus', async (importOriginal) => { const actual = await importOriginal(); return { ...actual, ElMessage: { error: vi.fn(), success: vi.fn() } }; })`

**用例清单**：

| # | describe/it 名称 | 前置数据 | 断言 |
|---|---|---|---|
| 1 | `ProjectFormDialog > 新建模式必填校验：名称为空不提交` | 挂载 mode='create'，不填名称，点提交 | `createProject` 未被调用；显示名称必填提示 |
| 2 | `ProjectFormDialog > 日期校验：结束早于开始不提交` | 挂载 mode='create'，填名称，开始 2025-03-31，结束 2025-01-01，点提交 | `createProject` 未被调用；`ElMessage.error` 被调用，参数含「结束日期不能早于开始日期」 |
| 3 | `ProjectFormDialog > 新建提交参数正确` | 挂载 mode='create'，填名称「项目A」、PM=10、成员=[11,12]、交付物「a\nb」，点提交 | `createProject` 被调用，参数含 `{ name: '项目A', pm_id: 10, member_ids: [11, 12], deliverables: ['a', 'b'] }` |
| 4 | `ProjectFormDialog > 后端 422 错误不关闭弹窗` | 挂载 mode='create'，填名称，`createProject.mockRejectedValue({ code: 'RULE_TASK_STATE_INVALID', message: '项目已结束', status: 422 })`，点提交 | `ElMessage.error` 被调用，参数含「项目已结束」；弹窗仍打开（`emitted('saved')` 为空） |
| 5 | `ProjectFormDialog > 编辑模式不显示成员多选` | 挂载 mode='edit'，project 有 members | 成员多选控件不存在 |
| 6 | `ProjectFormDialog > 编辑提交保留交付物 done 状态` | 挂载 mode='edit'，project.deliverables=[{text:'a',done:true}]，交付物文本改为「a\nb」，点提交 | `updateProject` 被调用，参数含 `deliverables: [{text:'a',done:true},{text:'b',done:false}]` |

### 7.2 ProjectStatusDialog.spec.ts

测试文件：`apps/web/src/views/projects/ProjectStatusDialog.spec.ts`

**Mock 方式**：
- `vi.mock('../../api/projects', () => ({ pauseProject: vi.fn(), resumeProject: vi.fn(), completeProject: vi.fn(), reopenProject: vi.fn(), cancelProject: vi.fn() }))`
- `vi.mock('element-plus', async (importOriginal) => { const actual = await importOriginal(); return { ...actual, ElMessage: { error: vi.fn(), success: vi.fn() } }; })`

**用例清单**：

| # | describe/it 名称 | 前置数据 | 断言 |
|---|---|---|---|
| 1 | `ProjectStatusDialog > pause 无原因不提交` | 挂载 action='pause'，不填原因，点提交 | `pauseProject` 未被调用；显示原因必填提示 |
| 2 | `ProjectStatusDialog > pause 提交参数正确` | 挂载 action='pause'，填原因「客户暂停」，点提交 | `pauseProject` 被调用，参数为 `(1, '客户暂停')` |
| 3 | `ProjectStatusDialog > complete 不填原因提交空 body` | 挂载 action='complete'，不填原因，点提交 | `completeProject` 被调用，参数为 `(1, undefined)` |
| 4 | `ProjectStatusDialog > 后端错误不关闭弹窗` | 挂载 action='pause'，填原因，`pauseProject.mockRejectedValue({ code: 'RULE_REASON_REQUIRED', message: '必须填写原因', status: 422 })`，点提交 | `ElMessage.error` 被调用；弹窗仍打开 |
| 5 | `ProjectStatusDialog > resume 返回 needs_manual_adjust 展示提示` | 挂载 action='resume'，填原因，`resumeProject.mockResolvedValue({ project: {...}, shifted_task_ids: [], needs_manual_adjust: [102, 103], shift_workdays: 3 })`，点提交 | 弹窗内显示「以下任务跨月或已到期，请手动调整周期」；显示「任务 #102、#103」；弹窗不自动关闭 |

### 7.3 ProjectListView.spec.ts 追加用例

**已有用例不得修改**，只追加：

| # | describe/it 名称 | 前置数据 | 断言 |
|---|---|---|---|
| 8 | `project list view > 无 project.create 权限不显示新建按钮` | `mountView(['engineer'], ['project.view'])` | `wrapper.find('[data-testid="create-project-button"]')` 不存在 |
| 9 | `project list view > 有 project.create 权限显示新建按钮` | `mountView(['manager'], ['project.view', 'project.create'])` | `wrapper.find('[data-testid="create-project-button"]')` 存在 |

### 7.4 ProjectDetailView.spec.ts 追加用例（若存在）

**已有用例不得修改**，只追加：

| # | describe/it 名称 | 前置数据 | 断言 |
|---|---|---|---|
| 1 | `project detail view > can_manage=false 不显示操作按钮` | 挂载，detail.can_manage=false | 编辑、暂停、完成、取消、删除按钮均不存在 |
| 2 | `project detail view > can_manage=true 显示操作按钮` | 挂载，detail.can_manage=true，status='active' | 编辑、暂停、完成、取消按钮存在 |

## 8 明确不准动的地方

1. **后端所有文件**：不修改。
2. **`apps/web/src/api/client.ts`**：不修改。
3. **`apps/web/src/stores/session.ts`**：不修改。
4. **`apps/web/src/composables/usePermission.ts`**：不修改。
5. **`apps/web/src/components/` 下所有文件**：不修改。
6. **`apps/web/src/router/index.ts`**：不修改。
7. **`apps/web/src/config/menu.ts`**：不修改。
8. **`apps/web/src/layouts/AppShell.vue`**：不修改。
9. **`apps/web/src/views/projects/ProjectListView.spec.ts`**：已有用例不得删除、不得修改，只可追加。
10. **`apps/web/src/views/projects/ProjectDetailView.spec.ts`**（若存在）：已有用例不得删除、不得修改，只可追加。
11. **`packages/shared/` 下所有文件**：不修改。
12. **`apps/web/src/api/projects.ts`**：已有 `listProjects`、`getProject` 函数和类型不得修改，只追加新函数与类型。

## 9 DoD（验收标准）

1. `apps/web/src/api/projects.ts` 追加 11 个函数：`createProject`、`updateProject`、`deleteProject`、`listMemberOptions`、`addProjectMember`、`removeProjectMember`、`completeProject`、`reopenProject`、`pauseProject`、`resumeProject`、`cancelProject`，签名与第 4 节一致。
2. `apps/web/src/views/projects/ProjectFormDialog.vue` 存在，props 为 `{ mode: 'create'|'edit', project?: ProjectDetail }`，emit `saved(project)`。
3. `ProjectFormDialog` 字段完整：名称（必填 1–100）、描述、难度 S/M/L/XL、优先级 P0–P3、PM（下拉，选项来自 `listMemberOptions`）、成员（多选，仅新建时显示）、计划开始/结束（日期，结束不早于开始，前端校验文案「结束日期不能早于开始日期」）、交付物（多行文本，一行一条）。
4. `ProjectFormDialog` 提交中按钮 loading；后端错误用 `ElMessage.error` 显示后端 message；422/409 不关闭弹窗。
5. `apps/web/src/views/projects/ProjectStatusDialog.vue` 存在，props 为 `{ action: 'pause'|'resume'|'complete'|'reopen'|'cancel', project: ProjectDetail }`，emit `saved()`。
6. `ProjectStatusDialog` 需要原因的操作（pause/resume/reopen/cancel）显示原因输入框，最少 2 字；complete 原因可选。
7. `ProjectStatusDialog` resume 若后端返回 `needs_manual_adjust` 非空，弹窗内显示提示「以下任务跨月或已到期，请手动调整周期」和任务 id 列表，不自动关闭，用户点「知道了」关闭。
8. `apps/web/src/views/projects/ProjectListView.vue` 只加「新建项目」按钮（`hasPermission('project.create')` 才显示）、弹窗挂载、成功后 `ElMessage.success('项目已创建')` 并跳转 `/projects/:id`。
9. `apps/web/src/views/projects/ProjectDetailView.vue` 只加头部操作按钮（仅 `detail.can_manage` 时显示）、成员页签添加/移除、交付物勾选、弹窗挂载、成功后刷新。
10. 详情页头部按钮按状态显示：active → 编辑、暂停、完成、取消；paused → 编辑、恢复、取消；completed → 编辑、重新打开；cancelled → 无。删除在更多菜单（`ElDropdown`），`ElMessageBox.confirm` 二次确认，成功后跳回 `/projects`。
11. 成员页签：`can_manage` 时显示「添加成员」和每行「移除」；PM 行不显示移除；后端 422 文案直接 `ElMessage.error` 显示。
12. 交付物勾选：`can_manage` 且项目 active/paused 时每条前面是 `ElCheckbox`，勾选即 `updateProject` 提交整个 deliverables 数组，失败回滚勾选状态并提示。
13. `apps/web/src/views/projects/ProjectFormDialog.spec.ts` 存在，第 7.1 节列出的 6 个用例全部通过。
14. `apps/web/src/views/projects/ProjectStatusDialog.spec.ts` 存在，第 7.2 节列出的 5 个用例全部通过。
15. 已有测试 `ProjectListView.spec.ts` 全部通过，追加用例（若有）通过。
16. 没有修改第 8 节列出的任何不准动的文件。
17. 测试命令 `pnpm --filter @rdw/web test -t "ProjectFormDialog"` 和 `pnpm --filter @rdw/web test -t "ProjectStatusDialog"` 全部通过。
18. 构建命令 `pnpm --filter @rdw/web build` 无报错。
## 10 总管审核修正（优先级高于上文）
1. 本规格写于 PRJ-05B/05C 代码合入之前，第 3.6/3.7 节对现有页面结构的描述只是口径；写手以上下文里仓库实际的 ProjectListView.vue、ProjectDetailView.vue、api/projects.ts 为准，在其基础上追加，不得改动已有行为与已有测试用例。
2. needs_manual_adjust 标题：ProjectStatusDialog 增加可选 prop `tasks?: Array<{ id: number; title: string }>`，详情页把已加载的项目任务列表传进去；能按 id 找到标题就显示「标题」，找不到显示「任务 #id」。
3. 本规格分两次执行（两个流水线任务）：
   - PRJ-05D1：api/projects.ts 追加 createProject/updateProject/deleteProject/listMemberOptions；ProjectFormDialog（含测试）；列表页「新建项目」；详情页头部「编辑」按钮与「更多 → 删除」。
   - PRJ-05D2：api/projects.ts 追加 addProjectMember/removeProjectMember/complete/reopen/pause/resume/cancel；ProjectStatusDialog（含测试）；详情页状态按钮、成员页签添加/移除、交付物勾选。
   每次只做自己那一半，另一半不要提前写。
