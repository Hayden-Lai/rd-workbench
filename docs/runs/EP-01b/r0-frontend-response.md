# EP-01b 第 0 轮 frontend 原始回复（2026-12-15 20:15:58 北京时间）

<details><summary>思考过程</summary>

We need modify only allowed files. Need produce full files. Need understand task. We have DashboardView existing, need integrate SalesHomeCard for sales_ops. We can only modify DashboardView.vue, DashboardView.spec.ts, create SalesHomeCard.vue, SalesHomeCard.spec.ts. Need implement sales home: support tickets recent 5 and content demands recent 5, two quick buttons. Using APIs: listSupportTickets({scope:'mine', page:1, pageSize:5}), listContentDemands({page:1,pageSize:5}). No points/acceptance/settlement for sales. Need independent loading/empty/error/retry. The existing DashboardView loads dashboard and points; for sales it currently doesn't show sales home lists. We need inject SalesHomeCard component in sales branch. Should modify DashboardView to render SalesHomeCard instead of TodoCard/TaskListCard/QuickActions? Spec for sales: metrics row + left support tickets + right content demands + quick actions. Existing sales branch has dashboard-grid--single with left TodoCard/TaskListCard and no right. But EP-01b: "新建 SalesHomeCard.vue（及其 spec），在 DashboardView.vue 的销售分支里使用；其余角色的首页代码（EP-01a 已完成并合入）不要改动。" So for sales, we should use SalesHomeCard; perhaps replace Todo/TaskList cards for sales with SalesHomeCard. We need be careful with existing tests in DashboardView.spec: they expect sales has todo-card and task-list-card, no quick-actions. But requirement new spec expects sales home with lists and buttons; we can update DashboardView.spec while preserving existing test case names? Hard rule: existing test case names不得删除 maybe "已有测试用例名不得删除". We can update tests but not delete names? It says "已有测试用例名不得删除" in task: "已有测试用例名不得删除，不用 any..." So we should keep existing test case names and adjust expectations? Existing test says "工程师/经理/BOSS 渲染实时四层卡，销售不渲染" and currently expects sales has todo card and task list card. With new SalesHomeCard, likely those assertions should change: sales no todo/task-list? But test name preserved, content can be updated. Need not delete. We can modify existing test cases. But also need SalesHomeCard.spec separate with component tests maybe. Need ensure tests pass in project.

Let's inspect existing DashboardView and styles. We'll write new DashboardView that imports SalesHomeCard and uses in sales branch. Need preserve other roles untouched. For sales branch: after RoleMetrics, we should render SalesHomeCard. Could place inside dashboard-grid single, maybe only SalesHomeCard. But spec says sales homepage: metrics + left support + right content + quick buttons. SalesHomeCard can itself contain two lists side by side and quick actions. Then DashboardView sales branch: <SalesHomeCard /> maybe full width; no dashboard-left/right? The existing dashboard grid has left / right. For sales, set grid single and left contains SalesHomeCard? But SalesHomeCard itself has internal grid. Could just in sales branch render <SalesHomeCard /> outside dashboard grid? We need keep layout with RoleMetrics above. Let's design:

DashboardView template after RoleMetrics:
```
<div v-if="role === 'sales_ops'" class="sales-home-slot">
  <SalesHomeCard />
</div>
<div v-else class="dashboard-grid ...">...
```
This avoids existing cards for sales. But existing tests may expect dashboard-left etc for sales. We'll update.

Alternatively keep dashboard-grid single and inside left use SalesHomeCard component. But SalesHomeCard internal has full width. Simpler to have condition.

Need ensure SalesHomeCard itself fetches support and content onMounted. Need independent loading/empty/error for each list, quick buttons navigate /support/new and /content/new. Use formatSubmittedAt same as TodoCard for createdAt. Need status labels for support and content. No hardcoded colors, use CSS variables. Use Element Plus: el-card, el-skeleton, el-empty, el-alert, el-button. Use `useRouter`.

We need import `SupportTicket`, `ContentDemand` types. `listSupportTickets`, `listContentDemands`. Use `onMounted`, `ref`. Could have two load functions with booleans and arrays. On error set error message. Each list independent. For empty: "暂无支持单" + 提交支持单 button, "暂无内容需求" + 新建内容需求 button. For error: el-alert with error + retry button. Need loading: el-skeleton (3 rows). For data: list rows with ticketNo/demandNo + title + status + createdAt, row click route.

Routing: support detail `/support/${ticket.id}`? Spec says `/support/{id}`. content `/content/{id}`. Quick buttons `/support/new` and `/content/new`. Need `router.push`.

Data status maps:
Support statuses: pending_evaluation (待评估? Need Chinese), claimed (已认领), processing (处理中), pending_rd_acceptance (待研发验收), pending_review (待复核), closed (已关闭), cancelled (已取消).
Content statuses: draft 草稿, submitted 已提交, pooled 已入池? rejected 已驳回, withdrawn 已撤回, claimed 已认领, executing 执行中, pending_review 待复核, published 已发布, confirmed 已确认. Need reasonable. Ensure no tests necessarily assert exact statuses except maybe list row text contains certain.

Status tag type maybe mapping to Element tag types? We can use plain text or el-tag. Use `el-tag` type. But statuses not critical. To avoid hardcoded colors, can use plain `<span class="row-status">{{ statusLabel }}</span>` with CSS variables; no color. But could use el-tag with type info. That uses Element colors not our variables; spec says colors only CSS variables; el-tag default uses built-in color values? The rule "颜色只用 CSS 变量" might be code review. Better use plain span styled with CSS variables? But status distinction using CSS not needed. We can avoid el-tag, use span class row-status with border/background using var. No hardcoded colors. Could use `el-tag` but Element Plus built-in color would be hardcoded? `el-tag` type success will use Element variables. The existing components already use el-tag. Is that okay? They said "颜色只用 CSS 变量，不写硬编码色值". Element Plus color variables are likely fine; not writing literal hex. But to be safe, use plain span with CSS class and CSS variables.

We can have row layout: each row a `<button>`? Better accessible clickable row. Need keyboard focus. Use `<li>` with `tabindex="0"` and `@click`/`@keydown.enter` maybe. Existing TodoCard uses li click without button; TaskList uses el-table row click. We can use `<button type="button" class="home-list-row">` wrapping content; good for focus. But inside button can't include nested button? We won't. So each row is `<button>` with text. User can click. It may include status span. Use `title`? Fine.

Need make row content truncate. Use three sections: number + title, meta. Could structure:
```
<button class="home-list-row" @click="goSupport(item)">
  <span class="home-row-title">
    <span class="home-row-no">{{ item.ticketNo }}</span>
    <span class="home-row-text">{{ item.title }}</span>
  </span>
  <span class="home-row-meta">
    <span class="home-row-status">{{ supportStatusLabel(item.status) }}</span>
    <span class="home-row-time">{{ formatCreatedAt(item.createdAt) }}</span>
  </span>
</button>
```
Need title truncated with flex min-width zero. CSS.

Need "最近 5 条" maybe list will call pageSize 5, so max 5. Good.

SalesHomeCard layout: two panels side by side plus a quick action block. Spec says left support + right content + quick action. Could have root `div` with grid columns 1fr 1fr and quick operations maybe below? The spec says "左列「我提交的支持单」最近 5 条 + 右列「内容需求」最近 5 条 + 快捷操作（提交支持单、新建内容需求）". Could put quick buttons as full row maybe top? Design likely two cards and a quick actions card below or side? Existing QuickActionsCard for other roles displays in right column. For sales, spec says "销售首页-支持单列表" and "内容需求列表" and two quick buttons. We can implement a `SalesHomeCard` containing two `el-card`s in grid and a `el-card` quick actions below spanning both? Or quick actions inside each card? The spec "快捷操作（提交支持单、新建内容需求）" maybe as a separate card on right side? Let's design three cards: support list (title "我提交的支持单" + 查看全部? maybe not required), content list (title "内容需求"), quick actions (title "快捷操作" with two buttons). Use layout: first row grid two columns for lists, then quick actions below maybe half width? Simpler: root `div` class `sales-home-card` with a grid two columns for two list cards, then a `div class="sales-home-quick"` containing two buttons. But element plus buttons can be big. The task requires "两个快捷按钮" maybe inside SalesHomeCard. We'll provide `el-card` with header "快捷操作" and two `el-button`. This counts.

Need ensure sales page text contains "我提交的支持单" "内容需求" "提交支持单" "新建内容需求". Component titles. Good.

Need no "积分/验收/结算" in sales text. Our component won't include. DashboardView for sales role also currently RoleMetrics filters, header description "跟进支持单与内容需求。", no points. But existing DashboardView `roleDescription` for sales already. So OK. Need ensure Template for sales does not include TodoCard/TaskListCard/QuickActions, only SalesHomeCard. Also new task main button hidden for sales by canCreateTask, fine. No points fetched? Existing `load()` fetches getMyPoints if canViewPoints true. For sales with no points.view, canViewPoints false, so not fetch. However `getMyPoints` may be called if sales permissions includes points.view? Sales should not. Existing tests mount sales with only ['workbench.view']. Good. But if sales gets points permission, canViewPoints true and would fetch. The requirement says sales must not call getMyPoints. We should enforce: compute `canViewPoints = computed(() => role.value !== 'sales_ops' && hasPermission('points.view'))`; currently existing code canViewPoints just hasPermission. We can adjust to guarantee. But task says "其余角色的首页代码不要改动"? This is part of sales branch maybe okay. Existing D1 says sales no score. We can update to avoid getMyPoints for sales even if permission incorrectly granted? But permission system should not give, but test maybe mounts with only workbench. Existing test "销售看不到..." mounts no points. But we can add robust. However changing canViewPoints might alter existing behavior for sales if permission includes 'points.view'? Better align spec "销售角色不调用 getMyPoints" with code. We can modify computed to `role.value !== 'sales_ops' && hasPermission('points.view')`. Existing tests likely still pass. But do we need? Not necessary if sales won't have permission. But DoD D1 and test ensures no points. Could leave as is. But the existing `canViewPoints` used in `load`; if sales permissions include workbench.view only, no getMyPoints. But SalesHomeCard may not fetch points. Fine.

