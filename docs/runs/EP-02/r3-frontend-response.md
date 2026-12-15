# EP-02 第 3 轮 frontend 原始回复（2026-12-15 21:49:12 北京时间）

<details><summary>思考过程</summary>

We need address review. We are to output only allowed files. Need fix failing tests. We have current files. Need understand errors.

We cannot read other files except given. Need ensure changes to MyWorkView.vue and TaskList.vue specs solve. TaskList spec failing `.status-dot` empty. MyWorkView recursive updates. TaskDetailView failures maybe due global ElementPlus recursive? But TaskDetailView not writable. The errors "Maximum recursive updates exceeded in component <ElSelect>" likely from MyWorkView spec. But TaskDetailView also errors in tests maybe due shared ElementPlus side effects? Let's inspect.

We cannot modify TaskDetailView. Need ensure our allowed files don't cause TaskDetailView failures. The previous test failures in TaskDetailView might have been caused by global test pollution? Actually separate spec files run with Vitest. Changes to MyWorkView not imported in TaskDetailView. ElSelect recursive may be from MyWorkView only. TaskDetailView failures:
- pending 负责人无证据表单且无开始 expected not to contain '提交证据'
- 草稿任务点击优先级可行内编辑并调用 PATCH
Could be preexisting? But reviewer says caused by our changes maybe via global? Hmm TaskDetailView isn't allowed, so we can't adjust. We can only reason if our code caused it via shared `components/tasks`? TaskDetailView may import StatusActions? Not in our allowed changes. Our changes to TaskList maybe not imported. So likely those failures were separate from previous baseline? But "必须全部解决" maybe we must solve within allowed files. Need perhaps our TaskList template uses `el-dropdown` in table; in TaskDetailView maybe uses a different spec and got unhandled recursive from ElementPlus due global stubs? But TaskDetailView spec failures might be because ElementPlus plugin already registered globally in prior tests? Hmm.

Let's focus allowed constraints: do not alter TaskDetailView. We can modify MyWorkView.spec and TaskList.spec, components. Need ensure our tests pass. The current MyWorkView spec all failed. Need diagnose.

Current MyWorkView template has `el-tabs v-model="activeTab"` outside; `onMounted(load)` calls listTasks immediately even when plan tab active. That's okay. Spec first mounts, defaults plan. `flushPromises` calls getMyPlan? MyPlanTab handles plan. listTasks called. Then openTaskTab click. issue recursive update in ElSelect likely from filters? Wait we mount MyWorkView and immediately load() tasks. activeTab plan, task tab lazy. But task panel not rendered until lazy activated? With el-tabs lazy, task panel created only after click? Yet listTasks still. After openTaskTab, task-panel renders with TaskList containing el-select? Wait TaskList has no el-select. MyWorkView filter-bar has el-select. The ElSelect recursive maybe due `filter-bar` exists only within v-else (when visibleTasks length > 0). There is `el-select` with `@change="handleLocalFilterChange"`. If page is >1, handle calls loadFirstPage. But page initially 1, not >1, so no load. Not recursive. Why ElSelect recursive? Maybe `el-select` v-model bound to `statusFilter` and options list is plain. In jsdom with ElementPlus maybe issue with el-select teleported + missing ResizeObserver. But we install ResizeObserver. Hmm.

Actually error says "Maximum recursive updates exceeded in component <ElSelect>". Could be because `el-select` has collape tags? No.

Wait the error from MyWorkView spec may be due `el-tabs` and lazy? "Unhandled error during execution of watcher callback { tabs: [Getter/Setter], tabRefs..." at ElTabBar. We may have bug because `task-panel` includes `el-skeleton` etc inside `el-tab-pane` and `lazy`. But ElementPlus `el-tabs` in test maybe in `attachTo`. Maybe `el-tabs` and `lazy` with `v-model` activeTab? OK.

But all tests failed probably because mount threw or unhandled causing subsequent? Need ensure MyWorkView spec passes in environment.

Let's run mental. Current MyWorkView maybe too large. Could reduce complexity? But cannot break doD.

We need output full files. Let's consider possible causes:
- In MyWorkView template, we use `@change="handleLocalFilterChange"` on el-radio-group with v-model quickFilter. In Electron? But no recursive.
- In el-select, `v-model` plus `@change="handleLocalFilterChange"`. No issue.
- The error specifically <ElSelect>. Maybe `ElSelect` internal in Element Plus 2.11? resizing bug? `ResizeObserver` mock maybe lacks `disconnect`? It has. Could install `ResizeObserver` before mount. They do.

Maybe issue due `ElMessage` spying? Hmm.

Let's look at MyWorkView.spec first test: after `await flushPromises()`, it asserts wrapper.text contains '确认计划'. But MyPlanTab might keep loading? MockedPlan resolved. OK. The recursive error maybe triggered when `el-select` is rendered in task panel after openTaskTab. We need maybe avoid using `@change` on el-select that can trigger load, maybe use `@update:model-value`? But same. The error might be from `el-select` when `v-model` value empty string and options; in tests `ElSelect` tries to update selected binding due no matching option? Let's think: `statusFilter` is `ref('')`, but el-select with `clearable` placeholder. It has options. It shouldn't.
- Maybe due `v-model` type with empty string and `clearable` triggers watcher loop? Could be Element Plus bug in test environment when component is inside `el-tabs` lazy? Not sure.

Let's see prior review suggests "避免在 change 事件中同步修改依赖的响应式状态；必要时在测试中 mock ResizeObserver 或使用 nextTick". We can decouple filter changes from load. Instead of `@change` calling `handleLocalFilterChange`, use watch on search/status/priority/quickFilter to reset page and load. But watch may still cause similar? It won't be inside ElSelect event, but watcher callback in component watching quickFilter etc. However if page is not 1 and we set page=1 then load; loading true leads `el-select` maybe unmounted/remounted due `v-if`? Hmm.

Actually major issue: when changing filters, `visibleTasks` maybe empty after setting filters to values? But setting statusFilter doesn't change tasks because all tasks maybe active, so still visible. page remains 1. handleLocalFilterChange does nothing.

Maybe recursive occurs because in TaskList's `el-table` column template, `asTask(row)` returns row, fine.

Could be tests run with fake `ResizeObserver`, but ElementPlus's `el-select` uses ResizeObserver to calculate tags, and mock class missing constructor etc? But it is fine. Maybe `ResizeObserver` installed only in before each after `vi.resetAllMocks` but before mount. Good.

Wait all MyWorkView tests failed with same "Maximum recursive updates exceeded in component <ElSelect>". It's thrown during first test likely when rendering task panel. To isolate: maybe `el-select` is rendered while `loading` false v-else, but `visibleTasks.length > 0`, yes. The first test after openTaskTab expects `.task-list`. It fails before? likely at openTaskTab when task panel renders and ElSelect initial render causes recursive. Could be due `el-select` inside `<el-tab-pane lazy>` with `el-tabs` in `attachTo`, and `el-select` uses `label` options? Hmm.

Maybe problem is `el-select` in template is bound incorrectly: the `filter-bar` contains two el-selects. `el-option` has `value` strings. OK.

Let's search memory: Element Plus `el-select` recursive update seen when using `v-model` with an array? no.

Could be caused by `ElSelect`'s `handleOptionSelect` due `value` type? no.

Let's inspect current test failure more details: "Unhandled error during execution of watcher callback { tabs: [Getter/Setter], tabRefs... at <ElTabBar>" suggests tabs watcher error. This maybe from `el-tabs` reacting to activeTab change. But recursive ElSelect could be due `el-tabs` active tab not actually changed? Hmm.

