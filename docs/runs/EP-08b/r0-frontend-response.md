# EP-08b 第 0 轮 frontend 原始回复（2026-12-15 23:41:25 北京时间）

<details><summary>思考过程</summary>

We need modify allowed files per EP-08b. Need inspect current MyPointsView.vue and points.spec.ts given. Need make findLatestMonthWithData treat successful but zero data as no data and continue. Need add tests. Need ensure current tests existing updated maybe makePoints returns nonzero already so existing default recent data test passes. Need add two test cases. Need maintain existing test names. Need not stub Teleport. Need likely import type MyPoints already. Need test new conditions.

We need infer exact desired. Let's analyze current MyPointsView. It already has findLatestMonthWithData. Current logic returns cursor on any successful getMyPoints. Need update to check hasPoints. Also currently defaultSearchResult set each successful call. But need continue if no data. For 12 months all no data: defaultSearchResult = { month: current, points: null }. Need decide caching: when successful zero point month then continue. The current code caches only when found. Spec says selected month's fetched data may reuse. Since findLatestMonthWithData returns month and defaultSearchResult contains data? Need adjust: if month has data, set defaultSearchResult to that month/data and return. If no data but success, do not set final cache? But in load when using default cache, we avoid request. For all no data, currently defaultSearchResult month current points null and load can use cache to show empty. But if we set defaultSearchResult during search to each no-data? Could set only final to { month: current, points: null } when all no data. But spec: "选中的月份已经取回的数据可以复用，避免重复请求（保持现有行为即可）". If found data month, cache that. If all no data, we don't have data to reuse; however we can cache null for current to avoid request in load. Need ensure when load runs for month current and selectedMonth empty can use default cache null, so no extra getMyPoints call. But if we didn't cache current, load would call getMyPoints(current) again and get null due 404 maybe. We want avoid duplicate? Maybe not critical. But tests expect getMyPoints calls exactly? Existing tests expect after mount, `pointsMock.mock.calls` exactly arrays for search. Current load's canUseDefaultCache when defaultSearchResult month equals month and selectedMonth empty means it'll use cached. Thus no extra. We need maintain for new tests likely expects e.g. 2 calls? We'll craft.

Let's read EP-08b exact: findLatestMonthWithData:
- from current up to 12 months.
- success + has data -> select stop.
- has data definition: total !== 0, a/b/c/d any !== 0, realtime settled/confirmed/pending/estimatedMax any !==0.
- success no data -> continue prev month.
- 404 -> continue prev.
- other error stop throw.
- 12 months no data -> keep current, display current content (empty data).
- selected month fetched data can reuse avoiding repeat.
- manual unchanged.

Need implement `hasPointsData` helper. Tests should cover:
- new case: current returns success zero, previous returns success with total nonzero, default show previous.
- new case: all months success zero, default show current.
Existing tests:
- default recent month: mock 404 for current/prev, 2026-10 data nonzero total 88 -> works.
- all no data currently 404 for all 12 -> works, still expects current and empty.
- manual month after auto switch: existing after default finds 2026-10. Then datePicker emit change 2026-09. Points mock: month 2026-10 returns makePoints; month 2026-09 returns makePoints('2026-09'); other 404. It expects calls [2026-12, 2026-11, 2026-10, 2026-09]. Fine.

Need add helper maybe in test to make zero points. Need update `makePoints` maybe accept overrides? We can add `makeZeroPoints(month?)`. Need be mindful no `any`. We can add optional partial? Simpler: create function makeZeroPoints(): MyPoints. It must satisfy MyPoints. We'll use in new tests.

Potential issues with `vi.useFakeTimers` and `new Date` in component. In tests we set SystemTime. Good.

Need be careful `ElDatePicker` emits `change` event? Existing test does that. Fine.

Need maybe update existing test `默认显示最近一个有数据的月份`: after change, with current 404s. okay.

Need modify spec. Let's craft full files. But before output, need verify no forbidden. Allowed: MyPointsView.vue, MyPointsView.spec.ts? Wait task says allowed `apps/web/src/views/MyPointsView.spec.ts`, and `apps/web/src/components/points/points.spec.ts`. But existing file is at components/points/points.spec.ts. There may be no MyPointsView.spec.ts. We only need modify existing `points.spec.ts`, not create MyPointsView.spec? File range includes both but existing only points.spec. Should we output MyPointsView.spec.ts? We shouldn't create unnecessary file. Only output files we modify: MyPointsView.vue and points.spec.ts. But task says allowed includes MyPointsView.spec.ts; output can include if needed, but no need. Ensure not output forbidden.

Need ensure TypeScript strict. Let's design component code.

