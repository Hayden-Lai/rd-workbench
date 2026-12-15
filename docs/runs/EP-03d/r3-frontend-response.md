# EP-03d 第 3 轮 frontend 原始回复（2026-12-15 22:30:59 北京时间）

<details><summary>思考过程</summary>

We need respond to task EP-03d. We need fix recursive updates in ElSelect and ElDropdown in tests. Must not modify outside allowed files. Allowed: TaskDetailView.spec.ts, TaskDetailView.vue, TaskDetailProps.vue, TaskDetailProps.spec.ts.

Need understand root cause. We have current files from previous round. Review says TaskDetailProps.vue: ElSelect change triggers saveEdit, on success emits saved, parent TaskDetailView onTaskSaved calls load() and loadExtra(). load() re-fetches task from mocked getTaskDetail; but getTaskDetail mock returns task with priority P2 (original) not P0. Wait test inline edit expects patch called with priority P0 and success. However after patch success, emit('saved') -> parent load() -> getTaskDetail resolves makeTask() default priority P2? In beforeEach getTaskDetail mockResolvedValue(makeTask()), but test override with makeTask({status:'draft',priority:'P2'}). So load returns priority P2; prop task changes back to P2. editingField null? saveEdit sets editingField null before emit. But child still has editTextValue ref P0; ElSelect v-model editTextValue. The prop task priority P2 is used only display when not editing. Since editingField null, display shows P2. The recursive issue maybe v-model and change double triggering? Let's analyze deeply.

We need satisfy tests and no unhandled errors. We must avoid modifying tests? We may modify allowed tests but cannot delete test names/assertions specified. We can adjust tests to interact better? The requirement says "严格按 docs/specs/EP-03d.md 做最小修改，不重写。只写允许范围内的文件，已有测试用例名不得删除，不用 any/@ts-ignore/v-html/window.prompt/window.confirm." It allows modifying spec. We can change test implementation but not delete or relax assertions: "不得用 stub 替换 ElSelect/ElDropdown 来掩盖问题；不得删除或放宽断言「patch 被以 { priority: 'P0' } 调用」「提示 已保存」；不得删除用例名；不用 skip/only."

We need fix actual code, not cheat.

Root cause of "Maximum recursive updates exceeded in component <ElSelect>" likely because @change is triggered both by update:modelValue and change in test, causing two saveEdit calls? But editSaving guard should prevent second. However test emits update:modelValue then change before await; these events are synchronous on component, setting v-model editTextValue and then calling scheduleSave. Current version after last round added scheduleSave with nextTick? Wait current files show TaskDetailProps.vue uses scheduleSave for all fields: onPriorityChange -> scheduleSave; scheduleSave does nextTick(() => { if editingField value field void saveEdit(); }). Previous version maybe had direct save. The review says remove nextTick etc. We need do proper fix.

Let's understand Vue/Element Plus behavior. In TaskDetailProps template:
- Priority row click -> startEdit('priority') sets editingField='priority', editTextValue=props.task.priority (P2).
- renders el-select v-model="editTextValue" @change="onPriorityChange" @keydown.esc...
In test:
```
const select = wrapper.findComponent({ name: 'ElSelect' });
select.vm.$emit('update:modelValue', 'P0');
select.vm.$emit('change', 'P0');
```
First emit update:modelValue: v-model listens update:modelValue, setting editTextValue = 'P0'. Does @change listener fire? No, @change is "change" event, not update. So onPriorityChange not called yet. Second emit change: onPriorityChange calls scheduleSave. scheduleSave nextTick then saveEdit.

Now saving occurs. saveEdit builds body priority=editTextValue='P0', editSaving true, patch mock resolves {}, then editingField=null, ElMessage.success, emit('saved'). Parent onTaskSaved -> void load(); void loadExtra(). load() sets loading true (maybe not since already false), error, then await getTaskDetail -> returns task (same object? In test getTaskDetail mockedResolvedValue task; load sets task.value = result). But before load, task was same object P2? We don't mutate task object, so task.value remains P2. Then load after await shows task. In child, props.task priority remains P2. The editingField already null. So no change to editTextValue. Why recursive? Wait ElSelect component itself may have internal watcher for modelValue changes. After we set editTextValue to P0 via update:modelValue and later maybe because parent v-model (editTextValue ref) changed, ElSelect updates its internal selected label, etc. No loop.

But the error says recursive updates in ElSelect. Could be due to @change handler (onPriorityChange) calling saveEdit which sets editingField null while currently processing change event. That removal of el-select causes component update, but shouldn't recursive. The maximum recursive update may stem from v-model syncing and @change both changing same state. In test, both emitted. But actual user interaction with Element Plus: clicking option triggers both update:modelValue and change events. The @change saveEdit then immediately closes edit mode, unmounts select. Could cause recursive? Hmm.

But note current TaskDetailProps.vue uses scheduleSave with nextTick. Review says nextTick not enough. But might be the source of unhandled ElDropdown recursive too? ElDropdown issue likely unrelated, maybe due to handleCommand nextTick in parent from previous round. Review says restore handleCommand sync. Current TaskDetailView.vue still has handleCommand with nextTick:
```
function handleCommand(command: string): void {
  void nextTick(() => {
    if (command === 'progress') ...
```
This caused test '取消草稿走 confirmDanger' maybe timing. Need restore sync. We can modify.

But more crucial: We need fix ElSelect recursive error across MyWorkView.spec.ts too? MyWorkView uses ElSelect maybe in the same TaskDetailProps? Actually MyWorkView.spec failing due to recursive in ElSelect originated while running MyWorkView tests, probably because TaskDetailProps component is used somewhere? MyWorkView may include TaskDetailView? No, MyWorkView probably imports TaskDetailProps? The error "Maximum recursive updates exceeded in component <ElSelect>" in MyWorkView.spec maybe due to global Element Plus install and same issue in another view using ElSelect with v-model and save reload? But we can only modify allowed files, not MyWorkView. However MyWorkView tests failing because a component in MyWorkView has exact same pattern? Need inspect? We don't have MyWorkView source. But likely MyWorkView view uses a shared component? The error mentions ElSelect and ElDropdown, and many unhandled errors. It may be caused by TaskDetailProps.vue or TaskDetailView.vue being imported indirectly? But MyWorkView.spec shouldn't import TaskDetailView? Let's think: MyWorkView.vue may contain list with inline editing using ElSelect similar to TaskDetailProps? But we can't modify MyWorkView. The task only allows TaskDetail files. However test command runs all tests, MyWorkView failures must be resolved by our allowed files? Maybe the recursive error in MyWorkView is actually global and caused by our TaskDetailProps modifications? Wait previous round review says after our changes, tests fail in MyWorkView too. Before our changes, maybe MyWorkView passing? The previous version of TaskDetailProps might not have scheduleSave nextTick. Our changes to TaskDetailProps.vue could somehow affect MyWorkView if MyWorkView imports TaskDetailProps? Unlikely. But MyWorkView might import TaskDetailProps? Not likely. However the test errors from MyWorkView mention "Maximum recursive updates exceeded in component <ElSelect>" and "ElDropdown". Could be from MyWorkView's own inline edit code, not our files. But task EP-03d only about TaskDetail; why MyWorkView now failing? Maybe our modifications to TaskDetailView.spec cause test pollution across files? The unhandled errors from TaskDetailView.spec can bleed? Vitest runs files in same process? Vite test may isolate by default? But unhandled errors are tracked per file, but global? The MyWorkView failures maybe pre-existing and triggered by same Element Plus recursion from previous task code? We need not fix MyWorkView, but DoD says whole test suite no unhandled errors. But only allowed files. If MyWorkView failures are caused by our allowed files' existing pattern, changing only TaskDetail files may not fix MyWorkView. But maybe current test run included MyWorkView because all tests, and MyWorkView was passing before our changes? We need parse previous review: It lists MyWorkView 7 failures alongside TaskDetail 1 failure. That was after previous round. We don't know before. The task says specifically "apps/web 的 TaskDetailView.spec.ts 全部通过、无 Unhandled Errors；lint、typecheck、build 通过。" It doesn't mention MyWorkView. But general DoD says pnpm test all green? The task card says DoD D1 inline edit test passes and no Unhandled Errors; 通用 all green. We need strive but can't modify MyWorkView. Maybe MyWorkView is affected by global unhandled errors from our TaskDetailView.spec due to test pollution? Wait Vitest with threads? If test files share environment, unhandled errors from TaskDetailView could be attributed to subsequent MyWorkView. The error list says "This error originated in src/views/MyWorkView.spec.ts" and "latest test that might've caused the error is ... MyWorkView". So MyWorkView has its own recursive errors. Could be an existing issue unrelated, but the reviewer included it because full test failed. But task scope says "apps/web 的 TaskDetailView.spec.ts 全部通过、无 Unhandled Errors". We may not be responsible for MyWorkView. However DoD general requires `pnpm test` all green, but maybe we should note concern. We should not modify MyWorkView. The output will be reviewed; if MyWorkView still fails due to outside scope, maybe status DONE_WITH_CONCERNS. But maybe the same root cause is in MyWorkView and can't be fixed from allowed files. We cannot modify MyWorkView. But maybe we can avoid affecting MyWorkView by ensuring our test changes don't leave global error handlers causing cross-file contamination? Unlikely.

Let's first focus on TaskDetailView.spec and TaskDetailProps. Need implement proper fix.

Key review points:
1. "在 saveEdit 成功后不要立即通过父组件 load() 覆盖正在编辑的字段值；改为仅更新本地 task 副本中对应字段，或让父组件在保存完成后延迟到编辑结束再刷新。更稳妥：TaskDetailProps 内部维护 editTextValue，saveEdit 成功后 emit('saved', { field, value })，父组件只更新 task 对应字段而不触发整个 load()；或保存成功后先退出编辑态再 load()。"
2. "恢复 handleCommand 为同步调用 openProgressModal/openBlockModal/openCancelTask"
3. "移除 nextTick 包装，改为在 saveEdit 内部对当前编辑字段做幂等保护（如保存中标志 editSaving 已存在），并确保保存成功后先退出编辑态再触发父组件刷新。"

We need design minimal modification to TaskDetailProps.vue and TaskDetailView.vue.

Current TaskDetailProps:
- Has editTextValue, editNumberValue, ownerSelectValue.
- saveEdit calls patch then editingField = null, ElMessage.success, emit('saved') with no payload.
- scheduleSave uses nextTick.
- Parent onTaskSaved calls load(); loadExtra().

Potential issue: Emits 'saved' after editingField null. Parent load() re-fetches task and sets task.value, causing child prop `task` object to change. Since editingField null, no v-model in child tied to task except display. But if the same task object is returned, Vue may not see change. If new object, props.task changes. The ElSelect is no longer rendered (editingField null). Hmm why recursive in ElSelect then? Could be because saveEdit is called while ElSelect's change event is being processed. At that moment ElSelect's internal state update may still be in progress. We set editingField=null, causing ElSelect unmount; Vue may get stuck. But more likely the @change and v-model update cycles. In test, we emit update:modelValue then change. In actual Element Plus, `change` event is emitted after `update:modelValue`. If our `@change` handler immediately removes the select from DOM, we might interrupt Element Plus's event handling? But should not cause recursive error; could cause "Maximum recursive updates exceeded" in ElSelect due to update:modelValue causing v-model to set editTextValue, then change handler schedule nextTick saveEdit -> after nextTick, saveEdit closes edit; no loop. But maybe `v-model` also has default `update:modelValue` listener from Vue that sets `editTextValue`; when `change` fires, `onPriorityChange` calls saveEdit after nextTick. In saveEdit, we set `editingField = null` and emit 'saved'; parent load() sets task.value to new object. If new object has priority P2, but editTextValue remains P0. The ElSelect unmounts. No loop.

Why Maximum recursive updates exceeded? Could be because `editTextValue` is used by multiple fields? During saveEdit, after patch success, we set editingField null but also `editTextValue` remains P0. Then when row for priority renders non-edit, it displays `task.priority` (P2). Not editTextValue. No loop.

Maybe the issue is in saveEdit itself: `scheduleSave` uses `nextTick` then `saveEdit`. When saveEdit starts, it sets `editSaving = true`. But before that, while `nextTick` callback awaits, the test triggers both events. The first `update:modelValue` sets `editTextValue` to 'P0'. The second `change` calls `scheduleSave('priority')`, which queues `saveEdit` for next tick. In the same test, after `flushPromises`, `saveEdit` runs. It calls `patch`, which resolves. Then it sets editingField null. Then `emit('saved')` triggers parent `load()`. Parent `load()` sets loading true? It does `loading.value = true;` then awaits getTaskDetail. But getTaskDetail already resolved? `mockResolvedValue` returns a new promise each call; `await` yields. This may cause render cycles. On completion, task.value set. No recursive though.

But unhandled errors mention ElDropdown too. The ElDropdown recursive might be because parent handleCommand uses nextTick inside dropdown command handler. In test '取消草稿走 confirmDanger', they emit command, then nextTick callback runs maybe after flushPromises? Let's analyze current TaskDetailView.vue has:
```
function handleCommand(command: string): void {
  void nextTick(() => {
    if (command === 'progress') ...
```
Test:
```
dropdown.vm.$emit('command', 'cancel');
await flushPromises();
expect(vi.mocked(confirmDanger)).toHaveBeenCalled();
```
`$emit` on ElDropdown triggers handleCommand synchronously? It calls handleCommand(command), which schedules nextTick. Then flushPromises awaits microtasks, including nextTick? nextTick is a microtask? Vue nextTick uses promise.then. flushPromises flushes all microtasks. So callback should run. confirmDanger mock resolves true, then confirmCancelDraft awaits and transitionTask called. But in current test, after first `await flushPromises()`, expects confirmDanger called; probably passes. But the recursive ElDropdown error? Could be because handleCommand has nextTick delayed causing dropdown state update? Maybe not.

However a major clue: Test uses `wrapper.findComponent({ name: 'ElDropdown' })` and emits `command` directly on dropdown component. In Element Plus, ElDropdown's command event maybe listens to child menu item; emitting directly may conflict with internal update. The "Maximum recursive updates exceeded in component <ElDropdown>" could be caused by test directly emitting command while dropdown is open? But in previous task, EP-03b failed because stub ElDropdown? They said don't introduce stub. Maybe root cause is the test pattern itself: `$emit` on ElDropdown bypasses real user interaction causing recursive. The spec requires don't stub but perhaps we can change test to open dropdown and click real item? Requirement says "用真实的下拉选项点击" as one option. The spec says "分别试「只 emit update:modelValue」「只 emit change」「用真实的下拉选项点击」..." and "不得用 stub 替换 ElSelect/ElDropdown 来掩盖问题". So we should update tests to use real interactions rather than directly emitting component events? Actually the previous test uses `$emit` and caused recursion? The task wants us locate. We are allowed to modify tests. Maybe the correct fix is to change test interaction for ElSelect from `$emit` to actual clicking option, and for ElDropdown to open and click real item. But the reviewer said "不要用 stub 替换 ElSelect/ElDropdown". Real interaction is good. But the current test's direct $emit might be causing recursive updates in jsdom because it bypasses Element Plus internals. The spec explicitly asks to try real dropdown option click. We need implement that.

But we also need ensure no Unhandled Errors, not just pass. The error "Maximum recursive updates exceeded in component <ElSelect>" might be triggered by test's direct `$emit('update:modelValue')` plus `$emit('change')` while component is in the middle of something? The spec suggests "只 emit update:modelValue" and "只 emit change" vs real click. That is exploratory. We need choose stable fix.

