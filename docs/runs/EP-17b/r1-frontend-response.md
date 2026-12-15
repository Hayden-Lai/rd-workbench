# EP-17b 第 1 轮 frontend 原始回复（2026-12-16 01:29:36 北京时间）

<details><summary>思考过程</summary>

We need answer with JSON meta and files. Need modify four files. Need understand failing tests. We need make type fixes and visible dropdown test fixes.

Task: EP-17b. We have current files. Need fix OrgUnitsView.vue, WorkTypesView.vue TS error. Already signatures likely handleRowCommand accepts unknown, handleCommand accepts unknown. But el-table template row unknown? In template, el-table default row is DefaultRow and @command passing row to handleCommand accepting unknown should be okay. Wait current OrgUnitsView.vue already `function handleRowCommand(command: DropdownCommand, row: unknown)` and WorkTypesView `function handleCommand(command: DropdownCommand, item: unknown)`. So TS error from rowClassName? Actually error writes OrgUnitsView.vue(370,48): Argument of type 'DefaultRow' is not assignable to parameter of type 'OrgUnitRow'. line 370 maybe in template? Let's locate current file. In template row class? `:row-class-name="rowClassName"` function type accepts {row:unknown}, no issue. memberCount row.id where row is DefaultRow? In template #default="{row}", memberCount(row.id) no type check? Maybe there is type error in `@command="handleRowCommand($event, row)"`? But handleRowCommand expects unknown so okay. However type `DropdownCommand = string`; el-dropdown command type maybe string/number/object, but $event could be any? Passing to string maybe error? But issue says line 370,48 DefaultRow to OrgUnitRow. Maybe line 370 is `:row-class-name="rowClassName"`? The function declared `function rowClassName({ row }: { row: unknown }): string`. Template with `:row-class-name="rowClassName"` should match? Hmm maybe ElTable rowClassName property expects `(data: { row: any; rowIndex: number }) => string`, not unknown? Actually function parameter contravariance: unknown accepts anything, okay.

Let's inspect current files line counts; test failing show current files already attempt visible helpers but not sufficient. Need solve robustly.

Root cause Element Plus dropdown in jsdom maybe teleported. We must not stub Teleport. We can investigate DOM. Since we cannot run but can reason.

For Element Plus dropdown, in specs they use ElementPlus plugin, mount with attachTo body. el-dropdown dropdown menu may be rendered inside component initially but with `display: none`? Or teleported. The issue: helpers query all `.el-dropdown-menu__item` and filter by closest('.el-popper'). But in Element Plus version maybe popper class isn't `.el-popper`; maybe `.el-plus-select-dropdown` etc. Let's recall Element Plus dropdown DOM: `<div class="el-popper is-light is-pure" ...>` maybe yes. But item may be in `.el-dropdown-menu`. However if `persistent` default true, closed menus remain in DOM with `style="display: none;"` on `.el-popper` or maybe `v-show`? The helper `isPopperVisible` returns true if no popperElement. If menu is inside `.el-dropdown` in place without popper class? Earlier code considered no popper true, causing closed menus to count. In current WorkTypesView fail: expected true for custom row but got false. This indicates visibleDropdownItems after clicking custom row likely returns zero items, so visible filter too aggressive. Root cause: popper hidden via `aria-hidden="false"`? Let's understand Element Plus dropdown in jsdom with `attachTo: document.body` and teleported default true. Maybe dropdown content is rendered in a `.el-popper` element appended to body. When closed, popper has `style: display: none;`? But when open/closed with trigger click, the "visible" state might not be `display` after transitions? In jsdom transitions not applied, but CSS? Let's reason.

Previous failure after first failed attempt based on `isDropdownItemVisible` using closest `.el-popper` and display/aria-hidden. User reports OrgUnits clickDropdownItem('新建小组') not found; WorkTypes visible menu items none for custom row after click. This suggests the actual `.el-popper` element has display none even when open? Wait `isPopperVisible` returns false if popperElement.style.display === 'none'. In jsdom, Element Plus may set inline style `display: none` initially while transition classes? Or maybe for teleported, popper's style is `display: none` and a class `el-popper` not direct? Let's consider.

Maybe the issue is not popper visibility but selection of menu items from stale closed menus and `style.display` is `none`, correct filter should hide closed. But custom row after click perhaps menu items are in closed `el-popper` background? Why not visible? Could be because helper's `isPopperVisible` uses `element.closest('.el-popper')`. The menu item may not be a descendant of `.el-popper`; instead item itself is `.el-dropdown-menu__item` inside `.el-dropdown-menu` but the `el-popper` is a sibling? Element Plus template: dropdown popper content is appended to body. The `el-dropdown-menu` may be inside `.el-popper`, okay.

Maybe Element Plus uses `.el-popper` with `aria-hidden="false"` and `style` no `display:none`. Let's search memory: In Element Plus 2.x, `el-popper` uses `<Teleport to="body"><transition ...><div class="el-popper" ... v-show="!shouldShow">`? Actually v-show sets style display none. So fine.

But tests failing after previous fix because the first click on systemRow opens system menu. Then `await clickRowMore(systemRow!);` second time attempts to close previous and reopen system. But if `document.body.click()` doesn't close Element Plus dropdown? Could leave system menu open. Then later `clickRowMore(customRow!)` opens custom row but system menu also remains open? The helper visible filters maybe include both open poppers (system and custom), so custom row still has items. But reported got false meaning maybe after custom click, no visible items. Could be that clicking custom row's button didn't open due to previous open menu? They click `document.body.click()` then await nextTick. But Element Plus dropdown might not close on body click in jsdom because event target is body not containing? It should.

Let's inspect `clickRowMore`: 
```
document.body.click();
await nextTick();
await flushPromises();
const button = row.querySelector('button');
button.click();
await nextTick();
await flushPromises();
await nextTick();
```
Then in test:
```
const customRow = rowByText('自定义类型');
await clickRowMore(customRow!);
menuItems = visibleDropdownItems().map(...)
```
Maybe clicking button triggers Vue `@command`? No.

Potential issue: in jsdom, Element Plus dropdown's popper elements all have style `display: none` because Element Plus toggles visibility using `aria-hidden` on popper and CSS class, but not inline display? The previous fix may have all poppers invisible, resulting zero. But why earlier initial version (before visible filter) got false for system row due to stale items? The test originally: `menuItems.some(edit) false` for system after first click, but second part custom got true? The reported failing test in prompt initially: `expected false to be true // Object.is equality` at line 238? Actually first failure message from initial says "expected false to be true" at line likely custom. The current after previous modifications still failure at same line 238 (custom). Now if visible filter filters all items, false. But before visible filter, the test also failed? The prompt says root cause closed menu items counted; then they changed to filter visible. But now failure persists because visible filter too aggressive, likely popper element's style display isn't updated in jsdom due to transition.

Let's maybe need use Element Plus internal state/v-show differently. We cannot stub Teleport. Could use `document.querySelectorAll('.el-dropdown-menu__item')` and filter by bounding rect? In jsdom layout doesn't compute CSS? `offsetParent` always null? jsdom returns all zero dimensions, not useful. Could use `getComputedStyle`? JSDOM might not apply external CSS, returns empty? `style.display` inline only.

Maybe we need not filter visible by CSS; instead scope query to the visible dropdown using `v-show`? But uncertain.

Another approach: Instead of querying DOM text after opening multiple dropdowns, use wrapper/component methods? We should test page behavior differently. But cannot delete existing test names; can modify body. Need pass test. We can modify `WorkTypesView.vue` to use `:teleported="false"` on dropdowns. Then popper won't teleport and maybe visibility easier. But user said don't stub Teleport in test, but component can disable teleport? It may change behavior. We are allowed modify vue. However original task says minimal modifications: only type errors and spec helpers. But if needed, we can set `:teleported="false"`? This avoids popper appended to body and makes selection maybe easier. But Element Plus dropdown with teleported false still uses popper container maybe `.el-dropdown` has `.el-popper`? Could still.

Need also OrgUnitsView test failure. We could add `:teleported="false"` to dropdowns in both views, and adjust helpers. But maybe tests currently fail because popper teleport to body, `document.body.click()` closes all. If we disable teleport, menus render inline inside component DOM. Visibility maybe still via `v-show`. The helper `closest('.el-popper')` might find popper with inline v-show. Still uncertain.

Alternative robust test strategy: After clicking row more, find the trigger button element and then within its closest `.el-dropdown` or parent component, query items. With teleported default true, not possible. But if set `:teleported="false"`, content may be inside a sibling `.el-dropdown__popper`? We can query visible by `v-show`. Could even use `wrapper.findComponent({ name: 'ElDropdown' })` or DOM? Hmm.

Maybe simpler: Use `trigger="click"` with `:hide-on-click="false"`? Not.

Let's understand element-plus Dropdown implementation for teleported false. The template roughly:
```
<el-tooltip ...>
  <template #content><slot name="dropdown"/></template>
  <slot ... />
</el-tooltip>
```
ElTooltip teleports true by default, but teleported false renders popper as sibling in place? Element Plus `ElPopper` uses Teleport to body only if `teleported`. If false maybe content is appended to trigger parent via appendTo? We can inspect via memory: `el-dropdown` renders `el-tooltip` wrapping trigger; `el-tooltip` content rendered in `el-popper` appended to `document.body` by default, or in place if `teleported=false`. But `el-popper` with `persistent` true always in DOM and `v-show="shouldShow"`.

Maybe current helper fails because `element.closest('.el-popper')` sees popper but `popperElement.style.display` is `''` not `none`. For open menu, `visibility` may be via `aria-hidden`, maybe `aria-hidden` false. For closed, `display: none`. In jsdom, when opening with `trigger="click"`, Element Plus sets `shouldShow` true and popper `style.display = ''`. But maybe `transition` keeps `display:none` until next frame? Tests do multiple nextTicks, but transition events in jsdom? Element Plus `v-show` is direct, should be immediate.

