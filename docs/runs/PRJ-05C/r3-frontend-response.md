# PRJ-05C 第 3 轮 frontend 原始回复（2026-12-16 03:05:07 北京时间）

<details><summary>思考过程</summary>

We need respond with modified files addressing reviewer. Need output full files. Need inspect task. We must only write allowed: ProjectDetailView.vue, ProjectDetailView.spec.ts, api/projects.ts. We have current files from previous. Need fix P0 typecheck and mock strategy, and P1 concerns. Need ensure tests pass. We cannot see actual packages api routes but tests only frontend. Need produce robust spec.

Let's analyze requirements and current implementation.

We need maintain spec requirements. The previous spec mocks '../api/projects' and '../api/client', but paths wrong. Review says:
- Test file should import from '../../api/client' and '../../api/projects'.
- Remove mock of api/projects? They want true integration: component imports projects API, which calls client get. So mock only client's get. But current projects.ts imports client. If mock client module with get vi.fn and ApiError, then projects.ts not mocked, real functions run with mock get. This tests API normalization too. But we need also import actual types from api/projects (no mock). That's better.

Need adjust tests accordingly. Previously vi.mock('../../api/projects') removed and imports actual. Mock client. But component also imports ApiError from client, so need mock client with actual ApiError class? We can use importOriginal to keep actual ApiError and perhaps get? But we need mock get. Let's design.

In spec:
import { ApiError, get } from '../../api/client';
import { getProject, listProjectStatusLogs, listProjectTasks, type ... } from '../../api/projects';

vi.mock('../../api/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/client')>();
  return {
    ...actual,
    get: vi.fn(),
    patch: vi.fn(),
  };
});

Then vi.mocked(get) for get requests. However api/projects.ts imports get from './client' using relative path, in test environment vi.mock('../../api/client') will intercept the module path from spec file and also from projects.ts? Vitest module resolution same module ID, yes should. But note projects.ts imports './client' resolves to src/api/client; spec imports '../../api/client' resolves same file. mock should apply to same resolved module.

Then beforeEach: vi.mocked(get).mockImplementation... We need return appropriate data for each path. But projects.ts listProjects not used in component? component only getProject/listProjectTasks/listProjectStatusLogs which each call get. We can mock get based on path string. Since we want integration with API parsing, get will return raw unknown. We'll set mockResolvedValue based on path. We also need test specific error cases. Could use vi.mocked(get).mockImplementation(async (path) => { if (path includes '/tasks') return {items: [rawTask]}; ... }).

Need ensure component loader uses Promise.allSettled? Current load handles detail rejected status 404 etc. However if we mock get rejects ApiError for 404 all three, component sees detail rejected. Good.

But there is subtlety: current load uses Promise.allSettled and if detail succeeds but tasks fails, sets error and keeps project non-null. Template order: loading false, notFound false, error truthy → shows error state, not project. So fine. if task fails, error set. spec needs test 12 other error: getProject rejects ApiError 500, listProjectTasks also maybe default fulfilled but detail rejects, error set. But with mocked get, if we set get to reject for /projects/:id only and fulfill for tasks, detail rejects with ApiError 500, error set. Fine.

Need test path. We'll define helper rawProject etc maybe pass raw objects. But API types are likely normalized. Tests assert UI. Could also assert get called with paths. But requirements DoD D2 only list 14 cases. Existing cases fine.

Need solve `handleTabChange` query issue. Current uses `{ ...route.query, tab: undefined }`; reviewer says could cause tab=undefined, use delete. We need change function accordingly:
function handleTabChange(name: string | number): void {
  const value = String(name);
  if (...) return;
  activeTab.value = value;
  const query = { ...route.query } as Record<string, unknown>;
  if (value === 'overview') delete query.tab; else query.tab = value;
  void router.replace({ query });
}
But type route.query is LocationQuery, may have null etc. Use Object.assign? Type in test routeQuery is Record<string, unknown>. Actual route query type has LocationQueryRaw. We need be type safe.