Let's check current TaskDetailProps.spec, for planDays test uses `input.vm.$emit('update:modelValue', 3); input.vm.$emit('change', 3);` and apparently TaskDetailProps.spec is not in failed list? It might have passed because no ElSelect. But MyWorkView spec failing with ElSelect suggests other components perhaps use pattern. Not our scope.

We can update TaskDetailView.spec to use real interactions:
- For priority edit:
  1. click row `[data-test="prop-priority"]` -> editing mode.
  2. find ElSelect component or `.el-select` wrapper, trigger click to open dropdown.
  3. find `el-option` or option elements and click the desired option. In Element Plus, options are rendered in a popper/teleport. The global stubs has `Teleport: true`, so teleport content maybe not in wrapper but actual body? `Teleport: true` means teleport stub? In VTU, `Teleport: true` stubs teleport but content may render inline? Need know. Usually to test Element Plus select, you can `const select = wrapper.findComponent({ name: 'ElSelect' }); await select.vm.$emit('update:modelValue', 'P0'); await select.vm.$emit('change', 'P0');` is common but can cause recursion? Actually many tests do this. But ElSelect might recursively update if both v-model and change emitted? In component, `v-model` on `editTextValue` and `@change` handler. Emitting update only changes ref; emitting change triggers save. Could be okay. The recursive error maybe because after save, parent load re-fetches and sets task => child prop changes while ElSelect still mounted; but unmount soon. Hmm.

Let's inspect Element Plus ElSelect recursion possible cause: In Vue, if a component emits `update:modelValue` during parent render? But test manually emits outside render. The error "Maximum recursive updates exceeded in component <ElSelect>" can occur when a watcher updates modelValue and triggers change which updates modelValue etc. Our v-model is local ref; change handler saveEdit eventually sets editingField null, causing ElSelect unmount; no loop.

Could be due to `scheduleSave` using `nextTick` and checking `editingField.value === field`, then `saveEdit` sets `editingField.value = null` inside async after patch. If patch mock resolves immediately, but `editingField` might still be field. No loop.

Wait the current TaskDetailProps.vue from "上一轮写入" actually uses `scheduleSave` for all fields. Is that from previous round? Yes. The review says remove nextTick. We need change to direct onChange handlers? Let's think.

Maybe the recursive ElSelect error is from `ElSelect` component itself when both `v-model` and `@change` are used with a local value that is also changed by parent prop reload. In TaskDetailProps, `editTextValue` is local, not tied to `props.task.priority`. The only connection is startEdit sets editTextValue to props.task.priority. After save, editTextValue stays P0. No prop -> local watcher.

But if parent `load()` replaces `task` prop and the component re-renders, `startEdit` is not called because editingField null. No effect. So no.

Could there be another ElSelect in TaskDetailView? Only owner and priority in TaskDetailProps, plus maybe no other ElSelect. The ElSelect error in TaskDetailView.spec is on priority. The test emits `$emit('update:modelValue', 'P0')` and `$emit('change', 'P0')`. Maybe the first emit triggers v-model update to editTextValue 'P0'. The second emit triggers onPriorityChange -> scheduleSave nextTick -> saveEdit. In saveEdit, `body.priority = editTextValue.value` (P0). Good. But after `patch`, `emit('saved')` -> parent load -> getTaskDetail returns original `task` object with priority P2. But `task` object in test is same `const task = makeTask(...)`. `getTaskDetail` mock returns `task`; `load` assigns `task.value = await getTaskDetail`. That is same object reference. Vue reactive sees same reference? If same object assigned to ref, `task.value = task` may not trigger changes because same object reference. Actually `ref` setter checks `value !== newValue`; same object no trigger. So parent doesn't re-render at all after load if same object. In test, getTaskDetail returns same task object. So no prop change. But in real app load returns a new object from API. In test recursion still occurs? The recursion error occurred in test; same object might not trigger parent update, so why recursive? Could be `ElMessage.success` perhaps causing recursion? Unlikely.

Maybe the current test fails because `patch` mock resolves {}; `editSaving` true, then finally false. But there is no `await` before expect? They do await flushPromises. Maybe `scheduleSave` nextTick causes saveEdit after flushPromises, and then sequence? Actually if `saveEdit` runs after nextTick inside flushPromises, it calls `patch`, which is a mocked `vi.fn()` returning Promise.resolve({}). Then `await patch` yields. Then sets editingField null. Then `ElMessage.success`. The test's `flushPromises()` should flush all. But maybe `scheduleSave` schedules `saveEdit` via `nextTick`; `nextTick` callback is a microtask, `flushPromises` flushes; saveEdit starts and hits await patch; then `flushPromises` may already have resolved? Vue test-utils flushPromises uses `setTimeout`? It flushes promise queue multiple times, likely waits. The error might be due to unhandled promise from `saveEdit` called without await (void saveEdit) and patch rejection? But patch resolves.

Let's look at unhandled errors count 627 from previous run. These include many `Maximum recursive updates exceeded in component <ElDropdown>` attributed to multiple tests. Could be because after a test triggers `handleCommand` with `nextTick`, the `handleCommand` async callback continues after test end/unmount causing errors. The recursive errors might stem from parent `load()` called from onTaskSaved after component unmounted? But no.

Maybe we should not dwell; we need produce a robust fix. Let's design a minimal, coherent solution that addresses review points:
- In TaskDetailProps.vue:
  - Remove `nextTick` import if not needed.
  - Make event handlers call `saveEdit` directly? But need avoid duplicate PATCH if both update:modelValue and change events occur? In Element Plus, `@change` is fired once after v-model update. `v-model` doesn't call @change. So direct `onPriorityChange() { void saveEdit(); }` is sufficient. But for owner/date/input-number, change event similarly. We can call `void saveEdit()` directly.
  - Add idempotency: saveEdit already `if (!field || editSaving.value) return`; set editSaving true. Good. But if `change` fires while a previous save for same field is in progress, it returns. That's fine. No nextTick.
  - After successful patch: set `editingField.value = null` first, then emit `saved` with payload `{ field, value }`? But parent currently emits no payload and method `onTaskSaved` no args. We can change parent to accept payload and update task locally instead of full reload. This avoids load causing re-render. But we also want task display updated. We can update task.value's fields locally. Since `task` is a ref of TaskDetail, we can assign object fields. Need handle mapping camelCase/snake_case values:
    - priority -> task.priority = value
    - startDate -> task.startDate = value
    - dueDate -> task.dueDate = value
    - planDays -> task.planDays = value
    - owner -> need update ownerId and ownerName? We have ownerOptions with displayName. We can update `ownerId` and maybe `ownerName` to option displayName. But loadExtra maybe needed? ownerName field on TaskDetail. parent has ownerOptions. But not critical for tests? We should update for consistency. Could alternatively keep full reload? But reviewer said don't full reload immediately. We'll implement local update.
  - Emit payload `(field: EditField, value: string | number)`. In parent, `onTaskSaved(field, value)` update task.value accordingly, no `load()`. But if we update task.value object, we need ensure TaskDetailProps receives updated prop and display correct. For priority test, after save, parent task priority becomes P0, and props.task priority P0. The display (not editing) will show P0. Good. No recursive reload.
  - But what about ownerName update? We can accept payload with display name? For owner maybe emit value number; parent updates ownerId and ownerName from ownerOptions. Simpler: in parent `onTaskSaved(field, value)`:
    - priority: `task.value.priority = String(value)`
    - startDate: `task.value.startDate = String(value)`
    - dueDate: `task.value.dueDate = String(value)`
    - planDays: `task.value.planDays = Number(value)`
    - owner: `task.value.ownerId = Number(value);` and set ownerName from ownerOptions find.
  - But parent task is not deeply reactive? task is ref object, mutate property should be reactive.

  - Still need `loadExtra` on owner maybe? No.

  - Remove `scheduleSave` and all `onXxxChange` wrappers? We can have functions:
    ```
    function onOwnerChange(): void { void saveEdit(); }
    function onPriorityChange(): void { void saveEdit(); }
    ...
    ```
    Could call `@change="saveEdit"` directly in template? However `saveEdit` expects no args; Element Plus passes value argument, but saveEdit ignores. Could use `@change="onPriorityChange"`. Better keep wrappers for clarity. Remove `scheduleSave`.

  - In `saveEdit`, after successful patch:
    ```
    const savedField = field;
    const savedValue = ...
    editingField.value = null;
    ElMessage.success('已保存');
    emit('saved', savedField, savedValue);
    ```
    But we need determine savedValue for each field. We can compute before patch:
      `const savedValue: string | number = ...;`
      After patch, use savedField and savedValue.
    For owner, savedValue = ownerSelectValue.value as number; body.owner_id. For planDays, savedValue = editNumberValue.value; body.plan_days. For dates, savedValue = editTextValue.value; body.start_date/due_date. For priority, savedValue = editTextValue.value; body.priority.
  - We also need emit type:
    `const emit = defineEmits<{ saved: [field: EditField, value: string | number] }>();`
  - In parent template, `@saved="onTaskSaved"` passes args automatically. Update function signature accordingly.

  - Also fix `handleCommand` in TaskDetailView.vue: restore synchronous:
    ```
    function handleCommand(command: string): void {
      if (command === 'progress') openProgressModal();
      else if (command === 'block') openBlockModal();
      else if (command === 'cancel') openCancelTask();
    }
    ```
    Remove `nextTick` import from vue if unused? TaskDetailView.vue currently imports `nextTick` solely for handleCommand. After restoring, remove nextTick from import. Check if used elsewhere: search in script; only handleCommand. Yes remove.

  - In TaskDetailView.vue, `onTaskSaved` now receives args:
    ```
    function onTaskSaved(field: 'priority' | 'startDate' | 'dueDate' | 'planDays' | 'owner', value: string | number): void {
      const current = task.value;
      if (!current) return;
      if (field === 'priority') current.priority = String(value);
      else if (field === 'startDate') current.startDate = String(value);
      else if (field === 'dueDate') current.dueDate = String(value);
      else if (field === 'planDays') current.planDays = Number(value);
      else if (field === 'owner') {
        current.ownerId = Number(value);
        const option = ownerOptions.value.find((item) => item.id === Number(value));
        if (option) current.ownerName = option.displayName;
      }
    }
    ```
    We need type for field maybe import `EditField`? It's local in TaskDetailProps not exported. Could define union in parent. Or use string. But we know fields. Use type:
    `type TaskDetailEditableField = 'priority' | 'startDate' | 'dueDate' | 'planDays' | 'owner';`
    function arg field with that type. emit from child is typed as that union. Parent handler accepts that.
    But the emitted event name `saved` in defineEmits with tuple. Template `@saved="onTaskSaved"` will pass args; type inference okay.
  - Also `loadExtra` maybe not needed for these fields; we can drop. But ownerName update from ownerOptions enough; createdBy unchanged. Start/end etc no extra. So `onTaskSaved` doesn't call load/loadExtra. But in title edit, still calls load and loadExtra; that's fine and not relevant to ElSelect. Could leave.
  - Note: original `onTaskSaved` was used after TaskDetailProps saved to reload task; now local update. Good.

Now tests:
- In TaskDetailView.spec, currently emits update:modelValue and change. We may adapt to real interaction. But if code fix works, current test may still pass without changing? We need ensure no unhandled errors. The direct `$emit` may still cause recursion? Let's reason with new code:
  - `@change="onPriorityChange"` calls `void saveEdit();` directly. In test:
    ```
    select.vm.$emit('update:modelValue', 'P0');
    select.vm.$emit('change', 'P0');
    await flushPromises();
    ```
    First emit update sets editTextValue to P0. No handler. Second emit change calls onPriorityChange -> saveEdit synchronously starts. saveEdit sees editSaving false, builds body, sets editSaving true, calls `patch(...)` (async). It returns promise. Execution yields at await. `patch` mock resolves immediately. Microtasks flush. saveEdit resumes, editingField=null, ElMessage.success, emit saved. Parent updates task priority to P0. No load. No recursive. Should be fine.
  - But what about direct `$emit('change')` after `update:modelValue`: no duplication because only change handler. Good.
  - Could there be an issue with `ElSelect` internal watcher seeing modelValue change and then `change` emitted by test, but that's normal. No loop.

- ElDropdown unhandled errors: We restore handleCommand sync. But test still `dropdown.vm.$emit('command','cancel')`. Does that cause recursion? In current parent, `@command="handleCommand"` on ElDropdown. The test emits `command` on ElDropdown component. This should call handleCommand synchronously. `openCancelTask` for draft (not cancelNeedsReason) calls `confirmCancelDraft()` which awaits confirmDanger. That's async but flushPromises handles. No nextTick. Should not cause recursion. But previous unhandled ElDropdown recursive might be because handleCommand nextTick plus test maybe leaves component? Restored sync likely fixes.

- But we also should consider changing tests to use real interactions for dropdown and select to avoid direct `$emit` causing Element Plus weirdness. The spec says "不得用 stub 替换 ElSelect/ElDropdown". We can keep direct $emit if it passes. But the spec request says "分别试「只 emit update:modelValue」「只 emit change」「用真实的下拉选项点击」" meaning we should root cause. In our solution, we can update test to only emit change? But we need v-model updated before save, otherwise editTextValue remains P2. We could emit only update:modelValue and not change? But @change is what triggers save. In real Element Plus, change event fires after v-model. If we only emit change with value, our handler doesn't know value. So test must either set v-model via `setValue`? For ElSelect, `setValue` maybe not supported. We can use `select.find('input').setValue('P0')`? Hard.

Maybe better: use `select.vm.$emit('update:modelValue', 'P0')` then `select.vm.$emit('change', 'P0')` is standard. With our code it should be fine. But the unhandled ElSelect error in previous run might have been because `scheduleSave` nextTick and parent reload. Not direct emit. So keep as is.

But MyWorkView errors: Could our changes to TaskDetailProps.vue somehow fix MyWorkView if MyWorkView uses a similar component? Wait MyWorkView failing all 7 with ElSelect recursive. Does MyWorkView import TaskDetailProps? Maybe not. But maybe MyWorkView uses `TaskDetailProps`? Let's check likely: MyWorkView is list of tasks, not detail. It may use components `TaskTable` or `TaskCard` with inline editing? The ElSelect recursive in MyWorkView likely from its own code, not allowed. The previous run included MyWorkView failures perhaps because our allowed files' modifications caused them? Our modifications only in TaskDetail files, not used by MyWorkView. So why would MyWorkView fail after our changes? It should be unchanged and maybe was failing before. But the task's DoD says all tests? Let's inspect previous review: "Test Files 2 failed | 58 passed (60); Tests 8 failed | 318 passed (326); Errors 627 errors". It includes MyWorkView failing. The task was EP-03d about TaskDetail; the reviewer noted MyWorkView failures. Maybe our changes to TaskDetailView.spec causing global unhandled errors that Vitest attributes to MyWorkView? But the MyWorkView tests themselves failed with recursive ElSelect. They might also have that error before but the full suite was not run? Could be previous pass? We don't know. The task only allows TaskDetail files, so we might not be able to fix MyWorkView. But perhaps MyWorkView's recursive ElSelect is caused by an existing TaskDetailProps? No.

Let's check if TaskDetailProps is imported in MyWorkView? We don't have file. But MyWorkView.spec would import MyWorkView.vue, which may import `TaskDetailProps`? Unlikely; a list view won't import task detail props. So no.

Then what caused MyWorkView recursion? It may be unrelated and pre-existing. But the review included it because full test failed. Could be because our previous modifications to TaskDetailProps.vue introduced `scheduleSave` pattern that is copied? No, MyWorkView not using TaskDetailProps. But perhaps the review listed MyWorkView failures because our changed test files execute in same test run and unhandled errors from TaskDetailView.spec contaminated the process? However MyWorkView tests themselves fail with `Maximum recursive updates exceeded in component <ElSelect>`, not just unhandled. That's their own.