Need update DashboardView.spec with tests for SalesHomeCard. But also need separate SalesHomeCard.spec maybe required in allowed files. Task card lists file `apps/web/src/components/dashboard/SalesHomeCard.spec.ts` as writable. We should create test file. It might be included in test run by vitest (all spec). Must pass. We need write tests for SalesHomeCard component directly perhaps. And update DashboardView.spec to mount SalesHomeCard via DashboardView with mocks for support/content. Need mock a lot? DashboardView already mocks dashboard, points, acceptance. It doesn't mock `../api/support` or `../api/content`. But SalesHomeCard will import those APIs. In DashboardView.spec, when mounting sales, SalesHomeCard invoked. Need mock those to avoid actual HTTP. Since actual api modules use `get` from client.ts, if not mocked, will run network; in jsdom maybe fail. Thus update DashboardView.spec to `vi.mock('../api/support', () => ({ listSupportTickets: vi.fn() }))` and `../api/content`. Similar to existing. Then import `listSupportTickets` and `listContentDemands`. Need update all test cases accordingly.

Need SalesHomeCard.spec standalone: mock APIs, mount component with Router mock, ElementPlus. Test loading/empty/error/retry/list and quick buttons routing. Need not duplicate DashboardView tests but some overlap fine. Must ensure no skip.

Need ensure existing test names preserved. We can update DashboardView.spec. Let's list existing test names:
- dashboard roles > 工程师/经理/BOSS 渲染实时四层卡，销售不渲染
- dashboard roles > 销售看不到新建任务主按钮，经理可见
- dashboard roles > 同时有 manager 与 group_leader 时按 manager 展示
- greeting & month > 按 Asia/Shanghai 显示 %s 的问候为 %s
- realtime card > 显示四层、预计上限与过程参考文案
- todo card > 有验收权限的角色渲染我待处理卡片并调用待验收队列
- todo card > BOSS 通配符权限可触发验收队列
- todo card > 工程师不调用验收队列
- todo card > 待处理为空时显示原因说明和下一步
- todo card > 验收队列加载失败显示错误与重试按钮，点击重试再次请求
- task list card > 本月任务为空时显示空状态与去我的计划与任务按钮
- task list card > 本月任务列表显示任务编号、标题、负责人、截止日期、状态
- task list card > 点击任务行跳转任务详情
- team progress card > 显示 A 实际值/上限与 B/C/D 百分比
- role metrics > 指标卡点击跳转对应页面
- role metrics > 销售指标卡过滤积分相关

We should keep all names, update sales assertions in first test only. Could add new describe "sales home card" with test names from spec. That's fine.

Need examine how DashboardView currently is mounted; `mount(DashboardView)` with ElementPlus plugin and pinia. It will mount SalesHomeCard inside sales branch. But SalesHomeCard imports `useRouter`. The DashboardView spec mocks `vue-router` useRouter. That mock returns `{ push: pushMock }`. SalesHomeCard also calls useRouter; same mock returns same pushMock. Good.

Need mock `../api/support` and `../api/content` at top. But note api/support also exports many functions; if mock module only exports `listSupportTickets`, importing only listSupportTickets in SalesHomeCard is fine. In DashboardView.spec, we import `listSupportTickets` from mock. But if DashboardView probably not import support directly, only SalesHomeCard. So vi.mock with factory. We'll define `vi.mock('../api/support', () => ({ listSupportTickets: vi.fn() }))`. Same for content. Need ensure `listSupportTickets` types. Use `vi.mocked`.

Need define SUPPORT_DATA, CONTENT_DATA. Let's create at top:
```
const SUPPORT_ITEMS = [...]
const CONTENT_ITEMS = [...]
```
Need valid types perhaps not strictly type checked in tests? TypeScript does typecheck. Test file is TS. We need typed as SupportTicket[] or just objects. We can import types from API modules. But we mock modules; can still import types? In Vitest, `vi.mock` hoisted before imports. Import type is erased; importing types from actual module fine. We can `import type { SupportTicket, ContentDemand } from '../api/support'`? Type-only import unaffected by mock. But existing code imports actual `getDashboard` etc after mock. We can add `import type { SupportTicket } from '../api/support'; import type { ContentDemand } from '../api/content';`. However actual module import type might cause module loading? `import type` is compile-time only, safe.

Let's design data:
```
const SUPPORT_DATA: SupportTicket[] = [
  { id: '1', ticketNo: 'SUP-1', title: '无法登录', customer:'客户A', model:null, fwVersion:null, issue:'...', ... status:'pending_evaluation', priority:'P1', tier:'S2', submitterName:'', createdAt:'2026-12-12T03:00:00.000Z', updatedAt:'...' }
];
```
Need all fields per interface; many. We can use as const? To avoid many fields in test file, use `const SUPPORT_DATA = [...] as SupportTicket[];` This is a type assertion but not `any`; allowed. But the instruction says avoid big type assertion? It's fine for test data? Could implement minimal object with required fields; type assertion to SupportTicket[] is okay. But hard rule "不用 any、@ts-ignore、大范围断言". `as SupportTicket[]` is an assertion, but not large? We can define full object maybe cumbersome. Better use factory function:
```
function makeSupport(overrides: Partial<SupportTicket> = {}): SupportTicket {
  return {
    id:'1',
    ticketNo:'SUP-1',
    title:'支持单标题',
    ...
    ...overrides,
  };
}
```
Need all fields. Could use `satisfies`? no. We'll define full helper.

For content similar.

For SalesHomeCard.spec, could define smaller.

Need ensure SalesHomeCard itself typechecks. Let's write component.

Let's think about sales branch in DashboardView. Existing DashboardView currently:
```
<div class="dashboard-grid" :class="{ 'dashboard-grid--single': role === 'sales_ops' }">
  <div class="dashboard-left">
    <TodoCard ... />
    <TaskListCard ... />
  </div>
  <div class="dashboard-right">
    ...
  </div>
</div>
```
Need avoid duplicated with SalesHomeCard. We can restructure:
```
<template v-else-if="data">
  <RoleMetrics ... />
  <SalesHomeCard v-if="role === 'sales_ops'" />
  <div v-else class="dashboard-grid">
    ...
  </div>
</template>
```
This removes `dashboard-grid--single` usage. But CSS can remain. This changes sales branch no Todo/TaskList/QuickActions. Existing test first "sales" updated.

Need ensure sales header "新建任务" hidden. Good.

Need import SalesHomeCard from '../components/dashboard/SalesHomeCard.vue'.

Need maybe remove unused import TodoCard etc? They are still used in non-sales branch. QuickActionsCard used non-sales. SalesHomeCard added. `dashboard-grid--single` CSS no longer used maybe can leave; no issue. We can remove class binding. Could leave CSS.

Need adjust `showRealtime` currently `isIndividual` etc. For sales, showTeamProgress false, showRealtime false because `isIndividual` only engineer/group_leader. fine. `canReviewAcceptance` false for sales. `hasSettlement` false. Good.

Need ensure for sales `canViewPoints` not fetch. Could adjust:
```
const canViewPoints = computed(() => role.value !== 'sales_ops' && hasPermission('points.view'));
```
This is better. Since role computed declared after? Actually order in script: role computed before canViewPoints. Current file has canCreateTask before role? Let's inspect: `const canCreateTask = computed(...)`; then role computed; then canViewPoints. We can modify canViewPoints. Need ensure no circular issue: role defined before. Good.

Need think about `getDashboard` for sales: `getDashboard()` returns sales metrics and tasks. SalesHomeCard fetches support/content itself. Fine.

Need tests with multiple mounts. `mountAs` currently creates new pinia and mounts. But ElementPlus plugin is global. With SalesHomeCard inside, onMounted fetch. Need `settle` function flush all timers; existing.

Need mock support/content default in `beforeEach`. Existing beforeEach resets mocks:
```
mockedDashboard.mockResolvedValue(DASHBOARD_DATA);
mockedPoints.mockResolvedValue(POINTS_DATA);
mockedQueue.mockResolvedValue({...});
```
We add:
```
mockedSupport.mockResolvedValue({ items: [], page:1, pageSize:5, total:0 });
mockedContent.mockResolvedValue({ items: [], page:1, pageSize:5, total:0 });
```
But for non-sales tests, SalesHomeCard not mounted, support/content not called. Good. But `vi.clearAllMocks()` will clear, then set defaults.

Need maybe `mockedSupport.mockResolvedValue` returns a promise per call; okay.

Need in first test for sales, set `mockedDashboard.mockResolvedValue(SALES_DATA)` and perhaps support/content empty; then assertions. Existing first test currently mounts engineer/group_leader then manager/boss then sales. We can keep but change final sales block:
```
mockedDashboard.mockResolvedValue(SALES_DATA);
const sales = mountAs(['sales_ops'], ['workbench.view']);
await settle();
expect(sales.find('[data-testid="realtime-score"]').exists()).toBe(false);
expect(sales.find('[data-testid="team-progress"]').exists()).toBe(false);
expect(sales.text()).toContain('我的支持单');
expect(sales.text()).not.toContain('本月积分');
expect(sales.find('[data-testid="sales-home-card"]').exists()).toBe(true);
expect(sales.find('[data-testid="todo-card"]').exists()).toBe(false);
expect(sales.find('[data-testid="task-list-card"]').exists()).toBe(false);
expect(sales.find('.quick-actions').exists()).toBe(false);
```
But sales.text() contains "我的支持单" from metrics label. SalesHomeCard title "我提交的支持单"; maybe text "我提交的支持单". Good. "我的支持单" still present. We'll update.

Need add new describe "sales home card":
- "销售首页渲染两个列表与两个快捷按钮" with support/content data 5 items. Mount sales, settle. Expect texts: '我提交的支持单', '内容需求', '提交支持单', '新建内容需求', support row data.
- "销售首页不含积分、验收、结算字样" mount sales settle, expect not contain those exact 3 words. But DashboardView header and metrics may contain "待确认" not "验收". SalesHomeCard no. Existing RoleMetrics labels for SALES_DATA include "我的支持单","待确认","我的内容需求","待处理". no. Good. But the word "结算" not. OK.
- "销售首页支持单列表为空时显示空状态与新建按钮" mock support empty, content maybe empty. Expect "暂无支持单" and "提交支持单". Note "提交支持单" button appears in quick actions too, so still. Good.
- "销售首页内容需求列表为空时显示空状态与新建按钮" expect "暂无内容需求","新建内容需求".
- "销售首页支持单列表加载失败显示错误与重试按钮，点击重试再次请求" mock support reject once then resolve with data; mount; settle; expect "支持单列表加载失败" maybe; click retry; expect called twice and data displayed.
- "销售首页内容需求列表加载失败显示错误与重试按钮，点击重试再次请求" similar.

Need ensure error messages include "重试" button. Each list independent. In SalesHomeCard, each error section has el-alert and a button "重试". Could make text exactly "支持单列表加载失败" and "内容需求列表加载失败".

