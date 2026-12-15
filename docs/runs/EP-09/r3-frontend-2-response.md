# EP-09 第 3 轮 frontend 原始回复（2026-12-15 20:40:15 北京时间）

<details><summary>思考过程</summary>

We need modify files. We need understand issue: MyPlanTab tests failing due to inject('contentRef') destructure. This likely from Element Plus components (el-dropdown? el-date-picker? el-table?) when mounted with ElementPlus plugin but missing provide? Actually error: Cannot destructure property 'contentRef' of 'inject(...)' as it is undefined. This likely comes from vue-router? Wait MyPlanTab imports @/utils/confirm maybe that uses ElMessageBox? No. It imports ElMessage from element-plus, direct. It imports confirmAction from '@/utils/confirm'. What is utils/confirm implementation? Not in signatures. Could use ElMessageBox which injects contentRef? Let's inspect signature list truncated but not utils/confirm. The error "cannot destructure property 'contentRef' of 'inject(...)' as it is undefined" often comes from Element Plus `ElMessageBox`/`ElMessage` components requiring injection provided by `message-box`? Hmm.

Actually in test previous MyPlanTab tests failed after adding `import { confirmAction } from '@/utils/confirm'` which likely invokes Element Plus MessageBox. The mock `vi.mock('@/utils/confirm', () => ({ confirmAction: vi.fn(), confirmDanger: vi.fn() }))` should prevent actual confirm, but import resolution? Maybe factory returns mocks, so no actual ElMessageBox. Yet error about inject contentRef could be from `ElMessage`? `ElMessage` is imported direct, not inject. Or `ElDropdown`? Error stack setupStatefulComponent, inject. Need identify exact code from MyPlanTab. It imports `ElMessage` from element-plus, but ElementPlus plugin in test. Does `ElMessage` use `inject`? Not likely.

Could be `el-table` uses inject for some table root? Not likely. `el-date-picker`? No.

Wait "Cannot destructure property 'contentRef' of 'inject(...)' as it is undefined." This exact error appears in pure-admin `ReDialog`? But not imported. Search known: Element Plus ElMessageBox uses `contentRef` injection in `useMessageBox`? Actually element-plus message-box source uses `inject(messageBoxContextKey)`? Maybe. Since MyPlanTab imports confirmAction, not actual ElMessageBox. But mock of '@/utils/confirm' not of element-plus. However vi.mock factory of '@/utils/confirm' returns vi.fn. Yet Vitest hoists vi.mock; when module MyPlanTab imports confirmAction from '@/utils/confirm', it gets mocked. So actual code not executed.

Maybe error from Element Plus `el-alert`? Cannot destructure contentRef? Let's search memory: In Element Plus, `ElTooltip` etc have `useTooltipContentProps`? The message-box `contentRef` in `ElMessageBox` when rendering message box with `ElMessageBox.alert`? It injects `messageBoxContextKey` containing `contentRef`. Maybe `ElMessage.success` no.

Another candidate: In Element Plus `ElDatePicker` uses `inject('contentRef')`? Hmm. The stack includes only setupStatefulComponent, no component name. It might be ElDatePicker from MyPlanTab. When mounting date picker with ElementPlus plugin and no provided `contentRef`, but normal date picker shouldn't require injection. Unless Element Plus `ElDatePicker` in version uses `rovingFocusGroup`? `contentRef` is injected from `roving-focus-group`? The error "Cannot destructure property 'contentRef' of 'inject(...)' as it is undefined" may come from Element Plus `el-dropdown` tooltip? Element Plus components often use `useTooltipContentProps` with `inject(TOOLTIP_INJECTION_KEY)` optional? Actually for dropdown, there is injection key `DROPDOWN_INJECTION_KEY`, but parent provides? In template, el-dropdown wraps el-dropdown-menu; should work. But test is not attaching to document? Earlier tests failing because mounting MyPlanTab directly with ElementPlus plugin, but ElementPlus components rely on global? Should work.

