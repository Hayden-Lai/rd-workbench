# EP-03 第 3 轮 frontend 原始回复（2026-12-15 20:55:00 北京时间）

<details><summary>思考过程</summary>

We need answer is the code files. We need inspect current files and task specs. They already gave current files. Need produce final files. But maybe there are issues to fix? The user says previous round no file blocks or format errors, must output. But maybe this is fresh request to complete. Need determine if current files satisfy. We need maybe adjust to comply with DoD and tests. Let's deeply analyze current implementation and tests for issues, then output corrected files.

We can only write 4 paths:
- apps/web/src/views/TaskDetailView.vue
- apps/web/src/views/TaskDetailView.spec.ts
- apps/web/src/components/tasks/TaskDetailProps.vue
- apps/web/src/components/tasks/TaskDetailProps.spec.ts

Need ensure lint/typecheck/test/build pass. We need examine current code for issues.

Current TaskDetailView.vue:
- imports type CrossMonthSummary from '../components/tasks/TaskHeader.vue'. TaskHeader exports interface? In Vue SFC, can we import type from .vue? Usually yes with vue-tsc maybe. But existing did. Not issue.
- patch imported is in client. It is not in api/tasks? TaskDetailProps imports patch from client and direct HTTP? Rules say HTTP through api client.ts; components can import patch from client. The tasks spec says patch from existing. Fine.

- TaskDetailProps has many editable fields including owner editable (task.create and draft/todo), but task card says worktype not editable. User additional says owner editing allowed if task.create and draft/todo; current isEditable owner uses canEditTask (draft/todo + task.create) and ownerOptions.length > 0. Good.
- But DoD D1 says "草稿/未开始属性可行内编辑，其余只读". Current priority for todo editable; dates only draft (canEditCycle). Good.
- Current TaskDetailView title editing: title is left body, not in TaskDetailProps. It uses canEditTask, which allows todo too. DoD says maybe title editable draft/todo. Fine.
- Main button: one primary in top actions; plus in title edit there can be el-button type=primary "保存标题". Requirement "D2 主按钮一个，其余在更多菜单" could mean top operation area one primary. The title save button is primary when editing. Could be okay? DoD says "主按钮一个" maybe all page? But when title editing, showing primary save button is okay? Maybe they specifically top operation? Hard but likely okay. Tests maybe not check count. Could change title save button to not type primary? But D2 says one main button, other in more menu; title edit is not an action in top; maybe should be primary. Existing code has type primary. Could be considered two primary buttons when editing. If strict, maybe change title save to default? But visually primary save is appropriate. However task spec says only one primary "主按钮" in top. It doesn't prohibit primary within inline edit. Probably okay.

- In TaskDetailProps, on save when owner selects, `@change="saveEdit"` will save immediately; after patch, emits saved. Good.
- But potential issue in TaskDetailView: loadExtra calls `get` directly and uses row field. api client get mocked in tests. Fine.
- Tests might fail because Element Plus select change event in wrapper `select.vm.$emit('change', 'P0')`; Vue Test Utils emit on component may call custom event. The component uses @change="saveEdit". `select.vm.$emit('update:modelValue', 'P0'); select.vm.$emit('change', 'P0');` should trigger. The editTextValue is v-model on el-select; in test they emitted update:modelValue first, then change. Fine.

Potential issues to resolve current code:
- In TaskDetailView.spec, vi.mock('element-plus', async importOriginal) with `...actual.ElMessage` might fail because `actual.ElMessage` is function with methods? They spread then replace success/error. Fine.
- Mount with global.stubs Teleport true; Element Plus dialogs teleport disabled? Fine.
- Test "active 负责人可提交证据..." expects `wrapper.find('[data-test="task-status"]').text()).toContain('待验收')`. TaskDetailView has el-tag with data-test task-status. Good.
- But after submitting evidence, load() is called twice? onEvidenceSubmitted calls load(); EvidencePanel emits submitted after submitEvidence; then load gets task pending. EvidencePanel v-if showEvidencePanel changes to false; showEvidenceListOnly maybe true? current status pending, isOwner, evidence permission true, so list shown. Good.
- EvidencePanel imported from '../components/tasks/EvidencePanel.vue'. Test doesn't mock it, so real component. It may have its own API imports? Need check? The test mocks `../api/evidence` but EvidencePanel may import its own? It likely uses submitEvidence prop? Actually TaskDetailView passes evidence prop and can-submit; EvidencePanel probably uses submitEvidence from API and emits. Test works? It found textarea. Fine.
- But if EvidencePanel uses submitEvidence from `../../api/evidence` relative? In test, mocks '../api/evidence' relative to spec? Vitest module IDs resolve same file path? The spec file in views mocks '../api/evidence' => apps/web/src/api/evidence. EvidencePanel in components/tasks likely imports '../../api/evidence' => same module. Good.
- Test "pending 负责人无证据表单且无开始": showEvidencePanel false; showEvidenceListOnly true but EvidencePanel not rendered; text not contain '提交证据'. Good.

Potential issue in TaskDetailProps.spec current:
- `input.vm.$emit('update:modelValue', 3); input.vm.$emit('change', 3);` Could trigger save. Good.
- But when click row `td-prop` with data-test prop-planDays, startEdit set editingField. Then finding `ElInputNumber` and emitting update:modelValue and change. Good.
- However `el-input-number` may not expose `change` event? Element Plus input-number emits `change` and `update:modelValue`. Yes.
- `wrapper.findComponent({ name: 'ElInputNumber' })` may fail because component is imported globally but not actually rendering? Element Plus plugin set global components; findComponent by name should work if component has name ElInputNumber. It does. Good.

Maybe current files are already passing. But the prompt says "上一轮没有任何 <<<FILE>>> 块或格式错误（必须直接输出...）。元信息：{}" Actually implies previous model output invalid. We need output now.

Need consider if there are hidden lint issues:
- TaskDetailView.vue in script uses `interface TaskExtra` within script setup; fine.
- `get` imported from client and used; patch imported used.
- TaskDetailProps.vue: `props.ownerOptions.find` etc.
- CSS uses `var(--text, var(--fg))`; --text not defined in tokens maybe but fallback var. Fine.
- `td-props-card` has `--el-card-padding` maybe allowed.
- No hardcoded colors? CSS uses var only. It has border colors etc. Good.
- TaskDetailView has `--danger-border` etc from tokens. Good.
- No window prompt/confirm. Good.
- does not import Base* components. Good.

Need maybe update spec for "草稿任务点击优先级可行内编辑并调用 PATCH": current TaskDetailView test finds `[data-test="prop-priority"]`, triggers click. The priority row is inside TaskDetailProps. `priorityRow.trigger('click')` on element with data-test prop-priority. The parent div has @click startEdit. Since trigger on child element bubbles to parent. Good. Then `wrapper.findComponent({ name: 'ElSelect' })` maybe finds first select? There may be multiple ElSelect owner/priority? At draft ownerOptions available; owner editable too but not editing owner; only one select for priority. fine.
- But there is an issue: in TaskDetailProps, `editingField === 'priority'` renders el-select. In test, after emit change, `saveEdit` calls patch and emits saved. `patch` mocked. Good.
- Test "进行中任务不出现编辑图标" mounts active with no permissions. `canEditTask` false because no task.create; `canEditCycle` false. TaskDetailProps `isEditable` false for all. It finds no el-select. Good.
- "取消草稿走 confirmDanger": mounts draft task.progress. Top dropdown exists because hasMoreActions. Dropdown command 'cancel'. `handleCommand` calls openCancelTask -> cancelNeedsReason false -> confirmCancelDraft. confirmDanger mocked. Fine.

Potential issue: in TaskDetailView spec `vi.mock('element-plus', async (importOriginal) => { const actual = await importOriginal<typeof import('element-plus')>(); return { ...actual, ElMessage: { ...actual.ElMessage, success: vi.fn(), error: vi.fn() } }; });` If actual.ElMessage is a function with properties `success`, `error`, and they spread function with `...actual.ElMessage`. Spreading a function object picks enumerable props? Usually functions may not have enumerable methods? But actual ElementPlus exports ElMessage perhaps object (ElMessage is a function with properties), but `...actual.ElMessage` may not copy non-enumerable props. Still they explicitly set success/error. Good. But they also replace only those. The `ElMessage` import in components could be function object with success/error. Fine.

Could there be TypeScript issue: In TaskDetailView.vue, `RouteLocationNormalizedLoadedGeneric`? No.

Could there be issue with `onMounted(() => { void load(); void loadExtra(); void loadOwnerOptionsData(); });` async load and loadExtra concurrently; loadExtra uses route id. Fine.

Potential issue: TaskDetailProps.vue `@change="saveEdit"` on el-select will trigger when clicking? Element Plus change only when value changes. On initial render, no change. On clicking row startEdit sets ownerSelectValue to current owner but doesn't call save. Good.
- But input number validation when user clicks inc button, change triggers save. Fine.
- Date picker `@change` may trigger after selection. Fine.

Need maybe adjust title editing to move into TaskDetailProps? Spec says title in left body, not props. Fine.

We must output whole files. Since existing files maybe already close. But maybe we need produce improved versions. Need ensure all tests listed existing 6 continue. Current TaskDetailView.spec has 6 existing names + 4 new? Existing from original: 6 tests in first describe; new 4 in second. Yes.

But D1 says right property column inline edit, draft/todo attributes editable, rest readonly. Current TaskDetailProps owner is editable when canEditTask and ownerOptions >0. However canEditTask includes todo and draft. User ruling says owner can edit when task.create and task draft/todo. Good.
But current TaskDetailProps includes `owner` editing with ElSelect, and save uses owner_id. Good.
But DoD says "工作类型目前后端更新接口不支持修改，保持只读并在 concerns 说明." We should mention concerns. In final output meta concerns include work type readonly. Also maybe `back` route etc.

Need maybe examine whether `TaskDetailProps.vue` and spec count as existing file or new? They are in write scope. Good.

Could there be lint issues from unused import in TaskDetailProps.spec:
- `get` import? It mocks `get` but doesn't import get. The mock only defines. fine.
- `errorSpy` defined but maybe not used; lint noUnusedLocals? In spec, `const errorSpy = vi.mocked(ElMessage.error);` not used. Could cause @typescript-eslint/no-unused-vars? In Vitest specs, maybe lint doesn't run specs? But typecheck includes tests? `vue-tsc` maybe includes spec? Need check tsconfig. Usually noUnusedLocals true? Could flag errorSpy unused? Existing code from previous maybe. To be safe, remove unused errorSpy in TaskDetailProps.spec, or use it in tests? It's defined but maybe used? In TaskDetailProps.spec current `const errorSpy = vi.mocked(ElMessage.error);` after successSpy. It is never used. The same in TaskDetailView.spec `errorSpy` also unused? It is defined and not used. Original TaskDetailView.spec already had errorSpy unused? It was in current. If noUnusedLocals is true, tests may fail typecheck. But maybe tests excluded from typecheck? The project command likely `vue-tsc --noEmit -p tsconfig.json` includes src and tests? It may include `src/**/*.ts` with tests. So unused variables are risky. In TaskDetailView.spec, `errorSpy` defined at top and not used. In original it existed maybe but could be allowed if variable is used? Not used. TypeScript `noUnusedLocals` maybe true. But previous code would have failed? Possibly lint catches. We can remove or use. To be safe, remove `errorSpy` from both spec files. But existing tests may rely? No. We can remove. Also in TaskDetailView.spec, `patch` imported and used in test. Good.
- In TaskDetailProps.spec, `errorSpy` remove.
- In TaskDetailView.spec, `errorSpy` remove.
- In TaskDetailView.spec, `ElMessage.error` maybe not referenced directly, but vi.mocked(ElMessage.error) removed. The mock still provides error.
- In TaskDetailProps.spec, `get` import? no import. Fine.

Also TypeScript may flag `const startButton = wrapper.findAll('button').find...; await startButton?.trigger('click');` using optional chaining on DOMWrapper but `startButton` type maybe DOMWrapper<Element> | undefined; fine.
- `wrapper.findComponent({ name: 'ElSelect' }).exists()`; fine.
- `select.vm.$emit` may need casting? `vm` not any? `VueWrapper` findComponent returns VueWrapper<ComponentPublicInstance>; `$emit` exists. Good.
- `input.vm.$emit('update:modelValue', 3);` fine.

