# PRJ-06A 第 0 轮 frontend 原始回复（2026-12-16 03:51:42 北京时间）

<details><summary>思考过程</summary>

We need produce files. Need inspect task. We cannot read docs/runs etc. We have given large context. Need implement PRJ-06A exactly. Need obey. Output only meta JSON then file blocks. Need write in allowed paths. pnpm-lock is forbidden to output, though in allowed writing range says pnpm-lock.yaml? Task says "由流水线自动生成，绝对不要输出 ... pnpm-lock.yaml" so no lock. Need modify package.json dependency frappe-gantt 1.4.0. Need create files.

Need think through current code signatures, actual project. We have ProjectDetailView.vue with activeTab type currently 'overview' | 'tasks' | 'members'. Need add 'gantt'. Need support ?tab=gantt. Existing initTabFromQuery only accepts tasks/members else overview. Modify to include gantt. handleTabChange allow gantt. Add import ProjectGantt. Add el-tab-pane label 甘特 name gantt with ProjectGantt props. Note spec uses `:can-manage="detail?.can_manage ?? false"` but actual variable is project, so use `project?.can_manage ?? false` and `project?.status ?? ''`. Need consider activeTab condition: existing tab panes have `<div v-if="activeTab === 'overview'">` inside each pane. They likely use el-tabs keep-alive? We should add ProjectGantt maybe v-if activeTab === 'gantt'? Spec snippet just component. Existing pattern includes v-if for tab panels. To align, wrap with div? The el-tab-pane content maybe lazy rendering. ProjectGantt should mount only when active? Tests likely switchTab to gantt and assert. Existing specs may mount ProjectDetailView and mock get etc. But adding import ProjectGantt will cause ProjectGantt imports frappe-gantt and CSS. Existing ProjectDetailView.spec will mount ProjectDetailView; since gantt pane not active initially, but component maybe imported and if v-if false not rendered. However import of CSS in ProjectGantt might be issue in vitest? Should be fine Vite handles CSS. But ProjectDetailView.spec does not mock `../../api/projects` getProjectGantt; ProjectGantt only mounts when tab gantt active. Existing tests switch to tasks/members. Fine. But if el-tabs renders all panes maybe ProjectGantt mounted anyway? Element Plus tabs lazy by default? It may render all pane content? In Vue, `el-tab-pane` uses v-show? Actually Element Plus tabs renders all panes with v-show, so component ProjectGantt mounted immediately, causing onMounted load and could make get requests. Existing ProjectDetailView.spec mocks `get` with paths. It sees path '/projects/1/gantt'? It doesn't end with /tasks or status-logs, so falls through projectError? Could issue. But if we wrap with v-if activeTab==='gantt' then not mounted initially. Need do that to prevent impacting existing tests and efficient. Existing tab panes use `v-if` inside each pane. So use `<div v-if="activeTab === 'gantt'" class="project-tab-panel">` wrapping ProjectGantt. But spec says ProjectDetailView only add tab. Fine.

Need implement type definitions. But frappe-gantt 1.4.0 actual API? The task spec provides minimal d.ts. Need perhaps actual package's exports. We don't have node_modules. Use spec: `import Gantt from 'frappe-gantt'`; CSS `import 'frappe-gantt/dist/frappe-gantt.css'`. But actual 1.4.0? Let's recall frappe-gantt package version. v0.6.1 etc? 1.0? It might export default class Gantt. CSS path: `dist/frappe-gantt.css` likely. Need d.ts declare module. Could `FrappeGanttOptions` maybe `on_click` etc. Actual options include `on_click`, `on_date_change`, `custom_popup_html`, `popup`. Should use `custom_popup_html` as spec. Need view modes 'Day'|'Week'|'Month'. Need `change_view_mode(mode)`.

Potential issue ESM import: Some frappe-gantt package maybe default export. We'll trust.

Need implement `gantt-mapping.ts`. Must import type `ProjectGanttTask` from '../../api/projects'? Wait file located `apps/web/src/views/projects/gantt-mapping.ts`, import `../../api/projects` goes from views/projects -> api? `../../api/projects` resolves to `apps/web/src/api/projects` yes. We'll do type import. But api/projects currently doesn't export `ProjectGanttTask`; we'll add. Circular? api/projects doesn't import gantt-mapping. Fine.

Need define GanttTask, UnscheduledTask, GanttMappingResult. toGanttTasks(rows, today): GanttMappingResult. Need mapping rules. Need edge date null/undefined. We'll define `hasDate` function to handle null undefined/''. type ProjectGanttTask start_date:string due_date:string per API, but can be empty. Use `if (!row.start_date || !row.due_date) unscheduled`.

Dependencies: need build id set of scheduled tasks. The rule says "当前可排期任务（即 tasks 中已通过日期检查的任务）的 id 集合". How compute? We can first filter scheduled rows, then map with scheduled IDs. Need preserve order of input tasks. Use two pass. Need progress: accepted/closed => 100 else Number(row.progress) || 0. Maybe progress integer 0-100; Number. custom_class priority:
1 accepted/closed -> done
2 blocked -> blocked (must before overdue)
3 status not accepted/closed and due_date < today -> overdue
4 else normal.
Note blocked should be before overdue; spec says blocked优先于overdue. But after accepted? accepted/closed first. Good.

name = `${row.title}（${row.owner_name}）`. If owner_name empty still format. id String(row.id). If id could null? type number. Fine.

escapeHtml exact. Need no any.

Need tests. gantt-mapping.spec with 10 tests. Need use ProjectGanttTask type. Need construct rows. Test `escapeHtml` including `'`. JS string careful. We'll write.

Need ProjectGantt.vue. Must import CSS. Type d.ts. Need `onMounted, onBeforeUnmount, ref, nextTick` from vue. `useRouter` from vue-router. `ElRadioGroup`? In template use el-radio-group. Element Plus registered. Need `ElRadioButton`? template el-radio-button. Use `@change="handleViewModeChange"` with `v-model="viewMode"`. In Element Plus radio group, change handler argument is value. Spec uses function handleViewModeChange(mode: 'Day'|'Week'|'Month'). Fine. But v-model + @change works. However Element Plus `el-radio-button` in version 2.14 uses `value` prop, not label? In recent Element Plus, `label` deprecated but value supported? They gave snippet: `<el-radio-button value="Day">日</el-radio-button>`. Fine.

Need mock router. `router.push` async, use void. Could use `const router = useRouter()`. Tests mock vue-router useRoute/useRouter.

Need `todayString()` local date. Hard rule says business time through Clock? That's backend rule? Task says "时间一律注入 Clock" but web? This frontend spec explicitly says todayString local date. But system prefix says "业务代码不得直接 new Date()/Date.now()" that's root rule? It says under #4 给 DeepSeek hard rules 5: 业务代码不得直接 new Date()... 一律通过 Clock. But in frontend there is no Clock provided? The task explicitly says todayString local date and spec. However root rule says "业务代码不得直接 new Date() / Date.now()，一律通过 Clock". But "apps/web" maybe no Clock. Yet task says "时间一律注入 Clock（apps/api/src/common/clock，见签名清单）；不要自建时钟类，不要 new Date()/Date.now()." That's under task context. Wait at top of task: "- 时间一律注入 Clock（apps/api/src/common/clock，见签名清单）；不要自建时钟类，不要 new Date()/Date.now()。" But that's for API projects? We are frontend. Actually signature list has apps/api/src/common/clock omitted? Need check: It says imports from @rdw/shared only. But task specific says time use Clock (apps/api/src/common/clock). That seems backend. However our frontend spec explicitly demands todayString uses new Date local. Conflict. Which rule precedence? The task D? "严格按 docs/specs/PRJ-06A.md 实现" and spec 5.2 says precise `todayString()` with new Date local. But root hard rule says no new Date. Maybe the `不要 new Date()` applies to API code? It is in global hard rules under DeepSeek but frontend cannot import API Clock. The task says "时间一律注入 Clock (apps/api/src/common/clock...)" maybe generic prompt copied from backend tasks? It says "从 @rdw/shared 只能 import ... 时间一律注入 Clock（apps/api/src/common/clock...）". We can't import API internal from web because cross-app forbidden. No Clock available. Spec explicitly instructs new Date. Need follow task spec more specific? The user says "硬规则" includes "业务代码不得直接 `new Date()`". Could not use new Date. But then how to get today? We can compute from injected `today`? The spec says today injection for mapping function; component calls todayString. Maybe use `new Date()` unavoidable? There is no shared clock. Could use `dayjs()`? Is dayjs direct? `dayjs` is dependency, but using dayjs internally uses current Date. Still not direct new Date? It calls current date. But spec says todayString by local date. Could use `new Date()` as given. The system instruction says hard rule. We should perhaps add a small function using `new Date()` despite conflict? Could mark concern? But output must adhere. Since spec explicitly "todayString() 必须按本地日期拼 YYYY-MM-DD，不得用 toISOString" and "不得 new Date" might refer backend. I'll follow spec and use new Date, but could use `new Date()` and mention in concerns. However if reviewer checks no new Date? Hmm.

Alternative: Define `todayString(now: Date = new Date())`? Still new Date in component. Tests can call? No.

Could use browser `new Intl.DateTimeFormat` but requires Date. Could use `new Date()` as spec.

Need `messageOf` function uses `ApiError` from '../../api/client'. Need import. Good.

Need component `load` called on mounted, maybe when projectId changes? Not required. But if component v-if remount okay.

Need renderGantt. Type issue: tasks mapped `GanttTask[]` but Gantt constructor expects `FrappeGanttTask[]`. Our GanttTask and FrappeGanttTask structurally same (all required?) d.ts defines id/name/start/end/progress required, dependencies/custom_class optional. Our GanttTask has id/name/start/end/progress/dependencies/custom_class required. Compatible (required assignable to optional? Wait TypeScript: target type optional property means source with required property yes okay). `Gantt` constructor d.ts tasks: FrappeGanttTask[]. Passing GanttTask[] should be accepted because elements have required properties and extra? They have same properties; `dependencies: string` assignable to `dependencies?: string`. Yes. `custom_class`. Fine.

Need `custom_popup_html` callback. It returns HTML string. Spec says use `` `<div>${escapeHtml(task.name)}</div>${lagText}``. `lagText` includes only number, safe. But `row?.predecessor_lag_days` number. Need maybe `task.name` could already include owner name. Escape. Good.

Need `rawTasks` ref. `find` with String(r.id) === task.id. Good.

Need `destroyGantt` set ganttInstance null and clear innerHTML of ganttEl. But hard rule says no innerHTML? Actually "不使用 v-html/innerHTML" in frontend rules says "不能出现 v-html / innerHTML". We are planning `ganttEl.value.innerHTML = ''`. That violates rule. Need avoid innerHTML? Spec says `onBeforeUnmount 清理容器 DOM，避免内存泄漏` and 5.2 `destroyGantt()` uses `ganttEl.value.innerHTML = '';`. But root rule forbids innerHTML. Conflict. Maybe frappe-gantt manipulates itself; clearing via innerHTML is okay? The rule says "不使用 v-html/innerHTML" likely for untrusted content. Clearing with `''` is safe but still uses innerHTML. The task specifically writes innerHTML. Need follow spec? We can use DOM replaceChildren() instead of innerHTML. This avoids innerHTML and still clears container. Better. `ganttEl.value.replaceChildren();` is allowed. Use that. But if Gantt creates child nodes, replaceChildren clears. Good. It changes code but functional. Need mention? Fine.

Need d.ts. We need include CSS module declaration? `import 'frappe-gantt/dist/frappe-gantt.css';` TypeScript may fail because no declaration for CSS? Usually Vite `env.d.ts` includes `*.css` maybe. Existing project probably has. But we don't see. Could add `declare module 'frappe-gantt/dist/frappe-gantt.css';` to our d.ts? Type declarations can have ambient module. But TypeScript may resolve. We should include it maybe. However adding bare module declaration for CSS is harmless. But our d.ts file only declared module 'frappe-gantt'; TypeScript may complain "Invalid module name in augmentation" no. Could include. But if project already declares `*.css`, duplicate? Usually `declare module '*.css'` maybe in env, not conflict. Fine. But `frappe-gantt.d.ts` is in `src/types` maybe global. We'll include only frappe-gantt module. CSS imports are handled by Vite; typecheck might already have `vite/client` types. We assume.

Need ProjectGantt.spec. Must mock `frappe-gantt` and API. Need test. We need ensure component load asynchronous. Since `vi.mock('frappe-gantt', () => ({ default: vi.fn(...) }))`, we need capture constructor calls. `const GanttMock = vi.mocked(Gantt)`. But imported Gantt from 'frappe-gantt' in test after vi.mock? Need import Gantt from 'frappe-gantt'. But if default class mock. In tests, can `import Gantt from 'frappe-gantt'; const GanttMock = vi.mocked(Gantt);`. But `vi.mocked(Gantt)` may issue because Gantt is class? It is `Mock`. Could cast. Better use `vi.mocked(Gantt)`. Types? We can avoid by not importing, use `vi.mocked(Gantt)`. But need type. Could do:
```
import Gantt from 'frappe-gantt';

