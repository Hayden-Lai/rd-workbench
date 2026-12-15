# EP-19 第 0 轮 frontend 原始回复（2026-12-16 01:27:03 北京时间）

<details><summary>思考过程</summary>

We need implement EP-19: migration of InitView and AiSettingsView to Element Plus, update specs. We need output only allowed files. Need infer project details. Need be careful tests. We can only write four files.

We need produce JSON meta then file blocks.

We need design based on spec. Need use Element Plus components. Must keep API signatures and existing test case names. Need adjust specs to new components. Need avoid Teleport stub. We can import ElementPlus in spec. But need real teleport? Spec says do not stub Teleport (T-9). For el-dialog content teleports to body; tests should attachTo document.body and query document.body. Need ensure Element Plus is installed? It's in app but specs mock maybe global plugin with ElementPlus imported. Is element-plus dependency present in apps/web? It must be already (main imports element-plus/dist). We can import ElementPlus from 'element-plus'. Need maybe config to avoid warnings. We'll use.

Need think about specs details from existing and new.

We need ensure in new views: no components/base or components/form imports. Use ElMessage from element-plus. Import confirmDanger from utils/confirm. For InitView: confirmDanger. For Ai no confirm.

Need implement with good design. Use CSS variables tokens.

Potential issues:
- `sessionStore.roles.includes('boss')` typed roles RoleCode[]; boss is RoleCode? Need check RoleCode from @rdw/shared. In existing code uses boss. Should remain. We can import type maybe RoleCode not needed. We'll keep same.
- In InitView, baselineRows computed maybe array with label,value. Use ElTable. Need types. We can avoid constructor type issues by defining `interface BaselineRow { label: string; value: string }` and computed.

- ElMessage import works.
- confirmDanger mock: `vi.mock('../../utils/confirm' ...)` or `'@/utils/confirm'`. Since view imports `../../utils/confirm` from views/settings? The view path apps/web/src/views/settings/InitView.vue. Relative to that, utils is `../../utils/confirm`. Spec says vi.mock('@/utils/confirm'). But if view uses relative import, Vitest resolves mock path by module path? vi.mock must match exact resolved id? If spec uses `'@/utils/confirm'` but view imports relative resolving to same file, vitest mock likely hoisted and applies? It may not match relative path. Safer have view import `@/utils/confirm` and spec mock same alias. But alias available in tests? Vite config likely has @ alias. Existing spec uses `vi.mock('../../api/init')` because view imports relative. We can choose `import { confirmDanger } from '@/utils/confirm';` and mock `vi.mock('@/utils/confirm', ...)`. Need ensure alias works in spec. Should be. But spec maybe runs via Vite with alias. Existing specs use relative for API; can use alias maybe. To be safe, view import relative `../../utils/confirm`. Spec mock relative `../../utils/confirm`? Vitest mock should match path as resolved; if same file path resolution relative to spec (in same dir views/settings) also `../../utils/confirm`. So let's use relative import in both. The spec path from `apps/web/src/views/settings/InitView.spec.ts` to utils is `../../utils/confirm`. Good. Do that.

- Need mock confirmDanger. `vi.mock('../../utils/confirm', () => ({ confirmDanger: vi.fn().mockResolvedValue(true), confirmAction: vi.fn().mockResolvedValue(true) }))`. Since only confirmDanger used. Need import `confirmDanger` and use vi.mocked. In beforeEach set default.

- Element Plus `ElMessage` in view uses imports. In tests, ElMessage may render to body; no issue. But maybe need global plugin. If we use full ElementPlus plugin, it registers all components and provides message? It registers global properties? In view we import ElMessage function directly; not requiring plugin. For tests we need mount with ElementPlus plugin for components like `el-button`, `el-table`. Could also import components individually, but global plugin easier. Since main uses ElementPlus, but spec must mount with plugin.

- Testing ElTable, el-dialog might render teleport to body. Spec says attachTo: document.body. There is potential issue when multiple tests mount to body without cleanup. We should use wrapper.unmount after each or attach to a div? The spec says attachTo document.body. We'll make mount return wrapper, unmount each after test maybe not existing. Better use `enableAutoUnmount(afterEach)` from test-utils and `attachTo: document.body` maybe auto-unmount cleans. But using document.body as attach target and auto unmount might remove attached element. We'll include `enableAutoUnmount(afterEach)` in spec? This changes test? It's fine. But must not break existing tests. Or use a `div` appended to body. The spec explicitly says attachTo: document.body. Let's set `attachTo: document.body` in mount for both specs. Not stub teleport. Could have multiple dialogs in body; auto unmount necessary. We can call wrapper.unmount in afterEach? But wrapper variable local. Use `enableAutoUnmount(afterEach)` from '@vue/test-utils'; then mount attachTo body will remove. We should import afterEach, enableAutoUnmount. This is standard. But ensure not overcomplicating. Could attach to a newly created div appended to body, and remove afterEach manually. However spec says attachTo: document.body. We'll use `enableAutoUnmount(afterEach)`.

- Need adapt button by text. el-button renders `<button>` with text and maybe whitespace. `button.text().includes(text)` okay. For icons? no.

- For AiSettings tests: form inputs and select. With Element Plus, el-input renders inner input. All `input` under form. But el-select does not render input? ElSelect renders an input? In Element Plus, select triggers a `<input>`? It has a readonly input maybe. But spec says adapt via `wrapper.findComponent({ name: 'ElSelect' }).vm.$emit('update:modelValue', 'anthropic')` or direct set form.protocol. We can't access form from test except component vm? We can use `wrapper.findComponent(ElSelect)`. We'll need import `ElSelect`? With ElementPlus global plugin registered, finding component by name `ElSelect` should work. But TypeScript? In test, we can import { ElSelect } from 'element-plus'? Probably. To avoid type issues, `wrapper.findComponent({ name: 'ElSelect' })` returns VueWrapper, `vm.$emit`. We can use `wrapper.findComponent({ name: 'ElSelect' }).vm.$emit('update:modelValue', 'anthropic')`. But is that allowed with `any`? `$emit` typed as any in Vue? We can use `(wrapper.findComponent({ name: 'ElSelect' }).vm as unknown as { $emit: (event: string, value: unknown) => void }).$emit(...)`. Avoid `any`, use unknown. But maybe simpler: find select and set value? The spec says "el-select 在 jsdom 中需要特殊处理：直接设置 form.protocol 的值，或使用 wrapper.findComponent({ name: 'ElSelect' }).vm.$emit('update:modelValue', 'anthropic')". We can use emit. Need no any. We can import `ComponentPublicInstance` type? `wrapper.findComponent({ name: 'ElSelect' }).vm` type is `ComponentPublicInstance`; `$emit` is generic and available. Should not trigger no any. So fine.

- But there may be two ElSelect? no. ok.

- For timeoutMs and retries inputs: in view, we'll use `<el-input-number>` maybe. Then test `inputs[3]` etc may be complex because el-input-number contains input with role? The test from old assumes inputs[3], inputs[4]. Spec table expects fill form. We need keep test adjusted. We can use `el-input` type number for timeout and retries to keep simple. Spec says `<el-input-number ...> or <el-input ... type="number" />`. We can use `<el-input v-model="form.timeoutMs" type="number" />` and `<el-input v-model="form.retries" type="number" />`. Then form has exactly five inputs. Tests can set values. Good. But `form.timeoutMs` type string in view. Use el-input type number with string. ok.

- For API key, use `<el-input v-model="form.apiKey" type="password" show-password ...>`. Test needs find input type password. But with show-password, Element Plus may render `input` type password plus a toggle icon button? Still input type password present. Should find. But note `show-password` may render input type text after click; initial password. good.

- After setValue, need trigger? In Vue Test Utils `setValue` on input triggers input event and updates v-model? It should. But spec says after setValue may need trigger. We'll keep setValue and await.

- Need ensure `findAll('input')` order: form includes el-input for name, maybe first input; el-select may render an input too? In Element Plus 2, el-select uses a `div.el-select__wrapper` and an `input`? Actually el-select (new version) has an input element inside for search maybe. So old indices may break. Better adjust tests to find inputs by placeholders or labels. We can set placeholders to make easier. E.g. name input `placeholder="名称"`; baseUrl `placeholder="https://api.example.com"`; apiKey `placeholder="请输入 API Key"`? But we also need editing placeholder `editing?.apiKey ?? ''`. If placeholder for new is maybe? We'll set `:placeholder="editing ? editing.apiKey : '请输入 API Key'"`. But test edit expects placeholder `****abcd`. For new, create test can find by placeholder `请输入名称`, etc. We can set labels. Simplify tests by use `wrapper.find('input[placeholder="名称"]')`, etc. Need ensure forms have placeholders.

But the old test uses `inputs[0]`, etc. Spec says "表单输入：el-input 渲染为 `input` 元素，`setValue` 后需要..." not necessarily preserve indices. We can rewrite tests (same names) to find inputs robustly. Need keep same case names and intent. We'll adjust.

- For finding buttons by text, there may be multiple text "测试连接" in el-button. `buttonByText` okay.

- For switch test: use `await wrapper.find('.el-switch').trigger('click'); await flushPromises();` The class `.el-switch` is root. But maybe with teleport? not. We need checked initial false. The el-switch has input type checkbox hidden perhaps but with `.el-switch` trigger click toggles. We'll assert `mocked.updateRoute`. Could query `.el-switch` and maybe check class `is-checked` after. But spec says "切换后 checked 为 true". We can find the hidden input? Element Plus switch renders `<input class="el-switch__input" type="checkbox">`; we can get its checked property. Use `wrapper.find('.el-switch__input').element as HTMLInputElement`. We'll do that. Before click checked false. After click and flush, check true. Need maybe `await wrapper.find('.el-switch').trigger('click')`; `@change` event on el-switch emits new value. Then view sets `masterEnabled`. Element switch updates DOM. Good.

- For AI spec `mountView()` default providers [provider()]. But for create test set mock listProviders to [] to show empty state. Then click 新增服务商 button (always shown even empty). `buttonByText` should find header button. Then dialog teleported to body, query from document. Since wrapper attaches body, all body includes header and dialog. Need find form within `document.body`. Use `document.body.querySelector('form')` etc maybe. But using wrapper.findAll on wrapper may not include teleported dialog? The wrapper's DOM is attached to body, but teleported content is not in wrapper.find? Actually Vue Test Utils wrapper only includes component's root subtree, teleported content moved to body outside component root. So querying wrapper.find('form') won't find dialog form. Need query `document.body`. The spec says el-dialog content in document.body, mount attachTo body, from document.body query. For form inputs: `const form = document.body.querySelector('form');` then use `form.querySelectorAll('input')`. But we need interact with v-model. Using `document.querySelector` native and setting value + dispatch event may or may not work vue-next? Better use Vue Test Utils `DOMWrapper` on teleported content. We can get teleported dialog via `document.body` and use `new DOMWrapper`? We can import `DOMWrapper` from @vue/test-utils. Or find the dialog through `wrapper.getComponent({ name: 'ElDialog' })`? Teleport component maybe accessible. Another approach: `wrapper.findComponent(ElDialog)` returns the dialog component even if content teleported; then its `wrapper`? We can use `wrapper.findComponent({ name: 'ElDialog' }).find('form')`? The `findComponent` wrapper may contain the teleported content? Maybe DOMWrapper supports. But spec explicitly says query document.body. Could use native DOM and `dispatchEvent(new Event('input', { bubbles: true }))`. For Vue v-model on input, input event with value set works. Need also form submit trigger. We can call `form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))`; Vue @submit handler should invoke. But avoiding no any? fine. Need convert elements. This is a bit low-level but okay.

Alternative: use `const dialog = wrapper.findComponent({ name: 'ElDialog' }); const inputs = dialog.findAll('input');` This is cleaner and stays in VTU. Does `dialog.findAll` include teleported DOM? The component wrapper for ElDialog includes dialog root, maybe the teleport makes children not under root? In VTU, `findComponent` wrapper's `html()` might include teleported? Let's recall: Teleport renders content to target body, not inside component's DOM. Vue test utils wrapper's element for a component is component's root element, which for teleport may be the teleport content in body? Actually Teleport is a component with no root? `findComponent({ name: 'ElDialog' }).wrapperElement`? Might not include teleport. The spec says from document.body, likely because VTU wrapper doesn't include teleport. So use document.body.

