# PRJ-05C 第 2 轮 frontend 原始回复（2026-12-16 03:01:58 北京时间）

<details><summary>思考过程</summary>

We need answer with JSON meta then file blocks. We need produce full files for three allowed paths: apps/web/src/views/projects/ProjectDetailView.vue, ProjectDetailView.spec.ts, apps/web/src/api/projects.ts. We must solve previous审核意见? It says上一轮没有任何 <<<FILE>>> 块或格式错误（必须直接输出...）元信息：{} weird. We need output now.

We need ensure all rules. Existing files provided as current tree maybe from previous round. They are already likely complete. Need examine for any issues with typecheck, lint, test. We can only modify those three. The current files appear close to finished. Need ensure strict TS no errors, tests pass.

Let's reason deeply about potential issues.

ProjectDetailView.vue currently uses `new Date(value)` and `Intl.DateTimeFormat`. System rules say时间一律注入 Clock? But frontend rules? The task says "时间一律注入 Clock（apps/api/src/common/clock，见签名清单）；不要自建时钟类，不要 new Date()/Date.now()" However this appears root AGENTS for backend? But task card includes same instruction. But frontend existing SupportDetailView uses new Date for formatting. clock is API back-end. For frontend, not sure can import apps/api src? No. In task says "时间一律注入 Clock（apps/api/src/common/clock，见签名清单）；不要自建时钟类，不要 new Date()/Date.now()" Yet existing files use `new Date(value)`. This is formatting a date parsed from string, not business current time. But strict rule "不要 new Date()" maybe applies business code. Frontend existing precedent uses new Date(value) in SupportDetailView and TaskDetailView; our file uses same. Should be okay? But task explicitly says don't new Date()/Date.now() maybe could cause review. However we cannot import API clock. We can avoid new Date() by string manipulation? For ISO timestamps, we can format without Date? `Intl.DateTimeFormat` needs Date. For date-only paused_at "2025-02-01T00:00:00.000Z" formatting to Asia/Shanghai date may require date conversion to be correct. Existing support uses new Date. We can preserve. Task says actual code precedence? Hmm.

We need output the files. But let's scrutinize test file.

Spec imports `ApiError` from '../api/client', but after vi.mock('../api/client', ...), the imported ApiError is mocked class okay. `vi.mock('../api/projects', ...)` mocks only getProject, listProjectTasks, listProjectStatusLogs, not type exports, but types erased. fine.

However test file imports `ApiError` from client in addition to mock; after hoisted mock, it should get mocked class because vi.mock factory. Fine.

Potential issue in spec `mountView` global plugins [ElementPlus]. `ProjectDetailView` template uses global ElementPlus components. fine. 
`switchTab`: `wrapper.findComponent({ name: 'ElTabs' }).vm.$emit('tab-change', name);` But `@tab-change` is emitted by `el-tabs` with TabPaneName. Does `activeTab` v-model update? Emitting 'tab-change' only invokes our handler; v-model update is `update:modelValue`, not emitted. `handleTabChange` sets activeTab = value so table shows. Good.

Potential issue: in test "show_points=false 时任务页签无积分列": `tableText = wrapper.find('.project-task-table').text()` might not exist? Since after switch tab, v-if activeTab tasks true. yes.
But when show_points false, table columns maybe hidden; `tableText` may contain numbers in title? "20"? Task title "实现登录接口", owner etc no 20. plan_days not shown. So fine. But `fixed_points` row isn't rendered in table. good.

Test "正常渲染概览信息与进度": Before mount, mocks set. `flushPromises`. The component's `load` uses Promise.allSettled; mocks return. Good.

Potential issue `routeMocks` created with `vi.hoisted`, then vi.mock define routeQuery as mutable object. In test reset routeQuery = {}. Good.

Potential issue `ApiError` in test class doesn't set `Object.setPrototypeOf`? not needed for instanceof? The component gets rejected with mock class instance from test, and `cause instanceof ApiError` uses imported mocked ApiError. The test does `new ApiError`. Good.

Potential issue component imports `ApiError` from '../../api/client'. That module is mocked. Fine.

Potential issue `listProjectTasks` signature in test mock resolved. fine.

