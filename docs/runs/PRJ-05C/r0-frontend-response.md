# PRJ-05C 第 0 轮 frontend 原始回复（2026-12-16 02:54:48 北京时间）

<details><summary>思考过程</summary>

We need produce 3 files: ProjectDetailView.vue, spec, and api/projects.ts. Must follow spec exactly. Need inspect existing api/projects.ts already provided. Need append listProjectTasks, listProjectStatusLogs, types, normalization using robust helpers already defined. Need implement view. Need tests 14 cases. Need ensure lint/typecheck/test/build. Need consider route mock, Vue Router useRoute/useRouter. We need import El components or use globally? Existing SupportDetailView imports individual from element-plus, TaskDetailView uses el- elements global? It imports ElMessage only and uses el- tags, since ElementPlus registered globally. Specs mention global plugins in tests. We can use kebab tags in template and import necessary icons maybe no icons. Need not import ElButton etc if global? In script setup, using template tags auto resolves with global components. But typecheck with vue-tsc may require components? Since Element Plus globally registered, no imports required in template. But we might use ElMessage? no. We need maybe ElTag etc in template only. However for typecheck of template events, global components okay. Could import ElMessage not needed. We'll not import any EP component except maybe none. But in template use `<el-tabs>`. For tests, mount global plugins. This is fine.

Need decide `ProjectStatus` type already in projects.ts: `'active' | 'paused' | 'completed' | 'cancelled'`. Existing ProjectSummary status typed ProjectStatus. Task requirement append types.

Need implement api functions using existing normalizer helpers. Note existing `toNumber` returns 0 if invalid/undefined, but for null we need null. Use asRecordList. We can define normalizeProjectTask. Need `fixed_points` possibly null. Use `toNullableNumber`. We need `predecessor_task_id` possibly null. Ensure `id`, `owner_id`, etc. For `progress`, `plan_days`, `predecessor_lag_days` Number. `fixed_points`: if null preserve null, else Number. `toNullableNumber` helper. Need export functions.

Potential issue: existing `asRecordList` filters only isRecord; for mapping result items, item typed Record. We can use. Should not modify existing exports? Appending okay.

Need view. Let's design.

Script setup:
```
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ApiError } from '../../api/client';
import {
  getProject,
  listProjectTasks,
  listProjectStatusLogs,
  type ProjectDetail,
  type ProjectTask,
  type ProjectStatusLog,
  type ProjectStatus,
} from '../../api/projects';
```
Route & router.

State:
```
const route = useRoute();
const router = useRouter();
const loading = ref(true);
const error = ref('');
const notFound = ref(false);
const project = ref<ProjectDetail | null>(null);
const tasks = ref<ProjectTask[]>([]);
const statusLogs = ref<ProjectStatusLog[]>([]);
const activeTab = ref<'overview' | 'tasks' | 'members'>('overview');
const projectId = computed(() => String(route.params.id ?? ''));
```
Need initTabFromQuery before/onMounted. Could call immediately setup:
```
function normalizeTab(value: unknown): 'overview' | 'tasks' | 'members' { ... }
function initTabFromQuery() { activeTab.value = normalizeTab(route.query.tab); }
initTabFromQuery();
```
But in tests, useRoute mock query set before mount? We'll handle. In actual setup works.

`handleTabChange`:
```
function handleTabChange(name: string | number): void {
  const value = String(name);
  if (value !== 'tasks' && value !== 'members' && value !== 'overview') return;
  activeTab.value = value;
  void router.replace({ query: { ...route.query, tab: value === 'overview' ? undefined : value } });
}
```
But TypeScript with `tab: undefined` in query may complain due router types expecting LocationQueryValueRaw etc. Existing spec says okay. We can use `...route.query, tab: value === 'overview' ? undefined : value`. Could fail type if query type is Record<string, LocationQueryValue | LocationQueryValue[]>; value string okay, undefined maybe accepted? Let's see maybe LocationQueryValueRaw = string | number | null | undefined, yes.

Need format functions:
```
function formatDateTime(value: string): string { ... }
function formatDateOnly(value: string | null): string {
 if (!value) return '';
 const date = new Date(value); if invalid return value;
 const parts = new Intl.DateTimeFormat('zh-CN', { timeZone:'Asia/Shanghai', year:'numeric', month:'2-digit', day:'2-digit' }).formatToParts(date)
 pick...
 return `${year}-${month}-${day}`;
}
```
For paused alert date. If paused_at null show only.

Status labels:
Project STATUS_META with `ElTagType` type. Use record:
```
type ElTagType = 'primary' | 'success' | 'warning' | 'info' | 'danger';
const PROJECT_STATUS_META: Record<ProjectStatus, {label:string;type:ElTagType}> = {...};
```
But project.status typed ProjectStatus, so fine. For computed unknown value? Type safe. Could fallback. Need `projectStatusMeta` computed:
```
const projectStatusMeta = computed(() => PROJECT_STATUS_META[project.value?.status ?? 'active'] ... )
```
But if status possibly unknown? Already typed, no.

Task STATUS_TEXT and statusTagType as spec (copy+closed).
```
const TASK_STATUS_TEXT: Record<string,string> = { draft:'草稿', todo:'未开始', active:'进行中', blocked:'阻塞', pending:'待验收', accepted:'已验收', rejected:'已打回', cancelled:'已取消', closed:'已关闭' };
function taskStatusText(status:string){ return TASK_STATUS_TEXT[status] ?? status; }
function taskStatusTagType(status:string): ElTagType { if ... closed and accepted return 'primary'; }
```
Need status log from/to mapping also uses TASK_STATUS_TEXT? It says status logs statuses are project status? Actually from_status/to_status are project statuses? Spec section 5.3 says from_status → to_status with中文映射, likely project status mapping. But status log example uses active/completed (project status), so use project status mapping. `projectStatusLabel(status: string)` maybe use PROJECT_STATUS_META but unknown fallback. For status log, statuses string maybe project statuses. Use `projectStatusText`.
```
function projectStatusText(status:string): string { return PROJECT_STATUS_META[status as ProjectStatus]?.label ?? status; }
```
Need in template.

`projectStatusMeta` uses computed fallback for unknown? Since status typed ProjectStatus, no unknown. In status logs use function. Could have `statusTextForProject` function.

`load`:
```
async function load(): Promise<void> {
 loading.value = true;
 error.value = '';
 notFound.value = false;
 try {
   const [detail, taskRows, statusLogRows] = await Promise.all([
     getProject(projectId.value),
     listProjectTasks(projectId.value),
     listProjectStatusLogs(projectId.value),
   ]);
   project.value = detail;
   tasks.value = taskRows.items;
   statusLogs.value = statusLogRows.items;
 } catch (cause) {
   project.value = null;
   tasks.value = [];
   statusLogs.value = [];
   if (cause instanceof ApiError && cause.status === 404) notFound.value = true;
   else error.value = messageOf(cause, '加载项目失败，请稍后重试');
 } finally { loading.value = false; }
}
```
But spec says if detail 404 and tasks also 404, only once. Promise.all rejects from getProject likely first. okay.

But detail success and task fails => catch, error shown. Good.
Should status logs failure be silent? Spec 5.3 says status logs request failure silent and doesn't affect main content; but current load with Promise.all would fail whole page. Spec load logic in 5.8 says "三个请求并行" and Promise.all; if any fails error. However 5.3 says status logs loading failure doesn't affect main content. Contradiction. Section 5.8 load code uses Promise.all and says any request fail into catch; if detail successful but task fails show error. It doesn't mention status logs fail silent. But 5.3 explicitly says status logs load fail not affect main content. Need reconcile: Could implement separate catch for status logs, but Promise.all with three will fail if status logs fails. Spec's load code in 5.8 maybe authoritative says Promise.all. But DoD item 8: status logs (empty shows...), not mention silent fail? Actually DoD 8 says timeline. Requirements earlier "状态日志加载失败不影响主内容显示（静默失败，显示「暂无状态变更记录」）". So implement status logs separately or catch its error. But spec 5.8 "数据来自...三个请求并行" says use Promise.all. We can use `Promise.allSettled` or fetch main and status logs separately. But DoD D3 says three requests parallel. Could do `const [detail, taskRows] = await Promise.all([...]);` and separate `listProjectStatusLogs` catch? Then not all three parallel? We can start all concurrently with `Promise.allSettled`, then handle. Or:
```
const [detailResult, taskResult, logResult] = await Promise.allSettled([...]);
if detail fulfilled... tasks...
if log fulfilled set; else keep []
if detail rejected handle.
```
This ensures status log failure silent and tasks/detail failure error (if detail fails). But need distinguish 404. However if detail fulfilled and task rejected, error. If detail rejected and log also maybe no matter. This is semantically best and matches requirements. The spec's load code is suggested but not strictly? The任务 says "规格对已有代码的描述与实际不一致以实际代码为准, 在其基础上追加" but here spec includes code. We can deviate if spec internal conflict? Better follow stricter: silent status log failure. We'll implement with allSettled. Need tests? They mock resolved mostly. For error tests: getProject reject, listProjectTasks reject, listProjectStatusLogs maybe reject. Error should show. Fine. For no test for silent logs? D2 includes status logs empty, not failure. No issue.

But `Promise.allSettled` typing: `const [detailResult, taskResult, logResult] = await Promise.allSettled([getProject(id), listProjectTasks(id), listProjectStatusLogs(id)]);`
Then:
```
if (detailResult.status === 'fulfilled') project.value = detailResult.value; else { handle cause; project=null etc; }
if (taskResult.status === 'fulfilled') tasks.value = taskResult.value.items; else if (!detailFailed) { error...; project=null; }? 
```
Need robust. The main detail should be required. Could simply:
```
if (detailResult.status === 'rejected') {
  const cause = detailResult.reason;
  project=null; tasks=[]; logs=[];
  if (cause instanceof ApiError && cause.status===404) notFound=true; else error=...;
} else {
  project.value = detailResult.value;
  if (taskResult.status === 'fulfilled') tasks.value = taskResult.value.items; else { error = messageOf(taskResult.reason, ...); project=null? }
}
if (logResult.status === 'fulfilled') statusLogs = ...
```
But if task fails and detail succeeds, spec says show error. Should set error and maybe keep project? Spec says "显示错误态". The error template only if `error` true, before project. So set error even if project set; template priority error after skeleton before notFound? We need order. Spec: 1 loading; 2 404; 3 other error; 4 data. If error true and project also set, error shown. okay. Need not set project=null necessarily. But should clear tasks maybe. If task error set error. Could set project still. But maybe okay.

However test mocked only getProject rejects + tasks etc rejects. detailResult rejects. fine. There is no test for detail success task fail. okay.

Simpler implement separate:
```
const [detail, taskRows] = await Promise.all([getProject, listProjectTasks]);
project=detail; tasks=taskRows.items;
try { statusLogRows= await listProjectStatusLogs... } catch { statusLogs=[]; }
```
This parallelizes only first two; status log starts after? Actually if we launch after, not parallel with first two. Requirement "三个请求并行". So allSettled better.

We'll implement allSettled.

Need `messageOf(cause, fallback)`.

