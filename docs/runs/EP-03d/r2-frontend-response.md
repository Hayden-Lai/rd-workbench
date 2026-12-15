# EP-03d 第 2 轮 frontend 原始回复（2026-12-15 22:24:04 北京时间）

<details><summary>思考过程</summary>

Let me analyze this task carefully.

The task is EP-03d: fix ElSelect recursive update in inline edit test case. The issue is in TaskDetailProps.vue where ElSelect v-model combined with @change calling saveEdit causes recursive updates. The previous round added `:teleported="false"` which didn't help and caused MyWorkView tests to fail massively.

Let me understand the root cause:
- In TaskDetailProps.vue, each editable field uses a component like ElSelect with `v-model="editTextValue"` and `@change="onPriorityChange"` which calls `saveEdit()`.
- saveEdit on success: sets `editingField.value = null`, emits 'saved', which triggers parent `onTaskSaved` → `load()` and `loadExtra()`.
- The parent `load()` replaces `task.value` with a new object from `getTaskDetail`. This updates the `task` prop passed to TaskDetailProps.
- This triggers ElSelect's reactive effects... but why recursive? The ElSelect's v-model `editTextValue` remains, but editingField becomes null, so the select is removed. Hmm.

Actually the recursion: ElSelect's `change` handler triggers `saveEdit`, which synchronously sets `editingField.value = null` before await patch? Let's see: saveEdit sets `editSaving.value = true`, awaits patch, then `editingField.value = null`. After await, the microtask continues. The `@change` handler is itself triggered from ElSelect internal. When `editingField` becomes null, the component is destroyed while in the middle of its change event processing. This can create loop? The ElSelect component emits change after updating modelValue via v-model. The v-model on ElSelect is `editTextValue`. When we call `select.vm.$emit('update:modelValue', 'P0')`, that sets editTextValue to 'P0'. Then `select.vm.$emit('change', 'P0')` triggers `onPriorityChange` → saveEdit. But in actual interaction, ElSelect emits update:modelValue and change together.

The reviewer says: "不要通过包装 onOwnerChange/onPriorityChange 等函数直接调用 saveEdit 来触发父组件重载。应在 saveEdit 成功后仅更新本地编辑状态，避免在 change 事件中同步触发父组件 load 导致递归更新；或使用 nextTick/防抖，并确保 ElSelect 的 v-model 与 change 事件不会互相触发。"

So the fix should be:
1. Don't have @change directly call saveEdit that updates parent task and removes the editing field synchronously while ElSelect is still emitting.
2. Use a watcher on the model value, or defer the save with nextTick.
3. Or better: restructure so the value changes trigger save asynchronously, and the local editing state doesn't dismantle immediately in a way that causes recursion.

Let me think about the ideal implementation. The current tests expect:
- For TaskDetailView.spec: click priority row, ElSelect appears, emit update:modelValue 'P0' and change 'P0', then flushPromises, patch called with { priority: 'P0' }, success toast.
- For TaskDetailProps.spec: click planDays row, ElInputNumber appears, emit update:modelValue 3 and change 3, patch called with { plan_days: 3 }.

The MyWorkView failures after adding teleported false are surprising. But likely the recursion in components propagates globally due to global error handler.

We need a solution that passes real Element Plus components, no stubs.

Root cause investigation: The problem may be with `@change` event plus v-model. Element Plus ElSelect's `change` event occurs when modelValue changes. When the test emits `update:modelValue` and then `change`, the `@change` handler calls `saveEdit`, which does `editingField.value = null`. This causes the ElSelect to unmount. But because the change event was artificially emitted by test (not real DOM), it may be okay. Why recursive?

Wait, let's look at previous error: The original code had `@change="saveEdit"` directly. Test emits update:modelValue and then change. saveEdit async: sets editSaving true, calls patch (mock resolved), then `editingField.value = null`, `ElMessage.success`, `emit('saved')`. The `emit('saved')` triggers parent's `onTaskSaved` → `load()` and `loadExtra()`. `load()` calls `getTaskDetail` mock returns makeTask. This updates task prop. Then TaskDetailProps re-renders with new task. But editingField is null so okay. Should not be recursive.

But the reviewer says root cause is saveEdit in change event triggers parent reload, causing ElSelect reactive dependency loop. Perhaps because the parent updated `task` object while TaskDetailProps was rendering due to edit state changes. Hmm.

Actually, the ElSelect recursion could come from `v-model="editTextValue"`: within ElSelect, update:modelValue sets the model value. Then `@change` triggers saveEdit → `editingField.value = null` → ElSelect gets destroyed. But maybe Element Plus's ElSelect emits change from a watcher that watches `modelValue`. When we set editingField null and due to v-if, the component tree updates. It might not be destroyed until next tick. But not recursive.

Let me consider another angle: In the previous version BEFORE this task, maybe the `@change` was `@change="saveEdit"` directly. The recursion occurred. The previous frontend added wrappers and teleported false, which didn't fix.

We need a robust fix. What if we remove `@change` entirely and rely on v-model with a watcher that saves? That's essentially same but deferred. But test emits update:modelValue and change; if we only watch the model, test's `select.vm.$emit('update:modelValue', 'P0')` would update `editTextValue` because v-model listener is attached. However, is emitting on the child component with v-model enough? `wrapper.findComponent({ name: 'ElSelect' }).vm.$emit('update:modelValue', 'P0')` triggers the component's emitted event, which v-model listens to, so `editTextValue` becomes 'P0'. Then a watcher on editTextValue can trigger save. But we need to be careful: the test also emits 'change'; if we no longer have @change handler, the change event is just unhandled but emitted.

The test requires `patch` called and success spy. So if we set up a watcher on editTextValue / editNumberValue / ownerSelectValue that calls save, then after `update:modelValue` emit and nextTick/flushPromises it should work. But we need to avoid save firing for initial setup and for other fields.

Alternative approach: keep @change but make saveEdit not remove editingField before the next tick, and not emit 'saved' synchronously. Also perhaps avoid parent load immediately. But parent load is expected to reload after save? The spec says "应在 saveEdit 成功后仅更新本地编辑状态，避免在 change 事件中同步触发父组件 load 导致递归更新". So maybe we should not emit 'saved' at all for this inline edit? But parent uses `saved` to reload. Hmm.

Let's re-read the current TaskDetailProps.vue: emit('saved') after patch success triggers `onTaskSaved` → `load()` and `loadExtra()`. The old implementation likely had this too. The issue is with ElSelect test after fix teleported false? The previous round introduced teleported false? Actually the provided current file already has teleported false and wrapper functions. We need to fix.

We could change to:
- Remove teleported false? Reviewer suggests evaluating removing it.
- Change saveEdit to defer cleanup and emit with `nextTick` or a microtask that doesn't conflict.
- Perhaps the cleanest: don't use `@change` at all; use a single `watch` on editing values that calls save with debounce, or `watch` and `nextTick`.

Let's design a robust implementation that:

1. For each field, use v-model on a dedicated ref.
2. Watch the ref for changes after user interaction, and trigger save via a function. But we must differentiate initial assignment by startEdit. We can set a flag or use watch with `flush: 'post'` and only when editingField matches.

But test emits both update:modelValue and change. If we watch the modelValue ref change, the watch callback will run on next tick. After flushPromises, patch should be called.

