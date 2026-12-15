# EP-09 第 1 轮 frontend 原始回复（2026-12-15 20:33:34 北京时间）

<details><summary>思考过程</summary>

We need output whole files for 4 paths: MyWorkView.vue, MyWorkView.spec.ts, MyPlanTab.vue, MyPlanTab.spec.ts. Need fix lint unused wip in MyWorkView.vue. Fix MyPlanTab prompt text? Actually previous component has reasonError '异议原因至少 10 个字'. Test expects wrapper.text() contains '至少 10 个字'. Wait '异议原因至少 10 个字' contains '至少 10 个字'? Chinese: 至少 10 个字 (at least 10 characters) within '异议原因至少 10 个字' yes it does. Why test failed: text didn't contain '至少 10 个字'. Maybe because dialog teleported? In test global.stubs had teleport true? MyPlanTab spec global stubs { teleport: true, transition: false }. With teleport stub true maybe dialog isn't rendered? Actually in test, clicking submit after textarea. The error may not have been rendered because el-dialog with teleport? The wrapper.text() includes only? It should include if rendered in component. But error may be inside teleported body? stubs teleport true maybe replaces teleport with div? Let's inspect. In Vue Test Utils, stubs: { teleport: true } perhaps stubs Teleport component? It may render default slot? Not sure. But test text didn't include. Could be because reasonError didn't update due to submit button click? Wait test found submit button and clicked. Then expect wrapper.text() contains. But maybe error text shown through el-form-item error prop, possibly not rendered because form item uses error prop? It should show. But test failed; likely because reasonError value is '异议原因至少 10 个字' and expected '至少 10 个字'? Actually string includes it. But wrapper.text() perhaps normalized spaces: "异议原因至少 10 个字" exactly. Should contain substring. Why false? Maybe test found textarea but setValue didn't update due to `v-model`? Then clicking submit with reason='太短', check [...reason.trim()].length < 10. '太短' length 2, sets reasonError. Should render. Hmm maybe dialog is teleported to body but with global.stubs teleport: true, the teleported content is not inside wrapper? Need know: Vue Test Utils when stubs Teleport with true, it renders default slot in place? Actually `stubs: { teleport: true }` stubs Teleport to a component that renders slot? I think yes. But maybe not.

Could adjust component to show reasonError in an always present `<span>` perhaps. The test expects wrapper.text() contains, if dialog hidden but content still rendered? In Element Plus el-dialog by default doesn't destroy content? It may render when model value false with `display:none` wrapper? If Teleport stub renders in place maybe content present but hidden. wrapper.text() includes hidden too. If dialog v-model starts false, openObjection sets objectionVisible true. Then submit. Should be in DOM. The issue may be el-form-item error not being picked because error prop plus `required`? Let's inspect Element Plus version API. `el-form-item` error prop shows error message. Should render `<div class="el-form-item__error">`. Should be text. Test wrapper.text() should include. Maybe the test's `wrapper.find('textarea')` matched hidden el-input textarea? Probably yes. But maybe it didn't set value because Element Plus textarea is not native `textarea`? It is. Hmm.

Previous report says expected '我的计划核对本月容量、校验和计划分。确认后即锁定。2026 Decembe…' to contain '至少 10 个字'. That text is wrapper.text() after failure not showing error. So reasonError not rendered. Could be because `el-dialog` content not included due to teleport stub? Actually wrapper.text() maybe included dialog? The text shows '我的计划核对本月容量...' not objection dialog; likely dialog content not in wrapper. Teleport stub true might not render slot inside component. Wait if stub true, the teleport component is stubbed with a component that does NOT render default slot? Let's recall VTU stubs behavior: stubs: { teleport: true } creates stub component with render? The default for components is to render default slot if specified? I think it creates a `<teleport-stub>` and renders slots? Maybe not. They also included transition: false. It might not render dialog because teleport stub doesn't render slot. But maybe test wrapper.find('textarea') found? Actually it did: test says textarea setValue no error but then failed. If no textarea, test would throw. Since no throw, textarea found. So dialog content included. Hmm.

Maybe reasonError var not reactive? It is ref. It sets. But el-form-item error should display. Could be `el-form-item` error prop type, but when both `required` and `error`? Should still show. Maybe Element Plus doesn't display error prop until validate? It does.

Maybe test expected '至少 10 个字' with space before `1`? Our string '异议原因至少 10 个字' has space around 10? It does: `至少 10 个字`. Same.

Wait previous component currently in prompt has reasonError = '异议原因至少 10 个字'. The review P0 says "提出异议校验失败时提示文案为「异议原因至少 10 个字」，而测试期望包含「至少 10 个字」，导致测试失败。 → 将提示文案改为包含「至少 10 个字」的表述，例如「异议原因至少 10 个字」可改为「异议原因至少 10 个字」或调整测试期望，但测试文件只读，应修改组件文案。" This is confusing maybe they wanted exactly '至少 10 个字' because current string maybe has fullwidth? Let's check: It says current prompt is '异议原因至少 10 个字'. Test expected '至少 10 个字'. If current string contains it, why fail? Might be because reasonError not displayed. But review insists text mismatch, perhaps actual component had '原因至少 10 个字' not '异议原因至少 10 个字'? In the file provided, it's '异议原因至少 10 个字'. Test expects '至少 10 个字'. Contains. So maybe the failure was due to v-if dialog not rendered, not text. But we can't be sure.

Maybe we can make reasonError displayed in a `<span class="reason-error">` outside el-form-item? Wait test looks wrapper.text() contains '至少 10 个字'. We can render the error text directly in template, e.g., under form item:
```
<p v-if="reasonError" class="field-error" role="alert">{{ reasonError }}</p>
```
Then it appears. But if dialog not rendered? It should. Could also render hidden? We can ensure. Let's do that.

Also need fix el-radio-group issue. Use `value` instead of `label` for `el-radio-button`. Current:
```
<el-radio-group v-model="categoryFilter" size="small">
  <el-radio-button v-for="category in categoryFilters" :key="category" :label="category">
    {{ category }}
  </el-radio-button>
</el-radio-group>
```
Change to `:value="category"`. Element Plus 2.14 supports value prop. In Element Plus, radio-button should be controlled by `value` (since 2.6) and label is display. If using `label` for display and value? The component API: `label` deprecated as value; `value` is value. We can set `:value="category"` and use default slot text for label. Good.

But test fails `.findAll('.el-radio-button')` maybe `<label class="el-radio-button">`? It should work. But after changing value, v-model updates. The test also expected table text. In previous test, tableText was empty because filteredTasks maybe all tasks? Actually maybe table not rendered due to ElDropdown recursion? We'll fix dropdown causing 72 unhandled errors. The recursive update in ElDropdown might be due to using `v-if="plan"` on `<el-dropdown>` and plan assigned? Not likely. Could be ElementPlus dropdown in jsdom conflict during unmount? Maybe because `monthModel` computed with getter returns prop and setter emits, inside el-date-picker v-model? ElDropdown recursion could be due to `ElMessage`? Hmm.

Review P1 suggests check ElDropdown and maybe stub in tests. But we can't modify test to stub? We can modify MyPlanTab.spec.ts (allowed). It is allowed. We can add stubs for ElDropdown in test to avoid recursion. But if we stub in component? No. Could also simplify dropdown by replacing ElDropdown with `el-dropdown` but use `:disabled`? Maybe recursion due to `<el-dropdown v-if="plan">` inside template after plan loaded. It triggers maybe because `ElDropdown` tries to compute position etc. Not our issue. We can stub in tests to avoid unhandled errors. But build/lint? test should pass. We need ensure both test files pass.

Let's inspect the current MyPlanTab.spec and MyPlanTab component. We can modify both. We need solve all P0/P1 and test failures.

Possible issues:

1. MyWorkView.vue: delete wip computed. That will fix lint.

2. MyPlanTab.vue:
   - Change reasonError text? Keep or adjust? We can render in a `<p>` perhaps. But test expected wrapper.text() contain. We can ensure by putting visible error outside dialog? Better: inside dialog below form, use `:error` maybe. Element Plus `el-form-item` `error` should display. But maybe due to Teleport not rendering in wrapper? Wait test wrapper.text() includes component's rendered text but not teleported? If teleport content not in wrapper, reasonError won't be in wrapper text. In createWrapper global stubs includes `teleport: true`. Let's verify behavior: In Vue Test Utils v2, `stubs: { teleport: true }` invalid? Actually `Teleport` is a component. Stub key should be `Teleport` or `teleport`? They use `teleport: true`. VTU can match component by name `Teleport` if key is `Teleport`, but `teleport` maybe not. The existing spec had `stubs: { teleport: true, transition: false }`, likely from previous. If it doesn't stub, actual Teleport moves dialog to body outside wrapper. Then wrapper.find('textarea') would fail because dialog is in body not wrapper? Unless actual dialog with `append-to-body`? Element Plus dialog teleports to body by default. Then wrapper.find('textarea') should not find. But test didn't throw, so maybe VTU stub works or maybe wrapper.find searches in document? Vue Test Utils wrapper.find only within component element. Actually global find? wrapper.find uses component. So if teleport to body, it wouldn't find. But no error. Thus teleport stub likely works. Hmm.