const mockedGantt = vi.mocked(Gantt);
```
Will be okay maybe. Then `mockedGantt.mock.results[0].value` etc.

Need mock router. Use vi.hoisted? projectDetail spec uses. Simpler:
```
const pushMock = vi.fn();
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: pushMock }),
}));
```
But `pushMock` defined before vi.mock? vi.mock is hoisted, so cannot reference top-level pushMock unless vi.hoisted. Use `vi.hoisted`. Need import useRouter? Component only uses useRouter. Test doesn't import useRoute. Good. Use:
```
const routerMocks = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock('vue-router', () => ({ useRouter: () => ({ push: routerMocks.push }) }));
```
Then test.

Need mock API `getProjectGantt` from '../../api/projects'. `vi.mock('../../api/projects', () => ({ getProjectGantt: vi.fn() }))`. Then import `{ getProjectGantt }` and `vi.mocked(getProjectGantt)`. Good.

Need data factory. `ProjectGanttTask` type imported maybe from api. But if we mock entire module, importing type is fine? Vitest transforms. Use `import type { ProjectGanttTask } from '../../api/projects';` type only erased. Good.

Need mount with ElementPlus. But component uses frappe-gantt CSS import, maybe okay. In test, Gantt mock returns object with change_view_mode. Need `new Gantt(...)` called. We need flushPromises, nextTick maybe. After load, `await flushPromises(); await nextTick();` maybe `renderGantt` calls nextTick. Actually load awaits nextTick before render, then render. We'll `await flushPromises(); await nextTick();` maybe enough.

Need inspect constructor options to get on_click. `mockedGantt.mock.calls[0]` returns [element, tasks, options]. We can extract. In test click, call options.on_click with task. Need construct task object compatible. The on_click type expects FrappeGanttTask. We can pass `{ id: '100', name: '任务A（张三）', start: '2025-01-01', end: '2025-01-02', progress: 0 }` maybe.

Need test "加载成功后创建 Gantt，传入 tasks 数量正确、readonly=true". We can assert calls length 1, tasks length 2, options readonly true, view_mode 'Day', maybe language 'zh'. The spec says assert readonly true, tasks length. Good.

Test "空数据显示 ElEmpty 且不创建 Gantt": getProjectGantt returns tasks [] and project object. Mount. Need maybe `ganttEl` exists but tasks 0 no instance. Assert ElEmpty description. `wrapper.find('.el-empty').exists()` maybe. `wrapper.text()` contains '暂无可排期的任务'. Good.

Test "切换视图调用 change_view_mode": `mockResolvedValue` one task. Mount, flush. Find radio-button? Element Plus radio-button. Could find by text '周' and trigger click. In Element Plus, radio-button input? Use `wrapper.findAll('.el-radio-button')`, find text, trigger('click'). However actual component might use label? We can find input? We render `<el-radio-button value="Week">周</el-radio-button>`. In DOM, label with class el-radio-button, input value? Trigger click on label. `const week = wrapper.findAll('.el-radio-button').find(item => item.text() === '周'); await week.trigger('click');` Then expect change_view_mode called with 'Week'. But need know `change_view_mode` from first instance. We can store `const instance = vi.mocked(Gantt).mock.results[0].value`; cast? Could define type. Since vi.fn mock implementation returns object. `const instance = mockedGantt.mock.results[0].value as { change_view_mode: ReturnType<typeof vi.fn> };` But `ReturnType<typeof vi.fn>` no. Better define interface:
```
interface GanttInstanceMock { change_view_mode: ReturnType<typeof vi.fn>; }
```
But ReturnType of vi.fn maybe Mock. `type MockFn = ReturnType<typeof vi.fn>;`. Then `const instance = mockedGantt.mock.results[0].value as { change_view_mode: MockFn };` Then expect(instance.change_view_mode).toHaveBeenCalledWith('Week'). But due to vi.clearAllMocks, mock results may be cleared? vi.clearAllMocks does not clear mock.results? It clears calls and instances? Actually `mockClear` clears calls/instances/results. `clearAllMocks` calls mockClear on all mocks, so results also cleared. But we call within each test after response. Need not call after clear? In each test, after mount, results available. Fine.

Better setup beforeEach sets `vi.clearAllMocks(); mockedGetProjectGantt.mockReset()` etc. `mockReset` removes implementation, we then set. Good.

Need `Gantt` mock implementation. `vi.mock('frappe-gantt', () => ({ default: vi.fn().mockImplementation(() => ({ change_view_mode: vi.fn() })) }));`. Since vi.mock is hoisted. But `vi` inside factory available? Yes. Need not use imported vi; Vitest allows vi in factory. In tests, `mockedGantt`. But because the factory creates new vi.fn at import time. We can access `mockedGantt.mock.results[0].value`. `mockReset` will wipe implementation? `mockReset` on Gantt will reset implementation to undefined? Since vi.fn created with `.mockImplementation` inside factory. But `mockReset` removes implementation and results. We need restore implementation in beforeEach maybe. But if we call `mockReset` on Gantt and then not reimplement, new Gantt(...) returns undefined. In beforeEach, we can set `mockedGantt.mockImplementation(() => ({ change_view_mode: vi.fn() }));` after reset. But careful if using `vi.clearAllMocks()` not `mockReset` maybe clearer. `vi.clearAllMocks()` clears calls but not implementation. Good. For getProjectGantt, use `mockedGetProjectGantt.mockReset()` and set mockResolvedValue each test. So Gantt implementation persists. Use `vi.clearAllMocks();` clears all calls and results? Does it clear mock.calls but not implementation? yes. It calls mockClear. Results cleared. Fine. Need getProjectGantt mockReset.

But `vi.clearAllMocks()` also clears Gantt calls before each. Good. After mount, results exist.

Test "加载失败显示 ElAlert 错误信息": mockRejectedValue(new ApiError(...)). Need import ApiError from '../../api/client'? We can create Error with message? `messageOf` checks `cause instanceof ApiError`; if not instance, fallback. If we mock reject `new ApiError` from client, need import. But API module mocked? We mock projects only, not client. Import ApiError. Good. Then assert wrapper.text() contains message. The component's error in el-alert title maybe `:title="error"`; in template spec `ElAlert type="error" :title="error"` with default button. We'll implement exactly: title error, default slot retry. Then text includes message.

Need test "点击任务条跳转 /tasks/:id": get options on_click. Need define typed options from mock.calls[0][2]. We can use unknown. Type GanttOptions from our d.ts? Could import type `{ FrappeGanttOptions }` from 'frappe-gantt' but tests not. Simpler:
```
const args = mockedGantt.mock.calls[0];
const options = args[2] as { on_click?: (task: { id:string }) => void };
expect(options.on_click).toBeTypeOf('function');
options.on_click?.({ id: '100' } as never?); 
```
Avoid any. Could define local `interface GanttClickTask { id: string }`. But function type expects FrappeGanttTask, which we can satisfy with minimal? Need assert callback type. Type assertion to our options type is okay? "大范围断言" avoided. Could import type `FrappeGanttOptions` from 'frappe-gantt'. But because module is mocked, type import is fine. Use:
```
import type { FrappeGanttOptions, FrappeGanttTask } from 'frappe-gantt';
...
const options = mockedGantt.mock.calls[0]?.[2] as FrappeGanttOptions | undefined;
```
This is a type assertion due to unknown, okay. Then `const task: FrappeGanttTask = {...}`; call options.on_click?.(task). Good.

Need ensure `Gantt` import type doesn't conflict with mock. We can `import Gantt from 'frappe-gantt'; import type {...}` in same file? Vitest allows. Good.

Need api/projects.ts addition. Need add interfaces and function. Should normalize? Existing API functions often normalize raw unknown, but spec says new function just `return get<ProjectGanttResponse>(...)`. However existing code style normalizes. Spec 4.2 explicitly says implementation in spec just return get. But D says no modifying existing. We need just append. But if we just append without normalization, type assertion in get returns data as typed. Fine. But root frontend rule "外部未知数据用 unknown 并校验". The API layer `get<T>` currently casts response json as T without validation. Existing api/projects.ts normalizes project functions to be safe. We should follow existing style? New function spec says just return get. But for consistency and safety, we could add normalize functions for ProjectGanttResponse. However task says "只追加 `getProjectGantt` 与类型" and "不要做任务卡以外功能". We can implement with normalization to satisfy external unknown data rule. But spec section 4.2 says exact implementation maybe simple. It says "实现（写手按现有 api/projects.ts 风格写，只追加）" and then shows simple. Existing style normalizes. Hmm.

We need avoid changing existing. We can append:
```
export interface ProjectGanttTask {...}
export interface ProjectGanttResponse {...}
function normalizeProjectGanttTask(row: Record<string, unknown>): ProjectGanttTask {...}
function normalizeProjectGanttResponse(row: Record<string, unknown>): ProjectGanttResponse {...}
export async function getProjectGantt(...)
```
But spec may expect function only. Tests maybe mock `getProjectGantt` from module. If we add normalizers, response data must be object; fine. But if test mocks getProjectGantt, doesn't test actual. Typecheck okay. Existing project API has `toNumber`, `toNullableNumber`, etc available in same file. We can reuse. For `predecessor_task_id`, `toNullableNumber`. `predecessor_lag_days`, `toNumber`. `progress`, `toNumber`. `start_date`, `due_date`, `toText`. `owner_name`, `toText`. `project` object normalization. This is more code but consistent. However task DoD says "追加 getProjectGantt 函数与 ProjectGanttTask、ProjectGanttResponse 类型，已有内容不变。". Fine.

Could just append interfaces + simple function. Need typecheck no issue. The request `get<ProjectGanttResponse>` returns `Promise<ProjectGanttResponse>`; external data not validated, but existing `request` casts. The plan suggests validation for API maybe not strictly enforced. To minimize risk, perhaps simple function as spec. But ProjectGantt component relies on response tasks fields. If backend returns shape, okay. Tests don't check actual API. I'll use simple function because spec explicitly and less code. But root rule "外部未知数据用 unknown 并校验" might be flagged? The existing client is the only HTTP. The API module could normalize. Let's decide: We can normalize to be safe and still "只追加". But we need define types then function. Does adding normalizers count extra? Not beyond function types. Fine. I'll normalize. Need import get already. Use `get` returns unknown? Currently `get<ProjectGanttResponse>` returns typed; if we want normalize, use `get<unknown>`? Existing style uses `get<{items: ProjectSummary[]}>` and then normalizes from asRecord(item). They trust response item. For `getProjectGantt`, we can `const row = await get<unknown>(...); return normalizeProjectGanttResponse(asRecord(row));` but `get<unknown>` returns unknown. But request returns data as unknown then cast. Good. Need `asRecord` exists. We'll use:
```
export async function getProjectGantt(projectId: string | number): Promise<ProjectGanttResponse> {
  const row = await get<unknown>(`/projects/${encodeURIComponent(String(projectId))}/gantt`);
  return normalizeProjectGanttResponse(asRecord(row));
}
```
But spec expected `get<ProjectGanttResponse>`. Does any test assert? No. API path okay. But if reviewer expects exact spec? The DoD says function and types; implementation style can vary. Good.

Need normalizeProjectGanttResponse. Ensure `row.tasks` array. Use `asRecordList(row.tasks)`. `project` object. 
```
function normalizeProjectGanttProject(row: Record<string, unknown>): ProjectGanttResponse['project'] { ... }
```
Status string. Fine.

Potential issue `toBoolean` is defined and used, okay. `toNullableNumber` used.

Need ProjectDetailView.spec additions? Task allowed to modify ProjectDetailView.spec. DoD says specs spec? But not required? D2 says spec section 7 case all exists. Section 7 only new gantt-mapping and ProjectGantt spec. No required ProjectDetailView tests. However we are allowed to modify ProjectDetailView.spec; we might need add test for ?tab=gantt direct? DoD #7 says ProjectDetailView supports ?tab=gantt. Could add test? But not required in section 7. Existing spec includes tests for tabs. We may add tests to ensure gantt tab works. But adding ProjectGantt import and tab might break existing ProjectDetailView spec unless mock `getProjectGantt` or ProjectGantt v-if avoids API. Need consider existing mocks: `mockedGet` implementation handles path.endsWith('/tasks'), '/status-logs', else projectError or projectResponse. If gantt tab not active, no request. Good.

But if we add tests for gantt tab in ProjectDetailView.spec, need mock ProjectGantt component to avoid frappe-gantt and API. But our ProjectGantt imported? In ProjectDetailView.vue, we import ProjectGantt at top; when mounting, the component child not mounted until tab active due v-if. But the module ProjectGantt is imported, which imports CSS and frappe-gantt. In vitest, `frappe-gantt` is not mocked in ProjectDetailView.spec. Importing could attempt load actual package; if dependency installed by pipeline, actual frappe-gantt may run when component mounted only. Import CSS may be okay. But if ProjectDetailView.spec switches to gantt and ProjectGantt mounts, it will call actual `new Gantt` and `getProjectGantt`, causing issues. Existing tests do not switch to gantt except maybe we add? We don't need add. But ProjectDetailView.spec currently `switchTab` to tasks/members only. Fine.

However `el-tabs` may render inactive panes but v-if content prevents mounting. Good.

Need maybe add a test to ProjectDetailView.spec for ?tab=gantt direct. But that would mount ProjectGantt and call actual API. We'd need mock ProjectGantt or mock frappe-gantt. Could add global stubs in mountView for ProjectGantt? But existing mountView used for all tests; adding stub for ProjectGantt would prevent actual. But we shouldn't modify existing test behavior unless necessary. We could add new test with a separate mount function? It's allowed to modify ProjectDetailView.spec. But D2 only requires specific tests in new files. Do we need ProjectDetailView gantt test? Not required. We can avoid modifying spec to reduce risk. But we are allowed to write ProjectDetailView.spec. Do we need output it? If we modify ProjectDetailView.vue, no need output spec unless we change it. Task file range includes ProjectDetailView.spec. We can leave unchanged? Output format: "每个文件一个块，整文件内容" for files we write. Does not require output unmodified files. But if we don't modify ProjectDetailView.spec, fine. However maybe automated check expects file exists unchanged. We won't output it. Fine.

Need project detail view modification. Need read existing complete file. We have it. We'll output entire file with modifications. Must be careful not to change other behavior. Add import `ProjectGantt` from './ProjectGantt.vue'; update type activeTab; update initTabFromQuery and handleTabChange; add tab pane. Need update activeTab type to include 'gantt'. Specifically:
`const activeTab = ref<'overview' | 'tasks' | 'members'>('overview');` -> add `| 'gantt'`.
`function handleTabChange(name: string | number): void { const value = String(name); if (value !== 'overview' && value !== 'tasks' && value !== 'members') return; ... }` -> include gantt.
`initTabFromQuery`: if (tab === 'tasks' || tab === 'members') -> include gantt.
Template: add el-tab-pane after members pane:
```
<el-tab-pane label="甘特" name="gantt">
  <div v-if="activeTab === 'gantt'" class="project-tab-panel">
    <ProjectGantt
      :project-id="projectId"
      :can-manage="project?.can_manage ?? false"
      :status="project?.status ?? ''"
    />
  </div>
</el-tab-pane>
```
But `projectId` is computed string; fine. Does ProjectGantt expect `projectId` string|number.

Potential issue existing `el-tabs` uses `@tab-change="handleTabChange"` and `v-model="activeTab"`. Good.

Need ensure all tab panes are in same `el-tabs`. Good.

Need `ProjectGantt.vue` import `ProjectGanttTask` type from api/projects. Need `GanttTask` type from gantt-mapping. Need `Gantt` default import. Need CSS import. Need useRouter.

Potential typing with `on_click` callback. `custom_popup_html` callback. `ganttInstance` `let ganttInstance: Gantt | null = null;` Since d.ts default class exported, type `Gantt`. Good. But `import Gantt from 'frappe-gantt'`; We also define class in d.ts. Fine.

Need `function todayString(): string { const now = new Date(); ... }` though root rule. Could we instead use `formatDate(new Date())`. As above. We'll keep spec.

Need language: `language: 'zh'`, if actual 1.4.0 supports? We'll pass.

Need `on_click` task id. likely string. `void router.push(`/tasks/${task.id}`);`.

Need popup. We make `const lag = row?.predecessor_lag_days ?? 0; const lagText = lag > 0 ? `<p>前置延期 ${lag} 天</p>` : ''; return `<div>${escapeHtml(task.name)}</div>${lagText}`;`. Does `task.name` include possibly untrusted title/owner from raw response. We already mapped title+owner into name, then escape. Good. `lag` number from rawTasks if backend returns number. no issue.

Need `handleViewModeChange(mode: string | number | boolean | undefined?)`. In template `@change="handleViewModeChange"` with `el-radio-group` emits value type. The function parameter currently in spec `mode: 'Day' | 'Week' | 'Month'`. But TypeScript template may infer `@change` callback parameter maybe `string | number | boolean | undefined`. We need define function accept `unknown` and narrow? To satisfy template type maybe expected `(value: string | number | boolean | undefined) => void`; our function narrower might violate. In Vue templates type checking with Element Plus, it might know. But to be safe:
```
function handleViewModeChange(mode: unknown): void {
  if (mode !== 'Day' && mode !== 'Week' && mode !== 'Month') return;
  viewMode.value = mode;
  ganttInstance?.change_view_mode(mode);
}
```
But spec says function signature. We can still use unknown. Type-safe. Does `el-radio-group` @change in EP have type `(val: string | number | boolean | undefined) => any`. Passing `(mode: unknown) => void` is okay. In template no type check issue. But do we need `viewMode` set by v-model before change; yes. We set again.

Need perhaps use `@change="handleViewModeChange"` in el-radio-group. Good.

Need define no `@ts-ignore`, any. Fine.

Need CSS :deep. Need class selectors. Use CSS variables. Ensure `var(--muted)` for blocked. But spec says `--muted`; yes. "colors only vars." Good.

Need test issues with FrappeGantt CSS import. In component script, `import 'frappe-gantt/dist/frappe-gantt.css';` must appear before or after. We'll include.

Potential issue package.json version exactly "1.4.0" no caret. Yes.

Need output package.json entire file. We have original content, modify dependencies add `"frappe-gantt": "1.4.0"` perhaps alphabetical order? Existing dependencies sorted somewhat: @element-plus, @iconify, @pureadmin, @rdw, @vueuse, @vueuse/motion, animate, axios, dayjs, echarts, element-plus, js-cookie... Add `"frappe-gantt": "1.4.0",` after echarts or before js-cookie? Alphabetically: animate, axios, dayjs, echarts, element-plus, frappe-gantt, js-cookie. Yes between element-plus and js-cookie. Need only dependency change.

Need produce ProjectGantt.vue full.

Let's craft carefully.

First meta JSON status DONE maybe DONE_WITH_CONCERNS due to new Date conflict? We can say DONE_WITH_CONCERNS with concern about `new Date()` conflict and actual frappe-gantt DOM selectors untested. But output must include self_review. But if status DONE_WITH_CONCERNS, still okay. Could also status DONE. The "concerns": mention spec's required `new Date()` conflicts with root rule, but followed spec; and Gantt selectors/DOM may need browser check. Use DONE_WITH_CONCERNS to be transparent. But DoD requires tests. Hmm. Maybe reviewer expects DONE. But concerns okay. The instructions allow. I'd pick DONE_WITH_CONCERNS due to new Date conflict and inability to verify actual frappe-gantt CSS/DOM.

Need maybe not output pnpm-lock. Fine.

Let's design code.

### apps/web/src/views/projects/gantt-mapping.ts

```
import type { ProjectGanttTask } from '../../api/projects';