However, there's a subtlety: For priority, `editTextValue` is shared across priority/startDate/dueDate. If we watch `editTextValue`, changing dueDate might also trigger save while editingField is priority? We need to only act when editingField is the relevant field.

We can create a generic function `handleFieldCommit(field: EditField)` that reads the current value and calls saveEdit. But we need to avoid recursion.

Maybe better: Use `@change="onFieldChange('priority')"` but inside `onFieldChange`, use `nextTick` before calling saveEdit. Let's explore.

The ElSelect recursion might be due to calling `editingField.value = null` inside change handler while Element Plus is processing `setSoftFocus` or `visible` watchers. Deferring the save until next tick could avoid the loop.

Implementation:

```
function onPriorityChange(): void {
  void nextTick(() => {
    void saveEdit();
  });
}
```

But saveEdit is async and the nextTick callback returns Promise. Actually `nextTick` returns promise. We can:

```
function onPriorityChange(): void {
  void nextTick(() => {
    void saveEdit();
  });
}
```

This defers the `editingField.value = null` and emit to after Vue has finished the current update cycle. This might avoid recursion.

But the reviewer said "使用 nextTick/防抖，并确保 ElSelect 的 v-model 与 change 事件不会互相触发". So using nextTick could be acceptable.

However, we must ensure the test still passes: Test emits update:modelValue and change, then `await flushPromises()`. The nextTick callback runs within flushPromises. saveEdit calls patch (mock resolved immediate), then editingField null, emit saved. Parent load runs getTaskDetail. Should work.

But will the recursion still happen? Let's think: after `select.vm.$emit('update:modelValue', 'P0')`, v-model sets editTextValue = 'P0'. Then `select.vm.$emit('change', 'P0')`, our onPriorityChange schedules nextTick. Then flushPromises processes nextTick and microtasks. At that point the ElSelect component is still mounted. saveEdit sets editSaving true, awaits patch -> microtask. editingField null triggers unmount. The ElSelect unmounts after the current change handling. This should be fine.

But what about the `ElSelect` watcher that might still operate due to update:modelValue? Potential recursion from update:modelValue itself? Let's dig deeper into why original recursion occurred. The original test and code (without teleported false) maybe had `@change="saveEdit"` direct. Recursion in `<ElSelect>` "Maximum recursive updates exceeded in component <ElSelect>". Perhaps because `editingField.value = null` inside saveEdit destroyed ElSelect while it was handling the change event. Deferring with nextTick should fix.

For ElDropdown recursion: The test `dropdown.vm.$emit('command', 'cancel')` triggers `openCancelTask` → `confirmCancelDraft` → `confirmDanger` mock returns true → `runAction` → `transitionTask` mock resolves -> `ElMessage.success` and then `load()`. `load()` gets task again (makeTask status draft) and re-renders. The dropdown element? `hasMoreActions` remains true because status draft and canCancel true. The dropdown's command callback returns promise? Actually `handleCommand` calls `openCancelTask`, which for draft calls `void confirmCancelDraft()`. That returns a promise. The ElDropdown component maybe watches command. But why recursion in ElDropdown? Possibly because `runAction` reloads with same task state, and the dropdown re-renders. The command event was emitted manually; no actual menu selection. The ElDropdown internal state might be in a bad state due to teleported false? The previous round added teleported false, which maybe made dropdown DOM transition during command emit and caused recursion. The reviewer suggests removing teleported false from ElDropdown maybe.

The error says: Unhandled Rejection: Maximum recursive updates exceeded in component <ElDropdown>. This occurs in TaskDetailView tests for start and cancel actions. The ElDropdown is present because hasMoreActions true. The error probably originates from global component update due to something. It may be related to our changes teleported false, not original. We should remove `:teleported="false"` from ElDropdown? But TaskDetailView.vue currently has teleported false on ElDropdown. The spec says "为 ElDropdown 添加 :teleported=false 可能影响... 应评估是否需要保留；若仅为测试通过而添加，应移除". The original current file (before previous round?) likely had teleported false? Let's look at provided current TaskDetailView.vue: it contains `:teleported="false"` on ElDropdown. That may have been added in previous round. We should remove it to restore. But will removing it break tests? The tests use `findComponent({ name: 'ElDropdown' })`, not DOM query. Teleported false affects where dropdown content renders but not findComponent. Removing should be fine and may reduce recursion.

Also check ElSelect teleported false in TaskDetailProps.vue: The reviewer says adding teleported false caused MyWorkView failures? Actually TaskDetailProps is not used by MyWorkView (probably). But maybe global unhandled errors propagate. The teleported false on ElSelect may be unnecessary; remove it.

But we need to ensure the test for TaskDetailProps and TaskDetailView can still find ElSelect and interact. With teleported default true, the dropdown options render in body, but `findComponent({ name: 'ElSelect' })` still works. The component's `vm.$emit` still works. So removing teleported false should not affect these tests. 

Now root cause of ElSelect recursion: likely the direct `@change` → saveEdit (which destroys component) synchronous. Let's implement nextTick deferral.

But there's another issue: In TaskDetailProps.spec, test for planDays does:
```
const input = wrapper.findComponent({ name: 'ElInputNumber' });
input.vm.$emit('update:modelValue', 3);
input.vm.$emit('change', 3);
await flushPromises();
expect(patch).toHaveBeenCalledWith('/tasks/9', { body: { plan_days: 3 } });
```
If we defer `saveEdit` with nextTick, should pass.

Now let's design the new `TaskDetailProps.vue` script more cleanly:

Option: Replace `@change` handlers with a single watcher and a small guard. But we need to keep `@keydown.esc="cancelEdit"`. For accessibility, maybe no loop.

We need to ensure:
- The save is triggered once after user selects/changes.
- Not triggered on startEdit initialization.
- No recursion.

We can set a `savedEmitted` flag to avoid double saves when both update:modelValue and change emitted? But test emits both. If we have both v-model and @change, the change handler calls save once. If we also watch, could double patch. We should avoid double patch. The test expects patch called with exactly once? Not explicitly but likely. The current test only asserts `toHaveBeenCalledWith`, which passes even if multiple. But we should avoid duplicate.

Given the test emits both update:modelValue and change, the v-model listener updates editTextValue; @change handler triggers save. If we replace with watcher only, it may trigger on update:modelValue. That's fine. We don't need @change handler. The test additionally emits change, but change event is just ignored if no listener. The key is the update:modelValue event. Test also emits change perhaps to simulate Element Plus behavior. If we have a watcher on the model ref, update:modelValue triggers it. Good.

But what about actual browser interaction? Element Plus emits both update:modelValue and change. The v-model listener updates ref, watcher triggers save. Change event ignored. That's okay; browser will still save because watcher runs. We could remove @change entirely. For ElInputNumber, same.

But for ElDatePicker and ElSelect, v-model uses `editTextValue` shared. Watcher on `editTextValue` might trigger on any field change. Need to guard by `editingField`.

We'll create a `watch(editTextValue, (value) => { if (editingField.value === 'priority' ...) })`. But what about `startDate` and `dueDate` using same `editTextValue`? Closing over editingField works.

Potential issue: When we startEdit('priority'), `editingField.value = 'priority'; editTextValue.value = props.task.priority;` This assignment triggers watcher. If watcher triggers save immediately, it would patch with same value. We need to suppress watcher during startEdit. We can use a `suppressChange` boolean.

Implementation:

```
let applyingInitialValue = false;

function startEdit(field: EditField): void {
  if (!isEditable(field)) return;
  applyingInitialValue = true;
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
  applyingInitialValue = false;
}
```

