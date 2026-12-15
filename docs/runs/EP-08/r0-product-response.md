# EP-08 第 0 轮 product 原始回复（2026-12-15 16:33:52 北京时间）

# EP-08 我的积分页迁移到 Element Plus 规格

## 1 目标与范围

把「我的积分与结算」页面（`MyPointsView.vue`）及其积分组件从手写组件迁移到 Element Plus，并按 Plane 观感重做。后端接口、请求参数、返回字段一律不变。

**核心变化：**
- 默认月份从「当月」改为「最近一个有数据的月份」（从当月向前最多回溯 12 个月，遇到有数据即停；全部无数据则当月 + 空状态）。
- 用户手动选月份后不再自动切换。
- 月份选择用 `el-date-picker(type="month")`。
- 四态：`el-skeleton` / `el-empty`（写明原因）/ `el-alert` 错误 + 重试 / 数据。
- 反馈只显示「正常/关注」两档（`el-tag`）。
- 保留「过程参考，以结算为准」说明。
- 销售看不到此页（现有规则，路由层已控制，本页不额外处理）。

**范围：**
- 改：`apps/web/src/views/MyPointsView.vue`
- 改：`apps/web/src/components/points/PointsBreakdown.vue`
- 改：`apps/web/src/components/points/PointsRateCard.vue`
- 改：`apps/web/src/components/points/FeedbackBadge.vue`
- 改：`apps/web/src/components/points/KpiCard.vue`
- 改：`apps/web/src/components/points/CrossMonthLines.vue`
- 改：`apps/web/src/components/points/points.spec.ts`

**不准动：** `apps/web/src/api/` 目录、`SettlementView` 及 settlement 组件、`router`、`stores`。

---

## 2 要改/新建的文件清单

### 2.1 `apps/web/src/views/MyPointsView.vue`（重写 script + template + style）

**script 改动：**
- 移除 `BaseEmpty`、`BaseError`、`BaseLoading` 的 import。
- 新增 import：`ElMessage`（从 `'element-plus'`）、`getPeriodByMonth`（从 `'../api/period'`）。
- 新增状态：
  - `const selectedMonth = ref('')` —— 用户手动选择的月份（`YYYY-MM` 字符串，空表示未手动选）。
  - `const month = ref('')` —— 当前实际查询的月份。
  - `const loading = ref(true)`、`const error = ref('')`、`const points = ref<MyPoints | null>(null)`、`const settlement = ref<MySettlementRow | null>(null)` 保留。
  - `const searchingDefault = ref(false)` —— 是否正在回溯查找默认月份（用于区分「回溯中」和「加载数据中」）。
- 新增函数 `findLatestMonthWithData(): Promise<string>`：
  - 从当月开始，向前最多回溯 12 个月（含当月）。
  - 逐月调用 `getMyPoints(month)`，遇到有数据（不抛错且返回非 null）即返回该月份。
  - 全部无数据则返回当月。
  - 算法与算例见第 6 节。
- 新增函数 `load()`：按 `month.value` 加载数据（逻辑同现有，但 `getMyPoints` 404 时 `points = null`，`getMySettlement` 内部已吞错返回 null）。
- 新增函数 `handleMonthChange(value: string | null)`：
  - `value` 为 null（清空）时：`selectedMonth.value = ''`，重新执行默认月份查找 + 加载。
  - `value` 非空时：`selectedMonth.value = value`，`month.value = value`，执行 `load()`。
- `onMounted` 改为：先 `searchingDefault.value = true` → `month.value = await findLatestMonthWithData()` → `searchingDefault.value = false` → `load()`。

**template 改动：**
- 头部：标题 + 副标题「过程参考，以结算为准」+ `el-date-picker`（`type="month"`、`v-model="month"`、`@change="handleMonthChange"`、`format="YYYY-MM"`、`value-format="YYYY-MM"`、`clearable`、`placeholder="选择月份"`）。
- 四态：
  - `loading || searchingDefault`：`<el-skeleton :rows="6" animated />`
  - `error`：`<el-alert type="error" :title="error" show-icon>` + `<el-button type="primary" @click="load">重试</el-button>`
  - `!points`（无数据）：`<el-empty description="该月份暂无积分数据，请选择其他月份" />`
  - 有数据：渲染各区块。
