# EP-01 第 0 轮 product 原始回复（2026-12-15 17:18:10 北京时间）

# EP-01 工作台首页迁移到 Element Plus 详细规格

## 1 目标与范围

把 `apps/web/src/views/DashboardView.vue` 及 `apps/web/src/components/dashboard/*` 从手写 Base 组件迁移到 Element Plus，按已确认设计稿 P-02 的布局与观感重做内容区。**不改 AppShell、路由、stores、api 目录文件、其他 views。**

设计稿四块画板对应角色：
- 画板①：经理（许国栋）视角
- 画板②：销售（何晓琳）视角（补内容）
- 画板③：工程师（郑雅琴）视角首屏
- 画板④：「新建任务」对话框——**本任务不做**，主按钮「新建任务」仍跳转现有 `/tasks/new` 路由

后端接口、请求参数、返回字段一律不变；HTTP 只走 `apps/web/src/api/*.ts`。

## 2 要改/新建的文件清单

| 文件 | 改动 |
|---|---|
| `apps/web/src/views/DashboardView.vue` | 重写：去掉 Base 组件引用，改用 Element Plus；按角色渲染不同内容区；销售角色补两个列表与两个快捷按钮 |
| `apps/web/src/components/dashboard/RoleMetrics.vue` | 重写：指标卡改为可点击的 Element Plus 卡片样式，大数字 + 小标题 + 图标 |
| `apps/web/src/components/dashboard/TodoCard.vue` | 重写：紧凑列表，行内小圆点状态 + 标题 + 右侧日期/标签，整行可点跳详情；加载用 el-skeleton，空用 el-empty，错误用 el-alert + 重试 |
| `apps/web/src/components/dashboard/TaskListCard.vue` | 重写：本月任务列表用 el-table 紧凑样式 |
| `apps/web/src/components/dashboard/RealtimeScoreCard.vue` | 重写：保留实时积分四层展示，改用 Element Plus 卡片样式 |
| `apps/web/src/components/dashboard/SalesHomeCard.vue` | **新建**：销售首页「我提交的支持单」最近 5 条 + 「内容需求」最近 5 条 + 两个快捷按钮 |
| `apps/web/src/views/DashboardView.spec.ts` | 更新：适配新组件与销售首页测试 |
| `apps/web/src/components/dashboard/dashboard-api.spec.ts` | 如需更新（本任务不改 api，预计不动） |

**明确不准动**：`apps/web/src/api/*.ts`、`apps/web/src/stores/*`、`apps/web/src/router/*`、AppShell 相关组件、`components/base/*`、`components/form/*`、其他 views。

## 3 现有代码原文摘录

### 3.1 api/dashboard.ts（出处：apps/web/src/api/dashboard.ts）

```ts
export interface DashboardMetric {
  key: string;
  label: string;
  value: number | string;
  unit?: string;
  trend?: 'up' | 'down' | 'flat';
}

export interface TaskSummary {
  id: number;
  taskNo: string;
  title: string;
  status: string;
  priority: string;
  dueDate: string;
  ownerName: string;
}

export interface DashboardData {
  metrics: DashboardMetric[];
  tasks: TaskSummary[];
}

export async function getDashboard(month?: string): Promise<DashboardData> {
  const targetMonth = month ?? currentMonth();
  const [metrics, tasks] = await Promise.all([
    get<MetricsResponse>('/dashboard/metrics', { query: { month: targetMonth } }),
    get<TasksResponse>('/dashboard/tasks', {
      query: { month: targetMonth, page: 1, pageSize: 8 },
    }),
  ]);

  return {
    metrics: Object.entries(metrics.cards).map(([key, value]) => ({
      key,
      label: METRIC_LABELS[key] ?? key,
      value,
      ...(UNITS[key] ? { unit: UNITS[key] } : {}),
    })),
    tasks: tasks.items.map((item) => ({
      id: item.id,
      taskNo: item.task_no,
      title: item.title,
      status: item.status,
      priority: item.priority,
      dueDate: item.due_date,
      ownerName: item.owner_name,
    })),
  };
}
```