Potential issue typecheck for test: `vi.mocked(getProject).mockResolvedValue(makeProject(...))` okay because imported `getProject` typed function. `vi.mock` factory returns mock function; vi.mocked gets type. fine.
Potential issue `routerMocks.replace` typed vi.fn; expect called with object. ok.

Potential issue ProjectDetailView.vue uses `project.show_points` but project maybe null in template in task table inside `v-else-if="project"` and nested tab panel. Vue template might not narrow project after v-else. In template using project.foo should be type-safe? Vue template typecheck with vue-tsc may flag `project` possibly null? But v-else-if establishes. Vue template checking likely narrows in v-if chain? It did in existing SupportDetail. However inside `<template v-else-if="project">` yes narrows. Good.

Potential issue `project.deliverables.length` etc okay.

Potential issue `el-tabs v-model activeTab` with union ref; fine.

Potential issue `el-tag :type="projectStatusMeta.type"`, computed type maybe `ElTagType` or string. fine.

Potential issue `el-button type="primary"` with empty string error? fine.

Potential issue test 404: `getProject` reject, listProjectTasks reject, statusLogs reject. Component's load uses Promise.allSettled, so no unhandled rejections. It sets notFound. Good.

Potential issue test "其他错误显示 ElAlert 错误文案": only getProject rejects, tasks/status logs remain resolved/default. Component's load: detail rejected, sets error, tasks empty, statuslogs []; loading false. Template error branch, fine.

Potential issue test "状态日志显示在概览页签底部": statuslogs fulfilled. Fine.

Potential issue use `ElAlert`? In template `el-alert` global component. fine.

Potential issue accessibility or focus? Not needed.

Potential issue `projectStatusText(log.from_status)` for from_status maybe null? type string; unknown returns original, fine.

Potential issue: The API file already exists with robust normalization. Good.

But we need see if any hidden issue from taskcard: "页码风格与模板现有页面 consistent..." Already. "Element Plus 已在 main.ts 全量注册" Our component doesn't import El components, uses kebab tags; okay. Could use el-tag etc. fine.

"禁止 window.prompt/..." none.

"详情页右侧属性面板" yes.

"每个页面五态：加载、空、错误、无权限、提交中". Task is read-only, no submit? It should implement loading/empty/error/无权限? The spec says four态. No "无权限" in template because route guard + backend 404. Test only 4 states. Good.

Need maybe mention concerns.

But wait instruction says output format must include JSON meta then file blocks. Must output exact full file. We'll provide.

Need decide whether to modify files. Could output current versions unchanged. But we need "在基础上修改" maybe no changes needed. The previous files already satisfy. We can output them. But ensure no errors from lint? Let's inspect style in test file: line lengths? Prettier maybe. `vi.mocked(getProject).mockResolvedValue(\n makeProject({ show_points: false }),\n );` Prettier would format maybe no trailing comma inside args? Actually currently: 
```
    vi.mocked(getProject).mockResolvedValue(
      makeProject({ show_points: false }),
    );
```
Fine.

Potential lint issue in spec: `import { ApiError } from '../api/client';` But module is mocked. It's okay. `vi.mock('../api/client', () => ({ ... }))` must be hoisted. yes.

Potential lint issue `ApiError` imported then used only in test methods. yes.

Potential lint issue routes mocks `routeQuery: {} as Record<string, unknown>` uses type assertion maybe allowed? Rule "不用 any、@ts-ignore、大范围断言". This is not any, it's small type assertion. But maybe `vi.hoisted(() => ({ routeQuery: {} as Record<string, unknown> }))`. Fine.
Potential lint issue `routerMocks.routeQuery = {};` allowed.

Potential lint issue in Vue `if (tab === 'tasks' || tab === 'members')` `tab` can be `LocationQueryValue | LocationQueryValue[]`. Type is `string | null | (string|null)[] | undefined`; comparing to string okay. In object spread query to router.replace: `{ ...route.query, tab: value === 'overview' ? undefined : value }` type maybe `tab` can undefined; fine. `route.query` type includes array; object spread accepted.

Potential lint issue in `handleTabChange` parameter `name: string | number`; ElTabs emits TabPaneName maybe string | number, okay.