Route from vue-router: route.query is LocationQuery (Record<string, LocationQueryValue | LocationQueryValue[]>). We can do:
const query = { ...route.query };
if (value === 'overview') {
  delete query.tab;
} else {
  query.tab = value;
}
void router.replace({ query });
No type issue. We don't need `undefined`.

Need address time formatting P1: "业务代码不得直接 new Date()/Date.now()... frontend no Clock". Existing pages same. We can note concerns, but we can at least extract to module within file? They asked not modify outside. Could create composables? Not allowed outside allowed range. We can keep. But maybe need use centralized time util from existing? Signature list doesn't show. Reviewer P1: "若前端无 Clock，需在 concerns 中说明并保持与现有页面一致." We'll add concerns explaining frontend has no shared Clock and existing pages use same.

Need address status mapping duplication P1: same, no shared. We can mention in concerns.

Need also ensure no direct new Date? The hard rule from root says business code no new Date. But frontend existing code uses new Date in SupportDetailView etc. Task spec explicitly gives formatDateTime using new Date. So we keep and concern.

Need ensure ts strict no any. spec import type maybe use `ReturnType<typeof mount>`; currently mountedWrappers typed `ReturnType<typeof mount>[]` maybe problematic generic? It passed? But typecheck likely fine. We'll keep or use `VueWrapper` type? We can import type { VueWrapper } from '@vue/test-utils'. Better. But no need.

Need test paths. We'll build robust spec.

Let's inspect current api/projects.ts. It seems okay with normalization. Reviewer didn't complain P0 for api. We might adjust? Need integrate with mock client. Current listProjects returns ProjectSummary[] (according to current file), while initial task had listProjects returning { items }, but current actual file returns array. We should not change existing export. Good.

Potential type issue with `get<{ items: ProjectSummary[] }>` for listProjects: actual backend maybe returns { items }. Fine.

Now spec new design.

Let's create files.

We need think through test mocking and `vi.mocked(get)` behavior. We import `get` from mocked client. Since client mock returns actual plus get: vi.fn. We call vi.mocked(get).mockReset? We use vi.clearAllMocks before each, but mocks need implementation each. We'll set default via mockImplementation.

We also import ApiError from mocked client. The mock returns actual.ApiError. Good. But we don't need constructing in spec? For error cases we need `new ApiError`. We import from '../../api/client'; because mocked module returns actual ApiError, works. Alternatively import from actual? Since vi.mock hoisted, import ApiError from mocked. Fine.

Need ensure `vi.hoisted` route mocks. Current uses routeQuery object. We can continue. But route query should reflect routerMocks.routeQuery; handleTabChange delete on spread. In test 11, routeQuery starts {}, after switchTab to tasks, handleTabChange uses query from route. But route mock is static. `routerMocks.replace` receives `{ query: { tab: 'tasks' } }`, even though route.query still {}. Good.

But in test 5 `?tab=members`, routeQuery set before mount. Component initTabFromQuery reads route.query tab. Good.

Need switchTab util using wrapper.findComponent({ name: 'ElTabs' }).vm.$emit('tab-change', name). In Element Plus, component name might be ElTabs? Existing test uses same. Should work.

Potential issue Element Plus tables teleport? Not teleport. Fine.

Need make sure spec passes lint: no unused imports. We'll import type ProjectDetail etc. Use them. import { ApiError, get } from client. Use both.

Need define raw helper for API responses. Since projects.ts normalizes unknown, get returns raw. We'll define:
function rawProject(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  const p = makeProject();
  return { ...p, ...overrides };
}
But makeProject returns typed ProjectDetail. We can use spread as record? Fine but spread typed object into Record<string, unknown> maybe. Better define raw object manually or use helper to convert.

However tests currently set vi.mocked(getProject).mockResolvedValue. New approach: mockImplementation on get. Need raw responses. Could avoid full integration and instead mock api/projects? But reviewer explicitly wants remove mock of api/projects. We can still mock api/projects? They said "改为 mock 底层 client 的 get 方法，或使用 vi.mock('../../api/client') 并让 projects.ts 真实执行." So yes do client mock.