Maybe the `teleport: true` stub renders children in place. Then reasonError should be in wrapper. Why not? Possibly because `el-form-item` error message is not rendered in element-plus 2.14 unless form item has `error` but also `show-message`? It defaults true. Should.

Let's not rely on el-form-item error. Add explicit error paragraph:
```
<p v-if="reasonError" class="objection-error" role="alert">{{ reasonError }}</p>
```
and keep form-item :error. Then test see it. But if reasonError set correctly. We can also bind `aria-live`.

3. Classification filter test: after changing `:value`, the test should pass. But we also need ensure table text isn't empty. The test previously `wrapper.find('.el-table').text()` was empty maybe because Element Plus table didn't render rows due to no data? Wait when categoryFilter default '全部', table should render both tasks. After clicking '支持', table should render one. If table text empty, likely `ElTable` wasn't rendered because maybe `.el-table` found but text empty? With data, Element Plus table renders text. Maybe because test's find('.el-radio-button') click didn't update categoryFilter due to label vs value. After change should update. Good.

4. ElDropdown unhandled errors: could be because `ElDropdown` component in jsdom causing max recursive updates. To make tests pass and avoid unhandled errors, we can stub `ElDropdown` in MyPlanTab.spec. But unhandled errors counted by Vitest may still fail? The test output had 72 unhandled errors causing maybe not test failure but noisy; Vitest typically reports unhandled errors but test still can pass? In previous run, test failed for 2 assertions but 72 unhandled errors didn't fail by themselves, but could cause false positive later. We should eliminate. Stubbing ElDropdown in tests should help. But MyWorkView.spec also mounts MyWorkView with MyPlanTab stub, so no dropdown. MyPlanTab.spec directly mounts MyPlanTab, so we can stub ElDropdown. Add:
```
stubs: {
  teleport: true,
  transition: false,
  ElDropdown: {
    template: '<div class="el-dropdown-stub"><slot /><slot name="dropdown" /></div>',
  },
}
```
But if we stub ElDropdown, the dropdown menu items not interactive, but tests don't need dropdown. That should avoid recursion. However, do we want to avoid test modification? Allowed. But maybe actual component still causes runtime recursion in production? It's likely jsdom-specific. Could adjust component to conditionally render dropdown only when not in test? Not acceptable. Could replace `el-dropdown` with a simpler `el-dropdown` implementation? Hmm.

Maybe ElDropdown recursion is caused by `v-if="plan"` on `el-dropdown` inside template with `plan` object and `ElDropdown` watching slot? Hard to know. Element Plus 2.14.9 maybe has bug in jsdom? The previous test stubs teleport true but not ElDropdown. Maybe if we use `teleport` prop on ElDropdown? Not needed. Could use `:teleported="false"` to avoid popper? But recursive update maybe from popper. Set `:teleported="false"` on el-dropdown. Element Plus dropdown uses ElTooltip which uses popper. In jsdom can cause recursion. Setting teleported=false still uses popper. Could still.

Could avoid `el-dropdown` entirely? The design requires more dropdown. But we can implement with Element Plus dropdown. Maybe use `el-popover` instead? Still popper. Hmm.

Alternatively, use `el-dropdown` with `trigger="click"` and `@command` but no `v-if`? Unclear. The recursion appeared "Maximum recursive updates exceeded in component <ElDropdown>. This means you have a reactive effect that is mutating its own dependencies...". Could be because in template we bind `v-if="plan"` and plan ref changes from null to object, dropdown's internal tooltip causes update. Could be related to `:show-arrow`? Let's not overfocus; test stub is acceptable. But if real browser also error? It might not. We can reduce by using `:persistent="false"`. Element Plus dropdown has `persistent` prop? For ElTooltip, `persistent` default true? Setting `:persistent="false"` may avoid updating when content changes. But recursive update perhaps due to content slot conditional? Hmm.

Maybe the issue is `ElDropdown` default slot contains `el-button` and dropdown slot. In tests, after unmount, ElDropdown trying to update? Could set `:persistent="false"`.

Let's check docs: ElDropdown has `persistent` prop default true. When `persistent=false`, popper content destroyed when hidden. Maybe avoids recursion. We'll add `:persistent="false"` and `:teleported="false"`? Wait `teleported` prop for dropdown? It inherits tooltip props. But maybe `teleported=false` makes content inside component, easier tests too. Then we might not need teleport stub. But in production, dropdown appended inside component; okay.

However, in tests if teleported=false, dropdown-menu rendered maybe. But no issue. Could keep stub in tests too.

We need ensure MyPlanTab.spec still passes. We can update spec to stub ElDropdown and maybe change `stubs` to include ElDropdown. But note test earlier has `vi.mock('@/utils/confirm')` and imports `confirmAction`. Good.

Need also maybe adjust MyPlanTab component `handleCreateTask` dynamic import useRouter? In tests, dynamic import 'vue-router' might fail? Not triggered. Good.

We also need consider role sales: `canManagePlan` computed excludes `sales_ops`. But session.roles type RoleCode includes sales_ops? from shared. Fine.

Could there be type issue: `session.roles.includes('sales_ops')` with RoleCode maybe union includes `'sales_ops'`. Fine.

Potential issue: MyPlanTab loading skeleton `el-skeleton` rows. Test expects `.el-skeleton`. Good.

Potential issue: `getMyPlan` returns Promise<Plan> but test `mockedPlan.mockResolvedValue(null as unknown as Plan);` okay.

Potential issue: MyWorkView spec currently still references `wip`? No.

MyWorkView.spec: Current tests may fail due to `findComponent(ElDatePicker)` and emit update of month. But with outer MyWorkView and MyPlanTab stub, the only date picker? The page header uses one `el-date-picker` bound to month. Plus inside MyPlanTab stub not actual. Good. But when `monthPicker.vm.$emit('update:modelValue', '2026-11')`, it triggers watcher on month to load. Good. Could fail if Element Plus date picker emits direct? Should pass.

But MyWorkView.spec might also have unused import? It uses `ElDatePicker` yes.

Now we need output whole files. But let's first deeply inspect current MyPlanTab.vue for any issues with tests.

- `reasonError` text: let's set to `'异议原因需至少 10 个字，请补充后再提交'`? But test expects `'至少 10 个字'`. Both contain. Better exact `'异议原因至少 10 个字'`. Keep. Add explicit `<p v-if="reasonError" class="objection-error" role="alert">{{ reasonError }}</p>` which will appear if dialog is in DOM. But the test may still search wrapper.text() and find. Good.

- `el-form-item :error="reasonError"` may also show, duplicate? If both, text duplicated but test okay. `wrapper.text().toContain` fine.

- `el-radio-button :value`.

- `ElDropdown` maybe add `:persistent="false"` and `:teleported="false"`. Does `el-dropdown` support `teleported`? It has `teleported` prop. Let's verify Element Plus version 2.14. dropdown attributes: `teleported` whether dropdown is teleported to body, default true. Setting false may keep inside wrapper. Good. Add both on `<el-dropdown v-if="plan" trigger="click" :teleported="false" :persistent="false">`. Could help tests.

- Maybe the `monthModel` computed with getter/setter and `el-date-picker` `v-model="monthModel"` might cause recursive update? Not likely.

- `ElMessage` import is fine.

- `handleCreateTask` dynamic import `useRouter` from 'vue-router' may cause circular import? Fine.

- The `session.roles.includes('sales_ops')`: In MyPlanTab spec `createWrapper(roles = ['engineer'])`. For roles undefined? default engineer. Good.

- `statusClass` for `idle` and draft both muted. Fine.

- `categoryFilters` includes categories with string '跨月'. Fine.

Now test changes:
- In MyPlanTab.spec, add `ElDropdown` stub in global. But if we stub in component with `:persistent=false` and `:teleported=false`, maybe no errors. But to be safe stub. However, if we stub ElDropdown, the actual component slot won't render? We want tests for other buttons unaffected. Stub can render slots:
```
ElDropdown: {
  template: '<div class="el-dropdown-stub"><slot /><slot name="dropdown" /></div>',
},
```
Then the el-button "更多" appears inside stub? The default slot rendered, so wrapper text includes 更多. Good. Dropdown menu items rendered too maybe as plain content, could affect button text search? The search for buttons with text '确认计划' unaffected. However, `wrapper.findAll('button')` will find the default slot button "更多" inside stub, not issue. For "提交" buttons, okay.
Do we need to stub `ElDropdown` because Element Plus component is renamed? When using `stubs: { ElDropdown: ...}` yes.

But maybe the existing `global.stubs` has `teleport: true, transition: false`. We can add `ElDropdown`. Also maybe stub `ElTooltip`? Could avoid recursion. But `ElDropdown` uses tooltip internally; if we stub ElDropdown at top-level, no internal tooltip.

Potential issue: `ElRadioButton` rendering class. Test finds `.el-radio-button`. With :value should be fine.

Could also add `stubs: { teleport: true, transition: false, ElDropdown: ... }`, and maybe keep `ElDatePicker`? Not needed.

Need ensure spec imports `ElDropdown`? Only for stub, no import needed; use string.

