# PRJ-05B（模板版）项目列表页 前端开发规格

## 1 目标与范围

本任务只做前端项目列表页，不改后端。

要做的事：
1. 新建 `apps/web/src/api/projects.ts`，提供 `listProjects`、`getProject` 两个函数和项目相关类型。
2. 新建 `apps/web/src/views/projects/ProjectListView.vue`，实现项目列表页。
3. 新建 `apps/web/src/views/projects/ProjectDetailView.vue`，最小占位组件（只显示「项目详情」和「建设中」），避免路由构建失败。
4. 修改 `apps/web/src/router/modules/rdw.ts`，在「工作」分组 children 里「团队计划」之后新增 2 条路由。
5. 修改 `apps/web/src/router/modules/rdw.spec.ts`，只把第 166–167 行 `toHaveLength(18)` 改成 `toHaveLength(19)`，其余断言不动。
6. 新建 `apps/web/src/views/projects/ProjectListView.spec.ts`，覆盖列表页五态、筛选、权限。

**不在本任务内**：项目详情页完整实现、新建项目弹窗、项目编辑/删除、成员管理、甘特图。这些是后续任务。

**口径（不得改）**：
- 页面渲染在模板布局 `apps/web/src/layout` 内，页面本身不做外壳。
- 路由加在 `apps/web/src/router/modules/rdw.ts` 现有「工作」分组里，写法照该文件现有条目。
- 风格与 `SupportDetailView.vue`、`TaskDetailView.vue`、`TeamPlanView.vue` 一致：中性灰底、白卡片 + 1px 细边框、圆角、无阴影、主色靛蓝（`--accent`）；列表行紧凑，状态用「小圆点/el-tag + 中文」。颜色、间距只用 CSS 变量，不写硬编码色值。
- 所有 HTTP 只经 `apps/web/src/api/*.ts`（`client.ts` 的 `get/post/patch/put/del`）。
- 后端字段 snake_case，前端项目模块 `api/projects.ts` 直接用 snake_case 字段名，数字字段 `Number()` 归一化。
- 销售没有 `project.view`，菜单不显示项目，直接访问 `/projects` 进 403；销售任何页面不出现个人分数。
- 不要用 `any` / `@ts-ignore` / `v-html`。
- 本任务不渲染「新建项目」按钮（下一个任务实现弹窗），写进 concerns。

## 2 要改/新建的文件清单

| 文件 | 操作 | 说明 |
|---|---|---|
| `apps/web/src/api/projects.ts` | 新建 | 类型定义 + `listProjects` + `getProject` |
| `apps/web/src/views/projects/ProjectListView.vue` | 新建 | 项目列表页 |
| `apps/web/src/views/projects/ProjectListView.spec.ts` | 新建 | 列表页测试 |
| `apps/web/src/views/projects/ProjectDetailView.vue` | 新建 | 最小占位组件 |
| `apps/web/src/router/modules/rdw.ts` | 修改 | 只新增 2 条路由，其他不动 |
| `apps/web/src/router/modules/rdw.spec.ts` | 修改 | 只把 `toHaveLength(18)` 改成 `toHaveLength(19)`，其余断言不动 |

**明确不准动的文件**：
- `apps/web/src/stores/session.ts`
- `apps/web/src/api/client.ts`
- `apps/web/src/utils/confirm.ts`
- `apps/web/src/views/TeamPlanView.vue`、`TaskDetailView.vue`、`SupportDetailView.vue`、`WorkTypesView.vue`
- `apps/web/src/layout/` 下所有文件
- `apps/api/` 下所有文件
- `packages/shared/` 下所有文件
- 不存在 `apps/web/src/config/menu.ts`、`apps/web/src/layouts/AppShell.vue`，不要写这些文件

## 3 现有代码原文摘录

### 3.1 路由模块现有条目（原文）

出处：`apps/web/src/router/modules/rdw.ts`

```typescript
import type { RouteRecordRaw } from "vue-router";

const Layout = () => import("@/layout/index.vue");

const rdwRoutes: RouteRecordRaw = {
  path: "/",
  name: "Rdw",
  component: Layout,
  redirect: "/dashboard",
  meta: {
    icon: "ri/dashboard-line",
    title: "研发工作台",
    rank: 0
  },
  children: [
    {
      path: "/work",
      name: "Work",
      redirect: "/dashboard",
      meta: {
        icon: "ri/dashboard-line",
        title: "工作",
        rank: 1
      },
      children: [
        {
          path: "/dashboard",
          name: "dashboard",
          component: () => import("@/views/DashboardView.vue"),
          meta: {
            title: "工作台",
            roles: ["workbench.view"]
          }
        },
        {
          path: "/my-work",
          name: "my-work",
          component: () => import("@/views/MyWorkView.vue"),
          meta: {
            title: "我的计划与任务",
            roles: ["mywork.view"]
          }
        },
        {
          path: "/team-plan",
          name: "team-plan",
          component: () => import("@/views/TeamPlanView.vue"),
          meta: {
            title: "团队计划",
            roles: ["team_plan.view"]
          }
        },
        {
          path: "/tasks/new",
          name: "task-new",
          component: () => import("@/views/NewTaskView.vue"),
          meta: {
            title: "新建任务",
            roles: ["task.create"]
          }
        }
      ]
    },
```

