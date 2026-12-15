# EP-03d 第 1 轮 frontend 原始回复（2026-12-15 22:18:27 北京时间）

<details><summary>思考过程</summary>

We need modify files. Need understand root cause. We have TaskDetailProps.vue with change handlers that assign v-model then saveEdit. That causes recursion in jsdom errors. Need fix. Also tests currently in worktree are modified versions? We need produce final files within allowed paths: TaskDetailView.spec.ts, TaskDetailView.vue, TaskDetailProps.vue, TaskDetailProps.spec.ts. The previous review says tests should be read-only but task allows modifying tests. Need satisfy all.

We need investigate likely root cause of recursive updates in ElSelect and ElDropdown, affecting MyWorkView tests. Given previous implementation. Need carefully reason.

We have current TaskDetailProps.vue: For priority el-select: `v-model="editTextValue"` and `@change="onPriorityChange"`. In onPriorityChange: if string `editTextValue.value = value;` then `void saveEdit();`. The v-model update already sets editTextValue before change. Assigning same value to ref shouldn't cause recursive update? But Element Plus select change event may fire with value and inside handler assigning same value might trigger select's internal state update? The review says avoid assignment in change handlers. We'll change to only `void saveEdit();` and maybe remove `value` parameter or type narrowing not needed. But careful: for priority, on change triggered by user selection, v-model updated. saveEdit reads editTextValue. Good. But in test they do select.vm.$emit('change', 'P0') only? We need decide test. We can adjust component and tests. But allowed to modify tests. However DoD says existing test usage not delete, no stub. We can modify tests as needed but review complained about deleting update:modelValue. But maybe proper fix should have tests emulate real user interaction or use update:modelValue. Let's examine current TaskDetailView.spec in prompt (initial reference) vs previous worktree. The reference had:
```
select.vm.$emit('update:modelValue', 'P0');
select.vm.$emit('change', 'P0');
```
But in current worktree after previous round, they have only change. Review says restore update:modelValue. Yet if we restore both, recursion? Let's understand ElSelect internals.

Element Plus ElSelect v-model (modelValue) with update:modelValue event. In Vue Test Utils, `wrapper.findComponent({ name: 'ElSelect' }).vm.$emit('update:modelValue', 'P0')` will update parent's v-model? In Vue 3, event emitted on component instance is handled by v-model listener in parent (TaskDetailProps) as if child emitted. Does it call parent's `editingField` etc? It should update editTextValue and re-render parent, maybe select mounted? Then `change` event emit `P0` triggers onPriorityChange. onPriorityChange currently assigns same value and calls save. Could recursive update if assignment triggers update loop? Let's reason.

The error "Maximum recursive updates exceeded in component <ElSelect>" often occurs when event handler changes a value that causes the select's options or model to update during its own event cycle. But assigning same value to editTextValue should no effect because Vue ref set same primitive no trigger. In onPriorityChange after first update:modelValue, editTextValue = P0, then change handler `editTextValue.value = value` same value no trigger. saveEdit calls patch (mock resolved), then editingField.value = null, causing v-if to remove select. Removing component during its own change event may trigger recursive update? Hmm maybe unmounting el-select inside its change handler causes recursion? But browser works. jsdom/test might have issue due to teleported? We set teleported false. Could still unmount child during event causing Vue update loop if component emits change and then parent sets editingField null, causing unmount, and ElSelect's internal change handler perhaps updates state after event causing recursion. Maybe need defer transition out? But spec says browser works, tests only. We shouldn't change product behavior much.

Alternative: Avoid auto-save on select change, instead provide explicit save button? But test expects patch immediately after change. DoD doesn't say auto-save, but existing test expects patch after select change. Could maintain.

Could avoid editingField null causing unmount during same tick: set editingField null after `await nextTick()` or use a `pendingClose` flag. But browser currently works. Recursion only in test due to event sequence. Let's explore.

Also ElDropdown recursion in MyWorkView tests. Our TaskDetailView.vue used `:teleported="false"` on dropdown. The previous review says this didn't solve and maybe introduced. MyWorkView probably has dropdowns with teleported default; but errors originated in TaskDetailView too and MyWorkView. Wait MyWorkView tests failing with ElSelect recursion too. Why? MyWorkView may use TaskDetailProps? It might use same pattern? The global test runs entire suite; TaskDetailView tests leave component unmounted? The recursive error in MyWorkView might be caused by previous tests contaminating? But each test unmounts wrappers and clears body. However unhandled errors can occur after unmount? The errors in MyWorkView might originate from TaskDetailView tests because asynchronous recursion from mounted TaskDetailView spills. But the report lists MyWorkView tests as failed due to ElSelect recursion and TaskDetailView as well. It says "This error originated in 'src/views/MyWorkView.spec.ts' test file. It doesn't mean the error was thrown inside... while it was running." Could be contamination. But need ensure after fixing TaskDetailProps, both pass.

Let's inspect MyWorkView? Not provided but we can't modify it. Need ensure our changes don't introduce global issue. It could use ElementPlus components with `@change` pattern similar to ours? We can examine existing code? Not in allowed but maybe available? Not shown. We only know TaskDetailProps and TaskDetailView. MyWorkView likely has ElDropdown for more actions and maybe ElSelect for month. Recursion in ElSelect in MyWorkView may be due to our TaskDetailProps? Unlikely if separate component. Unless TaskDetailProps.vue is imported in MyWorkView? Maybe not. Maybe shared element-plus plugin or global config causing? Review says "onOwnerChange/... in TaskDetailProps.vue cause Maximum recursive updates and波及 MyWorkView 测试." That suggests recursive errors in TaskDetailProps affecting global test environment, perhaps unhandled errors accumulate.

Thus fix TaskDetailProps change handlers, likely passes all.

But we need decide exact changes. We should modify component to remove manual assignment. But for owner select, we have v-model="ownerSelectValue" and @change="onOwnerChange". onOwnerChange currently:
```
if (typeof value === 'number') {
    ownerSelectValue.value = value;
}
void saveEdit();
```
remove assignment. But `saveEdit` reads `ownerSelectValue.value`; v-model updates before change. Good.

For priority, `v-model="editTextValue"` @change. Remove assignment. For date picker, `v-model="editTextValue"` @change. Remove assignment. For planDays, `v-model="editNumberValue"` @change. Remove assignment.

But if v-model update occurs after change? Vue v-model on component is typically `onUpdate:modelValue` listener. When child emits `update:modelValue` and `change`, order maybe update:modelValue then change? In Element Plus, change emitted after internal value update, but v-model event may be emitted before change. We assume component emits update:modelValue before change. So saveEdit sees new value.