Need handle `get` path matching. Current API paths:
getProject: `/projects/${encodeURIComponent(id)}` id '1' => `/projects/1`
listProjectTasks: `/projects/1/tasks`
listProjectStatusLogs: `/projects/1/status-logs`
listProjects maybe not used.

Mock implementation:
const rawProjectData = () => ({...});
const rawTaskData = () => ({...});
const rawStatusLogData = () => ({...});

beforeEach:
vi.mocked(get).mockImplementation(async (path) => {
  if (path.endsWith('/tasks')) return { items: [rawTask()] };
  if (path.endsWith('/status-logs')) return { items: [rawStatusLog()] }; // default maybe [] per tests? We can default statusLogs [].
  if (path.endsWith('/1')) return rawProject();
  return {};
});
But careful path '/projects/1/tasks' endsWith '/tasks' and '/projects/1/status-logs'. Good. The detail path '/projects/1' also may endWith '/1'.

But some tests need override e.g. statusLogs empty default. We'll set default status logs to [] to make tests pass for 1 etc. For test 13 set rawStatusLog.

Need raw project changes. We can store mutable projectOverrides in beforeEach? Use variables:

let projectResponse: Record<string, unknown>;
let taskResponse: { items: Array<Record<string, unknown>> };
let statusLogResponse: { items: Array<Record<string, unknown>> };

beforeEach:
projectResponse = { ...makeProject() };
taskResponse = { items: [makeRawTask()] };
statusLogResponse = { items: [] };
vi.mocked(get).mockImplementation(async (path: string) => {
  if (path.endsWith('/tasks')) return taskResponse;
  if (path.endsWith('/status-logs')) return statusLogResponse;
  return projectResponse;
});

Then in tests:
vi.mocked(get).mockRejectedValueOnce? But with mockImplementation, can't use mockRejectedValue. Instead set variable `projectError` or use mockImplementation that rejects based on a `failPaths` Set.

Simpler: use mockImplementation that consults `projectRejectError`, `tasksRejectError`, `statusLogsRejectError` variables. For most tests set default fulfillment. For error tests set relevant `projectRejectError = new ApiError(...)`. But if detail rejects and tasks/status not set, component only uses detail reason. Could also set all? Not necessary.

Variables:
let projectResponse: Record<string, unknown>;
let taskItems: Array<Record<string, unknown>>;
let statusLogItems: Array<Record<string, unknown>>;
let projectError: unknown = null;
let taskError: unknown = null;
let statusLogError: unknown = null;

beforeEach reset defaults:
projectResponse = rawProjectFrom(makeProject());
taskItems = [rawTaskFrom(makeTask())];
statusLogItems = [];
projectError = null; etc.
vi.mocked(get).mockImplementation(async (path: string) => {
  if (path.endsWith('/tasks')) {
    if (taskError) throw taskError;
    return { items: taskItems };
  }
  if (path.endsWith('/status-logs')) {
    if (statusLogError) throw statusLogError;
    return { items: statusLogItems };
  }
  if (projectError) throw projectError;
  return projectResponse;
});
Need ensure path type: get signature has path string. Good.

For tests with project status paused etc, set projectResponse = rawProjectFrom(makeProject({...})).
For show_points false, same.
For description '', projectResponse = rawProjectFrom(...).
For deliverables [] etc.

For test "404 显示项目不存在或无权查看": projectError = new ApiError, taskError/statusLogError maybe also set; component waits all settled and handles detail error. Since all promises still call get. It will see project reject; task reject; status reject. Fine. But if only projectError set and task fulfillment, still notFound set. Spec says getProject/tasks/statusLogs all reject. We can set allError. But not necessary. We'll set all three to same for exactness.

For test "其他错误显示 ElAlert": projectError=new ApiError 500, tasks/status maybe fulfill. Component sets error. Good.

For test "状态日志显示在概览页签底部": statusLogItems = [rawStatusLogFrom(makeStatusLog())].
For test "状态日志为空": statusLogItems = [] (default).
For "任务列表为空": taskItems = [].