出处：`apps/web/src/router/modules/rdw.ts`（详情页写法，照 `/tasks/:id`）

```typescript
    {
      path: "/tasks/:id",
      name: "task-detail",
      component: () => import("@/views/TaskDetailView.vue"),
      meta: {
        title: "任务详情",
        roles: ["mywork.view"],
        showLink: false
      }
    },
```

### 3.2 列表页页头写法（原文）

出处：`apps/web/src/views/TeamPlanView.vue`

```vue
<template>
  <section class="team-plan">
    <header class="team-plan-head">
      <div>
        <h1>计划与任务（团队/本组）</h1>
        <p class="team-plan-subtitle">{{ month }} · 成员负荷与计划任务</p>
      </div>
      <div class="team-plan-status">
        <el-date-picker
          v-model="month"
          type="month"
          value-format="YYYY-MM"
          format="YYYY-MM"
          :clearable="false"
          @change="handleMonthChange"
        />
        <el-tag :type="statusTagType">{{ statusLabel }}</el-tag>
      </div>
    </header>
```

出处：`apps/web/src/views/TeamPlanView.vue`（页头样式）

```css
.team-plan-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px;
}

.team-plan-head h1 {
  font-size: 20px;
  font-weight: 600;
}

.team-plan-subtitle {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--muted);
}
```

### 3.3 五态写法（原文）

出处：`apps/web/src/views/TeamPlanView.vue`

```vue
    <el-skeleton v-if="loading" :rows="6" animated />
    <el-result
      v-else-if="error"
      icon="error"
      title="加载失败"
      :sub-title="error"
    >
      <template #extra>
        <el-button type="primary" @click="load">重试</el-button>
      </template>
    </el-result>
    <el-empty
      v-else-if="plans.length === 0 && visibleLoads.length === 0"
      description="暂无团队计划数据"
    />
```

### 3.4 表格写法（原文）

出处：`apps/web/src/views/settings/WorkTypesView.vue`

```vue
          <el-table :data="group.items" class="work-types-table">
            <el-table-column label="名称" min-width="180">
              <template #default="{ row }">
                {{ row.name }}
              </template>
            </el-table-column>
            <el-table-column label="类型编码" width="110">
              <template #default="{ row }">
                <span class="type-code">{{ row.code }}</span>
              </template>
            </el-table-column>
            <el-table-column label="分值" width="80">
              <template #default="{ row }">
                {{ row.fixedPoints }}
              </template>
            </el-table-column>
            <el-table-column label="默认人天" width="80">
              <template #default="{ row }">
                {{ row.defaultDays }}
              </template>
            </el-table-column>
            <el-table-column label="验收方式" width="80">
              <template #default="{ row }">
                {{ row.acceptMode === 'full' ? '全验' : '抽检' }}
              </template>
            </el-table-column>
            <el-table-column label="状态" width="90">
              <template #default="{ row }">
                <el-tag
                  size="small"
                  effect="plain"
                  :type="row.isActive ? 'success' : 'info'"
                >
                  {{ row.isActive ? '启用' : '停用' }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="120">
              <template #default="{ row }">
                <el-dropdown
                  trigger="click"
                  @command="handleCommand($event, row)"
                >
                  <el-button text size="small" type="primary">更多</el-button>
                  <template #dropdown>
                    <el-dropdown-menu>
                      <el-dropdown-item command="toggle">
                        {{ row.isActive ? '停用' : '启用' }}
                      </el-dropdown-item>
                      <template v-if="!row.isSystem">
                        <el-dropdown-item command="edit">编辑</el-dropdown-item>
                        <el-dropdown-item command="remove" divided>
                          删除
                        </el-dropdown-item>
                      </template>
                    </el-dropdown-menu>
                  </template>
                </el-dropdown>
              </template>
            </el-table-column>
          </el-table>
```

出处：`apps/web/src/views/settings/WorkTypesView.vue`（表格样式）

```css
.work-types-table {
  width: 100%;
}

.type-code {
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--muted);
}

.work-types-view :deep(.el-table th.el-table__cell) {
  background: var(--surface-2);
  color: var(--muted);
  font-size: 10.5px;
}

.work-types-view :deep(.el-table td.el-table__cell) {
  color: var(--fg-2);
}
```

### 3.5 状态圆点写法（原文）

出处：`apps/web/src/views/TaskDetailView.vue`