We can use `document.body.querySelector` and native events. But for selecting ElSelect and setting v-model, spec suggests use `wrapper.findComponent({ name: 'ElSelect' }).vm.$emit('update:modelValue', 'anthropic')`. This might be more reliable than native. But `wrapper.findComponent({ name: 'ElSelect' })` should find ElSelect component, even if teleported. We can use that for select. For input, we can query input elements from document body and set values. We need await Vue updates.

Potential issue: When dialog open via `formVisible = true`, `await flushPromises()`. Then `document.body.querySelector('.el-dialog')` exists. We'll use for form inputs.

But submit form via native form submission: Form has `@submit.prevent="submitForm"`. In Vue 3, template on form yields listener. Dispatching submit event should call submitForm. We can use `form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))`. This is okay. But we should maybe use `document.body.querySelector('form')` and `form.requestSubmit()` if jsdom supports? `form.dispatchEvent` with submit doesn't trigger browser default but listener receives.

- For edit test: load provider with apiKey `****abcd`, click edit, dialog opens. Need find key input placeholder `****abcd`. In view, `:placeholder="editing ? editing.apiKey : '请输入 API Key'"`. Good. Then submit form. There are baseUrl, name, timeout, retries fields pre-filled. Do we need fill? no. Submit should call updateProvider. But form values have apiKey empty. Good. We need ensure form submit works. Use native form submit. Before that, maybe the input value for apiKey is empty. Find by placeholder? All `input[placeholder="****abcd"]`. But note show-password might generate a visible input and hidden input? Let's examine Element Plus input with show-password: The component renders an `input` element with type password and a suffix icon button that toggles. There is only one input. placeholder set. Good. We can assert its value empty.

- But the view also has `el-input` wrappers that may render input with placeholder. Good.

- For create test: When listProviders returns [] then view displays empty state. Header still has "新增服务商" button. Clicking opens dialog. Fill:
  - name input placeholder maybe "名称"
  - baseUrl placeholder "https://api.example.com"
  - API Key placeholder "请输入 API Key"
  - timeout input placeholder "超时（ms）"? Could use type number.
  - retries placeholder "重试次数"
Need set `timeoutMs` to 15000. If using `el-input type="number"`, input placeholder maybe. We'll set `placeholder="超时（ms）"`.
We need set `protocol` to anthropic. Use ElSelect emit.
Then submit. But we need ensure name input value and baseUrl set with `setValue` and maybe trigger input. Native element `HTMLInputElement.value = '新服务商'` and dispatch Event('input') should update v-model. We can use `Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')?.set`? In jsdom, direct `element.value = ...` works but Vue's v-model reads event. We can simply call `element.value = '新服务商'; element.dispatchEvent(new Event('input', { bubbles: true }))`. Should update. Then `await flushPromises`.
- For timeout and retries, `el-input` with type number v-model string; same.

- But how to query document.body inputs? We'll define helper `inputByPlaceholder(placeholder: string): HTMLElement | null` using `Array.from(document.body.querySelectorAll('input')).find(...)`. Then use setValue and dispatch. For required.

- However in tests, old `buttonByText(wrapper, text)` uses wrapper.findAll button, but dialog buttons teleported not worked. But we don't need click save in dialog; we submit form natively. For header "新增服务商", button is in wrapper (not teleported), so fine. For provider action buttons, table is in wrapper not teleported, fine. For "编辑" etc, table buttons not teleported.

- But for dialog cancel maybe not tested. fine.

- For InitView spec no dialog teleport except ElMessageBox/confirmDanger and ElMessage. We mock confirmDanger. ElMessage renders to body; not in wrapper. For repeated click init idempotent test, they assert `wrapper.text()` contains toast messages. With ElMessage, messages are teleported to body and not in wrapper text, so old assertion `wrapper.text()).toContain('初始化已完成')` will fail. Need adapt tests: assert `ElMessage.success` called? Spec table says assertions still text contains? But with ElMessage not in wrapper. Could use `document.body.textContent`. The spec says "文本包含..." but with ElMessage, the text is in body maybe not wrapper. We need update test to query document.body.textContent. Or mock ElMessage? Spec not explicitly say mock. We can query document.body. Better update assertions to `document.body.textContent` for toast messages. But need ensure ElMessage displayed and after flush. We'll use `expect(document.body.textContent).toContain(...)`. For "初始化已完成" after click, ElMessage appears. For idempotent second, "初始化已执行，无需重复操作". Body text contains. Good.
- But body may retain previous ElMessage; clear? We can maybe clear messages between. `ElMessage.closeAll()`? We can import ElMessage in test perhaps. But not necessary for unique text. However both messages may persist and body text contains both. It's okay. But if we assert `document.body.textContent` contains "初始化已完成", fine. For second maybe contains. Could avoid flaky by calling `document.body.innerHTML = ''`? That would remove mounted app? If attachTo body, wrapper root is inside body; clearing body may break. Better not.

- For InitView button after clicking "开始初始化", the view reloads and status becomes initialized (because default mockedStatus is false but after runInit returns true; load returns mockedStatus again false? Wait `load()` after initialize calls `getInitStatus()` mockedStatus resolves `{ initialized: false }` default. After runInit, it calls `load()`, which returns false again, so UI still shows "开始初始化". But `notify('初始化已完成')` message appears before. For idempotent test, after first click `runInit` resolves `{ initialized: true }`, then load still false. After mocking runInit reject and click button again, `initialize` triggers; mockedRun rejects with ApiError 409, notify info. So test can still click same button because status false. Good.

- For InitView "已初始化时显示基线与恢复默认按钮": we need ensure baseline table renders `el-table`. The text should contain values. Good.

- For non-BOSS: `isBoss` false; we use ElEmpty. Should not show any operation buttons. Our button assertion `buttonByText(wrapper, '开始初始化')` should be undefined. Good.

- For reset test: click 恢复默认 button; we use confirmDanger mock; view calls confirmDanger and awaits. Since `confirmDanger` returns Promise true. After click, need flushPromises. Then mockedReset called and ElMessage success "已恢复默认". Test should assert. `buttonByText` for "恢复默认（生成新版本）" works.

Potential issue: confirmDanger mock imported; need ensure `vi.mocked(confirmDanger)` set in beforeEach. In view imported relative `../../utils/confirm`; spec mocks same path. Good.

- For InitView `el-table` in jsdom has dimensions? It renders table. Should not cause errors. Need use `el-table` with `:data="baselineRows" size="small"`. Maybe in test, ElTable internal width calculation may use `ResizeObserver`, not defined? But Element Plus tests sometimes need polyfill. However many components in jsdom might issue warnings but okay. `el-table` may rely on `ResizeObserver`; if not defined, could fail. But main test setup may have polyfill? Not specified. We can avoid el-table and use `el-descriptions` to avoid ResizeObserver but spec explicitly says use el-table for baseline rows. We should follow spec. Maybe build will run. JSDOM may not support ResizeObserver; but Element Plus components can issue. Could our specs fail? Let's think. `el-table` component might not use ResizeObserver unless `doLayout`. It may use `ResizeObserver` during mount to observe wrapper. If `ResizeObserver` undefined, it might throw. But existing specs likely across project use el-table maybe tests have setup. Since EP other pages had el-table. Should be okay.

- Need maybe import ElementPlus and maybe Element Plus CSS not needed.

Now design InitView.vue.

Pseudo:

```
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { ElMessage, ElSkeleton, ElAlert, ElButton, ElEmpty, ElSteps, ElStep, ElTable, ElTableColumn } from 'element-plus';
import { useSessionStore } from '../../stores/session';
import { ApiError } from '../../api/client';
import { getInitStatus, resetBaseline, runInit, type InitStatus } from '../../api/init';
import { confirmDanger } from '../../utils/confirm';

const sessionStore = useSessionStore();
...
const baselineRows = computed<Array<{ label: string; value: string }>>(() => [
  { label: '基线版本', value: status.value?.baselineVersion ?? '—' },
  ...
]);
```
In template use `el-table :data="baselineRows"`. We can use `el-table-column prop="label" label="字段"` and `prop="value" label="值"`. Good.

Confirm reset:
```
async function reset() {
 if (!isBoss.value || submitting.value) return;
 const confirmed = await confirmDanger('恢复默认将生成新版本基线，确定继续？', { title: '恢复默认' });
 if (!confirmed) return;
 submitting.value = true; ...
}
```
Order: check confirm before set submitting? Spec says reset button loading submitting. We can set submitting after confirm to allow button loading only during API call. But if confirmDanger open and submitting false, user could click again? Probably okay. But spec says initialize and reset start with check. We should check before confirm too. Then after confirmed set submitting true. Good.
Need not set error? Should clear before. We can set error=''.
On conflict info: `ElMessage.info('初始化已执行，无需重复操作')`.
On success: `ElMessage.success('初始化已完成')` etc.
On error: `ElMessage.error(messageOf(cause))`. Should also maybe set error? The button failure previously set `error.value`. But spec says failure toast. Could also set error maybe. For consistent, we can set `error.value` and show alert? But if `error` is set, the four-state logic would show error alert and hide content. The old code set error.value which then caused BaseError (full page) because `BaseError v-else-if="error"`. But with new spec, error state for load error only, not submit errors? The button list says failure toast with ElMessage.error. So we should not set global error on submit failure, just toast. Good.

Load error:
```
error.value = messageOf(cause)
```
Then template shows el-alert error and retry button.

Now for empty state when status is null and isBoss? Spec says defensive. We can show el-empty if `loading false && !error && isBoss && status === null`, but after data branches. We can add `<el-empty v-else-if="isBoss && status === null" description="无初始化状态，请稍后重试或刷新" />`.

Template order:
- header
- `<el-skeleton v-if="loading" :rows="4" animated />`
- `<el-alert v-else-if="error" type="error" :closable="false" :title="error"> <template #default><el-button size="small" @click="load">重试</el-button></template>?`
How to include button inside alert? We can put alert with title and default slot. But `el-alert` with description maybe. Simpler:
```
<el-alert v-else-if="error" type="error" :closable="false" show-icon>
  <template #title>{{ error }}</template>
  <template #default>
    <el-button size="small" @click="load">重试</el-button>
  </template>
</el-alert>
```
Does el-alert have default slot? Yes slot default for description? But if description not set, default maybe not rendered. We can use `description` prop with error and action slot? Actually el-alert has `title` slot and `default` (description) slot. Could set `:title="error"` and default button. But default displays under title maybe. Good. We need match "error alert + retry". We'll use:
```
<el-alert v-else-if="error" type="error" :closable="false" :title="error">
  <el-button size="small" @click="load">重试</el-button>
</el-alert>
```
But `el-alert` default slot likely description; and title prop error. Good.

- `<el-empty v-else-if="!isBoss" description="仅 BOSS 可执行初始化" />`
- `<template v-else-if="isBoss && status"> ...` 
  - status.initialized false card:
```
<section class="init-card">
 <div class="init-card-head"><h2>初始化向导</h2></div>
 <p class="init-desc">...</p>
 <el-steps :active="0" finish-status="success" align-center class="init-steps">
   <el-step title="确认权限" />
   <el-step title="预置数据" />
   <el-step title="生成基线" />
 </el-steps>
 <div class="init-actions">
   <el-button type="primary" :loading="submitting" @click="initialize">开始初始化</el-button>
 </div>
</section>
```
  - else baseline:
```
<section class="init-card">
 <h2>基线信息</h2>
 <el-table :data="baselineRows" size="small" class="init-table">
   <el-table-column prop="label" label="字段" width="120" />
   <el-table-column prop="value" label="值" />
 </el-table>
 <p class="init-desc">...</p>
 <div class="init-actions"><el-button type="danger" :loading="submitting" @click="reset">恢复默认（生成新版本）</el-button></div>
</section>
```
Maybe `type="danger"` for danger. Good.

Need style CSS with tokens. No hardcoded colors. Use classes.

Potential issue with `el-table` height and vars. Need `style` maybe.

Now AiSettingsView.vue.

We need import ElMessage, ElForm etc. But if using full ElementPlus global, in views can use components by Kebab in template but also need script? Since Element Plus is fully registered in main.ts, view scripts don't need import components. But in standards, we can just use template. However to satisfy TS/lint maybe no import needed. But we do need `ElMessage` import. So import only `ElMessage` from 'element-plus'. For components, we can use `el-*`. But note if we import only ElMessage, components used in template are not locally defined. In SFC with script setup, Vue template compiler recognizes global components at runtime, no TS issue. But lint maybe no-undef? Probably no. Existing patterns likely use global. Spec says Element Plus fully registered, page directly write. We can avoid importing components. But for build typecheck, vue-tsc may complain about unknown components? If using script setup and global components, Vue compiler might not complain, but `vue-tsc` with defineOptions? It should recognize global components via `GlobalComponents` if configured. The project has element-plus global types maybe. We can also import components to be safe but not necessary. Yet spec DoD grep for no components/base. Okay.

However, if we import only `ElMessage`, does vue-tsc know `el-dialog`? It may if `element-plus/global.d.ts` included. Since main prepared, likely yes. But to avoid type errors, we can import only ElMessage and rely on global. Existing code maybe uses global components without importing in other pages. We'll not import components in script. But wait for `el-table-column` etc. fine.

Need maybe define `ElMessage` import. Use `ElMessage.success`, etc.

Form state:
- Use `ref(false)` for formVisible.
- form fields as reactive. Keep timeoutMs string, retries string to match el-input type number. Or could use numbers with el-input-number. But easier string. Yet spec says el-input type number or el-input-number. We'll use `el-input type="number"`.

- `form.protocol` type? currently string. Could use `reactive<{ name: string; protocol: string; baseUrl: string; apiKey: string; timeoutMs: string; retries: string }>`.

- `tests`: reactive<Record<string, boolean>> and results reactive<Record<string, string>>.

- `masterEnabled` ref.

- `toggleMaster(next: boolean)` not Event.

- `submitForm` validation: no changes. Need for editing placeholder: `editing ? editing.apiKey : '请输入 API Key'`.
- `openCreate` resets.

- `openEdit(provider)` sets.

- `formatContext`.

Template:

```
<section class="ai-settings">
 <header class="ai-head">...<el-button type="primary" @click="openCreate">新增服务商</el-button></header>
 <el-alert v-if="forbidden" ... />
 <el-skeleton v-else-if="loading" :rows="5" animated />
 <el-alert v-else-if="error && providers.length === 0" ...> <el-button>重试</el-button></el-alert>
 <el-empty v-else-if="providers.length === 0" description="未配置服务商，请先添加" />
 <template v-else>
   <section class="ai-master">
     <div class="ai-master-row">
       <el-switch v-model="masterEnabled" @change="toggleMaster" />
       <span>AI 功能总开关（默认关闭）</span>
     </div>
     <el-alert v-if="error" type="error" :closable="false" :title="error" class="ai-inline-error" />
   </section>
   <section class="provider-section">
     <el-table :data="providers" size="small" class="provider-table">
       <el-table-column prop="name" label="名称" min-width="120" />
       <el-table-column label="状态" width="90">
         <template #default="{ row }">
           <el-tag :type="row.enabled ? 'success' : 'info'" size="small">
             {{ row.enabled ? '已启用' : '未启用' }}
           </el-tag>
         </template>
       </el-table-column>
       <el-table-column label="协议" width="140">
         <template #default="{ row }">{{ row.protocol }}</template>
       </el-table-column>
       <el-table-column prop="baseUrl" label="Base URL" min-width="180" show-overflow-tooltip />
       <el-table-column label="Key" min-width="120">
         <template #default="{ row }">{{ row.apiKey }}</template>
       </el-table-column>
       <el-table-column label="超时" width="100">
         <template #default="{ row }">{{ row.timeoutMs }}ms</template>
       </el-table-column>
       <el-table-column prop="retries" label="重试" width="80" />
       <el-table-column label="操作" width="160">
        <template #default="{ row }">
          <el-button size="small" :disabled="row.apiKey === '****'" @click="toggleProvider(row)">{{ row.enabled ? '停用' : '启用' }}</el-button>
          <el-button size="small" @click="openEdit(row)">编辑</el-button>
        </template>
       </el-table-column>
     </el-table>
     <div v-if="testResults[provider.id]" etc? But testResults per provider, need per row below. Could add expand column. Spec says each row below or table below display. We'll use an extra column or a third section below. The DoD doesn't mandate exact placement. For better UX, use `el-table-column type="expand"` with test result? That would hide results unless expanded. Existing tests just click "测试连接" and expect text in wrapper. But if result in table below by each row, text appears. We'll implement below table:
```
<div v-for="provider in providers" :key="`test-${provider.id}`" v-if="testResults[provider.id]" class="provider-test-row"> {{ provider.name }} · {{ testResults[provider.id] }}</div>
```
But test asserts `wrapper.text()).toContain('成功，耗时 123 ms')`. This works if the text rendering inside wrapper (template). Good. It doesn't need row specific. Similarly hint "未配置 Key，不可启用" we can display below table for each provider with `apiKey === '****'`.
```
<div v-for="provider in providers" :key="`hint-${provider.id}`" v-if="provider.apiKey === '****'" class="provider-hint">...</div>
```
This also test text.

But we also need "测试连接" button in operations. Button disabled? spec says enable when testing false; use `:loading="testing[provider.id] ?? false"`. No `:disabled="testing[provider.id] ?? false"`? The old had disabled. We can add `:disabled="testing[provider.id] === true"`. Use no `?? false` because in Vue template may be ok. We can use `:loading="testing[row.id] ?? false"`. Good.

Scoped slots type: In template `{ row }` is any? Vue compiler may infer any? Could trigger noImplicitAny? TypeScript in Vue templates may not warn for slot props; might be typed as any. But rules say no any. However in template slot destructuring, `row` is inferred from ElTableColumn slot? It could be `any`. To be safe, use `<template #default="scope">` and `scope.row` maybe also any. We can avoid slot destructuring by defining a separate component? Not possible. But this is template not TS? TypeScript type checking of templates may not enforce no-any? ESLint maybe no-explicit-any doesn't check template. Typecheck might not error. Many Vue projects use slot scope without explicit types. Fine.

