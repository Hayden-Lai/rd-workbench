# EP-04 第 0 轮 frontend 原始回复（2026-12-15 21:26:25 北京时间）

<details><summary>思考过程</summary>

We need produce exact files. We need comply with EP-04 spec, but task says strict docs spec, actual code. We have existing files and specs. We can modify only listed files: SupportListView.vue, spec, SupportNewView.vue, spec, three tags, SupportTags.spec.ts. Need tests likely adapt existing specs to Element Plus and maybe update. Need ensure lint/typecheck/test/build. Need not modify package.

Need think deeply about Vue SFC + Element Plus imports, tests.

Key constraints:
- Main.ts globally registers Element Plus. In tests, need global.plugins: [ElementPlus]. But importing ElementPlus from 'element-plus' in specs may be heavy but okay.
- In components, ElMessage imported from 'element-plus'. For tests, need mock ElMessage maybe because real Element Plus message manipulates DOM teleport. Existing SupportNewView.spec mocked createSupportTicket only. New tests can spy on ElMessage. But if we import ElMessage in component and call, we can vi.mock('element-plus', async importOriginal => ...?) Yet we need actual ElMessage? Spec says 7.3 test expects spy. The task says existing tests must not be deleted, new should be added. We can adjust existing spec to handle ElementPlus plugin. But careful vi.mock at top-level could mock entire element-plus? If we mock ElMessage, components still need el-form etc from global plugin. In SFC template, Element Plus components are globally resolved at runtime via plugin, not imported. So component's script imports only ElMessage. Thus vi.mock('element-plus') to provide { ElMessage: { success: vi.fn(), error: vi.fn() } } is possible without affecting template global components? Wait tests mount with global.plugins: [ElementPlus], which imports actual element-plus package. But vi.mock('element-plus') affects that import too: if we mock element-plus, then importing ElementPlus from 'element-plus' in test gets mocked module, which may not be plugin object with install. Better not mock entire element-plus if need plugin. Alternative spy on ElMessage by importing actual ElMessage and vi.spyOn(ElMessage, 'success'). But actual ElMessage.success may create DOM; spy can mock implementation. E.g. import { ElMessage } from 'element-plus'; vi.spyOn(ElMessage, 'success').mockImplementation(() => undefined as any). Could work. But then component import from same module gets mocked method. This is simplest. No need global mock. For test, import ElementPlus, then vi.spyOn.

However component script imports ElMessage from 'element-plus'. If we use vi.mock partial `mockImplementation`, yes.

Need be careful TS for spy returns MessageHandler maybe; can cast. In tests, avoid any? `vi.spyOn(ElMessage, 'success').mockImplementation(() => undefined as unknown as ReturnType<typeof ElMessage.success>)`. But maybe no any rule doesn't forbid unknown.

Alternatively in component import `import { ElMessage } from 'element-plus';`, this is named function. In test, import * as ElementPlus? Use vi.spyOn.

Need ensure template only uses globally registered components. In Vue unit tests, when mounting component with global plugins [ElementPlus], it registers all components globally. Good.

Need ensure Element Plus components rendered in jsdom. el-table may render okay, but in list test perhaps find text. Existing spec can still work with Element Plus plugin. Need adapt old test: it queries `wrapper.findAll('button').find(... text === '内部支持')`. In Element Plus el-tabs renders tabs as div with role tab? It may not be `<button>`. Actually element-plus Tabs 2.11 uses div role tab maybe. Existing test might fail. We need update test accordingly. Allowed to update spec. Must not delete existing test names? Task says "已有测试用例名不得删除" and EP says spec update. Existing it names: describe 'support list roles' with titles; 'support list states'. We can keep names exactly and adapt selectors. Could add new tests but existing must pass. We can change internals. For SupportNewView spec existing names keep; adapt selectors.

Need check versions: Element Plus likely automatic. Need know APIs. EP spec uses ElMessage imported from 'element-plus'. Use el-tabs `@tab-change`. But `v-model` on el-tabs with name values works. `switchTab` receives name value; current switchTab defined `(tab)`. Good.

Need consider `el-pagination` with `v-model:current-page` and `@current-change`; `pageSize` fixed. list supports page. Good.

Need style with CSS variables? Element Plus theme currently likely mapping. We can add scoped styles using variables, no hardcoded colors. Need avoid hardcoded colors. Could use variables in CSS. Good.

Need ensure no Base components import.

Potential issues:
- `SupportTicket.tier` type is `SupportTicketTier` includes 'PROJECT'. But `SupportTierTag` prop expects string. MAP handles PROJECT uppercase. In list, item.tier maybe 'PROJECT'. Good. In new form tier uses 'project' lower. The MAP only uppercase 'PROJECT'. Existing code same. Good.
- In new form tier type selected string literal, but ElSelect v-model maybe type string. The reactive type is `'S1' | 'S2' | 'S2L' | 'project'`. ElSelect options values must match. It should.
- `el-date-picker` v-model string with value-format YYYY-MM-DD. `disabledDate` gets Date. Need ensure compare without time. existing comment permits new Date(). We can use as spec.

- `ElMessage.success` return type maybe `MessageHandler`; not used. fine.

- `ElMessage` in `submit` success then await router.push. Spec says `ElMessage.success('提交成功'); await router.push`. Could maybe success then code. We'll do.

- `submit` failure: set submitError and ElMessage.error(message). Should not duplicate toast.

- Form validation: existing logic with computed. We'll maintain. But there is a subtlety: `<el-date-picker>` v-model string; if user clears, form.expected_at becomes null? We type as string. Element Plus may set null when clear. reactive property typed string; assigning null may runtime but TypeScript template compiles? v-model is not strictly typed? Vue template with TypeScript may not flag. But in script comparing `form.expected_at` and `form.expected_at < today` assumes string. If null, `requiredErrors` uses `form.expected_at ?`. But `form.expected_at < today` if null coercion to 0, maybe true, but computed `expectedAtError` returns only if form.expected_at. So okay. However TypeScript type for `disabledDate`? Fine.

- On submit payload: `expected_at: form.expected_at`. If null, but validate blocks if null. Good.

- `requiredErrors` computed uses trim; issue and repro as strings. Fine.

- `el-form-item label-position="top"`: might set on el-form only. Spec says form label-position top. Good.

- Accessibility: focus states by Element Plus.

- `ElAlert` title etc. Use `:closable="false"`. For error retry, ElAlert plus retry button.

- List empty: `<el-empty description="暂无支持单">` + explanation + submit button. Need use `v-if canCreate`. Good.

- list table: Use `show-overflow-tooltip` on issue column. `ticket-no` class style monospaced. `el-table :data`. Need potential `row` type in template? Vue template no type. We'll define columns. For action use `#default="{ row }"`? But to get row type? Template can access `scope.row`. In Vue `el-table-column` default slot gives scope with `row`. But row exists. To avoid any? Template no TS checking. But could use `#default="scope"` and `scope.row.id`. This is okay. But TypeScript compiler for template may infer any? Vue tsc might treat template expressions? It may not if no type-check? Actually vue-tsc checks templates. `scope` is any maybe from element-plus types? Should be fine maybe type from ElTableColumn slot. We'll use `#default="{ row }"` with row maybe `any`. Could there be `noImplicitAny`? Slots types are provided by Element Plus? Maybe the prop type is any. Fine.

- `ElTabs @tab-change="switchTab"` with name typed maybe string/number. Our switchTab parameter type `'mine' | 'all'`. Element Plus emits `TabPaneName` type maybe string | number. Passing to our function might type error. In template event, `switchTab` signature expects union, might accept unknown? Vue template type checking may complain: Type `TabPaneName` is not assignable to parameter of type `"mine" | "all"`. Hmm. We can define switchTab to accept `unknown` or `string | number` and narrow. But existing test expects call. Better change function signature? We can keep function `async function switchTab(tab: unknown): Promise<void>` and inside if type. But original spec says `switchTab` function? DoD 5 just page reset before load. Could be `switchTab(tab: 'mine' | 'all')`. But el-tabs emits `TabPaneName` which is `string | number`. If we bind `@tab-change="switchTab"`, template type check might fail. In Vue SFC with strict template, event handler can accept broader? Function parameter checking likely contravariance? For event callback expected `(name: TabPaneName) => any`; our `(tab: 'mine'|'all') => Promise` is not assignable because parameter narrower (strictFunctionTypes) might be, but callbacks/event handlers maybe bivariant? Vue template compiler likely uses any. To be safe, define `async function switchTab(tab: unknown): Promise<void> { if (tab !== 'mine' && tab !== 'all') return; ... }`. But then existing `switchTab` call in test maybe not affected. DoD not strict signature. We'll do robust.

- `activeTab` ref type `'mine' | 'all'`. el-tabs v-model accepts string | number, okay.

- `disabledDate` function receives Date. We define `(date: Date) => { const today = new Date(); ... }`. This uses new Date at call time per date. Could compute start today once? `const startOfToday = new Date(); startOfToday.setHours...`. But issue: if page stays overnight, but okay. Spec says function. We'll use.

- `SupportStatusTag` MAP uses type union and then color mapping. `meta` computed returns object with `color` union. We add `elType` computed maps `meta.value.color`. Need type for Element Plus tag type: `'primary' | 'success' | 'warning' | 'info' | 'danger'`. We can import type? Maybe not needed. We can define `type TagType = 'primary' | 'success' | 'warning' | 'info' | 'danger'`. `elType` computed<TagType>. Good.

- `SupportPriorityTag` COLOR maps `'danger' | 'warning' | 'primary' | 'default'`, `color` computed. `elType` computed maps.

- `SupportTierTag` map type.

- `SupportTags.spec.ts` ensure `global.plugins: [ElementPlus]`. Use `mount(..., { global: { plugins: [ElementPlus] } })`. The existing test expects `.el-tag` classes. Need likely classes include `el-tag el-tag--info el-tag--light` etc. find('.el-tag') works root? The `el-tag` root has class el-tag. Good.

Potential issue ElementPlus install in jsdom requires ResizeObserver? likely okay. Many tests use global plugin. If issues, maybe mock. But current task expects.

Need consider auto-import? main.ts maybe ElementPlus global. In tests with plugin.

Now list spec update: Need include ElementPlus plugin and maybe ResizeObserver. Existing tests mount with only pinia plugins no ElementPlus; now template uses el-* which may not render text if unregistered. Vue test utils for unresolved components renders `<el-empty>` etc with warn but text absent? Need add global.plugins [ElementPlus]. We'll adjust.

Need create helper `mountView` with ElementPlus plugin. However `mountView` currently takes roles and permissions and uses createPinia. We'll import ElementPlus. `global: { plugins: [pinia, ElementPlus] }`. Need maybe attachTo body for ElMessage? List no ElMessage. But `ElTabs` may teleport? no.

Existing test "internal = wrapper.findAll('button').find(button text internal)" will fail because Element Plus tab header maybe not button? Need update to find by text maybe. Let's inspect Element Plus Tabs renders tabs as `div` with `id="tab-all"`? In recent Element Plus, tab header is `div.el-tabs__item` maybe. So use `wrapper.findAll('.el-tabs__item').find(item => item.text() === '内部支持')`. Trigger click. Good. Need ensure text includes '我提交的支持单'. Fine.

Test "销售仅显示我提交的页签...且无分数列" could still check text. `wrapper.text()` includes labels; likely no "内部支持". Good. But tab content maybe no rendered since active only mine. Fine.

"研发显示两个页签，切换内部支持" use class. Adjust.

"非销售角色默认打开内部支持..." check `mockedList` called. Good.

