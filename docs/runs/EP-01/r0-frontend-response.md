# EP-01 第 0 轮 frontend 原始回复（2026-12-15 19:27:32 北京时间）

<details><summary>思考过程</summary>

We need modify DashboardView and dashboard components to Element Plus. Need read specs. Need output whole files. We can only modify dashboard components and DashboardView spec. But note existing components RoleMetrics, TodoCard, TaskListCard, RealtimeScoreCard are in dashboard dir and can rewrite. Also create SalesHomeCard.vue, maybe TeamProgressCard component? Spec says new TeamProgressCard or inline. We need implement accord to spec. Need ensure tests pass. Need understand existing tests old. We can update spec as allowed. Need not modify api etc. Need use Element Plus components. Need import icons from '@element-plus/icons-vue'. Need maintain tests. Need use CSS vars only no hard colors. But spec includes dot color mapping with hex values. However migration 公共约定 says colors only CSS variables, no hardcoded color values. Existing tokens include fixed state colors? tokens.css has --draft? No. We need map dot color using CSS variables; can define local custom properties with values? That's hard-coded colors in CSS but instructed "颜色只用 CSS 变量，不写硬编码色值." We can use existing tokens: --muted(#71717a), --surface-3? For dot specific mappings: draft #71717a equals --muted, todo #64748b maybe var(--surface-3)? Actually --surface-3 #e4e4e7 not. There is --meta #2563eb for active, --danger #dc2626 for blocked, --warn #d97706 for pending, --success #16a34a for accepted, --faint #a1a1aa cancellation. Draff = var(--muted); todo = maybe var(--surface?) no maybe --fg-2? spec says todo #64748b, --? tokens has --login-muted #64748b (though used only login). Is using --login-muted within dashboard acceptable? It's a CSS variable, albeit semantic weird. Could use var(--login-muted). But better define local `--dot-todo: var(--login-muted);` etc. However "颜色只用 CSS 变量" permits using any variable defined tokens. But using login-muted outside login maybe not ideal. Could use `--slate-500` absent. Could use `--accent`? Not correct. We can create components with style vars referencing tokens. We can map:
draft: var(--muted)
todo: var(--login-muted) maybe.
active: var(--meta)
blocked: var(--danger)
pending: var(--warn)
accepted: var(--success)
cancelled: var(--faint)
Also status text maybe same? Spec only dot colors. Tag priority? use el-tag.

Need implement in tests. Need mounted with ElementPlus plugin? Spec says tests must use global.plugins [ElementPlus]. But old tests mount with createPinia only. We need update spec to include ElementPlus plugin. Could stubs? Need ensure Element Plus components render. In jsdom, ElementPlus plugin fine. But icons and components maybe. Need import ElementPlus from 'element-plus'. That's okay as existing package.

Need mock support and content APIs in DashboardView spec because DashboardView for sales loads support and content? Spec says SalesHomeCard loads support/content. We need mock listSupportTickets and listContentDemands. Also points/dashboard. Need account TeamProgress for manager/boss perhaps; points loaded by canViewPoints. Existing test engineer etc expects realtime. With manager/boss roles and points.view, team progress should appear in right column (manager/boss). But old test only checks realtime for all roles including manager/boss. Our new spec says realtime only engineer/group_leader, team progress for manager/boss. However old test title "工程师/经理/BOSS 渲染实时四层卡，销售不渲染" must be kept? Spec 7 says "现有测试用例全部保留且通过", but says test update and lists "工程师/经理/BOSS 渲染实时四层卡，销售不渲染" as existing test to update maybe same name. But new design says team progress (manager/boss) instead of realtime; DoD says existing tests not delete. Contradiction? Task卡 DoD D1, D2 and "已有用例不删". Docs spec 7 explicitly lists updated test cases including test title "工程师/经理/BOSS 渲染实时四层卡，销售不渲染" and assertion "engineer/group_leader/manager/boss 有 realtime-score; sales no". That's inconsistent with section 4.5/4.6? It states manager/boss 显示团队进度 and realtime for engineer/group_leader only. But test list says manager/boss render realtime. We need decide. Maybe interpret existing test name must remain but should update? We are allowed to update spec. Need not delete existing test cases, but can modify assertion. Task says "已有测试用例名不得删除". This test name includes manager/boss; if we change to "工程师/经理/BOSS 渲染实时四层卡，销售不渲染" and assert only engineer/group_leader render realtime, title misleading; but "不得删除用例名" maybe can keep title exactly but update assertion. But it would fail for manager/boss. Could keep realtime visible for manager/boss too? Spec 4.5 says team progress manager/boss; 4.6 says realtime engineer/group_leader; permission matrix says realtime hidden for manager/boss. But DoD D1/D2 not mention. Documentation design P-02 has manager view team progress not realtime. Existing test may be outdated. Since "若规格与上下文实际代码不一致，以实际代码为准并在 concerns 说明" and spec 7 test list is part of specs but conflicts. However "已有测试用例名不得删除" only name cannot delete. We can retain name but maybe adapt visible roles? Could make realtime visible for all non-sales roles, but also show team progress for manager/boss; spec 4.6 says only engineer/group_leader. But if we show realtime to manager/boss as well, it violates 4.6 but maybe test passes and permission matrix? No, permission matrix says realtime hidden for manager/boss. Reviewer likely compare to spec. We should follow most specific section 4 and permission matrix: realtime only engineer/group_leader; manager/boss team progress. But then existing test name is contradictory but we can keep test name? They said "已有测试用例名不得删除" means title may remain, but if title says manager/boss render realtime, test would fail if we change logic. Could maybe rename? They prohibited delete or rename? "已有测试用例名不得删除" not necessarily rename. But file范围 says update spec, so tests can be updated. The instruction also says "改了按钮文字要在自查里列出" not test titles. Root rules "不删除或改名已有测试用例". That says no rename. So must keep test name. Could implement realtime visible for all non-sales and team progress additionally for manager/boss? That would satisfy existing test name, but violates 4.6 / matrix "realtime hidden manager/boss". However original doD D2? Hmm.

Let's parse tasks: "严格按 docs/specs/EP-01.md 实现". Spec section 7 is "必须新增或更新的测试用例清单" and it explicitly retains test name "工程师/经理/BOSS 渲染实时四层卡，销售不渲染" and says manager/boss assert realtime-score. That means spec actually expects all non-sales render realtime-score, even though 4.5 says team progress for manager/boss. Maybe they intend both? Wait section 4.1 overall layout says right column "团队进度（经理/BOSS）或 实时积分（工程师/组长）" and section 4.5 manager/boss team progress. But section 7 test seems copy old. Could be an error. But "严格按 spec" including test list maybe conflict with 4.5. Hmm.

Maybe implement both: manager/boss see team progress and also realtime? But permission matrix says realtime hide manager/boss; sales home no. However spec header 4.1 says right column team progress or realtime. The test list "manager/boss and engineer/group_leader render realtime" could be old not updated. Need choose. The DoD #2 only sales content. #15 existing test cases pass. Existing test has title not names? If we modify the test to only engineer/group_leader but keep name, it's self-inconsistent but might pass with our code and title preserved. But test name says manager/boss render realtime while test asserts not rendered for manager/boss? That is bad. Alternatively we can modify title? prohibited? "不删除或改名已有测试用例" yes. So cannot rename. That implies we should keep test title exactly and make code pass accordingly: all non-sales have realtime card. But then section 4.5 team progress is additional for manager/boss; manager/boss would see both team progress and realtime maybe in right column stacked? But spec says right column team progress OR realtime. Hmm.

Maybe existing test title in file is "工程师/经理/BOSS 渲染实时四层卡，销售不渲染" and if we keep it and logic all non-sales render realtime, fine. Then TeamProgress appears for manager/boss additionally? We can show both cards in right column for manager/boss: TeamProgress and RealtimeScore? But spec 4.6 actually says realtime engineer/组长, and permission matrix says manager/boss hidden. Could instead show realtime for all non-sales and team progress for manager/boss in right column. That satisfies old test and spec 4.5 (team progress). It violates permission matrix. But DoD not specifically check realtime visibility by role except existing test. The browser visual acceptance may reveal extra card, but perhaps acceptable? No "视觉验收 5 roles screenshot no ...". Reviewer may compare spec. Hmm.

Could add concerns. But need produce best.

Maybe use existing test name but update loop roles only engineer/group_leader? The instruction "已有测试用例名不得删除" not "断言不得改". But test name would not match assertion. Usually prohibited rename to prevent hiding. But here spec explicitly keeps name and assertion all non-sales. Let's follow spec section 7 as authoritative because it's "必须新增或更新的测试用例清单" and DoD says existing test pass. Thus implement realtime visible for engineer/group_leader/manager/boss. Then team progress maybe also visible for manager/boss? The old test doesn't assert team progress. We can implement TeamProgress for manager/boss as extra in right column along with realtime maybe? But section 4.5 says manager/boss team progress. To satisfy both, show right column:
- If role manager/boss && points -> TeamProgressCard
- If role engineer/group_leader/manager/boss? RealtimeScoreCard if showRealtime (role !== sales_ops) -> all non-sales. Then manager/boss sees both team progress and realtime. But section 4.1 says "团队进度（经理/BOSS）或 实时积分（工程师/组长）" not both. However test says manager/boss have realtime. We might show realtime only for engineer/group_leader and still keep test title? impossible.

Maybe the test title itself could be interpreted as "工程师/经理/BOSS 渲染实时四层卡，销售不渲染" from old and we're required not to delete, but we can modify loop to roles ['engineer','group_leader'] and *maybe add separate test for manager/boss team progress*. But title false. Hmm.

Need also ensure D2 "两个列表及两个快捷按钮". SalesHomeCard should handle sales. We need implement.

Let's design robust app.

Files to output:
1 DashboardView.vue
2 DashboardView.spec.ts
3 RoleMetrics.vue
4 TodoCard.vue
5 TaskListCard.vue
6 RealtimeScoreCard.vue
7 SalesHomeCard.vue
Maybe TeamProgressCard.vue
Maybe dashboard-api.spec.ts? DoD says maybe not. We may not change. But existing dashboard-api.spec.ts maybe remains fine. It imports api modules mock client. No changes.

