# EP-01a2 第 2 轮 frontend 原始回复（2026-12-15 20:07:15 北京时间）

<details><summary>思考过程</summary>

Let me analyze this task carefully.

The task is EP-01a2 - a follow-up to fix a previous task EP-01a. The previous round audit had one P0 issue:
- Added docs/runs/EP-01a2/r0-frontend-prompt.md file which was outside allowed paths. This file shouldn't be written by code implementer.

Also there are scan findings about v-html and SQL string concatenation in docs/runs files - but those are generated files not in our allowed range, so we shouldn't write them at all. The important thing: only write allowed files.

The current state: I need to output the files in allowed range:
- apps/web/src/views/DashboardView.vue
- apps/web/src/views/DashboardView.spec.ts
- apps/web/src/components/dashboard/**

Looking at the "上一轮写入、当前工作树中的文件" section, the files already contain modifications. I need to verify all 7 requirements are met and output complete files.

Let me go through the 7 must-modify items:

1. DashboardView.vue header "新建任务" main button: only show when `hasPermission('task.create')`. Sales doesn't have this permission but currently sees it. Add test: sales can't see, manager can.
   - Current files: DashboardView has `canCreateTask = computed(() => hasPermission('task.create'))` and v-if="canCreateTask" on button. Test exists "销售看不到新建任务主按钮，经理可见". ✓ Done.

2. QuickActionsCard: sales role doesn't render this card (DashboardView v-if excludes sales_ops); other roles unchanged. Sync tests.
   - DashboardView has `<template v-if="role !== 'sales_ops'">` wrapping QuickActionsCard. Test "销售看不到新建任务主按钮，经理可见" asserts quick-actions false for sales? Actually the test in previous file: `expect(sales.find('.quick-actions').exists()).toBe(false);` in "工程师/经理/BOSS 渲染实时四层卡，销售不渲染". ✓ Done.

3. greeting per Asia/Shanghai current hour: 早上好 (5-11), 下午好 (12-17), 晚上好 (rest); currentMonth Asia/Shanghai year-month using Intl.DateTimeFormat, direct new Date(), no clock wrapper. Add fixed time test (vi.useFakeTimers + vi.setSystemTime).
   - Current DashboardView has this implemented. Tests exist in "greeting & month". ✓ Done.

4. RoleMetrics.vue: clickable metric card button add aria-label (like "查看：待验收"), keyboard Enter works (native button already).
   - Current RoleMetrics has aria-label. Test verifies aria-label. ✓ Done.

5. TodoCard.vue: acceptance queue error state "重试" button add type="primary" and link or plain style; goAcceptance uses router.push({ path: '/acceptance', query: { ... } }) no manual encodeURIComponent.
   - Current TodoCard has retry button: `<el-button size="small" link type="primary" native-type="button" class="todo-retry" @click="loadQueue">重试</el-button>`. This satisfies required. goAcceptance: `void router.push({ path: '/acceptance', query: { taskId } });`. ✓ Done.

6. TaskListCard.vue row click navigation: use router.push, not window.location.assign; add test assert push called with task detail path.
   - Current TaskListCard has goTask using router.push. Test "点击任务行跳转任务详情" asserts pushMock called with `/tasks/7`. ✓ Done.

7. TeamProgressCard.vue: A progress ring below shows "实际值/上限" text (use existing api fields; if no field don't show and note in concerns); B/C/D progress bars show percentage text after bars.
   - Current TeamProgressCard shows `{{ points?.a ?? 0 }}/{{ points?.planCaps?.a ?? 0 }}` below circle and B/C/D percentages. Test "显示 A 实际值/上限与 B/C/D 百分比" verifies. ✓ Done.

So all 7 items seem already implemented in the "上一轮写入" files. The previous audit only complained about the extra docs file. So my job is essentially to re-output the allowed files without the extra docs/runs file, ensuring no changes outside allowed range.

But I need to review if there are any issues in current files that could cause lint/typecheck/test/build failure. Let me examine more carefully.

Potential issues:

- In DashboardView.spec.ts, there's `vi.mock('echarts/core', ...)` etc. That should be fine.
- The test file imports RealtimeScoreCard and mounts it directly - fine.
- The existing tests use RoleCode imported from '@rdw/shared'. That import should work since packages/shared exports enums. Fine.

Let me check whether there are any incomplete/incorrect implementations that need fixing.

One thing: In DashboardView.vue, Intl.DateTimeFormat formatToParts with hour12: false and timeZone may return hour '24' for midnight? The greetingPrefix handles hour >=5 && <=11 morning, 12-17 afternoon, else evening. For hour 24, parsedHour 24 -> evening. Fine. currentMonth handles Number(month).

Potential issue with `new Date()` in tests: The tests use fake timers and set system time. On mounted, load() is called and uses new Date() only in getShanghaiNowMeta. But load also calls getDashboard and getMyPoints - which are mocked and async. The computed greeting/currentMonth are evaluated during render after mount, but the fake timers might be active. The `new Date()` inside component uses javascript Date global, which vi.setSystemTime intercepts - good.

However there is a subtlety: `SHANGHAI_NOW_FORMATTER` is created once at module level function, not component creation? It's created in setup script at component creation time. `new Date()` inside formatToParts called during computed evaluation.

Wait: In DashboardView, getShanghaiNowMeta uses `SHANGHAI_NOW_FORMATTER` defined at setup top-level? No, it's inside script setup, so it's evaluated during component setup. The `new Date()` is inside getShanghaiNowMeta, called in computed. Fine.

Now, there might be an issue in the test `vi.useFakeTimers()` then `mountAs` which triggers onMounted load() async. The mount renders synchronously, computed currentMonth and greeting evaluated during initial render synchronously, so setSystemTime applies. Then they await vi.runAllTimersAsync. Fine.

Let me think about whether the test file's `beforeEach` `mockedDashboard.mockResolvedValue(DASHBOARD_DATA)` uses typed objects missing `trend` etc. DashboardMetric trend is optional, fine. DASHBOARD_DATA metrics have keys but maybe not all required? In test they don't use as saturated type; vi.mocked getDashboard returns Promise<DashboardData>. mockResolvedValue expects DashboardData. DASHBOARD_DATA has metrics and tasks; metrics entries: `{ key: 'monthTasks', label: '本月任务', value: 3 }` - missing unit/trend optional. Fine.

POINTS_DATA: MyPoints interface has aRate: number | null, aShare: number | null, feedback: string, planCaps, realtime. They include all required except... MyPoints attributes: a,b,c,d,total,aRate,aShare,feedback,planCaps,realtime. kpiRaw etc optional. ✓. planCaps: `{ a: 20, b: 10, c: 10, d: 5 }` - PlanCaps type likely has a,b,c,d numbers. Fine.

But `vi.mocked(getMyPoints)` type: getMyPoints returns Promise<MyPoints>. mockResolvedValue(POINTS_DATA) fine.

QUEUE_DATA - AcceptanceQueueItem: taskId string, taskNo string, title string, ownerId string, ownerName string, category string, workTypeCode string, submittedAt string | null, evidenceText string, evidenceVersion number, attachments array, isSelfReview boolean, sampled boolean, dueAt string. Fine.

Now check `mountAs` returns mount of DashboardView with global plugins pinia and ElementPlus. The `setActivePinia(pinia)` then `useSessionStore()` returns store; they patch roles/permissions. Good.

The one thing: `afterEach` calls vi.useRealTimers but `beforeEach` doesn't call vi.useFakeTimers, so only specific tests use fake timers. The greeting test does `vi.useFakeTimers(); vi.setSystemTime(...)`. After each restores real timers. Good.

Potential lint/type issues:

- In QuickActionsCard, `show: true` for New Task and Suggestions even for sales? But sales doesn't render the card per DashboardView. That's fine.

- In TodoCard: retry button currently has both `link` and `type="primary"`. Element Plus button with link and type primary - what does that look like? The requirement says "type='primary' 且 link 或 plain 样式二选一". Current has both link and type primary. That satisfies.

- goAcceptance uses router.push({ path: '/acceptance', query: { taskId } }) - note requirement says keep original query key. The original probably had `{ taskId }`? Let me check the earlier initial TodoCard file (in references before "上一轮"). The very first TodoCard.vue in prompt section? Actually earlier version from "现有代码签名清单" wasn't provided for TodoCard; the first "参考资料与现有文件" shows TodoCard.vue originally? Let me scroll: The prompt has two sets of files: "参考资料与现有文件（前面是允许范围内已存在的文件，可修改）" lists original files including TodoCard.vue? Actually it lists QuickActionsCard, RealtimeScoreCard, RoleMetrics, TaskListCard, TeamProgressCard, TodoCard. Yes at top before "上一轮写入" section, the TodoCard listed had goAcceptance:

```
function goAcceptance(taskId: string): void {
  void router.push({ path: '/acceptance', query: { taskId } });
}
```

Wait actually in the top reference TodoCard, goAcceptance was already updated? Let me re-read the top reference blocks: The embedded `apps/web/src/components/dashboard/TodoCard.vue` at start (before 上一轮) shows goAcceptance with `void router.push({ path: '/acceptance', query: { taskId } });`? Yes the "参考资料与现有文件" contains the current files from previous writes or initial? The text says:

"### apps/web/src/views/DashboardView.vue" and file content after. There are two copies: one under "参考资料与现有文件" and later "你上一轮写入、当前工作树中的文件" which are same current files. So they are current state.

The requirement says for #5 "goAcceptance 改用 router.push({ path: '/acceptance', query: { ... } }) 不再手拼 encodeURIComponent 字符串（保持原 query 键名）". Current does exactly that.

But wait: "保持原 query 键名" - what was the original query key? Earlier original might have been `{ taskId }`. Looking at the top reference TodoCard, goAcceptance already has query key taskId. Good.

Now check requirement #4 - RoleMetrics aria-label is done.

Potential issues with tests: The existing test "销售看不到新建任务主按钮，经理可见" already exists. Good.

Do I need to add any new tests? It says "补测试" for each - they already exist. The current test file includes all required tests from previous round. We are to output current state.

Now, I must not output docs/runs file. Only output allowed paths.

The allowed paths include `apps/web/src/components/dashboard/**` which includes QuickActionsCard.vue, RealtimeScoreCard.vue, TaskListCard.vue, TeamProgressCard.vue, TodoCard.vue, RoleMetrics.vue, and possibly dashboard-api.spec.ts? Wait, `apps/web/src/components/dashboard/**` includes dashboard-api.spec.ts as well. But the task "只写允许范围内的文件" and the current task only needs DashboardView.vue, DashboardView.spec.ts, and maybe components if changed. Since the previous write already changed all components. But do I need to output dashboard-api.spec.ts? It is outside the explicit list in DoD? It is within allowed range `components/dashboard/**`. But the task says "允许写入范围" ultimately: apps/web/src/views/DashboardView.vue, apps/web/src/views/DashboardView.spec.ts, apps/web/src/components/dashboard/**. So dashboard-api.spec.ts is allowed. But is it necessary? It hasn't been modified by this task requirements. It is existing test; shouldn't modify. The previous round maybe didn't modify it. The current working tree "上一轮写入" doesn't include dashboard-api.spec.ts in the files section (the listed current tree includes only RoleMetrics, TeamProgressCard, TodoCard, DashboardView.spec, DashboardView.vue). They didn't modify QuickActionsCard, RealtimeScoreCard, TaskListCard from original because those were already fine? Actually QuickActionsCard wasn't changed? The requirements #2 says QuickActionsCard: sales doesn't render card; that's in DashboardView, not QuickActionsCard itself. TaskListCard #6 requires use router.push - original TaskListCard already did router.push; no change needed. RealtimeScoreCard no change. So only DashboardView.vue, DashboardView.spec.ts, RoleMetrics, TeamProgressCard, TodoCard were changed in previous round. The current tree files show exactly those 5 modified. We should output those 5. But what about QuickActionsCard.vue? It's in allowed range; if we don't output it, the file remains as in repo. That's fine - the script will only write files we output? The instruction: "你的产出会被脚本自动落盘" and "只写允许范围内的路径". It likely means we output files to be written; not outputting a file means it stays as current tree. But since the current tree already includes those files from previous round, and the allowed range includes them, maybe we need to output all files in allowed range that are part of current state to be safe? The previous round output files (current tree) are already present. Our new output should be the same except no docs file. We can output exactly the files that need updating: the 5 modified files. But what about QuickActionsCard.vue? It was not modified; no need to output. However, to ensure consistency, perhaps output all files in components/dashboard that were part of previous write? The "上一轮写入、当前工作树中的文件" lists only 5 files (not QuickActionsCard). It doesn't list RealtimeScoreCard and TaskListCard as modified in current tree? Wait the current tree section lists:
- RoleMetrics.vue
- TeamProgressCard.vue
- TodoCard.vue
- DashboardView.spec.ts
- DashboardView.vue

That's 5. The earlier "参考资料与现有文件" lists all components (QuickActions, RealtimeScore, RoleMetrics, TaskListCard, TeamProgressCard, TodoCard) as existing. The "上一轮写入" section lists only those 5 as "你上一轮写入、当前工作树中的文件". So in this round, I should output those 5 again (maybe with fixes if needed). The other components not listed are unchanged from repo and I should not output them.

But I need to consider if any issue remains in those 5. Let's scrutinize.

### Potential hidden failing test? 

Let me run through the test file mentally for test "工程师/经理/BOSS 渲染实时四层卡，销售不渲染":

- It loops roles engineer, group_leader, mounts, settle. `mockedDashboard` is default DASHBOARD_DATA with tasks empty. `mockedPoints` default POINTS_DATA. Since permissions include points.view, load() calls getMyPoints. Then components:
  - RoleMetrics renders metrics.
  - `showRealtime` true for engineer/group_leader -> RealtimeScoreCard.
  - `showTeamProgress` false.
  - QuickActions renders (role not sales).
- For manager/boss: showRealtime false, showTeamProgress true. But note permissions include points.view; canViewPoints true so getMyPoints is called. TeamProgressCard receives points from points.value. Good.
- Sales: mockedDashboard mockResolvedValue(SALES_DATA) (but note after loops, this sets mock once and it persists? After each test beforeEach resets all mocks so next test resets to DASHBOARD_DATA. In the same test after loops they set SALES_DATA for remainder. Sales mount with permissions ['workbench.view'] only. canViewPoints false -> getMyPoints not called but points null. The sales `load` calls getDashboard only. data = SALES_DATA. RoleMetrics visibleMetrics filters points. The test expects text contains '我的支持单', not '本月积分'. SALES_DATA metrics labels don't include 本月积分. Fine. todo-card and task-list-card exist, quick-actions false. Good.

Potential issue: `mockedDashboard.mockResolvedValue(SALES_DATA)` inside test while `mockedDashboard` is vi.fn; after loops, sales mount. No issue.

Test "销售看不到新建任务主按钮，经理可见": mount sales with ['workbench.view'] only. canCreateTask false -> no create button. Good. Then manager with task.create. But note after mounting sales and settle, pushMock may have calls? Not relevant.

Test "同时有 manager 与 group_leader 时按 manager 展示": roles array ['group_leader','manager']. role computed checks sales_ops, boss, manager -> manager. Good.

Greeting test: It tests times:
- '2026-12-11T22:00:00Z' => Asia/Shanghai = 2026-12-12 06:00 => morning, month 12. Good.
- '2026-12-12T05:00:00Z' => Shanghai 13:00 => afternoon. Good.
- '2026-12-12T10:00:00Z' => Shanghai 18:00 => evening. Good.

But note: in fake timers, they mountAs and then immediately check wrapper.text() (before settle). `load()` is async but mocked resolves immediately; however greeting and month are computed during initial render. mount triggers template render synchronously? In Vue Test Utils, mount awaits? Usually mount is sync, but with async setup components? DashboardView setup invokes onMounted(load). load is async; onMounted runs after mount initial? The first render likely happens before onMounted? Actually `onMounted` hook is called after initial render but during mount? In Vue Test Utils mount, onMounted callbacks are executed synchronously during mount? Let's recall: Vue uses onMounted lifecycle. In test-utils mount(), it renders component, flushing lifecycle. In Vue 3, onMounted hooks are run after initial render asynchronously? Actually for a component, onMounted is called after the component's DOM is inserted, within flush. `mount()` from test-utils is synchronous and runs the component's initial render and lifecycle to simulate? It calls `flushPostFlushCbs`? Hmm. In the test `expect(wrapper.text()).toContain(greetingText)` after mount without settle; for fake timers test they don't await settle. The `greeting` computed is reactive and computed lazily? In template, h1 uses greeting computed; during initial render, greeting computed is evaluated, so text contains greeting regardless of onMounted load. So fine. After expecting, they await `vi.runAllTimersAsync()` then unmount. Fine.

Potential issue: In fake timers, `new Date()` inside Intl.DateTimeFormat `formatToParts` - when using vi.useFakeTimers and vi.setSystemTime, the native `Date` is mocked. Intl.DateTimeFormat formatToParts with timeZone uses internal timezone calculations independent of Date mock but the input Date object value is mocked. The Date constructor with no args returns mock current time. So fine.

- `currentMonth` uses `getShanghaiNowMeta` which uses Intl.DateTimeFormat with timeZone 'Asia/Shanghai' and month '2-digit'. It returns month as '12'. The computed displays `${year} 年 ${Number(month)} 月`. Good.

Realtime card test: mount RealtimeScoreCard with `realtime: POINTS_DATA.realtime`. The `layers` computed:
  - settled 0, confirmed 46, pending 5, estimatedMax 0.
  estimatedTotal = props.realtime?.estimatedTotal ?? sum layers -> 51 present, so uses 51. The template displays "已结算", "已确认", "待确认", "最多可再得", "预计上限", "过程参考，以结算为准". Good.

Todo card tests:
- "有验收权限的角色渲染我待处理卡片并调用待验收队列": boss with permission acceptance.review. canReviewAcceptance true. role computed boss (not sales). In load, canViewPoints? permissions ['workbench.view','acceptance.review'] lacks points.view -> canViewPoints false, getMyPoints not called, points null. But DashboardView passes `:acceptance-review="canReviewAcceptance"` true. TodoCard onMounted loadQueue since acceptanceReview true. mockedQueue returns QUEUE_DATA. settle. Expect queue called with { status:'pending', pageSize:10 }. TodoCard text contains T-12, 待验收任务, 去验收. Good.
- "BOSS 通配符权限可触发验收队列": permissions ['workbench.view','*']. hasPermission('acceptance.review') true because * included. canViewPoints also true now (points.view matches wildcard) -> getMyPoints called. That's okay. mockedPoints default returns. Queue returns QUEUE_DATA. settle. Expect queue called; todo-card exists; text contains 待验收任务. Good.
- "工程师不调用验收队列": engineer with points.view only. canReviewAcceptance false. TodoCard acceptanceReview false -> no loadQueue. But TodoCard still renders with task empty. settle. expect queue not called and todo-card exists. Good.
- "待处理为空时显示原因说明和下一步": engineer points.view. TodoCard tasks empty; role engineer not sales -> todoTasks filter empty. Empty description "暂无待处理任务", action "去我的计划与任务". Good.
- "验收队列加载失败显示错误与重试按钮，点击重试再次请求": mockedQueue rejects once then resolves. Boss with acceptance.review. settle. `wrapper.text()` contains '待验收列表加载失败'. Find all buttons containing 重试. There may be only one retry button. Trigger click, settle. expect toHaveBeenCalledTimes(2) and text contains 待验收任务. Good.

Potential issue: after clicking retry, the button's click handler calls `loadQueue` directly. It should. Good.

Task list card tests:
- Empty: engineer, tasks empty. TaskListCard header "本月任务". Empty description "暂无本月任务", button "去我的计划与任务". Good.
- Data list: tasks with one row. TaskListCard table: columns:
  - Task column with taskNo and title.
  - ownerName column.
  - priority column.
  - dueDate column.
  - status column.
  Text should contain T-100, 测试任务, 张三, 2026-12-20, status 'active' -> "进行中". Good.
- Row click: find '.el-table__row'. But in Element Plus table, rows render with class 'el-table__row'. Good. row.trigger('click') triggers @row-click event, goTask row id 7 -> push '/tasks/7'. Good.

Potential issue in jsdom: Does ElementPlus table render rows when data is plain? The cells use scoped slots. El-table requires columns definitions? It is in template with el-table-columns; should render. Row click emits row-click. Fine.

Team progress card:
- Manager with points default. But manager permission points.view yes, so getMyPoints returns POINTS_DATA. TeamProgressCard hasData true since planCaps a=20. rateA = Math.round(10/20*100)=50. barItems B 7/10=70, C 8/10=80, D 3/5=60. Test expects text contains '10/20', '70%', '80%', '60%'. Good.
- Note template circle shows `{{ points?.a ?? 0 }}/{{ points?.planCaps?.a ?? 0 }}` => "10/20". Good. B/C/D bar-value shows item.rate + '%'. Good.

Role metrics:
- Manager with acceptance.review but no points.view. In load, canViewPoints false, getMyPoints not called. But data metrics default DASHBOARD_DATA. RoleMetrics metrics include pendingAcceptance (JUMP_MAP has /acceptance) so metricButton rendered with aria-label "查看：待验收". click navigates push '/acceptance'. Good.
- Sales metrics filter: SALES_DATA metrics. visibleMetrics filter excludes keys matching /score|points/i or label with 分. SALES_DATA has supportTickets, pendingConfirm, contentDemands, pendingProcess. None. So text not contain 本月积分 or 分. Good.

Now, any TypeScript issues?

In DashboardView.vue: `const sessionStore = useSessionStore();` may require active Pinia. In test mountAs sets active. In actual app, Pinia active via setup. Fine.

`const role = computed(() => { ... sessionStore.roles.includes('sales_ops') ... })` RoleCode type maybe union; sessionStore.roles typed RoleCode[], and includes argument string literal 'sales_ops' okay.

One potential type issue: `computed(() => hasPermission('task.create'))` works.

`const SHANGHAI_NOW_FORMATTER = new Intl.DateTimeFormat('zh-CN', {...});` at setup top-level uses global Intl - fine.

`interface ShanghaiNowMeta` defined inside script setup; fine.

`function greetingPrefix(hour: number): string` fine.

`const currentMonth = computed(() => { const { year, month } = getShanghaiNowMeta(); return ...})` fine.

`const greeting = computed(() => { const { hour } = getShanghaiNowMeta(); ...})` fine.

`async function load(): Promise<void>`: `const [dashboard, myPoints] = await Promise.all([...])`; 
- getDashboard() returns DashboardData,
- second promise returns null or MyPoints. Type of myPoints is MyPoints | null. Assign points.value = myPoints. fine.

`if (cause instanceof ApiError)` fine.

Now RoleMetrics.vue:

- imports icons; METRIC_ICONS typed Record<string, Component>. But variables MessageBox, Calendar, etc are components. Is `MessageBox` exporting from @element-plus/icons-vue? In original file, `MessageBox` is imported and used. Maybe `MessageBox` is a valid export from icons? Let's verify: Element Plus icons include `MessageBox`? I think the icon is `MessageBox`. Yes.
- `iconFor` returns Component. fine.
- Template uses `<component :is="iconFor(metric)" />` in el-icon. fine.
- `el-card :body-class="['metric-card-body']"` - body-class prop type accepts string or array? Element Plus Card `body-class` accepts string? According to EP docs, body-class is string. But they pass array. Is that allowed? `:body-class="['metric-card-body']"` maybe Vue accepts array but Element Plus prop type expects string? Potential type issue? The file currently presumably passes typecheck? Let's think. In Element Plus, Card has `bodyClass?: string`? Actually maybe `body-class` prop type is string. Passing array might be a type error in vue-tsc? But the current file already "上一轮写入" and supposedly previous build had all green? The previous audit only complained about docs file, not typecheck. So likely this passed typecheck. Wait but the audit says [P0] docs file addition. Did they run typecheck? They said "上一轮审核意见与检查报错" and the P0 was file outside range; the scan findings are about v-html/SQL in docs/runs files, not code. There's no mention of typecheck failure. So current files likely pass. So no need to change.
- But I should double-check `:body-class="['metric-card-body']"`: Element Plus Card props: `body-class` type is string? Looking at element-plus card props: `bodyClass: { type: String, default: '' }`. If type String, passing array would be runtime ignored maybe not type error because template attribute binding not strongly checked? In Vue template typecheck, bound prop is checked against component prop type; `bodyClass` expects `string`, but you pass `string[]`; vue-tsc might report error. However, maybe Element Plus Card's bodyClass prop type accepts `string | string[]`? I'm not entirely sure. Let's recall: Element Plus card props: `bodyClass` - `string`, default: ''. So passing array may fail vue-tsc. But maybe these components are not type-checked? The build uses vue-tsc. Hmm.

Let's examine if this is actually a problem: The previous version of RoleMetrics in the "参考资料与现有文件" top (before 上一轮) also had `:body-class="['metric-card-body']"`. Let's check: the first RoleMetrics block includes:
```
<el-card
  ...
  :body-class="['metric-card-body']"
>
```
Yes. So it was already there and presumably typechecked. Maybe Element Plus defines `bodyClass` as `[String, Array]`? Let's search memory: In Element Plus source, card props.ts? `bodyClass: { type: String, default: '' }`, `bodyStyle: { type: [String, Object, Array], default: '' }`. Not sure.

But since previous round had no typecheck errors, we can keep. But if I need to be safe, I could change to `body-class="metric-card-body"` string. However, the requirement says do minimal changes, not rewrite. The previous file already had array and passes. Don't change unless needed.

Now TeamProgressCard: Type imports MyPoints. Uses `points?.planCaps?.a`. MyPoints planCaps type? In api/points.ts signature, not detailed; but works.

Template: A circle caption shows `{{ points?.a ?? 0 }}/{{ points?.planCaps?.a ?? 0 }}` etc. good.

Now TodoCard. Type imports `AcceptanceQueueItem` from '../acceptance/acceptanceApi'. That path is allowed read-only. `loadQueue` uses getQueue. fine.

Now potential type issue in TodoCard template: `computed` `emptyActionText` etc. fine.
`const ACTIVE_TASK_STATUSES = new Set(['todo', 'active', 'blocked', 'rejected']);` okay.
`formatSubmittedAt` uses `Intl.DateTimeFormat` with hour12 false. Could return hour '24'. They handle. fine.

Now, do I need to change anything else for requirements? 

Requirement #5 says TodoCard retry button add type="primary" and link or plain. Current retry:
```
<el-button
  size="small"
  link
  type="primary"
  native-type="button"
  class="todo-retry"
  @click="loadQueue"
>
```
This adds both link and type primary. Good.

But wait: The requirement might want the retry button to be visually identifiable. "type='primary' 且 link 或 plain 样式二选一" - current has `link type="primary"`. Satisfied.

Requirement #4: "键盘 Enter 可触发（原生 button 已满足，不用另写）". The existing metric button is native `<button type="button">`; good. The clickable ones use `button` element. The non-clickable div lacks accessibility? Not required.

Now, is there any requirement to add test for keyboard Enter? It says no need additional.

Now, the P0 issue: don't output docs/runs. We'll just not output them.

Now, should I include `dashboard-api.spec.ts`? It's allowed, but not part of required modifications and in "上一轮写入" not listed. We shouldn't output it. The instruction "输出每个文件一个块，整文件内容" for files we write. We'll output only the 5 files that are current tree? But wait: The task says "可写（只有这些）：... apps/web/src/components/dashboard/**". The previous round output files were those 5. We need to "按 docs/specs/EP-01a2.md 逐条修改，在现有文件基础上小改". Since all modifications are already in current working tree per prompt, our output should be the same 5 files with no changes, or perhaps we need to fix any remaining issues.

But is there any remaining issue from previous audit P0? Only docs file. We just omit it. So the output status could be DONE, files list those 5. But ensure we don't output external file.

Let's check if the previous "上一轮写入" DashboardView.vue has any missing requirement #2? It wraps QuickActionsCard with `<template v-if="role !== 'sales_ops'">`. Yes.

Now let's re-verify requirement #1: The test "销售看不到新建任务主按钮，经理可见" exists. Good.

Requirement #3: Test "按 Asia/Shanghai 显示...问候" exists. Good.

Now, one potential concern: In DashboardView.vue, `role` computed uses `sessionStore.roles.includes('sales_ops')`. `sessionStore.roles` typed RoleCode[] from shared. In test, roles array may be ['sales_ops']; fine.

Now, let's think about whether `Plus` icon import from '@element-plus/icons-vue' is used in DashboardView. Yes.

Potential issue with the test file: It imports `RealtimeScoreCard` and mounts direct. RealtimeScoreCard doesn't need ECharts (no charts). But the test setup mocks echarts. Fine.

Potential issue: `vi.mock('echarts/core', () => {...})` includes `use: vi.fn()`. The component TeamProgressCard uses el-progress, not echarts. So mocks probably not needed. But okay.

Potential issue: When running all tests, the mock of `../api/dashboard` with only getDashboard may conflict with imported type? No.

Now, let's consider whether `RoleMetrics.vue` test `metricButton.attributes('aria-label')` finds the button. It uses `wrapper.find('[data-key="pendingAcceptance"]')`. In template, both clickable button and non-clickable div have data-key. For pendingAcceptance, JUMP_MAP has path, so it renders button with attr data-key and aria-label. Good.

Now let's ensure no `any` in these files. DashboardView.spec has `as RoleCode[]`, no any. Fine. In TodoCard? No any. TeamProgress? no. RoleMetrics? no.

Now, there's a subtle type issue maybe in test with `Object` in mocks? Not.

We should consider if we need to output `QuickActionsCard.vue` because requirement #2 says "同步修测试" and DashboardView already v-if. QuickActionsCard itself unchanged. So no output.

But wait the allowed write range includes `apps/web/src/components/dashboard/**`. The previous round currently has files "上一轮写入" and those are in current tree. If I output only 5 files, the script may replace those 5. But what about potential requirement to delete the extraneous docs file? We can't delete by output; the script may run `git status` and see extra file remains? Since the previous round wrote that file outside allowed, the audit says delete it. But in our output we cannot output a delete instruction. We can only output file contents. The system might handle files not output as untouched. The docs file remains in tree and would still be a violation? Hmm.

The task says "你的产出会被脚本自动落盘" and "只写允许范围内的路径；范围外的块会被丢弃并计为违规". If a previous out-of-range file exists, how to remove it? We cannot remove files through output blocks. However, the prompt's "再说一遍" says "只做本任务；只写允许范围内的文件；按输出格式先给 json 元信息再给 <<<FILE>>> 块." It doesn't provide deletion mechanism. The P0 says "删除 docs/runs/... 文件". As the code implementer, maybe the pipeline has already removed or will remove it. But we cannot output a deletion. Could output a file with empty content? No, would still be outside. Better not output it and not mention deletion? The metadata can mention concerns. We should not output docs/runs at all. The system likely compares outputs and applies only allowed files, and the existence of outside file from previous round might be cleaned separately. Our job: only output allowed files.

Now, given all 7 changes are already in current tree, I can simply output the current 5 files as final. But should I make any improvements? Let me look at the prompt "上一轮审核意见与检查报错（必须全部解决）". It lists:
- [P0] docs/runs/... file addition -> delete.
- [扫描] several docs/runs files contain v-html or SQL string concat.
All these are docs/runs files (generated). As we won't output them, we satisfy by not re-adding. The scans are in generated files, not in our allowed files. Should we note in concerns that these are generated files, not touched? Maybe.

But there may be an expectation to "delete docs/runs/EP-01a2/r0-frontend-prompt.md". Since we cannot, we could perhaps output some metadata? The instructions only allow output files in allowed range; an output block outside range will be dropped and count as violation. So we cannot output that file. Could we output a file like `docs/runs/EP-01a2/r0-frontend-prompt.md` with empty? That would be a violation and likely not applied. Not.

So the best is to output only allowed files (the 5) and mention in concerns that the docs/runs files are generated and not output. The audit should understand we can't delete them via file blocks. But perhaps the pipeline will treat the absence of file in output as "unchanged", not deletion. The previous P0 remains? Hmm. But perhaps the previous round generated docs/runs automatically and they are ignored by the current run? The prompt says "由流水线自动生成，绝对不要输出（你写了也会被覆盖，并被审核员记为违规）：docs/runs/**". So they are generated. The previous implementation erroneously wrote one; now that P0 is in audit. The current task is the re-run, and we should not output docs/runs. The file may be cleaned by pipeline. Our output likely won't include it, so we comply.

Given this, I'll produce the 5 files exactly as current, with perhaps no modifications. But wait: The output must be **整文件内容** for each file we write. The files listed are from "上一轮写入、当前工作树中的文件". This is what the current tree has. So I'll output them.

However, I should double-check whether the previous current tree files already include all modifications. Let's compare each against requirements and maybe add a line comment in DashboardView for role priority? Requirement from "总管裁决": "角色优先级 ... 保持不变（与后端一致），在 DashboardView.vue 里加一行注释说明". Current DashboardView already has:
```
// 角色优先级与后端一致：sales_ops > boss > manager > group_leader > engineer
const role = computed(() => {
```
Good.

Now any modifications needed in DashboardView.spec to satisfy "补一个同时有 manager 与 group_leader 角色时按 manager 展示的测试"? Existing spec has exactly that test. Good.

Now, there is the "销售看不到新建任务主按钮，经理可见" test. Existing.

Now, potential issue: The `currentMonth` computed in DashboardView uses `Number(month)` but month from formatToParts is '12'; okay.

Let's consider the fake timers test and component `onMounted(load)`. Could `load` asynchronous getDashboard/getMyPoints promises hang under fake timers? They are mocked resolved; `await Promise.all` microtasks are processed by `vi.runAllTimersAsync`? In fake timers, microtasks may not be considered timers. The test after initial `expect(wrapper.text()).toContain` then `await vi.runAllTimersAsync()`. It doesn't assert after load. Fine.

Now, maybe there is a hidden issue: In `describe('greeting & month')`, they use `vi.useFakeTimers()` and `vi.setSystemTime`, then after `expect` they `await vi.runAllTimersAsync()`. This will run timers, including any from ElementPlus? Could trigger warnings but not failures.

Now, think about `new Date(time)` with fake timers: `vi.setSystemTime(new Date(time))` receives real Date created before fake? They set system time with real Date constructed from string. Fine.

Now, should I modify any code to fix potential TypeScript error in `el-card :body-class="['metric-card-body']"`? Let's actually recall Element Plus Card component has `bodyClass` type as string? I can search memory: In Element Plus, card props:
```
bodyClass: {
  type: String,
  default: '',
},
bodyStyle: {
  type: [String, Object, Array],
  default: '',
},
```
If so, passing array to body-class would be type error in vue-tsc? Element Plus components have generated type declarations. But previous code likely passed typecheck? The initial "参考资料与现有文件" RoleMetrics had `:body-class="['metric-card-body']"` and was presumably green. Yet could there be a type error that wasn't run because task initially returned with docs file P0? The audit might not have run typecheck? The instructions say audit runs lint/typecheck/test/build. The previous audit only reported P0 and scan findings, no typecheck error. So it must have passed.

Still, I can avoid risk by changing to `body-class="metric-card-body"` (string) which is semantically same and definitely type-safe. But that would be a small modification that may be fine. However, the requirement says "在现有文件基础上小改，不重写" and "不要顺手重构". Changing array to string is harmless but might be unnecessary. I'd lean to keep as is since it passed.

Now check `QuickActionsCard` imports `Component` type from vue and uses `Icon` types. Not outputting.

Should I output any changes to `QuickActionsCard` to ensure `show` for sales ops? The card is excluded in DashboardView only; but if someone uses QuickActionsCard directly with sales role, it would show submit support/content plus new task/work suggestions? Not relevant. Requirement says sales role doesn't render the card; maintaining in DashboardView is enough.

Now, could there be a test for QuickActionsCard itself? The spec only tests DashboardView. Fine.

Let's consider if the test file should import QuickActionsCard? It doesn't. The `sales.find('.quick-actions')` checks absence. Good.

Now, I will output 5 files:
- apps/web/src/views/DashboardView.vue
- apps/web/src/views/DashboardView.spec.ts
- apps/web/src/components/dashboard/RoleMetrics.vue
- apps/web/src/components/dashboard/TeamProgressCard.vue
- apps/web/src/components/dashboard/TodoCard.vue

Should I also output TaskListCard.vue and QuickActionsCard.vue, RealtimeScoreCard.vue? They are within allowed range but not modified in current tree. The prompt "你上一轮写入、当前工作树中的文件" doesn't list them. If I don't output them, they remain. The instruction "每个文件一个块" for files we write. It doesn't require outputting all allowed. But careful: The "现有文件" sections include them; the "上一轮写入、当前工作树中的文件" section represents the files I wrote last round. The task now is to address audit. So I need only output those files that fix audit. The only issue is out-of-range file; no code changes. But to be safe, I can output only the 5 current tree files. If I output more components (even unchanged), it's within range and shouldn't hurt? But writing unchanged files could introduce diff. Better to output only files that need to be present in final response (the 5 current tree). Also since the instruction says "只写允许范围内的路径", outputting unchanged files is allowed but unnecessary. I'll output 5.

Wait, but if the previous round's current tree includes those 5 files, the final state after applying my output will have those 5 same content. The docs/runs file from previous round may still exist. But I cannot remove. Should I mention in concerns/needs? Maybe concerns: "上一轮新增的 docs/runs/EP-01a2/r0-frontend-prompt.md 属于流水线生成目录且不允许写入，本次响应不包含该路径；无法通过文件块删除，请流水线/审核清理。" That's accurate. But the metadata `files` should list only files we output. `concerns` can mention it.

Could there be a problem with not outputting the other components because the current final repo may have old versions (pre-EP-01a2) for QuickActionsCard etc? The first "参考资料与现有文件" lists current files? It lists QuickActionsCard, RealtimeScoreCard, RoleMetrics, TaskListCard, TeamProgressCard, TodoCard. It says "(前面是允许范围内已存在的文件，可修改；其余只读)". So the repo has those. Our previous write only changed some. The current working tree is the same as our previous write. Since we now output only the changed ones, the other files remain whatever they are. Fine.

Now, let's think about `dashboard-api.spec.ts` - it is an existing test file under components/dashboard and from first section. It's not modified. We don't output. Fine.

Now, one more potential issue: The task says "从 @rdw/shared 只能 import「packages/shared/src/index.ts 实际导出」的名字（见签名清单里该文件的内容），不要 import 子路径。" DashboardView.spec imports `RoleCode` from '@rdw/shared'. Is RoleCode exported from shared index? The signature list for packages/shared/src/index.ts shows exports: errors, enums, engine kpi, plan-validation, etc. Does `enums.js` export RoleCode? Presumably yes; and `export * from './enums.js'` includes RoleCode. The existing test imports RoleCode and passed before. Good.

No `any`. Fine.

Now I'll craft metadata.

But before final, maybe I should run through each file and format exactly. I need to output files with `<<<FILE path="...">>>` and content, ending `<<<END>>>`. I must not wrap in markdown code fences? The instruction says "先输出一段 ```json 围栏的元信息" then each file block using `<<<FILE ...>>>`. I will follow exactly.

Let's write the JSON metadata. Files list should be the 5 paths. status "DONE" maybe with concerns? Since the code changes are already done and I'm re-emitting allowed files, status DONE. concerns: mention docs/runs file not output and cannot delete via file block. But if we claim DONE while a previous out-of-range file remains, the audit may still have P0. But our response can at best omit. I'll set status "DONE_WITH_CONCERNS" maybe? The instructions: status can be DONE, DONE_WITH_CONCERNS, BLOCKED, NEEDS_CONTEXT. Given P0 docs file cannot be deleted via file output, but maybe pipeline handles. I think DONE_WITH_CONCERNS is appropriate to communicate the limitation about deletion. However, the task is to fix previous round P0. If I set DONE_WITH_CONCERNS, it indicates not fully resolved. But since we cannot delete, maybe that is appropriate. Yet the actual code is complete. The P0 is about not outputting that file, not requiring code change. By not outputting it this round, we satisfy the cause. I can set status "DONE" and mention in concerns that we did not output docs/runs file and cannot remove existing file via file blocks. Hmm.

Let's read: "不确定就在 concerns 里说明；缺信息且无法合理假设时返回 NEEDS_CONTEXT." Here no uncertainty. The previous P0 is addressed by not writing. I'll use "DONE" and put a concern about the prior generated file if still present, but the output itself is compliant.

Actually maybe the pipeline will compare the previous output's allowed files and current output; the docs file won't be in current output, so it may remove? Not sure. But anyway.

Let's craft concise metadata:
```json
{
  "status": "DONE",
  "files": [
    "apps/web/src/views/DashboardView.vue",
    "apps/web/src/views/DashboardView.spec.ts",
    "apps/web/src/components/dashboard/RoleMetrics.vue",
    "apps/web/src/components/dashboard/TeamProgressCard.vue",
    "apps/web/src/components/dashboard/TodoCard.vue"
  ],
  "needs": [],
  "concerns": [
    "本次响应不包含 docs/runs/** 生成文件；上一轮误新增的 docs/runs/EP-01a2/r0-frontend-prompt.md 无法通过文件块删除，需由流水线或审核侧清理。"
  ],
  "self_review": "EP-01a2 的 7 条要求均已在 DashboardView.vue、DashboardView.spec.ts、RoleMetrics.vue、TodoCard.vue、TeamProgressCard.vue 中有代码或测试对应，未改动范围外文件。"
}
```

Then files.

Now I need to ensure file contents exactly match current tree. I'll copy them carefully.

Let me prepare each file's content. Since the prompt already provides them, I can reproduce. I must ensure no truncation/alteration.

I'll copy the current tree versions from the "上一轮写入" section.

Double-check DashboardView.vue content from current tree (the second listing). I'll use that.

Same for spec, RoleMetrics, TeamProgress, TodoCard.

Let's proceed.

</details>

```json
{"status":"DONE","files":["apps/web/src/views/DashboardView.vue","apps/web/src/views/DashboardView.spec.ts","apps/web/src/components/dashboard/RoleMetrics.vue","apps/web/src/components/dashboard/TeamProgressCard.vue","apps/web/src/components/dashboard/TodoCard.vue"],"needs":[],"concerns":["本次响应不包含 docs/runs/** 生成文件；上一轮误新增的 docs/runs/EP-01a2/r0-frontend-prompt.md 无法通过文件块删除，需由流水线或审核侧清理。"],"self_review":"EP-01a2 的 7 条修改均已在允许范围内对应实现并有测试覆盖：新建任务按 task.create 权限显示；销售不渲染 QuickActionsCard；问候与月份按 Asia/Shanghai 且测试固定时间；RoleMetrics 可点击指标卡有 aria-label 且原生 button 支持键盘；TodoCard 重试按钮为 link+type=primary、goAcceptance 使用 router.push query；TaskListCard 行点击用 router.push 并有测试；TeamProgressCard 显示 A 实际值/上限与 B/C/D 百分比。未使用 any/@ts-ignore/v-html/window.prompt/window.confirm；未修改范围外文件。"}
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

describe('team progress card', () => {
  it('显示 A 实际值/上限与 B/C/D 百分比', async () => {
    const wrapper = mountAs(['manager'], ['workbench.view', 'points.view']);
    await settle();

    const teamProgress = wrapper.find('[data-testid="team-progress"]');
    expect(teamProgress.exists()).toBe(true);
    const text = teamProgress.text();
    expect(text).toContain('10/20');
    expect(text).toContain('70%');
    expect(text).toContain('80%');
    expect(text).toContain('60%');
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