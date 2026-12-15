# FIX-UI-01 第 0 轮 frontend 原始回复（2026-12-16 00:11:23 北京时间）

<details><summary>思考过程</summary>

We need modify files within allowed scope according to spec. Need inspect existing files. We have files. Need produce exact modified content.

Task:
1 SupportNewView: required errors initially hidden until submit attempted. Existing computed requiredErrors always computed. Need introduce attempted/submitted flag. Probably ref submitAttempted = false. computed displayed errors maybe requiredErrors but only when show. Current template v-if="requiredErrors.xxx". Need change requiredErrors to computed return '' unless submitAttempted. Also expectedAtError should keep existing behavior? "期望时间不能早于今天" keep existing behavior, but currently computed expectedAtError shows when expected_at nonempty and earlier. It would show initially if date empty? no. If user filled date early before submit, shows immediately (existing behavior). Keep.

The submit button disabled based on hasErrors. We need ensure hasErrors still computed based on underlying requiredErrors even if not displayed? currently hasErrors computed Object.values(requiredErrors.value).some... If requiredErrors now suppressed to empty when not attempted, hasErrors would false, enabling button after unchanged blank. Existing behavior keep submit button disabled when required not filled. Spec says "提交按钮在必填未填完时保持禁用的现有行为可以保留." So we need separate computed underlying required messages for validation vs visible errors. Let's create rawRequiredErrors computed. visibleRequiredErrors computed returns rawRequiredErrors when submitAttempted else all empty. hasErrors uses rawRequiredErrors. Template uses visibleRequiredErrors. Or simpler: requiredErrors always actual, but add submitted ref and template uses v-if="submitted && requiredErrors.customer". But initial test checks wrapper.text() not contain "该字段为必填项". But hasErrors still sees errors. We can keep requiredErrors as actual computed, add attempted ref. Template v-if="attempted && requiredErrors.customer", etc. Submit sets attempted = true before validate. Since button disabled when hasErrors, user cannot click submit? Wait existing button has :disabled="hasErrors". If hasErrors true, button disabled so cannot click to set attempted. DoD: "提交按钮在必填未填完时保持禁用的现有行为可以保留." Spec says user click submit after fields empty? But if disabled, cannot. However they mention "用户点「提交」后，如果有必填为空，才显示". But if button disabled due to empty, cannot click. Existing test assertion "必填为空时禁用并提示" maybe we change to "初始不包含...并且提交按钮禁用；如需验证提示，可在触发提交后断言出现." But how to trigger submit if disabled? Test can set a field and still missing another? Button still disabled. Could directly call vm submit? But spec says maybe we can trigger by making submit button enabled? Actually current hasErrors disables; perhaps we should remove disabled? Wait spec says can keep disabled behavior. To trigger submit with missing required, if button disabled, not possible. But test can invoke submit method via wrapper.vm? They want "如需验证提示，可在触发提交后断言出现". Could set button not disabled? Hmm.

Maybe better design: don't disable submit button based on client-side required errors. Let user click, then show errors; after validation fail no API. But spec says existing disable behavior "可以保留" means optional. Could change to not disable? Then button enabled initially, click shows errors. But existing test expects disabled initially. New spec says "把它改成：初始不包含...并且提交按钮禁用；如需验证提示，可在触发提交后断言出现." They explicitly want submit button disabled initial. How to trigger submit? Could fill all except one? Still disabled. Could directly call wrapper.vm.submit() in test? But they said may trigger via vm. But more appropriate: keep button disabled, update test to only assert no errors and disabled; no need verify after submit. However DoD D1 says "提交后才显示". Need test can verify by filling all except maybe expected_at? disabled. Could use vm submit. But form submit event? We can keep the disabled button no issue, and test via `submitButton(wrapper).trigger('submit')`? Actually form @submit.prevent="submit" but button type? submit button has native-type="button" @click="submit". So click disabled does nothing. Could test direct call `(wrapper.vm as any).submit()` but avoid any. Could expose? Not necessary, we can write test to fill all required except maybe one then button disabled, then call `wrapper.vm.submit()`? It is accessible via wrapper.vm? In Vue test utils, wrapper.vm type is component instance, script setup methods are exposed? In script setup, defined functions are not exposed in template only? Actually script setup top-level bindings are exposed to template, and `wrapper.vm` can access them? In `defineExpose`? No, by default script setup is closed, wrapper.vm might not include internal functions. Current test uses `wrapper.vm as unknown as SupportNewVm` and sets form property? They can set form because reactive is returned from setup? In script setup, return statement? Actually script setup compiles properties to render context, but for `wrapper.vm`, it might have `form`? They cast and set `vm.form.expected_at`. It may exist? In Vue 3 script setup, top-level bindings are exposed to component proxy. So likely accessible.

Could test call `(wrapper.vm as unknown as { submit: () => Promise<void> }).submit()` however private? But not forbidden if typed. Alternative use `.trigger('submit')` on form? The form's submit event is bound to submit handler but native form submit event, button has type button, can call `wrapper.find('form').trigger('submit')`. That invokes @submit directly regardless disabled. Good, no need vm. So test can fill nothing, assert no required errors, button disabled; then `await wrapper.find('form').trigger('submit');` expect errors. But submit function checks `if (!canCreate.value || submitting.value) return; if (!validate()) return;` and sets attempted before validate. So after form submit, attempted true and errors show. Good. We'll modify test accordingly.

Need update SupportNewView:
- Add `const attempted = ref(false);` maybe `submitAttempted`.
- Keep `requiredErrors` computed actual.
- Add `visibleRequiredErrors` or simply in template use `submitAttempted && requiredErrors.customer`. Current template has v-if for each. Could change all to `v-if="submitAttempted && requiredErrors.customer"`. But expectedAtError not gate by attempted; can leave v-else-if before submit attempt for early date. But if expectedAt not empty early, shows. Existing. For expected_at required error, v-if submitAttempted && requiredErrors.expected_at; v-else-if="expectedAtError" works. Good.
- In submit, set `submitAttempted.value = true;` before validate, perhaps after can/guard. If !validate returns. So:
async function submit() {
  if (!canCreate.value || submitting.value) return;
  submitAttempted.value = true;
  if (!validate()) return;
  submitting...
}
But if validate false from actual required errors, returned. Good.
- Maybe when user fills field, error disappears because v-if attempted && requiredErrors.field, requiredErrors recomputes empty. Good.
- No need visible computed.

Need ensure `hasErrors` still uses requiredErrors actual. Good.

2. Settings confirm to confirmDanger.
Need import confirmDanger from '../../utils/confirm'? Path depends file:
UsersView: apps/web/src/views/settings/UsersView.vue. Relative to views/settings: `../../utils/confirm` yes.
RolesView same `../../utils/confirm`.
WorkTypesView same.

Modify toggleStatus:
async function toggleStatus(user: User): Promise<void> {
  if (submitting.value) return;
  const next = user.status === 'active' ? 'disabled' : 'active';
  if (next === 'disabled') {
    const confirmed = await confirmDanger(`确认停用用户 ${user.username}？`);
    if (!confirmed) return;
  }
  submitting...
}
No window check. remove typeof window.

Roles remove:
const confirmed = await confirmDanger(`确认删除角色 ${role.name}？`);
if (!confirmed) return;
Then proceed.
WorkTypes remove similar.

Tests: Modify tests to mock confirmDanger instead of window.confirm. Need import confirmDanger from utils. For tests:
- apps/web/src/components/settings/users.spec.ts: currently `window.confirm = vi.fn(() => true);` in beforeEach. We can replace with `vi.mock('../../utils/confirm', () => ({ confirmDanger: vi.fn() }));` and import `{ confirmDanger } from '../../utils/confirm';` then setUp `mockedConfirm.mockResolvedValue(true)`. But this file also imported UsersView which will import actual confirm module. Need mock before importing component. Existing mocks at top before imports. Add `vi.mock('../../utils/confirm', () => ({ confirmDanger: vi.fn(), confirmAction: vi.fn() }));`. Since component likely only uses confirmDanger. Import after mocks? Current import of UsersView occurs after mock statements. In ESM, vi.mock hoisted. We can import `{ confirmDanger }` after the vi.mock? For vi.mocked, need import after mock perhaps. Usually import statements are hoisted but vitest transforms; okay to put import among imports. Could define: 
vi.mock('../../utils/confirm', () => ({ confirmDanger: vi.fn(), confirmAction: vi.fn() }));
Then later import `{ confirmDanger } from '../../utils/confirm';` in import block after? Existing import block includes imports. But vi.mock hoisted to top before imports anyway. We'll add import with other imports from external. Ensure no window.confirm assignment; remove.
Then `const mockedConfirm = vi.mocked(confirmDanger);`.
In beforeEach: `mockedConfirm.mockResolvedValue(true);`.
Test "停用调用" still works; but `window.confirm` not used, so no assert maybe.
Need note existing test "设置台导航与用户列表、弹窗、停用调用" expects disable click calls mockedStatus. Now confirmDanger resolves true, so okay.

- RolesView.spec.ts: currently no window.confirm in tests. We need mock confirmDanger? The component imports confirmDanger; if not mocked, ElMessageBox will probably not work, but remove function not tested. However existing tests don't test delete. But if component import actual confirmDanger, no window confirm. It should be okay in tests because deleting not invoked. But spec says "对应测试如果 mock 了 window.confirm，改成 mock confirmDanger." RolesView.spec doesn't mock window.confirm, but component now imports element-plus ElMessageBox, fine. But to be safe and consistent perhaps add mock for confirmDanger? Not required. Could leave as is. But test may fail if ElMessageBox is imported? Element Plus plugin might be not installed? RolesView.spec mounts without ElementPlus plugin currently, but actual confirm module imports ElMessageBox but not executed until delete. Probably fine. But if component imports confirm, no issue. We don't need modify RolesView.spec except maybe no window.confirm. Actually existing test no window.confirm. DoD D2 asks diff. No test needed. But maybe we should add mock to avoid cascade? Allow not necessary.