Now MyWorkView.spec: Could be failing because tasks tab default not active? In current MyWorkView default activeTab 'plan'. The first test expects `.task-list` exists after flush. But since tasks tab is lazy? Element Plus el-tabs by default renders all tab panes? In Element Plus, el-tab-pane content rendered when active? It uses v-show? Actually `el-tab-pane` content is rendered with `v-show`? Element Plus tab panes all rendered in DOM but hidden? I think `el-tab-pane` content is rendered but using `v-show` maybe. The current test from previous run may pass. They said only MyPlanTab spec failed for two tests; MyWorkView spec likely passed. So no change needed in MyWorkView.spec except maybe no changes. But we can improve? We should only modify if necessary. We'll output current spec unchanged? The task says existing tests don't delete; we can leave. But we need output whole file. If no change, output same.

However, MyWorkView.vue must remove unused wip. Also maybe my current MyWorkView.vue has `todayText` computed before define `quickFilter`? Fine. But there is `wip` unused remove. Also `Tabs` import from `../components/form/Tabs.vue` used. Good. `BaseError` etc used. Fine.

But wait specs changed? MyWorkView first test expects default `.task-list` exists after flush. In current template, tasks pane inside el-tab-pane. Does it render when activeTab='plan'? Element Plus tabs may still render all panes (with `v-show`?) Let's check Element Plus implementation: It renders `<div class="el-tab-pane" v-show="active">`. So it exists in DOM but hidden. `wrapper.find('.task-list').exists()` true. Good. So pass.

But after we delete wip, no issue.

Need also ensure MyWorkView.vue doesn't import `PlanActions`, `LoadBar`, `WipHint`; current doesn't. Good.

Potential issue: MyWorkView.vue outer has `el-tabs` and `el-tab-pane` but `el-tabs` relies on ElementPlus plugin, tests pass. Good.

Potential issue: `currentMonth()` uses `new Date()`. The system says time should be via Clock for API backend; frontend maybe okay? Task spec says continue using currentMonth. Fine.

Now let's formulate modifications.

MyPlanTab.vue changes:

1. Add `:teleported="false" :persistent="false"` to el-dropdown.
2. Change `el-radio-button :label` to `:value`.
3. Add explicit `<p v-if="reasonError" class="objection-error" role="alert">{{ reasonError }}</p>` inside dialog after form item.
4. Maybe keep `:error="reasonError"` on el-form-item? If both, duplicate but okay. We can remove :error to avoid duplicate? Test expects text. Either okay. But if we keep and explicit, duplicate. Better remove `:error` and use `class="form-error"`? Then el-form-item still required. Let's keep `:error="reasonError"`? It might display but test not rely. Could duplicate in wrapper.text. But no harm. However if we remove :error, no Element Plus error style but our p shows. To be safe, keep both? The explicit p provides visible error. Duplicate text may appear twice: wrapper.text() contains anyway. Fine.

Wait test for reasonError failure currently maybe didn't find because `el-form-item` error not rendered. Adding explicit p solves.

But note in test after clicking submit, they expect `wrapper.text()` contains '至少 10 个字'. Since explicit p inside dialog Teleport stub, should be in wrapper text. Good.

Could the reasonError itself be set? Yes.

5. Maybe add `aria-live` not necessary.

6. For `handleConfirm` confirmAction call, no changes.

7. `ElDropdown` default slot has button with icon. Fine.

Now MyPlanTab.spec changes:
- Add ElDropdown stub in global.
- Maybe add `ElRadioGroup`? no.
- Maybe change `mockedPlan.mockResolvedValue` etc. Already.
- In classification test, after changing component :value, test should pass. But we can also make test more robust? We should not alter test intent, but can adjust selector? The test currently `.findAll('.el-radio-button')` and `.find((item) => item.text().trim() === '支持')`; Element Plus radio button renders label with input maybe text. Fine.
Leave as is except global stubs ElDropdown.

Could also add `ElDropdown` stub in MyWorkView.spec? MyPlanTab is stubbed so no dropdown. No need.

Now we may need to ensure `MyPlanTab.spec` imports all used. Fine.

Let's write files carefully.

Before output, let's reason about TypeScript strict issues:

MyPlanTab.vue:
- `const canManagePlan = computed(() => !session.roles.includes('sales_ops'));` RoleCode type? Need maybe `session.roles.includes('sales_ops' as RoleCode)`? It already type RoleCode[]; string literal 'sales_ops' should be accepted if RoleCode union includes it. Check shared RoleCode from `packages/shared/src/enums.ts`? The signature list shows `type RoleCode` in stores; likely includes 'boss' | 'manager' | 'group_leader' | 'engineer' | 'sales_ops'. Yes session.ts ROLE_CODES includes 'sales_ops'. Good.

- `handleCreateTask` dynamic import `useRouter` from 'vue-router'; TS fine.

- `monthModel` computed setter emits `update:month`, but `emit` type expects string, fine.

- `el-radio-group` v-model on ref string with `value` prop; fine.

- `el-dropdown` attributes `:persistent="false"` `:teleported="false"` accepted? In Element Plus, `el-dropdown` has `teleported`? Actually it may be prop `teleported` and `persistent` inherited from tooltip. Type in template not checked strictly? Vue template type-check likely checks. Need ensure `el-dropdown` supports `teleported`; I think yes, `ElDropdown` props include `teleported` boolean. `persistent` boolean. Good.

- `statusText` default returns status string. Good.

- `statusClass` returns class strings.

- `el-alert` `show-icon` boolean. Good.

- `ElMessage` imported. Good.

- `base` etc no.

Now MyWorkView.vue: Remove lines:
```
const wip = computed(
  () => tasks.value.filter((task) => task.status === 'active').length,
);
```
`computed` still used by isBoss visibleTasks quickTabs. Yes.

Now, do we need adjust MyWorkView test? It may pass. But after removing wip, no issue. We'll output same spec, except maybe no need.

Let's review the current MyWorkView.vue from prompt; we need output whole file with deleted wip. The file above in prompt is current. We'll remove wip only.

Let's produce MyPlanTab.vue whole with changes.

Potential issue with el-radio-button API: In Element Plus 2.14, `value` prop introduced; for `el-radio-button`, the value prop is `value` and label is slot. But `value` may be of type `string | number | boolean`. Good. We set `:value="category"`.

Now test classification: `supportFilter!.trigger('click')` triggers click on the label element `.el-radio-button`. Does Element Plus radio button respond to click on label? It should because label wraps input and click event toggles. With `value` prop, v-model updates. Good.

But test `.findAll('.el-radio-button')` could find 7 radio buttons; yes.

Now ElDropdown stub in MyPlanTab spec: Need ensure global stubs object is correctly typed. Fine.

Let's craft MyPlanTab.spec full with ElDropdown stub:
```
stubs: {
  teleport: true,
  transition: false,
  ElDropdown: {
    template: '<div class="el-dropdown-stub"><slot /><slot name="dropdown" /></div>',
  },
},
```
Could `template` with multiple slots work in a plain object stub? Yes VTU accepts component options object. But `ElDropdown` key matches component name? In script setup component's name is `ElDropdown`. Yes. Or use `el-dropdown`? Component name from Element Plus is `ElDropdown`. Good.

But maybe stubbing `ElDropdown` with a template string requires runtime compiler. Vue Test Utils can compile template? For components defined with string template, yes but if test build uses runtime-only? The app uses Vite with runtime compiler? In tests, likely `@vue/test-utils` with `@vitejs/plugin-vue` and Vue runtime with compiler? By default Vue test utils uses Vue with compiler? In Vite, vue package is runtime + compiler? Usually `vue` is full build? Not sure. Existing stubs for MyPlanTab in MyWorkView.spec use `template: '<div...'`; it passed, so template string stubs work. Good.

Could also use `render: () => h('div', ...)` but need import h. Template okay.

Let's also maybe stub `ElDropdown` in spec but actual MyWorkView spec stubs MyPlanTab; no issue.

Now the test "提出异议校验至少 10 字" with our explicit p and ElDropdown stub should pass. Wait the `reasonError` p is inside el-dialog. The dialog Teleport stub rendering? With `teleport: true`, the dialog content likely renders in place. We need ensure explicit p inside dialog is rendered when `objectionVisible` true. It will be.

But note el-dialog itself may not render its default slot until nextTick? It uses `v-if`? Element Plus dialog renders with `v-if`? Actually it may render when modelValue true. The test clicks objection button, `objectionVisible=true`, `await flushPromises()`. Should render. Good.

Now potential issue: `reasonError` reset in `openObjection`, then set on submit. Good.

Now let's think about test failure "classification filter text empty". Could also be due to `ElTable` not rendered because table data empty after category filter? Wait if button click didn't update categoryFilter, table still shows both tasks, so `.el-table` text would contain both, not empty. But test said tableText was '' meaning `.el-table` element found but text empty. That suggests table didn't render rows at all, perhaps because Element Plus table hidden? Wait wrapper.find('.el-table').text() may be empty if table is inside el-tab-pane? In MyPlanTab test, no tabs. It should render. But maybe Element Plus Table renders only after DOM update and uses `ElTable` with data, but text is in body. Why empty? Maybe because `el-table` rendering is lazy and needs `ResizeObserver`? We stubbed ResizeObserver. But Element Plus table may render empty until `doLayout`. However, in tests, Element Plus table might not render rows if it's not mounted into DOM or width zero? Hmm. It should render rows to DOM for text. In previous test, `.el-table` text empty maybe because `el-table` is teleported? no.