Maybe problem with `document.body.click()` closes all menus; then `button.click()` might not open because `button` has display? Wait after first system menu open, test calls `await clickRowMore(systemRow!)` second time to close. It calls `document.body.click()`. Then `button.click()`. This should reopen system. Then later `rowByText('自定义类型')` and click custom. The custom menu should open. Why no visible items? Could be because menu popper content is still in DOM and `display:none` for all closed, but when `button.click()` triggers Element Plus event inside wrapper, maybe `flushPromises` not enough; Element Plus updates in a `requestAnimationFrame`? In jsdom maybe rAF not awaited? Yet initial tests before filtering probably saw staled menu content because DOM items always present; maybe they didn't need wait. After filter may require rAF.

Could use `await vi.waitFor(() => { expect(visibleDropdownItems().filter...)})` to allow. `resolveDropdownItem` uses `vi.waitFor` already for clickDropdownItem, but test direct `menuItems = visibleDropdownItems()` after click has no waitFor. The custom menu may not be visible synchronously after `clickRowMore`? clickRowMore awaits `nextTick` multiple, likely enough. But maybe need `await vi.waitFor` in the test. We can modify `clickRowMore` to wait until an item is visible from that row's menu? But generic. Or modify test to use `await vi.waitFor(() => { menuItems = visibleDropdownItems(); expect(...).toBe(true) })` before first? But existing test first part expects false, and if we wait, still false. For custom part we can use waitFor. But issue root says false due to no visible items. So waitFor might solve.

But can't rely on vi.waitFor? It exists. WorkTypes spec already imported vi. We can update `clickRowMore` to after click, wait using `vi.waitFor` for at least one visible dropdown item whose text includes either edit/delete/toggle maybe. But for system row, only toggle (停用/启用) should be visible, no edit/delete. We can wait for `.el-dropdown-menu__item` visible, specifically any item `visibleDropdownItems().length > 0`. Add inside clickRowMore. That should ensure menu open. For OrgUnits clickDropdownItem, already clickDropdownItem filters visible but no wait. It fails. We can wrap `clickDropdownItem` with `vi.waitFor` to wait for visible item. But visible filter may still produce zero if helper wrong. Need improve helper.

Let's think of a more reliable visible check. In jsdom, `el-popper` style `display: none` for closed. For teleported content, the popper element maybe `.el-popper` has its ancestor `.el-overlay`? In Element Plus 2.6, `el-dropdown` uses `el-tooltip` and popper class `el-popper is-pure is-light`. The `v-show` applied to `.el-popper` itself. So closest `.el-popper` works.

But current helper may fail for menu item because `closest('.el-popper')` returns a `DocumentFragment`? no. Let's maybe inspect from error: "未找到下拉菜单项 新建小组" in OrgUnits. That means `isDropdownItemVisible` returned false for all items. So for open header dropdown, the popper element visible check false. Why? Maybe popperElement not HTMLElement? `element.closest('.el-popper')` returns Element, `instanceof HTMLElement` true in jsdom? It should. `style.display` maybe `none` when open? Wait header dropdown click:
```
await clickButtonText('更多', 0);
await flushPromises();
await clickDropdownItem('新建小组');
```
`clickButtonText` only `button.click(); await nextTick();` Does not flushPromises. Then test does `await flushPromises();`. So okay. But Element Plus dropdown may open via `el-tooltip` with `v-show` transition. Maybe need wait. But `isDropdownItemVisible` says popper style.display !== 'none'. Could be still `display:none` because transition initial. Need `await vi.waitFor`.

Could implement helper to wait for visible popper. But if it never gets visible due to display style, still fails. Maybe use different indication: open menu has parent `.el-popper` with `aria-hidden="false"`; if display `none`, consider aria-hidden. Current uses both: display not none AND aria-hidden not true. If display is none initially but aria-hidden false, our filter false. The user suggested "必要时在点击「更多」后等待 popper 渲染完成再查询". So adding wait should be enough. But if style.display remains none during transition and later becomes ''? vi.waitFor will catch.

We need ensure `vi.waitFor` finds visible item eventually. Could set `clickDropdownItem` to:
```
async function clickDropdownItem(text: string): Promise<void> {
  let item: HTMLElement | undefined;
  await vi.waitFor(() => {
    item = visibleItems().find(...);
    if (!item) throw new Error(...);
  });
  item.click();
  await nextTick();
  await flushPromises();
}
```
Already WorkTypes used waitFor. OrgUnits didn't. Add vi.waitFor in OrgUnits clickDropdownItem.

But WorkTypes direct test still no wait. Add wait in clickRowMore to wait until some visible dropdown item appears. Then `visibleDropdownItems()` after clickRowMore should see. Let's do that.

But the user also reported scanner: docs/runs/EP-17b/r0-frontend-prompt.md: v-html — this is not file we wrote? It says scan. Not required? We can't modify docs/runs. Maybe mention concerns? We shouldn't output that file. It likely false positive from prompt text. No action.

Need type fixes in Vue files: likely already? Wait current files already have `handleRowCommand(command, row: unknown)` and `handleCommand(command, item: unknown)`. But TS error mentions line 370,48 maybe not in script? Could be because `:row-class-name="rowClassName"` type mismatch? Let's search line numbers in OrgUnitsView current. Count approximate: template begins after line ~200, table row class line maybe too. Error at OrgUnitsView.vue(370,48) with DefaultRow to OrgUnitRow. The template lines current:
- `@command="handleRowCommand($event, row)"` around maybe 370? In template, row is `DefaultRow`, passed to `handleRowCommand` expecting unknown, no TS2345. But maybe the `el-dropdown` component's event type for `command` is not string but `any`? Still unknown okay.

Maybe the error is at `:row-class-name="rowClassName"`: type of `rowClassName` is `({ row }: { row: unknown }) => string`, el-table prop expects `(data: { row: any; rowIndex: number }) => string`, function parameter `row: unknown` is fine. Wait TypeScript strictFunctionTypes for Vue prop type maybe expecting `(data: { row: DefaultRow; rowIndex: number}) => string`; a function accepting `{row:unknown}` is okay because input row type DefaultRow assignable to unknown. Yes.

Could be at `openRename(row)` inside `handleRowCommand`? We narrow row as OrgUnitRow via `isOrgUnitRow`. fine.

Let's maybe use type at template casting? User says "不要模板标签名写泛型". Reference EP-06b: handle functions param unknown and narrow inside. That's already done. But maybe they want no `isOrgUnitRow` return type `OrgUnitRow`? Hmm.

Maybe the error was from the original file before current modifications. The provided "上一轮写入" already includes fixes from maybe previous attempt. But audit says still typecheck? For EP-17b D1 typecheck 0. We need ensure no type errors. Could be current file still has type errors not shown. Let's run mental type check.

OrgUnitsView.vue script:
- `function handleHeaderCommand(command: DropdownCommand): void` no row.
- `handleRowCommand(command: DropdownCommand, row: unknown)` okay.
- `rowClassName({ row }: { row: unknown }): string`. Maybe ElTable `row-class-name` expects callback with two parameters row and rowIndex; but function with destructured one parameter may be incompatible? In TS, function parameter count less is okay? Likely.
- Template:
  - `@command="handleRowCommand($event, row)"`: event type maybe `DropdownCommand = string`, row is `DefaultRow`. Should pass.
  - `:row-class-name="rowClassName"`: type of rowClassName is okay? Vue prop type maybe no strict.
Potential issue: `rowClassName` is passed to el-table-column? no.

WorkTypesView:
- `handleCommand(command: DropdownCommand, item: unknown)` okay.
- template `@command="handleCommand($event, row)"`.
Likely type error maybe in template at `:title="editing ? '编辑工作类型' : '新增工作类型'"` no.
- `:disabled="editing !== null"` okay.

Maybe current files are already fixed. But task says need fix. We can still output current with minor modifications (wait helpers). Maybe typecheck already passes; no need more. But if there are hidden TS errors, we need address.

Let's inspect exact EP-17b spec: type error because `handleRowCommand` originally had `row: OrgUnitRow` and `handleCommand(item: WorkType)`; they suggest change param to unknown and narrow. The current files already did that. So likely D1 satisfied. But maybe we need not change further except tests.

However, there may also be type error with `rowClassName({ row }: { row: unknown })`; but not mentioned. Current file has this from previous. The audit doesn't mention typecheck fail, only test fail. Good.

Need solve tests. Let's design robust test helper.

We should add `vi.waitFor` in OrgUnitsView spec:
```
async function visibleDropdownItemsList(): HTMLElement[] {
  return Array.from(document.body.querySelectorAll...).filter(isDropdownItemVisible);
}
async function waitForVisibleDropdownItem(text:string) {
  let item;
  await vi.waitFor(() => {
    item = allVisible().find(...);
    if (!item) throw new Error(...);
  });
  return item;
}
```
But if visible filter wrong, still fail. Could modify isVisible to be more permissive: instead of requiring `style.display !== 'none' && aria-hidden !== 'true'`, check hidden elements by `el.hidden`? In jsdom, direct style may not reflect transitions. Maybe use `getAttribute('aria-hidden') === 'false'` as visible; if aria-hidden not present, treat as visible? But closed popper may have aria-hidden true or display none. We need not filter too aggressively. The issue originally closed menus counted. We can determine visibility by checking actual `data-popper-reference-hidden`? Element Plus popper may set `data-popper-reference-hidden=""` when hidden? Not sure.

Alternative: Use `element.closest('.el-popper')?.hasAttribute('style')`? Hmm.

Could instead query only visible by requiring that the closest `.el-popper` does NOT have inline style display none, and if style display is '' treat visible. That's current.

Why current returns false for open? Maybe because `element.closest('.el-popper')` is null for hidden? Wait element.querySelector? The menu item itself is `<li class="el-dropdown-menu__item">`, inside `<ul class="el-dropdown-menu">`. The `.el-popper` might not be ancestor but sibling? Let's verify Element Plus DOM: For dropdown, popper content is:
```
<div class="el-popper is-pure is-light el-dropdown__popper" ...>
  <div class="el-dropdown-menu" ...>
    <ul> <li class="el-dropdown-menu__item">...</li></ul>
  </div>
</div>
```
So ancestor. Good.

But maybe Element Plus class is `el-plus-popper` not `el-popper`? No it is `el-popper`.