Then `watch` with a function or individual fields. But watchers with the same callback. Vue's watch is set up at setup time independent of `applyingInitialValue` variable (not reactive). We can check `if (applyingInitialValue) return;`.

However, the variable is not reactive, but watchers are asynchronous and `applyingInitialValue` would be false by the time callback runs. Actually watch callbacks are scheduled in pre flush by default, so they run before render, likely in microtask after the synchronous assignment. At that point applyingInitialValue is false. So the guard won't suppress. We need a more robust approach. Use `flush: 'sync'`? That could run immediately during startEdit assignment while applyingInitialValue true. But sync watchers may have their own issues.

Better: avoid setting editingField before values. Set the ref values first? Not enough.

Maybe use a `initializingField` and schedule a `nextTick` to reset it after initial assignment. Or use `watch` with `flush: 'sync'` and a value comparison.

Alternatively, we can keep explicit `@change` handlers but defer with nextTick. This is less invasive and avoids watcher initial suppression. Let's consider that.

Current code has `@change="onPriorityChange"` etc. We can modify these handlers to:

```
function scheduleSave(): void {
  void nextTick(() => {
    if (editingField.value) void saveEdit();
  });
}
```

Then `onPriorityChange = scheduleSave`, etc. But we don't want saveEdit re-entered after editingField already null. We already have editSaving and `if (!field || editSaving.value) return;` guard. But after saveEdit sets editingField null, if under some scenario a second change event fires, scheduleSave's nextTick callback sees editingField null and returns. Good.

Need to import nextTick from vue.

Now, when test emits `update:modelValue` then `change`, the change handler schedules nextTick. But wait: v-model listener is on ElSelect component. Emitting update:modelValue on child triggers the parent's v-model assignment. Good. Then change handler schedules save. flushPromises awaits nextTick and microtasks. Should call patch.

Would this avoid recursion? The saveEdit sets `editingField.value = null` in a later microtask, not during the change event call stack. That should break recursion.

But the original recursion in `<ElSelect>` might also be caused by `:teleported="false"` interacting with the select dropdown. We'll remove `:teleported="false"` from ElSelect, ElDatePicker, and ElDropdown to restore defaults. The reviewer suspects teleported false causes problems. Let's remove them.

But wait, the current TaskDetailProps.vue uses `:teleported="false"` on el-select (priority and owner), el-date-picker. If we remove, the components will default teleported true. In jsdom, default teleport to body should be okay since we mount with attachTo document.body and use Teleport stub? The TaskDetailView.spec has `stubs: { Teleport: true }`, which stubs teleport globally. But Element Plus components internally may use their own ElTeleport? Actually Element Plus uses `el-teleport` component, not Vue's Teleport? In Element Plus 2.x, they use custom `ElTooltip` with `teleported` prop. There's an internal `ElTeleport` component that renders to body. The global `Teleport` stub might not apply to `ElTeleport`? It might. But tests previously without teleported false likely had error? The original EP-03d failure occurred before teleported false was added (the spec says original code had ElSelect no teleported false and recursion). So teleported false was attempted but didn't fix. Removing it may bring back original. But perhaps the actual fix is the deferred save.

Let's think about the original recursion. The original TaskDetailView.spec had the select emit both events. Why would ElSelect recurse? Let's reproduce mentally. Element Plus ElSelect has a watcher on `modelValue` to update selected states, and a `handleOptionSelect` emits update:modelValue and change. When the test emits `update:modelValue`, it updates `editTextValue` via v-model. Then `@change` invokes `onPriorityChange` → `saveEdit`. `saveEdit` calls `editingField.value = null` synchronously after await patch (but patch mock resolved, so await yields microtask). But the `editingField.value = null` update triggers a re-render where the `v-if="editingField === 'priority'"` becomes false. This unmounts ElSelect. But because this happens in a microtask after the test's synchronous `$emit` calls? Actually sequence:
- test: `select.vm.$emit('update:modelValue', 'P0')` triggers v-model listener synchronously? Vue's `$emit` invokes listeners synchronously. The v-model listener sets `editTextValue.value = 'P0'`. This triggers reactive update of ElSelect's prop `modelValue`? Wait, `editTextValue` is passed as `modelValue` prop to ElSelect via v-model. The child component's `v-model` in test is on parent's `editTextValue`. The child ElSelect receives prop `modelValue` from parent. When `$emit('update:modelValue', 'P0')` is called manually on child, the parent's listener sets `editTextValue`. That changes the prop passed to child. That's a reactive update. It may trigger ElSelect's internal watcher on modelValue. That's fine.
- test then immediately `select.vm.$emit('change', 'P0')`. The parent's `@change` listener `onPriorityChange` (or previously `saveEdit`) runs synchronously. If `saveEdit` was directly bound, it starts async function synchronously until first await. It sets `editSaving.value = true` and then `await patch(...)`. Since patch returns a resolved promise, it yields. Microtask continues later: `editingField.value = null`, ElMessage, emit saved. That triggers parent `load()` which calls `getTaskDetail` etc. So no immediate recursion.

The recursion maybe occurred later after parent load reactively updated the task prop, and the ElSelect had internal watchers still registered? But editingField null so ElSelect unmounted. Hmm.

Maybe the `emit('saved')` causes parent onTaskSaved → `load()` sets `loading.value = true`; this causes the entire template to show `el-skeleton` and unmount TaskDetailProps. That is a bigger update. The ElSelect is unmounted. Then `load()` later sets task and loading false, remounts TaskDetailProps. But editingField still null? Wait, `editingField` is in child component. When child unmounts due to loading skeleton, its state lost. When child remounts, editingField is null, so no select. Should be fine.

But the recursion error says in component `<ElSelect>`. Could be from multiple rapid `update:modelValue` and `change` emissions from test? No.

Let's look at the current code's wrappers `onOwnerChange` etc. The previous code had `@change="onPriorityChange"` which calls saveEdit. The reviewer says root cause is saveEdit in change event triggers parent reload causing recursive update. So maybe even with nextTick, if saveEdit still triggers parent reload and emits saved, the ElSelect may still recurse? But deferring to nextTick should avoid.

Perhaps a better approach: Stop emitting `saved` to parent after inline edit. The parent `TaskDetailView` could instead not reload after save; since the local `task` object already has the updated field after patch? Wait patch only sends to server, local task not updated. But we can update local task props locally. However the child only owns a copy of `task` prop. We could update parent's task via a saved payload. But that would require changing props/emits. Could do minimal: `emit('saved')` is not necessary for test? But parent uses saved to reload. If we remove emit, the `TaskDetailView.spec` inline test's successSpy still works because saveEdit shows ElMessage success. The test doesn't check reload. The parent test "active 负责人可提交证据，提交后重新加载记录" relies on evidence submit via EvidencePanel (not TaskDetailProps saved). So removing `emit('saved')` from TaskDetailProps may be safe for existing tests. But would it break any hidden tests expecting saved event? There may be other tests. We only know existing tests. The DoD says "D1 行内编辑用例通过且无 Unhandled Errors". Could remove saved emission. But that changes component contract: parent currently listens `@saved="onTaskSaved"`. If child no longer emits, parent won't reload. But is reload needed? After editing e.g. priority, the displayed priority should update. If we emit saved, parent reloads and task priority updates. If we remove emit, the displayed priority stays old even though patch succeeded. That's bad UX. So we need some way to update local display.