- 反馈区块：`<el-tag :type="points.feedback === 'attention' ? 'warning' : 'success'">` + 文字「正常/关注」。
- 积分构成：`<PointsBreakdown>`（组件内部改为 el-table/el-descriptions）。
- KPI 卡片：`<KpiCard>`（组件内部改为 el-card 无阴影大数字）。
- 跨月明细：`<CrossMonthLines>`（组件内部改为 el-table）。
- 结算结果：`settlement` 为 null 时 `<el-empty description="未发布结算" />`；否则用 `el-descriptions` 或简单卡片展示。

**style 改动：**
- 移除手写 input 样式，改用 Element Plus 组件默认样式 + CSS 变量覆盖。
- 页面底色用 `var(--bg)`，卡片用 `var(--surface)` + `1px solid var(--border)` + `border-radius: var(--r-lg)`，无阴影。

### 2.2 `apps/web/src/components/points/PointsBreakdown.vue`（重写）

- 移除手写 grid 布局。
- 改为 `el-table`（或 `el-descriptions`，二选一，推荐 `el-table` 因为数据是行式）：
  - 列：类别（A 类/B 类/C 类/D 类/总分）、分值。
  - 总分行高亮（用 `row-class-name` 或 `cell-class-name` 加 `--accent-soft` 背景）。
- props 不变：`a: number; b: number; c: number; d: number; total: number`。
- 数字右对齐，`font-variant-numeric: tabular-nums`。

### 2.3 `apps/web/src/components/points/PointsRateCard.vue`（重写）

- 改为两个 `el-card`（无阴影，`shadow="never"`）并排，或一个 `el-card` 内两个 `el-statistic`。
- props 不变：`aRate: number | null | undefined; aShare: number | null | undefined`。
- 格式化逻辑保留：null/undefined/NaN 显示「—」，否则 `toFixed(1) + '%'`。

### 2.4 `apps/web/src/components/points/FeedbackBadge.vue`（重写）

- 改为 `el-tag`：
  - `feedback === 'attention'` → `type="warning"`，文字「关注」。
  - `feedback === 'normal'` → `type="success"`，文字「正常」。
- props 不变：`feedback: 'normal' | 'attention'`。
- 不显示「异常」文案（现有测试断言保留）。

### 2.5 `apps/web/src/components/points/KpiCard.vue`（重写）

- 改为 `el-card`（`shadow="never"`）内 4 个 `el-statistic` 或自定义大数字布局。
- props 不变：`kpiRaw: number; kpiCapped: number; kpiScore: number; grade?: string`。
- 等级卡片用 `--accent-soft` 背景 + `--accent` 文字。

### 2.6 `apps/web/src/components/points/CrossMonthLines.vue`（重写）

- 移除手写 table + `BaseEmpty`。
- 改为 `el-table`：
  - 列：任务编号、任务标题、月份、预分、尾款、状态。
  - 状态列用 `el-tag`：`settled` 为 true → `type="success"` 文字「已结算」；false → `type="info"` 文字「待结算」。
  - 空数据：`el-table` 的 `empty-text="暂无跨月任务"` 或外层 `el-empty`。
- props 不变：`items: CrossMonthItem[]`。
- `formatPoints` 保留（`Number(Number(value).toFixed(2))`）。

### 2.7 `apps/web/src/components/points/points.spec.ts`（更新）

- 保留全部现有 `describe`/`it` 名称与断言意图。
- mount 时 `global.plugins` 加 `ElementPlus`。
- 新增回溯用例（见第 7 节）。

---

## 3 现有代码原文摘录

### 3.1 `apps/web/src/api/points.ts`（原样摘录，出处：`apps/web/src/api/points.ts`）