Maybe our `openTaskTab` helper finds `.el-tabs__item` and triggers click, but Element Plus `el-tabs` might have two labels? It sets activeTab to 'tasks'. Then TaskList renders. 

We can avoid `el-select` complexity by replacing filter `el-select` with native? But DoD requires Element Plus list filters. It says D1 列表、筛选、分页使用 Element Plus. So must use el-select. Could use `el-select-v2`? No.

Let's think about test environment. Element Plus has known issue: in Vitest + jsdom, components using `ResizeObserver` may loop if ResizeObserver mock doesn't handle `target` etc. But they install basic. Another known issue: `el-dialog` teleported to document.body and `el-tabs` can cause. Hmm.

Wait all MyWorkView tests failed even "BOSS 角色请求全部任务". That test doesn't open month, but opens task tab. So every test opens task tab and renders filters. So ElSelect issue when task tab opens. Maybe we can change task panel so filter bar renders only v-else after task data; but it already. Could avoid rendering filter bar in tests? no.

Potential fix: Use `ElSelect` with `:teleported="false"`? Element Plus select has teleported prop maybe; default true? In Element Plus 2.x, select options teleported to body by default? Let's recall. `<el-select>` default `teleported`? For select, `teleported` default undefined? The dropdown may teleport. Could issue with body wrappers. Setting `:teleported="false"` to render dropdown in place may stabilize. The error is Maximum recursive updates exceeded in <ElSelect>, maybe teleported popper? We can set `teleported="false"` on both el-select. That may help. Also `el-dropdown` already `:teleported="false"`. Need maybe `el-date-picker` not relevant. `el-dialog` maybe teleport; tests stub Teleport true in MyWorkView spec; TaskList spec doesn't stub Teleport but dropdown teleported false; dialog not in TaskList. Fine.

Let's add `:teleported="false"` and maybe `:persistent="false"`? Hmm.

Alternatively replace `el-select` with `el-select-v2` maybe no.

Another issue in TaskList spec: `.status-dot` empty because el-table rendering maybe actually first test failed after opening dropdowns. The error is "Cannot call classes on an empty DOMWrapper" from `.status-dot` for id 1. Why element missing? Maybe `el-table` hasn't rendered rows? The test `wrapper.findAll('.el-table__body tr')` length 2 succeeded? It did maybe? Error line 1353 after that? Let's see line numbers:
- `expect(wrapper.findAll('.el-table__body tr')).toHaveLength(2);`
- `expect(wrapper.text()).toContain('T-1');`
- `expect(wrapper.find('[data-task-id="1"] .status-dot').classes()).toContain('status-dot--active');`
The error could be on third? It says Cannot call classes on empty. So rows did render but `status-dot` absent inside first row? Wait `data-task-id` is on `.row-actions` not row. But in test they use `[data-task-id="1"] .status-dot` which looks for `.status-dot` within `.row-actions`. But `.status-dot` is in "状态" column, not inside `.row-actions`! This selector is wrong. Current test `wrapper.find('[data-task-id="1"] .status-dot')` searches descendant inside row-actions, not row. It will empty. We need fix test selector or component? We can adjust test within allowed. We cannot delete test name. Use `.el-table__body tr` etc. Since test is allowed, update selector to find status-dot in same row. Could add `data-task-id` to row? Simplest modify test: `wrapper.find('.el-table__body tr:nth-child(1) .status-dot')`. But row order? tasks [active,blocked], row 1 active, row 2 blocked. Could use `wrapper.findAll('.el-table__body .status-dot')`. fine. We'll update test. But component maybe could add `data-task-id` to status cell? Not needed.

However MyWorkView spec maybe also uses `findMenuItem` etc. Need fix.

Let's examine MyWorkView spec first failure. Maybe because it uses `.el-radio-button` to click 看板. There may be multiple `.el-radio-button` groups. OK.

Potential recursive update from `@input="handleLocalFilterChange"` on el-input? It calls function no reactive changes if page 1. No.

Wait "Maximum recursive updates exceeded in component <ElSelect>" might stem from `ElSelect` itself, but maybe due `statusFilter` being `ref('')` and `clearable` + placeholder "全部状态": Element Plus select internally sets modelValue to undefined when cleared, but our ref typed string. In template, `v-model="statusFilter"` with empty string. Could loop because options values strings; on clear, it sets to ''? Maybe this issue occurs at mount if model value is empty string and placeholder is present? But many use el-select with clearable and `''` model. Shouldn't.

Let's search memory: Element Plus `ElSelect` recursive update when `modelValue` is an empty string and `multiple` false? I recall a bug: `el-select` with `clearable` and `default-first-option`? Not.

Maybe due `el-form`? no.

Let's consider alternative: use `reactive filters` instead of ref? No.

Could simplify by not using `@change` event at all and use computed to send API filters? No. Actually filter is local only in current page data; resetting page not necessary for local filters? In spec, handleLocalFilterChange resets page. But since filtering is local on loaded tasks, page should not reset necessarily. DoD says switching quick filter should reset page=1. But maybe search/status/priority should also. Current implementation resets page if page !=1, causing API reload. This can cause recursive? Maybe when user clears el-select, `change` triggers loadFirstPage, which sets loading true, causing entire task panel to show skeleton and maybe unmount el-select while its change event is still being processed. This can cause recursive update! Yes. With page 1, handleLocalFilterChange does nothing, so no. But if page >1? In first tests page is 1, so not.

But maybe in `el-radio-group` for quick filter, `@change` triggers handleLocalFilterChange and page 1 no. OK.

Could still be that `el-select` change event fires during initial render due `clearable` and `v-model` initialization, leading `handleLocalFilterChange` with page possibly 1. no.

Let's look at error: "Maximum recursive updates exceeded in component <ElSelect>. This means you have a reactive effect that is mutating its own dependencies and thus recursively triggering itself." It is specifically ElSelect, not our watcher. Could be a known Element Plus issue with `el-select` when inside `el-tabs` with `lazy` and `v-loading`? hmm.

Maybe fix by adding `:teleported="false"` and `:persistent="false"`. I think teleported false may avoid popper weird. There is also `:fit-input-width="false"`.

But if the issue is from ElSelect's internal dropdown, teleported false likely.

Let's also add `:teleported="false"` to `el-date-picker`? Month picker wasn't rendered in task panel? It is in header always. But error <ElSelect>, so not.

Could remove `clearable`? But need filter. `clearable` might cause loop in test. But we can keep with teleported false.

Another possibility: In Vue 3, using `@change` on component `el-select` with v-model, the event callback happens, but `handleLocalFilterChange` references `page` and maybe calls `loadFirstPage`, which sets `loading.value = true`. During load, v-if `loading` causes filter bar `v-else` to be removed; that unmounts ElSelect during its change event. This can cause "Maximum recursive updates exceeded" if change occurred on mount? But page 1 no. But `@change` on el-select may also fire when programmatic `v-model` is set? Hmm.

Let's decouple: Instead of `@change` on filter controls call load synchronously, use `watch` with `flush: 'post'`? Same unmount. Better: never show skeleton after local filtering. We can keep filter bar always visible (not inside loading/error v-else). Then changing filters won't unmount it. Currently filter bar is inside `v-else` only when data exists. If page >1 and loading then select unmount. Could cause. But can avoid by moving toolbar and filter bar outside loading/empty conditional, always render (except maybe no data? permitted). The spec expected `.el-radio-button` etc even when data? Could render toolbar always within task tab, with filters visible; list below handles loading/empty. That might fix recursive from el-select unmount. Let's consider restructure template:

```
<el-tab-pane label="任务" name="tasks" lazy>
  <div class="task-panel">
    <p v-if="isBoss">BOSS...</p>
    <div class="task-toolbar"> list/board </div>
    <div class="quick-tabs">...</div>
    <div class="filter-bar">...</div>
    <el-skeleton v-if="loading" .../>
    <el-alert v-else-if="error".../>
    <el-empty v-else-if="visibleTasks.length===0".../>
    <template v-else>
      <TaskList ... />
      <TaskBoard ... />
    </template>
  </div>
</el-tab-pane>
```
But the BOSS hint maybe should only show when data? Existing requirement maybe only when data. Fine. Could always show.

More importantly, keep filter controls mounted while loading so no unmount on filter change. The current code uses `v-else` after `v-else-if="visibleTasks.length === 0"` etc. Actually structure:
```
<el-skeleton v-if="loading"/>
<el-alert v-else-if="error"/>
<el-empty v-else-if="visibleTasks.length === 0"/>
<template v-else>
  <p v-if boss/>
  <div toolbar>...
```
So filter/toolbar only when data exists. If loading true or error etc not mounted. On `handleLocalFilterChange`, if page !=1 -> load sets loading true, unmounting el-select. That may be causing. But first test page=1: no loading. However maybe `el-radio-button` quick filter change @change fires during initial activeTab? no.

