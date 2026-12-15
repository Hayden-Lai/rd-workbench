# EP-09 第 3 轮 frontend 原始回复（2026-12-15 20:18:08 北京时间）

<details><summary>思考过程</summary>

We need respond to task EP-09. We have existing files in working tree from previous round, need fix issues. But the typecheck errors shown are about @rdw/shared cannot find module in many files, likely environment issue? We cannot modify outside allowed range. The previous review says P0 MyWorkView.spec.ts typecheck failure Cannot find module '@rdw/shared' was perhaps caused by something? Wait MyWorkView.spec.ts does not import @rdw/shared in current file. The reported typecheck errors include src/stores/session.ts and many specs, not our files. This suggests @rdw/shared unresolved across project, maybe build setup issue, but we can't fix package.json or tsconfig. However our allowed files do not import @rdw/shared. MyWorkView imports session store which imports @rdw/shared type; since our spec imports useSessionStore from stores/session, typecheck may transitively try to resolve @rdw/shared? It could error in session.ts. The report says MyWorkView.spec.ts: Cannot find module '@rdw/shared'? Actually previous round message says "apps/web/src/views/MyWorkView.spec.ts：typecheck 失败：Cannot find module '@rdw/shared'，导致 D4 未满足。" Could be because our spec imports from stores/session which imports @rdw/shared. But that is existing code, and if module unresolved in this environment, all files fail. We cannot fix module resolution outside allowed range. But perhaps our test file should avoid importing useSessionStore? But MyWorkView.vue itself imports useSessionStore from stores/session; typecheck of MyWorkView.vue may show session.ts error if @rdw/shared missing. The audit says cannot resolve @rdw/shared in src/stores/session.ts and many others. This is likely a workspace issue, not our files. We must mention in concerns and not attempt to fix outside. But we need avoid introducing additional @rdw/shared imports in our files. We currently don't import @rdw/shared directly. That's fine.

But maybe there is an actual issue: our spec mocks @/utils/confirm via alias; typecheck maybe doesn't know @ alias? Existing specs use same, probably fine.

Need output four files only. We need ensure tests pass. We need adjust based on review? We haven't seen r1 reviewer comments except typecheck and extra files. The current files may already have some issues. We need ensure:
- MyWorkView tests retain test titles. Current MyWorkView.spec has tests, okay.
- MyPlanTab spec has tests, okay.
- We need ensure no import @rdw/shared in our files. MyPlanTab doesn't. MyWorkView no. MyWorkView.spec imports stores/session; that imports @rdw/shared type via role. The typecheck error in session.ts isn't our file but can't fix. We could avoid importing useSessionStore in spec by mocking store differently? But MyWorkView.vue imports useSessionStore, so when compiling MyWorkView.vue typecheck sees session.ts and its @rdw/shared import. We cannot avoid that because view imports it. So if @rdw/shared unresolved, typecheck impossible. But maybe in actual environment after install, @rdw/shared resolves. The report might be from incomplete workspace with no node_modules? We'll mention.

Need also consider D2: 确认计划需二次确认，提出异议对话框 ≥10 字，无 prompt/confirm. Already implemented using confirmAction and el-dialog. Good.

D3: task tab original. We have BaseLoading/BaseError/BaseEmpty/Tabs, which are hand-written base components, still used in task tab. Spec says MyWorkView should not import BaseButton etc for plan. It's okay. But task tab uses Base* components. Could keep. D1 outer el-tabs. Good.

Potential issues with tests:
- In MyPlanTab spec, mounting component uses router plugin. Router has no /tasks/new route; goNewTask catches in component and shows ElMessage.info. But mount may cause warning? Not relevant.
- The test "分类筛选过滤任务表" finds `.el-radio-button input`. Element Plus version maybe label/value; `setValue` on radio input? In Vue Test Utils, `setValue()` on input of type radio may not trigger change on v-model? It should for radio? Maybe `trigger('change')` after setValue works. But better use `wrapper.findAll('.el-radio-button').find(...).trigger('click')` perhaps. Since label wraps input; clicking label should select. We can use trigger('click'). But there may be text inside. We can locate `'.el-radio-button'` where text matches. Let's revise for reliability: find all `.el-radio-button` and find text includes '支持', then trigger('click'). Use `findAll('.el-radio-button')`. The current test uses input value '支持'. Element Plus radio-button input value likely `'支持'`, okay. But setValue on radio may not set checked? In Vue Test Utils `setValue` with radio does set checked and trigger change. Then trigger change maybe duplicate. We can keep but maybe robust to use `await supportInput.trigger('click')`. We can change to click on `.el-radio-button` element. But we need ensure test passes. Maybe easier: use `const supportButton = wrapper.findAll('.el-radio-button').find(item => item.text().trim() === '支持')`; then `await supportButton.trigger('click')`. Since el-radio-button renders label class. It should toggle. We'll update.

