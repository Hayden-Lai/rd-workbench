# PRJ-06A 第 1 轮 product 原始回复（2026-12-16 02:18:08 北京时间）

# PRJ-06A 前端甘特图页签（只读）开发规格

## 1 目标与范围

在项目详情页 `ProjectDetailView.vue` 的 `ElTabs` 中新增「甘特」页签，只读展示项目任务甘特图。

**本任务做**：
- 安装 `frappe-gantt` 1.4.0 依赖。
- 新建 `ProjectGantt.vue` 组件：拉取甘特数据、渲染甘特图、视图切换（日/周/月）、点击任务跳转详情、空状态、错误状态。
- 新建 `gantt-mapping.ts` 纯函数：把后端甘特数据映射为 frappe-gantt 任务对象。
- 新建 `frappe-gantt.d.ts` 最小类型声明。
- `ProjectDetailView.vue` 只加「甘特」页签。
- `api/projects.ts` 只追加 `getProjectGantt` 与类型。

**本任务不做**：
- 甘特图拖拽改期（PRJ-06B）。
- 前置关系编辑、插入延期编辑。
- 关键路径、资源平衡。
- 后端接口改动。

**口径（不得改）**：
- frappe-gantt 固定 `1.4.0`。
- 只做 FS 前置展示；`predecessor_lag_days` 在 popup 中显示「前置延期 N 天」，不画 lag。
- 本任务全部只读：`readonly: true` 写死；props `canManage`/`status` 先接收不使用，写进注释。
- 后端字段 snake_case，前端直接用 snake_case 字段名。
- 所有 HTTP 只经 `apps/web/src/api/*.ts`。
- 不用 `any` / `@ts-ignore` / `v-html`。
- popup 中所有来自接口的文本必须先做 HTML 转义（`&` `<` `>` `"` `'`），防止 XSS。

## 2 要改/新建的文件清单

| 文件 | 操作 | 说明 |
|---|---|---|
| `apps/web/package.json` | 修改 | `dependencies` 加 `"frappe-gantt": "1.4.0"`，其他不动 |
| `pnpm-lock.yaml` | 流水线生成 | 不手写 |
| `apps/web/src/views/projects/ProjectGantt.vue` | 新建 | 甘特图组件 |
| `apps/web/src/views/projects/ProjectGantt.spec.ts` | 新建 | 组件测试 |
| `apps/web/src/views/projects/gantt-mapping.ts` | 新建 | 纯函数映射 |
| `apps/web/src/views/projects/gantt-mapping.spec.ts` | 新建 | 纯函数测试 |
| `apps/web/src/types/frappe-gantt.d.ts` | 新建 | frappe-gantt 最小类型声明 |
| `apps/web/src/views/projects/ProjectDetailView.vue` | 修改 | 只在 ElTabs 增加「甘特」页签，其他不动 |
| `apps/web/src/api/projects.ts` | 修改 | 只追加 `getProjectGantt` 与类型 |

**明确不准动**：后端、router、`apps/web/src/api/client.ts`、ProjectListView、`apps/web/src/api/projects.ts` 中已有函数与类型。

## 3 现有代码原文摘录

### 3.1 后端甘特接口响应（PRJ-04B 规格 4.2，原文）

出处：`docs/specs/PRJ-04B.md` 第 4.2 节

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

**字段说明**：
- `tasks[].status` 取值：`draft` / `todo` / `active` / `blocked` / `pending` / `accepted` / `rejected` / `cancelled` / `closed`（后端已过滤 cancelled）。
- `tasks[].progress`：整数 0-100。
- `tasks[].start_date` / `due_date`：`'YYYY-MM-DD'` 字符串。
- `tasks[].predecessor_task_id`：number 或 null。
- `tasks[].predecessor_lag_days`：整数 0-5。

### 3.2 任务状态中文文案（TaskDetailView.vue 原文）

出处：`apps/web/src/views/TaskDetailView.vue` 第 130-138 行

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

### 3.3 「更多」下拉菜单写法（TaskDetailView.vue 原文）

出处：`apps/web/src/views/TaskDetailView.vue` 第 546-552 行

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

### 3.4 右侧属性面板写法（SupportDetailView.vue 原文）

