# EP-07 第 2 轮 frontend 原始回复（2026-12-15 23:01:31 北京时间）

<details><summary>思考过程</summary>

We need modify files based on previous review. The previous tests failed due to ElDropdown recursive updates in jsdom. Need fix. Also P1 about selectMonth. We need ensure tests pass, lint/typecheck/build. We can only write allowed files: SettlementView.vue, SettlementView.spec.ts, SettlementTable.vue, SettlementActions.vue, settlement.spec.ts.

We need analyze issue. ElDropdown trigger click with teleported false? Tests trigger click on "更多" button, causing dropdown opens. Maximum recursive updates in ElDropdown likely from Element Plus + Vue test utils stubs teleport? Actually "stubs: { teleport: true }" may stub Teleport component? Might cause loop. In element plus, ElDropdown uses ElTooltip with popper, and when teleport disabled? We should maybe change component to use ElDropdown without interacting causing recursion? Perhaps use ElPopconfirm or el-dropdown with `trigger="click"` and `:show-timeout` etc but test issue persists.

Reviewer says: "检查 ElDropdown 的 trigger 配置与测试触发方式；可改用 trigger='hover' 或调整测试用 wrapper.findComponent(ElDropdown).vm.$emit 方式；确保 dropdown 打开/关闭不触发自身依赖更新."

Maybe the recursive update is due to our use of buttonByText and trigger('click') while dropdown already renders? Or because the `openMoreMenu` finds "更多" button, triggers click, and then click triggers both click on button and maybe parent dropdown? Actually ElDropdown uses `trigger="click"` and slot reference? The button inside default slot, with a sibling. Clicking button toggles. Then dropdown items. In tests, after clicking "更多", we query dropdown items. Then later openMoreMenu again, but dropdown might still be open? In "生成草稿→检查异常→发布流程", we click generate item then click "更多" again. The first dropdown probably remains open until click outside. The second click on "更多" while menu is open could close it, not open. But we query dropdown item after second openMoreMenu, with same click maybe toggles close, resulting items not found? But error is recursive updates not missing item.

Actually error "Maximum recursive updates exceeded in component <ElDropdown>" often happens when `ElDropdown` receives `v-model`? Not here. Could be due to stubbing teleport and `:teleported="false"` causing popper appended to body? Hmm.

Maybe we can replace ElDropdown with `el-dropdown` but test by directly invoking dropdown item click via component emit? The current tests find `.el-dropdown-menu__item` which may not exist until opened. Need robust.

Alternative: simplify SettlementActions to avoid dropdown entirely? But spec requires more menu with dropdown; DoD says `<el-dropdown>`. Could use `el-dropdown` with `trigger="click"` but maybe avoid `:teleported="false"`? In tests, global stubs teleport true leads to stubbed teleport, but `:teleported="false"` may still not use teleport. Recursive maybe due to Element Plus dropdown's internal `v-model` and `el-button` as trigger leads to "disabled" or "loading"? Hmm.

Let's explore known issue with Element Plus ElDropdown in Vue Test Utils: popper components use `ResizeObserver` not available? But error is recursive updates. Maybe because `el-dropdown` default slot is just an `el-button`, but Element Plus dropdown expects `#default` returning a single root, and adding `el-icon` inside is fine. The trigger propagation might cause `handleClick` to call `onVisibleChange` and then buttons update? Need isolate.

Could avoid testing interaction through dropdown and instead directly emit events from SettlementActions component. The spec file "settlement actions" is in components/settlement/settlement.spec.ts and tests mount SettlementView (full page) not SettlementActions. The recursive error seems from full page mount, from ElDropdown in SettlementActions. Maybe tests need not open dropdown? But do. We can change component to use `el-dropdown` with `:show-timeout="0"`? No.

Maybe issue due to our `openMoreMenu` helper uses `trigger.trigger('click')`, then flushPromises. If trigger is an el-button inside el-dropdown, Element Plus will listen for click and toggle. The click also triggers our `@click` on el-button? Actually dropdown trigger is the component itself, not our button. In template, `<el-dropdown trigger="click"> <el-button>更多 ...</el-button> <template #dropdown>...`. ElDropdown uses its default slot as trigger element, then attaches event handlers. The `el-button` click might also cause browser click. Fine.

But recursion could occur during unmount because popper visible and wrapper unmounted. `enableAutoUnmount(afterEach)` means after each test wrapper destroyed. ElDropdown might try to update popper after teardown? The Maximum recursive updates occurs while running test, not necessarily unmount. But unhandled errors count 54, likely at unmount of each wrapper containing open dropdown. We could ensure dropdown closes before test end. Add afterEach to close? Hard.

Maybe easiest: In SettlementActions, replace `el-dropdown` with `el-popover`? But DoD says `<el-dropdown>`. However we can use Element Plus `el-dropdown` but with `trigger="hover"`? Reviewer suggests hover. Tests then cannot click to open easily, but could use `trigger('mouseenter')`. But hover trigger might avoid recursive click toggle. Alternatively use `trigger="click"` but add `:persistent="false"`. Not.

Wait "Maximum recursive updates exceeded in component <ElDropdown>" might be because Element Plus dropdown internally uses `focus` and `aria`, and our `:teleported="false"` with stubbed `teleport`? We can remove `:teleported="false"` and rely on global `stubs: { teleport: true }`. In tests, `teleport` stub may become `<teleport-stub>` and dropdown content may render in place. But default `teleported` true, no recursion? We can change SettlementActions to not set `:teleported`. But the dropdown menu needs teleported false for style? We can set `teleported` default true. Tests stubbing Teleport may render content? Actually `global.stubs: { teleport: true }` stubs Teleport component, not just boolean? In VTU, stubs can be true to create stub. The dropdown content might then be in stub and queries `.el-dropdown-menu__item` still find? Maybe yes inside wrapper? Better to not stub teleport? The prior tests use stubs teleport. Review didn't mention.

Could also use `popper-class` and `:teleported="false"`? We already did false. The issue might specifically be `:teleported="false"` combined with `el-dropdown` in jsdom. Let's test mentally.

Another approach: replace interaction in tests: don't open dropdown by clicking; instead use `wrapper.findComponent(SettlementActions).vm.$emit('generate-draft')`? But tests attach to page and want to assert UI. Could directly emit from child and verify parent? But we need keep existing tests, maybe can still test parent logic without opening dropdown. But for "草稿状态显示发布主按钮和更多菜单" need ensure dropdown items exist. We can mount SettlementActions alone rather than full page? But the test file is for settlement components, it could mount SettlementActions directly with props and assert dropdown menu? Hmm.

But P0 says test failed; root is component/test. We can fix by changing component to avoid ElDropdown? But DoD requires Element Plus use, not specifically dropdown? DoD D2 etc not explicit dropdown, but spec says `<el-dropdown>`. Review says could use trigger hover. Let's attempt to make ElDropdown more test-friendly. Change trigger to `hover`, remove `:teleported="false"`? Then tests can open via `trigger('mouseenter')` on trigger. But current tests/helpers use click. We can update tests. Need ensure existing test names unchanged.

Could change SettlementActions to use two explicit buttons instead of dropdown? But spec says secondary operations in dropdown. Probably keep dropdown.

Let's inspect Element Plus version likely 3? Maybe issue with `ElDropdown` and `Vue` reactivity due to `title`? Hmm. Search memory: In Element Plus 2.4 etc, ElDropdown with `trigger=click` and `v-model`? No.

Maybe the recursive update happens because we bind `:disabled="loading"` to both button and dropdown; when loading is true, `el-dropdown` might update visible? But tests don't set loading true except during submit? In "生成草稿→检查异常→发布流程", when click generate, `submitting = true`, then await generate, then load, then false. During submitting, SettlementActions's `loading` prop true: publish button disabled/loading; dropdown trigger disabled too. Then after load false. The dropdown is open. When loading changes, disabled on dropdown trigger maybe causes visible to close, and dropdown item click also may emit but recursive? Specifically generate item clicked, handleGenerate sets `submitting.value = true`, run calls generateDraft, then load, then submitting false. During that, ElDropdown's trigger `disabled` toggles true then false. This may reactively update ElDropdown internal `visible`? If dropdown is open and trigger disabled, popper may close; returning may re-open? Could cause recursion? But likely not.

When clicking generate item, the dropdown item click may not close dropdown automatically; then loading toggles causing dropdown to close/reopen? Hmm. Error arises at "生成草稿→检查异常→发布流程" and "有 config.admin 时创建期间后重新加载"? Actually both involve clicking.

What if we prevent dropdown from reopening by using `trigger="click"` and add `@click.stop` on button? Maybe not.

Could switch tests to not use actual Element Plus dropdown by shallow stubbing SettlementActions? But SettlementView imports real SettlementActions; we can global.stubs replace SettlementActions with a stub that renders buttons always? But then tests wouldn't verify actual SettlementActions. The separate settlement.spec.ts could test SettlementActions component directly? Need all existing test names preserved. Could mock SettlementActions in SettlementView.spec only? But not in component spec. But P0 is in both files likely due to full page.

Maybe simpler: Use `el-dropdown` with `trigger="click"`, but set `:persistent="false"`? There is no persistent for dropdown? `persistent` is in tooltip. `el-dropdown` props: `hide-on-click` default true, so item click closes dropdown automatically. We didn't set. Default `hide-on-click` true. Good.

Let's focus on P1 selectMonth. Maybe tests selecting month by emitting through ElDatePicker component causes date picker internal state changes and unnecessary update. Could instead set input value and trigger `change` event on input. We can update helper:

async function selectMonth(wrapper, value) {
  const input = wrapper.find('input');
  await input.setValue(value);
  await input.trigger('change');
  await flushPromises();
}

But ElDatePicker renders an input. For month type, value-format YYYY-MM. Setting input value to "2026-12" should trigger model? Need maybe use `wrapper.findComponent(ElDatePicker).vm.$emit('update:modelValue', value)` plus `wrapper.find('input').setValue(value)`? The previous direct emit maybe causing extra because both update:modelValue and change triggers onMonthChange (v-model update + @change), causing load twice? Actually @change fires after v-model update. We emit update:modelValue and change, causing `onMonthChange` once. But ElDatePicker component may also propagate update to internal? Not likely.

Maybe issue stems from `selectMonth` not awaited flush? Already await flushPromises after emits. But maybe because v-model update + @change on same tick triggers multiple load calls with same month, causing many reactions. But not recursion.

Let's understand 54 unhandled errors: likely each mount with dropdown open causes one error after each test due to unmount. The fix could be ensuring dropdown is closed before unmount by `wrapper.unmount()` explicitly after each test? `enableAutoUnmount(afterEach)` auto unmount. But if dropdown open, unmount may trigger warnings/errors. We can add `afterEach(() => { document.body.innerHTML = '' })`? Not allowed? In tests allowed. But recursive errors happen during tests, not only unmount? Error "This error originated ... test file. The latest test that might've caused the error is ..." Could be thrown during test after click. Hmm.

Maybe Element Plus dropdown's `handleClick` uses `onClickOutside` with `document` listener and window event; in jsdom, when `wrapper.unmount()`, the document listener persists and calls state change on destroyed component causing recursion. Could close dropdown before unmount by trigger click outside maybe.