- WorkTypesView.spec.ts: currently has `window.confirm = vi.fn(() => true);` in beforeEach and test asserts `window.confirm` called. Need change to mock confirmDanger and assert. Add `vi.mock('../../utils/confirm', () => ({ confirmDanger: vi.fn() }));` before imports. Import `{ confirmDanger } from '../../utils/confirm';`. `const mockedConfirm = vi.mocked(confirmDanger);`. In beforeEach `mockedConfirm.mockResolvedValue(true);`. Remove window.confirm assignment. In test, replace `expect(window.confirm).toHaveBeenCalled();` with `expect(mockedConfirm).toHaveBeenCalled();`. Maybe assert message. fine.

Need consider component import path for confirm from views/settings to utils: `../../utils/confirm`. For tests in components/settings, path is `../../utils/confirm` from apps/web/src/components/settings/users.spec.ts? Wait spec file is `apps/web/src/components/settings/users.spec.ts`; relative to there, utils is `../../utils/confirm`? Let's compute: file dir `apps/web/src/components/settings`; up two to `apps/web/src`, then `utils/confirm`. So `../../utils/confirm`. Good.
For views/settings spec, same `../../utils/confirm`? file dir `apps/web/src/views/settings`; up two to src; `../../utils/confirm`. Good.
For view components similarly.

Need ensure import path works with TS; existing uses relative.

Potential issue: `confirmDanger` options type not needed.

Need update tests for SupportNewView spec: existing `requiredErrors` initial assert. We'll modify test:

```ts
it('必填为空时禁用，提交后才提示，日期早于今天报错', async () => {
  const wrapper = mountView();
  expect(wrapper.text()).not.toContain('该字段为必填项');
  expect(submitButton(wrapper).attributes('disabled')).toBeDefined();

  await wrapper.find('form').trigger('submit');
  expect(wrapper.text()).toContain('该字段为必填项');

  await setExpectedAt(wrapper, '2020-01-01');
  expect(wrapper.text()).toContain('期望时间不能早于今天');
});
```
Need be careful: after `form.trigger('submit')`, `submit` is sync? It sets attempted and returns. `await` fine. But form selector `form.support-form`. Could use wrapper.find('form.support-form'). Since only form. But no matter.

But expectation "initial not containing" before nextTick? mount sync; computed. Good.

Need ensure `requiredErrors` not visible until `submitAttempted`. Template v-if="submitAttempted && requiredErrors.customer". When `submitAttempted` set true during form submit, errors appear. If all empty, yes.

Potential issue: submit button disabled based on hasErrors; when attempting via form trigger, submit method checks `if (!validate()) return;` before setting submitting but after setting attempted. Good.

Could also set `submitAttempted` false initially.

Let's think about expectedAtError. Existing expectedAtError computed:
```
const expectedAtError = computed(() => {
  if (!form.expected_at) return '';
  return form.expected_at < today ? '期望时间不能早于今天' : '';
});
```
It shows if date early regardless submit. Spec says keep existing. Good.

Potential issue: with initial requested errors hidden, but button disabled. Good.

Need update template all required errors:
- customer: `v-if="submitAttempted && requiredErrors.customer"`
- model: similar
- fw_version similar
- expected_at required `v-if="submitAttempted && requiredErrors.expected_at"` and `v-else-if="expectedAtError"`.
- contact similar
- issue similar.

Need will `v-if` with boolean and string? okay.

Potential TypeScript: `submitAttempted.value = true;` before validate. Good.

Now think about tests mocking confirmDanger in UsersView spec. Existing `vi.mock('../../utils/confirm', ...)` must occur before importing UsersView. In Vitest, import statements are hoisted but vi.mock calls are also hoisted (from vitest) so fine. We'll structure:

At top:
```
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { defineComponent, h } from 'vue';

vi.mock('../../utils/confirm', () => ({
  confirmDanger: vi.fn(),
  confirmAction: vi.fn(),
}));
...
import SettingsLayout from '../../views/settings/SettingsLayout.vue';
import UsersView from '../../views/settings/UsersView.vue';
import { listUsers, resetUserPassword, setUserStatus } from '../../api/users';
import { confirmDanger } from '../../utils/confirm';
...
const mockedConfirm = vi.mocked(confirmDanger);
```
But note import order: vi.mock before imports of component. Since import declarations are already top but vi.mock hoisted. Vitest allows. Fine.

Need remove `window.confirm = vi.fn(() => true);` from beforeEach and replace `mockedConfirm.mockResolvedValue(true);` and `vi.clearAllMocks();` resets mock but we set resolved after clear? current beforeEach:
```
beforeEach(() => {
  vi.clearAllMocks();
  window.confirm = vi.fn(() => true);
  mockedList.mockResolvedValue...
```
With vi.clearAllMocks, it clears implementation maybe. We need set `mockedConfirm.mockResolvedValue(true);` after clear. We'll do:
```
beforeEach(() => {
  vi.clearAllMocks();
  mockedConfirm.mockResolvedValue(true);
  ...
});
```
Then in test disable click, await flushPromises; `expect(mockedStatus).toHaveBeenCalledWith(1, 'disabled');`.

Potential issue with `mockedConfirm` imported after vi.mock; okay.

WorkTypesView.spec similarly. Remove window.confirm assignment. Add mock and import. In beforeEach clear and set mock resolved. In test replace window.confirm assertion.

RolesView spec maybe don't change? But spec says if mock window.confirm. It doesn't. But perhaps component now imports confirmDanger; ElMessageBox not available but not executed. Fine. But we may want to add mock to prevent accidental. Not necessary. The four tests still pass. But if `ElMessageBox` import itself throws in jsdom? No.

Alternatively, we can add mock to RolesView.spec too for consistency, but that would be modifying test file allowed. But spec only says if mock window.confirm, change. No need. Avoid extra.

Need update components/settings/users.spec maybe `window.confirm` still referenced? Remove only assignment and no expect. Fine.

Need carefully write full files.

Before output, ensure no hard-coded colors. Good.

Let's write SupportNewView.vue full content.

Let's maybe use `const submitted = ref(false);` name. I'll use `submitAttempted`.

Let's consider if `requiredErrors` actual computed still contains messages; template uses `submitAttempted && requiredErrors.customer`. In Vue template, `submitAttempted && requiredErrors.customer` returns actual string? `submitAttempted` Ref unwrap to boolean. Good.

Submit method:
```
async function submit(): Promise<void> {
  if (!canCreate.value || submitting.value) return;
  submitAttempted.value = true;
  if (!validate()) return;
  submitting.value = true;
...
```
If canCreate false, do not set. That's okay no form there. If submitting true, return without setting. okay.

Potential issue: `validate()` returns !hasErrors.value. hasErrors computed actual values. Good.

Need tests: SupportNewView.spec:
- Remove maybe initial expectation contains. Change test name perhaps.
- Add `await wrapper.find('form').trigger('submit');`. But after `submitAttempted` true, errors show. However `hasErrors` already true and button disabled. The form submit event triggers submit function. But `form@submit.prevent` triggered by `wrapper.find('form').trigger('submit')`? Vue Test Utils triggers DOM event; Element? should call submit handler. Good.

But before `form.trigger('submit')`, we need maybe `flushPromises`? not necessary.

Potential issue: `wrapper.find('form')` could select no form? The component root has `el-form` which renders `<form>`? Element Plus `el-form` renders `<form>` by default? It has `native-type`? In Vue Test Utils with ElementPlus plugin, `el-form` likely renders form. Existing tests didn't use. But `trigger('submit')` on component might not be bound. Better use `wrapper.find('form.support-form').trigger('submit')` if exists. In Element Plus, `el-form` component renders a `<form>` element with class "el-form support-form"? Actually class applied to root `form`. So find form works. Could also call `wrapper.findComponent({ name: 'ElForm' }).trigger('submit')`? But form DOM okay.

If stubborn, we can call `wrapper.vm.submit()`. But type. Let's use form. We'll see.

Need ensure test doesn't fail because no submit event due to disabled button. form trigger independent.

Let's also update test name maybe "必填为空时按钮禁用，提交后显示必填错误；日期早于今天报错". Keep existing title maybe okay but spec says can change. I'll use accurate.

Now output JSON metadata, then files.

Need full files for every allowed modified. We need include even unchanged? Only modified files:
- SupportNewView.vue
- SupportNewView.spec.ts
- UsersView.vue
- RolesView.vue
- WorkTypesView.vue
- components/settings/users.spec.ts
- RolesView.spec.ts? If no modification maybe don't output. Task says writes only those in range; but we don't need output unchanged. However output metadata files list only modified. We modify RolesView.vue but not RolesView.spec.ts. But spec might require tests? no. Could output only files we modified. But "files" list should include written paths. We'll include all modified. roles spec not modified.

Need ensure UsersView import confirmDanger and no window.confirm. Let's produce full contents.

Let's craft each carefully.

### SupportNewView.vue

We'll maintain all existing imports, add ref. We already have `ref` imported. `submitAttempted = ref(false);`. Template modifications. Good.

### SupportNewView.spec.ts

Full file.

Let's edit test. Also maybe we want to set expected at later and check no error initially? fine.

Potential concern: when `form.trigger('submit')`, submitAttempted true errors displayed; but `submit` function async returns Promise; `await` maybe. Good.

Let's ensure test uses `wrapper.find('form.support-form')` not `wrapper.find('form')` which might also match nested? use `.support-form`. In jsdom Element Plus might render class with `el-form support-form`. Good.

Full test content as existing plus modifications. Need no any.

### UsersView.vue

Add import confirmDanger. Modify toggleStatus. Full file.

Important: `confirmDanger` returns Promise<boolean>; `const confirmed = await confirmDanger(...)`; if false return. No window. fine. `toggleStatus` already async.

### RolesView.vue

Add import confirmDanger. Modify remove. Full file.

### WorkTypesView.vue

Add import confirmDanger. Modify remove. Full file.

### components/settings/users.spec.ts

Add mock and import; remove window.confirm. Full file.

Need ensure mock path correct. We'll do:

```
vi.mock('../../utils/confirm', () => ({
  confirmDanger: vi.fn(),
  confirmAction: vi.fn(),
}));
```

Then import after existing? In ES imports are top-level before vi.mock; Vitest can handle. We'll place vi.mock before import of SettingsLayout? The current file has `vi.mock('vue-router', async () => {...})` then `vi.mock('../../api/users', () => {...})` then imports. We'll add `vi.mock('../../utils/confirm', () => ({ confirmDanger: vi.fn(), confirmAction: vi.fn() }));` after api mock or before. Then imports include `import { confirmDanger } from '../../utils/confirm';`.

