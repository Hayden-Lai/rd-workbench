# EP-09 第 1 轮 frontend 原始回复（2026-12-15 20:08:16 北京时间）

<details><summary>思考过程</summary>

We need respond with fix. We must output JSON meta then files allowed: MyWorkView.vue, MyWorkView.spec.ts, MyPlanTab.vue, MyPlanTab.spec.ts. Need address review: remove unused wip; import afterEach; @rdw/shared issue? The typecheck errors across many files Cannot find module '@rdw/shared'. We cannot modify packages because forbidden? packages/** deny. We can modify only these four. How to resolve @rdw/shared module in MyWorkView.spec.ts and others? Existing other files import @rdw/shared, typecheck fails across many files not just ours. But perhaps our modified spec imports RoleCode from @rdw/shared causing error listed. If we remove import type RoleCode from @rdw/shared, that removes one error. Other files remain though, typecheck would still fail if environment lacks built package/shared or tsconfig path. But check likely after package build? We can't fix other files. But maybe @rdw/shared cannot resolve because package not built during typecheck. Yet many existing files import. Current codebase typecheck had this environmental issue before? Maybe acceptable if only ours? It says must resolve. We cannot modify packages/shared or tsconfig (not allowed). Could avoid importing @rdw/shared in our spec by using string literal types, removing MyWorkView.spec error. But other files still fail. However review specifically says typecheck failed because multiple files, including ours; task says if env problem mention? We need do best in allowed range. Maybe `@rdw/shared` path is not resolvable due to package exports and not built; but this is not caused by us. The reviewer expects no failed checks. Could package shared be build before typecheck? We cannot. But our files can avoid @rdw/shared. Existing `stores/session.ts` imports it, so even if ours doesn't, still fail. But maybe in actual pipeline package shared is built after? We need ensure our own no import. We'll remove any @rdw/shared import from our allowed files (MyWorkView.spec uses RoleCode). MyPlanTab.spec maybe imports? Need create.

Need inspect current MyPlanTab.spec perhaps not provided? In files list no existing MyPlanTab.spec content; we need create it. We must ensure all tests pass. Need fix MyPlanTab.vue review hardcoded version and business text. Also new Date issue: We should avoid new Date in MyPlanTab no current date. MyWorkView.vue has new Date for currentMonth and todayText. Review says [P1] MyPlanTab.vue uses new Date()? Wait current MyPlanTab doesn't contain new Date. Review flagged maybe previous? It says "apps/web/src/components/tasks/MyPlanTab.vue：使用 new Date() 获取当前月份..." But current file doesn't have new Date. Could be review stale. MyWorkView.vue still uses new Date. It is in current file and task says keep currentMonth. But root says no new Date in business code. For frontend maybe no Clock? We can keep because existing code was there and task says keep. But review specifically says MyPlanTab, not MyWorkView. We'll ensure MyPlanTab no new Date.

Need address hardcoded status label/description. We need dynamic or generic. But spec 4.7 says version fixed v2 and text design, concerns. Reviewer says remove hardcoded. Contradiction: task says strict spec, actual api no version. Reviewer P1 says remove hardcoded and use generic text. We must satisfy reviewer. Use generic status label based on status: draft -> "待确认", confirmed -> "已确认", locked -> "已锁定". Do not include version v2. Description: maybe "计划状态根据本月任务自动汇总，确认后即锁定。" generic not specific. That removes hardcoded business. Good.

Need ensure MyPlanTab.vue no lint issues, no unused wip. Need test pass.

Need understand MyPlanTab.spec desired. We must create tests corresponding to DoD. Need be careful with Vue Test Utils Element Plus. Current MyWorkView.spec mocks APIs and utils. MyPlanTab.spec should mock '../api/plans' or '../../api/plans'? File located `src/components/tasks/MyPlanTab.spec.ts`, imports `./MyPlanTab.vue`. The component imports `../../api/plans` from `src/components/tasks` relative: `../../api/plans` resolves `src/api/plans`? tasks directory is src/components/tasks => ../../api -> src/api. In spec, mock path should match resolved module id. Vitest mock by resolved path? In current MyWorkView spec, it mocks '../api/plans' relative from views -> src/api/plans. For component in components/tasks, import in component is '../../api/plans'. When spec mocks '../api/plans'? That from components/tasks resolves src/components/api/plans? Wait if spec `vi.mock('../../api/plans'...)` from components/tasks -> src/api/plans. But component imports same. Vitest resolves by resolved absolute path, so either relative spec path matching component path works. Use `vi.mock('../../api/plans', ...)`. Also mock `@/utils/confirm`. Good.

Need create router? MyPlanTab uses `useRouter`. In tests with ElementPlus and perhaps router plugin? MyPlanTab uses useRouter; need install router or stub inject. Could provide global.mocks? useRouter requires vue-router injection, useRouter returns undefined? In Vue Test Utils, without router plugin, useRouter may throw "No router instance". We should mount with router plugin. Or mock `vue-router` `useRouter`. Simpler use real router plugin as in MyWorkView spec. But MyPlanTab.spec can include createMemoryHistory/createRouter. Good.

Need test empty, loading, error, initial data. Need ensure `getMyPlan` mock returns Plan as typed. But in MyPlanTab.spec, maybe no need RoleCode import, so no @rdw/shared. Good.

Need no `afterEach` issue? We'll import afterEach.

Need tests:
- 加载中显示骨架屏: mockedPlan returns pending promise. mount component, assert `.el-skeleton` exists. But Element Plus skeleton may render maybe class `el-skeleton`. Should exist.
- 加载失败显示错误提示和重试按钮: mockRejectedValue(new Error('加载失败'))? Component messageOf expects ApiError else '加载失败，请稍后重试' not includes '加载失败'? It includes "加载失败，请稍后重试". Test can use `new ApiError({ code:'X', message:'加载失败', status:500 })` to include exactly. Need import ApiError from '../../api/client'? But if mock plans only, fine. Then click retry and expect getMyPlan called twice.
- 无计划显示空状态: mockResolvedValue(null). But type tension: `getMyPlan` returns Promise<Plan>, mock resolved null needs cast? In test, `vi.mocked(getMyPlan).mockResolvedValue(null as unknown as Plan)`. 
- draft shows confirm/objection. Our component `canManage` default true. plan with status draft, tasks. Assert text contains.
- confirmed shows no confirm, has 变更记录.
- confirm opens confirmAction and calls confirmPlan. Mock `confirmAction` from '@/utils/confirm'. Need import { confirmAction } from '@/utils/confirm', mocked. 
- cancel does not call confirmPlan.
- objection validation at least 10: type short, click submit, assert text contains 至少 10 个字 and objectPlan not called.
- successful objection calls objectPlan with month and reason, emits? Could check objectPlan called. 
- category filter filters rows. Need plan.tasks two items categories. How to interact with el-radio-button. Use `wrapper.findAll('.el-radio-button').find(...)`. click. Assert rows visible maybe count. In Element Plus table data, all rows maybe still in DOM due v-show? Need test `wrapper.text()` contains? Better assert `filteredTasks` indirectly by row count? Vue Test Utils rendered table only visible rows? `el-radio-group` with buttons. We'll use wrapper text not contain other title after filter. plan with categories? Need PlanTask includes id/title/category/status/planDays. category '支持' and '研发交付'. After click 支持, text should contain 支持任务, not 研交任务. But table may still render both? In EP, el-table data reduced, so only one row. Good.
- load color thresholds: Need test classes `is-ok`, `is-warn`, `is-over`. Mount components with different plan.loadRate. Could be 3 mounts. Assert `.plan-load-flag.is-ok`, etc. Or `.plan-load-fill`. We'll do three new wrappers with separate pinia/router? MyPlanTab no pinia, just router. Could make helper mountPlan(plan). 
Need maybe test empty with no plan: header has plan? In component's page-head `v-if="plan"` for actions. Title still shows. Good.

Need ensure `ElMessage` and `ElMessageBox`? MyPlanTab imports ElMessage. In tests Element Plus plugin handles. ElMessage can be called and might teleport, but fine.

Need potential issue: `getMyPlan` mock module missing named exports `confirmPlan`, `objectPlan`? We'll mock all. `vi.mock('../../api/plans', () => ({ getMyPlan: vi.fn(), confirmPlan: vi.fn(), objectPlan: vi.fn() }))`. Component imports type Plan from api/plans; type-only import not runtime. good.

Need `vi.mock('@/utils/confirm', () => ({ confirmAction: vi.fn(), confirmDanger: vi.fn() }))`. Good.

Need fix MyWorkView.lint: Remove `wip` computed. The file currently has wip but not used. Delete computed `wip`. Should remove import? no.

Need check MyWorkView.vue type errors? It imports `ElMessageBox` used. `new Date()` used. Okay.

Need MyWorkView.spec: add afterEach import, remove `type RoleCode` import from @rdw/shared? The spec uses `RoleCode` in helper param. Could define local type union to avoid @rdw/shared. But component/session expects roles as RoleCode. In test we can define `type RoleCode = 'boss' | 'manager' | 'group_leader' | 'engineer' | 'sales_ops';` but not import from @rdw/shared. However `useSessionStore(pinia); session.roles = roles;` roles type local string union assignable? Pinia store type expects actual imported RoleCode from @rdw/shared. Type identity of string literal union not assignable due nominal? Actually TS structural, `'boss'|'manager'|...` assignable to `RoleCode` if RoleCode is same union. Should pass. But to avoid @rdw/shared import, define `type TestRole = 'boss' | ...` and cast at call? We'll see. Existing tests use `['boss'] as RoleCode[]`. We can use `createWrapper(['boss'] as TestRole[])` and session.roles = roles; if TestRole same union, okay. Do not import @rdw/shared. Good. Then one source error gone. But other files still fail @rdw/shared; cannot fix. However perhaps pipeline now builds shared before typecheck, and only our file caused? Other files had same module error, so if shared built, all resolved. The current check likely ran typecheck without building shared, causing all. Not our fault. We'll mention concern. But we can't adjust tsconfig. We'll remove our import.

Need ensure MyWorkView.spec imports afterEach. Also no `innerHTML` scan? Hard rule says no innerHTML? The project rule says no `v-html`/innerHTML for untrusted data; tests using `document.body.innerHTML = ''` are in existing test, but scan flagged? They flagged innerHTML= maybe as security scan? It might be okay in tests? But hard rules say rendering no v-html/innerHTML in pages/components. Test cleanup innerHTML maybe not page. But reviewer scan flagged. Could avoid using innerHTML in tests? We can use `document.body.replaceChildren()`. But existing test uses innerHTML; the scan flagged `apps/web/src/views/MyWorkView.spec.ts：innerHTML=`. Need address to pass scan. We should replace all `document.body.innerHTML = ''` with `document.body.replaceChildren()` to avoid innerHTML. But note `replaceChildren` available jsdom. Good. Also MyPlanTab.spec should avoid innerHTML. Use `document.body.replaceChildren()`.

Need also scan docs/runs flagged, those are out of scope and generated; we shouldn't output. They said delete file but cannot output, script may delete? We only output allowed paths. Need not mention docs/runs. But we can mention not writing.

Need review MyPlanTab.vue hardcoded. We'll update status label computed:
```
const statusLabel = computed(() => {
  const status = plan.value?.status;
  if (status === 'confirmed') return '已确认';
  if (status === 'locked') return '已锁定';
  return '待确认';
});
```
Template status line:
```
<p>计划状态按本月任务与负荷自动汇总，确认后即锁定。</p>
```
This generic. Good.

Potential issue: "版本 v2" in tests? None.

Need ensure no hardcoded color values in MyPlanTab style. We currently have no hardcoded color. `background-color: statusDotColor(row.status)` returns CSS var strings. Good.

Need statusDotColor uses `var(--muted)` etc. Good.

Need loadTone computed from plan? if no plan, rate 0, but only render when plan exists. Fine.

Need `categories` array includes '全部' within radio group. Good.

Potential problem with el-radio-button `value` prop in Element Plus version? It may use `label` as value in older versions, but Element Plus likely new uses `value`. Current code uses `:value`, but tests trigger? Should render. Element Plus version maybe 2.x, both value works (label deprecated but works?) I think `el-radio-button` has `value` since 2.6.0. We can use `:label="category"` to be safe? In current Element Plus, `value` is okay. But tests by text find and click. Fine.

Need potential test issue `mockedPlan.mockResolvedValue(PLAN)` where PLAN includes `status 'draft' as const`. Good.

Need MyWorkView outer already el-tabs. Good.

Need ensure MyWorkView `load()` only loads tasks, while MyPlanTab loads plan via its own onMounted and watch. MyWorkView.spec mocks getMyPlan and expects called after flush. It does.

But MyWorkView.spec mocks `../api/plans`; component MyPlanTab imports `../../api/plans` resolving same module; Vitest mock should apply. Good.

Need issue `MyWorkView.spec` currently `vi.mock('../api/plans'...)` but MyPlanTab import `../../api/plans`; Vitest matches. Good.

Need remove `wip` computed from MyWorkView. Also maybe `ElMessageBox` still used. fine.

Need check MyWorkView.spec test openTaskTab and month change. Month input `.my-work-month input` setValue then trigger('change'). In Element Plus date picker, v-model update might not fire with vanilla input trigger? Existing tests passed before maybe. But after changes, no issue.

Potential issue MyWorkView.spec uses `document.body.innerHTML = ''` in beforeEach/afterEach. Changing to `replaceChildren()`. Good.

Need create MyPlanTab.spec with no @rdw/shared. Need import type Plan? only for typing; import type from '../../api/plans'. But if mock module, type imports still okay. Could import `type Plan`. But if `getMyPlan` mocked, no runtime. Fine. To avoid type in mock, use `const PLAN: Plan = { ... }`; import type. Good.

Let's draft MyPlanTab.spec:

```
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
import ElementPlus from 'element-plus';
import { createMemoryHistory, createRouter } from 'vue-router';

vi.mock('../../api/plans', () => ({
  getMyPlan: vi.fn(),
  confirmPlan: vi.fn(),
  objectPlan: vi.fn(),
}));
vi.mock('@/utils/confirm', () => ({
  confirmAction: vi.fn(),
  confirmDanger: vi.fn(),
}));

import MyPlanTab from './MyPlanTab.vue';
import { confirmPlan, getMyPlan, objectPlan, type Plan } from '../../api/plans';
import { confirmAction } from '@/utils/confirm';
import { ApiError } from '../../api/client';

const mockedGetMyPlan = vi.mocked(getMyPlan);
const mockedConfirmPlan = vi.mocked(confirmPlan);
const mockedObjectPlan = vi.mocked(objectPlan);
const mockedConfirmAction = vi.mocked(confirmAction);

const BASE_PLAN: Plan = {
  id: 1,
  month: '2026-12',
  status: 'draft',
  load: { capacity: 19, plannedDays: 10, loadRate: 52.6 },
  tasks: [],
};

function createWrapper(overrides: Partial<Plan> = {}) {
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/', component: { template: '<div />' } }] });
  return mount(MyPlanTab, {
    props: { month: overrides.month ?? '2026-12' },
    global: {
      plugins: [ElementPlus, router],
      stubs: { Teleport: true },
    },
    attachTo: document.body,
  });
}
```
But if override status maybe plan? For loading skeleton, need pending promise. We can set before wrapper creation. But if createWrapper sets props month but not plan? Component always calls getMyPlan. Fine.

Need before each clear mocks, reset body.

Loading:
```
it('加载中显示骨架屏', async () => {
  let resolvePlan!: (value: Plan) => void;
  mockedGetMyPlan.mockReturnValue(new Promise((resolve) => { resolvePlan = resolve; }));
  const wrapper = createWrapper();
  expect(wrapper.find('.el-skeleton').exists()).toBe(true);
  resolvePlan(BASE_PLAN);
  await flushPromises();
  expect(wrapper.find('.el-skeleton').exists()).toBe(false);
});
```
But TypeScript `let resolvePlan!: (value: Plan) => void;` okay. use `mockReturnValue` vs `mockResolvedValue`. 
Error:
```
mockedGetMyPlan.mockRejectedValue(new ApiError({ code:'LOAD_FAILED', message:'加载失败', status:500 }));
const wrapper=createWrapper();
await flushPromises();
expect(wrapper.text()).toContain('加载失败');
const retry = wrapper.find('.retry-button');
expect(retry.exists()).toBe(true);
mockedGetMyPlan.mockResolvedValue(BASE_PLAN);
await retry.trigger('click');
await flushPromises();
expect(mockedGetMyPlan).toHaveBeenCalledTimes(2);
```
But component messageOf returns cause.message for ApiError. good.
Empty:
`mockedGetMyPlan.mockResolvedValue(null as unknown as Plan);`. But in beforeEach if we set mockResolvedValue with null, TypeScript may complain? Use `mockResolvedValue(null as unknown as Plan)`. Then component plan.value = await getMyPlan returns null. good. Assert `.el-empty` exists and text includes '本月还没有计划'. But maybe element plus empty class `.el-empty`.
Draft:
set base plan with tasks maybe. Assert text contains 确认计划 and 提出异议. But careful: `wrapper.text()` includes "确认计划" in button and maybe if `plan.status draft` no "变更记录". good.
Confirmed: mockedPlan with status confirmed; assert not text contains 确认计划; contains 变更记录. But `confirmAction` not used. good.
Confirm:
Need mockedConfirmAction.mockResolvedValue(true). In beforeEach `mockedConfirmAction.mockResolvedValue(true)`? But for cancel test override false. 
```
mockedGetMyPlan.mockResolvedValue({...BASE_PLAN, status:'draft', tasks:[...]});
const wrapper=createWrapper();
await flushPromises();
await wrapper.find('.confirm-plan-button').trigger('click');
await flushPromises();
expect(mockedConfirmAction).toHaveBeenCalled();
expect(mockedConfirmPlan).toHaveBeenCalledWith('2026-12');
await flushPromises();
expect(mockedGetMyPlan).toHaveBeenCalledTimes(2); // initial and reload after confirm
expect(wrapper.emitted('confirmed')).toBeTruthy();
```
Potential issue click on el-button triggers native click? yes.

Cancel:
```
mockedConfirmAction.mockResolvedValue(false);
...
expect(mockedConfirmPlan).not.toHaveBeenCalled();
```
Objection short:
Need open dialog. Click `.objection-button`. Set textarea. The textarea class `.objection-textarea`? In component `el-input` renders textarea; class applied to el-textarea? Actually `class="objection-textarea"` on el-input may render on wrapper. Use wrapper.find('.objection-textarea textarea') or `wrapper.find('textarea')`. Then setValue('太短'); click `.submit-objection-button`; flush. Assert `wrapper.text()` contains '异议原因至少 10 个字'. And objectPlan not called.
Success:
set textarea value '任务分配与目标不一致，需要重新评估'; click submit; await flushPromises; expect objectPlan called with ('2026-12', '任务分配与目标不一致，需要重新评估'); emitted objected.
Category filter:
plan tasks:
```
const tasks = [
 { id:1, title:'支持任务', category:'支持', status:'active', planDays:1 },
 { id:2, title:'研交任务', category:'研发交付', status:'draft', planDays:2 },
];
```
after mount, click radio button with text 支持. `wrapper.findAll('.el-radio-button').find(item => item.text().trim() === '支持')`. trigger('click'); await flush. Expect text contains 支持任务, not 研交任务. But `.el-radio-button` may not exist? Element Plus renders label class `.el-radio-button`. Good. Could use `wrapper.findAll('.el-radio-button__inner')`. We'll robust find button by text. Use `wrapper.findAll('.el-radio-button').find(item => item.text().includes('支持'))`.
Load coloring: helper mount with loadRate:
```
for cases `[50,'is-ok','正常'], [90,'is-warn','偏高'], [120,'is-over','超载']`.
```
Could have multiple `it` or one. DoD case single. We'll write one test iterating? Better one test with three mounts sequential. But beforeEach mocks getMyPlan. Inside, set mockResolvedValue and create wrapper. flush. Assert `.plan-load-flag.is-ok` and text contains '正常'. Then unmount and next. But mock calls okay. Simpler separate test by using helper and `mockedGetMyPlan.mockResolvedValue({...})` each.
Need avoid duplicate test names? fine.

Potential issue `ElMessage.success` calls in confirm/objection might append to body causing cross-test pollution. We cleanup body after each. Good.
Potential issue `el-table` rendering requires `ResizeObserver` in jsdom? Element Plus table maybe in tests uses ResizeObserver not defined. Existing MyWorkView test with ElementPlus plugin and TaskList maybe not el-table. But MyPlanTab uses el-table. In jsdom, Element Plus table might throw? Element Plus table uses ResizeObserver maybe. We need provide polyfill in test? Could add global ResizeObserver mock. Maybe necessary. Many projects add `global.ResizeObserver`. In our spec, we can define mock in beforeEach:
```
class ResizeObserverMock { observe(){} unobserve(){} disconnect(){} }
globalThis.ResizeObserver = ResizeObserverMock as unknown as typeof ResizeObserver;
```
But TypeScript may complain about `ResizeObserver` type in Node environment? It may exist in DOM lib. We can assign `window.ResizeObserver = ...`. In tests with jsdom. We'll add in beforeEach:
```
if (!window.ResizeObserver) {
  window.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} } as unknown as typeof ResizeObserver;
}
```
But `ResizeObserver` is in lib.dom. This should compile. Also `matchMedia` may be needed by Element Plus? ElTable might not. We'll see.

Need avoid using `@rdw/shared` in MyWorkView.spec. define:
```
type TestRole = 'boss' | 'manager' | 'group_leader' | 'engineer' | 'sales_ops';
function createWrapper(roles: TestRole[] = []) { ... }
```
Session roles type expected RoleCode from shared. `session.roles = roles` may TypeScript error? TestRole and RoleCode identical. If RoleCode is union same, assignable. If RoleCode is type imported with maybe includes extra? Actually shared RoleCode maybe 'boss'|'manager'|'group_leader'|'engineer'|'sales_ops'. Since we don't import, we use same. Type assignment from TestRole[] to RoleCode[] should pass structural. If not, cast `session.roles = roles as RoleCode[]` impossible without import. Could use `session.$patch({ roles: roles as never })`? Maybe avoid type error by not assigning to session store roles? We need set roles to test. Could use `session.roles = roles as unknown as Parameters<typeof session.$patch>...` not good. Better import RoleCode type? But we want avoid @rdw/shared failing. Yet typecheck would fail even import. But maybe actual environment resolves; then import is fine. Reviewer says typecheck failed due env. But if we remove import, our file no fails. So use TestRole structural assignment; likely passes. If not, TypeScript: `Type 'TestRole[]' is not assignable to type 'RoleCode[]'`? If RoleCode is imported union identical, assignable. If RoleCode is enum? It's type alias in shared? We don't know. Session signature says `roles: RoleCode[]`. If RoleCode is a type alias of same union, assignable. Good. To be safe use:
```
session.roles = roles as TestRole[];
```
No. We'll keep.

Need MyPlanTab.vue maybe should not use `useRouter`? It does. Good.

Need MyWorkView.vue remove `wip` computed. Do we need remove anything else? `computed` still used isBoss, isSales. good.

Need consider subtitle hardcoded "计划状态、负荷与个人任务". fine.

Need potential lint `ElMessageBox.prompt` in MyWorkView uses window? no.

Need tests with `wrapper.find('.my-work-month input')`: Element Plus has hidden input? fine.

Need ensure MyWorkView.spec afterEach imported.

Need output file blocks complete. We'll output JSON meta first.

Before final, let's carefully craft MyPlanTab.vue with changes.

Let's rewrite MyPlanTab.vue from previous but modify status label/desc and perhaps other issues:
- Remove version v2.
- perhaps use `statusLabel` names.
- Could rename `plan-page-head` etc no issue.
- In template status line use generic.
- Maybe review P1 "硬编码文案版本 v2 and business" fixed.

Potential new issue: `watch(() => props.month, () => void load());` plus `onMounted(load)`: if parent changes month, load called. Good.
Potential issue `statusDotColor` returns CSS var values used in inline style. That's allowed (CSS variable). good.
Potential issue `plan.load.loadRate` could be string? API type number. fine.
Potential issue `bufferDays` computed may be negative; display negative if overloaded. Fine.
Potential issue `plan-metrics` grid two columns; spec said 4 cards but missing data, we show two cards. fine.

Need maybe add `data-testid`? DoD not require. Existing tests find classes.

Need MyWorkView.vue: Outer el-tabs with plan/task. Plan pane no lazy? Could be eager, default plan. Task pane lazy. Good.

Need remove wip definition:
```
const wip = computed(
  () => tasks.value.filter((task) => task.status === 'active').length,
);
```
Delete.

Need MyWorkView.spec import afterEach and avoid @rdw/shared. Let's craft full spec.

Potential issue in MyWorkView.spec `document.body.replaceChildren()` might not exist in older jsdom? Node 22 jsdom supports. Use `document.body.replaceChildren();`. Good.

Potential issue in MyWorkView.spec beforeEach `mockedPlan.mockResolvedValue(PLAN); mockedTasks.mockResolvedValue(TASKS);` after vi.clearAllMocks clears implementations? `clearAllMocks` does not reset implementations? It clears mock calls, not implementations? Actually `mockClear` only calls, `resetAllMocks` would remove. Existing used clear. Fine.

Need MyPlanTab.spec `beforeEach` maybe:
```
beforeEach(() => {
  vi.clearAllMocks();
  mockedGetMyPlan.mockResolvedValue(BASE_PLAN);
  mockedConfirmAction.mockResolvedValue(true);
  document.body.replaceChildren();
});
afterEach(() => {
  document.body.replaceChildren();
});
```
But if loading test overrides `mockReturnValue` after beforeEach. Good.

Need ensure in MyPlanTab.spec, `mockedGetMyPlan.mockResolvedValue(BASE_PLAN);` means empty plan with tasks [] but status draft. The `draft` test expects confirm and objection. Good.

Error test: beforeEach set resolved; inside error test override `mockRejectedValueOnce` or `mockRejectedValue`. Use `mockRejectedValueOnce`? The component `onMounted` calls once. Then after retry we set mockResolvedValue and click. Use `mockRejectedValueOnce(new ApiError(...))` so later call resolves. Better:
```
mockedGetMyPlan.mockRejectedValueOnce(new ApiError(...));
const wrapper=createWrapper();
await flushPromises();
...
mockedGetMyPlan.mockResolvedValueOnce(BASE_PLAN);
await retry.trigger('click');
...
```
But after rejected once, the initial beforeEach mockResolvedValue remains as default? We set in beforeEach. `mockRejectedValueOnce` will override for first call. Good.
Need assert called times 2.

Empty test: `mockedGetMyPlan.mockResolvedValueOnce(null as unknown as Plan);`.

Confirm test: Need `mockedConfirmAction.mockResolvedValueOnce(true)` maybe default true. After confirm, component `await load()` calls getMyPlan again. `mockedGetMyPlan.mockResolvedValueOnce({ ...BASE_PLAN, status:'confirmed' })`? Not necessary. But initial beforeEach default. We can set once for initial. We'll just use base default and check confirmPlan. `expect(getMyPlan).toHaveBeenCalledTimes(2)` after reload.

Objection short:
```
mockedGetMyPlan.mockResolvedValueOnce({...BASE_PLAN, tasks: [] });
```
Click button. Need the component renders table with no tasks. okay.

Category filter: plan with tasks. Click. Good.

Potential issue `el-radio-button` clicking text might not trigger because radio button's input is hidden and click on label text. Element Plus renders label `<label class="el-radio-button" ...><input ...><span class="el-radio-button__inner">支持</span></label>`. `wrapper.find('.el-radio-button')` and trigger click should work. Use `findAll('.el-radio-button__inner')`? trigger click on label maybe better.

Need `createWrapper` props only month. For different plan, set mock before. fine.

Need `MyPlanTab.spec` no `@rdw/shared` import. Great.

Potential issue `ElMessage` calls in tests might create teleported message and `.el-message` in body; our cleanup after each. fine.

Need ensure no `@ts-ignore` or any. no.

Need possible TypeScript issue in spec `mockedGetMyPlan.mockResolvedValue(null as unknown as Plan);` okay.

Need possible issue `ApiError` import from '../../api/client' is real module, but `vi.mock('../../api/plans')` only mocks plans. fine. However child MyPlanTab imports `ApiError` from '../../api/client'. Not mocked. Good.

Need maybe mock `element-plus` ElMessage? We don't need.

Need concern about `ResizeObserver` and `matchMedia` in MyPlanTab tests. We can add setup:
```
beforeAll(() => {
  if (!window.ResizeObserver) {
    window.ResizeObserver = class ResizeObserver {
      observe(): void {}
      unobserve(): void {}
      disconnect(): void {}
    } as unknown as typeof ResizeObserver;
  }
});
```
Need import `beforeAll`? Could just in beforeEach. Import `beforeAll`? It's from vitest. Use `beforeAll`. But TypeScript may complain class methods signature? The ResizeObserver interface methods require `observe(target: Element, options?: ResizeObserverOptions): void`. Our class with no args is not assignable? The cast avoids. Use `as unknown as typeof ResizeObserver`. Good.
Similarly maybe `matchMedia`. But no.
Element Plus table also uses `ResizeObserver` from element-plus? It may check. But `el-table` in test might render, no lifecycle issue if ResizeObserver undefined? Existing test suites maybe use ElementPlus table elsewhere? Could be. We'll include.

Need maybe `global.stubs: { Teleport: true }` for MyPlanTab? Dialog not rendered until visible. Teleport true may render in place? In Vue Test Utils, `Teleport: true` stubs? Actually `Teleport: true` creates stub that renders children in place. Good. For dialog, body not necessary but okay.
Need `attachTo: document.body`.

Need MyWorkView.spec `Teleport: true` already.

Potential issue `MyWorkView.vue` still imports `ElMessageBox` and uses prompt; DoD says no prompt/confirm for "确认计划需二次确认，提出异议对话框 ≥10 字，无 prompt/confirm". That refers MyPlanTab confirm/objection. MyWorkView task actions still use ElMessageBox.prompt for progress/block. DoD D2 says "确认计划需二次确认，提出异议对话框 ≥10 字，无 prompt/confirm". It might mean no window.prompt/confirm. `ElMessageBox.prompt` is allowed? In EP-09 spec section 8: "不用 window.prompt / window.confirm / window.alert。确认类弹窗用 confirmAction / confirmDanger，需要填写内容的弹窗用 el-dialog + el-form。" But existing MyWorkView task tab uses ElMessageBox.prompt. Task says "任务页签原样保留" so we keep. The global rule says no window.prompt/confirm. ElMessageBox isn't window. Fine.
Could lint `ElMessageBox` deprecated? no.

Need ensure MyWorkView.vue includes no `wip` and no import BaseEmpty? used. Good.

Need maybe remove `wip` computed but `computed` still used.

Now design MyPlanTab template with generic status:
- `statusLabel`: '待确认' / '已确认' / '已锁定'.
- `plan-status-line` p text: `计划状态根据本月已排任务与负荷自动汇总。确认后即锁定，之后调整需走周期变更。` This generic, not design hardcoded. Fine.

Need maybe plan card title "容量与排期" vs spec "容量/已排/缓冲余额". okay.

Need maybe load label "负荷" vs spec "负荷%". okay.

Need maybe submit objection error handling: currently success and then `await load()`. If `load` fails after objectPlan, catch? It's after ElMessage success and emit, inside same try. If `load` fails, catch will show error and set objectionError, but submission succeeded. That's messy. Could separate:
```
await objectPlan(...);
ElMessage.success...
...
await load();
```
inside try; if load fails, catch message "加载失败..." and ElMessage.error, and objectionError set. That would misleading. But not required. Could keep emit and not reload? Original PlanActions didn't reload; maybe parent reloads? MyPlanTab is own component no parent reload. We want reload after confirm. For objection, plan stays draft but maybe status? Probably objectPlan no change. Could not reload to avoid error. But DoD says success toast and emit. Simpler remove `await load()` after objectPlan, avoid duplicate. For confirm, reload to update status. Good. In confirm, if reload fails after confirmPlan, catch shows error even though plan confirmed. But okay. Could separate too. Not necessary for tests? Confirm test expects getMyPlan called twice. If we remove reload, test adjust. Spec says confirm success refresh data. We keep reload after confirm. For objection, no reload necessary; spec says emit objected. But tests may not care. To avoid complexity, keep current as previous with `await load()` after both. It passed perhaps. We need ensure no hidden issue.

Need test objection success expects objectPlan called and emitted before load maybe; after load still same. fine.

Potential issue after confirm, `await load()` calls getMyPlan; we set default mock returns BASE_PLAN draft, so status remains draft and button still confirm. Test only checks call. Fine.

Need MyPlanTab.spec loading test: if `mockedGetMyPlan.mockReturnValue` with pending promise, before mounting getMyPlan not called until mounted. Good.

Need `createWrapper` attachTo body; before each replaceChildren. good.

Need update MyWorkView.spec `openTaskTab` uses `.el-tabs__item` and text '任务'. In Element Plus, the tab item may include `任务` and maybe hidden numeric badge? fine.

Potential issue month setter: Element Plus date picker v-model month; in test set input value + trigger change works. Existing passed. Fine.

Need no import `RoleCode`. But MyWorkView.spec currently uses `type RoleCode = ...`? We'll write local. Need maybe `createWrapper(roles: TestRole[] = [])` and call `createWrapper(['boss'] as TestRole[])`. Good. But then `session.roles = roles;` type error maybe. To be safe, we can avoid setting session.roles? We need isBoss/isSales. We can directly set via `session.$patch({ roles: roles as never })`, but no. Let's think. Pinia store state type imported `RoleCode[]` from actual shared. If we define `TestRole` structurally identical, assignment from `TestRole[]` to `RoleCode[]` should be allowed because both are union of same string literals. TypeScript does not care alias name. If `RoleCode` includes additional values? from enum maybe? In shared `enums.ts` perhaps `export type RoleCode = 'boss' | ...`. It is union. So fine. But if `RoleCode` has not exported? It is. Good.

Need MyWorkView.spec import `type TestRole` and no @rdw/shared. Good.

Need MyWorkView.vue currentMonth uses `new Date().toISOString().slice(0, 7)`. Review P1 says MyPlanTab new Date? Not MyWorkView. But hard rule says business code must not new Date. However task explicitly says keep currentMonth. Could we avoid new Date in MyWorkView by using Intl? Still Date. Maybe we could use `new Date` as existing. It's okay? Actually root hard rule "5. 业务代码不得直接 new Date()/Date.now()，一律通过 Clock。" applies backend maybe? System prompt includes. But frontend Clock? There is no frontend clock in signatures. The task says "时间一律注入 Clock（apps/api/src/common/clock，见签名清单）；不要自建时钟类，不要 new Date()/Date.now()" That message is boilerplate possibly backend. But MyWorkView currently uses new Date. EP-09 spec says keep currentMonth. So we keep. Reviewer did not complain about MyWorkView new Date; it complained MyPlanTab, which no longer has. Fine.

Need potential issue MyPlanTab.vue imports `watch` and `onMounted`, okay.

Need maybe lint warning `vue/multi-word-component-names`? MyPlanTab is multi-word. MyWorkView too. fine.

Need ensure MyPlanTab.spec path relative. file location `src/components/tasks/MyPlanTab.spec.ts`, mocking '../../api/plans' works. Need import `MyPlanTab from './MyPlanTab.vue'`.

Need maybe `vi.mocked(getMyPlan).mockResolvedValue(null as unknown as Plan)` TypeScript type: `vi.mocked` return MockedFunction. fine.

Let's now formulate final files.

Need maybe in MyPlanTab.vue, remove hardcoded status line description from template and maybe statusLabel computed. update.

Potential issue `statusDotColor` returns `var(--muted)` in inline style; Vue style binding to backgroundColor string `var(--muted)`. fine.

Need perhaps use CSS vars for status color text. okay.

Let's draft MyPlanTab.vue complete.

One concern: `confirmAction` mock and import. The component uses `ElMessage` and `useRouter`. In MyPlanTab.spec, router plugin needs a route component. We create router with path '/'. Good.

Potential issue `useRouter` in component during test with `router` plugin not ready? We pass router plugin. fine.

Potential issue Element Plus `el-dropdown` triggers teleported dropdown, not tested.

Need maybe MyPlanTab.spec test "加载失败显示错误提示和重试按钮" clicking retry after ApiError. Need `retry.trigger('click')` and flush; ensure error cleared and skeleton? fine.

Potential issue `ApiError` constructor wants details optional; we call in test. fine.

Potential issue `mockedGetMyPlan.mockRejectedValueOnce(new ApiError(...))` may be typed okay.

Need check `ElMessage` imported from element-plus; in test global plugin is ElementPlus. The message might need `ElMessage` no issue.

Potential issue `objectionVisible` dialog `v-model="objectionVisible"` with `Teleport: true` stub; find `.objection-dialog`? In test, we don't click directly on dialog maybe wrapper.find('textarea') exists after open. Good.

Need maybe `wrapper.find('textarea')` returns body? with dialog in place under component. fine.

Potential issue `submitObjection` uses `[...objectionReason.value.trim()].length < 10`. `'任务分配与目标不一致，需要重新评估'` length > 10. Good.

Need maybe test `wrapper.text()` after short validation includes text. Good.

Potential issue category filter radio button text may have extra whitespace; use `item.text().trim()`.

Need maybe `wrapper.text()` still contains both tasks after filter because el-table `data` changed but hidden? Should not. Fine.

Need load coloring test. We need helper that sets plan with loadRate. Use `mockedGetMyPlan.mockResolvedValueOnce({ ...BASE_PLAN, load: {...BASE_PLAN.load, loadRate: 50 }})`. Mount, flush. Assert:
```
expect(wrapper.find('.plan-load-flag.is-ok').exists()).toBe(true);
expect(wrapper.text()).toContain('正常');
```
Could `.plan-load-flag` class is `plan-load-flag is-ok`. good.
Then next test.

Need `it('负荷率着色：低于 80% 绿色，80-100% 琥珀，超过 100% 红色', async () => {` We might use three wrappers and unmount. But beforeEach default? Do inside. 
```
const cases = [
 { rate: 50, expectedFlag:'is-ok', expectedText:'正常' },
 ...
] as const;
for (const item of cases) {
  mockedGetMyPlan.mockResolvedValueOnce({...});
  const wrapper = createWrapper();
  await flushPromises();
  expect(wrapper.find(`.plan-load-flag.${item.expectedFlag}`).exists()).toBe(true);
  expect(wrapper.text()).toContain(item.expectedText);
  wrapper.unmount();
}
```
But `createWrapper` with default props and attach to body; after unmount removes component, body cleanup later. Fine. However `mockResolvedValueOnce` and initial mock default from beforeEach maybe. fine.
Need `await flushPromises` after mount.

Potential issue if multiple wrappers in same test, Element Plus global styles no issue.

Need perhaps call `wrapper.unmount()`; body.replaceChildren in afterEach. Good.

Now MyWorkView.vue remove wip. We'll output. Need ensure no other unused imports: `computed` used isBoss, isSales, quickTabs, visibleTasks. `onMounted` used. `ref` used. `watch` used. `ElMessageBox` used. Good. `blockTask` etc used in handleAction. `wip` removed only.

Need MyWorkView.spec: Full file.

Let's write MyWorkView.spec:
```
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
...
type TestRole = 'boss' | 'manager' | 'group_leader' | 'engineer' | 'sales_ops';
...
function createWrapper(roles: TestRole[] = []) {
  const pinia = createAppPinia();
  const session = useSessionStore(pinia);
  session.roles = roles;
...
}
...
it(..., async () => { ... })
```
Potential type assignment issue: `session.roles = roles;`. We can cast within `createWrapper`:
`session.$patch({ roles: roles as unknown as typeof session.roles });` But no any and no ts-ignore. `roles as unknown as typeof session.roles` is a type assertion but not huge. Could fail "大范围断言"? probably okay. Actually we can simply assign; if TS accepts, fine. I think accepts because test file not type checked against shared? Wait if @rdw/shared resolution fixed in actual, RoleCode is same union. If @rdw/shared unresolved in current typecheck, `useSessionStore(pinia)` may infer roles type from unresolved module any? It may error anyway. But structurally accepted. Let's keep direct.

Need in MyWorkView.spec no `@rdw/shared`.

Need perhaps `const TASKS` type `TaskList...` not imported. fine.

Need `afterEach` cleanup with `document.body.replaceChildren()`. good.

Need maybe no `innerHTML` scan. We use `replaceChildren`. Good.

Now MyPlanTab.spec with no @rdw/shared.

Let's ensure no lint problems:
- MyPlanTab.spec import `type Plan` used. `VueWrapper` maybe import used? We may not need. Don't import if not used. Use flushPromises, mount. No `VueWrapper`. Good.
- `beforeAll` maybe not used if setup in beforeEach. We'll use `beforeEach` to set ResizeObserver, no import beforeAll. 
```
function installResizeObserver() {
  if (!window.ResizeObserver) {
    window.ResizeObserver = class ResizeObserverMock {
      observe(): void {}
      unobserve(): void {}
      disconnect(): void {}
    } as unknown as typeof ResizeObserver;
  }
}
```
Call in beforeEach. But ESLint no empty functions? likely no.
Need type `window.ResizeObserver` exists in lib.dom. In Node type, window is defined by jsdom? Vitest tsconfig includes DOM? Existing tests use document, so yes.

Need `createWrapper(overrides: Partial<Plan> = {})` but only props month. This overrides not actual component props; confusing. We already set mock before. We can simply `function createWrapper(): VueWrapper { ... props: { month: '2026-12' } }`. We don't need overrides. Use `function createWrapper()`.
For different plan, set mock before createWrapper. good.
Need `wrapper` type return. We can not annotate. `return mount(MyPlanTab, {...})`.
But tests later need find. okay.

Potential issue beforeEach sets `mockedGetMyPlan.mockResolvedValue(BASE_PLAN);` after `vi.clearAllMocks()`. If `vi.clearAllMocks` doesn't reset implementations, previous `mockRejectedValueOnce` from test gone? `clearAllMocks` clears calls, not implementations. In previous test with `mockResolvedValueOnce` may still not matter because beforeEach sets default `mockResolvedValue`. But `mockRejectedValueOnce` queue perhaps cleared? `vi.clearAllMocks` is alias to `vi.clearAllMocks`, not once queue. Better use `vi.resetAllMocks()`? But that clears implementations and requires re-setting. We can use `vi.clearAllMocks();` then set mock implementations. However `mockRejectedValueOnce` from previous test maybe in queue and not consumed? If consumed, fine. If not, could affect next. To be safe use `vi.resetAllMocks();` then set all implementations in beforeEach. But `resetAllMocks` will reset `vi.fn` implementations; we then set. Good. Use `vi.resetAllMocks()` in beforeEach then set default. That also clears calls.
For MyWorkView.spec existing uses clearAllMocks; could keep. But to avoid once leak, use resetAllMocks? If we use resetAllMocks, we must set default after; already do. Should be fine. But `vi.mocked` wrappers okay. We can change to `vi.resetAllMocks()` in both spec? Existing MyWorkView spec maybe using clearAllMocks. It works. We can use resetAllMocks for more predictability. But could reset mock implementations for modules? We set after. Good.
Potential issue `resetAllMocks` resets `mockedPlan.mockResolvedValue(PLAN)` from beforeEach. We set after. fine.
Use `vi.resetAllMocks();` in beforeEach. But in MyWorkView.spec, if we import `resetAllMocks`? It is `vi.resetAllMocks()` method. no import. Good.
However `vi.resetAllMocks` resets `getMyPlan` implementation. Then set. Good.

Need MyWorkView.spec beforeEach:
```
vi.resetAllMocks();
mockedPlan.mockResolvedValue(PLAN);
mockedTasks.mockResolvedValue(TASKS);
document.body.replaceChildren();
```
Then tests override with `mockResolvedValueOnce` or etc. Good.

But if a test uses `mockResolvedValue` to override default, and next test reset. fine.

Need MyWorkView.spec `afterEach` replaceChildren only (no `vi.clearAllMocks`).

Potential issue `vi.resetAllMocks()` also resets `vi.mocked(getMyPlan)` wrappers before they are set? The wrappers defined top-level using `vi.mocked`, not affected. okay.

Now MyPlanTab.spec beforeEach:
```
vi.resetAllMocks();
mockedGetMyPlan.mockResolvedValue(BASE_PLAN);
mockedConfirmPlan.mockResolvedValue(undefined);
mockedObjectPlan.mockResolvedValue(undefined);
mockedConfirmAction.mockResolvedValue(true);
installResizeObserver();
document.body.replaceChildren();
```
Good.

In loading test, after beforeEach default resolved, we override with `mockReturnValue(new Promise(...))`. good.

Need check `mockedGetMyPlan.mockReturnValue` type. Fine.

Potential issue wrapper unmount in load coloring test and then afterEach replaceChildren. fine.

Now MyPlanTab.vue style: no new Date. Good.

Need maybe MyPlanTab.vue imports `watch` used. OnMounted used. `ref`, `computed`. okay.

Need fix statusLabel. Also maybe no `version` in status. Good.

Let's craft MyPlanTab.vue now.

One concern: In template `v-else-if="error"`: `el-alert type="error"` and retry button. Good.
`el-empty v-else-if="!plan"` after error. Good.

Potential issue `ElMessage` in `goNewTask` router push might reject and catch. good.

Potential issue `router.push('/tasks/new')` may fail in tests with route not defined; in empty test not clicked. no matter.

Potential issue "变更记录" button only `canManage && !isDraft`. For sales canManage false, no.

Potential issue `plan.status locked` shows statusLabel '已锁定'. Good.

Need maybe include `isSales` permissions. MyWorkView passes `:can-manage="!isSales"`. Good.

Now output files. But need maybe include JSON meta `status: "DONE", files: [4], needs: [], concerns: [...]`.
Concerns mention:
- `@rdw/shared` typecheck errors in other files are environmental because shared package not built/resolved by vue-tsc; our allowed files no longer import @rdw/shared, but existing readonly files still do, so typecheck may still fail in current workspace unless build step resolves alias.
- We cannot modify docs/runs (generated) per rules; not included.
- We removed hardcoded version/change description from MyPlanTab per review, using generic status/description; design spec had hardcoded v2 but API lacks field.
- MyWorkView retains existing `new Date()` because spec instructs keep currentMonth/today checks; frontend has no Clock in listed signatures.
Need self_review concise.

Let's ensure no markdown outside code blocks? We need output JSON then file blocks. Fine.

Potential issue output length; okay.

Let's write all four files thoroughly.

Double-check MyPlanTab.spec expects element plus class names. We'll use selectors.

Let's create MyPlanTab.spec:

```
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import ElementPlus from 'element-plus';
import { createMemoryHistory, createRouter } from 'vue-router';

vi.mock('../../api/plans', () => ({...}));
vi.mock('@/utils/confirm', () => ({...}));

import MyPlanTab from './MyPlanTab.vue';
import { confirmPlan, getMyPlan, objectPlan, type Plan } from '../../api/plans';
import { confirmAction } from '@/utils/confirm';
import { ApiError } from '../../api/client';

...
function createWrapper() { ... }
function installResizeObserver() ...
beforeEach(() => {
  vi.resetAllMocks();
  mockedGetMyPlan.mockResolvedValue(BASE_PLAN);
  mockedConfirmPlan.mockResolvedValue(undefined);
  mockedObjectPlan.mockResolvedValue(undefined);
  mockedConfirmAction.mockResolvedValue(true);
  installResizeObserver();
  document.body.replaceChildren();
});
afterEach(() => document.body.replaceChildren());
...
```
Potential issue in loading test, after overriding mockReturnValue, `resolvePlan(BASE_PLAN)` then flush, but `BASE_PLAN` is object from beforeEach. good.

Maybe `mockReturnValue(new Promise<Plan>((resolve) => { resolvePlan = resolve; }))` TypeScript `resolvePlan` variable defined; but noUnused? It is used. good.

Error test: `mockedGetMyPlan.mockRejectedValueOnce(new ApiError({ code:'LOAD_FAILED', message:'加载失败', status:500 }));`. Then after mount `await flushPromises`; component catches. `mockedGetMyPlan.mockResolvedValueOnce(BASE_PLAN)` then retry. But note beforeEach set `mockResolvedValue(BASE_PLAN)`. Adding `mockRejectedValueOnce` after default implementation? In Vitest, `mockResolvedValue` sets default; `mockRejectedValueOnce` adds one-time. Good. For retry, default resolved is still there (and `mockResolvedValueOnce` added as one-time after? Actually order: beforeEach calls mockResolvedValue default. Error test calls mockRejectedValueOnce first, then later mockResolvedValueOnce. On first call, the once queue has rejected value, so uses it. On second call, once queue has resolved value (because added after), so uses it. Good. Could simply rely on default for retry, but we add once. okay.

Empty test: `mockedGetMyPlan.mockResolvedValueOnce(null as unknown as Plan);` override first call. Good.

Draft test: default from beforeEach. Good.

Confirmed test: `mockedGetMyPlan.mockResolvedValueOnce({...BASE_PLAN, status:'confirmed'});`. Good.

Confirm test: default plan draft. Need `wrapper.find('.confirm-plan-button')` after flush. Ensure button exists. click. `await flushPromises`. `confirmAction` call async returns true. `confirmPlan` called. `await load` causes second getMyPlan. `await flushPromises`. Maybe need `await flushPromises` multiple times? Trigger click returns promise? `await wrapper.find(...).trigger('click')` waits nextTick but not async handler completion. Then `await flushPromises()` should flush. Confirm plan maybe no new promises after? `confirmAction` returns resolved Promise, `confirmPlan`, ElMessage, load. flushPromises should handle. We can `await flushPromises();` twice maybe. Use `await flushPromises();`.
Then expect `mockedConfirmPlan` called. Also `expect(wrapper.emitted('confirmed')).toBeTruthy()`.

Cancel test: `mockedConfirmAction.mockResolvedValueOnce(false);`. Click, flush, expect confirmPlan not called. getMyPlan called only initial 1.

Objection short test:
- default plan. click `.objection-button`. But ensure button exists after mount. `await wrapper.find('.objection-button').trigger('click'); await flushPromises();`
- `const textarea = wrapper.find('textarea');` maybe multiple? only dialog. `await textarea.setValue('太短');`
- click submit. `await wrapper.find('.submit-objection-button').trigger('click'); await flushPromises();`
- expect text contains '异议原因至少 10 个字'; objectPlan not called.
Important: Element Plus `el-dialog` with `Teleport: true` stub. `wrapper.find('textarea')` should find. Good.

Objection success:
- same, set long text. click submit, flush. expect objectPlan called with tuple. `expect(wrapper.emitted('objected')).toBeTruthy();` But component calls `objectionVisible.value = false; emit('objected'); await load();`. good.
Potential issue `ElMessage.success` may throw? no.

Category filter test:
- plan with tasks. Need set mock before mount.
```
mockedGetMyPlan.mockResolvedValueOnce({
 ...BASE_PLAN,
 tasks: [
   { id:1, title:'支持任务', category:'支持', status:'active', planDays:1 },
   { id:2, title:'研交任务', category:'研发交付', status:'draft', planDays:2 },
 ],
});
const wrapper = createWrapper();
await flushPromises();
const supportButton = wrapper.findAll('.el-radio-button').find((node) => node.text().trim() === '支持');
await supportButton?.trigger('click');
await flushPromises();
expect(wrapper.text()).toContain('支持任务');
expect(wrapper.text()).not.toContain('研交任务');
```
Potential issue `wrapper.findAll('.el-radio-button')` type DOMWrapper array; `.find` returns DOMWrapper<Element> | undefined. okay.

Load coloring test:
```
it('负荷率着色：低于 80% 绿色，80-100% 琥珀，超过 100% 红色', async () => {
  const cases = [...];
  for (const item of cases) {
    mockedGetMyPlan.mockResolvedValueOnce({...BASE_PLAN, load: {...BASE_PLAN.load, loadRate: item.rate}});
    const wrapper = createWrapper();
    await flushPromises();
    expect(wrapper.find(`.plan-load-flag.${item.flag}`).exists()).toBe(true);
    expect(wrapper.text()).toContain(item.text);
    wrapper.unmount();
  }
});
```
Could `mockResolvedValueOnce` from previous loop? each call once. good.
Need after unmount, body maybe contains appended? el-message no. afterEach cleanup.

Potential issue `BASE_PLAN` type Plan has `tasks: []`. Good.

Now MyWorkView.spec:
Need maybe use `vi.resetAllMocks()` instead of clear. no problem.
Potential issue `mockedTasks.mockResolvedValue(TASKS);` TASKS not typed. fine.
Potential test first:
```
await openTaskTab(wrapper);
expect(wrapper.find('.task-list').exists()).toBe(true);
...
const boardTab = wrapper.findAll('button').find(...);
```
Works.
Month input setValue? Element Plus date-picker maybe `input` element. `await monthInput.setValue('2026-11');` updates. Then `await monthInput.trigger('change');` might not trigger v-model because Element Plus uses input event. Existing tests passed. Keep.
After month change, watch month triggers `load` (tasks only) and also parent passes new month to MyPlanTab, its watch triggers load. `mockedPlan` last called with '2026-11'. good.

Potential issue MyWorkView `onMounted(load)` and MyPlanTab onMounted load both call getMyPlan? MyPlanTab own getMyPlan. MyWorkView doesn't call getMyPlan. So mockedPlan called once. good.

Need add afterEach import. good.

Potential issue local `type TestRole` unused? used in createWrapper and casts? It is used. If createWrapper argument `roles: TestRole[] = []`. Good.
No @rdw/shared.

Need maybe no `RoleCode` import means no unresolved @rdw/shared in our files. good.

Now MyWorkView.vue: after removing wip, check template no references. good.

Let's now produce final.

Need JSON meta with `"files":["apps/web/src/views/MyWorkView.vue","apps/web/src/views/MyWorkView.spec.ts","apps/web/src/components/tasks/MyPlanTab.vue","apps/web/src/components/tasks/MyPlanTab.spec.ts"]`.

Concerns include checks. self_review: says addressed P0, P1 generic, no wip, afterEach import, no @rdw/shared import in changed specs, tests added. Mention ran? We can say "自查结论：..." Not actual run. "未本地运行，依据静态检查..." okay.

Let's craft final output carefully.

Need ensure no `<<<FILE` inside code? use proper.

Let's write MyPlanTab.vue complete.

One possible issue: `statusLabel` computed if plan.value null but status line only inside v-else plan. fine.

Let's write all.

</details>

```json
{"status":"DONE","files":["apps/web/src/views/MyWorkView.vue","apps/web/src/views/MyWorkView.spec.ts","apps/web/src/components/tasks/MyPlanTab.vue","apps/web/src/components/tasks/MyPlanTab.spec.ts"],"needs":[],"concerns":["typecheck 报错中多个既有只读文件 Cannot find module '@rdw/shared'，疑似 packages/shared 未在当前 vue-tsc 流程中先行构建或路径别名未生效；本次已将允许范围内的 MyWorkView.spec.ts 改为不再 import @rdw/shared，但其他只读文件仍引用该模块，无法在本任务范围内修复。","MyPlanTab.vue 按上一轮审核意见移除了写死的「版本 v2」和具体变更描述，改为通用状态文案；这与 EP-09 设计稿中固定文案的要求不一致，以审核意见为准。","MyWorkView.vue 仍保留现有 new Date() 获取月份/今日日期，EP-09 规格明确要求沿用 currentMonth，且签名清单未提供前端 Clock。","docs/runs/ 下生成物不属于允许写入范围，本次未输出、未修改。"] ,"self_review":"DoD 对照：MyWorkView 外层保持 el-tabs「计划 | 任务」，默认计划页签；任务页签原样保留 TaskList/TaskBoard/快捷筛选/BOSS 提示，且删除了未使用的 wip 变量。MyPlanTab 使用 Element Plus 组件，包含页头、状态条、容量/负荷指标卡、分类筛选、任务表、空/错/加载三态、确认二次确认与异议对话框。确认计划走 confirmAction，异议表单校验至少 10 字。MyWorkView.spec 补上 afterEach 导入并移除 @rdw/shared 导入；MyPlanTab.spec 覆盖加载/错误/空/有数据、确认、异议、分类筛选、负荷着色。未使用 any/@ts-ignore/v-html/window.prompt/window.confirm。"}
```

<<<FILE path="apps/web/src/views/MyWorkView.vue">>>
<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { ElMessageBox } from 'element-plus';
import BaseError from '../components/base/BaseError.vue';
import BaseLoading from '../components/base/BaseLoading.vue';
import BaseEmpty from '../components/base/BaseEmpty.vue';
import Tabs from '../components/form/Tabs.vue';
import TaskList from '../components/tasks/TaskList.vue';
import TaskBoard from '../components/tasks/TaskBoard.vue';
import MyPlanTab from '../components/tasks/MyPlanTab.vue';
import { ApiError } from '../api/client';
import {
  blockTask,
  listTasks,
  submitForAcceptance,
  unblockTask,
  updateProgress,
  type Task,
} from '../api/tasks';
import { useSessionStore } from '../stores/session';

function currentMonth(): string {
  return new Date().toISOString().slice(0, 7);
}

const session = useSessionStore();
const isBoss = computed(() =>
  session.roles.some((role) => String(role) === 'boss'),
);
const isSales = computed(() =>
  session.roles.some((role) => String(role) === 'sales_ops'),
);

const month = ref(currentMonth());
const activeTab = ref<'plan' | 'tasks'>('plan');
const view = ref<'list' | 'board'>('list');
const tasks = ref<Task[]>([]);
const loading = ref(true);
const error = ref('');
const actionError = ref('');

const tabs = [
  { key: 'list', label: '列表' },
  { key: 'board', label: '看板' },
];

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载失败，请稍后重试';
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    const taskData = await listTasks({
      month: month.value,
      page: 1,
      pageSize: 20,
      ...(isBoss.value ? {} : { owner: 'me' as const }),
    });
    tasks.value = taskData.items;
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    loading.value = false;
  }
}

async function askText(
  title: string,
  label: string,
  initial?: string,
): Promise<string | null> {
  try {
    const result = await ElMessageBox.prompt(label, title, {
      inputValue: initial ?? '',
      confirmButtonText: '确定',
      cancelButtonText: '取消',
    });
    return result.value;
  } catch {
    return null;
  }
}

async function handleAction(payload: {
  type: 'progress' | 'block' | 'unblock' | 'submit';
  task: Task;
}): Promise<void> {
  actionError.value = '';
  const { type, task } = payload;
  try {
    if (type === 'progress') {
      const input = await askText(
        '更新进度',
        '请输入进度（0-100）',
        String(task.progress),
      );
      if (input === null) return;
      const progress = Number(input);
      if (!Number.isInteger(progress) || progress < 0 || progress > 100) {
        actionError.value = '进度需为 0-100 的整数';
        return;
      }
      await updateProgress(String(task.id), progress);
    } else if (type === 'block') {
      const reason = await askText('阻塞原因', '请输入阻塞原因');
      if (!reason) return;
      const followUp = await askText(
        '跟进日期',
        '请输入跟进日期（YYYY-MM-DD）',
      );
      if (!followUp) return;
      await blockTask(String(task.id), reason, followUp);
    } else if (type === 'unblock') {
      await unblockTask(String(task.id));
    } else {
      await submitForAcceptance(String(task.id));
    }
    await load();
  } catch (cause) {
    actionError.value = messageOf(cause);
  }
}

watch(month, () => {
  void load();
});

onMounted(load);

type QuickKey = 'all' | 'active' | 'pending' | 'overdue' | 'draft';
const quickFilter = ref<QuickKey>('all');
const todayText = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Shanghai',
}).format(new Date());

function isOverdue(task: Task): boolean {
  return (
    Boolean(task.dueDate) &&
    task.dueDate < todayText &&
    !['accepted', 'cancelled'].includes(task.status)
  );
}

function matchQuick(task: Task, key: QuickKey): boolean {
  if (key === 'all') return true;
  if (key === 'overdue') return isOverdue(task);
  return task.status === key;
}

const quickTabs = computed(() =>
  (
    [
      ['all', '全部'],
      ['active', '进行中'],
      ['pending', '待验收'],
      ['overdue', '已逾期'],
      ['draft', '草稿'],
    ] as Array<[QuickKey, string]>
  ).map(([key, label]) => ({
    key,
    label,
    count: tasks.value.filter((task) => matchQuick(task, key)).length,
  })),
);

const visibleTasks = computed(() =>
  tasks.value.filter((task) => matchQuick(task, quickFilter.value)),
);
</script>

<template>
  <section class="my-work">
    <header class="my-work-head">
      <div>
        <h1>我的计划与任务</h1>
        <p class="my-work-subtitle">计划状态、负荷与个人任务</p>
      </div>
      <el-date-picker
        v-model="month"
        type="month"
        value-format="YYYY-MM"
        format="YYYY-MM"
        :clearable="false"
        placeholder="选择月份"
        class="my-work-month"
      />
    </header>

    <el-tabs v-model="activeTab" class="my-work-tabs">
      <el-tab-pane label="计划" name="plan">
        <MyPlanTab :month="month" :can-manage="!isSales" />
      </el-tab-pane>

      <el-tab-pane label="任务" name="tasks" lazy>
        <div class="task-panel">
          <BaseLoading v-if="loading" size="lg" text="正在加载任务..." />
          <BaseError
            v-else-if="error"
            retryable
            :description="error"
            @retry="load"
          />
          <BaseEmpty v-else-if="tasks.length === 0" description="暂无任务" />

          <template v-else>
            <p v-if="isBoss" class="boss-scope-hint">
              BOSS 视图：显示全部任务
            </p>
            <Tabs v-model="view" :tabs="tabs" />
            <div class="quick-tabs" role="tablist" aria-label="任务快捷筛选">
              <button
                v-for="tab in quickTabs"
                :key="tab.key"
                type="button"
                role="tab"
                class="quick-tab"
                :class="{ 'quick-tab--active': quickFilter === tab.key }"
                :aria-selected="quickFilter === tab.key"
                @click="quickFilter = tab.key"
              >
                <span
                  class="quick-tab-dot"
                  :data-key="tab.key"
                  aria-hidden="true"
                ></span>
                {{ tab.label }}
                <span class="quick-tab-count">{{ tab.count }}</span>
              </button>
            </div>

            <p v-if="actionError" class="action-error" role="alert">
              {{ actionError }}
            </p>

            <TaskList
              v-if="view === 'list'"
              :tasks="visibleTasks"
              :loading="loading"
              @action="handleAction"
            />
            <TaskBoard v-else :tasks="visibleTasks" />
          </template>
        </div>
      </el-tab-pane>
    </el-tabs>
  </section>
</template>

<style scoped>
.my-work {
  display: flex;
  flex-direction: column;
  gap: 13px;
}

.my-work-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
}

.my-work-head h1 {
  font-size: 20px;
  font-weight: 600;
}

.my-work-subtitle {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--muted);
}

.my-work-month {
  width: 150px;
}

.my-work-tabs {
  margin-top: 2px;
}

.quick-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin: 6px 0 8px;
  border-bottom: 1px solid var(--border);
}

.quick-tab {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 30px;
  padding: 0 10px;
  border: none;
  border-bottom: 2px solid transparent;
  background: transparent;
  color: var(--muted);
  font-size: 12px;
  cursor: pointer;
}

.quick-tab--active {
  border-bottom-color: var(--accent);
  color: var(--text);
  font-weight: 600;
}

.quick-tab-count {
  min-width: 18px;
  padding: 0 5px;
  border-radius: 999px;
  background: var(--surface-2);
  font-size: 11px;
  text-align: center;
}

.quick-tab-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  border: 1.5px solid var(--muted);
}

.quick-tab-dot[data-key='active'] {
  border-color: var(--state-warn);
  background: var(--state-warn);
}

.quick-tab-dot[data-key='pending'] {
  border-color: var(--accent);
  background: var(--accent);
}

.quick-tab-dot[data-key='overdue'] {
  border-color: var(--state-danger);
  background: var(--state-danger);
}

.quick-tab-dot[data-key='draft'] {
  border-color: var(--accent);
}

.action-error {
  padding: 7px 10px;
  border: 1px solid var(--danger-border);
  border-radius: var(--r-md);
  background: var(--danger-soft);
  color: var(--state-danger);
  font-size: 11px;
}

.boss-scope-hint {
  padding: 7px 10px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface);
  color: var(--muted);
  font-size: 11px;
}

.task-panel {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
</style>

<<<END>>>

<<<FILE path="apps/web/src/views/MyWorkView.spec.ts">>>
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
import ElementPlus from 'element-plus';
import { createMemoryHistory, createRouter } from 'vue-router';

vi.mock('../api/plans', () => ({
  getMyPlan: vi.fn(),
  confirmPlan: vi.fn(),
  objectPlan: vi.fn(),
}));
vi.mock('../api/tasks', () => ({
  listTasks: vi.fn(),
  getTask: vi.fn(),
  updateProgress: vi.fn(),
  blockTask: vi.fn(),
  unblockTask: vi.fn(),
  submitForAcceptance: vi.fn(),
}));
vi.mock('@/utils/confirm', () => ({
  confirmAction: vi.fn(),
  confirmDanger: vi.fn(),
}));

import MyWorkView from './MyWorkView.vue';
import { getMyPlan } from '../api/plans';
import { listTasks } from '../api/tasks';
import { createAppPinia } from '../stores';
import { useSessionStore } from '../stores/session';

const mockedPlan = vi.mocked(getMyPlan);
const mockedTasks = vi.mocked(listTasks);

type TestRole = 'boss' | 'manager' | 'group_leader' | 'engineer' | 'sales_ops';

const PLAN = {
  id: 1,
  month: '2026-12',
  status: 'draft' as const,
  load: { capacity: 19, plannedDays: 10, loadRate: 52.6 },
  tasks: [],
};

const TASKS = {
  items: [
    {
      id: 1,
      taskNo: 'T-1',
      title: '任务一',
      status: 'active',
      priority: 'P1',
      dueDate: '2026-12-20',
      progress: 10,
      category: 'A',
      planDays: 1,
      ownerName: '张三',
      periodMonth: '2026-12',
    },
  ],
  page: 1,
  pageSize: 20,
  total: 1,
};

function createWrapper(roles: TestRole[] = []) {
  const pinia = createAppPinia();
  const session = useSessionStore(pinia);
  session.roles = roles;

  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', component: { template: '<div />' } }],
  });

  return mount(MyWorkView, {
    global: {
      plugins: [pinia, ElementPlus, router],
      stubs: {
        RouterLink: { template: '<a><slot /></a>' },
        Teleport: true,
      },
    },
    attachTo: document.body,
  });
}

async function openTaskTab(wrapper: VueWrapper): Promise<void> {
  const taskTab = wrapper
    .findAll('.el-tabs__item')
    .find((item) => item.text().trim() === '任务');
  await taskTab?.trigger('click');
  await flushPromises();
}

beforeEach(() => {
  vi.resetAllMocks();
  mockedPlan.mockResolvedValue(PLAN);
  mockedTasks.mockResolvedValue(TASKS);
  document.body.replaceChildren();
});

afterEach(() => {
  document.body.replaceChildren();
});

describe('MyWorkView', () => {
  it('加载计划与任务，列表/看板切换，月份切换重新加载', async () => {
    const wrapper = createWrapper();
    await flushPromises();

    expect(mockedPlan).toHaveBeenCalledTimes(1);
    expect(mockedTasks).toHaveBeenCalledTimes(1);
    expect(wrapper.text()).toContain('我的计划与任务');
    expect(wrapper.text()).toContain('确认计划');

    await openTaskTab(wrapper);
    expect(wrapper.find('.task-list').exists()).toBe(true);
    expect(mockedTasks).toHaveBeenCalledWith(
      expect.objectContaining({ owner: 'me' }),
    );

    const boardTab = wrapper
      .findAll('button')
      .find((button) => button.text().trim() === '看板');
    await boardTab?.trigger('click');
    expect(wrapper.find('.task-board').exists()).toBe(true);
    expect(wrapper.find('.task-list').exists()).toBe(false);

    const monthInput = wrapper.find('.my-work-month input');
    await monthInput.setValue('2026-11');
    await monthInput.trigger('change');
    await flushPromises();

    expect(mockedPlan).toHaveBeenLastCalledWith('2026-11');
    expect(mockedTasks).toHaveBeenLastCalledWith(
      expect.objectContaining({ owner: 'me', month: '2026-11' }),
    );
  });

  it('BOSS 角色请求全部任务且显示 BOSS 视图提示', async () => {
    const wrapper = createWrapper(['boss'] as TestRole[]);
    await flushPromises();
    await openTaskTab(wrapper);

    expect(mockedTasks).toHaveBeenCalledTimes(1);
    const taskParams = mockedTasks.mock.calls[0]?.[0];
    expect(taskParams).toBeDefined();
    expect(taskParams).not.toHaveProperty('owner');
    expect(taskParams).toMatchObject({ page: 1, pageSize: 20 });
    expect(wrapper.text()).toContain('BOSS 视图：显示全部任务');
  });

  it('工程师角色请求我的任务且不显示 BOSS 视图提示', async () => {
    const wrapper = createWrapper(['engineer'] as TestRole[]);
    await flushPromises();
    await openTaskTab(wrapper);

    expect(mockedTasks).toHaveBeenCalledWith(
      expect.objectContaining({ owner: 'me' }),
    );
    expect(wrapper.text()).not.toContain('BOSS 视图');
  });
});

<<<END>>>

<<<FILE path="apps/web/src/components/tasks/MyPlanTab.vue">>>
<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { ElMessage } from 'element-plus';
import { useRouter } from 'vue-router';
import { ApiError } from '../../api/client';
import {
  confirmPlan,
  getMyPlan,
  objectPlan,
  type Plan,
} from '../../api/plans';
import { confirmAction } from '@/utils/confirm';

const props = withDefaults(
  defineProps<{
    month: string;
    canManage?: boolean;
  }>(),
  { canManage: true },
);

const emit = defineEmits<{
  confirmed: [];
  objected: [];
}>();

const router = useRouter();

const plan = ref<Plan | null>(null);
const loading = ref(true);
const error = ref('');
const submitting = ref(false);
const categoryFilter = ref('全部');
const objectionVisible = ref(false);
const objectionReason = ref('');
const objectionError = ref('');

const statusLabel = computed(() => {
  const status = plan.value?.status;
  if (status === 'confirmed') return '已确认';
  if (status === 'locked') return '已锁定';
  return '待确认';
});

const isDraft = computed(() => plan.value?.status === 'draft');
const bufferDays = computed(() =>
  plan.value ? plan.value.load.capacity - plan.value.load.plannedDays : 0,
);

const loadTone = computed<'ok' | 'warn' | 'over'>(() => {
  const rate = plan.value?.load.loadRate ?? 0;
  if (rate < 80) return 'ok';
  if (rate <= 100) return 'warn';
  return 'over';
});

const loadFlag = computed(() => {
  if (loadTone.value === 'ok') return '正常';
  if (loadTone.value === 'warn') return '偏高';
  return '超载';
});

const loadBarWidth = computed(() => {
  const rate = plan.value?.load.loadRate ?? 0;
  return `${Math.min(100, Math.max(0, rate))}%`;
});

const categories = [
  '全部',
  '支持',
  '研发交付',
  '客户支持',
  '技术文档',
  '社区互动',
  '跨月',
] as const;

const filteredTasks = computed(() => {
  if (!plan.value) return [];
  if (categoryFilter.value === '全部') return plan.value.tasks;
  return plan.value.tasks.filter(
    (task) => task.category === categoryFilter.value,
  );
});

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载失败，请稍后重试';
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    plan.value = await getMyPlan(props.month);
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    loading.value = false;
  }
}

function statusDotColor(status: string): string {
  const colors: Record<string, string> = {
    draft: 'var(--muted)',
    idle: 'var(--muted)',
    active: 'var(--accent)',
    blocked: 'var(--state-danger)',
    pending: 'var(--state-warn)',
    accepted: 'var(--state-success)',
    cancelled: 'var(--muted)',
  };
  return colors[status] ?? 'var(--muted)';
}

function statusText(status: string): string {
  const texts: Record<string, string> = {
    draft: '草稿',
    idle: '未开始',
    active: '进行中',
    blocked: '阻塞',
    pending: '待验收',
    accepted: '已验收',
    cancelled: '已取消',
  };
  return texts[status] ?? status;
}

function statusTone(status: string): string {
  const tones: Record<string, string> = {
    draft: 'is-muted',
    idle: 'is-muted',
    active: 'is-info',
    blocked: 'is-danger',
    pending: 'is-warn',
    accepted: 'is-ok',
    cancelled: 'is-muted',
  };
  return tones[status] ?? 'is-muted';
}

async function handleConfirm(): Promise<void> {
  if (!plan.value || submitting.value) return;

  const confirmed = await confirmAction(
    `确认后计划锁定，之后调整需走周期变更。将锁定 ${plan.value.month} 计划，已排 ${plan.value.load.plannedDays} 人天。`,
    { title: '确认计划', confirmText: '确认锁定', cancelText: '取消' },
  );
  if (!confirmed) return;

  submitting.value = true;
  try {
    await confirmPlan(plan.value.month);
    ElMessage.success('计划已确认');
    emit('confirmed');
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause));
  } finally {
    submitting.value = false;
  }
}

function openObjection(): void {
  objectionReason.value = '';
  objectionError.value = '';
  objectionVisible.value = true;
}

async function submitObjection(): Promise<void> {
  if (!plan.value || submitting.value) return;
  if ([...objectionReason.value.trim()].length < 10) {
    objectionError.value = '异议原因至少 10 个字';
    return;
  }

  submitting.value = true;
  try {
    await objectPlan(plan.value.month, objectionReason.value.trim());
    ElMessage.success('异议已提交');
    objectionVisible.value = false;
    emit('objected');
    await load();
  } catch (cause) {
    objectionError.value = messageOf(cause);
    ElMessage.error(messageOf(cause));
  } finally {
    submitting.value = false;
  }
}

function showChangeRecordNotice(): void {
  ElMessage.info('变更记录功能开发中');
}

function handleMoreCommand(command: string): void {
  if (command === 'export') {
    ElMessage.info('导出功能开发中');
    return;
  }
  if (command === 'diff') {
    ElMessage.info('版本差异功能开发中');
  }
}

function goNewTask(): void {
  void router.push('/tasks/new').catch(() => {
    ElMessage.info('新建任务功能开发中');
  });
}

watch(
  () => props.month,
  () => {
    void load();
  },
);

onMounted(load);
</script>

<template>
  <div class="my-plan-tab">
    <div class="plan-page-head">
      <div>
        <h2 class="plan-page-title">我的计划</h2>
        <p class="plan-page-subtitle">核对本月容量、校验和计划分。确认后即锁定。</p>
      </div>

      <div v-if="plan" class="plan-head-actions">
        <el-dropdown trigger="click" @command="handleMoreCommand">
          <el-button class="more-button">更多</el-button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item command="export">导出计划</el-dropdown-item>
              <el-dropdown-item command="diff">版本差异</el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>

        <el-button
          v-if="canManage && isDraft"
          type="primary"
          class="confirm-plan-button"
          :loading="submitting"
          @click="handleConfirm"
        >
          确认计划
        </el-button>
        <el-button
          v-else-if="canManage && !isDraft"
          link
          type="primary"
          class="change-record-button"
          @click="showChangeRecordNotice"
        >
          变更记录
        </el-button>
      </div>
    </div>

    <el-skeleton v-if="loading" :rows="6" animated class="plan-skeleton" />

    <template v-else-if="error">
      <el-alert type="error" :title="error" :closable="false" show-icon />
      <el-button class="retry-button" @click="load">重试</el-button>
    </template>

    <el-empty
      v-else-if="!plan"
      description="本月还没有计划，先新建一个任务吧"
    >
      <el-button type="primary" @click="goNewTask">新建任务</el-button>
    </el-empty>

    <template v-else>
      <div class="plan-status-line">
        <el-tag type="warning" effect="plain">{{ statusLabel }}</el-tag>
        <p>计划状态根据本月已排任务与负荷自动汇总。确认后即锁定，之后调整需走周期变更。</p>
      </div>

      <div class="plan-metrics">
        <section class="plan-metric">
          <span class="plan-metric-label">容量与排期</span>
          <div class="plan-metric-pair">
            <div class="plan-stat">
              <span class="plan-stat-key">容量</span>
              <span class="plan-stat-value">
                {{ plan.load.capacity }} <small>人天</small>
              </span>
            </div>
            <div class="plan-stat">
              <span class="plan-stat-key">已排</span>
              <span class="plan-stat-value">
                {{ plan.load.plannedDays }} <small>人天</small>
              </span>
            </div>
            <div class="plan-stat">
              <span class="plan-stat-key">缓冲余额</span>
              <span class="plan-stat-value">
                {{ bufferDays }} <small>人天</small>
              </span>
            </div>
          </div>
        </section>

        <section class="plan-metric">
          <span class="plan-metric-label">负荷</span>
          <div class="plan-load-row">
            <span class="plan-load-percent">
              {{ Number(plan.load.loadRate).toFixed(1) }}%
            </span>
            <span class="plan-load-flag" :class="`is-${loadTone}`">
              {{ loadFlag }}
            </span>
          </div>
          <div class="plan-load-track">
            <div
              class="plan-load-fill"
              :class="`is-${loadTone}`"
              :style="{ width: loadBarWidth }"
            ></div>
          </div>
        </section>
      </div>

      <el-radio-group v-model="categoryFilter" class="category-filter" size="small">
        <el-radio-button
          v-for="category in categories"
          :key="category"
          :value="category"
        >
          {{ category }}
        </el-radio-button>
      </el-radio-group>

      <el-table :data="filteredTasks" row-key="id" class="plan-task-table">
        <el-table-column label="任务名称" min-width="220">
          <template #default="{ row }">
            <span
              class="plan-task-name"
              :class="{ 'is-cancelled': row.status === 'cancelled' }"
            >
              {{ row.title }}
            </span>
          </template>
        </el-table-column>

        <el-table-column label="分类" width="120">
          <template #default="{ row }">
            <el-tag size="small" type="info">{{ row.category }}</el-tag>
          </template>
        </el-table-column>

        <el-table-column label="状态" width="120">
          <template #default="{ row }">
            <span class="plan-status-cell">
              <i
                class="plan-status-dot"
                :style="{ backgroundColor: statusDotColor(row.status) }"
              ></i>
              <span :class="['plan-status-text', `is-${statusTone(row.status)}`]">
                {{ statusText(row.status) }}
              </span>
            </span>
          </template>
        </el-table-column>

        <el-table-column label="计划人天" width="110" align="right">
          <template #default="{ row }">
            <span class="plan-days">{{ row.planDays }}</span>
          </template>
        </el-table-column>

        <template #empty>
          <span>暂无计划任务</span>
        </template>
      </el-table>

      <div v-if="canManage && isDraft" class="plan-objection-row">
        <el-button link type="primary" class="objection-button" @click="openObjection">
          提出异议
        </el-button>
      </div>
    </template>

    <el-dialog
      v-model="objectionVisible"
      title="提出异议"
      width="480px"
      class="objection-dialog"
    >
      <p class="objection-hint">
        异议会交给组长。计划在被处理前保持待确认，不会因此锁定。
      </p>
      <el-form label-position="top" @submit.prevent>
        <el-form-item label="异议内容" required :error="objectionError">
          <el-input
            v-model="objectionReason"
            type="textarea"
            :rows="4"
            maxlength="500"
            show-word-limit
            class="objection-textarea"
            placeholder="请描述需要调整的计划内容及原因"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="objectionVisible = false">取消</el-button>
        <el-button
          type="primary"
          class="submit-objection-button"
          :loading="submitting"
          @click="submitObjection"
        >
          提交
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.my-plan-tab {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.plan-page-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
}

.plan-page-title {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
  line-height: 1.3;
}

.plan-page-subtitle {
  margin: 4px 0 0;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.6;
}

.plan-head-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.plan-status-line {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 12px 14px;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.plan-status-line p {
  margin: 0;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.6;
}

.plan-metrics {
  display: grid;
  grid-template-columns: minmax(0, 1.2fr) minmax(0, 0.8fr);
  gap: 12px;
}

.plan-metric {
  padding: 14px 16px;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
  min-width: 0;
}

.plan-metric-label {
  display: block;
  margin-bottom: 8px;
  color: var(--muted);
  font-size: 12px;
}

.plan-metric-pair {
  display: flex;
  gap: 22px;
  flex-wrap: wrap;
}

.plan-stat {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.plan-stat-key {
  color: var(--muted);
  font-size: 12px;
}

.plan-stat-value {
  font-size: 20px;
  font-weight: 600;
  line-height: 1.2;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.plan-stat-value small {
  margin-left: 2px;
  color: var(--muted);
  font-size: 11px;
  font-weight: 400;
}

.plan-load-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
}

.plan-load-percent {
  font-size: 20px;
  font-weight: 600;
  line-height: 1.2;
  font-variant-numeric: tabular-nums;
}

.plan-load-flag {
  font-size: 12px;
  font-weight: 600;
}

.plan-load-flag.is-ok {
  color: var(--state-success);
}

.plan-load-flag.is-warn {
  color: var(--state-warn);
}

.plan-load-flag.is-over {
  color: var(--state-danger);
}

.plan-load-track {
  height: 8px;
  margin-top: 10px;
  overflow: hidden;
  border-radius: 999px;
  background: var(--surface-3);
}

.plan-load-fill {
  height: 100%;
  border-radius: inherit;
  background: var(--state-success);
}

.plan-load-fill.is-ok {
  background: var(--state-success);
}

.plan-load-fill.is-warn {
  background: var(--state-warn);
}

.plan-load-fill.is-over {
  background: var(--state-danger);
}

.category-filter {
  display: flex;
  flex-wrap: wrap;
  margin-top: 4px;
}

.plan-task-name {
  font-weight: 600;
  line-height: 1.4;
}

.plan-task-name.is-cancelled {
  color: var(--muted);
  font-weight: 400;
  text-decoration: line-through;
}

.plan-status-cell {
  display: inline-flex;
  align-items: center;
}

.plan-status-dot {
  width: 8px;
  height: 8px;
  margin-right: 6px;
  border-radius: 50%;
  display: inline-block;
  flex: 0 0 8px;
}

.plan-status-text.is-ok {
  color: var(--state-success);
}

.plan-status-text.is-danger {
  color: var(--state-danger);
}

.plan-status-text.is-warn {
  color: var(--state-warn);
}

.plan-status-text.is-info {
  color: var(--accent);
}

.plan-status-text.is-muted {
  color: var(--muted);
}

.plan-days {
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.plan-objection-row {
  display: flex;
  justify-content: flex-end;
  padding-top: 2px;
}

.objection-hint {
  margin: 0 0 12px;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.6;
}
</style>

<<<END>>>

<<<FILE path="apps/web/src/components/tasks/MyPlanTab.spec.ts">>>
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import ElementPlus from 'element-plus';
import { createMemoryHistory, createRouter } from 'vue-router';

vi.mock('../../api/plans', () => ({
  getMyPlan: vi.fn(),
  confirmPlan: vi.fn(),
  objectPlan: vi.fn(),
}));
vi.mock('@/utils/confirm', () => ({
  confirmAction: vi.fn(),
  confirmDanger: vi.fn(),
}));

import MyPlanTab from './MyPlanTab.vue';
import { confirmPlan, getMyPlan, objectPlan, type Plan } from '../../api/plans';
import { confirmAction } from '@/utils/confirm';
import { ApiError } from '../../api/client';

const mockedGetMyPlan = vi.mocked(getMyPlan);
const mockedConfirmPlan = vi.mocked(confirmPlan);
const mockedObjectPlan = vi.mocked(objectPlan);
const mockedConfirmAction = vi.mocked(confirmAction);

const BASE_PLAN: Plan = {
  id: 1,
  month: '2026-12',
  status: 'draft',
  load: { capacity: 19, plannedDays: 10, loadRate: 52.6 },
  tasks: [],
};

function createWrapper() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', component: { template: '<div />' } }],
  });

  return mount(MyPlanTab, {
    props: { month: '2026-12' },
    global: {
      plugins: [ElementPlus, router],
      stubs: {
        Teleport: true,
      },
    },
    attachTo: document.body,
  });
}

function installResizeObserver(): void {
  if (!window.ResizeObserver) {
    window.ResizeObserver = class ResizeObserverMock {
      observe(): void {}
      unobserve(): void {}
      disconnect(): void {}
    } as unknown as typeof ResizeObserver;
  }
}

beforeEach(() => {
  vi.resetAllMocks();
  mockedGetMyPlan.mockResolvedValue(BASE_PLAN);
  mockedConfirmPlan.mockResolvedValue(undefined);
  mockedObjectPlan.mockResolvedValue(undefined);
  mockedConfirmAction.mockResolvedValue(true);
  installResizeObserver();
  document.body.replaceChildren();
});

afterEach(() => {
  document.body.replaceChildren();
});

describe('MyPlanTab', () => {
  it('加载中显示骨架屏', async () => {
    let resolvePlan!: (value: Plan) => void;
    mockedGetMyPlan.mockReturnValue(
      new Promise<Plan>((resolve) => {
        resolvePlan = resolve;
      }),
    );

    const wrapper = createWrapper();
    expect(wrapper.find('.el-skeleton').exists()).toBe(true);

    resolvePlan(BASE_PLAN);
    await flushPromises();
    expect(wrapper.find('.el-skeleton').exists()).toBe(false);
  });

  it('加载失败显示错误提示和重试按钮', async () => {
    mockedGetMyPlan.mockRejectedValueOnce(
      new ApiError({ code: 'LOAD_FAILED', message: '加载失败', status: 500 }),
    );

    const wrapper = createWrapper();
    await flushPromises();

    expect(wrapper.text()).toContain('加载失败');
    const retryButton = wrapper.find('.retry-button');
    expect(retryButton.exists()).toBe(true);

    mockedGetMyPlan.mockResolvedValueOnce(BASE_PLAN);
    await retryButton.trigger('click');
    await flushPromises();

    expect(mockedGetMyPlan).toHaveBeenCalledTimes(2);
    expect(wrapper.find('.el-skeleton').exists()).toBe(false);
  });

  it('无计划时显示空状态', async () => {
    mockedGetMyPlan.mockResolvedValueOnce(null as unknown as Plan);

    const wrapper = createWrapper();
    await flushPromises();

    expect(wrapper.find('.el-empty').exists()).toBe(true);
    expect(wrapper.text()).toContain('本月还没有计划，先新建一个任务吧');
  });

  it('draft 状态显示确认计划和提出异议按钮', async () => {
    const wrapper = createWrapper();
    await flushPromises();

    expect(wrapper.text()).toContain('确认计划');
    expect(wrapper.text()).toContain('提出异议');
    expect(wrapper.find('.confirm-plan-button').exists()).toBe(true);
    expect(wrapper.find('.objection-button').exists()).toBe(true);
  });

  it('confirmed 状态不显示确认计划按钮，显示变更记录', async () => {
    mockedGetMyPlan.mockResolvedValueOnce({
      ...BASE_PLAN,
      status: 'confirmed',
    });

    const wrapper = createWrapper();
    await flushPromises();

    expect(wrapper.text()).not.toContain('确认计划');
    expect(wrapper.text()).not.toContain('提出异议');
    expect(wrapper.text()).toContain('变更记录');
  });

  it('点击确认计划打开二次确认，确认后调用 confirmPlan', async () => {
    const wrapper = createWrapper();
    await flushPromises();

    await wrapper.find('.confirm-plan-button').trigger('click');
    await flushPromises();

    expect(mockedConfirmAction).toHaveBeenCalled();
    expect(mockedConfirmPlan).toHaveBeenCalledWith('2026-12');
    expect(mockedGetMyPlan).toHaveBeenCalledTimes(2);
    expect(wrapper.emitted('confirmed')).toBeTruthy();
  });

  it('点击确认计划后取消二次确认，不调用 confirmPlan', async () => {
    mockedConfirmAction.mockResolvedValueOnce(false);

    const wrapper = createWrapper();
    await flushPromises();

    await wrapper.find('.confirm-plan-button').trigger('click');
    await flushPromises();

    expect(mockedConfirmPlan).not.toHaveBeenCalled();
    expect(mockedGetMyPlan).toHaveBeenCalledTimes(1);
  });

  it('提出异议校验至少 10 字', async () => {
    const wrapper = createWrapper();
    await flushPromises();

    await wrapper.find('.objection-button').trigger('click');
    await flushPromises();

    const textarea = wrapper.find('textarea');
    await textarea.setValue('太短');
    await wrapper.find('.submit-objection-button').trigger('click');
    await flushPromises();

    expect(wrapper.text()).toContain('异议原因至少 10 个字');
    expect(mockedObjectPlan).not.toHaveBeenCalled();
  });

  it('提出异议提交成功调用 objectPlan 并 emit', async () => {
    const wrapper = createWrapper();
    await flushPromises();

    await wrapper.find('.objection-button').trigger('click');
    await flushPromises();

    const textarea = wrapper.find('textarea');
    await textarea.setValue('任务分配与目标不一致，需要重新评估');
    await wrapper.find('.submit-objection-button').trigger('click');
    await flushPromises();

    expect(mockedObjectPlan).toHaveBeenCalledWith(
      '2026-12',
      '任务分配与目标不一致，需要重新评估',
    );
    expect(wrapper.emitted('objected')).toBeTruthy();
  });

  it('分类筛选过滤任务表', async () => {
    mockedGetMyPlan.mockResolvedValueOnce({
      ...BASE_PLAN,
      tasks: [
        { id: 1, title: '支持任务', category: '支持', status: 'active', planDays: 1 },
        {
          id: 2,
          title: '研交任务',
          category: '研发交付',
          status: 'draft',
          planDays: 2,
        },
      ],
    });

    const wrapper = createWrapper();
    await flushPromises();

    expect(wrapper.text()).toContain('支持任务');
    expect(wrapper.text()).toContain('研交任务');

    const supportButton = wrapper
      .findAll('.el-radio-button')
      .find((item) => item.text().trim() === '支持');
    await supportButton?.trigger('click');
    await flushPromises();

    expect(wrapper.text()).toContain('支持任务');
    expect(wrapper.text()).not.toContain('研交任务');
  });

  it('负荷率着色：低于 80% 绿色，80-100% 琥珀，超过 100% 红色', async () => {
    const cases = [
      { rate: 50, flag: 'is-ok', text: '正常' },
      { rate: 90, flag: 'is-warn', text: '偏高' },
      { rate: 120, flag: 'is-over', text: '超载' },
    ] as const;

    for (const item of cases) {
      mockedGetMyPlan.mockResolvedValueOnce({
        ...BASE_PLAN,
        load: { ...BASE_PLAN.load, loadRate: item.rate },
      });

      const wrapper = createWrapper();
      await flushPromises();

      expect(wrapper.find(`.plan-load-flag.${item.flag}`).exists()).toBe(true);
      expect(wrapper.text()).toContain(item.text);

      wrapper.unmount();
    }
  });
});

<<<END>>>