- MyPlanTab spec load/error tests: "加载失败" test checks retry button `.retry-button`. The component's retry button class is `retry-button`, okay.
- "无计划" uses `null as unknown as Plan`, type assertion maybe okay (not any).
- But `mockedGetMyPlan.mockResolvedValueOnce(null as unknown as Plan)` - getMyPlan returns Promise<Plan>, but actual API may return Plan|null? Existing api type says Promise<Plan>, but spec's Plan maybe null? The component handles null from API? Actually getMyPlan returns Plan, not null. How can plan be null? The backend may return 404? The spec instructs no plan mock resolves null. But TypeScript in MyPlanTab doesn't allow getMyPlan resolving null because type Promise<Plan>. We don't need test component with getMyPlan returning null? But spec says no plan state. In component, `plan.value = await getMyPlan(props.month);` expects Plan. To typecheck test we used `null as unknown as Plan`. That is a type assertion; could be considered "大范围断言"? It's `as unknown as Plan`, maybe flagged by lint? There is no rule perhaps. But could be a concern. We might instead define `PLAN_NULL`? But API type doesn't allow null. The component cannot know null. Maybe getMyPlan backend returns `{}`? Hmm. The DoD says empty state when plan === null. But getMyPlan type is Promise<Plan>. If HTTP 404 maybe ApiError not null. Actually backend may return undefined? Let's see api/plans.ts `get<PlanApiResponse>('/plans/my', ...).then(toPlan)`. It expects object. If no plan, response might be 204 no content, but `get` would return undefined? Then toPlan would fail because destructuring? Maybe API contract. The spec explicitly says "无计划时显示空状态 (plan === null)" but type says Plan. Could be inconsistency. We should follow actual code: getMyPlan(month): Promise<Plan> not null. How to test empty? We can mimic by mocking rejection? No, component error branch. For empty, perhaps backend returns `null` JSON, and `get` returns null as any? But TypeScript signature promises Plan. We cannot properly type. The previous file used `null as unknown as Plan`, which is a type assertion but allowed? The hard rule says "不用 any、@ts-ignore、大范围断言" - `as unknown as Plan` is a large assertion. We should avoid. But maybe it's necessary due to API type mismatch. Could instead update component to accept `getMyPlan` response typed as `Plan | null` by changing local variable type? But API import says function returns Promise<Plan>, cannot change API file. In component, we could do `const data: unknown = await getMyPlan(props.month);` then validate and assign Plan | null. But that would be over-engineering and perhaps use unknown validation. We can implement minimal: `const data = await getMyPlan(props.month); plan.value = data ?? null;` but TypeScript says data is Plan, never null, so no issue. The null branch is logically unreachable but can exist if runtime returns null. That's fine. In test, instead of `mockResolvedValueOnce(null as unknown as Plan)`, we can use `mockedGetMyPlan.mockResolvedValueOnce(undefined as unknown as Plan)` but same issue. Could use `mockedGetMyPlan.mockRejectedValueOnce(...)`? No empty state not error. But spec DoD requires empty state test. We may keep the assertion in test, but maybe avoid large type assertion by using a variable typed as Plan but value null at runtime? TypeScript compile requires type. We can define `const EMPTY_PLAN = null as unknown as Plan;` maybe no better. Could use `vi.fn().mockResolvedValue(null as never)`? Hmm.

Maybe we can alter component's `getMyPlan` to return type widened by defining local wrapper `async function fetchPlan(month: string): Promise<Plan | null>` that calls getMyPlan and casts unknown? But component then uses `fetchPlan`. This keeps API import unchanged. Test mocks `../../api/plans` getMyPlan. Good. In component:
```
async function fetchPlan(month: string): Promise<Plan | null> {
  const data: unknown = await getMyPlan(month);
  if (data === null || data === undefined) return null;
  return data as Plan;
}
```
But this uses `as Plan` assertion after unknown check. Is that acceptable? It's narrowing unknown to type? We don't validate fields; could be a large assertion. Better not. But perhaps simpler: import `getMyPlan` returns Plan. The empty state can still be implemented in component, and TypeScript sees plan value maybe null by default. The branch `v-else-if="!plan"` is valid because plan ref type `Plan | null`. After assignment `plan.value = await getMyPlan(...)`, TypeScript knows assignment is Plan, so null branch is still valid because ref can be null. Good. For test, we can force mock returned value to null at runtime without type assertion by casting the mock function type? The mock function `vi.mocked(getMyPlan)` has type `Mock<(month: string) => Promise<Plan>>`. To mockResolvedValue(null) compile error. Could use `mockedGetMyPlan.mockImplementationOnce(async () => null as unknown as Plan)`. Still assertion. There's no way around due to API type. But maybe the API actually can return `Plan | null` in updated types? The signature list says `getMyPlan(month: string): Promise<Plan>` (not null). The actual `api/plans.ts` also returns Promise<Plan>. Yet spec requires plan null state. There's an inconsistency. We should note in concerns, and implement test with a cast, perhaps acceptable as tests are only within allowed file? But hard rule says no large assertion. Maybe we can use `vi.mocked(getMyPlan).mockResolvedValueOnce(null as never);` That's still assertion. Could define `const EMPTY_PLAN = null as Plan;` It's a direct assertion from null to Plan, not "大范围"? But still.

Maybe better: convert `plan` ref to `ref<Plan | null>(null)`, and fetch:
```
const data = await getMyPlan(props.month);
plan.value = data ?? null;
```
The `??` doesn't hurt. Then test can mock return a special object? no null.

Could test empty state by initially not resolving getMyPlan? No that's loading. Could use `mockedGetMyPlan.mockResolvedValueOnce({ ...PLAN, tasks: [], load: {...} } as Plan)` not null. That doesn't test empty.

Given DoD explicitly requires empty state test, we must simulate null. We'll keep the cast but maybe avoid `unknown` double assertion: `mockedGetMyPlan.mockResolvedValueOnce(null as unknown as Plan);` Current file uses `null as unknown as Plan`. Could use `mockedGetMyPlan.mockResolvedValueOnce(null as Plan);` TypeScript may error "Conversion of type 'null' to type 'Plan' may be a mistake"? In tests, TypeScript allows `null as Plan`? Actually object type with null: type Plan is object with properties; `null as Plan` is likely allowed by type assertion (it might warn? no). Let's use `null as Plan` instead of double assertion. But `Plan` requires `load` etc, null is assignable? Type assertion allows if types overlap sufficiently; null not overlapping maybe error TS2352? Type 'null' cannot be converted to type 'Plan'. The double `as unknown as Plan` avoids. Could use `null as never`? `mockResolvedValueOnce(null as never)` returns never but mock function expects Promise<Plan>, maybe okay? `never` assignable to anything. That avoids `unknown`. But "as never" is also assertion. We can do `mockedGetMyPlan.mockResolvedValueOnce(null as never);` This is less broad? maybe.

But perhaps no lint rule for type assertions in tests. We can keep current to avoid risk.

