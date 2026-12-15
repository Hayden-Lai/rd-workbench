# PRJ-05C 第 1 轮 product 原始回复（2026-12-16 02:18:17 北京时间）

# PRJ-05C 前端项目详情页（只读）开发规格

## 1 目标与范围

把 PRJ-05B 建的占位组件 `apps/web/src/views/projects/ProjectDetailView.vue` 替换为真正的只读详情页。

**本任务做什么**：
- 详情页展示项目概览、任务列表、成员列表三个页签。
- 右侧「属性」面板展示项目关键属性。
- 概览页签底部用 `el-timeline` 展示状态日志（来自 `GET /projects/:id/status-logs`）。
- 数据来自 `GET /projects/:id`（PRJ-02A 4.2）、`GET /projects/:id/tasks`（PRJ-02C 4.5）、`GET /projects/:id/status-logs`（PRJ-03A 4.3），三个请求并行。
- 详情 404 显示「项目不存在或无权查看」+ 返回项目列表按钮；其他错误显示 ElAlert 错误文案（取后端 message）。
- 页签支持 `?tab=tasks|members` 直达，切换时 `router.replace` 更新 query。

**本任务不做什么**：
- 不做任何写操作（创建、编辑、删除、状态流转、成员管理），头部操作按钮留到 PRJ-05D。
- 不改路由（05B 已加好）。
- 不改后端任何文件。
- 不改 `ProjectListView.vue` 及其测试。

**允许写的文件**：
- `apps/web/src/views/projects/ProjectDetailView.vue`（替换占位）
- `apps/web/src/views/projects/ProjectDetailView.spec.ts`（新建）
- `apps/web/src/api/projects.ts`（只追加 `listProjectTasks`、`listProjectStatusLogs` 函数与类型，不改已有导出）

**口径（不得改）**：
- 页面渲染在模板布局 `apps/web/src/layout` 内，页面本身不做外壳。
- 风格与 `SupportDetailView.vue`、`TaskDetailView.vue`、`TeamPlanView.vue` 一致：中性灰底、白卡片 `plane-card` + 1px 细边框、圆角、无阴影、主色靛蓝（`--accent`）；颜色、间距只用 CSS 变量，不写硬编码色值。
- 每个区域只有一个主按钮；本任务头部不放操作按钮。
- 所有 HTTP 只经 `apps/web/src/api/*.ts`。
- 后端字段 snake_case，前端项目模块 `api/projects.ts` 直接用 snake_case 字段名，数字字段 `Number()` 归一化。
- 销售没有 `project.view`，菜单不显示项目，直接访问 `/projects` 进 403；销售任何页面不出现个人分数。
- 不要用 `any` / `@ts-ignore` / `v-html`。
- 测试：vitest + @vue/test-utils + jsdom，mount 时 global.plugins 加 ElementPlus；el-dialog 会 teleport 到 body，用 attachTo: document.body 并从 document.body 查元素；不得 stub Teleport，不得 skip/only/todo；已有用例名不得删除。

---

## 2 要改/新建的文件清单

| 文件 | 操作 | 说明 |
|---|---|---|
| `apps/web/src/views/projects/ProjectDetailView.vue` | 替换占位 | 完整只读详情页：页头 + 左正文 el-tabs（概览/任务/成员）+ 右侧属性面板 |
| `apps/web/src/views/projects/ProjectDetailView.spec.ts` | 新建 | 组件测试，覆盖第 7 节列出的用例 |
| `apps/web/src/api/projects.ts` | 修改 | 只追加 `listProjectTasks`、`listProjectStatusLogs` 函数与 `ProjectTask`、`ProjectStatusLog` 类型；不改已有导出 |

**明确不准动的文件**：
- 后端所有文件（`apps/api/**`）
- `apps/web/src/router/index.ts`
- `apps/web/src/router/modules/rdw.ts`（路由 05B 已加好）
- `apps/web/src/layout/**`（模板布局，一律不许动）
- `apps/web/src/views/projects/ProjectListView.vue` 及其测试
- `apps/web/src/api/client.ts`
- `apps/web/src/utils/confirm.ts`
- `apps/web/src/stores/**`
- `apps/web/src/composables/**`
- `packages/shared/**`

---

## 3 现有代码原文摘录

### 3.1 路由条目（05B 已加，本任务不改，仅确认存在）

出处：`apps/web/src/router/modules/rdw.ts`（现有文件，05B 已加项目路由；以下为现有详情页路由写法参考）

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

### 3.2 详情页布局模板（右侧属性面板 + 左正文）

出处：`apps/web/src/views/support/SupportDetailView.vue`（模板部分）

