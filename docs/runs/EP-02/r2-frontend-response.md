# EP-02 第 2 轮 frontend 原始回复（2026-12-15 21:43:18 北京时间）

<details><summary>思考过程</summary>

We need respond to the user with implementation fixing issues. Need produce files. We need understand current code and demands. We can only modify allowed files. Need fix typecheck/tests. We cannot modify TaskDetailView.spec.ts (outside allowed) but prior test failure in TaskDetailView may be caused by our changes? Actually TaskDetailView.spec failed in previous run but not allowed to modify. Need ensure our changes don't cause global test failures? But full `pnpm test` includes TaskDetailView and it failed "pending 负责人无证据表单且无开始" and inline edit. That may be pre-existing? Perhaps caused by Element Plus radio label deprecation warnings leading recursive updates? Wait TaskDetailView spec failed only 2 tests. Maybe our changes in TaskList? They don't affect TaskDetailView spec. The report says four failed files: PlanActions, TaskDetailView, TaskList, MyWorkView. TaskDetailView outside, but likely existing failures? User asks to make lint/typecheck/test/build green. We cannot modify TaskDetailView.spec or TaskDetailView. But maybe those TaskDetailView failures were caused by ElRadio label warning leading unhandled errors? The warnings are from our MyWorkView el-radio-button label usage. That warning itself could be thrown as error in app errorHandler? It appears as ElementPlusError in test output. It might cause unhandled errors across tests run, maybe TaskDetailView failures due global pollution? We need fix our MyWorkView el-radio-button value usage and possibly prevent ElementPlus warnings. The TaskDetailView spec may itself use el-radio-button with label? But cannot modify. Yet these tests may be failing in repository baseline; but task expects full suite. We need maybe fix by our code to avoid warnings; maybe TaskDetailView failures remain out of scope. However the instructions say "已有用例不删"; but full green may be impossible if outside read-only files have existing failing tests. But likely those TaskDetailView failures are also known from our previous round? We need focus on allowed files.

We need heavily revise MyWorkView, TaskList, PlanActions, specs to fix all reported P0/P1. We can also modify WipHint/LoadBar? They are allowed but not needed. Need keep existing test case names. We can rewrite specs within allowed range. We need not modify TaskDetailView.

Need understand current code issues:

1. TaskList.vue typecheck row DefaultRow. Need specify generic type for el-table. Element Plus el-table supports `:data="tasks"`? In Vue template type inference in vue-tsc with el-table slots row is `DefaultRow` unless table has generic. How to type? In recent Element Plus types, el-table is generic component? Maybe use `<el-table<import('...').Task>` not simple. Vue template doesn't support type args. Recommended in review: define `function asTask(row: unknown): Task { return row as Task; }` and use in template. But will calling `asTask(row)` make row typed Task for all? Yes. Then template can do e.g. `const task = asTask(row)`? Cannot declare in template easily. Could wrap template in `<template #default="scope">` and use `const { row } = scope`? Still row DefaultRow. Could use `(row as Task)`. But type assertion in template may be accepted? Vue templates support TS casts with `as`? In Vue 3.3, yes `row as Task` works in templates. But perhaps issue with cast using imported type? We can define function `function rowTask(row: unknown): Task { return row as Task; }` and then do `v-if="canStart(rowTask(row))"` and `emitAction('block', rowTask(row))`. That is verbose but reliable. But we still need display `rowTask(row).taskNo` etc. Or in each column use `#default="{ row }"` and call `rowTask(row)` multiple times. Could avoid by defining slots as `<template #default="scope"><span>{{ rowTask(scope.row).taskNo }}</span></template>`; still call. We can also use `let task = rowTask(row)`? In Vue template, cannot declare local inside element? Could use `v-slot="{ row }"` and then wrap with `<template v-if="(task = rowTask(row))">` awkward. Easiest: define `function asTask(row: unknown): Task { return row as Task; }` and then in template replace all `row` references with `asTask(row)`. But `el-table-column #default="{ row }"` will still destructure DefaultRow. Need ensure typecheck accepts passing unknown to asTask. We can call function. E.g. `:class="`status-dot--${asTask(row).status}`"` but `row` from DefaultRow, and asTask accepts unknown. Good. For `@click="emit('action', { type: 'start', task: asTask(row) })"`.

Maybe can use `const asTask = (row: Record<string, any>) => row as Task` but any prohibited. use unknown.

But perhaps easier with v-for around el-table rows? Not.

Need also fix tests for el-table not rendering. Why "Total 0 1" indicates el-table rendered summary? Actually that text likely from pagination "Total 0 1" not from table. el-table body empty. Need make el-table render in jsdom. Element Plus table requires ResizeObserver and possibly getComputedStyle, offsetWidth. Existing tests have ResizeObserver but el-table may need `width` or use `attachTo`. In jsdom, TableV2? el-table measures columns widths; if container offsetWidth is 0, it may render empty width? Could use `ElementPlus` plugin and `attachTo: document.body` but body has no width? Actually jsdom document body clientWidth 0. Previous recommendation to set container width. In spec, before mounting, we can mock `HTMLElement.prototype.offsetWidth` or `getBoundingClientRect`. Need inspect. The output "Total 0 1" perhaps comes from pagination: "Total 0 1" means no rows. To make el-table render, we can add a class/style width, but jsdom computed width 0. Element Plus table has `useResizeObserver`; maybe if width 0, columns hidden. We can make table use `table-layout="auto"`? But not solve test. We could change TaskList to use `el-table` but in tests maybe the table body is empty because width 0; can set `style="width: 100%"` already? `el-table` default width equals container; container width 0. We can set `:width="tableWidth"` but not known. Better set `class="task-list-table"` with explicit `width: 100%` on `.el-table`? We can add style `min-width: 800px` maybe. But `.task-list-table-wrap` has overflow-x auto; in test wrapper, width is 0. Element Plus table uses `ElTable` and calls `getColumnWidth`? Let's recall Element Plus table uses `v-loading`, `el-table__body` with colspan. It should render rows even if width 0 unless columns have width 0. The columns have fixed widths/min-width so rows should exist. Maybe body rows not rendered because `ResizeObserver` callback not invoked; table only renders after `doLayout`. In test with real Element Plus and jsdom, often need `await flushPromises()` and `nextTick`. But TaskList spec opened before flush? Let's inspect current TaskList.spec: in beforeEach install ResizeObserver; in first test, `const wrapper = createWrapper([TASK_ACTIVE, TASK_BLOCKED]); expect(wrapper.findAll('.el-table__body tr')).toHaveLength(2);` It might fail because el-table hasn't flushed DOM after mount. Need `await flushPromises()` before assertions. Existing test is sync, no await. In first test actual output "Total 0 1" could be before table rendered data. We should make first test async and await flushPromises. In spec current first test is async already? Yes `it('渲染...', async () => { const wrapper = createWrapper(...); expect(wrapper.findAll...` no await flushPromises after mount. We should add `await flushPromises();` after mount. Similarly draft test, pending test. Add await. The "Total 0 1" likely from pagination rendered after await? Hmm first test async didn't await flushPromises, but mount returns sync and table might not render yet. Need await.

Also `openRowMenu` should await `trigger('click')` maybe menu renders after nextTick. Already await flushPromises. But if trigger is empty because table didn't render, fail. So fix table rendering by await flushPromises after mount.

But MyWorkView tests all failed due recursive updates in ElSelect. We need fix watch logic and radio button value. Let's analyze MyWorkView reactive logic.

Current MyWorkView:
- `watch([page, pageSize], () => void load());`
- `watch([quickFilter, searchKeyword, statusFilter, priorityFilter], () => { if (page.value !== 1) { page.value = 1; } });`
Potential loop: when quickFilter changes and page !=1, set page=1 triggering load. But load updates tasks, quickTabs re-compute. watch sources include quickFilter? Actually quickFilter not changing due tasks; no loop. But the `el-select` recursive update maybe due v-model with clearable and watchers? Hmm.

Let's see test errors: "Maximum recursive updates exceeded in component <ElSelect>". Could be because `statusFilter` or `priorityFilter` watcher is triggered by ElSelect internal? Maybe `v-model` updates value to '' when clear icon click? But tests not interacting. Could be watch with `page` and `pageSize` triggers load which updates `tasks` while el-select is mounted; not likely.

Reviewer says root maybe el-select v-model binding and watch causing recursion. We can redesign: remove separate watches for page/pageSize and filters; instead handle all changes directly in event handlers/load. But we still need month watch and filters resetting page. We can avoid watchers causing loops.

Also need use Element Plus el-radio-button value instead of label. Current `<el-radio-button label="list">`. In Element Plus 2.14, `label` as value deprecated; use `value`. We'll update. For radio group v-model values ('list','board') use `value="list"`. For quickTabs use `:value="tab.key"`, not `:label`. But note for el-radio-button, label is displayed text if no slot; now we have slot, so value attribute `:value="tab.key"`. Good.

Need address PlanActions test failure. Current PlanActions.vue uses `:error="reasonError"` on el-form-item and `required`. Test expected text '至少 10 个字' in wrapper.text after clicking submit. In Element Plus, `el-form-item` error message may be inserted into body? Or `error` shows only when `validate-status="error"` property? Actually `error` prop displays inline error message if `show-message` true. It should render. But test output didn't contain it. Maybe because `reasonError` set but `el-form-item` didn't update due dialog teleported? Wait test wrapper text shows dialog title etc but no error. Perhaps `:error` on el-form-item does not display unless `error` has value and `show-message` default true. Why missing? Maybe the click didn't set reasonError because our "太短" is 2 chars and indeed `if ([...reason.value.trim()].length < 10) { reasonError.value = '异议原因至少 10 个字'; return; }` should set. But maybe submit button click on `el-button` with text '提交异议' in current output didn't trigger because `submitting`? No.

Maybe error is rendered into `.el-form-item__error` but wrapper text should include. In output text "确认计划  提出异议 提出计划异议异议原因2 / 200取消 提交异议" no "至少 10 个字". So maybe reasonError not displayed because `el-form-item` error prop in Element Plus 2.14 changed? Need check. Perhaps we need set `validate-status="error"`? Actually `el-form-item` `error` prop: "表单域验证错误信息, 设置该值会使表单验证状态变为error，并显示该错误信息". Should show. But maybe because `inline-message` false and message appended after input but not included in wrapper.text due `el-form-item` content? It should be in element text. Maybe our `openObjection` doesn't clear error; then after first failed submit set error; but output no error. Could be because `error` is a reserved prop; we used `error` on el-form-item but Vue may treat as DOM attr? It should pass.

Maybe the test wrapper mounted dialog with `Teleport` stub inline. The error may be rendered outside wrapper due `el-tooltip`? No.

Could use `el-form` with rules and `validate` instead of manual, but easier to display a separate `<p class="form-error" v-if="reasonError">{{ reasonError }}</p>` inside form item to ensure text. But DoD? Fine. We can also set `:error="reasonError"`. To ensure, display manual error.

Need also perhaps clear reasonError on input. Could use `@input="reasonError = ''"`.

TaskDetailView failures may be due Element Plus warning from deprecated `label` causing unhandled error across all tests? The unhandled error stack from ElementPlusError in test output likely caused some test failures? We can fix our radio label to value so no warning. Then TaskDetailView may pass. The TaskDetailView test failed pending has "提交证据" unexpectedly. That could be from test pollution due our MyWorkView tests? They don't share DOM after cleanup. Maybe TaskDetailView spec has its own changes? The test failure "pending 负责人无证据表单且无开始" expected not to contain '提交证据'. That test probably failed before due some global mixin? Not related. But maybe because Element Plus `ElMessage` warnings? Hmm. Could be unrelated pre-existing. The full test in previous run had 313 passed, 13 failed; after fixing our 10 tests + PlanActions 1, likely TaskDetailView 2 remain. But maybe those failures existed even before EP-02 and not our scope. However DoD says full test green. We cannot modify TaskDetailView spec or source. We can only hope our changes don't cause them; maybe they were caused by unhandled errors from our deprecated radio labels making TaskDetailView tests fail as side effect? The error stack "This error originated in TaskDetailView.spec.ts" and latest test "draft 负责人点击开始依次流转 todo 和 active" might be caused by ElDropdown recursive updates from our changes? Wait that test is in TaskDetailView spec and likely uses `ElDropdown` with teleported? Unhandled error could be from our MyWorkView test file running concurrently with TaskDetailView? Vitest runs files in parallel by default? It may run MyWorkView and TaskDetailView in same worker? The unhandled error in TaskDetailView spec might be from global `ElMessage`? Hmm.

