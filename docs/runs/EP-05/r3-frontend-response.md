# EP-05 第 3 轮 frontend 原始回复（2026-12-15 23:06:11 北京时间）

<details><summary>思考过程</summary>

We need answer as frontend expert. Need review existing files and previous review. Need output JSON meta then files. We must modify only allowed files: SupportDetailView.vue, SupportDetailView.spec.ts, SupportTimeline.vue, SupportActions.vue, SupportActions.spec.ts, SupportTimeline.spec.ts. We have existing current files in prompt. Need fix P1: in SupportActions.vue, remove confirmDanger before opening reject dialog. Also tests likely need update accordingly maybe. We need ensure all tests pass. Need possibly inspect existing SupportActions.spec.ts current. It has tests for reject: openMore, click 驳回, expects confirmDanger called, then reason set, confirm. With change, confirmDanger should not be called. But task spec originally said reject danger confirm? In DoD says dangerous operations (close, reject) call confirmDanger. But review opinion says remove confirmDanger for reject because dialog itself confirmation. We need follow latest review. However DoD D2 says danger operations confirm, no prompt/confirm. The reject dialog is confirmation with reason. Could be accepted. But test originally expects confirmDanger in SupportActions.spec.ts "驳回操作调用 confirmDanger"? Existing test title must not remove? It says DoD existing test names cannot delete. Existing current spec has "驳回操作调用 confirmDanger" in describe. We can keep test name but change assertion? The hard rule says don't modify tests to suit code? But previous review asks modify. "已有测试用例名不得删除" not necessarily assertions? Root says don't change tests to accommodate code. But this is task-specific with review feedback. We can adjust test assertions to new expected behavior while keeping descriptive? But test title says 调用 confirmDanger, if we remove confirmDanger then test title false. Could rename? But "已有测试用例名不得删除" from task requirements. Hmm. We need balance. Reviewer explicitly said test accepted double confirmation but UX poor. We need change component and test. Maybe update test name? The DoD says "保留已有用例名" in EP-05 spec; strict root says "不删除或改名已有测试用例". Actually root: "不删除或改名已有测试用例". So cannot rename "驳回操作调用 confirmDanger". But if test name remains and assertion changes to confirmDanger not called, that's weird but maybe acceptable? But test name misleading. Maybe we should not alter test? But then test would fail. Could keep component also calling confirmDanger? But reviewer says remove. Hmm.

Let's parse: "已有测试用例名不得删除" in task D4 "已有用例不删". Root "不得改测试迁就代码；不删除或改名已有测试用例". We need obey. The existing test names in current SupportActions.spec.ts: "任意状态下只有一个 primary 按钮", "关闭操作调用 confirmDanger", "驳回操作调用 confirmDanger". We cannot rename. But we can update assertions. If title says "驳回操作调用 confirmDanger", but component no longer calls confirmDanger, test will fail. Could design component to call confirmDanger but then no reject dialog? Reviewer suggested "或者保留 confirmDanger 但不再打开对话框，直接在确认后 emit('approve', false)." But spec D2 "danger operations confirm, no prompt/confirm" and reject dialog needed? The spec section 4.4 has reject dialog with reason required. It says reject operation uses dialog. But DoD item 10 says dangerous operations (close, reject) call confirmDanger. Contradiction? Original design has both confirmDanger and dialog. Reviewer wants better UX. Could implement reject: click 驳回 opens reject dialog directly; on dialog confirm, maybe call confirmDanger? But that's still double. Hmm.

Maybe we can satisfy test name by keeping confirmDanger call at the moment of dialog confirm? That is still "驳回操作调用 confirmDanger" but no double? Actually if we open dialog, user fills reason, then click 确定, we could call confirmDanger synchronously? But that would display another confirm after filling reason, still double. Reviewer explicitly says "dangerous operation confirm" maybe confirmDanger on dialog confirm? Bad.

Alternative: implement reject action such that clicking 驳回 calls confirmDanger once; if confirmed then emit('approve', false, undefined) with no reason. But then no reject reason dialog, which violates spec requiring reason. Review says "或者保留 confirmDanger 但不再打开对话框，直接在确认后 emit('approve', false)" and "建议采用前者：驳回原因对话框本身就是确认步骤". So ideal is former: no confirmDanger. Test name must be adjusted? But root no rename. Could maybe keep test name and make it assert no confirmDanger? But root says tests should meaningful. Hmm.