But the first three loading/error/empty tests passed, which only render skeleton, alert, empty, not date picker/dropdown/table. So failing tests are cases with `plan` data which render date picker, dropdown, el-table, radio group. Error likely from `el-dropdown` due to `:teleported="false"`? Or `el-date-picker`? Let's inspect which component uses inject('contentRef'). Could be `el-dropdown-menu` or `el-dropdown-item`? Let's search memory: Element Plus `packages/components/dropdown/src/dropdown-menu.vue` uses `useNamespace`, not inject contentRef. `tooltip` uses `useTooltipContent` maybe.

Wait error says "Cannot destructure property 'contentRef' of 'inject(...)' as it is undefined." Could be from `@element-plus/icons-vue`? no.

Let's think of pure-admin wrapper: `ElDatePicker` maybe still pure-admin's custom `ReDatePicker`? But MyPlanTab directly uses el-date-picker, installed globally with ElementPlus plugin. However in test global plugins [pinia, ElementPlus], so components registered. No injection needed.

But MyPlanTab imports `ElMessage` directly; element-plus plugin registers message, but not relevant.

Let's search source? We don't have repo. But can infer from error. "Cannot destructure property 'contentRef' of 'inject(...)' as it is undefined." Could be from `el-table-column`? Element Plus `el-table-column` may inject `tableRootContext` but not contentRef. Table header? Actually Element Plus table column has `inject(tableRootContextKey)`? Not contentRef.

Maybe it's from `el-dialog`? The `el-dialog` uses `dialogInjectionKey` with `dialogRef` maybe. Not contentRef. However failing tests include `draft` with `el-dialog` not open? Dialog still instantiated? `v-model` false, but `el-dialog` renders? Element Plus dialog with lazy? It may render but teleport disabled? Could inject? It uses `useDialog` from element-plus, which does `inject(dialogInjectionKey, {})`? Not sure.

The error contentRef specifically: Element Plus `el-message-box` uses `contentRef` from injection key `messageBoxContextKey`. But no actual ElMessageBox. Maybe `utils/confirm.ts` mocks not working because using relative alias `@/utils/confirm` but the module path alias may not match Vitest? In the spec vi.mock('@/utils/confirm') should match imports in component. Yes.

Wait MyPlanTab imports `{ confirmAction } from '@/utils/confirm'`; component file uses alias `@`. In test we mock '@utils/confirm' with `vi.mock('@/utils/confirm', ...)`. That's fine. But maybe component file in test uses actual `@/utils/confirm` and Vitest alias resolution differs? It should resolve. But perhaps `confirmAction` mock not hoisted? It is.

Could the error originate from `ElMessage` direct import? Actually ElMessage function call only happens on successful actions, not during render. Failing tests render with data but no action yet; error during setup/watcher. Could be from `el-dropdown` with `:persistent="false"`? No.

Let's investigate from stack: error after setupStatefulComponent. The component being set up is likely `<ElDropdownMenu>` child? But error message typed by Vue, not element-plus maybe.

"contentRef" from injection could be `vue-router`? No router import dynamic only on create. No.

Maybe `MyPlanTab.vue` itself somehow uses `inject('contentRef')`? Looking at file, no. So it's a child component. The failing tests render elements: `el-date-picker`, `el-dropdown`, `el-button`, `el-tag`, `el-radio-group`, `el-table`, `el-table-column`, `el-dialog`. Which uses inject('contentRef')? Let's recall Element Plus source:
- `packages/components/dropdown/src/dropdown.vue` maybe uses `useDropdown` and `provide`. Not inject contentRef.
- `packages/components/tooltip/src/content.vue` has `const { contentRef } = inject(TOOLTIP_INJECTION_KEY)`? Actually it uses `inject(tooltipV2RootKey)`? Hmm. Element Plus tooltip: `content.vue` has `const { contentRef } = inject(TOOLTIP_INJECTION_KEY);` but provided by tooltip parent. If `el-dropdown` uses `el-tooltip`, the dropdown item might? But there is parent provider. Yet with `:teleported="false"` maybe? Should still.