export interface GanttTask {
  id: string;
  name: string;
  start: string;
  end: string;
  progress: number;
  dependencies: string;
  custom_class: string;
}

export interface UnscheduledTask {
  id: number;
  task_no: string;
  title: string;
}

export interface GanttMappingResult {
  tasks: GanttTask[];
  unscheduled: UnscheduledTask[];
}

function hasDate(value: string | null | undefined): value is string { return typeof value === 'string' && value.trim() !== ''; } But type is string, but backend may null? ProjectGanttTask fields string. But spec says null possible. Type says string, but runtime maybe null. We can accept `unknown`? Better:
function hasDate(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== '';
}
```
Use with row.start_date, due_date though type string. Fine.

`function progressOf(row) { if accepted/closed return 100; return Number(row.progress) || 0; }` Number(undefined) -> NaN -> 0.

`function classNameOf(row, today) { if accepted/closed return 'gantt-done'; if blocked return 'gantt-blocked'; if (row.status !== accepted/closed && row.due_date < today) return 'gantt-overdue'; return 'gantt-normal'; }` Wait blocked already after accepted. For blocked that are also overdue, returns blocked. Good. Need ensure due_date string `'2025-01-10' < '2025-01-10'` false. Use string compare. Fine.

`export function escapeHtml(s: string): string { ... }`.

Mapping:
```
export function toGanttTasks(rows: ProjectGanttTask[], today: string): GanttMappingResult {
  const scheduledRows = rows.filter(row => hasDate(row.start_date) && hasDate(row.due_date));
  const scheduledIds = new Set(scheduledRows.map(row => row.id));
  const tasks = scheduledRows.map(row => {
    const id = String(row.id);
    const dependencies = row.predecessor_task_id !== null && scheduledIds.has(row.predecessor_task_id) ? String(row.predecessor_task_id) : '';
    ...
  });
  const unscheduled = rows.filter(row => !hasDate(row.start_date) || !hasDate(row.due_date)).map(row => ({ id: row.id, task_no: row.task_no, title: row.title }));
  return { tasks, unscheduled };
}
```
Need if row.start_date or due_date null at runtime though type says string. `hasDate` accepts unknown. Fine.

Potential edge if `predecessor_task_id` number 0? Not null. fine.

### d.ts

```
declare module 'frappe-gantt' {
  export interface FrappeGanttTask { ... }
  export interface FrappeGanttOptions {
    view_mode?: 'Day' | 'Week' | 'Month';
    readonly?: boolean;
    language?: string;
    on_click?: (task: FrappeGanttTask) => void;
    on_date_change?: (task: FrappeGanttTask, start: string, end: string) => void;
    custom_popup_html?: (task: FrappeGanttTask) => string;
    popup?: (task: FrappeGanttTask) => string;
  }
  export default class Gantt {
    constructor(element: HTMLElement | string, tasks: FrappeGanttTask[], options?: FrappeGanttOptions);
    change_view_mode(mode: 'Day' | 'Week' | 'Month'): void;
  }
}
```
No any. Good.

Could include `export {};`? declare module enough. File global module. Good.

### ProjectGantt.vue

Need be careful `el-radio-button` value prop. We write `value="Day"`. Element Plus 2.14 uses `label` but `value` supported in newer; spec says value. Fine.

Script:
```
<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import Gantt from 'frappe-gantt';
import 'frappe-gantt/dist/frappe-gantt.css';
import { ApiError } from '../../api/client';
import { getProjectGantt, type ProjectGanttTask } from '../../api/projects';
import { escapeHtml, toGanttTasks, type GanttTask, type UnscheduledTask } from './gantt-mapping';

const props = defineProps<{
  projectId: string | number;
  canManage: boolean; // 本任务只读，先接收不使用（PRJ-06B 拖拽用）
  status: string; // 本任务只读，先接收不使用（PRJ-06B 拖拽用）
}>();

const router = useRouter();
...
</script>
```
`props` used in load props.projectId; we use props. Good, but due noUnused? we use. `canManage`/`status` not used but destructured type props used only projectId; `props` variable used. ESLint no unused props? It's okay. But `props.canManage` never used. Vue props type includes them. Could comment. Fine.

Need maybe `void props`? Not necessary.

`let ganttInstance: Gantt | null = null;` We imported `Gantt` as value; use as type and constructor. Type is class. Good.

`function todayString(): string { const now = new Date(); ... }`

`async function load(): Promise<void> { loading.value = true; error.value = ''; try { const response = await getProjectGantt(props.projectId); rawTasks.value = response.tasks; const result = toGanttTasks(response.tasks, todayString()); ganttTasks.value = result.tasks; unscheduled.value = result.unscheduled; await nextTick(); renderGantt(); } catch (cause) { error.value = messageOf(cause, '加载甘特图失败，请稍后重试'); } finally { loading.value = false; } }`

Should clear old gantt on load? If reload error, destroy previous. We set error before. On retry, should destroy before rerender? `load` at start maybe `destroyGantt();` and clear arrays? Could do. But in normal first load not needed. We can call `destroyGantt()` in catch too? `renderGantt` destroys prior before creating. When load fails, existing gantt maybe stale. But only if projectId changed? not. Fine. Maybe set `ganttTasks.value = []`? Not necessary. For retry, render will replace. Good.

`renderGantt()`:
```
function renderGantt(): void {
  destroyGantt();
  if (ganttTasks.value.length === 0 || !ganttEl.value) return;
  ganttInstance = new Gantt(ganttEl.value, ganttTasks.value, {
    view_mode: viewMode.value,
    readonly: true,
    language: 'zh',
    on_click: (task) => {
      void router.push(`/tasks/${encodeURIComponent(task.id)}`); // Should we encode? Spec says `/tasks/${task.id}`; id numeric string. Do not encode? Router push can accept string with numeric. Use spec exactly.
    },
    custom_popup_html: (task) => { ... },
  });
}
```
Task says click `router.push('/tasks/' + task.id)`. We'll use that. No need encode, id from backend numeric. But safe? Use String task id. Use `void router.push(`/tasks/${task.id}`);`.

`custom_popup_html`:
```
const row = rawTasks.value.find((item) => String(item.id) === task.id);
const lag = row?.predecessor_lag_days ?? 0;
const lagText = lag > 0 ? `<p>前置延期 ${lag} 天</p>` : '';
return `<div>${escapeHtml(task.name)}</div>${lagText}`;
```
Should escape `task.name`. Good. `lag` number interpolation safe. If someone passes weird? number. fine.

`destroyGantt`:
```
function destroyGantt(): void {
  if (ganttInstance) {
    ganttInstance = null;
  }
  if (ganttEl.value) {
    ganttEl.value.replaceChildren();
  }
}
```
No innerHTML. Good. But does `replaceChildren` supported jsdom? Yes. Test unmount maybe.

`handleViewModeChange(mode: unknown): void { if (...) return; viewMode.value = mode; ganttInstance?.change_view_mode(mode); }`

`onMounted(() => { void load(); });`
`onBeforeUnmount(() => { destroyGantt(); });`

Template as spec but maybe error slot. Spec snippet:
```
<el-alert v-else-if="error" type="error" :title="error" show-icon :closable="false">
  <template #default>
    <el-button size="small" type="primary" @click="load">重试</el-button>
  </template>
</el-alert>
```
`el-alert` has default slot content. Good.

Toolbar: radio group. Use `<el-radio-button value="Day">日</el-radio-button>` etc.

Unscheduled list use `item.task_no` and `item.title`; Should escape via interpolation automatically. Good.

Should we show `unscheduled` even when ganttTasks length? In template we have unscheduled only inside v-else with tasks. If all tasks unscheduled, ganttTasks length 0 -> empty state "暂无可排期的任务" and unscheduled not shown. Spec 5.1 structure puts unscheduled inside v-else, so if ganttTasks empty, unscheduled not shown despite section 6.2 "所有任务都缺日期 => 同上, unscheduled 列出全部任务"? Wait spec 5.1 has v-else-if="ganttTasks.length === 0" showing empty "暂无可排期的任务", then v-else with unscheduled. But border case table says all tasks缺日期: "同上，unscheduled 列出全部任务" but "同上" refers `el-empty`? Actually section 6.2: 项目无任务 tasks 空 -> ganttTasks length 0 -> `el-empty` "暂无可排期的任务"，不创建 Gantt. 所有任务都缺日期 -> 同上，`unscheduled` 列出全部任务. But with template as spec 5.1, unscheduled list not shown if ganttTasks empty because v-else-if catches. Contradiction. We should tweak to show unscheduled list even if ganttTasks empty? The spec's 5.1 says unscheduled inside `v-else` only; but section 6.2 says unscheduled list. Could interpret "同上" as also show empty and maybe list? We can improve UX: if all tasks unscheduled, show "暂无可排期的任务" empty plus list below? But DoD #4 says "未排期任务列表显示..."; and "空数据（无可排期任务）显示 ElEmpty". We can render unscheduled list regardless after empty? Need adhere to spec. Let's think.

The template in 5.1:
```
<el-empty v-else-if="ganttTasks.length === 0" description="暂无可排期的任务" />
<template v-else>
  toolbar...
  chart...
  unscheduled...
</template>
```
So if ganttTasks length 0 but unscheduled >0, unscheduled list not shown, only empty. That violates section 6.2 explicitly "unscheduled 列出全部任务". But the DoD may test only mapping, maybe ProjectGantt test "空数据" returns tasks empty no unscheduled. Could avoid complexity. But we want satisfy spec. Maybe better structure:
- If loading
- Else if error
- Else if ganttTasks.length === 0 && unscheduled.length === 0 -> el-empty "暂无可排期的任务"
- Else (ganttTasks.length >0 || unscheduled.length>0) -> toolbar/chart only if ganttTasks length>0, maybe empty if 0? But spec says empty when no ganttTasks. Yet if unscheduled >0, we can show empty and unscheduled list. Could:
```
<template v-else>
  <div v-if="ganttTasks.length === 0" class="project-gantt-empty">
    <el-empty description="暂无可排期的任务" />
  </div>
  <template v-else>
    toolbar chart
  </template>
  <div v-if="unscheduled.length > 0" ...>...
</template>
```
This shows empty for all unscheduled and list. But then toolbar/chart not rendered. Good. This more fully satisfies both. However the spec's exact structure says chart/toolbar inside v-else. But DoD not exact DOM. Test expected ElEmpty exists and Gantt not created for empty tasks. This structure ensures both.

Need handle top condition:
```
<el-skeleton v-if="loading" ... />
<el-alert v-else-if="error" ... />
<template v-else>
  <div v-if="ganttTasks.length === 0" class="project-gantt-empty">
    <el-empty description="暂无可排期的任务" />
  </div>
  <template v-else>
    toolbar
    chart
  </template>
  <div v-if="unscheduled.length > 0" ...>
  </div>
</template>
```
This is better and tests pass. Does it deviate from spec? Slightly but meets behavior. We'll explain? Fine.

Need CSS `.project-gantt-chart` min-height. The unscheduled list component has style. Good. Add `.project-gantt-empty` maybe no style needed.

Need `el-skeleton` rows 6.

Need `ganttEl` ref. In template chart is `div ref="ganttEl" class="project-gantt-chart"></div>`. Good.

Potential issue when viewMode changes before Gantt created? Toolbar only rendered after Gantt data. okay.

### API projects.ts modifications

At bottom after cancelProject? Append. Need add types maybe before functions? Since TypeScript hoists types. We can append at end. Use existing helper functions. Need insert perhaps after ProjectTask? Spec says append at end. We'll output entire file with additions at end. But to avoid duplicate types? `ProjectGanttTask` maybe similar to ProjectTask; no conflict. Add at end.

Need use `get<unknown>` or `get<ProjectGanttResponse>`. We need decide. I think simple `get<ProjectGanttResponse>` is less code and spec. But API layer currently uses normalizers for all projects types. The task says "只追加 getProjectGantt 与类型". A reviewer might expect simple. I'll use simple plus normalizer? Hmm maybe just simple is okay and avoids accidental behavior.

Let's implement with simple:
```
export interface ProjectGanttTask {
  id: number;
  task_no: string;
  title: string;
  owner_id: number;
  owner_name: string;
  status: string;
  progress: number;
  start_date: string;
  due_date: string;
  predecessor_task_id: number | null;
  predecessor_lag_days: number;
}

export interface ProjectGanttResponse {
  project: {
    id: number;
    code: string;
    name: string;
    status: string;
  };
  can_manage: boolean;
  tasks: ProjectGanttTask[];
}