Current component uses `new Date().toISOString().slice(0, 7)` two places. Root rule says business code不得 new Date()/Date.now(), via Clock. But frontend? There's instruction in system: "时间一律注入 Clock（apps/api/src/common/clock，见签名清单）". But allow frontend? Existing code uses new Date in component; allowed range only view, cannot change api/store. But task likely frontend doesn't have Clock. However root AGENTS says business code no new Date. But EP-08 spec itself says use new Date().toISOString. Task specifically minimal changes. We shouldn't refactor. Fine.

Need implement hasPointsData. Should consider optional realtime fields? MyPoints realtime always defined. We can handle maybe null? Type says defined. Fine.

`findLatestMonthWithData` current:
```
async function findLatestMonthWithData(): Promise<string> {
  const current = currentMonthValue();
  let cursor = current;

  for (let index = 0; index < 12; index += 1) {
    try {
      const data = await getMyPoints(cursor);
      defaultSearchResult = { month: cursor, points: data };
      return cursor;
    } catch (cause) { ...}
  }

  defaultSearchResult = { month: current, points: null };
  return current;
}
```
Need change:
```
      const data = await getMyPoints(cursor);
      defaultSearchResult = null? 
      if (hasPointsData(data)) {
        defaultSearchResult = { month: cursor, points: data };
        return cursor;
      }
      cursor = prevMonth(cursor);
      continue;
```
Need ensure when loop ends for 12 months all successful zero data, defaultSearchResult = { month: current, points: null }. But note if all successful zero, each iteration we should not set defaultSearchResult to data? Could set at end. If set during loop to zero data, `load` could reuse wrong zero for a different month? But load only after function returns; if returns found month, defaultSearchResult should be found. If all no data returns current, and we set at end current/null. Good. So don't set within loop for no data. However if earlier loop set defaultSearchResult from a successful zero data before later found? Need clear. Initialize `defaultSearchResult = null` at function start? Current has global variable that may retain from previous search. Should reset before search. Examples manual clear triggers restoreDefault; findLatestMonthWithData starts and should reset defaultSearchResult. Current doesn't reset but overwrites when found/end. For all no data sets current/null. Fine. But if an error occurs before end, defaultSearchResult might remain old; restoreDefault catches error and sets month current, error. load later? In restoreDefault catch returns early before load. But in error state user clicks retry calls `load`, not restore default. month maybe current, defaultSearchResult may be old from previous search? Could cause load to use old cache incorrectly if month matches current and selectedMonth empty. Hmm existing bug maybe. But task not ask. But when `restoreDefault` error, `month.value = currentMonthValue();`, defaultSearchResult may still previous? If previous search had found a month maybe not current. `canUseDefaultCache` checks defaultSearchResult.month === month.value, so if not current, false. Fine. If previous search had current cached, then okay. Not big.

Need reset defaultSearchResult at start of findLatestMonthWithData to avoid stale? Could do `defaultSearchResult = null;` but then if search fails due 500, no cache but load not called. Fine. At end set. When success no data for first months, don't set; at end set current/null. But what if success no data and then next month throws 500: catch in find rethrows; `defaultSearchResult` currently null. restoreDefault catch sets error/month current. Fine. Good.

We need be careful `cursor = prevMonth(cursor);` inside try after no data. The loop `for` index increments; if no data we explicitly continue. Could just let loop naturally update cursor at end. Better:
```
for (...) {
  try {
    const data = await getMyPoints(cursor);
    if (hasPointsData(data)) {
      defaultSearchResult = { month: cursor, points: data };
      return cursor;
    }
  } catch (cause) {
    if (!(cause instanceof ApiError && cause.status === 404)) throw cause;
  }
  cursor = prevMonth(cursor);
}
defaultSearchResult = { month: current, points: null };
return current;
```
This is cleaner. After last iteration cursor becomes previous, but not used. Good.

Need define `function hasPointsData(data: MyPoints): boolean { return data.total !== 0 || data.a !==0 ... }`.

Potential float precision? Numbers maybe 0? Strict `!== 0`. Good.

Now load. Current:
```
    const canUseDefaultCache =
      defaultSearchResult !== null &&
      defaultSearchResult.month === month.value &&
      selectedMonth.value === '';

    if (canUseDefaultCache) {
      pointsData = defaultSearchResult.points;
    } else {
      pointsData = await getMyPoints(month.value).catch...
    }

    const settlementData = await getMySettlement(month.value);
    points.value = pointsData;
```
This remains. But with new behavior all no data: defaultSearchResult = { month: current, points: null }, load uses cache pointsData=null and settlement. Good. For found month, load uses cache. Good.