Computed:
`planPeriod` maybe:
```
function planPeriodText(): string {
 const p = project.value; if (!p) return '—';
 if (p.plan_start && p.plan_end) return `${p.plan_start} ~ ${p.plan_end}`;
 return '—';
}
```
But both? use if either null -> '—'.
`taskCompletion`: `${project.task_accepted} / ${project.task_total}`
`progressText`: `${project.progress}%` maybe progress component plus text? Spec says progress el-progress shows %. In test expects '71%' maybe `el-progress` renders? Element Plus progress might render text. The test can check project.progress in text maybe. Need ensure text visible. Could include `<span>{{ project.progress }}%</span>` separately in property. But if also el-progress with `:show-text="true"`, duplicate. Better property panel: `el-progress :percentage="project.progress" :stroke-width="8" :show-text="true"`; this renders text "71%" inside component. Test can find text. In overview info bar, progress also maybe. We'll use same.

Need data-testid maybe not necessary. Spec doesn't require but existing tests may query text. We'll add some classes.

Template structure:
```
<section class="project-detail">
  <ElSkeleton v-if="loading" :rows="8" animated class="project-detail-skeleton" />
  <ElEmpty v-else-if="notFound" description="项目不存在或无权查看">
    <template #extra> maybe? For el-empty, button default slot? In element-plus, el-empty has default slot for image, description prop, and footer? Actually `<el-empty>` default slot is description? Wait Element Plus ElEmpty supports `description` prop and default slot as description? The docs: default slot is description content? Actually `<el-empty description="...">` and footer via `#footer`? Not sure. To add button, use nested `<template #default>`? In Element Plus, ElEmpty has `image`, `description`, `default` slots? The default slot replaces description, not extra. But spec wants empty + button. Usually use `<el-empty description="..."><el-button>...</el-button></el-empty>` maybe button appears in description slot? It might render. In existing code no extra. Simpler: `<ElEmpty description="项目不存在或无权查看" />` then separate `<div class="project-detail-notfound-actions"><ElButton type="primary" @click="goProjects">返回项目列表</ElButton></div>`. But spec says ElEmpty + ElButton. Could use `<ElEmpty>` with `<template #description>`? Need avoid uncertainty. We can wrap in a centered container and add button below. Tests only check text and button presence. fine.

For error:
```
<ElAlert v-else-if="error" type="error" title="加载失败" :description="error" show-icon />
<ElButton @click="load">重试</ElButton>
```
Could wrap.

Main:
```
<template v-else-if="project">
  <header class="project-detail-head">
    <div class="...">
      <h1>{{ project.name }}</h1>
      <p class="project-detail-no">{{ project.code }}</p>
    </div>
    <div class="project-detail-head-actions">
      <ElTag :type="projectStatusMeta.type" effect="light">{{ projectStatusMeta.label }}</ElTag>
    </div>
  </header>

  <div class="project-detail-grid">
    <div class="project-detail-main">
      <ElTabs v-model="activeTab" @tab-change="handleTabChange">
        <ElTabPane label="概览" name="overview">
          <div class="project-overview">
            <section class="plane-card">
              <h2>项目概览</h2>
              <dl class="project-overview-fields">...
```
Need ensure the tabs by default activeTab set. In Element Plus, `v-model` is activeName; names string. `@tab-change` maybe returns TabPaneName. Good.

Info fields: PM, plan period, difficulty, priority, member count, task completion, progress. For priority display maybe ElTag? Could show text. Spec "可用 el-tag" optional. Keep simple maybe text. Need maybe `priorityTagType` function. Not necessary. For progress use `el-progress`. We should include `description` and deliverables and paused alert/logs.

Description:
```
<p v-if="project.description" class="project-description">{{ project.description }}</p>
<p v-else class="project-muted">暂无描述</p>
```
Deliverables:
```
<ul v-if="project.deliverables.length > 0" class="deliverable-list">
 <li v-for="(item,index) in project.deliverables" :key="index" :class="{ 'is-done': item.done }">
  <span class="deliverable-mark">{{ item.done ? '✓' : '○' }}</span>
  <span class="deliverable-text">{{ item.text }}</span>
 </li>
</ul>
<p v-else class="project-muted">未设置交付物</p>
```
Paused alert:
```
<ElAlert v-if="project.status === 'paused'" type="warning" show-icon :title="pausedText" :closable="false" />
```
Status logs:
```
<section class="plane-card">
 <h2>状态变更</h2>
 <el-timeline v-if="statusLogs.length > 0">
  <el-timeline-item v-for="log in statusLogs" :key="log.id" :timestamp="formatDateTime(log.created_at)">
    <p class="status-log-title">{{ projectStatusLabel(log.from_status) }} → {{ projectStatusLabel(log.to_status) }}</p>
    <p class="status-log-reason">{{ log.reason }}</p>
    <p class="status-log-actor">操作人：{{ log.actor_name }}</p>
  </el-timeline-item>
 </el-timeline>
 <p v-else class="project-muted">暂无状态变更记录</p>
</section>
```
But spec says each log display from_status → to_status (中文), reason, actor_name, created_at (formatDateTime). The timestamp via el-timeline-item is created_at. Good.

Task tab:
```
<section class="plane-card">
  <ElTable :data="tasks" class="project-task-table">
   <ElTableColumn label="标题" min-width="200">
     <template #default="{ row }"><router-link :to="`/tasks/${row.id}`" class="task-title-link">{{ row.title }}</router-link></template>
   </ElTableColumn>
   <ElTableColumn prop="owner_name" label="负责人" width="100" />
   <ElTableColumn label="状态" width="90">
     <template #default="{ row }"><ElTag :type="taskStatusTagType(row.status)">{{ taskStatusText(row.status) }}</ElTag></template>
   </ElTableColumn>
   <ElTableColumn prop="start_date" label="计划开始" width="110" />
   <ElTableColumn prop="due_date" label="计划结束" width="110" />
   <ElTableColumn v-if="project.show_points" label="积分" width="80" align="right">
      <template #default="{ row }">{{ row.fixed_points === null ? '—' : row.fixed_points }}</template>
   </ElTableColumn>
  </ElTable>
  <ElEmpty v-if="tasks.length === 0" description="项目下还没有任务" />
</section>
```
If we use `ElTable` with `:data=tasks`, but if tasks empty also ElTable plus ElEmpty? Spec says empty list display el-empty. Could show table only when non-empty:
```
<template v-if="tasks.length > 0"> <ElTable ...> </ElTable> </template>
<ElEmpty v-else description="项目下还没有任务" />
```
Better.

Members tab:
```
<section class="plane-card">
  <template v-if="members.length>0">
    <ElTable :data="project.members">
      <ElTableColumn prop="display_name" label="姓名" ... />
      <ElTableColumn label="角色">
        <template #default="{ row }">
          <ElTag v-if="row.is_pm" type="primary">项目经理</ElTag>
          <span v-else>{{ row.member_role === 'observer' ? '观察者' : '成员' }}</span>
        </template>
      </ElTableColumn>
      <ElTableColumn prop="open_task_count" label="进行中任务数" ... />
    </ElTable>
  </template>
  <ElEmpty v-else description="暂无成员" />
</section>
```
Spec says role: `is_pm=true` → el-tag「项目经理」; `member_role='member'` → 「成员」; observer → 「观察者」. Could use ElTag for PM and plain for others. Test expects "项目经理"标签 (张三); "观察者"(李四). Good.

Right aside:
```
<aside class="project-detail-aside">
 <section class="plane-card">
  <h2>属性</h2>
  <dl class="property-list">
    <div><dt>PM</dt><dd>{{ project.pm_name }}</dd></div>
    <div><dt>状态</dt><dd><ElTag :type="projectStatusMeta.type" effect="light">{{ projectStatusMeta.label }}</ElTag></dd></div>
    <div><dt>计划周期</dt><dd>{{ planPeriodText }}</dd></div>
    <div><dt>难度</dt><dd>{{ project.difficulty }}</dd></div>
    <div><dt>优先级</dt><dd>{{ project.priority }}</dd></div>
    <div><dt>成员数</dt><dd>{{ project.member_count }}</dd></div>
    <div><dt>任务完成</dt><dd>{{ project.task_accepted }} / {{ project.task_total }}</dd></div>
    <div><dt>进度</dt><dd><el-progress :percentage="project.progress" :stroke-width="8" :show-text="true" /></dd></div>
  </dl>
 </section>
</aside>
```
Need no hardcoded width? 280px match. Use CSS var? Width can be px? Spec says colors/spacing only variables, width can px? Yes okay but maybe use 280px. Existing uses 280.

Use `El` prefix in template? Existing Support imports components and uses `<ElSkeleton>`. If globally registered, both kebab and Pascal tags work? Element Plus global components names like `ElSkeleton`; template compiler resolves. In existing SupportDetailView imports explicit; TaskDetailView uses kebab tags. We can use kebab tags consistently. But for `ElButton`, `ElSkeleton`, `ElEmpty`, `ElAlert`, `ElTabs`, `ElTabPane`, `ElTable`, `ElTableColumn`, `ElTag`, `ElProgress`, `ElTimeline`, `ElTimelineItem`, etc. If we use kebab `<el-button>`, etc. I think better kebab to avoid needing imports? But template globally works regardless. Use kebab.

Need maybe import Element Plus icons? No.

Need CSS scoped. Use variables. Include responsive grid.

Potential issue: `RouterLink` in template. Existing project list uses `<router-link>`. We'll use `<router-link>`. Tests stub `RouterLink`. good.

Potential issue in tests: Element Plus ElTable with `prop` maybe renders. We'll check with text queries.

Need spec file. Need 14 cases exactly names. Need implement with vi.mock.

Let's design test. Import from vitest, flushPromises, mount. Import ElementPlus, maybe ElMessage not needed. import ProjectDetailView, types from api/projects. Since vi.mock hoisted, type imports okay. Need mock `../api/projects` with functions and types? In test we can use functions `vi.fn`. But importing types with `import type` not hoisted? `vi.mock` hoisted; `import type` fine. We can use `import { getProject, listProjectTasks, listProjectStatusLogs, type ProjectDetail, type ProjectTask, type ProjectStatusLog } from '../api/projects';` But since vi.mock factory hoisted, imports needed for type use and function refs. In factory, we can't reference top-level imported functions due hoist. Use `vi.fn()`. In tests after mock, imported functions are mocked. `vi.mocked(getProject)` works.

Mock ElementPlus? Need actual ElementPlus plugin. Existing spec says mock `element-plus` maybe only ElMessage; use actual for components. We'll do:
```
vi.mock('element-plus', async (importOriginal) => {
  const actual = await importOriginal<typeof import('element-plus')>();
  return { ...actual, ElMessage: { ...actual.ElMessage, success: vi.fn(), error: vi.fn() } };
});
```
Not necessary but okay.

Mock api client with ApiError class and maybe get? Not needed. But spec wants mock ApiError. We'll include.

