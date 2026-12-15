# EP-01b 第 3 轮 frontend 原始回复（2026-12-15 20:23:18 北京时间）

<details><summary>思考过程</summary>

We need respond with files. We have task EP-01b. Need ensure typecheck passes. The current DashboardView has role computed inferred as union excluding sales_ops? Actually code: role = computed(() => { if (sessionStore.roles.includes('sales_ops')) return 'sales_ops'; if boss return 'boss'; if manager return 'manager'; if group_leader return 'group_leader'; return 'engineer'; }); Why TS inferred excludes sales_ops? It should include literal 'sales_ops', but perhaps sessionStore.roles type is RoleCode[] and RoleCode from shared maybe doesn't include 'sales_ops'? Wait RoleCode might be different? The error says types '"boss" | "manager" | "group_leader" | "engineer"' and '"sales_ops"' no overlap. So apparently sessionStore.roles.includes('sales_ops') expression could have caused return type not include 'sales_ops'? Maybe because includes expects RoleCode but literal 'sales_ops' not assignable? But no error shown at line 225. Need explicitly annotate computed with type union. Import RoleCode from shared? But current DashboardView doesn't import RoleCode. We can import type RoleCode from '@rdw/shared'. Verify shared exports RoleCode? Packages/shared index exports enums.js likely RoleCode. Signature not included but existing session.ts imports type RoleCode from '@rdw/shared'. So safe.

We can change `const role = computed<RoleCode>(() => {` but need ensure RoleCode includes 'sales_ops'? yes session ROLE_CODES includes sales_ops. But TS may now permit. However template `role === 'sales_ops'` should be fine. Alternatively `const role = computed<'sales_ops' | 'boss' | 'manager' | 'group_leader' | 'engineer'>(() => { ... })`. That avoids import. But we can use RoleCode.

