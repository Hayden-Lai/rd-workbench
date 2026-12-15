# EP-01a2 第 0 轮 frontend 原始回复（2026-12-15 20:00:34 北京时间）

<details><summary>思考过程</summary>

We need modify files per EP-01a2. Need output JSON then full files. Need inspect existing files, specs. We can write only DashboardView.vue, DashboardView.spec.ts, components/dashboard/** (including QuickActionsCard, RoleMetrics, TodoCard, TaskListCard, TeamProgressCard maybe). Need ensure tests pass.

We need understand exact modifications.

Let's parse 7 items:

1. DashboardView.vue header 新建任务 button only when hasPermission('task.create'). Sales no. Add test sales doesn't see button, manager sees.

Currently button always. Need wrap v-if="canCreateTask" maybe computed hasPermission('task.create'). Need import? already usePermission. Add canCreateTask computed.

2. QuickActionsCard sales not render. Currently DashboardView template has `<template v-if="role !== 'sales_ops'"><QuickActionsCard .../></template>`. That already excludes sales_ops! Wait existing file already has v-if role !== 'sales_ops'. So requirement maybe already satisfied? But says sync tests. Could be nothing to modify in template? However QuickActionsCard itself includes sales ops actions but not rendered for sales. The spec says QuickActionsCard sales role not render card (DashboardView v-if exclude sales_ops), other roles unchanged. Already true. Need maybe no code change in QuickActionsCard? But maybe in QuickActionsCard actions show sales ops actions, but component never rendered for sales. Could leave. But task requires "同步修测试": existing tests perhaps don't test quick actions. We need add test sales not rendering? Existing test checks sales not render quick actions? Not currently. Need add test. Also ensure QuickActionsCard import unused? We'll keep.

3. greeting and currentMonth Asia/Shanghai. Current greeting always 早上好. currentMonth uses local `new Date()` and getFullYear etc local timezone, not Asia/Shanghai. Need use Intl.DateTimeFormat with timeZone Asia/Shanghai. For greeting hour: need extract hour in Asia/Shanghai. Could use Intl.DateTimeFormat('en-US', { timeZone:'Asia/Shanghai', hour:'numeric', hour12:false }).formatToParts and get hour. Then map. For month use formatToParts with year/month. Must handle hour "24"? midnight maybe. Use function.

Need test fixed time with vi.useFakeTimers + vi.setSystemTime. Must maybe test greeting/currentMonth. We need integrate with existing tests. Could add describe or tests. Use vi.useFakeTimers carefully after mount? Since component computes on mount. Existing settle uses timers setTimeout 5ms; if fake timers active, need advance. Better set fake timers before mount and use vi.advanceTimersByTimeAsync or run. But current settle uses real promises. Simpler: for fixed time test, call `vi.useFakeTimers(); vi.setSystemTime(new Date('2026-12-11T02:00:00Z'));` before mount; but mount uses async `onMounted`, Promise.resolve etc; flushPromises still okay, but `new Promise(resolve => setTimeout(resolve,5))` will hang unless timers advanced. `settle` loop calls setTimeout with 5ms; with fake timers, promises won't resolve until advance. Could modify settle? But we shouldn't rework maybe. Could create separate with real timers for fixed test? Use vi.useFakeTimers with `shouldAdvanceTime`? Better use `vi.spyOn` on Date? But rule says front-end can new Date. For test can use fake timers and avoid settle loop? After mount, use flushPromises and `vi.runOnlyPendingTimers()` maybe. But the settle function currently uses setTimeout; if fake timers set before, this won't work. Could in fixed test not call settle, use `await flushPromises(); await vi.advanceTimersByTimeAsync(10)` maybe. But onMounted initiates async: load function calls Promise.all mocked resolved, then flushPromises resolves. No setTimeout needed? The settle loop was to handle render; flushPromises may suffice. Use `await flushPromises(); await vi.advanceTimersByTimeAsync(0);` But maybe enough. Or after mount, `await flushPromises(); await vi.runAllTimersAsync(); await flushPromises();`. We'll write fixed test isolated, with `afterEach(() => vi.useRealTimers())` maybe.

Existing tests use real timers. We must not break them. We add describe for greeting with fake timers and restore after. Need ensure vi.clearAllMocks in beforeEach doesn't `vi.useRealTimers`; we add afterEach.

Could use `beforeEach(() => { vi.useRealTimers(); ...})`? Existing beforeEach doesn't. If one test calls fake timers and afterEach restores, okay. But if test fails before afterEach? still afterEach. Add `afterEach(() => { vi.useRealTimers(); });` at top-level. But existing beforeEach clearAllMocks does not reset fake timers; add afterEach. Good.

Test idea:
```
describe('greeting timezone', () => {
  afterEach(() => vi.useRealTimers());

  it('按 Asia/Shanghai 当前小时显示问候', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-11T22:00:00Z')); // Shanghai 12/12 06:00 = 早上好
    const wrapper = mountAs(['engineer'], ['workbench.view','points.view']);
    await flushPromises();
    await vi.runAllTimersAsync();
    await flushPromises();
    expect(wrapper.text()).toContain('早上好');
    expect(wrapper.text()).toContain('2026 年 12 月');
  })
})
```
But need wait for mount onMounted asynchronous. We can use our settle but with fake timers? Maybe use:
```
await flushPromises();
await vi.advanceTimersByTimeAsync(10);
```
That handles onMounted plus maybe load Promise. Could use `await flushPromises(); await vi.advanceTimersByTimeAsync(50); await flushPromises();`.

Also test afternoon/evening maybe one test with multiple times. Could set system time and mount; maybe component computes computed greeting based on reactive? `greeting` computed uses `new Date()` at evaluation, not a ref. Thus changing time after mount won't update. Need remount for each time, or mount and expect. Could parameterized loop with fake timers set before mount. For each hour: unmount, setSystemTime, mount. But settlement with fake timer. We can make a mountClock helper. Add test cases for 06:00 -> 早上好, 12:00 -> 下午好, 18:00 -> 晚上好 maybe "其余" includes 18? 12-17 '下午好', so 18 -> 晚上好. The spec says 5-11 早上好; 12-17 下午好; other 晚上好. So 00-4 and 18-23 are 晚上好. Test 6,12,18.

Need be careful `Intl.DateTimeFormat` in test environment uses actual UTC for given Date. vi.setSystemTime fine.

4. RoleMetrics clickable button add aria-label "查看：待验收". Need update in both button/div? Only clickable button. In template, for button v-if JUMP_MAP[metric.key] add `:aria-label="'查看：' + metric.label"`. For non-clickable no aria maybe not. Add maybe `:aria-label="metric.label"`? Requirement only clickable. Add test? Could add test to spec: find button and expect attributes('aria-label') to be '查看：待验收'. Existing role metrics test uses `[data-key="pendingAcceptance"]`, could assert. But requirement "各有代码或测试对应"; code enough. But we need maybe add test? DoD says 7 modified with code or tests. Add assertion in role metrics test maybe. We'll add.

5. TodoCard error retry button add type="primary" plus link or plain. Currently `<el-button size="small" text type="primary" native-type="button" class="todo-retry" @click="loadQueue">重试</el-button>`. Need change to type="primary" and link or plain. Element Plus button type primary already. `text` is also type? In Element Plus, `text` and `type` can coexist? It has `text` prop? In template currently uses `text` and `type="primary"`. But spec says "加 type=primary 且 link 或 plain 样式二选一". Currently has type primary and text. Maybe `text` is not link/plain; need choose `link` or `plain`. Use `link type="primary"` (link button). Change `text` to `link`. Then style maybe. Test currently finds button text 重试. Good.

goAcceptance router.push with query object not hand encode. Currently:
```
function goAcceptance(taskId: string): void {
  void router.push(`/acceptance?taskId=${encodeURIComponent(taskId)}`);
}
```
Change to:
```
void router.push({ path: '/acceptance', query: { taskId } });
```
Need import type from vue-router? already useRouter.

6. TaskListCard row click use router.push, not window.location.assign. Existing already uses `router.push(\`/tasks/${row.id}\`)`. But requirement says syntax maybe okay; "用 router.push，不用 window.location.assign；补测试断言 push 被以任务详情路径调用。" Existing is already router.push. Maybe no code change? Maybe test needed. Could ensure maybe currently row click on el-table uses @row-click="goTask". Fine. Add test `goTask` uses router.push? But it's already. Check if any `window.location.assign` hidden? No. Need test: after task list row click, pushMock called with '/tasks/1'. Existing tasks data DASHBOARD_DATA tasks empty. Need mock with one task. In test "本月任务列表显示任务编号..." can click row and assert push. Add test maybe new `it('点击任务行跳转任务详情')`. Keep existing names. Good.

But need maybe no code change for TaskListCard except tests. But DoD says each has code or test. Test enough. But maybe requirement says use router.push; existing already. Could mention concerns? Let's verify code: `function goTask(row: TaskSummary): void { void router.push(\`/tasks/${row.id}\`); }` good. `goEmpty` uses router.push. No window.location. So no code needed; test.

7. TeamProgressCard: A circle below show "实际值 / 上限" text (取 api fields). B/C/D bars after show percentage text. Existing TeamProgressCard receives `points?: MyPoints` from DashboardView. MyPoints fields: a,b,c,d,total,planCaps {a,b,c,d}. A actual `points.a` and cap `points.planCaps.a`. So display `{{ points.a }}/{{ points.planCaps.a }}` under circle. B/C/D bars currently show `{{ item.actual }}/{{ item.cap }}` (right side). Requirement says after show percentage text. We need maybe display percentage text (e.g. `60%`) after progress. Current bar-value shows actual/cap. Could additionally show percent. Layout: each bar row has key, el-progress, span bar-value. We can update bar-value to show `${item.rate}%` or maybe both? Requirement: "B/C/D 进度条后显示百分比文本." Could change the right span to `{{ item.rate }}%` maybe but existing tests? There is test maybe expecting? Search given spec no tests for TeamProgressCard percentage. Current existing spec has realtime card and role metrics etc. No TeamProgressCard direct except in dashboard roles test checks existence. Changing bar-value from actual/cap to percentage may be okay but requirement says percentage. Should we preserve actual/cap? It says B/C/D 进度条后显示百分比文本; probably show percentage. We can change `bar-value` to `{{ item.rate }}%` and maybe add title? Under A circle show `实际值 / 上限`: `{{ points?.a ?? 0 }} / {{ points?.planCaps?.a ?? 0 }}`. Could display with text "实际值 / 上限"? The spec says "A 类进度环下方显示「实际值 / 上限」文字". Means maybe label is "实际值 / 上限" as text? Hmm original Chinese: "A 类进度环下方显示「实际值 / 上限」文字（取现有 api 字段...）" Could interpret display actual value / upper limit, not literally the wording. They quote 「实际值 / 上限」 as pattern. We'll show `{{ points.a }}/{{ points.planCaps.a }}` under circle. If API lacks fields, no display and concern. But API has.

For B/C/D: show percentage text after bar. We'll show `{{ item.rate }}%`. But perhaps still want actual/cap? The existing bar already has actual/cap. Requirement says "进度条后显示百分比文本" maybe add percentage, not replace. Let's read: "B/C/D 进度条后显示百分比文本。" After progress bar show percentage text. Current after progress bar is bar-value actual/cap. Could interpret change the text after progress bar to percentage. So replace actual/cap with percentage. They didn't say keep actual/cap. We'll replace with `{{ item.rate }}%`. But maybe test not. Fine.

Need also A under circle maybe implement. We'll add `div class="circle-caption"` perhaps below circle. The current team-progress-body uses flex row: circle and bars. To place text under circle, wrap circle in column. Modify:
```
<div class="circle-wrap">
  <el-progress type="circle" ... />
  <span class="circle-caption">{{ points?.a ?? 0 }}/{{ points?.planCaps?.a ?? 0 }}</span>
</div>
```
CSS.

Need ensure `points` possibly null; hasData computed ensures not null but template still can TypeScript maybe `points?.a`. In template, okay. Add class.

Now QuickActionsCard - maybe no change, but could maybe remove sales-specific actions? Requirement says other roles unchanged; no change. But maybe since v-if already, no code. But maybe dashboard template already has v-if role !== 'sales_ops'. We'll keep. We may not need to modify QuickActionsCard. But task says QuickActionsCard sales role not render card (done in Dashboard). No code needed. Maybe add test.

Need modify RoleMetrics: add aria-label and maybe test. Could also add `:aria-label="'查看：' + metric.label"`.

Need modify DashboardView: role priority comment, canCreateTask computed, header button v-if. Also maybe currentMonth/greeting use Intl. Add comment about role priority.

Need add tests to DashboardView.spec.ts:
- test sales cannot see new task button; manager sees. Could add to dashboard roles describe or new.
- test greeting fixed time.
- role metric aria label maybe.
- task list row click push path.
- quick actions sales not render. Existing dashboard roles test can add expectation `expect(sales.find('[data-testid="quick-actions"]').exists()).toBe(false)`? Actually QuickActionsCard has no data-testid. We can query component or class `.quick-actions`. Maybe add. But better new test? Existing sales test can check. We'll modify.

- manager/engineer sees new task button maybe. Need test both maybe.

Need maintain existing test names not delete. We can edit existing tests as long as names same? "已有测试用例名不得删除" means not delete titles; we can add. Avoid changing titles? We'll keep titles. But modifying assertion inside existing ok.

Need ensure imported QuickActionsCard? Not needed. Maybe we need add `mount` etc.

Let's inspect current tests thoroughly to plan edits:

- imports include `pushMock` hoisted from `useRouter`. Good. We use it for task click. Need ensure pushMock called. It is used in role metrics test. Good.

- `mockedDashboard` etc. Good.

- `getQueue` mocked. Note import from '../components/acceptance/acceptanceApi'. We still mock.

- Existing `settle()` uses real timers and flush. Fine.

Now if we add fake timer test, we need ensure afterEach `vi.useRealTimers()`. But don't conflict with existing beforeEach. We'll add `afterEach(() => { vi.useRealTimers(); });` at top-level after beforeEach? This could run after each test, restoring real timers. Good.

But `vi.setSystemTime` isn't reset by vi.clearAllMocks. afterEach handles.

Potential issue: after fake timers, mockedDashboard promises `mockResolvedValue` immediate; `flushPromises` will resolve with microtasks. The component's `load` uses `new Date()` only for month? getDashboard calls currentMonth maybe in API? Wait component load calls `getDashboard()` without month, so API `currentMonth()` uses new Date().toISOString().slice(0,7). In fake time 2026-12-11T22:00:00Z yields month 2026-12, okay. Dashboard currentMonth in view uses Intl Asia/Shanghai, will render 2026 年 12 月.

Greeting calculation: We'll define function using Intl. Need hour in Asia/Shanghai. Could use:
```
function shanghaiNowParts(): Record<string,string> {
  return new Intl.DateTimeFormat('zh-CN', { timeZone: 'Asia/Shanghai', year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit', hour12:false }).formatToParts(new Date()).reduce...
}
```
But maybe return intl.DateTimeFormat instance to avoid recreate? fine.

But `new Date()` in View okay. Need not use Clock. User said direct new Date.

We'll implement:
```
function shanghaiNowParts(): Intl.DateTimeFormatPart[] {
  return new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    hour: '2-digit',
    hour12: false,
  }).formatToParts(new Date());
}
function getPart(parts, type)...
```
But need hour for greeting. For month we need year/month. One format can give all. Use:
```
const NOW_FORMATTER = new Intl.DateTimeFormat('zh-CN', {
  timeZone: 'Asia/Shanghai',
  year: 'numeric',
  month: '2-digit',
  hour: '2-digit',
  hour12: false,
});
```
But in test, `DateTimeFormat` instances maybe supported. Fine.

However `Intl.DateTimeFormat` with hour12 false and hour '2-digit' might return `24` for midnight? We'll handle `hourNumber = hour === '24' ? 0 : Number(hour)`. Existing TodoCard has similar.

Compute:
```
function shanghaiNowMeta() {
  const parts = NOW_FORMATTER.formatToParts(new Date());
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
  const year = get('year');
  const month = get('month');
  const hour = get('hour');
  const hourNumber = hour === '24' ? 0 : Number(hour);
  return { year, month, hour: hourNumber };
}
```
Then:
```
const currentMonth = computed(() => {
  const { year, month } = shanghaiNowMeta();
  return `${year} 年 ${Number(month)} 月`;
});
const greeting = computed(() => {
  const { hour } = shanghaiNowMeta();
  if (hour >= 5 && hour <= 11) return '早上好...';
  if (hour >= 12 && hour <= 17) return '下午好...';
  return '晚上好...';
});
```
But computed creates new object each time. Fine.

We must note greeting earlier uses `sessionStore.user?.displayName`. Modify:
```
const greeting = computed(() => {
  const { hour } = shanghaiNowMeta();
  const prefix = ...
  return `${prefix}，${sessionStore.user?.displayName ?? '同事'}`;
});
```

Need ensure type of `hour` could be NaN if parts missing; handle `Number.isNaN(hourNumber) ? 0 : hourNumber`.

Add comment role priority. Good.

Now test fake timer: When we call `mountAs`, it uses `mount(DashboardView, { global: { plugins: [pinia, ElementPlus] }})`. DashboardView onMounted calls load, which uses `Promise.all([getDashboard(), getMyPoints()])` with mocks. Since fake timers set, `Promise.resolve` microtasks are still processed when `flushPromises`. `getDashboard` mocked returns Promise.resolve(DASHBOARD_DATA). `flushPromises` uses real `setTimeout`? Actually @vue/test-utils flushPromises uses `new Promise(resolve => setTimeout(resolve, 0))` maybe; with fake timers, it may hang. Hmm important. @vue/test-utils `flushPromises` implementation:
```
export function flushPromises(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}
```
Actually they may use `setTimeout(resolve)`. If fake timers, this setTimeout won't execute unless advance. Our settle loops with setTimeout too; but flushPromises alone won't resolve. So in fake timer test, use `await vi.runAllTimersAsync();` instead of flushPromises. But need await mount returns. We can:
```
const wrapper = mountAs(...)
await vi.runAllTimersAsync();
await flushPromises()? flushPromises will hang because fake timer still active. Could use `await vi.runAllTimersAsync()` then `await Promise.resolve(); await wrapper.vm.$nextTick();`
```
Better in fake test call `await vi.runAllTimersAsync()` which flushes timers and microtasks, then `await nextTick()` maybe. We can import `nextTick`? Not currently. Could use `await wrapper.vm.$nextTick();` after mount. But load uses `Promise.all` with resolved promises. The timers created by mount? onMounted -> load -> API promises. After mount returned, before nextTick maybe onMounted has happened. We can use:
```
const wrapper = mountAs(...);
await vi.advanceTimersByTimeAsync(50);
await vi.runAllTimersAsync();
await nextTick();
```
But not simple.

Alternative avoid fake timers by spying on Date in test. We can use `vi.setSystemTime` with fake timers, but we can after mount use real `flushPromises` by temporarily restoring? Hmm.

Could use `vi.useFakeTimers({ shouldAdvanceTime: true })` or `advanceTimersByTime`. But flushPromises still uses setTimeout and will hang if not advanced. We can call flushPromises and then `advanceTimersByTimeAsync`? `flushPromises` returns a Promise waiting for setTimeout. We can start `const flush = flushPromises(); await vi.advanceTimersByTimeAsync(10); await flush;` That might work if advance runs timers while flush pending. But need know. Actually:
```
const flushPromise = flushPromises();
await vi.advanceTimersByTimeAsync(10);
await flushPromise;
```
Will advance the setTimeout from flushPromises and then await it. But any other timers also advanced. Could do:
```
const wrapper = mountAs(...);
await vi.advanceTimersByTimeAsync(20);
await flushPromises(); // but this creates another timer pending...
```
This is awkward.

Simpler for time test: don't use mount with async load? We could mount component and just check computed `greeting`/`currentMonth` before load? But computed evaluated in template only after render. mount triggers render, computed evaluated; no need to await load to check greeting/month. `greeting` reads session store and `new Date`; `currentMonth` too. We don't need load to complete; the template will render header regardless of loading. But `mount` may call onMounted load and return before it resolves? It triggers onMounted synchronously during mount? In Vue, onMounted hooks executed asynchronously after mount? For test utils, mount returns after component setup but before nextTick? Usually onMounted runs during mount. But we can still inspect `wrapper.text()` right after mount; computed already rendered in initial HTML. Since `loading` initially true, template still includes header and button etc. So we don't need flush at all for checking greeting/month. But header is before `v-if="loading"`? Yes Dashboard header outside skeleton, so rendered even loading. Thus we can set fake timers and immediately inspect. However to unmount, no need to flush. But `mountAs` uses `createPinia`, `useSessionStore` etc. Fine. Then after test `vi.useRealTimers`. No need settle. We'll write:
```
it('按 Asia/Shanghai 当前小时显示问候', () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-12-11T22:00:00Z'));
  const wrapper = mountAs(['engineer'], ['workbench.view','points.view']);
  expect(wrapper.text()).toContain('早上好');
  expect(wrapper.text()).toContain('2026 年 12 月');
  wrapper.unmount();
});
```
But need ensure computed uses fake time. Yes.

Could loop for different hours with fake timers:
```
const cases = [...]
for ... {
  vi.setSystemTime(time);
  const wrapper = mountAs...
  expect(wrapper.text()).toContain(expected)
  wrapper.unmount()
}
```
Doable. After test `afterEach(() => vi.useRealTimers())`.

But the same test might leave pending `load` promises from DashboardView on fake timers. We unmount, but load continues; after unmount maybe unresolved timers? getAll mock resolved promises; no timers except none. getDashboard has no timers. Fine.

But there is `onMounted(load)` which calls load and sets `loading.value=true` synchronously before await? It does:
```
async function load() {
 loading.value = true;
 error.value = '';
 forbidden.value = false;
 try {
 const [dashboard, myPoints] = await Promise.all([...])
```
At time of mount, `load()` immediately executes until first await, returning promise. The `getDashboard()` mock resolves immediate Promise, but await continuation is microtask, no timer. So after unmount fine. But fake timers not advanced, microtasks may still run after? not relevant.

Potential issue `mockedDashboard.mockResolvedValue(DASHBOARD_DATA)` in beforeEach returns Promise.resolve; with fake timers, promises still resolved microtasks. Fine.

Need add `data-testid="quick-actions"`? Maybe not, use class `.quick-actions`. In test can use `wrapper.find('.quick-actions')`. However due el-card rendering class on element, exists. Sales: Dashboard template v-if role !== sales_ops, so no .quick-actions. Add assertion:
```
expect(sales.find('.quick-actions').exists()).toBe(false);
```
But need be careful class `quick-actions` in scoped style compiles? find class works on root el-card class. Should exist in mount. In existing sales test maybe after settle, yes. Add.

Manager visible new task button: In DashboardView header button has no data-testid, we can find buttons with text '新建任务'. But QuickActionsCard also has '新建任务' for non-sales and header has. In manager test with quick actions, two buttons. `wrapper.findAll('button').some(...)`? Existing test maybe. Better add `data-testid="create-task-button"` to header button (in DashboardView) to test. That is allowed and helpful. Add `data-testid="create-task-button"` to el-button. Then test `wrapper.find('[data-testid="create-task-button"]').exists()`. Sales false, manager true. Modify existing sales test? add new test in describe 'dashboard roles':
```
it('销售首页不渲染新建任务主按钮，经理可见', async () => {
  const employee = mountAs(['engineer'], ['workbench.view','points.view']);
  await settle();
  expect(employee.find('[data-testid="create-task-button"]').exists()).toBe(true);
  ...
});
```
But engineer with points.view permission may not have task.create. Need set permissions `['workbench.view','points.view','task.create']`. For sales no task.create. Manager with task.create. We can do:
```
const manager = mountAs(['manager'], ['workbench.view','points.view','task.create']);
await settle();
expect(manager.find('[data-testid="create-task-button"]').exists()).toBe(true);
const sales = mountAs(['sales_ops'], ['workbench.view']);
...
expect(sales.find('[data-testid="create-task-button"]').exists()).toBe(false);
```
Could integrate into existing sales test but better add new.

Also need test multi-role manager+group_leader displays manager. Requirement: Add comment, and test "同时有 manager 与 group_leader 角色时按 manager 展示". Existing role computed returns manager before group_leader due priority. We can test `mountAs(['group_leader','manager'], permission)` and expect team-progress not realtime, because manager level. Need ensure roles array order includes both. session store roles typed RoleCode. Good. Add test:
```
it('同时有 manager 与 group_leader 时按 manager 展示', async () => {
  const wrapper = mountAs(['group_leader','manager'], ['workbench.view','points.view']);
  await settle();
  expect(wrapper.find('[data-testid="team-progress"]').exists()).toBe(true);
  expect(wrapper.find('[data-testid="realtime-score"]').exists()).toBe(false);
});
```
But `mountAs` roles array role order doesn't matter due computed priority checks includes manager before group_leader. Good.

Need role priority comment: in DashboardView role computed add comment `/* 角色优先级与后端一致：sales_ops > boss > manager > group_leader > engineer */`.

Now RoleMetrics aria label and test. Modify test:
```
it('指标卡点击跳转对应页面', async () => {
...
expect(metricButton.attributes('aria-label')).toBe('查看：待验收');
await metricButton.trigger('click');
...
})
```
That changes existing test but name same. Good.

TaskListCard test row click push. Add new test or modify existing "本月任务列表显示..." after expect text, then find row and trigger. But `el-table` row click. Testing row via `wrapper.find('.el-table__row')` maybe. Then `await row.trigger('click')`, expect pushMock with '/tasks/1'. Need ensure el-table renders row. We already mock tasks. Add:
```
it('点击任务行跳转任务详情', async () => { ... })
```
Need import? no. But maybe `el-table` renders rows after tick. Use settle. We'll write new test. But keep existing test name not deleted.

Potential issue: `el-table` row click event uses `@row-click`, our goTask uses router.push. `pushMock` is from useRouter mock. Good.

Need test for QuickActions sales no render? Already in existing sales test add `expect(sales.find('.quick-actions').exists()).toBe(false);`. But QuickActionsCard root el-card has class `quick-actions`; with scoped style, `find('.quick-actions')` likely works. Good.

Now code modifications in detail.

Let's draft DashboardView.vue.

Current script:
```
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { Plus } from '@element-plus/icons-vue';
...
const router = useRouter();
const sessionStore = useSessionStore();
const { hasPermission } = usePermission();
...
const role = computed(() => { ... });
const canViewPoints...
...
const currentMonth = computed(() => { const now = new Date(); return `${now.getFullYear()} 年 ${now.getMonth() + 1} 月`; });
const greeting = computed(() => `早上好，${sessionStore.user?.displayName ?? '同事'}`);
...
```
Modify with helper:
- Add `const canCreateTask = computed(() => hasPermission('task.create'));`
- Role computed comment.
- Define `interface ShanghaiNowMeta`, `function shanghaiNowMeta(): ShanghaiNowMeta` before computed.
- computed currentMonth/greeting using helper.
Maybe function:
```
const SHANGHAI_NOW_FORMATTER = new Intl.DateTimeFormat('zh-CN', {
  timeZone: 'Asia/Shanghai',
  year: 'numeric',
  month: '2-digit',
  hour: '2-digit',
  hour12: false,
});