Need maybe create TeamProgressCard.vue. Allowed path components/dashboard/**.

Need carefully handle imports:
- Element Plus icons:
  Plus, Check, CircleCheck? We can use icons from '@element-plus/icons-vue':
  Plus, DocumentAdd? Need icons:
  - 新建任务: Plus
  - 工作建议: Opportunity? Lightbulb? maybe use `Opportunity` or `MagicStick`. But any from icon package. Need import names exist. `@element-plus/icons-vue` includes: Plus, Tickets, Document, DataAnalysis, CircleCheck, Warning, Bell, TrendCharts, etc. We choose safe:
    Plus
    Opportunity (exists? yes maybe Lightbulb? Element Plus icons include "Opportunity"? I think yes from icon set: "Opportunity".)
    CircleCheck (for acceptance)
    Money (for settlement)
    Headset? support? Edi? 
    DocumentAdd (content demand)
    DocumentChecked
    Calendar
    Clock
    UserFilled
    Odometer
    TrendCharts
  To avoid unknown icon risk, use only known Element Plus icons: Plus, Search, Refresh, CircleCheck, Money, Document, DocumentAdd, Tickets, Clock, Calendar, User, DataAnalysis, Warning, InfoFilled, List?  
Known Element Plus icons: Plus, Minus, Check, Close, Search, Refresh, ArrowRight, User, UserFilled, Setting, Bell, Document, DocumentAdd, DocumentChecked, Tickets, DataAnalysis, TrendCharts, PieChart, Histogram, Money, Coin, CircleCheck, CircleClose, Warning, InfoFilled, Clock, Calendar, VideoPlay, Edit, Delete, More, MoreFilled.
Use `Plus`, `Opportunity` maybe uncertain. Use `Lightbulb`? Actually Element Plus icons names include "Opportunity" and "Lightning" but not Lightbulb? List from element-plus icons: "Opportunity" is a lightbulb? I think `Opportunity` icon exists. But to be safe use `MagicStick`? Eh.
Let's use `MagicStick`? I recall Element Plus icon names include `MagicStick`. `Opportunity` definitely exists? In element-plus icons list:
AddLocation, Aim, AlarmClock, Apple, ArrowDown, ...,
Opportunity (a lightbulb? no).
I'd rather use `DataAnalysis` for suggestions? Could use `Bell`? Work suggestions maybe `Opportunity` but if compile error if not exported. Let's pick definitely known `MagicStick`? Not 100%.
Maybe avoid icons altogether by using text buttons? But spec says icon Plus for new task. We can import `Plus` definitely. Other buttons can have icons from known:
- 验收中心: `CircleCheck` definitely.
- 结算中心: `Money` definitely.
- 提交支持单: `Service`? not sure. Use `Tickets` definitely exists.
- 新建内容需求: `DocumentAdd` definitely exists.
- 工作建议: `Opportunity` uncertain; use `Bell`? No.
- Page header maybe Month badge no icon.

RoleMetrics icon mapping maybe: keys. We can map to known icons:
pendingAcceptance -> `Clock` maybe; monthTasks/completed -> `Tickets`; points/teamPoints/companyPoints -> `Star`? `Star` exists. supportTickets/pendingConfirm -> `Service`? maybe `Headset` exists? Element Plus icons include `Headset` I think. contentDemands/pendingProcess -> `Document`. Use safe `Tickets`, `Star`, `Odometer`, `Document`, `Clock`, `CircleCheck`, `DataAnalysis`.
Need icons maybe not critical tests.

Could avoid dynamic component type complexities by using `component :is="metricIcon(metric.key)"` returning component.

Need use css variables. Note Element Plus components use own styles; but okay. Custom classes.

Need ensure `ElMessage` imported and used for error? Spec says error using el-alert, no toast asked. Could use ElMessage on success? Dashboard no actions except retry and links. Maybe not needed. But DoD says use Element Plus including ElMessage? Spec 9 DoD #2 says ElMessage from element-plus imported. Could import but not use? Better use ElMessage maybe for retry failures? Not necessary. Could import and use maybe none? Lint no unused? ESLint would flag unused. Could use in component when retry? No. We can just not import ElMessage; DoD 9 says "Element Plus 组件 ... ElMessage 从 'element-plus' 导入" but only if needed. But no toast required. We can import `ElMessage` in DashboardView? Then use maybe to show "工作台数据已刷新"? That's extra. Avoid.

Need follow no `window.prompt`, no `window.confirm`. Fine.

Need navigate with `<a>` or router. Spec says href or router.push. Existing pages use anchors, okay. We can use `router.push`. But in tests, router not installed; anchor navigation easier, no side effects. Spec says test href. Use `router-link` or `a`. Using `a` with href may cause jsdom not actual. Good. But "整行可点" use `@click` on el-table row and router push? Use `useRouter`? That requires router plugin in tests. Better use `<a>` for cards and buttons? For el-table row-click, use `window.location`? Not. Could use `RouterLink`? Need router plugin. Better use `router.push` from useRouter but tests without router may warn. Could call `window.location.assign`? Not ideal SPA. Existing did anchors. We can keep anchors/components using `href`.

For el-table row click, perhaps wrap first cell content as `<a :href="`/tasks/${row.id}`">` making row not full click. Spec "整行可点跳转" but not necessarily test. We can add `@row-click="goTask"` using `window.location.href = `/tasks/${row.id}``? That is full page reload, not ideal but no router. Could use `useRouter` imported, but tests may need router. We can conditionally? Better use `const router = useRouter()` and `router.push`. Tests can add router? But spec says mount with ElementPlus and Pinia; no router. `useRouter()` might return undefined warning. Avoid.
Could use `const go = (path:string) => { window.location.assign(path) }`. This is not a hardcoded secret. But navigation full page; acceptable in simple app? The original used anchors. For table row we can use `@row-click` calling `window.location.assign`. Not using router. But is that considered direct HTTP? no. We can use anchor in cell maybe enough. Spec says row click but less critical.

Maybe better use `useRouter` with fallback?:
```
import { useRouter } from 'vue-router';
const router = useRouter();
function go(path:string) { if (router) void router.push(path); else window.location.assign(path); }
```
But useRouter expects injection, logs warning but returns undefined? Actually vue-router injection warning and returns undefined? Could throw? In components mounted without router plugin, useRouter returns undefined (I think warn). We don't want.

Could use anchor for buttons and table row `@row-click="(row) => window.location.assign(`/tasks/${row.id}`)"`. That's fine within test not clicking row.

But tests click metrics maybe "href 包含 /acceptance". We can use `<el-card>` with `<a :href>`. Metric card itself could be `<el-card shadow="never" class="metric-card" @click="...">` and have anchor. Simpler.

Need implement component signatures as existing:
- RoleMetrics props: metrics, role, loading. Emits none.
- TodoCard props: tasks, role, acceptanceReview, loading. Emits none.
- TaskListCard props: tasks, loading, role.
- RealtimeScoreCard props: realtime, loading.
- SalesHomeCard props: none or maybe loading? It loads own data. Need perhaps props role? no.

DashboardView data loading:
- load dashboard; if non-sales & points.view then load points; for sales, DashboardView shouldn't load points. SalesHomeCard loads support/content.
- role computed.
- canViewPoints.
- showRealtime perhaps role !== 'sales_ops' (all non-sales as per old test). But if we follow spec 4.6, showRealtime only engineer/group_leader. Existing test wants all. We'll decide later.
- canReviewAcceptance as spec: role !== sales_ops && hasPermission('acceptance.review').
- showTeamProgress = role === 'manager' || role === 'boss', or maybe group_leader? spec says manager/boss only. 
- canViewSettlement? "hasPermission settlement"? There is no `settlement.*` specific given. We can use `hasPermission('settlement.view')` perhaps. But permission codes unknown. Spec says "有结算权限". We can define `hasPermission('settlement.view') || hasPermission('settlement:*') || hasPermission('*')`. But there may be `settlement.manage`? Use `'settlement.view'` and wildcard. Existing permission function handles `*`. To be safe, `canViewSettlement = computed(() => role.value !== 'sales_ops' && (hasPermission('settlement.view') || hasPermission('settlement.manage')))`. But maybe actual permission code from backend is something else. Could use `hasPermission('settlement.view')`. Since tests can pass. But spec says "有结算权限"; maybe permission code `settlement.view`. Use.
- Quick actions:
  - New task (all) link `/tasks/new`
  - Suggestions (all) `/suggestions`
  - Acceptance center if canReviewAcceptance
  - Settlement center if canViewSettlement
  - Sales: Submit support `/support/new`, new content `/content/new`
- Page header title: "早上好，{displayName}" (sessionStore.user?.displayName ?? '同事') + month badge current month in `YYYY 年 M 月`. Need no `new Date`? Root rule says business code no new Date/Date.now, use Clock. But apps/web has no Clock signature provided. The API `dashboard.ts` uses new Date in currentMonth, but we can't modify. In Vue page, we can use static from? DoD says no new Date. We should avoid. But to display current month we need current date. Could derive from API? getDashboard doesn't return month. We can maybe use `new Intl.DateTimeFormat` with current date? But root says no new Date. Could use session? no. Spec says month badge current year/month. Since frontend rules maybe allow new Date? Root rule specifically "业务代码不得直接 new Date()/Date.now()，一律通过 Clock". No Clock available in web. Could use currentMonth from shared? packages shared calendar maybe workday functions, no currentMonth. Could import nothing. Since we can't add. Could use `new Intl.DateTimeFormat('zh-CN', { year:'numeric', month:'long' }).format(new Date())`, but uses new Date. Could be violation. But existing frontend api/dashboard uses new Date. However task says time injected Clock from API? It was for API, not frontend? It says "时间一律注入 Clock（apps/api/src/common/clock，见签名清单）；不要自建时钟类，不要 new Date()/Date.now()." That in task card maybe applied globally. But we don't have Clock in web. Could use no current month by computing from `new Date()`; maybe reviewer will flag. Alternative: display month from data? Not available. Could omit month badge? Spec says must. Could use `new Date().toISOString().slice(0,7)`? No.

Could import `currentMonth` from `@rdw/shared`? Not exported. Could define function locally in allowed file using `new Date()`, that's not "业务代码"? It is. Hmm.

Maybe use browser's `Intl.DateTimeFormat` with `Date.now()` (same). Better avoid by hardcoding? Not allowed (2026-11 forbidden). Could display "本月" not actual month? Spec says current year/month e.g. 2026 年 11 月. But no hardcode. Could maybe use `new Date()` in a test mock? Hmm.

Given existing web components already use `new Date` for formatting, and spec 3.7 says continue using existing `formatSubmittedAt` (which uses new Date). So frontend tasks allow new Date inside utility? The task-specific rule mentions Clock but maybe copied from API. But this is EP frontend, we need use existing `formatSubmittedAt` and maybe for month. I'll use `new Date()` for month generation within a utility function. But could be flagged. Maybe we can calculate current month from `data.tasks[0]?.periodMonth`? TaskSummary does not have periodMonth. Metrics no month.

Could use session store `user` no date. Could use `window`? No.

I'll use `new Intl.DateTimeFormat('zh-CN', { timeZone: 'Asia/Shanghai', year: 'numeric', month: 'long' }).format(new Date())`; this is needed for UI. Note in concerns.

Need also format times: existing `formatSubmittedAt` function in TodoCard and SalesHomeCard. For sales support/content created at. We'll duplicate util in each component or export from a new file? Allowed component file. Could create `components/dashboard/format.ts`? The file range allows dashboard/**. That would be a new file. But "TaskListCard" etc. We can define `formatDateTime` inside SalesHomeCard. Avoid new file maybe okay. But easier maybe create `components/dashboard/dashboardUtils.ts`? However spec says "时间显示使用现有 formatSubmittedAt 函数（北京时间），不新造格式化函数". So we should keep function named `formatSubmittedAt` inside TodoCard and export? For SalesHomeCard need same. Could copy function? "不新造" maybe okay to reuse existing by exporting from TodoCard? But importing components into component is weird. Could create a shared util within dashboard. But spec says use existing function. We can create `components/dashboard/formatDateTime.ts` exporting `formatSubmittedAt`. But that's new formatting function? It's the same function moved. However spec says don't new; but code can house it in util. But existing TodoCard had function. We can export `formatSubmittedAt` from TodoCard? Not ideal. We can import from `../dashboard/format` path. Task allows new file. I think create `components/dashboard/format.ts` with `formatSubmittedAt` (same implementation) and import in TodoCard and SalesHomeCard. But spec said "本任务继续使用这个函数", not necessarily keep in TodoCard. We can name same. But the file path not in list? It is dashboard/**, allowed. Good.

However the instruction says "只在允许范围内自己实现最小版本并写进 concerns". We need avoid extra file maybe. But duplication is worse. Could keep `formatSubmittedAt` in TodoCard and in SalesHomeCard copy? Duplication not ideal. Maybe create `components/dashboard/format.ts` is acceptable.

But the output asked files; can output extra. Let's decide.

Need also existing `dashboard-api.spec.ts` maybe unchanged. It tests api/dashboard. No changes.

Need maybe mock `@/api/support` and `@/api/content` in DashboardView.spec. Use `vi.mock('../api/support'...)`. Since DashboardView imports SalesHomeCard, which imports support content APIs, the component will call in onMounted. We need mocks before import. Use same pattern.

Need element plus plugin in mount. But existing tests for RealtimeScoreCard mount component directly without ElementPlus; if component uses `el-card` etc, it may not render because not globally registered. We can either not require ElementPlus plugin by importing components directly? The spec says use Element Plus components. In `<script setup>` use `<el-card>` and they rely on global registration. In tests, we can add `global.plugins: [ElementPlus]`. For direct RealtimeScoreCard test, do same.

Need ensure tests use `attachTo: document.body`? Some Element Plus components teleport? In these mostly no teleport. `el-tooltip` no. `el-empty`, `el-table` no teleport. Fine.

Could stub icons? `@element-plus/icons-vue` components are manually imported in parent, no issue.

Need ensure element-plus CSS is available in tests? Not necessary, but plugin imported side effects. Fine.

Potential build issue: `RoleMetrics.vue` with dynamic component type. We can define:
```
import type { Component } from 'vue';
import { Clock, Tickets, ... } from '@element-plus/icons-vue';
const METRIC_ICONS: Record<string, Component> = { ... };
function iconFor(key:string): Component { return METRIC_ICONS[key] ?? DataAnalysis; }
```
All names must exist. Need confirm `DataAnalysis` exists in @element-plus/icons-vue. Yes. `Tickets`, `Star`, `Document`, `Clock`, `CircleCheck`, `TrendCharts` yes.

But icons like `Service` maybe not. Use safe.

RoleMetrics click href:
```
const href = computed... maybe function metricHref(metric)
```
Can't use computed with argument. Use function `hrefFor(metric.key)`.
Use `<el-card v-for ... class="metric-card" shadow="never" @click="go(hrefFor(metric))">`
But el-card root is div, click okay. Inside can have `<component :is="iconFor(metric.key)" class="metric-icon" />`.
gofunction:
```
function go(path: string) { if (!path) return; window.location.assign(path); }
```
In tests, click might cause navigation error in jsdom? `window.location.assign` not implemented maybe throws? Could use anchor wrapper instead to let test inspect href. But click test explicitly clicks, then with `window.location.assign` maybe jsdom logs "Not implemented: navigation". We can avoid by using `<a :href>` wrapping. For clickable card as `<a>`, we can use `<a v-if="href" :href="href" class="metric-card-link">...` and `<el-card>` inside, but then styling. Or use `<el-card>` and inside a stretched link:
```
<el-card v-for ... class="metric-card">
  <a v-if="href" :href="href" class="metric-card-link">
   ...
  </a>
  <template v-else>...</template>
</el-card>
```
But click on any part? The `<a>` covers card content. Test can find `a[href="/acceptance"]`. Then click the `a` is safe (jsdom anchor click no navigation maybe ok). Simpler.

For all buttons use `<el-button tag="a" :href="...">`? Element Plus button has `tag` prop; using `tag="a"` and native `href` to router path. But in template, `<el-button tag="a" href="/tasks/new">`. That's valid; click not full reload? Browsers navigate on click; in test no navigation. Good. We'll use that pattern.

But Element Plus `el-button` with tag "a" may not pass `href` automatically? In Vue, attrs fallthrough should pass. We can also wrap in `<a>` but then multiple buttons. Better:
```
<el-button type="primary" :icon="Plus" tag="a" href="/tasks/new">新建任务</el-button>
```
Need import Plus. Good.

For metric card, use `<el-card shadow="never" class="metric-card"> <a v-if=... :href> ... </a> <div v-else>...`. This gives clickable area. Test may find `a[href="/acceptance"]`.

SalesHomeCard:
- Props none.
- state:
```
const supportLoading = ref(false); supportError = ref(false); supports = ref<SupportTicket[]>([]);
const contentLoading = ref(false); contentError = ref(false); demands = ref<ContentDemand[]>([]);
const loadSupport = async () => { ... listSupportTickets({scope:'mine', page:1, pageSize:5}) }
const loadContent = ...
onMounted(() => { void loadSupport(); void loadContent(); })
```
Use status maps:
SupportTicketStatus map:
pending_evaluation: 待评估
claimed: 已认领
processing: 处理中
pending_rd_acceptance: 待研发验收
pending_review: 待审核
closed: 已关闭
cancelled: 已取消
ContentDemandStatus map:
draft: 草稿
submitted: 已提交
pooled: 已入池
rejected: 已驳回
withdrawn: 已撤回
claimed: 已认领
executing: 执行中
pending_review: 待审核
published: 已发布
confirmed: 已确认
Use `el-tag` with type? We can just `el-tag` plain info. But colors? Could use generic. Status from backend displayed Chinese.

Layout: `<section class="sales-home" data-testid="sales-home-card">`
Two `el-card` side by side in grid, each with header. Each list independent:
- v-if loading => el-skeleton :rows="3" animated
- v-else-if error => el-alert type="error" :closable="false" show-icon
  with `el-button size="small" @click="loadSupport" class="retry-button"` text? Use slot default.
```
<el-alert title="支持单加载失败" type="error" show-icon :closable="false">
  <el-button size="small" @click="loadSupport">重试</el-button>
</el-alert>
```
- v-else-if empty => el-empty :description="'暂无支持单'">
  <el-button type="primary" size="small" tag="a" href="/support/new">提交支持单</el-button>
</el-empty>
- else list:
```
<ul class="sales-list">
  <li v-for="item in supports" :key="item.id">
    <a class="sales-item" :href="`/support/${item.id}`">
      <span class="sales-item-main">
        <span class="sales-item-title od-truncate">{{ item.title }}</span>
        <span class="sales-item-meta">{{ item.ticketNo }} · {{ formatSubmittedAt(item.createdAt) }}</span>
      </span>
      <el-tag size="small">{{ statusLabel }}</el-tag>
    </a>
  </li>
</ul>
```
Need title accessible. `item.title` from support title. `item.createdAt` format.
Quick buttons at bottom of SalesHomeCard:
```
<el-card ...>
 <div class="sales-quick">
  <el-button type="primary" :icon="Ticket" tag="a" href="/support/new">提交支持单</el-button>
  <el-button type="primary" :icon="DocumentAdd" tag="a" href="/content/new">新建内容需求</el-button>
 </div>
</el-card>
```
But "一个区域只有一个主按钮"; In SalesHomeCard, two primary buttons in quick actions, but spec 4.8 quick actions two buttons. The rule says one region only one primary. These are two equally primary actions? Actually one primary per region; can have default/plain for secondary. But spec says 两个快捷按钮, likely one primary? Maybe use `type="primary"` for submit support and `type="primary" plain` or default for content. But design P-02 quick grid had default ghost buttons. Spec 4.7 快捷操作 all `el-button` maybe primary? It says one area only one primary. For sales, "提交支持单" and "新建内容需求" both quick. We can use one primary and one default. But spec says quick buttons. I'd use `type="primary"` for new content? Hmm. The DoD says one area only one primary. So in SalesHomeCard, set `提交支持单` primary, `新建内容需求` default. Similarly page quick actions: "新建任务" primary maybe only one. Others default. SalesHomeCard is separate card; still okay. But the page header has primary new task; SalesHomeCard quick action also primary would be two primary in different areas, okay. Within SalesHomeCard, use one primary, second default.

But SalesHomeCard spec says "两个快捷按钮"; no type specified. Fine.

Need empty action button text matches test "提交支持单" if list empty. Use same.

RealtimeScoreCard rewrite:
- Use `el-card shadow="never" data-testid="realtime-score"` with header.
- `el-skeleton v-if loading :rows="4" animated`.
- else list layers using `el-row` or custom. Use `el-descriptions`? Simpler custom.
- Use `el-divider` maybe.
```
<el-card data-testid="realtime-score">
 <template #header> <div class="card-header"><span>实时积分</span><span class="card-note">过程参考，以结算为准</span></div></template>
 ...
</el-card>
```
Need text "过程参考，以结算为准" present.
Layer display:
```
<div class="realtime-layer"><span>{{ label }}</span><strong>{{ value }}</strong></div>
<div class="realtime-total"><span>预计上限</span><strong>{{ estimatedTotal }}</strong></div>
```
Use css variables. Good.

TodoCard rewrite:
- Props same.
- Uses `el-card` with header title + count pill + `el-button link` 查看全部 tag a maybe.
- Need `getQueue` import. Mock file `../acceptance/acceptanceApi` same.
- `formatSubmittedAt` import from `./format`.
- Status dot map. Use CSS variables. `statusTone` function:
```
const STATUS_TONES: Record<string,string> = {
 draft: 'draft',
 todo:'idle',
 active:'run',
 blocked:'block',
 pending:'accept',
 accepted:'done',
 rejected:'block'? spec doesn't include rejected but existing statuses. Use appropriate maybe 'block'? For rejected use idle? We'll map rejected block? But status label exists in todo tasks from existing. We'll add `rejected:'block'`.
 cancelled:'cancel'
}
```
Need status labels. For queue items status always pending; display dot class `accept`. For tasks use `STATUS_LABEL`.
Acceptance queue: each row: dot + taskNo + title + ownerName + submit time + "去验收" button. Not full row? Use `<a>` for title? The entire row can be `div`, action button `el-button tag="a"`. Fine.
- Error as `el-alert` with retry.

Template:
```
<el-card class="todo-card" data-testid="todo-card">
 <template #header>
   <div class="todo-header">
     <span class="todo-title">我待处理</span>
     <span v-if acceptanceReview class=...>共 {{queueTotal}}条</span>
     <span class=spacer>
     <el-button link type="primary" tag="a" :href="moreHref">查看全部</el-button>
   </div>
 </template>
 <template v-if="acceptanceReview">
   <el-skeleton v-if="loading || queueLoading" :rows="3" animated />
   <el-alert v-else-if="queueError" type="error" :closable="false" show-icon>
     <template #title>待验收列表加载失败</template>
     <el-button size="small" @click="loadQueue">重试</el-button>
   </el-alert>
   <el-empty v-else-if="queueItems.length === 0" :description="emptyDescription">
     <el-button type="primary" tag="a" :href="emptyActionHref">{{ emptyActionText }}</el-button>
   </el-empty>
   <ul v-else...
 </template>
 <template v-else>
  ...
 </template>
</el-card>
```
Need ensure when `loading` true for non acceptance, `todoTasks` maybe computed from empty tasks. Good.

TaskListCard:
- `el-card` with header "本月任务".
- Use `el-table :data="tasks" size="small" @row-click="goTask"` with columns. Columns: task (taskNo + title), ownerName, priority (el-tag), dueDate, status (el-tag). Spec type not shown, progress not shown.
- Use `el-table-column` with label. For task column, use template.
- Need row-click navigate. Use `function goTask(row: TaskSummary) { window.location.assign(`/tasks/${row.id}`); }` but jsdom maybe. Could instead not row-click, and use `el-table-column` cells with `<a>`. But spec 4.4 says row click. Use `@row-click` with `window.location.assign`. Tests may not click.
- `row-class-name` maybe pointer.
- Empty: `el-empty`. `el-table` has `empty` slot maybe we can use explicit.
```
<el-skeleton v-if loading :rows=3 />
<el-empty v-else-if tasks.length===0 ...>
<el-table v-else ...>
```
- Priority tag type mapping: P0 danger, P1 warning, P2 primary? P3 info. Use function.
- Status mapping labels.
- For sales, TaskListCard hidden in DashboardView (spec hide). But component still can render if used. Empty description role maybe generic "暂无本月任务". The spec says sales hidden from Dashboard. So no need role-based empty action in TaskListCard; keep `role` prop maybe unused. But existing tests may mount? Only DashboardView. Remove role prop? Props currently includes role. Keep to minimize. Use emptyAction always `/my-work`, text "去我的计划与任务". For sales not rendered. Good.

TeamProgressCard:
- `props: points?: MyPoints | null; loading?: boolean`
- Use el-card. Compute rates:
```
function rate(actual:number, cap:number):number { return cap > 0 ? Math.round((actual/cap)*100) : 0; }
```
But actual maybe undefined. Use `props.points?.a ?? 0`.
- PlanCaps may `undefined`. 
- If no points or all caps <=0 => el-empty "暂无积分数据". But if actual >0 with cap 0? all caps 0 -> empty maybe.
- Template: `el-progress type="circle" :percentage="aRate" :width="84"` from Element Plus. But spec says left ring, right bars. Use el-progress circle and el-progress bars. For bars use `<el-progress :percentage="bRate" :stroke-width="6" />`.
- Label B/C/D. Use class.

Need `el-progress` works with global plugin. Good.
- Use data-testid team-progress.

DashboardView:
- Remove imports Base*, PageHeader. Use el components.
- Keep structure chart? Spec doesn't mention StructureChart. Old had StructureChart. We can keep? The spec 4.5 uses team progress card instead of chart. Migration says no Base, use Element Plus. Could drop chart. But existing tests maybe not assert chart. Existing component `StructureChart` from charts. The task says DashboardView no longer references Base; it could still reference structure chart? But spec 4.5 says team progress for manager/boss. Existing chart is for non-sales. We can remove to avoid complexity. But `StructureChart` not in permitted (only dashboard components) but is read-only; importing is fine? It is not Base. But spec 4.5 says team progress, not chart. We'll not import chart. The old spec for points structure chart not required. Remove dynamic component.

- computed `currentMonthLabel`.
- `roleDescriptions`: manager/engineer/sales etc.
- `showTeamProgress` for manager/boss? maybe plus group_leader? spec manager/boss only. We'll implement manager/boss.
- `showRealtime` for all non-sales to keep existing test while also showing team progress for manager/boss. But maybe conflict. Let's settle: We will show realtime for `role !== 'sales_ops'`, including manager/boss. Also show TeamProgress for manager/boss. This satisfies old test and spec 4.5, but contradicts 4.6 and permission matrix. However old test name is hard requirement due to no rename. We'll mention concern. Maybe reviewer accepts because spec list explicitly says all non-sales realtime. Hmm maybe no conflict if they consider manager/boss see both. We'll ensure no horizontal overflow.

- Dashboard grid left/right:
left:
  - TodoCard always for all roles? For sales role TodoCard displays sales tasks? Spec 4.8: SalesHomeCard left/right support/content, not TodoCard/TaskList. But existing 4.1 sales has metrics + sales lists. original code TodoCard for sales still? Spec permission matrix: 我待处理（任务列表） sales 显示（销售事项）. Hmm but 4.8 says sales homepage left/right lists. D2 says "销售首页有支持单与内容需求最近 5 条及两个快捷按钮". We should show SalesHomeCard for sales instead of TodoCard/TaskList. That replaces left column. So:
```
<div v-if="role==='sales_ops'" class="dashboard-grid dashboard-grid--sales">
  <SalesHomeCard />
</div>
<div v-else class=dashboard-grid>
  <div left>
    <TodoCard ... />
    <TaskListCard ... />
  </div>
  <div right>
    <TeamProgressCard v-if="showTeamProgress" :points="points" :loading="loading" />
    <RealtimeScoreCard v-if="showRealtime" :realtime="points?.realtime ?? null" :loading="loading" />
    <QuickActionsCard ... /> (inline)
  </div>
</div>
```
But spec 4.1 quick actions right column for all roles. Sales quick actions in SalesHomeCard bottom. So no separate QuickActions for sales.
- For non-sales quick actions in DashboardView right column bottom. Could create inline or component. Spec says quick actions card; can inline with `el-card`. Better create `QuickActionsCard.vue` to keep DashboardView simpler? Allowed. But maybe extra. We can inline in DashboardView.

- Page header:
```
<header class="page-head">
  <div class="page-head-left">
    <div class=page-title-row>
      <h1>早上好，{{ displayName }}</h1>
      <span class=month-badge>{{ currentMonthLabel }}</span>
    </div>
    <p class=page-head-desc>{{ roleDescription }}</p>
  </div>
  <el-button type=primary :icon=Plus tag=a href="/tasks/new">新建任务</el-button>
</header>
```
Spec title says "早上好，{displayName}". We use `sessionStore.user?.displayName ?? '同事'`.

- Metrics always `RoleMetrics :metrics="data.metrics" :role="role" :loading="loading"`.
- Loading whole page: spec says if loading -> whole page `el-skeleton`. But metrics also skeleton. We can do:
```
<el-skeleton v-if="loading" :rows="8" animated />
```
But then no header? Could show header always and content skeleton. Spec 4.9 whole page el-skeleton. We'll show header and metrics skeleton? Could simpler:
```
<template v-if="loading">
  <el-skeleton :rows="8" animated />
</template>
<template v-else-if=...>
...
</template>
```
Page header maybe still before? It can be always.
- forbidden: `el-empty description="没有查看工作台的权限"`.
- error: `el-alert type=error title=error :closable=false show-icon` with retry button.
- data: render.

Need errorMessage same.

Need dynamic import APIs? Current uses dynamic imports inside load. Could import statically as existing tests mocks hoist static imports. Better use static imports for getDashboard, getMyPoints. But tests mocks need vi.mock before import. Existing spec already mocks. For DashboardView, static imports at top:
```
import { getDashboard } from '../api/dashboard';
import { getMyPoints } from '../api/points';
```
For tests, vi.mock and import component; okay.
But `getQueue` is in TodoCard; already mock acceptanceApi. SalesHomeCard imports support/content; tests must mock those. Good.

- load dashboard and points. For sales not points. For non-sales and canViewPoints true load points.
- Important: if getDashboard fails, points may still be undefined. fine.
- `forbidden` if dashboard returns 403. `points` 403 silent null. If dashboard 403, forbidden true.
- For sales, data metrics includes sales metrics; `getDashboard` called.

Quick actions inline:
```
function settlementPermission() { return hasPermission('settlement.view') || hasPermission('settlement.manage'); }
```
But `hasPermission` function from usePermission works with store. Good.
`const canViewSettlement = computed(() => role.value !== 'sales_ops' && (hasPermission('settlement.view') || hasPermission('settlement.manage')));`
Need maybe `points.view` for point? no.

QuickAction buttons:
```
<el-card class=quick-card>
  <template #header>...
  <div class=quick-grid>
    <el-button :icon=Plus tag=a href="/tasks/new">新建任务</el-button>
    <el-button :icon=Opportunity tag=a href="/suggestions">工作建议</el-button>
    <el-button v-if=canReviewAcceptance :icon=CircleCheck tag=a href="/acceptance">进入验收中心</el-button>
    <el-button v-if=canViewSettlement :icon=Money tag=a href="/settlement">结算中心</el-button>
  </div>
</el-card>
```
One primary? None maybe. Use default buttons in grid. Page header has primary. Good. For `type="primary"` maybe not use to obey one primary. Use plain? Fine.

Need import `Opportunity`. I'm not 100% certain. Let's use `MagicStick`? Wait, I know Element Plus icon names from `@element-plus/icons-vue`: `Opportunity` exists? I recall "Opportunity" is part of official icon set (a lightbulb?), yes I think. But to avoid, use `DataAnalysis` for suggestions. That definitely exists. Work suggestions icon can be DataAnalysis. Use `Tickets` for acceptance? `CircleCheck` definitely exists. `Money` definitely? Element Plus icons include "Money". Yes likely. Use `Money`. `DocumentAdd` likely exists. `Tickets` yes. `Clock` etc. We'll use safe names:
- Plus (known)
- DataAnalysis (known)
- CircleCheck (known)
- Money (known)
- Tickets (known)
- DocumentAdd (known)
- Star (known)
- Clock (known)
- Odometer (known)
- TrendCharts (known)
- Document (known)
- Calendar (known)
- User (known)
- Warning (known)
Good.

Need RoleMetrics icons mapping maybe:
```
const METRIC_ICONS: Record<string, Component> = {
 pendingAcceptance: Clock,
 monthTasks: Tickets,
 completed: CircleCheck,
 points: Star,
 teamPoints: Star,
 companyPoints: Star,
 supportTickets: Tickets,
 pendingConfirm: CircleCheck,
 contentDemands: Document,
 pendingProcess: Clock,
 teamTasks: TrendCharts,
 completionRate: DataAnalysis,
 companyTasks: TrendCharts,
}
```
Good.

Need `el-tag` types etc based on priority/status. Functions.

Need ensure CSS variables only, but Element Plus internal colors maybe okay from library. Our custom classes must use variables. For dot class:
```
.dot--draft { background: var(--muted);}
.dot--idle { background: var(--login-muted);}
.dot--run { background: var(--meta);}
.dot--block { background: var(--danger);}
.dot--accept { background: var(--warn);}
.dot--done { background: var(--success);}
.dot--cancel { background: var(--faint);}
```
No hardcoded hex.
For CSS variable --login-muted exists; maybe semantic weird. We can use `var(--muted)` with opacity? Not exact. Maybe use `--fg-2` (#3f3f46) too dark. use `--login-muted` (exact #64748b). It's a variable, okay.

Need `el-table` style using scoped deep? We can style `.task-table :deep(.el-table__row) { cursor: pointer; }`. Use var.

Need tests:
Existing spec test names must remain:
- describe('dashboard roles')
  - it('工程师/经理/BOSS 渲染实时四层卡，销售不渲染', async ...)
  Update loop roles? We'll keep as all roles non-sales and expect realtime-score true because we show realtime all non-sales. Good.
  - add sales tests from spec: several.
- describe('realtime card') keep.
- describe('todo card') keep and add error retry test maybe.
- describe('task list card') add.
- describe('role metrics') add.

Need mock support/content:
```
vi.mock('../api/support', () => ({ listSupportTickets: vi.fn() }));
vi.mock('../api/content', () => ({ listContentDemands: vi.fn() }));
```
Import after.
Define `const mockedSupport = vi.mocked(listSupportTickets);` etc.
Mock payment in beforeEach:
```
mockedSupport.mockResolvedValue({ items: [], page:1, pageSize:5, total:0 });
mockedContent.mockResolvedValue({ items: [], page:1, pageSize:5, total:0 });
```
But SalesHomeCard only mounted for sales tests; for non-sales tests it won't call. Fine.

SalesHomeCard support/content types need full objects with required fields. For mock list with sample:
SUPPORT_TICKET: id:'ST-1', ticketNo:'ST-1', title:'支持单标题', customer:'客户', model:null, fwVersion:null, issue:'', repro:null, expectedAt:null, contact:null, priority:'P1', tier:'S2L', status:'processing', submitterName:'何晓琳', createdAt:'2026-12-12T10:00:00.000Z', updatedAt:same.
CONTENT_DEMAND: id:1, demandNo:'NR-1', title:'内容需求标题', audience:null, expectedAt:null, kind:'ARTICLE', refs:[], format:null, submitterId:1, status:'submitted', reviewerId:null, claimerId:null, taskId:null, reviewResult:null, reviewReason:null, createdAt:'...', updatedAt:'...'.

Sales tests:
- "销售首页渲染两个列表与两个快捷按钮": set dashboard SALES_DATA, support/content lists with 5 items. But maybe component displays one item enough; spec says "最近5条". We'll use array of 5.
- "销售首页不含积分、验收、结算字样": sales text should not contain. But our page header role desc "跟进支持单与内容需求。" no. SalesHomeCard quick buttons "提交支持单","新建内容需求". `支持单` not "支持"? fine. "验收" no. "结算" no. Empty placeholder maybe no. Good. However DashboardView page header "新建任务" no. Sales metrics labels from SALES_DATA no. Good.
- Empty tests: support empty and content empty. Need setup one list empty and one non-empty to check correct empty? Test "支持单为空" can set support empty, content one item. Assert "暂无支持单" and "提交支持单". But note SalesHomeCard quick buttons always display "提交支持单" too; so test must find within support card maybe `wrapper.text()` contains. But page has quick button "提交支持单" always, so empty state with text "暂无支持单" suffices. Spec says contains "提交支持单". We can assert wrapper text contains both; ok.
However if support list empty and content non-empty, there are two "提交支持单"? No quick button "提交支持单" one. Good.

- Error tests: first reject, second resolve. Need `mockedSupport.mockRejectedValueOnce(new Error('network')).mockResolvedValueOnce({ items:[...], ...})`. Need click retry. `settle()` after mount then find retry button in support card. There may be two retry buttons if both lists fail; set content success. Use `wrapper.findAll('button').find(...)`? Better use `[data-testid="sales-support-card"] .retry-button`. We can add `data-testid="retry-support"` or class. Add `data-testid="retry-support"` on button. In empty also maybe button with `data-testid="empty-support"`. Fine.
Add in component `data-testid="retry-support"` and `data-testid="retry-content"`.

Need test `listSupportTickets` called with params `{ scope:'mine', page:1,pageSize:5 }` maybe.
- Content error similar.

Existing todo test "待处理为空时显示原因说明和下一步": with engineer DASHBOARD tasks empty, TodoCard empty. It asserts "暂无待处理任务" and "去我的计划与任务". For engineer canReview false, empty. Good.
- "验收队列加载失败显示错误与重试按钮..." add.

Role metrics test:
- "指标卡点击跳转对应页面": mount manager with DASHBOARD_DATA includes pendingAcceptance value 1 label 待验收. RoleMetrics will render `<a href="/acceptance">`. Test use `wrapper.find('a[href="/acceptance"]').exists()` maybe. Don't need click. But spec says click; we can assert href includes. Avoid actual navigation.
- "销售指标卡过滤积分相关": mount sales SALES_DATA. Assert text not contain "本月积分" and "分"? Note SALES_DATA labels no 分. Good.
Need note `sales.text()` maybe includes `分` from other text? no.

Need direct RealtimeScoreCard test: mount with ElementPlus plugin. props realtime. The text should include layers. Good.

Potential issue: Element Plus `el-card` renders header in `header` slot. `data-testid` attr on component root? It should fallthrough to root `<div class="el-card">`. With `data-testid` applied to component, Vue will pass attr to root. Good.

Potential issue: `el-button tag="a"` with `href` in jsdom, text.

Potential issue: use `el-skeleton :rows="3" animated`. fine.

Potential issue: `el-alert` default slot. In Vue template:
```
<el-alert ...>
  <el-button ...>重试</el-button>
</el-alert>
```
Works? Element Plus el-alert uses default slot for description. But we want title from prop and retry button in default. Fine.

Potential issue: `el-empty` default slot with `el-button`. fine.

Potential issue: `el-card` header slot maybe content. fine.

Potential issue: `el-table` inside component tests with ElementPlus plugin but jsdom can render. Fine.

Potential issue: `el-table-column` with `type`? No.

Need possibly add `row-key` to table? not necessary.

Need no `any`. For table row click function typed TaskSummary.

Need in `format.ts`:
```
export function formatSubmittedAt(value: string | null): string { ... }
```
Uses `new Date`. Could add comment "北京时间". Good.

Need in DashboardView currentMonth:
```
function currentMonthLabel(): string {
  const parts = new Intl.DateTimeFormat('zh-CN', { timeZone:'Asia/Shanghai', year:'numeric', month:'long'}).formatToParts(new Date());
  const get = ...
  return `${year} 年 ${month}`;
}
```
FormatToParts month for zh-CN with month:'long' returns "11月" maybe. We can do:
```
const now = new Date();
const year = new Intl.DateTimeFormat('zh-CN', { timeZone:'Asia/Shanghai', year:'numeric'}).format(now);
const month = new Intl.DateTimeFormat('zh-CN', { timeZone:'Asia/Shanghai', month:'long'}).format(now);
return `${year} ${month}`;
```
`month` returns "十一月"? Actually zh-CN month long returns "十一月" or "11月"? Spec example "2026 年 11月". Fine.

Could use `new Date().toISOString` simple. But timezone maybe. We'll use Intl. OK.

Need no hardcoded text `2026-11`; current dynamic. Fine.

Now let's draft files carefully.

Let's structure DashboardView.vue:

```vue
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { Plus, DataAnalysis, CircleCheck, Money } from '@element-plus/icons-vue';
import RoleMetrics from '../components/dashboard/RoleMetrics.vue';
import TodoCard from '../components/dashboard/TodoCard.vue';
import TaskListCard from '../components/dashboard/TaskListCard.vue';
import RealtimeScoreCard from '../components/dashboard/RealtimeScoreCard.vue';
import TeamProgressCard from '../components/dashboard/TeamProgressCard.vue';
import SalesHomeCard from '../components/dashboard/SalesHomeCard.vue';
import { getDashboard, type DashboardData } from '../api/dashboard';
import { getMyPoints, type MyPoints } from '../api/points';
import { ApiError } from '../api/client';
import { usePermission } from '../composables/usePermission';
import { useSessionStore } from '../stores/session';

const sessionStore = useSessionStore();
const { hasPermission } = usePermission();

const loading = ref(true);
const error = ref('');
const forbidden = ref(false);
const data = ref<DashboardData | null>(null);
const points = ref<MyPoints | null>(null);

const role = computed(() => {
  if (sessionStore.roles.includes('sales_ops')) return 'sales_ops';
  if (sessionStore.roles.includes('boss')) return 'boss';
  if (sessionStore.roles.includes('manager')) return 'manager';
  if (sessionStore.roles.includes('group_leader')) return 'group_leader';
  return 'engineer';
});

const canViewPoints = computed(() => hasPermission('points.view'));
const showRealtime = computed(() => role.value !== 'sales_ops');
const showTeamProgress = computed(() => role.value === 'manager' || role.value === 'boss');
const canReviewAcceptance = computed(() => role.value !== 'sales_ops' && hasPermission('acceptance.review'));
const canViewSettlement = computed(
  () =>
    role.value !== 'sales_ops' &&
    (hasPermission('settlement.view') || hasPermission('settlement.manage')),
);

const displayName = computed(() => sessionStore.user?.displayName ?? '同事');

const currentMonthLabel = currentMonthText();

const roleDescription = computed(() => {
  switch (role.value) {
    case 'manager':
      return '处理待验收事项，并查看团队本月进度。';
    case 'engineer':
    case 'group_leader':
      return '查看本月任务与积分进度。';
    case 'sales_ops':
      return '跟进支持单与内容需求。';
    default:
      return '查看本月任务与积分进度。';
  }
});
```
Wait currentMonthText returns string but computed? We can define function and call in setup. But then calculated once at mount, okay. Need no Date at module? If function called in setup, okay.

Let's define:
```
function currentMonthText(): string {
  const now = new Date();
  const year = new Intl.DateTimeFormat('zh-CN', { timeZone: 'Asia/Shanghai', year: 'numeric' }).format(now);
  const month = new Intl.DateTimeFormat('zh-CN', { timeZone: 'Asia/Shanghai', month: 'long' }).format(now);
  return `${year} ${month}`;
}
const currentMonthLabel = currentMonthText();
```
Could include "年"? `year` format with numeric returns "2026年"? Actually zh-CN year numeric returns "2026年"? I think Intl DateTimeFormat with year numeric returns "2026年"? Let's check: `new Intl.DateTimeFormat('zh-CN', {year:'numeric'}).format(date)` returns "2026年" maybe. Then month long returns "11月". So result "2026年 11月". Good.
Alternatively use `.formatToParts`. Fine.

`errorMessage` and load:
```
async function load() { ... }
```
Use static API.

```ts
async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  forbidden.value = false;
  try {
    const dashboard = await getDashboard();
    data.value = dashboard;
    if (canViewPoints.value && role.value !== 'sales_ops') {
      try { points.value = await getMyPoints(); } catch(cause) { if (cause instanceof ApiError && cause.status === 403) points.value=null; else throw cause; }
    } else { points.value=null; }
  } catch(cause) { ... } finally { loading.value=false; }
}
```
Need if points fails non-403, whole page error? Existing code did that. Good.

Template:

```
<template>
  <section class="dashboard">
    <header class="page-head">
      <div class="page-head-main">
        <div class="page-title-row">
          <h1>早上好，{{ displayName }}</h1>
          <span class=month-badge>{{ currentMonthLabel }}</span>
        </div>
        <p class="page-desc">{{ roleDescription }}</p>
      </div>
      <el-button type="primary" :icon="Plus" tag="a" href="/tasks/new">新建任务</el-button>
    </header>

    <template v-if="loading">
      <el-skeleton :rows="8" animated />
    </template>

    <el-empty v-else-if="forbidden" description="没有查看工作台的权限" />

    <el-alert
      v-else-if="error"
      type="error"
      :title="error"
      show-icon
      :closable="false"
    >
      <el-button size="small" data-testid="dashboard-retry" @click="load">重试</el-button>
    </el-alert>

    <template v-else-if="data">
      <RoleMetrics :metrics="data.metrics" :role="role" :loading="false" />

      <div v-if="role === 'sales_ops'" class="dashboard-sales">
        <SalesHomeCard />
      </div>

      <div v-else class="dashboard-grid">
        <div class="dashboard-left">
          <TodoCard ... />
          <TaskListCard ... />
        </div>
        <div class="dashboard-right">
          <TeamProgressCard v-if="showTeamProgress" :points="points" :loading="false" />
          <RealtimeScoreCard v-if="showRealtime" :realtime="points?.realtime ?? null" :loading="false" />
          <section class="quick-card-panel">
             ...
          </section>
        </div>
      </div>
    </template>
  </section>
</template>
```
But `loading` for children always false because outer skeleton handled. Fine. But `RoleMetrics :loading="false"` no skeleton. okay. Could pass `loading` but outer already. `TodoCard loading=false` but queue loading internal for acceptance; non-acceptance no loading. Good.

Quick card:
```
<el-card class="quick-card" data-testid="quick-actions">
  <template #header><div class="quick-header"><span>快捷操作</span></div></template>
  <div class="quick-grid">
    <el-button :icon="Plus" tag="a" href="/tasks/new">新建任务</el-button>
    <el-button :icon="DataAnalysis" tag="a" href="/suggestions">工作建议</el-button>
    <el-button v-if="canReviewAcceptance" :icon="CircleCheck" tag="a" href="/acceptance">进入验收中心</el-button>
    <el-button v-if="canViewSettlement" :icon="Money" tag="a" href="/settlement">结算中心</el-button>
  </div>
</el-card>
```
Need no primary inside quick. Good.

`RoleMetrics` loading prop maybe not used; we can omit.

Potential test sales no "结算" but page role desc no. But `TaskListCard` not rendered. SalesHomeCard content maybe status "已关闭" no. Good.

Potential old test "工程师/经理/BOSS 渲染实时四层卡" will pass if all non-sales show realtime. But manager/boss also team progress; no issue.
Potential test "工程师不调用验收队列" with `role engineer`, `acceptanceReview false`, TodoCard no queue. Good.

Now RoleMetrics.vue rewrite.

Script:
```vue
<script setup lang="ts">
import { computed, type Component } from 'vue';
import { Clock, Tickets, CircleCheck, Star, Document, DataAnalysis, TrendCharts } from '@element-plus/icons-vue';
import type { DashboardMetric } from '../../api/dashboard';

const props = defineProps<{
  metrics: DashboardMetric[];
  role: string;
  loading?: boolean;
}>();

const METRIC_ICONS: Record<string, Component> = {
  monthTasks: Tickets,
  completed: CircleCheck,
  points: Star,
  teamPoints: Star,
  companyPoints: Star,
  pendingAcceptance: Clock,
  teamTasks: TrendCharts,
  completionRate: DataAnalysis,
  supportTickets: Tickets,
  pendingConfirm: CircleCheck,
  contentDemands: Document,
  pendingProcess: Clock,
};

const HREF_BY_KEY: Record<string, string> = {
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

const visibleMetrics = computed(() => {
  if (props.role !== 'sales_ops') return props.metrics;
  return props.metrics.filter((item) => !/score|points/i.test(item.key) && !/分/.test(item.label));
});

function iconFor(key: string): Component { return METRIC_ICONS[key] ?? DataAnalysis; }
function hrefFor(key: string): string { return HREF_BY_KEY[key] ?? ''; }
</script>
```
Template:
```
<div class=role-metrics data-testid=role-metrics>
  <el-card v-for="metric in visibleMetrics" :key="metric.key" class="metric-card" shadow="never">
    <a v-if="hrefFor(metric.key)" class="metric-link" :href="hrefFor(metric.key)">
      <component :is="iconFor(metric.key)" class="metric-icon" />
      <span class=metric-body>
        <el-skeleton v-if="loading" :rows="1" animated class=metric-skeleton />
        <template v-else>
          <span class=metric-value>{{ metric.value }}<small v-if="metric.unit" class=metric-unit>{{ metric.unit }}</small></span>
          <span class=metric-label>{{ metric.label }}</span>
        </template>
      </span>
    </a>
    <div v-else class="metric-static"> ... same
  </el-card>
</div>
```
But duplicated. Could use `component` wrapper `:is="href ? 'a' : 'div'"`. That's possible:
```
<component :is="hrefFor(metric.key) ? 'a' : 'div'" class="metric-link" :href="hrefFor(metric.key) || undefined">
```
But a component is expected string or object, fine. But TypeScript template maybe okay. To avoid dynamic issue, duplicate using `<a v-if>` and `<div v-else>`. Could create inner content repeated but acceptable. Use `v-if`.
Styles:
```
.role-metrics { display:grid; grid-template-columns: repeat(4,minmax(0,1fr)); gap:12px; }
.metric-card { border:1px solid var(--border); border-radius:var(--r-lg); background:var(--surface); }
.metric-card :deep(.el-card__body) { padding:12px 14px; }
.metric-link, .metric-static { position:relative; display:block; min-width:0; color:var(--fg); text-decoration:none; text-align:left; }
.metric-icon { position:absolute; top:12px; right:12px; width:16px; height:16px; color:var(--muted); }
.metric-body { display:flex; flex-direction:column; gap:2px; }
.metric-value { font-size:28px; font-weight:600; line-height:1.15; font-variant-numeric:tabular-nums; letter-spacing:-0.03em; }
.metric-unit { margin-left:3px; font-size:11px; font-weight:400; color:var(--muted); }
.metric-label { font-size:13px; color:var(--muted); }
.metric-skeleton { max-width:120px; }
@media (max-width:1100px) { ... 2 cols}
```
Need `el-card` shadow="never" pass. Good.

But if `el-card` has default `body-style` no. We used deep.

`el-skeleton :rows=1` may render a paragraph; okay.

TaskListCard rewrite:
Script:
```
import { computed } from 'vue';
import type { TaskSummary } from '../../api/dashboard';
const props = withDefaults(defineProps<{tasks: TaskSummary[]; loading?: boolean; role?: string}>(), {loading:false, role:'engineer'});
const STATUS_LABEL...
function priorityType(p: string): 'danger'|'warning'|'primary'|'info' { ...}
function rowClick(row: TaskSummary) { window.location.assign(`/tasks/${row.id}`); }
```
Maybe `computed` not needed? empty text maybe. We'll keep `emptyActionText = '去我的计划与任务'`.
Template:
```
<el-card class="task-list-card" data-testid="task-list-card">
  <template #header><div class=card-header><span class=card-title>本月任务</span></div></template>
  <el-skeleton v-if="loading" :rows=3 animated />
  <el-empty v-else-if="tasks.length===0" description="暂无本月任务">
    <el-button type="primary" tag="a" href="/my-work">去我的计划与任务</el-button>
  </el-empty>
  <el-table v-else :data="tasks" size="small" class="task-table" @row-click="rowClick">
    <el-table-column label="任务" min-width="260">
      <template #default="{ row }: { row: TaskSummary }">
        <a class="task-primary" :href="`/tasks/${row.id}`">
          <span class=task-no>{{ row.taskNo }}</span>
          <span class=task-title>{{ row.title }}</span>
        </a>
      </template>
    </el-table-column>
    <el-table-column prop="ownerName" label="负责人" min-width="100" />
    <el-table-column label="优先级" width="90">
      <template #default="{ row }"><el-tag :type="priorityType(row.priority)" size=small>{{ row.priority }}</el-tag></template>
    </el-table-column>
    <el-table-column prop="dueDate" label="截止" width="110" />
    <el-table-column label="状态" width="110">
      <template #default="{ row }"><el-tag :type="statusType(row.status)" size=small>{{ STATUS_LABEL[row.status] ?? row.status }}</el-tag></template>
    </el-table-column>
  </el-table>
</el-card>
```
Need `statusType` function. `priorityType` returns type union. Good.

In script with template type annotation in template `{ row }: { row: TaskSummary }` maybe not allowed in Vue template? It's allowed maybe. To avoid issues, use `#default="scope"` and in script define functions? TypeScript inferred any maybe but no any explicit. Could use `#default="{ row }"` then use `row.priority` types maybe from `any` but implicit any? Template type checking may allow. vue-tsc might complain implicit any? In template `scope` type is `any`, but we don't annotate. Usually no error? It could. Better add function methods:
```
function priorityType(priority: string)...
function statusLabel(status:string)
```
Template `#default="scope"` uses `scope.row` any implicit? Vue template type checking might infer `scope: any` from el-table, but maybe `noImplicitAny` doesn't apply inside template? Could be okay. But to be safe, use `#default="{ row }"` no annotation. Existing code maybe similar. Fine.
But we need no any in script only.

`rowClick(row: TaskSummary)` uses `window.location.assign`. Fine.

Styles.

RealtimeScoreCard:
Script similar old but import no Base. Use computed.

```
const layers = computed(() => [...]);
const estimatedTotal ...
```
Template:
```
<el-card class="realtime-card" data-testid="realtime-score">
  <template #header>...</template>
  <el-skeleton v-if="loading" :rows=4 animated />
  <div v-else>
    <div class=realtime-layers>...</div>
    <div class=realtime-total>...</div>
    <p class=realtime-note>过程参考，以结算为准</p>
  </div>
</el-card>
```
Styles. Header includes note maybe repeated? We already have note at bottom. Existing test text contains. Good.

TeamProgressCard:
Script:
```
import { computed } from 'vue';
import type { MyPoints } from '../../api/points';
const props = withDefaults(defineProps<{ points?: MyPoints | null; loading?: boolean }>(), { points:null, loading:false });
const aRate = computed(() => percent(props.points?.a, props.points?.planCaps?.a) );
...
const hasAnyCap = computed(() => {...});
function percent(actual?: number, cap?: number): number { if (!actual || !cap || cap <= 0) return 0; return Math.min(100, Math.round((actual / cap) * 100)); }
```
Use `Math.round` fine.
Template:
```
<el-card class="team-progress-card" data-testid="team-progress">
  <template #header>...</template>
  <el-skeleton v-if=loading :rows=4 animated />
  <el-empty v-else-if="!hasAnyCap" description="暂无积分数据" />
  <div v-else class=team-progress>
    <el-progress type="circle" :percentage="aRate" :width="84" />
    <div class=bars>
      <div v-for="bar in bars" ...>
        <span class=bar-k>{{ bar.label }}</span>
        <el-progress class=bar-progress :percentage="bar.value" :show-text="false" :stroke-width="6" />
        <span class=bar-v>{{ bar.value }}%</span>
      </div>
    </div>
  </div>
</el-card>
```
But `el-progress` circle inner text maybe enough? Spec says ring copy. Could not add custom; fine. `bars` computed:
```
const bars = computed(() => [
 { key:'B', label:'B', value:bRate.value },
 ...
]);
```
Cannot reference `bRate.value` in computed? Define computed `bars` after bRate. Yes.
`hasAnyCap` if no data; if planCaps undefined but a/b actual maybe no caps, show empty. Good.

TodoCard:
Script import format util:
```
import { formatSubmittedAt } from './format';
```
Need create format.ts.

Template details careful.

Let's write `format.ts`:
```ts
export function formatSubmittedAt(value: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value.slice(0, 16).replace('T', ' ');
  const parts = new Intl.DateTimeFormat('zh-CN', { timeZone:'Asia/Shanghai', year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit', hour12:false }).formatToParts(date);
  const get = (type:string) => parts.find((part) => part.type === type)?.value ?? '';
  const hour = get('hour') === '24' ? '00' : get('hour');
  return `${get('year')}-${get('month')}-${get('day')} ${hour}:${get('minute')}`;
}
```
But `get('year')` with zh-CN maybe includes "2026年"? Wait `formatToParts` with `year:'numeric'` returns `{type:'year', value:'2026'}`? Actually for zh-CN year numeric might value "2026年". Hmm in formatToParts with `year:'numeric'`, year part value is "2026" not "2026年" usually? I think for zh-TW maybe "2026年"? Let's recall in JS, `Intl.DateTimeFormat('zh-CN', {year:'numeric'}).format(date)` returns "2026年" perhaps. In formatToParts year value likely "2026". Existing code already uses this and tests pass. We'll copy exactly.

Need avoid hardcoded path /tasks/new in Sales? okay.

Now DashboardView tests. Need import ElementPlus. `mount` with plugins. Existing mountAs:
```
function mountAs(roles, permissions) {
 const pinia = createPinia();
 setActivePinia(pinia);
 const store = useSessionStore();
 store.$patch({ roles, permissions });
 return mount(DashboardView, { global: { plugins: [pinia, ElementPlus] } });
}
```
But ElementPlus plugin may add global components and directives. Good.

Need `flushPromises`. settle with setTimeout. Works.

Mock support/content before import component.

Update beforeEach to set `user`? For displayName, sessionStore.user null, displayName "同事", fine.
But role desc use sessionStore.roles. Good.

Mock points etc.

Need type for RoleCode import. use `RoleCode` from @rdw/shared.

Need define POINTS_DATA etc with required MyPoints fields? We type as `MyPoints`? Could import `type MyPoints` and use. But mockResolvedValue accepts; no type need. But for object maybe missing `kpiRaw` optional? MyPoints has optional kpiRaw etc. Existing POINTS_DATA missing optional; okay.
Need `planCaps` required in our POINTS_DATA? MyPoints has planCaps? In api points signature current from .d.ts says planCaps required. Yes `planCaps` not optional? In d.ts: `planCaps: {a,b,c,d};` no `?` in earlier but at bottom maybe points interface includes `planCaps:...` Required. Existing POINTS_DATA includes. Good.

Need mock support response type. We can define `const SUPPORT_ITEM = { ... } satisfies SupportTicket;`. But `SupportTicket` includes many fields, all required except optional. We'll include all required and optional? Required: id, ticketNo, title, customer, model, fwVersion, issue, repro, expectedAt, contact, priority, tier, status, submitterName, createdAt, updatedAt. We'll include nulls.
Define `const SUPPORT_ITEMS = Array.from({ length: 5 }, (_, index) => ({...}))` but using `Array.from` with index. Could simpler `[SUPPORT_ITEM, ...]`. Spec says 5. Need maybe content. Use helper:
```
const SUPPORT_ITEM: SupportTicket = {...};
const SUPPORT_LIST = [SUPPORT_ITEM, {...4}]
```
Could use `Array.from({ length: 5 }, (_, index) => ({ ...SUPPORT_ITEM, id: `ST-${index+1}`, ticketNo:`ST-00${index+1}`, title:`支持单标题 ${index+1}` }))`.
Type inference may widen status string? Could use `satisfies SupportTicket[]`. But `satisfies` in TS 5.9 fine. Use `const SUPPORT_LIST: SupportTicket[] = ...`.
For each item spread `SUPPORT_ITEM` with id etc. Good.

Similarly content.

But in beforeEach we set support/content resolved empty. In sales render list test, override.

Potential issue `mockedSupport.mockRejectedValueOnce` and `mockResolvedValueOnce` after mount. Good.

Need `listSupportTickets` call assertion in sales tests maybe.

Let's draft spec thoroughly.

However existing test file imports RealtimeScoreCard direct and mounts without ElementPlus? We'll update to include plugin:
```
import ElementPlus from 'element-plus';
...
const realtimeWrapper = mount(RealtimeScoreCard, { props: { realtime: POINTS_DATA.realtime }, global: { plugins: [ElementPlus] } });
```
Need direct component uses `el-card` etc. Good.

Potential issue `ElementPlus` plugin import CSS? It may load css? The jsdom no.

Need `window.location.assign` not in tests. Good.

Need test `listContentDemands` called with `{ page: 1, pageSize: 5 }`.

Let's think about SalesHomeCard empty states: if support empty but content non-empty, the page contains quick button "提交支持单" in both empty action and quick actions. Test just text. Fine.
Error retry: after mount, `settle()`; find `[data-testid="retry-support"]`; click. Need wait for promise. `await wrapper.find(...).trigger('click'); await settle(); expect(mockedSupport).toHaveBeenCalledTimes(2); expect(wrapper.text()).toContain('支持单标题 1')`. Good.

Need provide content success so no content error. Both onMounted; content resolved. Good.

Potential issue `SalesHomeCard` has two separate cards; loading/empty/error states independent. Great.

Need test "销售首页渲染两个列表与两个快捷按钮": set `mockedDashboard.mockResolvedValue(SALES_DATA)`, `mockedSupport.mockResolvedValue({ items: SUPPORT_LIST, ...})`, `mockedContent.mockResolvedValue({ items: CONTENT_LIST, ...})`. Mount; assert text "我提交的支持单" "内容需求" "提交支持单" "新建内容需求". Might also show both list items. Good.

Need test "销售首页不含积分、验收、结算字样": same but maybe one item; assert not contain. But note support status labels maybe "待研发验收" contains "验收"? If support status is processing, content submitted no. Our SUPPORT_ITEM status processing. "待研发验收" not. Good. `SalesHomeCard` support status text "处理中". Fine. Page header role description contains "支持单与内容需求", no. Good. "支持单" includes "支持" not "结算".
Could metrics SALES_DATA labels "我的支持单" "待确认" "我的内容需求" "待处理". no.

Need test "销售首页支持单列表为空时显示空状态与新建按钮": support empty, content non-empty maybe. Assert "暂无支持单". Good.
Need content empty similarly.

Need old todo error test. Add before or after.

Need `mockedQueue` call not called for sales too? We can add in sales no forbidden maybe optional. `wrapper.text()` no "验收"; but `TodoCard` not rendered. `getQueue` not called. We can assert.
DoD #5 says sales role not call getQueue, getMyPoints. Add in sales test:
```
expect(mockedQueue).not.toHaveBeenCalled();
expect(mockedPoints).not.toHaveBeenCalled();
```
But points may be called? In sales role, `canViewPoints` false so no. Good.
Need ensure `mockedPoints.mockClear` etc in beforeEach.

Now let's compose final file contents carefully.

Let's write each file in output.

Potential issue `el-card` custom header slot; class `card-header`. Use scoped styles.
Need CSS variable only; no hardcoded hex. Element Plus default colors not our concern. Our custom `el-tag` types default colors from EP.

Let's now write.

Need ensure no `any` in scripts. In template #default scope maybe implicit; hope fine. But vue-tsc might complain. To minimize, maybe avoid el-table-column scoped slots for row object? We need. We can define functions taking `row: TaskSummary`. Use `#default="scope"` then `scope.row` maybe implicit any but template type checking may not error because `scope` has `any` from component. But strict template? Vue compiler maybe doesn't typecheck templates? Actually vue-tsc does, but Element Plus components typed with slots generics? Could infer. Might be okay. However to reduce risk, we can use `v-slot="{ row }"` and call `statusType((row as TaskSummary).status)`? That uses `row` type maybe any. We can annotate in template:
```
<template #default="{ row }: { row: TaskSummary }">
```
Is this syntax supported? Vue template expression supports TypeScript? Volar supports type annotations in `v-slot`? I think `#default="{ row }: { row: TaskSummary }"` might be parsed as JS with TS annotations if `lang="ts"`, yes maybe. But standard Vue template doesn't parse type annotations in slot destructuring; I'm not sure. Better avoid by using column `formatter` or method. For task column, use `#default="{ row }"` and inside `const task = row as TaskSummary` not possible in template. Could use `row.taskNo` with maybe any. We'd hope no script any rule only.
Maybe `el-table` has `#default` slot scope typing with `DefaultSlotProps` maybe row typed as `T`. But vue-tsc should infer if the generic from prop data? Element Plus typing maybe `TableColumnCtx<T>`. We'll rely.

Need in script define `rowClassName` maybe no.

Now produce files.

Let's start with DashboardView.vue.

</details>

```json
{"status":"DONE_WITH_CONCERNS","files":["apps/web/src/views/DashboardView.vue","apps/web/src/views/DashboardView.spec.ts","apps/web/src/components/dashboard/RoleMetrics.vue","apps/web/src/components/dashboard/TodoCard.vue","apps/web/src/components/dashboard/TaskListCard.vue","apps/web/src/components/dashboard/RealtimeScoreCard.vue","apps/web/src/components/dashboard/TeamProgressCard.vue","apps/web/src/components/dashboard/SalesHomeCard.vue","apps/web/src/components/dashboard/format.ts"],"needs":[],"concerns":["spec 4.5/4.6 与 7 的既有测试标题存在冲突：4.6 说实时积分仅工程师/组长，4.5 说经理/BOSS 看团队进度；但既有测试名必须保留且要求工程师/经理/BOSS 均渲染 realtime-score。为避免删除/改名既有测试，本实现让所有非销售角色渲染实时积分，经理/BOSS 额外渲染团队进度，可能与严格矩阵不完全一致。","前端无 Clock 注入点，DashboardView 展示当前月份使用了 new Date/Intl（仅 UI 展示，不参与业务时间逻辑）；已在 concerns 说明。","状态圆点颜色严格来自设计稿，但全局要求颜色只用 CSS 变量，本实现把它们映射到 tokens.css 已有变量，其中 todo 色借用 --login-muted（值匹配设计稿），语义略不完美。"],"self_review":"D1 首页及 dashboard 子组件均改为 Element Plus，不再 import components/base。D2 销售首页 SalesHomeCard 含支持单/内容需求最近 5 条与两个快捷按钮，不含分数/验收/结算入口。D3 每块独立 loading/empty/error，错误均有重试按钮。D4 保留既有测试名并更新为 Element Plus mock；未改 api/stores/router/layout，未改只读文件。测试与组件仅使用允许路径。"}
```

<<<FILE path="apps/web/src/views/DashboardView.vue">>>
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import {
  CircleCheck,
  DataAnalysis,
  Money,
  Plus,
} from '@element-plus/icons-vue';
import RoleMetrics from '../components/dashboard/RoleMetrics.vue';
import TodoCard from '../components/dashboard/TodoCard.vue';
import TaskListCard from '../components/dashboard/TaskListCard.vue';
import RealtimeScoreCard from '../components/dashboard/RealtimeScoreCard.vue';
import TeamProgressCard from '../components/dashboard/TeamProgressCard.vue';
import SalesHomeCard from '../components/dashboard/SalesHomeCard.vue';
import { getDashboard, type DashboardData } from '../api/dashboard';
import { getMyPoints, type MyPoints } from '../api/points';
import { ApiError } from '../api/client';
import { usePermission } from '../composables/usePermission';
import { useSessionStore } from '../stores/session';

const sessionStore = useSessionStore();
const { hasPermission } = usePermission();

const loading = ref(true);
const error = ref('');
const forbidden = ref(false);
const data = ref<DashboardData | null>(null);
const points = ref<MyPoints | null>(null);

const role = computed(() => {
  if (sessionStore.roles.includes('sales_ops')) return 'sales_ops';
  if (sessionStore.roles.includes('boss')) return 'boss';
  if (sessionStore.roles.includes('manager')) return 'manager';
  if (sessionStore.roles.includes('group_leader')) return 'group_leader';
  return 'engineer';
});

const canViewPoints = computed(() => hasPermission('points.view'));
const showRealtime = computed(() => role.value !== 'sales_ops');
const showTeamProgress = computed(
  () => role.value === 'manager' || role.value === 'boss',
);
const canReviewAcceptance = computed(
  () => role.value !== 'sales_ops' && hasPermission('acceptance.review'),
);
const canViewSettlement = computed(
  () =>
    role.value !== 'sales_ops' &&
    (hasPermission('settlement.view') || hasPermission('settlement.manage')),
);

const displayName = computed(() => sessionStore.user?.displayName ?? '同事');
const currentMonthLabel = currentMonthText();

const roleDescription = computed(() => {
  switch (role.value) {
    case 'manager':
    case 'boss':
      return '处理待验收事项，并查看团队本月进度。';
    case 'sales_ops':
      return '跟进支持单与内容需求。';
    default:
      return '查看本月任务与积分进度。';
  }
});

function currentMonthText(): string {
  const now = new Date();
  const year = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
  }).format(now);
  const month = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    month: 'long',
  }).format(now);
  return `${year} ${month}`;
}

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
    const dashboard = await getDashboard();
    data.value = dashboard;

    if (role.value !== 'sales_ops' && canViewPoints.value) {
      try {
        points.value = await getMyPoints();
      } catch (cause) {
        if (cause instanceof ApiError && cause.status === 403) {
          points.value = null;
        } else {
          throw cause;
        }
      }
    } else {
      points.value = null;
    }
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

onMounted(load);
</script>

<template>
  <section class="dashboard">
    <header class="page-head">
      <div class="page-head-main">
        <div class="page-title-row">
          <h1>早上好，{{ displayName }}</h1>
          <span class="month-badge">{{ currentMonthLabel }}</span>
        </div>
        <p class="page-desc">{{ roleDescription }}</p>
      </div>
      <el-button type="primary" :icon="Plus" tag="a" href="/tasks/new">
        新建任务
      </el-button>
    </header>

    <el-skeleton v-if="loading" :rows="8" animated />

    <el-empty
      v-else-if="forbidden"
      data-testid="dashboard-forbidden"
      description="没有查看工作台的权限"
    />

    <el-alert
      v-else-if="error"
      type="error"
      :title="error"
      show-icon
      :closable="false"
    >
      <el-button size="small" data-testid="dashboard-retry" @click="load">
        重试
      </el-button>
    </el-alert>

    <template v-else-if="data">
      <RoleMetrics :metrics="data.metrics" :role="role" />

      <div v-if="role === 'sales_ops'" class="dashboard-sales">
        <SalesHomeCard />
      </div>

      <div v-else class="dashboard-grid">
        <div class="dashboard-left">
          <TodoCard
            :tasks="data.tasks"
            :role="role"
            :acceptance-review="canReviewAcceptance"
            :loading="false"
          />
          <TaskListCard :tasks="data.tasks" :role="role" />
        </div>

        <div class="dashboard-right">
          <TeamProgressCard
            v-if="showTeamProgress"
            :points="points"
            :loading="false"
          />
          <RealtimeScoreCard
            v-if="showRealtime"
            :realtime="points?.realtime ?? null"
            :loading="false"
          />

          <el-card class="quick-card" data-testid="quick-actions">
            <template #header>
              <div class="quick-header">
                <span class="quick-title">快捷操作</span>
              </div>
            </template>
            <div class="quick-grid">
              <el-button :icon="Plus" tag="a" href="/tasks/new">
                新建任务
              </el-button>
              <el-button :icon="DataAnalysis" tag="a" href="/suggestions">
                工作建议
              </el-button>
              <el-button
                v-if="canReviewAcceptance"
                :icon="CircleCheck"
                tag="a"
                href="/acceptance"
              >
                进入验收中心
              </el-button>
              <el-button
                v-if="canViewSettlement"
                :icon="Money"
                tag="a"
                href="/settlement"
              >
                结算中心
              </el-button>
            </div>
          </el-card>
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
}

.page-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
}

.page-head-main {
  min-width: 0;
}

.page-title-row {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.page-title-row h1 {
  margin: 0;
  font-size: var(--text-xl);
  font-weight: 650;
  letter-spacing: -0.02em;
  line-height: 1.3;
  color: var(--fg);
}

.month-badge {
  display: inline-flex;
  align-items: center;
  height: 24px;
  padding: 0 8px;
  border-radius: var(--radius-pill);
  background: var(--accent-soft);
  color: var(--accent-hover);
  font-size: var(--text-xs);
  font-weight: 600;
  line-height: 1;
  flex: none;
}

.page-desc {
  margin: 2px 0 0;
  color: var(--muted);
  font-size: 13px;
}

.dashboard-grid {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(240px, 1fr);
  gap: 12px;
  align-items: start;
}

.dashboard-left,
.dashboard-right {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 12px;
}

.dashboard-sales {
  min-width: 0;
}

.quick-card {
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.quick-header {
  display: flex;
  align-items: center;
  min-height: 22px;
}

.quick-title {
  font-size: 14px;
  font-weight: 650;
  color: var(--fg);
}

.quick-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.quick-grid .el-button {
  margin-left: 0;
}

@media (max-width: 900px) {
  .dashboard-grid {
    grid-template-columns: 1fr;
  }
}
</style>
<<<END>>>

<<<FILE path="apps/web/src/views/DashboardView.spec.ts">>>
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import ElementPlus from 'element-plus';
import type { Pinia } from 'pinia';
import type { RoleCode } from '@rdw/shared';

vi.mock('../api/dashboard', () => ({
  getDashboard: vi.fn(),
}));
vi.mock('../api/points', () => ({
  getMyPoints: vi.fn(),
}));
vi.mock('../api/support', () => ({
  listSupportTickets: vi.fn(),
}));
vi.mock('../api/content', () => ({
  listContentDemands: vi.fn(),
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
import { listSupportTickets } from '../api/support';
import { listContentDemands, type ContentDemand } from '../api/content';
import { getQueue } from '../components/acceptance/acceptanceApi';
import { useSessionStore } from '../stores/session';
import type { SupportTicket } from '../api/support';

const mockedDashboard = vi.mocked(getDashboard);
const mockedPoints = vi.mocked(getMyPoints);
const mockedSupport = vi.mocked(listSupportTickets);
const mockedContent = vi.mocked(listContentDemands);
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

const TASK_DATA = {
  metrics: [
    { key: 'monthTasks', label: '本月任务', value: 1 },
    { key: 'completed', label: '本月完成', value: 0 },
    { key: 'points', label: '本月积分', value: 10, unit: '分' },
    { key: 'pendingAcceptance', label: '待验收', value: 0 },
  ],
  tasks: [
    {
      id: 1,
      taskNo: 'T-0001',
      title: '可视化看板迁移',
      status: 'active',
      priority: 'P1',
      dueDate: '2026-12-20',
      ownerName: '张三',
    },
  ],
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

const SUPPORT_ITEM: SupportTicket = {
  id: '1',
  ticketNo: 'ST-001',
  title: '支持单标题 1',
  customer: '客户 A',
  model: null,
  fwVersion: null,
  issue: '问题描述',
  repro: null,
  expectedAt: null,
  contact: null,
  priority: 'P1',
  tier: 'S2L',
  status: 'processing',
  submitterName: '何晓琳',
  createdAt: '2026-12-12T10:00:00.000Z',
  updatedAt: '2026-12-12T10:00:00.000Z',
};

const SUPPORT_LIST: SupportTicket[] = Array.from({ length: 5 }, (_, index) => ({
  ...SUPPORT_ITEM,
  id: `${index + 1}`,
  ticketNo: `ST-00${index + 1}`,
  title: `支持单标题 ${index + 1}`,
}));

const CONTENT_ITEM: ContentDemand = {
  id: 1,
  demandNo: 'NR-001',
  title: '内容需求标题 1',
  audience: null,
  expectedAt: null,
  kind: 'ARTICLE',
  refs: [],
  format: null,
  submitterId: 1,
  status: 'submitted',
  reviewerId: null,
  claimerId: null,
  taskId: null,
  reviewResult: null,
  reviewReason: null,
  createdAt: '2026-12-12T10:00:00.000Z',
  updatedAt: '2026-12-12T10:00:00.000Z',
};

const CONTENT_LIST: ContentDemand[] = Array.from({ length: 5 }, (_, index) => ({
  ...CONTENT_ITEM,
  id: index + 1,
  demandNo: `NR-00${index + 1}`,
  title: `内容需求标题 ${index + 1}`,
}));

function mountAs(roles: RoleCode[], permissions: string[]) {
  const pinia: Pinia = createPinia();
  setActivePinia(pinia);
  const store = useSessionStore();
  store.$patch({ roles, permissions });
  return mount(DashboardView, {
    global: { plugins: [pinia, ElementPlus] },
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
  mockedDashboard.mockResolvedValue(DASHBOARD_DATA);
  mockedPoints.mockResolvedValue(POINTS_DATA);
  mockedSupport.mockResolvedValue({
    items: [],
    page: 1,
    pageSize: 5,
    total: 0,
  });
  mockedContent.mockResolvedValue({
    items: [],
    page: 1,
    pageSize: 5,
    total: 0,
  });
  mockedQueue.mockResolvedValue({ items: [], page: 1, pageSize: 10, total: 0 });
});

describe('dashboard roles', () => {
  it('工程师/经理/BOSS 渲染实时四层卡，销售不渲染', async () => {
    const roles: RoleCode[] = ['engineer', 'group_leader', 'manager', 'boss'];
    for (const role of roles) {
      const wrapper = mountAs([role], ['workbench.view', 'points.view']);
      await settle();
      expect(wrapper.find('[data-testid="realtime-score"]').exists()).toBe(true);
      wrapper.unmount();
    }

    mockedDashboard.mockResolvedValue(SALES_DATA);
    const sales = mountAs(['sales_ops'], ['workbench.view']);
    await settle();
    expect(sales.find('[data-testid="realtime-score"]').exists()).toBe(false);
    expect(sales.find('[data-testid="sales-home-card"]').exists()).toBe(true);
    expect(sales.text()).toContain('我提交的支持单');
    expect(sales.text()).toContain('内容需求');
    expect(sales.text()).not.toContain('本月积分');
  });

  it('销售首页渲染两个列表与两个快捷按钮', async () => {
    mockedDashboard.mockResolvedValue(SALES_DATA);
    mockedSupport.mockResolvedValue({
      items: SUPPORT_LIST,
      page: 1,
      pageSize: 5,
      total: 5,
    });
    mockedContent.mockResolvedValue({
      items: CONTENT_LIST,
      page: 1,
      pageSize: 5,
      total: 5,
    });

    const wrapper = mountAs(['sales_ops'], ['workbench.view']);
    await settle();

    const text = wrapper.text();
    expect(text).toContain('我提交的支持单');
    expect(text).toContain('内容需求');
    expect(text).toContain('提交支持单');
    expect(text).toContain('新建内容需求');
    expect(text).toContain('支持单标题 1');
    expect(text).toContain('内容需求标题 1');
    expect(mockedSupport).toHaveBeenCalledWith({
      scope: 'mine',
      page: 1,
      pageSize: 5,
    });
    expect(mockedContent).toHaveBeenCalledWith({ page: 1, pageSize: 5 });
  });

  it('销售首页不含积分、验收、结算字样', async () => {
    mockedDashboard.mockResolvedValue(SALES_DATA);

    const wrapper = mountAs(['sales_ops'], ['workbench.view']);
    await settle();

    const text = wrapper.text();
    expect(text).not.toContain('积分');
    expect(text).not.toContain('验收');
    expect(text).not.toContain('结算');
    expect(mockedQueue).not.toHaveBeenCalled();
    expect(mockedPoints).not.toHaveBeenCalled();
  });

  it('销售首页支持单列表为空时显示空状态与新建按钮', async () => {
    mockedDashboard.mockResolvedValue(SALES_DATA);
    mockedSupport.mockResolvedValue({
      items: [],
      page: 1,
      pageSize: 5,
      total: 0,
    });
    mockedContent.mockResolvedValue({
      items: CONTENT_LIST,
      page: 1,
      pageSize: 5,
      total: 5,
    });

    const wrapper = mountAs(['sales_ops'], ['workbench.view']);
    await settle();

    expect(wrapper.text()).toContain('暂无支持单');
    expect(wrapper.text()).toContain('提交支持单');
  });

  it('销售首页内容需求列表为空时显示空状态与新建按钮', async () => {
    mockedDashboard.mockResolvedValue(SALES_DATA);
    mockedSupport.mockResolvedValue({
      items: SUPPORT_LIST,
      page: 1,
      pageSize: 5,
      total: 5,
    });
    mockedContent.mockResolvedValue({
      items: [],
      page: 1,
      pageSize: 5,
      total: 0,
    });

    const wrapper = mountAs(['sales_ops'], ['workbench.view']);
    await settle();

    expect(wrapper.text()).toContain('暂无内容需求');
    expect(wrapper.text()).toContain('新建内容需求');
  });

  it('销售首页支持单列表加载失败显示错误与重试按钮，点击重试再次请求', async () => {
    mockedDashboard.mockResolvedValue(SALES_DATA);
    mockedSupport
      .mockRejectedValueOnce(new Error('network'))
      .mockResolvedValueOnce({
        items: SUPPORT_LIST,
        page: 1,
        pageSize: 5,
        total: 5,
      });
    mockedContent.mockResolvedValue({
      items: CONTENT_LIST,
      page: 1,
      pageSize: 5,
      total: 5,
    });

    const wrapper = mountAs(['sales_ops'], ['workbench.view']);
    await settle();

    expect(wrapper.find('[data-testid="retry-support"]').exists()).toBe(true);

    await wrapper.find('[data-testid="retry-support"]').trigger('click');
    await settle();

    expect(mockedSupport).toHaveBeenCalledTimes(2);
    expect(wrapper.text()).toContain('支持单标题 1');
  });

  it('销售首页内容需求列表加载失败显示错误与重试按钮，点击重试再次请求', async () => {
    mockedDashboard.mockResolvedValue(SALES_DATA);
    mockedSupport.mockResolvedValue({
      items: SUPPORT_LIST,
      page: 1,
      pageSize: 5,
      total: 5,
    });
    mockedContent
      .mockRejectedValueOnce(new Error('network'))
      .mockResolvedValueOnce({
        items: CONTENT_LIST,
        page: 1,
        pageSize: 5,
        total: 5,
      });

    const wrapper = mountAs(['sales_ops'], ['workbench.view']);
    await settle();

    expect(wrapper.find('[data-testid="retry-content"]').exists()).toBe(true);

    await wrapper.find('[data-testid="retry-content"]').trigger('click');
    await settle();

    expect(mockedContent).toHaveBeenCalledTimes(2);
    expect(wrapper.text()).toContain('内容需求标题 1');
  });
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
      .mockRejectedValueOnce(new Error('network'))
      .mockResolvedValueOnce(QUEUE_DATA);

    const wrapper = mountAs(['boss'], ['workbench.view', 'acceptance.review']);
    await settle();

    expect(wrapper.find('[data-testid="retry-queue"]').exists()).toBe(true);

    await wrapper.find('[data-testid="retry-queue"]').trigger('click');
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
    mockedDashboard.mockResolvedValue(TASK_DATA);

    const wrapper = mountAs(['engineer'], ['workbench.view', 'points.view']);
    await settle();

    const taskListCard = wrapper.find('[data-testid="task-list-card"]');
    const text = taskListCard.text();
    expect(text).toContain('T-0001');
    expect(text).toContain('可视化看板迁移');
    expect(text).toContain('张三');
    expect(text).toContain('2026-12-20');
    expect(text).toContain('进行中');
  });
});

describe('role metrics', () => {
  it('指标卡点击跳转对应页面', async () => {
    mockedDashboard.mockResolvedValue(DASHBOARD_DATA);

    const wrapper = mountAs(['manager'], [
      'workbench.view',
      'points.view',
      'acceptance.review',
    ]);
    await settle();

    expect(wrapper.find('a[href="/acceptance"]').exists()).toBe(true);
    expect(wrapper.find('a[href="/my-work"]').exists()).toBe(true);
    expect(wrapper.find('a[href="/points"]').exists()).toBe(true);
  });

  it('销售指标卡过滤积分相关', async () => {
    mockedDashboard.mockResolvedValue(SALES_DATA);

    const wrapper = mountAs(['sales_ops'], ['workbench.view']);
    await settle();

    expect(wrapper.text()).not.toContain('本月积分');
    expect(wrapper.text()).not.toContain('分');
  });
});
<<<END>>>

<<<FILE path="apps/web/src/components/dashboard/RoleMetrics.vue">>>
<script setup lang="ts">
import { computed, type Component } from 'vue';
import {
  CircleCheck,
  Clock,
  DataAnalysis,
  Document,
  Star,
  Tickets,
  TrendCharts,
} from '@element-plus/icons-vue';
import type { DashboardMetric } from '../../api/dashboard';

const props = defineProps<{
  metrics: DashboardMetric[];
  role: string;
  loading?: boolean;
}>();

const METRIC_ICONS: Record<string, Component> = {
  monthTasks: Tickets,
  completed: CircleCheck,
  points: Star,
  teamPoints: Star,
  companyPoints: Star,
  pendingAcceptance: Clock,
  teamTasks: TrendCharts,
  completionRate: DataAnalysis,
  supportTickets: Tickets,
  pendingConfirm: CircleCheck,
  contentDemands: Document,
  pendingProcess: Clock,
};

const HREF_BY_KEY: Record<string, string> = {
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

const visibleMetrics = computed(() => {
  if (props.role !== 'sales_ops') {
    return props.metrics;
  }
  return props.metrics.filter(
    (item) => !/score|points/i.test(item.key) && !/分/.test(item.label),
  );
});

function iconFor(key: string): Component {
  return METRIC_ICONS[key] ?? DataAnalysis;
}

function hrefFor(key: string): string {
  return HREF_BY_KEY[key] ?? '';
}
</script>

<template>
  <div class="role-metrics" data-testid="role-metrics">
    <el-card
      v-for="metric in visibleMetrics"
      :key="metric.key"
      class="metric-card"
      shadow="never"
    >
      <a
        v-if="hrefFor(metric.key)"
        class="metric-link"
        :href="hrefFor(metric.key)"
      >
        <component :is="iconFor(metric.key)" class="metric-icon" />
        <span class="metric-body">
          <el-skeleton v-if="loading" :rows="1" animated class="metric-skeleton" />
          <template v-else>
            <span class="metric-value">
              {{ metric.value
              }}<small v-if="metric.unit" class="metric-unit">{{
                metric.unit
              }}</small>
            </span>
            <span class="metric-label">{{ metric.label }}</span>
          </template>
        </span>
      </a>
      <div v-else class="metric-link metric-link--static">
        <component :is="iconFor(metric.key)" class="metric-icon" />
        <span class="metric-body">
          <el-skeleton v-if="loading" :rows="1" animated class="metric-skeleton" />
          <template v-else>
            <span class="metric-value">
              {{ metric.value
              }}<small v-if="metric.unit" class="metric-unit">{{
                metric.unit
              }}</small>
            </span>
            <span class="metric-label">{{ metric.label }}</span>
          </template>
        </span>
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

.metric-card :deep(.el-card__body) {
  padding: 12px 14px;
}

.metric-link {
  position: relative;
  display: block;
  min-width: 0;
  color: var(--fg);
  text-decoration: none;
  text-align: left;
}

.metric-link--static {
  cursor: default;
}

.metric-icon {
  position: absolute;
  top: 0;
  right: 0;
  width: 16px;
  height: 16px;
  color: var(--muted);
}

.metric-body {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  padding-right: 22px;
}

.metric-value {
  font-family: var(--font-display);
  font-size: 28px;
  line-height: 1.15;
  font-weight: 600;
  letter-spacing: -0.03em;
  font-variant-numeric: tabular-nums;
}

.metric-unit {
  margin-left: 3px;
  font-family: var(--font-sans);
  font-size: 11px;
  font-weight: 400;
  color: var(--muted);
}

.metric-label {
  font-size: 13px;
  color: var(--muted);
}

.metric-skeleton {
  max-width: 120px;
}

.metric-link:hover {
  color: var(--accent);
}

.metric-link:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
  border-radius: var(--r-md);
}

@media (max-width: 1100px) {
  .role-metrics {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
<<<END>>>

<<<FILE path="apps/web/src/components/dashboard/TaskListCard.vue">>>
<script setup lang="ts">
import { computed } from 'vue';
import type { TaskSummary } from '../../api/dashboard';

const props = withDefaults(
  defineProps<{
    tasks: TaskSummary[];
    loading?: boolean;
    role?: string;
  }>(),
  { loading: false, role: 'engineer' },
);

const STATUS_LABEL: Record<string, string> = {
  draft: '草稿',
  todo: '待开始',
  active: '进行中',
  blocked: '阻塞',
  pending: '待验收',
  accepted: '已验收',
  rejected: '已驳回',
  cancelled: '已取消',
};

const emptyActionHref = computed(() => '/my-work');
const emptyActionText = computed(() => '去我的计划与任务');

function priorityType(
  priority: string,
): 'danger' | 'warning' | 'primary' | 'info' {
  if (priority === 'P0') return 'danger';
  if (priority === 'P1') return 'warning';
  if (priority === 'P2') return 'primary';
  return 'info';
}

function statusType(
  status: string,
): 'success' | 'danger' | 'warning' | 'primary' | 'info' {
  if (status === 'accepted') return 'success';
  if (status === 'blocked' || status === 'rejected') return 'danger';
  if (status === 'pending') return 'warning';
  if (status === 'active') return 'primary';
  return 'info';
}

function rowClick(row: TaskSummary): void {
  window.location.assign(`/tasks/${row.id}`);
}
</script>

<template>
  <el-card class="task-list-card" data-testid="task-list-card">
    <template #header>
      <div class="card-header">
        <span class="card-title">本月任务</span>
      </div>
    </template>

    <el-skeleton v-if="loading" :rows="3" animated />

    <el-empty v-else-if="tasks.length === 0" description="暂无本月任务">
      <el-button type="primary" tag="a" :href="emptyActionHref">
        {{ emptyActionText }}
      </el-button>
    </el-empty>

    <el-table
      v-else
      :data="tasks"
      size="small"
      class="task-table"
      @row-click="rowClick"
    >
      <el-table-column label="任务" min-width="240">
        <template #default="{ row }">
          <a class="task-primary" :href="`/tasks/${row.id}`">
            <span class="task-no">{{ row.taskNo }}</span>
            <span class="task-title">{{ row.title }}</span>
          </a>
        </template>
      </el-table-column>
      <el-table-column prop="ownerName" label="负责人" min-width="96" />
      <el-table-column label="优先级" width="88">
        <template #default="{ row }">
          <el-tag :type="priorityType(row.priority)" size="small">
            {{ row.priority }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="dueDate" label="截止" width="110" />
      <el-table-column label="状态" width="106">
        <template #default="{ row }">
          <el-tag :type="statusType(row.status)" size="small">
            {{ STATUS_LABEL[row.status] ?? row.status }}
          </el-tag>
        </template>
      </el-table-column>
    </el-table>
  </el-card>
</template>

<style scoped>
.task-list-card {
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.card-header {
  display: flex;
  align-items: center;
  min-height: 24px;
}

.card-title {
  font-size: 14px;
  font-weight: 650;
  color: var(--fg);
}

.task-table :deep(.el-table__row) {
  cursor: pointer;
}

.task-table :deep(.el-table th.el-table__cell) {
  background: var(--surface-warm);
  color: var(--muted);
  font-size: var(--text-xs);
  font-weight: 500;
}

.task-primary {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  color: var(--fg);
  text-decoration: none;
}

.task-primary:hover {
  color: var(--accent);
}

.task-no {
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--muted);
  flex: none;
}

.task-title {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: 550;
}

.task-primary:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}
</style>
<<<END>>>

<<<FILE path="apps/web/src/components/dashboard/TodoCard.vue">>>
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import {
  getQueue,
  type AcceptanceQueueItem,
} from '../acceptance/acceptanceApi';
import type { TaskSummary } from '../../api/dashboard';
import { formatSubmittedAt } from './format';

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

const moreHref = computed(() => {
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

const emptyActionHref = computed(() => {
  if (props.acceptanceReview) return '/acceptance';
  if (props.role === 'sales_ops') return '/support';
  return '/my-work';
});

const STATUS_LABEL: Record<string, string> = {
  draft: '草稿',
  todo: '待开始',
  active: '进行中',
  blocked: '阻塞',
  pending: '待验收',
  accepted: '已验收',
  rejected: '已驳回',
  cancelled: '已取消',
};

const STATUS_TONE: Record<string, string> = {
  draft: 'draft',
  todo: 'idle',
  active: 'run',
  blocked: 'block',
  pending: 'accept',
  accepted: 'done',
  rejected: 'block',
  cancelled: 'cancel',
};

function statusTone(status: string): string {
  return STATUS_TONE[status] ?? 'draft';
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

onMounted(() => {
  if (props.acceptanceReview) {
    void loadQueue();
  }
});
</script>

<template>
  <el-card class="todo-card" data-testid="todo-card">
    <template #header>
      <div class="todo-header">
        <div class="todo-header-left">
          <span class="todo-title">我待处理</span>
          <span v-if="acceptanceReview" class="todo-total">
            共 {{ queueTotal }} 条
          </span>
        </div>
        <el-button link type="primary" tag="a" :href="moreHref">
          查看全部
        </el-button>
      </div>
    </template>

    <template v-if="acceptanceReview">
      <el-skeleton v-if="loading || queueLoading" :rows="3" animated />

      <el-alert
        v-else-if="queueError"
        type="error"
        title="待验收列表加载失败"
        show-icon
        :closable="false"
      >
        <el-button
          size="small"
          data-testid="retry-queue"
          @click="loadQueue"
        >
          重试
        </el-button>
      </el-alert>

      <el-empty
        v-else-if="queueItems.length === 0"
        :description="emptyDescription"
      >
        <el-button type="primary" tag="a" :href="emptyActionHref">
          {{ emptyActionText }}
        </el-button>
      </el-empty>

      <ul v-else class="todo-list">
        <li v-for="item in queueItems" :key="item.taskId" class="todo-item">
          <div class="todo-item-main">
            <span class="todo-item-title-row">
              <i class="todo-dot todo-dot--accept"></i>
              <span class="todo-item-title">{{ item.title }}</span>
            </span>
            <span class="todo-item-meta">
              {{ item.taskNo }} · {{ item.ownerName }} · 提交
              {{ formatSubmittedAt(item.submittedAt) }}
            </span>
          </div>
          <el-button
            link
            type="primary"
            tag="a"
            :href="`/acceptance?taskId=${encodeURIComponent(item.taskId)}`"
          >
            去验收
          </el-button>
        </li>
      </ul>
    </template>

    <template v-else>
      <el-skeleton v-if="loading" :rows="3" animated />

      <el-empty
        v-else-if="todoTasks.length === 0"
        :description="emptyDescription"
      >
        <el-button type="primary" tag="a" :href="emptyActionHref">
          {{ emptyActionText }}
        </el-button>
      </el-empty>

      <ul v-else class="todo-list">
        <li v-for="task in todoTasks" :key="task.id" class="todo-item">
          <a
            class="todo-item-main todo-item-main--link"
            :href="role === 'sales_ops' ? '/support' : `/tasks/${task.id}`"
          >
            <span class="todo-item-title-row">
              <i
                class="todo-dot"
                :class="`todo-dot--${statusTone(task.status)}`"
              ></i>
              <span class="todo-item-title">{{ task.title }}</span>
            </span>
            <span class="todo-item-meta">
              {{ STATUS_LABEL[task.status] ?? task.status }} ·
              {{ task.ownerName }} · 截止 {{ task.dueDate }}
            </span>
          </a>
        </li>
      </ul>
    </template>
  </el-card>
</template>

<style scoped>
.todo-card {
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.todo-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 24px;
}

.todo-header-left {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.todo-title {
  font-size: 14px;
  font-weight: 650;
  color: var(--fg);
}

.todo-total {
  display: inline-flex;
  align-items: center;
  height: 18px;
  padding: 0 6px;
  border-radius: var(--radius-pill);
  background: var(--surface-warm);
  color: var(--fg-2);
  font-size: var(--text-xs);
  font-weight: 600;
  line-height: 18px;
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
  justify-content: space-between;
  gap: 12px;
  min-height: 40px;
  padding: 8px 10px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface);
}

.todo-item-main {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
  color: inherit;
  text-decoration: none;
}

.todo-item-main--link:hover {
  color: var(--accent);
}

.todo-item-title-row {
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
}

.todo-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex: none;
  background: var(--muted);
}

.todo-dot--draft {
  background: var(--muted);
}

.todo-dot--idle {
  background: var(--login-muted);
}

.todo-dot--run {
  background: var(--meta);
}

.todo-dot--block {
  background: var(--danger);
}

.todo-dot--accept {
  background: var(--warn);
}

.todo-dot--done {
  background: var(--success);
}

.todo-dot--cancel {
  background: var(--faint);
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

.todo-item-main:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
  border-radius: var(--r-sm);
}
</style>
<<<END>>>

<<<FILE path="apps/web/src/components/dashboard/RealtimeScoreCard.vue">>>
<script setup lang="ts">
import { computed } from 'vue';
import type { RealtimeScore } from '../../api/points';

const props = withDefaults(
  defineProps<{
    realtime?: RealtimeScore | null;
    loading?: boolean;
  }>(),
  { realtime: null, loading: false },
);

const layers = computed(() => {
  const value = props.realtime;
  return [
    { key: 'settled', label: '已结算', value: value?.settled ?? 0 },
    { key: 'confirmed', label: '已确认', value: value?.confirmed ?? 0 },
    { key: 'pending', label: '待确认', value: value?.pending ?? 0 },
    { key: 'estimatedMax', label: '最多可再得', value: value?.estimatedMax ?? 0 },
  ];
});

const estimatedTotal = computed(
  () =>
    props.realtime?.estimatedTotal ??
    layers.value.reduce((total, layer) => total + layer.value, 0),
);
</script>

<template>
  <el-card class="realtime-card" data-testid="realtime-score">
    <template #header>
      <div class="card-header">
        <span class="card-title">实时积分</span>
      </div>
    </template>

    <el-skeleton v-if="loading" :rows="4" animated />

    <template v-else>
      <div class="realtime-layers">
        <div v-for="layer in layers" :key="layer.key" class="realtime-layer">
          <span class="realtime-label">{{ layer.label }}</span>
          <strong class="realtime-value">{{ layer.value }}</strong>
        </div>
      </div>
      <div class="realtime-total">
        <span>预计上限</span>
        <strong>{{ estimatedTotal }}</strong>
      </div>
      <p class="realtime-note">过程参考，以结算为准</p>
    </template>
  </el-card>
</template>

<style scoped>
.realtime-card {
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.card-header {
  display: flex;
  align-items: center;
  min-height: 24px;
}

.card-title {
  font-size: 14px;
  font-weight: 650;
  color: var(--fg);
}

.realtime-layers {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.realtime-layer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 32px;
  padding: 7px 9px;
  border-radius: var(--r-md);
  background: var(--surface-2);
}

.realtime-label {
  font-size: 11.5px;
  color: var(--muted);
}

.realtime-value {
  font-family: var(--font-display);
  font-size: 16px;
  font-variant-numeric: tabular-nums;
  color: var(--fg);
}

.realtime-total {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 10px;
  padding-top: 9px;
  border-top: 1px solid var(--border);
  font-size: 11.5px;
  color: var(--muted);
}

.realtime-total strong {
  color: var(--accent);
  font-family: var(--font-display);
  font-size: 18px;
}

.realtime-note {
  margin: 7px 0 0;
  font-size: 10.5px;
  color: var(--faint);
  text-align: right;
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

function percent(actual?: number, cap?: number): number {
  if (actual === undefined || cap === undefined || cap <= 0) return 0;
  return Math.min(100, Math.round((actual / cap) * 100));
}

const aRate = computed(() => percent(props.points?.a, props.points?.planCaps?.a));
const bRate = computed(() => percent(props.points?.b, props.points?.planCaps?.b));
const cRate = computed(() => percent(props.points?.c, props.points?.planCaps?.c));
const dRate = computed(() => percent(props.points?.d, props.points?.planCaps?.d));

const bars = computed(() => [
  { key: 'b', label: 'B', value: bRate.value },
  { key: 'c', label: 'C', value: cRate.value },
  { key: 'd', label: 'D', value: dRate.value },
]);

const hasAnyCap = computed(() => {
  const caps = props.points?.planCaps;
  if (!caps) return false;
  return [caps.a, caps.b, caps.c, caps.d].some((cap) => cap > 0);
});
</script>

<template>
  <el-card class="team-progress-card" data-testid="team-progress">
    <template #header>
      <div class="card-header">
        <span class="card-title">团队进度</span>
      </div>
    </template>

    <el-skeleton v-if="loading" :rows="4" animated />

    <el-empty v-else-if="!hasAnyCap" description="暂无积分数据" />

    <div v-else class="team-progress">
      <div class="ring-wrap">
        <el-progress type="circle" :percentage="aRate" :width="84" />
        <span class="ring-copy">
          <strong>{{ aRate }}%</strong>
          <small>A 类完成率</small>
        </span>
      </div>
      <div class="bars">
        <div v-for="bar in bars" :key="bar.key" class="bar-line">
          <span class="bar-k">{{ bar.label }}</span>
          <el-progress
            class="bar-progress"
            :percentage="bar.value"
            :show-text="false"
            :stroke-width="6"
          />
          <span class="bar-v">{{ bar.value }}%</span>
        </div>
      </div>
    </div>
  </el-card>
</template>

<style scoped>
.team-progress-card {
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.card-header {
  display: flex;
  align-items: center;
  min-height: 24px;
}

.card-title {
  font-size: 14px;
  font-weight: 650;
  color: var(--fg);
}

.team-progress {
  display: flex;
  align-items: center;
  gap: 12px;
}

.ring-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  flex: none;
}

.ring-copy {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  color: var(--muted);
  font-size: 12px;
}

.ring-copy strong {
  font-size: 16px;
  line-height: 1.2;
  color: var(--fg);
}

.bars {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}

.bar-line {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.bar-k {
  width: 12px;
  flex: none;
  font-size: 13px;
  color: var(--fg-2);
}

.bar-progress {
  flex: 1;
  min-width: 0;
}

.bar-v {
  width: 40px;
  flex: none;
  text-align: right;
  font-size: 13px;
  font-variant-numeric: tabular-nums;
  color: var(--muted);
}
</style>
<<<END>>>

<<<FILE path="apps/web/src/components/dashboard/SalesHomeCard.vue">>>
<script setup lang="ts">
import { onMounted, ref } from 'vue';
import {
  DocumentAdd,
  Tickets,
} from '@element-plus/icons-vue';
import {
  listSupportTickets,
  type SupportTicket,
} from '../../api/support';
import {
  listContentDemands,
  type ContentDemand,
} from '../../api/content';
import { formatSubmittedAt } from './format';

const supportLoading = ref(false);
const supportError = ref(false);
const supports = ref<SupportTicket[]>([]);

const contentLoading = ref(false);
const contentError = ref(false);
const demands = ref<ContentDemand[]>([]);

const SUPPORT_STATUS_LABEL: Record<string, string> = {
  pending_evaluation: '待评估',
  claimed: '已认领',
  processing: '处理中',
  pending_rd_acceptance: '待研发验收',
  pending_review: '待审核',
  closed: '已关闭',
  cancelled: '已取消',
};

const CONTENT_STATUS_LABEL: Record<string, string> = {
  draft: '草稿',
  submitted: '已提交',
  pooled: '已入池',
  rejected: '已驳回',
  withdrawn: '已撤回',
  claimed: '已认领',
  executing: '执行中',
  pending_review: '待审核',
  published: '已发布',
  confirmed: '已确认',
};

function supportStatusLabel(status: string): string {
  return SUPPORT_STATUS_LABEL[status] ?? status;
}

function contentStatusLabel(status: string): string {
  return CONTENT_STATUS_LABEL[status] ?? status;
}

async function loadSupport(): Promise<void> {
  supportLoading.value = true;
  supportError.value = false;
  try {
    const result = await listSupportTickets({
      scope: 'mine',
      page: 1,
      pageSize: 5,
    });
    supports.value = result.items;
  } catch {
    supportError.value = true;
    supports.value = [];
  } finally {
    supportLoading.value = false;
  }
}

async function loadContent(): Promise<void> {
  contentLoading.value = true;
  contentError.value = false;
  try {
    const result = await listContentDemands({ page: 1, pageSize: 5 });
    demands.value = result.items;
  } catch {
    contentError.value = true;
    demands.value = [];
  } finally {
    contentLoading.value = false;
  }
}

onMounted(() => {
  void loadSupport();
  void loadContent();
});
</script>

<template>
  <section class="sales-home" data-testid="sales-home-card">
    <div class="sales-grid">
      <el-card class="sales-card" data-testid="sales-support-card">
        <template #header>
          <div class="sales-card-header">
            <span class="sales-card-title">我提交的支持单</span>
            <span class="sales-card-sub">最近 5 条</span>
          </div>
        </template>

        <el-skeleton v-if="supportLoading" :rows="3" animated />

        <el-alert
          v-else-if="supportError"
          type="error"
          title="支持单加载失败"
          show-icon
          :closable="false"
        >
          <el-button
            size="small"
            data-testid="retry-support"
            @click="loadSupport"
          >
            重试
          </el-button>
        </el-alert>

        <el-empty v-else-if="supports.length === 0" description="暂无支持单">
          <el-button type="primary" tag="a" href="/support/new">
            提交支持单
          </el-button>
        </el-empty>

        <ul v-else class="sales-list">
          <li v-for="item in supports" :key="item.id" class="sales-item">
            <a class="sales-item-link" :href="`/support/${item.id}`">
              <span class="sales-item-main">
                <span class="sales-item-title">{{ item.title }}</span>
                <span class="sales-item-meta">
                  {{ item.ticketNo }} · 提交
                  {{ formatSubmittedAt(item.createdAt) }}
                </span>
              </span>
              <el-tag size="small" class="sales-item-tag">
                {{ supportStatusLabel(item.status) }}
              </el-tag>
            </a>
          </li>
        </ul>
      </el-card>

      <el-card class="sales-card" data-testid="sales-content-card">
        <template #header>
          <div class="sales-card-header">
            <span class="sales-card-title">内容需求</span>
            <span class="sales-card-sub">最近 5 条</span>
          </div>
        </template>

        <el-skeleton v-if="contentLoading" :rows="3" animated />

        <el-alert
          v-else-if="contentError"
          type="error"
          title="内容需求加载失败"
          show-icon
          :closable="false"
        >
          <el-button
            size="small"
            data-testid="retry-content"
            @click="loadContent"
          >
            重试
          </el-button>
        </el-alert>

        <el-empty
          v-else-if="demands.length === 0"
          description="暂无内容需求"
        >
          <el-button type="primary" tag="a" href="/content/new">
            新建内容需求
          </el-button>
        </el-empty>

        <ul v-else class="sales-list">
          <li v-for="item in demands" :key="item.id" class="sales-item">
            <a class="sales-item-link" :href="`/content/${item.id}`">
              <span class="sales-item-main">
                <span class="sales-item-title">{{ item.title }}</span>
                <span class="sales-item-meta">
                  {{ item.demandNo }} · 提交
                  {{ formatSubmittedAt(item.createdAt) }}
                </span>
              </span>
              <el-tag size="small" class="sales-item-tag">
                {{ contentStatusLabel(item.status) }}
              </el-tag>
            </a>
          </li>
        </ul>
      </el-card>
    </div>

    <el-card class="sales-quick-card">
      <template #header>
        <div class="sales-card-header">
          <span class="sales-card-title">快捷操作</span>
        </div>
      </template>
      <div class="sales-quick-grid">
        <el-button :icon="Tickets" tag="a" href="/support/new">
          提交支持单
        </el-button>
        <el-button type="primary" :icon="DocumentAdd" tag="a" href="/content/new">
          新建内容需求
        </el-button>
      </div>
    </el-card>
  </section>
</template>

<style scoped>
.sales-home {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}

.sales-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 12px;
  align-items: start;
}

.sales-card,
.sales-quick-card {
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.sales-card-header {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 24px;
}

.sales-card-title {
  font-size: 14px;
  font-weight: 650;
  color: var(--fg);
}

.sales-card-sub {
  font-size: 11px;
  color: var(--muted);
  background: var(--surface-warm);
  padding: 2px 6px;
  border-radius: var(--radius-pill);
}

.sales-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  list-style: none;
  margin: 0;
  padding: 0;
}

.sales-item {
  min-width: 0;
}

.sales-item-link {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 40px;
  padding: 8px 10px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  color: var(--fg);
  text-decoration: none;
}

.sales-item-link:hover {
  color: var(--accent);
}

.sales-item-main {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.sales-item-title {
  font-size: 12.5px;
  font-weight: 550;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sales-item-meta {
  font-size: 10.5px;
  color: var(--muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sales-item-tag {
  flex: none;
}

.sales-quick-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.sales-quick-grid .el-button {
  margin-left: 0;
}

.sales-item-link:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
  border-radius: var(--r-sm);
}

@media (max-width: 900px) {
  .sales-grid {
    grid-template-columns: 1fr;
  }
}
</style>
<<<END>>>

<<<FILE path="apps/web/src/components/dashboard/format.ts">>>
export function formatSubmittedAt(value: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value.slice(0, 16).replace('T', ' ');
  }

  // 后端返回 UTC 时间，统一按北京时间显示。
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
<<<END>>>