出处：`apps/web/src/views/support/SupportDetailView.vue` 第 330-365 行

```html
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
```

### 3.5 详情页网格布局样式（SupportDetailView.vue 原文）

出处：`apps/web/src/views/support/SupportDetailView.vue` 第 400-430 行

```css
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
```

### 3.6 加载/错误/空状态写法（TeamPlanView.vue 原文）

出处：`apps/web/src/views/TeamPlanView.vue` 第 120-135 行

```html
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

### 3.7 错误消息提取写法（TaskDetailView.vue 原文）

出处：`apps/web/src/views/TaskDetailView.vue` 第 180-182 行

```typescript
function messageOf(cause: unknown, fallback = '操作失败，请稍后重试'): string {
  return cause instanceof ApiError ? cause.message : fallback;
}
```

### 3.8 路由跳转写法（TaskDetailView.vue 原文）

出处：`apps/web/src/views/TaskDetailView.vue` 第 1-2 行

```typescript
import { useRoute, useRouter } from 'vue-router';
```

### 3.9 确认弹窗工具（confirm.ts 原文）

出处：`apps/web/src/utils/confirm.ts`

```typescript
export async function confirmDanger(
  message: string,
  options?: ConfirmOptions,
): Promise<boolean> {
  return confirm(message, options, true);
}