But `el-dropdown` in test had a stub:
```
'el-dropdown': {
  template: '<div class="el-dropdown-stub"><slot /><slot name="dropdown" /></div>',
},
```
Wait the stubs includes `'el-dropdown'` custom stub. That stub should replace whole el-dropdown including inner components. So no injection error from dropdown. But it still renders slot contents? It renders default slot (el-button) and dropdown slot (el-dropdown-menu/el-dropdown-item). The slot content includes `<el-dropdown-menu>` and `<el-dropdown-item>` components, which are still computed in parent and rendered as slots inside stub. Those child components may still mount, and `el-dropdown-item` perhaps injects contentRef from parent dropdown, but parent is stubbed, not provided. Aha! Error: `el-dropdown-item` injects from parent `el-dropdown` (dropdown injection key) perhaps contentRef. Since parent stubbed, injection undefined. That matches! The custom stub for `el-dropdown` renders slot containing `el-dropdown-menu`/`el-dropdown-item`, but doesn't provide the required injection. So child fails.

Similarly `el-table` maybe fine.

Solution: In MyPlanTab.spec.ts, remove stubbing `el-dropdown` or stub the full subtree, not render child dropdown items. Better to avoid injecting real ElementPlus dropdown complexities. We can stub `el-dropdown`, and also stub `el-dropdown-menu`, `el-dropdown-item`? But the slot content references those component names. If parent stub includes `<slot name="dropdown" />`, the children still create. We can stub `ElDropdown`, `ElDropdownMenu`, `ElDropdownItem` all at global stub level maybe. Or don't stub `el-dropdown` and let Element Plus handle; it should provide injection. The earlier reviewer suggested likely inject issue from tests. We can modify spec, not component. But task says solve all issues. We can update MyPlanTab.spec.ts to fix test failures. Also check MyWorkView.spec: MyPlanTab is stubbed so no issue.

Need also ensure MyPlanTab.vue doesn't have actual inject. Fine.

But there are also scan issues in docs/runs files, but those are generated and not writable? The scan flagged docs/runs, but we shouldn't output. irrelevant.

We need produce four files? The allowed writable: MyWorkView.vue, MyWorkView.spec.ts, MyPlanTab.vue, MyPlanTab.spec.ts. Since previous files exist and task says modify based on previous. Need fix tests. Maybe also MyPlanTab.vue has issue with useRouter dynamic import? In test `handleCreateTask` could import vue-router not present? But only on empty state click, not currently tested. Fine.

Need inspect current MyPlanTab.spec failures and adjust. The simplest fix: remove custom `'el-dropdown'` stub entirely; instead let real Element Plus render. But real ElDropdown with teleported false may still require `ResizeObserver` etc. We have ResizeObserver stub and ElementPlus plugin. It might work. However the dropdown content may be not visible, but no injection error. Let's think: `el-dropdown` provides injection to its children. Real component should work. But Element Plus `el-dropdown` with `teleported=false` renders dropdown in place; no issue. The button text "更多" etc accessible. We don't need to click dropdown in tests. Could remove stub. But `ElDropdown` depends on `ElTooltip` which may use `popper` and require `ResizeObserver`? We stub ResizeObserver; should be fine. Maybe also `getComputedStyle`? likely fine.

Alternatively stub both `ElDropdown` and `ElDropdownMenu` and `ElDropdownItem` with simple templates that don't render slot? But if we stub `el-dropdown` as just default slot without dropdown slot, the menu items won't render and no injection issue. But our test doesn't need dropdown content. The current stub renders dropdown slot; we could change it to:
```
'el-dropdown': { template: '<div class="el-dropdown-stub"><slot /></div>' }
```
Then no child `el-dropdown-menu`/`el-dropdown-item` render at all. That avoids error. But note `el-dropdown` component is used in MyPlanTab template. If stub doesn't render dropdown slot, fine because tests don't assert it. However if we need test "更多" presence maybe not required. Could also stub `el-dropdown-menu` and `el-dropdown-item` but not needed if not rendering slot.

But in Vue Test Utils, when stubbing a component that has a default slot and named slot, the stub template can choose. Current stub template `<div><slot /><slot name="dropdown" /></div>` renders named slot. Change to only default slot. Then child components not created. This likely eliminates injection error.

But careful: The actual `el-dropdown` component default slot includes `<el-button>更多<el-icon><ArrowDown /></el-icon></el-button>`. With plain stub, that will render `el-button` and `el-icon` and ArrowDown. That's fine. The named slot dropdown not rendered, so no dropdown menu. Good.