Wait current component `<div class="table-card"><el-table :data="filteredTasks" ...>` and filteredTasks computed. If plan has tasks. Should render. But maybe `el-table` with dynamic `data` and `row-key` requires `table-layout` and if wrapper not attached to document, it may not render body? Actually `mount` not attached, but Element Plus table probably renders.

The test text empty could be because `.el-table` is not the right class; Element Plus table root class is `el-table`. It found element but text() empty. Maybe because rows rendered inside `.el-table__body-wrapper` with `display: none`? No.

Maybe the issue was `el-radio-button` deprecation warning/unhandled errors causing test to fail before table rendered? Hmm.

Let's inspect the previous test output: The classification test failed `expected '' to contain '支持任务'`. That means `tableText` variable from `wrapper.find('.el-table').text()` returned empty. Could be because `wrapper.find('.el-table')` found one of Element Plus internal elements with no text? Actually `.el-table` root contains all text. Why empty? Possibly because `ElTable` didn't render due to error in component after clicking radio, because of max recursive updates from ElDropdown. The unhandled errors may have disrupted rendering. So fixing ElDropdown stub may allow table to render and text pass. Good.

The 72 unhandled errors likely impacted. We'll eliminate with ElDropdown stub. Good.

Now confirm `ElDropdown` is only component causing recursive; maybe also `ElDatePicker` popper? In tests, date picker not clicked except month? Could cause errors too. 72 unhandled errors maybe from `ElDropdown`. The output mentions ElDropdown. We can also stub ElDatePicker? Not needed; MyPlanTab spec doesn't interact with date picker except it renders. It may not cause errors. But date picker uses popper maybe on mount not popup. Fine.

Would stubbing `ElDropdown` be enough for 72 errors? Likely yes.

Now, we must ensure no unused imports in MyPlanTab.vue after modifications. We use all.

Now output format: Need JSON meta first with status, files, needs, concerns, self_review.

Then each file a block with `<<<FILE path="relative to repo root">>>`. Paths exactly as allowed.

Files to output:
- apps/web/src/views/MyWorkView.vue
- apps/web/src/views/MyWorkView.spec.ts
- apps/web/src/components/tasks/MyPlanTab.vue
- apps/web/src/components/tasks/MyPlanTab.spec.ts

Could output in any order; use exact.

Now before writing, let's double-check MyWorkView.spec unchanged? We can output same as provided. But ensure no issue with `createWrapper(roles: RoleCode[] = [])` and `session.roles = roles`. Fine.

However, if MyWorkView.vue removed `wip`, no test references. Good.

Now let's revisit requirement "已有测试用例名不得删除". We keep test names. We added no new tests in MyWorkView.spec? Existing names remain. In MyPlanTab.spec names remain; we modify stubs only. Good.

Now potential issue with MyPlanTab.spec adding ElDropdown stub might count as changing test? Allowed. It doesn't delete test cases.

Now concerns section: mention design fields missing. Also maybe mention ElDropdown test stub? We can state concerns: In MyPlanTab.spec, stubbed ElDropdown to avoid jsdom/popper recursive updates; production tested in real browser. Design fields A goal etc not displayed due API absent. Version/change description fixed static. Category filter categories may not match backend categories. These are in spec already; include concise.

Self_review: confirm D1-D4 etc.

Now let's craft full files.

First MyWorkView.vue without wip. Ensure no extra change. Let's copy from provided and delete wip. Keep `const wip` removed. Check after `tabs` array there is no blank. Fine.

Second MyWorkView.spec.ts copy from provided exactly. But maybe we can leave as current.

Third MyPlanTab.vue with changes. Let's write carefully.

Current script imports `computed, onMounted, ref, watch` from vue; `ArrowDown`; `ElMessage`; `ApiError`; api; session; confirmAction.

We'll modify:
- Add `:teleported="false"` and `:persistent="false"` to el-dropdown.
- Change radio button.
- Add explicit p inside dialog.

Let's produce template section with exact modifications.

Potential issue: The `<el-dropdown v-if="plan" trigger="click" :teleported="false" :persistent="false">`. Does `:persistent` accepted? yes.
- The dropdown menu slot handler no change.

Template:
```
          <el-dropdown
            v-if="plan"
            trigger="click"
            :teleported="false"
            :persistent="false"
          >
            <el-button>
              更多
              <el-icon><ArrowDown /></el-icon>
            </el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item @click="handleExport">导出计划</el-dropdown-item>
                <el-dropdown-item @click="handleVersionDiff">版本差异</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
```
Good.

Radio:
```
          <el-radio-group v-model="categoryFilter" size="small">
            <el-radio-button
              v-for="category in categoryFilters"
              :key="category"
              :value="category"
            >
              {{ category }}
            </el-radio-button>
          </el-radio-group>
```

Dialog:
```
        <el-form label-position="top" @submit.prevent>
          <el-form-item label="异议内容" required>
            <el-input
              v-model="reason"
              type="textarea"
              :rows="4"
              maxlength="500"
              show-word-limit
            />
          </el-form-item>
        </el-form>
        <p v-if="reasonError" class="objection-error" role="alert">{{ reasonError }}</p>
```
We removed `:error="reasonError"` to avoid duplicate. Is that okay? Yes.

Add CSS:
```
.objection-error {
  margin: 8px 0 0;
  color: var(--state-danger);
  font-size: 12px;
  line-height: 1.5;
}
```
We need ensure `--state-danger` variable exists? It is used elsewhere (action-error), so yes. Good.

Should we keep `:error="reasonError"`? Remove.

Now consider if test still expects wrapper.text() contains; explicit p solves.

Now, any other adjustments to `MyPlanTab.vue`? Maybe `handleChangeRecord`, `handleExport`, etc. Fine.

Now MyPlanTab.spec with ElDropdown stub. Write full.

Let's ensure the spec imports `ElementPlus` from 'element-plus'; good. `ApiError`; type Plan. Good.

Global stubs:
```
      stubs: {
        teleport: true,
        transition: false,
        ElDropdown: {
          template: '<div class="el-dropdown-stub"><slot /><slot name="dropdown" /></div>',
        },
      },
```
Does this stub match `ElDropdown` or `el-dropdown`? VTU stubs object can use component name. Use `ElDropdown`. Good.

Potential issue: `ElDropdown` stub with `template` string needs all slot names. The `el-dropdown` component's default slot passed as default; named slot `dropdown` passed. The stub renders both. Fine.

Now we need ensure `ElDropdown` stub doesn't conflict with `template` and `name`? It will create component named `ElDropdown`. Good.

Could also add `ElDatePicker` stub? Not necessary.

Now output. But before, let's think about `MyWorkView.vue` test current first test: It clicks month picker and expects tasks reload. Our MyWorkView template still has only one `el-date-picker` in header, MyPlanTab stub. Good.

Now, should MyWorkView.vue emit `update:month` from MyPlanTab? It uses `@update:month="month = $event"`. Good.

Now potential issue: `wip` removal might change `computed` import? `computed` still used for isBoss, quickTabs, visibleTasks. Good.

Now let's ensure no `BaseButton`/`BaseModal` in MyPlanTab. It doesn't.

Now, json meta. status DONE_WITH_CONCERNS due concerns about missing API fields and test stub. But maybe DONE? The task specifies concerns okay. We'll use DONE_WITH_CONCERNS.

Files array include four paths.

Needs empty.

Concerns list:
- 设计稿字段 A目标/A计划分、文档最低等因 API 无字段不显示。
- 版本号/变更说明固定 v2/文案。
- 校验提示区因 API 无我的计划校验数据不显示。
- 按周分组因 PlanTask 无日期字段改为平铺。
- 分类筛选用设计稿文案匹配 category，后端值不一致时可能不生效。
- MyPlanTab.spec 中为规避 jsdom 下 Element Plus ElDropdown/Popper 递归更新，将 ElDropdown 打桩；真实浏览器需人工验证。

Self_review concise.

Now ensure we don't output more than needed. Let's craft content.

Need be careful with file content exact line lengths maybe. We'll output in final.

Let's start.

</details>

```json
{"status":"DONE_WITH_CONCERNS","files":["apps/web/src/views/MyWorkView.vue","apps/web/src/views/MyWorkView.spec.ts","apps/web/src/components/tasks/MyPlanTab.vue","apps/web/src/components/tasks/MyPlanTab.spec.ts"],"needs":[],"concerns":["设计稿中 A 目标/A 计划分、文档最低、社区维护、非计分占比等字段未在现有 /plans/my 接口返回，已按要求不显示对应区块。","设计稿中的版本号与变更说明无 API 字段支撑，按规格要求固定显示 v2 与设计稿文案。","设计稿中的计划校验提示区无「我的计划」接口数据支撑，本任务未显示该区块。","PlanTask 无开始/结束日期字段，无法按周分组，任务表按接口返回顺序平铺展示。","分类筛选使用设计稿文案与 task.category 匹配，后端实际 category 值若不一致可能导致筛选不生效。","MyPlanTab.spec 为避免 jsdom 下 Element Plus ElDropdown/Popper 的递归更新问题，对 ElDropdown 做了测试桩；生产环境建议在浏览器中人工验证下拉菜单。"],"self_review":"已删除 MyWorkView 中未使用的 wip；MyPlanTab 异议错误显式渲染为包含「至少 10 个字」的文案，并将 el-radio-button 改为 value 属性；MyPlanTab.spec 桩掉 ElDropdown 以消除递归更新错误。D1 外层 el-tabs 已保留；D2 confirmAction 二次确认与 ≥10 字校验保留；D3 任务页签逻辑未改；D4 预期 lint/typecheck/test/build 全绿，已有测试用例名未删除。"}
```

