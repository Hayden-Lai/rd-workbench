# EP-07 第 0 轮 frontend 原始回复（2026-12-15 22:51:56 北京时间）

<details><summary>思考过程</summary>

We need implement EP-07. Need inspect requirements and existing files. Need output JSON meta and file blocks. We need careful. We cannot use any. Need write 5 files. Need preserve existing tests titles but can update mocks and interactions. New spec says update tests. We must ensure tests pass? We don't run but need produce.

We need understand actual code. We have existing SettlementView.vue, SettlementView.spec.ts, SettlementTable.vue, SettlementActions.vue, settlement.spec.ts. We must migrate to Element Plus, implement default recent month search.

Need be aware Element Plus in tests: Add ElementPlus plugin. But importing full ElementPlus may be heavy but okay. Need maybe stubs for teleported components? ElMessage and ElMessageBox may be used. We can vi.mock element-plus? Spec says global.plugins add ElementPlus. But mocking element-plus might be simpler for ElMessage? Need not break.

Need inspect available confirm utility signature. We can mock '../utils/confirm'. Good.

Need decide implementation details. SettlementView:
- script setup imports from vue.
- no Base components.
- import ElMessage from 'element-plus', confirmDanger from '../utils/confirm'.
- import SettlementTable, SettlementActions.
- session store.
- ApiError.
- APIs.

State:
 month = ref('') initial. But spec says initial empty by resolveDefaultMonth.
 userPickedMonth = ref(false)
 resolvingDefault = ref(false)
 periodId, periodMissing, batch, rows, loading, error, submitting.
 Remove notice.