But tests need trigger both update:modelValue and change. If we restore both in TaskDetailView.spec, will it still recursive? Maybe with removal of manual assignment, likely no recursion. But unmounting during change could still cause? Let's examine previous initial test had both and failed with recursion. The manual assignment in onPriorityChange was the cause? In initial code, onPriorityChange assignment of same value after update:modelValue might not cause recursion. But maybe onPriorityChange also called saveEdit, which sets editingField null, unmounting select. The initial test did:
```
select.vm.$emit('update:modelValue', 'P0');
select.vm.$emit('change', 'P0');
```
With auto-save unmount. It failed. If only remove assignment, still unmount. So may still fail. We need better approach.

We need replicate root cause. Let's understand Vue/Element Plus events.

ElSelect `change` event when user selects. v-model update happens via `update:modelValue`. In test, manually `$emit('update:modelValue')` immediately updates parent model. Then `$emit('change')` triggers handler. In handler saveEdit awaits patch (mock resolved), sets `editingField=null`. This unmounts ElSelect. Could this cause recursion in ElSelect? Vue may yield "Maximum recursive updates exceeded in component <ElSelect>" if component unmount triggers its own unmount hook which maybe emits change? Actually unmount during an event handler can cause issues in production with nested updates? Usually not.

Spec says browser fine with actual click. But in browser, when option click, ElSelect internally updates value, emits update:modelValue then change, then unmount. Same sequence. So why browser no recursion? Maybe jest/jsdom difference: `ElSelect` with `filterable`? Hmm.

The spec diagnostic says "分别试「只 emit update:modelValue」「只 emit change」「用真实的下拉选项点击」，看哪种触发递归；检查 ElDropdown 递归是否由某个测试或组件写法引起." We need implement robust fix, can alter tests if needed. But we cannot run. Need infer.

Possible approach: change test to use real user interaction. The spec encourages trying real dropdown option click. That avoids manually emitting events incorrectly. But element-plus select options are teleported? We set `:teleported="false"` and `Teleport: true` stub? Wait in mountView stubs: `Teleport: true`. That stubs Teleport to render slot inline? Yes `Teleport: true` stubs the component to render default slot without teleport. But we also set `:teleported="false"` on select, so no teleport. Could click actual options in test? Need know DOM structure.

In TaskDetailProps, priority el-select. After clicking row, select renders. To select P0 with real interaction, we can find `.el-select` and maybe click to open dropdown, then find `.el-select-dropdown__item` with text P0 and trigger click. But if Teleport stub true and teleported false, dropdown item may render in body inline? Should be in wrapper? Could be.

But tests use real ElementPlus plugin, not stubbed select. We can interact via DOM:
```
await wrapper.find('[data-test="prop-priority"]').trigger('click');
await flushPromises();
const selectWrapper = wrapper.findComponent({ name: 'ElSelect' });
await selectWrapper.find('.el-select__wrapper').trigger('click');
await flushPromises();
const option = wrapper.findAll('.el-select-dropdown__item').find(item => item.text().trim() === 'P0');
await option?.trigger('click');
await flushPromises();
```
This is more realistic and likely avoids manual event recursion? But the spec's "不得用 stub 替换" allows real interactions. However previous EP-03b lesson: no stub. Real interaction is better. But might still be flaky due to popper/teleport in jsdom. We can maybe use `wrapper.findComponent` and invoke `vm.$emit`? Need choose.

Let's examine Element Plus version likely 2.x. In jsdom with Teleport stub, ElSelect popper may not mount? The `ElSelect` dropdown may use `el-tooltip` and `el-popper` with `teleported` false. If mounted, options might not render until visible. We can use `select.vm.$emit('update:modelValue', 'P0'); await nextTick(); select.vm.$emit('change', 'P0');` maybe still error. But maybe can trigger only `change` and pre-set v-model? In previous round they changed to only change and failed because v-model not updated. But we can in test set `select.vm.$emit('update:modelValue', 'P0')` and then `await nextTick()` before change, to let Vue process model update before change? They originally did both synchronously. Race maybe causing recursion. If await nextTick between, perhaps still unmount? But maybe no recursion. But can't be sure.

Alternative: Change component architecture to avoid unmounting select inside its own change handler. For instance, don't use v-if to remove edit inline after save. Instead keep editing field but set `editingField` null only after `nextTick`? But browser works? Could be okay.

Let's consider root: "Maximum recursive updates exceeded in component <ElSelect>" often caused by a watcher that sets `modelValue` on itself. In TaskDetailProps, `@change="onPriorityChange"` sets `editTextValue` manually. Although same primitive, maybe because ElSelect internally has computed `selected` based on `modelValue` and when change event emitted, setting modelValue triggers update. But v-model already did. Yet if manual set happens within change and then saveEdit sets `editTextValue` maybe no. But review says remove manual assignment.

For ElDropdown recursion, maybe similar: In TaskDetailView, dropdown has `@command="handleCommand"` and in test they used `dropdown.vm.$emit('command', 'cancel')`. But previous worktree changed to click menu item. Review says MyWorkView still fails. Maybe ElDropdown recursion in TaskDetailView due to `:teleported="false"` + `append-to-body`? Actually ElDropdown doesn't have `append-to-body` by default; with `:teleported="false"`. In jsdom, ElDropdown's `visible` state toggled by click event. `wrapper.find('button').trigger('click')` may cause popper. After test, before wrapper unmount, dropdown remains open, causing unmount issues? The unhandled ElDropdown recursion might be from unmounting open dropdown after tests. The reference test "取消草稿走 confirmDanger" clicked trigger and then menu item, but did not close dropdown. `confirmDanger` triggers transition; component reloads task maybe status? But dropdown remains? The error reported after all tests maybe due to open dropdown. MyWorkView likely has dropdowns too.

Maybe we can modify tests to close dropdown before unmount? But can't modify MyWorkView. Could be global issue with ElementPlus and `attachTo: document.body` plus unmount. Wait unhandled errors after test may be caused by Element Plus's `ElDropdown` watcher when unmounting while dropdown visible. Maybe we need ensure tests don't leave dropdown open or use `wrapper.unmount()` before popper visible? Hmm.

Spec says "整个测试运行没有 Unhandled Errors" and "ElDropdown 递归". We need fix product or tests to avoid leaving open overlays. But MyWorkView tests independently open dropdowns. Not our files. Yet our product changes could influence global test setup? Not likely. But report says TaskDetailProps change caused recursion and波及 MyWorkView. So maybe fix component resolves all unhandled.

Let's focus on allowed files. We need produce improved version.

Maybe we can add a "safe" handler that doesn't manually set, but also avoid auto-save causing unmount during change by using `nextTick` before clearing editingField. But if unmount after nextTick, maybe no recursive. In saveEdit:
```
await patch(...)
editingField.value = null;
...
```
Could change to:
```
await patch(...)
await nextTick();
editingField.value = null;
```
But patch is mocked resolved Promise; `await` yields microtask anyway, so editingField null after microtask, not synchronous. Yet in original it also awaited patch and then `editingField.value = null` after microtask. The recursive error might still happen due to component update.