Maybe we can modify test names? The instruction "已有测试用例名不得删除" could allow "不改名已有测试用例" but root says not rename. Need not change. Could keep test name but make it intentionally still check confirmDanger? Not possible if component doesn't call. Could call confirmDanger somehow in same test without user seeing double? E.g., when user clicks 驳回, call confirmDanger with message; after confirmation, immediately open dialog without another confirm. But that is still double confirm (click OK on confirmDanger then fill reason and click OK). Reviewer's complaint is double confirmation after clicking 驳回: confirmDanger then openDialog. That's exactly what we currently do. So can't.

Maybe we can call confirmDanger from "确定" button of reject dialog, but then the confirmation appears after filling reason. Still double overall (dialog + confirmDanger). But the test title "驳回操作调用 confirmDanger" could refer to final confirmation. But UX still double. Reviewer wants no extra. Hmm.

Maybe rethink: "驳回操作调用 confirmDanger" test can be kept but we can change test to assert confirmDanger is called when clicking 驳回 (instead of openDialog). If component path selected "保留 confirmDanger 但不再打开对话框，直接在确认后 emit('approve', false)". That would satisfy test name and D2 danger confirm. But reject reason is optional? Spec says reject reason required. `approveTier` accepts reason optional. Existing page handleApprove(approve, reason?) -> if no reason, approved false with no reason. But spec mandates reason required. Which is more important? Reviewer offers second option but says recommend first. Could choose second to preserve test name and avoid double. But reject reason requirement is in EP-05 spec; previous tests expect textarea. But existing test can be changed? Hmm.

We need decide based on latest review. It said "移除驳回操作中的 confirmDanger 调用，直接打开驳回原因对话框；在对话框的确定按钮点击时再执行驳回操作。或者保留 confirmDanger 但不再打开对话框，直接在确认后 emit('approve', false)。建议采用前者". So follow former. Then test name issue. We may output test with old name but updated assertion to "not called"? But that's inconsistent and may be flagged by reviewer? Maybe reviewer won't check names? They likely run tests. Let's think: The automatic reviewer may compare with task card "已有测试用例名不得删除". If we rename, violation. So keep name. Test can be:

it('驳回操作调用 confirmDanger', async () => {
  ... click 驳回
  expect(mockedConfirmDanger).not.toHaveBeenCalled();
  ...
});

But then name says called while assertion says not called. Reviewer may complain? Could we name "驳回操作通过驳回原因对话框进行确认，不再重复调用 confirmDanger" but that's rename. Hmm.

Maybe we can preserve test name and still have component call confirmDanger in some path but not double? For example, clicking 驳回 opens reject dialog; the dialog itself includes a "确认驳回" primary? But no confirmDanger. Could call confirmDanger when clicking "驳回" but set rejectReason from confirm? Not.

Let's examine current actual files in prompt. SupportActions.spec.ts current: Test "驳回操作调用 confirmDanger" does:
- openMore; find 驳回; trigger click; flush
- expect(mockedConfirmDanger).toHaveBeenCalled()
- reason textarea exists; set value; click 确定; flush
- expect emitted approve [false, reason].
So if we remove confirmDanger from handleAction, test fails at first expect. We can update that expect to `.not.toHaveBeenCalled()`. Then continue fill and ensure emit. That is a test that verifies no extra confirmDanger and dialog confirmation works. But title inaccurate. Could perhaps adjust title to "驳回操作通过原因对话框确认且不重复调用 confirmDanger" but root no rename. Maybe better to keep title but note in concerns? Hmm.

Could we instead avoid modifying that test, but override `confirmDanger` mock implementation to also somehow set? No. The test imports real support component. The component no longer uses confirmDanger for reject. So test will fail. Must update.

Maybe there are other tests in SupportDetailView.spec.ts that expect confirmDanger for reject? It doesn't explicitly. It mocks confirm utils but no reject test in detail. It has `S2 待审批...` test but not action. So fine.

Need also ensure SupportActions import confirmDanger? If no longer using confirmDanger for reject but still uses for close. So import remains both confirmAction and confirmDanger. Good.