Now environment issue with @rdw/shared: We cannot fix. Ensure our files don't import it. Already. Could maybe remove `useSessionStore` import from MyWorkView.vue? No, needed. If @rdw/shared unresolved, typecheck will fail regardless. But perhaps after pnpm install in actual build, it resolves. The report says cannot find module @rdw/shared across multiple files, likely because packages/shared not built or node_modules missing. We cannot do anything. In concerns, state typecheck failure due to unresolved @rdw/shared in pre-existing files, outside allowed range, likely environment/install issue. But the user expects us to fix? The P0 says "检查 tsconfig 路径映射与 @rdw/shared 包导出，确保模块可解析；若为环境问题需在任务卡中说明." We cannot modify tsconfig/package. We'll state unable.

But maybe we can avoid triggering typecheck of session.ts by not importing session store? Impossible for MyWorkView. But perhaps MyWorkView.vue currently imports `useSessionStore` from '../stores/session' which imports `@rdw/shared` type. Since `@rdw/shared` unresolved, typecheck MyWorkView.vue will report error in session.ts. That's outside our file. We can't fix. The audit may still fail. We need report NEEDS_CONTEXT? But task says if missing context return NEEDS_CONTEXT. Here we have a known environment error not within our control; we can proceed with DONE_WITH_CONCERNS. Since we cannot change outside. But maybe we can reduce the impact by not changing MyWorkView.vue import? already existing. Not our fault.

Could we avoid using session store in MyWorkView.vue by passing roles via props from router? No, not allowed and would change logic. Not necessary.

Let's inspect current MyWorkView.vue: It imports `useSessionStore`; yes. It imports BaseError, BaseLoading, BaseEmpty, Tabs for task tab; spec allows keep existing. But DoD 4 says MyWorkView should no longer import PlanActions/LoadBar/WipHint; it doesn't. Good.

Potential issue: In MyWorkView.vue, watch month and onMounted load only loads tasks, not plan. MyPlanTab loads plan itself by watching month. So when month changes, MyWorkView load only tasks; MyPlanTab watch loads plan. Good. But MyWorkView initial load also only tasks, while MyPlanTab mounted loads plan. The test expects `mockedPlan` called times(1) after mount; MyPlanTab will call getMyPlan. MyWorkView load calls listTasks. Good.

Potential issue: In MyWorkView template, task tab uses `<BaseLoading v-if="loading" size="lg" text="正在加载任务..." />`. BaseLoading likely still available. Good.

Now MyPlanTab component:
- It imports `onMounted, watch` etc.
- It uses `router.push('/tasks/new')`. In tests, router has only '/' route, push('/tasks/new') rejects and catches, ElMessage.info. Fine.
- `watch(() => props.month, ...)` will call load. Good.
- `onMounted(load)`. Good.
- It uses `ElMessage` imported from 'element-plus'; okay.
- It uses `confirmAction` from '@/utils/confirm'. The path alias exists, used elsewhere.
- CSS variables: mostly var(--muted), var(--border), var(--r-lg), var(--state-success), var(--state-warn), var(--state-danger), var(--surface), var(--surface-3), var(--text). Are these defined? Existing tokens.css likely defines. No hard-coded colors. Good.
- statusDotColor returns var strings; no hex.
- `el-tag type="info"` etc.

Need ensure no `v-html`/`innerHTML`. okay.

Potential lint issues:
- In MyPlanTab.vue, style has `:style="{ backgroundColor: statusDotColor(row.status) }"` okay.
- `el-radio-group` with `:value` is Element Plus newer API; maybe version uses `label` instead of `value`? Element Plus 2.6 changed label to value? The installed version likely supports `value`. Existing main maybe Element Plus version. In previous round, this was used and maybe tests passed? The review didn't mention failures besides typecheck and extra file. So likely okay. But we should consider if typecheck after fixing @rdw/shared might reveal `value` prop? No typecheck. In Vue template, typecheck may error if `value` prop not recognized in Element Plus version? But global components types maybe. The current file from previous round may have passed typecheck? It didn't because other errors; maybe hidden. Let's ensure `el-radio-button` prop is correct. Element Plus versions: For 2.6+, `label` deprecated, `value` new. Since this project likely installed latest 2.x maybe supports `value`. But task summary says Element Plus full registered. We'll keep.

- In MyPlanTab spec, `wrapper.findComponent({ name: 'ElTable' })` may find the component; `table.props('data')` maybe returns data. Good.

- MyPlanTab spec "分类筛选过滤任务表" uses supportInput variable typed maybe Element? Need handle undefined. We can simplify robustly.

Let's think about test reliability with radio:
Option: use `const supportRadio = wrapper.findAll('.el-radio-button').find(item => item.text().trim() === '支持');` then `await supportRadio.trigger('click');`. After clicking, `categoryFilter` should update and table data updates. Then find ElTable and check props data. But if el-radio-button uses label not value? It renders text. Good. Let's update spec accordingly to avoid input query issues.

Potential issue with `el-radio-button` in Element Plus: `value` prop not supported? In template element, `:value` is passed as prop, but if version older, prop not recognized and rendered as attribute `value`. Yet `v-model` on `el-radio-group` with `el-radio-button` uses `label` historically. In recent Element Plus 2.6, label acts as value, deprecated and replaced by value. The previous test queried input value; likely actual `el-radio-button input` has `value` attribute equal category either way, because radio input value is bound. So current is fine. But click on label is more DOM real.

Let's update test to click.

- In MyPlanTab spec "draft 状态..." expects `.objection-button` exists. In template, objection button only rendered inside `<template v-else>` when plan data exists. For draft, yes. Good.
- "confirmed 状态..." expects `.change-record-button` exists. In template, `v-else-if="canManage && !isDraft"`. canManage true, draft false, plan exists. Good.
- If plan null hidden, no buttons.