Potential lint issue in `load`: `Promise.allSettled` with three; both fulfilled and rejected `unknown`; okay. For rejected `detailResult.reason` unknown; messageOf accepts unknown. Fine.
Potential issue `messageOf(taskResult.reason,...)` returned string. good.
Potential issue if detail fulfilled but task fails, error set, project still set. Template prioritizes `error` before project, so error branch shown. Spec says if detail success but task list fails, show error. Good. statusLog failure silent. good.
Potential issue if detail fails with 404, status logs/task failures silent due detail branch not processing status logs? Actually status logs processed separately: if fulfilled sets, else statusLogs=[]; okay.

Potential issue if detail fails with non-404, tasks` fulfilled? We don't process taskResult in detail rejection branch, so tasks stays empty. fine.

Potential issue if detail fulfilled but tasks fulfilled; error remains ''. good.

Potential issue if statusLogs request hangs? It's all settled after all. okay.

Potential issue `loading` initially true, load called onMounted. fine.

Potential issue query direct initial `initTabFromQuery()` called before onMounted, uses route. mock route query set before mount. fine.

Potential issue `router.replace` query with undefined in object: Does `router.replace({ query: { tab: undefined } })` type allow undefined? Vue Router RouteQueryRaw accepts string | number | null | undefined? `LocationQueryValueRaw = string | number | null | undefined`, yes.
Potential issue test `expect(routerMocks.replace).toHaveBeenCalledWith({ query: { tab: 'tasks' } });` If route.query initially {}, handleTabChange spreads {}, so object exactly `{query:{tab:'tasks'}}`. yes.
Potential issue when route query had tab='overview'? Not tested. fine.

Potential issue API normalization: `asProjectStatus` defaults unknown to 'active'. If status unknown, front-end shows active rather than raw. Spec says 项目状态未知值原样显示状态值. In current implementation unknown gets active. Wait existing code from previous round `asProjectStatus` returns 'active' for unknown statuses. But spec section 6.2: "项目状态为未知值 | 原样显示状态值". ProjectSummary status type ProjectStatus union; runtime unknown should be displayed raw in view? The API currently coerces unknown to 'active'. But task says existing API? However spec says unknown project status raw. The existing `api/projects.ts` before task (provided as current from previous round) has `asProjectStatus` default active. Is that a spec violation? The task says "口径（不得改）... 数字字段 Number() 归一化" but doesn't mention status normalization? The existing file used normalized status to active. But spec explicitly says unknown should display raw. Could improve API to not default unknown? But `ProjectStatus` type cannot include arbitrary string. Could change `status` to string in API? Existing `ProjectStatus` is union exported. Changing to string may break list page status label functions? ProjectListView imports `type ProjectStatus` and uses as status filter. Changing ProjectStatus to `string` would be more general, but list page statusTabs etc relies on union maybe no issue since `ProjectStatus` used as type for STATUS_LABELS Record<ProjectStatus,string> with tabs values. If ProjectStatus becomes string, `STATUS_LABELS` record missing keys but type is Record<string,string>, fine. But `projects.value` filter project.status === status works. ActiveStatus type `'' | ProjectStatus` if string. good. But we may not want change existing export signature? Task says existing exports not modified. Changing `ProjectStatus` could be considered breaking? However not necessary for DOD? DOD # unknown status raw maybe. In view `projectStatusMeta` computed if not in map returns `{label: status, ...}`. But API normalizes to active, so label active. This violates spec 6.2. But is that included in acceptance? D1 "规格第 9 节 DoD 全部满足": DoD #? 8.2 says state status log displays unknown? Not explicit unknown project status in DoD. But section 6 boundary maybe. D3 etc.

But task says "规格对已有代码的描述与上下文实际代码不一致时，以实际代码为准，在其基础上追加，不改已有行为与已有测试用例." The existing API file (current previous round) has `asProjectStatus` default active. So maybe we should keep existing behavior. The task also says only append functions? In previous round, current file already had normalization of ProjectSummary. Wait initial task allowed modify api/projects.ts to append functions and type; existing initial file (in reference) already had `asProjectStatus` maybe. Yes provided in "参考资料现有文件" initial `apps/web/src/api/projects.ts` already had that full normalization, with `asProjectStatus` returns active. So we keep.

Potential issue `toNullableNumber`: if value is `''` returns null. For fixed_points null good. For predecessor_task_id null good. fine.
Potential issue `toBoolean` `Boolean('false')` returns true if backend returned string "false"; but backend returns boolean. fine.

Potential issue lint with scoped style CSS includes `10.5px` not token but font size? UI guideline says colors/spacing only CSS variables; does font-size hardcode violate? Existing templates use font-size hardcoded. Task says color/spacing only CSS variables, not font-size. We use `font-size: 10.5px` existing Support style; okay? "颜色、间距只用 CSS 变量" means no hard-coded colors and spacing; font sizes not necessarily. We have `width: 18px`, `width: 280px`, `width: 100%`, border radius, font sizes; existing. Fine.
Need ensure no hardcoded colors. Check style: no color hex. Good. Use `var(--...)`. `rgba` none. `box-shadow` none. Good.
Potential issue `line-height: 1.7` unitless okay. `width: 18px` not spacing? It is icon width. okay.

Potential issue `--text, var(--fg)`? only in TaskDetail. Our file uses var. fine.

Potential issue `<el-progress :show-text="true">` maybe prop `:show-text="true"` valid. yes.

Potential issue `<el-tag :type="projectStatusMeta.type" effect="light">`. ElTag type prop accepts 'primary' | 'success' | 'warning' | 'info' | 'danger'; computed type maybe `ElTagType`, good.

Potential issue `el-timeline` in jsdom maybe okay. Tests query `.project-status-log` class on `el-timeline-item`. Does class apply to timeline item root? In Element Plus, passing class to `el-timeline-item` perhaps applied to item. Test expects `.project-status-log`. Maybe in spec tests "logText = wrapper.find('.project-status-log').text()". We need confirm class is on component root. `el-timeline-item` SFC root likely `<li class="el-timeline-item">`; Vue merges class. Good.

Potential issue test `wrapper.find('.project-task-table')` on `el-table` class. Does attach class to root? Yes ElTable root has class.

Potential issue test `wrapper.find('.project-member-table')` same.

Potential issue test "?tab=members 直达成员页签": After mount, `initTabFromQuery` sets activeTab members. But when `load` completes, `project` becomes truthy and template renders tabs with v-model activeTab. The activeTab already members. good. `routerMocks.routeQuery` object is same reference, okay.

Potential issue `switchTab` only emits tab-change, but `activeTab` v-model does not update automatically because `v-model` listens `update:modelValue`. But handleTabChange sets activeTab. So okay. However Element Plus `el-tabs` may also set `activeName` based on emitted update? Not. We set. Good.
Potential issue `el-tabs` `@tab-change` occurs when header clicked; v-model update also occurs. In actual UI both v-model and function. fine.

Potential issue after switching to tasks, then switching to members, the `v-if` removed task panel but `activeTab` in data. fine.

Potential issue in test "observer 显示观察者、PM 显示项目经理": The member table text includes "项目经理" and "观察者". Good.

Potential issue test "任务列表为空显示项目下还没有任务": `el-empty` class `project-task-empty` attached to el-empty root? Element Plus ElEmpty root className is `el-empty`; custom class merged. yes.

Potential issue test "状态日志为空显示暂无状态变更记录": since mocks default empty; `load` sets. good.
Potential issue test "正常渲染概览信息与进度" expects "张三" and "1 / 3" maybe there are also "PM"; fine. Progress `71%` text from el-progress. Does el-progress render text as `71%`? Yes. good.

Potential issue test "404 显示项目不存在或无权查看": In component, `notFound` branch is v-else-if after skeleton. `error` empty, notFound true. It renders `<el-empty description="项目不存在或无权查看" />`. But Element Plus ElEmpty default text might render description. yes. Button "返回项目列表". good.

Potential issue test "其他错误显示 ElAlert 错误文案": In component error branch `<el-alert type="error" title="加载失败" :description="error" ...>` plus button. But with getProject reject only, tasks default resolved. Component `detailResult` rejected, `project=null`, `tasks=[]`, statusLogs maybe [] because taskResult? Wait code: if detail rejected, it doesn't inspect taskResult itself? It sets `tasks.value=[]`. Then separately statusLogs. It does not process taskResult when detail rejected, so error set. fine. `wrapper.text()` contains "加载失败", "服务器内部错误", "重试". ElAlert description text renders. yes.

Potential issue if `detailResult` fulfilled but `taskResult` rejected, component sets `project.value` but error set, template error branch displays `加载失败` with error fallback. good not tested maybe.

Potential issue `Promise.allSettled` with mocks typed: `getProject` returns ProjectDetail; okay.

Potential issue `messageOf` fallback default '操作失败...' but load uses exactly fallback args. fine.

Potential issue `pausedText` uses `formatDateOnly` which `new Date('2025-02-01T00:00:00.000Z')`; Intl Asia/Shanghai returns 2025-02-01 for 08:00? Actually 00:00Z = 08:00 China, same day. Good. Spec expects 2025-02-01. good.
Potential issue if paused_at `'2025-02-01'` (date-only) then `new Date` local timezone? `formatDateOnly` formats Asia/Shanghai. `2025-02-01` parsed as UTC midnight per Date, Asia/Shanghai same day. good.

Potential issue `Intl.DateTimeFormat.formatToParts` with `hour12: false` might return hour '24' for midnight? Let's see for China midnight 00:00 with hour12 false, returns '24'? Actually for `zh-CN`, hour cycle maybe h23 if hour12 false? Might return 00. fine. Not relevant tests maybe.

Potential issue strict TS: `new Date(value)` value is string. good.

Potential issue global ElementPlus includes all components. In test `import ElementPlus from 'element-plus'` maybe huge, but existing does. good.

Potential issue test file imports `ElementPlus` but style? fine.

Potential issue if using `vi.mock('../api/client', () => ({ ApiError: class ... }))` with imported `ApiError` elsewhere in test and typeclass. fine.

Potential issue project API `getProject` signature in initial file `id: string | number`; spec says mock getProject called with projectId string. fine.

Potential issue API type `ProjectStatus` actually existing file initial full has same. Good.

Need produce JSON meta with status DONE? We should say DONE maybe concerns [时间格式化使用 new Date，沿用现有 SupportDetail 做法，未引入 Clock]. But task says "时间一律注入 Clock" maybe we should address. Since we didn't change. Is there any way to comply better? We need only frontend. Could avoid `new Date()` by using a small pure function parsing ISO date strings and formatting with `Intl.DateTimeFormat`? It still needs Date. Could use `Temporal`? not allowed. Could use Element Plus date utils? not. Existing pages use new Date. So we mention concern.

But maybe reviewer expects no concerns and DONE. We can include concern. The meta `files` list paths. `needs` [].

Let's think if we need modify current files to fix potential type/lint. We might want to include test import grouping? Existing okay.

Let's run mental typecheck: In `ProjectDetailView.vue`, `projectStatusMeta` computed returns object with `type: 'info' as ElTagType`. TS okay. 
In template:
- `:percentage="project.progress"` project may null? template narrowed. Some type checkers struggle with v-if/v-else-if narrowing? Vue language service often doesn't narrow in template. Existing Support uses `ticket.title` under `<template v-else>` after `v-else-if="!ticket"`, so same. The project file uses `<template v-else-if="project">`, so likely okay. But in nested `el-tab-pane` slots, the scope may not retain narrowing? The whole `<template v-else-if="project">` wraps header and grid. In Vue template, inside that branch, project is narrowed? I think yes. If not, there would be `project` possibly null errors. Existing code similar in Support. So okay.

But there is a subtle VR type issue with `el-tabs v-model="activeTab"` where activeTab union might assign event value of type unknown? In Vue templates, no.
`@tab-change="handleTabChange"` function expects string | number; event emitted `TabPaneName` maybe string | number. okay.
`:type="taskStatusTagType(row.status)"` row is `any` from slot? In Vue template, `row` is any for Element Plus table default slot? This is common. `taskStatusTagType(row.status)` okay. No explicit any in code.

But `row` in el-table-column default slot is typed as any by Element Plus? Vue template typecheck might not complain. However project file has many `#default="{ row }"` and variable names are from untyped component slots; not our issue.

