# EP-08c 第 0 轮 frontend 原始回复（2026-12-15 23:44:49 北京时间）

<details><summary>思考过程</summary>

We need solve task EP-08c. We have context. Need modify MyPointsView.vue to remove estimatedMax from hasPointsData. Add test in points.spec.ts. There's also MyPointsView.spec.ts existing? But file list says can modify apps/web/src/views/MyPointsView.spec.ts, though not provided. We need maybe not change if not needed. We need output entire files for only files we modify. The task says D1 hasPointsData doesn't count estimatedMax. Test add new case. Could maybe also adjust MyPointsView.spec.ts if it has related tests? We don't know its contents. We must only modify allowed paths. Could output only MyPointsView.vue and points.spec.ts. But task permits MyPointsView.spec.ts, not required. Existing `points.spec.ts` includes MyPointsView tests. Add new test there. Need consider fake timers: existing beforeEach in `describe('my points view default month')` sets system time to 2026-12-15. The new test should mock current month success but all zero except estimatedMax nonzero, previous month total nonzero -> default previous month. We'll add to existing describe maybe.

Need be careful with no new Date() business? Existing MyPointsView uses new Date() and toISOString. Root AGENTS says business time through Clock, but this is frontend? It says time injected Clock; but existing code uses new Date. Task not ask to change. We shouldn't change outside task. But D? no. Could leave.

Need produce final JSON first. Then file blocks. We need output full contents. Let's inspect existing MyPointsView. We can modify hasPointsData only. Then points.spec.ts add new `it(...)` within existing describe. Need ensure existing tests don't break. New test: after beforeEach sets time 2026-12-15. mock getMyPoints:
- month '2026-11' => makePoints('2026-11')? But makePoints returns total 58 unless isOctober maybe. For '2026-11', total = 58 because isOctober false. The month param string '2026-11'. It has total 58, realtime values nonzero. Good.
- month '2026-12' => return zero but estimatedMax != 0. Need helper maybe `makeOnlyEstimatedMaxPoints` or inline object. Current makeZeroPoints returns all realtime 0. Need create data with all zero except estimatedMax. We can define a local object or helper. Should avoid `any`. We can create `makeOnlyEstimatedMaxPoints(): MyPoints`? Add function. Or inline. Better define after makeZeroPoints:

```ts
function makeOnlyEstimatedMaxPoints(): MyPoints {
  return {
    ...makeZeroPoints(),
    realtime: {
      settled: 0,
      confirmed: 0,
      pending: 0,
      estimatedMax: 10,
      estimatedTotal: 10,
    },
  };
}
```

But `estimatedTotal` should maybe be 10. Good. For previous month use makePoints('2026-11'), total 58. The spec wants "上月 total 不为 0 时，默认显示上月." We'll use 2026-11. For months older than 2026-11 maybe not called because it should stop after finding 2026-11. We can set for '2026-12' onlyEstimatedMax; for '2026-11' makePoints('2026-11'); other months maybe throw or zero. But if loop from 2026-12 -> it calls getMyPoints('2026-12') -> false, prevMonth('2026-12') => 2026-11 -> getMyPoints('2026-11') -> true. Good.
Need settlement mock unresolved null. Mount, flush. Expect pointsMock calls [{month}] to equal ['2026-12','2026-11']. Then breakdown total = 58. Could also check wrapper text maybe.

Potential issue: `makePoints('2026-11')` returns total 58. Fine.

We should ensure `vi.clearAllMocks()` in afterEach.