Let's ensure `mockedConfirm` declared after imports. good.

In beforeEach:
```
vi.clearAllMocks();
mockedConfirm.mockResolvedValue(true);
...
```
`vi.clearAllMocks()` clears mocks; for `mockedConfirm` will clear implementation, so set after.

Potential issue: `mockedList.mockResolvedValue` after clear okay. Good.

### WorkTypesView.spec.ts

Similar modifications.

Now, do we need to modify tests for RolesView.spec? It doesn't have window.confirm. But now component imports confirmDanger. It might trigger actual `ElMessageBox` if delete function not called. fine. Could not output. But note the overall spec says apps/web/src 下不再有 window.confirm. Our modified files remove all window.confirm. There might be window.confirm elsewhere? Not in allowed files; but task only these. Fine.

However `UsersView.spec.ts` currently in allowed range; we remove window.confirm assignment. Good.

Need output initially JSON. `status`: "DONE" likely with concerns maybe no. But there is a potential concern: Test spec in SupportNewView uses `wrapper.find('form.support-form').trigger('submit')`, does Element Plus render form? We can mitigate by using `wrapper.find('form').trigger('submit')` but if el-form renders div? Let's verify Element Plus `el-form` component: `template: <form :class="formClasses">` yes. Good.

Concern maybe "submitAttempted only set when submit called; button disabled so real user cannot trigger submit with empty fields, but test can via form event; requirement D1 verified." However this matches existing disabled behavior. But note spec says "提交前不显示必填错误, 提交后才显示". If button disabled, user can't submit when fields empty. But they can partially fill and still button disabled? Actually if some required filled, button still disabled until all. If all filled, no errors. So in actual UI, user can never see "该字段为必填项" after clicking button because button disabled before click. But spec says can retain disabled. Hmm this is a UX contradiction: they want errors only after submit, but disabled prevents submit. However they may still see errors for invalid date? No. But requirement says existing disabled behavior can retain. So okay.

But maybe better to not disable, allow click to show errors, but spec and test expects disabled. We keep.

Let's think: DoD D1 "新建支持单页提交前不显示必填错误，提交后才显示" "提交前" means before user clicks submit. But if button disabled, there is no click. Still initial no errors. Fine.

Now output.

Need include `self_review` in JSON. We must mention all four checks expected but can't run, but based on code. We'll say.

Potential issue in SupportNewView test after `form.trigger('submit')`, the `submit` function is invoked and `submitAttempted` true. But it sets `submitAttempted.value = true` then `if (!validate()) return;` and because `validate()` returns !hasErrors. Since all empty, false, return. No async issue. errors appear. Good.

Then after setting expectedAt early, expectedAtError appears. But note we set expectedAt after form trigger; required error for expected_at currently present because submitAttempted true and requiredErrors.expected_at actual `form.expected_at ? '' : ...` now `form.expected_at` is empty at moment? Wait sequence:
- initial expected_at empty, submitAttempted false.
- form.trigger submit -> submitAttempted true, errors show including expected_at required.
- then `setExpectedAt(wrapper, '2020-01-01')` sets form.expected_at = '2020-01-01'. `requiredErrors.expected_at` becomes '' because form.expected_at now truthy. `expectedAtError` becomes '期望时间不能早于今天'. Template for expected_at: `v-if="submitAttempted && requiredErrors.expected_at"` false, `v-else-if="expectedAtError"` true. So expect text contains. good.
But existing test originally did initial required + early date. Now it does no initial, trigger, then early date. Good.

Potential issue if initial `wrapper.text()` contains "该字段为必填项" from `requiredErrors` in aria? No, template only. fine.

Now full content.

Let's craft UsersView spec. Be careful with import order and mock definitions.

Existing users.spec has `vi.mock('../../api/users', () => ({...}))`; after that imports SettingsLayout and UsersView. We'll add mock and import. Use `import { confirmDanger } from '../../utils/confirm';` after components maybe. When vi.mock hoisted, fine. We'll put in import block.

Full file.

WorkTypes spec full.

RolesView.spec not output; maybe not modified. But task says output file blocks for only paths written. We'll include not RolesView.spec. Good.

Potential issue: in UsersView spec, `confirmDanger` mock has no `confirmAction`, but component only imports confirmDanger. Fine. We added both.

Potential issue: if `vi.clearAllMocks()` called, mocks created by `vi.mock` factory are also cleared implementations? The mocks are `vi.fn`, clearAllMocks resets them to `mockClear` only? In Vitest, `vi.clearAllMocks` calls `.mockClear()` not reset implementation? Actually `clearAllMocks` clears calls and instances, not implementation/results. `resetAllMocks` resets implementation. So we could set `mockedConfirm.mockResolvedValue(true)` after clear. But if clear not removing, still safe. We'll set.

Now produce final.

</details>

```json
{"status":"DONE","files":["apps/web/src/views/support/SupportNewView.vue","apps/web/src/views/support/SupportNewView.spec.ts","apps/web/src/views/settings/UsersView.vue","apps/web/src/views/settings/RolesView.vue","apps/web/src/views/settings/WorkTypesView.vue","apps/web/src/components/settings/users.spec.ts","apps/web/src/views/settings/WorkTypesView.spec.ts"],"needs":[],"concerns":["提交按钮保留 disabled 行为，空必填时用户只能通过程序触发提交才能看到错误；规格允许保留该行为，因此测试用 form submit 事件验证提交后显示。"],"self_review":"D1：SupportNewView 增加 submitAttempted 标志，初始不显示必填错误，提交后才显示；expectedAt 错误保持原行为；测试改为初始无错误、form 触发后出现，并保留其他用例。D2：三处 window.confirm 已改为 confirmDanger 并 await，文案不变；对应测试 mock confirmDanger。D3：改动仅限允许范围，无 any/@ts-ignore，无密钥，预计 lint/typecheck/test/build 通过（本助手未实际运行）。"}
```

<<<FILE path="apps/web/src/views/support/SupportNewView.vue">>>
```
<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { usePermission } from '../../composables/usePermission';
import { ApiError } from '../../api/client';
import {
  createSupportTicket,
  type SupportTicketPriority,
} from '../../api/support';

const router = useRouter();
const { hasPermission } = usePermission();
const canCreate = computed(() => hasPermission('support.create'));

const form = reactive({
  customer: '',
  model: '',
  fw_version: '',
  issue: '',
  repro: '',
  expected_at: '',
  contact: '',
  priority: 'P2' as SupportTicketPriority,
  tier: 'S2' as 'S1' | 'S2' | 'S2L' | 'project',
});

const submitting = ref(false);
const submitError = ref('');
const submitAttempted = ref(false);

const now = new Date();
const today = [
  now.getFullYear(),
  String(now.getMonth() + 1).padStart(2, '0'),
  String(now.getDate()).padStart(2, '0'),
].join('-');
const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

const requiredErrors = computed(() => ({
  customer: form.customer.trim() ? '' : '该字段为必填项',
  model: form.model.trim() ? '' : '该字段为必填项',
  fw_version: form.fw_version.trim() ? '' : '该字段为必填项',
  issue: form.issue.trim() ? '' : '该字段为必填项',
  expected_at: form.expected_at ? '' : '该字段为必填项',
  contact: form.contact.trim() ? '' : '该字段为必填项',
}));

const expectedAtError = computed(() => {
  if (!form.expected_at) return '';
  return form.expected_at < today ? '期望时间不能早于今天' : '';
});

const hasErrors = computed(
  () =>
    Object.values(requiredErrors.value).some((message) => message !== '') ||
    expectedAtError.value !== '',
);

function disabledDate(date: Date): boolean {
  return date < todayStart;
}

function validate(): boolean {
  return !hasErrors.value;
}

async function submit(): Promise<void> {
  if (!canCreate.value || submitting.value) return;
  submitAttempted.value = true;
  if (!validate()) return;
  submitting.value = true;
  submitError.value = '';
  try {
    const ticket = await createSupportTicket({
      customer: form.customer.trim(),
      model: form.model.trim(),
      fw_version: form.fw_version.trim(),
      issue: form.issue.trim(),
      repro: form.repro.trim(),
      expected_at: form.expected_at,
      contact: form.contact.trim(),
      priority: form.priority,
      tier: form.tier,
    });
    ElMessage.success('提交成功');
    await router.push(`/support/${ticket.id}`);
  } catch (cause) {
    const message =
      cause instanceof ApiError ? cause.message : '提交失败，请稍后重试';
    submitError.value = message;
    ElMessage.error(message);
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <section class="support-new">
    <header class="support-head">
      <h1>新建支持单</h1>
      <p class="support-subtitle">提交客户问题，进入支持流程</p>
    </header>

    <el-alert
      v-if="!canCreate"
      type="error"
      :closable="false"
      title="无权限提交支持单（403）"
    />

    <el-form
      v-else
      class="support-form"
      label-position="top"
      @submit.prevent="submit"
    >
      <div class="form-grid">
        <el-form-item label="客户" required>
          <el-input v-model="form.customer" />
          <p v-if="submitAttempted && requiredErrors.customer" class="field-error">
            {{ requiredErrors.customer }}
          </p>
        </el-form-item>

        <el-form-item label="型号" required>
          <el-input v-model="form.model" />
          <p v-if="submitAttempted && requiredErrors.model" class="field-error">
            {{ requiredErrors.model }}
          </p>
        </el-form-item>

        <el-form-item label="固件版本" required>
          <el-input v-model="form.fw_version" />
          <p v-if="submitAttempted && requiredErrors.fw_version" class="field-error">
            {{ requiredErrors.fw_version }}
          </p>
        </el-form-item>

        <el-form-item label="期望时间" required>
          <el-date-picker
            v-model="form.expected_at"
            type="date"
            value-format="YYYY-MM-DD"
            :disabled-date="disabledDate"
            style="width: 100%"
          />
          <p v-if="submitAttempted && requiredErrors.expected_at" class="field-error">
            {{ requiredErrors.expected_at }}
          </p>
          <p v-else-if="expectedAtError" class="field-error">
            {{ expectedAtError }}
          </p>
        </el-form-item>

        <el-form-item label="联系人" required>
          <el-input v-model="form.contact" />
          <p v-if="submitAttempted && requiredErrors.contact" class="field-error">
            {{ requiredErrors.contact }}
          </p>
        </el-form-item>

        <el-form-item label="优先级" required>
          <el-select v-model="form.priority" style="width: 100%">
            <el-option label="P0" value="P0" />
            <el-option label="P1" value="P1" />
            <el-option label="P2" value="P2" />
            <el-option label="P3" value="P3" />
          </el-select>
        </el-form-item>

        <el-form-item label="档位" required>
          <el-select v-model="form.tier" style="width: 100%">
            <el-option label="S1" value="S1" />
            <el-option label="S2" value="S2" />
            <el-option label="S2L" value="S2L" />
            <el-option label="项目支持" value="project" />
          </el-select>
        </el-form-item>
      </div>

      <el-form-item label="问题描述" required>
        <el-input v-model="form.issue" type="textarea" :rows="4" />
        <p v-if="submitAttempted && requiredErrors.issue" class="field-error">
          {{ requiredErrors.issue }}
        </p>
      </el-form-item>

      <el-form-item label="复现步骤">
        <el-input v-model="form.repro" type="textarea" :rows="3" />
      </el-form-item>

      <el-alert
        v-if="submitError"
        type="error"
        :closable="false"
        :title="submitError"
      />

      <div class="support-actions">
        <el-button @click="router.push('/support')">取消</el-button>
        <el-button
          type="primary"
          native-type="button"
          :loading="submitting"
          :disabled="hasErrors"
          @click="submit"
        >
          提交
        </el-button>
      </div>
    </el-form>
  </section>
</template>

<style scoped>
.support-new {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.support-head h1 {
  font-size: var(--text-xl);
  font-weight: 600;
}

.support-subtitle {
  margin-top: var(--space-1);
  font-size: var(--text-sm);
  color: var(--muted);
}

.support-form {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-4);
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-3);
}

.field-error {
  margin-top: var(--space-1);
  font-size: var(--text-xs);
  color: var(--state-danger);
}

.support-actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--space-2);
}
</style>

```
<<<END>>>

