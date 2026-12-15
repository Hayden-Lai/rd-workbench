# EP-17b 第 0 轮 frontend 原始回复（2026-12-16 01:25:33 北京时间）

<details><summary>思考过程</summary>

We need modify four files: OrgUnitsView.vue, OrgUnitsView.spec.ts, WorkTypesView.vue, WorkTypesView.spec.ts. Need fix TS2345 in template event handlers: row is DefaultRow. In OrgUnitsView handleRowCommand expects OrgUnitRow, rowClassName expects {row: OrgUnitRow}. In WorkTypesView handleCommand expects WorkType. Need change functions to unknown and narrow.

Also tests: WorkTypesView.spec visibleDropdownItems should only include visible items. OrgUnitsView.spec maybe has similar but no visibleDropdownItems helper? It queries all '.el-dropdown-menu__item' in clickDropdownItem. EP-17b says if same helper exists same problem, modify. OrgUnitsView.spec doesn't have visibleDropdownItems, but clickDropdownItem collects all items visible? It finds among all .el-dropdown-menu__item without visibility filtering; but tests maybe pass currently? The spec isn't failing? DoD says WorkTypesView test only. But task says if OrgUnitsView.spec.ts has same helper and same problem, likewise modify. It doesn't have visibleDropdownItems but clickDropdownItem directly queries all. Could have potential hidden menu issue but not required. However should we fix to visible dropdown? Probably yes if "同样的辅助函数" maybe there is no visibleDropdownItems. The clickDropdownItem is similar. But we must be careful not to break existing tests. For OrgUnitsView, multiple dropdowns open in DOM persistent. For sequence, it clicks "更多" header and picks "新建小组". Then later row dropdown. But after openCreateGroup and dialog, previous dropdown hidden but remains. When clickDropdownItem('分配成员'), it searches all .el-dropdown-menu__item, including hidden? Both previous dropdown from row? Let's inspect test: click header more open "新建小组"; then open dialog; close? Actually after creating group test doesn't click dropdown item again. But in assign test: it finds teamRow's more button and clicks directly (not via clickButtonText? that clicks first? It queries button direct). Then clickDropdownItem('分配成员') searches all dropdown items. At that moment only one dropdown open likely. Could have hidden "新建小组" from previous? Tests are separate mount afterEach unmount, so no. After each test unmount, DOM cleared, but before afterEach? For each test fresh mount. So no sticking between tests. In same test, there is only one dropdown open. So okay. But clickDropdownItem could select hidden menu items if previous dropdown remains in same test? For OrgUnitsView maybe no test opens multiple dropdowns without closing. First test none. Create team no dropdown. Create group: header dropdown open, then picks item, closes? Then dialog; no other dropdown. Assign: row dropdown open, pick. So fine. So maybe no need to alter OrgUnitsView.spec. But task explicitly says modify if same helper. There is no helper but clickDropdownItem can be improved to filter visible. However adding visibility filter could be safer. Need not alter? But we are allowed to modify OrgUnitsView.spec. Since D2 specifically WorkTypesView spec, maybe no need. But spec can be changed if needed; no harm. Yet we must avoid modifying tests unnecessarily? It says existing test case names not delete; we can alter helper.

Let's focus on type fixes.

In OrgUnitsView.vue:
- handleRowCommand(command: DropdownCommand, row: OrgUnitRow) currently called @command="handleRowCommand($event, row)". Template slot row is DefaultRow. Better change to (command: DropdownCommand, row: unknown) and narrow with type guard. But in template we still pass row. If function param unknown, typecheck passes? In Vue template, $event inferred any? `handleRowCommand($event, row)` with `$event` maybe any, row unknown passed to unknown ok. The TS error currently from row DefaultRow not assignable to OrgUnitRow. If param unknown, DefaultRow assignable to unknown yes, so fixes. Then inside narrow to OrgUnitRow. Need ensure enough fields. Use type guard.
- rowClassName({ row }: { row: OrgUnitRow }): string currently function param maybe template passes object with row DefaultRow. Could change to ({row}: {row: unknown}): string and narrow inside. But rowClassName is passed as :row-class-name="rowClassName". Vue passes object { row, rowIndex }. The typed function parameter object. The error may be in rowClassName or handleRowCommand? TS2345 given OrgUnitsView.vue(370,48) likely handleRowCommand? Let's locate line 370 maybe template? Need not exact. Let's count? But both potentially. Better change both.
- Could also change handleRowCommand to unknown, rowClassName to unknown.