```ts
import { get } from './client';

export interface RealtimeScore {
  settled: number;
  confirmed: number;
  pending: number;
  estimatedMax: number;
  estimatedTotal: number;
}

export interface CrossMonthItem {
  taskNo: string;
  title: string;
  month: string;
  prepaidPoints: number;
  tailPoints: number;
  settled: boolean;
}

export interface MyPoints {
  a: number;
  b: number;
  c: number;
  d: number;
  total: number;
  aRate: number | null;
  aShare: number | null;
  feedback: string;
  planCaps: { a: number; b: number; c: number; d: number };
  realtime: RealtimeScore;
  kpiRaw?: number;
  kpiCapped?: number;
  kpiScore?: number;
  grade?: string;
  crossMonthItems?: CrossMonthItem[];
}

export interface MySettlementRow {
  userId: number;
  aPoints: number;
  bPoints: number;
  cPoints: number;
  dPoints: number;
  totalPoints: number;
  aRate: number;
  aShare: number;
  feedback: string;
  kpiRaw: number;
  kpiCapped: number;
  kpiScore: number;
  ruleVersionNo: string;
}

interface PointsSummaryResponse {
  aPoints: number;
  bPoints: number;
  cPoints: number;
  dPoints: number;
  totalPoints: number;
  aCompletionRate: number;
  aShare: number;
  feedback: string;
  planCaps: { a: number; b: number; c: number; d: number };
  realtime: Omit<RealtimeScore, 'estimatedTotal'>;
  kpi?: { raw: number; capped: number; score: number } | null;
  crossMonthItems?: CrossMonthItem[];
}

function currentMonth(): string {
  return new Date().toISOString().slice(0, 7);
}

export async function getMyPoints(month?: string): Promise<MyPoints> {
  const response = await get<PointsSummaryResponse>('/points/summary', {
    query: { month: month ?? currentMonth() },
  });
  const realtime = response.realtime;
  return {
    a: response.aPoints,
    b: response.bPoints,
    c: response.cPoints,
    d: response.dPoints,
    total: response.totalPoints,
    aRate: response.aCompletionRate,
    aShare: response.aShare,
    feedback: response.feedback,
    planCaps: response.planCaps,
    realtime: {
      ...realtime,
      estimatedTotal:
        realtime.settled +
        realtime.confirmed +
        realtime.pending +
        realtime.estimatedMax,
    },
    ...(response.kpi
      ? {
          kpiRaw: response.kpi.raw,
          kpiCapped: response.kpi.capped,
          kpiScore: response.kpi.score,
        }
      : {}),
    crossMonthItems: response.crossMonthItems ?? [],
  };
}

interface SettlementRowApi {
  user_id: number;
  a_points: number;
  b_points: number;
  c_points: number;
  d_points: number;
  total_points: number;
  a_rate: number;
  a_share: number;
  feedback: string;
  kpi_raw: number;
  kpi_capped: number;
  kpi_score: number;
  rule_version_no: string;
}

export async function getMySettlement(
  month: string,
): Promise<MySettlementRow | null> {
  try {
    const row = await get<SettlementRowApi | null>('/settlement/me', {
      query: { month },
    });
    if (!row) return null;
    return {
      userId: row.user_id,
      aPoints: Number(row.a_points),
      bPoints: Number(row.b_points),
      cPoints: Number(row.c_points),
      dPoints: Number(row.d_points),
      totalPoints: Number(row.total_points),
      aRate: Number(row.a_rate),
      aShare: Number(row.a_share),
      feedback: row.feedback,
      kpiRaw: Number(row.kpi_raw),
      kpiCapped: Number(row.kpi_capped),
      kpiScore: Number(row.kpi_score),
      ruleVersionNo: row.rule_version_no,
    };
  } catch {
    return null;
  }
}
```

### 3.2 `apps/web/src/api/period.ts`（原样摘录，出处：`apps/web/src/api/period.ts`）

```ts
import { ApiError, get, post } from './client';

export interface PeriodInfo {
  id: number;
  month: string;
  status: string;
}

export interface PeriodCreateResult extends PeriodInfo {
  created: boolean;
}

export async function getPeriodByMonth(
  month: string,
): Promise<PeriodInfo | null> {
  try {
    return await get<PeriodInfo>(`/periods/${encodeURIComponent(month)}`);
  } catch (cause) {
    if (cause instanceof ApiError && cause.status === 404) {
      return null;
    }
    throw cause;
  }
}

export function ensurePeriod(month: string): Promise<PeriodCreateResult> {
  return post('/periods', { body: { month } });
}
```

### 3.3 现有 `MyPointsView.vue` 的 script 关键逻辑（原样摘录，出处：`apps/web/src/views/MyPointsView.vue`）

```ts
const month = ref(new Date().toISOString().slice(0, 7));
const points = ref<MyPoints | null>(null);
const settlement = ref<MySettlementRow | null>(null);
const loading = ref(true);
const error = ref('');

const hasData = computed(() => points.value !== null);

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载积分失败，请稍后重试';
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    const [pointsData, settlementData] = await Promise.all([
      getMyPoints(month.value).catch((cause: unknown) => {
        if (cause instanceof ApiError && cause.status === 404) {
          return null;
        }
        throw cause;
      }),
      getMySettlement(month.value),
    ]);
    points.value = pointsData;
    settlement.value = settlementData;
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    loading.value = false;
  }
}

onMounted(load);
```

