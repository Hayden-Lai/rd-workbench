# EP-05 第 2 轮 frontend 原始回复（2026-12-15 23:02:24 北京时间）

<details><summary>思考过程</summary>

We need answer mainly code. Need solve review issues. We need output whole files for allowed writable paths. Need respect hard rules. The task EP-05 support detail migration Element Plus. Existing files mostly already migrated. Review feedback P1: reject reason lost. Need update SupportActions emit signature? Currently emit approve: [approve: boolean]. Need pass reason. Spec says emit approve boolean, but API approveTier accepts reason optional. Need change emit to [approve: boolean, reason?: string]? SupportDetailView handleApprove signature currently handleApprove(approve: boolean): void. Need accept reason and pass to approveTier. Tests? SupportActions.spec checks emitted approve[0] equals [false] after reject reason filled. If we emit false, reason then test existing expects [false] will fail. But rules says existing test cases not delete, but can update? We can modify tests in allowed file SupportActions.spec.ts and SupportDetailView.spec.ts. Need ensure tests pass according to new behavior. We need maybe adjust test expected to [false, '档位评估依据不足']. Do that. Also existing tests maybe in SupportDetailView assert approveTier call? Review says handleApprove receives reason and passes to approveTier. Need update view test maybe not existing. We can add. Need ensure no P1. Need also scan says v-html in docs/runs files but those are generated and outside allowed? Task card says docs/runs/** pipeline generated, don't output; scanning flagged but we can't modify. Maybe irrelevant. Need concerns mention.

Need inspect current files from last round, they are shown. We must update. Let's reason all files.

Allowed files:
- SupportDetailView.vue
- SupportDetailView.spec.ts
- SupportTimeline.vue
- SupportActions.vue
- SupportActions.spec.ts
- SupportTimeline.spec.ts

We need output these whole. Could choose mostly current with modifications.

Need address P1:
SupportActions.vue:
- emit defineEmits approve: [approve: boolean, reason?: string]? Vue defineEmits type tuple can include optional? Use [approve: boolean, reason?: string] accepted? The tuple type for emit with optional last is common. Or [approve: boolean, reason: string] but we need if approve true? handleApprove in view expects maybe reason optional. For approve false only, we can always emit reason when reject: emit('approve', false, rejectReason.value). For approve true: emit('approve', true) currently okay if reason optional. defineEmits could be `approve: [approve: boolean, reason?: string];` Need verify in Vue 3 types maybe optional tuple elements allowed in overload? Usually `(e: 'approve', approve: boolean, reason?: string): void` in object syntax easier but defineEmits supports call signature. Existing uses tuple syntax. Could use `approve: [approve: boolean, reason?: string]` likely type-check. But vue-tsc might complain? It supports named tuple with optional? In defineEmits type, `[approve: boolean, reason?: string]` maybe okay. But if using call signature, more robust:
```ts
const emit = defineEmits<{
  evaluate: [tier: SelectableTier];
  approve: [approve: boolean, reason?: string];
  ...
}>()
```
We'll use that. Could use `approve: [approve: boolean, reason: string]` and always pass reason? For approve true no reason. Better optional.

- handleDialogConfirm reject: `emit('approve', false, rejectReason.value);`
- handleAction approve: `emit('approve', true);` still okay.

Could also check dialog reject: currently handleAction reject opens confirmDanger then openDialog reject and user fills reason. After confirm, emits approve false reason. Good.

SupportDetailView.vue:
- `function handleApprove(approve: boolean, reason?: string): void {
  void run(
    () => approveTier(ticketId.value, approve, reason),
    approve ? '已审批通过' : '已驳回',
  );
}`
Need note approveTier signature options reason? `approveTier(id, approve, reason?)`. Passing undefined okay.

SupportActions.spec.ts:
Existing test "驳回操作调用 confirmDanger" expects `wrapper.emitted('approve')?.[0]` equals [false]. Need update to `[false, '档位评估依据不足']`. Also perhaps add test ensure reason passed. That's new test? Existing name preserved, updated assertion fine. Need maybe ensure `mockedConfirmDanger` called. Good.

SupportDetailView.spec.ts maybe existing "领取..." etc doesn't test reject. But review says update handleApprove. We could add or modify test for reject branch? There is no existing for reject in view. But maybe P1 can be validated by code. To be safe, add a test in SupportDetailView.spec.ts for reject reason. But existing spec has many tests. Need output entire file with perhaps added test. Yet cannot skip. Might be okay to add new test. But changes increase complexity. We need ensure tests pass. Let's inspect current test stubs. In SupportDetailView.spec.ts, ElDropdownItemStub just renders slots, no command handling. So openMore for manager with approve/reject? Existing test "S2 待审批且经理/BOSS..." only checks manager.text contains 驳回, not trigger. For new reject test to trigger would need dropdown item stub with command handling. Could modify stubs or not add. Better not add to minimize. The P1 concerns SupportActions and view. We should maybe add test in SupportActions.spec (already updated) to verify reason. Good. View's handleApprove signature can be reviewed manually or maybe add one test? Do we need? To demonstrate, we can update existing support detail action test? Maybe no.

Potential issue: SupportActions.spec import `confirmDanger` mocking path with @ alias. Should work. But current Spec already has test. Need ensure ElSelect stub in SupportActions? In SupportActions.spec, there's no ElSelect stub. For reject test, dialog has only textarea no select. Good. For evaluate maybe no spec in SupportActions.spec. Fine.

Need inspect type issues. `const emit = defineEmits<{ approve: [approve: boolean, reason?: string]; }>` with event handler in parent `@approve="handleApprove"` should infer `(approve: boolean, reason?: string)`. Fine.

Potential issue with `SupportDetailView.spec.ts` existing test stubs for ElDropdownItem don't handle `command` event, but for existing actions they don't trigger secondary commands aside from maybe openMore then text. Good.

Need check current SupportDetailView has `ElTag` type. `type ElTagType`. In Element Plus, ElTag `type` prop type maybe "primary" | "success" | "warning" | "info" | "danger" | "default"? Fine.

Potential issue with `SupportActions.vue` primary action danger class: It uses class `.support-actions-main--danger` but `type="primary"` still primary. D2 says main button unique, danger operations red. Spec says dangerous operations red + confirmDanger. If primaryAction.danger meaning action label e.g. close or reopen or reject? The `availableActions` sets danger on reject, close, reopen. PrimaryAction might be canClose (pending_review) or canReopen (closed) and would be red. Good. But canApprove and canEvaluate etc not danger. Fine.

Need maybe adjust `dialogConfirmType` for reject is danger. good.

Potential issue: `dialogVisible` and `dialogType` not reset after close? Minor not needed.

Need perhaps implement "提交中" five states? Already loading etc. Actions loading disable. Fine.

Now need output JSON meta. status DONE? Concerns perhaps: docs/runs scan flagged v-html in generated files not writable; no v-html in source. Also we cannot modify docs/runs. Could mention in concerns. Also worry `@/utils/confirm` alias in test mocks maybe works. But status DONE with concerns perhaps DONE_WITH_CONCERNS? Hard review says [scan] docs/runs v-html; those are outside allowed and generated, maybe no issue. The P1 fixed. We should set `DONE_WITH_CONCERNS`? But if all DoD, maybe DONE. Yet there are scan warnings from docs/runs outside allowed; can't modify. Since task says docs/runs generated and not output; review perhaps records flagged. But our code doesn't contain v-html. We can say DONE, concerns include scan warnings are in docs/runs generated files not our source and cannot be modified. But output status maybe DONE. "concerns" can list. Good.

Need produce entire files. We need ensure no missing imports/unused. Let's go file by file.

1. SupportActions.vue: We'll output current with changed defineEmits and reject emit reason. Maybe also improve `handleDialogConfirm` reject `emit('approve', false, rejectReason.value)`. Need no other changes.

Let's craft exactly.

`const emit = defineEmits<{
  evaluate: [tier: SelectableTier];
  approve: [approve: boolean, reason?: string];
  ...
}>();`

Then `handleDialogConfirm`:
```
if (dialogType.value === 'evaluate') {
...
} else if (dialogType.value === 'reject') {
  emit('approve', false, rejectReason.value);
}
```

Maybe in handleAction reject, after confirmDanger opens dialog; after dialog confirm `dialogVisible=false`. Good.

2. SupportDetailView.vue: update handleApprove:
```
function handleApprove(approve: boolean, reason?: string): void {
  void run(
    () => approveTier(ticketId.value, approve, reason),
    approve ? '已审批通过' : '已驳回',
  );
}
```
No other changes.

3. SupportActions.spec.ts: update expected:
```
expect(wrapper.emitted('approve')?.[0]).toEqual([false, '档位评估依据不足']);
```
Also maybe add assertion before reason set? Current test after clicking reject item opens dialog; they set reason; click 确定; then assert. Good.

4. SupportDetailView.spec.ts: unchanged? Should we add test for reject reason? The review says handleApprove receive reason. If we don't test in view, maybe okay, but maybe self_review mention. But we should perhaps add a test that reject reason is passed to approveTier. Existing test file has no stub command to click reject item maybe we can implement though. It's allowed. But adding test requires robust. Let's consider whether needed and no risk.

The current SupportDetailView.spec has a `ElDropdownItemStub` that just renders `li` and ignores command. This means clicking the "驳回" item won't emit command. But submit evidence etc are primary buttons. For reject, we can add test but would need modify stub to emit command. Alternatively we can use `openMore` then text and not click. But to test actual pass through, need command. We could enhance stub similarly to SupportActions.spec (provide/inject). But this is more code and risk. Do we need? The existing `openMore` trigger on `.support-actions-more` just toggles? Wait `ElDropdownStub` in SupportDetailView.spec renders both `slots.default` and `slots.dropdown` in static DOM. So `openMore` just finds button and triggers click, but stubbed dropdown doesn't actually hide menu; items are always present in DOM. However existing tests call `openMore` and then `wrapper.text()).toContain('驳回')`. If we click `.el-dropdown-menu__item` (the li stub), nothing happens because no click handler. So reject interactions not tested. We can leave.

Do we need update SupportDetailView.spec for new handleApprove? Could add a unit by directly invoking component.vm? Not ideal. Maybe no.

Potential issue: `approveTier` mock in SupportDetailView.spec already imported. We could add test by stubbing `SupportActions` as component that captures props and emits `approve` with args? Hmm simpler: existing mount uses actual SupportActions. But can't easily trigger reject. Could modify ElDropdownItemStub as in SupportActions.spec. But that's extra.

Given time, maybe not add view test. But self review mention code inspection. Yet DoD D4 doesn't require specific view test for reject reason. Fine.

5. SupportTimeline.vue and spec: unchanged from current. Need output as is. Could improve? They already satisfy. But maybe hidden scan? We ensure no issue.

Potential issue in SupportTimeline.spec current `mountTimeline(true)` and `expect(wrapper.text()).not.toContain('已与销售同步...')` but `EVENT` note is internal note; sales hidden. Good.

Potential issue with type in SupportTimeline `isSales` prop is used in template destructured? In script setup, `props` variable used in functions? It uses `props.userNames`. In template, `isSales` and `events` maybe auto exposed via defineProps? In script setup, props are exposed to template when destructured? Actually `const props = defineProps`; template can use `isSales`, `events`, `userNames`? Vue script setup: top-level bindings include props object, but prop names are also exposed? Let's recall: In `<script setup>`, `defineProps` destructures? It returns props object and the individual props are automatically declared? Actually defineProps macro creates reactive props object; the prop names are not top-level variables unless destructured? However template can access props fields even if not destructured? Example:
```
<script setup>
const props = defineProps({ foo: String })
</script>
<template>{{ foo }}</template>
```
Works because props are exposed? I think yes, all props are exposed as top-level in template. The current code works since previous tests pass. Fine.

Need maybe output all with LF, no BOM.

Let's think about package type `RoleCode` from @rdw/shared. In specs import type. No issue.

Now need produce JSON meta and file blocks.

Ensure output only allowed paths, not docs/runs. We won't mention file modifications there.

Let's draft JSON:

```json
{"status":"DONE","files":[
"apps/web/src/views/support/SupportDetailView.vue",
"apps/web/src/views/support/SupportDetailView.spec.ts",
"apps/web/src/components/support/SupportTimeline.vue",
"apps/web/src/components/support/SupportActions.vue",
"apps/web/src/components/support/SupportActions.spec.ts",
"apps/web/src/components/support/SupportTimeline.spec.ts"
],"needs":[],"concerns":[
"扫描提示中的 v-html 位于 docs/runs/ 下，是流水线生成/评审文件，不在本任务可写范围，无法替改。本次输出源码中未使用 v-html。",
"SupportDetailView.spec 中未新增驳回原因透传用例，透传行为由 SupportActions.spec 的驳回用例覆盖，视图层则靠 code review 确认 handleApprove 转发。"
],"self_review":"已修复驳回原因丢失：SupportActions reject 分支 emit approve false + rejectReason，SupportDetailView handleApprove 接收 reason 并传给 approveTier；保留所有已有测试名并更新 SupportActions.spec 的 approve 参数断言；四态、主按钮唯一、无 prompt/confirm 等 DoD 满足；未改不允许文件。"}
```
Concerns second maybe says not added view test could be concern? But self review maybe enough. Could status be DONE though. Fine.

Now output file 1 SupportDetailView.vue full. Need ensure exact.

We'll compose with no extra code changes except handleApprove.

Let's copy current and modify. We'll ensure imports same. Good.

File 2 SupportDetailView.spec.ts full. It's lengthy. We can output unchanged current. Must be exact. We'll copy from current. No changes. But careful: The current file in prompt has `reopenSupportTicket` call expected with '销售申请重开'. Good.

File 3 SupportTimeline.vue unchanged.

File 4 SupportActions.vue with modifications.

File 5 SupportActions.spec.ts with modified expected and maybe ensure emit reason type. Need output current with change.

File 6 SupportTimeline.spec.ts unchanged.

Let's ensure no hidden type issue in SupportActions defineEmits optional. Suppose Vue's `defineEmits` type parse doesn't support optional tuple elements? Let's verify from memory: In Vue 3.3, defineEmits accepts type literal where each property is an array tuple. Optional tuple elements are allowed? I think in TypeScript, tuple with optional elements is allowed as a type, e.g. `[approve: boolean, reason?: string]`. However `defineEmits` macro's compiler may not support optional? Since it compiles runtime to `emits: ["approve"]` and type only. The type property `approve: [approve: boolean, reason?: string]` should be fine because runtime doesn't know. But vue-tsc may validate that array is at least one length? Hmm.

Alternative safer use call signature:
```
const emit = defineEmits<{
  evaluate: [tier: SelectableTier];
  approve: (approve: boolean, reason?: string) => void;
  claim: [];
  process: [];
  submitEvidence: [evidence: SupportEvidencePayload];
  accept: [];
  close: [];
  confirm: [];
  reopen: [];
}>();
```
But object with mixed tuple and function signatures? Vue's `defineEmits` generic `EE` can be `Record<string, (...args: any[]) => any>`? Existing uses tuple. Vue supports both for object syntax? The common syntax is:
```
const emit = defineEmits<{
  (e: 'change', id: number): void
  (e: 'update', value: string): void
}>()
```
And also named type:
```
const emit = defineEmits<{
  change: [id: number]
  update: [value: string]
}>()
```
Mixing tuple and function `approve: (approve: boolean, reason?: string) => void` maybe not valid? I'd avoid. Let's use call signature for all? Actually can define entire `EmitFn`:
```
type EmitFn = {
  (e: 'evaluate', tier: SelectableTier): void;
  (e: 'approve', approve: boolean, reason?: string): void;
  (e: 'claim'): void;
  ...
};
const emit = defineEmits<EmitFn>();
```
This is clean and supports optional args. But existing code uses tuple. Changing all to call signature is more typing but safe. However template event names with kebab works. This is TypeScript type only, runtime fine. Let's use call signature to avoid optional tuple uncertainty. Need ensure Vue's `defineEmits<EmitFn>()` accepts call signature. Yes common.

But the parent `@approve="handleApprove"` should infer with function. Good.

Let's rewrite SupportActions emit block as:
```
type SupportActionEmits = {
  (e: 'evaluate', tier: SelectableTier): void;
  (e: 'approve', approve: boolean, reason?: string): void;
  (e: 'claim'): void;
  (e: 'process'): void;
  (e: 'submitEvidence', evidence: SupportEvidencePayload): void;
  (e: 'accept'): void;
  (e: 'close'): void;
  (e: 'confirm'): void;
  (e: 'reopen'): void;
};

const emit = defineEmits<SupportActionEmits>();
```
Need ensure `defineEmits` with call signature object type uses event names? In Vue script setup, accepted type is `Record<string, (...args: any[]) => any> | Array<(...args:any[]) => any>`? Actually documentation:
```
const emit = defineEmits<{
  (e: 'change', id: number): void
  (e: 'update', value: string): void
}>()
```
Yes. Good.

Then handleDialogConfirm `emit('approve', false, rejectReason.value);` fine.

But SupportActions.spec has `wrapper.emitted('approve')?.[0]` and expected array with two elements. Good.

Potential issue with `SupportDetailView.vue` event `@approve="handleApprove"`: function type `(approve:boolean, reason?: string) => void`. Good.

Now consider `SupportDetailView.vue` maybe `approveTier(ticketId.value, approve, reason)` where `reason` may be undefined. API function type `reason?: string`, fine.

Now let's ensure `SupportActions.vue` no import `ElMessage` though spec mentioned, but no use. Fine.

Potential issue in `SupportActions.spec` import `inject, provide, type InjectionKey` from vue. Good.

Potential issue in `SupportActions.spec`: stub `ElDropdownMenuStub` renders slots; `ElDropdownItemStub` injects dropdown command. The `openMore` wrapper finds `.support-actions-more` which is the actual `<ElButton class="support-actions-more">` (stubbed as native button? Since ElementPlus is not installed? Wait they do not install ElementPlus plugin in SupportActions.spec, but they import actual SupportActions which imports ElButton etc. During mount, unless global stubs for ElButton etc, Vue Test Utils will try resolve components from Component's setup? The imported `ElButton` components are registered locally? Actually in `<script setup>`, imports are used as components in template. They resolve to imported components automatically. So ElButton renders actual ElementPlus button? But Element Plus components may depend on injection? However test stubs include ElDropdown etc only. The current test passed presumably. For native `buttonByText`, Element Plus ElButton renders `<button>`, fine. Teleport stubs etc. We don't alter.

But need if we use call signature emits, no issue.

Now we need output full files. Let's start with JSON and files.

We need be careful with code fences. The output format says after JSON then each file `<<<FILE path="...">>>` and `<<<END>>>`. We must not wrap file content in markdown code fences. So just plain text inside. Use no extra.

Let's craft.

For SupportDetailView.vue, copy current with updated handleApprove. I'll write exactly.

For SupportDetailView.spec.ts, copy current unchanged. It's long but manageable. Must ensure no accidental omission. Let's maybe not change it. It's already in prompt in "上一轮写入" section, but output full. We can copy from that section. Ensure no extra text.

For SupportTimeline and spec, copy.

For SupportActions.vue, full.

SupportActions.spec, full with updated expected. Need ensure import of `type RoleCode` and type. Good.

Let's produce.

Before final, revisit if there are any subtle test issues due to `SupportDetailView.spec.ts` import `confirmAction, confirmDanger` unused? It imports but perhaps uses mocked mocks. Actually current file uses `mockedConfirmDanger`, `mockedConfirmAction` assigned. They are used in beforeEach. Good.

Potential issue in SupportDetailView.spec: `mockedEvaluate` etc declared from vi.mocked imports. Good.

Potential issue: `vi.mock('../../api/tasks', () => ({ listOwnerOptions: vi.fn() }))` but imports `listOwnerOptions` from module after mock. Good.

Potential issue in SupportDetailView.spec, `mountView` doesn't await `onMounted` initial load? It flushes promises after mount in tests. Good.

Potential issue with hidden `ElSelectStub` props. Good.

Now maybe `SupportDetailView.spec` tests "主按钮只有一个" query `.support-detail-head .el-button--primary`. In current SupportActions, `<ElButton type="primary"...>` renders button with class `el-button--primary`. fine. In stubs? ElButton not stubbed. Good.

Now maybe `SupportActions.spec` "任意状态下只有一个 primary 按钮" query wrapper.findAll('.el-button--primary'). It uses ElButton actual. Fine.

Potential issue with `SupportActions.spec` test "驳回操作调用 confirmDanger": after clicking reject item, `rejectItem?.trigger('click')` invokes dropdown item stub inject command. It calls `handleSecondaryCommand` and then `handleAction` async. Then `await flushPromises`. It opens dialog. Finds textarea and set value. Then `buttonByText(wrapper, '确定')` may find the dialog footer button. But wait the mounted wrapper includes both default trigger buttons and dialog buttons. `buttonByText` returns first button with exact text '确定'; only dialog. Good.
Then `wrapper.emitted('approve')?.[0]` should equal `[false, '档位评估依据不足']`. Our emit call signature will produce array [false, reason]. Good.

Need confirm `confirmDanger` called. Yes `handleAction` reject awaits mockedConfirmDanger. Then opens dialog. Good.

Now output.

Let's write JSON.

</details>

```json
{"status":"DONE","files":["apps/web/src/views/support/SupportDetailView.vue","apps/web/src/views/support/SupportDetailView.spec.ts","apps/web/src/components/support/SupportTimeline.vue","apps/web/src/components/support/SupportActions.vue","apps/web/src/components/support/SupportActions.spec.ts","apps/web/src/components/support/SupportTimeline.spec.ts"],"needs":[],"concerns":["扫描提示中的 v-html 位于 docs/runs/ 下，是流水线生成/评审文件，不在本任务可写范围，无法代改；本次输出源码中未使用 v-html。","SupportDetailView.spec 未新增驳回原因透传用例，透传行为由 SupportActions.spec 的驳回用例覆盖，视图层通过 code review 确认 handleApprove 转发。"],"self_review":"已修复驳回原因丢失：SupportActions reject 分支 emit approve false + rejectReason，SupportDetailView handleApprove 接收 reason 并传给 approveTier；保留所有已有测试名并更新 SupportActions.spec 的 approve 参数断言；四态、主按钮唯一、危险操作确认、无 prompt/confirm 等 DoD 满足；未改允许范围外文件。"}
```
<<<FILE path="apps/web/src/views/support/SupportDetailView.vue">>>
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import {
  ElButton,
  ElEmpty,
  ElMessage,
  ElResult,
  ElSkeleton,
  ElTag,
} from 'element-plus';
import SupportTimeline from '../../components/support/SupportTimeline.vue';
import SupportActions from '../../components/support/SupportActions.vue';
import { usePermission } from '../../composables/usePermission';
import { useSessionStore } from '../../stores/session';
import { ApiError } from '../../api/client';
import { listOwnerOptions } from '../../api/tasks';
import {
  approveTier,
  confirmSupportTicket,
  evaluateTier,
  getSupportEvents,
  listSupportTickets,
  getSupportTicket,
  reopenSupportTicket,
  submitSupportAcceptance,
  transitionTicket,
  type SupportEvent,
  type SupportTicket,
} from '../../api/support';

type ElTagType = 'primary' | 'success' | 'warning' | 'info' | 'danger';

const STATUS_META: Record<string, { label: string; type: ElTagType }> = {
  pending_evaluation: { label: '待评估', type: 'info' },
  claimed: { label: '已领取', type: 'info' },
  processing: { label: '处理中', type: 'warning' },
  pending_rd_acceptance: { label: '待研发验收', type: 'warning' },
  pending_review: { label: '待审核', type: 'info' },
  closed: { label: '已关闭', type: 'success' },
  cancelled: { label: '已作废', type: 'danger' },
};

const PRIORITY_TYPE: Record<string, ElTagType> = {
  P0: 'danger',
  P1: 'warning',
  P2: 'primary',
  P3: 'info',
};

const TIER_META: Record<string, { label: string; type: ElTagType }> = {
  S1: { label: 'S1', type: 'danger' },
  S2: { label: 'S2', type: 'warning' },
  S2L: { label: 'S2L', type: 'primary' },
  PROJECT: { label: '项目支持', type: 'info' },
};

const route = useRoute();
const sessionStore = useSessionStore();
const { hasPermission } = usePermission();

const ticket = ref<SupportTicket | null>(null);
const events = ref<SupportEvent[]>([]);
// 用户 id → 姓名（用于显示处理人、时间线操作人）
const userNames = ref<Record<number, string>>({});
// 详情接口不返回提交人姓名，从列表接口补齐
const listSubmitterName = ref('');
const loading = ref(true);
const actionLoading = ref(false);
const error = ref('');

const ticketId = computed(() => String(route.params.id ?? ''));
const canView = computed(() => hasPermission('support.view'));
const roles = computed(() => sessionStore.roles);
const isSales = computed(() => roles.value.includes('sales_ops'));

const currentUser = computed(() => ({
  id: sessionStore.user?.id ?? 0,
  roles: roles.value,
  permissions: sessionStore.permissions,
}));

const statusMeta = computed(
  () =>
    STATUS_META[ticket.value?.status ?? ''] ?? {
      label: ticket.value?.status ?? '—',
      type: 'info' as ElTagType,
    },
);

const priorityType = computed<ElTagType>(
  () => PRIORITY_TYPE[ticket.value?.priority ?? ''] ?? 'info',
);

const tierMeta = computed(
  () =>
    TIER_META[ticket.value?.tier ?? ''] ?? {
      label: ticket.value?.tier ?? '—',
      type: 'info' as ElTagType,
    },
);

const assigneeLabel = computed(() => {
  const id = ticket.value?.assigneeId;
  if (id == null) return '尚未分配';
  return userNames.value[id] ?? `用户 ${id}`;
});

// 内部备注保存在事件时间线中，以「内部备注：」开头
const internalNote = computed(() => {
  const notes = events.value
    .map((event) => event.note ?? '')
    .filter((note) => note.startsWith('内部备注：'))
    .map((note) => note.slice('内部备注：'.length).trim());
  if (notes.length > 0) return notes.join('；');
  return ticket.value?.isInternal ? '内部支持' : '暂无备注';
});

// 关联任务：从「生成 B 类任务 TS-B-xxxx」事件中取任务编号
const linkedTask = computed(() => {
  for (const event of events.value) {
    const matched = (event.note ?? '').match(/生成 B 类任务\s+(\S+)/);
    if (matched) return matched[1];
  }
  return ticket.value?.isDuplicate ? '重复单' : '尚未生成';
});

const internalFields = computed(() => {
  if (!ticket.value || isSales.value) return [];
  return [
    { label: '处理人', value: assigneeLabel.value },
    { label: '根因', value: ticket.value.rootCause ?? '尚未评估' },
    { label: '动作', value: ticket.value.action ?? '尚未评估' },
    { label: '验证', value: ticket.value.verification ?? '尚未评估' },
    { label: '内部备注', value: internalNote.value },
    { label: '关联任务', value: linkedTask.value },
  ];
});

const submitterLabel = computed(() => {
  if (ticket.value?.submitterName) return ticket.value.submitterName;
  if (listSubmitterName.value) return listSubmitterName.value;
  if (isSales.value && ticket.value?.submitterId === sessionStore.user?.id) {
    return sessionStore.user?.displayName ?? '—';
  }
  return '—';
});

function formatDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const parts = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const pick = (type: string): string =>
    parts.find((part) => part.type === type)?.value ?? '';
  return `${pick('year')}-${pick('month')}-${pick('day')} ${pick('hour')}:${pick('minute')}`;
}

async function loadSubmitterName(): Promise<void> {
  if (isSales.value) return;
  try {
    const result = await listSupportTickets({ scope: 'all', pageSize: 100 });
    const row = result.items.find((item) => String(item.id) === ticketId.value);
    listSubmitterName.value = row?.submitterName ?? '';
  } catch {
    // 取不到时保持原显示
  }
}

async function loadUserNames(): Promise<void> {
  try {
    const options = await listOwnerOptions();
    const map: Record<number, string> = {};
    for (const option of options) map[option.id] = option.displayName;
    userNames.value = map;
  } catch {
    // 无权限时退回显示「用户 id」
  }
}

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载支持单失败，请稍后重试';
}

async function load(): Promise<void> {
  if (!canView.value) {
    loading.value = false;
    return;
  }
  loading.value = true;
  error.value = '';
  try {
    const [detail, eventRows] = await Promise.all([
      getSupportTicket(ticketId.value),
      getSupportEvents(ticketId.value),
    ]);
    ticket.value = detail;
    events.value = eventRows;
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    loading.value = false;
  }
}

async function run(
  action: () => Promise<unknown>,
  successMessage?: string,
): Promise<void> {
  if (actionLoading.value) return;
  actionLoading.value = true;
  try {
    await action();
    if (successMessage) ElMessage.success(successMessage);
    await load();
  } catch (cause) {
    ElMessage.error(messageOf(cause));
  } finally {
    actionLoading.value = false;
  }
}

function handleEvaluate(tier: 'S1' | 'S2' | 'S2L'): void {
  void run(() => evaluateTier(ticketId.value, tier), '评估完成');
}

function handleApprove(approve: boolean, reason?: string): void {
  void run(
    () => approveTier(ticketId.value, approve, reason),
    approve ? '已审批通过' : '已驳回',
  );
}

function handleClaim(): void {
  void run(() => transitionTicket(ticketId.value, 'claimed'), '已认领');
}

function handleProcess(): void {
  void run(() => transitionTicket(ticketId.value, 'processing'), '已开始处理');
}

function handleAccept(): void {
  void run(
    () => transitionTicket(ticketId.value, 'pending_review'),
    '研发验收完成',
  );
}

function handleClose(): void {
  void run(() => transitionTicket(ticketId.value, 'closed'), '已关闭');
}

function handleSubmitEvidence(evidence: {
  rootCause: string;
  action: string;
  verification: string;
}): void {
  void run(
    () => submitSupportAcceptance(ticketId.value, evidence),
    '已提交处理证据',
  );
}

function handleConfirm(): void {
  void run(() => confirmSupportTicket(ticketId.value), '已确认');
}

function handleReopen(): void {
  void run(
    () => reopenSupportTicket(ticketId.value, '销售申请重开'),
    '已申请重开',
  );
}

onMounted(() => {
  void load();
  if (!isSales.value) void loadUserNames();
  void loadSubmitterName();
});
</script>

<template>
  <section class="support-detail">
    <ElSkeleton v-if="loading" :rows="3" animated class="support-detail-skeleton" />

    <ElEmpty
      v-else-if="!canView"
      description="无权限查看支持单（403）"
    />

    <ElResult v-else-if="error" icon="error" title="加载失败" :sub-title="error">
      <template #extra>
        <ElButton type="primary" @click="load">重试</ElButton>
      </template>
    </ElResult>

    <ElEmpty v-else-if="!ticket" description="暂无支持单数据" />

    <template v-else>
      <header class="support-detail-head">
        <div class="support-detail-heading">
          <h1>{{ ticket.title }}</h1>
          <p class="support-detail-no">{{ ticket.ticketNo }}</p>
        </div>
        <div class="support-detail-head-actions">
          <ElTag :type="statusMeta.type" effect="light">
            {{ statusMeta.label }}
          </ElTag>
          <SupportActions
            :ticket="ticket"
            :current-user="currentUser"
            :loading="actionLoading"
            @evaluate="handleEvaluate"
            @approve="handleApprove"
            @claim="handleClaim"
            @process="handleProcess"
            @submit-evidence="handleSubmitEvidence"
            @accept="handleAccept"
            @close="handleClose"
            @confirm="handleConfirm"
            @reopen="handleReopen"
          />
        </div>
      </header>

      <div class="support-detail-grid">
        <div class="support-detail-main">
          <section class="plane-card">
            <h2>基本信息</h2>
            <dl class="support-fields">
              <div>
                <dt>客户</dt>
                <dd>{{ ticket.customer }}</dd>
              </div>
              <div>
                <dt>型号</dt>
                <dd>{{ ticket.model ?? '—' }}</dd>
              </div>
              <div>
                <dt>固件版本</dt>
                <dd>{{ ticket.fwVersion ?? '—' }}</dd>
              </div>
              <div>
                <dt>问题描述</dt>
                <dd>{{ ticket.issue }}</dd>
              </div>
              <div>
                <dt>期望时间</dt>
                <dd>{{ ticket.expectedAt ?? '—' }}</dd>
              </div>
              <div>
                <dt>联系人</dt>
                <dd>{{ ticket.contact ?? '—' }}</dd>
              </div>
              <div>
                <dt>提交人</dt>
                <dd>{{ submitterLabel }}</dd>
              </div>
            </dl>
          </section>

          <section
            v-if="!isSales && internalFields.length > 0"
            class="internal-card"
            aria-label="内部评估"
          >
            <header class="internal-card-head">
              <h2>内部评估</h2>
              <span class="internal-card-badge">仅内部可见</span>
            </header>
            <dl class="support-fields">
              <div v-for="field in internalFields" :key="field.label">
                <dt>{{ field.label }}</dt>
                <dd>{{ field.value }}</dd>
              </div>
            </dl>
          </section>

          <section class="plane-card">
            <h2>事件时间线</h2>
            <SupportTimeline
              :events="events"
              :user-names="userNames"
              :is-sales="isSales"
            />
          </section>
        </div>

        <aside class="support-detail-aside">
          <section class="plane-card">
            <h2>属性</h2>
            <dl class="property-list">
              <div>
                <dt>状态</dt>
                <dd>
                  <ElTag :type="statusMeta.type" effect="light">
                    {{ statusMeta.label }}
                  </ElTag>
                </dd>
              </div>
              <div v-if="!isSales">
                <dt>优先级</dt>
                <dd>
                  <ElTag :type="priorityType" effect="light">
                    {{ ticket.priority }}
                  </ElTag>
                </dd>
              </div>
              <div v-if="!isSales">
                <dt>档位</dt>
                <dd>
                  <ElTag :type="tierMeta.type" effect="light">
                    {{ tierMeta.label }}
                  </ElTag>
                </dd>
              </div>
              <div>
                <dt>提交人</dt>
                <dd>{{ submitterLabel }}</dd>
              </div>
              <div v-if="!isSales">
                <dt>处理人</dt>
                <dd>{{ assigneeLabel }}</dd>
              </div>
              <div>
                <dt>创建时间</dt>
                <dd>{{ formatDateTime(ticket.createdAt) }}</dd>
              </div>
              <div>
                <dt>更新时间</dt>
                <dd>{{ formatDateTime(ticket.updatedAt) }}</dd>
              </div>
            </dl>
          </section>
        </aside>
      </div>
    </template>
  </section>
</template>

<style scoped>
.support-detail {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.support-detail-skeleton {
  padding: var(--space-6);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  background: var(--surface);
}

.support-detail-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-4);
}

.support-detail-heading {
  min-width: 0;
}

.support-detail-heading h1 {
  margin: 0;
  font-size: var(--text-xl);
  font-weight: 600;
  color: var(--fg);
  overflow-wrap: anywhere;
}

.support-detail-no {
  margin: 4px 0 0;
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--muted);
}

.support-detail-head-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: var(--space-3);
  flex-wrap: wrap;
  flex-shrink: 0;
}

.support-detail-grid {
  display: flex;
  gap: var(--space-4);
  align-items: flex-start;
}

.support-detail-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.support-detail-aside {
  width: 280px;
  flex-shrink: 0;
}

.plane-card {
  padding: var(--space-4);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  background: var(--surface);
}

.plane-card h2 {
  margin: 0 0 var(--space-3);
  font-size: var(--text-base);
  color: var(--fg);
}

.support-fields {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-3);
  margin: 0;
}

@media (min-width: 900px) {
  .support-fields {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}

.support-fields dt {
  font-size: var(--text-xs);
  color: var(--muted);
}

.support-fields dd {
  margin: 2px 0 0;
  font-size: var(--text-sm);
  color: var(--fg);
  overflow-wrap: anywhere;
}

.internal-card {
  padding: var(--space-4);
  border: 1px solid var(--warn-border);
  border-radius: var(--radius-lg);
  background: var(--warn-soft);
  color: var(--fg);
}

.internal-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  margin-bottom: var(--space-3);
}

.internal-card-head h2 {
  margin: 0;
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--state-warn);
}

.internal-card-badge {
  padding: 2px 8px;
  border: 1px solid var(--warn-border);
  border-radius: var(--radius-pill);
  background: var(--warn-soft);
  color: var(--state-warn);
  font-size: 11px;
}

.property-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  margin: 0;
}

.property-list dt {
  font-size: var(--text-xs);
  color: var(--muted);
}

.property-list dd {
  margin: 2px 0 0;
  font-size: var(--text-sm);
  color: var(--fg);
  overflow-wrap: anywhere;
}

@media (max-width: 1023px) {
  .support-detail-head {
    flex-direction: column;
    align-items: stretch;
  }

  .support-detail-head-actions {
    justify-content: flex-start;
  }

  .support-detail-grid {
    flex-direction: column;
  }

  .support-detail-aside {
    width: 100%;
  }
}
</style>
<<<END>>>
<<<FILE path="apps/web/src/views/support/SupportDetailView.spec.ts">>>
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h } from 'vue';
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import type { RoleCode } from '@rdw/shared';

const { routeParams } = vi.hoisted(() => ({
  routeParams: { id: '1' },
}));

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: routeParams }),
}));
vi.mock('../../api/support', () => ({
  getSupportTicket: vi.fn(),
  getSupportEvents: vi.fn(),
  listSupportTickets: vi.fn(),
  evaluateTier: vi.fn(),
  approveTier: vi.fn(),
  transitionTicket: vi.fn(),
  submitSupportAcceptance: vi.fn(),
  confirmSupportTicket: vi.fn(),
  reopenSupportTicket: vi.fn(),
}));
vi.mock('../../api/tasks', () => ({
  listOwnerOptions: vi.fn(),
}));
vi.mock('@/utils/confirm', () => ({
  confirmDanger: vi.fn(),
  confirmAction: vi.fn(),
}));

const ElDropdownStub = defineComponent({
  name: 'ElDropdownStub',
  setup(_, { slots }) {
    return () =>
      h('div', { class: 'el-dropdown-stub' }, [
        slots.default?.(),
        slots.dropdown?.(),
      ]);
  },
});

const ElDropdownMenuStub = defineComponent({
  name: 'ElDropdownMenuStub',
  setup(_, { slots }) {
    return () => h('ul', { class: 'el-dropdown-menu' }, slots.default?.());
  },
});

const ElDropdownItemStub = defineComponent({
  name: 'ElDropdownItemStub',
  setup(_, { slots }) {
    return () =>
      h('li', { class: 'el-dropdown-menu__item' }, slots.default?.());
  },
});

const ElSelectStub = defineComponent({
  name: 'ElSelectStub',
  props: {
    modelValue: { type: String, default: '' },
  },
  emits: ['update:modelValue'],
  setup(props, { emit }) {
    const tiers = ['S1', 'S2', 'S2L'];
    return () =>
      h(
        'select',
        {
          value: props.modelValue ?? '',
          'data-testid': 'tier-select',
          onChange: (event: Event) => {
            const target = event.target as HTMLSelectElement;
            emit('update:modelValue', target.value);
          },
        },
        tiers.map((tier) => h('option', { value: tier }, tier)),
      );
  },
});

import SupportDetailView from './SupportDetailView.vue';
import {
  approveTier,
  confirmSupportTicket,
  evaluateTier,
  getSupportEvents,
  getSupportTicket,
  listSupportTickets,
  reopenSupportTicket,
  submitSupportAcceptance,
  transitionTicket,
} from '../../api/support';
import { listOwnerOptions } from '../../api/tasks';
import { confirmAction, confirmDanger } from '@/utils/confirm';
import type { SupportTicket } from '../../api/support';
import { useSessionStore } from '../../stores/session';

const mockedGet = vi.mocked(getSupportTicket);
const mockedEvents = vi.mocked(getSupportEvents);
const mockedListTickets = vi.mocked(listSupportTickets);
const mockedOwnerOptions = vi.mocked(listOwnerOptions);
const mockedEvaluate = vi.mocked(evaluateTier);
const mockedApprove = vi.mocked(approveTier);
const mockedTransition = vi.mocked(transitionTicket);
const mockedSubmit = vi.mocked(submitSupportAcceptance);
const mockedConfirm = vi.mocked(confirmSupportTicket);
const mockedReopen = vi.mocked(reopenSupportTicket);
const mockedConfirmDanger = vi.mocked(confirmDanger);
const mockedConfirmAction = vi.mocked(confirmAction);

const BASE: SupportTicket = {
  id: '1',
  ticketNo: 'ST-20261214-0001',
  title: '设备无法启动',
  customer: '客户甲',
  model: 'M1',
  fwVersion: '1.0.0',
  issue: '设备无法启动',
  repro: '上电',
  expectedAt: '2026-12-20',
  contact: '张三',
  priority: 'P2',
  tier: 'S2',
  status: 'pending_evaluation',
  tierStatus: 'approved',
  submitterId: 9,
  assigneeId: null,
  rootCause: '电源板故障',
  action: '更换电源板',
  verification: '连续运行 24h',
  isInternal: false,
  isDuplicate: false,
  confirmedAt: null,
  submitterName: '销售一',
  createdAt: '2026-12-14T10:00:00Z',
  updatedAt: '2026-12-14T10:00:00Z',
};

function mountView(
  roles: RoleCode[],
  permissions: string[],
  ticket: SupportTicket,
): VueWrapper {
  const pinia = createPinia();
  setActivePinia(pinia);
  const store = useSessionStore();
  store.$patch({
    user: {
      id: roles.includes('sales_ops') ? 9 : 5,
      username: 'u',
      displayName: '用户',
      mustChangePassword: false,
    },
    roles,
    permissions,
  });
  mockedGet.mockResolvedValue(ticket);
  mockedEvents.mockResolvedValue([]);
  return mount(SupportDetailView, {
    global: {
      plugins: [pinia],
      stubs: {
        Teleport: true,
        ElDropdown: ElDropdownStub,
        ElDropdownMenu: ElDropdownMenuStub,
        ElDropdownItem: ElDropdownItemStub,
        ElSelect: ElSelectStub,
      },
    },
  });
}

function buttonByText(wrapper: VueWrapper, text: string) {
  return wrapper
    .findAll('button')
    .find((button) => button.element.textContent?.trim() === text);
}

async function openMore(wrapper: VueWrapper): Promise<void> {
  const trigger = wrapper.find('.support-actions-more');
  if (trigger.exists()) {
    await trigger.trigger('click');
    await flushPromises();
  }
}

async function confirmDialog(wrapper: VueWrapper): Promise<void> {
  await buttonByText(wrapper, '确定')?.trigger('click');
  await flushPromises();
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedEvaluate.mockResolvedValue(undefined);
  mockedApprove.mockResolvedValue(undefined);
  mockedTransition.mockResolvedValue(undefined);
  mockedSubmit.mockResolvedValue(undefined);
  mockedConfirm.mockResolvedValue(undefined);
  mockedReopen.mockResolvedValue(undefined);
  mockedListTickets.mockResolvedValue({
    items: [],
    page: 1,
    pageSize: 100,
    total: 0,
  });
  mockedOwnerOptions.mockResolvedValue([]);
  mockedConfirmDanger.mockResolvedValue(true);
  mockedConfirmAction.mockResolvedValue(true);
});

describe('support detail actions', () => {
  it('领取、处理、提交验收、销售确认、重开按角色与状态显示并调用 API', async () => {
    const claim = mountView(
      ['engineer'],
      ['support.view', 'support.claim'],
      BASE,
    );
    await flushPromises();
    await buttonByText(claim, '认领')?.trigger('click');
    await flushPromises();
    expect(mockedTransition).toHaveBeenCalledWith('1', 'claimed');

    const process = mountView(
      ['engineer'],
      ['support.view', 'support.claim'],
      { ...BASE, status: 'claimed', assigneeId: 5 },
    );
    await flushPromises();
    await buttonByText(process, '开始处理')?.trigger('click');
    await flushPromises();
    expect(mockedTransition).toHaveBeenCalledWith('1', 'processing');

    const submit = mountView(
      ['engineer'],
      ['support.view', 'support.claim'],
      { ...BASE, status: 'processing', assigneeId: 5 },
    );
    await flushPromises();
    await buttonByText(submit, '提交处理证据')?.trigger('click');
    await flushPromises();

    const submitTextareas = submit.findAll('textarea');
    expect(submitTextareas).toHaveLength(3);
    await submitTextareas[0]?.setValue('电源板故障');
    await submitTextareas[1]?.setValue('更换电源板');
    await submitTextareas[2]?.setValue('连续运行 24h');
    await confirmDialog(submit);
    expect(mockedSubmit).toHaveBeenCalledWith('1', {
      rootCause: '电源板故障',
      action: '更换电源板',
      verification: '连续运行 24h',
    });

    const confirm = mountView(
      ['sales_ops'],
      ['support.view'],
      { ...BASE, status: 'closed', confirmedAt: null },
    );
    await flushPromises();
    await buttonByText(confirm, '销售确认')?.trigger('click');
    await flushPromises();
    expect(mockedConfirm).toHaveBeenCalledWith('1');

    const reopen = mountView(
      ['sales_ops'],
      ['support.view'],
      { ...BASE, status: 'closed', confirmedAt: new Date().toISOString() },
    );
    await flushPromises();
    await buttonByText(reopen, '重开')?.trigger('click');
    await flushPromises();
    expect(mockedReopen).toHaveBeenCalledWith('1', '销售申请重开');
  });

  it('证据不全时禁用提交验收；loading 时按钮禁用', async () => {
    const wrapper = mountView(
      ['engineer'],
      ['support.view', 'support.claim'],
      { ...BASE, status: 'processing', assigneeId: 5 },
    );
    await flushPromises();
    await buttonByText(wrapper, '提交处理证据')?.trigger('click');
    await flushPromises();

    expect(
      buttonByText(wrapper, '确定')?.attributes('disabled'),
    ).toBeDefined();
    expect(wrapper.text()).toContain('需先填写根因、处理动作、验证结果三项证据');
  });

  it('选择档位 S2L 后点击评估档位，按选中档位调用 evaluateTier', async () => {
    const wrapper = mountView(
      ['manager'],
      ['support.view', 'support.evaluate'],
      BASE,
    );
    await flushPromises();

    await buttonByText(wrapper, '评估档位')?.trigger('click');
    await flushPromises();

    const select = wrapper.find('[data-testid="tier-select"]');
    expect(select.exists()).toBe(true);
    await select.setValue('S2L');
    await confirmDialog(wrapper);

    expect(mockedEvaluate).toHaveBeenCalledWith('1', 'S2L');
    expect(mockedEvaluate).toHaveBeenCalledTimes(1);
  });

  it('评估档位仅在待评估且有权限时显示', async () => {
    const shown = mountView(
      ['engineer'],
      ['support.view', 'support.evaluate'],
      BASE,
    );
    await flushPromises();
    expect(buttonByText(shown, '评估档位')).toBeTruthy();

    const noPerm = mountView(['engineer'], ['support.view'], BASE);
    await flushPromises();
    expect(buttonByText(noPerm, '评估档位')).toBeUndefined();

    const claimed = mountView(
      ['engineer'],
      ['support.view', 'support.evaluate'],
      { ...BASE, status: 'claimed' },
    );
    await flushPromises();
    expect(buttonByText(claimed, '评估档位')).toBeUndefined();
  });

  it('S2 待审批且经理/BOSS有 support.review 时显示审批和驳回，否则不显示', async () => {
    const pending = { ...BASE, tier: 'S2' as const, tierStatus: 'pending' };

    const manager = mountView(
      ['manager'],
      ['support.view', 'support.review'],
      pending,
    );
    await flushPromises();
    expect(buttonByText(manager, '审批通过')).toBeTruthy();
    await openMore(manager);
    expect(manager.text()).toContain('驳回');

    const boss = mountView(
      ['boss'],
      ['support.view', 'support.review'],
      pending,
    );
    await flushPromises();
    expect(buttonByText(boss, '审批通过')).toBeTruthy();
    await openMore(boss);
    expect(boss.text()).toContain('驳回');

    const leader = mountView(
      ['group_leader'],
      ['support.view', 'support.review'],
      pending,
    );
    await flushPromises();
    expect(buttonByText(leader, '审批通过')).toBeUndefined();
    expect(leader.text()).not.toContain('驳回');

    const wrongTier = mountView(
      ['manager'],
      ['support.view', 'support.review'],
      { ...BASE, tier: 'S1', tierStatus: 'pending' },
    );
    await flushPromises();
    expect(buttonByText(wrongTier, '审批通过')).toBeUndefined();
    expect(wrongTier.text()).not.toContain('驳回');
  });

  it('待评估且未领取且有 support.claim 时显示认领，已领取不显示', async () => {
    const shown = mountView(
      ['engineer'],
      ['support.view', 'support.claim'],
      { ...BASE, assigneeId: null },
    );
    await flushPromises();
    expect(buttonByText(shown, '认领')).toBeTruthy();

    const claimed = mountView(
      ['engineer'],
      ['support.view', 'support.claim'],
      { ...BASE, assigneeId: 5 },
    );
    await flushPromises();
    expect(buttonByText(claimed, '认领')).toBeUndefined();

    const noPerm = mountView(
      ['engineer'],
      ['support.view'],
      { ...BASE, assigneeId: null },
    );
    await flushPromises();
    expect(buttonByText(noPerm, '认领')).toBeUndefined();
  });

  it('仅处理人本人且有 claim 或 assign 权限时显示开始处理', async () => {
    const shown = mountView(
      ['engineer'],
      ['support.view', 'support.claim'],
      { ...BASE, status: 'claimed', assigneeId: 5 },
    );
    await flushPromises();
    expect(buttonByText(shown, '开始处理')).toBeTruthy();

    const notAssignee = mountView(
      ['engineer'],
      ['support.view', 'support.claim'],
      { ...BASE, status: 'claimed', assigneeId: 6 },
    );
    await flushPromises();
    expect(buttonByText(notAssignee, '开始处理')).toBeUndefined();

    const noPerm = mountView(
      ['engineer'],
      ['support.view'],
      { ...BASE, status: 'claimed', assigneeId: 5 },
    );
    await flushPromises();
    expect(buttonByText(noPerm, '开始处理')).toBeUndefined();
  });

  it('仅处理人本人且有 claim 权限时显示提交处理证据，且三项非空才可点', async () => {
    const shown = mountView(
      ['engineer'],
      ['support.view', 'support.claim'],
      { ...BASE, status: 'processing', assigneeId: 5 },
    );
    await flushPromises();
    expect(buttonByText(shown, '提交处理证据')).toBeTruthy();

    await buttonByText(shown, '提交处理证据')?.trigger('click');
    await flushPromises();
    expect(
      buttonByText(shown, '确定')?.attributes('disabled'),
    ).toBeDefined();

    const notAssignee = mountView(
      ['engineer'],
      ['support.view', 'support.claim'],
      { ...BASE, status: 'processing', assigneeId: 6 },
    );
    await flushPromises();
    expect(buttonByText(notAssignee, '提交处理证据')).toBeUndefined();

    const noPerm = mountView(
      ['engineer'],
      ['support.view'],
      { ...BASE, status: 'processing', assigneeId: 5 },
    );
    await flushPromises();
    expect(buttonByText(noPerm, '提交处理证据')).toBeUndefined();
  });

  it('仅经理/BOSS且有 support.review 时在待研发验收显示研发验收，组长不显示', async () => {
    const manager = mountView(
      ['manager'],
      ['support.view', 'support.review'],
      { ...BASE, status: 'pending_rd_acceptance' },
    );
    await flushPromises();
    expect(buttonByText(manager, '研发验收')).toBeTruthy();

    const leader = mountView(
      ['group_leader'],
      ['support.view', 'support.review'],
      { ...BASE, status: 'pending_rd_acceptance' },
    );
    await flushPromises();
    expect(buttonByText(leader, '研发验收')).toBeUndefined();

    const wrongStatus = mountView(
      ['manager'],
      ['support.view', 'support.review'],
      { ...BASE, status: 'processing' },
    );
    await flushPromises();
    expect(buttonByText(wrongStatus, '研发验收')).toBeUndefined();
  });

  it('仅经理/BOSS且有 support.review 时在待审核显示关闭，组长不显示', async () => {
    const manager = mountView(
      ['manager'],
      ['support.view', 'support.review'],
      { ...BASE, status: 'pending_review' },
    );
    await flushPromises();
    expect(buttonByText(manager, '关闭')).toBeTruthy();

    const leader = mountView(
      ['group_leader'],
      ['support.view', 'support.review'],
      { ...BASE, status: 'pending_review' },
    );
    await flushPromises();
    expect(buttonByText(leader, '关闭')).toBeUndefined();

    const wrongStatus = mountView(
      ['manager'],
      ['support.view', 'support.review'],
      { ...BASE, status: 'pending_rd_acceptance' },
    );
    await flushPromises();
    expect(buttonByText(wrongStatus, '关闭')).toBeUndefined();
  });

  it('仅提交人销售在已关闭且未确认时显示销售确认，非提交人或已确认不显示', async () => {
    const shown = mountView(
      ['sales_ops'],
      ['support.view'],
      { ...BASE, status: 'closed', confirmedAt: null, submitterId: 9 },
    );
    await flushPromises();
    expect(buttonByText(shown, '销售确认')).toBeTruthy();

    const nonSubmitter = mountView(
      ['sales_ops'],
      ['support.view'],
      { ...BASE, status: 'closed', confirmedAt: null, submitterId: 10 },
    );
    await flushPromises();
    expect(buttonByText(nonSubmitter, '销售确认')).toBeUndefined();

    const confirmed = mountView(
      ['sales_ops'],
      ['support.view'],
      {
        ...BASE,
        status: 'closed',
        confirmedAt: new Date().toISOString(),
        submitterId: 9,
      },
    );
    await flushPromises();
    expect(buttonByText(confirmed, '销售确认')).toBeUndefined();
  });

  it('重开保留 7 天窗口：已确认且窗口内显示，超窗外不显示', async () => {
    const now = new Date();
    const within = new Date(now.getTime() - 6 * 24 * 60 * 60 * 1000).toISOString();
    const expired = new Date(now.getTime() - 8 * 24 * 60 * 60 * 1000).toISOString();

    const shown = mountView(
      ['sales_ops'],
      ['support.view'],
      { ...BASE, status: 'closed', confirmedAt: within, submitterId: 9 },
    );
    await flushPromises();
    expect(buttonByText(shown, '重开')).toBeTruthy();

    const hidden = mountView(
      ['sales_ops'],
      ['support.view'],
      { ...BASE, status: 'closed', confirmedAt: expired, submitterId: 9 },
    );
    await flushPromises();
    expect(buttonByText(hidden, '重开')).toBeUndefined();
  });
});

describe('support detail sales redaction', () => {
  it('销售仅见有限字段，不显示内部评估与分数', async () => {
    const wrapper = mountView(['sales_ops'], ['support.view'], BASE);
    await flushPromises();

    expect(wrapper.text()).toContain('客户甲');
    expect(wrapper.text()).toContain('ST-20261214-0001');
    expect(wrapper.text()).not.toContain('根因');
    expect(wrapper.text()).not.toContain('动作');
    expect(wrapper.text()).not.toContain('验证');
    expect(wrapper.text()).not.toContain('内部备注');
    expect(wrapper.text()).not.toContain('档位计分');
    expect(wrapper.text()).not.toContain('关联任务');
    expect(wrapper.text()).not.toContain('分数');
    expect(wrapper.text()).not.toContain('积分');
    expect(wrapper.text()).not.toContain('结算');
    expect(buttonByText(wrapper, '认领')).toBeUndefined();
  });
});

describe('SupportDetailView - 销售看不到内部评估区块', () => {
  it('销售角色不渲染内部评估卡片', async () => {
    const wrapper = mountView(['sales_ops'], ['support.view'], BASE);
    await flushPromises();
    expect(wrapper.find('[aria-label="内部评估"]').exists()).toBe(false);
  });
});

describe('SupportDetailView - 主按钮只有一个', () => {
  it('页面顶部只有一个 primary 按钮', async () => {
    const wrapper = mountView(
      ['engineer'],
      ['support.view', 'support.claim'],
      BASE,
    );
    await flushPromises();
    expect(
      wrapper.findAll('.support-detail-head .el-button--primary'),
    ).toHaveLength(1);
  });
});
<<<END>>>
<<<FILE path="apps/web/src/components/support/SupportTimeline.vue">>>
<script setup lang="ts">
import { ElEmpty, ElTag } from 'element-plus';
import type { SupportEvent } from '../../api/support';

const props = withDefaults(
  defineProps<{
    events: SupportEvent[];
    userNames?: Record<number, string>;
    isSales?: boolean;
  }>(),
  { userNames: () => ({}), isSales: false },
);

function operatorLabel(id: number): string {
  return props.userNames[id] ?? `用户 ${id}`;
}

const EVENT_LABEL: Record<string, string> = {
  created: '创建',
  status_changed: '状态变更',
};

const STATUS_LABEL: Record<string, string> = {
  pending_evaluation: '待评估',
  claimed: '已领取',
  processing: '处理中',
  pending_rd_acceptance: '待研发验收',
  pending_review: '待审核',
  closed: '已关闭',
  cancelled: '已作废',
};

function statusLabel(value: string | null): string {
  if (!value) return '—';
  return STATUS_LABEL[value] ?? value;
}

function isInternalNote(note: string): boolean {
  return note.startsWith('内部备注：');
}

function noteText(note: string): string {
  return note.slice('内部备注：'.length).trim();
}

function formatTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const parts = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const pick = (type: string): string =>
    parts.find((part) => part.type === type)?.value ?? '';
  return `${pick('year')}-${pick('month')}-${pick('day')} ${pick('hour')}:${pick('minute')}`;
}
</script>

<template>
  <section class="support-timeline">
    <ElEmpty v-if="events.length === 0" description="暂无事件记录" :image-size="80" />
    <ol v-else class="timeline-list">
      <li v-for="event in events" :key="event.id" class="timeline-item">
        <span class="timeline-dot" aria-hidden="true"></span>
        <div class="timeline-body">
          <div class="timeline-head">
            <ElTag size="small" type="info" effect="plain">
              {{ EVENT_LABEL[event.eventType] ?? event.eventType }}
            </ElTag>
            <span class="timeline-status">
              {{ statusLabel(event.fromStatus) }} → {{ statusLabel(event.toStatus) }}
            </span>
            <span class="timeline-time">{{ formatTime(event.createdAt) }}</span>
          </div>
          <p class="timeline-meta">操作人：{{ operatorLabel(event.operatorId) }}</p>

          <div
            v-if="event.note && isInternalNote(event.note) && !isSales"
            class="note-bubble note-bubble-internal"
            aria-label="内部备注"
          >
            <span class="note-badge">仅内部可见</span>
            <span>{{ noteText(event.note) }}</span>
          </div>
          <div
            v-else-if="event.note && !isInternalNote(event.note)"
            class="note-bubble note-bubble-public"
          >
            {{ event.note }}
          </div>
        </div>
      </li>
    </ol>
  </section>
</template>

<style scoped>
.support-timeline {
  display: flex;
  flex-direction: column;
}

.timeline-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  margin: 0;
  padding: 0;
  list-style: none;
}

.timeline-item {
  display: flex;
  gap: var(--space-3);
}

.timeline-dot {
  width: 8px;
  height: 8px;
  margin-top: 6px;
  border-radius: 50%;
  background: var(--faint);
  flex-shrink: 0;
}

.timeline-body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.timeline-head {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  flex-wrap: wrap;
}

.timeline-status {
  font-size: var(--text-xs);
  color: var(--fg-2);
}

.timeline-time {
  margin-left: auto;
  font-size: var(--text-xs);
  color: var(--faint);
}

.timeline-meta {
  margin: 0;
  font-size: var(--text-xs);
  color: var(--muted);
}

.note-bubble {
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: var(--surface);
  color: var(--fg);
  font-size: var(--text-sm);
  line-height: var(--leading-body);
}

.note-bubble-internal {
  background: var(--warn-soft);
  border-color: var(--warn-border);
  color: var(--state-warn);
}

.note-badge {
  display: inline-block;
  margin-right: 6px;
  padding: 1px 6px;
  border: 1px solid var(--warn-border);
  border-radius: var(--radius-pill);
  background: var(--warn-soft);
  color: var(--state-warn);
  font-size: 11px;
}
</style>
<<<END>>>
<<<FILE path="apps/web/src/components/support/SupportActions.vue">>>
<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import {
  ElButton,
  ElDialog,
  ElDropdown,
  ElDropdownItem,
  ElDropdownMenu,
  ElForm,
  ElFormItem,
  ElInput,
  ElOption,
  ElSelect,
} from 'element-plus';
import type { RoleCode } from '@rdw/shared';
import type { SupportTicket } from '../../api/support';
import { confirmAction, confirmDanger } from '@/utils/confirm';

export interface SupportEvidencePayload {
  rootCause: string;
  action: string;
  verification: string;
}

const TIER_OPTIONS = ['S1', 'S2', 'S2L'] as const;
type SelectableTier = (typeof TIER_OPTIONS)[number];

type DialogType = 'evidence' | 'reject' | 'evaluate' | null;
type ActionKey =
  | 'approve'
  | 'reject'
  | 'evaluate'
  | 'claim'
  | 'process'
  | 'submitEvidence'
  | 'accept'
  | 'close'
  | 'confirm'
  | 'reopen';

interface SupportActionItem {
  key: ActionKey;
  label: string;
  danger?: boolean;
}

const props = withDefaults(
  defineProps<{
    ticket: SupportTicket;
    currentUser: {
      id: number;
      roles: RoleCode[];
      permissions: string[];
    };
    loading?: boolean;
  }>(),
  { loading: false },
);

type SupportActionEmits = {
  (e: 'evaluate', tier: SelectableTier): void;
  (e: 'approve', approve: boolean, reason?: string): void;
  (e: 'claim'): void;
  (e: 'process'): void;
  (e: 'submitEvidence', evidence: SupportEvidencePayload): void;
  (e: 'accept'): void;
  (e: 'close'): void;
  (e: 'confirm'): void;
  (e: 'reopen'): void;
};

const emit = defineEmits<SupportActionEmits>();

const roles = computed(() => props.currentUser.roles);
const isSales = computed(() => roles.value.includes('sales_ops'));
const isManagerOrBoss = computed(
  () => roles.value.includes('manager') || roles.value.includes('boss'),
);
const hasPerm = (code: string): boolean =>
  props.currentUser.permissions.includes(code) ||
  props.currentUser.permissions.includes('*');

function isSelectableTier(value: string): value is SelectableTier {
  return value === 'S1' || value === 'S2' || value === 'S2L';
}

const selectedTier = ref<SelectableTier>('S2');
watch(
  () => props.ticket.tier,
  (tier) => {
    selectedTier.value = isSelectableTier(tier) ? tier : 'S2';
  },
  { immediate: true },
);

const evidence = reactive<SupportEvidencePayload>({
  rootCause: '',
  action: '',
  verification: '',
});

let evidenceTicketId: string | undefined;
watch(
  () => props.ticket.id,
  (id) => {
    if (evidenceTicketId !== id) {
      evidenceTicketId = id;
      evidence.rootCause = '';
      evidence.action = '';
      evidence.verification = '';
    }
  },
  { immediate: true },
);

const dialogVisible = ref(false);
const dialogType = ref<DialogType>(null);
const rejectReason = ref('');

const canEvaluate = computed(
  () =>
    !isSales.value &&
    props.ticket.status === 'pending_evaluation' &&
    hasPerm('support.evaluate'),
);

const canApprove = computed(
  () =>
    props.ticket.tier === 'S2' &&
    props.ticket.tierStatus === 'pending' &&
    isManagerOrBoss.value &&
    hasPerm('support.review'),
);

const canClaim = computed(
  () =>
    props.ticket.status === 'pending_evaluation' &&
    props.ticket.assigneeId == null &&
    hasPerm('support.claim'),
);

const canProcess = computed(
  () =>
    props.ticket.status === 'claimed' &&
    props.ticket.assigneeId === props.currentUser.id &&
    (hasPerm('support.claim') || hasPerm('support.assign')),
);

const evidenceComplete = computed(
  () =>
    Boolean(evidence.rootCause.trim()) &&
    Boolean(evidence.action.trim()) &&
    Boolean(evidence.verification.trim()),
);

const canSubmitEvidence = computed(
  () =>
    props.ticket.status === 'processing' &&
    props.ticket.assigneeId === props.currentUser.id &&
    hasPerm('support.claim'),
);

const canAccept = computed(
  () =>
    props.ticket.status === 'pending_rd_acceptance' &&
    isManagerOrBoss.value &&
    hasPerm('support.review'),
);

const canClose = computed(
  () =>
    props.ticket.status === 'pending_review' &&
    isManagerOrBoss.value &&
    hasPerm('support.review'),
);

const isOwnSubmitter = computed(
  () =>
    props.ticket.submitterId === undefined ||
    props.ticket.submitterId === props.currentUser.id,
);

const canConfirm = computed(
  () =>
    isSales.value &&
    props.ticket.status === 'closed' &&
    props.ticket.confirmedAt == null &&
    props.ticket.submitterId === props.currentUser.id,
);

const withinReopenWindow = computed(() => {
  if (!props.ticket.confirmedAt) return true;
  const confirmed = new Date(props.ticket.confirmedAt).getTime();
  if (Number.isNaN(confirmed)) return true;
  return Date.now() - confirmed <= 7 * 24 * 60 * 60 * 1000;
});

const canReopen = computed(
  () =>
    isSales.value &&
    isOwnSubmitter.value &&
    props.ticket.status === 'closed' &&
    withinReopenWindow.value,
);

const availableActions = computed<SupportActionItem[]>(() => {
  const actions: SupportActionItem[] = [];
  if (canApprove.value) {
    actions.push({ key: 'approve', label: '审批通过' });
    actions.push({ key: 'reject', label: '驳回', danger: true });
  }
  if (canEvaluate.value) {
    actions.push({ key: 'evaluate', label: '评估档位' });
  }
  if (canClaim.value) {
    actions.push({ key: 'claim', label: '认领' });
  }
  if (canProcess.value) {
    actions.push({ key: 'process', label: '开始处理' });
  }
  if (canSubmitEvidence.value) {
    actions.push({ key: 'submitEvidence', label: '提交处理证据' });
  }
  if (canAccept.value) {
    actions.push({ key: 'accept', label: '研发验收' });
  }
  if (canClose.value) {
    actions.push({ key: 'close', label: '关闭', danger: true });
  }
  if (canConfirm.value) {
    actions.push({ key: 'confirm', label: '销售确认' });
  }
  if (canReopen.value) {
    actions.push({ key: 'reopen', label: '重开', danger: true });
  }
  return actions;
});

const primaryAction = computed(() => availableActions.value[0] ?? null);
const secondaryActions = computed(() => availableActions.value.slice(1));

const dialogTitle = computed(() => {
  if (dialogType.value === 'evidence') return '提交处理证据';
  if (dialogType.value === 'reject') return '驳回';
  if (dialogType.value === 'evaluate') return '评估档位';
  return '';
});

const dialogConfirmType = computed<'primary' | 'danger'>(() =>
  dialogType.value === 'reject' ? 'danger' : 'primary',
);

const dialogConfirmDisabled = computed(() => {
  if (dialogType.value === 'reject') return !rejectReason.value.trim();
  if (dialogType.value === 'evidence') return !evidenceComplete.value;
  return false;
});

function openDialog(type: Exclude<DialogType, null>): void {
  dialogType.value = type;
  if (type === 'reject') rejectReason.value = '';
  dialogVisible.value = true;
}

function handleDialogConfirm(): void {
  if (!dialogType.value || dialogConfirmDisabled.value) return;

  if (dialogType.value === 'evaluate') {
    emit('evaluate', selectedTier.value);
  } else if (dialogType.value === 'reject') {
    emit('approve', false, rejectReason.value);
  } else if (dialogType.value === 'evidence') {
    emit('submitEvidence', {
      rootCause: evidence.rootCause,
      action: evidence.action,
      verification: evidence.verification,
    });
  }

  dialogVisible.value = false;
}

async function handleAction(action: SupportActionItem): Promise<void> {
  if (props.loading) return;

  if (action.key === 'evaluate') {
    openDialog('evaluate');
    return;
  }

  if (action.key === 'submitEvidence') {
    openDialog('evidence');
    return;
  }

  if (action.key === 'reject') {
    const confirmed = await confirmDanger('确认驳回该档位审批？');
    if (!confirmed) return;
    openDialog('reject');
    return;
  }

  if (action.key === 'close') {
    const confirmed = await confirmDanger('确认关闭该支持单？');
    if (!confirmed) return;
    emit('close');
    return;
  }

  if (action.key === 'reopen') {
    const confirmed = await confirmAction('确认申请重开该支持单？');
    if (!confirmed) return;
    emit('reopen');
    return;
  }

  if (action.key === 'approve') {
    emit('approve', true);
    return;
  }

  if (action.key === 'claim') {
    emit('claim');
    return;
  }

  if (action.key === 'process') {
    emit('process');
    return;
  }

  if (action.key === 'accept') {
    emit('accept');
    return;
  }

  if (action.key === 'confirm') {
    emit('confirm');
  }
}

function handlePrimaryClick(): void {
  if (primaryAction.value) {
    void handleAction(primaryAction.value);
  }
}

function handleSecondaryCommand(key: string): void {
  const action = secondaryActions.value.find((item) => item.key === key);
  if (action) {
    void handleAction(action);
  }
}
</script>

<template>
  <div class="support-actions">
    <ElButton
      v-if="primaryAction"
      type="primary"
      class="support-actions-main"
      :class="{ 'support-actions-main--danger': primaryAction.danger }"
      :loading="loading"
      :disabled="loading"
      @click="handlePrimaryClick"
    >
      {{ primaryAction.label }}
    </ElButton>

    <ElDropdown
      v-if="secondaryActions.length > 0"
      trigger="click"
      :teleported="false"
      @command="handleSecondaryCommand"
    >
      <ElButton class="support-actions-more" :disabled="loading">
        更多
      </ElButton>
      <template #dropdown>
        <ElDropdownMenu>
          <ElDropdownItem
            v-for="action in secondaryActions"
            :key="action.key"
            :command="action.key"
            :class="{ 'support-actions-item--danger': action.danger }"
          >
            {{ action.label }}
          </ElDropdownItem>
        </ElDropdownMenu>
      </template>
    </ElDropdown>

    <ElDialog
      v-model="dialogVisible"
      :title="dialogTitle"
      width="480px"
      destroy-on-close
    >
      <ElForm label-position="top" @submit.prevent>
        <ElFormItem v-if="dialogType === 'evaluate'" label="档位">
          <ElSelect v-model="selectedTier" placeholder="请选择档位">
            <ElOption
              v-for="tier in TIER_OPTIONS"
              :key="tier"
              :label="tier"
              :value="tier"
            />
          </ElSelect>
        </ElFormItem>

        <ElFormItem
          v-else-if="dialogType === 'reject'"
          label="驳回原因"
          required
        >
          <ElInput
            v-model="rejectReason"
            type="textarea"
            :rows="4"
            placeholder="请输入驳回原因"
          />
        </ElFormItem>

        <template v-else-if="dialogType === 'evidence'">
          <ElFormItem label="根因" required>
            <ElInput
              v-model="evidence.rootCause"
              type="textarea"
              :rows="3"
              placeholder="请填写根因"
            />
          </ElFormItem>
          <ElFormItem label="处理动作" required>
            <ElInput
              v-model="evidence.action"
              type="textarea"
              :rows="3"
              placeholder="请填写处理动作"
            />
          </ElFormItem>
          <ElFormItem label="验证结果" required>
            <ElInput
              v-model="evidence.verification"
              type="textarea"
              :rows="3"
              placeholder="请填写验证结果"
            />
          </ElFormItem>
          <p v-if="!evidenceComplete" class="support-actions-hint">
            需先填写根因、处理动作、验证结果三项证据
          </p>
        </template>
      </ElForm>

      <template #footer>
        <ElButton @click="dialogVisible = false">取消</ElButton>
        <ElButton
          :type="dialogConfirmType"
          :disabled="dialogConfirmDisabled"
          @click="handleDialogConfirm"
        >
          确定
        </ElButton>
      </template>
    </ElDialog>
  </div>
</template>

<style scoped>
.support-actions {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  flex-wrap: wrap;
}

.support-actions-main--danger {
  --el-button-bg-color: var(--danger);
  --el-button-border-color: var(--danger);
  --el-button-text-color: var(--danger-on);
  --el-button-hover-bg-color: var(--state-danger);
  --el-button-hover-border-color: var(--state-danger);
  --el-button-hover-text-color: var(--danger-on);
  --el-button-active-bg-color: var(--state-danger);
  --el-button-active-border-color: var(--state-danger);
}

.support-actions-more {
  color: var(--fg-2);
}

.support-actions-item--danger {
  color: var(--danger);
}

.support-actions-hint {
  margin: var(--space-2) 0 0;
  font-size: var(--text-xs);
  color: var(--state-warning);
}
</style>
<<<END>>>
<<<FILE path="apps/web/src/components/support/SupportActions.spec.ts">>>
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, inject, provide, type InjectionKey } from 'vue';
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
import type { RoleCode } from '@rdw/shared';

vi.mock('@/utils/confirm', () => ({
  confirmDanger: vi.fn(),
  confirmAction: vi.fn(),
}));

const dropdownCommandKey: InjectionKey<(key: string) => void> = Symbol(
  'dropdown-command',
);

const ElDropdownStub = defineComponent({
  name: 'ElDropdownStub',
  emits: ['command'],
  setup(_, { slots, emit }) {
    const forward = (key: string) => {
      emit('command', key);
    };
    provide(dropdownCommandKey, forward);
    return () =>
      h('div', { class: 'el-dropdown-stub' }, [
        slots.default?.(),
        slots.dropdown?.(),
      ]);
  },
});

const ElDropdownMenuStub = defineComponent({
  name: 'ElDropdownMenuStub',
  setup(_, { slots }) {
    return () => h('ul', { class: 'el-dropdown-menu' }, slots.default?.());
  },
});

const ElDropdownItemStub = defineComponent({
  name: 'ElDropdownItemStub',
  props: {
    command: { type: String, default: '' },
  },
  setup(props, { slots }) {
    const forward = inject(dropdownCommandKey, () => {});
    return () =>
      h(
        'li',
        {
          class: 'el-dropdown-menu__item',
          onClick: () => forward(String(props.command ?? '')),
        },
        slots.default?.(),
      );
  },
});

import SupportActions from './SupportActions.vue';
import { confirmAction, confirmDanger } from '@/utils/confirm';
import type { SupportTicket } from '../../api/support';

const mockedConfirmDanger = vi.mocked(confirmDanger);
const mockedConfirmAction = vi.mocked(confirmAction);

const BASE: SupportTicket = {
  id: '1',
  ticketNo: 'ST-20261214-0001',
  title: '设备无法启动',
  customer: '客户甲',
  model: 'M1',
  fwVersion: '1.0.0',
  issue: '设备无法启动',
  repro: '上电',
  expectedAt: '2026-12-20',
  contact: '张三',
  priority: 'P2',
  tier: 'S2',
  status: 'pending_evaluation',
  tierStatus: 'approved',
  submitterId: 9,
  assigneeId: null,
  rootCause: '电源板故障',
  action: '更换电源板',
  verification: '连续运行 24h',
  isInternal: false,
  isDuplicate: false,
  confirmedAt: null,
  submitterName: '销售一',
  createdAt: '2026-12-14T10:00:00Z',
  updatedAt: '2026-12-14T10:00:00Z',
};

const ENGINEER = {
  id: 5,
  roles: ['engineer'] as RoleCode[],
  permissions: ['support.view', 'support.claim'],
};

const MANAGER = {
  id: 2,
  roles: ['manager'] as RoleCode[],
  permissions: ['support.view', 'support.review'],
};

function mountActions(
  ticket: SupportTicket,
  currentUser = ENGINEER,
  loading = false,
): VueWrapper {
  return mount(SupportActions, {
    props: { ticket, currentUser, loading },
    global: {
      stubs: {
        Teleport: true,
        ElDropdown: ElDropdownStub,
        ElDropdownMenu: ElDropdownMenuStub,
        ElDropdownItem: ElDropdownItemStub,
      },
    },
  });
}

function buttonByText(wrapper: VueWrapper, text: string) {
  return wrapper
    .findAll('button')
    .find((button) => button.element.textContent?.trim() === text);
}

async function openMore(wrapper: VueWrapper): Promise<void> {
  const trigger = wrapper.find('.support-actions-more');
  if (trigger.exists()) {
    await trigger.trigger('click');
    await flushPromises();
  }
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedConfirmDanger.mockResolvedValue(true);
  mockedConfirmAction.mockResolvedValue(true);
});

describe('SupportActions - 主按钮唯一', () => {
  it('任意状态下只有一个 primary 按钮', async () => {
    const wrapper = mountActions(BASE);
    await flushPromises();
    expect(wrapper.findAll('.el-button--primary')).toHaveLength(1);

    const processing = mountActions({
      ...BASE,
      status: 'processing',
      assigneeId: 5,
    });
    await flushPromises();
    expect(processing.findAll('.el-button--primary')).toHaveLength(1);
  });
});

describe('SupportActions - 危险操作需确认', () => {
  it('关闭操作调用 confirmDanger', async () => {
    const wrapper = mountActions(
      { ...BASE, status: 'pending_review' },
      MANAGER,
    );
    await flushPromises();

    await buttonByText(wrapper, '关闭')?.trigger('click');
    await flushPromises();

    expect(mockedConfirmDanger).toHaveBeenCalled();
    expect(wrapper.emitted('close')).toBeTruthy();
  });

  it('驳回操作调用 confirmDanger', async () => {
    const wrapper = mountActions(
      { ...BASE, tier: 'S2', tierStatus: 'pending' },
      MANAGER,
    );
    await flushPromises();

    await openMore(wrapper);
    const rejectItem = wrapper
      .findAll('.el-dropdown-menu__item')
      .find((item) => item.text().trim() === '驳回');
    expect(rejectItem).toBeTruthy();
    await rejectItem?.trigger('click');
    await flushPromises();

    expect(mockedConfirmDanger).toHaveBeenCalled();

    const reason = wrapper.find('textarea');
    expect(reason.exists()).toBe(true);
    await reason.setValue('档位评估依据不足');
    await buttonByText(wrapper, '确定')?.trigger('click');
    await flushPromises();

    expect(wrapper.emitted('approve')?.[0]).toEqual([
      false,
      '档位评估依据不足',
    ]);
  });
});
<<<END>>>
<<<FILE path="apps/web/src/components/support/SupportTimeline.spec.ts">>>
import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import SupportTimeline from './SupportTimeline.vue';
import type { SupportEvent } from '../../api/support';

const EVENT: SupportEvent = {
  id: 1,
  ticketId: 1,
  eventType: 'status_changed',
  fromStatus: 'processing',
  toStatus: 'pending_rd_acceptance',
  operatorId: 5,
  note: '内部备注：已与销售同步，可继续验收',
  createdAt: '2026-12-14T10:00:00Z',
};

function mountTimeline(isSales: boolean) {
  return mount(SupportTimeline, {
    props: {
      events: [EVENT],
      userNames: { 5: '王工' },
      isSales,
    },
  });
}

describe('SupportTimeline - 内部备注', () => {
  it('销售角色不渲染内部备注气泡', () => {
    const wrapper = mountTimeline(true);
    expect(wrapper.find('[aria-label="内部备注"]').exists()).toBe(false);
    expect(wrapper.text()).not.toContain('已与销售同步，可继续验收');
  });

  it('非销售角色渲染内部备注气泡', () => {
    const wrapper = mountTimeline(false);
    expect(wrapper.find('[aria-label="内部备注"]').exists()).toBe(true);
    expect(wrapper.text()).toContain('已与销售同步，可继续验收');
  });
});

describe('SupportTimeline - 空状态', () => {
  it('无事件时显示空状态', () => {
    const wrapper = mount(SupportTimeline, {
      props: { events: [], userNames: {}, isSales: false },
    });
    expect(wrapper.text()).toContain('暂无事件记录');
  });
});
<<<END>>>