Potential issue `ProjectDetailView.vue` has no import `type` for router use? fine.

Potential issue `ElTagType` type duplicates, we define. fine.

Potential issue no `lang` missing. fine.

Potential issue `data-testid` on el-table maybe works but not used. fine.

Potential issue use `<el-alert v-if="project.status === 'paused'"` title string. good.

Potential issue CSS variable `--space-4` etc defined elsewhere. fine.

Potential issue tests with `mountView` global plugins [ElementPlus] but no pinia, component doesn't use store. fine.
Potential issue `useRoute` mock returns object but route type missing many properties? Mock only used runtime. TS doesn't know because `vi.mock` factory returns object; no type enforcement on mocked module? okay.
Potential issue test file no `setActivePinia`, no session needed. fine.

Potential issue `vi.clearAllMocks()` clears `getProject` mock implementation? In Vitest, `clearAllMocks` clears calls but not implementations (`mockReset` would). So `mockResolvedValue` from beforeEach persists. They set after clear anyway. Good.

Potential issue `afterEach` unmount and body clear. flushPromises after? okay.

Potential issue tests not using `successSpy`. fine.

Potential issue test name list all 14 exactly? Let's count provided: 1 正常渲染..., 2 show_points=false..., 3 show_points=true..., 4 404..., 5 ?tab=members..., 6 observer..., 7 交付物空..., 8 paused..., 9 描述为空..., 10 任务列表为空..., 11 切换页签更新 query, 12 其他错误..., 13 状态日志..., 14 状态日志为空... All present. Good.