But we have ESLint `vue/no-unused-vars` maybe. Slot scope `row` is used. Good.

In scripted, no any.

- Models:
```
<section v-if="models.length > 0" class="ai-models">
 <h2>模型</h2>
 <el-table :data="models" size="small">
  <el-table-column prop="modelId" label="模型 ID" />
  <el-table-column label="上下文">
    <template #default="scope">{{ formatContext(scope.row.contextWindow) }}</template>
  </el-table-column>
 </el-table>
</section>
```

- bottom note.

- Dialog:
```
<el-dialog v-model="formVisible" :title="editing ? '编辑服务商' : '新增服务商'" width="480px">
 <el-form label-width="90px" @submit.prevent="submitForm">
  <el-form-item label="名称" required>
    <el-input v-model="form.name" placeholder="请输入名称" />
  </el-form-item>
  <el-form-item label="协议" required>
    <el-select v-model="form.protocol" placeholder="请选择协议">
      <el-option label="openai-compatible" value="openai" />
      <el-option label="anthropic" value="anthropic" />
    </el-select>
  </el-form-item>
  ...
  <el-form-item label="API Key" :required="editing === null">
    <el-input v-model="form.apiKey" type="password" show-password :placeholder="editing ? editing.apiKey : '请输入 API Key'" />
  </el-form-item>
  <el-form-item label="超时（ms）">
    <el-input v-model="form.timeoutMs" type="number" placeholder="超时（ms）" />
  </el-form-item>
  <el-form-item label="重试次数">
    <el-input v-model="form.retries" type="number" placeholder="重试次数" />
  </el-form-item>
  <div class="ai-dialog-actions">
    <el-button @click="formVisible = false">取消</el-button>
    <el-button type="primary" :loading="saving" @click="submitForm">保存</el-button>
  </div>
 </el-form>
</el-dialog>
```
Note `@submit.prevent="submitForm"` on el-form: el-form renders a form element? Element Plus `el-form` component renders `<form>` by default. Should work. But our `@click="submitForm"` on save triggers submit? Yes.

Potential issue: `save` button inside form with `@click="submitForm"` not type submit. We could set native-type? Use `@click="submitForm"`. Fine.

Need ensure form submit in tests by native submit does not double. Good.

- CSS tokens. We can keep styles.

Now specs.

InitView.spec.ts:

- imports:
```
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils';
import ElementPlus from 'element-plus';
import { createPinia, setActivePinia } from 'pinia';
import type { RoleCode } from '@rdw/shared';

vi.mock('../../api/init', ...);
vi.mock('../../utils/confirm', () => ({
  confirmDanger: vi.fn(),
  confirmAction: vi.fn(),
}));

import InitView from './InitView.vue';
import { getInitStatus, resetBaseline, runInit } from '../../api/init';
import { ApiError } from '../../api/client';
import { useSessionStore } from '../../stores/session';
import { confirmDanger } from '../../utils/confirm';

enableAutoUnmount(afterEach);
...
```
Need `vi.mocked(confirmDanger)`.

Mount:
```
function mountView(roles: RoleCode[] = ['boss']) {
  const pinia = createPinia();
  setActivePinia(pinia);
  useSessionStore().$patch({...});
  return mount(InitView, {
    attachTo: document.body,
    global: { plugins: [pinia, ElementPlus] },
  });
}
```
Do we need both pinia as plugin and setActivePinia? The store created via `createPinia` and setActivePinia. But Vue app plugin pinia is same instance? yes. `useSessionStore()` inside component uses active pinia? During setup, without passing pinia maybe uses active. Should work. The existing test had `global: { plugins: [pinia] }`. We'll include.

Button helper unchanged.

BeforeEach:
```
vi.clearAllMocks();
mockedStatus.mockResolvedValue({ initialized: false });
...
vi.mocked(confirmDanger).mockResolvedValue(true);
```

Tests:
- For toast assertions, use `document.body.textContent` maybe after flush. But document.body may have root and Alert. Should we clear messages? ElMessage displays in body. So:
```
expect(document.body.textContent).toContain('初始化已完成');
```
But if previous test messages remain, body text may contain; still ok. But to avoid cross-test contamination, auto unmount removes app and ElMessage perhaps? ElMessage elements persist until duration timeout. Could accumulate. Better in `beforeEach`, call `ElMessage.closeAll()` maybe? We can import `ElMessage` and call after each or before each. But using ElMessage in test is okay. Add `import { ElMessage } from 'element-plus';` and `beforeEach(() => { ElMessage.closeAll(); })`. This will clear DOM messages. Should be safe. However clearing body could remove? ElMessage only its own. Good.
But InitView view imports ElMessage from element-plus; test can import too. Use `ElMessage.closeAll()`. Fine.

- First test:
```
await flushPromises();
expect(wrapper.text()).toContain('开始初始化');
expect(wrapper.text()).toContain('首次上线必须由 BOSS 执行初始化');
expect(wrapper.text()).toContain('19 个工作类型');
```
- Second baseline:
```
expect(wrapper.text()).toContain('v1');
expect(wrapper.text()).toContain('2026-12-01T00:00:00Z');
expect(wrapper.text()).toContain('恢复默认（生成新版本）');
```
- Non-BOSS: `expect(wrapper.text()).toContain('仅 BOSS 可执行初始化'); expect(buttonByText(wrapper, '开始初始化')).toBeUndefined();`
- Idempotent init:
```
const wrapper = mountView();
await flushPromises();
await buttonByText(wrapper, '开始初始化')?.trigger('click');
await flushPromises();
expect(document.body.textContent).toContain('初始化已完成');
mockedRun.mockRejectedValue(new ApiError({...}));
await buttonByText(wrapper, '开始初始化')?.trigger('click');
await flushPromises();
expect(document.body.textContent).toContain('初始化已执行，无需重复操作');
```
- Reset idempotent:
```
mockedStatus.mockResolvedValue({...});
const wrapper = mountView();
await flushPromises();
await buttonByText(wrapper, '恢复默认（生成新版本）')?.trigger('click');
await flushPromises();
expect(mockedReset).toHaveBeenCalled();
expect(document.body.textContent).toContain('已恢复默认');
```
Need maybe wait for confirmDanger promise. `await flushPromises` before click? After click, confirmDanger mock returns Promise.resolve(true). It resolves on flush. Good.