Potential issue: DashboardView `roleDescription` sales "跟进支持单与内容需求。" contains "内容需求" but not "内容"? already. fine.

Potential issue: `el-skeleton` inside SalesHomeCard with `aria-busy`? okay.

Need SalesHomeCard.spec standalone. We need ensure testfile passes lint. Could write smaller tests. But maybe enough to test component directly:
- shows loading skeleton? Hard to get async.
- renders lists and quick buttons
- empty states
- error retry
- row click router.push.

But because we already test via DashboardView, SalesHomeCard.spec may be minimal. However task explicitly lists file, likely expected tests. We can create robust spec.

Important: In SalesHomeCard, API calls happen `onMounted`. In tests, after mount, need `await flushPromises()` or `settle`. In SalesHomeCard.spec, import `flushPromises`. We can use `vi.mock('vue-router', () => ({ useRouter: () => ({ push: pushMock }) }))`. Mock support/content. Mount with global plugins [ElementPlus]. Use `createPinia`? Not needed if component doesn't use stores. It uses only router, support, content. But `element-plus` maybe no Pinia. We can mount directly.

Need define support/content data with helper. Could use minimal factory. Let's create:
```
function makeSupport(overrides: Partial<SupportTicket> = {}): SupportTicket {
  return {
    id: '1', ticketNo: 'SUP-100', title: '支持单标题', customer: '客户', model: null, fwVersion: null, issue: '问题描述', repro: null, expectedAt: null, contact: null, priority: 'P1', tier: 'S2', status: 'processing', submitterName: '张三', createdAt: '2026-12-12T03:00:00.000Z', updatedAt: '2026-12-12T03:00:00.000Z',
    ...overrides,
  };
}
```
This covers fields. `SupportTicket` includes optional fields? It has all required including `submitterId?`, etc; not needed. To type object without missing optional it's okay because optional. It includes `isInternal?` etc optional. The required fields: id, ticketNo, title, customer, model, fwVersion, issue, repro, expectedAt, contact, priority, tier, status, submitterName, createdAt, updatedAt. We provide. Good.

Content:
```
function makeContent(overrides: Partial<ContentDemand> = {}): ContentDemand {
  return {
    id: 1, demandNo: 'C-100', title: '内容需求标题', audience: null, expectedAt: null, kind: 'ARTICLE', refs: [], format: null, submitterId: 2, status: 'submitted', reviewerId: null, claimerId: null, taskId: null, reviewResult: null, reviewReason: null, createdAt: '2026-12-12T03:00:00.000Z', updatedAt: '2026-12-12T03:00:00.000Z',
    ...overrides,
  };
}
```
Good.

Need SalesHomeCard component code.

Let's draft SalesHomeCard.vue:

```
<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import {
  listSupportTickets,
  type SupportTicket,
  type SupportTicketStatus,
} from '../../api/support';
import {
  listContentDemands,
  type ContentDemand,
  type ContentDemandStatus,
} from '../../api/content';

const SUPPORT_STATUS_LABELS: Record<SupportTicketStatus, string> = { ... };
const CONTENT_STATUS_LABELS: Record<ContentDemandStatus, string> = { ... };

const router = useRouter();

const supportLoading = ref(true);
const supportError = ref(false);
const supportItems = ref<SupportTicket[]>([]);

const contentLoading = ref(true);
const contentError = ref(false);
const contentItems = ref<ContentDemand[]>([]);

function formatCreatedAt(value: string): string { same as formatSubmittedAt but handles null? value always string. Use logic. }
function goNewSupport(): void { void router.push('/support/new'); }
function goNewContent(): void { void router.push('/content/new'); }
function goSupport(id: string): void { void router.push(`/support/${id}`); }
function goContent(id: number): void { void router.push(`/content/${id}`); }

async function loadSupport(): Promise<void> { ... }
async function loadContent(): Promise<void> { ... }

onMounted(() => { void loadSupport(); void loadContent(); });
</script>
```
Need no `any`.

Template:
```
<section class="sales-home-card" data-testid="sales-home-card">
  <div class="sales-home-grid">
    <el-card class="home-panel" shadow="never">
      <template #header>
        <div class="panel-header">
          <span>我提交的支持单</span>
          <el-button link type="primary" @click="goNewSupport">提交支持单</el-button>
        </div>
      </template>
      <el-skeleton v-if="supportLoading" :rows="3" animated />
      <template v-else-if="supportError">
        <el-alert type="error" :closable="false" show-icon class="home-alert">
          <template #title>支持单列表加载失败</template>
        </el-alert>
        <el-button size="small" link type="primary" @click="loadSupport">重试</el-button>
      </template>
      <el-empty v-else-if="supportItems.length === 0" description="暂无支持单">
        <el-button link type="primary" @click="goNewSupport">提交支持单</el-button>
      </el-empty>
      <ul v-else class="home-list">
        <li v-for="ticket in supportItems" :key="ticket.id">
          <button type="button" class="home-row" @click="goSupport(ticket.id)">
            ...
          </button>
        </li>
      </ul>
    </el-card>

    <el-card ...>
      header: 内容需求, 新建内容需求
      ...
    </el-card>
  </div>
  <el-card class="quick-card" shadow="never">
    <template #header>快捷操作</template>
    <div class="sales-quick-actions">
      <el-button type="primary" @click="goNewSupport">提交支持单</el-button>
      <el-button type="primary" plain? @click="goNewContent">新建内容需求</el-button>
    </div>
  </el-card>
</section>
```
Button hierarchy: one primary button per area. In support card header, we have link button "提交支持单"? That's a secondary link, okay. Quick actions card two primary buttons? Rule one区域只有一个 primary. Better quick actions could have one primary and one default. But spec says two quick buttons. Could set `提交支持单` type="primary", `新建内容需求` type="primary" plain? But two primary maybe violates. Use `type="primary"` for first, `type="default"` for second. Or both `type="primary"` with different? Rule: "一个区域只有一个 type=primary 主按钮". A quick actions card with two buttons could be considered same region; we should have only one primary. Could set first primary, second default. Or both `type="primary"` inside different cards? But quick actions card itself is one region. We can make `提交支持单` primary, `新建内容需求` default. But that seems asymmetric. Alternatively use two `el-button` class quick-button with no type but styled via CSS variables. But spec says use Element Plus; can use `el-button` with `type="primary"` for both? Hmm. Existing QuickActionsCard likely uses some pattern; but not available. To obey one primary per area, use one primary and one default. But "两个快捷按钮" not necessarily both primary. Good.

In support card and content card header we have link buttons; not primary.

But note test expects "提交支持单" and "新建内容需求" buttons; both present in header and quick actions. We should ensure text multiple. Tests will find buttons with exact text maybe. `wrapper.findAll('button').find(b => b.text().includes('提交支持单'))` fine.

Need style all with CSS variables. `el-card` borders etc. Use `--surface`, `--border`, `--r-lg`. For list rows, `border: 1px solid var(--border); background: var(--surface);` hover `var(--surface-warm)` or `var(--accent-soft)`. Focus-visible outline var accent. Status style with `background: var(--surface-2); color: var(--fg-2);` no hardcoded.

Need `formatCreatedAt`:
```
const SHANGHAI_FORMATTER = new Intl.DateTimeFormat('zh-CN', {
  timeZone: 'Asia/Shanghai',
  year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hour12: false,
});
function formatCreatedAt(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value.slice(0, 16).replace('T', ' ');
  const parts = SHANGHAI_FORMATTER.formatToParts(date);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
  const hour = get('hour') === '24' ? '00' : get('hour');
  return `${get('year')}-${get('month')}-${get('day')} ${hour}:${get('minute')}`;
}
```
Same as TodoCard. Good.

Potential type import `SupportTicketStatus` and `ContentDemandStatus` are types; use `import type { SupportTicket, SupportTicketStatus }` then `Record<...>`. Good.

Need reactivity? `supportItems.value` fine.

Need error handling catch all, set boolean and clear items. Maybe use error message? Tests just look for error text. We can set `supportError = ref(false)`. Good.

Potential issue: In `loadSupport`, if called while loading? fine.

Now DashboardView.vue. We'll rewrite full. Need careful to not delete existing functionalities. We'll keep header, load logic. Replace template for grid. Add import SalesHomeCard. Add SalesHomeCard to sales branch. Keep styles, maybe add `.sales-home-slot` no need. The current code has `dashboard-grid--single` CSS; no harm.

Let's write DashboardView script:
```
import SalesHomeCard from '../components/dashboard/SalesHomeCard.vue';
...
const canViewPoints = computed(() => role.value !== 'sales_ops' && hasPermission('points.view'));
```
But role defined after canViewPoints? Current order: canCreateTask, role, canViewPoints. We'll change canViewPoints after role existing. Good.

Template:
```
<template v-else-if="data">
  <RoleMetrics :metrics="data.metrics" :role="role" :loading="false" />

  <SalesHomeCard v-if="role === 'sales_ops'" />

  <div v-else class="dashboard-grid">
    <div class="dashboard-left">...</div>
    <div class="dashboard-right">...</div>
  </div>
</template>
```
Need ensure `class="dashboard-grid"` with no single. Fine. In CSS, `dashboard-grid--single` unused but okay.

Now update DashboardView.spec. Need maintain all existing test names. We'll need modify imports/mocks and first test sales block. Also add sales home describe at end. Let's craft full DashboardView.spec carefully.

Important: existing `mockedQueue` etc. Our new mocks must not conflict. We'll add `vi.mock('../api/support', () => ({ listSupportTickets: vi.fn() }))` and `vi.mock('../api/content', () => ({ listContentDemands: vi.fn() }))`. But those actual modules export many; SalesHomeCard imports only these two, so okay. However `listContentDemands` type may be used by component; mocked function type can be vi.MockedFunction. Fine.

At top after existing vi.mock blocks:
```
vi.mock('../api/support', () => ({
  listSupportTickets: vi.fn(),
}));
vi.mock('../api/content', () => ({
  listContentDemands: vi.fn(),
}));
```
Then import:
```
import { listSupportTickets } from '../api/support';
import { listContentDemands } from '../api/content';
```
Need also `import type { SupportTicket, ContentDemand }` after mocks maybe. Actually type imports can be anywhere but if before vi.mock hoisted? Since type only erased, fine. We can put with other imports:
```
import type { SupportTicket } from '../api/support';
import type { ContentDemand } from '../api/content';
```
But `vi.mock('../api/support')` factory will be used if module imported. Type import doesn't trigger. Fine.