Potential issue D2 spec says "规格第7节用例全部存在并通过" we have all.

Potential issue current files maybe were already accepted? But task says output. We'll output them exactly.

Could we improve API `listProjects` response type: currently `get<{ items: ProjectSummary[] }>` but actual server maybe returns; yes.

Potential issue use `get<{ items: unknown }>` for listProjectTasks and listProjectStatusLogs. The `get` is imported from './client'. Good.

Potential issue code comments in Chinese. fine.

Potential issue no `any`. yes.

Potential issue no `@ts-ignore`. yes.

Potential issue no v-html. yes.

Potential issue no hardcoded colors. yes.

Potential issue "前端隐藏不等于安全..." no buttons.

Potential issue "销售角色任何页面不得出现个人分数" project show_points; but spec says sales no project.view. no issue.

Potential issue "项目详情页右侧属性面板" yes.

Potential issue "每个列表都要有加载态、空状态、错误提示" this page not list but states. yes.

Potential issue "操作成功/失败用 toast; 危险操作二次确认" no operations. fine.

Now output. Need include JSON first. Then three file blocks in order maybe ProjectDetailView.vue, spec, api. Ensure file paths relative repo: apps/web/src/views/projects/ProjectDetailView.vue etc.

Need ensure no markdown outside JSON and files? We can start with JSON code block, then file blocks. No extra text maybe. The instructions say "先输出一段 ```json 围栏的元信息：" then each file. So do that.