```html
      <div class="support-detail-grid">
        <div class="support-detail-main">
          <section class="plane-card">
            <h2>基本信息</h2>
            <dl class="support-fields">
              <div>
                <dt>客户</dt>
                <dd>{{ ticket.customer }}</dd>
              </div>
              <div>
                <dt>型号</dt>
                <dd>{{ ticket.model ?? '—' }}</dd>
              </div>
              <div>
                <dt>固件版本</dt>
                <dd>{{ ticket.fwVersion ?? '—' }}</dd>
              </div>
              <div>
                <dt>问题描述</dt>
                <dd>{{ ticket.issue }}</dd>
              </div>
              <div>
                <dt>期望时间</dt>
                <dd>{{ ticket.expectedAt ?? '—' }}</dd>
              </div>
              <div>
                <dt>联系人</dt>
                <dd>{{ ticket.contact ?? '—' }}</dd>
              </div>
              <div>
                <dt>提交人</dt>
                <dd>{{ submitterLabel }}</dd>
              </div>
            </dl>
          </section>
        </div>

        <aside class="support-detail-aside">
          <section class="plane-card">
            <h2>属性</h2>
            <dl class="property-list">
              <div>
                <dt>状态</dt>
                <dd>
                  <ElTag :type="statusMeta.type" effect="light">
                    {{ statusMeta.label }}
                  </ElTag>
                </dd>
              </div>
              <div v-if="!isSales">
                <dt>优先级</dt>
                <dd>
                  <ElTag :type="priorityType" effect="light">
                    {{ ticket.priority }}
                  </ElTag>
                </dd>
              </div>
              <div v-if="!isSales">
                <dt>档位</dt>
                <dd>
                  <ElTag :type="tierMeta.type" effect="light">
                    {{ tierMeta.label }}
                  </ElTag>
                </dd>
              </div>
              <div>
                <dt>提交人</dt>
                <dd>{{ submitterLabel }}</dd>
              </div>
              <div v-if="!isSales">
                <dt>处理人</dt>
                <dd>{{ assigneeLabel }}</dd>
              </div>
              <div>
                <dt>创建时间</dt>
                <dd>{{ formatDateTime(ticket.createdAt) }}</dd>
              </div>
              <div>
                <dt>更新时间</dt>
                <dd>{{ formatDateTime(ticket.updatedAt) }}</dd>
              </div>
            </dl>
          </section>
        </aside>
      </div>
```

### 3.3 详情页布局样式（CSS 变量）

出处：`apps/web/src/views/support/SupportDetailView.vue`（style 部分）

```css
.support-detail {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.support-detail-skeleton {
  padding: var(--space-6);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  background: var(--surface);
}

.support-detail-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-4);
}

.support-detail-heading {
  min-width: 0;
}

.support-detail-heading h1 {
  margin: 0;
  font-size: var(--text-xl);
  font-weight: 600;
  color: var(--fg);
  overflow-wrap: anywhere;
}

.support-detail-no {
  margin: 4px 0 0;
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--muted);
}

.support-detail-head-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: var(--space-3);
  flex-wrap: wrap;
  flex-shrink: 0;
}

.support-detail-grid {
  display: flex;
  gap: var(--space-4);
  align-items: flex-start;
}

.support-detail-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.support-detail-aside {
  width: 280px;
  flex-shrink: 0;
}

.plane-card {
  padding: var(--space-4);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  background: var(--surface);
}

.plane-card h2 {
  margin: 0 0 var(--space-3);
  font-size: var(--text-base);
  color: var(--fg);
}

.property-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  margin: 0;
}

.property-list dt {
  font-size: var(--text-xs);
  color: var(--muted);
}

.property-list dd {
  margin: 2px 0 0;
  font-size: var(--text-sm);
  color: var(--fg);
  overflow-wrap: anywhere;
}

@media (max-width: 1023px) {
  .support-detail-head {
    flex-direction: column;
    align-items: stretch;
  }

  .support-detail-head-actions {
    justify-content: flex-start;
  }

  .support-detail-grid {
    flex-direction: column;
  }

  .support-detail-aside {
    width: 100%;
  }
}
```

### 3.4 页头写法（标题 + 编号 + 状态标签）

出处：`apps/web/src/views/support/SupportDetailView.vue`（模板部分）

```html
      <header class="support-detail-head">
        <div class="support-detail-heading">
          <h1>{{ ticket.title }}</h1>
          <p class="support-detail-no">{{ ticket.ticketNo }}</p>
        </div>
        <div class="support-detail-head-actions">
          <ElTag :type="statusMeta.type" effect="light">
            {{ statusMeta.label }}
          </ElTag>
        </div>
      </header>
```

### 3.5 状态标签映射写法

出处：`apps/web/src/views/support/SupportDetailView.vue`（script 部分）

```typescript
type ElTagType = 'primary' | 'success' | 'warning' | 'info' | 'danger';

const STATUS_META: Record<string, { label: string; type: ElTagType }> = {
  pending_evaluation: { label: '待评估', type: 'info' },
  claimed: { label: '已领取', type: 'info' },
  processing: { label: '处理中', type: 'warning' },
  pending_rd_acceptance: { label: '待研发验收', type: 'warning' },
  pending_review: { label: '待审核', type: 'info' },
  closed: { label: '已关闭', type: 'success' },
  cancelled: { label: '已作废', type: 'danger' },
};
```

### 3.6 任务状态中文名映射（现有来源）

出处：`apps/web/src/views/TaskDetailView.vue`（script 部分）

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

**注意**：`TaskDetailView.vue` 的 `STATUS_TEXT` 是组件内部常量，未导出。本任务在 `ProjectDetailView.vue` 组件内照抄一份（不得改 `TaskDetailView.vue`）。任务状态还有 `closed`（已关闭），`TaskDetailView.vue` 的映射里没有，本任务补上：`closed: '已关闭'`。