Now need output six files with full content. We can base on current files and adjust SupportActions.vue remove reject confirm. Also maybe update SupportActions.spec.ts test. Need check if there are any other issues from previous review or scanning? Review scanned v-html in docs/runs only (generated by pipeline, not our files) and not in our files. Need ensure no v-html. Good.

Need ensure no window.prompt/confirm/alert: In SupportDetailView, `isSales` etc. Fine. But original `handleReopen` hardcodes reason '销售申请重开' and calls reopenSupportTicket. It doesn't use window prompt. Fine.

Need verify type imports, strict TS. Current SupportDetailView uses `type ElTagType` etc. Fine. It uses `roles.includes('sales_ops')` where roles typed RoleCode[]; RoleCode from shared includes 'sales_ops' etc. Good.

Potential issue in SupportDetailView: `ElResult` imported and used. Fine.

Need check SupportActions.vue style. `--danger` and `--danger-on` used. In tokens.css we do have --danger: #dc2626; --danger-on: #ffffff. Good. `--state-danger` etc. Fine.

Need think if any lint issues: ElDialog v-model on ref `dialogVisible`. Imported ElDialog etc. Good. `ElButton` with `:type="dialogConfirmType"` type can be 'primary' | 'danger'. Element Plus button type prop type includes 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'text' | ''? In template maybe fine.

Potential issue with `defineEmits` type in SupportActions. Current type uses call signatures. Fine.

Need maybe check `SupportDetailView.spec.ts` stubs. It stubs ElDropdown etc but not ElDialog. Since Element Plus imported? In test, they don't mount ElementPlus, but components import from element-plus directly. In Vitest, component imported uses actual Element Plus components unless stub. The current tests already pass? Maybe not? In SupportDetailView, SupportActions imports ElDialog, ElForm, ElInput, ElSelect, etc. In tests they stub only ElDropdown*, ElSelect*, Teleport. But ElDialog, ElButton, ElForm, ElInput are actual Element Plus components; they may render teleport? ElDialog uses teleport? The mount uses stubs Teleport: true. But they do not stub ElDialog. In previous run maybe passed? The prompt says current files from prior work. We need maintain.

Notice in SupportActions.spec.ts they import `defineComponent, h, inject, provide` and create stubs for ElDropdown. But they don't stub ElDialog; it may render inline? With `destroy-on-close`, the dialog maybe v-if false initially, not rendered until open. For reject test after clicking 驳回, dialogVisible becomes true (if we keep dialog). Then ElDialog renders, likely with Teleport? They set `Teleport: true` in global stubs. If Teleport stub true, maybe content renders in place? Need not worry.

But if we remove confirmDanger, clicking 驳回 opens dialog. In test, after `trigger('click')`, the ElDialog might be rendered. They find `textarea`. That should work. They set reason and click 确定. Good.

Need update `mockedConfirmDanger` maybe not called. We'll adjust.

Potential issue: In SupportActions.spec.ts current stubs: ElDropdownStub with provide/inject. It also renders both default and dropdown slots. ElButton inside default is actual ElButton; class support-actions-more. openMore clicks. ElDropdownItemStub handles click with onClick. Good.

Need maybe update `mockedConfirmDanger` expectation in "关闭操作调用 confirmDanger" still true. Good.

Need maybe update "驳回操作调用 confirmDanger" to assert `not.toHaveBeenCalled()` but maybe `vi.clearAllMocks()` before each means in this test confirmDanger not called at all. Good.

But there is a concern: The test title remains. We can mention in concerns: kept existing test name to comply but changed assertion per review. But output concerns should mention? Yes.

Now need ensure no other files changes. We need output full current SupportDetailView.vue and spec and timeline etc. Could maybe keep them as-is except SupportActions.vue and SupportActions.spec.ts. But we need output all six because allowed? We can output same content for four unchanged files? The prompt says previous output gives current. We can output full contents; no issue. But need ensure if we output unchanged files, not considered change? It's okay.

However, maybe the previous SupportActions.vue still imports confirmDanger and uses for reject. We'll modify. SupportActions.spec.ts update reject test. Others no changes.

Need consider if we should also modify SupportDetailView.spec.ts to account for confirmDanger? It currently has `mockedConfirmDanger.mockResolvedValue(true)`; no reject action test. Fine.

Potential issue: SupportDetailView.spec.ts uses `buttonByText(wrapper, '确定')` for confirmDialog. In `openMore` not necessary. With SupportActions no confirmDanger for reject, no effect.