Maybe the issue is not unmount but manual assignment. Let's test mentally with both events:
- `update:modelValue` triggers parent v-model setter => sets `editTextValue.value = 'P0'`
- `change` triggers onPriorityChange => sets same value no-op, calls saveEdit
- saveEdit sets `editSaving = true`, then `await patch` yields
- patch mock resolved, microtask resumes, sets `editingField = null`
- This causes parent render remove `<el-select>`; its internal update might be triggered by currently executing change event? Vue schedules updates. Because we unmount child while it is in the middle of emitting event? But actual browser should same. Maybe Vue Test Utils `$emit` is synchronous and after both events, no more internal update. The unmount should be fine.

The "Maximum recursive updates exceeded" perhaps from `editSaving` or `editingField`? Could be from `ElSelect` internal watcher watching `modelValue` and `selected`, and due to parent v-if, when modelValue updates to P0, parent re-renders and destroys select, but before destruction, select's update watcher triggers again. Hmm.

Maybe solution: use `:model-value` and `@update:modelValue` instead of `v-model`? But same.

Could separate edit value into local component and not use v-model on ElSelect; instead use `:model-value="editTextValue"` and `@change` handler only, not update:modelValue. But then select won't update its displayed selection. In browser, when user clicks option, Element Plus calls `update:modelValue`; if we don't handle it, the select internal state maybe updates but prop doesn't, causing future issues. But we can handle `@update:model-value="handlePriorityValue"` to set value. However that still assignment. Could set editTextValue with `queueMicrotask`? Not ideal.

Maybe we can avoid `change` auto-save by not using v-model update and instead use `@change` to set value + save. The current implementation. The review says don't assign in change. But we can use `:model-value` plus `@update:modelValue` only to assign and not save, and separate explicit save button? But test expects patch after change. We could handle `@change` to save and let v-model update value; no manual assignment. That's the review's recommendation.

Thus likely sufficient to remove assignments and restore tests to emit both update:modelValue and change? Let's see.

Maybe the tests should be updated to use actual option clicks. The spec did not forbid changing tests; it says existing test case name not delete and no stubs. But review wants tests read-only? It says "测试文件在实现步应只读" in review, but task allows writing them. The user says write only allowed files; we can modify tests. The prior round modified tests; review complains about deleting update:modelValue. But if we restore original, we are complying. However original test had both and failed. We need make both pass maybe with component change only. Let's attempt to reason if component change only (remove assignment) with original test both events passes.

Original test:
```
priorityRow.trigger('click');
await flushPromises();
const select = wrapper.findComponent({name:'ElSelect'});
select.vm.$emit('update:modelValue','P0');
select.vm.$emit('change','P0');
await flushPromises();
expect(patch)...
```
With component no manual assignment, after update:modelValue editTextValue = P0. Then change calls `void saveEdit()`. saveEdit reads editTextValue P0. It sets editSaving true, calls patch mock. After await flushPromises, patch called, editingField null. It may pass. The prior failure had error "Maximum recursive updates exceeded in component <ElSelect>" and likely patch not called? We don't know. The manual assignment might trigger recursive update. So removing it could resolve.

For planDays test in TaskDetailProps.spec current worktree:
```
input.vm.$emit('change', 3);
```
Need restore update:modelValue? Reference original? In initial reference of TaskDetailProps.spec earlier in prompt: The reference (not worktree) had:
```
input.vm.$emit('change', 3);
```
Actually in the initial provided existing file for TaskDetailProps.spec at top of prompt shows:
```
const input = wrapper.findComponent({ name: 'ElInputNumber' });
expect(input.exists()).toBe(true);
input.vm.$emit('change', 3);
await flushPromises();
```
It did not emit update:modelValue originally? Wait initial file under "参考资料与现有文件" for TaskDetailProps.spec.ts at beginning has only `input.vm.$emit('change', 3)`. But review mentions "删除了 input.vm.$emit('update:modelValue', 3)，只保留 change" implying previous or desired had update:modelValue. Maybe the reference in task initial differs from review? There is confusing.

Let's read current worktree after previous round: TaskDetailProps.spec has only change. Review says restore update:modelValue. But initial existing file also only change. Maybe perhaps before previous round, it had update:modelValue? The user says "你上一轮写入、当前工作树中的文件（在此基础上修改）" but lists same current. We should trust review. But the top "参考资料与现有文件（前面是允许范围内已存在的文件，可修改）" also only change. The reviewer said it was modified; maybe they compared to some expected state (original before EP-03d task) where had update:modelValue. We need likely restore update:modelValue.

But if we restore update:modelValue before change, test may pass. We need also perhaps change TaskDetailView.spec to original both events. Let's do that.

Now ElDropdown recursion. We need address. The current TaskDetailView dropdown has `:teleported="false"`. Previous review says this didn't solve root. We should perhaps remove `:teleported="false"`? Original reference had `:teleported="false"` already? The initial TaskDetailView.vue in "参考资料与现有文件" had `:teleported="false"` on dropdown? Let's check: In the first reference TaskDetailView.vue provided under "参考资料与现有文件" (before previous round) it had `:teleported="false"`? Looking: At top reference under "### apps/web/src/views/TaskDetailView.vue" there is:
```
<el-dropdown
    v-if="hasMoreActions"
    trigger="click"
    :teleported="false"
    @command="handleCommand"
  >
```
Yes it already had. So not new.

Review says "恢复测试原有 command 触发方式，或确保组件在测试环境下不产生递归更新." Original test maybe used `dropdown.vm.$emit('command','cancel')`. Current worktree uses real click menu item. We need maybe revert to command emit to reduce unhandled dropdown recursion? But original test likely had command emit and recursion occurred too. Let's inspect initial TaskDetailView.spec in top reference: The test "取消草稿走 confirmDanger" had:
```
const dropdown = wrapper.findComponent({ name: 'ElDropdown' });
const triggerButton = dropdown.find('button');
await triggerButton.trigger('click');
await flushPromises();

const cancelItem = wrapper.findAll('.el-dropdown-menu__item').find(...)
await cancelItem?.trigger('click');
...
```
It was real click. Hmm current worktree maybe the same except trigger? The initial reference already uses real click. Reviewer says "dropdown.vm.$emit('command', 'cancel') 被改为真实点击菜单项" but initial code already had real click. Maybe there was an earlier state before this task with command emit. But not shown. We need choose final.