### 3.4 现有组件 props（原样摘录，出处：各组件文件）

**PointsBreakdown.vue：**
```ts
const props = defineProps<{
  a: number;
  b: number;
  c: number;
  d: number;
  total: number;
}>();
```

**PointsRateCard.vue：**
```ts
const props = defineProps<{
  aRate: number | null | undefined;
  aShare: number | null | undefined;
}>();
```

**FeedbackBadge.vue：**
```ts
const props = defineProps<{
  feedback: 'normal' | 'attention';
}>();
```

**KpiCard.vue：**
```ts
const props = defineProps<{
  kpiRaw: number;
  kpiCapped: number;
  kpiScore: number;
  grade?: string;
}>();
```

**CrossMonthLines.vue：**
```ts
defineProps<{
  items: CrossMonthItem[];
}>();
```

### 3.5 现有测试用例名称（原样摘录，出处：`apps/web/src/components/points/points.spec.ts`）

```
describe('points breakdown')
  it('展示 A/B/C/D 与总分')

describe('points xm lines')
  it('显示预分、尾款与结算状态')

describe('feedback badge')
  it('两档文案为正常与关注，不含异常')

describe('kpi card')
  it('显示 KPI 三数与等级')

describe('points rate card')
  it('百分比保留 1 位小数')
```

---

## 4 页面与交互定义

### 4.1 页面结构（从上到下）

1. **页头**：标题「我的积分与结算」+ 副标题「过程参考，以结算为准」+ 右侧 `el-date-picker(type="month")`。
2. **反馈区块**：`el-tag` 显示「正常」或「关注」。
3. **积分构成**：`PointsBreakdown`（el-table）。
4. **A 完成率/占比**：`PointsRateCard`（el-card + el-statistic）。
5. **KPI 卡片**：`KpiCard`（el-card 无阴影大数字）。
6. **跨月任务明细**：`CrossMonthLines`（el-table）。
7. **结算结果**：`settlement` 为 null 时 `el-empty`；否则展示总分、A 完成率、A 占比、规则版本。

### 4.2 四态判断条件与先后顺序

| 状态 | 判断条件 | 渲染 |
|---|---|---|
| 加载中 | `loading === true \|\| searchingDefault === true` | `<el-skeleton :rows="6" animated />` |
| 错误 | `error !== ''` | `<el-alert type="error" :title="error" show-icon />` + `<el-button type="primary" @click="load">重试</el-button>` |
| 空 | `points === null`（且无错误、非加载中） | `<el-empty description="该月份暂无积分数据，请选择其他月份" />` |
| 有数据 | `points !== null` | 渲染各区块 |

**判断顺序：** 先判断 `loading || searchingDefault`，再判断 `error`，再判断 `points === null`，最后渲染数据。

### 4.3 按钮清单

| 按钮 | 位置 | 文案 | 何时显示 | 点击后行为 | 成功提示 | 失败提示 |
|---|---|---|---|---|---|---|
| 重试 | 错误态下方 | 重试 | 仅 `error !== ''` 时 | 重新执行 `load()` | 无（数据加载成功后自动切换） | `el-alert` 显示错误信息 |
| 月份选择 | 页头右侧 | 当前月份（如 `2026-12`） | 始终显示 | 弹出月份选择器 | 无 | 无 |

### 4.4 月份选择交互

- 使用 `el-date-picker`：
  - `type="month"`
  - `v-model="month"`
  - `@change="handleMonthChange"`
  - `format="YYYY-MM"`
  - `value-format="YYYY-MM"`
  - `clearable`
  - `placeholder="选择月份"`
- 用户选择月份后：`selectedMonth` 记录该值，`month` 更新，执行 `load()`。
- 用户清空月份（点 clear）：`selectedMonth = ''`，重新执行默认月份查找 + 加载。
- 用户手动选月份后，不再自动切换（即 `selectedMonth !== ''` 时，`onMounted` 的回溯逻辑不覆盖用户选择）。

---

## 5 权限矩阵

| 区块/按钮 | 销售 | 工程师 | 组长 | 经理 | BOSS |
|---|---|---|---|---|---|
| 整个页面 | 不显示（路由层控制） | 显示 | 显示 | 显示 | 显示 |
| 月份选择器 | — | 显示 | 显示 | 显示 | 显示 |
| 重试按钮 | — | 显示 | 显示 | 显示 | 显示 |
| 反馈区块 | — | 显示 | 显示 | 显示 | 显示 |
| 积分构成 | — | 显示 | 显示 | 显示 | 显示 |
| A 完成率/占比 | — | 显示 | 显示 | 显示 | 显示 |
| KPI 卡片 | — | 显示 | 显示 | 显示 | 显示 |
| 跨月明细 | — | 显示 | 显示 | 显示 | 显示 |
| 结算结果 | — | 显示 | 显示 | 显示 | 显示 |