Need typeguard: function isOrgUnitRow(value: unknown): value is OrgUnitRow {
  if (typeof value !== 'object' || value === null) return false;
  const row = value as Record<string, unknown>;
  return typeof row.id === 'number' && typeof row.name === 'string' && (row.type === 'team' || row.type === 'group') && typeof row.depth === 'number';
}
OrgUnitRow extends OrgUnit fields: id number, type OrgUnitType, name, parentId number|null, leaderUserId, leaderName, depth. For handleRowCommand, need row id/name? openAssign(row) and openRename(row). openAssign expects OrgUnit. Could create default fallback. We can narrow and use a typed OrgUnitRow. If not valid return.

But do we need row.depth? rowClassName uses row.depth. rowClassName can be:
function rowClassName({ row }: { row: unknown }): string {
  if (!isOrgUnitRow(row)) return 'org-row--root';
  return row.depth > 0 ? 'org-row--child' : 'org-row--root';
}

Type guard could require depth.

Handle:
function handleRowCommand(command: DropdownCommand, row: unknown): void {
  if (!isOrgUnitRow(row)) return;
  if (command === 'assign') openAssign(row);
  else if (command === 'rename') openRename(row);
}

Would this satisfy no any/@ts-ignore. Yes.

Potential TypeScript: the type guard uses Record<string, unknown>; no `any`.

In WorkTypesView.vue:
- handleCommand(command: DropdownCommand, item: WorkType) called @command="handleCommand($event, row)".
Change to handleCommand(command: DropdownCommand, item: unknown) and type guard isWorkType.
Define:
function isWorkType(value: unknown): value is WorkType {
  if (typeof value !== 'object' || value === null) return false;
  const row = value as Record<string, unknown>;
  return typeof row.id === 'number' && typeof row.code === 'string' && typeof row.name === 'string' && typeof row.category === 'string' && typeof row.fixedPoints === 'number' && typeof row.defaultDays === 'number' && typeof row.acceptMode === 'string' && typeof row.isSystem === 'boolean' && typeof row.isActive === 'boolean';
}
Need maybe dodTemplate? Not necessary for handle. But type guard for WorkType should be enough. Could use `'dodTemplate' in row`? Not needed.
Handle:
function handleCommand(command: DropdownCommand, item: unknown): void {
  if (!isWorkType(item)) return;
  if (command === 'toggle') void toggleActive(item);
  ...
}
ToggleActive expects WorkType; okay.

No other template slots passing row to typed functions? `:row-class-name` only OrgUnits. WorkTypes `@command` only.

Potential issue with ElDropdown command event `$event` is any? Fine.

