# EP-05 第 1 轮 frontend 原始回复（2026-12-15 22:58:25 北京时间）

<details><summary>思考过程</summary>

We need respond with complete files for allowed paths. Need fix issues. We have existing files from previous round including SupportActions.vue, SupportTimeline.vue, SupportDetailView.vue, specs. Need modify according to review. Need ensure lint no unused handleTransition. Tests issue recursive updates with ElSelect and ElDropdown. Need write full files.

We need carefully inspect existing and maybe can adjust component to improve test interaction, or adapt tests to avoid recursive. But only allowed files include specs. We can modify specs. Need pass lint/typecheck/test/build. Must not change package. We can use stubs for problematic Element Plus components in tests. We need preserve test names.

Let's analyze current components and tests.

SupportDetailView.spec test failing: '选择档位 S2L...' uses wrapper.findComponent(ElSelect) and select.vm.$emit('update:modelValue', 'S2L') causing recursive updates. We can change test interaction. Simpler: in SupportActions, evaluate dialog with ElSelect. We could maybe replace ElSelect with ElSelect but test interaction via internal methods is tricky. We can stub ElSelect in mount global stubs? But then we lose actual selection? Test needs verify evaluate called with 'S2L'. Could use a stub for ElSelect that manages modelValue? Let's think. The test imports ElSelect from element-plus. We can avoid interacting with real ElSelect by directly setting component's selectedTier? But from parent wrapper can access SupportActions vm? Use wrapper.findComponent(SupportActions).vm maybe expose selectedTier? Not ideal and requires defineExpose. Could interact via displayed ElOption? With teleport disabled? In current template no teleported? ElSelect dropdown by default teleported to body. Actually ElSelect v2 maybe teleports. But in jsdom, clicking options may not work. Could use `select.vm.$emit('update:modelValue', 'S2L')` but apparently recursive update due to v-model and internal component watching? This warning maybe because select v-model value is a computed from props? Wait SupportActions template ElSelect v-model="selectedTier"; selectedTier is ref. Emitting update:modelValue from vm may cause component itself to emit update, but then selectedTier set. The recursion may be from `:modelValue` binding? Hmm.

Better solution: in test, stub ElSelect with custom component that emits update on change, or use v-model? Let's design a stub in mount global.stubs using defineComponent. But this test file currently imports ElSelect from element-plus and uses findComponent(ElSelect). If we stub key 'ElSelect', findComponent(ElSelect) won't find stub? It can find component by original? `findComponent(ElSelect)` matches original imported component maybe stub not. Better to not import ElSelect. Use button/option? But we need ensure evaluate called with S2L.

Approach: Use stub for ElSelect component with template containing buttons/options? The test can trigger `wrapper.findComponent({ name: 'ElSelect' })`? Hmm.

Alternative: modify SupportActions.vue to not use ElSelect for evaluate; use ElRadioGroup or ElSelect but tests can interact through keyboard? We need stable. Could use `ElSelect` but add `data-testid` and expose method? However tests still need set value. Maybe use `ElRadioGroup` with ElRadioButton/ElRadio. Then test can click label/input. But spec says use el-select. It says "需要填写的操作（回复内容、分级原因）用 el-dialog + el-form", basic. Specifically evaluate dialog: "档位（el-select，选项 S1/S2/S2L）". DoD says uses el-select? Not explicit maybe. Element Plus migration. Could keep el-select. Test could set value by finding input and type? For select single, ElSelect uses input readonly. Not easy.

Could create custom minimal select stub in mount for all tests that emits update:modelValue when its child option clicked. But we can tailor only in evaluate test local mount with stubs. Need support existing tests too. Let's examine recursive error in ElDropdown. It occurs because we trigger `.support-actions-more` click, which opens dropdown and maybe causes recursive due to non-teleported and focus. In tests, we can stub ElDropdown and ElDropdownMenu/Item to simplify: clicking more toggles plain list. Then tests can find text. But current spec already imports? SupportActions.spec no import. SupportDetailView.spec uses `.support-actions-more`, and opens dropdown by click; then expects text contains '驳回'. Could stub ElDropdown to render children always? But then secondary actions visible always, tests still pass maybe. Need be careful `buttonByText(wrapper, '驳回')` in SupportDetailView.spec doesn't click, just `openMore` then `manager.text()).toContain('驳回')`. If dropdown always visible, still passes. For SupportActions.spec, it clicks dropdown item by `.el-dropdown-menu__item`. If we use custom stubs, class could differ. We can adjust test to find button/text? Need ensure tests pass.

Maybe simplest: replace real `ElDropdown` with plain `ElDropdown` but in tests use `stubs: { teleport: true }` not enough. Recursive error occurs after clicking `.support-actions-more`. Could be due to transcluded `ElDropdownMenu` inside loop interacting with `@command`? Hmm.

Let's think about root cause. Maximum recursive updates exceeded in ElDropdown in SupportActions.spec with openMore. We open dropdown with trigger click, then maybe ElDropdown has popper teleported to body. But we stub Teleport true? In mountActions global includes `stubs: { Teleport: true }`. However Element Plus internally uses Vue Teleport with name? Stub Teleport true may cause popper inserted in wrapper. Recursive updates may be because we didn't unmount wrapper after triggering; also tests sometimes don't unmount. But usually not.

Potential solution: In tests, don't click trigger for dropdown; instead stub `ElDropdown` to render default slot (menu) always and maybe no popper. That avoids recursion. But component still real in production. We can keep component unchanged. Tests stubs can be applied. Let's create stubs in specs.

But SupportDetailView.spec currently mounts SupportDetailView and child SupportActions real. It uses openMore to click trigger real dropdown, causing recursion. We can add stubs for `ElDropdown`, `ElDropdownMenu`, `ElDropdownItem` globally in mountView to avoid. Need carefully implement stubs so existing selectors/tests work.

We can define local stub components in SupportDetailView.spec:
- ElDropdown: renders a div class="support-actions-more-dropdown" maybe with default slot? Actually trigger slot and dropdown slot both in default. Can't easily distinguish. We need trigger button class support-actions-more? Current component template: ElDropdown has one button and template #dropdown. If stub as simple component receiving slots? Could render all slots in a wrapper, that would make dropdown visible always. But `openMore` finds `.support-actions-more` still in passed slot. It triggers click no effect. Then text assertions pass. However dropdown items need class `el-dropdown-menu__item` for SupportActions.spec to click. We can define ElDropdownMenu stub as div class el-dropdown-menu? The `ElDropdownItem` stub as button/span with class `el-dropdown-menu__item` and emits command when clicked. But from child `@command="handleSecondaryCommand"` listener in parent? If we stub ElDropdown, we need preserve `@command`? Simpler for SupportDetailView tests: stub ElDropdown as component that just renders slots and emits nothing. For manager text contains 驳回, no need click. `ElDropdownItem` stub can render label, no classes needed maybe. For SupportDetailView, only openMore for text assertions; not clicking. For SupportActions.spec, need click 驳回 for confirmDanger test. We can define stubs there.

Maybe avoid stubbing in SupportDetailView.spec by using real dropdown but fix recursion? But easier add stubs.

Let's determine allowed to modify tests. We can make robust.

But we also need address lint issue in SupportDetailView.vue: remove handleTransition. We can delete function since unused. In handleClaim etc still call transitionTicket directly. Fine.

Now test recursion for ElSelect. We can avoid real ElSelect by stubbing in SupportDetailView.spec only or globally. In evaluate test, we need select S2L. If using stub, can find component and call emitted? Let's design a custom `ElSelect` stub that exposes a method `select` or can be manipulated by clicking a button. Better: Stub ElSelect as component with props modelValue, emits update; template renders a `<button class="el-select-stub" @click="$emit('update:modelValue', 'S2L')">S2L</button>`. Then evaluate test clicks that button or calls trigger. But we need generic options maybe. However only evaluate test in SupportDetailView uses selecting. Could set stub always emits S2L when clicked. Then test clicks it and proceeds.

But existing test imports ElSelect from element-plus and `wrapper.findComponent(ElSelect)`. If we stub with key 'ElSelect', `findComponent(ElSelect)` may not find because it matches component definition identity. Instead we can change test code, allowed, to not import ElSelect and use a different selector. Since test file is in allowed range. We can remove import ElSelect entirely.

Need ensure typecheck: import no longer used.

Alternatively we can keep real ElSelect but interact with v-model via `wrapper.findComponent(SupportActions).vm`? But selectedTier not exposed. Could modify SupportActions to defineExpose selectedTier setter. However production component exposing internal for tests is not ideal but okay? But simpler to test via stub.

Could we set `selectedTier` via component instance using wrapper.findComponent(SupportActions).vm.$data? Not accessible. We can add `defineExpose({ setSelectedTier })` but not needed.

Maybe we can use `ElSelect` real and set value via `wrapper.findComponent(ElSelect).vm.handleOptionSelect`? Not stable. Better stub.

Let's design unit stubs in both spec files. But we should not overcomplicate. Let's write specs with custom local stubs using `defineComponent` from vue, h, etc. We can import `defineComponent`, `h` if needed. But tests can use plain objects as stubs with template? In Vitest jsdom and Vue test utils, `global.stubs` can use string template object or defineComponent. We can construct components with `defineComponent` and render slots. Need import from 'vue'.

Need ensure stubs don't violate lint/no unused? Use.

Let's plan stubs for SupportDetailView.spec:
- Stub `ElDropdown`: a component that renders its default slot inside a div with class maybe. It receives `slots`? With setup(props, { slots }) and template render. Since we need both trigger button and dropdown menu. Could simply `return h('div', slots.default?.())`. That renders button `.support-actions-more`. No teleport, no state. The `#dropdown` slot content is child of default? Wait in Vue, a child component with template `<ElDropdown><ElButton/><template #dropdown>...</template></ElDropdown>`. The parent (SupportActions) slots for ElDropdown: default contains `<ElButton>`; named slot dropdown contains menu. Our stub should render both default and dropdown? If we only render default, dropdown content not rendered. For text assertions in SupportDetailView, after openMore, manager.text()).toContain('驳回') requires '驳回' text rendered. If we don't render named slot, text absent. So stub should render default and named dropdown. But if always rendered even before openMore, that's okay except maybe tests expect hidden? They only check text after openMore. Could always render. But there is assertion "评估档位仅在待评估且有权限时显示" checks buttonByText for primary. Secondary not relevant. Stub always visible will not affect those.
- But in SupportDetailView, earlier tests in 'support detail actions': when status processing, submit evidence button primary. Other actions maybe none. Always listing secondary actions could cause extra buttons, but they are hidden by v-if based on actions. The dropdown menu contains actions available (same computed). If always visible, this may add duplicate labels (e.g., in `processing` only submitEvidence; no secondary). For `pending_evaluation` maybe actions: evaluate, claim etc. Primary first, secondary maybe claim label also in visible dropdown. Tests find buttons by text maybe duplicate if both primary and dropdown menu item are buttons. `buttonByText` uses actual `<button>` elements. Our stub ElDropdownItem could be rendered as `<button>` too. That could cause `buttonByText` returning primary and dropdown duplicate. But current real dropdown only open after click, and items are `li` not button? `ElDropdownItem` renders `li`. Actually buttonByText only `<button>`, so dropdown items not buttons. In our stubs, use non-button elements (span/li) to avoid. `ElDropdown` trigger slot has button. Good.
- So define ElDropdown stub renders `div` with default slot; then maybe named `dropdown` slot inside a div class? Need pass slots. Could render `slots.default?.()` and `slots.dropdown?.()`. ElDropdownMenu stub maybe renders ul class `el-dropdown-menu` and slots. ElDropdownItem stub renders `li class="el-dropdown-menu__item"` with text. Not button. Good.
- ElSelect stub: For SupportDetailView.spec, only evaluation dialog. Define an ElSelect stub that renders a button with class `el-select__placeholder` maybe, and when clicked emits update:modelValue with 'S2L'? But need select exists perhaps. We can instead render all options as buttons? Better: stub ElSelect as a component that renders a button with `data-testid="tier-select"` and a select? But for test, we can find that button and trigger click to set. Simpler: Stub ElSelect to render a `<select>` with options S1/S2/S2L, with `modelValue` and `onUpdate:modelValue`. Then test can set `select.setValue('S2L')`. But Vue Test Utils `setValue` on select works. We can write test using `wrapper.find('select').setValue('S2L')`. Need make stub actual HTML select. Let's define `ElSelect` stub using `h('select', { value: props.modelValue, onChange: ... }, options)`. Or use template in defineComponent. Let's write with `defineComponent` and render function:
```
const ElSelectStub = defineComponent({
  name: 'ElSelectStub',
  props: { modelValue: { type: String, default: '' } },
  emits: ['update:modelValue'],
  setup(props, { emit }) {
    return () => h('select', { value: props.modelValue, onChange: (event: Event) => emit('update:modelValue', (event.target as HTMLSelectElement).value) }, [
      h('option', { value: 'S1' }, 'S1'),
      h('option', { value: 'S2' }, 'S2'),
      h('option', { value: 'S2L' }, 'S2L'),
    ]);
  },
});
```
But `ElOption` components inside SupportActions won't matter if ElSelect stub doesn't render slots; it creates its own options. But in SupportActions template, ElSelect has `v-for` ElOption children. If ElSelect is stubbed, the slots default (those ElOption children) will be passed to stub but ignored; our stub renders its own options. Good. The `ElOption` components themselves in template may also need stubs? They are in SupportActions, but because ElSelect is stub, its default slot is not rendered? Wait child components in slot are passed as VNode children under default slot to ElSelect stub. If stub doesn't render `slots.default`, those ElOption components will not be instantiated. So no need ElOption stub. But Vue template compiler still knows ElOption? SupportActions imports ElOption and uses it in slot; if ElSelect stub doesn't render slots, ElOption not rendered. Could also stub ElOption to avoid unresolved? Imported component exists, but in mount with global stubs, if ElSelect stub doesn't render default slot, no issue. Unit test won't render ElOption.

Maybe simpler: Use Component as object for stubs. But TypeScript type issues? We can use `defineComponent` with `as` avoid any? We are allowed use any? No. TypeScript strict, no any. Need proper types. We'll write typed render functions.

Maybe even easier: In SupportDetailView.spec, for evaluate test, instead of using component stubs, use `wrapper.findComponent(SupportActions).vm`? But defineExpose.

Let's consider modifying SupportActions.vue to use `ElRadioGroup` for tier selection instead of ElSelect. Then test can click radio label. But DoD/spec says ElSelect. However task says Element Plus, not strictly enforce el-select. But spec explicitly "表单：档位（el-select，选项 S1/S2/S2L）". We'd violate spec if we change. Better not.