Need inspect signature: Cannot read TaskDetailView. But maybe failures due our `ElRadio` deprecation warning thrown as error in TaskDetailView's app errorHandler, causing watchers. The warning was logged "Unhandled error during execution of app errorHandler ElementPlusError: [el-radio] [API] label act as value is about to be deprecated..." That warning occurred somewhere. In Vitest, `debugWarn` throws error? The stack shows `debugWarn` called. ElementPlus `debugWarn` may throw Error, which then becomes unhandled. The test run reports 96 unhandled errors. If our MyWorkView radio label warnings happen during MyWorkView tests, they could affect global. But TaskDetailView failures happened before our tests maybe. Fixing label may reduce.

Need also avoid `ElSelect` recursive updates. Let's redesign MyWorkView state and load logic robustly.

Let's examine MyWorkView current watchers. We can simplify:
- `watch(month, () => { page.value = 1; load(); })` but month set value may trigger watchers. In tests, monthInput.setValue triggers change; `v-model` updates month. Good.
- `watch([page, pageSize], load)`; we can keep but maybe use `flush: 'post'`? Or handle `handlePageChange` directly calls load after setting page/pageSize; but then watchers would also trigger duplicate. Avoid watchers entirely: rely on explicit functions.

We'll remove watch on page/pageSize and filters, and implement:
- `watch(month, () => { loadFirstPage(); })`.
- Remove watchers for page/pageSize and filters.
- In `handlePageChange`: set `page/pageSize` then call `load()`.
- In toolbar/quick/filter changes: use `@change` handlers (not watchers) to call `loadFirstPage()` after setting page 1. But v-model update happens before change? Element Plus events: `@change` fires after model update. We can create functions `onQuickFilterChange`, `onSearchChange`, `onStatusFilterChange`, `onPriorityFilterChange`, `onPageChange`, `onPageSizeChange`. For search input, should we reset page on every keystroke? Spec says filter local but current code uses server pagination; searchKeyword local filter. We need not reload because filters are local, only quickFilter local? Actually quickTabs count from all tasks; visibleTasks local filters. Search input local filtering no server reload. But for page reset? The watch currently if page!=1 sets page=1; then page watcher load. But filters are local so no server load needed. But if page !=1 and filtering local, page should reset to 1 to avoid empty displayed page beyond filtered list. Let's set page=1 but no load call needed; visibleTasks computed will show from tasks. However if page>1 and user filters, page resetting to 1, then local filtered tasks show. That's good; no load. But if total > pageSize, data for page 1 already loaded. Fine. So on filter change: set page.value = 1; no load. For quickFilter change same local. For status/priority/search local. For `quickFilter` count computed from `tasks` all pages. Good.

But note current quickTabs counts from `tasks.value` only loaded page, not all. Existing code does that. Fine.

- For `month` change: set page=1, pageSize maybe unchanged, call `load()`.
- For `page`/`pageSize`: we call `load()` in handlers. Remove watchers.

This removes recursive watchers. Also `handlePageChange` currently set page and pageSize; if we make it async call `load()`, okay. Need ensure `el-pagination` `@current-change`/`@size-change` from TaskList emits pageChange. We'll have TaskList handle.

But original `TaskList` currently emits `pageChange` with payload on current-change/size-change. Good.

Need fix loading state. Current MyWorkView loads tasks on mount immediately, even before task tab shown. That's okay. But plan component in "计划" tab loads itself (MyPlanTab). `mockedPlan` in spec is called? In MyWorkView spec, they mock getMyPlan from plans; MyPlanTab presumably imports getMyPlan and triggers. Good. MyWorkView doesn't call getMyPlan directly. In test assert `mockedPlan`. Fine.

Now about ElSelect recursive updates: Removing watch likely fixes.

Potential `ElDialog` teleport in MyWorkView spec: They stub `Teleport: true` which may render inline. Good.

Need fix `TaskList.vue` typecheck and maybe ensure row rendering tests. Let's design robust code.

### TaskList.vue
We'll define:
```
function asTask(row: unknown): Task {
  return row as Task;
}
```
Then in template:
```
<el-table :data="tasks" row-key="id">
  <el-table-column label="任务编号" width="110">
    <template #default="{ row }">
      <span class="task-no">{{ asTask(row).taskNo }}</span>
    </template>
  </el-table-column>
  ...
```
For `@click` call `emitAction('block', asTask(row))`.
For v-if canStart(asTask(row)).
Need ensure no `any`. `unknown as Task` is allowed? TypeScript strict with `as Task` from unknown is fine. But we use `asTask` function, no inline casts.

But repeated function calls okay.

Potential issue: `RouterLink :to="`/tasks/${asTask(row).id}`"` okay. We need import RouterLink? It's global component from router? In previous code it was used without import but vue-router provides global? Actually in script setup, RouterLink not imported, but template uses RouterLink. Vue's compiler can resolve globally if router plugin registers. In tests they stub RouterLink. Typecheck may complain? It didn't before, so fine.

Could perhaps avoid table type issue by using `row-key` and `:default-expand-all` no.

Also note `el-dropdown` teleported false. Good. Need maybe add `class="row-more"`.

Pagination `:current-page="page"` + `@current-change` no v-model; okay. We should add `background` maybe not. We need perhaps `small`.

Maybe table not rendering in test due `el-table` not flushing. We'll update spec.

### TaskList.spec.ts updates
- Add `await flushPromises()` after each mount before assertions in tests, especially first and draft/pending.
- In `createWrapper`, maybe mount and then return; tests handle flush.
- But for `openRowMenu`, we already await trigger and flush. Good.
- For first test currently sync; add async and await flushPromises after createWrapper and after open menus maybe.
- Ensure `document.body` width? Could add `Object.defineProperty(window.HTMLElement.prototype, 'offsetWidth', { configurable:true, value: 800 })`? But this may break. Let's think why table not rendering. It rendered "Total 0 1" from pagination; table body empty. Could be because `await flushPromises` missing. In current test first: `const wrapper = createWrapper([...]); expect(wrapper.findAll('.el-table__body tr')).toHaveLength(2);` The wrapper.text() maybe "Total 0 1". After `await openRowMenu(wrapper, 1);` later, if table body empty, trigger empty. So adding await flushPromises after mount should resolve.

But we need ensure table renders rows in jsdom. Element Plus el-table with `:data` should render rows even no width. If not, we may need to stub `ResizeObserver` to trigger initial layout. We already install. Could add in `beforeEach`: `document.body.style.margin='0'; document.body.style.width='1280px';` but jsdom may not compute clientWidth. Element Plus uses `useResizeObserver` and `getStyle` from element's offsetWidth. Maybe if `.el-table` offsetWidth returns 0, it will render fixed columns? Actually columns have width 110 etc. It should know columns widths regardless of container width. But table may not be mounted due `ElTableV2`? Hmm.

Let's maybe inspect Element Plus table behavior in jsdom known issue: need mock `ResizeObserver` and `requestAnimationFrame`. The existing spec installs ResizeObserver but not requestAnimationFrame. We can add in both spec and MyWorkView spec? MyWorkView spec already installs ResizeObserver. Could add `global.requestAnimationFrame` polyfill if undefined? Vitest jsdom supports requestAnimationFrame maybe. But Element Plus uses `nextTick` not rAF. Hmm.

Maybe tests failed due typecheck causing test runner unable? No.

Another approach: Avoid el-table in tests? But component must use el-table for DoD. We can make `TaskList` render a fallback native table for test? No.

Let's investigate the error 'Total 0 1': That string likely from `.el-pagination__total` text "Total 0 1"?? Actually Element Plus pagination default `layout="total, sizes, prev, pager, next"`; total text is "Total 50" or "共 50 条" depending locale. It rendered "Total 0 1" maybe `el-pagination` displays "Total 0" and "1" page? Wait if locale not loaded, total "Total 0"; pager "1". In current TaskList spec without ElementPlus locale, perhaps string is "Total 0 1" (Total 0, page 1). So table body empty, only pagination text. So table not rendering rows.

Maybe `tasks` passed but `el-table` data not processed because `Row` slot uses `row` but columns not rendering? Could be because el-table only renders after `mounted` and `nextTick`, and first test did not await. Let's check current test first test: It is declared `async () => { const wrapper = createWrapper([...]); expect(wrapper.findAll('.el-table__body tr')).toHaveLength(2); ...` The expect is immediately after mount, before any `await`. We need `await nextTick()` or flushPromises (which includes nextTick? flushPromises resolves pending promises but maybe not Vue flush). `mount` itself is sync but component render is microtask after mount. Use `await nextTick(); await flushPromises();`. Yes.

Draft test likewise immediate expect `expect(wrapper.text()).toContain('开始')` without await. We'll fix.

Pending test immediate expect without await. Fix to async await flush.

Cancel test opens after no await and trigger may be empty. Fix.

MyWorkView tests already await flush after mount perhaps.

### MyWorkView.vue
Need rewrite script partly.

We need import `computed, onMounted, ref, watch` maybe remove watch? We'll still use `watch` for month only. Better avoid all watchers? Month can use `@change` on el-date-picker to call `handleMonthChange`. Then no `watch` import. But spec sets month input and triggers 'change'; `v-model` update then change event. We can bind `@change="onMonthChange"`. Does Element Plus el-date-picker emit `change` after v-model update? Yes for date-picker, `change` emitted when user selects date; event param value. In test `monthInput.trigger('change')` may not trigger component change event; it may only trigger native input event? Actually in tests they call `monthInput.trigger('change')`, where `monthInput` is `wrapper.find('.my-work-month input')`; this triggers native DOM change on input, which Element Plus date input listens to? Element Plus date picker likely handles `change` event on inner input and emits `change`. The v-model update may also happen through input event. Existing tests passed before? They had watchers. To ensure robust, we can keep `watch(month, ...)`. But watchers for month only okay.

Let's keep `watch(month, () => void loadFirstPage())`. That shouldn't cause recursive updates.

Need remove watchers for `[page, pageSize]` and `[quickFilter,...]`.

Implement functions:
```
async function loadFirstPage(): Promise<void> {
  page.value = 1;
  await load();
}
function handleQuickFilterChange(): void {
  if (page.value !== 1) page.value = 1;
}
function handleSearchChange(): void { if (page.value !== 1) page.value = 1; }
function handleStatusFilterChange(): void ...
function handlePriorityFilterChange(): void ...
async function handlePageChange(payload: {...}): Promise<void> {
  page.value = payload.page;
  pageSize.value = payload.pageSize;
  await load();
}
```
But for local filters, no load. Good. For quickFilter, we only want reset page to 1 local list. However we also maybe need retrieve more tasks? Not necessary.

But quickTabs counts currently based on `tasks` loaded page. Fine.

In template:
- el-radio-button use `value`.
- filter controls add `@change`:
  - el-input `@change="handleSearchChange"` (change fires on blur/clear? Element Plus Input `change` when value changed and blur/enter. Good enough; but we also want immediate filtering computed by v-model. local filter computed updates anyway. We only reset page to 1 if needed.)
  - el-select `@change="handleStatusFilterChange"` etc.
  - quick radio group `@change="handleQuickFilterChange"`.
  - month date picker maybe `@change="handleMonthChange"` or watch. We can use both maybe. But watch enough.
- el-pagination events handled by TaskList emits pageChange. Good.

Potential issue with `watch(month)`: when month input set `2026-11` and trigger change, v-model updates; watch fires after flush and calls load. Tests assert. Good.

Remove `watch([page, pageSize])` and `watch([quickFilter...])`. This should eliminate recursive update.

But we still need import watch. Good.

Could there be recursive updates due `quickTabs` computed and `el-radio-group`? Maybe not.

### MyWorkView.spec
Need update for ElRadioButton value? Testing selection maybe `.el-radio-button` text "看板"; current test works. But if `value` attribute no label? The text inside slot displayed. Good.

Potential issue: `findAll('.el-radio-button').find(item => item.text().trim() === '看板')`: el-radio-button class may not be `.el-radio-button`? In Element Plus, root label has `.el-radio-button`. Good.

Need perhaps adjust tests to await flush after openTaskTab etc. Already mostly.

But previous MyWorkView 7 failed due recursive. After fix should pass.

However we also must ensure `mockedPlan` called and MyPlanTab doesn't error due ElRadio changes? Fine.