export async function confirmAction(
  message: string,
  options?: ConfirmOptions,
): Promise<boolean> {
  return confirm(message, options, false);
}
```

### 3.10 HTTP 客户端 get 签名（client.ts 原文）

出处：`apps/web/src/api/client.ts`

```typescript
export function get<T>(path: string, options?: RequestOptions): Promise<T> {
  return request<T>('GET', path, options);
}
```

### 3.11 错误码与 HTTP 状态（PRJ-04B 原文）

出处：`docs/specs/PRJ-04B.md` 第 4.2 节

| 错误码 | HTTP 状态 | 中文文案 | 触发条件 |
|---|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 | `id` 不是正整数 |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 | 当前用户无 `project.view` 权限（如销售） |
| `NOT_FOUND` | 404 | 项目不存在 | 项目不存在、已软删、或当前用户不可见 |

### 3.12 项目详情页现有 ElTabs 结构（ProjectDetailView.vue 原文）

> 注：参考资料中未提供 `ProjectDetailView.vue` 的完整原文。写手须以仓库中 `apps/web/src/views/projects/ProjectDetailView.vue` 实际文件为准，找到现有 `ElTabs` / `el-tabs` 结构，在其 `el-tab-pane` 列表末尾追加「甘特」页签。若该文件当前没有 ElTabs，则按 T-10 口径在合适位置新增 ElTabs 容器（但本任务只允许加「甘特」页签，其他页签保持现状）。

### 3.13 frappe-gantt 1.4.0 导入方式（任务大纲口径）

- ESM 导入：`import Gantt from 'frappe-gantt'`
- 样式：`import 'frappe-gantt/dist/frappe-gantt.css'`
- **写手须以 `node_modules/frappe-gantt/package.json` 的 `exports`/`main` 与 `dist` 目录实际文件为准，若路径不同按实际调整。**

### 3.14 frappe-gantt 1.4.0 构造参数与任务对象字段（任务大纲口径）

构造参数：
- `view_mode`：`'Day' | 'Week' | 'Month'`
- `readonly`：boolean
- `on_click`：`(task: GanttTask) => void`
- `on_date_change`：`(task: GanttTask, start: string, end: string) => void`（本任务不实现拖拽，可不传）
- `custom_popup_html` / `popup`：popup 内容定制
- `language`：`'zh'`（若 1.4.0 支持，否则不传）

任务对象字段：
- `id`：string
- `name`：string
- `start`：string（YYYY-MM-DD）
- `end`：string（YYYY-MM-DD）
- `progress`：number（0-100）
- `dependencies`：逗号分隔字符串（如 `'100'` 或 `'100,101'`）
- `custom_class`：string

## 4 接口与数据定义

### 4.1 GET /projects/:id/gantt

- **路径**：`/api/projects/:id/gantt`
- **方法**：GET
- **权限**：`project.view`（控制器级），service 内 `getAccess` 要求 `visible` 即可
- **路径参数**：`id`，正整数

**响应 200**（见 3.1 原文）。

**错误**：

| 错误码 | HTTP 状态 | 中文文案 | 前端处理 |
|---|---|---|---|
| `VALIDATION_FAILED` | 400 | 请求参数校验失败 | ElAlert 显示后端 message |
| `PERM_FORBIDDEN` | 403 | 没有执行该操作的权限 | ElAlert 显示后端 message |
| `NOT_FOUND` | 404 | 项目不存在 | ElAlert 显示后端 message |

### 4.2 前端 API 函数签名（新增）

文件：`apps/web/src/api/projects.ts`

```typescript
export interface ProjectGanttTask {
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

export interface ProjectGanttResponse {
  project: {
    id: number;
    code: string;
    name: string;
    status: string;
  };
  can_manage: boolean;
  tasks: ProjectGanttTask[];
}

export function getProjectGantt(projectId: string | number): Promise<ProjectGanttResponse>;
```

实现（写手按现有 `api/projects.ts` 风格写，只追加）：

```typescript
export function getProjectGantt(projectId: string | number): Promise<ProjectGanttResponse> {
  return get<ProjectGanttResponse>(`/projects/${encodeURIComponent(String(projectId))}/gantt`);
}
```

### 4.3 gantt-mapping.ts 纯函数签名（新增）

文件：`apps/web/src/views/projects/gantt-mapping.ts`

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

export interface UnscheduledTask {
  id: number;
  task_no: string;
  title: string;
}

export interface GanttMappingResult {
  tasks: GanttTask[];
  unscheduled: UnscheduledTask[];
}

export function toGanttTasks(
  rows: ProjectGanttTask[],
  today: string,
): GanttMappingResult;

export function escapeHtml(s: string): string;
```

**escapeHtml 实现（写死，不得改）**：

```typescript
export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
```

**映射规则（写死）**：

1. `start = row.start_date`，`end = row.due_date`。
2. `start_date` 或 `due_date` 任一为空字符串 / null / undefined → 该任务进 `unscheduled`，不进 `tasks`。
3. `dependencies`：`row.predecessor_task_id` 为 null → `''`；否则检查该 id 是否在当前可排期任务（即 `tasks` 中已通过日期检查的任务）的 id 集合中，在则写 `String(predecessor_task_id)`，不在则写 `''`。
4. `progress`：`row.status === 'accepted' || row.status === 'closed'` → `100`；否则 `Number(row.progress) || 0`。
5. `custom_class` 判定顺序：
   - `row.status === 'accepted' || row.status === 'closed'` → `'gantt-done'`
   - `row.status === 'blocked'` → `'gantt-blocked'`
   - `row.status !== 'accepted' && row.status !== 'closed' && row.due_date < today` → `'gantt-overdue'`
   - 其他 → `'gantt-normal'`
6. `name = `${row.title}（${row.owner_name}）``。
7. `id = String(row.id)`。

**算例 1（正常映射）**：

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
    predecessor_task_id: 999, // 不在可排期列表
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
    start_date: '', // 缺日期
    due_date: '2025-01-15',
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
      progress: 100, // accepted → 100
      dependencies: '',
      custom_class: 'gantt-done',
    },
    {
      id: '101',
      name: '任务B（李四）',
      start: '2025-01-06',
      end: '2025-01-10',
      progress: 30,
      dependencies: '', // 前置 999 不在可排期列表
      custom_class: 'gantt-normal', // end == today 不算逾期
    },
    {
      id: '103',
      name: '任务D（赵六）',
      start: '2025-01-01',
      end: '2025-01-03',
      progress: 20,
      dependencies: '',
      custom_class: 'gantt-blocked', // blocked 优先于 overdue
    },
  ],
  unscheduled: [
    { id: 102, task_no: 'T-003', title: '任务C' },
  ],
}
```

**算例 3（逾期判定边界）**：

输入：`due_date = '2025-01-10'`，`today = '2025-01-10'`，`status = 'active'` → `custom_class = 'gantt-normal'`（end == today 不算逾期）。

输入：`due_date = '2025-01-09'`，`today = '2025-01-10'`，`status = 'active'` → `custom_class = 'gantt-overdue'`。

### 4.4 frappe-gantt 类型声明（新增）

文件：`apps/web/src/types/frappe-gantt.d.ts`

```typescript
declare module 'frappe-gantt' {
  export interface FrappeGanttTask {
    id: string;
    name: string;
    start: string;
    end: string;
    progress: number;
    dependencies?: string;
    custom_class?: string;
  }