Need mock vue-router:
```
const replaceMock = vi.fn();
const pushMock = vi.fn();
vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { id: '1' }, query: {} }),
  useRouter: () => ({ replace: replaceMock, push: pushMock }),
}));
```
But for case 5 need query tab members. We need mutable routeQuery. Could define `let routeQuery: Record<string, unknown> = {};` But hoisted mock factory cannot access top-level variables unless `vi.hoisted`. We can use `vi.hoisted`:
```
const mocks = vi.hoisted(() => ({ routeQuery: {} as Record<string, unknown>, replace: vi.fn(), push: vi.fn() }));
vi.mock('vue-router', () => ({
 useRoute: () => ({ params: { id: '1' }, query: mocks.routeQuery }),
 useRouter: () => ({ replace: mocks.replace, push: mocks.push }),
}));
```
But in beforeEach clear and set routeQuery = {}; replace.mockClear etc.
Need `replace` and `push` accessible in tests: `const { replaceMock, pushMock }`? We can export from hoisted: `const routerMocks = vi.hoisted(() => ({ replace: vi.fn(), push: vi.fn(), routeQuery: {} as Record<string, unknown> }));`
Then use.

But `vi.hoisted` returns object with functions. Fine.

Mock api/projects:
```
vi.mock('../api/projects', () => ({
  getProject: vi.fn(),
  listProjectTasks: vi.fn(),
  listProjectStatusLogs: vi.fn(),
}));
```
Will only mock functions; types not needed at runtime. But the actual module also exports ProjectSummary etc maybe not mocked. The component imports type only, so okay. In test file import type separately. Wait if component imports functions and types from same module, mock factory returning only functions may cause missing type exports? At runtime, type imports removed. okay.

Mock api/client:
```
vi.mock('../api/client', () => ({
  ApiError: class ApiError extends Error { ... },
  get: vi.fn(),
  patch: vi.fn(),
}));
```
Component imports `ApiError` from api/client. Good.

Need `makeProject`, `makeTask`, `makeStatusLog`. Use types. Should be defined after import. But vi.mock hoisted doesn't use them. good.

`mountView`:
```
function mountView() {
  const wrapper = mount(ProjectDetailView, {
    attachTo: document.body,
    global: {
      plugins: [ElementPlus],
      stubs: {
        RouterLink: { template: '<a><slot /></a>' },
      },
    },
  });
  mountedWrappers.push(wrapper);
  return wrapper;
}
```
No pinia needed unless component uses session/composables. It doesn't. But ElementPlus may need? no. We don't use route store.

Need use `flushPromises` after mount to resolve.

`beforeEach`:
```
beforeEach(() => {
  vi.clearAllMocks();
  routerMocks.routeQuery = {};
  routerMocks.replace.mockClear();
  routerMocks.push.mockClear();
  vi.mocked(getProject).mockResolvedValue(makeProject());
  vi.mocked(listProjectTasks).mockResolvedValue({ items: [makeTask()] });
  vi.mocked(listProjectStatusLogs).mockResolvedValue({ items: [] });
});
```
Since vi.clearAllMocks clears mock implementations? In Vitest, `clearAllMocks` only clears calls and instances? It does not reset implementations. But `mockReset` would. So we need set each time anyway.

`afterEach`: unmount, body innerHTML.

Need switch tabs helper:
```
async function switchTab(wrapper, name: string) {
  await wrapper.findComponent({ name: 'ElTabs' }).vm.$emit('tab-change', name);
  await flushPromises();
}
```
But v-model update? When emitting `tab-change`, our handler sets activeTab and router replace; but Element Plus `v-model` might not update from event alone. For rendering new pane, we need set model too. In Element Plus, tabs emit `update:modelValue` and `tab-change`. If we only emit tab-change, activeTab changes because handleTabChange sets ref. That should be enough for v-if within panes? In ElTabs, activeName is `activeTab`, and our handler updates it. The component may not react to that? It should. But the ElTabs internal active may also update? We set ref directly. Fine. But using `wrapper.findComponent({ name: 'ElTabs' }).vm.$emit('tab-change', name)` triggers our handler. It may not trigger ElementPlus internal model update, but our activeTab ref changes, and v-model passes new value, likely fine.

Alternatively click tab elements e.g. `await wrapper.findAll('.el-tabs__item')[1].trigger('click')`; more integration-y but jsdom may require async. The spec recommends findComponent. We'll use `emit`.

For case 11 query update on click tasks. We can use emit and assert replace called with `{ query: { tab: 'tasks' } }`. Good.

But routeQuery initially {}, so `router.replace` called with `{ query: { ...route.query, tab: 'tasks' } }` => `{ query: { tab: 'tasks' } }`. Test says parameters contain query with tab tasks. fine.

Need case 5 routeQuery members. Set `mocks.routeQuery = { tab: 'members' }` before mount. Then getProject resolved. mount, flush, assert active tab and member table. Use `wrapper.find('.el-tabs__item.is-active').text()` contains 成员? Or check member table text includes 张三/李四. But both maybe present in member table only. Overview also maybe PM 张三 in info. To avoid ambiguity, assert active tab label. Good.

Need ensure `initTabFromQuery` reads query at setup. It will. Good.