One subtlety: `findLatestMonthWithData` in success no data for current then success no data previous etc. It calls getMyPoints for 12 months. Then returns current. `defaultSearchResult` is `{ current, points: null }`. But note in loop, if all success zero data and current was successful zero data, we didn't cache the data anywhere; we set null end. Good. load uses null and display empty. But `points.value = null` even if getMyPoints(current) would actually return zero data (not `null`). The spec says "12 个月都没有数据：保持当月，照旧显示当月内容（空数据）" Current display uses `!points`, if points null it shows empty; if points returned zero data, `points` would be non-null and display breakdown with zeros and not empty. Existing all no data case 404 made points null. New case all success zero should also show empty? EP-08b says "保持当月，照旧显示当月内容（空数据）". "空数据" probably means empty state. The DoD D1: "全部无数据保持当月". Not explicit whether show empty or zero breakdown. But existing page treats `!points` as empty; all success zero would have points object and show zeros if we set pointsData to fetched zero. However spec says "照旧显示当月内容（空数据）" likely should show empty state. To display empty for all success zero, we can set defaultSearchResult.points = null at end (we do), so load shows `!points` empty. Good. But if user manually chooses a month that succeeds zero data via date picker, load (not default cache) gets zero points object, `points` non-null and will show zero breakdown, not empty. Is that okay? Possibly. Spec only covers default no data; says "保持当月，照旧显示当月内容（空数据）" maybe for default. Manual zero month would show zero values due `points` object. Do we need treat zero data as null in load? EP-08b "有数据定义" only for default searching, not rendering. Existing behavior if successful zero data would show zero values, not empty. The spec says "全部无数据保持当月" perhaps empty state via `defaultSearchResult = { month: current, points: null }`. Current code for 404 all no data sets null. Good.

But wait existing `findLatestMonthWithData` for all success zero (new) at end sets `defaultSearchResult = { month: current, points: null }` but we did not store zero data. However load uses cache null. Good.

Potential test "所有月份都成功但全 0 时，默认显示当月" will assert `pointsMock.mock.calls` exactly 12 months, and `wrapper.text()` contains '该月份暂无积分数据'. We'll ensure.

Need modify tests.

Let's design updated spec.

Add `makeZeroPoints`:
```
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
```
Need aRate/aShare type number|null, fine.

Add test in `describe('my points view default month')` maybe new `it` after existing. Ensure before/after applies. Could add:
```
  it('当月返回全 0 时继续回溯到最近有数据的月份', async () => {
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

    const wrapper = mount(MyPointsView, { global: { plugins: [ElementPlus] } });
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

  it('所有月份都成功但全 0 时默认显示当月', async () => {
    const pointsMock = vi.mocked(getMyPoints);
    const settlementMock = vi.mocked(getMySettlement);

    pointsMock.mockImplementation(async () => makeZeroPoints());
    settlementMock.mockResolvedValue(null);

    const wrapper = mount(MyPointsView, { global: { plugins: [ElementPlus] } });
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
```
But check `pointsMock.mock.calls` after first test? beforeEach/afterEach clearAllMocks resets calls but mock implementations might persist? `vi.clearAllMocks()` clears calls and implementations? It clears mock state but not implementation? It resets calls, but implementation set via `mockImplementation` remains? Actually `clearAllMocks` resets calls, instances, contexts, results, but does not reset implementations. So next test needs set new implementations, okay. In existing tests they do set each.

Potential issue `makeZeroPoints` with `kpiRaw` 0 and KpiCard renders? In template KpiCard `v-if="points.kpiRaw !== undefined"`. If points null, no render. For found data month 2026-10 makePoints nonzero. Fine. For all zero test, `points` null because load uses defaultSearchResult.points null, so no KpiCard.

But note test "当月返回全 0 时继续回溯..." in search loop:
- current 2026-12 -> makeZeroPoints. `hasPointsData` false -> continue.
- 2026-11 -> makeZeroPoints -> continue.
- 2026-10 -> makePoints total 88 -> set cache and return. Good.
`month` state = 2026-10, load uses default cache. `getMyPoints` calls exactly 3. Good.

Potential issue order: `getMyPoints` is called with month? yes.

Need check existing test "默认显示最近一个有数据的月份" after changed findLatestMonthWithData: for 2026-12 and 2026-11 throw 404 -> catch continue; for 2026-10 returns makePoints total 88 -> has data -> return. Calls exactly three. good.

Potential issue `datePicker.vm.$emit('change', '2026-09')`: Our `handleMonthChange` receives string; sets selectedMonth.value etc, reset defaultSearchResult = null. Then load gets `getMyPoints('2026-09')`. Existing pointsMock now for month '2026-09' returns makePoints total 58 (because isOctober false) -> has data. But note we didn't call findLatestMonthWithData. Good. breakdown total 58. Calls exactly [12,11,10,09]. good.