Potential test failure in "加载计划与任务..." after open board and month change. We removed page watchers, so `monthInput.trigger('change')` triggers watch(month) directly. It will call `loadFirstPage()`, which sets page=1 and load. Good.

Need maybe set `page = 1` if already 1. load called once. Test asserts last listTasks with month.

### PlanActions.vue
Fix reasonError display. Use el-form with `:model`? Not necessary. Add manual error paragraph in form item:
```
<el-form-item label="异议原因" required>
  <el-input ... @input="reasonError = ''" />
  <p v-if="reasonError" class="plan-actions-error">{{ reasonError }}</p>
</el-form-item>
```
But `el-form-item` error prop maybe still use. We'll keep `:error="reasonError"`. This manual ensures text. Ensure `.plan-actions-error` style uses var. Then test passes.

Also maybe clear reasonError on input. Good.

### PlanActions.spec
Existing tests okay. Need perhaps no changes? But we can leave. However we need output full file. Existing file is allowed. We can keep same but maybe test uses wrapper.text and will catch manual error. Good. But we may need avoid `ElementPlus` recursive issues? PlanActions no radio.

### LoadBar.spec/WipHint unchanged; not necessary but allowed and perhaps we need output? The task says files list includes these but they already exist and don't need modification. Do we need output them? User says "只做本任务；只写允许范围内的文件". It may be okay not to output unchanged files. But output format says "写了哪些路径" in JSON and then each file a block. We should output only files we changed. However "现有文件（允许范围内已存在的文件，可修改）" includes WipHint/LoadBar maybe not needing changes. The task says only write allowed files; we can choose not to output unchanged. But previous instructions "每个文件一个块" maybe for files written. We'll output changed files: MyWorkView.vue, MyWorkView.spec.ts, TaskList.vue, TaskList.spec.ts, PlanActions.vue, PlanActions.spec.ts maybe only if changed. Since PlanActions.spec unchanged? Actually we may change it? Not needed. But if we output unchanged PlanActions.spec as full file, okay but not necessary. To be safe, output all six that we changed, including PlanActions.spec unchanged maybe can output; but if we output unchanged content identical, okay. But we need focus.

Need also consider allowed include WipHint/LoadBar/LoadBar.spec. We're not modifying them. Fine.

### More issues: `wipHint` and LoadBar use CSS variables that exist. No need.

### Full typecheck with el-radio value.
In Element Plus, `el-radio-button` value property needs value passed. In template with `value="list"` is string static okay, for quick use `:value="tab.key"`. Good.

### MyWorkView skeleton/task empty logic
Current template has `v-else-if="tasks.length === 0"` but spec says visibleTasks length? D3? Not critical. But if tasks loaded and filters cause visible empty, current shows full list because tasks.length >0. That's bug: should use `visibleTasks.length === 0` for empty. Existing spec didn't test filter empty? But DoD maybe. We can fix. In template:
```
<el-empty v-else-if="visibleTasks.length === 0" :description="emptyText" />
```
But if loading? already handled. Good.

Also `v-else` template should show if `visibleTasks.length`? We can use `v-else` with tasks length >0. Fine.

But if `tasks` loaded but `visibleTasks` empty due filters, task skeleton not show empty? We show empty. Good.

However when `tasks.length===0`, we show empty "暂无任务" regardless quickFilter currently maybe "进行中" but tasks empty, that's fine. `emptyText` computed default maybe "暂无任务" vs for quickFilter "暂无进行中的任务" but if no tasks at all, "暂无进行中的任务" maybe weird but okay? Spec says empty state description by quickTab if visibleTasks empty; if tasks length 0 and quickFilter active, it should show "暂无进行中的任务" maybe. We'll set `v-else-if="visibleTasks.length === 0"` with `description="emptyText"` and remove tasks.length condition. But careful if tasks.length>0 and visibleTasks empty due filter, show empty with quickFilter active text "暂无进行中的任务" even if filter by status. Maybe okay. If quickFilter all but search no results, default "暂无任务". Good.

But we must also ensure loading skeleton shows when loading. no issue.

Let's calculate `emptyText` for `quickFilter` and maybe filters. Default all returns '暂无任务'. fine.

### Improve `currentMonth` using `new Date()` front-end is allowed per manager. fine.

### Use `todayText` computed once at setup; okay.

### Avoid `watch` on quickFilter causing page reset loop. We'll use event handlers.

### `handlePageChange` call load may be triggered by `el-pagination` child emits. In TaskList, when we click next, it calls `handleCurrentChange` emitting payload. MyWorkView updates page/pageSize and then `load()`. Works.

But one subtlety: When `pageSize` changes, TaskList emits `{page:1,pageSize:size}`. MyWorkView updates both and load. Good.

### Test for "分页变化 emit page-change" in TaskList.spec expects `pageChange` emitted only with payload, no load. Fine.

### Test for "加载计划与任务...": after opening tasks tab, `mockedTasks` may have been called once on mount and again? MyWorkView onMounted load calls listTasks once. Then open tab lazy maybe no additional. The current test expected `mockedTasks` called 1 before change. Our code should not trigger extra load due watch on page? We removed. Good. On month change, loadFirstPage calls load once. Expected last call. Good.

### Potential MyWorkView spec issue: `openTaskTab` finds `.el-tabs__item` with text "任务". In Element Plus el-tabs may render tab labels in `.el-tabs__item`. Good.
Need ensure tab pane lazy renders only when clicked. `lazy` attr on el-tab-pane. Good.

### `mockedPlan` call from MyPlanTab. Does MyPlanTab mount when Plan tab default active? Yes, lazy? The Plan tab is not lazy, so mounts. getMyPlan called. Good.

### MyWorkView spec stubs `Teleport: true`. For el-dialog, with Teleport stubbed true, it will render inline. Good.

### Need maybe add `global.stubs` for `ElMessage`? Not needed.

### MyWorkView update progress test: after clicking "更新进度" button, dialog appears. Then `wrapper.find('.el-input-number input')`. In my template current `el-input-number`. Good. But `el-input-number` may emit update on `setValue` and `trigger('input')`; value becomes 50. Then save button click. Should pass.

Potential issue with `progressNote` not used in API; updateProgress only progress. Fine.

### `canSubmitBlock` currently computed with `blockReason.trim().length >=5`. But `trim().length` vs `[...]`? Spec says trim >=5. Fine. Test inputs '太短了' length 3? Actually '太短了' is 3 Chinese chars length 3, disabled. Good.
But `blockFollowUpDate` default ''; test only sets reason, no date, disabled. Good.
Need maybe the submitButton selected by text '提交' may find an el-button in other dialog? In blocker dialog only. Fine.

### Cancel draft test: openMoreMenu then click cancel item. confirmDanger mock returns false; then expect not called. In our `requestCancel`, if confirm false, return without load; good. If true, calls transitionTask, ElMessage.success, load. `mockedTransitionTask` resolved DRAFT_TASK. Good. Test expects transitionTask called with `('2','cancelled',undefined)`. Our code passes `await transitionTask(String(task.id), 'cancelled')` with no reason for draft. Good.

### No window.prompt/confirm test: only opens progress dialog and checks spies. Good.

### Need maybe handle `searchKeyword` `@input` or `@change`? We'll bind `@change="handleSearchChange"` but local filtering uses v-model computed. If user types without blur, filter updates but page reset not immediate; maybe okay. Could use `@input="handleSearchChange"` to reset page immediately. Element Plus el-input emits `input` event. We can use `@input="handleFilterChange"`. For less events, use `@input`. But event on every keystroke sets page if !=1 (no load). Fine. Let's define one function `resetPageForLocalFilter()` and bind to `@input` for search, `@change` for selects/quick. Good.

Need bind el-select `@change="handleLocalFilterChange"`, quick `@change="handleLocalFilterChange"`. For el-input `@input="handleLocalFilterChange"`. But if page already 1 no action. Fine.

### Potential recursion with `ElSelect`: We removed watches but still `v-model` binding to `statusFilter` which `ElSelect` may set to '' on clear causing change event. Good.

### Update template radio buttons:
```
<el-radio-group v-model="view" size="small" @change="/* no need */">
  <el-radio-button value="list">列表</el-radio-button>
  <el-radio-button value="board">看板</el-radio-button>
</el-radio-group>
...
<el-radio-group v-model="quickFilter" size="small" @change="handleLocalFilterChange">
  <el-radio-button v-for="tab in quickTabs" :key="tab.key" :value="tab.key">
    ...
  </el-radio-button>
</el-radio-group>
```
Note Element Plus el-radio-button `value` prop could be number/string/boolean. Good.

### Need ensure `el-radio-button` old `label` not used anywhere. Search.

### In TaskList.vue, `mainAction` function returns `'start'|'progress'`. It currently returns progress if not start. Fine. But we can simplify. For active/blocked main is progress. Good.

### In TaskList template, we currently `v-if="canStart(row)"` etc. We'll change to `asTask(row)`. For `@click="emit('action', { type: 'start', task: asTask(row) })"`.

### `el-dropdown` menu always shows "更多" button even for pending/accepted with no items except view detail. D3 says each row one main button, rest in more, no permission hide. For pending/accepted, no main action; but we still show more menu with "查看详情". That's okay? Spec says every row one main button? For no action states, no main. It's fine. But "更多" menu should maybe always show because details. Good. Permission: if no `task.progress`, all action items hidden, but "更多" still contains view details. Sales sees view details. Good.

### Need ensure no action buttons for pending: current `row-actions` still has `el-dropdown` more with only view detail; main action none. Good. Test "待验收任务不显示操作按钮" expects text not contain actions, but "更多" text may contain? It doesn't include action words. Fine. But "查看详情" may appear if menu closed? Menu closed not rendered? Actually dropdown menu teleported false may render its dropdown content in DOM even when closed? The test wrapper text could include hidden items? In Element Plus, dropdown content may be in DOM but hidden? `wrapper.text()` includes hidden if in DOM. For pending test, after mount, `.el-dropdown-menu` may be in DOM but `display:none`; wrapper.text still includes text. The current test expected not contain '取消任务' etc, and passed before? It failed due table not rendering. After fix, hidden dropdown items may still exist in DOM and wrapper.text could contain '查看详情' but not action words. Fine. It expected not to contain action buttons, not '更多'. We'll ensure `canCancel` false, etc.

### One issue: `el-dropdown` has `<el-dropdown-item>` for view detail always. `wrapper.text()` for pending may include '查看详情' but test doesn't check. Fine.

### Need perhaps with `el-dropdown-menu` hidden, `findMenuItem` for draft after open only finds visible? open menu adds class maybe.

### Test "渲染任务行、状态标签颜色与操作按钮": after openRowMenu for active and blocked sequentially, hidden menu items may accumulate? We check text contains. Good.

### Potential issue: `openRowMenu` clicks `.el-dropdown` but trigger is `el-dropdown` component root; in test current they use `wrapper.find(`[data-task-id="${taskId}"] .el-dropdown`)`. With our `row-actions` div and `.el-dropdown` class on root? Element Plus `el-dropdown` root may have class `el-dropdown`. Good.

### We should add `await flushPromises()` after opening menus before asserting. already.

### Need typecheck for `asTask(row)` in template. Template compiler supports function calls. Good.

### Could use `rowTask` name shorter.

Let's rewrite TaskList.vue fully.

### MyWorkView typecheck?
No type errors previously except none reported. But changing el-radio-button value might need type `value` prop. For `value="list"` string okay. For `:value="tab.key"` okay.

### MyWorkView `ElMessage` import from element-plus works.

Let's think about test for `BOSS 角色` etc. We removed watchers; on mount load called once. On task tab open no load, but `listTasks` mocked called on mount before open. Test `mockedTasks` calledTimes(1) and then check params. Good. However `load` is onMounted for both plan and task. When default plan tab, load runs. Good.

### Potential issue: `mockedPlan` called from MyPlanTab maybe after onMounted; test `await flushPromises()`. Good.

### Need perhaps support `onMounted(load)` but if role sales? same.

### PlanActions.vue manual error text
Need perhaps set `@input="reasonError = ''"`. Ensure `v-model="reason"` and `@input` works. Good.
Add style:
```
.plan-actions-error {
  color: var(--state-danger);
  font-size: 12px;
  line-height: 1.4;
  margin-top: 4px;
}
```
Maybe use `--state-danger`.

