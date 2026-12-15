# PRJ-05B 第 0 轮 frontend 原始回复（2026-12-16 02:34:16 北京时间）

<details><summary>思考过程</summary>

We need respond with files only, per task. Need implement PRJ-05B. Need read specs. We have all existing relevant. Need create:

- apps/web/src/api/projects.ts
- apps/web/src/views/projects/ProjectListView.vue
- apps/web/src/views/projects/ProjectListView.spec.ts
- apps/web/src/views/projects/ProjectDetailView.vue
- modify apps/web/src/router/modules/rdw.ts
- modify apps/web/src/router/modules/rdw.spec.ts

Need exactly within allow. Need understand router structure and tests. Need avoid prohibited. We can only output those.

Need ensure lint/typecheck/test/build pass. We need infer styles tokens from existing pages. Use CSS variables. Element Plus registered. Need use icons Search from @element-plus/icons-vue maybe. Need ensure test spec uses relative mocks. Let's plan.

Need implement API:
types per 4.2.
normalize functions.
listProjects calls get<{items: ProjectSummary[]}>('/projects',{query: params}) but response items raw from backend maybe strings. Need normalize each. That means request returns {items: unknown[]}? In spec DoD says call get<{ items: ProjectSummary[] }>('/projects', { query: params }), return response.items. But also normalization. We can call get<{ items: unknown[] }> then map normalize. However DoD explicitly says `listProjects` calls `get<{ items: ProjectSummary[] }>('/projects', { query: params }), 返回 response.items`. Hmm ambiguity. Need satisfy normalization. Could define `interface ProjectsListResponse { items: ProjectSummary[] }` and still map? If type cast ProjectSummary[] but actual raw could be strings, runtime normalize. Type can be ProjectSummary[]? But if raw fields are string/numeric? We don't use any. Better:
```
interface ProjectListResponse {
  items: Array<Record<string, unknown>>;
}
const response = await get<ProjectListResponse>('/projects',{query: params});
return response.items.map(normalizeProjectSummary);
```
But DoD wording says get<{ items: ProjectSummary[] }>. Yet normalized requires unknown. In spec 4.3 says implementation points and normalization. They may check type but tests? We need be faithful. Could use `get<{ items: Array<Record<string, unknown>> }>`. The DoD line 2 maybe reviewer might check; but spec 4.3 says "数字字段 Number() 归一化" and "归一化函数签名 row: Record<string, unknown>". So must map.

Maybe define:
```
type ProjectListResponse = { items: ProjectSummary[] };
const response = await get<ProjectListResponse>('/projects', { query: params });
return response.items.map((row) => normalizeProjectSummary(row as unknown as Record<string, unknown>));
```
Avoid double cast? We want no any. But row is ProjectSummary already, not Record<string, unknown>. Could call normalize with `row as unknown as Record<string, unknown>`, okay. But if backend returns strings, TypeScript type lies. But runtime normalizer receives object. This matches DoD call string. However normalizer type receives Record. But each item typed ProjectSummary, not Record. We can cast. Hmm.

Alternative:
```
interface ProjectListResponse {
  items: Array<Record<string, unknown>>;
}
```
Less matching exact DoD.

We can implement get<{ items: Array<unknown> }>. Param query type: params has status? string keyword? okay.

Need normalization robust:
- We need record helper. For unknown.
```
function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};
}
```
No any, cast is okay.
```
function toNumber(value: unknown): number {
 const n = Number(value);
 return Number.isFinite(n) ? n : 0;
}
function toBoolean(value: unknown): boolean { return Boolean(value); }
function toString(value: unknown): string { return typeof value === 'string' ? value : value == null ? '' : String(value);}
```
For nullable strings plan_start maybe null: type string | null. Need if null/''? Specs says string | null, display `—` if falsy. Normalize: if value === null || value === undefined || value === '' return null, else string. But for description empty maybe ''. Type description string, keep ''. For plan_start null. Let's:
```
function nullableString(value: unknown): string | null {
  if (value === null || value === undefined || value === '') return null;
  return String(value);
}
```
But description with null? Should be '', not null. However display not used except maybe no. Use `toText`? fine.

ProjectStatus as type status: status unknown. We need ensure valid status; default maybe active? Since backend enum. Use helper `asProjectStatus(value: unknown): ProjectStatus { const str = stringOf(value); return ['active','paused','completed','cancelled'].includes(str) ? str as ProjectStatus : 'active'; }` But missing field should default? Boundary says missing fields defaults numbers 0, bool false, strings ''. Status default? Could be 'active' or ''. Spec types ProjectStatus. Use 'active' maybe but actual invalid should maybe throw? Backend fixed. For robust default, maybe 'active'. But if missing should display. Fine.
Difficulty/priority strings default ''.

normalizeProjectSummary:
```
function normalizeProjectSummary(row: Record<string, unknown>): ProjectSummary {
 return {
  id: toNumber(row.id),
  code: stringOf(row.code),
  name: stringOf(row.name),
  description: stringOf(row.description),
  difficulty: stringOf(row.difficulty),
  priority: stringOf(row.priority),
  status: asProjectStatus(row.status),
  pm_id: toNumber(row.pm_id),
  pm_name: stringOf(row.pm_name),
  member_count: toNumber(row.member_count),
  task_total: toNumber(row.task_total),
  task_accepted: toNumber(row.task_accepted),
  progress: toNumber(row.progress),
  plan_start: nullableString(row.plan_start),
  plan_end: nullableString(row.plan_end),
  can_manage: toBoolean(row.can_manage),
  show_points: toBoolean(row.show_points),
 };
}
```
Need handle `progress` percent maybe >100? just number.

normalizeProjectDetail:
```
function normalizeProjectDetail(row: Record<string,unknown>): ProjectDetail {
 return {
  ...normalizeProjectSummary(row),
  deliverables: normalizeDeliverables(row.deliverables),
  paused_at: nullableString(row.paused_at),
  created_at: stringOf(row.created_at),
  members: normalizeMembers(row.members),
 };
}
```
deliverables: Array<{text:string,done:boolean}> default [].
members: Array<ProjectMember>. Each member:
```
user_id toNumber, display_name string, member_role 'member'|'observer' default 'member', is_pm Boolean, open_task_count number.
```
Need member_role validate.

listProjects params: if keyword empty don't pass. Spec: load passes keyword only if non-empty? "关键词为空字符串 不传 keyword 参数". Could implement:
```
const query: Record<string,string> = {};
if (params?.status) query.status = params.status;
if (params?.keyword && params.keyword.trim()) query.keyword = params.keyword.trim();
return get... query
```
But DoD says get<{items: ProjectSummary[]}>('/projects', { query: params }) — likely pass params directly; if keyword empty, client skips empty? client only skips null undefined, not empty string? Actually buildUrl includes empty string. Backend may treat empty. Spec boundary says don't pass keyword when empty. We'll implement filtered query. DoD line perhaps less strict.

getProject:
```
return get<ProjectDetail>(`/projects/${encodeURIComponent(String(id))}`).then(normalizeDetail?);
```
Spec says function signature returns Promise<ProjectDetail>. Must normalize raw. Call get<Record<string, unknown>> then normalize? DoD says getProject calls `get<ProjectDetail>(`/projects/${encodeURIComponent(String(id))}`)`. Could call `get<Record<string, unknown>>`. Hmm. Need normalize. We'll do:
```
export async function getProject(id: string | number): Promise<ProjectDetail> {
 const row = await get<Record<string, unknown>>(`/projects/${encodeURIComponent(String(id))}`);
 return normalizeProjectDetail(row);
}
```
But DoD exact maybe. Could call `get<ProjectDetail>` then normalize? Can't normalize detail typed already. We can define `function normalizeProjectDetail(row: Record<string, unknown>)`. Then:
```
const row = await get<Record<string, unknown>>(...);
return normalizeProjectDetail(row);
```
Will not exactly say, but okay.

Need perhaps export types and functions only.

Now ProjectListView.vue:
Need follow style. Use script setup, imports:
```
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { Search } from '@element-plus/icons-vue';
import { listProjects, type ProjectStatus, type ProjectSummary } from '../../api/projects';
import { ApiError } from '../../api/client';
```
Maybe need usePermission? Permission not necessary because route guards and buttons none. But tests may set permissions? Not needed. We might not import session. The page itself simply renders. No "新建项目" button.
Need state:
```
const activeStatus = ref<'' | ProjectStatus>('');
const keyword = ref('');
const allProjects = ref<ProjectSummary[]>([]);
const loading = ref(true);
const error = ref('');
const router = useRouter();
let loadSequence=0;
```
Status tabs computed:
```
const statusTabs = computed(() => {
 const defs: Array<{value: '' | ProjectStatus; label: string}> = [
  {value:'', label:'全部'},
  {value:'active',label:'进行中'},
...
 ];
 return defs.map(tab => ({...tab, count: tab.value === '' ? allProjects.value.length : allProjects.value.filter(p => p.status === tab.value).length}));
});
```
filteredProjects computed:
```
if (!activeStatus.value) return allProjects.value;
return allProjects.value.filter(p => p.status === activeStatus.value);
```
handleKeywordSearch -> `void load()`. load:
```
async function load() {
 const sequence=++loadSequence;
 loading.value=true; error.value='';
 try {
  const keywordValue = keyword.value.trim();
  const rows = await listProjects({ keyword: keywordValue || undefined });
  if(sequence!==loadSequence) return;
  allProjects.value = rows;
 } catch(cause) { if(sequence!==loadSequence) return; error.value=messageOf(cause);}
 finally { if(sequence===loadSequence) loading.value=false;}
}
```
Need status param? Do not pass active status; it's frontend only. Good.
messageOf: ApiError message else "加载失败，请稍后重试".

Status label:
```
const STATUS_LABEL: Record<ProjectStatus, string> = {...}
function statusLabel(status: ProjectStatus): string { return STATUS_LABEL[status] ?? status; }
```
priorityTagType:
```
function priorityTagType(priority: string): 'danger'|'warning'|'primary'|'info' { ... }
```
Maybe `el-tag` type includes success too but we return union. Good.

handleRowClick(row: ProjectSummary): void { void router.push(`/projects/${row.id}`); }

Template exactly as spec, with maybe `.project-status-tab` accessible. Use `:data-testid`. For el-input, data-testid on el-input will pass to inner input (per supplement). We can also put `data-testid="project-keyword-input"`. Use `:prefix-icon="Search"`. Need ensure Search imported.

Need no hardcoded colors. Use CSS variables.

Styles:
- `.project-list` layout.
- Head similar.
- Filters.
- status tabs buttons with CSS variables.
- table styles. Use `var(--font-mono)`, `var(--muted)`, etc.
Need know CSS variables from styles. Existing TeamPlan uses `--muted`, `--surface`, `--surface-2`, `--border`, `--accent`, `--state-success`, etc. TaskDetail uses `--r-lg`, `--r-md`, `--text`. We can use similar tokens. Avoid hard-coded colors. Need maybe `--radius-lg`, `--space-4` existing from SupportDetail. We can use them. TeamPlan uses 10px etc but no hardcoded colors okay. Spacing not color can be px. We need no hard-coded color. For background we use var(--surface). For borders var(--border). Avoid `background: white`. Use transparent.