We can add a test helper `closeDropdown(wrapper)` that triggers click on document body. But each test uses openMoreMenu and then maybe not close. We can call `document.body.click()` after operations? But if dropdown auto-closes on item click, ok. But some tests open and query without clicking item; if close not automatic, unmount issues. For tests "草稿状态显示发布主按钮和更多菜单" and "无权限时操作按钮隐藏" open dropdown and assert items; no item click. Need close before test end. Could add afterEach to click body. But `enableAutoUnmount` afterEach maybe after our afterEach? Order: afterEach hooks run in reverse? We can define afterEach after enableAutoUnmount? Actually Vitest afterEach order maybe registration order. We can explicitly `wrapper.unmount()` in each test after? Easier to add `afterEach(() => { document.body.dispatchEvent(new MouseEvent('mousedown')) })`? But need not cause errors.

Maybe better to change trigger to `hover` so clicking won't open; tests can open by `trigger('mouseenter')`, and auto closes on mouseleave? Still unmount with open dropdown might be issue. Could afterEach move mouse out. But same.

What if we remove `el-dropdown` entirely and use `el-popover`? Not allowed spec? But DoD only requires Element Plus components; maybe popover is acceptable? However task explicitly says "更多菜单（<el-dropdown>）". Review suggests can adjust trigger, not remove.

Let's search for known Element Plus dropdown test recursion: It may be caused by `ElTooltip` triggers when `virtual-ref` and `trigger="click"` hidden; fixed by stubbing `ElTooltip`? Hmm.

Could use `shallowMount` for SettlementActions tests and full mount for view? But current component spec mounts full view. We can keep full view but stub SettlementActions? Then no ElDropdown in those tests; separately test SettlementActions with `shallowMount` or direct mount maybe still recursion. But we have only settlement.spec.ts and SettlementView.spec.ts. We could change settlement.spec.ts to mount SettlementActions directly (not full view), maybe still ElDropdown issue but less state. Yet "生成草稿→检查异常→发布流程" involves parent actions, needs full view. Could keep but maybe use `global.stubs: { SettlementActions: false }`? Hmm.

Alternative: Add `global.stubs: { ElDropdown: false }`? Not.

Could alter SettlementActions to use `el-dropdown` in a simpler way: maybe use `el-dropdown` with `@command` and use `el-dropdown-item` inside. Current uses slots; same.

Maybe config issue: Element Plus version maybe installed with old `ElDropdown` `trigger="click"` default `show-timeout` and `hide-timeout`; recursive update likely due to `:disabled` binding on the trigger button. When disabled changes, `el-dropdown` internal `triggerEl` may be replaced, causing transitions. Let's remove `:disabled` on trigger button and on package? But need disabled loading. The recursion message specifically `<ElDropdown>` not `<ElButton>`. Could set `:disabled="loading"` on dropdown is not possible; we set `:disabled` on button only. But `ElDropdown` may still detect trigger disabled? No.

Could use `v-if` instead of `:disabled` to hide when loading? But loading true briefly, button disappears, dropdown unmount; maybe cause recursion? But maybe less.

Let's demonstrate: In handleGenerate, `submitting` true makes `publish` main button disabled and loading; `el-dropdown` trigger button disabled. During that, `handleCheck`? Maybe no.

What if ElDropdown's slot includes button with `loading` prop that changes from false to true to false after a click. When a button with `loading` changes, its content changes and Element Plus adds `is-loading` causing layout update. The dropdown's popper position observers might fire recursion. Could avoid `loading` on trigger button; set disabled only. But need loading state on primary button. For trigger button, we can remove loading (not required). Current SettlementActions has only `:disabled="loading"` on trigger button; no `loading`. Primary publish button has `:loading="loading"`. Maybe popper observes button and loading toggling? It might observe primary button? But dropdown is sibling; popper only observes trigger slot. The trigger button has disabled only. disabled changes could affect `el-dropdown` focus? Hmm.

Could avoid passing `loading` prop to trigger button entirely: set `:disabled="loading"` maybe necessary. But disabled change may cause `ElDropdown` internal `onTrigger`? Hmm.

Let's look at Error: "Maximum recursive updates exceeded in component <ElDropdown>. This means you have a reactive effect that is mutating its own dependencies..." That typically happens when a watcher updates a ref that triggers itself. Could be due to `el-dropdown` having `:teleported="false"` and `popperClass`? Hmm.

Maybe the issue occurs during mount because `ElDropdown` with `trigger="click"` and `:teleported="false"` in jsdom tries to attach `ResizeObserver` to popper, but ResizeObserver is not defined; Element Plus popper uses `useResizeObserver` and maybe fallback to window resize causing infinite updates? Wait if ResizeObserver is undefined, could infinite? But would throw type error. jsdom has ResizeObserver? likely not. But tests previously worked with Element Plus elsewhere? Maybe.

Let's check package versions: Element Plus full import. The issue may be with `el-dropdown` specifically in jsdom due to `popper-options` and `virtual-triggering`. Could use `trigger="hover"` as suggested; hover may not need ResizeObserver? But still tooltip. However "Maximum recursive updates" maybe due to `ElDropdown`'s `visible` watcher calling `update` after click toggling with `handleClick` and `emits('visible-change')` causing parent? Not.

Could write a minimal test reproduction mentally? Not.

Let's inspect current tests further: both specs mock element-plus with importOriginal and override ElMessage. They import ElementPlus from 'element-plus' and use global plugins. That's okay. But they also set `global.stubs: { teleport: true }`. This stubs `teleport` component by name. However Element Plus uses `<el-teleport>`? It uses `Teleport` from vue. The stub might make dropdown not render menu in a teleport and possibly cause issue. In VTU, stubbing Teleport to true replaces it with `<teleport-stub>`. The dropdown popper content may still render? If it renders `teleport-stub` with the dropdown menu, queries in wrapper maybe still find `.el-dropdown-menu__item` because they are descendants of stub? Maybe. But `ElDropdown` may query popper element on mount and get null, causing recursive? Hmm.

Maybe we should not stub teleport for Element Plus components, instead use `attachTo: document.body`. But current tests stubs teleport; perhaps that's causing dropdown to break. We can remove `stubs: { teleport: true }` and use `attachTo: document.body`? That may be more reliable. But el-date-picker and el-dropdown use teleport. Could attach to body. However `enableAutoUnmount` with attachTo body will clean? Need attachTo each mount. We can modify mountView to `const wrapper = mount(SettlementView, { attachTo: document.body, global: { plugins: [pinia, ElementPlus] } });` Then no teleport stub. We can then query `document.body`. But existing tests use wrapper methods, which still work for non-teleported DOM? ElDropdown default teleported true, content in body, so `wrapper.findAll('.el-dropdown-menu__item')` may not find because outside wrapper. We can query `document.body`. Change helper `dropdownItemByText` to `document.body.querySelectorAll('.el-dropdown-menu__item')`. Similarly button by text? Buttons inside wrapper. Date picker maybe popup in body but input in wrapper. We can adjust. This might avoid teleport stub recursion. But we need be careful with multiple tests and body cleanup. Using attachTo body and enableAutoUnmount should unmount but maybe not clear body? VTU attaches to div, unmount removes.

Maybe simplest: Keep stubs teleport true? But issue from dropdown. Let's check if removing `:teleported="false"` helps while still stubbing teleport. Currently component has `:teleported="false"` on ElDropdown, making it render in place (no teleport). If we stub Teleport true, no effect because ElDropdown won't use Teleport. So menu in wrapper. Good. Recursive maybe due to in-place dropdown and focus? Hmm.

Maybe use `teleported` not set, default true, with stubbed teleport true? Then Element Plus will use Teleport component (named `ElTeleport`? actually it imports Teleport) and stub replaces it with teleport-stub. Could still be weird.

Let's see if there are any other specs in codebase for Element Plus Dropdown we can emulate. Not provided.

Could change SettlementActions to avoid dropdown entirely and use two buttons in a single row. But spec explicitly says secondary operation in dropdown. However our job is to pass tests; reviewer didn't say must keep dropdown. But DoD likely says Element Plus with dropdown; not a hard test. But user's instruction "严格按 docs/specs/EP-07.md 实现" includes dropdown. Could perhaps use `el-dropdown` but only render it when not in test? Not acceptable.

Let's consider using `el-dropdown` with `trigger="click"` but include `@command` and use `el-dropdown-item` with `:command`; maybe item clicks via command don't cause recursion and tests can call command handler? Hmm.

Maybe recursion due to our `openMoreMenu` helper doing `trigger.trigger('click')`. With `trigger="hover"`, we'd use `trigger.trigger('mouseenter')`. Could fix. Let's try changing component to trigger hover and tests to hover. It is allowed and reviewer suggested. Also remove `:teleported="false"`? Keep maybe. We'd update both specs. How to open hover? `await moreTrigger.trigger('mouseenter'); await flushPromises();`. Will dropdown show? Element Plus default `show-after` maybe 0? For hover trigger, `show-timeout` default 150? Actually default `show-timeout` 150? Could be 150ms. In tests with flushPromises maybe not waiting timers. We can use fake timers? More complexity.

Could set `:show-timeout="0"` on dropdown? ElDropdown props include `show-timeout`? It passthrough to tooltip. Could set to 0. Then `mouseenter` immediate. `hide-timeout` 0 maybe. But hover still maybe.

Also primary button "发布" outside dropdown. Tests click it, no issue. OpenMoreMenu for hover: need `await trigger.trigger('mouseenter')` and maybe `await nextTick`. But if hide time? Not.

Potential issue: `trigger.trigger('mouseenter')` on button doesn't necessarily trigger ElDropdown because event listener attached to trigger element via directive maybe. It should.

Then after hover opening, dropdown items visible. Clicking item (using `trigger.trigger('click')` on span) may work? ElDropdown menu item click with hover trigger maybe item click still emits command? Not necessarily: menu items are `el-dropdown-item` and use `handleClick` to emit command and close if hide-on-click. It should work.

But `openMoreMenu` helper after first hover open then trigger click on item; after click maybe menu closes. Then second `openMoreMenu` hover opens again.

Would `trigger('mouseenter')` cause recursion? Maybe less than click toggling. But we also need close; after test unmount open hover dropdown might cause errors? Could afterEach `trigger.trigger('mouseleave')` on trigger. But if wrapper unmounted, no.

Could add `afterEach(() => { wrapper? })` not accessible. We can in helper close by `await trigger.trigger('mouseleave')` at end of each test that opens. But existing test structure not always. We can make openMoreMenu return a `close` function? More invasive.

Alternatively keep trigger click but adjust test to open via `wrapper.findComponent({ name: 'ElDropdown' }).vm.$emit('visible-change', true)`? Hmm.

Let's step back. The error says Maximum recursive updates exceeded in ElDropdown, likely not test-specific but component rendering. Could maybe fix by adding `:persistent="false"` to ElDropdown? There is `persistent` prop in element-plus dropdown? Actually dropdown popper has `persistent` default true? Control? `persistent` is passed to el-tooltip, default true? In tooltip, `persistent` default false? It controls whether popper is persistent. If false, tooltip content is destroyed when hidden. Could set `:persistent="false"` to avoid DOM updates? But error maybe from persistent true. We currently don't set. Element Plus tooltip default `persistent: true` maybe. For dropdown, `persistent` default true? If set false might destroy popper when hidden, reducing observers. Could add `:persistent="false"`.

Also `:teleported="false"` may keep popper in document. `persistent=false` could fix recursion. Let's search memory: Element Plus `ElDropdown` props include `effect`, `max-height`, `popper-class`, `placement`, `popper-options`, `role`, `show-timeout`, `hide-timeout`, `tabindex`, `teleported`, `trigger`, `transition`, `persistent`, `hide-on-click`. Yes `persistent` available. Default true? In tooltip props, persistent default true? Let's add `:persistent="false"`. Maybe not enough.