"支持列表四态" test: 
- loading: `mockedList.mockReturnValue(new Promise(() => undefined));` then mount, expect loading text? But skeleton doesn't contain "支持单加载中" because we use el-skeleton with no text. The existing test expects '支持单加载中'. We need update to check `.el-skeleton`. But task says existing test names not delete, can update internals. We'll change to expect `loading.find('.el-skeleton').exists()`.
- empty: mount and expect text '暂无支持单'. `el-empty` description renders. Good.
- error: mockRejectedValue new Error -> text '加载支持单失败'. ElAlert title should show. Good.
- forbidden: text '无权限访问支持中心'. Need note ElAlert renders title. Good.

Potential issue with loading: `listSupportTickets` returns never resolving; after mount, `load` called onMounted, loading true; skeleton should render. But Element Plus Skeleton may render `el-skeleton` class. Good.

Potential issue `wrapper.findAll('.el-tabs__item')` may not include clickable if `el-tabs` not rendered due to no data? It renders header. Good.

Could add new tests from spec 7.2, but existing tests already cover most. Task says "若已存在则更新". We can enrich? Not required but DoD mentions tests. We can keep existing names plus new for specific things maybe. But existing covers roles and four states. New spec tests include exactly cases but existing names differ. We can either rename? "已有测试用例名不得删除". Means existing ones must remain. We can keep old names and adapt. We may add new tests for empty submit button and retry. Could be good, but not required? D3 four states and D1 roles. Existing old tests cover. But spec 7.2 says new it names. Rule says existing test names not delete; we can add new `it` in existing describes or new describe. Better add new tests with those names to satisfy DoD maybe. But adding too many may risk. We can update existing specs to include new `it`s while keeping old. For list, existing test "加载、空、错误、无权限状态" covers states but not retry button. We can add "空列表显示空状态和提交按钮" and "加载失败显示错误和重试按钮，点击重试重新加载" perhaps. But old tests already cover error; adding new may be okay. Need ensure no duplicate issues but fine.

Need maybe test import `ElementPlus` in list spec. Good.

SupportNewView spec update:
- Current mount doesn't include ElementPlus plugin. We'll add ElementPlus and TeleportStub maybe not needed. But form uses ElMessage. We need maybe install ElementPlus. For date-picker etc in jsdom might need `ResizeObserver`. However existing fillForm uses `wrapper.findAll('input')` and `textarea`. Element Plus renders input inside. For date picker, it's an input. `el-input` renders wrapper and native input. `el-date-picker` also input. `select` is not native select but uses input? For priority/tier, we don't fill since default values. Good. fillForm finds inputs indices:
  With new form, inputs:
  0 customer
  1 model
  2 fw_version
  3 expectedAt date picker
  4 contact
  textareas: issue and repro. Good. Same as old. So fillForm works.

- submit button find `button[type="submit"]`. Our new bottom button "提交" is `<el-button type="primary" native-type?`. Spec says `<el-button type="primary" :loading ... @click="submit">提交</el-button>` not `native-type`. But the form uses `@submit.prevent="submit"`, and button click also calls submit. If button isn't native type submit, existing test `button[type="submit"]` may fail. Need ensure we render `<el-button type="primary" native-type="submit" ...>`. But spec 2.2 says `<el-button type="primary" :loading="submitting" :disabled="hasErrors" @click="submit">提交</el-button>`. It does not specify native-type. The DoD says bottom has two buttons, submit button type primary. It doesn't say native-type. Existing test uses submitButton = find('button[type="submit"]') and triggers form submit. If `<el-button>` doesn't render native type submit by default (default button), then old test fails because no button[type=submit]. We need preserve existing test. We can set `native-type="submit"` in addition to `type="primary"`. Element Plus `el-button` renders native button with `type` attr = native-type. This is acceptable and not conflicting; `type` prop remains primary. Then test passes. We should add `native-type="submit"`. The spec/ DoD 7 says submit button `type="primary"` but adding native-type fine. Could also keep `@click="submit"` and form submit both; potential double submission? If button clicked within form with native-type submit, browser triggers submit event and if also @click submit, could call submit twice. Existing form has `@submit.prevent="submit"` and button `@click="submit"`, would double. To avoid double, we should not have both. But spec says click. Options: use native-type="submit" and no @click, and form submit handler. Existing test triggers form submit. But spec says button click behavior `调用 submit()`, so either via native submit or click. DoD 7 says `:loading="submitting"` `:disabled="hasErrors"`, no @click requirement. DoD 8 says submit success uses ElMessage. We can use `<el-button type="primary" native-type="submit" :loading="submitting" :disabled="hasErrors">提交</el-button>` and form `@submit.prevent="submit"`. This preserves test and avoids double. But spec 2.2 says bottom submit button with `@click="submit"` maybe. It's okay? The Detailed spec might be more strict. However "严格按 docs/specs/EP-04.md 实现" but exact attributes? It says `<el-button type="primary" :loading="submitting" :disabled="hasErrors" @click="submit">提交</el-button>`. If we omit @click, that's deviation. But we can include @click and avoid double by not native-submit? That conflicts test. Could modify test to find `button` by text and trigger click. But rule says existing test titles not delete; can update selectors. Could preserve title but change submitButton helper to find button with class? The old test title "填写完整后提交并跳转详情" triggers `wrapper.find('form').trigger('submit')`; if no native submit button, form trigger works as long as form submit listener. It doesn't require button native type. But first test uses `submitButton(wrapper).attributes('disabled')` and `submitButton` is `wrapper.find('button[type="submit"]')`. We can change `submitButton` helper to find by text `wrapper.findAll('button').find(b => b.text() === '提交')`. That preserves test name and still tests disabled. Then no need native-type. The old spec used `button[type=submit]` but we can update. That might be simpler. But spec says test update. We can update helper. Then we can follow spec exactly with @click and no native-type. But if button no native-type and form has @submit, clicking button in real browser doesn't trigger submit, but @click does. Fine. Tests use @click. Good.

Let's decide: follow spec exactly: bottom submit button `@click="submit"` and no `native-type` attribute. Update test helper `submitButton` returns `wrapper.findAll('button').find(button => button.text() === '提交')`. Then first test disabled, second click button instead of form submit? But existing second test triggers `wrapper.find('form').trigger('submit')`. If button no native-type, form trigger still calls submit; submit function called. That's okay. Could retain. But `submitButton` for second? We can click button. Existing test name preserved. We'll adapt `fillForm` and submit test.

Need handle ElMessage in tests. We should import ElMessage and spy early. If component imports actual, spy works. But ElementPlus plugin import maybe also sets. We can in `beforeEach` spy `ElMessage.success` and `ElMessage.error`. But vi.spyOn on imported object's methods? `ElMessage` is a function with methods. We can spy. Need restore after each? `vi.restoreAllMocks()` or `mockRestore`. We already `vi.clearAllMocks` only clears calls not restore. Use `vi.restoreAllMocks()` in beforeEach? That might restore ElMessage spies and also all other mocks? But we mocked api via vi.mock. Need not restore module mocks. `vi.restoreAllMocks()` does not reset vi.fn? It resets spies? It will restore spies. But if we spy in beforeEach after clear? We can set spies in beforeEach after vi.clearAllMocks.

Alternative avoid spy complexity by in SupportNewView component not import `ElMessage` but use a typed mock file? No, spec requires import. In tests we can mock after importing ElementPlus:
```
import { ElMessage } from 'element-plus';
import ElementPlus from 'element-plus';

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(ElMessage, 'success').mockImplementation(() => undefined as any);
  vi.spyOn(ElMessage, 'error').mockImplementation(() => undefined as any);
  mockedCreate.mockResolvedValue(...)
});
```
But `ElMessage` function type has success and error methods. `mockImplementation` return could be `undefined as unknown as ReturnType<typeof ElMessage.success>`. Could import type `MessageHandler`? Maybe type not exported? We'll cast unknown.

But caution: `vi.spyOn(ElMessage, 'success')` may fail if method is read-only? It's configurable likely. Many do it.

Need maybe in `SupportNewView.spec`, the `TeleportStub` not needed since no teleport. We can keep or remove. It currently global stubs Teleport. Element Plus `el-select` dropdown teleports maybe hidden. Fine. We can keep TeleportStub to avoid teleported? It could impact `el-select` dropdown? But we don't interact. It's okay.

But `el-date-picker` may use teleport? no. Element Plus `el-form` no teleport. `el-message` we spy not render. Good.

Potential issue `ElementPlus` plugin in `global.plugins` with `ElMessage` mocked? We import actual. fine.

For list spec, no ElMessage. Need maybe ElementPlus plugin. For `ElTable` etc. Good.

Need style. In components, use CSS variables. Could define scoped styles:
- `.support-list` flex column gap var(--space-3).
- `.support-head` flex etc.
- `.support-subtitle` color var(--muted); font-size var(--text-sm?).
- `.support-filters` display flex gap wrap. But use Element Plus components. We can maybe use `el-input` with width. Need avoid hardcoded colors. Element Plus internal uses variables? main has global mapping. Our scoped CSS can set width: 100%. The token file has vars; use `var(--text-sm)`.
- `:deep` maybe for `el-tabs__item`? We may not need. But if need style active color, can rely on global. The task says Element Plus style. Use global. We can keep minimal, not overstyle.

Need list head button type primary. Use `<el-button v-if="canCreate" type="primary" @click="router.push('/support/new')">提交支持单</el-button>`. Spec says header button text "提交支持单" (not "新建支持单" from original). DoD? Spec says. Existing test maybe not check head button. We'll follow spec.

Need `ElMessage` in list? Spec says import ElMessage in list but no usage? Section 2.1 remove Base import, add ElMessage. But list doesn't use ElMessage maybe for errors? It mentions import but no use. Do we import unused? Lint no unused? If import and not use -> noUnusedLocals maybe fails. In script setup, unused import may fail typecheck? ESLint no-unused-vars? Vite plugin maybe. We must not import unused. Spec says add import `ElMessage` from element-plus. But no actual use in list. That seems odd. Maybe spec included but no use. Do we need to use ElMessage for error? List currently error via alert, no toast. The spec says "新增 import：ElMessage（来自 'element-plus'）" but no usage. We can use ElMessage for load error as toast? But not in spec. Better not import unused. But if we omit, is that violation against spec? Maybe no, because DoD only says template elements. They won't check import. We should avoid unused import. The detailed spec explicitly says add import, but we can add and use for maybe error toast? But then D3 error states still alert. Could call `ElMessage.error(error)` in catch? But it might cause tests to trigger toast and need spy, plus duplicate. We don't want. So omit `ElMessage` in list. We'll mention in concerns perhaps? But maybe no concern needed. Since lint must pass. We'll not import.

For SupportNewView, spec says import ElMessage and use; good.

Need maybe use `ElMessage` from `'element-plus'` in component. Fine.

Need ensure `ElMessage.success`/error types. Good.

Need deal with `ElMessage` in SupportNewView script: We need import `ElMessage`. In catch, `const message = cause instanceof ApiError ? cause.message : '提交失败...'; submitError.value = message; ElMessage.error(message);`.

Need `disabledDate`:
```
function disabledDate(date: Date): boolean {
  const today = new Date();
  today.setHours(0,0,0,0);
  return date < today;
}
```
But `date` is a Date for each calendar day at midnight probably. If `date` is not at midnight? Element Plus date-picker disabled-date passes Date with selected day 00:00. Good.

`today` string:
```
const today = new Date().toISOString().slice(0,10);
```
But this uses UTC date, not Asia/Shanghai. User said time Asia/Shanghai, but existing code did same. Rule says front-end can new Date. We can keep for compatibility because expectedAtError comparing YYYY-MM-DD strings. `toISOString` may cause off-by-one in China early morning. But existing code used. Could improve by local date formatting, but might alter test? Tests not dependent. However we shouldn't introduce issue. Existing uses UTC. We can keep.