### 3.2 api/support.ts（出处：apps/web/src/api/support.ts）

```ts
export interface SupportTicket {
  id: string;
  ticketNo: string;
  title: string;
  customer: string;
  model: string | null;
  fwVersion: string | null;
  issue: string;
  repro: string | null;
  expectedAt: string | null;
  contact: string | null;
  priority: SupportTicketPriority;
  tier: SupportTicketTier;
  status: SupportTicketStatus;
  tierStatus?: string | null;
  submitterId?: number;
  assigneeId?: number | null;
  rootCause?: string | null;
  action?: string | null;
  verification?: string | null;
  isInternal?: boolean;
  isDuplicate?: boolean;
  confirmedAt?: string | null;
  submitterName: string;
  createdAt: string;
  updatedAt: string;
}

export interface SupportTicketListParams {
  page?: number;
  pageSize?: number;
  status?: string;
  priority?: string;
  tier?: string;
  keyword?: string;
  scope?: 'mine' | 'all';
}

export interface SupportTicketListResponse {
  items: SupportTicket[];
  page: number;
  pageSize: number;
  total: number;
}

export async function listSupportTickets(
  params: SupportTicketListParams = {},
): Promise<SupportTicketListResponse> {
  const response = await get<{
    items: SupportTicketApiRow[];
    page: number;
    pageSize: number;
    total: number;
  }>('/support/tickets', {
    query: {
      page: params.page ?? 1,
      pageSize: params.pageSize ?? 20,
      ...(params.status ? { status: params.status } : {}),
      ...(params.priority ? { priority: params.priority } : {}),
      ...(params.tier ? { tier: params.tier } : {}),
      ...(params.keyword ? { keyword: params.keyword } : {}),
      scope: params.scope ?? 'mine',
    },
  });
  return {
    items: (response.items ?? []).map(toTicket),
    page: response.page,
    pageSize: response.pageSize,
    total: response.total,
  };
}
```

### 3.3 api/content.ts（出处：apps/web/src/api/content.ts）

```ts
export interface ContentDemand {
  id: number;
  demandNo: string;
  title: string;
  audience: string | null;
  expectedAt: string | null;
  kind: ContentDemandKind;
  refs: string[];
  format: string | null;
  submitterId: number;
  status: ContentDemandStatus;
  reviewerId: number | null;
  claimerId: number | null;
  taskId: number | null;
  reviewResult: string | null;
  reviewReason: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ContentDemandListParams {
  page?: number;
  pageSize?: number;
  status?: string;
  keyword?: string;
}

export interface ContentDemandListResponse {
  items: ContentDemand[];
  page: number;
  pageSize: number;
  total: number;
}

export async function listContentDemands(
  params: ContentDemandListParams = {},
): Promise<ContentDemandListResponse> {
  const response = await get<ContentDemandListResponse>('/content', {
    query: {
      page: params.page ?? 1,
      pageSize: params.pageSize ?? 20,
      ...(params.status ? { status: params.status } : {}),
    },
  });
  const keyword = params.keyword?.trim().toLowerCase();
  const items = keyword
    ? (response.items ?? []).filter(
        (item) =>
          item.demandNo.toLowerCase().includes(keyword) ||
          item.title.toLowerCase().includes(keyword),
      )
    : (response.items ?? []);
  return {
    items,
    page: response.page,
    pageSize: response.pageSize,
    total: response.total,
  };
}
```

### 3.4 api/points.ts 相关类型（出处：apps/web/src/api/points.ts，从现有 RealtimeScoreCard 引用推断）

```ts
export interface RealtimeScore {
  settled: number;
  confirmed: number;
  pending: number;
  estimatedMax: number;
  estimatedTotal?: number;
}

export interface MyPoints {
  a: number;
  b: number;
  c: number;
  d: number;
  total: number;
  aRate: number;
  aShare: number;
  feedback: string;
  planCaps?: { a: number; b: number; c: number; d: number };
  realtime: RealtimeScore;
}

export async function getMyPoints(month?: string): Promise<MyPoints>
```