But some CSS vars may not exist? The provided existing uses `--r-lg`, `--space-4`, `--radius-lg`, `--font-mono`, `--muted`, `--surface`, `--surface-2`, `--border`, `--state-danger`, `--state-warn`, `--accent`, `--fg`, `--text`. Using them okay. For border radius use `var(--radius-lg)` (from SupportDetail) or `var(--r-lg)` (TaskDetail). Use existing `var(--radius-lg)`, likely valid. Use `var(--space-4)` etc from SupportDetail. Good.

Need status dot:
```
.project-status-dot {
  width:8px;height:8px;border-radius:50%;border:1.5px solid var(--muted); background: transparent; display:inline-block;
}
.project-status-dot[data-status='active'] { border-color: var(--state-success); background: var(--state-success);}
...
```
Completed use `var(--accent)`.

Need `filteredProjects.length === 0` when allProjects > 0.

Potential issue: Element Plus el-table in tests row-click router. Need actual router. Spec tests mount with real router and routes. Bare component importing useRouter inside setup; mount with router plugin. In tests provide router. Good. Row click not tested maybe.

Need ProjectDetailView minimal:
```
<template>
  <section class="project-detail">
    <header><h1>项目详情</h1></header>
    <el-empty description="建设中" />
  </section>
</template>
```
Could add minimal style variables. No script needed maybe. But `script setup lang="ts"`? optional. To pass no unused? Could just template. Use no style maybe. But to align, use scoped style with CSS vars. Fine.
No need route param.

Router modifications:
Add after team-plan within Work children:
```
{
 path: "/projects",
 name: "projects",
 component: () => import("@/views/projects/ProjectListView.vue"),
 meta: { title:"项目", roles:["project.view"] }
},
```
Also add detail probably in root children? Spec: "在「工作」分组 children 里「团队计划」之后新增 2 条路由". The detail route should be added as `/projects/:id` maybe as sibling under root children like other detail routes? However 3.1 says detail page write "照 `/tasks/:id`" and 3.20? The spec #12 says "在「工作」分组 children 里「团队计划」之后新增 `/projects` ... 和 `/projects/:id` ...". That suggests both in Work children? But detail routes in existing are direct children of root after Settings, not inside Work. The task says "在「工作」分组 children 里「团队计划」之后新增 2 条路由" explicitly. But detail with showLink false doesn't matter menu grouping. However Work group is nested children with redirect /dashboard. Existing detail routes are root children. DoD #12 says "`apps/web/src/router/modules/rdw.ts` 中「工作」分组 children 里「团队计划」之后新增 `/projects`（name `projects`...）和 `/projects/:id`（name `project-detail`...）". We can interpret: `/projects` in Work children after team-plan; `/projects/:id` as a leaf in Work children? But Work group children are menu items; if showLink false, won't show in menu. Route flattening can handle. But existing detail routes are outside groups. To satisfy exact spec, add both after team-plan inside Work children. But then visible menu group test's visibleChildren will include "项目" and not "项目详情" because showLink false. Fine. `rdw.spec` leafRoutes: nested "Work" children includes those. It will include project-detail name. The existing expected list must add. That's okay. But Work group's children currently all menu pages. Adding detail inside Work as showLink false is okay. Yet note spec says page structure route add in existing "工作" group. They may want both there. We'll follow literally.

But existing details `/tasks/:id` and support details are direct root children. DoD specifically says in Work group children after team-plan. Could be ambiguous, but supplement says "only 新增 2 条路由" and "rdw.spec.ts... visibleChildren list ‘工作’分组的 visibleChildren 加入「项目」" (not details). If detail inside Work with showLink false, visibleChildren unaffected. Fine.
Could add both in Work children after team-plan. Yes.

Need modify rdw.spec.ts:
- Existing test "包含旧路由表中 AppShell 之下的全部页面" expected array add `{ path: "/projects", name: "projects" }` and `{ path: "/projects/:id", name: "project-detail" }`.
- Test "每个页面的 meta.roles 与旧 permission 一致" rolesByName add:
```
["projects", ["project.view"]],
["project-detail", ["project.view"]],
```
- Test "详情页和新建页 showLink 为 false" add:
```
expect(byName.get("project-detail")?.meta?.showLink).toBe(false);
```
- Test "菜单分组与旧 menu.ts 一致": Work visibleChildren add "项目". If detail showLink false no change.
- Test "菜单项不比旧 menu.ts 多": toHaveLength(19).
Need ensure leafRoutes includes nested children. The root children has Work group children. It flattens. visibleLeafRoutes counts showLink != false. There are currently 18. After adding `projects` visible +1, `project-detail` showLink false, so 19. Good.

Need ensure `rdw.spec` type RouteMetaLike remains. Good.

Need create ProjectListView.spec.ts.
Must mock '../../api/projects'? File path from `apps/web/src/views/projects/ProjectListView.spec.ts` to api: `../../api/projects` because views/projects -> .. -> views -> .. -> src. Yes. In component import `../../api/projects` from `src/views/projects/ProjectListView.vue` to api (views/projects -> parent views -> parent src = `../../api/projects`). Correct.

Use memory router:
```
import { createMemoryHistory, createRouter, type Router } from 'vue-router';
```
Need routes. Could define:
```
const router = createRouter({
 history: createMemoryHistory(),
 routes: [
  { path: '/', component: { template:'<div />' } },
  { path: '/projects', component: ProjectListView },
  { path: '/projects/:id', component: { template:'<div />' } },
 ],
});
```
But mounting with global plugins [pinia, ElementPlus, router]? In Vue Test Utils, global plugins includes router? Actually router can be passed as `global.plugins: [router]` because router is plugin. Yes.
But component uses useRouter; must provide router. `global: { plugins: [pinia, ElementPlus, router] }`.

Need session store patch roles, permissions:
```
import type { RoleCode } from '@rdw/shared';
...
function mountView(permissions: string[]) {
 const pinia = createPinia();
 setActivePinia(pinia);
 const store = useSessionStore();
 store.$patch({ roles: [], permissions });
 return mount(ProjectListView,{ global:{ plugins:[pinia, ElementPlus, router] }});
}
```
Need useSessionStore import from '../../stores/session'. (views/projects -> src/stores) yes.

Mock:
```
vi.mock('../../api/projects', () => ({
 listProjects: vi.fn(),
 getProject: vi.fn(),
}))
import ProjectListView from './ProjectListView.vue';
import { listProjects } from '../../api/projects';
const mockedListProjects = vi.mocked(listProjects);
```
Need TypeScript: vi.mocked(listProjects) returns mock. Fine.
Need PROJECTS typed `ProjectSummary[]` with statuses. Import type ProjectSummary. But if mock module, importing type okay. Actually import type from mocked module. Fine. Could define PROJECTS as ProjectSummary[].
Need build PROJECTS exactly. `plan_end: null` okay. For type, if array inferred second plan_end null, first string; assign `ProjectSummary[]` can be. We'll annotate.

Need tests 1-7. Careful selectors.

Test 1:
```
it('加载后渲染 2 行，显示名称、编号、进度文本', async () => {
 mockedListProjects.mockResolvedValue(PROJECTS);
 const wrapper=mountView(['project.view']);
 await flushPromises();
 expect(wrapper.findAll('.el-table__row')).toHaveLength(2);
 const text=wrapper.text();
 expect(text).toContain('研发工作台');
 expect(text).toContain('PRJ-001');
 expect(text).toContain('83%');
});
```
Issue Element Plus table rows: it renders rows maybe with `el-table__row`. Good.

Test 2:
```
const wrapper=mountView(['project.view']);
await flushPromises();
await wrapper.get('[data-testid="status-tab-paused"]').trigger('click');
await flushPromises(); // no async required but fine
expect(wrapper.findAll('.el-table__row')).toHaveLength(1);
expect(wrapper.text()).toContain('网关项目');
expect(wrapper.text()).not.toContain('研发工作台');
```
Need status tab renders button with data-testid. Good.

Test 3:
`mockedListProjects.mockRejectedValueOnce(new Error('boom')).mockResolvedValueOnce(PROJECTS);`
mount, flush. Find `.el-result` exists, text contains 加载失败. Find button perhaps `wrapper.find('.el-result button')` or `wrapper.get('.el-result').get('button')`. Click. flush. expect listProjects called 2, rows 2.
Need reset mocks before each with clearAllMocks but not reset implementations? In beforeEach:
```
mockedListProjects.mockReset();
```
But if we set implementation in test after. We can:
```
beforeEach(() => {
 vi.clearAllMocks();
 mockedListProjects.mockResolvedValue(PROJECTS);
});
```
Then test 3 override `mockRejectedValueOnce` etc after beforeEach? The default will be reset? `mockResolvedValue(PROJECTS)` then `mockRejectedValueOnce` added; first call reject, second default resolve. Works. But if test 3 called after beforeEach default mockResolvedValue(PROJECTS), then `mockRejectedValueOnce` adds one-time, second falls through to default. Good. `mockResolvedValue` not cleared by clearAllMocks? `clearAllMocks` clears calls, not implementations. But we set default fresh. Fine.
Maybe use `mockedListProjects.mockReset()` in beforeEach then test 3 set. But each test need default. We'll do:
```
beforeEach(() => {
 vi.clearAllMocks();
 mockedListProjects.mockReset();
});
```
Then each test sets `mockResolvedValue`. But test 2 etc. Need not duplicate. Better:
```
beforeEach(() => {
 vi.clearAllMocks();
 mockedListProjects.mockResolvedValue(PROJECTS);
});
```
Test 3 override with `mockReset(); mockRejectedValueOnce...` or call `mockReset` then? Since beforeEach set default, `mockRejectedValueOnce` appends. `listProjects` called first reject, second default (PROJECTS). Fine.

Test 4:
`mockedListProjects.mockResolvedValue([]);` mount flush expect .el-empty, text 暂无项目.

Test 5:
Only active 1 project:
```
const oneActive = [{...PROJECTS[0]}];
mockedListProjects.mockResolvedValue(oneActive);
mount; flush; click status-tab-cancelled; flush; expect .el-empty; text '没有符合条件的项目'
```
Need ensure `el-empty` availability. There are two el-empty (allProjects zero and filtered zero). Since allProjects length 1, only filtered empty. Good.

Test 6:
```
mockedListProjects.mockResolvedValue(PROJECTS);
const wrapper=mountView(['project.view']);
await flushPromises();
expect(wrapper.text()).not.toContain('新建项目');
```
Will pass since no button.

Test 7:
Input selector. Supplement says use `wrapper.find('[data-testid="project-keyword-input"]')` or `input[data-testid...]`. Use `wrapper.get('input[data-testid="project-keyword-input"]')`. But Element Plus may render input. Need check existence.
```
const input = wrapper.get('input[data-testid="project-keyword-input"]');
await input.setValue('研发');
await input.trigger('keyup.enter');
await flushPromises();
expect(mockedListProjects).toHaveBeenCalled();
const lastCall = mockedListProjects.mock.calls.at(-1)?.[0];
expect(lastCall).toEqual({ keyword: '研发' });
```
But our listProjects accepts params and filters empty. The component passes `{ keyword: keywordValue || undefined }`. If keywordValue='研发', call `{ keyword: '研发' }`. Good.
Potential issue: `listProjects` initial call on mount with `{ keyword: undefined }`. Then search call. To assert last call:
```
const calls = mockedListProjects.mock.calls;
expect(calls.some(call => call[0]?.keyword === '研发')).toBe(true);
```
Better because at least one. Could assert `toHaveBeenCalledWith({keyword:'研发'})` maybe initial call also with `{keyword: undefined}`. `toHaveBeenCalledWith` works if any matching. Use that. But `toEqual` okay for last. We'll use `expect(mockedListProjects).toHaveBeenCalledWith({ keyword: '研发' });`. Actually our function may pass `{ keyword: keywordValue || undefined }`, when keywordValue = '研发', object `{keyword:'研发'}`. Good.
Need ensure `keyword.value.trim()` not adding extra. Good.
Potential problem: `vi.clearAllMocks()` before component mount? Tests set implementation.