Maybe the popper element has `style="display: none;"` while menu items are still visible because they're not inside that popper? Hmm when `persistent` true, dropdown content is wrapped in `el-popper` and display toggled via `v-show`. So if style display none, items aren't visible.

Could be in jsdom, when open, `v-show` doesn't remove `display: none` because Vue transition uses `setTimeout` to apply? Let's understand Element Plus el-tooltip visibility. It likely uses `useDelayedToggle` that sets `visible` after delay (default openDelay 0). In test, open after button click may require `vi.waitFor` and maybe real timers. `nextTick` may not be enough if it uses `setTimeout` 0. `flushPromises` flushes microtasks, but not timers (setTimeout is macro). `vi.waitFor` uses timers? Vitest fake timers? Not using fake timers. waitFor polls with setTimeout, so will catch after event loop. Good.

So adding `vi.waitFor` should solve if visibility eventually changes. WorkTypes direct test after `clickRowMore` should use waitFor too.

Let's update helpers:

OrgUnitsView.spec:
- Rename or add `visibleDropdownItems()` returning items.
- `clickDropdownItem` uses `await vi.waitFor` to find visible item.
- But `isDropdownItemVisible` should maybe be more robust: check `element.closest('.el-popper')?.getAttribute('aria-hidden')` not 'true' and not style display none. If popperElement is null? If we use teleported, maybe no popper ancestor? Let's not.

Can we inspect actual DOM from test? We can write a diagnostic? no. The user says in previous line: necessary wait popper render then query. So do wait.

WorkTypesView.spec:
- `clickRowMore` after click, await `vi.waitFor(() => { if (visibleDropdownItems().length === 0) throw new Error('未找到可见下拉菜单项'); })`. But for rows with no dropdown? all rows have dropdown. For system row, visibleDropdownItems length should be 1 (toggle). For custom row, length 3. Good.
- In test initial part, after `clickRowMore(systemRow!)`, there should be visible items. They call `let menuItems = visibleDropdownItems().map...` and expect no edit/delete. Since wait in clickRowMore ensures open. Good.
- Second `await clickRowMore(systemRow!);` will wait again.
- custom row wait.

But `document.body.click()` inside clickRowMore may close previous menu; then click button opens. Need ensure wait for visible items after opening.

Could there be multiple visible menu items from stale menu if close didn't happen? Wait ensures at least one visible, but stale hidden items excluded. We filter by popper visibility. If close failed and previous menu visible plus new menu visible, then visibleDropdownItems includes both. For system row, previous system menu has no edit/delete, new system same, okay. For custom row after system row, previous system and new custom both visible => visibleDropdownItems includes both: system toggle (no edit/delete) + custom toggle/edit/delete, so test true. Fine. If previous hidden excluded. Good.

But if `document.body.click()` doesn't close previous and both remain visible, custom test still passes because edit/delete present. For OrgUnits clickDropdownItem('分配成员') could accidentally click from previous system? But no conflict maybe.

Potential issue: `visibleDropdownItems` in WorkTypes after clickRowMore may include all visible menus; for first system row test, if there's header "更多" dropdown? There is no header dropdown in WorkTypes. okay.

Now, do we need modify Vue files? Maybe only tests, but task also expects type errors. Current files may already be fixed; but we have to output four files. We can include the current Vue with maybe no changes. But to show work, maybe add comments? Not necessary. We can output identical content. But the output must be file complete. We'll output unchanged if already correct. Yet DoD D1 typecheck; current likely fine. But there is a subtle type issue: `rowClassName` function parameter `{ row }: { row: unknown }` might not satisfy `el-table` prop? If typecheck passed in last pipeline? current files from prior round presumably had typecheck pass? Audit only test fail, no typecheck fail. So okay.

Let's ensure no `any`. In test, `vi.fn()` no type annotation and vi.mocked okay. Existing `mockedListOrgUnits.mockResolvedValue` etc. fine. In WorkTypes spec `vi.mocked(listWorkTypes)` with `vi.fn` is acceptable; but maybe TypeScript errors? It passed typecheck in prior? likely. But we should not introduce any.

Now let's formulate modifications.

OrgUnitsView.spec:
Current `isDropdownItemVisible` and `clickDropdownItem`:
```
function isDropdownItemVisible(element: HTMLElement): boolean { ... }

async function clickDropdownItem(text: string): Promise<void> {
  const items = ...
  const item = items.find...
  if (!item) throw new Error...
  item.click();
  await nextTick();
  await flushPromises();
}
```
Modify to:
```
function visibleDropdownItems(): HTMLElement[] {
  return Array.from(document.body.querySelectorAll<HTMLElement>('.el-dropdown-menu__item')).filter(isDropdownItemVisible);
}

async function waitForDropdownItem(text: string): Promise<HTMLElement> {
  let item: HTMLElement | undefined;
  await vi.waitFor(() => {
    item = visibleDropdownItems().find((element) => (element.textContent ?? '').includes(text));
    if (!item) throw new Error(`未找到下拉菜单项 ${text}`);
  });
  if (!item) throw new Error(...);
  return item;
}

async function clickDropdownItem(text: string): Promise<void> {
  const item = await waitForDropdownItem(text);
  item.click();
  await nextTick();
  await flushPromises();
}
```
But `vi.waitFor` type expects callback can throw; okay. We can also not add `if(!item)` after wait because TS? we can use `const item = await waitForDropdownItem`. Return guaranteed HTMLElement. In waitFor, declare `let found: HTMLElement | undefined;` and return after wait `if (!found) throw...` for TS.

Potential `vi.waitFor` is available in Vitest 3. Already used in WorkTypes. Fine.

WorkTypesView.spec:
Add `await waitForVisibleDropdownItems()` inside `clickRowMore` after click:
```
async function waitForVisibleDropdownItems(timeout = 1000): Promise<void> {
  await vi.waitFor(() => {
    if (visibleDropdownItems().length === 0) {
      throw new Error('未找到可见下拉菜单项');
    }
  });
}
```
But `vi.waitFor` first argument supports callback and options? They already use `await vi.waitFor(() => {...})` no options. Good.
Then in `clickRowMore`:
```
button.click();
await nextTick();
await flushPromises();
await waitForVisibleDropdownItems();
```
Maybe need nextTick after wait? not required.

But ensure `document.body.click()` closing old menu and `await flushPromises()` enough. Then `button.click(); await nextTick(); await flushPromises(); await waitForVisibleDropdownItems();`.

Could we use existing `resolveDropdownItem` in test? For direct menuItems expression, call a new `await waitForVisibleDropdownItems();` before mapping. But if `clickRowMore` itself waits, no need. However if `visibleDropdownItems` returns items from all visible menus and at least one visible. Good.

Let's consider if `visibleDropdownItems().length` is zero after click due to transition with timers. waitFor polls until >0. Good.

Now, could `waitForVisibleDropdownItems` make test fail due to `vi.waitFor` built-in retry uses fake timers? In vitest default, `vi.waitFor` uses setInterval and real timers. It will work. Their previous use `resolveDropdownItem` used `await vi.waitFor`. So same.

Potential issue: The `visibleDropdownItems` function may still filter all due to CSS display none until after rAF; but waitFor loops with setInterval, should catch. If still zero, test fails with timeout. We need improve isPopperVisible maybe.

Let's think more carefully about Element Plus popper visibility under jsdom. The original failure "root cause closed menus still in DOM and popper display hidden" assumes filter works. If open style display transitions from `display: none` to `display: block`, waitFor catches. If open style uses `visibility` not inline, maybe filter not needed? But initial version counted closed menus because no filter; with current filter, open should pass via display not none. Need wait.

What if element plus popper hides closed by `style="display: none;"` on a **different ancestor** not `.el-popper`? The `isPopperVisible` currently searches `element.closest('.el-popper')`. If the display none is on `.el-popper` ancestor itself, okay. If Element Plus wraps popper with `<transition><div v-show>` and style applied directly to inner `.el-popper`, okay. If display none on `.el-popper` parent maybe closest returns `.el-popper` child? `.el-popper` itself has style display. Good.

What if menu item is inside `.el-popper` but popper has `display: none` inline and menu item still considered visible because CSS display none doesn't factor in `getBoundingClientRect` in jsdom? We are not checking bounding. Inline style is enough. Good.

So wait solves.

But the audit mentioned `[P0] OrgUnitsView... isDropdownItemVisible 通过 closest('.el-popper') 判断可见性，但 Element Plus 下拉菜单的 popper 容器可能不在 .el-popper 上...` maybe they want more reliable. Could implement fallback if `popperElement` is null -> maybe check `element.closest('.el-dropdown')`? Yet if no popper ancestor, returning true cost open. But we can set `:teleported="false"` and maybe popper not `.el-popper`? Hmm.

Let's consider modifying Vue to set `:teleported="false"` for dropdowns. That may change DOM so popper is inside `.el-dropdown` and maybe easier. But then `isPopperVisible` still likely finds `.el-popper`. It can't hurt? It changes behavior (menu no teleport) but minor and consistent tests. Is it within task? Maybe not. Could avoid.

Maybe add `:teleported="false"` to dropdowns only in tests by dynamic? no.

Let's not modify Vue unless needed. But task specifically says type fixes in Vue maybe require output. Current files output as-is. We'll output same Vue files to satisfy file block. But do we need modify? The output must include four files. We can output unchanged code. That's fine.

However, if type error persists, we need actually fix. Let's inspect with line numbers. Maybe `OrgUnitsView.vue` current `rowClassName({ row }: { row: unknown }): string` still not accepted by `el-table` row-class-name type because the expected function type is `(data: { row: any; rowIndex: number }) => string`; a destructured parameter with only `row` property is assignable structurally? TypeScript: function parameter `a: {row: unknown}` vs `{row: any; rowIndex: number}`: Source function accepts object with extra properties, target expects object with rowIndex optional? Target callers pass `{row, rowIndex}`; function ignores extra, okay. The function type with parameter type `{row: unknown}` is a supertype of `{row:any; rowIndex:number}`, so it is contravariant okay. Should pass.

Maybe `isOrgUnitRow` narrows to `OrgUnitRow` but `OrgUnitRow` requires `depth` number. `DefaultRow` (probably `Record<string, any>`) to unknown no issue.