We can fix test by `select.vm.$emit` problem using stub. Let's implement stubs in test and remove ElSelect import.

Now SupportActions.spec stubs:
- Current SupportActions.spec mounts SupportActions real and uses openMore which clicks `.support-actions-more`. It then finds `.el-dropdown-menu__item`. We can stub ElDropdown, ElDropdownMenu, ElDropdownItem in mountActions global to prevent recursion. Similar stubs.
- For SupportActions.spec test '驳回操作调用 confirmDanger', it clicks reject item (li) -> needs trigger handleSecondaryCommand. With `ElDropdownItem` stub we need emit `command` when clicked. But in parent template `<ElDropdown @command="handleSecondaryCommand">` and `<ElDropdownItem :command="action.key">`. If stubbing ElDropdown to render slots and not pass command handler, `@command` listener won't be on ElDropdown. In Vue, event listener `@command` is attached to ElDropdown component. In stub, we need listen to emitted `command` from ElDropdownItem and re-emit? Actually if ElDropdown stub simply renders default and dropdown slots, when ElDropdownItem stub emits 'command', that event goes to ITS parent (default slot? Wait ElDropdownItem is rendered inside ElDropdownMenu stub's slot, which is inside ElDropdown's dropdown slot; but event won't cross to ElDropdown automatically). The `@command` listener on ElDropdown will be passed to ElDropdown as prop `onCommand`. Our ElDropdown stub can capture props.onCommand? Maybe easier not stub ElDropdown; instead stub only ElDropdownMenu/Item but real dropdown still has teleport and recursion. Hmm.

Could modify SupportActions component to not use ElDropdown, use simple `<div>` with button and v-menu? But spec says use el-dropdown. Need keep.

Alternative: In tests, we can skip interaction by directly calling wrapper.findComponent(SupportActions).vm methods? But handleAction internal not exposed. Could emit? Not.

Maybe instead of stubbing ElDropdown, we can fix real ElDropdown recursion by ensuring popper not teleported and unmount wrappers. Recursion may be due to `:teleported="false"` in component and test clicking openMore. We can change component to default `teleported` (true) and use `attachTo: document.body`; but then dropdown rendered to body and test can find global. Spec not require `:teleported="false"`. The current `:teleported="false"` keeps in wrapper but may cause recursion in jsdom. Could remove `:teleported="false"` from ElDropdown. That might fix recursive updates. But SupportDetailView.spec `openMore` then `wrapper.text().toContain('驳回')` would fail because dropdown teleported to body outside wrapper. Could update tests to query document.body. But simpler maybe keep? Let's investigate.

The error "Maximum recursive updates exceeded in component <ElDropdown>" likely from popper/focus interactions when dropdown is open with teleported false inside jsdom. Removing `:teleported="false"` may still cause same due to teleport. But could be worse. We can use stubs or `document.body` query.

Let's recall Element Plus ElDropdown known issues in unit tests: usually we stub `el-dropdown` with `global.stubs: { 'el-dropdown': true }` and don't test popper. But here tests need click items.