### 3.7 任务状态标签颜色映射

出处：`apps/web/src/views/TaskDetailView.vue`（script 部分）

```typescript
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

**注意**：本任务在 `ProjectDetailView.vue` 内照抄一份，并补 `closed` 为 `'primary'`（与 accepted 同色）。

### 3.8 「更多」下拉菜单写法（本任务暂不用，05D 用；此处仅作参考）

出处：`apps/web/src/views/TaskDetailView.vue`（模板部分，第 546–552 行附近）

```html
          <el-dropdown
            v-if="hasMoreActions"
            trigger="click"
            @command="handleCommand"
          >
            <el-button size="small" :icon="MoreFilled">更多</el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item v-if="canProgress" command="progress">
                  更新进度
                </el-dropdown-item>
                <el-dropdown-item v-if="canBlock" command="block">
                  标记阻塞
                </el-dropdown-item>
                <el-dropdown-item v-if="canCancel" command="cancel" divided>
                  <span class="td-danger-item">取消任务</span>
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
```

### 3.9 加载态与错误态写法

出处：`apps/web/src/views/support/SupportDetailView.vue`（模板部分）

```html
    <ElSkeleton v-if="loading" :rows="3" animated class="support-detail-skeleton" />

    <ElEmpty
      v-else-if="!canView"
      description="无权限查看支持单（403）"
    />

    <ElResult v-else-if="error" icon="error" title="加载失败" :sub-title="error">
      <template #extra>
        <ElButton type="primary" @click="load">重试</ElButton>
      </template>
    </ElResult>

    <ElEmpty v-else-if="!ticket" description="暂无支持单数据" />
```

### 3.10 错误信息提取写法

出处：`apps/web/src/views/support/SupportDetailView.vue`（script 部分）

```typescript
function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载支持单失败，请稍后重试';
}
```

### 3.11 时间格式化写法（Asia/Shanghai）

出处：`apps/web/src/views/support/SupportDetailView.vue`（script 部分）

```typescript
function formatDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const parts = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const pick = (type: string): string =>
    parts.find((part) => part.type === type)?.value ?? '';
  return `${pick('year')}-${pick('month')}-${pick('day')} ${pick('hour')}:${pick('minute')}`;
}
```

### 3.12 测试 mock 写法

出处：`apps/web/src/views/TaskDetailView.spec.ts`（现有测试文件）

```typescript
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import ElementPlus, { ElMessage } from 'element-plus';
import TaskDetailView from './TaskDetailView.vue';
import { useSessionStore } from '../stores/session';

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

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { id: '9' } }),
  useRouter: () => ({ back: vi.fn() }),
}));

const mountedWrappers: ReturnType<typeof mount>[] = [];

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

afterEach(() => {
  for (const wrapper of mountedWrappers.splice(0)) {
    wrapper.unmount();
  }
  document.body.innerHTML = '';
});
```

### 3.13 现有 api/projects.ts 的导出（口径，写手以仓库实际文件为准）

出处：`apps/web/src/api/projects.ts`（PRJ-05B 已建；以下为预期结构，写手以仓库实际文件为准）

```typescript
import { get } from './client';