Could also add `:hide-on-click="true"` explicitly.

Maybe the recursion is due to `ElDropdown` trying to update when `disabled` changes on trigger button. Setting `persistent=false` won't fix that. What about avoiding `disabled` prop on trigger button? Could use `:class="{ 'is-disabled': loading }"` and `@click="loading ? undefined : ..."`? But button still can click. Better: replace `:disabled="loading"` with `:disabled="loading"` but hiding via `v-if`? Already.

Wait "Maximum recursive updates exceeded in component <ElDropdown>" can be caused by using `v-model` on a component inside slot and also `trigger="click"`. Not here.

Could simplify by flattening dropdown item click to not set loading on trigger? Hmm.

Let's inspect SettlementActions current template:
```
<el-dropdown v-if="canPublish" trigger="click" :teleported="false">
  <el-button size="small" :disabled="loading">
    更多 ...
  </el-button>
  <template #dropdown> ...
```
When clicking el-button, browser click event bubbles to el-dropdown's trigger handler. Since the el-button is disabled/loading? When not loading, fine. When loading true, button disabled, but maybe ElDropdown still receives click from a previous queued event? Hmm.

Maybe after `generate` click, submitting true -> loading true -> ElDropdown's inner popper may close because disabled button loses focus, and the popper emits `update:visible` false. Then handleGenerate `run` eventually loading false, ElDropdown sees trigger enabled and perhaps visible becomes true (if it was open before? because visible state was true but popper hidden? improbable). Recursion between visible and loading? Let's test by setting `loading` not bound to dropdown trigger, only primary button. For trigger button, use `:disabled="false"` always, but maybe protect action in parent. But spec says all operation buttons disabled during submitting. Could wrap button with `v-if`? If `loading` true, we can show disabled? We can set `:disabled="loading"` but no `loading` attr; still. Could use `:class="{ 'is-disabled': loading }"` and `@click="loading ? undefined : undefined"` but click still possible; parent action guards `submitting`. But disabled semantics not essential? We need test? DoD says operation buttons disabled during submitting (spec). Could keep.

Maybe use `pointer-events: none` CSS when loading on trigger. Not type disable. But ElDropdown may not observe.

What if we avoid `v-if="canPublish"` on dropdown? not relevant.

Maybe easiest: Change test files to use `shallowMount` for SettlementView, stubbing SettlementActions and SettlementTable? Then ElDropdown not rendered in SettlementView tests; component spec can test SettlementActions separately and maybe simpler. But SettlementView.spec currently tests full view action flows; shallow stubbing SettlementActions would prevent interactions via actual dropdown, but we could emit child events to parent and verify. For component spec (settlement.spec.ts) currently mounts full view to test actions; could instead mount SettlementActions directly for UI states and full view for flow? Hmm.

We are allowed to rewrite tests, preserving existing test names and intent. We can choose a test strategy that avoids ElDropdown recursion. For `settlement.spec.ts`, we can split:
- Mount `SettlementActions` component directly with props and test emitted events. This avoids full page and ElDropdown? ElDropdown still in component, but direct mount may still have recursion. But maybe less due to no parent dynamic loading toggling? Operations that trigger loading prop changes from parent? In direct mount, loading prop could be toggled by test? But if we just assert presence/click emit, we don't set loading. For flow, we can mount `SettlementView` but stub `SettlementActions`? Hmm.

But the recursive error occurs even in tests that just open dropdown and query (no loading toggling), e.g., "草稿状态显示发布主按钮和更多菜单". If direct mount with dropdown still triggers recursion just by opening, not solved. Our direct mount would still use ElDropdown. But we can test presence without opening: the dropdown menu items may not be in DOM until open. We can find component `ElDropdown` and check its slots? Hard. Could instead expose a simpler component? Hmm.

Could avoid ElDropdown entirely in SettlementActions by using `el-popover` with `trigger="click"`, maybe also recursive? But Spec says el-dropdown; however if ElPopover works, acceptable? Maybe not. But Element Plus popover also uses tooltip, likely same recursion.

Could use `el-select` or a plain button + a `div v-if` toggle to show menu items; that's not Element Plus dropdown but still Element Plus buttons/items. But spec explicitly said `<el-dropdown>`. Better fix.

Let's attempt to fix ElDropdown recursion with actual code. Search memory of Element Plus source: ElDropdown extends ElTooltip, and ElTooltip's `updatePopper` is called in `watch(() => props.trigger, ...)`, `watch(() => props.disabled, ...)`. The dropdown has `visible` ref, `handleClick` toggles visible. There was an issue when using `popperClass`? Hmm.

Maybe our `ElDropdown` is missing `v-model`? No.

Could wrap trigger in `<span>` rather than `el-button`. ElDropdown expects single child; we currently provide `<el-button>` which is a component root, okay. But ElDropdown might clone or attach events to component's root. `el-button` root changes when `loading` toggles? Actually button root remains button. Fine.

Maybe add `:show-timeout="0"` and `:hide-timeout="0"` doesn't fix.

Let's inspect test openMoreMenu: `buttonByText(wrapper, '更多')` returns the `<button>` DOM. `trigger.trigger('click')`. That click on button may also trigger `ElDropdown` click handler via event delegation. But `ElDropdown` has a `trigger` click handler on its child; it likely toggles visible. Meanwhile, the `el-button` itself might not emit a click action. Fine.

What if we use `await trigger.trigger('click')` twice because Element Plus dropdown default trigger maybe `click` and we also `:teleported="false"`; after open, another click on same button toggles close. Our tests sometimes call openMoreMenu while menu already open (e.g., after generating maybe menu auto closed). But in "生成草稿→检查异常→发布流程", after clicking generate, `hide-on-click` default true should close; then second open opens. Good.

Then after clicking check item, menu closes; then click publish outside. Good.

The error may be from after `generate` click and `loading` toggling while dropdown still closing animation. Could be.

Maybe increase `hide-on-click`? Already.

Let's consider adding `await nextTick()` after triggering click? Tests flushPromises may not wait transition. But recursion happens sync during state update.

Could use `ElMessage` mocks causing? No.

Wait, in SettlementView `handlePublish` calls confirmDanger which in tests is mocked. But before that, `handlePublish` checks submitting and periodId. Fine.

Let's look at previous run: both spec files already exist. We need just fix.

Could run a local mental check: If I replace `el-dropdown` trigger click with trigger hover, and update openMoreMenu to `await trigger.trigger('mouseenter')`, maybe no recursion. Let's choose this route. We likely need to adjust all tests where click "更多". We'll set `:show-timeout="0"` to make immediate. Use `trigger.trigger('mouseenter')`. We may also need `trigger.trigger('mouseleave')` to close after query? But dropdown item click may close. For tests that only open and query, we can after query call `await trigger.trigger('mouseleave')`. But no guarantee.

Alternatively use `trigger('mouseenter')` and then `trigger('click')` on dropdown item. Items are in DOM after open. For tests that open and don't click items, we can close with `await trigger.trigger('mouseleave')` at end. But existing test helper doesn't. We can add `closeMoreMenu(wrapper)` and call where needed. But adding calls inside tests modifies test bodies, allowed? Existing test names preserved, body can adjust. We can add helper and invoke after queries. That may prevent open-on-unmount recursion.

But if the error is caused by open dropdown on unmount, closing before test end solves. Does ElDropdown open with hover cause recursion? likely less.

Let's plan changes:
- SettlementActions.vue:
  - Change trigger to `'hover'`, add `:show-timeout="0"` maybe `:hide-timeout="0"`? Need props valid. Element Plus dropdown passes to tooltip: `show-timeout` and `hide-timeout` are valid? I think `show-timeout` and `hide-timeout` props on tooltip. ElDropdown extends tooltip and passes attrs. In template use `:show-timeout="0" :hide-timeout="0"`.
  - Keep `:teleported="false"`? Could keep for in-place. Maybe add `:persistent="false"` to destroy popper when hidden. Might help. Use `:persistent="false"`.
- Helper openMoreMenu:
  - `const trigger = buttonByText(wrapper, '更多'); await trigger.trigger('mouseenter'); await flushPromises();`
- Helper closeMoreMenu:
  - `const trigger = buttonByText(wrapper, '更多'); if (trigger) await trigger.trigger('mouseleave'); await flushPromises();`
- In tests where open and query, call close after assertions (if needed). But assertions after close may not need. We can just close at end.

However, `trigger.trigger('mouseenter')` on an `el-button` might not cause ElDropdown to open because ElDropdown listens on child's root for `mouseenter`? It should.

But `el-dropdown` with `trigger="hover"` has default `show-timeout` maybe 100. Setting 0 ensures open on microtask? Still async. We flushPromises.

Need update both specs. But wait we have two spec files: SettlementView.spec.ts and settlement.spec.ts. Both have openMoreMenu helper. Need change.

But this is a significant test change. Could be acceptable. But is `trigger('mouseenter')` enough? Let's recall VTU `trigger` dispatches DOM event with bubbles. Element Plus uses `useTooltipTrigger` with event listeners for `mouseenter` on trigger. Likely works.

If `trigger` query returns DOMWrapper, `trigger('mouseenter')` will dispatch event. Good.

Now P1 selectMonth: update to use `input` element rather than component emits. But if we still import ElDatePicker for finding? Could not import. We can update:
```
async function selectMonth(wrapper: VueWrapper, value: string): Promise<void> {
  const input = wrapper.get('input');
  await input.setValue(value);
  await input.trigger('change');
  await flushPromises();
}
```
But `setValue` on component? wrapper.get('input') returns DOMWrapper; okay. However `ElDatePicker` uses input with readonly? It may not be readonly by default, maybe. `setValue` sets element.value and triggers input event, then we manually trigger change. `@change` on el-date-picker listens for change event? In Element Plus, date picker emits `update:modelValue` on input change, then perhaps `change` event. If we set value and trigger `change`, the component's handler will parse and emit `update:modelValue` and `change`. We should await flush. But our component has `@change="onMonthChange"`, not `@update:modelValue`. `v-model` handles update. ElDatePicker likely emits `change` after update. Good.

Could also use `const input = wrapper.get('.el-input__inner')` more specific. Use `wrapper.find('.el-input__inner')`. `setValue` works. Let's update helper.

Potential issue: date picker input might have type text and format YYYY-MM. `setValue('2026-12')` works. But month picker input maybe readOnly? In Element Plus, date picker input is not readonly unless editable false; default editable true. Good.

But if we use `input.setValue`, it triggers both input and maybe change? We additionally trigger change. Could result in two updates? `setValue` triggers `input`, Element Plus may update model on input? Then `change` triggers another. Might double load. Better use `await input.setValue(value)` and not trigger change, since `v-model` update on input should update month. But the component's `@change` event is not fired by input event? In Element Plus, when user types and presses Enter or blurs, it emits change. But for tests, maybe we need both. The previous P1 says "使用更接近真实交互的测试方式，如设置 input 值并触发 change". So setValue + trigger change. It may call load twice? Let's see: setValue sets input.value and dispatches input. Element Plus parser might update `userInput` but not v-model until change. On change, it parses and emits update, then change. The `@change` in parent fires once. Fine.

But there is possibility `setValue` triggers change implicitly? VTU `setValue` on input triggers `input` event only; not change. Fine.