For "observer 显示观察者、PM 显示项目经理": after switch to members, check table text. The member table will show 项目经理 ElTag and "观察者". Since "张三" is in overview info too, but after activeTab members, overview maybe hidden (`v-if`? ElTabs panes maybe all in DOM? Element Plus may render only active? Actually by default it may render all? It could lazily render? But text might persist in DOM hidden. In test, use `wrapper.html()` might include hidden. Better query visible? Vue Test Utils doesn't respect CSS. We can use table body text `wrapper.find('.project-member-table').text()` maybe includes only table content. Add class to table. Then assert `wrapper.find('.project-member-table').text()` contains 项目经理 and 观察者. Could also check specific rows. We'll add class.

Similarly for tasks, add class `.project-task-table` to table. Then `wrapper.find('.project-task-table').text()` should not contain "积分" or "20" if hidden. But if table not rendered when show_points false? Column v-if, but table is rendered. For case 2, after switch tasks, `wrapper.find('.project-task-table').text()` should not contain 积分 nor 20. However `20` could appear elsewhere? Table text only. okay.

For case 3, `className` table text contains 积分 and 20.

Need maybe ElTable only rendered if tasks.length >0. Good.

Case 1: normal overview, assert `wrapper.text()` contains project name, code, status, PM, progress, task completion. Need `flushPromises`. `wrapper.text()` may include all content; okay. `71%` maybe rendered by `el-progress`. Good. `1 / 3`.

Case 4: 404. Need all three reject with ApiError. But our allSettled detailResult rejects 404; sets notFound true. Tasks/log rejected but no effect. Assert text "项目不存在或无权查看", button "返回项目列表". good.

Case 12: other error. getProject reject ApiError status 500; tasks/log perhaps reject or resolved? Our allSettled: detail rejected -> error set. Task maybe reject with same? In beforeEach if getProject only overridden, tasks still resolved; but detail rejected so error. Should show "加载失败", "服务器内部错误", "重试". Good. Need override listProjectTasks? not necessary. But if detail rejects and tasks resolves. okay. But `Promise.allSettled` waits all; tasks resolved. fine.

Case 5: routeQuery members. Assert active tab and member table.

Case 11: query update. After mount, switch task; assert replace called. Need perhaps reset mock before? `beforeEach` clear. fine.

Case 13 status logs display. Need status logs with active/completed; in overview after mount. Need assert "进行中 → 已完成", "项目完成", "张三". But "张三" appears in PM and overview info; cause `wrapper.text()` contains many. For log actor, maybe query log section. Add class `.project-status-log`? We can add class to timeline item, maybe `.status-log-actor`. Then `wrapper.find('.status-log-actor').text()` contains 张三. We'll add in component.

Case 14 status logs empty: assert "暂无状态变更记录". good.

Need careful with tests for tabs: If we don't switch active panes properly by VM emit, maybe content of all panes still exists? Vue conditional within ElTabPane? Element Plus Tabs uses v-show maybe hides panes. The text might still be in wrapper.text()? Actually `wrapper.text()` includes all text including display:none content. So tests that assert absence of integral after switching tasks may fail if overview contains no "积分" and no "20" maybe okay. For members case, overview contains "成员数" but not "项目经理"? Could be "PM" and "成员数". "张三" appears. Test 6 maybe `wrapper.find('.project-member-table').text()` okay. Need make sure member table is rendered when tab active. If using `v-if`? We can use `v-if="activeTab === 'members'"` outside or rely on ElTabPane lazy? To ensure only active pane in DOM, we can wrap tasks content with `v-if="activeTab === 'tasks'"` and members with `v-if="activeTab === 'members'"`? But inside ElTabPane, if pane not active, content may still be present. If we put content inside `el-tab-pane`, Element Plus maybe renders only active pane by default? I think ElTabPane content is rendered lazily? Actually Element Plus Tabs renders tab pane content always? I recall it uses v-show with `display: none` so all panes remain in DOM. If so, `wrapper.text()` includes hidden text, making absence tests tricky. But tests are queries per table classes. For `wrapper.text()` case 1 okay. For case 10 task empty, maybe we switch and then find `.project-task-empty`? Ensure only one. We'll add data-testids maybe.

Could implement our own `v-show` panes manually to avoid relying on tabs. But spec wants el-tabs. We can put content inside `el-tab-pane`. We can add `v-if` inside pane? The pane itself still exists but content div can be `v-if="activeTab === 'tasks'"`; this condition inside pane and activeTab updated by handler; but when pane hidden and activeTab not tasks, content unmounted. Then switching updates activeTab, content mounts regardless of ElementPlus internal tab model. That's okay. Wait if activeTab updated via handler, our content v-if matches. Even if ElementPlus pane not active due v-model not updated? But activeTab is v-model; it should update. Good.

Implement:
```
<el-tab-pane label="概览" name="overview">
  <div v-if="activeTab === 'overview'" class="tab-panel">...</div>
</el-tab-pane>
<el-tab-pane label="任务" name="tasks">
  <div v-if="activeTab === 'tasks'" class="tab-panel">...</div>
</el-tab-pane>
...
```
Then hidden panes not render content. Good. Tests only query content within active. That's fine.

But when initially activeTab set from query, content overview rendered. Good.

Need note: `el-tab-pane` might be not rendered if v-model? It will still but inner v-if.

Now test switching via VM emit sets activeTab. Good.

Need consider `ElTabs` event name. In Element Plus, event is `tab-change` (kebab in template). When using `wrapper.findComponent({ name: 'ElTabs' }).vm.$emit('tab-change', 'tasks')` should call our handler. Fine.

Potential issue with `router.replace` mock and query. We'll assert.

Need API projects append. But existing normalizer functions already handle. We'll append types before functions or after. Need not modify existing listProjects/getProject. We'll append at bottom or near types. Should ensure `ProjectStatus` type already exported. We append `ProjectTask`, `ProjectStatusLog`.

Need type normalization in `listProjectTasks`: use existing `get`. Response type could simply `{ items: Array<Record<string, unknown>> }`? But we need type safe. We can define helper:
```
function toNullableNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}
```
Then:
```
function normalizeProjectTask(row: Record<string, unknown>): ProjectTask {
  return {
    id: toNumber(row.id),
    task_no: toText(row.task_no),
    title: toText(row.title),
    category: toText(row.category),
    owner_id: toNumber(row.owner_id),
    owner_name: toText(row.owner_name),
    status: toText(row.status),
    progress: toNumber(row.progress),
    start_date: toText(row.start_date),
    due_date: toText(row.due_date),
    plan_days: toNumber(row.plan_days),
    fixed_points: toNullableNumber(row.fixed_points),
    predecessor_task_id: toNullableNumber(row.predecessor_task_id),
    predecessor_lag_days: toNumber(row.predecessor_lag_days),
  };
}
```
Need `toNullableNumber` as above. But if `row.fixed_points` is `null`, `toNullableNumber` should return null. We wrote `if (value === null || value === undefined || value === '') return null;`. Good. For `predecessor_task_id` same. But if `predecessor_lag_days` null? Spec says number, can be 0. okay.

For `ProjectStatusLog` normalize:
```
function normalizeProjectStatusLog(row): ProjectStatusLog {
 id: toNumber(row.id),
 from_status: toText(row.from_status),
 to_status: toText(row.to_status),
 reason: toText(row.reason),
 actor_id: toNumber(row.actor_id),
 actor_name: toText(row.actor_name),
 created_at: toText(row.created_at),
}
```
Then:
```
export async function listProjectTasks(id: string): Promise<{items: ProjectTask[]}> {
 const response = await get<{ items: Array<Record<string, unknown>> }>(...);
 return { items: response.items.map((item) => normalizeProjectTask(isRecord(item)? item : {})) };
}
```
Maybe `get<{ items: Array<Record<string, unknown>> }>` okay; `normalizeProjectTask(item)` expects Record. If item unknown not record? API returns array; but type says Record. okay.

Need ensure `get` returns `{ items: ProjectTask[] }` spec but our implementation returns normalized. fine.

Potential issue: `get` path uses `encodeURIComponent(id)`. existing getProject uses `encodeURIComponent(String(id))`. We'll use same.

Now view detailed. Let's write full file.

Important: No hardcoded hex colors. Use CSS variables. Some CSS uses `width: 280px`, `gap: 12px`, etc okay. Existing uses var. Need no hardcoded color values. Use var. We'll use border etc.

CSS variables available: `--space-4`, `--space-3`, `--radius-lg`, `--surface`, `--surface-2`, `--border`, `--fg`, `--muted`, `--text-xl`, `--text-base`, `--text-xs`, `--text-sm`, `--font-mono`, maybe `--accent`. Use. Existing Support styles include `var(--space-6)`, etc. We'll use. Also `--space-2`? Not sure but likely. We can use `var(--space-3)` and `var(--space-4)`, `var(--radius-lg)`. Fine.

Need class names unique. We'll create:
```
.project-detail { display:flex; flex-direction:column; gap: var(--space-4);}
.project-detail-skeleton { padding: var(--space-6); border: 1px solid var(--border); border-radius: var(--radius-lg); background: var(--surface);}
.project-detail-state { display:flex; flex-direction:column; gap: var(--space-3); align-items:flex-start; }
.project-detail-head { display:flex; align-items:flex-start; justify-content:space-between; gap:var(--space-4);}
...
```

For error state, spec says ElAlert with title and error + retry button. We can:
```
<div v-else-if="error" class="project-detail-state">
  <el-alert type="error" title="加载失败" :description="error" show-icon :closable="false" />
  <el-button type="primary" @click="load">重试</el-button>
</div>
```
For not found:
```
<div v-else-if="notFound" class="project-detail-state">
  <el-empty description="项目不存在或无权查看" />
  <el-button type="primary" @click="goProjectList">返回项目列表</el-button>
</div>
```
Would `el-empty` plus button vertical maybe; CSS. Good.

Need `goProjectList`: `void router.push('/projects')`.

Now template code with user data. Use `project.task_accepted` etc.

Potential issue template `projectStatusMeta` computed type:
```
const projectStatusMeta = computed(() => {
 const status = project.value?.status ?? 'active';
 return PROJECT_STATUS_META[status] ?? { label: status, type: 'info' as ElTagType };
});
```
Since status type ProjectStatus but fallback is safe.

Need `projectStatusLabel` function:
```
function projectStatusLabel(status: string): string {
  return PROJECT_STATUS_META[status as ProjectStatus]?.label ?? status;
}
```
But unknown status can be string. Type assertion okay. Avoid any; using `as ProjectStatus` okay? Hard no "大范围断言" but this is small. Alternatively create record `Record<string, {label,type}>` to avoid. We'll define type `ProjectStatusMeta = Record<string, { label:string; type: ElTagType }>` not only ProjectStatus. Then use `PROJECT_STATUS_META` without as. Let's define:
```
const PROJECT_STATUS_META: Record<string, { label: string; type: ElTagType }> = {...};
const projectStatusMeta = computed(() => {
  const status = project.value?.status ?? 'active';
  return PROJECT_STATUS_META[status] ?? { label: status, type: 'info' };
});
function projectStatusText(status:string){ return PROJECT_STATUS_META[status]?.label ?? status; }
```
Good.

Need `pausedText` computed:
```
const pausedText = computed(() => {
 if (!project.value) return '项目已暂停';
 const date = formatDateOnly(project.value.paused_at);
 return date ? `项目已暂停（暂停于 ${date}）` : '项目已暂停';
});
```
`formatDateOnly` accepts null. If invalid returns original? But if null return ''. Good.
```
function formatDateOnly(value: string | null): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  ...
}
```

Need `formatDateTime`. same as spec. Could use `new Date(value)`; allowed? The AGENTS says time via Clock in backend; frontend formatting with new Date okay? Existing code does. The instruction says "时间一律注入 Clock (apps/api...)" but that's for backend maybe. Frontend existing format uses new Date. We can copy. Fine.

Need `planPeriodText` computed or function:
```
const planPeriodText = computed(() => {
 const current = project.value;
 if (!current || !current.plan_start || !current.plan_end) return '—';
 return `${current.plan_start} ~ ${current.plan_end}`;
});
```
Used twice.

Need `taskCompletionText` computed maybe not.

Now scripts. Let's draft actual file content in mind.

For `projectStatusLabel` in timeline, use `projectStatusText`.

Timeline `el-timeline-item` timestamp. It may render timestamp and content. We'll style. In test find `.status-log-actor`.

Need maybe `el-timeline-item` requires key? yes.

Now api/projects.ts append after existing functions? We need not modify existing. We'll append at bottom. But need use existing helpers, all defined. Good.

Potential issue: `toNullableNumber` uses `Number(value)`. If `value` is boolean true, Number(true)=1; input untrusted, maybe okay. Not critical. Could use existing `toNumber` but null. Fine.

Let's craft full api file as existing + new types/functions. Could insert new types near existing types for readability; but "只追加" maybe append at end fine. We'll append `ProjectTask`, `ProjectStatusLog` and functions. Need no duplicate import. existing import `get` only. Fine.

Checking type `get<{ items: ProjectTask[] }>` vs normalized returns `ProjectTask[]`. We'll use `get<{ items: Array<Record<string, unknown>> }>` and map. But if we use `Record<string, unknown>` all fine. However in code:
```
const response = await get<{ items: Array<Record<string, unknown>> }>(
  `/projects/${encodeURIComponent(id)}/tasks`,
);
return { items: response.items.map((item) => normalizeProjectTask(asRecord(item))) };
```
But `asRecord(item)` returns Record. Since item already Record. okay. But `asRecord` handles unknown. We could:
```
return {
  items: response.items.map((item) => normalizeProjectTask(asRecord(item))),
};
```
Good. But `response.items` maybe not array? get parsed as type, but runtime untrusted. Could use `asRecordList`? But response here not unknown. Yet we want robust normalization per spec "Number()归一化"; not necessarily full runtime validation. Existing module uses normalized with `asRecord`. For a raw `response.items`, TypeScript type says array of Record; okay, but runtime could be anything. We could do:
```
const response = await get<{ items: unknown }>(...);
const items = asRecordList(response.items);
return { items: items.map((item) => normalizeProjectTask(item)) };
```
But `asRecordList` existing filters isRecord. That is more robust. Use `const result = await get<{ items: unknown }>(...)`. Then `return { items: asRecordList(result.items).map(normalizeProjectTask) };`. This avoids type assertion. Similarly logs. Good. Need import `asRecordList` already in file. Yes.

Existing `listProjects` uses `get<{ items: ProjectSummary[] }>` then `response.items.map(item => normalizeProjectSummary(asRecord(item)))`. Our new can follow.

Let's write:
```
export async function listProjectTasks(
  id: string,
): Promise<{ items: ProjectTask[] }> {
  const response = await get<{ items: unknown }>(
    `/projects/${encodeURIComponent(id)}/tasks`,
  );
  return {
    items: asRecordList(response.items).map((item) =>
      normalizeProjectTask(item),
    ),
  };
}
```
Great.

Now tests. Let's write full spec file.

Need import from projects:
```
import {
  getProject,
  listProjectTasks,
  listProjectStatusLogs,
  type ProjectDetail,
  type ProjectTask,
  type ProjectStatusLog,
} from '../api/projects';
```
But vi.mock hoisted and module mocked only functions. The type imports will be erased. fine.
Also import `ElementPlus` from 'element-plus'. Mock element-plus maybe not needed but include.

Need mock ApiError class:
```
vi.mock('../api/client', () => {
  class ApiError extends Error { ... }
  return { ApiError, get: vi.fn(), patch: vi.fn() };
});
```
But then component imports `ApiError` from client; in test we also need to create ApiError. We can import `ApiError` from '../api/client' as type? Actually we need instance for reject. We can either import class from mocked module, but since vi.mock hoisted, export class available? Top-level import `import { ApiError } from '../api/client';` would be mocked. Then use `new ApiError(...)`. This is common. But `vi.mock` factory defines class. Need ensure class constructor parameters. We'll do:
```
import { ApiError } from '../api/client';
...
vi.mock('../api/client', () => {
  class ApiError extends Error { ... }
  return { ApiError, get: vi.fn(), patch: vi.fn() };
});
```
Hoisting means import after mock okay. We can use.

But existing TaskDetailView.spec mocks api/client but then maybe imports `ApiError`? It doesn't import it. We'll import and use.

Need `ElementPlus` mock? We want actual components. We can avoid mocking ElementPlus entirely and just import ElementPlus. The spec says `vi.mock('element-plus')` in section 3.12 but that's just mock ElMessage for actions. Our view doesn't use ElMessage, so no need mock. But to avoid any actual `ElMessage` no. We can just import ElementPlus. But test environment would load ElementPlus; okay. No need mock. However spec "照 TaskDetailView.spec 写法 mock api 模块"; not ElementPlus necessarily. We'll not mock ElementPlus. But if component doesn't use ElMessage, fine.

Need `mountedWrappers: ReturnType<typeof mount>[]` but `mount` generic? In existing they use `ReturnType<typeof mount>[]`. We'll do `const mountedWrappers: ReturnType<typeof mount>[] = []`.

Potential issue `mount` call attaches to body and we don't include pinia. fine.

Need `afterEach`:
```
afterEach(() => {
 for (const wrapper of mountedWrappers.splice(0)) wrapper.unmount();
 document.body.innerHTML = '';
});
```
`document.body.innerHTML = ''` might break teleported elements from Element Plus, but unmnounted.

`switchTab` function:
```
async function switchTab(wrapper: ReturnType<typeof mount>, name: string): Promise<void> {
  wrapper.findComponent({ name: 'ElTabs' }).vm.$emit('tab-change', name);
  await flushPromises();
}
```
But `findComponent({ name: 'ElTabs' })` might not find if Element Plus component name different? In Element Plus, component `ElTabs` name `ElTabs`. Should. Could use `wrapper.findComponent({ name: 'ElTabs' })`. Existing spec uses same.

Now case definitions with exact names.

Case 1:
```
it('正常渲染概览信息与进度', async () => {
  vi.mocked(getProject).mockResolvedValue(makeProject());
  vi.mocked(listProjectTasks).mockResolvedValue({ items: [makeTask()] });
  vi.mocked(listProjectStatusLogs).mockResolvedValue({ items: [] });
  const wrapper = mountView();
  await flushPromises();
  expect(wrapper.text()).toContain('研发工作台');
  expect(wrapper.text()).toContain('PRJ-001');
  expect(wrapper.text()).toContain('进行中');
  expect(wrapper.text()).toContain('张三');
  expect(wrapper.text()).toContain('71%');
  expect(wrapper.text()).toContain('1 / 3');
});
```
But `进行中` appears project status and maybe task status? Default overview not tasks. Only project status/overview maybe. good.
`71%` likely from el-progress text. Should be. If not, could use `wrapper.find('.el-progress__text').text()` but text expected. We can assert `expect(wrapper.text()).toContain('71%');`. Good.

Case 2:
```
it('show_points=false 时任务页签无积分列', async () => {
 vi.mocked(getProject).mockResolvedValue(makeProject({ show_points: false }));
 vi.mocked(listProjectTasks).mockResolvedValue({ items: [makeTask()] });
 const wrapper = mountView();
 await flushPromises();
 await switchTab(wrapper, 'tasks');
 const tableText = wrapper.find('.project-task-table').text();
 expect(tableText).not.toContain('积分');
 expect(tableText).not.toContain('20');
});
```
Wait `makeTask()` has progress 50; table doesn't include progress column, so no 20 except fixed_points. good.
But table might not have `.project-task-table` if element not found? We add class to `el-table`. Good.

Case 3:
```
it('show_points=true 时任务页签有积分列', async () => { ... expect...});
```
Need `getProject` show_points true from default.

Case 4 404:
```
it('404 显示项目不存在或无权查看', async () => {
 vi.mocked(getProject).mockRejectedValue(new ApiError({ code: 'NOT_FOUND', message: '项目不存在', status: 404 }));
 vi.mocked(listProjectTasks).mockRejectedValue(new ApiError({ code:'NOT_FOUND', message:'项目不存在', status:404 }));
 vi.mocked(listProjectStatusLogs).mockRejectedValue(...);
 const wrapper=mountView();
 await flushPromises();
 expect(wrapper.text()).toContain('项目不存在或无权查看');
 expect(wrapper.text()).toContain('返回项目列表');
});
```
Note `new ApiError` with `code` and `message`. fine.

Case 5:
```
it('?tab=members 直达成员页签', async () => {
 mocks.routeQuery = { tab: 'members' };
 vi.mocked(getProject).mockResolvedValue(makeProject());
 const wrapper=mountView();
 await flushPromises();
 const activeTab = wrapper.find('.el-tabs__item.is-active');
 expect(activeTab.exists()).toBe(true);
 expect(activeTab.text()).toContain('成员');
 expect(wrapper.find('.project-member-table').text()).toContain('张三');
 expect(wrapper.find('.project-member-table').text()).toContain('李四');
});
```
Need set routeQuery before mount. before beforeEach sets routeQuery {}; we override after beforeEach? In test, beforeEach already ran with {}, but setup uses routeQuery at mount. We set after beforeEach but before mount. okay.
But `initTabFromQuery` runs at setup, reads `route.query.tab` through useRoute mock returning `mocks.routeQuery`. At mount time, mocks.routeQuery set. good.

Case 6:
```
it('observer 显示观察者、PM 显示项目经理', async () => {
 vi.mocked(getProject).mockResolvedValue(makeProject());
 const wrapper = mountView();
 await flushPromises();
 await switchTab(wrapper,'members');
 const text=wrapper.find('.project-member-table').text();
 expect(text).toContain('项目经理');
 expect(text).toContain('观察者');
});
```
It should show "成员" for any member? Default members are PM and observer so no plain member. fine.

Case 7:
```
it('交付物空数组显示未设置交付物', async () => {
 vi.mocked(getProject).mockResolvedValue(makeProject({ deliverables: [] }));
 const wrapper=mountView(); await flushPromises();
 expect(wrapper.text()).toContain('未设置交付物');
});
```

Case 8:
```
it('paused 项目显示暂停提示', async () => {
 vi.mocked(getProject).mockResolvedValue(makeProject({ status: 'paused', paused_at: '2025-02-01T00:00:00.000Z' }));
 const wrapper=mountView(); await flushPromises();
 expect(wrapper.text()).toContain('项目已暂停（暂停于 2025-02-01）');
});
```
Time zone Asia/Shanghai: 2025-02-01T00:00Z => 2025-02-01 08:00, date only 2025-02-01. okay.

Case 9:
```
vi.mocked(getProject).mockResolvedValue(makeProject({ description: '' }));
expect(wrapper.text()).toContain('暂无描述');
```

Case 10:
```
vi.mocked(listProjectTasks).mockResolvedValue({ items: [] });
mount, switch tasks, expect(wrapper.find('.project-task-empty').text()).toContain('项目下还没有任务');
```
Need add class to empty. Or just `wrapper.text()`. But hidden overview maybe no phrase. fine. Could use `.project-task-empty`.
We'll add class.

Case 11:
```
vi.mocked(getProject).mockResolvedValue(makeProject());
const wrapper=mountView(); await flushPromises();
await switchTab(wrapper,'tasks');
expect(mocks.replace).toHaveBeenCalledWith({ query: { tab: 'tasks' } });
```
Need `mocks.replace` called. Since query {} so object exactly `{ query: { tab: 'tasks' } }`. Use `toHaveBeenCalledWith` exact. good.
But note `switchTab` calls handler that does `activeTab` and `void router.replace`. Then we call `await flushPromises()`. replace is called immediately.
Potential issue handler uses `{ ...route.query, tab: value }`. Since `route.query` from mock is possibly object, but `useRoute` returns query as `mocks.routeQuery`; spread fine. Good.

Case 12:
```
vi.mocked(getProject).mockRejectedValue(new ApiError({ code:'INTERNAL_ERROR', message:'服务器内部错误', status:500 }));
vi.mocked(listProjectTasks).mockRejectedValue(... maybe 500)?? maybe not needed.
const wrapper=mountView(); await flushPromises();
expect(wrapper.text()).toContain('加载失败');
expect(wrapper.text()).toContain('服务器内部错误');
expect(wrapper.text()).toContain('重试');
```
If list tasks resolves default, allSettled still with detail rejected sets error. fine.

Case 13:
```
vi.mocked(listProjectStatusLogs).mockResolvedValue({ items: [makeStatusLog()] });
mount; await flushPromises();
expect(wrapper.find('.project-status-log').text()).toContain('进行中 → 已完成');
expect(wrapper.find('.project-status-log').text()).toContain('项目完成');
expect(wrapper.find('.project-status-log .status-log-actor').text()).toContain('张三');
```
Need add `.project-status-log` class to el-timeline-item? Element Plus maybe actual component class, can add class attr? `<el-timeline-item class="project-status-log">`. Should work. Add `status-log-actor` inside.

Case 14:
```
vi.mocked(listProjectStatusLogs).mockResolvedValue({ items: [] });
mount; await flushPromises();
expect(wrapper.text()).toContain('暂无状态变更记录');
```

Need tests after each.

Potential issue with `vi.clearAllMocks()` clear mock implementations? It only clears calls; `mockResolvedValue` from previous should persist but we set every beforeEach. good. But if one test override with mockRejectedValue, next beforeEach overrides. fine.

Need import `vi` and functions. Good.

Now ensure test titles exactly. We'll use exact names from table. Good.

Potential issue `ApiError` import in test conflicts with mock. We'll import:
```
import { ApiError } from '../api/client';
```
after mock. Since vi.mock hoisted, import will get mock export. fine.

But if `vi.mock` factory declared before imports? In ESM, `vi.mock` calls are hoisted, but we place after imports. The `import { ApiError }` top-level is hoisted too; vi.mock hoisted above imports. Should work. Existing pattern likely.

Need no `@ts-ignore`, any. In test, `ReturnType<typeof mount>` okay. `wrapper.findComponent({ name: 'ElTabs' }).vm` type is `ComponentPublicInstance`; `$emit` exists. fine.

Now view TypeScript strict: `route.query` type maybe `LocationQuery`; spreading into router.replace query with `tab: undefined` maybe issue. We'll see. To be safe, use:
```
const query: Record<string, string | undefined> = {
  ...(route.query as Record<string, string | undefined>),
  tab: value === 'overview' ? undefined : value,
};
void router.replace({ query });
```
But `router.replace` expects `RouteLocationRaw`, query accepts `LocationQueryRaw`. Object with undefined values allowed. But TypeScript might complain if we cast route.query? Existing spec uses `{ ...route.query, tab: ... }`. We'll follow.

Potential issue `route.params.id` could be string | string[]? In route types, `params.id` is string | string[]? In vue-router 4 params value type `string | string[]`. Existing `String(route.params.id ?? '')`. We'll use same. Good.

Now api/projects.ts: We likely need to insert types before functions? At bottom okay. But if we define `ProjectTask` at bottom after functions, when used in function return, no issue if below? In TS, function can reference type declared later? Yes type declarations can be later. We'll put type definitions before functions maybe after existing types. Better insert after ProjectMember and before existing helper functions? But that might alter existing file structure? Could add after ProjectDetail? Let's append at end before normalize functions? Maybe easier append at very end after getProject. TypeScript type declarations can be referenced before declaration if in same scope? Yes, type declarations are hoisted. But I'd prefer define types near other interfaces before helper functions. Since file is modifiable, we can insert after ProjectDetail interface. But task says "只追加，不改已有导出" not "do not reposition". We can append at bottom after `getProject`:
```
export interface ProjectTask {...}
...
export function normalize...
```
Then functions after types. Since existing helpers above, fine. The exports are same. The file overall valid. But `listProjectTasks` uses `asRecordList` defined above; if placed after getProject and helpers above, okay. We'll append at bottom. Type `ProjectTask` used in function below, same scope. Good.

Need to ensure `toNullableNumber` defined before use. Add before normalizeProjectTask. Fine.

Let's write api full file: existing content exactly as provided, then append after `getProject`. Need not include omitted. Use full file.

Now view full file. Need careful template.

Let's produce code.

</details>

```json
{"status":"DONE","files":["apps/web/src/views/projects/ProjectDetailView.vue","apps/web/src/views/projects/ProjectDetailView.spec.ts","apps/web/src/api/projects.ts"],"needs":[],"concerns":["状态日志请求按规格要求静默失败，未采用 5.8 节 Promise.all 一起失败的示意代码，而是用 Promise.allSettled 保持主内容可用；若审核认为必须严格照抄 5.8 可再调整。","ElEmpty 和按钮并排没有使用 Element Plus 未明确提供的 extra 插槽，采用折叠容器实现，视觉等价。"],"self_review":"D1/D2/D3 均已按规格覆盖：三个请求并行加载；404/错误/空/数据态齐备；页签 query 同步；任务积分列按 show_points 显示；状态日志、交付物、暂停提示、描述空态齐全；14 个用例名称与断言意图一致。未改禁用文件，未用 any/@ts-ignore/v-html，颜色间距均走 CSS 变量。lint/typecheck/test/build 需流水线最终确认。"}
```
<<<FILE path="apps/web/src/api/projects.ts">>>
import { get } from './client';

export type ProjectStatus = 'active' | 'paused' | 'completed' | 'cancelled';

export interface ProjectSummary {
  id: number;
  code: string;
  name: string;
  description: string;
  difficulty: string;
  priority: string;
  status: ProjectStatus;
  pm_id: number;
  pm_name: string;
  member_count: number;
  task_total: number;
  task_accepted: number;
  progress: number;
  plan_start: string | null;
  plan_end: string | null;
  can_manage: boolean;
  show_points: boolean;
}

export interface ProjectMember {
  user_id: number;
  display_name: string;
  member_role: 'member' | 'observer';
  is_pm: boolean;
  open_task_count: number;
}

export interface ProjectDetail extends ProjectSummary {
  deliverables: Array<{ text: string; done: boolean }>;
  paused_at: string | null;
  created_at: string;
  members: ProjectMember[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function asRecord(value: unknown): Record<string, unknown> {
  return isRecord(value) ? value : {};
}

function asRecordList(value: unknown): Array<Record<string, unknown>> {
  return Array.isArray(value) ? value.filter(isRecord) : [];
}

function toNumber(value: unknown): number {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function toNullableNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function toText(value: unknown): string {
  if (typeof value === 'string') return value;
  if (value === null || value === undefined) return '';
  return String(value);
}

function toNullableText(value: unknown): string | null {
  if (value === null || value === undefined || value === '') return null;
  return String(value);
}

function toBoolean(value: unknown): boolean {
  return Boolean(value);
}

function asProjectStatus(value: unknown): ProjectStatus {
  const status = toText(value);
  if (
    status === 'active' ||
    status === 'paused' ||
    status === 'completed' ||
    status === 'cancelled'
  ) {
    return status;
  }
  return 'active';
}

function asMemberRole(value: unknown): ProjectMember['member_role'] {
  return toText(value) === 'observer' ? 'observer' : 'member';
}

function normalizeProjectSummary(row: Record<string, unknown>): ProjectSummary {
  return {
    id: toNumber(row.id),
    code: toText(row.code),
    name: toText(row.name),
    description: toText(row.description),
    difficulty: toText(row.difficulty),
    priority: toText(row.priority),
    status: asProjectStatus(row.status),
    pm_id: toNumber(row.pm_id),
    pm_name: toText(row.pm_name),
    member_count: toNumber(row.member_count),
    task_total: toNumber(row.task_total),
    task_accepted: toNumber(row.task_accepted),
    progress: toNumber(row.progress),
    plan_start: toNullableText(row.plan_start),
    plan_end: toNullableText(row.plan_end),
    can_manage: toBoolean(row.can_manage),
    show_points: toBoolean(row.show_points),
  };
}

function normalizeProjectDetail(row: Record<string, unknown>): ProjectDetail {
  return {
    ...normalizeProjectSummary(row),
    deliverables: asRecordList(row.deliverables).map((item) => ({
      text: toText(item.text),
      done: toBoolean(item.done),
    })),
    paused_at: toNullableText(row.paused_at),
    created_at: toText(row.created_at),
    members: asRecordList(row.members).map((member) => ({
      user_id: toNumber(member.user_id),
      display_name: toText(member.display_name),
      member_role: asMemberRole(member.member_role),
      is_pm: toBoolean(member.is_pm),
      open_task_count: toNumber(member.open_task_count),
    })),
  };
}

export async function listProjects(params?: {
  status?: string;
  keyword?: string;
}): Promise<ProjectSummary[]> {
  const response = await get<{ items: ProjectSummary[] }>('/projects', {
    query: params,
  });
  return response.items.map((item) =>
    normalizeProjectSummary(asRecord(item)),
  );
}

export async function getProject(id: string | number): Promise<ProjectDetail> {
  const row = await get<ProjectDetail>(
    `/projects/${encodeURIComponent(String(id))}`,
  );
  return normalizeProjectDetail(asRecord(row));
}

export interface ProjectTask {
  id: number;
  task_no: string;
  title: string;
  category: string;
  owner_id: number;
  owner_name: string;
  status: string;
  progress: number;
  start_date: string;
  due_date: string;
  plan_days: number;
  fixed_points: number | null;
  predecessor_task_id: number | null;
  predecessor_lag_days: number;
}

export interface ProjectStatusLog {
  id: number;
  from_status: string;
  to_status: string;
  reason: string;
  actor_id: number;
  actor_name: string;
  created_at: string;
}

function normalizeProjectTask(row: Record<string, unknown>): ProjectTask {
  return {
    id: toNumber(row.id),
    task_no: toText(row.task_no),
    title: toText(row.title),
    category: toText(row.category),
    owner_id: toNumber(row.owner_id),
    owner_name: toText(row.owner_name),
    status: toText(row.status),
    progress: toNumber(row.progress),
    start_date: toText(row.start_date),
    due_date: toText(row.due_date),
    plan_days: toNumber(row.plan_days),
    fixed_points: toNullableNumber(row.fixed_points),
    predecessor_task_id: toNullableNumber(row.predecessor_task_id),
    predecessor_lag_days: toNumber(row.predecessor_lag_days),
  };
}

function normalizeProjectStatusLog(
  row: Record<string, unknown>,
): ProjectStatusLog {
  return {
    id: toNumber(row.id),
    from_status: toText(row.from_status),
    to_status: toText(row.to_status),
    reason: toText(row.reason),
    actor_id: toNumber(row.actor_id),
    actor_name: toText(row.actor_name),
    created_at: toText(row.created_at),
  };
}

export async function listProjectTasks(
  id: string,
): Promise<{ items: ProjectTask[] }> {
  const response = await get<{ items: unknown }>(
    `/projects/${encodeURIComponent(id)}/tasks`,
  );
  return {
    items: asRecordList(response.items).map((item) =>
      normalizeProjectTask(item),
    ),
  };
}

export async function listProjectStatusLogs(
  id: string,
): Promise<{ items: ProjectStatusLog[] }> {
  const response = await get<{ items: unknown }>(
    `/projects/${encodeURIComponent(id)}/status-logs`,
  );
  return {
    items: asRecordList(response.items).map((item) =>
      normalizeProjectStatusLog(item),
    ),
  };
}
<<<END>>>
<<<FILE path="apps/web/src/views/projects/ProjectDetailView.vue">>>
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ApiError } from '../../api/client';
import {
  getProject,
  listProjectStatusLogs,
  listProjectTasks,
  type ProjectDetail,
  type ProjectStatusLog,
  type ProjectTask,
} from '../../api/projects';

type ElTagType = 'primary' | 'success' | 'warning' | 'info' | 'danger';

const PROJECT_STATUS_META: Record<string, { label: string; type: ElTagType }> = {
  active: { label: '进行中', type: 'success' },
  paused: { label: '已暂停', type: 'warning' },
  completed: { label: '已完成', type: 'primary' },
  cancelled: { label: '已取消', type: 'danger' },
};

const TASK_STATUS_TEXT: Record<string, string> = {
  draft: '草稿',
  todo: '未开始',
  active: '进行中',
  blocked: '阻塞',
  pending: '待验收',
  accepted: '已验收',
  rejected: '已打回',
  cancelled: '已取消',
  closed: '已关闭',
};

const route = useRoute();
const router = useRouter();

const loading = ref(true);
const error = ref('');
const notFound = ref(false);
const project = ref<ProjectDetail | null>(null);
const tasks = ref<ProjectTask[]>([]);
const statusLogs = ref<ProjectStatusLog[]>([]);
const activeTab = ref<'overview' | 'tasks' | 'members'>('overview');

const projectId = computed(() => String(route.params.id ?? ''));

function taskStatusText(status: string): string {
  return TASK_STATUS_TEXT[status] ?? status;
}

function taskStatusTagType(status: string): ElTagType {
  if (status === 'active') return 'success';
  if (status === 'blocked' || status === 'rejected') return 'danger';
  if (status === 'pending') return 'warning';
  if (status === 'accepted' || status === 'closed') return 'primary';
  return 'info';
}

function projectStatusText(status: string): string {
  return PROJECT_STATUS_META[status]?.label ?? status;
}

const projectStatusMeta = computed(() => {
  const status = project.value?.status ?? 'active';
  return (
    PROJECT_STATUS_META[status] ?? {
      label: status,
      type: 'info' as ElTagType,
    }
  );
});

const planPeriodText = computed(() => {
  const current = project.value;
  if (!current || !current.plan_start || !current.plan_end) return '—';
  return `${current.plan_start} ~ ${current.plan_end}`;
});

function initTabFromQuery(): void {
  const tab = route.query.tab;
  if (tab === 'tasks' || tab === 'members') {
    activeTab.value = tab;
  } else {
    activeTab.value = 'overview';
  }
}

function handleTabChange(name: string | number): void {
  const value = String(name);
  if (value !== 'overview' && value !== 'tasks' && value !== 'members') {
    return;
  }
  activeTab.value = value;
  void router.replace({
    query: { ...route.query, tab: value === 'overview' ? undefined : value },
  });
}

function formatDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const parts = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const pick = (type: string): string =>
    parts.find((part) => part.type === type)?.value ?? '';
  return `${pick('year')}-${pick('month')}-${pick('day')} ${pick('hour')}:${pick('minute')}`;
}

function formatDateOnly(value: string | null): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const parts = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const pick = (type: string): string =>
    parts.find((part) => part.type === type)?.value ?? '';
  return `${pick('year')}-${pick('month')}-${pick('day')}`;
}

const pausedText = computed(() => {
  if (!project.value) return '项目已暂停';
  const date = formatDateOnly(project.value.paused_at);
  return date ? `项目已暂停（暂停于 ${date}）` : '项目已暂停';
});

function messageOf(cause: unknown, fallback = '操作失败，请稍后重试'): string {
  return cause instanceof ApiError ? cause.message : fallback;
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  notFound.value = false;

  const [detailResult, taskResult, statusLogResult] = await Promise.allSettled([
    getProject(projectId.value),
    listProjectTasks(projectId.value),
    listProjectStatusLogs(projectId.value),
  ]);

  if (detailResult.status === 'rejected') {
    project.value = null;
    tasks.value = [];
    statusLogs.value = [];
    const cause = detailResult.reason;
    if (cause instanceof ApiError && cause.status === 404) {
      notFound.value = true;
    } else {
      error.value = messageOf(cause, '加载项目失败，请稍后重试');
    }
  } else {
    project.value = detailResult.value;
    if (taskResult.status === 'fulfilled') {
      tasks.value = taskResult.value.items;
    } else {
      tasks.value = [];
      error.value = messageOf(taskResult.reason, '加载项目任务失败，请稍后重试');
    }
  }

  if (statusLogResult.status === 'fulfilled') {
    statusLogs.value = statusLogResult.value.items;
  } else {
    // 状态日志加载失败不影响主内容显示。
    statusLogs.value = [];
  }

  loading.value = false;
}

function goProjectList(): void {
  void router.push('/projects');
}

initTabFromQuery();
onMounted(() => {
  void load();
});
</script>

<template>
  <section class="project-detail">
    <el-skeleton
      v-if="loading"
      :rows="8"
      animated
      class="project-detail-skeleton"
    />

    <div v-else-if="notFound" class="project-detail-state">
      <el-empty description="项目不存在或无权查看" />
      <el-button type="primary" @click="goProjectList">
        返回项目列表
      </el-button>
    </div>

    <div v-else-if="error" class="project-detail-state">
      <el-alert
        type="error"
        title="加载失败"
        :description="error"
        show-icon
        :closable="false"
      />
      <el-button type="primary" @click="load">重试</el-button>
    </div>

    <template v-else-if="project">
      <header class="project-detail-head">
        <div class="project-detail-heading">
          <h1>{{ project.name }}</h1>
          <p class="project-detail-no">{{ project.code }}</p>
        </div>
        <div class="project-detail-head-actions">
          <el-tag :type="projectStatusMeta.type" effect="light">
            {{ projectStatusMeta.label }}
          </el-tag>
        </div>
      </header>

      <div class="project-detail-grid">
        <div class="project-detail-main">
          <el-tabs v-model="activeTab" @tab-change="handleTabChange">
            <el-tab-pane label="概览" name="overview">
              <div v-if="activeTab === 'overview'" class="project-tab-panel">
                <section class="plane-card">
                  <h2>项目概览</h2>
                  <dl class="project-overview-fields">
                    <div>
                      <dt>PM</dt>
                      <dd>{{ project.pm_name }}</dd>
                    </div>
                    <div>
                      <dt>计划周期</dt>
                      <dd>{{ planPeriodText }}</dd>
                    </div>
                    <div>
                      <dt>难度</dt>
                      <dd>{{ project.difficulty }}</dd>
                    </div>
                    <div>
                      <dt>优先级</dt>
                      <dd>{{ project.priority }}</dd>
                    </div>
                    <div>
                      <dt>成员数</dt>
                      <dd>{{ project.member_count }}</dd>
                    </div>
                    <div>
                      <dt>任务完成</dt>
                      <dd>
                        {{ project.task_accepted }} / {{ project.task_total }}
                      </dd>
                    </div>
                    <div class="project-overview-progress">
                      <dt>进度</dt>
                      <dd>
                        <el-progress
                          :percentage="project.progress"
                          :stroke-width="8"
                          :show-text="true"
                        />
                      </dd>
                    </div>
                  </dl>
                </section>

                <section class="plane-card">
                  <h2>描述</h2>
                  <p v-if="project.description" class="project-description">
                    {{ project.description }}
                  </p>
                  <p v-else class="project-muted">暂无描述</p>
                </section>

                <section class="plane-card">
                  <h2>交付物 DoD 清单</h2>
                  <ul
                    v-if="project.deliverables.length > 0"
                    class="project-deliverable-list"
                  >
                    <li
                      v-for="(item, index) in project.deliverables"
                      :key="index"
                      class="project-deliverable-item"
                      :class="{ 'is-done': item.done }"
                    >
                      <span class="project-deliverable-mark" aria-hidden="true">
                        {{ item.done ? '✓' : '○' }}
                      </span>
                      <span class="project-deliverable-text">
                        {{ item.text }}
                      </span>
                    </li>
                  </ul>
                  <p v-else class="project-muted">未设置交付物</p>
                </section>

                <el-alert
                  v-if="project.status === 'paused'"
                  type="warning"
                  :title="pausedText"
                  show-icon
                  :closable="false"
                  class="project-paused-alert"
                />

                <section class="plane-card">
                  <h2>状态变更</h2>
                  <el-timeline
                    v-if="statusLogs.length > 0"
                    class="project-status-timeline"
                  >
                    <el-timeline-item
                      v-for="log in statusLogs"
                      :key="log.id"
                      :timestamp="formatDateTime(log.created_at)"
                      class="project-status-log"
                    >
                      <p class="project-status-log-title">
                        {{ projectStatusText(log.from_status) }} →
                        {{ projectStatusText(log.to_status) }}
                      </p>
                      <p class="project-status-log-reason">{{ log.reason }}</p>
                      <p class="status-log-actor">
                        操作人：{{ log.actor_name }}
                      </p>
                    </el-timeline-item>
                  </el-timeline>
                  <p v-else class="project-muted">暂无状态变更记录</p>
                </section>
              </div>
            </el-tab-pane>

            <el-tab-pane label="任务" name="tasks">
              <div v-if="activeTab === 'tasks'" class="project-tab-panel">
                <section class="plane-card">
                  <template v-if="tasks.length > 0">
                    <el-table
                      :data="tasks"
                      class="project-task-table"
                      data-testid="project-task-table"
                    >
                      <el-table-column label="标题" min-width="200">
                        <template #default="{ row }">
                          <router-link
                            :to="`/tasks/${row.id}`"
                            class="project-task-link"
                          >
                            {{ row.title }}
                          </router-link>
                        </template>
                      </el-table-column>
                      <el-table-column
                        prop="owner_name"
                        label="负责人"
                        width="100"
                      />
                      <el-table-column label="状态" width="90">
                        <template #default="{ row }">
                          <el-tag :type="taskStatusTagType(row.status)">
                            {{ taskStatusText(row.status) }}
                          </el-tag>
                        </template>
                      </el-table-column>
                      <el-table-column
                        prop="start_date"
                        label="计划开始"
                        width="110"
                      />
                      <el-table-column
                        prop="due_date"
                        label="计划结束"
                        width="110"
                      />
                      <el-table-column
                        v-if="project.show_points"
                        label="积分"
                        width="80"
                        align="right"
                      >
                        <template #default="{ row }">
                          {{ row.fixed_points === null ? '—' : row.fixed_points }}
                        </template>
                      </el-table-column>
                    </el-table>
                  </template>
                  <el-empty
                    v-else
                    description="项目下还没有任务"
                    class="project-task-empty"
                  />
                </section>
              </div>
            </el-tab-pane>

            <el-tab-pane label="成员" name="members">
              <div v-if="activeTab === 'members'" class="project-tab-panel">
                <section class="plane-card">
                  <template v-if="project.members.length > 0">
                    <el-table
                      :data="project.members"
                      class="project-member-table"
                      data-testid="project-member-table"
                    >
                      <el-table-column
                        prop="display_name"
                        label="姓名"
                        width="120"
                      />
                      <el-table-column label="角色" min-width="140">
                        <template #default="{ row }">
                          <el-tag v-if="row.is_pm" type="primary">
                            项目经理
                          </el-tag>
                          <span v-else>
                            {{ row.member_role === 'observer' ? '观察者' : '成员' }}
                          </span>
                        </template>
                      </el-table-column>
                      <el-table-column
                        prop="open_task_count"
                        label="进行中任务数"
                        width="120"
                        align="right"
                      />
                    </el-table>
                  </template>
                  <el-empty
                    v-else
                    description="暂无成员"
                    class="project-member-empty"
                  />
                </section>
              </div>
            </el-tab-pane>
          </el-tabs>
        </div>

        <aside class="project-detail-aside">
          <section class="plane-card">
            <h2>属性</h2>
            <dl class="property-list">
              <div>
                <dt>PM</dt>
                <dd>{{ project.pm_name }}</dd>
              </div>
              <div>
                <dt>状态</dt>
                <dd>
                  <el-tag :type="projectStatusMeta.type" effect="light">
                    {{ projectStatusMeta.label }}
                  </el-tag>
                </dd>
              </div>
              <div>
                <dt>计划周期</dt>
                <dd>{{ planPeriodText }}</dd>
              </div>
              <div>
                <dt>难度</dt>
                <dd>{{ project.difficulty }}</dd>
              </div>
              <div>
                <dt>优先级</dt>
                <dd>{{ project.priority }}</dd>
              </div>
              <div>
                <dt>成员数</dt>
                <dd>{{ project.member_count }}</dd>
              </div>
              <div>
                <dt>任务完成</dt>
                <dd>
                  {{ project.task_accepted }} / {{ project.task_total }}
                </dd>
              </div>
              <div>
                <dt>进度</dt>
                <dd>
                  <el-progress
                    :percentage="project.progress"
                    :stroke-width="8"
                    :show-text="true"
                  />
                </dd>
              </div>
            </dl>
          </section>
        </aside>
      </div>
    </template>
  </section>
</template>

<style scoped>
.project-detail {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.project-detail-skeleton {
  padding: var(--space-6);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  background: var(--surface);
}

.project-detail-state {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-3);
}

.project-detail-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-4);
}