interface ShanghaiNowMeta {
  year: string;
  month: string;
  hour: number;
}

function getShanghaiNowMeta(): ShanghaiNowMeta {
  const parts = SHANGHAI_NOW_FORMATTER.formatToParts(new Date());
  const get = (type: string) =>
    parts.find((part) => part.type === type)?.value ?? '';
  const month = get('month');
  const hourText = get('hour');
  const parsedHour = Number(hourText);
  return {
    year: get('year'),
    month,
    hour: Number.isFinite(parsedHour) ? parsedHour : 0,
  };
}
```
Need `month` string "12", currentMonth uses Number(month). Good.
Greeting:
```
const greeting = computed(() => {
  const { hour } = getShanghaiNowMeta();
  const prefix = hour >= 5 && hour <= 11 ? '早上好' : hour >= 12 && hour <= 17 ? '下午好' : '晚上好';
  return `${prefix}，${sessionStore.user?.displayName ?? '同事'}`;
});
```
currentMonth:
```
const currentMonth = computed(() => {
  const { year, month } = getShanghaiNowMeta();
  return `${year} 年 ${Number(month)} 月`;
});
```
Potential `month` could be '2'? format month:'2-digit' yields '02'. Number('02') -> 2. Good.

Template header button:
```
<el-button
  v-if="canCreateTask"
  type="primary"
  :icon="Plus"
  data-testid="create-task-button"
  @click="goNewTask"