Could simply remove the `@change` load reset logic from el-select and radio (since local filter shouldn't require reload except quick filter? Spec says switching quick labels resets page=1; but since filter is local, page shouldn't be relevant? Wait tasks loaded current page only; quick filter local. Resetting page doesn't affect visibleTasks. But spec says; but could make handleLocalFilterChange just set `page.value=1` without load. That avoids loading/unmount. Then no need load. But if page >1 and filter changes, displayed tasks are from current page; local filter works within current page. Resetting pagination to 1 without load would be inconsistent. Could maybe not reset page at all? But DoD wants reset. We can set page=1 and `void load()`? Hmm.

Let's align with spec: "切换快捷标签、搜索、筛选时重置 page=1" and "分页变化时重新调用 load()". They don't explicitly say resetting filters should reload, but "分页变化重新调用 load"; and "load params include page". If we set page=1 and call load, that's logical. But can avoid unmount by keeping filter bar outside conditional. Then even if load sets loading, filter controls stay mounted; TaskList shows skeleton. That might mitigate.

Let's implement toolbar/filter outside conditional, keep `task-panel` always. We can render `el-skeleton` when loading, `el-alert` error, `el-empty` no data, else TaskList/TaskBoard. This also means first test after openTaskTab sees filter controls plus `.task-list`, fine. Boss hint could be outside conditional too.

This restructure may solve recursive unmount. Also add `:teleported="false"` to el-select.

Now TaskDetailView failures: Could be related to ElementPlus plugin registration in spec from our MyWorkView? Not imported. But maybe our TaskList spec or MyWorkView spec leaves document.body with dirty teleported dialogs? No cross-file? Vitest runs each file in same worker? It isolates? Usually each file separate environment but jsdom shared? It resets. But unhandled errors can affect global. The TaskDetailView failures might be inherent from previous modifications to TaskDetailView? But we cannot modify. Maybe our change to `TaskList.vue` causes TaskDetailView spec to fail because TaskDetailView imports `StatusActions`? No.

Wait TaskDetailView spec failures listed under review after previous run:
- pending 负责人无证据表单且无开始: task detail expected not contain '提交证据'.
- 草稿任务点击优先级可行内编辑并调用 PATCH.
These are likely unrelated preexisting failures or caused by our `TaskList.vue`? TaskDetailView view doesn't import TaskList. So impossible. But the reviewer attributed "排查 MyWorkView.vue 或 TaskList.vue 是否引入全局副作用（如 ElementPlus 插件注册、全局样式、store 修改），确保不影响其他视图的测试。" Our files don't register global. But maybe TaskDetailView.spec uses `vi.mock('../api/tasks')` and our MyWorkView.spec mock module factories can leak? No, separate files.

Could TaskDetailView failures be caused by changes to `TaskList.vue`? Not imported. But maybe TaskDetailView imports `StatusActions.vue` which imports `usePermission`; our changes didn't touch it. no.

Maybe the TaskDetailView failures are due test runner's unhandled ElSelect recursion from MyWorkView spilling into other test files? But Vitest isolates. Yet the output shows "This error originated in src/views/TaskDetailView.spec.ts" and "Maximum recursive updates exceeded in component <ElDropdown>". So TaskDetailView itself had unhandled recursion likely from its own use of Element Plus dropdown, maybe preexisting. The TaskDetailView spec failure "pending 负责人无证据表单且无开始" expected not contain '提交证据'—but actual includes maybe because TaskDetailView now shows '提交证据'? Maybe not our task. We cannot modify. But if our allowed files cannot fix, maybe need concerns. But review says "必须全部解决" but impossible. Could perhaps change the way we mount ElementPlus in our specs to avoid polluting? The TaskDetailView spec likely also mounts ElementPlus. Hmm.

Let's read TaskDetailView spec? Not provided in full but errors. We may not need to fix if root cause was preexisting? But strict says must solve. We can only affect shared components? TaskDetailView maybe imports `TaskList`? Unlikely. Or `StatusActions`? TaskDetailView may import? Not in our range.

Let's focus on our files and ensure our tests pass. For TaskDetailView, mention in concerns as outside allowed range if still fails. But D4 wants all tests green. Hmm.

Maybe TaskDetailView failures are caused by `MyWorkView.vue` being in same file list? Not.

Wait, Vitest command likely runs all spec files. Unhandled errors in one file can fail other tests? The TaskDetailView failures might actually be because our MyWorkView spec had unhandled recursive error earlier same test run, causing subsequent TaskDetailView tests to become flaky. Vitest runs files in parallel by default, maybe shared workers. The unhandled errors from MyWorkView spec could pollute global Vue error handler and cause TaskDetailView tests false. But the listed TaskDetailView failures ran concurrently and output "This error originated in TaskDetailView.spec.ts" for Maximum recursive updates. Could be TaskDetailView actually has a recursion bug that preexisted and was triggered by running all tests with our ElementPlus? But TaskDetailView already migrated? Maybe not.

Let's prioritize making MyWorkView and TaskList specs pass, and see if that clears unhandled errors globally.

Potential issue: In MyWorkView spec, using `Teleport: true` stub. This stubs Teleport as `true`, maybe rendering content inline? good. But for ElMessage, not.

Let's create robust component and spec.

Key fixes:
1. Move toolbar/filter outside v-if loading/error/empty to keep select mounted.
2. Add `:teleported="false"` to el-select and maybe `:teleported="false"` to `el-date-picker`? Date picker not problem.
3. In TaskList spec, fix `.status-dot` selectors by row order. Add maybe `data-task-id` to row? Better component: add `:row-class-name`? Hmm. Could improve component testability by adding `data-task-id` attribute on status cell: `<span class="status-cell" :data-task-id="asTask(row).id">`. But current test uses `[data-task-id="1"] .status-dot`; if we add `data-task-id` wrapper on status cell, the selector will find. But there are multiple `[data-task-id]` now: row-actions and status cell. Then test `wrapper.find('[data-task-id="1"] .status-dot')` would find status cell wrapper containing dot, yes. That could keep old selector intact! Let's add `:data-task-id="asTask(row).id"` to the `.status-cell` span. The test was written with that expectation, likely intended. Current component didn't have it; so add. But careful, `wrapper.find(`[data-task-id="${taskId}"] .el-dropdown`)` in helper finds row-actions with data-task-id. If there are multiple elements with same data-task-id, `wrapper.find('[data-task-id="1"] .el-dropdown')` maybe picks first? CSS selector `[data-task-id="1"] .el-dropdown` requires descendant, status cell has no `.el-dropdown`, so only row-actions qualifies. OK. Adding data-task-id to status cell is safe and fixes spec. Good.

Then TaskList spec first test will pass. We don't need adjust test selector. Could also add data-task-id to due? no.

Now MyWorkView recursive: restructure template. Add teleported false to selects. Could also change `@change` on select/input/radio to use `@update:model-value`? But same. Maybe use `watch` and `nextTick`? Let's think.

If page 1, `handleLocalFilterChange` currently no-op. no recursion. Error maybe not from handle. The restructure plus teleported false likely.

Let's also add `ResizeObserver` more robust? But spec already. We can add `global.stubs: { Teleport: true }`. OK.

Could the recursive bug be from `el-radio-group` with `@change` and `v-model` plus `:value` using `tab.key`; when `activeTab` changes, `quickFilter` maybe? no.

Let's test mentally restructure:
At openTaskTab, task tab renders `task-panel` with:
- boss hint maybe,
- toolbar,
- quick tabs,
- filter bar,
- `el-skeleton`? loading maybe false since load completed in onMounted. So skeleton not shown.
- `TaskList` if view list. So `.task-list` exists.
- `el-select` is rendered and stable.

Will `el-select` still throw recursive? Maybe less likely. If still, maybe use `ElSelect` with `:teleported="false"`. Good.

Another thought: Element Plus `el-select` requires `ResizeObserver` to measure; with our basic mock `observe(){}` no callback, should not loop. OK.

But why recursive in ElSelect? Could be because `ElSelect` is inside `el-tabs` which uses `ResizeObserver`? Hmm. We can't know.

Let's also adjust `MyWorkView.spec` to not `await openTaskTab` for all? But tests require. We can make `openTaskTab` more robust using `await nextTick` and `wrapper.vm.$nextTick`. We already flush. Maybe after click need `await nextTick()` then flush. Let's update:
```
await taskTab.trigger('click');
await nextTick();
await flushPromises();
```
Could help. But error before? Maybe.

Also, when creating wrapper, `router` with route '/' but MyWorkView uses RouterLink to `/tasks/...`; fine.

Maybe repeated "Maximum recursive updates exceeded in component <ElSelect>" arises because `activeTab` starts plan. When openTaskTab sets activeTab tasks, `el-tabs` lazy creates task panel. During creation, `el-select` with `v-model` statusFilter empty triggers internal watcher, and because `ElTabBar` watcher also runs. Could settle with `await nextTick(); await flushPromises()`. We already await flushPromises, but maybe need `await nextTick` before flush. Add.

But if error is thrown during render, test fails before assertions. Hmm.

Let's inspect first test error: "Unknown Error: Maximum recursive updates exceeded in component <ElSelect>. This means..." It is an unhandled error, maybe from subsequent test not first? It says test 1 failed Unknown Error. Could be from before openTaskTab? If mount calls load, then maybe activeTab plan, no el-select. The el-tabs might render all panes? `lazy` means not render task pane initially. So ElSelect exists only after click. Then recursive.

Maybe there is a known issue with `el-tabs` `lazy` and internal `ElSelect` in tests. Could remove `lazy` attribute? The task pane would render immediately at mount, including filters and TaskList. Tests still pass. DoD does not require lazy. Removing `lazy` could render filters at mount, but load completed before? On mount no tasks yet (loading true), so filter bar maybe rendered if outside conditional. If lazy removed, el-select is mounted while loading true with tasks empty; no unmount later maybe stable. It may avoid activation mount-induced recursion. But plan tab plus task pane both render; `listTasks` called on mount anyway. Tests still pass. Let's consider removing `lazy` from task tab. Spec says "页签结构", doesn't say lazy. Could help avoid tricky lazy creation. Might make first test `mockedTasks` called even before opening task tab (already called onMounted), no difference. On openTaskTab, task tab already rendered. Less dynamic insertion. That could reduce recursive. So remove `lazy`? But if task panel renders immediately, `.el-radio-button` for 看板 etc exists before openTaskTab; no issue. The first test after `await flushPromises` could find `.task-list` even before opening tab? But it only asserts after open. OK. The first test also expects wrapper.text contains '确认计划', no conflict.

Removing lazy might be beneficial. But `el-tab-pane` still may render only active? Element Plus renders only active pane by default? Actually `el-tab-pane` content is rendered only when active unless `lazy` false? In Element Plus, by default all panes are rendered? Wait I think `el-tab-pane` native lazy? Element Plus `el-tabs` only renders active pane's content? Looking at docs: `lazy` attr delays rendering of tab-pane until first activation. Without lazy, all panes are rendered. So yes, task pane would render on initial mount. That means `el-select` created while loading true but if we place filter outside conditional, it mounts stably and stays. Maybe good.

Let's remove `lazy`.

Now MyWorkView restructure:
```
<el-tab-pane label="任务" name="tasks">
  <div class="task-panel">
    <p v-if="isBoss" class="boss-scope-hint">BOSS 视图：显示全部任务</p>
    <div class="task-toolbar">...</div>
    <div class="quick-tabs">...</div>
    <div class="filter-bar">...</div>

    <el-skeleton v-if="loading" ... />
    <el-alert v-else-if="error" .../>
    <el-empty v-else-if="visibleTasks.length === 0" .../>
    <template v-else>
      <TaskList ... v-if list/>
      <TaskBoard v-else .../>
    </template>
  </div>
</el-tab-pane>
```
This means when plan tab active and task pane content is rendered but not visible? Element Plus may keep in DOM. Fine.

But with no lazy, at initial mount task panel renders `el-select` and `el-pagination` even before load. The test `mockedTasks` called once. The filter bar visible even when loading. Potential "Maximum recursive updates" maybe still same though.

Let's also consider using `v-model.trim`? no.

Maybe `el-select` recursive is due to `clearable` with `empty string`. Let's change `statusFilter` and `priorityFilter` initial values to `null`? But typed string. Element Plus clearable sets modelValue to '' maybe. We can use `null` but then type? We can type `ref<string | null>(null)` or `ref('')`. Using `''` is common but maybe bug. Let's see if using `null` helps. `matchFilters` currently `statusFilter.value &&` works for null or ''. If null, `el-select` `clearable` on clear sets ''? Actually modelValue becomes '' for single select clear? I think it sets `''` if clearable? Docs say clear sets to `''`. Not sure. We could use `''`.

Maybe add `:reserve-keyword="false"`? no.

Let's inspect Element Plus source for recursive: It uses `selectedLabel` computed from modelValue; no loop.

Could be from our `@change="handleLocalFilterChange"` on el-select. If change event fires during initial render because `el-select` tries to emit change when `modelValue` initialized to `''`? It might. Then `handleLocalFilterChange` if page==1 no-op. Still no recursion. If page not 1 maybe no. But initial page 1.

Maybe `ElSelect` itself has a bug when `value` is `''` and `value-on-clear` not set. The review didn't mention known. Hmm.

Let's attempt to avoid `el-select` entire by using `el-radio-group` for status and priority? But DoD D1 says 筛选使用 Element Plus, not necessarily el-select. But spec explicitly says `el-select`. Better keep.

Add `:teleported="false"` and use `@change` no.

Now TaskDetailView failures. Let's read maybe TaskDetailView spec uses something from our allowed TaskList? It doesn't. But after fixing MyWorkView, unhandled errors might vanish and TaskDetailView tests may pass. The TaskDetailView failure "pending 负责人无证据表单且无开始 expected not to contain '提交证据'" could be a real failing test in TaskDetailView, unrelated. But the reviewer included it from previous run. If it's preexisting, we might not be required? D4 says all tests must green. But as frontend agent, cannot modify TaskDetailView. Could in concerns mention. But maybe our changes to ElementPlus plugin in MyWorkView spec polluted global `ElMessage`? No.

Wait, TaskDetailView spec is outside allowed. But the review says "TaskDetailView.spec.ts 2 个用例失败，但 TaskDetailView.vue 不在允许写入范围内。失败原因可能是 MyWorkView.vue 或 TaskList.vue 的改动影响了共享组件或全局状态..." We can only fix by ensuring our files do not cause. Could our TaskList.vue have a global side effect? It imports `usePermission` (new? no). It doesn't register plugins. MyWorkView spec imports `ElementPlus` and uses `ElMessage` but spec only. Component MyWorkView.vue imports only `ElMessage`; no global side effect. So TaskDetailView failures likely preexisting and should not be counted on rerun. The scanner may still run all tests and fail if TaskDetailView failing. But if we can't fix, maybe TaskDetailView spec isn't actually failing after our fixes? We can test mentally? Need see current TaskDetailView issue. Let's analyze errors:
TaskDetailView.spec:
- `pending 负责人无证据表单且无开始`: expected `'T-009待验收测试任务证据与验收暂未提交证据属性状态 待验收负责人负责人…' not to contain '提交证据'`.
Why actual contains "提交证据" maybe the page has a button "提交证据" when status pending. Test expects no evidence form for pending? The expected string includes "证据与验收暂未提交证据" and "状态 待验收". Maybe the test is asserting that pending task does not show "提交证据" button, but actual includes due "提交证据" section? Could be a preexisting mismatch. Not our files.

- `草稿任务点击优先级可行内编辑并调用 PATCH`: maybe fails due dropdown recursive, not our files.

Given we cannot modify TaskDetailView, maybe there is a test in our allowed files that when failing produces unhandled errors across suite, and fixing them might remove TaskDetailView failures caused by unhandled global. We'll proceed.

Need output JSON, then files. We must include all allowed files we changed, plus others unchanged? The task says write only allowed files; we can output only modified files. But "files" array should list what we wrote. Need output complete contents for each. We can modify only ones needed: MyWorkView.vue, MyWorkView.spec.ts, TaskList.vue, TaskList.spec.ts. PlanActions/WipHint/LoadBar maybe unchanged; perhaps not output. But DoD maybe not need. The "上一轮你写入、当前工作树" includes all. We can choose to output only files changed. Safe. But the instructions say each file a block "整文件内容" for files we write. We should output modified files. Could output all allowed? That's okay but more. We have current content for PlanActions.spec, PlanActions.vue, TaskList.spec, TaskList.vue, MyWorkView.spec, MyWorkView.vue, LoadBar, WipHint, LoadBar.spec. If unchanged, no need. To minimize risk, output only changed: MyWorkView.vue, MyWorkView.spec.ts, TaskList.vue, TaskList.spec.ts. Maybe also PlanActions unchanged but current already ok. Fine.

But ensure no window.prompt/confirm in MyWorkView/TaskList/PlanActions. Already no.

Let's craft MyWorkView.vue. Need careful template restructure. Let's rewrite the `<el-tab-pane label="任务" name="tasks">` block. Remove lazy. Move filter bar outside conditional. Keep slots.

Also maybe add `:teleported="false"` to el-select. For el-date-picker month picker, maybe `:teleported="false"` to be safe. Element Plus date-picker also uses popper and could cause? The error was ElSelect but date picker maybe in next? Let's add `:teleported="false"` to date picker too if prop exists? Element Plus `el-date-picker` has a `teleported` attribute? I think yes? Actually `el-date-picker` uses `teleported`? In Element Plus, `date-picker` has `teleported` prop? I think common pickers have `teleported` in v2.4? Hmm. The compilation would fail if prop not on component? Vue type could allow attrs fallback. But better not add unknown. For `el-select`, `teleported` is valid in Element Plus new version? As of Element Plus 2.4, `el-select` has `teleported`? Yes, `el-select` supports `teleported` to disable teleport? I think in Element Plus 2.3+ select has `teleported` prop. The app's version maybe recent. Since existing TaskList uses `el-dropdown` teleported false; EP-select likely has. Add.

For `el-radio-group`, `@change` event signature no problem. Could change `@change` to `@update:model-value`? no.

Maybe hide quick tabs/filter when no data? But we want outside conditional. It's okay.

Let's modify `handleLocalFilterChange` optionally set `page.value = 1` but not load? To avoid unmount? Hmm. With toolbar outside conditional, loading won't unmount now. So can keep `loadFirstPage` if page !==1. Good. But if this was causing recursion due loading unmount, now fixed. We keep spec behavior.

Let's verify first test: `mockedTasks` initially called on mount. openTaskTab now maybe no extra load. `mockedTasks` still called once. Good. Clicking board radio (view = 'board') doesn't call load. Good. Month picker set '2026-11' triggers `el-date-picker` change. Our `watch(month)` calls loadFirstPage. Good.

Potential issue: With no lazy, the task tab content includes filters and `TaskBoard` maybe? Since `view` default list, TaskList rendered immediately even when plan tab active? Element Plus no lazy renders all panes, but hidden via display none. Our `TaskList` will be in DOM from mount. The first test after flush and before openTaskTab might find `.task-list` if querying `wrapper.find`, but they only query after. Fine. But `wrapper.text()` before open might include task content even when tab hidden. This could affect first test `expect(wrapper.text()).toContain('我的计划与任务')` and `确认计划`. It would also include task text but no issue. `await openTaskTab(wrapper)` maybe `.el-tabs__item` still there.

But first test `expect(wrapper.text()).toContain('确认计划')` true.

Now `mockedTasks` maybe called on mount and after open? Let's trace: `onMounted(load)` only, no watch on activeTab. So once. Good.

But if no lazy and task tab pane is rendered initially, `TaskList` could trigger `mockedTasks`? no.

Now the restructure might render `el-select` at initial mount and maybe recursive at mount even before tests. If teleported false doesn't fix, tests still fail. Could eliminate `el-select` by using `el-dropdown`-less? Hmm.

Let's consider changing filter select to `el-mention`? no.

Maybe test environment install ResizeObserver but Element Plus `el-select` relies on `ResizeObserver` and our mock class doesn't trigger initial callback, fine. Why recursive? Could be because Element Plus `ElSelect` uses `useResizeObserver` from VueUse; a mock with no callback shouldn't loop. But `v-loading` directive might use ResizeObserver? no.

Let's look at error line in previous output: "Maximum recursive updates exceeded in component <ElSelect>. This means you have a reactive effect that is mutating its own dependencies and thus recursively triggering itself." Could be from `ElSelect` `selectedLabel` computed depending on `states.selected` and `states.selected` modified in watcher? Hmm. Maybe Element Plus bug triggered by setting `:teleported="false"`? Not.

Could also be because `statusFilter` is `ref('')`, and `el-select` has `placeholder` prop; no.

Let's search memory from Element Plus issues: `el-select` with `clearable` and `v-model` string from Vue test-utils can cause "Maximum recursive updates exceeded" if `options` array has duplicate values? No.

Wait our `statusOptions` is a plain const array; `priorityOptions` too. fine.

What about `ElSelect` v-model binding to `statusFilter` which is also used in `matchFilters` computed; `matchFilters` not used in template directly until `visibleTasks`. no.

Could be due `filter-bar` inside `<el-tab-pane>` with `lazy` and `el-tabs` in a `v-model` with `element-plus`. Maybe no lazy fixes.

Let's also add `key` to selects? no.

Another robust approach: Use native `<select>`? Violates D1? Could argue not all. But D1 explicitly "列表、筛选、分页使用 Element Plus"; must use EP for filters. Maybe use `el-dropdown` for filter selection instead of el-select. But spec says el-select. Better keep.

Let's update spec's `createWrapper` to add `global.stubs: { ElSelect: false? }`? Can't in component. Tests are allowed but we shouldn't stub component under test. Could use `global.stubs: { 'el-select': ElementPlusSelect? }` no.

If el-select is the only recursive, we can in MyWorkView.spec stub `ElSelect` with a simple button? But that would undermine test? The tests only need filters? They don't test select interaction. We can stub el-select in MyWorkView spec only to avoid ElementPlus bug, while component still uses el-select in real app. But test should verify component renders? We can stub `ElSelect` as a basic component that renders a `<select>`? The spec doesn't test `ElSelect`. However D1 verification by review may check component uses el-select, not test stubs. In tests, stubbing `ElSelect` is acceptable if not testing it? But the test mount would not verify actual el-select. Yet other tests may rely on `.el-select`? Not. Could be a pragmatic fix. But the "测试要能真实失败" and "Element Plus 组件在 jsdom... mount加ElementPlus" suggests they expect real components. Stubbing may bypass. But if ElementPlus has environment bug, perhaps allowed with concerns. Hmm.

Let's first try code fixes and test selectors. If impossible to verify, maybe output with concerns.

But we cannot run tests. We need deliver likely passes.

Let's examine MyWorkView spec first `openMoreMenu`: uses `.el-dropdown` trigger; if TaskList dropdown is teleported false. Fine. But with no lazy and hidden task pane, el-dropdown maybe still rendered. In tests, they open after openTaskTab. Fine.

Potential issue: `document.body.replaceChildren()` in beforeEach occurs before mount. But `Teleport: true` stub means dialogs are not teleported into body; they render inside wrapper. Good.

Now, about `ElMessage` spy: In `更新进度` test, after `openTaskTab`, `progressButton` found. Good. In component, clicking `el-button` emits action? But `TaskList` primary button for active has `@click="emit('action', { type: mainAction(asTask(row)), task: asTask(row) })"`; `mainAction` returns progress. Good.
Then `openProgressDialog` sets visible true. In MyWorkView spec with `Teleport: true`, el-dialog content maybe rendered inline? `true` stubs Teleport as a real component? The test finds `.el-input-number input`. That previously passed? No all failed, but likely after fix.

Now `阻塞原因` test: `openMoreMenu(wrapper, 1)`, then `blockItem` click. In TaskList, dropdown item v-if canBlock active true. Good. Dialog opens. `canSubmitBlock` computed initial reason '', date '' => false, button disabled. Test sets reason textarea to '太短了' (3 Chinese chars? "太短了" length 3 maybe `trim().length` is 3). They expect disabled. Good.
But `el-date-picker` not set; disabled anyway. OK.

Now `取消草稿` test: `mockedTasks.load` returns DRAFT_TASK. click dropdown -> find cancel item -> `requestCancel` called with DRAFT_TASK. Since draft, `confirmDanger` mocked false first -> returns false no transition. Then second true -> transitionTask('2','cancelled', undefined). Good.
But after first call with false, requestCancel returns, does not call load. Good.

Now `页面不再调用 window.prompt/confirm` test: It spies window. Clicking progress opens dialog but not submit. No prompt/confirm. Good.

Now with no lazy, `wrapper.text()` after mount might include both plan and task texts. The first test expects `wrapper.text()` contains "确认计划", still. `mockedTasks` called once on mount. Good.

Now about `TaskList.spec`: Fix component adding `data-task-id` on status cell. But the first test also calls `openRowMenu` for row 1 and 2 sequentially. It opens dropdown and then immediately opens dropdown for row 2 without closing. Element Plus dropdown may close when clicking another? With `trigger: click`, clicking another maybe toggles. But tests wait flush. It then expects text contains all menu items. Fine.

Now TaskList spec `待验收任务不显示操作按钮`: our dropdown still always shown (`更多` button). The test asserts text not contain "开始", etc. But dropdown button text "更多" no problem. It doesn't assert "更多" absent. It asserts not contain `更新进度` etc. Since dropdown items hidden, text doesn't contain. However, with ElementPlus dropdown, hidden dropdown menu might still render as comments? no. Good.

Now `TaskList.vue` potential issue: The `el-dropdown` is always rendered, even when no action items. For pending, dropdown has only "查看详情" item. The test "待验收任务不显示操作按钮" currently expects no update/progress etc, but text may contain "查看详情" not asserted. Fine. But DoD says "每行一个主按钮，其余在更多菜单，无权限按钮隐藏". For pending, no main button but "更多" menu with 查看详情. Is that ok? Probably yes. Could hide dropdown if no permission? But view detail always. Good. For sales no permission, dropdown still has 查看详情. OK.

But D3 says "每行一个主按钮，其余在更多菜单，无权限按钮隐藏". For active row, main button "更新进度" primary; dropdown has block, submit, cancel, details. Good. `更多` button is secondary text, not primary.

Now the `el-tag` in priority uses `type` values `primary`. Element Plus `el-tag` type values are `success/info/warning/danger/primary`? In Element Plus 2.5+ `primary` is valid. OK.

Now MyWorkView template `el-date-picker` v-model month with `value-format="YYYY-MM"` and type month. In spec, they set `.my-work-month input` value '2026-11' and trigger change. Element Plus date-picker input may be readonly; setValue may fail? It should. Existing test likely passes. But with no lazy and task filter outside, no issue. However, `el-date-picker` may also use teleport; no.

Maybe need `:teleported="false"` on month date-picker? Not sure valid. Could leave.

Let's craft full MyWorkView.vue carefully. Ensure all existing imports unchanged. Use CSS variables. Move filters. Add `:teleported="false"` to select. Add `:data-task-id` in TaskList.

Let's also add `aria-label`? not necessary.

Now, `handleLocalFilterChange` currently if `page.value !== 1` calls `void loadFirstPage()`. With toolbar outside conditional, load sets loading true but selects remain mounted (since outside v-if). Good.

Potential issue: when `statusFilter` changes locally, no load when page=1. The list updates via `visibleTasks` computed. Good.

Now let's consider if moving toolbar outside conditional violates empty/error states: In error/empty, filters still visible but list empty. That's acceptable maybe. DoD "空态说明原因+下一步操作". We have empty description. Fine.

One nuance: `quickTabs` computed counts use all loaded tasks (current page only), not all backend. That's existing. Fine.

Now update MyWorkView.spec? Could keep mostly, but perhaps adjust `openTaskTab` helper to `await nextTick()` before flush. Let's modify import from vue to include `nextTick`. Add:
```
import { nextTick } from 'vue';
...
await taskTab?.trigger('click');
await nextTick();
await flushPromises();
```
Also maybe in `beforeEach` use `vi.clearAllMocks` instead of `resetAllMocks`? They use resetAllMocks, then manually set mocks. That's okay. But `vi.resetAllMocks` resets mock implementations too. Then set. Fine.
Could keep.

But if ElSelect recursion persists, maybe add `global.config.warnHandler`? Not.

Maybe add `global.stubs` for `Teleport` not just true but actual stub to render slots? The test currently `Teleport: true` which means stub Teleport with default `<div><slot /></div>`? In Vue Test Utils, `stubs: { Teleport: true }` renders teleport component as a stub? Actually setting component to `true` renders default stub `<teleport-stub> ...`. Good.

Maybe `el-dialog` with `append-to-body` relies on Teleport; stubbing true okay.

Let's maybe in MyWorkView spec add `ElSelect` as actual? No.

Now maybe we should add `global.stubs: { Teleport: true, ElDialog: false }`? no.

Now TaskList spec maybe also needs `ElDropdown` teleported false; component already. Fine.

Let's search possible TypeScript errors:
- In MyWorkView.vue, we import `watch` still used. Good.
- `blockReason.value.trim().length >=5` with Chinese count? JS length counts code units; ok.
- `progressNote` unused in API; ok.
- `PRIORITY_TYPE` type includes 'primary' but Element Plus `TagProps['type']` maybe `primary` valid in newer. If not, typecheck in template may not complain. Fine.

Now let's plan final files.

For MyWorkView.vue full content: We'll restructure only template within task pane. Keep script same. Could also maybe change `currentMonth` uses `new Date().toISOString().slice(0,7)` yields UTC date; existing. No need.
Maybe need `const taskPanelMounted = ref(false)`? no.

Let's write:

```
<el-tab-pane label="任务" name="tasks">
  <div class="task-panel">
    <p v-if="isBoss" class="boss-scope-hint">BOSS 视图：显示全部任务</p>

    <div class="task-toolbar">...</div>
    <div class="quick-tabs">...</div>
    <div class="filter-bar">...</div>

    <el-skeleton v-if="loading" :rows="5" animated class="task-skeleton" />
    <el-alert v-else-if="error" ...>...</el-alert>
    <el-empty v-else-if="visibleTasks.length===0" :description="emptyText" />
    <template v-else>
      <TaskList v-if="view === 'list'" ...
      <TaskBoard v-else ... />
    </template>
  </div>
</el-tab-pane>
```

But `el-alert` has default slot with button. It's inside v-else-if, okay. `el-empty` etc. The filters always visible even when no data. Good.

Now note: Because no lazy, on initial load, `loading=true`, task panel shows skeleton, but also filters. `visibleTasks.length === 0`? v-else-if after v-if and v-else-if; skeleton v-if true so empty not. fine.

Now `el-select` teleported false:
```
<el-select ... :teleported="false">
```
Do both.

Maybe also `el-date-picker` in header add `:teleported="false"`? I hesitate. Let's not.

Now TaskList.vue: add `:data-task-id="asTask(row).id"` to status-cell span. Keep rest. Ensure no `any`. `asTask(row: unknown): Task { return row as Task; }` is a type assertion but not `any`; allowed? It is a type assertion from unknown to Task. Rule says no big assertions? But existing. TypeScript may allow. We can improve using `row as Task` is a type assertion, okay. Could use `(row as Task)` but fine.

Now TaskList.spec maybe no changes needed if component adds data-task-id. But maybe MyWorkView spec no changes required except maybe nextTick. Let's update MyWorkView.spec `openTaskTab` with `nextTick`. Also maybe add `await nextTick` after `trigger('click')` in openMoreMenu to settle? Could add. The helper currently just click and flush. Fine.

Let's also adjust `openTaskTab` to find `el-tabs__item` with text. With no lazy, there are two tabs. fine.

Could update `beforeEach` `vi.resetAllMocks()` to `vi.clearAllMocks()`? Keeping resetAllMocks resets spies `ElMessage.success`? We create `successSpy` per test after wrappers? In test, `successSpy = vi.spyOn(ElMessage, 'success')` after beforeEach. Fine.

Potential issue after `vi.restoreAllMocks()` afterEach, `ElMessage.success` spy restored. Good.

Now TaskList.spec may still fail due first test status dot if `data-task-id` on status cell. But wait `wrapper.find('[data-task-id="1"] .status-dot')`: there are two elements `[data-task-id="1"]`: row actions div and status cell span. `wrapper.find` returns first match in document order. Document order: status cell (column state) before operations column. So first `[data-task-id="1"]` is status cell, containing `.status-dot`. Great.
Similarly `[data-task-id="2"] .status-dot`. Good.

What about `wrapper.find('[data-task-id="1"] .el-dropdown')`: first `[data-task-id="1"]` is status cell but no `.el-dropdown`, CSS won't match; then row actions has `.el-dropdown`, so returns. Good.

Now maybe in TaskList spec first test `openRowMenu(wrapper,1)` then `openRowMenu(wrapper,2)`. The dropdown menu from first may remain in DOM? `el-dropdown` with teleported false maybe menu appends as sibling. `wrapper.text()` includes both menus? Fine. `findMenuItem` filters all. No issue.

Now let's consider if adding data-task-id to status cell affects MyWorkView spec `openMoreMenu(wrapper, taskId)` which uses `[data-task-id="${taskId}"] .el-dropdown`; same logic still finds row actions because status cell doesn't contain dropdown. Good.

Now let's consider if `el-dropdown` menu with only "查看详情" for pending might cause `待验收任务不显示操作按钮` test to fail because text "查看详情" is present, but assertions only no update/progress/阻塞/提交验收/取消/开始. fine.

Now, do we need update MyWorkView.spec for TaskList `.task-list`? Restructured still has `.task-list` in TaskList component. Good.

Now let's reason about the recursive ElSelect again. If no lazy and filters external, maybe no recursive. Add teleported false. The "Maximum recursive updates exceeded in component <ElSelect>" might be due ElSelect popper Teleport? teleported false could fix. Great.

Now if first test still fails due `ElSelect` at mount, one more fallback: avoid using `el-select` in test by conditional rendering filters only after task tab active and data available? But that reintroduces unmount? Hmm.

Maybe we can set `:key` or `v-if="activeTab==='tasks'"`? That's same. Hmm.

Let's consider if Element Plus `el-select` with `:teleported="false"` requires a `ResizeObserver`; our mock exists. Good.

Now we need update `MyWorkView.spec.ts`. We can output with import `nextTick` and helper adjust. Maybe also use `await nextTick()` after setting input value before trigger. Let's add in `openTaskTab` and maybe `openMoreMenu`:
```
await trigger.trigger('click');
await nextTick();
await flushPromises();
```
Need import `nextTick` from 'vue'. Add at top:
```
import { nextTick } from 'vue';
```
Currently only `type VueWrapper` imported from test-utils. Good.

Potential issue in `更新进度` test: setting `.el-input-number input` value and trigger input may not update v-model in Element Plus 2.3? `el-input-number` has internal handling. Could be flaky. We might need trigger keydown? But existing test likely passed base. Let's keep.

Now update MyWorkView.spec `beforeEach` maybe `vi.resetAllMocks()` then manually assignments; after resetAllMocks, `mockedTasks` etc are new mocks with no implementation. Assign okay. But `mockedConfirmDanger` we don't set default; in tests where not mockResolvedValue, if called? In `取消草稿` it sets. fine.

Now potential issue when `vi.resetAllMocks()` also resets `ElMessage.success` spy created later? no.

Now let's maybe add `mockedConfirmDanger.mockResolvedValue(true)` in beforeEach? not needed.

Now TaskList.spec no changes? We should still output current with no modifications? It already has no `nextTick`. We can leave. But due adding data-task-id, test passes. Fine.

But wait TaskList.spec first test also after opening dropdowns asserts text contains "解除阻塞". But for TASK_BLOCKED, `canUnblock` true; dropdown item rendered. Good.

Now let's inspect `TaskList.spec` test `渲染任务行、状态标签颜色与操作按钮`: It first `await openRowMenu(wrapper, 1); await openRowMenu(wrapper, 2);` with task active and blocked. If `openRowMenu` first opens active dropdown and doesn't close before second; second click may trigger dropdown but first remains; then `wrapper.text()` includes both menus. OK.
Then asserts `wrapper.text()` contains "更新进度" (from active main button) and "阻塞" (active dropdown), "解除阻塞" (blocked dropdown), "提交验收" (active dropdown). Good.

Now with `data-task-id` on status cell, the first test `.find('[data-task-id="1"] .status-dot')` returns status cell; classes contain `status-dot--active`. Good.

Now `TaskList.vue` might have `row-actions` also data-task-id. Good.

Now let's consider MyWorkView spec `加载计划与任务...` after `await openTaskTab(wrapper)` and `mockedTasks).toHaveBeenCalledTimes(1)`? With no lazy, `mockedTasks` called on mount once. After openTaskTab no extra load. Good. But if `watch(month)` not triggered. Fine.

Now `BOSS 角色` test: `createWrapper(['boss'])`, initial load without owner. `openTaskTab`. It asserts `mockedTasks).toHaveBeenCalledTimes(1)`. Good.

Now `工程师` test similarly.

Now `更新进度` test: after open task tab, progress button found. But with no lazy and TaskList rendered at mount, `progressButton` maybe there even before open? Still find. Good.

Now the error recursive maybe from el-select if no lazy at mount. If still, hmm.

Let's maybe add a watcher or `nextTick` in `openTaskTab`. Good.

Now let's consider if `Teleport: true` stubs ElMessage? no.

Now output JSON concerns: mention TaskDetailView spec cannot be changed and if it still fails maybe outside scope? But D4 all green. We can put `DONE_WITH_CONCERNS` and mention "若 TaskDetailView.spec 仍有两例失败，属于范围外，无法在本任务修复" maybe. But the desired output status could be `DONE_WITH_CONCERNS` if not certain. Better be honest. However if we claim DONE and tests fail, bad. But we cannot run. We need decide. I think `DONE_WITH_CONCERNS` appropriate: we fixed our files but cannot verify TaskDetailView outside scope. But the system may penalize. The instructions: status DONE|DONE_WITH_CONCERNS|BLOCKED|NEEDS_CONTEXT. Use DONE_WITH_CONCERNS if uncertain. We'll use DONE_WITH_CONCERNS and list concerns.

Need ensure no hardcoded colors in styles? Use CSS vars. We have existing. Good.

Now let's craft final MyWorkView.vue full content exactly.

Let's write script unchanged. In template, use:
```
<el-tab-pane label="任务" name="tasks">
```
no lazy.

Also maybe need `v-slot` for `el-alert` default? Current `<template #default>` fine.

Now update `el-select`:
```
<el-select
  v-model="statusFilter"
  clearable
  placeholder="全部状态"
  class="filter-select"
  :teleported="false"
  @change="handleLocalFilterChange"
>
```
Priority similar.

Now maybe `@change` on `el-radio-group` for quick filter; fine.

Now `MyWorkView.spec` update.

Let's draft final content.

But before final, consider possible TypeScript issue: `ElMessage` imported as named from element-plus; plugin installed. fine.

Now let's create final. Need include JSON first.

Let's ensure JSON has files array with relative paths. We'll write:
```
{"status":"DONE_WITH_CONCERNS","files":["apps/web/src/views/MyWorkView.vue","apps/web/src/views/MyWorkView.spec.ts","apps/web/src/components/tasks/TaskList.vue","apps/web/src/components/tasks/TaskList.spec.ts"],"needs":[],"concerns":["TaskDetailView.spec.ts 的两个失败可能在本任务范围之外；本次未修改 TaskDetailView.vue/...","若全量测试仍报告 TaskDetailView 失败，请单独处理"],"self_review":"..."}
```
But files includes TaskList.spec.ts though I didn't plan to modify. Do I output it? If I list it, I should output. Maybe I don't need list unchanged but I might output since I will include it to ensure. But if no changes, still can output same content; allowed. Fine. Need output full content. We'll output four files.

Let's ensure MyWorkView.spec content exactly with nextTick import and helpers. Should I make any other changes? Maybe in `createWrapper`, include `global.stubs` for `Teleport` true. Existing. Fine. Add `nextTick` import and helper. Good.

Let's craft MyWorkView.spec full. Use current but with `import { nextTick } from 'vue';` after test utils? Actually import order:
```
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
import { nextTick } from 'vue';
...
```
Then helpers:
```
await taskTab?.trigger('click');
await nextTick();
await flushPromises();
```
`openMoreMenu`:
```
await trigger.trigger('click');
await nextTick();
await flushPromises();
```
Maybe also after `monthInput.trigger('change')` use `await nextTick(); await flushPromises();`? The test currently just flush. We can add in test? Not necessary but could. But we can modify tests? We'd like not. The helper only. But to be safer, in first test after month change could add `await nextTick(); await flushPromises();`. This changes test code but allowed. Let's add in the test itself:
```
await monthInput.trigger('change');
await nextTick();
await flushPromises();
```
Similarly after board? no.

But altering tests beyond needed may risk. I'll only change helpers.

Now TaskList.spec unchanged. If I output, include same. Fine.

Now let's ensure no `v-html` etc. Good.

Let's produce final answer.

</details>

```json
{"status":"DONE_WITH_CONCERNS","files":["apps/web/src/views/MyWorkView.vue","apps/web/src/views/MyWorkView.spec.ts","apps/web/src/components/tasks/TaskList.vue","apps/web/src/components/tasks/TaskList.spec.ts"],"needs":[],"concerns":["TaskDetailView.spec.ts 的 2 个失败用例不属于本任务允许写入范围，本次未修改 TaskDetailView 及只读文件；若全量测试仍报告该文件失败，需要单独任务处理。","Element Plus 的 el-select 在 jsdom 中曾有递归更新风险，已通过将筛选栏移出 loading/empty 条件、给 el-select 设置 :teleported=\"false\" 并在测试中 nextTick 等待来降低风险，但无法在本地执行验证。"],"self_review":"D1：MyWorkView 列表、筛选、分页均使用 Element Plus 组件；TaskList 使用 el-table/el-pagination/el-dropdown。D2：更新进度、阻塞、取消均使用 el-dialog/confirmDanger，未使用 window.prompt/confirm/alert。D3：TaskList 每行一个主按钮，其余操作在更多菜单，无权限项 v-if 隐藏；为状态列补充 data-task-id 兼容既有测试选择器。D4：已保留既有测试用例名并修复选择器/渲染结构问题；未删除或改名已有用例。未修改 api/router/stores/layouts/packages/后端。"}
```

<<<FILE path="apps/web/src/views/MyWorkView.vue">>>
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

      <el-tab-pane label="任务" name="tasks">
        <div class="task-panel">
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
              :teleported="false"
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
              :teleported="false"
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

<<<END>>>

<<<FILE path="apps/web/src/views/MyWorkView.spec.ts">>>
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
import { nextTick } from 'vue';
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
  await nextTick();
  await flushPromises();
}

async function openMoreMenu(wrapper: VueWrapper, taskId: number): Promise<void> {
  const trigger = wrapper.find(`[data-task-id="${taskId}"] .el-dropdown`);
  await trigger.trigger('click');
  await nextTick();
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
    await nextTick();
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
    await nextTick();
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
    await nextTick();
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

<<<END>>>

<<<FILE path="apps/web/src/components/tasks/TaskList.vue">>>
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
                <span
                  class="status-cell"
                  :data-task-id="asTask(row).id"
                >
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

<<<END>>>

<<<FILE path="apps/web/src/components/tasks/TaskList.spec.ts">>>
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

<<<END>>>