.project-detail-heading {
  min-width: 0;
}

.project-detail-heading h1 {
  margin: 0;
  font-size: var(--text-xl);
  font-weight: 600;
  color: var(--fg);
  overflow-wrap: anywhere;
}

.project-detail-no {
  margin: 4px 0 0;
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--muted);
}

.project-detail-head-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: var(--space-3);
  flex-wrap: wrap;
  flex-shrink: 0;
}

.project-detail-grid {
  display: flex;
  gap: var(--space-4);
  align-items: flex-start;
}

.project-detail-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.project-detail-aside {
  width: 280px;
  flex-shrink: 0;
}

.project-tab-panel {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.plane-card {
  padding: var(--space-4);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  background: var(--surface);
}

.plane-card h2 {
  margin: 0 0 var(--space-3);
  font-size: var(--text-base);
  color: var(--fg);
}

.project-overview-fields {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-3);
  margin: 0;
}

@media (min-width: 900px) {
  .project-overview-fields {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}

.project-overview-fields dt {
  font-size: var(--text-xs);
  color: var(--muted);
}

.project-overview-fields dd {
  margin: 2px 0 0;
  font-size: var(--text-sm);
  color: var(--fg);
  overflow-wrap: anywhere;
}

.project-overview-progress {
  grid-column: span 2;
}

.project-description {
  margin: 0;
  font-size: var(--text-sm);
  line-height: 1.7;
  color: var(--fg);
  white-space: pre-wrap;
}

.project-muted {
  margin: 0;
  font-size: var(--text-sm);
  color: var(--muted);
}

.project-deliverable-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: 0;
  margin: 0;
  list-style: none;
}