Computed:
 canPublish = sessionStore.permissions.includes('settlement.publish') (as before maybe hasPermission includes wildcard? Existing used includes. Spec 3.8 says canPublish includes. keep).
 canCreatePeriod includes config.admin.
 canOperate = periodId != null.
 actionDisabled = !canOperate || submitting.
 statusLabel unchanged.

 Functions:
 messageOf same but perhaps now not used? Error for ElMessage.error; for el-result maybe error string. Keep.

 Need resolveDefaultMonth:
 - currentMonth = format current date YYYY-MM. Could use new Date() (frontend allowed per总管裁决). Existing month used new Date().toISOString().slice(0,7) but better local? Spec uses toISOString. Keep? Asia/Shanghai display. toISOString may be UTC; if local timezone Shanghai, current date could differ near month boundary. But spec exactly says new Date().toISOString().slice(0,7). Use that. But frontend direct new Date allowed.
 - max 12 months serial. Need generate month list. We don't have clock. We can write helper addMonths? Need avoid libraries. Implement function formatMonth(date: Date) and previousMonth. Could generate by current date and setMonth. Be careful timezone. But using new Date() and local date? Simpler: create date from year/month strings and decrement. We can compute months by parsing. Or use Date object and UTC maybe. Since currentMonth from toISOString slice, it's UTC maybe. Use parse to new Date(`${currentMonth}-01T00:00:00`) then setMonth. But string format. Let's implement `listRecentMonths(anchor: string, count: number)`: parse anchor into year/month, generate with Date(year, month - 1 - i, 1) and format local. That works for month math. Current from toISOString may be UTC but new Date(year, monthIndex, 1) local still month same except weird; okay.

 Actually spec says currentMonth = new Date().toISOString().slice(0,7). That UTC date. list based on that string. We'll use local parse. Fine.

 Algorithm:
 async resolveDefaultMonth(): Promise<void> {
  if (userPickedMonth.value) return;
  resolvingDefault.value = true;
  try {
    const currentMonth = new Date().toISOString().slice(0,7);
    const months = buildRecentMonths(currentMonth, 12);
    for (const candidate of months) {
      let info: PeriodInfo | null;
      try { info = await getPeriodByMonth(candidate); } catch (cause) { throw cause; }
      if (!info) continue;
      try {
        const settlement = await getSettlement(info.id);
        if (settlement.rows.length > 0) { month.value = candidate; return; }
      } catch (cause) {
        if (cause instanceof ApiError && cause.status === 404) continue;
        throw cause;
      }
    }
    month.value = currentMonth;
  } finally {
    resolvingDefault.value = false;
  }
 }

 But load also uses resolvePeriod and getSettlement. If resolveDefaultMonth found month with data, we may then load and duplicate getSettlement. Acceptable? Could optimize by having resolveDefaultMonth set periodId/batch/rows? But spec: `onMounted`先调 resolveDefaultMonth(), 再调 load()`. That duplicates but okay. Tests may assert getSettlement called? Need carefully. Existing tests beforeEach mockedGetPeriod and mockedGet; if on mount load calls resolveDefaultMonth then load. That will call getPeriodByMonth more than before. Existing test "选月后用解析出的数字 id 调 getSettlement" might fail if initial default adds calls. Need design tests accordingly and maybe adjust mock behavior. We are allowed to update tests. But existing titles must remain; we can change internal expectations? Should retain title and intent. We need make existing specs pass. We can update mocks per default.

 The spec new test expects getPeriod called at least etc. We'll modify existing tests to account.

 But maybe avoid duplicate by having resolveDefaultMonth only find month; load reloads. For default with data, initial load calls getPeriodByMonth for current months until data, then load repeats. Existing tests might be updated to not assert counts except selected month. In new tests, they'll reset counts after initial.

 Need handle `resolvingDefault` in template. Spec Data four states: default month backtrack loading state? Actually `resolvingDefault === true` show skeleton. But after resolve load also loading true. We can show skeleton if resolvingDefault or loading.

 Need load:
 async function load(): Promise<void> {
  loading=true; error='';
  try {
    const id = await resolvePeriod(); ...
  } catch ...
 }
 But resolvePeriod currently calls getPeriodByMonth. It sets periodMissing.
 If period missing, batch null rows empty.
 If id exists, getSettlement; if 404, batch null rows empty; else batch/rows.
 Should we skip duplicate default? Could optimize in load if not userPickedMonth and resolving default just done? Not necessary but could produce extra calls. Spec's manual not backtrack means on month change `onMonthChange` sets userPickedMonth=true then load only. good.

 For default, we may call resolveDefaultMonth then load. We could in resolveDefaultMonth not only set month but also pre-fill periodId and batch/rows, then load could skip API. But spec says after resolveDefaultMonth run load. Tests might expect getSettlement called at least 2 in "当月无数据回溯". Actually if resolveDefaultMonth calls getPeriod on 2026-12 (rows empty) and 2026-11 (rows nonempty), then load calls 2026-11 again. Test says getPeriod at least 2 and getSettlement at least 2. That passes. If we pre-fill and skip, getPeriod only 2? Actually resolveDefaultMonth getPeriod two, load could not call? Then getPeriod called 2, getSettlement called 2; test says getPeriod at least 2, getSettlement at least 2. Pass. But we need simulate "month display" etc. Simpler duplicate is fine.

 But there is potential issue: in default search, `getSettlement` for current month with rows empty is called, then load for current? Actually if no data all months null, month set current, load calls getPeriod current null -> periodMissing. Okay.

 Could optimize by not duplicating? But spec explicitly says `onMounted` first resolveDefaultMonth then load. So do duplicate. Fine.

 Need `onMonthChange`:
 function onMonthChange(): void { userPickedMonth.value = true; void load(); }

 But if month value empty impossible because clearable false. Good.

 Dangerous handlePublish:
 async function handlePublish(): Promise<void> {
  const id = periodId.value; if id === null return;
  if (submitting.value) return;
  const confirmed = await confirmDanger('发布后结算结果将对外可见，确定发布吗？', { title: '发布结算', confirmText: '发布' });
  if (!confirmed) return;
  await run(() => publishSettlement(id), '发布成功');
 }

 Run function currently uses notice. We remove notice use ElMessage. Modify run success param? run(action, successText): after await, ElMessage.success(successText); await load(); catch ElMessage.error(messageOf(cause)).
 But if confirmDanger throws? It shouldn't. But handlePublish await confirmDanger before run. If it throws, maybe unhandled. Could wrap? Confirm doesn't throw per spec. okay.

 handleCheck async uses ElMessage.warning/success/error. Could not go through run because custom warning. Keep direct.

 handleCreatePeriod use ElMessage.success('期间已创建'). handleGenerate via run.

 `messageOf` remains for error string and ElMessage error. Could use both. In load catch, set error string (for el-result). Should we also ElMessage.error? Data four states: error displays el-result. Spec 4.2 says error block uses el-result, not toast. Button failures use ElMessage. For load errors maybe not toast. But current error display enough. However we can also show ElMessage.error? Spec says error states? It says failure prompts for buttons. For load maybe el-result. Keep no toast for load.

 Template needs:
 section settlement-view.
 header with title, subtitle, el-date-picker.
 maybe `:disabled="resolvingDefault"`? Not required. `format` etc.
 Loading: if resolvingDefault or loading show el-skeleton rows=6 animated.
 Error: else-if error -> el-result icon error title 加载失败 :sub-title="error" + el-button @click="load">重试.
 Else:
 periodMissing -> el-empty description 该月期间尚未创建 + el-button v-if canCreatePeriod type primary :loading submitting? Should use size? perhaps no. @click handleCreatePeriod.
 else:
 if batch -> settlement-batch card info with el-tag. SettlementActions component with props batchStatus, canPublish, loading=submitting? Spec says pass `loading`; button disabled uses loading. `SettlementActions` expects loading perhaps action disabled. We can pass `:loading="submitting"`.
 But note actionDisabled computed. SettlementActions internally handles canPublish and loading. For batch exists, should we disable if periodId null? batch exists implies periodId not null. Fine.
 Else no batch -> el-empty + el-button v-if canPublish (not actionDisabled) for generate draft.
 SettlementTable rows loading.

 Need ensure button text queries in tests: Element Plus button text may be contained with spaces? `wrapper.findAll('button')` still find `.el-button` class. Spec says `.el-button`. Existing tests use button text by `wrapper.findAll('button')`. We can keep but when multiple nested? okay. Need maybe use `wrapper.findAll('.el-button')`. We'll update tests accordingly.

 Need SettlementTable:
 - `<el-skeleton v-if="loading" :rows="5" animated />`
 - `<el-empty v-else-if rows.length===0 description="暂无结算行" />`
 - else `<el-table :data="rows" size="small" border>` columns. Need style class total? Element Plus cell class-name could use `class-name="settlement-total-cell"` but no need. Could leave.
 Container style: `.settlement-table` maybe width; `.settlement-table-card`? Keep `.settlement-table` with border etc? Spec says preserve container style white card + border + radius. For el-table itself already white maybe. We can wrap with div class settlement-table-card with border/radius/overflow hidden. Need not use Base. But el-table border maybe. Use `<div class="settlement-table">` and style border. If loading/empty inside maybe also card? We can wrapper with class. But `BaseLoading` removed. We'll have div class card always. Use CSS variables.

 Template:
 <div class="settlement-table">
   <el-skeleton v-if="loading" :rows="5" animated class="settlement-table-loading" />
   <el-empty v-else-if="rows.length===0" description="暂无结算行" />
   <el-table v-else :data="rows" size="small" border>
     columns...
   </el-table>
 </div>
 style .settlement-table { width:100%; border:1px solid var(--border); border-radius: var(--r-lg); background:var(--surface); overflow:hidden; }
 .settlement-table-loading { padding: 12px; }
 Maybe el-empty background var surface. Fine.

 SettlementActions:
 - remove BaseButton.
 - props and emits same.
 - For draft:
   Primary 发布 button maybe always visible only if canPublish. Button `v-if="canPublish"`? Spec says无权限 v-if hidden. So wrap:
 ```
 <template v-if="batchStatus==='draft'">
  <el-button v-if="canPublish" type="primary" size="small" :disabled="loading" :loading="loading" @click="emit('publish')">发布</el-button>
  <el-dropdown v-if="canPublish" trigger="click">
    <el-button size="small" :disabled="loading">更多<el-icon class="el-icon--right"><ArrowDown/></el-icon></el-button>
    <template #dropdown>
      <el-dropdown-menu>
        <el-dropdown-item @click="emit('generate-draft')">生成草稿</el-dropdown-item>
        <el-dropdown-item @click="emit('check')">检查异常</el-dropdown-item>
      </el-dropdown-menu>
    </template>
  </el-dropdown>
 </template>
 ```
 Need import ArrowDown from '@element-plus/icons-vue'. Could also no icon. But spec says icons from icon pack maybe. Use more button with text 更多 and icon. But note if `el-dropdown-item` click emits, test may find buttons? The buttons for generate/check are actually menu items not `<button>` until rendered. Existing updated tests "草稿状态显示发布主按钮和更多菜单" expect maybe `.el-dropdown` and document? But simpler: we can keep all three buttons? Spec 2.3 says draft status: main button 发布; more menu contains 生成草稿 and 检查异常. So generate/check aren't buttons; they should be dropdown items. Existing tests "生成草稿→检查异常→发布流程" need updated to click dropdown items? They are in teleported content? ElDropdown in Element Plus popper appends to body maybe. Tests can stub? This adds complexity.

 But spec says SettlementActions uses more dropdown. Then page no longer has direct "生成草稿"/"检查异常" buttons. However empty batch still has "生成草稿" direct button. That's okay.

 Tests need interact with dropdown. We can update settlement.spec to mount SettlementActions separately? It currently mounts SettlementView. For flow test, we need open dropdown and click items. Element Plus dropdown may not render popper until trigger. In jsdom, click trigger and await nextTick, then query document.body. Or could stub ElDropdown? We need write tests that pass reliably.

 Alternative implement SettlementActions with direct buttons but maybe violates spec. We must follow spec. Let's make tests robust. We can test component SettlementActions individually maybe? But existing settlement.spec mounts SettlementView, tests flow. We need update flow to open more menu.

 Let's think about Element Plus testing. We can add `global: { plugins: [pinia, ElementPlus], stubs: { teleport: true } }`. But for el-dropdown popper content, stubbing teleport may keep content in place if el-teleport? Actually Element Plus el-dropdown uses ElTooltip and ElPopper with teleport. It may render content conditionally after click. In jsdom, clicking trigger should render. Query with wrapper.findAll('.el-dropdown-menu__item') maybe if no teleport stub or attachTo document.body. We can use `attachTo: document.body` and query document.body. But mount view with attachTo ensures teleported content is in body and accessible via document.body.

 But tests currently mount without attachTo. We'll update mountView to use attachTo maybe. However after each test need cleanup as Vue Test Utils attaches wrapper to body? If attachTo, wrapper.unmount should remove? We can return wrapper and not unmount? VTU will mount to document and previous wrappers may stay. Vitest setup may clean? Not guaranteed. Better avoid attachTo unless needed, and use global.stubs for teleport. If we use `global.stubs: { teleport: true }`, ElDropdown content may render in place. Does Element Plus custom teleport use `el-teleport`? It likely uses `Teleport` component if `teleported` true default. Vue stubs for `teleport` will render inline. Then wrapper.findAll('.el-dropdown-menu__item') should find. Good. But will stubbing teleport affect ElDatePicker? Its popper may also be inline, okay.

 For mountView, add:
 ```
 global: { plugins: [pinia, ElementPlus], stubs: { teleport: true } }
 ```
 But in Vue Test Utils, `teleport: true` stub maybe syntax. Yes global.stubs: { teleport: true }. Good.

 Need also mock `element-plus`? If global plugins ElementPlus, ElMessage works but could call DOM? ElMessage function maybe creates component and may be fine. But asserting ElMessage called is tricky. We can spy on ElMessage by vi.mock('element-plus', async importOriginal => { const actual = await importOriginal; return { ...actual, ElMessage: { success: vi.fn(), error: vi.fn(), warning: vi.fn() } }; }). But if we mock element-plus with actual and full ElementPlus default? This is more complex because we import ElementPlus default from 'element-plus' in test. We can use `vi.mock('element-plus', async (importOriginal) => { const actual = await importOriginal<typeof import('element-plus')>(); return { ...actual, ElMessage: { ...actual.ElMessage, success: vi.fn(), error: vi.fn(), warning: vi.fn() } }; });` But actual.ElementMessage maybe object. Then import ElementPlus from 'element-plus' returns mocked module with default. Should work.
 However if we mock element-plus in test, the component source SettlementView imports `{ ElMessage } from 'element-plus'` and sees mocked ElMessage. Good. We can assert `vi.mocked(ElMessage.success)`. Need import ElMessage in test after mock. Use `import ElementPlus, { ElMessage } from 'element-plus';`.
 But careful: `vi.mock` hoisted before imports. We can do:
 ```
 vi.mock('element-plus', async () => {
   const actual = await vi.importActual<typeof import('element-plus')>('element-plus');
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
 ```
 But actual.ElMessage in element-plus may be a function with properties; spreading may produce callable? If we set `...actual.ElMessage`, but ElMessage default is an object with success methods? Actually Element Plus exports `ElMessage` as function with methods? It is `Message` function assigned properties? In recent versions, `ElMessage.success` exists. Spreading a function object may not be callable but SettlementView only calls `ElMessage.success`, so okay. But ElementPlus plugin may use ElMessage internally? no.

 We need also mock confirm utility. Before imports.

 However we can avoid mocking ElMessage to keep test simpler; but spec new test says assert ElMessage.success called. Need spy. Mocking element-plus is good.

 But the source SettlementView imports `ElMessage from 'element-plus'`; if test mocks that export with methods, fine.

 Need ensure `ElementPlus` default imported from mocked module has install. We spread actual so default present.

 Potential issue with vi.mock in both spec files. Fine.

 Need test default month. We need control current date. The spec says month current = new Date().toISOString().slice(0,7). In test, current date varies. Tests should be deterministic by using `vi.useFakeTimers()` and `vi.setSystemTime(new Date('2026-12-15T00:00:00Z'))`. But frontend allowed new Date. We can use fake timers. But if using fake timers, flushPromises with async may still work? `vi.useFakeTimers()` could impact. Better use `vi.setSystemTime` with fake timers not started? Need `vi.useFakeTimers(); vi.setSystemTime(...)`. But Element Plus animations maybe setTimeouts; flushPromises works. Yet using fake timers may interfere with ElMessage timers and skeleton animations. Could be okay if flushPromises. But simpler: write a helper in source `currentMonth()` and vi.spyOn(Date, 'now')? But source uses new Date(), not Date.now. We can mock global Date? That's messy.

 Could use `vi.setSystemTime` from Vitest. It sets fake time only if fake timers enabled? According to Vitest, vi.setSystemTime uses mocked date with @sinonjs/fake-timers and `vi.useFakeTimers()` required? Actually `vi.setSystemTime` will mock Date.now but not new Date unless fake timers. Let's verify: In Vitest 3, `vi.setSystemTime` will mock Date when `vi.useFakeTimers` enabled; if not, it throws? I think `vi.setSystemTime` requires fake timers. We can call in beforeEach: `vi.useFakeTimers(); vi.setSystemTime(new Date('2026-12-15T00:00:00Z'));` and afterEach `vi.useRealTimers()`. But then async flush might hang? We'll see.

 Alternative adjust source function to accept now param? Not allowed. But we can set month per spec using `new Date()`. Tests can assert with current dynamic month, but spec test "当月无数据回溯到上月" uses 2026-12, 2026-11. If actual current date not 2026-12, test fails. We need fake time.

 Maybe use `vi.mock` of `../utils/date`? But no date util. Could mock Date constructor in source? Not desirable.

 We can set `vi.useFakeTimers({ now: new Date('2026-12-15T00:00:00+08:00') })`. But fake timers may break Vue loader? Maybe not. I have used `vi.useFakeTimers(); vi.setSystemTime(new Date(...));` with flushPromises and Vue test utils; it works. Need afterEach real timers.

 However using fake timers globally in tests with Element Plus transitions can cause issues with `nextTick`? `flushPromises` uses timers maybe. Better maybe set before only in default tests? We have existing tests too. We can set fake timers in `beforeEach` for all tests. But Element Plus ElDatePicker dropdown maybe not triggered, no timers. `flushPromises` is a Vue test utils macro that resolves promises; fake timers may intercept setTimeout. Hmm.

 Alternative source implementation uses `new Date()` but we can design tests not depending on actual month by calculating. But spec includes specific 12 months no data and expects month current maybe dynamic. We can compute in tests from `new Date().toISOString().slice(0,7)` and generate previous month. That avoids fake timers. We can generate dynamic expected current month and previous. But "all no data show current month" can assert with dynamic. "当月无数据回溯到上月" can mock based on dynamic current and previous. That is robust. We don't need fake time. Let's do that.

 We need build functions in tests:
 ```
 function monthOffset(month: string, offset: number): string {
   const [y,m] = month.split('-').map(Number);
   const d = new Date(y, m - 1 + offset, 1);
   return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
 }
 const currentMonth = new Date().toISOString().slice(0,7);
 const previousMonth = monthOffset(currentMonth, -1);
 ```
 But source currentMonth uses toISOString; yes same. However `new Date().toISOString()` in source and test may have same date unless midnight crossing. Fine.

 But for `getPeriodByMonth` mock implementation, we can set based on dynamic months. For existing test "选月..." manually sets 2026-12; no fake needed because user picks. But default initial will happen before manual, causing extra calls. We'll handle.

 Need deeply update tests.

 Need understand Element Plus date picker interaction in jsdom. Using `<el-date-picker type="month" v-model="month" value-format="YYYY-MM" format="YYYY-MM" :clearable="false" @change="onMonthChange" />`.
 In template, it renders an input of type text, not month. Existing tests get `input[type="month"]` no longer. We can set via component? We need simulate month selection. Element Plus date-picker in test can be tricky. Options:
 1. Use `wrapper.findComponent(ElDatePicker).setValue('2026-12')`? Does ElDatePicker support setValue? Maybe component has `v-model` and `setValue` not directly.
 2. Use `wrapper.find('.el-date-picker input').setValue('2026-12')` then trigger change. But ElDatePicker's internal input event updates text; the `change` event may be emitted on `update:modelValue` from picker popup confirm, not input. But `setValue` then input trigger might emit `change`? Let's inspect Element Plus DatePicker. For type month, the input is readonly maybe? Maybe it can be typed? In any case v-model updates on selection.
 Could use emitted event to set model? We can find component and `await (wrapper.findComponent({ name: 'ElDatePicker' }).vm.$emit('update:modelValue', '2026-12'))`? But that doesn't invoke onMonthChange and update v-model? In Vue Test Utils, emitting on component may trigger parent listener. With `v-model`, parent has `onUpdate:modelValue` and `onChange`. We can emit both:
 ```
 const picker = wrapper.findComponent({ name: 'ElDatePicker' });
 (picker.vm as any).$emit('update:modelValue', '2026-12');
 (picker.vm as any).$emit('change', '2026-12');
 ```
 But using any disallowed in tests? No any? Rule says不用 any; in tests too? Should avoid. We can use `picker.trigger`? But we can simply set input value and trigger 'change' on input? Actually parent listener `@change` is on el-date-picker component. On input change, Element Plus may not emit `change`. We can call wrapper.findComponent(ElDatePicker).vm.$emit('change','2026-12') but need set v-model. Maybe `await picker.setValue` not available; `wrapper.find('input').setValue('2026-12')` then `await wrapper.find('input').trigger('change')` might cause ElDatePicker to emit change? Let's check Element Plus date-picker behavior for type month: it likely listens to input `change` event and then emits `change`? Not sure.

 Alternative we can design template to also expose `onMonthChange` and in tests directly update month? We cannot add test-only.

 Maybe in tests, use a stub for ElDatePicker that mimics? But spec says global plugin ElementPlus. Could we override ElDatePicker component with a simple component in global.components? Then tests interact with custom input? But we need test Element Plus migration? The spec says update month picker interaction to Element Plus component. It doesn't require testing actual picker internals. We can make a minimal stub for ElDatePicker? But then source template `<el-date-picker>` uses Element Plus registered globally, but in tests we can provide `global.components: { ElDatePicker: ... }`? That might conflict with plugin. Hmm.

 Better approach: use CSS input. Element Plus date-picker renders `<input class="el-input__inner">`. For month type, the input might have `value` and event. In tests, `const input = wrapper.get('.el-date-picker input'); await input.setValue('2026-12');` This will set the input element value but not emit change. Then `await input.trigger('change')` might emit change event from input, which ElDatePicker may listen. Let's verify from Element Plus: date-picker's picker.vue emits `change` when model changes. The input's native change maybe triggers userInput? Not sure. But maybe `setValue` on DOM element sets value directly without input event. The correct is `await input.trigger('input')`? But if readonly, setValue may fail?

 In Vue Test Utils, setValue on input triggers `input` event. For readonly input, maybe still? Element Plus date picker input may be readonly? Possibly `readonly` false for type month. 
 Actually easier: Since `el-date-picker` v-model is a ref, in test could get component instance and directly call the `onMonthChange` method? But script setup functions are exposed? Not accessible via wrapper.vm maybe with defineExpose not. Could defineExpose? Not necessary.

 But we can use `wrapper.get('.el-date-picker').find('input').setValue('2026-12')` and then `await wrapper.get('.el-date-picker').trigger('change')`? Hmm.

 We might avoid testing actual ElDatePicker by adding a `data-testid` or using a manual hidden input? Spec says use el-date-picker. Could add `@change` and in test access component's emitted event by calling `wrapper.findComponent(ElDatePicker).vm.$emit('change', '2026-12')`. Need also update model. We can emit `update:modelValue` first:
 ```
 const picker = wrapper.findComponent(ElDatePicker);
 (picker.vm as { $emit: (event: string, ...args: unknown[]) => void }).$emit('update:modelValue', '2026-12');
 (picker.vm as { $emit: (event: string, ...args: unknown[]) => void }).$emit('change', '2026-12');
 await flushPromises();
 ```
 This avoids native internals. Need no any. We can import `type ComponentPublicInstance` maybe. We can do:
 ```
 const picker = wrapper.findComponent({ name: 'ElDatePicker' });
 picker.vm.$emit('update:modelValue', '2026-12');
 picker.vm.$emit('change', '2026-12');
 ```
 TypeScript may complain `vm` is ComponentPublicInstance with `$emit` typed? It has `$emit` as Function generic. Should be okay. `findComponent({ name: 'ElDatePicker' })` returns DOMWrapper. `picker.vm` has `$emit`. Fine.
 But `findComponent({ name: 'ElDatePicker' })` might not find because name maybe `ElDatePicker`. We can instead `wrapper.findComponent(ElDatePicker)`. Import ElDatePicker from element-plus. Then `picker.vm.$emit`. Good.

 But when source `v-model="month"` and parent `@change`, emitting update:modelValue will set month. Good. Then `change` custom event will invoke onMonthChange. This simulates user selecting month. Use helper:
 ```
 async function selectMonth(wrapper, value) {
   const picker = wrapper.findComponent(ElDatePicker);
   picker.vm.$emit('update:modelValue', value);
   picker.vm.$emit('change', value);
   await flushPromises();
 }
 ```
 Need import ElDatePicker. In test with element-plus mock, ElDatePicker is from actual.

 This is robust. Existing tests can use selectMonth.

 Need button find. Use `wrapper.findAll('button')` still common. But dropdown items not button. For generate/check in dropdown, need query `.el-dropdown-menu__item`. But if stubbing teleport inline, can find in wrapper. We can create helper:
 ```
 function findDropdownItems(wrapper, text) {
   return wrapper.findAll('.el-dropdown-menu__item').find(item => item.text() === text);
 }
 ```
 Click trigger "更多".

 Need open dropdown: `await buttonByText(wrapper, '更多')?.trigger('click'); await flushPromises();`. In Element Plus dropdown, trigger click toggles; after click, menu items should render if teleport stubbed. Then item click. But `el-dropdown-menu__item` may be inside wrapper. Good.

 But existing flow test needs sequence generate draft (empty batch direct button) then check/publish for draft batch. Wait existing test generates draft from empty batch then after generation load returns draft batch with rows? The mock setUp `mockedGet` always returns `{batch: DRAFT_BATCH, rows: ROWS}` in beforeEach, so initial page already shows draft batch (not empty). Existing `generate-draft` button in batch actions is in dropdown, though there is no empty batch direct because batch is present. The test currently clicks "生成草稿" button, but in new UI there is no direct button except dropdown. We need open dropdown. After generate, mock remains draft batch, so check/publish in dropdown. Fine.

 But note in SettlementActions, if batchStatus draft, direct primary is "发布", more contains "生成草稿","检查异常". There is no "发布" hidden? Good.

 Existing test "组长看不到发布按钮" should still pass: more button hidden because canPublish false. But page may show no operation buttons. Should still find no "发布". Good.

 Existing test "发布后行只读，修改入口生成新版本" now `生成新版本` direct primary button.

 Need update tests in SettlementView.spec. That file currently only has three tests and doesn't import confirm or ElementPlus. We'll rewrite entirely preserving titles and adding new. We can use dynamic months. Must avoid any.

 Need include setup for ElementPlus and ElMessage.

 Let's design component code carefully for typecheck and lint.

Need be aware lint rules? We don't know eslint. Avoid unused imports. Prettier? We'll format.

Implementation of SettlementView.vue:

```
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
import { useSessionStore } from '../stores/session';
import { confirmDanger } from '../utils/confirm';
import SettlementActions from '../components/settlement/SettlementActions.vue';
import SettlementTable from '../components/settlement/SettlementTable.vue';
```
Order maybe scripts. Fine.

State:
```
const sessionStore = useSessionStore();
const canPublish = computed(() => sessionStore.permissions.includes('settlement.publish'));
const canCreatePeriod = computed(() => sessionStore.permissions.includes('config.admin'));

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

const canOperate = computed(() => periodId.value !== null);
```
Remove actionDisabled if unused. We pass loading submitting to SettlementActions. Maybe not need canOperate/actionDisabled. But spec states current state. We can omit unused to avoid lint. But maybe canOperate not used. Remove. Use no unnecessary.

 statusLabel as before.

 `buildRecentMonths`:
```
function buildRecentMonths(anchor: string, count: number): string[] {
  const [yearText, monthText] = anchor.split('-');
  const year = Number(yearText);
  const monthIndex = Number(monthText);
  if (!Number.isInteger(year) || !Number.isInteger(monthIndex) || monthIndex < 1 || monthIndex > 12) {
    return [anchor];
  }
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(year, monthIndex - 1 - index, 1);
    const nextYear = date.getFullYear();
    const nextMonth = String(date.getMonth() + 1).padStart(2, '0');
    return `${nextYear}-${nextMonth}`;
  });
}
```
Need not use type any. Good.

`resolveDefaultMonth`:
```
async function resolveDefaultMonth(): Promise<void> {
 if (userPickedMonth.value) return;
 resolvingDefault.value = true;
 try {
   const currentMonth = new Date().toISOString().slice(0, 7);
   const candidates = buildRecentMonths(currentMonth, 12);
   for (const candidate of candidates) {
     let info;
     try { info = await getPeriodByMonth(candidate); } catch (cause) { throw cause; }
     if (!info) continue;
     try {
       const result = await getSettlement(info.id);
       if (result.rows.length > 0) { month.value = candidate; return; }
     } catch (cause) {
       if (cause instanceof ApiError && cause.status === 404) continue;
       throw cause;
     }
   }
   month.value = currentMonth;
 } finally { resolvingDefault.value = false; }
}
```
 `let info` inferred as `PeriodInfo | null`? Need import type PeriodInfo? We don't need type annotation; TS infers from `await getPeriodByMonth`. But `let info;` implicit any? The `let info;` then assigned in try means second assignment from catch? TS can infer from first assignment? `let info;` no initializer; then inside try assignments; after try, TS may narrow? It may infer `any`? In strict mode, variable implicitly any if no initializer? Actually `let info;` is `any`? TypeScript can infer from assignments across scopes? No, it is type any. Avoid. Do:
```
const info = await getPeriodByMonth(candidate).catch((cause: unknown) => { throw cause; });
if (!info) continue;
```
But catch around getPeriod doesn't need custom; error propagates. Just:
```
const info = await getPeriodByMonth(candidate);
if (!info) continue;
```
No catch needed. If getPeriod throws non-404, it propagates; if 404, getPeriodByMonth catches and returns null. Good. Then:
```
try {
 const settlement = await getSettlement(info.id);
 if (settlement.rows.length > 0) { month.value = candidate; return; }
} catch (cause) { if (cause instanceof ApiError && cause.status === 404) continue; throw cause; }
```
 Great.

 `resolvePeriod`:
```
async function resolvePeriod(): Promise<number | null> {
  const info = await getPeriodByMonth(month.value);
  if (!info) { periodId=null; periodMissing=true; return null; }
  periodId=info.id; periodMissing=false; return info.id;
}
```
 `load` same but no notice.
```
async function load(): Promise<void> {
 loading=true; error='';
 try {
  const id = await resolvePeriod();
  if (id===null) { batch=null; rows=[]; return; }
  try { const response = await getSettlement(id); batch=response.batch; rows=response.rows; }
  catch(cause) { if (cause instanceof ApiError && cause.status === 404) { batch=null; rows=[]; } else throw cause; }
 } catch (cause) {
   error.value = messageOf(cause);
 } finally { loading=false; }
}
```
 `run`: 
```
async function run(action: () => Promise<unknown>, successText: string): Promise<void> {
 if (submitting.value) return;
 submitting.value = true;
 error.value = '';
 try {
  await action();
  ElMessage.success(successText);
  await load();
 } catch (cause) {
  ElMessage.error(messageOf(cause));
 } finally { submitting.value = false; }
}
```
 Ensure if load throws? But load catches internally no throw. Good. If action throws and then load? no. Good.

 `handleGenerate`, `handleNewVersion`, `handleCreatePeriod`:
```
function handleGenerate(): void { ... void run(...); }
```
 handleCreatePeriod can use run? But success message '期间已创建' and then load. Existing handleCreatePeriod has separate submitting and no load? It did await ensurePeriod then load. We can use run to avoid duplication:
```
function handleCreatePeriod(): void {
 if (submitting.value) return;
 const targetMonth = month.value;
 void run(() => ensurePeriod(targetMonth), '期间已创建');
}
```
 But run after ensurePeriod calls load with month.value. Good. However if ensurePeriod resolves period created, load may find. Good.
 For `handleGenerate`, run with '草稿已生成'.
 `handleNewVersion` '新版本已生成'.

 `handleCheck`:
```
async function handleCheck(): Promise<void> {
 if (submitting.value) return;
 const id = periodId.value;
 if (id === null) return;
 submitting.value = true;
 try {
  const result = await checkSettlement(id);
  if (result.blocked) { ElMessage.warning(`存在阻断：${result.reason ?? '仍有抽检任务未验收'}（${result.unacceptedCount ?? 0} 项）`); }
  else { ElMessage.success('检查完成，无异常'); }
 } catch (cause) { ElMessage.error(messageOf(cause)); } finally { submitting.value = false; }
}
```
 Need no `error.value` for ElResult? Not needed.
 `handlePublish`:
```
async function handlePublish(): Promise<void> {
 if (submitting.value) return;
 const id = periodId.value;
 if (id === null) return;
 const confirmed = await confirmDanger('发布后结算结果将对外可见，确定发布吗？', { title: '发布结算', confirmText: '发布' });
 if (!confirmed) return;
 await run(() => publishSettlement(id), '发布成功');
}
```
 But run checks submitting itself. Fine.

 `onMonthChange`:
```
function onMonthChange(): void {
 userPickedMonth.value = true;
 void load();
}
```
 But when user selects month, value already updated by v-model? In template, `v-model="month"`. `onMonthChange` called after change. Good.

 `onMounted(async () => { await resolveDefaultMonth(); await load(); });`
 Might be good to await. Existing `onMounted(load)`. Use `onMounted(async () => { await resolveDefaultMonth(); await load(); });`
 `resolveDefaultMonth` internally catches no? It may throw; if it throws, onMounted will reject and load not called. But load catches errors; spec says if backtrack non 404 error, throw, by load's catch handle. But onMounted using `await resolveDefaultMonth(); await load();` means if resolve throws, load not called, error not set (because only finally resolving false) and unhandled promise. We need handle. How should we design? Spec says "回溯中某次请求非 404 报错 → 显示 `<el-result>` + 重试". So load needs run even if resolveDefaultMonth error? We can structure onMounted:
```
onMounted(async () => {
  try {
    await resolveDefaultMonth();
  } catch (cause) {
    error.value = messageOf(cause);
    loading.value = false;
    return;
  }
  await load();
});
```
 But if resolve throws, we set error. This matches. But resolveDefaultMonth sets resolving true/false. We set error then return. Fine.
 
 But in the algorithm spec says if error during backtrack, throw, by `load()` catch. However `load()` isn't running yet. Alternative make `load()` itself ensure default month first then load. But spec says onMounted first resolveDefaultMonth then load. Could do:
```
onMounted(async () => {
 await resolveDefaultMonth();
 await load();
});
```
and inside `resolveDefaultMonth` catch errors as described. Then load isn't called for error. Need set error. We'll wrap.
 
 Better make `initialize`:
```
async function initialize(): Promise<void> {
 try {
  await resolveDefaultMonth();
 } catch (cause) {
  error.value = messageOf(cause);
  return;
 }
 await load();
}
onMounted(initialize);
```
 But if resolveDefaultMonth catches all only non-404; yes.

 But note `load` has `loading=true` and `error=''`. If resolve error, we set error and not loading.

 Template `v-if="resolvingDefault || loading"` show skeleton. If resolve fails, resolving false and loading false, error true. Fine.

 Wait if initialize catches resolve error and sets error, not loading. But `loading` initially false. Good.

 `messageOf` used.
 
 Template:
```
<template>
 <section class="settlement-view">
  <header class="settlement-head">
   <div>...</div>
   <el-date-picker v-model="month" type="month" value-format="YYYY-MM" format="YYYY-MM" :clearable="false" :disabled="resolvingDefault" @change="onMonthChange" />
  </header>
  <el-skeleton v-if="resolvingDefault || loading" :rows="6" animated />
  <el-result v-else-if="error" icon="error" title="加载失败" :sub-title="error">
    <template #extra><el-button type="primary" @click="load">重试</el-button></template>
  </el-result>
  <template v-else>
   ...
  </template>
 </section>