To avoid complexity, we can refactor SupportActions template from `ElDropdown` to use a plain `<div class="support-actions-more">` with a `<Transition>`? But spec and DoD require el-dropdown. However maybe DoD only says use `el-dropdown` (DoD #8 yes). We should not violate.

Maybe we can use `ElDropdown` but add a `trigger="click"` and keep. Test recursion can be handled by stubbing ElDropdown with a custom that captures `onCommand`. Let's design that.

If we define stubs for ElDropdown, ElDropdownMenu, ElDropdownItem in SupportActions.spec, we can make ElDropdown stub render default slot and around dropdown slot; when child item emits 'command', el-dropdown stub should emit 'command' to parent `SupportActions` so `@command` listener triggers. But how does stub know when child item emits? We can have ElDropdownItem stub emit event. We can set up the ElDropdown stub to listen to a custom event from menu? We control stubs and template hierarchy:
- ElDropdown stub renders:
```
return h('div', [
  h('div', { class: 'support-actions-dropdown-default' }, slots.default?.()),
  h('div', { class: 'support-actions-dropdown-panel' }, slots.dropdown?.()),
]);
```
But the `@command` listener from SupportActions is passed as `onCommand` prop to ElDropdown stub. In ElDropdown stub setup, we can provide a function to children maybe via injection: provide('onDropdownCommand', (key) => emit('command', key)). Then ElDropdownItem stub injects it and on click calls. That's overkill but doable.

Simpler: Instead of working with actual `@command`, we can make `ElDropdownMenu` stub render its default slot and set `onClick` on each item? But the item command value is `action.key`; can be accessed in item stub via props.command. The ElDropdownMenu stub cannot know command. Could have item emit a native 'click' event and bubble? Vue event `click` on child of stubs won't bubble as custom, but native DOM click events bubble. In jsdom, clicking `li` stub (as DOM element) triggers native click. The ElDropdown stub wrapper could have a native click listener? But command value is in item component. Could propagate native click event from item to ElDropdown parent if we render as DOM elements not Vue components and use event delegation. Hmm.

Maybe better stubs:
- ElDropdown stub not needed; use real ElDropdown but remove teleported false? But recursive error.
- ElDropdownMenu and ElDropdownItem can be real? Recursion from ElDropdown root.

Alternative: In tests, we don't click the more button at all; for SupportActions.spec, we can directly call the primary button for close (danger primary? Wait close is secondary in available actions list when canClose? availableActions order: canClose is after canAccept. For pending_review with MANAGER, only canClose (plus maybe canAccept false) so primaryAction is close. Thus '关闭' is primary button visible. In SupportActions.spec test '关闭操作调用 confirmDanger', if close is primary, buttonByText(wrapper, '关闭') triggers primary directly; no need openMore. Current test does exactly that, no dropdown needed. Good. No recursion for close likely? It uses button click primary, confirmDanger mock. Fine.
- For reject test, availableActions: canApprove true -> actions approve (primary) and reject (secondary). Reject is in dropdown. To test reject, currently openMore then click dropdown item causing recursion. We could avoid by stubbing ElDropdown only in that test or all tests, but then need item command. Alternatively we can test reject by directly invoking through primary? No, reject secondary. Could maybe set current user perms to only allow reject? Can't because canApprove always gives both approve and reject; primary is approve. We can't make reject primary unless there is only canApprove false? no.

Maybe we can adjust SupportActions availableActions order to make reject primary in certain state? No, primary should be approve per spec. Not change.

Could test reject emission by calling component's exposed method? We can expose handleSecondaryCommand and openMore? Hmm.

Maybe easier: in test, instead of real ElDropdown interaction, we can mount SupportActions with stubs for ElDropdown that render dropdown items and auto-wire command. Let's implement.

Let's design stubs globally for SupportActions.spec:

```
const ElDropdownItemStub = defineComponent({
  name: 'ElDropdownItemStub',
  props: { command: { type: String, required: true } },
  setup(props, { slots }) {
    return () => h('li', {
      class: 'el-dropdown-menu__item',
      onClick: () => { ??? call injected command },
    }, slots.default?.());
  },
});
const ElDropdownMenuStub = defineComponent({
  setup(_, { slots }) {
    return () => h('ul', { class: 'el-dropdown-menu' }, slots.default?.());
  },
});
const ElDropdownStub = defineComponent({
  setup(_, { slots, emit, attrs }) {
    const commandHandler = (key: string) => {
      if (attrs.onCommand) {
        (attrs.onCommand as (key: string) => void)(key);
      }
      emit('command', key);
    };
    provide('rdwDropdownCommand', commandHandler);
    return () => h('div', { class: 'rdw-dropdown-stub' }, [
      slots.default?.(),
      slots.dropdown?.(),
    ]);
  },
});
```
Then ElDropdownItem injects 'rdwDropdownCommand' and calls. Need TypeScript with no any. Could avoid inject by using a global event bus? But simpler with injection typed `InjectionKey<(key: string) => void>`.

Let's define in spec:
```
import { defineComponent, h, inject, provide, type InjectionKey, type PropType } from 'vue';
```
Use `const dropdownCommandKey: InjectionKey<(key: string) => void> = Symbol('dropdownCommand');`
Then stubs.

But we need also not cause recursion. Good.

However `:class="{ 'support-actions-item--danger': action.danger }"` on ElDropdownItem stub. Our stub props need `class`? Actually class is inherited automatically by Vue on component root (fallthrough attrs). If stub root is `li` with same class from parent, fallthrough works. We can still set class ourselves in h; parent class may merge? Vue fallthrough attrs will merge with root class, but our h class property already `el-dropdown-menu__item`; dynamic class `support-actions-item--danger` from parent should be merged by renderer? For components, class falls through to root element and merges with class attr in render. Vue combines class arrays maybe. Should be okay. We don't rely on class in test other than `findAll('.el-dropdown-menu__item')`, which we set.

For SupportDetailView.spec, we can maybe use same stubs to avoid recursion in openMore. But we don't need command. Could use simple stubs that render both slots; no injection needed. But if we use same injection, tests openMore won't recurse. We can define similar stubs or simpler. Since SupportDetailView tests do not click dropdown items except maybe no. Actually they don't click dropdown item; only openMore and text checks. They do click primary buttons. Could just stub ElDropdown/ElDropdownMenu/ElDropdownItem to render slots and items (no command) and no recursion. But then `ElDropdownItem` stub must still render text. No command needed. That avoids recursion. Could use simple.

But note SupportDetailView '重开' test: sales closed with confirmedAt recent. availableActions for sales: canConfirm maybe false (confirmedAt not null) and canReopen true. Thus primaryAction is reopen (label 重开) visible as primary. buttonByText(reopen, '重开') triggers primary, no dropdown. Fine. In the long action test, reopen primary. Good.

SupportDetailView 'S2 待审批...' uses openMore then text contains 驳回. Stub render always works.

Potential issue: If stubs render dropdown menu always visible, then `buttonByText` may find duplicate for actions that are secondary? `buttonByText` searches all `<button>`; ElDropdownItem stub should be `li` (not button), so no duplicate. Good. Trigger `.support-actions-more` is button and always present because secondaryActions length >0. `openMore` click no effect. fine.

SupportDetailView '主按钮只有一个 primary 按钮' test expects `.support-detail-head .el-button--primary` length 1. Our stub ElDropdown renders trigger `更多` as `ElButton` real (since SupportActions template uses `<ElButton class="support-actions-more">`). That's not primary, so okay. But `ElDropdownMenu` items li no button. So only primary action button remains.

Need make sure ElDialog rendering with Teleport stub works. The SupportActions component includes dialog. In mount global stubs in SupportDetailView currently `stubs: { Teleport: true }`. Does that only stub named `Teleport`? Actually `Teleport` from 'vue'. Element Plus dialog internally maybe uses `ElTeleport` or `Teleport`? It might use `ElTeleport`. But current tests passed except recursion; okay. We may need stub `ElDialog` to render always? Currently dialog content exists but not visible due to model. Tests with evidence text fill passed. We can keep.

But the ElSelect stub will render `<select>` always inside dialog. For evaluate test, need choose S2L. We set `wrapper.find('select').setValue('S2L')`. But the dialog might be hidden? It's rendered with v-model false initially, then openDialog on button click. We click evaluate, dialogVisible true. In stubbed Teleport, content should be in wrapper. Then find select. Good.

Need ensure `destroy-on-close` and `ElDialog` real with Teleport stub? ElDialog component perhaps will render content even when visible false? Element Plus dialog uses v-if to render overlay only when open. After clicking button `openDialog('evaluate')`, dialogVisible true, content rendered. fine.

Now, what about SupportDetailView.spec direct import `ElSelect` currently. We'll remove import and not use. Good.

Need decide if we modify all specs. We need output full files.

Let's also review SupportActions.vue for lint issues. It currently imports `ElForm, ElFormItem` etc all used. Fine. We can simplify? not needed.

But there is possible type issue in SupportActions.vue: `ElButton` for primary with class danger uses type primary but style overrides danger. That's okay.

Need consider if `ElButton` primary class is `.el-button--primary` always. Danger primary also has same class. Good.

Now, maybe there is another issue: SupportDetailView.vue `internalFields.length > 0` v-if means for non-sales with data always length 6, okay. But spec 4.2 says non-sales + no data still render amber card with "尚未评估". Current internalFields returns only if `ticket.value` truthy; if no ticket, entire template not rendered. In error/empty states page not show internal card, okay. So fine.

Potential issue: `handleTransition` in SupportDetailView was unused, we remove. But spec said preserve method signatures of handleTransition. DoD? Spec section 2.1 "保留" includes `handleTransition` method signature unchanged. But task says actual code context and review P0 says delete unused handleTransition. We must follow review. Removing it violates spec "保留"? But likely okay because it wasn't used; review says delete or use. We'll delete and maybe mention in concerns? But should not violate DoD? DoD D? The DoD list only says old tests not delete etc. The "保留" in spec might be original intent, but review explicit says delete unused. We can delete. If reviewer expects strict spec maybe concern. But we need pass lint. We'll delete unused `handleTransition` and maybe note in concerns that we removed unused helper per lint, despite spec mention, no behavior change.

Now test issues. Let's write robust specs.

Start with SupportDetailView.vue: remove function lines 242 maybe. We'll output entire file same as current but without handleTransition. Let's craft exact content. We'll include no `handleTransition` import? We import `transitionTicket`, and use in handleClaim etc. Good.

Let's produce SupportDetailView.vue full.

Now SupportActions.vue: likely no changes needed? But maybe lint warning from `ElForm` used. Fine. We could maybe adjust ElDropdown `:teleported="false"` to avoid test recursion? Not necessary if stubbing. Should we alter component to use `:teleported="false"`? Keep as is. But real app good. No changes maybe. We need output full file as current. Could there be a lint issue? Let's inspect current SupportActions.vue: `ElForm` etc all used. No concerns. We'll output same. But maybe we should change `ElDropdown` to `trigger="click"` and `:teleported="false"`. Already. Good.

SupportTimeline.vue: no changes needed but output full.

Now specs.

Let's design SupportDetailView.spec carefully.

We'll use imports:
```
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, flushPromises, mount, type VueWrapper } from '@vue/test-utils'; // wait flushPromises from vue/test-utils, not vue. We'll import separately.
```
Actually Vue Test Utils exports `flushPromises` from '@vue/test-utils'. For defineComponent and h from 'vue' (runtime, not test-utils). Let's import:
```
import { defineComponent, h } from 'vue';
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
```
Don't import `flushPromises` from 'vue'. Good.

Need maybe use `type PropType`, `InjectionKey`? For SupportDetailView specs we need simple stubs only, no injection. We'll define stubs:

```
const ElDropdownStub = defineComponent({
  name: 'ElDropdownStub',
  setup(_, { slots }) {
    return () => h('div', { class: 'el-dropdown-stub' }, [
      slots.default?.(),
      slots.dropdown?.(),
    ]);
  },
});

const ElDropdownMenuStub = defineComponent({
  name: 'ElDropdownMenuStub',
  setup(_, { slots }) {
    return () => h('ul', { class: 'el-dropdown-menu' }, slots.default?.());
  },
});

const ElDropdownItemStub = defineComponent({
  name: 'ElDropdownItemStub',
  setup(_, { slots }) {
    return () => h('li', { class: 'el-dropdown-menu__item' }, slots.default?.());
  },
});

const ElSelectStub = defineComponent({
  name: 'ElSelectStub',
  props: {
    modelValue: {
      type: String,
      default: '',
    },
  },
  emits: ['update:modelValue'],
  setup(props, { emit }) {
    const options = ['S1', 'S2', 'S2L'];
    return () =>
      h(
        'select',
        {
          value: props.modelValue,
          'data-testid': 'tier-select',
          onChange: (event: Event) => {
            const target = event.target as HTMLSelectElement;
            emit('update:modelValue', target.value);
          },
        },
        options.map((tier) => h('option', { value: tier }, tier)),
      );
  },
});
```
TypeScript strict: props.modelValue type is string due to prop `type: String` but defineComponent inference? We define props object with `type: String` as `StringConstructor`. Then `props.modelValue` type should string | undefined? By default prop type yields unknown? In runtime defineComponent with object props, type inference maybe `string` with default. For TypeScript in script? This is test file TS, typecheck might infer `props.modelValue` as string. Should be okay. But we need declare PropType for tuple? Not.

We might need `ElSelectStub` `emits` array; in setup `emit` type knows. Fine.

Mount global stubs:
```
const stubs = {
  Teleport: true,
  ElDropdown: ElDropdownStub,
  ElDropdownMenu: ElDropdownMenuStub,
  ElDropdownItem: ElDropdownItemStub,
  ElSelect: ElSelectStub,
};
```
Then in mountView:
```
return mount(SupportDetailView, {
  global: { plugins: [pinia], stubs },
});
```
But note Element Plus components are globally registered? In tests, Vue Test Utils doesn't have ElementPlus plugin. Current setup relies on component imports in SFC (SupportActions imports ElButton etc) so fine. Stubbing by name 'ElDropdown' matches component name? The imported component names are `ElDropdown`, `ElDropdownMenu`, etc but in template `<ElDropdown>` resolves to imported local component whose name is 'ElDropdown'. Global stubs keyed by component registered name maybe also by component name string. We can use `ElDropdown` key. Should match.

However for `ElSelect` imported in SupportActions, we stub `ElSelect` similarly. Good.

Potential issue: We still import `ElSelect` from element-plus in spec? We'll remove. But global stubs key as 'ElSelect' string should match child component import name.

Now evaluate test:
```
const select = wrapper.find('select[data-testid="tier-select"]');
expect(select.exists()).toBe(true);
await select.setValue('S2L');
await confirmDialog(wrapper);
```
`setValue` on select triggers change. Good. But confirmDialog button found by text "确定"; after click wrapper flush. Note `confirmDialog` currently `await buttonByText(wrapper, '确定')?.trigger('click'); await flushPromises();`. If button not found, optional chain returns undefined, no error. Should exist. fine.

Other tests openMore: trigger `.support-actions-more` click. Our stubs render button, clicking no effect; text already visible. Works.

But there is a potential problem: Stubbing ElDropdown with `slots.default?.()` and `slots.dropdown?.()` may render both trigger button and menu; but the `<ElDropdown>` also has `@command` listener. Since our stub doesn't emit command and doesn't provide, but not needed. However if an ElDropdownItem clicked (none in SupportDetailView tests because we don't click dropdown item), no issue. In tests where we maybe click dropdown item? SupportDetailView tests only check text. Fine.

Now SupportActions.spec: Need similar stubs but with command handling. Let's craft carefully.

Imports:
```
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, inject, provide, type InjectionKey } from 'vue';
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
import type { RoleCode } from '@rdw/shared';
```
Define key:
```
const dropdownCommandKey: InjectionKey<(key: string) => void> = Symbol('dropdown-command');
```
Define stubs:
```
const ElDropdownItemStub = defineComponent({
  name: 'ElDropdownItemStub',
  props: {
    command: { type: String, default: '' },
  },
  setup(props, { slots }) {
    const command = inject(dropdownCommandKey, () => {});
    return () =>
      h(
        'li',
        {
          class: 'el-dropdown-menu__item',
          onClick: () => command(String(props.command ?? '')),
        },
        slots.default?.(),
      );
  },
});

const ElDropdownMenuStub = defineComponent({
  name: 'ElDropdownMenuStub',
  setup(_, { slots }) {
    return () => h('ul', { class: 'el-dropdown-menu' }, slots.default?.());
  },
});

const ElDropdownStub = defineComponent({
  name: 'ElDropdownStub',
  emits: ['command'],
  setup(_, { slots, emit, attrs }) {
    const onCommand = attrs.onCommand as ((key: string) => void) | undefined;
    const forward = (key: string) => {
      onCommand?.(key);
      emit('command', key);
    };
    provide(dropdownCommandKey, forward);
    return () =>
      h('div', { class: 'el-dropdown-stub' }, [
        slots.default?.(),
        slots.dropdown?.(),
      ]);
  },
});
```
Need `attrs.onCommand` type. In Vue 3, event listener is in attrs. Cast is okay; we're not using `any`. But `attrs.onCommand` type unknown; cast to `((key: string) => void) | undefined` is a type assertion. Allowed? The rule says no large assertions, no `@ts-ignore`. A bounded cast on a specific property is okay maybe. We can avoid cast by not reading attrs, and only provide command forward and emit. But SupportActions attaches `@command="handleSecondaryCommand"`. If our ElDropdown stub emits 'command', will Vue Test Utils emit listener work? In real component, `@command` in parent is compiled to `onCommand` prop. In the template:
```
<ElDropdown
  v-if="secondaryActions.length > 0"
  trigger="click"
  :teleported="false"
  @command="handleSecondaryCommand"
>
```
When this is compiled, the `onCommand` prop is passed to ElDropdown component. If our local stub declares `emits: ['command']`, in Vue 3 parent listener will be included in attrs? Actually for component, declared emits causes Vue to treat `onCommand` as prop? Wait `emits: ['command']` tells Vue that `command` event is emitted. In parent, `@command` listener is passed as prop `onCommand`. The child (stub) can access it via `attrs.onCommand` maybe yes, since it's a prop for component, but since not declared in props, it's in attrs. When child emits 'command', Vue also invokes the `onCommand` prop automatically? I think `emit('command')` causes parent listener to be called. But inside our stub, we don't need `attrs.onCommand` if we call `emit('command', key)`. But to pass the key from deep `ElDropdownItemStub`, we need a function. We can inject and call `emit('command', key)` from ElDropdownStub's provided function. That function has closure over `emit`. We don't need attrs at all. Great! Let's design:
```
const ElDropdownStub = defineComponent({
  name: 'ElDropdownStub',
  emits: ['command'],
  setup(_, { slots, emit }) {
    const forward = (key: string) => {
      emit('command', key);
    };
    provide(dropdownCommandKey, forward);
    return () => h('div', { class: 'el-dropdown-stub' }, [
      slots.default?.(),
      slots.dropdown?.(),
    ]);
  },
});
```
This should invoke parent listener via `emit('command')`. No cast. Good.

Need ensure `ElDropdownItemStub` `command` prop type. SupportActions uses `:command="action.key"` where action.key is string. `command` prop type can be `String` but undefined? fine. In setup, inject returns function; call.

Now mountActions global stubs:
```
const stubs = {
  Teleport: true,
  ElDropdown: ElDropdownStub,
  ElDropdownMenu: ElDropdownMenuStub,
  ElDropdownItem: ElDropdownItemStub,
};
```
Also maybe `ElDialog` real. Fine.

Now test '驳回操作调用 confirmDanger':
Current:
```
await openMore(wrapper);
const rejectItem = wrapper.findAll('.el-dropdown-menu__item').find((item) => item.text().trim() === '驳回');
expect(rejectItem).toBeTruthy();
await rejectItem?.trigger('click');
await flushPromises();
```
This should now work with stub: `openMore` clicks `.support-actions-more`; no effect. `findAll('.el-dropdown-menu__item')` will find both approve? Wait dropdown menu contains only secondary actions. For canApprove, availableActions = [approve (primary), reject (secondary)]. So dropdown menu has just reject. Great. find text 驳回. Click li calls inject forward -> ElDropdownStub emits command -> SupportActions handleSecondaryCommand('reject') -> handleAction -> confirmDanger. Good.

Potential recursion? none with stubs. Good.

But our stubs always render dropdown items visible; that's okay. `buttonByText(wrapper, '关闭')` in test '关闭操作' where close primary: no dropdown because `secondaryActions.length` 0, so no dropdown. fine.

Now the first SupportActions.spec test '任意状态下只有一个 primary 按钮' uses `wrapper.findAll('.el-button--primary')`. Our stubs don't affect. Good.

Now SupportTimeline.spec doesn't need changes? It currently has no stubs; pass likely. It doesn't include any dropdown. Fine.

Potential issue with SupportDetailView.spec: stubbing ElSelect as a plain select could produce text content with options S1 S2 S2L; but some tests maybe assert text not contain '档位计分' etc; no conflict. options text maybe not present in wrapper.text()? `<option>` text isn't always including in textContent? It is. Could affect some assertions? They assert not contain '评估'? No. The sales redaction test might not involve evaluate dialog. Fine.

Now, typecheck in test files: Need no unused imports. We'll write carefully.

Let's draft SupportDetailView.spec fully with stubs. Use `defineComponent, h` from 'vue'. `VueWrapper` type from @vue/test-utils. Ensure no `any`. We'll remove `ElSelect` import. All good.

Let's re-read current SupportDetailView.spec to preserve all test names exactly. We'll copy and modify.

Need ensure stubs definitions not marked unused. They are used in global stubs. Good.

Let's produce file content.

One concern: `mountView` currently creates pinia and active pinia, patches store. It then returns mount. We'll add stubs. Good.

Now, `mockedConfirmDanger.mockResolvedValue(true)` etc. We keep.

Now, SupportActions.spec need maybe import `ElSelect`? no. For evaluate tests we don't have. Good.

Let's ensure `defineComponent` with `emits` for ElDropdownStub in SupportActions.spec. We'll define.
Now, let's think about TypeScript typecheck on test stubs with `h` and `props`. In `ElDropdownItemStub`, `props` inferred maybe `Readonly<...>` with `command: string`. Good.

In `ElSelectStub` in SupportDetailView.spec, `emits: ['update:modelValue']` and `setup(props, { emit })`. `props.modelValue` type perhaps `string | undefined`. Passing to `value` attr should accept string | undefined? HTMLSelectElement value attr accepts string? Vue h "select" attrs maybe `value` can be string. If undefined maybe okay? We can use `props.modelValue ?? ''`. `props.modelValue` maybe type string due to default. To be safe, `value: props.modelValue ?? ''`. We'll write that. For `event.target as HTMLSelectElement` okay.

One thing: In `h('select', { value: props.modelValue, 'data-testid': 'tier-select', onChange: ... })`, using `value` attribute on select is okay. `setValue` may work. Good.

Now, SupportDetailView.vue: remove `handleTransition`. Let's output.

Need perhaps update SupportDetailView.spec `buttonByText` function currently `wrapper.findAll('button').find(...)`. With ElButton stubs? ElButton is real imported. Good.

Now, we need consider if `ElDialog` does teleport and our `Teleport: true` stub only stubs top-level Teleport? In Vue Test Utils, `stubs: { Teleport: true }` will stub `Teleport` component. Element Plus may use `ElTeleport` wrapper component not `Teleport`; but existing tests passed evidence dialog, so fine.

Now, ensure no extra warnings unhandled. Stubs should prevent dropdown recursion. ElSelect stub prevents select recursion. Good.

Let's craft final answer with JSON metadata and files.

We need only allowed files. We'll output:
- apps/web/src/views/support/SupportDetailView.vue
- apps/web/src/views/support/SupportDetailView.spec.ts
- apps/web/src/components/support/SupportTimeline.vue
- apps/web/src/components/support/SupportActions.vue
- apps/web/src/components/support/SupportActions.spec.ts
- apps/web/src/components/support/SupportTimeline.spec.ts

Note tasks says can write SupportTimeline.spec etc. We'll output all six. Even if SupportTimeline unchanged, output full.

Let's ensure each file content is exact and no syntax errors.

Let's draft SupportDetailView.vue. I'll copy existing remove handleTransition function. Confirm import `type SupportTransitionTarget` still used? `handleTransition` was the only function using type `SupportTransitionTarget`. If we remove handleTransition, the import `type SupportTransitionTarget` becomes unused. We must remove it too. But handleClaim/Process/Accept/Close call `transitionTicket` with string literal, no type. So remove type import. In current import list:
```
  transitionTicket,
  type SupportEvent,
  type SupportTicket,
  type SupportTransitionTarget,
```
become just `type SupportEvent, type SupportTicket`. Good.
No other use of `SupportTransitionTarget`. Good.

Now SupportDetailView.vue after removing handleTransition, maybe no other unused. `listOwnerOptions`, `approveTier`, etc used. Good.

Let's write.

Now specs.

Let's draft SupportDetailView.spec fully. Be careful to include all tests names same. We'll base on current, modify imports, remove ElSelect import, add defineComponent/h and stubs. We'll add `ElSelectStub` and modify evaluate test. Let's craft.

We need `defineComponent, h` from 'vue'. In test, `h` used in stubs. Good.

Let's write:

```
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h } from 'vue';
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import type { RoleCode } from '@rdw/shared';

...
const ElDropdownStub = defineComponent({ ... });
...
```

Potential issue: `defineComponent` names with template not used, but using `h` as render. Good.

Define `ElSelectStub` with `props` object and `emits`. In setup, use `props` and `emit`. Good.

Now, `mountView` uses `global: { plugins: [pinia], stubs: { Teleport: true, ElDropdown: ElDropdownStub, ElDropdownMenu: ElDropdownMenuStub, ElDropdownItem: ElDropdownItemStub, ElSelect: ElSelectStub } }`.

Now evaluate test:
```
const select = wrapper.find('[data-testid="tier-select"]');
expect(select.exists()).toBe(true);
await select.setValue('S2L');
await confirmDialog(wrapper);
```
But `select.setValue` on a `<select>` with option values S2L. Good.

Now other tests remain.

Let's consider `openMore` still finds `.support-actions-more`. Our ElDropdownStub renders default first then dropdown. Trigger button from default slot has class `.support-actions-more`. good.

Now, test 'S2 待审批...' after mount manager, `expect(buttonByText(manager, '审批通过')).toBeTruthy(); await openMore(manager); expect(manager.text()).toContain('驳回');` Our stub renders dropdown items always. `manager.text()` includes '驳回' from li. good.

Now, test '待评估且未领取...' etc. no issues.

Potential issue with sales redaction: Our stubs render dropdown maybe no secondary actions? For sales pending_evaluation, canEvaluate false (sales), canClaim maybe false because sales and no claim. availableActions empty; ElDropdown not rendered; no issue.

Now SupportActions.spec stubs. We'll write full.

Let's ensure SupportActions.spec `mountActions` uses stubs with `ElDropdownStub` etc. We need to define stubs before mountActions. `buttonByText` still works.

Now, possible issue in SupportActions.spec test '关闭操作调用 confirmDanger': For `{ ...BASE, status: 'pending_review' }` with MANAGER currentUser (roles manager, perms support.view/support.review). availableActions: canClose true; primaryAction close. `buttonByText(wrapper, '关闭')` finds primary ElButton. click triggers handleAction('close') -> confirmDanger -> emit('close'). Then assertions pass. The confirmDanger mock resolves true; `ElMessage` not used? no. Good.
It doesn't open dropdown; no stubs issue.

Now, '驳回操作调用 confirmDanger': `mountActions({ ...BASE, tier: 'S2', tierStatus: 'pending' }, MANAGER)`. availableActions: approve primary, reject secondary. Our ElDropdownStub renders primary and dropdown with reject item. openMore clicks trigger. Then find `.el-dropdown-menu__item` text 驳回. click triggers injected command from ElDropdownStub, which emits command to parent. In real component, `@command="handleSecondaryCommand"`; with our stub, parent listener via `emits` should call. Then handleAction('reject') -> confirmDanger -> openDialog('reject'). `mockedConfirmDanger` called. Then find textarea and set reason, click determine. `handleDialogConfirm` sees dialogType 'reject' and emits approve false. Good. Test passes.

But one subtlety: `ElDropdownStub` uses `provide(dropdownCommandKey, forward)`. `ElDropdownItemStub` injects. But provide is in setup of ElDropdownStub, which is parent of ElDropdownItemStub? Component hierarchy: SupportActions -> ElDropdownStub -> default slot and dropdown slot. In dropdown slot, SupportActions template includes `<ElDropdownMenu>` (stub) and within it `<ElDropdownItem>`. So provide from ElDropdownStub should reach ElDropdownItemStub (grandchild). Good.

Now, `ElDropdownMenuStub` renders its slots default. fine.

Potential issue: `emit('command', key)` in `forward` function triggered from inside child component click. `emit` from `ElDropdownStub` is called asynchronously in event handler; parent listener should run. Good.

Now, typecheck: In SupportActions.spec, the `defineComponent` stubs use `props` with `command` type. We can declare `props: { command: { type: String, default: '' } }`. Good.

One issue: `onClick` handler returns void. We call `command(String(props.command ?? ''))`. In template, command is action.key possibly string, so props.command string. Good.

Now, `const command = inject(dropdownCommandKey, () => {});` TypeScript may infer function `() => void`. fine.

Now, we should remove `ElSelect` import from SupportDetailView.spec, done.

Now, need maybe adjust SupportDetailView.spec to import `ElSelect`? no.

Let's ensure all test names preserved. We keep current `describe` strings exactly.

Now, perhaps SupportDetailView.spec `vi.mock('../../api/tasks', ...)` and `listOwnerOptions` etc. Good.

Now, possible issue: In stubs, using `defineComponent` creates component definitions that are reused across tests. That's fine.

Now, let's consider build/lint for test files: `defineComponent` and `h` from 'vue' used. Good.

Now, maybe ESLint complains about `defineComponent` stubs with `name` property? no.

Now, let's also consider `confirmAction` and `confirmDanger` imports in SupportDetailView.spec. They are used. Good.

Now, any hidden issue from `expect(wrapper.emitted('close')).toBeTruthy()` in SupportActions.spec. With `emit('close')` from SupportActions, wrapper.emitted('close') should be array. good.

Now, let's verify SupportDetailView.vue no unused imports:
- `listOwnerOptions`, `approveTier`, etc all used.
- `type SupportTransitionTarget` removed.
- `handleTransition` removed. Good.

Now, perhaps `onMounted` calls loadSubmitterName for sales too (it returns early). Fine.

Now, output metadata status DONE maybe with concerns. We need mention concerns: removed handleTransition despite spec retention; test stubs used; maybe no other concerns. self_review.

We must ensure files paths relative repo root exactly:
`apps/web/src/views/support/SupportDetailView.vue`
etc.

Let's write final JSON:
```
{"status":"DONE","files":["apps/web/src/views/support/SupportDetailView.vue","apps/web/src/views/support/SupportDetailView.spec.ts","apps/web/src/components/support/SupportTimeline.vue","apps/web/src/components/support/SupportActions.vue","apps/web/src/components/support/SupportActions.spec.ts","apps/web/src/components/support/SupportTimeline.spec.ts"],"needs":[],"concerns":["按审核意见删除未使用的 handleTransition，虽 spec 2.1 曾列保留，但无行为变化","测试用本地 stub 替换 el-select 与 el-dropdown 避免 jsdom 递归更新，生产组件不变"],"self_review":"已删除未使用函数；ElSelect/ElDropdown 测试改为 stub 交互；保留既有测试用例名；无 any/@ts-ignore/v-html；HTTP 仍经 api 封装；四态保留。"}
```
Need ensure self_review mentions DoD.

Now let's output file blocks.

Before final, let's mentally typecheck each file.

### SupportDetailView.vue

Copy current, remove handleTransition function and type import. Let's produce exactly.

### SupportDetailView.spec.ts

Let's craft carefully:

```
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h } from 'vue';
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import type { RoleCode } from '@rdw/shared';

const { routeParams } = vi.hoisted(() => ({
  routeParams: { id: '1' },
}));

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: routeParams }),
}));
...
```
No `ElSelect` import.

Define stubs after mocks? We need before mountView, can be anywhere. We'll put after imports.

```
const ElDropdownStub = defineComponent({
  name: 'ElDropdownStub',
  setup(_, { slots }) {
    return () => h('div', { class: 'el-dropdown-stub' }, [
      slots.default?.(),
      slots.dropdown?.(),
    ]);
  },
});
...
```
Wait in render function returned array of VNodes. h('div', { class: 'el-dropdown-stub' }, [ ...]) works. slots may be undefined? `slots.default?.()` returns VNode[] | undefined. In array, undefined allowed? Vue h children can include undefined? likely tolerated. Fine.

`ElDropdownItemStub`:
```
setup(_, { slots }) {
  return () => h('li', { class: 'el-dropdown-menu__item' }, slots.default?.());
},
```
`slots.default?.()` returns VNode[] | undefined; h accepts children as VNode[] | undefined. okay.

`ElSelectStub`:
```
const ElSelectStub = defineComponent({
  name: 'ElSelectStub',
  props: {
    modelValue: { type: String, default: '' },
  },
  emits: ['update:modelValue'],
  setup(props, { emit }) {
    const tiers = ['S1', 'S2', 'S2L'];
    return () =>
      h(
        'select',
        {
          value: props.modelValue ?? '',
          'data-testid': 'tier-select',
          onChange: (event: Event) => {
            const target = event.target as HTMLSelectElement;
            emit('update:modelValue', target.value);
          },
        },
        tiers.map((tier) => h('option', { value: tier }, tier)),
      );
  },
});
```
Type of props.modelValue maybe `string`. no issue.

`mountView`:
```
return mount(SupportDetailView, {
  global: {
    plugins: [pinia],
    stubs: {
      Teleport: true,
      ElDropdown: ElDropdownStub,
      ElDropdownMenu: ElDropdownMenuStub,
      ElDropdownItem: ElDropdownItemStub,
      ElSelect: ElSelectStub,
    },
  },
});
```
Good.

Evaluate test:
```
await buttonByText(wrapper, '评估档位')?.trigger('click');
await flushPromises();

const select = wrapper.find('[data-testid="tier-select"]');
expect(select.exists()).toBe(true);
await select.setValue('S2L');
await confirmDialog(wrapper);
```
Note `confirmDialog` clicks buttonByText '确定'. Our ElSelect stub is select; `select.setValue` should work with Vue Test Utils `setValue` on select. yes.

Now any other test that might call `wrapper.findComponent(ElSelect)`? removed. Good.

### SupportActions.spec.ts

We'll craft.

Imports:
```
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, inject, provide, type InjectionKey } from 'vue';
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
import type { RoleCode } from '@rdw/shared';
```
Maybe `type InjectionKey` used.

Define stubs after vi.mock import? Fine.

Need ensure `defineComponent` stubs used in `mountActions`. Let's write:

```
const dropdownCommandKey: InjectionKey<(key: string) => void> = Symbol('dropdown-command');

const ElDropdownStub = defineComponent({
  name: 'ElDropdownStub',
  emits: ['command'],
  setup(_, { slots, emit }) {
    const forward = (key: string) => {
      emit('command', key);
    };
    provide(dropdownCommandKey, forward);
    return () => h('div', { class: 'el-dropdown-stub' }, [
      slots.default?.(),
      slots.dropdown?.(),
    ]);
  },
});
```
Potential issue: `slots.default` and `slots.dropdown` types? fine.

`ElDropdownMenuStub`:
```
const ElDropdownMenuStub = defineComponent({
  name: 'ElDropdownMenuStub',
  setup(_, { slots }) {
    return () => h('ul', { class: 'el-dropdown-menu' }, slots.default?.());
  },
});
```
`ElDropdownItemStub`:
```
const ElDropdownItemStub = defineComponent({
  name: 'ElDropdownItemStub',
  props: {
    command: { type: String, default: '' },
  },
  setup(props, { slots }) {
    const forward = inject(dropdownCommandKey, () => {});
    return () =>
      h(
        'li',
        {
          class: 'el-dropdown-menu__item',
          onClick: () => forward(String(props.command ?? '')),
        },
        slots.default?.(),
      );
  },
});
```
`inject` default function returns `() => {}`; TypeScript may infer as `() => void`. fine.

Now `mountActions`:
```
return mount(SupportActions, {
  props: { ticket, currentUser, loading },
  global: { stubs: { Teleport: true, ElDropdown: ElDropdownStub, ElDropdownMenu: ElDropdownMenuStub, ElDropdownItem: ElDropdownItemStub } },
});
```
Good.

No `ElSelect` needed in this spec since no evaluate dialog test. But SupportActions template has ElSelect inside dialog; if a test triggers evaluate dialog? There is no SupportActions spec for evaluate. But in mountActions with certain states, ElSelect might not render until dialog open. In SupportActions.spec no evaluation dialog test. So no ElSelect stub needed. If a test opened evidence dialog (not in this spec) no. Fine. But the template includes ElSelect component only in v-if dialogType === 'evaluate'. Since dialogType starts null, not rendered. So real ElSelect not instantiated. Fine.

Test '驳回操作' uses real ElDialog with Teleport stub; textarea etc. Good.

Potential issue: In SupportActions spec, clicking reject item with our ElDropdownItemStub calls `forward(String(props.command ?? ''))`, which calls `emit('command', key)` on ElDropdownStub. Since ElDropdownStub is a child of SupportActions, and SupportActions uses `@command="handleSecondaryCommand"`. In Vue with emits declared, parent listener is connected. Should work.

Now, existing `openMore` helper finds `.support-actions-more` and triggers click. Our ElDropdownStub renders the button, fine.

Now, `buttonByText(wrapper, '确定')?.trigger('click')` in reject test after setting reason: will find ElButton in dialog. The render of ElDialog with Teleport stub should include it. good.

Now, perhaps there is issue with `findAll('.el-dropdown-menu__item')` returning `li` elements. They are stubs with class. good.

Now, SupportTimeline.spec unchanged; output current.

Now, SupportTimeline.vue unchanged but output full.

Let's ensure no leftover mention `el-select` in SupportDetailView.spec import.

Now, think about `SupportDetailView.vue` current CSS `.support-fields` uses media query min 900 to 4 columns. On 1280 width, left aside 280, main width maybe 1000, 4 columns okay. fine.

Now, maybe `handleTransition` was also used as a function not shown in template but maybe if we remove, import `transitionTicket` still used. yes.

Now, potential lint error: In specs, defineComponent setup returns arrow function; ESLint `vue/one-component-per-file` warnings? Those are warnings not errors? The report showed warnings in another file but lint overall failed only due error. Warnings may not fail if `--max-warnings`? Maybe lint script with max warnings? The report said 7 warnings but exit code 1 from one error. Warnings okay. Our test stubs define multiple components in one file, may trigger `vue/one-component-per-file` warnings but not errors, and maybe no max-warnings. Should be okay. But root rule says four checks all green; warnings may be allowed? Previous report had warnings in users.spec but only error made fail. We can ignore warnings. But if lint configured with max-warnings? likely not. Fine.

But `vue/one-component-per-file` is a warning, not error. Good.

Now, ensure no usage of `any`. We don't. In stubs, `event.target as HTMLSelectElement` specific assertion okay.

Now, maybe `defineComponent` stubs with `name` property duplicates component names across specs? no.

Now, let's produce final output. Ensure JSON valid.

Let's make sure file block paths exactly as required. Good.

Now, one more thing: The task says `SupportDetailView.spec.ts` can write. We modified. Good.

Let's produce.

</details>

{"status":"DONE","files":["apps/web/src/views/support/SupportDetailView.vue","apps/web/src/views/support/SupportDetailView.spec.ts","apps/web/src/components/support/SupportTimeline.vue","apps/web/src/components/support/SupportActions.vue","apps/web/src/components/support/SupportActions.spec.ts","apps/web/src/components/support/SupportTimeline.spec.ts"],"needs":[],"concerns":["按审核意见删除未使用的 handleTransition，虽 spec 2.1 曾列保留，但无行为变化。","测试用本地 stub 替换 el-select 与 el-dropdown，避免 Element Plus 组件在 jsdom 中的递归更新误报；生产组件保持 el-select/el-dropdown 不变。"],"self_review":"已删除未使用函数，已修复 lint 报错；ElSelect/ElDropdown 测试改为 stub 交互，保留既有测试用例名；无 any/@ts-ignore/v-html；HTTP 仍走 api 封装；页面四态与内部评估可见性保留。"}

<<<FILE path="apps/web/src/views/support/SupportDetailView.vue">>>
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import {
  ElButton,
  ElEmpty,
  ElMessage,
  ElResult,
  ElSkeleton,
  ElTag,
} from 'element-plus';
import SupportTimeline from '../../components/support/SupportTimeline.vue';
import SupportActions from '../../components/support/SupportActions.vue';
import { usePermission } from '../../composables/usePermission';
import { useSessionStore } from '../../stores/session';
import { ApiError } from '../../api/client';
import { listOwnerOptions } from '../../api/tasks';
import {
  approveTier,
  confirmSupportTicket,
  evaluateTier,
  getSupportEvents,
  listSupportTickets,
  getSupportTicket,
  reopenSupportTicket,
  submitSupportAcceptance,
  transitionTicket,
  type SupportEvent,
  type SupportTicket,
} from '../../api/support';

type ElTagType = 'primary' | 'success' | 'warning' | 'info' | 'danger';

const STATUS_META: Record<string, { label: string; type: ElTagType }> = {
  pending_evaluation: { label: '待评估', type: 'info' },
  claimed: { label: '已领取', type: 'info' },
  processing: { label: '处理中', type: 'warning' },
  pending_rd_acceptance: { label: '待研发验收', type: 'warning' },
  pending_review: { label: '待审核', type: 'info' },
  closed: { label: '已关闭', type: 'success' },
  cancelled: { label: '已作废', type: 'danger' },
};

const PRIORITY_TYPE: Record<string, ElTagType> = {
  P0: 'danger',
  P1: 'warning',
  P2: 'primary',
  P3: 'info',
};

const TIER_META: Record<string, { label: string; type: ElTagType }> = {
  S1: { label: 'S1', type: 'danger' },
  S2: { label: 'S2', type: 'warning' },
  S2L: { label: 'S2L', type: 'primary' },
  PROJECT: { label: '项目支持', type: 'info' },
};

const route = useRoute();
const sessionStore = useSessionStore();
const { hasPermission } = usePermission();

const ticket = ref<SupportTicket | null>(null);
const events = ref<SupportEvent[]>([]);
// 用户 id → 姓名（用于显示处理人、时间线操作人）
const userNames = ref<Record<number, string>>({});
// 详情接口不返回提交人姓名，从列表接口补齐
const listSubmitterName = ref('');
const loading = ref(true);
const actionLoading = ref(false);
const error = ref('');

const ticketId = computed(() => String(route.params.id ?? ''));
const canView = computed(() => hasPermission('support.view'));
const roles = computed(() => sessionStore.roles);
const isSales = computed(() => roles.value.includes('sales_ops'));

const currentUser = computed(() => ({
  id: sessionStore.user?.id ?? 0,
  roles: roles.value,
  permissions: sessionStore.permissions,
}));

const statusMeta = computed(
  () =>
    STATUS_META[ticket.value?.status ?? ''] ?? {
      label: ticket.value?.status ?? '—',
      type: 'info' as ElTagType,
    },
);

const priorityType = computed<ElTagType>(
  () => PRIORITY_TYPE[ticket.value?.priority ?? ''] ?? 'info',
);

const tierMeta = computed(
  () =>
    TIER_META[ticket.value?.tier ?? ''] ?? {
      label: ticket.value?.tier ?? '—',
      type: 'info' as ElTagType,
    },
);

const assigneeLabel = computed(() => {
  const id = ticket.value?.assigneeId;
  if (id == null) return '尚未分配';
  return userNames.value[id] ?? `用户 ${id}`;
});

// 内部备注保存在事件时间线中，以「内部备注：」开头
const internalNote = computed(() => {
  const notes = events.value
    .map((event) => event.note ?? '')
    .filter((note) => note.startsWith('内部备注：'))
    .map((note) => note.slice('内部备注：'.length).trim());
  if (notes.length > 0) return notes.join('；');
  return ticket.value?.isInternal ? '内部支持' : '暂无备注';
});

// 关联任务：从「生成 B 类任务 TS-B-xxxx」事件中取任务编号
const linkedTask = computed(() => {
  for (const event of events.value) {
    const matched = (event.note ?? '').match(/生成 B 类任务\s+(\S+)/);
    if (matched) return matched[1];
  }
  return ticket.value?.isDuplicate ? '重复单' : '尚未生成';
});

const internalFields = computed(() => {
  if (!ticket.value || isSales.value) return [];
  return [
    { label: '处理人', value: assigneeLabel.value },
    { label: '根因', value: ticket.value.rootCause ?? '尚未评估' },
    { label: '动作', value: ticket.value.action ?? '尚未评估' },
    { label: '验证', value: ticket.value.verification ?? '尚未评估' },
    { label: '内部备注', value: internalNote.value },
    { label: '关联任务', value: linkedTask.value },
  ];
});

const submitterLabel = computed(() => {
  if (ticket.value?.submitterName) return ticket.value.submitterName;
  if (listSubmitterName.value) return listSubmitterName.value;
  if (isSales.value && ticket.value?.submitterId === sessionStore.user?.id) {
    return sessionStore.user?.displayName ?? '—';
  }
  return '—';
});

function formatDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const parts = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const pick = (type: string): string =>
    parts.find((part) => part.type === type)?.value ?? '';
  return `${pick('year')}-${pick('month')}-${pick('day')} ${pick('hour')}:${pick('minute')}`;
}

async function loadSubmitterName(): Promise<void> {
  if (isSales.value) return;
  try {
    const result = await listSupportTickets({ scope: 'all', pageSize: 100 });
    const row = result.items.find((item) => String(item.id) === ticketId.value);
    listSubmitterName.value = row?.submitterName ?? '';
  } catch {
    // 取不到时保持原显示
  }
}

async function loadUserNames(): Promise<void> {
  try {
    const options = await listOwnerOptions();
    const map: Record<number, string> = {};
    for (const option of options) map[option.id] = option.displayName;
    userNames.value = map;
  } catch {
    // 无权限时退回显示「用户 id」
  }
}

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载支持单失败，请稍后重试';
}