**说明：** 销售看不到此页是现有路由规则，本页不额外处理。所有角色看到的数据都是「我的」数据（后端按当前登录用户返回），无数据范围差异。

---

## 6 业务规则与边界情况

### 6.1 默认月份回溯算法

**函数签名：**
```ts
async function findLatestMonthWithData(): Promise<string>
```

**算法：**
1. 取当前月份 `current`（格式 `YYYY-MM`，用 `new Date().toISOString().slice(0, 7)`）。
2. 从 `current` 开始，向前回溯最多 12 个月（含当月）。
3. 对每个月 `m`：
   - 调用 `getMyPoints(m)`。
   - 如果成功返回（不抛错），返回 `m`。
   - 如果抛 `ApiError` 且 `status === 404`，继续回溯下一个月。
   - 如果抛其他错误，停止回溯，抛出该错误（由调用方处理）。
4. 如果 12 个月全部无数据（全部 404），返回 `current`（当月）。

**月份递减函数：**
```ts
function prevMonth(month: string): string {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(y, m - 2, 1); // m-2 因为 Date 月份从 0 开始，且要减 1 个月
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}
```

**算例 1：**
- 当前月份：`2026-12`
- `getMyPoints('2026-12')` → 404
- `getMyPoints('2026-11')` → 404
- `getMyPoints('2026-10')` → 成功返回数据
- 结果：返回 `'2026-10'`

**算例 2：**
- 当前月份：`2026-12`
- `getMyPoints('2026-12')` 到 `getMyPoints('2026-01')` 全部 404
- 结果：返回 `'2026-12'`（当月），页面显示空状态

**算例 3（跨年）：**
- 当前月份：`2026-02`
- `getMyPoints('2026-02')` → 404
- `getMyPoints('2026-01')` → 404
- `getMyPoints('2025-12')` → 成功
- 结果：返回 `'2025-12'`

### 6.2 边界情况

| 情况 | 处理 |
|---|---|
| 回溯中某月返回非 404 错误（如 500） | 停止回溯，`error` 显示错误信息，页面显示错误态 + 重试 |
| 用户手动选月份后刷新页面 | `selectedMonth` 重置为空，重新执行回溯（不保留用户选择，因为未持久化） |
| 用户清空月份选择 | 重新执行回溯 |
| `getMySettlement` 返回 null | 结算结果区块显示 `el-empty description="未发布结算"` |
| `points.crossMonthItems` 为空数组 | 跨月明细显示 `el-empty description="暂无跨月任务"` |
| `points.kpiRaw` 为 undefined | KPI 卡片不渲染（`v-if="points.kpiRaw !== undefined"`） |
| `points.aRate` / `aShare` 为 null | 显示「—」 |
| `points.feedback` 不是 `'attention'` | 显示「正常」（现有逻辑：`points.feedback === 'attention' ? 'attention' : 'normal'`） |

---

## 7 必须新增或更新的测试用例清单

### 7.1 保留的现有用例（名称不变，断言意图不变）

```
describe('points breakdown')
  it('展示 A/B/C/D 与总分')

describe('points xm lines')
  it('显示预分、尾款与结算状态')

describe('feedback badge')
  it('两档文案为正常与关注，不含异常')

describe('kpi card')
  it('显示 KPI 三数与等级')

describe('points rate card')
  it('百分比保留 1 位小数')
```

**更新点：** 所有 mount 调用加 `global.plugins: [ElementPlus]`（`import ElementPlus from 'element-plus'`）。

### 7.2 新增用例