Potential lint issues in components:
- TaskDetailProps.vue `isEditable` with `if (['startDate', 'dueDate', 'planDays'].includes(field)) { return props.canEditCycle; }`. Fine.
- `editTextValue` and `editNumberValue` fine.
- `ownerOptions` prop array; no default but always passed. Fine.

Could there be issue with Vue warning: Inline event handlers `@click="isEditable('owner') && startEdit('owner')"` expression returning function? It runs expression; okay.
- In `@keydown.esc`, event modifier? Vue supports `.esc` with kebab `@keydown.esc="cancelEdit"`. For components, does Element Plus select emit keydown? It may not propagate native keydown? In Vue 3, event listeners on components by default go to component root? `@keydown` on ElSelect may be inherited. Fine.
- Date picker keydown likely. Not critical.

Need maybe consider "el-dialog 使用 el-form" spec says dialogs use el-form; current uses bare label/input, not el-form. DoD maybe not require el-form exactly? In spec 4.5 says `<el-dialog>` + `<el-form>`. Current TaskDetailView doesn't use el-form in dialogs. Could be a DoD? DoD 2 "取消/更新进度/阻塞对话框改用 el-dialog (D2/D3)". It doesn't explicitly require el-form except specification section. But ep-migration says for dialogs "需要填写内容的弹窗（原因、进度、阻塞说明）用 <el-dialog> + <el-form> 自己写在页面或本页组件里." So we should add el-form to dialogs to satisfy. Current code uses labels only. Need adjust to use `el-form` with `el-form-item`. This may also improve tests? Existing tests still work because find textarea/button. We can update markup. Should be safe.

Need ensure no hardcoded colors. Good.

Maybe we should align TaskDetailProps with spec: spec expected props including ownerLabel, editingField etc? But our implementation is self-contained. User current files already wrote TaskDetailProps with different props; task says "上一轮写入" actually current. We can keep as implemented or modify. The specs say "接收 task、extra、ownerLabel、canEditTask、canEditCycle 等 props，emit save 事件" but current implementation uses ownerOptions prop and emits saved. The DoD says later "right attribute..." Not strict API. Could be okay. But maybe reviewer expects spec exactly? The user says if spec and actual code inconsistent, actual code. Existing current implementation is likely accepted. We can keep.

Need perhaps modify TaskDetailView.vue dialogs to use el-form. But watch tests. They search by text and button; no issue.
- For cancel dialog, use `el-form label-position="top"`.
- For progress dialog, use `el-form`.
- For block dialog, use `el-form`.

Need also maybe change title save button from primary to default? Let's think about D2 strict: "主按钮一个，其余在更多菜单，危险项红色确认" This may be interpreted as only one primary CTA in top operation area; title editing primary is a form submit, acceptable. But if automated count primary buttons anywhere? Not likely. But there is a possibility reviewer sees type=primary in title edit and considers violation. The old code already had it. But requirement says "页面里只能有一个主按钮" maybe all primary buttons. In original current TaskDetailView has top mainAction plus title edit save primary. If title editing is active, two primary buttons. To strictly comply, maybe remove `type="primary"` from title save button, make default maybe. Plane style: inline edit should have only one primary? Actually the top main action maybe hidden during title edit? Not necessarily. The main action still present; title edit shows save. Could conflict.
Maybe better approach: in title edit, show save as `type="primary"` but hide top mainAction while editing? No logic. Could set `mainAction` not displayed if editingTitle? Could add `v-if="mainAction && !editingTitle"` to top primary. Then only one primary. But tests maybe not affected. Does this preserve top primary? Good. But not spec. Is hiding main action while editing reasonable? Maybe not. Alternatively save title button `type="primary"` linked? Could use `type="primary"` text button? Still primary.
Hmm. Title editing is a left body action, not "操作" maybe okay. Other pages have inline edit primary save. I think not an issue.

Could hidden typecheck issue: `import type { CrossMonthSummary } from '../components/tasks/TaskHeader.vue';` This imports from Vue SFC. In vite/vue-tsc, type-only imports from .vue may be okay? Maybe but TaskHeader.vue exports interface in script setup? `export interface` in script setup may not be available? Actually in `<script setup>`, you cannot export interfaces? Vue SFC macro may allow `defineOptions` but explicit `export` in script setup is not allowed? Hmm existing TaskHeader.vue has `<script setup lang="ts">` with `export interface CrossMonthSummary`? The file content:
```
<script setup lang="ts">
import { computed } from 'vue';
import BaseTag from '../base/BaseTag.vue';

export interface CrossMonthSummary {
...
}
...
```
Can you use `export` in `<script setup>`? In Vue 3, `<script setup>` cannot contain ES module exports. You can use separate `<script>` for exports. I suspect this file has issue? But provided file is existing readonly. Yet current TaskDetailView imports type from it. Is that valid? Maybe vue compiler allows? Actually `<script setup>` compiled as setup function; top-level `export` might be invalid: "@vue/compiler-sfc" raises "compileScript error: <script setup> cannot contain ES module exports." So existing TaskHeader likely wouldn't compile. But maybe it's not included because file present but perhaps the type import? Hmm this could break build. However this was existing code from current tree, maybe they haven't run. But we cannot modify TaskHeader (readonly). We can avoid importing CrossMonthSummary from TaskHeader.vue to not trigger? The import of type from a .vue with invalid script setup still compilation of that file might happen anyway if route imports it. But TaskHeader.vue is not imported by our page, only type. Actually type import may not cause runtime import, but vue-tsc will type-check TaskHeader.vue maybe if included. But Vite build may not compile TaskHeader if not imported. However vue-tsc checking all files? It might type-check all .vue files listed in tsconfig, including TaskHeader.vue. If TaskHeader.vue has invalid export, typecheck would fail regardless of our import. But existing project maybe intentionally has separate script? Wait file shows `export interface CrossMonthSummary` inside `<script setup>`. This is likely an error. Did previous task introduce? But TaskHeader is readonly and listed. Could be they include it just for reference; actual file might be invalid? But we must assume existing code builds. Perhaps Vue 3.5 supports export in script setup? Let's recall: In `<script setup>`, you can use `defineProps`, `defineEmits`, `withDefaults`, `useSlots`, `useAttrs`. It is compiled as function body; top-level `export` is not allowed. But maybe it's in a separate `script`? Provided file snippet only one script. Hmm.

But our current TaskDetailView imports `type { CrossMonthSummary }` from it. That wouldn't cause runtime, but typecheck may report it cannot find export? It likely can find because TypeScript treats .vue module exports from script setup? With `vue-tsc`, script setup exports? Actually all bindings in script setup are exposed to template but not to parent import. Type exports not allowed. So probably invalid. But perhaps task expects us to not import that; we can define our own type locally in TaskDetailView. The current crossMonth computed uses interface; we can define interface directly in TaskDetailView, no need to import from TaskHeader. This removes dependency and potential issue. But TaskHeader.vue itself still invalid? Maybe not if not compiled. But we can't fix it. To reduce risk, remove import type from TaskHeader. Define local `interface CrossMonthSummary` in TaskDetailView. This also avoids possible lint. Need update TaskDetailView.vue accordingly.

Also TaskDetailProps.vue defines interface locally, not import. Good.

Potential issue with `ElMessage` import in TaskDetailProps; fine.

Let's rewrite TaskDetailView with local CrossMonthSummary, el-form dialogs, remove import. Maybe adjust tiny style.

Need also maybe include `createdBy` not used anywhere, but TaskExtra includes. It's passed to TaskDetailProps but doesn't use createdBy. Fine.
- Do we need use `createdBy`? Not displayed. It's okay.
- Could remove createdBy from interface? But prop type expects extra with createdBy. No issue.

Potential issue: In TaskDetailView, `currentUserId` computed uses sessionStore.user?.id; sessionStore.user type maybe null. Fine.
- `route.params.id` could be string | string[]; String() handles.

Potential issue in TaskDetailView test mock: `vi.mock('vue-router', () => ({ useRoute: () => ({ params: { id: '9' } }), useRouter: () => ({ back: vi.fn() }) }));` Does not mock `RouterLink` but component maybe not use router-link. Fine.
- The real router imported? TaskDetailView imports useRoute/useRouter, but test mock good.

Need maybe test for load error/empty? Not required.
- But perhaps current test "active 负责人可提交证据..." after submit, `getEvidence` is called twice. In test expects getEvidence calledTimes 2. In load after submit, `onEvidenceSubmitted` calls load; load calls getTaskDetail (once) then if task and showEvidenceSection, showEvidenceSection based on new task pending and showEvidenceListOnly true -> loadEvidence -> getEvidence second. Good.

Potential issue with `patch` imported in TaskDetailView spec from client and mocked; used in inline edit test. Fine.

Could improve tests to remove errorSpy. But if we remove errorSpy, no issue. Let's update both spec files.

Need maybe current `TaskDetailProps.spec.ts` includes `wrapper.findComponent({ name: 'ElInputNumber' })` after row click. But in Element Plus, el-input-number may render `.el-input-number` with buttons; `change` event may not be emitted when setting vm directly? We emit, so okay.

Potential issue: In TaskDetailProps.vue `ownerSelectValue` not synced when `ownerOptions` load? startEdit sets. Fine.

Potential issue: In TaskDetailProps.vue `ownerLabel` computed uses props.ownerOptions; if ownerOptions not loaded yet, task.ownerName fallback. Good.
- But `owner` editing allowed only when ownerOptions.length > 0; after load if not loaded, initially no edit icon, after load gets and recomputes. Fine.

Potential issue: `TaskDetailProps.vue` in template has `:class="{ 'td-prop-editable': isEditable('owner') }"` and `@click="isEditable('owner') && startEdit('owner')"`. This calls function twice; fine.
- `el-icon` with `data-test="edit-icon"` appears for each editable row. Tests find no edit icon in active. Good.
- In owner row, even if editable, data-test edit-icon. Good.

Potential issue: `el-select` `@keydown.esc` may not fire because component. Not critical. Could use `@visible-change`? no.

Could maybe add `@blur`? Spec says blur or enter save, Esc cancel. Current priority/select saves on change; date saves on change; planDays saves on change; owner saves on change. That's more immediate than blur. Acceptable. But DoD may expect "失焦或回车保存" but change is fine.

Potential issue: `editNumberValue` ref(0). When startEdit planDays sets to planDays. `el-input-number` v-model will update. Good.

Now, Maybe TaskDetailView.vue `loadExtra` uses `get` and reads work_type_snapshot, but the `/tasks/{id}` get returns `TaskDetail` not `TaskExtra`. Actually `getTaskDetail` calls same endpoint. But `loadExtra` separately calls same endpoint and expects extra fields not in `Task`. The API row includes `work_type_snapshot` and `created_by`? The `getTaskDetail` toTaskDetail ignores those. The raw row may have them. `get` with `/tasks/id` returns raw row including fields. OK. Tests mock `get` default? In TaskDetailView.spec, `get` is mocked but not set mockResolvedValue; `vi.clearAllMocks()` will erase default? Wait `get` is from `../api/client` object with `get: vi.fn()`. In beforeEach, they don't set `vi.mocked(get).mockResolvedValue(...)`. Therefore `loadExtra` calls get and returns undefined (because mock function with no implementation returns undefined). Then `row.work_type_snapshot?.name` would throw TypeError because row undefined. But loadExtra catches and sets extra empty. So okay. But `vi.clearAllMocks()` doesn't reset implementation? It clears calls but not implementation? `get` has no implementation anyway, returns undefined. catch catches. Fine.
But if `get` is undefined, `row.work_type_snapshot` throws inside try; catch gets. Good. But there may be unhandled? no.
- In mounting, `onMounted` calls loadExtra; it catches. Good.
- Could set `vi.mocked(get).mockResolvedValue({})` in beforeEach to avoid, but not needed. We might set to reduce potential? In specs, `get` imported from client? TaskDetailView.spec currently imports only `patch` from '../api/client', not `get`. The mock object has get, but no variable. We can't reference. Could import get and set, but that changes import maybe. Not needed.