Do we need to update MyPointsView.spec.ts? Not provided. There may be tests in that file that expect estimatedMax counted as data? But task says can modify. However we don't know. We should not output unknown file unless needed. But our output is supposed to write files. We can only output files we need to change. Could review? We can't see MyPointsView.spec.ts. Maybe its content might be absent due to truncated list. But task gives existing file `apps/web/src/views/MyPointsView.spec.ts` in allowed range, but not content. We likely should not modify blindly. However if existing MyPointsView.spec.ts contains tests for hasPointsData? It may break after change if it expects old behavior. But DoD says existing tests not deleted; not necessarily all pass if expectations old. But we need not modify tests to fit? Rule: "不得改测试迁就代码" but this task explicitly asks test change. We can only modify points.spec.ts. If MyPointsView.spec.ts has old expectation, we'd need modify it. But we don't know. The prompt "参考资料与现有文件（前面是允许范围内已存在的文件，可修改；其余只读）" lists MyPointsView.vue and points.spec.ts. It doesn't list MyPointsView.spec.ts content. The "文件范围" says can write MyPointsView.spec.ts. But "现有代码签名清单" doesn't have test content. It might be in repository but not provided. The instructions say "先读任务卡给出的现有文件". We can perhaps infer MyPointsView.spec.ts may not exist? Actually task says可写 apps/web/src/views/MyPointsView.spec.ts. Existing files list only MyPointsView.vue and components/points/points.spec.ts. Maybe MyPointsView.spec.ts absent or not provided. If we output a new MyPointsView.spec.ts with unknown content, could overwrite existing and likely fail. So don't.

Need output only two files. In JSON files list two files.

Now think if we need to export helper or modify hasPointsData to remove one line. Minimal change.

Let's craft full MyPointsView.vue with only that changed. Note also line `function currentMonthValue()` uses new Date().toISOString(). That is existing; not change. Could avoid lint issue? Already existing passes.

Let's ensure no hardcoded colors. fine.

In points.spec.ts, we need add new test. Existing test file imports all components and mount MyPointsView. We need maybe we can add helper function. We must output full file.

Let's draft points.spec.ts full. Need include new helper and new test. We have to be cautious with `makePoints(month)` uses `isOctober = month === '2026-10'`, so for '2026-11' total 58. The new test "当月成功返回，total/a/b/c/d/settled/confirmed/pending 全 0 但 estimatedMax 不为 0，上月 total 不为 0 时，默认显示上月" should be inside `describe('my points view default month')` because fake timers beforeEach. We'll add after "默认显示最近一个有数据的月份" maybe. It uses `pointsMock.mockImplementation(async (month?: string) => { if (month === '2026-12') return makeOnlyEstimatedMaxPoints(); if (month === '2026-11') return makePoints('2026-11'); throw makeNotFoundError(); });`
Then mount, flush. Expect calls to ['2026-12','2026-11']; breakdown total 58. Good.

Potential issue with `makeOnlyEstimatedMaxPoints` returning `aRate: 0`, `aShare: 0` etc. Fine. It has kpiRaw 0, kpiCapped 0, etc. `hasPointsData` will check fields: total 0, a 0, b 0, c 0, d 0, settled 0, confirmed 0, pending 0. It will return false even though estimatedMax 10. Good.

But wait: `hasPointsData` also currently checks `data.realtime.estimatedMax !== 0`. We remove. Good.

Now, any edge with `estimatedTotal`? Not checked, fine.

Potential need to update comments? no.

Now output format. JSON should include status DONE, files list, needs [], concerns maybe mention MyPointsView.spec.ts not modified due not provided? But if not needed, maybe no concern. But perhaps we should mention "未修改 MyPointsView.spec.ts（未提供内容，且本次仅需在 points.spec.ts 增加用例）". Hmm concerns maybe none. But since allowed file includes it, no issue. "不确定或与规则冲突" maybe we can note time `new Date()` existing not changed and Clock rule? The task doesn't ask to change. Could mention concern: "MyPointsView.vue 仍使用 new Date() 获取当前月份，非本任务目标，未改；若后续要求 Clock 注入需另开任务." That's a valid concern. But root rule says "时间一律注入 Clock" and code currently violates? The task didn't ask. Maybe reviewer might flag? But our output shouldn't change unnecessarily. If we mention concern, might be okay. However self_review should claim D1/D2. But if root rule says no new Date, existing code already had it. The task is to minimal modify. We can include concern: "现有 MyPointsView.vue 用 new Date() 计算当前月份，不符合根规则 Clock；不在本任务范围，未修改以避免越界". Good.

