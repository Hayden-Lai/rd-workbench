# EP-01b2 第 0 轮 frontend 原始回复（2026-12-15 20:30:52 北京时间）

<details><summary>思考过程</summary>

We need modify DashboardView.vue and spec, plus create SalesHomeCard.vue and spec. Need inspect current code and requirements. We have full current DashboardView.vue and spec. Need implement sales home card in DashboardView sales branch. Important typecheck trap: in DashboardView template avoid role === 'sales_ops' comparisons; define isSalesOps computed. Use it in template. Also sales home "new task" button and QuickActionsCard already hidden, keep.

Need know exact current DashboardView content. Provided. Need adapt carefully:
- Import SalesHomeCard.
- In template sales: currently grid class uses role === 'sales_ops' with dashboard-grid--single. Need replace with isSalesOps. Also template has `v-if="role !== 'sales_ops'"` QuickActions, and maybe TodoCard/TaskList still shown. Requirements for this task only do "销售首页" section: sales branch should use SalesHomeCard, not TodoCard/TaskList? Spec says sales role: metrics + left support tickets + right content demands + quick actions, no Todo/TaskList? Existing DashboardView shows role metrics then grid left TodoCard+TaskListCard, right maybe nothing except hidden quick actions. EP-01b2 says "在 DashboardView.vue 的销售分支里使用；其余角色的首页代码（EP-01a 已完成并合入）不要改动." Need integrate SalesHomeCard for sales. But must satisfy D1 sales home has support/content recent 5 and two buttons, no score/accept/settle. Existing tests currently expect sales todo/task list card true and quick-actions false. New spec tests in EP-01 sections: sales home renders two lists/buttons; sales no forbidden words; empty/error. Existing current spec first test expects sales `[data-testid="todo-card"]` and `[data-testid="task-list-card"]` exists. But per new spec 4.8 sales layout no TodoCard/TaskList? It says sales: metrics card + left support tickets + right content demands + quick actions, no realtime/team/accept. And 4.8 says SalesHomeCard includes both lists and quick buttons in one component? `左列「我提交的支持单」最近 5 条 + 右列「内容需求」最近 5 条 + 快捷操作（提交支持单、新建内容需求）`. Existing DashboardView still includes TodoCard/TaskList cards. To reconcile, likely should in sales branch render SalesHomeCard instead of current left/right content? But task says "在 DashboardView.vue 的销售分支里使用；其余角色首页代码不要改动." That implies sales branch should show SalesHomeCard, maybe alongside not TodoCard/TaskList? We need carefully preserve existing tests unless impossible? The provided existing spec has tests expecting sales todo/task-list exists; if we replace, those tests fail. But task says "验收标准 D3 已有用例不删" and "已有测试用例标题不得删除"; not necessarily assertions? But "保留现有...已有测试用例标题" and actually current spec is editable. We must not delete existing test titles. But can update tests? "已有测试用例名不得删除" Means keep existing titles. But if functionality changes due to task, can adjust assertions? It says "保留现有功能、权限可见性、data-testid和已有测试用例标题；改了按钮文字要在自查里列出." From prompt hard rules: "不删除或改名已有测试用例." So need keep existing test titles. But they can be updated to match new behavior? We need satisfy both old and new? Let's understand task scope. EP-01b2 specifically sales home supplement. The current DashboardView spec already has tests for sales with TodoCard and TaskListCard. The old test "工程师/经理/BOSS 渲染实时四层卡，销售不渲染" includes sales checks todo/task-list. New spec test "销售首页渲染两个列表与两个快捷按钮" etc. We can preserve existing test names, but adjust sales branch assertions within that existing test? It says existing test cases title not deleted. We can keep title and maybe update sales sub-assertions. But likely evaluator will run tests expecting new implementation. Need ensure all tests pass. We control spec. Should update spec to new behavior and include existing names.

Need inspect other components? SalesHomeCard new. Need determine data types and API. Use listSupportTickets and listContentDemands. Need display status labels. Need route paths /support/{id} /content/{id}. Need buttons /support/new /content/new. Need independent loading/error/empty. Need data-testids for test. We need write component and spec.

Need think about Vue template type checking. Avoid `role === 'sales_ops'` in template. In DashboardView script add isSalesOps computed. Use in template for class binding and any conditions. Current role computed itself inferred union string? It returns literals. `const isSalesOps = computed(() => role.value === 'sales_ops');` type boolean. Fine.

But note current template uses `:class="{ 'dashboard-grid--single': role === 'sales_ops' }"` and `v-if="role !== 'sales_ops'"`. Replace with isSalesOps.

Need integrate SalesHomeCard in sales branch. Existing left/right grid structure. Spec 4.8 layout: sales home card is perhaps one component filling grid. Could replace both left/right content for sales with SalesHomeCard. Existing DashboardView currently unconditionally renders TodoCard and TaskListCard for all roles; sales branch has `dashboard-grid--single`. Requirement D1 sales home has support/content recent 5 and two quick buttons, no score/accept/settle. It doesn't explicitly say remove Todo/TaskList. But SalesHomeCard itself contains lists and buttons. For sales branch, maybe render SalesHomeCard instead of Todo/TaskList? The current code already displays Todo/TaskList, which could show no forbidden words? TodoCard sales branch shows `data.tasks` from dashboard. dashboard APIs for sales may return empty tasks, but card "我待处理" is not forbidden. However new spec says sales page should include SalesHomeCard; doesn't say hide old cards. But "销售首页" content should be support/content. Better match spec: replace sales left/right area with SalesHomeCard, leaving metrics. But then existing tests expecting todo/task list for sales fail, we can update. Need evaluate what reviewer expects. Task says "销售首页有支持单与内容需求最近 5 条及两个快捷按钮，且无分数/验收/结算入口". If we keep TodoCard/TaskList, sales page still has no forbidden terms, and supports D1 if SalesHomeCard present. D1 doesn't say only. But spec specifically 4.8 layout says left support tickets right content demands quick actions, no Todo/TaskList. Since task says "严格按 docs/specs/EP-01.md 实现". So should not show TodoCard/TaskList for sales (except maybe TodoCard should show sales tasks? But no). Let's follow spec strictly: sales branch render metrics + SalesHomeCard (which handles two lists and buttons) instead of TodoCard/TaskList. But need keep unimplemented? We can implement.

Need also consider role metrics for sales: metrics includes supportTickets, pendingConfirm, contentDemands, pendingProcess, no forbidden. Fine.

Need build SalesHomeCard component with two independent lists.

Let's define component:

Props maybe none; data loaded internally. Use API listSupportTickets({ scope: 'mine', page:1, pageSize:5 }) and listContentDemands({ page:1, pageSize:5 }).

States for support and content:
- supportLoading, supportError, supportItems
- contentLoading, contentError, contentItems

loadSupport, loadContent. onMounted both.

Template:
<div class="sales-home" data-testid="sales-home-card">
  <div class="sales-home-grid">
    <el-card class="sales-panel" data-testid="sales-support-panel">
      header with "我提交的支持单" + maybe "提交支持单" button? But spec says quick buttons separate. Maybe header no button, empty includes button.
      Loading el-skeleton rows=3
      Error el-alert + retry
      Empty el-empty description "暂无支持单" with button "提交支持单" @click goNewSupport
      list: ul items each clickable @click goSupport(id), show ticketNo+title, status label, createdAt formatted.
    </el-card>
    <el-card class="sales-panel" data-testid="sales-content-panel">
      header "内容需求"
      loading/error/empty/list analog.
    </el-card>
  </div>
  <el-card class="sales-actions" data-testid="sales-quick-actions">
    header "快捷操作"
    grid buttons:
      <el-button type="primary" @click=goNewSupport>提交支持单</el-button> (only primary in this component; but page already has no new task primary; spec button rule one primary per region, okay).
      <el-button plain or default @click=goNewContent>新建内容需求</el-button>
    </el-card>
  </div>
</div>

But spec 4.8 says SalesHomeCard layout: left support list + right content list + quick buttons (submit support, new content). Could put two cards side by side, quick below maybe. Fine.

Need use CSS variables only. Mostly Element Plus classes and scoped CSS with var.

Need status labels. Support statuses mapping:
const SUPPORT_STATUS_LABEL: Record<SupportTicketStatus,string> = { pending_evaluation:'待评估', claimed:'已认领', processing:'处理中', pending_rd_acceptance:'待研发验收', pending_review:'待审核', closed:'已关闭', cancelled:'已取消' };
Content statuses:
draft:'草稿', submitted:'已提交', pooled:'已入池', rejected:'已驳回', withdrawn:'已撤回', claimed:'已认领', executing:'执行中', pending_review:'待审核', published:'已发布', confirmed:'已确认'.

formatCreatedAt same as formatSubmittedAt from TodoCard. Could use same function. Need no new formatter? Spec says use existing `formatSubmittedAt`. It is local in TodoCard, not exported. Can't import. We can define same function local in SalesHomeCard. It says "本任务继续使用这个函数，不新造时间格式化工具." But since function exists in TodoCard not shared, we can duplicate identical function? That is technically new function name but same. We'll name formatCreatedAt maybe same algorithm. Better define `function formatCreatedAt(value: string): string` with same logic. Could be concern? It's not a new "time formatting tool", just local formatting. Fine.

Need use router push not window.location. yes.

Need write spec for SalesHomeCard. Also update DashboardView.spec to mock support/content api, add tests. Existing DashboardView.spec mocks not support/content. Since DashboardView imports SalesHomeCard which imports api/list funcs, tests need mocks; otherwise real API? We can mock. Need add vi.mock('../api/support', ...), '../api/content'. Also maybe mock component? Better mock API. Need ensure existing tests unaffected.

DashboardView.spec current tests:
- first test sales expects todo/task-list exists. We may modify that to expect sales-home-card and lists. But title can stay.
- second sales no create main button visible.
- third manager/group leader.
- rest non-sales.

Need add new sales tests:
- sales home renders two lists/quick buttons
- sales home no forbidden text
- support empty
- content empty
- support error retry
- content error retry
Need check D3 says existing test titles no delete. We keep all current describe/it titles plus add new? We can add in dashboard spec. SalesHomeCard spec can have separate tests. But to avoid excessive duplicate? We can test component separately. However task asks SalesHomeCard.spec.ts. We can test component directly using mocks, and DashboardView tests for integration/sales visibility. Need ensure all pass.

