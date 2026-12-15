# EP-15 第 0 轮 frontend 原始回复（2026-12-16 00:56:45 北京时间）

<details><summary>思考过程</summary>

We need modify files based on spec EP-15. We need output full file contents. Important: no thinking process in final; but we need reason here. We can produce final.

We need ensure tests pass. Existing test file `apps/web/src/components/settings/users.spec.ts` is in allowed range? Yes components/settings/**. We need update tests. Note task says existing tests read-only? Implementation steps中测试文件只读? But task explicitly allows components/settings/** and spec says update test. DoD says update. So write test.

Need careful with Vue 3, Element Plus. We need inspect available code. Existing UsersView imports BaseButton etc. We need migrate.

Need know exact Element Plus component APIs. We can use el-table with slots. Ensure TypeScript strict. Avoid any.

Important constraints: from @rdw/shared only exported names; likely not needed. We can import roles? Not needed.

We need not import `components/base/**`. Use Element Plus.

Need confirmDanger from utils/confirm (already). We can import ElMessage from element-plus maybe.

Need ensure test passes. Let's design components.

First UsersView.vue:

- script setup imports computed, onMounted, ref from vue.
- import { ElMessage } from 'element-plus' for success messages. In template Element Plus globally registered; no import needed for components.
- import from api users and utils/confirm, usePermission.
- define ROLE_CODE_LABELS and roleLabel.

State same.

load same. We can add `statusFilter`? Not required.

submitForm success messages based on edit/create. For create `ElMessage.success('用户创建成功')`, edit `'用户更新成功'`.
toggleStatus: if confirmed, call setUserStatus and success message "用户已停用" or "用户已启用". Note if disenable confirm. If enable no confirm. Fine.
resetPassword: call reset, set temporary, resetVisible true. no extra success message.

use `handlePageChange(next: number)`: page = next; load. But el-pagination current-change may pass number. okay.

Template:
- section class.
- header title + el-button type=primary size maybe default. Only main button. Use @click openCreate. "新建用户".
- search bar: el-input v-model keyword clearable placeholder @keyup.enter="load" @clear="load" ? Need clear event. `@keyup.enter="load"` and `@clear="load"`. There is `@input` but not needed.
- error: el-alert v-if=error? Spec order says loading first then error. We can show error if error after load. But if error persists while loading maybe okay. Actually `load` sets error '' before loading, so error only when loading false. Show `<el-alert v-if="error" ...>` with retry button. Since we also show overlay with loading? Fine.

Need four states: loading, error, empty, data. Current spec order: if loading -> skeleton; v-else-if error -> alert; v-else-if items.length=0 -> empty; v-else table. We already show error alert before loading? We can have error alert also separately? To satisfy. Let's structure:
```
<el-alert v-if="error" ...> ...</el-alert>
<el-skeleton v-if="loading" :rows="6" animated />
<el-empty v-else-if="items.length === 0" description="暂无用户" />
<template v-else> table...
```
But if error and loading false, error alert shown and we also might show empty if items empty? Spec says error precedence over empty. With above, if error true and items empty, it shows error and not empty because v-else-if on empty only if !loading; but error not considered. Actually error alert independent; then `v-else-if=items.length===0` would show empty (because loading false) after error alert. That violates "先判断 error 再 empty". We need better:
```
<el-skeleton v-if="loading" ... />
<template v-else-if="error">
  <el-alert ... />
</template>
<el-empty v-else-if="items.length === 0" ... />
<template v-else>
  ...
</template>
```
But error alert needs show also when items maybe stale? But load error sets items maybe prior; spec says error. Good. We can include alert within `v-else-if=error`. But if error and items remain from prior? We should not show table. That's acceptable.

Need retry button inside alert. Spec says alert with 重试 button. el-alert doesn't support slots buttons by default? We can use `show-icon` and default slot maybe? In Element Plus alert has default slot. We can include `<el-button size="small" @click="load">重试</el-button>` inside. But might render awkward. Alternatively use `<div class="error-block"><el-alert.../><el-button...>重试</el-button></div>`. Spec says el-alert with 「重试」按钮. Could put button in default slot:
```
<el-alert ...>
  <div class="error-actions"><el-button size="small" @click="load">重试</el-button></div>
</el-alert>
```
Need test just find button text 重试 and click. Works.

Table:
```
<el-table :data="items" size="small" row-key="id">
  <el-table-column prop="username" label="用户名" min-width="120" />
...
```
For role display, we can use templates:
```
<el-table-column label="主角色" min-width="100">
  <template #default="{ row }">{{ roleLabel(row.primaryRoleCode) }}</template>
</el-table-column>
```
But TS in template slot scope: In Vue template, `{ row }` is any by default? Vue language tool might type row as any? In `<script setup>`, Volar infers slot scope from el-table but as any. The task says "不要用 any". Using `{ row }` doesn't write `any`, but row may be any. However spec says "脚本中有接收 unknown 并做类型收窄的函数（如 roleLabel 接收 string | null）". It's okay if roleLabel accepts string | null. For edit row, we can define handler `function handleEdit(user: User)` and in template `@click="handleEdit(row)"`; but row maybe any not assignable? With el-table's slot type perhaps row any. In template type-checking, `row` implicit any? In strict vue-tsc, template expressions may get `any` from component slots? We need avoid noImplicitAny? This can be tricky. We can provide a type-safe wrapper by using table slots with `#default="scope"` and then pass `scope.row` to function, but still scope any. We can mitigate using `el-table-column` with prop and `formatter` perhaps. For action columns, we need row data.

Alternative use `el-table` `:data="items"` and table-column with scoped slot:
```
<el-table-column label="操作" width="140" fixed="right">
  <template #default="scope">
    <el-button ... @click="openEdit(scope.row)">编辑</el-button>
...
```
`scope.row` is any -> TS errors maybe not in template unless noImplicitAny. But Vue template typecheck may flag "property row does not exist on type ..."? Need know Element Plus types. We could avoid type errors by wrapping:
```
function rowOf(scope: { row: User }): User { return scope.row; }
```
And use `openEdit(rowOf(scope))`. But `scope` type may still be any? We could define a function that accepts unknown and validate? In template, passing unknown? Hmm.

The task note: "不要在模板标签名上写泛型" means don't use `<el-table<X>>`. It likely expects template slot row type handling. We can define handler functions taking `unknown` and narrow:
```
function rowAsUser(row: unknown): User {
  if (typeof row !== 'object' || row === null) throw new Error('无效行数据');
  return row as User; // maybe not allowed "大范围断言"? But we can validate minimal
}
```
But using `as` maybe okay if narrow. Better:
```
function isUser(value: unknown): value is User {
  return typeof value === 'object' && value !== null && 'id' in value;
}
function rowUser(row: unknown): User {
  if (!isUser(row)) throw new Error('invalid row');
  return row;
}
```
Then template `openEdit(rowUser(scope.row))`. But still `scope.row` any unknown? Use `rowUser` accept unknown. Fine.

But can we use `#default="{ row }"` with any? It may not type-check. Maybe more straightforward to use `#default="scope"` and `scope.row` as any; but that may not error. The task explicitly says no any, but that's in TS code, not template. We can use `rowUser(scope.row)`.

Need ensure `rowUser` does not use `any`. Good.

For formatter in role columns we can use `:formatter="(row: User) => roleLabel(row.primaryRoleCode)"` but no need slot. Could do:
```
<el-table-column label="主角色" min-width="100">
  <template #default="scope">
    {{ roleLabel(rowUser(scope.row).primaryRoleCode) }}
  </template>
</el-table-column>
```
Good.

For status:
```
<el-table-column label="状态" width="90">
  <template #default="scope">
    <el-tag :type="rowUser(scope.row).status === 'active' ? 'success' : 'info'" size="small">
      {{ rowUser(scope.row).status === 'active' ? '启用' : '停用' }}
    </el-tag>
  </template>
</el-table-column>
```
Would rendering multiple `rowUser` calls okay.

Action:
```
<el-table-column label="操作" width="140" fixed="right">
  <template #default="scope">
    <template v-if="canManage">
      <el-button link type="primary" size="small" @click="openEdit(rowUser(scope.row))">编辑</el-button>
      <el-dropdown trigger="click" @command="(command: string) => handleCommand(command, rowUser(scope.row))">
        <el-button link type="primary" size="small">
          更多<el-icon class="el-icon--right"><ArrowDown /></el-icon>
        </el-button>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item command="reset">重置密码</el-dropdown-item>
            <el-dropdown-item
              command="toggle"
              :disabled="!canDisable(rowUser(scope.row))"
              :class="{ 'danger-item': rowUser(scope.row).status === 'active' }"
            >
              {{ rowUser(scope.row).status === 'active' ? '停用' : '启用' }}
            </el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
      <span v-if="isLastBoss(rowUser(scope.row))" class="boss-hint">不能停用最后一个 BOSS</span>
    </template>
  </template>
</el-table-column>
```
Need function handleCommand(command: string, user: User). But in template `handleCommand` receives command maybe string | number | object. We can define accepts `command: string | number | object` but we only need string. Update:
```
function handleCommand(command: string | number | object, user: User): void {
  if (command === 'reset') void resetPassword(user);
  else if (command === 'toggle') void toggleStatus(user);
}
```
No any.

But note el-dropdown's @command type passes `string | number | object`. Fine.

Need `isLastBoss` helper computed maybe:
```
function isLastBoss(user: User): boolean { return user.primaryRoleCode === 'boss' && activeBossCount.value <= 1; }
```
Only show if last boss active? Spec: "最后一个 BOSS 的停用项：disabled，且菜单外显示提示文字「不能停用最后一个 BOSS」". Existing code displayed hint only if user.primaryRoleCode boss && activeBossCount <= 1. Use same. CanDisable for active boss last false, for inactive boss? `isLastBoss` shows maybe even disabled boss? activeBossCount counts active boss, so if user disabled boss and activeBossCount <=1 (maybe 0), isLastBoss true incorrectly. Existing code: `v-if="user.primaryRoleCode === 'boss' && activeBossCount <= 1"` no status check. But canDisable returns true if user.status !== 'active', so not disabled. Yet hint might show. Should we preserve existing? Spec says "最后一个 BOSS 的停用按钮禁用并提示". Maybe only active last boss. Better `isLastBoss(user) => user.status === 'active' && user.primaryRoleCode === 'boss' && activeBossCount.value <= 1`. But existing test for last boss with active boss. Not for disabled boss. Keep maybe add status active to avoid erroneous hint. However DoD says preserve existing logic? Existing `activeBossCount` already counts active, and `canDisable` includes status. For hint, existing condition could show for disabled boss if activeBossCount 0. We'll align spec with active status: `user.status === 'active' && user.primaryRoleCode === 'boss' && activeBossCount <= 1`. But maybe test with `primaryRoleCode boss` and active. Fine.

Need `canDisable` function same. Use `rowUser` maybe after.

Loading skeleton: `<el-skeleton v-if="loading" :rows="6" animated />`.

Pagination: `v-model:current-page="page"` but page is ref; in template v-model works. Spec: `<el-pagination v-model:current-page="page" ... @current-change="handlePageChange" />`. Note page is reactive; in script we set page = next in handlePageChange then load. But v-model already updates page automatically. In `handlePageChange(next)` we can just `await load()` without assigning page? But `v-model:current-page` updates page before current-change event. We can remove assignment to avoid duplicate. Spec says handlePageChange maybe set. But not necessary. For tests, no issue. Keep `async function handlePageChange(next: number) { await load(); }` and v-model handles. However our load uses page.value which has been updated by v-model. Good. But if v-model update not synchronous? current-change probably after update. Better set `page.value = next` in handler. But then v-model does same. It's okay. We'll keep `page.value = next; await load();`.

Need `pageSize` constant 20. In pagination `:page-size="pageSize"`. `page-size` prop accepts number. Good.

Need `total` etc.

Success messages: `ElMessage.success`. Need import { ElMessage } from 'element-plus'; no issue.

Need CSS scoped with variables. Since Element Plus not hardcode color. We can add custom classes.

Potential issue: `el-dropdown` with command and user row. In tests, el-dropdown is complex. Need update tests carefully to interact with dropdown menu.

Let's design test file. Existing `users.spec.ts` is in allowed range and we need modify. DoD says no Teleport stub, add ElementPlus plugin, preserve 4 case names and add new cases 5-8. Need implement all 8 cases.

Need ensure tests pass in jsdom. Element Plus components may access DOM APIs. Need maybe install `@vue/test-utils` etc.

We need know how to click dropdown item. Element Plus el-dropdown, trigger click. To open, trigger click on dropdown trigger button (the button containing 更多). Menu items rendered maybe in a popper appended to body. Test should attach to document.body? Spec says use attachTo document.body. Good.

Potential issue: `el-dropdown` popper teleports to body and async. Need wait `flushPromises` or `nextTick` plus maybe transition. We can await `nextTick` and maybe `vi.waitFor`? Vitest may not have waitFor. But we can use `await flushPromises(); await nextTick();` maybe enough. Element Plus uses `ElPopper` with teleport. We may need `await nextTick()` twice. Could use `await new Promise(resolve => setTimeout(resolve, 0))`? But not ideal. The spec says "await flushPromises() 或 await nextTick()". We'll use both.

Need handle attachTo document.body for UsersView mount to find dialogs and dropdown. The test uses mount. We'll modify `mountUsers`:
```
function mountUsers(pinia) {
  return mount(UsersView, {
    attachTo: document.body,
    global: { plugins: [pinia, ElementPlus] }
  });
}
```
But mounting to body multiple times can leave DOM. We should cleanup with `wrapper.unmount()` in afterEach maybe. Not necessary but good. Add afterEach cleanup `document.body.innerHTML = ''`.

Need ElementPlus import may be heavy but okay. Need maybe `import ElementPlus from 'element-plus'`.

Need stub RouterLink? In SettingsLayout test uses manual RouterLink stub; okay. In UsersView no router needed.

Need for '停用' menu item: we need to open dropdown and click. We need provide button that opens dropdown. In UsersView action column: button "更多". But test helper `buttonByText` finds by text includes. "更多" button works. Then after click, menu items appear in body. Need query from `document.body`:
```
const menuItems = Array.from(document.body.querySelectorAll('.el-dropdown-menu__item'));
const disableItem = menuItems.find(el => el.textContent?.includes('停用'));
await disableItem.click();
```
But trigger click on `disableItem`. Element Plus may handle. Need maybe await nextTick after opening. 

Need ensure `confirmDanger` mocked resolved true. `toggleStatus` calls confirmDanger and then setUserStatus. Good.

For reset password, open dropdown, click reset item. Use similar. Need ensure after clicking, popup closes etc.

New cases:
- Search triggers list refresh with keyword. Since `buttonByText` not relevant. We need find input. `wrapper.find('input[type="text"]')` maybe Element Plus renders input type text? `el-input` renders input type text. Could set value:
```
const input = wrapper.find('.users-filters input'); // we add class? Maybe easier use wrapper.find('input').setValue('alice'); await input.trigger('keyup.enter'); 
```
But el-input component might use native input. We can use `wrapper.find('input').setValue('alice'); await wrapper.find('input').trigger('keyup.enter'); await flushPromises();`
Need assert mockedList called with params including keyword.
Be careful `mockedList` mock return default one user. We want empty for search? Spec says mock empty list for search case. We'll adjust.

- Empty list displays empty state: mock list resolved empty, mount, await, expect text includes '暂无用户'. Good.
- Load failure: mock list rejects `new ApiError('加载用户失败')`. Need import ApiError from api/client? In test can import. We can just `new Error`? Spec says `new ApiError`. But test can import from '../../api/client'. Then mount, flush, expect error text. Click 重试 from body? The retry button inside wrapper, `buttonByText(wrapper, '重试')` should find. Then expect mockedList called twice.
- Role display Chinese: mock user primaryRoleCode engineer, kpiRoleCode leader, mount, flush, expect text 工程师 组长; not contain english codes. Need be mindful `engineer` code might appear in DOM via only role display; we do not render raw code, so okay.

Need preserve existing test names exactly and intents.

Potential issue: "临时密码关闭后不再显示" test: It clicks 重置密码 button directly? Existing old test found button "重置密码" in action row. Now it's inside dropdown, so test must open dropdown and click menu item. Update accordingly. But preserve case name.

Need ensure "设置台导航与用户列表、弹窗、停用调用": This test currently:
- mount SettingsLayout with RouterLink stub
- expect nav text
- mount UsersView, flush
- expect alice, 爱丽丝
- click 新建用户 -> expect .user-form exists (from document.body)
- click 编辑 -> expect .user-form exists
- click 停用 (old button) -> now must open dropdown and click 停用.

Need keep same case name.

Need update UserFormModal. It must use `el-dialog`, `el-form`, `el-input`. We need maintain props/emit. Keep validation with manual errors plus el-form rules? Spec recommends el-form rules, but can use manual error props. We'll use `el-form` with model and `el-form-item` `:error="errors.username"` etc. But need `el-form` `@submit.prevent="submit"` maybe. Actually `el-form` renders a `<form>`? Element Plus el-form uses `<form>` by default? It renders form element. `@submit.prevent` should work. We'll use `<el-form class="user-form" label-width="90px" @submit.prevent="submit">`. But our button in footer is outside el-form? If footer is in dialog slot, and click type not submit, maybe we can just call submit on click, no need form submit. Spec shows `<el-form @submit.prevent="submit">` and footer button click submit. We'll do both. But we need ensure pressing Enter in input doesn't submit unexpectedly. Fine.

Need use `el-input` with `v-model`. For number fields, `el-input` with `v-model="form.primary_role_id"`; maybe type="number". In Element Plus `el-input` supports `type="number"` but number v-model string? It returns string. Our form fields are strings. okay. We can use `type="number"` but may have up/down spinners, still okay. Spec says "el-input（number）".

Need `el-form-item` errors. Use `:error` prop. For required asterisk? `required` prop on form-item. We can set `required` for username, display_name, password? Not necessary but okay.

Need maintain `form` reactive string fields.

Need `watch` sync. Good.

Need `submit` function the same.

Need success? UserFormModal emits submit; UsersView handles success message.

Need `el-dialog` teleports to body. Tests attach body; fine.

Potential issue with `dialogs` and `destroy-on-close`. Not necessary.

Need `before-close`? No.

Need CSS. Avoid hardcoded colors. We can use CSS vars. But Element Plus has own. Do not set hardcoded colors in scoped. Fine.

Need ResetPasswordModal similar.

Need SettingsLayout. Use el-alert instead of BaseError. In template:
```
<el-alert v-if="!canView" type="error" :closable="false" title="无权限访问设置台（403）" />
```
Script no import BaseError. Keep groups etc.

Need style for settings layout. Existing CSS is fine but maybe keep. Ensure no BaseError import.

Need UsersView no imports of `components/base`, form, table. We'll not import.

Potential issue with type import `type User` from api/users exists.

Now think about tests and Element Plus plugin. `ElementPlus` dramatically heavy and may need `ResizeObserver` in jsdom. Element Plus table may use ResizeObserver. jsdom doesn't have it. Existing tests maybe didn't use ElementPlus components, so need polyfill. We can add in test:
```
class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}
global.ResizeObserver = global.ResizeObserver ?? ResizeObserverMock;
```
But not sure. Element Plus table uses `useResizeObserver` maybe requiring ResizeObserver. In jsdom, if missing, maybe warns or errors. We should add to test setup. Also `matchMedia` perhaps. For `el-dropdown`, uses Popper and might need getBoundingClientRect. jsdom elements have getBoundingClientRect returns 0. Fine.
Need add `window.matchMedia`? Possibly.

We'll include in test before mount:
```
Object.defineProperty(window, 'matchMedia', { writable: true, value: vi.fn().mockImplementation(query => ({ matches:false, media:query, onchange:null, addListener:vi.fn(), removeListener:vi.fn(), addEventListener:vi.fn(), removeEventListener:vi.fn(), dispatchEvent:vi.fn() })) });
class ResizeObserverMock { observe(){} unobserve(){} disconnect(){} }
global.ResizeObserver = global.ResizeObserver ?? ResizeObserverMock;
```
Need no `any`. For `global.ResizeObserver = ...` type may conflict. We can define:
```
vi.stubGlobal('ResizeObserver', ResizeObserverMock);
```
Actually Vitest `vi.stubGlobal('ResizeObserver', ResizeObserverMock)` works. We can use. But if Element Plus expects window.ResizeObserver, stubGlobal sets globalThis. Fine.

Need import ElementPlus from 'element-plus'. Could also import 'element-plus/dist/index.css'? Test may not need css. Not necessary. But maybe components use CSS? tests don't.

Potential issue: Vue test utils mount with `global.plugins` will run ElementPlus install, maybe sets global zIndex etc. okay.

Now important: test existing file stub `vue-router`. Since UsersView does not use router. SettingsLayout uses router. Good.

Need mount SettingsLayout with `global.plugins [pinia, ElementPlus]`? It uses el-alert. Should include ElementPlus to render el-alert. Yes. In test cases, update mount SettingsLayout global plugins both.

Need RouterLink stub in first test. In second test no RouterLink stub (RouterView true), okay.

Need `mountUsers` attachTo body and plugin ElementPlus. `attachTo` may affect wrapper.find? Should still work. But after unmount cleanup.

Need helper to open dropdown:
```
async function openMoreMenu(wrapper: ReturnType<typeof mount>) {
  const moreButton = buttonByText(wrapper, '更多');
  expect(moreButton).toBeDefined();
  await moreButton?.trigger('click');
  await flushPromises();
  await nextTick();
}
```
But `buttonByText` returns DOMWrapper<Element> | undefined. We'll handle.

To find dropdown items, query `document.body.querySelectorAll('.el-dropdown-menu__item')`. But `el-dropdown` popper may be in body and class maybe `el-dropdown-menu__item`. Use:
```
const allItems = Array.from(document.body.querySelectorAll('.el-dropdown-menu__item'));
const item = allItems.find((node) => node.textContent?.includes(text));
```
Then `await (item as HTMLElement).click();` But need cast maybe `item as HTMLElement`. Could use type guard. In test we can use `HTMLElement`.
```
function menuItem(text: string): HTMLElement {
  const items = Array.from(document.querySelectorAll('.el-dropdown-menu__item'));
  const item = items.find((node) => node.textContent?.includes(text));
  if (!item || !(item instanceof HTMLElement)) throw new Error(`找不到菜单项：${text}`);
  return item;
}
```
Use `document.querySelectorAll`. We don't use any.

Need close menu maybe after. After click on menu item, element may disappear. Fine.

Potential issue: `el-dropdown` default `persistent` true? In Element Plus, persistent defaults true for dropdown? Actually popover defaults true. In our template, we can set `:persistent="false"` maybe spec mentions persistent false and async. But persistent false means menu removed when hidden. That's okay. If set false, after opening, menu may appear quickly; test wait. We can set `:persistent="false"` as optional. Not necessary.

Need handle "更多" button text. `el-button link` with icon may render text "更多". `buttonByText` sees button text includes "更多". Good.

Now potential issue with `el-dropdown` `@command` in template. In Vue template, `(command: string) => handleCommand(command, rowUser(scope.row))`. Can't use typed function parameter directly in template? It's okay to use arrow? But may type issue because `command` inferred as any? We can define `function onCommand(command: string | number | object, scope: unknown)` and in template `@command="(command) => handleCommand(command, rowUser(scope.row))"` with unknown tuple? Better avoid arrow type annotations in template. Use method reference? But need pass user. Could set a variable in scope: in template, use `@command="handleCommand($event, rowUser(scope.row))"`. `$event` is any? In Vue template, `$event` is untyped? Probably any. If we pass `$event` to function accepting `string | number | object`, any assignable to union? In strict, any is assignable, so no error. But do we avoid using any? It's template `$event`, not our code. That may be accepted. We can use `@command="handleCommand($event, rowUser(scope.row))"`. `$event` is built-in. This avoids arrow with type. Good.

In template, `scope` variable from el-table slot is untyped. `scope.row` passed to `rowUser`, which accepts unknown. Good.

Need `rowUser` function:
```
function parseUser(value: unknown): User | null {
  if (typeof value !== 'object' || value === null) return null;
  const candidate = value as Record<string, unknown>;
  if (typeof candidate.id !== 'number') return null;
  return value as User;
}
```
But `as Record` okay. Or simpler:
```
function asUser(value: unknown): User {
  if (
    typeof value === 'object' &&
    value !== null &&
    'id' in value &&
    typeof (value as { id: unknown }).id === 'number'
  ) {
    return value as User;
  }
  throw new Error('无效用户行');
}
```
This uses assertions. Acceptable? Could be okay. We don't use any.

But in template if `row` is not valid, throw. Fine.

Actually maybe we can avoid row type issue by using column `prop` for simple columns and `formatter` for role. For action column, still need row. We can use `:formatter` for role? `el-table-column` `formatter` accepts `(row: any, column: any, cellValue: any, index: number)` with any. But script defines function accepting `(row: User) => ...`? Type mismatch maybe. It might use any and not error. But no need.

Alternative use `#default="{ row }"` and `@click="openEdit(row)"`. Type-checking likely not strict for template slot because `row` from `el-table` is defined as `any` in Element Plus types? The task says no any but that's external. It might actually compile. Let's evaluate: In template, `row` from slot `#default="scope"` is type? The slot gives scope type from ElTable. In Element Plus, TableColumn default slot type maybe has `row: any`? If so, passing `row` to `openEdit(row: User)` may be okay because any assignable. Vue-tsc with noImplicitAny may report `Parameter 'scope' implicitly has an 'any' type`? But it's a template slot, not a function parameter in our code. Volar may not impose. Likely okay. But to be safe, use `rowUser`.

Let's think if `rowUser` with unknown and object check is enough. If Element Plus passes a primitive? no.

Need no `any` in script. Fine.

Now test file has `TeleportStub` removed. Need no `stubs: {Teleport}`. Ensure no occurrence of `Teleport`. In final grep DoD says no Teleport. We'll remove entirely.

Need also maybe `vi.mock('vue-router')` etc unchanged.

Now let's draft files.

First `UsersView.vue`.

Potential issue with `ElMessage` import and mock? In tests, ElementPlus includes ElMessage service but our component imports `ElMessage` and calls. Tests mock listUser etc. ElMessage in jsdom maybe okay. It will render to document.body. That's fine. Success messages might create element text; could interfere with tests? In first test after create/edit maybe we don't actually submit. We only open modal and close. For toggle status, `toggleStatus` will call `ElMessage.success('用户已停用')`. That adds message to body. `wrapper.text()` maybe not include body. Fine. But `document.body` contains message; test queries dropdown maybe also message? Not issue. We should maybe not unmount immediately. But afterEach clean body.

Need ensure `buttonByText(wrapper, '停用')` no longer finds standalone button; we update.

New success messages not in spec? Spec says call success. Good.

Now UserFormModal.

Script:
```
import { computed, reactive, watch } from 'vue';
import type { User } from '../../api/users';

...
const form = reactive({...});
...
function submit(): void { ...}
```
No base imports. Template:
```
<el-dialog
  :model-value="visible"
  :title="isEdit ? '编辑用户' : '新建用户'"
  width="520px"
  :close-on-click-modal="false"
  @update:model-value="!$event && emit('cancel')"
>
  <el-form label-width="90px" @submit.prevent="submit">
    <el-form-item label="用户名" :error="errors.username" required>
      <el-input v-model="form.username" :disabled="isEdit" />
    </el-form-item>
    <el-form-item label="姓名" :error="errors.displayName" required>
      <el-input v-model="form.display_name" />
    </el-form-item>
    <el-form-item label="邮箱" :error="errors.email">
      <el-input v-model="form.email" type="email" />
    </el-form-item>
    <el-form-item label="电话">
      <el-input v-model="form.phone" />
    </el-form-item>
    <el-form-item v-if="!isEdit" label="初始密码" :error="errors.password" required>
      <el-input v-model="form.password" type="password" show-password />
    </el-form-item>
    <div class="user-form-grid">
      <el-form-item label="主角色 ID" :error="errors.role" required>
        <el-input v-model="form.primary_role_id" type="number" />
      </el-form-item>
      <el-form-item label="KPI 角色 ID">
        <el-input v-model="form.kpi_role_id" type="number" />
      </el-form-item>
      <el-form-item label="组织 ID">
        <el-input v-model="form.org_unit_id" type="number" />
      </el-form-item>
    </div>
    <el-form-item label="企微账号">
      <el-input v-model="form.wecom_userid" />
    </el-form-item>
  </el-form>
  <template #footer>
    <el-button @click="emit('cancel')">取消</el-button>
    <el-button type="primary" :disabled="invalid || submitting" :loading="submitting" @click="submit">保存</el-button>
  </template>
</el-dialog>
```
Note `errors.role` error appears only on 主角色 ID; good.

But spec says error display either `el-form-item` error or rules. Good.

Need `label-width="90px"` maybe grid with three form items each label width 90 and input maybe small. Fine.

Potential issue: `el-form` label-width in grid, each form item label on left and width 90, but grid width 3 columns maybe labels consume too much. Fine.

Need `class="user-form"` for test `.user-form` exists on form. We add class to `el-form`, test `.user-form` finds form.

Need CSS scoped. Hardcoded? Use gap etc. `.user-form-grid` display grid etc. No hardcoded color. Fine.

ResetPasswordModal:
```
<script setup>
import { ElMessage } from 'element-plus';
...
async function copyPassword(password: string | null): Promise<void> {
  if (!password) return;
  try {
    await navigator.clipboard.writeText(password);
    ElMessage.success('已复制到剪贴板');
  } catch {
    // 剪贴板不可用时仍可手动复制。
  }
}
</script>
<template>
 <el-dialog :model-value="visible" title="重置密码" width="420px" :close-on-click-modal="false" @update:model-value="!$event && emit('close')">
  ...
  <template #footer>...
```
Need `ElMessage` import. No base. CSS no hardcoded. `reset-value` use variables.

SettingsLayout: simply remove import BaseError, use el-alert. Template as spec. Keep styles.

Now test file `users.spec.ts`. Need rewrite.

Let's plan exact test file content.

```
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount, VueWrapper } from '@vue/test-utils';
import { createPinia, setActivePinia, type Pinia } from 'pinia';
import { defineComponent, h, nextTick } from 'vue';
import ElementPlus from 'element-plus';
import { ApiError } from '../../api/client';
...
```
Need import type `VueWrapper` maybe from `@vue/test-utils` available. Use `ReturnType<typeof mount>`? Could avoid type complexity: helper `function buttonByText(wrapper: VueWrapper, text: string)`; we can type narrow. `import type { VueWrapper } from '@vue/test-utils'` exists? likely. If not, use `ReturnType<typeof mount>`. But mount is generic; `ReturnType<typeof mount>` might be broad. We can avoid explicit type for wrapper by using `any`? Not allowed in TS? In tests maybe no lint? But task says no any. Let's use `VueWrapper` from '@vue/test-utils'. Check existence. @vue/test-utils exports `VueWrapper` class. Good:
```
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
```

Mocked functions:
```
const { replaceMock } = vi.hoisted(() => ({ replaceMock: vi.fn() }));
```
Then mock vue-router.

Mock confirm and api users.

After mocks, import components and APIs.

Need `mockedList = vi.mocked(listUsers)` etc.

Define `ResizeObserverMock` class and `vi.stubGlobal('ResizeObserver', ResizeObserverMock);` before mount maybe top-level after imports? Could do in beforeEach.

Define `TeleportStub` removed. No Teleport.

Define `user()` same.

`setupStore(permissions: string[])` same returns Pinia. Import `Pinia` type.

`mountUsers(pinia: Pinia)`:
```
return mount(UsersView, {
  attachTo: document.body,
  global: { plugins: [pinia, ElementPlus] },
});
```

`mountLayout(pinia, options?)`: maybe:
```
function mountLayout(pinia: Pinia) {
 return mount(SettingsLayout, {
   attachTo: document.body,
   global: {
     plugins: [pinia, ElementPlus],
     stubs: {
       RouterView: true,
       RouterLink: defineComponent({...}),
     },
   },
 });
}
```
But first test needs custom RouterLink stub and expect nav text. We can create helper.

Need `afterEach(() => { document.body.innerHTML = ''; })`. But if wrapper still mounted? We unmount in afterEach? We can call `wrapper.unmount()`? Better:
```
let wrapper: VueWrapper | undefined; // not good
```
Simpler in each test use local wrapper; afterEach `document.body.innerHTML = ''` removes DOM, but Vue components may still be mounted and warn? Maybe okay. But unmount is better. We can not track. Use `enableAutoUnmount(afterEach)` from @vue/test-utils? Is that available? Yes `enableAutoUnmount` maybe from `@vue/test-utils`. But not sure. Could import `enableAutoUnmount` and call afterEach. But task didn't mention. We can avoid; tests existing didn't cleanup. Only one test per mount. But Element Plus dialogs teleported to body and we need remove. `document.body.innerHTML=''` may conflict with Vue component still referencing elements, but likely fine after test. However multiple wrappers in first test (layout and users). Both remain. After test, we could call `layout.unmount(); wrapper.unmount()` manually. But in before/after not accessible. We'll simply not worry; jsdom cleanup after each? Vitest default environment resets? Actually jsdom global not reset per test. But we can set afterEach to clear body.

We'll add:
```
afterEach(() => {
  document.body.innerHTML = '';
});
```
This may cause Vue unmount warnings? Maybe not.

Need `vi.stubGlobal` for ResizeObserver. Put in beforeEach:
```
vi.stubGlobal('ResizeObserver', class {
  observe() {}
  unobserve() {}
  disconnect() {}
});
```
Type class with methods lacking `resize`? okay. But if TS strict, class methods no explicit return types? We can type:
```
class ResizeObserverMock {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}
```
Then `vi.stubGlobal('ResizeObserver', ResizeObserverMock)`.
MatchMedia:
```
vi.stubGlobal('matchMedia', vi.fn().mockImplementation((query: string) => ({
  matches: false,
  media: query,
  onchange: null,
  addListener: vi.fn(),
  removeListener: vi.fn(),
  addEventListener: vi.fn(),
  removeEventListener: vi.fn(),
  dispatchEvent: vi.fn(),
})));
```
But `vi.stubGlobal` first param string; okay. The type of returned object may match. Fine.

Need ensure `ElMessage` works in test; Element Plus plugin maybe installs a message component. Fine.

Helper `menuItemByText`:
```
function menuItemByText(text: string): HTMLElement {
  const items = Array.from(document.querySelectorAll('.el-dropdown-menu__item'));
  const item = items.find((node) => node.textContent?.includes(text));
  if (!item || !(item instanceof HTMLElement)) {
    throw new Error(`找不到下拉菜单项：${text}`);
  }
  return item;
}
```
Need `document` available.

Helper `openMoreMenu(wrapper: VueWrapper)`:
```
async function openMoreMenu(wrapper: VueWrapper): Promise<void> {
  const more = buttonByText(wrapper, '更多');
  expect(more).toBeDefined();
  await more?.trigger('click');
  await flushPromises();
  await nextTick();
}
```
But `buttonByText` maybe returns `DOMWrapper<Element> | undefined`. If undefined, expectation fails but `await undefined?.trigger` okay. Might throw. Fine.

`buttonByText`:
```
function buttonByText(wrapper: VueWrapper, text: string) {
  return wrapper.findAll('button').find((button) => button.text().includes(text));
}
```
Works.

Now test cases.

BeforeEach:
```
beforeEach(() => {
  vi.clearAllMocks();
  mockedConfirm.mockResolvedValue(true);
  mockedList.mockResolvedValue({ items:[user()], page:1, pageSize:20, total:1});
  mockedStatus.mockResolvedValue(user({status:'disabled'}));
  mockedReset.mockResolvedValue({temporaryPassword:'Temp#12345'});
});
```

Case 1:
```
it('设置台导航与用户列表、弹窗、停用调用', async () => {
  const pinia = setupStore(['settings.view','user.manage']);
  const layout = mount(SettingsLayout, {
    attachTo: document.body,
    global: {
      plugins: [pinia, ElementPlus],
      stubs: {
        RouterLink: defineComponent({ props: ['to'], setup(props, {slots}) { return () => h('a', { href: String(props.to) }, slots.default?.()); } }),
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
  expect(document.body.querySelector('.user-form')).not.toBeNull();

  await buttonByText(wrapper, '编辑')?.trigger('click');
  await flushPromises();
  expect(document.body.querySelector('.user-form')).not.toBeNull();

  await openMoreMenu(wrapper);
  await flushPromises();
  const disable = menuItemByText('停用');
  expect(disable.classList.contains('is-disabled') || disable.getAttribute('aria-disabled') === 'true').toBe(false);
  await disable.click();
  await flushPromises();
  expect(mockedStatus).toHaveBeenCalledWith(1, 'disabled');
});
```
But we need close the first modal before opening edit? `openEdit` opens while create dialog still present. Actually clicking 编辑 behind dialog might be blocked because dialog modal overlay covers; but test trigger on button in wrapper may still work? In jsdom, overlay doesn't block click. The button exists in table. When we first click 新建, dialog opens and likely wrapper still contains button? Modal overlay might not remove background. The edit button is in table behind dialog. Test `buttonByText(wrapper, '编辑')` finds table button. Trigger works. Then second dialog opens. Fine. `.user-form` exists twice (both dialogs?) Multiple dialogs may be appended to body. `.user-form` exists. Fine. But later open dropdown maybe table behind modal. Clicking 更多 while dialogs are open maybe overlay prevents? In jsdom no. But dialogs teleported to body remain. The `更多` button exists in table. Could still click. But there are duplicate `.el-dropdown`? We need ensure `buttonByText(wrapper,'更多')` finds button in table only; dialog doesn't have 更多. Good.

But there may be issues: multiple dialogs open causing z-index. `menuItemByText` queries body and may find dropdown menu behind dialog. Fine.
Should we close dialogs after assertions to avoid interference? Not necessary. But opening dialogs could add many elements. Maybe better close via cancel? Test doesn't. Existing test didn't. okay.

Case 2:
```
it('无 settings.view 时跳转 403', async () => {
  const pinia = setupStore(['user.manage']);
  const layout = mount(SettingsLayout, {
    attachTo: document.body,
    global: { plugins: [pinia, ElementPlus], stubs: { RouterView: true } },
  });
  await flushPromises();
  expect(layout.text()).toContain('无权限访问设置台');
  expect(replaceMock).toHaveBeenCalledWith('/403');
});
```
Need `RouterView: true` but no RouterLink stub maybe not used because !canView. fine.

Case 3:
```
it('最后一个 BOSS 停用按钮禁用并提示', async () => {
  mockedList.mockResolvedValue({ items:[user({username:'boss1', primaryRoleCode:'boss'})], page:1, pageSize:20, total:1});
  const wrapper = mountUsers(setupStore(['settings.view','user.manage']));
  await flushPromises();
  await openMoreMenu(wrapper);
  const disable = menuItemByText('停用');
  await flushPromises();
  expect(disable.classList.contains('is-disabled')).toBe(true); // Element Plus disabled class on li maybe 'is-disabled'
  expect(wrapper.text()).toContain('不能停用最后一个 BOSS');
});
```
But `wrapper.text()` may not include body popup item hint? The hint is in table cell, so wrapper text includes. Good. `disable.classList.contains('is-disabled')` maybe Element Plus class on `<li class="el-dropdown-menu__item is-disabled">`. Yes. If not, use `aria-disabled` true. Could assert both:
```
const disabled = disable.classList.contains('is-disabled') || disable.getAttribute('aria-disabled') === 'true';
expect(disabled).toBe(true);
```

Case 4:
```
it('临时密码关闭后不再显示', async () => {
  const wrapper = mountUsers(...);
  await flushPromises();

  await openMoreMenu(wrapper);
  await click menuItemByText('重置密码');
  await flushPromises();
  expect(document.body.textContent).toContain('Temp#12345');

  // click close button in reset dialog. But there are maybe multiple dialogs from previous? In this test only reset dialog.
  const closeButton = Array.from(document.body.querySelectorAll('button')).find(btn => btn.textContent?.includes('关闭'));
  expect(closeButton).toBeDefined();
  await closeButton?.click();
  await flushPromises();
  expect(document.body.textContent).not.toContain('Temp#12345');

  mockedReset.mockReturnValue(new Promise(() => undefined));
  await openMoreMenu(wrapper);
  await menuItemByText('重置密码').click();
  await flushPromises();
  expect(document.body.textContent).not.toContain('Temp#12345');
});
```
But after clicking reset, the reset dialog has close button "关闭". The menu popup closes. Good. The button text maybe "关闭" exact. Use query.

Need ensure `openMoreMenu` after first reset maybe dropdown menu closed. After clicking reset item, dropdown closes. `openMoreMenu` clicks 更多 button again. But there may be two "更多" buttons? Only one table row. Fine.
Potential issue: after reset, `document.body.textContent` includes 'Temp#12345' and maybe button "关闭". After close, dialog teleported removed? With `el-dialog` default `destroy-on-close` false but hidden via display none. `textContent` might still include? Element Plus dialog uses `v-show` and keeps element in DOM with display none. If it remains in body with hidden, textContent still includes Temp#12345, causing test failure. This is crucial. Spec says "el-dialog 关闭时可能隐藏而 DOM 还在；测试断言 `document.body.textContent` not contain` could fail." We need design tests to check visibility or use wrapper? Existing spec says after close should not display; but if DOM still contains hidden text, `textContent` includes it. Need be careful. How to test actual display? We can assert `resetVisible`? But test can't access internal. Better use `document.body.querySelector('.el-dialog')` style display none or `.el-dialog` not visible. But spec says "断言 Temp#12345 不显示". We can use `wrapper.text()`? The reset dialog is teleported to body, not in wrapper. So `wrapper.text()` won't include it even when open. Existing test used `wrapper.text()` to contain Temp#12345 because old BaseModal maybe not teleported? Actually old BaseModal likely not teleported. With el-dialog, it's teleported to body, so `wrapper.text()` doesn't include. We need query `document.body`.

For assertion "不显示", we can check visible text? Element Plus dialog when closed may add `display: none` to overlay and dialog. `document.body.textContent` still includes. Better query the dialog content and check its `offsetParent`? In jsdom, display none maybe no layout but `offsetParent` null for `display:none`. We can check `el-dialog` element's `style.display` or `v-if` not. Element Plus dialog root maybe has `display: none` style when closed. We can find `.reset-password` and check `getComputedStyle(parentEl).display === 'none'` perhaps. But spec for tests may expect use `document.body.textContent` and could fail if hidden DOM remains. We need understand Element Plus `el-dialog` behavior in jsdom. It uses `v-show` on overlay; overlay has `style="display: none;"` when closed. The dialog content is inside overlay. `textContent` still includes hidden text. So we should assert on visible status:
```
function isVisibleByText(text: string): boolean {
  return Array.from(document.body.querySelectorAll('*')).some(el => {
    if (!(el instanceof HTMLElement)) return false;
    if (!el.textContent?.includes(text)) return false;
    return !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length);
  });
}
```
But jsdom layout may not have offset sizes always, even visible elements have zero if no dimensions? For HTML elements, offsetWidth may be 0 if inline? But `el-dialog` might have width style. For code element maybe 0. Could instead check closest overlay display not none. Simpler: Find `.el-dialog` containing Temp and check its `style.display !== 'none'`? The `.el-dialog` itself hidden via ancestor overlay. We can check ancestor with class `.el-overlay` and its style display:
```
function isTextVisible(text: string): boolean {
  const elements = Array.from(document.body.querySelectorAll('*'));
  const target = elements.find(el => el.textContent === text || el.textContent?.includes(text));
  if (!target) return false;
  let parent = target.parentElement;
  while (parent) {
    if (parent instanceof HTMLElement && parent.style.display === 'none') return false;
    parent = parent.parentElement;
  }
  return true;
}
```
But text may appear in multiple nodes. For Temp#12345, target could be `.reset-value` code. It's inside overlay. After close, any ancestor `.el-overlay` has style display none. So function returns false. We can use that.
Simpler helper:
```
function textVisibleInBody(text: string): boolean {
  const nodes = Array.from(document.body.querySelectorAll<HTMLElement>('*'));
  const candidates = nodes.filter(node => node.textContent?.includes(text) ?? false);
  return candidates.some(node => {
    let current: HTMLElement | null = node;
    while (current) {
      if (current.style.display === 'none') return false;
      current = current.parentElement;
    }
    return true;
  });
}
```
This should work if overlay display none. For visible, no display none ancestors. Good. But when dialog is open, overlay style display? It's visible, no none. Good.
Alternatively use `wrapper.findComponent({ name: 'ElDialog' })` maybe. But teleported. Could use `document.body` and check overlay style.

Maybe easier: In ResetPasswordModal, use `v-if="visible"` on `el-dialog`? Element Plus dialog supports `v-if`? But model-value false hides via teleport if `v-if` is on component? If we wrap `<el-dialog v-if="visible" ...>`, when visible false component is destroyed removed from DOM. That would make tests easy and maybe is better. Does spec require `:model-value="visible"`? They show using `:model-value`. But we can use `v-if` in addition? The component spec says "el-dialog migration: `BaseModal` → `el-dialog`". But if we use `v-if="visible"` around el-dialog, still el-dialog. We could do:
```
<el-dialog v-if="visible" :model-value="visible" ... @update:model-value...>
```
When visible false it destroys dialog, removing text. But then model-value always true when rendered. This simplifies tests and spec still has el-dialog. However spec's structure section shows `:model-value="visible"` without v-if. They might not mind. But "弹窗关闭时不清空表单数据（下次打开时通过 watch 重新同步）" - `v-if` destroys form DOM and re-renders; our reactive `form` state persists in parent component, but next open watch sync. It still works. But if we destroy, `el-dialog` no hidden text. This would make test assertions `document.body.textContent` not contain after close true. Good. But we need ensure `watch(visible)` still triggers. `visible` prop changes to true; component renders dialog if v-if. After close, component destroyed and visible false; next open re-created and watch maybe not immediate? The `watch` is in script setup, but component itself (UserFormModal) remains mounted in parent regardless of internal `v-if` on dialog, because `v-if` only applies to template element, not component. So `watch` still exists. Good. We can use `v-if="visible"` on `el-dialog` to destroy on close. Similarly ResetPasswordModal. This is a good idea to ensure tests and less hidden DOM. Does Element Plus `el-dialog` support being destroyed? yes if v-if. But one nuance: closing dialog will not animate, fine. The spec didn't forbid. We'll use `v-if="visible"` on both dialogs. But wait `el-dialog` with `v-if` and `:model-value="visible"` when visible true, model-value true; when visible false, component removed; we don't need `@update:model-value` to emit cancel? Trigger by close button calls emit('cancel') explicitly. If user clicks modal? close-on-click-modal false. If user presses ESC? not handled (close-on-click-modal false but ESC maybe close unless `close-on-press-escape` default true). `@update:model-value="!$event && emit('cancel')"` still handles model false if ESC or close icon. Because component exists while visible true. Good. Use `v-if="visible"`.

But in UserFormModal, `el-dialog` model-value visible. When visible true, after user closes via cancel, parent sets visible false and v-if removes. Good. For ResetPasswordModal same.

Then test `document.body.textContent` after close won't contain Temp because dialog removed. Great.

Need ensure when `visible` initially false, no dialog in DOM. Good.

Now test case 4: after reset, `document.body.textContent` contains Temp. Close button exists. After close, `document.body.textContent` should not contain Temp because v-if removes. Good.

But what about ElMessage success? Not relevant.

Now need test `document.body.querySelector('.user-form')` for UserFormModal. Since dialog v-if visible; when visible false no form. When click new, it appears. Good.

Potential issue: clicking 新建 button triggers `formVisible = true` and UserFormModal is always present but internal dialog v-if true. Good.

Now test case 1: after first dialog opened, `document.body.querySelector('.user-form')` not null. Then click edit behind? The button is in wrapper table, still there. `openEdit` sets editingUser and formVisible true. UserFormModal component's `watch` sees visible already true? It won't trigger sync from user because visible hasn't changed from true to true. Actually when first dialog is open, `props.visible` true, and then we click edit while modal still open (formVisible already true). `editingUser.value` changes, but `watch` on props.visible doesn't trigger because visible remains true. So form fields won't sync to edit user. The test only asserts `.user-form` exists, not content. But this could be an issue in real UI: opening edit while create modal open shouldn't happen because modal overlay blocks. In test, after clicking new, we probably should close before edit. Better close the first dialog by clicking Cancel or close. Or in test, after assert `.user-form`, close it. We can maybe not need to click edit after? DoD case says preserve intent "点击编辑按钮 → 断言弹窗出现". We can close first. Let's update test case:
```
await buttonByText(wrapper, '新建用户')?.trigger('click');
await flushPromises();
expect(document.body.querySelector('.user-form')).not.toBeNull();
await buttonByTextInBody('取消')?.click(); // close
await flushPromises();
await buttonByText(wrapper, '编辑')?.trigger('click');
await flushPromises();
expect(document.body.querySelector('.user-form')).not.toBeNull();
```
Need helper to click body button text. Could use `Array.from(document.body.querySelectorAll('button')).find(...)`.
Define:
```
function bodyButtonByText(text: string): HTMLElement | undefined {
  const button = Array.from(document.body.querySelectorAll('button')).find(
    (node) => node.textContent?.includes(text),
  );
  return button instanceof HTMLElement ? button : undefined;
}
```
Then click. But there are multiple "取消"? Only dialog cancel. After close, removed. Then edit dialog opens. Fine.

However after closing first dialog, `formVisible` false. Then click edit, `openEdit` sets editingUser and formVisible true. `watch` sees visible false -> true and sync. Good.

Now further for openMoreMenu, dialogs closed? After edit dialog open, we may need close it too. The test didn't; but openMoreMenu button behind edit dialog. We can close edit dialog too before dropdown. Do that. After assert `.user-form`, close edit via cancel. Then openMoreMenu.

Let's adjust case 1:
```
await bodyButtonByText('取消')?.click(); await flushPromises();
...
await bodyButtonByText('取消')?.click(); await flushPromises();
...
```
Need ensure first cancel button exists. Good.

Now test case 4: openMoreMenu uses `wrapper` but there is no dialog. fine.

Now `bodyButtonByText` might find "关闭" in reset dialog. Good.

Need implement `textVisibleInBody`? Since using v-if, we can use `document.body.textContent` for both contain and not contain. Great. `document.body.textContent` after close should not contain Temp. No hidden. Good.

Now one more issue: Element Plus `el-dropdown` menu items are teleported to body and remain if not persistent? Need close after? For consecutive openMoreMenu in case 4, after first reset click, dropdown closes. Good. For case 3, no further.

Need test case 1: after closing dialogs, open dropdown. Good.

Now search case 5:
```
it('搜索触发列表刷新', async () => {
  mockedList.mockResolvedValue({ items: [], page:1, pageSize:20, total:0 });
  const wrapper = mountUsers(setupStore(['settings.view','user.manage']));
  await flushPromises();
  const input = wrapper.find('input');
  await input.setValue('alice');
  await input.trigger('keyup.enter');
  await flushPromises();
  expect(mockedList).toHaveBeenLastCalledWith(expect.objectContaining({ keyword:'alice' }));
});
```
But `wrapper.find('input')` may find el-input's inner input. Good.
Potential issue: `listUsers` currently called on mount without keyword. Search later should call. We expect at least one call with keyword.
Need maybe `await input.trigger('keydown.enter')`? `@keyup.enter` listens to keyup. trigger 'keyup.enter' works.

Case 6:
```
it('空列表显示空状态', async () => {
  mockedList.mockResolvedValue({ items:[], ...});
  const wrapper = mountUsers(...);
  await flushPromises();
  expect(wrapper.text()).toContain('暂无用户');
});
```

Case 7:
```
it('加载失败显示错误与重试', async () => {
  mockedList.mockRejectedValue(new ApiError({ code:'INTERNAL_ERROR', message:'加载用户失败', status:500 }));
  const wrapper = mountUsers(...);
  await flushPromises();
  expect(wrapper.text()).toContain('加载用户失败');
  await buttonByText(wrapper, '重试')?.trigger('click');
  await flushPromises();
  expect(mockedList).toHaveBeenCalledTimes(2);
});
```
But after first reject, in `load` catch sets error. `loading` false. We show alert. Then click 重试 -> load sets loading true but error empty? Actually our load sets `error.value=''` at start. It calls listUsers again which still rejects; after flush, error again. `mockedList` called twice. Good.

Case 8:
```
it('角色代码显示中文', async () => {
  mockedList.mockResolvedValue({ items:[user({ primaryRoleCode:'engineer', kpiRoleCode:'leader' })], ...});
  const wrapper = mountUsers(...);
  await flushPromises();
  expect(wrapper.text()).toContain('工程师');
  expect(wrapper.text()).toContain('组长');
  expect(wrapper.text()).not.toContain('engineer');
  expect(wrapper.text()).not.toContain('leader');
});
```
But user primaryRoleCode originally 'engineer' and kpiRoleCode 'engineer'; we override both. Good. `roleLabel('engineer')` -> '工程师'. `roleLabel('leader')` -> '组长'. Not contain raw codes. Good.

Need maybe `wrapper.text()` includes 'engineer' from other parts? The table columns role display only. The user's email maybe alice@example.com (contains no). Good.

Now check DoD: users.spec.ts must no Teleport stub, no skip/only/todo, add ElementPlus. We will ensure.

Need `ElMessage` import in UsersView and ResetPasswordModal. For UserFormModal no ElMessage.

Now potential issue with `el-dropdown-item` disabled. The disabled item still renders text, and `@command` won't trigger. In test case 3 we only check disabled, not click. Good. In case 1, the user is engineer, canDisable true, so not disabled. Good.

Need ensure `buttonByText` for "更多" finds button. In template, the dropdown button contains text "更多" and maybe icon. It is an `el-button`, rendered `<button>`. Good. But there is also `el-icon` inside; text includes "更多". Good.

Potential issue: Element Plus button for link type maybe class `.el-button` and text. Good.

Now `el-dropdown` `@command` event. We use `handleCommand($event, rowUser(scope.row))`. In template we must have `handleCommand` defined. It accepts `command: string | number | object`. But `$event` type maybe null? We'll define:
```
function handleCommand(command: string | number | object, user: User): void
```
In template with `$event`, fine. But if `$event` type is `any`, no error. In strict, template `$event` maybe `any`. Allowed because not our code. But we may need to import type `ComponentPublicInstance`? no.

Could define `handleCommand(command: unknown, user: User): void` to be safer. But then compare to strings: `if (command === 'reset')`. Fine. Use unknown to avoid union. Let's define:
```
function handleCommand(command: unknown, user: User): void {
  if (command === 'reset') {
    void resetPassword(user);
    return;
  }
  if (command === 'toggle') {
    void toggleStatus(user);
  }
}
```
This avoids any. Good.

Now `rowUser` function:
```
function rowUser(value: unknown): User {
  if (
    typeof value !== 'object' ||
    value === null ||
    !('id' in value) ||
    typeof (value as { id: unknown }).id !== 'number'
  ) {
    throw new Error('无效用户数据');
  }
  return value as User;
}
```
Maybe `User` type has more fields. Good enough.

Potential issue: `roleLabel(code: string | null): string` uses `ROLE_CODE_LABELS[code] ?? code`. If code null returns '—'. Good.

Need `isLastBoss(user: User): boolean`. Include status active maybe.
```
function isLastBoss(user: User): boolean {
  return user.status === 'active' && user.primaryRoleCode === 'boss' && activeBossCount.value <= 1;
}
```
Do we need `activeBossCount` computed. Good.

Now `canDisable(user: User)` same:
```
function canDisable(user: User): boolean {
  if (user.status !== 'active') return true;
  return !(user.primaryRoleCode === 'boss' && activeBossCount.value <= 1);
}
```

Now `load` may keep current page. In search, we don't reset page. okay.

Now `onMounted(load);` fine.

Now CSS. Need use CSS variables; no hardcoded hex. ElMessage success uses built-in colors; okay not our scoped. DoD grep in our files for hex; no hex.

Need ensure `UsersView` no `components/base` import. We'll not.

Need ensure `SettingsLayout` no `BaseError`. We'll not.

Potential issue with `SettingsLayout` script imports `computed, onMounted`; we still use `computed`? canView is computed. `onMounted` yes.

Now test file: need `mockedList`, `mockedStatus`, `mockedReset`, `mockedConfirm`. For `mockedConfirm` no failure. Good.

Need `ApiError` constructor signature status required? Signature says constructor(params: { code: string; message: string; status: number; details?; requestId? }). We'll use status 500. Good.

Now potential issue: `vi.mocked(listUsers)` after vi.mock returns mock. Good.

Need `ElMessage` in UsersView test may generate message boxes in body. We don't assert. After each body clear.

Now one concern: Element Plus `ElTable` in jsdom may warn about `ResizeObserver` or `ResizeObserver is not defined`. We stub. Good.

Another concern: Element Plus `ElDropdown` uses `Popper` and `nextTick`. Our openMoreMenu waits flushPromises and nextTick; maybe need `await new Promise(resolve => setTimeout(resolve, 0))` to allow popper DOM. Could add:
```
await new Promise<void>((resolve) => setTimeout(resolve, 0));
```
This is safe but flaky? In tests, timers maybe not fake. But `flushPromises` should handle promise chain. Element Plus uses `onMounted` and `nextTick`; maybe enough. We can add `await nextTick(); await nextTick();`.
Define `openMoreMenu`:
```
await more?.trigger('click');
await nextTick();
await flushPromises();
await nextTick();
```
Good.

Need `click` menu item maybe handled async:
```
await item.click();
await nextTick();
await flushPromises();
```
Okay.

Now think about `UserFormModal` with `el-form` and `@submit.prevent="submit"`. When user presses Enter in input, form submit. Fine. Footer button is outside form? In `el-dialog` footer slot is outside `el-form`, so button click not submit. But button `@click="submit"` calls. Good.

Need maybe `el-dialog` `:append-to-body="true"`? Element Plus dialog default `append-to-body` false? Actually Element Plus dialog default append-to-body false (renders in parent). But if not append-to-body, it won't teleported? Wait Element Plus dialog by default uses `append-to-body`? I think `append-to-body` default false. But in docs, dialog is rendered in the component, not teleport? Actually ElDialog uses `<teleport to="body" :disabled="!appendToBody">`. Yes, `append-to-body` default false means disabled teleport, dialog rendered in current DOM? Let's recall: Element Plus `el-dialog`: `append-to-body` deprecated but default false; if false, it uses teleport disabled (renders in place) or maybe no teleport. Hmm. Actually older Element Plus used `append-to-body` default false, and dialog rendered in place (not teleported). If so, our tests querying document.body may fail if mount attaches to body? If dialog renders inside wrapper, `document.body.querySelector` still contains wrapper because wrapper attached to body. `document.body` includes entire wrapper. Good. So `.user-form` found. For reset dialog, also inside wrapper attached to body. So `document.body.textContent` still works. No issue.

But using `v-if="visible"` on `el-dialog`, if rendered in place, when visible false component removed. Great. No hidden.

Need adjust query in tests: `document.body.querySelector('.user-form')` works.

Now `el-dropdown` popper might append to body by default `teleported` true. So menu items in body. Good.

Need `attachTo: document.body` for mount ensures all component DOM in body. Good.

Now `wrapper.text()` in test still includes table content plus perhaps dialog content if dialog rendered in place within wrapper. But we query body. Good.

Potential issue: `document.body.textContent` after reset dialog close with v-if removed. Good.

Now check if `el-dialog` with `v-if` and `model-value` true, when close button click calls emit('cancel'), parent sets visible false, v-if destroys; no `@update:model-value` invoked? The close button in Element Plus emits update:model-value false. Our `@update:model-value="!$event && emit('cancel')"` will emit cancel. Fine. For explicit cancel button, we directly `emit('cancel')`. There is no issue.

Now one detail: In `ResetPasswordModal`, the "关闭" button in footer calls `emit('close')`. The `@update:model-value` also may emit close if close icon clicked. Good.

Now `copyPassword` success `ElMessage.success('已复制到剪贴板')`. In jsdom test for copy not used. Fine.

Now should we import `ElMessage` in ResetPasswordModal. Yes.

Now test file should import `ElementPlus` and maybe `ElMessage` CSS? not.

Let's write final file content.

But before final, we should ensure no hidden import of from '@/api/users' vs relative. Existing test uses relative. We'll use relative paths consistent with file location? The test is in `apps/web/src/components/settings/users.spec.ts`. Imports:
- `../../api/users` from components/settings -> src/components/settings/../../api/users -> src/api/users. Correct.
- `../../utils/confirm` -> src/utils/confirm. correct.
- `../../api/client` -> src/api/client. correct.
- `../../views/settings/SettingsLayout.vue` and UsersView from components/settings -> src/views. correct.
- `../../stores/session` -> src/stores/session. correct.

Our UsersView file in views/settings imports:
- `../../components/base/...` no longer.
- `../../api/users` -> views/settings/../../api/users -> src/api/users. correct.
- `../../composables/usePermission` -> src/composables. correct.
- `../../utils/confirm` -> src/utils. correct.

UserFormModal in components/settings imports type `../../api/users` -> src/api/users. correct.

ResetPasswordModal imports `element-plus`. good.

SettingsLayout imports `../../composables/usePermission`. correct.

Now potential TypeScript issue with `roleLabel` function returning `ROLE_CODE_LABELS[code] ?? code`. `ROLE_CODE_LABELS` is Record<string,string>; `code` string|null; `ROLE_CODE_LABELS[code]` where code null? In JS, accessing with null key -> property "null" okay. But TypeScript may complain: `Type 'null' cannot be used as index type.` We guard `if (!code) return '—';` before. So inside, code is string.

Now `messageOf` uses `cause instanceof ApiError`. Good.

Now `submitForm` payload type matches existing. But `createUser(payload as CreateUserInput)` uses assertion. Is that okay? Task no any/@ts-ignore; type assertions maybe large? It's a typed object that matches except optional. Could use direct object to avoid assertion. Our submitForm signature has payload with fields. For create branch, we can construct:
```
await createUser({
  username: payload.username,
  display_name: payload.display_name,
  password: payload.password ?? '',
  primary_role_id: payload.primary_role_id,
  ...(payload.email ? { email: payload.email } : {}),
  ...
});
```
But `password` may be undefined? In create, UserFormModal includes password when !isEdit. Our payload type says password?: string. For create it should exist. We can assert or use `if (!payload.password) throw new Error(...)`. Better:
```
if (!payload.password) {
  error.value = '初始密码必填';
  return;
}
await createUser({ username: payload.username, display_name: ..., password: payload.password, primary_role_id: ..., ...});
```
But UserFormModal ensures password. Maybe simpler:
```
await createUser({
  username: payload.username,
  display_name: payload.display_name,
  password: payload.password ?? '',
  primary_role_id: payload.primary_role_id,
  ...(payload.email ? { email: payload.email } : {}),
  ...(payload.phone ? { phone: payload.phone } : {}),
  ...(payload.kpi_role_id ? { kpi_role_id: payload.kpi_role_id } : {}),
  ...(payload.org_unit_id ? { org_unit_id: payload.org_unit_id } : {}),
  ...(payload.wecom_userid ? { wecom_userid: payload.wecom_userid } : {}),
});
```
This avoids `as CreateUserInput` and is type safe. Do that. For edit branch already constructs exact UpdateUserInput. Good.

Need ensure `email` and `phone` optional fields omitted or nulls? For edit, we set null if undefined. For create, CreateUserInput `email?: string`, so we can omit if not provided. Our payload includes optional. Good.

Let's revise `submitForm`:
```
if (editingUser.value) { ... } else {
  await createUser({
    username: payload.username,
    display_name: payload.display_name,
    password: payload.password ?? '',
    primary_role_id: payload.primary_role_id,
    ...(payload.email ? { email: payload.email } : {}),
    ...(payload.phone ? { phone: payload.phone } : {}),
    ...(payload.kpi_role_id ? { kpi_role_id: payload.kpi_role_id } : {}),
    ...(payload.org_unit_id ? { org_unit_id: payload.org_unit_id } : {}),
    ...(payload.wecom_userid ? { wecom_userid: payload.wecom_userid } : {}),
  });
}
```
Type of object: `password` string, not optional; good. `kpi_role_id` number if condition. Good.
Need `wecom_userid` field uses snake_case in CreateUserInput; `payload.wecom_userid`. Good.

Now `submitForm` error variable maybe used for API errors. On create validation fail impossible.

Now `error.value` displayed in alert. Good.

Now `load` in UsersView sets `items` on success; on failure leaves items as previous? It doesn't clear items. In error state with `v-else-if="error"` we show alert and not table. Fine.

Now `onMounted(load)`.

Now test `wrapper.text()` for table includes raw `engineer`? We don't render raw role code, only roleLabel. But maybe `el-table` renders `prop` columns raw? For role columns we don't set `prop`, only template. For other columns username etc. So no raw role code. Good.

Now one issue: In table, for username column we use `prop="username"` so it renders raw username. Good.
For displayName `prop="displayName"`.
For email `prop` with template because need `?? '—'`. We can use:
```
<el-table-column label="邮箱" min-width="160">
  <template #default="scope">{{ rowUser(scope.row).email ?? '—' }}</template>
</el-table-column>
```
No prop. Good.

Now `el-table` with `size="small"` and maybe `border`? The style spec says Plane neutral, maybe no border? We can add `border`? Not required. We'll not.

Now CSS in UsersView:
```
.users-view { display:flex; flex-direction:column; gap:11px; }
.users-head { display:flex; align-items:flex-end; justify-content:space-between; gap:10px; }
...
.users-filters { max-width: 320px; } maybe.
.error-actions { margin-top: 8px; display:flex; justify-content:flex-end; }
.danger-item { color: var(--state-danger); } 
.boss-hint { font-size:10px; color: var(--state-warning); }
```
Need no hardcoded. `.danger-item` maybe use `var(--state-danger)`. Good.

But CSS var `--state-danger` exists tokens. Good. Also maybe `.el-dropdown-menu__item.danger-item` but we apply on el-dropdown-item via class. Element Plus component passes class to li? It likely merges. In `el-dropdown-item`, class applied to component root li. So `.danger-item` color applies. Good.
Also for disabled item with danger class? If disabled last boss and status active, class danger item and disabled; color maybe overridden by disabled opacity. Fine.

Now `el-alert` error block; need `el-button` retry. We can style `.error-actions` as flex.

Now `SettingsLayout` styles may be same. No BaseError.

Now test file: We must ensure no `any`. Use `VueWrapper` type. But `bodyButtonByText` returns `HTMLElement | undefined`, good.

Let's write `openMoreMenu`:
```
async function openMoreMenu(wrapper: VueWrapper): Promise<void> {
  const moreButton = buttonByText(wrapper, '更多');
  expect(moreButton).toBeDefined();
  await moreButton?.trigger('click');
  await nextTick();
  await flushPromises();
  await nextTick();
}
```
`expect(moreButton).toBeDefined()` but TypeScript maybe still narrows? After `expect` not narrow in compiling. We call optional. fine.

Need `buttonByText`:
```
function buttonByText(wrapper: VueWrapper, text: string) {
  return wrapper.findAll('button').find((button) => button.text().includes(text));
}
```
No return type. Inferred `DOMWrapper<Element> | undefined` perhaps. Good.

`bodyButtonByText`:
```
function bodyButtonByText(text: string): HTMLElement | undefined {
  const button = Array.from(document.body.querySelectorAll('button')).find(
    (node) => node.textContent?.includes(text),
  );
  return button instanceof HTMLElement ? button : undefined;
}
```
Need `HTMLElement` available. good.

`menuItemByText`:
```
function menuItemByText(text: string): HTMLElement {
  const item = Array.from(document.querySelectorAll('.el-dropdown-menu__item')).find(
    (node) => node.textContent?.includes(text),
  );
  if (!item || !(item instanceof HTMLElement)) {
    throw new Error(`找不到下拉菜单项：${text}`);
  }
  return item;
}
```
Good.

Need `isDisabledMenuItem(item: HTMLElement): boolean`:
```
return item.classList.contains('is-disabled') || item.getAttribute('aria-disabled') === 'true';
```
No any.

Now `setupStore(permissions: string[]): Pinia` returns Pinia. Need import `type Pinia` from pinia? `Pinia` type export? In pinia, type `Pinia` exists. Use `import { createPinia, setActivePinia, type Pinia } from 'pinia';`. Good.

Now in test for `mountUsers` argument `Pinia`. Good.

Need `mockedList.mockResolvedValue` types. `mockResolvedValue` accepts object matching `UserListResponse`. good.

Now for `mockedList.mockRejectedValue(new ApiError({ ... }))`. Good.

Now for `mockedReset.mockReturnValue(new Promise(() => undefined));` This returns Promise<UserResponse> but pending. Type maybe okay. It expects `Promise<{temporaryPassword:string}>`; `new Promise<never>(() => undefined)` maybe not assignable? In existing test used same. We'll keep:
```
mockedReset.mockReturnValue(new Promise(() => undefined));
```
Type script may infer Promise<unknown> assignable to Promise<{temporaryPassword:string}>? Maybe not due unknown not assignable. Existing test had same and presumably passed. But we can do:
```
mockedReset.mockReturnValue(new Promise<{ temporaryPassword: string }>(() => undefined));
```
This is more type-safe. Use that.

Similarly `mockedList.mockRejectedValue(new ApiError(...))` okay.

Now maybe `vi.stubGlobal('ResizeObserver', ResizeObserverMock);` but TypeScript global type for ResizeObserver exists in DOM; `vi.stubGlobal` expects string and any? no issue.

Need `matchMedia` stub with typed object; `vi.stubGlobal('matchMedia', vi.fn().mockImplementation((query: string) => ...))` may have TypeScript no errors but `vi.fn()` generic? We can let. It might infer any. But okay. We can write:
```
window.matchMedia = vi.fn().mockImplementation((query: string) => ({ ... })) as unknown as typeof window.matchMedia;
```
But `window.matchMedia` assignment maybe read-only? Better use `Object.defineProperty(window, 'matchMedia', { writable: true, value: ... })`. This avoids any? Let's use `vi.stubGlobal('matchMedia', ...)` as above. It's okay.

Now test file length manageable.

Now consider Element Plus `el-table` in UsersView may require `row-key`. We set `row-key="id"` maybe useful. Good.

Now final answer must be JSON then file blocks. We need output 5 files:
- apps/web/src/views/settings/UsersView.vue
- apps/web/src/views/settings/SettingsLayout.vue
- apps/web/src/components/settings/UserFormModal.vue
- apps/web/src/components/settings/ResetPasswordModal.vue
- apps/web/src/components/settings/users.spec.ts

We must not output other files.

Before final, ensure no accidental `BaseButton` import in UsersView. We'll not.

Now let's write files fully.

Let's craft UsersView.vue script carefully.

Potential issue: `handleCommand` async? We call `void resetPassword(user)` and `void toggleStatus(user)`. Both async. Fine.

Potential issue: `handlePageChange(next: number)` type; el-pagination current-change callback passes `val: number | string`? It may pass number. Our function number. In template, `@current-change="handlePageChange"` expects number. Element Plus current-change type `number`? It probably number. Good.

Potential issue: `el-input` `v-model="keyword"` is string. `@clear="load"`, `@keyup.enter="load"`.

Now `roleLabel` in template with `rowUser(scope.row).primaryRoleCode`. Good.

Now test `wrapper.text()` for role label; `roleLabel` returns '工程师'. Good.

Now `ElMessage` success message might stay in DOM and `document.body.textContent` includes "用户已停用". Not issue.

Now in UsersView template, `v-if="canManage"` for edit and more. In dropdown, `canManage` both. We can wrap both. Fine.

Need `el-dropdown` `@command="handleCommand($event, rowUser(scope.row))"`. Vue may complain about `$event` in `v-on` with argument? It is valid for custom event. In Vue 3, `$event` is available in inline handlers. Good.

Now maybe `el-dropdown-item` `:disabled="!canDisable(rowUser(scope.row))"` and `:class="{ 'danger-item': rowUser(scope.row).status === 'active' }"`. Good. But if `canDisable` false, class danger still applied but item disabled. Fine.

Now `不能停用最后一个 BOSS` hint in `el-table-column` operation cell. We show `<span v-if="isLastBoss(rowUser(scope.row))" class="boss-hint">`. Good.

Now table columns:
```
<el-table :data="items" row-key="id" size="small">
  <el-table-column prop="username" label="用户名" min-width="120" />
  <el-table-column prop="displayName" label="姓名" min-width="100" />
  <el-table-column label="邮箱" min-width="160">
    <template #default="scope">{{ rowUser(scope.row).email ?? '—' }}</template>
  </el-table-column>
...
```
Does `scope` have `row` property? yes. But `rowUser(scope.row)` works. Maybe `scope` is not defined in template? It is defined as slot prop name `scope`. Good.

For email column no `prop`, fine.

Now table column action width 140, fixed right. `min-width`? okay.

Now the error state: 
```
<el-skeleton v-if="loading" :rows="6" animated />
<template v-else-if="error">
  <el-alert type="error" :closable="false" show-icon>
    <span>{{ error }}</span>
    <div class="error-actions">
      <el-button size="small" @click="load">重试</el-button>
    </div>
  </el-alert>
</template>
<el-empty v-else-if="items.length === 0" description="暂无用户" />
<template v-else>
...
</template>
```
Will `el-alert` default slot render span and div side by side? We can style. It may render as flex? Not sure. Element Plus alert default slot renders in content area. We can use block. Good.
But `show-icon` maybe icon. Fine.

Need ensure `error` is string and not empty. Good.

Now `el-skeleton` and `loading`. On initial loading true, no table.

Now UserFormModal.

Need `el-form` with `label-width="90px"`. For three grid form items, each `el-form-item` has label; maybe grid columns 3. Use class on a div containing form items with `display:grid`. But `el-form-item` are form items and must be direct children? They can be nested in div maybe works but el-form may not find via provide/inject? Element Plus `el-form-item` can be nested; provide/inject works through nesting. Fine. But some validation injection maybe okay. We'll do:
```
<div class="user-form-grid">
  <el-form-item label="主角色 ID" :error="errors.role" required>
    <el-input v-model="form.primary_role_id" type="number" />
  </el-form-item>
  ...
</div>
```
The `el-form` does not need to be direct children. Fine.
But `el-form-item` labels maybe too large. okay.

Need `el-form` `@submit.prevent="submit"`. Since button in footer outside form, pressing enter inside input may submit form if form wraps inputs. Good.

Now if we use `v-if="visible"` on `el-dialog`, when visible false, no form. In test `.user-form` appears only when dialog visible. Good.

Need ensure `watch` immediate true, but when component initially created with visible false, `syncFromUser` called. Fine. When parent opens, `visible` changes true and watch calls sync. Good.

Now one nuance: `UserFormModal` v-if on el-dialog means when visible false, its internal `el-form` not rendered. In test, wrapper.find('.user-form') maybe not exist. Good.

Now `ResetPasswordModal` similar.

Now `SettingsLayout`: no `BaseError`. In no permission case, `el-alert` `title="无权限访问设置台（403）"`. The test `layout.text()` should contain title. Good. `:closable="false"`. We may also add `type="error"`. Fine.

Now let's review potential type/lint issues:
- In `UsersView`, `import { ElMessage } from 'element-plus';` okay.
- `const ROLE_CODE_LABELS: Record<string, string>` okay.
- `function rowUser(value: unknown): User { ... }` uses `value as User`. TypeScript maybe says `Property 'id' does not exist on type 'object'`? We check `'id' in value`. Then `typeof (value as { id: unknown }).id !== 'number'`. Good. Return `value as User`. Fine.
- `handlePageChange(next: number): Promise<void>` but `@current-change` may pass number. okay.
- `handleCommand(command: unknown, user: User): void`.
- `openEdit(user: User)`. Template `openEdit(rowUser(scope.row))`.
- `resetPassword(user: User)`. Good.
- `toggleStatus(user: User)`. Good.
- `canDisable(user: User)`.
- `isLastBoss(user: User)`.
- `submitForm` payload type; object create uses `payload.email ? {} : {}` but TypeScript object spread with false condition? It handles union of `{ email: string } | {}`. Fine.
- `await createUser({ ... })` type maybe `password: string`, `primary_role_id: number`. good.
- `void load()`? onMounted `load` returns Promise but `onMounted(load)` probably fine, Vue accepts function returning void but function returns Promise, okay. Existing did same.
- For `load`, `onMounted(load);` maybe type error because expected `() => any`, okay.

Now `SettingsLayout` imports `computed, onMounted`. `canView` computed. Good.

Now `UserFormModal` imports `computed, reactive, watch`; okay.
- `props.visible` used, `props.user`, `props.submitting`.
- `const isEdit = computed(() => props.user !== null);`
- In `submit`, `if (invalid.value || props.submitting) return;` okay.
- `emit('submit', {...})`. Payload matches.
- `errors` computed.
Potential issue: `form.password.length` when `!isEdit.value` and form.password empty works. Good.
- `form.primary_role_id` is string. `! /^\d+$/.test` works.
- `type="number"` el-input with v-model string might still be string, okay.

Now `ResetPasswordModal`:
- `const props = withDefaults(defineProps<...>(), {...});` then in template use `visible`, `password` directly; in script use `props.password`? Simpler use `defineProps` and `const props`? We'll do:
```
const props = withDefaults(defineProps<{...}>(), {...});
```
In template, props are automatically exposed, but if we assign `const props`, template can access both `visible` and `password` by name (props auto unwrapped). Actually in script setup, if we assign `const props = defineProps(...)`, the template can still access prop names directly as props? I think yes, props are exposed to template even if assigned. But to be safe, use `const props` and in template use `visible`, `password`? Vue compiler allows direct prop names even if not destructured. In current file they used `withDefaults(defineProps...)` without assignment and template uses `visible`, `password`. We'll keep similar:
```
withDefaults(defineProps<...>(), {...});
```
But then in script we need `props` for `copyPassword(password)`? Not needed; `copyPassword` takes arg from template. We can keep no variable. But for `visible` `password` in template accessible. Fine.

Need `async function copyPassword(password: string | null): Promise<void>`. Good.
- `ElMessage.success('已复制到剪贴板')`. Good.

Now test file: Need import `ElMessage`? not needed.

Potential issue: `ElementPlus` default import in test can be slow but okay. It may include all components, but build tree-shaking maybe not. fine.

Need ensure no `skip`/`only`/`todo` in test.

Let's now produce final JSON and file blocks.

But before final, consider whether `views/settings/UsersView.vue` uses `BaseButton` etc no. good.

Now maybe `apps/web/src/components/settings/users.spec.ts` is allowed but spec says "测试里不要 stub Teleport" — our file no Teleport. Good.

Now one more nuance: In UsersView template, el-alert error with retry button. But if error and loading false, `v-else-if="error"` displays. Test case 7 `buttonByText(wrapper, '重试')` finds button. Good.

Now test case 1: After closing create dialog, bodyButtonByText('取消') maybe also cancel button in edit dialog? We only click once. For edit close, same.

Let's write test case 1 snippet:
```
    await bodyButtonByText('取消')?.click();
    await flushPromises();
    expect(document.body.querySelector('.user-form')).toBeNull();

    await buttonByText(wrapper, '编辑')?.trigger('click');
    await flushPromises();
    expect(document.body.querySelector('.user-form')).not.toBeNull();
    await bodyButtonByText('取消')?.click();
    await flushPromises();
```
Need `document.body.querySelector('.user-form')` after cancel; since v-if destroys, null. Good.

Now openMoreMenu:
```
    await openMoreMenu(wrapper);
    const disable = menuItemByText('停用');
    await flushPromises();
    expect(disable.classList.contains('is-disabled')).toBe(false);
    await disable.click();
    await flushPromises();
    expect(mockedStatus).toHaveBeenCalledWith(1, 'disabled');
```
Could `is-disabled` class not present. Fine.

Need if `disable.click()` doesn't trigger because `el-dropdown-menu__item` is li? It is `<li>` and click event maybe handled by parent? Actually clicking li should trigger. We'll see. But test can click `<button>`? Element Plus dropdown item renders `<li class="el-dropdown-menu__item">` with text. Click event attached to li. `HTMLElement.click()` dispatches. Good.

Now `openMoreMenu` uses `buttonByText(wrapper, '更多')`. But after dialogs closed, only one more button. Good.

For reset in case 4, after openMoreMenu, menu item "重置密码". Click. Good.

Potential issue in case 4: When we call `mockedReset.mockReturnValue(new Promise<{ temporaryPassword: string }>(() => undefined));` after first reset and close, then second click. Our UsersView `resetPassword` sets `submitting=true`, calls API; because pending promise never resolves, `submitting` remains true and `resetVisible` false; it does not open dialog. Test asserts not contain Temp. Good.

Now `openMoreMenu(wrapper)` second time: The `更多` button might be disabled because `submitting` true? Wait resetPassword sets `submitting=true` but doesn't disable the dropdown? In our template, edit button not disabled by submitting, only operation buttons? We didn't disable the "更多" button with `:disabled="submitting"`. The dropdown button is not disabled. So open works. Good. But `submitting` true may cause `resetPassword` early return? It doesn't check `submitting` at start. Actually `resetPassword` doesn't have `if (submitting.value) return;`; it sets true and calls. But when second click after first pending, `submitting` already true, `resetPassword` called (no guard) and resets temporary, error, then calls mockedReset again; since mockedReset returns same pending promise. It doesn't open. Fine. Should we add `if (submitting.value) return` to resetPassword? Existing code didn't, but button disabled by `:disabled="submitting"` on old reset button. In our dropdown, we didn't disable reset item by submitting. But spec says "提交防重" only for form submit. We could add guard to resetPassword to avoid multiple calls. Existing `resetPassword` didn't guard. But in old UI, button disabled, so no duplicate. In new UI, dropdown item not disabled. We should maybe disable reset/toggle items when `submitting`? Spec doesn't mention, but to preserve behavior, we could add `:disabled="submitting"` to menu items? Then test second reset would find disabled and not click? But test expects click during pending, perhaps ignore and no Temp. We can allow duplicate because no harm? However API pending then another call maybe undesirable. Better add guard in functions or disable items.
But DoD doesn't require. Existing `toggleStatus` has guard. `resetPassword` no guard but old button disabled. Let's add guard to `resetPassword`:
```
async function resetPassword(user: User): Promise<void> {
  if (submitting.value) return;
  ...
}
```
Then test case 4 second click when `submitting` still true would return immediately and not call API again. Test only asserts no Temp; fine. This is more robust. But existing test after first reset close, `submitting` ended false because first mockedReset resolved and `finally` set false. So when second click, `submitting` false until call; then pending call makes submitting true. Good.
Add guard.

Also `toggleStatus` already guard.

Should we disable dropdown menu items during submitting? Not necessary with guard.

Now in `toggleStatus`, after API success, `ElMessage.success` then `await load()`. But `load` may reset items, and `submitting` finally false after load. Good.

Now `resetPassword` success opens modal while `submitting` true? It sets `submitting=true`, then after result sets resetVisible true, then finally false. Good.

Now potential test case 4: After first reset, `submitting` false after finally. Then second click, `if submitting` passes, sets true, calls pending promise. It returns pending, `submitting` remains true. No reset visible. Good.

Now DoD says `submitting` for form only. Fine.

Now one more issue: In UsersView template, the "更多" dropdown button maybe `:disabled="submitting"`? Not needed. But if `submitting` true and user clicks more during a pending reset, reset guard prevents, toggle guard prevents. Fine.

Now test case 1: after toggleStatus, `submitting` false after load. Good.

Now let's ensure no hardcoded colors. CSS in UsersView `.danger-item { color: var(--state-danger); }` good. `.boss-hint { color: var(--state-warning); }` good.

Now testing `el-dropdown-item` danger class: CSS scoped in UsersView. But menu item is teleported to body, so scoped attribute? Scoped CSS in Vue adds data attribute to elements in component's template, including teleported content? Teleported content is still compiled with scoped attribute? I think scoped style applies to elements with data-v hash; teleported content retains that data attribute? Actually scoped CSS with teleport: Vue adds scope id to elements and CSS; teleported elements still have the data-v attribute because they are part of component's render output. So `.danger-item[data-v]` should apply. Good.

Now maybe `--state-warning` variable not defined in themes for dark? It exists. Good.

Now finalize.

Let's now compose file contents explicitly.

Potential issue with `el-dialog` and `v-if`: In UserFormModal, we use `<el-dialog v-if="visible" :model-value="visible" ...>`. When visible true, model-value true. If user clicks X, update:model-value false triggers emit cancel; parent sets visible false, v-if removes. Good.
But if parent sets visible false externally while dialog open, v-if removes. Good.

Need `width="520px"` maybe type string. good.

Now in `UserFormModal` `el-form` label-width attr string "90px". Good.

Now when `el-form` `@submit.prevent="submit"` on component, does Element Plus `el-form` emit `submit`? It renders native `<form>` and passes through submit event, so `@submit.prevent` works. yes.

Now in `ResetPasswordModal`, `el-dialog` `width="420px"`, `:close-on-click-modal="false"`.

Now final answer JSON concerns should mention maybe no issues. We can set status DONE. But need self_review. We can list DoD. files array 5. needs []. concerns maybe ["测试中为 Element Plus 在 jsdom 下补充 ResizeObserver/matchMedia stub；未改只读文件"]. This is valid.

Let's produce final with exactly files.

</details>

{"status":"DONE","files":["apps/web/src/views/settings/UsersView.vue","apps/web/src/views/settings/SettingsLayout.vue","apps/web/src/components/settings/UserFormModal.vue","apps/web/src/components/settings/ResetPasswordModal.vue","apps/web/src/components/settings/users.spec.ts"],"needs":[],"concerns":["测试环境为 Element Plus 组件补充了 ResizeObserver/matchMedia 的 jsdom stub；未改只读文件。","ResetPasswordModal 与 UserFormModal 使用 v-if 控制 el-dialog，关闭时销毁弹窗 DOM，便于测试断言且保持状态同步逻辑。"]","self_review":"已按 EP-15 将用户管理与设置布局迁移到 Element Plus：UsersView 不再引用 base/form/table 组件，使用 el-table/el-input/el-pagination/el-tag/el-dropdown/el-skeleton/el-empty/el-alert；UserFormModal 使用 el-dialog/el-form/el-input；ResetPasswordModal 使用 el-dialog；SettingsLayout 使用 el-alert 并移除 BaseError。保留现有权限判断、API 调用、二次确认与最后一个 BOSS 保护，角色显示中文。测试保留 4 个既有用例名并新增 4 个用例，未 stub Teleport，mount 时加入 ElementPlus。未使用 any/@ts-ignore/v-html/window.confirm；颜色均走 CSS 变量。"}
<<<FILE path="apps/web/src/views/settings/UsersView.vue">>>
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { ApiError } from '../../api/client';
import { usePermission } from '../../composables/usePermission';
import { confirmDanger } from '../../utils/confirm';
import {
  createUser,
  listUsers,
  resetUserPassword,
  setUserStatus,
  updateUser,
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

const ROLE_CODE_LABELS: Record<string, string> = {
  boss: 'BOSS',
  manager: '经理',
  leader: '组长',
  engineer: '工程师',
  sales_ops: '销售',
};

function roleLabel(code: string | null): string {
  if (!code) return '—';
  return ROLE_CODE_LABELS[code] ?? code;
}

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载用户失败，请稍后重试';
}

function rowUser(value: unknown): User {
  if (
    typeof value !== 'object' ||
    value === null ||
    !('id' in value) ||
    typeof (value as { id: unknown }).id !== 'number'
  ) {
    throw new Error('无效用户数据');
  }
  return value as User;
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
      ElMessage.success('用户更新成功');
    } else {
      await createUser({
        username: payload.username,
        display_name: payload.display_name,
        password: payload.password ?? '',
        primary_role_id: payload.primary_role_id,
        ...(payload.email ? { email: payload.email } : {}),
        ...(payload.phone ? { phone: payload.phone } : {}),
        ...(payload.kpi_role_id ? { kpi_role_id: payload.kpi_role_id } : {}),
        ...(payload.org_unit_id ? { org_unit_id: payload.org_unit_id } : {}),
        ...(payload.wecom_userid ? { wecom_userid: payload.wecom_userid } : {}),
      });
      ElMessage.success('用户创建成功');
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

function isLastBoss(user: User): boolean {
  return (
    user.status === 'active' &&
    user.primaryRoleCode === 'boss' &&
    activeBossCount.value <= 1
  );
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
    ElMessage.success(next === 'disabled' ? '用户已停用' : '用户已启用');
    await load();
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    submitting.value = false;
  }
}

async function resetPassword(user: User): Promise<void> {
  if (submitting.value) return;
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

function handleCommand(command: unknown, user: User): void {
  if (command === 'reset') {
    void resetPassword(user);
    return;
  }
  if (command === 'toggle') {
    void toggleStatus(user);
  }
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
      <el-button v-if="canManage" type="primary" @click="openCreate">
        新建用户
      </el-button>
    </header>

    <div class="users-filters">
      <el-input
        v-model="keyword"
        clearable
        placeholder="搜索用户名或姓名"
        @keyup.enter="load"
        @clear="load"
      />
    </div>

    <el-skeleton v-if="loading" :rows="6" animated />

    <template v-else-if="error">
      <el-alert type="error" :closable="false" show-icon>
        <span>{{ error }}</span>
        <div class="error-actions">
          <el-button size="small" @click="load">重试</el-button>
        </div>
      </el-alert>
    </template>

    <el-empty v-else-if="items.length === 0" description="暂无用户" />

    <template v-else>
      <div class="users-table-wrap">
        <el-table :data="items" row-key="id" size="small">
          <el-table-column prop="username" label="用户名" min-width="120" />
          <el-table-column prop="displayName" label="姓名" min-width="100" />
          <el-table-column label="邮箱" min-width="160">
            <template #default="scope">
              {{ rowUser(scope.row).email ?? '—' }}
            </template>
          </el-table-column>
          <el-table-column label="主角色" min-width="100">
            <template #default="scope">
              {{ roleLabel(rowUser(scope.row).primaryRoleCode) }}
            </template>
          </el-table-column>
          <el-table-column label="KPI 角色" min-width="100">
            <template #default="scope">
              {{ roleLabel(rowUser(scope.row).kpiRoleCode) }}
            </template>
          </el-table-column>
          <el-table-column label="状态" width="90">
            <template #default="scope">
              <el-tag
                :type="rowUser(scope.row).status === 'active' ? 'success' : 'info'"
                size="small"
              >
                {{ rowUser(scope.row).status === 'active' ? '启用' : '停用' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="140" fixed="right">
            <template #default="scope">
              <template v-if="canManage">
                <el-button
                  link
                  type="primary"
                  size="small"
                  @click="openEdit(rowUser(scope.row))"
                >
                  编辑
                </el-button>
                <el-dropdown
                  trigger="click"
                  @command="handleCommand($event, rowUser(scope.row))"
                >
                  <el-button link type="primary" size="small">
                    更多
                    <el-icon class="el-icon--right">
                      <ArrowDown />
                    </el-icon>
                  </el-button>
                  <template #dropdown>
                    <el-dropdown-menu>
                      <el-dropdown-item command="reset">重置密码</el-dropdown-item>
                      <el-dropdown-item
                        command="toggle"
                        :disabled="!canDisable(rowUser(scope.row))"
                        :class="{ 'danger-item': rowUser(scope.row).status === 'active' }"
                      >
                        {{ rowUser(scope.row).status === 'active' ? '停用' : '启用' }}
                      </el-dropdown-item>
                    </el-dropdown-menu>
                  </template>
                </el-dropdown>
                <span v-if="isLastBoss(rowUser(scope.row))" class="boss-hint">
                  不能停用最后一个 BOSS
                </span>
              </template>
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

.users-filters {
  max-width: 320px;
}

.error-actions {
  display: flex;
  justify-content: flex-end;
  margin-top: 8px;
}

.users-table-wrap {
  overflow-x: auto;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.danger-item {
  color: var(--state-danger);
}

.boss-hint {
  font-size: 10px;
  color: var(--state-warning);
}
</style>
<<<END>>>
<<<FILE path="apps/web/src/views/settings/SettingsLayout.vue">>>
<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { RouterLink, RouterView, useRoute, useRouter } from 'vue-router';
import { usePermission } from '../../composables/usePermission';

const route = useRoute();
const router = useRouter();
const { hasPermission } = usePermission();

const canView = computed(() => hasPermission('settings.view'));

const groups = [
  {
    title: '用户与权限',
    items: [
      { label: '用户管理', path: '/settings/users' },
      { label: '组织单元', path: '/settings/org-units' },
      { label: '角色与权限', path: '/settings/roles' },
    ],
  },
  {
    title: '规则与配置',
    items: [
      { label: '工作类型', path: '/settings/work-types' },
      { label: '规则参数', path: '/settings/params' },
      { label: '工作日历', path: '/settings/calendar' },
    ],
  },
  {
    title: '系统',
    items: [{ label: '初始化', path: '/settings/init' }],
  },
];

onMounted(() => {
  if (!canView.value) {
    void router.replace('/403');
  }
});
</script>

<template>
  <section class="settings-layout">
    <el-alert
      v-if="!canView"
      type="error"
      :closable="false"
      title="无权限访问设置台（403）"
    />
    <template v-else>
      <aside class="settings-nav">
        <div v-for="group in groups" :key="group.title" class="settings-group">
          <div class="settings-group-title">{{ group.title }}</div>
          <RouterLink
            v-for="item in group.items"
            :key="item.path"
            :to="item.path"
            class="settings-nav-item"
            :class="{ 'settings-nav-item--active': route.path === item.path }"
          >
            {{ item.label }}
          </RouterLink>
        </div>
      </aside>
      <div class="settings-content">
        <RouterView />
      </div>
    </template>
  </section>
</template>

<style scoped>
.settings-layout {
  display: grid;
  grid-template-columns: 190px minmax(0, 1fr);
  gap: 12px;
  align-items: start;
}

.settings-nav {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 10px;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.settings-group {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.settings-group-title {
  padding: 0 7px 3px;
  font-size: 10px;
  color: var(--faint);
}

.settings-nav-item {
  padding: 6px 7px;
  border-radius: var(--r-sm);
  font-size: 11.5px;
  color: var(--fg-2);
  text-decoration: none;
}

.settings-nav-item:hover {
  background: var(--surface-2);
}

.settings-nav-item--active {
  background: var(--accent-soft);
  color: var(--accent);
  font-weight: 600;
}

.settings-content {
  min-width: 0;
}
</style>
<<<END>>>
<<<FILE path="apps/web/src/components/settings/UserFormModal.vue">>>
<script setup lang="ts">
import { computed, reactive, watch } from 'vue';
import type { User } from '../../api/users';

const props = withDefaults(
  defineProps<{
    visible?: boolean;
    user?: User | null;
    submitting?: boolean;
  }>(),
  { visible: false, user: null, submitting: false },
);

const emit = defineEmits<{
  submit: [
    payload: {
      username: string;
      display_name: string;
      email?: string;
      phone?: string;
      password?: string;
      primary_role_id: number;
      kpi_role_id?: number;
      org_unit_id?: number;
      wecom_userid?: string;
    },
  ];
  cancel: [];
}>();

const form = reactive({
  username: '',
  display_name: '',
  email: '',
  phone: '',
  password: '',
  primary_role_id: '',
  kpi_role_id: '',
  org_unit_id: '',
  wecom_userid: '',
});

const isEdit = computed(() => props.user !== null);

function syncFromUser(): void {
  form.username = props.user?.username ?? '';
  form.display_name = props.user?.displayName ?? '';
  form.email = props.user?.email ?? '';
  form.phone = props.user?.phone ?? '';
  form.password = '';
  form.primary_role_id = props.user?.primaryRoleId
    ? String(props.user.primaryRoleId)
    : '';
  form.kpi_role_id = props.user?.kpiRoleId ? String(props.user.kpiRoleId) : '';
  form.org_unit_id = props.user?.orgUnitId ? String(props.user.orgUnitId) : '';
  form.wecom_userid = props.user?.wecomUserid ?? '';
}

watch(
  () => props.visible,
  (visible) => {
    if (visible) syncFromUser();
  },
  { immediate: true },
);

const errors = computed(() => {
  const emailInvalid =
    form.email.length > 0 && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email);
  const passwordInvalid =
    !isEdit.value &&
    (form.password.length < 8 || !/[A-Za-z]/.test(form.password) || !/\d/.test(form.password));
  const roleInvalid = !/^\d+$/.test(form.primary_role_id);
  return {
    username: form.username.trim() ? '' : '该字段为必填项',
    displayName: form.display_name.trim() ? '' : '该字段为必填项',
    email: emailInvalid ? '邮箱格式不正确' : '',
    password: passwordInvalid ? '密码至少 8 位且包含字母和数字' : '',
    role: roleInvalid ? '请选择主角色' : '',
  };
});

const invalid = computed(
  () => Object.values(errors.value).some((message) => message !== ''),
);

function submit(): void {
  if (invalid.value || props.submitting) return;
  emit('submit', {
    username: form.username.trim(),
    display_name: form.display_name.trim(),
    ...(form.email.trim() ? { email: form.email.trim() } : {}),
    ...(form.phone.trim() ? { phone: form.phone.trim() } : {}),
    ...(!isEdit.value ? { password: form.password } : {}),
    primary_role_id: Number(form.primary_role_id),
    ...(form.kpi_role_id ? { kpi_role_id: Number(form.kpi_role_id) } : {}),
    ...(form.org_unit_id ? { org_unit_id: Number(form.org_unit_id) } : {}),
    ...(form.wecom_userid.trim()
      ? { wecom_userid: form.wecom_userid.trim() }
      : {}),
  });
}
</script>

<template>
  <el-dialog
    v-if="visible"
    :model-value="visible"
    :title="isEdit ? '编辑用户' : '新建用户'"
    width="520px"
    :close-on-click-modal="false"
    @update:model-value="!$event && emit('cancel')"
  >
    <el-form class="user-form" label-width="90px" @submit.prevent="submit">
      <el-form-item label="用户名" :error="errors.username" required>
        <el-input v-model="form.username" :disabled="isEdit" />
      </el-form-item>

      <el-form-item label="姓名" :error="errors.displayName" required>
        <el-input v-model="form.display_name" />
      </el-form-item>

      <el-form-item label="邮箱" :error="errors.email">
        <el-input v-model="form.email" type="email" />
      </el-form-item>

      <el-form-item label="电话">
        <el-input v-model="form.phone" />
      </el-form-item>

      <el-form-item
        v-if="!isEdit"
        label="初始密码"
        :error="errors.password"
        required
      >
        <el-input v-model="form.password" type="password" show-password />
      </el-form-item>

      <div class="user-form-grid">
        <el-form-item label="主角色 ID" :error="errors.role" required>
          <el-input v-model="form.primary_role_id" type="number" />
        </el-form-item>
        <el-form-item label="KPI 角色 ID">
          <el-input v-model="form.kpi_role_id" type="number" />
        </el-form-item>
        <el-form-item label="组织 ID">
          <el-input v-model="form.org_unit_id" type="number" />
        </el-form-item>
      </div>

      <el-form-item label="企微账号">
        <el-input v-model="form.wecom_userid" />
      </el-form-item>
    </el-form>

    <template #footer>
      <el-button @click="emit('cancel')">取消</el-button>
      <el-button
        type="primary"
        :disabled="invalid || submitting"
        :loading="submitting"
        @click="submit"
      >
        保存
      </el-button>
    </template>
  </el-dialog>
</template>

<style scoped>
.user-form {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.user-form-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}
</style>
<<<END>>>
<<<FILE path="apps/web/src/components/settings/ResetPasswordModal.vue">>>
<script setup lang="ts">
import { ElMessage } from 'element-plus';

withDefaults(
  defineProps<{
    visible?: boolean;
    password?: string | null;
  }>(),
  { visible: false, password: null },
);

const emit = defineEmits<{
  close: [];
}>();

async function copyPassword(password: string | null): Promise<void> {
  if (!password) return;
  try {
    await navigator.clipboard.writeText(password);
    ElMessage.success('已复制到剪贴板');
  } catch {
    // 剪贴板不可用时仍可手动复制。
  }
}
</script>

<template>
  <el-dialog
    v-if="visible"
    :model-value="visible"
    title="重置密码"
    width="420px"
    :close-on-click-modal="false"
    @update:model-value="!$event && emit('close')"
  >
    <div class="reset-password">
      <p class="reset-hint">请立即复制并转交，本次关闭后不再显示。</p>
      <div class="reset-row">
        <code class="reset-value">{{ password ?? '' }}</code>
        <el-button
          size="small"
          :disabled="!password"
          @click="copyPassword(password ?? null)"
        >
          复制
        </el-button>
      </div>
    </div>

    <template #footer>
      <el-button type="primary" @click="emit('close')">关闭</el-button>
    </template>
  </el-dialog>
</template>

<style scoped>
.reset-password {
  display: flex;
  flex-direction: column;
  gap: 9px;
}

.reset-hint {
  font-size: 11px;
  color: var(--muted);
}

.reset-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.reset-value {
  flex: 1;
  padding: 8px 10px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface-2);
  font-family: var(--font-mono);
  font-size: 12px;
  letter-spacing: 0.5px;
}
</style>
<<<END>>>
<<<FILE path="apps/web/src/components/settings/users.spec.ts">>>
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
import { createPinia, setActivePinia, type Pinia } from 'pinia';
import { defineComponent, h, nextTick } from 'vue';
import ElementPlus from 'element-plus';
import { ApiError } from '../../api/client';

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

class ResizeObserverMock {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}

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

function setupStore(permissions: string[]): Pinia {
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

function mountUsers(pinia: Pinia) {
  return mount(UsersView, {
    attachTo: document.body,
    global: { plugins: [pinia, ElementPlus] },
  });
}

function buttonByText(wrapper: VueWrapper, text: string) {
  return wrapper.findAll('button').find((button) => button.text().includes(text));
}

function bodyButtonByText(text: string): HTMLElement | undefined {
  const button = Array.from(document.body.querySelectorAll('button')).find(
    (node) => node.textContent?.includes(text),
  );
  return button instanceof HTMLElement ? button : undefined;
}

function menuItemByText(text: string): HTMLElement {
  const item = Array.from(
    document.querySelectorAll('.el-dropdown-menu__item'),
  ).find((node) => node.textContent?.includes(text));
  if (!item || !(item instanceof HTMLElement)) {
    throw new Error(`找不到下拉菜单项：${text}`);
  }
  return item;
}

function isDisabledMenuItem(item: HTMLElement): boolean {
  return (
    item.classList.contains('is-disabled') ||
    item.getAttribute('aria-disabled') === 'true'
  );
}

async function openMoreMenu(wrapper: VueWrapper): Promise<void> {
  const moreButton = buttonByText(wrapper, '更多');
  expect(moreButton).toBeDefined();
  await moreButton?.trigger('click');
  await nextTick();
  await flushPromises();
  await nextTick();
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal('ResizeObserver', ResizeObserverMock);
  vi.stubGlobal(
    'matchMedia',
    vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  );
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

afterEach(() => {
  document.body.innerHTML = '';
});

describe('users page', () => {
  it('设置台导航与用户列表、弹窗、停用调用', async () => {
    const pinia = setupStore(['settings.view', 'user.manage']);
    const layout = mount(SettingsLayout, {
      attachTo: document.body,
      global: {
        plugins: [pinia, ElementPlus],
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
    expect(document.body.querySelector('.user-form')).not.toBeNull();
    await bodyButtonByText('取消')?.click();
    await flushPromises();
    expect(document.body.querySelector('.user-form')).toBeNull();

    await buttonByText(wrapper, '编辑')?.trigger('click');
    await flushPromises();
    expect(document.body.querySelector('.user-form')).not.toBeNull();
    await bodyButtonByText('取消')?.click();
    await flushPromises();

    await openMoreMenu(wrapper);
    const disable = menuItemByText('停用');
    expect(isDisabledMenuItem(disable)).toBe(false);
    await disable.click();
    await flushPromises();
    expect(mockedStatus).toHaveBeenCalledWith(1, 'disabled');
  });

  it('无 settings.view 时跳转 403', async () => {
    const pinia = setupStore(['user.manage']);
    const layout = mount(SettingsLayout, {
      attachTo: document.body,
      global: { plugins: [pinia, ElementPlus], stubs: { RouterView: true } },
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
    await openMoreMenu(wrapper);
    const disable = menuItemByText('停用');
    await flushPromises();
    expect(isDisabledMenuItem(disable)).toBe(true);
    expect(wrapper.text()).toContain('不能停用最后一个 BOSS');
  });
});

describe('reset password once', () => {
  it('临时密码关闭后不再显示', async () => {
    const wrapper = mountUsers(setupStore(['settings.view', 'user.manage']));
    await flushPromises();

    await openMoreMenu(wrapper);
    await menuItemByText('重置密码').click();
    await flushPromises();
    expect(document.body.textContent).toContain('Temp#12345');

    await bodyButtonByText('关闭')?.click();
    await flushPromises();
    expect(document.body.textContent).not.toContain('Temp#12345');

    mockedReset.mockReturnValue(
      new Promise<{ temporaryPassword: string }>(() => undefined),
    );
    await openMoreMenu(wrapper);
    await menuItemByText('重置密码').click();
    await flushPromises();
    expect(document.body.textContent).not.toContain('Temp#12345');
  });
});

describe('search and states', () => {
  it('搜索触发列表刷新', async () => {
    mockedList.mockResolvedValue({
      items: [],
      page: 1,
      pageSize: 20,
      total: 0,
    });
    const wrapper = mountUsers(setupStore(['settings.view', 'user.manage']));
    await flushPromises();

    const input = wrapper.find('input');
    await input.setValue('alice');
    await input.trigger('keyup.enter');
    await flushPromises();

    expect(mockedList).toHaveBeenCalledWith(
      expect.objectContaining({ keyword: 'alice' }),
    );
  });

  it('空列表显示空状态', async () => {
    mockedList.mockResolvedValue({
      items: [],
      page: 1,
      pageSize: 20,
      total: 0,
    });
    const wrapper = mountUsers(setupStore(['settings.view', 'user.manage']));
    await flushPromises();
    expect(wrapper.text()).toContain('暂无用户');
  });

  it('加载失败显示错误与重试', async () => {
    mockedList.mockRejectedValue(
      new ApiError({
        code: 'INTERNAL_ERROR',
        message: '加载用户失败',
        status: 500,
      }),
    );
    const wrapper = mountUsers(setupStore(['settings.view', 'user.manage']));
    await flushPromises();
    expect(wrapper.text()).toContain('加载用户失败');

    await buttonByText(wrapper, '重试')?.trigger('click');
    await flushPromises();
    expect(mockedList).toHaveBeenCalledTimes(2);
  });

  it('角色代码显示中文', async () => {
    mockedList.mockResolvedValue({
      items: [user({ primaryRoleCode: 'engineer', kpiRoleCode: 'leader' })],
      page: 1,
      pageSize: 20,
      total: 1,
    });
    const wrapper = mountUsers(setupStore(['settings.view', 'user.manage']));
    await flushPromises();
    expect(wrapper.text()).toContain('工程师');
    expect(wrapper.text()).toContain('组长');
    expect(wrapper.text()).not.toContain('engineer');
    expect(wrapper.text()).not.toContain('leader');
  });
});
<<<END>>>