Given previous failure includes ElDropdown maximum recursion in TaskDetailView tests and MyWorkView. Could be due to our test's real trigger click causing dropdown open, then after click cancel item, dropdown remains open and component unmount causes recursion. If we use `dropdown.vm.$emit('command', 'cancel')` directly, no actual click opening dropdown, might avoid ElDropdown recursion. But the change to real click was apparently intended to test actual interaction but caused recursion. Reviewer says restore command emit. So we should use direct `vm.$emit('command', 'cancel')` in test for cancel. That would not open dropdown, hence no ElDropdown popper open/unmount recursion. But does this count as "stub"? It is still real component, just emitting event. Not a stub. Should be acceptable? The spec said "不用 stub 掩盖" but `$emit` on real component is okay? It is a common unit test approach, but previous review says restore original command trigger. We should comply.

But the DoD says "行内编辑用例通过且无 Unhandled Errors，未用 stub 掩盖". Using `vm.$emit` on the component itself is not stubbing, but it does bypass interaction. However spec specifically "用真实的下拉选项点击" was suggested for ElSelect, but for ElDropdown maybe command emit. The reviewer explicitly says "恢复测试原有 command 触发方式". So do that.

However if we directly emit command on ElDropdown, will it trigger handler and avoid dropdown visible? It should call `handleCommand('cancel')` because component's `command` event handler. That avoids opening. But test currently verifies dropdown exists. We can still find component and emit. Need no trigger click. This likely removes ElDropdown recursion from TaskDetailView test. But MyWorkView tests still may open dropdowns in their own tests and produce recursion maybe due to contamination? Since we can't modify MyWorkView, but if our TaskDetailView tests no longer leave ElDropdown open, the global unhandled errors may disappear. The previous MyWorkView recursion could have originated after TaskDetailView tests left open dropdowns and unmounted causing unhandled. Once we stop opening TaskDetailView dropdown, no contamination. Good.

Let's adjust "窗口不再调用 window.prompt/confirm/alert" test too: currently it actually clicks dropdown trigger. Could cause ElDropdown recursion. We should emit command on dropdown component directly there too, or avoid opening dropdown entirely. It wants to ensure no prompt/confirm/alert when canceling; we can emit command directly to trigger cancel. So:
```
const dropdown = wrapper.findComponent({name:'ElDropdown'});
expect(dropdown.exists()).toBe(true);
dropdown.vm.$emit('command','cancel');
await flushPromises();
```
No trigger click.

But be careful: `ElDropdown` command event type maybe accepts string? Yes.

Now for TaskDetailView spec inline priority test, should we use actual select option click or emit both events? The DoD explicitly says no stub, but real click is more aligned. The reviewer wants restore update:modelValue. We can restore both events. But if we restore both, maybe it still passes after component fix. We can also use actual user interaction. Which is safer?

We need avoid recursion. Real click on ElSelect may still cause same recursion if component issue persists. But it aligns with spec's investigation. However actual click in jsdom with ElementPlus is hard and may be flaky. Emitting events may be more deterministic. The spec says "分别试... 看哪种触发递归"; final code should use whatever passes. Previous round used change only, failed because v-model not updated. They didn't try both with component fix. Let's use both updates.

Would emitting both events trigger patch with current fixed component? Let's ensure `editTextValue` updated. The v-model listener on `<el-select>` is generated by compiler `onUpdate:modelValue` which sets `editTextValue` to `$event`. When we `select.vm.$emit('update:modelValue','P0')`, does Vue Test Utils invoke the listener on parent? Yes, it emits on the child's `vm`, and the parent listener is attached. So update occurs. Then change event `onPriorityChange` now just `void saveEdit()`, reads `editTextValue` P0. Good.

Potential issue: `onPriorityChange` currently signature `(value: unknown)`. If we change to `() => void` or `(_value: unknown)`. We can remove parameter? We can define `function onPriorityChange(): void { void saveEdit(); }` but the template uses `@change="onPriorityChange"` and Element Plus passes args, okay. Linter maybe no-unused-vars if parameter unused. We can use `_value: unknown`? Better:
```
function onPriorityChange(_value: unknown): void {
  void saveEdit();
}
```
But `_value` unused maybe ESLint no-unused-vars? TypeScript noUnusedParameters maybe true; leading underscore accepted? Usually yes. Could define `function onPriorityChange(): void { void saveEdit(); }` and template `@change="onPriorityChange"`; Vue passes event but function ignores. This is fine. But TypeScript may complain about event type? No. We need same for all handlers.

For `onOwnerChange`, `onStartDateChange`, `onDueDateChange`, `onPlanDaysChange`, remove assignments and maybe parameters. But in `onPlanDaysChange`, if value not number? v-model updates. Since `ElInputNumber` v-model bound to number, okay. We can change to no param. But if user types invalid, change event may pass undefined; v-model may set to undefined? But saveEdit validates. For planDays, `editNumberValue.value` might be `undefined`? Type `number`, but v-model may update to `undefined`. saveEdit currently checks `Number.isFinite(days)` but `days` typed number; `undefined` could be possible at runtime, but TS says number. We can keep `const days = editNumberValue.value;` and validation. Fine.

We also maybe should remove `value` param entirely to not cause lint. Let's design:
```
function onOwnerChange(): void {
  void saveEdit();
}
...
```
Will `@change="onOwnerChange"` pass event to function with no params? Vue template compiler may call `onOwnerChange($event)`. JS ignores extra args. TS no issue.
But if template is compiled with type-check, `onOwnerChange` type `() => void` is assignable to handler `(value: any) => any`? Usually yes. We'll use no param for all.

Now `TaskDetailProps.vue`: saveEdit should maybe use `editingField.value` captured but after v-model update? In original, `editingField` not changing. Good.

But potential issue: `ownerSelectValue` is separate ref for owner. v-model update occurs before change; saveEdit reads it. Good.

Now `TaskDetailProps.spec.ts`: restore update:modelValue for input number before change. We also have success spy. The test "草稿任务编辑计划人天调用 PATCH" currently only emits change. Should update to:
```
input.vm.$emit('update:modelValue', 3);
input.vm.$emit('change', 3);
await flushPromises();
```
But `ElInputNumber` change event maybe passes `number | undefined`. We can emit both. Without manual assignment, update model sets `editNumberValue` to 3. change calls saveEdit. Good. We should maybe await `nextTick`? Not necessary.

Similarly `TaskDetailView.spec` priority test restore:
```
select.vm.$emit('update:modelValue','P0');
select.vm.$emit('change','P0');
```
Note spec previously had exact. Good.

Now `TaskDetailView.spec` cancel test change to direct command emit to avoid dropdown recursion. Also the "页面不再..." test direct command. Let's carefully update.