export function getProjectGantt(
  projectId: string | number,
): Promise<ProjectGanttResponse> {
  return get<ProjectGanttResponse>(
    `/projects/${encodeURIComponent(String(projectId))}/gantt`,
  );
}
```
This exactly matches spec. But root rule "外部未知数据用 unknown 并校验" might be ignored in existing code's simpler functions? Existing get functions for projects mostly normalize. But new is simple. Could still be accepted. Hmm.

Maybe we can normalize and still use same function. Let's weigh. Extra normalizer code robust and not too much. The spec says "实现（写手按现有 api/projects.ts 风格写，只追加）:" and then shows simple. "现有风格" actually normalizes. But their code block for implementation is simple. They may not want normalizer. I'll follow their exact code to avoid creating divergence and extra code. The component handles data; no validation. The HTTP client already returns unknown as T; maybe API modules aren't required to validate all.

Given we need no changes to client; fine.

### ProjectGantt.spec.ts

Need craft test code exactly.

```
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import ElementPlus from 'element-plus';
import Gantt from 'frappe-gantt';
import type { FrappeGanttOptions, FrappeGanttTask } from 'frappe-gantt';
import ProjectGantt from './ProjectGantt.vue';
import { getProjectGantt } from '../../api/projects';
import { ApiError } from '../../api/client';
import type { ProjectGanttTask } from '../../api/projects';
```
Name conflict: imported type FrappeGanttTask and ProjectGanttTask distinct.

`const routerMocks = vi.hoisted(() => ({ push: vi.fn() }));`
`vi.mock('vue-router', () => ({ useRouter: () => ({ push: routerMocks.push }) }));`
`vi.mock('frappe-gantt', () => ({ default: vi.fn().mockImplementation(() => ({ change_view_mode: vi.fn() })) }));`
`vi.mock('../../api/projects', () => ({ getProjectGantt: vi.fn() }));`

Need ordering: vi.mock hoisted, but import after. Fine.

`const mockedGantt = vi.mocked(Gantt);`
But after vi.mock, `Gantt` is mock function but TypeScript type remains class? `vi.mocked` returns `MockedClass<typeof Gantt>` maybe. `mockedGantt.mockImplementation` available. Use `mockedGantt`. Should typecheck? `vi.mocked(Gantt)` on class with private? It may infer `MockedClass<typeof Gantt>`. Good.

`const mockedGetProjectGantt = vi.mocked(getProjectGantt);`

Define `interface GanttInstanceMock { change_view_mode: ReturnType<typeof vi.fn>; }`
Need this type after vi import. `ReturnType<typeof vi.fn>` maybe `Mock<Procedure>`. Let's define:
```
type MockFn = ReturnType<typeof vi.fn>;
interface GanttInstanceMock {
  change_view_mode: MockFn;
}
```
But `ReturnType<typeof vi.fn>` may be `Mock<(...args: any[]) => any>`; no any? It's from Vitest types, okay. However hard rule no any in our code? The type may include internal any but not written. Fine.

`function makeGanttTask(overrides: Partial<ProjectGanttTask> = {}): ProjectGanttTask { ... }` Need import alias. Use `import type { ProjectGanttTask as ApiGanttTask }` to avoid conflict with FrappeGanttTask. We'll do.

Factory:
```
function makeApiGanttTask(overrides: Partial<ApiGanttTask> = {}): ApiGanttTask {
  return {
    id: 100,
    task_no: 'T-001',
    title: '实现登录接口',
    owner_id: 10,
    owner_name: '张三',
    status: 'active',
    progress: 50,
    start_date: '2025-01-01',
    due_date: '2025-01-15',
    predecessor_task_id: null,
    predecessor_lag_days: 0,
    ...overrides,
  };
}
function makeResponse(tasks: ApiGanttTask[]) {
  return { project: { id:1, code:'PRJ-001', name:'研发工作台', status:'active' }, can_manage: true, tasks };
}
```

`beforeEach(() => { vi.clearAllMocks(); routerMocks.push.mockClear(); mockedGetProjectGantt.mockReset(); });`
Maybe `vi.clearAllMocks` clears `routerMocks.push` and `mockedGetProjectGantt` calls, but not implementation. Fine. Should we set Gantt implementation after clear? vi.clearAllMocks doesn't remove implementation. Good. But `mockedGantt.mock.results` cleared. okay.

Need afterEach unmount wrappers. We can maintain `mountedWrappers`. Or use `attachTo: document.body` and afterEach clear. Let's do same as existing.

```
const mountedWrappers: ReturnType<typeof mount>[] = [];
function mountGantt() {
  const wrapper = mount(ProjectGantt, {
    attachTo: document.body,
    props: { projectId: '1', canManage: true, status: 'active' },
    global: { plugins: [ElementPlus] },
  });
  mountedWrappers.push(wrapper);
  return wrapper;
}
afterEach(() => { for ... unmount; document.body.innerHTML=''; });
```
But if use afterEach and define before? Fine.

Test 1:
```
it('加载成功后创建 Gantt，传入 tasks 数量正确、readonly=true', async () => {
  mockedGetProjectGantt.mockResolvedValue(makeResponse([makeApiGanttTask(), makeApiGanttTask({id:101,...})]));
  const wrapper = mountGantt();
  await flushPromises();
  await nextTick(); // need import nextTick from vue.
  expect(mockedGetProjectGantt).toHaveBeenCalledTimes(1);
  expect(mockedGantt).toHaveBeenCalledTimes(1);
  const options = mockedGantt.mock.calls[0]?.[2] as FrappeGanttOptions | undefined;
  expect(mockedGantt.mock.calls[0]?.[1]).toHaveLength(2);
  expect(options?.readonly).toBe(true);
  expect(options?.view_mode).toBe('Day');
});
```
Need import `nextTick` from 'vue'. Good.

But `mockedGantt.mock.calls[0]?.[1]` type unknown? Could be `GanttTask[]`. Use `const tasks = mockedGantt.mock.calls[0]?.[1] as FrappeGanttTask[] | undefined;`. We'll do to avoid TS. 
```
const tasks = mockedGantt.mock.calls[0]?.[1] as FrappeGanttTask[] | undefined;
expect(tasks ?? []).toHaveLength(2);
```

Test 2:
```
it('空数据显示 ElEmpty 且不创建 Gantt', async () => {
  mockedGetProjectGantt.mockResolvedValue(makeResponse([]));
  const wrapper = mountGantt();
  await flushPromises();
  expect(mockedGantt).not.toHaveBeenCalled();
  expect(wrapper.find('.el-empty').exists()).toBe(true);
  expect(wrapper.text()).toContain('暂无可排期的任务');
});
```

Test 3:
```
it('切换视图调用 change_view_mode', async () => {
  mockedGetProjectGantt.mockResolvedValue(makeResponse([makeApiGanttTask()]));
  const wrapper = mountGantt();
  await flushPromises();
  await nextTick();
  const weekLabel = wrapper.findAll('.el-radio-button').find((item) => item.text() === '周');
  expect(weekLabel).toBeTruthy();
  await weekLabel!.trigger('click');
  const instance = mockedGantt.mock.results[0]?.value as GanttInstanceMock | undefined;
  expect(instance?.change_view_mode).toHaveBeenCalledWith('Week');
});
```
We need `weekLabel` maybe `DOMWrapper | undefined`. `expect(weekLabel).toBeTruthy()`; TypeScript still weekLabel possibly undefined. Use if:
```
const weekLabel = ...find(...);
expect(weekLabel).toBeDefined();
if (!weekLabel) return; // Should not happen. But returns from test? We can throw. Better:
if (!weekLabel) throw new Error('未找到周按钮');
await weekLabel.trigger('click');
```
In test, throwing is okay. We'll use.

`const instance = mockedGantt.mock.results[0]?.value as GanttInstanceMock | undefined;`
`expect(instance?.change_view_mode).toHaveBeenCalledWith('Week');` If `instance?.change_view_mode` is MockFn | undefined; expect accepts. It typecheck maybe `toHaveBeenCalledWith` on undefined? Optional chaining returns MockFn | undefined. expect can handle? In Vitest, `expect(undefined).toHaveBeenCalledWith` may compile? It might. Better:
```
expect(instance).toBeDefined();
expect(instance?.change_view_mode).toHaveBeenCalledWith('Week');
```
Still optional. Could use `const changeMode = instance?.change_view_mode; expect(changeMode).toBeDefined(); expect(changeMode).toHaveBeenCalledWith('Week');` But after expect toBeDefined, type maybe still. Avoid. Use if:
```
const instance = mockedGantt.mock.results[0]?.value as GanttInstanceMock | undefined;
if (!instance) throw new Error('未创建 Gantt 实例');
expect(instance.change_view_mode).toHaveBeenCalledWith('Week');
```
Good.

Test 4:
```
it('加载失败显示 ElAlert 错误信息', async () => {
  const apiError = new ApiError({ code:'PERM_FORBIDDEN', message:'没有操作权限', status:403 });
  mockedGetProjectGantt.mockRejectedValue(apiError);
  const wrapper = mountGantt();
  await flushPromises();
  const alert = wrapper.find('.el-alert');
  expect(alert.exists()).toBe(true);
  expect(wrapper.text()).toContain('没有操作权限');
});
```
Test 5:
```
it('点击任务条跳转 /tasks/:id', async () => {
  mockedGetProjectGantt.mockResolvedValue(makeResponse([makeApiGanttTask()]));
  const wrapper = mountGantt();
  await flushPromises();
  await nextTick();
  const options = mockedGantt.mock.calls[0]?.[2] as FrappeGanttOptions | undefined;
  if (!options?.on_click) throw new Error('未注册 on_click');
  options.on_click({
    id: '100',
    name: '实现登录接口（张三）',
    start: '2025-01-01',
    end: '2025-01-15',
    progress: 50,
    dependencies: '',
    custom_class: 'gantt-normal',
  });
  expect(routerMocks.push).toHaveBeenCalledWith('/tasks/100');
});
```
Need `dependencies` and `custom_class` optional, but include. Good.

Potential issue `vi.clearAllMocks()` before each clears Gantt `mock.calls`; in test 5 after mount, `mock.calls[0]` exists. fine.

Need test mock actual `change_view_mode` function: Each Gantt instance has fresh vi.fn. `mockedGantt.mock.results[0].value` yields object. Good.

But `vi.clearAllMocks()` may clear the `change_view_mode` vi.fn of previous instances? We create new each test. Fine.

Need maybe `mockedGantt.mock.results[0]?.value` type unknown. We cast.

### gantt-mapping.spec.ts

Need construct rows. Use type import. Avoid calling escapeHtml on generated name? Test.

Let's craft all 10:
1 normal mapping, two tasks.
```
const rows: ProjectGanttTask[] = [
 {... id:100, title:'实现登录接口', owner_name:'张三', status:'active', progress:50, start_date:'2025-01-01', due_date:'2025-01-15', predecessor_task_id:null, predecessor_lag_days:0},
 {... id:101, title:'实现鉴权接口', owner_name:'李四', status:'todo', progress:0, start_date:'2025-01-16', due_date:'2025-01-20', predecessor_task_id:100, predecessor_lag_days:2}
];
const result = toGanttTasks(rows, '2025-01-10');
expect(result.tasks).toHaveLength(2);
expect(result.unscheduled).toHaveLength(0);
expect(result.tasks[0]).toMatchObject({...});
expect(result.tasks[1].dependencies).toBe('100');
```
Test name exact `'正常映射：日期完整、前置在列表、进度取字段值'`.

2缺日期:
`start_date:''`. Use `toGanttTasks`, expect tasks length 0, unscheduled length 1, unscheduled[0] matches.

3前置不在可排期列表:
Rows one scheduled 100, one scheduled 101 predecessor 999. Today. Expect task 101 dependencies ''. (task 1 maybe id 101)
4已验收: status accepted, progress 80, expect progress 100, class gantt-done. Use tasks[0].
5阻塞: status blocked, due date past maybe; expect blocked.
6逾期: status active due_date '2025-01-09' today '2025-01-10'; expect overdue.
7 end == today: status active due_date '2025-01-10'; expect normal.
8 name format: expect name === '任务A（张三）'
9 escapeHtml special: input `<script>alert("x&y")</script>`, expected `&lt;script&gt;alert(&quot;x&amp;y&quot;)&lt;/script&gt;`
10 title< script popup escaped: row title `<script>alert(1)</script>`, owner 张三; result.tasks[0].name then escapeHtml. Assert not contains `<script>` and contains `&lt;script&gt;`.

Need ensure strings in quotes. Use single quotes.
Potential TypeScript `result.tasks[0]` maybe possibly undefined due noUncheckedIndexedAccess? tsconfig may have noUncheckedIndexedAccess? Not sure. Existing tests access arrays indexes, so likely no. If noUnchecked, we need handle. Project uses TS strict maybe with noUncheckedIndexedAccess? We should be safe. In tests existing use `rows[0]`, etc? ProjectDetailView.spec uses `rows[0].find` etc and may have noUnchecked? It compiled. So okay.

Now package.json. Output entire original with added line. Need no other change. But preserve formatting.

Let's think about potential typecheck issues with frappe-gantt d.ts and import CSS. The d.ts declares module, but Vite CSS imports may still error if no `*.css` declaration. There is likely `src/types/index.d.ts` maybe. But we don't see. Existing components may import `style`? Many `.vue` use style sections not CSS imports. `main.ts` imports CSS and typecheck passes because probably `vite/client` type. But our new `import 'frappe-gantt/dist/frappe-gantt.css';` inside TS script, typecheck likely includes `vite/client` globals via tsconfig types. Need not add. If not, fail. We could add declare module '*.css'? We cannot modify env but can add to our d.ts. Actually our `frappe-gantt.d.ts` can add:
```
declare module 'frappe-gantt/dist/frappe-gantt.css';
```
This specific module declaration prevents TS error. Is it valid? yes. But does it conflict with Vite's `*.css`? Could cause duplicate module declaration? TypeScript ambient module declarations for specific module and pattern may coexist? It might conflict "Duplicate identifier?" No. We can include. But package file may already have `declare module '*.css'` in another d.ts; duplicate specific not issue. I think include to be safe. But then TypeScript knows CSS module. Vite handles. Good.

However a `declare module '*.css'` would also be fine, but we can't modify named? We can add in our file. But if there's already `declare module '*.css'` in e.g. `env.d.ts`, adding specific `frappe-gantt/dist/frappe-gantt.css` could be redundant but not error. Fine. But do we know file `src/types/frappe-gantt.d.ts` is included? likely tsconfig includes src/**/*.d.ts. Yes.

Let's include:
```
declare module 'frappe-gantt/dist/frappe-gantt.css' {}
```
This is an extra module. The spec d.ts didn't include CSS. Is it necessary? The task says d.ts contains Gantt class etc, not CSS. Could be okay. But if not needed, no harm. Yet module declaration `{}` maybe lint no-empty? Not for d.ts. Use no body? `declare module 'frappe-gantt/dist/frappe-gantt.css';` standalone. That's valid. I'll include.

But wait import path `frappe-gantt/dist/frappe-gantt.css`; if TypeScript declaration is `declare module 'frappe-gantt/dist/frappe-gantt.css';`, okay. We'll add after Gantt module. Good.

Potential issue actual CSS path may be `frappe-gantt/dist/frappe-gantt.css` or `frappe-gantt/dist/frappe-gantt.min.css`? Spec says css. If path wrong, browser Vite may fail build "Failed to resolve import". Task says actual package should be checked, but we can't. Spec says use this path. Use it. If actual package 1.4.0 dist maybe `dist/frappe-gantt.css`? Let's recall frappe-gantt repository. package `frappe-gantt` version 0.6.1? Actually npm `frappe-gantt` has `dist/frappe-gantt.js`, `dist/frappe-gantt.css`. Later 1.4.0 maybe bundled. Good.

Need maybe `package.json` "type": "module"; frappe-gantt might be CJS? Import default from CJS okay with Vite. Good.

Need use `ref<HTMLElement | null>(null)` for ganttEl. In template ref. Good.

Need maybe Vue compiler complains `ganttEl` ref and `ganttInstance` not exposed. no.

Need `defineProps` in script setup with `props` variable. We use `props` in load. But `canManage`/`status` are unused properties. ESLint likely no unused props? It doesn't complain by default? Maybe `vue/no-unused-properties`? Not configured. Fine.

Need maybe noUnusedParameters for `_task` in on_date_change? Not used no on_date_change. Good.

Potential issue `status` prop and `canManage` comments. Fine.

Need perhaps `todayString` should use `new Date()` but root hard. We'll mention in concerns.

Potential issue in gantt-mapping: `hasDate` filters `row.start_date` typed string. If null at runtime and type says string, `typeof value === 'string'` fine. But TypeScript may narrow? `hasDate(value: unknown)` no issue.
`progressOf`: `Number(row.progress) || 0`. If progress is `0`, returns 0. If progress is `NaN` -> 0. Good.
`classNameOf` uses `row.due_date < today`; due_date guaranteed string from scheduledRows filter if hasDate on due_date. Good.
`dependencies`: `row.predecessor_task_id !== null && scheduledIds.has(row.predecessor_task_id)`. Type `number|null`, good. But if runtime missing null? type safe. Could be `undefined`; then `scheduledIds.has(undefined)` type error? `row.predecessor_task_id` typed number|null, fine. But if runtime undefined, scheduledIds.has expects number, but JS passes undefined. TS no issue. Fine.
`row.id` number. String. Good.

Need maybe duplicate `ProjectGanttTask` type in api/projects and import in gantt-mapping. Good.

Potential issue `ProjectDetailView.vue` import ProjectGantt and activeTab type. All good.

Now write files. Need include full file content, no omissions. For ProjectDetailView.vue, we need update full existing file. We can copy from given and modify. Must ensure unchanged except additions. Let's make modifications carefully.

Original ProjectDetailView.vue import:
```
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { MoreFilled } from '@element-plus/icons-vue';
import { ApiError } from '../../api/client';
...
import ProjectFormDialog from './ProjectFormDialog.vue';
import ProjectStatusDialog from './ProjectStatusDialog.vue';
```
Add `import ProjectGantt from './ProjectGantt.vue';` after ProjectStatusDialog import. Fine.

`type ProjectStatusAction = 'pause' | ...` unchanged.

`const activeTab = ref<'overview' | 'tasks' | 'members'>('overview');` -> add `| 'gantt'`.

`function initTabFromQuery(): void { const tab = route.query.tab; if (tab === 'tasks' || tab === 'members') { activeTab.value = tab; } else { activeTab.value = 'overview'; } }` -> `if (tab === 'tasks' || tab === 'members' || tab === 'gantt')`. Type: `tab` is `LocationQueryValue | LocationQueryValue[]`, if array, comparison with string maybe TS allows? Existing compiled. Fine. Could use `tab === 'gantt'`. Good.

`function handleTabChange(name: string | number): void { const value = String(name); if (value !== 'overview' && value !== 'tasks' && value !== 'members') { return; } activeTab.value = value; ... }` -> include `&& value !== 'gantt'`. Then query update: if overview delete else query.tab=value. works for gantt.

Template after members tab pane:
```
<el-tab-pane label="甘特" name="gantt">
  <div v-if="activeTab === 'gantt'" class="project-tab-panel">
    <ProjectGantt
      :project-id="projectId"
      :can-manage="project?.can_manage ?? false"
      :status="project?.status ?? ''"
    />
  </div>