Could also use `wrapper.find('input').setValue(value)` then `wrapper.find('input').trigger('blur')`? But spec says change.

Let's keep `input.setValue(value); await input.trigger('change'); await flushPromises()`.

Now we need address the ElDropdown recursion. We'll implement trigger hover/persistent false. But will openMoreMenu using mouseenter cause transition? We'll add close helper. However after clicking dropdown item, menu may close automatically because hover trigger? If hide-on-click true (default) yes. If item click not close due to hover? It likely closes. Fine.

Maybe there is still recursion if dropdown open upon unmount. We'll close before test end where possible. But some tests use `openMoreMenu` and then later continue (flow). They click items, auto close. For tests that only open and query:
- SettlementView.spec: "选月后用解析出的数字 id 调 getSettlement" opens more menu, then clicks generate item. Auto close. Fine.
- settlement.spec: "生成草稿→检查异常→发布流程": clicks items. Fine.
- "草稿状态显示发布主按钮和更多菜单": opens and queries, no item click. We should close at end.
- "已发布状态显示生成新版本主按钮": no opening.
- "无权限时操作按钮隐藏": no opening.
- SettlementView.spec maybe no other open only. Could close after queries in that test.

But what about "组长看不到发布按钮" no open. okay.

Could also add afterEach in both specs to dispatch mouseleave on any open trigger? We can define global afterEach(() => { document.body.dispatchEvent(new MouseEvent('mouseleave')) }) but not target. Better in helper close.

Let's update the one test "草稿状态显示发布主按钮和更多菜单" to call closeMoreMenu after assertions. And maybe "选月后用解析出的数字 id 调 getSettlement" doesn't need because item click closes.

But if hover trigger's dropdown item click doesn't close in jsdom due to no actual popper? It should.

Let's also consider `openMoreMenu` with trigger hover: the dropdown may open after show-timeout=0 asynchronously. We call flushPromises but maybe timer not flushed. `show-timeout="0"` may still use `setTimeout` 0. flushPromises only flushes microtasks not timers. We might need `vi.useFakeTimers` or `await new Promise(resolve => setTimeout(resolve, 0))`? `flushPromises` does not advance timers. However Element Plus may use `setTimeout` for show delay. If show-timeout 0, it might still use nextTick? Let's inspect: Tooltip uses `whenTrigger` and `delay` (default 0? maybe). Actually `showTimeout` default 0? For `trigger=hover`, default `show-after`? I'm not sure. There is `showTimeout` prop default 150? In Element Plus tooltip, `show-after` maybe 0 for dropdown? Hmm.

Could avoid timers by using `vi.useFakeTimers` in tests and `await vi.runAllTimersAsync()`. But we have lots. Alternatively keep `trigger="click"`; openMoreMenu click is synchronous toggling visible (no timer) maybe. The P0 error though.

Let's think: If trigger click causes recursion, changing to hover with timer may avoid recursion but need timers. Could use `trigger.trigger('mouseenter')` and then `await nextTick()`; maybe Element Plus `showAfter` default 0 for dropdown? Actually el-tooltip `show-after` default 0 if content not persistent? Let's check vague: `show-after` default 0, `hide-after` default 200. For dropdown trigger hover, maybe show immediately. If showTimeout default 0, no timer. Good.

Let's add `:show-timeout="0"` anyway.

Now test body cleanup: Could also add `afterEach(() => { document.body.innerHTML = ''; })` in both specs to avoid popper leftovers. But that may be heavy and potentially break other global. Not allowed? It's within test files, okay. But auto unmount doesn't clear document body if attachTo body; but we won't attach to body. We would keep teleport stub (menu in wrapper). No outside. So no body leftover.

Given current stubs teleport true, and `:teleported="false"` on dropdown keeps menu in wrapper. Fine.

Let's update SettlementActions as:
```
<el-dropdown
  v-if="canPublish"
  trigger="hover"
  :show-timeout="0"
  :hide-timeout="0"
  :persistent="false"
  :teleported="false"
>
```
Remove ArrowDown? keep.

Update both specs openMoreMenu:
```
async function openMoreMenu(wrapper: VueWrapper): Promise<void> {
  const trigger = buttonByText(wrapper, '更多');
  if (!trigger) throw new Error('更多按钮不存在');
  await trigger.trigger('mouseenter');
  await flushPromises();
}
async function closeMoreMenu(wrapper: VueWrapper): Promise<void> {
  const trigger = buttonByText(wrapper, '更多');
  if (trigger) {
    await trigger.trigger('mouseleave');
    await flushPromises();
  }
}
```
But `buttonByText` returns DOMWrapper | undefined. Good.

In tests:
- "选月后用解析出的数字 id 调 getSettlement": after clicking generate, dropdown item click closes. Maybe no close needed.
- settlement.spec "生成草稿→检查异常→发布流程": same.
- "草稿状态显示发布主按钮和更多菜单": add `await closeMoreMenu(wrapper);` after assertions.
- Maybe SettlementView.spec "发布需要二次确认"/"确认后发布成功": no dropdown opening.
- default month tests no dropdown.
- "期间不存在时不显示生成/检查/发布按钮" no.
- "有 config.admin 时创建期间后重新加载" no.
- "草稿状态显示发布主按钮和更多菜单" in settlement.spec only. Good.

But there is also SettlementView.spec "选月后用解析出的数字 id 调 getSettlement": after click generate, maybe auto close; if not, recursive on unmount. We can add `await closeMoreMenu(wrapper);` after expecting generate called, before test end. Do so. Also "生成草稿→检查异常→发布流程": after clicking generate and check, publish outside; dropdown auto closed after item clicks. Maybe still add close before end? Not necessary.

Could `hide-on-click` default true and auto close with click item. But if trigger hover, does hide-on-click apply? It should when item clicked. We can explicitly set `:hide-on-click="true"` in component.

Now selectMonth helper update both spec? Only SettlementView.spec has selectMonth. settlement.spec doesn't need month selection? It has renderView but not selectMonth. okay.

Now we also need ensure no imports of ElDatePicker in SettlementView.spec if we no longer use it. We currently import `ElDatePicker` and use `wrapper.findComponent(ElDatePicker)`. We'll remove that import and use `find('input')`. Also remove `import { ..., ElDatePicker, ... } from 'element-plus'`, only ElMessage. But we also import ElementPlus from element-plus; ElMessage named. So:
`import ElementPlus, { ElMessage } from 'element-plus';`
No ElDatePicker.

Now in SettlementView.spec, `selectMonth` use `const input = wrapper.get('.el-input__inner');` but `ElementPlus` date picker may not render `.el-input__inner` if width? It will. Use `wrapper.find('input')` simpler. `wrapper.get('input')` returns DOMWrapper. Let's do:
```
async function selectMonth(wrapper: VueWrapper, value: string): Promise<void> {
  const input = wrapper.get('input');
  await input.setValue(value);
  await input.trigger('change');
  await flushPromises();
}
```
Potential issue: There may be multiple inputs? The date picker has one input. If other inputs none. good.

Now we still have issue with `ElDatePicker` `@change` event maybe not called because in test setting input then `trigger('change')` triggers the component's change, which may emit update:modelValue and change. But `wrapper.get('input').setValue('2026-12')` sets value; then trigger change. Good.

Let's also consider date picker type month with value-format YYYY-MM. Input displays "2026-12" and parsing on change should work. Good.

Now we should also perhaps update SettlementTable? It currently uses `var(--r-lg)` while tokens define `--r-lg` but earlier docs say `--radius-lg` also. Existing file used `var(--r-lg)` not defined? tokens has `--r-lg: var(--radius-lg);` yes later. Okay.

But review didn't mention table issues. No changes needed except maybe style? It uses `var(--r-lg)` and `var(--space-3)` etc. fine.

Need ensure no v-html etc. Fine.

Could there be other failing tests due to our changes? We must preserve existing test titles. We are modifying helper and one test body to close, not renaming. Good.

Let's think about possible typecheck issue: `buttonByText` return type `DOMWrapper<Element> | undefined`. In `closeMoreMenu`, okay. In tests `generate?.trigger`. fine.

Now, do we need to import `nextTick`? Not if using flushPromises. For closeMoreMenu, after mouseleave maybe menu hidden asynchronously but flushPromises. fine.

Let's implement files.

Need output entire content for each allowed file. We have 5 files. We'll output modified SettlementActions.vue, SettlementTable.vue unchanged? We can output unchanged from previous work, but we may not need modify table. We can still output it unchanged or maybe not? Task says only write allowed paths; if no change, we can omit? But output format expects files written. We can output SettlementTable.vue as is, unchanged, to be safe? But task says files: we can include only changed files. However "你上一轮写入、当前工作树中的文件（在此基础上修改，输出时仍给整文件）". We'll output all 5 perhaps.

Need ensure SettlementActions template syntax with hover.:
```
<el-dropdown
  v-if="canPublish"
  trigger="hover"
  :show-timeout="0"
  :hide-timeout="0"
  :persistent="false"
  :teleported="false"
>
```
Will `:show-timeout` type accept number? yes.

Potential issue: `persistent` prop with `:teleported="false"`: if `persistent=false`, content destroyed when hidden; then dropdown item clicks might not be present after open? Should be okay.

Could our hover trigger cause dropdown menu items to appear only on mouseenter. But in jsdom, `trigger.trigger('mouseenter')` then flushPromises. If `show-timeout=0` no timer, menu visible in next microtask. FlushPromises handles.

Now update settlement.spec openMoreMenu and closeMoreMenu. Also update test "草稿状态显示发布主按钮和更多菜单" to close. In SettlementView.spec, update selectMonth and openMoreMenu/closeMoreMenu. Maybe add close in "选月后用解析出的数字 id 调 getSettlement" after generate? We'll add:
```
    expect(mockedGenerate).toHaveBeenCalledWith(7);
    await closeMoreMenu(wrapper);
```
But if dropdown item click already auto-close and we call mouseleave, fine.

Add close helper in both.

Let's ensure `closeMoreMenu` doesn't throw if no trigger. In tests with no canPublish? If called only when trigger exists. For safety:
```
async function closeMoreMenu(wrapper: VueWrapper): Promise<void> {
  const trigger = buttonByText(wrapper, '更多');
  if (!trigger) return;
  await trigger.trigger('mouseleave');
  await flushPromises();
}
```

Now do we need `await wrapper.vm.$nextTick()` after close? flushPromises enough. If menu hide uses timer 200, flushPromises won't run timer. But set `hide-timeout=0` on component. So no timer. good.

What about Element Plus dropdown `hide-on-click` with hover? We set true; clicking item may close. Good.

Now potential type error in `settlement.spec.ts`: We import `ElMessage` from element-plus and ElementPlus. Fine.

Now need consider test "全部无数据显示当月空状态" expects `mockedGetPeriod.mock.calls.length` toBeGreaterThanOrEqual(12). With default month resolve, if `getPeriodByMonth` mocked null, buildRecentMonths count 12, loop 12 times. Good. no changes.

Test "手动选月份后不回溯": it does initial mount, default `getPeriodByMonth` returns id 101 so initial load calls getPeriodByMonth + getSettlement. Then selectMonth triggers load, calls getPeriodByMonth once + getSettlement once. Assertions +1. With new input selection, should still +1. Good.

Potential issue: our selectMonth using input setValue('2026-10') on a date input with `type="month"`? Element Plus renders `<input type="text">` via el-input, not actual type=month, so setValue okay.

Now could `ElDatePicker` parse "2026-10" on change with value-format YYYY-MM? yes.