Maybe we need to modify only allowed files; if MyWorkView still fails, we should report concerns and status DONE_WITH_CONCERNS. But maybe we can make TaskDetail fixes and run all tests; MyWorkView may pass if its failure was actually caused by shared ElementPlus plugin mock? Wait both spec files use `vi.mock('element-plus', async (importOriginal) => { ... ElMessage ...})`. In Vitest, mocks are per file unless `vi.mock` is hoisted and isolated? Each test file has isolated module graph by default? Vitest runs each file in separate environment, so not affected. So MyWorkView failure is independent.

We need not fix MyWorkView if not in scope. But DoD general says `pnpm test`; but maybe MyWorkView failure was introduced by previous task and not expected? Hmm.

Could there be an allowed way to fix MyWorkView through TaskDetailProps? No.

Let's read task card: "只做本任务；只写允许范围内的文件" and "DoD D1 行内编辑用例通过且无 Unhandled Errors". So focus.

Need also ensure no `innerHTML`/`v-html` in our files; we won't.

Now, we must output full contents for allowed files. We can modify TaskDetailView.spec.ts, TaskDetailView.vue, TaskDetailProps.vue, TaskDetailProps.spec.ts. The spec for TaskDetailProps may need minor update due to emit signature? It doesn't assert emit, so fine. But we can leave it. However we might want to update TaskDetailProps.spec to use real interactions or adapt to no nextTick. The existing spec passes likely. But the test '草稿任务编辑计划人天调用 PATCH' emits update and change on ElInputNumber; with new direct save, should pass. It also has ElSelect in "进行中任务不渲染编辑图标" no issue. We could leave as is. But we need ensure no unhandled errors. The TaskDetailProps.spec didn't fail previous? It might not have been in failed list. But we should maybe update it for consistency? Not necessary. But we may update its test if using direct events still okay. We'll output unchanged or maybe minimal type changes if emit changed? The component's emit signature changed, but test doesn't rely. No typecheck issue because fallback type? Parent template might typecheck. We need ensure typecheck passes.

Let's formulate changes precisely.

### TaskDetailProps.vue modifications

Imports: remove `nextTick` (currently imports computed, nextTick, ref). After removing scheduleSave, nextTick unused. So `import { computed, ref } from 'vue';`.

Emit:
```
const emit = defineEmits<{
  saved: [field: EditField, value: string | number];
}>();
```
`EditField` is already type.

Remove `scheduleSave` function.
Update handlers:
```
function onOwnerChange(): void {
  void saveEdit();
}

function onPriorityChange(): void {
  void saveEdit();
}
...
```
Actually template currently uses `@change="onOwnerChange"` etc. We keep handlers.

In `saveEdit`, after validation and building body, before patch we can compute the value to emit. We need field and value typed. Currently `body` built but no savedValue. Add `let savedValue: string | number;` set in each branch:
```
let savedValue: string | number;
let body: Record<string, unknown> = {};
if (field === 'priority') {
  body.priority = editTextValue.value;
  savedValue = editTextValue.value;
} else if ...
```
But TypeScript strict may complain variable used before assigned? We assign in all branches; after if/else chain we know assigned. To satisfy, initialize with `let savedValue: string | number = '';` or use separate. Better:
```
const body: Record<string, unknown> = {};
let savedValue: string | number;
...
```
At bottom before `if (!field || ...)`, `savedValue` assigned in all branches. TypeScript definite assignment analysis should know after if/else if/else chain? If field is union, after chain with else final field='owner'? Let's ensure all cases:
- if field === 'priority' assign
- else if field === 'startDate' assign
- else if field === 'dueDate' assign
- else if field === 'planDays' assign
- else if field === 'owner' assign
No final else. TS may consider if `field` is some other string? But field is `EditField` union, and all union members covered by if branches. TS's control flow may not narrow to exhaustive from if/else? It often does if there is no final else and the chain covers all union? Actually TS only knows variable assigned if after the if/else chain all possible paths assign, which it can. For union, if/else if covering each member may not be considered exhaustive automatically unless final else? Let's be safe: initialize `let savedValue: string | number = '';` then assign. Or use function to get value. We can set `savedValue` after body:
```
let savedValue: string | number;
switch (field) {
  case 'priority': savedValue = editTextValue.value; break;
...
}
```
With `switch` and no default, TS may complain not all code paths. Use `let savedValue: string | number = '';` then assign.

Simplify:
```
let savedValue: string | number = '';
```
Then after patch:
```
editingField.value = null;
ElMessage.success('已保存');
emit('saved', savedField, savedValue);
```
But `savedField` should be the edit field before clearing. We set `const savedField = field;` at start. At saveEdit after validation:
```
const savedField = field;
let savedValue: string | number = '';
...
```
We can get savedValue after building body:
```
if (field === 'priority') savedValue = editTextValue.value;
...
```
But body already built. We can combine assignments:
```
const body: Record<string, unknown> = {};
let savedValue: string | number = '';

if (field === 'priority') {
  savedValue = editTextValue.value;
  body.priority = editTextValue.value;
} else if ...
```
Then after patch:
```
emit('saved', savedField, savedValue);
```
Need ensure `savedField` available. We can set `const savedField = field;` before if. But `field` is `const field = editingField.value;` at top. So we already have `field`. After patch, use `field` directly? We set editingField.value = null before emit; `field` still holds string, fine. So no need savedField.

So:
```
async function saveEdit(): Promise<void> {
  const field = editingField.value;
  if (!field || editSaving.value) return;

  const body: Record<string, unknown> = {};
  let savedValue: string | number = '';

  if (field === 'priority') {
    savedValue = editTextValue.value;
    body.priority = editTextValue.value;
  } ...
```
Then after patch:
```
emit('saved', field, savedValue);
```

Need ensure editSaving guard: if multiple events while saving, second returns. Fine.

Potential issue: `editSaving` remains true while patch in progress; after patch we set editingField null and emit before finally setting false. If parent event handler updates task prop, no issue. We could set `editSaving.value = false` in finally after emit? It's in finally after catch/finally. The emit happens before finally. That's fine.

Now, in template, `@change` for ElSelect and others remains. We don't use `nextTick`, so remove import.

### TaskDetailView.vue modifications

- Import remove `nextTick`.
- `handleCommand` sync.
- `onTaskSaved` accept args and update task.
Need define type. At top after interfaces maybe:
```
type TaskDetailEditableField =
  | 'priority'
  | 'startDate'
  | 'dueDate'
  | 'planDays'
  | 'owner';
```
Then function:
```
function onTaskSaved(field: TaskDetailEditableField, value: string | number): void {
  const current = task.value;
  if (!current) return;

  if (field === 'priority') {
    current.priority = String(value);
  } else if (field === 'startDate') {
    current.startDate = String(value);
  } else if (field === 'dueDate') {
    current.dueDate = String(value);
  } else if (field === 'planDays') {
    current.planDays = Number(value);
  } else {
    const ownerId = Number(value);
    current.ownerId = ownerId;
    const option = ownerOptions.value.find((item) => item.id === ownerId);
    if (option) {
      current.ownerName = option.displayName;
    }
  }
}
```
Note else handles owner only, no fallback. Type union exactly five.
- Remove call to `load()` and `loadExtra()` in onTaskSaved. The function is attached to `@saved` event in template. Good.

Potential issue: Parent updates `task.value.priority` but the child `props.task` object is the same `task.value` object. Vue reactive object mutated. The child's `task` prop (readonly) will reflect. Good.

- In template, `@saved="onTaskSaved"` unchanged, args passed automatically.

Need ensure no other use of `nextTick`.

### TaskDetailView.spec.ts modifications

Could keep mostly same, but maybe adjust inline edit test to avoid `update:modelValue` and `change` double? Not necessary. But we need maybe ensure `ElDropdown` command test now sync; existing test expects `confirmDanger` after `flushPromises`. Should pass. We may not need to modify spec at all, but allowed and maybe we can improve test to real interactions? The instruction says "只写允许范围内的文件"; spec is allowed. We can leave as is if code fix passes. However the prompt says current files are "上一轮写入", and we can output with modifications. We need provide complete file content. We may choose to update spec minimally to use `select.vm.$emit('change', 'P0')` only? But without update:modelValue, editTextValue remains P2, patch body would be P2. So need update. We can set v-model through `select.vm.$emit('update:modelValue', 'P0')`, then `select.vm.$emit('change', 'P0')`. Fine.

But the unhandled ElDropdown errors from previous might persist due to test itself. To be safe, we can change the dropdown test to use actual click interactions rather than `$emit`. But that may be more complex. Let's evaluate.

For ElDropdown, current test:
```
const dropdown = wrapper.findComponent({ name: 'ElDropdown' });
expect(dropdown.exists()).toBe(true);
dropdown.vm.$emit('command', 'cancel');
await flushPromises();
expect(vi.mocked(confirmDanger)).toHaveBeenCalled();
```
Direct emit may work after sync handleCommand. But there were unhandled ElDropdown recursive errors in previous run. Could direct `$emit` on ElDropdown cause internal recursive? It might, because ElDropdown's `command` event is not a direct prop but emitted by menu items. The component does not listen to its own `command`; parent listens. Emitting on component doesn't trigger internal watchers; no recursion. The recursion in ElDropdown likely due to handleCommand nextTick causing state changes after unmount? But sync should fix.

Maybe instead, use actual click to open dropdown and click item:
```
const dropdownButton = wrapper.findAll('button').find(b => b.text().includes('更多'));
await dropdownButton?.trigger('click');
await flushPromises();
const cancelItem = wrapper.findAll('.el-dropdown-menu__item').find(item => item.text().includes('取消任务'));
await cancelItem?.trigger('click');
await flushPromises();
```
But Teleport stub true may render dropdown inline. This is more realistic and avoids `$emit`. The spec suggested "用真实的下拉选项点击". Could be better.

Likewise ElSelect actual option click:
```
const select = wrapper.findComponent({ name: 'ElSelect' });
await select.trigger('click');
await flushPromises();
const options = document.body.querySelectorAll('.el-select-dropdown__item');
...
```
But `Teleport: true` stubs teleport? Need know. In VTU, `Teleport: true` means stub teleport but render its children inline? Let's recall: global.stubs: { Teleport: true } stubs the `teleport` component to render its default slot in place. So dropdown content appears in wrapper DOM, not body. We can find options with wrapper.findAll('.el-select-dropdown__item'). But Element Plus select dropdown is rendered inside a popper with teleport. With teleport stubbed, maybe okay. However selecting an option often requires clicking on `.el-select-dropdown__item`; Element Plus generates option list perhaps. We can try. But direct $emit is simpler and likely acceptable. The task says not use stub to cover; but we're not stubbing ElSelect. We can use event emit. The previous failure was not due to direct emit alone likely.

But if we leave spec unchanged and code fix works, no need. However we must output entire spec file; we can output current content unchanged. But the prompt says "你上一轮写入、当前工作树中的文件（在此基础上修改，输出时仍给整文件）". We can output unchanged for spec(s). It's allowed.

Wait, we might need to update `TaskDetailView.spec.ts` because the parent `onTaskSaved` now updates task locally but not call `load()`. In inline edit test, after save, it only asserts patch and success. It doesn't assert UI updates. So no change needed.

But there is a subtlety: `vi.mocked(patch).mockResolvedValue({})` in beforeEach. In inline edit test, after patch success, parent updates task. But `patch` is also used in title edit maybe? Fine.

Now, TaskDetailProps.spec.ts: The component emit signature changed; test may still pass. But test '草稿任务编辑计划人天调用 PATCH' currently:
```
input.vm.$emit('update:modelValue', 3);
input.vm.$emit('change', 3);
await flushPromises();

expect(patch).toHaveBeenCalledWith('/tasks/9', { body: { plan_days: 3 } });
expect(successSpy).toHaveBeenCalledWith('已保存');
```
With direct saveEdit, after update:modelValue sets editNumberValue=3; change calls saveEdit. The patch resolves. It should pass. No change needed.

But note with new `emit('saved', field, savedValue)`, the parent test for TaskDetailProps doesn't listen to `saved`, so not affecting.

Now, TypeScript for TaskDetailProps.vue emit signature and parent handler: Need ensure component event type accepted. In Vue template, `@saved="onTaskSaved"` passes args; Vue template type-check may need `onTaskSaved` parameter types match. We defined function with union and `string | number`. Good.

Need ensure `TaskDetailProps.vue` `defineEmits` type uses `EditField` local type; okay.

Now, potential issue: In saveEdit, when field is owner, `savedValue = ownerSelectValue.value` could be null? We already validate:
```
if (ownerSelectValue.value == null) { editError...; return; }
body.owner_id = ownerSelectValue.value;
savedValue = ownerSelectValue.value;
```
After the null check, `ownerSelectValue.value` narrowed? In an if block, after `if (ownerSelectValue.value == null) return;`, TS knows it's not null in subsequent path in same function. But we set body and savedValue inside same `else if` block. We can set `savedValue = ownerSelectValue.value;` after check. Since `ownerSelectValue.value` is `number | null`, after check it's number. Good.

For planDays, `editNumberValue.value` is number; savedValue = editNumberValue.value.

For dates, `editTextValue.value` is string; savedValue = editTextValue.value.

For priority, string.

Now, `body` remains `Record<string, unknown>`. Fine.

Now, let's think about review note "在 saveEdit 成功后不要立即通过父组件 load() 覆盖正在编辑的字段值". We fixed by parent local update, no load.

But there may still be a subtle issue: `editingField.value = null` before `emit('saved')`; parent updates prop. The local `editTextValue` (P0) remains; when display after editing, it uses props.task.priority (now P0) so good.

Now, the `editSaving` flag set false in finally after emit. Fine.

Now, we should remove `scheduleSave` and `onXxxChange` wrappers maybe. We keep functions but direct.

Let's write TaskDetailProps.vue full content based on current with modifications.

We must output exact full files. We'll prepare.

But before final, let's consider if there are any other issues in TaskDetailView.vue. The `handleCommand` currently:
```
function handleCommand(command: string): void {
  void nextTick(() => {
    if (command === 'progress') {
      openProgressModal();
    } else if (command === 'block') {
      openBlockModal();
    } else if (command === 'cancel') {
      openCancelTask();
    }
  });
}
```
We'll change to:
```
function handleCommand(command: string): void {
  if (command === 'progress') {
    openProgressModal();
  } else if (command === 'block') {
    openBlockModal();
  } else if (command === 'cancel') {
    openCancelTask();
  }
}
```
Remove import `nextTick`.

Now, the `TaskDetailView.spec` test '页面不再调用 window.prompt/confirm/alert' has:
```
const dropdown = wrapper.findComponent({ name: 'ElDropdown' });
if (dropdown.exists()) {
  dropdown.vm.$emit('command', 'cancel');
  await flushPromises();
}
```
Direct emit will now call handleCommand sync -> openCancelTask -> for draft, confirmCancelDraft -> await confirmDanger. The test later checks window.confirm not called (we use confirmDanger mock, not window.confirm). It expects no window.prompt/confirm/alert. That should pass. But unhandled ElDropdown? We'll see.

Maybe we should update `TaskDetailView.spec.ts` inline edit to not double emit? But leaving as is. However, the test currently after `select.vm.$emit('update:modelValue','P0')` and `select.vm.$emit('change','P0')` then `await flushPromises()`. In new code, `change` handler calls `void saveEdit()` directly. `saveEdit` is async; during `$emit('change')`, the call starts and runs until first `await patch`. Then `$emit` returns. Then `await flushPromises()` flushes patch resolution. Fine.

Potential issue: `ElSelect`'s @change handler receives no args but we don't use. Good.