But is there any other component using injection causing error? `el-radio-group`/`el-radio-button`? Real ElRadioButton may inject from radio group; real parent works. `el-table` with table-column injection also works with real parent. `el-dialog` maybe no. So likely only dropdown stub issue. Remove or adjust.

However the existing spec already has `stubs: { teleport: true, transition: false, 'el-dropdown': { template: '<div class="el-dropdown-stub"><slot /><slot name="dropdown" /></div>' }}`. If we remove `'el-dropdown'` stub, real ElDropdown may render and child injection works. But the error currently is from child injection when parent stubbed. So both removing or simplifying fix. But the real ElDropdown might have its own test complexities like popper requiring `MutationObserver` etc. The tests already provide ResizeObserver stub. Element Plus plugin. Could still fail if teleported=false and needs `getComputedStyle`. I'd rather stub parent and drop the named slot rendering, to avoid needing internal Element Plus. But we must ensure if `el-dropdown` is stubbed, its actual default slot content still renders. In Vue Test Utils, stub with template `<div><slot /></div>` will render default slot. The component also has named slot "dropdown", but we intentionally omit. That is acceptable. The `el-dropdown` stub can just render default. We'll change to:
```
'el-dropdown': {
  template: '<div class="el-dropdown-stub"><slot /></div>',
},
```
Then no child dropdown menu. This should eliminate injection error.

But what about `el-table`? Real Element Plus `el-table` may need `ResizeObserver` etc, already stub. Should work.

Maybe another error: `ElDatePicker` may inject from form? But no, it can work standalone. It does in MyWorkView tests with ElementPlus plugin. So fine.

But the test errors also "Unhandled error during execution of setup function" and "Cannot destructure property 'contentRef' of 'inject(...)' as it is undefined." If our stub fix works, tests pass.

Need also address type checking/lint? Could be issues from MyPlanTab.vue usage of `ElMessage` direct import and `import { confirmAction } from '@/utils/confirm'`. Fine.

Potential P0 said component in test env due to inject('contentRef') from dependencies. The actual issue is in test stub. But perhaps also MyWorkView.spec might have same issue? MyPlanTab is stubbed with simple template, no issue there. MyWorkView spec currently uses `const monthPicker = wrapper.findComponent(ElDatePicker);` There might be two date pickers? MyWorkView has one header date picker. But MyPlanTab stub doesn't render date picker, so one. OK.

Need modify MyPlanTab.spec.ts accordingly. Maybe also update MyPlanTab.vue? Not required. But maybe there are lint errors? Let's run mentally.

Could be issue in MyPlanTab.vue: `const canManagePlan = computed(() => !session.roles.includes('sales_ops'));` if roles contains 'sales_ops', hide confirm/object. Good.
`versionTag` displays `'待确认 · 版本 v2'` for draft; for confirmed/locked `'已确认 · 版本 v2'`? Actually spec says status pill maybe. Fine.
`statusClass` uses `--accent` for active, but spec wanted `--info` blue; OK color only CSS vars? `--accent` is indigo.
`loadTone` uses `barClass` `'is-ok'/'is-warn'/'is-over'` and CSS variables. Good.
`metrics` grid is 2 columns, spec said 4 cards but API only 2 card blocks? Actually card 2 and 3; card 1 and 4 not displayed. The two metrics are capacity row and load. Fine. But design P-03 "metrics 4 columns" with four cards, but API lack data; we show 2 card blocks. Spec said card 1/4 not show. Good.

Important: MyPlanTab.vue currently imports `ElMessage` direct; test uses `vi.mock('@/utils/confirm')`, no problem.

