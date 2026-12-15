# EP-17 第 0 轮 frontend 原始回复（2026-12-16 01:10:53 北京时间）

<details><summary>思考过程</summary>

We need answer with json meta and file blocks for 4 files. Need understand task: migrate OrgUnitsView.vue, OrgUnitsView.spec.ts, WorkTypesView.vue, WorkTypesView.spec.ts to Element Plus per EP-17 spec and provided existing files. Need obey output format exactly. Need write full file contents.

Need careful, no thinking in final except meta and files. Need ensure tests pass likely. We can't run tests but must infer. Need no prohibited imports Base components. Use Element Plus components. Since main.ts globally registers ElementPlus, in SFC we don't need import components, but can import ElMessage. Use template directly.

Need preserve test case names and intent; adapt tests. We can update spec as desired within allowed. Existing specs use .org-form etc need adapt. Must not stub Teleport per task "测试里不要 stub Teleport". So tests use attachTo document.body, global.plugins ElementPlus. Need import ElementPlus from 'element-plus'.

Need determine expected DOM selectors. Need ensure tests reliable in jsdom with ElementPlus. For dialogs and selects with teleport to body. Need query from document.body maybe wrapper body. We can use wrapper.findComponent by component? We can import components? Since we don't import components in page? We can import individual Element Plus components in spec? Could use findComponent({ name: 'ElDialog' }) or CSS classes. Need adapt.

Let's design pages thoroughly.

OrgUnitsView.vue:
- script setup
- import { computed, onMounted, reactive, ref } from 'vue';
- import { ElMessage } from 'element-plus'; // per spec. No Element Plus component imports needed.
- import ApiError and api functions.
- types.
- usePermission.
- Same state vars: orgUnits, activeUsers, loading, error, activeUsersError, submitting; showOrgForm, formMode, editingUnit, form: name,type,parentId (parentId maybe '', or number? For el-select value string, okay string). showAssign etc.
- rows computed with depth. Keep same. memberCount and names.
- teamOptions computed.
- load, loadActiveUsers. messageOf maybe fallback per function? Existing messageOf has fallback. Keep same but need for specific errors. For submit error we may use messageOf cause fallback.
- openCreateTeam etc.
- formValid same.
- formTitle.
- submitForm with ElMessage.success and error. But existing stored page error? Spec says error alert for list error maybe submit errors ElMessage.error. We can keep both: set error? Might not harm. But tests expect backend error displays message. Spec new says ElMessage.error(错误信息) for submit failures; existing test "后端报错时显示 message" expects page displays 名称已存在. They may need adapt to check ElMessage. Since ElMessage renders in body, can inspect document.body text after flush. Need decide.

We can set `error.value = messageOf(...)` in submit catch too, then page error alert shows message, satisfying existing test maybe. But spec says ElMessage.error. We can do both: set error and ElMessage.error. That is okay; test can check wrapper.text contains. But if ElMessage is on body, maybe text duplicated? Not issue. However if error alert appears after submit failure inside dialog maybe page contains. Should keep.

But we also want success toast. For load errors, page alert. For user load error, page warning alert.

Template:
```
<section class="org-view">
  <header ...>
    <h1>组织管理</h1> subtitle
    <div actions>
      <el-button v-if="canManage" type="primary" size="small" @click="openCreateTeam">新建团队</el-button>
      <el-dropdown v-if="canManage" trigger="click" @command="handleHeaderCommand">
        <el-button size="small">更多<el-icon><ArrowDown /></el-icon></el-button>
        <template #dropdown><el-dropdown-menu><el-dropdown-item command="create-group">新建小组</el-dropdown-item></el-dropdown-menu></template>
      </el-dropdown>
    </div>
  </header>
  <el-alert v-if="error" type="error" :title="error" :closable="false" show-icon class... />
  <el-alert v-if="activeUsersError" type="warning" ... role? />
  <el-skeleton v-if="loading" :rows="5" animated />
  <el-empty v-else-if="rows.length===0" description="暂无组织单元" />
  <el-table v-else :data="rows" row-key="id" class="org-table">
     <el-table-column label="组织单元" min-width="200">
       <template #default="{ row }">
         <span :style="{ paddingLeft: `${row.depth*18}px` }" :class="...">{{ row.name }}</span>
       </template>
     </el-table-column>
     <el-table-column label="类型" width="80">
       <template #default="{ row }">
         <el-tag :type="row.type==='team' ? 'primary' : 'info'" effect="plain" size="small">{{ row.type === 'team' ? '团队' : '小组' }}</el-tag>
       </template>
     </el-table-column>
     <el-table-column label="成员" min-width="260">
       <template #default="{ row }">
         <span v-if="memberCount(row.id)>0">{{ memberCount(row.id) }} 人：{{ memberNames(row.id) }}</span>
         <span v-else class="muted">暂无成员</span>
       </template>
     </el-table-column>
     <el-table-column v-if="canManage" label="操作" width="140">
       <template #default="{ row }">
         <el-dropdown trigger="click" @command="(cmd: string) => handleRowCommand(cmd, row)">
           <el-button text size="small" type="primary">更多<el-icon class="el-icon--right"><ArrowDown /></el-icon></el-button>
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
...
```
Need `ArrowDown` icon import @element-plus/icons-vue? Allowed package. But maybe avoid extra import to not need icons. We can use simple text button `更多 ▾` with no icon. But pure spec mentions dropdown; icons optional. Avoid import @element-plus/icons-vue because package may not be available? It likely is a dependency? Element Plus icons may be installed. But safer not use icons? The style may be fine. But `el-dropdown` trigger needs click; button text "更多". We can omit icon, no extra import. Use `<el-button size="small">更多</el-button>`. Good.

Need command handler for header dropdown:
```
function handleHeaderCommand(command: string) { if (command === 'create-group') openCreateGroup(); }
function handleRowCommand(command: string, row: OrgUnit) { ...}
```
Type row in template is OrgUnitRow? Fine.

Dialogs:
```
<el-dialog v-model="showOrgForm" :title="formTitle" width="420px" destroy-on-close>
  <el-form label-position="top" @submit.prevent="submitForm">
    <el-form-item label="名称" required>
      <el-input v-model="form.name" placeholder="请输入名称" />
    </el-form-item>
    <el-form-item v-if="formMode==='create' && form.type==='group'" label="所属团队" required>
      <el-select v-model="form.parentId" placeholder="请选择团队" class="full-width">
        <el-option v-for... :label="team.name" :value="String(team.id)" :key=... />
      </el-select>
    </el-form-item>
  </el-form>
  <template #footer>
    <el-button @click="showOrgForm=false">取消</el-button>
    <el-button type="primary" :disabled="!formValid || submitting" :loading="submitting" @click="submitForm">保存</el-button>
  </template>
</el-dialog>
```
Need avoid form `@submit.prevent` because el-form renders form but there is no native submit? We can use `@submit.prevent="submitForm"` on el-form maybe works. But save button `@click=submitForm`. Fine.

Assign dialog:
```
<el-dialog v-model="showAssign" title="分配成员" width="480px">
 <p class=assign-hint>将启用用户归入「...」</p>
 <el-form label-position="top">
   <el-form-item label="选择用户">
     <el-select v-model="selectedUserId" placeholder="请选择用户" :disabled="activeUsers.length===0" class="full-width">
       <el-option v-for.. :label="`${user.displayName}（${user.username}）${user.orgUnitName ? `，当前：${user.orgUnitName}` : ''}`" :value=String(user.id)>
     </el-select>
   </el-form-item>
 </el-form>
 <p v-if=...>暂无可分配的启用用户</p>
 <template #footer> cancel, primary confirm...
```
Need `assignTarget?.name` display.

State error retention. keep `error` for page alert and message toasts.

CSS: no hardcoded colors. We can add style scoped. But Element Plus uses CSS vars? We may need small overrides using CSS variables only. Need not use `#` or `rgb(` in style. Ensure no hardcoded hex. Use var(--muted) etc.

Need maybe set `--el-color-primary`? Cannot hardcode colors. But tokens maybe mapped by EP-00? Actually tokens.css sets --accent; Element Plus mapping done in main? Probably. We can use style with `var(--accent)`? Is Element Plus globally mapped? The file main.ts imports, maybe useElementPlus sets CSS vars. But our page can override `.org-view { --el-color-primary: var(--accent); }`? Using CSS var no hardcoded color. That's allowed. We can set width, etc.

Need no import Base. Good.

Now WorkTypesView.vue.
- script setup similar. Import ElMessage from element-plus.
- no Base imports.
- usePermission.
- confirmDanger.
- state: items, loading, error, saving, formVisible, editing, form (reactive with code, category, name, fixedPoints maybe number or string?). Spec wants el-input-number which uses number model. Existing form.fixedPoints string and validation Number. For el-input-number, `v-model="form.fixedPoints"` may value type number | undefined. We can define reactive `const form = reactive<{ code: string; category: string; name: string; fixedPoints: number | undefined; defaultDays: number | undefined; acceptMode: string }>({ code:'', category:'A', name:'', fixedPoints: undefined, defaultDays: undefined, acceptMode:'sample' })`. But existing validation and submit use Number(form.fixedPoints). We can adjust.
- For tests, setting input numbers via el-input-number is tricky. Could instead use el-input `type=number`? Spec says `el-input-number`. Tests can use `wrapper.findComponent({ name: 'ElInputNumber' }).setValue(...)`? May be complex. But we need write tests to pass. Could use `el-input` with type=number to keep selectors? But spec explicitly says el-input-number (min/step). D1 says conform. We should use el-input-number. Then adapt tests to find inputs inside dialog and set values. Element Plus el-input-number inner input can be found by `.el-input-number input` or perhaps all inputs in dialog include hidden? We'll manage.

Alternatively use `el-input` with type=number but spec requires el-input-number. DoD says page uses el-input-number? It lists it. We'll use.

Need decide form field types:
```
const form = reactive({
  code: '',
  category: 'A',
  name: '',
  fixedPoints: undefined as number | undefined,
  defaultDays: undefined as number | undefined,
  acceptMode: 'sample',
});
```
`formInvalid` computed:
- name empty
- fixedPoints not finite or <0
- defaultDays not finite or <0.5 or (days*2)%1 !==0
- editing null (creating) and code/category empty.
Note if undefined, Number(undefined)=NaN. Good.
`openCreate`: set form.fixedPoints = undefined; defaultDays undefined.
`openEdit`: set Number values.
`submitForm`: use `form.fixedPoints` (type number | undefined). But if `formInvalid` false, defined. `Number(form.fixedPoints)` fine. Add `form.fixedPoints ?? 0` maybe to satisfy TS. Actually after validation, TS doesn't know. Use `Number(form.fixedPoints)` returns number. For undefined -> NaN but we guard. Fine. Same defaultDays.
- createWorkType payload fields.

`toggleActive`: after update show ElMessage.success(item.isActive ? '已停用' : '已启用') perhaps. Spec says `ElMessage.success(已启用/已停用)`. Need determine semantically: if current item.isActive true, toggling disables, success '已停用'. else '已启用'.
- remove: confirmDanger, then delete, ElMessage.success('删除成功'). On catch ElMessage.error and maybe set error? Page error? We can set error? If list load error, error page with retry. For action failures use toast. We can `error.value = messageOf(cause)` too? Might cause page alert to show and hide table? But careful if error set while items already loaded, template might show error alert and table due to v-else? We need structure: `el-alert` if error and table still? We can show alert above table but not replace? Let's design:
Use `el-alert v-if="error" ... :closable="false"`. Then `el-skeleton v-if="loading"`. Then `el-empty v-else-if="items.length===0 && !error"`. Then group tables v-else if items.length > 0. If error set but items exist, table still shows with alert. That's fine. For load failure items empty, error set; skeleton not (loading false); empty not because error true; no table because items length 0. But no retry? We need retry button for load failure per spec. We can create a `div` with `el-result` or `el-alert` plus retry button? Simpler: show `el-alert type=error :title=error` plus `el-button` retry below? But spec says el-alert error带「重试」按钮. We can use `el-alert` with `#default`? `el-alert` has `show-icon`. But slot maybe title only. Can include a button below in div.