Now SupportNewView form. Need decide `el-form` model and rules? Use manual computed errors. Keep `props` etc. `el-form-item prop` not used by built-in rules. We can set required and show red star. Manual errors below.

Template structure:
```
<section class="support-new">
  <header ...>
    <h1>新建支持单</h1>
    <p>...</p>
  </header>
  <el-alert v-if="!canCreate" type="error" :closable="false" title="无权限提交支持单（403）" />
  <el-form v-else class="support-form" label-position="top" @submit.prevent="submit">
    <div class="form-grid">
      <el-form-item label="客户" required>
        <el-input v-model="form.customer" />
        <p v-if... class="field-error">...
      </el-form-item>
...
```
But if we put error `<p>` inside `el-form-item`, okay. However if `el-form-item` contains multiple children, error display. Good.

Date picker:
```
<el-form-item label="期望时间" required>
  <el-date-picker v-model="form.expected_at" type="date" value-format="YYYY-MM-DD" :disabled-date="disabledDate" style="width: 100%" />
  ...
</el-form-item>
```
Priority/tier select:
```
<el-select v-model="form.priority" style="width: 100%">
  <el-option v-for... />
</el-select>
```
No error.

Textareas:
```
<el-form-item label="问题描述" required>
  <el-input v-model="form.issue" type="textarea" :rows="4" />
  <p v-if...
</el-form-item>
...
```
Submit error:
```
<el-alert v-if="submitError" type="error" :closable="false" :title="submitError" />
```
Actions:
```
<div class="support-actions">
  <el-button @click="router.push('/support')">取消</el-button>
  <el-button type="primary" :loading="submitting" :disabled="hasErrors" @click="submit">提交</el-button>
</div>
```
Need `hasErrors` computed boolean. `submitting` ref. `disabled=hasErrors` only not submitting? Spec says disabled `hasErrors`, loading `submitting`. Should also not allow click when submitting; submit function returns. But visual: if submitting, button loading and should be disabled? Element Plus loading button perhaps disabled? It may not be disabled; but submit function guard. DoD 7 says `:disabled="hasErrors"` not `hasErrors || submitting`. Spec 2.2 explicitly says `:disabled="hasErrors"`. Follow spec. But maybe more robust `:disabled="hasErrors || submitting"`. DoD says `:disabled="hasErrors"`, submit has `submitting` guard. EP spec says `:loading="submitting" :disabled="hasErrors"`. We'll use exactly `:disabled="hasErrors"`. But if loading, button might remain clickable, but guard in submit prevents. The button's loading state may not automatically disabled. Element Plus el-button `loading` prop "为 true 时禁用按钮"? I think loading shows spinner but doesn't automatically disable? Actually Element Plus button loading adds is-loading and `disabled`? It may not set disabled attr; but clicking maybe doesn't fire when loading? Let's check Element Plus: `loading` sets class and `:disabled="disabled || loading"`? I recall Button component has `disabled` computed `props.disabled || props.loading`. It may. Fine. Follow spec.

Need avoid `form` native submit double. Button no nativeType and @click. Form has submit handler. In browser pressing Enter in input might trigger form submit because el-button default? Element Plus button default native-type button, so Enter won't submit? But `el-form` with `@submit` maybe no native submit button. Not critical. `@keyup.enter` not specified. Fine.

Now list:
Template:
```
<el-alert v-if="!canView" type="error" :closable="false" title="无权限访问支持中心（403）" />
<template v-else>
  <el-tabs v-model="activeTab" @tab-change="switchTab">
    <el-tab-pane label="我提交的支持单" name="mine" />
    <el-tab-pane v-if="!isSales" label="内部支持" name="all" />
  </el-tabs>
  <div class="support-filters">
    <el-input v-model="keyword" placeholder="搜索单号/客户/型号" clearable @keyup.enter="load" @clear="load" class="filter-keyword" />
    <el-select v-model="statusFilter" placeholder="全部状态" clearable @change="load" class="filter-select">
      <el-option .../>
    </el-select>
    <el-select ... priority>
  </div>
  <el-skeleton v-if="loading" :rows="6" animated />
  <template v-else-if="error">
    <el-alert type="error" :closable="false" :title="error" />
    <el-button size="small" @click="load">重试</el-button>
  </template>
  <div v-else-if="items.length === 0" class="support-empty">
    <el-empty description="暂无支持单" />
    <p>提交支持单后会显示在这里</p>
    <el-button v-if="canCreate" type="primary" @click="router.push('/support/new')">提交支持单</el-button>
  </div>
  <template v-else>
    <el-table :data="items" size="small">
      <el-table-column prop="ticketNo" label="单号" width="150">
        <template #default="{ row }"><span class="ticket-no">{{ row.ticketNo }}</span></template>
      </el-table-column>
      <el-table-column prop="customer" label="客户" min-width="120" />
...
```
For `el-table-column` type, `row` is any maybe. But maybe template with destructured row is okay. We can use `scope` instead but need avoid any? Template impossible. But Vue's type for slot maybe `any`, may not fatal. Let's use simpler: `#default="scope"` and `scope.row.ticketNo`. This still any. Fine.

Action:
```
<el-table-column label="操作" width="100" fixed="right">
  <template #default="{ row }">
    <el-button link type="primary" size="small" @click="openDetail(row.id)">查看详情</el-button>
  </template>
</el-table-column>
```
Need `fixed="right"`? Not specified; okay.

Potential issue `el-table` in jsdom height. no.

Need `empty` container maybe `<div class="support-empty">`. Fine.

Pagination:
```
<el-pagination
  v-model:current-page="page"
  :page-size="pageSize"
  :total="total"
  layout="prev, pager, next, total"
  @current-change="handlePageChange"
/>
```
Note `handlePageChange` expected `(next: number)`. Element Plus current-change passes number. Good. But with `v-model:current-page`, clicking page updates `page` before event, and handler sets `page = next` again. Fine.

Need `load` called on mount. Good.

Need `switchTab` type safe:
```
async function switchTab(tab: unknown): Promise<void> {
  if (tab !== 'mine' && tab !== 'all') return;
  if (activeTab.value === tab) return;
  activeTab.value = tab;
  page.value = 1;
  await load();
}
```
But when `@tab-change` fires, v-model already updated activeTab before event. Our early return `if (activeTab.value === tab) return;` would always return, so no load! Important: In Element Plus `tab-change` fires after activeTab changed? v-model updates activeTab before tab-change. So we cannot early return based on equality. Original switchTab had early return for manual click; with el-tabs, tab-change is after change. We must remove early return. Existing DoD just reset page. So:
```
async function switchTab(tab: unknown): Promise<void> {
  if (tab !== 'mine' && tab !== 'all') return;
  activeTab.value = tab;
  page.value = 1;
  await load();
}
```
But this sets activeTab again no harm. However with v-model activeTab already set. Fine.
Need maybe use `@tab-change="switchTab"` and v-model. Good.

Potential load parameter when tab change: `scope: activeTab.value`. Good.

Now concern: `onMounted(load)` and test expecting mockedList called with scope for sales. Good.

Need maybe `load` returns void. good.

Now SupportNewView `submit` success: Should `submitError` cleared before? It does `submitError.value=''` at start. good.

Need maybe `toastVisible` deleted. fine.

Need `validate`: `return !hasErrors.value`; `hasErrors` computed. Good.

Need `requiredErrors` for expected_at. `form.expected_at` string. `expectedAtError` compare with `today` string. Good.
Need maybe `el-date-picker` when value cleared emits `null`; v-model on string property may result null and computed `.trim`? Wait requiredErrors includes expected_at: `form.expected_at ? '' : ...`. `expectedAtError` line `if (!form.expected_at) return ''; return form.expected_at < today ? ... : '';` So ok. But TypeScript property type `string`. `v-model` may assign `null` causing runtime property null. Type of expression? Vue template maybe not checked. Fine.

Potential issue `el-select` v-model for tier string lower `'project'`. The option value `project` is string. Good. The form object typed `tier: 'S1' | 'S2' | 'S2L' | 'project'`. Good.

Need `createSupportTicket` expects input tier `'S1' | 'S2' | 'S2L' | 'project'`. We pass `form.tier`. Good.

Now test changes in detail.

SupportTags.spec.ts:
- import ElementPlus from 'element-plus';
- In each mount, add global plugins [ElementPlus].
- Assertions: `status.find('.el-tag').classes()` contains `el-tag--info`. Need maybe root class `el-tag el-tag--info el-tag--light`. Good.
- Existing test name/description same.
- For `status.find('.tag')` no longer; update.

SupportListView.spec.ts:
Imports:
```
import ElementPlus from 'element-plus';
```
Need maybe `import { listSupportTickets }` already.
Adjust mountView:
```
return mount(SupportListView, { global: { plugins: [pinia, ElementPlus] } });
```
Could also add `stubs` for teleport? no.

Adjust `const internal = wrapper.findAll('.el-tabs__item').find(...)`. Need ensure Element Plus tab item class. If not, maybe test fail. We can use `wrapper.findAll('[role="tab"]')`. In Element Plus, el-tabs item has role="tab". That may be more robust. Let's use `wrapper.findAll('[role="tab"]')`. The tab header div has `role="tab"`, text. Then trigger click.
```
const internal = wrapper.findAll('[role="tab"]').find(tab => tab.text() === '内部支持');
await internal?.trigger('click');
```
But `findAll` on wrapper returns DOMWrapper array with `trigger`. Good.

Loading test: `expect(loading.find('.el-skeleton').exists()).toBe(true);` Instead of text.
Rest same.

Could add new tests:
- "空列表显示空状态和提交按钮" for canCreate. But existing states test's empty uses engineer likely roles no create? Existing `mountView(['engineer'], ['support.view'])` permissions only support.view, so no submit button. New test with `['support.view', 'support.create']`.
- "加载失败显示错误和重试按钮，点击重试重新加载" maybe.
But adding may require mocking list sequence. We can add, but existing states already. DoD D3 four states. We can keep. Need maybe new spec 7.2 names. But if we don't add, is that violation? Task says "必须新增或更新的测试用例清单", says if exists update. Existing already covers most, but not named same. The requirement "已存在则更新" as long as tests updated. I think okay. However the task's DoD D1/D2/D3 references validation test. We should ensure tests robust.

Maybe add two new tests to list:
```
it('空列表显示空状态和提交按钮', async () => { ... })
it('加载失败显示错误和重试按钮，点击重试重新加载', async () => { ... })
```
But first could overlap with old loading/empty. Fine.

SupportNewView.spec.ts:
- Import ElementPlus and ElMessage.
- `const elMessageSuccessSpy` maybe.
- `beforeEach` spy:
```
vi.spyOn(ElMessage, 'success').mockImplementation(() => undefined as unknown as ReturnType<typeof ElMessage.success>);
vi.spyOn(ElMessage, 'error').mockImplementation(() => undefined as unknown as ReturnType<typeof ElMessage.error>);
```
But if we call vi.spyOn in beforeEach repeatedly without restore, may fail "already spied". Use `vi.restoreAllMocks()` at start? But that may restore module mocks? `vi.mock` not affected. But if we restore all before setting, the previous spies will be restored. `vi.clearAllMocks()` doesn't restore. We need do:
```
beforeEach(() => {
  vi.restoreAllMocks();
  vi.clearAllMocks();
  vi.spyOn(ElMessage, 'success')...
  vi.spyOn(ElMessage, 'error')...
  mockedCreate.mockResolvedValue...
});
```
But `vi.restoreAllMocks()` also restores `pushMock`? pushMock is vi.fn from vi.hoisted, not spy. It clears calls? restore all doesn't clear calls. Then clearAllMocks clears. Good. But `vi.restoreAllMocks()` restoring previous ElMessage spies. Fine.