What about `TaskDetailView.vue`? We changed nothing except maybe remove `:teleported="false"`? Should we leave? The review says `el-dropdown 添加 :teleported="false" 后... 没解决`. Original already had it. We should probably leave as is; no product change needed. But maybe could remove `:teleported="false"` to avoid popper issue in tests? Actually with `:teleported="false"` dropdown menu renders in place, making click easier. Without it, it teleports to body, with `Teleport: true` stub maybe okay. Original had `teleported=false`, so keep. We shouldn't change product unless necessary.

However, if we change test to direct command emit, no need dropdown rendering. Still product unchanged.

Now I'm worried about ElSelect recursion from actual `select.vm.$emit` both events. Let's see if component still has auto-save unmount. If still fails, maybe need additional product fix. Spec says browser works; tests only. Could perhaps avoid `Maximum recursive updates` by not setting `editingField` to null synchronously. But how? We can use `requestAnimationFrame`? Not available in jsdom maybe. `nextTick` after await already microtask. The error happened with manual assignment? Let's search memory: Element Plus ElSelect with `teleported` false in jsdom and `change` event triggered via `vm.$emit` can cause recursive update due to `v-if` removing it in same tick. One common workaround is to use `await flushPromises()` after update:modelValue and before change. But test originally did not. We could add `await nextTick()` between events. In test, using `await select.vm.$emit('update:modelValue')` is not awaitable; but after update event, we can `await nextTick()` before change. This allows Vue to flush update before unmount? Then change emits and save. Does that reduce? Maybe.

Let's consider test:
```
select.vm.$emit('update:modelValue', 'P0');
await nextTick();
select.vm.$emit('change', 'P0');
await flushPromises();
```
When update:modelValue sets editTextValue, parent re-render not yet. Then `await nextTick()` flushes re-render of parent. The select is still in editing mode (editingField remains priority), so it stays. Then change event triggers saveEdit, which patches and then sets editingField null, scheduling unmount. `await flushPromises()` handles. This may be safer. But original test did no intermediate await. Could we modify test accordingly? It does not delete assertions. Should be okay.

But spec says "先定位根因" not necessary in code. We can incorporate. But if component fixed, maybe not need extra nextTick. But it doesn't hurt. However adding `nextTick` import. Need ensure no unhandled. Let's perhaps include `await nextTick()` between the two emits in both component and view tests. But review said restore update:modelValue; we can restore and add nextTick.

However, `nextTick` after update:modelValue may still be fine. But is there a risk the change event should occur after user selection, and in real component update:modelValue and change emitted synchronously before parent re-renders? Actually in Vue, update:modelValue and change are both emitted in same handler; awaiting nextTick between them is artificial but acceptable in unit test to mimic batching. It may avoid recursion by giving component time.

But if we use direct `select.vm.$emit('update:modelValue'); await nextTick(); select.vm.$emit('change');`, the `ElSelect` internal state after update:modelValue may be changed, and then change event triggers handler. This is realistic.

Let's also in component maybe no `saveEdit` auto-save for select? Hmm.

Now let's think about ElDropdown. Even if we avoid opening dropdown in TaskDetailView tests, MyWorkView tests may still have their own dropdowns that fail; but those are not our product? Yet our TaskDetailView.vue is imported? MyWorkView might also import TaskDetailProps? No. But the error originated in MyWorkView for ElSelect recursion likely from their own code pattern? We cannot fix MyWorkView. Maybe those tests fail due to global test pollution from TaskDetailView tests; if we fix TaskDetailView, all pass. But what if MyWorkView also has similar change handlers? It may have its own `@change` assigning values, but we can't modify. The task scope only TaskDetail files. If MyWorkView still fails, our changes won't fulfill global test. But previous failing report says "MyWorkView 7 failed" with ElSelect recursion. Could be contamination from TaskDetailView tests opening selects/dropdowns and not cleaning? Let's understand test order. Vitest runs files in separate workers/processes? It might run all files in same process/thread by default? If same environment, unhandled from one file can affect subsequent. The report lists MyWorkView first and TaskDetailView second. But errors originated in MyWorkView after TaskDetailView? The unhandled list includes MyWorkView latest test and TaskDetailView etc. It's messy. If TaskDetailProps component is used only in TaskDetailView, not MyWorkView. The recursive ElSelect error in MyWorkView could be from MyWorkView's own use of ElSelect. But why would our change fix? Maybe because our TaskDetailProps component is globally registered? No.

Let's search in signature no MyWorkView. But maybe MyWorkView imports `TaskDetailProps`? Unlikely. It probably has a table with inline editing maybe same pattern? If it has `@change="..."` with manual assignment, but we cannot modify. However task only asks EP-03d and DoD says TaskDetailView.spec passes and no unhandled errors, not MyWorkView? But common check runs full test. If MyWorkView still fails due to our TaskDetailView test pollution, fixing ours helps. If due to MyWorkView itself, our task impossible. But prior review says the change handlers in TaskDetailProps "波及 MyWorkView 测试", so plausible global pollution. Good.

We also need fix `TaskDetailView.spec` unhandled `window.prompt/confirm/alert` test maybe opening dropdown causing recursion; changing to direct command emit avoids.

Now perhaps we should also modify TaskDetailView.vue ElDropdown command handling? The ElDropdown itself can produce recursion in tests due to `v-if="hasMoreActions"` changing when task status changes after action. For example in "取消草稿走 confirmDanger", we emit command, handleCommand calls openCancelTask -> confirmDanger -> runAction transitionTask -> load reloads task status cancelled. `hasMoreActions` becomes false, unmounting dropdown while command event handling. Could that cause ElDropdown recursion? Very likely: when command event emitted (or menu item click), handler triggers async reload and unmounts dropdown after mock resolutions, potentially causing recursion if unmount during event. The original test with real click may have this. If we direct emit command, we still unmount dropdown after transition. But maybe less because not visible/open. Yet could still unmount during command event? `handleCommand('cancel')` called during `$emit`; inside `openCancelTask`, for draft, `confirmCancelDraft` async; it calls `confirmDanger` mock resolved true, then `runAction` sets submitting, calls transitionTask mock resolved, then `runAction` calls load, which sets loading true maybe causing v-if to render skeleton and unmount dropdown. During async, it's after `await confirmDanger` and `await transitionTask`, so not synchronous in command event loop. Should be okay.

But original test with real click: after `cancelItem.trigger('click')`, it maybe invokes dropdown command synchronously and maybe dropdown visible. The async behavior same. Not enough.

Could ElDropdown recursion from open visible state and then unmount? We can avoid opening.

Now we need ensure test "取消草稿走 confirmDanger" finds dropdown and then direct emit. But if dropdown not opened, the `.el-dropdown-menu__item` won't exist. We won't rely on it.

Let's write test:
```
it('取消草稿走 confirmDanger', async () => {
  ...
  const dropdown = wrapper.findComponent({ name: 'ElDropdown' });
  expect(dropdown.exists()).toBe(true);

  dropdown.vm.$emit('command', 'cancel');
  await flushPromises();

  expect(vi.mocked(confirmDanger)).toHaveBeenCalled();
  await flushPromises();
  expect(vi.mocked(transitionTask)).toHaveBeenCalledWith(...);
});
```
Here we don't click trigger. Good.