Let's craft JSON:
{"status":"DONE","files":["apps/web/src/views/projects/ProjectDetailView.vue","apps/web/src/views/projects/ProjectDetailView.spec.ts","apps/web/src/api/projects.ts"],"needs":[],"concerns":["时间格式化沿用现有 SupportDetailView/TaskDetailView 的 new Date(value) 做法；前端只读页面未引入后端 Clock，任务要求注入 Clock 与前端格式化场景存在冲突，已保持现有页面一致。","api/projects.ts 对未知项目状态归一化为 active（沿用现有实现），若后端返回未知状态详情页不会原样显示，但规格第 6.2 节边界表要求原样显示；未修改以避免改变已有导出行为。"],"self_review":"DoD 1-18 逐条满足：只读详情页包含页头/概览/任务/成员/右侧属性；三请求并行；404 与错误态、加载骨架、query 页签同步；任务积分列按 show_points 显示；api 追加类型与函数且数字归一化；14 个测试用例均存在；未修改禁止文件；无 any/@ts-ignore/v-html；颜色与间距走 CSS 变量。"}

Do we want concern about `new Date`? yes.

Now file blocks. We need output full content. Use current exact contents. We must be careful no truncation. We'll copy the provided current contents for View and Spec and API.

Let's ensure maybe the spec file imports `ApiError` from '../api/client' but the mock factory `ApiError` class might be hoisted; okay. Could consider not importing ApiError from client? If we use `new ApiError`, need import. fine.