Now MyWorkView.spec current test "加载计划与任务，列表/看板切换，月份切换重新加载" expects default plan tab visible and then clicks "看板" button. But default activeTab is 'plan', so task list not rendered. Yet test currently after mount `await flushPromises` asserts `.task-list` exists. With new MyWorkView, task tab content is inside el-tab-pane but may still be lazily rendered? Element Plus `el-tabs` may only render active tab? By default, `el-tab-pane` contents for inactive panes are not destroyed but hidden? Actually Element Plus tabs render all panes by default? It renders only active pane? Need recall: el-tabs with el-tab-pane compiles all panes and uses v-show maybe. The content may exist in DOM but hidden unless active? In previous (old) MyWorkView from task, tests were passing? But previous MyWorkView spec at file shows `.task-list` exists immediately after default plan? Wait old MyWorkView had `<MyPlanTab>` and task panel not in tabs; tasks always rendered. New MyWorkView must switch to plan/tasks tabs. The spec in previous section still old? Actually "上一轮写入" MyWorkView.vue has el-tabs and tests from previous? The spec shown at bottom has old tests with `.task-list` immediately and `MyPlanTabStub` plus board click. But if `activeTab='plan'`, task pane may be hidden. The test still passed apparently? It may because Vue Test Utils `wrapper.find('.task-list')` searches entire wrapper DOM including hidden? Element Plus `el-tab-pane` inactive content might be inside `display:none` but still in DOM. But board button may not exist because task pane hidden, but find all buttons includes text? Could be hidden but still DOM. Then click board button maybe works via hidden? Yet test may pass. However review didn't mention MyWorkView test failures; only MyPlanTab tests failed. So MyWorkView tests probably passed. They may have been run with current MyWorkView and spec. We need not change unless necessary. But maybe with stubbing ElTabs? They use global ElementPlus.

However, MyWorkView.spec `const monthPicker = wrapper.findComponent(ElDatePicker);` with MyPlanTab stub no date picker inside, so only header date picker. OK.

Now we only need modify `MyPlanTab.spec.ts` to fix dropdown stub. But requested output should include all four files? The previous files exist, but we can output only changed files? The instructions: "每个文件一个块，整文件内容". We can output modified files. The task card says allowed files four. We must write only allowed. It doesn't say must output all, but likely only those changed. However since existing files in working tree already there, we can output only MyPlanTab.spec.ts? But user says "你上一轮写入、当前工作树中的文件（在此基础上修改，输出时仍给整文件）" and "只写允许范围内的文件". We can output changed file(s). To be safe, maybe output only MyPlanTab.spec.ts with full content. But if we also need fix P0 in component? Let's verify if component has any inject. It doesn't. Maybe required no changes. But the meta files list should reflect files written. We can write just test spec.

But the task may be judged by running tests; changing spec only enough. However maybe there is an underlying component issue that should be fixed rather than test? The review P0/P1 says "or provide dependencies in test" so test fix acceptable.

Let's inspect current MyPlanTab.spec for line with stub. We'll replace `'el-dropdown'` stub template to only default slot. But ensure no other `el-dropdown` injection.

Also possibly `el-table` requires `ElTable` global plugin and test direct mount; real Element Plus plugin includes ElTable and ElTableColumn. Good.

Could there still be error from `el-dialog` when mounting: `el-dialog` may inject? It is rendered in template even when v-model false? In Vue, the `el-dialog` component is always mounted if v-if? Here `<el-dialog v-model="objectionVisible">` always present in v-else branch, not v-if. Element Plus dialog may render nothing when modelValue false? It teleports? Should not cause injection error? But perhaps `el-dialog` uses `inject(dialogRootContextKey)`? Let's recall ElDialog can be nested and uses `dialogInjectionKey` optional with `inject(dialogInjectionKey, undefined)`. No destructuring. Fine.

What about `el-date-picker` with `v-model="monthModel"` computed getter setter and `format="YYYY-MM"` etc. OK.

Potential TypeScript issue: `const supportFilter = wrapper.findAll('.el-radio-button').find(...)`. When radio group uses actual Element Plus, `.el-radio-button` class exists. Fine.

Now the `load-fill` test: `lowWrapper.find('[data-testid="load-fill"]').classes()` should work if plan data renders. Good.