Need perhaps update `defaultSearchResult` type variable. It is global `let defaultSearchResult: { month: string; points: MyPoints | null } | null = null;`. Fine.

Need consider `hasPointsData` when `data.total` could be `undefined`? no.

Need maybe update `currentMonthValue` and `prevMonth` new Date. Fine.

Now component file full. Need write exact. Let's produce.

But before final, let's investigate if any nuances around imports and type. In component currently imports `ApiError` from `../api/client`, and getMyPoints etc. Good. `hasPointsData` maybe in script. Must add.

Need ensure no hardcoded colors. Style only CSS vars. Fine.

Let's think if we need to update `findLatestMonthWithData` reset `defaultSearchResult` at start. We'll do:
```
async function findLatestMonthWithData(): Promise<string> {
  const current = currentMonthValue();
  let cursor = current;
  defaultSearchResult = null;

  for (...) {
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
```
But consider all success zero data: after loop, defaultSearchResult `{ current, null }`. Good.

Potential bug: If first 11 months 404 and 12th month successful zero data, loop runs all 12 including current? Yes. After loop defaultSearchResult current null. But we actually did fetch current (12th) zero data. That's fine. But if current (the 12th?) Wait backward 12 months includes current as index 0. If current is successful zero, then we do not return; continue for 11 previous months. If previous all 404, after loop return current. We fetch current zero successful and 11 404s. At end defaultSearchResult { current, null }. load shows empty. Good.

Potential issue D1: "当月成功但全 0 时继续回溯到最近有积分的月份；全部无数据保持当月". We satisfy.

Now tests. Need ensure mock `getMyPoints` signature `async (month?: string) => ...`; vi.mocked works. `makeZeroPoints` no month. okay.

Let's write full test file.

Need include existing imports and describes unchanged. Include new helper. Ensure no skip/only. No any. `vi.hoisted` MockApiError uses no any. Good.

One thing: `vi.hoisted` returns MockApiError class; `vi.mock('../../api/client', () => ({ ApiError: MockApiError }))`. Good.

Need ensure `getMyPoints` mock functions typed; `vi.mocked(getMyPoints)` after mock? In current file, `getMyPoints` import is vi.fn due module mock. okay.

Now output first JSON meta. `files` include `apps/web/src/views/MyPointsView.vue` and `apps/web/src/components/points/points.spec.ts` only. Don't include MyPointsView.spec.ts because not modified. `status DONE` maybe concerns? We have no concerns. But note we used new Date in existing component; not changed. Fine. Need self_review concise Chinese. Could say DoD: D1 implemented hasPointsData, D2 existing tests retained plus new; no any etc. But we cannot run commands. Self review should state not actually run. The instruction says "对照 DoD 逐条自查的结论", okay.

Let's ensure `hasPointsData` uses `data.realtime.settled !== 0` etc. What about `estimatedTotal` not in condition per spec? It says settled, confirmed, pending, estimatedMax. Not estimatedTotal. We follow exactly. Good.

Potential issue if `realtime` maybe null? API always object. no.

Let's produce final. Need include entire file contents. Ensure no omitted.

Before final, let's reconsider whether `load()` after `findLatestMonthWithData` all success zero will call getMyPoints again? It uses defaultSearchResult null cache to set points null. But `defaultSearchResult = { month: current, points: null }`, canUseDefaultCache true. `pointsData = null`, then it still calls `getMySettlement(month.value)` which is mocked. So getMyPoints calls exactly 12. good.

Potential issue when `findLatestMonthWithData` returns a found data month, defaultSearchResult set data. `load()` uses canUseDefaultCache true and `getMySettlement`. good.

Potential issue when current success zero then previous success zero and later all zero. `defaultSearchResult` set at end to current null. load uses null. There is no `points.value` zero data. good.

Potential issue if `findLatestMonthWithData` is called from `restoreDefault` after clear. `defaultSearchResult` reset null at start. Good.

Now final.

</details>

```json
{"status":"DONE","files":["apps/web/src/views/MyPointsView.vue","apps/web/src/components/points/points.spec.ts"],"needs":[],"concerns":[],"self_review":"已按 EP-08b 修改 findLatestMonthWithData，新增 hasPointsData 判断成功返回但全 0 的情况继续回溯；12 个月全无数据时保持当月并显示空状态。测试保留全部已有用例名，新增两个回溯用例。未使用 any/@ts-ignore，未新增依赖，未改允许范围外文件。"}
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
    data.realtime.pending !== 0 ||
    data.realtime.estimatedMax !== 0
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