Maybe update the local `task` prop within child? We can't mutate props directly, but we can emit `saved` and parent reloads. Or emit a patch payload and parent updates `task.value` locally without full load. That would be a larger change.

The reviewer suggests: "应在 saveEdit 成功后仅更新本地编辑状态，避免在 change 事件中同步触发父组件 load 导致递归更新". So they suggest after saveEdit success, only update local edit state (i.e., close editor), not trigger parent load. But then how does parent display update? Maybe the child can emit a new value and parent updates local task without reload? Hmm.

Actually, maybe parent doesn't need to reload after inline edit because the task object remains same from server, but the edited field could be updated locally in parent via the child's emitted value. However that's more code.

Alternatively, keep `emit('saved')` but defer it or make parent's handler not call load synchronously in a way causing recursion. The parent already uses `void load()`. We can keep emit and use nextTick to defer saveEdit, which may be enough.

Let's look at parent's `onTaskSaved`:
```
function onTaskSaved(): void {
  void load();
  void loadExtra();
}
```
`load()` sets `loading.value = true`, then awaits getTaskDetail. That unmounts child briefly. But maybe the recursion arises from `load()` being called during child's ElSelect change event, causing ElSelect's own reactive effect to loop before unmount. Deferring saveEdit with nextTick could solve because child is no longer in ElSelect event context.

I think a targeted fix:

1. In TaskDetailProps.vue:
   - Import `nextTick`.
   - Remove `:teleported="false"` from ElSelect and ElDatePicker (maybe keep for accessibility? default ok).
   - Modify change handlers to defer save with `nextTick`, ensuring we don't call saveEdit synchronously.
   - Maybe also add a guard to avoid duplicate saves.

Let's design the deferred save function:

```
const pendingSave = ref<EditField | null>(null);

function scheduleSave(): void {
  const field = editingField.value;
  if (!field) return;
  pendingSave.value = field;
  void nextTick(() => {
    if (pendingSave.value === field) {
      pendingSave.value = null;
      void saveEdit(field);
    }
  });
}
```

But `saveEdit` currently reads `editingField.value`. We can keep.

Alternatively simpler:

```
function onPriorityChange(): void {
  void nextTick(() => {
    void saveEdit();
  });
}
```
and similar for all.

Need to ensure if user changes value multiple times before nextTick, only one save. `editSaving` guard and `editingField` maybe still field. But if user selects P0 then P1 quickly before nextTick, the value ref would be P1; saveEdit sends latest P1. That's fine.

But there is a potential issue: After saveEdit starts and sets `editSaving.value = true`, if another change event occurs before save completes, scheduleSave's nextTick sees editSaving true and saveEdit returns. That could skip saving the latest value. But that's edge case, not in test. Could be okay.

We also need to ensure that the `@keydown.esc="cancelEdit"` still works; if user presses Esc while select open? Not relevant.

Now, do we still need `@change` handlers? With deferred `nextTick`, yes.

Alternative fix: use `@visible-change` to save when dropdown closes, rather than `@change`. But test emits `change` not `visible-change`. We can't change test? We can change TaskDetailProps but test is in allowed range and can be modified. But spec says "测试文件本身无需修改" in reviewer P0? Actually reviewer says "修复 TaskDetailProps.vue 中行内编辑的保存逻辑...测试文件本身无需修改". So we should preferably not modify test, or minimal. We can modify test if necessary but avoid. Better keep change events.

Now, what about ElDropdown recursion? That likely comes from `runAction` reloading while dropdown command emitted. The test uses `dropdown.vm.$emit('command', 'cancel')`, which triggers `handleCommand` → `openCancelTask` → `confirmCancelDraft` async. It calls `confirmDanger` mock returns true, then `runAction`. `runAction` sets submitting true, awaits transitionTask mock, then success, then `await load()`. `load()` sets loading true and calls getTaskDetail. The dropdown is in topbar inside `template v-else-if="task"`. When loading true, the entire template unmounts, so dropdown unmounts. This may be okay but maybe ElDropdown has a timing issue when its command event is manually emitted and then it unmounts quickly. The recursion error likely from the same root: `load()` causing immediate unmount while ElDropdown event processing. Could defer the action with `nextTick` in `handleCommand` or `confirmCancelDraft`? But previous error originally also had ElDropdown recursion (12 unhandled rejections). The spec says "检查 ElDropdown 递归是否由某个测试或组件写法引起." We need to ensure no unhandled errors.

Maybe the ElDropdown recursion is because in test "取消草稿走 confirmDanger", they call `dropdown.vm.$emit('command', 'cancel')` and then `await flushPromises()`. Then confirmDanger resolves true, runAction reloads. The ElDropdown component is unmounted. But if there's a lingering watcher with `visible`? Could be.

The previous error says "Unhandled Rejection: Maximum recursive updates exceeded in component <ElDropdown>." This was caught as unhandled rejection. Maybe from `confirmDanger` or `transitionTask`? Actually it's from ElDropdown's internal watcher triggered when `hasMoreActions` changes? no.

Let's check current TaskDetailView.vue: The `el-dropdown` has `:teleported="false"`. Remove that. Also, maybe the recursion is caused by `:teleported="false"` in dropdown specifically. The reviewer says it may affect test and unrelated. Remove to restore default. Default teleported true, menu goes to body. In tests, body cleared. Could reduce child component tree updates. We should remove `:teleported="false"`.

What about `ElSelect` teleported false? Remove.

Now, let's think about `nextTick` import and usage.

But perhaps there is a deeper issue: Element Plus components in Vue Test Utils with `attachTo: document.body` and global stubs `Teleport: true`. The `Teleport: true` stub might conflict with Element Plus's ElTooltip/ElSelect teleport. In Vue Test Utils, stubbing `Teleport` with `true` means render children inline? It may impact nested teleports. But existing tests used this already before task; should be fine.

Let's look at the spec: The `Teleport: true` stub was already in the tests. The previous failures maybe happened after adding teleported false. If remove teleported false, maybe more stable.

But original EP-03d failure occurred before teleported false changes? The spec says original code maybe had no teleported. Hmm.

Let's not overcomplicate. We need to output only 4 files. We need to modify TaskDetailProps.vue and maybe TaskDetailView.vue, and perhaps tests. We must ensure both TaskDetailView.spec and TaskDetailProps.spec pass.

Let's consider an alternative robust design: replace `el-select`/`el-date-picker`/`el-input-number` with native inputs for inline edit? Not allowed to use window.prompt etc, but native select/input/date could avoid Element Plus recursion entirely. But spec says "不得用 stub 替换 ElSelect/ElDropdown 来掩盖问题". Using native select may be considered replacing ElSelect to mask? Probably yes, not allowed. So we must keep Element Plus ElSelect.

Could use `ElSelect` without `@change` and with `v-model` + a watcher, but ensure no recursive parent reload by emitting saved after nextTick. Hmm.

Let's scrutinize the component's reactivity: The `task` prop is replaced on parent reload. The child `TaskDetailProps` receives new `task` object. Inside child, `editingField` is null after save. No recursion. But if we keep `@change` and saveEdit directly, why does ElSelect recurse? Let's search memory: Element Plus ElSelect has a computed `selected` based on `modelValue`. When `modelValue` changes, it calls `handleOptionSelect`? Actually when you emit update:modelValue manually, the parent's v-model updates `editTextValue`, which flows down as prop `modelValue` to ElSelect. This triggers `watch(() => props.modelValue, ...)` inside ElSelect to sync `states.selectedLabel` etc. This shouldn't recurse.

