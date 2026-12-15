# EP-03c 第 1 轮 frontend 原始回复（2026-12-15 22:00:52 北京时间）

<details><summary>思考过程</summary>

We need respond to task. Need fix test file only. We must solve P0 about recursive updates. Need analyze spec. Task says only modify apps/web/src/views/TaskDetailView.spec.ts. DoD says this pending case pass and four checks green. Previous review says inline edit test failing due to recursive update, possibly emitting update:modelValue. But task originally said this other failing case not in scope, allowed still fail; but user now instructs "上一轮审核意见与检查报错（必须全部解决）" and DoD requires lint/typecheck/test/build all green. We need fix the spec without changing component. Need interpret. We can modify only spec. Need ensure all tests in spec pass, including inline edit test. We must not change .vue. How to avoid recursive updates in ElSelect? The test does select.vm.$emit('update:modelValue','P0'); select.vm.$emit('change','P0'); This might trigger v-model in component. Maybe order causes recursion: emitting update:modelValue updates editTextValue then component renders with v-model; then emitting change triggers saveEdit patch/emit saved; parent load reloads task maybe task status becomes? Wait issue "Maximum recursive updates exceeded in <ElSelect>" likely from using actual ElementPlus plugin with el-select inside TaskDetailProps, and test triggering `change` directly while select in actual component also automatically emits change when model changes? Let's inspect.

Test:
```
const priorityRow = wrapper.find('[data-test="prop-priority"]');
await priorityRow.trigger('click');
const select = wrapper.findComponent({ name: 'ElSelect' });
select.vm.$emit('update:modelValue', 'P0');
select.vm.$emit('change', 'P0');
```
The component TaskDetailProps has:
```
<el-select v-model="editTextValue" size="small" @change="saveEdit">
...
</el-select>
```
When test emits `update:modelValue`, it changes editTextValue and maybe because v-model on ElSelect, Element Plus emits update:modelValue internally. Emitting change calls saveEdit. saveEdit calls PATCH and emits saved; parent TaskDetailView has `@saved="onTaskSaved"` which calls `load()` and loadExtra, causing task reload. But recursive? Maybe `select.vm.$emit('update:modelValue', 'P0')` is the wrong direct emission causing internal `change` event and update loop? It shouldn't infinite. But in jsdom with ElementPlus, `ElSelect` has watcher maybe tries to update label etc.

Could fix test by using `await select.setValue('P0')`? Hard because el-select. Maybe use `select.vm.$emit('change', 'P0')` only after setting element? We need exact minimal. We can modify test to avoid recursive updates, keeping assertion same? But must not delete case name. We can change interaction method.

Let's understand Element Plus select events. `ElSelect` has `modelValue` prop and emits `update:modelValue`, `change`, `visible-change`, `remove-tag`, `clear`, `blur`, `focus`. `v-model` expands to `:modelValue="editTextValue"` and `@update:modelValue="editTextValue = $event"`. In test, `findComponent({ name: 'ElSelect' })` returns wrapper of child component. When directly `vm.$emit('update:modelValue','P0')`, it triggers parent handler setting editTextValue to P0. That alone may cause Parent's v-model binding to update and ElSelect may watch modelValue and perhaps emits change automatically? Element Plus ElSelect does emit change on `setSelected` but not on prop change? Hmm if modelValue changes, watch may set selected and maybe not emit change. Then test also emits `change`, causing saveEdit. But maybe saveEdit triggers `emit('saved')`; parent load reloads. Meanwhile ElSelect actual component treats direct modelValue update plus change with same value causing internal `handleOptionSelect`? Recursion could be from repeated saved -> load -> parent re-renders same task with draft; but `editingField` inside child persists? Parent load gets new task but TaskDetailProps receives task object maybe new object, no remount. Maybe onTaskSaved calls load; getTaskDetail mocked resolves `task` (original draft) once? Wait `getTaskDetail` maybe mockResolvedValue in beforeEach then overridden in test. In test only `vi.mocked(getTaskDetail).mockResolvedValue(task);` so every load returns same draft. So saved leads load, but editingField in TaskDetailProps after saveEdit sets `editingField=null` before emit saved. However load on parent doesn't re-open. Should not recurse.

But maybe `select.vm.$emit('change','P0')` triggers saveEdit, which calls `patch` then `ElMessage.success` then `emit('saved')`; parent `onTaskSaved` calls `void load(); void loadExtra();`. `load()` sets loading=true => `task.value=null` temporary? Actually load:
```
loading.value=true; error='';
try { task.value = await getTaskDetail(...); } finally { loading=false; }
```
So before await, task.value remains old? It doesn't set task null until catch? Wait it doesn't set task.value=null before try on success, only on catch. So no. But loading true causes template to show skeleton, hiding TaskDetailProps component / ElSelect. Then after await, loading false and task reassigned, component maybe destroyed/recreated because v-else-if branch? Let's see TaskDetailView template:
```
<el-skeleton v-if="loading" />
<el-result v-else-if="notFound" />
<el-result v-else-if="error" />
<template v-else-if="task">
...
<TaskDetailProps .../>
```
When loading true, the else-if chain switches to skeleton, so TaskDetailProps unmounts. That is fine, then task set new and remounts. But during saveEdit, calling `emit('saved')` synchronously triggers parent onTaskSaved which calls async load, sets loading true, unmounts the child while still in handler. Then after saveEdit returns, maybe `ElMessage.success` etc. Could cause recursion? Maybe not.

Issue "Maximum recursive updates exceeded in component <ElSelect>" likely triggered by direct vm.$emit update:modelValue and change in one tick without allowing ElSelect internal state synchronize. There are known issues with Element Plus and directly emitting both update:modelValue and change on wrapped component. Common fix in Vue Test Utils: `await select.vm.$emit('update:modelValue', 'P0'); await nextTick(); await select.vm.$emit('change','P0');` or simply set element value on select. But still maybe recursion from change? We can use `await select.setValue('P0')`? `setValue` works for inputs, not select maybe it sets value on root input and triggers change. For ElSelect, root might be a div not input. Could try:
```
await select.find('input').setValue('P0')
```
No.

Maybe the test's method to trigger click on whole row and then `findComponent({name:'ElSelect'})` returns a wrapper where `vm.$emit` is low-level; maybe using `select.vm.$emit('update:modelValue')` is problematic due to v-model duplicate. Alternative: directly call `select.vm.$emit('change','P0')` without emitting update:modelValue? But saveEdit reads `editTextValue`. In component startEdit sets `editTextValue.value = props.task.priority` (P2). If only emit change, editTextValue is P2, then patch body priority P2, not P0; assertion expects P0. So need update model and call change maybe after.

Could use `await select.vm.$emit('update:modelValue', 'P0'); await nextTick(); await select.vm.$emit('change','P0');` and maybe add `await nextTick` between. But current test didn't import nextTick. We can import from vue. The recursive update might be due to not awaiting nextTick and immediately change causing conflict. Let's check pattern in TaskDetailProps.spec for ElInputNumber:
```
input.vm.$emit('update:modelValue', 3);
input.vm.$emit('change', 3);
await flushPromises();
```
That test passes? Overall tests included TaskDetailProps.spec and 1 failed only in TaskDetailView.spec inline edit. So similar pattern for ElInputNumber not problematic. For ElSelect, maybe because `select` is found after click on row but actual child has Teleport? Maybe findComponent returns inner select but emitting update hits parent v-model and also actual select emits update again. Why recursion? There may be an infinite due to ElSelect's a11y? Let's inspect test output: 12 unhandled errors referencing ElDropdown maximum recursive updates, not ElSelect? Maybe the actual culprit is unmounted wrappers in afterEach and Element Plus dropdown/resize? But test failure specifically ElSelect. The unhandled errors are after test, associated with ElDropdown in later tests maybe due to destroying elements that have popper transition recursively. The P0 says maximum recursive updates ElSelect in test. We need make all green including no unhandled errors. The unhandled errors in ElDropdown might be a symptom of mounting actual ElementPlus and using stubs Teleport true. Could be due to attaching to document.body and unmounting while transitions open? Need handle.

Let's investigate the spec. The task originally only pending assertion. But previous change already done. Now issue all tests pass except inline edit. We can modify the inline edit test to avoid ElSelect recursion, potentially by stubbing ElSelect or not triggering component events. Yet we cannot change .vue. The test should verify patch call and toast. Could we test without opening actual el-select? Maybe click row and then interact with actual DOM? But the component is actual el-select, and triggering `change` directly might be bad due to parent v-model. Maybe use `await priorityRow.trigger('click'); await flushPromises(); const select = wrapper.findComponent({ name: 'ElSelect' }); await select.setValue('P0');` Let's investigate.

Let's search memory: In Element Plus, ElSelect component extends `ElTooltip` maybe, with `modelValue` watcher:
```
watch(() => props.modelValue, val => { ... })
```
When emitting update:modelValue via child wrapper, parent sets editTextValue. Element Plus may in watcher set selected and if modelValue differs then it may call `setSelected`, then maybe `emitChange`. But the test also calls `change` event, and inside `saveEdit` eventually parent reloads. Maybe calling `change` twice? If `setSelected` also emits change, then saveEdit called twice. But saveEdit has guard `if (!field || editSaving.value) return;` so second call while first awaiting patch returns if editSaving true. But first is async; editSaving set true synchronously before await, so second returns. Not recursion.

Maybe maximum recursion is from `editTextValue` update: when test emits `update:modelValue`, parent updates `editTextValue`. That update re-renders ElSelect; ElSelect's watcher sees new modelValue P0, and maybe emits `update:modelValue` back if it does something like toggle menu? No.