### 3.5 现有 DashboardView 状态→操作规则（出处：apps/web/src/views/DashboardView.vue）

```ts
const role = computed(() => {
  if (sessionStore.roles.includes('sales_ops')) return 'sales_ops';
  if (sessionStore.roles.includes('boss')) return 'boss';
  if (sessionStore.roles.includes('manager')) return 'manager';
  if (sessionStore.roles.includes('group_leader')) return 'group_leader';
  return 'engineer';
});
const canViewPoints = computed(() => hasPermission('points.view'));
const showRealtime = computed(() => role.value !== 'sales_ops');
const canReviewAcceptance = computed(
  () => role.value !== 'sales_ops' && hasPermission('acceptance.review'),
);
```

### 3.6 现有 TodoCard 验收队列调用（出处：apps/web/src/components/dashboard/TodoCard.vue）

```ts
import {
  getQueue,
  type AcceptanceQueueItem,
} from '../acceptance/acceptanceApi';

async function loadQueue(): Promise<void> {
  queueLoading.value = true;
  queueError.value = false;
  try {
    const result = await getQueue({ status: 'pending', pageSize: 10 });
    queueItems.value = result.items;
    queueTotal.value = Number.isFinite(result.total) ? result.total : result.items.length;
  } catch {
    queueError.value = true;
    queueItems.value = [];
    queueTotal.value = 0;
  } finally {
    queueLoading.value = false;
  }
}

onMounted(() => {
  if (props.acceptanceReview) {
    void loadQueue();
  }
});
```

### 3.7 现有时间格式化（出处：apps/web/src/components/dashboard/TodoCard.vue）

```ts
function formatSubmittedAt(value: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value.slice(0, 16).replace('T', ' ');
  // 后端返回 UTC 时间，统一按北京时间显示
  const parts = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
  const hour = get('hour') === '24' ? '00' : get('hour');
  return `${get('year')}-${get('month')}-${get('day')} ${hour}:${get('minute')}`;
}
```

**本任务继续使用这个函数**，不新造时间格式化工具。

### 3.8 现有 confirm 工具（出处：apps/web/src/utils/confirm.ts，本任务首页无危险操作，预计不调用）

```ts
export async function confirmDanger(message: string, options?: { title?: string; confirmText?: string; cancelText?: string }): Promise<boolean>
export async function confirmAction(message: string, options?: { title?: string; confirmText?: string; cancelText?: string }): Promise<boolean>
```

## 4 页面与交互定义

### 4.1 整体布局（所有角色）

```
┌────────────────────────────────────────────────────┐
│ PageHeader：标题「工作台」+ 说明 + 右侧主按钮「新建任务」│
├────────────────────────────────────────────────────┤
│ 指标卡一排（RoleMetrics，4 张，可点击）              │
├────────────────────────────────────────────────────┤
│ 左列（2fr）          │ 右列（1fr）                  │
│ ┌─────────────────┐ │ ┌─────────────────────────┐ │
│ │ 我待处理 TodoCard │ │ │ 团队进度（经理/BOSS）    │ │
│ └─────────────────┘ │ │ 或 实时积分（工程师/组长） │ │
│ ┌─────────────────┐ │ ├─────────────────────────┤ │
│ │ 本月任务 TaskList │ │ │ 快捷操作                │ │
│ └─────────────────┘ │ └─────────────────────────┘ │
└────────────────────────────────────────────────────┘
```

销售角色：指标卡一排 + 左列「我提交的支持单」+ 右列「内容需求」+ 快捷操作，**无**实时积分、无团队进度、无验收相关。

### 4.2 指标卡（RoleMetrics.vue）

**布局**：一排 4 张卡片，grid `repeat(4, minmax(0, 1fr))`，gap 12px。每张卡片：白底、1px 边框 `var(--border)`、圆角 `var(--r-lg)`、无阴影、padding 12px 14px。卡片内：右上角图标（16px，颜色 `var(--muted)`），下方大数字（28px，font-weight 600，tabular-nums）+ 小标题（13px，`var(--muted)`）。