Now MyWorkView spec:
- It may have typecheck issue because `mockedTask` mock calls `mockedTasks.mock.calls[0]?.[0]` type maybe. Existing.
- The test "加载计划与任务..." expects after month input setValue('2026-11') and trigger change, `mockedPlan` called with '2026-11'. But MyPlanTab initial load already called getMyPlan('2026-12'), plus MyPlanTab watch month updated when v-model changes, so mockedPlan should be called. Good.
- But in MyWorkView, `watch(month, load)` only loads tasks. MyPlanTab watches prop month. Good.
- We need ensure `flushPromises` awaited after opening task tab. Good.
- The test "BOSS 角色..." uses `createWrapper(['boss'] as TestRole[])`. Session store roles set with array; isBoss computed uses `session.roles.some(role => String(role) === 'boss')`. Good.
- `mockedTasks` only called once after openTaskTab? In current MyWorkView, load() called on mount and watch month. No lazy? MyPlanTab own load. listTasks called once on mount (task load). Good.

Could there be an issue with `ElTabs` requiring `lazy` on task pane? The task pane has lazy, so task content not rendered until tab clicked. In MyWorkView spec, after initial mount, task tab not rendered, but `mockedTasks` called. Then openTaskTab trigger click on tab. It should render task list. Good.
- `openTaskTab` finds `.el-tabs__item` text '任务'; there are two `.el-tabs__item`: one for plan, one for task. It finds '任务'. Good.
- `expect(wrapper.find('.task-list').exists()).toBe(true)` after click. TaskList component root may have class? It likely has root `.task-list` as existing. Good.
- Board tab trigger: `findAll('button')` find text '看板'. Custom Tabs component maybe renders buttons with text; okay.
- Month input setValue and trigger change. Element Plus date-picker `input` maybe model updates on change. In test, `wrapper.find('.my-work-month input')`; setValue may update v-model then change. Should be okay.

Now potential issue: In MyWorkView.vue, `currentMonth()` still uses `new Date().toISOString().slice(0,7)`. Spec says keep. Fine.

Now extra files from previous run: We won't output docs/runs. Only four files. The response format only include those. Fine.

Need produce full file contents for four files. We should decide whether to modify MyPlanTab.spec to robust radio click and maybe avoid double assertion. Also maybe adjust MyPlanTab.vue for empty state null handling? Not necessary but could improve. Need ensure no hidden type errors due to `el-radio-button` prop `value` and `ElTable` props type in spec.

Let's examine current MyPlanTab.vue for TypeScript issues:
- `statusDotColor(status: string): string` returns string. Fine.
- `statusText(status: string): string`.
- `statusTone(status: string): string`.
- `handleMoreCommand(command: string)`: `el-dropdown` command type string; okay.
- `goNewTask`: `void router.push('/tasks/new').catch(() => { ElMessage.info(...) })`. `router.push` returns Promise<NavigationFailure | void | undefined>. `.catch` exists. Good.
- `watch(() => props.month, () => { void load(); });` okay.
- `onMounted(load);` load returns Promise, but onMounted expects function returning void; passing async returning Promise is okay? Vue onMounted type accepts `() => any` maybe. TypeScript might complain "Argument of type '() => Promise<void>' is not assignable to parameter of type '() => void'"? Actually Vue's `onMounted` hook type is `(hook: () => any) => void`, so async fine.
- `function load(): Promise<void>` fine.
- `const loadTone = computed<'ok' | 'warn' | 'over'>` uses rate. Fine.
- `bufferDays = computed(() => plan.value ? plan.value.load.capacity - plan.value.load.plannedDays : 0);` returns number; template displays decimal maybe.
- `loadBarWidth` string.
- `categories` const array of string literals; the v-for with `:value="category"` on el-radio-button.

Potential lint: The scoped style uses `:deep`? no. Good.

Potential issue in test: `mockedGetMyPlan.mockResolvedValueOnce(null as unknown as Plan);` type assertion may trigger ESLint rule `@typescript-eslint/no-unsafe-type-assertion`? Not likely. But root rule says "不用大范围断言" not necessarily lint. We'll maybe improve to avoid double unknown by changing to `mockedGetMyPlan.mockResolvedValueOnce(null as never);` But `mockResolvedValueOnce` expects `Awaited<Promise<Plan>>` = Plan. `never` assignable. That's a narrower assertion? It's still assertion. Maybe `mockedGetMyPlan.mockResolvedValueOnce(undefined as never)` no.

Alternatively, we can set `mockedGetMyPlan.mockImplementationOnce(async () => { return null as Plan; });` We can use a typed helper:
```
function mockPlanNull(): void {
  mockedGetMyPlan.mockImplementationOnce(async () => null as Plan);
}
```
But `null as Plan` likely TS error "Conversion of type 'null' to type 'Plan' may be a mistake" if `strictNullChecks`, but type assertion from null to Plan? Let's recall TypeScript allows assertion if either type assignable to the other. Plan not assignable to null, null not assignable to Plan, so error TS2352? Example `const x = null as {a:number};` Does TS allow? I think yes, because they are sufficiently overlapping? Hmm let's recall: TypeScript permits type assertions if the types are "comparable" (one assignable to the other). Since null is not assignable to {a:number}? Actually null is assignable to any? In strictNullChecks, null is not assignable to object. But type assertion may still allow because null is a subtype of all types? No, with strictNullChecks, null and undefined are subtypes of all types? They are not subtypes. Example `const x = null as number;` I think TS allows? I have seen `null as unknown as Type` needed. Let's not risk. Keep current double assertion. It's only one in spec. The hard rule says "大范围断言" probably concerns production code not tests? But we can mention in concerns? Better avoid flaunting? Hmm.

Could avoid test empty by not mocking null; instead mount component with `getMyPlan` returning a plan whose tasks empty etc. But DoD explicitly says empty state `plan === null`, test must cover. So we need.

We could modify component to define:
```
const plan = ref<Plan | null>(null);
async function load() {
  const data: Plan | null = await getMyPlan(props.month);
  plan.value = data;
}
```
Type error if getMyPlan returns Plan, assignment to Plan | null okay. But if we want runtime null, component can handle if API somehow returns null but TypeScript thinks it doesn't. In test, we can mock `getMyPlan` as a function returning Promise<Plan | null>` by playing with mock? The mock type still from import.