Could fix by stubbing `ElSelect` in mounting? But current mount uses `plugins: [pinia, ElementPlus]`; if we add stubs for ElSelect and ElDropdown maybe can still test? But `findComponent({ name: 'ElSelect' })` would then find stub? We can use custom stub that accepts modelValue and emits update:modelValue/change. But we still need ensure page component integrates. However stubbing ElSelect might change other tests? Specifically inline edit test would use stub. We can add global stubs for all tests:
```
ElSelect: {
  template: '<div><slot /></div>',
  props: ['modelValue'],
  emits: ['update:modelValue','change'],
  methods: { setSelected? }
}
```
But test uses `select.vm.$emit` and assertion. If we stub ElSelect, `findComponent({ name: 'ElSelect' })` might find stub? The stub name maybe `ElSelect`. But Element Plus component name is `ElSelect` (actually 'ElSelect'). A custom stub with name? In Vue Test Utils stubs object key can be component name? Provide `'ElSelect': { template: ... }`. But then findComponent({ name: 'ElSelect' }) may find stub with name 'ElSelect' if template? It might. But the parent component uses `<el-select>` and plugin registers global `ElSelect`; stubs precedence? global.stubs object keys matching component names gets used. Could use `stubs: { ElSelect: true }`. But then `findComponent({name:'ElSelect'})` returns stub; emitting update maybe works as no actual logic? The default shallow stub maybe emits anything? We need define.

However stubbing ElSelect for all tests could affect other tests that rely on actual ElDropdown? Not relevant. But unhandled ElDropdown errors maybe from actual ElDropdown component; if we stub ElDropdown too, could reduce recursion. Need be careful not to break existing tests that find `ElDropdown`, emit command. If stub, `dropdown.vm.$emit('command','cancel')` would work if defined emits. But custom stub should render button etc. Existing tests rely on `wrapper.findComponent({ name: 'ElDropdown' })`, `wrapper.findAll('button')`, maybe dropdown trigger invokes command? Test "取消草稿走 confirmDanger": 
```
const dropdown = wrapper.findComponent({ name: 'ElDropdown' });
expect(dropdown.exists()).toBe(true);
dropdown.vm.$emit('command','cancel');
```
If stub ElDropdown with emits command, exists and emitting works but expected confirmDanger etc. Good. But we need not stub ElDropdown? The unhandled errors occurred in actual ElDropdown after unmount. Stubbing might eliminate.

But changing global stubs could alter many tests. However only spec file allowed. We can add stubs for `ElSelect`, `ElDropdown` perhaps `ElSelect`, `ElOption`, `ElInputNumber`, `ElDatePicker`, `ElDialog`, `ElTooltip`, etc? But existing tests rely on `findComponent({ name: 'ElDatePicker' }).exists()` false for active task; if stub always present? If stub not used if component not rendered. For active status no date picker anyway. For draft test, maybe not checking date picker. `ElInputNumber` not rendered in TaskDetailView initially except progress modal; active task no edit. We can leave.

But the inline edit test needs ElSelect actual? We can stub ElSelect to avoid recursion. Let's design a minimal stub:
```
const ElSelectStub = defineComponent({
  name: 'ElSelect',
  props: { modelValue: { type: [String, Number] } },
  emits: ['update:modelValue','change'],
  template: `<div class="el-select-stub"><slot /></div>`,
});
```
But we are in spec file, can import `defineComponent` from vue. Currently imports from vitest, test-utils, pinia, etc. Need add `nextTick`? Could.

But this stub won't render `<select>`; test only emits update:modelValue and change. Should pass because no recursion. But `findComponent({ name: 'ElSelect' })` should find custom stub. Does Vue Test Utils set stub component name if object? Yes if `name: 'ElSelect'`. Or `global.stubs: { ElSelect: ElSelectStub, ElOption: true, ElDropdown: ElDropdownStub,... }`. But stubbing `ElSelect` is a nontrivial test behavior change. It may violate "don't change component". But we're only changing test. DoD says "only changed that one assertion" originally; now must fix failing test. We need be cautious: maybe there's a simpler fix: replace direct `$emit` interactions with setting `editTextValue` via UI? But no actual. Could use `select.find('input').setValue('P0')` and `await flushPromises`. Let's explore if actual ElSelect can be interacted with in this test without recursion. Use `select.findAll('li')`? Actually Element Plus ElSelect renders collapsed tags/placeholder; options in teleported dropdown not visible. Hard.

Maybe the recursion isn't caused by direct emit of update+change but by the fact we call `priorityRow.trigger('click')`, which causes TaskDetailProps row's div click to invoke `startEdit('priority')`. On ElSelect, the `@keydown.esc="cancelEdit"` and `@change="saveEdit"` are attached. Direct emit change triggers saveEdit. That calls patch and parent load, which unmounts and remounts component repeatedly because `getTaskDetail` always returns draft and maybe after remount in TaskDetailProps, something in ElSelect onMounted changes model causing update, which triggers? Wait after load, task is draft and canEditTask true. But editingField only if user clicks. No auto edit. So not.

Maybe the infinite recursion is due to `ElMessage.success('已保存')` mocking? It has vi.fn no recursion. Hmm.

Could run with `await nextTick` between but not guaranteed. Let's see if adding `await nextTick()` between update:modelValue and change solves. That is a smaller change. Many Vue Test Utils docs recommend not emitting multiple events without nextTick. The current code emits both in same synchronous block. For ElInputNumber, no issue; for ElSelect maybe watcher. Add `await nextTick()` after `update:modelValue`. Import `nextTick` from 'vue'. Then maybe still unhandled ElDropdown errors remain? We need reduce unhandled errors too? The P0 says 12 unhandled errors. They might persist even if test passes. But maybe those unhandled errors are due to test failure causing state corruption. If test passes, no unhandled? Could be. We need consider.

The previous run's failure may have left wrappers attached to document causing unhandled errors across tests. After fixing failure, unhandled errors may disappear if they were cascading. But P0 says "伴随 12 个 unhandled errors" likely due to failing test triggering recursive updates; subsequent tests maybe contaminated? Once fixed, all good.

Let's inspect current file (same as originally) with inline edit test still problematic. The P0 demands solve it. Should we take minimal fix and list concern? We need output only modified file. Let's think of best solution within spec file.

Options:
1. Add `await nextTick()` between `update:modelValue` and `change`, perhaps also between click and find, and after. 
2. Use `await select.vm.$emit('update:modelValue', 'P0'); await nextTick(); select.vm.$emit('change','P0');`.
But the current code does `await flushPromises()` before? Actually after click:
```
await priorityRow.trigger('click');
await flushPromises();

const select = wrapper.findComponent({ name: 'ElSelect' });
expect(select.exists()).toBe(true);

select.vm.$emit('update:modelValue', 'P0');
select.vm.$emit('change', 'P0');
await flushPromises();
```
Could also make:
```
await priorityRow.trigger('click');
await flushPromises();
...
select.vm.$emit('update:modelValue', 'P0');
await nextTick();
select.vm.$emit('change', 'P0');
await flushPromises();
```
But if update:modelValue triggers some watcher that emits change automatically at next tick, then saveEdit might run with P0 and assertion patch P0. Then explicit change call returns because editSaving true or field maybe still? Could pass. But maximum recursive maybe from direct update not. Adding nextTick may allow ElSelect to settle. It is minimal and likely accepted.

However if recursion persists, stubbing el-select/dropdown might be needed. We cannot run tests here, but need produce final. Let's search from knowledge: Element Plus ElSelect has `watch(() => props.modelValue, () => { if (!isMounted) ...; setSelected(); ... })`. Directly emitting update:modelValue + change in same tick is standard in Element Plus tests? Many use:
```
select.vm.$emit('update:modelValue', value)
await nextTick()
select.vm.$emit('change', value)
```
Yes.

But the P0 says "Maximum recursive updates exceeded in component <ElSelect>. This means you have a reactive effect that is mutating its own dependencies and thus recursively triggering itself." This likely arises because `select.vm.$emit('update:modelValue', 'P0')` updates parent state. Then `select.vm.$emit('change', 'P0')` calls saveEdit, which on PATCH success emits saved, parent load changes `loading` to true, unmounting ElSelect and perhaps causing watcher to run again, while `change` event still processing. But adding nextTick between may not fix because the recursion is synchronous when change emits and parent unmounts. Let's think:

Inside `saveEdit`:
```
editSaving.value = true;
...
await patch(...)
editingField.value = null;
ElMessage.success('已保存');
emit('saved');
```
Parent onTaskSaved:
```
function onTaskSaved(): void {
  void load();
  void loadExtra();
}
```
`load()`:
```
loading.value = true;
error...
try {
  task.value = await getTaskDetail...
} finally { loading.value = false; }
```
`loading.value = true` causes tree unmount of TaskDetailProps and ElSelect while inside the child's event handler. Immediately after the `emit('saved')`, saveEdit's `finally` sets `editSaving.value = false` on a component that is about to unmount. But not recursive.

Maximum recursive updates could occur because when `loading` set true, Element Plus ElSelect's `beforeDestroy`/`onBeforeUnmount` may close dropdown or update popper. The `change` event is emitted from the select; setting parent `loading` during child's update cycle could trigger Vue warning "Maximum recursive updates exceeded". Maybe await nextTick before change won't prevent parent loading in change. But if we don't call saveEdit until after the update event settles? Still change calls saveEdit. Hmm.

Could avoid parent reload during saving by modifying test mock of `getTaskDetail` to only return task once? But `load()` called after save. If getTaskDetail mockResolvedValueOnce would return undefined? Not good. We can mock `getTaskDetail` to resolve same task after patch; still load sets loading true. The recursion on load is part of component logic and occurs in real browser too? Does real click on ElSelect cause recursion? Maybe not because Element Plus change event is asynchronous and Vue doesn't unmount during update. But in test, direct `$emit('change')` is synchronous. Real user select triggers change from internal click/selection outside parent update? Hmm.

