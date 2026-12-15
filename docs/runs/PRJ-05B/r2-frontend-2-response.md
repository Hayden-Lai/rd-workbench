# PRJ-05B 第 2 轮 frontend 原始回复（2026-12-16 02:39:11 北京时间）

<details><summary>思考过程</summary>

We need respond with file blocks for the task. We have existing files in working tree from prior turn evidently. Need ensure they satisfy spec and previous review concerns. The task says "上一轮没有任何 <<<FILE>>> 块或格式错误（必须直接输出...）。元信息：{}" Hmm likely previous turn output missing blocks? We need provide all files in allowed range, full content. Need consider current files maybe mostly complete, but we should review/test mentally.

We need implement PRJ-05B. Existing files already implement list page, api, route, spec, detail placeholder, rdw spec updated length 19. Need ensure all DoD and tests pass. The spec says previous run had one test failure: selector. Existing spec uses `input[data-testid="project-keyword-input"]` and el-input with data-testid on component. Wait Element Plus el-input with data-testid attr likely inherited by root div or input? User says "el-input 会把 data-testid 透传到内部原生 input 上，所以选择器应直接写 wrapper.find('[data-testid="project-keyword-input"]')（它本身就是 input），或者 wrapper.find('input[data-testid="project-keyword-input"]')". Existing spec uses `input[data-testid=...]`. In Vue Test Utils `wrapper.get('input[data-testid="project-keyword-input"]')` should find input with that attr. Element Plus el-input may pass attrs to inner input, so likely okay. But previous issue said `.find('[data-testid="project-keyword-input"] input')` failed. We now use input[data-testid]. okay.

Need output all six allowed files, full content. But let's scrutinize all requirements and potential type/test issues.

Allowed write:
- apps/web/src/api/projects.ts
- apps/web/src/views/projects/ProjectListView.vue
- apps/web/src/views/projects/ProjectListView.spec.ts
- apps/web/src/views/projects/ProjectDetailView.vue
- apps/web/src/router/modules/rdw.ts
- apps/web/src/router/modules/rdw.spec.ts

Need ensure not modify others.

Let's parse spec/DoD.

API projects.ts:
- Export ProjectStatus, ProjectSummary, ProjectDetail, ProjectMember types and functions.
- listProjects calls get<{ items: ProjectSummary[] }>('/projects', { query: params }), returns response.items.
- getProject calls get<ProjectDetail>(`/projects/${encodeURIComponent(String(id))}`).
- Numeric fields normalized Number.
- boolean normalized Boolean.
- Function signatures as specified. We have normalizeProjectSummary etc.

Current projects.ts:
```ts
import { get } from './client';
export type ProjectStatus...
...
export async function listProjects(params?: { status?: string; keyword?: string; }): Promise<ProjectSummary[]> {
  const response = await get<{ items: ProjectSummary[] }>('/projects', { query: params });
  return response.items.map((item) => normalizeProjectSummary(item as unknown as Record<string, unknown>));
}
```
Potential TS: `query: params` type has optional properties, `params` is object|undefined. RequestOptions query type Record<string, string|number|boolean|undefined|null>. Fine.

`response.items` typed ProjectSummary[]; map item typed ProjectSummary. Cast to Record<string, unknown> okay. Could maybe `response` could undefined? No.

But spec says listProjects params maybe status/keyword. We pass `params` directly. If params undefined, get query undefined. okay.

Potential issue: if `response.items` missing/null? get typed but runtime might be null. Could guard. But not necessary? DoD says backend returns array. But boundary says non-array fields missing default. There is no explicit requirement for response.items missing. Could add guards, but let's not overcomplicate.

Maybe a concern: `normalizeProjectSummary` as non-export internal. It is not exported. Good.

But `toText` of null returns ''? Actually `if (value === null || value === undefined) return ''`. For status missing, asProjectStatus calls toText: null -> '', then not allowed -> active. That means missing status defaults active. okay.

`toBoolean` Boolean("false") returns true, but backend returns booleans. We don't need robust boolean parse. spec says Boolean.

Now ProjectListView:
- no permissions? When user without permission route guard handles 403, component not render. But we don't implement in component. Fine.
- Five states: loading skeleton; error result; empty; filtered empty; data table.
- Header title/subtitle.
- No new project button.
- status tabs count.
- keyword search.
- Table columns.
- Row click.
- CSS variables only; no hardcoded colors. We have `box-shadow`? none. Colors variables. `1px solid var(--border)`. okay.

Potential issue: In template, `<el-table-column label="状态" width="100">`. row typed any because template. TS not enforce. Fine.

Potential issue: `@row-click="handleRowClick"`; handleRowClick typed `ProjectSummary`. Vue event passes row, column, event. Extra args ignored okay TS? In template no type checking. Fine.

Potential issue: `el-progress :percentage="row.progress"` expects percentage 0-100 number. okay.

Potential issue: `@clear="handleKeywordSearch"` handler receives no arg? handleKeywordSearch signature no args, okay Vue can call with event but TS maybe not check template.

Potential issue: `:prefix-icon="Search"` Search imported from @element-plus/icons-vue. Fine.

Potential issue: `key` for status tabs uses `tab.value || 'all'`. `''` gets all; active status "active" gets active. okay.

Potential issue: `statusTabs` computed uses countFor defined later as function declaration hoisted. Fine.

Potential issue: `activeStatus = tab.value` in template click: assignment to ref in Vue template auto unwrap? Yes activeStatus ref, template assignment to ref property works `activeStatus = tab.value` because compiler. Existing spec passes likely? We need maybe use `@click="activeStatus = tab.value"`. okay.

Potential issue: load() called onMounted(load). `onMounted(load);` load returns Promise, Vue accepts. fine.

Potential issue: Error result when error non-empty. `sub-title` may show `ApiError.message` or fallback. good.

Potential issue: When listProjects returns rows not array (runtime), `projects.value = rows` but typed. okay.