</el-tab-pane>
```
Need ensure closing tags. Original has:
```
            </el-tab-pane>
          </el-tabs>
```
We'll insert before `</el-tabs>`.

Need update style? None.

Now ProjectDetailView.vue full content. We'll output after other files maybe.

Let's think about test in ProjectDetailView.spec existing `switchTab` uses `wrapper.findComponent({ name: 'ElTabs' }).vm.$emit('tab-change', name); await flushPromises();`. With new gantt tab, won't trigger. Fine.

### Potential concern about Element Plus radio button value
In Element Plus 2.14.9, `el-radio-button` uses `value` prop? In current Element Plus 2.6+ changed `label` to `value`. So yes.

### Potential issue `el-radio-group` `@change` emits value; using `handleViewModeChange(mode: unknown)` okay. But template type maybe event handler expected `(value: string | number | boolean | undefined) => void`. A function accepting `unknown` is fine due to contravariance? Actually a function with parameter `unknown` can handle any value; it is assignable maybe. yes.

### Potential issue `getProjectGantt` mock in ProjectGantt.spec: We `vi.mock('../../api/projects', () => ({ getProjectGantt: vi.fn() }));`. Then import `{ getProjectGantt }` in test works. But ProjectGantt.vue imports also from same module and gets mock. Good.

### Potential issue `frappe-gantt` mock factory uses `vi.fn().mockImplementation(() => ({ change_view_mode: vi.fn() }))`. TypeScript maybe because `vi` is not in scope at hoisted factory? It is. Good.

### Potential issue test `mockedGantt` imported after vi.mock. The module is mocked. `vi.mocked(Gantt)` type might need `Gantt` to be a mock. Good.

### Potential issue `import type { FrappeGanttOptions, FrappeGanttTask } from 'frappe-gantt';` Since module is mocked, type import still uses our d.ts. good.

### Potential issue `ApiError` import from '../../api/client'; In ProjectGantt.spec, `vi.mock('../../api/projects')` only, client real. Fine.

### Potential issue `getProjectGantt` returns `ProjectGanttResponse`; our factory `makeResponse` return type inferred; no need import ProjectGanttResponse. Good.

### Potential issue `beforeEach` `vi.clearAllMocks();` also clears `mockedGantt` but does not reset implementation. But after `mockedGantt` mock implementation created at module init. Good. However `vi.clearAllMocks()` may clear the implementation? Let's recall Vitest:
- `mockClear` clears calls and results, not implementation.
- `mockReset` clears implementation.
- `clearAllMocks` calls `mockClear` on all mocks. So implementation persists. Good. But `mockedGantt` is created with `vi.fn().mockImplementation(...)`; implementation is stored. fine.
- `mockedGetProjectGantt.mockReset()` resets implementation and calls. Then we set each test. Good.
Need ensure `mockedGantt.mockImplementation` maybe not needed.

### Potential issue we have `mountedWrappers` and afterEach. If a test throws before adding wrapper, fine. `document.body.innerHTML = ''` also clears.

### Potential issue `flushPromises` insufficient for onMounted async load? We `await flushPromises(); await nextTick();`. In `load`, after response, `await nextTick(); renderGantt();`. `await flushPromises()` will flush all promises until settled. The `nextTick` promise inside load maybe flushed. Then `await nextTick()` in test ensures DOM updated. Good.

### Potential issue `getProjectGantt` mock resolves with `tasks` array; `toGanttTasks` calls `todayString` using real current date. In tests, mapping due_date may be in past relative to actual date? The tests only care tasks length, not overdue. But if due_date old, custom_class may become overdue. Doesn't matter. However normal mapping test expects `dependencies` and progress. Fine. But if title etc. Good.

### Potential issue in test "空数据" with no tasks: `toGanttTasks([], todayString())` returns tasks []. `renderGantt` sees length 0. Gantt not called. Good.

### Potential issue in ProjectGantt.vue `ganttTasks` initially `[]`, `loading` true. After response tasks []. In template, loading false, error '', then `v-else` with `v-if="ganttTasks.length === 0"` displays empty. Good. unscheduled no.

Need maybe component has "无权限" state? Not required; error covers. Good.

### Should we add loading skeleton in ProjectGantt? yes.

### Need perhaps "el-alert title error" not "加载失败". Spec 3.7 says ElAlert display backend message. Our implementation uses title error. Good.

### Need maybe `el-alert` default slot with button. Good.

### Potential issue `destroyGantt` `ganttEl.value.replaceChildren()` type support. In TS DOM, `replaceChildren` exists on HTMLElement. yes.

### Potential issue `todayString` uses `new Date`. We'll mention concern.

### Potential issue `import Gantt from 'frappe-gantt';` and d.ts default class. Good.

### Potential issue CSS `:deep(.gantt-normal .bar)` selector. Spec says. Good. But actual frappe-gantt DOM may have `.bar` within `.gantt-normal`. We'll trust.

### Potential issue package.json output preserves no trailing comma? Original has no trailing comma after last. We'll output exactly with added line. Need ensure JSON valid.

Let's compose files.

First meta JSON:

```
{"status":"DONE_WITH_CONCERNS","files":["apps/web/package.json","apps/web/src/views/projects/ProjectGantt.vue","apps/web/src/views/projects/ProjectGantt.spec.ts","apps/web/src/views/projects/gantt-mapping.ts","apps/web/src/views/projects/gantt-mapping.spec.ts","apps/web/src/types/frappe-gantt.d.ts","apps/web/src/views/projects/ProjectDetailView.vue","apps/web/src/api/projects.ts"],"needs":[],"concerns":["规格要求 todayString() 使用 new Date()，与全局规则“业务代码不得直接 new Date()”冲突；前端无 Clock 可注入，本实现按 PRJ-06A 规格使用本地 Date。","frappe-gantt 1.4.0 的 DOM 选择器（.bar）与 popup API 未能在本环境用浏览器实际核验，已按规格提供的写法实现。 如实际渲染结构不同，需浏览器检查后调整选择器。"],"self_review":"已按 PRJ-06A 规格实现：package.json 仅新增 frappe-gantt 1.4.0；新增映射、组件、类型、API 与测试；ProjectDetailView 仅新增甘特页签并支持 ?tab=gantt；已有测试未改动；无 any/@ts-ignore/v-html；未输出 lockfile。"}
```
Need files list includes projects.ts and ProjectDetailView.vue. Good.

Now file blocks.

Let's write package.json exactly.

Need maybe "frappe-gantt" line after `"element-plus": "^2.14.9",`. Yes.

Now gantt-mapping.ts. Ensure line length. Use `hasDate` helper. Let's write.

Potential TypeScript issue with `row.predecessor_task_id !== null && scheduledIds.has(row.predecessor_task_id)` because `scheduledIds` Set<number>. fine. If row.predecessor_task_id is `null` short-circuit. Good.

`const unscheduled = rows.filter(...).map((row) => ({ id: row.id, task_no: row.task_no, title: row.title }));`
`row.id` number. Good.

`escapeHtml` exact.

Need maybe export `hasDate`? no.

Now d.ts. Include CSS module.

Need maybe `export default class Gantt` and module declaration. Fine.

Now api/projects.ts addition. Need output entire file. We need paste original plus append. We have full original file in prompt. Could copy and append. But output must be complete exact. We'll do carefully. Add at very end after cancelProject function.

The original ends:
```
export async function cancelProject(
  id: number,
  reason: string,
): Promise<ProjectStatusResult> {
  const row = await post<ProjectStatusResult>(
    `/projects/${encodeURIComponent(String(id))}/cancel`,
    { body: { reason } },
  );
  return normalizeProjectStatusResult(asRecord(row));
}
```
Then append.

Need function `getProjectGantt` perhaps no blank line? Add two newline. Good.

Now ProjectGantt.vue full file. Need include styles. Let's write carefully.

```
<template>
  <section class="project-gantt">
    <el-skeleton v-if="loading" :rows="6" animated />

    <el-alert
      v-else-if="error"
      type="error"
      :title="error"
      show-icon
      :closable="false"
    >
      <template #default>
        <el-button size="small" type="primary" @click="load">重试</el-button>
      </template>
    </el-alert>

    <template v-else>
      <div v-if="ganttTasks.length === 0" class="project-gantt-empty">
        <el-empty description="暂无可排期的任务" />
      </div>

      <template v-else>
        <div class="project-gantt-toolbar">
          ...
        </div>
        <div ref="ganttEl" class="project-gantt-chart"></div>
      </template>

      <div v-if="unscheduled.length > 0" class="project-gantt-unscheduled">
        ...
      </div>
    </template>
  </section>
</template>
```
This structure makes optional chart. Good.

Need maybe `v-model="viewMode"` on el-radio-group and `@change="handleViewModeChange"`. Fine.

Script with `props` variable. Good.

CSS as spec plus `.project-gantt-empty`. We can add no style.

Potential issue `:deep(.gantt-normal .bar)` nested in `.project-gantt-chart`. Good.

Need `font-family` etc no hardcoded.

Now ProjectGantt.spec.ts. Let's craft carefully.

Need `mockedGantt.mock.calls[0]?.[2]` type. We can access with optional.
Use `const firstCall = mockedGantt.mock.calls[0];` then `if (!firstCall) throw...`. Then `const tasks = firstCall[1] as FrappeGanttTask[] | undefined;` and `options = firstCall[2] as FrappeGanttOptions | undefined;`. This avoids noUnchecked. Good.
Test 1:
```
const firstCall = mockedGantt.mock.calls[0];
if (!firstCall) throw new Error('Gantt 未被调用');
const tasks = firstCall[1] as FrappeGanttTask[] | undefined;
const options = firstCall[2] as FrappeGanttOptions | undefined;
...
```
`mockedGantt.mock.calls[0]` type perhaps `[] | undefined`? Since mock calls tuple type. `if (!firstCall)` okay.

Test 3 instance:
```
const firstResult = mockedGantt.mock.results[0];
if (!firstResult) throw new Error('Gantt 未创建实例');
const instance = firstResult.value as GanttInstanceMock | undefined;
if (!instance) throw new Error('Gantt 实例为空');
```
`firstResult.value` type unknown. Fine.

Need `MockFn` type. 
```
type MockFn = ReturnType<typeof vi.fn>;
interface GanttInstanceMock {
  change_view_mode: MockFn;
}
```
Does `ReturnType<typeof vi.fn>` work? Vitest's `vi.fn` is overloaded; `ReturnType` may produce Mock<...>. Fine.

In test 5, use firstCall options:
```
const firstCall = mockedGantt.mock.calls[0];
if (!firstCall) throw new Error('Gantt 未被调用');
const options = firstCall[2] as FrappeGanttOptions | undefined;
if (!options?.on_click) throw new Error('未注册 on_click');
const clickTask: FrappeGanttTask = {...};
options.on_click(clickTask);
```
Good.

Need `mockedGetProjectGantt.mockResolvedValue(makeResponse(...))`. `makeResponse` should return `ProjectGanttResponse` or inferred object. We don't import response. Fine. But `mockResolvedValue` expects Awaited<ReturnType>. We can type as `ProjectGanttResponse` maybe import type. Simpler:
```
function makeResponse(tasks: ApiGanttTask[]) {
  return { project: {...}, can_manage: true, tasks };
}
```
Type inferred with `can_manage: boolean` and project status string. Good.

Need `ApiGanttTask` alias:
`import type { ProjectGanttTask as ApiGanttTask } from '../../api/projects';`
But also value import `{ getProjectGantt }` from same path. We can combine:
```
import { getProjectGantt } from '../../api/projects';
import type { ProjectGanttTask as ApiGanttTask } from '../../api/projects';
```
Fine.

Need `ProjectGantt` component import after mocks? It imports actual? We mock frappe-gantt. Fine.

Potential issue `vi.mock('../../api/projects', () => ({ getProjectGantt: vi.fn() }));` and then type import from same path might cause object to not have `ProjectGanttTask` at runtime but type erased. Fine.

Now gantt-mapping.spec.ts. Use type import. Avoid too long. Need all 10 cases.

Let's write.

One issue: `escapeHtml` spec test input string containing backslash? Prompt: 
```
// 输入：`<script>alert("x&y")</script>`
// 断言：输出 `&lt;script&gt;alert(&quot;x&amp;y&quot;)&lt;/script&gt;`
```
We'll use single quote with `'`? It includes `"` and `&`. Use:
`const input = '<script>alert("x&y")</script>';`
Expected `&lt;script&gt;alert(&quot;x&amp;y&quot;)&lt;/script&gt;`.
No `'`. Good.