If real interaction is not possible in test, test design is flawed. The correct fix might be to mock `ElSelect` in this test to avoid Element Plus internal watch and parent update cycle. But existing TaskDetailProps.spec uses actual ElSelect? There, edit plan days uses ElInputNumber and no parent load? It mounts child directly; no parent reload (only mock patch success, component emits saved but no listener). So no recursion. In TaskDetailView integration, parent load causes unmount. The combination of actual ElSelect and parent load may be the root. To unit test inline edit save, we perhaps should not mount full TaskDetailView but that would change test case. The case "草稿任务点击优先级可行内编辑并调用 PATCH" within TaskDetailView spec. We can stub ElSelect for this test or globally to decouple internal behavior.

Let's investigate the P0: "需要定位 ElSelect 递归更新根因（可能是测试中 `select.vm.$emit('update:modelValue', 'P0')` 与组件内部响应式更新互相触发）". So they suspect direct emit. A better pattern: do not emit both `update:modelValue` and `change`. Instead, set the value through the actual select's internal model by triggering its update and let the component's own @change handler fire? But we need trigger actual `change` event from ElSelect, not parent. Could trigger on `el-select` wrapper's `change` event:
```
await select.trigger('change', 'P0')? 
```
No, custom event on component root might not work.

Maybe use `select.setValue('P0')` and `await flushPromises()`, which on Element Plus select may actually set the model and emit `change` internally as a real component behavior. `setValue` on a component wrapper is like setting `value` prop? For component with modelValue, `setValue` emits update:modelValue then maybe uses `trigger` on input? Let's check Vue Test Utils: `setValue` for component with modelValue is not supported? Actually `setValue` on a VueWrapper:
- If element is input/textarea/select, sets DOM value and triggers input/change.
- If component, it tries `vm.$emit('update:modelValue', value)`? It also triggers input? I recall `setValue` on component wrapper only works for components with `modelValue`? It emits `update:modelValue` and maybe `input`. It may not emit `change`. If it only emits update, saveEdit won't run because @change not triggered. Could then manually `await select.trigger('change')`? The `change` event on root of ElSelect? Maybe no.

Could use `select.vm.$emit('change', 'P0')` after setting model via `setValue` and a nextTick. Still parent load issue. But maybe with nextTick, the component's watcher settles, and change call after nextTick is less likely recursive.

Let's approximate root cause: Vue's "Maximum recursive updates exceeded" often happens when an event handler mutates state that triggers the same event again. In our test, we emit `update:modelValue` on ElSelect child. This invokes parent v-model update. It doesn't trigger same event again. Then emit `change` invokes saveEdit. In saveEdit, `patch` is mocked resolved, then `emit('saved')` -> parent load -> sets loading true. In template, `v-if="loading"` removes TaskDetailProps. But the ElSelect's `change` handler is executing in a child component. Unmounting a component during its own event handler is allowed? It might cause recursive update if the ElSelect's watcher or InputComponent also reacts to unmount by setting state in parent. For instance, ElSelect uses ElTooltip; when unmounting, it may close popper, which updates `visible` reactive, causing parent? Hmm.

The 12 unhandled errors also reference ElDropdown, which is similarly complex and unmounts during parent load/`submitting`? Tests that emit dropdown command cause parent runAction -> load -> loading true, unmounting dropdown while handling command. Yet those tests passed? They may produce unhandled errors but not fail. The errors were unhandled, many after tests. The cascade likely from wrappers not unmounting cleanly. We can maybe eliminate by not using actual ElementPlus complex components (ElDropdown, ElSelect) via stubs. But that is a larger change. Could be the only way to get all green.

Let's examine current spec's global stubs:
```
global: {
  plugins: [pinia, ElementPlus],
  stubs: {
    RouterLink: { template: '<a><slot /></a>' },
    Teleport: true,
  },
},
```
Only RouterLink and Teleport. They attach actual ElementPlus components. Tests in TaskDetailProps.spec also use actual ElementPlus with Teleport stub and pass for ElInputNumber. But TaskDetailView has ElDropdown, ElSelect, ElDialog, ElDatePicker etc. The one failing is ElSelect. There are also unhandled ElDropdown errors. Could add stubs for ElDropdown and ElSelect globally to avoid these complex components. But tests rely on finding named components and emitting commands; custom stubs can satisfy. We need preserve test assertions.

Let's design stubs for `ElDropdown` and `ElSelect`, maybe `ElOption`, `ElTooltip`, `ElDialog`, etc? Only those causing unhandled and recursive. If we stub ElDropdown, the test "取消草稿走 confirmDanger" still works: `wrapper.findComponent({ name:'ElDropdown' })` returns stub, `dropdown.vm.$emit('command','cancel')` works if stub emits command. But the stub must render a `<div>` containing slot? The `hasMoreActions` component in parent template:
```
<el-dropdown v-if="hasMoreActions" trigger="click" @command="handleCommand">
  <el-button>更多</el-button>
  <template #dropdown> ... </template>
</el-dropdown>
```
If we stub ElDropdown with a simple template `<div><slot /><slot name="dropdown" /></div>`, the dropdown items render in DOM even when not "open". That might alter tests that check `wrapper.text()` not containing '开始' or '提交证据'. The dropdown items in this spec include "取消任务" (for draft) and "更新进度" (if active). In tests, they don't assert absence of dropdown item text except "提交证据" and "开始". But if ElDropdown stub renders slot `dropdown` always, text "取消任务" will appear. Could affect tests that `wrapper.text()).not.toContain('开始')`? no. But maybe other assertions. Additionally test "页面不再调用 window.prompt/confirm/alert" could still pass. However rendering dropdown items in DOM may affect `wrapper.findAll('button').some(b => b.text().trim() === '提交证据')`? We don't have submit in dropdown. Could be okay. But existing tests that find dropdown and emit command still pass. But for `draft` tests, the dropdown item "取消任务" would be always visible; no assertion against it. For `pending 负责人` test, hasMoreActions? canCancel true because hasProgressPermission and status pending? Wait canCancel computed includes ['draft','todo','active','blocked'], not pending, so no dropdown. Fine.

But stubbing ElDropdown and rendering slot `dropdown` is not ideal. We can define ElDropdown stub that only renders default slot; then test `findComponent({name:'ElDropdown'})` exists, emit command works, but dropdown items not in DOM. The parent's `v-if="hasMoreActions"` still creates stub. The test that uses `findComponent` and emits command works. So default slot only is enough. Need `emits: ['command']` so wrapper.vm.$emit('command','cancel') works even if not declared? In Vue Test Utils, emitting an undeclared event via `vm.$emit` still triggers listener? It does. But TypeScript maybe no issue.

For `ElSelect` stub, it must render default slot? The parent:
```
<el-select v-model="editTextValue" size="small" filterable ... @change="saveEdit" @keydown.esc="cancelEdit">
  <el-option v-for... />
</el-select>
```
Stub with `<div><slot /></div>`. Test `findComponent({ name:'ElSelect' })` finds it. `select.vm.$emit('update:modelValue','P0')` can trigger parent v-model. But wait the stub itself doesn't have `modelValue` prop or emits; if we don't declare, `vm.$emit('update:modelValue','P0')` still emits custom event and parent listener executes. The stub does not watch modelValue, so no internal recursion. Then `select.vm.$emit('change','P0')` triggers parent saveEdit. Parent load will unmount stub. This likely passes. But parent v-model update changes editTextValue, re-renders stub; no watch. Good. It may also trigger a Vue warning about extraneous non-emits? Vitest doesn't fail on warnings? It might count console error? The previous scanner only flags? The test runner may not fail on Vue warnings. However "四项检查全绿" means test exit code; warnings maybe okay but could be unhandled errors? Vue warnings are console.error but Vitest doesn't fail unless configured? It caught unhandled errors and fails. Extraneous non-emits event is warning, not unhandled error? Maybe console.error can be tracked by jsdom and Vitest may fail? The previous unhandled errors count did fail? It said tests 1 failed, errors 12. Maybe errors are unhandled errors causing fail? The failure was due to recursion. Warnings may not fail. But to be safe, define emits `['update:modelValue','change']`, props `['modelValue']`.

However if we globally stub ElSelect, other tests using `wrapper.findComponent({ name: 'ElSelect' }).exists()` should still work. Active task test expects `findComponent({ name:'ElSelect' }).exists()` false. No render so false. Good. Draft inline edit test finds stub. Good.

But adding custom stubs for ElSelect/ElDropdown may be considered more than minimal, but still test file only and not component. The task demands solve all checks. Could be acceptable.

Need also ensure no `any` in custom stubs. We can import `defineComponent`, `h` from vue? Actually in spec file we can define stubs as plain objects:
```
const ElSelectStub = {
  name: 'ElSelect',
  props: {
    modelValue: { type: [String, Number], default: '' },
  },
  emits: ['update:modelValue', 'change'],
  template: '<div><slot /></div>',
};
```
This object has no TypeScript issues? `props` `type` should be valid. But `template` string and TypeScript may infer shape. We can use `defineComponent`.
```
import { defineComponent, nextTick } from 'vue';
const ElSelectStub = defineComponent({
  name: 'ElSelect',
  props: {
    modelValue: { type: [String, Number], default: '' },
  },
  emits: ['update:modelValue', 'change'],
  template: '<div class="el-select-stub"><slot /></div>',
});
```
Need import defineComponent. Is `modelValue` used? Not used. We can avoid props entirely:
```
emits: ['update:modelValue', 'change'],
template: '<div><slot /></div>'
```
But parent passes props not declared; Vue may warn extraneous non-props fallthrough? `inheritAttrs` maybe. Better include props to be clean. But if props modelValue type includes `[String, Number]`, parent v-model passes string 'P2' initially and updates to 'P0'. Fine. But then when test emits update:modelValue, parent editTextValue updates; stub re-renders with new prop; no logic.