**可点击**：整张卡片是 `<button>` 或 `<el-card>` 包 `<a>`，点击跳转对应列表页。跳转规则：
- `pendingAcceptance` → `/acceptance`
- `monthTasks` / `completed` → `/my-work`
- `points` / `teamPoints` / `companyPoints` → `/points`
- `supportTickets` / `pendingConfirm` → `/support`
- `contentDemands` / `pendingProcess` → `/content`
- 其他 key → 不跳转（普通卡片）

**四态**：
- 加载中：`loading` prop 为 true 时，数字位置显示 `el-skeleton` 单行（高 32px）
- 错误：指标卡不单独显示错误；整页错误由 DashboardView 统一处理
- 空：value 为 0 或空字符串时正常显示「0」或「—」
- 有数据：正常显示

**销售过滤**：`role === 'sales_ops'` 时过滤掉 key 含 `score`/`points` 或 label 含「分」的指标（沿用现有逻辑）。

### 4.3 我待处理（TodoCard.vue）

**布局**：白卡片，标题「我待处理」+ 右侧「查看全部」链接。列表行高约 40px，每行：小圆点（8px，颜色按状态）+ 状态文字 + 标题（truncate）+ 右侧日期/标签 + 操作按钮。

**状态圆点颜色映射**（沿用设计稿）：
| 状态 | 颜色 |
|---|---|
| draft 草稿 | `#71717a` |
| todo 待开始 | `#64748b` |
| active 进行中 | `#2563eb` |
| blocked 阻塞 | `#dc2626` |
| pending 待验收 | `#d97706` |
| accepted 已验收 | `#16a34a` |
| cancelled 已取消 | `#a1a1aa` |

**有验收权限的角色**（`acceptanceReview === true`）：调用 `getQueue({ status: 'pending', pageSize: 10 })`，展示验收队列。每行：状态圆点（待验收琥珀色）+ 任务编号 + 标题 + 负责人 + 提交时间 + 右侧「去验收」按钮（跳 `/acceptance?taskId=xxx`）。

**无验收权限的角色**：从 `props.tasks` 过滤 `todo/active/blocked/rejected` 状态展示。每行：状态圆点 + 标题 + 负责人 + 截止日期，整行可点跳 `/tasks/{id}`。

**四态判断顺序**：
1. `loading || queueLoading` → `el-skeleton`（3 行）
2. `queueError`（仅验收角色）→ `el-alert` type="error" + 「重试」按钮，点击重新调用 `loadQueue()`
3. 列表为空 → `el-empty`，description 按角色：「暂无待验收任务」/「暂无待处理任务」/「暂无待处理的销售事项」，下方按钮跳对应页面
4. 有数据 → 列表

### 4.4 本月任务（TaskListCard.vue）

**布局**：白卡片，标题「本月任务」。用 `el-table` 紧凑样式（size="small"），列：任务（taskNo + title）、负责人、类型、优先级、进度、截止、状态。

**字段映射**：
| 设计稿列 | api 字段 |
|---|---|
| 任务 | `taskNo` + `title` |
| 负责人 | `ownerName` |
| 类型 | 无对应字段，**不显示**（设计稿示例数据有，但 api 无此字段） |
| 优先级 | `priority`（P0/P1/P2/P3） |
| 进度 | 无对应字段，**不显示** |
| 截止 | `dueDate` |
| 状态 | `status`（映射中文） |

**四态**：
1. `loading` → `el-skeleton`（3 行）
2. 错误 → 整页错误由 DashboardView 处理，本卡片不单独显示
3. 空 → `el-empty`，description「暂无本月任务」，按钮「去我的计划与任务」跳 `/my-work`
4. 有数据 → `el-table`

**行点击**：整行可点，跳 `/tasks/{id}`。

