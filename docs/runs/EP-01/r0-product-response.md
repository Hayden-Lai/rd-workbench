# EP-01 第 0 轮 product 原始回复（2026-12-15 16:26:27 北京时间）

# EP-01 工作台首页迁移到 Element Plus —— 详细规格

## 1 目标与范围

把 `apps/web/src/views/DashboardView.vue` 及 `apps/web/src/components/dashboard/` 下的 4 个组件从手写基础组件迁移到 Element Plus，并按 Plane 观感重做。后端接口、请求参数、返回字段一律不变。

**本次范围：**
- `DashboardView.vue`（路由 `/`，按角色显示 boss / manager / group_leader / engineer / sales_ops）
- `components/dashboard/RoleMetrics.vue`
- `components/dashboard/TodoCard.vue`
- `components/dashboard/TaskListCard.vue`
- `components/dashboard/RealtimeScoreCard.vue`
- 销售（sales_ops）首页补内容：最近 5 条支持单 + 最近 5 条内容需求 + 两个快捷按钮
- 更新 `DashboardView.spec.ts`、`dashboard-api.spec.ts`

**明确不做：**
- 不改 AppShell、router、stores、api 目录文件、其他 views
- 不新增后端接口
- 不引入新组件库（Element Plus 已在 main.ts 全量注册）
- 不删除 `components/base/` 下的手写组件文件（其他页面还在用）

---

## 2 要改/新建的文件清单

| 文件 | 改动 |
|---|---|
| `apps/web/src/views/DashboardView.vue` | 移除 BaseEmpty/BaseError/BaseSkeleton/PageHeader 引用，改用 el-skeleton / el-empty / el-alert；销售角色补两个列表和两个快捷按钮；保留角色判断逻辑 |
| `apps/web/src/components/dashboard/RoleMetrics.vue` | 手写卡片改为 el-card（shadow="never"），加载态用 el-skeleton |
| `apps/web/src/components/dashboard/TodoCard.vue` | BaseCard/BaseEmpty/BaseSkeleton 改为 el-card / el-empty / el-skeleton；错误态用 el-alert + 重试按钮；列表行加状态小圆点 |
| `apps/web/src/components/dashboard/TaskListCard.vue` | BaseCard/BaseEmpty/BaseSkeleton 改为 el-card / el-empty / el-skeleton；列表改为 el-table 紧凑样式 |
| `apps/web/src/components/dashboard/RealtimeScoreCard.vue` | BaseCard/BaseSkeleton 改为 el-card / el-skeleton |
| `apps/web/src/views/DashboardView.spec.ts` | 更新现有用例（Element Plus 挂载方式），新增销售首页用例 |
| `apps/web/src/components/dashboard/dashboard-api.spec.ts` | 如需（销售列表函数调用路径）补充用例 |

**新建文件：无。** 销售首页的两个列表直接写在 DashboardView.vue 里，不新建组件。

---

## 3 现有代码原文摘录

### 3.1 api/dashboard.ts（出处：`apps/web/src/api/dashboard.ts`）

```typescript
import { get } from './client';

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

### 3.2 api/support.ts（出处：`apps/web/src/api/support.ts`）

```typescript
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

`SupportTicket` 接口关键字段（同文件）：

```typescript
export interface SupportTicket {
  id: string;
  ticketNo: string;
  title: string;
  customer: string;
  priority: SupportTicketPriority;
  tier: SupportTicketTier;
  status: SupportTicketStatus;
  submitterName: string;
  createdAt: string;
  updatedAt: string;
  // ... 其余字段略
}
```

### 3.3 api/content.ts（出处：`apps/web/src/api/content.ts`）