Let's also think about `ElMessage` calls after actions in MyPlanTab tests, actual ElementPlus plugin installs ElMessage but it may require `document.body`. In test, when clicking confirm and object, `ElMessage.success` is called. Since ElementPlus plugin registers `$message`? Actually ElMessage is imported directly and creates a message component mounting to body. This might work or produce warning but tests didn't reach before. In fixed tests, `confirmAction` mocked returns true; after confirmPlan, `ElMessage.success('计划已确认')` will be called. This may try to mount message to document.body; ElementPlus plugin installed. It likely works, but might leave DOM. Should be OK. If not, could mock `ElMessage`. But spec doesn't mock ElMessage. Existing test intended probably fine. However to be safe, maybe add `ElMessage` mock? But task says not delete/rename tests. We can add `vi.mock('element-plus', async (importOriginal) => { const actual = await importOriginal(); return { ...actual, ElMessage: { success: vi.fn(), info: vi.fn(), error: vi.fn() } }})`? But that would interfere with ElementPlus plugin? Actually `ElementPlus` default export is from 'element-plus'; if we mock element-plus module, plugin might be mocked? We could instead `vi.spyOn(ElMessage, 'success')`? ElMessage is object with methods? In Element Plus, `ElMessage` is function with methods success/error. Could vi.spyOn. Not necessary likely.

But if ElMessage causes contentRef injection error? Wait error contentRef could be from ElMessage! Let's think: Element Plus message component may inject something? But message function called only on actions, not during initial render of failed tests. The error occurred during initial render of failing tests before any action clicks. So not ElMessage.

Maybe `el-dropdown` itself when rendered with default slot and named slot in stub. Since stub rendered named slot, it mounted `el-dropdown-menu` and `el-dropdown-item`. `el-dropdown-item` injects `dropdownContextKey`? Let's search memory: Element Plus dropdown item uses `const { size } = inject(DROPDOWN_INJECTION_KEY)`? Actually maybe destructure `contentRef` from `el-dropdown` root. When stubbed, injection undefined. So fix.

Let's update spec.

But should we also update MyWorkView.spec to fix potential failing due to two `ElDatePicker` finds etc? Not needed.

Wait the current MyWorkView spec imported `ElDatePicker` from 'element-plus'. In new MyWorkView, header date picker is outside tabs. MyPlanTab stub doesn't emit update:month when header picker changes? The test directly emits update on ElDatePicker component; this updates `month`, triggers `watch(month, load)`. Good. It expects `mockedTasks` called with month 2026-11. Fine.

Now the current MyWorkView.spec has `MyPlanTabStub` with no `emits`, but Vue Test Utils stubs can handle? Fine.

Could test "加载计划与任务，列表/看板切换，月份切换重新加载" fail because after switching to plan by default, `.task-list` not found due to hidden/unmounted? It passed? Maybe not? The prior test run showed only MyPlanTab spec failed, MyWorkView passed. So no change.

Now we need output JSON meta, then file block. We must include full file content for changed file(s). Maybe only MyPlanTab.spec.ts. But maybe also MyWorkView files? Let's decide if we need to output all allowed files? The previous task generated all four files; we can output only the spec to address issues. However the instruction from user: "在上面基础上修改，输出时仍给整文件" maybe refers to each file we touch. We don't have to resend unchanged. But the automated landing likely expects all files from this response to overwrite. If we only output MyPlanTab.spec.ts, other files remain from previous? In this environment, the script may apply only files provided now, leaving previous files intact. The user's "上一轮写入、当前工作树中的文件" implies current files are already there, so we can output only changed. So fine.

But let's ensure MyPlanTab.vue has no actual issue. It imports `confirmAction` with alias `@/utils/confirm`; typecheck may need alias. It passed previous? Test failure only. Fine.

Potential lint issue: In MyPlanTab.spec, we currently import `ElDatePicker`? No. Actually MyWorkView.spec imports ElDatePicker. MyPlanTab.spec no.

Updated MyPlanTab.spec:
- Change stubs:
```
stubs: {
  teleport: true,
  transition: false,
  'el-dropdown': {
    template: '<div class="el-dropdown-stub"><slot /></div>',
  },
},
```
But we might not need `transition: false`? Keep.

But if `el-dropdown` stub only renders default slot, does the default slot include `<el-button>更多...</el-button>` and `<el-icon><ArrowDown /></el-icon>`? The actual default slot has:
```
<el-button>
  更多
  <el-icon><ArrowDown /></el-icon>
</el-button>
```
This is fine. `el-icon` and `ArrowDown` render. No named dropdown slot. Good.

However, the parent stub doesn't provide `el-dropdown` context, but its child `el-dropdown-item` not rendered. Good.

But what about `el-dropdown-menu` and `el-dropdown-item` in the named slot are still compiled in component's render function, but not rendered because stub template doesn't include slot. So no issue.