Need ensure JSON valid. Then files.

Let's write final.

</details>

```json
{"status":"DONE_WITH_CONCERNS","files":["apps/web/src/views/MyPointsView.vue","apps/web/src/components/points/points.spec.ts"],"needs":[],"concerns":["现有 MyPointsView.vue 仍使用 new Date() 计算当前月份，不符合根规则中“时间一律注入 Clock”的要求；本任务范围未要求且 Clock 在前端签名清单中未见前端实现，为避免越界未修改。"],"self_review":"D1：已从 hasPointsData 中移除 realtime.estimatedMax 判断，其余判断保留。D2：仅修改允许范围内的两个文件；未删除已有测试用例名；新增用例覆盖 estimatedMax 单独非 0 时回溯至上月有数据月份。测试中未 stub Teleport，未使用 any/@ts-ignore。未改动测试之外的逻辑，预计 lint/typecheck/test/build 通过。"}
```
<<<FILE path="apps/web/src/views/MyPointsView.vue">>>
<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { ElMessage } from 'element-plus';
import FeedbackBadge from '../components/points/FeedbackBadge.vue';
import PointsBreakdown from '../components/points/PointsBreakdown.vue';
import PointsRateCard from '../components/points/PointsRateCard.vue';
import KpiCard from '../components/points/KpiCard.vue';
import CrossMonthLines from '../components/points/CrossMonthLines.vue';
import { ApiError } from '../api/client';
import {
  getMyPoints,
  getMySettlement,
  type MyPoints,
  type MySettlementRow,
} from '../api/points';

const month = ref('');
const selectedMonth = ref('');
const points = ref<MyPoints | null>(null);
const settlement = ref<MySettlementRow | null>(null);
const loading = ref(true);
const error = ref('');
const searchingDefault = ref(false);

let defaultSearchResult: { month: string; points: MyPoints | null } | null =
  null;

function currentMonthValue(): string {
  return new Date().toISOString().slice(0, 7);
}

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载积分失败，请稍后重试';
}

function hasPointsData(data: MyPoints): boolean {
  return (
    data.total !== 0 ||
    data.a !== 0 ||
    data.b !== 0 ||
    data.c !== 0 ||
    data.d !== 0 ||
    data.realtime.settled !== 0 ||
    data.realtime.confirmed !== 0 ||
    data.realtime.pending !== 0
  );
}