Then `const mockedSupport = vi.mocked(listSupportTickets); const mockedContent = vi.mocked(listContentDemands);`.

Data definitions. Avoid named `SALES_DATA` maybe already. Add `SUPPORT_ITEMS`, `CONTENT_ITEMS`. Need arrays typed.

Could define after constants:
```
const SUPPORT_ITEMS: SupportTicket[] = [
  { id:'1', ... },
  ...
];
```
Full objects cumbersome but manageable. Use helper within module:
```
function makeSupport(overrides: Partial<SupportTicket> = {}): SupportTicket { ... }
const SUPPORT_ITEMS = [makeSupport(), makeSupport({ id:'2', ticketNo:'SUP-2', title:'第二个支持单' })]; 
```
But function declaration used before? fine.

Same content.

Then beforeEach:
```
mockedSupport.mockResolvedValue({ items: [], page:1, pageSize:5, total:0 });
mockedContent.mockResolvedValue({ items: [], page:1, pageSize:5, total:0 });
```
Need `vi.clearAllMocks()` before setting, but if support mock is called from earlier test, re-mock.

Now existing first test final sales assertion update:
```
mockedDashboard.mockResolvedValue(SALES_DATA);
const sales = mountAs(['sales_ops'], ['workbench.view']);
await settle();
expect(sales.find('[data-testid="realtime-score"]').exists()).toBe(false);
expect(sales.find('[data-testid="team-progress"]').exists()).toBe(false);
expect(sales.text()).toContain('我的支持单');
expect(sales.text()).not.toContain('本月积分');
expect(sales.find('[data-testid="sales-home-card"]').exists()).toBe(true);
expect(sales.find('[data-testid="todo-card"]').exists()).toBe(false);
expect(sales.find('[data-testid="task-list-card"]').exists()).toBe(false);
expect(sales.find('.quick-actions').exists()).toBe(false);
```
But `.quick-actions` class may not exist in SalesHomeCard; QuickActionsCard probably has `.quick-actions`; for sales no. Good.

Existing second test "销售看不到新建任务主按钮" still works; sales header no create task, but SalesHomeCard includes submit buttons; `create-task-button` absent. Fine.

Third test non-sales unaffected.

Then add `describe('sales home card', ...)` after role metrics or before. Need use same `settle`. Let's compose tests.

Test 1:
```
it('销售首页渲染两个列表与两个快捷按钮', async () => {
  mockedDashboard.mockResolvedValue(SALES_DATA);
  mockedSupport.mockResolvedValue({ items: SUPPORT_ITEMS, page:1, pageSize:5, total:SUPPORT_ITEMS.length });
  mockedContent.mockResolvedValue({ items: CONTENT_ITEMS, page:1, pageSize:5, total:CONTENT_ITEMS.length });

  const wrapper = mountAs(['sales_ops'], ['workbench.view']);
  await settle();

  expect(wrapper.text()).toContain('我提交的支持单');
  expect(wrapper.text()).toContain('内容需求');
  expect(wrapper.text()).toContain('提交支持单');
  expect(wrapper.text()).toContain('新建内容需求');
  expect(wrapper.text()).toContain('SUP-1');
  expect(wrapper.text()).toContain('C-1');
  expect(mockedSupport).toHaveBeenCalledWith({ scope:'mine', page:1, pageSize:5 });
  expect(mockedContent).toHaveBeenCalledWith({ page:1, pageSize:5 });
});
```
But "内容需求" appears in `RoleMetrics` label maybe "我的内容需求" and header description. fine.

Test no forbidden words:
```
const text = wrapper.text();
expect(text).not.toContain('积分'); ...
```
But "积分" maybe appears in `RoleMetrics`? Filtered out for sales because SALES_DATA metrics no points. Good. "验收" not in SalesHomeCard. "结算" no.

Test empty support:
```
mockedSupport.mockResolvedValue({ items:[], page:1, pageSize:5, total:0 });
mockedContent.mockResolvedValue({ items: CONTENT_ITEMS, ...});
const wrapper...
expect(text).toContain('暂无支持单');
expect(wrapper.findAll('button').some(b => b.text().includes('提交支持单'))).toBe(true);
```
Need distinguish between empty state button and quick button; both same text but fine.

Test empty content similar.

Test error support:
```
mockedSupport.mockRejectedValueOnce(new Error('network')).mockResolvedValueOnce({ items: SUPPORT_ITEMS,...});
...
await settle();
expect(wrapper.text()).toContain('支持单列表加载失败');
const retry = wrapper.findAll('button').find(b=>b.text().includes('重试'));
expect(retry).toBeTruthy();
await retry?.trigger('click');
await settle();
expect(mockedSupport).toHaveBeenCalledTimes(2);
expect(wrapper.text()).toContain('SUP-1');
```
But there are two retry buttons? support error only one; content default resolved. Good.

Test error content similar.

Need ensure when `mockedSupport` rejects then returns, `loadSupport` catches. Fine.

Need ensure `settle` flushes enough; current settle loops 20 flush + 5ms; should handle promises and component updates. Good.

Potential issue: `wrapper.findAll('button')` in jsdom with ElementPlus may render many hidden teleport buttons? Should be fine.

Now SalesHomeCard.spec standalone. Let's craft. We need avoid duplication but can. We'll include tests:
- "渲染支持单与内容需求列表，并显示状态与时间"
- "支持单列表为空时显示空状态与提交按钮"
- "内容需求列表为空时显示空状态与新建按钮"
- "支持单加载失败可重试"
- "内容需求加载失败可重试"
- "点击支持单行跳转详情"
- "快捷按钮跳转新建页面"

Need mock and mount. Let's define `mountComponent`:
```
async function mountComponent() {
  const wrapper = mount(SalesHomeCard, { global: { plugins:[ElementPlus] } });
  await settle();
  return wrapper;
}
```
But `useRouter` mocked with `pushMock`. Good.

Need afterEach clear mocks. `beforeEach` set default.

Define `settle` similar but maybe shorter:
```
async function settle(): Promise<void> {
  await flushPromises();
  await new Promise(resolve => setTimeout(resolve, 5));
}
```
Could loop. Simpler:
```
async function settle(): Promise<void> {
  for (let i=0; i<5; i++) { await flushPromises(); await Promise.resolve(); }
}
```
But onMounted async fetch immediate; flushPromises should handle. use `await flushPromises();` maybe enough. Existing DashboardView had loop due nested promises. We'll use loop to be safe.

Need import `flushPromises, mount`. ElementPlus plugin.

Mock modules since component imports actual API:
```
const { pushMock } = vi.hoisted(() => ({ pushMock: vi.fn() }));
vi.mock('vue-router', () => ({ useRouter: () => ({ push: pushMock }) }));
vi.mock('../../api/support', () => ({ listSupportTickets: vi.fn() }));
vi.mock('../../api/content', () => ({ listContentDemands: vi.fn() }));
```
Note SalesHomeCard uses relative `../../api/support` from components/dashboard. Yes.

Then import SalesHomeCard and API functions and types. Type import from actual.

Data helpers.

`beforeEach`:
```
mockedSupport.mockResolvedValue({ items: SUPPORT_ITEMS, page:1, pageSize:5, total:SUPPORT_ITEMS.length });
mockedContent.mockResolvedValue({ items: CONTENT_ITEMS, page:1, pageSize:5, total:CONTENT_ITEMS.length });
```
Need `vi.clearAllMocks(); pushMock.mockReset();` but if `listSupportTickets` is `vi.mock` factory? `vi.mocked(listSupportTickets)` okay.

Test rendering:
```
it('渲染支持单与内容需求最近列表并显示格式化的创建时间', async () => {
  const wrapper = mount(...);
  await settle();
  expect(wrapper.text()).toContain('我提交的支持单');
  expect(wrapper.text()).toContain('内容需求');
  expect(wrapper.text()).toContain('SUP-1');
  expect(wrapper.text()).toContain('C-1');
  expect(wrapper.text()).toContain('2026-12-12'); // after formatted
});
```
Need format of `2026-12-12T03:00:00Z` with Asia/Shanghai => 2026-12-12 11:00? Actually UTC 03:00 -> 11:00. time formatter includes 11:00. We can assert '2026-12-12'. Good.

Test click row:
```
const supportRow = wrapper.findAll('.home-row')[0]; // if helper class?
expect(supportRow).toBeTruthy();
await supportRow.trigger('click');
expect(pushMock).toHaveBeenCalledWith('/support/1');
```
Similarly content.
Need ensure `.home-row` exists. In component, we use class on button for both support and content. Use `home-row`. Good.

Test quick buttons:
```
const buttons = wrapper.findAll('button');
const newSupport = buttons.find(b=>b.text().includes('提交支持单'));
await newSupport?.trigger('click');
expect(pushMock).toHaveBeenCalledWith('/support/new');
...
```
But there may be header link buttons too. Need select one with text exact maybe. We can use `find('[data-testid="quick-support-button"]')` if we add data-testid. Better add data-testid to quick action button: `data-testid="sales-quick-support"`, `data-testid="sales-quick-content"`. Then test quick. For empty buttons maybe no data-testid. Good.

Add data-testid in component for quick buttons: `data-testid="sales-quick-support"` etc. Also maybe support list row data-testid? not necessary.

Need add data-testid for sales home root, support empty, content empty maybe for tests but can find text.

Let's design SalesHomeCard template with data-testids:
- root `data-testid="sales-home-card"`
- support list card maybe `data-testid="sales-support-list"`
- content list card `data-testid="sales-content-list"`
- quick support button `data-testid="sales-quick-support"`
- quick content button `data-testid="sales-quick-content"`
- row class `home-row`, maybe `:data-id`.

This helps.

Now potential issue with Element Plus `el-card` in component with `shadow="never"` and `body-class`? fine. Header slot works.

Need ensure `el-card` root element maybe no.

Now lint: unused imports? DashboardView will still import TodoCard, TaskListCard, RealtimeScoreCard, TeamProgressCard, QuickActionsCard. All used in non-sales branch. SalesHomeCard used. Good.

In SalesHomeCard, import types from `../../api/support`; but `SupportTicketStatus` type used. Good. Maybe `ContentDemandStatus` type used. fine.

Need ensure no hardcoded hex in component or tests. Tests may have dates, no colors. CSS uses var only. Good.

Need ensure no `v-html`. Good.

Now possible issue with `el-button` type `default`? Use `type="primary"` one, `type="default"` for second. For empty state buttons, we use `link type="primary"`, not primary area? That's text link, okay.