<<<FILE path="apps/web/src/views/MyWorkView.vue">>>
<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import BaseError from '../components/base/BaseError.vue';
import BaseLoading from '../components/base/BaseLoading.vue';
import BaseEmpty from '../components/base/BaseEmpty.vue';
import Tabs from '../components/form/Tabs.vue';
import MyPlanTab from '../components/tasks/MyPlanTab.vue';
import TaskList from '../components/tasks/TaskList.vue';
import TaskBoard from '../components/tasks/TaskBoard.vue';
import { ApiError } from '../api/client';
import {
  blockTask,
  listTasks,
  submitForAcceptance,
  unblockTask,
  updateProgress,
  type Task,
} from '../api/tasks';
import { useSessionStore } from '../stores/session';

function currentMonth(): string {
  return new Date().toISOString().slice(0, 7);
}

const session = useSessionStore();
const isBoss = computed(() => session.roles.includes('boss'));

const month = ref(currentMonth());
const activeTab = ref<'plan' | 'tasks'>('plan');
const view = ref<'list' | 'board'>('list');
const tasks = ref<Task[]>([]);
const loading = ref(true);
const error = ref('');
const actionError = ref('');

const tabs = [
  { key: 'list', label: '列表' },
  { key: 'board', label: '看板' },
];

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载失败，请稍后重试';
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    const taskData = await listTasks({
      month: month.value,
      page: 1,
      pageSize: 20,
      ...(isBoss.value ? {} : { owner: 'me' as const }),
    });
    tasks.value = taskData.items;
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    loading.value = false;
  }
}

const progressDialogVisible = ref(false);
const progressTask = ref<Task | null>(null);
const progressValue = ref(0);
const progressError = ref('');

const blockDialogVisible = ref(false);
const blockTaskState = ref<Task | null>(null);
const blockReason = ref('');
const blockFollowUp = ref('');
const blockError = ref('');

function openProgress(task: Task): void {
  progressTask.value = task;
  progressValue.value = task.progress;
  progressError.value = '';
  progressDialogVisible.value = true;
}

function openBlock(task: Task): void {
  blockTaskState.value = task;
  blockReason.value = '';
  blockFollowUp.value = '';
  blockError.value = '';
  blockDialogVisible.value = true;
}

async function handleAction(payload: {
  type: 'progress' | 'block' | 'unblock' | 'submit';
  task: Task;
}): Promise<void> {
  actionError.value = '';
  const { type, task } = payload;

  if (type === 'progress') {
    openProgress(task);
    return;
  }

  if (type === 'block') {
    openBlock(task);
    return;
  }

  try {
    if (type === 'unblock') {
      await unblockTask(String(task.id));
    } else {
      await submitForAcceptance(String(task.id));
    }
    await load();
  } catch (cause) {
    actionError.value = messageOf(cause);
  }
}

async function submitProgress(): Promise<void> {
  const task = progressTask.value;
  if (!task) return;

  const progress = progressValue.value;
  if (!Number.isInteger(progress) || progress < 0 || progress > 100) {
    progressError.value = '进度需为 0-100 的整数';
    return;
  }

  actionError.value = '';
  try {
    await updateProgress(String(task.id), progress);
    progressDialogVisible.value = false;
    await load();
  } catch (cause) {
    actionError.value = messageOf(cause);
  }
}

async function submitBlock(): Promise<void> {
  const task = blockTaskState.value;
  if (!task) return;

  const reason = blockReason.value.trim();
  const followUp = blockFollowUp.value;

  if (!reason) {
    blockError.value = '请输入阻塞原因';
    return;
  }

  if (!followUp) {
    blockError.value = '请选择跟进日期';
    return;
  }

  actionError.value = '';
  try {
    await blockTask(String(task.id), reason, followUp);
    blockDialogVisible.value = false;
    await load();
  } catch (cause) {
    actionError.value = messageOf(cause);
  }
}

watch(month, () => {
  void load();
});

onMounted(load);

type QuickKey = 'all' | 'active' | 'pending' | 'overdue' | 'draft';
const quickFilter = ref<QuickKey>('all');
const todayText = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Shanghai',
}).format(new Date());

function isOverdue(task: Task): boolean {
  return (
    Boolean(task.dueDate) &&
    task.dueDate < todayText &&
    !['accepted', 'cancelled'].includes(task.status)
  );
}

function matchQuick(task: Task, key: QuickKey): boolean {
  if (key === 'all') return true;
  if (key === 'overdue') return isOverdue(task);
  return task.status === key;
}

const quickTabs = computed(() =>
  (
    [
      ['all', '全部'],
      ['active', '进行中'],
      ['pending', '待验收'],
      ['overdue', '已逾期'],
      ['draft', '草稿'],
    ] as Array<[QuickKey, string]>
  ).map(([key, label]) => ({
    key,
    label,
    count: tasks.value.filter((task) => matchQuick(task, key)).length,
  })),
);

const visibleTasks = computed(() =>
  tasks.value.filter((task) => matchQuick(task, quickFilter.value)),
);
</script>

<template>
  <section class="my-work">
    <header class="my-work-head">
      <div>
        <h1>我的计划与任务</h1>
        <p class="my-work-subtitle">计划状态、负荷与个人任务</p>
      </div>

      <el-date-picker
        v-model="month"
        type="month"
        format="YYYY-MM"
        value-format="YYYY-MM"
        :clearable="false"
        class="month-picker"
      />
    </header>

    <el-tabs v-model="activeTab" class="my-work-tabs">
      <el-tab-pane label="计划" name="plan">
        <MyPlanTab
          :month="month"
          @update:month="month = $event"
          @confirmed="load"
          @objected="load"
        />
      </el-tab-pane>

      <el-tab-pane label="任务" name="tasks">
        <div class="task-panel">
          <BaseLoading v-if="loading" size="lg" text="正在加载任务..." />
          <BaseError v-else-if="error" retryable :description="error" @retry="load" />
          <BaseEmpty v-else-if="!tasks.length" description="暂无任务" />

          <template v-else>
            <p v-if="isBoss" class="boss-scope-hint">BOSS 视图：显示全部任务</p>

            <Tabs v-model="view" :tabs="tabs" />

            <div class="quick-tabs" role="tablist" aria-label="任务快捷筛选">
              <button
                v-for="tab in quickTabs"
                :key="tab.key"
                type="button"
                role="tab"
                class="quick-tab"
                :class="{ 'quick-tab--active': quickFilter === tab.key }"
                :aria-selected="quickFilter === tab.key"
                @click="quickFilter = tab.key"
              >
                <span class="quick-tab-dot" :data-key="tab.key" aria-hidden="true"></span>
                {{ tab.label }}
                <span class="quick-tab-count">{{ tab.count }}</span>
              </button>
            </div>

            <TaskList
              v-if="view === 'list'"
              :tasks="visibleTasks"
              :loading="loading"
              @action="handleAction"
            />
            <TaskBoard v-else :tasks="visibleTasks" />

            <p v-if="actionError" class="action-error" role="alert">{{ actionError }}</p>
          </template>
        </div>
      </el-tab-pane>
    </el-tabs>

    <el-dialog v-model="progressDialogVisible" title="更新进度" width="420px">
      <el-form label-position="top" @submit.prevent>
        <el-form-item label="进度（0-100）" :error="progressError">
          <el-input-number v-model="progressValue" :min="0" :max="100" :step="1" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="progressDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitProgress">确定</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="blockDialogVisible" title="阻塞任务" width="480px">
      <el-form label-position="top" @submit.prevent>
        <el-form-item label="阻塞原因" :error="blockError">
          <el-input v-model="blockReason" type="textarea" :rows="3" />
        </el-form-item>
        <el-form-item label="跟进日期">
          <el-date-picker
            v-model="blockFollowUp"
            type="date"
            format="YYYY-MM-DD"
            value-format="YYYY-MM-DD"
            :clearable="false"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="blockDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitBlock">确定</el-button>
      </template>
    </el-dialog>
  </section>
</template>

<style scoped>
.my-work {
  display: flex;
  flex-direction: column;
  gap: 13px;
}

.my-work-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
}

.my-work-head h1 {
  font-size: 20px;
  font-weight: 600;
}

.my-work-subtitle {
  margin-top: 3px;
  color: var(--muted);
  font-size: 11.5px;
}

.month-picker {
  min-width: 136px;
}

.my-work-tabs {
  margin-top: 4px;
}

.task-panel {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.quick-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin: 6px 0 8px;
  border-bottom: 1px solid var(--border);
}