>
  新建任务
</el-button>
```
If hidden and no button maybe header layout okay.

Now QuickActionsCard maybe no change; but maybe import remains used. Fine.

RoleMetrics: add aria-label to clickable button. Template:
```
:aria-label="`查看：${metric.label}`"
```
Formatting line. Good.

TodoCard: change retry button from `text` to `link` and goAcceptance object query.
```
<el-button
  size="small"
  link
  type="primary"
  native-type="button"
  class="todo-retry"
  @click="loadQueue"
>
  重试
</el-button>
```
Note "link" is boolean prop. In Vue, `link` shorthand true. Good.
`goAcceptance`:
```
function goAcceptance(taskId: string): void {
  void router.push({ path: '/acceptance', query: { taskId } });
}
```
Good.

TaskListCard no code changes unless possibly add data-testid? Not needed. But maybe row click currently `goTask` use router. Test.

TeamProgressCard modify template and style:
```
<div v-else class="team-progress-body">
  <div class="circle-wrap">
    <el-progress ... />
    <span class="circle-caption">
      {{ points?.a ?? 0 }}/{{ points?.planCaps?.a ?? 0 }}
    </span>
  </div>
  <div class="bars">
    <div v-for...>
      ...
      <el-progress ... />
      <span class="bar-value">{{ item.rate }}%</span>
    </div>
  </div>
</div>
```
Need `points` actual type may not have `a`? It does. Good.

CSS add `.circle-wrap { display:flex; flex-direction:column; align-items:center; gap:6px; }` `.circle-caption { font-size:12px; color: var(--muted); font-variant-numeric: tabular-nums; }`. Possibly adjust team-progress-body align-items? Currently align center. Good.

Now spec modifications. Let's design tests exactly.

Current spec has describe 'dashboard roles'. We'll modify existing first test to add quick action sales assert? That test is:
```
it('工程师/经理/BOSS 渲染实时四层卡，销售不渲染', async () => {
 ...
 expect(sales.find('[data-testid="todo-card"]').exists()).toBe(true);
 expect(sales.find('[data-testid="task-list-card"]').exists()).toBe(true);
});
```
Add:
```
expect(sales.find('.quick-actions').exists()).toBe(false);
```
But `quick-actions` class may not exist due scoped? It's el-card class; should. Good.

Add new test in same describe:
```
it('销售看不到新建任务按钮，经理可见', async () => {...});
```
Use settle. Need manager roles and permissions. `mockedDashboard` default DASHBOARD, `mockedPoints` default. Fine.

```
it('同时有 manager 与 group_leader 时按 manager 展示', async () => {
  const wrapper = mountAs(['group_leader', 'manager'], ['workbench.view','points.view']);
  await settle();
  expect(wrapper.find('[data-testid="team-progress"]').exists()).toBe(true);
  expect(wrapper.find('[data-testid="realtime-score"]').exists()).toBe(false);
});
```
Need `RoleCode[]` type accepts union; order typed. Good.

Add greeting tests after dashboard roles maybe:
```
describe('greeting & month', () => {
  afterEach(() => vi.useRealTimers());

  it.each([
    ['2026-12-11T22:00:00Z', '早上好', '2026 年 12 月'],
    ['2026-12-12T05:00:00Z', '下午好', '2026 年 12 月'],
    ['2026-12-12T10:00:00Z', '晚上好', '2026 年 12 月'],
  ])('按 Asia/Shanghai 小时显示问候 %s', (time, expectedGreeting, expectedMonth) => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(time));
    const wrapper = mountAs(['engineer'], ['workbench.view','points.view']);
    expect(wrapper.text()).toContain(expectedGreeting);
    expect(wrapper.text()).toContain(expectedMonth);
    wrapper.unmount();
  });
});
```
But `it.each` syntax in Vitest? Vitest supports `it.each`. Need maybe import `describe, expect, it, vi`. `it.each` exists. Since we already import `it`. Good.

But case time:
- 2026-12-11T22:00:00Z = Dec 12 06:00 Shanghai -> 早上好, Dec 12, 2026 -> "2026 年 12 月". Good.
- 2026-12-12T05:00:00Z = Dec 12 13:00 Shanghai -> 下午好.
- 2026-12-12T10:00:00Z = Dec 12 18:00 Shanghai -> 晚上好.
Good.

But note `Intl.DateTimeFormat('zh-CN', { timeZone:'Asia/Shanghai' ...})` in jsdom Node's Intl may not require full ICU? Node includes full ICU. Fine.

Potential issue `vi.setSystemTime` with fake timers, then mount, DashboardView call onMounted load uses `getDashboard` mock which calls API currentMonth using `new Date().toISOString()` but we don't await. That might create few microtasks. We unmount shortly after; fine.

But after unmount, the `load` from onMounted maybe still unresolved promise with fake timers? It's fine. However because we set fake timers and don't restore until afterEach, subsequent tests? Each case inside it.each is separate test with afterEach? `afterEach` inside describe runs after each test? Yes. Wait `describe('greeting & month', () => { afterEach(...); it.each(...) })` afterEach applies to each. Good. But the test itself uses `vi.useFakeTimers();`. After test runs, afterEach restore real timers. Good.

Need potential if test assertions fail before unmount, afterEach restore. Fine.

Now task row click test. Add in describe 'task list card':
```
it('点击任务行跳转任务详情', async () => {
  mockedDashboard.mockResolvedValue({
    ...DASHBOARD_DATA,
    tasks: [... with id 7],
  });
  const wrapper = mountAs(['engineer'], ['workbench.view','points.view']);
  await settle();
  const row = wrapper.find('.el-table__row');
  expect(row.exists()).toBe(true);
  await row.trigger('click');
  expect(pushMock).toHaveBeenCalledWith('/tasks/7');
});
```
Need `pushMock.mockReset()` in beforeEach. Good.

But existing `settle` after mount includes flush and setTimeout with real timers. Good.

Could duplicate task data. Fine.

Role metrics aria label add to existing test:
```
const metricButton = wrapper.find('[data-key="pendingAcceptance"]');
expect(metricButton.attributes('aria-label')).toBe('查看：待验收');
await metricButton.trigger('click');
...
```
But note there are maybe two buttons with data-key? RoleMetrics only one. Good.

Now maybe QuickActionsCard tests? Not.

Need ensure `mountAs` typed roles `RoleCode[]`, but in new test `['group_leader', 'manager']` okay.

Now potential issue: existing `it('工程师/经理/BOSS 渲染实时四层卡，销售不渲染')` loops role `engineer`,`group_leader`; role computed for group_leader returns engineer -> realtime true; okay. It doesn't test multi-role. New test covers.

Need ensure current greeting test with `mountAs` and fake timers doesn't cause `TypeError` because `new Date()` in `getShanghaiNowMeta` using `Intl.DateTimeFormat` maybe not supports `hour12: false`? It does.

Now maybe need update spec import to include `QuickActionsCard`? no.

Let's consider if adding `data-testid="create-task-button"` to header affects existing tests? no.

Now let's write full file content.

Need ensure syntax exactly and no any.

Let's craft DashboardView.vue full.

Important: role computed has a comment line. Use `// 角色优先级与后端一致：sales_ops > boss > manager > group_leader > engineer`.