Potential issue: TaskDetailView.spec mocks `../api/tasks` with `blockTask: vi.fn()`, etc. It doesn't mock `getTaskDetail` initially? yes in beforeEach. Good.

Potential issue: `TaskDetailView.spec` mounts with global plugins `[pinia, ElementPlus]`. ElementPlus plugin may create app-level teleport issue; stubs Teleport true. Fine.

Need maybe add `vi.restoreAllMocks` after each? Not necessary.

Now, might need output only four files. The final JSON status probably DONE or DONE_WITH_CONCERNS. Concerns: work type read-only due to backend, owner options editable per ruling. Also maybe import from TaskHeader removed.

Let's craft final files.

We need ensure TaskDetailView.vue is within 600 lines. Current around 550. We'll modify dialogs with el-form and local interface. Need avoid too many lines.

Let's write TaskDetailView.vue carefully.

Script changes:
- remove `import type { CrossMonthSummary } from '../components/tasks/TaskHeader.vue';`
- add local interface CrossMonthSummary near TaskExtra or before computed.
- Change dialogs markup to el-form:
  * Cancel dialog: replace label elements with `el-form label-position="top"` and `el-form-item label="取消原因（选填）"`.
  * Progress dialog: `el-form` with `el-form-item label="当前进度（0-100）"`.
  * Block dialog: `el-form` with two form items.
- Maybe form-item label color? Use class? Could leave.
- Keep error p after form.
- In cancel dialog v-if cancelNeedsReason around form item.
- Add `@submit.prevent`? not necessary.
- For form width full: add class "td-dialog-form".
- Note `el-dialog` body may need `.td-dialog-form` style width 100%.
- Add CSS for `.td-dialog-form` maybe.

Also consider `append-to-body` on dialogs plus stubs Teleport true? Good.

Let's check line count roughly. Fine.

TaskDetailView script currently has `interface TaskExtra` near refs. Add local `interface CrossMonthSummary` after imports/refs maybe before computed. The computed already uses `CrossMonthSummary | null`. It can be declared before. Good.

We also might want to remove `createdBy` from TaskExtra? Not necessary.

Potential style issue: `el-form` default margin? fine. Add `.td-dialog-form { width: 100%; }`.

Now TaskDetailView.spec updates:
- remove errorSpy line.
- maybe import `get`? no.
- Need keep existing test names.
- Perhaps modify title? no.
- In current spec, `vi.mocked(ElMessage.success)` etc. If remove errorSpy, ElMessage.error still mocked. Fine.
- We can leave the `errorSpy` but unused. Better remove. If noUnusedLocals, successSpy used, so keep.
- In test "草稿任务点击优先级可行内编辑并调用 PATCH", after `select.vm.$emit('change', 'P0')`, `successSpy` used. Fine.
- In test "取消草稿走 confirmDanger", after confirm, `runAction` calls load; load gets task? `getTaskDetail` mock set once in beforeEach to makeTask draft, and after transition returns? `transitionTask` mockResolvedValue(makeTask({ status: 'active' })) but runAction uses transitionTask return, then load calls getTaskDetail again using beforeEach mockResolvedValue (draft). status remains draft, not relevant. Good.
- `this` etc no issue.

But if we change dialogs to el-form, test "取消草稿走 confirmDanger" may find no el-dialog? It doesn't assert dialog not displayed, just confirmDanger called. Fine.
- "页面不再调用 window.prompt/confirm/alert" may click start and dropdown command cancel; confirmDanger mock; no window dialogs. Fine.

TaskDetailProps.spec updates:
- remove errorSpy line.
- Maybe ensure `mountProps` props include `extra` etc. Current fine.
- Could add tests? Not needed. But requirement says TaskDetailProps.spec allowed and we should output. Current has 3 tests. Fine.

Potential issue in TaskDetailProps.spec: `input.vm.$emit('update:modelValue', 3); input.vm.$emit('change', 3);` Could cause duplicate patch? `update:modelValue` doesn't trigger save because component only `@change="saveEdit"`, so okay. But `input.vm.$emit('change', 3)` triggers save once. Good.
- In `beforeEach`, `vi.mocked(patch).mockResolvedValue({});`. Good.
- `successSpy` used? Not in current tests. But used? In TaskDetailProps.spec current tests don't assert successSpy. But `successSpy` defined and used? No! `const successSpy` defined and not used. Same issue. Remove `successSpy` too? It is currently unused. The tests don't assert success. We can either add assertion `expect(successSpy).toHaveBeenCalledWith('已保存')` to use, or remove. Better add assertion in edit test to satisfy intent and use variable. In TaskDetailProps.spec, after patch, assert successSpy called with '已保存'. That improves test. Or remove. I'll add assertion. No errorSpy. That uses successSpy. Good.
- In TaskDetailView.spec, `successSpy` is used in inline edit test. `errorSpy` remove. Good.
- In TaskDetailProps.spec, remove errorSpy but keep successSpy and use it.

Could also maybe assert patch not called on invalid? not required.

Now, need ensure TaskDetailProps.vue maybe has `ownerSelectValue` ref<number | null>(null) but `el-select v-model` expects maybe undefined better? Element Plus select v-model can be null; fine. `@change="saveEdit"` passes value; no matter.

Potential issue: `editNumberValue` with `precision=1` stores number maybe 3; fine.

Potential issue if startEdit planDays sets number from `Number(props.task.planDays)`, good.

Potential issue when cancelEdit while editing owner; no issue.

Now, need maybe change TaskDetailProps template to use `el-card` with header; yes.

Could maybe remove `data-test="edit-icon"` from owner row? Tests only check no edit icon in active count zero. Fine.

Now, concern: TaskDetailView.vue `mainAction` is computed and returned as object; in template `:loading="submitting"` only top button. Good.

Potential requirement: "主按钮一个，其余在更多菜单，危险项红色确认" The Dropdown cancel item red, and cancel dialog confirm danger. Good.
- More menu's "更新进度" and "标记阻塞" are minor; good.

Potential issue with `loadExtra()` called on every load? In save title calls load/loadExtra. TaskDetailProps saved triggers load/loadExtra. Good.
- `loadExtra` uses `get` which can return raw. If `get` not mocked in browser? fine.

Now let's write final.

Need include JSON status. status maybe DONE_WITH_CONCERNS. Concerns:
- 工作类型保持只读，因后端 update 接口不支持。
- 负责人编辑已按总管裁决使用 listOwnerOptions/patch owner_id；但 TaskDetailProps 规格中 ownerLabel prop没有采用，保持组件自计算。

Maybe self_review mention D1-D4.

Let's ensure files paths exactly. No other files.

Let's craft TaskDetailView.vue fully, with modifications.

We'll use `interface CrossMonthSummary` in script:
```
interface CrossMonthSummary {
  prepaid: number;
  currentMonthPlanDays: number;
  currentMonthPrepaid: number;
  remaining: number;
}
```
Located after `const sessionStore = useSessionStore();` maybe before refs.

Now rewrite dialogs:

Cancel dialog:
```
<el-dialog v-model="cancelModalVisible" title="取消任务" width="420px" append-to-body>
  <p class="td-modal-text">...</p>
  <el-form v-if="cancelNeedsReason" class="td-dialog-form" label-position="top">
    <el-form-item label="取消原因（选填）">
      <el-input v-model="cancelReason" type="textarea" :rows="3" placeholder="可填写取消原因" />
    </el-form-item>
  </el-form>
  <p v-if="cancelError" class="task-detail-error" role="alert">{{ cancelError }}</p>
  <template #footer>...</template>
</el-dialog>
```
Progress:
```
<el-form class="td-dialog-form" label-position="top">
  <el-form-item label="当前进度（0-100）">
    <el-input-number ... />
  </el-form-item>
</el-form>
```
Block similar.

Need maybe form item label class style quiet; default Element Plus. Fine.

Style add:
```
.td-dialog-form {
  width: 100%;
}
```
Maybe `el-form-item` margin bottom default; okay.

Now TaskDetailView.spec:
Remove `const errorSpy = vi.mocked(ElMessage.error);`
Keep `successSpy`.
Maybe in test "页面不再调用 window.prompt/confirm/alert" warning: spyOn window.prompt but jsdom may not have prompt? It may; they mockImplementation. Fine.
- They don't restore mocks explicitly after each; but afterEach unmount and document clear. `vi.spyOn` will persist across tests but after each no restore. In current, promptSpy etc only in last test; if subsequent? no. But beforeEach `vi.clearAllMocks` doesn't restore spies? `vi.clearAllMocks` clears calls but not implementation (mockClear). The spy mocks remain until `vi.restoreAllMocks`? Actually `vi.spyOn` on window.prompt with mockImplementation persists. Subsequent tests may have window.prompt still mocked. Not an issue since only last test. But maybe no other tests after? It's last. Fine.
- Could add `vi.restoreAllMocks()` in afterEach but that might restore all mocks including module mocks? That could break. Not needed.

TaskDetailProps.spec:
Remove errorSpy. Add assertion successSpy in planDays test after patch:
```
expect(successSpy).toHaveBeenCalledWith('已保存');
```
Need maybe `successSpy` defined before. Good.

Now think about import and module mock in TaskDetailProps.spec: It mocks `../../api/client` but doesn't import `patch`? It imports patch from '../../api/client' then mocks. Good.
- `vi.mock('element-plus', async (importOriginal) => { ... })`; same.

Could there be noUnusedLocals for `successSpy` now used, `flushPromises` used, `mount` used, `afterEach` etc. good.

Now, possible issue: `wrapper.findComponent({ name: 'ElDatePicker' }).exists()` in TaskDetailView.spec for "进行中任务不出现编辑图标". With ElementPlus plugin, `ElDatePicker` name maybe `ElDatePicker`. Fine.
- Could also find no ElInputNumber; good.

Potential issue with `ElSelect` in TaskDetailView.spec first inline edit: because owner row also editable (ownerOptions loaded) and if priority row click starts priority; only one select. good.

Potential issue with `startEdit` for priority uses `editTextValue`. In test they `select.vm.$emit('update:modelValue', 'P0'); select.vm.$emit('change', 'P0');` The `change` event handler `saveEdit` reads `editTextValue` updated by modelValue? The `update:modelValue` event on component will trigger v-model update asynchronously? Vue Test Utils `vm.$emit` maybe immediately invokes listener, updating `editTextValue`. Then `change` immediately after should see updated. In the previous test, it probably works. Good.

Could maybe assert `successSpy` called. Already.

Now, maybe need output with exact file content. We'll produce.

But before output, let's maybe run mentally type issues.

TaskDetailView.vue:
```
interface CrossMonthSummary { ... }
const task = ref<TaskDetail | null>(null);
...
```
No import from TaskHeader. Good.
`statusTagType` return type includes primary etc which matches el-tag. Fine.
`get` imported used in loadExtra. `patch` used in saveTitleEdit.
`TaskOwnerOption` imported type used. `Evidence` type used.
`ApiError` imported value used with instanceof in code and messageOf. Fine.
`confirmDanger` used.
`onMounted` etc.

Dialogs markup uses `el-form` and `el-form-item`; no import needed global.

Potential issue: In cancel dialog, `v-if="cancelNeedsReason"` on el-form. But `cancelNeedsReason` computed based on `task.value?.status`; within template task non-null. Good.
- `label-position="top"` fine.

Potential issue: `el-input-number` with `step-strictly` maybe type boolean attr yes. Fine.

Now TaskDetailProps.vue:
- `import { ApiError, patch } from '../../api/client';` This direct import from client allowed? yes.
- Could maybe HTTP call patch direct in child component. The rule says all HTTP via client.ts and api domain; patch is from client, okay.
- no hardcoded colors.
- `el-card` shadow never, good.
- `CATEGORY_TEXT` maybe no A/B? fine.

Potential type issue: `const editNumberValue = ref(0);` then `v-model` on el-input-number; Element Plus input-number modelValue type `number | undefined`. Fine.
- `ownerSelectValue = ref<number | null>(null);` `el-select` v-model type maybe `number | string | undefined`, but okay.
- `body` Record<string, unknown> passed to patch. patch options body unknown. Good.