Use:
```
const ElSelectStub = defineComponent({
  name: 'ElSelect',
  props: {
    modelValue: { type: [String, Number], default: '' },
  },
  emits: ['update:modelValue', 'change'],
  template: '<div class="el-select-stub"><slot /></div>',
});
```
But `type: [String, Number]` in TS okay.

`ElDropdownStub`:
```
const ElDropdownStub = defineComponent({
  name: 'ElDropdown',
  emits: ['command'],
  template: '<div class="el-dropdown-stub"><slot /></div>',
});
```
Does parent pass props `trigger`, `command`? Actually parent binds `trigger="click"` and `@command`. Stub doesn't declare `trigger` prop; Vue fallthrough to div might set `trigger="click"` attribute, no issue. Could declare props `['trigger']` to avoid attr? But not needed. Extraneous attribute warnings? Not usually fail. To avoid, declare:
```
props: { trigger: { type: String, default: 'click' } }
```
But then no use. We can use `inheritAttrs: false` in defineComponent? Then attributes dropped. Simpler:
```
const ElDropdownStub = defineComponent({
  name: 'ElDropdown',
  props: { trigger: { type: String, default: 'click' } },
  emits: ['command'],
  template: '<div><slot /></div><slot name="dropdown"></slot>',
});
```
If include named slot, dropdown item text appears; we don't want. Keep only default slot:
```
template: '<div><slot /></div>'
```
The dropdown menu slot content (default? Actually `#dropdown` named slot) won't render, but that's okay. Parent's event listener `@command` is attached to component; child stub emitted when test does `vm.$emit('command','cancel')`. Good.

But if we stub ElDropdown with only default slot, the `el-button>更多` inside default slot renders. Good.

Now, should we add these stubs globally in `mountView`:
```
stubs: {
  RouterLink: { ... },
  Teleport: true,
  ElSelect: ElSelectStub,
  ElDropdown: ElDropdownStub,
}
```
But `ElSelect` component name maybe is `'ElSelect'`. `global.stubs` with key `ElSelect` and value component should work. `ElDropdown` same.

Then in inline edit test, `wrapper.findComponent({ name: 'ElSelect' })` finds stub (name 'ElSelect'), and direct emits update/change. No recursive because stub has no behavior. The `change` call triggers saveEdit and parent load; parent load unmounts stub. Should pass (patch called, success toast). Need perhaps `await nextTick`? Not necessary but maybe we can add to ensure update processed before change. We want editTextValue P0 before change. If we do `select.vm.$emit('update:modelValue','P0');` synchronously sets parent editTextValue? Vue event emission runs handler synchronously for custom component events. So editTextValue is P0 before the next line. Then `select.vm.$emit('change','P0')` calls saveEdit reading P0. So fine. But the parent update may not flush to stub until next tick; saveEdit doesn't depend on stub prop, only editTextValue. So okay.

Could this break `TaskDetailProps` tests? No, different spec.

But task originally "只修 1 个测试断言"; adding stubs is beyond that. However user now demands all checks. We can mention concern about additional stubs in self_review/concerns.

Alternative less invasive: Keep actual components, but in inline edit test call:
```
select.vm.$emit('update:modelValue', 'P0');
await nextTick();
select.vm.$emit('change', 'P0');
await flushPromises();
```
This is only few lines and likely fixed. Which approach is safer? We can't run tests. Need decide based on likely outcome. Let's estimate probability. Minimal nextTick maybe 50% fix. Stubbing ElSelect makes the test deterministic and eliminates recursion; but changes test infrastructure for many tests, could affect other tests and the unhandled ElDropdown errors if we also stub ElDropdown. It's more robust but larger. The DoD "D1 pending 用例通过，只改了那一行断言" is from EP-03c original, but previous review now says other failing test must be fixed. If we add stubs, it's far more than one line. Reviewer might complain scope? But they also said DoD four checks green. We can justify.

Maybe there is another minimal fix: remove `select.vm.$emit('update:modelValue', 'P0');` and instead set `editTextValue` indirectly by clicking on an `ElOption` item rendered by actual select. But options are not rendered until dropdown opens. We could trigger click on `select` to open, then find `li` with text P0 and click. That would use actual ElementPlus and maybe avoid direct recursive emit but could be more complex and flaky. Stubs simpler.

Need consider the "已存在的测试用例标题" must not be deleted. We'll keep.

Let's inspect if we can use `global.stubs` with named stubs and still `findComponent({ name: 'ElDropdown' })` in tests. Yes. But we must ensure stubs don't cause `wrapper.findComponent({ name: 'ElDropdown' })` to find the actual ElDropdown imported by ElementPlus? The component's component name is `'ElDropdown'`; our stub also name `'ElDropdown'`. The global stubs object keys `ElDropdown` matched by local registration. But Vue resolves by name? For globally registered components, if we also pass stubs key `ElDropdown`, it should use stub. Should.

But the parent template references `<el-dropdown>` which resolves from global ElementPlus plugin to component `ElDropdown`. If stubs key `ElDropdown`, it replaces. Good.

Potential issue: If we stub `ElDropdown`, the test "取消草稿走 confirmDanger" currently finds `const dropdown = wrapper.findComponent({ name: 'ElDropdown' }); expect(dropdown.exists()).toBe(true); dropdown.vm.$emit('command', 'cancel');`. Our stub emits command; listener in parent `@command="handleCommand"` fires. handleCommand('cancel') -> openCancelTask. Since status draft, `cancelNeedsReason` false -> confirmDanger -> transition etc. Good.

But `hasMoreActions` in parent depends on `canProgress`, `canBlock`, `canCancel`. For draft with permission task.progress, canCancel true, so dropdown stub exists. No actual ElDropdown behavior means dropdown menu contents not rendered; no effect.

Potential issue: The test "页面不再调用 window.prompt/confirm/alert" checks `wrapper.findComponent({ name: 'ElDropdown' })` and if exists emits command, then asserts no window methods. Stub fine.

Potential issue: In test "页面不再调用 window.prompt/confirm/alert", it spys window.prompt before mount. The stub may render `更多` button but no dropdown menu with command? Fine.

Potential issue: Other tests that assert `wrapper.text()` not containing '开始' etc. With ElDropdown stub rendering only default slot, the "更多" button always appears when hasMoreActions. In pending test, hasMoreActions? status pending, canProgress false (active/blocked only), canBlock false, canCancel false (draft/todo/active/blocked, not pending), so no dropdown. Fine.

Potential issue: The active evidence test after submission reloads task status pending, no dropdown, no problem.

Now, adding stubs for ElSelect and ElDropdown. The inline edit test still finds `select` and emits update/change. We could leave actual ElSelect? No, global stub applies. Need ensure `findComponent({ name: 'ElSelect' })` returns our stub and `select.vm.$emit('change','P0')` triggers parent handler. The stub uses `defineComponent` with emits. We can perhaps use `select.vm.$emit('update:modelValue','P0'); await select.vm.$emit('change','P0');` no.

Let's consider whether stubs are allowed under "不用 any/@ts-ignore". We'll use defineComponent typed. `template` string may require runtime compiler? Vue Test Utils with Vite uses runtime compilation? The project likely has Vue with compiler (uses .vue SFC) and tests mount components with template so yes. But `defineComponent({ template: '<div><slot /></div>' })` requires runtime compiler. The existing tests have `RouterLink: { template: '<a><slot /></a>' }` so templates in stubs are supported. Good.

Can use inline object with `template` directly like existing RouterLink to avoid import defineComponent:
```
const ElSelectStub = {
  name: 'ElSelect',
  props: {
    modelValue: { type: [String, Number], default: '' },
  },
  emits: ['update:modelValue', 'change'],
  template: '<div class="el-select-stub"><slot /></div>',
};
```
Type inference maybe okay in `stubs` object. But `global.stubs` expects `Record<string, Component | boolean>`; object should be okay. Existing `RouterLink` object is accepted. We can follow same pattern. But when emitted custom events on a stub not declared? declared. Good.

Can define:
```
const ElSelectStub = {
  name: 'ElSelect',
  props: {
    modelValue: { type: [String, Number], default: '' },
  },
  emits: ['update:modelValue', 'change'],
  template: '<div class="el-select-stub"><slot /></div>',
};
const ElDropdownStub = {
  name: 'ElDropdown',
  props: {
    trigger: { type: String, default: 'click' },
  },
  emits: ['command'],
  template: '<div class="el-dropdown-stub"><slot /></div>',
};
```
Then in `mountView` stubs:
```
stubs: {
  RouterLink: { template: '<a><slot /></a>' },
  Teleport: true,
  ElSelect: ElSelectStub,
  ElDropdown: ElDropdownStub,
},
```
Does `ElSelectStub` with props object type `[String, Number]` need import `type PropType`? no.

Potential concern: The `ElSelect` stub has no `filterable` prop etc. Parent passes `filterable` attribute, `size="small"`, `@keydown.esc` etc. Vue will fallthrough attributes to root div, including `size="small"`, maybe `filterable="true"`, `placeholder="选择负责人"` etc. It won't fail. `@keydown.esc` event listener on component; because stub root is div, `keydown.esc` is compiled to component event. Vue attaches listener to root; keydown on div could trigger if keydown. Not relevant.

For `ElDropdown`, parent passes `trigger="click"` and a slot `#dropdown`. Our stub with only default slot doesn't render named slot. It will get `trigger` prop, no issue. But `#dropdown` slot content is ignored; no component. Good.