Potential issue with button click on ElButton when loading/submitting false. Good.

AiSettingsView.spec.ts:

- imports `afterEach` and enableAutoUnmount. `import ElementPlus from 'element-plus';`
- `import { ElMessage } from 'element-plus';`? Could clear messages. ElMessage in tests maybe. We can use.
- mock API same.
- no Teleport stub.
- mount attachTo body and plugins [ElementPlus].
- buttonByText remains.

BeforeEach:
```
vi.clearAllMocks();
ElMessage.closeAll();
...
```
Need `vi.mocked` for API.

Default mocks.

Helper maybe:
```
function findInput(placeholder: string): HTMLInputElement {
  const input = Array.from(document.body.querySelectorAll<HTMLInputElement>('input')).find(i => i.placeholder === placeholder);
  if (!input) throw new Error(`未找到 placeholder=${placeholder} 的输入框`);
  return input;
}
function setInputValue(input: HTMLInputElement, value: string) {
  input.value = value;
  input.dispatchEvent(new Event('input', { bubbles: true }));
}
```
But in tests we can use native. Need no any.

For `el-select`:
```
async function setProtocol(wrapper: ReturnType<typeof mountView>, value: string) {
  wrapper.findComponent({ name: 'ElSelect' }).vm.$emit('update:modelValue', value);
  await flushPromises();
}
```
But `ReturnType<typeof mountView>` is `VueWrapper<...>`. fine. We'll use direct.

Test 1 create:
```
mocked.listProviders.mockResolvedValue([]);
const wrapper = mountView();
await flushPromises();
await buttonByText(wrapper, '新增服务商')?.trigger('click');
await flushPromises();

setInputValue(findInput('请输入名称'), '新服务商');
setProtocol(wrapper, 'anthropic');
setInputValue(findInput('https://api.example.com'), 'https://api.example.com');
setInputValue(findInput('请输入 API Key'), 'sk-secret');
setInputValue(findInput('超时（ms）'), '15000');
setInputValue(findInput('重试次数'), '3');
await flushPromises();

const form = document.body.querySelector('form');
expect(form).not.toBeNull();
form?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
await flushPromises();

expect(mocked.createProvider).toHaveBeenCalledWith(expect.objectContaining({...}));
```
Wait ordering: after setting protocol using component emit, we need ensure select component exists. `wrapper.findComponent({ name: 'ElSelect' })` should find. The dialog teleported. `wrapper.findComponent` might search the component tree, including teleported? I think it should. But maybe not due teleport? Component tree includes ElDialog and ElSelect even if teleported; findComponent traverses component tree, not DOM? It traverses tree and can find. Good. But if it doesn't, we could find the select's native input and use `setValue`? ElSelect in Element Plus uses an input. But spec suggests component emit. We'll do.

However importing `ElSelect` name? We'll use `{ name: 'ElSelect' }`. This might match. If not, we could query wrapper.

Alternatively use `await wrapper.findComponent({ name: 'ElSelect' }).vm.$emit('update:modelValue', 'anthropic')`.

Potential issue: FindInput with placeholder `https://api.example.com` might find multiple? No. But the base URL input placeholder exactly that. Good.

Potential issue: setting value and dispatch input on Native HTMLInputElement may not update v-model? Should. Need trigger both input and change? For text inputs, input is enough. For number type maybe input. We'll do input.

Test 2 edit:
```
const wrapper = mountView();
await flushPromises();
await buttonByText(wrapper, '编辑')?.trigger('click');
await flushPromises();
const keyInput = findInput('****abcd');
expect(keyInput.value).toBe('');
await document.body.querySelector('form')?.dispatchEvent(new Event('submit', ...));
await flushPromises();
expect(mocked.updateProvider).toHaveBeenCalledWith('1', expect.not.objectContaining({ apiKey: expect.anything() }));
```
But `findInput('****abcd')` may return the password input? We set placeholder. But there is also maybe a new API key input with placeholder? only one with that placeholder. Good.

But the `form` submit might not work because values have name and baseUrl prefilled, okay. `submitForm` calls updateProvider. Need ensure `editing.value` is set. It is. The payload excludes apiKey because `form.apiKey` empty. Good.

Test 3 pre-set models:
```
mocked.listProviders.mockResolvedValue([provider({ apiKey: '****' })]);
mocked.listModels.mockResolvedValue(presetModels());
const wrapper = mountView();
await flushPromises();
expect(wrapper.text()).toContain('deepseek-flash');
...
expect(wrapper.text()).toContain('未配置 Key，不可启用');
const enable = buttonByText(wrapper, '启用');
expect(enable?.attributes('disabled')).toBeDefined();
```
ButtonByText searches wrapper.findAll('button'), includes table button. Good.
But note the table may render as HTML table; button disabled attr. fine.

Test success:
```
await buttonByText(wrapper, '测试连接')?.trigger('click');
await flushPromises();
expect(mocked.testProvider).toHaveBeenCalledWith('1');
expect(wrapper.text()).toContain('成功，耗时 123 ms');
```
But test results are rendered below table within wrapper, not teleported. Good.

Test failure analogous.

Test switch:
```
const wrapper = mountView();
await flushPromises();
const switchRoot = wrapper.find('.el-switch');
const switchInput = wrapper.find<HTMLInputElement>('.el-switch__input');
expect(switchInput.element.checked).toBe(false);
await switchRoot.trigger('click');
await flushPromises();
expect(mocked.updateRoute).toHaveBeenCalledWith('suggestions', true);
expect(switchInput.element.checked).toBe(true);
```
Potential issue: `wrapper.find<HTMLInputElement>('.el-switch__input')` there may be multiple if Element Plus renders two? probably one. `switchRoot.trigger('click')` may click but because switch input is `display:none`, root click toggles. Good.
Could use `await wrapper.find('.el-switch').trigger('click');` good.

Need maybe update `buttonByText` to include `.trim()`? Existing used `.text().trim() === text`; for el-button text maybe includes spaces. We'll keep as old. But on el-button there may be spaces? Probably no. However buttonByText in old AI spec used `.text().trim() === text`, Init not. We can keep consistent.

Need ensure tests have no stub Teleport. Good.

Potential issue with ElementPlus plugin and Vue warnings. `ElementPlus` import full might cause `ResizeObserver` issue. But likely okay.

Potential issue with `enableAutoUnmount(afterEach)` and `attachTo: document.body`: when unmount, VTU will remove the component DOM. But `document.body` also contains Element Plus teleported content; auto unmount from attachTo body may remove only wrapper root not teleports? VTU's auto unmount calls wrapper.unmount which triggers component unmount and Teleport content removal. Good.

Potential issue: `ElMessage.closeAll()` maybe unavailable? It is a function. Good.

Now consider build/lint/typecheck. We must ensure no `any`, no `@ts-ignore`. In views, no any.

In specs, no any. But `findInput` uses `Array.from(document.body.querySelectorAll<HTMLInputElement>('input'))` okay. `HTMLInputElement` not any. `expect.anything()` okay. `wrapper.findComponent({ name: 'ElSelect' }).vm.$emit` may type issues? `vm` is `ComponentPublicInstance` with `$emit` generic and emits object? It might be `ComponentPublicInstance<...>`. `$emit` available. Should compile. If not, we can call `wrapper.findComponent({ name: 'ElSelect' }).vm.$emit('update:modelValue', 'anthropic' as never)`? No. Actually `$emit` signature `(event: string, ...args: any[]) => void`? Could be any? It's library. It may not be issue. If typecheck complains that `$emit` expects specific events, maybe we can use `wrapper.findComponent({ name: 'ElSelect' }).vm.$emit('update:modelValue', 'anthropic')`. Since `ComponentPublicInstance` generic is `any`? It has `$emit: (event: string, ...args: any[]) => void` but that's any? The type in Vue may be `(event: string, ...args: unknown[]) => void`. Should be okay.
For `switchInput = wrapper.find<HTMLInputElement>('.el-switch__input')` generic syntax? Vue Test Utils `wrapper.find<T extends Element>(selector)` returns DOMWrapper<T>. yes.
Potential issue with `HTMLInputElement` found but maybe null? `find` throws if none. good.

In InitView spec, `buttonByText` return type maybe DOMWrapper<Element>. `trigger` okay. `buttonByText(...)?.trigger` optional. okay.

Need import `ApiError` from '../../api/client' and value? It's class, runtime. We already did. Good.

Now need ensure API mock paths match. For spec:
- `vi.mock('../../api/init', () => ({ getInitStatus: vi.fn(), runInit: vi.fn(), resetBaseline: vi.fn() }));`
- Then import.
- For confirm, `vi.mock('../../utils/confirm', () => ({ confirmDanger: vi.fn(), confirmAction: vi.fn() }));`

For AI spec:
- `vi.mock('../../api/ai', () => ({ listProviders: vi.fn(), createProvider: vi.fn(), updateProvider: vi.fn(), testProvider: vi.fn(), listModels: vi.fn(), listRoutes: vi.fn(), updateRoute: vi.fn() }));`
Then import types from '../../api/ai'. Good.

Now need think about view code details and TypeScript.

InitView:
- `const baselineRows = computed(() => [{ label: '基线版本', value: status.value?.baselineVersion ?? '—' }, ...])`
- `status` ref maybe null. Template `v-else-if="isBoss && status"`.
- In `initialize`:
```
async function initialize(): Promise<void> {
  if (!isBoss.value || submitting.value) return;
  submitting.value = true;
  try {
    await runInit();
    ElMessage.success('初始化已完成');
    await load();
  } catch (cause) {
    if (isAlreadyInitialized(cause)) {
      ElMessage.info('初始化已执行，无需重复操作');
      await load();
    } else {
      ElMessage.error(messageOf(cause));
    }
  } finally {
    submitting.value = false;
  }
}
```
No `error.value=''`. Good. But if load in catch fails? It doesn't catch inside; load handles errors. Good.

- `reset`:
```
async function reset(): Promise<void> {
  if (!isBoss.value || submitting.value) return;
  const confirmed = await confirmDanger('恢复默认将生成新版本基线，确定继续？', { title: '恢复默认' });
  if (!confirmed) return;
  submitting.value = true;
  try { await resetBaseline(); ElMessage.success('已恢复默认'); await load(); } catch ...
}
```
Potential issue: `submitting.value` set false after load. Good. But during confirm, submitting remains false so user could click again; not critical but spec says submitting true two buttons disabled. Once confirmed returns true we set. The confirm dialog temporarily. Good.

- In `load`, sets loading. okay.

AI view:
- `load`: as before. But when listProviders 403 sets forbidden true and loading false return. good.
- For update route after `toggleMaster`, no error global? We set `error.value = messageOf(cause)`. But if providers > 0, it will show inline error. Good. But if success, `error.value` maybe still old? We don't clear. Should clear on success? Existing code didn't clear. Could keep. Maybe better `error.value = ''` on success. But not in spec. We can keep original but we need not alter behavior. The old code did not clear. Fine.
- For provider toggle success, no notify. We load. good.
- For form submit: `notify('已保存')` -> ElMessage.success.
- `form.apiKey` in edit placeholder. Good.
- `toggleProvider` as old; if apiKey **** return. On failure, set `error.value`; ElMessage.error? Spec button list says failure toast for enable/stop. Existing code only set `error.value`, no toast. The spec says failure `ElMessage.error(messageOf(cause))`? In button list for 启用/停用: "失败提示 | ElMessage.error(messageOf(cause))". We need add ElMessage.error. But old code didn't. We should follow spec. Update `toggleProvider` to ElMessage.error. Also maybe set error. But inline error maybe. We can both ElMessage.error and error.value? To prevent duplicate, maybe only ElMessage.error. But spec says row inline? It says "行内错误 (`error !== ''` 时)" for total switch. For `toggleProvider` failure button list says ElMessage.error. Use ElMessage.error. We can set `error.value = messageOf(cause)` maybe then inline error too. But spec doesn't forbid. Might create duplicate. Better just `ElMessage.error`. But old behavior had inline. The DoD says state display success/failure via ElMessage. We'll use ElMessage.error. Could also set `error.value` for persistence. Hmm. Let's follow existing behavior plus toast? The old set `error.value`; spec demands ElMessage.error. We can set both. But if both, UI shows inline and toast; acceptable. But when `providers.length` > 0, inline error appears. The test doesn't assert. I'll implement:
```
} catch (cause) {
  const message = messageOf(cause);
  error.value = message;
  ElMessage.error(message);
}
```
But for `load` errors, no toast (only alert). okay.