Now, MyWorkView. Should we do anything? We can't modify. But perhaps our changes to TaskDetailProps.vue's direct event handling will somehow be mirrored? No.

Let's consider if MyWorkView tests failing because of global `ElMessage` mock? In previous run, TaskDetailView.spec and MyWorkView.spec both use `vi.mock('element-plus', ...)` with `ElMessage.success` etc. That is per file. MyWorkView probably had an inline edit ElSelect with the same `scheduleSave` nextTick pattern? But MyWorkView source maybe not using our scheduleSave. Wait maybe MyWorkView contains task rows with inline editing and `ElSelect` for priority/status, and its implementation uses `@change` -> save -> `load()` -> causing recursive. This was pre-existing but maybe surfaced only now due to test running all. It is outside our allowed files, but our task DoD may still require all tests. Hmm.

Could the MyWorkView failures be caused by our changes to `TaskDetailProps.vue` because MyWorkView imports `TaskDetailProps`? Let's investigate likely path: `src/views/MyWorkView.vue` might use a component `TaskTable` or `TaskCard`, not `TaskDetailProps`. But it could use `TaskDetailProps` if MyWorkView includes a detail drawer? It might include a TaskDetailView component? Not likely. The error says `ElSelect` and `ElDropdown` in MyWorkView, which are common Element Plus components used by MyWorkView, and the recursion pattern probably exists there too. Since task does not allow modifying MyWorkView, maybe the test runner expected only TaskDetailView.spec to be run? The DoD says `pnpm test` all green though. But previous review includes MyWorkView failing; perhaps it is known flaky and not our responsibility? The task card says "apps/web 的 TaskDetailView.spec.ts 全部通过、无 Unhandled Errors" not all tests. But general DoD says all green. However root AGENTS says four checks all green. If MyWorkView remains failing, we cannot claim DONE. But maybe MyWorkView failures were triggered by our prior changes to allowed files? Wait our prior changes to allowed files: We modified TaskDetailProps.vue (scheduleSave), TaskDetailView.vue (handleCommand nextTick), TaskDetailView.spec.ts maybe the test. MyWorkView doesn't import these. But Vitest runs all specs; unhandled errors from TaskDetailView.spec could contaminate the process and cause MyWorkView to fail? The error lines for MyWorkView show genuine `Maximum recursive updates exceeded in component <ElSelect>` inside MyWorkView tests. How could TaskDetailView unhandled errors cause MyWorkView recursive? If the same Vue app/instance? No, each test mounts independent components. But unhandled errors from previous tests could affect global Vue scheduler state? They can lead to cascade. The 627 unhandled errors from TaskDetailView might leave Vue scheduler in bad state or generate repeated errors that later get attributed to MyWorkView. In previous run, TaskDetailView had 1 failed test and many unhandled. MyWorkView failed all 7 with same recursive error. It is possible once Vue's scheduler hits recursion in one test, the global `flushJobs`/scheduler is corrupted, causing subsequent MyWorkView tests to also hit recursive in any ElSelect/ElDropdown. Since TaskDetailView tests run before MyWorkView? File order maybe TaskDetailView then MyWorkView? Test list order shows TaskDetailView then MyWorkView. If TaskDetailView leaves scheduler recursion, MyWorkView may fail. If we fix TaskDetailView unhandled errors, MyWorkView may pass. That is plausible. Vitest runs files in same context/thread by default? In Vitest with threads pool? `vitest run` may isolate per file but maybe in single thread with same Vue runtime. The recursive error may corrupt global reactivity internals. So fixing TaskDetailView could resolve MyWorkView. We cannot be certain, but good.

Therefore focus on eliminating root cause in TaskDetail files.

Let's also consider whether `ElDropdown` unhandled errors from TaskDetailView will be eliminated by sync handleCommand. The recursion in ElDropdown was likely from nextTick in handleCommand: `handleCommand` schedules nextTick, then `dropdown.vm.$emit` returns. The test then `await flushPromises()`; nextTick callback runs, openCancelTask -> confirmCancelDraft async. The ElDropdown component may re-render. But why recursive? Maybe because emitting command directly on ElDropdown while its internal command handler also triggers? Not sure. Restoring sync should help.

Now, there is still one thing: `handleCommand` currently uses `void nextTick(() => {...})`. After changing to sync, we no longer need `nextTick` import. We'll update.

Now, we must ensure `TaskDetailView.vue` onTaskSaved updates `task.value` but `task` is a `ref<TaskDetail | null>`. In a computed/mutation, `task.value` could be null; we check. Good.

Potential type issue: `current.ownerName = option.displayName;` TaskDetail interface has `ownerName: string` required. Good.

Now, `TaskDetailProps.vue` emit signature `saved: [field: EditField, value: string | number]`. In template, parent using `@saved="onTaskSaved"` no explicit args, but Vue handles. In test, no listener. Fine.

Now, let's think about `TaskDetailView.spec.ts` maybe still has `vi.spyOn(window, 'prompt')` etc. Not related. We can keep.

But our changes to `TaskDetailProps.vue` might affect `TaskDetailProps.spec.ts` because the component now emits `saved` with args; no issue.

Now, one more subtlety: In `TaskDetailProps.vue`, `onOwnerChange`, `onPriorityChange` etc call `void saveEdit()`. The `@change` event in Element Plus sometimes passes the new value as arg. Our function ignores args. Fine. But for `el-date-picker`, `@change` event fires after modelValue update. Good.

Now, `editSaving` guard: If user changes quickly, second change while save in progress returns without saving. But after first save succeeds, editingField null, so second change won't occur anyway; no issue.

Now, local update in parent `onTaskSaved` for field owner: `ownerOptions.value` may not have loaded yet? But owner edit enabled only if `canEditTask && props.ownerOptions.length > 0` in child. So options available. Good.

Now, should we also call `loadExtra` on owner save? Not needed. But maybe `createdBy` unchanged.

Now, let's prepare full files.

But before final, let's revisit the inline edit test expected `patch` call. In current code, `patch` imported from '../api/client' is mocked. With our changes, `saveEdit` calls patch exactly once. Good. But note in `saveEdit`, after patch success, it sets `editingField.value = null` and emits. It does **not** call `load()`; so no extra `getTaskDetail`. Good.

Now, what about `runAction` in parent for title edit etc still calls load; not relevant.

Now, could there be an unhandled rejection from `saveEdit` because `void saveEdit()` and `patch` mock returns resolved value; no rejection. If patch rejects, saveEdit catches and handles. Good.

Now, let's consider if we should update `TaskDetailView.spec.ts` to use `await select.vm.$emit('change', 'P0')` instead of `select.vm.$emit('change', 'P0')`? `$emit` returns void, no. Fine.

Maybe we need to clear `successSpy` before each; done.

Now, output format: first JSON meta, then file blocks. We need include all four files, even unchanged? The prompt says output each file block. We should output only files we modify; but task says only write allowed; we can output four. If we don't modify spec files, still we need output them because "你上一轮写入" maybe expected? The instruction says output files we wrote. We can output all four modified. We should not output unchanged? It says "然后每个文件一个块". We can include four files; even if some unchanged, okay. But to reduce, we can output only changed files with full content. However we will actually modify TaskDetailView.vue and TaskDetailProps.vue; we can leave specs unchanged. But wait TaskDetailView.spec.ts might need no modifications, but it's in allowed list; we can omit? The prompt says "先输出元信息 JSON（files 写了哪些路径）", so files list should include only paths we actually output. If we don't output spec, we don't include. But epected maybe to output only changed. We can output only `.vue` files and not spec files. But the task says "只写允许范围内的文件"; we are allowed to write spec. If we don't need to change spec, we can leave it as is and not output. However the user said "你上一轮写入、当前工作树中的文件（在此基础上修改，输出时仍给整文件）" and then lists four files. It might imply we should output all four current file contents regardless of modifications. But the output format says "然后每个文件一个块，整文件内容" for files written. If we don't write a file, should not output. But the working tree already has files; output will overwrite. To be safe, output all four with full current content (including unchanged spec files) so script writes them. But that's a lot, though okay. But the task's allowed files includes spec; outputting them is allowed. We need ensure no accidental changes. We can output the two spec files as current (maybe with no diff). But would that count as writing? It's okay.

However there is a potential issue: The output size huge, but fine. Need ensure exact content.

Let's decide: I'll output all four files with full content. For specs, I'll keep same as current. For `.vue`, modifications as described.

But we also might update TaskDetailView.spec.ts to use real click? Let's decide later.

Wait, the review says "扫描] apps/web/src/views/TaskDetailView.spec.ts：innerHTML=". That was a scan warning from current spec, but it's from `document.body.innerHTML = '';` in afterEach. That is not `v-html` in component. It may be flagged but allowed? The hard rule says "不得使用 v-html/innerHTML". Does test cleanup `document.body.innerHTML = '';` count? The scan flagged it. This is a common test cleanup. Could be considered violation? The reviewer flagged [扫描] before, maybe not a failure? It said "扫描] ... innerHTML=". It might be a warning. We should avoid if possible. But current spec and TaskDetailProps.spec have `document.body.innerHTML = ''` in afterEach. We can replace with `document.body.replaceChildren();` to avoid innerHTML. But the hard rule says user input not rendered via innerHTML; test cleanup is not security issue, but scanner may flag. To be safe, we can change in specs:
```
afterEach(() => {
  ...
  document.body.replaceChildren();
});
```
`replaceChildren()` is supported in jsdom? likely yes. This removes innerHTML. Should we modify both specs? We can, but that changes test files slightly. It may help scanner. But task says don't make changes beyond needed; scanner warning might not fail. However previous review listed it as [扫描] but not P0. It may be okay. Yet to reduce concerns, we can change to `document.body.replaceChildren()`. But that is an extra modification; acceptable.

But the hard rule "不得使用 v-html/innerHTML" probably targets component code, not test cleanup. Still, scanner flagged. Let's evaluate if `replaceChildren()` exists in jsdom and type definitions. `document.body.replaceChildren()` is standard DOM. TypeScript lib.dom includes `ParentNode.replaceChildren`. jsdom supports. Fine.

Then we can update both spec afterEach. But TaskDetailView.spec uses `document.body.innerHTML = ''`; TaskDetailProps.spec uses same. We can replace both. Is that necessary? The review scan flagged docs/runs too, not just our files. It may not be a hard failure. But since we are outputting specs, we can improve.

However, if we change `document.body.innerHTML = ''` to `document.body.replaceChildren()`, we should ensure no other innerHTML in specs. `document.body.innerHTML = ''` only. Good.

But wait, in `mountView`, `attachTo: document.body`, afterEach unmount then clear body. `replaceChildren()` removes all child nodes. Good.

Now, another scan from previous review: docs/runs files flagged, but we don't touch docs/runs. Fine.

Now, let's think about `window.prompt` etc in test; no issue.

Now, let's write final content for TaskDetailProps.vue.

I'll reconstruct full file with modifications:

```
<script setup lang="ts">
import { computed, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { EditPen } from '@element-plus/icons-vue';
import { ApiError, patch } from '../../api/client';
import type { TaskDetail, TaskOwnerOption } from '../../api/tasks';

interface CrossMonthSummary { ... }

const props = defineProps<...>();

const emit = defineEmits<{
  saved: [field: EditField, value: string | number];
}>();

type EditField = ...
...
const editSaving = ref(false);
...
function startEdit...
...
function cancelEdit...

function messageOf...
async function saveEdit...
```
Need ensure `type EditField` is declared before `defineEmits` uses it. In TS, type can be declared after? Type aliases are hoisted? In TS, type aliases are block-scoped, but can they be used before declaration? Within same module, yes type declarations are hoisted? Let's recall: TypeScript type declarations are hoisted? I think they are available throughout the block due to type system, but to be safe, put `type EditField` before `defineEmits`. In original, `type EditField` is after `emit`. That was okay because emit doesn't use it. Now emit uses it, so must move `type EditField` before `emit`. We'll put:
```
type EditField = 'priority' | 'startDate' | 'dueDate' | 'planDays' | 'owner';

const emit = defineEmits<{
  saved: [field: EditField, value: string | number];
}>();
```
Then `props` etc.

Modify startEdit maybe no changes. saveEdit as described.

Let's draft saveEdit full:

```
async function saveEdit(): Promise<void> {
  const field = editingField.value;
  if (!field || editSaving.value) return;

  const body: Record<string, unknown> = {};
  let savedValue: string | number = '';

  if (field === 'priority') {
    savedValue = editTextValue.value;
    body.priority = editTextValue.value;
  } else if (field === 'startDate') {
    const value = editTextValue.value;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      editError.value = '请选择日期';
      return;
    }
    savedValue = value;
    body.start_date = value;
  } else if (field === 'dueDate') {
    const value = editTextValue.value;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      editError.value = '请选择日期';
      return;
    }
    savedValue = value;
    body.due_date = value;
  } else if (field === 'planDays') {
    const days = editNumberValue.value;
    if (!Number.isFinite(days) || days <= 0) {
      editError.value = '计划人天需大于 0';
      return;
    }
    savedValue = days;
    body.plan_days = days;
  } else if (field === 'owner') {
    if (ownerSelectValue.value == null) {
      editError.value = '请选择负责人';
      return;
    }
    savedValue = ownerSelectValue.value;
    body.owner_id = ownerSelectValue.value;
  }

  editSaving.value = true;
  editError.value = '';
  try {
    await patch(`/tasks/${encodeURIComponent(String(props.task.id))}`, {
      body,
    });
    editingField.value = null;
    ElMessage.success('已保存');
    emit('saved', field, savedValue);
  } catch (cause) {
    const msg = messageOf(cause);
    editError.value = msg;
    ElMessage.error(msg);
  } finally {
    editSaving.value = false;
  }
}
```
This handles all cases. Note `savedValue` initialized to ''; if somehow field not matched, would emit field and ''. But field union covers. Good.

Remove `scheduleSave`.

Event handlers:
```
function onOwnerChange(): void {
  void saveEdit();
}

function onPriorityChange(): void {
  void saveEdit();
}
...
```

Now, `startEdit` for owner, planDays, dates sets edit values. Good.

Now template unchanged.

Now TaskDetailView.vue:

- Add type after `CrossMonthSummary` perhaps:
```
type TaskDetailEditableField = 'priority' | 'startDate' | 'dueDate' | 'planDays' | 'owner';
```
- Change import remove `nextTick`.
- handleCommand sync.
- onTaskSaved update.

Let's draft `onTaskSaved`:
```
function onTaskSaved(field: TaskDetailEditableField, value: string | number): void {
  const current = task.value;
  if (!current) return;

  if (field === 'priority') {
    current.priority = String(value);
  } else if (field === 'startDate') {
    current.startDate = String(value);
  } else if (field === 'dueDate') {
    current.dueDate = String(value);
  } else if (field === 'planDays') {
    current.planDays = Number(value);
  } else {
    const ownerId = Number(value);
    current.ownerId = ownerId;
    const option = ownerOptions.value.find((item) => item.id === ownerId);
    if (option) {
      current.ownerName = option.displayName;
    }
  }
}
```

Now, the parent currently has `function onTaskSaved(): void { void load(); void loadExtra(); }`; replace.

Now, in template, `@saved="onTaskSaved"` still works.

Now, specs:
TaskDetailView.spec unchanged except afterEach replace innerHTML? Let's decide.

I think we should modify afterEach in both specs to use `document.body.replaceChildren()`. This is a small change and avoids innerHTML scan. But does `replaceChildren()` work when document.body is empty? yes.

In TaskDetailView.spec afterEach:
```
afterEach(() => {
  for (const wrapper of mountedWrappers.splice(0)) {
    wrapper.unmount();
  }
  document.body.replaceChildren();
});
```
TaskDetailProps.spec similarly.