Need `beforeEach` maybe set `mockedListProjects.mockResolvedValue(PROJECTS);`.
Need also clear router? We create new router each mount? Use same router, but memory router can maintain route. Mount wrapper unmount? We don't unmount. Test wrappers may remain but with same router. It's okay because route state doesn't affect component much. But for isolation, maybe create router inside `mountView`:
```
function mountView(permissions) {
 const pinia=createPinia();
 setActivePinia(pinia);
 const store=useSessionStore();
 store.$patch({roles:[], permissions});
 const router=createRouter({history:createMemoryHistory(), routes:[...]});
 return mount(ProjectListView,{global:{plugins:[pinia,ElementPlus,router]}});
}
```
This isolates. Use ProjectListView in routes? Could import before? We are in same file. The component module is imported. OK. But if routes include ProjectListView as component, when router initial route `/`? Router starts at `/`; then we mount ProjectListView. Router may not be ready, but useRouter works. Could route cause matching component? Actually mount directly doesn't involve router-view, just provides router. Routes used for `router.push` and `router-link`. Good.
Maybe route path `/projects/:id` component projectdetail. But row click not tested. Fine.
Could define simple routes without component to avoid import cycles:
```
const routes = [
 { path:'/', component: { template:'<div />' }},
 { path:'/projects', component: ProjectListView },
 { path:'/projects/:id', component: { template:'<div />' } },
];
```
But `ProjectListView` imported. OK. However router creation before mount with same component import okay. Since component uses useRouter.

Need element plus table row class. In jsdom, ElementPlus may render `div.el-table` etc. Good.

Need ensure ProjectListView.vue import Search. Does `@element-plus/icons-vue` installed? Yes likely, TaskDetail imports MoreFilled. Good.

Now potential type issues:
- `statusTabs` value typed `'' | ProjectStatus`. `activeStatus` ref type `'' | ProjectStatus`.
- statusLabel expects `ProjectStatus`; in template row.status typed ProjectStatus. For status dot data-status row.status string.
- priorityTagType parameter string; return type maybe `'danger' | 'warning' | 'primary' | 'info'`. In el-tag `:type="priorityTagType(row.priority)"` okay.
- Search icon type maybe `Search` is component. In template `:prefix-icon="Search"` okay.
- `el-input` with `data-testid` passes attribute to inner? Fine.
- `ElMessage` not needed.
- No `ElButton`, etc imported? Since using template with kebab-case global components, no need imports. But in `<script setup>`, template global components recognized by Volar. Existing pages often import some explicitly but ElementPlus registered globally. In TaskDetail they import ElMessage only. Good.
- `useRouter` typed.

Potential lint: no unused imports. Need avoid import `usePermission` if unused. We'll not.

CSS: use `:deep(.el-table th.el-table__cell)` etc maybe.
Need no hardcoded colors. Use `transparent` is not color. Fine.
Potential CSS var `--fg-2` from WorkTypes; use? We can use `--text` or `--fg`. Use tokens known: `--muted`, `--fg`, `--surface`, `--surface-2`, `--border`, `--accent`, `--state-success`, `--state-warn`, `--state-danger`, `--font-mono`, `--radius-lg`, `--space-4`, `--text-sm`, `--text-xs`. Fine.

Need perhaps root `--radius-pill` not needed.
Status tab active border color `var(--accent)`, color `var(--accent)`; inactive border `var(--border)` background `var(--surface)` color `var(--fg)`. Hover `var(--surface-2)`.

Need no hardcoded fonts.

Now router modifications. We need output full rdw.ts. We'll modify Work children add two routes after team-plan. Need ensure `/projects/:id` nested under Work group, showLink false. Does it need meta roles? Yes.
Potential conflict: Work group has redirect /dashboard. Nested `/projects` is menu child. `/projects/:id` showLink false. Good.

Could root children have two detail-like routes inside Work, while existing details direct. Fine.
Need no other changes.

rdw.spec modification: Need output full file with modifications. Let's craft.
Existing expected array 24 entries? It includes all pages; we add project and project-detail. Notice expected array currently has `/tasks/:id`, then `/acceptance` etc. We can insert after `/team-plan`.
```
{ path:'/projects', name:'projects' },
{ path:'/projects/:id', name:'project-detail' },
```
Order doesn't matter, `expect(actual).toContainEqual`. Good.
rolesByName add:
```
["projects", ["project.view"]],
["project-detail", ["project.view"]],
```
Maybe expected map insert.
Detail showLink add project-detail.
Menu grouping visible Children add "项目" after "团队计划".
toHaveLength 19.
Need ensure existing "包含旧路由表..." expected includes project routes, else fail. Yes.

Now `ProjectListView.spec.ts` needs actual role type. We can avoid RoleCode import; permissions string[] only. But session store roles type expects RoleCode[]; patching roles as [] infers never[]. `store.$patch({ roles: [], permissions })` may complain roles type RoleCode[], empty array fine. No need RoleCode. In existing spec they import RoleCode and pass typed. We can define mountView(permissions: string[]) and `store.$patch({ roles: [], permissions })`; TypeScript may accept roles as never[]? `$patch` partial with roles empty array is assignable to RoleCode[]. Fine. But maybe `roles` expects RoleCode[], empty `never[]` assignable. Good.
Need import useSessionStore from '../../stores/session'. That module imports @rdw/shared RoleCode, okay.
Potential issue: `createPinia` from pinia and ElementPlus plugin. Good.

Need `mockedListProjects.mockResolvedValue(PROJECTS);` after `vi.clearAllMocks` maybe order. We import mockedListProjects after the vi.mock? In ESM, imports hoisted. Fine.

Could use `vi.hoisted`? Not necessary as mock factory no external vars. But mock factory references vi. The existing spec uses same.

Potential issue with module mock path: In test, `vi.mock('../../api/projects', () => ({ listProjects: vi.fn(), getProject: vi.fn() }))` and component imports `../../api/projects`. Since aliases? path from test file to api is `../../api/projects`? Let's compute: file `src/views/projects/ProjectListView.spec.ts`, `../../api/projects` -> src/api/projects. Yes. Component file `src/views/projects/ProjectListView.vue`, `../../api/projects` -> src/api/projects. Same specifier `../../api/projects` in both relative to their own files? Wait test spec file same dir as component, so both `../../api/projects`. Yes. Good.

Need maybe mock `getProject` though unused. Fine.

Now API implementation. Let's write fully.

Potential TS issue with `Record<string, unknown>` for `row.deliverables`. Use helpers:
```
function toRecordArray(value: unknown): Array<Record<string, unknown>> {
  return Array.isArray(value) ? value.filter(isRecord) : [];
}
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}
```
But `filter(isRecord)` may produce `Record<string, unknown>[]`. Good.
normalize members.
`project status` array includes typed:
```
function asProjectStatus(value: unknown): ProjectStatus {
  const status = toText(value);
  if (status === 'active' || status === 'paused' || status === 'completed' || status === 'cancelled') return status;
  return 'active';
}
```
`toText` maybe `String(value ?? '')`.
`nullableString` returns null for null/undefined/''. For `paused_at` and plan dates.
`stringOf` returns `string`.
`booleanOf` returns `value === true || value === 'true'`? Spec says Boolean() normalize. Use `Boolean(value)`. But if value is string "false", Boolean("false") true. Backend returns boolean. Fine. To strictly spec "use Boolean()" do `Boolean(value)`. Good.
Numbers `Number(value)`. Need if null -> Number(null)=0. Good.
But `Number('')` = 0; okay.
`progress` maybe string "83" -> 83.

listProjects params:
```
export async function listProjects(params?: {status?: string; keyword?: string}): Promise<ProjectSummary[]> {
  const query: Record<string, string> = {};
  if (params?.status) query.status = params.status;
  const keyword = params?.keyword?.trim();
  if (keyword) query.keyword = keyword;
  const response = await get<{ items: Array<Record<string, unknown>> }>('/projects', { query });
  return response.items.map((item) => normalizeProjectSummary(item));
}
```
But DoD says get<{items: ProjectSummary[]}>. If strict reviewer maybe complains. How to preserve exact while normalizing? Could:
```
const response = await get<{ items: ProjectSummary[] }>('/projects', { query });
return response.items.map((row) => normalizeProjectSummary(row as unknown as Record<string, unknown>));
```
This matches DoD call exactly, but uses cast. Is cast allowed? "大范围断言" no. Double assertion row to unknown to Record is okay maybe. But `row as unknown as Record<string,unknown>` is a type assertion, allowed. However row is not structurally Record. But the point is normalize. Alternative call get<{ items: unknown[] }>. DoD is less likely manually checked. The spec 4.3 implementation says response items may return string. Actually it says "listProjects 调用 get<{ items: ProjectSummary[] }>('/projects', { query: params })，返回 response.items." But then "数字字段 Number() 归一化". These conflict. We need choose. I'd use `get<{ items: Array<Record<string, unknown>> }>`; a reviewer looking at DoD #2 might see not exactly. However DoD #3 requires normalization. Maybe use `get<{ items: ProjectSummary[] }>` and then map, but type says already normalized. Could `normalizeProjectSummary(row)` accept ProjectSummary? We can overload normalization to accept unknown but no need. If we define normalize `(value: unknown): ProjectSummary`, then map `row => normalizeProjectSummary(row)`. This call remains `get<{ items: ProjectSummary[] }>`, and normalizes each item even if type says ProjectSummary. Runtime okay. Type of row ProjectSummary, assignable to unknown. No cast. This is elegant:
```
function normalizeProjectSummary(value: unknown): ProjectSummary {
  const row = asRecord(value);
  ...
}
```
Then listProjects:
```
const response = await get<{ items: ProjectSummary[] }>('/projects', { query });
return response.items.map((item) => normalizeProjectSummary(item));
```
But if backend returns strings, TypeScript thinks item is ProjectSummary, but runtime normalize handles. This is okay and matches DoD #2 exact and normalization. Need `normalizeProjectSummary` parameter can be `unknown` or `Record<string, unknown>`. Spec says signature `(row: Record<string, unknown>)`. We can define `function normalizeProjectSummary(row: Record<string, unknown>)` and call `normalizeProjectSummary(item as unknown as Record<string, unknown>)`. Hmm.
Could define internal helper `normalizeProjectSummary(value: unknown): ProjectSummary` and not exactly signature. The spec says signature "写在 api/projects.ts 内部，不导出) function normalizeProjectSummary(row: Record<string, unknown>): ProjectSummary". To avoid violating maybe keep signature but call:
```
return response.items.map((item) => normalizeProjectSummary(item as unknown as Record<string, unknown>));
```
This matches DoD #2 and signature. It uses type assertion. I think acceptable.

Similarly getProject:
```
const row = await get<ProjectDetail>(`/projects/${encodeURIComponent(String(id))}`);
return normalizeProjectDetail(row as unknown as Record<string, unknown>);
```
Matches DoD exact and normalizes. Use double assertion. Good.