Need separate `loadSupport` async; in template click `@click="loadSupport"` passes event? No issue. We can use `@click="loadSupport"`; function returns Promise but event passed? `loadSupport` has no parameters, but Vue will call with event if handler expression method? In Vue template, `@click="loadSupport"` compiles to handler that calls method with event? Actually if method reference, event is passed as first arg. Since function signature `async function loadSupport(): Promise<void>` takes no args, JS ignores extra args. fine. We can also `@click="loadSupport()"` to avoid event. Use parentheses maybe clearer. We'll use `@click="loadSupport()"`. Same for loadContent.

Need ensure `goSupport(ticket.id)` in template okay.

Need in empty state, button `提交支持单` in support empty and quick actions duplicate. That's fine per spec.

Potential issue with `supportLoading` and `contentLoading`: initially true, onMounted loads. In tests, after settle, false. Good.

Potential issue with `loadSupport` catches error and sets `supportError = true`, but doesn't preserve actual error message. We show generic "支持单列表加载失败". Tests check that text. Good.

Potential issue: if list returns `undefined items`? API always returns items. We can default `result.items ?? []`. Good.

Need maybe display total count? Not required.

Now update DashboardView.vue. We must output full file. Let's compose carefully.

But before final, let's think about existing DashboardView.spec imports of `getQueue` etc. Our added mocks may cause hoisting, but existing vi.mock factories are static. Need ensure `vi.mock('../api/support', () => ({ listSupportTickets: vi.fn() }));` doesn't break because actual `api/support` exports `getSupportTicket` etc maybe other modules imported by DashboardView components? Not relevant. Good.

Potential issue with TypeScript typecheck of DashboardView.spec data: Existing `POINTS_DATA` object maybe not exactly `MyPoints` because `feedback` 'normal' etc; existing passed. We won't touch.

When adding `const SUPPORT_ITEMS = [makeSupport(), ...]`, use function. TypeScript may require `SupportTicket` imported. We'll include type import.

Let's write helper functions in spec:
```
function makeSupport(overrides: Partial<SupportTicket> = {}): SupportTicket {
  return {
    id: '1',
    ticketNo: 'SUP-1',
    title: '支持单标题',
    customer: '客户 A',
    model: null,
    fwVersion: null,
    issue: '问题描述',
    repro: null,
    expectedAt: null,
    contact: null,
    priority: 'P1',
    tier: 'S2',
    status: 'processing',
    submitterName: '张三',
    createdAt: '2026-12-12T03:00:00.000Z',
    updatedAt: '2026-12-12T03:00:00.000Z',
    ...overrides,
  };
}
```
Wait `SupportTicket` has `tierStatus?`, `submitterId?`, etc optional, fine. `submitterName` required string. Good.
`tier` type `SupportTicketTier` includes 'S2', okay.

Content helper:
```
function makeContent(overrides: Partial<ContentDemand> = {}): ContentDemand {
  return {
    id: 1,
    demandNo: 'C-1',
    title: '内容需求标题',
    audience: null,
    expectedAt: null,
    kind: 'ARTICLE',
    refs: [],
    format: null,
    submitterId: 2,
    status: 'submitted',
    reviewerId: null,
    claimerId: null,
    taskId: null,
    reviewResult: null,
    reviewReason: null,
    createdAt: '2026-12-12T03:00:00.000Z',
    updatedAt: '2026-12-12T03:00:00.000Z',
    ...overrides,
  };
}
```
Need `ContentDemand` kind is `ContentDemandKind`, 'ARTICLE' okay.

Define:
```
const SUPPORT_ITEMS = [
  makeSupport(),
  makeSupport({ id:'2', ticketNo:'SUP-2', title:'第二个支持单', status:'pending_review' }),
];
const CONTENT_ITEMS = [
  makeContent(),
  makeContent({ id:2, demandNo:'C-2', title:'第二个内容需求', status:'claimed' }),
];
```
But we might only need 5, but fine.

Now test "销售首页渲染两个列表" expects `SUP-1`, `C-1`. good.

Potential issue in DashboardView first test sales text.contains('本月积分') maybe `SALES_DATA` metrics no points. Good.

Now test "销售看不到新建任务主按钮" mounts sales with no support/content mocked; SalesHomeCard loads with empty; fine. There may be `submit` buttons but no `create-task-button`. Good.

Now test "同时有 manager 与 group_leader 时按 manager" unaffected.

Now `settle` existing loop 20* flush promises and 5ms. For SalesHomeCard loads, fine. But in tests, `mockedSupport` default empty promise resolves after `settle`; good.

Potential issue with `vi.useRealTimers()` in afterEach and `vi.setSystemTime` in greeting. Existing. We won't alter.

Now SalesHomeCard.spec:
Need avoid `vi.mock` path relative maybe `../../api/support`? Component file is `apps/web/src/components/dashboard/SalesHomeCard.vue`; importing `../../api/support` resolves to `apps/web/src/api/support`. In test file same directory, `vi.mock('../../api/support', ...)` works. Good.

We should define `pushMock` hoisted before vi.mock.

Potential issue with TypeScript and `vi.hoisted` usage in test. Existing uses `vi.hoisted`. We can copy.

Now let's craft SalesHomeCard.spec content.

```
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import ElementPlus from 'element-plus';
import type { SupportTicket } from '../../api/support';
import type { ContentDemand } from '../../api/content';

const { pushMock } = vi.hoisted(() => ({ pushMock: vi.fn() }));

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: pushMock }),
}));
vi.mock('../../api/support', () => ({
  listSupportTickets: vi.fn(),
}));
vi.mock('../../api/content', () => ({
  listContentDemands: vi.fn(),
}));

import SalesHomeCard from './SalesHomeCard.vue';
import { listSupportTickets } from '../../api/support';
import { listContentDemands } from '../../api/content';

const mockedSupport = vi.mocked(listSupportTickets);
const mockedContent = vi.mocked(listContentDemands);

function makeSupport(overrides: Partial<SupportTicket> = {}): SupportTicket { ... }
function makeContent(overrides: Partial<ContentDemand> = {}): ContentDemand { ... }

const SUPPORT_ITEMS = [...]
const CONTENT_ITEMS = [...]

async function settle() {...}

beforeEach(() => {
  vi.clearAllMocks();
  pushMock.mockReset();
  mockedSupport.mockResolvedValue({ items: SUPPORT_ITEMS, page:1, pageSize:5, total:SUPPORT_ITEMS.length });
  mockedContent.mockResolvedValue({ items: CONTENT_ITEMS, page:1, pageSize:5, total:CONTENT_ITEMS.length });
});

afterEach(() => { vi.restoreAllMocks? }); // Existing uses vi.useRealTimers, but we don't fake. Could omit afterEach or use vi.restoreAllMocks. But vi.clearAllMocks in before. Use afterEach to reset mocks? fine.
```
Need `vi.restoreAllMocks()` maybe afterEach; but `vi.mocked` on functions created by mock, restore could reset, but before sets. Fine. We can omit afterEach. Existing DashboardView has afterEach useRealTimers due fake timers. Here no. Omit.

Mount:
```
function mountSalesHome() {
  return mount(SalesHomeCard, { global: { plugins: [ElementPlus] } });
}
```
Test:
```
it('渲染支持单与内容需求最近列表，并显示格式化时间', async () => {
  const wrapper = mountSalesHome();
  await settle();
  expect(wrapper.text()).toContain('我提交的支持单');
  expect(wrapper.text()).toContain('内容需求');
  expect(wrapper.text()).toContain('SUP-1');
  expect(wrapper.text()).toContain('C-1');
  expect(wrapper.text()).toContain('2026-12-12');
  expect(mockedSupport).toHaveBeenCalledWith({ scope:'mine', page:1, pageSize:5 });
  expect(mockedContent).toHaveBeenCalledWith({ page:1, pageSize:5 });
});
```
But `wrapper.text()` may include "2026-12-12" from formatted time. Good.

Test empty support:
```
mockedSupport.mockResolvedValue({ items: [], page:1, pageSize:5, total:0 });
const wrapper = mountSalesHome();
await settle();
expect(wrapper.text()).toContain('暂无支持单');
const buttons = wrapper.findAll('button');
expect(buttons.some(b => b.text().includes('提交支持单'))).toBe(true);
```
Could be both header and empty quick; fine. We assert not `SUP-1`.

Error support:
```
mockedSupport
  .mockRejectedValueOnce(new Error('网络错误'))
  .mockResolvedValueOnce({ items: SUPPORT_ITEMS, page:1, pageSize:5, total:SUPPORT_ITEMS.length });
const wrapper = mountSalesHome();
await settle();
expect(wrapper.text()).toContain('支持单列表加载失败');
const retry = wrapper.findAll('button').find(b => b.text().includes('重试'));
expect(retry).toBeTruthy();
await retry?.trigger('click');
await settle();
expect(mockedSupport).toHaveBeenCalledTimes(2);
expect(wrapper.text()).toContain('SUP-1');
```
Works.

Row click:
```
it('点击支持单行跳转支持单详情', async () => {
  const wrapper = mountSalesHome();
  await settle();
  const rows = wrapper.findAll('.home-row');
  expect(rows.length).toBeGreaterThan(0);
  await rows[0]!.trigger('click');
  expect(pushMock).toHaveBeenCalledWith('/support/1');
});
```
But `.home-row` includes both support and content rows, first is support. Good.