Need raw conversion functions. We can avoid strict raw by defining:
function toRawProject(project: ProjectDetail): Record<string, unknown> {
  return {
    id: project.id,
    code: project.code,
    name: project.name,
    description: project.description,
    difficulty: project.difficulty,
    priority: project.priority,
    status: project.status,
    pm_id: project.pm_id,
    pm_name: project.pm_name,
    member_count: project.member_count,
    task_total: project.task_total,
    task_accepted: project.task_accepted,
    progress: project.progress,
    plan_start: project.plan_start,
    plan_end: project.plan_end,
    can_manage: project.can_manage,
    show_points: project.show_points,
    deliverables: project.deliverables,
    paused_at: project.paused_at,
    created_at: project.created_at,
    members: project.members,
  };
}
function toRawTask(task: ProjectTask): Record<string, unknown> { ... }
function toRawStatusLog(log: ProjectStatusLog): Record<string, unknown> { ... }

Types fine. Members can be typed objects.

Need maybe include `member_role` etc. Good.

Potential issue `get` mocked with `mockImplementation` returning raw object; projects.ts `asRecordList(response.items)` fine. For listProjectStatusLogs: response = { items: statusLogItems }. Good.

Test 1: assert wrapper.text contains 71%. Element Plus progress may render 71%. Good.

Potential issue test 2/3 with project.show_points false/true. projectResponse set accordingly. tasks default task fixed_points 20. `el-table` only renders column if show_points true. When false, table text not contain '20'. But the table text might include row title etc not fixed points. Good. We need ensure hidden column not rendered. Element Plus table v-if on el-table-column may not display. Fine.

Test 3 current implementation only displays fixed_points if show_points, and task data includes 20. Good.

Test 6: member role. current template shows ElTag "项目经理" and span "观察者". Good.

Test 8 paused date: formatDateOnly uses new Date('2025-02-01T00:00:00.000Z') with Asia/Shanghai. It yields 2025-02-01. Good.

Test 13 status logs timeline text. `wrapper.find('.project-status-log').text()` may include timestamp? `.project-status-log` is el-timeline-item class; text content might include timestamp and title/reason/actor. It should contain '进行中 → 已完成' and '项目完成'. Then separate `.status-log-actor`. Good.

Need handle `el-timeline-item` class. We set class="project-status-log". Fine.

Potential issue if `el-tabs` lazy renders? We use `v-if="activeTab === 'overview'"` in each pane. Element Plus tabs may keep non-active panes? Good. `switchTab` via vm.$emit tab-change; handleTabChange sets activeTab, then flush. Good.

Now component current load uses `Promise.allSettled` and error handling:
- if detail fulfilled, project assigned. If taskResult fulfilled tasks assigned; else tasks [] and error set.
- if statusLogResult fulfilled status logs; else [].
This means if tasks fail, error state shown, but project assigned. Template order has error before project, so no rendering. Good.

Reviewer P1 says "detail success but tasks failure error covers, maybe partial rendering" but template error first. Could simplify load to use separate local errors? But spec says details plus tasks and status logs parallel; if tasks fail, show error? In 5.8 initial spec uses Promise.all and any fail catch displays error. The current Promise.allSettled is more nuanced: status logs failure ignored; tasks failure error. Reviewer wants clear policy: detail failed error; tasks/status logs could local error/empty, not override main. But DoD says other errors show error. For tasks failure, what should UI do? Spec 5.8 says Promise.all any fail catch, error displayed. But reviewer suggests not cover main. We can improve: if detail succeeds but tasks fails, show tasks tab error or empty? However test doesn't cover. DoD 5.8 original says detail success but tasks failure "理论上不会，因为权限一致，显示错误态." So current error is aligned with spec. But reviewer says "不应覆盖主错误状态" maybe they want localized. We can adapt to not set `error` on task failure; instead keep project display and show task list empty with a local message? But spec 5.8 specifically says if detail success but task list fails, display error state. Need resolve. Reviewer P1 asks "明确各接口失败的 UI 策略". We can choose: detail failure -> full error; tasks failure -> full error (since key content unavailable) but still project assigned no rendering; status logs failure -> silent empty. This is current. To satisfy, maybe add comment and local task error variable. But test won't check. However reviewer may accept current with comment. But we can improve without breaking: make task failure set `tasksError` and display full error? Already full error. We can keep.