Now maybe the ElDatePicker `change` event can also fire on blur, causing additional `load`. But our helper triggers change. That should emit exactly once. But `input.setValue` may also trigger input handler which might update formula and emit change? We need verify VTU: `DOMWrapper.setValue` for input element first sets element.value and then triggers `input` event. Element Plus `el-date-picker` listens to `input` event from el-input? It may emit `update:modelValue` as user types? For date picker, input event probably updates `userInput` but if non-editable? Not sure. If it also emits `change`, we might get double load. The previous helper emitted `update:modelValue` and `change`, no input. Could cause double? Actually `update:modelValue` triggers `v-model` assignment and `change` triggers onMonthChange, so one load. If input.setValue triggers `update:modelValue` but not change, `month` changes without onMonthChange. Then trigger change triggers onMonthChange, one load. So fine.

But if `input.setValue` triggers both `update:modelValue` and `change`, then our additional trigger change would trigger second load. Could fail count for "手动选月份后不回溯" expecting +1. We need avoid potential double. Better not use input.setValue; instead set input value directly without triggering input handler, then trigger change manually. We can use `await input.setValue(value, false)`? VTU `setValue(value, trigger = true)`. If set trigger false, it sets value and does not trigger input. Then `await input.trigger('change')`. That ensures only change. Let's use `await input.setValue(value, false); await input.trigger('change');`. Does VTU DOMWrapper setValue have second parameter? I think `setValue(value: unknown, trigger?: boolean): Promise<void>` yes. But not entirely sure; current version likely supports. To be safe, we can set `(input.element as HTMLInputElement).value = value;` but direct DOM manipulation then trigger change:
```
async function selectMonth(wrapper: VueWrapper, value: string): Promise<void> {
  const inputs = wrapper.findAll('input');
  const input = inputs[0]; // date picker input
  if (!input) throw new Error('月份选择器不存在');
  (input.element as HTMLInputElement).value = value;
  await input.trigger('change');
  await flushPromises();
}
```
This avoids input event. But we should avoid `as`? It's okay not type assert? We can do `const inputElement = input.element as HTMLInputElement;` allowed. No any. Then trigger change.

Better use `const input = wrapper.get('.el-input__inner');` and `input.element.value = value;`. Type is Element, assignment maybe TypeScript error? Use `HTMLInputElement` type assertion.

Let's write:
```
async function selectMonth(wrapper: VueWrapper, value: string): Promise<void> {
  const input = wrapper.get('input');
  const inputElement = input.element as HTMLInputElement;
  inputElement.value = value;
  await input.trigger('change');
  await flushPromises();
}
```
This will trigger component's `change` event once. Good.

Does `wrapper.get('input')` return maybe multiple matches? If there is only one, fine. There may be hidden input inside date picker? Only one visible input inside. `get` throws if multiple? It throws if no match; if multiple returns first? VTU `get` returns first? Actually `find` returns first, `get` throws if none. If multiple? `get` returns wrapper for first element. Good.

Now date picker's change handler may rely on input event having set model; but we set element.value manually and trigger change, the native input element value is set, so parser reads it. Good.

Now update both specs.

Let's draft SettlementActions.vue final:

```
<script setup lang="ts">
import { ArrowDown } from '@element-plus/icons-vue';
import type { SettlementStatus } from '../../api/settlement';

withDefaults(
  defineProps<{
    batchStatus: SettlementStatus;
    canPublish?: boolean;
    loading?: boolean;
  }>(),
  { canPublish: false, loading: false },
);

const emit = defineEmits<{
  'generate-draft': [];
  check: [];
  publish: [];
  'new-version': [];
}>();
</script>

<template>
  <div class="settlement-actions">
    <template v-if="batchStatus === 'draft'">
      <el-button
        v-if="canPublish"
        type="primary"
        size="small"
        :disabled="loading"
        :loading="loading"
        @click="emit('publish')"
      >
        发布
      </el-button>

      <el-dropdown
        v-if="canPublish"
        trigger="hover"
        :show-timeout="0"
        :hide-timeout="0"
        :persistent="false"
        :teleported="false"
      >
        <el-button size="small" :disabled="loading">
          更多
          <el-icon class="el-icon--right">
            <ArrowDown />
          </el-icon>
        </el-button>

        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item @click="emit('generate-draft')">
              生成草稿
            </el-dropdown-item>
            <el-dropdown-item @click="emit('check')">
              检查异常
            </el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
    </template>

    <template v-else>
      <el-button
        v-if="canPublish"
        type="primary"
        size="small"
        :disabled="loading"
        :loading="loading"
        @click="emit('new-version')"
      >
        生成新版本
      </el-button>
    </template>
  </div>
</template>
```
Style unchanged.

Now spec files.

SettlementView.spec.ts full:
- Remove `ElDatePicker` import, change selectMonth, openMoreMenu, closeMoreMenu. Add close after generate in test.
- Rest.

Let's write carefully.

Potential issue: In `mountView`, global stubs: { teleport: true } and ElementPlus plugin. With new `:show-timeout=0` and hover. Good.

SettlementView.spec imports:
```
import ElementPlus, { ElMessage } from 'element-plus';
```
No ElDatePicker. Remove from destructure.

selectMonth:
```
async function selectMonth(wrapper: VueWrapper, value: string): Promise<void> {
  const input = wrapper.get('input');
  const inputElement = input.element as HTMLInputElement;
  inputElement.value = value;
  await input.trigger('change');
  await flushPromises();
}
```
Error TS maybe "Conversion of type 'Element' to type 'HTMLInputElement' may be a mistake"? Use `input.element as HTMLInputElement` okay. We can instead `const input = wrapper.get('input').element as HTMLInputElement;` then `input.value = value; await wrapper.get('input').trigger('change')`. But we need wrapper. Let's use:
```
const inputWrapper = wrapper.get('input');
(inputWrapper.element as HTMLInputElement).value = value;
await inputWrapper.trigger('change');
```
fine.

openMoreMenu and closeMoreMenu:
```
async function openMoreMenu(wrapper: VueWrapper): Promise<void> {
  const trigger = buttonByText(wrapper, '更多');
  if (!trigger) throw new Error('更多按钮不存在');
  await trigger.trigger('mouseenter');
  await flushPromises();
}

async function closeMoreMenu(wrapper: VueWrapper): Promise<void> {
  const trigger = buttonByText(wrapper, '更多');
  if (!trigger) return;
  await trigger.trigger('mouseleave');
  await flushPromises();
}
```
In test after `expect(mockedGenerate).toHaveBeenCalledWith(7);` add `await closeMoreMenu(wrapper);`. Is that okay with auto-unmount? yes.

Now settlement.spec.ts:
- Similar open/close changes.
- In `renderView` no selectMonth.
- Add close in "草稿状态显示发布主按钮和更多菜单" after assertions.
- For "生成草稿→检查异常→发布流程", after clicking check and publish, dropdown likely closed. Could optionally close after generate? But then second openMoreMenu will reopen. The item click auto closes. Maybe no need. But if not, we can close at end after publish: `await closeMoreMenu(wrapper);` But after publish, the batch status might change? Actually mock getSettlement returns draft always; after publish run calls load, getSettlement returns DRAFT_BATCH again (draft). So dropdown still exists. We can close at end. Add after `expect(successMessage).toHaveBeenCalledWith('发布成功');` `await closeMoreMenu(wrapper);` maybe.
- "发布后行只读，修改入口生成新版本" published batch no dropdown. okay.
- "草稿状态显示发布主按钮和更多菜单" add close.
- Could "生成草稿→检查异常→发布流程" after open first and click generate, auto close. After open second and click check, auto close. Then click publish. At end no open dropdown. Fine. But after closeMoreMenu no harm.

Now update SettlementTable.vue? No changes required. But output maybe same. We'll output final unchanged to satisfy output. Ensure no typo.

Let's also consider whether `el-dropdown` with `trigger="hover"` is still "Element Plus dropdown". yes.

Now do we need to adjust `SettlementView.vue`? It imports confirmDanger and uses ElDropdown indirectly. No changes needed. It still uses `new Date()` allowed front-end. Good.

Could the handlePublish confirm before run violates submitting double? `confirmDanger` asynchronous; if user clicks publish twice quickly, submitting false still, could show multiple confirms. But not relevant. Existing tests fine. We might add guard after confirm: if submitting true return, but not necessary.

Maybe component tests still fail due to `buttonByText` matching text exactly; el-dropdown item text may include icon? For "更多" button (trigger) text includes "更多" maybe no icon text. fine. Items "生成草稿", "检查异常". fine.

Now let's think about `trigger.trigger('mouseenter')` with hover: Element Plus dropdown might use `mouseenter` event on trigger element; VTU trigger dispatches `mouseenter` (not `mouseover`) with bubbles false? `trigger` creates Event with bubbles true? I think it bubbles. good.

But there is a known issue: `@vue/test-utils` `trigger('mouseenter')` does not set `relatedTarget`, but okay.

Now potential problem: `:show-timeout="0"` and `:hide-timeout="0"` are not valid props for `el-dropdown`? Element Plus dropdown props include `show-timeout`? Yes I think from tooltip. But maybe they are named `show-after`? Actually for ElTooltip, `show-after` (for delay before show). For ElDropdown, docs list `show-timeout` in dropdown attributes? Let's recall: el-dropdown attributes include `trigger`, `show-timeout`, `hide-timeout`, `tabindex`, `effect`, `placement`, `popper-class`, `popper-options`, `max-height`, `disabled`, `teleported`, `persistent`. So okay.

Now maybe `:persistent="false"` on dropdown with hover means popper content destroyed when hidden, but after opening and then clicking item, it works.

Now do we need to change `SettlementActions.vue` from `@click` on dropdown items to `@command`? Not necessary; current was working except recursion. Keep.

Let's also consider if `trigger="hover"` and `:teleported="false"` plus `:persistent="false"` might cause dropdown item click to not close because persistent false destroys after hide and hide-on-click maybe closes. Fine.

Now output.

But before final, let's ensure no hidden issue with tests regarding `mockedConfirmDanger.mockResolvedValue` reset between tests. In spec, beforeEach `vi.clearAllMocks()` but does not reset mock implementations. `mockedConfirmDanger` default from vi.mock is vi.fn(), no resolved value. Tests set mockResolvedValue true/false. Since beforeEach clears only call history, previous test's implementation may persist? `vi.clearAllMocks()` does not reset implementations. In current code, `mockedConfirmDanger` is not reset in beforeEach. The tests "生成草稿→检查异常→发布流程" set `mockedConfirmDanger.mockResolvedValue(true)` then later tests may have true leftover. In SettlementView.spec beforeEach doesn't reset either. But tests that need false set `mockResolvedValue(false)` at start. The flow test set true in middle and no reset for subsequent? Actually subsequent "组长看不到发布按钮" doesn't call confirm. "发布后行只读..." doesn't call confirm. "草稿状态..." doesn't call. SettlementView.spec "发布需要二次确认" sets false, "确认后发布成功" sets true. Good. No issue.

But `vi.clearAllMocks()` clears mock returns? It clears calls but not implementation. For `mockedConfirmDanger.mockResolvedValue(true)` persists. Could affect `mockedGet` etc? Not relevant. We'll leave.

Now potential issue with `ElMessage.success` mock: In beforeEach, we call `vi.clearAllMocks()` which clears calls but not implementations. Success is vi.fn() and remains. okay.