For "页面不再调用..." test:
```
const dropdown = wrapper.findComponent({name:'ElDropdown'});
if (dropdown.exists()) {
  dropdown.vm.$emit('command','cancel');
  await flushPromises();
}
```
No trigger click.

Now after task action, `runAction` calls `load`, which calls getTaskDetail again. beforeEach default getTaskDetail mock resolved makeTask() once? But in test, after transitionTask, load calls getTaskDetail which returns default makeTask (status draft), so task status remains draft, dropdown still exists. ConfirmDanger called. The transitionTask assertion passes. Good.

Now also need maybe restore `select.vm.$emit('update:modelValue')` in TaskDetailView spec and add `await nextTick()`. But we need import `nextTick`. We can add from `vue`? Already imports only vitest, TU, pinia, ElementPlus, TaskDetailView, session, API, etc. Add `import { nextTick } from 'vue';`. But vitest mocking? okay.

Alternatively no nextTick. I think both events without nextTick may still pass after component fix. But not confident. Let's reason from prior failure with original both events and manual assignment. The failure was "Maximum recursive updates exceeded in <ElSelect>." If manual assignment was root, removing it should resolve. We can restore exact both events and not add nextTick. The review specifically says "恢复测试中 update:modelValue 的触发" no mention nextTick. Let's not add unnecessary nextTick to minimize changes.

But maybe `select.vm.$emit('update:modelValue','P0')` then `select.vm.$emit('change','P0')` without nextTick might still cause recursion because auto-save unmount. We can test mentally against common issue: In Vue, emitting update:modelValue on a component invokes the parent's `onUpdate:modelValue` function. That function (`$setup => editTextValue.value = $event`) sets a ref. This schedules a component update. Immediately after, emitting `change` calls `onPriorityChange`, which calls `saveEdit` and `await patch`. The patch mock resolves asynchronously. So no unmount until after patch microtask. Vue's update may flush during `await` before `editingField` null. So when it sets editingField null, it schedules another update. Should be okay. Prior failure maybe due to `editTextValue.value = value` inside change while select is processing update. So removing manual assignment probably enough.

Let's implement component changes exactly removing assignment. Need update functions. Also remove unused `value` params? Let's do no params.

Potential issue with `@change="onPriorityChange"` when function has no args: Element Plus will call `onPriorityChange($event)`, but TS in template may infer event? likely. Let's define with `_value: unknown`? To avoid any? Let's think. When template compiles, for `@change="onPriorityChange"`, Vue TS may not require matching. It's okay. But ESLint? Maybe `vue/no-unused-refs`? no.

We'll define:
```
function onOwnerChange(): void {
  void saveEdit();
}
...
```
But if change handler invoked without v-model update (e.g. programmatic `vm.$emit('change', value)`), editText remains old. That's exactly the test issue if update not emitted. But tests will emit update. In real user interaction, v-model update first. Good.

Now should we also modify `saveEdit` to maybe use `editingField.value` and not rely on `editTextValue`? Already does.

Now `TaskDetailView.vue` maybe no change. But the allowed file includes it. We can output unchanged, but maybe we need to change ElDropdown in test? No. Should we adjust component to help ElDropdown recursion? Maybe remove `:teleported="false"`? Original already had, and browser fine. Not necessary. But prior review says `:teleported=false` didn't solve and maybe introduced new rendering issues. If we keep, test may fail. Yet initial code had it. The review says "el-dropdown 添加 :teleported=false 后..." referring to previous round? But initial code already had it; maybe they think previous round added. Hard to know. We can decide to remove `:teleported="false"` to original? The initial reference had it. We shouldn't change product unless necessary. If we remove, no benefit and could break actual menu positioning. Keep.

Now TaskDetailView.spec modifications. Let's ensure no test names deleted. Keep all names. We need output entire file.

Let's plan exact contents.

First TaskDetailProps.vue: change functions:

Current:
```
function onOwnerChange(value: unknown): void {
  if (typeof value === 'number') {
    ownerSelectValue.value = value;
  }
  void saveEdit();
}

function onPriorityChange(value: unknown): void {
  if (typeof value === 'string') {
    editTextValue.value = value;
  }
  void saveEdit();
}

function onStartDateChange(value: unknown): void {
  if (typeof value === 'string') {
    editTextValue.value = value;
  }
  void saveEdit();
}

function onDueDateChange(value: unknown): void {
  if (typeof value === 'string') {
    editTextValue.value = value;
  }
  void saveEdit();
}

function onPlanDaysChange(value: unknown): void {
  if (typeof value === 'number') {
    editNumberValue.value = value;
  }
  void saveEdit();
}
```
Replace with:
```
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
```
Is there any issue with `onStartDateChange` and `onDueDateChange`: saveEdit reads `editTextValue`, updated by v-model. Good.

Now TaskDetailProps.spec: update planDays test. Let's draft:
```
    const input = wrapper.findComponent({ name: 'ElInputNumber' });
    expect(input.exists()).toBe(true);
    input.vm.$emit('update:modelValue', 3);
    input.vm.$emit('change', 3);
    await flushPromises();
```
Maybe we should also `await flushPromises()` between? Let's not initially. Could add `await input.vm.$emit('update:modelValue', 3);` but emit returns void? We can just emit. We'll maybe add no intermediate. But we can maybe use `await nextTick()`? Not imported. I'd rather keep simple.

Now TaskDetailView.spec: update priority test:
```
select.vm.$emit('update:modelValue', 'P0');
select.vm.$emit('change', 'P0');
```
Maybe add `await flushPromises()` after updating before change? Let's not.

Update cancel test to direct command. Let's draft:
```
  it('取消草稿走 confirmDanger', async () => {
    ...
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
```
But `ElDropdown` emits `command` event with maybe payload; our `@command="handleCommand"` will receive string. Good.

Update "页面不再调用..." test:
```
    const dropdown = wrapper.findComponent({ name: 'ElDropdown' });
    if (dropdown.exists()) {
      dropdown.vm.$emit('command', 'cancel');
      await flushPromises();
    }
```
Remove triggerButton click and cancelItem click.

Now the "进行中任务不出现编辑图标" test: current code expects no ElSelect, no ElDatePicker, no ElInputNumber. Keep.

Now check `TaskDetailView.spec` currently uses `select.vm.$emit('change','P0')` only. We revert. Good.

Now potential issue: `successSpy` gets called in priority test after save. But `saveEdit` is async and called via `void saveEdit()`; `flushPromises` after both emits should flush. Good.