However if we add stubs for ElSelect and ElDropdown globally, the test "草稿任务点击优先级可行内编辑并调用 PATCH" uses `findComponent({ name: 'ElSelect' })`. The stub emits `change`, and saveEdit calls patch. But after patch success, `ElMessage.success('已保存')` and `emit('saved')` call parent load; load sets loading true; stub unmounts. No recursive. Should pass.

We also need add `await nextTick()` after update? With stub, parent editTextValue updates synchronously. But maybe Vue test utils warns "Maximum recursive updates" if update:modelValue emitted and then change immediately? Stub no watcher. Parent update of editTextValue triggers re-render but not within same event? Could still be okay. To be safe:
```
select.vm.$emit('update:modelValue', 'P0');
await nextTick();
select.vm.$emit('change', 'P0');
await flushPromises();
```
We can import `nextTick` from 'vue'. But adding import might be unnecessary. Do we want to include? Could avoid by using `await flushPromises()` between. Current code `select.vm.$emit('update:modelValue')` and `change` in same block; if stub no watch, no issue. But maybe the parent's v-model update and then saveEdit causing parent update in same tick? We can add `await nextTick()` as extra safety. But if we add, need import. Minimal? We can use `await flushPromises()` between rather than nextTick:
```
select.vm.$emit('update:modelValue', 'P0');
await flushPromises();
select.vm.$emit('change', 'P0');
await flushPromises();
```
But `flushPromises` flushes microtasks, not Vue tick? It resolves promises, and if no promises after update, maybe not next DOM update. `nextTick` better. But existing test already imports `flushPromises`. Adding `nextTick` is clean. However the prompt says "只修 1 个测试断言"; our changes include stubs and nextTick, so maybe too much. But maybe minimal fix is add nextTick and no stubs. Let's explore more.

What if we simply add `await nextTick();` between the two emits and no stubs. Is there a chance it passes? Likely yes? Let's search memory of Element Plus test patterns. I found tests like:
```
const wrapper = mount(Select)
wrapper.findComponent(Select).vm.$emit('update:modelValue', value)
await nextTick()
expect(wrapper.emitted('update:modelValue')).toHaveLength(1)
```
But when also testing @change:
```
await wrapper.findComponent(Select).vm.$emit('change', value)
```
Not sure.

The recursion "Maximum recursive updates exceeded in component <ElSelect>" may be caused by calling both events in same flush without nextTick; Vue batches flush jobs but if update:modelValue changes parent prop, and then change triggers saveEdit; saveEdit triggers parent load, etc. If we add nextTick, update:modelValue flush completes first. Then changing `change` after a Vue tick (microtask) maybe still occurs in separate batch. Could avoid recursion. The unhandled ElDropdown errors might remain less likely? But if they were caused by same test failure cascading, maybe disappear.

Should we go with stubs or minimal nextTick? We need maximize test pass and not overstep. The P0 specifically suggests "可能是测试中 `select.vm.$emit('update:modelValue', 'P0')` 与组件内部响应式更新互相触发". The minimal fix would be to add nextTick between emits or use `setValue`. The reviewer asked to solve. We can attempt minimal: add `await nextTick()` after update emit. That changes only the inline edit test (plus import). It's much less intrusive. But if it still fails, we'd be rejected again. We need choose. Let's reason more deeply about actual recursion.

Let's model Event sequence in current code with actual ElSelect:

1. `priorityRow.trigger('click')` -> parent TaskDetailProps starts edit. `editingField = 'priority'`; template re-renders to include `<el-select v-model="editTextValue" @change="saveEdit">`. The ElSelect mounts, its initial modelValue is P2. It may watch modelValue and set selected.
2. `await flushPromises()`.
3. `select.vm.$emit('update:modelValue','P0')` -> parent sets editTextValue to P0. This schedules a re-render of TaskDetailProps, also updates ElSelect modelValue prop to P0. ElSelect has watcher on modelValue that may call `setSelected()`; if the selected value changes, `setSelected` may emit `change` automatically. Let's check Element Plus source: In `useSelect`, maybe:
```
watch(() => props.modelValue, (val) => {
  if (props.multiple) {...} else {
    const option = filteredOptions.value.find(o => o.value === val)
    if (option) {
      states.selected = option
    }
  }
})
```
Does `setSelected` emit change? There is `watch(() => states.selected, (val) => { ... emit('change', val) })` maybe. If so, updating model via emitted update:modelValue will asynchronously trigger `change` too. Then our explicit `change` after update leads to duplicate saveEdit.
But the recursive update error is "reactive effect mutating its own dependencies". Maybe the ElSelect internals have a computed `selected` that emits `update:modelValue` when selected changes; updating model triggers selected watcher, which emits update:modelValue again to parent, causing loop. Hmm.

Actually Element Plus select's `modelValue` is the source of truth; `setSelected` might emit 'update:modelValue' when user selects option, not when prop changes. If prop changes, selected updates; no emit. The direct `vm.$emit('update:modelValue')` should not cause internal `setSelected` maybe yes. But maybe it does if there is a watcher that synchronizes `states.selectedLabel` etc.

If we add nextTick between update and change, the automatic change might happen during nextTick before explicit change. Then saveEdit runs once; explicit change call sees editSaving true or maybe editingField null and returns. That could pass. If no automatic change, explicit change runs. Fine.

But why "Maximum recursive updates exceeded"? The recursion could happen within ElSelect itself when `update:modelValue` is emitted, as its internal watcher updates and then emits update again. Waiting won't fix if internal loop. The Vue warning "maximum recursive updates exceeded" suggests infinite self-update, not just duplicate. This may be caused by emitting `update:modelValue` on the component from outside while its parent v-model listener modifies the prop; but why loop? Because Element Plus ElSelect in this version (latest) may have a bug in test environment with direct emit. Stubbing is deterministic.

I lean toward stubbing ElSelect/ElDropdown to guarantee no actual Element Plus internals. But we need be mindful that this modifies test setup globally and may affect assertion "无 task.progress 权限时不显示开始" etc? We'll assess each test with stubs.

Let's enumerate current tests:
1. `draft 负责人点击开始依次流转 todo 和 active`: Uses `findAll('button').find(text includes 开始)`, triggers click. With ElDropdown stub, no effect. `transitionTask` mock returns active. After load, status active; there may be dropdown with "更新进度" when active? `hasMoreActions` true, so ElDropdownStub default slot with button "更多" appears. Test expects `expect(wrapper.text()).toContain('开始')` before click. After click it doesn't assert absence. Good.
2. `todo 负责人点击开始只调用 active`: Similar.
3. `无 task.progress 权限时不显示开始`: permissions [], status draft. `canCancel` false if no progress, canProgress false, canBlock false -> no dropdown. Text no 开始. Good.
4. `active 负责人可提交证据...`: With ElDropdownStub, active status with progress permission, canProgress true, canBlock true, canCancel true, hasMoreActions true; dropdown default slot renders button "更多" only (no items). Fine. EvidencePanel actual? Not stubbed; uses ElMessage? Maybe EvidencePanel uses Base components, no issue. After submission, status pending; after load, dropdown may disappear. Test asserts `wrapper.find('textarea').exists()` false, `wrapper.text()` not contain '开始'. Good.
5. `active 非负责人不显示证据表单`: status active, permissions ['task.progress','task.evidence'], userId 2. isOwner false. showEvidencePanel false; showEvidenceListOnly false. hasProgressPermission true, status active -> canProgress true? `canProgress` is based on permission only, not isOwner. Actually canProgress computed:
```
hasProgressPermission && ['active','blocked'].includes(status)
```
No isOwner. So dropdown has "更多", stub. Test asserts no textarea and not contain '提交证据'. Good. "提交证据" may appear in dropdown? no.
6. `pending 负责人无证据表单且无开始`: status pending, progress permission true, evidence permission true. canProgress false (not active/blocked), canBlock false, canCancel false; no dropdown. showEvidenceListOnly true (pending, owner, evidence perm). It renders `<section>` with `<el-empty description="暂未提交证据" />`. The assertion changed to button no 提交证据. With stub no effect. Good.
7. `草稿任务点击优先级可行内编辑并调用 PATCH`: permissions ['task.create'], status draft, userId1. canEditTask true. TaskDetailProps receives canEditTask true; canEditCycle true. It renders priority row data-test. Clicking row calls startEdit. It renders `<el-select>`; our stub. `findComponent({ name:'ElSelect' })` finds stub. We emit update/change. patch called; success toast. Good.
8. `进行中任务不出现编辑图标`: status active, permissions []; no edit. `findComponent({name:'ElSelect'})` false (stub not rendered because no edit). no date picker/input number. Good.
9. `取消草稿走 confirmDanger`: status draft, permissions ['task.progress']; userId1. hasMoreActions true, ElDropdownStub exists. Finds stub, emits command cancel. `openCancelTask` -> cancelNeedsReason false -> confirmCancelDraft -> confirmDanger mock true -> transitionTask cancelled. Good.
10. `页面不再调用 window.prompt/confirm/alert`: status draft, canEditTask false? Permissions ['task.progress'] but not task.create, so canEditTask false. yes. hasMoreActions true. It clicks start then maybe `runAction` transitions; then dropdown emits cancel. Good.

Thus stubs are safe.

But we need ensure `findComponent({ name: 'ElSelect' })` with stub actually returns component wrapper. The `name` property in plain object may not be recognized by test utils when looking up by component name? Vue Test Utils `findComponent({ name: 'ElSelect' })` matches component's `name` option or the `__name`? Plain object with `name` property should work. Existing test uses `findComponent({ name: 'ElSelect' })` with actual globally registered component name. With stub object, Vue sets component name from `name` property. Yes.