.project-deliverable-item {
  display: flex;
  align-items: flex-start;
  gap: var(--space-2);
  font-size: var(--text-sm);
  color: var(--fg);
}

.project-deliverable-mark {
  flex-shrink: 0;
  width: 18px;
  text-align: center;
  color: var(--muted);
}

.project-deliverable-text {
  overflow-wrap: anywhere;
}

.project-deliverable-item.is-done .project-deliverable-mark {
  color: var(--state-success);
}

.project-deliverable-item.is-done .project-deliverable-text {
  text-decoration: line-through;
  color: var(--muted);
}

.project-paused-alert {
  margin-top: 0;
}

.project-status-timeline {
  padding-left: var(--space-2);
}

.project-status-log-title {
  margin: 0;
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--fg);
}

.project-status-log-reason {
  margin: 4px 0 0;
  font-size: var(--text-sm);
  color: var(--fg);
}

.status-log-actor {
  margin: 2px 0 0;
  font-size: var(--text-xs);
  color: var(--muted);
}

.project-task-link {
  color: var(--accent);
  font-weight: 500;
  text-decoration: none;
}

.project-task-link:hover {
  text-decoration: underline;
}

.property-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  margin: 0;
}

.property-list dt {
  font-size: var(--text-xs);
  color: var(--muted);
}