Maybe:
```
<div v-if="error" class="error-panel">
  <el-alert type="error" :title="error" :closable="false" show-icon />
  <el-button v-if="items.length === 0" size="small" @click="load">重试</el-button>
</div>
```
But if action failure error set after items exist, no retry needed, but harmless.

But the existing test "ApiError 显示错误状态" mounts with list reject, then wrapper.text contains message. Our structure alert title should render.

Alternatively define `loadError` separate from action `error`. To keep simple, retain `error`, but tests okay.

Need ensure no `v-html`.

Template:
```
<section class="work-types-view">
 <header>
   <div> h1 subtitle </div>
   <el-button v-if=canManage type=primary size=small @click="openCreate">新增工作类型</el-button>
 </header>

 <el-alert v-if="!canManage" type="error" title="无权限配置工作类型（403）" show-icon :closable=false />
 <template v-else>
   <el-alert v-if="error" type="error" :title="error" show-icon :closable=false class="page-alert" />
   <el-skeleton v-if="loading" :rows="6" animated />
   <el-empty v-else-if="items.length===0" description="暂无工作类型" />
   <template v-else>
     <section v-for="group in categories" :key="group.category" class="work-type-group">
       <h2>{{ group.label }}</h2>
       <el-table :data="group.items" class="work-types-table">
         <el-table-column label="名称" min-width="180"><template #default="{ row }">{{ row.name }}</template></el-table-column>
         <el-table-column label="类型编码" width="110"><template #default="{ row }"><span class="type-code">{{ row.code }}</span></template></el-table-column>
         <el-table-column label="分值" width="80"><template #default="{ row }">{{ row.fixedPoints }}</template></el-table-column>
         <el-table-column label="默认人天" width="80"><template #default="{ row }">{{ row.defaultDays }}</template></el-table-column>
         <el-table-column label="验收方式" width="80"><template #default="{ row }">{{ row.acceptMode === 'full' ? '全验' : '抽检' }}</template></el-table-column>
         <el-table-column label="状态" width="90"><template #default="{ row }"><el-tag :type="row.isActive ? 'success' : 'info'" effect="plain" size="small">{{ row.isActive ? '启用' : '停用' }}</el-tag></template></el-table-column>
         <el-table-column label="操作" width="120"><template #default="{ row }">
           <el-dropdown trigger="click" @command="(command: string) => handleCommand(command, row)">
             <el-button text size=small type=primary>更多</el-button>
             <template #dropdown>
               <el-dropdown-menu>
                 <el-dropdown-item command="toggle">{{ row.isActive ? '停用' : '启用' }}</el-dropdown-item>
                 <template v-if="!row.isSystem">
                   <el-dropdown-item command="edit">编辑</el-dropdown-item>
                   <el-dropdown-item command="remove" divided>删除</el-dropdown-item>
                 </template>
               </el-dropdown-menu>
             </template>
           </el-dropdown>
         </template></el-table-column>
       </el-table>
     </section>
   </template>
 </template>

 <el-dialog v-model="formVisible" :title="editing ? '编辑工作类型' : '新增工作类型'" width="480px">
   <el-form label-position="top" @submit.prevent>
     <el-form-item label="类型编码" required>
       <el-input v-model="form.code" :disabled="editing!==null" />
     </el-form-item>
     ...
   </el-form>
   <template #footer>
     <el-button @click=formVisible=false>取消</el-button>
     <el-button type=primary :disabled="formInvalid || saving" :loading=saving @click=submitForm>保存</el-button>
   </template>
 </el-dialog>
</section>
```
`el-form-item` label. For required, `required` attr displays star. Fine.

Need handle dropdown command function.

Now test files.

Need adapt carefully. Goal tests pass. We need write spec that uses ElementPlus plugin and no TeleportStub. Mount with `attachTo: document.body`. Need after each unmount and clear DOM? We'll add `afterEach(() => { cleanup? })` - @vue/test-utils doesn't auto cleanup. We can `enableAutoUnmount(afterEach)` from '@vue/test-utils'? Could import. Or manually wrapper.unmount. Better use `enableAutoUnmount(afterEach)` in both spec files. It's available in @vue/test-utils. Also clean document.body innerHTML afterEach. However ElMessage may append to body and not removed automatically? We can remove elements manually.

Need ElementPlus plugin. `import ElementPlus from 'element-plus';` maybe also need CSS? Tests don't require CSS. Good.

Need mock modules before imports as existing. We must preserve test case names exactly. Add new tests.

Potential issues:
- Element Plus components teleport: dialogs render to body. Since attachTo body, wrapper html includes teleported content? Actually wrapper.vm.$el? In Vue Test Utils, when `attachTo: document.body`, wrapper.vm component tree with teleport content may be rendered in document.body outside wrapper? Test Utils attach to entire component; teleport content may still be outside because it uses Teleport to props.to; but Test Utils likely can query wrapper teleported content via `wrapper.vm.$el`? Safer query `document.body.querySelectorAll`. The task says tests no Teleport stub, use attachTo document.body and query from document.body. So use `document.body` helpers not wrapper. But `wrapper.text()` may not include teleport. Existing tests use wrapper.text() for page-level errors (inside component, no teleport) but dialogs in body. For new tests, use `document.body.textContent`. We need adjust all expected text assertions accordingly. Use `document.body.textContent`.

However after `enableAutoUnmount`, wrapper unmounts but document.body may contain remnants. Clear with `document.body.innerHTML = ''` after each? But Element Plus might append overlay to body. We can do in afterEach:
```
afterEach(() => {
  document.body.innerHTML = '';
  vi.clearAllMocks();
});
```
But `enableAutoUnmount` runs afterEach maybe after ours? We can register manual. Actually easiest: in each test explicitly create wrapper and at end `wrapper.unmount()`. But many tests. Could use `enableAutoUnmount(afterEach);` and afterEach cleanup:
```
import { afterEach } from 'vitest';
import { enableAutoUnmount } from '@vue/test-utils';
enableAutoUnmount(afterEach);
afterEach(() => { document.body.innerHTML = ''; });
```
But if auto-unmount registered before our afterEach, order? Vitest runs afterEach hooks in order (stack?); likely reverse. Not sure. We can simply ensure each test calls `await wrapper.unmount()`? Tedious. I think `enableAutoUnmount(afterEach)` plus an afterEach for body maybe enough. Mount attaches to body; auto unmount removes root element but teleported elements removed by Vue's Teleport. ElMessage maybe not auto removed; `ElMessage` has timeout. We can mock ElMessage to avoid residual? Could vi.mock 'element-plus'? But we need ElementPlus plugin and real components. Mocking entire element-plus tricky. We can leave ElMessage and clear body. Maybe message persists. We can also use `ElMessage.closeAll()`? But no import. We can avoid asserting message presence maybe? New tests require "保存成功后显示成功提示". We need assert ElMessage success. We can spy on ElMessage. But ElMessage is an object function. Could mock `ElMessage` specifically while still using real ElementPlus components? Hard with vi.mock entire module. We can import original and use `vi.spyOn(ElMessage, 'success')`. But if page imports ElMessage from element-plus, we need same object. In test, `import { ElMessage } from 'element-plus'` and spy. But if page module imported before spy? We can set spy in beforeEach after imports, but page module already imported; however ElMessage is object property, spy works on same imported binding? ESM namespace is live binding; `ElMessage` in test is same object. `vi.spyOn(ElMessage, 'success')` should intercept page calls after spy. But page imported ElMessage from same module; if we spy after import, both references same object. Good.

However if we use `element-plus` plugin and import in test, it's same module. Fine.

Need be careful with `ElMessage.success` in page, but there may be multiple page instances. Use spy.

Alternative in tests, don't mock ElMessage, query body text. But ElMessage appends maybe. For success assertion, could spy. Let's do spy for message tests maybe.

But existing tests don't check ElMessage except new. For error test "后端报错时显示 message" maybe page also ElMessage.error, but we can assert `document.body.textContent` contains "名称已存在" or `wrapper.text()` if error alert inside. We'll set error and ElMessage. Better assert `document.body.textContent` contains "名称已存在" because both. We need ensure error alert is inside wrapper, teleported dialog may still open? Actually after submit fail, dialog remains open. Body contains both. Good.

However `document.body.textContent` may contain original app root with error alert too. Fine.

But after test clean.

Need helper `buttonByText` for Element Plus. el-button renders `<button class="el-button ..."><span> text </span></button>`. We can search all buttons by text content trimmed includes. Existing helper only exact text. For Element Plus, button text may include spaces. Use `button.text().replace(/\s+/g,'').includes(text.replace(/\s+/g,''))` maybe. For dropdown items, they render not as button but `li` with text. We can create `clickDropdownItem` helper by locating dropdown menu items after clicking trigger. In tests, need open dropdown. Element Plus dropdown content might teleport to body. We need query `document.body.querySelectorAll('.el-dropdown-menu__item')` and click there. But likely many dropdowns (header and rows) open only one. We can open specific trigger.

Possible test flow:
- mount
- await flushPromises
- const trigger = find button by text "更多" maybe multiple. For header create group, there are header "更多" and row "更多". Need choose first? In `OrgUnitsView` header and rows all have "更多". We can use `wrapper.findAll('.el-dropdown').at(0)`? The header first? Since DOM order: header then table rows. The first `.el-dropdown` is header maybe. But we can use `data-testid` attributes to make reliable and not prohibited. We can add `data-testid`? Task says preserve data-testid maybe none. We can add. But in output we can set `data-testid` on header dropdown and row dropdown? Since new code, okay. But spec didn't mention. It may be fine. However tests must query. We can use `wrapper.find('[data-testid="org-header-dropdown"]')`. Let's add data-testid to important elements to make tests easier. Is that allowed? Yes. Need not list in concerns. But maybe they don't want extra? Fine.

Could also use `class` specific CSS class like `.org-header-more`. We'll add `class="org-header-more"` to header dropdown trigger button? `el-dropdown` root class? We can wrap in div with class.
Template:
```
<div class="org-head-actions">
  <el-button class="js-new-team" ...>新建团队</el-button>
  <el-dropdown class="js-header-menu" trigger="click" ...>
...
```
For row, `el-dropdown class="js-row-menu"` maybe. But tests can use `.js-row-menu` first? Need specific row.

Maybe easier: Test new group by clicking header dropdown trigger. If we add `data-testid="header-more"` to the `el-button` inside dropdown. `el-dropdown` trigger is default slot; class on el-button. `buttonByText` could find "更多" first header. It finds first matching text. Since header comes before table, first "更多" button is header. Good. Existing buttonByText would return first. For row operation, multiple "更多": first header "更多", second row "更多". We can use a helper to find nth button with text. Use:
```
function buttonsByText(wrapper, text) { return wrapper.findAll('button').filter(button => button.text().includes(text)); }
```
Then use `buttonsByText(wrapper,'更多')[0]` header, `[1]` first row. But wrapper doesn't include teleported? Buttons in tree. Good.

After clicking trigger, dropdown menu teleports to body. Need `await flushPromises()`. Then click `document.body.querySelectorAll('.el-dropdown-menu__item')` text.

But `el-dropdown-menu__item` may be `li`. We can `(document.body.querySelectorAll('.el-dropdown-menu__item') as NodeListOf<HTMLElement>)` and find by text. Click. But `li` click event attached to li? yes.

Need helper:
```
function clickMenuItem(text: string) {
  const items = Array.from(document.body.querySelectorAll<HTMLElement>('.el-dropdown-menu__item'));
  const item = items.find(el => el.textContent?.trim().includes(text));
  ...
}
```
But there may be hidden dropdown menu not removed; query includes old items maybe. After each we clear. During test one menu at a time. Fine.

For row dropdown, after clicking row trigger, menu has assign/rename. Then click item.

Need dispatch event. Element Plus dropdown item handles click via `@click` on li, but in test we can `item.click()`; should trigger. Await flush. Good.

But for `el-select` in dialogs: Element Plus select uses teleported dropdown. To select value in tests, we can directly set v-model by finding component and calling `setValue`? Simplest: in dialog, `el-select` has a hidden input? Actually el-select renders input readonly. We can find component and setValue maybe. Use `wrapper.findComponent({ name: 'ElSelect' }).vm.$emit('update:modelValue', value)`? Better use `wrapper.findComponent({ name: 'ElSelect' }).setValue(value)`? But Vue Test Utils `setValue` on component may check emits? For Element Plus, `setValue` might not work with components? It should call `vm.$emit('update:modelValue', value)` if component supports? VTU setValue on component calls `vm.$emit('update:modelValue', value)` if exists. But we'd need find correct select among multiple. There are two selects in dialogs? In org form, one select. In assign form, one select. Good.