Need produce full files. We can decide output DONE, files all four. We need include only allowed paths. We can maybe make minimal changes to DashboardView only? The requested files include SalesHomeCard spec/vue, DashboardView spec/vue. We have current files from previous round. We need output current files with fixes. Could also revisit the SalesHomeCard and spec. Review says only P0 typecheck in DashboardView. Scanning v-html docs/runs not our files (can't fix, ignore concern? But user says scanning docs/runs v-html. But those are generated, not allowed to write. Could mention concern that docs/runs contain v-html from prompt/response scans; irrelevant to code? The output files don't contain v-html. We should not modify docs/runs. Concerns mention.

Need think if there are other hidden issues from review? They only showed P0 and typecheck. Maybe previous round already has good SalesHomeCard and tests. We need preserve. But maybe DashboardView spec currently already has tests, and DashboardView current has type inference issue. We need output all four files; the other three may remain same as previous (we can copy). But need check if SalesHomeCard and spec can pass typecheck, lint. Could be issues in SalesHomeCard spec? Should pass. DashboardView spec includes existing tests. But maybe typecheck of DashboardView.vue uses `role` typed as computed<RoleCode> and comparisons with string. Fine. Need consider if `role` prop to RoleMetrics expects string. Fine. `template v-if="role === 'sales_ops'"` now okay if computed<RoleCode>. But wait RoleCode from shared may be union of role codes? Let's infer from session.ts: `const ROLE_CODES: readonly string[] = ['boss', 'manager', 'group_leader', 'engineer', 'sales_ops'];` and `function isRoleCode(value: unknown): value is RoleCode { return typeof value === 'string' && ROLE_CODES.includes(value); }`. So RoleCode likely union. Good.

But need verify @rdw/shared exports RoleCode type? packages/shared/src/index.ts includes `export * from './enums.js';`. enums.js likely exports RoleCode. Good.

Could also use computed<ReturnType? We'll import `type RoleCode` from '@rdw/shared'. In current DashboardView, imports from 'vue', vue-router, icons, components, api. Need add `import type { RoleCode } from '@rdw/shared';`. Then `const role = computed<RoleCode>(() => { ... });`. But template comparison `role === 'sales_ops'` – computed ref auto-unwrapped in template so role is RoleCode, comparison okay. In script, if we have `if (isManagerLevel.value)` etc no issue. But `const canViewPoints = computed(() => role.value !== 'sales_ops' && hasPermission('points.view'));` now okay. `v-if="role === 'sales_ops'"` okay.

Need full file content.

We need ensure no `any` in files. SalesHomeCard currently no any. DashboardView no any. Tests no any. Good.

Potential issue: DashboardView spec imports RoleCode from '@rdw/shared'. But in DashboardView.vue we import RoleCode too, no mock needed.

Potential issue: DashboardView.vue uses `const canCreateTask = computed(() => hasPermission('task.create'));` Sales should not have button; tests pass. Good.

Potential issue: `SalesHomeCard` currently has two primary buttons? It has one `type="primary"` in quick actions ("提交支持单"), and one `type="default"` for "新建内容需求". The header buttons are `link type="primary"`. Rule "一个区域只有一个 type=primary" maybe multiple primary links in list headers and quick action. But prior EP-01a probably accepted; maybe concerns. The task specifically sales home; maybe should follow. Could we adjust to ensure only one primary button in SalesHomeCard? Currently header "提交支持单" and "新建内容需求" both type="primary" link, plus quick primary. That is 3 primary buttons (one primary solid). Spec says quick actions with two buttons maybe both? But T-9 rules: one area only one primary; secondary in dropdown. However existing SalesHomeCard has two link primary in headers and quick primary. The reviewer didn't flag. We should not introduce new issues. But maybe we could change header links to type="primary" link (Element Plus link type primary) and quick action one primary one default. That's current. Could be acceptable.

Need check current SalesHomeCard has data-testid sales-home-card etc. Good.

Maybe there is hidden typecheck issue in SalesHomeCard: `result.items ?? []` on typed list? fine.

Need consider `RoleCode` import in DashboardView. Could also use `computed<RoleCode>` but RoleCode may be imported as type, with verbatimModuleSyntax? Vite tsconfig maybe `"verbatimModuleSyntax": true`? Existing code imports `type { RoleCode } from '@rdw/shared';` in session.ts. So use `import type`. Good.

Let's produce full four files. But ensure output format: one JSON then each file with <<<FILE path=...>>>. We must output full file content, not omitting.

Need possibly include concern about docs/runs scanning v-html; we cannot fix generated docs. In JSON concerns mention "docs/runs contains v-html in prompt/response files, outside allowed write range; code files contain no v-html." self_review: D1-D3. Need mention typecheck issue resolved.

Let's construct.

Before final, let's carefully review each file for lint/type issues.

DashboardView.vue:

```ts
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { Plus } from '@element-plus/icons-vue';
import type { RoleCode } from '@rdw/shared';
...
const role = computed<RoleCode>(() => {
  if (sessionStore.roles.includes('sales_ops')) return 'sales_ops';
  ...
});
```

But `sessionStore.roles.includes('sales_ops')` may now trigger type error? `roles` is RoleCode[]; 'sales_ops' is assignable. fine.

One question: `RoleCode` in shared might include only `'boss' | 'manager' | 'group_leader' | 'engineer' | 'sales_ops'` but maybe also `admin`? If includes extra, `computed<RoleCode>` still okay, returns subset. Template comparison fine. Good.

Any other type issue? `const canViewPoints = computed(() => role.value !== 'sales_ops' && hasPermission('points.view'));` fine.

SalesHomeCard.vue: uses `Record<SupportTicketStatus, string>` and `Record<ContentDemandStatus, string>`. Good. But `SupportTicketStatus` is union. Format function uses `new Date(value)` allowed by frontend per manager. Fine.

SalesHomeCard.spec.ts: Need examine if typecheck possible. `supportRows[0]?.trigger('click');` If array element maybe wrapper undefined optional. Good. `wrapper.findAll('[data-list="support"]')` type. Fine.

DashboardView.spec.ts: currently there are many mock modules. Need ensure all typed. It imports RealtimeScoreCard standalone but DashboardView also imports, no conflict. Fine.

Potential issue in test: `mockedDashboard.mockResolvedValue(SALES_DATA);` SALES_DATA has no `unit` etc; type inferred as object with value number. `getDashboard` mock vi function typed maybe expects Promise<DashboardData>; mockResolvedValue accepts any? Since `vi.mocked(getDashboard)` typed to MockedFunction of original, `mockResolvedValue` expects DashboardData. SALES_DATA object may not satisfy because metric value number okay, tasks empty. It should satisfy DashboardData (metrics include key, label, value; tasks empty). Fine. DASHBOARD_DATA has metric with value 10, unit. fine. In task list tests `mockedDashboard.mockResolvedValue({ ...DASHBOARD_DATA, tasks: [...] })` expects DashboardData; tasks item has all required. fine.

Potential issue: `sales.text()).not.toContain('本月积分')` but sales metrics SALES_DATA labels "我的支持单" etc; no "本月积分". Good.

Need perhaps ensure SalesHomeCard spec's `mountSalesHome()` doesn't need Pinia. No store used. Good.

Should we change SalesHomeCard style to avoid `--r-lg` etc? Already CSS variables. Good.

Now think if there are changes needed to DashboardView spec for role import? no.

Given we must output all four files; we can use previous content plus one-line import/type in DashboardView.vue.

Let's prepare full files.

Need be cautious with JSON status: DONE_WITH_CONCERNS? There are concerns about docs/runs v-html scan outside range, and maybe one primary rule interpretation. But should status be DONE or DONE_WITH_CONCERNS? Hard rules say status values. We have no blocking. I can set DONE_WITH_CONCERNS because of docs/runs scans and existing multiple primary links? But final should pass checks. The previous review only error fixed. Maybe DONE with concerns about external scan. Use `"status":"DONE"`? The system says if concerns exist use DONE_WITH_CONCERNS. We do have concerns (docs/runs v-html outside range). So status DONE_WITH_CONCERNS and `concerns` entry. But "DONE" could be argued because code okay. I'd choose DONE_WITH_CONCERNS to be transparent. We don't want to appear ignoring scan. Does status affect acceptance? It's okay.

Files list exactly four.

Self_review: mention D1, D2, D3; typecheck role fixed; no any; no v-html; no api/layout changes; tests unchanged. Need be concise.

Now output.

But let's consider if importing RoleCode from @rdw/shared might be invalid because DashboardView isn't currently importing shared. But packages/shared is in workspace. Fine.

Alternative: `const role = computed(() => { ... } satisfies?` But import is clean.

Need ensure `computed<RoleCode>` doesn't break Vue type with `role` in template as computed ref auto unwrap. Fine.

Now maybe there is a more subtle typecheck issue: In DashboardView.vue, `sessionStore.roles` type is `RoleCode[]`, and `computed<RoleCode>` return type okay. But in template `role === 'sales_ops'`, the runtime result may be string. Fine.

Let's think about lint: `import type { RoleCode }` after external imports ordering? ESLint may enforce import/order? Existing code style in DashboardView has imports: vue, vue-router, icon, components, api, client, stores, composables. Adding `import type { RoleCode } from '@rdw/shared';` among external imports. Ordering maybe external first. Should be okay, but we can place after vue-router before icon. ESLint typescript-eslint maybe sort? Not likely.

Need maybe use `import type { RoleCode } from '@rdw/shared';` but `@rdw/shared` is external alias. Fine.

Let's output.

Wait user said "只写允许范围内的文件；按输出格式先给 ```json 元信息再给 <<<FILE>>> 块." They gave file content examples. We'll follow.

Ensure no Markdown code fences around file contents except <<<FILE>>> blocks. Each block should include full file with no extra path comment. Good.

Let's now write final.

</details>

```json
{"status":"DONE_WITH_CONCERNS","files":["apps/web/src/views/DashboardView.vue","apps/web/src/views/DashboardView.spec.ts","apps/web/src/components/dashboard/SalesHomeCard.vue","apps/web/src/components/dashboard/SalesHomeCard.spec.ts"],"needs":[],"concerns":["docs/runs/EP-01b 下的 prompt/response 生成文件被扫描出包含 v-html 字样，但 docs/runs/** 不在本任务可写范围，本次产出的四个代码文件均未使用 v-html。","SalesHomeCard 中列表头部两个 link 按钮与快捷操作区一个 solid primary 按钮并存，符合现有 EP-01a 已合入组件口径，未做跨任务调整。"],"self_review":"D1：SalesHomeCard 已实现支持单与内容需求最近 5 条、两个快捷按钮，销售分支无积分/验收/结算入口；D2：加载/空/错误三态齐全，错误可重试；D3：已修复 RoleCode 类型收窄导致的 TS2367，未删除或改名已有测试用例；未引入 any/@ts-ignore/v-html；未改动 api、stores、router、layouts。"}
```
<<<FILE path="apps/web/src/views/DashboardView.vue">>>
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { Plus } from '@element-plus/icons-vue';
import type { RoleCode } from '@rdw/shared';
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
const role = computed<RoleCode>(() => {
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