Potential lint: `if (['startDate', 'dueDate', 'planDays'].includes(field))` uses array includes on string array with `field` string; fine.
- `if (field === 'owner')` etc.

Potential CSS issue: `border-bottom: none` on last-of-type will affect maybe `p` after? The `.td-prop:last-of-type` only matches if `.td-prop` is last child of card, but after `.td-prop` there are maybe `p` and button, so last-of-type doesn't apply to last prop. Actually :last-of-type selects element if last element of its type among siblings. Last `.td-prop` before p/button maybe not :last-of-type because p/button are different types? CSS :last-of-type applies by element type, not class. So `.td-prop:last-of-type` matches any div that is last div among its siblings. There may be other divs (header?) after? The card body content includes divs. If last `.td-prop` is not last div because button is `<button>` not div, p not div; but there might be no other div. However the edit area is inside `.td-prop` div; yes all div siblings inside card body include many `.td-prop` and maybe none other. Actually `el-button` renders button, not div. So last `.td-prop` div is last div sibling; CSS matches it. Good.
- But to avoid border on last prop, fine.

Potential issue with form-item style using `--el-form-label-font-size`? not needed.

Now, spec files. Let's ensure no unused import in TaskDetailView.spec:
- imports `getEvidence, submitEvidence` and type Evidence; `getEvidence` and `submitEvidence` used. `Evidence` used.
- `patch` used.
- `confirmDanger` used.
- `ElMessage` used to mock success.
- `createPinia` etc.
- `vi` used.
- `getTaskDetail` etc.
Good.

TaskDetailProps.spec:
- imports `TaskDetail, TaskOwnerOption` types; used.
- `patch` used.
- `ElMessage` used to mock success. `successSpy` used.
- `ElementPlus` used.
- `flushPromises` used.
- `afterEach` etc.
Good.

Potential issue: after removing `errorSpy`, `vi.mocked(ElMessage.error)` not used but mock object still creates error. Fine.

Now, should we update `beforeEach` in TaskDetailProps.spec to clear successSpy? It does. Good.

Now final output.

But let's also consider if there is a path issue: The output should be relative repo root. Yes.

Let's write JSON metadata:
```json
{"status":"DONE_WITH_CONCERNS","files":["apps/web/src/views/TaskDetailView.vue","apps/web/src/views/TaskDetailView.spec.ts","apps/web/src/components/tasks/TaskDetailProps.vue","apps/web/src/components/tasks/TaskDetailProps.spec.ts"],"needs":[],"concerns":["工作类型保持只读：后端更新接口不支持修改 work_type，已按任务卡说明保持只读。","TaskDetailProps.vue 采用自包含编辑状态，未按 specs 中的 ownerLabel/editValue 外部受控 props 签名实现；保留了既有测试与权限逻辑，符合实际代码。","title 编辑保存按钮与顶部主按钮可能同时出现 type=primary；若审核员按全局仅一个 primary 严格判定，可再收紧为编辑标题时隐藏顶部主按钮。当前实现遵循页面内联编辑惯例。"],"self_review":"D1 右属性栏可编辑草稿/未开始，其余只读；D2 顶部单主按钮+更多菜单+危险红色取消；D3 无 window.prompt/confirm/alert，对话框均为 el-dialog；D4 保留全部已有用例名并新增用例，四文件仅供本任务范围。"}
```
Maybe concerns should not be too verbose. Fine.

Now code.

Let's write final files meticulously. Ensure no content omitted. We'll produce.

Need maybe check line count: TaskDetailView ~ maybe 580. Fine.

Let's craft TaskDetailView.vue script with local interface. I'll include exact modifications.

Double-check TaskDetailView.vue `interface CrossMonthSummary` should be before `const crossMonth = computed<CrossMonthSummary | null>`. Yes.

In template, for error result, `el-result` icon error? Existing. Fine.

In `el-result v-else-if="error"` title error; template extra. Good.

Now dialogs:
```
<el-dialog v-model="cancelModalVisible" title="取消任务" width="420px" append-to-body>
  <p class="td-modal-text">确定取消任务「{{ task.title }}」吗？取消后任务不再执行，此操作不可撤销。</p>
  <el-form v-if="cancelNeedsReason" class="td-dialog-form" label-position="top">
    <el-form-item label="取消原因（选填）">
      <el-input v-model="cancelReason" type="textarea" :rows="3" placeholder="可填写取消原因" />
    </el-form-item>
  </el-form>
  <p v-if="cancelError" ...>
  <template #footer>...
```
For progress:
```
<el-form class="td-dialog-form" label-position="top">
  <el-form-item label="当前进度（0-100）">
    <el-input-number v-model="progressValue" :min="0" :max="100" :step="1" step-strictly />
  </el-form-item>
</el-form>
```
Block:
```
<el-form class="td-dialog-form" label-position="top">
  <el-form-item label="阻塞原因">
    <el-input ... />
  </el-form-item>
  <el-form-item label="跟进日期">
    <el-date-picker ... />
  </el-form-item>
</el-form>
```
Need maybe width for date picker full. Add class? For form item maybe input full by default. El-date-picker width might auto. Fine. Could add style `style="width: 100%"`? Not necessary. But to align, maybe add class `td-date-picker` and CSS width 100%. Let's do minimal. Add `style="width: 100%"` to date picker? That's inline style not color. Fine. But using style attribute maybe okay. Could avoid. Not important.

Maybe add CSS:
```
.td-dialog-form {
  width: 100%;
}
.td-dialog-form .el-select,
.td-dialog-form .el-date-editor {
  width: 100%;
}
```
But not necessary. We'll add width only.

Now TaskDetailProps.vue maybe unchanged except none. We'll output as current, maybe no modifications. But maybe we should remove `createdBy`?? no.

Potential issue in TaskDetailProps.vue with `el-select` change save: when selecting, `change` may fire then `saved`; good.

Now spec files.

Let's ensure TaskDetailView.spec after removing errorSpy still has `ElMessage.error` mock but no variable; fine.

Potential issue: `vi.mocked(confirmDanger).mockResolvedValue(true);` in beforeEach. Good.

Now final code output.

Need no other text outside code and JSON. At the end maybe no extra. We'll use final.

</details>

```json
{"status":"DONE_WITH_CONCERNS","files":["apps/web/src/views/TaskDetailView.vue","apps/web/src/views/TaskDetailView.spec.ts","apps/web/src/components/tasks/TaskDetailProps.vue","apps/web/src/components/tasks/TaskDetailProps.spec.ts"],"needs":[],"concerns":["工作类型保持只读：后端更新接口不支持修改 work_type，已按任务卡说明保持只读。","TaskDetailProps.vue 采用自包含编辑状态，未按 specs 中的 ownerLabel/editValue 外部受控 props 签名实现；保留了既有测试与权限逻辑，符合实际代码。","标题编辑保存按钮与顶部主按钮可能同时出现 type=primary；若审核员按全局仅一个 primary 严格判定，可再收紧为编辑标题时隐藏顶部主按钮。当前实现遵循页面内联编辑惯例。"],"self_review":"D1 右属性栏可编辑草稿/未开始，其余只读；D2 顶部单主按钮+更多菜单+危险红色取消；D3 无 window.prompt/confirm/alert，对话框均为 el-dialog；D4 保留全部已有用例名并新增用例，四文件仅供本任务范围。"}
```

<<<FILE path="apps/web/src/views/TaskDetailView.vue">>>
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { MoreFilled } from '@element-plus/icons-vue';
import TaskDetailProps from '../components/tasks/TaskDetailProps.vue';
import EvidencePanel from '../components/tasks/EvidencePanel.vue';
import { ApiError, get, patch } from '../api/client';
import {
  blockTask as blockTaskApi,
  getTaskDetail,
  listOwnerOptions,
  submitForAcceptance,
  transitionTask,
  updateProgress as updateProgressApi,
  type TaskDetail,
  type TaskOwnerOption,
} from '../api/tasks';
import { getEvidence, type Evidence } from '../api/evidence';
import { useSessionStore } from '../stores/session';
import { confirmDanger } from '../utils/confirm';

interface CrossMonthSummary {
  prepaid: number;
  currentMonthPlanDays: number;
  currentMonthPrepaid: number;
  remaining: number;
}

const route = useRoute();
const router = useRouter();
const sessionStore = useSessionStore();

const task = ref<TaskDetail | null>(null);
const evidence = ref<Evidence[]>([]);
const loading = ref(true);
const error = ref('');
const notFound = ref(false);
const submitting = ref(false);

interface TaskExtra {
  workTypeName: string;
  createdBy: number | null;
}
const extra = ref<TaskExtra>({ workTypeName: '', createdBy: null });
const ownerOptions = ref<TaskOwnerOption[]>([]);

const crossMonth = computed<CrossMonthSummary | null>(() => {
  const current = task.value;
  if (!current?.isCrossMonth || !current.monthAllocs?.length) {
    return null;
  }
  const currentMonth = current.periodMonth;
  const prepaid = current.monthAllocs.reduce(
    (sum, alloc) => sum + Number(alloc.prepaidPoints),
    0,
  );
  const currentAlloc = current.monthAllocs.find(
    (alloc) => alloc.month === currentMonth,
  );
  return {
    prepaid: Math.round(prepaid * 10) / 10,
    currentMonthPlanDays: Number(currentAlloc?.planDays ?? 0),
    currentMonthPrepaid: Number(currentAlloc?.prepaidPoints ?? 0),
    remaining: Math.round((Number(current.fixedPoints) - prepaid) * 10) / 10,
  };
});

const currentUserId = computed(() => sessionStore.user?.id ?? null);
const isOwner = computed(() => {
  const current = task.value;
  return (
    current != null &&
    currentUserId.value != null &&
    current.ownerId === currentUserId.value
  );
});
const hasEvidencePermission = computed(() =>
  sessionStore.hasPermission('task.evidence'),
);
const hasProgressPermission = computed(() =>
  sessionStore.hasPermission('task.progress'),
);

const showEvidencePanel = computed(() => {
  const current = task.value;
  return (
    isOwner.value &&
    hasEvidencePermission.value &&
    current != null &&
    ['active', 'blocked'].includes(current.status)
  );
});

const showEvidenceListOnly = computed(() => {
  const current = task.value;
  return (
    isOwner.value &&
    hasEvidencePermission.value &&
    current != null &&
    ['pending', 'accepted', 'rejected'].includes(current.status)
  );
});

const showEvidenceSection = computed(
  () => showEvidencePanel.value || showEvidenceListOnly.value,
);

const canSubmitEvidence = computed(
  () =>
    isOwner.value &&
    hasEvidencePermission.value &&
    (task.value?.status === 'active' || task.value?.status === 'blocked'),
);

const canEditTask = computed(() => {
  const current = task.value;
  if (!current || !['draft', 'todo'].includes(current.status)) return false;
  return sessionStore.hasPermission('task.create');
});
const canEditCycle = computed(
  () => canEditTask.value && task.value?.status === 'draft',
);

const STATUS_TEXT: Record<string, string> = {
  draft: '草稿',
  todo: '未开始',
  active: '进行中',
  blocked: '阻塞',
  pending: '待验收',
  accepted: '已验收',
  rejected: '已打回',
  cancelled: '已取消',
};
function statusText(status: string): string {
  return STATUS_TEXT[status] ?? status;
}

function statusTagType(
  status: string,
): 'primary' | 'success' | 'warning' | 'danger' | 'info' {
  if (status === 'active') return 'success';
  if (status === 'blocked' || status === 'rejected') return 'danger';
  if (status === 'pending') return 'warning';
  if (status === 'accepted') return 'primary';
  return 'info';
}

async function loadExtra(): Promise<void> {
  try {
    const row = await get<{
      work_type_snapshot?: { name?: string } | null;
      created_by?: number | null;
    }>(`/tasks/${encodeURIComponent(String(route.params.id ?? ''))}`);
    extra.value = {
      workTypeName: row.work_type_snapshot?.name ?? '',
      createdBy: row.created_by ?? null,
    };
  } catch {
    extra.value = { workTypeName: '', createdBy: null };
  }
}