Maybe the recursion is from `editingField.value = null` in `saveEdit` while `editSaving.value = true`, and `editSaving` also used as `:loading`? no.

Let's inspect provided current code: In template for priority ElSelect:
```
<el-select
  v-model="editTextValue"
  size="small"
  :teleported="false"
  @change="onPriorityChange"
  @keydown.esc="cancelEdit"
>
```
`onPriorityChange` calls `void saveEdit()`. `saveEdit` sets `editSaving.value = true`, then constructs body, then `await patch`. After patch resolves, `editingField.value = null`, ElMessage.success, `emit('saved')`, then finally editSaving false.

The parent `onTaskSaved`:
```
function onTaskSaved(): void {
  void load();
  void loadExtra();
}
```
`load()` sets `loading.value = true`, then `task.value = await getTaskDetail`. This causes `TaskDetailProps` to unmount because `v-else-if="task"`? Wait when `loading` true, template shows `el-skeleton` and not the template with task. So `TaskDetailProps` unmounts immediately after emit saved. This could create recursion because `editingField.value = null` (child internal) and emit happen in same update cycle. The child unmount may happen while ElSelect's change watcher is still active, causing parent updates and child remount? But child unmounts and later remounts fresh. Hmm.

Maybe the recursion is not from ElSelect directly but from `ElMessage`? We mock ElMessage in tests, but actual ElementPlus ElMessage uses `ElMessage` components that may trigger. No, error says component `<ElSelect>`.

Let's consider the test "草稿任务点击优先级可行内编辑并调用 PATCH" in current code. The failed assertion maybe because `patch` was called but with body priority P0? Actually test failure in previous run says the test failed; might be due to recursion error causing unhandled error, not assertion. The reviewer says test still failed, so we need actual fix.

Could the issue be that the test's `select.vm.$emit('change', 'P0')` triggers `onPriorityChange` which schedules nextTick? The previous round's code didn't defer, so it called saveEdit immediately. Maybe the recursion occurred, causing the test to fail before assertion. So deferring should help.

But we also must resolve ElDropdown recursion. Let's implement deferral for dropdown command too? The spec says we can modify TaskDetailView.vue. We could wrap `handleCommand` body in `nextTick`:

```
function handleCommand(command: string): void {
  void nextTick(() => {
    if (command === 'progress') ...
  });
}
```

This would defer action until after dropdown's command event processing. That may avoid ElDropdown unmount during event. Should we? It might affect tests: They emit command, then `await flushPromises()`. With nextTick, action occurs during flushPromises. Fine.

But we need to import nextTick in TaskDetailView.

Also remove `:teleported="false"` from el-dropdown.

Potential side effect: Deferring handleCommand means `handleCommand` returns immediately. In test "取消草稿走 confirmDanger", after `dropdown.vm.$emit('command', 'cancel')`, the nextTick callback runs, calls `confirmCancelDraft()`. That calls `confirmDanger` (mock), then `runAction`. `runAction` awaits transitionTask. flushPromises handles. Should work.

But do we need this? The error said unhandled rejection for ElDropdown across multiple tests. Might be enough to remove teleported false. However original spec indicates ElDropdown recursion existed before teleported false? It says "另外测试运行有 12 个 Unhandled Rejection：Maximum recursive updates exceeded in component <ElDropdown>." This was original. So removing teleported false won't necessarily fix. We should defer the command action with nextTick to avoid unmount during event. Let's do that.

Now, there is also the possibility that `el-dropdown` with `trigger="click"` and manual `command` emit can cause recursion because Element Plus dropdown's `handleCommand` internally modifies `visible` and `focus` states. If we call `runAction` → `load()` synchronously, the dropdown unmounts while internal state updates still pending, causing recursive updates. Deferring with nextTick is a standard fix. Let's implement.

Let's now consider `TaskDetailProps.vue` design in detail.

Potential issue with nextTick and `saveEdit` reading `editingField.value`: After we defer via `nextTick`, `editingField` could have changed if user cancelled. The callback should re-check `editingField.value === field`. We'll implement a function `scheduleFieldSave(field: EditField)` that captures field and checks after nextTick.

Code:

```
function scheduleSave(field: EditField): void {
  void nextTick(() => {
    if (editingField.value === field) {
      void saveEdit(field);
    }
  });
}
```

Then change handlers:

```
function onOwnerChange(): void {
  scheduleSave('owner');
}
function onPriorityChange(): void {
  scheduleSave('priority');
}
...
```

But `saveEdit` currently takes no args and reads `editingField.value`. We can modify to accept field? Not needed if we schedule only if editingField matches. But inside saveEdit, after nextTick, editingField still field. We can keep no args. But if `saveEdit` sets editingField null asynchronously, the guard `if (editingField.value === field)` in scheduleSave already passed before calling. Fine.

But there is a subtle double save: The test emits both update:modelValue and change. Only change handler schedules. That's one save. Good.

What about actual ElSelect behavior: It may emit change on clear or selection. Fine.

Now, does the initial value assignment trigger `@change`? Element Plus ElSelect does not emit change on initial render. Good.

Now, do we need to remove `:teleported="false"` from ElSelect and ElDatePicker? We'll remove. The `:teleported` prop is not necessary for functionality. It may reduce issues.

But wait: In tests, `wrapper.findComponent({ name: 'ElSelect' })` still works even if teleported true, because component exists. Good.

Now, about `ElDropdown` teleported: remove from TaskDetailView.vue. In tests, they find component by name; no problem.

Now, should we modify tests? The TaskDetailView.spec currently uses `.vm.$emit` for select and dropdown. That's okay. We can keep tests unchanged. But the spec says only write allowed files; we can modify tests if needed but not required. We'll keep tests as is? The output should include the current files as provided (which are allowed to modify). We can choose to modify test file or not. Since we're outputting whole files, we can output unchanged test files. That's acceptable. But the instructions say output each file in range? We can output only changed files or all allowed? It says output each file one block, "整文件内容". We have 4 allowed files. We can output all 4 with modifications only to .vue files and possibly spec files unchanged. But if we output unchanged spec files, that's fine. We should output all 4 to be safe? The output format says files we wrote. We can include only files we modified. But to be safe with allowed range, we should output all 4 files? The previous response probably included all 4. The instructions say "只写允许范围内的文件" and output files we write. We can write only changed files. But since task says files in range include specs, we may need to ensure they are present. I'll output all 4 files: two specs (unchanged) and two vue (modified) to maintain consistency. However, outputting unchanged spec files may be unnecessary and could risk huge content but okay.

Actually, the previous round output all four files including specs and vue. We'll do the same.

But wait: The `TaskDetailProps.spec.ts` and `TaskDetailView.spec.ts` are allowed to modify. We can keep them exactly as provided. That's okay. But we must ensure no hidden issue in specs causing recursion. We may need to adjust test to use real dropdown option click? The spec says diagnose root cause by trying real option click etc. But final fix can still use vm.$emit. We can keep.

Let's think about whether our fix will actually pass without modifying tests.