Potential TypeScript: `RoleCode` type from shared maybe includes `'sales_ops'` etc. Our session roles includes. `sessionStore.roles.includes('sales_ops')` fine.

Now consider `canCreateTask = computed(() => hasPermission('task.create'))`. `hasPermission` is non-reactive? It is a function from composable returns function reading store. Computed will track permissions state? `hasPermission` accesses sessionStore.permissions via `this.permissions` in store action. In computed, calling `hasPermission` inside will track `permissions` if using Pinia getter? Actually `hasPermission` is action, not getter, but reading `this.permissions` within computed tracks state. Fine. Also if wildcard. Good.

Now `QuickActionsCard` still receives hasAcceptanceReview etc. No changes.

Now TeamProgressCard template, need ensure `points?.planCaps?.a` type number maybe `planCaps.a` number. Good.

Now RoleMetrics: In clickable button line, add aria-label. Need line maybe long; formatting okay.

Now TodoCard retry button: currently `link` attribute and `type="primary"`. Need ensure class has `todo-retry` maybe style margin. Fine.

Now tests. Let's craft full spec content with modifications.

Need be careful to preserve existing import order and no missing. We'll rewrite entire file.

Current spec imports:
```
import { beforeEach, describe, expect, it, vi } from 'vitest';
```
If using `afterEach`, need add. Use `afterEach`. Add `it.each` no import needed. We'll import `{ afterEach, beforeEach, describe, expect, it, vi }`.

Existing `const { pushMock } = vi.hoisted(...)`.

Need add `afterEach(() => { vi.useRealTimers(); });` after beforeEach maybe. But `vi.useRealTimers` can be called even if fake timers not active. Fine.

But careful: `afterEach` currently at top after beforeEach maybe. We'll add before `beforeEach`? It can be anywhere. Add after beforeEach.

Now test code.

Let's draft spec modifications exactly.

Within `describe('dashboard roles', () => { ... })`.

Existing first test: at end add sales quick action assertion. Let's modify:
```
    expect(sales.find('[data-testid="todo-card"]').exists()).toBe(true);
    expect(sales.find('[data-testid="task-list-card"]').exists()).toBe(true);
+   expect(sales.find('.quick-actions').exists()).toBe(false);
  });

+ it('销售看不到新建任务主按钮，经理可见', async () => {
+   const sales = mountAs(['sales_ops'], ['workbench.view']);
+   await settle();
+   expect(sales.find('[data-testid="create-task-button"]').exists()).toBe(false);
+
+   const manager = mountAs(['manager'], ['workbench.view', 'points.view', 'task.create']);
+   await settle();
+   expect(manager.find('[data-testid="create-task-button"]').exists()).toBe(true);
+ });
+
+ it('同时有 manager 与 group_leader 时按 manager 展示', async () => {
+   const wrapper = mountAs(['group_leader', 'manager'], ['workbench.view', 'points.view']);
+   await settle();
+   expect(wrapper.find('[data-testid="team-progress"]').exists()).toBe(true);
+   expect(wrapper.find('[data-testid="realtime-score"]').exists()).toBe(false);
+ });
```
Need unmount? Not necessary but nice. Could add wrapper.unmount etc. Existing first test unmount in loops but sales no unmount. We can leave.

Potential problem: `mountAs(['manager'], ['workbench.view', 'points.view', 'task.create'])`; `points` mock default, `getDashboard` default. Manager `canViewPoints` true so calls `getMyPoints`. Fine.

Now greeting describe after dashboard roles:
```
describe('greeting & month', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it.each([
    ['2026-12-11T22:00:00Z', '早上好', '2026 年 12 月'],
    ['2026-12-12T05:00:00Z', '下午好', '2026 年 12 月'],
    ['2026-12-12T10:00:00Z', '晚上好', '2026 年 12 月'],
  ])('按 Asia/Shanghai 显示 %s 的问候为 %s', (time, greetingText, monthText) => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(time));
    const wrapper = mountAs(['engineer'], ['workbench.view', 'points.view']);
    expect(wrapper.text()).toContain(greetingText);
    expect(wrapper.text()).toContain(monthText);
    wrapper.unmount();
  });
});
```
Need `it.each` test title may include `%s`, okay Vitest supports. But `it` imported. Good.

But `afterEach` inside this describe and top-level afterEach both may restore; top-level afterEach will also run after each test globally. We don't need duplicate. But top-level afterEach perhaps must not interfere? It will always useRealTimers after each test including non-fake tests; that's fine, but could affect performance? No. Could just have top-level afterEach, no need inside. But if we add top-level afterEach, describe-specific not needed. But if global afterEach restores, fine. Let's put top-level afterEach only:
```
afterEach(() => {
  vi.useRealTimers();
});
```
This runs after each. Good. But note afterEach restoration before next test's beforeEach. Good.

Be cautious: `vi.useRealTimers` after each may disable fake timers, but if some other tests (none) rely on fake timers globally? no. Fine.

Maybe we don't need `afterEach` inside describe.

Now task list row click:
```
it('点击任务行跳转任务详情', async () => {
  mockedDashboard.mockResolvedValue({
    ...DASHBOARD_DATA,
    tasks: [
      {
        id: 7,
        taskNo: 'T-107',
        title: '点击跳转任务',
        status: 'active',
        priority: 'P2',
        dueDate: '2026-12-21',
        ownerName: '赵六',
      },
    ],
  });
  const wrapper = mountAs(['engineer'], ['workbench.view', 'points.view']);
  await settle();
  const row = wrapper.find('.el-table__row');
  expect(row.exists()).toBe(true);
  await row.trigger('click');
  expect(pushMock).toHaveBeenCalledWith('/tasks/7');
});
```
Potential issue with Element Plus `el-table` row click event handler may need `await nextTick`; `trigger('click')` returns nextTick; good.

Role metrics test:
```
    const metricButton = wrapper.find('[data-key="pendingAcceptance"]');
    expect(metricButton.attributes('aria-label')).toBe('查看：待验收');
    await metricButton.trigger('click');
```
Good.

Now ensure `aria-label` in RoleMetrics code. Good.

Now maybe need test sales QuickActions not render. Already.

Potential issue: `findComponent(QuickActionsCard)` maybe not imported, but class works.

Now `pushMock` in new task row test is reset in beforeEach. Good.

Now any other tests? Existing `todo card` test etc. Keep unchanged.

Let's ensure in spec we don't use `window.location`. no.

Now code style: must use CSS variables. TeamProgress `circle-caption` uses var. Fine.

Now potential issue: `Intl.DateTimeFormat` in DashboardView computed called each render with new Date; okay. But `SHANGHAI_NOW_FORMATTER` at module top; if test fake timers, formatter created before? Fine.

Need ensure `hour` from parts in zh-CN maybe `上午12`? We specify hour12 false, should numeric. Good.

Now check TypeScript strict no any. In DashboardView helper, `parts.find` returns `Intl.DateTimeFormatPart | undefined` okay. `get` returns string. `Number(hourText)` maybe NaN; `Number.isFinite(parsedHour)` used. Good.

Now test fake timer: `vi.useFakeTimers(); vi.setSystemTime(new Date(time));` `new Date(time)` works even fake. Good.

Potential issue with `getDashboard` mocked in spec: when fake timer test mount, `mountAs` creates Pinia and store; `onMounted(load)` maybe triggers API. Since fake timers active, `getDashboard` promise microtask not run. But header text may still render because loading is true; computed greeting/month computed during initial render. Good. However `data` null, template else-if data not rendered; header still before. Good.

Now we must output full files. We'll need include only allowed paths. We'll output 6 files? DashboardView.vue, DashboardView.spec.ts, QuickActionsCard.vue? We didn't modify QuickActionsCard maybe no output needed? But output format "files": only files we write. We can include only files actually modified. But task allows components/dashboard/**. We need not output unchanged files. However we should output DashboardView.vue, DashboardView.spec.ts, RoleMetrics.vue, TodoCard.vue, TeamProgressCard.vue. TaskListCard no code but we likely don't output if unchanged. But file maybe unchanged, no need. QuickActionsCard unchanged. The output can include only modified files. But requirement says "每个文件一个块". We can output those we changed. But spec asks "写了哪些路径". We'll list changed files: DashboardView.vue, DashboardView.spec.ts, RoleMetrics.vue, TodoCard.vue, TeamProgressCard.vue. Maybe TaskListCard? We didn't modify; no. We might not include. The task's DoD says TaskListCard change via test only, code already satisfied. We can mention in concerns/self_review that code already uses router.push. But files list maybe only changed. Could include TaskListCard unchanged? Not necessary. But output format says "整文件内容", not "只写 modified". We can output only modified files. Fine.

Need ensure if we don't output QuickActionsCard no issue. The instruction "先输出元信息" with files list. Then blocks.

Let's write each file full.

We need carefully rewrite DashboardView.vue. Let's write full:

```
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { Plus } from '@element-plus/icons-vue';
import RoleMetrics from '../components/dashboard/RoleMetrics.vue';
...
const canCreateTask = computed(() => hasPermission('task.create'));

// 角色优先级与后端一致：sales_ops > boss > manager > group_leader > engineer
const role = computed(() => {
...
});

const SHANGHAI_NOW_FORMATTER = new Intl.DateTimeFormat('zh-CN', {
  timeZone: 'Asia/Shanghai',
  year: 'numeric',
  month: '2-digit',
  hour: '2-digit',
  hour12: false,
});

interface ShanghaiNowMeta { ... }

function getShanghaiNowMeta(): ShanghaiNowMeta { ... }

const currentMonth = computed(() => {
  const { year, month } = getShanghaiNowMeta();
  return `${year} 年 ${Number(month)} 月`;
});

const greeting = computed(() => {
  const { hour } = getShanghaiNowMeta();
  const prefix =
    hour >= 5 && hour <= 11
      ? '早上好'
      : hour >= 12 && hour <= 17
        ? '下午好'
        : '晚上好';
  return `${prefix}，${sessionStore.user?.displayName ?? '同事'}`;
});
```
Make sure no prettier issues (nested ternary may be okay but lint may prefer? ESLint no-nested-ternary? Unknown. Better avoid nested ternary maybe use function with if to avoid lint. The existing code uses ternaries elsewhere. But to be safe, use `function greetingPrefix(hour:number)`. Example:
```
function greetingPrefix(hour: number): string {
  if (hour >= 5 && hour <= 11) return '早上好';
  if (hour >= 12 && hour <= 17) return '下午好';
  return '晚上好';
}
```
Then computed uses `greetingPrefix(hour)`. That's clean.
Add function before computed.

So:
```
function greetingPrefix(hour: number): string { ... }
const greeting = computed(() => {
  const { hour } = getShanghaiNowMeta();
  return `${greetingPrefix(hour)}，${sessionStore.user?.displayName ?? '同事'}`;
});
```

Need ensure `roleDescription` unchanged.

Template add v-if and data-testid.

Full file below. We'll ensure all import paths same.

Now RoleMetrics.vue full: We'll modify line:
```
        :aria-label="`查看：${metric.label}`"
```
Need exact spacing.

Full file as original with addition.

TodoCard.vue full: modify goAcceptance and retry button.

TeamProgressCard.vue full: modify template and CSS.

Spec full: Let's write whole spec.

Need ensure no missing imports after adding afterEach. At top:
```
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
```
Then after beforeEach add afterEach. Good.

Let's draft spec with all tests.

Potential issue: `it.each` from Vitest may require `it.each` but if using `it` imported. Fine.

When writing `it.each([...])('按 Asia/Shanghai 显示 %s 的问候为 %s', (time, greetingText, monthText) => {...})`, the `time` parameter type inferred maybe `string`; okay.

Now note existing `mockedQueue` references in beforeEach and tests. Ensure still import and use. Keep all content.

Let's produce final spec carefully.

Maybe before `beforeEach`, add `afterEach` after `beforeEach` as:

```
beforeEach(() => {
  ...
});

afterEach(() => {
  vi.useRealTimers();
});
```

Now in `describe('realtime card')` etc unchanged.

Now maybe the test `销售指标卡过滤积分相关` uses `metrics.text()`; after RoleMetrics aria label, no effect. Good.

Now `role metrics` test name unchanged; we add aria assertion. Good.

Now in `todo card` test, retry button now has `link type primary`. Existing `findAll('button')` finds retry. Fine. `retry?.trigger('click')` still works. Good.

Now `TaskListCard row click test` maybe `pushMock` already reset in beforeEach. The test mounts engineer with tasks; `el-table` row maybe click; `goTask` pushes. Good.

Potential issue Element Plus table row class maybe `.el-table__row` is on `tr`; trigger click should trigger Vue on row. Good.

Now `mockedDashboard.mockResolvedValue(...)` overrides, after previous tests? beforeEach resets. Good.

Now about fake timer test top-level afterEach `vi.useRealTimers` could run after it.each each case; okay.

Let's think: The fake timer test does not `await` on mount's `load`; but `mountAs` calls `mount`, which triggers onMounted and `load`. Because `load` uses `loading.value=true` and calls `Promise.all`. It schedules asynchronous microtasks. But unmount may not await; after test, those microtasks may still run when fake timers active? At end, afterEach calls `vi.useRealTimers`, then microtasks can continue; no issue. But there is a potential unhandled promise? The load promise resolves and sets data, but component unmounted already. Vue handles. Fine.

But maybe when `wrapper.unmount()` is called, if load promise resolved after unmount, setting ref on unmounted component may warn but not fail. In tests, maybe warning. To avoid, we can `await flushPromises`? But fake timer issue. Alternatively don't unmount; test wrapper exists and after test dispose; Vue test utils automatically? It doesn't automatically unmount? Usually mount wrapper persists until test ends, then maybe no issue. Could leave without unmount to avoid component state update after unmount? Hmm if we unmount before load finishes, load continues. If we leave without unmount, wrapper is still mounted but no cleanup until GC? That's worse maybe. But test ends and wrapper still attached to detached element, okay? `@vue/test-utils` doesn't auto unmount unless `enableAutoUnmount`. Hmm.

Could in greeting test avoid load side effects by mocking `getDashboard` and `getMyPoints` as never-resolving? Not good. Could use `vi.useFakeTimers` but simply not mount load? We can temporarily stub `onMounted`? Not.

Could use `mount(DashboardView, { global: ..., shallow: true? })` and maybe not call onMounted? No, mount calls.

I think it's okay. Many tests mount without unmount; Vue test-utils wrappers are cleaned? Not automatic but okay. Existing tests also don't unmount in sales test except loops. Fine.

Better in fake test after assertions, call `wrapper.unmount()` and then `await vi.runAllTimersAsync()`? Hmm runAllTimersAsync after unmount resolves load. We can do:
```
wrapper.unmount();
await vi.runAllTimersAsync();
```
But we are within fake timers; runAllTimersAsync will process timers and microtasks. But load promise resolution is microtask, not timer; `runAllTimersAsync` may still flush microtasks after timers. Should resolve. Could just call `await vi.runAllTimersAsync()` before unmount to flush pending onMounted? Actually load has no timers, only microtasks. `runAllTimersAsync` may also flush microtasks? It returns a promise that will resolve after timers, and after each timer microtasks run. Since no timers, it may noop but still await. Maybe `await Promise.resolve()` enough. But we can just `await vi.runAllTimersAsync();` after mount to let load complete. However time test doesn't need load, but it will resolve. Then `wrapper.unmount()`. Good. But `vi.runAllTimersAsync()` when no timers may resolve immediately and flush microtasks? It's okay. But if there are timers from mount? no. Let's do:
```
const wrapper = mountAs(...);
expect...
await vi.runAllTimersAsync();
wrapper.unmount();
```
But `mountAs` returns wrapper after mount; onMounted load may create promises. `await vi.runAllTimersAsync()` flushes microtasks, then unmount safe. But because fake timers and no timers, `runAllTimersAsync` may just execute pending callbacks? fine.

However `vi.runAllTimersAsync` after `mount` could trigger `settle`? no.

Alternatively use `await vi.advanceTimersByTimeAsync(0);`. We'll just not overcomplicate.

Let's maybe not unmount for fake test to keep simple; afterEach resets timers. Existing system okay. I'll include `await vi.runAllTimersAsync(); wrapper.unmount();` after assertions. But note `runAllTimersAsync` is async; we need make test async. `it.each` callback can be async. Good.

But if `runAllTimersAsync` times out because no timers? It should resolve. Fine.

But what about `flushPromises` not used.

Now let's write spec accordingly.

Potential issue with `it.each` and async callback with afterEach restoration: okay.

Now maybe `vi.useFakeTimers()` should be called with `{ toFake: ['Date'] }` to not fake timers? We need fake Date. Could use `vi.useFakeTimers({ toFake: ['Date'] })` but then setTimeout not faked, and runAllTimers may not. But simpler use standard `vi.useFakeTimers()` and setSystemTime. However this fakes all timers. Our `runAllTimersAsync` handles. Fine.

Actually `vi.useFakeTimers()` by default fakes `setTimeout`, `setInterval`, `Date`, etc. Good.

But `runAllTimersAsync` may not flush microtasks from resolved promises unless timers were scheduled. But load's promise `.then` microtask runs after current macrotask via event loop; when we `await vi.runAllTimersAsync()`, the await itself yields to microtasks, so likely resolved. Fine.

Now maybe `getMyPoints` mock resolves; `getDashboard` calls new Date inside mock? Wait `getDashboard` is mocked entirely; no real API. Good.

Now in DashboardView `load` calls `getDashboard()`. Mock returns data. `Promise.all` awaits. After microtask, `data.value` set. But we don't need.

Now let's generate full spec content. Ensure we include all existing tests and modification.

Need inspect original spec full and reconstruct with modifications. I'll rewrite from earlier content adding changes.

Let's produce spec file:

```
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
...
```
Then rest.

At bottom, don't forget closing.

Now code modifications to files. Let's write each in final.

Before final, let's consider whether `QuickActionsCard` maybe should not be modified but we might need to add `data-testid`? No.

Potential issue with DashboardView role priority comment line: Our comment might be flagged by prettier? fine.

Potential issue: `RoleMetrics.vue` `:aria-label="`查看：${metric.label}`"` may be parsed as string literal in template. Fine. Could use `:aria-label="'查看：' + metric.label"` to avoid backticks. Use simpler `:aria-label="`查看：${metric.label}`"` is valid in Vue template. But if lint disallows template strings? no. Use `:aria-label="'查看：' + metric.label"` to be safe. We'll use string concat.

Modify:
```
        :aria-label="'查看：' + metric.label"
```
Good.

Now TeamProgressCard `bar-value` now shows `{{ item.rate }}%`. But `item.rate` variable computed and already number. Good. Should we maybe display percentage sign? yes.

Now TodoCard `link type="primary"` maybe `link` and `type` both okay. The button is inline link. Good.

Now TaskListCard no code changes, but test. Fine.

Now final thought: We may need to add `data-testid="quick-actions"`? We use `.quick-actions` class. Existing class is `quick-actions` on el-card. Good. If scoped CSS, class still in DOM. Test find works.

Now output JSON. Status likely DONE. But we should mention concerns maybe none. However requirement 7 TeamProgress A under circle uses MyPoints fields; API has them. Good. TaskList code already router.push, no change. In concerns maybe mention "第 6 条 TaskListCard 现有实现已使用 router.push，仅补测试". Also "QuickActionsCard 现有 DashboardView v-if 已排除 sales_ops，未改组件". Include in self_review.

Now let's ensure output only modified paths: `apps/web/src/views/DashboardView.vue`, `apps/web/src/views/DashboardView.spec.ts`, `apps/web/src/components/dashboard/RoleMetrics.vue`, `apps/web/src/components/dashboard/TodoCard.vue`, `apps/web/src/components/dashboard/TeamProgressCard.vue`. Might include `QuickActionsCard.vue` no changes; not output. TaskListCard no changes no output. Good. But D1 says 7 modifications each has code or test; we need mention concerns in JSON. We could also output TaskListCard unchanged? Hmm if we include it unchanged, not necessary and maybe no benefit. Don't.

Now produce final. Ensure each FILE block ends with `<<<END>>>` and no extra text. Use correct path relative to repo root: `apps/web/src/views/DashboardView.vue`.

Let's write full files now.

Double-check DashboardView style unchanged but I must include full. We'll use original style plus maybe no changes. Ensure no missing closing style.

Let's compose DashboardView.vue:

```
<script setup lang="ts">
...
const SHANGHAI_NOW_FORMATTER = new Intl.DateTimeFormat('zh-CN', {
...
});
...
</script>
```
Should `SHANGHAI_NOW_FORMATTER` be const after `ref` declarations and before computed. Fine.

Potential issue with computed `currentMonth`: `Number(month)` could be `NaN` if month not available. But likely. To be robust, `const monthNumber = Number(month); return `${year} 年 ${Number.isFinite(monthNumber) ? monthNumber : month} 月`;`. But not needed. Could do:
```
return `${year} 年 ${Number(month)} 月`;
```
Good.

Now full.

Let's now write final messages.

</details>

```json
{"status":"DONE","files":["apps/web/src/views/DashboardView.vue","apps/web/src/views/DashboardView.spec.ts","apps/web/src/components/dashboard/RoleMetrics.vue","apps/web/src/components/dashboard/TodoCard.vue","apps/web/src/components/dashboard/TeamProgressCard.vue"],"needs":[],"concerns":["第 2 条 QuickActionsCard 在 DashboardView 中原本已通过 v-if 排除 sales_ops，未修改 QuickActionsCard.vue，仅在测试中补充断言。","第 6 条 TaskListCard 现有实现已经使用 router.push，未修改组件，只补了跳转断言。"],"self_review":"7 条修改均已在允许范围内落实：1) 新建任务按钮按 task.create 权限显示并补销售/经理测试；2) 销售不渲染 QuickActionsCard 补测试；3) greeting 与 currentMonth 使用 Intl.DateTimeFormat 按 Asia/Shanghai 计算并补固定时间测试；4) RoleMetrics 可点击指标卡加 aria-label 并补断言；5) TodoCard 重试按钮改 link type=primary、goAcceptance 使用 query 对象；6) TaskListCard 已有 router.push，补行点击跳转测试；7) TeamProgressCard 增加 A 类实际值/上限文字、B/C/D 显示百分比文本。未删除已有用例名；未使用 any/@ts-ignore/v-html/window.prompt/window.confirm。"}
```

<<<FILE path="apps/web/src/views/DashboardView.vue">>>
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { Plus } from '@element-plus/icons-vue';
import RoleMetrics from '../components/dashboard/RoleMetrics.vue';
import TodoCard from '../components/dashboard/TodoCard.vue';
import TaskListCard from '../components/dashboard/TaskListCard.vue';
import RealtimeScoreCard from '../components/dashboard/RealtimeScoreCard.vue';
import TeamProgressCard from '../components/dashboard/TeamProgressCard.vue';
import QuickActionsCard from '../components/dashboard/QuickActionsCard.vue';
import { getDashboard, type DashboardData } from '../api/dashboard';
import { getMyPoints, type MyPoints } from '../api/points';
import { ApiError } from '../api/client';
import { useSessionStore } from '../stores/session';
import { usePermission } from '../composables/usePermission';

const router = useRouter();
const sessionStore = useSessionStore();
const { hasPermission } = usePermission();

const loading = ref(true);
const error = ref('');
const forbidden = ref(false);
const data = ref<DashboardData | null>(null);
const points = ref<MyPoints | null>(null);

const canCreateTask = computed(() => hasPermission('task.create'));

// 角色优先级与后端一致：sales_ops > boss > manager > group_leader > engineer
const role = computed(() => {
  if (sessionStore.roles.includes('sales_ops')) return 'sales_ops';
  if (sessionStore.roles.includes('boss')) return 'boss';
  if (sessionStore.roles.includes('manager')) return 'manager';
  if (sessionStore.roles.includes('group_leader')) return 'group_leader';
  return 'engineer';
});

const canViewPoints = computed(() => hasPermission('points.view'));
const isManagerLevel = computed(
  () => role.value === 'manager' || role.value === 'boss',
);
const isIndividual = computed(
  () => role.value === 'engineer' || role.value === 'group_leader',
);
const showRealtime = computed(() => isIndividual.value);
const showTeamProgress = computed(() => isManagerLevel.value);
const canReviewAcceptance = computed(
  () => role.value !== 'sales_ops' && hasPermission('acceptance.review'),
);
const hasSettlement = computed(
  () => role.value !== 'sales_ops' && hasPermission('settlement.view'),
);

const SHANGHAI_NOW_FORMATTER = new Intl.DateTimeFormat('zh-CN', {
  timeZone: 'Asia/Shanghai',
  year: 'numeric',
  month: '2-digit',
  hour: '2-digit',
  hour12: false,
});

interface ShanghaiNowMeta {
  year: string;
  month: string;
  hour: number;
}

function getShanghaiNowMeta(): ShanghaiNowMeta {
  const parts = SHANGHAI_NOW_FORMATTER.formatToParts(new Date());
  const get = (type: string) =>
    parts.find((part) => part.type === type)?.value ?? '';
  const hourText = get('hour');
  const parsedHour = Number(hourText);
  return {
    year: get('year'),
    month: get('month'),
    hour: Number.isFinite(parsedHour) ? parsedHour : 0,
  };
}

function greetingPrefix(hour: number): string {
  if (hour >= 5 && hour <= 11) return '早上好';
  if (hour >= 12 && hour <= 17) return '下午好';
  return '晚上好';
}

const currentMonth = computed(() => {
  const { year, month } = getShanghaiNowMeta();
  return `${year} 年 ${Number(month)} 月`;
});

const greeting = computed(() => {
  const { hour } = getShanghaiNowMeta();
  return `${greetingPrefix(hour)}，${sessionStore.user?.displayName ?? '同事'}`;
});

const roleDescription = computed(() => {
  if (isManagerLevel.value) return '处理待验收事项，并查看团队本月进度。';
  if (role.value === 'sales_ops') return '跟进支持单与内容需求。';
  return '查看本月任务与积分进度。';
});

function errorMessage(cause: unknown): string {
  if (cause instanceof ApiError) {
    return cause.message;
  }
  return '加载工作台失败，请稍后重试';
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  forbidden.value = false;
  try {
    const [dashboard, myPoints] = await Promise.all([
      getDashboard(),
      canViewPoints.value
        ? getMyPoints().catch((cause: unknown) => {
            if (cause instanceof ApiError && cause.status === 403) {
              return null;
            }
            throw cause;
          })
        : Promise.resolve(null),
    ]);
    data.value = dashboard;
    points.value = myPoints;
  } catch (cause) {
    if (cause instanceof ApiError && cause.status === 403) {
      forbidden.value = true;
    } else {
      error.value = errorMessage(cause);
    }
  } finally {
    loading.value = false;
  }
}

function goNewTask(): void {
  void router.push('/tasks/new');
}

onMounted(load);
</script>

<template>
  <section class="dashboard">
    <header class="dashboard-header">
      <div class="header-left">
        <div class="header-title-row">
          <h1>{{ greeting }}</h1>
          <span class="month-badge">{{ currentMonth }}</span>
        </div>
        <p class="header-description">{{ roleDescription }}</p>
      </div>
      <el-button
        v-if="canCreateTask"
        type="primary"
        :icon="Plus"
        data-testid="create-task-button"
        @click="goNewTask"
      >
        新建任务
      </el-button>
    </header>

    <div v-if="loading" class="page-skeleton" aria-busy="true">
      <el-skeleton :rows="10" animated />
    </div>

    <el-empty v-else-if="forbidden" description="没有查看工作台的权限" />

    <el-alert
      v-else-if="error"
      type="error"
      :closable="false"
      class="page-error"
      show-icon
    >
      <template #title>
        <span>{{ error }}</span>
        <el-button
          size="small"
          text
          type="primary"
          class="retry-button"
          @click="load"
        >
          重试
        </el-button>
      </template>
    </el-alert>

    <template v-else-if="data">
      <RoleMetrics :metrics="data.metrics" :role="role" :loading="false" />

      <div
        class="dashboard-grid"
        :class="{ 'dashboard-grid--single': role === 'sales_ops' }"
      >
        <div class="dashboard-left">
          <TodoCard
            :tasks="data.tasks"
            :role="role"
            :acceptance-review="canReviewAcceptance"
            :loading="false"
          />
          <TaskListCard :tasks="data.tasks" :role="role" :loading="false" />
        </div>

        <div class="dashboard-right">
          <template v-if="showRealtime">
            <RealtimeScoreCard
              :realtime="points?.realtime ?? null"
              :loading="false"
            />
          </template>

          <template v-if="showTeamProgress">
            <TeamProgressCard :points="points" :loading="false" />
          </template>

          <template v-if="role !== 'sales_ops'">
            <QuickActionsCard
              :role="role"
              :has-acceptance-review="canReviewAcceptance"
              :has-settlement="hasSettlement"
            />
          </template>
        </div>
      </div>
    </template>
  </section>
</template>

<style scoped>
.dashboard {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 0 0 8px;
}

.dashboard-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
}

