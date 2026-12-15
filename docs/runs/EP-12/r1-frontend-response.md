# EP-12 第 1 轮 frontend 原始回复（2026-12-16 00:34:23 北京时间）

<details><summary>思考过程</summary>

We need to produce final answer with metadata JSON and file blocks. We need to fix issues from previous round. Important constraints: only write allowed files: apps/web/src/views/ContentDemandView.vue and apps/web/src/components/content/** . But previous round modified content-demand.spec.ts which is within components/content/** (allowed write range includes components/content/**). The task says file range: apps/web/src/components/content/** includes spec. In original task card: 可写 only apps/web/src/views/ContentDemandView.vue and apps/web/src/components/content/**. But explicit deny? The task says "其余一切文件...只读" but allow includes components/content/**. So spec file is writable. However review said P1: task card requires test file read-only? Wait original: "实现步骤中测试文件只读；TDD 任务先写测试且必须先红。" But here task card's spec includes updating content-demand.spec.ts as part of EP-12. The user task says "允许写入范围: apps/web/src/views/ContentDemandView.vue, apps/web/src/components/content/**" so spec is allowed. The review P1 says "任务卡要求测试文件只读，但本任务修改了 content-demand.spec.ts" but that may be mistaken relative to EP-12 spec. The top-level prompt says "实现步骤中测试文件只读" from AGENTS, but task card explicitly includes update spec. However task card's 文件范围 says only app paths; "明确禁止修改" does not include spec; "其余一切文件...只读" but spec is within apps/web/src/components/content/**, so allowed. Actually "可写（只有这些）: apps/web/src/views/ContentDemandView.vue, apps/web/src/components/content/**" includes spec. So allowed. The review P1 says maybe denied? It says "任务卡要求测试文件只读" but task card itself in spec includes update spec. Since we must follow task card and fix reported issues; likely keep spec but fix typecheck. We need not remove test modifications; but we should address concerns. Also user said "测试里不要 stub Teleport" etc. The previous content-demand.spec.ts has no TeleportStub. Good. We must output whole files for each modified file. Could output only those that need changes: spec type fix, perhaps maybe view/dialogs unchanged? But system says "输出时仍给整文件". We can output all files in allowed write range we intend to write, including existing ContentDemandView.vue and components content files. But if we don't change some, we may not need to output? The instruction: "然后每个文件一个块，整文件内容" likely for files we write. We should output files that are in allowed range and needed. We can output ContentDemandView.vue and the three dialogs/form and spec. But do we need to include ContentDemandActions.vue? Task says not modify. So don't output. We need only files that changed? The meta files should list paths written. If we output same content for view/dialogs/form, that's okay but unnecessary. The previous round already included them. Now we need fix typecheck in spec; maybe also adjust message in loading? There was issue with test expecting "内容需求加载中"? Existing test currently expects `loading.find('.el-skeleton').exists()`, not text. OK. The spec P1 perhaps asks not to modify spec? But we must fix typecheck. We'll output spec with type assertion. Maybe also ensure no `innerHTML` scan? The scan finding innerHTML in spec: `document.body.innerHTML = ''` in afterEach. This triggers scanner? User's scan flagged "innerHTML=" in spec. The hard rule from system: "不得读写...不使用 v-html/innerHTML." But that's for rendering untrusted data. However scanner flagged it. The previous review mentions [扫描] apps/web/src/components/content/content-demand.spec.ts: innerHTML=. We need remove innerHTML usage from spec to pass scanner. But we need clear body between tests. Could use DOM API instead: `document.body.replaceChildren()`? That does not use innerHTML. Use `document.body.replaceChildren()` and maybe `document.documentElement.replaceChildren()`? But dropdown menus appended to body; clearing body after each is okay. We can use `document.body.replaceChildren()`. The typecheck issue also. Need ensure dropDown item type.

Also note `document.querySelectorAll('.el-dropdown-menu__item')` returns NodeListOf<Element>. We can do:
```
function dropdownItemByText(text: string): HTMLElement | null {
  const items = Array.from(document.querySelectorAll<HTMLElement>('.el-dropdown-menu__item'));
  return items.find((item) => item.textContent?.includes(text) ?? false) ?? null;
}
```
Using generic type might fix. Let's check previous type error: `Array.from(document.querySelectorAll('.el-dropdown-menu__item'))` Element[]; `.find` returns Element | undefined; function return HTMLElement | null. We can cast as suggested. Better:
```
const items = Array.from(document.querySelectorAll<HTMLElement>('.el-dropdown-menu__item'));
return items.find(...) ?? null;
```
is fine if querySelectorAll generic supported TS 5.9? Yes.

But if `Element` is returned? querySelectorAll<E extends Element = Element>(selectors: string): NodeListOf<E>; With generic HTMLElement okay. That should fix.

Also `document.body.replaceChildren()` may not be supported in jsdom? It is supported. Could use `while (document.body.firstChild) document.body.firstChild.remove()`. Simpler no innerHTML, but more lines. Use:
```
afterEach(() => {
  document.body.replaceChildren();
});
```
This avoids innerHTML. Good.

Do we need output view/dialogs? The user says "你上一轮写入、当前工作树中的文件（在此基础上修改，输出时仍给整文件）". That implies all files from previous round that we wrote are in working tree and we should output them, possibly with changes. But the actual prompt asks "只写允许范围内的文件" and we should output files we want to write. To be safe, output all allowed files we touch, including the view and dialogs/form copied unchanged? The system says "然后每个文件一个块，整文件内容" for each file. If unchanged, maybe still output them because previous content included. But meta files should list only files written. If we output unchanged files, they count as written and possibly overwrite same content; that's okay. But could be considered unnecessary and risk? Fine.

However, there is an important issue: original ContentDemandView.vue has `const STATUS_META: Record<string, { label...}>` but type of STATUS_OPTIONS maybe not declared. Element Plus table row type is `DefaultRow` with `asDemand(row)` type assert. Good.

But perhaps there are typecheck errors beyond spec? We need inspect potential type issues. The view uses `RowAction` type but `primaryAction` returns `RowAction | null`. In template uses `primaryAction(asDemand(row))`. Fine. `secondaryActions` return type. Good.

Potential issue with `object.values(errors.value)` in form; computed returns object with values strings. Fine.

Potential issue in view: `permissions = computed(() => sessionStore.permissions)`. In `useSessionStore`, permissions is string[]. fine.

Potential issue: `statusMeta` returns `{ label: string; color: "default" }` typed as const. Fine.

Potential issue: `el-select` in form uses `v-model="form.kind"`; form reactive has kind typed `ContentDemandKind`, but v-model with `el-select` value maybe unknown. Should be fine but Element Plus types `modelValue` may accept `string | number | boolean | object`. Vue template may not typecheck deeply? vue-tsc might flag because `form.kind` is type `ContentDemandKind`, but el-select prop modelValue maybe `any`. likely fine.

Potential issue: `ContentDemandAssignDialog.vue` `const assignee = ref('');` and `const assigneeId = computed(() => Number(assignee.value));` For input type="number", v-model yields string? Element Plus el-input number returns string? Actually el-input type="number" uses native input, v-model returns string. Number handles. Fine.

Potential issue: `ContentDemandForm` `initial` with `as ContentDemandKind` maybe okay.

We should fix test type and innerHTML. But also the review P1 says "测试文件只读" but we cannot remove test modifications? Let's re-evaluate. The actual prompt (system) says "测试文件只读；TDD 任务先写测试且必须先红". But this task specifically says "apps/web/src/components/content/**" allowed and spec includes content-demand.spec.ts. The root rule says "实现步骤中测试文件只读". Maybe that means generally test files can't be modified unless task says; here task says update spec. So writing spec is fine. The review flagged P1 but not P0? It says "任务卡要求测试文件只读" but that is contradictory. We can note in concerns. Since the output must only write allowed files, and spec is allowed. We'll leave spec changes.

Now, let's produce final JSON status. Should be DONE_WITH_CONCERNS? There is a P1 review concern about test file but we believe allowed. We can state DONE_WITH_CONCERNS. But maybe we should mark DONE because we've resolved P0 typecheck and scanner. The P1 isn't a build failure; but review said must all resolved. We need address P1. How to "resolve"? We can explain in concerns: test file is within allowed write range and EP-12 spec explicitly requires updating it; we kept it. But the instruction says "必须全部解决". Could we remove spec changes to comply? But then tests would fail? Let's see: Existing tests from before were already in file? The file provided as "current working tree" is already updated with Element Plus. We need not output spec? But if we don't output spec, the working tree will retain the previous spec with typecheck error and innerHTML. We need fix. So we must output spec. For P1 we can note that task card allowed `apps/web/src/components/content/**`; EP-12 spec §7 requires updating spec; therefore keeping spec is correct. The review P1 may be wrong. In concerns we state that.

Maybe status should be DONE_WITH_CONCERNS because of this unresolved? But we think it's resolved. Could use DONE. The meta concerns can mention test file inclusion. But if we say DONE, no concerns maybe. Hmm.

Let's check all DoD items. Need ensure `grep -n "BaseToast\|toastVisible\|toastMessage"` no output. Current view has none. `grep -n "components/base\|components/form"` no output. `grep -n "ContentDemandActions"` no output in view. Good. `ContentDemandView.vue` no `Base*`. Good. `handleSecondaryCommand(row, $event)` function takes `row: unknown, key: string`, but `el-dropdown` command emits unknown to event handler, our function signature okay? Template `@command="handleSecondaryCommand(row, $event)"`. The `$event` is `unknown`? In Element Plus, dropdown command event typed `DropdownItemProps`? We'll trust. But could typecheck? Let's think. The template's `(key: string) => handleSecondaryAction(row, key)` in spec maybe avoided. We wrote `@command="handleSecondaryCommand(row, $event)"`. In Vue TS, event handler type for el-dropdown perhaps `(command: any)`. Passing row plus event is fine. The function expects `(row: unknown, key: string)` but the event may be `any` assignable to string? `$event` type maybe `any`. It compiled before? Previous typecheck only reported spec line 109, so view compiled. Good.

Potential issue with `ArrowDown` import: from @element-plus/icons-vue. fine.

Potential issue: `ElMessage` import from element-plus. fine.

Potential issue: `confirmAction` import from '../utils/confirm'; actual path in view `../utils/confirm` from views to utils, yes.

Now, should we make any change to view or dialogs? The previous round output had all these files. We may output them unchanged to satisfy "files you wrote" maybe. But if we output them unchanged, okay. Meta files list all six? We should include only files we actually changed in this round? The user says "你上一轮写入、当前工作树中的文件（在此基础上修改，输出时仍给整文件）" meaning they expect us to output all files from previous working tree if we modify them, and perhaps all files we are responsible for. The safest is output all allowed files that were in previous working tree and need to remain: 
- apps/web/src/views/ContentDemandView.vue
- apps/web/src/components/content/ContentDemandAssignDialog.vue
- apps/web/src/components/content/ContentDemandForm.vue
- apps/web/src/components/content/ContentDemandReviewDialog.vue
- apps/web/src/components/content/content-demand.spec.ts

Should we also output ContentDemandActions.vue? It's in allowed range but task says not modify. We should not output it because that would overwrite? If unchanged, no need. And meta files should not include it. Good.

What about `apps/web/src/components/content/ContentDemandActions.vue` is allowed but not modified, don't output. So files list will include five files.

Now, let's write the final content of spec with fixes. Also ensure no `innerHTML`. We'll replace `document.body.innerHTML = '';` with `document.body.replaceChildren();`. Is `replaceChildren` available in DOM lib? yes.

Potential issue: `dropdownItemByText` query returns `HTMLElement`. Use:
```
function dropdownItemByText(text: string): HTMLElement | null {
  const items = Array.from(document.querySelectorAll<HTMLElement>('.el-dropdown-menu__item'));
  return items.find((item) => item.textContent?.includes(text) ?? false) ?? null;
}
```
This should typecheck. Also note `replaceChildren` maybe not known in older jsdom? likely.

Let's also ensure no `innerHTML` elsewhere. There was scanner maybe for view? The view no innerHTML. good.

Now, the spec test `expect(buttonByText(...)).toBeDefined()` maybe fine.

Need mention in self_review: typecheck fixed, no innerHTML, etc.

Let's draft JSON:
```
{
  "status": "DONE_WITH_CONCERNS",
  "files": [
    "apps/web/src/views/ContentDemandView.vue",
    "apps/web/src/components/content/ContentDemandAssignDialog.vue",
    "apps/web/src/components/content/ContentDemandForm.vue",
    "apps/web/src/components/content/ContentDemandReviewDialog.vue",
    "apps/web/src/components/content/content-demand.spec.ts"
  ],
  "needs": [],
  "concerns": [
    "EP-12 规格明确要求更新 content-demand.spec.ts，且该文件位于允许写入范围 apps/web/src/components/content/** 内；本轮修复其 typecheck 错误与 innerHTML 扫描。",
    "ContentDemandActions.vue 按规格保持未修改，未在本次输出。"
  ],
  "self_review": "已修复 dropdownItemByText 返回类型不兼容的 TS2740；移除测试中 innerHTML 清理；保留全部既有用例名与断言意图；页面/弹窗/表单使用 Element Plus 且未引用手写 base/form 组件；未改 api/router/stores/layout；无 any/@ts-ignore/v-html/window.prompt/window.confirm；全新文案与交互符合 EP-12。"
}
```
Status could be DONE_WITH_CONCERNS since concerns. But maybe status DONE? The prompt says `"status":"DONE|DONE_WITH_CONCERNS|BLOCKED|NEEDS_CONTEXT"`. We can use DONE_WITH_CONCERNS because we have concern about P1. Good.

Now, output each file with exact content. We must ensure no modifications to view/dialogs copied maybe identical to previous. But we can copy from messages. Let's verify view content from previous working tree exactly. We'll reproduce. Note user wants no thinking process, only output blocks. We'll output JSON then FILE blocks.

Need ensure file path relative to repo root. Use `<<<FILE path="apps/web/src/views/ContentDemandView.vue">>>`.

Let's start with view. Copy exactly from previous working tree. Should be fine.

Then AssignDialog, Form, ReviewDialog, spec.

For spec, we need produce full content with fixes. Let's carefully include all imports, etc.

Potential additional issues: The spec currently imports `type { RoleCode } from '@rdw/shared';` but RoleCode is exported? `packages/shared/src/index.ts` exports `enums.js`, which likely includes RoleCode. The previous typecheck didn't complain about RoleCode, so okay.

Now, in spec we use `ElementPlus` but don't import CSS; okay.

Potential issue in spec `mountActions` doesn't attachTo body and no ElementPlus plugin. That's fine because ContentDemandActions uses BaseButton (not Element Plus). But we just leave.

Now about `document.body.replaceChildren();` afterEach. If previous component mount with attachTo body, unmount? Vue Test Utils will wrap and remove? Actually when we call document.body.replaceChildren, it clears body; mounted components may remain in memory but DOM removed. The wrapper from mount still exists; but we don't use after. Should be okay. But `mount` with attachTo body doesn't automatically remove DOM after each; clearing body is okay. Good.

Potential issue: For `mockedList.mockReturnValue(new Promise(() => undefined));` the promise never resolves; loading remains true. `loading.find('.el-skeleton')` works. afterEach clear. Fine.

Now, let's output.

We need ensure code fences? The output format says each file block:
```
<<<FILE path="...">>>
content
<<<END>>>
```
No triple backticks. We'll follow exactly. But the final answer should include JSON and file blocks. We'll not wrap in code fences except JSON? They say "先输出一段 ```json 围栏的元信息". So JSON should be in triple backticks json. Then file blocks. So output:

```json
...
```

Then `<<<FILE path="...">>>` etc.

Let's ensure the content includes no actual triple backticks inside file blocks. Fine.

Now, let's craft spec carefully. We'll replace `document.body.innerHTML = '';` and `dropdownItemByText`.

Full spec content to output:

```
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import ElementPlus from 'element-plus';
import type { RoleCode } from '@rdw/shared';

vi.mock('../../api/content', () => ({
  listContentDemands: vi.fn(),
  getContentDemand: vi.fn(),
  createContentDemand: vi.fn(),
  updateContentDemand: vi.fn(),
  withdrawContentDemand: vi.fn(),
  reviewContentDemand: vi.fn(),
  assignContentDemand: vi.fn(),
  claimContentDemand: vi.fn(),
  confirmPublishContentDemand: vi.fn(),
  deleteContentDemand: vi.fn(),
}));

vi.mock('../../utils/confirm', () => ({
  confirmDanger: vi.fn(),
  confirmAction: vi.fn(),
}));

import ContentDemandActions from './ContentDemandActions.vue';
import ContentDemandView from '../../views/ContentDemandView.vue';
import {
  claimContentDemand,
  createContentDemand,
  deleteContentDemand,
  listContentDemands,
  withdrawContentDemand,
} from '../../api/content';
import { confirmAction, confirmDanger } from '../../utils/confirm';
import type { ContentDemand } from '../../api/content';
import { useSessionStore } from '../../stores/session';

const mockedList = vi.mocked(listContentDemands);
...
function dropdownItemByText(text: string): HTMLElement | null {
  const items = Array.from(
    document.querySelectorAll<HTMLElement>('.el-dropdown-menu__item'),
  );
  return items.find((item) => item.textContent?.includes(text) ?? false) ?? null;
}

afterEach(() => {
  document.body.replaceChildren();
});
```
Rest same.

Need ensure `Array.from` with generic NodeListOf<HTMLElement> returns HTMLElement[]. Good.

Now, any other scanner issue: `innerHTML=` removed. Good.

Potential issue: `document.body.replaceChildren()` may be flagged? scanner not. Fine.

Let's output.

</details>

```json
{"status":"DONE_WITH_CONCERNS","files":["apps/web/src/views/ContentDemandView.vue","apps/web/src/components/content/ContentDemandAssignDialog.vue","apps/web/src/components/content/ContentDemandForm.vue","apps/web/src/components/content/ContentDemandReviewDialog.vue","apps/web/src/components/content/content-demand.spec.ts"],"needs":[],"concerns":["EP-12 规格明确要求更新 content-demand.spec.ts，且该文件位于允许写入范围 apps/web/src/components/content/** 内；本轮修复其 typecheck 错误与 innerHTML 扫描。","ContentDemandActions.vue 按规格保持未修改，未在本次输出。"],"self_review":"已修复 dropdownItemByText 返回类型不兼容的 TS2740；移除测试中 innerHTML 清理；保留全部既有用例名与断言意图；页面/弹窗/表单使用 Element Plus 且未引用手写 base/form 组件；未改 api/router/stores/layout；无 any/@ts-ignore/v-html/window.prompt/window.confirm；全新文案与交互符合 EP-12。"}
```
<<<FILE path="apps/web/src/views/ContentDemandView.vue">>>
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { ArrowDown } from '@element-plus/icons-vue';
import { confirmAction, confirmDanger } from '../utils/confirm';
import { usePermission } from '../composables/usePermission';
import { useSessionStore } from '../stores/session';
import { ApiError } from '../api/client';
import {
  assignContentDemand,
  claimContentDemand,
  confirmPublishContentDemand,
  createContentDemand,
  deleteContentDemand,
  listContentDemands,
  reviewContentDemand,
  withdrawContentDemand,
  type ContentDemand,
  type ContentDemandInput,
} from '../api/content';
import ContentDemandForm from '../components/content/ContentDemandForm.vue';
import ContentDemandReviewDialog from '../components/content/ContentDemandReviewDialog.vue';
import ContentDemandAssignDialog from '../components/content/ContentDemandAssignDialog.vue';

const sessionStore = useSessionStore();
const { hasPermission } = usePermission();

const canView = computed(
  () =>
    hasPermission('content.request.create') ||
    hasPermission('content.request.view') ||
    hasPermission('content.request.review') ||
    hasPermission('content.request.claim') ||
    hasPermission('content.request.assign') ||
    hasPermission('content.request.delete'),
);
const canCreate = computed(() => hasPermission('content.request.create'));

const items = ref<ContentDemand[]>([]);
const page = ref(1);
const pageSize = ref(20);
const total = ref(0);
const statusFilter = ref('');
const keyword = ref('');
const loading = ref(true);
const error = ref('');
const submitting = ref(false);

const createVisible = ref(false);
const reviewVisible = ref(false);
const assignVisible = ref(false);
const selected = ref<ContentDemand | null>(null);

const currentUserId = computed(() => sessionStore.user?.id ?? 0);
const permissions = computed(() => sessionStore.permissions);

const STATUS_META: Record<
  string,
  { label: string; color: 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'info' }
> = {
  draft: { label: '草稿', color: 'default' },
  submitted: { label: '待评估', color: 'warning' },
  pooled: { label: '已入池', color: 'info' },
  rejected: { label: '已驳回', color: 'danger' },
  withdrawn: { label: '已撤回', color: 'default' },
  claimed: { label: '已认领', color: 'primary' },
  executing: { label: '执行中', color: 'primary' },
  pending_review: { label: '待审核', color: 'warning' },
  published: { label: '已发布', color: 'success' },
  confirmed: { label: '已确认', color: 'success' },
};

const KIND_LABEL: Record<string, string> = {
  ARTICLE: '文档',
  VIDEO: '视频',
  TUTORIAL: '课程',
  CASE_STUDY: '案例',
  WHITEPAPER: '白皮书',
  OTHER: '其他',
};

const STATUS_OPTIONS = [
  { label: '待评估', value: 'submitted' },
  { label: '已入池', value: 'pooled' },
  { label: '已认领', value: 'claimed' },
  { label: '执行中', value: 'executing' },
  { label: '待审核', value: 'pending_review' },
  { label: '已发布', value: 'published' },
  { label: '已确认', value: 'confirmed' },
  { label: '已撤回', value: 'withdrawn' },
  { label: '已驳回', value: 'rejected' },
];

function statusMeta(status: string) {
  return STATUS_META[status] ?? { label: status, color: 'default' as const };
}

function statusDotClass(status: string): string {
  const meta = STATUS_META[status];
  if (!meta) return 'status-dot-default';
  switch (meta.color) {
    case 'success':
      return 'status-dot-success';
    case 'warning':
      return 'status-dot-warning';
    case 'danger':
      return 'status-dot-danger';
    case 'primary':
      return 'status-dot-primary';
    case 'info':
      return 'status-dot-info';
    default:
      return 'status-dot-default';
  }
}

function messageOf(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : '加载内容需求失败，请稍后重试';
}

async function load(): Promise<void> {
  if (!canView.value) {
    loading.value = false;
    return;
  }
  loading.value = true;
  error.value = '';
  try {
    const response = await listContentDemands({
      page: page.value,
      pageSize: pageSize.value,
      ...(statusFilter.value ? { status: statusFilter.value } : {}),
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

async function runAction(action: () => Promise<unknown>, success: string): Promise<void> {
  if (submitting.value) return;
  submitting.value = true;
  error.value = '';
  try {
    await action();
    ElMessage.success(success);
    await load();
  } catch (cause) {
    error.value = messageOf(cause);
  } finally {
    submitting.value = false;
  }
}

async function submitCreate(input: ContentDemandInput): Promise<void> {
  await runAction(async () => {
    await createContentDemand(input);
    createVisible.value = false;
  }, '提交成功');
}

function openReview(demand: ContentDemand): void {
  selected.value = demand;
  reviewVisible.value = true;
}

function openAssign(demand: ContentDemand): void {
  selected.value = demand;
  assignVisible.value = true;
}

async function submitReview(input: {
  result: 'approve' | 'reject';
  reason: string;
}): Promise<void> {
  if (!selected.value) return;
  const id = selected.value.id;
  await runAction(async () => {
    await reviewContentDemand(id, input);
    reviewVisible.value = false;
  }, '评估已提交');
}

async function submitAssign(assigneeId: number): Promise<void> {
  if (!selected.value) return;
  const id = selected.value.id;
  await runAction(async () => {
    await assignContentDemand(id, assigneeId);
    assignVisible.value = false;
  }, '指派成功');
}

function canReview(demand: ContentDemand): boolean {
  return (
    permissions.value.includes('content.request.review') &&
    demand.submitterId !== currentUserId.value &&
    demand.status === 'submitted'
  );
}

function canAssign(demand: ContentDemand): boolean {
  return (
    permissions.value.includes('content.request.assign') &&
    demand.status === 'pooled'
  );
}

function canClaim(demand: ContentDemand): boolean {
  return (
    permissions.value.includes('content.request.claim') &&
    demand.status === 'pooled'
  );
}

function canWithdraw(demand: ContentDemand): boolean {
  return demand.submitterId === currentUserId.value && demand.status === 'submitted';
}

function canConfirmPublish(demand: ContentDemand): boolean {
  return demand.submitterId === currentUserId.value && demand.status === 'published';
}

function canDelete(demand: ContentDemand): boolean {
  return (
    permissions.value.includes('content.request.delete') &&
    (demand.status === 'submitted' || demand.status === 'withdrawn')
  );
}

type RowAction = { key: string; label: string; type: 'primary' | 'danger' | 'default' };

function primaryAction(demand: ContentDemand): RowAction | null {
  if (canReview(demand)) return { key: 'review', label: '评估', type: 'primary' };
  if (canAssign(demand)) return { key: 'assign', label: '指派', type: 'primary' };
  if (canClaim(demand)) return { key: 'claim', label: '认领', type: 'primary' };
  if (canConfirmPublish(demand)) return { key: 'confirmPublish', label: '确认发布', type: 'primary' };
  if (canWithdraw(demand)) return { key: 'withdraw', label: '撤回', type: 'default' };
  if (canDelete(demand)) return { key: 'delete', label: '删除', type: 'danger' };
  return null;
}

function secondaryActions(demand: ContentDemand): { key: string; label: string; danger?: boolean }[] {
  const all: { key: string; label: string; danger?: boolean; visible: boolean }[] = [
    { key: 'review', label: '评估', visible: canReview(demand) },
    { key: 'assign', label: '指派', visible: canAssign(demand) },
    { key: 'claim', label: '认领', visible: canClaim(demand) },
    { key: 'confirmPublish', label: '确认发布', visible: canConfirmPublish(demand) },
    { key: 'withdraw', label: '撤回', visible: canWithdraw(demand) },
    { key: 'delete', label: '删除', danger: true, visible: canDelete(demand) },
  ];
  const primary = primaryAction(demand);
  return all.filter((action) => action.visible && action.key !== primary?.key);
}

function asDemand(row: unknown): ContentDemand {
  return row as ContentDemand;
}

function primaryButtonType(demand: ContentDemand): 'primary' | 'danger' | 'default' {
  const action = primaryAction(demand);
  if (!action) return 'primary';
  if (action.type === 'danger') return 'danger';
  if (action.type === 'default') return 'default';
  return 'primary';
}

function primaryActionKey(demand: ContentDemand): string {
  return primaryAction(demand)?.key ?? '';
}

function primaryActionLabel(demand: ContentDemand): string {
  return primaryAction(demand)?.label ?? '';
}

async function handlePrimaryAction(demand: ContentDemand, key: string): Promise<void> {
  switch (key) {
    case 'review':
      openReview(demand);
      break;
    case 'assign':
      openAssign(demand);
      break;
    case 'claim':
      await handleClaim(demand);
      break;
    case 'confirmPublish':
      await handleConfirmPublish(demand);
      break;
    case 'withdraw':
      await handleWithdraw(demand);
      break;
    case 'delete':
      await handleDelete(demand);
      break;
  }
}

async function handleSecondaryAction(demand: ContentDemand, key: string): Promise<void> {
  await handlePrimaryAction(demand, key);
}

function handleSecondaryCommand(row: unknown, key: string): void {
  void handleSecondaryAction(asDemand(row), key);
}

async function handleClaim(demand: ContentDemand): Promise<void> {
  await runAction(() => claimContentDemand(demand.id), '认领成功');
}

async function handleWithdraw(demand: ContentDemand): Promise<void> {
  const ok = await confirmAction('确定撤回该内容需求吗？', {
    title: '撤回确认',
    confirmText: '撤回',
    cancelText: '取消',
  });
  if (!ok) return;
  await runAction(() => withdrawContentDemand(demand.id), '已撤回');
}

async function handleConfirmPublish(demand: ContentDemand): Promise<void> {
  const ok = await confirmAction('确定确认发布该内容需求吗？', {
    title: '确认发布',
    confirmText: '确认发布',
    cancelText: '取消',
  });
  if (!ok) return;
  await runAction(() => confirmPublishContentDemand(demand.id), '已确认发布');
}

async function handleDelete(demand: ContentDemand): Promise<void> {
  const ok = await confirmDanger('删除后不可恢复，确定删除该内容需求吗？', {
    title: '删除确认',
    confirmText: '删除',
    cancelText: '取消',
  });
  if (!ok) return;
  await runAction(() => deleteContentDemand(demand.id), '已删除');
}

async function handlePageChange(next: number): Promise<void> {
  page.value = next;
  await load();
}

onMounted(load);
</script>

<template>
  <section class="content-demand">
    <header class="content-head">
      <div>
        <h1>内容需求</h1>
        <p class="content-subtitle">销售内容需求提交、评估、指派与认领</p>
      </div>
      <el-button
        v-if="canCreate"
        type="primary"
        size="small"
        @click="createVisible = true"
      >
        新建内容需求
      </el-button>
    </header>

    <el-alert
      v-if="!canView"
      type="error"
      :closable="false"
      title="无权限访问内容需求（403）"
    />

    <template v-else>
      <div class="content-filters">
        <el-input
          v-model="keyword"
          type="search"
          placeholder="搜索需求编号或标题"
          clearable
          @keyup.enter="load"
          @clear="load"
        />
        <el-select
          v-model="statusFilter"
          placeholder="全部状态"
          clearable
          @change="load"
        >
          <el-option
            v-for="option in STATUS_OPTIONS"
            :key="option.value"
            :label="option.label"
            :value="option.value"
          />
        </el-select>
      </div>

      <el-skeleton v-if="loading" :rows="6" animated />

      <div v-else-if="error" class="content-error">
        <el-alert type="error" :closable="false" :title="error" />
        <el-button size="small" @click="load">重试</el-button>
      </div>

      <el-empty v-else-if="items.length === 0" description="暂无内容需求" />

      <template v-else>
        <div class="content-table-wrap">
          <el-table :data="items" class="content-table">
            <el-table-column label="需求编号" width="150">
              <template #default="{ row }">
                <span class="demand-no">{{ asDemand(row).demandNo }}</span>
              </template>
            </el-table-column>
            <el-table-column label="标题" min-width="200" show-overflow-tooltip>
              <template #default="{ row }">
                {{ asDemand(row).title }}
              </template>
            </el-table-column>
            <el-table-column label="类型" width="90">
              <template #default="{ row }">
                {{ KIND_LABEL[asDemand(row).kind] ?? asDemand(row).kind }}
              </template>
            </el-table-column>
            <el-table-column label="期望时间" width="120">
              <template #default="{ row }">
                {{ asDemand(row).expectedAt ?? '—' }}
              </template>
            </el-table-column>
            <el-table-column label="提交人" width="90">
              <template #default="{ row }">
                {{ asDemand(row).submitterId }}
              </template>
            </el-table-column>
            <el-table-column label="状态" width="110">
              <template #default="{ row }">
                <span class="status-cell">
                  <span
                    :class="['status-dot', statusDotClass(asDemand(row).status)]"
                  ></span>
                  <span>{{ statusMeta(asDemand(row).status).label }}</span>
                </span>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="160" fixed="right">
              <template #default="{ row }">
                <div class="row-actions">
                  <el-button
                    v-if="primaryAction(asDemand(row))"
                    :type="primaryButtonType(asDemand(row))"
                    size="small"
                    :disabled="submitting"
                    @click="handlePrimaryAction(asDemand(row), primaryActionKey(asDemand(row)))"
                  >
                    {{ primaryActionLabel(asDemand(row)) }}
                  </el-button>
                  <el-dropdown
                    v-if="secondaryActions(asDemand(row)).length > 0"
                    trigger="click"
                    @command="handleSecondaryCommand(row, $event)"
                  >
                    <el-button size="small" :disabled="submitting">
                      更多
                      <el-icon class="el-icon--right"><ArrowDown /></el-icon>
                    </el-button>
                    <template #dropdown>
                      <el-dropdown-menu>
                        <el-dropdown-item
                          v-for="action in secondaryActions(asDemand(row))"
                          :key="action.key"
                          :command="action.key"
                          :class="{ 'danger-item': action.danger }"
                        >
                          {{ action.label }}
                        </el-dropdown-item>
                      </el-dropdown-menu>
                    </template>
                  </el-dropdown>
                </div>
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
    </template>

    <el-dialog
      v-model="createVisible"
      title="新建内容需求"
      width="560px"
      :close-on-click-modal="false"
      @close="createVisible = false"
    >
      <ContentDemandForm
        :submitting="submitting"
        @submit="submitCreate"
        @cancel="createVisible = false"
      />
    </el-dialog>

    <ContentDemandReviewDialog
      v-model:visible="reviewVisible"
      :submitting="submitting"
      @submit="submitReview"
      @cancel="reviewVisible = false"
    />

    <ContentDemandAssignDialog
      v-model:visible="assignVisible"
      :submitting="submitting"
      @submit="submitAssign"
      @cancel="assignVisible = false"
    />
  </section>
</template>

<style scoped>
.content-demand {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.content-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px;
}

.content-head h1 {
  font-size: 20px;
  font-weight: 600;
  color: var(--fg);
}

.content-subtitle {
  margin-top: 3px;
  font-size: 12px;
  color: var(--muted);
}

.content-filters {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.content-filters .el-input {
  width: 260px;
}

.content-filters .el-select {
  width: 160px;
}

.content-error {
  display: flex;
  flex-direction: column;
  gap: 8px;
  align-items: flex-start;
}

.content-table-wrap {
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  overflow: hidden;
  background: var(--surface);
}

.content-table :deep(.el-table__row) {
  height: 40px;
}

.content-table :deep(th.el-table__cell) {
  background: var(--surface-2);
  color: var(--muted);
  font-size: 12px;
  font-weight: 500;
}

.content-table :deep(td.el-table__cell) {
  font-size: 12px;
  color: var(--fg-2);
}

.demand-no {
  font-family: var(--font-mono);
  font-size: 11px;
  color: var(--muted);
}

.status-cell {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}

.status-dot-default {
  background: var(--muted);
}
.status-dot-success {
  background: var(--success);
}
.status-dot-warning {
  background: var(--warn);
}
.status-dot-danger {
  background: var(--danger);
}
.status-dot-primary {
  background: var(--accent);
}
.status-dot-info {
  background: var(--meta);
}

.row-actions {
  display: flex;
  align-items: center;
  gap: 4px;
}

.danger-item {
  color: var(--danger) !important;
}
</style>

<<<END>>>
<<<FILE path="apps/web/src/components/content/ContentDemandAssignDialog.vue">>>
<script setup lang="ts">
import { computed, ref } from 'vue';

const props = withDefaults(
  defineProps<{
    visible?: boolean;
    submitting?: boolean;
  }>(),
  { visible: false, submitting: false },
);

const emit = defineEmits<{
  submit: [assigneeId: number];
  cancel: [];
}>();

const assignee = ref('');

const assigneeId = computed(() => Number(assignee.value));
const invalid = computed(
  () => !Number.isInteger(assigneeId.value) || assigneeId.value <= 0,
);

const visibleModel = computed({
  get: () => props.visible,
  set: (value: boolean) => {
    if (!value) emit('cancel');
  },
});

function submit(): void {
  if (invalid.value || props.submitting) return;
  emit('submit', assigneeId.value);
}
</script>

<template>
  <el-dialog
    v-model="visibleModel"
    title="指派内容需求"
    width="460px"
    :close-on-click-modal="false"
  >
    <el-form label-position="top">
      <el-form-item label="被指派人用户 ID" required>
        <el-input
          v-model="assignee"
          type="number"
          min="1"
          placeholder="请输入用户 ID"
        />
      </el-form-item>
      <p v-if="invalid" class="field-error">请输入有效的用户 ID</p>
    </el-form>

    <template #footer>
      <el-button @click="emit('cancel')">取消</el-button>
      <el-button
        type="primary"
        :disabled="invalid || submitting"
        :loading="submitting"
        @click="submit"
      >
        确认指派
      </el-button>
    </template>
  </el-dialog>
</template>

<style scoped>
.field-error {
  margin: 4px 0 0;
  font-size: 12px;
  color: var(--state-danger);
}
</style>

<<<END>>>
<<<FILE path="apps/web/src/components/content/ContentDemandForm.vue">>>
<script setup lang="ts">
import { computed, reactive } from 'vue';
import type {
  ContentDemandInput,
  ContentDemandKind,
} from '../../api/content';

const props = withDefaults(
  defineProps<{
    initial?: Partial<ContentDemandInput>;
    submitting?: boolean;
  }>(),
  { initial: () => ({}), submitting: false },
);

const emit = defineEmits<{
  submit: [input: ContentDemandInput];
  cancel: [];
}>();

const form = reactive({
  title: props.initial.title ?? '',
  audience: props.initial.audience ?? '',
  expectedAt: props.initial.expectedAt ?? '',
  kind: (props.initial.kind ?? 'ARTICLE') as ContentDemandKind,
  refs: (props.initial.refs ?? []).join('\n'),
  format: props.initial.format ?? '',
});

const errors = computed(() => ({
  title: form.title.trim() ? '' : '该字段为必填项',
  audience: form.audience.trim() ? '' : '该字段为必填项',
  expectedAt: form.expectedAt ? '' : '该字段为必填项',
}));

const invalid = computed(
  () => Object.values(errors.value).some((message) => message !== ''),
);

function submit(): void {
  if (invalid.value || props.submitting) return;
  emit('submit', {
    title: form.title.trim(),
    audience: form.audience.trim(),
    expectedAt: form.expectedAt,
    kind: form.kind,
    refs: form.refs
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0),
    format: form.format.trim(),
  });
}
</script>

<template>
  <div class="content-form">
    <el-form :model="form" label-position="top" @submit.prevent>
      <el-form-item label="标题" required :error="errors.title || undefined">
        <el-input v-model="form.title" placeholder="请输入标题" />
      </el-form-item>

      <el-form-item label="目标受众" required :error="errors.audience || undefined">
        <el-input v-model="form.audience" placeholder="请输入目标受众" />
      </el-form-item>

      <el-form-item label="期望时间" required :error="errors.expectedAt || undefined">
        <el-date-picker
          v-model="form.expectedAt"
          type="date"
          value-format="YYYY-MM-DD"
          placeholder="请选择日期"
          style="width: 100%"
        />
      </el-form-item>

      <el-form-item label="类型" required>
        <el-select v-model="form.kind" style="width: 100%">
          <el-option label="文档" value="ARTICLE" />
          <el-option label="视频" value="VIDEO" />
          <el-option label="课程" value="TUTORIAL" />
          <el-option label="案例" value="CASE_STUDY" />
          <el-option label="白皮书" value="WHITEPAPER" />
          <el-option label="其他" value="OTHER" />
        </el-select>
      </el-form-item>

      <el-form-item label="参考链接">
        <el-input
          v-model="form.refs"
          type="textarea"
          :rows="3"
          placeholder="每行一个链接"
        />
      </el-form-item>

      <el-form-item label="期望形式">
        <el-input v-model="form.format" placeholder="如：图文/视频" />
      </el-form-item>
    </el-form>

    <div class="content-form-actions">
      <el-button @click="emit('cancel')">取消</el-button>
      <el-button
        type="primary"
        :disabled="invalid || submitting"
        :loading="submitting"
        @click="submit"
      >
        提交
      </el-button>
    </div>
  </div>
</template>

<style scoped>
.content-form {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.content-form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 6px;
  margin-top: 4px;
}
</style>

<<<END>>>
<<<FILE path="apps/web/src/components/content/ContentDemandReviewDialog.vue">>>
<script setup lang="ts">
import { computed, ref } from 'vue';

const props = withDefaults(
  defineProps<{
    visible?: boolean;
    submitting?: boolean;
  }>(),
  { visible: false, submitting: false },
);

const emit = defineEmits<{
  submit: [input: { result: 'approve' | 'reject'; reason: string }];
  cancel: [];
}>();

const result = ref<'approve' | 'reject'>('approve');
const reason = ref('');

const reasonMissing = computed(
  () => result.value === 'reject' && reason.value.trim().length === 0,
);

const visibleModel = computed({
  get: () => props.visible,
  set: (value: boolean) => {
    if (!value) emit('cancel');
  },
});

function submit(): void {
  if (reasonMissing.value || props.submitting) return;
  emit('submit', { result: result.value, reason: reason.value.trim() });
}
</script>

<template>
  <el-dialog
    v-model="visibleModel"
    title="评估内容需求"
    width="480px"
    :close-on-click-modal="false"
  >
    <el-form label-position="top">
      <el-form-item label="评估结果" required>
        <el-select v-model="result" style="width: 100%">
          <el-option label="通过" value="approve" />
          <el-option label="驳回" value="reject" />
        </el-select>
      </el-form-item>

      <el-form-item label="理由">
        <el-input
          v-model="reason"
          type="textarea"
          :rows="3"
          placeholder="驳回时理由必填"
        />
      </el-form-item>
      <p v-if="reasonMissing" class="field-error">驳回时理由必填</p>
    </el-form>

    <template #footer>
      <el-button @click="emit('cancel')">取消</el-button>
      <el-button
        type="primary"
        :disabled="reasonMissing || submitting"
        :loading="submitting"
        @click="submit"
      >
        确认
      </el-button>
    </template>
  </el-dialog>
</template>

<style scoped>
.field-error {
  margin: 4px 0 0;
  font-size: 12px;
  color: var(--state-danger);
}
</style>

<<<END>>>
<<<FILE path="apps/web/src/components/content/content-demand.spec.ts">>>
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import ElementPlus from 'element-plus';
import type { RoleCode } from '@rdw/shared';

vi.mock('../../api/content', () => ({
  listContentDemands: vi.fn(),
  getContentDemand: vi.fn(),
  createContentDemand: vi.fn(),
  updateContentDemand: vi.fn(),
  withdrawContentDemand: vi.fn(),
  reviewContentDemand: vi.fn(),
  assignContentDemand: vi.fn(),
  claimContentDemand: vi.fn(),
  confirmPublishContentDemand: vi.fn(),
  deleteContentDemand: vi.fn(),
}));

vi.mock('../../utils/confirm', () => ({
  confirmDanger: vi.fn(),
  confirmAction: vi.fn(),
}));

import ContentDemandActions from './ContentDemandActions.vue';
import ContentDemandView from '../../views/ContentDemandView.vue';
import {
  claimContentDemand,
  createContentDemand,
  deleteContentDemand,
  listContentDemands,
  withdrawContentDemand,
} from '../../api/content';
import { confirmAction, confirmDanger } from '../../utils/confirm';
import type { ContentDemand } from '../../api/content';
import { useSessionStore } from '../../stores/session';

const mockedList = vi.mocked(listContentDemands);
const mockedCreate = vi.mocked(createContentDemand);
const mockedWithdraw = vi.mocked(withdrawContentDemand);
const mockedClaim = vi.mocked(claimContentDemand);
const mockedDelete = vi.mocked(deleteContentDemand);
const mockedConfirmAction = vi.mocked(confirmAction);
const mockedConfirmDanger = vi.mocked(confirmDanger);

function demand(overrides: Partial<ContentDemand> = {}): ContentDemand {
  return {
    id: 1,
    demandNo: 'CD-20261214-0001',
    title: '产品介绍文章',
    audience: '研发部',
    expectedAt: '2026-12-31',
    kind: 'ARTICLE',
    refs: [],
    format: '图文',
    submitterId: 9,
    status: 'submitted',
    reviewerId: null,
    claimerId: null,
    taskId: null,
    reviewResult: null,
    reviewReason: null,
    createdAt: '2026-12-14T10:00:00Z',
    updatedAt: '2026-12-14T10:00:00Z',
    ...overrides,
  };
}

function mountActions(
  item: ContentDemand,
  userId: number,
  permissions: string[],
) {
  return mount(ContentDemandActions, {
    props: { demand: item, currentUserId: userId, permissions },
  });
}

function mountView(roles: RoleCode[], permissions: string[]) {
  const pinia = createPinia();
  setActivePinia(pinia);
  const store = useSessionStore();
  store.$patch({
    user: {
      id: 9,
      username: 'u',
      displayName: '用户',
      mustChangePassword: false,
    },
    roles,
    permissions,
  });
  return mount(ContentDemandView, {
    attachTo: document.body,
    global: { plugins: [pinia, ElementPlus] },
  });
}

function buttonByText(wrapper: ReturnType<typeof mount>, text: string) {
  return wrapper
    .findAll('button')
    .find((button) => button.text().includes(text));
}

function dropdownItemByText(text: string): HTMLElement | null {
  const items = Array.from(
    document.querySelectorAll<HTMLElement>('.el-dropdown-menu__item'),
  );
  return items.find((item) => item.textContent?.includes(text) ?? false) ?? null;
}

afterEach(() => {
  document.body.replaceChildren();
});

beforeEach(() => {
  vi.resetAllMocks();
  mockedList.mockResolvedValue({ items: [], page: 1, pageSize: 20, total: 0 });
  mockedCreate.mockResolvedValue(demand());
  mockedWithdraw.mockResolvedValue(demand({ status: 'withdrawn' }));
  mockedClaim.mockResolvedValue(demand({ status: 'claimed' }));
  mockedDelete.mockResolvedValue(undefined);
  mockedConfirmAction.mockResolvedValue(true);
  mockedConfirmDanger.mockResolvedValue(false);
});

describe('content demand actions', () => {
  it('销售/经理/工程师按权限显示操作，提交人看不到评估', async () => {
    mockedList.mockResolvedValue({
      items: [demand()],
      page: 1,
      pageSize: 20,
      total: 1,
    });
    const sales = mountView(['sales_ops'], ['content.request.create']);
    await flushPromises();
    expect(buttonByText(sales, '新建内容需求')).toBeDefined();
    expect(buttonByText(sales, '评估')).toBeUndefined();
    expect(buttonByText(sales, '指派')).toBeUndefined();
    expect(buttonByText(sales, '认领')).toBeUndefined();
    expect(buttonByText(sales, '撤回')).toBeDefined();

    const manager = mountActions(demand(), 5, [
      'content.request.review',
      'content.request.assign',
      'content.request.claim',
    ]);
    expect(buttonByText(manager, '评估')).toBeDefined();

    const pooled = mountActions(demand({ status: 'pooled' }), 5, [
      'content.request.review',
      'content.request.assign',
      'content.request.claim',
    ]);
    expect(buttonByText(pooled, '指派')).toBeDefined();
    expect(buttonByText(pooled, '认领')).toBeDefined();
    expect(buttonByText(pooled, '评估')).toBeUndefined();

    const engineer = mountActions(demand({ status: 'pooled' }), 5, [
      'content.request.claim',
    ]);
    expect(buttonByText(engineer, '认领')).toBeDefined();
    expect(buttonByText(engineer, '评估')).toBeUndefined();
    expect(buttonByText(engineer, '指派')).toBeUndefined();
  });

  it('列表加载、撤回、认领与新建提交', async () => {
    mockedList.mockResolvedValue({
      items: [demand()],
      page: 1,
      pageSize: 20,
      total: 1,
    });
    const wrapper = mountView(['sales_ops'], ['content.request.create']);
    await flushPromises();
    expect(wrapper.text()).toContain('产品介绍文章');

    await buttonByText(wrapper, '撤回')?.trigger('click');
    await flushPromises();
    await flushPromises();
    expect(mockedWithdraw).toHaveBeenCalledWith(1);

    mockedList.mockResolvedValue({
      items: [demand({ status: 'pooled' })],
      page: 1,
      pageSize: 20,
      total: 1,
    });
    const engineer = mountView(['engineer'], ['content.request.claim']);
    await flushPromises();
    await buttonByText(engineer, '认领')?.trigger('click');
    await flushPromises();
    expect(mockedClaim).toHaveBeenCalledWith(1);

    await buttonByText(wrapper, '新建内容需求')?.trigger('click');
    await flushPromises();

    await wrapper.find('input[placeholder="请输入标题"]').setValue('新需求标题');
    await wrapper.find('input[placeholder="请输入目标受众"]').setValue('目标受众');
    await wrapper.find('input[placeholder="请选择日期"]').setValue('2027-01-01');

    await buttonByText(wrapper, '提交')?.trigger('click');
    await flushPromises();
    expect(mockedCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        title: '新需求标题',
        audience: '目标受众',
        expectedAt: '2027-01-01',
      }),
    );
  });

  it('空态、加载与错误', async () => {
    mockedList.mockResolvedValue({ items: [], page: 1, pageSize: 20, total: 0 });
    const empty = mountView(['sales_ops'], ['content.request.create']);
    await flushPromises();
    expect(empty.text()).toContain('暂无内容需求');

    mockedList.mockReturnValue(new Promise(() => undefined));
    const loading = mountView(['sales_ops'], ['content.request.create']);
    expect(loading.find('.el-skeleton').exists()).toBe(true);

    mockedList.mockRejectedValue(new Error('boom'));
    const failed = mountView(['sales_ops'], ['content.request.create']);
    await flushPromises();
    expect(failed.text()).toContain('加载内容需求失败');
  });
});

describe('content self review hidden', () => {
  it('提交人即使有评估权限也看不到评估按钮', () => {
    const actions = mountActions(demand(), 9, [
      'content.request.review',
      'content.request.create',
    ]);
    expect(buttonByText(actions, '评估')).toBeUndefined();
  });
});

describe('content demand view', () => {
  it('状态列显示中文标签', async () => {
    mockedList.mockResolvedValue({
      items: [demand({ status: 'executing' })],
      page: 1,
      pageSize: 20,
      total: 1,
    });
    const wrapper = mountView(['sales_ops'], ['content.request.create']);
    await flushPromises();
    expect(wrapper.text()).toContain('执行中');
    expect(wrapper.text()).not.toContain('EXECUTING');
  });

  it('删除操作需要二次确认', async () => {
    mockedList.mockResolvedValue({
      items: [demand({ status: 'withdrawn' })],
      page: 1,
      pageSize: 20,
      total: 1,
    });
    const wrapper = mountView(['manager'], ['content.request.delete']);
    await flushPromises();
    await buttonByText(wrapper, '删除')?.trigger('click');
    await flushPromises();
    expect(mockedConfirmDanger).toHaveBeenCalled();
    expect(mockedDelete).not.toHaveBeenCalled();
  });

  it('删除确认后执行删除', async () => {
    mockedConfirmDanger.mockResolvedValue(true);
    mockedList.mockResolvedValue({
      items: [demand({ status: 'withdrawn' })],
      page: 1,
      pageSize: 20,
      total: 1,
    });
    const wrapper = mountView(['manager'], ['content.request.delete']);
    await flushPromises();
    await buttonByText(wrapper, '删除')?.trigger('click');
    await flushPromises();
    expect(mockedConfirmDanger).toHaveBeenCalled();
    expect(mockedDelete).toHaveBeenCalledWith(1);
  });

  it('撤回操作需要确认', async () => {
    mockedConfirmAction.mockResolvedValue(false);
    mockedList.mockResolvedValue({
      items: [demand()],
      page: 1,
      pageSize: 20,
      total: 1,
    });
    const wrapper = mountView(['sales_ops'], ['content.request.create']);
    await flushPromises();
    await buttonByText(wrapper, '撤回')?.trigger('click');
    await flushPromises();
    expect(mockedConfirmAction).toHaveBeenCalled();
    expect(mockedWithdraw).not.toHaveBeenCalled();
  });

  it('更多菜单包含次要操作', async () => {
    mockedList.mockResolvedValue({
      items: [demand({ status: 'pooled' })],
      page: 1,
      pageSize: 20,
      total: 1,
    });
    const wrapper = mountView(['manager'], [
      'content.request.assign',
      'content.request.claim',
    ]);
    await flushPromises();
    expect(buttonByText(wrapper, '指派')).toBeDefined();
    expect(buttonByText(wrapper, '更多')).toBeDefined();
    await buttonByText(wrapper, '更多')?.trigger('click');
    await flushPromises();
    expect(dropdownItemByText('认领')).not.toBeNull();
  });

  it('类型下拉包含全部 6 个选项', async () => {
    mockedList.mockResolvedValue({
      items: [],
      page: 1,
      pageSize: 20,
      total: 0,
    });
    const wrapper = mountView(['sales_ops'], ['content.request.create']);
    await flushPromises();
    await buttonByText(wrapper, '新建内容需求')?.trigger('click');
    await flushPromises();
    await wrapper.find('.el-select').trigger('click');
    await flushPromises();
    const text = document.body.textContent ?? '';
    expect(text).toContain('文档');
    expect(text).toContain('视频');
    expect(text).toContain('课程');
    expect(text).toContain('案例');
    expect(text).toContain('白皮书');
    expect(text).toContain('其他');
  });
});

<<<END>>>