.property-list dd {
  margin: 2px 0 0;
  font-size: var(--text-sm);
  color: var(--fg);
  overflow-wrap: anywhere;
}

.project-detail :deep(.el-table th.el-table__cell) {
  background: var(--surface-2);
  color: var(--muted);
  font-size: 10.5px;
}

.project-detail :deep(.el-table td.el-table__cell) {
  color: var(--fg);
}

@media (max-width: 1023px) {
  .project-detail-head {
    flex-direction: column;
    align-items: stretch;
  }

  .project-detail-head-actions {
    justify-content: flex-start;
  }

  .project-detail-grid {
    flex-direction: column;
  }

  .project-detail-aside {
    width: 100%;
  }
}
</style>
<<<END>>>
<<<FILE path="apps/web/src/views/projects/ProjectDetailView.spec.ts">>>
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import ElementPlus from 'element-plus';
import ProjectDetailView from './ProjectDetailView.vue';
import { ApiError } from '../api/client';
import {
  getProject,
  listProjectStatusLogs,
  listProjectTasks,
  type ProjectDetail,
  type ProjectStatusLog,
  type ProjectTask,
} from '../api/projects';

const routerMocks = vi.hoisted(() => ({
  replace: vi.fn(),
  push: vi.fn(),
  routeQuery: {} as Record<string, unknown>,
}));

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { id: '1' }, query: routerMocks.routeQuery }),
  useRouter: () => ({ replace: routerMocks.replace, push: routerMocks.push }),
}));