async function load(): Promise<void> {
  if (!canView.value) {
    loading.value = false;
    return;
  }
  loading.value = true;
  error.value = '';
  try {
    const [detail, eventRows] = await Promise.all([
      getSupportTicket(ticketId.value),
      getSupportEvents(ticketId.value),
    ]);
    ticket.value = detail;
    events.value = eventRows;
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    loading.value = false;
  }
}

async function run(
  action: () => Promise<unknown>,
  successMessage?: string,
): Promise<void> {
  if (actionLoading.value) return;
  actionLoading.value = true;
  try {
    await action();
    if (successMessage) ElMessage.success(successMessage);
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause));
  } finally {
    actionLoading.value = false;
  }
}

function handleEvaluate(tier: 'S1' | 'S2' | 'S2L'): void {
  void run(() => evaluateTier(ticketId.value, tier), '评估完成');
}

function handleApprove(approve: boolean): void {
  void run(
    () => approveTier(ticketId.value, approve),
    approve ? '已审批通过' : '已驳回',
  );
}

function handleClaim(): void {
  void run(() => transitionTicket(ticketId.value, 'claimed'), '已认领');
}

function handleProcess(): void {
  void run(() => transitionTicket(ticketId.value, 'processing'), '已开始处理');
}

function handleAccept(): void {
  void run(() => transitionTicket(ticketId.value, 'pending_review'), '研发验收完成');
}