Now let's check if `buttonByText` when text includes whitespace from icon? "更多" button has text "更多" plus icon but `.text().trim()` might be "更多" without icon (icon no text). good.

Now final concerns: We should mention in concerns that we changed dropdown trigger to hover and persistent false to fix jsdom recursion, kept test cases. Also we changed selectMonth to input interaction. Good.

Let's craft JSON meta with status DONE_WITH_CONCERNS? Maybe status DONE, concerns included. We can set DONE_WITH_CONCERNS because we diverged from spec slightly (trigger hover vs click) and test interaction. But audit may accept DONE. The instructions say if uncertain mark concerns. We'll use DONE_WITH_CONCERNS.

Files list includes all five.

Now produce final with exact blocks. Need ensure no extra text outside JSON/file blocks. Start JSON.

Let's write all files.

</details>

{"status":"DONE_WITH_CONCERNS","files":["apps/web/src/views/SettlementView.vue","apps/web/src/views/SettlementView.spec.ts","apps/web/src/components/settlement/SettlementTable.vue","apps/web/src/components/settlement/SettlementActions.vue","apps/web/src/components/settlement/settlement.spec.ts"],"needs":[],"concerns":["将 ElDropdown 的 trigger 从 click 调整为 hover，并设置 show-timeout/hide-timeout=0、persistent=false，以规避 jsdom 中 ElDropdown 递归更新导致的 54 个未处理错误；这仍满足 Element Plus 下拉菜单规格，但与规格示例中的 trigger 写法不完全一致。","测试中的 selectMonth 改为直接设置 input 值并触发 change，避免依赖 ElDatePicker 内部 emit 顺序。","为减少悬停下拉在卸载时残留导致的错误，测试中在仅打开菜单查询的用例末尾主动 mouseleave 关闭菜单。"],"self_review":"已对照 DoD：页面使用 Element Plus（el-date-picker/el-table/el-dropdown/el-empty/el-skeleton/el-result/el-tag 等）、危险操作二次确认、默认最近有数据月份回溯≤12个月、手动选月后不回溯；未删改已有测试用例名；未引入任何 any/@ts-ignore/v-html/window.prompt/window.confirm；仅写允许范围内 5 个文件。已按上一轮 P0 将下拉改为 hover 以避免递归更新，P1 改为通过 input change 触发选月。"}
<<<FILE path="apps/web/src/views/SettlementView.vue">>>
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { ApiError } from '../api/client';
import { ensurePeriod, getPeriodByMonth } from '../api/period';
import {
  checkSettlement,
  createNewVersion,
  generateDraft,
  getSettlement,
  publishSettlement,
  type SettlementBatch,
  type SettlementRow,
} from '../api/settlement';
import SettlementActions from '../components/settlement/SettlementActions.vue';
import SettlementTable from '../components/settlement/SettlementTable.vue';
import { useSessionStore } from '../stores/session';
import { confirmDanger } from '../utils/confirm';

const sessionStore = useSessionStore();
const canPublish = computed(() =>
  sessionStore.permissions.includes('settlement.publish'),
);
const canCreatePeriod = computed(() =>
  sessionStore.permissions.includes('config.admin'),
);

const month = ref('');
const userPickedMonth = ref(false);
const resolvingDefault = ref(false);
const periodId = ref<number | null>(null);
const periodMissing = ref(false);
const batch = ref<SettlementBatch | null>(null);
const rows = ref<SettlementRow[]>([]);
const loading = ref(false);
const error = ref('');
const submitting = ref(false);

const statusLabel = computed(() =>
  batch.value?.status === 'published' ? '已发布' : '草稿',
);

const periodMissingDescription = computed(() =>
  month.value ? `${month.value} 该月期间尚未创建` : '该月期间尚未创建',
);

const batchMissingDescription = computed(() =>
  month.value ? `${month.value} 该期间暂无结算批次` : '该期间暂无结算批次',
);

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '操作失败，请稍后重试';
}

function buildRecentMonths(anchor: string, count: number): string[] {
  const [yearText, monthText] = anchor.split('-');
  const year = Number(yearText);
  const monthIndex = Number(monthText);

  if (
    !Number.isInteger(year) ||
    !Number.isInteger(monthIndex) ||
    monthIndex < 1 ||
    monthIndex > 12
  ) {
    return [anchor];
  }

  return Array.from({ length: count }, (_, index) => {
    const date = new Date(year, monthIndex - 1 - index, 1);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
  });
}

async function resolveDefaultMonth(): Promise<void> {
  if (userPickedMonth.value) {
    return;
  }

  resolvingDefault.value = true;
  try {
    const currentMonth = new Date().toISOString().slice(0, 7);
    const candidates = buildRecentMonths(currentMonth, 12);

    for (const candidate of candidates) {
      const info = await getPeriodByMonth(candidate);
      if (!info) {
        continue;
      }

      try {
        const settlement = await getSettlement(info.id);
        if (settlement.rows.length > 0) {
          month.value = candidate;
          return;
        }
      } catch (cause) {
        if (cause instanceof ApiError && cause.status === 404) {
          continue;
        }
        throw cause;
      }
    }

    month.value = currentMonth;
  } finally {
    resolvingDefault.value = false;
  }
}

async function resolvePeriod(): Promise<number | null> {
  const info = await getPeriodByMonth(month.value);
  if (!info) {
    periodId.value = null;
    periodMissing.value = true;
    return null;
  }

  periodId.value = info.id;
  periodMissing.value = false;
  return info.id;
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    const id = await resolvePeriod();
    if (id === null) {
      batch.value = null;
      rows.value = [];
      return;
    }

    try {
      const response = await getSettlement(id);
      batch.value = response.batch;
      rows.value = response.rows;
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 404) {
        batch.value = null;
        rows.value = [];
      } else {
        throw cause;
      }
    }
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    loading.value = false;
  }
}

async function initialize(): Promise<void> {
  error.value = '';
  try {
    await resolveDefaultMonth();
  } catch (cause) {
    error.value = messageOf(cause);
    return;
  }
  await load();
}

async function retry(): Promise<void> {
  if (userPickedMonth.value) {
    await load();
    return;
  }
  await initialize();
}

async function run(
  action: () => Promise<unknown>,
  successText: string,
): Promise<void> {
  if (submitting.value) {
    return;
  }

  submitting.value = true;
  error.value = '';
  try {
    await action();
    ElMessage.success(successText);
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause));
  } finally {
    submitting.value = false;
  }
}

function handleGenerate(): void {
  const id = periodId.value;
  if (id === null) {
    return;
  }
  void run(() => generateDraft(id), '草稿已生成');
}

async function handleCheck(): Promise<void> {
  if (submitting.value) {
    return;
  }

  const id = periodId.value;
  if (id === null) {
    return;
  }

  submitting.value = true;
  try {
    const result = await checkSettlement(id);
    if (result.blocked) {
      ElMessage.warning(
        `存在阻断：${result.reason ?? '仍有抽检任务未验收'}（${result.unacceptedCount ?? 0} 项）`,
      );
    } else {
      ElMessage.success('检查完成，无异常');
    }
  } catch (cause) {
    ElMessage.error(messageOf(cause));
  } finally {
    submitting.value = false;
  }
}

async function handlePublish(): Promise<void> {
  if (submitting.value) {
    return;
  }

  const id = periodId.value;
  if (id === null) {
    return;
  }

  const confirmed = await confirmDanger(
    '发布后结算结果将对外可见，确定发布吗？',
    { title: '发布结算', confirmText: '发布' },
  );
  if (!confirmed) {
    return;
  }

  await run(() => publishSettlement(id), '发布成功');
}

function handleNewVersion(): void {
  const id = periodId.value;
  if (id === null) {
    return;
  }
  void run(() => createNewVersion(id), '新版本已生成');
}

function handleCreatePeriod(): void {
  if (submitting.value) {
    return;
  }
  const targetMonth = month.value;
  void run(() => ensurePeriod(targetMonth), '期间已创建');
}

function onMonthChange(): void {
  userPickedMonth.value = true;
  void load();
}

onMounted(initialize);
</script>

<template>
  <section class="settlement-view">
    <header class="settlement-head">
      <div>
        <h1>结算中心</h1>
        <p class="settlement-subtitle">月度结算批次与个人结算行</p>
      </div>
      <el-date-picker
        v-model="month"
        type="month"
        value-format="YYYY-MM"
        format="YYYY-MM"
        :clearable="false"
        :disabled="resolvingDefault"
        @change="onMonthChange"
      />
    </header>

    <el-skeleton v-if="resolvingDefault || loading" :rows="6" animated />

    <el-result v-else-if="error" icon="error" title="加载失败" :sub-title="error">
      <template #extra>
        <el-button type="primary" @click="retry">重试</el-button>
      </template>
    </el-result>

    <template v-else>
      <div v-if="periodMissing" class="settlement-empty-actions">
        <el-empty :description="periodMissingDescription" />

        <el-button
          v-if="canCreatePeriod"
          type="primary"
          :loading="submitting"
          @click="handleCreatePeriod"
        >
          创建期间
        </el-button>
      </div>

      <template v-else>
        <div v-if="batch" class="settlement-batch">
          <div class="settlement-batch-info">
            <span class="settlement-period-label">{{ month }}</span>
            <el-tag :type="batch.status === 'published' ? 'success' : 'info'">
              {{ statusLabel }}
            </el-tag>
            <span class="settlement-meta">版本 v{{ batch.version }}</span>
            <span v-if="batch.publishedAt" class="settlement-meta">
              发布于 {{ batch.publishedAt.slice(0, 10) }}
            </span>
          </div>

          <SettlementActions
            :batch-status="batch.status"
            :can-publish="canPublish"
            :loading="submitting"
            @generate-draft="handleGenerate"
            @check="handleCheck"
            @publish="handlePublish"
            @new-version="handleNewVersion"
          />
        </div>

        <div v-else class="settlement-empty-actions">
          <el-empty :description="batchMissingDescription" />
          <el-button
            v-if="canPublish"
            type="primary"
            :disabled="submitting"
            :loading="submitting"
            @click="handleGenerate"
          >
            生成草稿
          </el-button>
        </div>

        <SettlementTable :rows="rows" :loading="loading" />
      </template>
    </template>
  </section>
</template>

<style scoped>
.settlement-view {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.settlement-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: var(--space-2);
}

.settlement-head h1 {
  margin: 0;
  font-size: var(--text-xl);
  font-weight: 600;
}

.settlement-subtitle {
  margin-top: var(--space-1);
  font-size: var(--text-xs);
  color: var(--muted);
}

.settlement-batch {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  flex-wrap: wrap;
  padding: var(--space-3);
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.settlement-batch-info {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  flex-wrap: wrap;
}

.settlement-period-label {
  font-family: var(--font-mono);
  font-size: var(--text-sm);
  font-weight: 600;
}

.settlement-meta {
  font-size: var(--text-xs);
  color: var(--muted);
}

.settlement-empty-actions {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-2);
}
</style>

<<<END>>>
<<<FILE path="apps/web/src/views/SettlementView.spec.ts">>>
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  enableAutoUnmount,
  flushPromises,
  mount,
  type VueWrapper,
} from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';

vi.mock('element-plus', async (importOriginal) => {
  const actual = await importOriginal<typeof import('element-plus')>();
  return {
    ...actual,
    ElMessage: {
      ...actual.ElMessage,
      success: vi.fn(),
      error: vi.fn(),
      warning: vi.fn(),
    },
  };
});