### 4.5 团队进度（经理/BOSS 专属，新建 TeamProgressCard.vue 或内联在 DashboardView）

**布局**：白卡片，标题「团队进度」。左侧环形进度（A 类完成率），右侧 B/C/D 类横向进度条。

**数据来源**：现有 `getMyPoints()` 返回的 `planCaps` 与 `a/b/c/d` 计算完成率。**注意**：设计稿的团队进度是团队范围数据，但现有 api 只有个人积分。本任务**用现有 `getMyPoints()` 数据展示**，不新增接口。若 `points` 为 null（无权限或 403），不显示此卡片。

**计算规则**：
- A 类完成率 = `a / planCaps.a * 100`（planCaps.a 为 0 时显示 0%）
- B/C/D 同理

**四态**：
1. `loading` → `el-skeleton`
2. 错误 → 不显示（points 为 null 时整卡隐藏）
3. 空（所有 planCaps 为 0 或 undefined）→ `el-empty`「暂无积分数据」
4. 有数据 → 环形 + 进度条

### 4.6 实时积分（工程师/组长专属，RealtimeScoreCard.vue）

**布局**：白卡片，标题「实时积分」。四层：已结算、已确认、待确认、最多可再得，每层一行 label + value。底部「预计上限」+ 说明「过程参考，以结算为准」。

**四态**：
1. `loading` → `el-skeleton`（4 行）
2. 错误 → 不显示（points 为 null 时整卡隐藏）
3. 空 → 显示 0 值
4. 有数据 → 正常显示

### 4.7 快捷操作（所有角色）

**布局**：白卡片，标题「快捷操作」，2×2 grid 按钮。

**按钮清单**：
| 按钮 | 跳转 | 显示角色 |
|---|---|---|
| 新建任务 | `/tasks/new` | 所有 |
| 工作建议 | `/suggestions` | 所有 |
| 进入验收中心 | `/acceptance` | 非销售 + 有 `acceptance.review` 权限 |
| 结算中心 | `/settlement` | 非销售 + 有结算权限 |
| 提交支持单 | `/support/new` | 销售 |
| 新建内容需求 | `/content/new` | 销售 |

### 4.8 销售首页（SalesHomeCard.vue，新建）

**布局**：左列「我提交的支持单」最近 5 条 + 右列「内容需求」最近 5 条 + 快捷操作（提交支持单、新建内容需求）。

**数据加载**：
- 支持单：`listSupportTickets({ scope: 'mine', page: 1, pageSize: 5 })`
- 内容需求：`listContentDemands({ page: 1, pageSize: 5 })`

**支持单列表**：每行显示 `ticketNo` + `title` + `status`（中文映射）+ `createdAt`（格式化），整行可点跳 `/support/{id}`。

**内容需求列表**：每行显示 `demandNo` + `title` + `status`（中文映射）+ `createdAt`（格式化），整行可点跳 `/content/{id}`。

**四态**（每个列表独立）：
1. `loading` → `el-skeleton`（3 行）
2. 错误 → `el-alert` type="error" + 「重试」按钮
3. 空 → `el-empty`「暂无支持单」/「暂无内容需求」+ 对应新建按钮
4. 有数据 → 列表

**销售首页禁止出现**：个人分数、验收、结算、积分相关数据或入口。`showRealtime` 为 false，`canReviewAcceptance` 为 false，指标卡过滤积分相关。

### 4.9 页面头部（DashboardView 内）

**标题**：「早上好，{displayName}」+ 月份徽标（当前年月，如「2026 年 11 月」）+ 说明文字（按角色：经理「处理待验收事项，并查看团队本月进度。」；工程师「查看本月任务与积分进度。」；销售「跟进支持单与内容需求。」）。

**右侧主按钮**：「新建任务」（type="primary"，图标 Plus），点击跳 `/tasks/new`。

**四态**（整页）：
1. `loading` → 整页 `el-skeleton`
2. `forbidden` → `el-empty`「没有查看工作台的权限」
3. `error` → `el-alert` type="error" + 「重试」按钮，点击重新调用 `load()`
4. 有数据 → 正常渲染