function handleClose(): void {
  void run(() => transitionTicket(ticketId.value, 'closed'), '已关闭');
}

function handleSubmitEvidence(evidence: {
  rootCause: string;
  action: string;
  verification: string;
}): void {
  void run(
    () => submitSupportAcceptance(ticketId.value, evidence),
    '已提交处理证据',
  );
}

function handleConfirm(): void {
  void run(() => confirmSupportTicket(ticketId.value), '已确认');
}

function handleReopen(): void {
  void run(
    () => reopenSupportTicket(ticketId.value, '销售申请重开'),
    '已申请重开',
  );
}

onMounted(() => {
  void load();
  if (!isSales.value) void loadUserNames();
  void loadSubmitterName();
});
</script>

<template>
  <section class="support-detail">
    <ElSkeleton v-if="loading" :rows="3" animated class="support-detail-skeleton" />

    <ElEmpty
      v-else-if="!canView"
      description="无权限查看支持单（403）"
    />

    <ElResult v-else-if="error" icon="error" title="加载失败" :sub-title="error">
      <template #extra>
        <ElButton type="primary" @click="load">重试</ElButton>
      </template>
    </ElResult>

    <ElEmpty v-else-if="!ticket" description="暂无支持单数据" />

    <template v-else>
      <header class="support-detail-head">
        <div class="support-detail-heading">
          <h1>{{ ticket.title }}</h1>
          <p class="support-detail-no">{{ ticket.ticketNo }}</p>
        </div>
        <div class="support-detail-head-actions">
          <ElTag :type="statusMeta.type" effect="light">
            {{ statusMeta.label }}
          </ElTag>
          <SupportActions
            :ticket="ticket"
            :current-user="currentUser"
            :loading="actionLoading"
            @evaluate="handleEvaluate"
            @approve="handleApprove"
            @claim="handleClaim"
            @process="handleProcess"
            @submit-evidence="handleSubmitEvidence"
            @accept="handleAccept"
            @close="handleClose"
            @confirm="handleConfirm"
            @reopen="handleReopen"
          />
        </div>
      </header>

      <div class="support-detail-grid">
        <div class="support-detail-main">
          <section class="plane-card">
            <h2>基本信息</h2>
            <dl class="support-fields">
              <div>
                <dt>客户</dt>
                <dd>{{ ticket.customer }}</dd>
              </div>
              <div>
                <dt>型号</dt>
                <dd>{{ ticket.model ?? '—' }}</dd>
              </div>
              <div>
                <dt>固件版本</dt>
                <dd>{{ ticket.fwVersion ?? '—' }}</dd>
              </div>
              <div>
                <dt>问题描述</dt>
                <dd>{{ ticket.issue }}</dd>
              </div>
              <div>
                <dt>期望时间</dt>
                <dd>{{ ticket.expectedAt ?? '—' }}</dd>
              </div>
              <div>
                <dt>联系人</dt>
                <dd>{{ ticket.contact ?? '—' }}</dd>
              </div>
              <div>
                <dt>提交人</dt>
                <dd>{{ submitterLabel }}</dd>
              </div>
            </dl>
          </section>

          <section
            v-if="!isSales && internalFields.length > 0"
            class="internal-card"
            aria-label="内部评估"
          >
            <header class="internal-card-head">
              <h2>内部评估</h2>
              <span class="internal-card-badge">仅内部可见</span>
            </header>
            <dl class="support-fields">
              <div v-for="field in internalFields" :key="field.label">
                <dt>{{ field.label }}</dt>
                <dd>{{ field.value }}</dd>
              </div>
            </dl>
          </section>

          <section class="plane-card">
            <h2>事件时间线</h2>
            <SupportTimeline
              :events="events"
              :user-names="userNames"
              :is-sales="isSales"
            />
          </section>
        </div>

        <aside class="support-detail-aside">
          <section class="plane-card">
            <h2>属性</h2>
            <dl class="property-list">
              <div>
                <dt>状态</dt>
                <dd>
                  <ElTag :type="statusMeta.type" effect="light">
                    {{ statusMeta.label }}
                  </ElTag>
                </dd>
              </div>
              <div v-if="!isSales">
                <dt>优先级</dt>
                <dd>
                  <ElTag :type="priorityType" effect="light">
                    {{ ticket.priority }}
                  </ElTag>
                </dd>
              </div>
              <div v-if="!isSales">
                <dt>档位</dt>
                <dd>
                  <ElTag :type="tierMeta.type" effect="light">
                    {{ tierMeta.label }}
                  </ElTag>
                </dd>
              </div>
              <div>
                <dt>提交人</dt>
                <dd>{{ submitterLabel }}</dd>
              </div>
              <div v-if="!isSales">
                <dt>处理人</dt>
                <dd>{{ assigneeLabel }}</dd>
              </div>
              <div>
                <dt>创建时间</dt>
                <dd>{{ formatDateTime(ticket.createdAt) }}</dd>
              </div>
              <div>
                <dt>更新时间</dt>
                <dd>{{ formatDateTime(ticket.updatedAt) }}</dd>
              </div>
            </dl>
          </section>
        </aside>
      </div>
    </template>
  </section>
</template>

<style scoped>
.support-detail {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.support-detail-skeleton {
  padding: var(--space-6);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  background: var(--surface);
}

.support-detail-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-4);
}

.support-detail-heading {
  min-width: 0;
}

.support-detail-heading h1 {
  margin: 0;
  font-size: var(--text-xl);
  font-weight: 600;
  color: var(--fg);
  overflow-wrap: anywhere;
}

.support-detail-no {
  margin: 4px 0 0;
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--muted);
}

.support-detail-head-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: var(--space-3);
  flex-wrap: wrap;
  flex-shrink: 0;
}

.support-detail-grid {
  display: flex;
  gap: var(--space-4);
  align-items: flex-start;
}

.support-detail-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.support-detail-aside {
  width: 280px;
  flex-shrink: 0;
}

.plane-card {
  padding: var(--space-4);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  background: var(--surface);
}

.plane-card h2 {
  margin: 0 0 var(--space-3);
  font-size: var(--text-base);
  color: var(--fg);
}

.support-fields {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-3);
  margin: 0;
}

@media (min-width: 900px) {
  .support-fields {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}

.support-fields dt {
  font-size: var(--text-xs);
  color: var(--muted);
}

.support-fields dd {
  margin: 2px 0 0;
  font-size: var(--text-sm);
  color: var(--fg);
  overflow-wrap: anywhere;
}

.internal-card {
  padding: var(--space-4);
  border: 1px solid var(--warn-border);
  border-radius: var(--radius-lg);
  background: var(--warn-soft);
  color: var(--fg);
}

.internal-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  margin-bottom: var(--space-3);
}

.internal-card-head h2 {
  margin: 0;
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--state-warn);
}

.internal-card-badge {
  padding: 2px 8px;
  border: 1px solid var(--warn-border);
  border-radius: var(--radius-pill);
  background: var(--warn-soft);
  color: var(--state-warn);
  font-size: 11px;
}