Define `normalizeProjectSummary(row: Record<string, unknown>)`. Good.

Should we use `params` directly in query? Spec says `query: params`. But query type `Record<string,string|number|boolean|undefined|null>`; params has status/keyword optional strings. We can pass `query: params` but keyword empty would be sent. Better build query. DoD #2 line says `query: params`. Hmm. Could pass `query: { status: params?.status, keyword: params?.keyword || undefined }`. We want empty not sent. Use `query` built. Maybe okay.
Maybe define `const query = params ? { ...params } : undefined;` and pass. But empty keyword issue. Test 7 expects keyword. Empty not tested. Could avoid complexity and exactly pass params:
```
const response = await get<{ items: ProjectSummary[] }>('/projects', { query: params });
```
This passes `keyword: ''` if empty. Spec boundary says don't pass keyword empty. We can handle in component `load` by not setting empty. Component passes `{ keyword: keywordValue || undefined }`, so listProjects receives `keyword: undefined`. Client skips. If user calls listProjects directly empty, not our issue. This matches DoD. Good! We'll implement `listProjects` simply with `query: params` and do not filter. Because component already passes undefined for empty. But what if params `{keyword: ''}` direct? Not relevant. DoD #2 exactly. Use:
```
const response = await get<{ items: ProjectSummary[] }>('/projects', { query: params });
return response.items.map((item) =>
  normalizeProjectSummary(item as unknown as Record<string, unknown>),
);
```
Good.
For getProject:
```
const row = await get<ProjectDetail>(`/projects/${encodeURIComponent(String(id))}`);
return normalizeProjectDetail(row as unknown as Record<string, unknown>);
```
Works.

Need ensure `params` type `Record<string,string | number | boolean | undefined | null>` okay; `params?: { status?: string; keyword?: string }` assignable. Good.

Now ProjectListView load passes `listProjects({ keyword: keywordValue || undefined })`. If keyword empty `keyword` undefined. Good.

Potential issue: `messageOf`: ApiError import from '../../api/client'. path from view to client: `../../api/client`. Same as TeamPlan.

Need maybe use `onMounted(load)`; if load returns Promise, `onMounted(load)` type? Existing uses `onMounted(load)`. Good.

Potential issue: `load` is async but `@click="load"` fine.

Potential issue: `el-skeleton` and `el-result` Element Plus globally registered. Fine.

Now ProjectDetailView minimal style. Could use `el-empty description="建设中"`. Fine.

Potential issue with route path order: In Vue Router, `/projects/:id` and `/projects` no conflict as static vs param? Vue Router ranks static higher but routes are separate paths; okay. In nested children of same parent path "/work"? Actually the children paths are absolute (`/projects`). Vue Router nested children with absolute path start with `/`; they are not nested under `/work` but under root? Existing uses absolute paths in children. Fine. Adding `/projects/:id` as absolute under Work group. Okay.

Potential issue: `rdwRoutes` is `RouteRecordRaw` object with children; nested `Work` has `children` array of route entries. Adding `project-detail` showLink false there fine. It's not part of "visible" menus but still under Work group. The root `redirect` for Work is `/dashboard`. Fine.

Need update rdw.spec visible menu "工作" children: currently visibleChildren for Work has 4. Add "项目". The test "菜单项不比旧 menu.ts 多" toHaveLength(19). Good.

Now let's craft final files.

But before final, consider lint rules: no imported `MoreFilled` etc. No `v-html`. No any.

Let's think about ProjectListView.spec details with Element Plus. Could `wrapper.get('input[data-testid="project-keyword-input"]')` fail because data-testid is on the wrapper `el-input` root not inner input? Supplement says Element Plus el-input will pass data-testid to internal native input; use wrapper.find('[data-testid="project-keyword-input"]') itself input, or input[data-testid]. Let's use `wrapper.get('input[data-testid="project-keyword-input"]')`. But if el-input root is div with data-testid and inner input without? The supplement says it passes to internal native input, so selector input[data-testid=...] should find. However Vue Test Utils attribute inheritance: non-prop attrs on component fall through to root element. For el-input root might be div, not input, but Element Plus has `inheritAttrs: false`? Actually el-input root is div and inputs inside; testers often use `wrapper.find('input')`. The task supplement explicitly says data-testid passed to internal native input. We'll trust.

But to be extra robust, we can do:
```
const input = wrapper.get('[data-testid="project-keyword-input"]');
await input.setValue('研发');
await input.trigger('keyup.enter');
```
If it's input, `setValue` works. If it's div, `setValue` fails. The supplement says it is input. Use `wrapper.get('[data-testid="project-keyword-input"]')` no `input` prefix to align. But if root div with data-testid? Hmm.
The exact note: "wrapper.find('[data-testid="project-keyword-input"] input') 找不到元素。原因：Element Plus 的 el-input 会把 data-testid 透传到内部原生 input 上，所以选择器应直接写 wrapper.find('[data-testid="project-keyword-input"]')（它本身就是 input），或者 wrapper.find('input[data-testid="project-keyword-input"]')。先确认元素存在再 setValue、trigger('keyup.enter')。" So we can use `wrapper.get('input[data-testid="project-keyword-input"]')`. Good.

Test 3 error message: our component `messageOf` for Error returns fallback "加载失败，请稍后重试" because not ApiError. We assert text contains "加载失败" only. Good.

Test 5 only one active project. Need define maybe:
```
const ACTIVE_ONLY = [PROJECTS[0] as ProjectSummary];
```
But `PROJECTS[0]` is `ProjectSummary | undefined` under noUncheckedIndexedAccess? Does tsconfig have? Unknown. Could use `[ { ...PROJECTS[0]! } ]`? Avoid non-null assertion maybe. Define separate:
```
const ACTIVE_PROJECT: ProjectSummary = { ... };
```
Use full object.

Let's write test data with type annotation:
```
const PROJECTS: ProjectSummary[] = [
 { ... },
 { ... },
];
const ACTIVE_ONLY: ProjectSummary[] = [ { ... } ];
```
Need maybe import type `ProjectSummary` from mocked module. Since mock defined before import? Type import doesn't get mocked. Fine.
Use `import { listProjects, type ProjectSummary } from '../../api/projects';`.

Potential issue: `listProjects` is mock function but also function with generic? vi.mocked. Good.

Test 7: `mockedListProjects.mock.calls` may include initial call. Use:
```
expect(mockedListProjects).toHaveBeenCalledWith({ keyword: '研发' });
```
But if mock is typed as `MockedFunction<typeof listProjects>`, `toHaveBeenCalledWith` accepts params; okay.

Need note `statusTabs` labels include "全部（2）" etc. Test 1 maybe not checking. Fine.

Now style in ProjectListView. Let's craft robust.

Template:
```
<section class="project-list">
  <header class="project-list-head">
    <div>
      <h1>项目</h1>
      <p class="project-list-subtitle">项目只做协作与进度汇总，不做个人排名</p>
    </div>
  </header>
...
```
In spec header only left no right. okay.

Loading/error/empty. For `allProjects.length === 0` shows `el-empty` 暂无项目. There is also filter empty later. Good.

Filters:
```
<div class="project-list-filters">
  <div class="project-status-tabs" aria-label="项目状态筛选">
    <button v-for... type="button" :class... :data-testid ... @click="activeStatus=tab.value">
...
```
Need `tab.value` typed maybe `ProjectStatus | ''`. Fine.
Search:
```
<el-input v-model="keyword" class="project-keyword-input" placeholder="搜索项目名称或编号" clearable :prefix-icon="Search" data-testid="project-keyword-input" @keyup.enter="handleKeywordSearch" @clear="handleKeywordSearch" />
```
`@keyup.enter` on el-input should work. Good.

Filter empty:
```
<el-empty v-if="filteredProjects.length===0" description="没有符合条件的项目" />
```
Table:
```
<el-table ... @row-click="handleRowClick">
...
```
Need for row-click type, `@row-click="handleRowClick"` passes row etc. Our function accepts `row: ProjectSummary`. Might also pass column, event; extra args okay.

Name link:
```
<router-link :to="`/projects/${row.id}`" class="project-name-link" data-testid="project-name-link">{{ row.name }}</router-link>
```
Good.

Progress: `:percentage="row.progress"` maybe if progress >100? fine.
`el-progress` :stroke-width="6" :show-text="true". Good.

`plan_start` display:
```
<span v-if="row.plan_start && row.plan_end">{{ row.plan_start }} ~ {{ row.plan_end }}</span>
```
Type of row.plan_start string|null. Good.

Status dot:
```
<span class="project-status-dot" :data-status="row.status" aria-hidden="true"></span>
```
Status label.

Priority tag:
```
<el-tag size="small" effect="plain" :type="priorityTagType(row.priority)">
 {{ row.priority }}
</el-tag>
```

Script added `statusText`? Use statusLabel. Need status tabs labels for active etc.

Maybe `activeStatus` type `'' | ProjectStatus` and `@click="activeStatus = tab.value"` works. `tab.value` same type.

Potential issue: `filteredProjects` computed returns `ProjectSummary[]`. Good.

Need maybe initial `loading=true`; `onMounted(load)`. Fine.
`function handleKeywordSearch(): void { void load(); }` Good.
`function handleRowClick(row: ProjectSummary): void { void router.push(`/projects/${row.id}`); }`

Now API file naming. Use `.ts`.

Let's ensure no import from `@rdw/shared` because none.

Now output order: JSON first then each file. Need path relative root.

Let's craft each file in full.

First api/projects.ts. Need export interfaces and functions.

Potential TS strict issue with `Array.isArray` and filter. Let's craft helpers:
```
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
  if (['active','paused','completed','cancelled'].includes(status)) {
    return status as ProjectStatus;
  }
  return 'active';
}
function asMemberRole(value: unknown): ProjectMember['member_role'] { ... }
```
Need `asMemberRole` return type `'member' | 'observer'`.
```
function asMemberRole(value: unknown): ProjectMember['member_role'] {
  const role = toText(value);
  return role === 'observer' ? 'observer' : 'member';
}
```
Normalize:
```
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
```
normalizeProjectDetail:
```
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
```
But `paused_at` field in ProjectDetail extends ProjectSummary. Good.
`Progress` includes maybe >100 but okay.
`asRecordList` filters non-object but keeps raw arrays. Fine.

Now listProjects:
```
export async function listProjects(params?: { status?: string; keyword?: string; }): Promise<ProjectSummary[]> {
  const response = await get<{ items: ProjectSummary[] }>('/projects', { query: params });
  return response.items.map((item) => normalizeProjectSummary(item as unknown as Record<string, unknown>));
}
```
Type of `response.items` is ProjectSummary[]; `get` returns. Good.
`query: params` where params type maybe object with undefined. RequestOptions query accepts `Record<string,string|number|boolean|undefined|null>`. The object `params` is `{status?: string;keyword?: string}` assignable? Optional properties with undefined. Yes.
`getProject`:
```
export async function getProject(id: string | number): Promise<ProjectDetail> {
  const row = await get<ProjectDetail>(`/projects/${encodeURIComponent(String(id))}`);
  return normalizeProjectDetail(row as unknown as Record<string, unknown>);
}
```
No issue.

Potential issue: `description` type string but `toText` could return ''. Good.

Now ProjectListView.vue.