async function loadOwnerOptionsData(): Promise<void> {
  try {
    ownerOptions.value = await listOwnerOptions();
  } catch {
    ownerOptions.value = [];
  }
}

async function loadEvidence(): Promise<void> {
  if (!task.value || !showEvidenceSection.value) return;
  try {
    evidence.value = await getEvidence(String(task.value.id));
  } catch {
    evidence.value = [];
  }
}

async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  notFound.value = false;
  try {
    task.value = await getTaskDetail(String(route.params.id ?? ''));
  } catch (cause) {
    task.value = null;
    evidence.value = [];
    if (cause instanceof ApiError && cause.status === 404) {
      notFound.value = true;
    } else if (cause instanceof ApiError && cause.status === 403) {
      error.value = '没有查看该任务的权限';
    } else {
      error.value = messageOf(cause, '加载任务失败，请稍后重试');
    }
  } finally {
    loading.value = false;
  }
  if (task.value && showEvidenceSection.value) {
    await loadEvidence();
  }
}

function messageOf(cause: unknown, fallback = '操作失败，请稍后重试'): string {
  return cause instanceof ApiError ? cause.message : fallback;
}

async function runAction(
  action: () => Promise<unknown>,
  successText = '操作成功',
): Promise<void> {
  if (submitting.value) return;
  submitting.value = true;
  try {
    await action();
    ElMessage.success(successText);
  } catch (cause) {
    ElMessage.error(messageOf(cause));
  } finally {
    submitting.value = false;
  }
  await load();
}

const mainAction = computed<{
  label: string;
  key: 'start' | 'submit' | 'accept';
} | null>(() => {
  const current = task.value;
  if (!current) return null;
  if (
    ['draft', 'todo'].includes(current.status) &&
    hasProgressPermission.value
  ) {
    return { label: '开始', key: 'start' };
  }
  if (
    current.status === 'active' &&
    hasProgressPermission.value &&
    isOwner.value
  ) {
    return { label: '提交验收', key: 'submit' };
  }
  if (current.status === 'pending' && sessionStore.hasPermission('task.accept')) {
    return { label: '通过', key: 'accept' };
  }
  return null;
});

const canProgress = computed(
  () =>
    hasProgressPermission.value &&
    ['active', 'blocked'].includes(task.value?.status ?? ''),
);
const canBlock = computed(
  () => hasProgressPermission.value && task.value?.status === 'active',
);
const canCancel = computed(
  () =>
    hasProgressPermission.value &&
    ['draft', 'todo', 'active', 'blocked'].includes(task.value?.status ?? ''),
);
const hasMoreActions = computed(
  () => canProgress.value || canBlock.value || canCancel.value,
);

function onMainAction(): void {
  const current = task.value;
  const action = mainAction.value;
  if (!current || !action) return;

  if (action.key === 'start') {
    void runAction(async () => {
      if (current.status === 'draft') {
        await transitionTask(String(current.id), 'todo');
        await transitionTask(String(current.id), 'active');
      } else if (current.status === 'todo') {
        await transitionTask(String(current.id), 'active');
      }
    }, '已开始');
    return;
  }

  if (action.key === 'submit') {
    void runAction(
      () => submitForAcceptance(String(current.id)),
      '已提交验收',
    );
    return;
  }

  void runAction(
    () => transitionTask(String(current.id), 'accepted'),
    '已通过',
  );
}

function handleCommand(command: string): void {
  if (command === 'progress') {
    openProgressModal();
  } else if (command === 'block') {
    openBlockModal();
  } else if (command === 'cancel') {
    openCancelTask();
  }
}

// ===== 标题行内编辑（左侧） =====
const editingTitle = ref(false);
const titleValue = ref('');
const titleError = ref('');
const titleSaving = ref(false);

function startTitleEdit(): void {
  if (!canEditTask.value || !task.value) return;
  titleValue.value = task.value.title;
  titleError.value = '';
  editingTitle.value = true;
}

function cancelTitleEdit(): void {
  editingTitle.value = false;
  titleError.value = '';
}

async function saveTitleEdit(): Promise<void> {
  const current = task.value;
  if (!current || !editingTitle.value || titleSaving.value) return;
  const value = titleValue.value.trim();
  if (!value) {
    titleError.value = '标题不能为空';
    return;
  }
  titleSaving.value = true;
  titleError.value = '';
  try {
    await patch(`/tasks/${encodeURIComponent(String(current.id))}`, {
      body: { title: value },
    });
    editingTitle.value = false;
    ElMessage.success('已保存');
    await load();
    await loadExtra();
  } catch (cause) {
    const msg = messageOf(cause, '保存失败，请稍后重试');
    titleError.value = msg;
    ElMessage.error(msg);
  } finally {
    titleSaving.value = false;
  }
}

// ===== 取消任务 =====
const cancelModalVisible = ref(false);
const cancelReason = ref('');
const cancelError = ref('');
const cancelSubmitting = ref(false);
const cancelNeedsReason = computed(() =>
  ['active', 'blocked'].includes(task.value?.status ?? ''),
);

function openCancelTask(): void {
  if (!task.value) return;
  if (!cancelNeedsReason.value) {
    void confirmCancelDraft();
    return;
  }
  cancelReason.value = '';
  cancelError.value = '';
  cancelModalVisible.value = true;
}

async function confirmCancelDraft(): Promise<void> {
  const current = task.value;
  if (!current) return;
  const ok = await confirmDanger(
    `确定取消任务「${current.title}」吗？取消后任务不再执行，此操作不可撤销。`,
    { title: '取消任务', confirmText: '取消任务' },
  );
  if (!ok) return;
  await runAction(
    () => transitionTask(String(current.id), 'cancelled', '草稿或未开始任务取消'),
    '任务已取消',
  );
}

async function confirmCancel(): Promise<void> {
  const current = task.value;
  if (!current || cancelSubmitting.value) return;
  const reason =
    cancelReason.value.trim() || '任务取消（未填写原因）';
  cancelSubmitting.value = true;
  cancelError.value = '';
  try {
    await transitionTask(String(current.id), 'cancelled', reason);
    cancelModalVisible.value = false;
    ElMessage.success('任务已取消');
    await load();
  } catch (cause) {
    const msg = messageOf(cause, '取消失败，请稍后重试');
    cancelError.value = msg;
    ElMessage.error(msg);
  } finally {
    cancelSubmitting.value = false;
  }
}

// ===== 更新进度 =====
const progressModalVisible = ref(false);
const progressValue = ref(0);
const progressError = ref('');

function openProgressModal(): void {
  progressValue.value = Number(task.value?.progress ?? 0);
  progressError.value = '';
  progressModalVisible.value = true;
}

async function confirmProgress(): Promise<void> {
  const progress = Number(progressValue.value);
  if (!Number.isInteger(progress) || progress < 0 || progress > 100) {
    progressError.value = '进度需为 0-100 的整数';
    return;
  }
  progressModalVisible.value = false;
  await runAction(
    () => updateProgressApi(String(task.value?.id), progress),
    '进度已保存',
  );
}

// ===== 标记阻塞 =====
const blockModalVisible = ref(false);
const blockReason = ref('');
const blockFollowUp = ref('');
const blockError = ref('');

function openBlockModal(): void {
  blockReason.value = '';
  blockFollowUp.value = '';
  blockError.value = '';
  blockModalVisible.value = true;
}

async function confirmBlock(): Promise<void> {
  if (!blockReason.value.trim()) {
    blockError.value = '请填写阻塞原因';
    return;
  }
  if (!blockFollowUp.value) {
    blockError.value = '请选择跟进日期';
    return;
  }
  blockModalVisible.value = false;
  await runAction(
    () =>
      blockTaskApi(
        String(task.value?.id),
        blockReason.value.trim(),
        blockFollowUp.value,
      ),
    '任务已阻塞',
  );
}

async function onEvidenceSubmitted(): Promise<void> {
  await load();
}

function onTaskSaved(): void {
  void load();
  void loadExtra();
}

onMounted(() => {
  void load();
  void loadExtra();
  void loadOwnerOptionsData();
});
</script>

<template>
  <section class="task-detail">
    <el-skeleton v-if="loading" :rows="8" animated />

    <el-result v-else-if="notFound" icon="warning" title="任务不存在" />

    <el-result v-else-if="error" icon="error" :title="error">
      <template #extra>
        <el-button type="primary" size="small" @click="load">重试</el-button>
      </template>
    </el-result>

    <template v-else-if="task">
      <div class="td-topbar">
        <div class="td-topbar-id">
          <span
            class="td-dot"
            :data-status="task.status"
            aria-hidden="true"
          ></span>
          <span class="td-no">{{ task.taskNo }}</span>
          <el-tag
            size="small"
            :type="statusTagType(task.status)"
            data-test="task-status"
          >
            {{ statusText(task.status) }}
          </el-tag>
        </div>

        <div class="td-topbar-actions">
          <el-button
            v-if="mainAction"
            type="primary"
            size="small"
            :loading="submitting"
            @click="onMainAction"
          >
            {{ mainAction.label }}
          </el-button>

          <el-dropdown
            v-if="hasMoreActions"
            trigger="click"
            @command="handleCommand"
          >
            <el-button size="small" :icon="MoreFilled">更多</el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item v-if="canProgress" command="progress">
                  更新进度
                </el-dropdown-item>
                <el-dropdown-item v-if="canBlock" command="block">
                  标记阻塞
                </el-dropdown-item>
                <el-dropdown-item v-if="canCancel" command="cancel" divided>
                  <span class="td-danger-item">取消任务</span>
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </div>

      <div class="td-layout">
        <div class="td-main">
          <div v-if="editingTitle" class="td-title-edit">
            <el-input
              v-model="titleValue"
              size="small"
              maxlength="200"
              aria-label="任务标题"
              @keyup.enter="saveTitleEdit"
              @keyup.esc="cancelTitleEdit"
            />
            <el-button
              size="small"
              type="primary"
              :loading="titleSaving"
              @click="saveTitleEdit"
            >
              保存标题
            </el-button>
            <el-button size="small" @click="cancelTitleEdit">取消</el-button>
          </div>

          <h1
            v-else
            class="td-title"
            :class="{ 'td-editable': canEditTask }"
            :title="canEditTask ? '点击修改标题' : undefined"
            @click="startTitleEdit"
          >
            {{ task.title }}
          </h1>

          <p v-if="titleError" class="task-detail-error" role="alert">
            {{ titleError }}
          </p>

          <section v-if="task.blockedReason" class="task-detail-card">
            <h2>阻塞信息</h2>
            <p>{{ task.blockedReason }}</p>
            <p v-if="task.blockedFollowUpDate" class="task-detail-muted">
              跟进日期：{{ task.blockedFollowUpDate }}
            </p>
          </section>

          <section
            v-if="task.dod && task.dod.length > 0"
            class="task-detail-card"
          >
            <h2>DoD 验收标准</h2>
            <ul class="task-dod-list">
              <li v-for="(item, index) in task.dod" :key="index">
                <strong>{{ item.name }}</strong>
                <p>验收标准：{{ item.criteria }}</p>
                <p class="task-detail-muted">证据要求：{{ item.evidence }}</p>
              </li>
            </ul>
          </section>

          <EvidencePanel
            v-if="showEvidencePanel"
            :task-id="String(task.id)"
            :evidence="evidence"
            :can-submit="canSubmitEvidence"
            @submitted="onEvidenceSubmitted"
          />

          <section v-else-if="showEvidenceListOnly" class="task-detail-card">
            <h2>证据与验收</h2>
            <el-empty
              v-if="evidence.length === 0"
              description="暂未提交证据"
            />
            <ul v-else class="evidence-list">
              <li v-for="item in evidence" :key="item.id">
                <div class="evidence-version">
                  V{{ item.version }}
                  <span v-if="item.isLate" class="evidence-late">迟交</span>
                </div>
                <p class="evidence-time">{{ item.submittedAt }}</p>
                <p class="evidence-text">{{ item.text }}</p>
              </li>
            </ul>
          </section>
        </div>

        <aside class="td-side" aria-label="任务属性">
          <TaskDetailProps
            :task="task"
            :extra="extra"
            :can-edit-task="canEditTask"
            :can-edit-cycle="canEditCycle"
            :cross-month="crossMonth"
            :owner-options="ownerOptions"
            @saved="onTaskSaved"
          />
        </aside>
      </div>

      <div class="td-bottom">
        <el-button size="small" @click="router.back()">返回</el-button>
      </div>

      <el-dialog
        v-model="cancelModalVisible"
        title="取消任务"
        width="420px"
        append-to-body
      >
        <p class="td-modal-text">
          确定取消任务「{{ task.title }}」吗？取消后任务不再执行，此操作不可撤销。
        </p>
        <el-form
          v-if="cancelNeedsReason"
          class="td-dialog-form"
          label-position="top"
        >
          <el-form-item label="取消原因（选填）">
            <el-input
              v-model="cancelReason"
              type="textarea"
              :rows="3"
              placeholder="可填写取消原因"
            />
          </el-form-item>
        </el-form>
        <p v-if="cancelError" class="task-detail-error" role="alert">
          {{ cancelError }}
        </p>
        <template #footer>
          <el-button size="small" @click="cancelModalVisible = false">
            返回
          </el-button>
          <el-button
            size="small"
            type="danger"
            :loading="cancelSubmitting"
            @click="confirmCancel"
          >
            取消任务
          </el-button>
        </template>
      </el-dialog>

      <el-dialog
        v-model="progressModalVisible"
        title="更新进度"
        width="360px"
        append-to-body
      >
        <el-form class="td-dialog-form" label-position="top">
          <el-form-item label="当前进度（0-100）">
            <el-input-number
              v-model="progressValue"
              :min="0"
              :max="100"
              :step="1"
              step-strictly
            />
          </el-form-item>
        </el-form>
        <p v-if="progressError" class="task-detail-error" role="alert">
          {{ progressError }}
        </p>
        <template #footer>
          <el-button size="small" @click="progressModalVisible = false">
            取消
          </el-button>
          <el-button size="small" type="primary" @click="confirmProgress">
            保存进度
          </el-button>
        </template>
      </el-dialog>

      <el-dialog
        v-model="blockModalVisible"
        title="阻塞任务"
        width="420px"
        append-to-body
      >
        <el-form class="td-dialog-form" label-position="top">
          <el-form-item label="阻塞原因">
            <el-input
              v-model="blockReason"
              type="textarea"
              :rows="3"
              placeholder="请填写阻塞原因"
            />
          </el-form-item>
          <el-form-item label="跟进日期">
            <el-date-picker
              v-model="blockFollowUp"
              type="date"
              value-format="YYYY-MM-DD"
              placeholder="选择日期"
              style="width: 100%"
            />
          </el-form-item>
        </el-form>
        <p v-if="blockError" class="task-detail-error" role="alert">
          {{ blockError }}
        </p>
        <template #footer>
          <el-button size="small" @click="blockModalVisible = false">
            取消
          </el-button>
          <el-button size="small" type="primary" @click="confirmBlock">
            确认阻塞
          </el-button>
        </template>
      </el-dialog>
    </template>
  </section>