Alternatively use actual UI: 
```
await dialogSelect.click();
await flushPromises();
const option = Array.from(document.body.querySelectorAll('.el-select-dropdown__item')).find(el => el.textContent.includes(...));
await option.click();
```
This is reliable but complex. We can do.

Need account for el-dialog teleported content. Since attached to body, `wrapper.findComponent({ name: 'ElDialog' })` might work? But there are multiple dialogs in DOM maybe. We can query `document.body.querySelector('.el-dialog')`. For form input, use `document.body.querySelector('.el-dialog input')`. But there may be multiple inputs. We can set values directly on input and trigger input event to update v-model. `await input.setValue('算法组')` on DOM element works. For el-input component, `input` element in DOM accessible; setting native value via `input.setValue` (element) works and triggers input? VTU wrapper `setValue` on DOM element sets value and triggers input event. This should update v-model. But if el-input is component and we use document.querySelector, we get `HTMLInputElement`. Need create wrapper? Could use `wrapper.get('input').setValue`, but wrapper root includes teleported? likely not. Better use `await (document.querySelector('.org-form input') as HTMLInputElement).dispatchEvent(...)`. But native setter with Vue v-model requires proper event. Could use `wrapper.findAll('input')`; VTU can find in DOM even teleported? Actually `wrapper.find` searches `wrapper.element` subtree. Teleport content may not be in wrapper.element. So use document and `setValue` maybe not available. We can use `Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')` setter. Simpler use VTU `DOMWrapper` class by importing `DOMWrapper` and wrapping document element: `new DOMWrapper(document.querySelector('input')).setValue('算法组')`.
But maybe unnecessary complexity.

Let's check `@vue/test-utils` DOMWrapper exported? Yes. `import { DOMWrapper } from '@vue/test-utils';` Could use. But if not, maybe `mount` returns wrapper with `attachTo` and teleport content actually is included? Let's recall VTU v2: Teleport content rendered at target but wrapper.html() may include? There is `wrapper.findComponent` doesn't find teleported content because Vue Test Utils can see all? Hmm.Test Utils stubs teleport to inline by default? Actually Vue Test Utils stubs Teleport by default? I think `@vue/test-utils` config `global.stubs: { teleport: true }`? The default stubs `transition` and `transition-group` but not teleport? In v2, Teleport is not stubbed by default? I believe since Vue 3 `Teleport` component is recognized and Vitest browser? Hmm.

The task explicitly says "测试里不要 stub Teleport（会导致 Element Plus 递归更新或下拉不渲染）" and "attachTo document.body 并从 document.body 查元素". So we should query document.body. Good.

Let's design helpers using DOMWrapper or native events.

I can import `DOMWrapper` from '@vue/test-utils'. Example:
```
function bodyInput(selector: string): DOMWrapper<HTMLInputElement> {
  const el = document.body.querySelector<HTMLInputElement>(selector);
  if (!el) throw new Error(`未找到 ${selector}`);
  return new DOMWrapper(el);
}
```
But DOMWrapper constructor maybe accepts Element. Yes.

Could keep helper simpler:
```
async function setInputValue(selector: string, value: string) {
  const input = document.body.querySelector<HTMLInputElement>(selector);
  if (!input) throw new Error('...');
  const prototype = Object.getPrototypeOf(input) as HTMLInputElement;
  const descriptor = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
  descriptor?.set?.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
  await nextTick();
}
```
But native input value setter is on `HTMLInputElement.prototype`, not `Object.getPrototypeOf(input)`. Use `Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!`. This reliably updates and triggers input event. Then Vue `v-model` updates. Use `await nextTick()` or flushPromises. Could create helper in both spec.

For `el-input-number`, its inner input. Setting native input value may not update the component correctly; Element Plus el-input-number handles input event with its own parse, should update v-model. But our form model binds to el-input-number. Setting `input` value + input event should trigger component's `handleInput`? It listens to native input on inner input; yes. Then v-model update. We'll use `setInputValue('.work-type-form input[placeholder="分值"]')` with placeholders maybe. But if not placeholder? We can set `placeholder="分值"` and `placeholder="默认人天"`. Or use input order. We'll use classes on form items `class="js-points"` maybe wrapping? The el-input-number component root maybe not input. In template we can add class `points-input` to el-input-number, but class on component root; testing query `document.querySelector('.points-input input')`. Good. Let's use classes: `<el-input-number v-model="form.fixedPoints" class="points-input" :min="0" :step="1" />`, `<el-input-number v-model="form.defaultDays" class="days-input" :min="0.5" :step="0.5" />`. Then query `.points-input input`, `.days-input input`.

But note el-input-number may render `input` with class? yes. Good.

For el-select, can use trigger click from body.

Let's define helpers in both tests:
```
async function setNativeValue(selector: string, value: string | number): Promise<void> {
  const input = document.body.querySelector<HTMLInputElement>(selector);
  if (!input) throw new Error(`未找到原生输入框 ${selector}`);
  const valueSetter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
  valueSetter?.call(input, String(value));
  input.dispatchEvent(new Event('input', { bubbles: true }));
  await nextTick();
}
```
Need import `nextTick` from vue.

For click select option:
```
async function chooseSelectOption(triggerSelector: string, optionText: string) {
  const trigger = document.body.querySelector<HTMLElement>(triggerSelector);
  if (!trigger) throw ...
  trigger.click();
  await nextTick();
  await flushPromises();
  const options = Array.from(document.body.querySelectorAll<HTMLElement>('.el-select-dropdown__item'));
  const option = options.find(el => el.textContent?.includes(optionText));
  if (!option) throw...
  option.click();
  await nextTick();
  await flushPromises();
}
```
But `el-select` trigger is not the inner input? The component root contains `.el-select__wrapper` etc. Better trigger selector `.el-select__wrapper` or the input. We can use `.org-parent-select input`? But clicking select via its wrapper works. For el-select, clicking component root triggers. We can add class `parent-select` to el-select. Then `document.querySelector('.parent-select')` and click.

In assign dialog: class `user-select` for el-select.

Potential issue: Element Plus select dropdown teleports to body and there may be multiple dropdown popper roots. We can find by text. Fine.

Need for dialog open and find body elements. After clicking "新建团队", dialog teleported to body. `await flushPromises()`. Then `document.body` contains dialog. Input settings.

Now tests:
OrgUnitsView.spec.ts:
- Mock modules same.
- Import ElementPlus, nextTick, maybe type ComponentPublicInstance? no.
- Remove TeleportStub and define `mountView`.
- Need `useSessionStore` from stores/session.
- `setupStore` returns pinia. mountView can accept pre-created pinia maybe. Existing `setupStore` returns pinia; `mountView(pinia)`.

Potential issue: `useSessionStore` might fetch? It's patched. Fine.

`buttonByText` helper:
```
function buttonByText(text: string) {
  return Array.from(document.body.querySelectorAll<HTMLElement>('button')).find(...);
}
```
But for buttons inside wrapper before teleport, document.body query works all. Use `document.body`.
```
const trigger = buttonsByText('更多').find? 
```
We can create:
```
function buttonsByText(text: string): HTMLElement[] {
  return Array.from(document.querySelectorAll<HTMLButtonElement>('button')).filter(...)
}
function buttonByText(text: string): HTMLElement | undefined { return buttonsByText(text)[0]; }
```
But if multiple with text "更多", need choose. We'll use more specific index.

`clickButtonText(text, index=0)`:
```
function clickButtonText(text: string, index = 0) {
 const buttons = Array.from(document.querySelectorAll('button')).filter(b => b.textContent?.trim().includes(text));
 const button = buttons[index];
 if (!button) throw ...
 button.click();
}
```
But during dropdown open, dropdown trigger buttons may still present. Fine.

`clickDropdownItem(text: string)`:
```
const items = Array.from(document.querySelectorAll('.el-dropdown-menu__item')).filter(i => i.textContent?.trim().includes(text));
```
Need ensure item belongs to open dropdown. Could be hidden leftovers. We clear body before each and open one menu at a time. But row dropdown clicks after header maybe? In test "创建小组带 parent_id" maybe open header dropdown, click create-group, then dialog opens, dropdown hidden. No conflicting. In "分配成员" open row dropdown, then dialog. Good.

`findRowByText` maybe:
```
function rowByText(text: string): HTMLElement | undefined {
  return Array.from(document.querySelectorAll('.el-table__row')).find(row => row.textContent?.includes(text));
}
```
Then click row dropdown trigger within that row:
```
const row = findTableRow('平台组');
row?.querySelector('button')?.click();
```
But row may not be rendered? el-table rows yes.

For "无 user.manage 权限时隐藏新建按钮和操作列": after mount, check `document.body.textContent` doesn't contain '新建团队' and maybe `document.querySelectorAll('.el-table__row .el-dropdown').length===0`? Better check no '更多' maybe. But there may be no header dropdown or row. Use `expect(document.body.textContent).not.toContain('新建团队'); expect(document.body.textContent).not.toContain('更多')`. Since no dropdown. Good.
Note if no canManage, we still show table and member data; text may include "更多"? no.

"加载中显示骨架屏": listOrgUnits mock returns pending Promise. We need mount and not flush. But setup `mountedListOrgUnits.mockReturnValue(new Promise(() => {}))` before mount. Then `mountView`. Should assert `document.querySelector('.el-skeleton')` exists. BUT component's `onMounted` calls load and loadActiveUsers, both async. `loading` initially true; template renders skeleton synchronously after mount. Good. We must clear mocks after. But if listUsers mock also returns resolved value; skeleton remains until listOrgUnits resolves. We don't flush. Fine. But after test, pending promise unresolved perhaps no issue. Clean afterEach with document body and clear mocks. But unresolved promise may cause unhandled? maybe not.
For "空列表显示空状态": mockedListOrgUnits returns {items:[]}. Mount flush. Expect document.body.textContent contains '暂无组织单元'. Note `el-empty` description may render in body.
"用户列表加载失败显示警告但表格正常": listUsers reject. In load catch, activeUsersError set; template shows alert warning. Table still displays. `document.body.textContent` contains specific `messageOf` from Error maybe "加载用户失败". Need mock listUsers reject `new Error('用户服务不可用')` and messageOf returns cause.message ('用户服务不可用'). We'll assert '用户服务不可用' and '平台组'. Good.

Existing tests:
First "渲染团队与小组树并显示成员": list returns team+group; listUsers user. mount flush. Page table renders rows. Check document.body.textContent contains names '张三'. Also check exists `.org-row--child`? El-table no class org-row--child. We can add class based on depth using `:row-class-name="rowClassName"` to preserve row class. In el-table, `rowClassName` callback can return. Define:
```
function rowClassName({ row }: { row: OrgUnitRow }): string {
  return row.depth > 0 ? 'org-row--child' : 'org-row--root';
}
```
Then `<el-table :row-class-name="rowClassName" ...>`. Good, existing test expects `.org-row--child` exists. We can query document.body. Good.

Second "创建团队调用 POST 且体字段正确": click "新建团队" first. Dialog. Input name. Save. Wait flush. Expect createOrgUnit called with {type:'team', name:'算法组'}.
Need ensure click "保存" after setting input. There is input maybe placeholder "请输入名称". We query `.org-name-input input`? Add class `name-input` to el-input? Component class goes to root. `<el-input v-model="form.name" class="org-name-input" placeholder="请输入名称" />`. Query `.org-name-input input`. Set value. Then click button "保存". Since button may be in footer. `clickButtonText('保存')`.
After click async; flushPromises. Expect call.

Need save button disabled until formValid; after input set should be valid. Good.

Third "创建小组带 parent_id": click header dropdown "更多" then item "新建小组". Then dialog. Input name. Select parent team. Save. Expect call with parent_id. Need select option. We can use DOM. Ensure teamOptions contains platform (id 1) and maybe no other team. Option text `平台组`. Good.
Could avoid actual select interaction by setting component's model directly, but actual UI better.