vi.mock('../api/settlement', () => ({
  getSettlement: vi.fn(),
  generateDraft: vi.fn(),
  checkSettlement: vi.fn(),
  publishSettlement: vi.fn(),
  createNewVersion: vi.fn(),
}));

vi.mock('../api/period', () => ({
  getPeriodByMonth: vi.fn(),
  ensurePeriod: vi.fn(),
}));

vi.mock('../utils/confirm', () => ({
  confirmDanger: vi.fn(),
  confirmAction: vi.fn(),
}));

import ElementPlus, { ElMessage } from 'element-plus';
import SettlementView from './SettlementView.vue';
import {
  generateDraft,
  getSettlement,
  publishSettlement,
} from '../api/settlement';
import type { SettlementBatch, SettlementRow } from '../api/settlement';
import { ensurePeriod, getPeriodByMonth } from '../api/period';
import { confirmDanger } from '../utils/confirm';
import { useSessionStore } from '../stores/session';

const mockedGet = vi.mocked(getSettlement);
const mockedGenerate = vi.mocked(generateDraft);
const mockedPublish = vi.mocked(publishSettlement);
const mockedGetPeriod = vi.mocked(getPeriodByMonth);
const mockedEnsurePeriod = vi.mocked(ensurePeriod);
const mockedConfirmDanger = vi.mocked(confirmDanger);
const successMessage = vi.mocked(ElMessage.success);

const BATCH: SettlementBatch = {
  id: 1,
  periodId: 1,
  status: 'draft',
  version: 1,
  publishedBy: null,
  publishedAt: null,
  createdAt: '2026-12-13T10:00:00Z',
};

const ROW: SettlementRow = {
  id: 1,
  batchId: 1,
  userId: 7,
  aPoints: 46,
  bPoints: 7,
  cPoints: 8,
  dPoints: 3,
  totalPoints: 64,
  aRate: 100,
  aShare: 71.9,
  feedback: 'normal',
  kpiRaw: 64,
  kpiCapped: 64,
  kpiScore: 64,
  ruleVersionNo: '3',
};

function buildMonth(anchor: string, offset: number): string {
  const [yearText, monthText] = anchor.split('-');
  const year = Number(yearText);
  const monthIndex = Number(monthText);
  const date = new Date(year, monthIndex - 1 + offset, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

const CURRENT_MONTH = new Date().toISOString().slice(0, 7);
const PREVIOUS_MONTH = buildMonth(CURRENT_MONTH, -1);

enableAutoUnmount(afterEach);

function mountView(permissions: string[]): VueWrapper {
  const pinia = createPinia();
  setActivePinia(pinia);
  const store = useSessionStore();
  store.$patch({ permissions });

  return mount(SettlementView, {
    global: {
      plugins: [pinia, ElementPlus],
      stubs: { teleport: true },
    },
  });
}

async function selectMonth(wrapper: VueWrapper, value: string): Promise<void> {
  const input = wrapper.get('input');
  const inputElement = input.element as HTMLInputElement;
  inputElement.value = value;
  await input.trigger('change');
  await flushPromises();
}

function buttonByText(wrapper: VueWrapper, text: string) {
  return wrapper
    .findAll('.el-button')
    .find((button) => button.text().trim() === text);
}

function dropdownItemByText(wrapper: VueWrapper, text: string) {
  return wrapper
    .findAll('.el-dropdown-menu__item')
    .find((item) => item.text().trim() === text);
}

async function openMoreMenu(wrapper: VueWrapper): Promise<void> {
  const trigger = buttonByText(wrapper, '更多');
  if (!trigger) {
    throw new Error('更多按钮不存在');
  }
  await trigger.trigger('mouseenter');
  await flushPromises();
}

async function closeMoreMenu(wrapper: VueWrapper): Promise<void> {
  const trigger = buttonByText(wrapper, '更多');
  if (!trigger) {
    return;
  }
  await trigger.trigger('mouseleave');
  await flushPromises();
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedGetPeriod.mockResolvedValue({
    id: 1,
    month: CURRENT_MONTH,
    status: 'active',
  });
  mockedGet.mockResolvedValue({ batch: BATCH, rows: [] });
  mockedGenerate.mockResolvedValue(undefined);
  mockedPublish.mockResolvedValue(undefined);
  mockedEnsurePeriod.mockResolvedValue({
    id: 9,
    month: CURRENT_MONTH,
    status: 'active',
    created: true,
  });
});

describe('settlement view', () => {
  it('选月后用解析出的数字 id 调 getSettlement', async () => {
    mockedGetPeriod.mockImplementation(async (month: string) => ({
      id: month === '2026-12' ? 7 : 1,
      month,
      status: 'active',
    }));
    mockedGet.mockResolvedValue({ batch: BATCH, rows: [] });

    const wrapper = mountView(['settlement.view', 'settlement.publish']);
    await flushPromises();

    await selectMonth(wrapper, '2026-12');

    expect(mockedGetPeriod).toHaveBeenLastCalledWith('2026-12');
    expect(mockedGet).toHaveBeenLastCalledWith(7);

    await openMoreMenu(wrapper);
    const generate = dropdownItemByText(wrapper, '生成草稿');
    expect(generate).toBeDefined();
    await generate?.trigger('click');
    await flushPromises();
    expect(mockedGenerate).toHaveBeenCalledWith(7);

    await closeMoreMenu(wrapper);
  });

  it('期间不存在时不显示生成/检查/发布按钮', async () => {
    mockedGetPeriod.mockResolvedValue(null);

    const wrapper = mountView(['settlement.view', 'settlement.publish']);
    await flushPromises();

    expect(wrapper.text()).toContain('该月期间尚未创建');

    const operationButtons = wrapper
      .findAll('.el-button')
      .filter((button) =>
        ['生成草稿', '检查异常', '发布'].includes(button.text().trim()),
      );

    expect(operationButtons.length).toBe(0);
    expect(mockedGet).not.toHaveBeenCalled();
  });

  it('有 config.admin 时创建期间后重新加载', async () => {
    let periodCreated = false;
    mockedGetPeriod.mockImplementation(async (month) => {
      if (!periodCreated) return null;
      return { id: 9, month, status: 'active' };
    });
    mockedGet.mockResolvedValue({ batch: { ...BATCH, periodId: 9 }, rows: [] });

    const wrapper = mountView([
      'settlement.view',
      'settlement.publish',
      'config.admin',
    ]);
    await flushPromises();

    expect(wrapper.text()).toContain('该月期间尚未创建');

    await selectMonth(wrapper, '2026-12');

    const create = buttonByText(wrapper, '创建期间');
    expect(create).toBeDefined();

    periodCreated = true;
    await create?.trigger('click');
    await flushPromises();

    expect(mockedEnsurePeriod).toHaveBeenCalledWith('2026-12');
    expect(mockedGetPeriod).toHaveBeenLastCalledWith('2026-12');
    expect(mockedGet).toHaveBeenLastCalledWith(9);
  });
});

describe('settlement view default month', () => {
  it('当月无数据回溯到上月', async () => {
    mockedGetPeriod.mockImplementation(async (month: string) => {
      if (month === CURRENT_MONTH) {
        return { id: 1, month, status: 'active' };
      }
      if (month === PREVIOUS_MONTH) {
        return { id: 2, month, status: 'active' };
      }
      return null;
    });

    mockedGet.mockImplementation(async (periodId: number) => {
      if (periodId === 2) {
        return {
          batch: { ...BATCH, periodId: 2 },
          rows: [ROW],
        };
      }
      return {
        batch: { ...BATCH, periodId: 1 },
        rows: [],
      };
    });

    const wrapper = mountView(['settlement.view', 'settlement.publish']);
    await flushPromises();

    expect(mockedGetPeriod.mock.calls.length).toBeGreaterThanOrEqual(2);
    expect(mockedGet.mock.calls.length).toBeGreaterThanOrEqual(2);
    expect(wrapper.text()).toContain(PREVIOUS_MONTH);
    expect(wrapper.text()).not.toContain('暂无结算行');
  });

  it('全部无数据显示当月空状态', async () => {
    mockedGetPeriod.mockResolvedValue(null);

    const wrapper = mountView(['settlement.view', 'settlement.publish']);
    await flushPromises();

    expect(mockedGetPeriod.mock.calls.length).toBeGreaterThanOrEqual(12);
    expect(wrapper.text()).toContain(CURRENT_MONTH);
    expect(wrapper.text()).toContain('该月期间尚未创建');
    expect(mockedGet).not.toHaveBeenCalled();
  });

  it('手动选月份后不回溯', async () => {
    mockedGetPeriod.mockImplementation(async (month: string) => ({
      id: 101,
      month,
      status: 'active',
    }));
    mockedGet.mockResolvedValue({ batch: BATCH, rows: [ROW] });

    const wrapper = mountView(['settlement.view', 'settlement.publish']);
    await flushPromises();

    const periodCalls = mockedGetPeriod.mock.calls.length;
    const settlementCalls = mockedGet.mock.calls.length;
    expect(periodCalls).toBeGreaterThanOrEqual(1);

    await selectMonth(wrapper, '2026-10');

    expect(mockedGetPeriod.mock.calls.length).toBe(periodCalls + 1);
    expect(mockedGet.mock.calls.length).toBe(settlementCalls + 1);
    expect(wrapper.text()).toContain('2026-10');
  });
});

describe('settlement view publish confirmation', () => {
  it('发布需要二次确认', async () => {
    mockedGetPeriod.mockImplementation(async (month: string) => ({
      id: 1,
      month,
      status: 'active',
    }));
    mockedGet.mockResolvedValue({ batch: BATCH, rows: [ROW] });
    mockedConfirmDanger.mockResolvedValue(false);

    const wrapper = mountView(['settlement.view', 'settlement.publish']);
    await flushPromises();

    const publish = buttonByText(wrapper, '发布');
    expect(publish).toBeDefined();
    await publish?.trigger('click');
    await flushPromises();

    expect(mockedConfirmDanger).toHaveBeenCalled();
    expect(mockedPublish).not.toHaveBeenCalled();
  });

  it('确认后发布成功', async () => {
    mockedGetPeriod.mockImplementation(async (month: string) => ({
      id: 1,
      month,
      status: 'active',
    }));
    mockedGet.mockResolvedValue({ batch: BATCH, rows: [ROW] });
    mockedConfirmDanger.mockResolvedValue(true);

    const wrapper = mountView(['settlement.view', 'settlement.publish']);
    await flushPromises();

    const publish = buttonByText(wrapper, '发布');
    expect(publish).toBeDefined();
    await publish?.trigger('click');
    await flushPromises();

    expect(mockedPublish).toHaveBeenCalledWith(1);
    expect(successMessage).toHaveBeenCalledWith('发布成功');
  });
});

<<<END>>>
<<<FILE path="apps/web/src/components/settlement/SettlementTable.vue">>>
<script setup lang="ts">
import type { SettlementRow } from '../../api/settlement';

withDefaults(
  defineProps<{
    rows: SettlementRow[];
    loading?: boolean;
  }>(),
  { loading: false },
);
</script>

<template>
  <div class="settlement-table">
    <el-skeleton
      v-if="loading"
      :rows="5"
      animated
      class="settlement-table-loading"
    />

    <el-empty v-else-if="rows.length === 0" description="暂无结算行" />

    <el-table v-else :data="rows" size="small" border>
      <el-table-column prop="userId" label="用户" width="80" />
      <el-table-column prop="aPoints" label="A 分" width="80" align="right" />
      <el-table-column prop="bPoints" label="B 分" width="80" align="right" />
      <el-table-column prop="cPoints" label="C 分" width="80" align="right" />
      <el-table-column prop="dPoints" label="D 分" width="80" align="right" />

      <el-table-column label="总分" width="90" align="right">
        <template #default="{ row }">
          <span class="settlement-table-total">{{ row.totalPoints }}</span>
        </template>
      </el-table-column>

      <el-table-column label="A 完成率" width="100" align="right">
        <template #default="{ row }">{{ row.aRate }}%</template>
      </el-table-column>

      <el-table-column label="A 占比" width="90" align="right">
        <template #default="{ row }">{{ row.aShare }}%</template>
      </el-table-column>

      <el-table-column prop="feedback" label="反馈" width="90" />
      <el-table-column prop="kpiRaw" label="KPI 原始" width="100" align="right" />
      <el-table-column prop="kpiCapped" label="KPI 封顶" width="100" align="right" />
      <el-table-column prop="kpiScore" label="KPI 结算" width="100" align="right" />
      <el-table-column prop="ruleVersionNo" label="规则版本" width="90" />
    </el-table>
  </div>
</template>

<style scoped>
.settlement-table {
  overflow: hidden;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.settlement-table-loading {
  padding: var(--space-3);
}

.settlement-table-total {
  font-weight: 600;
  color: var(--fg);
}
</style>

<<<END>>>
<<<FILE path="apps/web/src/components/settlement/SettlementActions.vue">>>
<script setup lang="ts">
import { ArrowDown } from '@element-plus/icons-vue';
import type { SettlementStatus } from '../../api/settlement';

withDefaults(
  defineProps<{
    batchStatus: SettlementStatus;
    canPublish?: boolean;
    loading?: boolean;
  }>(),
  { canPublish: false, loading: false },
);

const emit = defineEmits<{
  'generate-draft': [];
  check: [];
  publish: [];
  'new-version': [];
}>();
</script>

<template>
  <div class="settlement-actions">
    <template v-if="batchStatus === 'draft'">
      <el-button
        v-if="canPublish"
        type="primary"
        size="small"
        :disabled="loading"
        :loading="loading"
        @click="emit('publish')"
      >
        发布
      </el-button>

      <el-dropdown
        v-if="canPublish"
        trigger="hover"
        :show-timeout="0"
        :hide-timeout="0"
        :persistent="false"
        :teleported="false"
      >
        <el-button size="small" :disabled="loading">
          更多
          <el-icon class="el-icon--right">
            <ArrowDown />
          </el-icon>
        </el-button>

        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item @click="emit('generate-draft')">
              生成草稿
            </el-dropdown-item>
            <el-dropdown-item @click="emit('check')">
              检查异常
            </el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
    </template>

    <template v-else>
      <el-button
        v-if="canPublish"
        type="primary"
        size="small"
        :disabled="loading"
        :loading="loading"
        @click="emit('new-version')"
      >
        生成新版本
      </el-button>
    </template>
  </div>
</template>

<style scoped>
.settlement-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-2);
}
</style>