Quick buttons:
```
it('快捷按钮跳转新建支持单与新建内容需求', async () => {
  const wrapper = mountSalesHome();
  await settle();
  await wrapper.get('[data-testid="sales-quick-support"]').trigger('click');
  expect(pushMock).toHaveBeenCalledWith('/support/new');
  await wrapper.get('[data-testid="sales-quick-content"]').trigger('click');
  expect(pushMock).toHaveBeenCalledWith('/content/new');
});
```
Need test content row click maybe separate:
```
it('点击内容需求行跳转内容需求详情', async () => { ... rows[1]? But first content row maybe row index 1? Actually support rows length 2, content rows length 2; `home-row` collection has 4. To click content, use `.findAll('.home-row')[2]` or better add class `home-row--content` to content row? Could add `data-testid="sales-content-row"`? Simpler add wrapper `data-kind` attribute? We'll add `data-list="support"` and `data-list="content"` to buttons or class. Then test `wrapper.findAll('[data-list="content"]')[0]`. Let's add in template:
```
<button ... data-list="support">
<button ... data-list="content">
```
Then test:
```
await wrapper.findAll('[data-list="support"]')[0]!.trigger('click');
expect(pushMock).toHaveBeenCalledWith('/support/1');
await wrapper.findAll('[data-list="content"]')[0]!.trigger('click');
expect(pushMock).toHaveBeenCalledWith('/content/1');
```
Good.

Need ensure no non-null assertion `!` trigger? Test code okay. Could avoid by `const row = ...; if (!row) throw`. But fine.

Now component template support/content rows: use `data-list="support"` and `data-list="content"`.

Now potential issue: `wrapper.get('[data-testid="sales-quick-support"]')` if button has no child; okay.

Now DashboardView.spec also uses `pushMock` for route. SalesHomeCard quick tests there maybe not.

Need ensure the new SalesHomeCard component in DashboardView spec doesn't cause unmount warnings due `settle`? fine.

Now let's craft full files.

But before output, let's think if we need to use `vue-router` push for row click and quick. yes.

Need ensure SalesHomeCard has no `ElMessage` needed; no success toasts. Good.

Need maybe use `el-alert` with `:closable="false"` and `show-icon`. In tests, text can be found. Good.

Potential issue with `el-empty` in SalesHomeCard: when empty it shows button. If both empty and quick buttons share text, tests fine.

Potential issue with `el-skeleton` visibility; tests not relying. Fine.

Now let's check type check for SalesHomeCard: `SUPPORT_STATUS_LABELS` Record<SupportTicketStatus, string>. We need type import for statuses. Could use `Record<string,string>` simpler, no need to import status types. But to avoid missing mapping due statuses, use `Record<string,string>`. In component, status label function can simply `const SUPPORT_STATUS_LABELS: Record<string, string>`. This is less strict but okay? TypeScript no `any`. Better use `Record<SupportTicketStatus, string>` and import type. We can import type `SupportTicketStatus` and `ContentDemandStatus`. Fine. Do that.

Let's define labels:
```
const SUPPORT_STATUS_LABELS: Record<SupportTicketStatus, string> = {
  pending_evaluation: '待评估',
  claimed: '已认领',
  processing: '处理中',
  pending_rd_acceptance: '待研发验收',
  pending_review: '待复核',
  closed: '已关闭',
  cancelled: '已取消',
};
```
Content:
```
const CONTENT_STATUS_LABELS: Record<ContentDemandStatus, string> = {
  draft: '草稿',
  submitted: '已提交',
  pooled: '已入池',
  rejected: '已驳回',
  withdrawn: '已撤回',
  claimed: '已认领',
  executing: '执行中',
  pending_review: '待复核',
  published: '已发布',
  confirmed: '已确认',
};
```
Reasonable.

Need maybe status style uses CSS class only `home-row-status` without status-specific colors. Fine.

Need ensure list row `title` maybe empty? support title can be issue; API maps title to row.title ?? issue. fine. If null? title required string? It maps to `title: row.title ?? row.issue`, type string. Good.

Need ensure createdAt is valid; if invalid value `formatCreatedAt` handles. Good.

Now DashboardView full file. I'll write based on existing with modifications.

Let's produce final JSON with concerns maybe none. But spec says if actual code inconsistent, mention. We can note that we updated existing sales test assertion to remove todo/task-list cards because sales branch now uses SalesHomeCard; this is an intentional change. Also note DashboardView `canViewPoints` adjusted to exclude sales ensures no points fetch. But maybe not necessary.

Need ensure no concerns conflict.

Let's write files. Ensure no "其余不变" we output full file content.

Let's craft DashboardView.vue:

Script:
```
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { Plus } from '@element-plus/icons-vue';
import RoleMetrics from '../components/dashboard/RoleMetrics.vue';
import TodoCard from '../components/dashboard/TodoCard.vue';
import TaskListCard from '../components/dashboard/TaskListCard.vue';
import RealtimeScoreCard from '../components/dashboard/RealtimeScoreCard.vue';
import TeamProgressCard from '../components/dashboard/TeamProgressCard.vue';
import QuickActionsCard from '../components/dashboard/QuickActionsCard.vue';
import SalesHomeCard from '../components/dashboard/SalesHomeCard.vue';
...
const canViewPoints = computed(() => role.value !== 'sales_ops' && hasPermission('points.view'));
```
Need role defined before. yes.

Template:
```
<RoleMetrics .../>
<SalesHomeCard v-if="role === 'sales_ops'" />
<div v-else class="dashboard-grid">
...
</div>
```
Remove `:class="{ 'dashboard-grid--single': role === 'sales_ops' }"`.

Styles: keep `.dashboard-grid--single` maybe but no use. Could remove that CSS to keep clean, but not necessary. Since not used, okay maybe lint no unused CSS? Scoped CSS no issue. Could leave. To avoid dead code, remove `.dashboard-grid--single` rule. But no harm. Better remove because unused? It's okay. Typecheck doesn't lint CSS. We'll remove to avoid dead style? Not required. But no need. I'll keep existing to minimize diff, but class no longer used. Fine.

Now DashboardView.spec full. Need ensure all import paths relative. We'll start with `import type { RoleCode } from '@rdw/shared';` etc.

Let's craft complete file. Need carefully maintain existing test code and add modifications.

Potential issue with existing test "销售指标卡过滤积分相关" at bottom uses `mockedDashboard.mockResolvedValue(SALES_DATA)` and mounts sales. SalesHomeCard now mounts and fetches support/content; default empty mocks set in beforeEach. Fine. The test only checks metrics text. It may see SalesHomeCard text "提交支持单" etc; no effect. Good.

Potential issue with `vi.mock('../api/support', ...)` path from `DashboardView.spec.ts` in `views` directory: `../api/support` resolves to `apps/web/src/api/support`. Good. Same content.

Potential issue with `import type { SupportTicket } from '../api/support';` if vi.mock hoisted and actual module mock only exports listSupportTickets; type import no runtime. Fine.

Now let's formulate SalesHomeCard.vue with `style scoped`.

Need think about CSS with `button` resets. In pure-admin template, global may style buttons. We set border, background, text-align, width. Good. `appearance:none` maybe.
```
.home-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  width: 100%;
  padding: 9px 11px;
  border: 1px solid var(--border-soft);
  border-radius: var(--r-md);
  background: var(--surface-warm);
  color: var(--fg);
  text-align: left;
  cursor: pointer;
}
.home-row:hover { border-color: var(--accent-border); background: var(--accent-soft); }
.home-row:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
```
But `--surface-warm` may be light; in dark theme tokens should have definitions in themes.css. Use `--surface-2` maybe safer. tokens.css defines `--surface-2: #f4f4f5` and themes probably override. Use `--surface-2`. Good.

Quick buttons:
```
.sales-quick-actions { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
@media (max-width: 900px) { ... }
```
Use `--surface` etc.

Maybe header `content` card link button `新建内容需求`; quick actions also. Good.

Need ensure `el-card` header style maybe card body has default padding. We need no conflict. `:deep(.el-card__header)`? We can use `class="sales-home-panel"`, put simple. Template:
```
<el-card class="sales-home-panel" shadow="never">
```
CSS:
```
.sales-home-panel {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
}
```
`.sales-home-grid` grid.

Could use `:deep(.el-card__header)` but not necessary.

Potential issue with `el-empty` button text duplicates. Fine.

Need maybe add `aria-label`? not required.

Now let's produce.

Before final, check if there is any issue with `listSupportTickets` mock return type. In DashboardView.spec, `mockedSupport` is `MockedFunction<typeof listSupportTickets>`. Should be. We set `.mockResolvedValue` with object. fine.

Now let's write final answer with JSON no concerns maybe DONE. Need include files paths. We'll include 4 files. Ensure no accidental.

Let's compose final.

</details>

{"status":"DONE","files":["apps/web/src/views/DashboardView.vue","apps/web/src/views/DashboardView.spec.ts","apps/web/src/components/dashboard/SalesHomeCard.vue","apps/web/src/components/dashboard/SalesHomeCard.spec.ts"],"needs":[],"concerns":["在 DashboardView.spec.ts 的既有用例“工程师/经理/BOSS 渲染实时四层卡，销售不渲染”中，销售分支断言由 todo/task-list 卡更新为 SalesHomeCard；用例名保持不变，但断言内容按本任务销售首页形态调整。"],"self_review":"已完成销售首页 SalesHomeCard：独立加载支持单与内容需求最近 5 条，两个快捷按钮；销售分支在 DashboardView 中使用且无积分/验收/结算入口。加载/空/错误三态与重试已实现并通过测试覆盖。仅修改允许范围内的 4 个文件，未改只读 api/stores/router。现有 DashboardView 旧用例名均保留，新增销售首页用例；使用 el-skeleton/el-empty/el-alert/el-button；颜色仅用 CSS 变量；未使用 any/@ts-ignore/v-html/window.confirm。"}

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
import SalesHomeCard from '../components/dashboard/SalesHomeCard.vue';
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

const canViewPoints = computed(
  () => role.value !== 'sales_ops' && hasPermission('points.view'),
);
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

      <SalesHomeCard v-if="role === 'sales_ops'" />

      <div v-else class="dashboard-grid">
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
import type { SupportTicket } from '../api/support';
import type { ContentDemand } from '../api/content';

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
import { listContentDemands } from '../api/content';
import { getQueue } from '../components/acceptance/acceptanceApi';
import { useSessionStore } from '../stores/session';

const mockedDashboard = vi.mocked(getDashboard);
const mockedPoints = vi.mocked(getMyPoints);
const mockedSupport = vi.mocked(listSupportTickets);
const mockedContent = vi.mocked(listContentDemands);
const mockedQueue = vi.mocked(getQueue);

function makeSupport(overrides: Partial<SupportTicket> = {}): SupportTicket {
  return {
    id: '1',
    ticketNo: 'SUP-1',
    title: '支持单标题',
    customer: '客户 A',
    model: null,
    fwVersion: null,
    issue: '问题描述',
    repro: null,
    expectedAt: null,
    contact: null,
    priority: 'P1',
    tier: 'S2',
    status: 'processing',
    submitterName: '张三',
    createdAt: '2026-12-12T03:00:00.000Z',
    updatedAt: '2026-12-12T03:00:00.000Z',
    ...overrides,
  };
}

function makeContent(overrides: Partial<ContentDemand> = {}): ContentDemand {
  return {
    id: 1,
    demandNo: 'C-1',
    title: '内容需求标题',
    audience: null,
    expectedAt: null,
    kind: 'ARTICLE',
    refs: [],
    format: null,
    submitterId: 2,
    status: 'submitted',
    reviewerId: null,
    claimerId: null,
    taskId: null,
    reviewResult: null,
    reviewReason: null,
    createdAt: '2026-12-12T03:00:00.000Z',
    updatedAt: '2026-12-12T03:00:00.000Z',
    ...overrides,
  };
}