Test modifications:
WorkTypesView.spec visibleDropdownItems:
Current:
function visibleDropdownItems(): HTMLElement[] {
  return Array.from(document.body.querySelectorAll<HTMLElement>('.el-dropdown-menu__item'));
}
Need filter:
function closestPopper(element: HTMLElement): HTMLElement | null {
  return element.closest<HTMLElement>('.el-popper');
}
function isVisibleDropdownItem(element: HTMLElement): boolean {
  const popper = element.closest<HTMLElement>('.el-popper');
  if (!popper) return true? Wait docs says menu item closest .el-popper ancestor; if no popper? Should include maybe. We query all dropdown items; all are within popper. But if closests returns null, maybe not dropdown item? Better return true to not exclude. The requirement: menu item's nearest .el-popper ancestor style.display not none and aria-hidden not "true". So:
function isVisibleDropdownItem(item: HTMLElement): boolean {
  const popper = item.closest<HTMLElement>('.el-popper');
  if (!popper) return true; // fallback
  const display = popper.style.display;
  const ariaHidden = popper.getAttribute('aria-hidden');
  return display !== 'none' && ariaHidden !== 'true';
}
But Element Plus may hide by `display: none` inline. In jsdom, when persistent closed, popper style display may be none? Could also have `visibility: hidden`? Requirement says style.display. We'll follow exactly. But need also consider `.el-popper` ancestor may not be immediate; `closest` works. Could use `element.parentElement?.closest`. `HTMLElement.closest<HTMLElement>` okay. Need type.

Then visibleDropdownItems returns filter(isVisibleDropdownItem).

But potential issue: after closing by clicking body, previous popper still in DOM with display none. Good.

OrgUnitsView.spec: Could add a function `visibleDropdownOptions()` or update `clickDropdownItem` to only visible items. Current clickDropdownItem:
const items = Array.from(document.body.querySelectorAll<HTMLElement>('.el-dropdown-menu__item'));
const item = items.find...
We can update to:
function isDropdownItemVisible(element: HTMLElement): boolean {
  const popper = element.closest<HTMLElement>('.el-popper');
  if (!popper) return true;
  return popper.style.display !== 'none' && popper.getAttribute('aria-hidden') !== 'true';
}
Use `Array.from(...).filter(isDropdownItemVisible)`.
This would avoid hidden menu item. But not required by DoD. However spec title maybe "测试只统计可见下拉项" only WorkTypesView. But EP-17b says if OrgUnitsView.spec has same helper and same problem, likewise modify. It doesn't have visibleDropdownItems but clickDropdownItem is same kind. I'd update it to be safe. We need be careful not to break current tests. Adding filter should not break tests, likely improve.

But what if Element Plus in jsdom doesn't set popper display none for hidden? Need understand. If a menu closes, `el-dropdown` may set `display: none` on popper via style. In current failing test, hidden items were included, meaning `.el-popper` had aria-hidden true? The spec's instructions say filter by either display none or aria-hidden true. Good.

Need ensure after unmount `document.body.replaceChildren()` cleans. Fine.

Potential issue: In `rowsByText` etc, no change.

Need ensure `OrgUnitsView.vue` and `WorkTypesView.vue` no other type errors. In OrgUnitsView there is `type DropdownCommand = string`. `handleRowCommand(command: DropdownCommand, row: unknown)`. Template `@command="handleRowCommand($event, row)"`. Could Vue template infer `$event` as `unknown`? Not issue. But wait the error TS2345 at OrgUnitsView(370,48) may be from `:row-class-name="rowClassName"`? In Vue template, rowClassName is exposed function, type checked? Let's examine. The template compile uses the function. `:row-class-name="rowClassName"` expects a function `(data: { row: any; rowIndex: number }) => string`. Our function `({ row }: { row: OrgUnitRow }): string` is not assignable due to row type. We change to `{ row: unknown }` should be compatible: parameter type unknown, object { row: any } assignable to { row: unknown }; function return string. Good.

For `@command="handleRowCommand($event, row)"`, maybe Vue checks handler types? If method has `(command, row: unknown)`, pass `$event` unknown and row DefaultRow assignable unknown. Good.

WorkTypes `@command="handleCommand($event, row)"` similarly.

Potential issue: In OrgUnitsView template, `rowClassName` function name is exposed; TS in template may require exact? okay.

Need also maybe `handleHeaderCommand(command: DropdownCommand)`, no row.

Need add type guards in script after type declarations, maybe before functions. In OrgUnitsView we define `type DropdownCommand = string;` and `interface OrgUnitRow extends OrgUnit`. Add type guard below interface.

Need import type OrgUnit already. Good.

No import changes.

Now tests: WorkTypesView spec. Could update visibleDropdownItems to only visible. Need ensure test "默认类型无编辑/删除，自定义类型有" passes. Let's reason: They open systemRow dropdown by clickRowMore. Then menuItems from visibleDropdownItems: only the currently open menu (maybe plus currently open?). After clicking systemRow, previous `document.body.click()` closes any existing (none first). Then click row more. So only one menu visible. But the menu items include "停用" maybe no edit/delete for system. visibleDropdownItems filters to visible. Then expect no edit/delete. Good.

Then `await clickRowMore(systemRow!);` again before custom row. This closes system dropdown and opens same again. Then after that, customRow: clickRowMore(customRow). inside clickRowMore does document.body.click (close system), then opens custom. visibleDropdownItems now only custom menu, includes edit/delete. So test passes.

But wait initial sequence: in test, after first system row open, menuItems = visibleDropdownItems(). Then `await clickRowMore(systemRow!)` second time. `clickRowMore` starts with `document.body.click()` which may close existing dropdown, then click system more again. Then no assert after second. Then `customRow` open. fine.

Now OrgUnitsView.spec. We can update clickDropdownItem with filtered visible items. Need ensure find option including text. Example:
async function clickDropdownItem(text: string): Promise<void> {
  const items = Array.from(document.body.querySelectorAll<HTMLElement>('.el-dropdown-menu__item')).filter(isDropdownItemVisible);
...
}
Define helper preceding.

Could also update `buttonsByText` no.

Potential issue: `chooseSelectOption` queries `.el-select-dropdown__item`. It may also suffer hidden select dropdowns? In OrgUnitsView, only one select maybe. In WorkTypesView maybe not using select choose tests. We only modify dropdown helper.

But task only asks WorkTypesView spec. However updating OrgUnitsView spec helper is okay? There is no test currently failing. Could introduce failure if filter wrong. Let's ensure filter is correct. In Element Plus select dropdowns not relevant. For `clickDropdownItem('新建小组')` after header more: only header dropdown visible. Filter should include. If popper style display may be empty in jsdom? Need account: if popper has no inline display, `style.display` is `''`, not none, so included. aria-hidden maybe null, included. Good.
If popper has aria-hidden "true" but no display none, excluded. Good.

What about `clickDropdownItem('分配成员')` after row more: single visible row dropdown. Included.

Could there be hidden popper from prior dropdown in same test with `style.display` not set? The persistent close may use `display: none` inline or aria-hidden true. We filter both.

Maybe Element Plus sets `style.display = 'none'` on popper when closed. Good.

Need maybe use `element.closest<HTMLElement>('.el-popper')`; in jsdom, Element.closest generic? It exists. TypeScript DOM type has `closest<K extends keyof HTMLElementTagNameMap>(selector: K): HTMLElementTagNameMap[K] | null; closest<E extends Element = Element>(selector: string): E | null`. With HTMLElement type, `element.closest<HTMLElement>('.el-popper')` may fail because closest generic expects E extends Element = Element; okay. Fine. Could use `const popper = element.closest('.el-popper') as HTMLElement | null;` but no type assertion? It's a narrowing assertion with `as`, allowed? Not @ts-ignore, but large assertion? `closest` returns Element | null, we can assign to `Element | null` and then check `instanceof HTMLElement`. Maybe safer:
function getDropdownPopper(element: HTMLElement): HTMLElement | null {
  const popper = element.closest('.el-popper');
  return popper instanceof HTMLElement ? popper : null;
}
Use no type assertion. Good.

In both spec files, define helper with `instanceof HTMLElement`.

Now need output full files. Must include JSON meta first. Need not output thought. But final must include file blocks only with full content. We can include meta JSON and then file blocks. The final answer should be exactly: JSON block, then four `<<<FILE` blocks. We need be meticulous.

Let's derive modifications exactly.

### OrgUnitsView.vue

Changes:
In script after interface and type DropdownCommand, add type guard.

Current:
interface OrgUnitRow extends OrgUnit {
  depth: number;
}

type DropdownCommand = string;
Need add:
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
Need ensure type `parentId`, `leaderUserId`, `leaderName` not checked. For rowClassName just need depth and id/name? But type union check enough. Type guard returning OrgUnitRow requires all properties? In TS, a predicate `value is OrgUnitRow` doesn't require runtime checks; TypeScript trusts. It's fine. We don't need check all. But maybe we want more complete:
  ('parentId' in row) etc? Not necessary. It is a valid type guard even if not proving all properties. But to use row with OrgUnitRow type, TS will trust. Fine.

Or define:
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

Then modify `handleRowCommand` and `rowClassName`.

Current handleRowCommand:
function handleRowCommand(command: DropdownCommand, row: OrgUnitRow): void {
  if (command === 'assign') {
    openAssign(row);
  } else if (command === 'rename') {
    openRename(row);
  }
}
Replace:
function handleRowCommand(command: DropdownCommand, row: unknown): void {
  if (!isOrgUnitRow(row)) return;
  if (command === 'assign') {
    openAssign(row);
  } else if (command === 'rename') {
    openRename(row);
  }
}

Current rowClassName:
function rowClassName({ row }: { row: OrgUnitRow }): string {
  return row.depth > 0 ? 'org-row--child' : 'org-row--root';
}
Replace:
function rowClassName({ row }: { row: unknown }): string {
  if (!isOrgUnitRow(row)) return 'org-row--root';
  return row.depth > 0 ? 'org-row--child' : 'org-row--root';
}

Everything else same.

### WorkTypesView.vue

Add type guard after `type DropdownCommand = string` maybe before constants.

Current:
const CATEGORY_LABEL...
But type guard can be after DropdownCommand, before CATEGORY_LABEL.

Add:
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

Modify handleCommand:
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

No other changes.

### WorkTypesView.spec.ts

Add helper after visibleDropdownItems definition or before. Current visibleDropdownItems:
function visibleDropdownItems(): HTMLElement[] {
  return Array.from(
    document.body.querySelectorAll<HTMLElement>('.el-dropdown-menu__item'),
  );
}
Replace:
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
Could name `isPopperVisible` maybe. Fine.

Ensure no conflict: `Element.closest` takes string, returns Element | null. `instanceof HTMLElement` requires HTMLElement global in jsdom; okay. In Vitest jsdom environment, HTMLElement exists.

Potential issue: Element Plus popover `popper` may be inserted with `style.display: none` but `aria-hidden` maybe "true". Good.

### OrgUnitsView.spec.ts

Add similar helper before clickDropdownItem:
function isDropdownItemVisible(element: HTMLElement): boolean {
  const popper = element.closest('.el-popper');
  const popperElement = popper instanceof HTMLElement ? popper : null;
  if (!popperElement) return true;
  return (
    popperElement.style.display !== 'none' &&
    popperElement.getAttribute('aria-hidden') !== 'true'
  );
}
Then modify clickDropdownItem:
async function clickDropdownItem(text: string): Promise<void> {
  const items = Array.from(
    document.body.querySelectorAll<HTMLElement>('.el-dropdown-menu__item'),
  ).filter((element) => isDropdownItemVisible(element));
...
}
Need place helper before clickDropdownItem; maybe after buttonsByText. No duplicate names across files okay.

Need ensure no import changes. Use no `as`.

Now, do we need to update `clickDropdownItem` to await nextTick? Already after item.click, nextTick+flush. Fine.

Potential issue with `visibleDropdownItems` in WorkTypesView spec: `resolveDropdownItem` uses vi.waitFor. If no visible items, it throws. Fine.

Now let's think about linting: `closest` returns `Element | null`; `instanceof HTMLElement` may be okay. In `isPopperVisible`, the parameter is HTMLElement; we can use `element.closest('.el-popper')` no generic. Fine.

Could `style.display` type is string; compare `!== 'none'`. okay.

Would typeguard in `OrgUnitsView` with row `Record<string, unknown>` and access row.id row.depth etc satisfy no `any`? Yes.

Potential type issue: `row.type === 'team'` where `row.type` unknown. TS allows equality compare unknown to string? Yes.

Now think if `handleRowCommand` called from template with `$event` and row. In Vue template, `$event` might be `any`? Fine.

Now possible Vue template compiler type checking: Using `isOrgUnitRow(row)` inside template? We don't call in template. Fine.

Now verify no other type errors? `openAssign(row)` expects OrgUnit; row is OrgUnitRow (extends) okay. `openRename(row)` expects OrgUnit; okay.

WorkTypes: `toggleActive(item)` expects WorkType; item is WorkType by predicate. `openEdit(item)` expects WorkType; `remove` expects WorkType. Good.

Now consider `WorkTypesView.spec.ts` imports `WorkType` and uses `vi.mocked` etc. All good.

Need ensure existing test titles unchanged. We aren't modifying titles. The helper change only.

Now, one more nuance: In OrgUnitsView.vue we added type guard but not used in template maybe generates no unused? It is used by handleRowCommand and rowClassName. Good. No unused. In WorkTypesView type guard used in handleCommand.

Now we need output full files exactly.

Let's write final.

But before final, self-review meta JSON.

Status DONE. Files list. Needs none. Concerns maybe none? Could mention we updated OrgUnitsView.spec helper too per spec (visible dropdown filter) even though not failing. But concerns maybe none. We need self_review in Chinese maybe. It says "对照 DoD 逐条自查的结论". We'll write concise.

One possible concern: We injected `isOrgUnitRow` type guard with partial property checks. It's a type guard, but not full runtime validation of all fields. However existing `messageOf` etc already not checking all. In this context row comes from el-table data; not untrusted external? It's internal data. Fine. But if we want strictness, could check all required fields. But no need. The type predicate is trusted by TS; runtime partial check is enough for behavior. Could mention maybe no.

Need ensure no `any` added: In test helper, `popper instanceof HTMLElement ? popper : null` no any. Good.

Let's ensure `element.closest('.el-popper')` in jsdom supported; yes.

Now produce final with JSON and file blocks.

Need include full file contents. We'll copy original and apply changes. Must be careful with line endings and no truncation. The final will be long but okay.

Let's prepare each file.

#### OrgUnitsView.vue full with modifications

I will reconstruct entire file from provided, with modifications.

Check script:
```
<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { ApiError } from '../../api/client';
...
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
...
```
Then rest.

Need ensure `Record` imported? No, built-in. Good.

OrgUnitRow extends OrgUnit import. good.

#### WorkTypesView.vue full

Add guard:
```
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
```
Then handleCommand later. Fine.

#### WorkTypesView.spec.ts full

Need include helper. Let's copy full and modify.

Potential issues: `toEqual(ITEMS.length)` etc. Fine.

#### OrgUnitsView.spec.ts full

Need include helper. We can add after `buttonsByText` and before `clickButtonText`.

Let's assemble.

Double-check no accidental broken syntax.

OrgUnitsView.spec modifications:
After:
```
function buttonsByText(...): HTMLButtonElement[] {...}
```
Add:
```
function isDropdownItemVisible(element: HTMLElement): boolean {
  const popper = element.closest('.el-popper');
  const popperElement = popper instanceof HTMLElement ? popper : null;
  if (!popperElement) return true;
  return (
    popperElement.style.display !== 'none' &&
    popperElement.getAttribute('aria-hidden') !== 'true'
  );
}
```
Then clickDropdownItem:
```
async function clickDropdownItem(text: string): Promise<void> {
  const items = Array.from(
    document.body.querySelectorAll<HTMLElement>('.el-dropdown-menu__item'),
  ).filter((element) => isDropdownItemVisible(element));
  ...
}
```
Good.

WorkTypesView.spec: We have `visibleDropdownItems` currently after `clickButtonText`. We'll replace with helpers. Let me ensure no duplicate `isPopperVisible` names. Fine.

Potential test issue: In WorkTypesView spec `visibleDropdownItems()` returns only visible menu items. But after `clickRowMore` we call `document.body.click()` to close previous; in Element Plus with `:teleported` not set, dropdowns teleported to body. `document.body.click()` may trigger click on body causing dropdown to close. The popper for previous dropdown gets `display:none` or `aria-hidden true`. Then new dropdown opens. visible filter should exclude old. Good.

Now final meta self_review: "已消除两处 row 类型错误：处理函数参数改为 unknown 并在内部收窄；WorkTypesView visibleDropdownItems 仅统计可见 popper；OrgUnitsView 同样过滤可见下拉项；未删除/改名已有用例；无 any/@ts-ignore。"

Need mention possible concerns none.

Let's produce final.

</details>

```json
{"status":"DONE","files":["apps/web/src/views/settings/OrgUnitsView.vue","apps/web/src/views/settings/OrgUnitsView.spec.ts","apps/web/src/views/settings/WorkTypesView.vue","apps/web/src/views/settings/WorkTypesView.spec.ts"],"needs":[],"concerns":[],"self_review":"已按 EP-17b 将 OrgUnitsView 与 WorkTypesView 中 el-table 插槽 row 导致的 TS2345 消除：处理函数参数改为 unknown，并在函数内做类型收窄；未使用 any/@ts-ignore，未改变页面行为。WorkTypesView.spec 的 visibleDropdownItems 已过滤 non-display:none 且 aria-hidden!=true 的可见下拉项；OrgUnitsView.spec 的 clickDropdownItem 也增加了同样的可见性过滤。已有测试用例名均未删除或改名。"}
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

async function clickButtonText(text: string, index = 0): Promise<void> {
  const button = buttonsByText(text)[index];
  if (!button) throw new Error(`未找到按钮 ${text}`);
  button.click();
  await nextTick();
}

async function clickDropdownItem(text: string): Promise<void> {
  const items = Array.from(
    document.body.querySelectorAll<HTMLElement>('.el-dropdown-menu__item'),
  ).filter((element) => isDropdownItemVisible(element));
  const item = items.find((element) =>
    (element.textContent ?? '').includes(text),
  );
  if (!item) throw new Error(`未找到下拉菜单项 ${text}`);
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
  await nextTick();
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