export interface ProjectSummary {
  id: number;
  code: string;
  name: string;
  description: string;
  difficulty: string;
  priority: string;
  status: string;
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

export interface ProjectDetail extends ProjectSummary {
  deliverables: Array<{ text: string; done: boolean }>;
  paused_at: string | null;
  created_at: string;
  members: ProjectMember[];
}

export interface ProjectMember {
  user_id: number;
  display_name: string;
  member_role: 'member' | 'observer';
  is_pm: boolean;
  open_task_count: number;
}

export async function getProject(id: string): Promise<ProjectDetail> {
  return get<ProjectDetail>(`/projects/${encodeURIComponent(id)}`);
}

export async function listProjects(params?: {
  status?: string;
  keyword?: string;
}): Promise<{ items: ProjectSummary[] }> {
  return get<{ items: ProjectSummary[] }>('/projects', { query: params });
}
```

**注意**：以上为预期结构，写手以仓库实际文件为准；本任务只追加，不改已有导出。

---

## 4 接口与数据定义

### 4.1 GET /projects/:id（PRJ-02A 4.2，已有）

- **路径**：`/api/projects/:id`
- **方法**：GET
- **前端调用**：`getProject(id: string): Promise<ProjectDetail>`（已有，见 3.13）

**响应 200 示例**：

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

**错误**：

| 错误码 | HTTP 状态 | 中文文案 | 前端处理 |
|---|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 | ElAlert 显示后端 message |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 | ElAlert 显示后端 message |
| `NOT_FOUND` | 404 | 项目不存在 | ElEmpty「项目不存在或无权查看」+ 返回项目列表按钮 |

### 4.2 GET /projects/:id/tasks（PRJ-02C 4.5，已有）

- **路径**：`/api/projects/:id/tasks`
- **方法**：GET
- **前端调用**：`listProjectTasks(id: string): Promise<{ items: ProjectTask[] }>`（本任务新增）

**响应 200 示例**：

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

**错误**：

| 错误码 | HTTP 状态 | 中文文案 | 前端处理 |
|---|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 | ElAlert 显示后端 message |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 | ElAlert 显示后端 message |
| `NOT_FOUND` | 404 | 项目不存在 | ElEmpty「项目不存在或无权查看」+ 返回项目列表按钮 |

### 4.3 GET /projects/:id/status-logs（PRJ-03A 4.3，已有；本任务实现）

- **路径**：`/api/projects/:id/status-logs`
- **方法**：GET
- **前端调用**：`listProjectStatusLogs(id: string): Promise<{ items: ProjectStatusLog[] }>`（本任务新增）

**响应 200 示例**：

```json
{
  "items": [
    {
      "id": 2,
      "from_status": "completed",
      "to_status": "active",
      "reason": "有任务被申诉推翻，需要重新处理",
      "actor_id": 10,
      "actor_name": "张三",
      "created_at": "2025-01-15T10:00:00.000Z"
    },
    {
      "id": 1,
      "from_status": "active",
      "to_status": "completed",
      "reason": "项目完成",
      "actor_id": 10,
      "actor_name": "张三",
      "created_at": "2025-01-10T09:00:00.000Z"
    }
  ]
}
```

**错误**：

| 错误码 | HTTP 状态 | 中文文案 | 前端处理 |
|---|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 | ElAlert 显示后端 message |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 | ElAlert 显示后端 message |
| `NOT_FOUND` | 404 | 项目不存在 | ElEmpty「项目不存在或无权查看」+ 返回项目列表按钮 |

### 4.4 前端新增函数签名（apps/web/src/api/projects.ts 追加）

```typescript
export interface ProjectTask {
  id: number;
  task_no: string;
  title: string;
  category: string;
  owner_id: number;
  owner_name: string;
  status: string;
  progress: number;
  start_date: string;
  due_date: string;
  plan_days: number;
  fixed_points: number | null;
  predecessor_task_id: number | null;
  predecessor_lag_days: number;
}

export interface ProjectStatusLog {
  id: number;
  from_status: string;
  to_status: string;
  reason: string;
  actor_id: number;
  actor_name: string;
  created_at: string;
}

export async function listProjectTasks(
  id: string,
): Promise<{ items: ProjectTask[] }> {
  return get<{ items: ProjectTask[] }>(
    `/projects/${encodeURIComponent(id)}/tasks`,
  );
}

export async function listProjectStatusLogs(
  id: string,
): Promise<{ items: ProjectStatusLog[] }> {
  return get<{ items: ProjectStatusLog[] }>(
    `/projects/${encodeURIComponent(id)}/status-logs`,
  );
}
```

**数字归一化**：`ProjectTask` 的 `id`、`owner_id`、`progress`、`plan_days`、`fixed_points`、`predecessor_task_id`、`predecessor_lag_days` 在 api 层用 `Number()` 归一化。`fixed_points` 可能为 `null`（show_points=false 时），保持 `null`。

**归一化实现**（在 `listProjectTasks` 内）：

```typescript
export async function listProjectTasks(
  id: string,
): Promise<{ items: ProjectTask[] }> {
  const result = await get<{
    items: Array<Omit<ProjectTask, 'id' | 'owner_id' | 'progress' | 'plan_days' | 'fixed_points' | 'predecessor_task_id' | 'predecessor_lag_days'> & {
      id: string | number;
      owner_id: string | number;
      progress: string | number;
      plan_days: string | number;
      fixed_points: string | number | null;
      predecessor_task_id: string | number | null;
      predecessor_lag_days: string | number;
    }>;
  }>(`/projects/${encodeURIComponent(id)}/tasks`);
  return {
    items: result.items.map((item) => ({
      ...item,
      id: Number(item.id),
      owner_id: Number(item.owner_id),
      progress: Number(item.progress),
      plan_days: Number(item.plan_days),
      fixed_points: item.fixed_points === null ? null : Number(item.fixed_points),
      predecessor_task_id:
        item.predecessor_task_id === null
          ? null
          : Number(item.predecessor_task_id),
      predecessor_lag_days: Number(item.predecessor_lag_days),
    })),
  };
}
```

---

## 5 页面结构与交互

### 5.1 整体布局

```
┌─────────────────────────────────────────────────────────┐
│ 页头：项目名（h1）+ 编号 code + 状态标签（el-tag）        │
├──────────────────────────────────────┬──────────────────┤
│ 左正文（flex:1）                      │ 右侧属性面板      │
│ ┌──────────────────────────────────┐ │ (280px)          │
│ │ el-tabs：概览 / 任务 / 成员       │ │ ┌──────────────┐ │
│ │ ┌──────────────────────────────┐ │ │ │ 属性          │ │
│ │ │ 概览内容（见 5.3）            │ │ │ │ PM           │ │
│ │ │ 任务表格（见 5.4）            │ │ │ │ 状态         │ │
│ │ │ 成员表格（见 5.5）            │ │ │ │ 计划周期     │ │
│ │ └──────────────────────────────┘ │ │ │ 难度         │ │
│ └──────────────────────────────────┘ │ │ 优先级       │ │
│                                      │ │ 成员数       │ │
│                                      │ │ 任务完成     │ │
│                                      │ │ 进度         │ │
│                                      │ └──────────────┘ │
└──────────────────────────────────────┴──────────────────┘
```

### 5.2 页头

- 标题 = 项目名（`project.name`）
- 副标题 = 编号（`project.code`）
- 状态标签：`el-tag`，映射如下（与 PRJ-05B 列表页一致，本任务在详情页内照抄一份）：

| 状态值 | 中文 | el-tag type |
|---|---|---|
| `active` | 进行中 | `success` |
| `paused` | 已暂停 | `warning` |
| `completed` | 已完成 | `primary` |
| `cancelled` | 已取消 | `danger` |

- 右侧暂不放操作按钮（PRJ-05D 加）。

### 5.3 概览页签

**信息栏**（用 `dl` 或类似结构展示）：
- PM：`project.pm_name`
- 计划周期：`project.plan_start` ~ `project.plan_end`（任一为 null 显示「—」）
- 难度：`project.difficulty`（S/M/L/XL 原样显示）
- 优先级：`project.priority`（P0/P1/P2/P3 原样显示，可用 el-tag）
- 成员数：`project.member_count`
- 任务完成：`project.task_accepted` / `project.task_total`
- 进度：`el-progress` 显示 `project.progress`%

**描述**：
- `project.description` 非空 → 显示原文
- 空 → 显示「暂无描述」（灰色 muted 文字）

**交付物 DoD 清单**（只读）：
- 每条前面是勾或空圈：`done=true` 显示勾（✓），`done=false` 显示空圈（○）
- `done=true` 的条目文字划线变灰（CSS `text-decoration: line-through; color: var(--muted)`）
- 空数组 `[]` → 显示「未设置交付物」

**paused 提示**：
- `project.status === 'paused'` 时显示一条 `el-alert`：「项目已暂停（暂停于 YYYY-MM-DD）」，日期取 `project.paused_at` 格式化（只取日期部分，Asia/Shanghai）
- `paused_at` 为 null 时只显示「项目已暂停」

**状态日志（本任务实现）**：
- 在概览页签底部用 `el-timeline` 展示 `listProjectStatusLogs` 返回的日志。
- 每条显示：`from_status → to_status`（中文映射）、`reason`、`actor_name`、`created_at`（用 `formatDateTime` 格式化）。
- 空列表显示「暂无状态变更记录」。
- 状态日志加载失败不影响主内容显示（静默失败，显示「暂无状态变更记录」）。

### 5.4 任务页签

**ElTable 列**：

| 列 | 字段 | 说明 |
|---|---|---|
| 标题 | `title` | 点击跳 `/tasks/:id` 详情，用 `router-link`（或 `el-table` 的 `#default` 插槽内放 `router-link`） |
| 负责人 | `owner_name` | 原样显示 |
| 状态 | `status` | 中文映射 + el-tag（见 3.6、3.7，补 `closed: '已关闭'`） |
| 计划开始 | `start_date` | 原样显示（后端已格式化 YYYY-MM-DD） |
| 计划结束 | `due_date` | 原样显示 |
| 积分 | `fixed_points` | 仅 `project.show_points === true` 时显示；`fixed_points` 为 null 显示「—」 |

**空列表**：`el-empty` description「项目下还没有任务」。

**注意**：任务列表包含已取消任务（后端返回所有任务），前端不过滤。

### 5.5 成员页签

**ElTable 列**：

| 列 | 字段 | 说明 |
|---|---|---|
| 姓名 | `display_name` | 原样显示 |
| 角色 | `is_pm` / `member_role` | `is_pm=true` → el-tag「项目经理」；`member_role='member'` → 「成员」；`member_role='observer'` → 「观察者」 |
| 进行中任务数 | `open_task_count` | 原样显示 |

**空列表**：`el-empty` description「暂无成员」。

### 5.6 右侧属性面板

卡片标题「属性」，用 `dl.property-list` 列属性：

| 属性 | 字段 | 显示 |
|---|---|---|
| PM | `pm_name` | 原样 |
| 状态 | `status` | el-tag（同页头映射） |
| 计划周期 | `plan_start` / `plan_end` | `YYYY-MM-DD ~ YYYY-MM-DD`，任一为 null 显示「—」 |
| 难度 | `difficulty` | 原样 |
| 优先级 | `priority` | 原样（可用 el-tag） |
| 成员数 | `member_count` | 原样 |
| 任务完成 | `task_accepted` / `task_total` | `3 / 10` |
| 进度 | `progress` | `el-progress` 或文字 `71%` |

### 5.7 页签与 query 同步

- 默认页签：`overview`（概览）
- `?tab=tasks` → 直达任务页签
- `?tab=members` → 直达成员页签
- 切换页签时 `router.replace({ query: { ...route.query, tab: activeTab } })`
- 非法 tab 值（如 `?tab=xxx`）→ 回退到 `overview`

**实现**：

```typescript
const route = useRoute();
const router = useRouter();

const activeTab = ref<'overview' | 'tasks' | 'members'>('overview');

function initTabFromQuery(): void {
  const tab = route.query.tab;
  if (tab === 'tasks' || tab === 'members') {
    activeTab.value = tab;
  } else {
    activeTab.value = 'overview';
  }
}

function handleTabChange(tab: string | number): void {
  const value = String(tab);
  if (value === 'tasks' || value === 'members' || value === 'overview') {
    activeTab.value = value;
    void router.replace({
      query: { ...route.query, tab: value === 'overview' ? undefined : value },
    });
  }
}
```

**注意**：`router.replace` 的 query 中 `tab: undefined` 会移除该参数。

### 5.8 加载态与错误态

**四态判断**（按顺序）：

1. **加载中**：`loading === true` → 显示 `el-skeleton :rows="8" animated`
2. **404**：`notFound === true` → 显示 `el-empty` description「项目不存在或无权查看」+ `el-button`「返回项目列表」（点击 `router.push('/projects')`）
3. **其他错误**：`error !== ''` → 显示 `el-alert type="error"` 标题「加载失败」+ 错误文案（后端 message）+ `el-button`「重试」（点击重新 load）
4. **有数据**：`project !== null` → 显示正常内容

**加载逻辑**：

```typescript
async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  notFound.value = false;
  try {
    const [detail, taskRows, statusLogRows] = await Promise.all([
      getProject(projectId.value),
      listProjectTasks(projectId.value),
      listProjectStatusLogs(projectId.value),
    ]);
    project.value = detail;
    tasks.value = taskRows.items;
    statusLogs.value = statusLogRows.items;
  } catch (cause) {
    project.value = null;
    tasks.value = [];
    statusLogs.value = [];
    if (cause instanceof ApiError && cause.status === 404) {
      notFound.value = true;
    } else {
      error.value = messageOf(cause, '加载项目失败，请稍后重试');
    }
  } finally {
    loading.value = false;
  }
}
```

**注意**：`Promise.all` 中任一请求失败都会进入 catch。如果详情 404 但任务列表也 404，只显示一次「项目不存在或无权查看」。如果详情成功但任务列表失败（理论上不会，因为权限一致），显示错误态。

### 5.9 输入输出示例

| 用户操作 | 界面结果 |
|---|---|
| 打开 `/projects/1` | 加载中显示骨架屏；加载完成后显示页头（项目名、编号、状态标签）+ 概览页签 + 右侧属性面板 |
| 打开 `/projects/999`（不存在） | 显示「项目不存在或无权查看」+「返回项目列表」按钮 |
| 点击「返回项目列表」按钮 | 跳转 `/projects` |
| 打开 `/projects/1?tab=tasks` | 直达任务页签，显示任务表格 |
| 点击「任务」页签 | 切换到任务页签，URL query 变为 `?tab=tasks` |
| 点击「成员」页签 | 切换到成员页签，URL query 变为 `?tab=members` |
| 点击「概览」页签 | 切换到概览页签，URL query 移除 `tab` 参数 |
| 任务页签点击任务标题 | 跳转 `/tasks/:id` |
| 项目 `show_points=false` | 任务表格不显示积分列 |
| 项目 `show_points=true` | 任务表格显示积分列 |
| 项目 `status='paused'` | 概览页签显示 el-alert「项目已暂停（暂停于 2025-02-01）」 |
| 项目 `deliverables=[]` | 概览页签显示「未设置交付物」 |
| 项目 `description=''` | 概览页签显示「暂无描述」 |
| 任务列表为空 | 任务页签显示 el-empty「项目下还没有任务」 |
| 成员列表为空 | 成员页签显示 el-empty「暂无成员」 |
| 状态日志有 2 条 | 概览页签底部 el-timeline 显示 2 条日志 |
| 状态日志为空 | 概览页签底部显示「暂无状态变更记录」 |

---

## 6 边界情况和权限矩阵

### 6.1 权限矩阵

| 角色 | 权限配置 | 访问详情页 | 显示积分列 | 显示操作按钮 |
|---|---|---|---|---|
| 销售 | 无 project.view | 403（路由守卫拦截，不进入页面） | — | — |
| 工程师 eA（PM） | project.view | 可见 | 是（show_points=true） | 无（05D 加） |
| 工程师 eB（member） | project.view | 可见 | 是（show_points=true） | 无 |
| 工程师 eB（observer） | project.view | 可见 | 否（show_points=false） | 无 |
| 工程师 eC（非成员） | project.view | 404「项目不存在或无权查看」 | — | — |
| 组长 | project.view | 可见（组内项目） | 否（show_points=false） | 无 |
| 经理 | project.view + project.edit | 可见（全部） | 是（show_points=true） | 无 |
| BOSS | `*` | 可见（全部） | 是（show_points=true） | 无 |
| 本项目 PM（产品经理） | project.view | 可见（自己 PM 的项目） | 是（show_points=true） | 无 |

**说明**：
- 前端不主动判断权限，后端返回什么就显示什么。
- `show_points` 由后端计算，前端只根据 `project.show_points` 决定是否显示积分列。
- 销售没有 `project.view`，路由守卫会拦截，不会进入本页面。
- 本任务头部不放操作按钮，所以 `can_manage` 不影响 UI。

### 6.2 边界情况

| 边界 | 处理 |
|---|---|
| `plan_start` 或 `plan_end` 为 null | 显示「—」 |
| `paused_at` 为 null 但 status=paused | 只显示「项目已暂停」 |
| `deliverables` 为空数组 | 显示「未设置交付物」 |
| `description` 为空字符串 | 显示「暂无描述」 |
| 任务列表为空 | el-empty「项目下还没有任务」 |
| 成员列表为空 | el-empty「暂无成员」 |
| `fixed_points` 为 null（show_points=false） | 积分列不显示（整列隐藏） |
| `fixed_points` 为 null 但 show_points=true（理论不会） | 显示「—」 |
| 任务状态为 `closed` | 显示「已关闭」，el-tag type=primary |
| 任务状态为未知值 | 原样显示状态值 |
| 项目状态为未知值 | 原样显示状态值 |
| `?tab=xxx`（非法值） | 回退到概览页签 |
| 详情 404 且任务列表 404 | 只显示一次「项目不存在或无权查看」 |
| 详情成功但任务列表失败 | 显示错误态（el-alert + 重试） |
| 状态日志请求失败 | 静默失败，显示「暂无状态变更记录」，不影响主内容 |
| 数字字段为字符串（后端未归一化） | api 层 `Number()` 归一化 |

---

## 7 必须新增的测试用例清单

测试文件：`apps/web/src/views/projects/ProjectDetailView.spec.ts`

`describe('ProjectDetailView')`，照 `TaskDetailView.spec.ts` 写法 mock api 模块。

**Mock 模块**：
- `vi.mock('../api/projects')`：mock `getProject`、`listProjectTasks`、`listProjectStatusLogs`
- `vi.mock('../api/client')`：mock `ApiError` 类（照 TaskDetailView.spec.ts）
- `vi.mock('vue-router')`：mock `useRoute` 返回 `{ params: { id: '1' }, query: {} }`，`useRouter` 返回 `{ replace: vi.fn(), push: vi.fn() }`

**辅助函数**：

```typescript
function makeProject(overrides: Partial<ProjectDetail> = {}): ProjectDetail {
  return {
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
    task_total: 3,
    task_accepted: 1,
    progress: 71,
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
        open_task_count: 2,
      },
      {
        user_id: 11,
        display_name: '李四',
        member_role: 'observer',
        is_pm: false,
        open_task_count: 0,
      },
    ],
    ...overrides,
  };
}

function makeTask(overrides: Partial<ProjectTask> = {}): ProjectTask {
  return {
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
    ...overrides,
  };
}

function makeStatusLog(overrides: Partial<ProjectStatusLog> = {}): ProjectStatusLog {
  return {
    id: 1,
    from_status: 'active',
    to_status: 'completed',
    reason: '项目完成',
    actor_id: 10,
    actor_name: '张三',
    created_at: '2025-01-10T09:00:00.000Z',
    ...overrides,
  };
}
```

**用例清单**：

| # | describe/it 名称 | 前置数据 | 断言 |
|---|---|---|---|
| 1 | `正常渲染概览信息与进度` | `getProject` 返回 `makeProject()`，`listProjectTasks` 返回 `{ items: [makeTask()] }`，`listProjectStatusLogs` 返回 `{ items: [] }` | 页面显示项目名「研发工作台」、编号「PRJ-001」、状态「进行中」、PM「张三」、进度「71%」、任务完成「1 / 3」 |
| 2 | `show_points=false 时任务页签无积分列` | `getProject` 返回 `makeProject({ show_points: false })`，`listProjectTasks` 返回 `{ items: [makeTask()] }`；切换到任务页签 | 表格不显示「积分」列头；不显示「20」 |
| 3 | `show_points=true 时任务页签有积分列` | `getProject` 返回 `makeProject({ show_points: true })`，`listProjectTasks` 返回 `{ items: [makeTask()] }`；切换到任务页签 | 表格显示「积分」列头；显示「20」 |
| 4 | `404 显示项目不存在或无权查看` | `getProject` reject `new ApiError({ code: 'NOT_FOUND', message: '项目不存在', status: 404 })`，`listProjectTasks` 同样 reject，`listProjectStatusLogs` 同样 reject | 页面显示「项目不存在或无权查看」；显示「返回项目列表」按钮 |
| 5 | `?tab=members 直达成员页签` | `useRoute` 返回 `{ params: { id: '1' }, query: { tab: 'members' } }`；`getProject` 返回 `makeProject()` | 成员页签处于激活状态；显示成员表格（张三、李四） |
| 6 | `observer 显示观察者、PM 显示项目经理` | `getProject` 返回 `makeProject()`；切换到成员页签 | 显示「项目经理」标签（张三）；显示「观察者」（李四） |
| 7 | `交付物空数组显示未设置交付物` | `getProject` 返回 `makeProject({ deliverables: [] })` | 概览页签显示「未设置交付物」 |
| 8 | `paused 项目显示暂停提示` | `getProject` 返回 `makeProject({ status: 'paused', paused_at: '2025-02-01T00:00:00.000Z' })` | 概览页签显示「项目已暂停（暂停于 2025-02-01）」 |
| 9 | `描述为空显示暂无描述` | `getProject` 返回 `makeProject({ description: '' })` | 概览页签显示「暂无描述」 |
| 10 | `任务列表为空显示项目下还没有任务` | `getProject` 返回 `makeProject()`，`listProjectTasks` 返回 `{ items: [] }`；切换到任务页签 | 显示 el-empty「项目下还没有任务」 |
| 11 | `切换页签更新 query` | `getProject` 返回 `makeProject()`；点击任务页签 | `router.replace` 被调用，参数含 `query: { tab: 'tasks' }` |
| 12 | `其他错误显示 ElAlert 错误文案` | `getProject` reject `new ApiError({ code: 'INTERNAL_ERROR', message: '服务器内部错误', status: 500 })` | 页面显示「加载失败」+「服务器内部错误」+「重试」按钮 |
| 13 | `状态日志显示在概览页签底部` | `getProject` 返回 `makeProject()`，`listProjectStatusLogs` 返回 `{ items: [makeStatusLog()] }` | 概览页签显示「进行中 → 已完成」、原因「项目完成」、操作人「张三」 |
| 14 | `状态日志为空显示暂无状态变更记录` | `getProject` 返回 `makeProject()`，`listProjectStatusLogs` 返回 `{ items: [] }` | 概览页签显示「暂无状态变更记录」 |

**测试注意**：
- mount 时 `global.plugins` 加 `ElementPlus`（import ElementPlus from 'element-plus'）。
- `attachTo: document.body`。
- `RouterLink` stub：`{ template: '<a><slot /></a>' }`。
- 切换页签：`wrapper.findComponent({ name: 'ElTabs' }).vm.$emit('tab-change', 'tasks')` 或直接点击 tab 元素。
- 不得 stub Teleport，不得 skip/only/todo。

---

## 8 明确不准动的地方

1. **后端所有文件**：`apps/api/**` 下所有文件。
2. **路由文件**：`apps/web/src/router/index.ts`、`apps/web/src/router/modules/rdw.ts`（05B 已加好，本任务不改）。
3. **布局**：`apps/web/src/layout/**`（模板布局，一律不许动）。
4. **列表页**：`apps/web/src/views/projects/ProjectListView.vue` 及其测试文件。
5. **HTTP 客户端**：`apps/web/src/api/client.ts`。
6. **确认弹窗工具**：`apps/web/src/utils/confirm.ts`。
7. **stores**：`apps/web/src/stores/**`。
8. **composables**：`apps/web/src/composables/**`。
9. **`apps/web/src/api/projects.ts` 已有导出**：`getProject`、`listProjects`、`ProjectSummary`、`ProjectDetail`、`ProjectMember` 等已有导出不得修改，只追加新函数和类型。
10. **`TaskDetailView.vue`**：不得修改（任务状态映射在详情页内照抄，不改原文件）。
11. **`SupportDetailView.vue`**：不得修改。
12. **`packages/shared/**`**：不得修改。
13. **已有测试文件**：不得删除、不得修改已有用例名。

---

## 9 DoD（验收标准）

1. `apps/web/src/views/projects/ProjectDetailView.vue` 存在，是完整的只读详情页（非占位）。
2. 页面包含：页头（项目名、编号、状态标签）+ 左正文 el-tabs（概览/任务/成员）+ 右侧「属性」面板（PM、状态、计划周期、难度、优先级、成员数、任务完成、进度）。
3. 数据来自 `getProject(id)`、`listProjectTasks(id)`、`listProjectStatusLogs(id)`，三个请求并行（`Promise.all`）。
4. 详情 404 显示「项目不存在或无权查看」+「返回项目列表」按钮（点击跳 `/projects`）。
5. 其他错误显示 el-alert「加载失败」+ 后端 message +「重试」按钮。
6. 加载中显示 `el-skeleton`。
7. 页签支持 `?tab=tasks|members` 直达，切换时 `router.replace` 更新 query；非法 tab 回退概览。
8. 概览页签包含：信息栏（PM、计划周期、难度、优先级、成员数、任务完成、进度）、描述（空显示「暂无描述」）、交付物 DoD 清单（只读，done 划线变灰，空数组显示「未设置交付物」）、paused 时显示 el-alert「项目已暂停（暂停于 YYYY-MM-DD）」、底部 el-timeline 状态日志（空显示「暂无状态变更记录」）。
9. 任务页签包含：ElTable 列（标题 router-link 跳 `/tasks/:id`、负责人、状态中文映射、计划开始、计划结束、积分列仅 `show_points=true` 时显示）；空列表 el-empty「项目下还没有任务」。
10. 成员页签包含：ElTable 列（姓名、角色 is_pm→「项目经理」/member→「成员」/observer→「观察者」、进行中任务数）；空列表 el-empty「暂无成员」。
11. 右侧属性面板用 `dl.property-list` 列属性，卡片标题「属性」。
12. `apps/web/src/api/projects.ts` 追加 `listProjectTasks`、`listProjectStatusLogs` 函数与 `ProjectTask`、`ProjectStatusLog` 类型；已有导出未修改；数字字段 `Number()` 归一化。
13. `apps/web/src/views/projects/ProjectDetailView.spec.ts` 存在，第 7 节列出的 14 个用例全部通过。
14. 没有修改第 8 节列出的任何不准动的文件。
15. 没有使用 `any` / `@ts-ignore` / `v-html`。
16. 颜色、间距只用 CSS 变量，不写硬编码色值。
17. 所有文案中文。
18. 测试命令 `pnpm --filter @rdw/web test -t "ProjectDetailView"` 全部通过。