.header-left {
  min-width: 0;
}

.header-title-row {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

h1 {
  margin: 0;
  font-size: 20px;
  font-weight: 600;
  letter-spacing: -0.02em;
  color: var(--fg);
}

.month-badge {
  display: inline-flex;
  align-items: center;
  height: 24px;
  padding: 0 10px;
  border-radius: 999px;
  background: var(--accent-soft);
  color: var(--accent-hover);
  font-size: 12px;
  font-weight: 600;
}

.header-description {
  margin: 2px 0 0;
  color: var(--muted);
  font-size: 13px;
}

.page-skeleton {
  padding: 4px 0;
}

.page-error {
  align-items: flex-start;
}

.retry-button {
  margin-left: 8px;
}

.dashboard-grid {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(280px, 1fr);
  gap: 12px;
  align-items: start;
}

.dashboard-grid--single {
  grid-template-columns: 1fr;
}

.dashboard-left,
.dashboard-right {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 12px;
}

@media (max-width: 1100px) {
  .dashboard-grid {
    grid-template-columns: 1fr;
  }
}
</style>
<<<END>>>

<<<FILE path="apps/web/src/views/DashboardView.spec.ts">>>
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import type { Pinia } from 'pinia';
import type { RoleCode } from '@rdw/shared';
import ElementPlus from 'element-plus';

const { pushMock } = vi.hoisted(() => ({ pushMock: vi.fn() }));

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: pushMock }),
}));

vi.mock('../api/dashboard', () => ({
  getDashboard: vi.fn(),
}));
vi.mock('../api/points', () => ({
  getMyPoints: vi.fn(),
}));
vi.mock('../components/acceptance/acceptanceApi', () => ({
  getQueue: vi.fn(),
}));
vi.mock('echarts/core', () => ({
  init: vi.fn(() => ({
    setOption: vi.fn(),
    showLoading: vi.fn(),
    hideLoading: vi.fn(),
    resize: vi.fn(),
    dispose: vi.fn(),
  })),
  use: vi.fn(),
  getInstanceByDom: vi.fn(),
}));
vi.mock('echarts/charts', () => ({ BarChart: {} }));
vi.mock('echarts/components', () => ({
  GridComponent: {},
  LegendComponent: {},
  TooltipComponent: {},
}));
vi.mock('echarts/renderers', () => ({ CanvasRenderer: {} }));

import DashboardView from './DashboardView.vue';
import RealtimeScoreCard from '../components/dashboard/RealtimeScoreCard.vue';
import { getDashboard } from '../api/dashboard';
import { getMyPoints } from '../api/points';
import { getQueue } from '../components/acceptance/acceptanceApi';
import { useSessionStore } from '../stores/session';

const mockedDashboard = vi.mocked(getDashboard);
const mockedPoints = vi.mocked(getMyPoints);
const mockedQueue = vi.mocked(getQueue);

const DASHBOARD_DATA = {
  metrics: [
    { key: 'monthTasks', label: '本月任务', value: 3 },
    { key: 'completed', label: '本月完成', value: 1 },
    { key: 'points', label: '本月积分', value: 10, unit: '分' },
    { key: 'pendingAcceptance', label: '待验收', value: 1 },
  ],
  tasks: [],
};

const POINTS_DATA = {
  a: 10,
  b: 7,
  c: 8,
  d: 3,
  total: 28,
  aRate: 100,
  aShare: 50,
  feedback: 'normal',
  planCaps: { a: 20, b: 10, c: 10, d: 5 },
  realtime: {
    settled: 0,
    confirmed: 46,
    pending: 5,
    estimatedMax: 0,
    estimatedTotal: 51,
  },
};

const SALES_DATA = {
  metrics: [
    { key: 'supportTickets', label: '我的支持单', value: 1 },
    { key: 'pendingConfirm', label: '待确认', value: 1 },
    { key: 'contentDemands', label: '我的内容需求', value: 1 },
    { key: 'pendingProcess', label: '待处理', value: 1 },
  ],
  tasks: [],
};

const QUEUE_DATA = {
  items: [
    {
      taskId: '12',
      taskNo: 'T-12',
      title: '待验收任务',
      ownerId: '2',
      ownerName: '李四',
      category: 'A',
      workTypeCode: 'A_L',
      submittedAt: '2026-12-12T10:00:00.000Z',
      evidenceText: '证据说明',
      evidenceVersion: 1,
      attachments: [],
      isSelfReview: false,
      sampled: false,
      dueAt: '2026-12-20',
    },
  ],
  page: 1,
  pageSize: 10,
  total: 1,
};

function mountAs(roles: RoleCode[], permissions: string[]) {
  const pinia: Pinia = createPinia();
  setActivePinia(pinia);
  const store = useSessionStore();
  store.$patch({ roles, permissions });
  return mount(DashboardView, {
    global: {
      plugins: [pinia, ElementPlus],
    },
  });
}

async function settle(): Promise<void> {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    await flushPromises();
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
}