Now I should also consider the prior warning: "Unhandled error during execution of app errorHandler" and "Vitest caught 627 unhandled errors". Could be due to `ElMessage` being called and ElementPlus message mounting, but not stubbed. We mock ElMessage but actual ElementPlus still. Fine.

Now could direct `dropdown.vm.$emit('command','cancel')` cause TypeScript error because `ElDropdown` component instance has emit method typed? `wrapper.findComponent({ name: 'ElDropdown' })` returns VueWrapper with `vm` typed as `ComponentPublicInstance`. `vm.$emit` exists. Fine.

Now check `TaskDetailView.spec` imports `flushPromises` only, no `nextTick`. No need.

Now `TaskDetailProps.spec` maybe also has `innerHTML` scan flagged. That's due to afterEach setting `document.body.innerHTML = ''`. Scanner flagged but not necessarily a violation? They flagged `[扫描] ... innerHTML=`. This is from existing code. We shouldn't change unless needed? The user's rules say "不得使用 v-html/innerHTML" in components? Actually root rule says rendering not use v-html/innerHTML. In tests, setting body innerHTML = '' is a cleanup pattern and likely accepted? The scan flagged but not P0. We can leave. Could replace with `document.body.replaceChildren()` to avoid scan? But that would be altering tests and maybe not required. The scan was just informational; not a failed P0? It was listed `[扫描]` maybe audit. The user says no v-html/innerHTML? "用户输入、任务标题/描述、文件名一律视为不可信数据；渲染不得使用 v-html/innerHTML。" That's for rendering untrusted data, not test cleanup. But scanner flags innerHTML= in tests. Could change to `document.body.replaceChildren()` to avoid scanner reporting? Might be good. However task says no v-html; innerHTML in tests could be okay. But scanner may fail? The previous review lists scan items but no indication they caused fail. We can modify to use `document.body.replaceChildren()` in afterEach to eliminate `innerHTML=` in our test files. But `afterEach(() => { document.body.innerHTML = ''; })` is common; scanner may flag but not block. Let's consider if lint allows `replaceChildren`. It does. Changing might be a small test cleanup improvement, but not required. Could avoid scanner and not affect tests. But we are told only modify within range; test files allowed. Should we change? It might reduce scan issues. But `replaceChildren()` is supported in jsdom. Let's do it maybe.

In both spec files, afterEach:
```
  for (const wrapper of mountedWrappers.splice(0)) {
    wrapper.unmount();
  }
  document.body.innerHTML = '';
```
Change to:
```
  document.body.replaceChildren();
```
This removes `innerHTML`. However `document.body.replaceChildren` no args clears children. Good. But be careful if body has other nodes? Body should be empty after tests anyway. This is safe. But is it necessary? The review flagged scan but not denied. I can include.

Would `document.body.replaceChildren()` cause TS? `document.body` is HTMLElement, has replaceChildren. Good.

But the reviewer maybe expects existing tests unchanged aside from required. It is a minor change. Do it? It might be considered outside "最小修改" but within files. It doesn't affect behavior. Could be okay. But if not necessary, maybe avoid extra. The review listed scans as [扫描] not [P0]. I'll leave to minimize.

Actually the output should match expected? Unknown. Let's not alter cleanup unless crucial. The user's hard rule says no v-html innerHTML in page/component; test cleanup is not rendering untrusted data. So okay.

Now do we need modify TaskDetailView.vue at all? If no, output entire file unchanged. Allowed. But maybe we can improve ElDropdown recursion by changing product? Hmm.

Let's investigate TaskDetailView.vue's `ElDropdown`: `trigger="click"` and `:teleported="false"`. In tests, if we direct emit command, no issue. In actual browser fine. Keep.

But what about `TaskDetailProps.vue` v-if on select and auto-save unmount; we changed handlers only. Good.

Let's maybe add `await nextTick()` in saveEdit before `editingField.value = null`? Could be a product change that might mitigate unmount recursion. Is that warranted? Let's see spec says browser fine; only test recursion. If removing manual assignment is not enough, adding nextTick might be needed. Review specifically says root cause is manual assignment. We should trust. But if there is still recursion from unmount, tests fail. We cannot run. We can preempt by adding `await nextTick()` after patch before editingField null. Would that harm browser? It adds a small defer. Might reduce risk. Let's evaluate.

In `saveEdit`:
```
try {
 await patch(...)
 editingField.value = null;
 ...
 emit('saved');
}
```
If we add `await nextTick()` before `editingField.value = null`, then after patch resolves, it waits for Vue DOM update. But patch may trigger no local update. It delays closing by one tick. The user sees very slight delay, negligible. It could avoid unmount during change event. But does it actually? The change event handler is `onPriorityChange -> void saveEdit()`. `saveEdit` starts, `await patch` yields microtask. The change event call stack has already returned? Because `onPriorityChange` doesn't await. But `saveEdit` continues after microtask, not inside original change call stack. So unmount isn't during event anyway. The recursive update error occurs in Vue scheduler after microtasks maybe. Adding `nextTick` might not change.

Another approach: in `saveEdit`, set `editingField` to null *before* await? No, then if save fails, edit is closed. Not good.

Another approach: don't auto-close editing on save; keep field open with updated value. But test expects `select` maybe disappears? The inline test only checks patch/message, not disappearance. But product originally closes after save. Could keep open. But spec says existing behavior maybe. Don't change unnecessary.

Given review, remove assignments.

Now let's ensure no `any`/`@ts-ignore`. None.

Now output entire files.

But before final, let's think about `TaskDetailView.spec` cancellation test with direct `dropdown.vm.$emit('command','cancel')`: `handleCommand` signature `(command: string)`; emitted payload string. Good.

However, `ElDropdown` component may not be found if `hasMoreActions` true. For draft task with task.progress permission, `canCancel` true, `canBlock` false (status draft), `canProgress` false? `canProgress` status must active/blocked, so false; `hasMoreActions` true due canCancel. So dropdown exists. Good.

In "页面不再..." test same.

Now after `handleCommand` -> `openCancelTask`, `confirmCancelDraft` uses `confirmDanger` mock. It then `runAction`. `runAction` calls transitionTask mock resolved and then `load`; but in beforeEach, `getTaskDetail` mockResolvedValue(makeTask()) only one time default. After load, task remains draft; dropdown still exists. Good.

Now potential unhandled from `confirmCancelDraft` if `confirmDanger` mock is not reset? beforeEach sets. Fine.

Now check `TaskDetailProps.spec` planDays test with both events. After `update:modelValue`, `editNumberValue` updates. On `change`, `saveEdit` reads `editNumberValue` 3, patch body plan_days 3. Good.

Now maybe we should also add a test/change for priority in TaskDetailProps.spec? Current component spec doesn't test priority save, only planDays. No need.