Need pay attention to mocking details:
- In DashboardView spec, vi.mock('../api/dashboard') etc. But if SalesHomeCard imported before? We'll add `vi.mock('../api/support', () => ({ listSupportTickets: vi.fn() }))`, `vi.mock('../api/content', () => ({ listContentDemands: vi.fn() }))`.
- Import `listSupportTickets`, `listContentDemands` and use vi.mocked.

Need create data constants for support and content.

Potential issue: all tests instantiate DashboardView for sales with mocks not set? We need set defaults in beforeEach: mockedSupport.mockResolvedValue(empty) and mockedContent empty. For sales tests with data, override. Good.

Need careful with `settle()` helper and timers.

Need decide whether DashboardView sales branch should still render TodoCard/TaskList. We probably update to not. Let's design DashboardView template:

After RoleMetrics, if isSalesOps:
  <SalesHomeCard />
else:
  existing dashboard-grid with TodoCard/TaskList, right cards.
Could keep wrapping grid? In current structure there's `dashboard-grid` always. For sales, maybe render SalesHomeCard separated. This is "sales branch". Could use:
```
<template v-else-if="data">
  <RoleMetrics ... />
  <template v-if="isSalesOps">
    <SalesHomeCard />
  </template>
  <template v-else>
    <div class="dashboard-grid">
      ... existing
    </div>
  </template>
</template>
```
This keeps non-sales unchanged except class binding `isSalesOps` not needed if branch. But existing tests for non-sales still pass. Remove class `dashboard-grid--single` perhaps unused. Could keep but no effect. We might remove or leave? Non-sales never has class. Style can keep. But no need. To minimize changes, keep style but class no longer used. That's okay.

Need ensure sales template no `role === 'sales_ops'`. We use isSalesOps. We may still use `role` prop passed to RoleMetrics. RoleMetrics expects string. `role` value union acceptable? It currently works. They said don't annotate role. Fine.

Need ensure `roleDescription` for sales still. `canCreateTask` false for sales no permission. Existing tests. good.

Need add sales quick card; SalesHomeCard includes buttons. Existing DashboardView non-sales QuickActions hidden for sales. We will not render non-sales grid for sales, so QuickActions not shown anyway.

Now SalesHomeCard component details.

Let's write code:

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

const supportItems = ref<SupportTicket[]>([]);
const supportLoading = ref(true);
const supportError = ref(false);
...
const SUPPORT_STATUS_LABEL: Record<SupportTicketStatus, string> = {...};
const CONTENT_STATUS_LABEL: Record<ContentDemandStatus, string> = {...};

function formatCreatedAt(value: string): string { ... }

async function loadSupport(): Promise<void> { ... }
async function loadContent(): Promise<void> { ... }

function goSupport(id: string): void { void router.push(`/support/${id}`); }
function goContent(id: number): void { void router.push(`/content/${id}`); }
function goNewSupport(): void { void router.push('/support/new'); }
function goNewContent(): void { void router.push('/content/new'); }

onMounted(() => {
  void loadSupport();
  void loadContent();
});
</script>
```

In catch, use bool. Could capture ApiError? We just show error. Spec says error with retry. Fine.

Template with `el-skeleton`. Need maybe `el-card` background, border, radius. Use CSS vars.

For status text, use span tag maybe no el-tag. Fine.

For row click, use `li` with `@click` and `role="link"`? Not necessary but accessibility. Maybe `button` for each row? Better use `<li><button class="sales-row-button" ...>`. This ensures keyboard focus. But existing rows are list items. For a11y, use button. Could create `button` inside `li`. We'll do:
```
<ul class="sales-list">
  <li v-for="ticket in supportItems" :key="ticket.id" class="sales-list-item">
    <button type="button" class="sales-row-button" @click="goSupport(ticket.id)">
      <span class="sales-row-no">{{ ticket.ticketNo }}</span>
      <span class="sales-row-title">{{ ticket.title }}</span>
      <span class="sales-row-meta">
        {{ SUPPORT_STATUS_LABEL[ticket.status] ?? ticket.status }} · {{ formatCreatedAt(ticket.createdAt) }}
      </span>
    </button>
  </li>
</ul>
```
CSS: button width 100%, text left, background/border etc. Need focus-visible outline.

Alternatively use Element Plus `el-button` plain? But row content complex. Use native button.

Need data-testid for tests perhaps:
- support panel `data-testid="sales-support-panel"`
- content panel `data-testid="sales-content-panel"`
- support error retry `data-testid="support-retry-button"`? Could locate by text but have duplicate retry. Better add testid. But not required. We can use text. For robust, add `data-testid="support-retry"` and `data-testid="content-retry"`. But task says preserve data-testid existing; new okay.

Need quick buttons: `data-testid="sales-support-create"`, `data-testid="sales-content-create"`. For empty states, buttons same IDs likely. But if both quick and empty button same testid duplicate; careful. Tests can use `findAll` or specific. We can give quick button classes. Maybe no duplicate testids. Use:
- quick card `data-testid="sales-quick-actions"` with buttons class `sales-quick-button`.
- empty support button `data-testid="empty-support-create"`; instance in empty state.
- empty content button `data-testid="empty-content-create"`.
- retry buttons `data-testid="support-retry"`, `content-retry`.

But in tests we need assert text "提交支持单" exists. If both quick and empty not simultaneously? When empty, quick button still there and empty also "提交支持单". Duplicate text fine `text()` contains.

Need no hardcoded colors. We use var. Dot maybe not needed for sales status. Could just text.

Need ensure SalesHomeCard spec mocks router properly. Use `vi.mock('vue-router', () => ({ useRouter: () => ({ push: pushMock }) }))`. Similar hoisted. Also mock APIs.

Need test component with ElementPlus. Mount with global plugins [ElementPlus]. Then flushPromises.

SalesHomeCard spec cases:
1. 渲染最近5条支持单与内容需求以及两个快捷按钮. Mock both with data arrays. Assert text includes titles, "我提交的支持单","内容需求","提交支持单","新建内容需求"; maybe API called params.
2. 支持单列表为空显示空状态与新建按钮: mock support empty, content maybe empty too or data. Assert "暂无支持单" and button in panel.
3. 内容需求列表为空显示空状态与新建按钮.
4. 支持单加载失败显示错误与重试; click retry calls again and shows data.
5. 内容需求加载失败显示错误与重试...
Could also test click row push. Not required but okay.

Need ensure spec doesn't use any.

Potential issue: In SalesHomeCard spec, if mock module paths relative. The component is `apps/web/src/components/dashboard/SalesHomeCard.vue`, spec `SalesHomeCard.spec.ts` same dir. Use:
```
vi.mock('../../api/support', () => ({ listSupportTickets: vi.fn() }));
vi.mock('../../api/content', () => ({ listContentDemands: vi.fn() }));
```
Wait from components/dashboard/SalesHomeCard.spec.ts to src/api/support? Path is `../../api/support` (dashboard -> components -> src). Yes current DashboardView.spec uses `../api/dashboard` because from views. SalesHomeCard.spec from components/dashboard: `../../api/support` is correct? Directory: apps/web/src/components/dashboard -> to apps/web/src/api: `../../api/support` yes (dashboard/.. => components, ../.. => src). Good.

But component imports `../../api/support` too. fine.

Need mock `vue-router` with pushMock.

Need possibly ElementPlus icons? SalesHomeCard doesn't import icons, so fine.

Now DashboardView.spec changes more significant.

Let's design modified DashboardView.spec.

Current import list: add before component import? vi.mock hoisted anyway. We can add in the existing `vi.mock` section.

At top:
```
const { pushMock } = vi.hoisted(...)
vi.mock('vue-router', ...)
vi.mock('../api/dashboard', ...)
vi.mock('../api/points', ...)
vi.mock('../components/acceptance/acceptanceApi', ...)
vi.mock('../api/support', () => ({ listSupportTickets: vi.fn() }));
vi.mock('../api/content', () => ({ listContentDemands: vi.fn() }));
...
import DashboardView...
import { getDashboard }...
import { getMyPoints }...
import { getQueue }...
import { listSupportTickets } from '../api/support';
import { listContentDemands } from '../api/content';
...
const mockedSupport = vi.mocked(listSupportTickets);
const mockedContent = vi.mocked(listContentDemands);
```

Define constants:
```
const SUPPORT_ITEMS = [
 { id:'1', ticketNo:'S-1', title:'支持单1', customer:'客户', model:null, fwVersion:null, issue:'', repro:null, expectedAt:null, contact:null, priority:'P1', tier:'S1', status:'pending_evaluation', submitterName:'何晓琳', createdAt:'2026-12-12T08:00:00.000Z', updatedAt:'...' },
...
] maybe need full fields matching SupportTicket. Type? We can define const object not strictly typed and vi.mocked mockResolvedValue accepts unknown? Type may complain because vi.mocked function expects Promise<SupportTicketListResponse>, and mockResolvedValue argument type maybe inferred. We can type as `import type { SupportTicketListResponse }` or simply use `mockResolvedValue({ items: SUPPORT_TICKETS, page:1, pageSize:5, total:1 })`. The function is mocked typed, TypeScript may check argument assignable. We can create full objects. Better import types? We can use `const SUPPORT_RESPONSE = { items: [...] as SupportTicket[] ... }`. But need avoid any. Use `satisfies SupportTicketListResponse`? But then need exact type.

Maybe define minimal with type as `SupportTicketListResponse`. But constants at top can import type. Already can import `type SupportTicketListResponse` from api/support. But module is mocked, still types available from real file? vi.mock doesn't affect type import. Good. Same for content. Add type imports.

Example:
```
const SUPPORT_TICKETS: SupportTicketListResponse['items'] = [
  {
    id: '1',
    ticketNo: 'S-001',
    title: '支持单标题',
    customer: '客户A',
    model: null,
    fwVersion: null,
    issue: '问题',
    repro: null,
    expectedAt: null,
    contact: null,
    priority: 'P1',
    tier: 'S1',
    status: 'pending_evaluation',
    submitterName: '何晓琳',
    createdAt: '2026-12-12T08:00:00.000Z',
    updatedAt: '2026-12-12T08:00:00.000Z',
  },
];
```
Need all required fields? SupportTicket type has many non-optional. Yes must include all. Could minimize but type requires. In object, `tierStatus` optional, etc. Good.