Perhaps tests may fail if select dropdown does not open in jsdom due to `el-select` requires `teleported`? But element plus select uses `teleported` to body. Click trigger should open popper. Might need `await flushPromises()` and `nextTick`.
Let's write helper robust.

Alternative for select: Use `wrapper.findComponent({ name: 'ElSelect' }).vm.$emit('update:modelValue', '1')` after dialog open. Need find from document? VTU wrapper can find component via `wrapper.findComponent({ name: 'ElSelect' })` maybe sees teleported? Hmm uncertain. Could use `const selectComponent = wrapper.findComponent({ name: 'ElSelect' })` before teleport? the dialog content itself teleported maybe not in wrapper. So not.

Use actual DOM.

Fourth "分配成员调用 assign-user": find first row (平台组) and click its "更多" button, then dropdown item "分配成员". Then dialog assign. Select user. Click "确定分配". Expect assignUserToOrgUnit called with 1,10.
Need find row "平台组" via `.el-table__row` and click its button. `const teamRow = rows.find(...)`; row has button "更多"; click. Then click drop item. In assign dialog, user display text includes `张三（zhangsan），当前：前端组` because user orgUnitId=2. Choose select option includes 张三. Then click confirm button.

Could maybe use direct el-select: We'll use DOM helper.

Fifth "后端报错时显示 message": createOrgUnit mock reject ApiError. Open create team, input, save, flush. Assert `document.body.textContent` contains "名称已存在". Since page error alert set and ElMessage maybe. Good.

Need ensure listOrgUnits mock still returns initial data for all tests via beforeEach. In test "后端报错", we set create reject but list fine.

Potential issue: `messageOf` in submit catch sets error to message. But if error is in dialog, after save failure, dialog remains open and error alert page behind dialog maybe still visible in body. Good.

Now WorkTypes spec:
- Mock modules, confirmDanger.
- Import ElementPlus.
- Mount with attachTo body and plugin.
- `workType` etc.
- Existing tests adapt.

Need query table rows: `.el-table__row`. Element Plus table renders rows in body. We use `document.body.querySelectorAll('.el-table__row')`. Good.
`findRowByText`.
Existing test "按类别分组渲染 19 项" expect rows length 19 and labels. With el-table, multiple tables each group, all rendered in body. `document.body.querySelectorAll('.el-table__row')` should be 19. Good.

"默认类型无编辑/删除，自定义类型有": Row includes text of action dropdown button "更多" but not "编辑/删除" until menu open. The assertion in spec currently checks row text doesn't contain '编辑'/'删除'. If actions in dropdown, row text only has "更多", so it naturally doesn't contain. But to assert custom type has edit/delete, we need open dropdown and check menu items for that row. The test intent "自定义类型有" should maybe check menu items. Spec says "系统类型行不包含「编辑」「删除」；自定义类型行包含「编辑」「删除」" but with dropdown, need open menu. We can preserve intent by:
- For system row, open "更多", then check dropdown menu items do not include edit/delete. But there are menu items for toggle only. Could assert `document.body.textContent` after opening does not contain '编辑' and '删除' (but might be from other hidden? No).
- For custom row, open its dropdown and assert menu items include '编辑','删除'.
But existing test name unchanged. We'll adapt.

Maybe simpler: Assert row's dropdown when opened. But after first opening system row, menu has '停用' only; no edit/delete. Then close/choose? When opening custom row, old menu hidden/removed? We can click next row's trigger after maybe menu closed by body click. We can `document.body.click()` maybe. But easier, after system row menu check, press Escape or click elsewhere to close, then custom. We'll manage.

Test "停用默认类型调用 updateWorkType，删除自定义类型二次确认": 
- Find system row `A 类型 1`, click its `button` ("更多"), then click dropdown item `'停用'`. expect update called with (1,{isActive:false}). Good.
- Then find custom row `自定义类型`, click its button, click `'删除'`. expect confirmDanger called, delete with (100). `confirmDanger` mocked resolve true.
Need ensure after first dropdown, clicking row button maybe old menu still open and there are two "更多" buttons. We'll query within row.

"新增工作类型提交参数正确":
- click page header button "新增工作类型" (only one). Dialog opens.
- fill inputs. For code/category/name and numbers.
- submit form. Need click save button.
- We need set code/category disabled? For create `editing=null` so enabled. Good.
- Inputs in dialog:
  - code input, category input, name input, points input, days input.
We can set via DOM. We added classes:
```
<el-input v-model="form.code" class="code-input" :disabled="editing !== null" />
<el-input v-model="form.category" class="category-input" :disabled="editing !== null" />
<el-input v-model="form.name" class="name-input" />
<el-input-number v-model="form.fixedPoints" class="points-input" :min="0" />
<el-input-number v-model="form.defaultDays" class="days-input" :min="0.5" :step="0.5" />
<el-select v-model="form.acceptMode" class="accept-select">...
```
Need set native values. For code/category/name, `.code-input input`, `.category-input input`, `.name-input input`. For numbers, `.points-input input` etc. Then submit by clicking save. But save button may be disabled due formInvalid; after setting values, should become valid. Need trigger input events. Use helper.

Potential issue: number input step with `el-input-number` may parse and update on `change` not input? Let's recall el-input-number inner input listens to `input` event, sets userInput, and on `change` parse. So if we dispatch only input, v-model may not update until change. We should dispatch both `input` and `change` events. `setNativeValue` can dispatch `input` then `change`. Good.
For el-input text, input event enough. We'll implement helper with change too.

But setting value directly may not update Vue model because Vue's v-model on input listens to `input` event for text; good. For el-input-number component, it may have its own `onInput` and `onChange`; dispatch input/change.

Could also find the `el-input-number` component's Vue component instance and call `setValue`? Not.

Maybe safer to use `wrapper.findComponent({ name: 'ElInputNumber' })`? But teleport issue. DOM events should work.

After setting values, button becomes enabled after nextTick. We can await `nextTick()` in helper. Good.

Test "ApiError 显示错误状态": mockedList rejects. mount flush. Expect `document.body.textContent` contains '无权访问工作类型'. The page alert title renders. Good.

Test "无 config.admin 显示无权限": mountView([]), flush. Expect text contains '无权限配置工作类型'. Good.

New tests:
- "加载中显示骨架屏": mock list returns pending Promise; mount; check `document.querySelector('.el-skeleton')`. Need careful: listWorkTypes mock set before mount. Use `mockedList.mockReturnValue(new Promise(() => {}))`. But before each, mockedList resolved. For this test override.
- "空列表显示空状态": mock list resolves [] ; flush; expect text contains '暂无工作类型'.
- "删除取消时不调用 deleteWorkType": mockedConfirm resolved false; open custom row dropdown, click 删除; expect confirmDanger called, delete not called. Need maybe ElMessage? no.
- "保存成功后显示成功提示": spy on ElMessage.success. Open dialog, fill, save. expect success called. Need import ElMessage from element-plus. But page uses ElMessage. In test, `const successSpy = vi.spyOn(ElMessage, 'success').mockImplementation(() => undefined as never);` But `ElMessage.success` returns MessageHandler maybe. We'll need type. Maybe `vi.spyOn(ElMessage, 'success').mockReturnValue({ close: () => {} } as never)`. But TypeScript may complain. Could use `vi.mock`? Hmm.

Perhaps instead assert document.body.textContent toast text "保存成功". ElMessage rendered in body. Could query `.el-message`. But not sure class. ElMessage uses `.el-message`. It may disappear after 3s but during test after flush still present. We can check `document.body.textContent` contains '保存成功'. That avoids spying. But if our page also has maybe? Good. Don't need spy. Use `document.body.textContent`. But we might have error due page error? no.

However ElMessage may not render synchronously? It does render. After `await flushPromises()` should appear. We'll use.
Could assert `document.querySelector('.el-message--success')?.textContent`? In Element Plus, success message has class `.el-message--success`. We'll use `document.body.querySelector('.el-message--success')`. But we don't want brittle; textContent check okay. We'll use `await flushPromises(); expect(document.body.textContent).toContain('保存成功');`.

But we might run into `ElMessage` not mounted in jsdom because teleport maybe okay. It appends to body. Good.

Need handle afterEach cleanup so messages removed.

Now detail writing pages. Let's draft OrgUnitsView.vue fully.

Need ensure no TS issues. In template using `row` in el-table default slot has type any? With Vue template TS, `row` implicitly any? Usually el-table default slot props are any. The compiler with `vue-tsc` may not reject due any from Element Plus? It may not error. But we must not write any ourselves; library's any okay. In script, define `handleRowCommand(command: string, row: OrgUnitRow)`. In template `@command="(command: string) => handleRowCommand(command, row)"` might infer `command` any. Could avoid inline typed callback by using a function:
```
function onRowCommand(command: string | number | object, row: OrgUnitRow)...
```
But `el-dropdown` command type unknown. We can type `command: string` in template may cause type error if slot expects any? Vue type checking maybe okay? Better define:
```
function handleRowCommand(command: string, row: OrgUnitRow): void { ... }
```
And in template use `@command="handleRowCommand($event, row)"`. But `$event` type perhaps any, no error.
Actually `el-dropdown` emits `command` as `any`. Passing to function expects string perhaps okay. But TS could complain `any` not assignable? any is fine. Let's use:
```
@command="handleHeaderCommand"
```
with function `function handleHeaderCommand(command: string | number | object): void { if (command === 'create-group') openCreateGroup(); }`
For row:
```
@command="handleRowCommand($event, row)"
```
`row` from slot is any? If row slot props typed from Element Plus are `any`, okay.
Use `handleRowCommand(command: string | number | object, row: OrgUnitRow)`.
Then compare `command === 'assign'`.

But script function with `command: string | number` and comparing to string okay.

Need `OrgUnitRow` interface extends OrgUnit { depth: number }.

In template, `:data="rows"` okay.

`rowClassName` function typed:
```
function rowClassName({ row }: { row: OrgUnitRow }): string {
  return row.depth > 0 ? 'org-row--child' : 'org-row--root';
}
```
Element Plus `row-class-name` expects function type maybe returns string or object. Fine.

CSS:
```
.org-view { display flex column gap 12px; --el-color-primary: var(--accent); }
.org-head etc.
.org-subtitle...
.org-head-actions { display flex; gap 8px; align-items:center; }
.org-error? use class page-alert? Could style `el-alert` margin? We don't need explicit background. But maybe CSS variables.
.org-table { --el-table-border-color: var(--border); --el-table-header-bg-color: var(--surface-2); }
:deep(.el-table) maybe. We can use scoped with `:deep(.el-table__header th)` etc to style with CSS vars.
```
Need not hardcode colors. We can set `color: var(--muted); background: var(--surface-2);` etc.
But Element Plus table styles with scoped: need `:deep(.el-table th.el-table__cell)` etc. Keep minimal.

No need custom `.org-error` maybe use `message` class? We'll create `.org-alert` style. But el-alert uses its own colors. Fine.

Need ensure `<style scoped>` no hardcoded color `#fff`. We won't use. For buttons, Element Plus handles.

Dialog width; maybe `class="org-dialog"` for CSS width if needed.

Let's write.

Need consider `form.parentId` using string value. In `formValid` check `!form.parentId`. In `submitForm` create group `parent_id: Number(form.parentId)`. Good.

`formValid` currently `return false` if name missing; for group create parent missing. Good.

`messageOf` returns fallback. In submit catch, set `error.value = messageOf(cause, '保存组织单元失败，请稍后重试')` and ElMessage.error(error value). But if `ApiError` message is blank, fallback. Good.

Maybe `error` page alert visible after action failure; but if list loaded and error set, template currently `v-if="error"` alert above table. Good. In OrgUnits template, we should render error alert and table even if `error` set? Current `v-if=error`, then `loading`, then empty, then `div v-else` table. If error set after load, `rows.length > 0` so table shows. Good. If list load fails, rows empty, error set, loading false; skeleton no, empty no, table no. So only alert. Good. (same as original).

But original had `v-if=error` then `BaseLoading`; if error set, still BaseLoading not due v-else. Fine.

