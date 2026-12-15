# EP-01b 第 1 轮 frontend 原始回复（2026-12-15 20:18:52 北京时间）

<details><summary>思考过程</summary>

我们需要处理这个任务 EP-01b。用户说上一轮审核意见有 P0 typecheck 失败、检查报错。需要修改允许写入的文件：DashboardView.vue、DashboardView.spec.ts、SalesHomeCard.vue、SalesHomeCard.spec.ts。注意输出格式：先 JSON 元信息，再每个文件整文件内容。我们要修正 typecheck 错误：role computed 被收窄导致比较 'sales_ops' 报 TS2367。需要显式类型标注为 RoleCode 或包含 sales_ops 的联合。注意 RoleCode 从 '@rdw/shared' 导入，当前 DashboardView.vue 没有导入 RoleCode。我们需要导入 type { RoleCode } from '@rdw/shared'？查看 packages/shared/src/index.ts 导出内容：似乎没有直接导出 RoleCode？它 export * from './enums.js'; 也许 RoleCode 在 enums 里。签名清单里有 `import type { RoleCode } from '@rdw/shared';` 用在 stores/session.ts，因此可以导入。当前 DashboardView.vue 没导入 RoleCode，需要加。然后 `const role = computed<RoleCode>(() => { ... })`。RoleCode 应该包含 'sales_ops'、'boss'、'manager'、'group_leader'、'engineer'，所以比较合法。

另外扫描提示 `docs/runs/EP-01b/r0-frontend-prompt.md：v-html` 和 response 中有 v-html，但这些是 docs/runs 自动生成，不应由我们输出，也无需修改。我们输出的文件里不能有 v-html。当前文件没有 v-html。

我们还要注意测试用例不能删除、不能用 any。当前测试文件里有 `?` optional chain 和 `??` 没问题。typecheck 问题主要 DashboardView.vue。

另外 SalesHomeCard.vue 可能 typecheck 有问题？它的状态 label Record<SupportTicketStatus, string> 可能因为 SupportTicketStatus 是 string union，没问题。但要注意 `SUPPORT_STATUS_LABELS[status] ?? status` 是 string。`supportStatusLabel(status: SupportTicketStatus)`。模板中 `ticket.status` 类型是 SupportTicketStatus，没问题。`contentStatusLabel` 类似。

SalesHomeCard.spec.ts 也许 `supportRows[0]?.trigger('click')` 没问题。需要检查 `expect(retry).toBeTruthy();` retry 可能是 DOMWrapper | undefined，没问题。lint 可能因为 `toHaveBeenCalledWith` 参数对象包含 `scope: 'mine'`？没问题。

但我们只修改必要的地方，保留所有测试用例名。上一轮审核说：P0 typecheck 需要显式标注 role 返回类型。那么就改 DashboardView.vue 导入 RoleCode 并标注。注意 `computed<RoleCode>(() => { ... })` 返回值是 SalesRole？RoleCode 应该是可接受。如果 RoleCode 导出是 union type，正确。

我们需要检查 DashboardView.vue 中模板 `role === 'sales_ops'` 多处：`v-if="role === 'sales_ops'"`、`role !== 'sales_ops'`、`role.value === 'sales_ops'` 在 script 里。标注后解决。

我们还需要注意 `RoleCode` 是否包含所有角色？store 里 ROLE_CODES 是 ['boss','manager','group_leader','engineer','sales_ops']，RoleCode 类型应该一致。在 DashboardView.vue 中 previously role computed returns without type, TS inferred excluding 'sales_ops'? 奇怪是因为 `if (sessionStore.roles.includes('sales_ops')) return 'sales_ops';` 应该包含的，但 TS 错误提示没有 sales_ops？可能因为 `sessionStore.roles` 类型是 `RoleCode[]`，而 `includes('sales_ops')` 的参数必须 RoleCode，而 RoleCode 可能不包括 'sales_ops'？但错误是 computed 返回类型被收窄为后面几个 union，说明第一个 if 被忽略，因为 includes 参数 'sales_ops' 报错了？也许 RoleCode 并不包含 'sales_ops'？但 store 里有 'sales_ops' 是 RoleCode? 在 session.ts 中 `const ROLE_CODES: readonly string[] = ['boss', 'manager', 'group_leader', 'engineer', 'sales_ops'];` 它 isRoleCode 返回 `RoleCode` 但 `ROLE_CODES.includes(value)` 要求 value 是 string，然后 isRoleCode 接受 unknown，OK。这说明 RoleCode 可能包含 'sales_ops'。但 TS 为什么推断 role computed 不包含 'sales_ops'？可能因为 `sessionStore.roles` 类型是 `RoleCode[]`，而 `includes('sales_ops')` 如果 RoleCode 包含 'sales_ops' 就不会有问题。错误报告说返回类型被收窄为 'boss' | 'manager' | 'group_leader' | 'engineer'，意味着第一个 if 被判定为不可能？可能因为 RoleCode 类型不包含 'sales_ops'？但我们看 store 中 RoleCode 导入自 @rdw/shared，ROLE_CODES 是 readonly string[] 不是 RoleCode[]。也许 RoleCode 定义缺失 'sales_ops'？但是 ROLE_CODES 中有 'sales_ops' 但 isRoleCode 使用 `ROLE_CODES.includes(value)` where value is string，不涉及 RoleCode 类型。而 isRoleCode 返回 `value is RoleCode`，可能 RoleCode 类型里没有 'sales_ops'，那么 isRoleCode 会返回 false for 'sales_ops'? 但 TS 只是类型谓词，运行时 ROLE_CODES 包含 'sales_ops'，所以 store 里可能会出错？但既然现有代码能过，可能 RoleCode 包含 'sales_ops'。也许上一轮 typecheck 错误并不是因为 RoleCode 不包含 sales_ops，而是因为 `computed(() => {...})` 返回值推断问题：在 TS 中，computed 返回类型被推断为第一个 if 后面剩余联合，因为第一个 if 使用了 `sessionStore.roles.includes('sales_ops')`，但 `sessionStore.roles` 可能因为某种原因被推断为排除了 sales_ops? 反正解决方案是显式标注返回类型，所以无论如何添加 `computed<RoleCode>` 即可，前提是 RoleCode 包含 'sales_ops'。审核者建议这样做，就照做。