```vue
        <div class="td-topbar-id">
          <span
            class="td-dot"
            :data-status="task.status"
            aria-hidden="true"
          ></span>
          <span class="td-no">{{ task.taskNo }}</span>
          <el-tag
            size="small"
            :type="statusTagType(task.status)"
            data-test="task-status"
          >
            {{ statusText(task.status) }}
          </el-tag>
        </div>
```

出处：`apps/web/src/views/TaskDetailView.vue`（圆点样式）

```css
.td-dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  border: 1.5px solid var(--muted);
  background: transparent;
  vertical-align: middle;
}

.td-dot[data-status='active'] {
  border-color: var(--state-success);
  background: var(--state-success);
}

.td-dot[data-status='blocked'] {
  border-color: var(--state-danger);
  background: var(--state-danger);
}

.td-dot[data-status='pending'] {
  border-color: var(--state-warn);
  background: var(--state-warn);
}

.td-dot[data-status='accepted'] {
  border-color: var(--state-success);
  background: var(--state-success);
}

.td-dot[data-status='rejected'] {
  border-color: var(--state-danger);
}

.td-dot[data-status='todo'] {
  border-color: var(--accent);
}
```

### 3.6 状态文案与标签类型映射（原文）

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

function statusTagType(
  status: string,
): 'primary' | 'success' | 'warning' | 'danger' | 'info' {
  if (status === 'active') return 'success';
  if (status === 'blocked' || status === 'rejected') return 'danger';
  if (status === 'pending') return 'warning';
  if (status === 'accepted') return 'primary';
  return 'info';
}
```

### 3.7 权限判断写法（原文）

出处：`apps/web/src/stores/session.ts`

```typescript
    hasPermission(code: string): boolean {
      return this.permissions.includes(code) || this.permissions.includes('*');
    },
```

出处：`apps/web/src/views/settings/WorkTypesView.vue`

```typescript
import { usePermission } from '../../composables/usePermission';
// ...
const { hasPermission } = usePermission();
const canManage = computed(() => hasPermission('config.admin'));
```

### 3.8 错误文案提取写法（原文）

出处：`apps/web/src/views/TeamPlanView.vue`

```typescript
import { ApiError } from '../api/client';
// ...
function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载失败，请稍后重试';
}
```

### 3.9 加载函数写法（原文）

出处：`apps/web/src/views/TeamPlanView.vue`

```typescript
async function load(): Promise<void> {
  const sequence = ++loadSequence;
  loading.value = true;
  error.value = '';
  try {
    const [loadRows, planRows, taskRows] = await Promise.all([
      getTeamLoad(month.value),
      getTeamPlans(month.value),
      getPlanTasks(month.value),
    ]);
    if (sequence !== loadSequence) return;

    loads.value = loadRows;
    plans.value = planRows;
    tasks.value = taskRows;
    // ...
  } catch (cause) {
    if (sequence !== loadSequence) return;
    error.value = messageOf(cause);
  } finally {
    if (sequence === loadSequence) {
      loading.value = false;
    }
  }
}
```

### 3.10 测试挂载写法（原文）

出处：`apps/web/src/views/TeamPlanView.spec.ts`

```typescript
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import ElementPlus from 'element-plus';
import type { RoleCode } from '@rdw/shared';

vi.mock('../api/dashboard', () => ({ getTeamLoad: vi.fn() }));
vi.mock('../api/plans', () => ({
  getTeamPlans: vi.fn(),
  getPlanTasks: vi.fn(),
  lockPlan: vi.fn(),
  validatePlan: vi.fn(),
}));
vi.mock('@/utils/confirm', () => ({
  confirmAction: vi.fn().mockResolvedValue(true),
}));

import TeamPlanView from './TeamPlanView.vue';
import { getTeamLoad } from '../api/dashboard';
// ...
import { useSessionStore } from '../stores/session';

const mockedLoads = vi.mocked(getTeamLoad);
// ...