Potential issue: In test mountView, `roles: []` while type RoleCode[]? We imported type RoleCode not used? Actually spec imports type RoleCode from @rdw/shared? Existing spec doesn't import RoleCode. `roles: []` in `store.$patch({ roles: [], permissions })`. This may fail TS because roles in session store typed RoleCode[] but $patch accepts Partial? Need check: Pinia $patch can accept object typed, `roles: []` is okay probably. But maybe TS inference: `roles` could never[]? We don't annotate roles param, permissions string[] param. Inside mountView param `roles: RoleCode[]`? Existing spec in TeamPlan uses mountView(roles: RoleCode[], permissions). For project spec current mountView only `permissions: string[]`, `roles: []`. The session store roles field is `RoleCode[]`; empty array assignable to RoleCode[]? Yes empty never[] assignable. No issue.

But we import type RoleCode? not in actual ProjectListView.spec. `import type { RoleCode } from '@rdw/shared';` not needed. Current spec doesn't have. It imports `type ProjectSummary`. Good.

Potential issue: `mockedListProjects.mockReset()` and beforeEach clearAllMocks. Good.

Potential issue: Test case 1 `wrapper.text()` contains '83%' - el-progress text? In EP maybe percentage text has `83%`, yes. But el-table rows collapsed? Mount with ElementPlus plugin. In jsdom maybe el-table renders. Needs maybe `attachTo`? Not required. Existing passes.

Potential issue: Test case 3 `wrapper.get('.el-result button').trigger('click')`; there might be no button because el-result shows extra button. okay.

Potential issue: Test case 7 input setValue and trigger. `input[data-testid="project-keyword-input"]` maybe if el-input root has data-testid not inner input, then no element. Need verify Element Plus behavior. In Vue 3 Element Plus, `el-input` component uses `useAttrs`? By default `inheritAttrs` true and root `<div class="el-input">`; attrs like `data-testid` are applied to root div. Actually EP Input components often `v-bind="attrs"` on inner input? Let's recall Element Plus source: Input component template:
```
<div :class="[inputSize ? `el-input--${inputSize}` : '', { 'is-disabled': inputDisabled, ... }]" v-bind="attrs"> ... <input v-if="type !== 'textarea'" class="el-input__inner" v-bind="attrs" .../>
```
Actually they separate? In EP, `useAttrs()` and root div has `v-bind="attrs"`, and maybe input also? Let's recall current element-plus 2.x: input.vue:
```
<template>
  <div :class="[ ... ]" v-bind="attrs">
   <!-- prepend/suffix/prefix -->
   <input v-if="type !== 'textarea'" ref="input" class="el-input__inner" ...>
```
Maybe root div inherits data-testid; input itself doesn't. The task says "Element Plus 的 el-input 会把 data-testid 透传到内部原生 input 上，所以选择器应直接写 wrapper.find('[data-testid="project-keyword-input"]')（它本身就是 input），或者 wrapper.find('input[data-testid="project-keyword-input"]')". This says el-input passes to inner input. But if not, `input[data-testid]` could fail if data-testid on root div. Wait querySelector `input[data-testid="..."]` only matches input tag with attr. If data-testid on root div only, no match. So need know actual behavior.

Let's inspect memory of Element Plus 2.7 input. The component likely sets `inheritAttrs: false`? No, default true. Template root div has `v-bind="attrs"`? I think yes, but I recall `el-input` attributes like `data-testid` end up on input element? Let's recall from many Vue test examples: with Element Plus, to find input in el-input you do `wrapper.find('input')`. `wrapper.find('[data-testid="foo"]')` often finds root div, not input. But task's总管 says "el-input 会把 data-testid 透传到内部原生 input 上，所以选择器应直接写 wrapper.find('[data-testid="project-keyword-input"]')（它本身就是 input）" That is suspicious. Actually maybe in their version, they use custom `data-testid` attr not `data-testid`? Hmm.

Let's look at Element Plus input source. In input.vue:
```
const attrs = useAttrs()
```
template:
```
<div :class="[...]" v-bind="attrs">
  ...
  <input ref="input" class="el-input__inner" :type="..." ... />
```
I recall root `div` includes `v-bind="attrs"` and input uses many props not attrs. Wait if root v-bind attrs, data-testid on div, not input. So `input[data-testid]` would fail. But task says it is inner input due to official? Maybe we should use more robust selector in test: query all `[data-testid="project-keyword-input"]`, if it's root, setValue on root? Vue Test Utils `setValue` on div would not work unless element is input or contenteditable. The task suggests direct `wrapper.find('[data-testid="project-keyword-input"]')` and says element itself is input. Let's trust? Hmm.

Maybe Element Plus `.el-input` component has `inheritAttrs: false`? Let me recall from docs: "If you need to pass attrs to native input, use `input-style`"? Actually in Element Plus 2.3, attrs are distributed as:
```
<div :class="[inputSize ? `el-input--${inputSize}` : '', ...]" v-bind="attrs">
```
No, maybe they use `v-bind="attrs"` on root, but also for textarea? Let's search memory of failing tests: often to set value: `wrapper.find('input').setValue('hello')` works. To assert placeholder attr, use `wrapper.find('input').attributes('placeholder')`. For custom `data-testid`, it might be on root div if inherited. Actually in Vue, fallthrough attrs are applied to root element automatically, regardless of internal code, unless `inheritAttrs: false`. Element Plus may set `inheritAttrs: false` and manually bind attrs to inner input. Many EP components define `inheritAttrs: false` and use `useAttrs` to pass to inner input. For el-input, I think they set `inheritAttrs: false`? Looking at source memory: `defineOptions({ name: 'ElInput', inheritAttrs: false })`? I recall in element-plus input.vue near start:
```
defineOptions({
  name: 'ElInput',
  inheritAttrs: false,
})
```
Then `const attrs = useAttrs();` and:
```
<input ... v-bind="attrs" />
```
If that's so, data-testid passes to native input. The task's note aligns. Good. So current selector okay.

But current template uses `data-testid="project-keyword-input"`. In test with `input[data-testid]` should pass. If root div also maybe not. fine.

Potential issue: `listProjects` called with `{ keyword: '研发' }`; our `load` calls `listProjects({ keyword: keywordValue || undefined })`. The test expects `toHaveBeenCalledWith({ keyword: '研发' })`. It passes object with keyword only. Wait our load:
```
const keywordValue = keyword.value.trim();
const rows = await listProjects({
  keyword: keywordValue || undefined,
});
```
If keywordValue = '研发', call with `{ keyword: '研发' }`. good. Note status not passed; spec says load only keyword? But status tabs filter front-end; yes first load doesn't pass status. Good. If keyword empty, `{ keyword: undefined }`; object still has property undefined. Mock call with `{ keyword: undefined }` maybe if expected? no test. HTTP query function ignores undefined. okay.