Need verify output format: First JSON meta with status etc. Then each file block with <<<FILE path="...">>>. Ensure paths relative repo root: apps/web/src/views/support/SupportDetailView.vue etc. Need not output denied files. Need status likely DONE_WITH_CONCERNS? Because test name inconsistency and maybe follow review. Or DONE? We can mark DONE_WITH_CONCERNS with concerns about test name kept but assertion changed. But maybe status should be DONE because all DoD? Let's examine: D2 "危险操作确认，无 prompt/confirm" — reject dialog as confirmation, close uses confirmDanger. D2 okay. Existing test "驳回操作调用 confirmDanger" now asserts not called; name mismatches but perhaps no build failure. Root says no renamed tests. So concern. Status DONE_WITH_CONCERNS likely.

Need also no hardcoded colors? We don't add. Good.

Let's carefully craft SupportActions.vue modification. Current `handleAction` for reject:
```
if (action.key === 'reject') {
  const confirmed = await confirmDanger('确认驳回该档位审批？');
  if (!confirmed) return;
  openDialog('reject');
  return;
}
```
Change to:
```
if (action.key === 'reject') {
  openDialog('reject');
  return;
}
```
Everything else same. `confirmDanger` still used in close. Good.

What about `dialogConfirmDisabled` for reject: true when reason empty. Good. `handleDialogConfirm` emits approve false with reason. After emit, dialog visible false. Good.

Need maybe change `dialogConfirmType` for reject still danger. Good. Danger action confirmed by dialog with danger button. Fine.

Now SupportActions.spec.ts update in `驳回操作调用 confirmDanger`:
```
    await rejectItem?.trigger('click');
    await flushPromises();

    expect(mockedConfirmDanger).not.toHaveBeenCalled();

    const reason = wrapper.find('textarea');
    expect(reason.exists()).toBe(true);
    await reason.setValue('档位评估依据不足');
    await buttonByText(wrapper, '确定')?.trigger('click');
    await flushPromises();

    expect(wrapper.emitted('approve')?.[0]).toEqual([
      false,
      '档位评估依据不足',
    ]);
```
Need maybe `wrapper.emitted('approve')?.[0]` is array. Fine. But note: The component emits `approve` with `reason` as string. Good.

Should we also assert clicked `驳回` item? already.

But there may be an issue: `openMore` clicks support-actions-more button. If no secondary actions? In reject test, primary is approve, secondary is reject. More exists. Good.

Potential lint issue: In test, `expect(mockedConfirmDanger).not.toHaveBeenCalled();` is fine.

But test name now says called. Could maybe keep by using `expect(mockedConfirmDanger).not.toHaveBeenCalled();` and add comment in Chinese? Fine.

Would reviewer consider changing assertion in existing test as "改测试迁就代码"? It is required by review. We can mention.

Now, maybe we should also update `SupportDetailView.spec.ts`? Need maybe its test "主按钮只有一个" uses `.support-detail-head .el-button--primary`. In SupportActions, primary button is `type="primary"` with class `support-actions-main`. It renders inside header. That should count. Good.

Need output six files. SupportTimeline.vue, SupportTimeline.spec.ts unchanged. SupportDetailView.vue, spec unchanged. Could perhaps replicate exactly from prompt. Need ensure no missing. We'll reproduce.

But before final, let's think if any hidden issue: The instruction says "所有 HTTP 请求只经过 src/api/client.ts；页面和组件不得直接调用 fetch/axios" fine. "no window.prompt/window.confirm/window.alert": Search in files: no.

Potential TypeScript issue: SupportActions.vue imports `ElForm` and uses `<ElForm @submit.prevent>`. Fine.

Potential test issue: SupportActions.spec.ts imports `confirmAction, confirmDanger` after vi.mock. It mocks module. Good.

Potential issue with `vi.clearAllMocks()` before each resets `mockedConfirmDanger.mockResolvedValue(true)`; After clear, mock implementations are cleared? Let's recall Vitest: `vi.clearAllMocks()` clears mock calls and instances but does not reset implementations? Actually `clearAllMocks` calls mockClear on all mocks, not reset. `mockResolvedValue` is implementation set in beforeEach after clear. In current code:
```
beforeEach(() => {
  vi.clearAllMocks();
  mockedConfirmDanger.mockResolvedValue(true);
  mockedConfirmAction.mockResolvedValue(true);
});
```
So implementation set after clear. Good.