function mountView(roles: RoleCode[], permissions: string[]) {
  const pinia = createPinia();
  setActivePinia(pinia);
  const store = useSessionStore();
  store.$patch({ roles, permissions });
  return mount(TeamPlanView, { global: { plugins: [pinia, ElementPlus] } });
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedLoads.mockResolvedValue(LOADS);
  // ...
});
```

### 3.11 后端列表接口响应（原文）

出处：`docs/specs/PRJ-02A.md` 第 4.1 节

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

### 3.12 后端详情接口响应（原文）

出处：`docs/specs/PRJ-02A.md` 第 4.2 节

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

### 3.13 后端错误码（原文）

出处：`docs/specs/PRJ-02A.md` 第 3.10 节

| 错误码 | HTTP 状态 | 中文文案 |
|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 |
| `NOT_FOUND` | 404 | 资源不存在 |

### 3.14 后端列表接口查询参数（原文）

出处：`docs/specs/PRJ-02A.md` 第 4.1 节

| 参数 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `status` | string | 否 | 精确匹配项目状态，取值 `active` / `paused` / `completed` / `cancelled` |
| `keyword` | string | 否 | 模糊匹配 `name` 或 `code`，LIKE 转义并参数化 |

### 3.15 后端列表接口排序（原文）

出处：`docs/specs/PRJ-02A.md` 第 4.1 节

- **排序**：`created_at DESC`。

### 3.16 后端列表接口错误（原文）

出处：`docs/specs/PRJ-02A.md` 第 4.1 节

| 错误码 | HTTP 状态 | 中文文案 | 触发条件 |
|---|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 | `status` 不在枚举内 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 | 当前用户无 `project.view` 权限（如销售） |

### 3.17 后端详情接口错误（原文）

出处：`docs/specs/PRJ-02A.md` 第 4.2 节

| 错误码 | HTTP 状态 | 中文文案 | 触发条件 |
|---|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 | `id` 不是正整数 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 | 当前用户无 `project.view` 权限（如销售） |
| `NOT_FOUND` | 404 | 项目不存在 | 项目不存在、已软删、或当前用户不可见 |

### 3.18 后端权限矩阵（原文）

出处：`docs/specs/PRJ-02A.md` 第 5 节

| 角色 | 权限配置 | 数据范围 | 列表行为 | 详情行为 | can_manage | show_points |
|---|---|---|---|---|---|---|
| 销售 | 无 project 权限 | related | 403，不发请求 | 403，不发请求 | — | — |
| 工程师 eA（PM） | project.view | self | 看到自己 PM 的项目 | 可见 | true | true |
| 工程师 eB（member） | project.view | self | 看到自己是成员的项目 | 可见 | false | true |
| 工程师 eB（observer） | project.view | self | 看到自己是 observer 的项目 | 可见 | false | false |
| 工程师 eC（非成员） | project.view | self | 看不到非成员项目 | 404 | — | — |
| 组长 | project.view | group | 看到组内 PM/成员的项目 | 可见 | false | false |
| 经理 | project.view + project.edit | team | 看到全部未删除项目 | 可见 | true | true |
| BOSS | `*` | all | 看到全部未删除项目 | 可见 | true | true |

### 3.19 后端列表项字段补充（原文）

出处：`docs/specs/PRJ-02A.md` 第 10 节第 9 条

> 列表项也要带 `show_points: boolean`（与详情同一口径，见 6.2），契约 projects.yaml 列表项 required 与 properties 同步加上；上文第 9 节第 7 条的字段清单以此为准补齐。

### 3.20 rdw.spec.ts 需要修改的断言（原文）

出处：`apps/web/src/router/modules/rdw.spec.ts` 第 166–167 行

```typescript
  it("菜单项不比旧 menu.ts 多", () => {
    expect(visibleLeafRoutes(root)).toHaveLength(18);
  });
```

## 4 接口与数据定义

### 4.1 后端接口（本任务只调用，不修改）

#### GET /api/projects

- **方法**：GET
- **查询参数**：`status`（可选，`active` / `paused` / `completed` / `cancelled`）、`keyword`（可选，模糊匹配 name 或 code）
- **响应 200**：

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
      "can_manage": true,
      "show_points": true
    }
  ]
}
```

- **错误**：

| 错误码 | HTTP 状态 | 中文文案 |
|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 |

#### GET /api/projects/:id

- **方法**：GET
- **路径参数**：`id`，正整数
- **响应 200**：见 3.12 节原文
- **错误**：

| 错误码 | HTTP 状态 | 中文文案 |
|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 |
| `NOT_FOUND` | 404 | 项目不存在 |

### 4.2 前端类型定义（新建 `apps/web/src/api/projects.ts`）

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
  show_points: boolean;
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
  members: ProjectMember[];
}
```

### 4.3 前端函数签名（新建 `apps/web/src/api/projects.ts`）

```typescript
import { get } from './client';
import type { ProjectDetail, ProjectSummary } from './projects';

export async function listProjects(params?: {
  status?: string;
  keyword?: string;
}): Promise<ProjectSummary[]>;