  export interface FrappeGanttOptions {
    view_mode?: 'Day' | 'Week' | 'Month';
    readonly?: boolean;
    language?: string;
    on_click?: (task: FrappeGanttTask) => void;
    on_date_change?: (task: FrappeGanttTask, start: string, end: string) => void;
    custom_popup_html?: (task: FrappeGanttTask) => string;
    popup?: (task: FrappeGanttTask) => string;
  }

  export default class Gantt {
    constructor(
      element: HTMLElement | string,
      tasks: FrappeGanttTask[],
      options?: FrappeGanttOptions,
    );
    change_view_mode(mode: 'Day' | 'Week' | 'Month'): void;
  }
}
```

## 5 页面结构与交互

### 5.1 ProjectGantt.vue 组件结构

```
<section class="project-gantt">
  <!-- 加载中 -->
  <el-skeleton v-if="loading" :rows="6" animated />

  <!-- 加载失败 -->
  <el-alert
    v-else-if="error"
    type="error"
    :title="error"
    show-icon
    :closable="false"
  >
    <template #default>
      <el-button size="small" type="primary" @click="load">重试</el-button>
    </template>
  </el-alert>

  <!-- 空数据（无可排期任务） -->
  <el-empty
    v-else-if="ganttTasks.length === 0"
    description="暂无可排期的任务"
  />

  <!-- 有数据 -->
  <template v-else>
    <!-- 顶部工具栏：视图切换 -->
    <div class="project-gantt-toolbar">
      <el-radio-group v-model="viewMode" size="small" @change="handleViewModeChange">
        <el-radio-button value="Day">日</el-radio-button>
        <el-radio-button value="Week">周</el-radio-button>
        <el-radio-button value="Month">月</el-radio-button>
      </el-radio-group>
    </div>

    <!-- 甘特图容器 -->
    <div ref="ganttEl" class="project-gantt-chart"></div>

    <!-- 未排期任务列表 -->
    <div v-if="unscheduled.length > 0" class="project-gantt-unscheduled">
      <p class="project-gantt-unscheduled-title">
        未排期任务 {{ unscheduled.length }} 个
      </p>
      <ul>
        <li v-for="item in unscheduled" :key="item.id">
          {{ item.task_no }} {{ item.title }}
        </li>
      </ul>
    </div>
  </template>
</section>
```

### 5.2 组件逻辑

```typescript
// props
const props = defineProps<{
  projectId: string | number;
  canManage: boolean; // 本任务只读，先接收不使用（PRJ-06B 拖拽用）
  status: string; // 本任务只读，先接收不使用（PRJ-06B 拖拽用）
}>();

// state
const loading = ref(true);
const error = ref('');
const ganttTasks = ref<GanttTask[]>([]);
const unscheduled = ref<UnscheduledTask[]>([]);
const viewMode = ref<'Day' | 'Week' | 'Month'>('Day');
const ganttEl = ref<HTMLElement | null>(null);
let ganttInstance: Gantt | null = null;
// 保存后端原始任务列表，用于 popup 中查 predecessor_lag_days
const rawTasks = ref<ProjectGanttTask[]>([]);

// today 由参数注入便于测试：按本地日期拼 YYYY-MM-DD
function todayString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    const response = await getProjectGantt(props.projectId);
    rawTasks.value = response.tasks;
    const result = toGanttTasks(response.tasks, todayString());
    ganttTasks.value = result.tasks;
    unscheduled.value = result.unscheduled;
    await nextTick();
    renderGantt();
  } catch (cause) {
    error.value = messageOf(cause, '加载甘特图失败，请稍后重试');
  } finally {
    loading.value = false;
  }
}