const SUPPORT_ITEMS = [
  makeSupport(),
  makeSupport({
    id: '2',
    ticketNo: 'SUP-2',
    title: '第二个支持单',
    status: 'pending_review',
  }),
];

const CONTENT_ITEMS = [
  makeContent(),
  makeContent({
    id: 2,
    demandNo: 'C-2',
    title: '第二个内容需求',
    status: 'claimed',
  }),
];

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
    expect(sales.find('[data-testid="sales-home-card"]').exists()).toBe(true);
    expect(sales.find('[data-testid="todo-card"]').exists()).toBe(false);
    expect(sales.find('[data-testid="task-list-card"]').exists()).toBe(false);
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

describe('sales home card', () => {
  it('销售首页渲染两个列表与两个快捷按钮', async () => {
    mockedDashboard.mockResolvedValue(SALES_DATA);
    mockedSupport.mockResolvedValue({
      items: SUPPORT_ITEMS,
      page: 1,
      pageSize: 5,
      total: SUPPORT_ITEMS.length,
    });
    mockedContent.mockResolvedValue({
      items: CONTENT_ITEMS,
      page: 1,
      pageSize: 5,
      total: CONTENT_ITEMS.length,
    });

    const wrapper = mountAs(['sales_ops'], ['workbench.view']);
    await settle();

    expect(wrapper.text()).toContain('我提交的支持单');
    expect(wrapper.text()).toContain('内容需求');
    expect(wrapper.text()).toContain('提交支持单');
    expect(wrapper.text()).toContain('新建内容需求');
    expect(wrapper.text()).toContain('SUP-1');
    expect(wrapper.text()).toContain('C-1');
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

    expect(wrapper.text()).not.toContain('积分');
    expect(wrapper.text()).not.toContain('验收');
    expect(wrapper.text()).not.toContain('结算');
  });

  it('销售首页支持单列表为空时显示空状态与新建按钮', async () => {
    mockedDashboard.mockResolvedValue(SALES_DATA);
    mockedSupport.mockResolvedValue({
      items: [],
      page: 1,
      pageSize: 5,
      total: 0,
    });

    const wrapper = mountAs(['sales_ops'], ['workbench.view']);
    await settle();

    expect(wrapper.text()).toContain('暂无支持单');
    const buttons = wrapper.findAll('button');
    expect(buttons.some((button) => button.text().includes('提交支持单'))).toBe(
      true,
    );
  });

  it('销售首页内容需求列表为空时显示空状态与新建按钮', async () => {
    mockedDashboard.mockResolvedValue(SALES_DATA);
    mockedContent.mockResolvedValue({
      items: [],
      page: 1,
      pageSize: 5,
      total: 0,
    });

    const wrapper = mountAs(['sales_ops'], ['workbench.view']);
    await settle();

    expect(wrapper.text()).toContain('暂无内容需求');
    const buttons = wrapper.findAll('button');
    expect(buttons.some((button) => button.text().includes('新建内容需求'))).toBe(
      true,
    );
  });

  it('销售首页支持单列表加载失败显示错误与重试按钮，点击重试再次请求', async () => {
    mockedDashboard.mockResolvedValue(SALES_DATA);
    mockedSupport
      .mockRejectedValueOnce(new Error('网络错误'))
      .mockResolvedValueOnce({
        items: SUPPORT_ITEMS,
        page: 1,
        pageSize: 5,
        total: SUPPORT_ITEMS.length,
      });

    const wrapper = mountAs(['sales_ops'], ['workbench.view']);
    await settle();

    expect(wrapper.text()).toContain('支持单列表加载失败');
    const retry = wrapper
      .findAll('button')
      .find((button) => button.text().includes('重试'));
    expect(retry).toBeTruthy();
    await retry?.trigger('click');
    await settle();

    expect(mockedSupport).toHaveBeenCalledTimes(2);
    expect(wrapper.text()).toContain('SUP-1');
  });

  it('销售首页内容需求列表加载失败显示错误与重试按钮，点击重试再次请求', async () => {
    mockedDashboard.mockResolvedValue(SALES_DATA);
    mockedContent
      .mockRejectedValueOnce(new Error('网络错误'))
      .mockResolvedValueOnce({
        items: CONTENT_ITEMS,
        page: 1,
        pageSize: 5,
        total: CONTENT_ITEMS.length,
      });

    const wrapper = mountAs(['sales_ops'], ['workbench.view']);
    await settle();

    expect(wrapper.text()).toContain('内容需求列表加载失败');
    const retry = wrapper
      .findAll('button')
      .find((button) => button.text().includes('重试'));
    expect(retry).toBeTruthy();
    await retry?.trigger('click');
    await settle();

    expect(mockedContent).toHaveBeenCalledTimes(2);
    expect(wrapper.text()).toContain('C-1');
  });
});
<<<END>>>

<<<FILE path="apps/web/src/components/dashboard/SalesHomeCard.vue">>>
<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import {
  listSupportTickets,
  type SupportTicket,
  type SupportTicketStatus,
} from '../../api/support';
import {
  listContentDemands,
  type ContentDemand,
  type ContentDemandStatus,
} from '../../api/content';

const SUPPORT_STATUS_LABELS: Record<SupportTicketStatus, string> = {
  pending_evaluation: '待评估',
  claimed: '已认领',
  processing: '处理中',
  pending_rd_acceptance: '待研发验收',
  pending_review: '待复核',
  closed: '已关闭',
  cancelled: '已取消',
};

const CONTENT_STATUS_LABELS: Record<ContentDemandStatus, string> = {
  draft: '草稿',
  submitted: '已提交',
  pooled: '已入池',
  rejected: '已驳回',
  withdrawn: '已撤回',
  claimed: '已认领',
  executing: '执行中',
  pending_review: '待复核',
  published: '已发布',
  confirmed: '已确认',
};

const SHANGHAI_FORMATTER = new Intl.DateTimeFormat('zh-CN', {
  timeZone: 'Asia/Shanghai',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

const router = useRouter();

const supportLoading = ref(true);
const supportError = ref(false);
const supportItems = ref<SupportTicket[]>([]);

const contentLoading = ref(true);
const contentError = ref(false);
const contentItems = ref<ContentDemand[]>([]);

function formatCreatedAt(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value.slice(0, 16).replace('T', ' ');
  }

  const parts = SHANGHAI_FORMATTER.formatToParts(date);
  const get = (type: string) =>
    parts.find((part) => part.type === type)?.value ?? '';
  const hour = get('hour') === '24' ? '00' : get('hour');
  return `${get('year')}-${get('month')}-${get('day')} ${hour}:${get('minute')}`;
}

function supportStatusLabel(status: SupportTicketStatus): string {
  return SUPPORT_STATUS_LABELS[status] ?? status;
}

function contentStatusLabel(status: ContentDemandStatus): string {
  return CONTENT_STATUS_LABELS[status] ?? status;
}

async function loadSupport(): Promise<void> {
  supportLoading.value = true;
  supportError.value = false;
  try {
    const result = await listSupportTickets({ scope: 'mine', page: 1, pageSize: 5 });
    supportItems.value = result.items ?? [];
  } catch {
    supportError.value = true;
    supportItems.value = [];
  } finally {
    supportLoading.value = false;
  }
}

async function loadContent(): Promise<void> {
  contentLoading.value = true;
  contentError.value = false;
  try {
    const result = await listContentDemands({ page: 1, pageSize: 5 });
    contentItems.value = result.items ?? [];
  } catch {
    contentError.value = true;
    contentItems.value = [];
  } finally {
    contentLoading.value = false;
  }
}

function goNewSupport(): void {
  void router.push('/support/new');
}

function goNewContent(): void {
  void router.push('/content/new');
}

function goSupport(id: string): void {
  void router.push(`/support/${id}`);
}

function goContent(id: number): void {
  void router.push(`/content/${id}`);
}

onMounted(() => {
  void loadSupport();
  void loadContent();
});
</script>

<template>
  <section class="sales-home-card" data-testid="sales-home-card">
    <div class="sales-home-grid">
      <el-card
        class="sales-home-panel"
        shadow="never"
        data-testid="sales-support-list"
      >
        <template #header>
          <div class="sales-home-panel-header">
            <span class="sales-home-panel-title">我提交的支持单</span>
            <el-button link type="primary" @click="goNewSupport">
              提交支持单
            </el-button>
          </div>
        </template>

        <el-skeleton v-if="supportLoading" :rows="3" animated />

        <template v-else-if="supportError">
          <el-alert
            type="error"
            :closable="false"
            show-icon
            class="sales-home-alert"
          >
            <template #title>支持单列表加载失败</template>
          </el-alert>
          <el-button
            size="small"
            link
            type="primary"
            native-type="button"
            class="sales-home-retry"
            @click="loadSupport()"
          >
            重试
          </el-button>
        </template>

        <el-empty v-else-if="supportItems.length === 0" description="暂无支持单">
          <el-button link type="primary" @click="goNewSupport">
            提交支持单
          </el-button>
        </el-empty>

        <ul v-else class="sales-home-list">
          <li v-for="ticket in supportItems" :key="ticket.id">
            <button
              type="button"
              class="sales-home-row"
              data-list="support"
              @click="goSupport(ticket.id)"
            >
              <span class="sales-home-row-main">
                <span class="sales-home-row-no">{{ ticket.ticketNo }}</span>
                <span class="sales-home-row-text">{{ ticket.title }}</span>
              </span>
              <span class="sales-home-row-meta">
                <span class="sales-home-row-status">
                  {{ supportStatusLabel(ticket.status) }}
                </span>
                <span class="sales-home-row-time">
                  {{ formatCreatedAt(ticket.createdAt) }}
                </span>
              </span>
            </button>
          </li>
        </ul>
      </el-card>

      <el-card
        class="sales-home-panel"
        shadow="never"
        data-testid="sales-content-list"
      >
        <template #header>
          <div class="sales-home-panel-header">
            <span class="sales-home-panel-title">内容需求</span>
            <el-button link type="primary" @click="goNewContent">
              新建内容需求
            </el-button>
          </div>
        </template>

        <el-skeleton v-if="contentLoading" :rows="3" animated />

        <template v-else-if="contentError">
          <el-alert
            type="error"
            :closable="false"
            show-icon
            class="sales-home-alert"
          >
            <template #title>内容需求列表加载失败</template>
          </el-alert>
          <el-button
            size="small"
            link
            type="primary"
            native-type="button"
            class="sales-home-retry"
            @click="loadContent()"
          >
            重试
          </el-button>
        </template>

        <el-empty v-else-if="contentItems.length === 0" description="暂无内容需求">
          <el-button link type="primary" @click="goNewContent">
            新建内容需求
          </el-button>
        </el-empty>

        <ul v-else class="sales-home-list">
          <li v-for="demand in contentItems" :key="demand.id">
            <button
              type="button"
              class="sales-home-row"
              data-list="content"
              @click="goContent(demand.id)"
            >
              <span class="sales-home-row-main">
                <span class="sales-home-row-no">{{ demand.demandNo }}</span>
                <span class="sales-home-row-text">{{ demand.title }}</span>
              </span>
              <span class="sales-home-row-meta">
                <span class="sales-home-row-status">
                  {{ contentStatusLabel(demand.status) }}
                </span>
                <span class="sales-home-row-time">
                  {{ formatCreatedAt(demand.createdAt) }}
                </span>
              </span>
            </button>
          </li>
        </ul>
      </el-card>
    </div>

    <el-card class="sales-home-panel sales-home-quick" shadow="never">
      <template #header>快捷操作</template>
      <div class="sales-home-quick-actions">
        <el-button
          type="primary"
          data-testid="sales-quick-support"
          @click="goNewSupport"
        >
          提交支持单
        </el-button>
        <el-button
          type="default"
          data-testid="sales-quick-content"
          @click="goNewContent"
        >
          新建内容需求
        </el-button>
      </div>
    </el-card>
  </section>
</template>

<style scoped>
.sales-home-card {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.sales-home-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  align-items: start;
}

.sales-home-panel {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
}

.sales-home-panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.sales-home-panel-title {
  font-size: 15px;
  font-weight: 600;
}

.sales-home-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  list-style: none;
  margin: 0;
  padding: 0;
}