export async function getProject(id: string | number): Promise<ProjectDetail>;
```

**实现要点**：
- `listProjects` 调用 `get<{ items: ProjectSummary[] }>('/projects', { query: params })`，返回 `response.items`。
- `getProject` 调用 `get<ProjectDetail>(`/projects/${encodeURIComponent(String(id))}`)`。
- 数字字段 `Number()` 归一化：`id`、`pm_id`、`member_count`、`task_total`、`task_accepted`、`progress`、`user_id`、`open_task_count`。后端 PG 的 `numeric`/`bigint` 可能返回 string，必须转 number。
- 布尔字段 `can_manage`、`show_points`、`is_pm`、`done` 用 `Boolean()` 归一化。
- 不转换字段名，直接用 snake_case。

**归一化函数签名**（写在 `api/projects.ts` 内部，不导出）：

```typescript
function normalizeProjectSummary(row: Record<string, unknown>): ProjectSummary;
function normalizeProjectDetail(row: Record<string, unknown>): ProjectDetail;
```

## 5 页面结构与交互

### 5.1 页面整体结构

```
<section class="project-list">
  <header class="project-list-head">
    <div>
      <h1>项目</h1>
      <p class="project-list-subtitle">项目只做协作与进度汇总，不做个人排名</p>
    </div>
  </header>

  <!-- 五态 -->
  <el-skeleton v-if="loading" :rows="6" animated />
  <el-result v-else-if="error" icon="error" title="加载失败" :sub-title="error">
    <template #extra><el-button type="primary" @click="load">重试</el-button></template>
  </el-result>
  <el-empty v-else-if="allProjects.length === 0" description="暂无项目" />
  <template v-else>
    <!-- 筛选区 -->
    <div class="project-list-filters">
      <div class="project-status-tabs">
        <button
          v-for="tab in statusTabs"
          :key="tab.value"
          type="button"
          class="project-status-tab"
          :class="{ 'is-active': activeStatus === tab.value }"
          :data-testid="`status-tab-${tab.value}`"
          @click="activeStatus = tab.value"
        >
          {{ tab.label }}（{{ tab.count }}）
        </button>
      </div>
      <el-input
        v-model="keyword"
        class="project-keyword-input"
        placeholder="搜索项目名称或编号"
        clearable
        :prefix-icon="Search"
        data-testid="project-keyword-input"
        @keyup.enter="handleKeywordSearch"
        @clear="handleKeywordSearch"
      />
    </div>

    <!-- 筛选后空态 -->
    <el-empty
      v-if="filteredProjects.length === 0"
      description="没有符合条件的项目"
    />

    <!-- 表格 -->
    <el-table
      v-else
      :data="filteredProjects"
      class="project-table"
      data-testid="project-table"
      @row-click="handleRowClick"
    >
      <el-table-column label="编号" width="110">
        <template #default="{ row }">
          <span class="project-code">{{ row.code }}</span>
        </template>
      </el-table-column>
      <el-table-column label="名称" min-width="180">
        <template #default="{ row }">
          <router-link
            :to="`/projects/${row.id}`"
            class="project-name-link"
            data-testid="project-name-link"
          >
            {{ row.name }}
          </router-link>
        </template>
      </el-table-column>
      <el-table-column label="状态" width="100">
        <template #default="{ row }">
          <span class="project-status">
            <span
              class="project-status-dot"
              :data-status="row.status"
              aria-hidden="true"
            ></span>
            {{ statusLabel(row.status) }}
          </span>
        </template>
      </el-table-column>
      <el-table-column label="PM" width="90">
        <template #default="{ row }">{{ row.pm_name }}</template>
      </el-table-column>
      <el-table-column label="成员数" width="80" align="right">
        <template #default="{ row }">{{ row.member_count }}</template>
      </el-table-column>
      <el-table-column label="任务" width="90" align="right">
        <template #default="{ row }">{{ row.task_accepted }}/{{ row.task_total }}</template>
      </el-table-column>
      <el-table-column label="进度" width="160">
        <template #default="{ row }">
          <el-progress
            :percentage="row.progress"
            :stroke-width="6"
            :show-text="true"
          />
        </template>
      </el-table-column>
      <el-table-column label="周期" width="200">
        <template #default="{ row }">
          <span v-if="row.plan_start && row.plan_end">
            {{ row.plan_start }} ~ {{ row.plan_end }}
          </span>
          <span v-else>—</span>
        </template>
      </el-table-column>
      <el-table-column label="难度" width="70" align="center">
        <template #default="{ row }">{{ row.difficulty }}</template>
      </el-table-column>
      <el-table-column label="优先级" width="80" align="center">
        <template #default="{ row }">
          <el-tag size="small" effect="plain" :type="priorityTagType(row.priority)">
            {{ row.priority }}
          </el-tag>
        </template>
      </el-table-column>
    </el-table>
  </template>