Let's include style careful.
```
<style scoped>
.project-list { display:flex; flex-direction:column; gap: var(--space-4);}
.project-list-head { display:flex; align-items:flex-end; justify-content:space-between; gap:10px;}
.project-list-head h1 {font-size:20px;font-weight:600;}
.project-list-subtitle {margin-top:3px;font-size:11.5px;color:var(--muted);}
.project-list-filters {display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;}
.project-status-tabs {display:flex;flex-wrap:wrap;gap:6px;}
.project-status-tab { ... border:1px solid var(--border); background:var(--surface); color:var(--fg); border-radius:var(--radius-lg); padding:5px 10px; cursor:pointer; font-size:11.5px;}
.project-status-tab:hover {background:var(--surface-2);}
.project-status-tab.is-active {border-color:var(--accent); color:var(--accent);}
.project-keyword-input {width:260px;}
.project-table { width:100%;}
.project-code {font-family: var(--font-mono); font-size:10px; color:var(--muted);}
.project-name-link { color: var(--accent); text-decoration:none; font-weight:500;}
.project-name-link:hover {text-decoration:underline;}
.project-status {display:inline-flex;align-items:center;gap:5px;}
.project-status-dot {...}
...
.project-list :deep(.el-table th.el-table__cell) {background: var(--surface-2); color: var(--muted); font-size:10.5px;}
.project-list :deep(.el-table td.el-table__cell) {color: var(--fg);}
```
Could use `var(--text)`? Use `var(--fg)` known. Fine.

Need avoid hard-coded `#` or rgb colors. Use `transparent`. Fine.

No `scoped` complication with :deep.

Potential `Search` imported from icons. Use `import { Search } from '@element-plus/icons-vue';`.

Now ProjectDetailView.vue:
```
<template>
  <section class="project-detail">
    <header class="project-detail-head">
      <h1>项目详情</h1>
    </header>
    <el-empty description="建设中" />
  </section>
</template>
<style scoped>
.project-detail {display:flex;flex-direction:column;gap: var(--space-4);}
.project-detail-head h1 {font-size:20px;font-weight:600;}
</style>
```
No need script.

Now router/modules/rdw.ts full. Need insert after team-plan:
```
        {
          path: "/projects",
          name: "projects",
          component: () => import("@/views/projects/ProjectListView.vue"),
          meta: {
            title: "项目",
            roles: ["project.view"]
          }
        },
        {
          path: "/projects/:id",
          name: "project-detail",
          component: () => import("@/views/projects/ProjectDetailView.vue"),
          meta: {
            title: "项目详情",
            roles: ["project.view"],
            showLink: false
          }
        },
```
Place after team-plan and before tasks/new. This makes Work children contain details too.
Question: Should project-detail be in Work group? Yes per task. Fine.

Now rdw.spec full edits. Need ensure type imports unchanged. Let's produce.

Potential issue: In `leafRoutes`, routes under Work group include project-detail and visibleLeafRoutes excludes showLink false. Good.

Now ProjectListView.spec. Need write carefully.

Full spec:
```
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createMemoryHistory, createRouter } from 'vue-router';
import { createPinia, setActivePinia } from 'pinia';
import ElementPlus from 'element-plus';

vi.mock('../../api/projects', () => ({
  listProjects: vi.fn(),
  getProject: vi.fn(),
}));

import ProjectListView from './ProjectListView.vue';
import { listProjects, type ProjectSummary } from '../../api/projects';
import { useSessionStore } from '../../stores/session';

const mockedListProjects = vi.mocked(listProjects);

const PROJECTS: ProjectSummary[] = [
...
];
const ACTIVE_ONLY: ProjectSummary[] = [...];
function mountView(permissions: string[]) { ...}
beforeEach...
describe('project list view', () => {
...
});
```
Need routes in mock; can import ProjectListView before? We import after vi.mock. Then inside mountView:
```
const router = createRouter({
  history: createMemoryHistory(),
  routes: [
    { path: '/', component: { template: '<div />' } },
    { path: '/projects', component: ProjectListView },
    { path: '/projects/:id', component: { template: '<div />' } },
  ],
});
return mount(ProjectListView, { global: { plugins: [pinia, ElementPlus, router] } });
```
Wait adding `router` plugin and `router` variable. `router` instances need be installed but not needed ready. `router-link` might warn if router not ready? Not in tests maybe. Could call `router.push('/projects')` and `await router.isReady()` in mountView making mount async? Then tests need await mountView. Simpler use same `router` top-level created once. But pinia set per mount. One router enough. It may maintain current route from previous click? row click not tested. Not issue. But route definitions include ProjectListView itself; importing ProjectListView and then using at module scope before mock? The import is before router? We'll create a single router after import. No need.
Better:
```
const router = createRouter({
 history: createMemoryHistory(),
 routes: [
  { path:'/', component:{ template:'<div/>'}},
  { path:'/projects', component: ProjectListView },
  { path:'/projects/:id', component:{ template:'<div/>'}},
 ],
});
```
Then mountView uses router. But multiple mounts share router; no route changes except maybe `router-link` no navigation. Fine.
Can create router inside mount, however component and route component same import may cause recursion? `routes` includes ProjectListView but mount directly also ProjectListView; not used in router-view, so no recursion. Good.
Then `global: { plugins: [pinia, ElementPlus, router] }`.
Need maybe `await router.push('/projects')` before mount? not necessary.

But `mount(ProjectListView, ...)` with `router` plugin. Fine.

Test 3:
```
mockedListProjects.mockReset();
mockedListProjects
  .mockRejectedValueOnce(new Error('boom'))
  .mockResolvedValueOnce(PROJECTS);
const wrapper = mountView(['project.view']);
await flushPromises();
expect(wrapper.find('.el-result').exists()).toBe(true);
expect(wrapper.text()).toContain('加载失败');
const retryButton = wrapper.get('.el-result button');
await retryButton.trigger('click');
await flushPromises();
expect(mockedListProjects).toHaveBeenCalledTimes(2);
expect(wrapper.findAll('.el-table__row')).toHaveLength(2);
```
Potential issue: When `mockReset` then `mockRejectedValueOnce`, second call: if there are only one `Once`, after it rejects, the default mock implementation is absent (since reset). The second call returns undefined, not PROJECTS, unless we add `.mockResolvedValueOnce(PROJECTS)`. We do add both one-time. Good.
But `mockRejectedValueOnce` returns mock function, `mockResolvedValueOnce` chain. Good.
`toHaveBeenCalledTimes(2)` initial + retry. good.

Test 4:
```
mockedListProjects.mockResolvedValue([]);
const wrapper = mountView(['project.view']);
await flushPromises();
expect(wrapper.find('.el-empty').exists()).toBe(true);
expect(wrapper.text()).toContain('暂无项目');
```
But if `listProjects` default from previous test? We set in beforeEach `mockReset` and default? Let's define beforeEach:
```
beforeEach(() => {
  vi.clearAllMocks();
  mockedListProjects.mockReset();
});
```
Then each test set implementation. Better to avoid leakage. In test 1, set mockResolvedValue(PROJECTS). Test 2 set mockResolvedValue(PROJECTS). Test 3 custom. Test4 mockResolvedValue([]). Test5 ACTIVE_ONLY. Test6 PROJECTS. Test7 PROJECTS. That's fine.
Thus no default in beforeEach. But if some test forgets? none. `mockReset` plus `vi.clearAllMocks` maybe redundant. Use `mockedListProjects.mockReset();`. `vi.clearAllMocks()` clears calls too. Do both maybe.

Test 7:
```
mockedListProjects.mockResolvedValue(PROJECTS);
const wrapper = mountView(['project.view']);
await flushPromises();
const input = wrapper.get('input[data-testid="project-keyword-input"]');
await input.setValue('研发');
await input.trigger('keyup.enter');
await flushPromises();
expect(mockedListProjects).toHaveBeenCalledWith({ keyword: '研发' });
```
Potential `setValue` on input triggers input event and updates v-model. Good.

Test 1 "rows length 2": In Element Plus table, if data has 2 rows, `.el-table__row` exactly 2. Good.

One subtlety: `el-table` with `@row-click` may wrap row in `<tbody>` but selector `.el-table__row` works. Fine.

Need maybe test `ProjectListView` calls `listProjects` on mount with `{ keyword: undefined }`. In test 7 `toHaveBeenCalledWith({ keyword: '研发' })` also initial call with `{keyword: undefined}`, so okay.

Now could build failure in ProjectListView.vue because imported `ProjectStatus` in type only but used in template? In `<script setup>`, type used in type annotations. fine.

Potential issue: `activeStatus` ref type `'' | ProjectStatus`; when v-model? no.

Potential issue: `Search` imported and used in template as `:prefix-icon="Search"`, fine.

Potential issue: no `ElMessage` imports.

Potential issue: styles use `:deep(.el-table th.el-table__cell)` and `th` maybe plain. Fine.

Now ensure no unexpected file names. We output exactly 6 files.

Let's consider if `apps/web/src/router/modules/rdw.ts` adding detail under Work group violates `rdw.spec` "菜单项不比旧 menu.ts 多" because visible leaf length becomes 19? We update to 19. Work visible children length changed. Fine.
But "每个页面的 meta.roles 与旧 permission 一致" test iterates all leaf routes with names and compares roles. It now includes `projects`, `project-detail`; we add map. Good.
Does it also include `project-detail` in `leafRoutes` and name string; yes.
`详情页和新建页 showLink 为 false` now expects project-detail showLink false. We add. Good.

What about "菜单分组与旧 menu.ts 一致": `groupNodes = children.filter(item => Array.isArray(item.children))`; root children includes Work group. Work children now includes project-detail showLink false; visibleChildren filters child.meta.showLink !== false, so only project visible. Good.

Now final JSON status "DONE". Concerns? Might mention task says no new button. But "写明 concerns" for conflicts: we intentionally do not render 新建项目 per spec. Also maybe we wrote normalized API using casts. But not necessary? In concerns maybe "本任务未渲染新建项目按钮，规格明确不在本任务内。" and "listProjects 内部为满足 DoD 调用签名与归一化存在一次 unknown->Record 类型断言。" Good.

Need ensure output format: first JSON fenced block. Then each file with exact path. Don't include lock file.

Let's craft JSON:
```json
{"status":"DONE","files":[...],"needs":[],"concerns":["本任务按规格未渲染新建项目按钮，后续任务实现弹窗后再加。","api/projects.ts 中为同时满足 DoD 的 get<ProjectSummary[]> 调用形态与运行时 snake_case 数值归一化，使用了一次 item as unknown as Record<string, unknown> 的窄化断言。","按要求在「工作」分组内新增 project-detail，虽 showLink=false 不显示在菜单中。"],"self_review":"..."}
```
Need not too verbose but okay.

Now let's ensure no accidental hidden? We'll output.

Double-check API file import paths: `import { get } from './client';` no getProject export conflicts. fine.

Potential issue: `get` generic returns `Promise<T>`; `response.items` if backend returns `items` missing? no. `normalizeProjectSummary(item as unknown as Record<string, unknown>)` okay.

Potential issue: `ProjectDetail` extends `ProjectSummary`, but `paused_at` and `created_at`, members. Good.

Potential issue: `show_points` not in 4.1 but in 3.19 and 4.2. We included.

Potential issue: `ProjectMember` type name members not summarized. We export.

Potential issue: `toBoolean(value)` with `Boolean(undefined)` false. Good.