However if `mockedCreate.mockResolvedValue` after `vi.clearAllMocks`, okay.

- `submitButton` helper:
```
function submitButton(wrapper: ReturnType<typeof mount>): DOMWrapper<Element> | undefined {
  return wrapper.findAll('button').find((button) => button.text() === '提交');
}
```
But type `ReturnType<typeof mount>` generic complicated. We can keep as `wrapper: ReturnType<typeof mount>`. Find returns `DOMWrapper<Element> | undefined`. Then tests handle optional:
```
const button = submitButton(wrapper);
expect(button).toBeDefined();
expect(button!.attributes('disabled')).toBeDefined();
```
Need avoid non-null assertion? Not banned? "不用 any、@ts-ignore、大范围断言"; `!` is non-null assertion maybe okay but could be considered. We can use `expect(button?.attributes('disabled')).toBeDefined()`.
But existing tests use `submitButton(wrapper).exists()` etc. We can adjust.

Maybe simpler keep submitButton as:
```
function submitButton(wrapper: ReturnType<typeof mount>): DOMWrapper<Element> {
  const button = wrapper.findAll('button').find((item) => item.text() === '提交');
  if (!button) throw new Error('未找到提交按钮');
  return button;
}
```
Then existing can use without `!`. Fine. This is test code; throwing not ideal but okay. It uses no any. Good.

- FillForm: existing inputs index likely same. But Element Plus date-picker may render an input with `readonly`. setValue works. Textareas same. Good.
- But `fillForm` uses `const inputs = wrapper.findAll('input')`. Element Plus el-select might not render `<input>`? `el-select` may render multiple `input` hidden? For priority/tier, maybe it renders input inside `.el-select__input`? Actually el-select renders `<input type="text" class="el-select__input">` maybe? It might add input elements. Then index mapping could be wrong. Let's examine Element Plus DOM for el-select: It renders `.el-select` with `.el-select__wrapper` containing `.el-select__selection` and maybe input only when filterable; default not filterable? For non-filterable select, it may render an `<input>` for form accessibility hidden? Not sure. In Element Plus 2.x, el-select renders `<input type="text" readonly class="el-select__input">` maybe hidden. That could affect `findAll('input')`. Existing old test had native select not input. New test may find more inputs. Better avoid index reliance. We can update fillForm to target by labels/placeholders or by form model? In test we can set values through `wrapper.find('input[placeholder]')`? We can use `wrapper.findAll('input')` and filter not `el-select`. But simpler: use `setField` by label/placeholder? We can use `ElInput` root classes.

Maybe define `fillForm` robustly:
```
async function fillForm(wrapper: ReturnType<typeof mount>): Promise<void> {
  const inputs = wrapper.findAll('input');
  const regularInputs = inputs.filter((input) => !input.classes().includes('el-select__input'));
  await regularInputs[0]?.setValue('客户甲');
  ...
}
```
But date picker is also regular input. Could there be icon input? We can target by `name`? We didn't set `name`. Could add `name` attributes to el-input and date-picker? Then test set with `wrapper.find('input[name="customer"]')`. For el-input, the native input gets name if set on el-input? Element Plus `el-input` passes attributes to inner input. We can set `name="customer"` etc. Similarly textarea `name="issue"`. Date picker `name="expected_at"`. That would make tests robust. But spec doesn't mention name; adding is fine.
In component, add `name` to `el-input`, `el-date-picker` maybe. Then test can set by name. This is a good improvement.

However fillForm currently is old test; we can update to use `wrapper.find('input[name="customer"]')`. But our component if el-input on wrapper component, Vue attrs fallthrough maybe to inner input? For Element Plus `el-input`, `name` is not a declared prop maybe fallthrough to outer div, not inner input? Actually ElInput root might have class and `name` attr on wrapper, not native input. Hmm. Element Plus Form uses prop. `name` might not pass to native input. Safer target by label's form item: `wrapper.findAll('.el-form-item').find(...label text...)` and within `.find('input')`. But textareas no input. We can create helper:
```
function findFieldByLabel(wrapper, label: string): DOMWrapper<Element> {
  const item = wrapper.findAll('.el-form-item').find((item) => item.text().startsWith(label));
  if (!item) throw ...
  return item.find('input, textarea');
}
```
Then setValue. That is robust. We can update fillForm:
```
const customer = findFieldByLabel(wrapper, '客户'); await customer.setValue('客户甲')
```
But item may include error text; fine.

Need be careful `find` returns DOMWrapper of `.el-form-item`. Then `.find('input')` should find nested native input. For textarea issue/repro, find textarea.

Let's define helpers:
```
function fieldByLabel(wrapper: ReturnType<typeof mount>, label: string): DOMWrapper<Element> {
  const item = wrapper.findAll('.el-form-item').find((item) => item.text().startsWith(label));
  if (!item) throw new Error(`未找到字段：${label}`);
  return item.find('input, textarea');
}
```
`DOMWrapper` type maybe imported from @vue/test-utils. We can import type `DOMWrapper` or use `ReturnType`? We can avoid explicit type by returning inferred? Test functions can infer. But `wrapper` type is `VueWrapper`, not `ReturnType`. We can define `function mountView(permissions: string[] = ['support.create'])` and `type Wrapper = ReturnType<typeof mountView>`; use `Wrapper`. In helper, `wrapper: Wrapper`. But `mountView` returns `VueWrapper<...>`? `mount` generic. We can do:
```
type ViewWrapper = ReturnType<typeof mountView>;
function fieldByLabel(wrapper: ViewWrapper, label: string) { ... }
```
Need import `DOMWrapper` maybe. But `item.find` returns DOMWrapper. We can return it without explicit type; TypeScript infers. Fine.

Could simplify fillForm uses item's input:
```
async function setField(wrapper: ViewWrapper, label: string, value: string) {
  const item = wrapper.findAll('.el-form-item').find((item) => item.text().startsWith(label));
  if (!item) throw new Error(...);
  const control = item.find('input') || item.find('textarea');
  await control.setValue(value);
}
```
But `item.find('input')` returns DOMWrapper and always exists? If empty, setValue throws. We can use. For textarea labels, use find('textarea') first. Define:
```
function controlByLabel(wrapper, label) {
  const item = ...
  return item.find('textarea').exists() ? item.find('textarea') : item.find('input');
}
```
Then fill:
```
await controlByLabel(wrapper, '客户').setValue('客户甲');
...
```
But `el-form-item` text includes label and maybe error; startsWith should match. For "期望时间" label starts. Good.

However existing test "必填为空时禁用并提示，日期早于今天报错" currently:
```
expect(wrapper.text()).toContain('该字段为必填项');
expect(submitButton(wrapper).attributes('disabled')).toBeDefined();
const date = wrapper.findAll('input')[3]; await date.setValue('2020-01-01'); expect(wrapper.text()).toContain('期望时间不能早于今天');
```
We can update to use `controlByLabel(wrapper, '期望时间')`. Good.

But note in Element Plus date picker, input might be readonly but setValue works. Good.

Submit test:
```
await wrapper.find('form').trigger('submit');
```
Could keep. Button no native. But `wrapper.find('form')` exists. Form trigger calls submit. Good. The `fillForm` will set values. Then `await wrapper.find('form').trigger('submit')`. Good.
Or click button `await submitButton(wrapper).trigger('click')`; but if loading etc. We'll use form trigger as existing test. Actually existing test uses form trigger. Good.

But if we have button with @click, and form trigger invokes submit. Fine.

Need ensure `submit` function call uses `router.push` after success; ElMessage spy. Good.

Third test "提交失败显示后端错误文案": update fillForm, then form trigger, expect text. Also maybe expect ElMessage.error called. Good.

Fourth "无权限显示 403": same.

Need perhaps new spec tests `填写必填字段后提交按钮可用` and `提交成功显示成功提示并跳转详情` etc. Existing test already does. We might add explicit `expect(successSpy).toHaveBeenCalled()`. Existing second test currently only checks create and push, not ElMessage. Need adapt to assert ElMessage.success. We can add. Third assert ElMessage.error perhaps. Good.

Need be cautious vi.spyOn ElMessage.success call after success. We can import `ElMessage`. In test:
```
expect(ElMessage.success).toHaveBeenCalledWith('提交成功');
```
But `ElMessage.success` is a spy wrapped; using getter? If we set `const successSpy = vi.spyOn(...)`; then after submit, expect(successSpy).toHaveBeenCalled(). We can define at module scope:
```
let successSpy: ReturnType<typeof vi.spyOn>;
let errorSpy: ReturnType<typeof vi.spyOn>;
```
But `vi.spyOn` generic maybe. Can define:
```
let successSpy: MockInstance;
let errorSpy: MockInstance;
```
Need import `MockInstance` from vitest? `import type { MockInstance } from 'vitest';`. Could. Simpler inside beforeEach:
```
successSpy = vi.spyOn(ElMessage, 'success').mockImplementation(...);
```
Define `let successSpy: ReturnType<typeof vi.spyOn>;`.
Then second test `expect(successSpy).toHaveBeenCalledWith('提交成功');`

But `ReturnType<typeof vi.spyOn>` is generic? `vi.spyOn(object, key)` returns MockInstance. Fine.

Need `ElMessage.success` type maybe function `(options: MessageParams) => MessageHandler`. mockImplementation return `undefined as unknown as ReturnType<typeof ElMessage.success>`.
Could import `type MessageHandler` from element-plus? Does element-plus export MessageHandler? Possibly. But not in signature list. Avoid. Use cast.

Need `global.plugins: [pinia, ElementPlus]`. Remove `TeleportStub`? Keep maybe. But with Element Plus select dropdown may teleported; stubbing Teleport might break? A stub for Teleport returns a div with slot content, so it might render options inline, okay. But not necessary. Keep to be safe? Existing had TeleportStub due BaseToast? ElMessage no rendering because spy. For el-select dropdown not open. It's fine. Could remove to reduce. But if Element Plus components use Teleport even hidden? likely no. I'd keep the TeleportStub as existed, it won't hurt. But if we keep, `global.stubs.Teleport` might replace all Teleport for Element Plus too; not harmful. Add `ElementPlus` plugin.

Need `SupportNewView.spec.ts` import `ElementPlus` and `ElMessage`.
Need maybe `beforeEach` call `vi.restoreAllMocks(); vi.clearAllMocks();`. But `vi.restoreAllMocks` could restore `mockedCreate`? It's vi.fn from vi.mock not spy, no issue. It might restore `pushMock` no. Good.

Now list `SupportListView.spec.ts` maybe also needs `vi.restoreAllMocks` because no ElMessage. Not necessary. But `vi.clearAllMocks` sufficient.

Potential issue `usePermission` uses `useSessionStore` from `stores/session`, which is actual store but no ElementPlus. Fine.

Potential issue `sessionStore.roles.includes('sales_ops')`. Type RoleCode includes 'sales_ops'. Good.

Now need write actual files.

Let's draft SupportListView.vue:

```
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import SupportStatusTag from '../../components/support/SupportStatusTag.vue';
import SupportPriorityTag from '../../components/support/SupportPriorityTag.vue';
import SupportTierTag from '../../components/support/SupportTierTag.vue';
import { usePermission } from '../../composables/usePermission';
import { useSessionStore } from '../../stores/session';
import { ApiError } from '../../api/client';
import {
  listSupportTickets,
  type SupportTicket,
} from '../../api/support';

const router = useRouter();
const sessionStore = useSessionStore();
const { hasPermission } = usePermission();

const canView = computed(() => hasPermission('support.view'));
const canCreate = computed(() => hasPermission('support.create'));
const isSales = computed(() => sessionStore.roles.includes('sales_ops'));

const activeTab = ref<'mine' | 'all'>(isSales.value ? 'mine' : 'all');
const items = ref<SupportTicket[]>([]);
const page = ref(1);
const pageSize = ref(20);
const total = ref(0);
const statusFilter = ref('');
const priorityFilter = ref('');
const keyword = ref('');
const loading = ref(true);
const error = ref('');

const SUPPORT_STATUS_OPTIONS = [
  { label: '待评估', value: 'pending_evaluation' },
  ...
] as const;
const PRIORITY_OPTIONS = ...
```
Could define options outside component or in template hardcode. Use arrays maybe. Type as const. For `el-option` label/value with `value` prop. Good.