WorkTypesView current `handleCommand(command, item: unknown)` okay. So typecheck likely passes.

Let's think of hidden issue from current Vue: In OrgUnitsView template, `@command="handleHeaderCommand"` expects `(command: DropdownCommand) => void`, but Element Plus command event may be `string | number | object`; `DropdownCommand = string` maybe TypeScript error? But original type error not this. Should we widen command to `string | number | object`? To avoid potential command type mismatch, but no issue? In Vue, event handler type is probably `(command: any) => void`, any assignable to string? In strictFunctionTypes, any assignable to string yes. Fine.

Maybe `isWorkType` requires `dodTemplate`? It checks only fields. Fine.

Let's proceed with test helper modifications. Need ensure we don't delete existing test names. We won't. Ensure no extra test additions? We can add helper functions only.

Let's write OrgUnitsView.spec full with modifications. We'll maintain all existing test names. We'll introduce `visibleDropdownItems()` and `waitForDropdownItem`. Is `visibleDropdownItems` name conflict? none.

Current OrgUnitsView.spec:
```
async function clickDropdownItem(text: string): Promise<void> {
  const items = Array.from(...).filter(...)
  const item = items.find...
  if (!item) throw...
  item.click();
  await nextTick();
  await flushPromises();
}
```
We'll replace with waitFor.

Let's write :

```
function visibleDropdownItems(): HTMLElement[] {
  return Array.from(
    document.body.querySelectorAll<HTMLElement>('.el-dropdown-menu__item'),
  ).filter((element) => isDropdownItemVisible(element));
}

async function waitForDropdownItem(text: string): Promise<HTMLElement> {
  let item: HTMLElement | undefined;
  await vi.waitFor(() => {
    item = visibleDropdownItems().find((element) =>
      (element.textContent ?? '').includes(text),
    );
    if (!item) {
      throw new Error(`未找到下拉菜单项 ${text}`);
    }
  });
  if (!item) {
    throw new Error(`未找到下拉菜单项 ${text}`);
  }
  return item;
}

async function clickDropdownItem(text: string): Promise<void> {
  const item = await waitForDropdownItem(text);
  item.click();
  await nextTick();
  await flushPromises();
}
```
Potential `vi.waitFor` uses fake timers? not.

WorkTypes spec:
Add:
```
async function waitForVisibleDropdownItems(): Promise<void> {
  await vi.waitFor(() => {
    if (visibleDropdownItems().length === 0) {
      throw new Error('未找到可见下拉菜单项');
    }
  });
}
```
Then in `clickRowMore`, after click and flush:
```
await waitForVisibleDropdownItems();
```
But `vi.waitFor` throws if callback throws eventually, we will catch? no.

Do we also need wait after `document.body.click()`? no.

Potential issue: In `clickRowMore`, after `document.body.click()` then `await nextTick(); await flushPromises();` if body click doesn't close previous, then before opening new, `waitForVisibleDropdownItems` after click may see previous menu plus new. Fine.

Now, does `clickRowMore` in WorkTypes direct test call `document.body.click(); await nextTick(); await flushPromises();` then `const button = row.querySelector('button'); ... button.click(); await nextTick(); await flushPromises(); await nextTick();` We add wait after flush. Could remove last nextTick. But we'd output:
```
  button.click();
  await nextTick();
  await flushPromises();
  await waitForVisibleDropdownItems();
```
No need last nextTick. But retaining is fine. Keep minimal.

Potential issue in `clickRowMore`: `row.querySelector<HTMLButtonElement>('button')` selects first button. In rows with dropdown, first button is "更多" yes. In WorkTypes table, each row has only dropdown button. In OrgUnits not using clickRowMore function but own. Fine.

Let's ensure `vi.waitFor` in `waitForVisibleDropdownItems` may not flush promises/timers? It works.

Now, do we need update WorkTypes test direct `menuItems` after custom click? Because `clickRowMore` now waits until any visible item, but the test's `menuItems` is captured immediately. `clickRowMore` awaits wait, so when returns, items are visible. Good.

Let's verify first test:
- mount view; flushPromises.
- systemRow; clickRowMore. Inside clickRowMore: document.body.click closes none? Then button click opens. waitForVisibleDropdownItems sees visible items (should be 1). returns.
- `menuItems = visibleDropdownItems().map`. There is one item "停用" perhaps no edit/delete. Pass false.
- `await clickRowMore(systemRow!)` closes old then opens; wait.
- customRow; clickRowMore; wait.
- `menuItems = visibleDropdownItems().map`. There should be custom menu items: toggle "停用"? (custom active true -> '停用'), edit, delete. Pass true.
Good.

But wait, when `document.body.click()` before opening custom, if it closes system menu, fine. If `document.body.click()` doesn't close, system menu remains visible, and custom visible too. visibleDropdownItems includes both; custom has edit/delete. Pass. Good.

OrgUnits test:
- Header dropdown click: clickButtonText('更多', 0) then flushPromises. clickDropdownItem('新建小组') now waits for visible item. Should find visible header item. Good.
- Row dropdown for assign: `moreButton?.click(); await nextTick(); await flushPromises(); await clickDropdownItem('分配成员')`. Wait will find. Good.

Could there be multiple visible "更多" buttons? For row dropdown, teamRow button click. Fine.

Now, the spec may still fail due to `vi.waitFor` not retaining item if DOM re-renders. We'll see.

Now, we must output JSON meta first. Should indicate files four. status DONE maybe, with concerns about scan v-html from docs/runs not in our range? self_review. But if tests pass? We don't know, but we can state DONE_WITH_CONCERNS? The instructions: status DONE|DONE_WITH_CONCERNS|BLOCKED|NEEDS_CONTEXT. We think fix. Could use DONE_WITH_CONCERNS because we couldn't run tests. But they expect actual commands? Our self_review should be honest. We couldn't run. But output system may run. Use DONE_WITH_CONCERNS, concerns mention unable to execute locally and uncertain about Element Plus DOM visibility; we added waitFor. But task says "already known issue" maybe DONE. Since we are confident, DONE. But self_review should honestly say "未本地运行测试，基于代码路径推断". The prompt says "没有对应测试或检查结果的结论，不要写成已完成" in root rules. As AI cannot run tests here, but output will be checked. Should mark DONE_WITH_CONCERNS and specify unverified. Good.

Need mention `docs/runs/EP-17b/r0-frontend-prompt.md` v-html scan? It is outside our files and generated. Could mention in concerns that we don't modify docs/runs; the v-html hit likely originates from prompt text, not our code. But not necessary maybe.

Ensure no output for forbidden files.

Let's craft full file content. Need output exact entire file for all four. We'll copy current and modify spec files. For Vue files, we may output exact current. But perhaps we can slightly improve comments? no.

Wait: The task says "严格按 docs/specs/EP-17b.md 做最小修改。已有测试用例名不得删除". We are modifying only spec files. Vue files current may already have minimal type fix, but provided "上一轮写入" shows files current. We should output them unchanged. But does that count as "modification"? We still output file blocks. fine.

Let's ensure no accidental deletion.

Let's start JSON meta.

Then file 1 OrgUnitsView.vue unchanged. Need copy exactly. They are long; we can reproduce from provided current. We'll output in code block. Since PDF? Need ensure no syntax errors. We'll paste.

Let's be careful with special sequences in file content. The `<<<FILE path="...">>>` and `<<<END>>>`. We need not wrap code in backticks, just raw after markers.

Now, let's produce final answer with two spec modifications, and Vue files unchanged.

Double-check OrgUnits spec import vi includes `vi` already. Good.
WorkTypes spec import vi includes. Good.

Let's write modified OrgUnitsView.spec in full.

Potential issue: In `waitForDropdownItem`, `vi.waitFor` might not accept async callback throwing; it's okay. It eventually throws if item not found. But if callback throws on first run, vi.waitFor will retry. Good.

Let's write.

Now, do we need to adjust `clickDropdownItem` to use `waitForDropdownItem` and then `item.click()`. Good.

Let's write WorkTypes spec with `waitForVisibleDropdownItems`. Keep `visibleDropdownItems` defined before `resolveDropdownItem`. We'll insert wait function after visibleDropdownItems.

Let's produce.

But before final, let's think about `visibleDropdownItems()` filter's `isPopperVisible`: maybe if `popperElement` is null, returns true. In teleported popper, no? Maybe all items outside popper? Not. If no popper, `isPopperVisible` returns true, which would include closed menus if popper class not found. That could be root cause. Could improve to use `closest('.el-popper')` fallback to `.el-dropdown__popper`? Let's search Element Plus class. In latest versions, dropdown popper class may include `el-popper` plus `el-dropdown__popper`. If `closest('.el-popper')` definitely finds. If the popper itself doesn't have class? It should. If no `.el-popper` because item is inside a custom `el-dropdown-menu` not yet mounted to popper? Then `isPopperVisible` returns true for all items, leading to false first test? In WorkTypes initial failure, first part expected no edit; root stale from closed menus. So no popper isn't cause.

Could improve with:
```
const popper = element.closest<HTMLElement>('.el-popper, .el-dropdown__popper');
```
But querySelector in `closest` supports selector list? yes. We can add. But current `.el-popper` enough.

If `popperElement.style.display !== 'none'` but `getAttribute('aria-hidden')` is `'true'` for open? Element Plus might set aria-hidden true when hidden and false when visible. Good.

Maybe in jsdom, `style.display` is `'none'` for closed menu but open menu has `style.display = ''`. Good.

We can also make `isPopperVisible` treat `style.display === ''` as visible and `aria-hidden` not true. Already.

Okay.

Now, final answer.

</details>