```typescript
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

`ContentDemand` 接口关键字段（同文件）：

```typescript
export interface ContentDemand {
  id: number;
  demandNo: string;
  title: string;
  audience: string | null;
  expectedAt: string | null;
  kind: ContentDemandKind;
  status: ContentDemandStatus;
  createdAt: string;
  updatedAt: string;
  // ... 其余字段略
}
```

### 3.4 现有 props/emit（出处：各组件文件）

**RoleMetrics.vue：**
```typescript
const props = defineProps<{
  metrics: DashboardMetric[];
  role: string;
  loading?: boolean;
}>();
```
无 emit。

**TodoCard.vue：**
```typescript
const props = withDefaults(
  defineProps<{
    tasks: TaskSummary[];
    role: string;
    acceptanceReview: boolean;
    loading?: boolean;
  }>(),
  { acceptanceReview: false, loading: false },
);
```
无 emit。内部状态：`queueLoading`、`queueError`、`queueItems`、`queueTotal`。

**TaskListCard.vue：**
```typescript
const props = withDefaults(
  defineProps<{
    tasks: TaskSummary[];
    loading?: boolean;
    role?: string;
  }>(),
  { loading: false, role: 'engineer' },
);
```
无 emit。

**RealtimeScoreCard.vue：**
```typescript
const props = withDefaults(
  defineProps<{
    realtime?: RealtimeScore | null;
    loading?: boolean;
  }>(),
  { realtime: null, loading: false },
);
```
无 emit。

### 3.5 现有状态→操作规则（出处：`DashboardView.vue`）

```typescript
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

**规则：**
- 销售角色不显示实时积分卡、不显示积分结构图
- 销售角色不调用 `getMyPoints`
- 只有非销售且有 `acceptance.review` 权限才调用验收队列
- 销售角色 `getDashboard` 返回的 metrics 中过滤掉含 `score`/`points` 的 key 和含「分」的 label

### 3.6 现有 import 列表（出处：`DashboardView.vue` 顶部）

```typescript
import { computed, defineAsyncComponent, onMounted, ref } from 'vue';
import BaseEmpty from '../components/base/BaseEmpty.vue';
import BaseError from '../components/base/BaseError.vue';
import BaseSkeleton from '../components/base/BaseSkeleton.vue';
import PageHeader from '../components/base/PageHeader.vue';
import RoleMetrics from '../components/dashboard/RoleMetrics.vue';
import TodoCard from '../components/dashboard/TodoCard.vue';
import TaskListCard from '../components/dashboard/TaskListCard.vue';
import RealtimeScoreCard from '../components/dashboard/RealtimeScoreCard.vue';
import type { DashboardData } from '../api/dashboard';
import type { MyPoints } from '../api/points';
import { ApiError } from '../api/client';
import { usePermission } from '../composables/usePermission';
import { useSessionStore } from '../stores/session';
```

---

## 4 页面与交互定义

### 4.1 整体页面结构（DashboardView.vue）

```
┌─────────────────────────────────────────────┐
│ 工作台（标题）  本月概览与待办（说明）        │
├─────────────────────────────────────────────┤
│ [指标卡1] [指标卡2] [指标卡3] [指标卡4]      │  ← RoleMetrics
├──────────────────────────┬──────────────────┤
│ 我待处理（TodoCard）      │ 实时积分（仅非销售）│
│                          │ 积分结构图（仅非销售）│
│ 本月任务（TaskListCard）  │                  │
│                          │                  │
│ 【销售角色额外区域】      │                  │
│ 我提交的支持单（5条）     │                  │
│ 内容需求（5条）           │                  │
│ [提交支持单] [新建内容需求]│                  │
└──────────────────────────┴──────────────────┘
```

**四态判断（整页）：**

| 状态 | 判断条件 | 显示 |
|---|---|---|
| 加载中 | `loading === true` | 整页 el-skeleton（8 行） |
| 错误 | `error !== ''` 且 `forbidden === false` | el-alert type="error" + 「重试」按钮 |
| 无权限 | `forbidden === true` | el-empty description="没有查看工作台的权限" |
| 有数据 | `data !== null` | 正常渲染 |

**判断顺序：** loading → forbidden → error → data（与现有代码一致）。

### 4.2 RoleMetrics.vue（指标卡）

**布局：** 一排 el-card（shadow="never"），grid 布局，4 列（≤1100px 时 2 列）。

**每张卡内容：**
- 小标题（label，10.5px，muted 色）
- 大数字（value，28px，font-display）
- 单位（unit，11px，muted 色，可选）

**四态：**