function renderGantt(): void {
  destroyGantt();
  if (ganttTasks.value.length === 0 || !ganttEl.value) return;
  ganttInstance = new Gantt(ganttEl.value, ganttTasks.value, {
    view_mode: viewMode.value,
    readonly: true,
    language: 'zh',
    on_click: (task) => {
      void router.push(`/tasks/${task.id}`);
    },
    custom_popup_html: (task) => {
      // 显示前置延期信息；所有来自接口的文本先转义
      const row = rawTasks.value.find((r) => String(r.id) === task.id);
      const lag = row?.predecessor_lag_days ?? 0;
      const lagText = lag > 0 ? `<p>前置延期 ${lag} 天</p>` : '';
      return `<div>${escapeHtml(task.name)}</div>${lagText}`;
    },
  });
}

function destroyGantt(): void {
  if (ganttInstance) {
    ganttInstance = null;
  }
  if (ganttEl.value) {
    ganttEl.value.innerHTML = '';
  }
}

function handleViewModeChange(mode: 'Day' | 'Week' | 'Month'): void {
  viewMode.value = mode;
  ganttInstance?.change_view_mode(mode);
}

onMounted(() => {
  void load();
});

onBeforeUnmount(() => {
  destroyGantt();
});
```

**注意**：
- `custom_popup_html` 返回 HTML 字符串是 frappe-gantt 1.4.0 的 API 行为，不是 `v-html`，允许使用。若 1.4.0 实际 API 为 `popup` 回调返回字符串，写手按实际调整。
- **popup 中所有来自接口的文本（`task.name`、`row.title`、`row.owner_name` 等）必须先经 `escapeHtml` 转义**，防止 XSS。
- `language: 'zh'`：若 1.4.0 不支持该参数，写手按实际去掉，不传。
- `todayString()` 必须按本地日期拼 YYYY-MM-DD，不得用 `toISOString().slice(0, 10)`（UTC 日期，北京时间 0-8 点会差一天）。

### 5.3 输入输出示例

| 用户操作 | 界面结果 |
|---|---|
| 打开项目详情页，点击「甘特」页签 | 显示加载骨架屏 → 甘特图渲染，任务条按状态着色 |
| 点击「日」/「周」/「月」单选按钮 | 甘特图切换视图模式 |
| 点击甘特图中某个任务条 | 跳转到 `/tasks/:id` 任务详情页 |
| 项目无任何可排期任务 | 显示 `el-empty`「暂无可排期的任务」，不创建 Gantt 实例 |
| 接口返回 403/404/500 | 显示 `el-alert` 错误提示 + 重试按钮 |
| 存在缺日期任务 | 甘特图下方显示「未排期任务 N 个」及任务编号+标题列表 |
| 任务有前置延期 | 鼠标悬停任务条 popup 显示「前置延期 N 天」 |
| 任务标题含 `<script>` | popup 中显示转义后的文本，不执行脚本 |

### 5.4 样式（scoped :deep）

```css
.project-gantt {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.project-gantt-toolbar {
  display: flex;
  align-items: center;
  justify-content: flex-end;
}

.project-gantt-chart {
  min-height: 200px;
}

.project-gantt-unscheduled {
  padding: var(--space-3);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  background: var(--surface);
}

.project-gantt-unscheduled-title {
  margin: 0 0 var(--space-2);
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--fg);
}

.project-gantt-unscheduled ul {
  margin: 0;
  padding-left: 18px;
  font-size: var(--text-xs);
  color: var(--muted);
}

/* 甘特条颜色 */
.project-gantt-chart :deep(.gantt-normal .bar) {
  fill: var(--accent);
}

.project-gantt-chart :deep(.gantt-done .bar) {
  fill: var(--state-success);
}

.project-gantt-chart :deep(.gantt-blocked .bar) {
  fill: var(--muted);
}

.project-gantt-chart :deep(.gantt-overdue .bar) {
  fill: var(--state-danger);
}
```

**注意**：frappe-gantt 1.4.0 的 DOM 结构以实际渲染为准，写手须在浏览器中确认 `.bar` 选择器是否正确，若不同按实际调整。

### 5.5 ProjectDetailView.vue 修改

在现有 `ElTabs` 的 `el-tab-pane` 列表末尾追加：

```html
<el-tab-pane label="甘特" name="gantt">
  <ProjectGantt
    :project-id="projectId"
    :can-manage="detail?.can_manage ?? false"
    :status="detail?.status ?? ''"
  />