beforeEach(() => {
  vi.clearAllMocks();
  pushMock.mockReset();
  mockedDashboard.mockResolvedValue(DASHBOARD_DATA);
  mockedPoints.mockResolvedValue(POINTS_DATA);
  mockedQueue.mockResolvedValue({ items: [], page: 1, pageSize: 10, total: 0 });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('dashboard roles', () => {
  it('工程师/经理/BOSS 渲染实时四层卡，销售不渲染', async () => {
    for (const role of ['engineer', 'group_leader'] as RoleCode[]) {
      const wrapper = mountAs([role], ['workbench.view', 'points.view']);
      await settle();
      expect(wrapper.find('[data-testid="realtime-score"]').exists()).toBe(true);
      expect(wrapper.find('[data-testid="team-progress"]').exists()).toBe(false);
      wrapper.unmount();
    }

    for (const role of ['manager', 'boss'] as RoleCode[]) {
      const wrapper = mountAs([role], ['workbench.view', 'points.view']);
      await settle();
      expect(wrapper.find('[data-testid="team-progress"]').exists()).toBe(true);
      expect(wrapper.find('[data-testid="realtime-score"]').exists()).toBe(false);
      wrapper.unmount();
    }

    mockedDashboard.mockResolvedValue(SALES_DATA);
    const sales = mountAs(['sales_ops'], ['workbench.view']);
    await settle();
    expect(sales.find('[data-testid="realtime-score"]').exists()).toBe(false);
    expect(sales.find('[data-testid="team-progress"]').exists()).toBe(false);
    expect(sales.text()).toContain('我的支持单');
    expect(sales.text()).not.toContain('本月积分');
    expect(sales.find('[data-testid="todo-card"]').exists()).toBe(true);
    expect(sales.find('[data-testid="task-list-card"]').exists()).toBe(true);
    expect(sales.find('.quick-actions').exists()).toBe(false);
  });

  it('销售看不到新建任务主按钮，经理可见', async () => {
    const sales = mountAs(['sales_ops'], ['workbench.view']);
    await settle();
    expect(sales.find('[data-testid="create-task-button"]').exists()).toBe(false);

    const manager = mountAs(
      ['manager'],
      ['workbench.view', 'points.view', 'task.create'],
    );
    await settle();
    expect(manager.find('[data-testid="create-task-button"]').exists()).toBe(true);
  });

  it('同时有 manager 与 group_leader 时按 manager 展示', async () => {
    const wrapper = mountAs(
      ['group_leader', 'manager'],
      ['workbench.view', 'points.view'],
    );
    await settle();
    expect(wrapper.find('[data-testid="team-progress"]').exists()).toBe(true);
    expect(wrapper.find('[data-testid="realtime-score"]').exists()).toBe(false);
  });
});

describe('greeting & month', () => {
  it.each([
    ['2026-12-11T22:00:00Z', '早上好', '2026 年 12 月'],
    ['2026-12-12T05:00:00Z', '下午好', '2026 年 12 月'],
    ['2026-12-12T10:00:00Z', '晚上好', '2026 年 12 月'],
  ])(
    '按 Asia/Shanghai 显示 %s 的问候为 %s',
    async (time, greetingText, monthText) => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date(time));

      const wrapper = mountAs(['engineer'], ['workbench.view', 'points.view']);
      expect(wrapper.text()).toContain(greetingText);
      expect(wrapper.text()).toContain(monthText);

      await vi.runAllTimersAsync();
      wrapper.unmount();
    },
  );
});

describe('realtime card', () => {
  it('显示四层、预计上限与过程参考文案', () => {
    const wrapper = mount(RealtimeScoreCard, {
      props: { realtime: POINTS_DATA.realtime },
      global: { plugins: [ElementPlus] },
    });
    const text = wrapper.text();
    expect(text).toContain('已结算');
    expect(text).toContain('已确认');
    expect(text).toContain('待确认');
    expect(text).toContain('最多可再得');
    expect(text).toContain('预计上限');
    expect(text).toContain('过程参考，以结算为准');
  });
});

describe('todo card', () => {
  it('有验收权限的角色渲染我待处理卡片并调用待验收队列', async () => {
    mockedQueue.mockResolvedValue(QUEUE_DATA);

    const wrapper = mountAs(['boss'], ['workbench.view', 'acceptance.review']);
    await settle();

    expect(mockedQueue).toHaveBeenCalledWith({ status: 'pending', pageSize: 10 });
    const todoCard = wrapper.find('[data-testid="todo-card"]');
    expect(todoCard.exists()).toBe(true);
    expect(todoCard.text()).toContain('T-12');
    expect(todoCard.text()).toContain('待验收任务');
    expect(todoCard.text()).toContain('去验收');
  });

  it('BOSS 通配符权限可触发验收队列', async () => {
    mockedQueue.mockResolvedValue(QUEUE_DATA);

    const wrapper = mountAs(['boss'], ['workbench.view', '*']);
    await settle();

    expect(mockedQueue).toHaveBeenCalledWith({ status: 'pending', pageSize: 10 });
    expect(wrapper.find('[data-testid="todo-card"]').exists()).toBe(true);
    expect(wrapper.text()).toContain('待验收任务');
  });

  it('工程师不调用验收队列', async () => {
    const wrapper = mountAs(['engineer'], ['workbench.view', 'points.view']);
    await settle();

    expect(mockedQueue).not.toHaveBeenCalled();
    expect(wrapper.find('[data-testid="todo-card"]').exists()).toBe(true);
  });

  it('待处理为空时显示原因说明和下一步', async () => {
    const wrapper = mountAs(['engineer'], ['workbench.view', 'points.view']);
    await settle();

    const todoCard = wrapper.find('[data-testid="todo-card"]');
    expect(todoCard.text()).toContain('暂无待处理任务');
    expect(todoCard.text()).toContain('去我的计划与任务');
  });

  it('验收队列加载失败显示错误与重试按钮，点击重试再次请求', async () => {
    mockedQueue
      .mockRejectedValueOnce(new Error('网络错误'))
      .mockResolvedValueOnce(QUEUE_DATA);

    const wrapper = mountAs(['boss'], ['workbench.view', 'acceptance.review']);
    await settle();

    expect(wrapper.text()).toContain('待验收列表加载失败');
    const retry = wrapper
      .findAll('button')
      .find((button) => button.text().includes('重试'));
    expect(retry).toBeTruthy();
    await retry?.trigger('click');
    await settle();

    expect(mockedQueue).toHaveBeenCalledTimes(2);
    expect(wrapper.text()).toContain('待验收任务');
  });
});

describe('task list card', () => {
  it('本月任务为空时显示空状态与去我的计划与任务按钮', async () => {
    const wrapper = mountAs(['engineer'], ['workbench.view', 'points.view']);
    await settle();

    const taskListCard = wrapper.find('[data-testid="task-list-card"]');
    expect(taskListCard.text()).toContain('暂无本月任务');
    expect(taskListCard.text()).toContain('去我的计划与任务');
  });

  it('本月任务列表显示任务编号、标题、负责人、截止日期、状态', async () => {
    mockedDashboard.mockResolvedValue({
      ...DASHBOARD_DATA,
      tasks: [
        {
          id: 1,
          taskNo: 'T-100',
          title: '测试任务',
          status: 'active',
          priority: 'P1',
          dueDate: '2026-12-20',
          ownerName: '张三',
        },
      ],
    });

    const wrapper = mountAs(['engineer'], ['workbench.view', 'points.view']);
    await settle();

    const taskListCard = wrapper.find('[data-testid="task-list-card"]');
    expect(taskListCard.text()).toContain('T-100');
    expect(taskListCard.text()).toContain('测试任务');
    expect(taskListCard.text()).toContain('张三');
    expect(taskListCard.text()).toContain('2026-12-20');
    expect(taskListCard.text()).toContain('进行中');
  });

  it('点击任务行跳转任务详情', async () => {
    mockedDashboard.mockResolvedValue({
      ...DASHBOARD_DATA,
      tasks: [
        {
          id: 7,
          taskNo: 'T-107',
          title: '点击跳转任务',
          status: 'active',
          priority: 'P2',
          dueDate: '2026-12-21',
          ownerName: '赵六',
        },
      ],
    });

    const wrapper = mountAs(['engineer'], ['workbench.view', 'points.view']);
    await settle();

    const row = wrapper.find('.el-table__row');
    expect(row.exists()).toBe(true);
    await row.trigger('click');

    expect(pushMock).toHaveBeenCalledWith('/tasks/7');
  });
});

describe('role metrics', () => {
  it('指标卡点击跳转对应页面', async () => {
    const wrapper = mountAs(['manager'], ['workbench.view', 'acceptance.review']);
    await settle();

    const metricButton = wrapper.find('[data-key="pendingAcceptance"]');
    expect(metricButton.attributes('aria-label')).toBe('查看：待验收');
    await metricButton.trigger('click');

    expect(pushMock).toHaveBeenCalledWith('/acceptance');
  });

  it('销售指标卡过滤积分相关', async () => {
    mockedDashboard.mockResolvedValue(SALES_DATA);
    const wrapper = mountAs(['sales_ops'], ['workbench.view']);
    await settle();

    const metrics = wrapper.find('[data-testid="role-metrics"]');
    expect(metrics.text()).not.toContain('本月积分');
    expect(metrics.text()).not.toContain('分');
  });
});
<<<END>>>

<<<FILE path="apps/web/src/components/dashboard/RoleMetrics.vue">>>
<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import type { Component } from 'vue';
import {
  MessageBox,
  Calendar,
  CircleCheck,
  Star,
  Trophy,
  Service,
  QuestionFilled,
  Document,
  FolderOpened,
  Odometer,
} from '@element-plus/icons-vue';
import type { DashboardMetric } from '../../api/dashboard';

const METRIC_ICONS: Record<string, Component> = {
  pendingAcceptance: MessageBox,
  monthTasks: Calendar,
  completed: CircleCheck,
  points: Star,
  teamPoints: Trophy,
  companyPoints: Trophy,
  supportTickets: Service,
  pendingConfirm: QuestionFilled,
  contentDemands: Document,
  pendingProcess: FolderOpened,
};

const JUMP_MAP: Record<string, string> = {
  pendingAcceptance: '/acceptance',
  monthTasks: '/my-work',
  completed: '/my-work',
  points: '/points',
  teamPoints: '/points',
  companyPoints: '/points',
  supportTickets: '/support',
  pendingConfirm: '/support',
  contentDemands: '/content',
  pendingProcess: '/content',
};

const props = defineProps<{
  metrics: DashboardMetric[];
  role: string;
  loading?: boolean;
}>();

const router = useRouter();

const visibleMetrics = computed(() => {
  if (props.role !== 'sales_ops') {
    return props.metrics;
  }
  return props.metrics.filter(
    (item) => !/score|points/i.test(item.key) && !/分/.test(item.label),
  );
});

function iconFor(metric: DashboardMetric): Component {
  return METRIC_ICONS[metric.key] ?? Odometer;
}

function navigate(metric: DashboardMetric): void {
  const path = JUMP_MAP[metric.key];
  if (path) {
    void router.push(path);
  }
}

function displayValue(metric: DashboardMetric): string {
  if (typeof metric.value === 'string' && metric.value.trim() === '') {
    return '—';
  }
  return String(metric.value);
}
</script>

<template>
  <div class="role-metrics" data-testid="role-metrics">
    <el-card
      v-for="metric in visibleMetrics"
      :key="metric.key"
      class="metric-card"
      shadow="never"
      :body-class="['metric-card-body']"
    >
      <button
        v-if="JUMP_MAP[metric.key]"
        type="button"
        class="metric-button metric-button--clickable"
        :data-key="metric.key"
        :aria-label="'查看：' + metric.label"
        @click="navigate(metric)"
      >
        <el-icon class="metric-icon">
          <component :is="iconFor(metric)" />
        </el-icon>
        <div class="metric-content">
          <div v-if="loading" class="metric-value-skeleton">
            <el-skeleton :rows="1" animated />
          </div>
          <div v-else class="metric-value">
            {{ displayValue(metric) }}<small v-if="metric.unit" class="metric-unit">{{ metric.unit }}</small>
          </div>
          <div class="metric-label">{{ metric.label }}</div>
        </div>
      </button>
      <div
        v-else
        class="metric-button"
        :data-key="metric.key"
      >
        <el-icon class="metric-icon">
          <component :is="iconFor(metric)" />
        </el-icon>
        <div class="metric-content">
          <div v-if="loading" class="metric-value-skeleton">
            <el-skeleton :rows="1" animated />
          </div>
          <div v-else class="metric-value">
            {{ displayValue(metric) }}<small v-if="metric.unit" class="metric-unit">{{ metric.unit }}</small>
          </div>
          <div class="metric-label">{{ metric.label }}</div>
        </div>
      </div>
    </el-card>
  </div>
</template>

<style scoped>
.role-metrics {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}