- `runTest`: failure uses result.message; if API call throws, `messageOf(cause)` and `ElMessage.error`? Spec says test failure line shows "失败：..."; no toast. Keep as line.

- `updateRoute` failure in toggleMaster: `error.value = messageOf(cause);` and maybe ElMessage.error. Spec button list for total switch? Not explicit; "取消失败回滚并显示错误". Use inline error. Maybe not toast. But could add ElMessage.error. To keep simple, inline. We can also ElMessage.error for consistency. But not necessary. We'll keep inline only, but spec button list for AI total switch? It lists no explicit failure for AI total switch? It says using el-switch. The button list omitted AI total switch. So inline only is okay.

- `configured` computed.

Need ensure no BaseModal/BaseToast etc imports.

Potential issue with `testing[provider.id] ?? false` in template. Maybe `testing[provider.id]` type boolean; `?? false` okay.

Now let's think about Element Plus `el-alert` with default slot. It may render button in alert; in tests, wrapper.text of error alert includes retry. okay.

Potential issue with `el-empty description="未配置服务商，请先添加"` text. Good.

Potential issue with `el-table` `row` slot scope types. We can avoid using `scope.row` in template by using `prop` for simple columns. For status and actions we need scoped. It's fine.

Potential issue in AI table: `provider.apiKey` column direct displays masked key. We use `prop="apiKey"` perhaps no slot. That's fine.
- For status column, `el-tag`. We can use scoped slot `#default="{ row }"`. Good.
- Protocol column maybe prop.
- Base URL column with show-overflow-tooltip.
- Timeout column with slot.
- Actions with slot.

Potential issue with `el-table` rendering action text "测试连接" button. Good.

Potential issue with duplicate button text "编辑" if table and dialog? only one. Good.

Potential issue with `formVisible` dialog and attachTo body causing wrapper text maybe contains dialog? Not needed.

Now styles. We can use CSS variables. Need no hardcoded color. Use `var(--bg)`, `var(--surface)`, `var(--border)`, etc. We can retain existing styles but adjust to Element Plus. For tables maybe need margin.
For InitView:
```
.init-view { display:flex; flex-direction:column; gap:12px; }
.init-head h1 { ... }
.init-card { padding:16px; border:1px solid var(--border); border-radius:var(--r-lg); background:var(--surface); display:flex; flex-direction:column; gap:12px; }
.init-steps { margin-top:8px; }
.init-actions { display:flex; justify-content:flex-end; }
...
```
Avoid hardcoded.
For AI:
Similar. `provider-table` margin maybe. But use variables.

Need ensure `--r-lg` etc present in tokens. yes.

Now let's consider test type issue with `expect.not.objectContaining({ apiKey: expect.anything() })`. In Vitest, `expect.not.objectContaining` maybe valid? Existing test used `expect.not.objectContaining({ apiKey: expect.anything() })`. We'll keep. It compiled before.

Now one concern: Import `ElementPlus` from 'element-plus' in spec may be heavy but okay. It may not be installed? It is. Might produce CSS? no. Could also use `import ElementPlus from 'element-plus';`. Good.

Now potential issue with `enableAutoUnmount(afterEach)` imported from @vue/test-utils. Does version support? Vitest 3, @vue/test-utils likely 2.4.6 supports. good.

Now potential issue with `ElMessage.closeAll()` in AI spec where ElMessage is imported from element-plus. Fine.

Now let's craft final output.

But before final, we should consider if we need `defineOptions`? No.

Let's outline final file content.

### InitView.vue final

Need import maybe `computed, onMounted, ref` from vue. Use `ElMessage`. Use `ElMessage` only. Components in template global.

Potential problem: `ElMessage` import runtime side effect? okay.

Script:
```
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { useSessionStore } from '../../stores/session';
import { ApiError } from '../../api/client';
import {
  getInitStatus,
  resetBaseline,
  runInit,
  type InitStatus,
} from '../../api/init';
import { confirmDanger } from '../../utils/confirm';

interface BaselineRow {
  label: string;
  value: string;
}

const sessionStore = useSessionStore();
...
const baselineRows = computed<BaselineRow[]>(() => [
  { label: '基线版本', value: status.value?.baselineVersion ?? '—' },
  { label: '初始化时间', value: status.value?.initializedAt ?? '—' },
  { label: '初始化人', value: status.value?.initializedBy ?? '—' },
]);
```
Then functions.

Template.

Styles.

### InitView.spec.ts final

Need import afterEach includes `enableAutoUnmount`. Let's draft.

```
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils';
import { ElMessage } from 'element-plus';
import ElementPlus from 'element-plus';
import { createPinia, setActivePinia } from 'pinia';
import type { RoleCode } from '@rdw/shared';

vi.mock('../../api/init', () => ({...}));
vi.mock('../../utils/confirm', () => ({
  confirmDanger: vi.fn(),
  confirmAction: vi.fn(),
}));

import ...
import { confirmDanger } from '../../utils/confirm';

enableAutoUnmount(afterEach);
...
```
`ElMessage` and `ElementPlus` both imported from 'element-plus' in separate lines okay.

Mount:
```
function mountView(roles: RoleCode[] = ['boss']) {
  const pinia = createPinia();
  setActivePinia(pinia);
  useSessionStore().$patch({...});
  return mount(InitView, {
    attachTo: document.body,
    global: { plugins: [pinia, ElementPlus] },
  });
}
```

BeforeEach includes confirm.

### AiSettingsView.vue final

Script:
```
<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { ApiError } from '../../api/client';
...
```
No components imports.

Form:
```
const form = reactive({
  name: '',
  protocol: 'openai',
  baseUrl: '',
  apiKey: '',
  timeoutMs: '30000',
  retries: '2',
});
```
protocol type string.

`toggleMaster(next: boolean)`.

`openCreate`.
...
`runTest`.

Template.

Styles.

### AiSettingsView.spec.ts final

Let's draft carefully.

```
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils';
import ElementPlus from 'element-plus';
import { ElMessage } from 'element-plus';
...
```
Mock.

Helpers:
```
function setInputValue(input: HTMLInputElement, value: string): void {
  input.value = value;
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

function findInput(placeholder: string): HTMLInputElement {
  const input = Array.from(
    document.body.querySelectorAll<HTMLInputElement>('input'),
  ).find((item) => item.placeholder === placeholder);
  if (!input) {
    throw new Error(`未找到 placeholder 为 ${placeholder} 的输入框`);
  }
  return input;
}

async function submitDialogForm(): Promise<void> {
  const form = document.body.querySelector('form');
  if (!form) {
    throw new Error('未找到对话框表单');
  }
  form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  await flushPromises();
}
```
But `new Event('submit')` not cancelable maybe okay. Include cancelable true.

`setProtocol`:
```
function setProtocol(wrapper: ReturnType<typeof mountView>, value: string): void {
  wrapper.findComponent({ name: 'ElSelect' }).vm.$emit('update:modelValue', value);
}
```
But mountView returns `VueWrapper<InstanceType<typeof AiSettingsView>>`? `ReturnType<typeof mountView>` is `VueWrapper<...>`; okay.

However `findComponent({ name: 'ElSelect' })` may find multiple if there are hidden selects? In dialog one. Good.

Test 1:
```
it('创建服务商提交正确字段', async () => {
  mocked.listProviders.mockResolvedValue([]);
  const wrapper = mountView();
  await flushPromises();
  await buttonByText(wrapper, '新增服务商')?.trigger('click');
  await flushPromises();

  setInputValue(findInput('请输入名称'), '新服务商');
  setProtocol(wrapper, 'anthropic');
  setInputValue(findInput('https://api.example.com'), 'https://api.example.com');
  setInputValue(findInput('请输入 API Key'), 'sk-secret');
  setInputValue(findInput('超时（ms）'), '15000');
  setInputValue(findInput('重试次数'), '3');
  await flushPromises();
  await submitDialogForm();

  expect(mocked.createProvider).toHaveBeenCalledWith(
    expect.objectContaining({ ... }),
  );
});
```
Potential issue: The placeholder for Base URL is 'https://api.example.com' but view placeholder might be `请输入 Base URL`. Better use a different placeholder and update test accordingly. Let's set Base URL placeholder `请输入 Base URL` in view, and in test find that. The old test doesn't specify placeholder. Use user-friendly.

Update view: baseUrl placeholder "请输入 Base URL".
Test findInput('请输入 Base URL').

Name placeholder "请输入名称". API Key placeholder. Timeout placeholder "超时（ms）". Retries "重试次数".

For protocol, setProtocol.

Test 2:
```
const wrapper = mountView();
await flushPromises();
await buttonByText(wrapper, '编辑')?.trigger('click');
await flushPromises();
const keyInput = findInput('****abcd');
expect(keyInput.value).toBe('');
await submitDialogForm();
expect(mocked.updateProvider).toHaveBeenCalledWith(
  '1',
  expect.not.objectContaining({ apiKey: expect.anything() }),
);
```
But `submitDialogForm` dispatches form submit. It needs form values: name, baseUrl prefilled; API key empty. Good.

Should we fill any? no.

Test 3, test button, switch. For switch:
```
await wrapper.find('.el-switch').trigger('click');
await flushPromises();
const switchInput = wrapper.find<HTMLInputElement>('.el-switch__input');
expect(mocked.updateRoute).toHaveBeenCalledWith('suggestions', true);
expect(switchInput.element.checked).toBe(true);
```
Need maybe query initial before click:
```
expect(wrapper.find<HTMLInputElement>('.el-switch__input').element.checked).toBe(false);
```
But after click, same wrapper find should reflect updated DOM. Use `switchInput` before and after? If we get before element reference, after click maybe same DOM element updated. fine.
Could do:
```
const switchInput = wrapper.find<HTMLInputElement>('.el-switch__input');
expect(switchInput.element.checked).toBe(false);
await wrapper.find('.el-switch').trigger('click');
await flushPromises();
expect(mocked.updateRoute).toHaveBeenCalledWith('suggestions', true);
expect(switchInput.element.checked).toBe(true);
```
Does `switchInput.element` reference update? The element object is the same DOM node, its `checked` property changes. good.

Ensure `wrapper.find('.el-switch')` exists and click toggles. Good.

Now possible issue with `ElMessage.closeAll()` in beforeEach and afterEach with `document.body` attach. Fine.

Now let's think if there are hidden issues with Element Plus `ElMessage` being used in view but not in component import? No.

Potential issue with `el-table` in `InitView` using `:data="baselineRows"` and `el-table-column` with `prop="label"` etc. In tests, `wrapper.text()` includes row values. Good.

Potential issue with `el-steps` `finish-status="success"` maybe attributes requires kebab. We write `finish-status`. Good.

Potential issue with `el-alert` default slot and title prop causing button text. In test "InitView error" not tested.

Now think about DoD grep no `BaseToast` etc. We won't import.

Now need ensure we don't import from `@rdw/shared` in views? no.

Now need not read `.env`.

Now the output format: JSON first. Then four file blocks.

We must ensure no extra explanation outside format. We'll output JSON then blocks.

Before final, let's revisit whether we need to use `ElMessage` in tests. Possibly importing `ElMessage` from element-plus in test could create issue because component-specific style? no.

Potential issue with `enableAutoUnmount(afterEach)` and `attachTo: document.body`. Could there be an error if `document.body` already has an `id`? no.

Potential issue with `wrapper.findComponent({ name: 'ElSelect' })` when ElementPlus plugin is registered: component name may be `ElSelect`. In Element Plus, `ElSelect` name is indeed `ElSelect`. Good.
Potential issue with `vm.$emit` on `ElSelect` maybe not update `form.protocol` immediately because the component's `modelValue` prop bound to `form.protocol`. `$emit('update:modelValue', value)` should trigger. Good.