</el-tab-pane>
```

- tab 值 `gantt`。
- 支持 `?tab=gantt` 直达：写手须查看现有 `ProjectDetailView.vue` 中 ElTabs 的 `v-model` / `activeTab` 初始化逻辑，若已有从 `route.query.tab` 初始化的逻辑则复用；若没有，则新增读取 `route.query.tab` 的初始化（只加这一处，其他不动）。
- 需要 import `ProjectGantt` 组件。

## 6 边界情况和权限矩阵

### 6.1 权限矩阵

| 角色 | 权限配置 | 访问项目详情 | 甘特页签 | 甘特数据请求 | 拖拽（本任务） |
|---|---|---|---|---|---|
| 销售 | 无 project.view | 403，菜单不显示项目 | 不可达 | 不发请求 | 不适用 |
| 工程师 eA（PM） | project.view | 可见 | 可见 | 200，can_manage=true | 只读（PRJ-06B 才做拖拽） |
| 工程师 eB（member） | project.view | 可见 | 可见 | 200，can_manage=false | 只读 |
| 工程师 eB（observer） | project.view | 可见 | 可见 | 200，can_manage=false | 只读 |
| 工程师 eD（非成员） | project.view | 404 | 不可达 | 404 | 不适用 |
| 组长 | project.view | 可见 | 可见 | 200，can_manage=false | 只读 |
| 经理 | project.view + project.edit | 可见 | 可见 | 200，can_manage=true | 只读 |
| BOSS | `*` | 可见 | 可见 | 200，can_manage=true | 只读 |
| 本项目 PM | project.view | 可见 | 可见 | 200，can_manage=true | 只读 |

**说明**：
- 本任务全部只读，`readonly: true` 写死，不因 `canManage` 改变。
- `canManage` / `status` props 先接收不使用，写进注释说明留给 PRJ-06B。

### 6.2 边界情况

| 场景 | 处理 |
|---|---|
| 项目无任务 | `tasks` 空数组 → `ganttTasks.length === 0` → 显示 `el-empty`「暂无可排期的任务」，不创建 Gantt |
| 所有任务都缺日期 | 同上，`unscheduled` 列出全部任务 |
| 部分任务缺日期 | 可排期的进甘特，缺日期的进 `unscheduled` 列表 |
| 前置任务不在可排期列表 | `dependencies` 写空字符串，避免 frappe-gantt 报错 |
| 前置任务在可排期列表 | `dependencies` 写前置任务 id 字符串 |
| 任务已验收（accepted/closed） | `progress = 100`，`custom_class = 'gantt-done'` |
| 任务阻塞（blocked） | `custom_class = 'gantt-blocked'`（优先于 overdue 判定） |
| 任务逾期（due_date < today 且未验收） | `custom_class = 'gantt-overdue'` |
| `due_date == today` | 不算逾期，`custom_class = 'gantt-normal'` |
| 接口 403/404/500 | `el-alert` 显示后端 message + 重试按钮 |
| 组件卸载 | `onBeforeUnmount` 清理容器 DOM，避免内存泄漏 |
| 快速切换视图 | `change_view_mode` 直接调用，无额外请求 |
| 点击任务条 | `router.push('/tasks/' + task.id)` |
| 任务标题含 HTML 特殊字符 | popup 中经 `escapeHtml` 转义，不执行脚本 |

## 7 必须新增的测试用例清单

### 7.1 gantt-mapping.spec.ts

文件：`apps/web/src/views/projects/gantt-mapping.spec.ts`

```typescript
import { describe, expect, it } from 'vitest';
import { toGanttTasks, escapeHtml, type GanttTask, type UnscheduledTask } from './gantt-mapping';
import type { ProjectGanttTask } from '../../api/projects';