Potential issue: `activeStatus` when filtering and then keyword search. Search reloads projects and activeStatus remains; maybe okay.

Potential issue: In `load`, projects assigned rows; no status normalization? API lists normalizes.

Now ProjectDetailView: only displays title and建设中. Maybe need `<script setup lang="ts">`? Not necessary if only template and style. Good. Could include `<template>` and style. The spec says only显示标题和el-empty. Current does.

Router rdw.ts: Already has routes in "工作" children after "团队计划". Good. But spec/DoD says `projects` and `project-detail` in "工作" children. Yes.

Potential issue: In router, both `/projects/:id` and later root child `/tasks/:id`. Fine.

rdw.spec.ts: We updated length 19, expected roles and visibleChildren. Other assertions same. Need ensure names/paths match actual. Good.

But wait the existing rdw.spec.ts from prior turn includes projects in expected route list and roles and visibleChildren. We need output same. Did it remove any old? It shows expected list includes no profile? Actually expected includes `/profile` with name profile. rolesByName doesn't include profile, special case. fine.

But there is a potential issue: "包含旧路由表中 AppShell 之下的全部页面" expected list includes 25 routes (including profile). It now includes new two routes? Let's count existing expected includes projects, project-detail. It always had them? Wait original expected list in task spec already had projects and project-detail. Yes `rdw.ts` existing already had projects routes before task. Wait the task says modify rdw.ts to add routes, but initial existing `rdw.ts` already had projects routes in the provided current file. Hmm the current rdw.ts already has projects routes. The task spec said modify because maybe from previous run, but current file already has them. So no further changes. In original "参考资料" first rdw.ts showed existing projects routes too. Actually initial Reference rdw.ts (before "上一轮写入") already included projects routes. That is strange: task asks to add, but file already included. Maybe because previous run wrote them. The current file we must output includes already. fine.

Need ensure rdw.spec expected has projects in roles and visible children, length 19. The "菜单项不比旧 menu.ts 多" length 19. Let's count visible leaf routes excluding showLink false. Menu groups visible children: Work: dashboard, my-work, team-plan, projects, task-new = 5. Approval: 3. Collaboration: 4. Settings: 7. That's 19. Good.

Now possible issue in projects.ts: importing `get` from './client'. Need ensure no import from subpath `@rdw/shared`. fine.

Potential issue from root AGENTS: "时间一律注入 Clock (apps/api/src/common/clock...),不要 new Date" - applies backend? Actually general. Project list uses no dates. Good.

Now maybe `apps/web/src/api/projects.ts` normalization function `normalizeProjectDetail` uses `asRecordList(row.deliverables)` and row.members. fine. But `getProject` response type `ProjectDetail`, then cast. Good.

Potential issue: DoD says `listProjects` calls `get<{ items: ProjectSummary[] }>('/projects', { query: params })`, returns `response.items`. We do that. `getProject` calls `get<ProjectDetail>(`/projects/${encodeURIComponent(String(id))}`)` we do that.

Potential issue: `getProject` id accepted string | number; spec. okay.

Potential issue: `ProjectStatus` type exported as type. yes.

Potential issue: `ProjectMember.member_role: 'member' | 'observer'` but actual backend maybe `'pm'`? Spec says `member`/`observer`; PM flagged `is_pm`. okay.

Potential issue: Tests use `type ProjectSummary` imported after vi.mock. Imports hoisted? In vitest, `vi.mock` hoisted; import of actual type only maybe no runtime. `import ProjectListView from ...` and `import { listProjects, type ProjectSummary } from '../../api/projects';` after vi.mock. Vi mock hoisted, but `import` statements are also hoisted? In ES modules, imports are hoisted; vitest transforms and hoists `vi.mock` before imports. The mock path is `../../api/projects`. The test file path `apps/web/src/views/projects/ProjectListView.spec.ts`; relative `../../api/projects` goes from `src/views/projects` up to `src/views`, up to `src`, then `api/projects`. Correct. Existing TeamPlan spec uses `../api/dashboard` because TeamPlanView.vue is in `src/views`, so from `src/views` to `src/api` with `../api`. ProjectListView.spec is in `src/views/projects`, so `../../api/projects` correct. Good.

Potential issue: ProjectListView.vue imports API `../../api/projects` from `src/views/projects`. correct.

Potential issue: `ProjectListView.spec` uses `createRouter` and routes including `/projects` component `ProjectListView`, then mount same component. `router-link` from project table will render with router plugin. Good. But we didn't await `router.isReady()`; maybe mount and flushPromises is enough. Some tests for router-link may generate warnings; after `flushPromises` router is ready. Good. However, `router.push` may need awaiting. fine.

Potential issue: `createdMemoryHistory` import from vue-router. fine.

Potential issue: after clicking status tab cancelled with ACTIVE_ONLY, filteredProjects empty; template shows `el-empty` with "没有符合条件的项目". But because `projects.length !== 0` overall, the outer v-else template shown. The inner empty is shown. Test finds `.el-empty`. good.

Potential issue: In test 2, click paused; `filteredProjects` returns 1 paused. Table rows 1. wrapper.text() contains "研发工作台"? The table may still include all projects in DOM? No only filtered.

Potential issue: `statusTabs` rendered only when projects.length>0. In error/empty no tabs. okay.

Potential issue: `activeStatus` type `'' | ProjectStatus`; `statusTabs` value `StatusFilter`. Good.

Potential issue: CSS variables `--space-4`, `--radius-lg`, `--border`, `--surface`, etc. Are these defined? Should be from styles. Existing pages use them. We use `--fg` too. Good.

Potential issue: ProjectDetailView style uses `--space-4` and `--fg`. Good.

Potential issue: Maybe `ProjectDetailView` should be script setup to avoid lint "no template"? Not necessary.

Potential issue: no use `ApiError` imported but no direct HTTP. good.

Potential issue: In ProjectListView, error state uses ElResult imported globally? We use `<el-result>`, Element Plus globally. No import necessary. In SupportDetail they import components, but we can use global main.ts all registered. Spec says Element Plus fully registered. okay. We imported `Search` from icons, not component globally. Icons maybe not globally. Fine.