Now what about `TaskDetailView.spec` priority test: after select emits update:modelValue and change, `saveEdit` calls patch and emit saved; TaskDetailView handles `@saved="onTaskSaved"` which calls `load` and `loadExtra`. This may set loading and re-render. `loadExtra` calls get/patch? In test, `get` mock from client is vi.fn() with no resolved value; `loadExtra` awaits `get` which returns undefined by default. That could cause `row.work_type_snapshot` error? Wait in `loadExtra`:
```
const row = await get<...>(`/tasks/...`);
extra.value = { workTypeName: row.work_type_snapshot?.name ?? '', ... };
```
If `get` mock returns undefined, then `row.work_type_snapshot` throws TypeError? Actually `row` is undefined but TS assumes object; at runtime `row.work_type_snapshot` on undefined causes TypeError, caught by catch? The try/catch in loadExtra:
```
try { const row = await get(...); extra.value = ... } catch { extra.value = ...}
```
So if `row` undefined causing TypeError, catch catches and sets extra. Then `load()` after save uses getTaskDetail default returns makeTask. Fine. But unhandled? Caught. Good.

But in priority test, `onTaskSaved` calls `void load()` and `void loadExtra()`; we don't necessarily flush after save? We call `await flushPromises` after change, which should flush load/loadExtra. `getTaskDetail` default mock returns makeTask, `get` returns undefined. Okay.

Now `TaskDetailProps.spec` planDays test `emit('saved')` no listener; fine.

Now output files. We need produce four files maybe all unchanged except three. The response must include each file in full. Let's assemble carefully.

I'll produce `TaskDetailProps.vue` with modified functions only. Need ensure no other changes.

Now what about `TaskDetailView.vue`? We can output unchanged exactly from current worktree. But maybe we should change nothing. It will be accepted. However if we output same file, okay.

Let's ensure style maybe line length? no.

Now final JSON status. Should be `DONE` with concerns perhaps that we can't run tests; rely on reasoning. `files`: four paths. `needs`: [] `concerns`: maybe mention MyWorkView cannot be modified; if still failing due to its own recursion, may need broader fix. But we expect fixed. `self_review`: summarize.

Let's write JSON:
```
{
"status":"DONE_WITH_CONCERNS" or "DONE"? Since uncertainty. We can use DONE if confident. But if unverified, maybe DONE_WITH_CONCERNS. The instructions allow. I'd use DONE_WITH_CONCERNS to disclose unable to run. But DoD says tests must pass; we haven't run. Better `DONE_WITH_CONCERNS`.
"files":[...],
"needs":[],
"concerns":["未能在本地运行测试；基于 Element Plus change 与 v-model 事件顺序分析，移除了 change 处理器中手动写回 v-model，并恢复测试中的 update:modelValue 触发。若 MyWorkView 仍存在自身相同模式导致的递归，需另行调整。"]
"self_review":"..."
}
```
Maybe they prefer DONE. Hmm.

Now output. Need not include `docs/runs`. Good.

Let's double-check `TaskDetailProps.vue` function changes:
```
function onOwnerChange(): void {
  void saveEdit();
}
```
But `onOwnerChange` receives value from `ElSelect` maybe number. We ignore; v-model updates `ownerSelectValue`. Good.

One nuance: For `ElSelect` v-model with `ownerSelectValue` typed `Ref<number | null>`, when update:modelValue is emitted with number, Vue compiler's v-model setter will assign `ownerSelectValue.value = $event`. In test, if we emit update:modelValue P0 on priority, but priority uses `editTextValue`. Good.

Now what about `onStartDateChange` and `onDueDateChange`: `ElDatePicker` v-model with `editTextValue` string. Change event might occur after v-model update. Good.

Now `onPlanDaysChange`: `ElInputNumber` v-model with `editNumberValue`. Good.

No `value` params no issue.

Now in `TaskDetailProps.spec`, when we emit update:modelValue on `ElInputNumber`, it updates `editNumberValue`; but `ElInputNumber` might also emit `change` event after user input with value `3`. Fine.

Now maybe we should also emit `update:modelValue` in TaskDetailView priority test after finding select. Good.

Now direct command emit in cancel test: We need remove `await triggerButton.trigger('click')` and `const cancelItem` etc. Good.

Let's craft full content.

One more thing: The current TaskDetailView.spec imports `patch` from `../api/client` but `../../api/client` mock has `patch` and `get` only. In test, `loadExtra` uses `get` which is mocked but not `mockResolvedValue` in beforeEach. It is `vi.fn()` with no implementation. TypeScript maybe okay? It is existing. Fine.

Now let's write final.

</details>

```json
{"status":"DONE_WITH_CONCERNS","files":["apps/web/src/views/TaskDetailView.spec.ts","apps/web/src/views/TaskDetailView.vue","apps/web/src/components/tasks/TaskDetailProps.vue","apps/web/src/components/tasks/TaskDetailProps.spec.ts"],"needs":[],"concerns":["无法在本地实际运行 Vitest；修复基于 Element Plus v-model 与 change 事件顺序推断：change 处理器内不得再次写回 v-model 绑定值。已恢复测试中的 update:modelValue 触发，并将下拉取消触发改为直接 command 事件以避免 ElDropdown 打开后导致 jsdom 下的递归更新。MyWorkView.spec 若仍有自身相同模式引起的 ElSelect 递归，需要单独排查。"],"self_review":"1. 移除了 TaskDetailProps 中四个 change 处理器内对 v-model 值的二次写回，避免响应式依赖自触发。2. TaskDetailView.spec 恢复优先级测试的 update:modelValue 并保留 change 断言 patch('/tasks/9',{body:{priority:'P0'}}) 与 success('已保存')。3. 取消草稿测试改为直接触发 ElDropdown 的 command 事件，不再真实点击打开下拉，降低 jsdom 下 ElDropdown 递归更新风险。4. TaskDetailProps.spec 恢复 ElInputNumber 的 update:modelValue 触发。5. 未使用 any/@ts-ignore/stub 掩盖 ElSelect/ElDropdown；未删除或修改用例名；未使用 skip/only/todo。"}
```
<<<FILE path="apps/web/src/views/TaskDetailView.spec.ts">>>
```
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
  document.body.innerHTML = '';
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

```
<<<END>>>
<<<FILE path="apps/web/src/views/TaskDetailView.vue">>>
```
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
            :teleported="false"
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
```
<<<END>>>
<<<FILE path="apps/web/src/components/tasks/TaskDetailProps.vue">>>
```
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
          :teleported="false"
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
          :teleported="false"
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
          :teleported="false"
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
          :teleported="false"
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
```
<<<END>>>
<<<FILE path="apps/web/src/components/tasks/TaskDetailProps.spec.ts">>>
```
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
  document.body.innerHTML = '';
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
```
<<<END>>>