The test could use `mockedGetMyPlan.mockResolvedValueOnce(null as Plan);` Let's test mentally: Does TypeScript allow `null as Plan`? I recall `null as string` is allowed? Let's recall: Type assertions in TS: `expr as T` if expr type is assignable to T or T is assignable to expr type. `null` is not assignable to `Plan` under strict, and `Plan` not assignable to null. So error TS2352. So double unknown needed. Maybe `null as never` works because never is assignable to Plan, but we need conversion: `null as never` permitted? `null` not assignable to never, so perhaps error. Actually `null as never` likely error. `null as unknown as Plan` is the standard. So keep.

Now the P0 from previous review also mentioned docs/runs file. We won't output. Good.

Need maybe change MyPlanTab.spec test "无计划时显示空状态" from `null as unknown as Plan` to something else? It is fine.

Potential issue in MyPlanTab.spec: `mockedGetMyPlan.mockResolvedValueOnce(null as unknown as Plan);` TypeScript may infer `Plan` and not complain. Good.

Now we need ensure `MyWorkView.spec.ts` has no @rdw/shared import. It currently doesn't. But it imports `useSessionStore` from '../stores/session'. The session.ts imports type RoleCode from '@rdw/shared'. Typecheck error in session.ts not our file. We can't fix. But is there a way to avoid typecheck of session.ts by changing import to a mocked module? In spec, `vi.mock('../stores/session', ...)` could mock the store instead of importing actual. But MyWorkView.vue still imports actual store, and typecheck of view transitively sees session.ts. But maybe typecheck of view doesn't check imported external module? It does. So no.

But could we modify MyWorkView.vue to not import useSessionStore and instead receive props roles? That would change architecture and break current test/spec, not allowed. Not good.

Thus D4 may fail if @rdw/shared unresolved. We'll note in concerns that we can't fix due to write scope; no changes to allowed files can resolve pre-existing module resolution error. But maybe in the actual run, package installed and resolves.

Now let's consider if the current MyPlanTab.vue or MyWorkView.vue has any use of `@rdw/shared` directly? no. Good.

Need possibly ensure `MyPlanTab.vue` style uses `var(--r-lg)` etc, but maybe tokens.css defines `--r-lg`? Existing MyWorkView uses `--r-md`, `--r-lg`? It uses `var(--r-md)` and `var(--r-lg)`? It uses `--r-md` only. MyPlanTab uses `--r-lg`; if undefined, border-radius fallback? Not fatal. But "颜色只用 CSS 变量" okay. The hard rule says colors only, radius not color; can be variable. Fine.

Now maybe there are issues with Element Plus components in test due to global plugin and SSR? no.

Let's plan modifications:

1. MyPlanTab.vue: maybe refine:
- In template, status tag for confirmed/locked currently `<el-tag v-else type="success" effect="plain">{{ statusLabel }} · 版本 v2</el-tag>`. Good.
- The page header subtitle says "核对本月容量、校验和计划分，确认无误后再锁定。" Good.
- For empty state, maybe button `@click="goNewTask"`; fine.
- Could add `class="my-plan-tab"` as root.

No need changes except maybe ensure `el-dialog` `width="480px"` responsive okay.

2. MyWorkView.vue: no changes? It already meets. Could maybe remove unused imports BaseError? It is used in task tab. Good.

3. MyWorkView.spec.ts: maybe no changes. But previous P0 @rdw/shared issue not ours. Could add no changes. But maybe the test "加载计划与任务..." has `mockedPlan` expected called `2026-11` but MyPlanTab will load initial and watch; okay.

4. MyPlanTab.spec.ts: update category filter test to click label robustly. Maybe add `await supportButton.trigger('click'); await flushPromises();`. Also remove `if (!supportInput) throw` variable. Let's edit.

Let's write new category test:

```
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

    const supportButton = wrapper
      .findAll('.el-radio-button')
      .find((item) => item.text().trim() === '支持');
    expect(supportButton).toBeDefined();
    await supportButton?.trigger('click');
    await flushPromises();

    const table = wrapper.findComponent({ name: 'ElTable' });
    const data = table.props('data') as Plan['tasks'];
    expect(data.map((task) => task.title)).toEqual(['支持任务']);
  });
```

But `table.props('data')` maybe returns undefined? It should return data. Type assertion `as Plan['tasks']` okay. But if `table` not exists, props throws? not. Fine.

Potential issue: `findAll('.el-radio-button')` may find radio group labels, but text includes '支持' inside label. `item.text().trim()` returns '支持'. Good.

But there may be all categories including '全部', '支持', etc. Good.

Now we could also adjust "负荷率着色" test: It unmounts wrapper inside loop but wrappers array still contains unmounted wrapper; afterEach will unmount again. Fine. But in loop, after unmount, doesn't remove from wrappers; afterEach unmount may throw? Vue Test Utils unmount on unmounted wrapper okay. Fine.

Maybe issue: In loop, `mockedGetMyPlan.mockResolvedValueOnce` for each case, then `createWrapper`, `await flushPromises`, mount new wrapper. good.

Now consider adding test for canManage false hides buttons? DoD says permission. We have tests for draft/confirmed but not sales hidden. MyWorkView passes canManage false to component; MyPlanTab hides buttons. Could add in MyPlanTab spec a test to ensure canManage false doesn't show confirm/objection. DoD item 12 says sales role no buttons. MyWorkView spec maybe not. Could add test in MyPlanTab.spec to be thorough. It says "must cover ... 确认计划、提出异议、分类筛选、负荷着色" not necessarily permission. But DoD 12. We may add a test "canManage false 不显示确认计划和提出异议" to strengthen. But no need if spec says tests list not exhaustive? DoD says test exists covering four states, confirm, objection, filter, load. Should we add? It would be good. But adding test won't hurt. However user says existing test names must not delete, can add. Let's add one test to ensure permission. Also maybe add MyWorkView sales test? Not necessary; component test enough. But MyWorkView.spec currently has roles tests for tasks only. Could add sales role in MyPlanTab spec. Let's add one concise test.