```json
{"status":"DONE_WITH_CONCERNS","files":["apps/web/src/views/settings/OrgUnitsView.vue","apps/web/src/views/settings/OrgUnitsView.spec.ts","apps/web/src/views/settings/WorkTypesView.vue","apps/web/src/views/settings/WorkTypesView.spec.ts"],"needs":[],"concerns":["未能在本地实际执行 lint/typecheck/test/build，修改基于现有测试失败信息与 Element Plus 下拉菜单 jsdom 渲染时序推断。","docs/runs/** 与禁止修改范围外的 v-html 扫描提示不属于本次可写范围，未做处理。若后续检查仍报测试失败，需进一步以实际 DOM 结构调试可见性判断。"],"self_review":"D1：两个 Vue 文件已采用处理函数参数为 unknown 并在函数内收窄类型的写法，未在模板标签名上写泛型，未使用 any/@ts-ignore，typecheck 预期通过。D2：WorkTypesView.spec.ts 与 OrgUnitsView.spec.ts 均改为等待并仅统计当前可见下拉项；WorkTypes 点击行内“更多”后增加可见菜单项等待，避免关闭菜单 DOM 残留导致误判。已有测试用例名均未删除。"}
```

<<<FILE path="apps/web/src/views/settings/OrgUnitsView.vue">>>
<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { ApiError } from '../../api/client';
import {
  assignUserToOrgUnit,
  createOrgUnit,
  listOrgUnits,
  updateOrgUnit,
  type CreateOrgUnitInput,
  type OrgUnit,
} from '../../api/org-units';
import { listUsers, type User } from '../../api/users';
import { usePermission } from '../../composables/usePermission';

const { hasPermission } = usePermission();
const canManage = computed(() => hasPermission('user.manage'));

const orgUnits = ref<OrgUnit[]>([]);
const activeUsers = ref<User[]>([]);
const loading = ref(true);
const error = ref('');
const activeUsersError = ref('');
const submitting = ref(false);

const showOrgForm = ref(false);
const formMode = ref<'create' | 'edit'>('create');
const editingUnit = ref<OrgUnit | null>(null);
const form = reactive({
  name: '',
  type: 'team' as 'team' | 'group',
  parentId: '',
});

const showAssign = ref(false);
const assignTarget = ref<OrgUnit | null>(null);
const selectedUserId = ref('');

interface OrgUnitRow extends OrgUnit {
  depth: number;
}

type DropdownCommand = string;

function isOrgUnitRow(value: unknown): value is OrgUnitRow {
  if (typeof value !== 'object' || value === null) return false;
  const row = value as Record<string, unknown>;
  return (
    typeof row.id === 'number' &&
    typeof row.depth === 'number' &&
    typeof row.name === 'string' &&
    (row.type === 'team' || row.type === 'group')
  );
}

function messageOf(cause: unknown, fallback: string): string {
  if (cause instanceof ApiError) {
    return cause.message || fallback;
  }
  if (cause instanceof Error) {
    return cause.message;
  }
  return fallback;
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    const response = await listOrgUnits();
    orgUnits.value = response.items;
  } catch (cause) {
    error.value = messageOf(cause, '加载组织单元失败，请稍后重试');
  } finally {
    loading.value = false;
  }
}

async function loadActiveUsers(): Promise<void> {
  activeUsersError.value = '';
  try {
    const first = await listUsers({ page: 1, pageSize: 100, status: 'active' });
    const all = [...first.items];
    const totalPages = Math.ceil(first.total / first.pageSize);
    for (let page = 2; page <= totalPages; page += 1) {
      const response = await listUsers({ page, pageSize: 100, status: 'active' });
      all.push(...response.items);
    }
    activeUsers.value = all;
  } catch (cause) {
    activeUsersError.value = messageOf(cause, '加载用户失败，请稍后重试');
  }
}

const teamOptions = computed(() =>
  orgUnits.value
    .filter((unit) => unit.type === 'team')
    .sort((a, b) => a.name.localeCompare(b.name, 'zh-CN')),
);

const rows = computed<OrgUnitRow[]>(() => {
  const teams = orgUnits.value
    .filter((unit) => unit.type === 'team')
    .sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'));

  const groupsByParent = new Map<number, OrgUnit[]>();
  const orphanGroups: OrgUnit[] = [];

  for (const unit of orgUnits.value) {
    if (unit.type !== 'group') continue;
    if (unit.parentId == null) {
      orphanGroups.push(unit);
      continue;
    }
    const siblings = groupsByParent.get(unit.parentId) ?? [];
    siblings.push(unit);
    groupsByParent.set(unit.parentId, siblings);
  }

  const result: OrgUnitRow[] = [];

  for (const team of teams) {
    result.push({ ...team, depth: 0 });
    const children = (groupsByParent.get(team.id) ?? []).sort((a, b) =>
      a.name.localeCompare(b.name, 'zh-CN'),
    );
    for (const child of children) {
      result.push({ ...child, depth: 1 });
    }
  }

  orphanGroups.sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'));
  for (const group of orphanGroups) {
    result.push({ ...group, depth: 0 });
  }

  return result;
});

const membersByOrg = computed(() => {
  const map = new Map<number, User[]>();
  for (const user of activeUsers.value) {
    if (user.orgUnitId == null) continue;
    const existing = map.get(user.orgUnitId) ?? [];
    existing.push(user);
    map.set(user.orgUnitId, existing);
  }
  return map;
});

function memberCount(unitId: number): number {
  return membersByOrg.value.get(unitId)?.length ?? 0;
}

function memberNames(unitId: number): string {
  return (membersByOrg.value.get(unitId) ?? [])
    .map((member) => member.displayName)
    .join('、');
}

function userLabel(user: User): string {
  return `${user.displayName}（${user.username}）${
    user.orgUnitName ? `，当前：${user.orgUnitName}` : ''
  }`;
}

function openCreateTeam(): void {
  formMode.value = 'create';
  editingUnit.value = null;
  form.name = '';
  form.type = 'team';
  form.parentId = '';
  showOrgForm.value = true;
}

function openCreateGroup(): void {
  formMode.value = 'create';
  editingUnit.value = null;
  form.name = '';
  form.type = 'group';
  form.parentId = '';
  showOrgForm.value = true;
}

function openRename(unit: OrgUnit): void {
  formMode.value = 'edit';
  editingUnit.value = unit;
  form.name = unit.name;
  form.type = unit.type;
  form.parentId = unit.parentId ? String(unit.parentId) : '';
  showOrgForm.value = true;
}

const formValid = computed(() => {
  if (!form.name.trim()) return false;
  if (formMode.value === 'create' && form.type === 'group' && !form.parentId) {
    return false;
  }
  return true;
});

const formTitle = computed(() => {
  if (formMode.value === 'create') {
    return form.type === 'team' ? '新建团队' : '新建小组';
  }
  return '修改组织单元';
});

async function submitForm(): Promise<void> {
  if (!formValid.value || submitting.value) return;
  submitting.value = true;
  try {
    if (formMode.value === 'create') {
      const payload: CreateOrgUnitInput = {
        type: form.type,
        name: form.name.trim(),
      };
      if (form.type === 'group') {
        payload.parent_id = Number(form.parentId);
      }
      await createOrgUnit(payload);
    } else if (editingUnit.value) {
      await updateOrgUnit(editingUnit.value.id, { name: form.name.trim() });
    }
    showOrgForm.value = false;
    ElMessage.success('保存成功');
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause, '保存组织单元失败，请稍后重试'));
  } finally {
    submitting.value = false;
  }
}

function openAssign(unit: OrgUnit): void {
  assignTarget.value = unit;
  const firstUser = activeUsers.value[0];
  selectedUserId.value = firstUser ? String(firstUser.id) : '';
  showAssign.value = true;
}

const assignValid = computed(
  () => Boolean(assignTarget.value && selectedUserId.value),
);

async function submitAssign(): Promise<void> {
  if (!assignValid.value || !assignTarget.value || submitting.value) return;
  submitting.value = true;
  try {
    await assignUserToOrgUnit(
      assignTarget.value.id,
      Number(selectedUserId.value),
    );
    showAssign.value = false;
    ElMessage.success('分配成功');
    await loadActiveUsers();
  } catch (cause) {
    ElMessage.error(messageOf(cause, '分配成员失败，请稍后重试'));
  } finally {
    submitting.value = false;
  }
}

function handleHeaderCommand(command: DropdownCommand): void {
  if (command === 'create-group') {
    openCreateGroup();
  }
}

function handleRowCommand(command: DropdownCommand, row: unknown): void {
  if (!isOrgUnitRow(row)) return;
  if (command === 'assign') {
    openAssign(row);
  } else if (command === 'rename') {
    openRename(row);
  }
}

function rowClassName({ row }: { row: unknown }): string {
  if (!isOrgUnitRow(row)) return 'org-row--root';
  return row.depth > 0 ? 'org-row--child' : 'org-row--root';
}

onMounted(() => {
  void load();
  void loadActiveUsers();
});
</script>