## 5 权限矩阵

| 区块/按钮 | 销售 sales_ops | 工程师 engineer | 组长 group_leader | 经理 manager | BOSS boss |
|---|---|---|---|---|---|
| 指标卡（积分相关） | 隐藏 | 显示 | 显示 | 显示 | 显示 |
| 指标卡（支持单/内容需求） | 显示 | 隐藏 | 隐藏 | 隐藏 | 隐藏 |
| 我待处理（验收队列） | 不发请求 | 不发请求 | 发请求（有权限时） | 发请求 | 发请求 |
| 我待处理（任务列表） | 显示（销售事项） | 显示 | 显示 | 显示 | 显示 |
| 本月任务 | 隐藏 | 显示 | 显示 | 显示 | 显示 |
| 团队进度 | 隐藏 | 隐藏 | 隐藏 | 显示 | 显示 |
| 实时积分 | 隐藏 | 显示 | 显示 | 隐藏 | 隐藏 |
| 快捷操作-新建任务 | 显示 | 显示 | 显示 | 显示 | 显示 |
| 快捷操作-工作建议 | 显示 | 显示 | 显示 | 显示 | 显示 |
| 快捷操作-验收中心 | 隐藏 | 隐藏 | 有权限显示 | 有权限显示 | 有权限显示 |
| 快捷操作-结算中心 | 隐藏 | 隐藏 | 有权限显示 | 有权限显示 | 有权限显示 |
| 快捷操作-提交支持单 | 显示 | 隐藏 | 隐藏 | 隐藏 | 隐藏 |
| 快捷操作-新建内容需求 | 显示 | 隐藏 | 隐藏 | 隐藏 | 隐藏 |
| 销售首页-支持单列表 | 显示 | 隐藏 | 隐藏 | 隐藏 | 隐藏 |
| 销售首页-内容需求列表 | 显示 | 隐藏 | 隐藏 | 隐藏 | 隐藏 |

**规则**：无权限入口用 `v-if` 隐藏，不显示灰色也不点了才报错。销售角色任何位置不得出现「积分」「验收」「结算」字样。

## 6 业务规则与边界情况

1. **角色判断优先级**：sales_ops > boss > manager > group_leader > engineer（沿用现有逻辑）。
2. **验收队列请求**：仅 `role !== 'sales_ops' && hasPermission('acceptance.review')` 时发请求；BOSS 通配符 `*` 权限可触发。
3. **积分请求**：仅 `hasPermission('points.view')` 时发请求；403 时静默降级为 null，不显示积分相关卡片。
4. **销售首页数据**：支持单 `scope: 'mine'`，内容需求默认列表（后端按提交人过滤）。
5. **时间格式化**：统一使用现有 `formatSubmittedAt` 函数（北京时间）。
6. **空状态文案**：必须说明原因 + 给下一步按钮，不能只写「暂无数据」。
7. **错误重试**：所有错误态必须有「重试」按钮，点击重新发起对应请求。
8. **加载态**：每个数据块独立 loading，不互相阻塞。
9. **指标卡 value 为 0**：正常显示「0」，不显示「—」。
10. **planCaps 缺失**：完成率显示 0%，不报错。
11. **列表超长标题**：truncate 单行省略，不换行。
12. **窄屏**：≤900px 时左右列堆叠为单列；指标卡 ≤1100px 时 2 列。

## 7 必须新增或更新的测试用例清单

### DashboardView.spec.ts（更新）