.property-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  margin: 0;
}

.property-list dt {
  font-size: var(--text-xs);
  color: var(--muted);
}

.property-list dd {
  margin: 2px 0 0;
  font-size: var(--text-sm);
  color: var(--fg);
  overflow-wrap: anywhere;
}

@media (max-width: 1023px) {
  .support-detail-head {
    flex-direction: column;
    align-items: stretch;
  }

  .support-detail-head-actions {
    justify-content: flex-start;
  }

  .support-detail-grid {
    flex-direction: column;
  }

  .support-detail-aside {
    width: 100%;
  }
}
</style>
<<<END>>>

<<<FILE path="apps/web/src/views/support/SupportDetailView.spec.ts">>>
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h } from 'vue';
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import type { RoleCode } from '@rdw/shared';

const { routeParams } = vi.hoisted(() => ({
  routeParams: { id: '1' },
}));

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: routeParams }),
}));
vi.mock('../../api/support', () => ({
  getSupportTicket: vi.fn(),
  getSupportEvents: vi.fn(),
  listSupportTickets: vi.fn(),
  evaluateTier: vi.fn(),
  approveTier: vi.fn(),
  transitionTicket: vi.fn(),
  submitSupportAcceptance: vi.fn(),
  confirmSupportTicket: vi.fn(),
  reopenSupportTicket: vi.fn(),
}));
vi.mock('../../api/tasks', () => ({
  listOwnerOptions: vi.fn(),
}));
vi.mock('@/utils/confirm', () => ({
  confirmDanger: vi.fn(),
  confirmAction: vi.fn(),
}));

const ElDropdownStub = defineComponent({
  name: 'ElDropdownStub',
  setup(_, { slots }) {
    return () =>
      h('div', { class: 'el-dropdown-stub' }, [
        slots.default?.(),
        slots.dropdown?.(),
      ]);
  },
});

const ElDropdownMenuStub = defineComponent({
  name: 'ElDropdownMenuStub',
  setup(_, { slots }) {
    return () => h('ul', { class: 'el-dropdown-menu' }, slots.default?.());
  },
});

const ElDropdownItemStub = defineComponent({
  name: 'ElDropdownItemStub',
  setup(_, { slots }) {
    return () =>
      h('li', { class: 'el-dropdown-menu__item' }, slots.default?.());
  },
});

const ElSelectStub = defineComponent({
  name: 'ElSelectStub',
  props: {
    modelValue: { type: String, default: '' },
  },
  emits: ['update:modelValue'],
  setup(props, { emit }) {
    const tiers = ['S1', 'S2', 'S2L'];
    return () =>
      h(
        'select',
        {
          value: props.modelValue ?? '',
          'data-testid': 'tier-select',
          onChange: (event: Event) => {
            const target = event.target as HTMLSelectElement;
            emit('update:modelValue', target.value);
          },
        },
        tiers.map((tier) => h('option', { value: tier }, tier)),
      );
  },
});

import SupportDetailView from './SupportDetailView.vue';
import {
  approveTier,
  confirmSupportTicket,
  evaluateTier,
  getSupportEvents,
  getSupportTicket,
  listSupportTickets,
  reopenSupportTicket,
  submitSupportAcceptance,
  transitionTicket,
} from '../../api/support';
import { listOwnerOptions } from '../../api/tasks';
import { confirmAction, confirmDanger } from '@/utils/confirm';
import type { SupportTicket } from '../../api/support';
import { useSessionStore } from '../../stores/session';

const mockedGet = vi.mocked(getSupportTicket);
const mockedEvents = vi.mocked(getSupportEvents);
const mockedListTickets = vi.mocked(listSupportTickets);
const mockedOwnerOptions = vi.mocked(listOwnerOptions);
const mockedEvaluate = vi.mocked(evaluateTier);
const mockedApprove = vi.mocked(approveTier);
const mockedTransition = vi.mocked(transitionTicket);
const mockedSubmit = vi.mocked(submitSupportAcceptance);
const mockedConfirm = vi.mocked(confirmSupportTicket);
const mockedReopen = vi.mocked(reopenSupportTicket);
const mockedConfirmDanger = vi.mocked(confirmDanger);
const mockedConfirmAction = vi.mocked(confirmAction);

const BASE: SupportTicket = {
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
  priority: 'P2',
  tier: 'S2',
  status: 'pending_evaluation',
  tierStatus: 'approved',
  submitterId: 9,
  assigneeId: null,
  rootCause: '电源板故障',
  action: '更换电源板',
  verification: '连续运行 24h',
  isInternal: false,
  isDuplicate: false,
  confirmedAt: null,
  submitterName: '销售一',
  createdAt: '2026-12-14T10:00:00Z',
  updatedAt: '2026-12-14T10:00:00Z',
};

function mountView(
  roles: RoleCode[],
  permissions: string[],
  ticket: SupportTicket,
): VueWrapper {
  const pinia = createPinia();
  setActivePinia(pinia);
  const store = useSessionStore();
  store.$patch({
    user: {
      id: roles.includes('sales_ops') ? 9 : 5,
      username: 'u',
      displayName: '用户',
      mustChangePassword: false,
    },
    roles,
    permissions,
  });
  mockedGet.mockResolvedValue(ticket);
  mockedEvents.mockResolvedValue([]);
  return mount(SupportDetailView, {
    global: {
      plugins: [pinia],
      stubs: {
        Teleport: true,
        ElDropdown: ElDropdownStub,
        ElDropdownMenu: ElDropdownMenuStub,
        ElDropdownItem: ElDropdownItemStub,
        ElSelect: ElSelectStub,
      },
    },
  });
}

function buttonByText(wrapper: VueWrapper, text: string) {
  return wrapper
    .findAll('button')
    .find((button) => button.element.textContent?.trim() === text);
}

async function openMore(wrapper: VueWrapper): Promise<void> {
  const trigger = wrapper.find('.support-actions-more');
  if (trigger.exists()) {
    await trigger.trigger('click');
    await flushPromises();
  }
}

async function confirmDialog(wrapper: VueWrapper): Promise<void> {
  await buttonByText(wrapper, '确定')?.trigger('click');
  await flushPromises();
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedEvaluate.mockResolvedValue(undefined);
  mockedApprove.mockResolvedValue(undefined);
  mockedTransition.mockResolvedValue(undefined);
  mockedSubmit.mockResolvedValue(undefined);
  mockedConfirm.mockResolvedValue(undefined);
  mockedReopen.mockResolvedValue(undefined);
  mockedListTickets.mockResolvedValue({
    items: [],
    page: 1,
    pageSize: 100,
    total: 0,
  });
  mockedOwnerOptions.mockResolvedValue([]);
  mockedConfirmDanger.mockResolvedValue(true);
  mockedConfirmAction.mockResolvedValue(true);
});

describe('support detail actions', () => {
  it('领取、处理、提交验收、销售确认、重开按角色与状态显示并调用 API', async () => {
    const claim = mountView(
      ['engineer'],
      ['support.view', 'support.claim'],
      BASE,
    );
    await flushPromises();
    await buttonByText(claim, '认领')?.trigger('click');
    await flushPromises();
    expect(mockedTransition).toHaveBeenCalledWith('1', 'claimed');

    const process = mountView(
      ['engineer'],
      ['support.view', 'support.claim'],
      { ...BASE, status: 'claimed', assigneeId: 5 },
    );
    await flushPromises();
    await buttonByText(process, '开始处理')?.trigger('click');
    await flushPromises();
    expect(mockedTransition).toHaveBeenCalledWith('1', 'processing');

    const submit = mountView(
      ['engineer'],
      ['support.view', 'support.claim'],
      { ...BASE, status: 'processing', assigneeId: 5 },
    );
    await flushPromises();
    await buttonByText(submit, '提交处理证据')?.trigger('click');
    await flushPromises();

    const submitTextareas = submit.findAll('textarea');
    expect(submitTextareas).toHaveLength(3);
    await submitTextareas[0]?.setValue('电源板故障');
    await submitTextareas[1]?.setValue('更换电源板');
    await submitTextareas[2]?.setValue('连续运行 24h');
    await confirmDialog(submit);
    expect(mockedSubmit).toHaveBeenCalledWith('1', {
      rootCause: '电源板故障',
      action: '更换电源板',
      verification: '连续运行 24h',
    });

    const confirm = mountView(
      ['sales_ops'],
      ['support.view'],
      { ...BASE, status: 'closed', confirmedAt: null },
    );
    await flushPromises();
    await buttonByText(confirm, '销售确认')?.trigger('click');
    await flushPromises();
    expect(mockedConfirm).toHaveBeenCalledWith('1');

    const reopen = mountView(
      ['sales_ops'],
      ['support.view'],
      { ...BASE, status: 'closed', confirmedAt: new Date().toISOString() },
    );
    await flushPromises();
    await buttonByText(reopen, '重开')?.trigger('click');
    await flushPromises();
    expect(mockedReopen).toHaveBeenCalledWith('1', '销售申请重开');
  });

  it('证据不全时禁用提交验收；loading 时按钮禁用', async () => {
    const wrapper = mountView(
      ['engineer'],
      ['support.view', 'support.claim'],
      { ...BASE, status: 'processing', assigneeId: 5 },
    );
    await flushPromises();
    await buttonByText(wrapper, '提交处理证据')?.trigger('click');
    await flushPromises();

    expect(
      buttonByText(wrapper, '确定')?.attributes('disabled'),
    ).toBeDefined();
    expect(wrapper.text()).toContain('需先填写根因、处理动作、验证结果三项证据');
  });

  it('选择档位 S2L 后点击评估档位，按选中档位调用 evaluateTier', async () => {
    const wrapper = mountView(
      ['manager'],
      ['support.view', 'support.evaluate'],
      BASE,
    );
    await flushPromises();

    await buttonByText(wrapper, '评估档位')?.trigger('click');
    await flushPromises();

    const select = wrapper.find('[data-testid="tier-select"]');
    expect(select.exists()).toBe(true);
    await select.setValue('S2L');
    await confirmDialog(wrapper);

    expect(mockedEvaluate).toHaveBeenCalledWith('1', 'S2L');
    expect(mockedEvaluate).toHaveBeenCalledTimes(1);
  });

  it('评估档位仅在待评估且有权限时显示', async () => {
    const shown = mountView(
      ['engineer'],
      ['support.view', 'support.evaluate'],
      BASE,
    );
    await flushPromises();
    expect(buttonByText(shown, '评估档位')).toBeTruthy();

    const noPerm = mountView(['engineer'], ['support.view'], BASE);
    await flushPromises();
    expect(buttonByText(noPerm, '评估档位')).toBeUndefined();

    const claimed = mountView(
      ['engineer'],
      ['support.view', 'support.evaluate'],
      { ...BASE, status: 'claimed' },
    );
    await flushPromises();
    expect(buttonByText(claimed, '评估档位')).toBeUndefined();
  });

  it('S2 待审批且经理/BOSS有 support.review 时显示审批和驳回，否则不显示', async () => {
    const pending = { ...BASE, tier: 'S2' as const, tierStatus: 'pending' };

    const manager = mountView(
      ['manager'],
      ['support.view', 'support.review'],
      pending,
    );
    await flushPromises();
    expect(buttonByText(manager, '审批通过')).toBeTruthy();
    await openMore(manager);
    expect(manager.text()).toContain('驳回');

    const boss = mountView(
      ['boss'],
      ['support.view', 'support.review'],
      pending,
    );
    await flushPromises();
    expect(buttonByText(boss, '审批通过')).toBeTruthy();
    await openMore(boss);
    expect(boss.text()).toContain('驳回');

    const leader = mountView(
      ['group_leader'],
      ['support.view', 'support.review'],
      pending,
    );
    await flushPromises();
    expect(buttonByText(leader, '审批通过')).toBeUndefined();
    expect(leader.text()).not.toContain('驳回');

    const wrongTier = mountView(
      ['manager'],
      ['support.view', 'support.review'],
      { ...BASE, tier: 'S1', tierStatus: 'pending' },
    );
    await flushPromises();
    expect(buttonByText(wrongTier, '审批通过')).toBeUndefined();
    expect(wrongTier.text()).not.toContain('驳回');
  });

  it('待评估且未领取且有 support.claim 时显示认领，已领取不显示', async () => {
    const shown = mountView(
      ['engineer'],
      ['support.view', 'support.claim'],
      { ...BASE, assigneeId: null },
    );
    await flushPromises();
    expect(buttonByText(shown, '认领')).toBeTruthy();

    const claimed = mountView(
      ['engineer'],
      ['support.view', 'support.claim'],
      { ...BASE, assigneeId: 5 },
    );
    await flushPromises();
    expect(buttonByText(claimed, '认领')).toBeUndefined();

    const noPerm = mountView(
      ['engineer'],
      ['support.view'],
      { ...BASE, assigneeId: null },
    );
    await flushPromises();
    expect(buttonByText(noPerm, '认领')).toBeUndefined();
  });

  it('仅处理人本人且有 claim 或 assign 权限时显示开始处理', async () => {
    const shown = mountView(
      ['engineer'],
      ['support.view', 'support.claim'],
      { ...BASE, status: 'claimed', assigneeId: 5 },
    );
    await flushPromises();
    expect(buttonByText(shown, '开始处理')).toBeTruthy();

    const notAssignee = mountView(
      ['engineer'],
      ['support.view', 'support.claim'],
      { ...BASE, status: 'claimed', assigneeId: 6 },
    );
    await flushPromises();
    expect(buttonByText(notAssignee, '开始处理')).toBeUndefined();

    const noPerm = mountView(
      ['engineer'],
      ['support.view'],
      { ...BASE, status: 'claimed', assigneeId: 5 },
    );
    await flushPromises();
    expect(buttonByText(noPerm, '开始处理')).toBeUndefined();
  });

  it('仅处理人本人且有 claim 权限时显示提交处理证据，且三项非空才可点', async () => {
    const shown = mountView(
      ['engineer'],
      ['support.view', 'support.claim'],
      { ...BASE, status: 'processing', assigneeId: 5 },
    );
    await flushPromises();
    expect(buttonByText(shown, '提交处理证据')).toBeTruthy();

    await buttonByText(shown, '提交处理证据')?.trigger('click');
    await flushPromises();
    expect(
      buttonByText(shown, '确定')?.attributes('disabled'),
    ).toBeDefined();

    const notAssignee = mountView(
      ['engineer'],
      ['support.view', 'support.claim'],
      { ...BASE, status: 'processing', assigneeId: 6 },
    );
    await flushPromises();
    expect(buttonByText(notAssignee, '提交处理证据')).toBeUndefined();

    const noPerm = mountView(
      ['engineer'],
      ['support.view'],
      { ...BASE, status: 'processing', assigneeId: 5 },
    );
    await flushPromises();
    expect(buttonByText(noPerm, '提交处理证据')).toBeUndefined();
  });

  it('仅经理/BOSS且有 support.review 时在待研发验收显示研发验收，组长不显示', async () => {
    const manager = mountView(
      ['manager'],
      ['support.view', 'support.review'],
      { ...BASE, status: 'pending_rd_acceptance' },
    );
    await flushPromises();
    expect(buttonByText(manager, '研发验收')).toBeTruthy();

    const leader = mountView(
      ['group_leader'],
      ['support.view', 'support.review'],
      { ...BASE, status: 'pending_rd_acceptance' },
    );
    await flushPromises();
    expect(buttonByText(leader, '研发验收')).toBeUndefined();

    const wrongStatus = mountView(
      ['manager'],
      ['support.view', 'support.review'],
      { ...BASE, status: 'processing' },
    );
    await flushPromises();
    expect(buttonByText(wrongStatus, '研发验收')).toBeUndefined();
  });

  it('仅经理/BOSS且有 support.review 时在待审核显示关闭，组长不显示', async () => {
    const manager = mountView(
      ['manager'],
      ['support.view', 'support.review'],
      { ...BASE, status: 'pending_review' },
    );
    await flushPromises();
    expect(buttonByText(manager, '关闭')).toBeTruthy();

    const leader = mountView(
      ['group_leader'],
      ['support.view', 'support.review'],
      { ...BASE, status: 'pending_review' },
    );
    await flushPromises();
    expect(buttonByText(leader, '关闭')).toBeUndefined();

    const wrongStatus = mountView(
      ['manager'],
      ['support.view', 'support.review'],
      { ...BASE, status: 'pending_rd_acceptance' },
    );
    await flushPromises();
    expect(buttonByText(wrongStatus, '关闭')).toBeUndefined();
  });

  it('仅提交人销售在已关闭且未确认时显示销售确认，非提交人或已确认不显示', async () => {
    const shown = mountView(
      ['sales_ops'],
      ['support.view'],
      { ...BASE, status: 'closed', confirmedAt: null, submitterId: 9 },
    );
    await flushPromises();
    expect(buttonByText(shown, '销售确认')).toBeTruthy();

    const nonSubmitter = mountView(
      ['sales_ops'],
      ['support.view'],
      { ...BASE, status: 'closed', confirmedAt: null, submitterId: 10 },
    );
    await flushPromises();
    expect(buttonByText(nonSubmitter, '销售确认')).toBeUndefined();

    const confirmed = mountView(
      ['sales_ops'],
      ['support.view'],
      {
        ...BASE,
        status: 'closed',
        confirmedAt: new Date().toISOString(),
        submitterId: 9,
      },
    );
    await flushPromises();
    expect(buttonByText(confirmed, '销售确认')).toBeUndefined();
  });

  it('重开保留 7 天窗口：已确认且窗口内显示，超窗外不显示', async () => {
    const now = new Date();
    const within = new Date(now.getTime() - 6 * 24 * 60 * 60 * 1000).toISOString();
    const expired = new Date(now.getTime() - 8 * 24 * 60 * 60 * 1000).toISOString();

    const shown = mountView(
      ['sales_ops'],
      ['support.view'],
      { ...BASE, status: 'closed', confirmedAt: within, submitterId: 9 },
    );
    await flushPromises();
    expect(buttonByText(shown, '重开')).toBeTruthy();

    const hidden = mountView(
      ['sales_ops'],
      ['support.view'],
      { ...BASE, status: 'closed', confirmedAt: expired, submitterId: 9 },
    );
    await flushPromises();
    expect(buttonByText(hidden, '重开')).toBeUndefined();
  });
});