<<<FILE path="apps/web/src/views/support/SupportNewView.spec.ts">>>
```
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { nextTick } from 'vue';
import { createPinia, setActivePinia } from 'pinia';
import { defineComponent, h } from 'vue';
import ElementPlus, { ElMessage } from 'element-plus';

class ResizeObserverMock {
  observe(): void {
    // jsdom 无 ResizeObserver，Element Plus 表单组件需要此 API。
  }

  unobserve(): void {
    // jsdom 无 ResizeObserver，Element Plus 表单组件需要此 API。
  }

  disconnect(): void {
    // jsdom 无 ResizeObserver，Element Plus 表单组件需要此 API。
  }
}

vi.stubGlobal('ResizeObserver', ResizeObserverMock);

const { pushMock } = vi.hoisted(() => ({ pushMock: vi.fn() }));

vi.mock('vue-router', () => ({ useRouter: () => ({ push: pushMock }) }));
vi.mock('../../api/support', () => ({
  createSupportTicket: vi.fn(),
  listSupportTickets: vi.fn(),
  getSupportTicket: vi.fn(),
}));

import SupportNewView from './SupportNewView.vue';
import { createSupportTicket } from '../../api/support';
import { ApiError } from '../../api/client';
import { useSessionStore } from '../../stores/session';

const mockedCreate = vi.mocked(createSupportTicket);

let successSpy: ReturnType<typeof vi.spyOn>;
let errorSpy: ReturnType<typeof vi.spyOn>;

const TeleportStub = defineComponent({
  name: 'TeleportStub',
  setup(_, { slots }) {
    return () => h('div', { class: 'teleport-stub' }, slots.default?.());
  },
});

interface SupportNewVm {
  form: {
    customer: string;
    model: string;
    fw_version: string;
    issue: string;
    repro: string;
    expected_at: string;
    contact: string;
    priority: string;
    tier: string;
  };
}

function mountView(permissions: string[] = ['support.create']) {
  const pinia = createPinia();
  setActivePinia(pinia);
  const store = useSessionStore();
  store.$patch({ permissions });
  return mount(SupportNewView, {
    global: {
      plugins: [pinia, ElementPlus],
      stubs: { Teleport: TeleportStub },
    },
  });
}

type ViewWrapper = ReturnType<typeof mountView>;

function controlByLabel(wrapper: ViewWrapper, label: string) {
  const item = wrapper
    .findAll('.el-form-item')
    .find((candidate) => candidate.text().startsWith(label));
  if (!item) throw new Error(`未找到字段：${label}`);
  const textarea = item.find('textarea');
  if (textarea.exists()) return textarea;
  return item.find('input');
}

function submitButton(wrapper: ViewWrapper) {
  const button = wrapper
    .findAll('button')
    .find((candidate) => candidate.text() === '提交');
  if (!button) throw new Error('未找到提交按钮');
  return button;
}

async function setExpectedAt(wrapper: ViewWrapper, value: string): Promise<void> {
  const vm = wrapper.vm as unknown as SupportNewVm;
  vm.form.expected_at = value;
  await nextTick();
}

async function fillForm(wrapper: ViewWrapper): Promise<void> {
  await controlByLabel(wrapper, '客户').setValue('客户甲');
  await controlByLabel(wrapper, '型号').setValue('M1');
  await controlByLabel(wrapper, '固件版本').setValue('1.0.0');
  await setExpectedAt(wrapper, '2027-01-20');
  await controlByLabel(wrapper, '联系人').setValue('张三 13800000000');
  await controlByLabel(wrapper, '问题描述').setValue('设备无法启动');
  await controlByLabel(wrapper, '复现步骤').setValue('上电后无反应');
}

beforeEach(() => {
  vi.restoreAllMocks();
  vi.clearAllMocks();
  successSpy = vi
    .spyOn(ElMessage, 'success')
    .mockImplementation(() => undefined as unknown as ReturnType<typeof ElMessage.success>);
  errorSpy = vi
    .spyOn(ElMessage, 'error')
    .mockImplementation(() => undefined as unknown as ReturnType<typeof ElMessage.error>);
  mockedCreate.mockResolvedValue({
    id: '7',
    ticketNo: 'ST-20261214-0007',
    title: '设备无法启动',
    customer: '客户甲',
    model: 'M1',
    fwVersion: '1.0.0',
    issue: '设备无法启动',
    repro: '上电',
    expectedAt: '2027-01-20',
    contact: '张三',
    priority: 'P2',
    tier: 'S2',
    status: 'pending_evaluation',
    submitterName: '',
    createdAt: '2026-12-14T10:00:00Z',
    updatedAt: '2026-12-14T10:00:00Z',
  });
});

describe('support new form', () => {
  it('必填为空时按钮禁用，提交后才显示必填错误；日期早于今天报错', async () => {
    const wrapper = mountView();
    expect(wrapper.text()).not.toContain('该字段为必填项');
    expect(submitButton(wrapper).attributes('disabled')).toBeDefined();

    await wrapper.find('form.support-form').trigger('submit');
    expect(wrapper.text()).toContain('该字段为必填项');

    await setExpectedAt(wrapper, '2020-01-01');
    expect(wrapper.text()).toContain('期望时间不能早于今天');
  });

  it('填写完整后提交并跳转详情', async () => {
    const wrapper = mountView();
    await fillForm(wrapper);
    expect(submitButton(wrapper).attributes('disabled')).toBeUndefined();

    await submitButton(wrapper).trigger('click');
    await flushPromises();
    expect(mockedCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        customer: '客户甲',
        model: 'M1',
        fw_version: '1.0.0',
        issue: '设备无法启动',
        expected_at: '2027-01-20',
        priority: 'P2',
        tier: 'S2',
      }),
    );
    expect(successSpy).toHaveBeenCalledWith('提交成功');
    expect(pushMock).toHaveBeenCalledWith('/support/7');
  });

  it('提交失败显示后端错误文案', async () => {
    mockedCreate.mockRejectedValue(
      new ApiError({
        code: 'VALIDATION_FAILED',
        message: '客户名称已存在',
        status: 400,
      }),
    );
    const wrapper = mountView();
    await fillForm(wrapper);
    await submitButton(wrapper).trigger('click');
    await flushPromises();
    expect(wrapper.text()).toContain('客户名称已存在');
    expect(errorSpy).toHaveBeenCalledWith('客户名称已存在');
  });

  it('无权限显示 403', async () => {
    const wrapper = mountView([]);
    expect(wrapper.text()).toContain('无权限提交支持单');
  });
});

```
<<<END>>>