Potential issue with setting input value via native setter: Vue v-model listens to `input` event. In Vue 3, for text input, it listens `input`. Good.
Potential issue with `el-input` type number v-model uses `input` too but with `type="number"` it's still text input. Setting value and dispatching `input` triggers. The model value is string; payload `Number(form.timeoutMs)`. good.

Potential issue with `form.dispatchEvent(new Event('submit'))`: in jsdom, event bubbles and cancelable. The form `@submit.prevent` listener is on the `<form>` element? `el-form` root is `<form>`. When we dispatch event directly, listener should fire. Good. But Vue may use `addEventListener`, so yes.

Potential issue: The dialog form is in Teleport; does the `onSubmit` event bubble to component? listener is directly on form element, so yes.

Now think about `testResults` and `configured` in view. `configured` computed on providers. Good.

Now potential issue with `toggleProvider`: if `provider.apiKey === '****'`, return. We still render button disabled. On successful toggle, call `await load()`. `load()` resets loading true and error etc; it calls listProviders. Mock returns provider maybe unchanged. Good.

Now potential issue with `load()` in AI view on form save: after createProvider, call load. `listProviders` mock for create test maybe returns [] (since first test set []), but after create it still returns [] because listProviders mock resolved value []. The view will show empty. Not relevant. createProvider called. Good.

Now potential issue with `mocked.updateProvider.mockResolvedValue(provider())` and edit test. It returns provider; load calls listProviders default [provider()]. Fine.

Now consider TypeScript in view `form.protocol` options. In `openCreate`, set `'openai'`. Fine.
`el-select v-model="form.protocol"` with string. `el-option` values string. Good.

Now potential issue with `form.apiKey` in `submitForm`: payload object with conditional spread and duplicate spread:
```
const payload = {
  name: ...,
  protocol: form.protocol,
  baseUrl: ...,
  timeoutMs: Number(form.timeoutMs),
  retries: Number(form.retries),
  ...(!editing.value && form.apiKey ? { apiKey: form.apiKey } : {}),
  ...(editing.value && form.apiKey ? { apiKey: form.apiKey } : {}),
};
```
This is fine but maybe linter complains about no-unnecessary-condition? not. We could simplify:
```
...(form.apiKey ? { apiKey: form.apiKey } : {}),
```
But old code had duplicate; no need. Wait logic: new provider apiKey required, edit optional. If edit and form.apiKey empty, no apiKey. If new and apiKey present, include. If edit and apiKey filled, include. So `...(form.apiKey ? { apiKey: form.apiKey } : {})` exactly. We'll simplify to one spread. This does not change behavior. Good.
Need ensure TypeScript inferred payload type includes apiKey optional. ApiProviderInput accepts apiKey?: string. Fine.

Now potential issue with `form.protocol` string vs AiProviderInput protocol string; fine.

Now final check: In AI view with `ElMessage.error(messageOf(cause))` in `toggleProvider` and `error.value = message`. Good.

Now maybe need in `submitForm` use `ElMessage.error(messageOf(cause))` and not set global error. The old set `error.value`. Spec says toast. Do we set `error.value` too? Could but not needed. We'll maybe set `ElMessage.error` only. But if inline error needed for header, no. For consistency with old, maybe set both. But if set global error, after failed save form remains open and alert might appear behind dialog or after close, possibly not. The spec says failure toast. We'll only ElMessage.error. But old code set `error.value`; changing might be fine. To minimize differences? The DoD says API calls same, not state details. Let's use ElMessage.error only. If form submit fails, user sees toast. Good.
In `toggleProvider` maybe also only ElMessage.error. But old set error inline. We can set both. Hmm. What does spec say in interaction details for `toggleProvider`: "成功后 load()" and button list failure ElMessage.error. It doesn't mention inline error. So we can ElMessage.error only. But if we keep `error.value` too, no harm. Let's keep both for toggleProvider? Actually `error.value` persists and shows inline alert above content, which is okay. But if user closes? It remains until next load. Old behavior did that. Good.
For `submitForm`, old set error.value. But if we set global error, because `providers.length` may be >0, the inline error will appear behind dialog maybe after they close. Not terrible. But spec didn't mention. Could set error.value and ElMessage.error. I think okay. But not necessary. To keep closer to old, set both. However in old `submitForm` on failure, did not call BaseToast; it set `error.value`, which could show full page error if providers empty? Wait old AI template: 
- if `error && providers.length === 0` shows BaseError full page.
- else if template v-else with providers etc, shows `<p v-if="error" class="ai-error">` inline.
So after failed create with providers empty, error.value would cause full-page error and hide dialog? Actually formVisible still true, but the template v-else condition for error and providers empty would show BaseError instead of content. But dialog still open on top maybe. This is a bit weird. The new spec explicitly says failure toast, so maybe we move to toast and not set global? The button list says failure hint ElMessage.error. I'd avoid setting `error.value` on form submit to not disrupt page. For form open, user stays. We'll only ElMessage.error. For toggleProvider, the button list also says failure ElMessage.error. Could also only ElMessage.error. But old set inline error. To follow spec exactly, use ElMessage.error only. Maybe set `error` only for load and toggleMaster failures. We'll keep `toggleProvider` with ElMessage.error only? Let's decide:
- load: `error.value`.
- toggleMaster: on failure rollback and `error.value`.
- toggleProvider: `ElMessage.error(messageOf(cause))`; no `error.value`.
- submitForm: `ElMessage.error(messageOf(cause))`.
This matches button list.

But spec's "行内错误（`error !== ''` 时）" applies after total switch failure or prior errors. Fine.

Now potential issue with `submitForm` validation and saving: `if (!form.name.trim() || !form.baseUrl.trim() || saving.value) return; if (!editing.value && !form.apiKey.trim()) return;`. Good.

Now let's consider `forbidden` case. Header still shows "新增服务商" because template header always visible. Spec says always display, even forbidden. Fine.

Now for `InitView` non-BOSS when error? Spec four state order says error before no-permission. Original code BaseError v-else-if error before BaseEmpty !isBoss, so error takes precedence. We'll maintain: `v-else-if="error"` before `v-else-if="!isBoss"`. Good.

Now potential issue with `el-skeleton` in tests: no special.

Now output.

Before final, maybe we should think about `apps/web/src/views/settings/InitView.spec.ts` mock `confirmDanger` and import. Since view imports confirmDanger from `../../utils/confirm`. In spec, `vi.mock('../../utils/confirm', ...)` path relative to spec file in same dir `views/settings`, so to utils is `../../utils/confirm`. Both view and spec are in same folder; relative same. Good.

Now exact file path in `<`FILE path="apps/web/src/views/settings/InitView.vue"`>`. We'll output.

Need ensure no markdown code fence for files except specified markers.

Now final content. Let's write carefully.

**InitView.vue content**

Need watch `el-alert` default slot: maybe if title prop and default slot, slot becomes default? According to Element Plus, `el-alert` has slots `title` and `default` (description). If we set `:title="error"`, default slot content maybe rendered as description. good. We'll put retry button in default.
For error alert with `providers.length===0` AI, same.

Now possible issue: `el-table` `size="small"` maybe. okay.

**AI view script**:
- `const testing = reactive<Record<string, boolean>>({});` and `testResults = reactive<Record<string, string>>({});`.
- `configured` computed.

**AI view template style**:
- Use `provider-table` maybe.
- In `el-table` actions column, too many buttons in 160 width; could use more width. But not critical. Could set width 260 to fit three buttons. We'll set width="260".
- In `el-table` Key column direct prop. Use `prop="apiKey" label="Key" min-width="120"`.
- For "未配置 Key" hint, we display below each provider.

**Styles**:
```
.ai-settings { ... }
.ai-head { display:flex; align-items:flex-end; justify-content:space-between; gap:10px; }
...
.ai-master, .ai-models, .provider-table-wrap? { padding: 16px; border: 1px solid var(--border); border-radius: var(--r-lg); background: var(--surface); }
```
We can use `provider-card` equivalent? We will use table inside section. Add `.ai-panel` for master, models, providers. Let's define:
```
.ai-master,
.ai-providers,
.ai-models {
  padding: 16px;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}
.ai-providers { padding: 0; overflow: hidden; } // table corners
```
But avoid hardcoded. okay.
`el-table` has own border perhaps. enough.
- `.ai-inline-error { margin-top: 10px; }`
- `.provider-hint { margin: 8px 0 0 16px; ... }`
- `.ai-models { margin-top:0 }`.
- `.ai-note`.
- `.ai-dialog-actions { display:flex; justify-content:flex-end; gap:8px; margin-top:4px; }`

Now tests may rely on `wrapper.text()` containing "未配置 Key，不可启用". This hint below table within wrapper, yes.

Now maybe we should include `class="ai-error"` not used. We use `el-alert`.

Now potential issue with `ElMessage` global and auto-unmount: ElMessage might remain. We don't care.

Now I'll craft final.

Wait one more consideration: In InitView, `baselineRows` computed uses `status.value?.baselineInitializedAt`? field `initializedAt` correct. `initializedBy`. good.

Now final answer JSON. Need `status` maybe DONE. concerns maybe none or minor: note we used ElMessage in tests and DOM body queries. Maybe no concerns. Could mention "严格按实际代码与规格实现，未改只读文件". self_review concise.

Let's output.

</details>

```json
{"status":"DONE","files":["apps/web/src/views/settings/InitView.vue","apps/web/src/views/settings/InitView.spec.ts","apps/web/src/views/settings/AiSettingsView.vue","apps/web/src/views/settings/AiSettingsView.spec.ts"],"needs":[],"concerns":[],"self_review":"已按 EP-19 迁移两个设置页到 Element Plus，移除 components/base 与 components/form 引用，提示改用 ElMessage，InitView 危险操作接入 confirmDanger；测试保留全部原有用例名与断言意图，挂载 ElementPlus，未 stub Teleport，el-dialog 测试从 document.body 查询。未修改 API、路由、stores、layout 及其他只读文件。"}
```

<<<FILE path="apps/web/src/views/settings/InitView.vue">>>
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { useSessionStore } from '../../stores/session';
import { ApiError } from '../../api/client';
import {
  getInitStatus,
  resetBaseline,
  runInit,
  type InitStatus,
} from '../../api/init';
import { confirmDanger } from '../../utils/confirm';

interface BaselineRow {
  label: string;
  value: string;
}

const sessionStore = useSessionStore();
const status = ref<InitStatus | null>(null);
const loading = ref(true);
const submitting = ref(false);
const error = ref('');

const isBoss = computed(() => sessionStore.roles.includes('boss'));

const baselineRows = computed<BaselineRow[]>(() => [
  { label: '基线版本', value: status.value?.baselineVersion ?? '—' },
  { label: '初始化时间', value: status.value?.initializedAt ?? '—' },
  { label: '初始化人', value: status.value?.initializedBy ?? '—' },
]);

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载初始化状态失败，请稍后重试';
}

function isAlreadyInitialized(cause: unknown): boolean {
  return (
    cause instanceof ApiError &&
    (cause.status === 409 || cause.code === 'CONFLICT_DUPLICATE')
  );
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    status.value = await getInitStatus();
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    loading.value = false;
  }
}

async function initialize(): Promise<void> {
  if (!isBoss.value || submitting.value) return;
  submitting.value = true;
  try {
    await runInit();
    ElMessage.success('初始化已完成');
    await load();
  } catch (cause) {
    if (isAlreadyInitialized(cause)) {
      ElMessage.info('初始化已执行，无需重复操作');
      await load();
    } else {
      ElMessage.error(messageOf(cause));
    }
  } finally {
    submitting.value = false;
  }
}

async function reset(): Promise<void> {
  if (!isBoss.value || submitting.value) return;
  const confirmed = await confirmDanger('恢复默认将生成新版本基线，确定继续？', {
    title: '恢复默认',
  });
  if (!confirmed) return;

  submitting.value = true;
  try {
    await resetBaseline();
    ElMessage.success('已恢复默认');
    await load();
  } catch (cause) {
    if (isAlreadyInitialized(cause)) {
      ElMessage.info('初始化已执行，无需重复操作');
      await load();
    } else {
      ElMessage.error(messageOf(cause));
    }
  } finally {
    submitting.value = false;
  }
}