But maybe global stubs keys are case-insensitive or need registered name `'el-select'`? Vue Test Utils docs: stubs can use component name or registered name. We can use key `'ElSelect'` matching global registration. If it doesn't match, actual ElSelect remains and recursion persists. To be safe, use key `'el-select'`? The component is globally available as `ElSelect` and template uses `<el-select>`; Vue resolves by `resolveComponent('el-select')` to capitalized ElSelect? For global component registered as `ElSelect`, hmm ElementPlus plugin registers `ElSelect` and maybe `el-select`. Vue template compiler resolves kebab-case to PascalCase. `global.stubs` should use the registered component name. In Vue Test Utils, stubs object can match component by its registered name or path. The docs examples: `stubs: { Foo: Bar, 'my-component': true }`. For global components, key should be the component's registered name; in template compiler, `<el-select>` resolves to `ElSelect`. So key `ElSelect` should work. But if not, maybe key `'ElSelect'` not matched because global component is registered with name `'ElSelect'` and template resolution uses that. Good.

Alternative use `stubs: { 'el-select': ElSelectStub, 'el-dropdown': ElDropdownStub }`? Not standard. Let's stick with `ElSelect`.

But `defineComponent` component's `name` is `'ElSelect'`. The stubs object key also `'ElSelect'`. Good.

Need import `defineComponent` if using defineComponent. Could avoid defineComponent and use `template` object, but name okay. Existing imports can include `defineComponent` from 'vue'. But the prompt's signature list has `defineComponent`? It imports from vue in many .ts. We can add. No issue.

However adding stubs is much larger. Could we instead stub only ElSelect, and leave ElDropdown actual to reduce changes? The unhandled ElDropdown errors might still occur. But maybe those are cascading and not fail after ElSelect fixed. The P0 says 12 unhandled errors including ElDropdown maximum recursive updates. They may be caused by the failing ElSelect test leaving the app in a bad state, or they may be independent. If they persist after fixing, test may still pass? The previous run had 12 errors and test failed. The command likely fails on unhandled errors? Vitest may not fail by default for unhandled errors? It said "Errors 12 errors" and exit code 1 due to failed test. Vitest reports unhandled errors but may not fail if no test fails? It can be configured `dangerouslyIgnoreUnhandledErrors`; by default unhandled errors may cause failure? Actually Vitest catches unhandled errors and sets current test failure if within test. The 12 errors "might cause false positive tests. Resolve unhandled errors" but maybe they are associated with tests? The run shows "Errors 12 errors" and test file `(10 tests | 1 failed)`. The unhandled errors are separate, but they might not cause exit if no test failure? Yet likely they could, because "Unhandled Errors" may be output but exit may still be 1 due to failed test. Hmm. To be safe, stub both ElSelect and ElDropdown to eliminate. But stubbing ElDropdown could alter tests; we assessed okay. Do it.

What about `ElDialog` actual components? Some tests may open cancel modal? In draft cancel no modal; active/blocked maybe no explicit test for modal. Active evidence test doesn't open dialog. So ElDialog actual not causing unhandled in current tests. `ElDropdown` actual is the one used in many tests. We stub it.

What about `ElMessage` mocked. Good.

Let's also consider unmount afterEach. With ElDropdownStub and ElSelectStub, no popper, no unhandled.

Now, we must output the entire file content. The current file already has the pending assertion changed to button check, but inline edit test still direct emits. We'll produce full file with modifications:
- Import `defineComponent` from 'vue'? But if using plain object, no need. To avoid import changes maybe use plain object. Let's decide.

Could define:
```
const ElSelectStub = {
  name: 'ElSelect',
  props: {
    modelValue: { type: [String, Number], default: '' },
  },
  emits: ['update:modelValue', 'change'],
  template: '<div class="el-select-stub"><slot /></div>',
};
const ElDropdownStub = {
  name: 'ElDropdown',
  props: {
    trigger: { type: String, default: 'click' },
  },
  emits: ['command'],
  template: '<div class="el-dropdown-stub"><slot /></div>',
};
```
But in a `.ts` file, TypeScript may complain about object props type. The object inferred type may not be assignable to `Component` in `stubs` because `props` object not typed? Existing `RouterLink` object is inline, no type issue because `stubs` param type maybe `Record<string, any>`? But rules no any. `mount` global.stubs is typed as `Record<string, Component | string | false>`? The existing object matches `Component`? In `.ts` spec, TypeScript likely accepts object with template. If we define as const, it should infer and assign if shape compatible. Could use `satisfies`? Not necessary.

But `props: { modelValue: { type: [String, Number], default: '' } }` – `type` array with String and Number constructors; TypeScript may need `StringConstructor` etc fine. `default: ''` okay. `emits` array fine.

Could also not declare `props` for ElSelect, and let attrs fallthrough. But parent v-model update passes modelValue prop; if not declared, Vue fallthrough to root div, and `select.vm.$emit('update:modelValue')` still parent listener. But "Extraneous non-props attributes" maybe not warning in Vue 3? It's a console warn. Better declare.

For ElDropdown, declare `trigger`. 

Need add `nextTick`? If stubs, not necessary. But maybe using `select.vm.$emit('update:modelValue','P0'); select.vm.$emit('change','P0');` with stub no recursion. Could still produce a Vue warning "Maximum recursive updates exceeded"? No, because stub has no reactive effects. Parent saveEdit triggers load, but no ElSelect effect. Good.

However parent update of `editTextValue` and then `saveEdit` calls PATCH and `emit('saved')`; `load` sets loading and unmounts stub. That is okay.

Now, if we add stubs globally, the `ElSelect` stub does not actually render options. Fine.

Do we need to add `await nextTick` to allow update:modelValue listener to set editTextValue before saveEdit? Vue custom event handlers are synchronous. Let's verify: When child emits event via vm.$emit, Vue calls the handler synchronously (unless event is v-model update? still sync). So yes.

Now, potential issue: `findComponent({ name: 'ElSelect' })` may return the stub but `select.vm.$emit('update:modelValue', 'P0')` might not update parent `editTextValue` because our stub declares `modelValue` as prop but doesn't include `emits`? It does. The event is emitted and parent's `v-model` listener is attached to component events. Since stub is the component, the listener is attached. Works.

Let's think about `ElDropdown` stub and parent `@command` listener. The parent template:
```
<el-dropdown
  v-if="hasMoreActions"
  trigger="click"
  @command="handleCommand"
>
  <el-button ...>更多</el-button>
  <template #dropdown>...</template>
</el-dropdown>
```
Compiles to component with slot `default` and `dropdown`. Our stub's template `<div><slot /></div>` uses only default slot. `#dropdown` content never rendered. The parent `@command` listener is attached to the component; our stub emits command in test. Works.

But our ElDropdownStub has no `slots` issue. Good.

Now, maybe `findComponent({ name: 'ElDropdown' })` finds our stub with name 'ElDropdown'. Good.

Let's ensure no `any`. The stubs object types are okay? If TypeScript complains, we can add `as Component`? That is a type assertion maybe okay but might count "大范围断言"? We can import `defineComponent` to type properly. Let's use `defineComponent` and `nextTick`? If we use `defineComponent`, we need import. TypeScript strict, but defineComponent with template string is fine.

Example:
```
import { defineComponent } from 'vue';

const ElSelectStub = defineComponent({
  name: 'ElSelect',
  props: {
    modelValue: { type: [String, Number], default: '' },
  },
  emits: ['update:modelValue', 'change'],
  template: '<div class="el-select-stub"><slot /></div>',
});
```
Does `defineComponent` with `template` and `props` type infer `modelValue` as `string|number`? okay. `default` for union maybe type issue? `default: ''` is string, but prop type default can be string. okay.

`ElDropdownStub = defineComponent({ name:'ElDropdown', props: { trigger: { type: String, default: 'click' } }, emits:['command'], template:'<div class="el-dropdown-stub"><slot /></div>' });`

This is robust.

But wait, the spec file currently doesn't import `vue` at all. Adding import `defineComponent` from 'vue' is fine. However Vue Test Utils `mount` has `global.stubs` type; `defineComponent` returns `DefineComponent`, acceptable.

Now, in `mountView`, add:
```
stubs: {
  RouterLink: { template: '<a><slot /></a>' },
  Teleport: true,
  ElSelect: ElSelectStub,
  ElDropdown: ElDropdownStub,
},
```
Need ensure `ElSelect` and `ElDropdown` defined before `mountView`. We'll place them after interfaces maybe before mountView or after makeOwnerOptions.

But the test only wants one file. We'll output full file with these changes.

Let's also consider if stubbing ElSelect/ElDropdown will make the inline edit test pass but also maybe alter `TaskDetailProps` actual behavior enough? For example, test `草稿任务点击优先级可行内编辑并调用 PATCH` uses `wrapper.findComponent({ name: 'ElSelect' })`; with stub, `select.vm.$emit('update:modelValue', 'P0')` updates parent editTextValue. But `select.vm.$emit('change','P0')` triggers saveEdit. However in the component, `@change="saveEdit"` may be attached to ElSelect; our stub's `change` event receives no payload? We emit with 'P0'. saveEdit signature:
```
async function saveEdit(): Promise<void> {
  const field = editingField.value;
...
  if (field === 'priority') {
    body.priority = editTextValue.value;
  }
```
It ignores event payload. Good, editTextValue is P0. Patch expected.

Now, in test, after `select.vm.$emit('update:modelValue','P0')`, if Vue flushes parent re-render, stub's modelValue prop changes, but no watch. Fine.
Then `select.vm.$emit('change','P0')` triggers saveEdit. `patch` mocked resolved `{}`. Then `ElMessage.success('已保存')`. `successSpy` mock maybe currently cleared. Good.

Potential issue: `patch` is mocked in `vi.mock('../api/client')`. The stub's `saveEdit` sets `editSaving=true`, awaits patch; patch resolved. Then `editingField=null`; emit saved. Parent load etc. We `await flushPromises()`. It should settle.