<<<FILE path="apps/web/src/views/settings/UsersView.vue">>>
```
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import BaseButton from '../../components/base/BaseButton.vue';
import BaseEmpty from '../../components/base/BaseEmpty.vue';
import BaseLoading from '../../components/base/BaseLoading.vue';
import BaseTag from '../../components/base/BaseTag.vue';
import Pagination from '../../components/table/Pagination.vue';
import UserFormModal from '../../components/settings/UserFormModal.vue';
import ResetPasswordModal from '../../components/settings/ResetPasswordModal.vue';
import { usePermission } from '../../composables/usePermission';
import { ApiError } from '../../api/client';
import { confirmDanger } from '../../utils/confirm';
import {
  createUser,
  listUsers,
  resetUserPassword,
  setUserStatus,
  updateUser,
  type CreateUserInput,
  type User,
} from '../../api/users';

const { hasPermission } = usePermission();
const canManage = computed(() => hasPermission('user.manage'));

const items = ref<User[]>([]);
const page = ref(1);
const pageSize = ref(20);
const total = ref(0);
const keyword = ref('');
const loading = ref(true);
const error = ref('');
const submitting = ref(false);

const formVisible = ref(false);
const editingUser = ref<User | null>(null);
const resetVisible = ref(false);
const temporaryPassword = ref<string | null>(null);

const activeBossCount = computed(
  () =>
    items.value.filter(
      (user) => user.status === 'active' && user.primaryRoleCode === 'boss',
    ).length,
);

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载用户失败，请稍后重试';
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    const response = await listUsers({
      page: page.value,
      pageSize: pageSize.value,
      ...(keyword.value.trim() ? { keyword: keyword.value.trim() } : {}),
    });
    items.value = response.items;
    total.value = response.total;
    page.value = response.page;
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    loading.value = false;
  }
}

function openCreate(): void {
  editingUser.value = null;
  formVisible.value = true;
}

function openEdit(user: User): void {
  editingUser.value = user;
  formVisible.value = true;
}

async function submitForm(payload: {
  username: string;
  display_name: string;
  email?: string;
  phone?: string;
  password?: string;
  primary_role_id: number;
  kpi_role_id?: number;
  org_unit_id?: number;
  wecom_userid?: string;
}): Promise<void> {
  if (submitting.value) return;
  submitting.value = true;
  error.value = '';
  try {
    if (editingUser.value) {
      await updateUser(editingUser.value.id, {
        display_name: payload.display_name,
        email: payload.email ?? null,
        phone: payload.phone ?? null,
        primary_role_id: payload.primary_role_id,
        kpi_role_id: payload.kpi_role_id ?? null,
        org_unit_id: payload.org_unit_id ?? null,
        wecom_userid: payload.wecom_userid ?? null,
      });
    } else {
      await createUser(payload as CreateUserInput);
    }
    formVisible.value = false;
    await load();
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    submitting.value = false;
  }
}

function canDisable(user: User): boolean {
  if (user.status !== 'active') return true;
  return !(user.primaryRoleCode === 'boss' && activeBossCount.value <= 1);
}

async function toggleStatus(user: User): Promise<void> {
  if (submitting.value) return;
  const next = user.status === 'active' ? 'disabled' : 'active';
  if (next === 'disabled') {
    const confirmed = await confirmDanger(`确认停用用户 ${user.username}？`);
    if (!confirmed) return;
  }
  submitting.value = true;
  error.value = '';
  try {
    await setUserStatus(user.id, next);
    await load();
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    submitting.value = false;
  }
}

async function resetPassword(user: User): Promise<void> {
  submitting.value = true;
  error.value = '';
  temporaryPassword.value = null;
  try {
    const result = await resetUserPassword(user.id);
    temporaryPassword.value = result.temporaryPassword;
    resetVisible.value = true;
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    submitting.value = false;
  }
}

function closeReset(): void {
  resetVisible.value = false;
  temporaryPassword.value = null;
}

async function handlePageChange(next: number): Promise<void> {
  page.value = next;
  await load();
}

onMounted(load);
</script>

<template>
  <section class="users-view">
    <header class="users-head">
      <div>
        <h1>用户管理</h1>
        <p class="users-subtitle">账号、角色与状态管理</p>
      </div>
      <BaseButton
        v-if="canManage"
        type="button"
        variant="primary"
        size="sm"
        @click="openCreate"
      >
        新建用户
      </BaseButton>
    </header>

    <div class="users-filters">
      <input
        v-model="keyword"
        type="search"
        placeholder="搜索用户名或姓名"
        @keyup.enter="load"
      />
    </div>

    <p v-if="error" class="users-error" role="alert">{{ error }}</p>

    <BaseLoading v-if="loading" size="lg" text="用户加载中..." />
    <BaseEmpty v-else-if="items.length === 0" description="暂无用户" />

    <template v-else>
      <div class="users-table-wrap">
        <table class="users-table">
          <thead>
            <tr>
              <th>用户名</th>
              <th>姓名</th>
              <th>邮箱</th>
              <th>主角色</th>
              <th>KPI 角色</th>
              <th>状态</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="user in items" :key="user.id">
              <td>{{ user.username }}</td>
              <td>{{ user.displayName }}</td>
              <td>{{ user.email ?? '—' }}</td>
              <td>{{ user.primaryRoleCode ?? '—' }}</td>
              <td>{{ user.kpiRoleCode ?? '—' }}</td>
              <td>
                <BaseTag :color="user.status === 'active' ? 'success' : 'default'" size="sm">
                  {{ user.status === 'active' ? '启用' : '停用' }}
                </BaseTag>
              </td>
              <td class="row-actions">
                <template v-if="canManage">
                  <BaseButton type="button" variant="secondary" size="sm" @click="openEdit(user)">
                    编辑
                  </BaseButton>
                  <BaseButton
                    type="button"
                    variant="secondary"
                    size="sm"
                    :disabled="submitting"
                    @click="resetPassword(user)"
                  >
                    重置密码
                  </BaseButton>
                  <BaseButton
                    type="button"
                    variant="secondary"
                    size="sm"
                    :disabled="submitting || !canDisable(user)"
                    @click="toggleStatus(user)"
                  >
                    {{ user.status === 'active' ? '停用' : '启用' }}
                  </BaseButton>
                  <span
                    v-if="user.primaryRoleCode === 'boss' && activeBossCount <= 1"
                    class="boss-hint"
                  >
                    不能停用最后一个 BOSS
                  </span>
                </template>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <Pagination
        :page="page"
        :page-size="pageSize"
        :total="total"
        @update:page="handlePageChange"
      />
    </template>

    <UserFormModal
      v-model:visible="formVisible"
      :user="editingUser"
      :submitting="submitting"
      @submit="submitForm"
      @cancel="formVisible = false"
    />

    <ResetPasswordModal
      :visible="resetVisible"
      :[REDACTED]
      @close="closeReset"
    />
  </section>
</template>

<style scoped>
.users-view {
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.users-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px;
}

.users-head h1 {
  font-size: 20px;
  font-weight: 600;
}

.users-subtitle {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--muted);
}

.users-filters input {
  height: 30px;
  min-width: 220px;
  padding: 0 8px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface);
  color: var(--fg);
  font-size: 11.5px;
}

.users-error {
  padding: 7px 10px;
  border: 1px solid var(--danger-border);
  border-radius: var(--r-md);
  background: var(--danger-soft);
  color: var(--state-danger);
  font-size: 11px;
}

.users-table-wrap {
  overflow-x: auto;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.users-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 11.5px;
}

.users-table th {
  padding: 8px 10px;
  text-align: left;
  font-size: 10.5px;
  color: var(--muted);
  background: var(--surface-2);
  border-bottom: 1px solid var(--border);
  white-space: nowrap;
}

.users-table td {
  padding: 8px 10px;
  border-bottom: 1px solid var(--border);
  color: var(--fg-2);
}

.users-table tr:last-child td {
  border-bottom: 0;
}

.row-actions {
  display: flex;
  align-items: center;
  gap: 5px;
  flex-wrap: wrap;
}

.boss-hint {
  font-size: 10px;
  color: var(--state-warning);
}
</style>

```
<<<END>>>