.metric-card {
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.metric-card-body {
  padding: 0;
}

.metric-button {
  position: relative;
  display: flex;
  text-align: left;
  width: 100%;
  min-width: 0;
  padding: 12px 36px 12px 14px;
  border: 0;
  border-radius: var(--r-lg);
  background: transparent;
  color: var(--fg);
  cursor: default;
}

.metric-button--clickable {
  cursor: pointer;
}

.metric-button:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: -2px;
}

.metric-icon {
  position: absolute;
  top: 12px;
  right: 12px;
  color: var(--muted);
  font-size: 16px;
}

.metric-content {
  min-width: 0;
}

.metric-value-skeleton {
  height: 32px;
  margin-top: 4px;
}

.metric-value {
  font-family: var(--font-display);
  font-size: 28px;
  font-weight: 600;
  line-height: 1.15;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
}

.metric-unit {
  font-family: var(--font-sans);
  font-size: 11px;
  font-weight: 400;
  color: var(--muted);
  margin-left: 3px;
}

.metric-label {
  margin-top: 4px;
  font-size: 13px;
  color: var(--muted);
}

@media (max-width: 1100px) {
  .role-metrics {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
<<<END>>>

<<<FILE path="apps/web/src/components/dashboard/TodoCard.vue">>>
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import {
  getQueue,
  type AcceptanceQueueItem,
} from '../acceptance/acceptanceApi';
import type { TaskSummary } from '../../api/dashboard';

const ACTIVE_TASK_STATUSES = new Set(['todo', 'active', 'blocked', 'rejected']);

const props = withDefaults(
  defineProps<{
    tasks: TaskSummary[];
    role: string;
    acceptanceReview: boolean;
    loading?: boolean;
  }>(),
  { acceptanceReview: false, loading: false },
);

const router = useRouter();

const queueLoading = ref(false);
const queueError = ref(false);
const queueItems = ref<AcceptanceQueueItem[]>([]);
const queueTotal = ref(0);

const todoTasks = computed(() => {
  if (props.role === 'sales_ops') {
    return props.tasks;
  }
  return props.tasks.filter((task) => ACTIVE_TASK_STATUSES.has(task.status));
});

const morePath = computed(() => {
  if (props.acceptanceReview) return '/acceptance';
  if (props.role === 'sales_ops') return '/support';
  return '/my-work';
});

const emptyDescription = computed(() => {
  if (props.acceptanceReview) return '暂无待验收任务';
  if (props.role === 'sales_ops') return '暂无待处理的销售事项';
  return '暂无待处理任务';
});

const emptyActionText = computed(() => {
  if (props.acceptanceReview) return '去验收中心';
  if (props.role === 'sales_ops') return '去支持中心';
  return '去我的计划与任务';
});

function formatSubmittedAt(value: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value.slice(0, 16).replace('T', ' ');
  }
  const parts = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const get = (type: string) =>
    parts.find((part) => part.type === type)?.value ?? '';
  const hour = get('hour') === '24' ? '00' : get('hour');
  return `${get('year')}-${get('month')}-${get('day')} ${hour}:${get('minute')}`;
}

function statusLabel(status: string): string {
  const labels: Record<string, string> = {
    draft: '草稿',
    todo: '待开始',
    active: '进行中',
    blocked: '阻塞',
    pending: '待验收',
    accepted: '已验收',
    rejected: '已驳回',
    cancelled: '已取消',
  };
  return labels[status] ?? status;
}

function dotClass(status: string): string {
  const map: Record<string, string> = {
    draft: 'dot--draft',
    todo: 'dot--idle',
    active: 'dot--active',
    blocked: 'dot--blocked',
    pending: 'dot--pending',
    accepted: 'dot--accepted',
    cancelled: 'dot--cancelled',
    rejected: 'dot--danger',
  };
  return map[status] ?? 'dot--idle';
}

async function loadQueue(): Promise<void> {
  queueLoading.value = true;
  queueError.value = false;
  try {
    const result = await getQueue({ status: 'pending', pageSize: 10 });
    queueItems.value = result.items;
    queueTotal.value = Number.isFinite(result.total)
      ? result.total
      : result.items.length;
  } catch {
    queueError.value = true;
    queueItems.value = [];
    queueTotal.value = 0;
  } finally {
    queueLoading.value = false;
  }
}

function goMore(): void {
  void router.push(morePath.value);
}

function goAcceptance(taskId: string): void {
  void router.push({ path: '/acceptance', query: { taskId } });
}

function goTask(taskId: number): void {
  void router.push(`/tasks/${taskId}`);
}

onMounted(() => {
  if (props.acceptanceReview) {
    void loadQueue();
  }
});
</script>

<template>
  <el-card class="todo-card" shadow="never" data-testid="todo-card">
    <template #header>
      <div class="todo-header">
        <div class="todo-header-left">
          <span class="todo-title">我待处理</span>
          <el-tag
            v-if="acceptanceReview"
            size="small"
            type="info"
            class="todo-tag"
          >
            {{ queueTotal }}
          </el-tag>
        </div>
        <el-button link type="primary" class="todo-more" @click="goMore">
          查看全部
        </el-button>
      </div>
    </template>

    <div v-if="acceptanceReview">
      <el-skeleton v-if="loading || queueLoading" :rows="3" animated />
      <template v-else-if="queueError">
        <el-alert
          type="error"
          :closable="false"
          show-icon
          class="todo-error"
        >
          <template #title>待验收列表加载失败</template>
        </el-alert>
        <el-button
          size="small"
          link
          type="primary"
          native-type="button"
          class="todo-retry"
          @click="loadQueue"
        >
          重试
        </el-button>
      </template>
      <el-empty
        v-else-if="queueItems.length === 0"
        :description="emptyDescription"
      >
        <el-button link type="primary" @click="goMore">
          {{ emptyActionText }}
        </el-button>
      </el-empty>
      <ul v-else class="todo-list">
        <li
          v-for="item in queueItems"
          :key="item.taskId"
          class="todo-item"
        >
          <span class="dot dot--pending"></span>
          <div class="todo-item-main">
            <span class="todo-item-title">{{ item.taskNo }} · {{ item.title }}</span>
            <span class="todo-item-meta">
              {{ item.ownerName }} · 提交 {{ formatSubmittedAt(item.submittedAt) }}
            </span>
          </div>
          <el-button
            link
            type="primary"
            class="todo-item-link"
            @click="goAcceptance(item.taskId)"
          >
            去验收
          </el-button>
        </li>
      </ul>
    </div>

    <template v-else>
      <el-skeleton v-if="loading" :rows="3" animated />
      <el-empty
        v-else-if="todoTasks.length === 0"
        :description="emptyDescription"
      >
        <el-button link type="primary" @click="goMore">
          {{ emptyActionText }}
        </el-button>
      </el-empty>
      <ul v-else class="todo-list">
        <li
          v-for="task in todoTasks"
          :key="task.id"
          class="todo-item todo-item--clickable"
          @click="goTask(task.id)"
        >
          <span class="dot" :class="dotClass(task.status)"></span>
          <div class="todo-item-main">
            <span class="todo-item-title">{{ task.title }}</span>
            <span class="todo-item-meta">
              {{ task.ownerName }} · 截止 {{ task.dueDate }}
            </span>
          </div>
          <span class="todo-status">{{ statusLabel(task.status) }}</span>
        </li>
      </ul>
    </template>
  </el-card>
</template>

<style scoped>
.todo-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
}

.todo-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.todo-header-left {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.todo-title {
  font-size: 15px;
  font-weight: 600;
}

.todo-tag {
  margin-left: 4px;
}

.todo-more {
  font-size: 12px;
}

.todo-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  list-style: none;
  margin: 0;
  padding: 0;
}

.todo-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 11px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface);
}

.todo-item--clickable {
  cursor: pointer;
}

.todo-item--clickable:hover {
  border-color: var(--accent-border);
}

.todo-item-main {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.todo-item-title {
  font-size: 12.5px;
  font-weight: 550;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.todo-item-meta {
  font-size: 10.5px;
  color: var(--muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.todo-item-link {
  flex-shrink: 0;
  font-size: 12px;
}

.todo-status {
  flex-shrink: 0;
  font-size: 11px;
  color: var(--muted);
}

.todo-error {
  align-items: flex-start;
  margin-bottom: 8px;
}

.todo-retry {
  margin: 0;
}

.dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex: none;
  background: var(--muted);
}

.dot--draft { background: var(--muted); }
.dot--idle { background: var(--muted); }
.dot--active { background: var(--meta); }
.dot--blocked { background: var(--danger); }
.dot--pending { background: var(--warn); }
.dot--accepted { background: var(--success); }
.dot--cancelled { background: var(--faint); }
.dot--danger { background: var(--danger); }
</style>
<<<END>>>

<<<FILE path="apps/web/src/components/dashboard/TeamProgressCard.vue">>>
<script setup lang="ts">
import { computed } from 'vue';
import type { MyPoints } from '../../api/points';

const props = withDefaults(
  defineProps<{
    points?: MyPoints | null;
    loading?: boolean;
  }>(),
  { points: null, loading: false },
);

const hasData = computed(() => {
  const caps = props.points?.planCaps;
  if (!caps) return false;
  return (
    (caps.a ?? 0) > 0 ||
    (caps.b ?? 0) > 0 ||
    (caps.c ?? 0) > 0 ||
    (caps.d ?? 0) > 0
  );
});

const rateA = computed(() => {
  const cap = props.points?.planCaps?.a ?? 0;
  const actual = props.points?.a ?? 0;
  return cap > 0 ? Math.min(Math.round((actual / cap) * 100), 100) : 0;
});

const barItems = computed(() => {
  const points = props.points;
  const bCap = points?.planCaps?.b ?? 0;
  const cCap = points?.planCaps?.c ?? 0;
  const dCap = points?.planCaps?.d ?? 0;
  return [
    {
      key: 'B',
      actual: points?.b ?? 0,
      cap: bCap,
      rate: bCap > 0 ? Math.min(Math.round(((points?.b ?? 0) / bCap) * 100), 100) : 0,
    },
    {
      key: 'C',
      actual: points?.c ?? 0,
      cap: cCap,
      rate: cCap > 0 ? Math.min(Math.round(((points?.c ?? 0) / cCap) * 100), 100) : 0,
    },
    {
      key: 'D',
      actual: points?.d ?? 0,
      cap: dCap,
      rate: dCap > 0 ? Math.min(Math.round(((points?.d ?? 0) / dCap) * 100), 100) : 0,
    },
  ];
});
</script>

<template>
  <el-card class="team-progress-card" shadow="never" data-testid="team-progress">
    <template #header>团队进度</template>

    <el-skeleton v-if="loading" :rows="4" animated />
    <el-empty v-else-if="!hasData" description="暂无积分数据" />
    <div v-else class="team-progress-body">
      <div class="circle-wrap">
        <el-progress
          type="circle"
          :percentage="rateA"
          :width="84"
          :stroke-width="6"
        />
        <span class="circle-caption">
          {{ points?.a ?? 0 }}/{{ points?.planCaps?.a ?? 0 }}
        </span>
      </div>
      <div class="bars">
        <div v-for="item in barItems" :key="item.key" class="bar-row">
          <span class="bar-key">{{ item.key }}</span>
          <el-progress
            :percentage="item.rate"
            :stroke-width="6"
            :show-text="false"
            class="bar-progress"
          />
          <span class="bar-value">{{ item.rate }}%</span>
        </div>
      </div>
    </div>
  </el-card>
</template>

<style scoped>
.team-progress-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
}

.team-progress-body {
  display: flex;
  align-items: center;
  gap: 16px;
}

.circle-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}

.circle-caption {
  font-size: 12px;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}

.bars {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
}

.bar-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.bar-key {
  width: 16px;
  flex: none;
  font-size: 13px;
  color: var(--fg-2);
}

.bar-progress {
  flex: 1;
  min-width: 0;
}

.bar-value {
  width: 48px;
  flex: none;
  text-align: right;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  color: var(--muted);
}
</style>
<<<END>>>