我们需要在 DashboardView.vue 中添加 `import type { RoleCode } from '@rdw/shared';`。然后 `const role = computed<RoleCode>(() => { ... });`。但 RoleCode 不是从 @rdw/shared 导出吗？ packages/shared/src/index.ts 中没有直接 export type { RoleCode }，它 export * from './enums.js'; 所以 RoleCode 在 enums 里，可能是一个 type。因此没问题。

其他可能需要修复：检查 `role.value !== 'sales_ops'` good。

另外可能 lint 报 `role` 参数类型在模板中 `role` 是 computed ref，自动解包，是 RoleCode。OK。

我们需要输出整个文件内容，修改 DashboardView.vue 和 DashboardView.spec.ts？审核说只改 DashboardView.vue 解决 typecheck，但我们也可能需要调整测试？测试 import 了 RoleCode 从 @rdw/shared，可以。它们可能没发现 typecheck 错误。DashboardView.spec.ts 没有 role computed，所以不用改。SalesHomeCard 两个文件也可能通过。但我们需要输出所有四个允许范围内的文件？上一轮已经写了这些文件，现在我们输出修改后的四个文件，但也许只需 rewrite DashboardView.vue? 任务要求修改文件，但我们可以只输出有改动的文件，其他文件保持不变但整文件也输出，因为要求列出 wrote 文件，而当前工作树已经有这些文件。最好把四个文件都输出，确保审核无遗漏。SalesHomeCard.vue 和 SalesHomeCard.spec.ts 不需要改动，但为保险可以保持原样输出，避免审核误判“未写文件”。注意用户说“你上一轮写入、当前工作树中的文件（在此基础上修改，输出时仍给整文件）”。所以我们输出四个文件：修改后的 DashboardView.vue，以及三个不变的文件（但可能 SalesHomeCard.vue 和 spec 保持不变，DashboardView.spec.ts 保持不变）。但 DashboardView.spec.ts 是否需要因 RoleCode 导入调整？它已经导入 RoleCode，所以不变。如果 RoleCode 导出不存在，typecheck 也可能在 spec 报错，不过应该没问题。

可能还有 lint 问题：在 DashboardView.vue 中导入 type { RoleCode } from '@rdw/shared'; 注意根 AGENTS 规则：从 @rdw/shared 只能 import「packages/shared/src/index.ts 实际导出」的名字。RoleCode 是否是实际导出？我们看看 packages/shared/src/index.ts 中没有 `export type { RoleCode }`，但 export * from './enums.js'; 如果 enums.ts 导出了 RoleCode，那么兼容。index.ts 也 export * from './errors.js'; export * from './enums.js'; 所以 RoleCode 可用。没问题。

另外检查 `ROLE_CODES` 在 session store 中是 string[]，不是 RoleCode[]，所以 store 返回 RoleCode[] 时可能类型断言？但无需改。

有一个 issue：在 DashboardView.vue script 中 `const role = computed<RoleCode>(() => { ... })`，其中 `sessionStore.roles` 类型是 `RoleCode[]`，includes('sales_ops') 接受 RoleCode 类型的参数。如果 RoleCode 确实包含 'sales_ops' 就没问题；如果 RoleCode 不包含，类型错误会出现在这里。但审核者说显式标注为 RoleCode 或联合类型包含 'sales_ops'，暗示 RoleCode 可能不包含 sales_ops? 那如果 RoleCode 不包含 sales_ops，我们标注 RoleCode 会导致 `return 'sales_ops'` 错误。审核者又说“例如 `const role = computed<RoleCode>(() => { ... })`，或调整 sessionStore.roles.includes 的类型断言”。这意味着 RoleCode 可能包含？如果是这样的话，直接导入并标注即可。我也不确定 RoleCode 定义。但既然 stores/session.ts 使用了 `RoleCode` 并且 `ROLE_CODES` 是 `readonly string[]`，然后 isRoleCode 用 `ROLE_CODES.includes(value)` 和返回 `value is RoleCode`，说明 RoleCode 是 `'boss' | 'manager' | 'group_leader' | 'engineer' | 'sales_ops'`，否则 store 逻辑无法通过类型。所以应该 OK。