```
describe('my points view default month')
  it('默认显示最近一个有数据的月份')
    前置：vi.mock('@/api/points')，getMyPoints 对 '2026-12' 和 '2026-11' 抛 ApiError(404)，对 '2026-10' 返回 mock 数据；getMySettlement 返回 null。
    触发：mount(MyPointsView, { global: { plugins: [ElementPlus] } })，await flushPromises()。
    断言：getMyPoints 被调用 3 次（'2026-12'、'2026-11'、'2026-10'）；页面显示 '2026-10' 的数据。

  it('全部无数据时显示当月空状态')
    前置：vi.mock('@/api/points')，getMyPoints 对 12 个月全部抛 ApiError(404)；getMySettlement 返回 null。
    触发：mount(MyPointsView, { global: { plugins: [ElementPlus] } })，await flushPromises()。
    断言：getMyPoints 被调用 12 次；页面显示 el-empty（description 包含「暂无积分数据」）。

  it('用户手动选月份后不再自动切换')
    前置：vi.mock('@/api/points')，getMyPoints 对 '2026-12' 抛 404，对 '2026-10' 返回 mock 数据；getMySettlement 返回 null。
    触发：mount 后 await flushPromises()（此时默认月份为 '2026-10'）；然后通过 el-date-picker 的 input 设置值为 '2026-09' 并 trigger('change')；await flushPromises()。
    断言：getMyPoints 被调用 '2026-09'；页面显示 '2026-09' 的数据；不再调用回溯逻辑。
```

**注意：** `el-date-picker` 在 jsdom 中测试时，直接操作内部 input 元素：`wrapper.find('.el-date-editor input').setValue('2026-09')` 然后 `trigger('change')`。如果组件监听的是 `update:modelValue`，需要确认触发方式；建议在组件中 `@change` 处理，测试中用 `trigger('change')`。

---

## 8 明确不准动的地方

- `apps/web/src/api/` 目录下所有文件（`points.ts`、`period.ts`、`client.ts` 等）。
- `SettlementView` 及 settlement 相关组件。
- `router` 目录。
- `stores` 目录。
- `components/base/` 下的手写组件文件（`BaseEmpty.vue`、`BaseError.vue`、`BaseLoading.vue` 等）——本页迁移后不再引用它们，但文件本身不删，别的页面还在用。
- 后端接口、请求参数、返回字段一律不变。
- 不新增后端接口。

---

## 9 DoD（每条可直接对照代码或命令判定）

1. `MyPointsView.vue` 中不再 import `BaseEmpty`、`BaseError`、`BaseLoading`。
2. `MyPointsView.vue` 中使用 `el-date-picker`（`type="month"`）替代手写 `<input type="month">`。
3. `MyPointsView.vue` 中存在 `findLatestMonthWithData` 函数，签名与第 6.1 节一致。
4. `MyPointsView.vue` 中存在 `handleMonthChange` 函数，处理用户手动选月份和清空两种情况。
5. `MyPointsView.vue` 中四态渲染顺序为：`loading || searchingDefault` → `error` → `points === null` → 数据。
6. `MyPointsView.vue` 中使用 `el-skeleton`、`el-empty`、`el-alert`、`el-button` 实现四态。
7. `FeedbackBadge.vue` 使用 `el-tag`，`attention` → `type="warning"` 文字「关注」，`normal` → `type="success"` 文字「正常」。
8. `PointsBreakdown.vue` 使用 `el-table` 或 `el-descriptions`，props 不变。
9. `PointsRateCard.vue` 使用 `el-card`（`shadow="never"`）或 `el-statistic`，props 不变，格式化逻辑保留。
10. `KpiCard.vue` 使用 `el-card`（`shadow="never"`），props 不变。
11. `CrossMonthLines.vue` 使用 `el-table`，状态列用 `el-tag`，props 不变。
12. `points.spec.ts` 中所有现有 `describe`/`it` 名称不变，断言意图不变；所有 mount 加 `global.plugins: [ElementPlus]`。
13. `points.spec.ts` 中新增第 7.2 节的 3 个用例，名称与断言要点一致。
14. 运行 `pnpm --filter web test points.spec.ts` 全部通过，无 skip/only/todo。
15. 页面中不出现硬编码色值（如 `#fff`、`#000`），颜色只用 CSS 变量。
16. 页面中不出现 `window.prompt` / `window.confirm` / `window.alert`。
17. 页面中不直接 `fetch`，所有 HTTP 走 `api/*.ts`。
18. 页面中不 import `components/base` 或 `components/form` 下的手写组件。
19. 销售角色访问此页时路由层拦截（现有规则，本页不额外处理，但需确认路由配置未改动）。
20. 浏览器中 5 个角色（张三 demo_boss、许国栋 hw_manager、林建华 hw_leader1、郑雅琴 hw_eng5、何晓琳 hw_sales）截图：销售看不到此页，其余 4 个角色页面正常渲染，无错位、遮挡、空白、文字溢出。