vi.mock('../api/client', () => ({
  ApiError: class ApiError extends Error {
    code: string;
    status: number;
    details?: Record<string, unknown>;
    requestId?: string;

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
  },
  get: vi.fn(),
  patch: vi.fn(),
}));

vi.mock('../api/projects', () => ({
  getProject: vi.fn(),
  listProjectTasks: vi.fn(),
  listProjectStatusLogs: vi.fn(),
}));

function makeProject(overrides: Partial<ProjectDetail> = {}): ProjectDetail {
  return {
    id: 1,
    code: 'PRJ-001',
    name: '研发工作台',
    description: '研发工作台项目',
    difficulty: 'M',
    priority: 'P2',
    status: 'active',
    pm_id: 10,
    pm_name: '张三',
    member_count: 2,
    task_total: 3,
    task_accepted: 1,
    progress: 71,
    plan_start: '2025-01-01',
    plan_end: '2025-03-31',
    can_manage: true,
    deliverables: [
      { text: '需求文档', done: true },
      { text: '接口文档', done: false },
    ],
    paused_at: null,
    created_at: '2025-01-01T00:00:00.000Z',
    show_points: true,
    members: [
      {
        user_id: 10,
        display_name: '张三',
        member_role: 'member',
        is_pm: true,
        open_task_count: 2,
      },
      {
        user_id: 11,
        display_name: '李四',
        member_role: 'observer',
        is_pm: false,
        open_task_count: 0,
      },
    ],
    ...overrides,
  };
}

function makeTask(overrides: Partial<ProjectTask> = {}): ProjectTask {
  return {
    id: 100,
    task_no: 'T-001',
    title: '实现登录接口',
    category: 'A',
    owner_id: 10,
    owner_name: '张三',
    status: 'active',
    progress: 50,
    start_date: '2025-01-01',
    due_date: '2025-01-15',
    plan_days: 10.5,
    fixed_points: 20,
    predecessor_task_id: null,
    predecessor_lag_days: 0,
    ...overrides,
  };
}

function makeStatusLog(
  overrides: Partial<ProjectStatusLog> = {},
): ProjectStatusLog {
  return {
    id: 1,
    from_status: 'active',
    to_status: 'completed',
    reason: '项目完成',
    actor_id: 10,
    actor_name: '张三',
    created_at: '2025-01-10T09:00:00.000Z',
    ...overrides,
  };
}

const mountedWrappers: ReturnType<typeof mount>[] = [];

function mountView() {
  const wrapper = mount(ProjectDetailView, {
    attachTo: document.body,
    global: {
      plugins: [ElementPlus],
      stubs: {
        RouterLink: { template: '<a><slot /></a>' },
      },
    },
  });
  mountedWrappers.push(wrapper);
  return wrapper;
}

async function switchTab(
  wrapper: ReturnType<typeof mount>,
  name: string,
): Promise<void> {
  wrapper.findComponent({ name: 'ElTabs' }).vm.$emit('tab-change', name);
  await flushPromises();
}

beforeEach(() => {
  vi.clearAllMocks();
  routerMocks.routeQuery = {};
  vi.mocked(getProject).mockResolvedValue(makeProject());
  vi.mocked(listProjectTasks).mockResolvedValue({ items: [makeTask()] });
  vi.mocked(listProjectStatusLogs).mockResolvedValue({ items: [] });
});

afterEach(() => {
  for (const wrapper of mountedWrappers.splice(0)) {
    wrapper.unmount();
  }
  document.body.innerHTML = '';
});

describe('ProjectDetailView', () => {
  it('正常渲染概览信息与进度', async () => {
    const wrapper = mountView();
    await flushPromises();

    expect(wrapper.text()).toContain('研发工作台');
    expect(wrapper.text()).toContain('PRJ-001');
    expect(wrapper.text()).toContain('进行中');
    expect(wrapper.text()).toContain('张三');
    expect(wrapper.text()).toContain('71%');
    expect(wrapper.text()).toContain('1 / 3');
  });

  it('show_points=false 时任务页签无积分列', async () => {
    vi.mocked(getProject).mockResolvedValue(
      makeProject({ show_points: false }),
    );
    const wrapper = mountView();
    await flushPromises();
    await switchTab(wrapper, 'tasks');

    const tableText = wrapper.find('.project-task-table').text();
    expect(tableText).not.toContain('积分');
    expect(tableText).not.toContain('20');
  });

  it('show_points=true 时任务页签有积分列', async () => {
    vi.mocked(getProject).mockResolvedValue(
      makeProject({ show_points: true }),
    );
    const wrapper = mountView();
    await flushPromises();
    await switchTab(wrapper, 'tasks');

    const tableText = wrapper.find('.project-task-table').text();
    expect(tableText).toContain('积分');
    expect(tableText).toContain('20');
  });

  it('404 显示项目不存在或无权查看', async () => {
    vi.mocked(getProject).mockRejectedValue(
      new ApiError({
        code: 'NOT_FOUND',
        message: '项目不存在',
        status: 404,
      }),
    );
    vi.mocked(listProjectTasks).mockRejectedValue(
      new ApiError({
        code: 'NOT_FOUND',
        message: '项目不存在',
        status: 404,
      }),
    );
    vi.mocked(listProjectStatusLogs).mockRejectedValue(
      new ApiError({
        code: 'NOT_FOUND',
        message: '项目不存在',
        status: 404,
      }),
    );

    const wrapper = mountView();
    await flushPromises();

    expect(wrapper.text()).toContain('项目不存在或无权查看');
    expect(wrapper.text()).toContain('返回项目列表');
  });

  it('?tab=members 直达成员页签', async () => {
    routerMocks.routeQuery = { tab: 'members' };
    const wrapper = mountView();
    await flushPromises();

    const activeTab = wrapper.find('.el-tabs__item.is-active');
    expect(activeTab.exists()).toBe(true);
    expect(activeTab.text()).toContain('成员');
    expect(wrapper.find('.project-member-table').text()).toContain('张三');
    expect(wrapper.find('.project-member-table').text()).toContain('李四');
  });

  it('observer 显示观察者、PM 显示项目经理', async () => {
    const wrapper = mountView();
    await flushPromises();
    await switchTab(wrapper, 'members');

    const tableText = wrapper.find('.project-member-table').text();
    expect(tableText).toContain('项目经理');
    expect(tableText).toContain('观察者');
  });

  it('交付物空数组显示未设置交付物', async () => {
    vi.mocked(getProject).mockResolvedValue(
      makeProject({ deliverables: [] }),
    );
    const wrapper = mountView();
    await flushPromises();

    expect(wrapper.text()).toContain('未设置交付物');
  });

  it('paused 项目显示暂停提示', async () => {
    vi.mocked(getProject).mockResolvedValue(
      makeProject({
        status: 'paused',
        paused_at: '2025-02-01T00:00:00.000Z',
      }),
    );
    const wrapper = mountView();
    await flushPromises();

    expect(wrapper.text()).toContain('项目已暂停（暂停于 2025-02-01）');
  });

  it('描述为空显示暂无描述', async () => {
    vi.mocked(getProject).mockResolvedValue(
      makeProject({ description: '' }),
    );
    const wrapper = mountView();
    await flushPromises();

    expect(wrapper.text()).toContain('暂无描述');
  });

  it('任务列表为空显示项目下还没有任务', async () => {
    vi.mocked(listProjectTasks).mockResolvedValue({ items: [] });
    const wrapper = mountView();
    await flushPromises();
    await switchTab(wrapper, 'tasks');

    expect(wrapper.find('.project-task-empty').text()).toContain(
      '项目下还没有任务',
    );
  });

  it('切换页签更新 query', async () => {
    const wrapper = mountView();
    await flushPromises();
    await switchTab(wrapper, 'tasks');

    expect(routerMocks.replace).toHaveBeenCalledWith({
      query: { tab: 'tasks' },
    });
  });

  it('其他错误显示 ElAlert 错误文案', async () => {
    vi.mocked(getProject).mockRejectedValue(
      new ApiError({
        code: 'INTERNAL_ERROR',
        message: '服务器内部错误',
        status: 500,
      }),
    );
    const wrapper = mountView();
    await flushPromises();

    expect(wrapper.text()).toContain('加载失败');
    expect(wrapper.text()).toContain('服务器内部错误');
    expect(wrapper.text()).toContain('重试');
  });

  it('状态日志显示在概览页签底部', async () => {
    vi.mocked(listProjectStatusLogs).mockResolvedValue({
      items: [makeStatusLog()],
    });
    const wrapper = mountView();
    await flushPromises();

    const logText = wrapper.find('.project-status-log').text();
    expect(logText).toContain('进行中 → 已完成');
    expect(logText).toContain('项目完成');
    expect(wrapper.find('.status-log-actor').text()).toContain('张三');
  });

  it('状态日志为空显示暂无状态变更记录', async () => {
    vi.mocked(listProjectStatusLogs).mockResolvedValue({ items: [] });
    const wrapper = mountView();
    await flushPromises();

    expect(wrapper.text()).toContain('暂无状态变更记录');
  });
});
<<<END>>>