| 状态 | 判断条件 | 显示 |
|---|---|---|
| 加载中 | `loading === true` | el-skeleton（1 行，高 32px） |
| 有数据 | `metrics.length > 0` | 正常渲染卡片 |
| 空 | `metrics.length === 0` | 不渲染（metrics 由后端保证非空） |
| 错误 | 不适用（错误在父级处理） | — |

**销售过滤规则（保留现有逻辑）：**
```typescript
const visibleMetrics = computed(() => {
  if (props.role !== 'sales_ops') return props.metrics;
  return props.metrics.filter(
    (item) => !/score|points/i.test(item.key) && !/分/.test(item.label),
  );
});
```

### 4.3 TodoCard.vue（我待处理）

**布局：** el-card（shadow="never"），标题「我待处理」，右侧「查看全部」链接。

**有验收权限（acceptanceReview === true）时：**

| 状态 | 判断条件 | 显示 |
|---|---|---|
| 加载中 | `loading === true \|\| queueLoading === true` | el-skeleton（3 行） |
| 错误 | `queueError === true` | el-alert type="error" + 「重试」按钮 |
| 空 | `queueItems.length === 0` | el-empty description="暂无待验收任务" + 「去验收中心」按钮 |
| 有数据 | `queueItems.length > 0` | 紧凑列表 |

**列表行（有验收权限）：**
- 左侧：状态小圆点（琥珀色，待验收）+ 标题 + 元信息（taskNo · ownerName · 提交时间）
- 右侧：「去验收」链接，跳 `/acceptance?taskId=xxx`
- 整行可点跳详情

**无验收权限时：**

| 状态 | 判断条件 | 显示 |
|---|---|---|
| 加载中 | `loading === true` | el-skeleton（3 行） |
| 空 | `todoTasks.length === 0` | el-empty + 对应空文案 |
| 有数据 | `todoTasks.length > 0` | 紧凑列表 |

**列表行（无验收权限）：**
- 左侧：状态小圆点（按任务状态映射颜色）+ 标题 + 元信息（ownerName · 截止日期）
- 整行可点跳详情（销售跳 `/support`，其他跳 `/tasks/:id`）

**状态小圆点颜色映射：**

| 状态 | 颜色 |
|---|---|
| draft（草稿） | 灰（--faint） |
| todo（待开始） | 灰（--faint） |
| active（进行中） | 蓝（--accent） |
| blocked（阻塞） | 红（--danger） |
| pending（待验收） | 琥珀（--warn） |
| accepted（已验收） | 绿（--success） |
| rejected（已驳回） | 红（--danger） |
| cancelled（已取消） | 灰（--faint） |

**空状态文案（保留现有逻辑）：**

| 条件 | description | 按钮文案 | 按钮链接 |
|---|---|---|---|
| acceptanceReview | 暂无待验收任务 | 去验收中心 | /acceptance |
| sales_ops | 暂无待处理的销售事项 | 去支持中心 | /support |
| 其他 | 暂无待处理任务 | 去我的计划与任务 | /my-work |

### 4.4 TaskListCard.vue（本月任务）

**布局：** el-card（shadow="never"），标题「本月任务」。

**四态：**

| 状态 | 判断条件 | 显示 |
|---|---|---|
| 加载中 | `loading === true` | el-skeleton（3 行） |
| 空 | `tasks.length === 0` | el-empty + 对应空文案 |
| 有数据 | `tasks.length > 0` | el-table 紧凑样式 |

**el-table 配置：**
- 列：标题（min-width 200，ellipsis）、负责人（width 100）、截止日期（width 120）、优先级（width 80，el-tag）、状态（width 100，el-tag）
- 行高紧凑：`:row-style="{ height: '40px' }"` 或 CSS 覆盖
- 表头浅灰底
- 数字右对齐（如有数字列）

**空状态文案（保留现有逻辑）：**

| 条件 | description | 按钮文案 | 按钮链接 |
|---|---|---|---|
| sales_ops | 暂无支持单或内容需求 | 去支持中心 | /support |
| 其他 | 暂无本月任务 | 去我的计划与任务 | /my-work |

### 4.5 RealtimeScoreCard.vue（实时积分，仅非销售）

**布局：** el-card（shadow="never"），标题「实时积分」。

**四态：**