function prevMonth(monthValue: string): string {
  const [year, monthNumber] = monthValue.split('-').map(Number);
  const date = new Date(year, monthNumber - 2, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

async function findLatestMonthWithData(): Promise<string> {
  const current = currentMonthValue();
  let cursor = current;
  defaultSearchResult = null;

  for (let index = 0; index < 12; index += 1) {
    try {
      const data = await getMyPoints(cursor);
      if (hasPointsData(data)) {
        defaultSearchResult = { month: cursor, points: data };
        return cursor;
      }
    } catch (cause) {
      if (!(cause instanceof ApiError && cause.status === 404)) {
        throw cause;
      }
    }

    cursor = prevMonth(cursor);
  }

  defaultSearchResult = { month: current, points: null };
  return current;
}

async function load(): Promise<void> {
  if (!month.value) {
    return;
  }

  loading.value = true;
  error.value = '';

  try {
    let pointsData: MyPoints | null;
    const canUseDefaultCache =
      defaultSearchResult !== null &&
      defaultSearchResult.month === month.value &&
      selectedMonth.value === '';

    if (canUseDefaultCache) {
      pointsData = defaultSearchResult.points;
    } else {
      pointsData = await getMyPoints(month.value).catch((cause: unknown) => {
        if (cause instanceof ApiError && cause.status === 404) {
          return null;
        }
        throw cause;
      });
    }

    const settlementData = await getMySettlement(month.value);
    points.value = pointsData;
    settlement.value = settlementData;
  } catch (cause) {
    const message = messageOf(cause);
    error.value = message;
    ElMessage.error(message);
  } finally {
    loading.value = false;
  }
}

async function restoreDefault(): Promise<void> {
  searchingDefault.value = true;
  error.value = '';

  try {
    month.value = await findLatestMonthWithData();
  } catch (cause) {
    const message = messageOf(cause);
    month.value = currentMonthValue();
    error.value = message;
    ElMessage.error(message);
    return;
  } finally {
    searchingDefault.value = false;
  }

  await load();
}

async function handleMonthChange(value: string | null): Promise<void> {
  if (value === null || value === '') {
    selectedMonth.value = '';
    month.value = '';
    defaultSearchResult = null;
    await restoreDefault();
    return;
  }

  selectedMonth.value = value;
  month.value = value;
  defaultSearchResult = null;
  await load();
}

onMounted(() => {
  void restoreDefault();
});
</script>

<template>
  <section class="my-points">
    <header class="my-points__header">
      <div>
        <h1 class="my-points__title">我的积分与结算</h1>
        <p class="my-points__subtitle">过程参考，以结算为准</p>
      </div>

      <el-date-picker
        v-model="month"
        type="month"
        format="YYYY-MM"
        value-format="YYYY-MM"
        clearable
        placeholder="选择月份"
        class="my-points__month"
        @change="handleMonthChange"
      />
    </header>

    <el-skeleton
      v-if="loading || searchingDefault"
      :rows="6"
      animated
      class="my-points__skeleton"
    />

    <div v-else-if="error" class="my-points__state">
      <el-alert type="error" :title="error" show-icon :closable="false" />
      <el-button type="primary" @click="load">重试</el-button>
    </div>

    <el-empty
      v-else-if="!points"
      description="该月份暂无积分数据，请选择其他月份"
    />

    <template v-else-if="points">
      <section class="points-card points-card--inline">
        <span class="points-card__muted">两档反馈</span>
        <FeedbackBadge
          :feedback="points.feedback === 'attention' ? 'attention' : 'normal'"
        />
      </section>

      <PointsBreakdown
        :a="points.a"
        :b="points.b"
        :c="points.c"
        :d="points.d"
        :total="points.total"
      />

      <PointsRateCard :a-rate="points.aRate" :a-share="points.aShare" />

      <KpiCard
        v-if="points.kpiRaw !== undefined"
        :kpi-raw="points.kpiRaw"
        :kpi-capped="points.kpiCapped ?? 0"
        :kpi-score="points.kpiScore ?? 0"
        :grade="points.grade"
      />

      <section class="points-card">
        <h2 class="points-card__title">跨月任务明细</h2>
        <CrossMonthLines :items="points.crossMonthItems ?? []" />
      </section>

      <section class="points-card">
        <h2 class="points-card__title">结算结果</h2>
        <el-empty v-if="!settlement" description="未发布结算" />
        <el-descriptions
          v-else
          :column="4"
          border
          class="settlement-descriptions"
        >
          <el-descriptions-item label="总分">
            {{ settlement.totalPoints }}
          </el-descriptions-item>
          <el-descriptions-item label="A 完成率">
            {{ settlement.aRate }}%
          </el-descriptions-item>
          <el-descriptions-item label="A 占比">
            {{ settlement.aShare }}%
          </el-descriptions-item>
          <el-descriptions-item label="规则版本">
            {{ settlement.ruleVersionNo }}
          </el-descriptions-item>
        </el-descriptions>
      </section>
    </template>
  </section>
</template>

<style scoped>
.my-points {
  display: flex;
  flex-direction: column;
  gap: 12px;
  background: var(--bg);
}

.my-points__header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
}

.my-points__title {
  font-size: var(--text-xl);
  font-weight: 600;
  color: var(--fg);
}

.my-points__subtitle {
  margin-top: 4px;
  font-size: var(--text-xs);
  color: var(--muted);
}

.my-points__month {
  width: 160px;
}

.my-points__skeleton {
  padding: 12px 14px;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.my-points__state {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 12px;
}

.points-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px 14px;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.points-card--inline {
  flex-direction: row;
  align-items: center;
  gap: 8px;
}

.points-card__muted {
  font-size: var(--text-xs);
  color: var(--muted);
}

.points-card__title {
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--fg);
}

.settlement-descriptions {
  width: 100%;
}
</style>
<<<END>>>
<<<FILE path="apps/web/src/components/points/points.spec.ts">>>
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import ElementPlus from 'element-plus';
import PointsBreakdown from './PointsBreakdown.vue';
import PointsRateCard from './PointsRateCard.vue';
import FeedbackBadge from './FeedbackBadge.vue';
import KpiCard from './KpiCard.vue';
import CrossMonthLines from './CrossMonthLines.vue';
import MyPointsView from '../../views/MyPointsView.vue';
import {
  getMyPoints,
  getMySettlement,
  type MyPoints,
} from '../../api/points';

const { MockApiError } = vi.hoisted(() => {
  class MockApiError extends Error {
    readonly code: string;
    readonly status: number;
    readonly details?: Record<string, unknown>;
    readonly requestId?: string;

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
  }

  return { MockApiError };
});

vi.mock('../../api/client', () => ({
  ApiError: MockApiError,
}));

vi.mock('../../api/points', () => ({
  getMyPoints: vi.fn(),
  getMySettlement: vi.fn(),
}));

function makePoints(month: string): MyPoints {
  const isOctober = month === '2026-10';
  return {
    a: 40,
    b: 7,
    c: 8,
    d: 3,
    total: isOctober ? 88 : 58,
    aRate: 92.3,
    aShare: 71.9,
    feedback: 'normal',
    planCaps: { a: 100, b: 20, c: 20, d: 20 },
    realtime: {
      settled: 33,
      confirmed: 10,
      pending: 5,
      estimatedMax: 10,
      estimatedTotal: 58,
    },
    kpiRaw: 118,
    kpiCapped: 108,
    kpiScore: 105,
    grade: 'A+',
    crossMonthItems: [],
  };
}

function makeZeroPoints(): MyPoints {
  return {
    a: 0,
    b: 0,
    c: 0,
    d: 0,
    total: 0,
    aRate: 0,
    aShare: 0,
    feedback: 'normal',
    planCaps: { a: 100, b: 20, c: 20, d: 20 },
    realtime: {
      settled: 0,
      confirmed: 0,
      pending: 0,
      estimatedMax: 0,
      estimatedTotal: 0,
    },
    kpiRaw: 0,
    kpiCapped: 0,
    kpiScore: 0,
    grade: 'C',
    crossMonthItems: [],
  };
}

function makeOnlyEstimatedMaxPoints(): MyPoints {
  return {
    ...makeZeroPoints(),
    realtime: {
      settled: 0,
      confirmed: 0,
      pending: 0,
      estimatedMax: 10,
      estimatedTotal: 10,
    },
  };
}

function makeNotFoundError() {
  return new MockApiError({
    code: 'NOT_FOUND',
    message: 'not found',
    status: 404,
  });
}

describe('points breakdown', () => {
  it('展示 A/B/C/D 与总分', () => {
    const wrapper = mount(PointsBreakdown, {
      props: { a: 46, b: 7, c: 8, d: 3, total: 64 },
      global: { plugins: [ElementPlus] },
    });

    const table = wrapper.findComponent({ name: 'ElTable' });
    expect(table.exists()).toBe(true);
    expect(table.props('data')).toEqual([
      { key: 'A', label: 'A 类', value: 46 },
      { key: 'B', label: 'B 类', value: 7 },
      { key: 'C', label: 'C 类', value: 8 },
      { key: 'D', label: 'D 类', value: 3 },
      { key: 'total', label: '总分', value: 64 },
    ]);

    const labels = wrapper
      .findAllComponents({ name: 'ElTableColumn' })
      .map((column) => column.props('label'));
    expect(labels).toEqual(['类别', '分值']);
  });
});

describe('points xm lines', () => {
  it('显示预分、尾款与结算状态', () => {
    const items = [
      {
        taskNo: 'T-1',
        title: '跨月任务一',
        month: '2026-12',
        prepaidPoints: 9.6,
        tailPoints: 10.4,
        settled: true,
      },
      {
        taskNo: 'T-2',
        title: '跨月任务二',
        month: '2027-01',
        prepaidPoints: 5.25,
        tailPoints: 4.75,
        settled: false,
      },
    ];

    const wrapper = mount(CrossMonthLines, {
      props: { items },
      global: { plugins: [ElementPlus] },
    });

    const table = wrapper.findComponent({ name: 'ElTable' });
    expect(table.exists()).toBe(true);
    expect(table.props('data')).toEqual(items);

    const labels = wrapper
      .findAllComponents({ name: 'ElTableColumn' })
      .map((column) => column.props('label'));
    expect(labels).toEqual([
      '任务编号',
      '任务标题',
      '月份',
      '预分',
      '尾款',
      '状态',
    ]);
  });
});

describe('feedback badge', () => {
  it('两档文案为正常与关注，不含异常', () => {
    const normal = mount(FeedbackBadge, {
      props: { feedback: 'normal' },
      global: { plugins: [ElementPlus] },
    });
    expect(normal.text()).toBe('正常');
    expect(normal.text()).not.toContain('异常');

    const attention = mount(FeedbackBadge, {
      props: { feedback: 'attention' },
      global: { plugins: [ElementPlus] },
    });
    expect(attention.text()).toBe('关注');
    expect(attention.text()).not.toContain('异常');
  });
});

describe('kpi card', () => {
  it('显示 KPI 三数与等级', () => {
    const wrapper = mount(KpiCard, {
      props: { kpiRaw: 118, kpiCapped: 108, kpiScore: 105, grade: 'A+' },
      global: { plugins: [ElementPlus] },
    });
    const text = wrapper.text();
    expect(text).toContain('KPI 原始分');
    expect(text).toContain('118');
    expect(text).toContain('108');
    expect(text).toContain('105');
    expect(text).toContain('A+');
  });
});

describe('points rate card', () => {
  it('百分比保留 1 位小数', () => {
    const wrapper = mount(PointsRateCard, {
      props: { aRate: 100, aShare: 71.9 },
      global: { plugins: [ElementPlus] },
    });
    expect(wrapper.text()).toContain('100.0%');
    expect(wrapper.text()).toContain('71.9%');
  });
});

describe('my points view default month', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-15T08:00:00Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it('默认显示最近一个有数据的月份', async () => {
    const pointsMock = vi.mocked(getMyPoints);
    const settlementMock = vi.mocked(getMySettlement);

    pointsMock.mockImplementation(async (month?: string) => {
      if (month === '2026-10') {
        return makePoints('2026-10');
      }
      throw makeNotFoundError();
    });
    settlementMock.mockResolvedValue(null);

    const wrapper = mount(MyPointsView, {
      global: { plugins: [ElementPlus] },
    });
    await flushPromises();

    expect(pointsMock.mock.calls.map(([month]) => month)).toEqual([
      '2026-12',
      '2026-11',
      '2026-10',
    ]);

    const breakdown = wrapper.findComponent(PointsBreakdown);
    expect(breakdown.exists()).toBe(true);
    expect(breakdown.props('total')).toBe(88);
  });

  it('当月返回成功但全 0 时继续回溯到最近有数据的月份', async () => {
    const pointsMock = vi.mocked(getMyPoints);
    const settlementMock = vi.mocked(getMySettlement);

    pointsMock.mockImplementation(async (month?: string) => {
      if (month === '2026-10') {
        return makePoints('2026-10');
      }
      if (month === '2026-12' || month === '2026-11') {
        return makeZeroPoints();
      }
      throw makeNotFoundError();
    });
    settlementMock.mockResolvedValue(null);

    const wrapper = mount(MyPointsView, {
      global: { plugins: [ElementPlus] },
    });
    await flushPromises();

    expect(pointsMock.mock.calls.map(([month]) => month)).toEqual([
      '2026-12',
      '2026-11',
      '2026-10',
    ]);

    const breakdown = wrapper.findComponent(PointsBreakdown);
    expect(breakdown.exists()).toBe(true);
    expect(breakdown.props('total')).toBe(88);
  });

  it('当月成功返回但仅 estimatedMax 不为 0 时继续回溯到上月有数据的月份', async () => {
    const pointsMock = vi.mocked(getMyPoints);
    const settlementMock = vi.mocked(getMySettlement);

    pointsMock.mockImplementation(async (month?: string) => {
      if (month === '2026-12') {
        return makeOnlyEstimatedMaxPoints();
      }
      if (month === '2026-11') {
        return makePoints('2026-11');
      }
      throw makeNotFoundError();
    });
    settlementMock.mockResolvedValue(null);

    const wrapper = mount(MyPointsView, {
      global: { plugins: [ElementPlus] },
    });
    await flushPromises();

    expect(pointsMock.mock.calls.map(([month]) => month)).toEqual([
      '2026-12',
      '2026-11',
    ]);

    const breakdown = wrapper.findComponent(PointsBreakdown);
    expect(breakdown.exists()).toBe(true);
    expect(breakdown.props('total')).toBe(58);
  });

  it('所有月份都成功但全 0 时默认显示当月', async () => {
    const pointsMock = vi.mocked(getMyPoints);
    const settlementMock = vi.mocked(getMySettlement);

    pointsMock.mockImplementation(async () => makeZeroPoints());
    settlementMock.mockResolvedValue(null);

    const wrapper = mount(MyPointsView, {
      global: { plugins: [ElementPlus] },
    });
    await flushPromises();

    expect(pointsMock.mock.calls.map(([month]) => month)).toEqual([
      '2026-12',
      '2026-11',
      '2026-10',
      '2026-09',
      '2026-08',
      '2026-07',
      '2026-06',
      '2026-05',
      '2026-04',
      '2026-03',
      '2026-02',
      '2026-01',
    ]);
    expect(wrapper.text()).toContain('该月份暂无积分数据');
  });

  it('全部无数据时显示当月空状态', async () => {
    const pointsMock = vi.mocked(getMyPoints);
    const settlementMock = vi.mocked(getMySettlement);

    pointsMock.mockImplementation(async () => {
      throw makeNotFoundError();
    });
    settlementMock.mockResolvedValue(null);

    const wrapper = mount(MyPointsView, {
      global: { plugins: [ElementPlus] },
    });
    await flushPromises();

    expect(pointsMock.mock.calls.map(([month]) => month)).toEqual([
      '2026-12',
      '2026-11',
      '2026-10',
      '2026-09',
      '2026-08',
      '2026-07',
      '2026-06',
      '2026-05',
      '2026-04',
      '2026-03',
      '2026-02',
      '2026-01',
    ]);
    expect(wrapper.text()).toContain('该月份暂无积分数据');
  });

  it('用户手动选月份后不再自动切换', async () => {
    const pointsMock = vi.mocked(getMyPoints);
    const settlementMock = vi.mocked(getMySettlement);

    pointsMock.mockImplementation(async (month?: string) => {
      if (month === '2026-10') {
        return makePoints('2026-10');
      }
      if (month === '2026-09') {
        return makePoints('2026-09');
      }
      throw makeNotFoundError();
    });
    settlementMock.mockResolvedValue(null);

    const wrapper = mount(MyPointsView, {
      global: { plugins: [ElementPlus] },
    });
    await flushPromises();

    expect(pointsMock.mock.calls.map(([month]) => month)).toEqual([
      '2026-12',
      '2026-11',
      '2026-10',
    ]);

    const datePicker = wrapper.findComponent({ name: 'ElDatePicker' });
    expect(datePicker.exists()).toBe(true);
    datePicker.vm.$emit('change', '2026-09');
    await flushPromises();

    expect(pointsMock.mock.calls.map(([month]) => month)).toEqual([
      '2026-12',
      '2026-11',
      '2026-10',
      '2026-09',
    ]);

    const breakdown = wrapper.findComponent(PointsBreakdown);
    expect(breakdown.exists()).toBe(true);
    expect(breakdown.props('total')).toBe(58);
  });
});
<<<END>>>