Our template: `v-if=error alert`, `el-skeleton v-if=loading`, `el-empty v-else-if=rows.length===0`, `el-table v-else`. If load fails, error true then loading false, rows empty, empty `v-else-if` corresponds to skeleton? Need exact:
```
<el-alert v-if=error .../>
<el-alert v-if=activeUsersError .../>
<el-skeleton v-if="loading" .../>
<el-empty v-else-if="rows.length===0" .../>
<el-table v-else .../>
```
If loading false and rows empty and error true, el-empty still renders because its `v-else-if` is attached to skeleton, not error. It will render empty despite error. That differs from spec. We need handle: empty condition should require `!error`. Use:
```
<el-skeleton v-if="loading" .../>
<el-empty v-else-if="rows.length === 0 && !error" .../>
<el-table v-else-if="!error" .../>
```
Then if error true, neither skeleton nor empty nor table. Good.
For activeUsersError, table still shows.

Similarly WorkTypes.

Let's craft OrgUnits template with:
```
<el-alert v-if="error" ... />
<el-alert v-if="activeUsersError" ... />
<el-skeleton v-if="loading" :rows="5" animated />
<el-empty v-else-if="rows.length === 0 && !error" description="暂无组织单元" />
<el-table v-else-if="!error" ... />
```
But if loading false, rows empty, error true -> no empty. Good.

In WorkTypes:
```
<el-alert v-if="!canManage" ... />
<template v-else>
  <el-alert v-if="error" ... />
  <el-skeleton v-if="loading" :rows="6" animated />
  <el-empty v-else-if="items.length === 0 && !error" description="暂无工作类型" />
  <template v-else-if="!error">
    <section v-for ...> tables
  </template>
</template>
```
Here if loading true and error maybe false; skeleton. Good.

But if error set after load and items exist, error alert plus template v-else-if "!error"? Wait the group template condition `v-else-if="!error"` attached to empty. If error true, group not rendered. That means action failure would hide table, not desired. Our `error` set on action failure could hide table. We should not set page error on action failure for WorkTypes; instead only ElMessage.error. For load error, error set and no items; hide table okay. For action error, don't set error. For OrgUnits action error, error set maybe hides? Actually our template `el-table v-else-if="!error"` so action error would hide table too if `error` set. We may want to avoid setting page error on action failures in OrgUnits too; use only ElMessage.error. But existing test "后端报错时显示 message" expects page display. Could assert ElMessage. We can set a separate `actionError`? Hmm.

Maybe better maintain `error` only for initial load errors, not action errors; use ElMessage for action errors. For existing test "后端报错时显示 message", we'll assert body includes ElMessage "名称已存在". That's fine, no page error needed. Spec says submit failure ElMessage.error. So okay. Then template `v-else-if="!error"` table remains if action fails (since error empty). Good.

Thus in submitForm catch for both pages, do NOT set error; just ElMessage.error. However original set error; but migration spec says ElMessage.error. Good.

For OrgUnits, `submitForm` catch: `ElMessage.error(messageOf(cause, '保存组织单元失败，请稍后重试'))` only. `submitAssign` catch similarly. No `error.value =`.
For WorkTypes, `toggleActive`, `remove`, `submitForm` catch: ElMessage.error(message). Don't set error.
But if remove fails, dialog not open; table remains. Good.

Then existing "后端报错" test can check body contains message from ElMessage. Good. Need ElMessage may show in body; our test assert.

For OrgUnits initial `load` catch sets error. `activeUsersError` sets.

For WorkTypes load error sets error. Good.

Need ensure `messageOf` for WorkTypes currently fallback always "加载工作类型失败" even for action errors. Spec says action error maybe `ElMessage.error(错误信息)`. We can define `messageOf(cause: unknown, fallback: string): string` with fallback parameter. Use for load and actions distinct. Existing `messageOf` only accepts cause; we can extend. Tests unaffected. For load: `error.value = messageOf(cause, '加载工作类型失败，请稍后重试')`. For actions: `ElMessage.error(messageOf(cause, '保存工作类型失败，请稍后重试'))` etc. Good.
For OrgUnits `messageOf(cause, fallback)` already.

Now confirm remove:
```
const confirmed = await confirmDanger(`确认删除工作类型 ${item.name}？`);
if (!confirmed) return;
try { await deleteWorkType; ElMessage.success('删除成功'); await load(); } catch { ElMessage.error(messageOf(cause,'删除工作类型失败，请稍后重试')); } finally saving=false
```
Wait if confirmDanger returns false, saving remains false. Good.

For save success:
```
ElMessage.success('保存成功');
formVisible=false;
await load();
```
Maybe load after close. Fine.

Need after `load()` in success, loading may become true causing skeleton briefly. Fine.

Now types: `ElMessage` imported. `ElMessage.success` returns message handler maybe; ignore.

Need not import Component components from element-plus because use global components. But `ElMessage` import is named. Good. No `import type`.

Potential issue: `el-dialog` uses `v-model` boolean; okay. `destroy-on-close` attribute? Use `destroy-on-close`.
In OrgUnits, two dialogs both rendered. Good.

Need maybe `el-form` `@submit.prevent` is not necessary; we can omit. Use button click. In template, `el-form` doesn't produce submit event in our flow. Fine.

Need ensure `el-table` row keys. Org rows ids unique. Good.

WorkTypes category group `row-key` not needed.

Now tests with body and Element Plus plugin.

Let's craft helper functions in tests.

For OrgUnits spec:

```
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { nextTick } from 'vue';
import ElementPlus from 'element-plus';
...
vi.mock... before imports? In Vitest, vi.mock hoisted but we use vi.hoisted for mocks. We'll retain existing pattern:

const mocks = vi.hoisted(() => ({...}));
vi.mock('../../api/org-units', () => ({...}));
vi.mock('../../api/users', () => ({ listUsers: mocks.listUsers }));
import OrgUnitsView...
```
Need maybe `ElementPlus` import before mock? Fine after.

`mountView(pinia)`:
```
function mountView(pinia: ReturnType<typeof createPinia>) {
  return mount(OrgUnitsView, {
    attachTo: document.body,
    global: { plugins: [pinia, ElementPlus] },
  });
}
```
Need use `enableAutoUnmount(afterEach)`.
```
enableAutoUnmount(afterEach);
```
But with attachTo body, auto unmount removes component but may leave body children from teleport? afterEach cleanup:
```
afterEach(() => {
  document.body.innerHTML = '';
  vi.clearAllMocks();
});
```
But `vi.clearAllMocks` in beforeEach too. If afterEach clears, okay. But auto unmount after afterEach? We can avoid autoUnmount and instead in afterEach call `wrapper`? Not possible. Use `enableAutoUnmount(afterEach)` and afterEach cleanup `document.body.innerHTML=''`. The order: imports call `enableAutoUnmount(afterEach)` registers afterEach first? Then our afterEach registers. Vitest runs hooks in FIFO? I think afterEach hooks run in order of registration? Actually `afterEach` added by plugin maybe registered at import; later our afterEach runs after. So cleanup occurs before unmount? Still okay. But if auto unmount after cleanup, `document.body.innerHTML=''` may remove component root before unmount, causing issues? Better not clean entire body until after unmount. Could use manual unmount in each test. Simpler: define `const wrappers: VueWrapper[] = []`; mountView pushes; afterEach loops `wrapper.unmount()` then body innerHTML. That's explicit. Let's do that to avoid order issues.
```
const wrappers: VueWrapper[] = [];
function mountView(...) {
  const wrapper = mount(...);
  wrappers.push(wrapper);
  return wrapper;
}
afterEach(() => {
  wrappers.splice(0).forEach(w => w.unmount());
  document.body.innerHTML = '';
  vi.clearAllMocks();
});
```
No enableAutoUnmount. Good. But afterEach vi.clearAllMocks plus beforeEach. Fine. `VueWrapper` type imported from @vue/test-utils? Yes `type VueWrapper`. Could use `ReturnType<typeof mount>` but VueWrapper generic. Let's import `type VueWrapper`.

Need avoid `vi.clearAllMocks` in afterEach possibly clearing mocks before next beforeEach; okay. But mocks have resolved values set in beforeEach. Good.

Helper functions:

```
function bodyText(): string {
  return document.body.textContent ?? '';
}

function buttonsByText(text: string): HTMLButtonElement[] {
  return Array.from(document.querySelectorAll<HTMLButtonElement>('button')).filter(btn =>
    (btn.textContent ?? '').replace(/\s+/g, '').includes(text.replace(/\s+/g, '')),
  );
}

function buttonByText(text: string, index = 0): HTMLButtonElement | undefined {
  return buttonsByText(text)[index];
}

async function clickButtonText(text: string, index = 0): Promise<void> {
  buttonByText(text, index)?.click();
  await nextTick();
}
```

But for row dropdown trigger, `buttonByText('更多')` works.

No `wrapper` parameter. Fine.

`async function clickDropdownItem(text: string): Promise<void> { const item = Array.from(document.querySelectorAll<HTMLElement>('.el-dropdown-menu__item')).find(el => (el.textContent ?? '').includes(text)); if (!item) throw new Error(...); item.click(); await nextTick(); await flushPromises(); }`

For ElMessage rendering and dialog maybe need `await flushPromises()` after opening dropdown.

`async function setInputValue(selector: string, value: string): Promise<void>`
```
const input = document.body.querySelector<HTMLInputElement>(selector);
if (!input) throw new Error(`未找到 ${selector}`);
const valueSetter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
valueSetter?.call(input, value);
input.dispatchEvent(new Event('input', { bubbles: true }));
input.dispatchEvent(new Event('change', { bubbles: true }));
await nextTick();
await flushPromises();
```

`async function selectOption(triggerSelector: string, optionText: string)`:
```
const trigger = document.body.querySelector<HTMLElement>(triggerSelector);
if (!trigger) throw new Error(...);
trigger.click();
await nextTick();
await flushPromises();
const options = Array.from(document.body.querySelectorAll<HTMLElement>('.el-select-dropdown__item'));
const option = options.find(el => (el.textContent ?? '').includes(optionText));
if (!option) throw new Error(...);
option.click();
await nextTick();
await flushPromises();
```
But there may be multiple select dropdown items from previous? Clean between tests. Good.

For dialog queries, we can use selectors specific:
- org name input: `.org-name-input input`
- org parent select: `.org-parent-select`
- assign user select: `.org-user-select`

We set classes on components:
```
<el-input v-model="form.name" class="org-name-input" placeholder="请输入名称" />
<el-select v-model="form.parentId" class="org-parent-select" ... >
<el-select v-model="selectedUserId" class="org-user-select" ...>
```
Element Plus class on root component, input inside. Good.

Need when dialog opens, `document.body.querySelector('.org-name-input input')` exists. But there are two dialogs? Only one. Fine.

`rowByText`:
```
function rowsByText(text): HTMLElement[] {
  return Array.from(document.body.querySelectorAll<HTMLElement>('.el-table__row')).filter(row => (row.textContent ?? '').includes(text));
}
```
Could use `tr.el-table__row`.

For test "渲染团队与小组树并显示成员":
```
expect(bodyText()).toContain('平台组');
expect(bodyText()).toContain('前端组');
expect(bodyText()).toContain('张三');
expect(document.querySelector('.org-row--child')).not.toBeNull();
```
Good.

Test "创建团队...":
```
await clickButtonText('新建团队');
await nextTick();
await setInputValue('.org-name-input input', '算法组');
await clickButtonText('保存');
await flushPromises();
expect(mockedCreateOrgUnit).toHaveBeenCalledWith({ type:'team', name:'算法组'});
```
Need ensure clicking "保存" awaits nextTick then flush. We can make `clickButtonText` await nextTick only; after submit async, flushPromises. Fine.
Potential timing: we call `clickButtonText('保存')` but the save button may still be outside if dialog open in body. Good.

Test "创建小组...":
```
await clickButtonText('更多', 0); // header dropdown
await nextTick();
await clickDropdownItem('新建小组');
await setInputValue('.org-name-input input', '后端组');
await selectOption('.org-parent-select', '平台组');
await clickButtonText('保存');
await flushPromises();
expect(mockedCreateOrgUnit).toHaveBeenCalledWith({ type:'group', name:'后端组', parent_id:1});
```
But button "更多" first might be header? document order: header first. But there is row "更多" maybe after table. buttonByText('更多')[0] header. Good. However `buttonByText` includes header "更多". row "更多" after. Great.

