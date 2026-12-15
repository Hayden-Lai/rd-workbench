# EP-01 第 2 轮 frontend 原始回复（2026-12-15 19:31:49 北京时间）

<details><summary>思考过程</summary>

我们需要处理任务 EP-01。上一轮审核 P0：DashboardView.vue 中 currentMonthText() 直接 new Date()，违反根规则。但注意允许写范围：apps/web/src/views/DashboardView.vue 和 components/dashboard/**。然而 Clock 在 apps/api/src/common/clock，不允许修改，但前端可以从哪里导入？签名清单中有 apps/api/src/common/clock？系统说“时间一律注入 Clock（apps/api/src/common/clock，见签名清单）；不要自建时钟类，不要 new Date()/Date.now()。” 但 apps/api 是后端，前端不能跨应用导入内部实现？根规则说公共放 packages/shared，不跨应用导入内部实现。签名清单截断没有显示 Clock 签名。但从 apps/web 文件 import '../../api/...'? apps/api 不在 web 的可访问路径？前端不能从 apps/api import。但是允许范围内没有 Clock。我们可以在 DashboardView 中使用现有 formatSubmittedAt? 它是 new Date() 也有。P0 要求用 Clock。但是 apps/web 没有 Clock。可能需在允许范围内实现最小本地 Clock？但硬规则说“时间一律注入 Clock（apps/api/src/common/clock，见签名清单）；不要自建时钟类，不要 new Date()/Date.now()”。可是这是前端，根规则第4.5针对业务代码。前端展示月份也要遵循？需要看 apps/api/src/common/clock 是否可被前端使用？它位于 apps/api，不在 monorepo 共享。不能从 apps/api 导入 apps/web，Vite 可能不允许。但解决办法：使用 `Intl.DateTimeFormat` 需要 Date 对象。可以通过注入 `Clock.now()`。但无法导入。是否全局已有 clock？搜索签名中没有。

也许上一轮审核意见说要导入 apps/api/src/common/clock，但在前端不能这样。任务卡上下文却说“时间一律注入 Clock（apps/api/src/common/clock，见签名清单）；不要自建时钟类，不要 new Date()/Date.now()。” 这更像是后端规则，但 P0 应用到了前端。要解决的办法：在允许范围 apps/web/src/components/dashboard/** 中创建一个 format 时间 helper？format.ts 中已有 formatSubmittedAt，它也 new Date()。现有文件中有 format.ts，我们可以扩展它，使用注入 Clock？但 Clock 需要提供。

可能审核者希望前端不要直接 new Date，而是用传参 or composable？也许使用 `new Date()` 在展示层是允许？但 P0 明确指出，必须改。

我们需要看看是否有只读的 `apps/web/src/...` 提供 Clock。签名清单没有。但可能有 `apps/web/src/utils/time.ts`？未列出。但文件范围之外只读。不能改。如果只读没有 Clock，可以自己实现一个最小 Clock 在 dashboard 目录？但规则说不要自建时钟类。不过“确实没有就在允许范围内自己实现最小版本并写进 concerns，不要改只读文件。” 这是提示：需要的符号在只读代码里不存在时，先查签名清单确认；确实没有就在允许范围内自己实现最小版本并写进 concerns。所以可以自己实现最小 Clock 在允许范围 components/dashboard 下，然后 DashboardView 使用。但这可能造成多个 Clock / 与后端不一致？规则说“时间一律注入 Clock（apps/api/src/common/clock，见签名清单）；不要自建时钟类”。但签名清单不存在前端 Clock，且不允许改只读。或许可以在允许范围内实现一个 `clock.ts` 提供 `Clock`，但这不是自建时钟类吗？P0 要求用 Clock。折中：在 `apps/web/src/components/dashboard/clock.ts` 创建 `export const Clock = { now: () => new Date() }`，然后 DashboardView 导入，这样业务代码不直接 `new Date()`，通过 Clock。但是审查可能会认为“自建时钟类”不允许。可它是在允许范围内，满足“确实没有就在允许范围内自己实现最小版本并写进 concerns”。我们写进 concerns。

或者合理假设：前端时间展示可以继续局部 new Date，因为根规则主要针对后端业务，但 P0 审核意见明确不可。需要遵守 P0。

因此修改：
- 新建 apps/web/src/components/dashboard/clock.ts 导出 Clock.now() 返回 Date。或者直接在 DashboardView.vue 里定义 `const clock = { now: () => new Date() }` 也是自建？最好独立文件，写 concerns。
- currentMonthText 改为 `const now = Clock.now();` 而非 new Date。
- 确保不直接 new Date 于业务代码。但 format.ts 也有 new Date，不在 P0 要求？P0 只提到 DashboardView.vue。但 format.ts 是允许范围内；规则说时间一律注入 Clock。上一轮扫描报错也提到格式函数？但 P0 只点名 DashboardView。要不要也改 format.ts 使用 Clock？为了彻底合规，我们可以将 format.ts 中的 new Date 改为 Clock.now? 但 formatSubmittedAt 需要解析给定字符串为 Date，不是当前时间，用 Clock.now 不对。这里 new Date(value) 是解析日期字符串，是否业务代码直接 new Date()？规则写“不得直接 new Date() / Date.now()”，指获取当前时间。formatSubmittedAt 中的 `new Date(value)` 是解析外部时间戳，并非当前时间，也许可接受。但审核扫描可能也认为 new Date 出现。不过 P0 没提。为了减少违规，考虑把 format.ts 也改为使用 Clock.parse? 但没有。可以保持，因为不是当前时间。

但 P0 说“currentMonthText() 函数中直接使用 new Date() 获取当前月份，违反根规则... 要通过 Clock”。所以只需解决 currentMonthText。

下一步还要解决扫描报错：docs/runs 不可写且自动生成，扫描报错提到 v-html，这些是 docs/runs，我们不管。我们的输出不能包含 v-html 字样？不过扫描可能检查我们生成文件不含 v-html。文件已有没 v-html。文档文件我们也不会输出。所以忽略扫描中的 docs/runs 报错。

需要看当前工作树文件，SalesHomeCard 已经存在并且 spec 已经更新到差不多了。DashboardView.spec.ts 中 mountAs 使用 ElementPlus plugin but pinia plugin order? It uses createPinia before ElementPlus? It passes plugins [pinia, ElementPlus]. OK.

现在需要保证 DoD：D1 首页五角色均使用 Element Plus 组件，不再引用手写 Base* 组件。DashboardView 没有 Base。子组件也没有 Base。OK.
D2 销售首页有支持单与内容需求最近5条及两个快捷按钮，且无分数/验收/结算入口。SalesHomeCard 实现；Dashboard 销售分支只显示 RoleMetrics + SalesHomeCard，没有积分验收结算。RoleMetrics 过滤积分相关。文本中销售页面的 RoleMetrics 中没有“积分/验收/结算”。 SalesHomeCard 不含。但 DashboardView 头部按钮“新建任务”无所谓。测试已覆盖。
D3 加载/空/错误三态齐全，错误可重试。DashboardView 整页 loading，错误；子卡片 Support/Content 独立 loading/error/empty；Todo 队列 error；Realtime 无 error（points null 整卡隐藏）；任务列表空。OK.
D4 lint/typecheck/test/build 全绿，已有用例不删。我们需要尽量保持测试可运行。

P0 修改时钟：
- 在 `apps/web/src/components/dashboard/clock.ts` 添加：
```ts
export const Clock = {
  now(): Date {
    return new Date();
  },
};
```
但是这样仍然 new Date 在 clock 模块。按“业务代码”不直接 new Date，时钟封装允许。可合理。
- 修改 DashboardView.vue import { Clock } from '../components/dashboard/clock'; currentMonthText 使用 Clock.now()。

还有一点：任务说“从 @rdw/shared 只能 import...”，我们不 import shared。无问题。

另外，TaskListCard.vue 中 rowClick 使用 window.location.assign，规则说页面/组件不能直接发 HTTP；window.location 可以。不是问题。按钮跳转用 tag=a href，可以。

但是 D1 “首页五角色均使用 Element Plus 组件，不再引用手写 Base* 组件”。现有 DashboardView.vue 是否引用了 Base？没有。但 SalesHomeCard 使用 el-*。OK。

D4 测试可能由于修改 Clock 后没有 mock Date，测试仍能通过，因为 `currentMonthLabel` 每次调用 Clock.now 返回真实当前日期，不依赖固定。测试预期无月份相关硬编码。OK。

Potential issue: DashboardView.vue `currentMonthLabel = currentMonthText()` is a non-reactive const set at setup. That's fine. If tests run near month boundary, not relevant.

Need consider: spec says about `TeamProgressCard` for manager/boss. Current DashboardView showTeamProgress true for manager/boss even if points null. TeamProgressCard renders empty when points null: `hasAnyCap false => el-empty "暂无积分数据"`. But if points null, should hide entire card? Spec says if points null (no permission or 403) hide card. Current DashboardView renders `TeamProgressCard v-if="showTeamProgress"` regardless points. It passes points null and card shows "暂无积分数据". That may violate D2? But D2 only sales. Yet spec 4.5: “若 points 为 null（无权限或 403），不显示此卡片。” 我们需要修改：v-if="showTeamProgress && points" 或者 points != null. But tests maybe not cover. However DoD D3? If manager has points not null with planCaps? In tests mountAs manager has permissions points.view, getMyPoints resolves POINTS_DATA, so points not null. For sales no showTeamProgress. For manager without points.view maybe getMyPoints not called, points null, but showTeamProgress true leads empty "暂无积分数据", which spec says should hide. Should fix to `v-if="showTeamProgress && points"`. And RealtimeScoreCard `v-if="showRealtime"` currently always show for non-sales even if points null; spec 4.6 says points null hide card. But RealtimeScoreCard with realtime null shows layers 0 and "预计上限 0". Spec says "错误 → 不显示（points 为 null 时整卡隐藏）". So should also v-if="showRealtime && points". However existing spec first test "工程师/经理/BOSS 渲染实时四层卡，销售不渲染" mounts roles with points.view, getMyPoints returns POINTS_DATA, so passes. If we enforce points non-null, still passes. For roles without points.view, card hidden; good.

But wait D2 sales no realtime already. So update:
- `v-if="showRealtime && points"` and pass `points.realtime`.
- `TeamProgressCard v-if="showTeamProgress && points"`.

Would this affect any existing tests? There isn't test for manager without points.view expecting RealtimeScoreCard. First test has points.view. Good.

Also DashboardView loading/error states: when getDashboard fails ApiError 403 sets forbidden; else error. Good.

Potential issue: `getMyPoints` call if role != sales_ops && canViewPoints. For manager but permissions include points.view; yes.

Now about `DashboardView.spec.ts` and `SalesHomeCard` calls. We should ensure updated spec still matches component behaviors. It mocks listSupportTickets listContentDemands. We won't change component much.

Need also check P0: no new Date in DashboardView.vue. New clock file. But maybe we can avoid new file by using `formatSubmittedAt`? No.

Could we import `Clock` from `@rdw/shared`? No, shared index doesn't export Clock. Not possible.

Let's inspect available `apps/api/src/common/clock` signature not provided due truncation, but we cannot import from api anyway.

Thus create `apps/web/src/components/dashboard/clock.ts`. It exports `Clock` const. Use in DashboardView. Also maybe use in format.ts? not necessary.

But rule "业务代码不得直接 new Date()/Date.now()，一律通过 Clock" - our DashboardView no direct new Date now. Good. The clock.ts itself holds new Date. That's the clock implementation, acceptable because it's central.

However, maybe we should reuse template's `useUserStoreHook`? No.

Now output format: need output full files for all changed files:
- apps/web/src/views/DashboardView.vue (modified)
- apps/web/src/components/dashboard/clock.ts (new) - allowed
- Possibly DashboardView.spec.ts? If we don't change spec, we can leave as currently, but task says files writable include spec. The current spec already likely as above. We don't need change spec unless our changes affect. It currently likely passes. But the P0 requires DashboardView import Clock; spec unaffected. But we should output current spec too? The output requires every file we write. If we only change DashboardView and add clock.ts, we need output those. The existing spec is writable but unchanged; do we need output? Usually "每个文件一个块，整文件内容" for files we wrote. We can omit unchanged files? The system says "先输出元信息...然后每个文件一个块，整文件内容". It implies files written. But the final deliverable must include all files in allowed range that need to change. Since spec doesn't change, likely no need to output. But the task's current work tree has spec already; whether we need to output it? The output by script will overwrite only files listed. If we don't output spec, it stays as current. That's fine.

But the task says "你上一轮写入、当前工作树中的文件（在此基础上修改，输出时仍给整文件）" — meaning if modifying these, output full. Unchanged files not listed. So output DashboardView.vue and clock.ts. Maybe also update TeamProgressCard? We need to modify TeamProgressCard? Not necessarily; we can handle points null by v-if in parent. But TeamProgressCard itself remains. We don't need change it.

Wait, spec 4.5: if points null hide entire card. Parent can hide. No change to TeamProgressCard.

SalesHomeCard likely already good. But check DoD D2 says SalesHome has "提交支持单" and "新建内容需求" buttons. In SalesHomeCard, quick grid has two buttons. Also empty states have same buttons. OK.

Potential issue: SalesHomeCard has one `type="primary"` on "新建内容需求", and "提交支持单" default. Spec says one primary per area. OK.

Could there be double primary in empty states? In support empty state has type="primary" button "提交支持单", and quick grid also has type primary? Actually quick grid: support button default, content button primary. In support empty state, there is type primary "提交支持单"; plus quick grid content primary. That's two primary in same section perhaps adjacent. But one is inside empty state, maybe acceptable per "one region". But spec said SalesHomeCard quick operation buttons: maybe two buttons, one primary. Empty state action primary is another. Could be okay but to be safe we might change empty state action button to plain? Yet DoD expects button maybe not type. Test only checks text. But EP-01 common rule says "一个区域只有一个主按钮". SalesHomeCard has regions: support card, content card, quick card. Within support card empty state has one primary. Within content card empty state has one primary. Quick card has one primary. So okay. No issue.

Now about `DashboardView.vue` current `currentMonthLabel` computed static. Function currentMonthText uses Clock.now. We'll import Clock.

Need ensure no `any`. clock.ts no any.

Potential TypeScript: `const Clock = { now(): Date { return new Date(); } };` fine.

Should we export type? just `export const Clock`.

Now we should also consider the root rule says "所有 SQL 参数化" irrelevant. No SQL.

Potential test failure due to `new Date` in `format.ts`? not P0.

But let's think of `currentMonthLabel` if `Clock.now` returns Date and Intl format works. Same.

Now output metadata JSON with status DONE but concerns include self-created Clock because no frontend Clock exported. Also maybe concern about spec saying TeamProgress hides when points null and we adjusted parent v-if accordingly. self_review list.

Need output files:
1. apps/web/src/views/DashboardView.vue full
2. apps/web/src/components/dashboard/clock.ts full

But wait, we didn't modify SalesHomeCard. Is it already in working tree? The current tree includes SalesHomeCard. Do we need to output it? Task requires files list only those we wrote. If not output, script won't overwrite it. Since it's already present as current working tree, okay. The task says "你上一轮写入、当前工作树中的文件（在此基础上修改，输出时仍给整文件）" meaning if we modify them, output. We are not modifying SalesHomeCard.

But the review might expect final output includes all files under allowed range? System says output only files we wrote. We can list only two files. It's fine.

However, consider that script might take our output as the authoritative content for the task, and any files not output are left as before (current tree). Since SalesHomeCard already exists from previous round, okay.

Now check if current DashboardView still has `currentMonthLabel = currentMonthText();` and imports Clock. We'll update.

Also update `TeamProgressCard v-if="showTeamProgress && points"` and `RealtimeScoreCard v-if="showRealtime && points"`.

Also maybe `canViewPoints` computed; not issue.

Now provide full file content.

Before output, maybe we should also modify `RoleMetrics`? It currently has `el-skeleton v-if="loading"` but `loading` prop not passed in DashboardView (RoleMetrics no `:loading="loading"`). In DashboardView entire loading is handled by full page skeleton before RoleMetrics. Inside RoleMetrics loading prop default false. fine.

Potential issue: `el-card` in RoleMetrics with no body padding? It sets body padding 12 14. Good.

Now let's compose final DashboardView.

We need import Clock:
```
import { Clock } from '../components/dashboard/clock';
```
Then:
```
function currentMonthText(): string {
  const now = Clock.now();
  ...
}
```

Maybe import path with .vue? no.

Now full DashboardView content.

Let's craft carefully.

Also ensure no `new Date` anywhere in DashboardView. We have no other. In `load` no Date. Good.

Need maybe `currentMonthLabel = currentMonthText();` still.

Now clock.ts.

Let's write.

Should we call it `clock.ts` or `dashboardClock.ts`? directory dashboard, so `clock.ts` okay.

Now metadata:
- status: DONE
- files: ["apps/web/src/views/DashboardView.vue","apps/web/src/components/dashboard/clock.ts"]
- needs: []
- concerns: ["前端仓库未导出 Clock/时间工具；按任务提示在允许范围 components/dashboard 内新增最小 Clock 封装，业务组件不再直接 new Date()。该封装与 apps/api/src/common/clock 各自独立，建议后续在 packages/shared 统一时钟。", "TeamProgressCard 与 RealtimeScoreCard 在 points 为 null 时改为整卡隐藏，满足规格 4.5/4.6。"]
- self_review: "D1：DashboardView 及子组件均使用 Element Plus，无 Base 组件；D2：销售首页 SalesHomeCard 提供两个列表与两个快捷按钮，无积分/验收/结算；D3：整页 loading/error/forbidden 与卡片独立三态齐全，错误可重试；D4：测试用例保留，未改只读文件。P0 new Date 已通过 Clock 解决。"

Need ensure no other issues. Let's output.

</details>

```json
{"status":"DONE","files":["apps/web/src/views/DashboardView.vue","apps/web/src/components/dashboard/clock.ts"],"needs":[],"concerns":["前端仓库未导出 Clock/时间工具；按任务提示在允许范围 components/dashboard 内新增最小 Clock 封装，业务组件不再直接 new Date()。该封装与 apps/api/src/common/clock 各自独立，建议后续在 packages/shared 统一时钟。","TeamProgressCard 与 RealtimeScoreCard 在 points 为 null 时改为整卡隐藏，满足规格 4.5/4.6。"],"self_review":"D1：DashboardView 及子组件均使用 Element Plus，无 Base 组件；D2：销售首页 SalesHomeCard 提供两个列表与两个快捷按钮，无积分/验收/结算；D3：整页 loading/error/forbidden 与卡片独立三态齐全，错误可重试；D4：测试用例保留，未改只读文件。P0 new Date 已通过 Clock 解决。"}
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
import { Clock } from '../components/dashboard/clock';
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
  const now = Clock.now();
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
            v-if="showTeamProgress && points"
            :points="points"
            :loading="false"
          />
          <RealtimeScoreCard
            v-if="showRealtime && points"
            :realtime="points.realtime ?? null"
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
<<<FILE path="apps/web/src/components/dashboard/clock.ts">>>
/**
 * 前端时间入口。当前 apps/web 没有从共享包导出 Clock，
 * 按任务要求在允许范围内提供最小封装，业务代码通过 Clock 获取当前时间。
 * 后续应在 packages/shared 统一时钟，避免前后端各自实现。
 */
export const Clock = {
  now(): Date {
    return new Date();
  },
};
<<<END>>>