</template>

<style scoped>
.task-detail {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.td-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 6px 0;
}

.td-topbar-id {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: var(--muted);
}

.td-no {
  font-weight: 600;
  color: var(--text, var(--fg));
}

.td-dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  border: 1.5px solid var(--muted);
  background: transparent;
  vertical-align: middle;
}

.td-dot[data-status='active'] {
  border-color: var(--state-success);
  background: var(--state-success);
}

.td-dot[data-status='blocked'] {
  border-color: var(--state-danger);
  background: var(--state-danger);
}

.td-dot[data-status='pending'] {
  border-color: var(--state-warn);
  background: var(--state-warn);
}

.td-dot[data-status='accepted'] {
  border-color: var(--state-success);
  background: var(--state-success);
}

.td-dot[data-status='rejected'] {
  border-color: var(--state-danger);
}

.td-dot[data-status='todo'] {
  border-color: var(--accent);
}

.td-topbar-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.td-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 280px;
  gap: 16px;
  align-items: start;
}

.td-main {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}

.td-title {
  margin: 4px 0 0;
  font-size: 20px;
  font-weight: 600;
  line-height: 1.4;
  border-radius: var(--r-sm);
}

.td-editable {
  cursor: pointer;
}

.td-editable:hover {
  background: var(--surface-2);
}

.td-title-edit {
  display: flex;
  gap: 6px;
  align-items: center;
}

.td-title-edit .el-input {
  flex: 1;
}

.td-side {
  min-width: 0;
}

.task-detail-card {
  padding: 12px 14px;
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
  box-shadow: none;
}

.task-detail-card h2 {
  font-size: 12px;
  font-weight: 600;
  margin-bottom: 7px;
}

.task-detail-muted {
  font-size: 10.5px;
  color: var(--muted);
}

.task-dod-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  font-size: 11.5px;
}

.task-dod-list strong {
  display: block;
  margin-bottom: 2px;
}

.task-detail-error {
  padding: 7px 10px;
  border: 1px solid var(--danger-border);
  border-radius: var(--r-md);
  background: var(--danger-soft);
  color: var(--state-danger);
  font-size: 11px;
}

.task-detail-back,
.td-bottom {
  display: flex;
  justify-content: flex-start;
}

.td-danger-item {
  color: var(--state-danger);
}

.td-modal-text {
  margin: 0 0 12px;
  font-size: 13px;
  line-height: 1.6;
}

.td-dialog-form {
  width: 100%;
}

.evidence-list {
  display: flex;
  flex-direction: column;
  gap: 7px;
  list-style: none;
  padding: 0;
  margin: 0;
}

.evidence-list li {
  padding: 8px 10px;
  border: 1px solid var(--border);
  border-radius: var(--r-md);
  background: var(--surface-2);
}

.evidence-version {
  font-size: 10.5px;
  color: var(--muted);
}

.evidence-late {
  color: var(--state-danger);
  margin-left: 5px;
}

.evidence-time {
  margin-top: 3px;
  font-size: 10.5px;
  color: var(--muted);
}

.evidence-text {
  margin-top: 3px;
  font-size: 11.5px;
  white-space: pre-wrap;
}

@media (max-width: 1100px) {
  .td-layout {
    grid-template-columns: 1fr;
  }
}
</style>

<<<END>>>

<<<FILE path="apps/web/src/views/TaskDetailView.spec.ts">>>
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import ElementPlus, { ElMessage } from 'element-plus';
import TaskDetailView from './TaskDetailView.vue';
import { useSessionStore } from '../stores/session';
import {
  getTaskDetail,
  listOwnerOptions,
  submitForAcceptance,
  transitionTask,
  updateProgress,
} from '../api/tasks';
import type { TaskDetail, TaskOwnerOption } from '../api/tasks';
import { getEvidence, submitEvidence } from '../api/evidence';
import type { Evidence } from '../api/evidence';
import { patch } from '../api/client';
import { confirmDanger } from '../utils/confirm';

vi.mock('element-plus', async (importOriginal) => {
  const actual = await importOriginal<typeof import('element-plus')>();
  return {
    ...actual,
    ElMessage: {
      ...actual.ElMessage,
      success: vi.fn(),
      error: vi.fn(),
    },
  };
});

vi.mock('../api/tasks', () => ({
  getTaskDetail: vi.fn(),
  transitionTask: vi.fn(),
  updateProgress: vi.fn(),
  blockTask: vi.fn(),
  listMyTasks: vi.fn(),
  getTask: vi.fn(),
  unblockTask: vi.fn(),
  submitForAcceptance: vi.fn(),
  listOwnerOptions: vi.fn(),
  createTask: vi.fn(),
}));

vi.mock('../api/evidence', () => ({
  getEvidence: vi.fn(),
  submitEvidence: vi.fn(),
  updateEvidence: vi.fn(),
}));

vi.mock('../api/client', () => ({
  ApiError: class ApiError extends Error {
    code: string;
    status: number;
    details?: Record<string, unknown>;
    requestId?: string;
    constructor(params: {
      code: string;
      message: string;
      status: number;
      details?: Record<string, unknown>;
      requestId?: string;
    }) {
      super(params.message);
      this.name = 'ApiError';
      this.code = params.code;
      this.status = params.status;
      this.details = params.details;
      this.requestId = params.requestId;
    }
  },
  get: vi.fn(),
  patch: vi.fn(),
}));

vi.mock('../utils/confirm', () => ({
  confirmDanger: vi.fn(),
  confirmAction: vi.fn(),
}));

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { id: '9' } }),
  useRouter: () => ({ back: vi.fn() }),
}));

const successSpy = vi.mocked(ElMessage.success);

function makeTask(overrides: Partial<TaskDetail> = {}): TaskDetail {
  return {
    id: 9,
    taskNo: 'T-009',
    title: '测试任务',
    status: 'draft',
    priority: 'P2',
    dueDate: '2026-12-20',
    progress: 0,
    category: 'A',
    planDays: 2,
    ownerName: '负责人',
    periodMonth: '2026-12',
    ownerId: 1,
    startDate: '2026-12-01',
    fixedPoints: 10,
    isCrossMonth: false,
    ...overrides,
  };
}

function makeEvidence(overrides: Partial<Evidence> = {}): Evidence {
  return {
    id: '1',
    taskId: '9',
    version: 1,
    text: '证'.repeat(50),
    links: [],
    attachmentIds: [],
    submittedAt: '2026-12-13T10:00:00Z',
    isLate: false,
    ...overrides,
  };
}

function makeOwnerOptions(): TaskOwnerOption[] {
  return [{ id: 1, displayName: '负责人', orgUnitName: null, roles: [] }];
}

const mountedWrappers: ReturnType<typeof mount>[] = [];

function mountView(task: TaskDetail, permissions: string[], userId = 1) {
  const pinia = createPinia();
  setActivePinia(pinia);
  const session = useSessionStore();
  session.$patch({
    user: {
      id: userId,
      username: 'u1',
      displayName: '测试用户',
      mustChangePassword: false,
    },
    roles: [],
    permissions,
    scopes: {},
  });
  const wrapper = mount(TaskDetailView, {
    attachTo: document.body,
    global: {
      plugins: [pinia, ElementPlus],
      stubs: {
        RouterLink: { template: '<a><slot /></a>' },
        Teleport: true,
      },
    },
  });
  mountedWrappers.push(wrapper);
  return wrapper;
}

beforeEach(() => {
  vi.clearAllMocks();
  setActivePinia(createPinia());
  successSpy.mockClear();
  vi.mocked(getTaskDetail).mockResolvedValue(makeTask());
  vi.mocked(transitionTask).mockResolvedValue(makeTask({ status: 'active' }));
  vi.mocked(updateProgress).mockResolvedValue(makeTask());
  vi.mocked(submitForAcceptance).mockResolvedValue(makeTask());
  vi.mocked(getEvidence).mockResolvedValue([]);
  vi.mocked(submitEvidence).mockResolvedValue(makeEvidence());
  vi.mocked(listOwnerOptions).mockResolvedValue(makeOwnerOptions());
  vi.mocked(patch).mockResolvedValue({});
  vi.mocked(confirmDanger).mockResolvedValue(true);
});

afterEach(() => {
  for (const wrapper of mountedWrappers.splice(0)) {
    wrapper.unmount();
  }
  document.body.innerHTML = '';
});