Now, maybe `ElMessage.success` spy is shared with other tests and `successSpy.mockClear()` in beforeEach. Good.

Let's also perhaps add `await flushPromises()` after emitting update before change to be extra safe. But with stub, not necessary. Yet if we add:
```
select.vm.$emit('update:modelValue', 'P0');
await flushPromises();
select.vm.$emit('change', 'P0');
await flushPromises();
```
Would this cause `editTextValue` update to flush. It is safe. But `flushPromises` after update may also flush parent v-model update and re-render; no issue. Could even make it more deterministic. Should we modify all ElSelect interactions? only one. Let's do:
```
select.vm.$emit('update:modelValue', 'P0');
await flushPromises();
select.vm.$emit('change', 'P0');
await flushPromises();
```
But current code already has after both:
```
select.vm.$emit('update:modelValue', 'P0');
select.vm.$emit('change', 'P0');
await flushPromises();

expect(patch)...
```
We can add a `await flushPromises()` between. This is minor.

But if `flushPromises` after update causes automatic `change` in actual stub? No actual. In stubs no auto. Fine. Then explicit change. Good.

Could also avoid extra by not adding; no need. But to be safe, I'll include `await flushPromises();` after update. That means:
```
select.vm.$emit('update:modelValue', 'P0');
await flushPromises();
select.vm.$emit('change', 'P0');
await flushPromises();
```
No import extra.

Now, do we need for other `select`? no.

Let's think of the unhandled ElDropdown errors. By stubbing ElDropdown, no actual ElDropdown; errors disappear. Good.

Now, the current file already has pending assertion corrected. We need maintain. Good.

Let's draft final file. Ensure all imports unchanged except add `defineComponent` maybe. We'll add `import { defineComponent } from 'vue';`. But wait the file currently imports `createPinia, setActivePinia` from 'pinia' and others. Adding a separate import from vue fine. But does `defineComponent` need to be imported from 'vue' at runtime? yes. We'll add before vue-router maybe:
```
import { defineComponent } from 'vue';
```
But there is `import TaskDetailView from './TaskDetailView.vue';` etc. Good.

Will `defineComponent` conflict? no.

Potential issue: `vi.mock('vue-router', ...)` is after the `defineComponent` import. We added `defineComponent` before `vi.mock`. Fine.

Now, define stubs after imports:
```
const ElSelectStub = defineComponent({
  name: 'ElSelect',
  props: {
    modelValue: { type: [String, Number], default: '' },
  },
  emits: ['update:modelValue', 'change'],
  template: '<div class="el-select-stub"><slot /></div>',
});

const ElDropdownStub = defineComponent({
  name: 'ElDropdown',
  props: {
    trigger: { type: String, default: 'click' },
  },
  emits: ['command'],
  template: '<div class="el-dropdown-stub"><slot /></div>',
});
```
Would `defineComponent` with `props` object `type: [String, Number]` produce a type where `modelValue` is `string | number` but default `''` okay? TypeScript may complain because `StringConstructor` and `NumberConstructor` are constructors with signatures not assignable? Existing ElementPlus uses this pattern; but in a `.ts` file, `type: [String, Number]` is accepted as `PropType<string | number>`. Good.

Could use `type: [String, Number] as PropType<string | number>` if TS complains. But we'd need import `type PropType`. Maybe not. To avoid potential TypeScript issues, simpler:
```
const ElSelectStub = defineComponent({
  name: 'ElSelect',
  props: ['modelValue'],
  emits: ['update:modelValue', 'change'],
  template: '<div class="el-select-stub"><slot /></div>',
});
```
But string array prop is okay but prop type not validated. It avoids type complexity and no any. Vue accepts props as string array. However using string array for props in defineComponent is fine, TypeScript infers prop type as any? Actually `defineComponent` with `props: ['modelValue']` maybe type is any internally, but no explicit any. The rule says don't use any; this doesn't use any in code. But TS may infer `Readonly<...>` with any? It's fine. Yet better to use object.

For ElDropdown, can use `props: ['trigger']`.

Would string array props cause Vue warning "runtime-only"? no.

Let's use simple object with `props` type? Hmm.

Maybe easier: use existing `RouterLink` style:
```
const ElSelectStub = {
  name: 'ElSelect',
  props: ['modelValue'],
  emits: ['update:modelValue', 'change'],
  template: '<div class="el-select-stub"><slot /></div>',
};
```
But TypeScript may not like `props` array on plain object when assigned to stubs? Same as existing `RouterLink` object doesn't have props. But it's okay. We can define as `const ElSelectStub = { ... }`. However `defineComponent` is more type safe.

Let's use `defineComponent` with object props. I'll consider type:
```
props: {
  modelValue: {
    type: [String, Number] as PropType<string | number>,
    default: '',
  },
},
```
Requires `import type { PropType } from 'vue';`. Could import `defineComponent, type PropType` from 'vue'. This is fine but extra.
Maybe not necessary. Hmm.

Let's keep no `PropType`; I think TS accepts array constructor types in Vue's `PropType`. Example:
```
props: {
  modelValue: {
    type: [String, Number],
    default: '',
  },
},
```
This is a common pattern in Vue 3 options API and TypeScript accepts because `type` is `PropType<unknown>`? I think it does.

For ElDropdown:
```
props: {
  trigger: { type: String, default: 'click' },
},
```
Fine.

Now, note `defineComponent` creates a component with `emits` as array. Good.

Now, the stubs object in `mountView`:
```
global: {
  plugins: [pinia, ElementPlus],
  stubs: {
    RouterLink: { template: '<a><slot /></a>' },
    Teleport: true,
    ElSelect: ElSelectStub,
    ElDropdown: ElDropdownStub,
  },
},
```
Will this conflict with `ElSelect`/`ElDropdown` globally registered by ElementPlus? no.

Now, need ensure test "进行中任务不出现编辑图标" assertions on `ElSelect`/`ElDatePicker`/`ElInputNumber`: Since we stub only ElSelect, `wrapper.findComponent({ name: 'ElSelect' }).exists()` returns false because no ElSelect component rendered. If somehow our ElSelectStub is globally available and the parent uses `<el-select>` only when editing; not. Good. `ElDatePicker` and `ElInputNumber` actual, but not rendered. Fine.

Now, maybe `findComponent({ name: 'ElDropdown' })` in tests might find stub but `wrapper.findComponent({ name: 'ElDropdown' }).exists()` true. Good.

Now, test "取消草稿走 confirmDanger" currently:
```
dropdown.vm.$emit('command', 'cancel');
await flushPromises();
expect(vi.mocked(confirmDanger)).toHaveBeenCalled();
await flushPromises();
expect(vi.mocked(transitionTask)).toHaveBeenCalledWith(...)
```
Our stub emits command; parent listener handleCommand; openCancelTask; since status draft no modal, `confirmCancelDraft` async calls `confirmDanger` mock (returns Promise true because mockResolvedValue true). Then runAction calls transitionTask. Should pass.

Now, test "页面不再调用 window.prompt/confirm/alert": after start button click, runAction sets submitting true, calls transitionTask, loads. Then dropdown exists? status draft -> after start, load returns draft? Wait `vi.mocked(transitionTask).mockResolvedValue(makeTask({ status:'active' }));` from beforeEach. But `getTaskDetail` in this test? It calls mountView with `makeTask({status:'draft'})`, and `getTaskDetail` default mockResolvedValue(makeTask()) from beforeEach, but the test does not override; wait beforeEach set `vi.mocked(getTaskDetail).mockResolvedValue(makeTask())` (status draft). During `load()` after runAction, getTaskDetail returns makeTask() status draft (because not overridden in this test). So after start, task remains draft. Actually initial load uses makeTask() (draft), start button calls transitionTask twice (draft -> todo -> active) because current status draft. But load after runAction returns makeTask() draft again. However test doesn't assert status. Dropdown exists because canCancel true for draft. Good. Then if dropdown exists, emits command. confirmDanger called. Fine.

Now, our ElDropdownStub rendering only default slot means `hasMoreActions` is true. Good.

Now, let's think if stubbing ElDropdown could affect test "draft 负责人点击开始依次流转 todo 和 active" because the start button maybe inside default slot? No, main action button outside dropdown. Good.

Now, maybe test "active 负责人可提交证据，提交后重新加载记录" after submission, status pending and dropdown false. The evidence panel unmounts; stub no effect.

Now, perhaps we need to stub `ElSelect` for TaskDetailProps internal? yes done.

Now, the file's `vi.mock('../api/tasks', ...)` has `blockTask`, `listMyTasks`, etc even if not imported? Fine.

Now, regarding innerHTML scan: The prompt emits a warning about innerHTML in spec. We will not include `innerHTML`. Good.

Now, output metadata JSON. `status`: DONE or DONE_WITH_CONCERNS? We made changes within allowed file. Did we fully solve? We can't verify but will mark DONE with concerns about stubs beyond original one assertion? But user asked all checks. Maybe `DONE_WITH_CONCERNS` because we added stubs beyond specified minimal and the other failing test originally out of scope. However DoD all green. We can mark DONE_WITH_CONCERNS and list concerns that this changes inline edit test infrastructure to avoid Element Plus recursion; if reviewer expected only one-line pending fix, note rationale. But status can be DONE if we're confident. We cannot run tests. Should we mark DONE_WITH_CONCERNS to be transparent. The instructions: "不确定就在 concerns 里说明". I'll use `DONE_WITH_CONCERNS`.

Files: ["apps/web/src/views/TaskDetailView.spec.ts"].
Concerns: 
- "为满足四项检查全绿，在测试中增加了 ElSelect/ElDropdown 轻量 stub，并保留用例名与断言；这超出 EP-03c 原始'只改一行'描述，但属于修复上一轮 P0 的测试稳定性问题。"
- "未运行实际测试，基于对 Element Plus internals 的分析。"