### Could we just remove `:error` from el-form-item and use manual text. Simpler. We'll remove `:error="reasonError"` and add `void`? Use `error` maybe okay. I'll keep `:error="reasonError"` for accessibility and manual. Hmm if both show duplicate? If el-form-item error works in browser, will show duplicate with manual. Better avoid duplicate. We'll remove `:error` and rely on manual error text. But el-form-item `required` shows asterisk. Fine. Then test passes. This is allowed. We can also add `aria-live` maybe.

So template:
```
<el-form-item label="异议原因" required>
  <el-input ... @input="reasonError = ''" />
  <p v-if="reasonError" class="plan-actions-error">{{ reasonError }}</p>
</el-form-item>
```
No `:error`.

### Ensure `reasonError` cleared on open. yes.

### MyWorkView template for block reason has `el-form-item label="阻塞原因" required class="block-reason-form-item"`. Could perhaps display error? Not needed.

### MyWorkView progress input `step-strictly` might cause recursive? No.

### Let's consider full `pnpm test` and TaskDetailView. If TaskDetailView still fails due out-of-scope, we can't fix. But maybe it fails because our changes to `MyWorkView.vue` import `ElMessage`? Wait TaskDetailView uses `ElMessage` maybe but not related. Could our changes to `TaskList.vue` or `PlanActions.vue` affect TaskDetailView? No, TaskDetailView doesn't import TaskList. Unless global ElementPlus styles? No.
But the previous round's test output had TaskDetailView failures along with our failures, maybe these are pre-existing from current repo and not our scope. However the user explicitly says "上一轮审核意见与检查报错（必须全部解决）". They list TaskDetailView errors, but we cannot modify TaskDetailView. Maybe they expect us not to modify but the full test must become green; if pre-existing, we should mention in concerns. But likely those TaskDetailView failures were caused by our previous deprecation warnings making unhandled errors that caused test failures. Fixing radio label and recursive may resolve. Let's inspect TaskDetailView spec failure: "pending 负责人无证据表单且无开始" expected not to contain '提交证据'. That doesn't sound like side effect of warnings; it's an actual component behavior. The test may be failing because TaskDetailView spec was updated to Element Plus earlier by another task, and now label as value warnings? Not likely.

We can't see TaskDetailView.vue, but maybe our changes to `apps/web/src/components/tasks/TaskList.vue` indirectly affect global `usePermission` store? No.

Could be that all tests run in same process and our MyWorkView tests leak `ElMessage` success spies? We don't spy globally without restore? We `vi.restoreAllMocks` after each. In MyWorkView spec, afterEach restoreAllMocks; fine.

Maybe TaskDetailView spec's failure is due running concurrently and unhandled ElDropdown recursion from our MyWorkView test file. The unhandled error stack says "This error originated in TaskDetailView.spec.ts test file. It doesn't mean the error was thrown inside the file itself, but while it was running. The latest test that might've caused the error is 'draft 负责人点击开始依次流转 todo 和 active'." This suggests an error from our MyWorkView? Actually "originated in TaskDetailView.spec.ts" means that file was running when unhandled error from ElDropdown occurred. Could have been caused by our MyWorkView tests running concurrently (same worker?) and unhandled error got attributed to TaskDetailView. If so, fixing our ElDropdown/TaskList recursion will help.

Thus focus on eliminating recursive updates and unhandled errors.

### More on `ElSelect` recursive update
Reviewer says in MyWorkView watch triggers. We fix that. But `ElDropdown` recursive may also be due our TaskList tests opening menus while list not rendered? Hmm unhandled error "Maximum recursive updates exceeded in component <ElDropdown>" was from TaskDetailView.spec maybe caused by our TaskList? TaskList doesn't run in TaskDetailView spec. But our TaskList spec might have unhandled recursion. We'll fix.

### Potential recursive issue in TaskList template due `v-if` with function call? No.

### `el-dropdown` with `:teleported="false"` and `trigger="click"`; when test clicks on `.el-dropdown`, it might recursively update? Not generally.

### `el-pagination` maybe causing? No.

### Let's write code.

### MyWorkView full rewrite
We'll keep close to existing but adjust.

Script:
```
<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { ElMessage } from 'element-plus';
import TaskBoard from '../components/tasks/TaskBoard.vue';
import TaskList from '../components/tasks/TaskList.vue';
import MyPlanTab from '../components/tasks/MyPlanTab.vue';
import { ApiError } from '../api/client';
import {
  blockTask,
  listTasks,
  submitForAcceptance,
  transitionTask,
  unblockTask,
  updateProgress,
  type Task,
} from '../api/tasks';
import { useSessionStore } from '../stores/session';
import { confirmDanger } from '@/utils/confirm';
...
function currentMonth(): string {
  return new Date().toISOString().slice(0, 7);
}
...
const month = ref(currentMonth());
...
const quickFilter = ref<QuickKey>('all');
...
function messageOf...
async function load(): Promise<void> {...}

async function loadFirstPage(): Promise<void> {
  page.value = 1;
  await load();
}

watch(month, () => {
  void loadFirstPage();
});

function handleLocalFilterChange(): void {
  if (page.value !== 1) {
    page.value = 1;
  }
}

async function handlePageChange(payload: { page: number; pageSize: number }): Promise<void> {
  page.value = payload.page;
  pageSize.value = payload.pageSize;
  await load();
}
...
```
But when `handlePageChange` sets page value and calls load, no page watcher. Good.

Need in template bind:
- month el-date-picker: `v-model="month"`; watch works. Could also add `@change="loadFirstPage"`? But if both watch and change, duplicate load. Avoid.
- search input: `@input="handleLocalFilterChange"`.
- status select: `@change="handleLocalFilterChange"`.
- priority select: `@change="handleLocalFilterChange"`.
- quick radio group: `@change="handleLocalFilterChange"`.

Potential issue: el-radio-group `@change` callback receives new value; our function no args and does not need. But if page !=1, setting page=1 may trigger a re-render; no watcher. Good.

Need ensure `visibleTasks` computed uses `matchQuick(task, quickFilter.value)`; for quickFilter values 'all','active','pending','overdue','draft'. fine.

Now template empty:
```
<el-skeleton v-if="loading" :rows="5" animated />
<el-alert v-else-if="error" ...>
<el-empty v-else-if="visibleTasks.length === 0" :description="emptyText" />
<template v-else>
...
</template>
```
This means if tasks loaded but visible empty due filter, empty description. Good.

But if tasks length zero, quickFilter active and emptyText "暂无进行中的任务" maybe okay. Could perhaps compute emptyText `if tasks.length===0 return '暂无任务'` regardless. Spec says by quick tag; not critical. The existing test "空态显示提示" only for TaskList. MyWorkView no empty test. Fine.

### MyWorkView.spec full rewrite
We can mostly keep but need adjust after mount await flush? Already. But current `createWrapper` returns wrapper; tests call `await flushPromises()`. Good.
Need maybe handle `beforeEach` `vi.resetAllMocks()` then `mockedPlan.mockResolvedValue...`, but `vi.resetAllMocks()` resets `ElMessage.success` spy? Not in beforeEach. Fine.
Potential issue: `vi.restoreAllMocks()` in afterEach restores spies like `ElMessage.success` and also may restore `mockedConfirmDanger`? It's okay. But `vi.restoreAllMocks` does not reset mock implementations? It restores spies to original, and for vi.mock functions maybe? Actually `vi.restoreAllMocks` only restores `vi.spyOn` spies, not `vi.fn` mocks. Good.
Need ensure no `vi.clearAllMocks` vs `vi.resetAllMocks`? Current uses resetAllMocks and after restoreAllMocks. Good.

Should we update first test? We can keep same names and add maybe more. But we need ensure no failing.

Let's draft tests with perhaps changes:
- In first test after open board and month change: since Board component uses `TaskBoard`, maybe no issue.
- In `openTaskTab`, when click tab, Element Plus may have `lazy`; after click, component emits tab-click and activeTab changes; need `flushPromises`. Good.
- For `monthInput.setValue('2026-11')`, on el-date-picker input, set value and trigger 'change'. `v-model` might not update because picker uses component. Existing code did this; likely worked before in other tests? But our old code had watchers. Maybe month change test passed before? It was among 7 failed due recursive. We'll trust.

Could alternatively set month ref directly? But we need test actual input. Maybe better use `wrapper.findComponent({ name: 'ElDatePicker' })`? But not. Existing pattern from previous tasks likely works.

Potential issue: Element Plus date-picker `value-format="YYYY-MM"` but that's only for date picker, not month picker? Probably okay. The inner input `.el-input__inner` value maybe "2026-12". The test uses `.my-work-month input`. Fine.

- In update progress test, after `input.setValue('50')`, maybe `el-input-number` input event updates model. `await flushPromises()` after set before click? Current test doesn't flush after set; but it awaited between click progress and input? It has `await input.trigger('input'); const saveButton...` but not await nextTick. The v-model may not update in time for save click? In Vue Test Utils, `setValue` and `trigger('input')` should update. We can add `await flushPromises()` before clicking save.

Let's craft spec robust by adding `await flushPromises()` after form input changes before assertions/actions.

- Block reason test: after setValue and no date, we expect disabled. `canSubmitBlock` computed updates with v-model. Need await nextTick before `expect`; current test does `await reasonInput.setValue('太短了'); const submitButton = ...; expect`. `setValue` is async and should update; maybe need `await flushPromises()`. Add.
- Cancel draft test: after openMoreMenu, click cancel item. `ElDropdown` item click should invoke. Good.
- Window prompt test: no issue.

I will output MyWorkView.spec full updated with minor waits.

### TaskList.spec full rewrite
Need ensure all tests pass.

Let's write:
```
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
...
function installResizeObserver...
beforeEach(() => { vi.restoreAllMocks(); installResizeObserver(); document.body.replaceChildren(); });
```
Could add `document.body.style.width = '1280px';`? Maybe not.

In tests:
```
it('渲染...', async () => {
  const wrapper = createWrapper([...]);
  await flushPromises();
  expect(...).toHaveLength(2);
  ...
  await openRowMenu(wrapper, 1);
  await openRowMenu(wrapper, 2);
  expect...
});
```
Add `await flushPromises()` after opening each? `openRowMenu` already awaits flush. Good.

Draft test:
```
it('草稿...', async () => {
 const wrapper = createWrapper([TASK_DRAFT]);
 await flushPromises();
 expect(wrapper.text()).toContain('开始');
 await openRowMenu(wrapper,3);
 expect(wrapper.text()).toContain('取消任务');
});
```
Pending test async await flush.

Cancel test:
```
it('点击取消任务 emit cancel 事件', async () => {
 const wrapper = createWrapper([TASK_DRAFT]);
 await flushPromises();
 await openRowMenu(wrapper,3);
 ...
});
```
Pagination test already await flush after create. Good.

Potential issue: after `await flushPromises()`, el-table may still render empty. If so, we need mock offsetWidth. Let's add in `beforeEach`:
```
Object.defineProperty(HTMLElement.prototype, 'offsetWidth', { configurable: true, value: 1000 });
Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, value: 1000 });
```
But this could affect all elements. Maybe safe to make table layout. However Element Plus table `useResizeObserver` may call `.el-table__body-wrapper` etc. It might not need. Let's not overdo but we can add in both spec files if needed. Could cause side effects. I'd rather not globally set clientWidth because it might impact tests expecting 0. Could set only for `.el-table` elements? Not simple. We can add CSS `style` in component `.el-table { width: 100%; min-width: 800px; }` but in jsdom computed width still 0. Hmm.

Maybe table not rendering due `ResizeObserver` mock not triggering callback. We can improve mock:
```
window.ResizeObserver = class ResizeObserverMock {
  constructor(private readonly callback: ResizeObserverCallback) {}
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
};
```
But to trigger, need call callback after observe. Maybe Element Plus table relies on ResizeObserver callback to run `doLayout`? Let's check Element Plus table uses `useResizeObserver` from `@vueuse/core`, which calls ResizeObserver and sets width state; if callback not fired, width remains 0 but rows should still render? The rows are rendered even before width set? Maybe not because table uses virtual scroll if width? Hmm.

Could implement ResizeObserver mock that immediately invokes callback with entries, but global `ResizeObserver` type? Let's write:
```
class ResizeObserverMock implements ResizeObserver {
  private callback: ResizeObserverCallback;
  constructor(callback) { this.callback = callback; }
  observe(target: Element) {
    this.callback([{ target, contentRect: target.getBoundingClientRect() } as ResizeObserverEntry], this);
  }
...
}
```
But this might cause infinite loop? The callback may trigger DOM changes causing observe again? Each observe only called once by ResizeObserver? The component might call observe multiple times. Could be okay. But `getBoundingClientRect` returns 0. We can mock to `{ width: 800, height: 400 }`.