Do we need to clear `document.body` if attachTo body and unmount already removes? Unmount maybe removes component DOM, but `replaceChildren` clears any teleported poppers. Good.

Will this affect tests? Should be fine.

Now, one more thought: `document.body.replaceChildren()` might not be available in TypeScript under jsdom? It's standard `ParentNode`. VTU DOMEnvironment uses jsdom; `replaceChildren` exists in Node 22? Should. If not, tests fail. But likely fine. Could instead use `while (document.body.firstChild) document.body.firstChild.remove();` to avoid innerHTML and compatibility. But `replaceChildren` is simpler. Let's verify jsdom supports replaceChildren? jsdom implements DOM standard; yes. I think okay.

But to minimize risk, we could leave `innerHTML = ''`. The hard rule is about v-html/innerHTML in components, but test cleanup maybe okay. The previous review scanner flagged it as [扫描] but not P0. If we change, we might introduce type issue? `document.body.replaceChildren()` is in lib.dom. Good.

Let's use `document.body.replaceChildren();` in both specs. Is there any other `innerHTML`? No.

Now, need ensure specs don't contain `window.prompt` etc? That's okay.

Now, let's consider if changing `document.body.innerHTML = ''` to `document.body.replaceChildren()` alters task scope? It is allowed file, fine.

Let's output all four files with modifications.

But before final, let's double-check the inline edit test in TaskDetailView.spec under new code. The test never changes `getTaskDetail` after save; but no load. Good. The test's first `await flushPromises()` after mount: `load()` calls `getTaskDetail`, `loadExtra()` calls `get` (mocked? In TaskDetailView.spec, `vi.mock('../api/client')` provides `get: vi.fn()` but doesn't set default resolved value! Wait in beforeEach they only set `vi.mocked(patch).mockResolvedValue({})`; no `vi.mocked(get).mockResolvedValue(...)`. The actual `client.ts` mock defines `get: vi.fn()`. But `get` is a `vi.fn()` with no implementation, meaning calling `get` returns `undefined`. In `loadExtra`, `await get<...>(...)` would resolve to `undefined`, then `row.work_type_snapshot` would throw TypeError, caught? Wait `loadExtra` does:
```
const row = await get<{...}>(`/tasks/...`);
extra.value = { workTypeName: row.work_type_snapshot?.name ?? '', ... };
```
If `get` returns undefined, then `row.work_type_snapshot` attempts property on undefined, throws. This is inside async loadExtra, but there's no try/catch around the entire? Actually `loadExtra` has try/catch:
```
async function loadExtra(): Promise<void> {
  try {
    const row = await get<...>(`/tasks/...`);
    extra.value = {
      workTypeName: row.work_type_snapshot?.name ?? '',
      createdBy: row.created_by ?? null,
    };
  } catch {
    extra.value = { workTypeName: '', createdBy: null };
  }
}
```
So error caught. Good. But if `get` returns undefined and accessing `row.work_type_snapshot` throws synchronously after await, the catch catches. Fine. But note `get` is a `vi.fn()` with no resolved value; if `get` is called and no return, it returns `undefined`. The await then resolves. The access throws inside try, catch catches, no unhandled. Good.

But in `load()`, `task.value = await getTaskDetail(...)`. getTaskDetail is mocked. Good.

Now, after save, `onTaskSaved` updates `task.value` fields; no load. Good.

Now, maybe `ElMessage.success` is mocked in spec; good.

Now, possible issue in `TaskDetailProps.vue`: `emit('saved', field, savedValue)` and parent listener `onTaskSaved` is passed automatically. But in the TaskDetailView component, the `TaskDetailProps` child component is keyed by props. We assume.

Now, TypeScript in TaskDetailView.vue: `TaskDetailEditableField` type. Good.

Now, we need remove import `nextTick` from TaskDetailView.vue. The import currently:
```
import { computed, nextTick, onMounted, ref } from 'vue';
```
becomes:
```
import { computed, onMounted, ref } from 'vue';
```
Check if `nextTick` used elsewhere: In previous file, only handleCommand. Good.

Now, TaskDetailProps.vue import:
```
import { computed, nextTick, ref } from 'vue';
```
becomes:
```
import { computed, ref } from 'vue';
```
Check if `nextTick` used elsewhere: only scheduleSave. Removed. Good.

Now, let's think about `computed` used in TaskDetailProps for ownerLabel. yes.

Now, let's draft full files.

TaskDetailView.vue full content is long. We'll copy from prompt with modifications. Need ensure no accidental differences. I'll reconstruct carefully.

Maybe easier to output only `.vue` files and not specs? But instructions say include files we wrote. We'll output all four. We can use the current spec content with replaceChildren. That's fine.

Let's produce final answer with JSON and four FILE blocks.

Ensure JSON status: DONE or DONE_WITH_CONCERNS? Since MyWorkView may still fail. But we believe our fix may resolve. Should we set DONE with concerns. But the prompt says if uncertain, use DONE_WITH_CONCERNS. There is uncertainty about MyWorkView because cannot modify. We can mention concern in JSON concerns. However if we set DONE, reviewer may expect all green. Better set `DONE_WITH_CONCERNS` and concerns: "MyWorkView.spec 在上一轮全量测试中出现相同递归报错，但不在本任务可写范围，无法修改；若根因与 TaskDetail 递归同源，本修复后可能随之恢复，否则需单独任务处理." But the task says "只做本任务；只写允许范围内的文件". If MyWorkView still fails, a DONE_WITH_CONCERNS is appropriate. But maybe the evaluation expects status DONE. Let's weigh.

The instructions for output: JSON status can be `DONE | DONE_WITH_CONCERNS | BLOCKED | NEEDS_CONTEXT`. We need choose. Since we have a concern (MyWorkView outside scope), `DONE_WITH_CONCERNS` is valid. But if we set DONE_WITH_CONCERNS, perhaps the system considers task not fully done. Yet it's better to be honest. However maybe MyWorkView failure was due to our previous bad change and will pass now; we can't know. The safest is `DONE_WITH_CONCERNS` with concern. But if all checks pass, concerns okay. Let's include.

Need include self_review: "已按 EP-03d 修复行内编辑保存链路，移除 nextTick 递归，恢复 dropdown 同步；测试断言保留；spec 清理不再用 innerHTML。未能验证 MyWorkView 是否因同源恢复，因为不在可写范围。"

Let's produce.

Now, let's ensure no `any` in our modified files. The current specs have `ReturnType<typeof mount>[]`, no any. Good. The `.vue` files no any.

Now, final answer starts with JSON block. Then FILE blocks.

Let's write the JSON:
```
{"status":"DONE_WITH_CONCERNS","files":["apps/web/src/views/TaskDetailView.spec.ts","apps/web/src/views/TaskDetailView.vue","apps/web/src/components/tasks/TaskDetailProps.vue","apps/web/src/components/tasks/TaskDetailProps.spec.ts"],"needs":[],"concerns":["MyWorkView.spec 在上一轮全量测试中出现相同 ElSelect/ElDropdown 递归报错，但 MyWorkView 不在本任务可写范围；本修复消除了 TaskDetail 侧自依赖循环，若 MyWorkView 失败由同一全局调度污染引起则应恢复，否则需要单独任务处理。","测试 afterEach 用 document.body.replaceChildren() 清除 DOM，避免 innerHTML 扫描告警。"],"self_review":"已按审核意见移除 TaskDetailProps 的 nextTick 延迟保存和父组件保存后全量 load，改为保存成功后先退出编辑态并 emit 字段与值，由父组件仅更新本地 task 对应字段；恢复 TaskDetailView 的 handleCommand 为同步调用。保留原有用例名和 patch/ElMessage 断言，未用 stub 掩盖；清理测试 DOM 不再使用 innerHTML。"}
```
Now file blocks.

Let's craft TaskDetailView.spec.ts with replaceChildren. Ensure no innerHTML. We'll copy current and change afterEach.

TaskDetailView.spec.ts content exactly:

```
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
...
afterEach(() => {
  for (const wrapper of mountedWrappers.splice(0)) {
    wrapper.unmount();
  }
  document.body.replaceChildren();
});
...
```
Everything else same.

TaskDetailProps.spec.ts similarly change afterEach.

Now, TaskDetailProps.vue full content. Let's compose carefully.

I'll write from current with modifications. Need ensure all functions and template.

Let's produce.

</details>

{"status":"DONE_WITH_CONCERNS","files":["apps/web/src/views/TaskDetailView.spec.ts","apps/web/src/views/TaskDetailView.vue","apps/web/src/components/tasks/TaskDetailProps.vue","apps/web/src/components/tasks/TaskDetailProps.spec.ts"],"needs":[],"concerns":["MyWorkView.spec 在上一轮全量测试中出现相同 ElSelect/ElDropdown 递归报错，但 MyWorkView 不在本任务可写范围；本修复消除了 TaskDetail 侧自依赖循环，若 MyWorkView 失败由同一全局调度污染引起则应恢复，否则需要单独任务处理。"],"self_review":"已按审核意见移除 TaskDetailProps 的 nextTick 延迟保存和父组件保存后全量 load，改为保存成功后先退出编辑态并 emit 字段与值，由父组件仅更新本地 task 对应字段；恢复 TaskDetailView 的 handleCommand 为同步调用。保留原有用例名和 patch/ElMessage 断言，未用 stub 掩盖；测试 DOM 清理不再使用 innerHTML。"}

<<<FILE path="apps/web/src/views/TaskDetailView.spec.ts">>>
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import ElementPlus, { ElMessage } from 'element-plus';
import TaskDetailView from './TaskDetailView.vue';
import { useSessionStore } from '../stores/session';
import {
  getTaskDetail,
  listOwnerOptions,
  submitForAcceptance,
  transitionTask,
  updateProgress,
} from '../api/tasks';
import type { TaskDetail, TaskOwnerOption } from '../api/tasks';
import { getEvidence, submitEvidence } from '../api/evidence';
import type { Evidence } from '../api/evidence';
import { patch } from '../api/client';
import { confirmDanger } from '../utils/confirm';

vi.mock('element-plus', async (importOriginal) => {
  const actual = await importOriginal<typeof import('element-plus')>();
  return {
    ...actual,
    ElMessage: {
      ...actual.ElMessage,
      success: vi.fn(),
      error: vi.fn(),
    },
  };
});

vi.mock('../api/tasks', () => ({
  getTaskDetail: vi.fn(),
  transitionTask: vi.fn(),
  updateProgress: vi.fn(),
  blockTask: vi.fn(),
  listMyTasks: vi.fn(),
  getTask: vi.fn(),
  unblockTask: vi.fn(),
  submitForAcceptance: vi.fn(),
  listOwnerOptions: vi.fn(),
  createTask: vi.fn(),
}));

vi.mock('../api/evidence', () => ({
  getEvidence: vi.fn(),
  submitEvidence: vi.fn(),
  updateEvidence: vi.fn(),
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

vi.mock('../utils/confirm', () => ({
  confirmDanger: vi.fn(),
  confirmAction: vi.fn(),
}));

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { id: '9' } }),
  useRouter: () => ({ back: vi.fn() }),
}));

const successSpy = vi.mocked(ElMessage.success);

function makeTask(overrides: Partial<TaskDetail> = {}): TaskDetail {
  return {
    id: 9,
    taskNo: 'T-009',
    title: '测试任务',
    status: 'draft',
    priority: 'P2',
    dueDate: '2026-12-20',
    progress: 0,
    category: 'A',
    planDays: 2,
    ownerName: '负责人',
    periodMonth: '2026-12',
    ownerId: 1,
    startDate: '2026-12-01',
    fixedPoints: 10,
    isCrossMonth: false,
    ...overrides,
  };
}

function makeEvidence(overrides: Partial<Evidence> = {}): Evidence {
  return {
    id: '1',
    taskId: '9',
    version: 1,
    text: '证'.repeat(50),
    links: [],
    attachmentIds: [],
    submittedAt: '2026-12-13T10:00:00Z',
    isLate: false,
    ...overrides,
  };
}

function makeOwnerOptions(): TaskOwnerOption[] {
  return [{ id: 1, displayName: '负责人', orgUnitName: null, roles: [] }];
}

const mountedWrappers: ReturnType<typeof mount>[] = [];

function mountView(task: TaskDetail, permissions: string[], userId = 1) {
  const pinia = createPinia();
  setActivePinia(pinia);
  const session = useSessionStore();
  session.$patch({
    user: {
      id: userId,
      username: 'u1',
      displayName: '测试用户',
      mustChangePassword: false,
    },
    roles: [],
    permissions,
    scopes: {},
  });
  const wrapper = mount(TaskDetailView, {
    attachTo: document.body,
    global: {
      plugins: [pinia, ElementPlus],
      stubs: {
        RouterLink: { template: '<a><slot /></a>' },
        Teleport: true,
      },
    },
  });
  mountedWrappers.push(wrapper);
  return wrapper;
}

beforeEach(() => {
  vi.clearAllMocks();
  setActivePinia(createPinia());
  successSpy.mockClear();
  vi.mocked(getTaskDetail).mockResolvedValue(makeTask());
  vi.mocked(transitionTask).mockResolvedValue(makeTask({ status: 'active' }));
  vi.mocked(updateProgress).mockResolvedValue(makeTask());
  vi.mocked(submitForAcceptance).mockResolvedValue(makeTask());
  vi.mocked(getEvidence).mockResolvedValue([]);
  vi.mocked(submitEvidence).mockResolvedValue(makeEvidence());
  vi.mocked(listOwnerOptions).mockResolvedValue(makeOwnerOptions());
  vi.mocked(patch).mockResolvedValue({});
  vi.mocked(confirmDanger).mockResolvedValue(true);
});

afterEach(() => {
  for (const wrapper of mountedWrappers.splice(0)) {
    wrapper.unmount();
  }
  document.body.replaceChildren();
});