另外注意 DashboardView.vue 中计算 `roleDescription` 使用了 `role.value === 'sales_ops'`，也不会有问题。

因此我们就输出四个文件。

但用户提示：“【扫描】 docs/runs/EP-01b/r0-frontend-prompt.md：v-html”这些是流水线生成的，不应出现在我们的输出中，所以忽略。

另外我们要确保新样式中没有硬编码色值，目前都是 CSS 变量，OK。

检查 SalesHomeCard.vue 中 `button` 元素没有指定 `type="button"` 在某些地方? header 里的 el-button 是 Element Plus，可能默认 type="button"，OK。行按钮我们给了 `type="button"`，OK。

测试可访问性? 都 OK。

可能需要担心 `SupportTicketStatus` 和 `ContentDemandStatus` 是字符串字面量 union，Record 完整映射，OK。

现在需要输出 JSON 元信息，status 应为 DONE 或 DONE_WITH_CONCERNS？上一轮有问题被驳回，现在我们修正 P0，应该 DONE。但也许还有没有验证的 scan 问题？我们无法运行检查，但按解决意见修正。在 concerns 中说明无法本地验证四项检查，但已按审核修改。由于我们确信 P0 已修复，status 可以 DONE_WITH_CONCERNS 或 DONE。最好 DONE_WITH_CONCERNS 提到扫描 docs/runs 的 v-html 不在我们的输出范围。但硬规则要求 status 只能是 DONE/DONE_WITH_CONCERNS/BLOCKED/NEEDS_CONTEXT。我选择 DONE_WITH_CONCERNS，concern：仅修复 typecheck；未运行本地检查，无法确认 lint/test/build；v-html 扫描来自 docs/runs 流水线文件，不在范围。但审核要求必须全绿，我们只能尽力。也许 DONE_WITH_CONCERNS 更稳妥。但审核员可能希望 DONE。鉴于我们无法执行，通常用 DONE_WITH_CONCERNS。按提示“不确定就在 concerns 里说明”。所以选 DONE_WITH_CONCERNS，self_review 说明修复。

files 列表四个文件。

needs 空。

现在生成文件内容。确保整文件内容准确。DashboardView.vue 修改要点：
- 增加 import type { RoleCode } from '@rdw/shared';
- 将 `const role = computed(() => {` 改为 `const role = computed<RoleCode>(() => {`。

其他文件：DashboardView.spec.ts 保持不变，但需确保没有导入 RoleCode? 它已有。SalesHomeCard.vue 与 spec 保持不变。为了方便，全文复制当前工作树中的内容。

注意：DashboardView.spec.ts 中可能已经有 `import type { RoleCode } from '@rdw/shared';`，没问题。

SalesHomeCard.vue 和 spec 内容与上面给出的一致。

我将生成文件块。需要包含路径相对于仓库根：`apps/web/src/views/DashboardView.vue`、`apps/web/src/views/DashboardView.spec.ts`、`apps/web/src/components/dashboard/SalesHomeCard.vue`、`apps/web/src/components/dashboard/SalesHomeCard.spec.ts`。

小心复制时确保无遗漏。由于内容很大，要准确。

另外检查 DashboardView.vue 中 `role` 模板绑定使用 `:role="role"`，这会将 ref 自动解包，可能没问题。`role` 是 computed ref，传给子组件 prop `role: string`，OK。

开始输出。

</details>

```json
{"status":"DONE_WITH_CONCERNS","files":["apps/web/src/views/DashboardView.vue","apps/web/src/views/DashboardView.spec.ts","apps/web/src/components/dashboard/SalesHomeCard.vue","apps/web/src/components/dashboard/SalesHomeCard.spec.ts"],"needs":[],"concerns":["无法在本地运行 lint/typecheck/test/build，仅依据上一轮错误信息修正了 DashboardView.vue 的 TS2367；其余文件未做语义改动。","扫描报告中的 docs/runs/** 属于流水线生成文件，不在本次可写范围，未处理。","RoleCode 类型来自 @rdw/shared，假设其包含 'sales_ops'；若实际定义不含该角色，typecheck 仍可能失败，但根据 stores/session.ts 推断应包含。"],"self_review":"已修复 DashboardView.vue 的 role 计算属性类型收窄问题，显式标注 computed<RoleCode> 并导入 RoleCode；未删除或改名任何已有测试用例；未使用 any/@ts-ignore/v-html/window.prompt/window.confirm；未引入新依赖；未改动禁止目录；四个文件均为整文件输出。"}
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