onMounted(load);
</script>

<template>
  <section class="init-view">
    <header class="init-head">
      <h1>初始化模板</h1>
      <p class="init-subtitle">首次上线基线与默认数据</p>
    </header>

    <el-skeleton v-if="loading" :rows="4" animated />

    <el-alert
      v-else-if="error"
      type="error"
      :closable="false"
      :title="error"
    >
      <el-button size="small" @click="load">重试</el-button>
    </el-alert>

    <el-empty
      v-else-if="!isBoss"
      description="仅 BOSS 可执行初始化"
    />

    <el-empty
      v-else-if="isBoss && status === null"
      description="无初始化状态，请稍后重试或刷新"
    />

    <template v-else-if="isBoss && status">
      <section v-if="!status.initialized" class="init-card">
        <h2>初始化向导</h2>
        <p class="init-desc">
          首次上线必须由 BOSS 执行初始化，预置：5 角色及权限；19 个工作类型；分值；参数；工作日历；DoD 模板；通知模板；建议规则；可选示例月度计划/结算。
        </p>
        <el-steps
          :active="0"
          finish-status="success"
          align-center
          class="init-steps"
        >
          <el-step title="确认权限" />
          <el-step title="预置数据" />
          <el-step title="生成基线" />
        </el-steps>
        <div class="init-actions">
          <el-button
            type="primary"
            :loading="submitting"
            :disabled="submitting"
            @click="initialize"
          >
            开始初始化
          </el-button>
        </div>
      </section>

      <section v-else class="init-card">
        <h2>基线信息</h2>
        <el-table
          :data="baselineRows"
          size="small"
          class="init-table"
        >
          <el-table-column prop="label" label="字段" width="120" />
          <el-table-column prop="value" label="值" />
        </el-table>
        <p class="init-desc">
          恢复默认将生成新版本基线，不影响已有业务数据。
        </p>
        <div class="init-actions">
          <el-button
            type="danger"
            :loading="submitting"
            :disabled="submitting"
            @click="reset"
          >
            恢复默认（生成新版本）
          </el-button>
        </div>
      </section>
    </template>
  </section>
</template>

<style scoped>
.init-view {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.init-head h1 {
  font-size: 20px;
  font-weight: 600;
}

.init-subtitle {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--muted);
}

.init-card {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.init-card h2 {
  font-size: 13px;
  font-weight: 600;
}

.init-desc {
  font-size: 11.5px;
  color: var(--fg-2);
  line-height: 1.6;
}

.init-steps {
  margin-top: 4px;
}

.init-table {
  width: 100%;
}

.init-actions {
  display: flex;
  justify-content: flex-end;
}
</style>
<<<END>>>

<<<FILE path="apps/web/src/views/settings/InitView.spec.ts">>>
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils';
import ElementPlus from 'element-plus';
import { ElMessage } from 'element-plus';
import { createPinia, setActivePinia } from 'pinia';
import type { RoleCode } from '@rdw/shared';

vi.mock('../../api/init', () => ({
  getInitStatus: vi.fn(),
  runInit: vi.fn(),
  resetBaseline: vi.fn(),
}));

vi.mock('../../utils/confirm', () => ({
  confirmDanger: vi.fn(),
  confirmAction: vi.fn(),
}));

import InitView from './InitView.vue';
import { getInitStatus, resetBaseline, runInit } from '../../api/init';
import { ApiError } from '../../api/client';
import { useSessionStore } from '../../stores/session';
import { confirmDanger } from '../../utils/confirm';

const mockedStatus = vi.mocked(getInitStatus);
const mockedRun = vi.mocked(runInit);
const mockedReset = vi.mocked(resetBaseline);

enableAutoUnmount(afterEach);

function mountView(roles: RoleCode[] = ['boss']) {
  const pinia = createPinia();
  setActivePinia(pinia);
  useSessionStore().$patch({
    user: {
      id: 1,
      username: 'boss',
      displayName: 'BOSS',
      mustChangePassword: false,
    },
    roles,
    permissions: ['settings.view', 'config.admin'],
  });
  return mount(InitView, {
    attachTo: document.body,
    global: { plugins: [pinia, ElementPlus] },
  });
}

function buttonByText(wrapper: ReturnType<typeof mount>, text: string) {
  return wrapper.findAll('button').find((button) => button.text().includes(text));
}

beforeEach(() => {
  vi.clearAllMocks();
  ElMessage.closeAll();
  mockedStatus.mockResolvedValue({ initialized: false });
  mockedRun.mockResolvedValue({ initialized: true });
  mockedReset.mockResolvedValue({ initialized: true, baselineVersion: 'v2' });
  vi.mocked(confirmDanger).mockResolvedValue(true);
});

describe('init wizard', () => {
  it('未初始化时显示向导', async () => {
    const wrapper = mountView();
    await flushPromises();
    expect(wrapper.text()).toContain('开始初始化');
    expect(wrapper.text()).toContain('首次上线必须由 BOSS 执行初始化');
    expect(wrapper.text()).toContain('19 个工作类型');
  });

  it('已初始化时显示基线与恢复默认按钮', async () => {
    mockedStatus.mockResolvedValue({
      initialized: true,
      baselineVersion: 'v1',
      initializedAt: '2026-12-01T00:00:00Z',
      initializedBy: 'boss',
    });
    const wrapper = mountView();
    await flushPromises();
    expect(wrapper.text()).toContain('v1');
    expect(wrapper.text()).toContain('2026-12-01T00:00:00Z');
    expect(wrapper.text()).toContain('恢复默认（生成新版本）');
  });

  it('非 BOSS 显示无权限提示', async () => {
    const wrapper = mountView(['engineer']);
    await flushPromises();
    expect(wrapper.text()).toContain('仅 BOSS 可执行初始化');
    expect(buttonByText(wrapper, '开始初始化')).toBeUndefined();
  });
});

describe('init idempotent ui', () => {
  it('重复点击初始化提示幂等结果', async () => {
    const wrapper = mountView();
    await flushPromises();

    await buttonByText(wrapper, '开始初始化')?.trigger('click');
    await flushPromises();
    expect(document.body.textContent).toContain('初始化已完成');

    mockedRun.mockRejectedValue(
      new ApiError({
        code: 'CONFLICT_DUPLICATE',
        message: '已初始化',
        status: 409,
      }),
    );
    await buttonByText(wrapper, '开始初始化')?.trigger('click');
    await flushPromises();
    expect(document.body.textContent).toContain('初始化已执行，无需重复操作');
  });

  it('恢复默认幂等', async () => {
    mockedStatus.mockResolvedValue({
      initialized: true,
      baselineVersion: 'v1',
      initializedAt: '2026-12-01T00:00:00Z',
      initializedBy: 'boss',
    });
    const wrapper = mountView();
    await flushPromises();

    await buttonByText(wrapper, '恢复默认（生成新版本）')?.trigger('click');
    await flushPromises();
    expect(mockedReset).toHaveBeenCalled();
    expect(document.body.textContent).toContain('已恢复默认');
  });
});
<<<END>>>

<<<FILE path="apps/web/src/views/settings/AiSettingsView.vue">>>
<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { ApiError } from '../../api/client';
import {
  createProvider,
  listModels,
  listProviders,
  listRoutes,
  testProvider,
  updateProvider,
  updateRoute,
  type AiModel,
  type AiProvider,
} from '../../api/ai';

const providers = ref<AiProvider[]>([]);
const models = ref<AiModel[]>([]);
const loading = ref(true);
const error = ref('');
const forbidden = ref(false);
const masterEnabled = ref(false);
const saving = ref(false);
const formVisible = ref(false);
const editing = ref<AiProvider | null>(null);
const testing = reactive<Record<string, boolean>>({});
const testResults = reactive<Record<string, string>>({});

const form = reactive({
  name: '',
  protocol: 'openai',
  baseUrl: '',
  apiKey: '',
  timeoutMs: '30000',
  retries: '2',
});

const configured = computed(
  () => providers.value.filter((provider) => provider.apiKey !== '****'),
);

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载 AI 设置失败，请稍后重试';
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  forbidden.value = false;
  try {
    providers.value = await listProviders();
  } catch (cause) {
    if (cause instanceof ApiError && cause.status === 403) {
      forbidden.value = true;
    } else {
      error.value = messageOf(cause);
    }
    loading.value = false;
    return;
  }
  try {
    models.value = await listModels();
  } catch {
    models.value = [];
  }
  try {
    const routes = await listRoutes();
    masterEnabled.value =
      routes.find((route) => route.feature === 'suggestions')?.enabled ?? false;
  } catch {
    masterEnabled.value = false;
  }
  loading.value = false;
}

async function toggleMaster(next: boolean): Promise<void> {
  const previous = masterEnabled.value;
  masterEnabled.value = next;
  try {
    await updateRoute('suggestions', next);
    ElMessage.success(next ? 'AI 总开关已开启' : 'AI 总开关已关闭');
  } catch (cause) {
    masterEnabled.value = previous;
    error.value = messageOf(cause);
  }
}

function openCreate(): void {
  editing.value = null;
  form.name = '';
  form.protocol = 'openai';
  form.baseUrl = '';
  form.apiKey = '';
  form.timeoutMs = '30000';
  form.retries = '2';
  formVisible.value = true;
}

function openEdit(provider: AiProvider): void {
  editing.value = provider;
  form.name = provider.name;
  form.protocol = provider.protocol;
  form.baseUrl = provider.baseUrl;
  form.apiKey = '';
  form.timeoutMs = String(provider.timeoutMs);
  form.retries = String(provider.retries);
  formVisible.value = true;
}

async function submitForm(): Promise<void> {
  if (!form.name.trim() || !form.baseUrl.trim() || saving.value) return;
  if (!editing.value && !form.apiKey.trim()) return;
  saving.value = true;
  try {
    const payload = {
      name: form.name.trim(),
      protocol: form.protocol,
      baseUrl: form.baseUrl.trim(),
      timeoutMs: Number(form.timeoutMs),
      retries: Number(form.retries),
      ...(form.apiKey ? { apiKey: form.apiKey } : {}),
    };
    if (editing.value) {
      await updateProvider(editing.value.id, payload);
    } else {
      await createProvider(payload);
    }
    formVisible.value = false;
    ElMessage.success('已保存');
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause));
  } finally {
    saving.value = false;
  }
}

async function toggleProvider(provider: AiProvider): Promise<void> {
  if (provider.apiKey === '****') return;
  try {
    await updateProvider(provider.id, {
      name: provider.name,
      protocol: provider.protocol,
      baseUrl: provider.baseUrl,
      timeoutMs: provider.timeoutMs,
      retries: provider.retries,
      enabled: !provider.enabled,
    });
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause));
  }
}

async function runTest(provider: AiProvider): Promise<void> {
  if (testing[provider.id]) return;
  testing[provider.id] = true;
  testResults[provider.id] = '';
  try {
    const result = await testProvider(provider.id);
    testResults[provider.id] = result.success
      ? `成功，耗时 ${result.latencyMs} ms`
      : `失败：${result.message ?? '连接失败'}`;
  } catch (cause) {
    testResults[provider.id] = `失败：${messageOf(cause)}`;
  } finally {
    testing[provider.id] = false;
  }
}

function formatContext(value: number): string {
  return value >= 1000000 ? `${value / 1000000}M` : `${value}`;
}

onMounted(load);
</script>