describe('toGanttTasks', () => {
  it('正常映射：日期完整、前置在列表、进度取字段值', () => {
    // 前置数据：两个任务，B 前置 A
    // 断言：tasks 长度 2，B.dependencies === '100'，progress 取字段值
  });

  it('缺日期任务进 unscheduled', () => {
    // 前置数据：一个任务 start_date 为空字符串
    // 断言：tasks 长度 0，unscheduled 长度 1
  });

  it('前置任务不在可排期列表时不写依赖', () => {
    // 前置数据：B 前置 999（不存在）
    // 断言：B.dependencies === ''
  });

  it('已验收任务 progress=100、class=gantt-done', () => {
    // 前置数据：status='accepted'，progress=80
    // 断言：progress === 100，custom_class === 'gantt-done'
  });

  it('阻塞任务 class=gantt-blocked', () => {
    // 前置数据：status='blocked'
    // 断言：custom_class === 'gantt-blocked'
  });

  it('逾期任务 class=gantt-overdue', () => {
    // 前置数据：status='active'，due_date < today
    // 断言：custom_class === 'gantt-overdue'
  });

  it('end == today 不算逾期', () => {
    // 前置数据：status='active'，due_date === today
    // 断言：custom_class === 'gantt-normal'
  });

  it('name 格式为「标题（负责人）」', () => {
    // 前置数据：title='任务A'，owner_name='张三'
    // 断言：name === '任务A（张三）'
  });
});

describe('escapeHtml', () => {
  it('转义 & < > " \'', () => {
    // 输入：`<script>alert("x&y")</script>`
    // 断言：输出 `&lt;script&gt;alert(&quot;x&amp;y&quot;)&lt;/script&gt;`
  });

  it('标题含 <script> 时 popup 输出被转义', () => {
    // 前置数据：title='<script>alert(1)</script>'，owner_name='张三'
    // 调用 toGanttTasks 后，对 name 调用 escapeHtml
    // 断言：输出不含原始 <script>，含 &lt;script&gt;
  });
});
```

### 7.2 ProjectGantt.spec.ts

文件：`apps/web/src/views/projects/ProjectGantt.spec.ts`

```typescript
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { mount } from '@vue/test-utils';
import ElementPlus from 'element-plus';
import ProjectGantt from './ProjectGantt.vue';
import { getProjectGantt } from '../../api/projects';

vi.mock('frappe-gantt', () => {
  return {
    default: vi.fn().mockImplementation(function (this: unknown) {
      return {
        change_view_mode: vi.fn(),
      };
    }),
  };
});

vi.mock('../../api/projects', () => ({
  getProjectGantt: vi.fn(),
}));