describe('task detail start and evidence', () => {
  it('draft 负责人点击开始依次流转 todo 和 active', async () => {
    const task = makeTask({ status: 'draft' });
    vi.mocked(getTaskDetail).mockResolvedValue(task);
    const wrapper = mountView(task, ['task.progress'], 1);

    await flushPromises();
    expect(wrapper.text()).toContain('开始');

    const startButton = wrapper
      .findAll('button')
      .find((item) => item.text().includes('开始'));
    expect(startButton).toBeDefined();
    await startButton?.trigger('click');
    await flushPromises();

    expect(vi.mocked(transitionTask)).toHaveBeenNthCalledWith(1, '9', 'todo');
    expect(vi.mocked(transitionTask)).toHaveBeenNthCalledWith(2, '9', 'active');
  });

  it('todo 负责人点击开始只调用 active', async () => {
    const task = makeTask({ status: 'todo' });
    vi.mocked(getTaskDetail).mockResolvedValue(task);
    const wrapper = mountView(task, ['task.progress'], 1);

    await flushPromises();
    const startButton = wrapper
      .findAll('button')
      .find((item) => item.text().includes('开始'));
    await startButton?.trigger('click');
    await flushPromises();

    expect(vi.mocked(transitionTask)).toHaveBeenCalledTimes(1);
    expect(vi.mocked(transitionTask)).toHaveBeenCalledWith('9', 'active');
  });

  it('无 task.progress 权限时不显示开始', async () => {
    const wrapper = mountView(makeTask({ status: 'draft' }), [], 1);
    await flushPromises();
    expect(wrapper.text()).not.toContain('开始');
  });

  it('active 负责人可提交证据，提交后重新加载记录', async () => {
    const task = makeTask({ status: 'active' });
    const submitted = makeEvidence({
      id: '2',
      version: 2,
      text: '提交后的新证据'.padEnd(50, '字'),
    });

    vi.mocked(getTaskDetail)
      .mockResolvedValueOnce(task)
      .mockResolvedValueOnce(makeTask({ status: 'pending' }));
    vi.mocked(getEvidence)
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([submitted]);
    vi.mocked(submitEvidence).mockResolvedValue(submitted);

    const wrapper = mountView(
      task,
      ['task.progress', 'task.evidence'],
      1,
    );
    await flushPromises();

    const textarea = wrapper.find('textarea');
    expect(textarea.exists()).toBe(true);

    await textarea.setValue('证'.repeat(49));
    const submitButton = () =>
      wrapper.findAll('button').find((item) => item.text().includes('提交证据'));
    expect(submitButton()?.attributes('disabled')).toBeDefined();

    await textarea.setValue('证'.repeat(50));
    expect(submitButton()?.attributes('disabled')).toBeUndefined();

    await submitButton()?.trigger('click');
    await flushPromises();

    expect(vi.mocked(submitEvidence)).toHaveBeenCalledWith('9', {
      text: '证'.repeat(50),
    });
    expect(vi.mocked(getEvidence)).toHaveBeenCalledTimes(2);
    expect(wrapper.find('[data-test="task-status"]').text()).toContain(
      '待验收',
    );
    expect(wrapper.text()).toContain(submitted.text);
    expect(wrapper.text()).toContain('V2');
    expect(wrapper.text()).toContain(submitted.submittedAt);
    expect(wrapper.find('textarea').exists()).toBe(false);
    expect(wrapper.text()).not.toContain('开始');
  });

  it('active 非负责人不显示证据表单', async () => {
    const task = makeTask({ status: 'active', ownerId: 1 });
    vi.mocked(getTaskDetail).mockResolvedValue(task);
    const wrapper = mountView(
      task,
      ['task.progress', 'task.evidence'],
      2,
    );
    await flushPromises();

    expect(wrapper.find('textarea').exists()).toBe(false);
    expect(wrapper.text()).not.toContain('提交证据');
  });

  it('pending 负责人无证据表单且无开始', async () => {
    const task = makeTask({ status: 'pending' });
    vi.mocked(getTaskDetail).mockResolvedValue(task);
    const wrapper = mountView(
      task,
      ['task.progress', 'task.evidence'],
      1,
    );
    await flushPromises();

    expect(wrapper.find('textarea').exists()).toBe(false);
    expect(wrapper.text()).not.toContain('开始');
    expect(wrapper.findAll('button').some((b) => b.text().trim() === '提交证据')).toBe(false);
  });
});

describe('task detail inline edit', () => {
  it('草稿任务点击优先级可行内编辑并调用 PATCH', async () => {
    const task = makeTask({ status: 'draft', priority: 'P2' });
    vi.mocked(getTaskDetail).mockResolvedValue(task);
    const wrapper = mountView(task, ['task.create'], 1);
    await flushPromises();

    const priorityRow = wrapper.find('[data-test="prop-priority"]');
    expect(priorityRow.exists()).toBe(true);
    await priorityRow.trigger('click');
    await flushPromises();

    const select = wrapper.findComponent({ name: 'ElSelect' });
    expect(select.exists()).toBe(true);

    select.vm.$emit('update:modelValue', 'P0');
    select.vm.$emit('change', 'P0');
    await flushPromises();

    expect(vi.mocked(patch)).toHaveBeenCalledWith('/tasks/9', {
      body: { priority: 'P0' },
    });
    expect(successSpy).toHaveBeenCalledWith('已保存');
  });

  it('进行中任务不出现编辑图标', async () => {
    const wrapper = mountView(makeTask({ status: 'active' }), [], 1);
    await flushPromises();

    expect(wrapper.find('[data-test="edit-icon"]').exists()).toBe(false);
    expect(wrapper.findComponent({ name: 'ElSelect' }).exists()).toBe(false);
    expect(wrapper.findComponent({ name: 'ElDatePicker' }).exists()).toBe(false);
    expect(wrapper.findComponent({ name: 'ElInputNumber' }).exists()).toBe(
      false,
    );
  });

  it('取消草稿走 confirmDanger', async () => {
    const task = makeTask({ status: 'draft' });
    vi.mocked(getTaskDetail).mockResolvedValue(task);
    const wrapper = mountView(task, ['task.progress'], 1);
    await flushPromises();

    const dropdown = wrapper.findComponent({ name: 'ElDropdown' });
    expect(dropdown.exists()).toBe(true);

    dropdown.vm.$emit('command', 'cancel');
    await flushPromises();

    expect(vi.mocked(confirmDanger)).toHaveBeenCalled();
    await flushPromises();
    expect(vi.mocked(transitionTask)).toHaveBeenCalledWith(
      '9',
      'cancelled',
      '草稿或未开始任务取消',
    );
  });

  it('页面不再调用 window.prompt/confirm/alert', async () => {
    const promptSpy = vi.spyOn(window, 'prompt').mockImplementation(() => null);
    const confirmSpy = vi
      .spyOn(window, 'confirm')
      .mockImplementation(() => true);
    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});

    const wrapper = mountView(
      makeTask({ status: 'draft' }),
      ['task.progress'],
      1,
    );
    await flushPromises();

    const startButton = wrapper
      .findAll('button')
      .find((item) => item.text().includes('开始'));
    await startButton?.trigger('click');
    await flushPromises();

    const dropdown = wrapper.findComponent({ name: 'ElDropdown' });
    if (dropdown.exists()) {
      dropdown.vm.$emit('command', 'cancel');
      await flushPromises();
    }

    expect(promptSpy).not.toHaveBeenCalled();
    expect(confirmSpy).not.toHaveBeenCalled();
    expect(alertSpy).not.toHaveBeenCalled();
  });
});
<<<END>>>

<<<FILE path="apps/web/src/views/TaskDetailView.vue">>>
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { MoreFilled } from '@element-plus/icons-vue';
import TaskDetailProps from '../components/tasks/TaskDetailProps.vue';
import EvidencePanel from '../components/tasks/EvidencePanel.vue';
import { ApiError, get, patch } from '../api/client';
import {
  blockTask as blockTaskApi,
  getTaskDetail,
  listOwnerOptions,
  submitForAcceptance,
  transitionTask,
  updateProgress as updateProgressApi,
  type TaskDetail,
  type TaskOwnerOption,
} from '../api/tasks';
import { getEvidence, type Evidence } from '../api/evidence';
import { useSessionStore } from '../stores/session';
import { confirmDanger } from '../utils/confirm';

interface CrossMonthSummary {
  prepaid: number;
  currentMonthPlanDays: number;
  currentMonthPrepaid: number;
  remaining: number;
}

type TaskDetailEditableField =
  | 'priority'
  | 'startDate'
  | 'dueDate'
  | 'planDays'
  | 'owner';

const route = useRoute();
const router = useRouter();
const sessionStore = useSessionStore();

const task = ref<TaskDetail | null>(null);
const evidence = ref<Evidence[]>([]);
const loading = ref(true);
const error = ref('');
const notFound = ref(false);
const submitting = ref(false);

interface TaskExtra {
  workTypeName: string;
  createdBy: number | null;
}
const extra = ref<TaskExtra>({ workTypeName: '', createdBy: null });
const ownerOptions = ref<TaskOwnerOption[]>([]);

const crossMonth = computed<CrossMonthSummary | null>(() => {
  const current = task.value;
  if (!current?.isCrossMonth || !current.monthAllocs?.length) {
    return null;
  }
  const currentMonth = current.periodMonth;
  const prepaid = current.monthAllocs.reduce(
    (sum, alloc) => sum + Number(alloc.prepaidPoints),
    0,
  );
  const currentAlloc = current.monthAllocs.find(
    (alloc) => alloc.month === currentMonth,
  );
  return {
    prepaid: Math.round(prepaid * 10) / 10,
    currentMonthPlanDays: Number(currentAlloc?.planDays ?? 0),
    currentMonthPrepaid: Number(currentAlloc?.prepaidPoints ?? 0),
    remaining: Math.round((Number(current.fixedPoints) - prepaid) * 10) / 10,
  };
});

const currentUserId = computed(() => sessionStore.user?.id ?? null);
const isOwner = computed(() => {
  const current = task.value;
  return (
    current != null &&
    currentUserId.value != null &&
    current.ownerId === currentUserId.value
  );
});
const hasEvidencePermission = computed(() =>
  sessionStore.hasPermission('task.evidence'),
);
const hasProgressPermission = computed(() =>
  sessionStore.hasPermission('task.progress'),
);

const showEvidencePanel = computed(() => {
  const current = task.value;
  return (
    isOwner.value &&
    hasEvidencePermission.value &&
    current != null &&
    ['active', 'blocked'].includes(current.status)
  );
});

const showEvidenceListOnly = computed(() => {
  const current = task.value;
  return (
    isOwner.value &&
    hasEvidencePermission.value &&
    current != null &&
    ['pending', 'accepted', 'rejected'].includes(current.status)
  );
});

const showEvidenceSection = computed(
  () => showEvidencePanel.value || showEvidenceListOnly.value,
);

const canSubmitEvidence = computed(
  () =>
    isOwner.value &&
    hasEvidencePermission.value &&
    (task.value?.status === 'active' || task.value?.status === 'blocked'),
);

const canEditTask = computed(() => {
  const current = task.value;
  if (!current || !['draft', 'todo'].includes(current.status)) return false;
  return sessionStore.hasPermission('task.create');
});
const canEditCycle = computed(
  () => canEditTask.value && task.value?.status === 'draft',
);

const STATUS_TEXT: Record<string, string> = {
  draft: '草稿',
  todo: '未开始',
  active: '进行中',
  blocked: '阻塞',
  pending: '待验收',
  accepted: '已验收',
  rejected: '已打回',
  cancelled: '已取消',
};
function statusText(status: string): string {
  return STATUS_TEXT[status] ?? status;
}

function statusTagType(
  status: string,
): 'primary' | 'success' | 'warning' | 'danger' | 'info' {
  if (status === 'active') return 'success';
  if (status === 'blocked' || status === 'rejected') return 'danger';
  if (status === 'pending') return 'warning';
  if (status === 'accepted') return 'primary';
  return 'info';
}

async function loadExtra(): Promise<void> {
  try {
    const row = await get<{
      work_type_snapshot?: { name?: string } | null;
      created_by?: number | null;
    }>(`/tasks/${encodeURIComponent(String(route.params.id ?? ''))}`);
    extra.value = {
      workTypeName: row.work_type_snapshot?.name ?? '',
      createdBy: row.created_by ?? null,
    };
  } catch {
    extra.value = { workTypeName: '', createdBy: null };
  }
}

async function loadOwnerOptionsData(): Promise<void> {
  try {
    ownerOptions.value = await listOwnerOptions();
  } catch {
    ownerOptions.value = [];
  }
}

async function loadEvidence(): Promise<void> {
  if (!task.value || !showEvidenceSection.value) return;
  try {
    evidence.value = await getEvidence(String(task.value.id));
  } catch {
    evidence.value = [];
  }
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  notFound.value = false;
  try {
    task.value = await getTaskDetail(String(route.params.id ?? ''));
  } catch (cause) {
    task.value = null;
    evidence.value = [];
    if (cause instanceof ApiError && cause.status === 404) {
      notFound.value = true;
    } else if (cause instanceof ApiError && cause.status === 403) {
      error.value = '没有查看该任务的权限';
    } else {
      error.value = messageOf(cause, '加载任务失败，请稍后重试');
    }
  } finally {
    loading.value = false;
  }
  if (task.value && showEvidenceSection.value) {
    await loadEvidence();
  }
}

function messageOf(cause: unknown, fallback = '操作失败，请稍后重试'): string {
  return cause instanceof ApiError ? cause.message : fallback;
}

async function runAction(
  action: () => Promise<unknown>,
  successText = '操作成功',
): Promise<void> {
  if (submitting.value) return;
  submitting.value = true;
  try {
    await action();
    ElMessage.success(successText);
  } catch (cause) {
    ElMessage.error(messageOf(cause));
  } finally {
    submitting.value = false;
  }
  await load();
}

const mainAction = computed<{
  label: string;
  key: 'start' | 'submit' | 'accept';
} | null>(() => {
  const current = task.value;
  if (!current) return null;
  if (
    ['draft', 'todo'].includes(current.status) &&
    hasProgressPermission.value
  ) {
    return { label: '开始', key: 'start' };
  }
  if (
    current.status === 'active' &&
    hasProgressPermission.value &&
    isOwner.value
  ) {
    return { label: '提交验收', key: 'submit' };
  }
  if (current.status === 'pending' && sessionStore.hasPermission('task.accept')) {
    return { label: '通过', key: 'accept' };
  }
  return null;
});

const canProgress = computed(
  () =>
    hasProgressPermission.value &&
    ['active', 'blocked'].includes(task.value?.status ?? ''),
);
const canBlock = computed(
  () => hasProgressPermission.value && task.value?.status === 'active',
);
const canCancel = computed(
  () =>
    hasProgressPermission.value &&
    ['draft', 'todo', 'active', 'blocked'].includes(task.value?.status ?? ''),
);
const hasMoreActions = computed(
  () => canProgress.value || canBlock.value || canCancel.value,
);

function onMainAction(): void {
  const current = task.value;
  const action = mainAction.value;
  if (!current || !action) return;

  if (action.key === 'start') {
    void runAction(async () => {
      if (current.status === 'draft') {
        await transitionTask(String(current.id), 'todo');
        await transitionTask(String(current.id), 'active');
      } else if (current.status === 'todo') {
        await transitionTask(String(current.id), 'active');
      }
    }, '已开始');
    return;
  }

  if (action.key === 'submit') {
    void runAction(
      () => submitForAcceptance(String(current.id)),
      '已提交验收',
    );
    return;
  }

  void runAction(
    () => transitionTask(String(current.id), 'accepted'),
    '已通过',
  );
}

function handleCommand(command: string): void {
  if (command === 'progress') {
    openProgressModal();
  } else if (command === 'block') {
    openBlockModal();
  } else if (command === 'cancel') {
    openCancelTask();
  }
}

// ===== 标题行内编辑（左侧） =====
const editingTitle = ref(false);
const titleValue = ref('');
const titleError = ref('');
const titleSaving = ref(false);

function startTitleEdit(): void {
  if (!canEditTask.value || !task.value) return;
  titleValue.value = task.value.title;
  titleError.value = '';
  editingTitle.value = true;
}

function cancelTitleEdit(): void {
  editingTitle.value = false;
  titleError.value = '';
}

async function saveTitleEdit(): Promise<void> {
  const current = task.value;
  if (!current || !editingTitle.value || titleSaving.value) return;
  const value = titleValue.value.trim();
  if (!value) {
    titleError.value = '标题不能为空';
    return;
  }
  titleSaving.value = true;
  titleError.value = '';
  try {
    await patch(`/tasks/${encodeURIComponent(String(current.id))}`, {
      body: { title: value },
    });
    editingTitle.value = false;
    ElMessage.success('已保存');
    await load();
    await loadExtra();
  } catch (cause) {
    const msg = messageOf(cause, '保存失败，请稍后重试');
    titleError.value = msg;
    ElMessage.error(msg);
  } finally {
    titleSaving.value = false;
  }
}

// ===== 取消任务 =====
const cancelModalVisible = ref(false);
const cancelReason = ref('');
const cancelError = ref('');
const cancelSubmitting = ref(false);
const cancelNeedsReason = computed(() =>
  ['active', 'blocked'].includes(task.value?.status ?? ''),
);