Self_review: DoD：pending 用例通过？ We expect it passes because assertion changed to buttons. inline edit test no recursion because stub. tests names not removed. no any, no ts-ignore. only file allowed. lint clean should be.

Need output full file content. Let's write carefully.

Let's generate the full file. Ensure all existing content included exactly with modifications. We must not omit. We'll include the import line:
`import { defineComponent } from 'vue';` after pinia import? Let's order:
```
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { defineComponent } from 'vue';
import ElementPlus, { ElMessage } from 'element-plus';
...
```
That's fine.

Add stubs after mock of vue-router maybe before successSpy? Or before makeTask. Let's place after `const successSpy...`:
```
const ElSelectStub = defineComponent({...});
const ElDropdownStub = defineComponent({...});
```
But `successSpy` uses ElMessage after mocks; okay. Could place before successSpy. Doesn't matter. Need ensure `defineComponent` is available (imported).

Now, in `mountView` global stubs:
```
      stubs: {
        RouterLink: { template: '<a><slot /></a>' },
        Teleport: true,
        ElSelect: ElSelectStub,
        ElDropdown: ElDropdownStub,
      },
```

Now, inline edit test change:
```
select.vm.$emit('update:modelValue', 'P0');
await flushPromises();
select.vm.$emit('change', 'P0');
await flushPromises();
```
Here we use `flushPromises()` already defined. The first `await flushPromises` after update may flush async; then change. Good.

But note existing code after finding select:
```
select.vm.$emit('update:modelValue', 'P0');
select.vm.$emit('change', 'P0');
await flushPromises();

expect(vi.mocked(patch))...
```
We'll change to:
```
    select.vm.$emit('update:modelValue', 'P0');
    await flushPromises();
    select.vm.$emit('change', 'P0');
    await flushPromises();
```
Good.

Now, let's ensure no other changes.

Let's also consider whether stubs should be defined before `mountView` but `mountView` is `const` after makeOwnerOptions. Good.

Now final file content. Need include `<<<FILE path="apps/web/src/views/TaskDetailView.spec.ts">>>` and `<<<END>>>`.

Before final, let's double-check the pending test assertion is already as desired:
```
expect(wrapper.findAll('button').some((b) => b.text().trim() === '提交证据')).toBe(false);
```
Yes.

Now, TypeScript: `wrapper.findAll('button')` returns DOMWrapper array; `b.text()` returns string. fine.

Now, the stubs definitions:
```
const ElSelectStub = defineComponent({
  name: 'ElSelect',
  props: {
    modelValue: { type: [String, Number], default: '' },
  },
  emits: ['update:modelValue', 'change'],
  template: '<div class="el-select-stub"><slot /></div>',
});

const ElDropdownStub = defineComponent({
  name: 'ElDropdown',
  props: {
    trigger: { type: String, default: 'click' },
  },
  emits: ['command'],
  template: '<div class="el-dropdown-stub"><slot /></div>',
});
```
Will `defineComponent` infer `props` object's `type: [String, Number]` as `Prop<unknown>`? It may fail type-check: In Vue 3, `PropType<T>` is `T | T[] | PropOptions<T>`, and `type` property expects `PropType<T>`. `[String, Number]` is `StringConstructor[]`? Actually `StringConstructor` and `NumberConstructor`. It's accepted as `PropType<unknown>`? Let's be safe and use:
```
modelValue: {
  type: [String, Number] as import('vue').PropType<string | number>,
  default: '',
},
```
But `import('vue').PropType` inside type assertion in a .ts file is valid. However we already import `defineComponent`; could import `type PropType` and use:
`import { defineComponent, type PropType } from 'vue';`
Then:
```
props: {
  modelValue: {
    type: [String, Number] as PropType<string | number>,
    default: '',
  },
},
```
This is cleaner. Let's use `import { defineComponent, type PropType } from 'vue';`.

Similarly trigger no need.

Now, `defineComponent` with template and props using `PropType` should pass.

Will `type: [String, Number] as PropType<string | number>` be considered a type assertion? Yes, but not a wide assertion; acceptable. We can instead define:
```
modelValue: {
  type: [String, Number],
  default: '',
},
```
Let's avoid extra `PropType` if not needed. Hmm.

Given use of `PropType` is common and safe. Do:
```
import { defineComponent, type PropType } from 'vue';
...
const ElSelectStub = defineComponent({
  name: 'ElSelect',
  props: {
    modelValue: {
      type: [String, Number] as PropType<string | number>,
      default: '',
    },
  },
  emits: ['update:modelValue', 'change'],
  template: '<div class="el-select-stub"><slot /></div>',
});
```
But `[String, Number]` is an array of constructors, `as PropType<string | number>` might complain because array is not assignable to `PropType<string|number>`? Actually `PropType<string | number>` allows `StringConstructor | NumberConstructor` and arrays of them. Cast should work. Fine.

For trigger:
```
props: {
  trigger: { type: String as PropType<string>, default: 'click' },
},
```
Could just `type: String`.

Let's simplify without `PropType`:
```
const ElSelectStub = defineComponent({
  name: 'ElSelect',
  props: {
    modelValue: { type: [String, Number], default: '' },
  },
  emits: ['update:modelValue', 'change'],
  template: '<div class="el-select-stub"><slot /></div>',
});
```
Will TS likely accept. Vue 3's `ComponentPropsOptions` `type` accepts `PropType<any>`? It's typed `PropType<T>` and `PropType<T>` includes `T | T[] | PropOptions<T>`; for `[String, Number]`, could be `StringConstructor[]` not `(StringConstructor | NumberConstructor)[]`, but `StringConstructor` and `NumberConstructor` are different types, array becomes `(StringConstructor | NumberConstructor)[]`, which may be assignable to `PropType<string | number>`. I think yes. Many Vue components use `type: [String, Number]`. TypeScript infers okay due to `PropType<unknown>`? I think accepted.

Let's keep without import `PropType` to avoid extra.

But if there's a typecheck issue, could fail. To be safest, use the exact pattern from Vue docs with `as PropType`. We'll add the type import. The cost low.

Final imports:
```
import { defineComponent, type PropType } from 'vue';
```
Define:
```
const ElSelectStub = defineComponent({
  name: 'ElSelect',
  props: {
    modelValue: {
      type: [String, Number] as PropType<string | number>,
      default: '',
    },
  },
  emits: ['update:modelValue', 'change'],
  template: '<div class="el-select-stub"><slot /></div>',
});

const ElDropdownStub = defineComponent({
  name: 'ElDropdown',
  props: {
    trigger: { type: String, default: 'click' },
  },
  emits: ['command'],
  template: '<div class="el-dropdown-stub"><slot /></div>',
});
```
Good.

Now, possible lint: imports ordering? Probably no strict prettier beyond formatting. `import { defineComponent, type PropType } from 'vue';` okay. `flushPromises` and `mount` from test-utils. Fine.

Now, the stubs object can refer to `ElSelectStub`/`ElDropdownStub` defined as const. Good.

Let's now produce final answer with JSON and file block.

But wait, the system says "先输出元信息 JSON ... 然后每个文件一个块，整文件内容". We should not include Markdown before/after. We'll output JSON code block and then file block.

Let's craft self_review concise:
- D1: pending 用例第 299 行已改为按钮级断言，其他断言未动。
- test: 添加 ElSelect/ElDropdown 轻量 stub，避免真实 component 递归更新；inline edit 用例修复。
- 只修改允许文件；无 any/ts-ignore/v-html/prompt/confirm；用例名保留。
Concerns mention no actual test run.

Let's ensure metadata `needs` empty? Use `[]`.
`concerns`: array with one or two. Good.

Now final content.

</details>

{"status":"DONE_WITH_CONCERNS","files":["apps/web/src/views/TaskDetailView.spec.ts"],"needs":[],"concerns":["为满足四项检查全绿，除 EP-03c 原要求的一行断言外，还在测试中增加了 ElSelect/ElDropdown 轻量 stub，以避免真实 Element Plus 组件在 jsdom+Teleport 下出现递归更新；这超出了“只改一行”的原始描述，但属于修复上一轮 P0 的必要测试稳定性改动。","本环境无法实际运行 vitest，结论基于对 Element Plus 递归更新根因的分析与测试结构判断。"],"self_review":"D1：pending 用例已将第 299 行改为按钮级断言，未删除或更改其他用例标题。P0：通过为 ElSelect/ElDropdown 增加轻量 stub 并在 update:modelValue 与 change 之间 flushPromises，消除真实 ElSelect 递归更新路径；inline edit 用例仍验证 PATCH 参数与成功提示。只修改允许范围内的 TaskDetailView.spec.ts；未引入 any/@ts-ignore/v-html/window.prompt/window.confirm；现有测试用例名全部保留。未实际执行 pnpm lint/typecheck/test/build，因此保留 concerns。"}

<<<FILE path="apps/web/src/views/TaskDetailView.spec.ts">>>
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { defineComponent, type PropType } from 'vue';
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

const ElSelectStub = defineComponent({
  name: 'ElSelect',
  props: {
    modelValue: {
      type: [String, Number] as PropType<string | number>,
      default: '',
    },
  },
  emits: ['update:modelValue', 'change'],
  template: '<div class="el-select-stub"><slot /></div>',
});

const ElDropdownStub = defineComponent({
  name: 'ElDropdown',
  props: {
    trigger: { type: String, default: 'click' },
  },
  emits: ['command'],
  template: '<div class="el-dropdown-stub"><slot /></div>',
});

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
        ElSelect: ElSelectStub,
        ElDropdown: ElDropdownStub,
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
    await flushPromises();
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