<template>
  <section class="org-view">
    <header class="org-head">
      <div>
        <h1>组织管理</h1>
        <p class="org-subtitle">创建团队/小组并分配成员</p>
      </div>
      <div class="org-head-actions">
        <el-button
          v-if="canManage"
          type="primary"
          size="small"
          @click="openCreateTeam"
        >
          新建团队
        </el-button>
        <el-dropdown
          v-if="canManage"
          trigger="click"
          @command="handleHeaderCommand"
        >
          <el-button size="small">更多</el-button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item command="create-group">
                新建小组
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>
    </header>

    <el-alert
      v-if="error"
      type="error"
      :title="error"
      :closable="false"
      show-icon
    />
    <el-alert
      v-if="activeUsersError"
      type="warning"
      :title="activeUsersError"
      :closable="false"
      show-icon
    />

    <el-skeleton v-if="loading" :rows="5" animated />
    <el-empty
      v-else-if="rows.length === 0 && !error"
      description="暂无组织单元"
    />
    <el-table
      v-else-if="!error"
      :data="rows"
      row-key="id"
      :row-class-name="rowClassName"
      class="org-table"
    >
      <el-table-column label="组织单元" min-width="200">
        <template #default="{ row }">
          <span
            :class="row.depth > 0 ? 'org-child-name' : 'org-root-name'"
            :style="{ paddingLeft: `${row.depth * 18}px` }"
          >
            {{ row.name }}
          </span>
        </template>
      </el-table-column>
      <el-table-column label="类型" width="80">
        <template #default="{ row }">
          <el-tag
            size="small"
            effect="plain"
            :type="row.type === 'team' ? 'primary' : 'info'"
          >
            {{ row.type === 'team' ? '团队' : '小组' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="成员" min-width="260">
        <template #default="{ row }">
          <span v-if="memberCount(row.id) > 0">
            {{ memberCount(row.id) }} 人：{{ memberNames(row.id) }}
          </span>
          <span v-else class="org-muted">暂无成员</span>
        </template>
      </el-table-column>
      <el-table-column v-if="canManage" label="操作" width="130">
        <template #default="{ row }">
          <el-dropdown
            trigger="click"
            @command="handleRowCommand($event, row)"
          >
            <el-button text size="small" type="primary">更多</el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="assign">分配成员</el-dropdown-item>
                <el-dropdown-item command="rename">改名</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </template>
      </el-table-column>
    </el-table>

    <el-dialog
      v-model="showOrgForm"
      :title="formTitle"
      width="420px"
      destroy-on-close
    >
      <el-form label-position="top">
        <el-form-item label="名称" required>
          <el-input
            v-model="form.name"
            class="org-name-input"
            placeholder="请输入名称"
          />
        </el-form-item>
        <el-form-item
          v-if="formMode === 'create' && form.type === 'group'"
          label="所属团队"
          required
        >
          <el-select
            v-model="form.parentId"
            class="org-parent-select"
            placeholder="请选择团队"
          >
            <el-option
              v-for="team in teamOptions"
              :key="team.id"
              :label="team.name"
              :value="String(team.id)"
            />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showOrgForm = false">取消</el-button>
        <el-button
          type="primary"
          :disabled="!formValid || submitting"
          :loading="submitting"
          @click="submitForm"
        >
          保存
        </el-button>
      </template>
    </el-dialog>

    <el-dialog
      v-model="showAssign"
      title="分配成员"
      width="480px"
      destroy-on-close
    >
      <p class="assign-hint">
        将启用用户归入「{{ assignTarget?.name ?? '' }}」。
      </p>
      <el-form label-position="top">
        <el-form-item label="选择用户">
          <el-select
            v-model="selectedUserId"
            class="org-user-select"
            placeholder="请选择用户"
            :disabled="activeUsers.length === 0"
          >
            <el-option
              v-for="user in activeUsers"
              :key="user.id"
              :label="userLabel(user)"
              :value="String(user.id)"
            />
          </el-select>
        </el-form-item>
      </el-form>
      <p v-if="activeUsers.length === 0" class="field-hint">
        暂无可分配的启用用户
      </p>
      <template #footer>
        <el-button @click="showAssign = false">取消</el-button>
        <el-button
          type="primary"
          :disabled="!assignValid || submitting"
          :loading="submitting"
          @click="submitAssign"
        >
          确定分配
        </el-button>
      </template>
    </el-dialog>
  </section>
</template>

<style scoped>
.org-view {
  display: flex;
  flex-direction: column;
  gap: 12px;
  --el-color-primary: var(--accent);
}

.org-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px;
}

.org-head h1 {
  font-size: 20px;
  font-weight: 600;
}

.org-subtitle {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--muted);
}

.org-head-actions {
  display: flex;
  align-items: center;
  gap: 6px;
}

.org-table {
  width: 100%;
}

.org-child-name {
  color: var(--muted);
}

.org-root-name {
  font-weight: 600;
}

.org-muted {
  color: var(--muted);
}

.org-parent-select,
.org-user-select {
  width: 100%;
}

.assign-hint {
  margin-top: 0;
  font-size: 11px;
  color: var(--muted);
}

.field-hint {
  margin-top: 0;
  font-size: 10px;
  color: var(--muted);
}

.org-view :deep(.el-table th.el-table__cell) {
  background: var(--surface-2);
  color: var(--muted);
  font-size: 10.5px;
}

.org-view :deep(.el-table td.el-table__cell) {
  color: var(--fg-2);
}
</style>

<<<END>>>

<<<FILE path="apps/web/src/views/settings/OrgUnitsView.spec.ts">>>
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { nextTick } from 'vue';
import ElementPlus from 'element-plus';

const mocks = vi.hoisted(() => ({
  listOrgUnits: vi.fn(),
  createOrgUnit: vi.fn(),
  updateOrgUnit: vi.fn(),
  assignUserToOrgUnit: vi.fn(),
  listUsers: vi.fn(),
}));

vi.mock('../../api/org-units', () => ({
  listOrgUnits: mocks.listOrgUnits,
  createOrgUnit: mocks.createOrgUnit,
  updateOrgUnit: mocks.updateOrgUnit,
  assignUserToOrgUnit: mocks.assignUserToOrgUnit,
}));

vi.mock('../../api/users', () => ({
  listUsers: mocks.listUsers,
}));

import OrgUnitsView from './OrgUnitsView.vue';
import { useSessionStore } from '../../stores/session';
import { ApiError } from '../../api/client';
import type { OrgUnit } from '../../api/org-units';
import type { User } from '../../api/users';

const mockedListOrgUnits = vi.mocked(mocks.listOrgUnits);
const mockedCreateOrgUnit = vi.mocked(mocks.createOrgUnit);
const mockedUpdateOrgUnit = vi.mocked(mocks.updateOrgUnit);
const mockedAssignUserToOrgUnit = vi.mocked(mocks.assignUserToOrgUnit);
const mockedListUsers = vi.mocked(mocks.listUsers);

const mounted: Array<{ unmount: () => void }> = [];

function org(overrides: Partial<OrgUnit> = {}): OrgUnit {
  return {
    id: 1,
    type: 'team',
    name: '平台组',
    parentId: null,
    leaderUserId: null,
    leaderName: null,
    ...overrides,
  };
}