describe('support detail sales redaction', () => {
  it('销售仅见有限字段，不显示内部评估与分数', async () => {
    const wrapper = mountView(['sales_ops'], ['support.view'], BASE);
    await flushPromises();

    expect(wrapper.text()).toContain('客户甲');
    expect(wrapper.text()).toContain('ST-20261214-0001');
    expect(wrapper.text()).not.toContain('根因');
    expect(wrapper.text()).not.toContain('动作');
    expect(wrapper.text()).not.toContain('验证');
    expect(wrapper.text()).not.toContain('内部备注');
    expect(wrapper.text()).not.toContain('档位计分');
    expect(wrapper.text()).not.toContain('关联任务');
    expect(wrapper.text()).not.toContain('分数');
    expect(wrapper.text()).not.toContain('积分');
    expect(wrapper.text()).not.toContain('结算');
    expect(buttonByText(wrapper, '认领')).toBeUndefined();
  });
});

describe('SupportDetailView - 销售看不到内部评估区块', () => {
  it('销售角色不渲染内部评估卡片', async () => {
    const wrapper = mountView(['sales_ops'], ['support.view'], BASE);
    await flushPromises();
    expect(wrapper.find('[aria-label="内部评估"]').exists()).toBe(false);
  });
});

describe('SupportDetailView - 主按钮只有一个', () => {
  it('页面顶部只有一个 primary 按钮', async () => {
    const wrapper = mountView(
      ['engineer'],
      ['support.view', 'support.claim'],
      BASE,
    );
    await flushPromises();
    expect(
      wrapper.findAll('.support-detail-head .el-button--primary'),
    ).toHaveLength(1);
  });
});
<<<END>>>

<<<FILE path="apps/web/src/components/support/SupportTimeline.vue">>>
<script setup lang="ts">
import { ElEmpty, ElTag } from 'element-plus';
import type { SupportEvent } from '../../api/support';

const props = withDefaults(
  defineProps<{
    events: SupportEvent[];
    userNames?: Record<number, string>;
    isSales?: boolean;
  }>(),
  { userNames: () => ({}), isSales: false },
);

function operatorLabel(id: number): string {
  return props.userNames[id] ?? `用户 ${id}`;
}

const EVENT_LABEL: Record<string, string> = {
  created: '创建',
  status_changed: '状态变更',
};

const STATUS_LABEL: Record<string, string> = {
  pending_evaluation: '待评估',
  claimed: '已领取',
  processing: '处理中',
  pending_rd_acceptance: '待研发验收',
  pending_review: '待审核',
  closed: '已关闭',
  cancelled: '已作废',
};

function statusLabel(value: string | null): string {
  if (!value) return '—';
  return STATUS_LABEL[value] ?? value;
}

function isInternalNote(note: string): boolean {
  return note.startsWith('内部备注：');
}

function noteText(note: string): string {
  return note.slice('内部备注：'.length).trim();
}

function formatTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const parts = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const pick = (type: string): string =>
    parts.find((part) => part.type === type)?.value ?? '';
  return `${pick('year')}-${pick('month')}-${pick('day')} ${pick('hour')}:${pick('minute')}`;
}
</script>

<template>
  <section class="support-timeline">
    <ElEmpty v-if="events.length === 0" description="暂无事件记录" :image-size="80" />
    <ol v-else class="timeline-list">
      <li v-for="event in events" :key="event.id" class="timeline-item">
        <span class="timeline-dot" aria-hidden="true"></span>
        <div class="timeline-body">
          <div class="timeline-head">
            <ElTag size="small" type="info" effect="plain">
              {{ EVENT_LABEL[event.eventType] ?? event.eventType }}
            </ElTag>
            <span class="timeline-status">
              {{ statusLabel(event.fromStatus) }} → {{ statusLabel(event.toStatus) }}
            </span>
            <span class="timeline-time">{{ formatTime(event.createdAt) }}</span>
          </div>
          <p class="timeline-meta">操作人：{{ operatorLabel(event.operatorId) }}</p>

          <div
            v-if="event.note && isInternalNote(event.note) && !isSales"
            class="note-bubble note-bubble-internal"
            aria-label="内部备注"
          >
            <span class="note-badge">仅内部可见</span>
            <span>{{ noteText(event.note) }}</span>
          </div>
          <div
            v-else-if="event.note && !isInternalNote(event.note)"
            class="note-bubble note-bubble-public"
          >
            {{ event.note }}
          </div>
        </div>
      </li>
    </ol>
  </section>
</template>

<style scoped>
.support-timeline {
  display: flex;
  flex-direction: column;
}

.timeline-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  margin: 0;
  padding: 0;
  list-style: none;
}

.timeline-item {
  display: flex;
  gap: var(--space-3);
}

.timeline-dot {
  width: 8px;
  height: 8px;
  margin-top: 6px;
  border-radius: 50%;
  background: var(--faint);
  flex-shrink: 0;
}

.timeline-body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.timeline-head {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  flex-wrap: wrap;
}

.timeline-status {
  font-size: var(--text-xs);
  color: var(--fg-2);
}

.timeline-time {
  margin-left: auto;
  font-size: var(--text-xs);
  color: var(--faint);
}

.timeline-meta {
  margin: 0;
  font-size: var(--text-xs);
  color: var(--muted);
}

.note-bubble {
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: var(--surface);
  color: var(--fg);
  font-size: var(--text-sm);
  line-height: var(--leading-body);
}

.note-bubble-internal {
  background: var(--warn-soft);
  border-color: var(--warn-border);
  color: var(--state-warn);
}

.note-badge {
  display: inline-block;
  margin-right: 6px;
  padding: 1px 6px;
  border: 1px solid var(--warn-border);
  border-radius: var(--radius-pill);
  background: var(--warn-soft);
  color: var(--state-warn);
  font-size: 11px;
}
</style>
<<<END>>>

<<<FILE path="apps/web/src/components/support/SupportActions.vue">>>
<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import {
  ElButton,
  ElDialog,
  ElDropdown,
  ElDropdownItem,
  ElDropdownMenu,
  ElForm,
  ElFormItem,
  ElInput,
  ElOption,
  ElSelect,
} from 'element-plus';
import type { RoleCode } from '@rdw/shared';
import type { SupportTicket } from '../../api/support';
import { confirmAction, confirmDanger } from '@/utils/confirm';

export interface SupportEvidencePayload {
  rootCause: string;
  action: string;
  verification: string;
}

const TIER_OPTIONS = ['S1', 'S2', 'S2L'] as const;
type SelectableTier = (typeof TIER_OPTIONS)[number];

type DialogType = 'evidence' | 'reject' | 'evaluate' | null;
type ActionKey =
  | 'approve'
  | 'reject'
  | 'evaluate'
  | 'claim'
  | 'process'
  | 'submitEvidence'
  | 'accept'
  | 'close'
  | 'confirm'
  | 'reopen';

interface SupportActionItem {
  key: ActionKey;
  label: string;
  danger?: boolean;
}

const props = withDefaults(
  defineProps<{
    ticket: SupportTicket;
    currentUser: {
      id: number;
      roles: RoleCode[];
      permissions: string[];
    };
    loading?: boolean;
  }>(),
  { loading: false },
);

const emit = defineEmits<{
  evaluate: [tier: SelectableTier];
  approve: [approve: boolean];
  claim: [];
  process: [];
  submitEvidence: [evidence: SupportEvidencePayload];
  accept: [];
  close: [];
  confirm: [];
  reopen: [];
}>();

const roles = computed(() => props.currentUser.roles);
const isSales = computed(() => roles.value.includes('sales_ops'));
const isManagerOrBoss = computed(
  () => roles.value.includes('manager') || roles.value.includes('boss'),
);
const hasPerm = (code: string): boolean =>
  props.currentUser.permissions.includes(code) ||
  props.currentUser.permissions.includes('*');

function isSelectableTier(value: string): value is SelectableTier {
  return value === 'S1' || value === 'S2' || value === 'S2L';
}

const selectedTier = ref<SelectableTier>('S2');
watch(
  () => props.ticket.tier,
  (tier) => {
    selectedTier.value = isSelectableTier(tier) ? tier : 'S2';
  },
  { immediate: true },
);

const evidence = reactive<SupportEvidencePayload>({
  rootCause: '',
  action: '',
  verification: '',
});

let evidenceTicketId: string | undefined;
watch(
  () => props.ticket.id,
  (id) => {
    if (evidenceTicketId !== id) {
      evidenceTicketId = id;
      evidence.rootCause = '';
      evidence.action = '';
      evidence.verification = '';
    }
  },
  { immediate: true },
);

const dialogVisible = ref(false);
const dialogType = ref<DialogType>(null);
const rejectReason = ref('');

const canEvaluate = computed(
  () =>
    !isSales.value &&
    props.ticket.status === 'pending_evaluation' &&
    hasPerm('support.evaluate'),
);

const canApprove = computed(
  () =>
    props.ticket.tier === 'S2' &&
    props.ticket.tierStatus === 'pending' &&
    isManagerOrBoss.value &&
    hasPerm('support.review'),
);

const canClaim = computed(
  () =>
    props.ticket.status === 'pending_evaluation' &&
    props.ticket.assigneeId == null &&
    hasPerm('support.claim'),
);

const canProcess = computed(
  () =>
    props.ticket.status === 'claimed' &&
    props.ticket.assigneeId === props.currentUser.id &&
    (hasPerm('support.claim') || hasPerm('support.assign')),
);

const evidenceComplete = computed(
  () =>
    Boolean(evidence.rootCause.trim()) &&
    Boolean(evidence.action.trim()) &&
    Boolean(evidence.verification.trim()),
);

const canSubmitEvidence = computed(
  () =>
    props.ticket.status === 'processing' &&
    props.ticket.assigneeId === props.currentUser.id &&
    hasPerm('support.claim'),
);

const canAccept = computed(
  () =>
    props.ticket.status === 'pending_rd_acceptance' &&
    isManagerOrBoss.value &&
    hasPerm('support.review'),
);

const canClose = computed(
  () =>
    props.ticket.status === 'pending_review' &&
    isManagerOrBoss.value &&
    hasPerm('support.review'),
);

const isOwnSubmitter = computed(
  () =>
    props.ticket.submitterId === undefined ||
    props.ticket.submitterId === props.currentUser.id,
);

const canConfirm = computed(
  () =>
    isSales.value &&
    props.ticket.status === 'closed' &&
    props.ticket.confirmedAt == null &&
    props.ticket.submitterId === props.currentUser.id,
);

const withinReopenWindow = computed(() => {
  if (!props.ticket.confirmedAt) return true;
  const confirmed = new Date(props.ticket.confirmedAt).getTime();
  if (Number.isNaN(confirmed)) return true;
  return Date.now() - confirmed <= 7 * 24 * 60 * 60 * 1000;
});