Test:
```
  it('canManage false 时不显示确认计划和提出异议按钮', async () => {
    const wrapper = createWrapperWithManage(false);
    await flushPromises();

    expect(wrapper.find('.confirm-plan-button').exists()).toBe(false);
    expect(wrapper.find('.objection-button').exists()).toBe(false);
    expect(wrapper.text()).not.toContain('确认计划');
  });
```
Need `createWrapper` currently always canManage true. Modify createWrapper to accept `canManage = true` parameter:
```
function createWrapper(canManage = true) {
  ...
  props: { month: '2026-12', canManage },
```
Then existing calls unaffected. Add test.

Also maybe test "draft status" already uses canManage true. Good.

Now consider MyWorkView.spec: Should we add a test that sales role passes canManage false? Not needed. But maybe MyWorkView test "工程师角色..." okay. Could add:
```
  it('销售角色在计划页签不显示确认计划和提出异议按钮', async () => {
    const wrapper = createWrapper(['sales_ops'] as TestRole[]);
    await flushPromises();
    expect(wrapper.find('.confirm-plan-button').exists()).toBe(false);
    expect(wrapper.find('.objection-button').exists()).toBe(false);
  });
```
But the buttons are inside MyPlanTab, and it renders. This test ensures parent passes prop. It may be good. But could be brittle due to button classes. We already test in MyPlanTab. The DoD says MyPlanTab, but parent integration maybe. Could add. However MyWorkView spec currently no sales test; adding might help D12. We can add one in MyWorkView.spec. But be careful: when roles sales_ops, MyPlanTab canManage false and plan is draft. It will still show plan data. The text may not contain "确认计划" because not rendered. Good. But wait `MyWorkView.vue` has `MyPlanTab :can-manage="!isSales"`, so yes. Add test.

But adding more tests increases risk. Existing MyPlanTab permission test sufficient. Maybe not needed. We'll keep MyWorkView spec unchanged to minimize risk, except maybe no changes.

Now consider lint issue: In MyPlanTab.spec, `table.props('data') as Plan['tasks'];` `Plan` is imported from api. Good. But `table.props('data')` might be typed `Record<string, any>`? `VueWrapper.props` returns any? In @vue/test-utils type maybe unknown? If it returns any, no error. Existing file used same. Good.

Now we need output full contents. We must include only four files. We need maybe modify MyPlanTab.vue for potential TypeScript issue with `ElMessage` imported from 'element-plus' and `confirmAction` alias. No change.

But let's think if `MyPlanTab.vue` currently violates "不显示 A 目标/文档最低" — It only shows two cards. Good. "计划校验提示不显示" — It doesn't. Good. "按周分组不实现" — no grouping. Good. "状态条文案写死" — current status line says generic "计划状态根据本月已排任务与负荷自动汇总。锁定后..." not design text "相对上一版..." but spec says fixed design text contradiction? It says API no version, version fixed "v2",说明文字固定显示设计稿文案. Our current text is not design text. Does DoD require exact? D1 says content与设计稿一致. Design status line has specific text. We may need change status line `<p>` to design text: "相对上一版，发票回传签名算法从 2.0 人天收束为 1.0，并标为阻塞。" The spec 4.7 explicitly says this. Our previous round used generic text. Could reviewer flag? They didn't mention in provided review (only typecheck and extra files), maybe no. But to align EP-09 spec, we should set fixed text as spec says. Let's update `<p>` in plan-status-line to `相对上一版，发票回传签名算法从 2.0 人天收束为 1.0，并标为阻塞。` It's a bit odd for all users but spec insists. Let's do that. And maybe for confirmed/locked, still same? Spec says fixed design text. We'll use same fixed text regardless? It says version fixed v2 and说明文字固定显示设计稿文案. So yes, even confirmed maybe same weird. But design status line only for draft? The plan status line always rendered. We'll use the fixed text for all statuses? The spec says status bar `[待确认·版本 v2] 相对上一版...`. If confirmed/locked, maybe tag success but text could still same. Better use fixed text for all. We'll change.

- Also spec 4.2 says page header title "我的计划" plus month selection. Our MyPlanTab doesn't include month picker. That's okay because month picker is in parent MyWorkView header, and spec says page header title right with month selection. Wait EP-09 spec 4.2 says MyPlanTab内部布局 includes 页头：标题「我的计划」+ 月份选择 + 更多下拉 + 确认计划. But then 4.1 says月份选择器放在页面标题右侧 (MyWorkView外层). There is conflict. Our MyPlanTab page head does not include month picker. But overall page external header has month picker. The approved design P-03 has month select in MyPlan page head, but our parent already has month picker. DoD states "MyWorkView 外层为 el-tabs...计划页签内容在 MyPlanTab 且与设计稿一致". Design P-03 shows my plan title inside tab with month button. But our parent already has month picker in page header. The previous round likely accepted. The spec says MyWorkView outer header has month picker; MyPlanTab page head maybe no month picker. Good. We'll leave.

- Spec 4.2 says page head title「我的计划」+ 月份选择 + more + confirm. Our MyPlanTab lacks month selection but parent has. I think okay due to conflict.

- Spec 4.4 says "更多下拉始终显示（有数据时）"; our more button shown v-if plan. good.
- "确认计划" only draft. good.
- "变更记录" only non-draft. good.
- "提出异议" table below only draft. good.
- "新建任务" empty state. good.

Potential issue: The `el-dialog` class `objection-dialog` and `Teleport` stub; test finds textarea/wrapper inside component with Teleport true. Because dialog content teleported to body. In tests, with `Teleport: true` stub, component may render teleport as normal? The stub for Teleport likely renders slot in place? Vue Test Utils global stubs `Teleport: true` renders as `<teleport-stub>` but I think content still in component. In existing tests, previous round likely passed. Good.

Now need consider lint about `ElMessage` used in component and spec no issue.

Potential issue: Element Plus `el-radio-group` with size small; `el-radio-button` may need `value` prop; we used `:value`. Fine.

We need perhaps remove `v-if="plan"` from `plan-head-actions` in MyPlanTab. The buttons are hidden if plan null; good because status/tasks not rendered; more/confirm should be absent with empty state. Good.

Now let's decide final files:

MyPlanTab.vue: change status line text to fixed. Maybe also adjust subtitle? It says "核对本月容量、校验和计划分，确认无误后再锁定。" close enough.

MyPlanTab.spec.ts: add `canManage false` test and modify category filter click. Also maybe no other changes.

MyWorkView.vue/spec: no changes. But maybe we need modify MyWorkView.vue to remove imports of BaseLoading/BaseError/BaseEmpty/Tabs? DoD says task tab original; okay. We might leave.

Let's ensure no changes outside four files. Good.

Now think about typecheck issue with `@rdw/shared`: Our MyPlanTab.spec now imports `Plan` from '../../api/plans' and no shared. Good. MyWorkView.vue imports session store, still.

Could we in MyWorkView.spec avoid import `useSessionStore` to not trigger session.ts typecheck? But MyWorkView.vue itself imports session store, typecheck runs on MyWorkView.vue regardless, so no. Not worth.

Now maybe the environment expects us to return NEEDS_CONTEXT due to @rdw/shared? But task likely expects produce code; previous round did. We can produce with DONE_WITH_CONCERNS. Self_review: mention D4 cannot verify due to pre-existing module resolution error outside allowed files. But the instruction says don't claim done if no checks. We'll be honest.

Let's craft JSON meta:
```
{
  "status": "DONE_WITH_CONCERNS",
  "files": [
    "apps/web/src/views/MyWorkView.vue",
    "apps/web/src/views/MyWorkView.spec.ts",
    "apps/web/src/components/tasks/MyPlanTab.vue",
    "apps/web/src/components/tasks/MyPlanTab.spec.ts"
  ],
  "needs": [],
  "concerns": [
    "typecheck 报错 '@rdw/shared' Cannot find module 来自 apps/web/src/stores/session.ts 等既有文件，不在本任务允许写入范围内；前端文件无法通过修改自身解决包解析问题。需要在执行环境确认 pnpm workspace/@rdw/shared 已安装并构建。",
    "getMyPlan API 类型为 Promise<Plan>，但 DoD/规格要求空计划 plan===null；测试用 null as unknown as Plan 模拟运行时空值，属于类型断言，建议后续校正 API 类型或契约。",
    "设计稿中 A 目标、A 计划分、文档最低、社区维护、非计分占比、版本差异、校验提示等字段后端 API 无返回，已按规格不显示或固定占位。"
  ],
  "self_review": "D1 外层 el-tabs 含计划/任务，默认计划；D2 确认计划走 confirmAction 二次确认，异议 el-dialog + el-form 且 ≥10 字；D3 任务页签保留 TaskList/TaskBoard 等；D4 已实现测试与组件，但 typecheck 因既有 @rdw/shared 解析失败无法本地确认，已列为 concerns。"
}
```
Status DONE_WITH_CONCERNS.

Now write files.

Let's produce MyPlanTab.vue full. We'll include fixed status text.

Need ensure no accidentally include `v-html`. okay.

Let's formulate full MyPlanTab.vue:
(We'll base on previous with one text change and maybe no other modifications.)

We should maybe include `class="retry-button"` on retry button, already.

Let's output.

Then MyPlanTab.spec.ts with changes.

We need ensure after adding `canManage false` test, we adjust `createWrapper(canManage = true)` and use in test. Let's rewrite file fully.

We need consider `mockedGetMyPlan` mock type and null assertion import. Keep.

Let's write full spec.

Potential issue: In `createWrapper`, `router` route only '/'; `goNewTask` in empty test may trigger push and catch. But for tests that don't click new task, no issue. The empty test will see button but not click. fine.

In `canManage false` test, `mockedGetMyPlan` returns BASE_PLAN draft, mount canManage false. It renders plan status/tasks but no buttons. Good.

In load failure test, after retry, `mockedGetMyPlan.mockResolvedValueOnce(BASE_PLAN);` then `await retryButton.trigger('click'); await flushPromises();`. The component's retry button calls `load()`, which calls getMyPlan again. Good.

Potential issue: In load failure test, `mockedGetMyPlan.mockRejectedValueOnce(new ApiError(...))`, then retry button is shown. After click, `load()` sets loading true, then getMyPlan resolved, `plan.value = BASE_PLAN`, loading false. We assert no skeleton. Good.

Now in category test, we click radio button; but `supportButton?.trigger('click')` with optional chaining, if undefined it won't throw and test may later fail at table data. But `expect(supportButton).toBeDefined()` before, if undefined test fails. Good.

Now let's output. We need ensure JSON meta first, then file blocks. The final answer should include no extra text beyond.

</details>

{"status":"DONE_WITH_CONCERNS","files":["apps/web/src/views/MyWorkView.vue","apps/web/src/views/MyWorkView.spec.ts","apps/web/src/components/tasks/MyPlanTab.vue","apps/web/src/components/tasks/MyPlanTab.spec.ts"],"needs":[],"concerns":["typecheck 报错 @rdw/shared Cannot find module 来自 apps/web/src/stores/session.ts 等既有文件，不在本任务允许写入范围内；这四个文件无法通过修改自身解决包解析问题，需要在执行环境确认 pnpm workspace/@rdw/shared 已安装并构建。","getMyPlan API 类型为 Promise<Plan>，但 DoD/规格要求空计划 plan===null；测试用 null as unknown as Plan 模拟运行时空值，属于类型断言，建议后续校正 API 类型或契约。","设计稿中 A 目标、A 计划分、文档最低、社区维护、非计分占比、版本差异、校验提示等字段后端 API 无返回，已按规格不显示或使用固定占位。","确认计划二次确认使用 confirmAction；异议使用 el-dialog + el-form；未使用 window.prompt/window.confirm。","已确认设计稿中状态条说明文字为固定文案，已按规格写死。","任务页签仍保留 BaseLoading/BaseError/BaseEmpty/Tabs 等手写组件，属于既有内容原样保留，不在本任务迁移范围。"],"self_review":"D1 外层为 el-tabs，含计划/任务两个 el-tab-pane，默认计划；D2 确认计划走 confirmAction，异议 el-dialog+el-form 且不少于 10 字，无 prompt/confirm；D3 任务页签原样保留 TaskList/TaskBoard 等；D4 已更新并新增测试用例，未删除既有用例；但 typecheck 因既有 @rdw/shared 解析失败无法本地确认，已列为 concerns。"}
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

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function isValidDateInput(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1) return false;

  const daysInMonth = [
    31,
    isLeapYear(year) ? 29 : 28,
    31,
    30,
    31,
    30,
    31,
    31,
    30,
    31,
    30,
    31,
  ];
  return day <= (daysInMonth[month - 1] ?? 0);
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
      const progressText = input.trim();
      if (!progressText) {
        actionError.value = '请输入进度';
        return;
      }
      const progress = Number(progressText);
      if (!Number.isInteger(progress) || progress < 0 || progress > 100) {
        actionError.value = '进度需为 0-100 的整数';
        return;
      }
      await updateProgress(String(task.id), progress);
    } else if (type === 'block') {
      const reasonInput = await askText('阻塞原因', '请输入阻塞原因');
      if (reasonInput === null) return;
      const reason = reasonInput.trim();
      if (!reason) {
        actionError.value = '阻塞原因不能为空';
        return;
      }

      const followUpInput = await askText(
        '跟进日期',
        '请输入跟进日期（YYYY-MM-DD）',
      );
      if (followUpInput === null) return;
      const followUp = followUpInput.trim();
      if (!isValidDateInput(followUp)) {
        actionError.value = '跟进日期需为 YYYY-MM-DD 格式';
        return;
      }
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

const wrappers: VueWrapper[] = [];

function createWrapper(roles: TestRole[] = []) {
  const pinia = createAppPinia();
  const session = useSessionStore(pinia);
  session.roles = roles;

  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', component: { template: '<div />' } }],
  });

  const wrapper = mount(MyWorkView, {
    global: {
      plugins: [pinia, ElementPlus, router],
      stubs: {
        RouterLink: { template: '<a><slot /></a>' },
        Teleport: true,
      },
    },
    attachTo: document.body,
  });

  wrappers.push(wrapper);
  return wrapper;
}