```ts
describe('dashboard roles', () => {
  it('工程师/经理/BOSS 渲染实时四层卡，销售不渲染', async () => {
    // 前置：mock getDashboard 返回 DASHBOARD_DATA，getMyPoints 返回 POINTS_DATA
    // 触发：mountAs(['engineer'], ['workbench.view', 'points.view']) 等
    // 断言：engineer/group_leader/manager/boss 有 [data-testid="realtime-score"]；sales 无
  });

  it('销售首页渲染两个列表与两个快捷按钮', async () => {
    // 前置：mock getDashboard 返回 SALES_DATA，mock listSupportTickets 返回 5 条，mock listContentDemands 返回 5 条
    // 触发：mountAs(['sales_ops'], ['workbench.view'])
    // 断言：页面包含「我提交的支持单」「内容需求」「提交支持单」「新建内容需求」
  });

  it('销售首页不含积分、验收、结算字样', async () => {
    // 前置：同上
    // 触发：mountAs(['sales_ops'], ['workbench.view'])
    // 断言：wrapper.text() 不包含「积分」「验收」「结算」
  });

  it('销售首页支持单列表为空时显示空状态与新建按钮', async () => {
    // 前置：mock listSupportTickets 返回空列表
    // 触发：mountAs(['sales_ops'], ['workbench.view'])
    // 断言：包含「暂无支持单」和「提交支持单」按钮
  });

  it('销售首页内容需求列表为空时显示空状态与新建按钮', async () => {
    // 前置：mock listContentDemands 返回空列表
    // 触发：mountAs(['sales_ops'], ['workbench.view'])
    // 断言：包含「暂无内容需求」和「新建内容需求」按钮
  });

  it('销售首页支持单列表加载失败显示错误与重试按钮，点击重试再次请求', async () => {
    // 前置：mock listSupportTickets 第一次 reject，第二次 resolve
    // 触发：mountAs(['sales_ops'], ['workbench.view'])，点击重试按钮
    // 断言：第一次显示错误，点击后 listSupportTickets 被调用两次，第二次显示数据
  });

  it('销售首页内容需求列表加载失败显示错误与重试按钮，点击重试再次请求', async () => {
    // 前置：mock listContentDemands 第一次 reject，第二次 resolve
    // 触发：mountAs(['sales_ops'], ['workbench.view'])，点击重试按钮
    // 断言：第一次显示错误，点击后 listContentDemands 被调用两次，第二次显示数据
  });
});

describe('todo card', () => {
  it('有验收权限的角色渲染我待处理卡片并调用待验收队列', async () => {
    // 前置：mock getQueue 返回 QUEUE_DATA
    // 触发：mountAs(['boss'], ['workbench.view', 'acceptance.review'])
    // 断言：getQueue 被调用，todo-card 显示 T-12、待验收任务、去验收
  });

  it('BOSS 通配符权限可触发验收队列', async () => {
    // 前置：mock getQueue 返回 QUEUE_DATA
    // 触发：mountAs(['boss'], ['workbench.view', '*'])
    // 断言：getQueue 被调用，显示待验收任务
  });

  it('工程师不调用验收队列', async () => {
    // 前置：mock getQueue
    // 触发：mountAs(['engineer'], ['workbench.view', 'points.view'])
    // 断言：getQueue 未被调用，todo-card 存在
  });

  it('待处理为空时显示原因说明和下一步', async () => {
    // 前置：mock getDashboard 返回空 tasks
    // 触发：mountAs(['engineer'], ['workbench.view', 'points.view'])
    // 断言：包含「暂无待处理任务」和「去我的计划与任务」
  });

  it('验收队列加载失败显示错误与重试按钮，点击重试再次请求', async () => {
    // 前置：mock getQueue 第一次 reject，第二次 resolve
    // 触发：mountAs(['boss'], ['workbench.view', 'acceptance.review'])，点击重试
    // 断言：getQueue 被调用两次，第二次显示数据
  });
});

describe('task list card', () => {
  it('本月任务为空时显示空状态与去我的计划与任务按钮', async () => {
    // 前置：mock getDashboard 返回空 tasks
    // 触发：mountAs(['engineer'], ['workbench.view', 'points.view'])
    // 断言：包含「暂无本月任务」和「去我的计划与任务」
  });

  it('本月任务列表显示任务编号、标题、负责人、截止日期、状态', async () => {
    // 前置：mock getDashboard 返回含 1 条任务的 DASHBOARD_DATA
    // 触发：mountAs(['engineer'], ['workbench.view', 'points.view'])
    // 断言：包含 taskNo、title、ownerName、dueDate、状态中文
  });
});

describe('role metrics', () => {
  it('指标卡点击跳转对应页面', async () => {
    // 前置：mock getDashboard 返回含 pendingAcceptance 指标的 DASHBOARD_DATA
    // 触发：mountAs(['manager'], ['workbench.view', 'acceptance.review'])，点击待验收指标卡
    // 断言：跳转 /acceptance（或 href 包含 /acceptance）
  });

  it('销售指标卡过滤积分相关', async () => {
    // 前置：mock getDashboard 返回 SALES_DATA
    // 触发：mountAs(['sales_ops'], ['workbench.view'])
    // 断言：不包含「本月积分」「分」字样
  });
});
```