</template>
```
 Should retry when error during resolve? The retry button only calls load, but if error came from resolveDefaultMonth with month maybe '', load may call getPeriodByMonth('') invalid. We should maybe retry calls initialize. Better define `handleRetry` that resets userPickedMonth? If default resolve error, retry should resolveDefaultMonth again. But `load` may use `month` maybe empty. Spec says `el-result` + 重试, 点击 retry maybe load. But for default error month empty maybe bad. Could implement `async function retry(): Promise<void> { error=''; if (!userPickedMonth.value) { await initialize(); } else { await load(); } }` But simpler: in error state button `@click="retry"`. We'll define:
```
async function retry(): Promise<void> {
 if (userPickedMonth.value) { await load(); return; }
 await initialize();
}
```
 But if error came from load (period info non-404), userPickedMonth false and month maybe set already; initialize would re-resolve default month and may be okay but could surprise. Actually if load failed after resolve default, retry should load again not re-backtrack? It may find same month. okay. But if month is empty due to resolve error, initialize retries. Fine.
 Need ensure `error` cleared. initialize doesn't clear loading but okay. `load` clears. For initialize error, set error. 

 But `load` doesn't call resolveDefault. So if manual mode false and month empty (e.g., user clears impossible), load would call getPeriodByMonth(''), 404 -> period missing. But retry avoids. Fine.

 Also after error in load, `el-result` shows retry; if userPickedMonth false, retry via initialize will call resolveDefaultMonth first. Good.

 Need onMonthChange: if user selects while error maybe. Fine.

 `el-date-picker` `v-model` expects string. Type fine.
 
 Template for batch info:
```
<div v-if="periodMissing" class="settlement-empty-actions">
 <el-empty description="该月期间尚未创建" />
 <el-button v-if="canCreatePeriod" type="primary" :loading="submitting" @click="handleCreatePeriod">创建期间</el-button>