But potential real issue: If statusLog fails silently, `statusLogs=[]`; ok.

Now typecheck issues with paths fixed.

Need consider import of `ApiError` in component from '../../api/client'. In spec we mock client with actual ApiError. Component imports ApiError. In test environment, vi.mock('../../api/client') returns actual. Good.

Need ensure no unused `patch` import? In spec we don't import patch. We can return client actual with get only. No issue.

Let's write spec carefully with `vi.hoisted` routeMocks. Need `routerMocks.routeQuery` typed `Record<string, unknown>` but actual useRoute query type expects LocationQuery. Mock return type doesn't need exact. In component, route typing is from actual useRoute, but at runtime mock object. Typecheck of spec may complain? `vi.mock('vue-router', () => ({ useRoute: () => ({ params: { id: '1' }, query: routerMocks.routeQuery }), ... }))` no explicit type. It's fine.

But `route.query` in component when spreading may include non-object? Our query is object.

We need ensure in component `handleTabChange` uses `const query = { ...route.query }; delete query.tab;`. Type of query perhaps `LocationQuery` with optional values. Delete/assign fine.

Need see if `route.query` in mock has only tab. Since routerMocks.routeQuery is Record<string, unknown>, when component does `...route.query`, if tab undefined? Fine.

Now let's think if we need alter api/projects.ts. It imports get from './client'. Current listProjects returns ProjectSummary[] from response.items. That is existing behavior. Keep.

Potential issue: `get<ProjectDetail>` returns unknown cast; then normalize. Good.

Potential issue `toNumber` returns 0 for null, but listProjectTasks fixed_points uses toNullableNumber. Good.

Now spec imports `get` from mocked client; but `listProjectTasks` in projects.ts calls `get<{ items: unknown }>`. Since mocked get returns raw response. Good.

Need define `projectResponse` with rawProject values. But `get` mock returns `projectResponse` for any non-tasks/status path. It may return projectResponse for listProjects if ever called, but not used. Fine.

Potential issue path.endsWith('/1')? We use generic else return projectResponse. If path is `/projects/1/other` could get project, not issue.

Need implement `rawTaskFrom` etc.

Let's craft full spec. Use `VueWrapper` from test-utils?

```
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
import ElementPlus from 'element-plus';
import ProjectDetailView from './ProjectDetailView.vue';
import { ApiError, get } from '../../api/client';
import type { ProjectDetail, ProjectStatusLog, ProjectTask } from '../../api/projects';
```

We don't import api functions because we let component call real API module. But we import types only. Since we don't mock projects.

`vi.mock('../../api/client', async (importOriginal) => { const actual = await importOriginal<typeof import('../../api/client')>(); return { ...actual, get: vi.fn() }; });`

Then `const mockedGet = vi.mocked(get);`.

But note `vi.mock` factory can't reference top-level variables unless vi.hoisted. It references `vi` only. Fine.

Route mock:
```
const routerMocks = vi.hoisted(() => ({
  replace: vi.fn(),
  push: vi.fn(),
  routeQuery: {} as Record<string, unknown>,
}));
```

Mount wrappers type: `const mountedWrappers: VueWrapper[] = [];` Need generic? `VueWrapper<any>` maybe avoid any? We can use `ReturnType<typeof mount>[]` as before; but imported VueWrapper has generics and `VueWrapper<any>` uses any, which violates? It's type any in code? Root says no any. Avoid. Existing `ReturnType<typeof mount>[]` does not use any. Use that. `const mountedWrappers: ReturnType<typeof mount>[] = [];`. That should be acceptable. In switchTab parameter type same.