### dashboard-api.spec.ts（预计不动）

本任务不改 api 目录，现有测试保持通过即可。

## 8 明确不准动的地方

- `apps/web/src/api/*.ts`（所有 api 文件）
- `apps/web/src/stores/*`（session store 等）
- `apps/web/src/router/*`
- AppShell 相关组件（侧栏、顶栏、面包屑）
- `apps/web/src/components/base/*`（BaseButton、BaseCard、BaseEmpty、BaseError、BaseSkeleton、PageHeader 等）
- `apps/web/src/components/form/*`
- 其他 views（MyWorkView、AcceptanceView、SupportView 等）
- `apps/web/src/utils/confirm.ts`
- `apps/web/src/composables/usePermission.ts`
- `apps/web/src/styles/tokens.css`
- 后端接口、请求参数、返回字段

## 9 DoD（每条可直接对照代码或命令判定）

1. `DashboardView.vue` 不再 import 任何 `components/base/*` 或 `components/form/*` 组件。
2. `DashboardView.vue` 使用 Element Plus 组件（el-skeleton、el-empty、el-alert、el-button 等），ElMessage 从 `'element-plus'` 导入。
3. 销售角色（sales_ops）页面包含「我提交的支持单」「内容需求」「提交支持单」「新建内容需求」四个元素。
4. 销售角色页面文本不包含「积分」「验收」「结算」三个词（`wrapper.text()` 断言通过）。
5. 销售角色不调用 `getQueue`、不调用 `getMyPoints`（mock 断言未调用）。
6. 有 `acceptance.review` 权限的非销售角色调用 `getQueue({ status: 'pending', pageSize: 10 })`。
7. 无 `acceptance.review` 权限的角色不调用 `getQueue`。
8. 所有错误态有「重试」按钮，点击后重新发起对应请求（测试断言调用次数增加）。
9. 所有空状态有原因说明 + 下一步按钮（测试断言文案存在）。
10. 所有加载态使用 `el-skeleton`（代码审查确认）。
11. 指标卡可点击跳转对应页面（测试断言 href 或路由跳转）。
12. 时间显示使用现有 `formatSubmittedAt` 函数（北京时间），不新造格式化函数。
13. 颜色只使用 CSS 变量（`var(--xxx)`），无硬编码色值（代码审查确认）。
14. 按钮规则：一个区域只有一个 `type="primary"` 主按钮；无权限按钮 `v-if` 隐藏。
15. 现有测试用例全部保留且通过（`npx vitest run apps/web/src/views/DashboardView.spec.ts` 通过）。
16. 不修改 `apps/web/src/api/*.ts`、`stores/*`、`router/*`、AppShell、其他 views（git diff 确认）。
17. 页面里不得直接 `fetch`，所有 HTTP 走 `apps/web/src/api/*.ts`（代码审查确认）。
18. 新建任务按钮跳转 `/tasks/new` 路由（代码审查确认 href 或 router.push）。
19. 视觉验收：5 个角色（张三 demo_boss、许国栋 hw_manager、林建华 hw_leader1、郑雅琴 hw_eng5、何晓琳 hw_sales）浏览器截图无错位、遮挡、空白、文字溢出。