</div>
<template v-else>
 <div v-if="batch" class="settlement-batch">
   <div class="settlement-batch-info">
    <span class="settlement-period-label">{{ month }}</span>
    <el-tag :type="batch.status === 'published' ? 'success' : 'info'">{{ statusLabel }}</el-tag>
    <span class="settlement-meta">版本 v{{ batch.version }}</span>
    <span v-if="batch.publishedAt" class="settlement-meta">发布于 {{ batch.publishedAt.slice(0, 10) }}</span>
   </div>
   <SettlementActions :batch-status="batch.status" :can-publish="canPublish" :loading="submitting" @generate-draft="handleGenerate" @check="handleCheck" @publish="handlePublish" @new-version="handleNewVersion" />
 </div>
 <div v-else class="settlement-empty-actions">
  <el-empty description="该期间暂无结算批次" />
  <el-button v-if="canPublish" type="primary" :disabled="submitting" :loading="submitting" @click="handleGenerate">生成草稿</el-button>
 </div>
 <SettlementTable :rows="rows" :loading="loading" />
</template>
```
 Wait action buttons disabled if period missing? In batch present period id exists. Good. But `SettlementActions` has `canPublish`; when false hides all. When true, loading may disable. Good.

 Empty batch `生成草稿` direct button should be `:disabled="submitting" :loading="submitting"`? Spec button `loading`? It says `<el-button :loading="submitting">生成草稿`. Use.

 Period missing create period: `:loading="submitting"`.

 Need style. Use CSS vars:
```
<style scoped>
.settlement-view { display:flex; flex-direction:column; gap: var(--space-3); }
.settlement-head { display:flex; align-items:flex-end; justify-content:space-between; gap: var(--space-2); }
.settlement-head h1 { font-size: var(--text-xl); font-weight:600; margin:0; }
.settlement-subtitle { margin-top: var(--space-1); font-size: var(--text-sm?) but spec 11.5; use 12? CSS var --text-xs 12. Color var(--muted); }
.settlement-batch { display:flex; align-items:center; justify-content:space-between; gap: var(--space-3); flex-wrap:wrap; padding: var(--space-3); border:1px solid var(--border); border-radius: var(--r-lg); background:var(--surface); }
.settlement-batch-info { display:flex; align-items:center; gap: var(--space-2); flex-wrap:wrap; }
.settlement-period-label { font-family: var(--font-mono); font-size: var(--text-sm); font-weight:600; }
.settlement-meta { font-size: 12px; color: var(--muted); }
.settlement-empty-actions { display:flex; flex-direction:column; align-items:center; gap: var(--space-2); }
</style>
```
 Avoid `align-items: flex-end` may be okay. Card no shadow. Fine.

 Need maybe set `.settlement-view` padding? Template outer layout may already. Existing none. Keep.

 SettlementTable:
```
<template>
 <div class="settlement-table">
   <el-skeleton v-if="loading" :rows="5" animated class="settlement-table-loading" />
   <el-empty v-else-if="rows.length === 0" description="暂无结算行" />
   <el-table v-else :data="rows" size="small" border>
    <el-table-column prop="userId" label="用户" width="80" />
    ...
   </el-table>
 </div>
</template>
```
 For aRate use:
```
<el-table-column label="A 完成率" width="100" align="right">
  <template #default="{ row }">{{ row.aRate }}%</template>
</el-table-column>
```
 This template destructuring type? In Vue template, row is any? It infers any maybe noImplicitAny? Vue template might not strictly type? Usually vue-tsc will complain about implicit any in template? We can define typed slot? With `<template #default="scope">{{ scope.row.aRate }}%</template>` and maybe scope.row any? Element Plus table column default slot type is `{ row: any; $index: number }`? It may be any in type definition; no error. But rule no any in code; type from library may be any but not our code. Fine.
 For totalPoints bold: can use `class-name="settlement-table-total"` on column and style `:deep(.settlement-table-total) { font-weight:600; }`. But class applies to cells? Element Plus `class-name` applied to cells. Or use custom template with span class. Simpler:
```
<el-table-column label="总分" width="90" align="right">
  <template #default="{ row }"><span class="total">{{ row.totalPoints }}</span></template>
</el-table-column>
```
 Need `.total { font-weight:600; color: var(--fg); }`. Good.
 For feedback `prop`.
 
 style:
```
<style scoped>
.settlement-table { border:1px solid var(--border); border-radius: var(--r-lg); background:var(--surface); overflow:hidden; }
.settlement-table-loading { padding: var(--space-3); }
.total { font-weight:600; color: var(--fg); }
</style>
```
 If el-empty inside border, it may have white bg. Fine.

 Need `rows.length===0` with rows prop maybe always array. Fine.

 SettlementActions:
Need decide icon. Use ArrowDown from '@element-plus/icons-vue'. Import:
```
import { ArrowDown } from '@element-plus/icons-vue';
```
 `const emit = defineEmits...`
 Template:
```
<template>
 <div class="settlement-actions">
  <template v-if="batchStatus === 'draft'">
   <el-button v-if="canPublish" type="primary" size="small" :disabled="loading" :loading="loading" @click="emit('publish')">发布</el-button>
   <el-dropdown v-if="canPublish" trigger="click">
    <el-button size="small" :disabled="loading">
      更多<el-icon class="el-icon--right"><ArrowDown /></el-icon>
    </el-button>
    <template #dropdown>
     <el-dropdown-menu>
      <el-dropdown-item @click="emit('generate-draft')">生成草稿</el-dropdown-item>
      <el-dropdown-item @click="emit('check')">检查异常</el-dropdown-item>
     </el-dropdown-menu>
    </template>
   </el-dropdown>
  </template>
  <template v-else>
   <el-button v-if="canPublish" type="primary" size="small" :disabled="loading" :loading="loading" @click="emit('new-version')">生成新版本</el-button>
  </template>
 </div>
</template>
```
 But when `canPublish` false, no buttons. Good. However the `更多` button contains icon and text; button text becomes `更多` with icon maybe text. Tests can find by text.

 Style:
```
.settlement-actions { display:flex; flex-wrap:wrap; gap: var(--space-2); align-items:center; }
```
 Need maybe `.el-icon--right` margin.

 Tests need maybe mock element-plus with actual and ElMessage. But if we mock Element Plus module, importing ElDatePicker and ElementPlus from same mocked module should work. Need define:
```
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
```
 But actual.ElMessage is a function with properties; spreading a function can lose call. But no direct ElMessage call. It also includes its own success etc; we then override with vi.fn. fine.
 Need also maybe mock `@element-plus/icons-vue`? actual no issue.

 However `vi.mock('element-plus', ...)` inside both test files; okay.

 But if we return `actual` spread and `ElMessage` object, TypeScript may complain in test imports? `import ElementPlus, { ElDatePicker, ElMessage } from 'element-plus';` Actual ElementPlus has default. The mocked module isn't typed at TS compile? Vitest handles.

 Need confirm utility mock:
 Views spec:
```
vi.mock('../utils/confirm', () => ({
  confirmDanger: vi.fn(),
  confirmAction: vi.fn(),
}));
```
 Components settlement spec:
```
vi.mock('../../utils/confirm', () => ({ confirmDanger: vi.fn(), confirmAction: vi.fn() }));
```
 Import `confirmDanger` from path. Use `vi.mocked(confirmDanger)`.

 But note SettlementView.vue imports confirmDanger from '../utils/confirm'. In test mock with same path. Good.

 Now tests.

Let's write SettlementView.spec.ts from scratch preserving original 3 titles. Need include new tests per spec. Let's design dynamic dates and mocks.

Imports:
```
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import ElementPlus, { ElDatePicker, ElMessage } from 'element-plus';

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

import SettlementView from './SettlementView.vue';
import { generateDraft, getSettlement } from '../api/settlement';
import type { SettlementBatch, SettlementRow } from '../api/settlement';
import { ensurePeriod, getPeriodByMonth } from '../api/period';
import { confirmDanger } from '../utils/confirm';
import { useSessionStore } from '../stores/session';
```
 Wait `vi.mock('element-plus')` should come before importing ElementPlus. Vitest hoists mocks; okay. But importing `ElDatePicker, ElMessage` after vi.mock is fine.

 Need `VueWrapper` type. `mount` return type `VueWrapper` generic. Use helper parameter type `VueWrapper`. Could import `VueWrapper` from '@vue/test-utils'. But generic may be default. Existing tests used ReturnType<typeof mount>. We can use `VueWrapper`. Good.

 Mocked variables:
```
const mockedGet = vi.mocked(getSettlement);
...
const mockedConfirmDanger = vi.mocked(confirmDanger);
const mockedElMessage = vi.mocked(ElMessage);
```
 But `ElMessage` mocked object; `vi.mocked(ElMessage.success)`? If we store `const successMessage = vi.mocked(ElMessage.success);`. However `ElMessage.success` type maybe function. Fine. But in beforeEach we need clear all mocks; mocks from element-plus created once. `vi.clearAllMocks()` will clear them. Good.

 Helpers:
```
function buildMonth(anchor: string, offset: number): string {
 const [yearText, monthText] = anchor.split('-');
 const year = Number(yearText);
 const monthIndex = Number(monthText);
 const date = new Date(year, monthIndex - 1 + offset, 1);
 return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}
const CURRENT_MONTH = new Date().toISOString().slice(0, 7);
const PREVIOUS_MONTH = buildMonth(CURRENT_MONTH, -1);
```
 But source's current month uses toISOString. test uses same.

 Mount:
```
function createMountOptions(permissions: string[]) {
 const pinia = createPinia();
 setActivePinia(pinia);
 const store = useSessionStore();
 store.$patch({ permissions });
 return {
  pinia,
  options: {
   global: {
    plugins: [pinia, ElementPlus],
    stubs: { teleport: true },
   },
  },
 };
}
function mountView(permissions: string[]) {
 const { options } = createMountOptions(permissions);
 return mount(SettlementView, options);
}
```
 Need maybe return pinia too not.

 Select month helper:
```
async function selectMonth(wrapper: VueWrapper, value: string): Promise<void> {
 const picker = wrapper.findComponent(ElDatePicker);
 picker.vm.$emit('update:modelValue', value);
 picker.vm.$emit('change', value);
 await flushPromises();
}
```
 Wait `findComponent(ElDatePicker)` with mocked element-plus actual component. Works.

 Button find:
```
function buttonByText(wrapper: VueWrapper, text: string) {
 return wrapper.findAll('button').find((button) => button.text() === text);
}
```
 Need if text includes spaces. Use exact. For el-button loading maybe text same.

 Dropdown:
```
function dropdownItemByText(wrapper: VueWrapper, text: string) {
 return wrapper.findAll('.el-dropdown-menu__item').find((item) => item.text() === text);
}
async function openMore(wrapper: VueWrapper) { await buttonByText(wrapper,'更多')?.trigger('click'); await flushPromises(); }
```
 But `buttonByText` returns DOMWrapper<HTMLButtonElement> | undefined. Good.

 Need `mockedElMessage.success` etc. In Element Plus mock, ElMessage is object. We can declare:
```
const successMessage = vi.mocked(ElMessage.success);
```
 But `ElMessage.success` may be `MessageFn`. fine.

 Need beforeEach:
```
beforeEach(() => {
 vi.clearAllMocks();
 mockedGetPeriod.mockResolvedValue({ id:1, month: CURRENT_MONTH, status:'active' });
 mockedGet.mockResolvedValue({ batch: BATCH, rows: [] }); // maybe existing tests need rows? For view spec maybe rows empty.
 mockedGenerate.mockResolvedValue(undefined);
 mockedEnsurePeriod.mockResolvedValue({ id:9, month: CURRENT_MONTH, status:'active', created:true });
});
```
 Existing first test expects `generate` after selecting 2026-12. But initial mount default may call `getPeriodByMonth` and `getSettlement`. We need adjust mock implementations to not interfere. Could set default rows empty to allow default not found? Then page maybe period missing? Wait if rows empty, default resolve: getPeriod current returns id1, getSettlement rows empty, continue previous. But previous mock getPeriod returns id1 too? Could loop 12. That's okay but extra calls. Existing first test after mount would have lots of calls. Then manual select 2026-12. Fine but counts not asserted except getSettlement last call with 7? But initial calls may have been with 1 many times; last call after manual should be 7. Good. But if all 12 getPeriod returns same id1, getSettlement called 12 times, then load on current month maybe. Not issue.

 However existing first test mocks `mockedGetPeriod.mockImplementation(async (month) => ({ id: month === '2026-12' ? 7 : 1, month, status:'active'}));` Set in test before mount? The test code currently sets at start then mount. We can preserve similarly. But default resolve will call getPeriod for many months and for `2026-12` returns 7, others 1. getSettlement default? set by beforeEach returns ROWS? For view spec maybe we can set rows empty? Existing first test doesn't check `getSettlement` initial except after manual. If beforeEach default getSettlement returns { BATCH, rows: [] } for all ids, default resolve will not find data and loop 12, then load current month. Fine. Manual select 2026-12, getPeriod returns 7, getSettlement returns {BATCH, rows: []}. Then button generate. Fine.
 
 But the new default tests need mocks set accordingly and should not have initial extraneous data. We'll adjust in each.

 BATCH and ROWS:
 For view spec, use `ROWS = []` by default. New test needs row. In each test set individual.

 Let's design each test.

 Existing test 1: `选月后用解析出的数字 id 调 getSettlement`
 - This test should use a row maybe not needed. We'll keep title.
 - Before mount, set getPeriod implementation as above. getSettlement default maybe returns { BATCH, rows: [] }. mount, then selectMonth wrapper '2026-12'. But initial load may already select current? The default resolve loop could set month to current because no data, then load. Then selectMonth.
 - `expect(mockedGetPeriod).toHaveBeenLastCalledWith('2026-12');` after manual. But wait selectMonth first emits update:modelValue and change -> onMonthChange -> load -> `getPeriodByMonth('2026-12')`. Then flush. So last call with 2026-12. Good.
 - `expect(mockedGet).toHaveBeenLastCalledWith(7);` after load. But previous default resolve maybe last call? After select and load, last is 7. Good.
 - Then find `生成草稿`. But with batch status draft, the direct "生成草稿" is in dropdown, not direct button. Existing test `buttonByText` would fail. We need update to use dropdown item. However `generate` in empty batch? Here BATCH status draft, so button is in dropdown. We can open more and click dropdown item "生成草稿". The earlier expectation `expect(generate).toBeDefined()` should be updated to `expect(generate).toBeDefined()` for dropdown item. We'll use `findDropdownItem` not button. Then expect mockedGenerate called with 7.
 Need maybe after selectMonth and load, `mockedGet` returns batch status draft rows empty. The page shows batch card. Good.

 Existing test 2: `期间不存在时不显示生成/检查/发布按钮`
 - set mockedGetPeriod null. But initial default resolve: Since getPeriodByMonth returns null for all 12, loop 12, month current, then load getPeriod null, periodMissing. Good.
 - Mount, flush.
 - expect text contains '该月期间尚未创建'.
 - Need operation buttons: direct "发布"? There is no direct because periodMissing no batch and no SettlementActions. Existing operation buttons filter ['生成草稿','检查异常','发布']. With new UI, none anyway. But note there is no direct "创建期间"? not in list. Fine.
 - `.findAll('button')` maybe no operation buttons. Good.
 - expect get not called? Initial default resolve: because getPeriodByMonth returns null for all months, `getSettlement` never called. load also not called because period missing. So `expect(mockedGet).not.toHaveBeenCalled()` still true. Good.
 
 Existing test 3: `有 config.admin 时创建期间后重新加载`
 - Set `periodCreated=false`; getPeriod implementation returns null when false, else id9. getSettlement returns {batch:{...BATCH, periodId:9}, rows: []}.
 - mount. Initial default resolve: getPeriod null 12 months, no getSettlement; month current; load null -> periodMissing. expect text.
 - But the old test selects input first by setValue to 2026-12 and trigger change. With new UI we need selectMonth. But note `periodCreated=false`; selectMonth '2026-12' triggers load, getPeriod implementation for month false returns null -> periodMissing.
 - Find "创建期间". Click. periodCreated=true; handleCreatePeriod calls ensurePeriod('2026-12') then load. load getPeriod returns 9, getSettlement returns batch periodId 9. Good.
 - Assert ensurePeriod called with '2026-12'; last getPeriod with '2026-12'; last getSettlement 9.
 Good.

 New test 1: `当月无数据回溯到上月`
 - Need set current month dynamic. Use `CURRENT_MONTH`, `PREVIOUS_MONTH`.
 - Mock getPeriod to return id based on month: current id1, prev id2; maybe for other months null to stop? But default resolve will start current. If current rows empty, continue previous. If prev rows row, stop. So getPeriod called current and prev only; no other months. Good.
 - `mockedGetPeriod.mockImplementation(async (month: string) => {
     if (month === CURRENT_MONTH) return { id: 1, month, status:'active' };
     if (month === PREVIOUS_MONTH) return { id: 2, month, status:'active' };
     return null;
   });`
 - `mockedGet.mockImplementation(async (periodId: number) => {
     if (periodId === 1) return { batch: { ...BATCH, periodId:1 }, rows: [] };
     return { batch: { ...BATCH, periodId:2 }, rows: [ROW] };
   });`
 - Mount `['settlement.view','settlement.publish']`, flush.
 - On mount: resolveDefaultMonth: current getPeriod 1, getSettlement 1 rows empty, prev getPeriod 2, getSettlement 2 rows row -> month=prev, return. load: getPeriod prev -> 2, getSettlement 2 rows row. So getPeriod called current, prev, prev = 3; getSettlement called current(1), prev(2), load prev(2)=3. Test says at least 2. Assert `>=2`. `month` display? We can assert text contains `PREVIOUS_MONTH`. Skeleton gone. Page shows settlement row. `wrapper.text()` contains '结算中心' and not '暂无结算行'. Could assert `wrapper.text()).not.toContain('暂无结算行')` or contains user ID. Good.
 - But note because `mockedGet.mockResolvedValue` in beforeEach? Test overrides with `mockImplementation`, fine.
 - Need `getPeriodByMonth` call at least 2. Good.
 
 New test 2: `全部无数据显示当月空状态`
 - `mockedGetPeriod.mockResolvedValue(null)`. Default resolve loops 12 null, month current. load getPeriod null -> periodMissing. Assert getPeriod called 12 times? Wait after resolve loop 12, then load calls again -> 13. Spec says getPeriodByMonth called 12 times? New test spec says "getPeriodByMonth 被调用 12 次" but source algorithm onMounted calls resolveDefaultMonth then load; if all periods null, resolve loops 12, then load calls 13. Hmm spec's test says getPeriodByMonth gets 12 times, maybe they assume no duplicate? But our onMounted does duplicate. We need align. The spec says onMounted先 resolveDefaultMonth再 load; then all no data => resolve loops 12, load calls 1 = 13. But test expectation in spec says 12? It says "getPeriodByMonth 被调用 12 次". That conflicts. We are told spec; but actual code and tests can be adapted? We should implement per spec but tests should reflect actual. We can assert `>=12` maybe? DoD only says test coverage, not exact. We'll write `expect(mockedGetPeriod.mock.calls.length).toBeGreaterThanOrEqual(12)` and maybe `toBe(13)`? Better assert `>=12` to avoid brittle. New test intent: all no data show current month. Use dynamic CURRENT_MONTH. Assert wrapper text contains `CURRENT_MONTH` and '该月期间尚未创建'. Count >=12. But original new test spec says 12. Could we optimize onMounted to avoid duplicate for all null? Maybe we can make onMounted not call load separately if resolveDefaultMonth has no data? But spec requires both. Yet test could be adjusted. We'll use `toBeGreaterThanOrEqual(12)`.
 - Need maybe `mockedGet` not called because getPeriod null. assert not called.

 New test 3: `手动选月份后不回溯`
 - Initial default should find data in CURRENT_MONTH (rows [ROW]) so resolve stops current. Then load current. Count getPeriod initial calls. Need after initial load record counts. Then selectMonth '2026-10' (some month not previous). Set getPeriod mock returns id for any month and getSettlement rows [ROW] for all. But if initial current finds data, only current period called twice? Let's calculate: resolveDefaultMonth: current getPeriod id current, getSettlement rows row => return. load: current getPeriod id current, getSettlement rows row. So getPeriod calls 2, getSettlement calls 2. Then selectMonth '2026-10': onMonthChange userPickedMonth true load -> getPeriod called 1 more, getSettlement 1 more. The test asserts "getPeriodByMonth 被调用次数不增加（或只增加 1 次，即用户选的月份）". We can record `periodCallsAfterInitial = mockedGetPeriod.mock.calls.length; settlementCallsAfterInitial = mockedGet.mock.calls.length;` then select, assert `mockedGetPeriod.mock.calls.length === periodCallsAfterInitial + 1` and `mockedGet.mock.calls.length === settlementCallsAfterInitial + 1`. That proves no backtrack (backtrack would add more). Good.
 - Need ensure initial current finds data. Set `mockedGetPeriod` returns `{ id: 101, month, status:'active' }` for all. `mockedGet` returns `{ batch: BATCH, rows: [ROW] }` for all.
 - Mount, flush. Record counts. Then selectMonth '2026-10'. But note `selectMonth` emits update:modelValue and change. `onMonthChange` sets userPickedMonth true then load; fine. Assert.
 - Could also assert month text shows 2026-10 after selection.
 
 New tests publish confirmation:
 In view spec or settlement spec? Spec says view spec publish confirmation. We'll include in SettlementView.spec perhaps.
 Need test "发布需要二次确认": mock confirmDanger false. Initial default should find data current and show draft batch with publish button. We need render view with `settlement.publish`. Click 发布. Since SettlementActions direct primary. Use buttonByText wrapper '发布'. But note `buttonByText` finds el-dropdown maybe? There is only direct publish. Good.
 `confirmDanger` returns false. Expect `publishSettlement` not called. Need import publishSettlement and mimicked. In view spec we import publishSettlement. Add `const mockedPublish = vi.mocked(publishSettlement);`. In beforeEach clear. Good.
 Test "确认后发布成功": mock confirmDanger true; click publish; expect mockedPublish called with period id current (need know id). We can use id 1? But period id from mock maybe `1`. Set getPeriod current id 1. Or track. We'll set explicit. Assert mockedElMessage.success called with '发布成功'. But ElMessage.success may have been called by other actions? Only publish. Before clearAll. Good.
 
 But note after publish, `run` calls `load()`. With mock getSettlement still draft maybe, but success message is before load. We assert after flush. `mockedElMessage.success` called. Good.

 Need import `publishSettlement` in view spec. Also `confirmDanger`.

 Do we also need test "发布后行只读..." in settlement.spec. We'll update there.

 Let's design settlement.spec.ts from scratch preserving existing titles and adding new. It imports SettlementView and APIs. Use dynamic current month. We'll set default current month data. In this file, existing tests rely on default initial load and batch draft. We'll adapt.

 Need `vi.mock('element-plus')` same as view. `vi.mock('../../api/settlement')`, `vi.mock('../../api/period')`, `vi.mock('../../utils/confirm')`.
 Imports.

 Helpers:
 `CURRENT_MONTH` dynamic. But existing tests in settlement.spec set input to '2026-12'; need update to dynamic or keep? Old `renderView` sets input to 2026-12. But default month may be current. To keep deterministic, dynamic. Use `CURRENT_MONTH` and `DRAFT_BATCH.periodId`? existing `DRAFT_BATCH` has periodId 1 and `mockedGetPeriod` in beforeEach returns id1 month CURRENT_MONTH. So default current is CURRENT_MONTH. `renderView` could select CURRENT_MONTH or rely on initial. Existing tests call `renderView` which selected 2026-12. We'll rewrite `renderView` to wait initial and maybe select CURRENT_MONTH? But default is already current. We can just mount and flush, unless we need userPickedMonth? For action tests not. We'll have:
```
async function renderView(permissions: string[]) {
 const wrapper = mountView(permissions);
 await flushPromises();
 return wrapper;
}
```
 But default resolve with getSettlement rows [ROW] current returns data and load. Good.
 We can also select month for explicit tests. Not necessary.

 Need `buttonByText` `.el-button` maybe. Since migrations updated. We'll use `wrapper.findAll('.el-button')`. But note more dropdown trigger is an el-button too; direct publish and dropdown. For button texts, el-button text may include icon. `text()` returns label only? With icon, `text()` maybe includes spaces. Better use `button.text().trim() === text`. We'll use `.text().trim()`. Use `filter`.
 
 `dropdownItemByText`:
```
function dropdownItemByText(wrapper: VueWrapper, text: string) {
 return wrapper.findAll('.el-dropdown-menu__item').find((item) => item.text().trim() === text);
}
```
 To open dropdown:
```
async function openMoreMenu(wrapper: VueWrapper) {
 const more = wrapper.findAll('.el-button').find(b => b.text().trim() === '更多');
 await more?.trigger('click');
 await flushPromises();
}
```

 Existing test 1 `生成草稿→检查异常→发布流程`
 - In beforeEach, mockedGet returns DRAFT_BATCH rows [ROW]. So page shows draft batch, direct publish, more menu.
 - Need click generate draft in dropdown: openMoreMenu then dropdownItemByText '生成草稿' click; await. expect mockedGenerate called with 1.
 - click check similarly: open more -> '检查异常' click; expect check called; wrapper text contains? ElMessage success mocked, not text in DOM. Existing test expects `wrapper.text()).toContain('无异常')`. But we now use ElMessage.success, not DOM text. Spec says no `<p class=notice>`. So updated test should assert `mockedElMessage.success` called with '检查完成，无异常'. We'll adjust. We can also check `mockedCheck`.
 - click publish direct. But after generate and check, batch still draft? mock get returns draft always. Click direct publish. Before click need mock confirmDanger true. In test: `mockedConfirmDanger.mockResolvedValue(true);` before click.
 - expect publish called with 1; `mockedElMessage.success` called with '发布成功'.
 Good.

 Existing test 2 `组长看不到发布按钮` -> renderView ['settlement.view']; assert buttonByText '发布' undefined. Also "更多" hidden? We can assert no '发布'. Good.

 Existing test 3 `发布后行只读，修改入口生成新版本`
 - Before render, set `mockedGet.mockResolvedValue({ batch: { ...DRAFT_BATCH, status: 'published', publishedAt: ... }, rows: ROWS })`.
 - Mount and flush.
 - expect text contains '已发布'.
 - expect no button text includes '编辑' (there are no edit buttons anyway).
 - Click "生成新版本" direct. Mock confirm? createNewVersion not dangerous? no confirm. expect called with 1; expect ElMessage.success called with '新版本已生成'. Good.

 New tests:
 1. `草稿状态显示发布主按钮和更多菜单`
    - renderView ['settlement.view','settlement.publish'] with draft.
    - assert buttonByText '发布' defined.
    - openMoreMenu; assert dropdownItemByText '生成草稿' and '检查异常' defined.
 2. `已发布状态显示生成新版本主按钮`
    - published batch; assert buttonByText '生成新版本' defined; buttonByText '发布' undefined.
 3. `无权限时操作按钮隐藏`
    - renderView ['settlement.view'] with draft; assert '发布'/'生成草稿'/'检查异常' all undefined. The more trigger hidden so generate/check not rendered. Good.

 Need maybe assert direct empty batch "生成草稿" in view spec? Not needed.

 Need type issues with `findComponent(ElDatePicker)` if ElDatePicker component not exposed? Actually `ElDatePicker` is a component. Good.

 Potential issue: In test importing ElementPlus from mocked module with actual default. The plugin component names maybe intact.

 Potential issue: `stubs: { teleport: true }` may not stub all teleports if Element Plus uses `Teleport` but in Vue 3 `teleport` stub key is `teleport`? Yes.

 Potential issue: `ElMessage` mocked object with actual spread may not be callable; but element-plus plugin may call ElMessage? no. In source SettlementView imports `ElMessage`; but when plugin installs, no. Good.

 Potential issue with `vi.mock('element-plus')` and `import ElementPlus, { ElDatePicker, ElMessage } from 'element-plus';` The `importOriginal` type includes `typeof import('element-plus')`. Fine.

 Potential issue: `vi.mocked(ElMessage.success)` after vi.mock may type error because `ElMessage.success` is `MessageFn` with type and vi.mocked expects function. It is function. okay.

 Need maybe use `vi.mocked(ElMessage.success).mockClear()`? `vi.clearAllMocks()` clears all vi.fn, including those. Good.

 Now we need prepare JSON meta. But before output, ensure no forbidden modifications. Only 5 files.

 Let's craft final code. Need carefully write full files.

Double-check `SettlementView.vue` import order and no unused. `canCreatePeriod`, `canPublish` used. `submit` etc. `settlement-actions` component imported. 
`buildRecentMonths` uses `new Date(year, monthIndex - 1 - index, 1)`. Need handle year/month invalid. `Number.isInteger(monthIndex)` works. `new Date` with month 0 etc.
`messageOf` used in run, load, handleCheck, initialize.
`retry` used in template. 

Maybe we should not use `ElMessage` in `run` for `handleGenerate` if it is called from direct empty batch. Good.

Potential issue: `handleGenerate` in `run` if periodId null returns. In empty batch, periodId not null. Good.
`handlePublish` calls `await confirmDanger` but if confirmDanger throws (not expected) might reject; okay. But we could wrap: not needed. 
`handleCheck` uses `submitting` but doesn't use `canOperate`; period id exists.
`onMounted(initialize)` where initialize defined before.

Template date picker width? Could set style maybe. No need.

Now test source `selectMonth` emits both events. But when emitting `update:modelValue`, the parent `v-model` will set month. When emitting `change`, parent `onMonthChange` calls `userPickedMonth=true; void load()`. `load` starts async and calls getPeriod. Then `flushPromises` resolves. Good.
 But note `picker.vm.$emit('update:modelValue', value)` may not trigger v-model because `v-model` on component expects prop `modelValue` and event `update:modelValue`. Yes.

Potential issue: In Element Plus date picker for month type, component's `v-model` may not trigger `change` when `update:modelValue` emitted manually then change; but our test emits both.

Potential issue: In source, `@change="onMonthChange"` on `<el-date-picker>` means listen to component's `change`. Good.

Now let's think about `resolveDefaultMonth`: If current month has period null, loop continues months. If period exists but settlement 404, continue. If rows 0, continue. If rows >0, set month and return. `month` set to candidate. It does not set `periodId` or batch. Then `load` will call getPeriod again. Fine.
If all null or no data, `month.value=currentMonth`. Good.
If `getPeriodByMonth` throws non-404 for candidate (e.g., 500), it throws. `initialize` catches and sets error. Since `resolvingDefault` finally false. Good.
`getSettlement` non-404 throws; `resolveDefaultMonth` lets it propagate; initialize catches. Good.
`userPickedMonth` if true at initialize? Initially false. retry after manual error true then load. Good.

Do we need `loading` state for resolve? We combine `resolvingDefault || loading`.

One concern: In `load`, after `resolvePeriod` if period missing, sets batch null rows empty. Good. If `getSettlement` 404, sets batch null rows empty. But do we set `periodMissing` false? resolvePeriod would have set false before. Good.

Now styles: Use CSS vars. `--space-3` etc. Some tokens define `--space-*`. Good.
`--r-lg` defined. `--text-xl` etc. Good.

In `SettlementActions.vue`, `el-dropdown` trigger click may not render items before click. Good.
Need `ElIcon` component? We use `<el-icon>` global Element Plus registered. It is globally available. Import ArrowDown. Good.
Maybe `ArrowDown` is a component; using `<ArrowDown />` with script setup import works.
 
Could there be issue with `el-dropdown-item @click="emit('generate-draft')"` when item clicked, it might close dropdown but emit works. fine.

 Need ensure no hard-coded color. Element Plus component default colors are from theme mapping, okay; our CSS only vars. No style `color` values. Good.

Now tests: Let's draft exact code.

View spec:

```
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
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

import ElementPlus, { ElDatePicker, ElMessage } from 'element-plus';
import SettlementView from './SettlementView.vue';
import { generateDraft, getSettlement, publishSettlement } from '../api/settlement';
import type { SettlementBatch, SettlementRow } from '../api/settlement';
import { ensurePeriod, getPeriodByMonth } from '../api/period';
import { confirmDanger } from '../utils/confirm';
import { useSessionStore } from '../stores/session';

const mockedGet = vi.mocked(getSettlement);
...
const mockedConfirmDanger = vi.mocked(confirmDanger);
const successMessage = vi.mocked(ElMessage.success);
```
 Wait `vi.mocked(ElMessage.success)` maybe method not vi.fn? In mock we set `success: vi.fn()`. actual.ElMessage.success may be readonly? no. Fine.
 
But we need `errorMessage` maybe not used in view tests? We might assert maybe not. We only need success. Could still declare `const successMessage = vi.mocked(ElMessage.success);` and use. Good. `ElMessage.error` not used.

`const ROW: SettlementRow = { ... }` for one row.
`const BATCH: SettlementBatch`.

`function buildMonth...`

 `CURRENT_MONTH` const generated after import. Good.

 `function mountView(permissions: string[]): VueWrapper { ... }`

But `VueWrapper` generic requires component type? It might be `VueWrapper<ComponentPublicInstance>` by default? In @vue/test-utils v2, `mount` returns `VueWrapper<T>` where T is component instance. `VueWrapper` generic default maybe `VueWrapper<ComponentPublicInstance>`. We can use `ReturnType<typeof mount>`? Existing tests used that. Simpler:
```
type Wrapper = ReturnType<typeof mount>;
```
But mount generic from component may infer. Use `ReturnType<typeof mount>`. But helper functions with wrapper can use that type:
```
type Wrapper = ReturnType<typeof mount>;
function mountView...: Wrapper { return mount(...); }
function buttonByText(wrapper: Wrapper, text: string) { ... }
```
 This avoids importing VueWrapper. But `ReturnType<typeof mount>` maybe broad. Fine. We'll use type alias `type TestWrapper = ReturnType<typeof mount>;`. Yet `mount` is generic, ReturnType without type args maybe defaults to `VueWrapper<any>`? It may include any? Could trigger no-any? It's type-level from library; okay. But to be safe use `VueWrapper` from test-utils. Let's import:
```
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
```
 `VueWrapper` generic default likely `VueWrapper<ComponentPublicInstance>`. Use `VueWrapper`.

 In `findComponent(ElDatePicker)`, no type issue. 

`function selectMonth(wrapper: VueWrapper, value: string): Promise<void>`.

Implementation:
```
async function selectMonth(wrapper: VueWrapper, value: string): Promise<void> {
  const picker = wrapper.findComponent(ElDatePicker);
  picker.vm.$emit('update:modelValue', value);
  picker.vm.$emit('change', value);
  await flushPromises();
}
```
 Could TypeScript complain `picker.vm` might be unknown? It is ComponentPublicInstance. `$emit` exists. Good.

`function dropdownItemByText` in view spec maybe only for first test. Need define.
```
function dropdownItemByText(wrapper: VueWrapper, text: string) {
  return wrapper
    .findAll('.el-dropdown-menu__item')
    .find((item) => item.text().trim() === text);
}
```
`async function openMoreMenu(wrapper: VueWrapper) { await buttonByText(wrapper,'更多')?.trigger('click'); await flushPromises(); }`
Note if `buttonByText` returns undefined, optional chaining on `trigger`? `await buttonByText(...)?` is syntax `await (buttonByText(...)? .trigger())` maybe okay. Better:
```
const trigger = buttonByText(wrapper, '更多');
if (!trigger) throw new Error('更多按钮不存在');
await trigger.trigger('click');
await flushPromises();
```
 But tests can throw if not present. Use optional and maybe no issue. We'll use explicit.

`buttonByText`: 
```
function buttonByText(wrapper: VueWrapper, text: string) {
  return wrapper.findAll('button').find((button) => button.text().trim() === text);
}
```
 Element Plus button text may include `\n` but trim. good.