Could use only 1-2 items. But spec says recent 5; test can verify 5 maybe. We'll create 5 items? It's okay. But maybe verbose. We can use `Array.from({ length: 5 }, (_, index) => ({...}))` but then status type inferred string not literal. Not required. But simple 2 items enough for test? D1 says recent 5. We can test pageSize passed and list length? Better component itself requests pageSize 5, not necessarily returns 5. But we can make 2 items for test. Test can assert list length 2. Fine.

But requirement D1 "有支持单与内容需求最近 5 条" means capability. We'll test API called with pageSize 5. component requests. Good.

Need add before each defaults:
```
mockedSupport.mockResolvedValue({ items: [], page:1, pageSize:5, total:0 });
mockedContent.mockResolvedValue({ items: [], page:1, pageSize:5, total:0 });
```
But in existing first test, sales branch now SalesHomeCard; empty states will show "暂无支持单"/"暂无内容需求", and maybe sales.text contains no forbidden. Fine. But existing first test currently expects sales text contains '我的支持单' from metrics. Our SALES_DATA metrics include `我的支持单` etc. SalesHomeCard header "我提交的支持单" not "我的支持单". First test expects `sales.text()).toContain('我的支持单')`, from RoleMetrics yes still present. Good.
It also expects sales find todo-card true/task-list-card true. We now should update to expect sales-home-card and no todo/task-list. But this is in existing test. We can change those four lines:
```
expect(sales.find('[data-testid="sales-home-card"]').exists()).toBe(true);
expect(sales.find('[data-testid="todo-card"]').exists()).toBe(false);
expect(sales.find('[data-testid="task-list-card"]').exists()).toBe(false);
expect(sales.find('.quick-actions').exists()).toBe(false);
```
But QuickActions class no longer rendered; fine.

Second test sales no create task button still.

Need add new sales describe tests. Could add after existing `dashboard roles` or new describe. Use same mountAs.

Important: `mountAs` returns mount before async load; SalesHomeCard onMounted triggers API. We need await settle after mount.

Add:
```
describe('sales home card', () => {
  it('销售首页渲染两个列表与两个快捷按钮', async () => { ... })
...
});
```
Mock `mockedDashboard.mockResolvedValue(SALES_DATA)`; support/content with data.
Assert `wrapper.text()` contains "我提交的支持单", "内容需求", "提交支持单", "新建内容需求"; API called with `{ scope: 'mine', page: 1, pageSize: 5 }` for support, `{ page: 1, pageSize: 5 }` for content.
Also assert no todo/task? maybe.

No forbidden text test:
Sales dashboard data SALES_DATA includes labels "我的支持单", "待确认", "我的内容需求", "待处理", no forbidden. SalesHomeCard no forbidden. Assert not contain "积分","验收","结算". But note "待验收"? no, support statuses label "待研发验收" includes 验收! Oops sales home support status may display "待研发验收" (pending_rd_acceptance) which contains "验收" and violates "销售角色任何位置不得出现「积分」「验收」「结算」字样." This is important! D1/DoD says sales home no score/acceptance/settlement. Spec explicitly says sales page must not contain "积分","验收","结算". But support status "待研发验收" includes "验收". If we display support status labels with "待研发验收", test fails. Need map support status for sales home maybe "待研发审核"? But status code pending_rd_acceptance means pending RD acceptance. However sales page shouldn't show "验收". Existing system role sales? In support context "验收" might be forbidden token. The requirement says no. Need choose support status label that doesn't include forbidden word: map `pending_rd_acceptance: '待研发确认'` or `'研发确认中'`? Better avoid. For display, map:
- pending_evaluation: '待评估'
- claimed: '已认领'
- processing: '处理中'
- pending_rd_acceptance: '待研发确认'
- pending_review: '待审核'
- closed: '已关闭'
- cancelled: '已取消'
This avoids 验收. Ensure no "验收". Content statuses no forbidden. Quick text no forbidden.

Need also report status mapping not hardcoded. good.

But if test data uses status pending_rd_acceptance and expects text, no forbidden. We'll set to pending_evaluation anyway maybe.

Need ensure SalesHomeCard spec no forbidden too maybe.

Now content and support empty error test in DashboardView.
`mockedSupport.mockResolvedValue({ items: [],...})` and `mockedContent` maybe empty.
Assert `wrapper.text()).toContain('暂无支持单')` and button text. But there are quick button and empty button both "提交支持单". Fine.
Content similarly.

Error test:
```
mockedSupport.mockRejectedValueOnce(new Error('网络错误')).mockResolvedValueOnce({...});
...
expect(wrapper.text()).toContain('支持单列表加载失败');
const retry = wrapper.findAll('button').find(... includes '重试'); // but there may be error only on support panel; content empty? separate. Need click support retry using testid.
await retry?.trigger('click'); await settle();
expect(mockedSupport).toHaveBeenCalledTimes(2);
expect(wrapper.text()).toContain('S-...')
```
Need ensure retry button visible. Could use `wrapper.find('[data-testid="support-retry"]')`. Simpler and robust. We'll add data-testid.

Need same content.

Need maybe set other API mock state. If support error but content empty, content shows empty. fine.

Now SalesHomeCard spec tests can be more focused.

Potential issue with Element Plus `el-card` in jsdom: works with plugin.

Potential issue with `el-skeleton` maybe cause timers? The settle helper handles.

Potential issue with `new Date()` in DashboardView tests greeting uses fake timers. SalesHomeCard uses Intl formatting but no setSystemTime; fine. But in spec with fake timers in greeting tests, SalesHomeCard not mounted? It may run for engineer, SalesHomeCard not rendered, so no effects. If sales tests with fake timers? none.

Potential issue with `vi.clearAllMocks()` in beforeEach clears mock return? We set defaults after clear. Good.

Need ensure all existing tests still pass with new default mocks. For non-sales, SalesHomeCard isn't mounted, so no support/content calls. But mocked functions defined. good.

Need update DashboardView.vue script import SalesHomeCard. In template, ensure no role === sales. Let's rewrite DashboardView accordingly.

Detailed DashboardView.vue changes:
- import SalesHomeCard after QuickActions maybe.
- Add `const isSalesOps = computed(() => role.value === 'sales_ops');` after role or before descriptions. Must place before template and maybe before roleDescription? Could define after role.
- Keep existing computed maybe `canReviewAcceptance` uses role.value !== 'sales_ops'; that's script, okay not template typecheck. They said template only. Could use isSalesOps there? Not necessary. But for consistency maybe compute after isSalesOps? `const canReviewAcceptance = computed(() => !isSalesOps.value && hasPermission('acceptance.review'));`? But currently role computed declared later? Actually role defined before canReviewAcceptance. Could use isSalesOps after role. The instruction says "模板里一律用 isSalesOps / !isSalesOps ... 不要在模板里用 role 与 'sales_ops' 比较". Script can still use role. But clean. We'll add isSalesOps after role computed.

- Template:
```
<template v-else-if="data">
  <RoleMetrics ... />
  <SalesHomeCard v-if="isSalesOps" />
  <div v-else class="dashboard-grid">
    ...
    <template v-if="!isSalesOps"> maybe not needed because already v-else. But inside right there is `v-if="role !== 'sales_ops'"` for QuickActions. Replace with `v-if="!isSalesOps"` to avoid template comparison. Use `!isSalesOps`.
  </div>
</template>
```
Need ensure no `role === 'sales_ops'` in template at all. We can replace all.

This removes sales todo/task list. Non-sales unchanged except `QuickActionsCard` condition `!isSalesOps` (always true in v-else, but okay). Could remove condition? Not necessary. Could leave `v-if="!isSalesOps"` though branch v-else already ensures. But existing test maybe query quick-actions. Fine.
- The `dashboard-grid--single` class no longer used. We can remove class binding from div and associated CSS? Could keep style harmless. But template not using class. It's okay to keep CSS classes unused (no lint issue likely). But maybe style lint no-unused? Vue SFC style scoped no no-unused. fine.
- Do we need `dashboard-grid--single` style? leave. But no use.

Need ensure non-sales still renders left/right. yes.

Now SalesHomeCard.vue create.

Need ensure imports paths correct from components/dashboard to api: `../../api/support`. yes.

Potential TypeScript issue with status labels typed as `Record<SupportTicketStatus, string>` all keys. Use all. Fine.

Potential issue with `ContentDemandStatus` type includes many. Use all.

Potential issue with `ref<SupportTicket[]>([])` and assigning `result.items` type. Fine.

Potential issue with `result = await listSupportTickets({ scope: 'mine', page: 1, pageSize: 5 });` type inference `SupportTicketListResponse`.

Potential issue with `error` in catch unused? We don't use variable; use `catch {` to avoid no-unused. Fine.

Potential issue with `onMounted(() => { void loadSupport(); void loadContent(); });` good.

Need no `ElMessage` since success not needed. No error toast.

Now tests.

Let's draft DashboardView.spec with modifications. Need import types for support/content maybe. We can add to vi.mock section.

Current top:
```
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import type { Pinia } from 'pinia';
import type { RoleCode } from '@rdw/shared';
import ElementPlus from 'element-plus';
```
Then hoisted.

Need add type imports later after imports:
```
import type { SupportTicketListResponse } from '../api/support';
import type { ContentDemandListResponse } from '../api/content';
```
But if imported from mocked module, type-only okay. We can add after real imports:
```
import { listSupportTickets } from '../api/support';
import type { SupportTicketListResponse } from '../api/support';
```
Actually we need only function named import. For type, use `import type`. Good.

Where define const? After mock declarations perhaps. Could define before `mockAs`. We need consts used in beforeEach and tests. Let's integrate.

Let's write full file mentally.

But before that, think about existing test "销售指标卡过滤积分相关" uses SALES_DATA and `metrics.text()).not.toContain('分')`; our new SalesHomeCard may contain "内容需求" etc no 分, okay. But sales RoleMetrics uses data SALES_DATA labels no 分. good.

Now issue with existing test "工程师/经理/BOSS 渲染实时四层卡，销售不渲染" loops roles and unmounts. After loop, sets mockedDashboard to SALES_DATA and mount sales. Our updated sales assertions check sales-home-card. Fine. But because before each default mockedSupport and content empty, sales page will show empty panels. No forbidden. Fine.