| 状态 | 判断条件 | 显示 |
|---|---|---|
| 加载中 | `loading === true` | el-skeleton（4 行） |
| 有数据 | `realtime !== null` | 四层数据 + 预计上限 + 备注 |
| 空 | `realtime === null` | 显示 0 值（现有逻辑用 `?? 0`） |
| 错误 | 不适用（错误在父级处理） | — |

**内容（保留现有逻辑）：**
- 四层：已结算 / 已确认 / 待确认 / 最多可再得
- 预计上限（estimatedTotal）
- 备注：「过程参考，以结算为准」

### 4.6 销售首页补充内容（DashboardView.vue 内）

**触发条件：** `role === 'sales_ops'`

**区块 1：我提交的支持单（最近 5 条）**
- 调用 `listSupportTickets({ scope: 'mine', page: 1, pageSize: 5 })`
- 显示：ticketNo、title、status（el-tag）、createdAt（格式化）
- 整行可点跳 `/support/:id`（或现有支持单详情路由）

**区块 2：内容需求（最近 5 条）**
- 调用 `listContentDemands({ page: 1, pageSize: 5 })`
- 显示：demandNo、title、status（el-tag）、createdAt（格式化）
- 整行可点跳现有内容需求详情路由

**区块 3：快捷按钮**
- 「提交支持单」：el-button type="primary"，跳 `/support/new`
- 「新建内容需求」：el-button（secondary），跳现有内容需求新建页

**四态（每个列表独立）：**

| 状态 | 判断条件 | 显示 |
|---|---|---|
| 加载中 | 对应 loading 为 true | el-skeleton（3 行） |
| 错误 | 对应 error 非空 | el-alert type="error" + 「重试」按钮 |
| 空 | items.length === 0 | el-empty + 说明 + 快捷按钮 |
| 有数据 | items.length > 0 | 紧凑列表 |

**销售首页禁止出现：** 个人分数、验收、结算、积分相关数据或入口。具体检查：页面文本不含「积分」「验收」「结算」字样。

---

## 5 权限矩阵

| 区块/按钮 | 销售 sales_ops | 工程师 engineer | 组长 group_leader | 经理 manager | BOSS boss |
|---|---|---|---|---|---|
| 指标卡 RoleMetrics | 显示（过滤积分相关） | 显示 | 显示 | 显示 | 显示 |
| 我待处理 TodoCard | 显示（销售事项） | 显示（个人任务） | 显示（个人任务） | 显示（个人任务） | 显示（个人任务） |
| 验收队列调用 | 不发请求 | 不发请求（无 acceptance.review） | 发请求（有 acceptance.review） | 发请求（有 acceptance.review） | 发请求（有 acceptance.review） |
| 实时积分卡 | 不显示 | 显示（有 points.view） | 显示（有 points.view） | 显示（有 points.view） | 显示（有 points.view） |
| 积分结构图 | 不显示 | 显示（有 points.view） | 显示（有 points.view） | 显示（有 points.view） | 显示（有 points.view） |
| 本月任务 TaskListCard | 显示（销售数据） | 显示 | 显示 | 显示 | 显示 |
| 我提交的支持单 | 显示 | 不显示 | 不显示 | 不显示 | 不显示 |
| 内容需求 | 显示 | 不显示 | 不显示 | 不显示 | 不显示 |
| 提交支持单按钮 | 显示 | 不显示 | 不显示 | 不显示 | 不显示 |
| 新建内容需求按钮 | 显示 | 不显示 | 不显示 | 不显示 | 不显示 |

**权限判断规则：**
- `showRealtime = role !== 'sales_ops'`
- `canViewPoints = hasPermission('points.view')`
- `canReviewAcceptance = role !== 'sales_ops' && hasPermission('acceptance.review')`
- 销售区块：`role === 'sales_ops'` 时渲染，其他角色 v-if 隐藏

---

## 6 业务规则与边界情况