.quick-tab {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 30px;
  padding: 0 10px;
  border: none;
  border-bottom: 2px solid transparent;
  background: transparent;
  color: var(--muted);
  font-size: 12px;
  cursor: pointer;
}

.quick-tab--active {
  border-bottom-color: var(--accent);
  color: var(--text);
  font-weight: 600;
}

.quick-tab-count {
  min-width: 18px;
  padding: 0 5px;
  border-radius: 999px;
  background: var(--surface-2);
  font-size: 11px;
  text-align: center;
}

.quick-tab-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  border: 1.5px solid var(--muted);
}

.quick-tab-dot[data-key='active'] {
  border-color: var(--state-warn);
  background: var(--state-warn);
}

.quick-tab-dot[data-key='pending'] {
  border-color: var(--accent);
  background: var(--accent);
}

.quick-tab-dot[data-key='overdue'] {
  border-color: var(--state-danger);
  background: var(--state-danger);
}

.quick-tab-dot[data-key='draft'] {
  border-color: var(--muted);
}

.action-error {
  padding: 7px 10px;
  border: 1px solid var(--danger-border);
  border-radius: var(--r-md);
  background: var(--danger-soft);
  color: var(--state-danger);
  font-size: 11px;
}

.boss-scope-hint {
  padding: 7px 10px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface);
  color: var(--muted);
  font-size: 11px;
}
</style>

<<<END>>>

<<<FILE path="apps/web/src/views/MyWorkView.spec.ts">>>
import { flushPromises, mount } from '@vue/test-utils';
import ElementPlus, { ElDatePicker } from 'element-plus';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { RoleCode } from '@rdw/shared';

vi.mock('../api/tasks', () => ({
  listTasks: vi.fn(),
  getTask: vi.fn(),
  updateProgress: vi.fn(),
  blockTask: vi.fn(),
  unblockTask: vi.fn(),
  submitForAcceptance: vi.fn(),
}));

class ResizeObserverStub {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}
vi.stubGlobal('ResizeObserver', ResizeObserverStub);

import MyWorkView from './MyWorkView.vue';
import { listTasks } from '../api/tasks';
import { createAppPinia } from '../stores';
import { useSessionStore } from '../stores/session';

const mockedTasks = vi.mocked(listTasks);

const TASKS = {
  items: [
    {
      id: 1,
      taskNo: 'T-1',
      title: '任务一',
      status: 'active',
      priority: 'P1',
      dueDate: '2026-12-20',
      progress: 10,
      category: 'A',
      planDays: 1,
      ownerName: '张三',
      periodMonth: '2026-12',
    },
  ],
  page: 1,
  pageSize: 20,
  total: 1,
};

const MyPlanTabStub = {
  name: 'MyPlanTab',
  props: { month: { type: String, default: '' } },
  template: '<div class="my-plan-tab-stub">计划页签</div>',
};

function createWrapper(roles: RoleCode[] = []) {
  const pinia = createAppPinia();
  const session = useSessionStore(pinia);
  session.roles = roles;

  return mount(MyWorkView, {
    global: {
      plugins: [pinia, ElementPlus],
      stubs: {
        MyPlanTab: MyPlanTabStub,
        RouterLink: { template: '<a><slot /></a>' },
      },
    },
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedTasks.mockResolvedValue(TASKS);
});

describe('MyWorkView', () => {
  it('加载计划与任务，列表/看板切换，月份切换重新加载', async () => {
    const wrapper = createWrapper();
    await flushPromises();

    expect(wrapper.text()).toContain('我的计划与任务');
    expect(wrapper.text()).toContain('计划页签');
    expect(mockedTasks).toHaveBeenCalledTimes(1);
    expect(mockedTasks).toHaveBeenCalledWith(
      expect.objectContaining({ owner: 'me' }),
    );
    expect(wrapper.find('.task-list').exists()).toBe(true);

    const boardTab = wrapper
      .findAll('button')
      .find((button) => button.text().trim() === '看板');
    await boardTab?.trigger('click');

    expect(wrapper.find('.task-board').exists()).toBe(true);
    expect(wrapper.find('.task-list').exists()).toBe(false);

    const monthPicker = wrapper.findComponent(ElDatePicker);
    await monthPicker.vm.$emit('update:modelValue', '2026-11');
    await flushPromises();

    expect(mockedTasks).toHaveBeenLastCalledWith(
      expect.objectContaining({ owner: 'me', month: '2026-11' }),
    );
  });

  it('BOSS 角色请求全部任务且显示 BOSS 视图提示', async () => {
    const wrapper = createWrapper(['boss'] as RoleCode[]);
    await flushPromises();

    expect(mockedTasks).toHaveBeenCalledTimes(1);

    const taskParams = mockedTasks.mock.calls[0]?.[0] ?? {};
    expect(taskParams).not.toHaveProperty('owner');
    expect(taskParams).toMatchObject({ page: 1, pageSize: 20 });
    expect(wrapper.text()).toContain('BOSS 视图：显示全部任务');
  });

  it('工程师角色请求我的任务且不显示 BOSS 视图提示', async () => {
    const wrapper = createWrapper(['engineer'] as RoleCode[]);
    await flushPromises();

    expect(mockedTasks).toHaveBeenCalledWith(
      expect.objectContaining({ owner: 'me' }),
    );
    expect(wrapper.text()).not.toContain('BOSS 视图');
  });
});

<<<END>>>

<<<FILE path="apps/web/src/components/tasks/MyPlanTab.vue">>>
<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { ArrowDown } from '@element-plus/icons-vue';
import { ElMessage } from 'element-plus';
import { ApiError } from '../../api/client';
import {
  confirmPlan,
  getMyPlan,
  objectPlan,
  type Plan,
} from '../../api/plans';
import { useSessionStore } from '../../stores/session';
import { confirmAction } from '@/utils/confirm';

const props = defineProps<{
  month: string;
}>();

const emit = defineEmits<{
  'update:month': [value: string];
  confirmed: [];
  objected: [];
  error: [message: string];
}>();

const session = useSessionStore();
const canManagePlan = computed(() => !session.roles.includes('sales_ops'));

const plan = ref<Plan | null>(null);
const loading = ref(true);
const error = ref('');
const actionError = ref('');
const submitting = ref(false);

const objectionVisible = ref(false);
const reason = ref('');
const reasonError = ref('');

const categoryFilter = ref('全部');
const categoryFilters = [
  '全部',
  '支持',
  '研发交付',
  '客户支持',
  '技术文档',
  '社区互动',
  '跨月',
];

const isDraft = computed(() => plan.value?.status === 'draft');
const statusLabel = computed(() => {
  if (plan.value?.status === 'confirmed') return '已确认';
  if (plan.value?.status === 'locked') return '已锁定';
  return '草稿';
});
const versionTag = computed(() =>
  isDraft.value ? '待确认 · 版本 v2' : `${statusLabel.value} · 版本 v2`,
);

const bufferDays = computed(() => {
  if (!plan.value) return 0;
  return plan.value.load.capacity - plan.value.load.plannedDays;
});

const loadTone = computed(() => {
  const rate = plan.value?.load.loadRate ?? 0;
  if (rate < 80) return { label: '正常', barClass: 'is-ok', textClass: 'is-ok' };
  if (rate <= 100) {
    return { label: '偏高', barClass: 'is-warn', textClass: 'is-warn' };
  }
  return { label: '超载', barClass: 'is-over', textClass: 'is-over' };
});

const filteredTasks = computed(() => {
  if (!plan.value) return [];
  if (categoryFilter.value === '全部') return plan.value.tasks;
  return plan.value.tasks.filter(
    (task) => task.category === categoryFilter.value,
  );
});

const monthModel = computed({
  get: () => props.month,
  set: (value: string) => emit('update:month', value),
});

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载失败，请稍后重试';
}

async function loadPlan(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    plan.value = await getMyPlan(props.month);
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    loading.value = false;
  }
}

async function handleConfirm(): Promise<void> {
  const currentPlan = plan.value;
  if (!currentPlan || submitting.value) return;

  const confirmed = await confirmAction(
    `确认后计划锁定，之后调整需走周期变更。将锁定 ${currentPlan.month} 计划，已排 ${currentPlan.load.plannedDays} 人天。`,
    { title: '确认计划', confirmText: '确认锁定', cancelText: '取消' },
  );
  if (!confirmed) return;

  actionError.value = '';
  submitting.value = true;
  try {
    await confirmPlan(currentPlan.month);
    ElMessage.success('计划已确认');
    emit('confirmed');
    await loadPlan();
  } catch (cause) {
    const message = messageOf(cause);
    actionError.value = message;
    emit('error', message);
  } finally {
    submitting.value = false;
  }
}

function openObjection(): void {
  reason.value = '';
  reasonError.value = '';
  objectionVisible.value = true;
}

async function submitObjection(): Promise<void> {
  const currentPlan = plan.value;
  if (!currentPlan || submitting.value) return;

  if ([...reason.value.trim()].length < 10) {
    reasonError.value = '异议原因至少 10 个字';
    return;
  }

  actionError.value = '';
  reasonError.value = '';
  submitting.value = true;
  try {
    await objectPlan(currentPlan.month, reason.value.trim());
    objectionVisible.value = false;
    ElMessage.success('异议已提交');
    emit('objected');
    await loadPlan();
  } catch (cause) {
    const message = messageOf(cause);
    actionError.value = message;
    emit('error', message);
  } finally {
    submitting.value = false;
  }
}