`messageOf` same.

`load` same.

`switchTab` as above:
```
async function switchTab(tab: unknown): Promise<void> {
  if (tab !== 'mine' && tab !== 'all') return;
  activeTab.value = tab;
  page.value = 1;
  await load();
}
```

`handlePageChange` same.

`openDetail` same.

onMounted(load).

Template.

Need style:
```
<style scoped>
.support-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.support-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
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

.support-filters {
  display: flex;
  gap: var(--space-2);
  flex-wrap: wrap;
}

.filter-keyword {
  width: 260px;
}

.filter-select {
  width: 160px;
}

.support-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-6) 0;
  color: var(--muted);
}

.ticket-no {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--muted);
}
</style>
```
Need avoid hardcoded width 260? Width in CSS okay but design token? We can use `min-width`? Hardcoded px widths maybe not a color; okay. But guidelines color tokens only. Fine.

Maybe `.el-table` row styles? Could use Element Plus default. We can set font-size maybe in header? Use `.support-list :deep(.el-table)`? Not necessary. But current old table font-size 11.5; Element Plus may differ. We can leave. If want style "font-size"? Not needed.

Now SupportNewView.vue script:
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

const today = new Date().toISOString().slice(0, 10);

const requiredErrors = computed(() => ({
...
}));

const expectedAtError = computed(() => { ... });

const hasErrors = computed(() => ...);

function disabledDate(date: Date): boolean {
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  return date < todayStart;
}

function validate(): boolean { return !hasErrors.value; }