1. **销售角色不调用 `getMyPoints`**：现有代码已处理（`canViewPoints` 为 false 时返回 null）。
2. **销售角色不调用验收队列**：`canReviewAcceptance` 为 false 时 TodoCard 不调用 `getQueue`。
3. **销售角色 metrics 过滤**：过滤 key 含 `score`/`points` 或 label 含「分」的指标。
4. **时间格式化**：使用现有 `formatSubmittedAt` 函数（TodoCard.vue 内），按北京时间（Asia/Shanghai）显示。销售列表的 createdAt 也用同样方式格式化。
5. **空状态必须有原因和下一步**：所有 el-empty 必须带 description 和 action 按钮。
6. **错误态必须有重试**：所有 el-alert 错误态必须带「重试」按钮，点击后重新请求对应数据。
7. **销售首页禁止出现**「积分」「验收」「结算」字样（包括按钮、链接、卡片标题、空状态文案）。
8. **按钮规则**：一个区域只有一个主按钮（type="primary"）。销售首页「提交支持单」为主按钮，「新建内容需求」为次要按钮。
9. **首页不放危险操作**：无 danger 按钮。
10. **无权限入口 v-if 隐藏**：不显示灰色按钮，不点了才报错。
11. **销售列表请求失败**：两个列表独立处理错误，一个失败不影响另一个。
12. **销售列表请求参数**：支持单用 `{ scope: 'mine', page: 1, pageSize: 5 }`；内容需求用 `{ page: 1, pageSize: 5 }`（现有接口无 scope 参数，后端按当前用户过滤）。

---

## 7 必须新增或更新的测试用例清单

### 7.1 更新 `DashboardView.spec.ts`

**现有用例保留（更新挂载方式）：**
- `dashboard roles > 工程师/经理/BOSS 渲染实时四层卡，销售不渲染`
- `realtime card > 显示四层、预计上限与过程参考文案`
- `todo card > 有验收权限的角色渲染我待处理卡片并调用待验收队列`
- `todo card > BOSS 通配符权限可触发验收队列`
- `todo card > 工程师不调用验收队列`
- `todo card > 待处理为空时显示原因说明和下一步`

**挂载方式更新：**
```typescript
import ElementPlus from 'element-plus';

function mountAs(roles: RoleCode[], permissions: string[]) {
  const pinia: Pinia = createPinia();
  setActivePinia(pinia);
  const store = useSessionStore();
  store.$patch({ roles, permissions });
  return mount(DashboardView, {
    global: {
      plugins: [pinia, ElementPlus],
      stubs: { teleport: true },
    },
    attachTo: document.body,
  });
}
```

**新增用例：**

1. **`sales dashboard > 渲染我提交的支持单列表`**
   - 前置：mock `listSupportTickets` 返回 5 条数据；mountAs(['sales_ops'], ['workbench.view'])
   - 触发：await settle()
   - 断言：页面包含「我提交的支持单」标题；包含 ticketNo；包含 5 条列表项

2. **`sales dashboard > 渲染内容需求列表`**
   - 前置：mock `listContentDemands` 返回 5 条数据；mountAs(['sales_ops'], ['workbench.view'])
   - 触发：await settle()
   - 断言：页面包含「内容需求」标题；包含 demandNo；包含 5 条列表项

3. **`sales dashboard > 渲染两个快捷按钮`**
   - 前置：mountAs(['sales_ops'], ['workbench.view'])
   - 触发：await settle()
   - 断言：页面包含「提交支持单」按钮；包含「新建内容需求」按钮

4. **`sales dashboard > 不包含积分验收结算字样`**
   - 前置：mountAs(['sales_ops'], ['workbench.view'])
   - 触发：await settle()
   - 断言：`wrapper.text()` 不包含「积分」「验收」「结算」

5. **`sales dashboard > 支持单列表为空时显示空状态`**
   - 前置：mock `listSupportTickets` 返回空列表；mountAs(['sales_ops'], ['workbench.view'])
   - 触发：await settle()
   - 断言：包含空状态说明；包含「提交支持单」按钮

6. **`sales dashboard > 支持单列表加载失败时显示错误和重试`**
   - 前置：mock `listSupportTickets` reject；mountAs(['sales_ops'], ['workbench.view'])
   - 触发：await settle()
   - 断言：包含错误提示；包含「重试」按钮
   - 触发：点击「重试」按钮
   - 断言：`listSupportTickets` 被再次调用