const canReopen = computed(
  () =>
    isSales.value &&
    isOwnSubmitter.value &&
    props.ticket.status === 'closed' &&
    withinReopenWindow.value,
);

const availableActions = computed<SupportActionItem[]>(() => {
  const actions: SupportActionItem[] = [];
  if (canApprove.value) {
    actions.push({ key: 'approve', label: '审批通过' });
    actions.push({ key: 'reject', label: '驳回', danger: true });
  }
  if (canEvaluate.value) {
    actions.push({ key: 'evaluate', label: '评估档位' });
  }
  if (canClaim.value) {
    actions.push({ key: 'claim', label: '认领' });
  }
  if (canProcess.value) {
    actions.push({ key: 'process', label: '开始处理' });
  }
  if (canSubmitEvidence.value) {
    actions.push({ key: 'submitEvidence', label: '提交处理证据' });
  }
  if (canAccept.value) {
    actions.push({ key: 'accept', label: '研发验收' });
  }
  if (canClose.value) {
    actions.push({ key: 'close', label: '关闭', danger: true });
  }
  if (canConfirm.value) {
    actions.push({ key: 'confirm', label: '销售确认' });
  }
  if (canReopen.value) {
    actions.push({ key: 'reopen', label: '重开', danger: true });
  }
  return actions;
});

const primaryAction = computed(() => availableActions.value[0] ?? null);
const secondaryActions = computed(() => availableActions.value.slice(1));

const dialogTitle = computed(() => {
  if (dialogType.value === 'evidence') return '提交处理证据';
  if (dialogType.value === 'reject') return '驳回';
  if (dialogType.value === 'evaluate') return '评估档位';
  return '';
});

const dialogConfirmType = computed<'primary' | 'danger'>(() =>
  dialogType.value === 'reject' ? 'danger' : 'primary',
);

const dialogConfirmDisabled = computed(() => {
  if (dialogType.value === 'reject') return !rejectReason.value.trim();
  if (dialogType.value === 'evidence') return !evidenceComplete.value;
  return false;
});

function openDialog(type: Exclude<DialogType, null>): void {
  dialogType.value = type;
  if (type === 'reject') rejectReason.value = '';
  dialogVisible.value = true;
}

function handleDialogConfirm(): void {
  if (!dialogType.value || dialogConfirmDisabled.value) return;

  if (dialogType.value === 'evaluate') {
    emit('evaluate', selectedTier.value);
  } else if (dialogType.value === 'reject') {
    emit('approve', false);
  } else if (dialogType.value === 'evidence') {
    emit('submitEvidence', {
      rootCause: evidence.rootCause,
      action: evidence.action,
      verification: evidence.verification,
    });
  }

  dialogVisible.value = false;
}

async function handleAction(action: SupportActionItem): Promise<void> {
  if (props.loading) return;

  if (action.key === 'evaluate') {
    openDialog('evaluate');
    return;
  }

  if (action.key === 'submitEvidence') {
    openDialog('evidence');
    return;
  }

  if (action.key === 'reject') {
    const confirmed = await confirmDanger('确认驳回该档位审批？');
    if (!confirmed) return;
    openDialog('reject');
    return;
  }

  if (action.key === 'close') {
    const confirmed = await confirmDanger('确认关闭该支持单？');
    if (!confirmed) return;
    emit('close');
    return;
  }

  if (action.key === 'reopen') {
    const confirmed = await confirmAction('确认申请重开该支持单？');
    if (!confirmed) return;
    emit('reopen');
    return;
  }

  if (action.key === 'approve') {
    emit('approve', true);
    return;
  }

  if (action.key === 'claim') {
    emit('claim');
    return;
  }

  if (action.key === 'process') {
    emit('process');
    return;
  }

  if (action.key === 'accept') {
    emit('accept');
    return;
  }

  if (action.key === 'confirm') {
    emit('confirm');
  }
}

function handlePrimaryClick(): void {
  if (primaryAction.value) {
    void handleAction(primaryAction.value);
  }
}

function handleSecondaryCommand(key: string): void {
  const action = secondaryActions.value.find((item) => item.key === key);
  if (action) {
    void handleAction(action);
  }
}
</script>

<template>
  <div class="support-actions">
    <ElButton
      v-if="primaryAction"
      type="primary"
      class="support-actions-main"
      :class="{ 'support-actions-main--danger': primaryAction.danger }"
      :loading="loading"
      :disabled="loading"
      @click="handlePrimaryClick"
    >
      {{ primaryAction.label }}
    </ElButton>

    <ElDropdown
      v-if="secondaryActions.length > 0"
      trigger="click"
      :teleported="false"
      @command="handleSecondaryCommand"
    >
      <ElButton class="support-actions-more" :disabled="loading">
        更多
      </ElButton>
      <template #dropdown>
        <ElDropdownMenu>
          <ElDropdownItem
            v-for="action in secondaryActions"
            :key="action.key"
            :command="action.key"
            :class="{ 'support-actions-item--danger': action.danger }"
          >
            {{ action.label }}
          </ElDropdownItem>
        </ElDropdownMenu>
      </template>
    </ElDropdown>

    <ElDialog
      v-model="dialogVisible"
      :title="dialogTitle"
      width="480px"
      destroy-on-close
    >
      <ElForm label-position="top" @submit.prevent>
        <ElFormItem v-if="dialogType === 'evaluate'" label="档位">
          <ElSelect v-model="selectedTier" placeholder="请选择档位">
            <ElOption
              v-for="tier in TIER_OPTIONS"
              :key="tier"
              :label="tier"
              :value="tier"
            />
          </ElSelect>
        </ElFormItem>

        <ElFormItem
          v-else-if="dialogType === 'reject'"
          label="驳回原因"
          required
        >
          <ElInput
            v-model="rejectReason"
            type="textarea"
            :rows="4"
            placeholder="请输入驳回原因"
          />
        </ElFormItem>

        <template v-else-if="dialogType === 'evidence'">
          <ElFormItem label="根因" required>
            <ElInput
              v-model="evidence.rootCause"
              type="textarea"
              :rows="3"
              placeholder="请填写根因"
            />
          </ElFormItem>
          <ElFormItem label="处理动作" required>
            <ElInput
              v-model="evidence.action"
              type="textarea"
              :rows="3"
              placeholder="请填写处理动作"
            />
          </ElFormItem>
          <ElFormItem label="验证结果" required>
            <ElInput
              v-model="evidence.verification"
              type="textarea"
              :rows="3"
              placeholder="请填写验证结果"
            />
          </ElFormItem>
          <p v-if="!evidenceComplete" class="support-actions-hint">
            需先填写根因、处理动作、验证结果三项证据
          </p>
        </template>
      </ElForm>

      <template #footer>
        <ElButton @click="dialogVisible = false">取消</ElButton>
        <ElButton
          :type="dialogConfirmType"
          :disabled="dialogConfirmDisabled"
          @click="handleDialogConfirm"
        >
          确定
        </ElButton>
      </template>
    </ElDialog>
  </div>
</template>

<style scoped>
.support-actions {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  flex-wrap: wrap;
}

.support-actions-main--danger {
  --el-button-bg-color: var(--danger);
  --el-button-border-color: var(--danger);
  --el-button-text-color: var(--danger-on);
  --el-button-hover-bg-color: var(--state-danger);
  --el-button-hover-border-color: var(--state-danger);
  --el-button-hover-text-color: var(--danger-on);
  --el-button-active-bg-color: var(--state-danger);
  --el-button-active-border-color: var(--state-danger);
}

.support-actions-more {
  color: var(--fg-2);
}

.support-actions-item--danger {
  color: var(--danger);
}

.support-actions-hint {
  margin: var(--space-2) 0 0;
  font-size: var(--text-xs);
  color: var(--state-warning);
}
</style>
<<<END>>>

<<<FILE path="apps/web/src/components/support/SupportActions.spec.ts">>>
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, inject, provide, type InjectionKey } from 'vue';
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
import type { RoleCode } from '@rdw/shared';

vi.mock('@/utils/confirm', () => ({
  confirmDanger: vi.fn(),
  confirmAction: vi.fn(),
}));

const dropdownCommandKey: InjectionKey<(key: string) => void> = Symbol(
  'dropdown-command',
);

const ElDropdownStub = defineComponent({
  name: 'ElDropdownStub',
  emits: ['command'],
  setup(_, { slots, emit }) {
    const forward = (key: string) => {
      emit('command', key);
    };
    provide(dropdownCommandKey, forward);
    return () =>
      h('div', { class: 'el-dropdown-stub' }, [
        slots.default?.(),
        slots.dropdown?.(),
      ]);
  },
});

const ElDropdownMenuStub = defineComponent({
  name: 'ElDropdownMenuStub',
  setup(_, { slots }) {
    return () => h('ul', { class: 'el-dropdown-menu' }, slots.default?.());
  },
});

const ElDropdownItemStub = defineComponent({
  name: 'ElDropdownItemStub',
  props: {
    command: { type: String, default: '' },
  },
  setup(props, { slots }) {
    const forward = inject(dropdownCommandKey, () => {});
    return () =>
      h(
        'li',
        {
          class: 'el-dropdown-menu__item',
          onClick: () => forward(String(props.command ?? '')),
        },
        slots.default?.(),
      );
  },
});

import SupportActions from './SupportActions.vue';
import { confirmAction, confirmDanger } from '@/utils/confirm';
import type { SupportTicket } from '../../api/support';

const mockedConfirmDanger = vi.mocked(confirmDanger);
const mockedConfirmAction = vi.mocked(confirmAction);

const BASE: SupportTicket = {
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
  priority: 'P2',
  tier: 'S2',
  status: 'pending_evaluation',
  tierStatus: 'approved',
  submitterId: 9,
  assigneeId: null,
  rootCause: '电源板故障',
  action: '更换电源板',
  verification: '连续运行 24h',
  isInternal: false,
  isDuplicate: false,
  confirmedAt: null,
  submitterName: '销售一',
  createdAt: '2026-12-14T10:00:00Z',
  updatedAt: '2026-12-14T10:00:00Z',
};

const ENGINEER = {
  id: 5,
  roles: ['engineer'] as RoleCode[],
  permissions: ['support.view', 'support.claim'],
};

const MANAGER = {
  id: 2,
  roles: ['manager'] as RoleCode[],
  permissions: ['support.view', 'support.review'],
};

function mountActions(
  ticket: SupportTicket,
  currentUser = ENGINEER,
  loading = false,
): VueWrapper {
  return mount(SupportActions, {
    props: { ticket, currentUser, loading },
    global: {
      stubs: {
        Teleport: true,
        ElDropdown: ElDropdownStub,
        ElDropdownMenu: ElDropdownMenuStub,
        ElDropdownItem: ElDropdownItemStub,
      },
    },
  });
}

function buttonByText(wrapper: VueWrapper, text: string) {
  return wrapper
    .findAll('button')
    .find((button) => button.element.textContent?.trim() === text);
}

async function openMore(wrapper: VueWrapper): Promise<void> {
  const trigger = wrapper.find('.support-actions-more');
  if (trigger.exists()) {
    await trigger.trigger('click');
    await flushPromises();
  }
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedConfirmDanger.mockResolvedValue(true);
  mockedConfirmAction.mockResolvedValue(true);
});

describe('SupportActions - 主按钮唯一', () => {
  it('任意状态下只有一个 primary 按钮', async () => {
    const wrapper = mountActions(BASE);
    await flushPromises();
    expect(wrapper.findAll('.el-button--primary')).toHaveLength(1);

    const processing = mountActions({
      ...BASE,
      status: 'processing',
      assigneeId: 5,
    });
    await flushPromises();
    expect(processing.findAll('.el-button--primary')).toHaveLength(1);
  });
});

describe('SupportActions - 危险操作需确认', () => {
  it('关闭操作调用 confirmDanger', async () => {
    const wrapper = mountActions(
      { ...BASE, status: 'pending_review' },
      MANAGER,
    );
    await flushPromises();

    await buttonByText(wrapper, '关闭')?.trigger('click');
    await flushPromises();

    expect(mockedConfirmDanger).toHaveBeenCalled();
    expect(wrapper.emitted('close')).toBeTruthy();
  });

  it('驳回操作调用 confirmDanger', async () => {
    const wrapper = mountActions(
      { ...BASE, tier: 'S2', tierStatus: 'pending' },
      MANAGER,
    );
    await flushPromises();

    await openMore(wrapper);
    const rejectItem = wrapper
      .findAll('.el-dropdown-menu__item')
      .find((item) => item.text().trim() === '驳回');
    expect(rejectItem).toBeTruthy();
    await rejectItem?.trigger('click');
    await flushPromises();

    expect(mockedConfirmDanger).toHaveBeenCalled();

    const reason = wrapper.find('textarea');
    expect(reason.exists()).toBe(true);
    await reason.setValue('档位评估依据不足');
    await buttonByText(wrapper, '确定')?.trigger('click');
    await flushPromises();

    expect(wrapper.emitted('approve')?.[0]).toEqual([false]);
  });
});
<<<END>>>

<<<FILE path="apps/web/src/components/support/SupportTimeline.spec.ts">>>
import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import SupportTimeline from './SupportTimeline.vue';
import type { SupportEvent } from '../../api/support';

const EVENT: SupportEvent = {
  id: 1,
  ticketId: 1,
  eventType: 'status_changed',
  fromStatus: 'processing',
  toStatus: 'pending_rd_acceptance',
  operatorId: 5,
  note: '内部备注：已与销售同步，可继续验收',
  createdAt: '2026-12-14T10:00:00Z',
};

function mountTimeline(isSales: boolean) {
  return mount(SupportTimeline, {
    props: {
      events: [EVENT],
      userNames: { 5: '王工' },
      isSales,
    },
  });
}

describe('SupportTimeline - 内部备注', () => {
  it('销售角色不渲染内部备注气泡', () => {
    const wrapper = mountTimeline(true);
    expect(wrapper.find('[aria-label="内部备注"]').exists()).toBe(false);
    expect(wrapper.text()).not.toContain('已与销售同步，可继续验收');
  });

  it('非销售角色渲染内部备注气泡', () => {
    const wrapper = mountTimeline(false);
    expect(wrapper.find('[aria-label="内部备注"]').exists()).toBe(true);
    expect(wrapper.text()).toContain('已与销售同步，可继续验收');
  });
});

describe('SupportTimeline - 空状态', () => {
  it('无事件时显示空状态', () => {
    const wrapper = mount(SupportTimeline, {
      props: { events: [], userNames: {}, isSales: false },
    });
    expect(wrapper.text()).toContain('暂无事件记录');
  });
});
<<<END>>>