<<<FILE path="apps/web/src/views/settings/RolesView.vue">>>
```
<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import BaseButton from '../../components/base/BaseButton.vue';
import BaseEmpty from '../../components/base/BaseEmpty.vue';
import BaseError from '../../components/base/BaseError.vue';
import BaseLoading from '../../components/base/BaseLoading.vue';
import BaseModal from '../../components/base/BaseModal.vue';
import BaseTag from '../../components/base/BaseTag.vue';
import BaseToast from '../../components/base/BaseToast.vue';
import FormInput from '../../components/form/FormInput.vue';
import { usePermission } from '../../composables/usePermission';
import { ApiError } from '../../api/client';
import { confirmDanger } from '../../utils/confirm';
import {
  createRole,
  deleteRole,
  getRoles,
  resetRole,
  updateRole,
  type Role,
} from '../../api/roles';

const { hasPermission } = usePermission();
const canManage = computed(() => hasPermission('role.manage'));

const roles = ref<Role[]>([]);
const selectedId = ref<number | null>(null);
const checked = ref<Set<string>>(new Set());
const loading = ref(true);
const error = ref('');
const saving = ref(false);
const toastVisible = ref(false);
const toastMessage = ref('');
const createVisible = ref(false);
const creating = ref(false);
const newRole = reactive({ code: '', name: '', description: '' });

const PERMISSION_NAMES: Record<string, string> = {
  'workbench.view': '工作台查看',
  'mywork.view': '我的计划与任务查看',
  'task.create': '新建任务',
  'acceptance.review': '验收审核',
  'settlement.view': '结算查看',
  'settlement.publish': '结算发布',
  'settlement.unlock': '结算解锁',
  'points.view': '积分查看',
  'notification.view': '消息查看',
  'settings.view': '设置台查看',
  'user.manage': '用户管理',
  'role.manage': '角色管理',
  'config.admin': '配置管理',
  'plan.lock': '锁定计划',
  'support.view': '支持单查看',
  'support.create': '支持单创建',
  'support.claim': '支持单认领',
  'support.review': '支持单审核',
  'content.request.create': '内容需求创建',
  'content.request.view': '内容需求查看',
  'content.request.review': '内容需求评估',
  'content.request.claim': '内容需求认领',
  'content.request.assign': '内容需求指派',
};

const SENSITIVE = new Set([
  'role.manage',
  'config.admin',
  'settlement.unlock',
]);

const ACTION_MENU: Record<string, string> = {
  'task.create': 'mywork.view',
  'task.edit': 'mywork.view',
  'support.create': 'support.view',
  'support.claim': 'support.view',
  'content.request.create': 'content.request.view',
  'content.request.review': 'content.request.view',
  'content.request.claim': 'content.request.view',
  'content.request.assign': 'content.request.view',
};

const permissionCodes = computed(() => {
  const codes = new Set<string>();
  for (const role of roles.value) {
    for (const code of role.permissions ?? []) codes.add(code);
  }
  for (const code of checked.value) codes.add(code);
  return [...codes].sort();
});

const selectedRole = computed(
  () => roles.value.find((role) => role.id === selectedId.value) ?? null,
);
const readOnly = computed(
  () => selectedRole.value?.isImmutable === true || !canManage.value,
);

function permissionName(code: string): string {
  return PERMISSION_NAMES[code] ?? code;
}

function menuKey(code: string): string {
  if (code.endsWith('.view')) return code;
  const explicit = ACTION_MENU[code];
  if (explicit) return explicit;
  const prefix = code.split('.')[0];
  return `${prefix}.view`;
}

function actionKey(code: string): string {
  return code.endsWith('.view') ? '' : (code.split('.').at(-1) ?? '');
}

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载角色失败，请稍后重试';
}

function notify(message: string): void {
  toastMessage.value = message;
  toastVisible.value = true;
}

function selectRole(role: Role): void {
  selectedId.value = role.id;
  checked.value = new Set(role.permissions ?? []);
}

async function load(preferredId?: number): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    const rows = await getRoles();
    roles.value = rows;
    const target =
      rows.find((role) => role.id === (preferredId ?? selectedId.value)) ??
      rows[0] ??
      null;
    if (target) selectRole(target);
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    loading.value = false;
  }
}

function toggle(code: string, event: Event): void {
  const next = new Set(checked.value);
  const isChecked = (event.target as HTMLInputElement).checked;
  if (isChecked) {
    next.add(code);
    const menu = menuKey(code);
    if (menu !== code && permissionCodes.value.includes(menu)) {
      next.add(menu);
    }
  } else {
    next.delete(code);
    if (code.endsWith('.view')) {
      for (const candidate of permissionCodes.value) {
        if (candidate !== code && menuKey(candidate) === code) {
          next.delete(candidate);
        }
      }
    }
  }
  checked.value = next;
}

async function save(): Promise<void> {
  const role = selectedRole.value;
  if (!role || role.isImmutable || saving.value) return;
  saving.value = true;
  error.value = '';
  try {
    await updateRole(role.id, {
      permissions: [...checked.value].sort(),
    });
    notify('保存成功');
    await load(role.id);
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    saving.value = false;
  }
}

async function restoreDefault(role: Role): Promise<void> {
  if (role.isImmutable || role.isDefault !== true) return;
  saving.value = true;
  try {
    await resetRole(role.id);
    notify('已恢复默认权限');
    await load(role.id);
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    saving.value = false;
  }
}

async function remove(role: Role): Promise<void> {
  if (role.isImmutable || role.isDefault) return;
  const confirmed = await confirmDanger(`确认删除角色 ${role.name}？`);
  if (!confirmed) return;
  saving.value = true;
  try {
    await deleteRole(role.id);
    notify('角色已删除');
    await load();
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    saving.value = false;
  }
}

async function submitCreate(): Promise<void> {
  if (
    !newRole.code.trim() ||
    !newRole.name.trim() ||
    creating.value
  ) {
    return;
  }
  creating.value = true;
  try {
    const created = await createRole({
      code: newRole.code.trim(),
      name: newRole.name.trim(),
      description: newRole.description.trim(),
      data_scope: 'self',
      permissions: [],
    });
    createVisible.value = false;
    newRole.code = '';
    newRole.name = '';
    newRole.description = '';
    notify('角色已创建');
    await load(created.id);
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    creating.value = false;
  }
}

onMounted(load);
</script>

<template>
  <section class="roles-view">
    <header class="roles-head">
      <div>
        <h1>角色与权限</h1>
        <p class="roles-subtitle">角色权限矩阵与自定义角色</p>
      </div>
      <BaseButton
        v-if="canManage"
        type="button"
        variant="primary"
        size="sm"
        @click="createVisible = true"
      >
        新建自定义角色
      </BaseButton>
    </header>

    <BaseError v-if="!canManage" description="无权限管理角色（403）" />

    <BaseLoading v-else-if="loading" size="lg" text="角色加载中..." />
    <BaseError v-else-if="error" retryable :description="error" @retry="load" />
    <BaseEmpty v-else-if="roles.length === 0" description="暂无角色" />

    <template v-else>
      <div class="roles-table-wrap">
        <table class="roles-table">
          <thead>
            <tr>
              <th>角色编码</th>
              <th>名称</th>
              <th>描述</th>
              <th>默认</th>
              <th>不可变</th>
              <th>状态</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="role in roles" :key="role.id">
              <td class="role-code">{{ role.code }}</td>
              <td>{{ role.name }}</td>
              <td>{{ role.description ?? '—' }}</td>
              <td>{{ role.isDefault ? '是' : '否' }}</td>
              <td>{{ role.isImmutable ? '是' : '否' }}</td>
              <td>
                <BaseTag :color="role.isActive ? 'success' : 'default'" size="sm">
                  {{ role.isActive ? '启用' : '停用' }}
                </BaseTag>
              </td>
              <td class="row-actions">
                <BaseButton
                  type="button"
                  variant="secondary"
                  size="sm"
                  :disabled="role.isImmutable"
                  @click="selectRole(role)"
                >
                  编辑权限
                </BaseButton>
                <BaseButton
                  type="button"
                  variant="secondary"
                  size="sm"
                  :disabled="role.isImmutable || !role.isDefault"
                  @click="restoreDefault(role)"
                >
                  恢复默认
                </BaseButton>
                <BaseButton
                  type="button"
                  variant="danger"
                  size="sm"
                  :disabled="role.isImmutable || role.isDefault"
                  @click="remove(role)"
                >
                  删除
                </BaseButton>
                <span v-if="role.isImmutable" class="immutable-hint">
                  BOSS 角色不可修改
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-if="selectedRole" class="roles-matrix">
        <div class="matrix-head">
          <h2>{{ selectedRole.name }} 的权限矩阵</h2>
          <span v-if="readOnly" class="immutable-hint">
            {{ selectedRole.isImmutable ? 'BOSS 角色不可修改' : '无权限修改' }}
          </span>
          <BaseButton
            type="button"
            variant="primary"
            size="sm"
            :disabled="readOnly || saving"
            :loading="saving"
            @click="save"
          >
            保存
          </BaseButton>
        </div>

        <table class="matrix-table">
          <thead>
            <tr>
              <th>授权</th>
              <th>权限码</th>
              <th>中文名</th>
              <th>菜单 key</th>
              <th>动作 key</th>
              <th>敏感</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="code in permissionCodes" :key="code">
              <td>
                <input
                  type="checkbox"
                  :value="code"
                  :checked="checked.has(code)"
                  :disabled="readOnly"
                  :aria-label="code"
                  @change="toggle(code, $event)"
                />
              </td>
              <td class="perm-code">{{ code }}</td>
              <td>{{ permissionName(code) }}</td>
              <td class="perm-meta">{{ menuKey(code) }}</td>
              <td class="perm-meta">{{ actionKey(code) || '—' }}</td>
              <td>
                <BaseTag
                  v-if="SENSITIVE.has(code)"
                  color="warning"
                  size="sm"
                >
                  敏感
                </BaseTag>
                <span v-else>—</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>

    <BaseModal v-model:visible="createVisible" title="新建自定义角色" :footer="false">
      <form class="role-form" @submit.prevent="submitCreate">
        <FormInput v-model="newRole.code" label="角色编码" required />
        <FormInput v-model="newRole.name" label="角色名称" required />
        <FormInput v-model="newRole.description" label="描述" />
        <div class="role-form-actions">
          <BaseButton type="button" variant="secondary" size="sm" @click="createVisible = false">
            取消
          </BaseButton>
          <BaseButton
            type="submit"
            variant="primary"
            size="sm"
            :disabled="!newRole.code.trim() || !newRole.name.trim() || creating"
            :loading="creating"
          >
            创建
          </BaseButton>
        </div>
      </form>
    </BaseModal>

    <BaseToast v-model:visible="toastVisible" :message="toastMessage" />
  </section>
</template>

<style scoped>
.roles-view {
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.roles-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px;
}

.roles-head h1 {
  font-size: 20px;
  font-weight: 600;
}

.roles-subtitle {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--muted);
}

.roles-table-wrap,
.matrix-table {
  overflow-x: auto;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.roles-table,
.matrix-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 11.5px;
}

.roles-table th,
.matrix-table th {
  padding: 8px 10px;
  text-align: left;
  font-size: 10.5px;
  color: var(--muted);
  background: var(--surface-2);
  border-bottom: 1px solid var(--border);
  white-space: nowrap;
}

.roles-table td,
.matrix-table td {
  padding: 8px 10px;
  border-bottom: 1px solid var(--border);
  color: var(--fg-2);
}

.roles-table tr:last-child td,
.matrix-table tr:last-child td {
  border-bottom: 0;
}

.role-code,
.perm-code,
.perm-meta {
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--muted);
}

.row-actions {
  display: flex;
  align-items: center;
  gap: 5px;
  flex-wrap: wrap;
}

.immutable-hint {
  font-size: 10px;
  color: var(--state-warning);
}

.roles-matrix {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.matrix-head {
  display: flex;
  align-items: center;
  gap: 9px;
}

.matrix-head h2 {
  flex: 1;
  font-size: 13px;
  font-weight: 600;
}

.role-form {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.role-form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 6px;
}
</style>

```
<<<END>>>