Need trigger header dropdown may have only new group option. `clickDropdownItem` finds item by text. Good.

Test "分配成员..." :
```
const row = rowsByText('平台组').find(r => r.classList.contains('org-row--root') || true)[0];
const more = row?.querySelector('button'); more?.click();
await nextTick(); await flushPromises();
await clickDropdownItem('分配成员');
await selectOption('.org-user-select', '张三');
await clickButtonText('确定分配');
await flushPromises();
expect(mockedAssignUserToOrgUnit).toHaveBeenCalledWith(1, 10);
```
Need `rowsByText` may find team row (平台组) and group row (前端组). Find first row with text '平台组'. Good. `row.querySelector('button')` picks "更多". Since row only has dropdown button. Good.
After clicking more, dropdown items may include both if menus? only row. Good.
After `clickDropdownItem('分配成员')`, dialog opens. Then `selectOption`. The user option text includes 张三. Good.
`clickButtonText('确定分配')` finds button. Good.

Test "后端报错":
```
mockedCreateOrgUnit.mockRejectedValue(new ApiError(...));
mount...
click 新建团队
set input 重复组
click 保存
flush
expect(bodyText()).toContain('名称已存在')
```
ElMessage may appear; body text includes. Good. Need maybe error alert? we don't set error, but ElMessage body. Fine.

New tests:
```
it('无 user.manage 权限时隐藏新建按钮和操作列', async () => {
  mountView(setupStore(['settings.view']));
  await flushPromises();
  expect(bodyText()).not.toContain('新建团队');
  expect(bodyText()).not.toContain('更多');
  expect(document.querySelector('.el-table__row .el-dropdown')).toBeNull();
});
```
But bodyText may contain "更多" in no? no.

Loading skeleton:
Need mock listOrgUnits pending. But `mockedListOrgUnits` is vi.mocked. Set in test:
```
mockedListOrgUnits.mockReturnValue(new Promise(() => {}));
const wrapper = mountView(...);
expect(document.querySelector('.el-skeleton')).not.toBeNull();
```
Need ensure listUsers mock maybe resolved; no flush. But `loading` true initial. Skeleton rendered in component tree, not teleported. document query works. Good.

"空列表显示空状态": `mockedListOrgUnits.mockResolvedValue({ items: [] });` mount flush; expect body text contains '暂无组织单元'. But listUsers maybe resolved.

"用户列表加载失败显示警告但表格正常": 
```
mockedListUsers.mockRejectedValue(new Error('用户服务不可用'));
mount flush;
expect(bodyText()).toContain('用户服务不可用');
expect(bodyText()).toContain('平台组');
```
Note org units initial from beforeEach returns team+group. The table should render. Good.

Need before each mock listUsers default resolved. Good.

Now WorkTypes spec. Similar helper but with `confirmDanger` mock.

`mountView(permissions: string[] = ['config.admin'])` as existing; returns wrapper, add attachTo. We'll use same wrapper tracking.

Need import `nextTick` and ElementPlus.
Need `mockConfirm` default returned true.

Helpers:
```
function bodyText() ...
function rows() { return Array.from(document.body.querySelectorAll<HTMLElement>('.el-table__row')); }
function rowByText(name): HTMLElement | undefined { return rows().find(row => (row.textContent ?? '').includes(name)); }
function buttonsByText...
async function clickButtonText(text,index=0)
async function clickDropdownItem(text)
async function setInputValue(selector,value)
```
Need selectors classes for WorkTypes dialog:
```
<el-input v-model="form.code" class="code-input" .../>
<el-input v-model="form.category" class="category-input" .../>
<el-input v-model="form.name" class="name-input" .../>
<el-input-number v-model="form.fixedPoints" class="points-input" .../>
<el-input-number v-model="form.defaultDays" class="days-input" .../>
<el-select v-model="form.acceptMode" class="accept-select" ...>
```
The accept select default 'sample' no need to change for new test.

When setting `points-input input` and `days-input input`, need ensure value has decimal 1.5. Our `setInputValue` dispatches `input` then `change`. For el-input-number, `1.5` parsed on change. Good. But defaultDays input has step 0.5 and min 0.5. We set `1.5`.

For select accept mode default sample; no need UI.

WorkTypes tests:
1 `按类别分组渲染 19 项`:
```
const wrapper = mountView();
await flushPromises();
expect(document.body.querySelectorAll('.el-table__row')).toHaveLength(ITEMS.length);
expect(bodyText()).toContain('A 类');
...
```
2 `默认类型无编辑/删除，自定义类型有`:
We need open dropdown for system row and custom row. Let's implement:
```
const systemRow = rowByText('A 类型 1');
systemRow?.querySelector('button')?.click();
await nextTick(); await flushPromises();
let items = Array.from(document.querySelectorAll('.el-dropdown-menu__item')).map(el => el.textContent ?? '');
expect(items.some(t => t.includes('编辑'))).toBe(false);
expect(items.some(t => t.includes('删除'))).toBe(false);
```
But after opening system row, there may be only one dropdown. Good.
Then close? We can click `document.body.click()` maybe to close; or open custom row's button maybe old menu remains, but our query of `.el-dropdown-menu__item` would include old menu. We can first press Escape:
```
document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
await nextTick();
```
Does Element Plus close? maybe. Alternatively after first, choose empty area. Better: After assertions, click `document.body` to close. But body click might close. Then open custom:
```
document.body.click(); await nextTick(); await flushPromises();
```
But after body click, the dropdown might remain due not handled. Could just query menu items after clicking custom and filter by visible? Hmm.

Maybe open custom row first? Need both. Could use separate tests? Existing test one. We can assert row's dropdown trigger maybe there and use `document.body.textContent` after opening both? But both menus not open simultaneously.

Alternative, don't open custom dropdown, assert that custom row's popover content exists in DOM? No, dropdown menu not rendered until open.

We can open system row, check items, close via `systemRow?.querySelector('button')?.click()` (click trigger again toggles? Element Plus click outside or trigger click may toggle). Clicking trigger may close. Then open custom row.

Let's use `trigger.click()` on same row button to close. Element Plus `el-dropdown` trigger click likely toggles visibility on button click outside? Clicking trigger again may close. Let's implement:
```
const systemTrigger = systemRow?.querySelector('button');
systemTrigger?.click(); await ...
// assert
systemTrigger?.click(); await ...
const customRow = rowByText('自定义类型');
customRow?.querySelector('button')?.click(); await ...
// assert includes
```
If trigger click toggles open (or maybe opens again), okay.

But rowByText('A 类型 1') will match first row. There are 7 A type rows, each text includes `A 类型 1`? Row text "A 类型 1" exactly; but row "A 类型 10"? None because ITEMS length 7. Fine. `rowByText('A 类型 1')` might also match "A 类型 1" within "A 类型 1"? no. Good. For custom "自定义类型" unique.

In menu items, system menu has "停用". It doesn't include edit/delete. Good.
Custom menu items include "停用", "编辑", "删除".

Potential issue: `rowByText` for custom row finds row; but custom row is in A category table and has text "自定义类型". Good.

3 "停用默认类型调用 updateWorkType，删除自定义类型二次确认":
- For system row, open dropdown click '停用'. Then assert update with (1,{isActive:false}). Need flush.
- For custom row, open dropdown click '删除'. `mockedConfirm` resolves true. Assert `mockedConfirm` called; `mockedDelete` called with 100.
Need after system dropdown item click, menu maybe closes and update called. Then open custom row. Good.
But `item.isActive` true, toggleActive calls update, then load; mockedUpdate returns workType, mockedList returns ITEMS. After update, `await load()` sets items to ITEMS. Fine.
For custom row still there.

4 "新增工作类型提交参数正确":
- click "新增工作类型" button. Then fill:
```
await setInputValue('.code-input input','custom_2');
await setInputValue('.category-input input','a');
await setInputValue('.name-input input','新增类型');
await setInputValue('.points-input input','9');
await setInputValue('.days-input input','1.5');
await clickButtonText('保存');
await flushPromises();
expect(mockedCreate).toHaveBeenCalledWith({ code:'CUSTOM_2', category:'A', name:'新增类型', fixedPoints:9, defaultDays:1.5, acceptMode:'sample'});
```
Our create code uppercases. Good. Category uppercase.

Potential issue: `el-input` disabled in edit but create not. Good.
When setting native value on el-input, Vue v-model uses `input` event. Good. For el-input-number, setting `1.5` via native input then change. Good.
After fill, submit. The save button might be disabled until nextTick. Our setInputValue awaits nextTick+flush; should be enabled.

5 "ApiError 显示错误状态": mount after list reject; expect body text contains '无权访问工作类型'. Good.
6 "无 config.admin 显示无权限": mountView([]); await flush; expect body text contains '无权限配置工作类型'. Good.

New:
"加载中显示骨架屏": similar; `mockedList.mockReturnValue(new Promise(() => {}))` mount, expect skeleton.
"空列表显示空状态": `mockedList.mockResolvedValue([])`, mount flush, expect '暂无工作类型'.
"删除取消时不调用 deleteWorkType": `mockedConfirm.mockResolvedValue(false)`, mount flush, open custom row dropdown click delete, expect confirm called, delete not called. But `confirmDanger` returns false; our remove returns. Good.
"保存成功后显示成功提示": mount, click new, fill, save. After flush expect body text contains '保存成功'. But perhaps there is ElMessage success. Good.
Need set input values same. Maybe mockedCreate resolved workType with id 101. Good.

Need avoid duplicate tests names? Fine.

Now ensure no hardcoded colors in pages. We'll add style blocks with CSS variables only.

Potential TS errors in template:
- `el-dropdown @command="handleHeaderCommand"` passing method maybe expects `(command: any) => any`. Fine.
- `el-table :row-class-name="rowClassName"` maybe type function. Our function takes object with row typed OrgUnitRow. Element Plus expects any; okay.
- `el-select` v-model is string | ''? `form.parentId` string; `selectedUserId` string. Good.
- `el-table-column` default slots use `#default="{ row }"`. `row` implicit any from Element Plus. That's okay but in functions `rowClassName` not.
- In WorkTypes template, `:data="group.items"` group items typed WorkType[]; row implicit any. Fine.
- `@command="handleCommand($event, row)"`: `$event` type any. `handleCommand` param string|number|object; any okay.
- In `handleCommand` function content:
```
function handleCommand(command: CommandValue, item: WorkType): void {
  if (command === 'toggle') void toggleActive(item);
  else if...
}
```
Define `type CommandValue = string | number | object;`.

Need ensure `el-dropdown-item command="remove" divided` on Element Plus. `divided` boolean attr. Good.
`el-dropdown` trigger: default slot is clickable; we use `<el-button text size="small" type="primary">更多</el-button>`.
`el-button text` deprecated? fine.

Potential issue with `ElMessage` import from element-plus. In test, importing ElementPlus and page importing ElMessage share module. Good.

Now write final files. Need first output JSON meta exactly.

Before final, need maybe mention concerns if any. Should status DONE or DONE_WITH_CONCERNS. We are reasonably confident. But there are potential issues with tests because actual Element Plus behavior in jsdom may be tricky. We can set status DONE_WITH_CONCERNS? Maybe DONE; but if tests fail, review. Because we can't run. Should we mention concerns about test selectors? The meta `concerns` can note `ElMessage`/`el-select` jsdom interaction assumptions. But if status DONE_WITH_CONCERNS okay. The instruction says "不确定就在 concerns 里说明". I'd use DONE_WITH_CONCERNS to reflect that Element Plus dropdown/select in jsdom may be fragile; but we're implementing spec. However final output should not be too negative. The prompt wants status. We'll choose `DONE` maybe if confident. But concerns maybe `ElMessage 渲染断言依赖 Element Plus 将消息挂载到 body` and `el-dropdown/el-select 的 jsdom 交互需要流水线验证`. That's fine. Status `DONE_WITH_CONCERNS`.

Need ensure no file block omitted. Let's produce.

But before final, let's mentally review page code for possible errors.

OrgUnitsView.vue script:

```
<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { ApiError } from '../../api/client';
import { assignUserToOrgUnit, createOrgUnit, listOrgUnits, updateOrgUnit, type CreateOrgUnitInput, type OrgUnit } from '../../api/org-units';
import { listUsers, type User } from '../../api/users';
import { usePermission } from '../../composables/usePermission';

const { hasPermission } = usePermission();
const canManage = computed(() => hasPermission('user.manage'));
...
```
Good.