Title `<script>` test:
`const name = result.tasks[0]?.name ?? '';` if noUnchecked. Use maybe. But existing noUnchecked likely false. To be safe, use `expect(result.tasks).toHaveLength(1); const task = result.tasks[0]; if (!task) throw new Error('未映射任务');`. But that's more code. Maybe noUnchecked false. We'll use direct but can add guard for safety:
`const task = result.tasks[0]; expect(task).toBeDefined(); const escaped = escapeHtml(task?.name ?? '');` But if task undefined, we fail? Could use optional. Fine:
```
const task = result.tasks[0];
if (!task) throw new Error('未映射任务');
const escaped = escapeHtml(task.name);
```
This is okay. But if noUnchecked false, `if (!task)` might be flagged? No. Good.

For normal mapping, use `expect(result.tasks).toMatchObject(...)`. No need individual.

Need `ProjectGanttTask` type import. Use factory helper to reduce? Could define `makeRow`. But spec says cases. We'll define helper:
```
function makeRow(overrides: Partial<ProjectGanttTask> = {}): ProjectGanttTask { return {...} }
```
Good.

Let's now construct full files.

Need ensure no accidental use of any. In d.ts no any. In spec no any.

Potential issue in ProjectGantt.vue: `handleViewModeChange(mode: unknown)` then `ganttInstance?.change_view_mode(mode);` mode narrowed. Good.
`messageOf(cause: unknown, fallback = ...)` uses `cause instanceof ApiError`. Good.
`todayString` uses local date. Good.

Potential issue root rule says "所有 HTTP 只经 api/*.ts"; ProjectGantt uses getProjectGantt. Good.

Potential issue no v-html/innerHTML. We use custom_popup_html returning string. No v-html. We use replaceChildren. Good.

Potential issue `el-alert` default slot maybe button size. Good.

Potential issue `el-radio-group` `@change` type with `handleViewModeChange` function accepting unknown may not be accepted by vue-tsc because Event handler has explicit type? In template, not strict? But vue-tsc validates event. We can define `function handleViewModeChange(mode: string | number | boolean | undefined): void` to match. Better. Use this:
```
function handleViewModeChange(mode: string | number | boolean | undefined): void {
  if (mode !== 'Day' && mode !== 'Week' && mode !== 'Month') return;
  viewMode.value = mode;
  ganttInstance?.change_view_mode(mode);
}
```
This is safer. No any. Spec says signature only 3 modes but UI emits exactly modes. Good. We'll use this. Should we type parameter as `unknown`? This function matches. Use possibly `mode: unknown` but let's use union plus undefined. In template, EP event maybe `string | number | boolean | undefined`; our parameter same. Good.

`el-radio-group` v-model is `viewMode` type `'Day' | 'Week' | 'Month'`; EP model accepted.

Potential issue `custom_popup_html` return string with untrusted `lagText` but lag number. fine.

Potential issue `readonly: true` and `language: 'zh'` options in d.ts. Good.

Potential issue `on_click` type if FrappeGanttTask optional `dependencies` etc. We call router. Good.

Now generate final response. Need be concise but full. Ensure no extraneous text after file blocks.

Let's write meta then files.

Need perhaps include `ProjectDetailView.vue` full file with all original content. We'll copy from provided, making only those changes. This is lengthy but required. Ensure no mistakes.

Let's start writing.

Potential issue in ProjectDetailView.vue template: Do we add `ProjectGantt` after members tab pane or before? Spec says at end. Good.

Need update `initTabFromQuery` order. Good.

Now proceed.

</details>

{"status":"DONE_WITH_CONCERNS","files":["apps/web/package.json","apps/web/src/views/projects/ProjectGantt.vue","apps/web/src/views/projects/ProjectGantt.spec.ts","apps/web/src/views/projects/gantt-mapping.ts","apps/web/src/views/projects/gantt-mapping.spec.ts","apps/web/src/types/frappe-gantt.d.ts","apps/web/src/views/projects/ProjectDetailView.vue","apps/web/src/api/projects.ts"],"needs":[],"concerns":["规格要求 todayString() 使用 new Date()，与全局规则“业务代码不得直接 new Date()”冲突；前端无可用 Clock 注入，本实现按 PRJ-06A 规格使用本地 Date。","frappe-gantt 1.4.0 的 DOM 选择器（.bar）与 popup API 未能在此环境用浏览器实际核验，已按规格提供的写法实现；如实际渲染结构不同，需后续浏览器检查调整选择器。"],"self_review":"已按 PRJ-06A 规格实现：package.json 仅新增 frappe-gantt 1.4.0；新增映射、组件、类型声明、API 与测试；ProjectDetailView 仅新增甘特页签并支持 ?tab=gantt；已有行为与测试未改动；未使用 any/@ts-ignore/v-html；未输出 pnpm-lock.yaml。"}

<<<FILE path="apps/web/package.json">>>
{
  "name": "@rdw/web",
  "version": "0.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "build": "vite build",
    "typecheck": "vue-tsc --noEmit -p tsconfig.json",
    "test": "vitest run --passWithNoTests",
    "dev": "vite"
  },
  "dependencies": {
    "@element-plus/icons-vue": "^2.3.2",
    "@iconify/vue": "4.2.0",
    "@pureadmin/table": "^3.3.0",
    "@pureadmin/utils": "^2.6.4",
    "@rdw/shared": "workspace:*",
    "@vueuse/core": "^14.4.0",
    "@vueuse/motion": "^3.0.3",
    "animate.css": "^4.1.1",
    "axios": "^1.22.0",
    "dayjs": "^1.11.23",
    "echarts": "^5.6.0",
    "element-plus": "^2.14.9",
    "frappe-gantt": "1.4.0",
    "js-cookie": "^3.0.8",
    "localforage": "^1.10.0",
    "mitt": "^3.0.1",
    "nprogress": "^0.2.0",
    "path-browserify": "^1.0.1",
    "pinia": "^3.0.4",
    "pinyin-pro": "^3.29.5",
    "qs": "^6.17.2",
    "responsive-storage": "^2.2.0",
    "sortablejs": "^1.15.7",
    "tippy.js": "^6.3.7",
    "vue": "^3.5.13",
    "vue-router": "^4.6.5",
    "vue-tippy": "^6.8.0",
    "vue-types": "^6.0.0"
  },
  "devDependencies": {
    "@iconify-json/ep": "^1.2.4",
    "@iconify-json/ri": "^1.2.10",
    "@tailwindcss/vite": "^4.3.5",
    "@types/js-cookie": "^3.0.6",
    "@types/node": "^20.19.43",
    "@types/nprogress": "^0.2.3",
    "@types/path-browserify": "^1.0.3",
    "@types/qs": "^6.15.1",
    "@types/sortablejs": "^1.15.9",
    "@vitejs/plugin-vue": "^6.1.1",
    "@vitejs/plugin-vue-jsx": "^5.1.7",
    "@vue/test-utils": "^2.6.0",
    "boxen": "^8.0.1",
    "cssnano": "^7.1.9",
    "gradient-string": "^3.0.0",
    "jsdom": "^26.1.0",
    "postcss": "^8.5.34",
    "rollup-plugin-visualizer": "^6.0.11",
    "sass": "^1.109.0",
    "tailwindcss": "^4.3.5",
    "typescript": "~5.9.3",
    "unplugin-icons": "^22.5.0",
    "vite": "^7.3.8",
    "vite-plugin-cdn-import": "^1.0.1",
    "vite-plugin-compression": "^0.5.1",
    "vite-plugin-remove-console": "^2.2.0",
    "vite-plugin-router-warn": "^1.0.0",
    "vite-svg-loader": "^5.1.3",
    "vitest": "^3.2.7",
    "vue-tsc": "^3.4.1"
  },
  "engines": {
    "node": ">=22.12.0"
  }
}
<<<END>>>

<<<FILE path="apps/web/src/views/projects/gantt-mapping.ts">>>
import type { ProjectGanttTask } from '../../api/projects';

export interface GanttTask {
  id: string;
  name: string;
  start: string;
  end: string;
  progress: number;
  dependencies: string;
  custom_class: string;
}

export interface UnscheduledTask {
  id: number;
  task_no: string;
  title: string;
}

export interface GanttMappingResult {
  tasks: GanttTask[];
  unscheduled: UnscheduledTask[];
}

function hasDate(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== '';
}

function taskProgress(task: ProjectGanttTask): number {
  if (task.status === 'accepted' || task.status === 'closed') {
    return 100;
  }
  return Number(task.progress) || 0;
}

function taskClass(task: ProjectGanttTask, today: string): string {
  if (task.status === 'accepted' || task.status === 'closed') {
    return 'gantt-done';
  }
  if (task.status === 'blocked') {
    return 'gantt-blocked';
  }
  if (task.due_date < today) {
    return 'gantt-overdue';
  }
  return 'gantt-normal';
}

export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function toGanttTasks(
  rows: ProjectGanttTask[],
  today: string,
): GanttMappingResult {
  const scheduledRows = rows.filter(
    (row) => hasDate(row.start_date) && hasDate(row.due_date),
  );
  const scheduledIds = new Set(scheduledRows.map((row) => row.id));

  const tasks: GanttTask[] = scheduledRows.map((row) => ({
    id: String(row.id),
    name: `${row.title}（${row.owner_name}）`,
    start: row.start_date,
    end: row.due_date,
    progress: taskProgress(row),
    dependencies:
      row.predecessor_task_id !== null &&
      scheduledIds.has(row.predecessor_task_id)
        ? String(row.predecessor_task_id)
        : '',
    custom_class: taskClass(row, today),
  }));

  const unscheduled: UnscheduledTask[] = rows
    .filter((row) => !hasDate(row.start_date) || !hasDate(row.due_date))
    .map((row) => ({
      id: row.id,
      task_no: row.task_no,
      title: row.title,
    }));

  return { tasks, unscheduled };
}
<<<END>>>

<<<FILE path="apps/web/src/types/frappe-gantt.d.ts">>>
declare module 'frappe-gantt' {
  export interface FrappeGanttTask {
    id: string;
    name: string;
    start: string;
    end: string;
    progress: number;
    dependencies?: string;
    custom_class?: string;
  }

  export interface FrappeGanttOptions {
    view_mode?: 'Day' | 'Week' | 'Month';
    readonly?: boolean;
    language?: string;
    on_click?: (task: FrappeGanttTask) => void;
    on_date_change?: (task: FrappeGanttTask, start: string, end: string) => void;
    custom_popup_html?: (task: FrappeGanttTask) => string;
    popup?: (task: FrappeGanttTask) => string;
  }

  export default class Gantt {
    constructor(
      element: HTMLElement | string,
      tasks: FrappeGanttTask[],
      options?: FrappeGanttOptions,
    );
    change_view_mode(mode: 'Day' | 'Week' | 'Month'): void;
  }
}

declare module 'frappe-gantt/dist/frappe-gantt.css';
<<<END>>>

<<<FILE path="apps/web/src/views/projects/ProjectGantt.vue">>>
<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import Gantt from 'frappe-gantt';
import 'frappe-gantt/dist/frappe-gantt.css';
import { ApiError } from '../../api/client';
import { getProjectGantt, type ProjectGanttTask } from '../../api/projects';
import {
  escapeHtml,
  toGanttTasks,
  type GanttTask,
  type UnscheduledTask,
} from './gantt-mapping';

const props = defineProps<{
  projectId: string | number;
  canManage: boolean; // 本任务只读，先接收不使用（PRJ-06B 拖拽用）
  status: string; // 本任务只读，先接收不使用（PRJ-06B 拖拽用）
}>();

const router = useRouter();

const loading = ref(true);
const error = ref('');
const ganttTasks = ref<GanttTask[]>([]);
const unscheduled = ref<UnscheduledTask[]>([]);
const viewMode = ref<'Day' | 'Week' | 'Month'>('Day');
const ganttEl = ref<HTMLElement | null>(null);
let ganttInstance: Gantt | null = null;
// 保存后端原始任务列表，用于 popup 中查 predecessor_lag_days。
const rawTasks = ref<ProjectGanttTask[]>([]);

function todayString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function messageOf(cause: unknown, fallback = '操作失败，请稍后重试'): string {
  return cause instanceof ApiError ? cause.message : fallback;
}

function destroyGantt(): void {
  if (ganttInstance) {
    ganttInstance = null;
  }
  if (ganttEl.value) {
    ganttEl.value.replaceChildren();
  }
}

function renderGantt(): void {
  destroyGantt();
  if (ganttTasks.value.length === 0 || !ganttEl.value) return;

  ganttInstance = new Gantt(ganttEl.value, ganttTasks.value, {
    view_mode: viewMode.value,
    readonly: true,
    language: 'zh',
    on_click: (task) => {
      void router.push(`/tasks/${task.id}`);
    },
    custom_popup_html: (task) => {
      // 所有来自接口的文本先转义，避免 XSS。
      const row = rawTasks.value.find((item) => String(item.id) === task.id);
      const lag = row?.predecessor_lag_days ?? 0;
      const lagText = lag > 0 ? `<p>前置延期 ${lag} 天</p>` : '';
      return `<div>${escapeHtml(task.name)}</div>${lagText}`;
    },
  });
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    const response = await getProjectGantt(props.projectId);
    rawTasks.value = response.tasks;
    const result = toGanttTasks(response.tasks, todayString());
    ganttTasks.value = result.tasks;
    unscheduled.value = result.unscheduled;
    await nextTick();
    renderGantt();
  } catch (cause) {
    error.value = messageOf(cause, '加载甘特图失败，请稍后重试');
  } finally {
    loading.value = false;
  }
}

function handleViewModeChange(
  mode: string | number | boolean | undefined,
): void {
  if (mode !== 'Day' && mode !== 'Week' && mode !== 'Month') return;
  viewMode.value = mode;
  ganttInstance?.change_view_mode(mode);
}

onMounted(() => {
  void load();
});

onBeforeUnmount(() => {
  destroyGantt();
});
</script>

<template>
  <section class="project-gantt">
    <el-skeleton v-if="loading" :rows="6" animated />

    <el-alert
      v-else-if="error"
      type="error"
      :title="error"
      show-icon
      :closable="false"
    >
      <template #default>
        <el-button size="small" type="primary" @click="load">重试</el-button>
      </template>
    </el-alert>

    <template v-else>
      <div v-if="ganttTasks.length === 0" class="project-gantt-empty">
        <el-empty description="暂无可排期的任务" />
      </div>

      <template v-else>
        <div class="project-gantt-toolbar">
          <el-radio-group
            v-model="viewMode"
            size="small"
            @change="handleViewModeChange"
          >
            <el-radio-button value="Day">日</el-radio-button>
            <el-radio-button value="Week">周</el-radio-button>
            <el-radio-button value="Month">月</el-radio-button>
          </el-radio-group>
        </div>

        <div ref="ganttEl" class="project-gantt-chart"></div>
      </template>

      <div v-if="unscheduled.length > 0" class="project-gantt-unscheduled">
        <p class="project-gantt-unscheduled-title">
          未排期任务 {{ unscheduled.length }} 个
        </p>
        <ul>
          <li v-for="item in unscheduled" :key="item.id">
            {{ item.task_no }} {{ item.title }}
          </li>
        </ul>
      </div>
    </template>
  </section>