Potential issue: `asProjectStatus` includes `.includes(status)` on array of strings. `status` string. Good.
Potential lint issue: `['active', ...].includes(status)` may infer `string[]` and `status` string; fine.
Potential lint issue: `asMemberRole` return type references `ProjectMember['member_role']`; okay.

Now maybe `description` normalizing `toText` could produce String(Symbol) etc but backend string. fine.

Now ProjectListView.vue script:
```
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { Search } from '@element-plus/icons-vue';
import { ApiError } from '../../api/client';
import { listProjects, type ProjectStatus, type ProjectSummary } from '../../api/projects';
```
Need `ProjectStatus` used. Good.

State:
```
type StatusFilter = '' | ProjectStatus;
const labelForStatus: Record<ProjectStatus, string> = {...}
const statusTabs = computed(() => {
 const tabs: Array<{value: StatusFilter; label:string}> = ...
 return tabs.map(tab => ({
   ...tab,
   count: tab.value === '' ? allProjects.value.length : allProjects.value.filter(project => project.status === tab.value).length,
 }));
});
```
Potential TypeScript on `.filter(project => project.status === tab.value)` where tab.value narrowed? In callback, `tab.value` is StatusFilter. In conditional branch `tab.value === ''` false, but TypeScript may not narrow inside map callback due to closure? It might: `tab.value` is `StatusFilter`; after ternary `tab.value === '' ? ... : allProjects.value.filter(project => project.status === tab.value)`. In the else branch TS may not narrow `tab.value` to ProjectStatus because `tab` not const within callback? `tabs.map(tab =>` param is const-like? It is a variable but TypeScript can narrow in callback? likely yes, but not guaranteed with closures? Actually it's a local const and condition. TypeScript narrows `tab.value` in the same scope; inside arrow callback, it retains? narrowing may be invalidated because callback executes later? TypeScript may still know `tab.value` is not '' in false branch? Hmm, because `tab.value` is property of object, not a `const` value, it might not narrow inside callback: `tab.value === '' ? ... : allProjects.value.filter(project => project.status === tab.value)` — TypeScript can narrow tab.value in that expression branch? It often does, but inside callback, narrowing of property might not survive function boundary. To avoid error, compute:
```
function countFor(value: StatusFilter): number {
  if (value === '') return allProjects.value.length;
  return allProjects.value.filter(project => project.status === value).length;
}
...
count: countFor(tab.value)
```
This is simpler and type-safe. Use.

```
function countFor(value: StatusFilter): number {
 if (value === '') return allProjects.value.length;
 return allProjects.value.filter((project) => project.status === value).length;
}
```

`filteredProjects`:
```
const filteredProjects = computed(() => {
  if (activeStatus.value === '') return allProjects.value;
  return allProjects.value.filter(project => project.status === activeStatus.value);
});
```
Here `activeStatus.value` narrowed? Inside filter callback, similar issue. Better:
```
const filteredProjects = computed(() => {
  const status = activeStatus.value;
  if (status === '') return allProjects.value;
  return allProjects.value.filter((project) => project.status === status);
});
```
But still inside callback, `status` is constant narrowed to ProjectStatus; TypeScript can capture. Better. Use local.

`statusLabel` function:
```
const STATUS_LABELS: Record<ProjectStatus, string> = {...};
function statusLabel(status: ProjectStatus): string { return STATUS_LABELS[status] ?? status; }
```
Good.
`priorityTagType` returns:
```
function priorityTagType(priority: string): 'danger' | 'warning' | 'primary' | 'info' {
  if (priority === 'P0') return 'danger';
...
}
```

`handleRowClick(row: ProjectSummary): void { void router.push(`/projects/${row.id}`); }`
`messageOf`:
```
function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载失败，请稍后重试';
}
```
`load`:
```
async function load(): Promise<void> {
 const sequence = ++loadSequence;
 loading.value=true;
 error.value='';
 try {
  const keywordValue = keyword.value.trim();
  const rows = await listProjects({ keyword: keywordValue || undefined });
  if(sequence !== loadSequence) return;
  allProjects.value = rows;
 } catch(cause) { if(sequence!==loadSequence) return; error.value=messageOf(cause);}
 finally { if(sequence===loadSequence) loading.value=false;}
}
```
`handleKeywordSearch` `void load()`.
`onMounted(load)`.

Could we pass status? No.

Now, `keywordValue || undefined` if input "0"? string "0" is truthy, good. whitespace trimmed.

Now template `v-else-if="allProjects.length === 0"` then `<el-empty>`. Then `<template v-else>`. Good.

Potential issue `el-table` row click may fail due to `router-link` event bubbling. Not tested.

Now ProjectListView.spec path import useSessionStore: `../../stores/session`. But `useSessionStore` is a named export. Yes.

Potential issue: `useSessionStore()` requires pinia active; setActivePinia. good.
`store.$patch({ roles: [], permissions });` roles empty maybe RoleCode[] but okay. Type of permissions string[].
Maybe pass roles type to satisfy? `store.$patch({ roles: [], permissions })` should be fine because empty array assignable. No any.

Now test `ProjectSummary[]` import from mocked module. Since the mock factory only has listProjects and getProject, but the actual module type exports are not present at runtime? Type import erased, no issue. But importing `ProjectSummary` from mocked module as type okay.

Potential issue: `import { listProjects, type ProjectSummary } from '../../api/projects';` after `vi.mock`; Vitest transforms. Good.

Now let's write files.

Before final, think about build vue-tsc: `ProjectListView.vue` uses `tab.value` in template; need define `statusTabs` in script; okay. `allProjects` referenced in template.

Potential issue: `@keyup.enter` on `el-input` might be type event; no issue.
Potential issue: `@clear` event exists.

Now ProjectDetailView template uses `el-empty` globally. Good.

Now router spec modifications. Need full file.

Let's produce.

Need ensure final output has no markdown headings except JSON and FILE blocks. We can output.

</details>