async function openTaskTab(wrapper: VueWrapper): Promise<void> {
  const taskTab = wrapper
    .findAll('.el-tabs__item')
    .find((item) => item.text().trim() === '任务');
  await taskTab?.trigger('click');
  await flushPromises();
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
  mockedPlan.mockResolvedValue(PLAN);
  mockedTasks.mockResolvedValue(TASKS);
  installResizeObserver();
  document.body.replaceChildren();
});

afterEach(() => {
  wrappers.forEach((wrapper) => wrapper.unmount());
  wrappers.length = 0;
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
  { canManage: false },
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
        <p class="plan-page-subtitle">核对本月容量、校验和计划分，确认无误后再锁定。</p>
      </div>

      <div v-if="plan" class="plan-head-actions">
        <el-dropdown
          trigger="click"
          :teleported="false"
          :persistent="false"
          @command="handleMoreCommand"
        >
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
        <el-tag v-if="isDraft" type="warning" effect="plain">
          待确认 · 版本 v2
        </el-tag>
        <el-tag v-else type="success" effect="plain">
          {{ statusLabel }} · 版本 v2
        </el-tag>
        <p>相对上一版，发票回传签名算法从 2.0 人天收束为 1.0，并标为阻塞。</p>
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
        <el-form-item label="异议内容" required>
          <el-input
            v-model="objectionReason"
            type="textarea"
            :rows="4"
            maxlength="500"
            show-word-limit
            class="objection-textarea"
            placeholder="请描述需要调整的计划内容及原因"
          />
          <p v-if="objectionError" class="objection-error-text">
            {{ objectionError }}
          </p>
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

.objection-error-text {
  width: 100%;
  margin: 4px 0 0;
  color: var(--state-danger);
  font-size: 12px;
  line-height: 1.5;
}
</style>
<<<END>>>
<<<FILE path="apps/web/src/components/tasks/MyPlanTab.spec.ts">>>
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

const wrappers: VueWrapper[] = [];

function createWrapper(canManage = true) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', component: { template: '<div />' } }],
  });

  const wrapper = mount(MyPlanTab, {
    props: { month: '2026-12', canManage },
    global: {
      plugins: [ElementPlus, router],
      stubs: {
        Teleport: true,
      },
    },
    attachTo: document.body,
  });

  wrappers.push(wrapper);
  return wrapper;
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
  wrappers.forEach((wrapper) => wrapper.unmount());
  wrappers.length = 0;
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

  it('canManage false 时不显示确认计划和提出异议按钮', async () => {
    const wrapper = createWrapper(false);
    await flushPromises();

    expect(wrapper.find('.confirm-plan-button').exists()).toBe(false);
    expect(wrapper.find('.objection-button').exists()).toBe(false);
    expect(wrapper.text()).not.toContain('确认计划');
    expect(wrapper.text()).not.toContain('提出异议');
  });

  it('confirmed 状态不显示确认计划按钮，显示变更记录', async () => {
    mockedGetMyPlan.mockResolvedValueOnce({
      ...BASE_PLAN,
      status: 'confirmed',
    });

    const wrapper = createWrapper();
    await flushPromises();

    expect(wrapper.find('.confirm-plan-button').exists()).toBe(false);
    expect(wrapper.find('.objection-button').exists()).toBe(false);
    expect(wrapper.find('.change-record-button').exists()).toBe(true);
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

    expect(wrapper.find('.objection-error-text').exists()).toBe(true);
    expect(wrapper.find('.objection-error-text').text()).toContain(
      '异议原因至少 10 个字',
    );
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

    const supportButton = wrapper
      .findAll('.el-radio-button')
      .find((item) => item.text().trim() === '支持');
    expect(supportButton).toBeDefined();
    await supportButton?.trigger('click');
    await flushPromises();

    const table = wrapper.findComponent({ name: 'ElTable' });
    const data = table.props('data') as Plan['tasks'];
    expect(data.map((task) => task.title)).toEqual(['支持任务']);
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