Potential issue: In tests, ElementPlus plugin, el-skeleton etc available. Good.

Potential issue: In `ProjectListView`, `messageOf` fallback `'加载失败，请稍后重试'`. Spec error says sub-title error. good.

Potential issue: No `canView` no permission handling. But route guard prevents. The spec says sales 403. Fine.

Potential issue: `ProjectListView.spec.ts` imports type `ProjectSummary` and `listProjects`. Since vi.mock factory only mocks `listProjects` and `getProject`. `type ProjectSummary` imported as type and gets erased. Good.

Potential issue: `const ACTIVE_ONLY: ProjectSummary[]` duplicated. Fine.

Potential issue: In `mountView`, `store.$patch({ roles: [], permissions });` if `roles` field type `RoleCode[]`, empty array accepted. But `$patch` argument type maybe `Partial<SessionState>`; yes. No errors.

Potential issue: `beforeEach` `mockedListProjects.mockReset();` after `vi.clearAllMocks`. MockReset clears implementation. But we call `mockedListProjects.mockResolvedValue` per test. Good.

Potential issue: Test 3 uses `mockRejectedValueOnce` then `mockResolvedValueOnce`. But `mockReset` in beforeEach clears all. Then chain as desired. Good.

Potential issue: Test 7 first load returns PROJECTS; after mount await flush, then set value triggers load again. Expected toHaveBeenCalledWith({ keyword: '研发' }). But `load` called initially with `{ keyword: undefined }`. Then after search called with `{ keyword: '研发' }`. The test just `toHaveBeenCalledWith({ keyword: '研发' })`, not exact call count. But before search, calls initial with undefined. After search, listProjects called second. okay.

Potential issue: Element Plus el-input clearable, `@clear` event could be triggered by `setValue`? no. good.

Potential issue: `router-link` click and `@row-click`: when clicking name, the event bubbles to table row, triggering row click and router-link navigation? Test not cover. Fine.

Potential issue: In ProjectListView, `handleRowClick(row: ProjectSummary)` but el-table will pass second/third args. The function defined with one arg. Vue template call ignoring extra. fine.

Potential issue: In `statusTabs` labels count formatting `{{ tab.label }}（{{ tab.count }}）`. spec wants. good.

Potential issue: Should `@clear="handleKeywordSearch"` maybe calls with event, but handleKeywordSearch accepts no args, okay.

Potential issue: The search input may preserve `keyword` value; `el-input` v-model works.

Now need output exact full files. Could use existing file contents. But we need consider if any improvements to avoid type errors or lint. Let's investigate likely lint issues.

ESLint likely configured with Vue/TS. Some issues:
- In Vue template, `@row-click="handleRowClick"` may trigger event handler with row type any, okay.
- In script, `let loadSequence = 0;` no type; infer number. fine.
- `countFor(value: StatusFilter): number` function declaration after computed. Fine.
- `priorityTagType` returns union, okay.
- `statusLabel(status: ProjectStatus)` returns string but record fallback. Good.
- `messageOf(cause: unknown)` uses `cause instanceof ApiError`. fine.
- `load` async returns Promise<void>.
- `handleRowClick(row: ProjectSummary): void { void router.push(...); }`.
- `onMounted(load);` maybe Vue onMounted expects function returning void or maybe can return Promise. It's fine.
- In template `:data-testid="`...`"`, attributes okay.

Potential lint with `no-empty-function`? No.

Potential typecheck in spec:
- `const router = createRouter({ routes: [ { path: '/', component: { template: '<div />' } }, { path: '/projects', component: ProjectListView }, { path: '/projects/:id', component: { template: '<div />' } } ] });`
   `component: { template: '<div />' }` may cause Vue router RouteRecordRaw component type expecting RawRouteComponent, component object with template maybe require `__name`? Maybe acceptable? Existing TeamPlan spec didn't include router. Need ensure typecheck. In @vue/runtime-core, component options object with `{ template: '<div />' }` is valid Component. In vue-router, RouteRecordRaw component can be `RawRouteComponent` = Component | (() => Promise<Component>). Component = ConcreteComponent | ComponentOptions? It might accept `{ template: '<div />' }`. Fine. But could be simpler use `{ template: '<div />' }` without defineComponent. likely fine.

Potential issue in test: `createRouter` with `routes` but not calling `router.push('/projects')`; mount component directly with router plugin. Router-link inside `ProjectListView` will resolve path but route current `/` initially? Initial route probably "/" because memory history starts at "/"? Actually we didn't push current location, initial history is "/". When router-link to `/projects/1`, router instance has routes. It renders `<a href="/projects/1">`. Fine. Row click `router.push` maybe async, not tested. okay.

Potential issue: `flushPromises` from test-utils may not await router initial navigation. But `createRouter` with memory history initial route might already app? It may be pending? `router.isReady` not needed. In mount with plugin, Vue Router plugin installs and may start navigation. `flushPromises` handles. Good.

Potential issue: `ElementPlus` plugin in jsdom may produce ResizeObserver error? Existing tests pass. Fine.

Now maybe API normalization can be simpler, but current okay. However, one concern: `get<{ items: ProjectSummary[] }>('/projects', { query: params })` with `params` type includes `status?: string; keyword?: string`, but request query type permits undefined. fine.

Could there be a TS error in `return response.items.map((item) => normalizeProjectSummary(item as unknown as Record<string, unknown>));` because `ProjectSummary` not assignable to `Record<string, unknown>`? We cast. File uses `as unknown as` not banned (no any). okay.

Could use direct property extraction to avoid type assertion, but not necessary.

One subtle issue: DoD #2 says `listProjects` calls `get<{ items: ProjectSummary[] }>('/projects', { query: params })`, returns `response.items`. Our code maps normalization after call. That's okay.

Another subtle issue: `normalizeProjectSummary` returns `plan_start` null if value `''`. It uses `toNullableText`: if value === null/undefined/'' -> null, else String(value). If value is number? null? okay.

Now maybe need `getProject` normalize `members` `is_pm` boolean. yes.

Now think about router spec "每个页面的 meta.roles 与旧 permission 一致": It loops all routes. It includes `settings-org-units`? Wait rolesByName includes settings-org-units, but is it leaf? path "/settings/org-units" has showLink false but still leaf. yes. It includes `profile` special. It includes `projects`, `project-detail`. It does not include root? okay.