</template>

<style scoped>
.project-gantt {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.project-gantt-toolbar {
  display: flex;
  align-items: center;
  justify-content: flex-end;
}

.project-gantt-chart {
  min-height: 200px;
}

.project-gantt-unscheduled {
  padding: var(--space-3);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  background: var(--surface);
}

.project-gantt-unscheduled-title {
  margin: 0 0 var(--space-2);
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--fg);
}

.project-gantt-unscheduled ul {
  margin: 0;
  padding-left: 18px;
  font-size: var(--text-xs);
  color: var(--muted);
}

.project-gantt-chart :deep(.gantt-normal .bar) {
  fill: var(--accent);
}

.project-gantt-chart :deep(.gantt-done .bar) {
  fill: var(--state-success);
}

.project-gantt-chart :deep(.gantt-blocked .bar) {
  fill: var(--muted);
}

.project-gantt-chart :deep(.gantt-overdue .bar) {
  fill: var(--state-danger);
}
</style>
<<<END>>>

<<<FILE path="apps/web/src/views/projects/ProjectGantt.spec.ts">>>
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { nextTick } from 'vue';
import ElementPlus from 'element-plus';
import Gantt from 'frappe-gantt';
import type { FrappeGanttOptions, FrappeGanttTask } from 'frappe-gantt';
import ProjectGantt from './ProjectGantt.vue';
import { getProjectGantt } from '../../api/projects';
import type { ProjectGanttTask as ApiGanttTask } from '../../api/projects';
import { ApiError } from '../../api/client';

const routerMocks = vi.hoisted(() => ({
  push: vi.fn(),
}));

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: routerMocks.push }),
}));

vi.mock('frappe-gantt', () => {
  return {
    default: vi.fn().mockImplementation(() => ({
      change_view_mode: vi.fn(),
    })),
  };
});

vi.mock('../../api/projects', () => ({
  getProjectGantt: vi.fn(),
}));

type MockFn = ReturnType<typeof vi.fn>;

interface GanttInstanceMock {
  change_view_mode: MockFn;
}

const mockedGantt = vi.mocked(Gantt);
const mockedGetProjectGantt = vi.mocked(getProjectGantt);

function makeApiGanttTask(
  overrides: Partial<ApiGanttTask> = {},
): ApiGanttTask {
  return {
    id: 100,
    task_no: 'T-001',
    title: '实现登录接口',
    owner_id: 10,
    owner_name: '张三',
    status: 'active',
    progress: 50,
    start_date: '2025-01-01',
    due_date: '2025-01-15',
    predecessor_task_id: null,
    predecessor_lag_days: 0,
    ...overrides,
  };
}

function makeResponse(tasks: ApiGanttTask[]) {
  return {
    project: {
      id: 1,
      code: 'PRJ-001',
      name: '研发工作台',
      status: 'active',
    },
    can_manage: true,
    tasks,
  };
}

const mountedWrappers: ReturnType<typeof mount>[] = [];

function mountGantt() {
  const wrapper = mount(ProjectGantt, {
    attachTo: document.body,
    props: {
      projectId: '1',
      canManage: true,
      status: 'active',
    },
    global: {
      plugins: [ElementPlus],
    },
  });
  mountedWrappers.push(wrapper);
  return wrapper;
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedGetProjectGantt.mockReset();
});

afterEach(() => {
  for (const wrapper of mountedWrappers.splice(0)) {
    wrapper.unmount();
  }
  document.body.innerHTML = '';
});

describe('ProjectGantt', () => {
  it('加载成功后创建 Gantt，传入 tasks 数量正确、readonly=true', async () => {
    mockedGetProjectGantt.mockResolvedValue(
      makeResponse([
        makeApiGanttTask(),
        makeApiGanttTask({
          id: 101,
          task_no: 'T-002',
          title: '实现鉴权接口',
          owner_id: 11,
          owner_name: '李四',
          status: 'todo',
          progress: 0,
          start_date: '2025-01-16',
          due_date: '2025-01-20',
          predecessor_task_id: 100,
          predecessor_lag_days: 2,
        }),
      ]),
    );

    mountGantt();
    await flushPromises();
    await nextTick();

    expect(mockedGetProjectGantt).toHaveBeenCalledTimes(1);
    expect(mockedGantt).toHaveBeenCalledTimes(1);

    const firstCall = mockedGantt.mock.calls[0];
    if (!firstCall) throw new Error('Gantt 未被调用');

    const tasks = firstCall[1] as FrappeGanttTask[] | undefined;
    const options = firstCall[2] as FrappeGanttOptions | undefined;

    expect(tasks ?? []).toHaveLength(2);
    expect(options?.readonly).toBe(true);
    expect(options?.view_mode).toBe('Day');
  });

  it('空数据显示 ElEmpty 且不创建 Gantt', async () => {
    mockedGetProjectGantt.mockResolvedValue(makeResponse([]));

    const wrapper = mountGantt();
    await flushPromises();

    expect(mockedGantt).not.toHaveBeenCalled();
    expect(wrapper.find('.el-empty').exists()).toBe(true);
    expect(wrapper.text()).toContain('暂无可排期的任务');
  });

  it('切换视图调用 change_view_mode', async () => {
    mockedGetProjectGantt.mockResolvedValue(
      makeResponse([makeApiGanttTask()]),
    );

    const wrapper = mountGantt();
    await flushPromises();
    await nextTick();

    const weekLabel = wrapper
      .findAll('.el-radio-button')
      .find((item) => item.text() === '周');
    if (!weekLabel) throw new Error('未找到周按钮');
    await weekLabel.trigger('click');

    const firstResult = mockedGantt.mock.results[0];
    if (!firstResult) throw new Error('Gantt 未创建实例');
    const instance = firstResult.value as GanttInstanceMock | undefined;
    if (!instance) throw new Error('Gantt 实例为空');

    expect(instance.change_view_mode).toHaveBeenCalledWith('Week');
  });

  it('加载失败显示 ElAlert 错误信息', async () => {
    mockedGetProjectGantt.mockRejectedValue(
      new ApiError({
        code: 'PERM_FORBIDDEN',
        message: '没有操作权限',
        status: 403,
      }),
    );

    const wrapper = mountGantt();
    await flushPromises();

    expect(wrapper.find('.el-alert').exists()).toBe(true);
    expect(wrapper.text()).toContain('没有操作权限');
  });

  it('点击任务条跳转 /tasks/:id', async () => {
    mockedGetProjectGantt.mockResolvedValue(
      makeResponse([makeApiGanttTask()]),
    );

    mountGantt();
    await flushPromises();
    await nextTick();

    const firstCall = mockedGantt.mock.calls[0];
    if (!firstCall) throw new Error('Gantt 未被调用');
    const options = firstCall[2] as FrappeGanttOptions | undefined;
    if (!options?.on_click) throw new Error('未注册 on_click');

    const clickTask: FrappeGanttTask = {
      id: '100',
      name: '实现登录接口（张三）',
      start: '2025-01-01',
      end: '2025-01-15',
      progress: 50,
      dependencies: '',
      custom_class: 'gantt-normal',
    };
    options.on_click(clickTask);

    expect(routerMocks.push).toHaveBeenCalledWith('/tasks/100');
  });
});
<<<END>>>

<<<FILE path="apps/web/src/views/projects/gantt-mapping.spec.ts">>>
import { describe, expect, it } from 'vitest';
import {
  escapeHtml,
  toGanttTasks,
} from './gantt-mapping';
import type { ProjectGanttTask } from '../../api/projects';

function makeRow(overrides: Partial<ProjectGanttTask> = {}): ProjectGanttTask {
  return {
    id: 100,
    task_no: 'T-001',
    title: '任务A',
    owner_id: 10,
    owner_name: '张三',
    status: 'active',
    progress: 50,
    start_date: '2025-01-01',
    due_date: '2025-01-15',
    predecessor_task_id: null,
    predecessor_lag_days: 0,
    ...overrides,
  };
}

describe('toGanttTasks', () => {
  it('正常映射：日期完整、前置在列表、进度取字段值', () => {
    const rows: ProjectGanttTask[] = [
      makeRow({
        id: 100,
        title: '实现登录接口',
        owner_name: '张三',
        status: 'active',
        progress: 50,
        start_date: '2025-01-01',
        due_date: '2025-01-15',
      }),
      makeRow({
        id: 101,
        task_no: 'T-002',
        title: '实现鉴权接口',
        owner_name: '李四',
        status: 'todo',
        progress: 0,
        start_date: '2025-01-16',
        due_date: '2025-01-20',
        predecessor_task_id: 100,
        predecessor_lag_days: 2,
      }),
    ];

    const result = toGanttTasks(rows, '2025-01-10');

    expect(result.tasks).toHaveLength(2);
    expect(result.unscheduled).toHaveLength(0);
    expect(result.tasks[0]).toMatchObject({
      id: '100',
      name: '实现登录接口（张三）',
      start: '2025-01-01',
      end: '2025-01-15',
      progress: 50,
      dependencies: '',
      custom_class: 'gantt-normal',
    });
    expect(result.tasks[1]).toMatchObject({
      id: '101',
      name: '实现鉴权接口（李四）',
      dependencies: '100',
    });
  });

  it('缺日期任务进 unscheduled', () => {
    const rows: ProjectGanttTask[] = [
      makeRow({ start_date: '' }),
    ];

    const result = toGanttTasks(rows, '2025-01-10');

    expect(result.tasks).toHaveLength(0);
    expect(result.unscheduled).toHaveLength(1);
    expect(result.unscheduled[0]).toMatchObject({
      id: 100,
      task_no: 'T-001',
      title: '任务A',
    });
  });

  it('前置任务不在可排期列表时不写依赖', () => {
    const rows: ProjectGanttTask[] = [
      makeRow(),
      makeRow({
        id: 101,
        predecessor_task_id: 999,
      }),
    ];

    const result = toGanttTasks(rows, '2025-01-10');
    const task = result.tasks.find((item) => item.id === '101');

    expect(task?.dependencies).toBe('');
  });

  it('已验收任务 progress=100、class=gantt-done', () => {
    const result = toGanttTasks(
      [makeRow({ status: 'accepted', progress: 80 })],
      '2025-01-10',
    );

    expect(result.tasks[0]?.progress).toBe(100);
    expect(result.tasks[0]?.custom_class).toBe('gantt-done');
  });

  it('阻塞任务 class=gantt-blocked', () => {
    const result = toGanttTasks(
      [
        makeRow({
          status: 'blocked',
          due_date: '2025-01-03',
        }),
      ],
      '2025-01-10',
    );

    expect(result.tasks[0]?.custom_class).toBe('gantt-blocked');
  });

  it('逾期任务 class=gantt-overdue', () => {
    const result = toGanttTasks(
      [
        makeRow({
          status: 'active',
          due_date: '2025-01-09',
        }),
      ],
      '2025-01-10',
    );

    expect(result.tasks[0]?.custom_class).toBe('gantt-overdue');
  });

  it('end == today 不算逾期', () => {
    const result = toGanttTasks(
      [
        makeRow({
          status: 'active',
          due_date: '2025-01-10',
        }),
      ],
      '2025-01-10',
    );

    expect(result.tasks[0]?.custom_class).toBe('gantt-normal');
  });

  it('name 格式为「标题（负责人）」', () => {
    const result = toGanttTasks(
      [makeRow({ title: '任务A', owner_name: '张三' })],
      '2025-01-10',
    );

    expect(result.tasks[0]?.name).toBe('任务A（张三）');
  });
});

describe('escapeHtml', () => {
  it('转义 & < > " \'', () => {
    const input = '<script>alert("x&y")</script>';

    expect(escapeHtml(input)).toBe(
      '&lt;script&gt;alert(&quot;x&amp;y&quot;)&lt;/script&gt;',
    );
  });

  it('标题含 <script> 时 popup 输出被转义', () => {
    const result = toGanttTasks(
      [
        makeRow({
          title: '<script>alert(1)</script>',
          owner_name: '张三',
        }),
      ],
      '2025-01-10',
    );
    const task = result.tasks[0];
    if (!task) throw new Error('未映射任务');

    const escaped = escapeHtml(task.name);

    expect(escaped).not.toContain('<script>');
    expect(escaped).toContain('&lt;script&gt;');
  });
});
<<<END>>>

<<<FILE path="apps/web/src/views/projects/ProjectDetailView.vue">>>
<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { MoreFilled } from '@element-plus/icons-vue';
import { ApiError } from '../../api/client';
import {
  addProjectMember,
  deleteProject,
  getProject,
  listMemberOptions,
  listProjectStatusLogs,
  listProjectTasks,
  removeProjectMember,
  updateProject,
  type MemberOption,
  type ProjectDetail,
  type ProjectStatusLog,
  type ProjectTask,
} from '../../api/projects';
import { confirmDanger } from '../../utils/confirm';
import ProjectFormDialog from './ProjectFormDialog.vue';
import ProjectStatusDialog from './ProjectStatusDialog.vue';
import ProjectGantt from './ProjectGantt.vue';

type ElTagType = 'primary' | 'success' | 'warning' | 'info' | 'danger';
type ProjectStatusAction = 'pause' | 'resume' | 'complete' | 'reopen' | 'cancel';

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
const activeTab = ref<'overview' | 'tasks' | 'members' | 'gantt'>('overview');

const showEditDialog = ref(false);
const statusDialogVisible = ref(false);
const statusDialogAction = ref<ProjectStatusAction>('pause');
const deliverableSaving = ref(false);

const memberOptions = ref<MemberOption[]>([]);
const memberOptionsLoading = ref(false);
const memberOptionsError = ref('');
const addMemberVisible = ref(false);
const addMemberSubmitting = ref(false);
const addMemberForm = reactive<{
  user_id: number | null;
  member_role: 'member' | 'observer';
}>({
  user_id: null,
  member_role: 'member',
});

const projectId = computed(() => String(route.params.id ?? ''));

const canManage = computed(() => project.value?.can_manage ?? false);

const canEditDeliverables = computed(
  () =>
    canManage.value &&
    (project.value?.status === 'active' || project.value?.status === 'paused'),
);

const mainStatusAction = computed<ProjectStatusAction | null>(() => {
  if (!canManage.value || !project.value) return null;
  if (project.value.status === 'active') return 'complete';
  if (project.value.status === 'paused') return 'resume';
  if (project.value.status === 'completed') return 'reopen';
  return null;
});

const mainActionLabel = computed(() => {
  switch (mainStatusAction.value) {
    case 'complete':
      return '完成';
    case 'resume':
      return '恢复';
    case 'reopen':
      return '重新打开';
    default:
      return '';
  }
});

const moreActions = computed<
  Array<{ command: string; label: string; danger?: boolean }>
>(() => {
  if (!canManage.value || !project.value) return [];
  const status = project.value.status;
  const actions: Array<{ command: string; label: string; danger?: boolean }> =
    [];

  if (status === 'active' || status === 'paused' || status === 'completed') {
    actions.push({ command: 'edit', label: '编辑' });
  }
  if (status === 'active') {
    actions.push({ command: 'pause', label: '暂停' });
  }
  if (status === 'active' || status === 'paused') {
    actions.push({ command: 'cancel', label: '取消', danger: true });
  }
  actions.push({ command: 'delete', label: '删除', danger: true });

  return actions;
});