<<<FILE path="apps/web/src/views/settings/WorkTypesView.vue">>>
```
<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import BaseButton from '../../components/base/BaseButton.vue';
import BaseEmpty from '../../components/base/BaseEmpty.vue';
import BaseError from '../../components/base/BaseError.vue';
import BaseLoading from '../../components/base/BaseLoading.vue';
import BaseModal from '../../components/base/BaseModal.vue';
import BaseTag from '../../components/base/BaseTag.vue';
import FormInput from '../../components/form/FormInput.vue';
import { usePermission } from '../../composables/usePermission';
import { ApiError } from '../../api/client';
import { confirmDanger } from '../../utils/confirm';
import {
  createWorkType,
  deleteWorkType,
  listWorkTypes,
  updateWorkType,
  type WorkType,
} from '../../api/work-types';

const { hasPermission } = usePermission();
const canManage = computed(() => hasPermission('config.admin'));

const items = ref<WorkType[]>([]);
const loading = ref(true);
const error = ref('');
const saving = ref(false);

const formVisible = ref(false);
const editing = ref<WorkType | null>(null);
const form = reactive({
  code: '',
  category: 'A',
  name: '',
  fixedPoints: '',
  defaultDays: '',
  acceptMode: 'sample',
});

const CATEGORY_LABEL: Record<string, string> = {
  A: 'A 类',
  B: 'B 类',
  C: 'C 类',
  D: 'D 类',
  W4: 'W4 类',
};

const categories = computed(() => {
  const grouped = new Map<string, WorkType[]>();
  for (const item of items.value) {
    const list = grouped.get(item.category) ?? [];
    list.push(item);
    grouped.set(item.category, list);
  }
  return [...grouped.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([category, rows]) => ({
      category,
      label: CATEGORY_LABEL[category] ?? category,
      items: rows,
    }));
});

const formInvalid = computed(() => {
  const points = Number(form.fixedPoints);
  const days = Number(form.defaultDays);
  return (
    !form.name.trim() ||
    !Number.isFinite(points) ||
    points < 0 ||
    !Number.isFinite(days) ||
    days < 0.5 ||
    (days * 2) % 1 !== 0 ||
    (editing.value === null &&
      (!form.code.trim() || !form.category.trim()))
  );
});

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载工作类型失败，请稍后重试';
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    items.value = await listWorkTypes();
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    loading.value = false;
  }
}

function openCreate(): void {
  editing.value = null;
  form.code = '';
  form.category = 'A';
  form.name = '';
  form.fixedPoints = '';
  form.defaultDays = '';
  form.acceptMode = 'sample';
  formVisible.value = true;
}

function openEdit(item: WorkType): void {
  if (item.isSystem) return;
  editing.value = item;
  form.code = item.code;
  form.category = item.category;
  form.name = item.name;
  form.fixedPoints = String(item.fixedPoints);
  form.defaultDays = String(item.defaultDays);
  form.acceptMode = item.acceptMode;
  formVisible.value = true;
}

async function submitForm(): Promise<void> {
  if (formInvalid.value || saving.value) return;
  saving.value = true;
  error.value = '';
  try {
    if (editing.value) {
      await updateWorkType(editing.value.id, {
        name: form.name.trim(),
        fixedPoints: Number(form.fixedPoints),
        defaultDays: Number(form.defaultDays),
        acceptMode: form.acceptMode,
      });
    } else {
      await createWorkType({
        code: form.code.trim().toUpperCase(),
        category: form.category.trim().toUpperCase(),
        name: form.name.trim(),
        fixedPoints: Number(form.fixedPoints),
        defaultDays: Number(form.defaultDays),
        acceptMode: form.acceptMode,
      });
    }
    formVisible.value = false;
    await load();
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    saving.value = false;
  }
}

async function toggleActive(item: WorkType): Promise<void> {
  if (saving.value) return;
  saving.value = true;
  try {
    await updateWorkType(item.id, { isActive: !item.isActive });
    await load();
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    saving.value = false;
  }
}

async function remove(item: WorkType): Promise<void> {
  if (item.isSystem) return;
  const confirmed = await confirmDanger(`确认删除工作类型 ${item.name}？`);
  if (!confirmed) return;
  saving.value = true;
  try {
    await deleteWorkType(item.id);
    await load();
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    saving.value = false;
  }
}

onMounted(load);
</script>

<template>
  <section class="work-types-view">
    <header class="work-types-head">
      <div>
        <h1>工作类型与分值</h1>
        <p class="work-types-subtitle">按类别维护工作类型、分值与验收方式</p>
      </div>
      <BaseButton
        v-if="canManage"
        type="button"
        variant="primary"
        size="sm"
        @click="openCreate"
      >
        新增工作类型
      </BaseButton>
    </header>

    <BaseError v-if="!canManage" description="无权限配置工作类型（403）" />

    <BaseLoading v-else-if="loading" size="lg" text="工作类型加载中..." />
    <BaseError v-else-if="error" retryable :description="error" @retry="load" />
    <BaseEmpty v-else-if="items.length === 0" description="暂无工作类型" />

    <template v-else>
      <section
        v-for="group in categories"
        :key="group.category"
        class="work-type-group"
      >
        <h2>{{ group.label }}</h2>
        <div class="work-types-table-wrap">
          <table class="work-types-table">
            <thead>
              <tr>
                <th>名称</th>
                <th>类型编码</th>
                <th>分值</th>
                <th>默认人天</th>
                <th>验收方式</th>
                <th>状态</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in group.items" :key="item.id">
                <td>{{ item.name }}</td>
                <td class="type-code">{{ item.code }}</td>
                <td>{{ item.fixedPoints }}</td>
                <td>{{ item.defaultDays }}</td>
                <td>{{ item.acceptMode === 'full' ? '全验' : '抽检' }}</td>
                <td>
                  <BaseTag :color="item.isActive ? 'success' : 'default'" size="sm">
                    {{ item.isActive ? '启用' : '停用' }}
                  </BaseTag>
                </td>
                <td class="row-actions">
                  <BaseButton
                    type="button"
                    variant="secondary"
                    size="sm"
                    :disabled="saving"
                    @click="toggleActive(item)"
                  >
                    {{ item.isActive ? '停用' : '启用' }}
                  </BaseButton>
                  <template v-if="!item.isSystem">
                    <BaseButton
                      type="button"
                      variant="secondary"
                      size="sm"
                      :disabled="saving"
                      @click="openEdit(item)"
                    >
                      编辑
                    </BaseButton>
                    <BaseButton
                      type="button"
                      variant="danger"
                      size="sm"
                      :disabled="saving"
                      @click="remove(item)"
                    >
                      删除
                    </BaseButton>
                  </template>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </template>

    <BaseModal
      v-model:visible="formVisible"
      :title="editing ? '编辑工作类型' : '新增工作类型'"
      :footer="false"
    >
      <form class="work-type-form" @submit.prevent="submitForm">
        <FormInput
          v-model="form.code"
          label="类型编码"
          :disabled="editing !== null"
          required
        />
        <FormInput
          v-model="form.category"
          label="类别"
          :disabled="editing !== null"
          required
        />
        <FormInput v-model="form.name" label="名称" required />
        <FormInput v-model="form.fixedPoints" label="分值" type="number" required />
        <FormInput v-model="form.defaultDays" label="默认人天" type="number" required />
        <label class="native-label">
          <span>验收方式</span>
          <select v-model="form.acceptMode">
            <option value="sample">抽检</option>
            <option value="full">全验</option>
          </select>
        </label>
        <div class="work-type-actions">
          <BaseButton type="button" variant="secondary" size="sm" @click="formVisible = false">
            取消
          </BaseButton>
          <BaseButton
            type="submit"
            variant="primary"
            size="sm"
            :disabled="formInvalid || saving"
            :loading="saving"
          >
            保存
          </BaseButton>
        </div>
      </form>
    </BaseModal>
  </section>
</template>

<style scoped>
.work-types-view {
  display: flex;
  flex-direction: column;
  gap: 11px;
}

.work-types-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px;
}

.work-types-head h1 {
  font-size: 20px;
  font-weight: 600;
}

.work-types-subtitle {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--muted);
}

.work-type-group {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.work-type-group h2 {
  font-size: 12px;
  font-weight: 600;
}

.work-types-table-wrap {
  overflow-x: auto;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.work-types-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 11.5px;
}

.work-types-table th {
  padding: 8px 10px;
  text-align: left;
  font-size: 10.5px;
  color: var(--muted);
  background: var(--surface-2);
  border-bottom: 1px solid var(--border);
  white-space: nowrap;
}

.work-types-table td {
  padding: 8px 10px;
  border-bottom: 1px solid var(--border);
  color: var(--fg-2);
}

.work-types-table tr:last-child td {
  border-bottom: 0;
}

.type-code {
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--muted);
}

.row-actions {
  display: flex;
  gap: 5px;
  flex-wrap: wrap;
}

.work-type-form {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.native-label {
  display: flex;
  flex-direction: column;
  gap: 3px;
  font-size: 10.5px;
  color: var(--muted);
}

.native-label select {
  height: 32px;
  padding: 0 8px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface);
  color: var(--fg);
  font-size: 11.5px;
}

.work-type-actions {
  display: flex;
  justify-content: flex-end;
  gap: 6px;
}
</style>

```
<<<END>>>