Now helper functions raw:
```
function rawProject(project: ProjectDetail): Record<string, unknown> {
  return { ...project };
}
```
Does spread typed object into `Record<string, unknown>` work? Yes. We can just `return { ...project }` but TypeScript may allow. That will include all keys with exact values. Good.

For rawTask/status log same.

Variables:
```
let projectResponse: Record<string, unknown>;
let taskItems: Array<Record<string, unknown>>;
let statusLogItems: Array<Record<string, unknown>>;
let projectError: unknown;
let taskError: unknown;
let statusLogError: unknown;
```

BeforeEach:
```
projectResponse = { ...makeProject() };
taskItems = [{ ...makeTask() }];
statusLogItems = [];
projectError = null;
taskError = null;
statusLogError = null;
mockedGet.mockImplementation(async (path: string) => {
  if (path.endsWith('/tasks')) {
    if (taskError) throw taskError;
    return { items: taskItems };
  }
  if (path.endsWith('/status-logs')) {
    if (statusLogError) throw statusLogError;
    return { items: statusLogItems };
  }
  if (projectError) throw projectError;
  return projectResponse;
});
```
Need mockReset? `vi.clearAllMocks()` clears calls but doesn't reset implementations? It does `mockClear` but not reset implementation. We set implementation in beforeEach, so fine. It also doesn't clear throw variables maybe default.

Could use `mockedGet.mockReset()` in beforeEach before setting. Do that.
```
mockedGet.mockReset();
```
Then set implementation.

Now tests:

1. mount, flush, assert text. The API response raw project from makeProject. status logs [], tasks default. Should pass.

2. show_points false:
```
projectResponse = { ...makeProject({ show_points: false }) };
...
expect(tableText).not.toContain('积分'); expect(tableText).not.toContain('20');
```
Could table text include "20" maybe from member count? task table only tasks, no member count, but there might be progress 50? no 20. Good.

3. show_points true:
`projectResponse = { ...makeProject({ show_points: true }) }` (same default but set). Assert contains.

4. 404:
Set errors:
```
projectError = new ApiError({ code:'NOT_FOUND', ...});
taskError = projectError;
statusLogError = projectError;
```
Mount flush. Assert.

5. ?tab=members: set routerMocks.routeQuery = { tab: 'members' }; mount; active tab. Should display member table. Good. But note because component's `load` maybe not done? flush.

6. observer/PM: mount, default overview. switchTab members. Assert.

7. deliverables empty: set projectResponse = { ...makeProject({ deliverables: [] }) }. Assert.

8. paused: set paused.

9. description empty.

10. tasks empty: `taskItems = [];` mount, switch tasks. Assert `.project-task-empty` exists text.

11. switch updates query: default project. mount, switch tasks. assert routerMocks.replace called with `{ query: { tab: 'tasks' } }`. Our handleTabChange builds `{ ...route.query }` where route query is {}; deletes tab? For value tasks, else query.tab = value. So yes.

12. other error: set projectError 500. mount. assert.

13. status logs: `statusLogItems = [{ ...makeStatusLog() }]`. mount. assert.

14. status logs empty: default already empty. mount. assert.

Need ensure tests not polluted by previous mount wrappers unmounted afterEach. Good.

Potential issue `flushPromises` from test-utils, but API calls in onMounted, and get mock returns promises; flushPromises may resolve. Good.

Potential issue with `el-tabs` and `el-table` render in jsdom with ElementPlus plugin. Fine.

Now component. We'll provide full file but with modifications:
- handleTabChange query deletion.
- maybe add comments for load policy. Could keep Current.

Need ensure no `any` in component. It doesn't use any. Good.

Could we improve load to address P1 by not setting error for task failure? We can decide. Let's read spec DoD: "其他错误显示 el-alert「加载失败」+ 后端 message +「重试」按钮." That refers detail error? "加载逻辑 Promise.all any fail catch" Actually spec 5.8 says `Promise.all` any fail catch; if detail 404 but tasks also 404 show once; if detail success but task fail show error. So current matches. We'll keep.