.sales-home-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  width: 100%;
  padding: 9px 11px;
  border: 1px solid var(--border-soft);
  border-radius: var(--r-md);
  background: var(--surface-2);
  color: var(--fg);
  text-align: left;
  cursor: pointer;
}

.sales-home-row:hover {
  border-color: var(--accent-border);
  background: var(--accent-soft);
}

.sales-home-row:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.sales-home-row-main {
  display: flex;
  gap: 8px;
  min-width: 0;
  align-items: baseline;
}

.sales-home-row-no {
  flex: none;
  color: var(--muted);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}

.sales-home-row-text {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sales-home-row-meta {
  display: flex;
  flex: none;
  align-items: center;
  gap: 8px;
}

.sales-home-row-status {
  flex: none;
  padding: 2px 7px;
  border-radius: 999px;
  background: var(--surface-3);
  color: var(--fg-2);
  font-size: 11px;
  line-height: 1.4;
}

.sales-home-row-time {
  flex: none;
  color: var(--muted);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}

.sales-home-alert {
  align-items: flex-start;
  margin-bottom: 8px;
}

.sales-home-retry {
  margin: 0;
}

.sales-home-quick-actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

@media (max-width: 900px) {
  .sales-home-grid,
  .sales-home-quick-actions {
    grid-template-columns: 1fr;
  }
}
</style>

<<<END>>>

<<<FILE path="apps/web/src/components/dashboard/SalesHomeCard.spec.ts">>>
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import ElementPlus from 'element-plus';
import type { SupportTicket } from '../../api/support';
import type { ContentDemand } from '../../api/content';

const { pushMock } = vi.hoisted(() => ({ pushMock: vi.fn() }));

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: pushMock }),
}));

vi.mock('../../api/support', () => ({
  listSupportTickets: vi.fn(),
}));

vi.mock('../../api/content', () => ({
  listContentDemands: vi.fn(),
}));

import SalesHomeCard from './SalesHomeCard.vue';
import { listSupportTickets } from '../../api/support';
import { listContentDemands } from '../../api/content';

const mockedSupport = vi.mocked(listSupportTickets);
const mockedContent = vi.mocked(listContentDemands);

function makeSupport(overrides: Partial<SupportTicket> = {}): SupportTicket {
  return {
    id: '1',
    ticketNo: 'SUP-1',
    title: '支持单标题',
    customer: '客户 A',
    model: null,
    fwVersion: null,
    issue: '问题描述',
    repro: null,
    expectedAt: null,
    contact: null,
    priority: 'P1',
    tier: 'S2',
    status: 'processing',
    submitterName: '张三',
    createdAt: '2026-12-12T03:00:00.000Z',
    updatedAt: '2026-12-12T03:00:00.000Z',
    ...overrides,
  };
}

function makeContent(overrides: Partial<ContentDemand> = {}): ContentDemand {
  return {
    id: 1,
    demandNo: 'C-1',
    title: '内容需求标题',
    audience: null,
    expectedAt: null,
    kind: 'ARTICLE',
    refs: [],
    format: null,
    submitterId: 2,
    status: 'submitted',
    reviewerId: null,
    claimerId: null,
    taskId: null,
    reviewResult: null,
    reviewReason: null,
    createdAt: '2026-12-12T03:00:00.000Z',
    updatedAt: '2026-12-12T03:00:00.000Z',
    ...overrides,
  };
}

const SUPPORT_ITEMS = [
  makeSupport(),
  makeSupport({
    id: '2',
    ticketNo: 'SUP-2',
    title: '第二个支持单',
    status: 'pending_review',
  }),
];

const CONTENT_ITEMS = [
  makeContent(),
  makeContent({
    id: 2,
    demandNo: 'C-2',
    title: '第二个内容需求',
    status: 'claimed',
  }),
];

async function settle(): Promise<void> {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    await flushPromises();
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
}

function mountSalesHome() {
  return mount(SalesHomeCard, {
    global: {
      plugins: [ElementPlus],
    },
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  pushMock.mockReset();
  mockedSupport.mockResolvedValue({
    items: SUPPORT_ITEMS,
    page: 1,
    pageSize: 5,
    total: SUPPORT_ITEMS.length,
  });
  mockedContent.mockResolvedValue({
    items: CONTENT_ITEMS,
    page: 1,
    pageSize: 5,
    total: CONTENT_ITEMS.length,
  });
});

describe('SalesHomeCard', () => {
  it('渲染支持单与内容需求最近 5 条列表', async () => {
    const wrapper = mountSalesHome();
    await settle();

    expect(wrapper.text()).toContain('我提交的支持单');
    expect(wrapper.text()).toContain('内容需求');
    expect(wrapper.text()).toContain('SUP-1');
    expect(wrapper.text()).toContain('C-1');
    expect(mockedSupport).toHaveBeenCalledWith({
      scope: 'mine',
      page: 1,
      pageSize: 5,
    });
    expect(mockedContent).toHaveBeenCalledWith({ page: 1, pageSize: 5 });
  });

  it('支持单列表为空时显示空状态与提交按钮', async () => {
    mockedSupport.mockResolvedValue({
      items: [],
      page: 1,
      pageSize: 5,
      total: 0,
    });

    const wrapper = mountSalesHome();
    await settle();

    expect(wrapper.text()).toContain('暂无支持单');
    const buttons = wrapper.findAll('button');
    expect(buttons.some((button) => button.text().includes('提交支持单'))).toBe(
      true,
    );
  });

  it('内容需求列表为空时显示空状态与新建按钮', async () => {
    mockedContent.mockResolvedValue({
      items: [],
      page: 1,
      pageSize: 5,
      total: 0,
    });

    const wrapper = mountSalesHome();
    await settle();

    expect(wrapper.text()).toContain('暂无内容需求');
    const buttons = wrapper.findAll('button');
    expect(buttons.some((button) => button.text().includes('新建内容需求'))).toBe(
      true,
    );
  });

  it('支持单列表加载失败显示错误与重试按钮，点击重试再次请求', async () => {
    mockedSupport
      .mockRejectedValueOnce(new Error('网络错误'))
      .mockResolvedValueOnce({
        items: SUPPORT_ITEMS,
        page: 1,
        pageSize: 5,
        total: SUPPORT_ITEMS.length,
      });

    const wrapper = mountSalesHome();
    await settle();

    expect(wrapper.text()).toContain('支持单列表加载失败');
    const retry = wrapper
      .findAll('button')
      .find((button) => button.text().includes('重试'));
    expect(retry).toBeTruthy();
    await retry?.trigger('click');
    await settle();

    expect(mockedSupport).toHaveBeenCalledTimes(2);
    expect(wrapper.text()).toContain('SUP-1');
  });

  it('内容需求列表加载失败显示错误与重试按钮，点击重试再次请求', async () => {
    mockedContent
      .mockRejectedValueOnce(new Error('网络错误'))
      .mockResolvedValueOnce({
        items: CONTENT_ITEMS,
        page: 1,
        pageSize: 5,
        total: CONTENT_ITEMS.length,
      });

    const wrapper = mountSalesHome();
    await settle();

    expect(wrapper.text()).toContain('内容需求列表加载失败');
    const retry = wrapper
      .findAll('button')
      .find((button) => button.text().includes('重试'));
    expect(retry).toBeTruthy();
    await retry?.trigger('click');
    await settle();

    expect(mockedContent).toHaveBeenCalledTimes(2);
    expect(wrapper.text()).toContain('C-1');
  });

  it('点击支持单与内容需求行跳转详情页', async () => {
    const wrapper = mountSalesHome();
    await settle();

    const supportRows = wrapper.findAll('[data-list="support"]');
    const contentRows = wrapper.findAll('[data-list="content"]');
    expect(supportRows.length).toBeGreaterThan(0);
    expect(contentRows.length).toBeGreaterThan(0);

    await supportRows[0]?.trigger('click');
    expect(pushMock).toHaveBeenCalledWith('/support/1');

    await contentRows[0]?.trigger('click');
    expect(pushMock).toHaveBeenCalledWith('/content/1');
  });

  it('快捷按钮跳转新建支持单与新建内容需求页面', async () => {
    const wrapper = mountSalesHome();
    await settle();

    const supportQuick = wrapper.find('[data-testid="sales-quick-support"]');
    const contentQuick = wrapper.find('[data-testid="sales-quick-content"]');
    expect(supportQuick.exists()).toBe(true);
    expect(contentQuick.exists()).toBe(true);

    await supportQuick.trigger('click');
    expect(pushMock).toHaveBeenCalledWith('/support/new');

    await contentQuick.trigger('click');
    expect(pushMock).toHaveBeenCalledWith('/content/new');
  });
});
<<<END>>>