</section>
```

### 5.2 状态快捷标签

- 标签列表固定为：全部、进行中、已暂停、已完成、已取消。
- 每个标签显示数量，数量由**当前已加载的全部项目**（`allProjects`）在前端统计，不重新请求。
- 点击标签只切换前端过滤（`activeStatus`），不重新请求。
- 标签值映射：

| 标签 | 值 | 过滤条件 |
|---|---|---|
| 全部 | `''` | 不过滤 |
| 进行中 | `active` | `status === 'active'` |
| 已暂停 | `paused` | `status === 'paused'` |
| 已完成 | `completed` | `status === 'completed'` |
| 已取消 | `cancelled` | `status === 'cancelled'` |

- 数量统计：`allProjects.filter(p => p.status === value).length`；「全部」数量 = `allProjects.length`。

### 5.3 关键词搜索

- 输入框绑定 `keyword`。
- 回车（`@keyup.enter`）或点击清空（`@clear`）后触发 `handleKeywordSearch`。
- `handleKeywordSearch` 调用 `load()`，`load()` 把 `keyword` 传给 `listProjects({ keyword })`。
- 不做 300ms 防抖（本任务简化，回车触发即可），写进 concerns。

### 5.4 状态文案与颜色

| 状态值 | 中文 | 圆点颜色变量 |
|---|---|---|
| `active` | 进行中 | `var(--state-success)` |
| `paused` | 已暂停 | `var(--state-warn)` |
| `completed` | 已完成 | `var(--accent)` |
| `cancelled` | 已取消 | `var(--state-danger)` |

优先级标签类型：

| 优先级 | el-tag type |
|---|---|
| `P0` | `danger` |
| `P1` | `warning` |
| `P2` | `primary` |
| `P3` | `info` |

### 5.5 行点击跳详情

- 表格 `@row-click="handleRowClick"`。
- `handleRowClick(row: ProjectSummary)` 调用 `router.push(`/projects/${row.id}`)`。
- 名称列是 `router-link`，点击名称也会跳详情；行点击与名称点击不冲突（router-link 的点击会冒泡到 row-click，但目标相同，无副作用）。

### 5.6 输入输出示例

**示例 1：加载成功有数据**
- 操作：用户打开 `/projects`，后端返回 2 个项目（1 个 active，1 个 paused）。
- 界面：加载骨架消失，显示表格 2 行；状态标签显示「全部（2）」「进行中（1）」「已暂停（1）」「已完成（0）」「已取消（0）」；第一行编号 `PRJ-001`、名称「研发工作台」、状态圆点绿色 +「进行中」、PM「张三」、成员数 5、任务 3/10、进度条 71%、周期 `2025-01-01 ~ 2025-03-31`、难度 M、优先级 P2。

**示例 2：点击状态标签**
- 操作：用户点击「已暂停」标签。
- 界面：表格只剩 paused 项目；「已暂停」标签高亮；不发起新请求。

**示例 3：关键词搜索**
- 操作：用户在搜索框输入「研发」，按回车。
- 界面：发起 `GET /api/projects?keyword=研发`；表格只显示名称或编号含「研发」的项目。

**示例 4：加载失败**
- 操作：后端返回 500 或网络错误。
- 界面：显示 `el-result` 错误态，标题「加载失败」，副标题为错误文案，有「重试」按钮。

**示例 5：点击重试**
- 操作：用户点击「重试」按钮。
- 界面：重新发起 `listProjects`，进入加载态。

**示例 6：空列表**
- 操作：后端返回 `{ items: [] }`。
- 界面：显示 `el-empty`「暂无项目」。

**示例 7：筛选后空**
- 操作：已加载 1 个 active 项目，用户点击「已取消」标签。
- 界面：显示 `el-empty`「没有符合条件的项目」。

**示例 8：无权限**
- 操作：销售直接访问 `/projects`。
- 界面：路由守卫拦截，进 403 页；页面组件不渲染、不发请求。

## 6 边界情况和权限矩阵

### 6.1 权限矩阵

| 角色 | 权限配置 | 菜单显示 | 访问 /projects | 列表行为 | 新建按钮 |
|---|---|---|---|---|---|
| 销售 | 无 project 权限 | 不显示 | 403，不发请求 | 不渲染 | 不显示 |
| 工程师（PM） | project.view | 显示 | 200 | 看到自己 PM 的项目 | 不显示（无 project.create） |
| 工程师（member） | project.view | 显示 | 200 | 看到自己是成员的项目 | 不显示 |
| 工程师（observer） | project.view | 显示 | 200 | 看到自己是 observer 的项目 | 不显示 |
| 工程师（非成员） | project.view | 显示 | 200 | 空列表 | 不显示 |
| 组长 | project.view | 显示 | 200 | 看到组内 PM/成员的项目 | 不显示 |
| 经理 | project.view + project.edit + project.create | 显示 | 200 | 看到全部未删除项目 | 本任务不渲染 |
| BOSS | `*` | 显示 | 200 | 看到全部未删除项目 | 本任务不渲染 |
| 本项目 PM | project.view + project.create | 显示 | 200 | 看到自己 PM 的项目 | 本任务不渲染 |

**说明**：
- 本任务不渲染「新建项目」按钮，下一个任务实现弹窗后再加。
- 前端隐藏不等于安全，后端独立鉴权（PRJ-02A 已实现）。
- 销售任何页面不出现个人分数；本页面不展示任何分数字段。

### 6.2 边界情况

| 边界 | 处理 |
|---|---|
| `plan_start` 或 `plan_end` 为 null | 周期列显示「—」 |
| `progress` 为 0 | 进度条显示 0% |
| `task_total` 为 0 | 任务列显示 `0/0` |
| `member_count` 为 0 | 显示 0 |
| 后端返回非数组或字段缺失 | 归一化函数用 `Number()` / `Boolean()` 兜底，缺失字段给默认值（数字 0、布尔 false、字符串 ''） |
| 关键词为空字符串 | 不传 `keyword` 参数 |
| 快速切换状态标签 | 只改前端过滤，不请求，无竞态 |
| 快速连续搜索 | 用 `loadSequence` 序号防竞态（照 TeamPlanView 写法），旧请求返回后丢弃 |
| 行点击与名称链接 | 都跳 `/projects/:id`，目标一致 |

## 7 必须新增的测试用例清单

测试文件：`apps/web/src/views/projects/ProjectListView.spec.ts`

`describe('project list view')`，照 `TeamPlanView.spec.ts` 写法。

**Mock 设置**：
- `vi.mock('../../api/projects')`，mock `listProjects` 和 `getProject`。
- 挂载时 `global.plugins: [pinia, ElementPlus]`。
- 路由用真实 memory router（`createRouter({ history: createMemoryHistory(), routes: [...] })`），这样 `router-link` 和 `router.push` 都能正常工作。
- session store 权限设置照现有 spec 写法：`store.$patch({ roles, permissions })`。

**前置数据**：

```typescript
const PROJECTS = [
  {
    id: 1,
    code: 'PRJ-001',
    name: '研发工作台',
    description: '',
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
    show_points: true,
  },
  {
    id: 2,
    code: 'PRJ-002',
    name: '网关项目',
    description: '',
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
    show_points: false,
  },
];
```

**用例清单**：

| # | describe/it 名称 | 前置数据 | 断言 |
|---|---|---|---|
| 1 | `加载后渲染 2 行，显示名称、编号、进度文本` | `listProjects` resolve `PROJECTS`，权限 `['project.view']` | `flushPromises` 后 `wrapper.findAll('.el-table__row')` 长度 2；`wrapper.text()` 含「研发工作台」「PRJ-001」「83%」 |
| 2 | `点「已暂停」标签只剩 paused 项目` | 同上 | 点击 `[data-testid="status-tab-paused"]`，`flushPromises` 后 `.el-table__row` 长度 1，文本含「网关项目」，不含「研发工作台」 |
| 3 | `接口 reject 时显示错误与重试按钮，点重试再次调用 listProjects` | `listProjects` 第一次 reject `new Error('boom')`，第二次 resolve `PROJECTS` | `flushPromises` 后 `wrapper.find('.el-result')` 存在，文本含「加载失败」；点击重试按钮，`flushPromises` 后 `listProjects` 被调用 2 次，表格渲染 2 行 |
| 4 | `空数组显示「暂无项目」` | `listProjects` resolve `[]` | `flushPromises` 后 `wrapper.find('.el-empty')` 存在，文本含「暂无项目」 |
| 5 | `筛选后空显示「没有符合条件的项目」` | `listProjects` resolve 只有 active 的 1 个项目 | 点击「已取消」标签，`flushPromises` 后 `wrapper.find('.el-empty')` 存在，文本含「没有符合条件的项目」 |
| 6 | `无 project.create 权限不显示「新建项目」按钮` | 权限 `['project.view']` | 本任务不渲染按钮，断言 `wrapper.text()` 不含「新建项目」（若后续任务实现按钮，此用例改为断言按钮不存在） |
| 7 | `关键词回车后重新请求 listProjects` | `listProjects` resolve `PROJECTS` | 在 `[data-testid="project-keyword-input"]` 输入「研发」，`trigger('keyup.enter')`，`flushPromises` 后断言 `listProjects` 被调用且参数含 `keyword: '研发'` |

**测试注意**：
- Element Plus 组件在 jsdom 下查找用 class（`.el-table__row`、`.el-result`、`.el-empty`）或 `data-testid`。
- `el-progress` 的百分比文本在 jsdom 下渲染为 `83%`，用 `wrapper.text()` 断言。
- 不得 stub Teleport，不得 skip/only/todo。
- 已有用例名不得删除（本任务新建文件，无已有用例）。

## 8 明确不准动的地方

1. **`apps/web/src/router/modules/rdw.spec.ts`**：只允许把第 166–167 行 `toHaveLength(18)` 改成 `toHaveLength(19)`（可在用例名后注明含项目），其余断言一律不动。
2. **`apps/web/src/stores/session.ts`**：不修改。
3. **`apps/web/src/api/client.ts`**：不修改。
4. **`apps/web/src/utils/confirm.ts`**：不修改。
5. **`apps/web/src/layout/`** 下所有文件：不修改。
6. **`apps/api/`** 下所有文件：不修改。
7. **`packages/shared/`** 下所有文件：不修改。
8. **`apps/web/src/views/TeamPlanView.vue`、`TaskDetailView.vue`、`SupportDetailView.vue`、`WorkTypesView.vue`**：不修改。
9. **不存在 `apps/web/src/config/menu.ts`、`apps/web/src/layouts/AppShell.vue`**：不要写这些文件。
10. **`apps/web/src/router/modules/rdw.ts`**：只新增 2 条路由，其他条目不动。

## 9 DoD（验收标准）

1. `apps/web/src/api/projects.ts` 存在，导出 `ProjectStatus`、`ProjectSummary`、`ProjectDetail`、`ProjectMember` 类型和 `listProjects`、`getProject` 函数。
2. `listProjects` 调用 `get<{ items: ProjectSummary[] }>('/projects', { query: params })`，返回 `response.items`；`getProject` 调用 `get<ProjectDetail>(`/projects/${encodeURIComponent(String(id))}`)`。
3. 数字字段（`id`、`pm_id`、`member_count`、`task_total`、`task_accepted`、`progress`、`user_id`、`open_task_count`）用 `Number()` 归一化；布尔字段（`can_manage`、`show_points`、`is_pm`、`done`）用 `Boolean()` 归一化。
4. `apps/web/src/views/projects/ProjectListView.vue` 存在，页头标题「项目」、副标题「项目只做协作与进度汇总，不做个人排名」。
5. 列表页五态齐全：加载中 `el-skeleton`；错误 `el-result` + 重试按钮；空 `el-empty`「暂无项目」；筛选后空 `el-empty`「没有符合条件的项目」；有数据 `el-table`。
6. 状态快捷标签 5 个（全部/进行中/已暂停/已完成/已取消），带数量，数量由已加载的全部项目前端统计；点击标签只前端过滤，不重新请求。
7. 关键词搜索框存在，回车或清空触发重新请求，`keyword` 传给 `listProjects`。
8. 表格列完整：编号（等宽字体）、名称（router-link 到 `/projects/:id`）、状态（彩色圆点 + 中文）、PM、成员数、任务（`task_accepted/task_total`）、进度（`el-progress`，stroke-width 6，显示百分比）、周期（`plan_start ~ plan_end`，无则「—」）、难度、优先级。
9. 行点击跳 `/projects/:id`。
10. 状态圆点颜色只用 CSS 变量：active 用 `var(--state-success)`，paused 用 `var(--state-warn)`，completed 用 `var(--accent)`，cancelled 用 `var(--state-danger)`。
11. `apps/web/src/views/projects/ProjectDetailView.vue` 存在，只显示「项目详情」和「建设中」。
12. `apps/web/src/router/modules/rdw.ts` 中「工作」分组 children 里「团队计划」之后新增 `/projects`（name `projects`，meta.title「项目」，meta.roles `["project.view"]`）和 `/projects/:id`（name `project-detail`，meta.title「项目详情」，meta.roles `["project.view"]`，meta.showLink `false`）。
13. `apps/web/src/router/modules/rdw.spec.ts` 中 `toHaveLength(18)` 改为 `toHaveLength(19)`，其余断言不变。
14. `apps/web/src/views/projects/ProjectListView.spec.ts` 存在，第 7 节列出的 7 个用例全部通过。
15. 没有修改第 8 节列出的任何不准动的文件。
16. 没有使用 `any`、`@ts-ignore`、`v-html`。
17. 没有直接调用 `fetch`/`axios`，所有 HTTP 只经 `api/projects.ts` 的 `get`。
18. 页面颜色、间距只用 CSS 变量，不写硬编码色值。


## 10 总管审核补充（第 2 次运行，优先级最高）

1. 上一次运行 blocked 的主因是环境：rd-workbench 拉取 T-9 模板合并后没有重新安装依赖，typecheck 报 Cannot find type definition file for '@pureadmin/table/volar' / 'unplugin-icons/types/vue'，与代码无关。依赖已安装，typecheck 通过。另一处是审核员误判：把流水线自己写的 docs/runs/** 当成超范围写入；把本任务的详情页占位（只显示「建设中」）当成未实现详情页；要求加上本任务明确不渲染的「新建项目」按钮。这些都不是问题，不要因此改动。
2. 上一次第 3 轮产物只有 1 个测试失败：「关键词回车后重新请求 listProjects」里 wrapper.find('[data-testid="project-keyword-input"] input') 找不到元素。原因：Element Plus 的 el-input 会把 data-testid 透传到内部原生 input 上，所以选择器应直接写 wrapper.find('[data-testid="project-keyword-input"]')（它本身就是 input），或者 wrapper.find('input[data-testid="project-keyword-input"]')。先确认元素存在再 setValue、trigger('keyup.enter')。
3. el-input 上的 @keyup.enter 和 @clear 监听器会透传到内部原生 input，可以正常触发；保持这种写法即可。
4. rdw.spec.ts 除了把 18 改成 19，还需要同步更新「菜单分组与旧 menu.ts 一致」用例里「工作」分组的 visibleChildren 列表（加入「项目」）以及「每个页面的 meta.roles 与旧 permission 一致」用例里的期望表（加入 projects、project-detail → ["project.view"]）。只允许这三处与新增路由对应的更新，不删已有条目。
5. 详情页占位组件 ProjectDetailView.vue 只显示标题「项目详情」和 el-empty「建设中」，不要实现详情页内容。