const availableMemberOptions = computed(() => {
  const existingIds = (project.value?.members ?? []).map(
    (member) => member.user_id,
  );
  return memberOptions.value.filter(
    (option) => !existingIds.includes(option.id),
  );
});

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
  if (tab === 'tasks' || tab === 'members' || tab === 'gantt') {
    activeTab.value = tab;
  } else {
    activeTab.value = 'overview';
  }
}

function handleTabChange(name: string | number): void {
  const value = String(name);
  if (
    value !== 'overview' &&
    value !== 'tasks' &&
    value !== 'members' &&
    value !== 'gantt'
  ) {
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
    statusLogs.value = [];
  }

  loading.value = false;
}

function goProjectList(): void {
  void router.push('/projects');
}

function openStatusDialog(action: ProjectStatusAction): void {
  statusDialogAction.value = action;
  statusDialogVisible.value = true;
}

function openMainAction(): void {
  if (mainStatusAction.value) {
    openStatusDialog(mainStatusAction.value);
  }
}

function handleMoreCommand(command: string): void {
  if (command === 'edit') {
    showEditDialog.value = true;
  } else if (command === 'pause') {
    openStatusDialog('pause');
  } else if (command === 'cancel') {
    openStatusDialog('cancel');
  } else if (command === 'delete') {
    void handleDeleteProject();
  }
}

async function handleStatusDone(): Promise<void> {
  await load();
}

async function handleProjectSaved(): Promise<void> {
  showEditDialog.value = false;
  await load();
}

async function handleDeleteProject(): Promise<void> {
  const current = project.value;
  if (!current) return;

  const ok = await confirmDanger(
    '确认删除该项目？删除后项目将不可见，此操作不可撤销。',
    { title: '删除项目', confirmText: '删除' },
  );
  if (!ok) return;

  try {
    await deleteProject(current.id);
    ElMessage.success('项目已删除');
    await router.push('/projects');
  } catch (cause) {
    ElMessage.error(messageOf(cause, '删除项目失败，请稍后重试'));
  }
}

async function onDeliverableChange(
  index: number,
  checked: boolean,
): Promise<void> {
  const current = project.value;
  if (!current || deliverableSaving.value) return;

  const previous = current.deliverables[index]?.done ?? false;
  current.deliverables[index] = {
    ...current.deliverables[index],
    done: checked,
  };

  deliverableSaving.value = true;
  try {
    const updated = await updateProject(current.id, {
      deliverables: current.deliverables.map((item) => ({
        text: item.text,
        done: item.done,
      })),
    });
    project.value = updated;
    ElMessage.success('交付物状态已更新');
  } catch (cause) {
    if (project.value) {
      project.value.deliverables[index] = {
        ...project.value.deliverables[index],
        done: previous,
      };
    }
    ElMessage.error(messageOf(cause, '更新交付物失败，请稍后重试'));
  } finally {
    deliverableSaving.value = false;
  }
}

async function loadMemberOptionsData(): Promise<void> {
  if (memberOptionsLoading.value) return;
  memberOptionsLoading.value = true;
  memberOptionsError.value = '';
  try {
    memberOptions.value = await listMemberOptions();
  } catch (cause) {
    memberOptionsError.value = messageOf(cause, '加载成员选项失败');
  } finally {
    memberOptionsLoading.value = false;
  }
}

function openAddMemberDialog(): void {
  addMemberForm.user_id = null;
  addMemberForm.member_role = 'member';
  addMemberVisible.value = true;
  void loadMemberOptionsData();
}

async function confirmAddMember(): Promise<void> {
  const current = project.value;
  if (!current || addMemberSubmitting.value) return;

  if (addMemberForm.user_id === null) {
    ElMessage.error('请选择成员');
    return;
  }

  addMemberSubmitting.value = true;
  try {
    await addProjectMember(current.id, {
      user_id: addMemberForm.user_id,
      member_role: addMemberForm.member_role,
    });
    ElMessage.success('成员已添加');
    addMemberVisible.value = false;
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause, '添加成员失败，请稍后重试'));
  } finally {
    addMemberSubmitting.value = false;
  }
}

interface RemoveMemberTarget {
  user_id: number;
  display_name: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function toRemoveMemberTarget(value: unknown): RemoveMemberTarget | null {
  if (!isRecord(value)) return null;
  if (
    typeof value.user_id !== 'number' ||
    typeof value.display_name !== 'string'
  ) {
    return null;
  }
  return { user_id: value.user_id, display_name: value.display_name };
}

async function handleRemoveMember(row: unknown): Promise<void> {
  const member = toRemoveMemberTarget(row);
  const current = project.value;
  if (!member || !current) return;

  const ok = await confirmDanger(
    `确认移除成员「${member.display_name}」吗？`,
    { title: '移除成员', confirmText: '移除' },
  );
  if (!ok) return;

  try {
    await removeProjectMember(current.id, member.user_id);
    ElMessage.success('成员已移除');
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause, '移除成员失败，请稍后重试'));
  }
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

          <el-button
            v-if="mainStatusAction"
            type="primary"
            data-testid="project-main-action"
            @click="openMainAction"
          >
            {{ mainActionLabel }}
          </el-button>

          <el-dropdown
            v-if="moreActions.length > 0"
            trigger="click"
            @command="handleMoreCommand"
          >
            <el-button
              size="small"
              :icon="MoreFilled"
              data-testid="project-more-actions"
            >
              更多
            </el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item
                  v-for="item in moreActions"
                  :key="item.command"
                  :command="item.command"
                  :divided="item.danger"
                >
                  <span :class="{ 'project-danger-item': item.danger }">
                    {{ item.label }}
                  </span>
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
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
                      <el-checkbox
                        v-if="canEditDeliverables"
                        :model-value="item.done"
                        :disabled="deliverableSaving"
                        @change="
                          (checked) => onDeliverableChange(index, Boolean(checked))
                        "
                      >
                        <span class="project-deliverable-text">
                          {{ item.text }}
                        </span>
                      </el-checkbox>
                      <template v-else>
                        <span
                          class="project-deliverable-mark"
                          aria-hidden="true"
                        >
                          {{ item.done ? '✓' : '○' }}
                        </span>
                        <span class="project-deliverable-text">
                          {{ item.text }}
                        </span>
                      </template>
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
                  <div class="project-member-card-head">
                    <h2>成员</h2>
                    <el-button
                      v-if="project.can_manage"
                      type="primary"
                      size="small"
                      data-testid="project-add-member"
                      @click="openAddMemberDialog"
                    >
                      添加成员
                    </el-button>
                  </div>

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
                      <el-table-column
                        v-if="project.can_manage"
                        label="操作"
                        width="90"
                      >
                        <template #default="{ row }">
                          <el-button
                            v-if="!row.is_pm"
                            link
                            type="danger"
                            size="small"
                            data-testid="project-remove-member"
                            @click="handleRemoveMember(row)"
                          >
                            移除
                          </el-button>
                        </template>
                      </el-table-column>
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

            <el-tab-pane label="甘特" name="gantt">
              <div v-if="activeTab === 'gantt'" class="project-tab-panel">
                <ProjectGantt
                  :project-id="projectId"
                  :can-manage="project?.can_manage ?? false"
                  :status="project?.status ?? ''"
                />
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

      <ProjectFormDialog
        v-if="showEditDialog"
        v-model="showEditDialog"
        mode="edit"
        :project="project"
        @saved="handleProjectSaved"
        @cancel="showEditDialog = false"
      />

      <ProjectStatusDialog
        v-if="statusDialogVisible"
        v-model="statusDialogVisible"
        :action="statusDialogAction"
        :project="project"
        @done="handleStatusDone"
        @cancel="statusDialogVisible = false"
      />

      <el-dialog
        v-model="addMemberVisible"
        title="添加成员"
        width="420px"
        destroy-on-close
        append-to-body
        class="project-add-member-dialog"
      >
        <el-form label-position="top" @submit.prevent>
          <el-form-item label="成员" required>
            <el-select
              v-model="addMemberForm.user_id"
              filterable
              placeholder="请选择成员"
              :loading="memberOptionsLoading"
              class="project-form-full"
            >
              <el-option
                v-for="option in availableMemberOptions"
                :key="option.id"
                :label="option.display_name"
                :value="option.id"
              />
              <template #empty>
                <span v-if="memberOptionsError">{{ memberOptionsError }}</span>
                <span v-else>暂无成员可选</span>
              </template>
            </el-select>
          </el-form-item>

          <el-form-item label="角色" required>
            <el-select
              v-model="addMemberForm.member_role"
              class="project-form-full"
            >
              <el-option label="成员" value="member" />
              <el-option label="观察者" value="observer" />
            </el-select>
          </el-form-item>
        </el-form>

        <template #footer>
          <el-button @click="addMemberVisible = false">取消</el-button>
          <el-button
            type="primary"
            :loading="addMemberSubmitting"
            @click="confirmAddMember"
          >
            确定
          </el-button>
        </template>
      </el-dialog>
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

.project-deliverable-item :deep(.el-checkbox) {
  display: flex;
  align-items: flex-start;
  gap: var(--space-2);
}

.project-deliverable-item :deep(.el-checkbox__label) {
  white-space: normal;
  line-height: 1.5;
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

.project-danger-item {
  color: var(--state-danger);
}

.project-member-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  margin-bottom: var(--space-3);
}

.project-member-card-head h2 {
  margin: 0;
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

.project-form-full {
  width: 100%;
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

<<<FILE path="apps/web/src/api/projects.ts">>>
import { get, patch, post, del } from './client';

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

export interface ProjectDeliverable {
  text: string;
  done: boolean;
}

export type ProjectDifficulty = 'S' | 'M' | 'L' | 'XL';
export type ProjectPriority = 'P0' | 'P1' | 'P2' | 'P3';

export interface MemberOption {
  id: number;
  display_name: string;
}

export interface ProjectCreatePayload {
  name: string;
  description?: string;
  difficulty?: ProjectDifficulty;
  priority?: ProjectPriority;
  pm_id: number;
  member_ids?: number[];
  deliverables?: string[];
}

export interface ProjectUpdatePayload {
  name?: string;
  description?: string;
  difficulty?: ProjectDifficulty;
  priority?: ProjectPriority;
  deliverables?: ProjectDeliverable[];
  pm_id?: number;
}

function normalizeMemberOption(row: Record<string, unknown>): MemberOption {
  return {
    id: toNumber(row.id),
    display_name: toText(row.display_name),
  };
}

export async function listMemberOptions(): Promise<MemberOption[]> {
  const response = await get<{ items: unknown }>('/projects/member-options');
  return asRecordList(response.items).map((item) =>
    normalizeMemberOption(item),
  );
}

export async function createProject(
  payload: ProjectCreatePayload,
): Promise<ProjectDetail> {
  const row = await post<ProjectDetail>('/projects', { body: payload });
  return normalizeProjectDetail(asRecord(row));
}

export async function updateProject(
  id: number,
  payload: ProjectUpdatePayload,
): Promise<ProjectDetail> {
  const row = await patch<ProjectDetail>(
    `/projects/${encodeURIComponent(String(id))}`,
    { body: payload },
  );
  return normalizeProjectDetail(asRecord(row));
}

export interface AddProjectMemberPayload {
  user_id: number;
  member_role?: 'member' | 'observer';
}

export interface ProjectStatusResult {
  project: ProjectDetail;
  shifted_task_ids?: number[];
  needs_manual_adjust?: number[];
  shift_workdays?: number;
  cancelled_task_ids?: number[];
}

function toNumberList(value: unknown): number[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => toNumber(item));
}

function normalizeProjectStatusResult(
  row: Record<string, unknown>,
): ProjectStatusResult {
  const result: ProjectStatusResult = {
    project: normalizeProjectDetail(asRecord(row.project)),
  };

  if (Array.isArray(row.shifted_task_ids)) {
    result.shifted_task_ids = toNumberList(row.shifted_task_ids);
  }
  if (Array.isArray(row.needs_manual_adjust)) {
    result.needs_manual_adjust = toNumberList(row.needs_manual_adjust);
  }
  if (Array.isArray(row.cancelled_task_ids)) {
    result.cancelled_task_ids = toNumberList(row.cancelled_task_ids);
  }
  if (
    row.shift_workdays !== undefined &&
    row.shift_workdays !== null &&
    row.shift_workdays !== ''
  ) {
    result.shift_workdays = toNumber(row.shift_workdays);
  }

  return result;
}

export async function deleteProject(id: number): Promise<void> {
  await del<void>(`/projects/${encodeURIComponent(String(id))}`);
}

export async function addProjectMember(
  id: number,
  payload: AddProjectMemberPayload,
): Promise<ProjectDetail> {
  const row = await post<ProjectDetail>(
    `/projects/${encodeURIComponent(String(id))}/members`,
    { body: payload },
  );
  return normalizeProjectDetail(asRecord(row));
}

export async function removeProjectMember(
  id: number,
  userId: number,
): Promise<void> {
  await del<void>(
    `/projects/${encodeURIComponent(String(id))}/members/${encodeURIComponent(String(userId))}`,
  );
}

export async function completeProject(
  id: number,
  reason?: string,
): Promise<ProjectDetail> {
  const body = reason === undefined ? { reason: '项目完成' } : { reason };
  const row = await post<ProjectDetail>(
    `/projects/${encodeURIComponent(String(id))}/complete`,
    { body },
  );
  return normalizeProjectDetail(asRecord(row));
}

export async function reopenProject(
  id: number,
  reason: string,
): Promise<ProjectDetail> {
  const row = await post<ProjectDetail>(
    `/projects/${encodeURIComponent(String(id))}/reopen`,
    { body: { reason } },
  );
  return normalizeProjectDetail(asRecord(row));
}

export async function pauseProject(
  id: number,
  reason: string,
): Promise<ProjectDetail> {
  const row = await post<ProjectDetail>(
    `/projects/${encodeURIComponent(String(id))}/pause`,
    { body: { reason } },
  );
  return normalizeProjectDetail(asRecord(row));
}

export async function resumeProject(
  id: number,
  reason: string,
): Promise<ProjectStatusResult> {
  const row = await post<ProjectStatusResult>(
    `/projects/${encodeURIComponent(String(id))}/resume`,
    { body: { reason } },
  );
  return normalizeProjectStatusResult(asRecord(row));
}

export async function cancelProject(
  id: number,
  reason: string,
): Promise<ProjectStatusResult> {
  const row = await post<ProjectStatusResult>(
    `/projects/${encodeURIComponent(String(id))}/cancel`,
    { body: { reason } },
  );
  return normalizeProjectStatusResult(asRecord(row));
}

export interface ProjectGanttTask {
  id: number;
  task_no: string;
  title: string;
  owner_id: number;
  owner_name: string;
  status: string;
  progress: number;
  start_date: string;
  due_date: string;
  predecessor_task_id: number | null;
  predecessor_lag_days: number;
}

export interface ProjectGanttResponse {
  project: {
    id: number;
    code: string;
    name: string;
    status: string;
  };
  can_manage: boolean;
  tasks: ProjectGanttTask[];
}

export function getProjectGantt(
  projectId: string | number,
): Promise<ProjectGanttResponse> {
  return get<ProjectGanttResponse>(
    `/projects/${encodeURIComponent(String(projectId))}/gantt`,
  );
}
<<<END>>>