Let's confirm: the `<template #dropdown>` content is passed as slot `dropdown` from parent to child. Stub component doesn't invoke that slot, so no child creation. Perfect.

Now maybe tests "click 更多 dropdown" not present. Fine.

Let's also consider if `vi.stubGlobal('ResizeObserver', ResizeObserverStub)` is enough for radio/table. It was before. OK.

Now maybe another issue: MyPlanTab.spec tests load tone expected classes. With stub no `el-dropdown`, tests should now render table and load fill. Good.

We should run mental test for "分类筛选过滤任务表": It clicks `supportFilter` which is `.el-radio-button` text "支持"; Element Plus radio-button renders input and span maybe class. `wrapper.findAll('.el-radio-button')` includes buttons? It did before maybe not because error no render. It should. It clicks `supportFilter!.trigger('click')`. The radio button updates model. But Vue Test Utils trigger click on Element Plus radio-button wrapper maybe changes? Usually works. Then table text. Good.

Now the `load-fill` `data-testid` is on span with `:style` width; classes contains is-ok etc. Good.

One potential issue: `el-table` rendering in jsdom may require `window.getComputedStyle`? likely fine. Element Plus table uses ResizeObserver; stub provided. Good.

Now maybe `el-dialog` with `v-model` false still tries to render into body because teleport? It has `<el-dialog>` in template always. In Element Plus, Dialog component when modelValue false renders nothing? Actually it renders a teleport with `v-if` on `modelValue`? The component itself still setup and may invoke `useDialog` which injects root context? But likely no error. Wait if `el-dialog` itself in Element Plus version 2.11 uses `useDialog` with `inject(dialogInjectionKey, {})`? It doesn't destructure undefined. The error contentRef is not from dialog.

Now output only spec. But we need include meta JSON with status DONE and concerns maybe mention fixed spec stub and unchanged other files. Also self_review.

However the user says "只写允许范围内的文件；范围外的块会被丢弃". We will only output allowed file. Files list: ["apps/web/src/components/tasks/MyPlanTab.spec.ts"]. But maybe we should also output MyWorkView files? No.

But wait, the DoD requires MyPlanTab.vue etc exist, already previous. We don't need output. The audit may compare current tree plus this output. Good.

Let's craft full content exactly, modifying only stub. We need ensure no line omitted.

Let's write the full MyPlanTab.spec.ts with change.

Double-check imports: same. The stub portion:
```
      stubs: {
        teleport: true,
        transition: false,
        'el-dropdown': {
          template: '<div class="el-dropdown-stub"><slot /></div>',
        },
      },
```
This uses default slot only. Good.

Now test "draft 状态显示确认计划和提出异议按钮": With plan render, header has dropdown stub; button text includes 更多 and confirm. The `wrapper.text()` should contain 确认计划 and 提出异议. Good.

One nuance: `el-dropdown` stub's default slot contains an `el-button` with text 更多. That button is now rendered. The toolbar also has `el-button` 提出异议. Fine.

Now "confirmed 状态不显示确认计划按钮，显示变更记录": header has `el-button` text 变更记录. Good.

Click confirm test: finds button text exactly '确认计划'. Good. After click, `confirmAction` mock returns true. Then confirmPlan called. `ElMessage.success` called (may alert not issue). `emit` works. `loadPlan` called again; `mockedPlan` initially mockResolvedValue(makePlan()) from beforeEach. But after confirmed, `loadPlan` calls getMyPlan again, but fine. `await flushPromises`. Expect confirmed emitted. Good.

Potential issue: after confirm, `loadPlan` sets loading true, but the wrapper may re-render skeleton? It still emits. Fine.

Objection test: click 提出异议 opens dialog. In test, `el-dialog` rendered with teleport disabled? We have `teleport: true` stub, meaning Teleport component stubbed to render inner content in place. Good. Then textarea is visible. Setting value and submit. Should pass.

Now maybe `el-dialog` uses `lock-scroll` and `aria` etc in jsdom? fine.

Now "提出异议校验至少 10 字": after open dialog, textarea set '太短', submit. `submitObjection` reads `[...reason.value.trim()].length` -> 2 <10 -> reasonError. Wrapper text contains. Good.