Need ensure `payload` to `listSupportTickets` in component is `{ scope: 'mine', page: 1, pageSize: 5 }`. In test, `expect(mockedSupport).toHaveBeenCalledWith({ scope: 'mine', page: 1, pageSize: 5 });` good.

Now SalesHomeCard.spec. Let's design with mock.

```
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import ElementPlus from 'element-plus';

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

function supportItem(overrides = {}) { ... }
```
Need avoid any. Could define full constants typed. Simpler:
```
const SUPPORT_ITEMS = [ ... ];
const CONTENT_ITEMS = [ ... ];
```
But functions typed need match. We'll define `const SUPPORT_RESPONSE = { items: SUPPORT_ITEMS, page:1, pageSize:5, total:1 };` but if SUPPORT_ITEMS inferred with status string not literal, mockResolvedValue might complain because item status should be SupportTicketStatus. Better annotate `const SUPPORT_ITEMS: SupportTicketListResponse['items'] = [...]`. Type import. Similar content.
Add:
```
import type { SupportTicketListResponse } from '../../api/support';
import type { ContentDemandListResponse } from '../../api/content';
```

Then default responses.

Mount helper:
```
function mountCard() {
  return mount(SalesHomeCard, { global: { plugins: [ElementPlus] } });
}
async function settle() { for up to 20 flush... }
```

BeforeEach:
```
vi.clearAllMocks();
pushMock.mockReset();
mockedSupport.mockResolvedValue({ items: [], page:1, pageSize:5, total:0 });
mockedContent.mockResolvedValue({ items: [], page:1, pageSize:5, total:0 });
```
afterEach maybe no timers.

Tests:
- `渲染支持单与内容需求最近 5 条及两个快捷按钮`: set support with item, content. mount, settle. Expect text contains headers, titles, buttons. Expect API called with pageSize5/scope etc.
- `支持单列表为空时显示空状态与新建按钮`: support empty, content maybe one. Assert `暂无支持单` and find `[data-testid="empty-support-create"]`.
- `内容需求列表为空时显示空状态与新建按钮`
- `支持单加载失败显示错误与重试，点击重试重新请求`: use mockRejectedValueOnce / mockResolvedValueOnce. After mount, assert error text / `support-retry` exists. click, settle, expect calls 2 and title visible.
- `内容需求加载失败...`.
- Maybe `点击支持单行跳转支持单详情`: data one, click `[data-testid="support-row-1"]`? We can add data-testid per row using id. But not required. Could assert push. But good. Not necessary.

Need ensure tests in SalesHomeCard.spec not using fake timers.

Potential issue with `mockResolvedValue` before each and then `mockRejectedValueOnce` in test: after `beforeEach` sets default, `mockRejectedValueOnce` queued before default? In Vitest, if you call `mockRejectedValueOnce` after `mockResolvedValue`, one-time overrides first, then existing resolved for second. Good.

Now update DashboardView.vue spec with new sales tests. Maybe we don't need SalesHomeCard spec to duplicate all; but required file can have. Good.

Need ensure no forbidden "验收" in support status labels anywhere. SalesHomeCard status label mapping `pending_rd_acceptance: '待研发确认'`. Also maybe support ticket tier status? We don't show. Good.

What about content status label `pending_review: '待审核'`, no forbidden.

Now think about `DashboardView.vue` template typecheck TS2367 with `isSalesOps`. We must not use role comparison. We'll rewrite template.

Let's craft DashboardView.vue complete file. We can largely reuse current with modifications.

Current script import:
```
import SalesHomeCard from '../components/dashboard/SalesHomeCard.vue';
```
Add after QuickActions maybe.

Add `const isSalesOps = computed(() => role.value === 'sales_ops');` after role computed. But note `role` computed defined after `canCreateTask` and before `canViewPoints`. We'll insert after role before canViewPoints:
```
const isSalesOps = computed(() => role.value === 'sales_ops');
```
No type issue. Could use isSalesOps in roleDescription etc? roleDescription currently uses role.value. Fine.

Need update template:
```
<template v-else-if="data">
  <RoleMetrics :metrics="data.metrics" :role="role" :loading="false" />

  <SalesHomeCard v-if="isSalesOps" />

  <div v-else class="dashboard-grid">
    <div class="dashboard-left"> ...
    <div class="dashboard-right">
      <template v-if="showRealtime">...</template>
      <template v-if="showTeamProgress">...</template>
      <template v-if="!isSalesOps">
        <QuickActionsCard .../>
      </template>
    </div>
  </div>
</template>
```
Since v-else ensures !isSalesOps, inner `v-if="!isSalesOps"` redundant but okay. Could remove inner template to simplify:
```
<QuickActionsCard :role="role" ... />
```
But we must ensure no template comparison. Removing is fine. But existing DOM/tests? Non-sales branch all. We'll remove conditional inside since branch already non-sales. But maybe if future? okay. Yet current code had conditional. We can retain `v-if="!isSalesOps"` to be safe and no comparison. Fine.

Do we need wrap `SalesHomeCard` in grid? It has own layout. Fine.

Remove `:class="{ 'dashboard-grid--single': role === 'sales_ops' }"`.

No other role comparisons in template: `v-if="canCreateTask"`, `v-if="loading"`, etc. `showRealtime` etc computed in script. Good.

Now important: `role` prop to RoleMetrics is computed ref of union type. In template, `:role="role"` might infer `ComputedRef<string>`? Current works. They said keep role inference. no issue.

Now SalesHomeCard component code details.

We must ensure `el-card` header slots maybe. We'll use `#header`.

For support list, maybe show `status` and `createdAt`. We can layout:
```
<span class="sales-row-main">
  <span class="sales-row-no">{{ ticket.ticketNo }}</span>
  <span class="sales-row-title">{{ ticket.title }}</span>
</span>
<span class="sales-row-meta">
  {{ supportStatusLabel(ticket.status) }} · {{ formatCreatedAt(ticket.createdAt) }}
</span>
```
CSS flex column. The button can still be full width flex justify-between maybe.

Let's define:
```
<button type="button" class="sales-row-button" @click="goSupport(ticket.id)">
  <span class="sales-row-head">
    <span class="sales-row-no">{{ ticket.ticketNo }}</span>
    <span class="sales-row-title">{{ ticket.title }}</span>
  </span>
  <span class="sales-row-meta">{{ ... }}</span>
</button>
```
This shows no/status/title/meta.

For content same.

Quick actions card:
```
<el-card class="sales-actions" shadow="never" data-testid="sales-quick-actions">
  <template #header>快捷操作</template>
  <div class="sales-quick-grid">
    <el-button type="primary" class="sales-quick-button" @click="goNewSupport">提交支持单</el-button>
    <el-button plain class="sales-quick-button" @click="goNewContent">新建内容需求</el-button>
  </div>
</el-card>
```
Spec says two quick buttons. "一个区域只有一个 type='primary' 主按钮" yes support is primary, content plain.

Need maybe empty state button in support panel:
```
<el-empty v-else-if="supportItems.length === 0" description="暂无支持单">
  <el-button data-testid="empty-support-create" link type="primary" @click="goNewSupport">提交支持单</el-button>
</el-empty>
```
Older spec says empty give next step button. Good. For content: button text "新建内容需求". Good.

Error:
```
<template v-else-if="supportError">
  <el-alert ... class="sales-error">
    <template #title>支持单列表加载失败</template>
  </el-alert>
  <el-button data-testid="support-retry" size="small" link type="primary" @click="loadSupport">重试</el-button>
</template>
```
Need ensure `v-else-if` attached to element after `v-if="supportLoading"`. Structure:
```
<div v-if="supportLoading">...</div>
<template v-else-if="supportError">...</template>
<el-empty v-else-if="supportItems.length === 0">...</el-empty>
<ul v-else>...</ul>
```
Works.

Could use `el-skeleton` directly not wrapped.

CSS:
```
.sales-home {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.sales-lists {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 12px;
  align-items: start;
}
.sales-panel, .sales-actions { background: var(--surface); border: 1px solid var(--border); border-radius: var(--r-lg); }
.sales-list { list-style:none; display:flex; flex-direction:column; gap:8px; margin:0; padding:0; }
.sales-list-item { margin:0; padding:0; }
.sales-row-button {
  display:flex; align-items:center; justify-content:space-between; gap:10px;
  width:100%; padding:9px 10px; border:1px solid var(--border); border-radius: var(--r-md);
  background: var(--surface); color: var(--fg); text-align:left; cursor:pointer;
}
.sales-row-button:hover { border-color: var(--accent-border); }
.sales-row-button:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.sales-row-head { display:flex; min-width:0; gap:8px; align-items: baseline; }
.sales-row-no { flex:none; color: var(--muted); font-variant-numeric: tabular-nums; font-size:12px; }
.sales-row-title { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-size:12.5px; font-weight:550; }
.sales-row-meta { flex:none; font-size:11px; color:var(--muted); white-space:nowrap; }
.sales-quick-grid { display:grid; grid-template-columns:1fr 1fr; gap:8px; }
@media (max-width: 1100px) { .sales-lists { grid-template-columns: 1fr; } }
```
This uses only CSS vars. No hardcoded.

Need note el-card header may have padding. Fine.

Now SalesHomeCard tests need handle CSS no issue.

Potential issue with `SupportTicketStatus` label Record: `pending_rd_acceptance` key fine. `SupportTicketTier` not used.

Now let's think about type checks in SalesHomeCard for `formatCreatedAt`:
```
function formatCreatedAt(value: string): string {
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
```
This is same. Fine.

Now DashboardView spec needs be fully written. Let's plan in detail to avoid TypeScript/impl issues.

Let's write modified `DashboardView.spec.ts` exactly.

Potential problem: The existing spec has `const DASHBOARD_DATA = { metrics: [...], tasks: [] };` with inferred `value: number` etc. Fine.

Add `const SUPPORT_ITEM` etc. Let's define after `QUEUE_DATA`:

```
const SUPPORT_ITEM: SupportTicketListResponse['items'][number] = { ... };
const SUPPORT_LIST_RESPONSE: SupportTicketListResponse = { items: [SUPPORT_ITEM], page: 1, pageSize: 5, total: 1 };
const CONTENT_ITEM: ContentDemandListResponse['items'][number] = { ... };
const CONTENT_LIST_RESPONSE: ContentDemandListResponse = { items: [CONTENT_ITEM], page: 1, pageSize: 5, total: 1 };
```
Need import type after imports. But note `SupportTicketListResponse` type is in api/support; `ContentDemandListResponse` in api/content. Add:
```
import type { SupportTicketListResponse } from '../api/support';
import type { ContentDemandListResponse } from '../api/content';
```
Since vi.mock earlier? Import after vi.mock is fine for type; but type imports not affected by hoisted mock. We can place with other imports after `import { getQueue }...`.

Need ensure object fields all required:
For support:
```
{
 id:'1',
 ticketNo:'S-001',
 title:'支持单标题',
 customer:'客户A',
 model:null,
 fwVersion:null,
 issue:'问题描述',
 repro:null,
 expectedAt:null,
 contact:null,
 priority:'P2',
 tier:'S1',
 status:'pending_evaluation',
 submitterName:'何晓琳',
 createdAt:'2026-12-12T08:00:00.000Z',
 updatedAt:'2026-12-12T08:00:00.000Z',
}
```
`SupportTicket` type has no `isInternal`/`isDuplicate` required; they are optional. Good. `submitterName` required string. yes.

Content:
```
{
 id: 1,
 demandNo:'C-001',
 title:'内容需求标题',
 audience: '行业用户',
 expectedAt: '2026-12-25',
 kind: 'ARTICLE',
 refs: [],
 format: '公众号文章',
 submitterId: 1,
 status:'submitted',
 reviewerId:null,
 claimerId:null,
 taskId:null,
 reviewResult:null,
 reviewReason:null,
 createdAt:'2026-12-12T08:00:00.000Z',
 updatedAt:'2026-12-12T08:00:00.000Z',
}
```
All required. Good.

Need `SupportTicketListResponse['items'][number]` might be type okay.

Mock declarations:
```
const mockedSupport = vi.mocked(listSupportTickets);
const mockedContent = vi.mocked(listContentDemands);
```
after imports.

BeforeEach add:
```
mockedSupport.mockResolvedValue({ items: [], page: 1, pageSize: 5, total: 0 });
mockedContent.mockResolvedValue({ items: [], page: 1, pageSize: 5, total: 0 });
```
Must ensure after `vi.clearAllMocks()`.

Now update first test sales assertions. Here not to break other loops. For sales at end currently:
```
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
```
Change bottom:
```
expect(sales.find('[data-testid="sales-home-card"]').exists()).toBe(true);
expect(sales.find('[data-testid="todo-card"]').exists()).toBe(false);
expect(sales.find('[data-testid="task-list-card"]').exists()).toBe(false);
expect(sales.find('.quick-actions').exists()).toBe(false);
```
Maybe also assert text contains '我提交的支持单' and '内容需求'? Could be new tests. Fine.

Add new describe after `dashboard roles`.

```
describe('sales home card', () => {
  it('销售首页渲染两个列表与两个快捷按钮', async () => { ... });
  it('销售首页不含积分、验收、结算字样', async () => { ... });
  it('销售首页支持单列表为空时显示空状态与新建按钮', async () => { ... });
  it('销售首页内容需求列表为空时显示空状态与新建按钮', async () => { ... });
  it('销售首页支持单列表加载失败显示错误与重试按钮，点击重试再次请求', async () => { ... });
  it('销售首页内容需求列表加载失败显示错误与重试按钮，点击重试再次请求', async () => { ... });
});
```
The task requires these exact test cases. Good.

For test 1:
```
mockedDashboard.mockResolvedValue(SALES_DATA);
mockedSupport.mockResolvedValue(SUPPORT_LIST_RESPONSE);
mockedContent.mockResolvedValue(CONTENT_LIST_RESPONSE);
const wrapper = mountAs(['sales_ops'], ['workbench.view']);
await settle();
expect(wrapper.text()).toContain('我提交的支持单');
expect(wrapper.text()).toContain('内容需求');
expect(wrapper.text()).toContain('提交支持单');
expect(wrapper.text()).toContain('新建内容需求');
expect(wrapper.find('[data-testid="sales-support-panel"]').exists()).toBe(true);
expect(wrapper.find('[data-testid="sales-content-panel"]').exists()).toBe(true);
expect(mockedSupport).toHaveBeenCalledWith({ scope: 'mine', page: 1, pageSize: 5 });
expect(mockedContent).toHaveBeenCalledWith({ page: 1, pageSize: 5 });
```
But `wrapper.text()` may contain "我的内容需求" (metric) and "内容需求"; yes. No issue. But "提交支持单" appears quick and maybe no support row (no). Good.
Need perhaps `await settle()` enough.

Test no forbidden:
```
mockedSupport.mockResolvedValue(SUPPORT_LIST_RESPONSE); // include status maybe pending_evaluation no
mockedContent.mockResolvedValue(CONTENT_LIST_RESPONSE);
...
expect(wrapper.text()).not.toContain('积分');
expect(wrapper.text()).not.toContain('验收');
expect(wrapper.text()).not.toContain('结算');
```
But if support status label "待评估" no forbidden. good.

Empty support:
```
mockedSupport.mockResolvedValue({ items: [], page:1, pageSize:5, total:0 });
mockedContent.mockResolvedValue(CONTENT_LIST_RESPONSE);
...
expect(wrapper.text()).toContain('暂无支持单');
expect(wrapper.find('[data-testid="empty-support-create"]').exists()).toBe(true);
```
Content empty analog.

Error support:
```
mockedSupport
  .mockRejectedValueOnce(new Error('网络错误'))
  .mockResolvedValueOnce(SUPPORT_LIST_RESPONSE);
mockedContent.mockResolvedValue({ items: [], page:1, pageSize:5, total:0 });
...
expect(wrapper.text()).toContain('支持单列表加载失败');
const retry = wrapper.find('[data-testid="support-retry"]');
expect(retry.exists()).toBe(true);
await retry.trigger('click');
await settle();
expect(mockedSupport).toHaveBeenCalledTimes(2);
expect(wrapper.text()).toContain('支持单标题');
expect(wrapper.text()).not.toContain('支持单列表加载失败');
```
Content analog.

Need maybe in error test `mockedSupport` initial calls count? Component onMounted loadSupport once. Good.

Now existing tests `sales看不到新建任务主按钮` etc unaffected: support/content default empty. SalesHomeCard rendered. The manager/multi role tests don't render SalesHomeCard. fine.

Potential issue with `'销售指标卡过滤积分相关'` test: it mounts sales with `SALES_DATA` and default support/content empty. SalesHomeCard shows "暂无支持单" etc. Test metrics.text only from role-metrics `wrapper.find('[data-testid="role-metrics"]')`, no impact. good.

Now SalesHomeCard.spec file.

Need create full file with no any. Let's write.

Imports:
```
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import ElementPlus from 'element-plus';
import type { SupportTicketListResponse } from '../../api/support';
import type { ContentDemandListResponse } from '../../api/content';
```
But vi.mock must be before? In Vitest, vi.mock is hoisted even if after imports, but type imports okay. For consistency: declare mocks before importing component/api? We'll do mocks after standard imports? Current pattern: imports from vitest then mock then import component. Type imports can be later. Let's do:
```
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import ElementPlus from 'element-plus';

const { pushMock } = vi.hoisted(() => ({ pushMock: vi.fn() }));

vi.mock('vue-router', () => ({ useRouter: () => ({ push: pushMock }) }));
vi.mock('../../api/support', () => ({ listSupportTickets: vi.fn() }));
vi.mock('../../api/content', () => ({ listContentDemands: vi.fn() }));

import SalesHomeCard from './SalesHomeCard.vue';
import { listSupportTickets } from '../../api/support';
import { listContentDemands } from '../../api/content';
import type { SupportTicketListResponse } from '../../api/support';
import type { ContentDemandListResponse } from '../../api/content';
```
Will Vitest allow type import after mocked? yes. But type import from actual module maybe fine.

Define constants:
```
const SUPPORT_ITEM: SupportTicketListResponse['items'][number] = {...};
const CONTENT_ITEM: ContentDemandListResponse['items'][number] = {...};
```
Maybe content `refs` must be string[]; yes.

Mount helper:
```
function mountCard() {
  return mount(SalesHomeCard, {
    global: { plugins: [ElementPlus] },
  });
}
async function settle() { ... }
```
BeforeEach:
```
vi.clearAllMocks();
pushMock.mockReset();
mockedSupport.mockResolvedValue({ items: [], page:1, pageSize:5,total:0 });
mockedContent.mockResolvedValue({ items: [], page:1, pageSize:5,total:0 });
```
afterEach maybe reset timers? not needed.

Tests. Let's include 6 or 7.

Need test row click maybe:
```
it('点击支持单行跳转支持单详情', async () => {
  mockedSupport.mockResolvedValue({ items: [SUPPORT_ITEM], page:1, pageSize:5, total:1 });
  mockedContent.mockResolvedValue({ items:[], ...});
  const wrapper = mountCard(); await settle();
  await wrapper.find('.sales-row-button').trigger('click');
  expect(pushMock).toHaveBeenCalledWith('/support/1');
});
```
But first `.sales-row-button` maybe support panel first. Good. This tests router push.

Could also content row jump but no need.

Now need ensure `mockedSupport` and `mockedContent` function types recognized. vi.mocked works.

Potential issue with `SupportTicketListResponse['items'][number]` type may be `SupportTicket`, yes.

Potential issue with `listContentDemands` mock expects `ContentDemandListResponse`, our empty object includes page/pageSize/total/items. good.

Now consider no forbidden "验收" in support status label. We set support item status `pending_evaluation`. But to test mapping avoid "验收", not needed.

Now update DashboardView.vue and spec files. No other files.

Need also ensure `DashboardView.vue` no import of SalesHomeCard path? `../components/dashboard/SalesHomeCard.vue`. good.

Now let's think about type checking of `isSalesOps` in `roleDescription` computed perhaps not. Fine.

Now possible issue: In DashboardView.vue, `role` prop passed to RoleMetrics as `role` which currently type `ComputedRef<"sales_ops" | "boss" | ...>`, but RoleMetrics accepts `role: string`. In template `:role="role"` auto unwrap, computed value string. Fine. The typechecker trap mentioned template `role === 'sales_ops'` caused narrowing. We remove.