BeforeEach:
```
beforeEach(() => {
 vi.clearAllMocks();
 mockedGetPeriod.mockResolvedValue({ id: 1, month: CURRENT_MONTH, status: 'active' });
 mockedGet.mockResolvedValue({ batch: BATCH, rows: [] });
 mockedGenerate.mockResolvedValue(undefined);
 mockedPublish.mockResolvedValue(undefined);
 mockedEnsurePeriod.mockResolvedValue({ id: 9, month: CURRENT_MONTH, status:'active', created:true });
});
```
 But `vi.clearAllMocks()` will reset implementations to undefined? Actually clearAllMocks clears calls but not implementations? It resets mock.calls but not implementation? `clearAllMocks` clears mock.calls, instances, contexts, results but does NOT reset implementations. But in tests we set in beforeEach. okay. If implementation set by previous test, `mockResolvedValue` resets. good.

 But `vi.clearAllMocks()` also clears element-plus ElMessage success mock call counts; good.

Existing test 1:
```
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
});
```
 But note initial default resolve before selectMonth: `mockedGetPeriod` returns id 1 for current month and maybe prev etc. `mockedGet` rows empty. It loops 12 all getPeriod id 1 status; getSettlement rows empty; after 12 month set current. Then load current getPeriod 1, getSettlement 1. Fine.
 When `selectMonth('2026-12')`, onMonthChange sets userPickedMonth true load. getPeriod `month === '2026-12' ? 7` yes. getSettlement 7. Good.

 But earlier `mockedGetPeriod` implementation for default current month if current month is 2026-12 (if actual current is 2026-12) then initial default will get id 7 and getSettlement rows empty -> continue, find previous id 1, etc. Then after loop month set current = 2026-12. load getSettlement 7. Fine. Last call before select might be getSettlement 1? Actually load after resolve on current: getPeriod current -> 7, getSettlement 7. Then selectMonth 2026-12, getPeriod -> 7, getSettlement -> 7. last call 7. Good.

 But `expect(mockedGetPeriod).toHaveBeenLastCalledWith('2026-12')` after select passes because select calls getPeriod. good.
 
 Existing test 2:
```
it('期间不存在时不显示生成/检查/发布按钮', async () => {
 mockedGetPeriod.mockResolvedValue(null);
 const wrapper = mountView([...]);
 await flushPromises();
 expect(wrapper.text()).toContain('该月期间尚未创建');
 const operationButtons = wrapper.findAll('button').filter((button) => ['生成草稿','检查异常','发布'].includes(button.text().trim()));
 expect(operationButtons.length).toBe(0);
 expect(mockedGet).not.toHaveBeenCalled();
});
```
 In Source, when periodMissing, no SettlementActions. There might be a "创建期间" button if canCreatePeriod false (we use perms without config.admin). So not operation. Good.

 Existing test 3:
```
it('有 config.admin 时创建期间后重新加载', async () => {
 let periodCreated = false;
 mockedGetPeriod.mockImplementation(async (month) => {
   if (!periodCreated) return null;
   return { id: 9, month, status:'active' };
 });
 mockedGet.mockResolvedValue({ batch: { ...BATCH, periodId:9 }, rows: [] });

 const wrapper = mountView([...config.admin]);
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
```
 But initial default resolve with getPeriod null 12 months; load null -> period missing. Then selectMonth '2026-12' sets userPickedMonth true; load getPeriod null (periodCreated false) -> periodMissing. Create appears. `periodCreated=true` then click. handleCreatePeriod calls ensurePeriod('2026-12') via run, then load getPeriod(2026-12) returns 9, getSettlement 9. Good. `getPeriod last called with '2026-12'` though there was another call? selectMonth caused load with '2026-12' before create; so last after create is '2026-12'. okay.
 
 New default test 1:
```
it('当月无数据回溯到上月', async () => {
 mockedGetPeriod.mockImplementation(async (month: string) => {
  if (month === CURRENT_MONTH) return { id: 1, month, status:'active' };
  if (month === PREVIOUS_MONTH) return { id: 2, month, status:'active' };
  return null;
 });
 mockedGet.mockImplementation(async (periodId: number) => {
  if (periodId === 2) return { batch: { ...BATCH, periodId: 2 }, rows: [ROW] };
  return { batch: { ...BATCH, periodId: 1 }, rows: [] };
 });
 const wrapper = mountView([...]);
 await flushPromises();
 expect(mockedGetPeriod.mock.calls.length).toBeGreaterThanOrEqual(2);
 expect(mockedGet.mock.calls.length).toBeGreaterThanOrEqual(2);
 expect(wrapper.text()).toContain(PREVIOUS_MONTH);
 expect(wrapper.text()).not.toContain('暂无结算行');
});
```
 Note if `CURRENT_MONTH` actual maybe 2026-02? buildMonth works with offset -1 across year. fine.
 
 New default test 2:
```
it('全部无数据显示当月空状态', async () => {
 mockedGetPeriod.mockResolvedValue(null);
 const wrapper = mountView([...]);
 await flushPromises();
 expect(mockedGetPeriod.mock.calls.length).toBeGreaterThanOrEqual(12);
 expect(wrapper.text()).toContain(CURRENT_MONTH);
 expect(wrapper.text()).toContain('该月期间尚未创建');
 expect(mockedGet).not.toHaveBeenCalled();
});
```
 
 New manual test:
```
it('手动选月份后不回溯', async () => {
 mockedGetPeriod.mockResolvedValue({ id: 101, month: CURRENT_MONTH, status:'active' });
 mockedGet.mockResolvedValue({ batch: BATCH, rows: [ROW] });
 const wrapper = mountView([...]);
 await flushPromises();
 const periodCalls = mockedGetPeriod.mock.calls.length;
 const settlementCalls = mockedGet.mock.calls.length;
 expect(periodCalls).toBeGreaterThanOrEqual(1);

 await selectMonth(wrapper, '2026-10');
 expect(mockedGetPeriod.mock.calls.length).toBe(periodCalls + 1);
 expect(mockedGet.mock.calls.length).toBe(settlementCalls + 1);
 expect(wrapper.text()).toContain('2026-10');
});
```
 But `mockedGetPeriod.mockResolvedValue({ id: 101, month: CURRENT_MONTH ...})` used for all months; when user selects 2026-10 it returns id 101 with month CURRENT_MONTH? We mockResolvedValue object with `month: CURRENT_MONTH`, not dynamic. The function uses previous implementation with static object; getPeriod mockResolvedValue doesn't use args. If we want dynamic month, use `mockImplementation(async (month) => ({ id: 101, month, status:'active' }))`. Do that. Then initial default current finds data and stops. Good.
 
 For publish tests:
```
it('发布需要二次确认', async () => {
 mockedGetPeriod.mockResolvedValue({ id: 1, month: CURRENT_MONTH, status:'active' });
 mockedGet.mockResolvedValue({ batch: BATCH, rows: [ROW] });
 mockedConfirmDanger.mockResolvedValue(false);
 const wrapper = mountView([...]);
 await flushPromises();

 const publish = buttonByText(wrapper, '发布');
 expect(publish).toBeDefined();
 await publish?.trigger('click');
 await flushPromises();
 expect(mockedConfirmDanger).toHaveBeenCalled();
 expect(mockedPublish).not.toHaveBeenCalled();
});
```
 But note `mockedGetPeriod.mockResolvedValue` static maybe month not current? It doesn't matter for display. But initial default current finds id1 because getPeriod returns object irrespective month; getSettlement rows [ROW], so stops current. Good.

 `it('确认后发布成功', async () => {
   mockedGetPeriod.mockResolvedValue({ id: 1, ...});
   mockedGet.mockResolvedValue({ batch: BATCH, rows: [ROW] });
   mockedConfirmDanger.mockResolvedValue(true);
   const wrapper = mountView([...]);
   await flushPromises();
   const publish = buttonByText(wrapper,'发布');
   await publish?.trigger('click');
   await flushPromises();
   expect(mockedPublish).toHaveBeenCalledWith(1);
   expect(successMessage).toHaveBeenCalledWith('发布成功');
 });
`
 Need `successMessage` from ElMessage.success. But vi.mocked(ElMessage.success) maybe `successMessage` is a mock. `expect(successMessage).toHaveBeenCalledWith(...)`.
 But if `ElMessage.success` is overwritten with vi.fn, `successMessage` is that. Good.

 Potential issue: `mockedPublish` may be called with periodId 1 in initial if no extra. Good.
 
Now settlement.spec.ts. We'll write similarly with imports.

Need `BATCH` and `ROWS` from before. `DRAFT_BATCH` as existing. `CURRENT_MONTH` dynamic.

We may not need date picker interaction in settlement spec. We'll mount and wait. But initial default resolve with getPeriod returned id1 and getSettlement rows [ROW] current. Good.

`mockedGetPeriod` in beforeEach: `mockResolvedValue({ id:1, month: CURRENT_MONTH, status:'active' });`
`mockedGet`: `mockResolvedValue({ batch: DRAFT_BATCH, rows: ROWS });` This ensures current default stops because rows length >0. Good, no duplicate month looping. Fine.

But existing test "发布后行只读..." overrides before render. Good.

`renderView` helper:
```
async function renderView(permissions: string[]) {
 const wrapper = mountView(permissions);
 await flushPromises();
 return wrapper;
}
```
 But if default resolve and load both use same mocks, okay.
 
`mountView` global plugins and stubs.

`buttonByText`, `openMoreMenu`, `dropdownItemByText`.

 Existing flow test:
```
it('生成草稿→检查异常→发布流程', async () => {
 const wrapper = await renderView(['settlement.view','settlement.publish']);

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
});
```
 Need after generate click, run calls load. The dropdown may close/open; openMoreMenu for check should work. `openMoreMenu` finds more button. After load, component re-renders. Good.
 But note after clicking generate, the `ElMessage.success` mock was called with '草稿已生成'. Then successMessage also has previous calls. We assert for check success with `toHaveBeenCalledWith('检查完成，无异常')` fine despite previous. For publish success fine. 
 `mockedCheck.mockResolvedValue({ blocked:false })` set in beforeEach.
 `mockedConfirmDanger` default? We should set in test before click. 
 `mockedPublish` not dangerous? no.
 
 Existing group leader test:
```
it('组长看不到发布按钮', async () => {
 const wrapper = await renderView(['settlement.view']);
 expect(buttonByText(wrapper, '发布')).toBeUndefined();
});
```
 Good.

 Existing published test:
```
it('发布后行只读，修改入口生成新版本', async () => {
 mockedGet.mockResolvedValue({ batch: { ...DRAFT_BATCH, status:'published', publishedAt:'2026-12-14T10:00:00Z' }, rows: ROWS });
 const wrapper = await renderView([...]);
 expect(wrapper.text()).toContain('已发布');
 expect(wrapper.findAll('.el-button').some((button)=>button.text().includes('编辑'))).toBe(false);
 const newVersion = buttonByText(wrapper, '生成新版本');
 expect(newVersion).toBeDefined();
 await newVersion?.trigger('click');
 await flushPromises();
 expect(mockedNewVersion).toHaveBeenCalledWith(1);
 expect(successMessage).toHaveBeenCalledWith('新版本已生成');
});
```
 Good.

 New tests:
```
it('草稿状态显示发布主按钮和更多菜单', async () => {
 const wrapper = await renderView(['settlement.view','settlement.publish']);
 expect(buttonByText(wrapper,'发布')).toBeDefined();
 await openMoreMenu(wrapper);
 expect(dropdownItemByText(wrapper,'生成草稿')).toBeDefined();
 expect(dropdownItemByText(wrapper,'检查异常')).toBeDefined();
});
```
 `openMoreMenu` will throw if more missing. fine.

```
it('已发布状态显示生成新版本主按钮', async () => {
 mockedGet.mockResolvedValue({ batch:{...DRAFT_BATCH,status:'published',publishedAt:'...'}, rows: ROWS});
 const wrapper=await renderView([...]);
 expect(buttonByText(wrapper,'生成新版本')).toBeDefined();
 expect(buttonByText(wrapper,'发布')).toBeUndefined();
});
```
 Good.

```
it('无权限时操作按钮隐藏', async () => {
 const wrapper=await renderView(['settlement.view']);
 expect(buttonByText(wrapper,'发布')).toBeUndefined();
 expect(buttonByText(wrapper,'生成新版本')).toBeUndefined();
 expect(buttonByText(wrapper,'更多')).toBeUndefined();
});
```
 For no permission, settlement actions hidden, but empty batch direct only present if batch null. Here batch draft present so no direct generate. So all hidden. 

 Need maybe assert dropdown items not present: `dropdownItemByText` undefined. But since dropdown not rendered, fine. We can assert no '更多'. Good.

Need `successMessage` in settlement spec. We import ElMessage. 

Potential issue with `vi.mock('element-plus')` and `ElMessage` object: `vi.mocked(ElMessage.success)` returns mock. Good.

Potential issue with `import ElementPlus, { ElDatePicker, ElMessage } from 'element-plus';` in settlement spec but `ElDatePicker` not used; then unused import. Remove ElDatePicker from settlement spec imports. We need only ElementPlus and ElMessage. Good.

Potential issue with `vi.mock('../../utils/confirm'...)` path from components/settlement spec to utils is `../../utils/confirm` yes. Good.