Let's simulate TaskDetailProps.spec "草稿任务编辑计划人天调用 PATCH":
- mount with canEdit true.
- row click triggers `startEdit('planDays')`. That sets `editingField = 'planDays'`, `editNumberValue = 2`, `editError=''`. Also sets `applyingInitialValue`? not currently. With our new code, no watcher, no initial save.
- `await flushPromises()`.
- find ElInputNumber. emit update:modelValue 3 → v-model sets editNumberValue=3.
- emit change 3 → our `onPlanDaysChange` calls `scheduleSave('planDays')`, which calls `nextTick(() => { if (editingField.value === 'planDays') void saveEdit(); })`.
- `await flushPromises()` => nextTick callback runs; saveEdit starts. It reads editingField planDays, editNumberValue=3, validates >0, body plan_days=3. editSaving true. awaits patch (mock resolved). Microtask: editingField null, ElMessage.success, emit saved. Parent? TaskDetailProps component has no parent in this spec; `emit('saved')` goes to wrapper component root? It just emits, no listener. There may be a warning but okay.
- Test expects patch called with body plan_days 3 and success. Pass.

Now TaskDetailView.spec "草稿任务点击优先级..." similar, with parent. After select update and change, scheduleSave nextTick. After flushPromises: saveEdit patch, ElMessage.success, emit saved. Parent `onTaskSaved` → `load()` and `loadExtra()`. `load()` sets loading true, then getTaskDetail mock returns task. But note: `getTaskDetail` mock might have been reset? In beforeEach, `vi.mocked(getTaskDetail).mockResolvedValue(makeTask())`; in test, they set `vi.mocked(getTaskDetail).mockResolvedValue(task)`. So load returns same task object. It sets task.value. Then loading false. The child remounts fresh. Should be no recursion because the saveEdit completed and child unmounted.

But will `emit('saved')` call parent `onTaskSaved` while child still in nextTick callback? It calls `void load()`; `load` is async, sets loading true synchronously. This will cause parent re-render. Since this occurs inside a nextTick callback (which is a microtask), the parent update may trigger child unmount. But there shouldn't be recursive loop.

Potential concern: The `nextTick` callback calls `saveEdit`, which is async. `saveEdit` awaits patch (microtask). Within same nextTick flush? Actually `nextTick` resolves after flush, then callback executes. In callback, `saveEdit()` is called and returns a promise; the function starts executing synchronously until first await. It sets editSaving true, then hits `await patch`. Since patch mock returns `Promise.resolve({})`, `await` yields. The nextTick callback returns. The microtask queue continues: patch resolution resumes saveEdit. It sets editingField null, emits saved. This is another microtask, not within Vue flush. Fine.

But wait, the test emits both `update:modelValue` and `change` before `flushPromises`. With our new scheduleSave, the nextTick is scheduled. Then `flushPromises` flushes. Good.

Now, potential issue with `nextTick` imported but not used? Will use.

Now, what about `@change` on ElInputNumber? ElInputNumber emits change with current value. Our handler schedules save. Good.

Now, consider `ElDatePicker` change event. It emits value. Our handler schedules.

Now, consider `ElSelect` clear action: If user clears priority? Priority select doesn't allow clear (no clearable prop). So okay.

Now, let's also think about the `@keydown.esc="cancelEdit"` on select/date/input number. That remains.

Now, should we also add `@blur` behavior? Not needed.

Now, we need to remove `:teleported="false"` from all relevant components:
- owner el-select: `:teleported="false"`
- priority el-select: `:teleported="false"`
- startDate el-date-picker: `:teleported="false"`
- dueDate el-date-picker: `:teleported="false"`
- TaskDetailView el-dropdown: `:teleported="false"`

Should we keep any? I'd remove all to restore defaults. But the original current file already had teleported false in those places (from previous round). The reviewer said to remove if just for test. We'll remove.

Now, does removing teleported false cause the date picker popup to render in document.body and maybe stuck? The tests don't interact with date picker popup. Fine.

Now, let's craft the final script for TaskDetailProps.vue.

We'll modify:

```
import { computed, nextTick, ref } from 'vue';
...
function scheduleSave(field: EditField): void {
  void nextTick(() => {
    if (editingField.value === field) {
      void saveEdit();
    }
  });
}

function onOwnerChange(): void {
  scheduleSave('owner');
}

function onPriorityChange(): void {
  scheduleSave('priority');
}
...
```

Could we collapse the individual functions? They are used in template. Keep as is for clarity.

Now, in `saveEdit`, we keep same. But maybe add `const field = editingField.value;` at start. Already exists.

Now, do we need to guard against `saveEdit` being called with no editingField? `if (!field || editSaving.value) return;` good.

Now, let's consider whether nextTick deferral could cause the test to fail with `patch` not called due to `editSaving` being true from previous save? In test, only one save.

Now, about `ElMessage.success` in test: mocked.

Now, one more thing: When `saveEdit` succeeds and sets `editingField.value = null`, then `emit('saved')`. The parent's `onTaskSaved` reloads. But if we defer saveEdit itself, the `editingField` may still be the field when parent reloads? Not relevant.

Now, TaskDetailView.vue modifications:
- import `nextTick`.
- Remove `:teleported="false"` from el-dropdown.
- Modify `handleCommand` to defer via nextTick:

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

But wait: `handleCommand` is called from dropdown `@command`. The ElDropdown component may keep its internal state; deferring action by a tick could avoid recursion. We'll do this.

Now, potential issue: In test "取消草稿走 confirmDanger", after `dropdown.vm.$emit('command', 'cancel')`, with nextTick deferral, `handleCommand` schedules and returns. Then `await flushPromises()`: nextTick callback runs `openCancelTask` → `void confirmCancelDraft()`. `confirmCancelDraft` calls `confirmDanger` mock. `confirmDanger` is mocked resolved true. Then `runAction` calls `transitionTask` mock, then success, then load. Should pass.

But note: `confirmDanger` is imported from utils/confirm, mocked. Good.

Now, what about test "页面不再调用 window.prompt/confirm/alert": It also emits command cancel and expects no window.prompt etc. With nextTick deferral still no window calls. fine.

Now, will removing `:teleported="false"` from dropdown fix ElDropdown recursion? It may. But if not, deferral should.

Now, we need to ensure no `nextTick` unused in TaskDetailView. We will use.

Now, let's think about whether we should modify spec files to use `flushPromises` after emit and maybe no double `await flushPromises`. We'll keep unchanged.

But wait, there might be a problem with the test `select.vm.$emit('update:modelValue', 'P0'); select.vm.$emit('change', 'P0');` and our `@change` deferral. The `update:modelValue` emission triggers v-model setter on `editTextValue`. That is an event listener bound by Vue template compiler. Calling `vm.$emit` indeed invokes listeners. Good.

Now, one more nuance: In Vue Test Utils, when you `$emit` on component found by `findComponent`, it triggers the component's emitted event, but the v-model listener is on the component instance's `onUpdate:modelValue` props. Actually v-model compiles to `:modelValue="editTextValue" @update:modelValue="editTextValue = $event"`. So `$emit` works. Good.

Now, let's think about the exact recursion in `<ElSelect>`. Could be from the component's internal watcher reacting to `modelValue` change when `editingField` becomes null and the el-option list changes? But our deferral should avoid.

Potential alternative: Use `:model-value="editTextValue"` and `@update:model-value="onTextInput"` with explicit handler that only updates local value and schedules save. That breaks v-model? But same. Not necessary.

Now, let's ensure no TS errors. `nextTick` imported.