7. **`sales dashboard > 内容需求列表加载失败时显示错误和重试`**
   - 前置：mock `listContentDemands` reject；mountAs(['sales_ops'], ['workbench.view'])
   - 触发：await settle()
   - 断言：包含错误提示；包含「重试」按钮
   - 触发：点击「重试」按钮
   - 断言：`listContentDemands` 被再次调用

### 7.2 更新 `dashboard-api.spec.ts`（如需）

**新增用例：**

1. **`sales dashboard api > 请求支持单列表使用 scope=mine`**
   - 前置：mock `get` 返回支持单列表
   - 触发：调用 `listSupportTickets({ scope: 'mine', page: 1, pageSize: 5 })`
   - 断言：`get` 被调用，路径为 `/support/tickets`，query 包含 `scope: 'mine'`、`pageSize: 5`

2. **`sales dashboard api > 请求内容需求列表`**
   - 前置：mock `get` 返回内容需求列表
   - 触发：调用 `listContentDemands({ page: 1, pageSize: 5 })`
   - 断言：`get` 被调用，路径为 `/content`，query 包含 `pageSize: 5`

---

## 8 明确不准动的地方

- `apps/web/src/AppShell.vue` 及 AppShell 相关组件
- `apps/web/src/router/` 目录
- `apps/web/src/stores/` 目录（session.ts 等）
- `apps/web/src/api/` 目录下所有文件（dashboard.ts、support.ts、content.ts、points.ts、client.ts 等）
- `apps/web/src/components/base/` 目录（BaseButton、BaseCard、BaseEmpty、BaseError、BaseSkeleton、PageHeader 等，其他页面还在用）
- `apps/web/src/components/form/` 目录
- `apps/web/src/components/acceptance/acceptanceApi.ts`
- 其他 views 目录下的文件
- `apps/web/src/styles/tokens.css`（CSS 变量定义）
- `apps/web/src/main.ts`（Element Plus 注册）
- `apps/web/src/utils/confirm.ts`
- 后端接口、请求参数、返回字段

---

## 9 DoD（每条可直接对照代码或命令判定）

1. **Element Plus 组件使用**：`DashboardView.vue` 及 4 个 dashboard 组件中不再 import `components/base/` 下的 BaseButton/BaseCard/BaseEmpty/BaseError/BaseSkeleton/PageHeader；改用 `el-card`、`el-empty`、`el-skeleton`、`el-alert`、`el-table`、`el-tag`、`el-button`。
2. **销售首页补内容**：`DashboardView.vue` 中 `role === 'sales_ops'` 时渲染「我提交的支持单」列表（调用 `listSupportTickets({ scope: 'mine', page: 1, pageSize: 5 })`）、「内容需求」列表（调用 `listContentDemands({ page: 1, pageSize: 5 })`）、「提交支持单」按钮（跳 `/support/new`）、「新建内容需求」按钮（跳内容需求新建页）。
3. **销售首页无敏感字样**：销售角色渲染的页面文本不含「积分」「验收」「结算」。
4. **权限隐藏**：销售角色不渲染 RealtimeScoreCard 和积分结构图；非销售角色不渲染销售区块；无 `acceptance.review` 权限不调用 `getQueue`。
5. **四态完整**：每个数据区块（指标卡、待处理、本月任务、实时积分、销售两个列表）都有加载（el-skeleton）、错误（el-alert + 重试）、空（el-empty + 说明 + 按钮）、有数据四种状态的处理。
6. **按钮规则**：销售首页「提交支持单」为 type="primary"，「新建内容需求」为次要按钮；首页无 danger 按钮。
7. **测试通过**：`pnpm test` 在 `apps/web` 下运行，所有现有用例（更新后）和新增用例全部通过，无 skip/only/todo。
8. **不越界**：未修改第 8 节列出的任何文件。
9. **视觉验收**：总管在浏览器中以 5 个角色（张三 demo_boss、许国栋 hw_manager、林建华 hw_leader1、郑雅琴 hw_eng5、何晓琳 hw_sales）截图，页面无错位、遮挡、空白、文字溢出；销售首页显示两个列表和两个快捷按钮，不含积分/验收/结算内容。