`form = reactive({ name: '', type: 'team' as 'team' | 'group', parentId: '' });`

`formTitle` etc.

`rows` computed same. `teamOptions`.

`load`: same.

For `loadActiveUsers` loop:
```
const first = await listUsers({ page: 1, pageSize: 100, status: 'active' });
const all = [...first.items];
const totalPages = Math.ceil(first.total / first.pageSize);
for (let page = 2; page <= totalPages; page += 1)...
activeUsers.value = all;
```
Fine. `first.pageSize` is 100. If total 0 maybe totalPages 0. Fine.

`submitForm`: no error set:
```
async function submitForm(): Promise<void> {
  if (!formValid.value || submitting.value) return;
  submitting.value = true;
  try {
    ...
    showOrgForm.value = false;
    ElMessage.success('保存成功');
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause, '保存组织单元失败，请稍后重试'));
  } finally { submitting.value = false; }
}
```
Need maybe close dialog only after success; if load fails, dialog already closed and load sets error. Fine.

`submitAssign` similar success '分配成功'.

`handleHeaderCommand`:
```
type DropdownCommand = string | number | object;
function handleHeaderCommand(command: DropdownCommand): void {
  if (command === 'create-group') openCreateGroup();
}
```
`handleRowCommand(command: DropdownCommand, row: OrgUnitRow): void { if (command==='assign') openAssign(row); else if (command==='rename') openRename(row); }`

`rowClassName`.
`onMounted`.

Template:
`<el-skeleton v-if="loading" :rows="5" animated />` maybe rows property accepts number; good.

`el-table :row-class-name="rowClassName"` and row-key id.
Columns with `min-width`. `el-table-column` `prop` not needed.
In default slot for table columns:
```
<template #default="{ row }">
  <span :class="row.depth > 0 ? 'org-child-name' : 'org-root-name'">{{ row.name }}</span>
</template>
```
Need indent: `:style="{ paddingLeft: `${row.depth * 18}px` }"`. Good. But row is `any` in template, no TS issue.

Action column:
```
<el-table-column v-if="canManage" label="操作" width="130">
  <template #default="{ row }">
    <el-dropdown trigger="click" @command="handleRowCommand($event, row)">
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
```
Good. But `el-button` text type primary maybe style.

Dialogs:
```
<el-dialog v-model="showOrgForm" :title="formTitle" width="420px" destroy-on-close>
  <el-form label-position="top">
    <el-form-item label="名称" required>
      <el-input v-model="form.name" class="org-name-input" placeholder="请输入名称" />
    </el-form-item>
    <el-form-item v-if="formMode === 'create' && form.type === 'group'" label="所属团队" required>
      <el-select v-model="form.parentId" class="org-parent-select" placeholder="请选择团队">
        <el-option v-for="team in teamOptions" :key="team.id" :label="team.name" :value="String(team.id)" />
      </el-select>
    </el-form-item>
  </el-form>
  <template #footer>
    <el-button @click="showOrgForm = false">取消</el-button>
    <el-button type="primary" :disabled="!formValid || submitting" :loading="submitting" @click="submitForm">保存</el-button>
  </template>
</el-dialog>
```
Need `el-select` width full. CSS `.org-parent-select { width: 100%; }` maybe root class. `.el-select` class on root, width 100. Good.

Assign dialog:
```
<el-dialog v-model="showAssign" title="分配成员" width="480px" destroy-on-close>
  <p class="assign-hint">将启用用户归入「{{ assignTarget?.name ?? '' }}」。</p>
  <el-form label-position="top">
    <el-form-item label="选择用户">
      <el-select v-model="selectedUserId" class="org-user-select" placeholder="请选择用户" :disabled="activeUsers.length === 0">
        <el-option v-for="user in activeUsers" :key="user.id" :label="userLabel(user)" :value="String(user.id)" />
      </el-select>
    </el-form-item>
  </el-form>
  <p v-if="activeUsers.length===0" class="field-hint">暂无可分配的启用用户</p>
  <template #footer>...
```
Define `userLabel(user: User): string`:
```
function userLabel(user: User): string {
  return `${user.displayName}（${user.username}）${user.orgUnitName ? `，当前：${user.orgUnitName}` : ''}`;
}
```
Good.

Need `user` in activeUsers typed User[]. Fine.

Style:
```
.org-view {
  display: flex; flex-direction: column; gap: 12px;
  --el-color-primary: var(--accent);
}
.org-head...
.org-subtitle...
.org-head-actions...
.org-table { width: 100%; }
.org-child-name { color: var(--muted); }
.org-root-name { font-weight: 600; }
.org-parent-select, .org-user-select { width: 100%; }
.assign-hint ...
.field-hint ...
```
Need maybe `:deep` for table header colors? Could add:
```
.org-view :deep(.el-table th.el-table__cell) {
  background: var(--surface-2);
  color: var(--muted);
  font-size: 12px;
}
.org-view :deep(.el-table td.el-table__cell) {
  color: var(--fg-2);
}
```
No hardcoded.
For rows: no.
`el-tag` no custom.

Need set `--el-color-primary: var(--accent)` maybe inside section so Element Plus children use CSS var.

Potential issue: no `--el-color-primary` mapping in root; but section sets. Good.

Now WorkTypesView.vue script:

```
<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { usePermission } from '../../composables/usePermission';
import { ApiError } from '../../api/client';
import { confirmDanger } from '../../utils/confirm';
import { createWorkType, deleteWorkType, listWorkTypes, updateWorkType, type WorkType } from '../../api/work-types';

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
```
Potential TS issue: `form` reactive with interface property `fixedPoints: number | undefined`; in openEdit assign `Number(item.fixedPoints)`. Good.

`CATEGORY_LABEL`.
`categories` same as original using items.

`formInvalid`:
```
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
    (editing.value === null && (!form.code.trim() || !form.category.trim()))
  );
});
```
This works. Note if points undefined, first points===undefined true short-circuit; no `!Number.isFinite(undefined)`. Good.

`messageOf(cause, fallback)`:
```
function messageOf(cause: unknown, fallback: string): string {
  if (cause instanceof ApiError) return cause.message || fallback;
  if (cause instanceof Error) return cause.message;
  return fallback;
}
```
Use.

`load`.
`openCreate`, `openEdit`.
`submitForm`:
```
async function submitForm(): Promise<void> {
  if (formInvalid.value || saving.value) return;
  const points = form.fixedPoints ?? 0;
  const days = form.defaultDays ?? 0;
  saving.value = true;
  try {
    if (editing.value) {
      await updateWorkType(editing.value.id, { name: form.name.trim(), fixedPoints: points, defaultDays: days, acceptMode: form.acceptMode });
    } else {
      await createWorkType({ code: form.code.trim().toUpperCase(), category: form.category.trim().toUpperCase(), name: form.name.trim(), fixedPoints: points, defaultDays: days, acceptMode: form.acceptMode });
    }
    formVisible.value = false;
    ElMessage.success('保存成功');
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause, '保存工作类型失败，请稍后重试'));
  } finally { saving.value = false; }
}
```
No problem.

`toggleActive`:
```
async function toggleActive(item: WorkType): Promise<void> {
 if (saving.value) return;
 saving.value=true;
 try {
   await updateWorkType(item.id, { isActive: !item.isActive });
   ElMessage.success(item.isActive ? '已停用' : '已启用');
   await load();
 } catch (cause) { ElMessage.error(messageOf(cause, '更新工作类型失败，请稍后重试')); } finally { saving.value=false; }
}
```
Note if `item.isActive` is undefined, `!undefined` true, but we call update with true? The row likely defined. Fine.

`remove`:
```
const confirmed = await confirmDanger(...);
if (!confirmed) return;
saving = true;
try { await deleteWorkType; ElMessage.success('删除成功'); await load(); }
catch { ElMessage.error(messageOf(cause, '删除工作类型失败，请稍后重试')); }
finally...
```
Good.

`handleCommand`:
```
type DropdownCommand = string | number | object;
function handleCommand(command: DropdownCommand, item: WorkType): void {
  if (command === 'toggle') void toggleActive(item);
  else if (command === 'edit') openEdit(item);
  else if (command === 'remove') void remove(item);
}
```
`void` on async functions. Good.

`onMounted(load)`; but load returns Promise<void>, onMounted expects function returning void maybe okay. `onMounted(load)` where load returns Promise. accept. Existing did same.

Template details:
```
<section class="work-types-view">
  <header ...>
    ...
    <el-button v-if=canManage type=primary size=small @click=openCreate>新增工作类型</el-button>
  </header>

  <el-alert v-if="!canManage" type="error" title="无权限配置工作类型（403）" show-icon :closable="false" />
  <template v-else>
    <el-alert v-if="error" type="error" :title="error" show-icon :closable="false" />
    <el-skeleton v-if="loading" :rows="6" animated />
    <el-empty v-else-if="items.length === 0 && !error" description="暂无工作类型" />
    <template v-else-if="!error">
      <section v-for=group ...>
```
Wait if loading true and error false: skeleton. Good. If loading false and error true and items empty: empty condition false because !error false; group template false; only alert. Good. If loading true? error maybe false.
If loading false, items exist and error true (load error after initial? impossible? initial load sets error and items empty). Group template false. Fine.

For action errors we don't set error, so table remains. Good.

Dialog:
```
<el-dialog v-model="formVisible" :title="editing ? '编辑工作类型' : '新增工作类型'" width="480px" destroy-on-close>
 <el-form label-position="top">
  <el-form-item label="类型编码" required><el-input v-model="form.code" class="code-input" :disabled="editing !== null" /></el-form-item>
 ...
 <el-input-number v-model="form.fixedPoints" class="points-input" :min="0" :step="1" />
 <el-input-number v-model="form.defaultDays" class="days-input" :min="0.5" :step="0.5" />
 <el-select v-model="form.acceptMode" class="accept-select">
   <el-option label="抽检" value="sample" />
   <el-option label="全验" value="full" />
 </el-select>
...
```
For `el-input-number`, binding `undefined` maybe warning? We set undefined initially. Element Plus may accept `number | undefined`? Vue v-model with undefined may warn but okay. Could set `null as number | null`? But type. To avoid initial undefined and warning, define `fixedPoints: 0` and `defaultDays: 0.5`? But formInvalid would be false for blank form, allowing save. Not good. We can set `null` but Element Plus model type can be number | undefined. `undefined` okay. The input min etc. Fine.

Keep undefined.

`handleCommand` in template:
```
@command="handleCommand($event, row)"
```
`row` from slot. Good.

Styles:
```
.work-types-view {
 display:flex; flex-direction:column; gap:12px;
 --el-color-primary: var(--accent);
}
.work-types-head ...
...
.work-type-group ...
.work-type-group h2 ...
.type-code { font-family: var(--font-mono); color: var(--muted); }
.points-input, .days-input, .accept-select { width: 100%; }
```
For `el-input-number` class root width. Good.
`:deep(.el-table th.el-table__cell) {...}` etc.

Now tests.

Let's write OrgUnitsView.spec.ts.

Need import `DOMWrapper`? Not necessarily; we use native DOM. Could use `type VueWrapper` from test utils.

Let's compose OrgUnitsView.spec.ts:

```
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { nextTick } from 'vue';
import ElementPlus from 'element-plus';

const mocks = vi.hoisted(() => ({ ... }));
vi.mock('../../api/org-units', () => ({ ... }));
vi.mock('../../api/users', () => ({ listUsers: mocks.listUsers }));

import OrgUnitsView from './OrgUnitsView.vue';
import { useSessionStore } from '../../stores/session';
import { ApiError } from '../../api/client';
import type { OrgUnit } from '../../api/org-units';
import type { User } from '../../api/users';
```
Need mocks variable before imports? Vitest hoists vi.mock, but `mocks` used in factory. `vi.hoisted` works. After imports, `const mockedListOrgUnits = vi.mocked(mocks.listOrgUnits);` etc. Good.
We should not use `TeleportStub`.

Define `const wrappers: VueWrapper[] = [];`.

`setupStore(permissions)`.
`mountView(pinia)` pushes wrapper.