```json
{"status":"DONE","files":["apps/web/src/api/projects.ts","apps/web/src/views/projects/ProjectListView.vue","apps/web/src/views/projects/ProjectListView.spec.ts","apps/web/src/views/projects/ProjectDetailView.vue","apps/web/src/router/modules/rdw.ts","apps/web/src/router/modules/rdw.spec.ts"],"needs":[],"concerns":["按规格本任务不渲染「新建项目」按钮，留待后续弹窗任务。","api/projects.ts 为同时满足 DoD 中 get<ProjectSummary[]> 调用形态与后端 snake_case 数值归一化，使用了 item as unknown as Record<string, unknown> 进行运行时窄化。","按任务要求将 /projects/:id 放在「工作」分组 children 内，且 showLink=false，不显示在菜单。"],"self_review":"已按规格完成前端项目列表页、最小详情占位页、API 客户端与路由改动；rdw.spec 仅同步新增路由相关断言与 18→19；ProjectListView.spec 覆盖规格第 7 节 7 个用例；未修改禁止范围文件；未使用 any/@ts-ignore/v-html；HTTP 仅经 client.get；页面颜色使用 CSS 变量。"}
```
<<<FILE path="apps/web/src/api/projects.ts">>>
```ts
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
    normalizeProjectSummary(item as unknown as Record<string, unknown>),
  );
}

export async function getProject(id: string | number): Promise<ProjectDetail> {
  const row = await get<ProjectDetail>(
    `/projects/${encodeURIComponent(String(id))}`,
  );
  return normalizeProjectDetail(row as unknown as Record<string, unknown>);
}
```
<<<END>>>
<<<FILE path="apps/web/src/views/projects/ProjectListView.vue">>>
```vue
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { Search } from '@element-plus/icons-vue';
import { ApiError } from '../../api/client';
import {
  listProjects,
  type ProjectStatus,
  type ProjectSummary,
} from '../../api/projects';

type StatusFilter = '' | ProjectStatus;

const router = useRouter();
const projects = ref<ProjectSummary[]>([]);
const loading = ref(true);
const error = ref('');
const activeStatus = ref<StatusFilter>('');
const keyword = ref('');
let loadSequence = 0;

const STATUS_LABELS: Record<ProjectStatus, string> = {
  active: '进行中',
  paused: '已暂停',
  completed: '已完成',
  cancelled: '已取消',
};

const statusTabs = computed(() => {
  const tabs: Array<{ value: StatusFilter; label: string }> = [
    { value: '', label: '全部' },
    { value: 'active', label: '进行中' },
    { value: 'paused', label: '已暂停' },
    { value: 'completed', label: '已完成' },
    { value: 'cancelled', label: '已取消' },
  ];
  return tabs.map((tab) => ({
    ...tab,
    count: countFor(tab.value),
  }));
});

const filteredProjects = computed(() => {
  const status = activeStatus.value;
  if (status === '') return projects.value;
  return projects.value.filter((project) => project.status === status);
});

function countFor(value: StatusFilter): number {
  if (value === '') return projects.value.length;
  return projects.value.filter((project) => project.status === value).length;
}

function statusLabel(status: ProjectStatus): string {
  return STATUS_LABELS[status] ?? status;
}

function priorityTagType(
  priority: string,
): 'danger' | 'warning' | 'primary' | 'info' {
  if (priority === 'P0') return 'danger';
  if (priority === 'P1') return 'warning';
  if (priority === 'P2') return 'primary';
  return 'info';
}

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载失败，请稍后重试';
}

async function load(): Promise<void> {
  const sequence = ++loadSequence;
  loading.value = true;
  error.value = '';
  try {
    const keywordValue = keyword.value.trim();
    const rows = await listProjects({
      keyword: keywordValue || undefined,
    });
    if (sequence !== loadSequence) return;

    projects.value = rows;
  } catch (cause) {
    if (sequence !== loadSequence) return;
    error.value = messageOf(cause);
  } finally {
    if (sequence === loadSequence) {
      loading.value = false;
    }
  }
}

function handleKeywordSearch(): void {
  void load();
}

function handleRowClick(row: ProjectSummary): void {
  void router.push(`/projects/${row.id}`);
}

onMounted(load);
</script>

<template>
  <section class="project-list">
    <header class="project-list-head">
      <div>
        <h1>项目</h1>
        <p class="project-list-subtitle">
          项目只做协作与进度汇总，不做个人排名
        </p>
      </div>
    </header>

    <el-skeleton v-if="loading" :rows="6" animated />

    <el-result
      v-else-if="error"
      icon="error"
      title="加载失败"
      :sub-title="error"
    >
      <template #extra>
        <el-button type="primary" @click="load">重试</el-button>
      </template>
    </el-result>

    <el-empty v-else-if="projects.length === 0" description="暂无项目" />

    <template v-else>
      <div class="project-list-filters">
        <div class="project-status-tabs" aria-label="项目状态筛选">
          <button
            v-for="tab in statusTabs"
            :key="tab.value || 'all'"
            type="button"
            class="project-status-tab"
            :class="{ 'is-active': activeStatus === tab.value }"
            :data-testid="`status-tab-${tab.value || 'all'}`"
            @click="activeStatus = tab.value"
          >
            {{ tab.label }}（{{ tab.count }}）
          </button>
        </div>

        <el-input
          v-model="keyword"
          class="project-keyword-input"
          placeholder="搜索项目名称或编号"
          clearable
          :prefix-icon="Search"
          data-testid="project-keyword-input"
          @keyup.enter="handleKeywordSearch"
          @clear="handleKeywordSearch"
        />
      </div>

      <el-empty
        v-if="filteredProjects.length === 0"
        description="没有符合条件的项目"
      />

      <el-table
        v-else
        :data="filteredProjects"
        class="project-table"
        data-testid="project-table"
        @row-click="handleRowClick"
      >
        <el-table-column label="编号" width="110">
          <template #default="{ row }">
            <span class="project-code">{{ row.code }}</span>
          </template>
        </el-table-column>
        <el-table-column label="名称" min-width="180">
          <template #default="{ row }">
            <router-link
              :to="`/projects/${row.id}`"
              class="project-name-link"
              data-testid="project-name-link"
            >
              {{ row.name }}
            </router-link>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <span class="project-status">
              <span
                class="project-status-dot"
                :data-status="row.status"
                aria-hidden="true"
              ></span>
              {{ statusLabel(row.status) }}
            </span>
          </template>
        </el-table-column>
        <el-table-column label="PM" width="90">
          <template #default="{ row }">{{ row.pm_name }}</template>
        </el-table-column>
        <el-table-column label="成员数" width="80" align="right">
          <template #default="{ row }">{{ row.member_count }}</template>
        </el-table-column>
        <el-table-column label="任务" width="90" align="right">
          <template #default="{ row }">
            {{ row.task_accepted }}/{{ row.task_total }}
          </template>
        </el-table-column>
        <el-table-column label="进度" width="160">
          <template #default="{ row }">
            <el-progress
              :percentage="row.progress"
              :stroke-width="6"
              :show-text="true"
            />
          </template>
        </el-table-column>
        <el-table-column label="周期" width="200">
          <template #default="{ row }">
            <span v-if="row.plan_start && row.plan_end">
              {{ row.plan_start }} ~ {{ row.plan_end }}
            </span>
            <span v-else>—</span>
          </template>
        </el-table-column>
        <el-table-column label="难度" width="70" align="center">
          <template #default="{ row }">{{ row.difficulty }}</template>
        </el-table-column>
        <el-table-column label="优先级" width="80" align="center">
          <template #default="{ row }">
            <el-tag
              size="small"
              effect="plain"
              :type="priorityTagType(row.priority)"
            >
              {{ row.priority }}
            </el-tag>
          </template>
        </el-table-column>
      </el-table>
    </template>
  </section>
</template>

<style scoped>
.project-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.project-list-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px;
}

.project-list-head h1 {
  font-size: 20px;
  font-weight: 600;
  color: var(--fg);
}

.project-list-subtitle {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--muted);
}

.project-list-filters {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.project-status-tabs {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}

.project-status-tab {
  padding: 5px 10px;
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  background: var(--surface);
  color: var(--fg);
  font-size: 11.5px;
  line-height: 1.4;
  cursor: pointer;
  transition:
    border-color 0.2s ease,
    background-color 0.2s ease,
    color 0.2s ease;
}

.project-status-tab:hover {
  background: var(--surface-2);
}

.project-status-tab.is-active {
  border-color: var(--accent);
  color: var(--accent);
}

.project-keyword-input {
  width: 260px;
}

.project-table {
  width: 100%;
}

.project-code {
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--muted);
}

.project-name-link {
  color: var(--accent);
  font-weight: 500;
  text-decoration: none;
}

.project-name-link:hover {
  text-decoration: underline;
}

.project-status {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.project-status-dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  border: 1.5px solid var(--muted);
  border-radius: 50%;
  background: transparent;
  vertical-align: middle;
}

.project-status-dot[data-status='active'] {
  border-color: var(--state-success);
  background: var(--state-success);
}

.project-status-dot[data-status='paused'] {
  border-color: var(--state-warn);
  background: var(--state-warn);
}

.project-status-dot[data-status='completed'] {
  border-color: var(--accent);
  background: var(--accent);
}

.project-status-dot[data-status='cancelled'] {
  border-color: var(--state-danger);
  background: var(--state-danger);
}

.project-list :deep(.el-table th.el-table__cell) {
  background: var(--surface-2);
  color: var(--muted);
  font-size: 10.5px;
}

.project-list :deep(.el-table td.el-table__cell) {
  color: var(--fg);
}
</style>
```
<<<END>>>
<<<FILE path="apps/web/src/views/projects/ProjectListView.spec.ts">>>
```ts
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createMemoryHistory, createRouter } from 'vue-router';
import { createPinia, setActivePinia } from 'pinia';
import ElementPlus from 'element-plus';

vi.mock('../../api/projects', () => ({
  listProjects: vi.fn(),
  getProject: vi.fn(),
}));

import ProjectListView from './ProjectListView.vue';
import {
  listProjects,
  type ProjectSummary,
} from '../../api/projects';
import { useSessionStore } from '../../stores/session';

const mockedListProjects = vi.mocked(listProjects);

const PROJECTS: ProjectSummary[] = [
  {
    id: 1,
    code: 'PRJ-001',
    name: '研发工作台',
    description: '',
    difficulty: 'M',
    priority: 'P2',
    status: 'active',
    pm_id: 10,
    pm_name: '张三',
    member_count: 5,
    task_total: 10,
    task_accepted: 3,
    progress: 83,
    plan_start: '2025-01-01',
    plan_end: '2025-03-31',
    can_manage: true,
    show_points: true,
  },
  {
    id: 2,
    code: 'PRJ-002',
    name: '网关项目',
    description: '',
    difficulty: 'L',
    priority: 'P1',
    status: 'paused',
    pm_id: 11,
    pm_name: '李四',
    member_count: 3,
    task_total: 5,
    task_accepted: 1,
    progress: 40,
    plan_start: '2025-02-01',
    plan_end: null,
    can_manage: false,
    show_points: false,
  },
];

const ACTIVE_ONLY: ProjectSummary[] = [
  {
    id: 1,
    code: 'PRJ-001',
    name: '研发工作台',
    description: '',
    difficulty: 'M',
    priority: 'P2',
    status: 'active',
    pm_id: 10,
    pm_name: '张三',
    member_count: 5,
    task_total: 10,
    task_accepted: 3,
    progress: 83,
    plan_start: '2025-01-01',
    plan_end: '2025-03-31',
    can_manage: true,
    show_points: true,
  },
];

function mountView(permissions: string[]) {
  const pinia = createPinia();
  setActivePinia(pinia);
  const store = useSessionStore();
  store.$patch({ roles: [], permissions });

  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: { template: '<div />' } },
      { path: '/projects', component: ProjectListView },
      { path: '/projects/:id', component: { template: '<div />' } },
    ],
  });

  return mount(ProjectListView, {
    global: { plugins: [pinia, ElementPlus, router] },
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedListProjects.mockReset();
});

describe('project list view', () => {
  it('加载后渲染 2 行，显示名称、编号、进度文本', async () => {
    mockedListProjects.mockResolvedValue(PROJECTS);

    const wrapper = mountView(['project.view']);
    await flushPromises();

    expect(wrapper.findAll('.el-table__row')).toHaveLength(2);
    expect(wrapper.text()).toContain('研发工作台');
    expect(wrapper.text()).toContain('PRJ-001');
    expect(wrapper.text()).toContain('83%');
  });

  it('点「已暂停」标签只剩 paused 项目', async () => {
    mockedListProjects.mockResolvedValue(PROJECTS);

    const wrapper = mountView(['project.view']);
    await flushPromises();

    await wrapper.get('[data-testid="status-tab-paused"]').trigger('click');
    await flushPromises();

    expect(wrapper.findAll('.el-table__row')).toHaveLength(1);
    expect(wrapper.text()).toContain('网关项目');
    expect(wrapper.text()).not.toContain('研发工作台');
  });

  it('接口 reject 时显示错误与重试按钮，点重试再次调用 listProjects', async () => {
    mockedListProjects
      .mockRejectedValueOnce(new Error('boom'))
      .mockResolvedValueOnce(PROJECTS);

    const wrapper = mountView(['project.view']);
    await flushPromises();

    expect(wrapper.find('.el-result').exists()).toBe(true);
    expect(wrapper.text()).toContain('加载失败');

    await wrapper.get('.el-result button').trigger('click');
    await flushPromises();

    expect(mockedListProjects).toHaveBeenCalledTimes(2);
    expect(wrapper.findAll('.el-table__row')).toHaveLength(2);
  });

  it('空数组显示「暂无项目」', async () => {
    mockedListProjects.mockResolvedValue([]);

    const wrapper = mountView(['project.view']);
    await flushPromises();

    expect(wrapper.find('.el-empty').exists()).toBe(true);
    expect(wrapper.text()).toContain('暂无项目');
  });

  it('筛选后空显示「没有符合条件的项目」', async () => {
    mockedListProjects.mockResolvedValue(ACTIVE_ONLY);

    const wrapper = mountView(['project.view']);
    await flushPromises();

    await wrapper.get('[data-testid="status-tab-cancelled"]').trigger('click');
    await flushPromises();

    expect(wrapper.find('.el-empty').exists()).toBe(true);
    expect(wrapper.text()).toContain('没有符合条件的项目');
  });

  it('无 project.create 权限不显示「新建项目」按钮', async () => {
    mockedListProjects.mockResolvedValue(PROJECTS);

    const wrapper = mountView(['project.view']);
    await flushPromises();

    expect(wrapper.text()).not.toContain('新建项目');
  });

  it('关键词回车后重新请求 listProjects', async () => {
    mockedListProjects.mockResolvedValue(PROJECTS);

    const wrapper = mountView(['project.view']);
    await flushPromises();

    const input = wrapper.get('input[data-testid="project-keyword-input"]');
    await input.setValue('研发');
    await input.trigger('keyup.enter');
    await flushPromises();

    expect(mockedListProjects).toHaveBeenCalledWith({ keyword: '研发' });
  });
});
```
<<<END>>>
<<<FILE path="apps/web/src/views/projects/ProjectDetailView.vue">>>
```vue
<template>
  <section class="project-detail">
    <header class="project-detail-head">
      <h1>项目详情</h1>
    </header>
    <el-empty description="建设中" />
  </section>
</template>

<style scoped>
.project-detail {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.project-detail-head h1 {
  font-size: 20px;
  font-weight: 600;
  color: var(--fg);
}
</style>
```
<<<END>>>
<<<FILE path="apps/web/src/router/modules/rdw.ts">>>
```ts
import type { RouteRecordRaw } from "vue-router";

const Layout = () => import("@/layout/index.vue");

const rdwRoutes: RouteRecordRaw = {
  path: "/",
  name: "Rdw",
  component: Layout,
  redirect: "/dashboard",
  meta: {
    icon: "ri/dashboard-line",
    title: "研发工作台",
    rank: 0
  },
  children: [
    {
      path: "/work",
      name: "Work",
      redirect: "/dashboard",
      meta: {
        icon: "ri/dashboard-line",
        title: "工作",
        rank: 1
      },
      children: [
        {
          path: "/dashboard",
          name: "dashboard",
          component: () => import("@/views/DashboardView.vue"),
          meta: {
            title: "工作台",
            roles: ["workbench.view"]
          }
        },
        {
          path: "/my-work",
          name: "my-work",
          component: () => import("@/views/MyWorkView.vue"),
          meta: {
            title: "我的计划与任务",
            roles: ["mywork.view"]
          }
        },
        {
          path: "/team-plan",
          name: "team-plan",
          component: () => import("@/views/TeamPlanView.vue"),
          meta: {
            title: "团队计划",
            roles: ["team_plan.view"]
          }
        },
        {
          path: "/projects",
          name: "projects",
          component: () => import("@/views/projects/ProjectListView.vue"),
          meta: {
            title: "项目",
            roles: ["project.view"]
          }
        },
        {
          path: "/projects/:id",
          name: "project-detail",
          component: () => import("@/views/projects/ProjectDetailView.vue"),
          meta: {
            title: "项目详情",
            roles: ["project.view"],
            showLink: false
          }
        },
        {
          path: "/tasks/new",
          name: "task-new",
          component: () => import("@/views/NewTaskView.vue"),
          meta: {
            title: "新建任务",
            roles: ["task.create"]
          }
        }
      ]
    },
    {
      path: "/approval",
      name: "Approval",
      redirect: "/acceptance",
      meta: {
        icon: "ri/check-double-line",
        title: "审批与结算",
        rank: 2
      },
      children: [
        {
          path: "/acceptance",
          name: "acceptance",
          component: () => import("@/views/AcceptanceView.vue"),
          meta: {
            title: "验收中心",
            roles: ["acceptance.review"]
          }
        },
        {
          path: "/settlement",
          name: "settlement",
          component: () => import("@/views/SettlementView.vue"),
          meta: {
            title: "结算中心",
            roles: ["settlement.view"]
          }
        },
        {
          path: "/my-points",
          name: "my-points",
          component: () => import("@/views/MyPointsView.vue"),
          meta: {
            title: "我的积分与结算",
            roles: ["points.view"]
          }
        }
      ]
    },
    {
      path: "/collaboration",
      name: "Collaboration",
      redirect: "/support",
      meta: {
        icon: "ri/team-line",
        title: "协作",
        rank: 3
      },
      children: [
        {
          path: "/support",
          name: "support",
          component: () => import("@/views/support/SupportListView.vue"),
          meta: {
            title: "支持中心",
            roles: ["support.view"]
          }
        },
        {
          path: "/content-demand",
          name: "content-demand",
          component: () => import("@/views/ContentDemandView.vue"),
          meta: {
            title: "内容需求",
            roles: ["content.request.view"]
          }
        },
        {
          path: "/suggestions",
          name: "suggestions",
          component: () => import("@/views/SuggestionsView.vue"),
          meta: {
            title: "工作建议",
            roles: ["suggestions.view"]
          }
        },
        {
          path: "/notifications",
          name: "notifications",
          component: () => import("@/views/NotificationsView.vue"),
          meta: {
            title: "消息中心",
            roles: ["notification.view"]
          }
        }
      ]
    },
    {
      path: "/settings",
      name: "Settings",
      redirect: "/settings/users",
      meta: {
        icon: "ri/settings-3-line",
        title: "设置",
        rank: 4
      },
      children: [
        {
          path: "/settings/users",
          name: "settings-users",
          component: () => import("@/views/settings/UsersView.vue"),
          meta: {
            title: "用户管理",
            roles: ["user.manage"]
          }
        },
        {
          path: "/settings/roles",
          name: "settings-roles",
          component: () => import("@/views/settings/RolesView.vue"),
          meta: {
            title: "角色与权限",
            roles: ["role.manage"]
          }
        },
        {
          path: "/settings/org-units",
          name: "settings-org-units",
          component: () => import("@/views/settings/OrgUnitsView.vue"),
          meta: {
            title: "组织管理",
            roles: ["user.manage"],
            showLink: false
          }
        },
        {
          path: "/settings/work-types",
          name: "settings-work-types",
          component: () => import("@/views/settings/WorkTypesView.vue"),
          meta: {
            title: "工作类型",
            roles: ["config.admin"]
          }
        },
        {
          path: "/settings/params",
          name: "settings-params",
          component: () => import("@/views/settings/ParamsView.vue"),
          meta: {
            title: "规则参数",
            roles: ["config.admin"]
          }
        },
        {
          path: "/settings/calendar",
          name: "settings-calendar",
          component: () => import("@/views/settings/CalendarView.vue"),
          meta: {
            title: "工作日历",
            roles: ["config.admin"]
          }
        },
        {
          path: "/settings/init",
          name: "settings-init",
          component: () => import("@/views/settings/InitView.vue"),
          meta: {
            title: "初始化",
            roles: ["config.admin"]
          }
        },
        {
          path: "/settings/ai",
          name: "settings-ai",
          component: () => import("@/views/settings/AiSettingsView.vue"),
          meta: {
            title: "AI 设置",
            roles: ["settings.ai"]
          }
        }
      ]
    },
    {
      path: "/tasks/:id",
      name: "task-detail",
      component: () => import("@/views/TaskDetailView.vue"),
      meta: {
        title: "任务详情",
        roles: ["mywork.view"],
        showLink: false
      }
    },
    {
      path: "/support/new",
      name: "support-new",
      component: () => import("@/views/support/SupportNewView.vue"),
      meta: {
        title: "新建支持单",
        roles: ["support.create"],
        showLink: false
      }
    },
    {
      path: "/support/:id",
      name: "support-detail",
      component: () => import("@/views/support/SupportDetailView.vue"),
      meta: {
        title: "支持单详情",
        roles: ["support.view"],
        showLink: false
      }
    },
    {
      path: "/profile",
      name: "profile",
      component: () => import("@/views/ProfileView.vue"),
      meta: {
        title: "个人中心",
        showLink: false
      }
    }
  ]
};

export default rdwRoutes;
```
<<<END>>>
<<<FILE path="apps/web/src/router/modules/rdw.spec.ts">>>
```ts
import { describe, expect, it } from "vitest";
import rdw from "./rdw";

type RouteMetaLike = {
  title?: unknown;
  roles?: unknown;
  showLink?: unknown;
};

type RouteNode = {
  path: string;
  name?: string;
  meta?: RouteMetaLike;
  children?: RouteNode[];
};

const root = rdw as unknown as RouteNode;

function flatten(nodes: RouteNode[]): RouteNode[] {
  return nodes.flatMap(node => [
    node,
    ...(node.children ? flatten(node.children) : [])
  ]);
}

function leafRoutes(node: RouteNode): RouteNode[] {
  const nodes = flatten(node.children ?? []);
  return nodes.filter(item => !item.children || item.children.length === 0);
}

function visibleLeafRoutes(node: RouteNode): RouteNode[] {
  return leafRoutes(node).filter(item => item.meta?.showLink !== false);
}

describe("rdw 路由模块", () => {
  it("包含旧路由表中 AppShell 之下的全部页面", () => {
    const actual = leafRoutes(root)
      .filter(item => typeof item.name === "string")
      .map(item => ({ path: item.path, name: item.name as string }));

    const expected = [
      { path: "/dashboard", name: "dashboard" },
      { path: "/my-work", name: "my-work" },
      { path: "/team-plan", name: "team-plan" },
      { path: "/projects", name: "projects" },
      { path: "/projects/:id", name: "project-detail" },
      { path: "/tasks/new", name: "task-new" },
      { path: "/tasks/:id", name: "task-detail" },
      { path: "/acceptance", name: "acceptance" },
      { path: "/settlement", name: "settlement" },
      { path: "/my-points", name: "my-points" },
      { path: "/notifications", name: "notifications" },
      { path: "/suggestions", name: "suggestions" },
      { path: "/support", name: "support" },
      { path: "/support/new", name: "support-new" },
      { path: "/support/:id", name: "support-detail" },
      { path: "/content-demand", name: "content-demand" },
      { path: "/profile", name: "profile" },
      { path: "/settings/users", name: "settings-users" },
      { path: "/settings/org-units", name: "settings-org-units" },
      { path: "/settings/roles", name: "settings-roles" },
      { path: "/settings/work-types", name: "settings-work-types" },
      { path: "/settings/params", name: "settings-params" },
      { path: "/settings/calendar", name: "settings-calendar" },
      { path: "/settings/init", name: "settings-init" },
      { path: "/settings/ai", name: "settings-ai" }
    ];

    for (const item of expected) {
      expect(actual).toContainEqual(item);
    }
  });

  it("每个页面的 meta.roles 与旧 permission 一致", () => {
    const routes = leafRoutes(root);
    const rolesByName = new Map<string, string[]>([
      ["dashboard", ["workbench.view"]],
      ["my-work", ["mywork.view"]],
      ["team-plan", ["team_plan.view"]],
      ["projects", ["project.view"]],
      ["project-detail", ["project.view"]],
      ["task-new", ["task.create"]],
      ["task-detail", ["mywork.view"]],
      ["acceptance", ["acceptance.review"]],
      ["settlement", ["settlement.view"]],
      ["my-points", ["points.view"]],
      ["notifications", ["notification.view"]],
      ["suggestions", ["suggestions.view"]],
      ["support", ["support.view"]],
      ["support-new", ["support.create"]],
      ["support-detail", ["support.view"]],
      ["content-demand", ["content.request.view"]],
      ["settings-users", ["user.manage"]],
      ["settings-org-units", ["user.manage"]],
      ["settings-roles", ["role.manage"]],
      ["settings-work-types", ["config.admin"]],
      ["settings-params", ["config.admin"]],
      ["settings-calendar", ["config.admin"]],
      ["settings-init", ["config.admin"]],
      ["settings-ai", ["settings.ai"]]
    ]);

    for (const route of routes) {
      if (!route.name) continue;

      if (route.name === "profile") {
        expect(route.meta?.roles).toBeUndefined();
        continue;
      }

      const roles = Array.isArray(route.meta?.roles)
        ? (route.meta.roles as string[])
        : [];
      expect(roles).toEqual(rolesByName.get(route.name));
    }
  });

  it("详情页和新建页 showLink 为 false", () => {
    const routes = leafRoutes(root);
    const byName = new Map(
      routes.filter(item => item.name).map(item => [item.name as string, item])
    );

    expect(byName.get("task-detail")?.meta?.showLink).toBe(false);
    expect(byName.get("support-new")?.meta?.showLink).toBe(false);
    expect(byName.get("support-detail")?.meta?.showLink).toBe(false);
    expect(byName.get("project-detail")?.meta?.showLink).toBe(false);
  });

  it("菜单分组与旧 menu.ts 一致", () => {
    const children = root.children ?? [];
    const groupNodes = children.filter(item => Array.isArray(item.children));

    expect(
      groupNodes.map(item => String(item.meta?.title ?? ""))
    ).toEqual(["工作", "审批与结算", "协作", "设置"]);

    const groups = groupNodes.map(item => ({
      title: String(item.meta?.title ?? ""),
      visibleChildren: (item.children ?? [])
        .filter(child => child.meta?.showLink !== false)
        .map(child => String(child.meta?.title ?? ""))
    }));

    expect(groups).toContainEqual({
      title: "工作",
      visibleChildren: [
        "工作台",
        "我的计划与任务",
        "团队计划",
        "项目",
        "新建任务"
      ]
    });
    expect(groups).toContainEqual({
      title: "审批与结算",
      visibleChildren: ["验收中心", "结算中心", "我的积分与结算"]
    });
    expect(groups).toContainEqual({
      title: "协作",
      visibleChildren: ["支持中心", "内容需求", "工作建议", "消息中心"]
    });
    expect(groups).toContainEqual({
      title: "设置",
      visibleChildren: [
        "用户管理",
        "角色与权限",
        "工作类型",
        "规则参数",
        "工作日历",
        "初始化",
        "AI 设置"
      ]
    });
  });

  it("菜单项不比旧 menu.ts 多", () => {
    expect(visibleLeafRoutes(root)).toHaveLength(19);
  });
});
```
<<<END>>>