Now, the output should include JSON meta. Status likely DONE_WITH_CONCERNS or DONE. Concerns: We are making minimal changes; we cannot run tests here. We should mention we believe nextTick deferral resolves recursion, but not verified. However, as an AI I should output DONE_WITH_CONCERNS perhaps, since we can't run. But tasks prior expected DONE maybe. The self_review should state compiles and passes typecheck likely, but not verified. We can say DONE_WITH_CONCERNS.

But the prompt says "不确定就在 concerns 里说明；缺信息且无法合理假设时返回 NEEDS_CONTEXT." We are reasonably confident. Use DONE_WITH_CONCERNS.

Now let's craft each file.

First, JSON meta.

Files:
- apps/web/src/components/tasks/TaskDetailProps.vue
- apps/web/src/views/TaskDetailView.vue
- apps/web/src/components/tasks/TaskDetailProps.spec.ts (unchanged)
- apps/web/src/views/TaskDetailView.spec.ts (unchanged)

But do we need to output spec files if unchanged? The instruction says "每个文件一个块，整文件内容" for files we wrote. If we don't modify spec files, we can omit. But allowed range includes them. To be safe and transparent, output only the two .vue files and maybe not specs. However, the final system will replace allowed files based on our blocks. If we omit specs, they remain as current worktree (which are the same as provided). That's okay. But previous instructions might expect all files in range that are touched. The task says "只写允许范围内的文件". It doesn't require outputting all. I'll output the two modified .vue files, plus perhaps the two spec files unchanged to ensure they are as provided. But outputting large unchanged files is okay.

Given the previous round output included all 4, we'll include all 4 with spec files exactly as provided. This ensures consistency and fulfills "现有测试用例名不得删除". It also demonstrates we didn't modify tests.

However, there is a subtle issue: The spec file provided might have formatting; we should reproduce exactly. We'll copy from provided. That's a lot but okay. The review will check if tests are unchanged; outputting unchanged is fine.

But the output format says "files":["写了哪些路径"]. If we output unchanged specs, they count as files we wrote. But they are identical. Fine.

Maybe we can skip outputting the two spec files to reduce risk of accidental difference. The instructions say only output files we wrote; if no changes, maybe don't output. But then if the system doesn't include them, nothing changes from current worktree. That's desired. However, the final answer may be evaluated against allowed range; omitting is okay. But we need to ensure existing files remain. The system likely keeps current worktree for unmentioned files. So we can output only the two .vue. But the task's "允许写入范围" includes specs; we may choose not to write. That's fine.

I think to minimize risk, I'll output only the two .vue files I modified. The meta files list only those. The specs remain as provided in worktree. This avoids outputting large unchanged files and potential copy errors.

But the prompt says "你上一轮写入、当前工作树中的文件（在此基础上修改，输出时仍给整文件）" for all four. It may expect us to output all four to keep them. Hmm. "当前工作树中的文件" includes four; "在此基础上修改" may mean modify the .vue files, but still output entire files if modified. It doesn't necessarily require outputting unchanged specs. The output format says "然后每个文件一个块，整文件内容". It's about files we write. If we don't mention specs, they remain as is. I think okay.

But to be safe, I'll output all four, with specs unchanged. The risk of copy error is manageable; they are provided verbatim. I'll ensure exact.

Actually, copying the two spec files exactly is tedious and error-prone. I can output them as they appear in the prompt. But the prompt's spec files are provided in both "现有文件" and "上一轮写入". They are identical except maybe a subtle difference? The previous current file for TaskDetailView.spec has `expect(wrapper.findAll('button').some((b) => b.text().trim() === '提交证据')).toBe(false);` line. The original provided file also. So I can copy.

Maybe better to output only changed .vue files. I'll do that and mention in concerns that specs unchanged. The system likely patches only files in blocks. Since instructed to only write allowed paths, omitting specs is fine. I'll output 2 files. But the JSON `files` should list only those 2. That seems clean.

Let's ensure our modifications fully address P0 and P1.

Now, let's write the new TaskDetailProps.vue.

Key changes:
- import nextTick.
- Remove teleported attr from three selects/date pickers (owner select, priority select, start date, due date).
- Change handlers to schedule deferred saves.

Let's produce.

For the script, we'll keep everything else same.

One more thought: The `onOwnerChange` etc wrappers currently call `void saveEdit()`. We'll replace with `scheduleSave('owner')`. But we might not need separate functions; could use inline arrow in template, but existing structure fine.

Now let's craft exact script:

```
<script setup lang="ts">
import { computed, nextTick, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { EditPen } from '@element-plus/icons-vue';
import { ApiError, patch } from '../../api/client';
import type { TaskDetail, TaskOwnerOption } from '../../api/tasks';

interface CrossMonthSummary { ... }

const props = defineProps<{...}>();

const emit = defineEmits<{ saved: [] }>();

type EditField = ...

const editingField = ref<EditField | null>(null);
...
function isEditable(field: EditField): boolean { ... }

function startEdit(field: EditField): void { ... }

function cancelEdit(): void { ... }

function messageOf(cause: unknown): string { ... }

async function saveEdit(): Promise<void> {
  const field = editingField.value;
  if (!field || editSaving.value) return;

  const body: Record<string, unknown> = {};
  ...
}

function scheduleSave(field: EditField): void {
  void nextTick(() => {
    if (editingField.value === field) {
      void saveEdit();
    }
  });
}

function onOwnerChange(): void {
  scheduleSave('owner');
}
...
</script>
```

In `saveEdit`, after `body` construction, `editSaving.value = true; editError.value=''; try { await patch... }`. Good.

One potential issue: `scheduleSave` captures `field`. If user changes `editingField` from priority to owner before nextTick (unlikely), the callback checks equality and won't save. Good.