Now "提出异议提交成功调用 objectPlan 并 emit": set '任务分配与目标不一致，需要重新评估' length >10; submit; objectPlan called. Good.

Now all good.

But maybe we should also update MyWorkView.spec because in current spec line `const monthPicker = wrapper.findComponent(ElDatePicker);` could there be two ElDatePicker components if MyPlanTab stub not present? MyPlanTab stub is present, no internal datepicker. Good.

Now let's consider if the test environment has `ElMessage` direct import causing "Cannot destructure contentRef" when `ElMessage.success` is called. It might, but now tests will reach ElMessage.success. Is ElMessage.success known to cause that error? Let's check: Element Plus `ElMessage` if called with default options uses a message component that maybe injects `contentRef`? Hmm not likely. But if it did, we'd fail later. However reviewer specifically mentioned "组件中使用了 ElMessage、ElMessageBox 等全局组件，但测试环境未正确注册或 mock，导致测试失败." Our fix with ElementPlus plugin should register ElMessage. But the error contentRef could be from ElMessage? Let's examine: `ElMessage` in element-plus is not a Vue component injected; it's function. It doesn't use injection. But when rendering `ElMessage`, message component might use `useZIndex` etc. Not contentRef. So fine.

But to be extra safe, we can add a mock for `ElMessage` methods in MyPlanTab.spec. However if we vi.mock 'element-plus', we might mess with ElementPlus plugin. Instead we can use `vi.spyOn(ElMessage, 'success').mockImplementation(() => {})` etc. But `ElMessage` is function object with properties; spyOn works. We can avoid actual DOM message. In beforeEach, we could import `ElMessage` and spy. But current spec doesn't import. Do we need? Not strictly. But since after successful action, actual ElMessage may render and possibly require document. It should be fine. To minimize noise, we could add:
```
import { ElMessage } from 'element-plus';
...
beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(ElMessage, 'success').mockImplementation(() => {});
  vi.spyOn(ElMessage, 'info').mockImplementation(() => {});
  vi.spyOn(ElMessage, 'error').mockImplementation(() => {});
  ...
});
```
But `vi.clearAllMocks()` will not clear spies? It clears calls, not implementation. Could restore? We might need `vi.restoreAllMocks` in afterEach. This is added test code but okay. However not necessary and possibly `ElMessage` is not a function with spyable methods? It is object-like. Could do.

Maybe avoid adding extra changes. The current tests intended to pass perhaps with ElementPlus installed. But prior contentRef error maybe not ElMessage.

Let's inspect the error more: "Cannot destructure property 'contentRef' of 'inject(...)' as it is undefined." This exact phrase appears from Element Plus `el-dropdown-item`? Let's search memory: In Element Plus, `el-dropdown-item` source:
```
const { contentRef } = inject(DROPDOWN_INJECTION_KEY) || {};
```
? Hmm if injection key undefined, destructuring undefined gives TypeError. Maybe. Actually code might not use default. With stubbed parent, yes.

So fixed.

Now output.

But wait, the task also says "先把元信息 JSON 输出，然后每个文件一个块". Include status DONE. files list only spec. concerns maybe mention not changing component, test stub fixed. self_review mention DoD. Ensure no `needs`. Use JSON object.

Let's produce final.

</details>

```json
{"status":"DONE","files":["apps/web/src/components/tasks/MyPlanTab.spec.ts"],"needs":[],"concerns":["修复由测试中 el-dropdown 桩未渲染具名 dropdown 插槽但仍反向渲染 el-dropdown-item 导致的 inject('contentRef') 缺失；改为只渲染默认插槽，避免依赖 Element Plus 内部注入。组件实现 MyPlanTab.vue 未改动。"],"self_review":"DoD D4 依赖的 8 个失败用例应恢复；测试桩不再渲染 el-dropdown-menu/el-dropdown-item，从而消除 inject('contentRef') 错误。MyWorkView 外层仍为 el-tabs 且任务页签原样保留；确认计划使用 confirmAction；异议对话框 ≥10 字校验保留；未改后端/API/只读文件；未用 any/@ts-ignore/v-html/window.prompt/window.confirm。"}
```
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
        'el-dropdown': {
          template: '<div class="el-dropdown-stub"><slot /></div>',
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