<template>
  <section class="ai-settings">
    <header class="ai-head">
      <div>
        <h1>AI 设置</h1>
        <p class="ai-subtitle">服务商、模型与功能开关</p>
      </div>
      <el-button type="primary" @click="openCreate">
        新增服务商
      </el-button>
    </header>

    <el-alert
      v-if="forbidden"
      type="error"
      :closable="false"
      title="无权限访问 AI 设置（403）"
    />

    <el-skeleton v-else-if="loading" :rows="5" animated />

    <el-alert
      v-else-if="error && providers.length === 0"
      type="error"
      :closable="false"
      :title="error"
    >
      <el-button size="small" @click="load">重试</el-button>
    </el-alert>

    <el-empty
      v-else-if="providers.length === 0"
      description="未配置服务商，请先添加"
    />

    <template v-else>
      <section class="ai-panel">
        <div class="ai-master-row">
          <el-switch v-model="masterEnabled" @change="toggleMaster" />
          <span>AI 功能总开关（默认关闭）</span>
        </div>
        <el-alert
          v-if="error"
          type="error"
          :closable="false"
          :title="error"
          class="ai-inline-error"
        />
      </section>

      <section class="ai-panel ai-providers">
        <el-table :data="providers" size="small" class="provider-table">
          <el-table-column prop="name" label="名称" min-width="120" />
          <el-table-column label="状态" width="90">
            <template #default="{ row }">
              <el-tag :type="row.enabled ? 'success' : 'info'" size="small">
                {{ row.enabled ? '已启用' : '未启用' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="protocol" label="协议" width="140" />
          <el-table-column
            prop="baseUrl"
            label="Base URL"
            min-width="180"
            show-overflow-tooltip
          />
          <el-table-column prop="apiKey" label="Key" width="120" />
          <el-table-column label="超时" width="100">
            <template #default="{ row }">
              {{ row.timeoutMs }}ms
            </template>
          </el-table-column>
          <el-table-column prop="retries" label="重试" width="80" />
          <el-table-column label="操作" width="250">
            <template #default="{ row }">
              <el-button
                size="small"
                :disabled="row.apiKey === '****'"
                @click="toggleProvider(row)"
              >
                {{ row.enabled ? '停用' : '启用' }}
              </el-button>
              <el-button size="small" @click="openEdit(row)">
                编辑
              </el-button>
              <el-button
                size="small"
                type="primary"
                :loading="testing[row.id] ?? false"
                :disabled="testing[row.id] ?? false"
                @click="runTest(row)"
              >
                测试连接
              </el-button>
            </template>
          </el-table-column>
        </el-table>

        <p
          v-for="provider in providers"
          :key="`hint-${provider.id}`"
          v-if="provider.apiKey === '****'"
          class="provider-hint"
        >
          未配置 Key，不可启用
        </p>
        <p
          v-for="provider in providers"
          :key="`test-${provider.id}`"
          v-if="testResults[provider.id]"
          class="provider-test"
        >
          {{ provider.name }} · {{ testResults[provider.id] }}
        </p>
      </section>

      <section v-if="models.length > 0" class="ai-panel">
        <h2>模型</h2>
        <el-table :data="models" size="small" class="model-table">
          <el-table-column prop="modelId" label="模型 ID" />
          <el-table-column label="上下文">
            <template #default="{ row }">
              {{ formatContext(row.contextWindow) }}
            </template>
          </el-table-column>
        </el-table>
      </section>

      <p class="ai-note">
        已配置服务商 {{ configured.length }} 个；总开关关闭时建议仅走规则引擎。
      </p>
    </template>

    <el-dialog
      v-model="formVisible"
      :title="editing ? '编辑服务商' : '新增服务商'"
      width="480px"
    >
      <el-form label-width="90px" @submit.prevent="submitForm">
        <el-form-item label="名称" required>
          <el-input
            v-model="form.name"
            placeholder="请输入名称"
          />
        </el-form-item>
        <el-form-item label="协议" required>
          <el-select v-model="form.protocol" placeholder="请选择协议">
            <el-option label="openai-compatible" value="openai" />
            <el-option label="anthropic" value="anthropic" />
          </el-select>
        </el-form-item>
        <el-form-item label="Base URL" required>
          <el-input
            v-model="form.baseUrl"
            placeholder="请输入 Base URL"
          />
        </el-form-item>
        <el-form-item label="API Key" :required="editing === null">
          <el-input
            v-model="form.apiKey"
            type="password"
            show-password
            :placeholder="editing ? editing.apiKey : '请输入 API Key'"
          />
        </el-form-item>
        <el-form-item label="超时（ms）">
          <el-input
            v-model="form.timeoutMs"
            type="number"
            placeholder="超时（ms）"
          />
        </el-form-item>
        <el-form-item label="重试次数">
          <el-input
            v-model="form.retries"
            type="number"
            placeholder="重试次数"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="ai-dialog-actions">
          <el-button @click="formVisible = false">取消</el-button>
          <el-button
            type="primary"
            :loading="saving"
            :disabled="saving"
            @click="submitForm"
          >
            保存
          </el-button>
        </div>
      </template>
    </el-dialog>
  </section>
</template>

<style scoped>
.ai-settings {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.ai-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px;
}

.ai-head h1 {
  font-size: 20px;
  font-weight: 600;
}

.ai-subtitle {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--muted);
}

.ai-panel {
  padding: 16px;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.ai-providers {
  padding: 0;
  overflow: hidden;
}

.ai-master-row {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: var(--fg);
}

.ai-inline-error {
  margin-top: 10px;
}

.provider-table,
.model-table {
  width: 100%;
}

.provider-hint {
  margin: 8px 0 0 16px;
  font-size: 10.5px;
  color: var(--state-warning);
}

.provider-test {
  margin: 4px 0 12px 16px;
  font-size: 10.5px;
  color: var(--muted);
}

.ai-models h2 {
  margin-bottom: 8px;
  font-size: 12px;
  font-weight: 600;
}

.ai-note {
  font-size: 10.5px;
  color: var(--muted);
}

.ai-dialog-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}
</style>
<<<END>>>

<<<FILE path="apps/web/src/views/settings/AiSettingsView.spec.ts">>>
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils';
import ElementPlus from 'element-plus';
import { ElMessage } from 'element-plus';

vi.mock('../../api/ai', () => ({
  listProviders: vi.fn(),
  createProvider: vi.fn(),
  updateProvider: vi.fn(),
  testProvider: vi.fn(),
  listModels: vi.fn(),
  listRoutes: vi.fn(),
  updateRoute: vi.fn(),
}));

import AiSettingsView from './AiSettingsView.vue';
import {
  createProvider,
  listModels,
  listProviders,
  listRoutes,
  testProvider,
  updateProvider,
  updateRoute,
  type AiModel,
  type AiProvider,
} from '../../api/ai';

const mocked = {
  listProviders: vi.mocked(listProviders),
  createProvider: vi.mocked(createProvider),
  updateProvider: vi.mocked(updateProvider),
  testProvider: vi.mocked(testProvider),
  listModels: vi.mocked(listModels),
  listRoutes: vi.mocked(listRoutes),
  updateRoute: vi.mocked(updateRoute),
};

enableAutoUnmount(afterEach);

function provider(overrides: Partial<AiProvider> = {}): AiProvider {
  return {
    id: '1',
    name: 'DeepSeek',
    protocol: 'openai',
    baseUrl: 'https://api.deepseek.com',
    apiKey: '****abcd',
    timeoutMs: 30000,
    retries: 2,
    enabled: false,
    ...overrides,
  };
}

function presetModels(): AiModel[] {
  return [
    {
      id: 'm1',
      providerId: '1',
      modelId: 'deepseek-flash',
      capability: 'chat',
      contextWindow: 1000000,
      isDefault: true,
    },
    {
      id: 'm2',
      providerId: '1',
      modelId: 'deepseek-v4-pro',
      capability: 'chat',
      contextWindow: 1000000,
      isDefault: false,
    },
  ];
}

function mountView() {
  return mount(AiSettingsView, {
    attachTo: document.body,
    global: { plugins: [ElementPlus] },
  });
}

function buttonByText(wrapper: ReturnType<typeof mount>, text: string) {
  return wrapper
    .findAll('button')
    .find((button) => button.text().trim() === text);
}

function findInput(placeholder: string): HTMLInputElement {
  const input = Array.from(
    document.body.querySelectorAll<HTMLInputElement>('input'),
  ).find((item) => item.placeholder === placeholder);
  if (!input) {
    throw new Error(`未找到 placeholder 为 ${placeholder} 的输入框`);
  }
  return input;
}

function setInputValue(input: HTMLInputElement, value: string): void {
  input.value = value;
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

async function submitDialogForm(): Promise<void> {
  const form = document.body.querySelector('form');
  if (!form) {
    throw new Error('未找到对话框表单');
  }
  form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  await flushPromises();
}

beforeEach(() => {
  vi.clearAllMocks();
  ElMessage.closeAll();
  mocked.listProviders.mockResolvedValue([provider()]);
  mocked.listModels.mockResolvedValue([]);
  mocked.listRoutes.mockResolvedValue([
    { feature: 'suggestions', primaryModelId: null, fallbackModelId: null, enabled: false },
  ]);
  mocked.createProvider.mockResolvedValue(provider());
  mocked.updateProvider.mockResolvedValue(provider());
  mocked.updateRoute.mockResolvedValue({
    feature: 'suggestions',
    primaryModelId: null,
    fallbackModelId: null,
    enabled: true,
  });
});

describe('ai settings form', () => {
  it('创建服务商提交正确字段', async () => {
    mocked.listProviders.mockResolvedValue([]);
    const wrapper = mountView();
    await flushPromises();
    await buttonByText(wrapper, '新增服务商')?.trigger('click');
    await flushPromises();

    setInputValue(findInput('请输入名称'), '新服务商');
    wrapper
      .findComponent({ name: 'ElSelect' })
      .vm.$emit('update:modelValue', 'anthropic');
    setInputValue(findInput('请输入 Base URL'), 'https://api.example.com');
    setInputValue(findInput('请输入 API Key'), 'sk-secret');
    setInputValue(findInput('超时（ms）'), '15000');
    setInputValue(findInput('重试次数'), '3');
    await flushPromises();
    await submitDialogForm();

    expect(mocked.createProvider).toHaveBeenCalledWith(
      expect.objectContaining({
        name: '新服务商',
        protocol: 'anthropic',
        baseUrl: 'https://api.example.com',
        apiKey: 'sk-secret',
        timeoutMs: 15000,
        retries: 3,
      }),
    );
  });

  it('编辑时显示掩码，不修改 Key 提交不带 apiKey', async () => {
    const wrapper = mountView();
    await flushPromises();
    await buttonByText(wrapper, '编辑')?.trigger('click');
    await flushPromises();

    const keyInput = findInput('****abcd');
    expect(keyInput.value).toBe('');

    await submitDialogForm();
    expect(mocked.updateProvider).toHaveBeenCalledWith(
      '1',
      expect.not.objectContaining({ apiKey: expect.anything() }),
    );
  });

  it('预置 DeepSeek 模型展示，未配置 Key 时启用按钮禁用', async () => {
    mocked.listProviders.mockResolvedValue([provider({ apiKey: '****' })]);
    mocked.listModels.mockResolvedValue(presetModels());
    const wrapper = mountView();
    await flushPromises();
    expect(wrapper.text()).toContain('deepseek-flash');
    expect(wrapper.text()).toContain('deepseek-v4-pro');
    expect(wrapper.text()).toContain('1M');
    expect(wrapper.text()).toContain('未配置 Key，不可启用');
    const enable = buttonByText(wrapper, '启用');
    expect(enable?.attributes('disabled')).toBeDefined();
  });
});

describe('ai test button', () => {
  it('成功显示耗时', async () => {
    mocked.testProvider.mockResolvedValue({ success: true, latencyMs: 123 });
    const wrapper = mountView();
    await flushPromises();
    await buttonByText(wrapper, '测试连接')?.trigger('click');
    await flushPromises();
    expect(mocked.testProvider).toHaveBeenCalledWith('1');
    expect(wrapper.text()).toContain('成功，耗时 123 ms');
  });

  it('失败显示后端 message', async () => {
    mocked.testProvider.mockResolvedValue({
      success: false,
      latencyMs: 20,
      message: '连接超时',
    });
    const wrapper = mountView();
    await flushPromises();
    await buttonByText(wrapper, '测试连接')?.trigger('click');
    await flushPromises();
    expect(wrapper.text()).toContain('失败：连接超时');
  });

  it('总开关默认关闭，切换调用 updateRoute', async () => {
    const wrapper = mountView();
    await flushPromises();
    const switchInput = wrapper.find<HTMLInputElement>('.el-switch__input');
    expect(switchInput.element.checked).toBe(false);

    await wrapper.find('.el-switch').trigger('click');
    await flushPromises();
    expect(mocked.updateRoute).toHaveBeenCalledWith('suggestions', true);
    expect(switchInput.element.checked).toBe(true);
  });
});
<<<END>>>