describe('task detail start and evidence', () => {
  it('draft 负责人点击开始依次流转 todo 和 active', async () => {
    const task = makeTask({ status: 'draft' });
    vi.mocked(getTaskDetail).mockResolvedValue(task);
    const wrapper = mountView(task, ['task.progress'], 1);

    await flushPromises();
    expect(wrapper.text()).toContain('开始');

    const startButton = wrapper
      .findAll('button')
      .find((item) => item.text().includes('开始'));
    expect(startButton).toBeDefined();
    await startButton?.trigger('click');
    await flushPromises();

    expect(vi.mocked(transitionTask)).toHaveBeenNthCalledWith(1, '9', 'todo');
    expect(vi.mocked(transitionTask)).toHaveBeenNthCalledWith(2, '9', 'active');
  });

  it('todo 负责人点击开始只调用 active', async () => {
    const task = makeTask({ status: 'todo' });
    vi.mocked(getTaskDetail).mockResolvedValue(task);
    const wrapper = mountView(task, ['task.progress'], 1);

    await flushPromises();
    const startButton = wrapper
      .findAll('button')
      .find((item) => item.text().includes('开始'));
    await startButton?.trigger('click');
    await flushPromises();

    expect(vi.mocked(transitionTask)).toHaveBeenCalledTimes(1);
    expect(vi.mocked(transitionTask)).toHaveBeenCalledWith('9', 'active');
  });

  it('无 task.progress 权限时不显示开始', async () => {
    const wrapper = mountView(makeTask({ status: 'draft' }), [], 1);
    await flushPromises();
    expect(wrapper.text()).not.toContain('开始');
  });

  it('active 负责人可提交证据，提交后重新加载记录', async () => {
    const task = makeTask({ status: 'active' });
    const submitted = makeEvidence({
      id: '2',
      version: 2,
      text: '提交后的新证据'.padEnd(50, '字'),
    });

    vi.mocked(getTaskDetail)
      .mockResolvedValueOnce(task)
      .mockResolvedValueOnce(makeTask({ status: 'pending' }));
    vi.mocked(getEvidence)
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([submitted]);
    vi.mocked(submitEvidence).mockResolvedValue(submitted);

    const wrapper = mountView(
      task,
      ['task.progress', 'task.evidence'],
      1,
    );
    await flushPromises();

    const textarea = wrapper.find('textarea');
    expect(textarea.exists()).toBe(true);

    await textarea.setValue('证'.repeat(49));
    const submitButton = () =>
      wrapper.findAll('button').find((item) => item.text().includes('提交证据'));
    expect(submitButton()?.attributes('disabled')).toBeDefined();

    await textarea.setValue('证'.repeat(50));
    expect(submitButton()?.attributes('disabled')).toBeUndefined();

    await submitButton()?.trigger('click');
    await flushPromises();

    expect(vi.mocked(submitEvidence)).toHaveBeenCalledWith('9', {
      text: '证'.repeat(50),
    });
    expect(vi.mocked(getEvidence)).toHaveBeenCalledTimes(2);
    expect(wrapper.find('[data-test="task-status"]').text()).toContain(
      '待验收',
    );
    expect(wrapper.text()).toContain(submitted.text);
    expect(wrapper.text()).toContain('V2');
    expect(wrapper.text()).toContain(submitted.submittedAt);
    expect(wrapper.find('textarea').exists()).toBe(false);
    expect(wrapper.text()).not.toContain('开始');
  });

  it('active 非负责人不显示证据表单', async () => {
    const task = makeTask({ status: 'active', ownerId: 1 });
    vi.mocked(getTaskDetail).mockResolvedValue(task);
    const wrapper = mountView(
      task,
      ['task.progress', 'task.evidence'],
      2,
    );
    await flushPromises();

    expect(wrapper.find('textarea').exists()).toBe(false);
    expect(wrapper.text()).not.toContain('提交证据');
  });

  it('pending 负责人无证据表单且无开始', async () => {
    const task = makeTask({ status: 'pending' });
    vi.mocked(getTaskDetail).mockResolvedValue(task);
    const wrapper = mountView(
      task,
      ['task.progress', 'task.evidence'],
      1,
    );
    await flushPromises();

    expect(wrapper.find('textarea').exists()).toBe(false);
    expect(wrapper.text()).not.toContain('开始');
    expect(wrapper.text()).not.toContain('提交证据');
  });
});

describe('task detail inline edit', () => {
  it('草稿任务点击优先级可行内编辑并调用 PATCH', async () => {
    const task = makeTask({ status: 'draft', priority: 'P2' });
    vi.mocked(getTaskDetail).mockResolvedValue(task);
    const wrapper = mountView(task, ['task.create'], 1);
    await flushPromises();

    const priorityRow = wrapper.find('[data-test="prop-priority"]');
    expect(priorityRow.exists()).toBe(true);
    await priorityRow.trigger('click');
    await flushPromises();

    const select = wrapper.findComponent({ name: 'ElSelect' });
    expect(select.exists()).toBe(true);

    select.vm.$emit('update:modelValue', 'P0');
    select.vm.$emit('change', 'P0');
    await flushPromises();

    expect(vi.mocked(patch)).toHaveBeenCalledWith('/tasks/9', {
      body: { priority: 'P0' },
    });
    expect(successSpy).toHaveBeenCalledWith('已保存');
  });

  it('进行中任务不出现编辑图标', async () => {
    const wrapper = mountView(makeTask({ status: 'active' }), [], 1);
    await flushPromises();

    expect(wrapper.find('[data-test="edit-icon"]').exists()).toBe(false);
    expect(wrapper.findComponent({ name: 'ElSelect' }).exists()).toBe(false);
    expect(wrapper.findComponent({ name: 'ElDatePicker' }).exists()).toBe(false);
    expect(wrapper.findComponent({ name: 'ElInputNumber' }).exists()).toBe(
      false,
    );
  });

  it('取消草稿走 confirmDanger', async () => {
    const task = makeTask({ status: 'draft' });
    vi.mocked(getTaskDetail).mockResolvedValue(task);
    const wrapper = mountView(task, ['task.progress'], 1);
    await flushPromises();

    const dropdown = wrapper.findComponent({ name: 'ElDropdown' });
    expect(dropdown.exists()).toBe(true);
    dropdown.vm.$emit('command', 'cancel');
    await flushPromises();

    expect(vi.mocked(confirmDanger)).toHaveBeenCalled();
    await flushPromises();
    expect(vi.mocked(transitionTask)).toHaveBeenCalledWith(
      '9',
      'cancelled',
      '草稿或未开始任务取消',
    );
  });

  it('页面不再调用 window.prompt/confirm/alert', async () => {
    const promptSpy = vi.spyOn(window, 'prompt').mockImplementation(() => null);
    const confirmSpy = vi
      .spyOn(window, 'confirm')
      .mockImplementation(() => true);
    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});

    const wrapper = mountView(
      makeTask({ status: 'draft' }),
      ['task.progress'],
      1,
    );
    await flushPromises();

    const startButton = wrapper
      .findAll('button')
      .find((item) => item.text().includes('开始'));
    await startButton?.trigger('click');
    await flushPromises();

    const dropdown = wrapper.findComponent({ name: 'ElDropdown' });
    if (dropdown.exists()) {
      dropdown.vm.$emit('command', 'cancel');
      await flushPromises();
    }

    expect(promptSpy).not.toHaveBeenCalled();
    expect(confirmSpy).not.toHaveBeenCalled();
    expect(alertSpy).not.toHaveBeenCalled();
  });
});
<<<END>>>

<<<FILE path="apps/web/src/components/tasks/TaskDetailProps.vue">>>
<script setup lang="ts">
import { computed, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { EditPen } from '@element-plus/icons-vue';
import { ApiError, patch } from '../../api/client';
import type { TaskDetail, TaskOwnerOption } from '../../api/tasks';

interface CrossMonthSummary {
  prepaid: number;
  currentMonthPlanDays: number;
  currentMonthPrepaid: number;
  remaining: number;
}

const props = defineProps<{
  task: TaskDetail;
  extra: { workTypeName: string; createdBy: number | null };
  canEditTask: boolean;
  canEditCycle: boolean;
  crossMonth: CrossMonthSummary | null;
  ownerOptions: TaskOwnerOption[];
}>();

const emit = defineEmits<{
  saved: [];
}>();

type EditField = 'priority' | 'startDate' | 'dueDate' | 'planDays' | 'owner';

const editingField = ref<EditField | null>(null);
const editTextValue = ref('');
const editNumberValue = ref(0);
const ownerSelectValue = ref<number | null>(null);
const editError = ref('');
const editSaving = ref(false);

const STATUS_TEXT: Record<string, string> = {
  draft: '草稿',
  todo: '未开始',
  active: '进行中',
  blocked: '阻塞',
  pending: '待验收',
  accepted: '已验收',
  rejected: '已打回',
  cancelled: '已取消',
};

const CATEGORY_TEXT: Record<string, string> = {
  A: 'A 类',
  B: 'B 类',
  C: 'C 类',
  D: 'D 类',
};

const ownerLabel = computed(() => {
  const option = props.ownerOptions.find(
    (item) => item.id === props.task.ownerId,
  );
  return (
    option?.displayName ??
    props.task.ownerName ??
    `用户 ${props.task.ownerId}`
  );
});

function statusText(status: string): string {
  return STATUS_TEXT[status] ?? status;
}

function isEditable(field: EditField): boolean {
  if (field === 'owner') {
    return props.canEditTask && props.ownerOptions.length > 0;
  }
  if (['startDate', 'dueDate', 'planDays'].includes(field)) {
    return props.canEditCycle;
  }
  if (field === 'priority') {
    return props.canEditTask;
  }
  return false;
}

function startEdit(field: EditField): void {
  if (!isEditable(field)) return;
  editingField.value = field;
  editError.value = '';
  if (field === 'owner') {
    ownerSelectValue.value = props.task.ownerId;
  } else if (field === 'planDays') {
    editNumberValue.value = Number(props.task.planDays);
  } else if (field === 'startDate') {
    editTextValue.value = props.task.startDate ?? '';
  } else if (field === 'dueDate') {
    editTextValue.value = props.task.dueDate ?? '';
  } else {
    editTextValue.value = props.task.priority;
  }
}

function cancelEdit(): void {
  editingField.value = null;
  editError.value = '';
}

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '保存失败，请稍后重试';
}

async function saveEdit(): Promise<void> {
  const field = editingField.value;
  if (!field || editSaving.value) return;

  const body: Record<string, unknown> = {};
  if (field === 'priority') {
    body.priority = editTextValue.value;
  } else if (field === 'startDate') {
    const value = editTextValue.value;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      editError.value = '请选择日期';
      return;
    }
    body.start_date = value;
  } else if (field === 'dueDate') {
    const value = editTextValue.value;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      editError.value = '请选择日期';
      return;
    }
    body.due_date = value;
  } else if (field === 'planDays') {
    const days = editNumberValue.value;
    if (!Number.isFinite(days) || days <= 0) {
      editError.value = '计划人天需大于 0';
      return;
    }
    body.plan_days = days;
  } else if (field === 'owner') {
    if (ownerSelectValue.value == null) {
      editError.value = '请选择负责人';
      return;
    }
    body.owner_id = ownerSelectValue.value;
  }

  editSaving.value = true;
  editError.value = '';
  try {
    await patch(`/tasks/${encodeURIComponent(String(props.task.id))}`, {
      body,
    });
    editingField.value = null;
    ElMessage.success('已保存');
    emit('saved');
  } catch (cause) {
    const msg = messageOf(cause);
    editError.value = msg;
    ElMessage.error(msg);
  } finally {
    editSaving.value = false;
  }
}
</script>