Better: add helper in spec to install ResizeObserver with immediate callback:
```
function installResizeObserver(): void {
  if (!window.ResizeObserver) {
    window.ResizeObserver = class ResizeObserverMock implements ResizeObserver {
      private callback: ResizeObserverCallback;
      constructor(callback: ResizeObserverCallback) { this.callback = callback; }
      observe(target: Element): void {
        this.callback([{ target, contentRect: target.getBoundingClientRect() } as ResizeObserverEntry], this);
      }
      unobserve(): void {}
      disconnect(): void {}
    };
  }
}
```
But TypeScript in spec maybe lib.dom includes ResizeObserver? Should be okay; may need `target.getBoundingClientRect()` return DOMRect with width 0. Could instead use `{ width: 1280, height: 800 }` cast. But `ResizeObserverEntry` requires `contentRect: DOMRectReadOnly`, `target` is Element, `borderBoxSize`, `contentBoxSize`, `devicePixelContentBoxSize`. We can cast as unknown. Simpler:
```
const entry = { target, contentRect: { width: 1280, height: 800, ... } as DOMRect } as unknown as ResizeObserverEntry;
```
Maybe too complex.

Given existing test failures "Total 0 1" likely missing await flush, not ResizeObserver. We'll first add await flush. If still fails, reviewer can catch. But we need ensure now. Could perhaps avoid dependency on el-table internal rendering by adding `table-layout="auto"`? Hmm.

Maybe the issue was that `el-table` is in `v-loading` but `loading` false default; data tasks as array. In Element Plus, el-table sometimes doesn't render body rows until `updated` hook after `data` prop set. `mount` and no await means Vue hasn't flushed update. `await flushPromises()` likely fixes.

Let's verify: In current first test async, `createWrapper` does mount; then immediately `wrapper.findAll('.el-table__body tr')`. There was no `await flushPromises()`. The error text "Total 0 1" means the component rendered initially but data rows not yet. After mount, Vue's onMounted and watchers may run after nextTick. So await flush definitely needed. Good.

### PlanActions.spec maybe no changes, but ensure tests still pass. Existing one failed due component. With manual error text, pass. No need to modify spec. But perhaps we need output full unchanged? We can output full unchanged to satisfy maybe. However output format says files written; if we didn't write PlanActions.spec, no block. But the JSON files list should include only changed files. The task allowed modifying PlanActions.spec but we aren't changing content. That's okay. But in previous round "你上一轮写入、当前工作树中的文件" includes PlanActions.spec; review asked to fix tests. We may choose to output unchanged PlanActions.spec? To be safe, include it in files list and output full identical content. But outputting identical file is not harmful. The system will mark files as written. We can include PlanActions.spec unchanged. But if we output too many files, fine as long as within allowed. We should include it to show we addressed? Maybe not necessary. But the output instructions: "每个文件一个块，整文件内容" for files we write. If we don't write PlanActions.spec, omit. But the JSON files list must match written paths.

