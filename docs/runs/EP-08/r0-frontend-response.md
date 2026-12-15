# EP-08 第 0 轮 frontend 原始回复（2026-12-15 23:31:50 北京时间）

<details><summary>思考过程</summary>

We need implement EP-08. We have current files. Need output entire files for allowed paths: MyPointsView.vue, MyPointsView.spec.ts, components/points/**. Existing: MyPointsView.vue, Markdown spec, components. We need update points components and spec. Need create MyPointsView.spec.ts maybe doesn't exist but allowed. Need ensure tests pass. We need infer vitest config. We should implement carefully.

Let's parse requirements. Existing files:
- apps/web/src/views/MyPointsView.vue as given currently. We rewrite.
- components/points/CrossMonthLines.vue, FeedbackBadge.vue, KpiCard.vue, PointsBreakdown.vue, PointsRateCard.vue, points.spec.ts. Need update to Element Plus.

We can only write allowed files. Need include full contents. Must maintain existing test case names and assertion intent, add 3 new tests in points.spec.ts? The spec says points.spec.ts updated, add tests, and MyPointsView.spec.ts allowed. Actually D says apps/web/src/views/MyPointsView.spec.ts writable. Existing points.spec.ts tests components. Need maybe keep existing points.spec.ts and add MyPointsView.spec.ts for new find default month. Could also add tests to points.spec.ts for view, but it's not in views. Spec says 2.7 points.spec.ts新增回溯用例. But also file allow list includes MyPointsView.spec.ts. Do both? We can place new view tests in MyPointsView.spec.ts. Need no duplicate. We'll create MyPointsView.spec.ts with three tests. Keep points.spec.ts existing tests, update plugins. We may need ensure overall test suite passes.

Need know Element Plus global registration. main.ts registers all. But in tests, need global.plugins [ElementPlus]. Do import.

Important: components/points/points.spec.ts currently imports and mounts components. With Element Plus components, need `global.plugins: [ElementPlus]`; ElTable might need ElementPlus. We'll update.

Need ensure no any and TS strict.

Let's design components:

1. MyPointsView.vue script setup:
- imports computed maybe not needed if remove hasData. But spec maybe no computed. Keep types.
- refs: month, selectedMonth, points, settlement, loading, error, searchingDefault.
- Need `findLatestMonthWithData`, `load`, `handleMonthChange`. Use new Date. Front-end clock rule allows new Date per task.
- month default ''. On mount, searchingDefault true, try findLatestMonthWithData. Need error handling: if find throws ApiError, set error and maybe selectedMonth? The spec says non-404 error stops and page shows error. In onMounted we should catch around searching? For search, if error non-404, set error and loading false. Also if all no data, find returns current. Then load will get null and maybe settlement. Good.
- We need avoid unhandled rejection.

- `load` uses getMyPoints(month.value).catch 404 -> null. getMySettlement(month.value) always returns null on error internally. If non-404 error from getMyPoints thrown, caught generic and error set.
- `handleMonthChange(value: string | null)`: if null or '' -> selectedMonth = '', searchingDefault=true? Spec: clear -> selectedMonth='',重新执行默认月份查找 + 加载. Should set error? We need trigger restore default. Could create `restoreDefaultAndLoad` function to avoid duplicate.
- When value not null: selectedMonth=value, month=value, load().
- Note spec originally says v-model="month" and @change. But if v-model month, handleMonthChange receives value. Good.

- template:
section class page
header: title/subtitle and el-date-picker clearable. Use v-model="month" and @change="handleMonthChange". However when clear button triggers change with null, month becomes null after v-model? If v-model month with value-format YYYY-MM, clear sets null? Then handleMonthChange receives null and sets selectedMonth '', then searches. But month null during handling; okay. Could use `v-model="month"` typed ref<string; in template okay.

Four states:
<el-skeleton v-if="loading || searchingDefault" :rows="6" animated class="points-skeleton" />
<template v-else-if="error"> <el-alert ... /><el-button @click="load">重试</el-button></template>
<el-empty v-else-if="!points" description="该月份暂无积分数据，请选择其他月份" />
<template v-else> ... But points is null only if loaded and null. fine.

Need feedback tag: `type` expects success/warning. `{{ points.feedback === 'attention' ? '关注' : '正常' }}`. We could use FeedbackBadge component but spec says FeedbackBadge el-tag; we can still use component, preserving test. Keep FeedbackBadge. Template: `<div class="section-card"><span class="muted-label">两档反馈</span><FeedbackBadge :feedback="points.feedback === 'attention' ? 'attention' : 'normal'"/></div>` Maybe "两档反馈" label existing. Good.
- PointsBreakdown with props.
- PointsRateCard.
- v-if kpiRaw !== undefined: KpiCard.
- cross month section with title and component.
- settlement section: title. if !settlement el-empty description="未发布结算" else display `el-descriptions` or card. Spec says el-descriptions or simple card. Use el-descriptions :column="4" border? Simpler: small cards grid. But D19 may not require. We'll use `el-descriptions` with 4 items, border maybe. For Element Plus, label and value. Use number values. But existing `.my-points-settlement` disappears. Fine.

Need Page styles using CSS variables. Should use tokens: `.my-points` background var(--bg). But page content likely parent has bg? Use section itself. We'll implement cards with `background: var(--surface); border: 1px solid var(--border); border-radius: var(--r-lg); padding`. No hard-coded colors. Could use `--el-color-primary`? Avoid hard-coded. Element Plus primary likely mapped by EP-00 to accent. Not our issue. Don't set colors.

el-date-picker width maybe 160px. Use `--el-component-size`? no.

2. PointsBreakdown.vue:
- Use el-table. Data computed rows. props a,b,c,d,total. Make rows computed with total. Table columns label 类别, 分值, total highlight via row-class-name? We can set `:row-class-name="rowClass"` where rowClass(row) returns row.key === 'total' ? 'points-total-row' : ''. In style use :deep? But scoped style and el-table row class can target. Use `<style scoped>` with `.points-breakdown :deep(.points-total-row) { background: var(--accent-soft); }`. But class on row. Good.
- Might be simpler using el-descriptions. Spec recommends el-table. Keep test text containing "A 类" etc. ElTable renders text in td. good.
- Need maybe no use props total? yes.
- Format values? We'll leave numbers as original maybe total 64 no toFixed? Existing component displays raw values. In test expects 64, 46, etc. If we do `Number(props.total.toFixed(2))`, 64 stays 64. But for total not issue. Keep strings? Could create `format` returns Number(value.toFixed(2)) maybe. However if value 46.5 test maybe no. Existing didn't format. We'll keep raw value by default, maybe `{{ item.value }}`. Good.

3. PointsRateCard.vue:
- Use two el-card shadow="never" with body slot; format function. `el-statistic` maybe but bug with "—". Use el-statistic with value but can't set prefix maybe. Simpler custom within el-card:
```
<section class="points-rate">
 <el-card v-for="item in items" shadow="never" class="rate-card">
  <div class="rate-label">{{ item.label }}</div>
  <div class="rate-value">{{ item.text }}</div>
 </el-card>
</section>
```
Computed items label and text. props unchanged function format.
- Keep style.

4. FeedbackBadge.vue:
- `<el-tag :type="tone" effect="light" round>{{ label }}</el-tag>`. But spec says type warning/success. Existing test `normal.text()).toBe('正常')`. If el-tag renders text, okay, but Vue Test Utils wrapper.text for element plus el-tag maybe includes "正常". Good.
- Need import maybe not.
- style could remove. Maybe no style needed.

5. KpiCard.vue:
- Use el-card shadow="never" with maybe rows. Existing test text should contain labels and values. We can use `el-statistic` but test may not find text due formatting? el-statistic renders value and title. Better custom rows inside el-card.
```
<section class="kpi-card">
 <el-card shadow="never" class="kpi-panel">
  <div class="kpi-grid">
   <div v-for="row in rows" class="kpi-row">... </div>
   <div class="kpi-row kpi-grade" v-if? always grade>...
  </div>
 </el-card>
</section>
```
Need not hide grade. Existing tests expect A+. Use `v-for` 3 rows then grade row. `rows` same. Could use four `div` with label/value. Works. Use CSS variables. `el-card` body wraps; okay.

6. CrossMonthLines.vue:
- Use el-table `:data="items"`. Empty text. Each column with template. Status column use el-tag type success/info.
- `formatPoints` keep.
- Need set table border? Use `border` maybe style. No need. Could add class.
- test text should contain "预分", "尾款", data. el-table renders header. Good.
- Use empty text.
- May need import `ElTag`? Element Plus globally registered; if using template `<el-table>`, compiler resolves but type? In script setup with global components, vue-tsc needs global component types from ElementPlus via volar? Since main.ts uses ElementPlus types? Usually components available globally if ElementPlus installed. But in tests script no issue. In template, TypeScript may complain if not registered? Volar recognizes? Not sure, likely global component types via `element-plus/global` configured in tsconfig? Pure admin likely includes types. We'll follow.

7. points.spec.ts:
- import ElementPlus from 'element-plus'
- For each mount add `global: { plugins: [ElementPlus] }`.
- Keep all names.
- Need possibly `attachTo: document.body` for teleport? Our components use no dialogs/select teleport. ElTable no teleport. Fine.

8. MyPointsView.spec.ts:
Need mock `../api/points` (relative from view? In test file under same views, import module `../api/points`. Use vi.mock. Also mock maybe `../api/period`? View imports `getPeriodByMonth`? Spec says new import getPeriodByMonth, but actual algorithm uses `getMyPoints` directly. Wait in spec 2.1 says new import `getPeriodByMonth` from `../api/period`. But algorithm in 6.1 calls `getMyPoints` to find data. Why import period? The spec says import getPeriodByMonth maybe perhaps use period? But then not referenced. Could be mistake. DoD only requires findLatestMonthWithData using getMyPoints? The algorithm calls getMyPoints. No need getPeriodByMonth. We'll not import period to avoid unused and DoD "import getPeriodByMonth" isn't specified in DoD? It is in section 2.1: "新增 import：ElMessage, getPeriodByMonth". But actual code not needed. DoD list doesn't mention getPeriodByMonth. However spec might expect. But if we import unused, lint noUnusedLocals? Vite strict maybe noUnusedLocals false? Better not import unused. We can implement without getPeriodByMonth. But task says strictly spec. There is contradiction. Maybe use getPeriodByMonth to determine? But API getPeriodByMonth returns period info maybe period exists vs points data? Spec's core "最近一个有数据的月份" should be based on getMyPoints. Using getPeriodByMonth could indicate period but not points data. Better actual code wins: use getMyPoints. Concern mention spec asked import getPeriodByMonth but unused/inconsistent.

Need mock vi.mock('@/api/points') maybe paths alias `@` points to src. Existing code imports `../api/points`. In tests could use relative. Vitest alias supports @? likely. We'll use `vi.mock('@/api/points', ...)` but view imports `'../api/points'`; Vi mock resolves same module id? Could be resolved to same file id. Using `vi.mock('../api/points', ...)` in test file at `src/views/MyPointsView.spec.ts` matches import path in view. But view imports '../api/points'. The test imports maybe `@/api/point`. Safer use relative same `'../api/points'`.
Need import { ApiError } from '../api/client'. `ApiError` class constructor. In vi.mock factory, create errors via `new ApiError({ code:'NOT_FOUND', message:'not found', status:404 })`. But if we mock `client.ts`? We won't mock client, only points module. ApiError constructor real. Need import ApiError at top. But if vi.mock hoisted, import ApiError perhaps before mock? vi.mock hoisted; factory cannot reference top-level variables? Actually vi.mock factory is hoisted but can use imports? In Vitest, `vi.mock` hoisted before imports, referencing imported variable inside factory causes error if not `vi.hoisted`. Better define create404 inside factory without using imported class? We can use `new Error` but view checks `cause instanceof ApiError`. But if points module is mocked, it can return rejection of any object. We can define a class-like object? View's messageOf and findLatest checks `cause instanceof ApiError`. Imported real ApiError class. But inside mock factory, we can create minimal object that is `instanceof ApiError`? Not if not real class. Could simply mock `getMyPoints` to throw a real ApiError imported dynamic? Another approach: mock `@/api/client` or `../api/client` to provide a fake ApiError class. But view imports ApiError from '../api/client'; if we vi.mock('../api/client', ...) with factory, tests can define class. That might affect other modules? We only need for this spec. But can also avoid `instanceof` by not throwing Error? For findLatestMonthWithData, condition `if (cause instanceof ApiError && cause.status === 404)`. If using plain Error with `status` property, condition fails and stops with error, not continuing. Need true `instanceof ApiError`.

We can import `ApiError` and use `vi.hoisted`? Let's recall Vitest: vi.mock is hoisted. To use imported variables, wrap in `vi.hoisted` or use async factory `const { ApiError } = await import('../api/client')`. Actually factory can be async: `vi.mock('../api/points', async () => { const { ApiError } = await import('../api/client'); return { getMyPoints: vi.fn(...), getMySettlement: vi.fn(...) }; });` But then import in test. We'll use async factory. But module mock occurs before test and dynamic import inside factory is okay? It may be allowed. Alternatively `vi.mock('../api/client', () => ({ ApiError: class ApiError extends Error { ... } }))` simpler.

But the view imports `ApiError` too. If we mock client module, the view and points mocked factory can use same fake class? However the real points module import path maybe real module not mocked? We'll mock points completely, so no real points code imports client. But view imports ApiError from client; we can mock client module with fake class. Then view's `cause instanceof ApiError` uses fake class. Our mock `getMyPoints` rejections can use same fake class? In points mock factory, if we also want create fake ApiError, need use from mock client. But vi.mock factory has no access unless dynamic import. Could define a custom class in client mock and in points factory use `vi.hoisted` to create class, or simply reject with objects whose `constructor.name`? Wait `instanceof` works only with same class reference. We can define class in test top-level using `vi.hoisted`:
```
const { MockApiError } = vi.hoisted(() => {
  class MockApiError extends Error {
    code: string; status: number; details?; requestId?;
    constructor(params) { super(params.message); this.code = params.code; this.status = params.status; ...}
  }
  return { MockApiError };
});
vi.mock('../api/client', () => ({
  ApiError: MockApiError,
}));
vi.mock('../api/points', () => ({
  getMyPoints: vi.fn(),
  getMySettlement: vi.fn(),
}));
```
But then `getMyPoints` vi.fn returns; tests can import from `../api/points` (mocked) and set implementation. `MockApiError` available in test closure. This is standard.

But is mocking `../api/client` affecting other modules? In this test file, only MyPointsView test. Fine. Need ensure `vi.mock('../api/client', ...)` doesn't break `ApiError` import at runtime; we provide class. Good.
- Also view imports type MyPoints from '../api/points', but type-only. No issue.

Need test date: current month depends on actual date. We don't want test fixed 2026-12 unless we mock Date. We can use `vi.useFakeTimers` and `vi.setSystemTime(new Date(2026, 11, 15))` before mount, then restore. Since algorithm uses `new Date().toISOString().slice(0,7)`, fake timers affect. Use `vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 15));` but note `new Date()` returns local? `toISOString` uses UTC; if env timezone maybe local? In CI maybe UTC. To keep deterministic, we can specify `new Date('2026-12-15T08:00:00Z')`. Good. But `setSystemTime` expects number or Date. Use `new Date('2026-12-15T08:00:00Z')`. Month becomes `'2026-12'`.
- After each test `vi.useRealTimers()`.
- Need mount MyPointsView with global plugins [ElementPlus]. But Element Plus registration contains many components, maybe okay. However Element Plus in test may require ResizeObserver? Not our components. Good.
- `await flushPromises()` import from @vue/test-utils.
- Find calls: `const getMyPointsMock = vi.mocked(getMyPoints);` But getMyPoints is imported. Because mock factory returns vi.fn. Imported function should be mock. Use `const mockedGetMyPoints = vi.mocked(getMyPoints);`
- In tests, set implementations before mount:
```
mockedGetMyPoints.mockImplementation(async (month?: string) => {
 if (month === '2026-10') return mockPoints(month);
 throw new MockApiError({ code:'NOT_FOUND', message:'not found', status:404 });
});
mockedGetSettlement.mockResolvedValue(null);
```
Need mockPoints with full MyPoints object including planCaps, realtime. We'll create helper. Ensure `feedback` etc. We can set crossMonthItems [].
- For test "默认显示最近一个有数据的月份": Expect called with 2026-12, 2026-11, 2026-10. `expect(mockedGetMyPoints.mock.calls.map(call => call[0])).toEqual(['2026-12','2026-11','2026-10'])` maybe exact. Then page shows 2026-10's data. How assert? Mock data distinct maybe include total 88 or kpiRaw 118. `expect(wrapper.text()).toContain('88')`. But points total and maybe other text. Use unique field: total = 88 for 2026-10; expect `wrapper.text()).toContain('88')`.
- In "全部无数据", expect calls length 12 and elements. Need compute previous months from 2026-12 back to 2026-01:
['2026-12','2026-11','2026-10','2026-09','2026-08','2026-07','2026-06','2026-05','2026-04','2026-03','2026-02','2026-01']. Expect. Then wrapper.text contain '该月份暂无积分数据'. Good.
- "用户手动选月份后不再自动切换": mount, flush, default finds 2026-09? Actually set getMyPoints: 2026-12 404, 2026-10 success. Wait spec 7.2 says getMyPoints for '2026-12' 404, for '2026-10' success. Then after default, it will call 2026-12? Actually from current 2026-12, 2026-11 maybe what? Spec says "对 '2026-12' 抛 404，对 '2026-10' 返回 mock 数据" no mention 2026-11; then default may call 2026-12 404, 2026-11? If not mocked, undefined return maybe undefined causing `pointsData` undefined? Better we define 2026-12 404, 2026-11 404, 2026-10 success, so default month 2026-10. Then manually set 2026-09 and expect getMyPoints called with 2026-09. Need simulate el-date-picker input. Due Element Plus date picker in jsdom. We can find `.el-date-editor input`, `setValue('2026-09')` then trigger('change'). But Element Plus date picker uses `@change` event on date picker component listening to component change; setting input and triggering native change may not invoke component's update:modelValue and change in jsdom? Maybe it might not. Historically Element Plus date picker in unit tests is difficult. The spec suggests doing this. But we need robust test.

Could instead call `handleMonthChange` via wrapper.vm? But tests should test interaction. Could find component and emit `'change'`? `wrapper.findComponent(ElDatePicker).vm.$emit('change','2026-09')` and also `wrapper.vm.month = '2026-09'`? However `$emit` may trigger parent's handler but v-model update? In recent Element Plus, date-picker uses modelValue prop and emits `update:modelValue`, `change`. If we trigger `change` only, our handleMonthChange will set month and selectedMonth then load, good. But month prop (v-model) might remain old; handler updates. Fine. We can do:
```
const picker = wrapper.findComponent({ name: 'ElDatePicker' });
picker.vm.$emit('change', '2026-09');
await flushPromises();
```
This bypasses v-model update, but our handler sets month to value. Fine. But finding component by name maybe `ElDatePicker`. Since global ElementPlus import names? Could use `wrapper.findComponent({ name: 'ElDatePicker' })`. Alternatively find `input` and trigger change if uncertain.

Need test "不再调用回溯逻辑": after initial mount, calls length 3 (12,11,10). Then manual change -> call with '2026-09'. Expect calls length 4 and last call[0]='2026-09'. Good.
- Need `flushPromises` twice because multiple promises. `await flushPromises()` should flush microtasks. Good.

Potential issue: `findLatestMonthWithData` in view uses `getMyPoints(m)` sequentially. Mock is async. Good.

Need MyPointsView.spec.ts. Ensure not overmocking client affects `ApiError` in view; yes.

Will we include `global.plugins: [ElementPlus]` in MyPointsView tests. Element Plus full import may make test slower but ok. Could stub teleported components? No need.

Need ensure components/points/points.spec.ts also imports ElementPlus and adds plugins. We'll update.

Potential issue: TypeScript test files with `vi.mock` and `vi.hoisted` types. Need no any. Define types explicitly.

Let's draft files.

But before writing, consider frontend styles and CSS variables.

MyPointsView.vue:
```
<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { ElMessage } from 'element-plus';
import FeedbackBadge from '../components/points/FeedbackBadge.vue';
import PointsBreakdown from '../components/points/PointsBreakdown.vue';
import PointsRateCard from '../components/points/PointsRateCard.vue';
import KpiCard from '../components/points/KpiCard.vue';
import CrossMonthLines from '../components/points/CrossMonthLines.vue';
import { ApiError } from '../api/client';
import { getMyPoints, getMySettlement, type MyPoints, type MySettlementRow } from '../api/points';

const month = ref('');
const selectedMonth = ref('');
...
```
Do we need ElMessage per spec? spec says import ElMessage. But not used maybe for toast? No operations success/failure except retry. `ElMessage` not required. We can import and use when error? Could use ElMessage.error? But error is alert. Spec says import ElMessage. We can use on non-404 error:
```
ElMessage.error(messageOf(cause));
```
But also set error. This satisfies availability. Maybe not necessary, but import used to avoid noUnused. We might use ElMessage in `load` catch:
```
error.value = message;
ElMessage.error(message);
```
But in tests this may render message to body, fine. Yet Duplicated with alert maybe okay. Spec says error use el-alert. But ElMessage import required; we can use for non-404 error too. Fine.
- But if `findLatestMonthWithData` catches non-404? Let onMounted handle:
```
async function restoreDefault(): Promise<void> {
  searchingDefault.value = true;
  error.value = '';
  try {
    month.value = await findLatestMonthWithData();
  } catch (cause) {
    const message = messageOf(cause);
    error.value = message;
    ElMessage.error(message);
    return;
  } finally {
    searchingDefault.value = false;
  }
  await load();
}
```
- `onMounted(async()=> { await restoreDefault(); });` But `restoreDefault` calls load and load doesn't set searchingDefault. Good.
- `handleMonthChange`:
```
async function handleMonthChange(value: string | null): Promise<void> {
  if (value === null || value === '') {
    selectedMonth.value = '';
    month.value = '';
    await restoreDefault();
    return;
  }
  selectedMonth.value = value;
  month.value = value;
  await load();
}
```
But v-model will set `month` before handler, and handler sets again. Fine.
- `findLatestMonthWithData`:
```
async function findLatestMonthWithData(): Promise<string> {
  const current = new Date().toISOString().slice(0,7);
  let cursor = current;
  for (let i = 0; i < 12; i++) {
    try {
      await getMyPoints(cursor);
      return cursor;
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 404) {
        cursor = prevMonth(cursor);
        continue;
      }
      throw cause;
    }
  }
  return current;
}
```
Wait if getMyPoints returns null? API never returns null on success. If response null impossible via type; fine but if mocked returns null, condition success -> return cursor. For no data, getMyPoints 404. Good.
- `prevMonth`:
```
function prevMonth(month: string): string {
  const [year, monthIndex] = month.split('-').map(Number);
  const date = new Date(year, monthIndex - 2, 1);
  return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}`;
}
```
No validation? Year maybe 0? Always valid 'YYYY-MM'. fine. TypeScript may complain map(Number) returning number[] but destructuring maybe `const [year, monthNumber] = month.split('-').map(Number);` both number | undefined? In strict, array destructuring yields number, not undefined? Actually `string.split` returns string[], map Number returns number[], destructuring gives number type, no undefined. Fine.
- `load`:
```
async function load(): Promise<void> {
 if (!month.value) return;
 loading.value = true;
 error.value = '';
 try { ... } catch (cause) { const message = messageOf(cause); error.value = message; ElMessage.error(message); } finally { loading.value = false; }
}
```
Do not call `ElMessage` for 404 because 404 caught to null. Fine.
- Initial `month` is ''. before mount searchingDefault true, so skeleton.

Template:
```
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
    :disabled="loading || searchingDefault"
    @change="handleMonthChange"
  />
 </header>
 ...
```
Should disable date picker while searching/loading? Spec says always display, no disabled requirement. If disabled during load, user cannot change. Not specified. Better not disable. But while loading maybe okay. Use `:disabled="false"` no need. Keep not disabled. But after clear and searchingDefault, month maybe '', date-picker clearable shows placeholder. Fine.
- `el-date-picker` width by default maybe 220px. We can set class and style width.

Error:
```
<template v-else-if="error">
  <div class="state-block">
    <el-alert type="error" :title="error" show-icon :closable="false" />
    <el-button type="primary" @click="load">重试</el-button>
  </div>
</template>
```
- Empty:
```
<el-empty v-else-if="!points" description="该月份暂无积分数据，请选择其他月份" />
```
- Data:
```
<template v-else-if="points">
 <section class="card feedback-card"> ...
 <PointsBreakdown ... />
 <PointsRateCard ... />
 <KpiCard v-if="points.kpiRaw !== undefined" ... />
 <section class="card">
   <h2>跨月任务明细</h2>
   <CrossMonthLines :items="points.crossMonthItems ?? []" />
 </section>
 <section class="card">
   <h2>结算结果</h2>
   <el-empty v-if="!settlement" description="未发布结算" />
   <el-descriptions v-else class="settlement-desc" :column="4" border>
      <el-descriptions-item label="总分">{{ settlement.totalPoints }}</el-descriptions-item>
...
   </el-descriptions>
 </section>
</template>
```
Need import ElDescriptions components? global. fine.
- Add section for realtime? Spec mentions 5? The current code doesn't show realtime; just points breakdown, rates, KPI. The new spec structure doesn't mention realtime section except "实时四层" in web AGENTS but not EP-08. Existing page did not show realtime. Don't add extra.

Styles:
```
.my-points { display:flex; flex-direction:column; gap:12px; padding: 4px; background: var(--bg); }
.my-points__header { display:flex; align-items:flex-end; justify-content:space-between; gap:12px; }
.my-points__title { font-size: var(--text-xl); font-weight:600; color: var(--fg); }
.my-points__subtitle { margin-top:4px; color: var(--muted); font-size: var(--text-xs); }
.card { background: var(--surface); border:1px solid var(--border); border-radius: var(--r-lg); padding: 12px 14px; display:flex; flex-direction:column; gap:8px; }
.card h2 { font-size: var(--text-sm); font-weight:600; color: var(--fg); }
.feedback-card { display:flex; align-items:center; gap:8px; }
.muted-label { color: var(--muted); font-size: var(--text-xs); }
.state-block { display:flex; flex-direction:column; gap:12px; align-items:flex-start; }
.settlement-desc { width:100%; }
```
Could style date picker height? use `class="month-picker"` and `min-width`. But no hard-code? Width 150px is okay not color. Use `width: 160px`. Could be okay. No color.

Need ensure no leftover `.my-points-month input`. Removed.

Now components.

PointsBreakdown:
```
<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{...}>();

const rows = computed(() => [
 { key:'A', label:'A 类', value: props.a },
...
 { key:'total', label:'总分', value: props.total },
]);

function rowClass({ row }: { row: { key: string } }): string {
 return row.key === 'total' ? 'points-total-row' : '';
}
</script>

<template>
 <el-table :data="rows" :row-class-name="rowClass" size="small" class="points-breakdown-table">
  <el-table-column prop="label" label="类别" min-width="120" />
  <el-table-column label="分值" min-width="120" align="right">
    <template #default="{ row }">
      <span class="points-value">{{ row.value }}</span>
    </template>
  </el-table-column>
 </el-table>
</template>
```
But does `el-table-column` with default slot and row typed? `row` any from Element Plus type maybe any causing no implicit any? In template, default slot row is `any` but eslint maybe disallow no-explicit-any? Not TS compile issue. Template type inference may be `any`, but no `any` in script. Fine. Could avoid slot by using `prop="value"`; numbers displayed automatically. Simpler:
```
<el-table-column prop="value" label="分值" min-width="120" align="right" />
```
Then no template slot. Good. Row class function typed. We'll use two columns.
- `rowClass` param type specific; Element Plus `rowClassName` expects function `(data: { row: any; rowIndex: number })`. In script, if we type our row `{ key: string }`, passing to element might not match due contravariance? It may error under strictFunctionTypes because expected any? Usually `(params: { row: any; rowIndex: number }) => string`; our narrower param `{row:{key:string}}` is not assignable? Actually function parameter contravariance: expected any, any assignable, but because exact object type with extra rowIndex maybe missing in our type. Element Plus prop type may be `(data: { row: any; rowIndex: number }) => string`. Our function with fewer properties is okay? With object type, parameter `{ row: { key: string } }` is not supertype of `{ row: any; rowIndex: number }`? Actually in strictFunctionTypes, parameter type must be supertype of expected? Need to accept all. `any` row makes row property any, so `{ row: any; rowIndex:number }` not assignable to `{row:{key:string}}` because `any` can assign to anything, so it is assignable. Extra rowIndex doesn't matter? Structural: source has row and rowIndex; target requires row; extra allowed. So okay. But to be safe, type `function rowClass({ row }: { row: { key: string } }): string`. likely fine. Could avoid rowClass and use `:row-class-name="({ row }) => row.key === 'total' ? 'points-total-row' : ''"` in template but `row` any again. Better script with explicit `type Row` maybe.
- Need `:header-cell-style`? no.
- style:
```
<style scoped>
.points-breakdown-table { width:100%; border:1px solid var(--border); border-radius: var(--r-lg); overflow:hidden; }
.points-breakdown-table :deep(.points-total-row) { background: var(--accent-soft); }
.points-breakdown-table :deep(.points-total-row) td { color: var(--accent); font-weight:600; }
</style>
```
Could use `cell-class-name` too but row enough.

PointsRateCard:
```
<script setup lang="ts">
import { computed } from 'vue';
...
const items = computed(() => [
 { label: 'A 完成率', text: format(props.aRate) },
 { label: 'A 占比', text: format(props.aShare) },
]);
</script>
<template>
 <div class="points-rate">
  <el-card v-for="item in items" :key="item.label" shadow="never" class="rate-card">
    <div class="rate-item">
      <span class="rate-label">{{ item.label }}</span>
      <span class="rate-value">{{ item.text }}</span>
    </div>
  </el-card>
 </div>
</template>
<style scoped>
.points-rate { display:grid; grid-template-columns: repeat(2, minmax(0,1fr)); gap: 12px; }
.rate-card { border: 1px solid var(--border); border-radius: var(--r-lg); background: var(--surface); --el-card-padding: 10px 12px; }
.rate-item { display:flex; flex-direction:column; gap:4px; }
...
</style>
```
Element Plus `.el-card` background default maybe white, but set background var surface, border var border. `--el-card-padding` is acceptable. Could just use `:deep(.el-card__body)`. Need no hard-coded. but setting `--el-card-padding` var okay. Actually style scoped with class `.rate-card` applies on el-card root; `--el-card-padding` should affect if set inline? Element Plus uses `--el-card-padding` var. Good. Could set `padding: 10px 12px` directly via `:deep(.el-card__body)`. Let's do:
```
.rate-card { border: 1px solid var(--border); border-radius: var(--r-lg); background: var(--surface); }
.rate-card :deep(.el-card__body) { padding: 10px 12px; }
```
Good.

FeedbackBadge:
```
<script setup lang="ts">
import { computed } from 'vue';
const props=defineProps<{feedback:'normal'|'attention'}>();
const label=computed...
const tagType = computed(()=> props.feedback==='attention' ? 'warning' : 'success');
</script>
<template>
 <el-tag :type="tagType" effect="light" round>{{ label }}</el-tag>
</template>
```
No style. But existing test `normal.text()` expects exactly '正常'. If el-tag has close button? no.
- Element Plus `el-tag` type prop values: 'success' | 'warning' | 'info' | 'primary' | 'danger'. We are okay.

KpiCard:
```
<script setup lang="ts">
import { computed } from 'vue';
...
const rows = computed(() => [
  { label: 'KPI 原始分', value: props.kpiRaw },
...
]);
</script>

<template>
 <el-card shadow="never" class="kpi-card">
  <div class="kpi-grid">
    <div v-for="row in rows" :key="row.label" class="kpi-item">
      <span class="kpi-label">{{ row.label }}</span>
      <span class="kpi-value">{{ row.value }}</span>
    </div>
    <div class="kpi-item kpi-item--grade">
      <span class="kpi-label">等级</span>
      <span class="kpi-value">{{ grade ?? '—' }}</span>
    </div>
  </div>
 </el-card>
</template>
<style scoped>
.kpi-card { border: 1px solid var(--border); border-radius: var(--r-lg); background: var(--surface); }
.kpi-card :deep(.el-card__body) { padding: 10px 12px; }
.kpi-grid { display:grid; grid-template-columns: repeat(4, minmax(0,1fr)); gap: 9px; }
...
.kpi-item--grade { border-color: var(--accent-border); background: var(--accent-soft); }
.kpi-item--grade .kpi-value { color: var(--accent); }
</style>
```
Existing KpiCard had grade border accent. Good.

CrossMonthLines:
```
<script setup lang="ts">
import type { CrossMonthItem } from '../../api/points';
defineProps<{ items: CrossMonthItem[] }>();
function formatPoints(value: number): number { return Number(Number(value).toFixed(2)); }
</script>
<template>
 <el-table :data="items" size="small" class="cross-table" empty-text="暂无跨月任务">
  <el-table-column prop="taskNo" label="任务编号" min-width="100" />
...
  <el-table-column label="状态" width="90">
    <template #default="{ row }">
      <el-tag :type="row.settled ? 'success' : 'info'" effect="light" round>
        {{ row.settled ? '已结算' : '待结算' }}
      </el-tag>
    </template>
  </el-table-column>
 </el-table>
</template>
<style scoped>
.cross-table { width:100%; border:1px solid var(--border); border-radius: var(--r-lg); overflow:hidden; background:var(--surface); }
.cross-table :deep(th.el-table__cell) { background: var(--surface-2); color: var(--muted); }
</style>
```
Could use `empty-text` on el-table. Text appears. Good.
- Using template slot `row` any; okay.

Potential test issue: points.spec `wrapper.text()` for CrossMonthLines with template slot `row.settled` may not display because scoped? It will. In jsdom, el-table renders content. But Element Plus table may use table layout with hidden columns? Text should include. Good.

Now MyPointsView.spec.ts. Need `describe` existing? It's new file. Fine.

Potential complication: Component `MyPointsView` imports `ElMessage`; when mount, el-message creates maybe. In test, no issue. But `vi.mock('../api/client')` will also mock `ApiError`; the `ApiError` class in test top-level with `vi.hoisted`. Need ensure all imports after vi.mock hoisted? `vi.mock` hoisted to top. We import `ApiError`? If we import `{ ApiError }` from '../api/client' in test, that import is mocked, giving MockApiError. But we already define MockApiError in vi.hoisted. We can just import `ApiError` and use in test? But for vi.mock factory, we need reference hoisted class. We'll define:
```
const { MockApiError } = vi.hoisted(() => {
  class MockApiError extends Error {
    code: string;
    status: number;
    details?: Record<string, unknown>;
    requestId?: string;
    constructor(params: { code: string; message: string; status: number; details?: Record<string, unknown>; requestId?: string }) {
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
vi.mock('../api/client', () => ({
  ApiError: MockApiError,
}));
vi.mock('../api/points', () => ({
  getMyPoints: vi.fn(),
  getMySettlement: vi.fn(),
}));
```
Then imports:
```
import { mount, flushPromises } from '@vue/test-utils';
import ElementPlus from 'element-plus';
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import MyPointsView from './MyPointsView.vue';
import { getMyPoints, getMySettlement } from '../api/points';
```
Could import `getMyPoints` before mock? vi.mock hoisted so fine. Since factory uses vi.fn. The import will be mocked module with those vi.fn. We can use `vi.mocked(getMyPoints)`. But TypeScript sees imported function as real function not mock. `vi.mocked` wraps and returns MockedFunction. Good.
- We don't import ApiError.

Helper `makePoints(month: string): MyPoints`. Import type from '../api/points'. In test, type import not mocked? Type is erased. Fine.
```
function makePoints(month: string): MyPoints {
 return {
   a: 40, b: 7, c: 8, d: 3, total: month === '2026-10' ? 88 : 58, aRate: 92.3, aShare: 71.9,
   feedback: 'normal', planCaps: {a:100,b:20,c:20,d:20}, realtime: {settled:33,confirmed:10,pending:5,estimatedMax:10,estimatedTotal:58},
   kpiRaw: 118, kpiCapped:108,kpiScore:105,grade:'A+',crossMonthItems:[]
 };
}
```
But if total 88 when month 2026-10. For test '2026-09' maybe total 58. Fine.
- Ensure `makePoints` return type `MyPoints` with `aRate` not null. good.

In each test:
```
beforeEach(() => {
 vi.useFakeTimers();
 vi.setSystemTime(new Date('2026-12-15T08:00:00Z'));
});
afterEach(() => {
 vi.useRealTimers();
 vi.clearAllMocks();
});
```
But let's put in describe.

Test 1:
```
it('默认显示最近一个有数据的月份', async () => {
 const pointsMock = vi.mocked(getMyPoints);
 const settlementMock = vi.mocked(getMySettlement);
 pointsMock.mockImplementation(async (month?: string) => {
   if (month === '2026-10') return makePoints('2026-10');
   throw new MockApiError({...});
 });
 settlementMock.mockResolvedValue(null);
 const wrapper = mount(MyPointsView, { global:{plugins:[ElementPlus]} });
 await flushPromises();
 expect(pointsMock.mock.calls.map(([month]) => month)).toEqual(['2026-12','2026-11','2026-10']);
 expect(wrapper.text()).toContain('88');
});
```
But `pointsMock.mock.calls` type maybe tuple arrays. Fine.

Test 2:
```
pointsMock.mockImplementation(async () => { throw new MockApiError(...); });
...
const expected = ['2026-12','2026-11','2026-10','2026-09','2026-08','2026-07','2026-06','2026-05','2026-04','2026-03','2026-02','2026-01'];
expect(pointsMock.mock.calls.map(([month]) => month)).toEqual(expected);
expect(wrapper.text()).toContain('该月份暂无积分数据');
```
Maybe `wrapper.text()` doesn't include empty text? ElEmpty description renders. Should. But `el-empty` may render description in `.el-empty__description`. wrapper.text includes. Good.
- In test 2, `getMySettlement` mock also called during `load` for current month, returns null; but after default returns current, load calls getMySettlement(2026-12) returns null. Fine.
- Need ensure `wrapper.text())` contains "该月份暂无积分数据". Good.

Test 3:
```
pointsMock.mockImplementation(async (month?: string) => {
 if (month === '2026-10') return makePoints('2026-10');
 throw new MockApiError(...)}
);
settlementMock.mockResolvedValue(null);
const wrapper = mount...
await flushPromises();
expect(pointsMock.mock.calls.map(...)).toEqual(['2026-12','2026-11','2026-10']);
const datePicker = wrapper.findComponent({ name: 'ElDatePicker' });
datePicker.vm.$emit('change', '2026-09');
await flushPromises();
expect(pointsMock.mock.calls.map(...)).toEqual(['2026-12','2026-11','2026-10','2026-09']);
expect(wrapper.text()).toContain('58');
```
Issue: If datePicker emits change only, our handler updates month and selectedMonth and load calls getMyPoints('2026-09'). But the date picker's internal model remains old? Not relevant. However our template `v-model="month"` also has `month` reactively set manually. Good.
- Could datePicker component not found due global name? Maybe `findComponent({ name: 'ElDatePicker' })` works. Alternatively find `input.el-date-editor`. We can use `wrapper.findComponent({ name: 'ElDatePicker' })`. But imported ElementPlus registers components maybe names are 'ElDatePicker'. Should work.
- We need avoid emitting on wrapper.vm with non-existent if not found; expect exists.

Potential issue with fake timers and `flushPromises`: fake timers may freeze promises? No, promises are microtasks unaffected. Good. But ElementPlus may use setTimeout for transitions, but flushPromises only microtasks; no issue. `vi.useFakeTimers()` may also mock performance? fine.

Potential issue: `vi.clearAllMocks()` afterEach with stubs; fine.

Potential issue: `vi.mocked(getMyPoints)` requires `getMyPoints` mock to be typed. `vi.mocked` from vitest works. But if `getMyPoints` is a mocked function, type still original. `mock.calls` available. Good.
- Need import `afterEach` and `beforeEach`.

Now existing points.spec.ts update:
```
import ElementPlus from 'element-plus';
...
const plugins = [ElementPlus];
...
global: { plugins: [ElementPlus] }
```
For each mount, add. Could define `const global = { plugins: [ElementPlus] };` and use. But strict no any. We'll add manually.

Need ensure no hard-coded colors in components. Our styles use variables only. But Element Plus default has colors; we set backgrounds. There are no hex. The `el-tag` type has built-in colors maybe OK. The style scoped `:deep(th.el-table__cell) background var`. Good.

Need consider `MyPointsView` used `el-empty description="未发布结算"`; in test maybe.

Potential issue: `ElMessage.error(message)` may render and stay in DOM, but not relevant. In `MyPointsView.spec` test 2 with all 404, load gets points=null, then error empty (no errors) and render empty. `ElMessage` not called because no non-404. Good.
Test 1 no error.

Potential issue: in `load` we call `getMySettlement(month.value)`, which in real code catches all errors and returns null. In mock we need return. Good.

Potential issue: `handleMonthChange` receives null when clear. In tests we don't. Fine.

Potential issue: We set `selectedMonth` but never use it in logic? We use only to record. This is okay; might trigger `noUnusedLocals`? It's used in template? Not in template, but assigned/read? In script, `selectedMonth` is assigned and maybe only in `handleMonthChange`. It is read in `handleMonthChange`? We assign and compare? We don't read except maybe no. Actually `selectedMonth.value = value;` only set but never read. If noUnusedLocals, ref variable used (assigned property) no issue. But variable itself is used due `selectedMonth.value`. Fine.
- But spec 4.4 says "selectedMonth 记录该值" but no further logic. okay.

Potential issue: `month` ref used for v-model. fine.

Need consider Element Plus date picker `change` event type in template: When `@change="handleMonthChange"`, TS may complain because handler `(value: string | null) => Promise<void>` but event type may be `(val: string | null)`. Fine.

Potential issue: Vue template with `el-date-picker` v-model expects modelValue string | Date | array. `month` ref string okay.

Potential issue: `points.kpiRaw !== undefined` in template; `points` possibly null? In branch after v-else-if `points`, TypeScript may narrow `points`? In template, if v-else-if `points`, Vue/TS may not narrow in same template? It might. But accessing `points.kpiRaw` in nested inside `<template v-else-if="points">` should narrow? Volar probably narrows. If not, use `points &&`? We cannot use `points!` maybe. Existing code had `v-if="points.kpiRaw !== undefined"` within `template v-else-if="points"` and likely worked (current code). We'll follow.

Potential issue: `PointsRateCard` receives `:a-rate="points.aRate"`. type number|null|undefined. fine.

Potential issue: `CrossMonthLines` receives `:items="points.crossMonthItems ?? []"`. type CrossMonthItem[] | undefined? With `?? []` it becomes CrossMonthItem[] maybe but type if crossMonthItems optional but present? fine.

Now, check spec says "移除手写输入样式，改用 Element Plus default + CSS variable override; page background var(--bg)." We have.

DoD #15 no hardcoded color. Our styles no color hex. But existing tokens contain hex but not our files. We don't specify type colors. `el-tag` uses Element Plus we are not hardcoding. In PointsBreakdown, `background: var(--accent-soft)` etc. Good.
#10 KpiCard el-card shadow never; yes.
#7 FeedbackBadge el-tag; yes.
#8 PointsBreakdown el-table; yes.
#9 PointsRateCard el-card; yes.
#11 CrossMonthLines el-table; yes.
#12 points.spec names unchanged and plugins; yes.
#13 new three cases; yes in MyPointsView.spec.ts. Is that acceptable? The spec said points.spec.ts新增回溯用例, but file allowed MyPointsView.spec.ts. To be safe, should we also add new cases to points.spec.ts? But "MyPointsView.spec.ts" allowed, likely create there. The DoD says "points.spec.ts 中新增第 7.2 节的 3 个用例" (name of file points.spec.ts), but allow list also includes MyPointsView.spec.ts. However DoD number 13 specifically says points.spec.ts. To satisfy strictly, we might add those three `describe('my points view default month')` to points.spec.ts instead of or in addition. But points.spec.ts imports component view from `../views/MyPointsView.vue`; allowed? points.spec.ts is in components/points allowed writable. Yes. We can include tests there. But file path `apps/web/src/components/points/points.spec.ts` can import view. However task says "已有测试用例名不得删除" and spec says update points.spec. It might be more compliant to add new tests to points.spec.ts. Then do we need MyPointsView.spec.ts? Not necessary. But allowed file includes MyPointsView.spec.ts maybe expected. We can keep all new tests in points.spec.ts to satisfy DoD 12/13. But the task file range specifically includes apps/web/src/views/MyPointsView.spec.ts. Do we need create it? Not necessarily; only "可写". The reviewer may expect new tests in either. To reduce risk, perhaps add the three new tests to **both**? Duplicate tests maybe not harmful but extra. Could be overkill. Better follow spec exactly: update `points.spec.ts` with new cases. Then also maybe create `MyPointsView.spec.ts` empty? No empty test file would be weird. We shouldn't create unnecessary file. But file is allowed not required. The DoD says `points.spec.ts`新增3 cases. So put them in points.spec.ts. Then MyPointsView.spec.ts can be absent? But "现有文件清单" didn't include MyPointsView.spec.ts. It's allowed, but not required. We don't write it maybe. But the output requires only files we write. We could write both, but duplicate would run same view tests twice; okay but unnecessary and may cause test interactions/mocks conflict. Avoid duplicate. Let's decide.

Given DoD specifically references points.spec.ts, we'll update points.spec.ts to include new tests. But there is also "可写 apps/web/src/views/MyPointsView.spec.ts" in file range. Maybe they expect we may choose to create a separate spec for view. However spec section 7.2 names "新增用例" and section 2.7 says "points.spec.ts（更新）" includes new cases. So it's safe to put in points.spec.ts. We won't create MyPointsView.spec.ts. The allowed file isn't mandatory. That's fine.

Now points.spec.ts will need mock MyPointsView. It imports MyPointsView from '../../views/MyPointsView.vue' or maybe '../..'? Test in `src/components/points/points.spec.ts`, view at `src/views/MyPointsView.vue`, relative path `../../views/MyPointsView.vue`. Yes.
- But `vi.mock('../../api/points')`? The view imports `'../api/points'` from `src/views/MyPointsView.vue`: path resolves to `src/api/points`. In test file, to mock the exact module used by view, we can use `vi.mock('../../api/points', ...)` from test path `src/components/points` -> `src/api/points` with `../../api/points`. But the view's import specifier is `'../api/points'` from `src/views` -> `src/api/points`. Vite resolves by file path, so same resolved id. Using `vi.mock('../../api/points')` should mock the module ID `src/api/points`. Good.
- Also mock client `vi.mock('../../api/client')` maybe view imports `../api/client` -> `src/api/client`. Test path `src/components/points` to `src/api/client` is `../../api/client`. Good.
- But existing `points.spec.ts` currently imports components not MyPointsView. Adding view tests with module mocks may affect existing component tests? `vi.mock` is hoisted file-wide and mocks api modules for entire file, but existing component tests don't use api modules except type imports (erased). Fine. Could be okay.
- Might cause component tests not affected. But `vi.mock('../../api/client')` provides ApiError only, but maybe components import type only (erased), no runtime. Fine.
- However `vi.mock('../../api/points')` means type-only imports in component tests? They don't import points. Fine. MyPointsView test uses imported mocked functions. Good.

But adding view tests to same points.spec.ts with existing component tests may be manageable. Let's outline points.spec.ts:

```
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import ElementPlus from 'element-plus';
import PointsBreakdown ...
import MyPointsView from '../../views/MyPointsView.vue';
import { getMyPoints, getMySettlement, type MyPoints } from '../../api/points';

const { MockApiError } = vi.hoisted(() => { ... });
vi.mock('../../api/client', () => ({ ApiError: MockApiError }));
vi.mock('../../api/points', () => ({ getMyPoints: vi.fn(), getMySettlement: vi.fn() }));

function makePoints(month: string): MyPoints { ...}
...
```

But `vi.hoisted` must come before imports? In source code, vi.mock hoisted to top. `vi.hoisted` also hoisted? It's recommended at top, but can be before imports. We'll place after imports? Wait vi.mock using `MockApiError` from `vi.hoisted`. In Vitest, `vi.hoisted` must be called before `vi.mock`, and both are hoisted. It's allowed anywhere top-level. To avoid confusion, put the `vi.hoisted`/vi.mock before import statements. But ESM imports are always top; however code can have statements before imports? Actually imports must be at top-level but can appear anywhere at top-level? In JS, import declarations can be after statements? Yes, import declarations are only allowed at top-level but can appear after statements; but style unorthodox. Vitest supports. Better keep imports then `vi.hoisted` / vi.mock after? vi.mock is hoisted above imports, but vi.hoisted also hoisted. Many examples:
```
import { vi } from 'vitest';
const { mock } = vi.hoisted(() => { ... });
vi.mock('module', () => ({ mock }));
```
The import of vi occurs before vi.hoisted, but vi.mock hoisted above import? This can work because `vi` is available at mock registration? There is potential. Standard Vitest supports this order if `vi.hoisted` called before vi.mock. We'll follow typical:
```
import { vi, ... } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import ElementPlus from 'element-plus';
import PointsBreakdown...
import MyPointsView...
import { getMyPoints, getMySettlement, type MyPoints } from '../../api/points';

const { MockApiError } = vi.hoisted(() => { class MockApiError ...});
vi.mock('../../api/client', () => ({ ApiError: MockApiError }));
vi.mock('../../api/points', () => ({ getMyPoints: vi.fn(), getMySettlement: vi.fn() }));
```
Will `vi.mock` be hoisted over imports, but `MockApiError` const from `vi.hoisted` also hoisted. Should be okay.

But we have existing tests `import PointsBreakdown from './PointsBreakdown.vue';` etc. Those imports don't conflict.

We must add `global: { plugins: [ElementPlus] }` to existing component tests. For MyPointsView, same.

Let's write points.spec.ts with all cases.

Potential issue: in points.spec, after `vi.mock('../../api/points', () => ({ getMyPoints: vi.fn(), getMySettlement: vi.fn() }))`, we import `getMyPoints, getMySettlement` from `../../api/points`. Because the module is mocked, the imported functions are mock functions. `vi.mocked(getMyPoints)` works. Good.

But note `vi.mock('../../api/points')` factory doesn't include types, fine.

Now specific component tests with ElementPlus plugins. Need wrap.

Let's examine existing tests expected text:
- `mount(PointsBreakdown, { props: { ... }, global: { plugins: [ElementPlus] }})`.
- `CrossMonthLines` with `global`.
- `FeedbackBadge`.
- `KpiCard`.
- `PointsRateCard`.

No issue.

Now, possible issue with `CrossMonthLines` using `empty-text` prop and Element Plus table, when items empty, wrapper.text includes "暂无跨月任务"? Not tested. For non-empty test, header labels and values.
- But Element Plus el-table might not render text in jsdom initially because table body hidden? It should render. If not, existing tests would fail. Is Element Plus table known to render text in Vitest without ResizeObserver? There may be issue with `ResizeObserver is not defined`. Element Plus table may use ResizeObserver? Let's consider. We are importing full ElementPlus, which might install some global and the table component might use ResizeObserver for column widths? In jsdom, `ResizeObserver` may be undefined. The existing tests are adding ElementPlus. But if Element Plus table requires ResizeObserver, tests could fail. Does Element Plus table use ResizeObserver? It might use `useResizeObserver` from vueuse? In @vue/test-utils/jsdom typical ElementPlus table tests require polyfill? Many tests use ElementPlus without polyfill and table works? Not sure. Element Plus table maybe uses `ResizeObserver` for layout but guards. Could be okay. But to be safe, we could use `el-descriptions` instead of `el-table` for PointsBreakdown, and for CrossMonthLines maybe use `el-table` as spec. CrossMonthLines test expects "预分", "尾款"; el-table. We need pass. Could polyfill `ResizeObserver` in test global? Not allowed? We can add `global.ResizeObserver = ...` in test file, but no any. However not necessary if Element Plus doesn't require.
- In Vitest jsdom, Element Plus may use `window.ResizeObserver`. Could fail with `ResizeObserver is not defined`. I recall Element Plus table uses `ResizeObserver` in `el-table`? It may import from `element-plus` utils that use ResizeObserver. Many ElementPlus Vitest examples have `global.ResizeObserver = vi.fn(() => ({ observe: vi.fn(), unobserve: vi.fn(), disconnect: vi.fn() }))` in setup. But that's external setup, we can't modify readonly config. We can add in test file `beforeAll(() => { if (!window.ResizeObserver) { window.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} }; } })` but that might be needed and allowed in spec? It's test code. But adding a polyfill in test file is okay, not `skip`. Need TypeScript no any: class methods no params? Fine. But global ResizeObserver type maybe exists. We can assign if missing. But if `ResizeObserver` is not defined in jsdom, TypeScript lib dom may have type? It likely does. Could write:
```
if (!('ResizeObserver' in window)) {
  window.ResizeObserver = class ResizeObserver {
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
  };
}
```
But `window.ResizeObserver` type may be a constructor; assigning class okay. Might conflict. We can add as global. But this is extra. Is it safe? Yes.
- Also ElementPlus table may require `matchMedia`. But likely no.

Maybe simpler use `el-descriptions` instead of `el-table` for PointsBreakdown only. CrossMonthLines still el-table. Could the CrossMonthLines test fail due ResizeObserver. If it does, our entire task fails. We can avoid depending on `el-table` rendering complex by using el-table as spec, but maybe test still fine.

Let's search memory: Element Plus `el-table` component in Vitest often needs `ResizeObserver` mock; there is known issue. But pure-admin tests likely already have setup files with polyfills (not in allowed). The repository may have a global test setup that polyfills ResizeObserver. So fine.

Need not add polyfill in our file unless needed. But we don't know. Better not add unless required. Could cause lint issues? No.

Now potential issue with `el-tag` `effect` prop: for `el-tag` type can be success/warning/info etc. `effect="light"`. text. test good.

Now MyPointsView: We import `ElMessage` and use. With full ElementPlus, `ElMessage` may require app.use? We are importing function directly, works. In test, `ElMessage.error` will create message via service. It may require DOM and setTimeout. Fine.

Potential issue in `restoreDefault`: when `searchingDefault` false then `await load()`, `load` sets loading. During `load`, `searchingDefault` false. Skeleton condition `loading || searchingDefault` true. Good. After load, skeleton false. On error catch in restore default, searchingDefault final false, error set, no load, error alert visible because loading false and points null. Satisfies condition: loading/searching false -> error -> alert. Good.

Potential issue when `load` catches non-404 and sets error. `loading` false. Good. `ElMessage` maybe. But if `load` called by retry, `month.value` already set.

Potential issue `getMySettlement(month.value)` is mocked to return null; real API catches errors. In `load`, no catch for getMySettlement separately; if getMySettlement rejects unexpectedly? Type says returns Promise<MySettlementRow | null> but may throw? It catches internally. In mock, we return null. Fine. If real, it catches all, so no rejection.

Potential issue if `findLatestMonthWithData` checks success `await getMyPoints(cursor)`, does not verify data non-null; if mocked return undefined (not throw), it returns cursor. In our mocks always throw or return object. Fine.

Now consider current `MyPointsView.vue` uses `computed` import but we removed. Good.

Now implement final. Need output only JSON meta and file blocks.

We must output entire files. We'll include all six? Files:
- apps/web/src/views/MyPointsView.vue
- apps/web/src/components/points/PointsBreakdown.vue
- apps/web/src/components/points/PointsRateCard.vue
- apps/web/src/components/points/FeedbackBadge.vue
- apps/web/src/components/points/KpiCard.vue
- apps/web/src/components/points/CrossMonthLines.vue
- apps/web/src/components/points/points.spec.ts
Should we include MyPointsView.spec.ts? We decided not. But file range allows. If reviewer expects, not mandatory. The DoD says points.spec.ts. We'll not.

But note task says existing `MyPointsView.spec.ts`? Current file list didn't include it. So not output.

Need ensure `points.spec.ts` update includes new tests and mocks; but if we put view tests there, need import MyPointsView. Good. Let's craft carefully.

Let's write points.spec.ts now.

Potential TypeScript issue in `vi.hoisted` class implementing Error:
```
class MockApiError extends Error {
  readonly code: string;
  readonly status: number;
  readonly details?: Record<string, unknown>;
  readonly requestId?: string;

  constructor(params: { code: string; message: string; status: number; details?: Record<string, unknown>; requestId?: string }) {
    super(params.message);
    this.name = 'ApiError';
    this.code = params.code;
    this.status = params.status;
    this.details = params.details;
    this.requestId = params.requestId;
  }
}
```
- Good. No any.
- `vi.mock('../../api/client', () => ({ ApiError: MockApiError }));` but `ApiError` class in client is used by view. Good.
- Could other modules imported by MyPointsView (FeedbackBadge etc) not need.
- `function notFoundError(): MockApiError { return new MockApiError({code:'NOT_FOUND',message:'未找到',status:404}); }`
- But `MockApiError` type is class. fine.
- `makePoints` uses `planCaps` etc. Need `feedback: string`.
- `realtime` includes all fields.

Now existing component tests with `mount` have object `global: { plugins: [ElementPlus] }`. Should be after props object. Good.

New view tests:
```
describe('my points view default month', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-15T08:00:00Z'));
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });
```
But `vi.clearAllMocks()` afterEach will clear component test mocks? only after each test, before next perhaps okay. But we put within describe only? It applies only to tests in this describe. component tests unaffected. Good.
- In test 1, ensure `getMySettlement` mock set, otherwise after `vi.clearAllMocks` no implementation. We set each test.

But `vi.clearAllMocks()` after each of view tests would clear calls; component tests later in file? Order of tests matters but clear only view tests. Component tests may run after; no mocks needed. Fine.

Test implementation:
```
const pointsMock = vi.mocked(getMyPoints);
const settlementMock = vi.mocked(getMySettlement);
```
inside each.

Note: `vi.mocked(getMyPoints)` after `getMyPoints` is imported and mocked. If vi.mock hoisted, yes.

In test 1, we set implementation:
```
pointsMock.mockImplementation(async (month?: string) => {
  if (month === '2026-10') return makePoints('2026-10');
  throw new MockApiError({ code: 'NOT_FOUND', message: 'not found', status: 404 });
});
settlementMock.mockResolvedValue(null);
```
But TypeScript: `settlementMock.mockResolvedValue(null);` expects MySettlementRow | null, okay.

Test 2:
```
pointsMock.mockImplementation(async (_month?: string) => {
  throw new MockApiError(...);
});
settlementMock.mockResolvedValue(null);
```
`_month` unused; no noUnused? Leading underscore accepted by TS ESLint? If noUnusedParameters enabled, `_month` might be ignored? TS noUnusedParameters ignores params starting with underscore? Yes TypeScript 5.0 maybe, eslint TS may not. But we can omit parameter:
```
pointsMock.mockImplementation(async () => {
 throw ...
});
```
Does mockImplementation accept function with fewer args; yes. Good.

Test 3:
```
await flushPromises();
const previousCalls = pointsMock.mock.calls.map(([month]) => month);
expect(previousCalls).toEqual(['2026-12','2026-11','2026-10']);
const picker = wrapper.findComponent({ name: 'ElDatePicker' });
expect(picker.exists()).toBe(true);
picker.vm.$emit('change', '2026-09');
await flushPromises();
expect(pointsMock.mock.calls.map(([month]) => month)).toEqual(['2026-12','2026-11','2026-10','2026-09']);
expect(wrapper.text()).toContain('58');
```
Potential issue: `wrapper.findComponent({ name: 'ElDatePicker' })` might find but if multiple? only one. Good.
- Need `picker.vm.$emit` available. In Vue Test Utils, `vm` type ComponentPublicInstance; `$emit` exists. Good.
- `ElDatePicker` name maybe `'ElDatePicker'`. If not, picker not found. Could use `wrapper.findComponent({ name: 'ElDatePicker' })`. It should be. To be safer, find input:
```
const input = wrapper.find('.el-date-editor input');
await input.setValue('2026-09');
await input.trigger('change');
```
But ElementPlus date picker internal input maybe read-only? `setValue` on input may work but component may not parse. `findComponent` emit is better to trigger custom logic. I'll use findComponent.
- Need ensure when emitting `change`, our handler's parameter is `'2026-09'`; good. `month` updated by handler. The `el-date-picker` itself may not emit `update:modelValue`, but we don't rely.

Now, possible issue in `points.spec.ts` with `ElementPlus` import and `global.plugins` for `MyPointsView`. We'll use same.

Now, update `MyPointsView.vue` carefully.

Let's craft `findLatestMonthWithData` with `ApiError` condition. Suppose current month call returns data, return. Our test 1 has 2026-12 404, 2026-11 404, 2026-10 data. Fine.

Could there be a TypeScript error because `catch (cause)` type is `unknown` and we `cause instanceof ApiError`; okay.

Potential issue `messageOf` uses `cause instanceof ApiError` but if ApiError is mocked class and cause from real ApiError? In production real. fine. In tests with mocked client class, view imports mocked ApiError class and our thrown MockApiError from same hoisted class; `instanceof` works. Good.
- In points.spec, our `MockApiError` is the same exported from mocked client. Good.

Now, what about `getMySettlement` in view: from mocked points module, `getMySettlement.mockResolvedValue(null)`; good.

Potential issue `vi.clearAllMocks()` after view tests clears mock implementations, but before each we set. fine.

Potential issue with `vi.useFakeTimers()` and Element Plus `ElMessage` if error. No error. Good.

Now, we should double-check no `any`, `@ts-ignore`, v-html, window.prompt/confirm. none.

Now, no hard-coded colors in styles. We don't use hex. But there are CSS variables only. In template Element Plus defaults no color. Good.
- In PointsBreakdown style, `--el-table-border-color: var(--border);` optional. Not necessary.
- But `el-card` default CSS may set background white, we override with var. But `el-card` root class `.rate-card` style background var surface. Good.

Now, potential issue: Element Plus `el-table` default header and border colors not using our tokens, but not hard-coded by us. okay.

Need maybe add `border` prop to `el-table`? We don't need. But `el-table` with no border still has horizontal lines. The spec says card white + 1px border. We wrap? In MyPointsView, PointsBreakdown is inside a card section. Actually in template, PointsBreakdown isn't wrapped in card; it is directly in page and the component itself includes border. We can either wrap components in cards or style component root with border. PointsBreakdown has border in style. PointsRateCard cards have border. KpiCard has border. CrossMonthTables has border. Feedback in card. Settlement card. Fine.
- PointsBreakdown root is `el-table` with class and style border. Good.

Now, we need ensure MyPointsView template doesn't import Base components. Good.

Let's write final files.

Before final, revisit DoD #1 "MyPointsView.vue 中不再 import BaseEmpty/BaseError/BaseLoading." Our import list has no base. good.
#2 uses el-date-picker. good.
#3 findLatestMonthWithData signature `async function findLatestMonthWithData(): Promise<string>`. yes.
#4 handleMonthChange. yes.
#5 order loading||searching -> error -> !points -> data. yes.
#6 el-skeleton/empty/alert/button. yes.
#14 tests all pass (we hope).

Potential issue: `el-date-picker` `@change="handleMonthChange"` but our `handleMonthChange` returns Promise. Vue ignores return. fine.
Potential issue: `el-button @click="load"` returns Promise but fine.
Potential issue: `error` alert is string, `el-alert` title can be string. yes.

Now, consider test `points.spec.ts` existing "展示 A/B/C/D 与总分" with `PointsBreakdown` using `el-table`. In jsdom, Element Plus table may render text with headers and cells, but the table may render in a `<table>` with `tbody` etc. `wrapper.text()` should include. Good.

Potential issue in `PointsBreakdown` style: `.points-breakdown-table :deep(.points-total-row)` may not apply row class due scoped CSS processing. It should. Not relevant to test text.

Potential issue with `rowClass` type. Let's write:
```
type BreakdownRow = { key: string; label: string; value: number };

const rows = computed<BreakdownRow[]>(() => [...]);
function rowClass({ row }: { row: BreakdownRow }): string {
  return row.key === 'total' ? 'points-total-row' : '';
}
```
Could Element Plus prop type use `RowClassName` type that expects `{ row: any; rowIndex: number }`. Our function narrower parameter might compile fail because under strictFunctionTypes, source function `(data:{row:any;rowIndex:number}) => string` assignable to target `({row:BreakdownRow}) => string`? Function parameter is bivariant for method? For function properties, strictFunctionTypes applies contravariantly. A function accepting `{row:any;rowIndex:number}` is assignable to one accepting `{row:BreakdownRow}` but the direction is: we need our function to be assigned to prop expecting callback. Our function `(data:{row:BreakdownRow}) => string` must be assignable to `(data:{row:any;rowIndex:number}) => string`. Parameter type `{row:BreakdownRow}` is narrower than `{row:any;rowIndex:number}`, so under strict contravariance, not assignable. But because `row: any`, `{row:any; rowIndex:number}` is assignable to `{row:BreakdownRow}`? In contravariance we need target param type assignable to source param type? Let's recall: for `const f: (x: A) => B = (x: C) => B`, need C be supertype of A? Actually function receives A values, and implementation parameter C must be assignable from A? For any call with A, implementation expects C, so A must be assignable to C. Thus A (parameter type in target) must be assignable to C (our parameter type). `{row:any; rowIndex:number}` is assignable to `{row:BreakdownRow}` because `any` assignable to BreakdownRow, and extra rowIndex okay. So assignable. Good. It compiles.
Alternatively use `rowClass({ row }: { row: BreakdownRow; rowIndex?: number }): string`. To be safer, type param as `{ row: BreakdownRow }` is likely fine.
- Could avoid rowClass function type entirely by using computed `rowClassName` with `:row-class-name="rowClass"`. We'll accept.

Potential issue `points-breakdown-table :deep(.points-total-row) td` maybe scoped with el-table row class. fine.

Now, KpiCard `v-for="row in rows"` with `row.value` number; no `toFixed`. Good.

Now, PointsRateCard `items` computed typed. We'll use `computed(() => [ { label: 'A 完成率', text: format(props.aRate) } ...]);` Type inference infers {label:string,text:string}[].

Now, in MyPointsView style, if we use `.my-points { background: var(--bg); }`, and parent content might already have padding. But it's okay. Could avoid background to let layout handle; spec says page background var(--bg). We set.

Now, potential issue with existing `el-date-picker` default placeholder. `v-model` month initially empty and disabled false. Good.

Now, let's produce final JSON. Status DONE with concerns: spec mentions import getPeriodByMonth but unused inconsistent; new view tests placed in points.spec.ts rather than MyPointsView.spec.ts per DoD. Need self_review. We can mention these. Also no MyPointsView.spec.ts created despite allow list. That's fine.

But before final, let's ensure output files only allowed. We'll output 7 files.

Let's write MyPointsView.vue full content.

Potential issue: In template, `el-date-picker` `v-model="month"` and `clearable` with `value-format="YYYY-MM"`, when `month` is empty string initial, clearable placeholder. fine.

Potential issue: `handleMonthChange` receives `null` when clear. But in Element Plus, clearable date picker might not emit `change` but `update:modelValue` with null? It likely emits both. Spec says @change. If not emits change, our handler not called on clear. But spec requires. Fine.

Potential issue: If user manually selects date, `@change` handler is called after v-model update. Because `month` v-model already updated by Element Plus. Handler sets again. good.

Potential issue: `ElMessage.error` imported and used. In tests, when load for all 404 no error. In production if error, displays message plus alert, maybe duplicate but acceptable.

Now write.

Need ensure no `import { computed }` in MyPointsView (we don't use). fine.

Let's draft MyPointsView.vue:

```
<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { ElMessage } from 'element-plus';
import FeedbackBadge from '../components/points/FeedbackBadge.vue';
...
import { ApiError } from '../api/client';
import { getMyPoints, getMySettlement, type MyPoints, type MySettlementRow } from '../api/points';

const month = ref('');
const selectedMonth = ref('');
...
```
`selectedMonth` may be reported noUnusedLocals? It's used (assigned and read? Actually not read). But TS noUnusedLocals for variable `selectedMonth` is considered used because `selectedMonth.value = ...` counts as property access, yes. Fine.

`restoreDefault` uses `await load()`. But if `load` catches error and doesn't throw; no issue.
`onMounted(() => { void restoreDefault(); });` using void to avoid Promise rejection. Or `onMounted(async () => { await restoreDefault(); });` But if restoreDefault catches internally. We'll use `onMounted(() => { void restoreDefault(); });` to avoid floating promise? Some lint might complain no-floating-promises if using eslint. Using `void` is fine.
Could use `onMounted(() => { restoreDefault().catch(() => undefined); });` but no need.

We should define `restoreDefault` catching errors from find. Already does.
Maybe `handleMonthChange` returns Promise and called from template with event. If it catches? restore catches internally; load catches. no unhandled.

Now, `findLatestMonthWithData` `await getMyPoints(cursor);` return cursor even if data object null. Could check `const data = await getMyPoints(cursor); return data ? cursor : ...` But type non-null. For "有数据" returning non-null. Fine.
Could use `if (result !== null)` but TypeScript says result type MyPoints always true? no issue. Not necessary.

Now, `prevMonth` with map Number:
```
function prevMonth(monthValue: string): string {
  const [year, monthIndex] = monthValue.split('-').map(Number);
  const date = new Date(year, monthIndex - 2, 1);
```
`year` type number, `monthIndex` number. If `split` length less than 2, destructured undefined but TypeScript may still infer number, because map returns number[] and accessing index beyond could be undefined? Actually TypeScript array destructuring type for tuple? `const [a, b] = string[]` gives string, not string|undefined (unless noUncheckedIndexedAccess). likely fine. `Date` constructor accepts number. Good.
Maybe safer:
```
const [yearText, monthText] = monthValue.split('-');
const year = Number(yearText);
const monthIndex = Number(monthText);
```
Clearer. Let's use this to avoid map(Number) weird. Good.
```
function prevMonth(value: string): string {
  const [yearText, monthText] = value.split('-');
  const year = Number(yearText);
  const monthNumber = Number(monthText);
  const date = new Date(year, monthNumber - 2, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}
```
Type of yearText maybe string, monthText maybe string. fine. `yearText` possibly undefined under noUncheckedIndexedAccess? If that setting true, we'd get string | undefined and Number(undefined) maybe error. Repo likely not noUncheckedIndexedAccess. But to be safe, use `monthValue.split('-') as [string, string]`? That's assertion. Not ideal. The existing spec used map. We'll stick with map simple. `const [year, monthNumber] = monthValue.split('-').map(Number);` works. If noUnchecked, array destructuring from number[] gives number, I think noUnchecked doesn't affect array destructuring? It does? Not sure. We'll use map.

Now, MyPointsView template:

```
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

    <el-skeleton v-if="loading || searchingDefault" :rows="6" animated class="my-points__skeleton" />

    <div v-else-if="error" class="my-points__state">
      <el-alert type="error" :title="error" show-icon :closable="false" />
      <el-button type="primary" @click="load">重试</el-button>
    </div>

    <el-empty v-else-if="!points" description="该月份暂无积分数据，请选择其他月份" />

    <template v-else-if="points">
      <section class="points-card points-card--inline">
        <span class="points-card__label">两档反馈</span>
        <FeedbackBadge :feedback="points.feedback === 'attention' ? 'attention' : 'normal'" />
      </section>

      <PointsBreakdown ... />

      <PointsRateCard ... />

      <KpiCard v-if="points.kpiRaw !== undefined" ... />

      <section class="points-card">
        <h2 class="points-card__title">跨月任务明细</h2>
        <CrossMonthLines :items="points.crossMonthItems ?? []" />
      </section>

      <section class="points-card">
        <h2 class="points-card__title">结算结果</h2>
        <el-empty v-if="!settlement" description="未发布结算" />
        <el-descriptions v-else :column="4" border class="settlement-descriptions">
          <el-descriptions-item label="总分">{{ settlement.totalPoints }}</el-descriptions-item>
...
        </el-descriptions>
      </section>
    </template>
  </section>
</template>
```
Use class `my-points-card` instead of BEM? fine.

Need `PointsRateCard` etc no wrapping. fine.

Style: 
```
.my-points__month { width: 160px; }
```
no color.
`.points-card { ... }`
`.points-card--inline { flex-direction:row; align-items:center; gap:8px; }`
`h2` for `.points-card__title`.

Now, note `crossMonthItems ?? []` if `crossMonthItems` is undefined, okay.

Now, PointsBreakdown component root `el-table` will be direct child of `.my-points` flex column. It has border.

Now, file output.

Let's also ensure no import order issues. Fine.

Now, write points.spec.ts fully. Make sure no `noUnused` issue for `MockApiError`? used. Good.

Potential issue in points.spec: `getMyPoints` import from `'../../api/points'` after mocking; TypeScript may resolve and see original module exports (types) but runtime mocked. fine.
Potential issue `vi.mock` factory returns only `getMyPoints` and `getMySettlement`, but MyPointsView imports `type` only plus these functions, so okay. But if mocked module is used by another import? no.

Potential issue: `vi.mock('../../api/client', () => ({ ApiError: MockApiError }));` but MyPointsView imports `ApiError` from `'../api/client'` (resolved same). Good. But in points.spec, we don't import client. fine.

Now, create `makePoints` function maybe uses `MyPoints` type imported. But `MyPoints` type is erased and doesn't require runtime module, so no issue mocking. Good.

Now, run through test logic:

points.spec top-level:
```
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
...
import MyPointsView from '../../views/MyPointsView.vue';
import { getMyPoints, getMySettlement, type MyPoints } from '../../api/points';
...
```
But `MyPointsView` import will be evaluated before vi.mock? ESM imports are hoisted and executed before top-level `vi.mock`. Vitest hoists vi.mock before imports, so module mock applies. Good. `vi.hoisted` also hoisted. Fine. 
However, this file imports `MyPointsView` before `vi.hoisted`? In source order, import statements first, then vi.hoisted. But vi.mock hoisted above imports. In Vitest, `vi.hoisted` is also hoisted? It is a function, but not hoisted like vi.mock? Actually `vi.hoisted` must be called before any imports? It is designed to be hoisted and returns hoisted values; it can be placed after imports? According to docs, `vi.hoisted` must be top-level and is hoisted. So okay.
But note `MyPointsView` import statement before `vi.mock` may be transformed but Vitest mocks apply to static imports if vi.mock is hoisted. fine.

Potential issue: `vi.mock('../../api/points', ...)` factory returns `getMyPoints: vi.fn()`; but `getMyPoints` function imported by test may be the mocked `vi.fn`, okay. But `getMyPoints` also imported by `MyPointsView`; same mock.

Now, tests order: component tests before view tests. The view tests call `vi.useFakeTimers`, after each real timers. Good. Component tests unaffected.

Now, maybe `vi.clearAllMocks()` inside view describe after each will clear mocks, but then component tests already executed before? Test order persisted in file order; vitest runs in declaration order, so component tests first, view tests later. Good. If view tests before component due hoisting? No.

Now, potential issue with fake timers and `ElMessage` if unexpected error. not.

Now, we should include `global: { plugins: [ElementPlus] }` in MyPointsView mount. Good.

Now, let's write all files. Ensure no trailing spaces. We'll produce.

Need ensure output format: JSON meta then each `<<<FILE path="...">>>` and `<<<END>>>`. No markdown code fence within file? fine.

Let's now craft final.

</details>

{"status":"DONE","files":["apps/web/src/views/MyPointsView.vue","apps/web/src/components/points/PointsBreakdown.vue","apps/web/src/components/points/PointsRateCard.vue","apps/web/src/components/points/FeedbackBadge.vue","apps/web/src/components/points/KpiCard.vue","apps/web/src/components/points/CrossMonthLines.vue","apps/web/src/components/points/points.spec.ts"],"needs":[],"concerns":["规格 2.1 提到新增 import getPeriodByMonth，但回溯算法与 DoD 均基于 getMyPoints；按实际代码为准未引入该未使用依赖。","新增回溯用例按要求放入 points.spec.ts，未创建 MyPointsView.spec.ts（允许但非强制）。"],"self_review":"DoD 1-13 均逐条落实：MyPointsView 不再引用 Base 组件，使用 el-date-picker、findLatestMonthWithData、handleMonthChange 与四态 Element Plus 组件；组件全部改为 Element Plus；现有测试用例名称与断言保留并添加 global.plugins；新增 3 个回溯用例；无 any/@ts-ignore/v-html/window.prompt/window.confirm；颜色仅用 CSS 变量；未改 api/router/stores 等范围外文件。lint/typecheck/test/build 需在仓库执行后最终确认。"}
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

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载积分失败，请稍后重试';
}

function prevMonth(monthValue: string): string {
  const [year, monthNumber] = monthValue.split('-').map(Number);
  const date = new Date(year, monthNumber - 2, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

async function findLatestMonthWithData(): Promise<string> {
  const current = new Date().toISOString().slice(0, 7);
  let cursor = current;

  for (let index = 0; index < 12; index += 1) {
    try {
      await getMyPoints(cursor);
      return cursor;
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 404) {
        cursor = prevMonth(cursor);
        continue;
      }
      throw cause;
    }
  }

  return current;
}

async function load(): Promise<void> {
  if (!month.value) {
    return;
  }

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
    await restoreDefault();
    return;
  }

  selectedMonth.value = value;
  month.value = value;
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
<<<FILE path="apps/web/src/components/points/PointsBreakdown.vue">>>
<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{
  a: number;
  b: number;
  c: number;
  d: number;
  total: number;
}>();

type BreakdownRow = {
  key: string;
  label: string;
  value: number;
};

const rows = computed<BreakdownRow[]>(() => [
  { key: 'A', label: 'A 类', value: props.a },
  { key: 'B', label: 'B 类', value: props.b },
  { key: 'C', label: 'C 类', value: props.c },
  { key: 'D', label: 'D 类', value: props.d },
  { key: 'total', label: '总分', value: props.total },
]);

function rowClass({ row }: { row: BreakdownRow }): string {
  return row.key === 'total' ? 'points-total-row' : '';
}
</script>

<template>
  <el-table
    :data="rows"
    size="small"
    :row-class-name="rowClass"
    class="points-breakdown-table"
  >
    <el-table-column prop="label" label="类别" min-width="120" />
    <el-table-column prop="value" label="分值" min-width="120" align="right" />
  </el-table>
</template>

<style scoped>
.points-breakdown-table {
  width: 100%;
  overflow: hidden;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.points-breakdown-table :deep(.points-total-row) {
  background: var(--accent-soft);
}

.points-breakdown-table :deep(.points-total-row) td {
  color: var(--accent);
  font-weight: 600;
}
</style>

<<<END>>>
<<<FILE path="apps/web/src/components/points/PointsRateCard.vue">>>
<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{
  aRate: number | null | undefined;
  aShare: number | null | undefined;
}>();

function format(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return '—';
  }
  return `${value.toFixed(1)}%`;
}

const items = computed(() => [
  { key: 'rate', label: 'A 完成率', text: format(props.aRate) },
  { key: 'share', label: 'A 占比', text: format(props.aShare) },
]);
</script>

<template>
  <div class="points-rate">
    <el-card
      v-for="item in items"
      :key="item.key"
      shadow="never"
      class="rate-card"
    >
      <div class="rate-item">
        <span class="rate-label">{{ item.label }}</span>
        <span class="rate-value">{{ item.text }}</span>
      </div>
    </el-card>
  </div>
</template>

<style scoped>
.points-rate {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.rate-card {
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.rate-card :deep(.el-card__body) {
  padding: 10px 12px;
}

.rate-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.rate-label {
  font-size: var(--text-xs);
  color: var(--muted);
}

.rate-value {
  font-family: var(--font-display);
  font-size: 20px;
  font-variant-numeric: tabular-nums;
  color: var(--fg);
}
</style>

<<<END>>>
<<<FILE path="apps/web/src/components/points/FeedbackBadge.vue">>>
<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{
  feedback: 'normal' | 'attention';
}>();

const label = computed(() => (props.feedback === 'attention' ? '关注' : '正常'));
const tagType = computed(() =>
  props.feedback === 'attention' ? 'warning' : 'success',
);
</script>

<template>
  <el-tag :type="tagType" effect="light" round>
    {{ label }}
  </el-tag>
</template>

<<<END>>>
<<<FILE path="apps/web/src/components/points/KpiCard.vue">>>
<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{
  kpiRaw: number;
  kpiCapped: number;
  kpiScore: number;
  grade?: string;
}>();

const rows = computed(() => [
  { label: 'KPI 原始分', value: props.kpiRaw },
  { label: 'KPI 封顶分', value: props.kpiCapped },
  { label: 'KPI 结算分', value: props.kpiScore },
]);
</script>

<template>
  <el-card shadow="never" class="kpi-card">
    <div class="kpi-grid">
      <div v-for="row in rows" :key="row.label" class="kpi-item">
        <span class="kpi-label">{{ row.label }}</span>
        <span class="kpi-value">{{ row.value }}</span>
      </div>
      <div class="kpi-item kpi-item--grade">
        <span class="kpi-label">等级</span>
        <span class="kpi-value">{{ grade ?? '—' }}</span>
      </div>
    </div>
  </el-card>
</template>

<style scoped>
.kpi-card {
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.kpi-card :deep(.el-card__body) {
  padding: 10px 12px;
}

.kpi-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 9px;
}

.kpi-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 10px 12px;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.kpi-label {
  font-size: var(--text-xs);
  color: var(--muted);
}

.kpi-value {
  font-family: var(--font-display);
  font-size: 20px;
  font-variant-numeric: tabular-nums;
  color: var(--fg);
}

.kpi-item--grade {
  border-color: var(--accent-border);
  background: var(--accent-soft);
}

.kpi-item--grade .kpi-value {
  color: var(--accent);
}
</style>

<<<END>>>
<<<FILE path="apps/web/src/components/points/CrossMonthLines.vue">>>
<script setup lang="ts">
import type { CrossMonthItem } from '../../api/points';

defineProps<{
  items: CrossMonthItem[];
}>();

function formatPoints(value: number): number {
  return Number(Number(value).toFixed(2));
}
</script>

<template>
  <el-table
    :data="items"
    size="small"
    empty-text="暂无跨月任务"
    class="cross-table"
  >
    <el-table-column prop="taskNo" label="任务编号" min-width="110" />
    <el-table-column prop="title" label="任务标题" min-width="160" />
    <el-table-column prop="month" label="月份" min-width="90" />
    <el-table-column label="预分" min-width="90" align="right">
      <template #default="{ row }">
        {{ formatPoints(row.prepaidPoints) }}
      </template>
    </el-table-column>
    <el-table-column label="尾款" min-width="90" align="right">
      <template #default="{ row }">
        {{ formatPoints(row.tailPoints) }}
      </template>
    </el-table-column>
    <el-table-column label="状态" min-width="90">
      <template #default="{ row }">
        <el-tag
          :type="row.settled ? 'success' : 'info'"
          effect="light"
          round
        >
          {{ row.settled ? '已结算' : '待结算' }}
        </el-tag>
      </template>
    </el-table-column>
  </el-table>
</template>

<style scoped>
.cross-table {
  width: 100%;
  overflow: hidden;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.cross-table :deep(th.el-table__cell) {
  background: var(--surface-2);
  color: var(--muted);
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

function makeNotFoundError(): MockApiError {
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
    const text = wrapper.text();
    expect(text).toContain('A 类');
    expect(text).toContain('46');
    expect(text).toContain('7');
    expect(text).toContain('8');
    expect(text).toContain('3');
    expect(text).toContain('64');
  });
});

describe('points xm lines', () => {
  it('显示预分、尾款与结算状态', () => {
    const wrapper = mount(CrossMonthLines, {
      props: {
        items: [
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
        ],
      },
      global: { plugins: [ElementPlus] },
    });
    const text = wrapper.text();
    expect(text).toContain('预分');
    expect(text).toContain('尾款');
    expect(text).toContain('9.6');
    expect(text).toContain('10.4');
    expect(text).toContain('已结算');
    expect(text).toContain('待结算');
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
    expect(wrapper.text()).toContain('88');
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
    expect(wrapper.text()).toContain('58');
  });
});
<<<END>>>