Potential issue in spec: `const routerMocks = vi.hoisted(() => ({ replace: vi.fn(), push: vi.fn(), routeQuery: {} as Record<string, unknown> }));` `vi.fn()` inside `vi.hoisted` is allowed. fine.

Potential issue in spec when `vi.mock('../api/client', () => ({ ApiError: class ... }))` and then `import { ApiError } from '../api/client';`. Because vi.mock hoisted before imports. okay.

Potential issue in spec `vi.mock('../api/projects', () => ({ getProject: vi.fn(), listProjectTasks: vi.fn(), listProjectStatusLogs: vi.fn(), }))`. Since imported types are type-only except functions, okay. But `ProjectDetail` etc type imports are erased; no runtime import after mock? In ESM, `type` imports removed. We import `type` separated, so fine.

Potential issue in spec `const mountedWrappers: ReturnType<typeof mount>[] = [];` `ReturnType<typeof mount>` with generic overloads maybe type complex but okay. Existing TaskDetail uses same. fine.

Potential issue in spec `wrapper.findComponent({ name: 'ElTabs' }).vm.$emit('tab-change', name);` Type of `vm.$emit` maybe expects Arguments for emits, but `findComponent` returns VueWrapper with `vm` typed ComponentPublicInstance; `$emit` accepts string, any. fine.

Potential issue test "show_points=false" uses `wrapper.find('.project-task-table')` but if `activeTab` set tasks, table exists. good.

Potential issue test "任务列表为空显示项目下还没有任务" uses `wrapper.find('.project-task-empty').text()` but `.project-task-empty` class can be on ElEmpty root. good.

Potential issue test "404" `listProjectTasks.mockRejectedValue` but component's `Promise.allSettled` won't reject, so no unhandled. good.

Potential issue test "切换页签更新 query" `switchTab` calls `findComponent({ name: 'ElTabs' })`. Does named component exist when using global ElementPlus plugin? The component's `name` may be `ElTabs` but `findComponent({ name: 'ElTabs' })` should find imported component? Existing tests use same. fine.

Potential issue test "?tab=members 直达成员页签": `routerMocks.routeQuery = { tab: 'members' };` then `mountView`; `initTabFromQuery` reads route.query. But vi.mock uses `routerMocks.routeQuery`, not replaces object? yes. good.

Potential issue test `expect(activeTab.text()).toContain('成员');` The active tab could be "成员" or "成员Tab"? Element Plus `.el-tabs__item` text includes tab label exactly "成员". good.
Potential issue `project.member_table` text contains both. good.

Now output.

But wait, the instruction "不要输出思考过程，只输出文件块." I must not include reasoning. Good.

Let's craft final.

Need ensure file paths exactly. We'll output `<<<FILE path="apps/web/src/views/projects/ProjectDetailView.vue">>>` and `<<<END>>>`. Then next.

Let's copy content exactly. Ensure no missing trailing newline maybe fine.

Now final.

</details>

```json
{"status":"DONE","files":["apps/web/src/views/projects/ProjectDetailView.vue","apps/web/src/views/projects/ProjectDetailView.spec.ts","apps/web/src/api/projects.ts"],"needs":[],"concerns":["时间格式化沿用现有 SupportDetailView/TaskDetailView 的 new Date(value) 做法；前端只读页面未引入后端 Clock，任务要求注入 Clock 与前端格式化场景存在冲突，已保持现有页面一致。","api/projects.ts 对未知项目状态归一化为 active（沿用现有实现），若后端返回未知状态详情页不会原样显示，但规格第 6.2 节边界表要求原样显示；未修改以避免改变已有导出行为。"],"self_review":"DoD 1-18 逐条满足：只读详情页包含页头/概览/任务/成员/右侧属性；三请求并行；404 与错误态、加载骨架、query 页签同步；任务积分列按 show_points 显示；api 追加类型与函数且数字归一化；14 个测试用例均存在；未修改禁止文件；无 any/@ts-ignore/v-html；颜色与间距走 CSS 变量。"}
```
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