But `mount` is imported. `VueWrapper` generic maybe `VueWrapper<ComponentPublicInstance>` from test utils? It's exported type. To avoid type complexity, use `const wrappers: ReturnType<typeof mount<any>>[]`? Can't use any. Better import `type VueWrapper` and define `const wrappers: VueWrapper[] = []`. In @vue/test-utils, `VueWrapper` is generic with default maybe any? Let's check: `type VueWrapper<T extends ComponentPublicInstance = ComponentPublicInstance>`. Default maybe ComponentPublicInstance. We can use `VueWrapper[]`. Should compile? Might. If not, use `const wrappers: ReturnType<typeof mount<Record<string, never>>>[]`? Hmm. Simpler avoid storing wrappers in typed array; use `const wrappers: Array<{ unmount(): void }>`? But mount returns wrapper with unmount method. Use:
```
const mounted: Array<{ unmount: () => void }> = [];
function track(wrapper: { unmount: () => void }) { mounted.push(wrapper); }
```
Then afterEach `mounted.splice(0).forEach(w => w.unmount());`. The object from mount has unmount, structurally okay. We'll not need type. Good.
```
function mountView(pinia: ReturnType<typeof createPinia>) {
  const wrapper = mount(...);
  mounted.push(wrapper);
  return wrapper;
}
```
But helpers don't use wrapper except maybe no. Fine.

AfterEach:
```
afterEach(() => {
  mounted.splice(0).forEach((wrapper) => wrapper.unmount());
  document.body.innerHTML = '';
  vi.clearAllMocks();
});
```
But vi.clearAllMocks after each may clear mocks before beforeEach; beforeEach sets default and clearAllMocks? Existing beforeEach starts `vi.clearAllMocks();`. We can keep both. In afterEach maybe not needed. If afterEach clears, then beforeEach clear again. Fine.
Need setting `document.body.innerHTML = ''` may clear body but Vue root element removed; good.

Helper `bodyText` etc.

Native setter:
```
function setNativeValue(selector: string, value: string): Promise<void> {
  const input = document.body.querySelector<HTMLInputElement>(selector);
  if (!input) throw new Error(`未找到输入框 ${selector}`);
  const descriptor = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
  descriptor?.set?.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
  return nextTick().then(() => undefined);
}
```
Maybe promise.

Select option:
```
async function chooseOption(triggerSelector: string, optionText: string): Promise<void> {
  const trigger = document.body.querySelector<HTMLElement>(triggerSelector);
  if (!trigger) throw new Error(`未找到选择触发器 ${triggerSelector}`);
  trigger.click();
  await nextTick();
  await flushPromises();
  const options = Array.from(
    document.body.querySelectorAll<HTMLElement>('.el-select-dropdown__item'),
  );
  const option = options.find((item) => (item.textContent ?? '').includes(optionText));
  if (!option) throw new Error(`未找到下拉选项 ${optionText}`);
  option.click();
  await nextTick();
  await flushPromises();
}
```
Could be high.

clickButtonText:
```
async function clickButtonText(text: string, index = 0): Promise<void> {
  const button = buttonsByText(text)[index];
  if (!button) throw new Error(`未找到按钮 ${text}`);
  button.click();
  await nextTick();
}
```
buttonsByText uses document.body.

`clickDropdownItem`:
```
async function clickDropdownItem(text: string): Promise<void> {
  const items = Array.from(document.body.querySelectorAll<HTMLElement>('.el-dropdown-menu__item'));
  const item = items.find(...);
  if (!item) throw...
  item.click();
  await nextTick();
  await flushPromises();
}
```
Need maybe before clicking dropdown item, `await flushPromises` after opening dropdown. In tests we call `await clickButtonText('更多', 0); await flushPromises(); await clickDropdownItem('新建小组')`. Good.

`tableRows` etc.

Test details.

Let's ensure `buttonByText` uses all buttons in body including teleported dialog buttons. Good.

In first test, after `mountView` and flushPromises, check `document.querySelector('.org-row--child')`. Since table rows are in body root, query okay.

In "用户列表加载失败" assertion for warning text, our `messageOf` returns cause.message from Error; if Error message '用户服务不可用', ElAlert title should render. Good.

Now WorkTypes spec similar. Need handle button "更多" multiple. Header "更多"? No header button is "新增工作类型"; row each has "更多". So `buttonByText('更多',0)` first row. Use row queries.

Functions:
```
function findRowByText(text: string): HTMLElement | undefined {
  return Array.from(document.body.querySelectorAll<HTMLElement>('.el-table__row')).find((row) =>
    (row.textContent ?? '').includes(text),
  );
}
function clickRowMore(row: HTMLElement): Promise<void> {
  const button = row.querySelector<HTMLButtonElement>('button');
  if (!button) throw ...
  button.click();
  return nextTick();
}
```
Then `await flushPromises()`.

For `clickDropdownItem`, must ensure item from open menu. We can use same.

For first test we don't need wrappers. For loading skeleton, no wrapper use.

Potential issue: After `mockedList.mockResolvedValue([])`, mount and flush; `el-empty` in template maybe rendered but `canManage=true`. Good.

`bodyText` in empty list may contain description? El-empty description displayed as text. Good.

Now need ensure `vi.clearAllMocks` in beforeEach not clearing `mockedList.mockResolvedValue` set? It clears calls, not implementations. We then set default. Good.

Potential issue in WorkTypes test `beforeEach` sets mockedConfirm.mockResolvedValue(true); but if `afterEach` clears mocks after each, then beforeEach sets again. Fine.

Now write final. Let's first output JSON.

Need include `files` paths exactly. `needs`: [] maybe. `concerns`: as above. `self_review`: brief.

Let's draft JSON:
```
{"status":"DONE_WITH_CONCERNS","files":["apps/web/src/views/settings/OrgUnitsView.vue","apps/web/src/views/settings/OrgUnitsView.spec.ts","apps/web/src/views/settings/WorkTypesView.vue","apps/web/src/views/settings/WorkTypesView.spec.ts"],"needs":[],"concerns":["Element Plus 的 el-dropdown/el-select/ElMessage 在 jsdom 中依赖 body 挂载；测试改用 attachTo document.body 与 DOM 查询，若流水线环境与本地 jsdom 行为有差异需微调选择器。","未修改 apps/web/package.json，表格/弹窗用 main.ts 已全量注册的 Element Plus 组件。","动作失败仅通过 ElMessage 提示，不再写入页面级 error（避免已加载表格被错误态隐藏），与规格的 ElMessage.error 一致。"],"self_review":"已完成两个页面迁移：不再 import base/form 手写组件；使用 el-table、el-dialog、el-form、el-button、el-dropdown、el-select、el-input、el-input-number、el-tag、el-empty、el-skeleton、el-alert 与 ElMessage；按钮规则、权限隐藏、中文状态、二次确认均按 EP-17 实现。测试保留原有用例名与意图并新增四态/权限用例；无 any、@ts-ignore、v-html；样式无硬编码色值。四文件外零改动。"}
```
Need ensure concern about `apps/web/package.json` maybe not. Good.

Now file blocks. Ensure full content exactly. Let's write carefully.

Let's compose OrgUnitsView.vue.

I need ensure no template compile issues: `<el-form-item v-if="formMode === 'create' && form.type === 'group'"` okay. `el-select` class on component maybe style root width works. `el-dialog` title with computed. Good.

Potential issue: `el-button` text prop? We use content inside default slot. Good.

`el-dropdown` on header: click trigger. The root may not be button? It uses default slot. Good.

Let's write.

After writing, final answer. Ensure no markdown before JSON except maybe none.

Let's craft each file.

OrgUnitsView.spec.ts: Need ensure imports and code no `any`. We may import `type VueWrapper` but use mounted array structural with unmount only. We'll maybe not import type VueWrapper to avoid unused. But we do import mount. Use `const mounted: Array<{ unmount: () => void }> = [];`. The mount wrapper has unmount method, structurally compatible. Good. No `any`.

But `mount(...)` return wrapper with unmount, we store. Fine.

Potential issue: `setActivePinia` and `createPinia` import. Good.

`setupStore` returns pinia and patches. `store.$patch({ user: { ...}, roles: ['boss'], permissions });` Existing roles typed maybe RoleCode[] from shared; using `as`? Existing worked. Here `roles: ['boss']` might type error because `boss` maybe RoleCode? Let's check signature: `useSessionStore` from stores/session has roles: RoleCode[]. RoleCode likely union includes 'boss'. Existing spec had `roles: ['boss']` and likely passed. Good.
We might need import type RoleCode? no.

In `setupStore`, `permissions` string[]. fine.

Now WorkTypes spec: `useSessionStore().$patch({ permissions });` Existing existing test does not include roles; fine.

Potential `workType` helper uses `dodTemplate: []`. Good.

In `mountView`, we create pinia and setActivePinia. Existing test `mountView` doesn't return pinia. Fine.

Now actual file content.

Let's ensure no accidental `BaseButton` import.

Let's write OrgUnitsView.vue fully.



</details>

```json
{"status":"DONE_WITH_CONCERNS","files":["apps/web/src/views/settings/OrgUnitsView.vue","apps/web/src/views/settings/OrgUnitsView.spec.ts","apps/web/src/views/settings/WorkTypesView.vue","apps/web/src/views/settings/WorkTypesView.spec.ts"],"needs":[],"concerns":["Element Plus 的 el-dropdown/el-select/ElMessage 在 jsdom 中依赖 body 挂载；测试改用 attachTo document.body 与 DOM 查询，若流水线环境与本地 jsdom 行为有差异需微调选择器。","未修改 apps/web/package.json，页面直接使用 main.ts 已全量注册的 Element Plus 组件。","动作失败仅通过 ElMessage 提示，不再写入页面级 error，避免已加载表格被错误态隐藏，与规格的 ElMessage.error 一致。"],"self_review":"已完成两个页面迁移：不再 import base/form 手写组件；使用 el-table、el-dialog、el-form、el-button、el-dropdown、el-select、el-input、el-input-number、el-tag、el-empty、el-skeleton、el-alert 与 ElMessage；按钮规则、权限隐藏、中文状态、二次确认均按 EP-17 实现。测试保留原有用例名与意图并新增四态/权限用例；无 any、@ts-ignore、v-html；样式无硬编码色值。四文件外零改动。"}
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

type DropdownCommand = string | number | object;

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

function handleRowCommand(command: DropdownCommand, row: OrgUnitRow): void {
  if (command === 'assign') {
    openAssign(row);
  } else if (command === 'rename') {
    openRename(row);
  }
}

function rowClassName({ row }: { row: OrgUnitRow }): string {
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

async function clickButtonText(text: string, index = 0): Promise<void> {
  const button = buttonsByText(text)[index];
  if (!button) throw new Error(`未找到按钮 ${text}`);
  button.click();
  await nextTick();
}

async function clickDropdownItem(text: string): Promise<void> {
  const items = Array.from(
    document.body.querySelectorAll<HTMLElement>('.el-dropdown-menu__item'),
  );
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
  document.body.innerHTML = '';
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

type DropdownCommand = string | number | object;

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

function handleCommand(command: DropdownCommand, item: WorkType): void {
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

async function clickRowMore(row: HTMLElement): Promise<void> {
  const button = row.querySelector<HTMLButtonElement>('button');
  if (!button) throw new Error('行内未找到更多按钮');
  button.click();
  await nextTick();
  await flushPromises();
}

async function clickDropdownItem(text: string): Promise<void> {
  const items = Array.from(
    document.body.querySelectorAll<HTMLElement>('.el-dropdown-menu__item'),
  );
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
  document.body.innerHTML = '';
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
    let menuItems = Array.from(
      document.body.querySelectorAll<HTMLElement>('.el-dropdown-menu__item'),
    ).map((element) => element.textContent ?? '');
    expect(menuItems.some((text) => text.includes('编辑'))).toBe(false);
    expect(menuItems.some((text) => text.includes('删除'))).toBe(false);

    await clickRowMore(systemRow!);

    const customRow = rowByText('自定义类型');
    await clickRowMore(customRow!);
    menuItems = Array.from(
      document.body.querySelectorAll<HTMLElement>('.el-dropdown-menu__item'),
    ).map((element) => element.textContent ?? '');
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