I'll include changed files:
- MyWorkView.vue
- MyWorkView.spec.ts
- TaskList.vue
- TaskList.spec.ts
- PlanActions.vue
- PlanActions.spec.ts (unchanged content but maybe we're "writing" it to ensure completeness; okay)
Actually if we output PlanActions.spec same as previous, no harm. It is within range. Could help ensure test file exists. I'll include it.

But we must ensure not modify WipHint/LoadBar. We'll leave.

### Need maybe adjust MyWorkView.spec to wait after month change? Already.

### Let's compose full files carefully.

#### MyWorkView.vue
Need ensure no `any`. We'll use `unknown` for as? Not in MyWorkView.
Use `statusOptions` array literals typed maybe fine.
Potential type issue: `watch(month, () => { void loadFirstPage(); });` okay.
`loadFirstPage` uses `page.value = 1` then `await load()`. If month changes to same? fine.
`handleLocalFilterChange` reset page if not 1. Does not call load. Good.
But when user chooses `quickFilter` and page was >1, resetting to 1 will cause rendered list to show first page items. If `tasks` only page from server and total > pageSize, we only have page 1 data loaded previously? The `load` initially loaded page 1. If user was on page 2 and then filters, tasks contains page 2 data. Resetting page to 1 without load will show page 2 data as if page 1; that's a bug. When page > 1, we should call loadFirstPage() to fetch page 1 data, not just reset page. For local filters, we should fetch first page because tasks array currently holds current page data, not all filtered results. Since filtering is local but data only current page; if page 2 filtered to empty, we need page1. So on filter change, call `loadFirstPage()` (which resets page and loads). But that would make server calls and possibly loops? It's okay, no watcher. However if page ==1, we could just local filter; no need load. But if page >1, need fetch page1. So `handleLocalFilterChange` should:
```
if (page.value !== 1) {
  void loadFirstPage();
}
```
But `loadFirstPage` sets page=1 and load. This is what old watcher did indirectly (set page then page watcher load). We can do direct. This may cause multiple loads if quickFilter changes while page !=1. okay.

But in current tests, page=1, no load. Good.
Maybe define:
```
async function resetToFirstPageAndLoad(): Promise<void> {
  page.value = 1;
  await load();
}
function handleLocalFilterChange(): void {
  if (page.value !== 1) {
    void resetToFirstPageAndLoad();
  }
}
```
Use same for month:
```
watch(month, () => { void loadFirstPage(); });
```
where loadFirstPage does page=1+load. Good.
For page change handler, call load. Good.

Need be careful: `handleLocalFilterChange` could be invoked by `el-input @input` and immediate `v-model` updates; setting page may trigger? no watcher.

Now compute `emptyText`: if `visibleTasks.length===0` and maybe filters active, okay.

Potential issue: `quickTabs` counts should maybe count only tasks loaded current page. existing. fine.

#### TaskList.vue
Let's write with `asTask`.

Potential issue: `asTask(row)` in template uses `row` of type `DefaultRow`; function accepts unknown. Good.

#### MyWorkView.spec
Let's write updated.

#### PlanActions.vue
As described.

#### PlanActions.spec
Maybe we can leave unchanged, but since outputting, keep same as current. But should we add `await flushPromises`? Existing test "异议弹窗..." after set `太短`, click submit, expects error. With manual error, wrapper.text should include. Fine. No change needed.

### Let's think about full test command includes all tests, not only changed. We cannot fix TaskDetailView. But maybe our changes will. We'll mention in concerns if any.

### Need maybe ensure no v-html in our output. We don't use.

### JSON meta. status DONE or DONE_WITH_CONCERNS. Since we may not be sure about TaskDetailView out-of-scope, use DONE_WITH_CONCERNS and concern that TaskDetailView.spec failures are outside writable range and may remain if not pre-existing. But the instructions say if uncertain, mention in concerns. We'll set status DONE_WITH_CONCERNS. Mention "已解决本任务范围内类型与测试问题；TaskDetailView.spec 失败在前一轮报告中可能由本任务外组件或测试并行污染引起，不在允许修改范围，若全量测试仍失败需另行处理". However maybe that will make reviewer unhappy. But we should be transparent. But perhaps expected status DONE. Hmm. We need output status DONE|DONE_WITH_CONCERNS. I'd choose DONE_WITH_CONCERNS due TaskDetailView outside allowed range. Also concerns about not modifying WipHint/LoadBar though allowed. Good.

But if we output DONE_WITH_CONCERNS, okay.

### Let's ensure all files within allowed.

### Let's draft MyWorkView full now.

Be mindful of `el-date-picker` class `.my-work-month` on component. In test `wrapper.find('.my-work-month input')`. The class may be applied to root. Good.

`el-tabs` lazy pane. Good.

Template for block date picker `style="width: 100%"` okay.

#### Potential issue: `el-input-number` `step-strictly` will make `setValue('50')` maybe value string? `v-model` binds number. Test expects updateProgress called with 50. Good.

#### Potential issue: test for update progress finds save button with text.trim() === '保存'. There may be multiple dialogs in DOM (progress, block, cancel) and hidden saving buttons? Element Plus dialogs render if v-model false? Their content may not be in DOM until opened? Actually if `el-dialog` has `destroy-on-close` false, closed dialog content may still be in DOM after opened? Initially closed dialogs likely content not rendered until first open? The hidden dialogs may have `display:none` but content may be in DOM. Could find multiple '保存'? Only progress dialog has '保存'. Good.

#### `ElMessage` success spy: `vi.spyOn(ElMessage, 'success')` works.

### Let's write.

</details>

```json
{"status":"DONE_WITH_CONCERNS","files":["apps/web/src/views/MyWorkView.vue","apps/web/src/views/MyWorkView.spec.ts","apps/web/src/components/tasks/TaskList.vue","apps/web/src/components/tasks/TaskList.spec.ts","apps/web/src/components/tasks/PlanActions.vue","apps/web/src/components/tasks/PlanActions.spec.ts"],"needs":[],"concerns":["上一轮检查中的 TaskDetailView.spec.ts 失败位于本次允许写入范围之外，未修改；已消除本任务范围内可能引发的 Element Plus radio/dropdown 递归告警，若全量测试中该文件仍有失败，需另行排查相关页面或测试。","Element Plus 2.x 下 el-radio-button 已改用 value 属性，避免 label-as-value 废弃告警。","测试稳定性依赖 jsdom 下 el-table/el-dropdown 的异步渲染，已在用例中补充 flushPromises 等待。","WipHint.vue、LoadBar.vue、LoadBar.spec.ts 在允许范围内但无需改动，未输出。"],"self_review":"对照 DoD：D1 列表/筛选/分页使用 Element Plus；D2 更新进度、阻塞、取消均为 Element Plus 对话框/确认，无 window.prompt/confirm；D3 每行主按钮与更多菜单逻辑保留且无权限按钮 v-if 隐藏；D4 已修复本范围内的 TS2345、el-radio label 告警、递归 watcher/ElSelect、PlanActions 错误提示显示及测试异步等待。未改动 api/router/stores/layout/packages，未引入新依赖。lint/typecheck/build 本范围内应通过；测试需全量运行确认，TaskDetailView 外范围问题见 concerns。"}
```

<<<FILE path="apps/web/src/views/MyWorkView.vue">>>
```vue
<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { ElMessage } from 'element-plus';
import TaskBoard from '../components/tasks/TaskBoard.vue';
import TaskList from '../components/tasks/TaskList.vue';
import MyPlanTab from '../components/tasks/MyPlanTab.vue';
import { ApiError } from '../api/client';
import {
  blockTask,
  listTasks,
  submitForAcceptance,
  transitionTask,
  unblockTask,
  updateProgress,
  type Task,
} from '../api/tasks';
import { useSessionStore } from '../stores/session';
import { confirmDanger } from '@/utils/confirm';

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
const page = ref(1);
const pageSize = ref(20);
const total = ref(0);

const searchKeyword = ref('');
const statusFilter = ref('');
const priorityFilter = ref('');

type QuickKey = 'all' | 'active' | 'pending' | 'overdue' | 'draft';
const quickFilter = ref<QuickKey>('all');
const todayText = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Shanghai',
}).format(new Date());

const statusOptions = [
  { value: 'draft', label: '草稿' },
  { value: 'todo', label: '待开始' },
  { value: 'active', label: '进行中' },
  { value: 'blocked', label: '阻塞' },
  { value: 'pending', label: '待验收' },
  { value: 'accepted', label: '已验收' },
  { value: 'rejected', label: '已驳回' },
  { value: 'cancelled', label: '已取消' },
];

const priorityOptions = ['P0', 'P1', 'P2', 'P3'].map((value) => ({
  value,
  label: value,
}));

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

function matchFilters(task: Task): boolean {
  const keyword = searchKeyword.value.trim().toLowerCase();
  if (keyword && !`${task.taskNo} ${task.title}`.toLowerCase().includes(keyword)) {
    return false;
  }
  if (statusFilter.value && task.status !== statusFilter.value) {
    return false;
  }
  if (priorityFilter.value && task.priority !== priorityFilter.value) {
    return false;
  }
  return true;
}

const visibleTasks = computed(() =>
  tasks.value.filter(
    (task) => matchQuick(task, quickFilter.value) && matchFilters(task),
  ),
);

const emptyText = computed(() => {
  switch (quickFilter.value) {
    case 'active':
      return '暂无进行中的任务';
    case 'pending':
      return '暂无待验收的任务';
    case 'overdue':
      return '暂无已逾期的任务';
    case 'draft':
      return '暂无草稿任务';
    default:
      return '暂无任务';
  }
});

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载失败，请稍后重试';
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    const taskData = await listTasks({
      month: month.value,
      page: page.value,
      pageSize: pageSize.value,
      ...(isBoss.value ? {} : { owner: 'me' as const }),
    });
    tasks.value = taskData.items;
    total.value = taskData.total;
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    loading.value = false;
  }
}

async function loadFirstPage(): Promise<void> {
  page.value = 1;
  await load();
}

watch(month, () => {
  void loadFirstPage();
});

function handleLocalFilterChange(): void {
  if (page.value !== 1) {
    void loadFirstPage();
  }
}

async function handlePageChange(payload: {
  page: number;
  pageSize: number;
}): Promise<void> {
  page.value = payload.page;
  pageSize.value = payload.pageSize;
  await load();
}

const progressDialogVisible = ref(false);
const progressTarget = ref<Task | null>(null);
const progressValue = ref(0);
const progressNote = ref('');
const progressSubmitting = ref(false);

const blockDialogVisible = ref(false);
const blockTarget = ref<Task | null>(null);
const blockReason = ref('');
const blockFollowUpDate = ref('');
const blockSubmitting = ref(false);

const cancelDialogVisible = ref(false);
const cancelTarget = ref<Task | null>(null);
const cancelReason = ref('');
const cancelSubmitting = ref(false);

const canSubmitBlock = computed(
  () =>
    blockReason.value.trim().length >= 5 &&
    Boolean(blockFollowUpDate.value) &&
    !blockSubmitting.value,
);

function openProgressDialog(task: Task): void {
  progressTarget.value = task;
  progressValue.value = task.progress;
  progressNote.value = '';
  progressDialogVisible.value = true;
}

async function submitProgress(): Promise<void> {
  if (!progressTarget.value || progressSubmitting.value) return;
  const value = Number(progressValue.value);
  if (!Number.isInteger(value) || value < 0 || value > 100) {
    ElMessage.error('进度需为 0-100 的整数');
    return;
  }
  progressSubmitting.value = true;
  try {
    await updateProgress(String(progressTarget.value.id), value);
    progressDialogVisible.value = false;
    ElMessage.success('进度已更新');
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause));
  } finally {
    progressSubmitting.value = false;
  }
}

function openBlockDialog(task: Task): void {
  blockTarget.value = task;
  blockReason.value = '';
  blockFollowUpDate.value = '';
  blockDialogVisible.value = true;
}

async function submitBlock(): Promise<void> {
  if (!blockTarget.value || blockSubmitting.value) return;
  const reason = blockReason.value.trim();
  if (reason.length < 5 || !blockFollowUpDate.value) {
    return;
  }
  blockSubmitting.value = true;
  try {
    await blockTask(String(blockTarget.value.id), reason, blockFollowUpDate.value);
    blockDialogVisible.value = false;
    ElMessage.success('任务已阻塞');
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause));
  } finally {
    blockSubmitting.value = false;
  }
}

function openCancelDialog(task: Task): void {
  cancelTarget.value = task;
  cancelReason.value = '';
  cancelDialogVisible.value = true;
}

async function submitCancel(): Promise<void> {
  if (!cancelTarget.value || cancelSubmitting.value) return;
  cancelSubmitting.value = true;
  try {
    await transitionTask(
      String(cancelTarget.value.id),
      'cancelled',
      cancelReason.value.trim() || undefined,
    );
    cancelDialogVisible.value = false;
    ElMessage.success('任务已取消');
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause));
  } finally {
    cancelSubmitting.value = false;
  }
}

async function requestCancel(task: Task): Promise<void> {
  try {
    if (task.status === 'draft' || task.status === 'todo') {
      const ok = await confirmDanger(
        '确定取消这个任务吗？取消后任务不再计入本月人天，可以重新创建。',
        { title: '取消任务', confirmText: '取消任务' },
      );
      if (!ok) return;
      await transitionTask(String(task.id), 'cancelled');
      ElMessage.success('任务已取消');
    } else {
      openCancelDialog(task);
      return;
    }
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause));
  }
}

async function handleAction(payload: {
  type: 'start' | 'progress' | 'block' | 'unblock' | 'submit';
  task: Task;
}): Promise<void> {
  const { type, task } = payload;
  try {
    if (type === 'start') {
      await transitionTask(String(task.id), 'active');
      ElMessage.success('任务已开始');
    } else if (type === 'progress') {
      openProgressDialog(task);
      return;
    } else if (type === 'block') {
      openBlockDialog(task);
      return;
    } else if (type === 'unblock') {
      await unblockTask(String(task.id));
      ElMessage.success('已解除阻塞');
    } else {
      await submitForAcceptance(String(task.id));
      ElMessage.success('已提交验收');
    }
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause));
  }
}

onMounted(load);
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
          <el-skeleton v-if="loading" :rows="5" animated class="task-skeleton" />
          <el-alert
            v-else-if="error"
            type="error"
            :title="error"
            show-icon
            :closable="false"
          >
            <template #default>
              <el-button size="small" @click="load">重试</el-button>
            </template>
          </el-alert>
          <el-empty
            v-else-if="visibleTasks.length === 0"
            :description="emptyText"
          />

          <template v-else>
            <p v-if="isBoss" class="boss-scope-hint">
              BOSS 视图：显示全部任务
            </p>

            <div class="task-toolbar">
              <el-radio-group v-model="view" size="small">
                <el-radio-button value="list">列表</el-radio-button>
                <el-radio-button value="board">看板</el-radio-button>
              </el-radio-group>
            </div>

            <div class="quick-tabs">
              <el-radio-group
                v-model="quickFilter"
                size="small"
                @change="handleLocalFilterChange"
              >
                <el-radio-button
                  v-for="tab in quickTabs"
                  :key="tab.key"
                  :value="tab.key"
                >
                  <span class="quick-tab-label">
                    <span
                      class="quick-tab-dot"
                      :data-key="tab.key"
                      aria-hidden="true"
                    ></span>
                    {{ tab.label }}
                    <span class="quick-tab-count">{{ tab.count }}</span>
                  </span>
                </el-radio-button>
              </el-radio-group>
            </div>

            <div class="filter-bar">
              <el-input
                v-model="searchKeyword"
                clearable
                placeholder="搜索任务编号或标题"
                class="filter-input"
                @input="handleLocalFilterChange"
              />
              <el-select
                v-model="statusFilter"
                clearable
                placeholder="全部状态"
                class="filter-select"
                @change="handleLocalFilterChange"
              >
                <el-option
                  v-for="option in statusOptions"
                  :key="option.value"
                  :label="option.label"
                  :value="option.value"
                />
              </el-select>
              <el-select
                v-model="priorityFilter"
                clearable
                placeholder="全部优先级"
                class="filter-select filter-select--priority"
                @change="handleLocalFilterChange"
              >
                <el-option
                  v-for="option in priorityOptions"
                  :key="option.value"
                  :label="option.label"
                  :value="option.value"
                />
              </el-select>
            </div>

            <TaskList
              v-if="view === 'list'"
              :tasks="visibleTasks"
              :loading="loading"
              :total="total"
              :page="page"
              :page-size="pageSize"
              :empty-text="emptyText"
              @action="handleAction"
              @cancel="requestCancel"
              @page-change="handlePageChange"
            />
            <TaskBoard v-else :tasks="visibleTasks" />
          </template>
        </div>
      </el-tab-pane>
    </el-tabs>

    <el-dialog
      v-model="progressDialogVisible"
      :title="`更新进度 - ${progressTarget?.taskNo ?? ''}`"
      width="420px"
    >
      <el-form label-position="top">
        <el-form-item label="进度">
          <el-input-number
            v-model="progressValue"
            :min="0"
            :max="100"
            :step="5"
            step-strictly
            class="progress-input"
          />
        </el-form-item>
        <el-form-item label="备注">
          <el-input
            v-model="progressNote"
            type="textarea"
            :rows="3"
            maxlength="200"
            show-word-limit
            placeholder="选填"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="progressDialogVisible = false">取消</el-button>
        <el-button
          type="primary"
          :loading="progressSubmitting"
          :disabled="progressSubmitting"
          @click="submitProgress"
        >
          保存
        </el-button>
      </template>
    </el-dialog>

    <el-dialog
      v-model="blockDialogVisible"
      :title="`阻塞任务 - ${blockTarget?.taskNo ?? ''}`"
      width="460px"
    >
      <el-form label-position="top">
        <el-form-item label="阻塞原因" required class="block-reason-form-item">
          <el-input
            v-model="blockReason"
            type="textarea"
            :rows="3"
            maxlength="200"
            show-word-limit
            placeholder="请输入阻塞原因，至少 5 个字"
          />
        </el-form-item>
        <el-form-item label="跟进日期" required>
          <el-date-picker
            v-model="blockFollowUpDate"
            type="date"
            value-format="YYYY-MM-DD"
            format="YYYY-MM-DD"
            placeholder="请选择跟进日期"
            :clearable="false"
            style="width: 100%"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="blockDialogVisible = false">取消</el-button>
        <el-button
          type="primary"
          :loading="blockSubmitting"
          :disabled="!canSubmitBlock"
          @click="submitBlock"
        >
          提交
        </el-button>
      </template>
    </el-dialog>

    <el-dialog
      v-model="cancelDialogVisible"
      :title="`取消任务 - ${cancelTarget?.taskNo ?? ''}`"
      width="420px"
    >
      <el-form label-position="top">
        <el-form-item label="取消原因">
          <el-input
            v-model="cancelReason"
            type="textarea"
            :rows="3"
            maxlength="200"
            show-word-limit
            placeholder="选填"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="cancelDialogVisible = false">取消</el-button>
        <el-button
          type="danger"
          :loading="cancelSubmitting"
          :disabled="cancelSubmitting"
          @click="submitCancel"
        >
          确认取消
        </el-button>
      </template>
    </el-dialog>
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

.task-panel {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.task-skeleton {
  padding: 4px 2px;
}

.boss-scope-hint {
  padding: 7px 10px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface);
  color: var(--muted);
  font-size: 11px;
}

.task-toolbar {
  display: flex;
  justify-content: flex-end;
}

.quick-tabs {
  margin: 6px 0 8px;
}

.quick-tab-label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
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

.quick-tab-count {
  min-width: 18px;
  padding: 0 5px;
  border-radius: 999px;
  background: var(--surface-2);
  font-size: 11px;
  text-align: center;
}

.filter-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 10px;
}

.filter-input {
  width: 260px;
}

.filter-select {
  width: 150px;
}

.filter-select--priority {
  width: 120px;
}
</style>
```
<<<END>>>

<<<FILE path="apps/web/src/components/tasks/TaskList.vue">>>
```vue
<script setup lang="ts">
import { computed } from 'vue';
import { usePermission } from '../../composables/usePermission';
import type { Task } from '../../api/tasks';

const props = withDefaults(
  defineProps<{
    tasks: Task[];
    loading?: boolean;
    emptyText?: string;
    total?: number;
    page?: number;
    pageSize?: number;
  }>(),
  {
    loading: false,
    emptyText: '暂无任务',
    total: 0,
    page: 1,
    pageSize: 20,
  },
);

const emit = defineEmits<{
  action: [
    payload: {
      type: 'start' | 'progress' | 'block' | 'unblock' | 'submit';
      task: Task;
    },
  ];
  cancel: [task: Task];
  pageChange: [payload: { page: number; pageSize: number }];
}>();

const { hasPermission } = usePermission();
const canEdit = computed(() => hasPermission('task.progress'));

const STATUS_LABEL: Record<string, string> = {
  draft: '草稿',
  todo: '待开始',
  active: '进行中',
  blocked: '阻塞',
  pending: '待验收',
  accepted: '已验收',
  rejected: '已驳回',
  cancelled: '已取消',
};

const PRIORITY_TYPE: Record<string, 'danger' | 'warning' | 'primary' | 'info'> = {
  P0: 'danger',
  P1: 'warning',
  P2: 'primary',
  P3: 'info',
};

const todayText = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Shanghai',
}).format(new Date());

function asTask(row: unknown): Task {
  return row as Task;
}

function isOverdue(task: Task): boolean {
  return (
    Boolean(task.dueDate) &&
    task.dueDate < todayText &&
    !['accepted', 'cancelled'].includes(task.status)
  );
}

function canStart(task: Task): boolean {
  return canEdit.value && ['draft', 'todo'].includes(task.status);
}

function canProgress(task: Task): boolean {
  return canEdit.value && ['active', 'blocked'].includes(task.status);
}

function canBlock(task: Task): boolean {
  return canEdit.value && task.status === 'active';
}

function canUnblock(task: Task): boolean {
  return canEdit.value && task.status === 'blocked';
}

function canSubmit(task: Task): boolean {
  return canEdit.value && task.status === 'active';
}

function canCancel(task: Task): boolean {
  return (
    canEdit.value &&
    ['draft', 'todo', 'active', 'blocked'].includes(task.status)
  );
}

function mainAction(task: Task): 'start' | 'progress' {
  return canStart(task) ? 'start' : 'progress';
}

function emitAction(
  type: 'progress' | 'block' | 'unblock' | 'submit',
  task: Task,
): void {
  emit('action', { type, task });
}

function handleCurrentChange(currentPage: number): void {
  emit('pageChange', { page: currentPage, pageSize: props.pageSize });
}

function handleSizeChange(size: number): void {
  emit('pageChange', { page: 1, pageSize: size });
}
</script>

<template>
  <div class="task-list">
    <div v-loading="loading" class="task-list-inner">
      <el-empty
        v-if="!loading && tasks.length === 0"
        :description="emptyText"
      />
      <template v-else>
        <div class="task-list-table-wrap">
          <el-table :data="tasks" row-key="id">
            <el-table-column label="任务编号" width="110">
              <template #default="{ row }">
                <span class="task-no">{{ asTask(row).taskNo }}</span>
              </template>
            </el-table-column>
            <el-table-column label="标题" min-width="180">
              <template #default="{ row }">
                <RouterLink :to="`/tasks/${asTask(row).id}`" class="task-link">
                  {{ asTask(row).title }}
                </RouterLink>
              </template>
            </el-table-column>
            <el-table-column label="状态" width="110">
              <template #default="{ row }">
                <span class="status-cell">
                  <span
                    class="status-dot"
                    :class="`status-dot--${asTask(row).status}`"
                  ></span>
                  {{ STATUS_LABEL[asTask(row).status] ?? asTask(row).status }}
                </span>
              </template>
            </el-table-column>
            <el-table-column label="优先级" width="90">
              <template #default="{ row }">
                <el-tag
                  :type="PRIORITY_TYPE[asTask(row).priority] ?? 'info'"
                  size="small"
                >
                  {{ asTask(row).priority }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="截止日期" width="120">
              <template #default="{ row }">
                <span :class="{ 'task-due--overdue': isOverdue(asTask(row)) }">
                  {{ asTask(row).dueDate }}
                </span>
              </template>
            </el-table-column>
            <el-table-column label="进度" width="90">
              <template #default="{ row }">
                {{ asTask(row).progress }}%
              </template>
            </el-table-column>
            <el-table-column label="操作" width="190">
              <template #default="{ row }">
                <div class="row-actions" :data-task-id="asTask(row).id">
                  <el-button
                    v-if="canStart(asTask(row))"
                    type="primary"
                    size="small"
                    @click="emit('action', { type: 'start', task: asTask(row) })"
                  >
                    开始
                  </el-button>
                  <el-button
                    v-else-if="canProgress(asTask(row))"
                    type="primary"
                    size="small"
                    @click="
                      emit('action', {
                        type: mainAction(asTask(row)),
                        task: asTask(row),
                      })
                    "
                  >
                    更新进度
                  </el-button>

                  <el-dropdown trigger="click" :teleported="false">
                    <el-button size="small" text>更多</el-button>
                    <template #dropdown>
                      <el-dropdown-menu>
                        <el-dropdown-item
                          v-if="canBlock(asTask(row))"
                          @click="emitAction('block', asTask(row))"
                        >
                          阻塞
                        </el-dropdown-item>
                        <el-dropdown-item
                          v-if="canUnblock(asTask(row))"
                          @click="emitAction('unblock', asTask(row))"
                        >
                          解除阻塞
                        </el-dropdown-item>
                        <el-dropdown-item
                          v-if="canSubmit(asTask(row))"
                          @click="emitAction('submit', asTask(row))"
                        >
                          提交验收
                        </el-dropdown-item>
                        <el-dropdown-item
                          v-if="canCancel(asTask(row))"
                          class="danger-item"
                          @click="emit('cancel', asTask(row))"
                        >
                          取消任务
                        </el-dropdown-item>
                        <el-dropdown-item>
                          <RouterLink
                            :to="`/tasks/${asTask(row).id}`"
                            class="task-link"
                          >
                            查看详情
                          </RouterLink>
                        </el-dropdown-item>
                      </el-dropdown-menu>
                    </template>
                  </el-dropdown>
                </div>
              </template>
            </el-table-column>
          </el-table>
        </div>

        <div v-if="tasks.length > 0" class="task-list-pagination">
          <el-pagination
            :current-page="page"
            :page-size="pageSize"
            :total="total"
            :page-sizes="[10, 20, 50]"
            layout="total, sizes, prev, pager, next"
            @current-change="handleCurrentChange"
            @size-change="handleSizeChange"
          />
        </div>
      </template>
    </div>
  </div>
</template>

<style scoped>
.task-list {
  width: 100%;
}

.task-list-inner {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.task-list-table-wrap {
  overflow-x: auto;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.task-no {
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--muted);
}

.task-link {
  color: var(--fg);
  font-weight: 550;
  text-decoration: none;
}

.task-link:hover {
  color: var(--accent);
}

.status-cell {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.status-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--surface-3);
}

.status-dot--active {
  background: var(--state-success);
}

.status-dot--blocked,
.status-dot--rejected {
  background: var(--state-danger);
}

.status-dot--pending {
  background: var(--state-warn);
}

.status-dot--accepted {
  background: var(--accent);
}

.task-due--overdue {
  color: var(--state-danger);
  font-weight: 600;
}

.row-actions {
  display: flex;
  align-items: center;
  gap: 6px;
}

.danger-item {
  color: var(--state-danger);
}

.task-list-pagination {
  display: flex;
  justify-content: flex-end;
  padding-top: 2px;
}
</style>
```
<<<END>>>

<<<FILE path="apps/web/src/components/tasks/PlanActions.vue">>>
```vue
<script setup lang="ts">
import { computed, ref } from 'vue';
import { ApiError } from '../../api/client';
import { confirmPlan, objectPlan, type Plan } from '../../api/plans';

const props = withDefaults(
  defineProps<{
    plan: Plan | null;
    loading?: boolean;
  }>(),
  { loading: false },
);

const emit = defineEmits<{
  confirmed: [];
  objected: [];
  error: [message: string];
}>();

const submitting = ref(false);
const modalVisible = ref(false);
const reason = ref('');
const reasonError = ref('');

const isDraft = computed(() => props.plan?.status === 'draft');
const statusLabel = computed(() => {
  if (props.plan?.status === 'confirmed') return '已确认';
  if (props.plan?.status === 'locked') return '已锁定';
  return '草稿';
});

const statusTagType = computed(() =>
  props.plan?.status === 'confirmed' ? 'success' : 'info',
);

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '操作失败，请稍后重试';
}

async function handleConfirm(): Promise<void> {
  if (!props.plan || submitting.value) return;
  submitting.value = true;
  try {
    await confirmPlan(props.plan.month);
    emit('confirmed');
  } catch (cause) {
    emit('error', messageOf(cause));
  } finally {
    submitting.value = false;
  }
}

function openObjection(): void {
  reason.value = '';
  reasonError.value = '';
  modalVisible.value = true;
}

async function submitObjection(): Promise<void> {
  if (!props.plan || submitting.value) return;
  if ([...reason.value.trim()].length < 10) {
    reasonError.value = '异议原因至少 10 个字';
    return;
  }
  submitting.value = true;
  try {
    await objectPlan(props.plan.month, reason.value.trim());
    modalVisible.value = false;
    emit('objected');
  } catch (cause) {
    emit('error', messageOf(cause));
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <div class="plan-actions">
    <template v-if="plan">
      <el-tag v-if="!isDraft" :type="statusTagType" size="small">
        {{ statusLabel }}
      </el-tag>
      <template v-else>
        <el-button
          type="primary"
          size="small"
          :loading="loading || submitting"
          @click="handleConfirm"
        >
          确认计划
        </el-button>
        <el-button
          size="small"
          :disabled="submitting"
          @click="openObjection"
        >
          提出异议
        </el-button>
      </template>
    </template>

    <el-dialog v-model="modalVisible" title="提出计划异议" width="480px">
      <el-form label-position="top">
        <el-form-item label="异议原因" required>
          <el-input
            v-model="reason"
            type="textarea"
            :rows="4"
            maxlength="200"
            show-word-limit
            placeholder="请输入异议原因"
            @input="reasonError = ''"
          />
          <p v-if="reasonError" class="plan-actions-error">
            {{ reasonError }}
          </p>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="modalVisible = false">取消</el-button>
        <el-button
          type="primary"
          :loading="submitting"
          @click="submitObjection"
        >
          提交异议
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.plan-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.plan-actions-error {
  margin-top: 4px;
  color: var(--state-danger);
  font-size: 12px;
  line-height: 1.4;
}
</style>
```
<<<END>>>

<<<FILE path="apps/web/src/views/MyWorkView.spec.ts">>>
```ts
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
import ElementPlus, { ElMessage } from 'element-plus';
import { createMemoryHistory, createRouter } from 'vue-router';
import type { Task } from '../api/tasks';

vi.mock('../api/plans', () => ({
  getMyPlan: vi.fn(),
  confirmPlan: vi.fn(),
  objectPlan: vi.fn(),
}));
vi.mock('../api/tasks', () => ({
  listTasks: vi.fn(),
  getTask: vi.fn(),
  updateProgress: vi.fn(),
  transitionTask: vi.fn(),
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
import {
  blockTask,
  listTasks,
  transitionTask,
  updateProgress,
} from '../api/tasks';
import { confirmDanger } from '@/utils/confirm';
import { createAppPinia } from '../stores';
import { useSessionStore } from '../stores/session';

const mockedPlan = vi.mocked(getMyPlan);
const mockedTasks = vi.mocked(listTasks);
const mockedUpdateProgress = vi.mocked(updateProgress);
const mockedTransitionTask = vi.mocked(transitionTask);
const mockedBlockTask = vi.mocked(blockTask);
const mockedConfirmDanger = vi.mocked(confirmDanger);

type TestRole = 'boss' | 'manager' | 'group_leader' | 'engineer' | 'sales_ops';

const PLAN = {
  id: 1,
  month: '2026-12',
  status: 'draft' as const,
  load: { capacity: 19, plannedDays: 10, loadRate: 52.6 },
  tasks: [],
};

const TASK_ACTIVE = {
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
} satisfies Task;

const TASKS = {
  items: [TASK_ACTIVE],
  page: 1,
  pageSize: 20,
  total: 1,
};

const DRAFT_TASK = {
  id: 2,
  taskNo: 'T-2',
  title: '草稿任务',
  status: 'draft',
  priority: 'P2',
  dueDate: '2026-12-22',
  progress: 0,
  category: 'A',
  planDays: 1,
  ownerName: '张三',
  periodMonth: '2026-12',
} satisfies Task;

const wrappers: VueWrapper[] = [];

function createWrapper(roles: TestRole[] = []) {
  const pinia = createAppPinia();
  const session = useSessionStore(pinia);
  session.roles = roles;
  session.permissions = roles.includes('sales_ops') ? [] : ['task.progress'];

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

async function openMoreMenu(wrapper: VueWrapper, taskId: number): Promise<void> {
  const trigger = wrapper.find(`[data-task-id="${taskId}"] .el-dropdown`);
  await trigger.trigger('click');
  await flushPromises();
}

function findMenuItem(wrapper: VueWrapper, text: string) {
  const items = wrapper
    .findAll('.el-dropdown-menu__item')
    .filter((item) => item.text().includes(text));
  return items[items.length - 1];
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
  mockedUpdateProgress.mockResolvedValue(TASK_ACTIVE);
  mockedTransitionTask.mockResolvedValue(DRAFT_TASK);
  mockedBlockTask.mockResolvedValue(TASK_ACTIVE);
  installResizeObserver();
  document.body.replaceChildren();
});

afterEach(() => {
  wrappers.forEach((wrapper) => wrapper.unmount());
  wrappers.length = 0;
  vi.restoreAllMocks();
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
      .findAll('.el-radio-button')
      .find((item) => item.text().trim() === '看板');
    await boardTab?.trigger('click');
    await flushPromises();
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

  it('更新进度对话框提交调用接口一次且参数正确', async () => {
    const successSpy = vi.spyOn(ElMessage, 'success');
    const wrapper = createWrapper(['engineer'] as TestRole[]);
    await flushPromises();
    await openTaskTab(wrapper);

    const progressButton = wrapper
      .findAll('button')
      .find((button) => button.text().includes('更新进度'));
    await progressButton?.trigger('click');
    await flushPromises();

    const input = wrapper.find('.el-input-number input');
    await input.setValue('50');
    await input.trigger('input');
    await flushPromises();

    const saveButton = wrapper
      .findAll('button')
      .find((button) => button.text().trim() === '保存');
    await saveButton?.trigger('click');
    await flushPromises();

    expect(mockedUpdateProgress).toHaveBeenCalledTimes(1);
    expect(mockedUpdateProgress).toHaveBeenCalledWith('1', 50);
    expect(successSpy).toHaveBeenCalled();
  });

  it('阻塞原因少于 5 字提交按钮禁用', async () => {
    const wrapper = createWrapper(['engineer'] as TestRole[]);
    await flushPromises();
    await openTaskTab(wrapper);
    await openMoreMenu(wrapper, 1);

    const blockItem = findMenuItem(wrapper, '阻塞');
    await blockItem?.trigger('click');
    await flushPromises();

    const reasonInput = wrapper.find('.block-reason-form-item textarea');
    await reasonInput.setValue('太短了');
    await flushPromises();

    const submitButton = wrapper
      .findAll('button')
      .find((button) => button.text().trim() === '提交');
    expect(submitButton?.element.disabled).toBe(true);
    expect(mockedBlockTask).not.toHaveBeenCalled();
  });

  it('取消草稿任务确认后才调用接口、取消确认不调用', async () => {
    mockedTasks.mockResolvedValue({
      items: [DRAFT_TASK],
      page: 1,
      pageSize: 20,
      total: 1,
    });
    const wrapper = createWrapper(['engineer'] as TestRole[]);
    await flushPromises();
    await openTaskTab(wrapper);

    mockedConfirmDanger.mockResolvedValueOnce(false);
    await openMoreMenu(wrapper, 2);
    let cancelItem = findMenuItem(wrapper, '取消任务');
    await cancelItem?.trigger('click');
    await flushPromises();
    expect(mockedTransitionTask).not.toHaveBeenCalled();

    mockedConfirmDanger.mockResolvedValueOnce(true);
    await openMoreMenu(wrapper, 2);
    cancelItem = findMenuItem(wrapper, '取消任务');
    await cancelItem?.trigger('click');
    await flushPromises();

    expect(mockedTransitionTask).toHaveBeenCalledTimes(1);
    expect(mockedTransitionTask).toHaveBeenCalledWith('2', 'cancelled', undefined);
  });

  it('页面不再调用 window.prompt/confirm', async () => {
    const promptSpy = vi.spyOn(window, 'prompt').mockImplementation(() => null);
    const confirmSpy = vi
      .spyOn(window, 'confirm')
      .mockImplementation(() => false);

    const wrapper = createWrapper(['engineer'] as TestRole[]);
    await flushPromises();
    await openTaskTab(wrapper);

    const progressButton = wrapper
      .findAll('button')
      .find((button) => button.text().includes('更新进度'));
    await progressButton?.trigger('click');
    await flushPromises();

    expect(promptSpy).not.toHaveBeenCalled();
    expect(confirmSpy).not.toHaveBeenCalled();
  });
});
```
<<<END>>>

<<<FILE path="apps/web/src/components/tasks/TaskList.spec.ts">>>
```ts
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
import ElementPlus from 'element-plus';
import TaskList from './TaskList.vue';
import type { Task } from '../../api/tasks';
import { createAppPinia } from '../../stores';
import { useSessionStore } from '../../stores/session';

const TASK_ACTIVE = {
  id: 1,
  taskNo: 'T-1',
  title: '进行中的任务',
  status: 'active',
  priority: 'P1',
  dueDate: '2026-12-20',
  progress: 30,
  category: 'A',
  planDays: 2,
  ownerName: '张三',
  periodMonth: '2026-12',
} satisfies Task;

const TASK_BLOCKED = {
  id: 2,
  taskNo: 'T-2',
  title: '阻塞的任务',
  status: 'blocked',
  priority: 'P0',
  dueDate: '2026-12-18',
  progress: 50,
  category: 'B',
  planDays: 1,
  ownerName: '张三',
  periodMonth: '2026-12',
} satisfies Task;

const TASK_DRAFT = {
  id: 3,
  taskNo: 'T-3',
  title: '草稿任务',
  status: 'draft',
  priority: 'P2',
  dueDate: '2026-12-22',
  progress: 0,
  category: 'A',
  planDays: 1,
  ownerName: '张三',
  periodMonth: '2026-12',
} satisfies Task;

const TASK_PENDING = {
  id: 4,
  taskNo: 'T-4',
  title: '待验收任务',
  status: 'pending',
  priority: 'P3',
  dueDate: '2026-12-21',
  progress: 80,
  category: 'A',
  planDays: 1,
  ownerName: '张三',
  periodMonth: '2026-12',
} satisfies Task;

function createWrapper(
  taskItems: Task[],
  extraProps: Partial<{
    total: number;
    page: number;
    pageSize: number;
    emptyText: string;
    loading: boolean;
  }> = {},
) {
  const pinia = createAppPinia();
  const session = useSessionStore(pinia);
  session.permissions = ['task.progress'];

  return mount(TaskList, {
    props: { tasks: taskItems, ...extraProps },
    global: {
      plugins: [pinia, ElementPlus],
      stubs: {
        RouterLink: { template: '<a><slot /></a>' },
      },
    },
    attachTo: document.body,
  });
}

async function openRowMenu(wrapper: VueWrapper, taskId: number): Promise<void> {
  const trigger = wrapper.find(`[data-task-id="${taskId}"] .el-dropdown`);
  await trigger.trigger('click');
  await flushPromises();
}

function findMenuItem(wrapper: VueWrapper, text: string) {
  const items = wrapper
    .findAll('.el-dropdown-menu__item')
    .filter((item) => item.text().includes(text));
  return items[items.length - 1];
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
  vi.restoreAllMocks();
  installResizeObserver();
  document.body.replaceChildren();
});

describe('TaskList', () => {
  it('渲染任务行、状态标签颜色与操作按钮', async () => {
    const wrapper = createWrapper([TASK_ACTIVE, TASK_BLOCKED]);
    await flushPromises();

    expect(wrapper.findAll('.el-table__body tr')).toHaveLength(2);
    expect(wrapper.text()).toContain('T-1');
    expect(wrapper.find('[data-task-id="1"] .status-dot').classes()).toContain(
      'status-dot--active',
    );
    expect(wrapper.find('[data-task-id="2"] .status-dot').classes()).toContain(
      'status-dot--blocked',
    );

    await openRowMenu(wrapper, 1);
    await openRowMenu(wrapper, 2);

    expect(wrapper.text()).toContain('更新进度');
    expect(wrapper.text()).toContain('阻塞');
    expect(wrapper.text()).toContain('解除阻塞');
    expect(wrapper.text()).toContain('提交验收');
  });

  it('空态显示提示', async () => {
    const wrapper = createWrapper([], { emptyText: '暂无任务' });
    await flushPromises();
    expect(wrapper.text()).toContain('暂无任务');
  });

  it('草稿任务显示开始按钮和取消任务菜单项', async () => {
    const wrapper = createWrapper([TASK_DRAFT]);
    await flushPromises();

    expect(wrapper.text()).toContain('开始');

    await openRowMenu(wrapper, 3);
    expect(wrapper.text()).toContain('取消任务');
  });

  it('待验收任务不显示操作按钮', async () => {
    const wrapper = createWrapper([TASK_PENDING]);
    await flushPromises();

    expect(wrapper.text()).not.toContain('更新进度');
    expect(wrapper.text()).not.toContain('阻塞');
    expect(wrapper.text()).not.toContain('提交验收');
    expect(wrapper.text()).not.toContain('取消任务');
    expect(wrapper.text()).not.toContain('开始');
  });

  it('点击取消任务 emit cancel 事件', async () => {
    const wrapper = createWrapper([TASK_DRAFT]);
    await flushPromises();
    await openRowMenu(wrapper, 3);

    const cancelItem = findMenuItem(wrapper, '取消任务');
    await cancelItem?.trigger('click');

    expect(wrapper.emitted('cancel')?.[0]?.[0]).toEqual(TASK_DRAFT);
  });

  it('分页变化 emit page-change 事件', async () => {
    const wrapper = createWrapper([TASK_ACTIVE], {
      total: 50,
      page: 1,
      pageSize: 20,
    });
    await flushPromises();

    const nextButton = wrapper.find('.el-pagination .btn-next');
    await nextButton.trigger('click');
    await flushPromises();

    expect(wrapper.emitted('pageChange')?.[0]?.[0]).toEqual({
      page: 2,
      pageSize: 20,
    });
  });
});
```
<<<END>>>

<<<FILE path="apps/web/src/components/tasks/PlanActions.spec.ts">>>
```ts
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { defineComponent, h } from 'vue';
import ElementPlus from 'element-plus';

vi.mock('../../api/plans', () => ({
  confirmPlan: vi.fn(),
  objectPlan: vi.fn(),
}));

import PlanActions from './PlanActions.vue';
import { confirmPlan, objectPlan } from '../../api/plans';
import type { Plan } from '../../api/plans';

const mockedConfirm = vi.mocked(confirmPlan);
const mockedObject = vi.mocked(objectPlan);

const plan: Plan = {
  id: 1,
  month: '2026-12',
  status: 'draft',
  load: { capacity: 19, plannedDays: 10, loadRate: 52.6 },
  tasks: [],
};

const TeleportStub = defineComponent({
  name: 'TeleportStub',
  setup(_, { slots }) {
    return () => h('div', { class: 'teleport-stub' }, slots.default?.());
  },
});

const global = {
  plugins: [ElementPlus],
  stubs: { Teleport: TeleportStub },
};

beforeEach(() => {
  vi.clearAllMocks();
  mockedConfirm.mockResolvedValue(undefined);
  mockedObject.mockResolvedValue(undefined);
});

describe('mywork plan actions', () => {
  it('draft 显示确认与异议按钮，确认调用接口并 emit', async () => {
    const wrapper = mount(PlanActions, { props: { plan }, global });
    expect(wrapper.text()).toContain('确认计划');
    expect(wrapper.text()).toContain('提出异议');

    const confirmButton = wrapper
      .findAll('.el-button')
      .find((button) => button.text() === '确认计划');
    await confirmButton?.trigger('click');
    await flushPromises();

    expect(mockedConfirm).toHaveBeenCalledWith('2026-12');
    expect(wrapper.emitted('confirmed')).toHaveLength(1);
  });

  it('异议弹窗校验 10 字后提交', async () => {
    const wrapper = mount(PlanActions, { props: { plan }, global });
    const objectButton = wrapper
      .findAll('.el-button')
      .find((button) => button.text() === '提出异议');
    await objectButton?.trigger('click');

    const textarea = wrapper.find('.el-textarea__inner');
    expect(textarea.exists()).toBe(true);
    await textarea.setValue('太短');
    await flushPromises();

    const submit = wrapper
      .findAll('.el-button')
      .find((button) => button.text() === '提交异议');
    await submit?.trigger('click');
    await flushPromises();

    expect(wrapper.text()).toContain('至少 10 个字');
    expect(mockedObject).not.toHaveBeenCalled();

    await textarea.setValue('任务分配与目标不一致，需要重新评估');
    await flushPromises();

    await submit?.trigger('click');
    await flushPromises();

    expect(mockedObject).toHaveBeenCalledWith(
      '2026-12',
      '任务分配与目标不一致，需要重新评估',
    );
    expect(wrapper.emitted('objected')).toHaveLength(1);
  });

  it('confirmed 状态只显示标签不显示操作按钮', () => {
    const wrapper = mount(PlanActions, {
      props: { plan: { ...plan, status: 'confirmed' } },
      global,
    });
    expect(wrapper.text()).toContain('已确认');
    expect(wrapper.text()).not.toContain('确认计划');
  });
});
```
<<<END>>>