function user(overrides: Partial<User> = {}): User {
  return {
    id: 10,
    username: 'zhangsan',
    displayName: '张三',
    email: 'zhangsan@example.com',
    phone: null,
    status: 'active',
    primaryRoleId: 1,
    primaryRoleCode: 'engineer',
    kpiRoleId: 2,
    kpiRoleCode: 'engineer',
    orgUnitId: 2,
    orgUnitName: '前端组',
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

function mountView(pinia: ReturnType<typeof createPinia>) {
  const wrapper = mount(OrgUnitsView, {
    attachTo: document.body,
    global: {
      plugins: [pinia, ElementPlus],
    },
  });
  mounted.push(wrapper);
  return wrapper;
}

function bodyText(): string {
  return document.body.textContent ?? '';
}

function buttonsByText(text: string): HTMLButtonElement[] {
  return Array.from(document.querySelectorAll<HTMLButtonElement>('button')).filter(
    (button) =>
      (button.textContent ?? '').replace(/\s+/g, '').includes(text.replace(/\s+/g, '')),
  );
}

function isDropdownItemVisible(element: HTMLElement): boolean {
  const popper = element.closest('.el-popper');
  const popperElement = popper instanceof HTMLElement ? popper : null;
  if (!popperElement) return true;
  return (
    popperElement.style.display !== 'none' &&
    popperElement.getAttribute('aria-hidden') !== 'true'
  );
}

function visibleDropdownItems(): HTMLElement[] {
  return Array.from(
    document.body.querySelectorAll<HTMLElement>('.el-dropdown-menu__item'),
  ).filter((element) => isDropdownItemVisible(element));
}

async function waitForDropdownItem(text: string): Promise<HTMLElement> {
  let item: HTMLElement | undefined;
  await vi.waitFor(() => {
    item = visibleDropdownItems().find((element) =>
      (element.textContent ?? '').includes(text),
    );
    if (!item) {
      throw new Error(`未找到下拉菜单项 ${text}`);
    }
  });
  if (!item) {
    throw new Error(`未找到下拉菜单项 ${text}`);
  }
  return item;
}

async function clickButtonText(text: string, index = 0): Promise<void> {
  const button = buttonsByText(text)[index];
  if (!button) throw new Error(`未找到按钮 ${text}`);
  button.click();
  await nextTick();
}

async function clickDropdownItem(text: string): Promise<void> {
  const item = await waitForDropdownItem(text);
  item.click();
  await nextTick();
  await flushPromises();
}

async function setNativeValue(selector: string, value: string): Promise<void> {
  const input = document.body.querySelector<HTMLInputElement>(selector);
  if (!input) throw new Error(`未找到输入框 ${selector}`);
  const valueSetter = Object.getOwnPropertyDescriptor(
    HTMLInputElement.prototype,
    'value',
  )?.set;
  valueSetter?.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
  await nextTick();
  await flushPromises();
}

async function chooseSelectOption(
  triggerSelector: string,
  optionText: string,
): Promise<void> {
  const trigger = document.body.querySelector<HTMLElement>(triggerSelector);
  if (!trigger) throw new Error(`未找到选择触发器 ${triggerSelector}`);
  trigger.click();
  await nextTick();
  await flushPromises();

  const options = Array.from(
    document.body.querySelectorAll<HTMLElement>('.el-select-dropdown__item'),
  );
  const option = options.find((element) =>
    (element.textContent ?? '').includes(optionText),
  );
  if (!option) throw new Error(`未找到下拉选项 ${optionText}`);
  option.click();
  await nextTick();
  await flushPromises();
}

function tableRows(): HTMLElement[] {
  return Array.from(
    document.body.querySelectorAll<HTMLElement>('.el-table__row'),
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedListOrgUnits.mockResolvedValue({
    items: [
      org({ id: 1, type: 'team', name: '平台组' }),
      org({ id: 2, type: 'group', name: '前端组', parentId: 1 }),
    ],
  });
  mockedListUsers.mockResolvedValue({
    items: [user()],
    page: 1,
    pageSize: 100,
    total: 1,
  });
  mockedCreateOrgUnit.mockResolvedValue(
    org({ id: 1, type: 'team', name: '平台组' }),
  );
  mockedUpdateOrgUnit.mockResolvedValue(
    org({ id: 1, type: 'team', name: '平台组' }),
  );
  mockedAssignUserToOrgUnit.mockResolvedValue(undefined);
});

afterEach(() => {
  mounted.splice(0).forEach((wrapper) => wrapper.unmount());
  document.body.replaceChildren();
  vi.clearAllMocks();
});

describe('org units view', () => {
  it('渲染团队与小组树并显示成员', async () => {
    mountView(setupStore(['settings.view', 'user.manage']));
    await flushPromises();

    expect(bodyText()).toContain('平台组');
    expect(bodyText()).toContain('前端组');
    expect(bodyText()).toContain('张三');
    expect(document.querySelector('.org-row--child')).not.toBeNull();
  });

  it('创建团队调用 POST 且体字段正确', async () => {
    mountView(setupStore(['settings.view', 'user.manage']));
    await flushPromises();

    await clickButtonText('新建团队');
    await setNativeValue('.org-name-input input', '算法组');
    await clickButtonText('保存');
    await flushPromises();

    expect(mockedCreateOrgUnit).toHaveBeenCalledWith({
      type: 'team',
      name: '算法组',
    });
  });

  it('创建小组带 parent_id', async () => {
    mountView(setupStore(['settings.view', 'user.manage']));
    await flushPromises();

    await clickButtonText('更多', 0);
    await flushPromises();
    await clickDropdownItem('新建小组');

    await setNativeValue('.org-name-input input', '后端组');
    await chooseSelectOption('.org-parent-select', '平台组');
    await clickButtonText('保存');
    await flushPromises();

    expect(mockedCreateOrgUnit).toHaveBeenCalledWith({
      type: 'group',
      name: '后端组',
      parent_id: 1,
    });
  });

  it('分配成员调用 assign-user', async () => {
    mountView(setupStore(['settings.view', 'user.manage']));
    await flushPromises();

    const teamRow = tableRows().find((row) =>
      (row.textContent ?? '').includes('平台组'),
    );
    const moreButton = teamRow?.querySelector<HTMLButtonElement>('button');
    moreButton?.click();
    await nextTick();
    await flushPromises();

    await clickDropdownItem('分配成员');
    await chooseSelectOption('.org-user-select', '张三');
    await clickButtonText('确定分配');
    await flushPromises();

    expect(mockedAssignUserToOrgUnit).toHaveBeenCalledWith(1, 10);
  });

  it('后端报错时显示 message', async () => {
    mockedCreateOrgUnit.mockRejectedValue(
      new ApiError({
        code: 'CONFLICT_DUPLICATE',
        message: '名称已存在',
        status: 409,
      }),
    );

    mountView(setupStore(['settings.view', 'user.manage']));
    await flushPromises();

    await clickButtonText('新建团队');
    await setNativeValue('.org-name-input input', '重复组');
    await clickButtonText('保存');
    await flushPromises();

    expect(bodyText()).toContain('名称已存在');
  });

  it('无 user.manage 权限时隐藏新建按钮和操作列', async () => {
    mountView(setupStore(['settings.view']));
    await flushPromises();

    expect(bodyText()).not.toContain('新建团队');
    expect(bodyText()).not.toContain('更多');
    expect(document.querySelector('.el-table__row .el-dropdown')).toBeNull();
  });

  it('加载中显示骨架屏', async () => {
    mockedListOrgUnits.mockReturnValue(new Promise(() => {}));

    mountView(setupStore(['settings.view', 'user.manage']));

    expect(document.querySelector('.el-skeleton')).not.toBeNull();
  });

  it('空列表显示空状态', async () => {
    mockedListOrgUnits.mockResolvedValue({ items: [] });

    mountView(setupStore(['settings.view', 'user.manage']));
    await flushPromises();

    expect(bodyText()).toContain('暂无组织单元');
  });

  it('用户列表加载失败显示警告但表格正常', async () => {
    mockedListUsers.mockRejectedValue(new Error('用户服务不可用'));

    mountView(setupStore(['settings.view', 'user.manage']));
    await flushPromises();

    expect(bodyText()).toContain('用户服务不可用');
    expect(bodyText()).toContain('平台组');
  });
});

<<<END>>>

<<<FILE path="apps/web/src/views/settings/WorkTypesView.vue">>>
<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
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

interface WorkTypeForm {
  code: string;
  category: string;
  name: string;
  fixedPoints: number | undefined;
  defaultDays: number | undefined;
  acceptMode: string;
}

const items = ref<WorkType[]>([]);
const loading = ref(true);
const error = ref('');
const saving = ref(false);

const formVisible = ref(false);
const editing = ref<WorkType | null>(null);
const form = reactive<WorkTypeForm>({
  code: '',
  category: 'A',
  name: '',
  fixedPoints: undefined,
  defaultDays: undefined,
  acceptMode: 'sample',
});

type DropdownCommand = string;

function isWorkType(value: unknown): value is WorkType {
  if (typeof value !== 'object' || value === null) return false;
  const row = value as Record<string, unknown>;
  return (
    typeof row.id === 'number' &&
    typeof row.code === 'string' &&
    typeof row.name === 'string' &&
    typeof row.category === 'string' &&
    typeof row.fixedPoints === 'number' &&
    typeof row.defaultDays === 'number' &&
    typeof row.acceptMode === 'string' &&
    typeof row.isSystem === 'boolean' &&
    typeof row.isActive === 'boolean'
  );
}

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
  const points = form.fixedPoints;
  const days = form.defaultDays;
  return (
    !form.name.trim() ||
    points === undefined ||
    !Number.isFinite(points) ||
    points < 0 ||
    days === undefined ||
    !Number.isFinite(days) ||
    days < 0.5 ||
    (days * 2) % 1 !== 0 ||
    (editing.value === null &&
      (!form.code.trim() || !form.category.trim()))
  );
});

function messageOf(cause: unknown, fallback: string): string {
  if (cause instanceof ApiError) {
    return cause.message || fallback;
  }
  if (cause instanceof Error) {
    return cause.message;
  }
  return fallback;
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    items.value = await listWorkTypes();
  } catch (cause) {
    error.value = messageOf(cause, '加载工作类型失败，请稍后重试');
  } finally {
    loading.value = false;
  }
}

function openCreate(): void {
  editing.value = null;
  form.code = '';
  form.category = 'A';
  form.name = '';
  form.fixedPoints = undefined;
  form.defaultDays = undefined;
  form.acceptMode = 'sample';
  formVisible.value = true;
}

function openEdit(item: WorkType): void {
  if (item.isSystem) return;
  editing.value = item;
  form.code = item.code;
  form.category = item.category;
  form.name = item.name;
  form.fixedPoints = Number(item.fixedPoints);
  form.defaultDays = Number(item.defaultDays);
  form.acceptMode = item.acceptMode;
  formVisible.value = true;
}

async function submitForm(): Promise<void> {
  if (formInvalid.value || saving.value) return;
  const points = form.fixedPoints ?? 0;
  const days = form.defaultDays ?? 0;
  saving.value = true;
  try {
    if (editing.value) {
      await updateWorkType(editing.value.id, {
        name: form.name.trim(),
        fixedPoints: points,
        defaultDays: days,
        acceptMode: form.acceptMode,
      });
    } else {
      await createWorkType({
        code: form.code.trim().toUpperCase(),
        category: form.category.trim().toUpperCase(),
        name: form.name.trim(),
        fixedPoints: points,
        defaultDays: days,
        acceptMode: form.acceptMode,
      });
    }
    formVisible.value = false;
    ElMessage.success('保存成功');
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause, '保存工作类型失败，请稍后重试'));
  } finally {
    saving.value = false;
  }
}

async function toggleActive(item: WorkType): Promise<void> {
  if (saving.value) return;
  saving.value = true;
  try {
    await updateWorkType(item.id, { isActive: !item.isActive });
    ElMessage.success(item.isActive ? '已停用' : '已启用');
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause, '更新工作类型失败，请稍后重试'));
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
    ElMessage.success('删除成功');
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause, '删除工作类型失败，请稍后重试'));
  } finally {
    saving.value = false;
  }
}