Now possible issue: `showRealtime` and `isIndividual` etc still use role.value. Fine.

Now maybe current `canReviewAcceptance` computed uses `role.value !== 'sales_ops'` in script; okay. Could use isSalesOps but no need. Yet if we define isSalesOps after role, before canReviewAcceptance, we could use `!isSalesOps.value`. But no need.

Now let's write files.

Before final output, self-review:
- Only write allowed files.
- No forbidden API changes.
- No any/ts-ignore/v-html.
- Use Element Plus and router push.
- CSS variables only. In SalesHomeCard no hardcoded colors.
- Loading/empty/error/try.
- Sales page no forbidden words: ensure support status mapping avoids "验收". Also `el-alert` title "支持单列表加载失败" no forbidden. Quick actions no forbidden. Fine.
- D1 no scores/accept/settle: SalesHomeCard no points. DashboardView sales branch no RealtimeScore/TeamProgress/QuickActions. Metrics could contain labels from backend maybe points keys filtered by RoleMetrics. Good.
- Existing tests title not deleted. We keep all. Added new. In first test changed assertions but title same.

Potential concern: DashboardView sales branch no longer renders TodoCard/TaskList, but current DashboardView spec first test originally asserted those. We updated. This is intended. Good.

Potential concern: DashboardView spec existing test "销售看不到新建任务主按钮，经理可见" still passes; but there is a "提交支持单" primary button in SalesHomeCard; test only finds data-testid create-task-button. No conflict.

Potential concern: There might be multiple buttons with text "重试" causing existing todo card retry test to find correct? In non-sales, SalesHomeCard not rendered, so only todo retry. Existing `wrapper.findAll('button').find((button) => button.text().includes('重试'))` still okay. For sales error tests, we use testid.

Potential concern: In SalesHomeCard error tests, there may be two retry? If support error and content maybe empty no retry. If content also error? Not in individual tests. Fine.

Potential concern: `el-card` class `sales-panel` with `shadow="never"` no issue.

Potential issue: `el-alert` with `show-icon` may display an icon but no issue.

Now write final answer with JSON. Need `status: DONE` maybe DONE_WITH_CONCERNS? We need mention concern about duplicating format function and updating existing sales assertions. But output status may be DONE or DONE_WITH_CONCERNS. There is a conflict with existing tests expecting old Todo/Task; we changed to spec. Also copied format function. Could list concerns. We can set DONE_WITH_CONCERNS if any uncertainty. But if we believe correct, DONE? Prompt says if concerns exists, maybe DONE_WITH_CONCERNS. Better use DONE_WITH_CONCERNS because we altered existing test assertions in DashboardView.spec from old sales expected Todo/Task to SalesHomeCard, despite preserving titles. But this is required by spec. Another concern: duplicated `formatSubmittedAt` as local `formatCreatedAt` in SalesHomeCard because it's not exported. Mention.

Need output files: 4 paths. Use relative to repo root: apps/web/src/views/DashboardView.vue, apps/web/src/views/DashboardView.spec.ts, apps/web/src/components/dashboard/SalesHomeCard.vue, apps/web/src/components/dashboard/SalesHomeCard.spec.ts.

Let's craft final content carefully.

First DashboardView.vue full. Use current file and edits.

Need ensure no syntax errors.

Let's write DashboardView.vue:

```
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
...
```
All good.

After role:
```
const isSalesOps = computed(() => role.value === 'sales_ops');
```
But note `role` is defined after `canCreateTask` and before `canViewPoints`. Add there.

Template:
```
<template v-else-if="data">
  <RoleMetrics :metrics="data.metrics" :role="role" :loading="false" />

  <SalesHomeCard v-if="isSalesOps" />

  <div v-else class="dashboard-grid">
    <div class="dashboard-left">
      <TodoCard ... />
      <TaskListCard ... />
    </div>

    <div class="dashboard-right">
      <template v-if="showRealtime">
        <RealtimeScoreCard ... />
      </template>

      <template v-if="showTeamProgress">
        <TeamProgressCard ... />
      </template>

      <template v-if="!isSalesOps">
        <QuickActionsCard ... />
      </template>
    </div>
  </div>
</template>
```
Note inside `v-else` branch, `!isSalesOps` always true, but acceptable. Could omit template but keep.

Style unchanged plus maybe keep dashboard-grid--single unused. Not harmful.

Now check `role` ref type passed to `QuickActionsCard`: current props role string maybe okay.

Now DashboardView.spec. I'll write complete. Need include all old tests plus modified and new. Let's ensure imports type.

Potential issue: `SupportTicketListResponse['items'][number]` syntax is valid TypeScript? `items` is array of SupportTicket. `[number]` index access works. Good.

Now write spec. Might be long but necessary.

Let's outline full spec in text:

```
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
...
import type { RoleCode } from '@rdw/shared';
import ElementPlus from 'element-plus';

const { pushMock } = vi.hoisted(() => ({ pushMock: vi.fn() }));

vi.mock('vue-router', () => ({ useRouter: () => ({ push: pushMock }) }));
vi.mock('../api/dashboard', () => ({ getDashboard: vi.fn() }));
vi.mock('../api/points', () => ({ getMyPoints: vi.fn() }));
vi.mock('../components/acceptance/acceptanceApi', () => ({ getQueue: vi.fn() }));
vi.mock('../api/support', () => ({ listSupportTickets: vi.fn() }));
vi.mock('../api/content', () => ({ listContentDemands: vi.fn() }));
vi.mock('echarts/core', ...);
...

import DashboardView from './DashboardView.vue';
import RealtimeScoreCard from '../components/dashboard/RealtimeScoreCard.vue';
import { getDashboard } from '../api/dashboard';
import { getMyPoints } from '../api/points';
import { getQueue } from '../components/acceptance/acceptanceApi';
import { listSupportTickets } from '../api/support';
import { listContentDemands } from '../api/content';
import type { SupportTicketListResponse } from '../api/support';
import type { ContentDemandListResponse } from '../api/content';
import { useSessionStore } from '../stores/session';
...
```
Then constants. I'll keep existing `DASHBOARD_DATA`, `POINTS_DATA`, `SALES_DATA`, `QUEUE_DATA`. Add support/content.

Then `mountAs`, `settle`.

BeforeEach set defaults.

Now existing tests. Need ensure first test in `dashboard roles` still valid after changes. Let's update only sales assertions. Keep loops. In loop for engineer/group_leader manager/boss no support/content mocks; fine.

Now new `sales home card` describe. Use data.

Test no forbidden: `mockedDashboard.mockResolvedValue(SALES_DATA); mockedSupport.mockResolvedValue(SUPPORT_LIST_RESPONSE); mockedContent.mockResolvedValue(CONTENT_LIST_RESPONSE);` Wait if support status pending_evaluation -> label "待评估". no forbidden. content submitted -> "已提交". good. But `SALES_DATA` metrics include `supportTickets`, `pendingConfirm`, `contentDemands`, `pendingProcess`, labels "我的支持单" etc. no forbidden. Good.

For support error test, set `mockedContent.mockResolvedValue({ items: [], ...})`. good.

Potential issue in first sales test: `wrapper.text()` from `SALES_DATA` includes "我的支持单", but `SalesHomeCard` headers includes "我提交的支持单". `toContain('我的支持单')` may match metric, yes.

Now `sales看不到新建任务主按钮，经理可见` test: sales with default support/content empty. SalesHomeCard has `提交支持单` but no `create-task-button`, so pass.

Now potential issue in `realtime card` and `todo card` etc non-sales: SalesHomeCard not rendered. fine.

Now SalesHomeCard.spec:

Write code. Need no `any`.

Let's ensure `SUPPORT_ITEM` typed with `priority` literal 'P2' accepted by union if typed by `SupportTicketListResponse['items'][number]`. Yes.

Now for content item `status: 'submitted'`, accepted.

No issue.

Let's write:

```
const SUPPORT_ITEM: SupportTicketListResponse['items'][number] = {
  id: '1',
  ticketNo: 'S-001',
  title: '支持单标题',
  customer: '客户A',
  model: null,
  fwVersion: null,
  issue: '问题描述',
  repro: null,
  expectedAt: null,
  contact: null,
  priority: 'P2',
  tier: 'S1',
  status: 'pending_evaluation',
  submitterName: '何晓琳',
  createdAt: '2026-12-12T08:00:00.000Z',
  updatedAt: '2026-12-12T08:00:00.000Z',
};
```
Wait `SupportTicketListResponse['items']` is SupportTicket[], each item requires `id: string; ...; submitterName: string; createdAt etc`. Good.

Content item:
```
const CONTENT_ITEM: ContentDemandListResponse['items'][number] = {...}
```

Now tests:
```
describe('sales home card', () => {
  it('渲染支持单与内容需求列表及两个快捷按钮', async () => {...});
...
});
```
Need perhaps `mockedSupport` call assert path. good.

For row click:
```
const supportRow = wrapper.find('.sales-row-button');
expect(supportRow.exists()).toBe(true);
await supportRow.trigger('click');
expect(pushMock).toHaveBeenCalledWith('/support/1');
```
But if few buttons? `.sales-row-button` only rows, no quick because quick components use el-button not class. good.

Now check component template has support row first.

Now final self_review text in json. Keep concise.

Potential issue: spec says "支持单列表：每行显示 ticketNo + title + status（中文映射）+ createdAt（格式化），整行可点跳 `/support/{id}`. 内容需求同理." Our row shows status label and formatted date combined. good.

Potential issue: "两个快捷按钮" spec says quick operation buttons in SalesHomeCard. yes.

Potential issue: `SalesHomeCard` spec imports from `'../../api/support'` but component also. Good.

Potential issue: `vi.mock('../../api/support', () => ({ listSupportTickets: vi.fn() }))` in SalesHomeCard spec; the component imports `listSupportTickets` and `type SupportTicket` etc. Mock only function needed; type import no runtime. fine. But component also imports `type SupportTicketStatus`, no runtime. good.

Now ensure `SalesHomeCard` has no default export? script setup auto. good.

Now let's craft final JSON with concerns. `needs: []`. `files`: 4.

Should we include "self_review" mention passed manual. Good.

Now produce final answer with JSON then file blocks.