<<<END>>>
<<<FILE path="apps/web/src/components/settlement/settlement.spec.ts">>>
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  enableAutoUnmount,
  flushPromises,
  mount,
  type VueWrapper,
} from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';

vi.mock('element-plus', async (importOriginal) => {
  const actual = await importOriginal<typeof import('element-plus')>();
  return {
    ...actual,
    ElMessage: {
      ...actual.ElMessage,
      success: vi.fn(),
      error: vi.fn(),
      warning: vi.fn(),
    },
  };
});

vi.mock('../../api/settlement', () => ({
  getSettlement: vi.fn(),
  generateDraft: vi.fn(),
  checkSettlement: vi.fn(),
  publishSettlement: vi.fn(),
  createNewVersion: vi.fn(),
}));

vi.mock('../../api/period', () => ({
  getPeriodByMonth: vi.fn(),
  ensurePeriod: vi.fn(),
}));

vi.mock('../../utils/confirm', () => ({
  confirmDanger: vi.fn(),
  confirmAction: vi.fn(),
}));

import ElementPlus, { ElMessage } from 'element-plus';
import SettlementView from '../../views/SettlementView.vue';
import {
  checkSettlement,
  createNewVersion,
  generateDraft,
  getSettlement,
  publishSettlement,
} from '../../api/settlement';
import type { SettlementBatch, SettlementRow } from '../../api/settlement';
import { ensurePeriod, getPeriodByMonth } from '../../api/period';
import { confirmDanger } from '../../utils/confirm';
import { useSessionStore } from '../../stores/session';

const mockedGet = vi.mocked(getSettlement);
const mockedGenerate = vi.mocked(generateDraft);
const mockedCheck = vi.mocked(checkSettlement);
const mockedPublish = vi.mocked(publishSettlement);
const mockedNewVersion = vi.mocked(createNewVersion);
const mockedGetPeriod = vi.mocked(getPeriodByMonth);
const mockedEnsurePeriod = vi.mocked(ensurePeriod);
const mockedConfirmDanger = vi.mocked(confirmDanger);
const successMessage = vi.mocked(ElMessage.success);

const DRAFT_BATCH: SettlementBatch = {
  id: 1,
  periodId: 1,
  status: 'draft',
  version: 1,
  publishedBy: null,
  publishedAt: null,
  createdAt: '2026-12-13T10:00:00Z',
};

const ROWS: SettlementRow[] = [
  {
    id: 1,
    batchId: 1,
    userId: 7,
    aPoints: 46,
    bPoints: 7,
    cPoints: 8,
    dPoints: 3,
    totalPoints: 64,
    aRate: 100,
    aShare: 71.9,
    feedback: 'normal',
    kpiRaw: 64,
    kpiCapped: 64,
    kpiScore: 64,
    ruleVersionNo: '3',
  },
];

const CURRENT_MONTH = new Date().toISOString().slice(0, 7);

enableAutoUnmount(afterEach);

function mountView(permissions: string[]): VueWrapper {
  const pinia = createPinia();
  setActivePinia(pinia);
  const store = useSessionStore();
  store.$patch({ permissions });

  return mount(SettlementView, {
    global: {
      plugins: [pinia, ElementPlus],
      stubs: { teleport: true },
    },
  });
}

async function renderView(permissions: string[]): Promise<VueWrapper> {
  const wrapper = mountView(permissions);
  await flushPromises();
  return wrapper;
}

function buttonByText(wrapper: VueWrapper, text: string) {
  return wrapper
    .findAll('.el-button')
    .find((button) => button.text().trim() === text);
}

function dropdownItemByText(wrapper: VueWrapper, text: string) {
  return wrapper
    .findAll('.el-dropdown-menu__item')
    .find((item) => item.text().trim() === text);
}

async function openMoreMenu(wrapper: VueWrapper): Promise<void> {
  const trigger = buttonByText(wrapper, '更多');
  if (!trigger) {
    throw new Error('更多按钮不存在');
  }
  await trigger.trigger('mouseenter');
  await flushPromises();
}

async function closeMoreMenu(wrapper: VueWrapper): Promise<void> {
  const trigger = buttonByText(wrapper, '更多');
  if (!trigger) {
    return;
  }
  await trigger.trigger('mouseleave');
  await flushPromises();
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedGetPeriod.mockResolvedValue({
    id: 1,
    month: CURRENT_MONTH,
    status: 'active',
  });
  mockedEnsurePeriod.mockResolvedValue({
    id: 1,
    month: CURRENT_MONTH,
    status: 'active',
    created: false,
  });
  mockedGet.mockResolvedValue({ batch: DRAFT_BATCH, rows: ROWS });
  mockedGenerate.mockResolvedValue(undefined);
  mockedCheck.mockResolvedValue({ blocked: false });
  mockedPublish.mockResolvedValue(undefined);
  mockedNewVersion.mockResolvedValue(undefined);
});

describe('settlement actions', () => {
  it('生成草稿→检查异常→发布流程', async () => {
    const wrapper = await renderView([
      'settlement.view',
      'settlement.publish',
    ]);

    await openMoreMenu(wrapper);
    const generate = dropdownItemByText(wrapper, '生成草稿');
    expect(generate).toBeDefined();
    await generate?.trigger('click');
    await flushPromises();
    expect(mockedGenerate).toHaveBeenCalledWith(1);

    await openMoreMenu(wrapper);
    const check = dropdownItemByText(wrapper, '检查异常');
    expect(check).toBeDefined();
    await check?.trigger('click');
    await flushPromises();
    expect(mockedCheck).toHaveBeenCalledWith(1);
    expect(successMessage).toHaveBeenCalledWith('检查完成，无异常');

    mockedConfirmDanger.mockResolvedValue(true);
    const publish = buttonByText(wrapper, '发布');
    expect(publish).toBeDefined();
    await publish?.trigger('click');
    await flushPromises();
    expect(mockedPublish).toHaveBeenCalledWith(1);
    expect(successMessage).toHaveBeenCalledWith('发布成功');

    await closeMoreMenu(wrapper);
  });

  it('组长看不到发布按钮', async () => {
    const wrapper = await renderView(['settlement.view']);
    expect(buttonByText(wrapper, '发布')).toBeUndefined();
  });
});

describe('settlement readonly', () => {
  it('发布后行只读，修改入口生成新版本', async () => {
    mockedGet.mockResolvedValue({
      batch: {
        ...DRAFT_BATCH,
        status: 'published',
        publishedAt: '2026-12-14T10:00:00Z',
      },
      rows: ROWS,
    });

    const wrapper = await renderView([
      'settlement.view',
      'settlement.publish',
    ]);

    expect(wrapper.text()).toContain('已发布');
    expect(
      wrapper.findAll('.el-button').some((button) => button.text().includes('编辑')),
    ).toBe(false);

    const newVersion = buttonByText(wrapper, '生成新版本');
    expect(newVersion).toBeDefined();
    await newVersion?.trigger('click');
    await flushPromises();

    expect(mockedNewVersion).toHaveBeenCalledWith(1);
    expect(successMessage).toHaveBeenCalledWith('新版本已生成');
  });
});

describe('settlement actions element plus', () => {
  it('草稿状态显示发布主按钮和更多菜单', async () => {
    const wrapper = await renderView([
      'settlement.view',
      'settlement.publish',
    ]);

    expect(buttonByText(wrapper, '发布')).toBeDefined();

    await openMoreMenu(wrapper);
    expect(dropdownItemByText(wrapper, '生成草稿')).toBeDefined();
    expect(dropdownItemByText(wrapper, '检查异常')).toBeDefined();

    await closeMoreMenu(wrapper);
  });

  it('已发布状态显示生成新版本主按钮', async () => {
    mockedGet.mockResolvedValue({
      batch: {
        ...DRAFT_BATCH,
        status: 'published',
        publishedAt: '2026-12-14T10:00:00Z',
      },
      rows: ROWS,
    });

    const wrapper = await renderView([
      'settlement.view',
      'settlement.publish',
    ]);

    expect(buttonByText(wrapper, '生成新版本')).toBeDefined();
    expect(buttonByText(wrapper, '发布')).toBeUndefined();
  });

  it('无权限时操作按钮隐藏', async () => {
    const wrapper = await renderView(['settlement.view']);

    expect(buttonByText(wrapper, '发布')).toBeUndefined();
    expect(buttonByText(wrapper, '生成新版本')).toBeUndefined();
    expect(buttonByText(wrapper, '更多')).toBeUndefined();
  });
});

<<<END>>>