function openCancelTask(): void {
  if (!task.value) return;
  if (!cancelNeedsReason.value) {
    void confirmCancelDraft();
    return;
  }
  cancelReason.value = '';
  cancelError.value = '';
  cancelModalVisible.value = true;
}

async function confirmCancelDraft(): Promise<void> {
  const current = task.value;
  if (!current) return;
  const ok = await confirmDanger(
    `确定取消任务「${current.title}」吗？取消后任务不再执行，此操作不可撤销。`,
    { title: '取消任务', confirmText: '取消任务' },
  );
  if (!ok) return;
  await runAction(
    () => transitionTask(String(current.id), 'cancelled', '草稿或未开始任务取消'),
    '任务已取消',
  );
}

async function confirmCancel(): Promise<void> {
  const current = task.value;
  if (!current || cancelSubmitting.value) return;
  const reason =
    cancelReason.value.trim() || '任务取消（未填写原因）';
  cancelSubmitting.value = true;
  cancelError.value = '';
  try {
    await transitionTask(String(current.id), 'cancelled', reason);
    cancelModalVisible.value = false;
    ElMessage.success('任务已取消');
    await load();
  } catch (cause) {
    const msg = messageOf(cause, '取消失败，请稍后重试');
    cancelError.value = msg;
    ElMessage.error(msg);
  } finally {
    cancelSubmitting.value = false;
  }
}

// ===== 更新进度 =====
const progressModalVisible = ref(false);
const progressValue = ref(0);
const progressError = ref('');

function openProgressModal(): void {
  progressValue.value = Number(task.value?.progress ?? 0);
  progressError.value = '';
  progressModalVisible.value = true;
}

async function confirmProgress(): Promise<void> {
  const progress = Number(progressValue.value);
  if (!Number.isInteger(progress) || progress < 0 || progress > 100) {
    progressError.value = '进度需为 0-100 的整数';
    return;
  }
  progressModalVisible.value = false;
  await runAction(
    () => updateProgressApi(String(task.value?.id), progress),
    '进度已保存',
  );
}

// ===== 标记阻塞 =====
const blockModalVisible = ref(false);
const blockReason = ref('');
const blockFollowUp = ref('');
const blockError = ref('');

function openBlockModal(): void {
  blockReason.value = '';
  blockFollowUp.value = '';
  blockError.value = '';
  blockModalVisible.value = true;
}

async function confirmBlock(): Promise<void> {
  if (!blockReason.value.trim()) {
    blockError.value = '请填写阻塞原因';
    return;
  }
  if (!blockFollowUp.value) {
    blockError.value = '请选择跟进日期';
    return;
  }
  blockModalVisible.value = false;
  await runAction(
    () =>
      blockTaskApi(
        String(task.value?.id),
        blockReason.value.trim(),
        blockFollowUp.value,
      ),
    '任务已阻塞',
  );
}

async function onEvidenceSubmitted(): Promise<void> {
  await load();
}

function onTaskSaved(field: TaskDetailEditableField, value: string | number): void {
  const current = task.value;
  if (!current) return;

  if (field === 'priority') {
    current.priority = String(value);
  } else if (field === 'startDate') {
    current.startDate = String(value);
  } else if (field === 'dueDate') {
    current.dueDate = String(value);
  } else if (field === 'planDays') {
    current.planDays = Number(value);
  } else {
    const ownerId = Number(value);
    current.ownerId = ownerId;
    const option = ownerOptions.value.find((item) => item.id === ownerId);
    if (option) {
      current.ownerName = option.displayName;
    }
  }
}

onMounted(() => {
  void load();
  void loadExtra();
  void loadOwnerOptionsData();
});
</script>

<template>
  <section class="task-detail">
    <el-skeleton v-if="loading" :rows="8" animated />

    <el-result v-else-if="notFound" icon="warning" title="任务不存在" />

    <el-result v-else-if="error" icon="error" :title="error">
      <template #extra>
        <el-button type="primary" size="small" @click="load">重试</el-button>
      </template>
    </el-result>

    <template v-else-if="task">
      <div class="td-topbar">
        <div class="td-topbar-id">
          <span
            class="td-dot"
            :data-status="task.status"
            aria-hidden="true"
          ></span>
          <span class="td-no">{{ task.taskNo }}</span>
          <el-tag
            size="small"
            :type="statusTagType(task.status)"
            data-test="task-status"
          >
            {{ statusText(task.status) }}
          </el-tag>
        </div>

        <div class="td-topbar-actions">
          <el-button
            v-if="mainAction"
            type="primary"
            size="small"
            :loading="submitting"
            @click="onMainAction"
          >
            {{ mainAction.label }}
          </el-button>

          <el-dropdown
            v-if="hasMoreActions"
            trigger="click"
            @command="handleCommand"
          >
            <el-button size="small" :icon="MoreFilled">更多</el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item v-if="canProgress" command="progress">
                  更新进度
                </el-dropdown-item>
                <el-dropdown-item v-if="canBlock" command="block">
                  标记阻塞
                </el-dropdown-item>
                <el-dropdown-item v-if="canCancel" command="cancel" divided>
                  <span class="td-danger-item">取消任务</span>
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </div>

      <div class="td-layout">
        <div class="td-main">
          <div v-if="editingTitle" class="td-title-edit">
            <el-input
              v-model="titleValue"
              size="small"
              maxlength="200"
              aria-label="任务标题"
              @keyup.enter="saveTitleEdit"
              @keyup.esc="cancelTitleEdit"
            />
            <el-button
              size="small"
              type="primary"
              :loading="titleSaving"
              @click="saveTitleEdit"
            >
              保存标题
            </el-button>
            <el-button size="small" @click="cancelTitleEdit">取消</el-button>
          </div>

          <h1
            v-else
            class="td-title"
            :class="{ 'td-editable': canEditTask }"
            :title="canEditTask ? '点击修改标题' : undefined"
            @click="startTitleEdit"
          >
            {{ task.title }}
          </h1>

          <p v-if="titleError" class="task-detail-error" role="alert">
            {{ titleError }}
          </p>

          <section v-if="task.blockedReason" class="task-detail-card">
            <h2>阻塞信息</h2>
            <p>{{ task.blockedReason }}</p>
            <p v-if="task.blockedFollowUpDate" class="task-detail-muted">
              跟进日期：{{ task.blockedFollowUpDate }}
            </p>
          </section>

          <section
            v-if="task.dod && task.dod.length > 0"
            class="task-detail-card"
          >
            <h2>DoD 验收标准</h2>
            <ul class="task-dod-list">
              <li v-for="(item, index) in task.dod" :key="index">
                <strong>{{ item.name }}</strong>
                <p>验收标准：{{ item.criteria }}</p>
                <p class="task-detail-muted">证据要求：{{ item.evidence }}</p>
              </li>
            </ul>
          </section>

          <EvidencePanel
            v-if="showEvidencePanel"
            :task-id="String(task.id)"
            :evidence="evidence"
            :can-submit="canSubmitEvidence"
            @submitted="onEvidenceSubmitted"
          />

          <section v-else-if="showEvidenceListOnly" class="task-detail-card">
            <h2>证据与验收</h2>
            <el-empty
              v-if="evidence.length === 0"
              description="暂未提交证据"
            />
            <ul v-else class="evidence-list">
              <li v-for="item in evidence" :key="item.id">
                <div class="evidence-version">
                  V{{ item.version }}
                  <span v-if="item.isLate" class="evidence-late">迟交</span>
                </div>
                <p class="evidence-time">{{ item.submittedAt }}</p>
                <p class="evidence-text">{{ item.text }}</p>
              </li>
            </ul>
          </section>
        </div>

        <aside class="td-side" aria-label="任务属性">
          <TaskDetailProps
            :task="task"
            :extra="extra"
            :can-edit-task="canEditTask"
            :can-edit-cycle="canEditCycle"
            :cross-month="crossMonth"
            :owner-options="ownerOptions"
            @saved="onTaskSaved"
          />
        </aside>
      </div>

      <div class="td-bottom">
        <el-button size="small" @click="router.back()">返回</el-button>
      </div>

      <el-dialog
        v-model="cancelModalVisible"
        title="取消任务"
        width="420px"
        append-to-body
      >
        <p class="td-modal-text">
          确定取消任务「{{ task.title }}」吗？取消后任务不再执行，此操作不可撤销。
        </p>
        <el-form
          v-if="cancelNeedsReason"
          class="td-dialog-form"
          label-position="top"
        >
          <el-form-item label="取消原因（选填）">
            <el-input
              v-model="cancelReason"
              type="textarea"
              :rows="3"
              placeholder="可填写取消原因"
            />
          </el-form-item>
        </el-form>
        <p v-if="cancelError" class="task-detail-error" role="alert">
          {{ cancelError }}
        </p>
        <template #footer>
          <el-button size="small" @click="cancelModalVisible = false">
            返回
          </el-button>
          <el-button
            size="small"
            type="danger"
            :loading="cancelSubmitting"
            @click="confirmCancel"
          >
            取消任务
          </el-button>
        </template>
      </el-dialog>

      <el-dialog
        v-model="progressModalVisible"
        title="更新进度"
        width="360px"
        append-to-body
      >
        <el-form class="td-dialog-form" label-position="top">
          <el-form-item label="当前进度（0-100）">
            <el-input-number
              v-model="progressValue"
              :min="0"
              :max="100"
              :step="1"
              step-strictly
            />
          </el-form-item>
        </el-form>
        <p v-if="progressError" class="task-detail-error" role="alert">
          {{ progressError }}
        </p>
        <template #footer>
          <el-button size="small" @click="progressModalVisible = false">
            取消
          </el-button>
          <el-button size="small" type="primary" @click="confirmProgress">
            保存进度
          </el-button>
        </template>
      </el-dialog>

      <el-dialog
        v-model="blockModalVisible"
        title="阻塞任务"
        width="420px"
        append-to-body
      >
        <el-form class="td-dialog-form" label-position="top">
          <el-form-item label="阻塞原因">
            <el-input
              v-model="blockReason"
              type="textarea"
              :rows="3"
              placeholder="请填写阻塞原因"
            />
          </el-form-item>
          <el-form-item label="跟进日期">
            <el-date-picker
              v-model="blockFollowUp"
              type="date"
              value-format="YYYY-MM-DD"
              placeholder="选择日期"
              style="width: 100%"
            />
          </el-form-item>
        </el-form>
        <p v-if="blockError" class="task-detail-error" role="alert">
          {{ blockError }}
        </p>
        <template #footer>
          <el-button size="small" @click="blockModalVisible = false">
            取消
          </el-button>
          <el-button size="small" type="primary" @click="confirmBlock">
            确认阻塞
          </el-button>
        </template>
      </el-dialog>
    </template>
  </section>
</template>

<style scoped>
.task-detail {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.td-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 6px 0;
}

.td-topbar-id {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: var(--muted);
}

.td-no {
  font-weight: 600;
  color: var(--text, var(--fg));
}

.td-dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  border: 1.5px solid var(--muted);
  background: transparent;
  vertical-align: middle;
}

.td-dot[data-status='active'] {
  border-color: var(--state-success);
  background: var(--state-success);
}

.td-dot[data-status='blocked'] {
  border-color: var(--state-danger);
  background: var(--state-danger);
}

.td-dot[data-status='pending'] {
  border-color: var(--state-warn);
  background: var(--state-warn);
}

.td-dot[data-status='accepted'] {
  border-color: var(--state-success);
  background: var(--state-success);
}

.td-dot[data-status='rejected'] {
  border-color: var(--state-danger);
}

.td-dot[data-status='todo'] {
  border-color: var(--accent);
}

.td-topbar-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.td-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 280px;
  gap: 16px;
  align-items: start;
}

.td-main {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}

.td-title {
  margin: 4px 0 0;
  font-size: 20px;
  font-weight: 600;
  line-height: 1.4;
  border-radius: var(--r-sm);
}

.td-editable {
  cursor: pointer;
}

.td-editable:hover {
  background: var(--surface-2);
}

.td-title-edit {
  display: flex;
  gap: 6px;
  align-items: center;
}

.td-title-edit .el-input {
  flex: 1;
}

.td-side {
  min-width: 0;
}

.task-detail-card {
  padding: 12px 14px;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
  box-shadow: none;
}

.task-detail-card h2 {
  font-size: 12px;
  font-weight: 600;
  margin-bottom: 7px;
}

.task-detail-muted {
  font-size: 10.5px;
  color: var(--muted);
}

.task-dod-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  font-size: 11.5px;
}

.task-dod-list strong {
  display: block;
  margin-bottom: 2px;
}

.task-detail-error {
  padding: 7px 10px;
  border: 1px solid var(--danger-border);
  border-radius: var(--r-md);
  background: var(--danger-soft);
  color: var(--state-danger);
  font-size: 11px;
}

.task-detail-back,
.td-bottom {
  display: flex;
  justify-content: flex-start;
}

.td-danger-item {
  color: var(--state-danger);
}

.td-modal-text {
  margin: 0 0 12px;
  font-size: 13px;
  line-height: 1.6;
}

.td-dialog-form {
  width: 100%;
}

.evidence-list {
  display: flex;
  flex-direction: column;
  gap: 7px;
  list-style: none;
  padding: 0;
  margin: 0;
}

.evidence-list li {
  padding: 8px 10px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface-2);
}

.evidence-version {
  font-size: 10.5px;
  color: var(--muted);
}

.evidence-late {
  color: var(--state-danger);
  margin-left: 5px;
}

.evidence-time {
  margin-top: 3px;
  font-size: 10.5px;
  color: var(--muted);
}

.evidence-text {
  margin-top: 3px;
  font-size: 11.5px;
  white-space: pre-wrap;
}

@media (max-width: 1100px) {
  .td-layout {
    grid-template-columns: 1fr;
  }
}
</style>
<<<END>>>

<<<FILE path="apps/web/src/components/tasks/TaskDetailProps.vue">>>
<script setup lang="ts">
import { computed, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { EditPen } from '@element-plus/icons-vue';
import { ApiError, patch } from '../../api/client';
import type { TaskDetail, TaskOwnerOption } from '../../api/tasks';

interface CrossMonthSummary {
  prepaid: number;
  currentMonthPlanDays: number;
  currentMonthPrepaid: number;
  remaining: number;
}

type EditField = 'priority' | 'startDate' | 'dueDate' | 'planDays' | 'owner';

const props = defineProps<{
  task: TaskDetail;
  extra: { workTypeName: string; createdBy: number | null };
  canEditTask: boolean;
  canEditCycle: boolean;
  crossMonth: CrossMonthSummary | null;
  ownerOptions: TaskOwnerOption[];
}>();

const emit = defineEmits<{
  saved: [field: EditField, value: string | number];
}>();

const editingField = ref<EditField | null>(null);
const editTextValue = ref('');
const editNumberValue = ref(0);
const ownerSelectValue = ref<number | null>(null);
const editError = ref('');
const editSaving = ref(false);

const STATUS_TEXT: Record<string, string> = {
  draft: '草稿',
  todo: '未开始',
  active: '进行中',
  blocked: '阻塞',
  pending: '待验收',
  accepted: '已验收',
  rejected: '已打回',
  cancelled: '已取消',
};

const CATEGORY_TEXT: Record<string, string> = {
  A: 'A 类',
  B: 'B 类',
  C: 'C 类',
  D: 'D 类',
};

const ownerLabel = computed(() => {
  const option = props.ownerOptions.find(
    (item) => item.id === props.task.ownerId,
  );
  return (
    option?.displayName ??
    props.task.ownerName ??
    `用户 ${props.task.ownerId}`
  );
});

function statusText(status: string): string {
  return STATUS_TEXT[status] ?? status;
}

function isEditable(field: EditField): boolean {
  if (field === 'owner') {
    return props.canEditTask && props.ownerOptions.length > 0;
  }
  if (['startDate', 'dueDate', 'planDays'].includes(field)) {
    return props.canEditCycle;
  }
  if (field === 'priority') {
    return props.canEditTask;
  }
  return false;
}

function startEdit(field: EditField): void {
  if (!isEditable(field)) return;
  editingField.value = field;
  editError.value = '';
  if (field === 'owner') {
    ownerSelectValue.value = props.task.ownerId;
  } else if (field === 'planDays') {
    editNumberValue.value = Number(props.task.planDays);
  } else if (field === 'startDate') {
    editTextValue.value = props.task.startDate ?? '';
  } else if (field === 'dueDate') {
    editTextValue.value = props.task.dueDate ?? '';
  } else {
    editTextValue.value = props.task.priority;
  }
}

function cancelEdit(): void {
  editingField.value = null;
  editError.value = '';
}

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '保存失败，请稍后重试';
}