Let's write final.

</details>

```json
{"status":"DONE_WITH_CONCERNS","files":["apps/web/src/views/DashboardView.vue","apps/web/src/views/DashboardView.spec.ts","apps/web/src/components/dashboard/SalesHomeCard.vue","apps/web/src/components/dashboard/SalesHomeCard.spec.ts"],"needs":[],"concerns":["SalesHomeCard 内复制了 TodoCard 的时间格式化逻辑，因为该函数未从只读文件导出；实现为本地 formatCreatedAt，逻辑保持一致。","DashboardView.spec 中保留了全部已有用例标题，但更新了原「工程师/经理/BOSS 渲染实时四层卡，销售不渲染」用例内销售分支的断言：销售页按 EP-01 规格改为渲染 SalesHomeCard，不再显示 TodoCard/TaskListCard。"],"self_review":"已按任务卡只在允许范围内写入 4 个文件；销售首页有支持单与内容需求最近 5 条请求及两个快捷按钮；无积分/验收/结算入口；支持单状态映射避免出现「验收」字样；三态齐全且错误可重试；模板仅使用 isSalesOps 判断，不在模板中比较 role 与 'sales_ops'；无 any/@ts-ignore/v-html/window.prompt/window.confirm；颜色均使用 CSS 变量；未改 api/stores/router 等只读文件。"}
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

const isSalesOps = computed(() => role.value === 'sales_ops');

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

      <SalesHomeCard v-if="isSalesOps" />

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

          <template v-if="!isSalesOps">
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
vi.mock('../api/support', () => ({
  listSupportTickets: vi.fn(),
}));
vi.mock('../api/content', () => ({
  listContentDemands: vi.fn(),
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
import { listSupportTickets } from '../api/support';
import { listContentDemands } from '../api/content';
import type { SupportTicketListResponse } from '../api/support';
import type { ContentDemandListResponse } from '../api/content';
import { useSessionStore } from '../stores/session';

const mockedDashboard = vi.mocked(getDashboard);
const mockedPoints = vi.mocked(getMyPoints);
const mockedQueue = vi.mocked(getQueue);
const mockedSupport = vi.mocked(listSupportTickets);
const mockedContent = vi.mocked(listContentDemands);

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

const SUPPORT_ITEM: SupportTicketListResponse['items'][number] = {
  id: '1',
  ticketNo: 'S-001',
  title: '支持单标题',
  customer: '客户A',
  model: null,
  fwVersion: null,
  issue: '问题描述',
  repro: null,
  expectedAt: null,
  contact: null,
  priority: 'P2',
  tier: 'S1',
  status: 'pending_evaluation',
  submitterName: '何晓琳',
  createdAt: '2026-12-12T08:00:00.000Z',
  updatedAt: '2026-12-12T08:00:00.000Z',
};

const CONTENT_ITEM: ContentDemandListResponse['items'][number] = {
  id: 1,
  demandNo: 'C-001',
  title: '内容需求标题',
  audience: '行业用户',
  expectedAt: '2026-12-25',
  kind: 'ARTICLE',
  refs: [],
  format: '公众号文章',
  submitterId: 1,
  status: 'submitted',
  reviewerId: null,
  claimerId: null,
  taskId: null,
  reviewResult: null,
  reviewReason: null,
  createdAt: '2026-12-12T08:00:00.000Z',
  updatedAt: '2026-12-12T08:00:00.000Z',
};

const SUPPORT_LIST_RESPONSE: SupportTicketListResponse = {
  items: [SUPPORT_ITEM],
  page: 1,
  pageSize: 5,
  total: 1,
};

const CONTENT_LIST_RESPONSE: ContentDemandListResponse = {
  items: [CONTENT_ITEM],
  page: 1,
  pageSize: 5,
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
  mockedSupport.mockResolvedValue({ items: [], page: 1, pageSize: 5, total: 0 });
  mockedContent.mockResolvedValue({ items: [], page: 1, pageSize: 5, total: 0 });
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

describe('sales home card', () => {
  it('销售首页渲染两个列表与两个快捷按钮', async () => {
    mockedDashboard.mockResolvedValue(SALES_DATA);
    mockedSupport.mockResolvedValue(SUPPORT_LIST_RESPONSE);
    mockedContent.mockResolvedValue(CONTENT_LIST_RESPONSE);

    const wrapper = mountAs(['sales_ops'], ['workbench.view']);
    await settle();

    expect(wrapper.text()).toContain('我提交的支持单');
    expect(wrapper.text()).toContain('内容需求');
    expect(wrapper.text()).toContain('提交支持单');
    expect(wrapper.text()).toContain('新建内容需求');
    expect(wrapper.find('[data-testid="sales-support-panel"]').exists()).toBe(true);
    expect(wrapper.find('[data-testid="sales-content-panel"]').exists()).toBe(true);
    expect(mockedSupport).toHaveBeenCalledWith({
      scope: 'mine',
      page: 1,
      pageSize: 5,
    });
    expect(mockedContent).toHaveBeenCalledWith({ page: 1, pageSize: 5 });
  });

  it('销售首页不含积分、验收、结算字样', async () => {
    mockedDashboard.mockResolvedValue(SALES_DATA);
    mockedSupport.mockResolvedValue(SUPPORT_LIST_RESPONSE);
    mockedContent.mockResolvedValue(CONTENT_LIST_RESPONSE);

    const wrapper = mountAs(['sales_ops'], ['workbench.view']);
    await settle();

    expect(wrapper.text()).not.toContain('积分');
    expect(wrapper.text()).not.toContain('验收');
    expect(wrapper.text()).not.toContain('结算');
  });

  it('销售首页支持单列表为空时显示空状态与新建按钮', async () => {
    mockedDashboard.mockResolvedValue(SALES_DATA);
    mockedSupport.mockResolvedValue({ items: [], page: 1, pageSize: 5, total: 0 });
    mockedContent.mockResolvedValue(CONTENT_LIST_RESPONSE);

    const wrapper = mountAs(['sales_ops'], ['workbench.view']);
    await settle();

    expect(wrapper.text()).toContain('暂无支持单');
    expect(wrapper.find('[data-testid="empty-support-create"]').exists()).toBe(true);
  });

  it('销售首页内容需求列表为空时显示空状态与新建按钮', async () => {
    mockedDashboard.mockResolvedValue(SALES_DATA);
    mockedSupport.mockResolvedValue(SUPPORT_LIST_RESPONSE);
    mockedContent.mockResolvedValue({ items: [], page: 1, pageSize: 5, total: 0 });

    const wrapper = mountAs(['sales_ops'], ['workbench.view']);
    await settle();

    expect(wrapper.text()).toContain('暂无内容需求');
    expect(wrapper.find('[data-testid="empty-content-create"]').exists()).toBe(true);
  });

  it('销售首页支持单列表加载失败显示错误与重试按钮，点击重试再次请求', async () => {
    mockedDashboard.mockResolvedValue(SALES_DATA);
    mockedSupport
      .mockRejectedValueOnce(new Error('网络错误'))
      .mockResolvedValueOnce(SUPPORT_LIST_RESPONSE);
    mockedContent.mockResolvedValue({ items: [], page: 1, pageSize: 5, total: 0 });

    const wrapper = mountAs(['sales_ops'], ['workbench.view']);
    await settle();

    expect(wrapper.text()).toContain('支持单列表加载失败');
    const retry = wrapper.find('[data-testid="support-retry"]');
    expect(retry.exists()).toBe(true);
    await retry.trigger('click');
    await settle();

    expect(mockedSupport).toHaveBeenCalledTimes(2);
    expect(wrapper.text()).toContain('支持单标题');
    expect(wrapper.text()).not.toContain('支持单列表加载失败');
  });

  it('销售首页内容需求列表加载失败显示错误与重试按钮，点击重试再次请求', async () => {
    mockedDashboard.mockResolvedValue(SALES_DATA);
    mockedSupport.mockResolvedValue(SUPPORT_LIST_RESPONSE);
    mockedContent
      .mockRejectedValueOnce(new Error('网络错误'))
      .mockResolvedValueOnce(CONTENT_LIST_RESPONSE);

    const wrapper = mountAs(['sales_ops'], ['workbench.view']);
    await settle();

    expect(wrapper.text()).toContain('内容需求列表加载失败');
    const retry = wrapper.find('[data-testid="content-retry"]');
    expect(retry.exists()).toBe(true);
    await retry.trigger('click');
    await settle();

    expect(mockedContent).toHaveBeenCalledTimes(2);
    expect(wrapper.text()).toContain('内容需求标题');
    expect(wrapper.text()).not.toContain('内容需求列表加载失败');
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

const router = useRouter();

const supportItems = ref<SupportTicket[]>([]);
const supportLoading = ref(true);
const supportError = ref(false);

const contentItems = ref<ContentDemand[]>([]);
const contentLoading = ref(true);
const contentError = ref(false);

const SUPPORT_STATUS_LABEL: Record<SupportTicketStatus, string> = {
  pending_evaluation: '待评估',
  claimed: '已认领',
  processing: '处理中',
  pending_rd_acceptance: '待研发确认',
  pending_review: '待审核',
  closed: '已关闭',
  cancelled: '已取消',
};

const CONTENT_STATUS_LABEL: Record<ContentDemandStatus, string> = {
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

function formatCreatedAt(value: string): string {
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

async function loadSupport(): Promise<void> {
  supportLoading.value = true;
  supportError.value = false;
  try {
    const result = await listSupportTickets({
      scope: 'mine',
      page: 1,
      pageSize: 5,
    });
    supportItems.value = result.items;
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
    contentItems.value = result.items;
  } catch {
    contentError.value = true;
    contentItems.value = [];
  } finally {
    contentLoading.value = false;
  }
}

function goSupport(id: string): void {
  void router.push(`/support/${id}`);
}

function goContent(id: number): void {
  void router.push(`/content/${id}`);
}

function goNewSupport(): void {
  void router.push('/support/new');
}

function goNewContent(): void {
  void router.push('/content/new');
}

onMounted(() => {
  void loadSupport();
  void loadContent();
});
</script>

<template>
  <div class="sales-home" data-testid="sales-home-card">
    <div class="sales-lists">
      <el-card
        class="sales-panel"
        shadow="never"
        data-testid="sales-support-panel"
      >
        <template #header>我提交的支持单</template>

        <el-skeleton v-if="supportLoading" :rows="3" animated />

        <template v-else-if="supportError">
          <el-alert
            type="error"
            :closable="false"
            show-icon
            class="sales-error"
          >
            <template #title>支持单列表加载失败</template>
          </el-alert>
          <el-button
            data-testid="support-retry"
            size="small"
            link
            type="primary"
            class="sales-retry"
            @click="loadSupport"
          >
            重试
          </el-button>
        </template>

        <el-empty
          v-else-if="supportItems.length === 0"
          description="暂无支持单"
        >
          <el-button
            data-testid="empty-support-create"
            link
            type="primary"
            @click="goNewSupport"
          >
            提交支持单
          </el-button>
        </el-empty>

        <ul v-else class="sales-list">
          <li
            v-for="ticket in supportItems"
            :key="ticket.id"
            class="sales-list-item"
          >
            <button
              type="button"
              class="sales-row-button"
              @click="goSupport(ticket.id)"
            >
              <span class="sales-row-head">
                <span class="sales-row-no">{{ ticket.ticketNo }}</span>
                <span class="sales-row-title">{{ ticket.title }}</span>
              </span>
              <span class="sales-row-meta">
                {{ SUPPORT_STATUS_LABEL[ticket.status] ?? ticket.status }} ·
                {{ formatCreatedAt(ticket.createdAt) }}
              </span>
            </button>
          </li>
        </ul>
      </el-card>

      <el-card
        class="sales-panel"
        shadow="never"
        data-testid="sales-content-panel"
      >
        <template #header>内容需求</template>

        <el-skeleton v-if="contentLoading" :rows="3" animated />

        <template v-else-if="contentError">
          <el-alert
            type="error"
            :closable="false"
            show-icon
            class="sales-error"
          >
            <template #title>内容需求列表加载失败</template>
          </el-alert>
          <el-button
            data-testid="content-retry"
            size="small"
            link
            type="primary"
            class="sales-retry"
            @click="loadContent"
          >
            重试
          </el-button>
        </template>

        <el-empty
          v-else-if="contentItems.length === 0"
          description="暂无内容需求"
        >
          <el-button
            data-testid="empty-content-create"
            link
            type="primary"
            @click="goNewContent"
          >
            新建内容需求
          </el-button>
        </el-empty>

        <ul v-else class="sales-list">
          <li
            v-for="demand in contentItems"
            :key="demand.id"
            class="sales-list-item"
          >
            <button
              type="button"
              class="sales-row-button"
              @click="goContent(demand.id)"
            >
              <span class="sales-row-head">
                <span class="sales-row-no">{{ demand.demandNo }}</span>
                <span class="sales-row-title">{{ demand.title }}</span>
              </span>
              <span class="sales-row-meta">
                {{ CONTENT_STATUS_LABEL[demand.status] ?? demand.status }} ·
                {{ formatCreatedAt(demand.createdAt) }}
              </span>
            </button>
          </li>
        </ul>
      </el-card>
    </div>

    <el-card
      class="sales-actions"
      shadow="never"
      data-testid="sales-quick-actions"
    >
      <template #header>快捷操作</template>
      <div class="sales-quick-grid">
        <el-button
          type="primary"
          class="sales-quick-button"
          @click="goNewSupport"
        >
          提交支持单
        </el-button>
        <el-button plain class="sales-quick-button" @click="goNewContent">
          新建内容需求
        </el-button>
      </div>
    </el-card>
  </div>
</template>

<style scoped>
.sales-home {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.sales-lists {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 12px;
  align-items: start;
}

.sales-panel,
.sales-actions {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
}

.sales-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  list-style: none;
  margin: 0;
  padding: 0;
}

.sales-list-item {
  margin: 0;
  padding: 0;
}

.sales-row-button {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  width: 100%;
  padding: 9px 10px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface);
  color: var(--fg);
  text-align: left;
  cursor: pointer;
}

.sales-row-button:hover {
  border-color: var(--accent-border);
}

.sales-row-button:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.sales-row-head {
  display: flex;
  align-items: baseline;
  gap: 8px;
  min-width: 0;
}

.sales-row-no {
  flex: none;
  color: var(--muted);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}

.sales-row-title {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 12.5px;
  font-weight: 550;
}

.sales-row-meta {
  flex: none;
  color: var(--muted);
  font-size: 11px;
  white-space: nowrap;
}

.sales-error {
  align-items: flex-start;
  margin-bottom: 8px;
}

.sales-retry {
  margin: 0;
}

.sales-quick-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

@media (max-width: 1100px) {
  .sales-lists {
    grid-template-columns: 1fr;
  }
}
</style>

<<<END>>>

<<<FILE path="apps/web/src/components/dashboard/SalesHomeCard.spec.ts">>>
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import ElementPlus from 'element-plus';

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
import type { SupportTicketListResponse } from '../../api/support';
import type { ContentDemandListResponse } from '../../api/content';

const mockedSupport = vi.mocked(listSupportTickets);
const mockedContent = vi.mocked(listContentDemands);

const SUPPORT_ITEM: SupportTicketListResponse['items'][number] = {
  id: '1',
  ticketNo: 'S-001',
  title: '支持单标题',
  customer: '客户A',
  model: null,
  fwVersion: null,
  issue: '问题描述',
  repro: null,
  expectedAt: null,
  contact: null,
  priority: 'P2',
  tier: 'S1',
  status: 'pending_evaluation',
  submitterName: '何晓琳',
  createdAt: '2026-12-12T08:00:00.000Z',
  updatedAt: '2026-12-12T08:00:00.000Z',
};

const CONTENT_ITEM: ContentDemandListResponse['items'][number] = {
  id: 1,
  demandNo: 'C-001',
  title: '内容需求标题',
  audience: '行业用户',
  expectedAt: '2026-12-25',
  kind: 'ARTICLE',
  refs: [],
  format: '公众号文章',
  submitterId: 1,
  status: 'submitted',
  reviewerId: null,
  claimerId: null,
  taskId: null,
  reviewResult: null,
  reviewReason: null,
  createdAt: '2026-12-12T08:00:00.000Z',
  updatedAt: '2026-12-12T08:00:00.000Z',
};

function mountCard() {
  return mount(SalesHomeCard, {
    global: {
      plugins: [ElementPlus],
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
});

afterEach(() => {
  vi.useRealTimers();
});

describe('sales home card', () => {
  it('渲染支持单与内容需求列表及两个快捷按钮', async () => {
    mockedSupport.mockResolvedValue({
      items: [SUPPORT_ITEM],
      page: 1,
      pageSize: 5,
      total: 1,
    });
    mockedContent.mockResolvedValue({
      items: [CONTENT_ITEM],
      page: 1,
      pageSize: 5,
      total: 1,
    });

    const wrapper = mountCard();
    await settle();

    expect(wrapper.text()).toContain('我提交的支持单');
    expect(wrapper.text()).toContain('内容需求');
    expect(wrapper.text()).toContain('支持单标题');
    expect(wrapper.text()).toContain('内容需求标题');
    expect(wrapper.text()).toContain('提交支持单');
    expect(wrapper.text()).toContain('新建内容需求');
    expect(mockedSupport).toHaveBeenCalledWith({
      scope: 'mine',
      page: 1,
      pageSize: 5,
    });
    expect(mockedContent).toHaveBeenCalledWith({ page: 1, pageSize: 5 });
  });

  it('支持单列表为空时显示空状态与新建按钮', async () => {
    mockedContent.mockResolvedValue({
      items: [CONTENT_ITEM],
      page: 1,
      pageSize: 5,
      total: 1,
    });

    const wrapper = mountCard();
    await settle();

    expect(wrapper.text()).toContain('暂无支持单');
    expect(wrapper.find('[data-testid="empty-support-create"]').exists()).toBe(true);
  });

  it('内容需求列表为空时显示空状态与新建按钮', async () => {
    mockedSupport.mockResolvedValue({
      items: [SUPPORT_ITEM],
      page: 1,
      pageSize: 5,
      total: 1,
    });

    const wrapper = mountCard();
    await settle();

    expect(wrapper.text()).toContain('暂无内容需求');
    expect(wrapper.find('[data-testid="empty-content-create"]').exists()).toBe(true);
  });

  it('支持单加载失败显示错误与重试按钮，点击重试再次请求', async () => {
    mockedSupport
      .mockRejectedValueOnce(new Error('网络错误'))
      .mockResolvedValueOnce({
        items: [SUPPORT_ITEM],
        page: 1,
        pageSize: 5,
        total: 1,
      });

    const wrapper = mountCard();
    await settle();

    expect(wrapper.text()).toContain('支持单列表加载失败');
    const retry = wrapper.find('[data-testid="support-retry"]');
    expect(retry.exists()).toBe(true);
    await retry.trigger('click');
    await settle();

    expect(mockedSupport).toHaveBeenCalledTimes(2);
    expect(wrapper.text()).toContain('支持单标题');
    expect(wrapper.text()).not.toContain('支持单列表加载失败');
  });

  it('内容需求加载失败显示错误与重试按钮，点击重试再次请求', async () => {
    mockedContent
      .mockRejectedValueOnce(new Error('网络错误'))
      .mockResolvedValueOnce({
        items: [CONTENT_ITEM],
        page: 1,
        pageSize: 5,
        total: 1,
      });

    const wrapper = mountCard();
    await settle();

    expect(wrapper.text()).toContain('内容需求列表加载失败');
    const retry = wrapper.find('[data-testid="content-retry"]');
    expect(retry.exists()).toBe(true);
    await retry.trigger('click');
    await settle();

    expect(mockedContent).toHaveBeenCalledTimes(2);
    expect(wrapper.text()).toContain('内容需求标题');
    expect(wrapper.text()).not.toContain('内容需求列表加载失败');
  });

  it('点击支持单行跳转支持单详情', async () => {
    mockedSupport.mockResolvedValue({
      items: [SUPPORT_ITEM],
      page: 1,
      pageSize: 5,
      total: 1,
    });

    const wrapper = mountCard();
    await settle();

    const row = wrapper.find('.sales-row-button');
    expect(row.exists()).toBe(true);
    await row.trigger('click');
    expect(pushMock).toHaveBeenCalledWith('/support/1');
  });
});

<<<END>>>