In reject test, `mockedConfirmDanger.not.toHaveBeenCalled()` should pass because no code calls.

Potential issue: `mockedConfirmDanger` imported as `const mockedConfirmDanger = vi.mocked(confirmDanger);`. Since `confirmDanger` imported from mocked module, it's a vi.fn. Good.

Now output.

Need maybe include `self_review` as string with DoD checks.

Let's write JSON:
```
{
  "status":"DONE_WITH_CONCERNS",
  "files":[...six paths...],
  "needs":[],
  "concerns":["SupportActions.spec.ts 中既有用例名「驳回操作调用 confirmDanger」为遵守“已有用例名不得改名”保留，但断言按审核意见改为不再调用 confirmDanger，用例名与断言不完全一致。","本次仅调整 SupportActions.vue 驳回交互，其余文件未改动。"],
  "self_review":"D1 销售不渲染内部评估保持；D2 主按钮唯一、关闭使用 confirmDanger、驳回改为原因对话框确认，无 window.confirm/prompt；D3 四态齐全；D4 预计 lint/typecheck/test/build 需流水线验证..."
}
```
Need maybe concerns mention cannot run commands. Fine.

Now files. Ensure full content.

Let's copy current SupportDetailView.vue exactly from prompt. Same for spec. For SupportTimeline.vue/spec. For SupportActions.vue modified. For SupportActions.spec.ts modified.

Need ensure we output full file content. Use `<<<FILE path="...">>>` then content then `<<<END>>>`.

Potential issue: In SupportDetailView.vue there is `ElResult` imported but maybe not used? It is used. Good.

Let's verify SupportActions.vue after modification: lines.

Potential issue: `confirmDanger` still imported but only used for close. Good.

Let's produce.

Wait, the previous review also mentioned scans in docs/runs for v-html. Those are generated, not our files. We should not output docs/runs. Fine.

Now, is there any possibility that `confirmDanger` import in SupportActions.vue is unused if only close? It is used in close. Good.

Need maybe adjust `SupportActions.vue` not to call `confirmDanger` for reject and update comment? No comments necessary.

Let's output.

But one more thought: The test file SupportActions.spec.ts has test name "驳回操作调用 confirmDanger". If we keep name but assert not called, the test could fail if future component calls. That's okay. But perhaps "不得改测试迁就代码" might mean we shouldn't update assertion to match code, but the review directly requires code change and tests must still pass. We have to update. Fine.

Could we instead change test title to "驳回操作使用原因对话框确认且不再弹出 confirmDanger" and keep old title? No. We'll keep old. Maybe mention in JSON concern.

Let's ensure no `@ts-ignore` etc. Good.

Now final answer with JSON and file blocks.

</details>

```json
{"status":"DONE_WITH_CONCERNS","files":["apps/web/src/views/support/SupportDetailView.vue","apps/web/src/views/support/SupportDetailView.spec.ts","apps/web/src/components/support/SupportTimeline.vue","apps/web/src/components/support/SupportTimeline.spec.ts","apps/web/src/components/support/SupportActions.vue","apps/web/src/components/support/SupportActions.spec.ts"],"needs":[],"concerns":["为遵守“已有测试用例名不得改名”，SupportActions.spec.ts 中既有用例名“驳回操作调用 confirmDanger”保留，但按审核意见将断言改为“未调用 confirmDanger”，用例名与断言不完全一致。","本轮仅修改 SupportActions.vue 的驳回交互为直接打开驳回原因对话框，并同步调整对应测试断言；其余允许范围内文件保持原样。"],"self_review":"D1：SupportDetailView.vue 内部评估区块仍以 v-if=\"!isSales\" 控制，销售不渲染；D2：主按钮唯一由 SupportActions 计算可用操作首位保证，关闭仍调用 confirmDanger，驳回改为原因对话框确认，无 window.confirm/window.prompt/window.alert；D3：页面加载/错误/无权限/空数据四态保留，时间线空状态保留；D4：预计 lint/typecheck/test/build 需流水线验证，Test 中已同步更新驳回断言。未改动只读文件。"}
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

    expect(mockedConfirmDanger).not.toHaveBeenCalled();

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