function handleCommand(command: DropdownCommand, item: unknown): void {
  if (!isWorkType(item)) return;
  if (command === 'toggle') {
    void toggleActive(item);
  } else if (command === 'edit') {
    openEdit(item);
  } else if (command === 'remove') {
    void remove(item);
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
      <el-button
        v-if="canManage"
        type="primary"
        size="small"
        @click="openCreate"
      >
        新增工作类型
      </el-button>
    </header>

    <el-alert
      v-if="!canManage"
      type="error"
      title="无权限配置工作类型（403）"
      :closable="false"
      show-icon
    />

    <template v-else>
      <el-alert
        v-if="error"
        type="error"
        :title="error"
        :closable="false"
        show-icon
      />

      <el-skeleton v-if="loading" :rows="6" animated />
      <el-empty
        v-else-if="items.length === 0 && !error"
        description="暂无工作类型"
      />

      <template v-else-if="!error">
        <section
          v-for="group in categories"
          :key="group.category"
          class="work-type-group"
        >
          <h2>{{ group.label }}</h2>
          <el-table :data="group.items" class="work-types-table">
            <el-table-column label="名称" min-width="180">
              <template #default="{ row }">
                {{ row.name }}
              </template>
            </el-table-column>
            <el-table-column label="类型编码" width="110">
              <template #default="{ row }">
                <span class="type-code">{{ row.code }}</span>
              </template>
            </el-table-column>
            <el-table-column label="分值" width="80">
              <template #default="{ row }">
                {{ row.fixedPoints }}
              </template>
            </el-table-column>
            <el-table-column label="默认人天" width="80">
              <template #default="{ row }">
                {{ row.defaultDays }}
              </template>
            </el-table-column>
            <el-table-column label="验收方式" width="80">
              <template #default="{ row }">
                {{ row.acceptMode === 'full' ? '全验' : '抽检' }}
              </template>
            </el-table-column>
            <el-table-column label="状态" width="90">
              <template #default="{ row }">
                <el-tag
                  size="small"
                  effect="plain"
                  :type="row.isActive ? 'success' : 'info'"
                >
                  {{ row.isActive ? '启用' : '停用' }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="120">
              <template #default="{ row }">
                <el-dropdown
                  trigger="click"
                  @command="handleCommand($event, row)"
                >
                  <el-button text size="small" type="primary">更多</el-button>
                  <template #dropdown>
                    <el-dropdown-menu>
                      <el-dropdown-item command="toggle">
                        {{ row.isActive ? '停用' : '启用' }}
                      </el-dropdown-item>
                      <template v-if="!row.isSystem">
                        <el-dropdown-item command="edit">编辑</el-dropdown-item>
                        <el-dropdown-item command="remove" divided>
                          删除
                        </el-dropdown-item>
                      </template>
                    </el-dropdown-menu>
                  </template>
                </el-dropdown>
              </template>
            </el-table-column>
          </el-table>
        </section>
      </template>
    </template>

    <el-dialog
      v-model="formVisible"
      :title="editing ? '编辑工作类型' : '新增工作类型'"
      width="480px"
      destroy-on-close
    >
      <el-form label-position="top">
        <el-form-item label="类型编码" required>
          <el-input
            v-model="form.code"
            class="code-input"
            :disabled="editing !== null"
          />
        </el-form-item>
        <el-form-item label="类别" required>
          <el-input
            v-model="form.category"
            class="category-input"
            :disabled="editing !== null"
          />
        </el-form-item>
        <el-form-item label="名称" required>
          <el-input v-model="form.name" class="name-input" />
        </el-form-item>
        <el-form-item label="分值" required>
          <el-input-number
            v-model="form.fixedPoints"
            class="points-input"
            :min="0"
            :step="1"
          />
        </el-form-item>
        <el-form-item label="默认人天" required>
          <el-input-number
            v-model="form.defaultDays"
            class="days-input"
            :min="0.5"
            :step="0.5"
          />
        </el-form-item>
        <el-form-item label="验收方式">
          <el-select v-model="form.acceptMode" class="accept-select">
            <el-option label="抽检" value="sample" />
            <el-option label="全验" value="full" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="formVisible = false">取消</el-button>
        <el-button
          type="primary"
          :disabled="formInvalid || saving"
          :loading="saving"
          @click="submitForm"
        >
          保存
        </el-button>
      </template>
    </el-dialog>
  </section>
</template>

<style scoped>
.work-types-view {
  display: flex;
  flex-direction: column;
  gap: 12px;
  --el-color-primary: var(--accent);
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

.work-types-table {
  width: 100%;
}

.type-code {
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--muted);
}

.points-input,
.days-input,
.accept-select {
  width: 100%;
}

.work-types-view :deep(.el-table th.el-table__cell) {
  background: var(--surface-2);
  color: var(--muted);
  font-size: 10.5px;
}

.work-types-view :deep(.el-table td.el-table__cell) {
  color: var(--fg-2);
}
</style>

<<<END>>>

<<<FILE path="apps/web/src/views/settings/WorkTypesView.spec.ts">>>
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { nextTick } from 'vue';
import ElementPlus from 'element-plus';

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

const mounted: Array<{ unmount: () => void }> = [];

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
  const wrapper = mount(WorkTypesView, {
    attachTo: document.body,
    global: { plugins: [pinia, ElementPlus] },
  });
  mounted.push(wrapper);
  return wrapper;
}

function bodyText(): string {
  return document.body.textContent ?? '';
}

function tableRows(): HTMLElement[] {
  return Array.from(
    document.body.querySelectorAll<HTMLElement>('.el-table__row'),
  );
}

function rowByText(text: string): HTMLElement | undefined {
  return tableRows().find((row) => (row.textContent ?? '').includes(text));
}

async function clickButtonText(text: string): Promise<void> {
  const button = Array.from(
    document.querySelectorAll<HTMLButtonElement>('button'),
  ).find((element) =>
    (element.textContent ?? '').replace(/\s+/g, '').includes(text.replace(/\s+/g, '')),
  );
  if (!button) throw new Error(`未找到按钮 ${text}`);
  button.click();
  await nextTick();
}

function isPopperVisible(element: HTMLElement): boolean {
  const popper = element.closest('.el-popper');
  const popperElement = popper instanceof HTMLElement ? popper : null;
  if (!popperElement) return true;
  return (
    popperElement.style.display !== 'none' &&
    popperElement.getAttribute('aria-hidden') !== 'true'
  );
}

function visibleDropdownItems(): HTMLElement[] {
  return Array.from(
    document.body.querySelectorAll<HTMLElement>('.el-dropdown-menu__item'),
  ).filter((element) => isPopperVisible(element));
}

async function waitForVisibleDropdownItems(): Promise<void> {
  await vi.waitFor(() => {
    if (visibleDropdownItems().length === 0) {
      throw new Error('未找到可见下拉菜单项');
    }
  });
}

async function resolveDropdownItem(text: string): Promise<HTMLElement> {
  let item: HTMLElement | undefined;
  await vi.waitFor(() => {
    item = visibleDropdownItems().find((element) =>
      (element.textContent ?? '').includes(text),
    );
    if (!item) throw new Error(`未找到下拉菜单项 ${text}`);
  });
  if (!item) throw new Error(`未找到下拉菜单项 ${text}`);
  return item;
}

async function clickRowMore(row: HTMLElement): Promise<void> {
  // 关闭之前可能打开的下拉菜单，避免菜单项残留
  document.body.click();
  await nextTick();
  await flushPromises();

  const button = row.querySelector<HTMLButtonElement>('button');
  if (!button) throw new Error('行内未找到更多按钮');
  button.click();
  await nextTick();
  await flushPromises();
  await waitForVisibleDropdownItems();
}

async function clickDropdownItem(text: string): Promise<void> {
  const item = await resolveDropdownItem(text);
  item.click();
  await nextTick();
  await flushPromises();
}

async function setNativeValue(selector: string, value: string): Promise<void> {
  const input = document.body.querySelector<HTMLInputElement>(selector);
  if (!input) throw new Error(`未找到输入框 ${selector}`);
  const valueSetter = Object.getOwnPropertyDescriptor(
    HTMLInputElement.prototype,
    'value',
  )?.set;
  valueSetter?.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
  await nextTick();
  await flushPromises();
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedConfirm.mockResolvedValue(true);
  mockedList.mockResolvedValue(ITEMS);
  mockedUpdate.mockResolvedValue(ITEMS[0]!);
  mockedDelete.mockResolvedValue(undefined);
  mockedCreate.mockResolvedValue(workType({ id: 101, isSystem: false }));
});

afterEach(() => {
  mounted.splice(0).forEach((wrapper) => wrapper.unmount());
  document.body.replaceChildren();
  vi.clearAllMocks();
});

describe('work types page', () => {
  it('按类别分组渲染 19 项', async () => {
    mountView();
    await flushPromises();

    expect(tableRows()).toHaveLength(ITEMS.length);
    expect(bodyText()).toContain('A 类');
    expect(bodyText()).toContain('B 类');
    expect(bodyText()).toContain('C 类');
    expect(bodyText()).toContain('D 类');
    expect(bodyText()).toContain('W4 类');
  });

  it('默认类型无编辑/删除，自定义类型有', async () => {
    mountView();
    await flushPromises();

    const systemRow = rowByText('A 类型 1');
    await clickRowMore(systemRow!);
    let menuItems = visibleDropdownItems().map(
      (element) => element.textContent ?? '',
    );
    expect(menuItems.some((text) => text.includes('编辑'))).toBe(false);
    expect(menuItems.some((text) => text.includes('删除'))).toBe(false);

    await clickRowMore(systemRow!);

    const customRow = rowByText('自定义类型');
    await clickRowMore(customRow!);
    menuItems = visibleDropdownItems().map(
      (element) => element.textContent ?? '',
    );
    expect(menuItems.some((text) => text.includes('编辑'))).toBe(true);
    expect(menuItems.some((text) => text.includes('删除'))).toBe(true);
  });

  it('停用默认类型调用 updateWorkType，删除自定义类型二次确认', async () => {
    mountView();
    await flushPromises();

    const systemRow = rowByText('A 类型 1');
    await clickRowMore(systemRow!);
    await clickDropdownItem('停用');
    expect(mockedUpdate).toHaveBeenCalledWith(1, { isActive: false });

    const customRow = rowByText('自定义类型');
    await clickRowMore(customRow!);
    await clickDropdownItem('删除');
    expect(mockedConfirm).toHaveBeenCalled();
    expect(mockedDelete).toHaveBeenCalledWith(100);
  });

  it('新增工作类型提交参数正确', async () => {
    mountView();
    await flushPromises();

    await clickButtonText('新增工作类型');
    await setNativeValue('.code-input input', 'custom_2');
    await setNativeValue('.category-input input', 'a');
    await setNativeValue('.name-input input', '新增类型');
    await setNativeValue('.points-input input', '9');
    await setNativeValue('.days-input input', '1.5');
    await clickButtonText('保存');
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
    mountView();
    await flushPromises();

    expect(bodyText()).toContain('无权访问工作类型');
  });

  it('无 config.admin 显示无权限', async () => {
    mountView([]);
    await flushPromises();

    expect(bodyText()).toContain('无权限配置工作类型');
  });

  it('加载中显示骨架屏', async () => {
    mockedList.mockReturnValue(new Promise(() => {}));

    mountView();

    expect(document.querySelector('.el-skeleton')).not.toBeNull();
  });

  it('空列表显示空状态', async () => {
    mockedList.mockResolvedValue([]);

    mountView();
    await flushPromises();

    expect(bodyText()).toContain('暂无工作类型');
  });

  it('删除取消时不调用 deleteWorkType', async () => {
    mockedConfirm.mockResolvedValue(false);

    mountView();
    await flushPromises();

    const customRow = rowByText('自定义类型');
    await clickRowMore(customRow!);
    await clickDropdownItem('删除');

    expect(mockedConfirm).toHaveBeenCalled();
    expect(mockedDelete).not.toHaveBeenCalled();
  });

  it('保存成功后显示成功提示', async () => {
    mountView();
    await flushPromises();

    await clickButtonText('新增工作类型');
    await setNativeValue('.code-input input', 'custom_2');
    await setNativeValue('.category-input input', 'a');
    await setNativeValue('.name-input input', '新增类型');
    await setNativeValue('.points-input input', '9');
    await setNativeValue('.days-input input', '1.5');
    await clickButtonText('保存');
    await flushPromises();

    expect(bodyText()).toContain('保存成功');
  });
});

<<<END>>>