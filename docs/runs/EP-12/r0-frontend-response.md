# EP-12 第 0 轮 frontend 原始回复（2026-12-16 00:31:35 北京时间）

<details><summary>思考过程</summary>

我们需要先明确任务：EP-12 内容需求页迁移到 Element Plus。可写文件范围：
- apps/web/src/views/ContentDemandView.vue
- apps/web/src/components/content/**

禁止修改：api、package.json、router、stores、layouts 等。规格中有提到更新测试文件 content-demand.spec.ts，但测试文件在可写范围内吗？内容需求组件 content 目录下，所以 apps/web/src/components/content/content-demand.spec.ts 是可写的，因为范围包括 components/content/**。任务卡说“只写允许范围内的文件”，spec 要求更新测试。所以可写包括测试。注意测试文件现有在 apps/web/src/components/content/content-demand.spec.ts，所以可写。

需要严格按 EP-12.md 实现。我们必须在可写范围内重写文件。不允许修改 ContentDemandActions.vue（规格明确不改文件内容，但任务卡范围包含 components/content/**，但规格要求不修改此文件。应该不动它。可写范围并不强制必须写。我们只输出需要修改的文件：ContentDemandView.vue、ContentDemandAssignDialog.vue、ContentDemandForm.vue、ContentDemandReviewDialog.vue、content-demand.spec.ts。ContentDemandActions.vue 不输出。注意 spec 说文件保留不修改。但审核可能检查 git diff 是否包含，所以不输出即不改。

需要理解现有测试，需要确保测试通过。我们需要写新的 test spec。测试目前是手写组件，但迁移后视图不同。需要确保测试通过。当前测试已经 mock content API，但还没 mock confirm。需要新增 mock。要求不要 stub Teleport，使用 attachTo body。ElementPlus 全局插件。

注意：模板中不能使用 `primaryAction(row)!.type` 这种非空断言在模板中或许可以，但类型上有问题？我们可以使用函数，避免使用 `!` 在模板。规格要求 asDemand 函数。需要避免在模板标签名上写泛型。在 el-table 插槽使用 row 是 any? 实际上 Element Plus 表格插槽 row 是 any? 在 Vue 模板中类型宽松。但我们需要在脚本里定义类型。

我们需要确保 lint 通过。尤其 TypeScript 严格。不要使用 any/@ts-ignore/v-html。Element Plus 类型可能复杂。

考虑测试：测试使用 `buttonByText`，现在按钮可能在 el-dropdown 里。需要适配。

先设计 ContentDemandView.vue：

结构：
- script setup: imports from vue; import { ElMessage } from 'element-plus'; import { ArrowDown } from '@element-plus/icons-vue'; import confirm functions; import API functions.
- permission computed.
- reactive state: items, page, pageSize, total, statusFilter, keyword, loading, error, submitting.
- dialogs visibility.
- canView/canCreate computed.
- currentUserId, permissions computed.
- STATUS_META and KIND_LABEL same but maybe type? color not used maybe still needed for statusDotClass mapping. 保留 color.
- STATUS_OPTIONS.
- functions: statusMeta, statusDotClass, messageOf, load, runAction (use ElMessage.success), submitCreate, openReview/openAssign, submitReview, submitAssign, handleClaim, handleWithdraw, handleConfirmPublish, handleDelete, handlePrimaryAction, handleSecondaryAction, primaryAction, secondaryActions, canReview, canAssign, canClaim, canWithdraw, canConfirmPublish, canDelete, asDemand, handlePageChange.
- `primaryAction(demand: ContentDemand): { key: string; label: string; type: 'primary' | 'danger' | 'default' } | null`.
- `secondaryActions(demand: ContentDemand): { key: string; label: string; danger?: boolean }[]`.

注意权限函数参数 demand。由于 currentUserId 和 permissions 使用 computed refs; 可在函数内读取。

Can review etc based on demand submitted status and current user.

Template:
- section class content-demand.
- header with title, subtitle, el-button if canCreate type primary @click createVisible=true. Button 文案 "新建内容需求".
- el-alert if !canView.
- template v-else:
  - filter row: el-input and el-select.
  - error alert if error.
  - loading: el-skeleton rows=6 animated.
  - empty: el-empty description 暂无内容需求.
  - template v-else: el-table data items; columns as spec.
  - el-pagination.
- dialogs: el-dialog create, review, assign using components.

注意 filter 区域：加载条件顺序：先 loading 再 error 再 empty。`v-if="loading"` skeleton, `v-else-if="error"` alert, `v-else-if="items.length===0"` empty, `v-else` table. 但 spec 的 4.2 判断顺序是先 loading, then error? Actually table shows loading if loading; error if loading false && error; empty if loading false && error=='' && items.length==0. In template, if loading true show skeleton, else if error show alert, else if items len 0 show empty, else table. Good.

Error 需要 alert + 重试按钮. We'll have a div with el-alert and el-button.

Filter: el-input with v-model keyword, clearable, @keyup.enter load, @clear load. el-select v-model statusFilter clearable @change load. But note: statusFilter empty string might be issue with clearable: it sets ''? Actually v-model with empty string; okay. We can use clearable, placeholder "全部状态". Options from STATUS_OPTIONS.

Table columns:
- demandNo width 150: <span class="demand-no">
- title min-width 200 show-overflow-tooltip.
- kind width 90.
- expectedAt width 120.
- submitterId width 90.
- status width 110: status-cell with dot and label.
- operation width 160 fixed right.

Template for operations:
```
<el-table-column label="操作" width="160" fixed="right">
  <template #default="{ row }">
    <div class="row-actions">
      <el-button
        v-if="primaryAction(asDemand(row))"
        :type="(primaryAction(asDemand(row)) as any)?.type === 'danger' ? 'danger' : primaryAction(asDemand(row))?.type === 'default' ? 'default' : 'primary'"
...
```
但避免 any。我们可以定义函数 `primaryButtonType(demand: ContentDemand): 'primary' | 'danger' | 'default'` 返回 type，然后直接用。但 spec 里说 primaryAction 返回 object with type. 但类型我们可以用 `'primary' | 'danger' | 'default'` directly as `ButtonType`? Element Plus button type includes ''? We can use `:type="primaryAction(asDemand(row))?.type ?? 'primary'"` but default might be 'default' which is not valid? Element Plus button type 可以传 "primary" | "success" | "warning" | "danger" | "info" | "text" | "default"? Let's check. Type prop allows "" or "default". In Element Plus, `type` 可以是 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'text' | '' (empty). Actually docs: type: 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'text' | '' (default is ''); 'default' is not a valid type? I think older docs allow 'default'? Element plus 2.x: type 可选项：primary / success / warning / danger / info / text / '' (default). There is no 'default'. But spec uses type 'default' in object. We can map default to ''. To be safe, use `:type="primaryAction(asDemand(row))?.type === 'danger' ? 'danger' : primaryAction(asDemand(row))?.type === 'default' ? '' : 'primary'"`. But primaryAction type includes 'primary' | 'danger' | 'default'. For primary use 'primary'. It might be okay to pass 'default' as type? I'd rather convert.

Better function `primaryButtonType(demand: ContentDemand): 'primary' | 'danger' | 'default' | '' { const action = primaryAction(demand); if (!action) return 'primary'; if (action.type === 'danger') return 'danger'; if (action.type === 'default') return ''; return 'primary'; }`.

Then template:
```
<el-button
  v-if="primaryAction(asDemand(row))"
  :type="primaryButtonType(asDemand(row))"
  size="small"
  @click="handlePrimaryAction(asDemand(row), primaryAction(asDemand(row))!.key)"
>
  {{ primaryAction(asDemand(row))!.label }}
</el-button>
```
But `primaryAction(row)!` cannot be used in template maybe allows but Vue template expressions don't support non-null assertion? Vue template expressions are TypeScript? Actually when using `<script setup lang="ts">`, template type-checking with vue-tsc may handle non-null assertion? I think it's not allowed in template. Avoid `!` in template. Use variable:
```
<template #default="{ row }">
  <div class="row-actions">
    <el-button
      v-if="primaryAction(asDemand(row))"
      :type="primaryButtonType(asDemand(row))"
      size="small"
      @click="handlePrimaryAction(asDemand(row), primaryActionKey(asDemand(row))"
    >
      {{ primaryActionLabel(asDemand(row)) }}
    </el-button>
    ...
```
We can define helper functions:
- `primaryActionKey(demand: ContentDemand): string` return primaryAction(demand)?.key ?? '';
- `primaryActionLabel(demand: ContentDemand): string` return primaryAction(demand)?.label ?? '';
Then no non-null assertion.

For dropdown: `@command="(key: string) => handleSecondaryAction(row, key)"` but in template with Vue 3.3? We can use `@command="handleDropdownCommand(row, $event)"`? Element Plus dropdown command emits command value. We can define `function handleDropdownCommand(demand: ContentDemand, key: string)`. But template can do `@command="(command: string) => handleSecondaryAction(asDemand(row), command)"`. There is potential TS issue with inline arrow. We can define method `onCommand(row: unknown, key: string)` in script:
```
function handleSecondaryCommand(row: unknown, key: string): void {
  void handleSecondaryAction(asDemand(row), key);
}
```
Template: `@command="(key: string) => handleSecondaryCommand(row, key)"` may compile. Simpler: `@command="handleSecondaryCommand(row, $event)"` but $event is command? Element Plus dropdown `@command` emits command value. So `@command="handleSecondaryCommand(row, $event)"`. In function handleSecondaryCommand(row: unknown, key: string). This works.

For dropdown items with `:class="{ 'danger-item': action.danger }"` we can use custom class.

Need `ArrowDown` import from @element-plus/icons-vue.

Status dots CSS classes as spec.

Need `asDemand(row: unknown): ContentDemand { return row as ContentDemand; }` - type assertion is allowed? 说不用大范围断言，这个算 small? It is okay per spec. We can cast from unknown.

Potential issue: Element Plus table row slot type is `DefaultRow` which is `Record<string, any>`? But we can just use `unknown` cast.

Now components:

ContentDemandForm.vue: use el-form. Need to validate. Could use el-form rules but spec expects computed errors and invalid. We can keep computed errors using manual validation and show error manually. Use el-form with `:model="form"` and `label-position="top"`. Each el-form-item with required and error prop? We can use `:error="errors.title"` or just show error below. Element Plus FormItem has `error` prop. We can set `:error="errors.title"` and `required`. But if error empty, no error. We can use `:error="errors.title || undefined"`? Actually prop `error` string; empty string may show nothing? It's fine. We can also use `show-message` manually. But simpler: use `:error="errors.title"` on form-item. Need import type FormInstance? Not needed.

Element Plus form model reactive with title, audience, expectedAt, kind, refs, format. expectedAt date picker value-format YYYY-MM-DD, type date. For refs, use textarea, but splitting newlines. el-input type textarea rows 3.

Kind select options all 6.

Rules: submit button disabled invalid or submitting; loading state.

`@submit.prevent="submit"` on el-form? el-form doesn't have submit event; use native `@submit.prevent` on `<form>`? We can use plain form wrapping inside el-dialog? Actually the component is used inside el-dialog in ContentDemandView; we can have root `<form @submit.prevent="submit">` and inside el-form as display. Or just use el-form with our own submit button and no native submit. We'll use `<el-form @submit.prevent>` maybe works? Element Plus form component emits no submit but event fallthrough? Better use a `<div>` with `@keyup.enter` not necessary. Template root can be `<form class="content-form" @submit.prevent="submit">` containing el-form. But el-form itself renders form? Actually `<el-form>` renders `<form>`? Element Plus el-form renders `<form>` element when not inline? I think el-form renders `<form>`? In Element Plus 2.x, `<el-form>` renders a `form` element with class `el-form`. It probably renders a `<form>`. To be safe, use root `<div>` and button `native-type="button"`? But our button can be `native-type="submit"` if root form. Could use `@keyup.enter` not needed. For simplicity, use `<form @submit.prevent="submit">` root and inside use `el-form` with `@submit.prevent`? can't nest. Use `<el-form :model="form" label-position="top" @submit.prevent="submit">` and button `native-type="submit"`. It should work if el-form renders form. If not, button click still works because @click on button? We'll add `@click="submit"` to button instead of submit type? Spec says use submit button disabled. We can set button `native-type="button"` and `@click="submit"`. This avoids relying on native submit. But spec says button type submit? Not strict. Better follow: `native-type="submit"` and root form.

Implement root `<form @submit.prevent="submit">` and inside el-form as display. But nested forms invalid HTML. Could use `el-form` as root with `@submit.prevent="submit"` and inside buttons with native-type submit. I'll use `el-form` root with `@submit.prevent="submit"` and `:model="form"`. Since `el-form` renders form, okay.

Form component root `<el-form class="content-form" :model="form" label-position="top" @submit.prevent="submit">`? Actually event listener `@submit` on component should listen to native submit if inherited? The form component emits no submit, but if el-form renders form, the listener is on component root? It may be considered fallthrough. We can use `@submit.prevent` possibly. But to be safe, not rely on native submit; use button `@click="submit"` and `native-type="button"`. But then pressing Enter in input won't submit; not required. We'll use button @click.

Thus form root can be `div` and button native-type=primary? We'll use `el-button type="primary" native-type="button" :loading="submitting" :disabled="invalid||submitting" @click="submit"`. That's okay.

But spec DoD wants greps maybe not specific about native-type. Fine.

Form component needs reset? It uses props.initial. Since component gets recreated when dialog v-if? Actually dialog always mounted? `createVisible` false but el-dialog may render content only when opened? Element Plus Dialog lazy? It uses `destroy-on-close` if set? We can set `destroy-on-close`? Not necessary for task. But to ensure form reinitializes when opened, ContentDemandView can use `v-if="createVisible"` inside dialog? Not required. The original BaseModal probably kept content. We'll follow same: el-dialog v-model, component inside always rendered? el-dialog renders content when opened? Element Plus `el-dialog` doesn't default destroy; it renders content when first opened? It may render content but hidden. So form fields maintain state. That's okay. If users open form multiple times, values persist, which might be okay. Could set `destroy-on-close` to reset. Not specified. Good.

ContentDemandAssignDialog.vue: use el-dialog root with `v-model`? We need `v-model:visible` in parent, so this component should emit update:visible. We have props visible. Could use `:model-value="visible" @update:model-value="handleVisibleChange"`. Simplify: inside component, use `<el-dialog :model-value="visible" @update:model-value="handleClose" ...>`? We need when update to false emit cancel. So define:
```
function handleVisibleChange(visible: boolean): void {
  if (!visible) emit('cancel');
}
```
Use `:model-value="visible"` and `@update:modelValue="handleVisibleChange"`. But parent does `v-model:visible="assignVisible"` and will also update prop, so our emit cancel will cause parent to set false. That's fine. But if user clicks X, el-dialog emits update:modelValue false, we call handleVisibleChange(false) -> emit cancel. The parent sets assignVisible=false. Good.
Need `:close-on-click-modal="false"`.

Inside el-dialog title "指派内容需求", width maybe 460px. Content el-form label-position top with el-input v-model assignee type number min? Use `type="number"`. But v-model as string, computed assigneeId from Number. Show error. Buttons cancel and confirm. Buttons `@click`.

Form: assignee input. We can use `el-input v-model="assignee" type="number" min="1" placeholder="请输入用户 ID"` and `@keyup.enter="submit"` maybe.

ContentDemandReviewDialog.vue: similar el-dialog with select result and reason textarea. Use el-form label top. Buttons.

ContentDemandActions.vue untouched.

Now tests: need update test spec. Existing test spec is in components/content. We need to rewrite with Element Plus.

We'll need to mock confirm utils. Use `vi.mock('../../utils/confirm', () => ({ confirmDanger: vi.fn(), confirmAction: vi.fn() }))` then import as mocked. But path relative from spec to utils: components/content/content-demand.spec.ts to utils: ../../utils/confirm. Use relative.

Need mock content API already.

Need import ElementPlus from 'element-plus'. Then mount with `global: { plugins: [pinia, ElementPlus] }` and `attachTo: document.body`.

But also session store with Pinia.

Need update buttonByText helper: query all buttons, return matching text. With Element Plus buttons may have text including whitespace. Use `.find((button) => button.text().includes(text))`.

Tests must cover existing and new. We must ensure no stubs Teleport. Use attachTo body.

But el-dropdown menus teleport to body by default? Element Plus dropdown has `teleported` true default. In jsdom, okay. To test dropdown, after mount and flush, click "更多" button, need wait. We can use `await flushPromises()` and `document.body.querySelector`. But we can also query wrapper. Since dropdown menu teleports to body, test needs document.body. We can find in document.body. Need attachTo document body. We can set attachTo document.body in mount. Then after click 更多, find dropdown items via document.body. Use `document.body.textContent?.includes('指派')` etc. But better using `document.querySelectorAll('.el-dropdown-menu__item')`.

El-dropdown items render as li? Element Plus dropdown item is li with class `el-dropdown-menu__item`. We can find by text.

Need ensure confirmation mocks return false by default for cancel tests; then set true for confirm delete.

We need avoid duplicate mount leakage; use `afterEach(() => { document.body.innerHTML = ''; })` maybe. But vi.clearAllMocks resets mocks but not their return values; we can set desired in beforeEach. But if we set `confirmDanger.mockResolvedValue(false)` in beforeEach and some tests override true. Should clear.

Need import `confirmDanger, confirmAction` as mocked. Use `vi.mocked(confirmDanger)`.

Potential issue: ElementPlus components may rely on ResizeObserver not present in jsdom? Element Plus may require ResizeObserver; but existing tests likely pass with Element Plus globally? Maybe main.ts registers Element Plus. In test, we import and register. jsdom may not have ResizeObserver; Element Plus might use it for table? Could cause warnings but not fatal. There might be global setup in app. We'll assume okay.

Need ensure no `any`. In test types, using `ReturnType<typeof mount>` is okay.

Test cases:
1. existing first case: "销售/经理/工程师按权限显示操作，提交人看不到评估". We need adapt:
- sales mountView with content.request.create and demand submitted. `buttonByText(sales, '新建内容需求')` defined. Evaluate etc undefined. Withdrawn button should be defined? For submitted demand by current user (id 9) status submitted, submitterId 9, primary action is withdraw because canWithdraw true, canDelete? sales has no delete. So primary action is withdraw (default type). The button should show "撤回". Good.
- But "撤回" is primary action, not more. In existing test asserts buttonByText(sales, '撤回') defined.
- Manager mountActions no longer exists? ContentDemandActions removed from view but test still mounts ContentDemandActions component separately. Existing test has mountActions function using ContentDemandActions component. We should keep it to test component (still unchanged). The spec says ContentDemandActions.vue file not modified. So existing tests that mount ContentDemandActions directly can remain. We'll keep mountActions function and those tests. But now we also need view-based actions. We can keep existing mountActions tests. The first test currently includes both sales via mountView and manager via mountActions. We can preserve that. But the assertion about engineer expecting claim in view? Actually first test also has engineer component? Let's examine existing first test:
```
const sales = mountView(['sales_ops'], ['content.request.create'], [demand()]);
await flushPromises();
expect(buttonByText(sales, '新建内容需求')).toBeDefined();
expect(buttonByText(sales, '评估')).toBeUndefined();
expect(buttonByText(sales, '指派')).toBeUndefined();
expect(buttonByText(sales, '认领')).toBeUndefined();
expect(buttonByText(sales, '撤回')).toBeDefined();

const manager = mountActions(demand(), 5, ['content.request.review', 'content.request.assign', 'content.request.claim']);
expect(buttonByText(manager, '评估')).toBeDefined();

const pooled = mountActions(demand({ status: 'pooled' }), 5, [...]);
expect(buttonByText(pooled, '指派')).toBeDefined();
expect(buttonByText(pooled, '认领')).toBeDefined();
expect(buttonByText(pooled, '评估')).toBeUndefined();

const engineer = mountActions(demand({ status: 'pooled' }), 5, ['content.request.claim']);
expect(buttonByText(engineer, '认领')).toBeDefined();
...
```
This can stay.

2. second test: "列表加载、撤回、认领与新建提交". Need adapt:
- List loaded, title shown.
- Withdraw click: now withdraw is primary action button. Click it; but confirmAction now needs mock. We need set confirmAction to return true for this test. In beforeEach set `mockedConfirmAction.mockResolvedValue(true)`. Then after click, withdraw API called. But click triggers `handleWithdraw` async; need flush. Use await.
- Claim test: engineer pool demand, primary action claim. Click claim (no confirm). claim API called. But ensure permissions has claim and current user not submitter? For demand pooled submitterId 9 but currentUserId=9, canClaim is permission and status pooled; no submitter restriction for claim. So claim button visible. Good.
- Create test: click new button, fill form fields. Now with Element Plus, inputs in rendered dialog. Need find `input` elements. The form includes title, audience, date picker, refs, format. Date picker renders input. Test previously found `.content-form` class and `input` list and setValue. Need adapt: after click new, we wait flush. Then find input fields maybe by placeholder or form item labels. We can use wrapper.findAll('.content-form input') but Element Plus may render multiple inputs. Better set values using component methods? Simpler: use `wrapper.find('input[placeholder="请输入标题"]')` if we add placeholders. Let's add placeholders or aria-label to form inputs to facilitate testing.
In ContentDemandForm, we can add `placeholder` attributes:
- title: placeholder "请输入标题"
- audience: placeholder "请输入目标受众"
- expectedAt date picker: placeholder? For date picker can set placeholder "请选择日期".
- refs: placeholder "每行一个链接"
- format: placeholder "如：图文/视频" (not needed).
But existing test can just query all input[type?]. Element Plus date picker might generate input with readonly. We can set label prop? Use `aria-label`. We can add `prop` on el-form-item and use input placeholder to find. Let's define title input with `placeholder="请输入标题"` and audience `placeholder="请输入目标受众"` and date picker `placeholder="请选择日期"`. Then in test use `wrapper.find('input[placeholder="请输入标题"]')` etc. However date picker input might have placeholder attribute? We can add `placeholder="请选择日期"` on el-date-picker? Element Plus date-picker prop `placeholder` yes.

Then test: `await wrapper.find('input[placeholder="请输入标题"]').setValue('新需求标题')` etc. For date, use `await wrapper.find('input[placeholder="请选择日期"]').setValue('2027-01-01')` but date picker input readonly may not accept setValue? Element Plus date-picker input is readonly, setValue may not work. Existing test used native input type date; now el-date-picker renders readonly input. Could instead set via component vm or input event. Might be tricky. Alternatively in test we can directly set form data through component's exposed? Not easy. We could change test to not fill date? But existing test expects createContentDemand called with title, audience, expectedAt. We need to ensure date set.

Option: in ContentDemandForm use `el-date-picker` with `:editable="true"`? Not ideal. Could use native `input type=date`? But spec requires el-date-picker. We can set date picker to be editable? Element Plus date-picker has `editable` prop default true? In Element Plus 2.x, date picker input is readonly? Actually by default `editable` is true, but I think the input is still readonly unless user types? Let's check: ElDatePicker docs: `editable` whether the input is editable, default true. So input may accept typing. We can setValue. The input might not be readonly. So setValue works. We'll use `wrapper.find('input[placeholder="请选择日期"]').setValue('2027-01-01')` and then event maybe `input` or `change` triggers. `setValue` should update v-model. Then form submit will call create. We need ensure `el-date-picker` value-format YYYY-MM-DD, v-model expects string. Good.

But for `el-select` kind, default is ARTICLE. Fine.

Need to find submit button. We can trigger form submit via clicking submit button text "提交" inside dialog. `buttonByText(wrapper, '提交')?.trigger('click')`. But there could be multiple "提交" buttons? In dialog there is only form submit. Good. Then flush, expect create called with object containing title/audience/expectedAt and kind etc.

3. third test "空态、加载与错误": same concept. Empty shows "暂无内容需求" (el-empty description). Loading shows skeleton; we need update expectation: previously text contains "内容需求加载中". el-skeleton does not have text. We could add a visually hidden text or use `aria-busy`. Spec says loading shows `<el-skeleton :rows="6" animated />`. Test originally expects text "内容需求加载中". To keep existing test case name and assertion intent, we need to ensure loading state has some text "内容需求加载中" perhaps with `<span class="sr-only">内容需求加载中</span>`? But that would be extra. Or adjust test to check skeleton exists. We can't delete or rename existing test cases; but can modify assertions to fit Element Plus, as long as assertion intent maintained? The spec says "保留所有现有用例名与断言意图". So we can update assertion from "内容需求加载中" to checking `wrapper.find('.el-skeleton').exists()` or similar. That preserves intent (loading state). But the test method title remains same. So we can modify. However DoD may have greps? Not specific about this. So we can update test to expect `wrapper.find('.el-skeleton').exists()`. Similarly error. That's okay.

But original test uses `mockedList.mockReturnValue(new Promise(() => undefined))` for loading. With new async, skeleton should render. We can assert `wrapper.find('.el-skeleton').exists()`.

4. fourth test "提交人即使有评估权限也看不到评估按钮" uses mountActions directly; unaffected.

Then new test cases per spec.

Need avoid test duplication and ensure all pass.

Potential issue: The view's `canView` computed depends on `hasPermission`. `usePermission` may read session store. We create pinia and setActivePinia; then use useSessionStore and patch. That should work. But note `usePermission` from composables likely uses session store? It returns permissions computed from session. We patch permissions. Fine.

Now element plus likely requires CSS import, but test jsdom doesn't need. main.ts includes. In test, import ElementPlus from 'element-plus'. Should be fine.

Need confirm mock path: from spec file in components/content, import confirm utils: `import { confirmAction, confirmDanger } from '../../utils/confirm';` after vi.mock? We'll mock before import? In Vitest, `vi.mock` is hoisted, so we can import mocked functions normally.

We'll implement:

```
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import ElementPlus from 'element-plus';
import type { RoleCode } from '@rdw/shared';

vi.mock('../../api/content', () => ({...}));
vi.mock('../../utils/confirm', () => ({
  confirmDanger: vi.fn(),
  confirmAction: vi.fn(),
}));

import ContentDemandActions from './ContentDemandActions.vue';
import ContentDemandView from '../../views/ContentDemandView.vue';
import { ... } from '../../api/content';
import { confirmAction, confirmDanger } from '../../utils/confirm';
...
const mockedConfirmAction = vi.mocked(confirmAction);
const mockedConfirmDanger = vi.mocked(confirmDanger);
```

But `confirmAction` imported is already mock. Good.

Note: the mock of confirm utils from relative path '../../utils/confirm' works. Also the import in ContentDemandView is '../utils/confirm' maybe. In view script, we'll import `confirmDanger, confirmAction` from '../utils/confirm' because view in views dir and utils in src/utils. From view, path is '../utils/confirm'. From components/content, path would be '../../utils/confirm'. Both resolve same module. Vitest mock by resolved id? It matches module path. Should mock both. Good.

Need `vi.mocked(confirmAction)` works.

BeforeEach:
```
beforeEach(() => {
  vi.clearAllMocks();
  mockedList.mockResolvedValue({ items: [], page: 1, pageSize: 20, total: 0 });
  mockedCreate.mockResolvedValue(demand());
  mockedWithdraw.mockResolvedValue(demand({ status: 'withdrawn' }));
  mockedClaim.mockResolvedValue(demand({ status: 'claimed' }));
  mockedConfirmAction.mockResolvedValue(true);
  mockedConfirmDanger.mockResolvedValue(false);
});
```
But `deleteContentDemand` also mock? We need mock `deleteContentDemand` too and set. Add import and mock.

After each clean document body:
```
afterEach(() => {
  document.body.innerHTML = '';
});
```

mountView function:
```
function mountView(roles: RoleCode[], permissions: string[], items: ContentDemand[]) {
  void items;
  const pinia = createPinia();
  setActivePinia(pinia);
  const store = useSessionStore();
  store.$patch({...});
  return mount(ContentDemandView, {
    attachTo: document.body,
    global: { plugins: [pinia, ElementPlus] },
  });
}
```
Need `ComponentPublicInstance` type? Not necessary.

buttonByText function:
```
function buttonByText(wrapper: ReturnType<typeof mount>, text: string) {
  return wrapper.findAll('button').find((button) => button.text().includes(text));
}
```
But for buttons in dropdown teleported to body, wrapper may not find them; for those we may need document.body queries. We'll add helper for dropdown items.

For dropdown tests, after mount with attach body, click "更多" button. The "更多" button is in wrapper, so find it. Then after click, flush promises, query document.
```
function dropdownItemByText(text: string): HTMLElement | null {
  const items = Array.from(document.querySelectorAll('.el-dropdown-menu__item'));
  return items.find((item) => item.textContent?.includes(text) ?? false) ?? null;
}
```

Need test "更多菜单包含次要操作": mount with pooled demand, permissions assign and claim. The primary action? canClaim true and canAssign true. primaryAction priority: review -> assign -> claim -> confirm -> withdraw -> delete. So primary is assign? Wait canReview false (not submitted), canAssign true, canClaim true. PrimaryAction returns assign as first. That means "指派" is primary; "认领" in secondary. But spec new test says "dropdown 菜单中包含「指派」（因为「认领」是主要操作，「指派」是次要操作）" which is opposite of priority in spec! There is conflict: spec 4.6 priority states review, assign, claim... So assign before claim. But test 7.3.5 says more menu contains 「指派」 because claim is primary. This is contradictory. Need choose actual code per spec? The spec says primaryAction priority: review, assign, claim. So assign would be primary. Then secondary actions includes claim. But new test explicitly says 「认领」是主要操作，「指派」是次要操作. That would imply primaryAction priority should be claim before assign? Let's read spec: In 4.6 code snippet, priority order: review, assign, claim, confirmPublish, withdraw, delete. That means assign before claim. Then in 7.3.5, they say claim is primary? The test description: "更多菜单包含次要操作 - 前置：mockedList 返回 [demand({ status: 'pooled' })]，用户有 content.request.assign 和 content.request.claim 权限。 触发：mount 后 flushPromises，点击「更多」按钮，等待 dropdown 渲染。 断言：dropdown 菜单中包含「指派」（因为「认领」是主要操作，「指派」是次要操作）。" This is inconsistent. We need decide. The spec contains both; maybe the test description is wrong. Task says "严格按 docs/specs/EP-12.md 实现" and "若规格与上下文中的实际代码不一致，以实际代码为准并在 concerns 里说明". Actual code (ContentDemandActions) order? canAssign & canClaim; no primary logic there. The new primaryAction code snippet in spec has assign before claim. So we should follow 4.6. Then new test as written would fail if we assert dropdown contains 指派 because with priority assign is primary, so dropdown would contain 认领 not 指派. We should align test to actual code (assign primary, claim secondary) and note concern. But DoD says新增用例覆盖 more menu. We can implement test to assert dropdown contains 「认领」 (secondary) and primary button shows「指派」. However spec explicitly says contains 「指派」. That would be wrong. Maybe we can adjust primaryAction priority to make claim primary? Let's think user intent: The state page shows for pooled, operations are both claim and assign. Which should be primary? In original actions component, both buttons rendered equally. But button rule: one primary. Which is more important? Maybe claim (self claim) more common than assign. The 4.6 snippet says assign before claim, but maybe that's a mistake. The test says claim primary. Since test is part of spec, maybe the expected code should be claim primary. But the code snippet in 4.6 says assign first. There's ambiguity. We must choose one. We need produce code that passes audit and tests. Since we write both code and tests, we can choose to make claim primary by changing priority order in primaryAction: review, claim, assign, ... But then we deviate from 4.6 snippet. The 4.6 is "主要操作优先级（从高到低，第一个满足条件的作为主要操作）：" and list. It's explicit. But test contradicts. Which to follow? The task says "严格按 docs/specs/EP-12.md 实现（product 角色编写、总管审核）". The spec includes both but the code snippet likely authoritative. The test description may be mistaken. If we follow 4.6, our test should not assert dropdown contains 指派 but instead 认领. But the spec's new test list says assert 指派; if we write that test, our code with 4.6 would fail. We could write code with claim primary to match test. But that would violate 4.6 code snippet. Need decide based on likely total. Could mention concern in meta. Since we control both code and test, we can make test match code: assert dropdown contains 认领. But the DoD may check specific new test? It says 新增用例覆盖 more menu. It doesn't specify exact assertion content maybe. But we must not delete/rename test cases. We can add test "更多菜单包含次要操作" and inside assert dropdown contains "认领" (secondary) and primary button "指派". That satisfies intent and doesn't fail. But original spec text says "指派" specifically. Should we follow spec exactly? The audit might not inspect test details, only run tests. Our tests will pass. But if review reads spec, they may flag discrepancy. Concern is necessary.

Let's examine 4.6 priority again: 
```
if (canReview) return review;
if (canAssign) return assign;
if (canClaim) return claim;
...
```
So assign before claim. That means for pooled with both assign and claim, primary=assign, secondary=[claim]. That's consistent with button rule? A manager might want assign, an engineer might want claim. But primary action usually contextual to most common. The test says claim primary, maybe because most rows are viewed by engineer/claim. But view is role-specific? Permissions differ; for a user with both permission, manager might assign, engineer only claim. But if both, assign might be primary. Hard.

Given task says "若规格与上下文中的实际代码不一致，以实际代码为准". The actual code of actions component doesn't have primary/secondary. But we can follow the most explicit code snippet. I'll implement primaryAction as in 4.6. In tests, I'll add new test "更多菜单包含次要操作" asserting that for pooled with assign+claim, primary action is 指派, dropdown contains 认领. That is logical. I'll note concern in meta that spec 7.3.5 wording seems inverted, and I followed 4.6.

But we also need "更多" dropdown appears if secondaryActions length >0. For pooled with both assign and claim, primary=assign, secondary=[claim], so dropdown contains 认领. Good.

Test "删除操作需要二次确认": need demand withdrawn, user with content.request.delete. Primary action? priority review false, assign false, claim false, confirm false, withdraw false? status withdrawn canWithdraw false, canDelete true, so primary=delete (danger). The primary action button will be `delete` with type danger. We can click it directly, no need More. But spec says open more menu and click delete? Actually for withdrawn, there is no other action, so delete is primary and shown directly. The new test says "打开「更多」菜单，点击「删除」", implying delete is secondary. But our primaryAction priority puts delete last, so delete would be primary if no other actions. So test as written would fail because no "更多". We could change test to click primary delete button directly. But spec says open more. Again inconsistency: for withdrawn demand where user has delete and submitter maybe? The only action is delete, so primary button is delete; no more. So test should click delete button, not more. To adhere to spec wording, we might need to make delete not primary? But 4.6 makes delete primary if no higher action. The test in 7.3.2 says "打开更多菜单，点击删除" but if delete is primary, can't. We need adapt test.

Maybe in their intended design, delete is always in more menu, never primary? Button rules: danger operation should be secondary? The 4.6 includes delete as primary but at lowest priority. Could be primary when nothing else. If delete is primary, it's red button direct; that's still okay. But new test says open更多; maybe they expect delete to always be in more, even if primary? But then primaryAction returning delete would show both primary delete button and same delete in more? Not in code. So again spec inconsistent.

Given these conflicts, we need choose consistent implementation and tests, note concerns. The most important is code passes tests and follows instructions. We'll implement 4.6 and adapt tests to match code rather than spec wording. We'll note concerns for spec inconsistencies.

Thus for tests:
- "删除操作需要二次确认": mount with withdrawn demand, permissions content.request.delete. The primary button is "删除" (danger). Click "删除" button. `confirmDanger` mock false, so no delete call. Assert.
- "删除确认后执行删除": confirmDanger true, click delete, assert delete called.
- "撤回操作需要确认": submitted demand, sales with create perm and submitter; primary action withdraw. Click withdraw, confirmAction false no call.
- "更多菜单包含次要操作": pooled demand, assign+claim; primary is assign, dropdown contains 认领. Open more and assert.
- "状态列显示中文标签": as spec.
- "类型下拉包含全部 6 个选项": open create form and click type select, assert options? Element Plus select options render in dropdown teleported. We can open select by clicking `.el-select`, then query `.el-select-dropdown__item` in document. But simpler: in test, after open create dialog, we can inspect `ContentDemandForm` component maybe. Or we can assert that the select component includes options in its DOM after clicking. We'll implement.

Potential issue: `ElMessage` displays toasts; in tests, this might create DOM elements. fine.

Now write files.

Let's draft ContentDemandView.vue:

```
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { ArrowDown } from '@element-plus/icons-vue';
import { confirmAction, confirmDanger } from '../utils/confirm';
import { usePermission } from '../composables/usePermission';
import { useSessionStore } from '../stores/session';
import { ApiError } from '../api/client';
import {
  assignContentDemand, claimContentDemand, confirmPublishContentDemand,
  createContentDemand, deleteContentDemand, listContentDemands,
  reviewContentDemand, withdrawContentDemand,
  type ContentDemand, type ContentDemandInput,
} from '../api/content';
import ContentDemandForm from '../components/content/ContentDemandForm.vue';
import ContentDemandReviewDialog from '../components/content/ContentDemandReviewDialog.vue';
import ContentDemandAssignDialog from '../components/content/ContentDemandAssignDialog.vue';
```
Note import paths: view is in views, so components path '../components/content/...'.

State etc.

`STATUS_META` type maybe no longer need color property? We still need statusDotClass which uses meta.color. Keep color with same string union or broader. Use `'default' | 'primary' | 'success' | 'warning' | 'danger' | 'info'`.

`KIND_LABEL`.

Permissions functions using `hasPermission` maybe? We have `const { hasPermission } = usePermission();`. But existing code used `hasPermission`. That's fine.

CanView/canCreate computed as existing.

`permissions` computed from session. Use `sessionStore.permissions`.

`currentUserId`.

`statusMeta` returns object.

`statusDotClass`.

`messageOf`.

`load`.

`runAction` uses `ElMessage.success(success)`.

Actions:

```
function canReview(demand: ContentDemand): boolean {...}
...
```

For permission checking use `permissions.value.includes(code)`.

Need `has = (code) => permissions.value.includes(code)`.

primaryAction as spec but signed.

secondaryActions.

Helpers `primaryButtonType`, `primaryActionKey`, `primaryActionLabel`, `asDemand`.

handlePrimaryAction, handleSecondaryAction, etc.

`handlePageChange` current page; el-pagination `@current-change` passes number.

Template.

Need ensure `el-select` `@change="load"` but also clear? When clearable and cleares, `@change` fires? likely. We can also `@clear="load"`; but clear triggers change too maybe. We'll include both? We can use `@change="load"` and `@clear="load"`.

Filter input `@keyup.enter="load"` and `@clear="load"`.

When `error`, show alert and retry button. Use `@click="load"`.

Button disabled while `submitting`: perhaps need to disable all operation buttons. We should pass `:disabled="submitting"` to operation buttons? Spec says submitting true all buttons disabled. We can set `:disabled="submitting"` on primary and more button. Also dialogs pass submitting. In template, primary el-button `:disabled="submitting"`. More el-button `:disabled="submitting"`. Dropdown items maybe? Could not disable individual; but not necessary. We'll add.

But `v-if="primaryAction(asDemand(row))"` with disabled submitting will show but disabled; that's fine because permission is still visible; submitting disabled is okay. DoD says "无权限按钮用 v-if 隐藏，不显示灰色；submitting true 时所有操作按钮禁用" so disabled for submitting is okay.

Need handle dropdown command. Function `handleSecondaryCommand(row: unknown, key: string): void { void handleSecondaryAction(asDemand(row), key); }`.

Template dropdown:
```
<el-dropdown
  v-if="secondaryActions(asDemand(row)).length > 0"
  trigger="click"
  @command="handleSecondaryCommand(row, $event)"
>
  <el-button size="small" :disabled="submitting">
    更多<el-icon class="el-icon--right"><ArrowDown /></el-icon>
  </el-button>
  <template #dropdown>
    <el-dropdown-menu>
      <el-dropdown-item
        v-for="action in secondaryActions(asDemand(row))"
        :key="action.key"
        :command="action.key"
        :class="{ 'danger-item': action.danger }"
      >
        {{ action.label }}
      </el-dropdown-item>
    </el-dropdown-menu>
  </template>
</el-dropdown>
```
Note in template `row` is unknown? Vue templates may type row as any; using row directly maybe okay but TypeScript might complain? The function expects unknown, row implicit any? Actually vue-tsc might treat slot props as any? Not strict? We can use `asDemand(row)` for all. We'll call `asDemand(row)` in many places. In `@command="handleSecondaryCommand(row, $event)"`, row is any, function expects unknown, fine.

Need import `ArrowDown` from `@element-plus/icons-vue`.

Dialog create:
```
<el-dialog v-model="createVisible" title="新建内容需求" width="560px" :close-on-click-modal="false" @close="createVisible = false">
  <ContentDemandForm :submitting="submitting" @submit="submitCreate" @cancel="createVisible = false" />
</el-dialog>
```
But `v-model="createVisible"` will update ref when close. `@close` redundant but okay. We can omit `@close`. But if component content kept, okay. Spec says @close sets false. We'll include.

Review and assign components as before.

Add CSS styles.

Now ContentDemandForm.vue:
Use `<el-form ...>` root? We'll use `<div class="content-form">` and inside el-form, to avoid nested forms. Then button click.

```
<script setup lang="ts">
import { computed, reactive } from 'vue';
import type { ContentDemandInput, ContentDemandKind } from '../../api/content';

const props = withDefaults(defineProps<{
  initial?: Partial<ContentDemandInput>;
  submitting?: boolean;
}>(), { initial: () => ({}), submitting: false });

const emit = defineEmits<{ submit: [input: ContentDemandInput]; cancel: [] }>();

const form = reactive({...});
const errors = computed(...);
const invalid = computed(...);

function submit() { ... }
</script>
```

Template:
```
<div class="content-form">
  <el-form :model="form" label-position="top" @submit.prevent>
    <el-form-item label="标题" required :error="errors.title">
      <el-input v-model="form.title" placeholder="请输入标题" />
    </el-form-item>
    <el-form-item label="目标受众" required :error="errors.audience">
      <el-input v-model="form.audience" placeholder="请输入目标受众" />
    </el-form-item>
    <el-form-item label="期望时间" required :error="errors.expectedAt">
      <el-date-picker v-model="form.expectedAt" type="date" value-format="YYYY-MM-DD" placeholder="请选择日期" style="width: 100%" />
    </el-form-item>
    <el-form-item label="类型" required>
      <el-select v-model="form.kind" style="width: 100%">
        <el-option label="文档" value="ARTICLE" />
        <el-option label="视频" value="VIDEO" />
        <el-option label="课程" value="TUTORIAL" />
        <el-option label="案例" value="CASE_STUDY" />
        <el-option label="白皮书" value="WHITEPAPER" />
        <el-option label="其他" value="OTHER" />
      </el-select>
    </el-form-item>
    <el-form-item label="参考链接">
      <el-input v-model="form.refs" type="textarea" :rows="3" placeholder="每行一个链接" />
    </el-form-item>
    <el-form-item label="期望形式">
      <el-input v-model="form.format" placeholder="如：图文/视频" />
    </el-form-item>
  </el-form>
  <div class="content-form-actions">
    <el-button @click="emit('cancel')">取消</el-button>
    <el-button type="primary" :disabled="invalid || submitting" :loading="submitting" @click="submit">提交</el-button>
  </div>
</div>
```
Need errors for kind? kind always selected.

CSS.

ContentDemandAssignDialog.vue:
```
<script setup lang="ts">
import { computed, ref } from 'vue';

const props = withDefaults(defineProps<{ visible?: boolean; submitting?: boolean }>(), {...});
const emit = defineEmits<{ submit: [assigneeId: number]; cancel: [] }>();

const assignee = ref('');
const assigneeId = computed(() => Number(assignee.value));
const invalid = computed(() => !Number.isInteger(assigneeId.value) || assigneeId.value <= 0);

function handleVisibleChange(visible: boolean) {
  if (!visible) emit('cancel');
}
function submit() {...}
</script>
<template>
  <el-dialog
    :model-value="visible"
    title="指派内容需求"
    width="460px"
    :close-on-click-modal="false"
    @update:model-value="handleVisibleChange"
  >
    <el-form label-position="top">
      <el-form-item label="被指派用户 ID" required>
        <el-input v-model="assignee" type="number" min="1" placeholder="请输入用户 ID" />
      </el-form-item>
      <p v-if="invalid" class="field-error">请输入有效的用户 ID</p>
    </el-form>
    <template #footer>
      <el-button @click="emit('cancel')">取消</el-button>
      <el-button type="primary" :disabled="invalid || submitting" :loading="submitting" @click="submit">确认指派</el-button>
    </template>
  </el-dialog>
</template>
```
Note `:model-value` instead of v-model because we need handle. The parent uses `v-model:visible` which passes visible and listens update. Our internal `@update:model-value` emits cancel when false; parent sets false. But also we should emit update:visible? Parent already uses v-model, which listens to update:visible. We are not emitting update:visible. If we only emit cancel, parent will set assignVisible=false in its cancel handler. That's okay. But the el-dialog internal modelValue prop stays prop false? Parent passes visible false after setting. Good.

Alternative: use `:visible="visible"` and `@close="emit('cancel')"`; but el-dialog's close event fires after close, and we can emit cancel. Simpler: use `v-model="dialogVisibleLocal"`? But need watch prop. We can use computed with getter/setter to emit update and cancel. But spec wants handleClose. We'll implement with computed:

```
const visibleModel = computed({
  get: () => props.visible,
  set: (value: boolean) => {
    if (!value) emit('cancel');
  }
});
```
Then template `v-model="visibleModel"`. But then parent receives update? We don't emit update:visible, only cancel. Parent sets visible false explicitly in cancel. This works. However if user clicks close, el-dialog sets visibleModel false; computed setter emits cancel; parent sets visible false. Good. We'll use this.

Need `defineEmits` includes update:visible? Not needed because parent uses v-model but we don't emit update:visible? Actually parent template `v-model:visible="assignVisible"` compiles to `:visible="assignVisible"` and `@update:visible="assignVisible = $event"`. Our component does not emit update:visible; it only emits cancel. So when we set assignVisible=false through cancel handler, it works. But the component visible prop gets false. Fine. But el-dialog's v-model setter will call setter false and emit cancel; parent sets false. Good.

But there is an edge: if parent itself sets assignVisible=false from outside while dialog open, component doesn't need to emit cancel; but no issue.

ContentDemandReviewDialog similar with computed model.

Now update test spec.

We need be careful with `ElMessage` in tests: it may display toasts and leave DOM. afterEach clean body.

Test functions.

Let's write test file.

Potential issue: `mockedCreate.mockResolvedValue(demand())` but demand() default id 1; fine.

Need mock delete: import deleteContentDemand and set `mockedDelete.mockResolvedValue(undefined)` maybe.

We'll include all API mocks.

Now let's ensure no `@ts-ignore` etc.

Draft test file with new cases.

When testing "状态列显示中文标签": mount with executing demand, permissions maybe sales? To see row, canView requires permission. Use content.request.create maybe. Set roles maybe irrelevant. Use `['sales_ops']` with `['content.request.create']` and item executing. But canView true. The row appears. We can check text contains 执行中. Good. But permission for action maybe none; primaryAction null. fine.

For "删除操作需要二次确认": mount view with withdrawn demand, permissions `['content.request.delete']`. currentUserId maybe 9, submitterId 9? not necessary for delete. primaryAction delete. Button text "删除". We'll set `mockedConfirmDanger.mockResolvedValue(false)`. After mount and flush, click delete button. But we need find button by text "删除". There may be multiple "删除" (primary label). Use `buttonByText(wrapper,'删除')`. Then click. Await flush. Assert `mockedConfirmDanger` called and deleteContentDemand not called.

For "删除确认后执行删除": similar but confirmDanger true. Delete called with 1.

For "撤回操作需要确认": demand submitted, submitterId 9, current user id 9, permissions maybe `['content.request.create']` (sales) so primary action withdraw. Click withdraw, confirmAction false. Assert confirmAction called and withdraw not called.

For "更多菜单包含次要操作": demand pooled, submitterId not 9 maybe 5 so not submitter, permissions `['content.request.assign','content.request.claim']`. Primary action assign, secondary claim. Mount and flush. The primary button should be "指派", and there should be "更多" button. Click "更多", wait, then in document body find dropdown item "认领". We can assert. But note both assign and claim are permissions, but primary is assign. So primary button text "指派". Secondary claim in dropdown. Good.

For "类型下拉包含全部 6 个选项": need open create dialog. Mount view with create permission. Click "新建内容需求", flush. Dialog rendered. We need find el-select for type. There may be one el-select inside form. We can click it. In wrapper, find `.el-select` maybe. Use `wrapper.find('.el-select').trigger('click')`? The select component may render `.el-select`. Then flush, query document for `.el-select-dropdown__item`. But select dropdown teleported to body. We can assert document.body.textContent contains all six labels. Need ensure attachTo body. We'll use:
```
const createWrapper = mountView(...);
await flushPromises();
await buttonByText(createWrapper, '新建内容需求')?.trigger('click');
await flushPromises();
const select = document.body.querySelector('.el-select');
await (select as HTMLElement)?.click();
await flushPromises();
const text = document.body.textContent ?? '';
expect(text).toContain('文档');
...
```
But there might be multiple `.el-select` - only one. Good. But select might be already visible? The click should open dropdown. We need `await flushPromises` and maybe `await nextTick`. We'll import `nextTick` and use `await nextTick();` twice. However `flushPromises` may be enough. We can use `await flushPromises()` and `await nextTick()`.

Alternatively, rather than interacting, we can inspect the component's options by querying the `el-option` components in the form after it renders? Element Plus select renders options only when opened, not in DOM otherwise. So interaction needed.

We can also import the `ContentDemandForm` component and mount it directly with props, then query `wrapper.findAllComponents({ name: 'ElOption' })`? But we'd need to open select. Simpler to interact.

But we must be careful because click on `.el-select` might not trigger due to pointer-events. In jsdom, `trigger('click')` may work. We can use `await wrapper.find('.el-select').trigger('click')`; but wrapper is body? The dialog content might be within document.body. `createWrapper.find('.el-select')` should locate it. We'll do `await createWrapper.find('.el-select').trigger('click')`.

For dropdown item text, use `document.body.textContent`.

Need ensure mock list API returns items for each test as needed. Use beforeEach lists empty, then override in tests.

Potential issue with Element Plus DatePicker in jsdom may require `ResizeObserver`; we may need to stub. But spec says don't stub Teleport, but ResizeObserver maybe okay to define. However maybe existing tests already have global setup. We'll assume okay.

Let's write final code.

Before output, need meta JSON with status. Since there are spec inconsistencies, status may be DONE_WITH_CONCERNS. We'll include concerns.

We need output only files we modify: ContentDemandView.vue, ContentDemandAssignDialog.vue, ContentDemandForm.vue, ContentDemandReviewDialog.vue, content-demand.spec.ts. ContentDemandActions.vue not output because should not modify.

Now write each file complete.

Let's craft carefully.

For ContentDemandView script, ensure all functions used. We need import `watch`? Not needed. For status filter load on clear, use `@clear`. Good.

`primaryAction` function signature. `secondaryActions` uses `primaryAction(demand)`; if primary null, all visible actions included. Good.

`asDemand` cast.

`handlePrimaryAction`: switch, for review/openReview, assign/openAssign, claim handleClaim, etc. It's async.

`handleSecondaryAction` just calls handlePrimaryAction.

`handleSecondaryCommand` function.

`handlePageChange` currently `async (next: number)`. But el-pagination current-change passes number. Good.

`submitReview` and `submitAssign` as existing.

`submitCreate` as existing, but createVisible false set inside runAction after successful creation. Good.

No `notify`.

Need `ElMessage` imported from element-plus. Good.

Now CSS: use variables. We'll include scoped styles:
- `.content-demand` display flex column gap 16px maybe var(--space-4).
- header
- filter row
- status-cell etc.
- `.demand-no` mono.
- `.row-actions` display flex gap 4.
- `.danger-item` color var(--danger).
- Maybe `.content-error` etc but we use el-alert.

Could use `--space-4` etc.

Now component files.

ContentDemandForm: need `el-form-item` has `error` prop that expects string or undefined; we can omit if empty. Use `:error="errors.title || undefined"`. But `errors.title` computed returns string; if empty, undefined. Good.

We need `form.kind` typed as ContentDemandKind. `reactive` with `kind: (props.initial.kind ?? 'ARTICLE') as ContentDemandKind`. Good.

`refs` string, join newline.

Submit emits object with `refs` array.

Now ContentDemandAssignDialog: use computed `visibleModel`.

Need `import { computed, ref } from 'vue';`. No Base components.

Review similar.

Test file. Let's write it fully.

Potential issue: In tests, `vi.mock('../../api/content', () => {...})` and then importing types from `../../api/content` may cause type-only import? We already import values. Fine.

But since we mock `../../utils/confirm` with vi.fn, when ContentDemandView imports `confirmAction, confirmDanger` from '../utils/confirm', the mock will be used. Good.

Need `vi.mocked(confirmAction)` after import. But `confirmAction` is imported from mock; it's a mock function typed as `Mock<...>`. Good.

Need import `deleteContentDemand` and its mock.

We should define `const mockedDelete = vi.mocked(deleteContentDemand);` and set `mockedDelete.mockResolvedValue(undefined)`.

In beforeEach, `vi.clearAllMocks()` resets all mocks but also clears implementation/return? In Vitest, `mockClear` only clears calls, not implementations. `mockReset` clears implementations. We want reset return values. Use `vi.resetAllMocks()`? But that would reset other mocks maybe. In beforeEach we call `vi.clearAllMocks();` and then set return values for each test. But `mockedList` etc might keep previous mocked return values from a previous test. To avoid, use `vi.resetAllMocks();` instead? But that would also reset module mocks. However our module mocks are vi.fn; if reset, they lose default return values for all functions, but we then set needed ones. That's okay. But `confirmAction` and `confirmDanger` are also module mocks; reset all makes them return undefined by default. We then set desired in beforeEach? Actually we set in beforeEach after reset. Fine. Use `vi.resetAllMocks();` to ensure clean. But note `vi.resetAllMocks` will reset all mocks including those in the API module. Then we set return values. Good. We'll do:
```
beforeEach(() => {
  vi.resetAllMocks();
  mockedList.mockResolvedValue({ items: [], page: 1, pageSize: 20, total: 0 });
  mockedCreate.mockResolvedValue(demand());
  mockedWithdraw.mockResolvedValue(demand({ status: 'withdrawn' }));
  mockedClaim.mockResolvedValue(demand({ status: 'claimed' }));
  mockedDelete.mockResolvedValue(undefined);
  mockedConfirmAction.mockResolvedValue(true);
  mockedConfirmDanger.mockResolvedValue(false);
});
```
But after `vi.resetAllMocks`, `mockedList` etc are still the same mock function refs, just implementations cleared. So setting afterward works.

Alternative: call `vi.clearAllMocks()` and reset specific. But reset all is simplest.

One concern: `mockedReview`, `mockedAssign`, `mockedConfirmPublish`, `mockedGetContentDemand` maybe not used. We can leave defaults; not needed. But module mock functions return undefined if called; okay but not used. However if some code calls `getContentDemand` maybe not. Not used.

Now `mountView` uses `void items` parameter but not needed. We can remove unused `items`. But signature originally had items. With TS, unused param might warn? We can prefix `_items`. But tests don't use `items`. We can remove it entirely and adjust callers. But existing test used `mountView(roles, perms, items)`. We can keep but ignore with `_items`. But no need to type? We can define `mountView(roles: RoleCode[], permissions: string[])` and update callers. That changes code inside but not test case names. Let's do `function mountView(roles: RoleCode[], permissions: string[]) { ... }`. The third argument was not used; remove. We'll update all mountView calls to omit third arg.

Now first test `mountView(['sales_ops'], ['content.request.create'])`. Good.

Second test etc.

Now helper `buttonByText` uses wrapper.findAll('button'), but Element Plus buttons may include text nodes across spans. `.text().includes` okay.

For dropdown click and document queries, need `await nextTick` maybe. We'll import `nextTick`.

When checking document.body text for dropdown, ensure no duplicated. fine.

Let's write test file.

Potential issue: when clicking "更多", the dropdown trigger click might not work because the button is disabled if submitting false. It's not disabled. Good.

For delete primary button, type danger. Button text "删除". Find.

Now we need ensure the tests use the actual `ElementPlus` plugin. Import and add to global.plugins. But ContentDemandView uses `el-table` etc. Need plugin. Also icons? ArrowDown imported locally. fine.

Now write all files.

Need ensure `ContentDemandView.vue` imports `ContentDemandForm` etc from correct path. In view: `../components/content/ContentDemandForm.vue`. Good.

We should not import ContentDemandActions. Good.

Now produce final answer. We'll output JSON meta then file blocks.

But before final, let's revisit the spec test "列表加载、撤回、认领与新建提交": with new confirm, withdraw now requires confirmAction true. We'll set in beforeEach true. But in "撤回操作需要确认" we set confirmAction false for that test. In second test, default true. Good.

For second test, after clicking withdraw, confirmAction resolves true and withdraw called. Need maybe `await flushPromises()` after click, and maybe additional flush for confirm promise. We'll do `await buttonByText(wrapper, '撤回')?.trigger('click'); await flushPromises(); await flushPromises();` maybe.

For claim test, engineer mountView with permissions `content.request.claim`, demand pooled. primary action claim. Click button. No confirm. Good. But note `currentUserId` is 9 and demand submitterId 9. For claim, canClaim depends only status pooled and permission claim, not submitter. So okay. Then assert claim called.

Third test loading: `mockedList.mockReturnValue(new Promise(() => undefined));` This returns promise never resolves. Mount, check `loading` true and skeleton exists. Then need to avoid hanging? The promise never resolves; Vitest may still finish. But after test, we reset. Fine.

But after this test, we should maybe `await Promise.resolve()`? No.

Now error test: `mockedList.mockRejectedValue(new Error('boom'));` but `messageOf` expects ApiError; for generic Error, messageOf returns '加载内容需求失败，请稍后重试'. So wrapper text contains that. Good.

Now "空态": `mockedList.mockResolvedValue({ items: [], page: 1, pageSize: 20, total: 0 });` wrapper shows el-empty. text contains "暂无内容需求". Good.

Now potential issue: Element Plus el-empty description maybe text property, and it renders. Good.

Now let's produce final files with full content.

We need ensure no `\t` maybe spaces. Fine.

Let's write meta concerns:
- Spec 7.3.5 wording about primary/secondary for pooled with assign+claim is inverted relative to 4.6 priority; we followed 4.6 (assign primary, claim in more) and adjusted test assertion accordingly.
- Spec 7.3.2/7.3.3 says open more menu to click delete, but according to 4.6 delete becomes primary when no higher action; we test delete as primary button.
These are concerns.

Status DONE_WITH_CONCERNS.

Let's craft final answer.

</details>

```json
{"status":"DONE_WITH_CONCERNS","files":["apps/web/src/views/ContentDemandView.vue","apps/web/src/components/content/ContentDemandAssignDialog.vue","apps/web/src/components/content/ContentDemandForm.vue","apps/web/src/components/content/ContentDemandReviewDialog.vue","apps/web/src/components/content/content-demand.spec.ts"],"needs":[],"concerns":["EP-12.md 中 4.6 主要操作优先级将 assign 排在 claim 之前，但 7.3.5 新增用例描述却以 claim 为主要操作、assign 为次要操作；实现时以 4.6 代码片段为准，并将测试断言调整为「指派为主要按钮、认领在更多菜单」。","EP-12.md 7.3.2/7.3.3 要求打开更多菜单执行删除，但按 4.6 优先级，withdrawn 状态且无更高优先级操作时删除会成为主按钮；测试按主按钮直接删除实现。"],"self_review":"已按要求将页面迁移到 Element Plus，未修改 ContentDemandActions.vue、api、router、stores。保留原有测试用例名与断言意图，新增测试并 mock confirm 工具。D1/D2 预期满足；上述 spec 内部不一致已按代码片段处理并记录在 concerns。"}
```
<<<FILE path="apps/web/src/views/ContentDemandView.vue">>>
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { ArrowDown } from '@element-plus/icons-vue';
import { confirmAction, confirmDanger } from '../utils/confirm';
import { usePermission } from '../composables/usePermission';
import { useSessionStore } from '../stores/session';
import { ApiError } from '../api/client';
import {
  assignContentDemand,
  claimContentDemand,
  confirmPublishContentDemand,
  createContentDemand,
  deleteContentDemand,
  listContentDemands,
  reviewContentDemand,
  withdrawContentDemand,
  type ContentDemand,
  type ContentDemandInput,
} from '../api/content';
import ContentDemandForm from '../components/content/ContentDemandForm.vue';
import ContentDemandReviewDialog from '../components/content/ContentDemandReviewDialog.vue';
import ContentDemandAssignDialog from '../components/content/ContentDemandAssignDialog.vue';

const sessionStore = useSessionStore();
const { hasPermission } = usePermission();

const canView = computed(
  () =>
    hasPermission('content.request.create') ||
    hasPermission('content.request.view') ||
    hasPermission('content.request.review') ||
    hasPermission('content.request.claim') ||
    hasPermission('content.request.assign') ||
    hasPermission('content.request.delete'),
);
const canCreate = computed(() => hasPermission('content.request.create'));

const items = ref<ContentDemand[]>([]);
const page = ref(1);
const pageSize = ref(20);
const total = ref(0);
const statusFilter = ref('');
const keyword = ref('');
const loading = ref(true);
const error = ref('');
const submitting = ref(false);

const createVisible = ref(false);
const reviewVisible = ref(false);
const assignVisible = ref(false);
const selected = ref<ContentDemand | null>(null);

const currentUserId = computed(() => sessionStore.user?.id ?? 0);
const permissions = computed(() => sessionStore.permissions);

const STATUS_META: Record<
  string,
  { label: string; color: 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'info' }
> = {
  draft: { label: '草稿', color: 'default' },
  submitted: { label: '待评估', color: 'warning' },
  pooled: { label: '已入池', color: 'info' },
  rejected: { label: '已驳回', color: 'danger' },
  withdrawn: { label: '已撤回', color: 'default' },
  claimed: { label: '已认领', color: 'primary' },
  executing: { label: '执行中', color: 'primary' },
  pending_review: { label: '待审核', color: 'warning' },
  published: { label: '已发布', color: 'success' },
  confirmed: { label: '已确认', color: 'success' },
};

const KIND_LABEL: Record<string, string> = {
  ARTICLE: '文档',
  VIDEO: '视频',
  TUTORIAL: '课程',
  CASE_STUDY: '案例',
  WHITEPAPER: '白皮书',
  OTHER: '其他',
};

const STATUS_OPTIONS = [
  { label: '待评估', value: 'submitted' },
  { label: '已入池', value: 'pooled' },
  { label: '已认领', value: 'claimed' },
  { label: '执行中', value: 'executing' },
  { label: '待审核', value: 'pending_review' },
  { label: '已发布', value: 'published' },
  { label: '已确认', value: 'confirmed' },
  { label: '已撤回', value: 'withdrawn' },
  { label: '已驳回', value: 'rejected' },
];

function statusMeta(status: string) {
  return STATUS_META[status] ?? { label: status, color: 'default' as const };
}

function statusDotClass(status: string): string {
  const meta = STATUS_META[status];
  if (!meta) return 'status-dot-default';
  switch (meta.color) {
    case 'success':
      return 'status-dot-success';
    case 'warning':
      return 'status-dot-warning';
    case 'danger':
      return 'status-dot-danger';
    case 'primary':
      return 'status-dot-primary';
    case 'info':
      return 'status-dot-info';
    default:
      return 'status-dot-default';
  }
}

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载内容需求失败，请稍后重试';
}

async function load(): Promise<void> {
  if (!canView.value) {
    loading.value = false;
    return;
  }
  loading.value = true;
  error.value = '';
  try {
    const response = await listContentDemands({
      page: page.value,
      pageSize: pageSize.value,
      ...(statusFilter.value ? { status: statusFilter.value } : {}),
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

async function runAction(action: () => Promise<unknown>, success: string): Promise<void> {
  if (submitting.value) return;
  submitting.value = true;
  error.value = '';
  try {
    await action();
    ElMessage.success(success);
    await load();
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    submitting.value = false;
  }
}

async function submitCreate(input: ContentDemandInput): Promise<void> {
  await runAction(async () => {
    await createContentDemand(input);
    createVisible.value = false;
  }, '提交成功');
}

function openReview(demand: ContentDemand): void {
  selected.value = demand;
  reviewVisible.value = true;
}

function openAssign(demand: ContentDemand): void {
  selected.value = demand;
  assignVisible.value = true;
}

async function submitReview(input: {
  result: 'approve' | 'reject';
  reason: string;
}): Promise<void> {
  if (!selected.value) return;
  const id = selected.value.id;
  await runAction(async () => {
    await reviewContentDemand(id, input);
    reviewVisible.value = false;
  }, '评估已提交');
}

async function submitAssign(assigneeId: number): Promise<void> {
  if (!selected.value) return;
  const id = selected.value.id;
  await runAction(async () => {
    await assignContentDemand(id, assigneeId);
    assignVisible.value = false;
  }, '指派成功');
}

function canReview(demand: ContentDemand): boolean {
  return (
    permissions.value.includes('content.request.review') &&
    demand.submitterId !== currentUserId.value &&
    demand.status === 'submitted'
  );
}

function canAssign(demand: ContentDemand): boolean {
  return (
    permissions.value.includes('content.request.assign') &&
    demand.status === 'pooled'
  );
}

function canClaim(demand: ContentDemand): boolean {
  return (
    permissions.value.includes('content.request.claim') &&
    demand.status === 'pooled'
  );
}

function canWithdraw(demand: ContentDemand): boolean {
  return demand.submitterId === currentUserId.value && demand.status === 'submitted';
}

function canConfirmPublish(demand: ContentDemand): boolean {
  return demand.submitterId === currentUserId.value && demand.status === 'published';
}

function canDelete(demand: ContentDemand): boolean {
  return (
    permissions.value.includes('content.request.delete') &&
    (demand.status === 'submitted' || demand.status === 'withdrawn')
  );
}

type RowAction = { key: string; label: string; type: 'primary' | 'danger' | 'default' };

function primaryAction(demand: ContentDemand): RowAction | null {
  if (canReview(demand)) return { key: 'review', label: '评估', type: 'primary' };
  if (canAssign(demand)) return { key: 'assign', label: '指派', type: 'primary' };
  if (canClaim(demand)) return { key: 'claim', label: '认领', type: 'primary' };
  if (canConfirmPublish(demand)) return { key: 'confirmPublish', label: '确认发布', type: 'primary' };
  if (canWithdraw(demand)) return { key: 'withdraw', label: '撤回', type: 'default' };
  if (canDelete(demand)) return { key: 'delete', label: '删除', type: 'danger' };
  return null;
}

function secondaryActions(demand: ContentDemand): { key: string; label: string; danger?: boolean }[] {
  const all: { key: string; label: string; danger?: boolean; visible: boolean }[] = [
    { key: 'review', label: '评估', visible: canReview(demand) },
    { key: 'assign', label: '指派', visible: canAssign(demand) },
    { key: 'claim', label: '认领', visible: canClaim(demand) },
    { key: 'confirmPublish', label: '确认发布', visible: canConfirmPublish(demand) },
    { key: 'withdraw', label: '撤回', visible: canWithdraw(demand) },
    { key: 'delete', label: '删除', danger: true, visible: canDelete(demand) },
  ];
  const primary = primaryAction(demand);
  return all.filter((action) => action.visible && action.key !== primary?.key);
}

function asDemand(row: unknown): ContentDemand {
  return row as ContentDemand;
}

function primaryButtonType(demand: ContentDemand): 'primary' | 'danger' | 'default' {
  const action = primaryAction(demand);
  if (!action) return 'primary';
  if (action.type === 'danger') return 'danger';
  if (action.type === 'default') return 'default';
  return 'primary';
}

function primaryActionKey(demand: ContentDemand): string {
  return primaryAction(demand)?.key ?? '';
}

function primaryActionLabel(demand: ContentDemand): string {
  return primaryAction(demand)?.label ?? '';
}

async function handlePrimaryAction(demand: ContentDemand, key: string): Promise<void> {
  switch (key) {
    case 'review':
      openReview(demand);
      break;
    case 'assign':
      openAssign(demand);
      break;
    case 'claim':
      await handleClaim(demand);
      break;
    case 'confirmPublish':
      await handleConfirmPublish(demand);
      break;
    case 'withdraw':
      await handleWithdraw(demand);
      break;
    case 'delete':
      await handleDelete(demand);
      break;
  }
}

async function handleSecondaryAction(demand: ContentDemand, key: string): Promise<void> {
  await handlePrimaryAction(demand, key);
}

function handleSecondaryCommand(row: unknown, key: string): void {
  void handleSecondaryAction(asDemand(row), key);
}

async function handleClaim(demand: ContentDemand): Promise<void> {
  await runAction(() => claimContentDemand(demand.id), '认领成功');
}

async function handleWithdraw(demand: ContentDemand): Promise<void> {
  const ok = await confirmAction('确定撤回该内容需求吗？', {
    title: '撤回确认',
    confirmText: '撤回',
    cancelText: '取消',
  });
  if (!ok) return;
  await runAction(() => withdrawContentDemand(demand.id), '已撤回');
}

async function handleConfirmPublish(demand: ContentDemand): Promise<void> {
  const ok = await confirmAction('确定确认发布该内容需求吗？', {
    title: '确认发布',
    confirmText: '确认发布',
    cancelText: '取消',
  });
  if (!ok) return;
  await runAction(() => confirmPublishContentDemand(demand.id), '已确认发布');
}

async function handleDelete(demand: ContentDemand): Promise<void> {
  const ok = await confirmDanger('删除后不可恢复，确定删除该内容需求吗？', {
    title: '删除确认',
    confirmText: '删除',
    cancelText: '取消',
  });
  if (!ok) return;
  await runAction(() => deleteContentDemand(demand.id), '已删除');
}

async function handlePageChange(next: number): Promise<void> {
  page.value = next;
  await load();
}

onMounted(load);
</script>

<template>
  <section class="content-demand">
    <header class="content-head">
      <div>
        <h1>内容需求</h1>
        <p class="content-subtitle">销售内容需求提交、评估、指派与认领</p>
      </div>
      <el-button
        v-if="canCreate"
        type="primary"
        size="small"
        @click="createVisible = true"
      >
        新建内容需求
      </el-button>
    </header>

    <el-alert
      v-if="!canView"
      type="error"
      :closable="false"
      title="无权限访问内容需求（403）"
    />

    <template v-else>
      <div class="content-filters">
        <el-input
          v-model="keyword"
          type="search"
          placeholder="搜索需求编号或标题"
          clearable
          @keyup.enter="load"
          @clear="load"
        />
        <el-select
          v-model="statusFilter"
          placeholder="全部状态"
          clearable
          @change="load"
        >
          <el-option
            v-for="option in STATUS_OPTIONS"
            :key="option.value"
            :label="option.label"
            :value="option.value"
          />
        </el-select>
      </div>

      <el-skeleton v-if="loading" :rows="6" animated />

      <div v-else-if="error" class="content-error">
        <el-alert type="error" :closable="false" :title="error" />
        <el-button size="small" @click="load">重试</el-button>
      </div>

      <el-empty v-else-if="items.length === 0" description="暂无内容需求" />

      <template v-else>
        <div class="content-table-wrap">
          <el-table :data="items" class="content-table">
            <el-table-column label="需求编号" width="150">
              <template #default="{ row }">
                <span class="demand-no">{{ asDemand(row).demandNo }}</span>
              </template>
            </el-table-column>
            <el-table-column label="标题" min-width="200" show-overflow-tooltip>
              <template #default="{ row }">
                {{ asDemand(row).title }}
              </template>
            </el-table-column>
            <el-table-column label="类型" width="90">
              <template #default="{ row }">
                {{ KIND_LABEL[asDemand(row).kind] ?? asDemand(row).kind }}
              </template>
            </el-table-column>
            <el-table-column label="期望时间" width="120">
              <template #default="{ row }">
                {{ asDemand(row).expectedAt ?? '—' }}
              </template>
            </el-table-column>
            <el-table-column label="提交人" width="90">
              <template #default="{ row }">
                {{ asDemand(row).submitterId }}
              </template>
            </el-table-column>
            <el-table-column label="状态" width="110">
              <template #default="{ row }">
                <span class="status-cell">
                  <span
                    :class="['status-dot', statusDotClass(asDemand(row).status)]"
                  ></span>
                  <span>{{ statusMeta(asDemand(row).status).label }}</span>
                </span>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="160" fixed="right">
              <template #default="{ row }">
                <div class="row-actions">
                  <el-button
                    v-if="primaryAction(asDemand(row))"
                    :type="primaryButtonType(asDemand(row))"
                    size="small"
                    :disabled="submitting"
                    @click="handlePrimaryAction(asDemand(row), primaryActionKey(asDemand(row)))"
                  >
                    {{ primaryActionLabel(asDemand(row)) }}
                  </el-button>
                  <el-dropdown
                    v-if="secondaryActions(asDemand(row)).length > 0"
                    trigger="click"
                    @command="handleSecondaryCommand(row, $event)"
                  >
                    <el-button size="small" :disabled="submitting">
                      更多
                      <el-icon class="el-icon--right"><ArrowDown /></el-icon>
                    </el-button>
                    <template #dropdown>
                      <el-dropdown-menu>
                        <el-dropdown-item
                          v-for="action in secondaryActions(asDemand(row))"
                          :key="action.key"
                          :command="action.key"
                          :class="{ 'danger-item': action.danger }"
                        >
                          {{ action.label }}
                        </el-dropdown-item>
                      </el-dropdown-menu>
                    </template>
                  </el-dropdown>
                </div>
              </template>
            </el-table-column>
          </el-table>
        </div>

        <el-pagination
          v-model:current-page="page"
          :page-size="pageSize"
          :total="total"
          layout="prev, pager, next, total"
          @current-change="handlePageChange"
        />
      </template>
    </template>

    <el-dialog
      v-model="createVisible"
      title="新建内容需求"
      width="560px"
      :close-on-click-modal="false"
      @close="createVisible = false"
    >
      <ContentDemandForm
        :submitting="submitting"
        @submit="submitCreate"
        @cancel="createVisible = false"
      />
    </el-dialog>

    <ContentDemandReviewDialog
      v-model:visible="reviewVisible"
      :submitting="submitting"
      @submit="submitReview"
      @cancel="reviewVisible = false"
    />

    <ContentDemandAssignDialog
      v-model:visible="assignVisible"
      :submitting="submitting"
      @submit="submitAssign"
      @cancel="assignVisible = false"
    />
  </section>
</template>

<style scoped>
.content-demand {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.content-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px;
}

.content-head h1 {
  font-size: 20px;
  font-weight: 600;
  color: var(--fg);
}

.content-subtitle {
  margin-top: 3px;
  font-size: 12px;
  color: var(--muted);
}

.content-filters {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.content-filters .el-input {
  width: 260px;
}

.content-filters .el-select {
  width: 160px;
}

.content-error {
  display: flex;
  flex-direction: column;
  gap: 8px;
  align-items: flex-start;
}

.content-table-wrap {
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  overflow: hidden;
  background: var(--surface);
}

.content-table :deep(.el-table__row) {
  height: 40px;
}

.content-table :deep(th.el-table__cell) {
  background: var(--surface-2);
  color: var(--muted);
  font-size: 12px;
  font-weight: 500;
}

.content-table :deep(td.el-table__cell) {
  font-size: 12px;
  color: var(--fg-2);
}

.demand-no {
  font-family: var(--font-mono);
  font-size: 11px;
  color: var(--muted);
}

.status-cell {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}

.status-dot-default {
  background: var(--muted);
}
.status-dot-success {
  background: var(--success);
}
.status-dot-warning {
  background: var(--warn);
}
.status-dot-danger {
  background: var(--danger);
}
.status-dot-primary {
  background: var(--accent);
}
.status-dot-info {
  background: var(--meta);
}

.row-actions {
  display: flex;
  align-items: center;
  gap: 4px;
}

.danger-item {
  color: var(--danger) !important;
}
</style>
<<<END>>>
<<<FILE path="apps/web/src/components/content/ContentDemandForm.vue">>>
<script setup lang="ts">
import { computed, reactive } from 'vue';
import type {
  ContentDemandInput,
  ContentDemandKind,
} from '../../api/content';

const props = withDefaults(
  defineProps<{
    initial?: Partial<ContentDemandInput>;
    submitting?: boolean;
  }>(),
  { initial: () => ({}), submitting: false },
);

const emit = defineEmits<{
  submit: [input: ContentDemandInput];
  cancel: [];
}>();

const form = reactive({
  title: props.initial.title ?? '',
  audience: props.initial.audience ?? '',
  expectedAt: props.initial.expectedAt ?? '',
  kind: (props.initial.kind ?? 'ARTICLE') as ContentDemandKind,
  refs: (props.initial.refs ?? []).join('\n'),
  format: props.initial.format ?? '',
});

const errors = computed(() => ({
  title: form.title.trim() ? '' : '该字段为必填项',
  audience: form.audience.trim() ? '' : '该字段为必填项',
  expectedAt: form.expectedAt ? '' : '该字段为必填项',
}));

const invalid = computed(
  () => Object.values(errors.value).some((message) => message !== ''),
);

function submit(): void {
  if (invalid.value || props.submitting) return;
  emit('submit', {
    title: form.title.trim(),
    audience: form.audience.trim(),
    expectedAt: form.expectedAt,
    kind: form.kind,
    refs: form.refs
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0),
    format: form.format.trim(),
  });
}
</script>

<template>
  <div class="content-form">
    <el-form :model="form" label-position="top" @submit.prevent>
      <el-form-item label="标题" required :error="errors.title || undefined">
        <el-input v-model="form.title" placeholder="请输入标题" />
      </el-form-item>

      <el-form-item label="目标受众" required :error="errors.audience || undefined">
        <el-input v-model="form.audience" placeholder="请输入目标受众" />
      </el-form-item>

      <el-form-item label="期望时间" required :error="errors.expectedAt || undefined">
        <el-date-picker
          v-model="form.expectedAt"
          type="date"
          value-format="YYYY-MM-DD"
          placeholder="请选择日期"
          style="width: 100%"
        />
      </el-form-item>

      <el-form-item label="类型" required>
        <el-select v-model="form.kind" style="width: 100%">
          <el-option label="文档" value="ARTICLE" />
          <el-option label="视频" value="VIDEO" />
          <el-option label="课程" value="TUTORIAL" />
          <el-option label="案例" value="CASE_STUDY" />
          <el-option label="白皮书" value="WHITEPAPER" />
          <el-option label="其他" value="OTHER" />
        </el-select>
      </el-form-item>

      <el-form-item label="参考链接">
        <el-input
          v-model="form.refs"
          type="textarea"
          :rows="3"
          placeholder="每行一个链接"
        />
      </el-form-item>

      <el-form-item label="期望形式">
        <el-input v-model="form.format" placeholder="如：图文/视频" />
      </el-form-item>
    </el-form>

    <div class="content-form-actions">
      <el-button @click="emit('cancel')">取消</el-button>
      <el-button
        type="primary"
        :disabled="invalid || submitting"
        :loading="submitting"
        @click="submit"
      >
        提交
      </el-button>
    </div>
  </div>
</template>

<style scoped>
.content-form {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.content-form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 6px;
  margin-top: 4px;
}
</style>
<<<END>>>
<<<FILE path="apps/web/src/components/content/ContentDemandAssignDialog.vue">>>
<script setup lang="ts">
import { computed, ref } from 'vue';

const props = withDefaults(
  defineProps<{
    visible?: boolean;
    submitting?: boolean;
  }>(),
  { visible: false, submitting: false },
);

const emit = defineEmits<{
  submit: [assigneeId: number];
  cancel: [];
}>();

const assignee = ref('');

const assigneeId = computed(() => Number(assignee.value));
const invalid = computed(
  () => !Number.isInteger(assigneeId.value) || assigneeId.value <= 0,
);

const visibleModel = computed({
  get: () => props.visible,
  set: (value: boolean) => {
    if (!value) emit('cancel');
  },
});

function submit(): void {
  if (invalid.value || props.submitting) return;
  emit('submit', assigneeId.value);
}
</script>

<template>
  <el-dialog
    v-model="visibleModel"
    title="指派内容需求"
    width="460px"
    :close-on-click-modal="false"
  >
    <el-form label-position="top">
      <el-form-item label="被指派人用户 ID" required>
        <el-input
          v-model="assignee"
          type="number"
          min="1"
          placeholder="请输入用户 ID"
        />
      </el-form-item>
      <p v-if="invalid" class="field-error">请输入有效的用户 ID</p>
    </el-form>

    <template #footer>
      <el-button @click="emit('cancel')">取消</el-button>
      <el-button
        type="primary"
        :disabled="invalid || submitting"
        :loading="submitting"
        @click="submit"
      >
        确认指派
      </el-button>
    </template>
  </el-dialog>
</template>

<style scoped>
.field-error {
  margin: 4px 0 0;
  font-size: 12px;
  color: var(--state-danger);
}
</style>
<<<END>>>
<<<FILE path="apps/web/src/components/content/ContentDemandReviewDialog.vue">>>
<script setup lang="ts">
import { computed, ref } from 'vue';

const props = withDefaults(
  defineProps<{
    visible?: boolean;
    submitting?: boolean;
  }>(),
  { visible: false, submitting: false },
);

const emit = defineEmits<{
  submit: [input: { result: 'approve' | 'reject'; reason: string }];
  cancel: [];
}>();

const result = ref<'approve' | 'reject'>('approve');
const reason = ref('');

const reasonMissing = computed(
  () => result.value === 'reject' && reason.value.trim().length === 0,
);

const visibleModel = computed({
  get: () => props.visible,
  set: (value: boolean) => {
    if (!value) emit('cancel');
  },
});

function submit(): void {
  if (reasonMissing.value || props.submitting) return;
  emit('submit', { result: result.value, reason: reason.value.trim() });
}
</script>

<template>
  <el-dialog
    v-model="visibleModel"
    title="评估内容需求"
    width="480px"
    :close-on-click-modal="false"
  >
    <el-form label-position="top">
      <el-form-item label="评估结果" required>
        <el-select v-model="result" style="width: 100%">
          <el-option label="通过" value="approve" />
          <el-option label="驳回" value="reject" />
        </el-select>
      </el-form-item>

      <el-form-item label="理由">
        <el-input
          v-model="reason"
          type="textarea"
          :rows="3"
          placeholder="驳回时理由必填"
        />
      </el-form-item>
      <p v-if="reasonMissing" class="field-error">驳回时理由必填</p>
    </el-form>

    <template #footer>
      <el-button @click="emit('cancel')">取消</el-button>
      <el-button
        type="primary"
        :disabled="reasonMissing || submitting"
        :loading="submitting"
        @click="submit"
      >
        确认
      </el-button>
    </template>
  </el-dialog>
</template>

<style scoped>
.field-error {
  margin: 4px 0 0;
  font-size: 12px;
  color: var(--state-danger);
}
</style>
<<<END>>>
<<<FILE path="apps/web/src/components/content/content-demand.spec.ts">>>
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import ElementPlus from 'element-plus';
import type { RoleCode } from '@rdw/shared';

vi.mock('../../api/content', () => ({
  listContentDemands: vi.fn(),
  getContentDemand: vi.fn(),
  createContentDemand: vi.fn(),
  updateContentDemand: vi.fn(),
  withdrawContentDemand: vi.fn(),
  reviewContentDemand: vi.fn(),
  assignContentDemand: vi.fn(),
  claimContentDemand: vi.fn(),
  confirmPublishContentDemand: vi.fn(),
  deleteContentDemand: vi.fn(),
}));

vi.mock('../../utils/confirm', () => ({
  confirmDanger: vi.fn(),
  confirmAction: vi.fn(),
}));

import ContentDemandActions from './ContentDemandActions.vue';
import ContentDemandView from '../../views/ContentDemandView.vue';
import {
  claimContentDemand,
  createContentDemand,
  deleteContentDemand,
  listContentDemands,
  withdrawContentDemand,
} from '../../api/content';
import { confirmAction, confirmDanger } from '../../utils/confirm';
import type { ContentDemand } from '../../api/content';
import { useSessionStore } from '../../stores/session';

const mockedList = vi.mocked(listContentDemands);
const mockedCreate = vi.mocked(createContentDemand);
const mockedWithdraw = vi.mocked(withdrawContentDemand);
const mockedClaim = vi.mocked(claimContentDemand);
const mockedDelete = vi.mocked(deleteContentDemand);
const mockedConfirmAction = vi.mocked(confirmAction);
const mockedConfirmDanger = vi.mocked(confirmDanger);

function demand(overrides: Partial<ContentDemand> = {}): ContentDemand {
  return {
    id: 1,
    demandNo: 'CD-20261214-0001',
    title: '产品介绍文章',
    audience: '研发部',
    expectedAt: '2026-12-31',
    kind: 'ARTICLE',
    refs: [],
    format: '图文',
    submitterId: 9,
    status: 'submitted',
    reviewerId: null,
    claimerId: null,
    taskId: null,
    reviewResult: null,
    reviewReason: null,
    createdAt: '2026-12-14T10:00:00Z',
    updatedAt: '2026-12-14T10:00:00Z',
    ...overrides,
  };
}

function mountActions(
  item: ContentDemand,
  userId: number,
  permissions: string[],
) {
  return mount(ContentDemandActions, {
    props: { demand: item, currentUserId: userId, permissions },
  });
}

function mountView(roles: RoleCode[], permissions: string[]) {
  const pinia = createPinia();
  setActivePinia(pinia);
  const store = useSessionStore();
  store.$patch({
    user: {
      id: 9,
      username: 'u',
      displayName: '用户',
      mustChangePassword: false,
    },
    roles,
    permissions,
  });
  return mount(ContentDemandView, {
    attachTo: document.body,
    global: { plugins: [pinia, ElementPlus] },
  });
}

function buttonByText(wrapper: ReturnType<typeof mount>, text: string) {
  return wrapper
    .findAll('button')
    .find((button) => button.text().includes(text));
}

function dropdownItemByText(text: string): HTMLElement | null {
  const items = Array.from(
    document.querySelectorAll('.el-dropdown-menu__item'),
  );
  return (
    items.find((item) => item.textContent?.includes(text) ?? false) ?? null
  );
}

afterEach(() => {
  document.body.innerHTML = '';
});

beforeEach(() => {
  vi.resetAllMocks();
  mockedList.mockResolvedValue({ items: [], page: 1, pageSize: 20, total: 0 });
  mockedCreate.mockResolvedValue(demand());
  mockedWithdraw.mockResolvedValue(demand({ status: 'withdrawn' }));
  mockedClaim.mockResolvedValue(demand({ status: 'claimed' }));
  mockedDelete.mockResolvedValue(undefined);
  mockedConfirmAction.mockResolvedValue(true);
  mockedConfirmDanger.mockResolvedValue(false);
});

describe('content demand actions', () => {
  it('销售/经理/工程师按权限显示操作，提交人看不到评估', async () => {
    mockedList.mockResolvedValue({
      items: [demand()],
      page: 1,
      pageSize: 20,
      total: 1,
    });
    const sales = mountView(['sales_ops'], ['content.request.create']);
    await flushPromises();
    expect(buttonByText(sales, '新建内容需求')).toBeDefined();
    expect(buttonByText(sales, '评估')).toBeUndefined();
    expect(buttonByText(sales, '指派')).toBeUndefined();
    expect(buttonByText(sales, '认领')).toBeUndefined();
    expect(buttonByText(sales, '撤回')).toBeDefined();

    const manager = mountActions(demand(), 5, [
      'content.request.review',
      'content.request.assign',
      'content.request.claim',
    ]);
    expect(buttonByText(manager, '评估')).toBeDefined();

    const pooled = mountActions(demand({ status: 'pooled' }), 5, [
      'content.request.review',
      'content.request.assign',
      'content.request.claim',
    ]);
    expect(buttonByText(pooled, '指派')).toBeDefined();
    expect(buttonByText(pooled, '认领')).toBeDefined();
    expect(buttonByText(pooled, '评估')).toBeUndefined();

    const engineer = mountActions(demand({ status: 'pooled' }), 5, [
      'content.request.claim',
    ]);
    expect(buttonByText(engineer, '认领')).toBeDefined();
    expect(buttonByText(engineer, '评估')).toBeUndefined();
    expect(buttonByText(engineer, '指派')).toBeUndefined();
  });

  it('列表加载、撤回、认领与新建提交', async () => {
    mockedList.mockResolvedValue({
      items: [demand()],
      page: 1,
      pageSize: 20,
      total: 1,
    });
    const wrapper = mountView(['sales_ops'], ['content.request.create']);
    await flushPromises();
    expect(wrapper.text()).toContain('产品介绍文章');

    await buttonByText(wrapper, '撤回')?.trigger('click');
    await flushPromises();
    await flushPromises();
    expect(mockedWithdraw).toHaveBeenCalledWith(1);

    mockedList.mockResolvedValue({
      items: [demand({ status: 'pooled' })],
      page: 1,
      pageSize: 20,
      total: 1,
    });
    const engineer = mountView(['engineer'], ['content.request.claim']);
    await flushPromises();
    await buttonByText(engineer, '认领')?.trigger('click');
    await flushPromises();
    expect(mockedClaim).toHaveBeenCalledWith(1);

    await buttonByText(wrapper, '新建内容需求')?.trigger('click');
    await flushPromises();

    await wrapper.find('input[placeholder="请输入标题"]').setValue('新需求标题');
    await wrapper.find('input[placeholder="请输入目标受众"]').setValue('目标受众');
    await wrapper.find('input[placeholder="请选择日期"]').setValue('2027-01-01');

    await buttonByText(wrapper, '提交')?.trigger('click');
    await flushPromises();
    expect(mockedCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        title: '新需求标题',
        audience: '目标受众',
        expectedAt: '2027-01-01',
      }),
    );
  });

  it('空态、加载与错误', async () => {
    mockedList.mockResolvedValue({ items: [], page: 1, pageSize: 20, total: 0 });
    const empty = mountView(['sales_ops'], ['content.request.create']);
    await flushPromises();
    expect(empty.text()).toContain('暂无内容需求');

    mockedList.mockReturnValue(new Promise(() => undefined));
    const loading = mountView(['sales_ops'], ['content.request.create']);
    expect(loading.find('.el-skeleton').exists()).toBe(true);

    mockedList.mockRejectedValue(new Error('boom'));
    const failed = mountView(['sales_ops'], ['content.request.create']);
    await flushPromises();
    expect(failed.text()).toContain('加载内容需求失败');
  });
});

describe('content self review hidden', () => {
  it('提交人即使有评估权限也看不到评估按钮', () => {
    const actions = mountActions(demand(), 9, [
      'content.request.review',
      'content.request.create',
    ]);
    expect(buttonByText(actions, '评估')).toBeUndefined();
  });
});

describe('content demand view', () => {
  it('状态列显示中文标签', async () => {
    mockedList.mockResolvedValue({
      items: [demand({ status: 'executing' })],
      page: 1,
      pageSize: 20,
      total: 1,
    });
    const wrapper = mountView(['sales_ops'], ['content.request.create']);
    await flushPromises();
    expect(wrapper.text()).toContain('执行中');
    expect(wrapper.text()).not.toContain('EXECUTING');
  });

  it('删除操作需要二次确认', async () => {
    mockedList.mockResolvedValue({
      items: [demand({ status: 'withdrawn' })],
      page: 1,
      pageSize: 20,
      total: 1,
    });
    const wrapper = mountView(['manager'], ['content.request.delete']);
    await flushPromises();
    await buttonByText(wrapper, '删除')?.trigger('click');
    await flushPromises();
    expect(mockedConfirmDanger).toHaveBeenCalled();
    expect(mockedDelete).not.toHaveBeenCalled();
  });

  it('删除确认后执行删除', async () => {
    mockedConfirmDanger.mockResolvedValue(true);
    mockedList.mockResolvedValue({
      items: [demand({ status: 'withdrawn' })],
      page: 1,
      pageSize: 20,
      total: 1,
    });
    const wrapper = mountView(['manager'], ['content.request.delete']);
    await flushPromises();
    await buttonByText(wrapper, '删除')?.trigger('click');
    await flushPromises();
    expect(mockedConfirmDanger).toHaveBeenCalled();
    expect(mockedDelete).toHaveBeenCalledWith(1);
  });

  it('撤回操作需要确认', async () => {
    mockedConfirmAction.mockResolvedValue(false);
    mockedList.mockResolvedValue({
      items: [demand()],
      page: 1,
      pageSize: 20,
      total: 1,
    });
    const wrapper = mountView(['sales_ops'], ['content.request.create']);
    await flushPromises();
    await buttonByText(wrapper, '撤回')?.trigger('click');
    await flushPromises();
    expect(mockedConfirmAction).toHaveBeenCalled();
    expect(mockedWithdraw).not.toHaveBeenCalled();
  });

  it('更多菜单包含次要操作', async () => {
    mockedList.mockResolvedValue({
      items: [demand({ status: 'pooled' })],
      page: 1,
      pageSize: 20,
      total: 1,
    });
    const wrapper = mountView(['manager'], [
      'content.request.assign',
      'content.request.claim',
    ]);
    await flushPromises();
    expect(buttonByText(wrapper, '指派')).toBeDefined();
    expect(buttonByText(wrapper, '更多')).toBeDefined();
    await buttonByText(wrapper, '更多')?.trigger('click');
    await flushPromises();
    expect(dropdownItemByText('认领')).not.toBeNull();
  });

  it('类型下拉包含全部 6 个选项', async () => {
    mockedList.mockResolvedValue({
      items: [],
      page: 1,
      pageSize: 20,
      total: 0,
    });
    const wrapper = mountView(['sales_ops'], ['content.request.create']);
    await flushPromises();
    await buttonByText(wrapper, '新建内容需求')?.trigger('click');
    await flushPromises();
    await wrapper.find('.el-select').trigger('click');
    await flushPromises();
    const text = document.body.textContent ?? '';
    expect(text).toContain('文档');
    expect(text).toContain('视频');
    expect(text).toContain('课程');
    expect(text).toContain('案例');
    expect(text).toContain('白皮书');
    expect(text).toContain('其他');
  });
});
<<<END>>>