<template>
  <el-card class="td-props-card" shadow="never">
    <template #header>
      <div class="td-props-header">
        <span>属性</span>
        <span v-if="canEditTask || canEditCycle" class="td-props-hint">
          点击可编辑
        </span>
      </div>
    </template>

    <div class="td-prop">
      <span class="td-prop-label">状态</span>
      <span class="td-prop-value">
        <span class="td-dot" :data-status="task.status" aria-hidden="true"></span>
        {{ statusText(task.status) }}
      </span>
    </div>

    <div
      class="td-prop"
      :class="{ 'td-prop-editable': isEditable('owner') }"
      @click="isEditable('owner') && startEdit('owner')"
    >
      <span class="td-prop-label">负责人</span>
      <div v-if="editingField === 'owner'" class="td-prop-edit" @click.stop>
        <el-select
          v-model="ownerSelectValue"
          size="small"
          filterable
          placeholder="选择负责人"
          @change="saveEdit"
          @keydown.esc="cancelEdit"
        >
          <el-option
            v-for="option in ownerOptions"
            :key="option.id"
            :label="option.displayName"
            :value="option.id"
          />
        </el-select>
      </div>
      <div v-else class="td-prop-value">
        <span>{{ ownerLabel }}</span>
        <el-icon
          v-if="isEditable('owner')"
          class="td-edit-icon"
          data-test="edit-icon"
        >
          <EditPen />
        </el-icon>
      </div>
    </div>

    <div
      class="td-prop"
      :class="{ 'td-prop-editable': isEditable('priority') }"
      @click="isEditable('priority') && startEdit('priority')"
    >
      <span class="td-prop-label">优先级</span>
      <div v-if="editingField === 'priority'" class="td-prop-edit" @click.stop>
        <el-select
          v-model="editTextValue"
          size="small"
          @change="saveEdit"
          @keydown.esc="cancelEdit"
        >
          <el-option label="P0" value="P0" />
          <el-option label="P1" value="P1" />
          <el-option label="P2" value="P2" />
          <el-option label="P3" value="P3" />
        </el-select>
      </div>
      <div v-else class="td-prop-value" data-test="prop-priority">
        <span class="td-priority" :data-priority="task.priority">
          {{ task.priority }}
        </span>
        <el-icon
          v-if="isEditable('priority')"
          class="td-edit-icon"
          data-test="edit-icon"
        >
          <EditPen />
        </el-icon>
      </div>
    </div>

    <div
      class="td-prop"
      :class="{ 'td-prop-editable': isEditable('startDate') }"
      @click="isEditable('startDate') && startEdit('startDate')"
    >
      <span class="td-prop-label">起始日期</span>
      <div v-if="editingField === 'startDate'" class="td-prop-edit" @click.stop>
        <el-date-picker
          v-model="editTextValue"
          type="date"
          value-format="YYYY-MM-DD"
          placeholder="选择开始日期"
          size="small"
          @change="saveEdit"
          @keydown.esc="cancelEdit"
        />
      </div>
      <div v-else class="td-prop-value" data-test="prop-startDate">
        <span>{{ task.startDate || '—' }}</span>
        <el-icon
          v-if="isEditable('startDate')"
          class="td-edit-icon"
          data-test="edit-icon"
        >
          <EditPen />
        </el-icon>
      </div>
    </div>

    <div
      class="td-prop"
      :class="{ 'td-prop-editable': isEditable('dueDate') }"
      @click="isEditable('dueDate') && startEdit('dueDate')"
    >
      <span class="td-prop-label">截止日期</span>
      <div v-if="editingField === 'dueDate'" class="td-prop-edit" @click.stop>
        <el-date-picker
          v-model="editTextValue"
          type="date"
          value-format="YYYY-MM-DD"
          placeholder="选择截止日期"
          size="small"
          @change="saveEdit"
          @keydown.esc="cancelEdit"
        />
      </div>
      <div v-else class="td-prop-value" data-test="prop-dueDate">
        <span>{{ task.dueDate || '—' }}</span>
        <el-icon
          v-if="isEditable('dueDate')"
          class="td-edit-icon"
          data-test="edit-icon"
        >
          <EditPen />
        </el-icon>
      </div>
    </div>

    <div
      class="td-prop"
      :class="{ 'td-prop-editable': isEditable('planDays') }"
      @click="isEditable('planDays') && startEdit('planDays')"
    >
      <span class="td-prop-label">计划人天</span>
      <div v-if="editingField === 'planDays'" class="td-prop-edit" @click.stop>
        <el-input-number
          v-model="editNumberValue"
          size="small"
          :min="0.5"
          :step="0.5"
          :precision="1"
          @change="saveEdit"
          @keydown.esc="cancelEdit"
        />
      </div>
      <div v-else class="td-prop-value" data-test="prop-planDays">
        <span>{{ Number(task.planDays) }} 人天</span>
        <el-icon
          v-if="isEditable('planDays')"
          class="td-edit-icon"
          data-test="edit-icon"
        >
          <EditPen />
        </el-icon>
      </div>
    </div>

    <div class="td-prop">
      <span class="td-prop-label">类别</span>
      <span class="td-prop-value">
        {{ CATEGORY_TEXT[task.category] ?? task.category }}
      </span>
    </div>

    <div class="td-prop">
      <span class="td-prop-label">工作类型</span>
      <span class="td-prop-value">{{ extra.workTypeName || '—' }}</span>
    </div>

    <div class="td-prop">
      <span class="td-prop-label">固定积分</span>
      <span class="td-prop-value">{{ task.fixedPoints }}</span>
    </div>

    <div class="td-prop">
      <span class="td-prop-label">进度</span>
      <span class="td-prop-value td-progress">
        <span class="td-progress-track">
          <span
            class="td-progress-bar"
            :style="{ width: Math.min(100, Math.max(0, task.progress)) + '%' }"
          ></span>
        </span>
        {{ task.progress }}%
      </span>
    </div>

    <div v-if="crossMonth" class="td-prop">
      <span class="td-prop-label">跨月</span>
      <span class="td-prop-value">预支 {{ crossMonth.prepaid }} 分</span>
    </div>

    <p v-if="editError" class="td-edit-error" role="alert">{{ editError }}</p>
    <el-button
      v-if="editingField"
      size="small"
      class="td-cancel-edit"
      text
      @click="cancelEdit"
    >
      取消修改
    </el-button>
  </el-card>
</template>

<style scoped>
.td-props-card {
  border: 1px solid var(--border);
  border-radius: var(--r-lg);
  background: var(--surface);
  box-shadow: none;
  --el-card-padding: 10px 12px;
}

.td-props-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
  font-weight: 600;
}

.td-props-hint {
  font-size: 11px;
  font-weight: 400;
  color: var(--muted);
}

.td-prop {
  display: grid;
  grid-template-columns: 72px minmax(0, 1fr);
  align-items: center;
  min-height: 34px;
  border-bottom: 1px solid var(--border-soft);
  font-size: 12px;
}

.td-prop:last-of-type {
  border-bottom: none;
}

.td-prop-editable {
  cursor: pointer;
}

.td-prop-editable:hover .td-prop-value {
  background: var(--surface-2);
}

.td-prop-label {
  color: var(--muted);
}

.td-prop-value {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  padding: 4px 6px;
  border-radius: var(--r-sm);
  color: var(--text, var(--fg));
  text-align: left;
}

.td-prop-edit {
  min-width: 0;
}

.td-edit-icon {
  font-size: 13px;
  color: var(--muted);
}

.td-priority {
  font-weight: 600;
}

.td-priority[data-priority='P0'],
.td-priority[data-priority='P1'] {
  color: var(--state-danger);
}

.td-dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  border: 1.5px solid var(--muted);
  background: transparent;
}

.td-dot[data-status='active'] {
  border-color: var(--state-success);
  background: var(--state-success);
}

.td-dot[data-status='blocked'] {
  border-color: var(--state-danger);
  background: var(--state-danger);
}

.td-dot[data-status='pending'] {
  border-color: var(--state-warn);
  background: var(--state-warn);
}

.td-dot[data-status='accepted'] {
  border-color: var(--state-success);
  background: var(--state-success);
}

.td-dot[data-status='rejected'] {
  border-color: var(--state-danger);
}

.td-dot[data-status='todo'] {
  border-color: var(--accent);
}

.td-progress {
  gap: 8px;
}

.td-progress-track {
  display: inline-block;
  width: 80px;
  height: 4px;
  border-radius: 999px;
  background: var(--surface-2);
  overflow: hidden;
}

.td-progress-bar {
  display: block;
  height: 100%;
  background: var(--accent);
}

.td-edit-error {
  margin: 8px 0 0;
  padding: 7px 10px;
  border: 1px solid var(--danger-border);
  border-radius: var(--r-md);
  background: var(--danger-soft);
  color: var(--state-danger);
  font-size: 11px;
}

.td-cancel-edit {
  margin-top: 6px;
  padding: 0;
  color: var(--muted);
  font-size: 11px;
}
</style>

<<<END>>>

<<<FILE path="apps/web/src/components/tasks/TaskDetailProps.spec.ts">>>
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import ElementPlus, { ElMessage } from 'element-plus';
import TaskDetailProps from './TaskDetailProps.vue';
import type { TaskDetail, TaskOwnerOption } from '../../api/tasks';
import { patch } from '../../api/client';

vi.mock('element-plus', async (importOriginal) => {
  const actual = await importOriginal<typeof import('element-plus')>();
  return {
    ...actual,
    ElMessage: {
      ...actual.ElMessage,
      success: vi.fn(),
      error: vi.fn(),
    },
  };
});

vi.mock('../../api/client', () => ({
  ApiError: class ApiError extends Error {
    code: string;
    status: number;
    details?: Record<string, unknown>;
    requestId?: string;
    constructor(params: {
      code: string;
      message: string;
      status: number;
      details?: Record<string, unknown>;
      requestId?: string;
    }) {
      super(params.message);
      this.name = 'ApiError';
      this.code = params.code;
      this.status = params.status;
      this.details = params.details;
      this.requestId = params.requestId;
    }
  },
  get: vi.fn(),
  patch: vi.fn(),
}));

const successSpy = vi.mocked(ElMessage.success);

function makeTask(overrides: Partial<TaskDetail> = {}): TaskDetail {
  return {
    id: 9,
    taskNo: 'T-009',
    title: '测试任务',
    status: 'draft',
    priority: 'P2',
    dueDate: '2026-12-20',
    progress: 0,
    category: 'A',
    planDays: 2,
    ownerName: '负责人',
    periodMonth: '2026-12',
    ownerId: 1,
    startDate: '2026-12-01',
    fixedPoints: 10,
    isCrossMonth: false,
    ...overrides,
  };
}

function makeOwnerOptions(): TaskOwnerOption[] {
  return [{ id: 1, displayName: '负责人', orgUnitName: null, roles: [] }];
}

const mountedWrappers: ReturnType<typeof mount>[] = [];

function mountProps(
  task: TaskDetail,
  props: { canEditTask: boolean; canEditCycle: boolean } = {
    canEditTask: false,
    canEditCycle: false,
  },
) {
  const wrapper = mount(TaskDetailProps, {
    attachTo: document.body,
    global: {
      plugins: [ElementPlus],
      stubs: {
        Teleport: true,
      },
    },
    props: {
      task,
      extra: { workTypeName: '', createdBy: null },
      canEditTask: props.canEditTask,
      canEditCycle: props.canEditCycle,
      crossMonth: null,
      ownerOptions: makeOwnerOptions(),
    },
  });
  mountedWrappers.push(wrapper);
  return wrapper;
}

beforeEach(() => {
  vi.clearAllMocks();
  successSpy.mockClear();
  vi.mocked(patch).mockResolvedValue({});
});

afterEach(() => {
  for (const wrapper of mountedWrappers.splice(0)) {
    wrapper.unmount();
  }
  document.body.innerHTML = '';
});

describe('TaskDetailProps', () => {
  it('渲染属性值', async () => {
    const wrapper = mountProps(makeTask({ priority: 'P1', planDays: 3 }), {
      canEditTask: false,
      canEditCycle: false,
    });
    await flushPromises();

    expect(wrapper.text()).toContain('P1');
    expect(wrapper.text()).toContain('3 人天');
  });

  it('草稿任务编辑计划人天调用 PATCH', async () => {
    const wrapper = mountProps(
      makeTask({ status: 'draft', planDays: 2 }),
      {
        canEditTask: true,
        canEditCycle: true,
      },
    );
    await flushPromises();

    const row = wrapper.find('[data-test="prop-planDays"]');
    expect(row.exists()).toBe(true);
    await row.trigger('click');
    await flushPromises();

    const input = wrapper.findComponent({ name: 'ElInputNumber' });
    expect(input.exists()).toBe(true);
    input.vm.$emit('update:modelValue', 3);
    input.vm.$emit('change', 3);
    await flushPromises();

    expect(vi.mocked(patch)).toHaveBeenCalledWith('/tasks/9', {
      body: { plan_days: 3 },
    });
    expect(successSpy).toHaveBeenCalledWith('已保存');
  });

  it('进行中任务不渲染编辑图标', async () => {
    const wrapper = mountProps(makeTask({ status: 'active' }), {
      canEditTask: false,
      canEditCycle: false,
    });
    await flushPromises();

    expect(wrapper.find('[data-test="edit-icon"]').exists()).toBe(false);
    expect(wrapper.findComponent({ name: 'ElSelect' }).exists()).toBe(false);
  });
});
<<<END>>>