<<<FILE path="apps/web/src/components/settings/users.spec.ts">>>
```
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { defineComponent, h } from 'vue';

const { replaceMock } = vi.hoisted(() => ({ replaceMock: vi.fn() }));

vi.mock('vue-router', async () => {
  const { defineComponent, h } = await import('vue');
  return {
    useRoute: () => ({ path: '/settings/users', params: {} }),
    useRouter: () => ({ replace: replaceMock }),
    RouterLink: defineComponent({
      name: 'RouterLink',
      props: { to: { type: String, required: true } },
      setup(props, { slots }) {
        return () => h('a', { href: props.to }, slots.default?.());
      },
    }),
    RouterView: defineComponent({
      name: 'RouterView',
      setup() {
        return () => null;
      },
    }),
  };
});
vi.mock('../../utils/confirm', () => ({
  confirmDanger: vi.fn(),
  confirmAction: vi.fn(),
}));
vi.mock('../../api/users', () => ({
  listUsers: vi.fn(),
  getUser: vi.fn(),
  createUser: vi.fn(),
  updateUser: vi.fn(),
  setUserStatus: vi.fn(),
  resetUserPassword: vi.fn(),
}));

import SettingsLayout from '../../views/settings/SettingsLayout.vue';
import UsersView from '../../views/settings/UsersView.vue';
import {
  listUsers,
  resetUserPassword,
  setUserStatus,
} from '../../api/users';
import { confirmDanger } from '../../utils/confirm';
import type { User } from '../../api/users';
import { useSessionStore } from '../../stores/session';

const mockedList = vi.mocked(listUsers);
const mockedStatus = vi.mocked(setUserStatus);
const mockedReset = vi.mocked(resetUserPassword);
const mockedConfirm = vi.mocked(confirmDanger);

const TeleportStub = defineComponent({
  name: 'TeleportStub',
  setup(_, { slots }) {
    return () => h('div', { class: 'teleport-stub' }, slots.default?.());
  },
});

function user(overrides: Partial<User> = {}): User {
  return {
    id: 1,
    username: 'alice',
    displayName: '爱丽丝',
    email: 'alice@example.com',
    phone: null,
    status: 'active',
    primaryRoleId: 1,
    primaryRoleCode: 'engineer',
    kpiRoleId: 2,
    kpiRoleCode: 'engineer',
    orgUnitId: null,
    orgUnitName: null,
    wecomUserid: null,
    mustChangePassword: false,
    createdAt: '2026-12-14T10:00:00Z',
    ...overrides,
  };
}

function setupStore(permissions: string[]) {
  const pinia = createPinia();
  setActivePinia(pinia);
  const store = useSessionStore();
  store.$patch({
    user: {
      id: 1,
      username: 'alice',
      displayName: '爱丽丝',
      mustChangePassword: false,
    },
    roles: ['boss'],
    permissions,
  });
  return pinia;
}

function mountUsers(pinia: ReturnType<typeof createPinia>) {
  return mount(UsersView, {
    global: { plugins: [pinia], stubs: { Teleport: TeleportStub } },
  });
}

function buttonByText(wrapper: ReturnType<typeof mount>, text: string) {
  return wrapper.findAll('button').find((button) => button.text().includes(text));
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedConfirm.mockResolvedValue(true);
  mockedList.mockResolvedValue({
    items: [user()],
    page: 1,
    pageSize: 20,
    total: 1,
  });
  mockedStatus.mockResolvedValue(user({ status: 'disabled' }));
  mockedReset.mockResolvedValue({ temporaryPassword: 'Temp#12345' });
});

describe('users page', () => {
  it('设置台导航与用户列表、弹窗、停用调用', async () => {
    const pinia = setupStore(['settings.view', 'user.manage']);
    const layout = mount(SettingsLayout, {
      global: {
        plugins: [pinia],
        stubs: {
          RouterLink: defineComponent({
            props: ['to'],
            setup(props, { slots }) {
              return () => h('a', { href: String(props.to) }, slots.default?.());
            },
          }),
          RouterView: true,
        },
      },
    });
    expect(layout.text()).toContain('用户与权限');
    expect(layout.text()).toContain('规则与配置');
    expect(layout.text()).toContain('用户管理');

    const wrapper = mountUsers(pinia);
    await flushPromises();
    expect(wrapper.text()).toContain('alice');
    expect(wrapper.text()).toContain('爱丽丝');

    await buttonByText(wrapper, '新建用户')?.trigger('click');
    await flushPromises();
    expect(wrapper.find('.user-form').exists()).toBe(true);

    await buttonByText(wrapper, '编辑')?.trigger('click');
    await flushPromises();
    expect(wrapper.find('.user-form').exists()).toBe(true);

    const disable = buttonByText(wrapper, '停用');
    expect(disable?.attributes('disabled')).toBeUndefined();
    await disable?.trigger('click');
    await flushPromises();
    expect(mockedStatus).toHaveBeenCalledWith(1, 'disabled');
  });

  it('无 settings.view 时跳转 403', async () => {
    const pinia = setupStore(['user.manage']);
    const layout = mount(SettingsLayout, {
      global: { plugins: [pinia], stubs: { RouterView: true } },
    });
    await flushPromises();
    expect(layout.text()).toContain('无权限访问设置台');
    expect(replaceMock).toHaveBeenCalledWith('/403');
  });
});

describe('last boss hint', () => {
  it('最后一个 BOSS 停用按钮禁用并提示', async () => {
    mockedList.mockResolvedValue({
      items: [user({ username: 'boss1', primaryRoleCode: 'boss' })],
      page: 1,
      pageSize: 20,
      total: 1,
    });
    const wrapper = mountUsers(setupStore(['settings.view', 'user.manage']));
    await flushPromises();
    const disable = buttonByText(wrapper, '停用');
    expect(disable?.attributes('disabled')).toBeDefined();
    expect(wrapper.text()).toContain('不能停用最后一个 BOSS');
  });
});

describe('reset password once', () => {
  it('临时密码关闭后不再显示', async () => {
    const wrapper = mountUsers(setupStore(['settings.view', 'user.manage']));
    await flushPromises();

    await buttonByText(wrapper, '重置密码')?.trigger('click');
    await flushPromises();
    expect(wrapper.text()).toContain('Temp#12345');

    await buttonByText(wrapper, '关闭')?.trigger('click');
    await flushPromises();
    expect(wrapper.text()).not.toContain('Temp#12345');

    mockedReset.mockReturnValue(new Promise(() => undefined));
    await buttonByText(wrapper, '重置密码')?.trigger('click');
    await flushPromises();
    expect(wrapper.text()).not.toContain('Temp#12345');
  });
});

```
<<<END>>>

<<<FILE path="apps/web/src/views/settings/WorkTypesView.spec.ts">>>
```
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { defineComponent, h } from 'vue';

vi.mock('../../utils/confirm', () => ({
  confirmDanger: vi.fn(),
}));
vi.mock('../../api/work-types', () => ({
  listWorkTypes: vi.fn(),
  createWorkType: vi.fn(),
  updateWorkType: vi.fn(),
  deleteWorkType: vi.fn(),
}));

import WorkTypesView from './WorkTypesView.vue';
import {
  createWorkType,
  deleteWorkType,
  listWorkTypes,
  updateWorkType,
} from '../../api/work-types';
import { confirmDanger } from '../../utils/confirm';
import type { WorkType } from '../../api/work-types';
import { ApiError } from '../../api/client';
import { useSessionStore } from '../../stores/session';

const mockedList = vi.mocked(listWorkTypes);
const mockedCreate = vi.mocked(createWorkType);
const mockedUpdate = vi.mocked(updateWorkType);
const mockedDelete = vi.mocked(deleteWorkType);
const mockedConfirm = vi.mocked(confirmDanger);

const TeleportStub = defineComponent({
  name: 'TeleportStub',
  setup(_, { slots }) {
    return () => h('div', { class: 'teleport-stub' }, slots.default?.());
  },
});

function workType(overrides: Partial<WorkType>): WorkType {
  return {
    id: 1,
    code: 'A_DEV',
    name: '开发任务',
    category: 'A',
    fixedPoints: 10,
    defaultDays: 1,
    acceptMode: 'full',
    dodTemplate: [],
    isSystem: true,
    isActive: true,
    ...overrides,
  };
}

const ITEMS: WorkType[] = [
  ...Array.from({ length: 7 }, (_, index) =>
    workType({
      id: index + 1,
      code: `A_${index + 1}`,
      name: `A 类型 ${index + 1}`,
      category: 'A',
    }),
  ),
  ...Array.from({ length: 5 }, (_, index) =>
    workType({
      id: 10 + index,
      code: `B_${index + 1}`,
      name: `B 类型 ${index + 1}`,
      category: 'B',
      fixedPoints: 5,
    }),
  ),
  ...Array.from({ length: 4 }, (_, index) =>
    workType({
      id: 20 + index,
      code: `C_${index + 1}`,
      name: `C 类型 ${index + 1}`,
      category: 'C',
      fixedPoints: 8,
    }),
  ),
  workType({ id: 30, code: 'D_1', name: 'D 类型 1', category: 'D' }),
  workType({ id: 31, code: 'W4_1', name: 'W4 类型 1', category: 'W4' }),
  workType({
    id: 100,
    code: 'CUSTOM_1',
    name: '自定义类型',
    category: 'A',
    isSystem: false,
  }),
];

function mountView(permissions: string[] = ['config.admin']) {
  const pinia = createPinia();
  setActivePinia(pinia);
  useSessionStore().$patch({ permissions });
  return mount(WorkTypesView, {
    global: { plugins: [pinia], stubs: { Teleport: TeleportStub } },
  });
}

function buttonByText(wrapper: ReturnType<typeof mount>, text: string) {
  return wrapper.findAll('button').find((button) => button.text() === text);
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedConfirm.mockResolvedValue(true);
  mockedList.mockResolvedValue(ITEMS);
  mockedUpdate.mockResolvedValue(ITEMS[0]!);
  mockedDelete.mockResolvedValue(undefined);
  mockedCreate.mockResolvedValue(workType({ id: 101, isSystem: false }));
});

describe('work types page', () => {
  it('按类别分组渲染 19 项', async () => {
    const wrapper = mountView();
    await flushPromises();
    expect(wrapper.findAll('tbody tr')).toHaveLength(ITEMS.length);
    expect(wrapper.text()).toContain('A 类');
    expect(wrapper.text()).toContain('B 类');
    expect(wrapper.text()).toContain('C 类');
    expect(wrapper.text()).toContain('D 类');
    expect(wrapper.text()).toContain('W4 类');
  });

  it('默认类型无编辑/删除，自定义类型有', async () => {
    const wrapper = mountView();
    await flushPromises();

    const systemRow = wrapper
      .findAll('tbody tr')
      .find((row) => row.text().includes('A 类型 1'));
    expect(systemRow?.text()).not.toContain('编辑');
    expect(systemRow?.text()).not.toContain('删除');

    const customRow = wrapper
      .findAll('tbody tr')
      .find((row) => row.text().includes('自定义类型'));
    expect(customRow?.text()).toContain('编辑');
    expect(customRow?.text()).toContain('删除');
  });

  it('停用默认类型调用 updateWorkType，删除自定义类型二次确认', async () => {
    const wrapper = mountView();
    await flushPromises();

    const systemRow = wrapper
      .findAll('tbody tr')
      .find((row) => row.text().includes('A 类型 1'));
    const disable = systemRow
      ?.findAll('button')
      .find((button) => button.text() === '停用');
    await disable?.trigger('click');
    await flushPromises();
    expect(mockedUpdate).toHaveBeenCalledWith(1, { isActive: false });

    const customRow = wrapper
      .findAll('tbody tr')
      .find((row) => row.text().includes('自定义类型'));
    const remove = customRow
      ?.findAll('button')
      .find((button) => button.text() === '删除');
    await remove?.trigger('click');
    await flushPromises();
    expect(mockedConfirm).toHaveBeenCalled();
    expect(mockedDelete).toHaveBeenCalledWith(100);
  });

  it('新增工作类型提交参数正确', async () => {
    const wrapper = mountView();
    await flushPromises();

    await buttonByText(wrapper, '新增工作类型')?.trigger('click');
    await flushPromises();
    const form = wrapper.find('.work-type-form');
    const inputs = form.findAll('input');
    await inputs[0]?.setValue('CUSTOM_2');
    await inputs[1]?.setValue('A');
    await inputs[2]?.setValue('新增类型');
    await inputs[3]?.setValue('9');
    await inputs[4]?.setValue('1.5');
    await form.trigger('submit');
    await flushPromises();

    expect(mockedCreate).toHaveBeenCalledWith({
      code: 'CUSTOM_2',
      category: 'A',
      name: '新增类型',
      fixedPoints: 9,
      defaultDays: 1.5,
      acceptMode: 'sample',
    });
  });

  it('ApiError 显示错误状态', async () => {
    mockedList.mockRejectedValue(
      new ApiError({
        code: 'PERM_FORBIDDEN',
        message: '无权访问工作类型',
        status: 403,
      }),
    );
    const wrapper = mountView();
    await flushPromises();
    expect(wrapper.text()).toContain('无权访问工作类型');
  });

  it('无 config.admin 显示无权限', async () => {
    const wrapper = mountView([]);
    await flushPromises();
    expect(wrapper.text()).toContain('无权限配置工作类型');
  });
});

```
<<<END>>>