But reviewer asks "应明确各接口失败 UI 策略". We can add comment in code:
```
  // 详情失败：整页错误或 404；任务失败：整页错误（关键内容不可用）；
  // 状态日志失败：仅空态，不影响主内容。
```
This addresses concern.

Could adjust load to use `Promise.allSettled` as current. Fine.

Need ensure `formatDateOnly` with `value` string from `paused_at` possibly date string. Good.

Now handle query deletion with route query. Implementation:
```
function handleTabChange(name: string | number): void {
  const value = String(name);
  if (value !== 'overview' && value !== 'tasks' && value !== 'members') {
    return;
  }
  activeTab.value = value;
  const query = { ...route.query };
  if (value === 'overview') {
    delete query.tab;
  } else {
    query.tab = value;
  }
  void router.replace({ query });
}
```
Type: `query` is `LocationQuery`. Delete works. `query.tab = value` may type error because LocationQuery index signature values are `LocationQueryValue | LocationQueryValue[]`; value string okay? Actually location query value type maybe `LocationQueryValue | LocationQueryValue[]`. String is LocationQueryValue (string | null). Ok.

Potential issue `delete query.tab` won't fail.

Now concerns in meta:
- Frontend lacks Clock; existing pages use new Date with Intl Asia/Shanghai, kept consistent.
- Status maps duplicated in component because shared doesn't export UI label maps (only enums maybe) but allowed files restrict; future centralize.
- Test mocks low-level client get, not projects module, to test real API normalization.

Need mention status `ProjectStatus` type mapping as import? Not needed.

Now ensure API file maybe need no changes. But current file's `listProjects` returns `ProjectSummary[]`, while spec 3.13 expected list maybe `{ items }`. Do not change. Good.

Potential issue in spec `vi.mock('../../api/client')` returns actual `ApiError`. But `projects.ts` imports from './client' (relative). Vitest module id matching by resolved path should work. Good.

Need ensure TS in spec no unused `ApiError`? Used.

Now output JSON plus files. Must only output allowed three files. Provide full contents.

Let's craft final.

</details>

{"status":"DONE_WITH_CONCERNS","files":["apps/web/src/views/projects/ProjectDetailView.vue","apps/web/src/views/projects/ProjectDetailView.spec.ts","apps/web/src/api/projects.ts"],"needs":[],"concerns":["前端没有可注入的 Clock；本页时间格式化沿用现有 SupportDetailView/TaskDetailView 的 new Date + Intl Asia/Shanghai 写法，未引入自建时钟。","项目状态/任务状态中文映射在组件内照抄一份，packages/shared 目前未导出 UI 文案映射；且本任务只允许写这三个文件，未做跨文件抽取。","测试改为 mock 底层 client.get，让 api/projects.ts 真实执行，以覆盖数字归一化与错误分支。","api/projects.ts 保持现有导出行为不变，仅追加/保留 listProjectTasks、listProjectStatusLogs 及类型。"],"self_review":"已修复 spec 相对路径为 ../../api，移除对 api/projects 模块的 mock，改为统一 mock ../../api/client 的 get；handleTabChange 改用 delete 移除 overview 的 tab 参数；保留规格要求的加载态、404、错误态、任务/成员/积分列、状态日志与 14 个测试用例。未改禁止文件，未用 any/@ts-ignore/v-html，颜色间距均使用 CSS 变量。"}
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
  const query = { ...route.query };
  if (value === 'overview') {
    delete query.tab;
  } else {
    query.tab = value;
  }
  void router.replace({ query });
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

  // 详情失败：整页错误或 404；任务失败：整页错误（关键内容不可用）；
  // 状态日志失败：仅空态，不影响主内容。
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
import { ApiError, get } from '../../api/client';
import type {
  ProjectDetail,
  ProjectStatusLog,
  ProjectTask,
} from '../../api/projects';

const routerMocks = vi.hoisted(() => ({
  replace: vi.fn(),
  push: vi.fn(),
  routeQuery: {} as Record<string, unknown>,
}));

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { id: '1' }, query: routerMocks.routeQuery }),
  useRouter: () => ({ replace: routerMocks.replace, push: routerMocks.push }),
}));