describe('ProjectGantt', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('加载成功后创建 Gantt，传入 tasks 数量正确、readonly=true', async () => {
    // mock getProjectGantt 返回 2 个任务
    // mount 组件，global.plugins: [ElementPlus]
    // 断言：Gantt 构造函数被调用 1 次
    // 断言：构造参数 tasks 长度 2
    // 断言：构造参数 options.readonly === true
  });

  it('空数据显示 ElEmpty 且不创建 Gantt', async () => {
    // mock getProjectGantt 返回 tasks: []
    // mount 组件
    // 断言：Gantt 构造函数未被调用
    // 断言：el-empty 存在，description 为「暂无可排期的任务」
  });

  it('切换视图调用 change_view_mode', async () => {
    // mock getProjectGantt 返回 1 个任务
    // mount 组件
    // 点击「周」radio button
    // 断言：change_view_mode 被调用，参数 'Week'
  });

  it('加载失败显示 ElAlert 错误信息', async () => {
    // mock getProjectGantt reject ApiError
    // mount 组件
    // 断言：el-alert 存在，包含后端 message
  });

  it('点击任务条跳转 /tasks/:id', async () => {
    // mock getProjectGantt 返回 1 个任务
    // mount 组件，mock router
    // 从 Gantt 构造参数中取 on_click 回调，调用它
    // 断言：router.push 被调用，参数 '/tasks/100'
  });
});
```

**测试注意事项**：
- `vi.mock('frappe-gantt')` 必须在文件顶部，mock 构造函数返回 `{ change_view_mode: vi.fn() }`。
- `getProjectGantt` 用 `vi.mock('../../api/projects')` 替换。
- mount 时 `global.plugins: [ElementPlus]`。
- 不得 stub Teleport，不得 skip/only/todo。
- 已有用例名不得删除。

## 8 明确不准动的地方

1. **后端**：`apps/api/` 下所有文件。
2. **router**：`apps/web/src/router/modules/rdw.ts` 及所有路由文件。
3. **client.ts**：`apps/web/src/api/client.ts`。
4. **ProjectListView**：`apps/web/src/views/projects/ProjectListView.vue`。
5. **`apps/web/src/api/projects.ts` 中已有函数与类型**：只追加，不修改。
6. **`ProjectDetailView.vue` 中除 ElTabs 加「甘特」页签外的所有内容**：其他页签、逻辑、样式都不动。
7. **`apps/web/package.json` 中除 `frappe-gantt` 外的所有依赖**：不增不删不改版本。
8. **已有测试文件**：不得删除、不得修改已有用例。

## 9 DoD（验收标准）

1. `apps/web/package.json` 的 `dependencies` 中包含 `"frappe-gantt": "1.4.0"`，且没有其他依赖变动。
2. `apps/web/src/views/projects/gantt-mapping.ts` 存在，导出 `toGanttTasks(rows, today): GanttMappingResult` 和 `escapeHtml(s: string): string`，映射规则符合第 4.3 节。
3. `apps/web/src/views/projects/gantt-mapping.spec.ts` 存在，第 7.1 节列出的 10 个用例全部通过。
4. `apps/web/src/views/projects/ProjectGantt.vue` 存在：
   - `onMounted` 调用 `getProjectGantt` 拉数据。
   - 数据加载后 `new Gantt(el, tasks, { view_mode: 'Day', readonly: true, language: 'zh', on_click, custom_popup_html })`。
   - 顶部 `ElRadioGroup` 视图切换日/周/月，调用 `gantt.change_view_mode('Day'|'Week'|'Month')`。
   - 点击任务条 `router.push('/tasks/' + task.id)`。
   - `onBeforeUnmount` 清理容器。
   - 空数据（无可排期任务）显示 `ElEmpty`「暂无可排期的任务」，不创建 Gantt。
   - 加载失败显示 `ElAlert` 后端 message。
   - `readonly: true` 写死；props `canManage`/`status` 接收但未使用，有注释说明留给 PRJ-06B。
   - 未排期任务列表显示「未排期任务 N 个」及任务编号+标题。
   - popup 中显示「前置延期 N 天」（lag > 0 时）。
   - **popup 中所有来自接口的文本经 `escapeHtml` 转义**。
   - `todayString()` 按本地日期拼 YYYY-MM-DD，不用 `toISOString().slice(0, 10)`。
5. `apps/web/src/views/projects/ProjectGantt.spec.ts` 存在，第 7.2 节列出的 5 个用例全部通过，`vi.mock('frappe-gantt')` 正确 mock 构造函数。
6. `apps/web/src/types/frappe-gantt.d.ts` 存在（如需要），包含 `Gantt` 类、`FrappeGanttTask`、`FrappeGanttOptions` 最小声明，无 `any`。
7. `apps/web/src/views/projects/ProjectDetailView.vue` 中 ElTabs 增加「甘特」页签（tab 值 `gantt`），支持 `?tab=gantt` 直达，挂载 `<ProjectGantt :project-id :can-manage :status>`，其他内容不变。
8. `apps/web/src/api/projects.ts` 中追加 `getProjectGantt` 函数与 `ProjectGanttTask`、`ProjectGanttResponse` 类型，已有内容不变。
9. 四个 `custom_class`（`gantt-normal`/`gantt-done`/`gantt-blocked`/`gantt-overdue`）在 scoped `:deep` 样式中设置条颜色，使用 CSS 变量（`--accent`/`--state-success`/`--muted`/`--state-danger`），无硬编码色值。
10. 没有修改第 8 节列出的任何不准动的文件。
11. 没有使用 `any` / `@ts-ignore` / `v-html`（`custom_popup_html` 返回字符串是 frappe-gantt API 行为，不算 `v-html`）。
12. `pnpm --filter @rdw/web test` 全部通过，`pnpm --filter @rdw/web typecheck` 通过。