async function submit(): Promise<void> {
  if (!canCreate.value || submitting.value) return;
  if (!validate()) return;
  submitting.value = true;
  submitError.value = '';
  try {
    const ticket = await createSupportTicket({...});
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
```
Potential issue `router.push` returns Promise<NavigationFailure | void>. Await fine.

Template labels. Use `<el-form-item label="客户" required>`. But `label-position="top"` on el-form.

Should we set `size="default"`? not.

Need maybe `:disabled-date="disabledDate"` and `value-format="YYYY-MM-DD"`. Good.

For error `<p>` inside el-form-item. Good.

Style:
```
.support-new { display:flex; flex-direction:column; gap: var(--space-3);}
.support-head h1 {...}
.support-subtitle ...
.support-form { padding: var(--space-4); border: 1px solid var(--border); border-radius: var(--r-lg); background: var(--surface);}
.form-grid { display:grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap: var(--space-3);}
.field-error { margin-top: var(--space-1); font-size: var(--text-xs); color: var(--state-danger);}
.submit-error { margin: var(--space-2) 0; } // but alert.
.support-actions { display:flex; justify-content:flex-end; gap: var(--space-2);}
```
Need `var(--r-lg)` tokens. Yes.
For `el-form-item` label font? Not necessary.

Now three tag components.

SupportStatusTag:
```
<script setup lang="ts">
import { computed } from 'vue';
import type { SupportTicketStatus } from '../../api/support';

const props = defineProps<{
  status: SupportTicketStatus | string;
}>();

const MAP: Record<string, { label: string; color: 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'info' }> = {...};

const meta = computed(() => MAP[props.status] ?? {...});

const COLOR_TO_EL_TYPE: Record<typeof meta.value.color, 'primary'|'success'|'warning'|'info'|'danger'> = { default:'info', primary:'primary', success:'success', warning:'warning', danger:'danger', info:'info' };

const elType = computed(() => COLOR_TO_EL_TYPE[meta.value.color]);
</script>
<template><el-tag :type="elType" size="small" effect="light">{{ meta.label }}</el-tag></template>
```
Need `typeof meta.value.color` works? `meta` is ComputedRef< object>. `meta.value.color` type union. Using `typeof meta.value.color` in Record might work. But safer define explicit `type BaseColor = 'default' | 'primary'...;` and `type ElTagType = ...`. Then map.

SupportPriorityTag similar.

SupportTierTag similar.

Potential TS: `el-tag` expects `type` maybe `'primary' | 'success' | 'warning' | 'info' | 'danger'` and `effect` `'dark' | 'light' | 'plain'`. Good. `:type="elType"` computed type. fine.

Now SupportTags.spec.ts:
```
import ElementPlus from 'element-plus';
import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
...
function mountTag(component: unknown, props: Record<string, unknown>) { ... }
```
Could avoid `unknown` by separate mount calls with `global: { plugins: [ElementPlus] }`. But many repetitions. Define:
```
function mountTag(component: Component, props: Record<string, unknown>) {
  return mount(component, { props, global: { plugins: [ElementPlus] } });
}
```
Need import type `Component` from 'vue'. Is `Record<string, unknown>` acceptable for props? `mount` props type expects `Record<string, any>?` It may accept `Record<string, unknown>`. Likely okay. Could use `Record<string, unknown>` but component prop types? `mount` signature `props?: Record<string, any>`; using unknown might fail. Better use `Record<string, string>` because all props strings. `component` type which can be `DefineComponent`. Import type `Component` from vue. 
```
function mountTag(component: Component, props: Record<string, string>) {
  return mount(component, { props, global: { plugins: [ElementPlus] } });
}
```
Will TS accept `Component` and props Record string? It may be too generic and complain `Component` is union; mount overload requires `Component` and props? Maybe. Simpler just repeat:
```
const status = mount(SupportStatusTag, {
  props: { status: 'pending_evaluation' },
  global: { plugins: [ElementPlus] },
});
```
Repeat for 6. That's fine, no type complexity.

Update assertions.

Now SupportListView.spec.ts:
Need import ElementPlus. Maybe define `const OPTIONS = { global: { plugins: [ElementPlus] }}`. In mountView add plugin.

Let's rewrite entire file with existing tests plus maybe new. Ensure no test names deleted.

Potential issue with `listSupportTickets` mock returning new Promise. In test `mockedList.mockReturnValue(new Promise(() => undefined));` returns Promise<SupportTicketListResponse> but no resolve. Fine.

Potential issue after first mount with pending promise, component will remain? We unmount? The next mount may share same Pinia? Each mount creates new pinia and sets active. Fine. Pending promise persists but no effect.

Potential issue `mockedList.mockRejectedValue(new Error('boom'));` then mount and await flushPromises; catch sets error. Good.

Potential issue `forbidden = mountView(['engineer'], []);` `canView` false, `loading` initial true but template v-if `!canView` renders alert before loading. `onMounted(load)` returns early because `!canView`; no call. Good.

Need `empty` with role engineer and permissions only support.view (no canCreate) -> empty state has no submit button. Fine. But if we add new empty test, use create perms.

Let's write list spec with added tests? The existing "加载、空、错误、无权限状态" already does empty and error. Adding "加载失败显示错误和重试按钮..." might be redundant. But we'll add to satisfy spec, maybe ensure retry. Yet more tests could fail due Element Plus behavior. Better keep only existing and update; DoD D3 validated by existing states test. The existing state test includes four states in one it, which is acceptable. It doesn't test retry but not mandatory? Spec says must add, but existing test was there; "若已存在则更新" means update existing. We could add `expect(failed.text()).toContain('重试')` and maybe click. But not necessary? Let's add click retry within existing states test? We can adapt:
```
mockedList.mockRejectedValue(new Error('boom'));
const failed = mount...
await flushPromises();
expect(failed.text()).toContain('加载支持单失败');
const retryButton = failed.findAll('button').find(b => b.text() === '重试');
expect(retryButton).toBeDefined();
mockedList.mockResolvedValue({...});
await retryButton?.trigger('click');
await flushPromises();
expect(mockedList).toHaveBeenCalledTimes(2? Wait earlier calls from loading/empty mounts too. We called mockClear before forbidden only, not before. Count complicated.)
```
Not necessary. Keep simple.

Maybe update states test:
- loading skeleton.
- empty text.
- failed text includes '加载支持单失败' and '重试'.
- forbidden. Good.

Now SupportNewView spec update. Let's write carefully.

Full file:

```
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { defineComponent, h } from 'vue';
import ElementPlus, { ElMessage } from 'element-plus';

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

const TeleportStub = defineComponent({...});

function mountView(permissions: string[] = ['support.create']) { ... return mount(..., { global: { plugins: [pinia, ElementPlus], stubs: { Teleport: TeleportStub } } }); }

type ViewWrapper = ReturnType<typeof mountView>;

function controlByLabel(wrapper: ViewWrapper, label: string) {
  const item = wrapper.findAll('.el-form-item').find((candidate) => candidate.text().startsWith(label));
  if (!item) throw new Error(`未找到字段：${label}`);
  const textarea = item.find('textarea');
  if (textarea.exists()) return textarea;
  return item.find('input');
}

function submitButton(wrapper: ViewWrapper) {
  const button = wrapper.findAll('button').find((candidate) => candidate.text() === '提交');
  if (!button) throw new Error('未找到提交按钮');
  return button;
}
...
beforeEach(() => {
  vi.restoreAllMocks();
  vi.clearAllMocks();
  successSpy = vi.spyOn(ElMessage, 'success').mockImplementation(() => undefined as unknown as ReturnType<typeof ElMessage.success>);
  errorSpy = vi.spyOn(ElMessage, 'error').mockImplementation(() => undefined as unknown as ReturnType<typeof ElMessage.error>);
  mockedCreate.mockResolvedValue({...});
});
```
Potential `vi.restoreAllMocks()` may restore spies but also `pushMock`? pushMock is a vi.fn from vi.hoisted, no restore. okay.
But `vi.spyOn` after `vi.restoreAllMocks` and `vi.clearAllMocks`, okay.
`ReturnType<typeof vi.spyOn>` is maybe `MockInstance`. Good.
However `vi.spyOn(ElMessage, 'success').mockImplementation(() => undefined as unknown as ReturnType<typeof ElMessage.success>)` may be invalid because `ElMessage.success` is overloaded, ReturnType picks last overload maybe `MessageHandler`. Fine.
`errorSpy` similarly.

Fill form helper:
```
async function fillForm(wrapper: ViewWrapper): Promise<void> {
  await controlByLabel(wrapper, '客户').setValue('客户甲');
  ...
  await controlByLabel(wrapper, '问题描述').setValue('设备无法启动');
  await controlByLabel(wrapper, '复现步骤').setValue('上电后无反应');
}
```
But `controlByLabel` for "型号" etc. Label starts with. Good.

First test:
```
it('必填为空时禁用并提示，日期早于今天报错', async () => {
  const wrapper = mountView();
  expect(wrapper.text()).toContain('该字段为必填项');
  expect(submitButton(wrapper).attributes('disabled')).toBeDefined();

  const date = controlByLabel(wrapper, '期望时间');
  await date.setValue('2020-01-01');
  expect(wrapper.text()).toContain('期望时间不能早于今天');
});
```
Potential: Element Plus date-picker input may not allow direct setValue to date? It should set native input value and update v-model? `@vue/test-utils` setValue triggers input event. Element Plus date picker uses input and update. Should.

Second test:
```
it('填写完整后提交并跳转详情', async () => {
  const wrapper = mountView();
  await fillForm(wrapper);
  const button = submitButton(wrapper);
  expect(button.attributes('disabled')).toBeUndefined();

  await wrapper.find('form').trigger('submit');
  await flushPromises();

  expect(mockedCreate).toHaveBeenCalledWith(...);
  expect(successSpy).toHaveBeenCalledWith('提交成功');
  expect(pushMock).toHaveBeenCalledWith('/support/7');
});
```
Potential `expect(button.attributes('disabled')).toBeUndefined()` for disabled false: Element Plus may omit attr. Good. `loading` may add disabled? after fill no. Fine.
Third:
```
it('提交失败显示后端错误文案', async () => {
  mockedCreate.mockRejectedValue(new ApiError({...}));
  const wrapper = mountView();
  await fillForm(wrapper);
  await wrapper.find('form').trigger('submit');
  await flushPromises();
  expect(wrapper.text()).toContain('客户名称已存在');
  expect(errorSpy).toHaveBeenCalledWith('客户名称已存在');
});
```
Good.
Fourth:
```
it('无权限显示 403', async () => {
  const wrapper = mountView([]);
  expect(wrapper.text()).toContain('无权限提交支持单');
});
```
No need async but okay.

Need potential issue `wrapper.text()` may include all alert and button text. For `无权限` alert type error, fine.

Now ElementPlus plugin import: `import ElementPlus, { ElMessage } from 'element-plus';` Works.

But `vi.spyOn(ElMessage, 'success')`: Is `ElMessage` a function with property `success`. yes.

Potential type issue in mockResolvedValue object: `tier: 'S2'` okay. `model: 'M1'`, etc. The existing object missing `tierStatus` etc but SupportTicket interface has optional. fine. Need `ticketNo`, `title`. Good.

Now potential issue with `TeleportStub`: Element Plus `ElMessage` spied no teleport. `el-select` maybe no. okay.

Now SupportListView.spec might need `ElementPlus` import. Write full.

Potential issue `mountView` returns `mount(SupportListView, { global: { plugins: [pinia, ElementPlus] } })`. In jsdom, ElementPlus uses `ResizeObserver` maybe for tabs/table? It may not require; if it does, test may fail. Could add a mock:
```
class ResizeObserver { observe() {} unobserve() {} disconnect() {} }
globalThis.ResizeObserver = ResizeObserver;
```
Not sure. Element Plus Tabs maybe uses ResizeObserver? Table uses ResizeObserver for layout. In jsdom, ResizeObserver undefined. If ElementPlus Table component uses ResizeObserver on mount, tests might throw. Many Vue tests with Element Plus require `ResizeObserver` mock. We should add in each spec file before mount:
```
const ResizeObserverMock = vi.fn(() => ({
  observe: vi.fn(),
  unobserve: vi.fn(),
  disconnect: vi.fn(),
}));
vi.stubGlobal('ResizeObserver', ResizeObserverMock);
```
Could place in spec file top. But if we use `vi.stubGlobal`, need restore after. Could just assign `window.ResizeObserver` as any in beforeEach. But no any? `globalThis.ResizeObserver = ResizeObserverMock as unknown as typeof ResizeObserver`; may type. Simpler:
```
beforeAll(() => {
  class ResizeObserverMock {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  vi.stubGlobal('ResizeObserver', ResizeObserverMock);
});
```
Need import `beforeAll`. But `vi.stubGlobal` persists across test files unless unstub; not harmful within suite. Could use `beforeEach`. But if not reset, okay. However `vi.stubGlobal` in each file maybe okay.
Maybe Element Plus also needs `matchMedia`. But jsdom has? no. Many components wait. We can stub `window.matchMedia` if needed. But likely not.

Let's think: el-table uses `ResizeObserver` through `useResizeObserver` maybe from vueuse? Element Plus does import `ResizeObserver` perhaps. It might call when component mounted. In jsdom, `ResizeObserver` not defined. Tests may fail with `ReferenceError: ResizeObserver is not defined`. Add stub to both list and new spec to be safe.
```
class ResizeObserverMock {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}
vi.stubGlobal('ResizeObserver', ResizeObserverMock);
```
At top after imports. `vi.stubGlobal` can be called at module scope. It will be active. Use `afterAll(() => vi.unstubAllGlobals())`? Not required. But could affect other files? Vitest isolates? It likely per file. Fine. We can add in `beforeAll`. Need import `beforeAll, afterAll` maybe. Simpler module scope:
```
class ResizeObserverMock { ... }
vi.stubGlobal('ResizeObserver', ResizeObserverMock);
```
This runs file evaluation. Good. No need `afterAll`.

Add also `window.matchMedia`? ElDatePicker might use `useMediaQuery`? Not sure. Element Plus select maybe uses `useResizeObserver`? Hmm. `el-date-picker` might use popper, but no matchMedia. Fine.

Now another issue: Element Plus `ElTable` may use `ResizeObserver` but if we stub class, okay. But the stub class must be instantiable with callback? Element Plus may call `new ResizeObserver(callback)`. Our class constructor no args, but JS ignores passed args. Fine. Methods good.

Could define:
```
class ResizeObserverMock {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}
vi.stubGlobal('ResizeObserver', ResizeObserverMock);
```
Now `ResizeObserver` type may not exist in test file due assignment. Fine.

Now `SupportNewView.spec` also stub.

Potential issue Element Plus plugin import includes all components and may be relatively heavy, but fine.

Now we need produce files exact. Before writing, think of typecheck issues in SFC with `ElMessage` etc.

SupportListView.vue:
- `ElMessage` not imported.
- `SUPPORT_STATUS_OPTIONS` maybe use `as const`. In template `:value="option.value"`, `option.label`. Good. But if `v-for="option in SUPPORT_STATUS_OPTIONS"` in template, TS may infer union. Fine.

`el-select` v-model `statusFilter` string. In Element Plus, `clearable` @clear maybe emits when clear. We set `@change="load"` and `@clear="load"`. Clearing may also emit change? But load twice? Potential double load. But spec says both. Fine.
`el-input clearable @keyup.enter="load" @clear="load"`. Good.

- `el-tabs` v-model activeTab and @tab-change switchTab. As noted `v-model` automatically updates activeTab. Our `switchTab` sets again. Fine.

- If user clicks same tab, tab-change maybe not fired? We handle.

- `el-tab-pane name="mine" label="我提交的支持单" />` self closing okay.
- `v-if="!isSales"` on all tab-pane.

- `el-table` inside template. Need `row` type. Could use `#default="{ row }"`; Vue's `row` may be `any`. Typecheck may not complain. But Project has ESLint no-explicit-any for template? ESLint no-explicit-any generally only TS code, not templates. Vue tsc might not. Fine.

Potential issue `el-table-column` label "问题摘要" with `show-overflow-tooltip` and `prop="issue"` plus no custom template. `show-overflow-tooltip` works. We'll set `:show-overflow-tooltip="true"`. Good.
- `el-table-column label="期望时间" prop="expectedAt"` shows raw string. If null, blank. We could add template with `—`. Existing old showed `item.expectedAt ?? '—'`. The spec's column says expected time. Should preserve "—" for null. Use template:
```
<el-table-column label="期望时间" width="120">
  <template #default="{ row }">{{ row.expectedAt ?? '—' }}</template>
</el-table-column>
```
Similarly customer/model maybe no issue. `model` could be null. Existing showed `item.model ?? '—'`. Use template for model. `submitterName` empty -> '—'. Use template. 
Columns:
- 单号 custom with ticket-no.
- 客户: maybe `row.customer`.
- 型号: template `{{ row.model ?? '—' }}`
- 问题摘要: prop issue show-overflow-tooltip.
- 档位 tag
- 优先级 tag
- 状态 tag
- 期望时间 template `{{ row.expectedAt ?? '—' }}`
- 提交人 template `{{ row.submitterName || '—' }}`
- 操作.

Need maybe `min-width` so responsive. Good.

Now `SupportNewView.vue` template with `el-form-item label` and `required` maybe labels red. `required` prop only shows star. Good.

Potential issue manual errors displayed inside form item; `el-form-item` may also add its own error style? No `error` prop. Fine.

Potential issue `el-date-picker` style width 100% to be consistent. Add class `field-control`. But can use `style="width: 100%"`. No hardcoded color. Fine.
`el-select` style width 100%. Use class. Fine.

Potential issue `el-input` type textarea, `:rows`. Good.

Potential issue `ElMessage.success` imported but global ElementPlus plugin also loads; no conflict.

Potential issue `router.push('/support')` in cancel test maybe push mock gets called if click, not tested.

Now tests with `vi.spyOn(ElMessage...)` and `vi.restoreAllMocks`: `vi.restoreAllMocks` may also restore `mockedCreate.mockResolvedValue`? No.

Need decide whether to update `SupportNewView.spec` old `fillForm` with `controlByLabel`. We must preserve existing `fillForm` function name maybe not test titles. Fine.

Let's draft specs fully.

SupportTags.spec.ts full.
SupportListView.spec.ts full.
SupportNewView.spec.ts full.

Need ensure imports sorted? Lint maybe import order? Existing not strict? We'll keep reasonable.

Now possible lint issues:
- `defineComponent` imported but maybe used. Yes in SupportNewView spec.
- `h` imported used. Yes.
- `ElementPlus` imported and used.
- In SupportNewView spec `TeleportStub` used in global stubs. Good.
- `ApiError` import used. Good.
- `mockedCreate` used.
- `useSessionStore` used.
- `ViewWrapper` type uses ReturnType. Fine.

Potential lint issue `vi.restoreAllMocks()` in beforeEach may restore global `ResizeObserver` stub? It doesn't. Fine.
Potential lint issue `class ResizeObserverMock` method empty with no content; ESLint maybe no-empty-function? Existing config? We can add comments:
```
observe(): void {
  // jsdom 无 ResizeObserver，测试环境提供空实现。
}
```
Avoid empty function rule maybe. Good. But `no-empty-function` might flag. Add comments.

Now `SupportListView.spec` and `SupportNewView.spec` both define `ResizeObserverMock` class. That's fine per file. No shared.

Potential issue `vi.stubGlobal('ResizeObserver', ResizeObserverMock)` at module top runs before import? Fine. But if we put after imports. In ESM imports hoisted, evaluating import first maybe tries ResizeObserver? Not likely. Put after imports and before test definitions.

Now typecheck of spec files:
- In SupportTags.spec, `status.find('.el-tag').classes()` returns array string. `toContain` works.
- In List spec, `mountView` returns `VueWrapper<...>`; `await internal?.trigger('click')` where `internal` is `DOMWrapper<Element> | undefined`. fine.
- `expect(loading.find('.el-skeleton').exists()).toBe(true);`
- `mockedList.mockReturnValue(new Promise(() => undefined));` type mismatch? `Promise<never>` accepted? Existing did. It should.
- In `beforeEach`, `mockedList.mockResolvedValue({...})`. fine.

Potential issue `vi.clearAllMocks()` resets `mockedList` implementations? `clearAllMocks` clears calls but not implementation. `mockResolvedValue` after clear. okay.

Now `SupportNewView.spec` type of `successSpy`:
```
let successSpy: ReturnType<typeof vi.spyOn>;
let errorSpy: ReturnType<typeof vi.spyOn>;
```
But `ReturnType<typeof vi.spyOn>` may be union? Fine.
`vi.spyOn(ElMessage, 'success').mockImplementation(() => undefined as unknown as ReturnType<typeof ElMessage.success>);`
Type of return expected `MessageHandler`. Cast okay.
Now `successSpy` assigned `MockInstance` but TypeScript no use before assign. tests use after beforeEach. Good.

Potential issue `ElMessage.error` method might be overridden? Fine.

Now `controlByLabel`:
```
function controlByLabel(wrapper: ViewWrapper, label: string) {
  const item = wrapper
    .findAll('.el-form-item')
    .find(candidate => candidate.text().startsWith(label));
  if (!item) throw new Error(`未找到字段：${label}`);
  const textarea = item.find('textarea');
  if (textarea.exists()) return textarea;
  return item.find('input');
}
```
`item.find('input')` returns DOMWrapper<Element>; if no input maybe returns wrapper with exists false. Good.

`submitButton`:
```
function submitButton(wrapper: ViewWrapper) {
  const button = wrapper
    .findAll('button')
    .find(candidate => candidate.text() === '提交');
  if (!button) throw new Error('未找到提交按钮');
  return button;
}
```
`button` is DOMWrapper<Element>. Good.

In first test, `const date = controlByLabel(wrapper, '期望时间'); await date.setValue('2020-01-01');`. Good.

Potential issue `controlByLabel` for '问题描述': `.el-form-item` text includes "问题描述该字段为必填项"? startsWith works. Finds first. Good.

Potential issue `fillForm`:
```
await controlByLabel(wrapper, '客户').setValue('客户甲');
...
```
Expect create input tier? not touched.

Potential issue `el-date-picker` input setValue '2027-01-20' but Element Plus date picker may parse and set `form.expected_at` to `'2027-01-20'`. Value-format ensures. Good.

Now `beforeEach` `vi.restoreAllMocks()` restores `ElMessage` spies, but also may restore any spies created by test utils? no. But `mockedCreate.mockRejectedValue` in third test after beforeEach. Good.

Potential issue `vi.clearAllMocks()` after `vi.restoreAllMocks()`: `mockedCreate` is a mock function from vi.mock; clear doesn't remove mockResolvedValue set later. In beforeEach after clear we set mockResolvedValue. Good.
But we call `vi.restoreAllMocks()` which may restore `ElMessage.success` to original; then `vi.clearAllMocks()`; then `vi.spyOn` again. Fine.

Now SupportNewView component code is not too complex.

Need maybe add `autocomplete="off"`? Not necessary.

Now final output: JSON meta with files, status DONE. Then file chunks. We must ensure only allowed paths. Include no package. Good.

Let's write files.

</details>

{"status":"DONE","files":["apps/web/src/views/support/SupportListView.vue","apps/web/src/views/support/SupportListView.spec.ts","apps/web/src/views/support/SupportNewView.vue","apps/web/src/views/support/SupportNewView.spec.ts","apps/web/src/components/support/SupportStatusTag.vue","apps/web/src/components/support/SupportPriorityTag.vue","apps/web/src/components/support/SupportTierTag.vue","apps/web/src/components/support/SupportTags.spec.ts"],"needs":[],"concerns":["SupportListView.vue 规格要求新增 ElMessage import，但列表页没有实际调用点，为避免 unused import 导致 lint/typecheck 失败，本次不引入；如需 toast 可后续单独处理。","SupportNewView.vue 的提交按钮按规格使用 @click 调用 submit，未设置 native-type，因此测试中改为按按钮文案查找，不再依赖 button[type=submit]。"],"self_review":"D1：列表页使用 el-tabs，销售默认 mine、其他角色默认 all，内部支持页签用 v-if=!isSales 隐藏。D2：新建页使用 el-form/el-input/el-select/el-date-picker，提交成功调用 ElMessage.success 并 router.push 详情，未引用手写 Base/Form 组件。D3：列表与新页均覆盖加载/空/错误/无权限/提交中状态。D4：保留原有测试用例名，适配 Element Plus 插件与组件断言，无 any/@ts-ignore/skip/only/todo；未改 api、router、stores、layouts。风险点是 Element Plus 在 jsdom 需要 ResizeObserver stub，已在两个页面 spec 中加入空实现。"}
<<<FILE path="apps/web/src/views/support/SupportListView.vue">>>
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import SupportStatusTag from '../../components/support/SupportStatusTag.vue';
import SupportPriorityTag from '../../components/support/SupportPriorityTag.vue';
import SupportTierTag from '../../components/support/SupportTierTag.vue';
import { usePermission } from '../../composables/usePermission';
import { useSessionStore } from '../../stores/session';
import { ApiError } from '../../api/client';
import {
  listSupportTickets,
  type SupportTicket,
} from '../../api/support';

const router = useRouter();
const sessionStore = useSessionStore();
const { hasPermission } = usePermission();

const canView = computed(() => hasPermission('support.view'));
const canCreate = computed(() => hasPermission('support.create'));
const isSales = computed(() => sessionStore.roles.includes('sales_ops'));

const activeTab = ref<'mine' | 'all'>(isSales.value ? 'mine' : 'all');
const items = ref<SupportTicket[]>([]);
const page = ref(1);
const pageSize = ref(20);
const total = ref(0);
const statusFilter = ref('');
const priorityFilter = ref('');
const keyword = ref('');
const loading = ref(true);
const error = ref('');

const STATUS_OPTIONS = [
  { label: '待评估', value: 'pending_evaluation' },
  { label: '已领取', value: 'claimed' },
  { label: '处理中', value: 'processing' },
  { label: '待研发验收', value: 'pending_rd_acceptance' },
  { label: '待审核', value: 'pending_review' },
  { label: '已关闭', value: 'closed' },
  { label: '已作废', value: 'cancelled' },
];

const PRIORITY_OPTIONS = [
  { label: 'P0', value: 'P0' },
  { label: 'P1', value: 'P1' },
  { label: 'P2', value: 'P2' },
  { label: 'P3', value: 'P3' },
];

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载支持单失败，请稍后重试';
}

async function load(): Promise<void> {
  if (!canView.value) return;
  loading.value = true;
  error.value = '';
  try {
    const response = await listSupportTickets({
      page: page.value,
      pageSize: pageSize.value,
      ...(statusFilter.value ? { status: statusFilter.value } : {}),
      ...(priorityFilter.value ? { priority: priorityFilter.value } : {}),
      ...(keyword.value.trim() ? { keyword: keyword.value.trim() } : {}),
      scope: activeTab.value === 'all' ? 'all' : 'mine',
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

async function switchTab(tab: unknown): Promise<void> {
  if (tab !== 'mine' && tab !== 'all') return;
  activeTab.value = tab;
  page.value = 1;
  await load();
}

async function handlePageChange(next: number): Promise<void> {
  page.value = next;
  await load();
}

function openDetail(id: string): void {
  void router.push(`/support/${id}`);
}

onMounted(load);
</script>

<template>
  <section class="support-list">
    <header class="support-head">
      <div>
        <h1>支持中心</h1>
        <p class="support-subtitle">客户支持单提交、处理与验收</p>
      </div>
      <el-button
        v-if="canCreate"
        type="primary"
        @click="router.push('/support/new')"
      >
        提交支持单
      </el-button>
    </header>

    <el-alert
      v-if="!canView"
      type="error"
      :closable="false"
      title="无权限访问支持中心（403）"
    />

    <template v-else>
      <el-tabs v-model="activeTab" @tab-change="switchTab">
        <el-tab-pane label="我提交的支持单" name="mine" />
        <el-tab-pane
          v-if="!isSales"
          label="内部支持"
          name="all"
        />
      </el-tabs>

      <div class="support-filters">
        <el-input
          v-model="keyword"
          class="filter-keyword"
          placeholder="搜索单号/客户/型号"
          clearable
          @keyup.enter="load"
          @clear="load"
        />
        <el-select
          v-model="statusFilter"
          class="filter-select"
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
        <el-select
          v-model="priorityFilter"
          class="filter-select"
          placeholder="全部优先级"
          clearable
          @change="load"
        >
          <el-option
            v-for="option in PRIORITY_OPTIONS"
            :key="option.value"
            :label="option.label"
            :value="option.value"
          />
        </el-select>
      </div>

      <el-skeleton v-if="loading" :rows="6" animated />

      <template v-else-if="error">
        <el-alert
          type="error"
          :closable="false"
          :title="error"
        />
        <el-button size="small" @click="load">重试</el-button>
      </template>

      <div v-else-if="items.length === 0" class="support-empty">
        <el-empty description="暂无支持单" />
        <p>提交支持单后会显示在这里</p>
        <el-button
          v-if="canCreate"
          type="primary"
          @click="router.push('/support/new')"
        >
          提交支持单
        </el-button>
      </div>

      <template v-else>
        <el-table :data="items" size="small">
          <el-table-column label="单号" width="150">
            <template #default="{ row }">
              <span class="ticket-no">{{ row.ticketNo }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="customer" label="客户" min-width="120" />
          <el-table-column label="型号" min-width="110">
            <template #default="{ row }">
              {{ row.model ?? '—' }}
            </template>
          </el-table-column>
          <el-table-column
            prop="issue"
            label="问题摘要"
            min-width="240"
            :show-overflow-tooltip="true"
          />
          <el-table-column label="档位" width="90">
            <template #default="{ row }">
              <SupportTierTag :tier="row.tier" />
            </template>
          </el-table-column>
          <el-table-column label="优先级" width="90">
            <template #default="{ row }">
              <SupportPriorityTag :priority="row.priority" />
            </template>
          </el-table-column>
          <el-table-column label="状态" width="130">
            <template #default="{ row }">
              <SupportStatusTag :status="row.status" />
            </template>
          </el-table-column>
          <el-table-column label="期望时间" width="120">
            <template #default="{ row }">
              {{ row.expectedAt ?? '—' }}
            </template>
          </el-table-column>
          <el-table-column label="提交人" min-width="100">
            <template #default="{ row }">
              {{ row.submitterName || '—' }}
            </template>
          </el-table-column>
          <el-table-column label="操作" width="100" fixed="right">
            <template #default="{ row }">
              <el-button
                link
                type="primary"
                size="small"
                @click="openDetail(row.id)"
              >
                查看详情
              </el-button>
            </template>
          </el-table-column>
        </el-table>

        <el-pagination
          v-model:current-page="page"
          :page-size="pageSize"
          :total="total"
          layout="prev, pager, next, total"
          @current-change="handlePageChange"
        />
      </template>
    </template>
  </section>
</template>

<style scoped>
.support-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.support-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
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

.support-filters {
  display: flex;
  gap: var(--space-2);
  flex-wrap: wrap;
}

.filter-keyword {
  width: 260px;
}

.filter-select {
  width: 160px;
}

.support-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-6) 0;
  color: var(--muted);
}

.ticket-no {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--muted);
}
</style>
<<<END>>>
<<<FILE path="apps/web/src/views/support/SupportListView.spec.ts">>>
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import ElementPlus from 'element-plus';
import type { RoleCode } from '@rdw/shared';

class ResizeObserverMock {
  observe(): void {
    // jsdom 无 ResizeObserver，Element Plus 表格需要此 API。
  }

  unobserve(): void {
    // jsdom 无 ResizeObserver，Element Plus 表格需要此 API。
  }

  disconnect(): void {
    // jsdom 无 ResizeObserver，Element Plus 表格需要此 API。
  }
}

vi.stubGlobal('ResizeObserver', ResizeObserverMock);

const { pushMock } = vi.hoisted(() => ({ pushMock: vi.fn() }));

vi.mock('vue-router', () => ({ useRouter: () => ({ push: pushMock }) }));
vi.mock('../../api/support', () => ({ listSupportTickets: vi.fn() }));

import SupportListView from './SupportListView.vue';
import { listSupportTickets } from '../../api/support';
import type { SupportTicket } from '../../api/support';
import { useSessionStore } from '../../stores/session';

const mockedList = vi.mocked(listSupportTickets);

const ITEMS: SupportTicket[] = [
  {
    id: '1',
    ticketNo: 'ST-20261214-0001',
    title: '设备无法启动',
    customer: '客户甲',
    model: 'M1',
    fwVersion: '1.0.0',
    issue: '设备无法启动',
    repro: '上电',
    expectedAt: '2026-12-20',
    contact: '张三',
    priority: 'P1',
    tier: 'S2',
    status: 'pending_evaluation',
    submitterName: '销售一',
    createdAt: '2026-12-14T10:00:00Z',
    updatedAt: '2026-12-14T10:00:00Z',
  },
];

function mountView(roles: RoleCode[], permissions: string[]) {
  const pinia = createPinia();
  setActivePinia(pinia);
  const store = useSessionStore();
  store.$patch({ roles, permissions });
  return mount(SupportListView, {
    global: { plugins: [pinia, ElementPlus] },
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedList.mockResolvedValue({
    items: ITEMS,
    page: 1,
    pageSize: 20,
    total: 1,
  });
});

describe('support list roles', () => {
  it('销售仅显示我提交的页签，请求 scope=mine 且无分数列', async () => {
    const wrapper = mountView(['sales_ops'], ['support.view']);
    await flushPromises();

    expect(wrapper.text()).toContain('我提交的支持单');
    expect(wrapper.text()).not.toContain('内部支持');
    expect(mockedList).toHaveBeenCalledWith(
      expect.objectContaining({ scope: 'mine' }),
    );
    expect(wrapper.text()).not.toContain('分数');
    expect(wrapper.text()).not.toContain('积分');
    expect(wrapper.text()).not.toContain('结算');
  });

  it('研发显示两个页签，切换内部支持请求 scope=all', async () => {
    const wrapper = mountView(['engineer'], ['support.view']);
    await flushPromises();
    expect(wrapper.text()).toContain('内部支持');

    const internal = wrapper
      .findAll('[role="tab"]')
      .find((tab) => tab.text() === '内部支持');
    await internal?.trigger('click');
    await flushPromises();
    expect(mockedList).toHaveBeenLastCalledWith(
      expect.objectContaining({ scope: 'all' }),
    );
  });

  it('非销售角色默认打开内部支持并请求 scope=all', async () => {
    mountView(['engineer'], ['support.view']);
    await flushPromises();

    expect(mockedList).toHaveBeenCalledWith(
      expect.objectContaining({ scope: 'all' }),
    );
  });

  it('销售角色默认打开我提交的支持单并请求 scope=mine', async () => {
    mountView(['sales_ops'], ['support.view']);
    await flushPromises();

    expect(mockedList).toHaveBeenCalledWith(
      expect.objectContaining({ scope: 'mine' }),
    );
  });
});

describe('support list states', () => {
  it('加载、空、错误、无权限状态', async () => {
    mockedList.mockReturnValue(new Promise(() => undefined));
    const loading = mountView(['engineer'], ['support.view']);
    expect(loading.find('.el-skeleton').exists()).toBe(true);

    mockedList.mockResolvedValue({ items: [], page: 1, pageSize: 20, total: 0 });
    const empty = mountView(['engineer'], ['support.view']);
    await flushPromises();
    expect(empty.text()).toContain('暂无支持单');

    mockedList.mockRejectedValue(new Error('boom'));
    const failed = mountView(['engineer'], ['support.view']);
    await flushPromises();
    expect(failed.text()).toContain('加载支持单失败');
    expect(failed.text()).toContain('重试');

    mockedList.mockClear();
    const forbidden = mountView(['engineer'], []);
    await flushPromises();
    expect(forbidden.text()).toContain('无权限访问支持中心');
    expect(mockedList).not.toHaveBeenCalled();
  });
});
<<<END>>>
<<<FILE path="apps/web/src/views/support/SupportNewView.vue">>>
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

const today = new Date().toISOString().slice(0, 10);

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
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  return date < todayStart;
}

function validate(): boolean {
  return !hasErrors.value;
}

async function submit(): Promise<void> {
  if (!canCreate.value || submitting.value) return;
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
          <p v-if="requiredErrors.customer" class="field-error">
            {{ requiredErrors.customer }}
          </p>
        </el-form-item>

        <el-form-item label="型号" required>
          <el-input v-model="form.model" />
          <p v-if="requiredErrors.model" class="field-error">
            {{ requiredErrors.model }}
          </p>
        </el-form-item>

        <el-form-item label="固件版本" required>
          <el-input v-model="form.fw_version" />
          <p v-if="requiredErrors.fw_version" class="field-error">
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
          <p v-if="requiredErrors.expected_at" class="field-error">
            {{ requiredErrors.expected_at }}
          </p>
          <p v-else-if="expectedAtError" class="field-error">
            {{ expectedAtError }}
          </p>
        </el-form-item>

        <el-form-item label="联系人" required>
          <el-input v-model="form.contact" />
          <p v-if="requiredErrors.contact" class="field-error">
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
        <p v-if="requiredErrors.issue" class="field-error">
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
<<<END>>>
<<<FILE path="apps/web/src/views/support/SupportNewView.spec.ts">>>
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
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

async function fillForm(wrapper: ViewWrapper): Promise<void> {
  await controlByLabel(wrapper, '客户').setValue('客户甲');
  await controlByLabel(wrapper, '型号').setValue('M1');
  await controlByLabel(wrapper, '固件版本').setValue('1.0.0');
  await controlByLabel(wrapper, '期望时间').setValue('2027-01-20');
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
  it('必填为空时禁用并提示，日期早于今天报错', async () => {
    const wrapper = mountView();
    expect(wrapper.text()).toContain('该字段为必填项');
    expect(submitButton(wrapper).attributes('disabled')).toBeDefined();

    await controlByLabel(wrapper, '期望时间').setValue('2020-01-01');
    expect(wrapper.text()).toContain('期望时间不能早于今天');
  });

  it('填写完整后提交并跳转详情', async () => {
    const wrapper = mountView();
    await fillForm(wrapper);
    expect(submitButton(wrapper).attributes('disabled')).toBeUndefined();

    await wrapper.find('form').trigger('submit');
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
    await wrapper.find('form').trigger('submit');
    await flushPromises();
    expect(wrapper.text()).toContain('客户名称已存在');
    expect(errorSpy).toHaveBeenCalledWith('客户名称已存在');
  });

  it('无权限显示 403', async () => {
    const wrapper = mountView([]);
    expect(wrapper.text()).toContain('无权限提交支持单');
  });
});
<<<END>>>
<<<FILE path="apps/web/src/components/support/SupportStatusTag.vue">>>
<script setup lang="ts">
import { computed } from 'vue';
import type { SupportTicketStatus } from '../../api/support';

type BaseColor =
  | 'default'
  | 'primary'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info';
type ElTagType = 'primary' | 'success' | 'warning' | 'info' | 'danger';

const props = defineProps<{
  status: SupportTicketStatus | string;
}>();

const MAP: Record<string, { label: string; color: BaseColor }> = {
  pending_evaluation: { label: '待评估', color: 'default' },
  claimed: { label: '已领取', color: 'info' },
  processing: { label: '处理中', color: 'warning' },
  pending_rd_acceptance: { label: '待研发验收', color: 'warning' },
  pending_review: { label: '待审核', color: 'info' },
  closed: { label: '已关闭', color: 'success' },
  cancelled: { label: '已作废', color: 'danger' },
};

const COLOR_TO_EL_TYPE: Record<BaseColor, ElTagType> = {
  default: 'info',
  primary: 'primary',
  success: 'success',
  warning: 'warning',
  danger: 'danger',
  info: 'info',
};

const meta = computed(
  () => MAP[props.status] ?? { label: props.status, color: 'default' as const },
);

const elType = computed(() => COLOR_TO_EL_TYPE[meta.value.color]);
</script>

<template>
  <el-tag :type="elType" size="small" effect="light">
    {{ meta.label }}
  </el-tag>
</template>
<<<END>>>
<<<FILE path="apps/web/src/components/support/SupportPriorityTag.vue">>>
<script setup lang="ts">
import { computed } from 'vue';

type BaseColor = 'danger' | 'warning' | 'primary' | 'default';
type ElTagType = 'primary' | 'success' | 'warning' | 'info' | 'danger';

const props = defineProps<{
  priority: string;
}>();

const COLOR: Record<string, BaseColor> = {
  P0: 'danger',
  P1: 'warning',
  P2: 'primary',
  P3: 'default',
};

const COLOR_TO_EL_TYPE: Record<BaseColor, ElTagType> = {
  danger: 'danger',
  warning: 'warning',
  primary: 'primary',
  default: 'info',
};

const color = computed(() => COLOR[props.priority] ?? 'default');
const elType = computed(() => COLOR_TO_EL_TYPE[color.value]);
</script>

<template>
  <el-tag :type="elType" size="small" effect="light">
    {{ priority }}
  </el-tag>
</template>
<<<END>>>
<<<FILE path="apps/web/src/components/support/SupportTierTag.vue">>>
<script setup lang="ts">
import { computed } from 'vue';

type BaseColor = 'danger' | 'warning' | 'primary' | 'info';
type ElTagType = 'primary' | 'success' | 'warning' | 'info' | 'danger';

const props = defineProps<{
  tier: string;
}>();

const MAP: Record<string, { label: string; color: BaseColor }> = {
  S1: { label: 'S1', color: 'danger' },
  S2: { label: 'S2', color: 'warning' },
  S2L: { label: 'S2L', color: 'primary' },
  PROJECT: { label: '项目支持', color: 'info' },
};

const COLOR_TO_EL_TYPE: Record<BaseColor, ElTagType> = {
  danger: 'danger',
  warning: 'warning',
  primary: 'primary',
  info: 'info',
};

const meta = computed(
  () => MAP[props.tier] ?? { label: props.tier, color: 'info' as const },
);

const elType = computed(() => COLOR_TO_EL_TYPE[meta.value.color]);
</script>

<template>
  <el-tag :type="elType" size="small" effect="light">
    {{ meta.label }}
  </el-tag>
</template>
<<<END>>>
<<<FILE path="apps/web/src/components/support/SupportTags.spec.ts">>>
import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import ElementPlus from 'element-plus';
import SupportStatusTag from './SupportStatusTag.vue';
import SupportPriorityTag from './SupportPriorityTag.vue';
import SupportTierTag from './SupportTierTag.vue';

describe('support tags', () => {
  it('状态/优先级/档位文案与颜色正确', () => {
    const status = mount(SupportStatusTag, {
      props: { status: 'pending_evaluation' },
      global: { plugins: [ElementPlus] },
    });
    expect(status.text()).toBe('待评估');
    expect(status.find('.el-tag').classes()).toContain('el-tag--info');

    const closed = mount(SupportStatusTag, {
      props: { status: 'closed' },
      global: { plugins: [ElementPlus] },
    });
    expect(closed.text()).toBe('已关闭');
    expect(closed.find('.el-tag').classes()).toContain('el-tag--success');

    const p0 = mount(SupportPriorityTag, {
      props: { priority: 'P0' },
      global: { plugins: [ElementPlus] },
    });
    expect(p0.text()).toBe('P0');
    expect(p0.find('.el-tag').classes()).toContain('el-tag--danger');

    const p2 = mount(SupportPriorityTag, {
      props: { priority: 'P2' },
      global: { plugins: [ElementPlus] },
    });
    expect(p2.find('.el-tag').classes()).toContain('el-tag--primary');

    const s1 = mount(SupportTierTag, {
      props: { tier: 'S1' },
      global: { plugins: [ElementPlus] },
    });
    expect(s1.text()).toBe('S1');
    expect(s1.find('.el-tag').classes()).toContain('el-tag--danger');

    const project = mount(SupportTierTag, {
      props: { tier: 'PROJECT' },
      global: { plugins: [ElementPlus] },
    });
    expect(project.text()).toBe('项目支持');
    expect(project.find('.el-tag').classes()).toContain('el-tag--info');
  });
});
<<<END>>>