vi.mock('../../api/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/client')>();
  return {
    ...actual,
    get: vi.fn(),
  };
});

const mockedGet = vi.mocked(get);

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
let projectResponse: Record<string, unknown>;
let taskItems: Array<Record<string, unknown>>;
let statusLogItems: Array<Record<string, unknown>>;
let projectError: unknown;
let taskError: unknown;
let statusLogError: unknown;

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

  projectResponse = { ...makeProject() };
  taskItems = [{ ...makeTask() }];
  statusLogItems = [];
  projectError = null;
  taskError = null;
  statusLogError = null;

  mockedGet.mockReset();
  mockedGet.mockImplementation(async (path: string) => {
    if (path.endsWith('/tasks')) {
      if (taskError) throw taskError;
      return { items: taskItems };
    }
    if (path.endsWith('/status-logs')) {
      if (statusLogError) throw statusLogError;
      return { items: statusLogItems };
    }
    if (projectError) throw projectError;
    return projectResponse;
  });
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
    projectResponse = { ...makeProject({ show_points: false }) };
    const wrapper = mountView();
    await flushPromises();
    await switchTab(wrapper, 'tasks');

    const tableText = wrapper.find('.project-task-table').text();
    expect(tableText).not.toContain('积分');
    expect(tableText).not.toContain('20');
  });

  it('show_points=true 时任务页签有积分列', async () => {
    projectResponse = { ...makeProject({ show_points: true }) };
    const wrapper = mountView();
    await flushPromises();
    await switchTab(wrapper, 'tasks');

    const tableText = wrapper.find('.project-task-table').text();
    expect(tableText).toContain('积分');
    expect(tableText).toContain('20');
  });

  it('404 显示项目不存在或无权查看', async () => {
    const notFoundError = new ApiError({
      code: 'NOT_FOUND',
      message: '项目不存在',
      status: 404,
    });
    projectError = notFoundError;
    taskError = notFoundError;
    statusLogError = notFoundError;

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
    projectResponse = { ...makeProject({ deliverables: [] }) };
    const wrapper = mountView();
    await flushPromises();

    expect(wrapper.text()).toContain('未设置交付物');
  });

  it('paused 项目显示暂停提示', async () => {
    projectResponse = {
      ...makeProject({
        status: 'paused',
        paused_at: '2025-02-01T00:00:00.000Z',
      }),
    };
    const wrapper = mountView();
    await flushPromises();

    expect(wrapper.text()).toContain('项目已暂停（暂停于 2025-02-01）');
  });

  it('描述为空显示暂无描述', async () => {
    projectResponse = { ...makeProject({ description: '' }) };
    const wrapper = mountView();
    await flushPromises();

    expect(wrapper.text()).toContain('暂无描述');
  });

  it('任务列表为空显示项目下还没有任务', async () => {
    taskItems = [];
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
    projectError = new ApiError({
      code: 'INTERNAL_ERROR',
      message: '服务器内部错误',
      status: 500,
    });
    const wrapper = mountView();
    await flushPromises();

    expect(wrapper.text()).toContain('加载失败');
    expect(wrapper.text()).toContain('服务器内部错误');
    expect(wrapper.text()).toContain('重试');
  });

  it('状态日志显示在概览页签底部', async () => {
    statusLogItems = [{ ...makeStatusLog() }];
    const wrapper = mountView();
    await flushPromises();

    const logText = wrapper.find('.project-status-log').text();
    expect(logText).toContain('进行中 → 已完成');
    expect(logText).toContain('项目完成');
    expect(wrapper.find('.status-log-actor').text()).toContain('张三');
  });

  it('状态日志为空显示暂无状态变更记录', async () => {
    statusLogItems = [];
    const wrapper = mountView();
    await flushPromises();

    expect(wrapper.text()).toContain('暂无状态变更记录');
  });
});
<<<END>>>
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