But what about `rdw.spec.ts`: "菜单项不比旧 menu.ts 多" now length 19. We changed. However, visibleLeafRoutes returns leaves with showLink !== false. It includes all leaves across AppShell. Let's count: Work visible: 5; Approval: 3; Collab: 4; Settings visible: 7 (users, roles, work-types, params, calendar, init, ai) = 19. Plus hidden detail leaves excluded. Good.

Potential issue: `leafRoutes` flatten includes nested group nodes and leaf nodes; it filters leaves but also group nodes? `groupNodes` have children, so filtered out. Good.

Now let's see original rdw.ts file in current working tree. It includes `/projects` and `/projects/:id` inside "工作" children. The router spec expected route list contains projects. Good.

Need ensure no duplicate routes? It includes `/projects/:id` in "工作" group (as child of work group? It is inside children of `/work`. That means it has menu group hierarchy but showLink false. okay.) It also has `/tasks/:id` as direct child of root, after settings. That's same as existing. Fine.

Now maybe requirement from task says route `/projects` and `/projects/:id` should be added after `/team-plan`. Current has them. good.

Potential issue: In rdw.ts `meta.roles` for `project-detail` includes `project.view`, showLink false. yes.

Now perhaps we should update `rdw.spec.ts` menu test "工作" visibleChildren now includes "项目". Current has. Good.

Now should we include any `concerns` in metadata? The task says "本任务不渲染新建项目按钮，下一个任务实现弹窗，写进 concerns." Existing code doesn't render it. We need mention concern. Could be DONE_WITH_CONCERNS maybe because spec says write concern. The output status could be `DONE` or `DONE_WITH_CONCERNS`. Since no actual unresolved blockers. We can put `DONE_WITH_CONCERNS` with concern about no new project button and search no debounce, etc. But maybe status should DONE because all done. They explicitly said "写进 concerns" for not rendering new project button, so status could be DONE_WITH_CONCERNS. But if no concerns that affect quality, maybe DONE. The instructions output status maybe DONE. The prior task says "本任务不渲染「新建项目」按钮（下一个任务实现弹窗），写进 concerns。" So use DONE_WITH_CONCERNS? Hmm "DONE_WITH_CONCERNS" is for uncertain or conflicts. Spec intentionally not implementing, not a concern. But they asked write into concerns. We can status DONE and include concerns array with "按规格本任务不渲染新建项目按钮..." But status DONE says completion with concerns? Actually DONE_WITH_CONCERNS signals reviewer there are uncertainties. Since this is a deliberate scope decision, maybe DONE and mention in concerns non-blocking. The format `concerns` can include non-blocking notes. Let's use `DONE_WITH_CONCERNS` to be safe? But if all DoD met, `DONE` is acceptable. The user says "本任务不渲染「新建项目」按钮（下一个任务实现弹窗），写进 concerns。" I'd set status `DONE_WITH_CONCERNS` because we are noting concern. But maybe pipeline expects DONE. Could interpret `concerns` list non-empty with DONE. I think `DONE_WITH_CONCERNS` better aligns. However, automated reviewer may flag not DONE? The instructions offer status choices; "DONE_WITH_CONCERNS" likely accepted. Let's set `DONE_WITH_CONCERNS` and concerns: no 新建项目 button (per spec), no search debounce, permission 403 handled by router not component. Also maybe mention the API normalization uses Boolean as specified.

But self_review needs cover DoD. Fine.

Now must output full files. We can use current file contents, but maybe improve spec test selector? Let's decide if need adjust ProjectListView template or test to be robust.