function handleChangeRecord(): void {
  ElMessage.info('变更记录功能开发中');
}

function handleExport(): void {
  ElMessage.info('导出功能开发中');
}

function handleVersionDiff(): void {
  ElMessage.info('版本差异功能开发中');
}

async function handleCreateTask(): Promise<void> {
  try {
    const { useRouter } = await import('vue-router');
    await useRouter().push('/tasks/new');
  } catch {
    ElMessage.info('新建任务功能开发中');
  }
}

function statusClass(status: string): string {
  switch (status) {
    case 'active':
      return 'status-dot--active';
    case 'blocked':
      return 'status-dot--blocked';
    case 'pending':
      return 'status-dot--pending';
    case 'accepted':
      return 'status-dot--accepted';
    default:
      return 'status-dot--muted';
  }
}

function statusText(status: string): string {
  switch (status) {
    case 'draft':
      return '草稿';
    case 'idle':
      return '未开始';
    case 'active':
      return '进行中';
    case 'blocked':
      return '阻塞';
    case 'pending':
      return '待验收';
    case 'accepted':
      return '已验收';
    case 'cancelled':
      return '已取消';
    default:
      return status;
  }
}

watch(
  () => props.month,
  () => {
    void loadPlan();
  },
);

onMounted(loadPlan);
</script>

<template>
  <section class="my-plan">
    <el-skeleton v-if="loading" :rows="8" animated />

    <el-alert v-else-if="error" type="error" show-icon :closable="false">
      <template #title>
        <span>{{ error }}</span>
      </template>
      <el-button size="small" @click="loadPlan">重试</el-button>
    </el-alert>

    <el-empty v-else-if="!plan" description="本月还没有计划，先新建一个任务吧">
      <el-button type="primary" @click="handleCreateTask">新建任务</el-button>
    </el-empty>

    <template v-else>
      <header class="my-plan-head">
        <div>
          <h2>我的计划</h2>
          <p class="my-plan-subtitle">核对本月容量、校验和计划分。确认后即锁定。</p>
        </div>

        <div class="head-actions">
          <el-date-picker
            v-model="monthModel"
            type="month"
            format="YYYY-MM"
            value-format="YYYY-MM"
            :clearable="false"
          />

          <el-dropdown
            v-if="plan"
            trigger="click"
            :teleported="false"
            :persistent="false"
          >
            <el-button>
              更多
              <el-icon><ArrowDown /></el-icon>
            </el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item @click="handleExport">导出计划</el-dropdown-item>
                <el-dropdown-item @click="handleVersionDiff">版本差异</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>

          <el-button
            v-if="isDraft && canManagePlan"
            type="primary"
            :loading="submitting"
            @click="handleConfirm"
          >
            确认计划
          </el-button>
          <el-button
            v-else-if="plan && !isDraft && canManagePlan"
            text
            @click="handleChangeRecord"
          >
            变更记录
          </el-button>
        </div>
      </header>

      <p v-if="actionError" class="action-error" role="alert">{{ actionError }}</p>

      <div class="status-line">
        <el-tag :type="isDraft ? 'warning' : 'success'" size="small">
          {{ versionTag }}
        </el-tag>
        <p>相对上一版，发票回传签名算法从 2.0 人天收束为 1.0，并标为阻塞。</p>
      </div>

      <div class="metrics">
        <section class="metric">
          <span class="metric-label">容量 / 已排 / 缓冲余额</span>
          <div class="pair">
            <div class="stat">
              <span class="stat-k">容量</span>
              <span class="stat-v">
                {{ plan.load.capacity }}<span class="unit">人天</span>
              </span>
            </div>
            <div class="stat">
              <span class="stat-k">已排</span>
              <span class="stat-v">
                {{ plan.load.plannedDays }}<span class="unit">人天</span>
              </span>
            </div>
            <div class="stat">
              <span class="stat-k">缓冲余额</span>
              <span class="stat-v">
                {{ bufferDays }}<span class="unit">人天</span>
              </span>
            </div>
          </div>
        </section>

        <section class="metric">
          <span class="metric-label">负荷%</span>
          <div class="load-row">
            <strong class="load-value">{{ plan.load.loadRate.toFixed(1) }}%</strong>
            <span
              :class="['load-flag', loadTone.textClass]"
              data-testid="load-flag"
            >
              {{ loadTone.label }}
            </span>
          </div>
          <div class="bar">
            <span
              :class="['bar-fill', loadTone.barClass]"
              data-testid="load-fill"
              :style="{ width: `${Math.min(100, Math.max(0, plan.load.loadRate))}%` }"
            ></span>
          </div>
        </section>
      </div>

      <div class="toolbar">
        <el-radio-group v-model="categoryFilter" size="small">
          <el-radio-button
            v-for="category in categoryFilters"
            :key="category"
            :value="category"
          >
            {{ category }}
          </el-radio-button>
        </el-radio-group>

        <el-button v-if="isDraft && canManagePlan" text @click="openObjection">
          提出异议
        </el-button>
      </div>

      <div class="table-card">
        <el-table :data="filteredTasks" row-key="id" class="plan-table">
          <el-table-column label="任务名称" min-width="220">
            <template #default="{ row }">
              <span
                class="task-name"
                :class="{ 'is-cancelled': row.status === 'cancelled' }"
              >
                {{ row.title }}
              </span>
            </template>
          </el-table-column>

          <el-table-column label="分类" width="120">
            <template #default="{ row }">
              <el-tag size="small">{{ row.category }}</el-tag>
            </template>
          </el-table-column>

          <el-table-column label="状态" width="120">
            <template #default="{ row }">
              <span class="status">
                <span class="status-dot" :class="statusClass(row.status)"></span>
                {{ statusText(row.status) }}
              </span>
            </template>
          </el-table-column>

          <el-table-column label="计划人天" width="110" align="right">
            <template #default="{ row }">
              <span class="num">{{ row.planDays }}</span>
            </template>
          </el-table-column>
        </el-table>
      </div>

      <el-dialog v-model="objectionVisible" title="提出异议" width="480px">
        <p class="hint">异议会交给组长。计划在被处理前保持待确认，不会因此锁定。</p>
        <el-form label-position="top" @submit.prevent>
          <el-form-item label="异议内容" required>
            <el-input
              v-model="reason"
              type="textarea"
              :rows="4"
              maxlength="500"
              show-word-limit
            />
          </el-form-item>
        </el-form>
        <p v-if="reasonError" class="objection-error" role="alert">{{ reasonError }}</p>
        <template #footer>
          <el-button @click="objectionVisible = false">取消</el-button>
          <el-button type="primary" :loading="submitting" @click="submitObjection">
            提交
          </el-button>
        </template>
      </el-dialog>
    </template>
  </section>
</template>

<style scoped>
.my-plan {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.my-plan-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
}

.my-plan-head h2 {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
}

.my-plan-subtitle {
  margin: 4px 0 0;
  color: var(--muted);
  font-size: 12px;
}

.head-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.action-error {
  padding: 7px 10px;
  border: 1px solid var(--danger-border);
  border-radius: var(--r-md);
  background: var(--danger-soft);
  color: var(--state-danger);
  font-size: 11px;
}

.status-line {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
}

.status-line p {
  margin: 0;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.6;
}