async function saveEdit(): Promise<void> {
  const field = editingField.value;
  if (!field || editSaving.value) return;

  const body: Record<string, unknown> = {};
  let savedValue: string | number = '';

  if (field === 'priority') {
    savedValue = editTextValue.value;
    body.priority = editTextValue.value;
  } else if (field === 'startDate') {
    const value = editTextValue.value;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      editError.value = '请选择日期';
      return;
    }
    savedValue = value;
    body.start_date = value;
  } else if (field === 'dueDate') {
    const value = editTextValue.value;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      editError.value = '请选择日期';
      return;
    }
    savedValue = value;
    body.due_date = value;
  } else if (field === 'planDays') {
    const days = editNumberValue.value;
    if (!Number.isFinite(days) || days <= 0) {
      editError.value = '计划人天需大于 0';
      return;
    }
    savedValue = days;
    body.plan_days = days;
  } else if (field === 'owner') {
    if (ownerSelectValue.value == null) {
      editError.value = '请选择负责人';
      return;
    }
    savedValue = ownerSelectValue.value;
    body.owner_id = ownerSelectValue.value;
  }

  editSaving.value = true;
  editError.value = '';
  try {
    await patch(`/tasks/${encodeURIComponent(String(props.task.id))}`, {
      body,
    });
    editingField.value = null;
    ElMessage.success('已保存');
    emit('saved', field, savedValue);
  } catch (cause) {
    const msg = messageOf(cause);
    editError.value = msg;
    ElMessage.error(msg);
  } finally {
    editSaving.value = false;
  }
}

function onOwnerChange(): void {
  void saveEdit();
}

function onPriorityChange(): void {
  void saveEdit();
}

function onStartDateChange(): void {
  void saveEdit();
}

function onDueDateChange(): void {
  void saveEdit();
}

function onPlanDaysChange(): void {
  void saveEdit();
}
</script>

<template>
  <el-card class="td-props-card" shadow="never">
    <template #header>
      <div class="td-props-header">
        <span>属性</span>
        <span v-if="canEditTask || canEditCycle" class="td-props-hint">
          点击可编辑
        </span>
      </div>
    </template>

    <div class="td-prop">
      <span class="td-prop-label">状态</span>
      <span class="td-prop-value">
        <span class="td-dot" :data-status="task.status" aria-hidden="true"></span>
        {{ statusText(task.status) }}
      </span>
    </div>

    <div
      class="td-prop"
      :class="{ 'td-prop-editable': isEditable('owner') }"
      @click="isEditable('owner') && startEdit('owner')"
    >
      <span class="td-prop-label">负责人</span>
      <div v-if="editingField === 'owner'" class="td-prop-edit" @click.stop>
        <el-select
          v-model="ownerSelectValue"
          size="small"
          filterable
          placeholder="选择负责人"
          @change="onOwnerChange"
          @keydown.esc="cancelEdit"
        >
          <el-option
            v-for="option in ownerOptions"
            :key="option.id"
            :label="option.displayName"
            :value="option.id"
          />
        </el-select>
      </div>
      <div v-else class="td-prop-value">
        <span>{{ ownerLabel }}</span>
        <el-icon
          v-if="isEditable('owner')"
          class="td-edit-icon"
          data-test="edit-icon"
        >
          <EditPen />
        </el-icon>
      </div>
    </div>

    <div
      class="td-prop"
      :class="{ 'td-prop-editable': isEditable('priority') }"
      @click="isEditable('priority') && startEdit('priority')"
    >
      <span class="td-prop-label">优先级</span>
      <div v-if="editingField === 'priority'" class="td-prop-edit" @click.stop>
        <el-select
          v-model="editTextValue"
          size="small"
          @change="onPriorityChange"
          @keydown.esc="cancelEdit"
        >
          <el-option label="P0" value="P0" />
          <el-option label="P1" value="P1" />
          <el-option label="P2" value="P2" />
          <el-option label="P3" value="P3" />
        </el-select>
      </div>
      <div v-else class="td-prop-value" data-test="prop-priority">
        <span class="td-priority" :data-priority="task.priority">
          {{ task.priority }}
        </span>
        <el-icon
          v-if="isEditable('priority')"
          class="td-edit-icon"
          data-test="edit-icon"
        >
          <EditPen />
        </el-icon>
      </div>
    </div>

    <div
      class="td-prop"
      :class="{ 'td-prop-editable': isEditable('startDate') }"
      @click="isEditable('startDate') && startEdit('startDate')"
    >
      <span class="td-prop-label">起始日期</span>
      <div v-if="editingField === 'startDate'" class="td-prop-edit" @click.stop>
        <el-date-picker
          v-model="editTextValue"
          type="date"
          value-format="YYYY-MM-DD"
          placeholder="选择开始日期"
          size="small"
          @change="onStartDateChange"
          @keydown.esc="cancelEdit"
        />
      </div>
      <div v-else class="td-prop-value" data-test="prop-startDate">
        <span>{{ task.startDate || '—' }}</span>
        <el-icon
          v-if="isEditable('startDate')"
          class="td-edit-icon"
          data-test="edit-icon"
        >
          <EditPen />
        </el-icon>
      </div>
    </div>

    <div
      class="td-prop"
      :class="{ 'td-prop-editable': isEditable('dueDate') }"
      @click="isEditable('dueDate') && startEdit('dueDate')"
    >
      <span class="td-prop-label">截止日期</span>
      <div v-if="editingField === 'dueDate'" class="td-prop-edit" @click.stop>
        <el-date-picker
          v-model="editTextValue"
          type="date"
          value-format="YYYY-MM-DD"
          placeholder="选择截止日期"
          size="small"
          @change="onDueDateChange"
          @keydown.esc="cancelEdit"
        />
      </div>
      <div v-else class="td-prop-value" data-test="prop-dueDate">
        <span>{{ task.dueDate || '—' }}</span>
        <el-icon
          v-if="isEditable('dueDate')"
          class="td-edit-icon"
          data-test="edit-icon"
        >
          <EditPen />
        </el-icon>
      </div>
    </div>

    <div
      class="td-prop"
      :class="{ 'td-prop-editable': isEditable('planDays') }"
      @click="isEditable('planDays') && startEdit('planDays')"
    >
      <span class="td-prop-label">计划人天</span>
      <div v-if="editingField === 'planDays'" class="td-prop-edit" @click.stop>
        <el-input-number
          v-model="editNumberValue"
          size="small"
          :min="0.5"
          :step="0.5"
          :precision="1"
          @change="onPlanDaysChange"
          @keydown.esc="cancelEdit"
        />
      </div>
      <div v-else class="td-prop-value" data-test="prop-planDays">
        <span>{{ Number(task.planDays) }} 人天</span>
        <el-icon
          v-if="isEditable('planDays')"
          class="td-edit-icon"
          data-test="edit-icon"
        >
          <EditPen />
        </el-icon>
      </div>
    </div>

    <div class="td-prop">
      <span class="td-prop-label">类别</span>
      <span class="td-prop-value">
        {{ CATEGORY_TEXT[task.category] ?? task.category }}
      </span>
    </div>

    <div class="td-prop">
      <span class="td-prop-label">工作类型</span>
      <span class="td-prop-value">{{ extra.workTypeName || '—' }}</span>
    </div>

    <div class="td-prop">
      <span class="td-prop-label">固定积分</span>
      <span class="td-prop-value">{{ task.fixedPoints }}</span>
    </div>

    <div class="td-prop">
      <span class="td-prop-label">进度</span>
      <span class="td-prop-value td-progress">
        <span class="td-progress-track">
          <span
            class="td-progress-bar"
            :style="{ width: Math.min(100, Math.max(0, task.progress)) + '%' }"
          ></span>
        </span>
        {{ task.progress }}%
      </span>
    </div>

    <div v-if="crossMonth" class="td-prop">
      <span class="td-prop-label">跨月</span>
      <span class="td-prop-value">预支 {{ crossMonth.prepaid }} 分</span>
    </div>

    <p v-if="editError" class="td-edit-error" role="alert">{{ editError }}</p>
    <el-button
      v-if="editingField"
      size="small"
      class="td-cancel-edit"
      text
      @click="cancelEdit"
    >
      取消修改
    </el-button>
  </el-card>
</template>

<style scoped>
.td-props-card {
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
  box-shadow: none;
  --el-card-padding: 10px 12px;
}

.td-props-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
  font-weight: 600;
}

.td-props-hint {
  font-size: 11px;
  font-weight: 400;
  color: var(--muted);
}

.td-prop {
  display: grid;
  grid-template-columns: 72px minmax(0, 1fr);
  align-items: center;
  min-height: 34px;
  border-bottom: 1px solid var(--border-soft);
  font-size: 12px;
}

.td-prop:last-of-type {
  border-bottom: none;
}

.td-prop-editable {
  cursor: pointer;
}

.td-prop-editable:hover .td-prop-value {
  background: var(--surface-2);
}

.td-prop-label {
  color: var(--muted);
}

.td-prop-value {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  padding: 4px 6px;
  border-radius: var(--r-sm);
  color: var(--text, var(--fg));
  text-align: left;
}

.td-prop-edit {
  min-width: 0;
}

.td-edit-icon {
  font-size: 13px;
  color: var(--muted);
}

.td-priority {
  font-weight: 600;
}

.td-priority[data-priority='P0'],
.td-priority[data-priority='P1'] {
  color: var(--state-danger);
}

.td-dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  border: 1.5px solid var(--muted);
  background: transparent;
}

.td-dot[data-status='active'] {
  border-color: var(--state-success);
  background: var(--state-success);
}

.td-dot[data-status='blocked'] {
  border-color: var(--state-danger);
  background: var(--state-danger);
}

.td-dot[data-status='pending'] {
  border-color: var(--state-warn);
  background: var(--state-warn);
}

.td-dot[data-status='accepted'] {
  border-color: var(--state-success);
  background: var(--state-success);
}

.td-dot[data-status='rejected'] {
  border-color: var(--state-danger);
}

.td-dot[data-status='todo'] {
  border-color: var(--accent);
}

.td-progress {
  gap: 8px;
}

.td-progress-track {
  display: inline-block;
  width: 80px;
  height: 4px;
  border-radius: 999px;
  background: var(--surface-2);
  overflow: hidden;
}

.td-progress-bar {
  display: block;
  height: 100%;
  background: var(--accent);
}

.td-edit-error {
  margin: 8px 0 0;
  padding: 7px 10px;
  border: 1px solid var(--danger-border);
  border-radius: var(--r-md);
  background: var(--danger-soft);
  color: var(--state-danger);
  font-size: 11px;
}

.td-cancel-edit {
  margin-top: 6px;
  padding: 0;
  color: var(--muted);
  font-size: 11px;
}
</style>
<<<END>>>

<<<FILE path="apps/web/src/components/tasks/TaskDetailProps.spec.ts">>>
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import ElementPlus, { ElMessage } from 'element-plus';
import TaskDetailProps from './TaskDetailProps.vue';
import type { TaskDetail, TaskOwnerOption } from '../../api/tasks';
import { patch } from '../../api/client';

vi.mock('element-plus', async (importOriginal) => {
  const actual = await importOriginal<typeof import('element-plus')>();
  return {
    ...actual,
    ElMessage: {
      ...actual.ElMessage,
      success: vi.fn(),
      error: vi.fn(),
    },
  };
});

vi.mock('../../api/client', () => ({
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

const successSpy = vi.mocked(ElMessage.success);

function makeTask(overrides: Partial<TaskDetail> = {}): TaskDetail {
  return {
    id: 9,
    taskNo: 'T-009',
    title: '测试任务',
    status: 'draft',
    priority: 'P2',
    dueDate: '2026-12-20',
    progress: 0,
    category: 'A',
    planDays: 2,
    ownerName: '负责人',
    periodMonth: '2026-12',
    ownerId: 1,
    startDate: '2026-12-01',
    fixedPoints: 10,
    isCrossMonth: false,
    ...overrides,
  };
}

function makeOwnerOptions(): TaskOwnerOption[] {
  return [{ id: 1, displayName: '负责人', orgUnitName: null, roles: [] }];
}

const mountedWrappers: ReturnType<typeof mount>[] = [];

function mountProps(
  task: TaskDetail,
  props: { canEditTask: boolean; canEditCycle: boolean } = {
    canEditTask: false,
    canEditCycle: false,
  },
) {
  const wrapper = mount(TaskDetailProps, {
    attachTo: document.body,
    global: {
      plugins: [ElementPlus],
      stubs: {
        Teleport: true,
      },
    },
    props: {
      task,
      extra: { workTypeName: '', createdBy: null },
      canEditTask: props.canEditTask,
      canEditCycle: props.canEditCycle,
      crossMonth: null,
      ownerOptions: makeOwnerOptions(),
    },
  });
  mountedWrappers.push(wrapper);
  return wrapper;
}

beforeEach(() => {
  vi.clearAllMocks();
  successSpy.mockClear();
  vi.mocked(patch).mockResolvedValue({});
});

afterEach(() => {
  for (const wrapper of mountedWrappers.splice(0)) {
    wrapper.unmount();
  }
  document.body.replaceChildren();
});

describe('TaskDetailProps', () => {
  it('渲染属性值', async () => {
    const wrapper = mountProps(makeTask({ priority: 'P1', planDays: 3 }), {
      canEditTask: false,
      canEditCycle: false,
    });
    await flushPromises();

    expect(wrapper.text()).toContain('P1');
    expect(wrapper.text()).toContain('3 人天');
  });

  it('草稿任务编辑计划人天调用 PATCH', async () => {
    const wrapper = mountProps(
      makeTask({ status: 'draft', planDays: 2 }),
      {
        canEditTask: true,
        canEditCycle: true,
      },
    );
    await flushPromises();

    const row = wrapper.find('[data-test="prop-planDays"]');
    expect(row.exists()).toBe(true);
    await row.trigger('click');
    await flushPromises();

    const input = wrapper.findComponent({ name: 'ElInputNumber' });
    expect(input.exists()).toBe(true);
    input.vm.$emit('update:modelValue', 3);
    input.vm.$emit('change', 3);
    await flushPromises();

    expect(vi.mocked(patch)).toHaveBeenCalledWith('/tasks/9', {
      body: { plan_days: 3 },
    });
    expect(successSpy).toHaveBeenCalledWith('已保存');
  });

  it('进行中任务不渲染编辑图标', async () => {
    const wrapper = mountProps(makeTask({ status: 'active' }), {
      canEditTask: false,
      canEditCycle: false,
    });
    await flushPromises();

    expect(wrapper.find('[data-test="edit-icon"]').exists()).toBe(false);
    expect(wrapper.findComponent({ name: 'ElSelect' }).exists()).toBe(false);
  });
});
<<<END>>>