The user specifically says "上一轮审核意见与检查报错（必须全部解决）... 上一轮没有任何 <<<FILE>>> 块或格式错误...". The only issue previous was test selector. Current spec uses `input[data-testid=...]`. However, if the actual Element Plus behavior puts data-testid on root div, it would fail. The task's note says "选择器应直接写 wrapper.find('[data-testid=\"project-keyword-input\"]')（它本身就是 input），或者 wrapper.find('input[data-testid=\"project-keyword-input\"]')". So okay. But maybe our template's `el-input` has `data-testid` attr and `input` has it. Test uses second suggestion. Good.

However, maybe previous failure was `wrapper.find('[data-testid="project-keyword-input"] input')`, now fixed. Good.

Potential issue: In test 7 we use `await input.setValue('研发')`. If `input` is the native input, `setValue` works. Then `trigger('keyup.enter')` on native input triggers. good.

Potential issue: `input[data-testid="project-keyword-input"]` query may return multiple if el-input root and inner both? Element Plus root div likely not input tag, so only input. fine.

Now maybe type issue in test import order: We import type ProjectSummary from mocked module; vi.mock factory lacks type but type only. fine.

Potential issue: `const PROJECTS: ProjectSummary[]` includes `status: 'active'` etc. Types good.

Potential issue: `mockedListProjects.mockResolvedValue([])` in empty test; load returns rows empty. activeStatus default '', projects 0. Outer `<el-empty v-else-if="projects.length === 0">`. Good.

Now let's inspect `ProjectListView.vue` for use of `--fg` in CSS. `StatusTabs` button color `var(--fg)`. okay. `--surface-2` may be defined; existing uses. `--radius-lg`, `--space-4`, `--border`, `--accent`, `--muted`, `--font-mono`, `--state-*`. all defined.

Potential issue: `1.5px solid var(--muted)` in dot; okay.

Potential issue: `project-name-link` color hardcoded? variable. underline no.

Potential issue: `project-status-tab.is-active` color variable. good.

Potential issue: No `href` etc hardcoded. fine.

Potential issue: `el-table` row click handler may trigger on buttons? no buttons in table. okay.

Potential issue: No `loading` false after no permission. But page component not loaded if router guard. okay.

Potential issue: `ProjectDetailView` lacks `<script setup>` but no import; okay.

Now output with JSON first, then file blocks. Need ensure every `<<<FILE path="...">>>` exactly as instructed: `<<<FILE path="相对仓库根的路径">>>`. Then content. End `<<<END>>>`. We must not produce Markdown around. The output must be raw blocks. We can include JSON code block first exactly:
```json
{"status":"DONE_WITH_CONCERNS","files":[...],"needs":[],"concerns":[...],"self_review":"..."}
```
Then blocks.

Let's compose self_review concise but covers D1-D3. Should be Chinese. Mention route changes, tests.

Need ensure file paths exactly relative repo root:
- apps/web/src/api/projects.ts
- apps/web/src/views/projects/ProjectListView.vue
- apps/web/src/views/projects/ProjectListView.spec.ts
- apps/web/src/views/projects/ProjectDetailView.vue
- apps/web/src/router/modules/rdw.ts
- apps/web/src/router/modules/rdw.spec.ts

Files array same.

Concerns:
- 按规格 PRJ-05B 本任务不渲染「新建项目」按钮，待后续任务实现。
- 关键字搜索按规格不做防抖，仅回车/清空触发。
- 销售无 project.view 时由路由守卫跳转 403，列表组件不自行处理无权限态（与规格一致）。
Maybe mention no new dependencies.

Self_review:
"已按 PRJ-05B 完成 projects.ts 类型/函数/归一化，列表页五态/筛选/搜索/表格/行跳转，详情占位，路由新增两条及 rdw.spec 三处同步（长度 19、roles、visibleChildren），ProjectListView.spec 7 个用例。未改禁止文件；未用 any/@ts-ignore/v-html；未直接调 HTTP。"

Now check if status DONE_WITH_CONCERNS might be odd. Alternatively DONE. I think DONE_WITH_CONCERNS is okay because concerns list nonempty. But if concern is intentional spec, maybe DONE. The instruction: "不确定就在 concerns 里说明；缺信息且无法合理假设时返回 NEEDS_CONTEXT." We have no uncertainties. "concerns": ["不确定或与规则冲突之处"]. The spec says writing concern about new project button. That's not a conflict. Maybe status DONE and concerns contain non-conflicting notes. But output format's concern is for not sure/conflict. Hmm. Could set status DONE and include concerns? This may be inconsistent but acceptable. The task explicitly says write into concerns, so we need provide that note. Status can be DONE because no actual issues. I'd choose `DONE` with concerns as notes. But the JSON status values don't define "DONE_WITH_CONCERNS"? It does: "DONE|DONE_WITH_CONCERNS|BLOCKED|NEEDS_CONTEXT". If concerns nonempty, DONE_WITH_CONCERNS is more semantically transparent. I'll use DONE_WITH_CONCERNS.

Let's ensure no need to output ProjectDetailView as placeholder with `<template>` only. Full file content no missing newline. good.

Now, before final, double-check all content thoroughly for any hidden issues.

Let's simulate `pnpm typecheck` for API file:
- `asRecordList` uses `value.filter(isRecord)`: Array.prototype.filter callback type is `(value: unknown, index, array) => unknown`. `isRecord` signature `(value: unknown) => value is Record<string, unknown>`. Accept. Returns `Record<string, unknown>[]`. Explicit return typed. good.
- `toText`: `if (value === null || value === undefined) return ''; return String(value);` All code paths number/string. okay.
- `toNullableText`: same but if empty return null.
- `asProjectStatus`: `const status = toText(value); if (status === 'active' etc) return status; return 'active';` status from toText is string, comparisons narrow? It won't narrow to ProjectStatus automatically maybe return status is string, but function return ProjectStatus. TypeScript may error: `Type 'string' is not assignable to type 'ProjectStatus'`. Wait this is important. In TS, comparing `status === 'active' || status === 'paused' || status === 'completed' || status === 'cancelled'` narrows status to union of string literal? Yes, TypeScript narrows string to `'active' | 'paused' | 'completed' | 'cancelled'` within if block. So return status works. good.

- `asMemberRole`: return observer/member. good.

- `normalizeProjectSummary`: fields types match. `plan_start: toNullableText`. good.

- `normalizeProjectDetail`: spread summary, deliverables map; `paused_at`, `created_at`, `members`. good.
- `listProjects`: return `response.items.map(item => normalizeProjectSummary(item as unknown as Record<string, unknown>))`; function expects row Record. Cast through unknown. good.
- `getProject`: similarly.

Potential issue: `get<{ items: ProjectSummary[] }>` if API response items unknown, type says ProjectSummary; mapping is okay. no.

Vue script:
- Import `type ProjectStatus, type ProjectSummary`. fine.
- `type StatusFilter = '' | ProjectStatus;`
- `const projects = ref<ProjectSummary[]>([]);`
- `const activeStatus = ref<StatusFilter>('');`
- `statusTabs` computed: returns array with value and label count. In map, `tabs` type inferred `{ value: StatusFilter; label: string }[]`. `tab.value` etc. `countFor` declared later. okay.
- `filteredProjects` returns projects or filter.
- `countFor` uses projects. fine.
- Template passes row to `statusLabel` but row.status typed any, okay.
- `priorityTagType` expects string. row.priority any. fine.

Potential lint issue: Function declaration `function countFor` after it is used in computed before definition? Function declarations hoisted, okay.

Potential lint issue: `import { Search } from '@element-plus/icons-vue';` this package exists. okay.

Potential lint `@typescript-eslint/no-explicit-any`: none.

Potential lint `vue/multi-word-component-names`: `ProjectListView` multiword. ProjectDetailView multiword. okay.

Potential lint `vue/require-default-prop`: no props.

Potential lint `vue/no-v-html`: no.

Potential style scoped: okay.

Potential test issues:
- In `ProjectListView.spec.ts`, `createRouter` type: routes uses `ProjectListView` as component. `ProjectListView` is a `DefineComponent` from SFC. fine.
- Use `type ProjectSummary` imported from mocked module. Since `vi.mock` hoisted and import after vi.mock? In source:
```
vi.mock('../../api/projects', () => ({ listProjects: vi.fn(), getProject: vi.fn() }));

import ProjectListView from './ProjectListView.vue';
import { listProjects, type ProjectSummary } from '../../api/projects';
import { useSessionStore } from '../../stores/session';
```
Vitest hoists vi.mock, but imports are hoisted by ES too. The mock works. Types erased. okay.

- Potential issue: `listProjects` import is a mocked function. `vi.mocked(listProjects)` returns mocked. good.
- `mockedListProjects.mockReset()` in beforeEach. In vitest mock functions created by `vi.fn()` have `mockReset`. good.

- `mountView(permissions: string[])` no roles param; `store.$patch({ roles: [], permissions });`. `roles` field expects RoleCode[]; empty array okay. But `RoleCode` is from shared maybe string union; empty array okay. No type error.

- `global: { plugins: [pinia, ElementPlus, router] }`. `ElementPlus` is plugin type maybe `Plugin`. okay.
- `wrapper.get(...)` method type returns DOMWrapper. `trigger` available.
- Test 7 `input.setValue('研发')` on input element. okay.

Potential issue: In test, when initial mount, `listProjects` is called once. In test `关键词回车`, after `setValue` and `trigger keyup.enter`, load called again. `flushPromises` waits for both calls. Then `expect(mockedListProjects).toHaveBeenCalledWith({ keyword: '研发' })`. Pass. But note `setValue` triggers input event, not keyup. Good.

Potential issue: `@clear="handleKeywordSearch"` maybe when setValue on clearable input, not triggered. fine.

Potential issue: `mockResolvedValueOnce(PROJECTS)` after `mockRejectedValueOnce` and before mount. The first load uses rejected, second uses resolved. We flush after mount, then click retry. Good.

Potential issue: In retry test, `wrapper.get('.el-result button')` maybe there are multiple buttons? probably one. good.
- After click retry, `toHaveBeenCalledTimes(2)`, but if `el-result` button triggers, load. good.

Potential issue: In empty test, `mockedListProjects.mockResolvedValue([]);` listProjects returns [] from mock without normalization. Our API actual would normalize, but mock bypasses. fine.

Potential issue: In list view, `projects.value = rows;` with rows typed. good.

Potential issue: ProjectDetail placeholder no script; maybe route test dynamic import builds. fine.

Now maybe the "元信息 files" should include all six paths. yes.

Now final output.

But let's consider whether to include `apps/web/src/router/modules/rdw.ts` full content with projects routes. Yes use current content. Could maybe need update `rdw.ts` if previous current already includes route; no issue.

Let's check if `rdw.spec.ts` currently has `toHaveLength(19)` and visible children. Use current content exactly. It may include line `rolesByName` expected projects. good.

Now maybe in `rdw.spec.ts`, the "包含旧路由表中 AppShell 之下的全部页面" test expected list includes projects and project-detail, but this was already true in original? The current file from prior turn includes them. We output same.

One subtlety: The `rdw.spec.ts` file content shown in "上一轮写入" already includes all updates. It still says in `rolesByName` map: `["dashboard", ["workbench.view"]]` etc. It doesn't include `profile` special? It does. Fine.
But it also includes `["settings-org-units", ["user.manage"]]` even though route showLink false. okay.
Count of expected list includes `["/projects", "/projects/:id"]`. yes.

Now potential issue: The `rdw.ts` current file includes `projects` inside work group children after `/team-plan`; it also has `/projects/:id` inside same work group, with showLink false. But route path `/projects/:id` as child of `/work`? Wait nested children in router: root has child `/work` with children. The path `/projects/:id` is a child of `/work` group. Is the actual route path `/work/projects/:id`? In vue-router, child paths starting with `/` are absolute, so path `/projects/:id` is absolute, not nested; however children belong to `/work` route record but with absolute path. Is that valid? Yes, children with absolute path can be under any parent; the hierarchical nesting still matches parent component? If child path starts with `/`, it doesn't inherit parent path, but still a child record of parent. It will render parent Layout component because child nested under root Layout? Let's understand: root `rdwRoutes` has path "/", component Layout, children includes Work (path "/work" component none, children). The Work route itself is child of Layout. Project route `/projects` is child of Work with absolute path. Since child path absolute, matched route will have parent Work? Actually if child path starts with "/", it's treated as absolute and the parent path isn't prepended; the child still is a child in the matched route tree, so components from ancestors render. Thus `/projects` renders root Layout then Work (no component) then ProjectList. It's okay. The existing `/tasks/new` also child of Work with absolute `/tasks/new`. So style consistent.

Now `visibleLeafRoutes` flatten root children groups and nested leaves; `/projects/:id` showLink false excluded from menu. But roles test includes. fine.

Now one more potential issue: In ProjectListView.vue, footer maybe no `el-card`. It's okay style says list row etc. The spec page structure includes directly table without card. Existing team uses cards, but spec 5.1 exact structure no card. We match.

Potential issue: The spec uses `class="project-list-filters"` and `class="project-status-tabs"` etc. We match.
Potential issue: `data-testid="project-keyword-input"` on `el-input`. yes.
Potential issue: `data-testid="project-table"` on el-table. yes.
Potential issue: `data-testid="project-name-link"` on router-link. yes.

Now maybe `data-testid` attribute needs to be `data-testid` vs `data-test-id`; spec uses hyphen? It says `data-testid`, and test uses `[data-testid=]`. fine.

Potential issue: In test case names exactly from spec. We have:
- `加载后渲染 2 行，显示名称、编号、进度文本`
- `点「已暂停」标签只剩 paused 项目`
- `接口 reject 时显示错误与重试按钮，点重试再次调用 listProjects`
- `空数组显示「暂无项目」`
- `筛选后空显示「没有符合条件的项目」`
- `无 project.create 权限不显示「新建项目」按钮`
- `关键词回车后重新请求 listProjects`
Matches.

Potential issue: In `describe('project list view')`, spec says `describe('project list view')`; our test exactly. Good.

Potential issue: "组件测试检查 第 7 节用例全部存在" yes.

Now let's decide whether to modify API `listProjects` to guard response.items absence. It might be wise to ensure DoD #2 "返回 response.items" and normalization. But if response.items missing, code errors. Not required. Could add:
```
const items = isRecord(response) ? response.items : undefined;
return Array.isArray(items) ? items.map(...) : [];
```
But response typed object and actual backend always returns items. No need. Avoid overengineering.

Now potential issue from root rules: "业务代码不得直接 new Date()/Date.now()" our frontend code doesn't. Good.

Now maybe we should include `ProjectDetailView.vue` with `<el-empty>` but Element Plus global. no script. okay.

Let's consider if `ProjectDetailView` style uses `--fg`, but header h1 maybe not color? It has color. okay.

Now final answer will be substantial. Need provide exactly file blocks.

Let's maybe slightly improve `ProjectListView.spec.ts` router component to avoid potential typecheck with raw template object missing `name`. But likely fine. Could use `{ template: '<div></div>' }` etc. Already. Hmm Vue Router type `RouteComponent` can be component options. The object `{ template: '<div />' }` might be inferred as `{ template: string }` which is not valid `Component` because runtime compiler? In vue-router types, `RouteRecordRaw.component?: RawRouteComponent` where `RawRouteComponent = RouteComponent | Lazy<RouteComponent>` and `RouteComponent = Component | DefineComponent`. Component type includes `ComponentOptions`. `{ template: string }` is assignable to ComponentOptions? ComponentOptions requires a `setup` or `render` or `template`? In Vue, ComponentOptions `template` is accepted if runtime compiler. Type definition `ComponentOptions` has `template?`. So yes.

But sometimes type error because `template` object lacks `name`? no.

Could instead import `defineComponent` and use `defineComponent({ template: '<div />' })`. But that may add complexity. Existing types likely okay. We'll keep.

Potential issue: In tests, `createRouter` from vue-router and mount component directly might cause warning "No match found for location with path '/'"? We have root route. Good.

Now maybe `router` plugin is installed after `pinia`/ElementPlus, order irrelevant.

Now let's craft final.

Wait, we must not output pnpm-lock. fine.

Let's ensure JSON valid escaping. `self_review` contains Chinese and maybe quotes? Use no extra inner double quotes unless escaped. We can write a single string with Chinese punctuation. `concerns` array strings. fine.

Now, before final, let's revisit possible issue with `toBoolean` and `String(value)`: If value is `0`, `Boolean(0)` false. Backend numeric booleans? no.

Now maybe `ProjectSummary.pm_id` should be number but `toNumber(null)` returns 0. fine.

Now maybe `asProjectStatus` missing status defaulting active: spec says missing fields default false/number 0/string ''. But status default? It didn't specify default for status. We default active. Could be questionable but not in tests. Fine.

Potential issue: `getProject` path `/projects/${encodeURIComponent(String(id))}`. If id string contains slash, encode handles. good.

Potential issue: `listProjects` query params `keyword` empty string omitted? We pass `{ keyword: keywordValue || undefined }`; client ignores undefined. Good.

Now maybe `listProjects` should pass `status` filter from activeStatus? The spec 5.2 says status tabs frontend filter, not resend. So no status request. Good.

Now maybe initial load should include all projects without status; yes.

Now if user clicks status tab and then search, `activeStatus` filters after reload. okay.

Potential issue: We don't clear activeStatus when keyword search loads; no requirement. fine.

Now maybe `filteredProjects.length === 0` after projects load and active status empty? That case is handled by outer `projects.length === 0` first, so no duplication. Good.

Now maybe when error, we still have projects from previous load? We set error and don't clear projects. The error state displays because `v-else-if="error"`, hiding table. Good.

Now let's consider `el-result` error `@click="load"`: load function no args but is passed MouseEvent? Template `@click="load"` passes event by default? Vue if handler is function reference, it calls with event as first arg. But our function has no param, TypeScript template compiler may type okay? It may warn "Expected 0 arguments, but got 1"? In Vue template typecheck, `@click="load"` with function type `() => Promise<void>` might be okay because Vue handler type accepts `(payload: Event) => any`? Actually in Vue 3 type-check, inline event handler expression `@click="load"` is compiled to `onClick: load` and function with fewer params is assignable. Fine. Existing TeamPlan uses same `@click="load"`. Good.

Now maybe `@keyup.enter="handleKeywordSearch"` function no args but event ignored. okay.

Now one more consideration: `ProjectListView.spec.ts` uses `mockedListProjects.mockResolvedValue(PROJECTS)`; but our `listProjects` mock does not return `ProjectSummary[]` (mockResolvedValue type expects return type of function). `PROJECTS` typed ProjectSummary[]. okay. `mockResolvedValue([])` fine.

Now let's produce final.

However, the user maybe expects no commentary except JSON and file blocks. We'll comply.

Let's ensure file blocks use path exactly with `<<<FILE path="...">>>` and `<<<END>>>`. No code fences around files.

Now final content.

Potential issue: In JSON, files array should be ordered maybe allowed list. We'll include all six. `needs`: []. `concerns`: include spec notes. `self_review` concise.

Let's now craft final output.

</details>

```json
{"status":"DONE_WITH_CONCERNS","files":["apps/web/src/api/projects.ts","apps/web/src/views/projects/ProjectListView.vue","apps/web/src/views/projects/ProjectListView.spec.ts","apps/web/src/views/projects/ProjectDetailView.vue","apps/web/src/router/modules/rdw.ts","apps/web/src/router/modules/rdw.spec.ts"],"needs":[],"concerns":["按规格 PRJ-05B 本任务不渲染「新建项目」按钮，待后续任务实现弹窗后再加。","关键词搜索按规格不做防抖，仅回车或清空触发。","销售无 project.view 时由路由守卫拦截进 403，列表组件不自行实现无权限态。","Element Plus el-input 的 data-testid 会透传到内部原生 input，测试选择器使用 input[data-testid=...]。"],"self_review":"已完成 PRJ-05B：projects.ts 导出类型与 listProjects/getProject 并做数字/布尔归一化；ProjectListView 实现加载/错误/空/筛选后空/有数据五态、状态标签、关键词搜索、表格列、行跳详情；ProjectDetailView 为占位组件；rdw.ts 在「工作」分组新增 projects 与 project-detail 两条路由；rdw.spec.ts 同步为 19 个可见菜单项并更新 roles 与 visibleChildren 断言；ProjectListView.spec.ts 覆盖规格第 7 节 7 个用例。未改禁止文件；未用 any/@ts-ignore/v-html；未直接调用 HTTP。"}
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
<<<END>>>
<<<FILE path="apps/web/src/views/projects/ProjectListView.vue">>>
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
<<<END>>>
<<<FILE path="apps/web/src/views/projects/ProjectListView.spec.ts">>>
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
<<<END>>>
<<<FILE path="apps/web/src/views/projects/ProjectDetailView.vue">>>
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
<<<END>>>
<<<FILE path="apps/web/src/router/modules/rdw.ts">>>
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
<<<END>>>
<<<FILE path="apps/web/src/router/modules/rdw.spec.ts">>>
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
<<<END>>>