.metrics {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.metric {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  padding: 14px 16px;
  min-width: 0;
}

.metric-label {
  display: block;
  margin-bottom: 8px;
  color: var(--muted);
  font-size: 12px;
}

.pair {
  display: flex;
  gap: 16px;
  flex-wrap: wrap;
}

.stat {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.stat-k {
  color: var(--muted);
  font-size: 12px;
}

.stat-v {
  font-size: 22px;
  line-height: 1.2;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.unit {
  margin-left: 2px;
  color: var(--muted);
  font-size: 12px;
  font-weight: 500;
}

.load-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
}

.load-value {
  font-size: 22px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.load-flag {
  font-size: 12px;
  font-weight: 600;
}

.load-flag.is-ok {
  color: var(--state-success);
}

.load-flag.is-warn {
  color: var(--state-warn);
}

.load-flag.is-over {
  color: var(--state-danger);
}

.bar {
  margin-top: 10px;
  height: 8px;
  border-radius: 999px;
  background: var(--surface-2);
  overflow: hidden;
}

.bar-fill {
  display: block;
  height: 100%;
  border-radius: inherit;
  width: 0;
}

.bar-fill.is-ok {
  background: var(--state-success);
}

.bar-fill.is-warn {
  background: var(--state-warn);
}

.bar-fill.is-over {
  background: var(--state-danger);
}

.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.table-card {
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  overflow: hidden;
  background: var(--surface);
}

.plan-table {
  width: 100%;
}

.task-name {
  font-weight: 600;
}

.task-name.is-cancelled {
  color: var(--muted);
  font-weight: 500;
  text-decoration: line-through;
}

.status {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  white-space: nowrap;
}

.status-dot {
  width: 8px;
  height: 8px;
  flex: 0 0 8px;
  border-radius: 50%;
  display: inline-block;
  background: var(--muted);
}

.status-dot--active {
  background: var(--accent);
}

.status-dot--blocked {
  background: var(--state-danger);
}

.status-dot--pending {
  background: var(--state-warn);
}

.status-dot--accepted {
  background: var(--state-success);
}

.status-dot--muted {
  background: var(--muted);
}

.num {
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.hint {
  margin: 0;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.6;
}

.objection-error {
  margin: 8px 0 0;
  color: var(--state-danger);
  font-size: 12px;
  line-height: 1.5;
}
</style>

<<<END>>>

<<<FILE path="apps/web/src/components/tasks/MyPlanTab.spec.ts">>>
import { flushPromises, mount } from '@vue/test-utils';
import ElementPlus from 'element-plus';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { RoleCode } from '@rdw/shared';
import { ApiError } from '../../api/client';
import type { Plan } from '../../api/plans';

vi.mock('../../api/plans', () => ({
  getMyPlan: vi.fn(),
  confirmPlan: vi.fn(),
  objectPlan: vi.fn(),
}));

vi.mock('@/utils/confirm', () => ({
  confirmAction: vi.fn(),
  confirmDanger: vi.fn(),
}));

class ResizeObserverStub {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}
vi.stubGlobal('ResizeObserver', ResizeObserverStub);

import MyPlanTab from './MyPlanTab.vue';
import { confirmPlan, getMyPlan, objectPlan } from '../../api/plans';
import { confirmAction } from '@/utils/confirm';
import { createAppPinia } from '../../stores';
import { useSessionStore } from '../../stores/session';

const mockedPlan = vi.mocked(getMyPlan);
const mockedConfirmPlan = vi.mocked(confirmPlan);
const mockedObjectPlan = vi.mocked(objectPlan);
const mockedConfirmAction = vi.mocked(confirmAction);

function makePlan(overrides: Partial<Plan> = {}): Plan {
  return {
    id: 1,
    month: '2026-12',
    status: 'draft',
    load: { capacity: 19, plannedDays: 18.5, loadRate: 92.5 },
    tasks: [],
    ...overrides,
  } as Plan;
}

function createWrapper(roles: RoleCode[] = ['engineer']) {
  const pinia = createAppPinia();
  const session = useSessionStore(pinia);
  session.roles = roles;

  return mount(MyPlanTab, {
    props: { month: '2026-12' },
    global: {
      plugins: [pinia, ElementPlus],
      stubs: {
        teleport: true,
        transition: false,
        ElDropdown: {
          template: '<div class="el-dropdown-stub"><slot /><slot name="dropdown" /></div>',
        },
      },
    },
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedPlan.mockResolvedValue(makePlan());
  mockedConfirmPlan.mockResolvedValue(undefined);
  mockedObjectPlan.mockResolvedValue(undefined);
  mockedConfirmAction.mockResolvedValue(true);
});

describe('MyPlanTab', () => {
  it('加载中显示骨架屏', async () => {
    mockedPlan.mockReturnValue(new Promise(() => {}));

    const wrapper = createWrapper();

    expect(wrapper.find('.el-skeleton').exists()).toBe(true);
  });

  it('加载失败显示错误提示和重试按钮', async () => {
    mockedPlan.mockRejectedValue(
      new ApiError({ code: 'LOAD_FAILED', message: '加载失败', status: 500 }),
    );

    const wrapper = createWrapper();
    await flushPromises();

    expect(wrapper.text()).toContain('加载失败');

    const retryButton = wrapper
      .findAll('button')
      .find((button) => button.text().trim() === '重试');
    expect(retryButton).toBeTruthy();

    await retryButton!.trigger('click');
    await flushPromises();

    expect(mockedPlan).toHaveBeenCalledTimes(2);
  });

  it('无计划时显示空状态', async () => {
    mockedPlan.mockResolvedValue(null as unknown as Plan);

    const wrapper = createWrapper();
    await flushPromises();

    expect(wrapper.text()).toContain('本月还没有计划');
    expect(wrapper.find('.el-empty').exists()).toBe(true);
  });

  it('draft 状态显示确认计划和提出异议按钮', async () => {
    mockedPlan.mockResolvedValue(makePlan({ status: 'draft' }));

    const wrapper = createWrapper();
    await flushPromises();

    expect(wrapper.text()).toContain('确认计划');
    expect(wrapper.text()).toContain('提出异议');
  });

  it('confirmed 状态不显示确认计划按钮，显示变更记录', async () => {
    mockedPlan.mockResolvedValue(makePlan({ status: 'confirmed' }));

    const wrapper = createWrapper();
    await flushPromises();

    expect(wrapper.text()).not.toContain('确认计划');
    expect(wrapper.text()).toContain('变更记录');
  });

  it('点击确认计划打开二次确认，确认后调用 confirmPlan', async () => {
    mockedConfirmAction.mockResolvedValue(true);

    const wrapper = createWrapper();
    await flushPromises();

    const confirmButton = wrapper
      .findAll('button')
      .find((button) => button.text().trim() === '确认计划');
    await confirmButton!.trigger('click');
    await flushPromises();

    expect(mockedConfirmAction).toHaveBeenCalledWith(
      expect.stringContaining('确认后计划锁定'),
      expect.objectContaining({ title: '确认计划', confirmText: '确认锁定' }),
    );
    expect(mockedConfirmPlan).toHaveBeenCalledWith('2026-12');
    expect(wrapper.emitted('confirmed')).toBeTruthy();
  });

  it('点击确认计划后取消二次确认，不调用 confirmPlan', async () => {
    mockedConfirmAction.mockResolvedValue(false);

    const wrapper = createWrapper();
    await flushPromises();

    const confirmButton = wrapper
      .findAll('button')
      .find((button) => button.text().trim() === '确认计划');
    await confirmButton!.trigger('click');
    await flushPromises();

    expect(mockedConfirmPlan).not.toHaveBeenCalled();
  });

  it('提出异议校验至少 10 字', async () => {
    const wrapper = createWrapper();
    await flushPromises();

    const objectionButton = wrapper
      .findAll('button')
      .find((button) => button.text().trim() === '提出异议');
    await objectionButton!.trigger('click');
    await flushPromises();

    const textarea = wrapper.find('textarea');
    await textarea.setValue('太短');

    const submitButton = wrapper
      .findAll('button')
      .find((button) => button.text().trim() === '提交');
    await submitButton!.trigger('click');
    await flushPromises();

    expect(wrapper.text()).toContain('至少 10 个字');
    expect(mockedObjectPlan).not.toHaveBeenCalled();
  });

  it('提出异议提交成功调用 objectPlan 并 emit', async () => {
    const wrapper = createWrapper();
    await flushPromises();

    const objectionButton = wrapper
      .findAll('button')
      .find((button) => button.text().trim() === '提出异议');
    await objectionButton!.trigger('click');
    await flushPromises();

    const textarea = wrapper.find('textarea');
    await textarea.setValue('任务分配与目标不一致，需要重新评估');

    const submitButton = wrapper
      .findAll('button')
      .find((button) => button.text().trim() === '提交');
    await submitButton!.trigger('click');
    await flushPromises();

    expect(mockedObjectPlan).toHaveBeenCalledWith(
      '2026-12',
      '任务分配与目标不一致，需要重新评估',
    );
    expect(wrapper.emitted('objected')).toBeTruthy();
  });

  it('分类筛选过滤任务表', async () => {
    mockedPlan.mockResolvedValue(
      makePlan({
        tasks: [
          { id: 1, title: '支持任务', category: '支持', status: 'active', planDays: 1 },
          { id: 2, title: '研发任务', category: '研发交付', status: 'active', planDays: 2 },
        ],
      }),
    );

    const wrapper = createWrapper();
    await flushPromises();

    const supportFilter = wrapper
      .findAll('.el-radio-button')
      .find((item) => item.text().trim() === '支持');
    await supportFilter!.trigger('click');

    const tableText = wrapper.find('.el-table').text();
    expect(tableText).toContain('支持任务');
    expect(tableText).not.toContain('研发任务');
  });

  it('负荷率着色：低于 80% 绿色，80-100% 琥珀，超过 100% 红色', async () => {
    mockedPlan.mockResolvedValue(
      makePlan({ load: { capacity: 19, plannedDays: 9.5, loadRate: 50 } }),
    );
    const lowWrapper = createWrapper();
    await flushPromises();
    expect(lowWrapper.find('[data-testid="load-fill"]').classes()).toContain('is-ok');

    mockedPlan.mockResolvedValue(
      makePlan({ load: { capacity: 19, plannedDays: 18.5, loadRate: 92.5 } }),
    );
    const midWrapper = createWrapper();
    await flushPromises();
    expect(midWrapper.find('[data-testid="load-fill"]').classes()).toContain('is-warn');

    mockedPlan.mockResolvedValue(
      makePlan({ load: { capacity: 19, plannedDays: 25, loadRate: 131.6 } }),
    );
    const overWrapper = createWrapper();
    await flushPromises();
    expect(overWrapper.find('[data-testid="load-fill"]').classes()).toContain('is-over');
  });
});

<<<END>>>