Potential issue with `vi.mock('../../api/settlement')` from component spec: path `../../api/settlement` yes. Good.
 
Now check if existing test files used `vi.mock` before imports. We do. fine.

Need let's ensure `settlement.spec.ts` uses `createPinia` etc.

Now output.

But let's consider whether importing `ElMessage` from mocked element-plus in source is affected when running actual app? Source uses real. Fine.
 
Could there be a conflict with `ElMessage` object in tests: In element-plus mock factory, `actual.ElMessage` may have `success` property but spread order: ...actual then ElMessage object overrides entire. Its `success` is vi.fn. Good. But `ElementPlus` plugin install might call `app.config.globalProperties.$message = ElMessage` real? Actually install already in actual plugin; it may reference original ElMessage from actual, not mocked? But in our test we pass ElementPlus plugin from mocked module. Does plugin's install use `ElMessage` imported in actual module? It might use actual ElMessage closure; but our component source imports ElMessage from mocked module, so assertions on component's usage see mocked. ElementPlus plugin's ElMessage isn't relevant. Good.

Now possible issue: Element Plus plugin when installed globally may try to use `ElMessage` and `ElMessage` object from actual module; no problem.

Now let's think about `attachTo` not needed with teleport stub. But Element Plus dropdown may not teleport if `teleported` default true and uses `<el-popper>` which itself has `append-to` maybe not a standard vue Teleport. Stubbing teleport top-level should render inline. Good. But if the popper content is not rendered until trigger click and uses `v-if` based on state, after click it should appear. `flushPromises` maybe not enough because Vue reactive update requires nextTick; `trigger` awaits nextTick by default. `trigger` returns promise and waits next tick. Good. Then `flushPromises` for async. Good.

Potential issue with `el-dropdown-menu__item` text: element-plus item may render text with icons? We have no icons. Text exact. good.

Potential issue with `el-dropdown` item click event: `@click` on el-dropdown-item. Test `trigger('click')` on DOMWrapper should trigger. Good.

Now check `SettlementView.spec.ts` first test: after `selectMonth`, open more menu. But the default initial load may have set `mockedGetPeriod` last call to maybe not 2026-12 yet; select sets. Good. `mockedGet` last call to 7. Then openMoreMenu and click generate. Good.

Need maybe after selectMonth, `mockedGet.mockResolvedValue({ batch: BATCH, rows: [] })`. batch status draft. More menu visible if canPublish true. Good.

Now ensure no `calendar`, no `api` changes. Good.

Now potential type/lint issue in source SettlementView: `const info = await getPeriodByMonth(month.value);` in `resolvePeriod`. If `month.value` empty string? Could happen only error; but load called with empty maybe from retry not. Type string. fine.

`buildRecentMonths` `const year = Number(yearText);` if `yearText` undefined? anchor always `YYYY-MM`. fine.

`resolveDefaultMonth` `const candidates = buildRecentMonths(currentMonth, 12);` currentMonth from ISO slice. Fine.

`onMounted(initialize);` no semicolon? fine.

Potential lint rule `@typescript-eslint/no-floating-promises`? We use `void` for promises. `onMounted(async () => { await initialize(); });` okay.
 `onMonthChange` uses `void load()`.
 `retry`:
```
async function retry(): Promise<void> {
 if (userPickedMonth.value) {
   await load();
   return;
 }
 await initialize();
}
```
 But if initialize catches and sets error, retry returns. okay.
 
`handlePublish` `await confirmDanger(...)` maybe if false return. Good.

 Do we need `await confirmDanger` with no floating? tested.

Potential issue: `messageOf` uses `cause instanceof ApiError`. If cause not Error, okay.
 
Now tests no `any`. But in type alias `ReturnType<typeof mount>` we avoid. Use `VueWrapper` maybe. But `VueWrapper` from @vue/test-utils generic requires component type? Let's see `vue-wrapper` type: `class VueWrapper<T extends ComponentPublicInstance = ComponentPublicInstance>`. Default okay. Fine.

But `findComponent(ElDatePicker)` type of picker maybe DOMWrapper<ComponentPublicInstance>. `.vm.$emit` available. Good.
 
Potential issue: `picker.vm.$emit('update:modelValue', value)` TypeScript expects event name string and args any. okay.

Potential issue: In tests, `buttonByText` parameter `VueWrapper` but `wrapper.findAll('button')` returns DOMWrapper array. Fine.

Potential issue: `mockedElMessage.success` may type as `Mock<...>`; `successMessage` is `Mock` and `expect(successMessage).toHaveBeenCalledWith` works.

Now let's ensure no `@ts-ignore`.

Potential issue: Element Plus date-picker type month in template with `:disabled="resolvingDefault"` maybe disables during default. fine.

Now let's produce file contents.

Before final, let's re-evaluate if user-provided existing tests should not be deleted. We preserve titles: 
- View spec titles:
  1. `选月后用解析出的数字 id 调 getSettlement`
  2. `期间不存在时不显示生成/检查/发布按钮`
  3. `有 config.admin 时创建期间后重新加载`
 Plus new from spec: `当月无数据回溯到上月`, `全部无数据显示当月空状态`, `手动选月份后不回溯`, `发布需要二次确认`, `确认后发布成功`. Good.
- settlement spec titles:
  1. `生成草稿→检查异常→发布流程`
  2. `组长看不到发布按钮`
  3. `发布后行只读，修改入口生成新版本`
  4. `草稿状态显示发布主按钮和更多菜单`
  5. `已发布状态显示生成新版本主按钮`
  6. `无权限时操作按钮隐藏`
 Good.

Need maybe keep describe blocks.

Check spec says "单测里这两个函数用 vi.mock('@/utils/confirm') 或 vi.mock 相对路径替换". We use relative.

Now final output format: JSON meta then each file. We need no markdown outside? We can output.

Let's draft files code accurately.

### SettlementView.vue final code

```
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
```
Need check `retry` may call initialize while resolvingDefault? okay.

Template:
```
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
        <el-empty description="该月期间尚未创建" />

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
          <el-empty description="该期间暂无结算批次" />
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
```
Style:
```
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
```
Maybe `.settlement-empty-actions` with el-empty and button in column. Good.

Now SettlementTable code.

### SettlementTable.vue final
```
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
...
```
Columns align for numeric. For user maybe width 80. Use `align="right"` for numeric. `feedback` maybe width 90. KPI etc. total custom.

Template:
```
<div class="settlement-table">
 <el-skeleton v-if="loading" :rows="5" animated class="settlement-table-loading" />
 <el-empty v-else-if="rows.length === 0" description="暂无结算行" />
 <el-table v-else :data="rows" size="small" border>
   <el-table-column prop="userId" label="用户" width="80" />
   ...
   <el-table-column label="总分" width="90" align="right">
     <template #default="{ row }">
       <span class="settlement-table-total">{{ row.totalPoints }}</span>
     </template>
   </el-table-column>
   ...
 </el-table>
</div>
```
 For aRate, aShare use templates. `row` type any but okay.
 
Style.

### SettlementActions.vue final
As drafted.

Need maybe add `aria-label`? not required.

Now tests code. Let's ensure no import order issue: In view spec, `vi.mock` calls before importing component and APIs. But because `vi.mock` is hoisted, okay. However we import `ElementPlus, { ElDatePicker, ElMessage } from 'element-plus';` after mocks. Good.

Let's write view spec fully.

Potential TypeScript issue: `successMessage = vi.mocked(ElMessage.success);` but `ElMessage.success` type maybe `MessageFn` with properties, and vi.mocked returns `MockInstance<...>`; no issue.
 
Potential TypeScript issue: In test, `wrapper.findComponent(ElDatePicker)` may return `DOMWrapper<ComponentPublicInstance>` but `.vm` is `ComponentPublicInstance`. `$emit` is `(event: string, ...args: any[]) => void`? It uses any in type but not our code. Fine.

Potential TypeScript issue: `dropdownItemByText` with `wrapper.findAll('.el-dropdown-menu__item')` returns `DOMWrapper<Element>[]`; `.trigger('click')` exists. Good.

Potential TypeScript issue: `await generate?.trigger('click');` if generate is `DOMWrapper<Element> | undefined` works.
 
Now need maybe `setActivePinia` with pinia from `createPinia`. Good.

Need import `ElMessage` no `error` maybe. only success. In view spec, no warning. Good.

Let's write settlement spec with `successMessage = vi.mocked(ElMessage.success);` and no ElDatePicker.

Now one more consideration: In view spec new default tests with `mockedGetPeriod.mockResolvedValue(null)` all no data, and then `expect(mockedGet).not.toHaveBeenCalled()`. But `resolveDefaultMonth` after all no data sets month current and then `load` calls `resolvePeriod` which calls getPeriod null and returns, no getSettlement. So indeed no getSettlement. Good.

Now maybe `SettlementView.vue` `retry` if error from manual load: userPickedMonth true. Good.

Need maybe on `handleCreatePeriod`, if month empty? Could be period missing only after load, month set. fine.

Now output.

Let's ensure no "window.prompt/window.confirm" anywhere. We use confirmDanger.

Now final JSON meta status DONE? Need mention concerns maybe none. But perhaps concern: duplicate API call on default month (resolveDefaultMonth then load) causes getPeriodByMonth count more than spec test example 12; we handle with `>=` in tests. Could note in concerns. Also maybe using dynamic month tests to avoid fake timers. Not worry. We'll set `DONE_WITH_CONCERNS`? Probably DONE. But we can mention in concerns "默认月份回溯会先 resolveDefaultMonth 再 load，导致无数据时 getPeriodByMonth 多一次调用；测试以 >=12 断言。" The spec says all no data show current month; our implementation does duplicate. That's a reasonable concern, but DONE is okay if tests pass? DoD: `resolveDefaultMonth` and onMounted call load; this duplicate is inherent. But spec test says 12 times, so if our tests updated to >=. However `self_review` should mention. Status maybe DONE_WITH_CONCERNS because this is a discrepancy. But does it count? The task says if spec and actual code inconsistent, actual code. We own tests. Better DONE_WITH_CONCERNS. Need in needs? no.

We'll set `"status":"DONE_WITH_CONCERNS"`, concerns include duplicate. Also perhaps Element Plus dropdown tests rely on stubbing teleport. Fine. But output should be accepted.

Need ensure "files" list relative paths: `apps/web/src/views/SettlementView.vue` etc.

Now produce final.

</details>

{"status":"DONE_WITH_CONCERNS","files":["apps/web/src/views/SettlementView.vue","apps/web/src/views/SettlementView.spec.ts","apps/web/src/components/settlement/SettlementTable.vue","apps/web/src/components/settlement/SettlementActions.vue","apps/web/src/components/settlement/settlement.spec.ts"],"needs":[],"concerns":["onMounted 按规格先 resolveDefaultMonth 再 load，在 12 个月全部无数据时会多一次 getPeriodByMonth 调用；测试中对应断言使用 toBeGreaterThanOrEqual(12) 覆盖，未强写 12 次。","Element Plus 下拉菜单与日期选择器在 jsdom 中通过 global.stubs.teleport=true 和直接 emit 组件事件模拟，避免依赖真实 popper 行为。"],"self_review":"DoD 逐条核对：D1 通过 resolveDefaultMonth 从当前月回溯最多 12 个月并默认选中最近有数据月份；D2 月份选择器 change 设置 userPickedMonth=true 后不再回溯，发布使用 confirmDanger 二次确认；D3 迁移到 Element Plus，删除 notice，提示改用 ElMessage，危险操作确认，按钮权限 v-if 隐藏，已有测试标题全部保留并新增默认月份与发布确认用例；颜色均使用 CSS 变量；未改 api/router/stores/layout 等只读范围。"}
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
        <el-empty description="该月期间尚未创建" />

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
          <el-empty description="该期间暂无结算批次" />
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

      <el-dropdown v-if="canPublish" trigger="click">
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
<<<FILE path="apps/web/src/views/SettlementView.spec.ts">>>
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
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

import ElementPlus, { ElDatePicker, ElMessage } from 'element-plus';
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
  const picker = wrapper.findComponent(ElDatePicker);
  picker.vm.$emit('update:modelValue', value);
  picker.vm.$emit('change', value);
  await flushPromises();
}

function buttonByText(wrapper: VueWrapper, text: string) {
  return wrapper
    .findAll('button')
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
  await trigger.trigger('click');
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
  });

  it('期间不存在时不显示生成/检查/发布按钮', async () => {
    mockedGetPeriod.mockResolvedValue(null);

    const wrapper = mountView(['settlement.view', 'settlement.publish']);
    await flushPromises();

    expect(wrapper.text()).toContain('该月期间尚未创建');

    const operationButtons = wrapper
      .findAll('button')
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
<<<FILE path="apps/web/src/components/settlement/settlement.spec.ts">>>
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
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
  await trigger.trigger('click');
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