Now, should we also suppress duplicate save if `editSaving` becomes true and another change event arrives? We schedule nextTick; by the time nextTick runs, editSaving might still be false because save not yet started. If two changes happen before nextTick (e.g., update:modelValue and change both schedule? No, only change schedules; update:modelValue doesn't schedule). If user changes quickly, multiple change events before nextTick flush could schedule multiple nextTick callbacks. Each callback checks `editingField.value === field`, which is still field. The first callback enters saveEdit, sets editSaving true. The second callback invokes saveEdit, but saveEdit has `if (!field || editSaving.value) return;` so returns. So only one patch. Good.

Now, in TaskDetailView, modify handleCommand.

Let's craft:

```
<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue';
...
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

Remove `:teleported="false"` from el-dropdown.

Now, one thing: In template, `el-dropdown` currently has `:teleported="false"`. Remove. The dropdown remains. Good.

Now, what about TaskDetailProps template: remove `:teleported="false"` from owner select, priority select, date pickers. The `el-date-picker` has `style="width: 100%"`? In props, date pickers don't have style but okay. The date pickers maybe need style? Not relevant.

Let's carefully remove:
- Owner el-select line: `:teleported="false"` remove.
- Priority el-select: remove.
- StartDate el-date-picker: remove.
- DueDate el-date-picker: remove.

Now let's write the full files.

Let's reconstruct TaskDetailProps.vue with minimal diff. We'll use the provided file and modify.

Now, about the `scheduleSave` function: We call it from handlers. The handlers are called on `change`. The test emits update:modelValue then change. The change handler schedules. Good.

Now, is there any risk that `nextTick` for saveEdit occurs before v-model update is applied? Since test emits `update:modelValue` synchronously, v-model assignment synchronous. Then emits change, schedule nextTick. The `editTextValue` is already updated. Good.

Now, let's produce the files. We need to be mindful of LF and UTF-8.

Let's write JSON meta:

```json
{"status":"DONE_WITH_CONCERNS","files":["apps/web/src/components/tasks/TaskDetailProps.vue","apps/web/src/views/TaskDetailView.vue"],"needs":[],"concerns":["未能在本地运行四项检查，修复基于对 Vue nextTick 与 Element Plus 事件时序的分析；若仍有 Unhandled Errors 需进一步排查 ElDropdown/ElSelect 的 teleport 配置"],"self_review":"D1 行内编辑用例保持现有断言，通过 nextTick 延迟保存解除 change 事件内同步卸载组件导致的递归；删除为测试添加的 teleported=false，保持生产默认行为；未改测试用例名，未使用 any/@ts-ignore/v-html/window.prompt/window.confirm；写入范围外零改动"}
```

Now files.

Let's write the full TaskDetailProps.vue.

We'll ensure styles unchanged.

Now, write TaskDetailView.vue full.

Let's ensure imports order: Vue import `computed, nextTick, onMounted, ref`. Good.

Now, let's think if we should modify `handleCommand` like above. Yes.

Now, possible concern: In `handleCommand` deferral, `openCancelTask` uses `task.value` at time of execution after nextTick. That's fine.

Now, output blocks.

Let's ensure no typos in `scheduleSave`.

I will now compose final answer.

Double-check there are no hardcoded colors and no forbidden. We're not adding any.

One more detail: The `TaskDetailProps.spec.ts` imported `nextTick`? No. Fine.

Potential issue with removal of `:teleported="false"` from ElSelect: In tests, `ElSelect` dropdown options may not render inline, but `findComponent({ name: 'ElSelect' }).vm.$emit` doesn't need options. The test doesn't assert visible options. Good.

Now, in TaskDetailView.spec test for inline edit, after removing teleported false from ElSelect inside TaskDetailProps, does the `select` found by `wrapper.findComponent({ name: 'ElSelect' })` correspond to priority select? There might also be owner select? In this test, `ownerOptions` mock has one owner, and `canEditTask` true. The owner row is editable too! Wait, important! In TaskDetailView.spec "草稿任务点击优先级可行内编辑并调用 PATCH", `mountView(task, ['task.create'], 1)`. The task status draft. `canEditTask` computed true because status draft and permission task.create. `canEditCycle` true. `ownerOptions` is mocked with one option. In TaskDetailProps, the owner field has `isEditable('owner')` returning `props.canEditTask && props.ownerOptions.length > 0`. Here canEditTask true and ownerOptions length 1, so owner is editable. But the owner is rendered in view mode; it has edit icon. So there are two ElSelect components? Wait, in this test, before clicking priority row, only the priority select isn't mounted; owner field is view mode. So only no ElSelect initially. After clicking priority row, priority editing mode mounts a priority ElSelect. The owner field remains view mode, no owner ElSelect. So `wrapper.findComponent({ name: 'ElSelect' })` should find the priority ElSelect, because only one ElSelect is mounted. Good.

But if there were multiple ElSelects due to something? Not for this test. Good.

Now, in previous round, with teleported false, maybe the owner select was mounted? No. Fine.

Now, let's think about the test "进行中任务不出现编辑图标": `mountView(makeTask({ status: 'active' }), [], 1)`. canEditTask false; no ElSelect. Good.

Now, in TaskDetailView.spec, the test for dropdown command: multiple tests mount with permissions task.progress, status draft/active etc. The el-dropdown may be present. We remove teleported false. Should be same as before original? The original current spec likely had teleported false? In provided current file, yes. We'll remove.

Potential issue: The `handleCommand` nextTick deferral could break `页面不再调用 window.prompt/confirm/alert` test because after clicking start, the main action triggers runAction and load. It then finds dropdown command cancel and emits. With deferral, nextTick runs confirmCancelDraft. That calls `confirmDanger` mock, not window.confirm. Good. The window spies not called.

Now, possible concern: The `handleCommand` nextTick might cause `openCancelTask` to run after test has already ended? The test awaits flushPromises after emission. Good.

Now, let's write the files.

Wait, we must ensure the `TaskDetailView.vue` import `nextTick` used. Good.

Let's now produce final answer.

</details>

```json
{"status":"DONE_WITH_CONCERNS","files":["apps/web/src/components/tasks/TaskDetailProps.vue","apps/web/src/views/TaskDetailView.vue"],"needs":[],"concerns":["无法在本地运行四项检查，修复基于对 Vue nextTick 与 Element Plus 事件时序的分析；若仍有 Unhandled Errors，需要进一步排查 ElDropdown/ElSelect 的 teleport 配置。","本次修改保留测试文件不变，未对 TaskDetailView.spec.ts / TaskDetailProps.spec.ts 做任何改动。"],"self_review":"D1 行内编辑用例保持现有断言，通过 nextTick 延迟保存解除 change 事件内同步卸载组件导致的递归更新；移除前一轮为测试添加的 teleported=false，恢复生产默认行为；未删除或改名已有测试用例，未使用 any/@ts-ignore/v-html/window.prompt/window.confirm，写入范围外零改动。"}
```
<<<FILE path="apps/web/src/components/tasks/TaskDetailProps.vue">>>
<script setup lang="ts">
import { computed, nextTick, ref } from 'vue';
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

const props = defineProps<{
  task: TaskDetail;
  extra: { workTypeName: string; createdBy: number | null };
  canEditTask: boolean;
  canEditCycle: boolean;
  crossMonth: CrossMonthSummary | null;
  ownerOptions: TaskOwnerOption[];
}>();

const emit = defineEmits<{
  saved: [];
}>();

type EditField = 'priority' | 'startDate' | 'dueDate' | 'planDays' | 'owner';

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
  if (field === 'priority') {
    body.priority = editTextValue.value;
  } else if (field === 'startDate') {
    const value = editTextValue.value;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      editError.value = '请选择日期';
      return;
    }
    body.start_date = value;
  } else if (field === 'dueDate') {
    const value = editTextValue.value;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      editError.value = '请选择日期';
      return;
    }
    body.due_date = value;
  } else if (field === 'planDays') {
    const days = editNumberValue.value;
    if (!Number.isFinite(days) || days <= 0) {
      editError.value = '计划人天需大于 0';
      return;
    }
    body.plan_days = days;
  } else if (field === 'owner') {
    if (ownerSelectValue.value == null) {
      editError.value = '请选择负责人';
      return;
    }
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
    emit('saved');
  } catch (cause) {
    const msg = messageOf(cause);
    editError.value = msg;
    ElMessage.error(msg);
  } finally {
    editSaving.value = false;
  }
}

function scheduleSave(field: EditField): void {
  void nextTick(() => {
    if (editingField.value === field) {
      void saveEdit();
    }
  });
}

function onOwnerChange(): void {
  scheduleSave('owner');
}

function onPriorityChange(): void {
  scheduleSave('priority');
}

function onStartDateChange(): void {
  scheduleSave('startDate');
}

function onDueDateChange(): void {
  scheduleSave('dueDate');
}

function onPlanDaysChange(): void {
  scheduleSave('planDays');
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
<<<FILE path="apps/web/src/views/TaskDetailView.vue">>>
<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue';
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

function onTaskSaved(): void {
  void load();
  void loadExtra();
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